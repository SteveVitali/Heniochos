/**
 * The authority seams (SD-035, SD-036, SD-037, SD-194; ADR-057 to ADR-059, ADR-077; spec §4.1,
 * §2.8; X1 §4, §4.1 and §7; the adopted `approval-continuation@4` body), C0 slice: declared over
 * the generated record types. `authority` implements `DecisionPoint`, `ApprovalContinuation` and
 * `Revalidator`, private build tooling the pure trust evaluator (OQ-06 A; T14), and `keystore` the
 * `Keystore` port. The privileged answer port is not declared here: it stays the trusted
 * mediator's own, and clients submit typed answers.
 */
import type {
  APPROVAL_CLASSES,
  APPROVAL_CONTROL_REASONS,
  APPROVAL_REVISION,
  APPROVAL_SCOPES,
  APPROVAL_VIEW_STATES,
  AUTHORIZATION_REFUSALS,
} from "./vocabulary.js";
import type { CallOptions } from "../cancellation.js";
import type {
  AdmittedSubject,
  AnswerReceipt,
  AuthenticatedSubmission,
  Authorization,
  CommittedUseReceipt,
  ContentRef,
  Decision,
  DecisionContext,
  Digest,
  EffectRef,
  ErasureScopeRef,
  EvidenceBundle,
  ExtensionTrustPolicy,
  GenerationTuple,
  ImmutableRef,
  IssuanceKey,
  IssuanceRefusal,
  Issued,
  KeyDestructionProof,
  OperationRef,
  PendingIssuance,
  PrincipalAuthSession,
  ProjectTrustPolicy,
  ProposedEffect,
  Reason,
  RecordRef,
  Refusal,
  RequestCommitment,
  RevalidationRequest,
  RunRef,
  ScopeFreeze,
  StoreScope,
  TrustMaterialization,
  TrustVerdict,
  UseCommand,
  UseKey,
  UseRefusalBody,
  VerificationEvidence,
} from "../generated/types.js";

/**
 * The one decision point every proposed effect reaches before dispatch (REQ-ARCH-103). A permit
 * always carries its `Authorization`; history, receipts, imports and earlier approvals confer none.
 */
export interface DecisionPoint {
  decide(
    effect: ProposedEffect,
    context: DecisionContext,
    options?: CallOptions,
  ): Promise<Decision>;
  /** Re-decides against current generations, grants and arguments: an earlier permit or an accepted answer is never permission to send. */
  revalidate(
    ref: Authorization,
    effect: ProposedEffect,
    why: "dispatch" | "resume" | "redispatch" | "compensation",
    options?: CallOptions,
  ): Promise<Decision>;
  /** Pure: whether `ref` binds exactly this effect and these generations. It never establishes current policy. */
  verify(
    ref: Authorization,
    exact: { readonly effect: ProposedEffect; readonly generation: GenerationTuple },
  ): boolean;
}

/** The call an enforcement point is about to make: its run, and the effect and argument digest when the point knows them. */
export interface AuthorizationCall {
  readonly run: RunRef;
  readonly effect?: EffectRef;
  readonly args?: Authorization["args"];
}
/**
 * The check `ExecHandle` and `EffectGate` make before they act, once `decide` is wired (SD-114;
 * REQ-SEC-202; S3 §4.9): the presented authorization was minted by the decision point, binds the call,
 * and, when single-use, was not used before; `use` consumes it. Its answer is null or the refusal. It
 * never establishes current policy, and `authority` implements it beside its `DecisionPoint`.
 */
export interface AuthorizationGuard {
  use(
    ref: Authorization | undefined,
    call: AuthorizationCall,
  ): (typeof AUTHORIZATION_REFUSALS)[number] | null;
}

/**
 * The one injected path by which a re-dispatch, a resume or a compensation regains current authority
 * (SD-194; ADR-077). It re-decides the effect against current generations, grants and arguments:
 * `ask` keeps an approval pending, a typed `deny` ends it, and a recorded permit is never reused.
 * `authority` implements it over `DecisionPoint` (T63); recovery and the kernel receive it injected.
 */
export interface Revalidator {
  revalidate(
    request: RevalidationRequest,
    effect: ProposedEffect,
    context: DecisionContext,
    options?: CallOptions,
  ): Promise<Decision>;
}

