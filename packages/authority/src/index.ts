/**
 * `@heniochos/authority`, T29's slice: the pure core every decision rests on (SD-104, SD-105;
 * ADR-129, ADR-130). The `heniochos/capability@2` vocabulary with the `@1` mapping and unknown-kind
 * denial; the closed scope forms with their normal forms and the one total, decidable `contains`
 * that serves matching and attenuation; and the exec decomposition grammar with literal extraction
 * for floor and forbid rules, the interpreter and wrapper rule and the parser version. It imports
 * only `@heniochos/contracts`. `createAuthority` (T49) and `decide` (T55) build on it.
 *
 * T30's slice (SD-106 to SD-109; ADR-131 to ADR-135): `heniochos/policy@1` parsed as closed inert data
 * and layered operator, user, definition, repository; the `heniochos/floor@1` rules with their binding
 * at admission; the read-only `GrantSetView` (the grant table itself is internal, so no other part
 * holds a mutator); and the six authority kinds with their body convention.
 *
 * T31's slice (SD-110, SD-111; ADR-136 to ADR-139): the C0 local identity bootstrapped through the
 * trusted local host, with the auth session, `ScopedPrincipalPort` and the closed principal-method
 * registry; no principal action in any run's grant table; no presence verifier, so `human-interactive`,
 * every weaker sandbox mode, an unsandboxed command and a provenance exception are refused with the code
 * naming the missing verifier; and the operator layer taken only at admission.
 *
 * T49's slice (SD-112, SD-113; ADR-186 to ADR-188): `createAuthority` and `admit`, which record
 * `authority.grants.bound` in the run's header group only after the bound version compiled into its
 * monitor table, one sandbox profile and one egress policy per placement, and passed the
 * enforceability check against the bound backend's probe; every compiled profile carries the
 * REQ-SEC-438 custody denials.
 *
 * T55's slice (SD-114, SD-115; ADR-203 to ADR-205): `decideEffect`, the pure, total steps 0–9 with the
 * effect-class rules, offered scopes and the recorded integrity facts; `createDecisionPoint`, which
 * mints the branded `Authorization` that `verify` and the enforcement points' guard check, and builds
 * each decision's `authority.decision.recorded`; the census verifier and the recomputation check.
 *
 * T56's slice (SD-116; ADR-206): the presets as part data (`read-only@1`, `coding@1`, the
 * `unattended@1` overlay and `readonly-commands@1`), expanded at admission and recorded by reference;
 * the mode selection that keeps the three axes and the execution profile apart and refuses a blanket
 * mode and a long-HITL wait; the mediation context of an unattended run; and the writable-workspace
 * residual of opaque exec in the coding box.
 *
 * T57's slice (SD-117; ADR-208): approval stage A. `approvalBinding`, the one digest over every field
 * an approval binds; the complete-preview check and the approver eligibility table; and
 * `createApprovalStage`, whose `answer` and `lookupAnswer` serialize the first valid committed answer,
 * expiry and cancellation over the run's record, refuse a bad submission with SR-08's
 * `SubmissionRefusal` and leave the approval pending, answer an operation's retry from its receipt, and
 * keep current dispatch authority (`revalidate`) apart from receipt re-access.
 *
 * T62's slice (SD-119; ADR-218): `PolicyAuthoring`, which shows each normalized scope exactly with its
 * exclusions and deny-overrides and binds a preview to the policy, compiler, preset, workspace and
 * fidelity digests, refusing a moved binding before commit; and `createApprovalMediator`, the one holder
 * of a run's answer handle, which serves list, watch, answer and reconcile through the authenticated
 * principal boundary and builds the `ApprovalView` every C0 surface renders. A record at another
 * contract revision is never cast to current authority (`currentRevision`).
 *
 * T63's slice (SD-120; ADR-219): `createRevalidator`, T13's `Revalidator` over the decision point, which
 * never reuses a recorded permit and applies REQ-SEC-221 to a resumed approval (pending, or the typed
 * system denial `resume-invalidated`), with `resumeApprovals` over every unanswered one; `decide`'s
 * `repeatOf` rule (fenced, and fresh principal review for a compensable or irreversible repeat); and
 * `createRecoveryOperations`, REQ-SEC-634's five typed operations under current authority, with
 * `unknownPolicy`, the unattended run's failing default for an external unknown.
 *
 * T70's slice (SD-121; ADR-240): `createFlowFacts`, which binds authenticated flow facts to immutable
 * content refs, joins them conservatively and records every derivation, model context, copy and
 * recovery in one commit with the value's own records, labels recorded and never enforced at C0;
 * `restrictLabel` and `restrictVerdict`, through which a signal only restricts and a waiver is ignored
 * and recorded; `createContentRelease`, a principal's content read or export recorded as
 * `content.disclosure.authorized`, plaintext only by `plaintext:true`, with current authority checked
 * at dispatch, decrypt, enqueue and handoff by `checkRelease`; and `checkSecretUse`, the secret-use
 * route's conjunctive check, kept apart from export.
 *
 * T74's slice (ADR-249, ADR-250): the part closes as a standalone, separately adoptable part. Its kit
 * constructs through `createAuthority`; policy authoring, approval mediation, flow facts and the guard are
 * its standalone ports; `CLAIM_TIERS` keeps the C0, C1 and C2 flow claims distinct, each with its evidence
 * layer; and `authorizePublication` refuses every C0 release action with a typed reason, run grants and
 * optimizer approval never being release authority, while `reconcilePublication` holds an ambiguous
 * outcome and never retries it.
 */
