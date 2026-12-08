/**
 * The payload bodies of the kinds the kind-table input states (`tooling/registry/kind-fields.json`;
 * D-T5-4; ADR-105), C0 slices. Each is bounded, because the generator derives its kind's
 * `maxBodyBytes` from the committed schema and refuses an unbounded one. Captured content is never a
 * body member: a content slot holds a `ContentRef` (REQ-RUN-223). Owners extend these under the same
 * ids while the package is unreleased (ADR-026's rule): the run header's links are T23's (added), the
 * model call's other fields T44's. The OTel mapping's fields (REQ-OBS-118; T1:951, T1 G4) are registered
 * sources a producer composes: non-content request parameters, the endpoint's host and port, the
 * first-chunk timing, and K3's `otelType` per tool. T35 adds the `model.call.*` record fields
 * (SD-084; ADR-150): the endpoint class, product and dialect, the adapter identity and digest, the
 * estimate and the strict mode on the request; the raw stop, response model, routed upstream and the
 * usage and cost records on the terminal kinds. T36 adds `budget`'s three accounting control-stream
 * bodies (SD-066; ADR-151); T43 the guard's run-stream `budget.usage.consumed` body (SD-075; ADR-165).
 * T50 adds `ledger.erasure.applied` with its extended fields (SD-123; ADR-189).
 * Off the export map (ADR-023).
 */
import { type TSchema, Type } from "typebox";
import { ENDPOINT_CLASSES, MODEL_DIALECTS } from "../model/vocabulary.js";
import { identifierPatterns } from "../identifiers.js";
import { semver } from "./compose.js";
import { StructuralRefSchema } from "./content.js";
import { eventCorrelation } from "./envelope.js";
import { accountRef, boundedVector, decimal } from "./accounting.js";
import {
  contentDigest,
  contentRef,
  digest,
  eventRef,
  eventSeq,
  head,
  id,
  instant,
  literals,
  object,
  ordinal,
  recordRef,
  requestCommitment,
  runRef,
  safeUInt,
  streamRef,
} from "./identity.js";
import {
  CallEstimateSchema,
  ModelErrorSchema,
  ModelRefSchema,
  StopReasonSchema,
  UsagePurposeSchema,
} from "./model.js";
import { EFFECT_CLASSES, GUARD_COUNTERS } from "../run/vocabulary.js";
import { TOOL_ERROR_CLASSES } from "../harness/vocabulary.js";
import {
  ResumeFactsSchema,
  WaitCountersSchema,
  WaitRecordSchema,
  leaseHolder,
  operationRef,
  takeoverReason,
} from "./run.js";
import { BudgetDimensionSchema, DriverStopSchema, effectiveExecutionEnvelope } from "./control.js";
import { ErasureScopeRefSchema } from "./custody.js";
import {
  ERASURE_COPY_CLASSES,
  ERASURE_DESTINATION_KINDS,
  ERASURE_LIMITS,
  ERASURE_METADATA_DUTIES,
  ERASURE_OUTCOMES,
  ERASURE_RESERVATION_CLASSES,
  RETENTION_CLASSES,
} from "../authority/vocabulary.js";

const label = () => Type.String({ minLength: 1, maxLength: 256, pattern: "^\\S+$" });

/** The non-content request parameters (T1 G4: `params`); a stop sequence is counted, never recorded. */
export const ModelCallParamsSchema = object(
  {
    maxTokens: Type.Optional(safeUInt()),
    temperature: Type.Optional(Type.Number({ minimum: 0, maximum: 2 })),
    topP: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
    stopSequences: Type.Optional(safeUInt()),
    reasoningLevel: Type.Optional(label()),
    stream: Type.Boolean(),
  },
  "heniochos/model/call-params@1",
);
/** The endpoint the call went to (`server.address`, `server.port`). */
export const ModelEndpointSchema = object(
  {
    host: Type.String({ minLength: 1, maxLength: 253, pattern: "^[A-Za-z0-9.:[\\]-]+$" }),
    port: Type.Integer({ minimum: 1, maximum: 65535 }),
  },
  "heniochos/model/endpoint@1",
);
/** Time to the first streamed chunk, in milliseconds; `unknown` when no chunk was timed, never zero. */
export const ModelCallTimingSchema = object(
  { firstChunkMs: Type.Union([safeUInt(), Type.Literal("unknown")]) },
  "heniochos/model/call-timing@1",
);
/** K3's `ObservabilitySpec.otelType` per tool (`gen_ai.tool.type`). */
export const ToolObservabilitySchema = object(
  { otelType: literals(["function", "extension", "datastore"] as const) },
  "heniochos/tools/observability@1",
);

/**
 * `ledger.run.created` (R2 §3.5 header, seq 1): the spec version the run was created under
 * (REQ-RUN-104) and the header links (T23, SD-058): a child's parent, a fork's source run and
 * exclusive source position (REQ-RUN-201: the fork holds the source's events before `before`), and
 * the run a rollover continues. Each linked run is in the same store scope. The run's task is captured
 * content, by reference in its `task` slot (T33; D-T23-5). A kernel run records the envelope it is
 * admitted under, every dimension a value or `not-enforced` (SD-128; T64; D-T23-5).
 */