/** A project's release policy or an operator's extension policy: distinct types. */
export type TrustPolicy = ProjectTrustPolicy | ExtensionTrustPolicy;
/** The one pure trust evaluator: exactly two arguments, and no clock, network or environment inside. */
export interface TrustEvaluator {
  evaluate(evidence: readonly VerificationEvidence[], policy: TrustPolicy): TrustVerdict;
}
/** Materializes release-age and freshness at the bundle's explicit instant, then readies the evidence for the evaluator or holds it. */
export interface TrustWrapper {
  materialize(input: EvidenceBundle, policy: TrustPolicy): TrustMaterialization;
}
/**
 * The read seam over a principal's admissions in the run store's authority stream (REQ-SEC-314;
 * spec §8.3 as amended, A-13; T80, SD-142). `tools-mcp` (T82) and a hand-rolled loop read the
 * current admission of a subject through it, with no `ledger` or `instructions` edge; the
 * instructions loader implements it over the stream it writes. A revoke reaches it only as a
 * recorded status change, so a stale configuration is never current authority.
 */
export interface AdmissionReader {
  /** The `active` admission whose subject is the installed tree or binary digest `subject`, as its current `admission@1`, or `undefined`. */
  current(subject: Digest, options?: CallOptions): Promise<AdmittedSubject | undefined>;
}

// ---- approval-continuation@4: the public calls ----

export type ApprovalRevision = typeof APPROVAL_REVISION;
/** A reference to the committed resolution event. */
type ResolutionRef = { readonly kind: "authority.approval.resolved"; readonly record: RecordRef };
export type ScopedLookup<T> =
  | { readonly kind: "visible"; readonly value: T }
  | { readonly kind: "unsupported-revision"; readonly required: ApprovalRevision }
  | { readonly kind: "binding-conflict" }
  | { readonly kind: "not-visible" }
  | { readonly kind: "unavailable"; readonly reason: Reason }
  | { readonly kind: "absent"; readonly proof: ImmutableRef };
/** A refused or unavailable return is not a durable answer receipt: look the operation up before a retry. */
export type AnswerCallResult =
  | { readonly kind: "committed"; readonly receipt: AnswerReceipt }
  | { readonly kind: "already-resolved"; readonly resolution: ResolutionRef }
  | {
      readonly kind: "submission-refused";
      readonly operation: OperationRef;
      readonly reason: Reason | "unsupported-revision";
    }
  | { readonly kind: "unavailable"; readonly operation: OperationRef; readonly reason: Reason };
export type IssuanceResult = Issued | IssuanceRefusal;
export type IssuanceView =
  | { readonly state: "pending"; readonly obligation: PendingIssuance }
  | { readonly state: "issued"; readonly result: Issued }
  | { readonly state: "refused"; readonly result: IssuanceRefusal };
export type ContinueResult =
  | IssuanceView
  | { readonly state: "unavailable"; readonly reason: Reason }
  | { readonly state: "unsupported-revision"; readonly required: ApprovalRevision };
export type ConsumeResult =
  | { readonly kind: "committed"; readonly receipt: CommittedUseReceipt }
  | {
      readonly kind: "pre-use-refused";
      readonly refusal: UseRefusalBody & { readonly stage: "pre-use" };
    }
  | { readonly kind: "unavailable"; readonly operation: OperationRef; readonly reason: Reason };
/**
 * The public approval surface. `answer` takes a typed submission whose principal is the
 * authenticated session's; `consume` takes the independently current target and the old issuance
 * key, never a client-built authority body. Lookups authorize current disclosure first and never dispatch.
 */
export interface ApprovalContinuation {
  answer(
    operation: OperationRef,
    submission: AuthenticatedSubmission,
    options?: CallOptions,
  ): Promise<AnswerCallResult>;
  lookupAnswer(
    operation: OperationRef,
    request: RequestCommitment,
    options?: CallOptions,
  ): Promise<ScopedLookup<AnswerReceipt>>;
  lookup(key: IssuanceKey, options?: CallOptions): Promise<ScopedLookup<IssuanceView>>;
  continue(key: IssuanceKey, options?: CallOptions): Promise<ContinueResult>;
  consume(command: UseCommand, options?: CallOptions): Promise<ConsumeResult>;
  lookupUse(use: UseKey, options?: CallOptions): Promise<ScopedLookup<CommittedUseReceipt>>;
  lookupUseOperation(
    operation: OperationRef,
    request: RequestCommitment,
    options?: CallOptions,
  ): Promise<ScopedLookup<CommittedUseReceipt>>;
}

