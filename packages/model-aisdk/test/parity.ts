// The model kit's backend cases (REQ-KRN-315; SD-089, ADR-172): each recorded stream REQ-KRN-315 lists
// replays through every C0 backend (`model/wire`, the oracle, and `model-aisdk`) on the one C0 endpoint
// class (`provider`; gateways and local runtimes are C1), and each must give the same normalized records
// (every event, the terminal's usage and cost, and T35's terminal record draft built from them, apart
// from the adapter identity) and exactly one HTTP attempt. Every case is `transport-replay`: a synthetic
// exchange is never runtime-by-dialect evidence. Only public entry points are imported (S1).
import type { CommonCallOptions } from "@heniochos/contracts";
import type {
  CallContent,
  ModelCallOptions,
  ModelEvent,
  ModelRequest,
} from "@heniochos/contracts/model";
import {
  type ModelBackend,
  type RecordedExchange,
  abortedError,
  completedDraft,
  createModelClient,
  failedDraft,
  replayExchanges,
} from "@heniochos/model";
import { createWireBackend } from "@heniochos/model/wire";
import { createAiSdkBackend } from "@heniochos/model-aisdk";
import type { Scenario } from "@heniochos/testkit";
import { ANTHROPIC_USAGE_VECTORS, show } from "./cases.js";
import {
  AT,
  BASE,
  CACHE_READ,
  CACHE_WRITE,
  IDENTITY,
  LENGTH,
  NOT_FOUND,
  OVERLOADED,
  PRICES,
  RATE_LIMITED,
  REASONING,
  SERVER_ERROR,
  SIGNATURE,
  STALL,
  TEXT,
  TOOL,
  UNAUTHORIZED,
  content,
  directHandle,
  memoryContent,
  request,
  testKey,
  usageStream,
} from "./fixtures/kit.fixture.js";

/** The C0 backends the kit holds to one another; `wire` is the oracle. */
export const BACKENDS: Readonly<Record<"wire" | "aisdk", () => ModelBackend>> = {
  wire: createWireBackend,
  aisdk: () => createAiSdkBackend(),
};
export const call = (): ModelCallOptions => ({
  capture: { requestBody: "digest", raw: false },
  credentials: directHandle(testKey()),
});

export interface Streamed {
  readonly events: readonly ModelEvent[];
  readonly attempts: number;
  readonly sent: readonly Uint8Array[];
}
/** One stream of `backend` over an in-process replay of `exchanges`; `abort` aborts at the first text delta. */
export async function streamOn(
  backend: ModelBackend,
  exchanges: readonly RecordedExchange[],
  o: {
    readonly request?: ModelRequest;
    readonly content?: CallContent;
    readonly abort?: boolean;
    readonly fetch?: typeof fetch;
  } = {},
): Promise<Streamed> {
  const replay = replayExchanges(exchanges);
  const client = createModelClient(
    { endpoint: { id: "anthropic", class: "provider", baseUrl: BASE }, backend, prices: PRICES },
    {
      fetch: o.fetch ?? replay.fetch,
      identify: () => IDENTITY,
      clock: { now: () => Date.parse(AT) },
      ...(o.content ? { content: o.content } : {}),
    },
  );
  const ac = new AbortController();
  const options: CommonCallOptions = { signal: ac.signal };
  const events: ModelEvent[] = [];
  for await (const e of client.stream(o.request ?? request(), call(), options)) {
    events.push(e);
    if (o.abort && e.type === "text_delta") {
      ac.abort();
    }
  }
  return { events, attempts: replay.received.length, sent: replay.received.map((r) => r.body) };
}

