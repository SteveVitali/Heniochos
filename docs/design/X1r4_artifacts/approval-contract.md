# Canonical approval origin and current-use contract

Schema: **`heniochos/approval-continuation@4`**. Required negotiated feature: **`approvals/continuation@4`**. This is a proposed inert design contract, not executable schema or runtime code. Within this family this file alone defines effective type bodies. Event and migration artifacts name these bodies and add no independent fields. This complete v4 body is generated from the exact frozen v3 body plus the bounded source-derived standing-holder amendment. The amendment is rationale/delta only; this file is the sole effective complete body. There are ten existing event-body overlays, zero new event identities, and two new v4 qualified use-refusal reason refinements. Existing source bodies outside this explicitly changed family remain in force.

## Identity and immutable bindings

Every `Ref` below is an authenticated, immutable typed reference; it resolves the complete named record, including original schema and bytes. It is not arbitrary JSON. Event refs have immutable qualified origin store/run-or-control-stream and positive committed sequence. Current tenant/store custody and disclosure authority are checked separately and cannot rewrite origin. `OperationRef` binds the complete server-verified request commitment; truncated hashes, transport IDs and caller assertions are insufficient. All captured arguments, previews, text and patterns are encrypted references from their first write under separate custody. These wire unions are closed: undeclared fields cannot smuggle a grant or change branch semantics. Shared source-owned referenced records keep their own exact schemas. Approval-family Issued/AnswerReceipt/DecisionBody references in this v4 body require genuine v4 records. A read-only prior-version origin projection is not an Issued value and cannot enter ApprovalUse; MR26r4 deliberately supplies no projected-runtime adapter.

```ts
type Revision = 'heniochos/approval-continuation@4';
type ScopeKind = 'once'|'run'|'standing';
interface EffectBinding {
 effect: QualifiedEffectRef; intent: EventRef<'effects.effect.intended'>;
 attempt:PositiveAttempt;
 args: KeyedContentDigest; requirements: RequirementDigest;
 requirementsRef: EncryptedRequirementsRef; effectClass: EffectClass;
 dispatchScope: {kind:'initial'; round:0}
  | {kind:'continuation'; round:PositiveRound;
     previousMarker:EventRef<'effects.effect.dispatched'>;
     inputRequired:EventRef<'effects.effect.input_required'>;
     inputReceipt:Immutable<CommittedDomainInputReceipt>;
     continuationRequest:VerifiedRequestCommitment};
}
interface IssuanceKey {
 approval: QualifiedApprovalRef; winningAnswer: QualifiedAnswerRef;
 ordinal: 1; // winningAnswer is qualified by this exact approval/origin
}
type Selection =
 {kind:'once'; exact: EffectBinding; scope: Immutable<NormalizedExactScope>}
 | {kind:'run'; run: QualifiedRun; scope: Immutable<NormalizedScope>;
    offeredPattern: Immutable<OfferedPattern>}
 | {kind:'standing'; principal: QualifiedPrincipalRef;
    toolIdentity: Immutable<ToolIdentityWithVersionOrDigest>;
    pattern: Immutable<NormalizedArgumentPattern>;
    scope: Immutable<NormalizedScope>; offeredPattern: Immutable<OfferedPattern>};
type Presence =
 {kind:'not-required'; eligibility: Immutable<EligibilityDecision>}
 | {kind:'consumed'; verified: EventRef<'approval.presence.verified'>;
    consumption: EventRef<'approval.presence.consumed'>;
    challenge: QualifiedChallengeRef; sessionGeneration: Generation;
    principal: QualifiedPrincipalRef; surface: Immutable<AdmittedSurface>};
interface WinningApproval {
 approval: QualifiedApprovalRef; answer: QualifiedAnswerRef;
 operation: OperationRef; request: VerifiedRequestCommitment;
 answerReceipt: EventRef<AnswerReceipt>; binding: ApprovalBindingDigest;
 originTarget: EffectBinding; preview: EncryptedPreviewRef; previewDigest: KeyedContentDigest;
 askEnvelope: Immutable<RecordedAskEnvelope>;
 selection: Selection; principal: QualifiedPrincipalRef;
 eligibility: Immutable<EligibilityDecision>; presence: Presence;
 policy: Immutable<Policy>; fidelity: Immutable<Fidelity>;
 generations: GenerationTuple; deadline: Instant; wonAt: Instant;
}
```

`RecordedAskEnvelope` contains the S7 request's complete offered choices, normalized requirement, matched ask identity/revision, principal route/class, preview/argument bindings and original absolute deadline. For once it proves containment and the exact request; it is not a newly minted persistent grant or an except mutation. `GenerationTuple` retains independent session, authority, writer/lease, placement, custody and source generations where the admitted profile needs them; one scalar cannot stand for all dimensions. Selection and issuance discriminators must agree exactly. **J1 origin equality:** winner.originTarget = issued.originTarget = issuance authorization's originTarget (persistent) or target (once) = B issuance-decision.target. Pending, answer receipt, key and B result all reference this same immutable winner. PendingIssuance.selection = winner.selection = Issued.selection as the complete fixed selection, not only its kind; once Selection.exact = originTarget and its normalized exact scope equals OnceAuthorization.scope. A denied/system target remains its own original pending target.

**J2 current equality:** command.target = C decision.target = dispatch.target = committed use receipt.target; the current dispatch authorization.target (persistent/ordinary-mediated) and UseKey's effect/intent/attempt/round equal that current target. DispatchBase attempt/round/fence and all referenced C records agree. Each reference resolves the precise schema, branch, record and atomic group; equal-looking labels alone do not join.

**J3 cross-phase rule:** once additionally requires current target = issued.originTarget = authorization.target, including args, requirements, intent, attempt and round, and consumes the exact B authorization once. Persistent use instead requires J4 containment below; it does **not** equate the current target to the immutable originTarget. Persistent current authorization IDs and all new C decision refs are newly allocated; a persistent dispatch never uses B's historical issuance authorization ID. Once retains its original B entitlement ID and consumes it exactly once. In all branches key = issued.key = winner's unique approval/answer key; result references still resolve the original B record. Standing lifetime is finite and follows S7's exclusions; no secret/process-env, sandbox weakening, unadmitted executable, plaintext export or interactive exception becomes remembered standing authority.

## A — resolution and public answer receipt

