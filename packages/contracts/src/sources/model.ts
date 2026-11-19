/**
 * The model-plane accounting records (SD-033; ADR-053; REQ-DX-157; X1 §6, K4 §3.5–§3.7, U1 §5.8),
 * C0 slice: the one `UsageRecord` (K4's `heniochos/usage@1`, as X1 converged it) that serves model
 * calls and hosted participants alike, `CostRecord`, `PriceRecord`/`PriceTable`, `CallEstimate` and
 * `ModelCapabilities`. Every count and price is exact and every absence a stated `Value` state; K4's
 * numbers are superseded by T3's exact values (X1 §6). Pricing (`priceCall`) is T35's and the
 * normalization T34's. With them, the model seam's records (SD-039; ADR-063): `heniochos/stop@1`,
 * the closed `heniochos/model-error@1`, the classified `ModelError`, and the request with its
 * reasoning blocks, cache directives and tool declarations. Off the export map (ADR-023).
 */
import { type Static, type TSchema, Type } from "typebox";
import {
  accountRef,
  chargeRef,
  currency,
  decimal,
  knownFields,
  missingFields,
  money,
  uint,
  unknownFields,
  type valueOf,
} from "./accounting.js";
import { MODEL_ERROR_CLASSES, STOP_REASONS, USAGE_PURPOSES } from "../model/vocabulary.js";
import { QuantitySchema } from "./pairs.js";
import { MediaRefSchema } from "./envelope.js";
import {
  contentRef,
  digest,
  id,
  immutableRef,
  instant,
  literals,
  object,
  ordinal,
  recordRef,
  runRef,
  safeUInt,
  schemaRef,
  scope,
} from "./identity.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });
const text = () => Type.String({ minLength: 1, maxLength: 256 });
/** A cache-write time to live: minutes or hours, the provider's own, or unknown (U1 §5.8 widens K4's set). */
const ttl = () => Type.String({ pattern: "^(?:[1-9][0-9]{0,5}[mh]|provider|unknown)$" });
const tri = () => Type.Union([Type.Boolean(), Type.Literal("unknown")]);
const countOrUnknown = () => Type.Union([safeUInt(), Type.Literal("unknown")]);
const PURPOSES = USAGE_PURPOSES;

export const modelRef = ($id?: string) =>
  object({ endpoint: label(), model: label(), snapshot: Type.Optional(label()) }, $id);
export const ModelRefSchema = modelRef("heniochos/model-ref@1");
export const UsagePurposeSchema = Type.Union(literals(PURPOSES).anyOf, {
  $id: "heniochos/usage-purpose@1",
});

/** One attempt's original charge; replayed or projected observations reference it and never bill again. */
const attemptDef = () =>
  object({
    kind: Type.Literal("attempt"),
    originalCharge: chargeRef(),
    attempt: object({ run: runRef(), call: ordinal(), attempt: ordinal() }),
    purpose: literals(PURPOSES),
  });
/** Unmatched totals stay an aggregate coverage group: candidate charges are leads, never invented attempts. */
const aggregateDef = () =>
  object({
    kind: Type.Literal("aggregate"),
    coverageGroup: object({ scope: scope(), id: id("coverage-group") }),
    boundRuns: Type.Array(runRef()),
    candidateCharges: Type.Array(chargeRef()),
    purposes: Type.Union([
      object({
        kind: Type.Literal("known"),
        values: Type.Array(literals(PURPOSES), { minItems: 1, uniqueItems: true }),
      }),
      object({ kind: Type.Literal("unknown") }),
    ]),
    reconciliation: literals(["unmatched", "conflicting", "identity-untrusted"] as const),
  });

/**
 * The repeated parts of the two large records. Serialized, each is named once as a local definition
 * (`$defs`, resolved by the one engine): inlining a record reference into every value state made each
 * schema exceed a megabyte. The public type is derived from the same builders over the inline parts,
 * so it is the plain structural type.
 */
