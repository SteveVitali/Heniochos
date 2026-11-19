// The model kit's T35 cases (deliverable 7) and T44's provider cases, which T45's kit runs in S3 (D-T35-1, D-T44-1; moved here from
// `packages/model/test/cases.ts` with the kit, because only the satellite reaches both backends): the dialect tables, pricing,
// capability checks, snapshots and builders through `model`'s public entry. They need no store and no
// loop. `ANTHROPIC_USAGE_VECTORS` is the dialect's usage mapping as a conformance fixture (REQ-KRN-305):
// raw usage in, each normalized field out, so every backend that reports raw facts is held to the same
// mapping. The prices and capabilities are the TEST-ONLY fixtures; no case uses a real price.
import type { Value } from "@heniochos/contracts";
import {
  ANTHROPIC_MESSAGES,
  abortedError,
  bindSnapshots,
  checkRequest,
  classifyError,
  effectiveCost,
  failedDraft,
  mapStopReason,
  priceCall,
  usageFromRaw,
} from "@heniochos/model";
import type { ModelEvent } from "@heniochos/contracts/model";
import {
  type RecordedExchange,
  checkEventStream,
  createModelClient,
  replayExchanges,
} from "@heniochos/model";
import { createWireBackend } from "@heniochos/model/wire";
import type { Scenario } from "@heniochos/testkit";
import {
  AT,
  BASE,
  CAPS,
  CUT,
  EXPIRED,
  FREE,
  IDENTITY,
  LENGTH,
  MODEL,
  NOT_FOUND,
  PRICES,
  RUN,
  TEXT,
  TOOL,
  UNLISTED_STOP,
  charge,
  directHandle,
  ref,
  request,
  testKey,
} from "./fixtures/kit.fixture.js";

export const show = (v: Value<string>): string =>
  v.state === "known" ? `${v.value}/${v.basis}` : `${v.state}/${v.reason}`;
type Vector = {
  readonly name: string;
  readonly raw: Record<string, unknown> | undefined;
  readonly produced?: number;
  readonly expect: Readonly<
    Record<"total" | "uncached" | "cacheRead" | "cacheWrite" | "output", string>
  >;
};
/** Raw Anthropic usage → the normalized record's fields (K4 §3.5 rules 1–4; K4:293, K4:92, K2:280). */
export const ANTHROPIC_USAGE_VECTORS: readonly Vector[] = [
  {
    name: "inclusive input total",
    raw: {
      input_tokens: 10,
      cache_read_input_tokens: 20,
      cache_creation_input_tokens: 30,
      output_tokens: 5,
    },
    expect: {
      total: "60/derived",
      uncached: "10/reported",
      cacheRead: "20/reported",
      cacheWrite: "30/reported",
      output: "5/reported",
    },
  },
  {
    name: "absent cache fields stay missing",
    raw: { input_tokens: 10, output_tokens: 5 },
    expect: {
      total: "missing/not_reported",
      uncached: "10/reported",
      cacheRead: "missing/not_reported",
      cacheWrite: "missing/not_reported",
      output: "5/reported",
    },
  },
  {
    name: "a contradicted zero is suspect",
    raw: {
      input_tokens: 0,
      cache_read_input_tokens: 0,
      cache_creation_input_tokens: 0,
      output_tokens: 0,
    },
    produced: 1,
    expect: {
      total: "unknown/suspect_zero",
      uncached: "unknown/suspect_zero",
      cacheRead: "0/reported",
      cacheWrite: "0/reported",
      output: "unknown/suspect_zero",
    },
  },
  {
    name: "a malformed count is inconsistent",
    raw: {
      input_tokens: -1,
      cache_read_input_tokens: 0,
      cache_creation_input_tokens: 0,
      output_tokens: 1.5,
    },
    expect: {
      total: "unknown/inconsistent",
      uncached: "unknown/inconsistent",
      cacheRead: "0/reported",
      cacheWrite: "0/reported",
      output: "unknown/inconsistent",
    },
  },
  {
    name: "no usage at all",
    raw: undefined,
    expect: {
      total: "missing/not_reported",
      uncached: "missing/not_reported",
      cacheRead: "missing/not_reported",
      cacheWrite: "missing/not_reported",
      output: "missing/not_reported",
    },
  },
];
const ctx = {
  observation: ref(3),
  charge: charge("1"),
  attempt: { run: RUN, call: 1, attempt: 1 },
  purpose: "main" as const,
  observer: "model.kit",
};