/** The terminal's `model.call.completed` or `model.call.failed` draft, built with T35's builders from the events alone. */
function terminalRecord(events: readonly ModelEvent[], req: ModelRequest): unknown {
  const t = events[events.length - 1] as ModelEvent;
  const r =
    t.type === "finish"
      ? completedDraft({
          call: req.call,
          attempt: req.attempt,
          stop: { stop: t.stop, raw: t.rawStop },
          ...(t.responseModel ? { responseModel: t.responseModel } : {}),
          usage: t.usage,
          cost: t.cost,
          reasoningBlocks: t.reasoningBlocks,
          toolCalls: t.toolCalls,
          timing: { firstChunkMs: 1 },
          responseRef: content("response"),
        })
      : t.type === "error" || t.type === "aborted"
        ? failedDraft({
            call: req.call,
            attempt: req.attempt,
            error: t.type === "error" ? t.error : abortedError(),
            ...(t.usage ? { usage: t.usage } : {}),
            ...(t.cost ? { cost: t.cost } : {}),
          })
        : undefined;
  return r?.ok ? r.value.draft : r?.error;
}
/** The normalized records of a stream, apart from the adapter identity (K4 AC-K4-2). */
export const normalized = (s: Streamed, req: ModelRequest = request()): string =>
  JSON.stringify({
    events: s.events.map((e) => (e.type === "start" ? { ...e, adapter: undefined } : e)),
    record: terminalRecord(s.events, req),
  });
const last = (s: Streamed): ModelEvent => s.events[s.events.length - 1] as ModelEvent;

/** A parity case: the same exchanges on every backend, identical normalized records, one attempt per stream, and the terminal `expect` names. */
function parity(
  id: string,
  exchanges: readonly RecordedExchange[],
  expect: (t: ModelEvent) => boolean,
  o: { readonly request?: ModelRequest; readonly abort?: boolean } = {},
): Scenario {
  return {
    id,
    mode: "transport-replay",
    run: async () => {
      const [w, a] = [
        await streamOn(BACKENDS.wire(), exchanges, o),
        await streamOn(BACKENDS.aisdk(), exchanges, o),
      ];
      return [
        {
          name: "identical normalized records",
          holds: normalized(w, o.request) === normalized(a, o.request),
        },
        { name: "one HTTP attempt on each backend", holds: w.attempts === 1 && a.attempts === 1 },
        { name: "the expected terminal", holds: expect(last(w)) && expect(last(a)) },
      ];
    },
  };
}
const errorOf = (cls: string) => (t: ModelEvent) => t.type === "error" && t.error.class === cls;