export const RunCreatedBodySchema = object(
  {
    specVersion: Type.String({ pattern: "^heniochos/ledger@[1-9][0-9]*$", maxLength: 32 }),
    conversation: id("conversation"),
    principal: Type.Union([id("principal"), Type.Literal("unknown")]),
    participantClass: literals(["native", "hosted"] as const),
    correlate: Type.Optional(eventCorrelation()),
    parent: Type.Optional(object({ run: id("run") })),
    forkOf: Type.Optional(object({ run: id("run"), before: eventSeq() })),
    continues: Type.Optional(object({ run: id("run") })),
    task: Type.Optional(contentRef()),
    effectiveEnvelope: Type.Optional(effectiveExecutionEnvelope()),
  },
  "heniochos/ledger/run-created@1",
);
/** `ledger.run.started` (R2 §3.5 header, last): the run was admitted, under the writer fence it starts with. */
export const RunStartedBodySchema = object(
  { fence: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }) },
  "heniochos/ledger/run-started@1",
);
const fence = (minimum: number) => Type.Integer({ minimum, maximum: Number.MAX_SAFE_INTEGER });
/**
 * `ledger.run.resumed` (SD-061; R3 §5.3; REQ-RUN-331): a takeover, committed with the fence it raised
 * by compare-and-set, the fence it replaced, why it was allowed, the previous holder (absent only
 * when the run had no lease), the new holder, and the operator who forced it. A resume's takeover adds
 * its `ResumeFacts`: the snapshot, the code check with its result and the resume count (T41; SD-073;
 * R4 §3.3 step 2; REQ-RUN-402).
 */
export const RunResumedBodySchema = object(
  {
    fence: fence(2),
    previousFence: fence(1),
    reason: takeoverReason(),
    previous: Type.Optional(leaseHolder()),
    holder: leaseHolder(),
    operator: Type.Optional(id("principal")),
    resume: Type.Optional(
      Type.Object(ResumeFactsSchema.properties, { additionalProperties: false }),
    ),
  },
  "heniochos/ledger/run-resumed@1",
);
/**
 * `ledger.run.parked` (T41; SD-073; R4 §3.3 step 4; REQ-RUN-406): the crash-loop guard tripped. The
 * resumes since the last progress fact, the limit they reached, the last progress fact's position on
 * the run's own stream (absent when the run made none), and the last error's code if one was recorded.
 */
export const RunParkedBodySchema = object(
  {
    resumesWithoutProgress: ordinal(),
    maxResumesWithoutProgress: ordinal(),
    lastProgress: Type.Optional(object({ seq: eventSeq(), hash: digest() })),
    lastError: Type.Optional(
      Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 }),
    ),
  },
  "heniochos/ledger/run-parked@1",
);
/**
 * `ledger.run.suspended` (SD-074; T42; K1 §7.1; R5 §4.1–§4.4; REQ-RUN-601, -624): the C0 persisted
 * wait record. A driver at a durable boundary records the run's open waits, its accumulated counters
 * and the last instant its clock was confirmed, then releases the lease. A stop nobody recorded is
 * reconstructed by the next holder (`reconstructed`), with the counters carried unchanged and the
 * interval whose activity is unknown recorded as `uncertain`, never counted idle.
 */
export const RunSuspendedBodySchema = object(
  {
    waits: Type.Array(Type.Object(WaitRecordSchema.properties, { additionalProperties: false }), {
      maxItems: 16,
    }),
    counters: Type.Object(WaitCountersSchema.properties, { additionalProperties: false }),
    clock: object({
      confirmedAt: instant(),
      uncertain: Type.Optional(object({ from: instant(), to: instant() })),
    }),
    driverStop: Type.Optional(Type.Union(DriverStopSchema.anyOf)),
    reconstructed: Type.Optional(Type.Literal(true)),
  },
  "heniochos/ledger/run-suspended@1",
);
/**
 * The store-maintenance fence (D.3; X3 §5.1; REQ-ARCH-920): its generation, under which writers pause
 * for a migration. It names no writer fence or lease: the two fences never share a record (FND-O2-102).
 */
export const MaintenanceFenceTakenBodySchema = object(
  { generation: fence(1), purpose: literals(["migration"] as const), drainMs: safeUInt() },
  "heniochos/ledger/maintenance-fence-taken@1",
);
export const MaintenanceFenceReleasedBodySchema = object(
  {
    generation: fence(1),
    outcome: literals(["completed", "drain_timeout", "step_refused"] as const),
    steps: safeUInt(),
  },
  "heniochos/ledger/maintenance-fence-released@1",
);
/**
 * `ledger.migration.step_applied` (D.3; REQ-ARCH-814): a numbered, forward-only store schema step, the
 * minimum writer and reader versions it declares, and whether it ran under the maintenance fence
 * (`generation`) or was a change every admitted older writer tolerates.
 */