```ts
type AnswerReceipt =
 {schema:Revision; result:'approved'; winner: WinningApproval;
    issuance: IssuanceKey; initialIssuance:'pending'}
 | {schema:Revision; result:'denied'; approval: QualifiedApprovalRef;
    answer: QualifiedAnswerRef; operation:OperationRef;
    request:VerifiedRequestCommitment; binding:ApprovalBindingDigest;
    target:EffectBinding; decider:EligibleDenier; presence:Presence;
    denial:TypedDenial; committed:EventRef<AnswerReceipt>};
type ResolutionBody =
 {stage:'A'; resolution:'approved'; receipt:AnswerReceipt & {result:'approved'};
    pending:EventRef<'authority.issuance.pending'>}
 | {stage:'A'; resolution:'denied'; receipt:AnswerReceipt & {result:'denied'};
    decision:EventRef<EnforcedDecisionBody & {phase:'resolution-denial'}>}
 | {stage:'A'; resolution:'system-denied'; approval:QualifiedApprovalRef;
    binding:ApprovalBindingDigest; target:EffectBinding;
    decider:'deadline'|'resume-invalidated'|'cancelled'|'run-terminal';
    decision:EventRef<EnforcedDecisionBody & {phase:'resolution-denial'}>;
    denial:TypedDenial};
type AnswerCallResult =
 {kind:'committed'; receipt:AnswerReceipt}
 | {kind:'already-resolved'; resolution:EventRef<ResolutionBody>}
 | {kind:'submission-refused'; operation:OperationRef; reason:SubmissionRefusal|'unsupported-revision'}
 | {kind:'unavailable'; operation:OperationRef; reason:StorageOrTransportFailure};
type PendingIssuance = {
 stage:'A'; key:IssuanceKey; winner:Immutable<WinningApproval>;
 answerReceipt:EventRef<AnswerReceipt & {result:'approved'}>;
 selection:Selection; originalDeadline:Instant;
};
```

The self-reference in a receipt is the record allocated and committed in that same transaction, never an earlier success assertion. The approved receipt's winner/answerReceipt and pending record share that exact reference. The system-denied branch has no fabricated human answer, operation receipt, presence consumption or issuance key. A denied answer has its actual answer-operation receipt but **no issuance**. A malformed/stale/ineligible submission is a refusal of that submission, leaving the approval pending; its bounded rejection audit is not `approval.resolved` and consumes no presence nonce. A submission-refused or unavailable return is not a durable answer receipt. If transport outcome is ambiguous, lookup the exact operation before retry; absence without an authoritative fence is not proof of no delayed commit.

A atomically commits the positive resolution, answer receipt, one-use presence consumption when required, and exactly one pending obligation. The negative answer atomically commits its resolution/receipt and denial decision, plus denial settlement where the subject stream is still writable. System terminality may already have closed that subject: its surviving control record must link the terminal disposition and cannot append to the closed run. All pending resolution, cancel, deadline and terminal decisions serialize on the same guarded state. A positive receipt means **answer accepted**, never permission to send an effect.

## B — immutable issuance results

```ts
interface IssuedBase<S extends ScopeKind> {
 stage:'B'; result:'issued'; key:IssuanceKey;
 winner:Immutable<WinningApproval>;
 answerReceipt:EventRef<AnswerReceipt & {result:'approved'}>;
 resultRef:EventRef<'authority.issuance.issued'>;
 issuanceDecision:EventRef<EnforcedDecisionBody & {phase:'issuance'; verdict:'permit'; scopeKind:S}>;
 originTarget:EffectBinding; originalDeadline:Instant;
}
interface EgressRetryBinding {
 refusedConnection:QualifiedEgressRef; refusal:EventRef;
 originEffect:QualifiedEffectRef; retryIdentity:QualifiedRetryRef;
 target:EffectBinding; destination:Immutable<NormalizedExactDestination>;
 request:VerifiedRequestCommitment; originalDeadline:Instant;
}
interface OnceAuthorization {
 kind:'once'; id:QualifiedAuthorizationRef; issuance:IssuanceKey;
 result:EventRef<'authority.issuance.issued'>; target:EffectBinding;
 scope:Immutable<NormalizedExactScope>; singleUse:true;
 entitlement:{kind:'effect-dispatch'}
  | {kind:'egress-retry'; binding:Immutable<EgressRetryBinding>};
 extensions:Immutable<ProfileExtension[]>; generations:GenerationTuple;
 expiresAt:Instant;
}
interface GrantAuthorization {
 kind:'run'|'standing'; purpose:'issuance-result';
 id:QualifiedAuthorizationRef; issuance:IssuanceKey;
 result:EventRef<'authority.issuance.issued'>;
 grant:QualifiedGrantRef; originTarget:EffectBinding;
 scope:Immutable<NormalizedScope>; grantSet:Immutable<GrantSetRevision>;
 extensions:Immutable<ProfileExtension[]>; expiresAt:Instant;
}
interface AtomicGrantCarve {
 matchedAsk:QualifiedGrantRef;
 matchedAskRevision:Immutable<GrantSetRevision>;
 committedExceptRevision:Immutable<GrantSetRevision>;
 except:Immutable<NormalizedScope>; mintedGrant:QualifiedGrantRef;
 issuanceEvent:EventRef<'authority.grant.issued'>;
}
type Issued =
 (IssuedBase<'once'> & {scopeKind:'once'; selection:Selection & {kind:'once'};
    authorization:OnceAuthorization})
 | (IssuedBase<'run'> & {scopeKind:'run'; selection:Selection & {kind:'run'};
    authorization:GrantAuthorization & {kind:'run'};
    grant:Immutable<RunGrant>; carve:AtomicGrantCarve})
 | (IssuedBase<'standing'> & {scopeKind:'standing'; selection:Selection & {kind:'standing'};
    authorization:GrantAuthorization & {kind:'standing'};
    grant:Immutable<StandingGrant>; carve:AtomicGrantCarve});
type IssuanceRefusal = {
 stage:'B'; result:'refused'; key:IssuanceKey;
 winner:Immutable<WinningApproval>;
 answerReceipt:EventRef<AnswerReceipt & {result:'approved'}>;
 selection:Selection; resultRef:EventRef<'authority.issuance.refused'>;
 originTarget:EffectBinding; reason:TypedIssuanceRefusal;
 decision:CurrentDenial<'issuance'> | {kind:'not-evaluated'; reason:UnavailableGuard};
};
type IssuanceResult = Issued | IssuanceRefusal;
type IssuanceView =
 {state:'pending'; obligation:PendingIssuance}
 | {state:'issued'; result:Issued}
 | {state:'refused'; result:IssuanceRefusal};
type ContinueResult = IssuanceView | {state:'unavailable'; reason:UnavailableGuard}
 | {state:'unsupported-revision'; required:Revision};
```

No `grant`, `carve`, `matchedAskRevision` or `committedExceptRevision` field is allowed in the once issued branch. Run/standing require all of them through their typed carve, and the minted grant, result authorization's grant and carve's mintedGrant must be identical. `RunGrant` binds the same run, normalized scope, issuer/decision, creation/expiry, revocation domain and parent derivation restrictions. `StandingGrant` binds principal, exact tool/version-or-digest, normalized argument pattern, issuer/decision, creation/finite expiry, revocation domain and user/machine policy storage outside workspace. Both include their immutable issuance key/result reference and complete S3 grant contract.

B revalidates current principal/session/authority, original deadline, selected scope, floor/forbid, fidelity, enforcement and cancellation/terminality. The explicit containment invariant is `normalized exact requirement ⊆ fixed selected scope ⊆ original admitted offered/matched-ask ceiling`, and independently `fixed selected scope ⊆ actual current matched ask at the revision atomically carved`. Both ceilings apply; the current ask cannot broaden the original choice, and an original offer cannot excuse a narrower current ask. Once commits the exact single-use authorization, issuance decision and issued result. Run/standing additionally commits the unique persistent grant, grant-issued event and immutable grant-set revision that carves the selected scope out of the matched ask. The selection cannot be expanded on retry. Revision conflict causes same-key re-evaluation against the actual current revision: only if these containment inequalities and current eligibility still hold does the result record the revision actually matched and atomically carved; otherwise B commits refusal. No partial grant may escape when the carve/result fails. Unsupported atomic primitive refuses profile admission; a temporary storage failure leaves pending, never invents a refusal receipt.

