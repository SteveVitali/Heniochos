/**
 * `createModelClient` and stream normalization (SD-085; ADR-167; REQ-KRN-300, -309, -310, -311, -312,
 * -316; K4 §3.3–§3.4, §3.12, §3.14–§3.15). The client puts a dispatch gate between a backend and the
 * transport. The backend renders and calls the gate once; the gate checks the destination and every
 * header, takes the digest of the exact bytes, and holds them. The client then yields `start` with
 * that digest, so a loop commits `model.call.requested` before anything is sent, and dispatches only
 * when the consumer pulls again, putting the credential into its slot at that moment. What the
 * provider sends is normalized into the closed `ModelEvent` union, ending in exactly one terminal
 * that carries the call's `UsageRecord` and `CostRecord`, partial usage included.
 */
import { createHash } from "node:crypto";
import {
  type AmbientDeps,
  type ChargeRef,
  type ContentRef,
  type Digest,
  type Instant,
  type JsonObject,
  type JsonValue,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RunRef,
  type UInt,
  type Value,
  ContractViolation,
  abortable,
  ambient,
  callSignal,
  canonicalize,
  digest,
  refusal,
  requireSeams,
  unknownValue,
  unwrap,
} from "@heniochos/contracts";
import type {
  CallContent,
  CostRecord,
  CredentialHandle,
  ModelCallOptions,
  ModelCapabilities,
  ModelClient,
  ModelError,
  ModelEvent,
  ModelRequest,
  PriceTable,
  UsageRecord,
} from "@heniochos/contracts/model";
import { type BackendPart, type ModelBackend, readProviderOptions } from "./backend.js";
import {
  type DialectTable,
  type RawFailure,
  classifyError,
  dialectTable,
  mapStopReason,
  usageFromRaw,
} from "./dialects.js";
import { checkPriceTable, estimate, priceCall, priceTableDigest } from "./pricing.js";

const PART = "model";

/** The endpoint a client serves (K4 §3.3 `EndpointConfig`, C0 slice). */
export interface EndpointConfig {
  /** `ModelRef.endpoint` of the models this client calls. */
  readonly id: string;
  readonly class: "provider" | "gateway" | "local";
  /** The origin requests go to, unless a brokered handle names its route. */
  readonly baseUrl: string;
  readonly product?: string;
}
export interface ModelClientConfig {
  readonly endpoint: EndpointConfig;
  readonly backend: ModelBackend;
  /** The run's bound price table; without one every call is `unpriced`. */
  readonly prices?: PriceTable;
  /** The run's bound capability records; `capabilities()` answers only from them. */
  readonly capabilities?: readonly ModelCapabilities[];
}
/** The record identity of one call's usage and cost: the loop's, never invented by the client. */
export interface CallIdentity {
  readonly run: RunRef;
  readonly charge: ChargeRef;
  /** The committed record that observes the call (the loop's `model.call.requested`). */
  readonly observation: RecordRef;
  /** The budget record the cost cites. */
  readonly enforcement: RecordRef;
  readonly observer: string;
  readonly epoch?: Value<UInt>;
}
export interface ModelClientDeps extends AmbientDeps {
  /** The transport, always injected: the client never reaches an ambient `fetch` (egress mediation, record and replay). */
  readonly fetch: typeof fetch;
  /** Each call's record identity, asked for when its terminal is built. */
  readonly identify: (request: ModelRequest) => CallIdentity;
  /** The run's content store: request bodies by policy, continuation data and redacted error bodies. */
  readonly content?: CallContent;
}

/** The 13 kinds of the closed `ModelEvent` union, and the three that end a stream. */
export const MODEL_EVENT_TYPES = Object.freeze([
  "start",
  "text_delta",
  "text_end",
  "reasoning_delta",
  "reasoning_end",
  "tool_input_delta",
  "tool_call",
  "provider_tool",
  "warning",
  "raw",
  "finish",
  "error",
  "aborted",
] as const);
export const TERMINAL_EVENT_TYPES = Object.freeze(["finish", "error", "aborted"] as const);

/**
 * The terminal-event invariant (SD-085; REQ-KRN-300): every event is one of the 13 kinds, exactly one
 * is terminal, it is last, and it carries a usage and a cost record. A refusal names the first break.
 */