export {
  CAPABILITY_V1_KINDS,
  CAPABILITY_VOCABULARY,
  admitCapabilityKind,
  fromCapabilityV1,
  planAuthorityBinding,
} from "./vocabulary.js";
export {
  type ArgvPattern,
  CONDITION_MEMBERS,
  CONTAINMENT_VERSION,
  type ExecCommands,
  SCOPE_REFUSALS,
  attenuate,
  commandsWithin,
  contains,
  normalizeCapability,
  normalizeCommands,
  prefixMatches,
} from "./scopes.js";
export {
  EXEC_JOINERS,
  EXEC_LIMITS,
  EXEC_PARSER_VERSION,
  type ExecDecomposition,
  type ExecJoiner,
  OPAQUE_CAUSES,
  type OpaqueCause,
  decomposeArgv,
  decomposeCommand,
  execCommands,
} from "./exec.js";
export {
  EXEC_INTERPRETERS,
  EXEC_VERDICTS,
  EXEC_WRAPPERS,
  type ExecMatcher,
  type ExecMatcherConfig,
  type ExecRule,
  type ExecRuleMatch,
  type ExecVerdict,
  LITERAL_LIMITS,
  createExecMatcher,
  denyViews,
  indirectionOf,
  literalWords,
  matchExecRules,
} from "./literals.js";
export {
  MONITOR_VERSION_PARTS,
  type MonitorVersionParts,
  monitorVersionDigest,
} from "./monitor.js";
export {
  type BoundFloor,
  FLOOR_RULES,
  FLOOR_SCHEMA,
  type FloorChange,
  type FloorContext,
  type FloorMatch,
  type FloorProbe,
  type FloorRuleId,
  GIT_PUSH,
  GIT_REWRITE,
  PROTECTED_PATHS,
  bindFloor,
  matchFloor,
} from "./floor.js";
export {
  type AdmissionFacts,
  type ApprovalClass,
  EXECUTABLE_MEMBERS,
  type GrantMode,
  type GrantOrigin,
  type InputLayer,
  POLICY_LAYERS,
  POLICY_LIMITS,
  POLICY_SCHEMA,
  type PolicyApprovals,
  type PolicyDocument,
  type PolicyForbid,
  type PolicyGrant,
  type PolicyLayer,
  type PolicyLayerInput,
  type PolicyRequest,
  type PolicyResolution,
  type RequestOutcome,
  type ResolvedForbid,
  type ResolvedGrant,
  parsePolicy,
  resolvePolicy,
} from "./policy.js";
export type { ForbidRule, Grant, GrantSetView } from "./grants.js";
export {
  ADMISSION_SCHEMAS,
  AUTHORITY_EVENT_SCHEMAS,
  AUTHORITY_KINDS,
  type AuthorityKind,
  approvalRequestedDraft,
  approvalResolvedDraft,
  checkAuthorityBody,
  currentRevision,
  grantRevokedDraft,
} from "./kinds.js";
export {
  IDENTITY_REFUSALS,
  type LocalIdentity,
  type LocalIdentityOptions,
  type PrincipalAction,
  type PrincipalCall,
  type PrincipalSubject,
  type ResourceReader,
  type RunCredential,
  type TrustedLocalHost,
  bootstrapLocalIdentity,
} from "./identity.js";
export {
  type OperatorLayer,
  type OperatorScopeHolder,
  type OperatorSettings,
  changeOperatorLayer,
} from "./operator.js";
export {
  PRESENCE_NEGATIVES,
  PROVENANCE_EXCEPTIONS,
  type PresenceResolution,
  type WeakerMode,
  type WeakeningOutcome,
  type WeakeningRecorder,
  type WeakeningRefused,
  type WeakeningRequest,
  checkApprovalClass,
  checkPresenceEvidence,
  refuseWeakening,
  resolvePresence,
} from "./presence.js";
export {
  type AdmissionRefusal,
  type Authority,
  type AuthorityConfig,
  type AuthorityDeps,
  GRANTS_BOUND_MAX_BYTES,
  type RecordedAuthority,
  type RunAdmission,
  type RunAuthority,
  createAuthority,
  reopenAuthority,
} from "./admit.js";
export {
  type BrokerEndpoint,
  type CompileContext,
  type CompileIssue,
  type CompiledAuthority,
  type MonitorTable,
  PLACEMENT_KINDS,
  type PlacementCompile,
  type PlacementInput,
  type PlacementKind,
  compileAuthority,
} from "./compile.js";
export {
  CUSTODY_PURPOSES,
  CUSTODY_TARGET_SOURCES,
  custodyDenials,
  unprovenTargets,
} from "./custody.js";
export {
  ENFORCEABILITY_CODES,
  type EgressCheck,
  type EgressIssueInput,
  type Enforcement,
  type EnforcementBackend,
  type EnforceabilityIssue,
  type EnforceabilityIssueCode,
  checkEnforceability,
  causeOf,
} from "./enforce.js";
export {
  type Basis,
  type DecideFacts,
  type DecideInput,
  type DecisionOutcome,
  type IntegrityFacts,
  type OfferedScope,
  decideEffect,
  integrityOf,
  normalizeRequirements,
} from "./decide.js";
export {
  type ApprovedAsk,
  type AuthorityDecisions,
  DECIDE_VERSION,
  type DecisionPointConfig,
  type DecisionPointDeps,
  type RequestDecision,
  type RequestDecisions,
  type RequestExact,
  type RequestSubject,
  createDecisionPoint,
  decisionRecordedDraft,
  monitorVersionRecord,
  weakeningDecisionDraft,
} from "./point.js";
export {
  APPROVAL_BINDING,
  APPROVER_ELIGIBILITY,
  type AnswerChoice,
  type ApprovalBindingFields,
  type ApprovalRoute,
  type Approver,
  type ApproverKind,
  approvalBinding,
  checkPreview,
  eligibleAnswer,
} from "./approval.js";
export {
  type ApprovalResolution,
  type ApprovalStage,
  type ApprovalStageDeps,
  type ApprovalWait,
  type PendingApproval,
  type Revalidation,
  SUBMISSION_REFUSAL_SCHEMA,
  type SystemDecider,
  type SystemResolution,
  createApprovalStage,
} from "./stage.js";
export {
  PREVIEW_DIGESTS,
  type PolicyAuthoring,
  type PolicyAuthoringDeps,
  type PolicyPreview,
  type PolicyWrite,
  type PreviewBinding,
  createPolicyAuthoring,
  displayPolicy,
  displayScope,
} from "./authoring.js";
export {
  type ApprovalMediator,
  type ApprovalMediatorDeps,
  createApprovalMediator,
} from "./mediator.js";
export {
  type ApprovalContinuationStage,
  type ContinuationConfig,
  type ContinuationDeps,
  type UseDispatch,
  authorityJournal,
  createApprovalContinuation,
  standingGrants,
} from "./continuation.js";
export {
  type RecordedApproval,
  type ResumeApprovals,
  type ResumedApprovals,
  type RevalidatorDeps,
  createRevalidator,
  resumeApprovals,
} from "./revalidate.js";
export {
  RECOVERY_OPERATIONS,
  type RecoveryOperation,
  type RecoveryOperationRecord,
  type RecoveryOperationRequest,
  type RecoveryOperations,
  type RecoveryOperationsDeps,
  createRecoveryOperations,
  unknownPolicy,
} from "./operations.js";
export {
  type CensusFinding,
  type CensusOptions,
  type ProxiedConnection,
  type RecomputeFinding,
  type RecordedDecision,
  census,
  recompute,
} from "./census.js";
export {
  BLANKET_MODES,
  C0_DEFAULT_PRESET,
  GRANT_PRESETS,
  type HitlCheck,
  MEDIATION_MODES,
  type MediationContract,
  type ModeRefusal,
  type ModeRequest,
  type ModeSelection,
  type PresetExpansion,
  SANDBOX_PRESETS,
  type WorkspaceResidual,
  expandPresets,
  mediationContext,
  residualsOf,
  selectMode,
} from "./presets.js";
export {
  type AdmittedSource,
  type FlowBinding,
  type FlowFact,
  type FlowFacts,
  type FlowFactsDeps,
  type FlowSignal,
  type FlowSourceKind,
  type FlowTransform,
  type FlowWrite,
  type GenerationReader,
  type LabelStore,
  type SignalSource,
  checkSignals,
  createFlowFacts,
  isImmutableContent,
  restrictLabel,
  restrictVerdict,
  sourceIntegrity,
} from "./flow.js";
export {
  type ContentReleaseAuthority,
  RELEASE_LIMITS,
  type ReleaseChannel,
  type ReleaseCheck,
  type ReleaseDecision,
  type ReleaseDeps,
  type ReleaseItem,
  type ReleaseLimits,
  type ReleaseMonitor,
  type ReleaseRecipient,
  type ReleaseRequest,
  type ReleaseStep,
  type ReleaseUse,
  checkRelease,
  createContentRelease,
} from "./release.js";
export {
  type SecretUse,
  type SecretUseDeps,
  type SecretUsePredicate,
  type SecretUseVerdict,
  checkSecretUse,
} from "./secret.js";
export { CLAIM_LAYERS, CLAIM_TIERS, type ClaimLayer, type ClaimTier } from "./claims.js";
export {
  PUBLICATION_ACTIONS,
  PUBLICATION_AUTHORITIES,
  PUBLICATION_OUTCOMES,
  type PublicationAction,
  type PublicationActionKind,
  type PublicationAuthority,
  type PublicationOutcome,
  type PublicationReconciliation,
  authorizePublication,
  reconcilePublication,
} from "./publication.js";