export const MigrationStepAppliedBodySchema = object(
  {
    version: fence(1),
    from: safeUInt(),
    minWriter: fence(1),
    minReader: fence(1),
    fenced: Type.Boolean(),
    generation: Type.Optional(fence(1)),
  },
  "heniochos/ledger/migration-step-applied@1",
);
const structural = () =>
  Type.Object(StructuralRefSchema.properties, { additionalProperties: false });
/** The adapter that rendered the call: its component kind, version and implementation digest (REQ-KRN-317), each bounded. */
const adapter = () =>
  object({
    kind: Type.Unsafe<`${string}#${string}`>(
      Type.String({ pattern: identifierPatterns.componentKind, maxLength: 256 }),
    ),
    version: Type.String({
      pattern: (semver() as unknown as { readonly pattern: string }).pattern,
      maxLength: 64,
    }),
    implDigest: digest(),
  });
/**
 * `model.call.requested`: the request by reference (its `request` content slot) and the mapping's
 * fields; the model reference, the endpoint's class, product and dialect, the adapter, the attempt
 * (the loop's counter), the pre-dispatch estimate and the strict mode requested and applied, and the
 * effect ceiling: the highest class of the provider-executed tools the request enables (REQ-ARCH-918,
 * REQ-RUN-318; X3 ADR-06), absent when it enables none. `credentialMode` is the mode of the credential
 * handle the call was dispatched with (S4 §3.8; ADR-168), absent when it carried none.
 */
export const ModelCallRequestedBodySchema = object(
  {
    call: ordinal(),
    attempt: ordinal(),
    purpose: Type.Union(UsagePurposeSchema.anyOf),
    model: Type.Object(ModelRefSchema.properties, { additionalProperties: false }),
    endpointClass: literals(ENDPOINT_CLASSES),
    product: Type.Optional(Type.String({ minLength: 1, maxLength: 64, pattern: "^\\S+$" })),
    dialect: literals(MODEL_DIALECTS),
    adapter: adapter(),
    params: Type.Object(ModelCallParamsSchema.properties, { additionalProperties: false }),
    endpoint: Type.Object(ModelEndpointSchema.properties, { additionalProperties: false }),
    estimate: Type.Object(CallEstimateSchema.properties, { additionalProperties: false }),
    strict: object({
      requested: Type.Boolean(),
      applied: Type.Union([Type.Boolean(), Type.Literal("unknown")]),
    }),
    request: contentRef(),
    effectCeiling: Type.Optional(literals(EFFECT_CLASSES)),
    credentialMode: Type.Optional(literals(["brokered", "direct"] as const)),
  },
  "heniochos/model/call-requested@1",
);
/**
 * `model.call.completed` (a pause included): the response by reference (its `response` content slot),
 * the normalized and the raw stop, the response model and routed upstream as reported, the usage and
 * cost records as structural artifacts, the reasoning-block and tool-call counts and the first-chunk timing.
 */
export const ModelCallCompletedBodySchema = object(
  {
    call: ordinal(),
    attempt: ordinal(),
    stop: Type.Union(StopReasonSchema.anyOf),
    rawStop: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
    responseModel: Type.Optional(label()),
    routedUpstream: Type.Optional(label()),
    usage: structural(),
    cost: structural(),
    reasoningBlocks: safeUInt(),
    toolCalls: safeUInt(),
    timing: Type.Object(ModelCallTimingSchema.properties, { additionalProperties: false }),
    response: contentRef(),
  },
  "heniochos/model/call-completed@1",
);
/**
 * `model.call.failed`: the classified error (its redacted body in the `body` content slot), the
 * partial usage and cost kept as structural artifacts, and a resumer's reconstruction of a call cut
 * off by a driver stop (T41), with `providerEffects: 'may_have_run'` when the request's effect
 * ceiling is above `observe` (REQ-RUN-403). An abort is this kind with class `aborted`; there is no abort kind.
 */
export const ModelCallFailedBodySchema = object(
  {
    call: ordinal(),
    attempt: ordinal(),
    error: Type.Object(ModelErrorSchema.properties, { additionalProperties: false }),
    usage: Type.Optional(structural()),
    cost: Type.Optional(structural()),
    reconstructed: Type.Optional(object({ reason: literals(["driver_stop"] as const) })),
    providerEffects: Type.Optional(Type.Literal("may_have_run")),
  },
  "heniochos/model/call-failed@1",
);
/** `model.call.delta` (family 16): one ephemeral text, reasoning or tool-input frame after its committed request; published on P-live only, never appended. */
export const ModelCallDeltaBodySchema = object(
  {
    call: ordinal(),
    after: eventSeq(),
    part: literals(["text", "reasoning", "tool_input"] as const),
    block: Type.Optional(safeUInt()),
    toolCall: Type.Optional(label()),
    delta: Type.String({ maxLength: 16_384 }),
  },
  "heniochos/model/call-delta@1",
);

