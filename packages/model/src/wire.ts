/**
 * `@heniochos/model/wire`: the own Anthropic Messages wire backend (SD-088; ADR-170; REQ-KRN-310,
 * -314; K4 §3.8; package graph: "wire backend behind the model/wire subpath (fetch only)"). A test
 * instrument at C0 and the conformance oracle: it renders a request, sends it through the client's
 * gate with `fetch` only, and reads the server-sent events as raw facts. Every wire value below cites
 * the recorded source that states it, file:line (the data-provenance rule): the K4 spike's own thin
 * layer, which ran 391 calls against the provider (`spikes/K4-adapter-probe/run.mjs`, sheet
 * `docs/design/K4_artifacts/spike-adapter-probe.md`), and the design notes. A feature no recorded
 * source states is refused before anything is sent, never guessed (D-T44-2), and a stream event the
 * tables do not list is kept as `raw` only. The recorded-exchange format, its replay, the recorder
 * and the table cross-check are dialect-neutral and live in the main entry.
 */
import {
  type JsonObject,
  type JsonValue,
  type Refusal,
  canonicalize,
  digest,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { ModelRequest } from "@heniochos/contracts/model";
import { type BackendContext, type BackendPart, type ModelBackend, NO_KNOBS } from "./backend.js";

/** The provider origin the spike called (`run.mjs`:270). Tests never use it: they inject a replay fetch and a fictitious origin. */
export const ANTHROPIC_BASE_URL = "https://api.anthropic.com";

/** The Anthropic Messages wire tables. */
export const ANTHROPIC_WIRE = Object.freeze({
  path: "/v1/messages", // run.mjs:270; S4:469
  headers: Object.freeze({ "anthropic-version": "2023-06-01", "content-type": "application/json" }), // run.mjs:270; sheet :23
  credentialSlot: "x-api-key", // run.mjs:270; S4:374
  /** The stream events the tables map; any other is kept as `raw` only. */
  events: Object.freeze({
    messageStart: "message_start",
    blockStart: "content_block_start",
    blockDelta: "content_block_delta",
    messageDelta: "message_delta",
    error: "error",
  }), // run.mjs:291–301
  deltas: Object.freeze({
    text: "text_delta",
    thinking: "thinking_delta",
    signature: "signature_delta",
    toolInput: "input_json_delta",
  }), // run.mjs:295–298
  blocks: Object.freeze({
    text: "text",
    thinking: "thinking",
    toolUse: "tool_use",
    toolResult: "tool_result",
  }), // run.mjs:342 (text), :323–324 (thinking, tool_use), :365 (tool_result)
  /** A cache marker: only the provider-default form is recorded, on a system block (run.mjs:342; sheet :248). */
  cacheMarker: Object.freeze({ type: "ephemeral" }),
  /** Thinking off, and adaptive thinking with summarized display at an effort (run.mjs:343; sheet :42, :219, :246). */
  thinking: Object.freeze({
    off: Object.freeze({ type: "disabled" }),
    adaptive: "adaptive",
    summarized: "summarized",
  }),
  toolChoiceAuto: Object.freeze({ type: "auto" }), // run.mjs:344
});
/** The stream event names the wire tables map, for `tableGaps`. */
export const ANTHROPIC_WIRE_EVENTS: readonly string[] = Object.freeze(
  Object.values(ANTHROPIC_WIRE.events),
);

const WIRE_KIND = "@heniochos/model#wire-anthropic-messages";
/** The wire backend's version, held equal to the package version by a test. */
export const WIRE_VERSION = "0.9.0";

/** The most of a provider's error text the backend keeps for the redacted error body. */
const ERROR_TEXT_LIMIT = 65_536;
const isObject = (v: unknown): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

/**
 * A typed refusal for what the recorded sources do not state (D-T44-2): stop sequences, output
 * formats, a tool choice other than `auto`, budget or non-summarized reasoning, text-form or
 * deferred tools, cache directives other than the provider default on the system prompt, media,
 * content-reference tool results, redacted reasoning, and a replayed reasoning block without its
 * continuation data. Each code names what is missing.
 */
export function checkAnthropicRequest(request: ModelRequest): Refusal | undefined {
  const no = (code: string, why: string, path: readonly (string | number)[]) =>
    refusal(code, why, path);
  if (request.output.stop?.length) {
    return no(
      "stop_sequences_unrecorded",
      "no recorded source states the wire field for stop sequences",
      ["output", "stop"],
    );
  }
  if (request.output.format) {
    return no(
      "output_format_unrecorded",
      "no recorded source states the wire field for an output format",
      ["output", "format"],
    );
  }
  if (request.toolChoice !== undefined && request.toolChoice !== "auto") {
    return no("tool_choice_unrecorded", "only the auto tool choice is recorded", ["toolChoice"]);
  }
  const r = request.reasoning;
  if (
    r &&
    (r.mode === "budget" || (r.mode === "effort" && (r.display !== "summary" || !r.effort)))
  ) {
    return no(
      "reasoning_mode_unrecorded",
      "recorded reasoning is off, provider-default, or an effort with summarized display",
      ["reasoning"],
    );
  }
  for (const [i, t] of (request.tools ?? []).entries()) {
    if (t.input.form !== "json" || t.defer) {
      return no("tool_form_unrecorded", "recorded tools are JSON-schema tools, not deferred", [
        "tools",
        i,
      ]);
    }
    if (Object.keys(t.providerOptions ?? {}).length) {
      return no(
        "knob_undeclared",
        "a tool's providerOptions keys are declared knobs; the wire backend declares none",
        ["tools", i, "providerOptions"],
      );
    }
  }
  for (const [i, d] of (request.cache ?? []).entries()) {
    if (
      d.at !== "system" ||
      d.ttl !== "provider" ||
      d.key !== undefined ||
      !request.system.length
    ) {
      return no(
        "cache_directive_unrecorded",
        "the recorded cache marker is the provider-default one on the system prompt",
        ["cache", i],
      );
    }
  }
  for (const [m, msg] of request.messages.entries()) {
    for (const [c, part] of msg.content.entries()) {
      const at = ["messages", m, "content", c];
      if (part.type === "media") {
        return no("media_unrecorded", "no recorded source states the media block", at);
      }
      if ((msg.role === "tool") !== (part.type === "tool_result")) {
        return no(
          "tool_message_invalid",
          "a tool message carries tool results only, and only a tool message does",
          at,
        );
      }
      if (part.type === "tool_result" && part.content.some((x) => x.type !== "text")) {
        return no("tool_result_ref_unrecorded", "a C0 tool result is text", at);
      }
      if (part.type === "tool_call" && !isObject(safeParse(part.argumentsJson))) {
        return no(
          "tool_call_arguments_invalid",
          "a replayed tool call's arguments are a JSON object",
          at,
        );
      }
      if (
        part.type === "reasoning" &&
        (part.block.visibility === "redacted" || !part.block.continuation)
      ) {
        return no(
          "continuation_missing",
          "a replayed reasoning block carries its continuation data",
          at,
        );
      }
    }
  }
  return undefined;
}
function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

const TOP_LEVEL_COMBINATORS: readonly string[] = ["allOf", "anyOf", "oneOf"];
/**
 * A tool's input schema as the Messages API takes it: a top-level `oneOf`, `anyOf` or `allOf` left out,
 * which the provider refuses ("input_schema does not support oneOf, allOf, or anyOf at the top level";
 * ADR-418). Nested ones and every other key stay, and a schema with none is the declared object itself.
 * The tool's own validation before dispatch still holds the whole declared schema.
 */
function providerSchema(schema: JsonValue): JsonValue {
  return isObject(schema) && TOP_LEVEL_COMBINATORS.some((k) => Object.hasOwn(schema, k))
    ? Object.fromEntries(Object.entries(schema).filter(([k]) => !TOP_LEVEL_COMBINATORS.includes(k)))
    : schema;
}

/** The request body (JSON, before canonicalization), with each replayed reasoning block's continuation as `signatures` gives it, in order. */
export function renderAnthropicRequest(
  request: ModelRequest,
  signatures: readonly string[] = [],
): JsonObject {
  let s = 0;
  const content = (part: ModelRequest["messages"][number]["content"][number]): JsonValue => {
    switch (part.type) {
      case "text":
        return { type: ANTHROPIC_WIRE.blocks.text, text: part.text };
      case "tool_call":
        return {
          type: ANTHROPIC_WIRE.blocks.toolUse,
          id: part.call,
          name: part.name,
          input: JSON.parse(part.argumentsJson) as JsonValue,
        };
      case "tool_result":
        return {
          type: ANTHROPIC_WIRE.blocks.toolResult,
          tool_use_id: part.call,
          content: part.content.map((x) => (x.type === "text" ? x.text : "")).join(""),
          ...(part.isError ? { is_error: true } : {}),
        }; // is_error: A4:477
      case "reasoning":
        return {
          type: ANTHROPIC_WIRE.blocks.thinking,
          thinking: part.block.text,
          signature: signatures[s++] ?? "",
        };
      default:
        return null;
    }
  };
  const cached = (request.cache ?? []).some((d) => d.at === "system");
  const r = request.reasoning;
  return {
    model: request.model.model,
    max_tokens: request.output.maxTokens,
    stream: true,
    ...(request.system.length
      ? {
          system: request.system.map((b, i) => ({
            type: ANTHROPIC_WIRE.blocks.text,
            text: b.text,
            ...(cached && i === request.system.length - 1
              ? { cache_control: { ...ANTHROPIC_WIRE.cacheMarker } }
              : {}),
          })),
        }
      : {}),
    messages: request.messages.map((m) => ({
      role: m.role === "tool" ? "user" : m.role,
      content: m.content.map(content),
    })),
    ...(r?.mode === "off" ? { thinking: { ...ANTHROPIC_WIRE.thinking.off } } : {}),
    ...(r?.mode === "effort"
      ? {
          thinking: {
            type: ANTHROPIC_WIRE.thinking.adaptive,
            display: ANTHROPIC_WIRE.thinking.summarized,
          },
          output_config: { effort: r.effort as string },
        }
      : {}),
    ...(request.tools?.length
      ? {
          tools: request.tools.map((t) => ({
            name: t.surfaceName,
            description: t.description,
            input_schema: providerSchema((t.input as { schema: JsonValue }).schema),
          })),
        }
      : {}),
    ...(request.tools?.length && request.toolChoice === "auto"
      ? { tool_choice: { ...ANTHROPIC_WIRE.toolChoiceAuto } }
      : {}),
  };
}

/** Server-sent events from a body: blocks split on a blank line, `event:` and `data:` lines, data lines joined (run.mjs:255–266). */
export async function* serverSentEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<{ readonly event: string; readonly data: string }> {
  const decoder = new TextDecoder();
  let buf = "";
  for await (const chunk of body) {
    buf += decoder.decode(chunk, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const block = buf.slice(0, i);
      buf = buf.slice(i + 2);
      let event = "message";
      const data: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) {
          event = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          data.push(line.slice(5).trimStart());
        }
      }
      if (data.length) {
        yield { event, data: data.join("\n") };
      }
    }
  }
}

