/**
 * The dialect tables and the backend-neutral raw-facts input (SD-081; ADR-147; REQ-KRN-301, -302,
 * -304, -305, -320; K4 §3.4–§3.5, §3.9). A backend (T44's wire recorder, T45's AI SDK backend) reports
 * what the provider sent as `RawCallFacts`, never a value it normalized itself; the tables here map
 * those facts into the closed `heniochos/stop@1` and `heniochos/model-error@1` sets and into the one
 * `UsageRecord`, keeping every raw value. C0 has one dialect, Anthropic Messages. A table holds only
 * what a cited source records (each entry's comment names it); anything else maps to `unknown`, never
 * to a guess, and the live legs observe the rest (D-T35-2).
 */
import {
  type ChargeRef,
  type ContentRef,
  type ImmutableRef,
  type JsonObject,
  type Money,
  type RecordRef,
  type Refusal,
  type Result,
  type RunRef,
  type UInt,
  type Value,
  digest,
  err,
  knownValue,
  missingValue,
  observeCount,
  ok,
  refusal,
  unknownValue,
  unwrap,
} from "@heniochos/contracts";
import {
  DEFAULT_RETRYABLE_CLASSES,
  type ModelError,
  type ModelErrorClass,
  type ModelRequest,
  type StopReason,
  type UsagePurpose,
  type UsageRecord,
  checkPurpose,
  normalizeInput,
} from "@heniochos/contracts/model";

export type ModelDialect = "anthropic-messages" | "openai-responses" | "openai-chat" | "gemini";

/** A provider failure as the backend saw it: an HTTP answer with its error facts, or a failure with no answer. */
export type RawFailure =
  | {
      readonly kind: "http";
      readonly status: number;
      readonly providerType?: string;
      /** The `retry-after` header's value, as sent. */
      readonly retryAfter?: string;
      readonly gateway?: {
        readonly product: string;
        readonly upstream?: string;
        readonly code?: string;
        readonly limitSource?: string;
      };
      /** The redacted error body, already captured through the content store (REQ-KRN-302). */
      readonly body?: ContentRef;
    }
  | { readonly kind: "transport" | "timeout" | "aborted"; readonly body?: ContentRef };

/** What one call's provider sent, raw, for the tables to map (SD-081). */
export interface RawCallFacts {
  readonly dialect: ModelDialect;
  /** The raw stop value exactly as sent; absent when the provider sent none. */
  readonly stop?: string;
  /** The provider's raw usage object exactly as sent, or absent. */
  readonly usage?: JsonObject;
  readonly responseModel?: string;
  readonly routedUpstream?: string;
  /** What the stream itself produced, which can contradict a reported zero. */
  readonly produced: {
    readonly textChars: number;
    readonly reasoningBlocks: number;
    readonly toolCalls: number;
  };
  readonly failure?: RawFailure;
  /** A cost the provider or gateway reported in the response, with the field it came from. */
  readonly reportedCost?: {
    readonly amount: Money;
    readonly channel: "provider" | "gateway";
    readonly field: string;
  };
}

/** One dialect's mapping tables. */
export interface DialectTable {
  readonly dialect: ModelDialect;
  /** Raw stop value → normalized stop; a raw value not listed is `unknown`. */
  readonly stops: Readonly<Record<string, StopReason>>;
  /** Raw stop values that map only when the caller enabled the feature behind them. */
  readonly gatedStops: Readonly<
    Record<string, { readonly stop: StopReason; readonly when: "providerCompaction" }>
  >;
  /** Provider error type → class; checked before the status. */
  readonly errorTypes: Readonly<Record<string, ModelErrorClass>>;
  /** HTTP status → class, used only when neither the gateway nor the provider type decides. */
  readonly statuses: Readonly<Record<number, ModelErrorClass>>;
  /** Raw usage field names; `inclusion` states whether the wire input count already includes each cache class. */
  readonly usage: {
    readonly input: string;
    readonly output: string;
    readonly cacheRead: string;
    readonly cacheWrite: string;
    readonly iterations: string;
    readonly inclusion: {
      readonly cacheRead: "included" | "excluded";
      readonly cacheWrite: "included" | "excluded";
    };
    /** Fields whose absence the provider documents as zero; none at C0 (K4:504). */
    readonly absentMeansZero: readonly string[];
  };
}

