/**
 * `heniochos/approval-continuation@4` (SD-035; ADR-057; spec §0.1 item 1; REQ-ARCH-205), C0 slice:
 * the one TypeBox source of each type the adopted body (`docs/design/X1r4_artifacts/
 * approval-contract.md`) declares, member for member, and the ten event bodies its overlays name.
 * The body's own leaves are owner-named and opaque there; each maps to one existing shape:
 * - `Qualified*Ref` to a store-scoped id, `QualifiedEffectRef` to `EffectRef`, `QualifiedRun` to `RunRef`;
 * - `EventRef<…>` to the event kind it names plus the authenticated `RecordRef`;
 * - captured content (`Encrypted*Ref`, scopes, patterns, destinations) to the keyed `ContentRef`;
 * - other owner-named records (`Policy`, `Fidelity`, grants, revisions, …) to an `ImmutableRef`;
 * - typed reasons to `Reason`; `Immutable<T>` to `T` (every generated type is read-only).
 * The answer port stays private: the public `answer` takes a typed submission. Off the export map (ADR-023).
 */
import { type TProperties, type TSchema, Type } from "typebox";
import {
  APPROVAL_CLASSES,
  APPROVAL_REVISION,
  CAPABILITY_KINDS,
  DECISION_BASES,
  GRANTS_BOUND_LIMITS,
  GRANT_SET_VOCABULARIES,
  SUBMISSION_REFUSALS,
  WEAKER_MODES,
} from "../authority/vocabulary.js";
import { identifierPatterns } from "../identifiers.js";
import { EFFECT_CLASSES } from "../run/vocabulary.js";
import { SCOPE_BOUNDS, anyScope, byKind, generationTuple, presenceProof } from "./authority.js";
import {
  WriterFenceSchema,
  contentDigest,
  contentRef,
  digest,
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
  scope,
} from "./identity.js";
import { reason } from "./outcomes.js";
import { effectRef, operationRef } from "./run.js";
import { factored, part } from "./shared.js";

const sc = part("StoreScope", () => scope());
const rec = part("RecordRef", () => recordRef());
/** A store-scoped id: a bare id resolves only inside its explicit scope. */
const q = <K extends string>(kind: K) => object({ scope: sc(), id: id(kind) });
/** A reference to one committed event of the named kind. */
const ev = <K extends string>(kind: K) => object({ kind: Type.Literal(kind), record: rec() });
const anyEvent = part("EventRef", () =>
  object({ kind: Type.String({ pattern: identifierPatterns.eventKind }), record: rec() }),
);
const enc = part("ContentRef", () => contentRef());
const ref = part("ImmutableRef", () => immutableRef());
const why = part("Reason", () => reason());
const effect = part("EffectRef", () => effectRef());
const run = part("RunRef", () => runRef());
const op = part("OperationRef", () => operationRef());
const req = part("RequestCommitment", () => requestCommitment());
const gen = part("GenerationTuple", () => generationTuple());
const union = <const T extends TSchema[]>(members: [...T], $id?: string) =>
  Type.Union(members, $id ? { $id } : {});
const commitGroup = <S extends string>(stage: S) =>
  object({ stage: Type.Literal(stage), scope: sc(), commit: id("commit") });
const idOf = (name: string) => `heniochos/approval-continuation/${name}@1`;

const RESOLVED = "authority.approval.resolved";
const DECISION = "authority.decision.recorded";
const ISSUED = "authority.issuance.issued";
const DISPATCHED = "effects.effect.dispatched";

// ---- Identity and immutable bindings ----

const effectBindingOf = ($id?: string) =>
  object(
    {
      effect: effect(),
      intent: ev("effects.effect.intended"),
      attempt: ordinal(),
      args: contentDigest(),
      requirements: digest(),
      requirementsRef: enc(),
      effectClass: literals(EFFECT_CLASSES),
      dispatchScope: union([
        object({ kind: Type.Literal("initial"), round: Type.Literal(0) }),
        object({
          kind: Type.Literal("continuation"),
          round: ordinal(),
          previousMarker: ev(DISPATCHED),
          inputRequired: ev("effects.effect.input_required"),
          inputReceipt: ref(),
          continuationRequest: req(),
        }),
      ]),
    },
    $id,
  );
const issuanceKeyOf = ($id?: string) =>
  object({ approval: q("approval"), winningAnswer: q("answer"), ordinal: Type.Literal(1) }, $id);
const selectionOnceOf = () =>
  object({ kind: Type.Literal("once"), exact: effectBinding(), scope: enc() });
const selectionRunOf = () =>
  object({ kind: Type.Literal("run"), run: run(), scope: enc(), offeredPattern: enc() });
const selectionStandingOf = () =>
  object({
    kind: Type.Literal("standing"),
    principal: q("principal"),
    toolIdentity: ref(),
    pattern: enc(),
    scope: enc(),
    offeredPattern: enc(),
  });
const selectionOf = ($id?: string) =>
  union([selectionOnce(), selectionRun(), selectionStanding()], $id);
const presenceOf = ($id?: string) =>
  union(
    [
      object({ kind: Type.Literal("not-required"), eligibility: ref() }),
      object({
        kind: Type.Literal("consumed"),
        verified: ev("approval.presence.verified"),
        consumption: ev("approval.presence.consumed"),
        challenge: q("challenge"),
        sessionGeneration: safeUInt(),
        principal: q("principal"),
        surface: ref(),
      }),
    ],
    $id,
  );
const winningApprovalOf = ($id?: string) =>
  object(
    {
      approval: q("approval"),
      answer: q("answer"),
      operation: op(),
      request: req(),
      answerReceipt: ev(RESOLVED),
      binding: digest(),
      originTarget: effectBinding(),
      preview: enc(),
      previewDigest: contentDigest(),
      askEnvelope: ref(),
      selection: selection(),
      principal: q("principal"),
      eligibility: ref(),
      presence: presence(),
      policy: ref(),
      fidelity: ref(),
      generations: gen(),
      deadline: instant(),
      wonAt: instant(),
    },
    $id,
  );

