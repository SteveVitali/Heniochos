/**
 * `@heniochos/model-aisdk`: the model part's default backend (spec §6.1; K4 §3.8, §7.1; REQ-KRN-313,
 * -303; ADR-173). The Anthropic Messages dialect over the AI SDK provider layer, consumed through
 * `LanguageModelV4.doStream()` only and plugged into T44's backend seam, so the client keeps the dispatch
 * gate, the credential, the request digest, the normalized events and the records. Every value the client
 * maps comes from a raw field: `finishReason.raw`, `usage.raw`, `providerMetadata` (the message-start
 * usage and model), the raw chunks, and the transport's own status and `retry-after`.
 *
 * Nothing goes out that the oracle would not send. The backend accepts exactly the requests the wire
 * backend accepts (`checkAnthropicRequest`), switches off the provider layer's default tool-input
 * streaming flag (K4 F9), and before anything is sent compares the provider layer's rendered body with
 * the wire tables' rendering of the same request (consecutive same-role turns merged, as the provider
 * layer groups them): a difference is refused before dispatch, and an equal body is sent in canonical
 * form. The provider layer makes one HTTP attempt per `doStream` (its retries live in the `ai` core,
 * which is not a dependency; K4 F7), and the client's gate refuses a second one. Third-party code is
 * imported only here (spec §2.4 invariant 4).
 */
import {
  APICallError,
  type LanguageModelV4,
  type LanguageModelV4CallOptions,
  type LanguageModelV4Prompt,
  type LanguageModelV4StreamPart,
} from "@ai-sdk/provider";
import {
  type JsonObject,
  type JsonValue,
  canonicalize,
  digest,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { ModelRequest } from "@heniochos/contracts/model";
import {
  type BackendContext,
  type BackendPart,
  type ModelBackend,
  NO_KNOBS,
} from "@heniochos/model";
import {
  ANTHROPIC_WIRE,
  checkAnthropicRequest,
  renderAnthropicRequest,
} from "@heniochos/model/wire";

/** The adopted provider layer: the exact pins of `package.json` and the one provider-spec major the backend supports. */
export const AISDK_ADOPTION = Object.freeze({
  packages: Object.freeze({ "@ai-sdk/anthropic": "4.0.81", "@ai-sdk/provider": "4.0.28" }),
  specificationVersion: "v4" as const,
});
/** The backend's version, held equal to the package version by a test. */
export const AISDK_BACKEND_VERSION = "0.2.0";

/** Builds the provider layer's language model for one attempt, over the transport the backend hands it. */
export type LanguageModelFactory = (settings: {
  readonly modelId: string;
  readonly baseURL: string;
  readonly fetch: typeof fetch;
}) => LanguageModelV4 | PromiseLike<LanguageModelV4>;
export interface AiSdkBackendOptions {
  /** The provider layer's model (default: `@ai-sdk/anthropic`'s Messages model, with the backend's transport and no ambient setting). */
  readonly languageModel?: LanguageModelFactory;
}

/** The value the provider layer puts in the credential slot; the gate strips it and sets the handle's secret at dispatch. */
const SLOT_PLACEHOLDER = "heniochos-credential-slot";
const ERROR_TEXT_LIMIT = 65_536;
/**
 * The backend's component kind, `<package>#<export>` (REQ-DX-132; `identifierPatterns.componentKind`): the
 * export that creates it. The record's endpoint class, product and dialect carry the rest (T94n.6).
 */
const KIND = "@heniochos/model-aisdk#createAiSdkBackend";
const MESSAGES = "/messages";
const isObject = (v: unknown): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const safeParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};
/** The provider's error type in an error envelope `{ type: "error", error: { type } }` or a bare stream error `{ type, message }`. */
const errorType = (v: unknown): string | undefined => {
  if (!isObject(v)) {
    return undefined;
  }
  return isObject(v.error) ? str(v.error.type) : v.type !== "error" ? str(v.type) : undefined;
};
const anthropic = (p: { readonly providerMetadata?: unknown }): JsonObject =>
  isObject(p.providerMetadata) && isObject(p.providerMetadata.anthropic)
    ? p.providerMetadata.anthropic
    : {};
const TOP_LEVEL_COMBINATORS: readonly string[] = ["allOf", "anyOf", "oneOf"];
/** A tool's input schema as the wire oracle renders it: a top-level `oneOf`, `anyOf` or `allOf` left out, which the provider refuses (ADR-418); nested ones and every other key stay. */
const providerSchema = (schema: object): object =>
  isObject(schema) && TOP_LEVEL_COMBINATORS.some((k) => Object.hasOwn(schema, k))
    ? Object.fromEntries(Object.entries(schema).filter(([k]) => !TOP_LEVEL_COMBINATORS.includes(k)))
    : schema;