interface Parts {
  recordRef(): TSchema;
  tokens(): TSchema;
  cash(): TSchema;
  attempt(): TSchema;
  aggregate(): TSchema;
  quantity(): TSchema;
}
/** The inline parts, by type alone: only their types are read, to derive the public types. */
interface InlineParts extends Parts {
  recordRef(): ReturnType<typeof recordRef>;
  tokens(): ReturnType<typeof valueOf<ReturnType<typeof uint>>>;
  cash(): ReturnType<typeof valueOf<ReturnType<typeof money>>>;
  attempt(): ReturnType<typeof attemptDef>;
  aggregate(): ReturnType<typeof aggregateDef>;
  quantity(): ReturnType<typeof Type.Union<(typeof QuantitySchema)["anyOf"]>>;
}
const refValue = <V extends TSchema>(v: V) => {
  const evidence = () => Type.Array(Type.Ref("RecordRef"));
  return Type.Union([
    object({ ...knownFields(v), evidence: evidence() }),
    object({ ...missingFields(), evidence: evidence() }),
    object({ ...unknownFields(), evidence: evidence() }),
  ]);
};
const refs: Parts = {
  recordRef: () => Type.Ref("RecordRef"),
  tokens: () => Type.Ref("Tokens"),
  cash: () => Type.Ref("Cash"),
  attempt: () => Type.Ref("Attempt"),
  aggregate: () => Type.Ref("Aggregate"),
  quantity: () => Type.Ref("Quantity"),
};
const definitions = () => ({
  RecordRef: recordRef(),
  Tokens: refValue(uint()),
  Cash: refValue(money()),
  Attempt: attemptDef(),
  Aggregate: aggregateDef(),
});

/** One immutable observed usage scope (X1 `UsageObservationBase`): input totals include cache subsets, output totals reasoning. */
const usageBase = <P extends Parts>(p: P) => ({
  schema: schemaRef(),
  observationId: p.recordRef() as ReturnType<P["recordRef"]>,
  channel: literals([
    "provider",
    "gateway",
    "egress",
    "participant",
    "estimator",
    "local_meter",
  ] as const),
  source: object({
    observer: id("part-instance"),
    transport: Type.Optional(id("endpoint")),
    participantClass: literals(["native", "hosted"] as const),
  }),
  scope: object({
    kind: literals(["call", "turn", "session", "resource_interval"] as const),
    id: text(),
    epoch: p.tokens() as ReturnType<P["tokens"]>,
  }),
  accumulation: literals(["final", "cumulative", "incremental"] as const),
  sourceSequence: Type.Optional(uint()),
  coverage: object({
    complete: Type.Boolean(),
    through: Type.Optional(object({ epoch: uint(), sequence: uint() })),
    missing: Type.Array(text()),
  }),
  input: object({
    total: p.tokens() as ReturnType<P["tokens"]>,
    uncached: p.tokens() as ReturnType<P["tokens"]>,
    cacheRead: p.tokens() as ReturnType<P["tokens"]>,
    cacheWrite: p.tokens() as ReturnType<P["tokens"]>,
    writesByTTL: Type.Array(object({ ttl: ttl(), tokens: p.tokens() as ReturnType<P["tokens"]> })),
  }),
  output: object({
    total: p.tokens() as ReturnType<P["tokens"]>,
    reasoning: p.tokens() as ReturnType<P["tokens"]>,
    text: p.tokens() as ReturnType<P["tokens"]>,
    other: p.tokens() as ReturnType<P["tokens"]>,
  }),
  modalities: Type.Array(
    object({
      name: label(),
      input: p.tokens() as ReturnType<P["tokens"]>,
      output: p.tokens() as ReturnType<P["tokens"]>,
    }),
  ),
  iterations: Type.Array(
    object({
      identity: text(),
      inclusion: literals(["included", "excluded", "unknown"] as const),
      usage: p.recordRef() as ReturnType<P["recordRef"]>,
    }),
  ),
  segments: Type.Optional(
    Type.Array(
      object({
        tier: literals(["stable", "context", "history", "volatile"] as const),
        source: p.recordRef() as ReturnType<P["recordRef"]>,
        tokens: p.tokens() as ReturnType<P["tokens"]>,
        allocation: literals(["exact", "estimated"] as const),
        manifest: digest(),
      }),
    ),
  ),
  modifiers: immutableRef(),
  rawUsage: Type.Optional(contentRef()),
});
/** The one usage record: an attempt observation posts to its own charge only; an aggregate one is evidence only. */
const usageRecord = <P extends Parts>(p: P) =>
  Type.Union([
    object({
      ...usageBase(p),
      attribution: p.attempt() as ReturnType<P["attempt"]>,
      posting: Type.Literal("same-charge-only"),
    }),
    object({
      ...usageBase(p),
      attribution: p.aggregate() as ReturnType<P["aggregate"]>,
      posting: Type.Literal("evidence-only"),
    }),
  ]);
export const UsageRecordSchema = Type.Unsafe<Static<ReturnType<typeof usageRecord<InlineParts>>>>(
  Type.Cyclic({ ...definitions(), UsageRecord: usageRecord(refs) }, "UsageRecord", {
    $id: "heniochos/usage@1",
  }),
);