// ---- A: resolution and the public answer receipt ----

const approvedOf = () =>
  object({
    schema: Type.Literal(APPROVAL_REVISION),
    result: Type.Literal("approved"),
    winner: winningApproval(),
    issuance: issuanceKey(),
    initialIssuance: Type.Literal("pending"),
  });
const deniedOf = () =>
  object({
    schema: Type.Literal(APPROVAL_REVISION),
    result: Type.Literal("denied"),
    approval: q("approval"),
    answer: q("answer"),
    operation: op(),
    request: req(),
    binding: digest(),
    target: effectBinding(),
    decider: ref(),
    presence: presence(),
    denial: why(),
    committed: ev(RESOLVED),
  });
/** A positive receipt means the answer was accepted, never permission to send. */
const answerReceiptOf = ($id?: string) => union([approved(), denied()], $id);
const resolutionBodyOf = ($id?: string) =>
  union(
    [
      object({
        stage: Type.Literal("A"),
        resolution: Type.Literal("approved"),
        receipt: approved(),
        pending: ev("authority.issuance.pending"),
      }),
      object({
        stage: Type.Literal("A"),
        resolution: Type.Literal("denied"),
        receipt: denied(),
        decision: ev(DECISION),
      }),
      object({
        stage: Type.Literal("A"),
        resolution: Type.Literal("system-denied"),
        approval: q("approval"),
        binding: digest(),
        target: effectBinding(),
        decider: literals(["deadline", "resume-invalidated", "cancelled", "run-terminal"] as const),
        decision: ev(DECISION),
        denial: why(),
      }),
    ],
    $id,
  );
const pendingIssuanceOf = ($id?: string) =>
  object(
    {
      stage: Type.Literal("A"),
      key: issuanceKey(),
      winner: winningApproval(),
      answerReceipt: ev(RESOLVED),
      selection: selection(),
      originalDeadline: instant(),
    },
    $id,
  );
/** The public, typed answer submission. Its principal is the authenticated session's, never a member. */
const submissionOf = ($id?: string) =>
  object(
    {
      approval: q("approval"),
      binding: digest(),
      request: req(),
      choice: object({
        approve: Type.Boolean(),
        scope: literals(["once", "run", "standing"] as const),
        pattern: Type.Optional(enc()),
      }),
      presence: Type.Optional(presenceProof()),
    },
    $id,
  );

// ---- B: immutable issuance results ----

const issuedBase = () => ({
  stage: Type.Literal("B"),
  result: Type.Literal("issued"),
  key: issuanceKey(),
  winner: winningApproval(),
  answerReceipt: ev(RESOLVED),
  resultRef: ev(ISSUED),
  issuanceDecision: ev(DECISION),
  originTarget: effectBinding(),
  originalDeadline: instant(),
});
/** The admitted once-egress entitlement: the exact refused connection, its refusal, the origin effect and the new retry identity. */
const egressRetryBindingOf = ($id?: string) =>
  object(
    {
      refusedConnection: q("egress"),
      refusal: anyEvent(),
      originEffect: effect(),
      retryIdentity: q("retry"),
      target: effectBinding(),
      destination: enc(),
      request: req(),
      originalDeadline: instant(),
    },
    $id,
  );
const onceAuthorizationOf = ($id?: string) =>
  object(
    {
      kind: Type.Literal("once"),
      id: q("authorization"),
      issuance: issuanceKey(),
      result: ev(ISSUED),
      target: effectBinding(),
      scope: enc(),
      singleUse: Type.Literal(true),
      entitlement: union([
        object({ kind: Type.Literal("effect-dispatch") }),
        object({ kind: Type.Literal("egress-retry"), binding: egressRetryBinding() }),
      ]),
      extensions: Type.Array(ref()),
      generations: gen(),
      expiresAt: instant(),
    },
    $id,
  );
const grantAuthorizationOf = <K extends TSchema>(kind: K, $id?: string) =>
  object(
    {
      kind,
      purpose: Type.Literal("issuance-result"),
      id: q("authorization"),
      issuance: issuanceKey(),
      result: ev(ISSUED),
      grant: q("grant"),
      originTarget: effectBinding(),
      scope: enc(),
      grantSet: ref(),
      extensions: Type.Array(ref()),
      expiresAt: instant(),
    },
    $id,
  );
const atomicGrantCarveOf = ($id?: string) =>
  object(
    {
      matchedAsk: q("grant"),
      matchedAskRevision: ref(),
      committedExceptRevision: ref(),
      except: enc(),
      mintedGrant: q("grant"),
      issuanceEvent: ev("authority.grant.issued"),
    },
    $id,
  );
const issuedOnceOf = () =>
  object({
    ...issuedBase(),
    scopeKind: Type.Literal("once"),
    selection: selectionOnce(),
    authorization: onceAuthorization(),
  });
const issuedRunOf = () =>
  object({
    ...issuedBase(),
    scopeKind: Type.Literal("run"),
    selection: selectionRun(),
    authorization: grantAuthorizationRun(),
    grant: ref(),
    carve: atomicGrantCarve(),
  });
const issuedStandingOf = () =>
  object({
    ...issuedBase(),
    scopeKind: Type.Literal("standing"),
    selection: selectionStanding(),
    authorization: grantAuthorizationStanding(),
    grant: ref(),
    carve: atomicGrantCarve(),
  });
/** Once carries no grant or carve; run and standing require both. */
const issuedOf = ($id?: string) => union([issuedOnce(), issuedRun(), issuedStanding()], $id);
const decisionFactsFields = () => ({
  target: effectBinding(),
  basis: literals(DECISION_BASES),
  ruleIds: Type.Array(q("rule")),
  grantSet: ref(),
  monitorVersion: ref(),
  decider: ref(),
  evaluatedAt: instant(),
  generations: gen(),
  grantIds: Type.Array(q("grant")),
});
const decisionFactsOf = ($id?: string) => object(decisionFactsFields(), $id);
/** An actually evaluated denial with its exact facts; without trustworthy facts the branch is `not-evaluated` and names no decision. */
const currentDenialOf = ($id?: string) =>
  object({ kind: Type.Literal("evaluated"), facts: decisionFacts(), decision: ev(DECISION) }, $id);