An existing terminal B result is returned identically after current disclosure authorization, **before mutable issuance checks**. Its fields, scope, authority identity and outcome never change after revoke, use, expiry or acknowledgement loss. B's `GrantAuthorization.originTarget` is historical issuance evidence for the original target, not a reusable per-dispatch capability; C must construct a fresh dispatch authorization even for that original effect. B's once authorization is the actual exact single-use entitlement that C consumes. Its recorded generations remain historical; the new C decision records and serializes actual current guard facts for consumption of that exact entitlement. They need not equal B's old tuple. A failed current check refuses consumption; pure verification of the old tuple is never sufficient, and B is never rewritten. Pure verification of an authorization cannot establish current policy or permission to send.

## C — current use, ordinary dispatch and negative stages

```ts
// Two explicit new v4 reason refinements; inherited reasons retain their source domains.
type V4UseRefusal = TypedUseRefusal | 'standing-import-invalid' | 'standing-import-unavailable';
interface StandingCurrentGuard {
 originPolicy:{originGrant:QualifiedGrantRef; policy:Immutable<Policy>;
   status:'active'; expiresAt:Instant; revocationGeneration:Generation; checkedAt:Instant};
 heldGrant:{grant:QualifiedGrantRef; holder:QualifiedRun;
   grantSet:Immutable<GrantSetRevision>; status:'active'; expiresAt:Instant; checkedAt:Instant};
 serialization:{commitGroup:CommitGroupRef<'C'>; generations:GenerationTuple};
}
// EnforcedDecisionBody approval-use/permit/standing requires standingCurrent.
// Run remains its separate inherited variant; no other phase gets this field.
// Qualification is explicit and reversible; SourceGrant itself remains S3's bare-id body.
type QualifiedSourceGrant = Omit<SourceGrant,'id'|'parent'|'scope'|'provenance'> & {
 id:QualifiedGrantRef; parent?:QualifiedGrantRef;
 scope:SourceGrant['scope'] | EncryptedContentRef;
 provenance:{policyDigest?:Digest;ruleId?:string;
   approvalId?:QualifiedApprovalRef;decision?:EventRef};
};
interface StandingImportBinding {
 originKey: IssuanceKey;
 originResult: EventRef<'authority.issuance.issued'>;
 originGrant: QualifiedGrantRef;
 receivingRun: QualifiedRun;
 importedGrant: Immutable<QualifiedSourceGrant>;
 principal: QualifiedPrincipalRef;
 toolIdentity: Immutable<ToolIdentityWithVersionOrDigest>;
 pattern: Immutable<NormalizedArgumentPattern>;
 scope: Immutable<NormalizedScope>;
 originalExpiresAt: Instant;
 admittedAt: Instant;
 policy: Immutable<Policy>; // actual authenticated user-layer policy derived from origin
 grantSet: Immutable<GrantSetRevision>;
}
type StandingGrantBinding =
 {kind:'origin-held'; grant:QualifiedGrantRef}
 | {kind:'receiving-run'; originGrant:QualifiedGrantRef;
    grant:QualifiedGrantRef;
    admission:EventRef<'authority.grants.bound'>;
    binding:Immutable<StandingImportBinding>};
type StandingApprovalUse = {
 kind:'approval-standing'; use:UseKey;
 issued:Immutable<Issued & {scopeKind:'standing'}>;
 grant:QualifiedGrantRef;
 grantBinding:StandingGrantBinding;
 authorization:CurrentDispatchAuthorization;
 currentDecision:EventRef<EnforcedDecisionBody &
   {phase:'approval-use'; verdict:'permit'; scopeKind:'standing'}>;
};
interface GrantAdmissionOutcome {
 request:GrantRequest; // S3:642: kind/scope/required; weaker optional
 outcome:'granted-permit'|'granted-ask'|'dropped'|'refused';
 grant?:QualifiedGrantRef; // required exactly for granted-*; absent otherwise
}
interface GrantsBoundBodyV4 {
 grantSetDigest:Digest; version:1;
 vocabularies:{capability:'heniochos/capability@2';
   policy:'heniochos/policy@1';floor:'heniochos/floor@1'};
 floorDigest:Digest; policyDigests:Digest[]; presets:PresetRef[];
 admissionOutcomes:GrantAdmissionOutcome[];
 enforcement:{probe:Immutable<EnforcementProbe>;
   profileDigest:Digest;egressDigest:Digest};
 mode:'interactive'|'unattended';
 standingImports:Immutable<StandingImportBinding>[];
}
interface UseKey {
 issuance:IssuanceKey; effect:QualifiedEffectRef; intent:EventRef;
 attempt:PositiveAttempt; round:NonnegativeRound;
}
interface CurrentDispatchAuthorization {
 purpose:'dispatch'; id:QualifiedAuthorizationRef;
 target:EffectBinding; generations:GenerationTuple;
 grantSet:Immutable<GrantSetRevision>; extensions:Immutable<ProfileExtension[]>;
 expiresAt:Instant;
}
type ApprovalUse =
 {kind:'approval-once'; use:UseKey; issued:Immutable<Issued & {scopeKind:'once'}>;
    authorization:OnceAuthorization;
    currentDecision:EventRef<EnforcedDecisionBody & {phase:'approval-use'; verdict:'permit'; scopeKind:'once'}>;
    consumption:{authorization:QualifiedAuthorizationRef;
      use:UseKey; marker:EventRef<'effects.effect.dispatched'>}}
 | {kind:'approval-run'; use:UseKey; issued:Immutable<Issued & {scopeKind:'run'}>;
    grant:QualifiedGrantRef; authorization:CurrentDispatchAuthorization;
    currentDecision:EventRef<EnforcedDecisionBody & {phase:'approval-use'; verdict:'permit'; scopeKind:'run'}>}
 | StandingApprovalUse;
type OrdinaryUse =
 {kind:'ordinary-mediated';
    decision:EventRef<EnforcedDecisionBody & {phase:'ordinary-dispatch'; verdict:'permit'}>;
    authorization:CurrentDispatchAuthorization}
 | {kind:'ordinary-caller-declared';
    decision:EventRef<CallerDecisionBody & {verdict:'permit'}>; enforcedAuthority:false};
interface DispatchBase {
 stage:'C'; target:EffectBinding; attempt:PositiveAttempt; fence:WriterFence;
 idempotencyKey:ScopedIdempotencyKey; deadline:Instant; round:NonnegativeRound;
 preparation: {kind:'none'} | {kind:'precondition'; pre:Digest; post?:Digest}
    | {kind:'preimage'; preimage:EncryptedContentRef}
    | {kind:'precondition-and-preimage'; pre:Digest; post?:Digest;
       preimage:EncryptedContentRef};
 marker:EventRef<'effects.effect.dispatched'>;
}
type DispatchBody = DispatchBase & {authority:OrdinaryUse|ApprovalUse};
interface UseCommand {
 operation:OperationRef; request:VerifiedRequestCommitment;
 key:IssuanceKey; use:UseKey; target:EffectBinding;
}
type CommittedUseReceipt = {command:Immutable<UseCommand>} & (
 {result:'dispatched'; use:UseKey; marker:EventRef<'effects.effect.dispatched'>;
    authority:ApprovalUse; target:EffectBinding}
 | {result:'use-refused'; use:UseKey; target:EffectBinding;
    issued:Immutable<Issued>; reason:V4UseRefusal;
    decision:CurrentDenial<'approval-use'> | {kind:'not-evaluated'; reason:UnavailableGuard};
    refusal:EventRef<'authority.authorization.use_refused'>});
type UseRefusalBody =
 {stage:'pre-use'; requestedKey:IssuanceKey; requestedTarget:EffectBinding;
    operation:OperationRef; request:VerifiedRequestCommitment;
    reason:'issuance-not-visible'|'issuance-not-found'|'issuance-pending'
      |'issuance-refused'|'binding-mismatch'|'unsupported-revision';
    refusal:EventRef<'authority.authorization.use_refused'>}
 | {stage:'C'; receipt:CommittedUseReceipt & {result:'use-refused'}};
type ConsumeResult =
 {kind:'committed'; receipt:CommittedUseReceipt}
 | {kind:'pre-use-refused'; refusal:UseRefusalBody & {stage:'pre-use'}}
 | {kind:'unavailable'; operation:OperationRef; reason:UnavailableGuard};
type ScopedLookup<T> = {kind:'visible'; value:T}
 | {kind:'unsupported-revision'; required:Revision}
 | {kind:'binding-conflict'} | {kind:'not-visible'} | {kind:'unavailable'; reason:UnavailableGuard}
 | {kind:'absent'; proof:AuthoritativeAbsenceAndFence};
interface ApprovalContinuation {
 answer(operation:OperationRef, submission:AuthenticatedSubmission):Promise<AnswerCallResult>;
 lookupAnswer(operation:OperationRef, request:VerifiedRequestCommitment):Promise<ScopedLookup<AnswerReceipt>>;
 lookup(key:IssuanceKey):Promise<ScopedLookup<IssuanceView>>;
 continue(key:IssuanceKey):Promise<ContinueResult>;
 consume(command:UseCommand):Promise<ConsumeResult>;
 lookupUse(use:UseKey):Promise<ScopedLookup<CommittedUseReceipt>>;
 lookupUseOperation(operation:OperationRef, request:VerifiedRequestCommitment):Promise<ScopedLookup<CommittedUseReceipt>>;
}
```