// ---- `budget`'s accounting control-stream bodies (T36; SD-066; ADR-151; T3 §4.2–§4.5, X1r1's rows) ----
// Each record is one compare-and-set step of one account: it carries the operation and its request
// commitment, so a replayed operation resolves to its first receipt, and the revision it moved the
// account to. Every member is bounded: evidence lists hold at most four references, and an account
// step names its source range by its two heads, its record count and the digest of its references.

const revision = () => safeUInt();
const step = <P extends Record<string, TSchema>>(properties: P, $id?: string) =>
  object(
    {
      account: accountRef(),
      operation: operationRef(),
      request: requestCommitment(),
      before: revision(),
      revision: revision(),
      ...properties,
    },
    $id,
  );
const evidence = () => Type.Array(recordRef(), { minItems: 1, maxItems: 4 });
const reservation = () => id("reservation");

/** `budget.account.opened`: the finite account, its owner run, its allocation and its independently sized closure pools (REQ-OBS-306, REQ-OBS-325). */
export const BudgetAccountOpenedBodySchema = object(
  {
    account: accountRef(),
    operation: operationRef(),
    request: requestCommitment(),
    revision: Type.Literal(0),
    owner: runRef(),
    allocation: boundedVector(),
    closure: object({
      failure: boundedVector(),
      skip: boundedVector(),
      hold: boundedVector(),
      release: boundedVector(),
    }),
  },
  "heniochos/budget-account-opened@1",
);
/**
 * `budget.account.reconciled`: one compare-and-set of the account's revision and balances. A
 * reservation, an accounting step (its cursor, source range and balance transfer in one record,
 * REQ-OBS-308), a reconciliation of a held reservation (REQ-OBS-322) or a release.
 */
export const BudgetAccountReconciledBodySchema = Type.Union(
  [
    step({
      kind: Type.Literal("reserve"),
      reservation: reservation(),
      owner: runRef(),
      binding: digest(),
      pool: literals(["work", "failure", "skip", "hold", "release"] as const),
      amount: boundedVector(),
    }),
    step({
      kind: Type.Literal("account"),
      stream: streamRef(),
      from: head(),
      through: head(),
      records: safeUInt(),
      suffix: digest(),
      consumed: boundedVector(),
      overrun: boundedVector(),
    }),
    step({
      kind: Type.Literal("reconcile"),
      reservation: reservation(),
      consumed: boundedVector(),
      unused: boundedVector(),
      evidence: evidence(),
    }),
    step({
      kind: Type.Literal("release"),
      reservation: reservation(),
      released: boundedVector(),
      proof: evidence(),
    }),
  ],
  { $id: "heniochos/budget-account-reconciled@1" },
);
/** `budget.reservation.held`: an uncertain cost kept held until authoritative reconciliation (REQ-OBS-322). */
export const BudgetReservationHeldBodySchema = step(
  {
    reservation: reservation(),
    cause: literals(["abort", "crash", "lost-receipt", "erased-evidence", "inbox-expiry"] as const),
    held: boundedVector(),
    evidence: evidence(),
  },
  "heniochos/budget-reservation-held@1",
);

// ---- The ExecutionGuard's run-stream record (T43; SD-075; ADR-165; K1 §5.5 rules 2, 4, 7 and 8, §5.12) ----

const tokenBasis = () => literals(["reported", "measured", "derived", "estimated"] as const);
/** One charge: the call count, the three token counts and the cost, `unpriced` when nothing priced it, never zero. */
const charge = () =>
  object({
    model_calls: safeUInt(),
    input_tokens: safeUInt(),
    output_tokens: safeUInt(),
    total_tokens: safeUInt(),
    cost_usd: Type.Union([decimal(), Type.Literal("unpriced")]),
  });
/** The guard's counters after a record, so every counter is a fold over the run's ledger (K1 INV-10). */
const guardCounters = () =>
  object({
    steps: safeUInt(),
    tool_calls: safeUInt(),
    sandbox_ms: safeUInt(),
    spawns: safeUInt(),
    malformed: safeUInt(),
    toolErrors: safeUInt(),
    identical: Type.Array(
      object({
        tool: id("tool"),
        error: literals([...TOOL_ERROR_CLASSES, "denied", "timeout"] as const),
        count: safeUInt(),
      }),
      { maxItems: 32 },
    ),
  });
/**
 * `budget.usage.consumed`: one model response, or one child's spend, charged by the `ExecutionGuard` on
 * the run's stream (REQ-KRN-124, REQ-POS-1003 under SR-11's vocabularies, REQ-OBS-303). It carries the
 * attempt and its reservation, the purpose, the usage observation's channel and accumulation, each
 * charged amount with its basis (a token count the response did not report is charged at its reserved
 * bound, `estimated`, never zero; cost is `unpriced`, never zero, when no tariff or no reported count
 * priced it), the last
 * cumulative totals a cumulative report is differenced against, and the guard's counters after the
 * charge, so every counter is a fold over the run's ledger (K1 INV-10).
 */