/** A gateway's own error codes, injected with the endpoint (gateways are C1, REQ-KRN-321). */
export interface GatewayErrorTable {
  readonly product: string;
  readonly codes: Readonly<Record<string, ModelErrorClass>>;
}

/** The Anthropic Messages tables. Every entry is a value a cited source records. */
export const ANTHROPIC_MESSAGES: DialectTable = Object.freeze({
  dialect: "anthropic-messages",
  stops: Object.freeze({
    end_turn: "end_turn", // K4:433; spike sheet :118
    tool_use: "tool_use", // K4:434; spike sheet :122
    max_tokens: "max_tokens", // K4:435; spike sheet :134
    refusal: "refusal", // K4:437; K4:74
    sensitive: "content_filter", // K4:438; K4:79
    pause_turn: "paused", // K4:439; K4:74
    model_context_window_exceeded: "context_window_exceeded", // K4:440; K4:74
  }),
  gatedStops: Object.freeze({
    compaction: { stop: "compaction", when: "providerCompaction" } as const,
  }), // K4:441, K4:975: `unknown` unless provider compaction is enabled
  errorTypes: Object.freeze({ not_found_error: "not_found", authentication_error: "auth" }), // K4:142, K4:452
  statuses: Object.freeze({ 429: "rate_limited", 529: "overloaded" }), // K4:464; leg-amendments-r1.csv:17
  usage: Object.freeze({
    input: "input_tokens", // K4:293 (excludes cache reads and writes), K4:503
    output: "output_tokens", // K2:280
    cacheRead: "cache_read_input_tokens", // K4:92
    cacheWrite: "cache_creation_input_tokens", // K4:92
    iterations: "iterations", // K2:280 (top-level counts exclude them)
    inclusion: Object.freeze({ cacheRead: "excluded", cacheWrite: "excluded" }),
    absentMeansZero: Object.freeze([]),
  }),
} as const);

/** The dialects C0 maps. */
export const DIALECT_TABLES: Readonly<Partial<Record<ModelDialect, DialectTable>>> = Object.freeze({
  "anthropic-messages": ANTHROPIC_MESSAGES,
});

/** A normalized stop with the raw value it came from, always kept beside it. */
export interface MappedStop {
  readonly stop: StopReason;
  readonly raw: string | undefined;
}

/** Maps a raw stop value (REQ-KRN-301). Absent, unlisted or gated off, it is `unknown`, never `end_turn`. */
export function mapStopReason(
  table: DialectTable,
  raw: string | undefined,
  context: { readonly providerCompaction?: boolean } = {},
): MappedStop {
  if (raw === undefined) {
    return { stop: "unknown", raw };
  }
  const own = Object.hasOwn(table.stops, raw) ? table.stops[raw] : undefined;
  if (own) {
    return { stop: own, raw };
  }
  const gated = Object.hasOwn(table.gatedStops, raw) ? table.gatedStops[raw] : undefined;
  return { stop: gated && context[gated.when] === true ? gated.stop : "unknown", raw };
}

const label = (s: string | undefined): s is string => s !== undefined && /^\S{1,256}$/u.test(s);

/** `retry-after` in delta-seconds, or as an HTTP date against `now` (epoch ms); anything else is absent. */
function retryAfterMs(value: string | undefined, now: number | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const v = value.trim();
  if (/^[0-9]{1,9}$/u.test(v)) {
    return Number(v) * 1000;
  }
  const at =
    /^[A-Z][a-z]{2}, [0-9]{2} [A-Z][a-z]{2} [0-9]{4} [0-9]{2}:[0-9]{2}:[0-9]{2} GMT$/u.test(v)
      ? Date.parse(v)
      : Number.NaN;
  return Number.isFinite(at) && now !== undefined ? Math.max(0, at - now) : undefined;
}

/**
 * Classifies a failure (REQ-KRN-302) from the gateway's code, the provider's error type and the HTTP
 * status together, in that order. The status decides only when the answer carries neither a code nor
 * a type, so a shared status with a different type or code gives a different class, and a type or
 * code the tables do not list is `unknown`, never the status's class. A failure with no answer is
 * `transport`, `timeout` or `aborted`. `retryable` is true only for the default retryable classes.
 * A provider type or gateway field that is not a bounded label (`^\S{1,256}$`) is left out of the
 * record's metadata; the redacted body reference keeps the provider's answer whole.
 */