An early pre-use refusal is a committed bounded failure audit with exactly the supplied key, operation and request/target identity. It contains no discovered grant, invented authorization, successful issuance/result, consumption, dispatch marker or committed use receipt. `issuance-not-found` requires scoped authoritative absence; an unavailable/unauthorized read uses unavailable/not-visible without existence disclosure. A pre-use event is written only if current audit/disclosure authority allows it; storage failure yields unavailable and no fabricated record. The caller never supplies an authoritative successful `issued` body or current decision.

After exact issuance lookup, C resolves J1 history and serializes the independently supplied current target/intent/args/requirements under J2–J4, principal/session/authority, grant expiry/revocation, budget, placement/fidelity, writer/fence and run terminality. The once branch verifies exactly the issued authorization and consumes it **in the same durable boundary as the current decision, use receipt and dispatch marker**. There is no separate lossy consumption event. Run/standing checks scope containment and current grant, then issues a fresh per-use authorization/decision joined to the old immutable issuance/result and this use/marker. The grant is not consumed merely by one use. No marker means no permission to send; a committed marker is an attempt intent, not external success.

The v4 canonical uniqueness constraint is **one committed use/marker for `(qualified effect, attempt, round)`**, independent of issuance key, caller operation ID or transport. C0 always has round0. Intent and issuance are immutable bindings of that slot: a changed binding conflicts rather than allocating another slot. Operation IDs are separate command-receipt aliases, each bound to the full verified `UseCommand` commitment and this canonical slot; a second operation cannot create a second marker. The first command is preserved in the receipt; a later equivalent authorized alias points to that same receipt, never rewrites it. An altered request conflicts. `lookupUseOperation` performs receipt recovery while `lookupUse` finds the canonical slot by effect/attempt/round and then validates its immutable issuance/intent binding; a different issuance/intent returns binding-conflict, never another slot; both apply current disclosure before revealing history and neither authorizes execution.

**Explicit source reconciliation for C1 rounds.** R3:492's one-marker-per-effect/attempt statement conflicts with R3:369/918 and K3:1367–1369, which require a new JSON-RPC request at round r+1 under the same attempt. The v4 triple key corrects the uniqueness statement only for admitted multi-round profiles. Each positive round must reference the prior marker, committed input_required and exact authorized domain-input receipt/request commitment; it increments exactly once under the original retry/deadline/budget cap. It retains the same effect/intent/attempt and authoritative original argument digest, and separately commits the continuation input/request digest and current requirements. A new request ID is not authority. The prior round's once entitlement remains consumed and cannot authorize the next round. Current grants may authorize the next exact request through a fresh ordinary or persistent approval-backed decision; if those grants do not cover it, a **new independently valid approval** binds that exact continuation target and a new issuance key. Its once entitlement can be consumed only for that round. The input answer alone never mints approval authority. Missing continuation receipt/lineage/schema support refuses the continuation; C0 preserves `input_required_unsupported`. Polling an admitted remote task follows its accepted-handle profile and is not silently treated as a new initial dispatch or a renewed once entitlement.

Same-ID retry returns authorized original receipt before current mutable checks. A committed dispatched receipt never becomes refused on retry; current revocation prevents **new** dispatch/recovery authorization, not historical receipt lookup. Unknown external outcome stays unknown. Once consumption remains spent; no retry/new operation/expiry can replenish it. R3's admitted effect-class recovery can re-send an exact already-committed request only with its original idempotency/absence proof and current recovery authorization; it cannot masquerade as a fresh once consumption or next input round. Otherwise reconcile or hold, and any genuinely new effect requires fresh authority.

Ordinary-mediated dispatch has its current authority decision/authorization but no approval key. Ordinary-caller-declared dispatch preserves R3's standalone effects adopter: it records the caller decision and explicitly lacks enforced authority. It cannot claim the platform's mediated safety. Neither ordinary variant contains an approval issuance, winning answer or approval-once consumption. Ordinary-mediated dispatch still records any actual source-grant consumption through its exact decision branch. All R3 fields and five classes remain; `awaiting_input`, compensation-only `absenceSafe`, observed-stop evidence, unknown outcomes and separately admitted post-terminal recovery remain unchanged. An already terminal original run cannot receive a new subject dispatch. A standing grant may be imported as an admitted user-layer grant into a **different, live, independently admitted run** under J4; its old B origin stays history. That is new subject authority, not recovery of the terminal subject. A recovery stream for the old subject still needs its separate admitted recovery decision and cannot enter the approval-use branch to evade terminality.