export const BudgetUsageConsumedBodySchema = object(
  {
    attempt: id("attempt"),
    reservation: Type.Optional(reservation()),
    child: Type.Optional(runRef()),
    purpose: Type.Union(UsagePurposeSchema.anyOf),
    channel: literals([
      "provider",
      "gateway",
      "egress",
      "participant",
      "estimator",
      "local_meter",
    ] as const),
    accumulation: literals(["final", "cumulative", "incremental"] as const),
    observation: Type.Optional(recordRef()),
    charged: charge(),
    basis: object({
      input_tokens: tokenBasis(),
      output_tokens: tokenBasis(),
      cost_usd: literals(["priced", "unpriced"] as const),
    }),
    cumulative: Type.Optional(
      object({ scope: id("usage-scope"), input_tokens: safeUInt(), output_tokens: safeUInt() }),
    ),
    counters: guardCounters(),
  },
  "heniochos/budget-usage-consumed@1",
);

export const bodySources = {
  ModelCallParams: ModelCallParamsSchema,
  ModelEndpoint: ModelEndpointSchema,
  ModelCallTiming: ModelCallTimingSchema,
  ToolObservability: ToolObservabilitySchema,
  RunCreatedBody: RunCreatedBodySchema,
  RunStartedBody: RunStartedBodySchema,
  RunResumedBody: RunResumedBodySchema,
  RunParkedBody: RunParkedBodySchema,
  RunSuspendedBody: RunSuspendedBodySchema,
  MaintenanceFenceTakenBody: MaintenanceFenceTakenBodySchema,
  MaintenanceFenceReleasedBody: MaintenanceFenceReleasedBodySchema,
  MigrationStepAppliedBody: MigrationStepAppliedBodySchema,
  ModelCallRequestedBody: ModelCallRequestedBodySchema,
  ModelCallCompletedBody: ModelCallCompletedBodySchema,
  ModelCallFailedBody: ModelCallFailedBodySchema,
  ModelCallDeltaBody: ModelCallDeltaBodySchema,
  BudgetAccountOpenedBody: BudgetAccountOpenedBodySchema,
  BudgetAccountReconciledBody: BudgetAccountReconciledBodySchema,
  BudgetReservationHeldBody: BudgetReservationHeldBodySchema,
  BudgetUsageConsumedBody: BudgetUsageConsumedBodySchema,
} as const;

/**
 * `ledger.erasure.applied` (SD-123; T50; ADR-189; R2 §7.4; S4 §5.3 step 5 and §5.8; X1r1 event-body-contracts
 * `ledger-erasure-applied`; REQ-PLAT-530, REQ-SEC-432): one scope epoch's crypto-erasure, on the store's
 * control stream. R2's scope, reason (a snake_case code, as L6's `ReasonCode`), by and counts; S4's extension (`state`, `escrowPending`, the KEK
 * epoch); and REQ-PLAT-530's distinctions: the custody `completion` (a blocked destruction is never
 * applied, so it has no such record), the destruction receipt's digest, the ratchet's epochs and live
 * keys, and the residuals that withhold `complete`.
 */
export const ErasureAppliedBodySchema = object(
  {
    scope: Type.Object(ErasureScopeRefSchema.properties, { additionalProperties: false }),
    epoch: safeUInt(),
    reason: Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 }),
    by: id("principal"),
    counts: object({ keys: safeUInt() }),
    state: literals(["applied", "complete"] as const),
    escrowPending: Type.Boolean(),
    kekEpoch: safeUInt(),
    completion: literals(["applied", "escrow-pending", "boundary-qualified", "complete"] as const),
    receipt: digest(),
    ratchet: Type.Optional(object({ from: safeUInt(), to: safeUInt(), liveKeys: safeUInt() })),
    residuals: Type.Array(
      literals([
        "ratchet-pending",
        "ledger-backup-unverified",
        "ledger-backup-violated",
        "platform-exclusion-unobserved",
        "wal-not-truncated",
      ] as const),
      { maxItems: 5, uniqueItems: true },
    ),
  },
  "heniochos/ledger/erasure-applied@1",
);
/** Registered after every other source, so no earlier type's printed form changes. */
export const erasureBodySources = { ErasureAppliedBody: ErasureAppliedBodySchema } as const;

/**
 * `model.call.requested`, revision 2 (T66; SD-133; K2 §3.6, REQ-KRN-504): revision 1's members and the
 * request's assembly by structural reference, the stored assembly holding the `AssemblyRecord` and
 * every segment, so the record rides on the call and the request body stays its request-body chunks.
 * Usage and cost ride on `model.call.completed` the same way. Registered after every other source.
 */
export const ModelCallRequestedBodyV2Schema = object(
  { ...ModelCallRequestedBodySchema.properties, assembly: structural() },
  "heniochos/model/call-requested@2",
);
export const assemblyBodySources = {
  ModelCallRequestedBodyV2: ModelCallRequestedBodyV2Schema,
} as const;

const governanceScope = () =>
  Type.Object(ErasureScopeRefSchema.properties, { additionalProperties: false });
const governanceCode = () =>
  Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$", maxLength: 64 });
