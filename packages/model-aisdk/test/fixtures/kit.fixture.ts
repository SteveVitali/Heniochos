// The model kit's fixture bundle (T20: a TypeScript data module beside the kit; SD-089, ADR-172).
// SYNTHETIC exchanges: none is a recorded provider exchange. Each is built by hand from the wire
// tables' cited event and field names (spikes/K4-adapter-probe/run.mjs:255–301, S4:472) and T35's
// dialect tables, plus the two stream events the adopted provider layer names and needs to close a
// message, `content_block_stop` and `message_stop` (@ai-sdk/anthropic@4.0.81 dist/index.js:710, :776,
// :4911, :5162; inspected code of the exact pin). The wire backend keeps those two as `raw` only (D-T44-2),
// so they change nothing it normalizes. Model ids, counts, call ids, text and continuation data are
// fictitious; the origin is a reserved `.test` name, so nothing can reach a provider. Prices and
// capabilities are TEST-ONLY copies of T35's fictitious fixtures (no real price ships, D-T35-3). The
// credential is built at run time with `fakeCredential` (no committed file holds a key-shaped string).
import { createHash, createHmac } from "node:crypto";
import {
  type ChargeRef,
  type ContentRef,
  type Decimal,
  type JsonObject,
  type RecordRef,
  type RunRef,
  fakeCredential,
} from "@heniochos/contracts";
import type {
  CallContent,
  CredentialHandle,
  ModelCapabilities,
  ModelRequest,
  PriceRecord,
  PriceTable,
} from "@heniochos/contracts/model";
import type { ArtifactRef } from "@heniochos/contracts/run";
import {
  type CallIdentity,
  EXCHANGE_FORMAT,
  type RecordedExchange,
  eventChunks,
  priceTableDigest,
} from "@heniochos/model";

export const BASE = "https://provider.test";
export const AT = "2001-01-01T00:00:00Z"; // synthetic call instant
export const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
export const RUN = { scope: SCOPE, run: "run-1" } as unknown as RunRef;
export const ref = (seq: number): RecordRef =>
  ({
    stream: { kind: "run", ref: RUN },
    seq,
    hash: `sha256:${String(seq % 10).repeat(64)}`,
  }) as unknown as RecordRef;
export const charge = (n: string): ChargeRef =>
  ({ scope: SCOPE, id: `charge-${n}` }) as unknown as ChargeRef;