export function classifyError(
  table: DialectTable,
  failure: RawFailure,
  options: { readonly gateway?: GatewayErrorTable; readonly now?: number } = {},
): ModelError {
  let cls: ModelErrorClass = "unknown";
  if (failure.kind !== "http") {
    cls = failure.kind;
  } else {
    const code = failure.gateway?.code;
    const gw =
      options.gateway &&
      failure.gateway?.product === options.gateway.product &&
      code !== undefined &&
      Object.hasOwn(options.gateway.codes, code)
        ? options.gateway.codes[code]
        : undefined;
    const type =
      failure.providerType !== undefined && Object.hasOwn(table.errorTypes, failure.providerType)
        ? table.errorTypes[failure.providerType]
        : undefined;
    const status =
      failure.providerType === undefined &&
      code === undefined &&
      Object.hasOwn(table.statuses, failure.status)
        ? table.statuses[failure.status]
        : undefined;
    cls = gw ?? type ?? status ?? "unknown";
  }
  const error: { -readonly [K in keyof ModelError]: ModelError[K] } = {
    class: cls,
    retryable: (DEFAULT_RETRYABLE_CLASSES as readonly string[]).includes(cls),
  };
  if (failure.kind === "http") {
    const wait = retryAfterMs(failure.retryAfter, options.now);
    if (wait !== undefined) {
      error.retryAfterMs = wait;
    }
    if (Number.isInteger(failure.status) && failure.status >= 100 && failure.status <= 599) {
      error.status = failure.status;
    }
    if (label(failure.providerType)) {
      error.providerType = failure.providerType;
    }
    const g = failure.gateway;
    if (g && label(g.product)) {
      error.gateway = {
        product: g.product,
        ...(label(g.upstream) ? { upstream: g.upstream } : {}),
        ...(label(g.code) ? { code: g.code } : {}),
        ...(label(g.limitSource) ? { limitSource: g.limitSource } : {}),
      };
    }
  }
  if (failure.body) {
    error.body = failure.body;
  }
  return error;
}

/** The record identity a usage observation needs: who observed it, the call's attempt and charge, and its purpose. */
export interface UsageContext {
  readonly observation: RecordRef;
  readonly charge: ChargeRef;
  readonly attempt: { readonly run: RunRef; readonly call: number; readonly attempt: number };
  readonly purpose: UsagePurpose;
  readonly observer: string;
  /** The call's normalized stop: `max_tokens` contradicts a reported zero. */
  readonly stop?: StopReason;
  /** The request's cache directives: one TTL class among them attributes the cache writes to it. */
  readonly cache?: ModelRequest["cache"];
  readonly epoch?: Value<UInt>;
  /** The provider's raw usage, captured through the content store. */
  readonly rawUsage?: ContentRef;
  /** The price-relevant request modifiers this call ran under (service tier, geography, speed, batch). */
  readonly modifiers?: JsonObject;
}

const schemaRef = (id: string) => ({ id, digest: unwrap(digest(id), "model") });

/**
 * The one `UsageRecord` of a call, computed from the provider's raw usage (REQ-KRN-304, -305): each
 * count a value or `unknown`, `reported` where the provider sent it and `derived` for the inclusive
 * input total; absent is `missing` unless the table documents a zero; a zero the call's own output or
 * `max_tokens` stop contradicts is `unknown/suspect_zero`; cache reads and writes stay apart, and the
 * writes carry their TTL class. Provider iterations the top-level counts exclude leave the totals
 * `unknown/unresolved`. The reasoning subset is Amendment 1's later slice (A-18): it stays `missing`.
 */