/** One priced component: the quantity is dimensioned, the rate exact per `denominator` units, the amount a stated value. */
const priceComponent = <P extends Parts>(p: P) =>
  object({
    name: label(),
    quantity: p.quantity() as ReturnType<P["quantity"]>,
    rate: decimal(),
    denominator: uint(),
    currency: currency(),
    rounding: immutableRef(),
    amount: p.cash() as ReturnType<P["cash"]>,
    evidence: Type.Array(p.recordRef() as ReturnType<P["recordRef"]>),
  });
const costBase = <P extends Parts>(p: P) => ({
  usage: Type.Array(p.recordRef() as ReturnType<P["recordRef"]>),
  reported: p.cash() as ReturnType<P["cash"]>,
  estimated: p.cash() as ReturnType<P["cash"]>,
  billing: Type.Optional(p.cash() as ReturnType<P["cash"]>),
  priceTable: Type.Optional(immutableRef()),
  route: Type.Optional(immutableRef()),
  rateComponents: Type.Array(priceComponent(p)),
  coverage: object({ complete: Type.Boolean(), missing: Type.Array(text()) }),
});
/** Reported, estimated and billed valuations are separate fields; a served call names the charge that paid for it. */
const costRecord = <P extends Parts>(p: P) => {
  const enforced = {
    enforcementRef: p.recordRef() as ReturnType<P["recordRef"]>,
    posting: Type.Literal("same-charge-only"),
  };
  return Type.Union([
    object({
      ...costBase(p),
      attribution: p.attempt() as ReturnType<P["attempt"]>,
      service: literals(["new_call", "declared_free"] as const),
      ...enforced,
    }),
    object({
      ...costBase(p),
      attribution: p.attempt() as ReturnType<P["attempt"]>,
      service: Type.Literal("served"),
      servedFrom: object({
        charge: chargeRef(),
        event: p.recordRef() as ReturnType<P["recordRef"]>,
      }),
      ...enforced,
    }),
    object({
      ...costBase(p),
      attribution: p.aggregate() as ReturnType<P["aggregate"]>,
      service: Type.Literal("unattributed"),
      posting: Type.Literal("evidence-only"),
    }),
    object({
      ...costBase(p),
      attribution: object({
        kind: Type.Literal("account-fee"),
        account: accountRef(),
        billingLine: object({ scope: scope(), id: id("billing-line") }),
        sourceReceipt: p.recordRef() as ReturnType<P["recordRef"]>,
      }),
      service: Type.Literal("account_fee"),
      posting: Type.Union([
        object({ kind: Type.Literal("evidence-only") }),
        object({
          kind: Type.Literal("reconciled-account-charge"),
          charge: chargeRef(),
          receipt: p.recordRef() as ReturnType<P["recordRef"]>,
        }),
      ]),
    }),
  ]);
};
export const CostRecordSchema = Type.Unsafe<Static<ReturnType<typeof costRecord<InlineParts>>>>(
  Type.Cyclic(
    { ...definitions(), Quantity: Type.Union(QuantitySchema.anyOf), CostRecord: costRecord(refs) },
    "CostRecord",
    { $id: "heniochos/cost@1" },
  ),
);

const rates = () =>
  object({
    input: decimal(),
    output: decimal(),
    cacheRead: Type.Optional(decimal()),
    cacheWrite: Type.Optional(Type.Record(ttl(), decimal(), { additionalProperties: false })),
  });
const factors = () =>
  Type.Optional(Type.Record(label(), decimal(), { additionalProperties: false }));
/** Content-addressed price data: exact rates in one currency per `denominator` tokens; an expired record is never the rate. */
const priceRecord = ($id?: string) =>
  object(
    {
      key: object({ endpoint: label(), model: label(), upstream: Type.Optional(label()) }),
      kind: literals(["list", "contracted", "free", "amortized"] as const),
      currency: currency(),
      denominator: uint(),
      rates: rates(),
      tiers: Type.Optional(
        Type.Array(object({ when: object({ promptTokensAbove: uint() }), rates: rates() })),
      ),
      modifiers: Type.Optional(
        object({
          inferenceGeo: factors(),
          serviceTier: factors(),
          speed: factors(),
          batch: Type.Optional(decimal()),
        }),
      ),
      source: object({
        kind: literals(["official", "catalogue", "gateway", "operator"] as const),
        url: Type.Optional(Type.String({ maxLength: 2048 })),
        retrievedAt: instant(),
        digest: Type.Optional(digest()),
      }),
      validFrom: instant(),
      validUntil: Type.Optional(instant()),
    },
    $id,
  );
