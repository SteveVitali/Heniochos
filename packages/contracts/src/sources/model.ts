/**
 * The model-plane accounting records (SD-033; ADR-053; REQ-DX-157; X1 §6, K4 §3.5–§3.7, U1 §5.8),
 * C0 slice: the one `UsageRecord` (K4's `heniochos/usage@1`, as X1 converged it) that serves model
 * calls and hosted participants alike, `CostRecord`, `PriceRecord`/`PriceTable`, `CallEstimate` and
 * `ModelCapabilities`. Every count and price is exact and every absence a stated `Value` state; K4's
 * numbers are superseded by T3's exact values (X1 §6). Pricing (`priceCall`) is T35's and the
 * normalization T34's. Off the export map (ADR-023).
 */
import { type Static, type TSchema, Type } from "typebox";
import { accountRef, chargeRef, currency, decimal, knownFields, missingFields, money, uint, unknownFields, valueOf } from "./accounting.js";
import { QuantitySchema } from "./pairs.js";
import { contentRef, digest, id, immutableRef, instant, literals, object, ordinal, recordRef, runRef, safeUInt, schemaRef, scope } from "./identity.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });
const text = () => Type.String({ minLength: 1, maxLength: 256 });
/** A cache-write time to live: minutes or hours, the provider's own, or unknown (U1 §5.8 widens K4's set). */
const ttl = () => Type.String({ pattern: "^(?:[1-9][0-9]{0,5}[mh]|provider|unknown)$" });
const tri = () => Type.Union([Type.Boolean(), Type.Literal("unknown")]);
const countOrUnknown = () => Type.Union([safeUInt(), Type.Literal("unknown")]);
const PURPOSES = ["main", "plan", "validation", "subcall", "compaction", "retry", "judge", "tool"] as const;

const modelRef = ($id?: string) => object({ endpoint: label(), model: label(), snapshot: Type.Optional(label()) }, $id);
export const ModelRefSchema = modelRef("heniochos/model-ref@1");
export const UsagePurposeSchema = Type.Union(literals(PURPOSES).anyOf, { $id: "heniochos/usage-purpose@1" });