const notEvaluatedOf = () => object({ kind: Type.Literal("not-evaluated"), reason: why() });
const issuanceRefusalOf = ($id?: string) =>
  object(
    {
      stage: Type.Literal("B"),
      result: Type.Literal("refused"),
      key: issuanceKey(),
      winner: winningApproval(),
      answerReceipt: ev(RESOLVED),
      selection: selection(),
      resultRef: ev("authority.issuance.refused"),
      originTarget: effectBinding(),
      reason: why(),
      decision: union([currentDenial(), notEvaluated()]),
    },
    $id,
  );

// ---- C: current use, ordinary dispatch and negative stages ----

/** The inherited use refusals (source-owned, opaque), plus exactly the two v4 refinements (`qualified-value-overlays.csv`). */
const v4UseRefusalOf = ($id?: string) =>
  union(
    [why(), Type.Literal("standing-import-invalid"), Type.Literal("standing-import-unavailable")],
    $id,
  );
const standingCurrentGuardOf = ($id?: string) =>
  object(
    {
      originPolicy: object({
        originGrant: q("grant"),
        policy: ref(),
        status: Type.Literal("active"),
        expiresAt: instant(),
        revocationGeneration: safeUInt(),
        checkedAt: instant(),
      }),
      heldGrant: object({
        grant: q("grant"),
        holder: run(),
        grantSet: ref(),
        status: Type.Literal("active"),
        expiresAt: instant(),
        checkedAt: instant(),
      }),
      serialization: object({ commitGroup: commitGroup("C"), generations: gen() }),
    },
    $id,
  );
/** S3's `Grant` with its ids, scope and provenance qualified; the rest keeps S3's bare-id body. */
const qualifiedSourceGrantOf = ($id?: string) =>
  object(
    {
      kind: literals(CAPABILITY_KINDS),
      mode: literals(["permit", "ask"] as const),
      approvalClass: Type.Optional(literals(APPROVAL_CLASSES)),
      issuer: literals(["operator", "user", "authority"] as const),
      origin: literals([
        "operator-policy",
        "user-policy",
        "preset",
        "definition-request",
        "approval",
        "parent",
        "self-narrowing",
      ] as const),
      uses: Type.Optional(safeUInt()),
      expiresAt: Type.Optional(instant()),
      holder: id("run"),
      id: q("grant"),
      parent: Type.Optional(q("grant")),
      scope: Type.Union([anyScope(), enc()]),
      provenance: object({
        policyDigest: Type.Optional(digest()),
        ruleId: Type.Optional(Type.String({ minLength: 1, maxLength: 256 })),
        approvalId: Type.Optional(q("approval")),
        decision: Type.Optional(anyEvent()),
      }),
    },
    $id,
  );
const standingImportBindingOf = ($id?: string) =>
  object(
    {
      originKey: issuanceKey(),
      originResult: ev(ISSUED),
      originGrant: q("grant"),
      receivingRun: run(),
      importedGrant: qualifiedSourceGrant(),
      principal: q("principal"),
      toolIdentity: ref(),
      pattern: enc(),
      scope: enc(),
      originalExpiresAt: instant(),
      admittedAt: instant(),
      policy: ref(),
      grantSet: ref(),
    },
    $id,
  );
const standingGrantBindingOf = ($id?: string) =>
  union(
    [
      object({ kind: Type.Literal("origin-held"), grant: q("grant") }),
      object({
        kind: Type.Literal("receiving-run"),
        originGrant: q("grant"),
        grant: q("grant"),
        admission: ev("authority.grants.bound"),
        binding: standingImportBinding(),
      }),
    ],
    $id,
  );
const useKeyOf = ($id?: string) =>
  object(
    {
      issuance: issuanceKey(),
      effect: effect(),
      intent: anyEvent(),
      attempt: ordinal(),
      round: safeUInt(),
    },
    $id,
  );
/** A fresh per-dispatch authorization: `purpose:'dispatch'`, never B's historical issuance authorization. */
const currentDispatchAuthorizationOf = ($id?: string) =>
  object(
    {
      purpose: Type.Literal("dispatch"),
      id: q("authorization"),
      target: effectBinding(),
      generations: gen(),
      grantSet: ref(),
      extensions: Type.Array(ref()),
      expiresAt: instant(),
    },
    $id,
  );
const standingApprovalUseOf = ($id?: string) =>
  object(
    {
      kind: Type.Literal("approval-standing"),
      use: useKey(),
      issued: issuedStanding(),
      grant: q("grant"),
      grantBinding: standingGrantBinding(),
      authorization: currentDispatchAuthorization(),
      currentDecision: ev(DECISION),
    },
    $id,
  );
/** S3's grant request (kind, scope, required, optional weaker mode) and what admission made of it; `grant` only for the granted outcomes. */
const grantAdmissionOutcomeOf = ($id?: string) =>
  object(
    {
      request: byKind(
        { required: Type.Boolean(), weaker: Type.Optional(literals(WEAKER_MODES)) },
        undefined,
        true,
      ),
      outcome: literals(["granted-permit", "granted-ask", "dropped", "refused"] as const),
      grant: Type.Optional(q("grant")),
    },
    $id,
  );
const boundedRef = () =>
  object({
    schema: object({
      id: Type.String({ pattern: identifierPatterns.schemaId, maxLength: SCOPE_BOUNDS.label }),
      digest: digest(),
    }),
    digest: digest(),
  });
