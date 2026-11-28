/**
 * The Run-plane seam shapes and the effect lifecycle (SD-031, SD-032; ADR-050, ADR-051), C0 slice:
 * the one TypeBox source of every record the seams carry. Request acceptance (`OperationReceipt`),
 * effect performance (`EffectSettlement`) and observed stop (`StopEvidence`) are three records, and
 * none has a member that states another (spec §2.5 invariant 1; REQ-ARCH-800). Off the export map:
 * the public types are derived by the schema pipeline (ADR-023).
 */
import { type TSchema, Type } from "typebox";
import { identifierPatterns } from "../identifiers.js";
import { RUN_OUTCOMES } from "../outcomes.js";
import {
  APPEND_REFUSAL_REASONS,
  CLOSURE_REFUSAL_CODES,
  DELIVERY_MODES,
  DOUBT_ACTIONS,
  EFFECT_BOUNDARIES,
  EFFECT_CLASSES,
  EFFECT_STATES,
  IDEMPOTENCY_MODES,
  MEDIATION_ORIGINS,
  STOP_MECHANISMS,
  STORE_CAPABILITY_NAMES,
  TAKEOVER_REASONS,
  UNKNOWN_POLICIES,
  C0_TRIGGER_SOURCES,
  HITL_CLOCKS,
  LONG_HITL_REFUSAL,
  WAIT_TIERS,
} from "../run/vocabulary.js";
import { ReservedAttributesSchema, eventCorrelation, ordinals } from "./envelope.js";
import { planBinding } from "./compose.js";
import { effectiveExecutionEnvelope, refusedOutcome } from "./control.js";
import {
  contentDigest,
  contentRef,
  digest,
  eventSeq,
  head,
  id,
  immutableRef,
  instant,
  literals,
  object,
  ordinal,
  recordRef,
  requestCommitment,
  runRef,
  safeUInt,
  schemaRef,
  scope,
  streamRef,
} from "./identity.js";
import { accountRef, boundedVector } from "./accounting.js";
import { reason } from "./outcomes.js";

const text = () => Type.String({ minLength: 1, maxLength: 256 });
const union = <const T extends TSchema[]>(members: [...T], $id: string) =>
  Type.Union(members, { $id });

// ---- The effect lifecycle (SD-032; X1 §5, R3 §4, K3 §3.4) ----

export const EffectClassSchema = union(literals(EFFECT_CLASSES).anyOf, "heniochos/effect-class@1");
export const IdempotencyModeSchema = union(
  literals(IDEMPOTENCY_MODES).anyOf,
  "heniochos/idempotency-mode@1",
);
export const EffectStateSchema = union(literals(EFFECT_STATES).anyOf, "heniochos/effect-state@1");

/**
 * K3's `EffectSpec` with R3's additions: a probe, compensation from a pre-image, the result, the key
 * or a snapshot, and `absenceSafe` (compensating a never-applied effect is a no-op; never an absence
 * proof). The per-call classifier is a function on the tool definition, not a recorded shape.
 */
export const EffectSpecSchema = object(
  {
    class: literals(EFFECT_CLASSES),
    idempotency: literals(IDEMPOTENCY_MODES),
    boundary: literals(EFFECT_BOUNDARIES),
    compensation: Type.Optional(
      object({
        tool: id("tool"),
        from: literals(["preimage", "result", "key", "snapshot"] as const),
        absenceSafe: Type.Boolean(),
      }),
    ),
    probe: Type.Optional(
      object({
        tool: id("tool"),
        by: literals(["key", "handle", "args"] as const),
        consistency: literals(["read-your-writes", "eventual"] as const),
      }),
    ),
  },
  "heniochos/effect-spec@1",
);

/**
 * R3 §3.4's `RecoveryPlan` (REQ-RUN-304; SD-067; ADR-127): delivery, doubt action, unknown policy and
 * attempt cap, derived at intent time from the class, idempotency mode, probe, compensation and
 * boundary, recorded with the intent, and never recomputed on resume. `fallback` is present exactly
 * when `onDoubt` is `probe`: what follows an indeterminate probe.
 */
const recoveryPlan = ($id?: string) =>
  object(
    {
      delivery: literals(DELIVERY_MODES),
      onDoubt: literals(DOUBT_ACTIONS),
      fallback: Type.Optional(literals(["compensate", "surface"] as const)),
      onUnknown: literals(UNKNOWN_POLICIES),
      maxAttempts: Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    },
    $id,
  );