export const PriceRecordSchema = priceRecord("heniochos/price@1");
/** A run keeps the table it started with: a refresh is a new table with a new digest. */
export const PriceTableSchema = object(
  { entries: Type.Array(priceRecord()), digest: digest() },
  "heniochos/prices@1",
);
/** The pre-dispatch estimate: input tokens with their method and error bound, the output cap, and a cost bound or a stated absence. */
export const CallEstimateSchema = object(
  {
    inputTokens: object({
      value: uint(),
      method: literals(["provider_count", "local_tokenizer", "heuristic"] as const),
      errorBound: uint(),
    }),
    outputCap: uint(),
    cost: Type.Union([
      object({ state: Type.Literal("bounded"), upperBound: money(), priceRecord: digest() }),
      object({ state: Type.Literal("unpriced") }),
      object({ state: Type.Literal("free") }),
    ]),
  },
  "heniochos/call-estimate@1",
);
/** Facts, not choices: what a model supports, each unknown stated as `unknown`, never guessed from a vendor or dialect. */
export const ModelCapabilitiesSchema = object(
  {
    model: modelRef(),
    source: object({
      catalogue: Type.Optional(digest()),
      probe: Type.Optional(object({ at: instant(), result: digest() })),
      declared: Type.Optional(Type.Literal(true)),
    }),
    limits: object({ contextTokens: countOrUnknown(), maxOutputTokens: countOrUnknown() }),
    tools: object({
      supported: Type.Boolean(),
      parallel: tri(),
      forcedChoice: tri(),
      strictSchemas: tri(),
      deferral: literals(["native", "none", "unknown"] as const),
      freeform: tri(),
      providerTools: Type.Union([Type.Array(label()), Type.Literal("unknown")]),
    }),
    reasoning: object({
      modes: Type.Array(literals(["off", "effort", "budget", "adaptive"] as const), {
        uniqueItems: true,
      }),
      efforts: Type.Optional(Type.Array(label())),
      display: Type.Optional(
        Type.Array(literals(["full", "summary", "omitted", "redacted"] as const)),
      ),
      continuity: literals(["opaque", "none"] as const),
      bindsToModel: tri(),
    }),
    cache: object({
      mode: literals(["explicit", "automatic", "none", "unknown"] as const),
      minPrefixTokens: Type.Optional(safeUInt()),
      ttls: Type.Optional(Type.Array(ttl())),
      maxBreakpoints: Type.Optional(safeUInt()),
      automaticOptIn: Type.Optional(Type.Boolean()),
    }),
    context: object({ nativeCompaction: tri() }),
    prompt: object({ midConversationSystem: tri() }),
    sampling: object({ temperature: tri(), topP: tri() }),
    usageFields: object({
      cacheRead: Type.Boolean(),
      cacheWrite: Type.Boolean(),
      reasoning: Type.Boolean(),
      cost: literals(["reported", "none"] as const),
    }),
  },
  "heniochos/model-capabilities@1",
);

/** `heniochos/stop@1`: the normalized stop reasons; the raw value is always recorded beside it (REQ-KRN-301). */
export const StopReasonSchema = Type.Union(literals(STOP_REASONS).anyOf, {
  $id: "heniochos/stop@1",
});
/** `heniochos/model-error@1`: the closed error-class set, declared once (REQ-KRN-302; T13's `RetryPolicy.retryable` ranges over it). */
export const ModelErrorClassSchema = Type.Union(literals(MODEL_ERROR_CLASSES).anyOf, {
  $id: "heniochos/model-error@1",
});
/** One classified model error: from status, provider type and gateway metadata together; the body is a redacted reference only. */
export const ModelErrorSchema = object(
  {
    class: Type.Union(ModelErrorClassSchema.anyOf),
    retryable: Type.Boolean(),
    retryAfterMs: Type.Optional(safeUInt()),
    status: Type.Optional(Type.Integer({ minimum: 100, maximum: 599 })),
    providerType: Type.Optional(label()),
    gateway: Type.Optional(
      object({
        product: label(),
        upstream: Type.Optional(label()),
        code: Type.Optional(label()),
        limitSource: Type.Optional(label()),
      }),
    ),
    body: Type.Optional(contentRef()),
  },
  "heniochos/model-error-record@1",
);
/** A reasoning block to replay: its continuation bytes are an opaque reference, replayed byte-identical to the model that produced them. */
const reasoningBlock = ($id?: string) =>
  object(
    {
      text: Type.String(),
      visibility: literals(["full", "summary", "omitted", "redacted"] as const),
      continuation: Type.Optional(
        object({ dialect: label(), ref: contentRef(), bytes: safeUInt() }),
      ),
      boundTo: Type.Optional(object({ model: label() })),
    },
    $id,
  );