/** One stream event's parts (raw facts only). */
function partsOf(d: JsonObject, status: number): BackendPart[] {
  const E = ANTHROPIC_WIRE.events;
  const D = ANTHROPIC_WIRE.deltas;
  const B = ANTHROPIC_WIRE.blocks;
  const index = typeof d.index === "number" ? d.index : -1;
  switch (d.type) {
    case E.messageStart: {
      const m = isObject(d.message) ? d.message : {};
      const model = str(m.model);
      return [
        {
          type: "message",
          ...(model !== undefined ? { responseModel: model } : {}),
          ...(isObject(m.usage) ? { usage: m.usage } : {}),
        },
      ];
    }
    case E.blockStart: {
      const cb = isObject(d.content_block) ? d.content_block : {};
      const t = str(cb.type);
      if (t === B.text) {
        return [
          { type: "block", block: index, kind: "text" },
          ...(str(cb.text)
            ? [{ type: "text" as const, block: index, delta: cb.text as string }]
            : []),
        ];
      }
      if (t === B.thinking) {
        return [
          { type: "block", block: index, kind: "reasoning" },
          ...(str(cb.thinking)
            ? [{ type: "reasoning" as const, block: index, delta: cb.thinking as string }]
            : []),
          ...(str(cb.signature)
            ? [{ type: "continuation" as const, block: index, delta: cb.signature as string }]
            : []),
        ];
      }
      if (t === B.toolUse) {
        const call = str(cb.id);
        const name = str(cb.name);
        return [
          {
            type: "block",
            block: index,
            kind: "tool",
            ...(call ? { call } : {}),
            ...(name ? { name } : {}),
            ...(cb.input !== undefined ? { input: cb.input } : {}),
          },
        ];
      }
      return [
        { type: "block", block: index, kind: "other", ...(t ? { label: t.slice(0, 64) } : {}) },
      ];
    }
    case E.blockDelta: {
      const delta = isObject(d.delta) ? d.delta : {};
      const pick = (field: string) => str(delta[field]) ?? "";
      if (delta.type === D.text) {
        return [{ type: "text", block: index, delta: pick("text") }];
      }
      if (delta.type === D.thinking) {
        return [{ type: "reasoning", block: index, delta: pick("thinking") }];
      }
      if (delta.type === D.signature) {
        return [{ type: "continuation", block: index, delta: pick("signature") }];
      }
      if (delta.type === D.toolInput) {
        return [{ type: "tool_input", block: index, delta: pick("partial_json") }];
      }
      return [];
    }
    case E.messageDelta: {
      const delta = isObject(d.delta) ? d.delta : {};
      const raw = str(delta.stop_reason);
      return [
        {
          type: "stop",
          ...(raw !== undefined ? { raw } : {}),
          ...(isObject(delta.stop_details) ? { detail: delta.stop_details } : {}),
          ...(isObject(d.usage) ? { usage: d.usage } : {}),
        },
      ];
    }
    case E.error: {
      const providerType = str(isObject(d.error) ? d.error.type : undefined);
      return [
        {
          type: "failure",
          failure: { kind: "http", status, ...(providerType ? { providerType } : {}) },
          body: JSON.stringify(d),
        },
      ];
    }
    default:
      return [];
  }
}