const grantsBoundBodyOf = ($id?: string) =>
  object(
    {
      grantSetDigest: digest(),
      version: Type.Literal(1),
      vocabularies: object({
        capability: Type.Literal(GRANT_SET_VOCABULARIES.capability),
        policy: Type.Literal(GRANT_SET_VOCABULARIES.policy),
        floor: Type.Literal(GRANT_SET_VOCABULARIES.floor),
      }),
      floorDigest: digest(),
      policyDigests: Type.Array(digest(), { maxItems: GRANTS_BOUND_LIMITS.policyDigests }),
      presets: Type.Array(boundedRef(), { maxItems: GRANTS_BOUND_LIMITS.presets }),
      admissionOutcomes: Type.Array(grantAdmissionOutcome(), {
        maxItems: GRANTS_BOUND_LIMITS.admissionOutcomes,
      }),
      enforcement: object({ probe: boundedRef(), profileDigest: digest(), egressDigest: digest() }),
      mode: literals(["interactive", "unattended"] as const),
      standingImports: Type.Array(standingImportBinding(), {
        maxItems: GRANTS_BOUND_LIMITS.standingImports,
      }),
    },
    $id,
  );
const approvalUseOf = ($id?: string) =>
  union(
    [
      object({
        kind: Type.Literal("approval-once"),
        use: useKey(),
        issued: issuedOnce(),
        authorization: onceAuthorization(),
        currentDecision: ev(DECISION),
        consumption: object({
          authorization: q("authorization"),
          use: useKey(),
          marker: ev(DISPATCHED),
        }),
      }),
      object({
        kind: Type.Literal("approval-run"),
        use: useKey(),
        issued: issuedRun(),
        grant: q("grant"),
        authorization: currentDispatchAuthorization(),
        currentDecision: ev(DECISION),
      }),
      standingApprovalUse(),
    ],
    $id,
  );
/** Ordinary dispatch carries no approval identity; the caller-declared branch explicitly lacks enforced authority. */
const ordinaryUseOf = ($id?: string) =>
  union(
    [
      object({
        kind: Type.Literal("ordinary-mediated"),
        decision: ev(DECISION),
        authorization: currentDispatchAuthorization(),
      }),
      object({
        kind: Type.Literal("ordinary-caller-declared"),
        decision: ev(DECISION),
        enforcedAuthority: Type.Literal(false),
      }),
    ],
    $id,
  );
const dispatchBodyOf = ($id?: string) =>
  object(
    {
      stage: Type.Literal("C"),
      target: effectBinding(),
      attempt: ordinal(),
      fence: object(WriterFenceSchema.properties),
      idempotencyKey: digest(),
      deadline: instant(),
      round: safeUInt(),
      preparation: union([
        object({ kind: Type.Literal("none") }),
        object({
          kind: Type.Literal("precondition"),
          pre: digest(),
          post: Type.Optional(digest()),
        }),
        object({ kind: Type.Literal("preimage"), preimage: enc() }),
        object({
          kind: Type.Literal("precondition-and-preimage"),
          pre: digest(),
          post: Type.Optional(digest()),
          preimage: enc(),
        }),
      ]),
      marker: ev(DISPATCHED),
      authority: union([ordinaryUse(), approvalUse()]),
    },
    $id,
  );
const useCommandOf = ($id?: string) =>
  object(
    { operation: op(), request: req(), key: issuanceKey(), use: useKey(), target: effectBinding() },
    $id,
  );
const useRefusedOf = () =>
  object({
    command: useCommand(),
    result: Type.Literal("use-refused"),
    use: useKey(),
    target: effectBinding(),
    issued: issued(),
    reason: v4UseRefusal(),
    decision: union([currentDenial(), notEvaluated()]),
    refusal: ev("authority.authorization.use_refused"),
  });
const committedUseReceiptOf = ($id?: string) =>
  union(
    [
      object({
        command: useCommand(),
        result: Type.Literal("dispatched"),
        use: useKey(),
        marker: ev(DISPATCHED),
        authority: approvalUse(),
        target: effectBinding(),
      }),
      useRefused(),
    ],
    $id,
  );
const useRefusalBodyOf = ($id?: string) =>
  union(
    [
      object({
        stage: Type.Literal("pre-use"),
        requestedKey: issuanceKey(),
        requestedTarget: effectBinding(),
        operation: op(),
        request: req(),
        reason: literals([
          "issuance-not-visible",
          "issuance-not-found",
          "issuance-pending",
          "issuance-refused",
          "binding-mismatch",
          "unsupported-revision",
        ] as const),
        refusal: ev("authority.authorization.use_refused"),
      }),
      object({ stage: Type.Literal("C"), receipt: useRefused() }),
    ],
    $id,
  );

// ---- Decision and grant events ----

const none = () => ({ consumptionKind: Type.Literal("none") });
/** `none` has no consumed member; `source-grants` names exactly the grants consumed in the same transaction. */
const sourceGrants = () => ({
  consumptionKind: Type.Literal("source-grants"),
  consumed: Type.Array(q("grant"), { minItems: 1 }),
});
const enforced = <F extends TProperties>(fields: F) =>
  object({ ...decisionFactsFields(), authorityKind: Type.Literal("enforced"), ...fields });