/**
 * `ledger.redaction.applied` (SD-071; T71; R2 §7.1 item 2; X1r1 event-body-contracts
 * `ledger-redaction-applied`; REQ-RUN-225): a post-capture redaction on the system stream. The target
 * event and the redacted ref, the replacement ref in the same scope (the redacted bytes), the rule and
 * the principal. The target's ciphertext is deleted in the same commit; the run is untouched.
 */
export const RedactionAppliedBodySchema = object(
  {
    target: eventRef(),
    ref: contentRef(),
    replacement: Type.Optional(contentRef()),
    rule: Type.String({ pattern: "^[a-z][a-z0-9./_@-]{0,127}$" }),
    by: id("principal"),
  },
  "heniochos/ledger/redaction-applied@1",
);
/**
 * `data.erase.frozen` (SD-071; T71; spec §2.6 step 1; X1 §7's `ScopeFreeze`; REQ-ARCH-929): the
 * irreversible freeze of one scope epoch and the scopes copied from it, recorded first, before any run
 * is cancelled or key destroyed. `holders` is the inventory of the scope's open runs and their writers
 * (at most 128, a C0 cap), `copies` the scopes the provenance index reaches (at most 16), and
 * `operation` the erase operation that froze it, when T83's coordinator runs one.
 */
export const EraseFrozenBodySchema = object(
  {
    scope: governanceScope(),
    epoch: safeUInt(),
    copies: Type.Array(governanceScope(), { maxItems: 16 }),
    holders: Type.Array(object({ holder: id("key-holder"), run: id("run") }), { maxItems: 128 }),
    cancelRuns: Type.Boolean(),
    reason: governanceCode(),
    by: id("principal"),
    operation: Type.Optional(id("operation")),
  },
  "heniochos/ledger/erase-frozen@1",
);
/**
 * `data.copy.published` (SD-071; T71; the C0 provenance index of gap MAP-RUN G-3; R2 §4.4 and §7.4;
 * REQ-RUN-222, -227): one copy or export, on the system stream. Its source scopes, its destination
 * (another erasure scope of this store, or an external destination with the export profile's and the
 * loss report's digests), each in-store copy's source and target refs (at most 16, so the copied
 * blobs commit with the record), the item count, the principal and the purpose. Both bounds are C0
 * caps that keep the body inside one 65,536-byte store record.
 */
export const CopyPublishedBodySchema = object(
  {
    sources: Type.Array(governanceScope(), { maxItems: 16 }),
    destination: Type.Union([
      object({ kind: Type.Literal("scope"), scope: governanceScope() }),
      object({
        kind: Type.Literal("external"),
        id: id("destination"),
        profile: digest(),
        lossReport: digest(),
      }),
    ]),
    copies: Type.Array(object({ from: contentRef(), to: contentRef() }), { maxItems: 16 }),
    items: safeUInt(),
    by: id("principal"),
    purpose: governanceCode(),
  },
  "heniochos/ledger/copy-published@1",
);
/** Registered after every other source, so no earlier type's printed form changes. */
export const governanceBodySources = {
  RedactionAppliedBody: RedactionAppliedBodySchema,
  EraseFrozenBody: EraseFrozenBodySchema,
  CopyPublishedBody: CopyPublishedBodySchema,
} as const;

// ---- The guard's warning, trip and release records (T77a; Amendment 2, REQ-KRN-134 to -136; K1:870, :883, :911, :923, :1025, :1090) ----

const amount = () => Type.Union([safeUInt(), decimal()]);
const TRIP_REASONS = ["malformed_output_limit", "tool_error_limit", "no_progress"] as const;
/**
 * `budget.limit.warned`: a charge brought one dimension's remainder, the ceiling less what is consumed
 * with no reservation in flight counted, to (1 − `fraction`) × the ceiling or below (REQ-KRN-134). It
 * names the dimension, its ceiling, the consumed and remaining figures in the dimension's unit (USD as
 * an exact decimal), the fraction as an exact decimal, and the guard's counters after the charge.
 */
export const BudgetLimitWarnedBodySchema = object(
  {
    dimension: Type.Union(BudgetDimensionSchema.anyOf),
    ceiling: amount(),
    consumed: amount(),
    remaining: amount(),
    fraction: decimal(),
    counters: guardCounters(),
  },
  "heniochos/budget-limit-warned@1",
);
/**
 * `budget.guard.tripped`: a loop-shape guard reached its threshold (REQ-KRN-135; X1r1's guard, counter,
 * reason, admission and policy). The counter is the guard's count, or for `noProgressMs` the
 * milliseconds since the last progress; the admission is the stop the guard returned, ending the run
 * `failed` with the guard's reason and cause `subject`; the policy is the envelope's profile.
 */
export const BudgetGuardTrippedBodySchema = object(
  {
    guard: literals([...GUARD_COUNTERS, "noProgressMs"] as const),
    counter: safeUInt(),
    reason: literals(TRIP_REASONS),
    admission: object({
      verdict: Type.Literal("stop"),
      outcome: object({
        kind: Type.Literal("failed"),
        reason: literals(TRIP_REASONS),
        cause: Type.Literal("subject"),
        guard: Type.Optional(literals(GUARD_COUNTERS)),
      }),
    }),
    policy: label(),
    counters: guardCounters(),
  },
  "heniochos/budget-guard-tripped@1",
);
/**
 * `budget.reservation.released`: on resume, a reservation whose call has no recorded consumption is
 * charged its reserved estimate, basis `estimated`, never assumed free (REQ-KRN-136; K1 §5.15). It names
 * the reservation, the attempt its id carries, the charge with its basis, the closed reason, and the
 * guard's counters after the charge.
 */