export const RecoveryPlanSchema = recoveryPlan("heniochos/recovery-plan@1");
/**
 * The delivery terms an intent records (REQ-RUN-310, -311, -304, -320; SD-067; ADR-127): the class
 * under its vocabulary id, so each run records the class set it ran under; the idempotency mode and
 * boundary; the key bound to the intent's argument digest; and the recovery plan.
 * `effects.effect.intended`'s body (T37) carries it.
 */
export const EffectDeliverySchema = object(
  {
    classVocabulary: Type.Literal("heniochos/effect-class@1"),
    class: literals(EFFECT_CLASSES),
    idempotency: literals(IDEMPOTENCY_MODES),
    boundary: literals(EFFECT_BOUNDARIES),
    key: digest(),
    argsDigest: contentDigest(),
    recovery: recoveryPlan(),
  },
  "heniochos/effect-delivery@1",
);

export const effectRef = ($id?: string) => object({ run: runRef(), ordinal: ordinal() }, $id);
export const EffectRefSchema = effectRef("heniochos/effect-ref@1");
const attemptRef = ($id?: string) => object({ effect: effectRef(), attempt: ordinal() }, $id);
export const AttemptRefSchema = attemptRef("heniochos/attempt-ref@1");

/**
 * Observed stop of one holder generation. Proof is required; key holders whose keys were released
 * need their release proof; a confirmed stop leaves no residual holder (missing descendants or key
 * holders make it held), and may coexist with external effects that stay unknown.
 */
export const stopEvidence = (o: { $id?: string; confirmed?: boolean } = {}) =>
  Type.Object(
    {
      subject: object({ placement: id("placement"), holder: id("holder"), generation: safeUInt() }),
      mechanism: literals(STOP_MECHANISMS),
      observedAt: instant(),
      proof: Type.Array(recordRef(), { minItems: 1 }),
      coveredDescendants: Type.Array(id("holder")),
      keyHolders: Type.Array(id("key-holder")),
      keyReleaseProof: Type.Array(recordRef()),
      residual: Type.Array(
        object({ holder: id("holder"), reason: reason() }),
        o.confirmed ? { maxItems: 0 } : {},
      ),
      // An already-dispatched effect stays unknown unless its own settle record proves it settled.
      externalEffects: Type.Array(
        Type.Union([
          object({
            effect: effectRef(),
            state: Type.Literal("settled"),
            proof: Type.Array(recordRef(), { minItems: 1 }),
          }),
          object({
            effect: effectRef(),
            state: Type.Literal("unknown"),
            proof: Type.Array(recordRef()),
          }),
        ]),
      ),
    },
    {
      additionalProperties: false,
      // No key holder was released, or the release has its proof: a failure names `keyReleaseProof`.
      anyOf: [
        { properties: { keyHolders: { maxItems: 0 } } },
        { properties: { keyReleaseProof: { minItems: 1 } } },
      ],
      ...(o.$id ? { $id: o.$id } : {}),
    },
  );
export const StopEvidenceSchema = stopEvidence({ $id: "heniochos/stop-evidence@1" });
export const StopResultSchema = union(
  [
    object({ kind: Type.Literal("confirmed"), evidence: stopEvidence({ confirmed: true }) }),
    object({
      kind: Type.Literal("held"),
      evidence: stopEvidence(),
      reasons: Type.Array(reason(), { minItems: 1 }),
    }),
    object({ kind: Type.Literal("unsupported"), reason: reason() }),
  ],
  "heniochos/stop-result@1",
);

/** Effect performance: the settle record of a dispatched attempt, or of an effect never dispatched (no attempt). */
export const EffectSettlementSchema = union(
  [
    object({
      effect: effectRef(),
      attempt: attemptRef(),
      state: literals(["settled", "settled_unknown"] as const),
      settled: recordRef(),
    }),
    object({
      effect: effectRef(),
      state: literals(["settled_denied", "abandoned"] as const),
      settled: recordRef(),
    }),
  ],
  "heniochos/effect-settlement@1",
);