const phase = <P extends string, V extends string>(p: P, v: V) => ({
  phase: Type.Literal(p),
  verdict: Type.Literal(v),
});
const ordinaryDispatch = () => ({
  ...phase("ordinary-dispatch", "permit"),
  authorization: currentDispatchAuthorization(),
  grants: Type.Array(q("grant")),
  marker: ev(DISPATCHED),
});
const runUse = () => ({
  ...phase("approval-use", "permit"),
  scopeKind: Type.Literal("run"),
  use: useKey(),
  authorization: currentDispatchAuthorization(),
  marker: ev(DISPATCHED),
});
const standingUse = () => ({
  ...runUse(),
  scopeKind: Type.Literal("standing"),
  standingCurrent: standingCurrentGuard(),
});
/** Every branch is phase-exact, so no issuance or ordinary-admission permit reads as a dispatch permit. */
const enforcedDecisionBodyOf = ($id?: string) =>
  union(
    [
      enforced({ ...none(), ...phase("initial", "ask"), approval: q("approval") }),
      enforced({ ...none(), ...phase("initial", "deny"), reason: why() }),
      enforced({
        ...none(),
        ...phase("ordinary-admission", "permit"),
        authorization: currentDispatchAuthorization(),
      }),
      enforced({
        ...none(),
        ...phase("resolution-denial", "deny"),
        approval: q("approval"),
        reason: why(),
      }),
      enforced({
        ...none(),
        ...phase("issuance", "permit"),
        scopeKind: Type.Literal("once"),
        key: issuanceKey(),
        result: ev(ISSUED),
        authorization: onceAuthorization(),
      }),
      enforced({
        ...none(),
        ...phase("issuance", "permit"),
        scopeKind: Type.Literal("run"),
        key: issuanceKey(),
        result: ev(ISSUED),
        authorization: grantAuthorizationRun(),
      }),
      enforced({
        ...none(),
        ...phase("issuance", "permit"),
        scopeKind: Type.Literal("standing"),
        key: issuanceKey(),
        result: ev(ISSUED),
        authorization: grantAuthorizationStanding(),
      }),
      enforced({ ...none(), ...phase("issuance", "deny"), key: issuanceKey(), reason: why() }),
      enforced({
        ...none(),
        ...phase("approval-use", "permit"),
        scopeKind: Type.Literal("once"),
        use: useKey(),
        authorization: onceAuthorization(),
        marker: ev(DISPATCHED),
      }),
      enforced({
        ...none(),
        ...phase("approval-use", "deny"),
        use: useKey(),
        reason: v4UseRefusal(),
      }),
      enforced({ ...none(), ...ordinaryDispatch() }),
      enforced({ ...sourceGrants(), ...ordinaryDispatch() }),
      enforced({ ...none(), ...runUse() }),
      enforced({ ...sourceGrants(), ...runUse() }),
      enforced({ ...none(), ...standingUse() }),
      enforced({ ...sourceGrants(), ...standingUse() }),
      enforced({
        ...phase("recovery", "permit"),
        consumption: union([object(none()), object(sourceGrants())]),
        recovery: ref(),
      }),
      enforced({ ...none(), ...phase("recovery", "deny"), recovery: ref() }),
    ],
    $id,
  );
const callerBase = () => ({
  authorityKind: Type.Literal("caller-declared"),
  phase: Type.Literal("caller-declared"),
  enforcedAuthority: Type.Literal(false),
  target: effectBinding(),
  recordedAt: instant(),
  provenance: object({
    kind: Type.Literal("local-caller"),
    by: Type.String({ pattern: "^_?[a-z][a-z0-9-]*(?:\\.[a-z][a-z0-9_-]*)+$", maxLength: 256 }),
    port: q("caller-port"),
    input: enc(),
  }),
});
/** Only its declared members: no monitor, grant set, decider, generations, approval key, authorization or consumption. */
const callerDecisionBodyOf = ($id?: string) =>
  union(
    [
      object({ ...callerBase(), verdict: Type.Literal("permit") }),
      object({ ...callerBase(), verdict: Type.Literal("deny"), reason: enc() }),
    ],
    $id,
  );
const presenceConsumedBodyOf = ($id?: string) =>
  object(
    {
      approval: q("approval"),
      operation: op(),
      request: req(),
      principal: q("principal"),
      verifiedPresence: ev("approval.presence.verified"),
      decision: anyEvent(),
      authorityGeneration: safeUInt(),
      challenge: q("challenge"),
      consumptionIdentity: op(),
      selectionDigest: digest(),
      recipientDigest: digest(),
      counters: ref(),
      answer: q("answer"),
      answerReceipt: ev(RESOLVED),
      binding: digest(),
      commitGroup: commitGroup("A"),
    },
    $id,
  );
const grantIssuedBodyOf = ($id?: string) =>
  union(
    [
      object({
        origin: Type.Literal("approval"),
        scopeKind: literals(["run", "standing"] as const),
        key: issuanceKey(),
        winner: winningApproval(),
        answerReceipt: ev(RESOLVED),
        issued: union([issuedRun(), issuedStanding()]),
        grant: ref(),
        carve: atomicGrantCarve(),
      }),
      object({
        origin: Type.Literal("nonapproval"),
        grant: ref(),
        sourceOrigin: ref(),
        ancestry: union([
          object({ kind: Type.Literal("root") }),
          object({ kind: Type.Literal("derived"), parent: q("grant") }),
        ]),
        version: ref(),
      }),
    ],
    $id,
  );

const grantAuthorizationAnyOf = ($id?: string) =>
  grantAuthorizationOf(literals(["run", "standing"] as const), $id);
