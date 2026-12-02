/**
 * The pre-call estimate of a request body (S4:470; REQ-KRN-308; REQ-SEC-413; ADR-328): what the egress
 * broker, which holds only a call's bytes, estimates a metered call by. The Anthropic Messages body is
 * read back into the request parts it renders (`renderAnthropicRequest`), and `estimate`'s own count is
 * taken over them: its input tokens with their method and error bound, and the declared output cap. The
 * cost bound is the caller's, priced over its own tariff. A body this cannot read has no estimate, and a
 * key or block no recorded source states is not read (D-T44-2), so nothing in a body goes uncounted;
 * nor is a body that repeats a key, whose upstream may read another of the values than this does.
 */
import type { JsonObject, JsonValue } from "@heniochos/contracts";
import type { CallEstimate, ModelRequest } from "@heniochos/contracts/model";
import type { ModelDialect } from "./dialects.js";
import { heuristicTokens } from "./pricing.js";
import { ANTHROPIC_WIRE } from "./wire.js";

/** A body's estimate: the model it names, and `estimate`'s input tokens and output cap for it. */
export interface BodyEstimate extends Pick<CallEstimate, "inputTokens" | "outputCap"> {
  readonly model: string;
}
type Part = ModelRequest["messages"][number]["content"][number];
type Text = ModelRequest["system"][number];
const BLOCKS = ANTHROPIC_WIRE.blocks;
const FIELDS = [
  "model",
  "max_tokens",
  "stream",
  "system",
  "messages",
  "thinking",
  "output_config",
  "tools",
  "tool_choice",
];
/** `v` as an object, its keys all in `keys` when given; a cache marker adds no content, so any part may carry one. */
const object = (v: JsonValue | undefined, keys?: readonly string[]): JsonObject | undefined =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  Object.keys(v).every((k) => k === "cache_control" || !keys || keys.includes(k))
    ? (v as JsonObject)
    : undefined;
/** Every element as `read` reads it; undefined where one is unreadable, or `v` is no array. */
function all<T>(
  v: JsonValue | undefined,
  read: (x: JsonValue) => T | undefined,
): readonly T[] | undefined {
  const out = Array.isArray(v) ? v.map((x) => read(x as JsonValue)) : [undefined];
  return out.includes(undefined) ? undefined : (out as T[]);
}
const textOf = (v: JsonValue): Text | undefined => {
  const b = object(v, ["type", "text"]);
  return b?.type === BLOCKS.text && typeof b.text === "string"
    ? { type: "text", text: b.text }
    : undefined;
};
/** A string, or a list of text blocks. */
const texts = (v: JsonValue | undefined): readonly Text[] | undefined =>
  typeof v === "string" ? [{ type: "text", text: v }] : all(v, textOf);

function partOf(v: JsonValue): Part | undefined {
  const type = (v as JsonObject | null)?.type;
  if (type === BLOCKS.toolUse) {
    const b = object(v, ["type", "id", "name", "input"]);
    return typeof b?.id === "string" && typeof b.name === "string" && object(b.input)
      ? { type: "tool_call", call: b.id, name: b.name, argumentsJson: JSON.stringify(b.input) }
      : undefined;
  }
  if (type === BLOCKS.toolResult) {
    const b = object(v, ["type", "tool_use_id", "content", "is_error"]);
    const content = b && texts(b.content ?? []);
    return typeof b?.tool_use_id === "string" && content
      ? { type: "tool_result", call: b.tool_use_id, content, isError: b.is_error === true }
      : undefined;
  }
  if (type === BLOCKS.thinking) {
    const b = object(v, ["type", "thinking", "signature"]);
    return typeof b?.thinking === "string" && typeof b.signature === "string"
      ? { type: "reasoning", block: { text: b.thinking + b.signature, visibility: "full" } }
      : undefined;
  }
  return textOf(v);
}
/** Whether an object of `text`, which is valid JSON, repeats a key, compared as its escapes spell it. */
function repeatsKey(text: string): boolean {
  const open: Set<string>[] = [];
  for (const [token, name, colon] of text.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?|[[\]{}]/gu)) {
    if (token === "{" || token === "[") {
      open.push(new Set());
    } else if (token === "}" || token === "]") {
      open.pop();
    } else if (name !== undefined && colon !== undefined) {
      const key = JSON.parse(name) as string;
      const keys = open.at(-1);
      if (keys?.has(key)) {
        return true;
      }
      keys?.add(key);
    }
  }
  return false;
}
/** The request parts an Anthropic Messages body renders, or undefined where it is not one this reads. */
function readAnthropic(body: JsonValue) {
  const b = object(body, FIELDS);
  const system = b && (b.system === undefined ? [] : texts(b.system));
  const messages =
    b &&
    all(b.messages, (v) => {
      const m = object(v, ["role", "content"]);
      const content = typeof m?.content === "string" ? texts(m.content) : all(m?.content, partOf);
      return (m?.role === "user" || m?.role === "assistant") && content
        ? { role: m.role as "user" | "assistant", content }
        : undefined;
    });
  const tools =
    b &&
    all(b.tools ?? [], (v) => {
      const t = object(v, ["name", "description", "input_schema"]);
      return typeof t?.name === "string" && typeof t.description === "string" && t.input_schema
        ? {
            surfaceName: t.name,
            description: t.description,
            input: { form: "json" as const, schema: t.input_schema, strict: false },
          }
        : undefined;
    });
  const cap = b?.max_tokens;
  return typeof b?.model === "string" &&
    Number.isSafeInteger(cap) &&
    (cap as number) > 0 &&
    system &&
    messages &&
    tools
    ? { model: b.model, maxTokens: cap as number, parts: { system, messages, tools } }
    : undefined;
}

/** The pre-call estimate of a request body of `dialect`, or null for a body it cannot read. */
export function estimateBody(dialect: ModelDialect, body: Uint8Array): BodyEstimate | null {
  if (dialect !== "anthropic-messages") {
    return null;
  }
  let text: string;
  let value: JsonValue;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(body);
    value = JSON.parse(text) as JsonValue;
  } catch {
    // Not UTF-8, or not JSON: no estimate.
    return null;
  }
  const read = repeatsKey(text) ? undefined : readAnthropic(value);
  return read
    ? {
        model: read.model,
        inputTokens: heuristicTokens(read.parts as ModelRequest),
        outputCap: String(read.maxTokens),
      }
    : null;
}