/** The holder generation a compute fence stops, and what it stops it on, before an attempt deadline. */
export const HolderGenerationSchema = object(
  { holder: id("holder"), generation: safeUInt() },
  "heniochos/holder-generation@1",
);
export const FenceTargetSchema = object(
  { run: runRef(), placements: Type.Array(id("placement"), { minItems: 1 }), deadline: instant() },
  "heniochos/fence-target@1",
);

// ---- Operations and receipts (X1 §3; REQ-ARCH-202) ----

export const operationRef = ($id?: string) =>
  object({ scope: scope(), principal: id("principal"), id: id("operation") }, $id);
export const OperationRefSchema = operationRef("heniochos/operation-ref@1");
const requestBinding = ($id?: string) =>
  object(
    {
      method: text(),
      schema: schemaRef(),
      target: streamRef(),
      requestDigest: requestCommitment(),
      previewDigest: Type.Optional(digest()),
      expectedHead: Type.Optional(head()),
    },
    $id,
  );
export const RequestBindingSchema = requestBinding("heniochos/request-binding@1");
/** Request acceptance (X1's `AcceptedReceipt`): durable before acknowledgement; says nothing of performance or stop. */
const operationReceipt = ($id?: string) =>
  object(
    {
      operation: operationRef(),
      binding: requestBinding(),
      accepted: recordRef(),
      targets: Type.Array(recordRef()),
      result: Type.Unknown(),
      replayed: Type.Boolean(),
    },
    $id,
  );
export const OperationReceiptSchema = operationReceipt("heniochos/operation-receipt@1");

const accepted = () => object({ kind: Type.Literal("accepted"), receipt: operationReceipt() });
const refused = () =>
  object({
    kind: Type.Literal("refused"),
    operation: operationRef(),
    requestDigest: requestCommitment(),
    reason: reason(),
    definitive: Type.Literal(true),
    fence: recordRef(),
  });
const uncertain = () =>
  object({
    kind: Type.Literal("unknown"),
    operation: operationRef(),
    requestDigest: requestCommitment(),
    reason: reason(),
  });
export const ControlOutcomeSchema = union(
  [accepted(), refused(), uncertain()],
  "heniochos/control-outcome@1",
);
/** A lookup: the recorded outcome, or hidden by current authorization, or absent (never definitive), or past its receipt horizon. */
export const OperationLookupSchema = union(
  [
    accepted(),
    refused(),
    uncertain(),
    object({ kind: Type.Literal("not-visible") }),
    object({ kind: Type.Literal("not-found"), definitive: Type.Literal(false) }),
    object({
      kind: Type.Literal("receipt-expired"),
      operation: operationRef(),
      tombstone: recordRef(),
      mayHaveExecuted: Type.Literal(true),
    }),
  ],
  "heniochos/operation-lookup@1",
);

// ---- Stores and append (SD-031; X1 §13.1, X3 §5.1, R2 §3.3, R3 §5.8) ----

const journalLimits = ($id?: string) =>
  object(
    {
      maxEventsPerGroup: safeUInt(),
      maxMetadataBytesPerGroup: safeUInt(),
      maxEncryptedContentBytesPerGroup: safeUInt(),
      maxRecordBytes: safeUInt(),
    },
    $id,
  );
export const JournalLimitsSchema = journalLimits("heniochos/journal-limits@1");
const capabilities = ($id?: string) =>
  object(
    {
      atomicFencedAppend: Type.Literal(true),
      multiStreamAtomicCommit: Type.Boolean(),
      conditionalControlAppend: Type.Boolean(),
      durableOperationDedupe: Type.Boolean(),
      uniqueEffectSlot: Type.Boolean(),
      atomicCursorPosting: Type.Boolean(),
      // Whether the store's settings, read back now, meet its durable profile (REQ-PLAT-303; T24).
      durableCommit: Type.Boolean(),
      // `memory`: the reference store keeps records for its process's lifetime only (T23; ADR-111).
      // `sqlite-wal-normal`: a deployment's `process` durability, `synchronous=NORMAL` (REQ-RUN-205; T24).
      durability: object({
        mode: literals([
          "memory",
          "sqlite-wal-full",
          "sqlite-wal-full-fullfsync",
          "sqlite-wal-normal",
          "pg-synchronous-commit",
        ] as const),
        evidence: immutableRef(),
      }),
      limits: journalLimits(),
      migration: object({
        mode: literals(["maintenance-fence-drain", "expand-only"] as const),
        minWriter: schemaRef(),
        minReader: schemaRef(),
      }),
      content: Type.Union([
        object({ inline: Type.Literal(true) }),
        object({
          inline: Type.Literal(false),
          objectThresholdBytes: safeUInt(),
          uploadBeforeCommit: Type.Literal(true),
        }),
      ]),
    },
    $id,
  );