export function checkEventStream(events: readonly ModelEvent[]): Refusal | undefined {
  const kinds: readonly string[] = MODEL_EVENT_TYPES;
  const terminals: readonly string[] = TERMINAL_EVENT_TYPES;
  const bad = events.findIndex((e) => !kinds.includes((e as { type: string }).type));
  if (bad >= 0) {
    return refusal("event_kind_unknown", "every event is one of the 13 ModelEvent kinds", [bad]);
  }
  const at = events.flatMap((e, i) => (terminals.includes(e.type) ? [i] : []));
  if (at.length !== 1) {
    return refusal(
      at.length === 0 ? "terminal_missing" : "terminal_repeated",
      "a stream ends with exactly one terminal event",
      [],
    );
  }
  if (at[0] !== events.length - 1) {
    return refusal("terminal_not_last", "the terminal event is the last event", [at[0] as number]);
  }
  const t = events[events.length - 1] as Extract<
    ModelEvent,
    { type: "finish" | "error" | "aborted" }
  >;
  if (t.usage === undefined || t.cost === undefined) {
    return refusal("terminal_unaccounted", "the terminal carries a usage and a cost record", [
      events.length - 1,
    ]);
  }
  return undefined;
}

const sha256 = (bytes: Uint8Array): Digest =>
  `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
const utf8 = (s: string) => new TextEncoder().encode(s);
const isContentRef = (r: { readonly digestDomain?: string } | undefined): r is ContentRef =>
  r?.digestDomain === "keyed-content@1";
const isObject = (v: unknown): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);
function bodyBytes(body: unknown): Uint8Array | undefined {
  if (typeof body === "string") {
    return utf8(body);
  }
  if (body instanceof Uint8Array) {
    return body;
  }
  if (body instanceof ArrayBuffer) {
    return new Uint8Array(body);
  }
  return undefined;
}

/** A gate refusal's error class: an unavailable credential is `auth`; anything else is an adapter defect, `unknown`. */
const GATE_CLASSES: Readonly<Record<string, ModelError["class"]>> = {
  credential_unavailable: "auth",
};

/** The dispatch gate of one attempt (ADR-167): one call, a declared destination and headers, the digest, then a hold until released. */
function createGate(
  backend: ModelBackend,
  handle: CredentialHandle | undefined,
  baseUrl: string,
  transport: typeof fetch,
  signal: AbortSignal,
) {
  const declared = new Set(backend.headers.map((h) => h.toLowerCase()));
  const slot = backend.credentialSlot.toLowerCase();
  let calls = 0;
  let secret: string | undefined;
  const state: {
    prepared?: { readonly body: Uint8Array; readonly digest: Digest };
    refused?: Refusal;
  } = {};
  let notify!: () => void;
  const ready = new Promise<void>((r) => (notify = r));
  let release!: () => void;
  const go = new Promise<void>((r) => (release = r));
  const refuse = (code: string, why: string): Promise<never> => {
    state.refused ??= refusal(code, why);
    notify();
    return Promise.reject(new TypeError(`model/${code}`));
  };
  const gated = async (
    input: string | URL | Request,
    init: RequestInit = {},
  ): Promise<Response> => {
    calls += 1;
    if (calls > 1) {
      return refuse("attempt_exceeded", "a stream makes exactly one HTTP attempt");
    }
    let url: URL;
    try {
      url = new URL(input instanceof Request ? input.url : String(input));
    } catch {
      return refuse("destination_invalid", "the request goes to a URL");
    }
    // Under the base only: its origin, and a path at or below the base's own path.
    const base = new URL(baseUrl);
    const prefix = base.pathname.replace(/\/+$/u, "");
    const under = prefix === "" || url.pathname === prefix || url.pathname.startsWith(`${prefix}/`);
    if (url.origin !== base.origin || !under) {
      return refuse(
        "destination_mismatch",
        "the request goes to the endpoint or the brokered route",
      );
    }
    const headers = new Headers(init.headers);
    headers.delete(slot);
    for (const name of headers.keys()) {
      if (!declared.has(name)) {
        return refuse("undeclared_header", "every header the backend sends is declared");
      }
    }
    const body = bodyBytes(init.body);
    if (!body) {
      return refuse("body_unsupported", "the body is bytes or text");
    }
    state.prepared = { body, digest: sha256(body) };
    notify();
    await go;
    if (signal.aborted) {
      throw signal.reason;
    }
    if (handle?.kind === "direct") {
      const value = await handle.source.resolve({ signal });
      if (!(value instanceof Uint8Array)) {
        return refuse("credential_unavailable", "a direct handle resolves its secret at dispatch");
      }
      secret = new TextDecoder().decode(value);
      headers.set(slot, secret);
    } else if (handle?.kind === "brokered") {
      for (const [k, v] of Object.entries(handle.headers)) {
        headers.set(k, v);
      }
    }
    return transport(url, {
      method: init.method ?? "POST",
      headers,
      body: state.prepared.body as Uint8Array<ArrayBuffer>,
      signal,
    });
  };
  return {
    fetch: gated as typeof fetch,
    ready,
    release: () => release(),
    state,
    /** The exact secret replaced in provider text before it is stored (the direct mode's fixed-string redaction, K4 §3.15). */
    redact: (text: string) => (secret ? text.split(secret).join("[credential]") : text),
    forget: () => (secret = undefined),
  };
}

type Block =
  | { readonly kind: "text" }
  | { readonly kind: "reasoning"; text: string; continuation: string }
  | {
      readonly kind: "tool";
      readonly call: string;
      readonly name: string;
      json: string;
      readonly input: JsonValue | undefined;
    }
  | { readonly kind: "other" };

/** The state a block part opens: a tool block needs its call id and name, or it is `other`. */
function openBlock(p: Extract<BackendPart, { type: "block" }>): Block {
  if (p.kind === "text") {
    return { kind: "text" };
  }
  if (p.kind === "reasoning") {
    return { kind: "reasoning", text: "", continuation: "" };
  }
  return p.kind === "tool" && p.call && p.name
    ? { kind: "tool", call: p.call, name: p.name, json: "", input: p.input }
    : { kind: "other" };
}

/** The exact argument string's parse: an object, or a typed `malformed` value (REQ-KRN-311). */
export function parseToolArguments(
  argumentsJson: string,
): JsonObject | { readonly malformed: string } {
  try {
    const v: unknown = JSON.parse(argumentsJson);
    return isObject(v) ? v : { malformed: "not_an_object" };
  } catch {
    return { malformed: "invalid_json" };
  }
}

/**
 * Builds a `ModelClient` over one backend (SD-085). A missing seam, a backend with no implementation
 * digest, a dialect C0 does not map, an invalid knob registration, base URL or price table refuses
 * at construction (`RefusedError`).
 */
export function createModelClient(config: ModelClientConfig, deps: ModelClientDeps): ModelClient {
  requireSeams(PART, deps, ["fetch", "identify"]);
  const fail = (code: string, why: string, path: readonly (string | number)[]): never => {
    throw new RefusedError(PART, refusal(code, why, path));
  };
  const { backend, endpoint } = config;
  if (typeof deps.fetch !== "function" || typeof deps.identify !== "function") {
    fail("seam_missing", "fetch and identify are functions", ["deps"]);
  }
  if (backend?.identity?.implDigest === undefined) {
    fail("adapter_digest_missing", "every backend states its implementation digest", [
      "backend",
      "identity",
      "implDigest",
    ]);
  }
  const found = dialectTable(backend.dialect);
  if (!found.ok) {
    fail(found.error.code, found.error.reason, ["backend", "dialect"]);
  }
  const table = (found as { value: DialectTable }).value;
  if (!readProviderOptions(backend.knobs, {}).ok) {
    fail("knob_registration_invalid", "a backend's knobs each have a reader and an effect test", [
      "backend",
      "knobs",
    ]);
  }
  if (!["provider", "gateway", "local"].includes(endpoint?.class)) {
    fail("config_invalid", "the endpoint class is provider, gateway or local", [
      "endpoint",
      "class",
    ]);
  }
  try {
    new URL(endpoint.baseUrl);
  } catch {
    fail("config_invalid", "the endpoint's base URL is a URL", ["endpoint", "baseUrl"]);
  }
  const prices =
    config.prices ?? ({ entries: [], digest: priceTableDigest([]) } as unknown as PriceTable);
  if (!checkPriceTable(prices).ok) {
    fail("config_invalid", "the price table's digest is its entries'", ["prices"]);
  }
  const { clock } = ambient(deps);
  const now = (): Instant => new Date(clock.now()).toISOString() as Instant;
  const same = (a: ModelCapabilities["model"], b: ModelRequest["model"]) =>
    a.endpoint === b.endpoint && a.model === b.model && a.snapshot === b.snapshot;

  async function* stream(
    request: ModelRequest,
    call: ModelCallOptions,
    options?: Parameters<ModelClient["stream"]>[2],
  ): AsyncGenerator<ModelEvent> {
    const outer = callSignal(options);
    const ac = new AbortController();
    const onAbort = () => ac.abort(outer?.reason);
    if (outer?.aborted) {
      onAbort();
    } else {
      outer?.addEventListener("abort", onAbort, { once: true });
    }
    const aborted = new Promise<"aborted">((r) =>
      ac.signal.aborted
        ? r("aborted")
        : ac.signal.addEventListener("abort", () => r("aborted"), { once: true }),
    );
    const by = (): "signal" | "timeout" =>
      (outer?.reason as { name?: string } | undefined)?.name === "TimeoutError"
        ? "timeout"
        : "signal";

    // The call's observed state: what the provider sent, raw, and what the stream produced.
    const st = {
      usage: {} as Record<string, JsonValue>,
      responseModel: undefined as string | undefined,
      stop: undefined as Extract<BackendPart, { type: "stop" }> | undefined,
      failure: undefined as Extract<BackendPart, { type: "failure" }> | undefined,
      violation: undefined as string | undefined,
      text: 0,
      reasoning: 0,
      tools: 0,
      started: false,
    };
    const warnings: { code: string; detail?: JsonObject }[] = [];
    const lateWarnings: { code: string; detail?: JsonObject }[] = [];
    const injected: { kind: string; digest: Digest }[] = [];
    const accounting = async (
      interrupted: boolean,
    ): Promise<{ usage: UsageRecord; cost: CostRecord; warning?: ModelEvent }> => {
      const id = deps.identify(request);
      const raw = Object.keys(st.usage).length > 0 ? (st.usage as JsonObject) : undefined;
      const mapped = st.stop ? mapStopReason(table, st.stop.raw) : undefined;
      let rawUsage: ContentRef | undefined;
      // The raw usage is stored as canonical JSON, so the stored bytes do not depend on the key order a backend's parser kept (ADR-172).
      const rawText = raw ? canonicalize(raw) : undefined;
      if (rawText?.ok && deps.content) {
        const r = await deps.content
          .capture({ bytes: utf8(rawText.value), mediaType: "application/json", class: "content" })
          .catch(() => undefined);
        if (r?.ok && isContentRef(r.value.ref)) {
          rawUsage = r.value.ref;
        }
      }
      const built = usageFromRaw(
        table,
        {
          dialect: table.dialect,
          ...(raw ? { usage: raw } : {}),
          produced: { textChars: st.text, reasoningBlocks: st.reasoning, toolCalls: st.tools },
        },
        {
          observation: id.observation,
          charge: id.charge,
          attempt: { run: id.run, call: request.call, attempt: request.attempt },
          purpose: request.purpose,
          observer: id.observer,
          ...(mapped ? { stop: mapped.stop } : {}),
          ...(request.cache ? { cache: request.cache } : {}),
          ...(id.epoch ? { epoch: id.epoch } : {}),
          ...(rawUsage ? { rawUsage } : {}),
        },
      );
      if (!built.ok) {
        throw new ContractViolation(
          `${PART}/${built.error.code}`,
          "usage-of-a-valid-request",
          built.error.reason,
        );
      }
      let usage = built.value;
      // An interrupted stream keeps every count it was sent; the output count was a running one, so it is not the call's (REQ-KRN-309).
      if (interrupted && usage.output.total.state === "known") {
        const missing = [...new Set([...usage.coverage.missing, "output.total"])];
        usage = {
          ...usage,
          output: { ...usage.output, total: unknownValue("aborted", [id.observation]) },
          coverage: { ...usage.coverage, complete: false, missing },
        } as UsageRecord;
      }
      const cost = priceCall(usage, prices, request.model, {
        at: now(),
        enforcement: id.enforcement,
      });
      const warning: ModelEvent | undefined = usage.coverage.complete
        ? undefined
        : {
            type: "warning",
            warning: { code: "usage_incomplete", detail: { missing: [...usage.coverage.missing] } },
          };
      return { usage, cost, ...(warning ? { warning } : {}) };
    };
    async function* end(
      kind: "error" | "aborted",
      error?: ModelError,
      code?: string,
    ): AsyncGenerator<ModelEvent, void> {
      if (code) {
        yield { type: "warning", warning: { code } };
      }
      const a = await accounting(!st.stop);
      if (a.warning) {
        yield a.warning;
      }
      yield kind === "aborted"
        ? { type: "aborted", by: by(), usage: a.usage, cost: a.cost }
        : { type: "error", error: error as ModelError, usage: a.usage, cost: a.cost };
    }
    const refuseBefore = (r: Refusal) =>
      end("error", { class: "invalid_request", retryable: false }, r.code);
    let gateForget: (() => void) | undefined;

    try {
      // Before anything is rendered: the knobs, the backend's own checks, the capture policy and the credential.
      const knobs = readProviderOptions(backend.knobs, request.providerOptions);
      if (!knobs.ok) {
        return yield* refuseBefore(knobs.error);
      }
      const unfit = backend.check(request, knobs.value);
      if (unfit) {
        return yield* refuseBefore(unfit);
      }
      if (call.capture.requestBody === "digest+artifact" && !deps.content) {
        return yield* refuseBefore(
          refusal("content_missing", "storing the request body needs the run's content store"),
        );
      }
      if (endpoint.class !== "local" && !call.credentials) {
        return yield* refuseBefore(
          refusal("credentials_missing", "a provider or gateway call carries a credential handle"),
        );
      }
      if (ac.signal.aborted) {
        return yield* end("aborted");
      }

      const baseUrl =
        call.credentials?.kind === "brokered" ? call.credentials.baseUrl : endpoint.baseUrl;
      const gate = createGate(backend, call.credentials, baseUrl, deps.fetch, ac.signal);
      gateForget = gate.forget;
      const parts = backend.open(request, {
        fetch: gate.fetch,
        baseUrl,
        knobs: knobs.value,
        declare: (kind, value) =>
          st.started
            ? (st.violation ??= "late_declaration")
            : injected.push({ kind, digest: unwrap(digest(value), PART) }),
        warn: (code, detail) => {
          (st.started ? lateWarnings : warnings).push({ code, ...(detail ? { detail } : {}) });
        },
        ...(deps.content ? { content: deps.content } : {}),
        signal: ac.signal,
      });
      const it = parts[Symbol.asyncIterator]();
      let next = it.next();
      next.catch(() => undefined);
      const first = await Promise.race([
        gate.ready.then(() => "ready" as const),
        next.then(
          () => "part" as const,
          () => "part" as const,
        ),
        aborted,
      ]);
      if (first === "aborted") {
        return yield* end("aborted");
      }
      if (first === "part" && !gate.state.prepared && !gate.state.refused) {
        const r = await next.catch(() => undefined);
        await it.return?.().catch(() => undefined);
        if (r && !r.done && r.value.type === "refused") {
          return yield* refuseBefore(r.value.refusal);
        }
        return yield* end(
          "error",
          { class: "unknown", retryable: false },
          "backend_protocol_violation",
        );
      }
      if (gate.state.refused || !gate.state.prepared) {
        await it.return?.().catch(() => undefined);
        const code = gate.state.refused?.code ?? "backend_protocol_violation";
        return yield* end(
          "error",
          { class: GATE_CLASSES[code] ?? "unknown", retryable: false },
          code,
        );
      }
      const prepared = gate.state.prepared;
      let ref: ContentRef | undefined;
      if (call.capture.requestBody === "digest+artifact") {
        const stored = await (deps.content as CallContent)
          .request([prepared.body], { signal: ac.signal })
          .catch(() => undefined);
        if (!stored?.ok || !isContentRef(stored.value.ref)) {
          // Abort, then release, with no await between: the gated fetch resumes with its signal
          // aborted and throws before any credential or transport, so nothing is sent and its
          // `next()` settles.
          ac.abort(new DOMException("the request body was not stored", "AbortError"));
          gate.release();
          await it.return?.().catch(() => undefined);
          return yield* end("error", { class: "unknown", retryable: false }, "request_not_stored");
        }
        ref = stored.value.ref;
      }
      st.started = true;
      yield {
        type: "start",
        model: request.model,
        dialect: backend.dialect,
        adapter: backend.identity,
        request: { digest: prepared.digest, ...(ref ? { ref } : {}), injected: [...injected] },
        warnings: [...warnings],
      };
      gate.release();

      // Normalization: blocks close at the message-level stop, so a partial tool call is never emitted (ADR-167).
      const blocks = new Map<number, Block>();
      // The tool call ids this response opened: one response never opens an id twice (T94n.8a).
      const opened = new Set<string>();
      const closeBlocks = async function* (): AsyncGenerator<ModelEvent> {
        for (const index of [...blocks.keys()].sort((a, b) => a - b)) {
          const b = blocks.get(index) as Block;
          if (b.kind === "text") {
            yield { type: "text_end", block: index };
          } else if (b.kind === "reasoning") {
            st.reasoning += 1;
            const display = request.reasoning?.display;
            const visibility =
              display === "summary"
                ? "summary"
                : display === "omitted" || b.text === ""
                  ? "omitted"
                  : "full";
            let continuation: { ref: ContentRef; dialect: string; bytes: number } | undefined;
            if (b.continuation !== "" && deps.content) {
              const bytes = utf8(b.continuation);
              const c = await deps.content
                .capture({ bytes, mediaType: "application/octet-stream", class: "content" })
                .catch(() => undefined);
              if (c?.ok && isContentRef(c.value.ref)) {
                continuation = { ref: c.value.ref, dialect: backend.dialect, bytes: bytes.length };
              }
            }
            if (b.continuation !== "" && !continuation) {
              yield {
                type: "warning",
                warning: { code: "continuation_not_stored", detail: { block: index } },
              };
            }
            yield {
              type: "reasoning_end",
              block: index,
              reasoning: { text: b.text, visibility, ...(continuation ? { continuation } : {}) },
            };
          } else if (b.kind === "tool") {
            st.tools += 1;
            const argumentsJson = b.json !== "" ? b.json : JSON.stringify(b.input ?? {});
            yield {
              type: "tool_call",
              call: b.call,
              name: b.name,
              argumentsJson,
              parsed: parseToolArguments(argumentsJson),
            };
          }
        }
        blocks.clear();
      };
      const violate = (code: string) => (st.violation ??= code);
      for (;;) {
        const r = await Promise.race([next, aborted]).catch(
          (e: unknown) => ({ thrown: e }) as const,
        );
        if (r === "aborted") {
          break;
        }
        if ("thrown" in r) {
          if (!ac.signal.aborted) {
            violate("backend_threw");
          }
          break;
        }
        if (r.done) {
          break;
        }
        const p = r.value;
        // After the stop the message is complete: a transport failure then (a connection closed early) changes nothing.
        if (st.stop && p.type === "failure") {
          yield { type: "warning", warning: { code: "failure_after_stop" } };
        } else if (st.stop && p.type !== "raw") {
          violate("part_after_stop");
        } else if (p.type === "raw") {
          if (call.capture.raw) {
            yield { type: "raw", value: p.value };
          }
        } else if (p.type === "message") {
          if (p.responseModel !== undefined) {
            st.responseModel = p.responseModel;
          }
          Object.assign(st.usage, p.usage ?? {});
        } else if (p.type === "block" && p.kind === "tool" && p.call && opened.has(p.call)) {
          violate("tool_call_id_repeated");
        } else if (p.type === "block") {
          if (p.kind === "tool" && p.call) {
            opened.add(p.call);
          }
          blocks.set(p.block, openBlock(p));
          if (p.kind === "other" || (p.kind === "tool" && !(p.call && p.name))) {
            yield {
              type: "warning",
              warning: {
                code: "block_unmapped",
                detail: { block: p.block, ...(p.label ? { label: p.label } : {}) },
              },
            };
          }
        } else if (
          p.type === "text" ||
          p.type === "reasoning" ||
          p.type === "continuation" ||
          p.type === "tool_input"
        ) {
          const b = blocks.get(p.block);
          if (p.type === "text" && b?.kind === "text") {
            st.text += p.delta.length;
            yield { type: "text_delta", block: p.block, delta: p.delta };
          } else if (p.type === "reasoning" && b?.kind === "reasoning") {
            b.text += p.delta;
            yield { type: "reasoning_delta", block: p.block, delta: p.delta };
          } else if (p.type === "continuation" && b?.kind === "reasoning") {
            b.continuation += p.delta;
          } else if (p.type === "tool_input" && b?.kind === "tool") {
            b.json += p.delta;
            yield { type: "tool_input_delta", call: b.call, name: b.name, delta: p.delta };
          } else if (b?.kind !== "other") {
            violate("delta_without_block");
          }
        } else if (p.type === "stop") {
          st.stop = p;
          Object.assign(st.usage, p.usage ?? {});
          yield* closeBlocks();
        } else if (p.type === "failure") {
          st.failure = p;
        } else {
          violate("part_after_dispatch");
        }
        while (lateWarnings.length) {
          yield { type: "warning", warning: lateWarnings.shift() as { code: string } };
        }
        if (st.violation) {
          break;
        }
        next = it.next();
        next.catch(() => undefined);
      }
      await it.return?.().catch(() => undefined);

      if (st.violation) {
        return yield* end("error", { class: "unknown", retryable: false }, st.violation);
      }
      if (ac.signal.aborted && !st.stop) {
        return yield* end("aborted");
      }
      // Read again: the backend's later calls can refuse at the gate (a second attempt).
      const late = (gate.state as { readonly refused?: Refusal }).refused;
      if (late) {
        return yield* end(
          "error",
          { class: GATE_CLASSES[late.code] ?? "unknown", retryable: false },
          late.code,
        );
      }
      if (st.failure) {
        let failure: RawFailure = st.failure.failure;
        if (st.failure.body !== undefined && deps.content) {
          const c = await deps.content
            .capture({
              bytes: utf8(gate.redact(st.failure.body)),
              mediaType: "text/plain",
              class: "content",
            })
            .catch(() => undefined);
          if (c?.ok && isContentRef(c.value.ref)) {
            failure = { ...failure, body: c.value.ref };
          }
        }
        return yield* end("error", classifyError(table, failure, { now: clock.now() }));
      }
      if (!st.stop) {
        return yield* end("error", classifyError(table, { kind: "transport" }), "stream_cut");
      }
      const mapped = mapStopReason(table, st.stop.raw);
      const a = await accounting(false);
      if (a.warning) {
        yield a.warning;
      }
      yield {
        type: "finish",
        stop: mapped.stop,
        rawStop: mapped.raw,
        ...(st.stop.detail ? { stopDetail: st.stop.detail } : {}),
        ...(st.responseModel !== undefined ? { responseModel: st.responseModel } : {}),
        usage: a.usage,
        cost: a.cost,
        reasoningBlocks: st.reasoning,
        toolCalls: st.tools,
      };
    } finally {
      gateForget?.();
      outer?.removeEventListener("abort", onAbort);
      if (!ac.signal.aborted) {
        ac.abort(new DOMException("the stream was released", "AbortError"));
      }
    }
  }

  return {
    capabilities: (model, options) => {
      const record = (config.capabilities ?? []).find((c) => same(c.model, model));
      return abortable(
        Promise.resolve(
          record ??
            refusal(
              "capabilities_unknown",
              "the client answers only from its bound capability records",
              ["model"],
            ),
        ),
        callSignal(options),
      );
    },
    estimate: (request) => estimate(request, prices, { at: now() }),
    stream,
  };
}