/**
 * `@ai-sdk/anthropic`'s Messages model with the backend's transport, base URL and slot placeholder, so it
 * reads no ambient setting for them. The package is loaded at the first attempt, not at import: its module
 * reads `ANTHROPIC_BASE_URL` for a default instance and its schema library adds two globals when it loads,
 * and importing this package must have no effect (REQ-DX-120).
 */
const defaultModel: LanguageModelFactory = async ({ modelId, baseURL, fetch }) =>
  (await import("@ai-sdk/anthropic"))
    .createAnthropic({ baseURL, apiKey: SLOT_PLACEHOLDER, fetch })
    .languageModel(modelId);

type AssistantContent = Extract<
  LanguageModelV4Prompt[number],
  { readonly role: "assistant" }
>["content"];

/** The provider layer's prompt for `request`: system blocks (the last one cached on the provider default), turns, tool calls and results, replayed reasoning with its continuation. */
function promptOf(request: ModelRequest, signatures: readonly string[]): LanguageModelV4Prompt {
  const cached = (request.cache ?? []).some((d) => d.at === "system");
  const names = new Map<string, string>();
  let s = 0;
  const prompt: LanguageModelV4Prompt = request.system.map((b, i) => ({
    role: "system" as const,
    content: b.text,
    ...(cached && i === request.system.length - 1
      ? { providerOptions: { anthropic: { cacheControl: { ...ANTHROPIC_WIRE.cacheMarker } } } }
      : {}),
  }));
  for (const m of request.messages) {
    if (m.role === "tool") {
      prompt.push({
        role: "tool",
        content: m.content.flatMap((p) =>
          p.type === "tool_result"
            ? [
                {
                  type: "tool-result" as const,
                  toolCallId: p.call,
                  toolName: names.get(p.call) ?? "",
                  output: {
                    type: p.isError ? ("error-text" as const) : ("text" as const),
                    value: p.content.map((x) => (x.type === "text" ? x.text : "")).join(""),
                  },
                },
              ]
            : [],
        ),
      });
      continue;
    }
    const content: AssistantContent = [];
    for (const p of m.content) {
      if (p.type === "text") {
        content.push({ type: "text", text: p.text });
      } else if (p.type === "tool_call") {
        names.set(p.call, p.name);
        content.push({
          type: "tool-call",
          toolCallId: p.call,
          toolName: p.name,
          input: safeParse(p.argumentsJson),
        });
      } else if (p.type === "reasoning") {
        content.push({
          type: "reasoning",
          text: p.block.text,
          providerOptions: { anthropic: { signature: signatures[s++] ?? "" } },
        });
      }
    }
    prompt.push(
      m.role === "user"
        ? { role: "user", content: content.flatMap((c) => (c.type === "text" ? [c] : [])) }
        : { role: "assistant", content },
    );
  }
  return prompt;
}

/** The provider layer's call options: the C0 request features only, its tool-input streaming flag switched off, raw chunks on. */
function optionsOf(
  request: ModelRequest,
  signatures: readonly string[],
  signal: AbortSignal,
): LanguageModelV4CallOptions {
  const r = request.reasoning;
  const tools = (request.tools ?? []).map((t) => ({
    type: "function" as const,
    name: t.surfaceName,
    description: t.description,
    inputSchema: providerSchema((t.input as { readonly schema: object }).schema),
  }));
  const thinking =
    r?.mode === "off"
      ? { thinking: { type: "disabled" } }
      : r?.mode === "effort"
        ? { thinking: { type: "adaptive", display: "summarized" }, effort: r.effort as string }
        : {};
  return {
    prompt: promptOf(request, signatures),
    maxOutputTokens: request.output.maxTokens,
    ...(tools.length ? { tools } : {}),
    ...(tools.length && request.toolChoice === "auto" ? { toolChoice: { type: "auto" } } : {}),
    includeRawChunks: true,
    providerOptions: { anthropic: { toolStreaming: false, ...thinking } },
    abortSignal: signal,
  };
}

/** The body the oracle renders for `request`, with consecutive same-role turns merged as the provider layer groups them. */
function expectedBody(request: ModelRequest, signatures: readonly string[]): string | undefined {
  const body = renderAnthropicRequest(request, signatures);
  const turns: { role: JsonValue; content: JsonValue[] }[] = [];
  for (const m of body.messages as readonly {
    readonly role: JsonValue;
    readonly content: readonly JsonValue[];
  }[]) {
    const last = turns[turns.length - 1];
    if (last?.role === m.role) {
      last.content.push(...m.content);
    } else {
      turns.push({ role: m.role, content: [...m.content] });
    }
  }
  const c = canonicalize({ ...body, messages: turns });
  return c.ok ? c.value : undefined;
}