const decisionBodyOf = ($id?: string) => union([enforcedDecisionBody(), callerDecisionBody()], $id);
// Named shapes: an interface keeps each reused shape one name in the emitted declarations, which would otherwise repeat it in full.
export interface TIssuanceKey extends ReturnType<typeof issuanceKeyOf> {}
export interface TPresence extends ReturnType<typeof presenceOf> {}
export interface TAnswerReceipt extends ReturnType<typeof answerReceiptOf> {}
export interface TResolutionBody extends ReturnType<typeof resolutionBodyOf> {}
export interface TPendingIssuance extends ReturnType<typeof pendingIssuanceOf> {}
export interface TAuthenticatedSubmission extends ReturnType<typeof submissionOf> {}
export interface TEgressRetryBinding extends ReturnType<typeof egressRetryBindingOf> {}
export interface TGrantAuthorization extends ReturnType<typeof grantAuthorizationAnyOf> {}
export interface TAtomicGrantCarve extends ReturnType<typeof atomicGrantCarveOf> {}
export interface TDecisionFacts extends ReturnType<typeof decisionFactsOf> {}
export interface TCurrentDenial extends ReturnType<typeof currentDenialOf> {}
export interface TIssuanceRefusal extends ReturnType<typeof issuanceRefusalOf> {}
export interface TV4UseRefusal extends ReturnType<typeof v4UseRefusalOf> {}
export interface TStandingCurrentGuard extends ReturnType<typeof standingCurrentGuardOf> {}
export interface TStandingGrantBinding extends ReturnType<typeof standingGrantBindingOf> {}
export interface TStandingApprovalUse extends ReturnType<typeof standingApprovalUseOf> {}
export interface TGrantAdmissionOutcome extends ReturnType<typeof grantAdmissionOutcomeOf> {}
export interface TGrantsBoundBodyV4 extends ReturnType<typeof grantsBoundBodyOf> {}
export interface TOrdinaryUse extends ReturnType<typeof ordinaryUseOf> {}
export interface TDispatchBody extends ReturnType<typeof dispatchBodyOf> {}
export interface TCommittedUseReceipt extends ReturnType<typeof committedUseReceiptOf> {}
export interface TUseRefusalBody extends ReturnType<typeof useRefusalBodyOf> {}
export interface TDecisionBody extends ReturnType<typeof decisionBodyOf> {}
export interface TPresenceConsumedBody extends ReturnType<typeof presenceConsumedBodyOf> {}
export interface TGrantIssuedBody extends ReturnType<typeof grantIssuedBodyOf> {}
export interface TEffectBinding extends ReturnType<typeof effectBindingOf> {}
export interface TWinningApproval extends ReturnType<typeof winningApprovalOf> {}
export interface TApprovedReceipt extends ReturnType<typeof approvedOf> {}
export interface TDeniedReceipt extends ReturnType<typeof deniedOf> {}
export interface TOnceAuthorization extends ReturnType<typeof onceAuthorizationOf> {}
export interface TIssuedOnce extends ReturnType<typeof issuedOnceOf> {}
export interface TIssuedRun extends ReturnType<typeof issuedRunOf> {}
export interface TIssuedStanding extends ReturnType<typeof issuedStandingOf> {}
export interface TCurrentDispatchAuthorization extends ReturnType<
  typeof currentDispatchAuthorizationOf
> {}
export interface TUseKey extends ReturnType<typeof useKeyOf> {}
export interface TQualifiedSourceGrant extends ReturnType<typeof qualifiedSourceGrantOf> {}
export interface TStandingImportBinding extends ReturnType<typeof standingImportBindingOf> {}
export interface TApprovalUse extends ReturnType<typeof approvalUseOf> {}
export interface TUseCommand extends ReturnType<typeof useCommandOf> {}
export interface TUseRefused extends ReturnType<typeof useRefusedOf> {}
export interface TEnforcedDecisionBody extends ReturnType<typeof enforcedDecisionBodyOf> {}
export interface TCallerDecisionBody extends ReturnType<typeof callerDecisionBodyOf> {}
export interface TSelection extends ReturnType<typeof selectionOf> {}
export interface TIssued extends ReturnType<typeof issuedOf> {}
const effectBinding = part("EffectBinding", (): TEffectBinding => effectBindingOf());
const winningApproval = part("WinningApproval", (): TWinningApproval => winningApprovalOf());
const approved = part("ApprovedReceipt", (): TApprovedReceipt => approvedOf());
const denied = part("DeniedReceipt", (): TDeniedReceipt => deniedOf());
const onceAuthorization = part("OnceAuthorization", (): TOnceAuthorization =>
  onceAuthorizationOf(),
);
const issuedOnce = part("IssuedOnce", (): TIssuedOnce => issuedOnceOf());
const issuedRun = part("IssuedRun", (): TIssuedRun => issuedRunOf());
const issuedStanding = part("IssuedStanding", (): TIssuedStanding => issuedStandingOf());
const currentDispatchAuthorization = part(
  "CurrentDispatchAuthorization",
  (): TCurrentDispatchAuthorization => currentDispatchAuthorizationOf(),
);
const useKey = part("UseKey", (): TUseKey => useKeyOf());
const qualifiedSourceGrant = part("QualifiedSourceGrant", (): TQualifiedSourceGrant =>
  qualifiedSourceGrantOf(),
);
const standingImportBinding = part("StandingImportBinding", (): TStandingImportBinding =>
  standingImportBindingOf(),
);
const approvalUse = part("ApprovalUse", (): TApprovalUse => approvalUseOf());
const useCommand = part("UseCommand", (): TUseCommand => useCommandOf());
const useRefused = part("UseRefused", (): TUseRefused => useRefusedOf());
const enforcedDecisionBody = part("EnforcedDecisionBody", (): TEnforcedDecisionBody =>
  enforcedDecisionBodyOf(),
);
const callerDecisionBody = part("CallerDecisionBody", (): TCallerDecisionBody =>
  callerDecisionBodyOf(),
);
const selection = part("Selection", (): TSelection => selectionOf());
const issued = part("Issued", (): TIssued => issuedOf());
const issuanceKey = part("IssuanceKey", () => issuanceKeyOf());
const selectionOnce = part("SelectionOnce", () => selectionOnceOf());
const selectionRun = part("SelectionRun", () => selectionRunOf());
const selectionStanding = part("SelectionStanding", () => selectionStandingOf());
const presence = part("Presence", () => presenceOf());
const egressRetryBinding = part("EgressRetryBinding", () => egressRetryBindingOf());
const atomicGrantCarve = part("AtomicGrantCarve", () => atomicGrantCarveOf());
const decisionFacts = part("DecisionFacts", () => decisionFactsOf());
const currentDenial = part("CurrentDenial", () => currentDenialOf());
const notEvaluated = part("NotEvaluated", () => notEvaluatedOf());
const v4UseRefusal = part("V4UseRefusal", () => v4UseRefusalOf());
const standingCurrentGuard = part("StandingCurrentGuard", () => standingCurrentGuardOf());
const standingGrantBinding = part("StandingGrantBinding", () => standingGrantBindingOf());
const standingApprovalUse = part("StandingApprovalUse", () => standingApprovalUseOf());
const ordinaryUse = part("OrdinaryUse", () => ordinaryUseOf());
const grantAdmissionOutcome = part("GrantAdmissionOutcome", () => grantAdmissionOutcomeOf());
const grantAuthorizationRun = part("GrantAuthorizationRun", () =>
  grantAuthorizationOf(Type.Literal("run")),
);
const grantAuthorizationStanding = part("GrantAuthorizationStanding", () =>
  grantAuthorizationOf(Type.Literal("standing")),
);