## Persistent current-use containment and public adoption

**J4 persistent containment.** Resolve immutable original B provenance; Issued.grant, GrantAuthorization.grant, carve.mintedGrant and the original grant-issued event always denote the same original qualified grant. Run and origin-held standing use select that original run-held grant. Receiving-run standing use selects a distinct actual held grant through StandingGrantBinding and the durable StandingImportBinding; it never rewrites or aliases the original grant body. Current normalized requirements must be contained in the original fixed selection, live held grant, admitted standing policy and current floor/forbid. The current intent supplies admitted tool identity and encrypted original args; current principal/session come from admitted authenticated context. The exact receiving-run rules below supplement these inherited current-target and containment checks.
- Run: currentTarget.effect.run = issued.selection.run = grant.run = originTarget.effect.run. Current principal, tool and argument scope still pass current policy; another run is a refusal even if its labels or principal match.
- Standing: current principal = selection.principal = original standing grant.principal; the distinct receiving grant joins these through its exact import binding; exact tool identity/version-or-digest and normalized argument pattern match both selection and grant. The receiving run must independently admit that user/machine policy grant, current custody and disclosure, policy/fidelity, resources and writer generation. A new tool digest, foreign principal, out-of-pattern args or missing admission refuses. The original run may be terminal only when the new target belongs to a different live admitted run. No event is appended to the old terminal subject.
- Every new C is current: resolve authenticated session/policy generations, current grant-set revision and revocation domain, finite grant expiry at authoritative time, current floor/forbid/enforceability, content custody/disclosure, placement/fidelity, writer fence, target-run terminality and budget. The C decision facts record the actual current evidence; their generations/grantSet equal the fresh dispatch authorization and the guarded commit. B's historical generation/grant-set revision need not equal current C and cannot substitute for it.
- Later *different* effect: commit its own immutable intent/args/requirements and use slot; new args are allowed only by scope/pattern and fresh current policy. A changed payload for an already bound effect/intent or operation is a conflict, never interpreted as a later effect. No original args digest is compared across erasure scopes as plaintext equality proof.
- C1 next round: same effect/intent/attempt and original args; exact incremented lineage/request and current requirements, under the original effect's remaining round/retry/deadline/budget caps. B.originTarget stays at its issuance round. A different current requirements digest is permitted only when freshly derived for this exact continuation and still contained. Once stays exact and spent; a newly approved next-round once uses a new approval/answer/key whose originTarget is that next round.
- Deadline domains: A/B's originalDeadline remains immutable and bounds answer/issuance for that original request; original dispatch and its C1 rounds remain clipped by their original execution deadline and caps. A later distinct effect has its own independently admitted execution deadline/caps, clipped by current run/grant expiry. It does not extend the origin request. Both original standing-policy expiry and actual receiving-grant expiry remain finite and are serialized in C across later admission; expiration of the old run cannot be used to extend that grant. No current check or alias rewrites any historical cap.

## Exact identity, admission and current-use rules

1. **Origin remains immutable.** J1 still equates the original winning answer, B result, original grant event, carve, original grant authorization and origin grant. Original grant.holder remains its actual issuance run. B is not rewritten on reimport, expiry, revocation, terminality or C use. Original once consumption cannot be imported or replenished.
2. **Origin-held standing use:** current effect run equals original grant.holder and origin run; `grantBinding.grant = ApprovalUse.grant = issued.grant.id`. Existing J4 identity equality and current checks apply. A run grant always remains same-run and has no receiving-run branch.
3. **Receiving-run standing use:** current effect run differs from original holder. `grantBinding.originGrant = binding.originGrant = issued.grant.id`; `binding.originResult = issued.resultRef`, `binding.originKey = issued.key`. `ApprovalUse.grant = grantBinding.grant = binding.importedGrant.id`, and that qualified id differs from originGrant. `binding.receivingRun = currentTarget.effect.run`; importedGrant.holder equals that run's RunId. Current decision grantIds and the actual current grant-set entry select the imported grant, never the old holder's grant. Current dispatch authorization remains new and purpose:dispatch.
4. **Durable admission before visibility/use:** the exact binding appears once in the referenced v4 authority.grants.bound body. Its receiving-run stream, version1 grant-set digest, granted-permit outcome and authenticated user-policy digest agree with the binding and imported grant. The immutable admission grantSet is version1; current C may use a later revision of that same receiving-run table, whose selected current grant entry must still resolve the exact imported grant and no wider scope. Admission and current revision are never equated. The header group commits before this run's first effect intent and before C. The sample wrapper represents this ordering; actual authenticated/atomic header storage remains X3/X4. Mere equal labels, a read projection, copied B or synthetic current oracle is not production admission evidence.
5. **No widening or revival:** imported scope and current normalized requirements are subsets of the original fixed selection, original finite grant scope, authenticated persisted standing policy and current admitted floor/forbids. The fixture chooses equal scopes; narrowing is permitted only under those same checked bounds. Principal, exact tool version/digest and normalized pattern equal the original standing binding. `admittedAt < importedGrant.expiresAt <= originalExpiresAt = issued.grant.expiresAt`; expiry never rolls forward. The imported policy remains subordinate to original standing revocation and current user/operator policy: original revocation, imported revocation or either expiry refuses a **new** C. Reimport does not resurrect a terminal origin run; no new event is appended there. Receiving-run state/writer/session/custody/disclosure/budget and enforcement checks remain independently current.
6. **Serialized current standing guards:** every standing approval-use permit decision has StandingCurrentGuard. Origin policy, revocation generation/status and expiry are authenticated at checkedAt; held grant/status/expiry and actual current grantSet are authenticated at that same authoritative time. Both active predicates and both unexpired predicates serialize with C, its exact commit group and generations. Historical admission facts do not replace current checks. The original-run terminal state is irrelevant to policy persistence but forbids further subject events there.
7. **No count renewal:** this profile admits receiving-run import only when the original standing grant has no finite `uses` counter. A finite-use origin has no specified transferable counter authority here and therefore refuses import. No default omission or per-run counter can replenish it. Run/once and explicit child-derivation contracts remain unchanged.
8. **Failure:** missing/unsupported/inconsistent admission, foreign holder/principal/tool/pattern, widened scope/expiry, revoked origin/import, expired grant or terminal receiving run yields C V4UseRefusal: the two explicitly new v4 refinements `standing-import-invalid` (inconsistent or forbidden mapping) and `standing-import-unavailable` (missing/unsupported mapping), or the applicable inherited current-guard reason, or not-evaluated unavailable when trustworthy guard facts cannot be obtained. No marker or successful use receipt is manufactured. A source-version-aware historical read may show old bytes; an unsupported v3 import cannot be silently cast. Authorized historical receipt lookup still precedes mutable execution checks and cannot authorize another send.