export const StoreCapabilitiesSchema = capabilities("heniochos/store-capabilities@1");
export const StoreDescriptorSchema = object(
  {
    store: id("store"),
    epoch: safeUInt(),
    createdAt: instant(),
    restoredFrom: Type.Optional(object({ store: id("store"), epoch: safeUInt(), head: head() })),
    recoveryHold: Type.Boolean(),
    profile: immutableRef(),
    capabilities: capabilities(),
  },
  "heniochos/store-descriptor@1",
);
const capabilityNames = () =>
  Type.Array(literals(STORE_CAPABILITY_NAMES), { minItems: 1, uniqueItems: true });
export const FeatureRequirementSchema = object(
  { feature: text(), needs: capabilityNames(), closure: Type.Optional(immutableRef()) },
  "heniochos/feature-requirement@1",
);
/** A store lacking a required capability refuses the feature, naming what is missing, never weakening it. */
export const StoreAdmissionSchema = union(
  [
    object({ kind: Type.Literal("admitted"), profile: immutableRef() }),
    object({
      kind: Type.Literal("refused"),
      code: Type.Literal("store_capability_missing"),
      reason: Type.String(),
      missing: capabilityNames(),
    }),
  ],
  "heniochos/store-admission@1",
);

/**
 * A producer's draft: the store assigns stream, position, chain, commit and time at append; an omitted
 * attribute is stored as `unknown`. `scope` holds the run-local ordinals the producer assigns from the
 * folded state (R2 §3.5); the run's conversation, the producer and the correlation keys come from the
 * writer, never from the draft.
 */
const attrs = ReservedAttributesSchema.properties;
export const EventDraftSchema = object(
  {
    schema: schemaRef(),
    kind: Type.String({ pattern: identifierPatterns.eventKind }),
    scope: Type.Optional(object(ordinals())),
    causes: Type.Optional(Type.Array(recordRef())),
    attrs: Type.Optional(
      object({
        resource: Type.Optional(attrs.resource),
        provenance: Type.Optional(attrs.provenance),
        profile: Type.Optional(attrs.profile),
      }),
    ),
    payload: Type.Unknown(),
  },
  "heniochos/event-draft@1",
);
/** One commit group's positions and the committed head after it (R2 §3.3). */
export const AppendReceiptSchema = object(
  {
    commit: id("commit"),
    first: eventSeq(),
    last: eventSeq(),
    head: object({ kind: Type.Literal("committed"), seq: eventSeq(), hash: digest() }),
  },
  "heniochos/append-receipt@1",
);
const fence = () => Type.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER });
/**
 * Why an append wrote nothing (SD-056; R2 §3.3; ADR-104): a superseded writer, a second writer under
 * one fence, a closed run, a refused draft (its index in the group, the reason and the typed refusal
 * naming the rule and the field), or an unavailable store. It names rules and fields, never content.
 */
export const AppendErrorSchema = union(
  [
    object({ code: Type.Literal("superseded"), fence: fence(), current: fence() }),
    object({ code: Type.Literal("conflict"), expected: safeUInt(), actual: safeUInt() }),
    object({ code: Type.Literal("closed"), terminal: eventSeq() }),
    object({
      code: Type.Literal("refused"),
      reason: literals(APPEND_REFUSAL_REASONS),
      index: safeUInt(),
      detail: object({
        kind: Type.Literal("refused"),
        code: Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$" }),
        reason: Type.String(),
        path: Type.Optional(Type.Array(Type.Union([Type.String(), Type.Integer({ minimum: 0 })]))),
      }),
    }),
    object({ code: Type.Literal("unavailable"), cause: text() }),
  ],
  "heniochos/append-error@1",
);
/**
 * R2's `RunHeader` (SD-058; ADR-112): what a run's creator states, and the ledger appends as the run's
 * header group (REQ-RUN-202). Each link names a run of the same scope; a fork's `before` is the
 * exclusive source position (REQ-RUN-201). The strategy body is the kernel's; the grants body is
 * `authority`'s `authority.grants.bound`, which admission states and the group carries after the plan
 * binding (REQ-ARCH-1008; S3:684; ADR-186).
 */