export const approvalSources = {
  EffectBinding: factored(
    "EffectBinding",
    effectBindingOf(idOf("effect-binding")) as TEffectBinding,
  ),
  IssuanceKey: factored("IssuanceKey", issuanceKeyOf(idOf("issuance-key")) as TIssuanceKey),
  Selection: factored("Selection", selectionOf(idOf("selection")) as TSelection),
  Presence: factored("Presence", presenceOf(idOf("presence")) as TPresence),
  WinningApproval: factored(
    "WinningApproval",
    winningApprovalOf(idOf("winning-approval")) as TWinningApproval,
  ),
  AnswerReceipt: factored(
    "AnswerReceipt",
    answerReceiptOf(idOf("answer-receipt")) as TAnswerReceipt,
  ),
  ResolutionBody: factored(
    "ResolutionBody",
    resolutionBodyOf(idOf("resolution-body")) as TResolutionBody,
  ),
  PendingIssuance: factored(
    "PendingIssuance",
    pendingIssuanceOf(idOf("pending-issuance")) as TPendingIssuance,
  ),
  AuthenticatedSubmission: factored(
    "AuthenticatedSubmission",
    submissionOf(idOf("authenticated-submission")) as TAuthenticatedSubmission,
  ),
  EgressRetryBinding: factored(
    "EgressRetryBinding",
    egressRetryBindingOf(idOf("egress-retry-binding")) as TEgressRetryBinding,
  ),
  OnceAuthorization: factored(
    "OnceAuthorization",
    onceAuthorizationOf(idOf("once-authorization")) as TOnceAuthorization,
  ),
  GrantAuthorization: factored(
    "GrantAuthorization",
    grantAuthorizationAnyOf(idOf("grant-authorization")) as TGrantAuthorization,
  ),
  AtomicGrantCarve: factored(
    "AtomicGrantCarve",
    atomicGrantCarveOf(idOf("atomic-grant-carve")) as TAtomicGrantCarve,
  ),
  Issued: factored("Issued", issuedOf(idOf("issued")) as TIssued),
  DecisionFacts: factored(
    "DecisionFacts",
    decisionFactsOf(idOf("decision-facts")) as TDecisionFacts,
  ),
  CurrentDenial: factored(
    "CurrentDenial",
    currentDenialOf(idOf("current-denial")) as TCurrentDenial,
  ),
  IssuanceRefusal: factored(
    "IssuanceRefusal",
    issuanceRefusalOf(idOf("issuance-refusal")) as TIssuanceRefusal,
  ),
  V4UseRefusal: factored("V4UseRefusal", v4UseRefusalOf(idOf("v4-use-refusal")) as TV4UseRefusal),
  StandingCurrentGuard: factored(
    "StandingCurrentGuard",
    standingCurrentGuardOf(idOf("standing-current-guard")) as TStandingCurrentGuard,
  ),
  QualifiedSourceGrant: factored(
    "QualifiedSourceGrant",
    qualifiedSourceGrantOf(idOf("qualified-source-grant")) as TQualifiedSourceGrant,
  ),
  StandingImportBinding: factored(
    "StandingImportBinding",
    standingImportBindingOf(idOf("standing-import-binding")) as TStandingImportBinding,
  ),
  StandingGrantBinding: factored(
    "StandingGrantBinding",
    standingGrantBindingOf(idOf("standing-grant-binding")) as TStandingGrantBinding,
  ),
  UseKey: factored("UseKey", useKeyOf(idOf("use-key")) as TUseKey),
  CurrentDispatchAuthorization: factored(
    "CurrentDispatchAuthorization",
    currentDispatchAuthorizationOf(
      idOf("current-dispatch-authorization"),
    ) as TCurrentDispatchAuthorization,
  ),
  StandingApprovalUse: factored(
    "StandingApprovalUse",
    standingApprovalUseOf(idOf("standing-approval-use")) as TStandingApprovalUse,
  ),
  GrantAdmissionOutcome: factored(
    "GrantAdmissionOutcome",
    grantAdmissionOutcomeOf(idOf("grant-admission-outcome")) as TGrantAdmissionOutcome,
  ),
  GrantsBoundBodyV4: factored(
    "GrantsBoundBodyV4",
    grantsBoundBodyOf(idOf("grants-bound-body-v4")) as TGrantsBoundBodyV4,
  ),
  ApprovalUse: factored("ApprovalUse", approvalUseOf(idOf("approval-use")) as TApprovalUse),
  OrdinaryUse: factored("OrdinaryUse", ordinaryUseOf(idOf("ordinary-use")) as TOrdinaryUse),
  DispatchBody: factored("DispatchBody", dispatchBodyOf(idOf("dispatch-body")) as TDispatchBody),
  UseCommand: factored("UseCommand", useCommandOf(idOf("use-command")) as TUseCommand),
  CommittedUseReceipt: factored(
    "CommittedUseReceipt",
    committedUseReceiptOf(idOf("committed-use-receipt")) as TCommittedUseReceipt,
  ),
  UseRefusalBody: factored(
    "UseRefusalBody",
    useRefusalBodyOf(idOf("use-refusal-body")) as TUseRefusalBody,
  ),
  EnforcedDecisionBody: factored(
    "EnforcedDecisionBody",
    enforcedDecisionBodyOf(idOf("enforced-decision-body")) as TEnforcedDecisionBody,
  ),
  CallerDecisionBody: factored(
    "CallerDecisionBody",
    callerDecisionBodyOf(idOf("caller-decision-body")) as TCallerDecisionBody,
  ),
  DecisionBody: factored("DecisionBody", decisionBodyOf(idOf("decision-body")) as TDecisionBody),
  PresenceConsumedBody: factored(
    "PresenceConsumedBody",
    presenceConsumedBodyOf(idOf("presence-consumed-body")) as TPresenceConsumedBody,
  ),
  GrantIssuedBody: factored(
    "GrantIssuedBody",
    grantIssuedBodyOf(idOf("grant-issued-body")) as TGrantIssuedBody,
  ),
} as const;

