// The offline plan's C0 cases (REQ-PLAT-317, -318; NONE (later): fixture-verified in round 1, live in the
// round that ships the offline profile; ADR-174). An offline plan binds the admitted snapshots with the
// adapter's, runtime's and model's identity and provenance, adds no fact, and refuses tampered snapshots;
// an offline run, its transport spied, reaches only its authorized endpoint's inference path, and a
// catalogue refresh, a probe, a download or a cloud fallback through it is refused and recorded.
import { digest, unwrap } from "@heniochos/contracts";
import type { ModelEvent, ModelRef } from "@heniochos/contracts/model";
import {
  type AdmittedSnapshots,
  bindOfflinePlan,
  bindSnapshots,
  createModelClient,
  effectiveCost,
  offlineTransport,
  replayExchanges,
} from "@heniochos/model";
import { ANTHROPIC_WIRE } from "@heniochos/model/wire";
import { createAiSdkBackend } from "@heniochos/model-aisdk";
import type { Scenario } from "@heniochos/testkit";
import {
  AT,
  BASE,
  CAPS,
  IDENTITY,
  MODEL,
  PRICES,
  SERVER_ERROR,
  TEXT,
  directHandle,
  request,
  table,
  testKey,
} from "./fixtures/kit.fixture.js";

const endpoint = { id: "anthropic", class: "local", baseUrl: BASE } as const;
const admitted = (prices = PRICES, capabilities = [CAPS]): AdmittedSnapshots => {
  const b = bindSnapshots(prices, capabilities);
  return {
    prices,
    capabilities,
    admitted: b.ok ? b.value.bindings : ({} as never),
    provenance: {
      source: "operator",
      evidence: [unwrap(digest("operator-approved test-only snapshot"), "kit")],
    },
  };
};
const plan = (snapshots = admitted()) =>
  bindOfflinePlan({
    endpoint,
    inferencePath: ANTHROPIC_WIRE.path,
    backend: createAiSdkBackend(),
    model: MODEL,
    snapshots,
  });

/** One offline call through the plan's transport over `spy`, which records every request that reached it. */
async function offlineRun(
  exchanges = [TEXT],
  model: ModelRef = MODEL,
): Promise<{
  readonly events: readonly ModelEvent[];
  readonly reached: readonly string[];
  readonly refused: readonly string[];
}> {
  const p = plan();
  if (!p.ok) {
    throw new Error(p.error.code);
  }
  const replay = replayExchanges(exchanges);
  const reached: string[] = [];
  const spy = (async (input: string | URL | Request, init?: RequestInit) =>
    // The provider layer fetches by URL string, never by a `Request`.
    (
      reached.push(`${init?.method ?? "GET"} ${String(input as string | URL)}`),
      replay.fetch(input, init)
    )) as typeof fetch;
  const t = offlineTransport(p.value, spy);
  const client = createModelClient(
    {
      endpoint,
      backend: createAiSdkBackend(),
      prices: p.value.snapshots.prices,
      capabilities: p.value.snapshots.capabilities,
    },
    { fetch: t.fetch, identify: () => IDENTITY, clock: { now: () => Date.parse(AT) } },
  );
  const events: ModelEvent[] = [];
  for await (const e of client.stream(request({ model }), {
    capture: { requestBody: "digest", raw: false },
    credentials: directHandle(testKey()),
  })) {
    events.push(e);
  }
  // What an adopter's discovery, refresh, download or fallback would try through the same transport.
  for (const [url, method] of [
    ["https://catalogue.test/v1/models", "GET"],
    [`${BASE}/v1/models`, "GET"],
    ["https://weights.test/model.bin", "GET"],
    ["https://cloud-provider.test/v1/messages", "POST"],
  ] as const) {
    await t.fetch(url, { method }).catch(() => undefined);
  }
  return { events, reached, refused: t.refused };
}

export const OFFLINE_CASES: readonly Scenario[] = [
  {
    id: "binds-admitted-snapshots-offline",
    run: async () => {
      const p = plan();
      const tampered = admitted();
      const changed = plan({ ...tampered, prices: table(PRICES.entries.slice(1)) });
      return [
        {
          name: "the plan binds the endpoint, the adapter, an unknown runtime, the model and the provenance",
          holds:
            p.ok &&
            p.value.endpoint.origin === BASE &&
            p.value.adapter.kind === createAiSdkBackend().identity.kind &&
            p.value.runtime === "unknown" &&
            p.value.model === MODEL &&
            p.value.provenance.source === "operator",
        },
        {
          name: "the bound snapshots are the admitted ones, by digest",
          holds: p.ok && p.value.snapshots.bindings.priceTable === PRICES.digest,
        },
        {
          name: "a snapshot changed after admission is refused",
          holds: !changed.ok && changed.error.code === "snapshot_digest_mismatch",
        },
      ];
    },
  },
  {
    id: "keeps-unknowns-unknown-offline",
    run: async () => {
      const p = plan();
      const unpriced = (
        await offlineRun([TEXT], { endpoint: "anthropic", model: "test-model-unpriced" })
      ).events.at(-1);
      return [
        {
          name: "a model the snapshot does not price is unpriced, never zero",
          holds: unpriced?.type === "finish" && effectiveCost(unpriced.cost).state === "unpriced",
        },
        {
          name: "a capability the record does not state stays unknown, and a model it lacks has none",
          holds:
            p.ok &&
            p.value.snapshots.capabilitiesOf(MODEL)?.tools.parallel === "unknown" &&
            p.value.snapshots.capabilitiesOf({
              endpoint: "anthropic",
              model: "test-model-unpriced",
            }) === undefined,
        },
      ];
    },
  },
  {
    id: "reaches-only-the-authorized-endpoint-offline",
    run: async () => {
      const ok = await offlineRun();
      const failing = await offlineRun([SERVER_ERROR]);
      return [
        {
          name: "the call reached only the endpoint's inference path, once",
          holds:
            ok.events.at(-1)?.type === "finish" &&
            JSON.stringify(ok.reached) === JSON.stringify([`POST ${BASE}${ANTHROPIC_WIRE.path}`]),
        },
        {
          name: "a catalogue refresh, a probe, a download and a cloud fallback are refused and recorded",
          holds:
            ok.refused.length === 4 &&
            ok.refused.every((r) => !r.startsWith(`POST ${BASE}${ANTHROPIC_WIRE.path}`)),
        },
        {
          name: "a failing endpoint ends the call with no fallback",
          holds: failing.events.at(-1)?.type === "error" && failing.reached.length === 1,
        },
      ];
    },
  },
];