/** One attempt's original charge; replayed or projected observations reference it and never bill again. */
const attemptDef = () => object({ kind: Type.Literal("attempt"), originalCharge: chargeRef(), attempt: object({ run: runRef(), call: ordinal(), attempt: ordinal() }), purpose: literals(PURPOSES) });
/** Unmatched totals stay an aggregate coverage group: candidate charges are leads, never invented attempts. */
const aggregateDef = () =>
  object({
    kind: Type.Literal("aggregate"),
    coverageGroup: object({ scope: scope(), id: id("coverage-group") }),
    boundRuns: Type.Array(runRef()),
    candidateCharges: Type.Array(chargeRef()),
    purposes: Type.Union([object({ kind: Type.Literal("known"), values: Type.Array(literals(PURPOSES), { minItems: 1, uniqueItems: true }) }), object({ kind: Type.Literal("unknown") })]),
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
const inline = {
  recordRef: () => recordRef(),
  tokens: () => valueOf(uint()),
  cash: () => valueOf(money()),
  attempt: attemptDef,
  aggregate: aggregateDef,
  quantity: () => Type.Union(QuantitySchema.anyOf),
} satisfies Parts;
const refValue = <V extends TSchema>(v: V) => {
  const evidence = () => Type.Array(Type.Ref("RecordRef"));
  return Type.Union([object({ ...knownFields(v), evidence: evidence() }), object({ ...missingFields(), evidence: evidence() }), object({ ...unknownFields(), evidence: evidence() })]);
};
const refs: Parts = {
  recordRef: () => Type.Ref("RecordRef"),
  tokens: () => Type.Ref("Tokens"),
  cash: () => Type.Ref("Cash"),
  attempt: () => Type.Ref("Attempt"),
  aggregate: () => Type.Ref("Aggregate"),
  quantity: () => Type.Ref("Quantity"),
};
const definitions = () => ({ RecordRef: recordRef(), Tokens: refValue(uint()), Cash: refValue(money()), Attempt: attemptDef(), Aggregate: aggregateDef() });

/** One immutable observed usage scope (X1 `UsageObservationBase`): input totals include cache subsets, output totals reasoning. */
const usageBase = <P extends Parts>(p: P) => ({
  schema: schemaRef(),
  observationId: p.recordRef() as ReturnType<P["recordRef"]>,
  channel: literals(["provider", "gateway", "egress", "participant", "estimator", "local_meter"] as const),
  source: object({ observer: id("part-instance"), transport: Type.Optional(id("endpoint")), participantClass: literals(["native", "hosted"] as const) }),
  scope: object({ kind: literals(["call", "turn", "session", "resource_interval"] as const), id: text(), epoch: p.tokens() as ReturnType<P["tokens"]> }),
  accumulation: literals(["final", "cumulative", "incremental"] as const),
  sourceSequence: Type.Optional(uint()),
  coverage: object({ complete: Type.Boolean(), through: Type.Optional(object({ epoch: uint(), sequence: uint() })), missing: Type.Array(text()) }),
  input: object({
    total: p.tokens() as ReturnType<P["tokens"]>,
    uncached: p.tokens() as ReturnType<P["tokens"]>,
    cacheRead: p.tokens() as ReturnType<P["tokens"]>,
    cacheWrite: p.tokens() as ReturnType<P["tokens"]>,
    writesByTTL: Type.Array(object({ ttl: ttl(), tokens: p.tokens() as ReturnType<P["tokens"]> })),
  }),
  output: object({ total: p.tokens() as ReturnType<P["tokens"]>, reasoning: p.tokens() as ReturnType<P["tokens"]>, text: p.tokens() as ReturnType<P["tokens"]>, other: p.tokens() as ReturnType<P["tokens"]> }),
  modalities: Type.Array(object({ name: label(), input: p.tokens() as ReturnType<P["tokens"]>, output: p.tokens() as ReturnType<P["tokens"]> })),
  iterations: Type.Array(object({ identity: text(), inclusion: literals(["included", "excluded", "unknown"] as const), usage: p.recordRef() as ReturnType<P["recordRef"]> })),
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
    object({ ...usageBase(p), attribution: p.attempt() as ReturnType<P["attempt"]>, posting: Type.Literal("same-charge-only") }),
    object({ ...usageBase(p), attribution: p.aggregate() as ReturnType<P["aggregate"]>, posting: Type.Literal("evidence-only") }),
  ]);
export const UsageRecordSchema = Type.Unsafe<Static<ReturnType<typeof usageRecord<typeof inline>>>>(Type.Cyclic({ ...definitions(), UsageRecord: usageRecord(refs) }, "UsageRecord", { $id: "heniochos/usage@1" }));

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
  const enforced = { enforcementRef: p.recordRef() as ReturnType<P["recordRef"]>, posting: Type.Literal("same-charge-only") };
  return Type.Union([
    object({ ...costBase(p), attribution: p.attempt() as ReturnType<P["attempt"]>, service: literals(["new_call", "declared_free"] as const), ...enforced }),
    object({ ...costBase(p), attribution: p.attempt() as ReturnType<P["attempt"]>, service: Type.Literal("served"), servedFrom: object({ charge: chargeRef(), event: p.recordRef() as ReturnType<P["recordRef"]> }), ...enforced }),
    object({ ...costBase(p), attribution: p.aggregate() as ReturnType<P["aggregate"]>, service: Type.Literal("unattributed"), posting: Type.Literal("evidence-only") }),
    object({
      ...costBase(p),
      attribution: object({ kind: Type.Literal("account-fee"), account: accountRef(), billingLine: object({ scope: scope(), id: id("billing-line") }), sourceReceipt: p.recordRef() as ReturnType<P["recordRef"]> }),
      service: Type.Literal("account_fee"),
      posting: Type.Union([object({ kind: Type.Literal("evidence-only") }), object({ kind: Type.Literal("reconciled-account-charge"), charge: chargeRef(), receipt: p.recordRef() as ReturnType<P["recordRef"]> })]),
    }),
  ]);
};
export const CostRecordSchema = Type.Unsafe<Static<ReturnType<typeof costRecord<typeof inline>>>>(
  Type.Cyclic({ ...definitions(), Quantity: Type.Union(QuantitySchema.anyOf), CostRecord: costRecord(refs) }, "CostRecord", { $id: "heniochos/cost@1" }),
);

const rates = () => object({ input: decimal(), output: decimal(), cacheRead: Type.Optional(decimal()), cacheWrite: Type.Optional(Type.Record(ttl(), decimal(), { additionalProperties: false })) });
const factors = () => Type.Optional(Type.Record(label(), decimal(), { additionalProperties: false }));
/** Content-addressed price data: exact rates in one currency per `denominator` tokens; an expired record is never the rate. */
const priceRecord = ($id?: string) =>
  object(
    {
      key: object({ endpoint: label(), model: label(), upstream: Type.Optional(label()) }),
      kind: literals(["list", "contracted", "free", "amortized"] as const),
      currency: currency(),
      denominator: uint(),
      rates: rates(),
      tiers: Type.Optional(Type.Array(object({ when: object({ promptTokensAbove: uint() }), rates: rates() }))),
      modifiers: Type.Optional(object({ inferenceGeo: factors(), serviceTier: factors(), speed: factors(), batch: Type.Optional(decimal()) })),
      source: object({ kind: literals(["official", "catalogue", "gateway", "operator"] as const), url: Type.Optional(Type.String({ maxLength: 2048 })), retrievedAt: instant(), digest: Type.Optional(digest()) }),
      validFrom: instant(),
      validUntil: Type.Optional(instant()),
    },
    $id,
  );
export const PriceRecordSchema = priceRecord("heniochos/price@1");
/** A run keeps the table it started with: a refresh is a new table with a new digest. */
export const PriceTableSchema = object({ entries: Type.Array(priceRecord()), digest: digest() }, "heniochos/prices@1");
/** The pre-dispatch estimate: input tokens with their method and error bound, the output cap, and a cost bound or a stated absence. */
export const CallEstimateSchema = object(
  {
    inputTokens: object({ value: uint(), method: literals(["provider_count", "local_tokenizer", "heuristic"] as const), errorBound: uint() }),
    outputCap: uint(),
    cost: Type.Union([object({ state: Type.Literal("bounded"), upperBound: money(), priceRecord: digest() }), object({ state: Type.Literal("unpriced") }), object({ state: Type.Literal("free") })]),
  },
  "heniochos/call-estimate@1",
);
/** Facts, not choices: what a model supports, each unknown stated as `unknown`, never guessed from a vendor or dialect. */
export const ModelCapabilitiesSchema = object(
  {
    model: modelRef(),
    source: object({ catalogue: Type.Optional(digest()), probe: Type.Optional(object({ at: instant(), result: digest() })), declared: Type.Optional(Type.Literal(true)) }),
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
      modes: Type.Array(literals(["off", "effort", "budget", "adaptive"] as const), { uniqueItems: true }),
      efforts: Type.Optional(Type.Array(label())),
      display: Type.Optional(Type.Array(literals(["full", "summary", "omitted", "redacted"] as const))),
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
    usageFields: object({ cacheRead: Type.Boolean(), cacheWrite: Type.Boolean(), reasoning: Type.Boolean(), cost: literals(["reported", "none"] as const) }),
  },
  "heniochos/model-capabilities@1",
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
} as const;