const identity = { kind: WIRE_KIND as `${string}#${string}`, version: WIRE_VERSION };

/** The Anthropic Messages wire backend: no knobs (none has a recorded wire field and an observed effect, ADR-169), the dialect's two headers and the `x-api-key` slot. */
export function createWireBackend(): ModelBackend {
  return Object.freeze({
    identity: {
      ...identity,
      implDigest: unwrap(digest({ ...identity, wire: ANTHROPIC_WIRE }), "model"),
    },
    dialect: "anthropic-messages",
    headers: Object.keys(ANTHROPIC_WIRE.headers),
    credentialSlot: ANTHROPIC_WIRE.credentialSlot,
    knobs: NO_KNOBS,
    check: (request: ModelRequest) => checkAnthropicRequest(request),
    open: (request: ModelRequest, ctx: BackendContext) => openWire(request, ctx),
  } satisfies ModelBackend);
}

async function* openWire(
  request: ModelRequest,
  ctx: BackendContext,
): AsyncGenerator<BackendPart, void, undefined> {
  // Continuation data is read back and sent unchanged (REQ-KRN-310): the bytes as stored, as UTF-8 text.
  const signatures: string[] = [];
  for (const m of request.messages) {
    for (const part of m.content) {
      if (part.type !== "reasoning") {
        continue;
      }
      const read =
        part.block.continuation && ctx.content
          ? await ctx.content
              .content(part.block.continuation.ref, { signal: ctx.signal })
              .catch(() => undefined)
          : undefined;
      if (read?.state !== "ok") {
        return yield {
          type: "refused",
          refusal: refusal(
            "continuation_unavailable",
            "a replayed reasoning block's continuation data reads back from the content store",
          ),
        };
      }
      signatures.push(new TextDecoder().decode(read.bytes));
    }
  }
  for (const t of request.tools ?? []) {
    if (t.input.form === "json" && t.input.strict) {
      ctx.warn("strict_not_applied", { tool: t.surfaceName.slice(0, 64) });
    }
  }
  const body = canonicalize(renderAnthropicRequest(request, signatures));
  if (!body.ok) {
    return yield { type: "refused", refusal: body.error };
  }
  let res: Response;
  try {
    // The wire path goes under the base's own path (a brokered route base or a gateway's), never in its place.
    res = await ctx.fetch(new URL(`${ctx.baseUrl.replace(/\/+$/u, "")}${ANTHROPIC_WIRE.path}`), {
      method: "POST",
      headers: { ...ANTHROPIC_WIRE.headers },
      body: body.value,
      signal: ctx.signal,
    });
  } catch {
    return yield {
      type: "failure",
      failure: { kind: ctx.signal.aborted ? "aborted" : "transport" },
    };
  }
  if (!res.ok || !res.body) {
    let text: string | undefined;
    try {
      text = (await res.text()).slice(0, ERROR_TEXT_LIMIT);
    } catch {
      text = undefined;
    }
    // The error envelope `{ type: "error", error: { type, message } }` (S4:472; run.mjs:301).
    const parsed = text === undefined ? undefined : safeParse(text);
    const providerType =
      isObject(parsed) && isObject(parsed.error) ? str(parsed.error.type) : undefined;
    const retryAfter = res.headers.get("retry-after") ?? undefined;
    return yield {
      type: "failure",
      failure: {
        kind: "http",
        status: res.status,
        ...(providerType ? { providerType } : {}),
        ...(retryAfter !== undefined ? { retryAfter } : {}),
      },
      ...(text !== undefined ? { body: text } : {}),
    };
  }
  try {
    for await (const { data } of serverSentEvents(res.body)) {
      const d = safeParse(data);
      if (!isObject(d)) {
        return yield { type: "failure", failure: { kind: "transport" } };
      }
      yield { type: "raw", value: d };
      yield* partsOf(d, res.status);
    }
  } catch {
    yield { type: "failure", failure: { kind: ctx.signal.aborted ? "aborted" : "transport" } };
  }
}