export const ReasoningBlockSchema = reasoningBlock("heniochos/reasoning-block@1");
/** A cache breakpoint placed by a `model/request` component; where a provider caches automatically, `key` is the only effective field. */
const cacheDirective = ($id?: string) =>
  object(
    {
      at: Type.Union([literals(["tools", "system"] as const), object({ message: safeUInt() })]),
      ttl: literals(["5m", "1h", "provider"] as const),
      key: Type.Optional(label()),
    },
    $id,
  );
export const CacheDirectiveSchema = cacheDirective("heniochos/cache-directive@1");
/** A tool as the model sees it (K3 §5.4): `model` renders it and adds nothing. */
const toolDeclaration = ($id?: string) =>
  object(
    {
      surfaceName: Type.String({ pattern: "^[A-Za-z0-9_-]{1,64}$" }),
      description: Type.String(),
      input: Type.Union([
        object({ form: Type.Literal("json"), schema: Type.Unknown(), strict: Type.Boolean() }),
        object({ form: Type.Literal("text"), grammar: Type.Optional(Type.String()) }),
      ]),
      defer: Type.Optional(Type.Boolean()),
      providerOptions: Type.Optional(
        Type.Record(label(), Type.Unknown(), { additionalProperties: false }),
      ),
    },
    $id,
  );
export const ToolDeclarationSchema = toolDeclaration("heniochos/tool-declaration@1");
const textPart = () => object({ type: Type.Literal("text"), text: Type.String() });
const messagePart = () =>
  Type.Union([
    textPart(),
    object({ type: Type.Literal("reasoning"), block: reasoningBlock() }),
    object({
      type: Type.Literal("tool_call"),
      call: label(),
      name: label(),
      argumentsJson: Type.String(),
    }),
    object({
      type: Type.Literal("tool_result"),
      call: label(),
      content: Type.Array(
        Type.Union([textPart(), object({ type: Type.Literal("content"), ref: contentRef() })]),
      ),
      isError: Type.Boolean(),
    }),
    // Non-text media (images, files, audio) by artifact reference, never inline (REQ-POS-1407; T21).
    object({
      type: Type.Literal("media"),
      media: Type.Object(MediaRefSchema.properties, { additionalProperties: false }),
    }),
  ]);
/**
 * One model call's request (K4 §3.3): the attempt is the loop's counter and never the model part's;
 * reasoning settings are checked against the capabilities, and an unsupported one is a typed
 * refusal; each `providerOptions` key is a declared knob.
 */
export const ModelRequestSchema = object(
  {
    call: ordinal(),
    attempt: ordinal(),
    purpose: Type.Union(UsagePurposeSchema.anyOf),
    model: modelRef(),
    system: Type.Array(textPart()),
    messages: Type.Array(
      object({
        role: literals(["user", "assistant", "tool"] as const),
        content: Type.Array(messagePart(), { minItems: 1 }),
      }),
    ),
    tools: Type.Optional(Type.Array(toolDeclaration())),
    toolChoice: Type.Optional(
      Type.Union([literals(["auto", "none", "required"] as const), object({ tool: label() })]),
    ),
    output: object({
      maxTokens: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
      stop: Type.Optional(Type.Array(Type.String({ minLength: 1 }))),
      format: Type.Optional(schemaRef()),
    }),
    reasoning: Type.Optional(
      object({
        mode: literals(["off", "effort", "budget", "provider-default"] as const),
        effort: Type.Optional(label()),
        budgetTokens: Type.Optional(safeUInt()),
        display: Type.Optional(literals(["full", "summary", "omitted"] as const)),
      }),
    ),
    cache: Type.Optional(Type.Array(cacheDirective())),
    providerOptions: Type.Optional(
      Type.Record(label(), Type.Unknown(), { additionalProperties: false }),
    ),
  },
  "heniochos/model-request@1",
);

export const modelSources = {
  ModelRef: ModelRefSchema,
  UsagePurpose: UsagePurposeSchema,
  UsageRecord: UsageRecordSchema,
  CostRecord: CostRecordSchema,
  PriceRecord: PriceRecordSchema,
  PriceTable: PriceTableSchema,
  CallEstimate: CallEstimateSchema,
  ModelCapabilities: ModelCapabilitiesSchema,
  StopReason: StopReasonSchema,
  ModelErrorClass: ModelErrorClassSchema,
  ModelError: ModelErrorSchema,
  ReasoningBlock: ReasoningBlockSchema,
  CacheDirective: CacheDirectiveSchema,
  ToolDeclaration: ToolDeclarationSchema,
  ModelRequest: ModelRequestSchema,
} as const;