export const content = (label: string): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: "conversation:conv-1",
    epoch: 1,
    digest: `hmac-sha256:${createHash("sha256").update(label).digest("hex")}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as unknown as ContentRef;
const d = (coefficient: string, scale = 0): Decimal => ({ coefficient, scale }) as Decimal;

/** Fictitious model ids on the Anthropic endpoint (test-only). */
export const MODEL = { endpoint: "anthropic", model: "test-model-alpha" } as const;
const source = { kind: "operator", retrievedAt: "2000-01-01T00:00:00Z" } as const; // synthetic: declared by the test, never retrieved
/** TEST-ONLY rates per 1,000,000 tokens, in USD (T35's fixture values). */
export const ALPHA = {
  key: MODEL,
  kind: "list",
  currency: "USD",
  denominator: "1000000",
  rates: {
    input: d("1"),
    output: d("5"),
    cacheRead: d("1", 1),
    cacheWrite: { "5m": d("125", 2), "1h": d("2") },
  },
  tiers: [
    {
      when: { promptTokensAbove: "1000" },
      rates: {
        input: d("2"),
        output: d("10"),
        cacheRead: d("2", 1),
        cacheWrite: { "5m": d("25", 1), "1h": d("4") },
      },
    },
  ],
  modifiers: { inferenceGeo: { "test-geo": d("11", 1) }, batch: d("5", 1) },
  source,
  validFrom: "2000-01-01T00:00:00Z",
} as unknown as PriceRecord;
const { tiers: _tiers, ...untiered } = ALPHA;
const ALPHA_OLD = {
  ...untiered,
  rates: { input: d("9"), output: d("9") },
  validFrom: "1999-01-01T00:00:00Z",
  validUntil: "2000-01-01T00:00:00Z",
} as unknown as PriceRecord;
export const EXPIRED = {
  ...ALPHA,
  key: { endpoint: "anthropic", model: "test-model-expired" },
  validUntil: "2000-06-01T00:00:00Z",
} as unknown as PriceRecord;
export const FREE = {
  key: { endpoint: "local:test@host", model: "test-model-local" },
  kind: "free",
  currency: "USD",
  denominator: "1000000",
  rates: { input: d("0"), output: d("0") },
  source,
  validFrom: "2000-01-01T00:00:00Z",
} as unknown as PriceRecord;
export const table = (entries: readonly PriceRecord[]): PriceTable =>
  ({ entries: [...entries], digest: priceTableDigest(entries) }) as PriceTable;
export const PRICES = table([ALPHA_OLD, ALPHA, EXPIRED, FREE]);
/** A TEST-ONLY declared capability record: every fact chosen, none observed. */
export const CAPS = {
  model: MODEL,
  source: { declared: true },
  limits: { contextTokens: 200000, maxOutputTokens: 4096 },
  tools: {
    supported: true,
    parallel: "unknown",
    forcedChoice: true,
    strictSchemas: true,
    deferral: "unknown",
    freeform: false,
    providerTools: "unknown",
  },
  reasoning: { modes: ["off", "budget"], continuity: "opaque", bindsToModel: "unknown" },
  cache: {
    mode: "explicit",
    minPrefixTokens: 1024,
    ttls: ["5m", "1h"],
    maxBreakpoints: 4,
    automaticOptIn: false,
  },
  context: { nativeCompaction: "unknown" },
  prompt: { midConversationSystem: "unknown" },
  sampling: { temperature: true, topP: "unknown" },
  usageFields: { cacheRead: true, cacheWrite: true, reasoning: false, cost: "none" },
} as unknown as ModelCapabilities;

export const IDENTITY: CallIdentity = {
  run: RUN,
  charge: charge("1"),
  observation: ref(5),
  enforcement: ref(2),
  observer: "model.kit",
};
/** A request on the fictitious model, with overrides. */
export const request = (over: Partial<ModelRequest> = {}): ModelRequest =>
  ({
    call: 1,
    attempt: 1,
    purpose: "main",
    model: MODEL,
    system: [{ type: "text", text: "You are a test." }],
    messages: [{ role: "user", content: [{ type: "text", text: "Say hello." }] }],
    output: { maxTokens: 64 },
    ...over,
  }) as ModelRequest;
/** A test-only key of the Anthropic pattern, built at run time. */
export const testKey = (): string => fakeCredential("anthropic-api-key", 45);
/** A direct handle over a value built at run time. */
export const directHandle = (value: string): CredentialHandle => ({
  kind: "direct",
  mode: "standalone",
  source: { resolve: async () => new TextEncoder().encode(value) },
});

/** An in-memory content store standing in for the run's (keyed refs under a fixed test key; no keystore). */
export function memoryContent(): CallContent & { readonly items: Map<string, Uint8Array> } {
  const items = new Map<string, Uint8Array>();
  const put = (bytes: Uint8Array): ArtifactRef => {
    const r = {
      origin: SCOPE,
      erasureScope: "conversation:conv-1",
      epoch: 1,
      digest: `hmac-sha256:${createHmac("sha256", "test-only-content-key").update(bytes).digest("hex")}`,
      digestDomain: "keyed-content@1",
      byteLength: bytes.length,
    } as unknown as ContentRef;
    items.set(r.digest, bytes);
    return r;
  };
  return {
    items,
    request: async (segments) => ({
      ok: true,
      value: { ref: put(new Uint8Array(Buffer.concat(segments.map((s) => Buffer.from(s))))) },
    }),
    capture: async (input) => ({ ok: true, value: { ref: put(input.bytes) } }),
    content: async (r) => {
      const bytes = items.get(r.digest);
      return bytes
        ? { state: "ok", bytes, mediaType: "application/octet-stream", losses: [] }
        : { state: "missing" };
    },
  };
}

const SYNTHETIC = {
  kind: "synthetic",
  basis:
    "hand-built from the wire tables' cited names and the adopted provider layer's stop events (T45)",
} as const;
const sse = (
  status: number,
  events: readonly JsonObject[],
  end?: "cut" | "stall",
): RecordedExchange => ({
  format: EXCHANGE_FORMAT,
  dialect: "anthropic-messages",
  provenance: SYNTHETIC,
  request: { method: "POST", path: "/v1/messages", headers: {} },
  response: {
    status,
    headers: { "content-type": "text/event-stream" },
    chunks: eventChunks(events.map((data) => ({ event: data.type as string, data }))),
    ...(end ? { end } : {}),
  },
});
const start = (usage?: JsonObject): JsonObject => ({
  type: "message_start",
  message: { id: "msg-test-1", model: `${MODEL.model}-snapshot`, ...(usage ? { usage } : {}) },
});
const block = (index: number, contentBlock: JsonObject): JsonObject => ({
  type: "content_block_start",
  index,
  content_block: contentBlock,
});
const delta = (index: number, d: JsonObject): JsonObject => ({
  type: "content_block_delta",
  index,
  delta: d,
});
const close = (index: number): JsonObject => ({ type: "content_block_stop", index });
const stop = (stopReason: string | null, usage?: JsonObject): JsonObject => ({
  type: "message_delta",
  delta: { stop_reason: stopReason },
  ...(usage ? { usage } : {}),
});
const END: JsonObject = { type: "message_stop" };
const USAGE = {
  input_tokens: 12,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
  output_tokens: 1,
};
const textOpen = [
  start(USAGE),
  block(0, { type: "text", text: "" }),
  delta(0, { type: "text_delta", text: "Hel" }),
  delta(0, { type: "text_delta", text: "lo" }),
];

export const TEXT = sse(200, [...textOpen, close(0), stop("end_turn", { output_tokens: 7 }), END]);
export const TOOL_ARGS = '{"path":"tests/test_protected.py","content":"x"}';
export const TOOL = sse(200, [
  start(USAGE),
  block(0, { type: "text", text: "" }),
  delta(0, { type: "text_delta", text: "Editing." }),
  close(0),
  block(1, { type: "tool_use", id: "call-test-1", name: "edit_file", input: {} }),
  delta(1, { type: "input_json_delta", partial_json: TOOL_ARGS.slice(0, 20) }),
  delta(1, { type: "input_json_delta", partial_json: TOOL_ARGS.slice(20) }),
  close(1),
  stop("tool_use", { output_tokens: 9 }),
  END,
]);
/** A tool call the length stop cut: its argument string is incomplete JSON. */
export const LENGTH = sse(200, [
  start(USAGE),
  block(0, { type: "tool_use", id: "call-test-2", name: "edit_file", input: {} }),
  delta(0, { type: "input_json_delta", partial_json: '{"path":"src/a.' }),
  stop("max_tokens", { output_tokens: 64 }),
  END,
]);
export const SIGNATURE = "test-only-continuation-AAAABBBBCCCC==";
export const REASONING = sse(200, [
  start(USAGE),
  block(0, { type: "thinking", thinking: "" }),
  delta(0, { type: "thinking_delta", thinking: "Think." }),
  delta(0, { type: "signature_delta", signature: SIGNATURE }),
  close(0),
  block(1, { type: "text", text: "" }),
  delta(1, { type: "text_delta", text: "Done." }),
  close(1),
  stop("end_turn", { output_tokens: 5 }),
  END,
]);
/** The cache pair: the first call writes the cached prefix, the second reads it. */
export const CACHE_WRITE = sse(200, [
  start({
    input_tokens: 4,
    cache_read_input_tokens: 0,
    cache_creation_input_tokens: 1100,
    output_tokens: 1,
  }),
  block(0, { type: "text", text: "" }),
  delta(0, { type: "text_delta", text: "One." }),
  close(0),
  stop("end_turn", { output_tokens: 3 }),
  END,
]);
export const CACHE_READ = sse(200, [
  start({
    input_tokens: 4,
    cache_read_input_tokens: 1100,
    cache_creation_input_tokens: 0,
    output_tokens: 1,
  }),
  block(0, { type: "text", text: "" }),
  delta(0, { type: "text_delta", text: "Two." }),
  close(0),
  stop("end_turn", { output_tokens: 3 }),
  END,
]);
/** A stop value no table lists, and no usage at all (the wire-only provider case: the provider layer refuses a message without usage). */
export const UNLISTED_STOP = sse(200, [
  start(),
  block(0, { type: "text", text: "" }),
  delta(0, { type: "text_delta", text: "?" }),
  close(0),
  stop("test_unlisted_stop"),
  END,
]);
export const CUT = sse(200, textOpen, "cut");
export const STALL = sse(200, textOpen, "stall");
/** A stream-level error event of a type no table lists: classified by its type, never by the 200 status. */
export const STREAM_ERROR = sse(200, [
  ...textOpen,
  { type: "error", error: { type: "test_unlisted_error", message: "synthetic" } },
]);
/** The usage of one `ANTHROPIC_USAGE_VECTORS` row as a stream: the input fields on the message start, the output on the stop. */
export function usageStream(
  raw: Record<string, unknown> | undefined,
  text = "x",
): RecordedExchange {
  const { output_tokens: outputTokens, ...input } = (raw ?? {}) as Record<string, number>;
  return sse(200, [
    start(raw ? (input as JsonObject) : undefined),
    block(0, { type: "text", text: "" }),
    ...(text ? [delta(0, { type: "text_delta", text })] : []),
    close(0),
    stop("end_turn", raw ? { output_tokens: outputTokens as number } : undefined),
    END,
  ]);
}
export const unanswered = (
  status: number,
  type: string | undefined,
  headers: Record<string, string> = {},
): RecordedExchange => ({
  format: EXCHANGE_FORMAT,
  dialect: "anthropic-messages",
  provenance: SYNTHETIC,
  request: { method: "POST", path: "/v1/messages", headers: {} },
  response: {
    status,
    headers: { "content-type": type ? "application/json" : "text/plain", ...headers },
    chunks: [
      type ? JSON.stringify({ type: "error", error: { type, message: "synthetic" } }) : "synthetic",
    ],
  },
});
export const NOT_FOUND = unanswered(404, "not_found_error");
export const UNAUTHORIZED = unanswered(401, "authentication_error");
export const RATE_LIMITED = unanswered(429, "test_unlisted_type", { "retry-after": "3" });
export const SERVER_ERROR = unanswered(500, "test_unlisted_type");
export const OVERLOADED = unanswered(529, undefined);
/** The live leg's recorded exchanges, for the real-provider case (T44, REQ-PLAT-412): none in a build context, so S6 has nothing to run. */
export const RECORDED: readonly RecordedExchange[] = [];