const identity = { kind: KIND as `${string}#${string}`, version: AISDK_BACKEND_VERSION };

/** The AI SDK backend for Anthropic Messages: no knobs (ADR-169), the provider layer's declared headers and the `x-api-key` slot. */
export function createAiSdkBackend(options: AiSdkBackendOptions = {}): ModelBackend {
  const languageModel = options.languageModel ?? defaultModel;
  return Object.freeze({
    identity: {
      ...identity,
      implDigest: unwrap(
        digest({ ...identity, adoption: AISDK_ADOPTION, wire: ANTHROPIC_WIRE }),
        "model-aisdk",
      ),
    },
    dialect: "anthropic-messages",
    // anthropic-version (anthropic/dist/index.js:6993), content-type (provider-utils/dist/index.js:3516), user-agent (provider-utils/dist/index.js:3544);
    // anthropic-beta (anthropic/dist/index.js:1540, :3989: structured-outputs-2025-11-13 for a tool request to a model the layer marks structured-output, claude-haiku-5-5 at :5272; ADR-416)
    headers: Object.freeze(["anthropic-beta", "anthropic-version", "content-type", "user-agent"]),
    credentialSlot: ANTHROPIC_WIRE.credentialSlot,
    knobs: NO_KNOBS,
    check: (request: ModelRequest) => checkAnthropicRequest(request),
    open: (request: ModelRequest, ctx: BackendContext) => openAiSdk(request, ctx, languageModel),
  } satisfies ModelBackend);
}

async function* openAiSdk(
  request: ModelRequest,
  ctx: BackendContext,
  languageModel: LanguageModelFactory,
): AsyncGenerator<BackendPart, void, undefined> {
  // Continuation data is read back and handed on unchanged (REQ-KRN-310), as the wire backend does.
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
  // The wire path goes under the base's own path (a brokered route base or a gateway's), never in its place.
  const target = new URL(`${ctx.baseUrl.replace(/\/+$/u, "")}${ANTHROPIC_WIRE.path}`).href;
  const expected = expectedBody(request, signatures);
  // The provider layer's one transport call: its rendering is checked against the oracle's before the gate sees it; the transport's status and retry-after are kept raw.
  const seen: { diverged?: string; dispatched?: boolean; status?: number; retryAfter?: string } =
    {};
  const transport = async (
    input: string | URL | Request,
    init: RequestInit = {},
  ): Promise<Response> => {
    const url = input instanceof Request ? input.url : String(input);
    const body = typeof init.body === "string" ? canonicalize(safeParse(init.body)) : undefined;
    if (url !== target) {
      seen.diverged = "destination";
    } else if (!body?.ok || expected === undefined || body.value !== expected) {
      seen.diverged = "body";
    }
    if (seen.diverged) {
      throw new TypeError("model-aisdk/request_rendering_diverged");
    }
    seen.dispatched = true;
    const res = await ctx.fetch(url, { ...init, body: body?.ok ? body.value : "" });
    seen.status = res.status;
    const retryAfter = res.headers.get("retry-after");
    if (retryAfter !== null) {
      seen.retryAfter = retryAfter;
    }
    return res;
  };
  let model: LanguageModelV4;
  try {
    model = await languageModel({
      modelId: request.model.model,
      baseURL: target.slice(0, -MESSAGES.length),
      fetch: transport as typeof fetch,
    });
  } catch {
    return yield {
      type: "refused",
      refusal: refusal(
        "provider_layer_unavailable",
        "the provider layer loads and builds its model before anything is sent",
      ),
    };
  }
  const supported: string = AISDK_ADOPTION.specificationVersion;
  if (model?.specificationVersion !== supported) {
    return yield {
      type: "refused",
      refusal: refusal(
        "provider_spec_unsupported",
        `the backend supports provider-spec ${supported} only`,
        ["backend"],
      ),
    };
  }
  let stream: ReadableStream<LanguageModelV4StreamPart>;
  try {
    stream = (await model.doStream(optionsOf(request, signatures, ctx.signal))).stream;
  } catch (e) {
    if (seen.diverged) {
      return yield {
        type: "refused",
        refusal: refusal(
          "request_rendering_diverged",
          "the provider layer renders the request as the wire tables do",
          [seen.diverged],
        ),
      };
    }
    if (!seen.dispatched) {
      return yield {
        type: "refused",
        refusal: refusal(
          "request_unrenderable",
          "the provider layer renders the request before anything is sent",
        ),
      };
    }
    // No answer, or one the provider layer could not read (a chunk outside its schema): a transport failure, as an unreadable answer is on the wire.
    if (seen.status === undefined || !APICallError.isInstance(e)) {
      return yield {
        type: "failure",
        failure: { kind: ctx.signal.aborted ? "aborted" : "transport" },
      };
    }
    const text =
      typeof e.responseBody === "string" ? e.responseBody.slice(0, ERROR_TEXT_LIMIT) : undefined;
    const providerType = text === undefined ? undefined : errorType(safeParse(text));
    return yield {
      type: "failure",
      failure: {
        kind: "http",
        status: seen.status,
        ...(providerType ? { providerType } : {}),
        ...(seen.retryAfter !== undefined ? { retryAfter: seen.retryAfter } : {}),
      },
      ...(text !== undefined ? { body: text } : {}),
    };
  }
  yield* partsOf(stream, ctx, seen);
}

