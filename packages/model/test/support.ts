// Test support for T44's client tests: a client over the wire backend and an in-process replay of
// synthetic exchanges, at a fictitious origin, with a test-only credential built at run time.
import type { CommonCallOptions } from "@heniochos/contracts";
import {
  type ModelCallOptions,
  type ModelEvent,
  type ModelRequest,
  callMetadata,
} from "@heniochos/contracts/model";
import {
  type ModelBackend,
  type ModelClientConfig,
  type ModelClientDeps,
  type RecordedExchange,
  abortedError,
  completedDraft,
  createModelClient,
  estimate,
  failedDraft,
  replayExchanges,
  requestedDraft,
} from "@heniochos/model";
import { createWireBackend } from "@heniochos/model/wire";
import {
  BASE,
  IDENTITY,
  TEST_ONLY_KEY,
  directHandle,
  request,
} from "./fixtures/exchanges.fixture.js";
import { AT, PRICES, content } from "./fixtures/model.fixture.js";

export const CALL: ModelCallOptions = {
  capture: { requestBody: "digest", raw: false },
  credentials: directHandle(TEST_ONLY_KEY),
};
export const config = (over: Partial<ModelClientConfig> = {}): ModelClientConfig => ({
  endpoint: { id: "anthropic", class: "provider", baseUrl: BASE },
  backend: createWireBackend(),
  prices: PRICES,
  ...over,
});
export const deps = (
  fetch: typeof globalThis.fetch,
  over: Partial<ModelClientDeps> = {},
): ModelClientDeps => ({
  fetch,
  identify: () => IDENTITY,
  clock: { now: () => Date.parse(AT) },
  ...over,
});

export async function collect(stream: AsyncIterable<ModelEvent>): Promise<ModelEvent[]> {
  const out: ModelEvent[] = [];
  for await (const e of stream) {
    out.push(e);
  }
  return out;
}

/** Streams one request against the exchanges and returns the events with what the replay received. */
export async function run(
  exchanges: RecordedExchange | readonly RecordedExchange[],
  o: {
    readonly request?: ModelRequest;
    readonly call?: ModelCallOptions;
    readonly options?: CommonCallOptions;
    readonly config?: Partial<ModelClientConfig>;
    readonly deps?: Partial<ModelClientDeps>;
  } = {},
) {
  const replay = replayExchanges(
    Array.isArray(exchanges) ? exchanges : [exchanges as RecordedExchange],
  );
  const client = createModelClient(config(o.config), deps(replay.fetch, o.deps));
  const events = await collect(client.stream(o.request ?? request(), o.call ?? CALL, o.options));
  return { events, replay, terminal: events[events.length - 1] as ModelEvent };
}

/** A backend that wraps the wire backend's `open` to misbehave: `mutate` sees each attempt's context. */
export function mutantBackend(
  mutate: (ctx: Parameters<ModelBackend["open"]>[1]) => Parameters<ModelBackend["open"]>[1],
  over: Partial<ModelBackend> = {},
): ModelBackend {
  const wire = createWireBackend();
  return { ...wire, open: (req, ctx) => wire.open(req, mutate(ctx)), ...over };
}
export const types = (events: readonly ModelEvent[]) => events.map((e) => e.type);
export const warningCodes = (events: readonly ModelEvent[]) =>
  events.flatMap((e) => (e.type === "warning" ? [e.warning.code] : []));

/** The `model.call.*` records and artifacts a loop would append for one stream, built with T35's builders from its events alone. */
export function recordsOf(
  events: readonly ModelEvent[],
  req: ModelRequest,
  credentialMode?: "brokered" | "direct",
): { readonly drafts: readonly unknown[]; readonly artifacts: readonly string[] } {
  const start = events.find((e): e is Extract<ModelEvent, { type: "start" }> => e.type === "start");
  const meta = callMetadata({
    maxTokens: req.output.maxTokens,
    stream: true,
    endpoint: { host: "provider.test", port: 443 },
  });
  if (!meta.ok || !start) {
    return { drafts: [], artifacts: [] };
  }
  const requested = requestedDraft({
    request: req,
    metadata: meta.value,
    route: { endpointClass: "provider", dialect: "anthropic-messages" },
    adapter: start.adapter,
    estimate: estimate(req, PRICES, { at: AT }),
    strict: { requested: false, applied: false },
    requestRef: start.request.ref ?? content(start.request.digest),
    ...(credentialMode ? { credentialMode } : {}),
  });
  const t = events[events.length - 1] as ModelEvent;
  const terminal =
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
  return {
    drafts: [
      requested.ok ? requested.value : requested.error,
      terminal?.ok ? terminal.value.draft : terminal?.error,
    ],
    artifacts: terminal?.ok
      ? terminal.value.artifacts.map((a) => new TextDecoder().decode(a.input.bytes))
      : [],
  };
}