// ---- The approval view contract (SD-119; REQ-SEC-609, -624 to -627; S7 §4.1, §5.2) ----

/** One item of an approval's history, each its own committed record: a historical answer is never shown as a current permission. */
export type ApprovalHistoryItem =
  | {
      readonly kind: "answered";
      readonly result: "approved" | "denied" | "system-denied";
      readonly decider: string;
      readonly record: RecordRef;
    }
  | { readonly kind: "issued"; readonly record: RecordRef }
  | { readonly kind: "dispatch-refused"; readonly code: string; readonly record: RecordRef };
/**
 * What every C0 surface renders for one approval (`APPROVAL_SURFACES`): the exact normalized scope, one
 * canonical line each with its exclusions; deny as the initial action; the complete preview by reference,
 * with its text only when an authorized read released it; the controls the trusted mediator enables now,
 * with why one is off; and the history, item by item. The mediator builds it under one authenticated auth
 * session generation. A surface holds no answer handle: it emits only an `ApprovalIntent`.
 */
export interface ApprovalView {
  readonly approval: string;
  readonly run: RunRef;
  readonly effect: number;
  readonly generation: number;
  readonly state: (typeof APPROVAL_VIEW_STATES)[number];
  readonly class: (typeof APPROVAL_CLASSES)[number];
  readonly deadline: string;
  readonly binding: `sha256:${string}`;
  readonly scope: readonly string[];
  readonly offered: readonly (typeof APPROVAL_SCOPES)[number][];
  readonly preview: { readonly ref: ContentRef; readonly complete: true; readonly text?: string };
  readonly controls: {
    readonly deny: boolean;
    readonly approve: boolean;
    readonly reason?: (typeof APPROVAL_CONTROL_REASONS)[number];
  };
  readonly history: readonly ApprovalHistoryItem[];
}
/** A surface's one typed output: a deliberate deny, or a deliberate approval of one offered scope, each for the binding it showed. */
export type ApprovalIntent =
  | { readonly kind: "deny"; readonly approval: string; readonly binding: `sha256:${string}` }
  | {
      readonly kind: "approve";
      readonly approval: string;
      readonly binding: `sha256:${string}`;
      readonly scope: (typeof APPROVAL_SCOPES)[number];
    };

// ---- The principal boundary (SD-110; REQ-PLAT-502, -505; L6 §3.1–§3.2) ----

/**
 * The one path to a public resource lookup: a principal's authenticated auth session with one
 * admitted store of its tenant chosen, both checked before the port exists. A reference outside that
 * store, an operation receipt another principal holds and an absent resource all answer the same
 * `not-visible`, so a foreign store's existence is never revealed; a reference of another scope is
 * never looked up. `authority` implements it over an injected store reader (T31).
 */
export interface ScopedPrincipalPort {
  readonly session: PrincipalAuthSession;
  readonly store: StoreScope;
  run<T = unknown>(ref: RunRef, options?: CallOptions): Promise<ScopedLookup<T>>;
  receipt<T = unknown>(operation: OperationRef, options?: CallOptions): Promise<ScopedLookup<T>>;
}

// ---- Custody (SD-036; X1 §7) ----

export type SealResult =
  { readonly kind: "sealed"; readonly ref: ContentRef; readonly ciphertext: Uint8Array } | Refusal;
export type OpenResult = { readonly kind: "opened"; readonly plaintext: Uint8Array } | Refusal;
export type DestroyResult =
  { readonly kind: "destroyed"; readonly proof: KeyDestructionProof } | Refusal;
/**
 * The separately injected custody port. Keys live outside ledger and blob backups and outside
 * workloads, and no call returns one. Content is sealed before its first durable write, and an
 * unavailable key refuses capture; a frozen epoch opens nothing, and destruction answers with the
 * all-holder and effective-key proof.
 */
export interface Keystore {
  seal(
    scope: ErasureScopeRef,
    epoch: number,
    plaintext: Uint8Array,
    options?: CallOptions,
  ): Promise<SealResult>;
  open(ref: ContentRef, ciphertext: Uint8Array, options?: CallOptions): Promise<OpenResult>;
  destroy(freeze: ScopeFreeze, options?: CallOptions): Promise<DestroyResult>;
  close(): Promise<void>;
}