/** The REQ-KRN-315 cases (text, tool call, reasoning with replay, cache pair, length stop, abort, 404, 401, 429, 5xx) and the usage vectors on every backend. */
export const BACKEND_CASES: readonly Scenario[] = [
  parity(
    "replays-text-on-every-backend",
    [TEXT],
    (t) => t.type === "finish" && t.stop === "end_turn",
  ),
  parity(
    "replays-a-tool-call-on-every-backend",
    [TOOL],
    (t) => t.type === "finish" && t.stop === "tool_use" && t.toolCalls === 1,
  ),
  parity(
    "replays-a-length-stop-on-every-backend",
    [LENGTH],
    (t) => t.type === "finish" && t.stop === "max_tokens",
  ),
  parity(
    "replays-an-abort-on-every-backend",
    [STALL],
    (t) =>
      t.type === "aborted" &&
      t.usage.input.uncached.state === "known" &&
      t.usage.output.total.state === "unknown",
    { abort: true },
  ),
  parity("replays-404-on-every-backend", [NOT_FOUND], errorOf("not_found")),
  parity("replays-401-on-every-backend", [UNAUTHORIZED], errorOf("auth")),
  parity(
    "replays-429-on-every-backend",
    [RATE_LIMITED],
    (t) => t.type === "error" && t.error.status === 429 && t.error.retryAfterMs === 3000,
  ),
  parity(
    "replays-5xx-on-every-backend",
    [SERVER_ERROR],
    (t) => t.type === "error" && t.error.status === 500,
  ),
  parity("replays-529-on-every-backend", [OVERLOADED], errorOf("overloaded")),
  {
    id: "replays-a-cache-pair-on-every-backend",
    mode: "transport-replay",
    run: async () => {
      const cached = request({ cache: [{ at: "system", ttl: "provider" }] });
      const [w, a] = [
        await Promise.all(
          [CACHE_WRITE, CACHE_READ].map((x) => streamOn(BACKENDS.wire(), [x], { request: cached })),
        ),
        await Promise.all(
          [CACHE_WRITE, CACHE_READ].map((x) =>
            streamOn(BACKENDS.aisdk(), [x], { request: cached }),
          ),
        ),
      ];
      const read = last(a[1] as Streamed);
      const marker = (s: Streamed) =>
        new TextDecoder().decode(s.sent[0]).includes('"cache_control":{"type":"ephemeral"}');
      return [
        {
          name: "identical normalized records for both calls",
          holds: [0, 1].every(
            (i) => normalized(w[i] as Streamed, cached) === normalized(a[i] as Streamed, cached),
          ),
        },
        {
          name: "the provider-default cache marker on the system prompt, on each backend",
          holds: [...w, ...a].every(marker),
        },
        {
          name: "the second call reports a cache read",
          holds:
            read.type === "finish" &&
            read.usage.input.cacheRead.state === "known" &&
            read.usage.input.cacheRead.value === "1100",
        },
      ];
    },
  },
  {
    id: "replays-reasoning-with-replay-on-every-backend",
    mode: "transport-replay",
    run: async () => {
      const first = request({ reasoning: { mode: "effort", effort: "high", display: "summary" } });
      const out = await Promise.all(
        (["wire", "aisdk"] as const).map(async (name) => {
          const store = memoryContent();
          const s = await streamOn(BACKENDS[name](), [REASONING], {
            request: first,
            content: store,
          });
          const end = s.events.find(
            (e): e is Extract<ModelEvent, { type: "reasoning_end" }> => e.type === "reasoning_end",
          );
          const replayed = request({
            messages: [
              first.messages[0] as never,
              {
                role: "assistant",
                content: [
                  { type: "reasoning", block: end?.reasoning as never },
                  { type: "text", text: "Done." },
                ],
              },
              { role: "user", content: [{ type: "text", text: "Again." }] },
            ],
          });
          const again = await streamOn(BACKENDS[name](), [TEXT], {
            request: replayed,
            content: store,
          });
          return { s, again, replayed, sent: new TextDecoder().decode(again.sent[0]) };
        }),
      );
      const [w, a] = out as [(typeof out)[number], (typeof out)[number]];
      return [
        {
          name: "identical normalized records for the reasoning turn",
          holds: normalized(w.s, first) === normalized(a.s, first),
        },
        {
          name: "the continuation replayed byte-identical on each backend",
          holds: [w, a].every((x) => x.sent.includes(`"signature":"${SIGNATURE}"`)),
        },
        {
          name: "the replayed request is the same bytes on each backend",
          holds:
            w.sent === a.sent &&
            normalized(w.again, w.replayed) === normalized(a.again, a.replayed),
        },
      ];
    },
  },
  {
    id: "maps-usage-vectors-on-every-backend",
    mode: "transport-replay",
    run: async () =>
      (
        await Promise.all(
          ANTHROPIC_USAGE_VECTORS.map(async (v) => {
            const fields = async (b: ModelBackend) => {
              const t = last(await streamOn(b, [usageStream(v.raw)]));
              const u = (t as { usage?: Extract<ModelEvent, { type: "finish" }>["usage"] }).usage;
              return u
                ? {
                    total: show(u.input.total),
                    uncached: show(u.input.uncached),
                    cacheRead: show(u.input.cacheRead),
                    cacheWrite: show(u.input.cacheWrite),
                    output: show(u.output.total),
                  }
                : undefined;
            };
            const [w, a] = [await fields(BACKENDS.wire()), await fields(BACKENDS.aisdk())];
            return {
              name: v.name,
              holds:
                JSON.stringify(w) === JSON.stringify(v.expect) &&
                JSON.stringify(a) === JSON.stringify(v.expect),
            };
          }),
        )
      ).flat(),
  },
];
