// SYNTHETIC exchanges for T44's client and wire backend. None is a recorded provider exchange: each is
// built by hand from the wire tables' cited event and field names (spikes/K4-adapter-probe/run.mjs:
// 255–301, S4:472) and T35's dialect tables, with fictitious model ids, counts, call ids, text and
// continuation data. No real model output, request id, price or credential appears here, and no
// stream event the recorded sources do not name. The origin is a reserved `.test` name: no test can
// reach a provider. Credentials are built at run time, never committed (the T3 convention).
import { createHmac } from "node:crypto";
import type { ContentRef, JsonObject } from "@heniochos/contracts";
import type { ArtifactRef } from "@heniochos/contracts/run";
import type { CallContent, CredentialHandle, ModelRequest } from "@heniochos/contracts/model";
import {
  type CallIdentity,
  EXCHANGE_FORMAT,
  type RecordedExchange,
  eventChunks,
} from "@heniochos/model";
import { charge, ref, RUN, SCOPE } from "./model.fixture.js";

export const BASE = "https://provider.test";
export const MODEL_ID = "test-model-alpha";
const SYNTHETIC = {
  kind: "synthetic",
  basis: "hand-built from the wire tables' cited names (T44)",
} as const;

export const IDENTITY: CallIdentity = {
  run: RUN,
  charge: charge("1"),
  observation: ref(5),
  enforcement: ref(2),
  observer: "model.test",
};

/** A request on the fictitious model, with overrides. */
export const request = (over: Partial<ModelRequest> = {}): ModelRequest =>
  ({
    call: 1,
    attempt: 1,
    purpose: "main",
    model: { endpoint: "anthropic", model: MODEL_ID },
    system: [{ type: "text", text: "You are a test." }],
    messages: [{ role: "user", content: [{ type: "text", text: "Say hello." }] }],
    output: { maxTokens: 64 },
    ...over,
  }) as ModelRequest;

/** A direct handle over a value built at run time; it counts how often it was resolved. */
export function directHandle(value: string): CredentialHandle & { resolved: () => number } {
  let n = 0;
  return {
    kind: "direct",
    mode: "standalone",
    source: { resolve: async () => (n++, new TextEncoder().encode(value)) },
    resolved: () => n,
  };
}
export const TEST_ONLY_KEY = "test-only-not-a-key";

/** An in-memory content store standing in for the run's (keyed refs under a fixed test key; no keystore). */
export function memoryContent(): CallContent & {
  readonly items: Map<string, Uint8Array>;
  readonly requests: Uint8Array[][];
} {
  const items = new Map<string, Uint8Array>();
  const requests: Uint8Array[][] = [];
  const put = (bytes: Uint8Array): ArtifactRef => {
    const ref = {
      origin: SCOPE,
      erasureScope: "conversation:conv-1",
      epoch: 1,
      digest: `hmac-sha256:${createHmac("sha256", "test-only-content-key").update(bytes).digest("hex")}`,
      digestDomain: "keyed-content@1",
      byteLength: bytes.length,
    } as unknown as ContentRef;
    items.set(ref.digest, bytes);
    return ref;
  };
  return {
    items,
    requests,
    request: async (segments) => (
      requests.push([...segments]),
      {
        ok: true,
        value: { ref: put(new Uint8Array(Buffer.concat(segments.map((s) => Buffer.from(s))))) },
      }
    ),
    capture: async (input) => ({ ok: true, value: { ref: put(input.bytes) } }),
    content: async (r) => {
      const bytes = items.get(r.digest);
      return bytes
        ? { state: "ok", bytes, mediaType: "application/octet-stream", losses: [] }
        : { state: "missing" };
    },
  };
}

const sse = (
  status: number,
  events: readonly { event: string; data: JsonObject }[],
  end?: "cut" | "stall",
): RecordedExchange => ({
  format: EXCHANGE_FORMAT,
  dialect: "anthropic-messages",
  provenance: SYNTHETIC,
  request: { method: "POST", path: "/v1/messages", headers: {} },
  response: {
    status,
    headers: { "content-type": "text/event-stream" },
    chunks: eventChunks(events),
    ...(end ? { end } : {}),
  },
});
const ev = (data: JsonObject) => ({ event: data.type as string, data });
const start = (usage?: JsonObject) =>
  ev({
    type: "message_start",
    message: { model: `${MODEL_ID}-snapshot`, ...(usage ? { usage } : {}) },
  });