**Prior-schema access.** Every v4 lookup first authorizes current disclosure and checks the stored schema. A prior-version approval receipt/issuance/use returns the explicit `ScopedLookup` unsupported-revision branch, never visible v4 `T`. `continue` returns its corresponding state:'unsupported-revision'; `consume` returns its exact pre-use unsupported-revision refusal when bounded auditing is permitted, otherwise its declared kind:unavailable result, or a permitted kind:pre-use-refused with reason:issuance-not-visible; not-visible alone is only an internal ScopedLookup outcome. `answer` performs the same authorized schema check before replay or new acceptance; a prior-version pending/resolved approval returns kind:'submission-refused', reason:'unsupported-revision', with the actual operation, never a prior-version receipt in committed or a prior-version ResolutionBody in already-resolved. No prior-version receipt is embedded in a v4 committed result. The existing authorized ledger/history reader may expose source-version-aware raw encrypted records plus source schema, immutable origin and explicit loss; this is historical inspection outside ApprovalContinuation, not a new public method or an IssuanceView. Unsupported callers receive no hidden issuer handle or downgrade path.

**Public calls.** `consume(command)` takes the independently current target and the old issuance key; it never accepts client-built authority bodies. `lookup`, `continue` and original `Issued` results retain originTarget. `lookupUse`/operation recovery authorize current disclosure before revealing or returning the exact historical command/receipt; recovery lookup cannot dispatch. `UseKey` identifies the old issuer provenance plus current effect/intent/attempt/round; the canonical slot is still current (qualified effect,attempt,round), independent of issuance and aliases. Fresh persistent C authorization is purpose:'dispatch', B's is purpose:'issuance-result'. No successful ref may select an issuance permit, caller permit, denial or stale authorization as its current enforced C permit.

**Standalone example (inert pseudo-signatures).** A hand-rolled loop opens ledger/effects, binds its actual local caller port `_acme.policy`, and calls `fx.run(intent, {verdict:'permit',by:'_acme.policy'}, exec)`. The gate records a complete `CallerDecisionBody` with the exact intent/target, encrypted original input and its actual port in CG-1; CG-2's `ordinary-caller-declared.decision` points to that event. It never initializes an authority service just to fill fields. The full positive and negative record graphs in record-witnesses.json instantiate this example. The separately mediated adoption injects a trusted DecisionPoint and produces `EnforcedDecisionBody` with its actual monitor/current grant set; there is no upgrade cast from the caller event.

## Decision and grant events, producers and streams

```ts
interface DecisionFacts {
 target:EffectBinding; basis:DecisionBasis; ruleIds:QualifiedRuleRef[];
 grantSet:Immutable<GrantSetRevision>; monitorVersion:Immutable<MonitorVersion>;
 decider:AuthenticatedDecider; evaluatedAt:Instant; generations:GenerationTuple;
 grantIds:QualifiedGrantRef[]; // exact actual source grants; [] is legitimate
}
type CurrentDenial<P extends 'issuance'|'approval-use'> = {
 kind:'evaluated'; facts:Immutable<DecisionFacts>;
 decision:EventRef<EnforcedDecisionBody & {phase:P; verdict:'deny'}>;
};
type ActualGrantConsumption =
 {consumptionKind:'none'}
 | {consumptionKind:'source-grants'; consumed:NonEmpty<QualifiedGrantRef[]>};
type NoGrantConsumption = {consumptionKind:'none'};
type EnforcedDecisionBody = DecisionFacts & {authorityKind:'enforced'} & (
 (NoGrantConsumption & (
  {phase:'initial'; verdict:'ask'; approval:QualifiedApprovalRef}
  | {phase:'initial'; verdict:'deny'; reason:TypedDenial}
  | {phase:'ordinary-admission'; verdict:'permit'; authorization:CurrentDispatchAuthorization}
  | {phase:'resolution-denial'; verdict:'deny'; approval:QualifiedApprovalRef; reason:TypedDenial}
  | {phase:'issuance'; verdict:'permit'; scopeKind:'once'; key:IssuanceKey;
     result:EventRef<'authority.issuance.issued'>; authorization:OnceAuthorization}
  | {phase:'issuance'; verdict:'permit'; scopeKind:'run'; key:IssuanceKey;
     result:EventRef<'authority.issuance.issued'>; authorization:GrantAuthorization & {kind:'run'}}
  | {phase:'issuance'; verdict:'permit'; scopeKind:'standing'; key:IssuanceKey;
     result:EventRef<'authority.issuance.issued'>; authorization:GrantAuthorization & {kind:'standing'}}
  | {phase:'issuance'; verdict:'deny'; key:IssuanceKey; reason:TypedIssuanceRefusal}
  | {phase:'approval-use'; verdict:'permit'; scopeKind:'once'; use:UseKey;
     authorization:OnceAuthorization; marker:EventRef<'effects.effect.dispatched'>}
  | {phase:'approval-use'; verdict:'deny'; use:UseKey; reason:V4UseRefusal}))
 | (ActualGrantConsumption & (
  {phase:'ordinary-dispatch'; verdict:'permit'; authorization:CurrentDispatchAuthorization;
     grants:QualifiedGrantRef[]; marker:EventRef<'effects.effect.dispatched'>}
  | {phase:'approval-use'; verdict:'permit'; scopeKind:'run'; use:UseKey;
     authorization:CurrentDispatchAuthorization; marker:EventRef<'effects.effect.dispatched'>}
  | {phase:'approval-use'; verdict:'permit'; scopeKind:'standing'; use:UseKey;
     authorization:CurrentDispatchAuthorization; marker:EventRef<'effects.effect.dispatched'>;
     standingCurrent:StandingCurrentGuard}))
 | {phase:'recovery'; verdict:'permit'; consumption:ActualGrantConsumption;
     recovery:Immutable<RecoveryDecision>}
 | (NoGrantConsumption & {phase:'recovery'; verdict:'deny'; recovery:Immutable<RecoveryDecision>})
);
// Distinct closed branch. The event name confers no authority classification.
interface CallerDecisionBase {
 authorityKind:'caller-declared'; phase:'caller-declared'; enforcedAuthority:false;
 target:EffectBinding; recordedAt:Instant;
 provenance:{kind:'local-caller'; by:NamespacedCallerId;
   port:QualifiedCallerPortRef; input:EncryptedCallerDecisionRef};
}
type CallerDecisionBody = CallerDecisionBase & (
 {verdict:'permit'} | {verdict:'deny'; reason:EncryptedCallerReasonRef}
);
type DecisionBody = EnforcedDecisionBody | CallerDecisionBody;
interface PresenceConsumedBody {
 approval:QualifiedApprovalRef; operation:OperationRef; request:VerifiedRequestCommitment;
 principal:QualifiedPrincipalRef; verifiedPresence:EventRef<'approval.presence.verified'>;
 decision:EventRef<AuthenticatedPresenceAdmissionDecision>; authorityGeneration:Generation;
 challenge:QualifiedChallengeRef; consumptionIdentity:OperationRef;
 selectionDigest:Known<Digest>; recipientDigest:Known<Digest>; counters:BoundedCounters;
 answer:QualifiedAnswerRef; answerReceipt:EventRef<AnswerReceipt>;
 binding:ApprovalBindingDigest; commitGroup:CommitGroupRef<'A'>;
}
type GrantIssuedBody =
 {origin:'approval'; scopeKind:'run'|'standing'; key:IssuanceKey;
    winner:Immutable<WinningApproval>; answerReceipt:EventRef<AnswerReceipt>;
    issued:Immutable<Issued & {scopeKind:'run'|'standing'}>;
    grant:Immutable<RunGrant|StandingGrant>; carve:AtomicGrantCarve}
 | {origin:'nonapproval'; grant:Immutable<SourceGrant>;
    sourceOrigin:Immutable<SourceGrantOrigin>;
    ancestry:{kind:'root'}|{kind:'derived'; parent:QualifiedGrantRef};
    version:Immutable<GrantSetRevision>};
```