export const RunHeaderSchema = object(
  {
    run: Type.Optional(id("run")),
    conversation: id("conversation"),
    principal: Type.Union([id("principal"), Type.Literal("unknown")]),
    participantClass: literals(["native", "hosted"] as const),
    correlate: Type.Optional(eventCorrelation()),
    parent: Type.Optional(object({ run: id("run") })),
    forkOf: Type.Optional(object({ run: id("run"), before: eventSeq() })),
    continues: Type.Optional(object({ run: id("run") })),
    plan: Type.Optional(planBinding()),
    // The envelope the run is admitted under, recorded on `ledger.run.created` (SD-128; T64).
    effectiveEnvelope: Type.Optional(effectiveExecutionEnvelope()),
    grantsBound: Type.Optional(object({ schema: schemaRef(), payload: Type.Unknown() })),
    strategy: Type.Optional(object({ schema: schemaRef(), payload: Type.Unknown() })),
    start: Type.Union([Type.Literal("started"), object({ refused: refusedOutcome() })]),
  },
  "heniochos/run-header@1",
);
/** A run lease's standing: held, held but expiring within the asked margin, or lost (R3 §5.4, §5.8). */
export const LeaseStatusSchema = union(
  [
    object({ kind: Type.Literal("held"), expiresAt: instant() }),
    object({ kind: Type.Literal("expiring"), expiresAt: instant() }),
    object({ kind: Type.Literal("lost"), why: literals(["superseded", "unavailable"] as const) }),
  ],
  "heniochos/lease-status@1",
);
/**
 * A run lease's holder (SD-061; R3 §5.2, §5.8; REQ-RUN-330): the host, process id and process start
 * time of the process holding it, and the holder instance that took it, which `ComputeFence` stops.
 */
const leaseHolderFields = {
  host: Type.String({
    minLength: 1,
    maxLength: 253,
    pattern: "^[A-Za-z0-9][A-Za-z0-9._-]{0,252}$",
  }),
  pid: safeUInt(),
  processStart: instant(),
  instance: id("holder"),
};
export const leaseHolder = () => object(leaseHolderFields);
export const LeaseHolderSchema = object(leaseHolderFields, "heniochos/lease-holder@1");
export const takeoverReason = () => literals(TAKEOVER_REASONS);
export const TakeoverReasonSchema = union(
  literals(TAKEOVER_REASONS).anyOf,
  "heniochos/takeover-reason@1",
);
// ---- The resumer (SD-073; R4 §3.3, §3.4, §3.8; REQ-RUN-401, -402, -404, -406) ----

const semverText = () =>
  Type.String({
    pattern:
      "^(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)\\.(?:0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$",
    maxLength: 64,
  });
/**
 * The code a run is resumed on (REQ-RUN-404; R4 §3.4): the resolved plan digest and the strategy
 * binding a native run recorded at start, a hand-rolled loop's declared code identity, or a hosted
 * participant's declared package and version. A run resumes only on code whose identity equals the
 * recorded one, member by member. The strategy binding is `kernel.strategy.bound`'s
 * `{ id, version, knobsHash }` (R4 §3.4; ADR-161 decision 5), so its id is a component id
 * (`<package>#<export>`) at that body's bound (ADR-295).
 */
export const CodeIdentitySchema = object(
  {
    planDigest: Type.Optional(digest()),
    strategy: Type.Optional(
      object({
        id: Type.Unsafe<`${string}#${string}`>(
          Type.String({ pattern: identifierPatterns.componentKind, maxLength: 256 }),
        ),
        version: semverText(),
        knobsHash: digest(),
      }),
    ),
    codeIdentity: Type.Optional(digest()),
    participant: Type.Optional(
      object({
        package: Type.String({
          minLength: 1,
          maxLength: 214,
          pattern: "^(?:@[a-z0-9][a-z0-9._~-]*/)?[a-z0-9][a-z0-9._~-]*$",
        }),
        version: semverText(),
      }),
    ),
  },
  "heniochos/code-identity@1",
);
const codeIdentity = () =>
  Type.Object(CodeIdentitySchema.properties, { additionalProperties: false });