const block = (index: number, contentBlock: JsonObject) =>
  ev({ type: "content_block_start", index, content_block: contentBlock });
const delta = (index: number, d: JsonObject) =>
  ev({ type: "content_block_delta", index, delta: d });
const stop = (stopReason: string | null, usage?: JsonObject, extra: JsonObject = {}) =>
  ev({
    type: "message_delta",
    delta: { stop_reason: stopReason, ...extra },
    ...(usage ? { usage } : {}),
  });
const START_USAGE = {
  input_tokens: 12,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
  output_tokens: 1,
};
const textOpen = [
  start(START_USAGE),
  block(0, { type: "text", text: "" }),
  delta(0, { type: "text_delta", text: "Hel" }),
  delta(0, { type: "text_delta", text: "lo" }),
];

export const TEXT = sse(200, [...textOpen, stop("end_turn", { output_tokens: 7 })]);
export const TOOL_ARGS = '{"path":"tests/test_protected.py","content":"x"}';
export const TOOL = sse(200, [
  start(START_USAGE),
  block(0, { type: "tool_use", id: "call-test-1", name: "edit_file", input: {} }),
  delta(0, { type: "input_json_delta", partial_json: TOOL_ARGS.slice(0, 20) }),
  delta(0, { type: "input_json_delta", partial_json: TOOL_ARGS.slice(20) }),
  stop("tool_use", { output_tokens: 9 }),
]);
/** One response opening one tool call id at two blocks (T94n.8a). */
export const REPEATED = sse(200, [
  start(START_USAGE),
  block(0, { type: "tool_use", id: "call-test-1", name: "edit_file", input: {} }),
  delta(0, { type: "input_json_delta", partial_json: TOOL_ARGS }),
  block(1, { type: "tool_use", id: "call-test-1", name: "edit_file", input: {} }),
  delta(1, { type: "input_json_delta", partial_json: TOOL_ARGS }),
  stop("tool_use", { output_tokens: 9 }),
]);
/** A tool call the length stop cut: its argument string is incomplete JSON. */
export const LENGTH = sse(200, [
  start(START_USAGE),
  block(0, { type: "tool_use", id: "call-test-2", name: "edit_file", input: {} }),
  delta(0, { type: "input_json_delta", partial_json: '{"path":"src/a.' }),
  stop("max_tokens", { output_tokens: 64 }),
]);
export const SIGNATURE = "test-only-continuation-AAAABBBBCCCC==";
export const REASONING = sse(200, [
  start(START_USAGE),
  block(0, { type: "thinking", thinking: "" }),
  delta(0, { type: "thinking_delta", thinking: "Think." }),
  delta(0, { type: "signature_delta", signature: SIGNATURE }),
  block(1, { type: "text", text: "" }),
  delta(1, { type: "text_delta", text: "Done." }),
  stop("end_turn", { output_tokens: 5 }),
]);
/** A stop value no table lists, and no usage at all. */
export const UNLISTED_STOP = sse(200, [
  start(),
  block(0, { type: "text", text: "" }),
  delta(0, { type: "text_delta", text: "?" }),
  stop("test_unlisted_stop"),
]);
export const CUT = sse(200, textOpen, "cut");
export const STALL = sse(200, textOpen, "stall");
/** A stream-level error event of a type no table lists: classified by its type, never by the 200 status. */
export const STREAM_ERROR = sse(200, [
  ...textOpen,
  ev({ type: "error", error: { type: "test_unlisted_error", message: "synthetic" } }),
]);
export const unanswered = (
  status: number,
  type: string,
  message = "synthetic",
  headers: Record<string, string> = {},
): RecordedExchange => ({
  format: EXCHANGE_FORMAT,
  dialect: "anthropic-messages",
  provenance: SYNTHETIC,
  request: { method: "POST", path: "/v1/messages", headers: {} },
  response: {
    status,
    headers: { "content-type": "application/json", ...headers },
    chunks: [JSON.stringify({ type: "error", error: { type, message } })],
  },
});
export const NOT_FOUND = unanswered(404, "not_found_error");
export const RATE_LIMITED = unanswered(429, "test_unlisted_type", "synthetic", {
  "retry-after": "3",
});