/**
 * The v4 `SubmissionRefusal` the contract names and leaves undefined (approval-contract.md:85), generated
 * from SR-08's named causes (T57). A `submission-refused` answer carries one as its `Reason`'s code, with
 * this schema as the reason's schema; registered after every other source so no earlier type reprints.
 */
export const submissionSources = {
  SubmissionRefusal: Type.Union(literals(SUBMISSION_REFUSALS).anyOf, {
    $id: idOf("submission-refusal"),
  }),
} as const;

// ---- `authority.grants.bound`, revision 2 (T94f; ADR-306) ----

/** The recorded set's C0 bounds: authority refuses a body past its encoded cap before it records, so these only bound the schema. */
const SET_BOUNDS = {
  grants: 128,
  forbids: 256,
  rules: 16,
  roots: 64,
  protected: 64,
  operator: 256,
} as const;
const text = (max: number) => Type.String({ minLength: 1, maxLength: max });
const floorRule = () => Type.String({ pattern: "^floor/[a-z][a-z-]*$", maxLength: 64 });
const lifted = () =>
  Type.Array(object({ rule: floorRule(), by: Type.Literal("operator"), policyDigest: digest() }), {
    maxItems: SET_BOUNDS.rules,
  });
const strings = (max: number) => Type.Array(text(4096), { maxItems: max });
/**
 * The run's bound grant set, inline: each grant with its capability in the `byKind` form (bounded
 * scopes) and its id, holder, mode and provenance beside it; each policy forbid with its capability;
 * the bound floor, whose six rules are the floor's forbids; the unmatched default; and the operator
 * layer bound at admission. Exactly what `authority`'s reopen rebuilds the view from.
 */
const recordedGrantSetOf = () =>
  object({
    grants: Type.Array(
      byKind(
        {
          mode: literals(["permit", "ask"] as const),
          approvalClass: Type.Optional(literals(APPROVAL_CLASSES)),
          issuer: literals(["operator", "user", "authority"] as const),
          origin: literals([
            "operator-policy",
            "user-policy",
            "preset",
            "definition-request",
            "approval",
            "parent",
            "self-narrowing",
          ] as const),
          uses: Type.Optional(safeUInt()),
          expiresAt: Type.Optional(instant()),
          holder: id("run"),
          id: q("grant"),
          parent: Type.Optional(q("grant")),
          provenance: object({
            policyDigest: Type.Optional(digest()),
            ruleId: Type.Optional(text(256)),
            approvalId: Type.Optional(q("approval")),
            decision: Type.Optional(
              object({
                kind: Type.String({ pattern: identifierPatterns.eventKind, maxLength: 256 }),
                record: rec(),
              }),
            ),
          }),
        },
        undefined,
        true,
      ),
      { maxItems: SET_BOUNDS.grants },
    ),
    forbids: Type.Array(
      object({
        id: text(256),
        layer: literals(["operator", "user", "definition", "repository"] as const),
        capability: byKind({}, undefined, true),
      }),
      { maxItems: SET_BOUNDS.forbids },
    ),
    floor: object({
      schema: Type.Literal(GRANT_SET_VOCABULARIES.floor),
      rules: Type.Array(floorRule(), { maxItems: SET_BOUNDS.rules }),
      lifted: lifted(),
      context: object({
        writableRoots: strings(SET_BOUNDS.roots),
        principal: text(256),
        mode: literals(["interactive", "unattended"] as const),
      }),
      protected: Type.Array(byKind({}, undefined, true), { maxItems: SET_BOUNDS.protected }),
      digest: digest(),
    }),
    unmatched: literals(["ask", "deny"] as const),
    operator: Type.Optional(
      object({
        holder: object({ kind: Type.Literal("machine-operator"), id: text(256) }),
        floor: object({ digest: digest(), lifted: lifted() }),
        workspaceInclude: strings(SET_BOUNDS.operator),
        direct: strings(SET_BOUNDS.operator),
        digest: digest(),
      }),
    ),
  });
const grantsBoundBodyV4R2Of = ($id?: string) =>
  object({ ...grantsBoundBodyOf().properties, set: recordedGrantSetOf() }, $id);
export interface TGrantsBoundBodyV4R2 extends ReturnType<typeof grantsBoundBodyV4R2Of> {}
/**
 * Revision 2 of `authority.grants.bound`'s v4 body (T94f; ADR-306): revision 1's members, with the run's
 * grant set inline, so a resumed run's `RunAuthority` is reopened from the ledger alone (REQ-RUN-400).
 * `admit` writes it for every run; revision 1 keeps its meaning. Registered after every other source,
 * so no earlier type's printed form changes.
 */
export const grantsBoundRevisionSources = {
  GrantsBoundBodyV4R2: factored(
    "GrantsBoundBodyV4R2",
    grantsBoundBodyV4R2Of(
      "heniochos/approval-continuation/grants-bound-body-v4@2",
    ) as TGrantsBoundBodyV4R2,
  ),
} as const;
const issuedR2Of = ($id?: string) =>
  object(
    {
      ...issuedBase(),
      scopeKind: Type.Literal("run"),
      selection: selectionRun(),
      authorization: grantAuthorizationRun(),
      grant: ref(),
      basis: Type.Literal("default-ask"),
    },
    $id,
  );
export interface TIssuedR2 extends ReturnType<typeof issuedR2Of> {}
/**
 * Revision 2 of the continuation's `issued` result (T94n.4a; ADR-348; the operator's addendum 24): the v4
 * `Issued`'s run member with `basis: "default-ask"` in place of the carve, for the grant an approval of an
 * egress ask from the unmatched default mints. A result form rebuilt from the records, never itself a
 * record; no call serves it yet. Registered after every other source, so no earlier type's printed form changes.
 */
export const issuedRevisionSources = {
  IssuedR2: factored(
    "IssuedR2",
    issuedR2Of("heniochos/approval-continuation/issued@2") as TIssuedR2,
  ),
} as const;