/**
 * What a resume adds to its takeover's `ledger.run.resumed` (REQ-RUN-402; R4 §3.3 step 2): the
 * snapshot it folded from, the code check and its result (`equal`, `recorded` for a hand-rolled
 * loop's or participant's identity pinned on its first resume, or `mismatch` only when the refusal
 * closes the run), and the resumes since the last progress fact or unpark, this one included.
 */
export const ResumeFactsSchema = object(
  {
    snapshot: Type.Optional(object({ seq: eventSeq(), digest: digest() })),
    code: object({
      check: Type.Literal("pinned"),
      result: literals(["equal", "recorded", "mismatch"] as const),
      identity: codeIdentity(),
    }),
    resumesWithoutProgress: ordinal(),
  },
  "heniochos/resume-facts@1",
);
/** `ledger.run.unparked` (REQ-RUN-406; R4 §3.3 step 4): the principal's or operator's recorded unpark, in the first group of the resume it allows, with the operation id a repeat is matched by. */
export const RunUnparkedBodySchema = object(
  {
    by: object({ kind: literals(["principal", "operator"] as const), id: id("principal") }),
    operation: id("operation"),
  },
  "heniochos/ledger/run-unparked@1",
);
const positionRef = () => object({ seq: eventSeq(), hash: digest() });
/**
 * A refused resume, which appended nothing (REQ-RUN-401; R4 §3.8): the run is terminal, held by a
 * live lease, parked, stamped above the reader's versions, recorded on other code, or its history
 * before a position is unreadable.
 */
export const ResumeRefusalSchema = union(
  [
    object({ code: Type.Literal("closed"), terminal: positionRef() }),
    object({ code: Type.Literal("held"), holder: leaseHolder(), expiresAt: instant() }),
    object({ code: Type.Literal("parked"), at: positionRef(), resumesWithoutProgress: ordinal() }),
    object({
      code: Type.Literal("schema_version_unsupported"),
      recorded: Type.String({ minLength: 1, maxLength: 160 }),
      supported: Type.Array(Type.String({ minLength: 1, maxLength: 160 }), { maxItems: 64 }),
    }),
    object({
      code: Type.Literal("resume_code_mismatch"),
      recorded: codeIdentity(),
      running: codeIdentity(),
    }),
    object({ code: Type.Literal("history_unavailable"), earliestAvailable: eventSeq() }),
  ],
  "heniochos/resume-refusal@1",
);
/**
 * What a holder asks for: the lease length (default 30 s on the local tier, renewed every third), an
 * operator's force, recorded with the operator, and for a resume the facts its `ledger.run.resumed`
 * records and the unpark its takeover group records first.
 */
export const LeaseRequestSchema = object(
  {
    leaseMs: Type.Optional(Type.Integer({ minimum: 3, maximum: 86_400_000 })),
    force: Type.Optional(object({ operator: id("principal") })),
    resume: Type.Optional(
      Type.Object(ResumeFactsSchema.properties, { additionalProperties: false }),
    ),
    unpark: Type.Optional(
      Type.Object(RunUnparkedBodySchema.properties, { additionalProperties: false }),
    ),
  },
  "heniochos/lease-request@1",
);
/** A refused takeover, which wrote nothing: a live holder's lease (`held`), a closed run, no such run, or the store unavailable (its cause). */
export const TakeoverRefusalSchema = union(
  [
    object({ code: Type.Literal("held"), holder: leaseHolder(), expiresAt: instant() }),
    object({ code: Type.Literal("closed"), terminal: eventSeq() }),
    object({ code: Type.Literal("not_found") }),
    object({
      code: Type.Literal("unavailable"),
      cause: Type.String({ minLength: 1, maxLength: 64, pattern: "^[a-z][a-z0-9_]*$" }),
    }),
  ],
  "heniochos/takeover-refusal@1",
);

// ---- Finite closure (SD-031; X1 §13.1, X3 §5.2; REQ-ARCH-905) ----

const counts = <const K extends readonly string[]>(keys: K) =>
  Object.fromEntries(keys.map((k) => [k, safeUInt()])) as {
    [P in K[number]]: ReturnType<typeof safeUInt>;
  };