`PresenceConsumedBody.decision` is the actual principal/presence admission decision for this submitted answer, not a fabricated final effect permit; `answerReceipt` and `commitGroup` bind its A transaction. Denied valid human answers may consume required presence only under that actual admission decision. The system-denied branch consumes none.

`CallerDecisionBody` has **only** its declared fields: actual caller label, bound input port and encrypted original decision input, target, recorded ledger time, verdict and optional deny reason through its closed branch. It contains no monitor, grantSet, grantIds, authenticated decider, generations, approval key, authorization or grant consumption. Neither `by` nor `port` proves who may approve an effect. The effects gate fills the exact target from the immutable intent and records the supplied `{verdict,by}` input at CG-1. A caller cannot submit the enforced branch to this port. The host-admitted gate profile fixes effects-only versus mediated mode before accepting input; a caller-supplied authorityKind, origin or enforcedAuthority flag cannot choose or downgrade it. A mediated profile rejects the caller branch even when it is structurally valid and says permit. No failed mediated check falls back to effects-only. A gate wired with DecisionPoint accepts only an `EnforcedDecisionBody` current permit; every mediated success reference in these types expressly selects that enforced branch and exact phase. Ordinary-caller success selects only the caller permit branch. A caller deny settles without a marker. Standalone CG-2 still validates lease/fence, cancellation, preparation, target/attempt/round, original deadline and class recovery; it claims neither platform budgets nor authority enforcement. It does not manufacture current-authority guard fields to pass these checks.

`CurrentDenial<P>` is an actually evaluated denial with its exact `DecisionFacts` and committed deny decision reference at the applicable B issuance or C approval-use phase; facts, target and key/use must equal the referenced decision body. If no trustworthy decision facts exist, the explicit not-evaluated branch omits that decision event entirely. It never fabricates grant-set revision, monitor output or current authority. The phase prevents an ordinary-admission or B `permit` from being read as a C dispatch permit. `grantIds` records actual source grants and may be empty; the once entitlement is never represented as a fabricated grant. `ActualGrantConsumption` preserves S3's optional consumed-grant list with explicit applicability: `none` has no consumed field; `source-grants` has exactly those consumed identities in the same transaction. An ask, deny, B issuance, or approval-once use has `consumptionKind:'none'`; approval-once instead consumes its actual authorization through the marker member. An ordinary or persistent-grant dispatch uses source-grants only if its actual source policy consumes those grants, otherwise none. Nonapproval grant issuance retains S3 origin/version and optional parent as root versus derived ancestry; no fake parent or approval is required.

| Event identity | Exact body | Logical producer / authoritative stream | Commit group and transition |
|---|---|---|---|
| authority.approval.resolved | ResolutionBody | trusted mediator/authority; authority control journal | A: pending to approved+pending issuance, or final denied; no unconditional final dispatch decision |
| authority.issuance.pending | PendingIssuance | authority journal | A with positive winner/answer receipt/presence consumption; no authorization yet |
| authority.issuance.issued | Issued | authority issuer; control journal | B: once authorization or run/standing grant+carve+authorization+decision+immutable result |
| authority.issuance.refused | IssuanceRefusal | authority issuer/recovery; control journal | B: pending to immutable refusal; no grant or use |
| authority.authorization.use_refused | UseRefusalBody | authority/effect gate; surviving control journal | pre-use bounded failure audit, or C refusal+actual use receipt; no dispatch marker |
| authority.decision.recorded | DecisionBody | EnforcedDecisionBody: authority, control journal or atomically bound run group. CallerDecisionBody: effects gate recording a bound local caller input, owning run stream; no authority-service producer | Enforced: initial/A/B/C/recovery phase groups. Caller: CG-1 with intended, plus denied settlement for deny; permitted dispatch references the committed caller decision, optionally folded CG-1/CG-2 per R3 |
| authority.grant.issued | GrantIssuedBody | authority; control journal | approval run/standing only in B's grant/carve/result group; nonapproval source issuance remains its own source group before use |
| effects.effect.dispatched | DispatchBody | effect gate; current target run or separately admitted recovery stream | Approval C joins exact current enforced decision/use receipt/marker and once consumption. Ordinary-mediated CG-2 joins current enforced permit. Ordinary-caller CG-2 references its actual caller permit from CG-1; no authority or approval receipt invented |
| authority.grants.bound | GrantsBoundBodyV4 | authority; receiving run header | Header admission before the first effect intent/C; durable exact standing import mapping; historical admission revision remains distinct from current C revision |
| approval.presence.consumed | PresenceConsumedBody | identity presence verifier with authority journal; control | A's actual valid submission consumes one nonce, never B/C; unchanged verifier obligation |

Required envelope fields are schema Revision, exact event kind, qualified origin, positive sequence, authoritative commit-group identity, writer/fence and content references. The decision envelope producer is discriminated: `{kind:'authority', service:QualifiedAuthorityServiceRef}` for enforced bodies, or `{kind:'effects-caller', gate:QualifiedEffectGateRef, port:QualifiedCallerPortRef}` for caller bodies. The latter port equals body.provenance.port and is the actual host-bound input path, not an authenticated principal classification. Its writer/fence proves ledger ownership only. A caller event originates in that effect's run stream and its CG-1; it never impersonates the authority control journal. Other event producers retain the table above. All read models must expose the body discriminator and enforcement flag; an old reader cannot discard either and still participate in authority-dependent operations. Control-journal projections cannot create duplicate durable events/sequence numbers. An implementation using a single authoritative composite C record may expose the effect dispatch and decision views from that same atomic record; it must preserve their unique identities/refs and prove the joined marker before send. An asynchronous outbox projection alone is insufficient. Ordinary initial permit may fold intent+decision+C/CG-2 as allowed by R3; an initial ask for a new effect remains intent+ask decision+request. For a newly required approval at an admitted positive C1 round, the original effect intent is already immutable: commit that round’s initial ask decision plus approval request in a new continuation-admission group, after and bound to its committed prior marker/input-required/input receipt/request. Do not reappend the unique original intent or add members to its old group. A/B/C for the new approval then use the exact continuation target and original execution caps. No final permit is required in positive A. B's grant-issued/issuance-decision/result grouping replaces the old separate-group wording only for approval-issued persistent grants.

## Failure and recovery matrix