export function usageFromRaw(
  table: DialectTable,
  facts: RawCallFacts,
  context: UsageContext,
): Result<UsageRecord, Refusal> {
  if (facts.dialect !== table.dialect) {
    return err(
      refusal("dialect_mismatch", "the facts are mapped by their own dialect's table", ["dialect"]),
    );
  }
  const purpose = checkPurpose(context.purpose);
  if (!purpose.ok) {
    return purpose;
  }
  const modifiers = digest(context.modifiers ?? {});
  if (!modifiers.ok) {
    return modifiers;
  }
  const raw = facts.usage ?? {};
  const ev = [context.observation];
  const produced =
    facts.produced.textChars > 0 ||
    facts.produced.toolCalls > 0 ||
    facts.produced.reasoningBlocks > 0 ||
    context.stop === "max_tokens";
  const count = (field: string, suspect: boolean) =>
    observeCount(raw[field], ev, {
      suspectZero: suspect && produced,
      ...(table.usage.absentMeansZero.includes(field) ? { absentMeansZero: ev } : {}),
    });
  const cacheWrite = count(table.usage.cacheWrite, false);
  const ttls = [...new Set((context.cache ?? []).map((d) => d.ttl))];
  const writesByTTL =
    cacheWrite.state === "known" && cacheWrite.value !== "0"
      ? [
          {
            ttl: ttls.length === 1 ? (ttls[0] as string) : "unknown",
            tokens: knownValue("derived", cacheWrite.value, ev),
          },
        ]
      : [];
  const normalized = normalizeInput(
    {
      input: count(table.usage.input, true),
      cacheRead: count(table.usage.cacheRead, false),
      cacheWrite,
      writesByTTL,
    },
    table.usage.inclusion,
  );
  // The inclusive total is computed, not sent, wherever the wire count leaves a cache class out (K4 §3.5 rule 2).
  const added = Object.values(table.usage.inclusion).includes("excluded");
  let input =
    normalized.input.total.state === "known" && added
      ? {
          ...normalized.input,
          total: knownValue(
            "derived",
            normalized.input.total.value,
            normalized.input.total.evidence,
          ),
        }
      : normalized.input;
  let total = count(table.usage.output, true);
  const iterations =
    Array.isArray(raw[table.usage.iterations]) &&
    (raw[table.usage.iterations] as unknown[]).length > 0;
  if (iterations) {
    input = { ...input, total: unknownValue("unresolved", ev) };
    total = unknownValue("unresolved", ev);
  }
  const output = {
    total,
    reasoning: missingValue("not_reported", ev),
    text: missingValue("not_reported", ev),
    other: missingValue("not_reported", ev),
  };
  const fields: readonly [string, Value<UInt>][] = [
    ["input.total", input.total],
    ["input.cacheRead", input.cacheRead],
    ["input.cacheWrite", input.cacheWrite],
    ["output.total", output.total],
  ];
  const missing = fields.filter(([, v]) => v.state !== "known").map(([n]) => n);
  if (iterations) {
    missing.push("iterations");
  }
  return ok({
    schema: schemaRef("heniochos/usage@1"),
    observationId: context.observation,
    channel: "provider",
    source: { observer: context.observer, participantClass: "native" },
    scope: {
      kind: "call",
      id: `call-${context.attempt.call}`,
      epoch: context.epoch ?? missingValue("not_captured", ev),
    },
    accumulation: "final",
    coverage: { complete: missing.length === 0, missing },
    input,
    output,
    modalities: [],
    iterations: [],
    modifiers: {
      schema: schemaRef("heniochos/model/usage-modifiers@1"),
      digest: modifiers.value,
    } as ImmutableRef,
    ...(context.rawUsage ? { rawUsage: context.rawUsage } : {}),
    attribution: {
      kind: "attempt",
      originalCharge: context.charge,
      attempt: context.attempt,
      purpose: purpose.value,
    },
    posting: "same-charge-only",
  } as unknown as UsageRecord);
}

/**
 * The cache markers a request carries (REQ-KRN-320): exactly the directives a profile's
 * `model/request` component placed, in order, each with its TTL class. With none, there are none: an
 * adapter adds no marker of its own. The wire rendering is the backend's (T44, T45).
 */
export function cacheMarkers(request: Pick<ModelRequest, "cache">): readonly {
  readonly at: NonNullable<ModelRequest["cache"]>[number]["at"];
  readonly ttl: "5m" | "1h" | "provider";
}[] {
  return (request.cache ?? []).map((d) => ({ at: d.at, ttl: d.ttl }));
}

/** The table for a dialect, or a typed refusal for one C0 does not map. */
export function dialectTable(dialect: string): Result<DialectTable, Refusal> {
  const t = Object.hasOwn(DIALECT_TABLES, dialect)
    ? DIALECT_TABLES[dialect as ModelDialect]
    : undefined;
  return t
    ? ok(t)
    : err(
        refusal("dialect_unsupported", "C0 maps the Anthropic Messages dialect only", ["dialect"]),
      );
}