export const MODEL_CASES: readonly Scenario[] = [
  {
    id: "maps-raw-usage",
    run: async () =>
      ANTHROPIC_USAGE_VECTORS.map((v) => {
        const r = usageFromRaw(
          ANTHROPIC_MESSAGES,
          {
            dialect: "anthropic-messages",
            ...(v.raw ? { usage: v.raw as never } : {}),
            produced: { textChars: v.produced ?? 0, reasoningBlocks: 0, toolCalls: 0 },
          },
          ctx,
        );
        const got = r.ok
          ? {
              total: show(r.value.input.total),
              uncached: show(r.value.input.uncached),
              cacheRead: show(r.value.input.cacheRead),
              cacheWrite: show(r.value.input.cacheWrite),
              output: show(r.value.output.total),
            }
          : undefined;
        return { name: v.name, holds: JSON.stringify(got) === JSON.stringify(v.expect) };
      }),
  },
  {
    id: "maps-unknown-stop-to-unknown",
    run: async () => [
      {
        name: "an unlisted raw stop is unknown with its raw value kept",
        holds:
          JSON.stringify(mapStopReason(ANTHROPIC_MESSAGES, "_novel_stop")) ===
          JSON.stringify({ stop: "unknown", raw: "_novel_stop" }),
      },
      {
        name: "a pause is paused, never end_turn",
        holds: mapStopReason(ANTHROPIC_MESSAGES, "pause_turn").stop === "paused",
      },
    ],
  },
  {
    id: "classifies-beyond-status",
    run: async () => [
      {
        name: "404 with its provider type is not_found, without it unknown",
        holds:
          classifyError(ANTHROPIC_MESSAGES, {
            kind: "http",
            status: 404,
            providerType: "not_found_error",
          }).class === "not_found" &&
          classifyError(ANTHROPIC_MESSAGES, { kind: "http", status: 404 }).class === "unknown",
      },
    ],
  },
  {
    id: "prices-without-default-zero",
    run: async () => {
      const u = usageFromRaw(
        ANTHROPIC_MESSAGES,
        {
          dialect: "anthropic-messages",
          usage: {
            input_tokens: 10,
            cache_read_input_tokens: 0,
            cache_creation_input_tokens: 0,
            output_tokens: 5,
          },
          produced: { textChars: 1, reasoningBlocks: 0, toolCalls: 0 },
        },
        ctx,
      );
      if (!u.ok) {
        return [{ name: "usage maps", holds: false }];
      }
      const at = (key: typeof MODEL | typeof EXPIRED.key) =>
        effectiveCost(priceCall(u.value, PRICES, key, { at: AT, enforcement: ref(2) }));
      return [
        {
          name: "an expired record is price_expired",
          holds:
            JSON.stringify(at(EXPIRED.key)) ===
            JSON.stringify({ state: "unpriced", reason: "price_expired" }),
        },
        { name: "free only when declared", holds: at(FREE.key).state === "free" },
        { name: "a priced call is never zero", holds: at(MODEL).state === "priced" },
      ];
    },
  },
  {
    id: "refuses-unsupported-capability",
    run: async () => {
      const r = checkRequest(
        request({ tools: [{ surfaceName: "edit", description: "test", input: { form: "text" } }] }),
        CAPS,
      );
      return [
        {
          name: "a freeform tool on a model without freeform tools is refused by name",
          holds:
            !r.ok &&
            r.error.code === "capability_unsupported" &&
            r.error.reason.includes("tools.freeform"),
        },
      ];
    },
  },
  {
    id: "keeps-bound-snapshots",
    run: async () => {
      const prices = structuredClone(PRICES);
      const b = bindSnapshots(prices, [CAPS]);
      if (!b.ok) {
        return [{ name: "binds", holds: false }];
      }
      const digest = b.value.bindings.priceTable;
      (prices.entries as unknown[]).length = 0;
      return [
        {
          name: "a change to the source table changes nothing bound",
          holds:
            b.value.prices.entries.length === PRICES.entries.length &&
            b.value.bindings.priceTable === digest,
        },
      ];
    },
  },
  {
    id: "records-abort-as-failed",
    run: async () => {
      const f = failedDraft({ call: 1, attempt: 1, error: abortedError() });
      return [
        {
          name: "an abort is model.call.failed with class aborted",
          holds:
            f.ok &&
            f.value.draft.kind === "model.call.failed" &&
            (f.value.draft.payload as { error: { class: string } }).error.class === "aborted",
        },
      ];
    },
  },
];