/**
 * A closure profile, computed for one serializer and store. A transition's serialized maximum is
 * `unknown` until a generated schema states it (OBS-T3-002); it is never filled in by hand.
 */
export const ClosureProfileSchema = object(
  {
    identity: immutableRef(),
    serializer: immutableRef(),
    limits: journalLimits(),
    ...counts([
      "maxAttempts",
      "maxFrontierSlots",
      "maxOpenEffects",
      "maxOpenChildren",
      "maxPendingApprovals",
      "maxPendingInputs",
      "maxResidualEntriesPerPage",
      "maxResidualPages",
    ] as const),
    terminalClasses: Type.Array(literals(RUN_OUTCOMES), { minItems: 1, uniqueItems: true }),
    transitions: Type.Array(
      object({
        schema: schemaRef(),
        multiplicity: safeUInt(),
        maxEncodedBytes: Type.Union([safeUInt(), Type.Literal("unknown")]),
      }),
    ),
    // The protected reserve, and the account that funds recovery work (X1 §13.1; ADR-050's handoff, D-T9-6).
    protected: object({
      ...counts(["events", "metadataBytes", "contentBytes"] as const),
      work: accountRef(),
    }),
  },
  "heniochos/closure-profile@1",
);
export const ClosureDemandSchema = object(
  {
    feature: text(),
    frontier: object(
      counts([
        "openEffects",
        "openChildren",
        "pendingApprovals",
        "pendingInputs",
        "frontierSlots",
      ] as const),
    ),
    transitions: Type.Array(object({ schema: schemaRef(), multiplicity: safeUInt() })),
  },
  "heniochos/closure-demand@1",
);
export const ClosureAdmissionSchema = union(
  [
    object({ kind: Type.Literal("fits"), protectedEvents: safeUInt(), protectedBytes: safeUInt() }),
    object({
      kind: Type.Literal("refused"),
      code: literals(CLOSURE_REFUSAL_CODES),
      reason: Type.String(),
      path: Type.Optional(Type.Array(Type.Union([Type.String(), Type.Integer({ minimum: 0 })]))),
    }),
  ],
  "heniochos/closure-admission@1",
);

// ---- Mediation (REQ-DX-157; X1 XR-04, X1:173; ADR-053) ----

/**
 * Who observed a fact: mediated by a Heniochos boundary, reported by the workload or provider, or
 * reconstructed afterwards. Exactly three values (XR-04: H1's `inferred` is `reconstructed` with a
 * heuristic detection). The detection mechanism, per-rule placement grade, layer and caveats are the
 * evidence record's, `MediationEvidence` (REQ-ARCH-203; ADR-057); there is no scalar safety grade.
 */
export const MediationSchema = union(literals(MEDIATION_ORIGINS).anyOf, "heniochos/mediation@1");

// ---- Persisted waits and triggers, C0 slice (SD-074, SD-199; T42; R5 §2.2–§2.5, §4.1–§4.3) ----

/** The C0 sources, each a run-local wait (R5 §2.2): a timer due at an instant, the answer to one recorded approval request, or one input by its operation id. */
const c0Source = () =>
  Type.Union([
    object({ kind: Type.Literal(C0_TRIGGER_SOURCES[0]), at: instant() }),
    object({
      kind: Type.Literal(C0_TRIGGER_SOURCES[1]),
      approval: id("approval"),
      effect: ordinal(),
      request: positionRef(),
    }),
    object({ kind: Type.Literal(C0_TRIGGER_SOURCES[2]), operation: id("operation") }),
  ]);
/**
 * `heniochos/trigger@1` (REQ-RUN-603; R5 §2.3): a source, an explicit target and an explicit tier.
 * The C2 sources (cron, a fixed interval, an admitted webhook, file or repository source) are
 * vocabulary here so a request names them; C0 admission refuses them `unsupported_source`.
 */
export const TriggerSpecSchema = object(
  {
    source: Type.Union([
      ...c0Source().anyOf,
      object({
        kind: Type.Literal("cron"),
        expression: Type.String({ minLength: 1, maxLength: 128 }),
      }),
      object({ kind: Type.Literal("interval"), everyMs: ordinal() }),
      object({ kind: Type.Literal("source"), source: id("source") }),
    ]),
    target: object({ kind: Type.Literal("run"), run: runRef() }),
    tier: literals(WAIT_TIERS),
  },
  "heniochos/trigger@1",
);
/**
 * One persisted wait (REQ-RUN-601; R5 §4.1–§4.2): its own identity, what it waits on (its source and
 * the record it binds), its tier, its target acceptance TTL — an approval's recorded deadline, or
 * `held` (Amendment 1, A-17) — and its captured content by reference only (REQ-RUN-615).
 */