| Case | Exact outcome and recovery |
|---|---|
| Once success | A positive receipt/pending; B once authorization without grant/carve; C consumes exactly that authorization with marker/use receipt/current decision |
| Run success | A run selection; B exact run grant and atomic ask except revision; C fresh per-use authorization under same run and current grant |
| Standing success | A admitted standing selection; B finite principal/tool/pattern grant outside workspace and carve; each C fresh current-use authority; never remembers excluded sensitive exceptions |
| Ordinary effect | Ordinary mediated or caller-declared branch; no approval identity imposed |
| C1 input continuation | Same effect/attempt, next round only with committed input lineage and current per-round authority; original once remains spent; missing lineage/refused authority stops continuation |
| Valid deny | A denied answer receipt and denial decision; no B obligation/authorization or C marker |
| Stale/malformed/wrong principal/presence | Submission refusal; approval remains pending; no presence consumed |
| Deadline/revoke/cancel/terminal before A | Current serialized refusal/system resolution; no positive winner/key/issuance; system branch invents no human receipt |
| Same conditions after A before B | Historical approved receipt remains; B immutable refusal; no grant/carve/authorization |
| Same conditions after B before C | B issued result remains; actual C use-refused receipt/current denial; no consumption/marker; run/standing grant identity remains history |
| Crash before A | No committed receipt; same-ID retry can compete only after authoritative lookup/fence excludes delayed old commit and current pending checks |
| Crash after A | Durable same key continues B; no second winner/presence consumption or tool call |
| Crash before B | Still pending; continue same key with current guard |
| Crash after B / lost B acknowledgement | Lookup immutable issued/refused result before mutable checks; no second grant/carve or authorization |
| Conflict ask revision | Same key re-evaluates fixed selection against actual immutable matched revision; exact containment plus atomic carve succeeds or durable B refusal; never silently expands |
| Unsupported atomic primitive | Typed admission refusal; no feature advertisement or best-effort execution |
| Crash before C | Same use lookup/fence first; if absent proven, current checks then atomic C; no guessed non-use |
| Crash after C before send / during send / lost send acknowledgement | Receipt/marker/once spent survives; external effect unknown until exact admitted reconciliation; no automatic fresh once use |
| Lost A acknowledgement after terminality | Currently authorized lookup returns original immutable accepted receipt; terminality blocks new issuance/use but does not erase historical acceptance |
| Lost C acknowledgement after revocation | Lookup returns original dispatched/refused receipt before mutable checks; no new dispatch authorized by lookup |
| Unavailable/missing issuance or migrated consumption evidence | Pre-use refusal or unavailable; missing history never reconstructs authorization/absence/consumption or resumes dispatch |
| Unknown committed dispatch | R3 unknown/held with original attempt; current-authorized exact reconciliation only, no claimed external success/stop or replenishment |

## Standalone use, resources and evidence boundaries

An embedder supplies authenticated sessions/mediator, the authority journal and effect marker port without kernel, server, viewer or model. An effects-only adopter keeps its ordinary caller-declared decision branch and explicitly lacks authority enforcement. Producer and consumer duties are shown per event; public clients can submit/lookup or request a bounded continuation wakeup; `continue(key)` routes to the trusted issuer, reauthorizes current access and guards, and never hands the client a privileged issuer handle. A profile missing atomic/current-generation guards, approved custody or current disclosure fails closed. Unsupported once-egress remains unavailable until the origin/refusal retry binding and actual atomic consumption are implemented and fixture-verified; a type here alone does not enable its UI.

For the admitted once-egress variant, `OnceAuthorization.entitlement` requires the exact refused connection/refusal, origin effect, new retry identity, request commitment and normalized destination. The refused socket remains closed. Only that new retry can consume the authorization, atomically with its C decision/use receipt/forwarding marker before dial or handoff; an unknown forwarding outcome remains spent. A new retry identity does not replenish it. This explicitly qualifies S4:719's older unconditional grant-mint/recompile story: run/standing may take that persistent path, while once may not. Until this typed binding, broker marker port and independent fixtures are admitted, the once option is absent and no implicit reusable run grant substitutes for it.

Retain S7's finite pending counts, message/preview/rate bounds and original deadlines; bounded recovery cannot extend expiry or erase tombstones while an unknown use remains relevant. No live promise, model call or process is required for a wait. Retain protected reconciliation resources; implementation latency, storage size and cryptographic construction remain unmeasured.

**Engineered:** this representation, source arguments and finite consistency fixtures. **Fixture-verified:** X4 must exercise actual generated schemas and independent journal/target oracles, every matrix row, concurrent revoke/cancel/conflict, torn writes, old readers and post-terminal guards. **Live-executed:** admitted backends/targets under actual restart and reconciliation, separately authorized. **Public:** exact released contracts plus an independent adopter. C0 round 1 basic durable approval; C1 round 2 external mediation/reviewer/once-egress only after original gates; no tier advancement. Supports theses T1/T2/T6/T7; T10 is weakened by explicit journal/serialization/custody complexity. Other thesis claims retain prior scope.

## Source derivation and alternatives

S3:890–906 and 940–991 define binding/current revalidation, once versus run/standing grant/carve and the earlier commit group. S7:291–317 supplies trusted mediator, first valid committed answer/receipt and separate issuance; 350–380 supplies scope, once-egress/presence, clocks and bounds. R3:398–508 supplies complete intent/dispatch fields, standalone caller decisions, unique effect/attempt and lifecycle. L6's current authorization/presence and U4's request commitment/receipt recovery remain independent constraints. The A/B/C design preserves the later S7 sequence while making the earlier S3 safety obligation explicit. An all-in-one physical transaction is allowed; a second competing semantic contract is not. A generic optional grant and unconditional grant-carve event are rejected because they cannot distinguish once from persistent scope. Historical failure reports independently demonstrate that mismatch; no runtime behavior is inferred.

## Effective transitions

```mermaid
stateDiagram-v2
 [*] --> PendingApproval
 PendingApproval --> PendingApproval: stale or malformed submission refused
 PendingApproval --> Denied: A valid deny or system resolution
 PendingApproval --> PendingIssuance: A winner receipt and presence commit
 PendingIssuance --> OnceIssued: B exact once authorization and decision
 PendingIssuance --> GrantIssued: B run or standing grant carve and decision
 PendingIssuance --> IssuanceRefused: B current guard fails durably
 OnceIssued --> UseRefused: C current guard fails
 GrantIssued --> UseRefused: C current grant guard fails
 OnceIssued --> MarkerCommitted: C decision receipt once consumption and marker
 GrantIssued --> MarkerCommitted: C fresh authorization decision receipt and marker
 MarkerCommitted --> ExternalUnknown: send or lost acknowledgement
 ExternalUnknown --> Reconciled: current admitted proof
 ExternalUnknown --> Held: no authoritative result
 Reconciled --> AwaitingInput: committed bounded input_required
 AwaitingInput --> MarkerCommitted: next round lineage plus independently current authority
```

The final arrow cannot reuse a consumed once authorization. The diagram abbreviates the exact `EffectBinding.dispatchScope` lineage and canonical `(effect,attempt,round)` slot; a fresh positive round is admitted only under the C1 contract above. A durable refusal is final for its key/command; new legitimate authority requires a separately admitted request, never mutation of a historical result. Ordinary effects enter `MarkerCommitted` through their own current mediated or explicitly caller-declared branch, without an approval transition.
