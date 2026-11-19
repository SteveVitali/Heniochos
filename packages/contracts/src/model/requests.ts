/**
 * Request-parameter provenance (SD-065; ADR-146; REQ-OBS-329; T3 §3.5), over T10's and T21's call
 * records and T33's content model (SD-062). Pure and I/O-free. The C0 request parameters, the endpoint
 * and `firstChunkMs` are bounded structural metadata. A request-derived string (a stop sequence), a
 * label outside the model's declared vocabulary and a raw receipt are captured content: they are
 * handed back as a `ContentInput` for the content store, which seals it from its first write (Q-48),
 * and never kept inline.
 */
import type { Value } from "../accounting.js";
import { canonicalize } from "../canonical.js";
import { refusal } from "../errors.js";
import type {
  ModelCallParams,
  ModelCallTiming,
  ModelEndpoint,
  Refusal,
  UInt,
} from "../generated/types.js";
import type { JsonValue } from "../json.js";
import { type Result, err, ok } from "../result.js";
import type { ContentInput } from "../run/content.js";

/** What a call was asked with, before it is split into metadata and captured content. */
export interface CallMetadataInput {
  readonly maxTokens?: number;
  readonly temperature?: number;
  readonly topP?: number;
  /** Request-derived stop strings: their count is metadata, the strings captured content. */
  readonly stop?: readonly string[];
  readonly reasoningLevel?: string;
  /** The reasoning labels the model's capability record declares; any other label is treated as content-derived. */
  readonly declaredLevels?: readonly string[];
  readonly stream: boolean;
  readonly endpoint: { readonly host: string; readonly port: number };
}
export interface CallMetadata {
  /** `heniochos/model/call-params@1` and `heniochos/model/endpoint@1`: bounded, with no request-derived text. */
  readonly params: ModelCallParams;
  readonly endpoint: ModelEndpoint;
  /** The content-derived fields, as one JSON document for the content store; absent when there are none. */
  readonly captured?: ContentInput;
}

const LABEL = /^\S{1,256}$/u;
const HOST = /^[A-Za-z0-9.:[\]-]{1,253}$/u;
const bounded = (n: unknown, max: number): boolean =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max;
const out = (what: string): Result<never, Refusal> =>
  err(refusal("metadata_out_of_bound", `${what} is outside its metadata bound`));
const json = (v: JsonValue, mediaType = "application/json"): Result<ContentInput, Refusal> => {
  const c = canonicalize(v);
  return c.ok ? ok({ bytes: new TextEncoder().encode(c.value), mediaType, class: "content" }) : c;
};

/**
 * Splits a call's request into its bounded metadata and its captured content: `maxTokens`,
 * `temperature`, `topP`, the stop count, a declared reasoning level, `stream` and the endpoint are
 * metadata; the stop strings and an undeclared reasoning label are captured. A value outside its
 * schema bound is refused `metadata_out_of_bound`, never clipped.
 */
export function callMetadata(input: CallMetadataInput): Result<CallMetadata, Refusal> {
  const { maxTokens, temperature, topP, stop, reasoningLevel, stream, endpoint } = input;
  if (maxTokens !== undefined && !(Number.isSafeInteger(maxTokens) && maxTokens >= 0)) {
    return out("maxTokens");
  }
  if (temperature !== undefined && !bounded(temperature, 2)) {
    return out("temperature");
  }
  if (topP !== undefined && !bounded(topP, 1)) {
    return out("topP");
  }
  if (typeof stream !== "boolean") {
    return out("stream");
  }
  if (reasoningLevel !== undefined && typeof reasoningLevel !== "string") {
    return out("reasoningLevel");
  }
  if (
    stop !== undefined &&
    // A guard on untyped input; `as unknown` keeps the declared type rather than `any[]`.
    !(Array.isArray(stop as unknown) && stop.every((s) => typeof s === "string" && s.length > 0))
  ) {
    return out("a stop sequence");
  }
  if (
    typeof endpoint?.host !== "string" ||
    !HOST.test(endpoint.host) ||
    !(Number.isInteger(endpoint.port) && endpoint.port >= 1 && endpoint.port <= 65535)
  ) {
    return out("the endpoint");
  }
  const declared =
    reasoningLevel !== undefined &&
    LABEL.test(reasoningLevel) &&
    (input.declaredLevels ?? []).includes(reasoningLevel);
  const params: ModelCallParams = {
    stream,
    ...(maxTokens !== undefined ? { maxTokens } : {}),
    ...(temperature !== undefined ? { temperature } : {}),
    ...(topP !== undefined ? { topP } : {}),
    ...(stop !== undefined ? { stopSequences: stop.length } : {}),
    ...(declared ? { reasoningLevel } : {}),
  };
  const content: Record<string, JsonValue> = {
    ...(stop !== undefined && stop.length > 0 ? { stop: [...stop] } : {}),
    ...(reasoningLevel !== undefined && !declared ? { reasoningLevel } : {}),
  };
  const base = { params, endpoint: { host: endpoint.host, port: endpoint.port } };
  if (Object.keys(content).length === 0) {
    return ok(base);
  }
  const captured = json(content);
  return captured.ok ? ok({ ...base, captured: captured.value }) : captured;
}

/** A raw provider receipt (usage, billing or response) as captured content, never structural metadata: JSON as its canonical text, bytes as they are. */
export function captureReceipt(
  raw: JsonValue | Uint8Array,
  mediaType?: string,
): Result<ContentInput, Refusal> {
  if (raw instanceof Uint8Array) {
    return ok({ bytes: raw, mediaType: mediaType ?? "application/octet-stream", class: "content" });
  }
  return json(raw, mediaType);
}

/** `heniochos/model/call-timing@1` from the first-chunk interval: a missing or unknown interval is `unknown`, never `0`. */
export function callTiming(firstChunk: Value<UInt>): ModelCallTiming {
  const ms = firstChunk.state === "known" ? Number(firstChunk.value) : Number.NaN;
  return { firstChunkMs: Number.isSafeInteger(ms) && ms >= 0 ? ms : "unknown" };
}