export const BudgetReservationReleasedBodySchema = object(
  {
    reservation: reservation(),
    attempt: id("attempt"),
    charged: charge(),
    basis: object({
      input_tokens: Type.Literal("estimated"),
      output_tokens: Type.Literal("estimated"),
      cost_usd: literals(["priced", "unpriced"] as const),
    }),
    reason: literals(["no_recorded_consumption"] as const),
    counters: guardCounters(),
  },
  "heniochos/budget-reservation-released@1",
);
/** Registered after every other source, so no earlier type's printed form changes. */
export const guardBodySources = {
  BudgetLimitWarnedBody: BudgetLimitWarnedBodySchema,
  BudgetGuardTrippedBody: BudgetGuardTrippedBodySchema,
  BudgetReservationReleasedBody: BudgetReservationReleasedBodySchema,
} as const;

// ---- The erase coordinator's records (T83; SD-124; L6:469, §6.3, §6.5; REQ-PLAT-527 to -529, -531, -533) ----

const governanceOperation = () => id("operation");
const erasureTarget = () =>
  object({ kind: literals(ERASURE_DESTINATION_KINDS), id: id("destination") });
/**
 * `data.copy.reserved`: a copy, derivation or export reserved against its sources' erasure generation
 * before anything is visible. Its class, the source scopes and their epoch, and the destination: another
 * erasure scope of this store, whose content an erasure of a source destroys with it (the collateral
 * scope), or an external destination. A reservation committed before a freeze joins that erasure's copy
 * inventory, and none publishes after it.
 */
export const CopyReservedBodySchema = object(
  {
    reservation: id("copy"),
    class: literals(ERASURE_RESERVATION_CLASSES),
    sources: Type.Array(governanceScope(), { minItems: 1, maxItems: ERASURE_LIMITS.scopes }),
    epoch: safeUInt(),
    destination: Type.Union([
      object({ kind: Type.Literal("scope"), scope: governanceScope() }),
      object({ kind: Type.Literal("external"), id: id("destination") }),
    ]),
    by: id("principal"),
    purpose: governanceCode(),
  },
  "heniochos/ledger/copy-reserved@1",
);
/**
 * `data.erase.requested`: the persisted, authorized erase operation. Its id, the digest of the request
 * that binds it (a repeat with another payload is refused), the source scope epoch, the copy inventory's
 * digest and size at plan time, the collateral scopes the plan destroys beyond the source (at most 16),
 * the reason code and the principal.
 */
export const EraseRequestedBodySchema = object(
  {
    operation: governanceOperation(),
    request: digest(),
    scope: governanceScope(),
    epoch: safeUInt(),
    inventory: digest(),
    copies: safeUInt(),
    collateral: Type.Array(governanceScope(), { maxItems: ERASURE_LIMITS.scopes }),
    reason: governanceCode(),
    by: id("principal"),
  },
  "heniochos/ledger/erase-requested@1",
);
/**
 * `data.erase.blocked`: the operation cannot advance past a phase. The phase, a fixed reason code, and
 * the holders whose writer or compute stop is unobserved (at most 128), by run and key holder.
 */
export const EraseBlockedBodySchema = object(
  {
    operation: governanceOperation(),
    phase: literals(["quiescing", "destroying"] as const),
    reason: governanceCode(),
    holders: Type.Array(object({ run: id("run"), holder: Type.Optional(id("key-holder")) }), {
      maxItems: ERASURE_LIMITS.holders,
    }),
  },
  "heniochos/ledger/erase-blocked@1",
);
/** `data.erase.key_destroyed`: one scope epoch's keys destroyed for the operation, naming the `ledger.erasure.applied` record custody's receipt was recorded in. */
export const EraseKeyDestroyedBodySchema = object(
  {
    operation: governanceOperation(),
    scope: governanceScope(),
    epoch: safeUInt(),
    erasure: recordRef(),
    deleted: safeUInt(),
  },
  "heniochos/ledger/erase-key-destroyed@1",
);
/** `data.erase.copy_result`: one destination's outcome, in one of L6 §6.5's states, with the copy class it holds, its evidence (at most 8 records) and the attempt. */
export const EraseCopyResultBodySchema = object(
  {
    operation: governanceOperation(),
    class: Type.Optional(literals(ERASURE_COPY_CLASSES)),
    target: erasureTarget(),
    outcome: literals(ERASURE_OUTCOMES),
    evidence: Type.Array(recordRef(), { maxItems: ERASURE_LIMITS.evidence }),
    attempt: ordinal(),
  },
  "heniochos/ledger/erase-copy-result@1",
);
/**
 * `data.erase.completed`: the report. `complete` only when every destination is `verified_deleted`, no
 * escrow is pending and no ciphertext residual is named; otherwise `residual`. Each destination's
 * outcome (at most 64), the observed compute stops, the metadata duties still kept after content
 * deletion (at most 16), and an engineering-only assurance with the legal disposition unresolved.
 */