export const WaitRecordSchema = object(
  {
    id: id("wait"),
    source: c0Source(),
    tier: literals(WAIT_TIERS),
    ttl: Type.Union([
      object({ kind: Type.Literal("deadline"), at: instant() }),
      object({ kind: Type.Literal("held") }),
    ]),
    content: Type.Optional(contentRef()),
  },
  "heniochos/wait-record@1",
);
/** The counters a wait carries across restarts (R5 §4.3): never reset by a wait, a suspension or a resume. `consumed` is the run's accumulated spend by account dimension. */
export const WaitCountersSchema = object(
  {
    activeMs: safeUInt(),
    steps: safeUInt(),
    modelCalls: safeUInt(),
    effects: safeUInt(),
    consumed: Type.Optional(boundedVector()),
  },
  "heniochos/wait-counters@1",
);
/**
 * SD-199 (OQ-12 A; REQ-RUN-624, REQ-SEC-623): C0 has no long-HITL profile. A request for one, or for a
 * wait longer than the execution envelope's earliest HITL bound, is refused with this value, which
 * names that bound; no ordinary default is relaxed to fit it. `authority`'s presets (T56) refuse with it.
 */
export const LongHitlRefusalSchema = object(
  {
    code: Type.Literal(LONG_HITL_REFUSAL),
    earliest: object({ clock: literals(HITL_CLOCKS), ms: safeUInt() }),
    requested: object({
      profile: Type.Optional(Type.String({ minLength: 1, maxLength: 128, pattern: "^\\S+$" })),
      waitMs: Type.Optional(safeUInt()),
    }),
  },
  "heniochos/long-hitl-refusal@1",
);

export const runSources = {
  EffectClass: EffectClassSchema,
  IdempotencyMode: IdempotencyModeSchema,
  EffectState: EffectStateSchema,
  EffectSpec: EffectSpecSchema,
  RecoveryPlan: RecoveryPlanSchema,
  EffectDelivery: EffectDeliverySchema,
  EffectRef: EffectRefSchema,
  AttemptRef: AttemptRefSchema,
  StopEvidence: StopEvidenceSchema,
  StopResult: StopResultSchema,
  EffectSettlement: EffectSettlementSchema,
  HolderGeneration: HolderGenerationSchema,
  FenceTarget: FenceTargetSchema,
  OperationRef: OperationRefSchema,
  RequestBinding: RequestBindingSchema,
  OperationReceipt: OperationReceiptSchema,
  ControlOutcome: ControlOutcomeSchema,
  OperationLookup: OperationLookupSchema,
  JournalLimits: JournalLimitsSchema,
  StoreCapabilities: StoreCapabilitiesSchema,
  StoreDescriptor: StoreDescriptorSchema,
  FeatureRequirement: FeatureRequirementSchema,
  StoreAdmission: StoreAdmissionSchema,
  EventDraft: EventDraftSchema,
  AppendReceipt: AppendReceiptSchema,
  AppendError: AppendErrorSchema,
  RunHeader: RunHeaderSchema,
  LeaseStatus: LeaseStatusSchema,
  LeaseHolder: LeaseHolderSchema,
  TakeoverReason: TakeoverReasonSchema,
  CodeIdentity: CodeIdentitySchema,
  ResumeFacts: ResumeFactsSchema,
  RunUnparkedBody: RunUnparkedBodySchema,
  ResumeRefusal: ResumeRefusalSchema,
  LeaseRequest: LeaseRequestSchema,
  TakeoverRefusal: TakeoverRefusalSchema,
  ClosureProfile: ClosureProfileSchema,
  ClosureDemand: ClosureDemandSchema,
  ClosureAdmission: ClosureAdmissionSchema,
  Mediation: MediationSchema,
  TriggerSpec: TriggerSpecSchema,
  WaitRecord: WaitRecordSchema,
  WaitCounters: WaitCountersSchema,
  LongHitlRefusal: LongHitlRefusalSchema,
} as const;