/** One stream of the wire backend over an in-process replay of `exchanges`; `retry` makes the backend try a second attempt. */
async function replayed(
  exchanges: readonly RecordedExchange[],
  retry = false,
): Promise<{ readonly events: readonly ModelEvent[]; readonly attempts: number }> {
  const replay = replayExchanges(exchanges);
  const wire = createWireBackend();
  const backend = retry
    ? {
        ...wire,
        open: (r: Parameters<typeof wire.open>[0], ctx: Parameters<typeof wire.open>[1]) =>
          wire.open(r, { ...ctx, fetch: async (u, i) => (await ctx.fetch(u, i), ctx.fetch(u, i)) }),
      }
    : wire;
  const client = createModelClient(
    { endpoint: { id: "anthropic", class: "provider", baseUrl: BASE }, backend, prices: PRICES },
    { fetch: replay.fetch, identify: () => IDENTITY, clock: { now: () => Date.parse(AT) } },
  );
  const events: ModelEvent[] = [];
  for await (const e of client.stream(request(), {
    capture: { requestBody: "digest", raw: false },
    credentials: directHandle(testKey()),
  })) {
    events.push(e);
  }
  return { events, attempts: replay.received.length };
}
const last = (events: readonly ModelEvent[]) => events[events.length - 1] as ModelEvent;

/**
 * T44's provider cases (REQ-PLAT-412, REQ-KRN-300, -309, -311, -314), each `transport-replay`: a
 * synthetic exchange replayed through injected fetch is never runtime-by-dialect evidence. They keep
 * unknown stop, usage and cost unknown and one HTTP attempt per stream. `recordedEvidence` is the
 * separate real-provider case, which runs only over recorded exchanges a live leg supplies.
 */
export const PROVIDER_CASES: readonly Scenario[] = [
  {
    id: "replays-exactly-one-terminal",
    mode: "transport-replay",
    run: async () =>
      Promise.all(
        [TEXT, TOOL, LENGTH, UNLISTED_STOP, CUT, NOT_FOUND].map(async (x, i) => ({
          name: `exchange ${i} ends in one accounted terminal`,
          holds: checkEventStream((await replayed([x])).events) === undefined,
        })),
      ),
  },
  {
    id: "keeps-unknown-stop-usage-and-cost",
    mode: "transport-replay",
    run: async () => {
      const t = last((await replayed([UNLISTED_STOP])).events);
      return [
        {
          name: "an unlisted raw stop is unknown with its raw value",
          holds: t.type === "finish" && t.stop === "unknown" && t.rawStop === "test_unlisted_stop",
        },
        {
          name: "absent usage stays missing and its cost unknown, never zero",
          holds:
            t.type === "finish" &&
            t.usage.output.total.state === "missing" &&
            t.cost.estimated.state === "unknown",
        },
      ];
    },
  },
  {
    id: "keeps-partial-usage-when-cut",
    mode: "transport-replay",
    run: async () => {
      const t = last((await replayed([CUT])).events);
      return [
        {
          name: "a cut stream keeps the input it was sent and flags the running output",
          holds:
            t.type === "error" &&
            t.usage?.input.uncached.state === "known" &&
            t.usage.output.total.state === "unknown" &&
            t.usage.output.total.reason === "aborted",
        },
      ];
    },
  },
  {
    id: "makes-one-attempt",
    mode: "transport-replay",
    run: async () => {
      const r = await replayed([TEXT, TEXT], true);
      return [
        {
          name: "a backend's second attempt is refused at the gate",
          holds: r.attempts === 1 && last(r.events).type === "error",
        },
      ];
    },
  },
  {
    id: "emits-complete-tool-calls",
    mode: "transport-replay",
    run: async () => {
      const full = (await replayed([TOOL])).events.filter((e) => e.type === "tool_call");
      const cut = (
        await replayed([
          {
            ...TOOL,
            response: { ...TOOL.response, chunks: TOOL.response.chunks.slice(0, 6), end: "cut" },
          },
        ])
      ).events.filter((e) => e.type === "tool_call");
      return [
        {
          name: "a complete call is emitted once, a cut one never",
          holds: full.length === 1 && cut.length === 0,
        },
      ];
    },
  },
];

/**
 * The real-provider case (REQ-PLAT-412): the same one-terminal check, run only over exchanges the
 * recorder captured. Over none (a build context has no recording) it yields no check: not-run, never
 * a pass. A synthetic exchange never counts.
 */
export function recordedEvidence(exchanges: readonly RecordedExchange[]): Scenario {
  const recorded = exchanges.filter((x) => x.provenance.kind === "recorded");
  return {
    id: "replays-recorded-provider-evidence",
    mode: "real-provider",
    run: async () =>
      Promise.all(
        recorded.map(async (x, i) => ({
          name: `recorded exchange ${i} ends in one accounted terminal`,
          holds: checkEventStream((await replayed([x])).events) === undefined,
        })),
      ),
  };
}