export const EraseCompletedBodySchema = object(
  {
    operation: governanceOperation(),
    state: literals(["complete", "residual"] as const),
    keys: Type.Literal("destroyed"),
    ciphertext: literals(["deleted", "residual"] as const),
    escrow: literals(["none", "pending"] as const),
    compute: safeUInt(),
    outcomes: Type.Array(object({ target: erasureTarget(), outcome: literals(ERASURE_OUTCOMES) }), {
      maxItems: ERASURE_LIMITS.outcomes,
    }),
    metadata: Type.Array(
      object({ duty: literals(ERASURE_METADATA_DUTIES), record: Type.Optional(recordRef()) }),
      { maxItems: ERASURE_LIMITS.duties },
    ),
    assurance: Type.Literal("engineering-only"),
    legal: Type.Literal("unresolved"),
  },
  "heniochos/ledger/erase-completed@1",
);
/** Registered after every other source, so no earlier type's printed form changes. */
export const eraseBodySources = {
  CopyReservedBody: CopyReservedBodySchema,
  EraseRequestedBody: EraseRequestedBodySchema,
  EraseBlockedBody: EraseBlockedBodySchema,
  EraseKeyDestroyedBody: EraseKeyDestroyedBodySchema,
  EraseCopyResultBody: EraseCopyResultBodySchema,
  EraseCompletedBody: EraseCompletedBodySchema,
} as const;

// ---- Retention governance and the recovery hold (T84; SD-125; L6 §6.2, §4.4; REQ-PLAT-514, -524, -525) ----

/**
 * `data.policy.changed`: one authorized, versioned change to the store's governance policy, decided
 * against the version it names (`previous`) and producing `version`. A `retention` change sets one
 * class's finite expiry in days (at most ten years) for a stated purpose; a `restriction` holds one
 * erasure scope for a reason until a finite review instant, reviewed apart from overrides; a
 * `recovery_hold` records a restore's terms (the StoreIds it came from, the fresh installation and
 * credential generations, the source fence, the deletion journal it carried in, and the recovered runs
 * still open); a `recovery_release` is the operator's recorded release of that hold.
 */
export const PolicyChangedBodySchema = object(
  {
    version: digest(),
    previous: digest(),
    change: Type.Union([
      object({
        kind: Type.Literal("retention"),
        class: literals(RETENTION_CLASSES),
        days: Type.Integer({ minimum: 1, maximum: 3650 }),
        purpose: governanceCode(),
      }),
      object({
        kind: Type.Literal("restriction"),
        scope: governanceScope(),
        reason: governanceCode(),
        reviewAt: instant(),
      }),
      object({
        kind: Type.Literal("recovery_hold"),
        restoredFrom: Type.Array(id("store"), { minItems: 1, maxItems: ERASURE_LIMITS.scopes }),
        installation: id("installation"),
        credentials: ordinal(),
        source: Type.Union([
          object({ state: Type.Literal("fenced"), evidence: digest() }),
          object({ state: Type.Literal("unproven") }),
        ]),
        journal: Type.Union([
          object({
            state: Type.Literal("checked"),
            head: digest(),
            erased: Type.Array(object({ scope: governanceScope(), epoch: safeUInt() }), {
              maxItems: ERASURE_LIMITS.scopes,
            }),
            redacted: Type.Array(contentDigest(), { maxItems: ERASURE_LIMITS.outcomes }),
          }),
          object({ state: Type.Literal("unavailable") }),
        ]),
        open: safeUInt(),
      }),
      object({
        kind: Type.Literal("recovery_release"),
        hold: recordRef(),
        reason: governanceCode(),
      }),
    ]),
    by: id("principal"),
  },
  "heniochos/ledger/policy-changed@1",
);
/** Registered after every other source, so no earlier type's printed form changes. */
export const policyBodySources = {
  PolicyChangedBody: PolicyChangedBodySchema,
} as const;

/**
 * `ledger.run.created`, revision 2 (D-T77-4; T94n.7, ADR-357): revision 1's members, with the run
 * submission that launched the run: the engine call's operation and its keyed request commitment,
 * never the request's bytes. `ledger` writes it only for a run the engine's `runs/start` launched, and
 * its receipt journal rebuilds that start's receipt from it; revision 1 otherwise. Registered after
 * T94n.4b's request decision sources, so no earlier type's printed form changes.
 */
export const RunCreatedBodyV2Schema = object(
  {
    ...RunCreatedBodySchema.properties,
    submission: object({ operation: operationRef(), request: requestCommitment() }),
  },
  "heniochos/ledger/run-created@2",
);
export const runCreatedRevisionSources = {
  RunCreatedBodyV2: RunCreatedBodyV2Schema,
} as const;