/** The provider layer's stream parts as raw facts (raw chunks, provider metadata and raw fields only); block-level ends are left to the client's message-level stop (ADR-167). */
async function* partsOf(
  stream: ReadableStream<LanguageModelV4StreamPart>,
  ctx: BackendContext,
  seen: { readonly status?: number },
): AsyncGenerator<BackendPart, void, undefined> {
  const reader = stream.getReader();
  const tools = new Map<string, number>();
  let next = 0;
  let lastRaw: unknown;
  const at = (id: string): number => (/^\d+$/u.test(id) ? Number(id) : (tools.get(id) ?? -1));
  try {
    for (;;) {
      let r: Awaited<ReturnType<typeof reader.read>>;
      try {
        r = await reader.read();
      } catch {
        return yield {
          type: "failure",
          failure: { kind: ctx.signal.aborted ? "aborted" : "transport" },
        };
      }
      if (r.done) {
        return;
      }
      const p = r.value;
      switch (p.type) {
        case "raw":
          lastRaw = p.rawValue;
          if (isObject(p.rawValue)) {
            yield { type: "raw", value: p.rawValue };
          }
          break;
        case "stream-start":
          for (const w of p.warnings) {
            ctx.warn("provider_layer_warning", {
              type: String(w.type).slice(0, 64),
              ...("feature" in w ? { feature: String(w.feature).slice(0, 128) } : {}),
            });
          }
          break;
        case "custom": {
          // The message-start usage and model, as the provider sent them (anthropic/dist/index.js:5091–5098).
          const md = anthropic(p);
          if (p.kind === "anthropic.message_start") {
            yield {
              type: "message",
              ...(str(md.model) !== undefined ? { responseModel: md.model as string } : {}),
              ...(isObject(md.usage) ? { usage: md.usage } : {}),
            };
          }
          break;
        }
        case "text-start":
          next = Math.max(next, at(p.id) + 1);
          yield { type: "block", block: at(p.id), kind: "text" };
          break;
        case "text-delta":
          yield { type: "text", block: at(p.id), delta: p.delta };
          break;
        case "reasoning-start":
          next = Math.max(next, at(p.id) + 1);
          yield anthropic(p).redactedData !== undefined
            ? { type: "block", block: at(p.id), kind: "other", label: "redacted_thinking" }
            : { type: "block", block: at(p.id), kind: "reasoning" };
          break;
        case "reasoning-delta": {
          const signature = str(anthropic(p).signature);
          yield signature !== undefined
            ? { type: "continuation", block: at(p.id), delta: signature }
            : { type: "reasoning", block: at(p.id), delta: p.delta };
          break;
        }
        case "tool-input-start":
          // A tool block's index is not on the part; Anthropic opens blocks in index order, so it is the next index.
          tools.set(p.id, next++);
          yield { type: "block", block: at(p.id), kind: "tool", call: p.id, name: p.toolName };
          break;
        case "tool-input-delta":
          yield { type: "tool_input", block: at(p.id), delta: p.delta };
          break;
        case "finish":
          yield {
            type: "stop",
            ...(p.finishReason.raw !== undefined ? { raw: p.finishReason.raw } : {}),
            ...(p.usage.raw ? { usage: p.usage.raw as JsonObject } : {}),
          };
          break;
        case "error": {
          const e = p.error as { readonly type?: unknown; readonly data?: unknown } | undefined;
          const providerType = errorType(e?.data) ?? str(e?.type);
          // A provider stream error keeps the raw event as its body; a chunk the provider layer cannot parse is a transport failure, as an unparseable event is on the wire.
          if (providerType !== undefined && isObject(e?.data)) {
            yield {
              type: "failure",
              failure: { kind: "http", status: seen.status ?? 200, providerType },
              ...(isObject(lastRaw) ? { body: JSON.stringify(lastRaw) } : {}),
            };
          } else {
            yield { type: "failure", failure: { kind: "transport" } };
          }
          break;
        }
        default:
          break;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
