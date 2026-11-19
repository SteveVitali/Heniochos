// The model part's conformance kit at S0–S4 (SD-089, SD-048; ADR-101, ADR-172). It lives in the satellite
// because only `model-aisdk` reaches both C0 backends (`model` cannot depend on its satellite).
// - Construction: `createModelClient` over the backend the configuration names (K4 §3.10's
//   `backend: 'aisdk'`), refused without its endpoint, its backend, its transport or its identity seam.
// - S2: testkit's bare loop, a hand-rolled loop with an in-memory sink and no ledger, kernel or composer,
//   adopts the real client over the AI SDK backend and a replay of a synthetic exchange; each terminal
//   must carry typed usage with provenance and a priced cost (REQ-KRN-318, -333).
// - S3: T35's cases (D-T35-1), T44's provider cases (D-T44-1), the REQ-KRN-315 backend cases (every
//   recorded stream through both backends, identical normalized records, one HTTP attempt) and the
//   offline plan's C0 cases (REQ-PLAT-317, -318).
// - S4: each configuration key takes effect (REQ-KRN-329); neither backend declares a providerOptions knob.
// - S6, the live leg (LV-09, T118), runs T44's real-provider case over the leg's recorded exchanges only;
//   a build context has none and no live hook, so S6 is not-run, never a pass.
// CI-11a runs it from a transpiled copy, so it imports only public entry points (S1).
import type { JsonValue } from "@heniochos/contracts";
import type { ModelClient, ModelEvent, ModelRequest } from "@heniochos/contracts/model";
import {
  type ModelClientConfig,
  type ModelClientDeps,
  createModelClient,
  effectiveCost,
  replayExchanges,
} from "@heniochos/model";
import type { KitAdoption, KnobCase, StandaloneKit } from "@heniochos/testkit";
import { MODEL_CASES, PROVIDER_CASES, recordedEvidence } from "./cases.js";
import {
  ALPHA,
  AT,
  BASE,
  CAPS,
  IDENTITY,
  MODEL,
  PRICES,
  RECORDED,
  TEXT,
  directHandle,
  table,
  testKey,
} from "./fixtures/kit.fixture.js";
import { OFFLINE_CASES } from "./offline.js";
import { BACKENDS, BACKEND_CASES, call } from "./parity.js";

/** The kit's configuration: `ModelClientConfig` as data, the backend named. */
export type KitConfig = Omit<ModelClientConfig, "backend"> & {
  readonly backend: keyof typeof BACKENDS;
};
const CONFIG: KitConfig = {
  endpoint: { id: "anthropic", class: "provider", baseUrl: BASE },
  backend: "aisdk",
  prices: PRICES,
  capabilities: [CAPS],
};
export const construct = (config: KitConfig, deps: ModelClientDeps): ModelClient =>
  createModelClient(
    { ...config, backend: (BACKENDS[config.backend] ?? (() => undefined as never))() },
    deps,
  );
const deps = (): ModelClientDeps => ({
  fetch: replayExchanges([TEXT]).fetch,
  identify: () => IDENTITY,
  clock: { now: () => Date.parse(AT) },
});

/** S2: the bare loop's model is the real client over the AI SDK backend; the adopter supplies its credential and a test-only price for the loop's model. */
function adopt(): KitAdoption {
  const problems: string[] = [];
  const loopModel = { endpoint: "fixture", model: "fake-model" } as const; // testkit's bare-loop fixture model
  const client = createModelClient(
    {
      ...CONFIG,
      backend: BACKENDS.aisdk(),
      prices: table([...PRICES.entries, { ...ALPHA, key: loopModel }]),
    },
    { ...deps(), fetch: replayExchanges([TEXT, TEXT, TEXT, TEXT]).fetch },
  );
  const credentials = directHandle(testKey());
  return {
    model: {
      ...client,
      stream: (request, options, common) =>
        client.stream(request, { ...options, credentials }, common),
    },
    attach: {
      afterModel: async (events: readonly ModelEvent[]): Promise<void> => {
        const t = events[events.length - 1];
        if (t?.type !== "finish") {
          return void problems.push(`a terminal ${t?.type ?? "missing"}`);
        }
        const u = t.usage;
        if (
          u.input.uncached.state !== "known" ||
          u.input.uncached.basis !== "reported" ||
          u.output.total.state !== "known" ||
          u.output.total.basis !== "reported"
        ) {
          problems.push("usage without its provenance");
        }
        if (effectiveCost(t.cost).state !== "priced") {
          problems.push("a cost that is not priced from the adopter's table");
        }
      },
      onEnd: async (): Promise<void> => {
        if (problems.length) {
          throw new Error(problems.join("; "));
        }
      },
    },
  };
}

/** S4: each configuration key takes effect (REQ-KRN-329), observed through `make`, the construction under test. */
export function knobsFor(make: typeof construct): readonly KnobCase[] {
  /** Streams one text call with `config` (a configuration key changed) and returns what the call showed. */
  const observe = async (over: Partial<KitConfig>): Promise<JsonValue> => {
    const replay = replayExchanges([TEXT]);
    const client = make({ ...CONFIG, ...over }, { ...deps(), fetch: replay.fetch });
    const events: ModelEvent[] = [];
    for await (const e of client.stream(
      {
        call: 1,
        attempt: 1,
        purpose: "main",
        model: MODEL,
        system: [],
        messages: [{ role: "user", content: [{ type: "text", text: "Say hello." }] }],
        output: { maxTokens: 64 },
      } as unknown as ModelRequest,
      call(),
    )) {
      events.push(e);
    }
    const start = events.find((e) => e.type === "start");
    const end = events[events.length - 1];
    const caps = await client.capabilities(MODEL);
    return {
      to: replay.received.map((r) => new URL(r.url).origin),
      adapter: start?.type === "start" ? start.adapter.kind : null,
      cost: end && "cost" in end && end.cost ? effectiveCost(end.cost).state : null,
      capabilities: "kind" in caps ? caps.code : "record",
    };
  };
  return [
    {
      name: "endpoint",
      values: [
        CONFIG.endpoint as unknown as JsonValue,
        { ...CONFIG.endpoint, baseUrl: "https://other-provider.test" },
      ],
      observe: (_c, v) => observe({ endpoint: v as unknown as KitConfig["endpoint"] }),
    },
    {
      name: "backend",
      values: ["aisdk", "wire"],
      observe: (_c, v) => observe({ backend: v as KitConfig["backend"] }),
    },
    {
      name: "prices",
      values: [PRICES as unknown as JsonValue, table([]) as unknown as JsonValue],
      observe: (_c, v) => observe({ prices: v as unknown as NonNullable<KitConfig["prices"]> }),
    },
    {
      name: "capabilities",
      values: [[CAPS] as unknown as JsonValue, []],
      observe: (_c, v) =>
        observe({ capabilities: v as unknown as NonNullable<KitConfig["capabilities"]> }),
    },
  ];
}

export const kit: StandaloneKit<KitConfig, ModelClientDeps> = {
  part: "model",
  tier: "C0",
  config: CONFIG,
  deps,
  construct,
  required: { config: ["endpoint", "backend"], seams: ["fetch", "identify"] },
  adopt,
  scenarios: [...MODEL_CASES, ...PROVIDER_CASES, ...BACKEND_CASES, ...OFFLINE_CASES],
  knobs: knobsFor(construct),
  live: [recordedEvidence(RECORDED)],
};
