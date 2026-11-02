# X1r1 — Append-only ontology convergence repair

**Stream:** X · **Kind:** review / convergence repair  
**Researched:** 2026-11-02  
**Author:** GPT-6 Astra/xhigh, fresh X1r1 worker  
**Ledger rows covered:** X1r1  
**Allocated REQ range:** REQ-ARCH-300 … REQ-ARCH-399  
**Pins:** Frozen Heniochos notes and acceptance qualifications; exact read hashes and timestamps in `X1r1_artifacts/source-read-log.csv`. External source claims remain historical, not newly audited.  
**Confidence overall:** medium — proposed schema and trace corrections; no implementation, runtime, provider, release or public conformance execution.

**Frozen review target:** 2026-11-02T05:20:58Z — independent acceptance pending; complete hashes in `X1r1_artifacts/final-manifest.json`.

## 1. Status, precedence and preservation

This is an append-only qualification of the **unaccepted** X1 return, not a rewrite or ratification. Its initial independent verdict **4 PASS / 0 PARTIAL / 5 FAIL** remains historical. The 36 entries in the active parent manifest and the manifest itself remain byte-identical; `frozen-parent-manifest.json` records all 37. The primary hash is `87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9`; active manifest hash is `56f9664f6247afcf5096ddf1178b5036c2d9656711d51326fe251b131ce4ebe6`. Parent checkers are not executed.

The correction takes precedence only at the specifically identified schema, inventory and resolution joins. All 32 original requirements ARCH-200–231, 444 event identities, 193 value rows, 36 migration rows, 314 responsibility rows, 199 public identities, 37 cases, 284 source mappings and ten thesis labels remain historical inputs. Source preservation is a mechanical assertion; semantic coverage requires the separate per-contract audit. S1r1 remains in-progress/unadmitted; a source v4 review is not Linux execution. Nothing here authorizes product code, a workflow, publication, a purchase, a runtime install or a paid leg.

The coordinator independently accepts this repair, then merges the frozen parent proposals, then appends the reviewed `post-parent-findings.csv` and `post-parent-observations.csv` qualifications **as part of qualified parent acceptance**. Those files are not ordinary register proposals. Each starts from the exact parent proposed row and preserves its claim and historical rationale/evidence/landing prefixes. The old unsupported completion implication is explicitly superseded, never silently erased. Only the bounded A3 convention/crosswalk closures retain their supported closed status; every other inherited finding stays active and every other observation stays open. Re-owning is not satisfaction.

<a id="approval-issuance"></a>
## 2. Approval answer, issuance and consumption

**Responsibility and boundary.** Authority owns an issuance journal; the trusted mediator submits authenticated answers through it, and the effect driver consumes an issued authorization through a guarded dispatch transaction. Public clients receive durable receipts, never an issuer handle. The contract joins S7 §4.2 (answer/receipt commits before issuance) to S3 §§4.9–4.10 (atomic grant/decision group before action). S7's later sequencing is selected as a **durable idempotent continuation**, with safety equivalent to the earlier all-in-one group: no authority can escape until its durable identity, winner and effect binding exist together. S3's all-in-one group remains a valid implementation optimization only when it also implements these identities and outcomes; it is not a second semantic profile.

An ordinary non-durable callback after answer commit is rejected: it can lose issuance on crash or mint twice on retry. An atomic answer/issuance/dispatch group is possible, but cannot make a positive answer guarantee execution after current revocation, expiry, cancellation or changing budgets. The continuation makes that separation explicit and permits standalone authority stores with a transactional outbox. A backend without atomic answer+receipt+obligation, unique issuance identity and atomic issuance/use primitives **refuses approval-backed execution at admission**. A best-effort queue or eventual duplicate suppression is insufficient.

```ts
// Proposed inert schemas, not product implementation. Parent qualified refs are retained.
interface ApprovalWinner {
  approval: ScopedId<'approval'>; answer: ScopedId<'approval-answer'>;
  answerOperation: OperationRef; answerRequest: RequestCommitment;
  approvalBinding: Digest; answerReceipt: RecordRef;
  effect: EffectRef; intent: RecordRef; args: ContentDigest; requirements: Digest;
  offeredScope: ImmutableRef; selectedScope: ImmutableRef; preview: ContentRef;
  matchedAskGrant:ScopedId<'grant'>; askGrantRevision:ImmutableRef; offeredPatterns:ImmutableRef;
  principal: ScopedId<'principal'>; sessionGeneration: Seq;
  policy: ImmutableRef; fidelity: ImmutableRef; presence?: RecordRef;
  deadline: Instant; wonAt: Instant;
}
interface IssuanceKey { scope: StoreScope; approval: Id<'approval'>;
  winningAnswer: Id<'approval-answer'>; ordinal: 1 }
interface IssuanceObligation {
  key: IssuanceKey; winner: ApprovalWinner; created: RecordRef;
  state: 'pending'|'issued'|'refused';
  scopeKind: 'once'|'run'|'standing'; expiresAt: Instant;
  result?: IssuanceResult; // iff terminal issuance state
}
type IssuanceResult =
  {kind:'issued'; key:IssuanceKey; committed:RecordRef; decision:RecordRef;
   authorization:AuthorizationRef; grant?:ScopedId<'grant'>; scope:ImmutableRef}
  | {kind:'refused'; key:IssuanceKey; committed:RecordRef; reason:Reason};
interface ApprovalIssuancePort {
  answer(op:OperationRef, submission:ApprovalSubmission):Promise<ControlOutcome>;
  lookup(key:IssuanceKey):Promise<IssuanceObligation|ScopedNotVisible>;
  continue(key:IssuanceKey):Promise<IssuanceResult|DurablePending>;
  consume(key:IssuanceKey, exact:{effect:EffectRef; intent:RecordRef;
    args:ContentDigest; requirements:Digest; authorization:AuthorizationRef;
    generation:GenerationTuple; dispatchMarker:ImmutableRef}):Promise<ControlOutcome>;
}
```

The generated answer ID is unique within the qualified approval and sealed inside its winning CAS. The issuance identity is the full qualified `(approval, winningAnswer, ordinal=1)` tuple, not a truncated hash, timestamp, transport request ID or caller-selected alternative. Repeated same operation and verified full request commitment finds the original receipt **before mutable run checks**, after current authentication/disclosure. A different payload under that ID conflicts. Competing operations cannot create another winner or issuance key. Public accepted receipts return the winner/key and issuance status; `accepted` means the answer was durably accepted. Pending issuance is never a permit.

**Three durable boundaries.** A: serialize pending approval against expiry/cancel/terminality; validate eligibility, current principal/session, bound preview, offered scope and fresh presence where required; atomically commit winning answer, answer-operation receipt, consumed presence nonce and one pending issuance obligation. A valid deny commits its answer and receipt with a final denial and **no issuance obligation**. Invalid submissions consume neither approval nor presence challenge; their bounded audit cannot accidentally resolve pending. B: under the same authority serialization domain, re-read the exact winner, current authority/generation, original deadline, current floor/forbid/fidelity/enforcement and unexpired bounded scope. For run/standing issuance, verify selected normalized scope contains the exact requirement and is contained by the matched ask grant at its recorded revision; atomically create the unique grant, a new immutable grant-set revision with the selected scope carved from that ask grant by its `except` entry, and the decision/issued-result pointer. A conflicting revision is revalidated under the same issuance key, never retried as a new scope choice. Once issuance has no persistent widening/carve. Commit either that exact result or the immutable refusal; grant, except mutation and result are indivisible and cannot duplicate on retry. The returned authorization and grant refer to that issuance key and winning answer. C: immediately before dispatch, check the actual effect/intent/arguments/requirements, current generation tuple, budget and placement; atomically consume the once authorization and commit the exact dispatch marker. No external action precedes C. Run/standing grants may authorize only their bounded policy scope; **each** resulting dispatch still has its own unique decision/authorization and marker, never reuse the approval's once token.

These boundaries may use one physical transactional journal with logical owner streams, or a proven equivalent outbox/conditional-append primitive. A read projection is not an authoritative second copy. If cross-stream writes are not atomic, the authority journal's committed record is authoritative and run projections refer to it; the driver cannot dispatch until the durable join is visible and verified. No requirement to append to a terminal subject is introduced. Cancellation/terminality and boundary B/C eligibility must share a guard that cannot accept a stale pre-terminal view. A post-terminal control stream may record refusal/reconciliation only; it cannot issue the old run new authority.

| Race or failure | Durable outcome and permitted recovery |
|---|---|
| Crash before A commits | No winner or receipt exists; same-ID retry can compete only while still pending/current/unexpired. Absence without a fence does not prove a delayed request cannot commit. |
| Crash after A, before B | The answer receipt and one pending obligation survive; bounded recovery continues the same key, without asking again or calling the tool. |
| Lost A acknowledgement; same-ID retry | Return currently authorized original receipt and same key. Terminality may change issuance/dispatch outcome, never rewrite accepted answer as unaccepted. |
| Competing valid answer | One serialized winner. Others get authorized `already_resolved`; unauthorized readers learn no existence/result. |
| Expiry/revoke/cancel/terminal wins before A | No positive winner. Serialize a typed final refusal/expiry/cancel state; malformed or stale submissions alone leave pending. |
| Expiry/revoke/cancel/terminal after A before B | B records final issuance refusal for that key. The accepted answer remains historical; no late grant. |
| Deny wins | Final denial, no grant, no pending positive continuation, no dispatch. |
| B storage/issuer failure | Atomic rollback leaves pending; retry only the same key within bound. Unsupported primitive refuses admission; permanent failure records final refusal when durable storage is available. |
| B committed, acknowledgement lost | Lookup the same key; return the same grant/decision/authorization or refusal. Never mint a replacement identity on timeout. |
| Authority expires/revokes after B | C refuses and records the narrowed state; issued history survives. A positive answer and prior issuance never override current checks. |
| Crash before C | If no marker/consumption committed, revalidate and attempt C under the same exact identity; authoritative lookup/fencing must exclude delayed commits before asserting non-use. |
| Crash after C, before/during send | Once use remains consumed. Dispatch outcome is unknown until authoritative effect evidence or an admitted target-idempotency/recovery rule settles it; no automatic replenishment/reissue. |
| Acknowledgement of external dispatch lost | Reconcile the exact dispatch/effect identity and key. Provider acceptance, actual completion and compute stop are different facts; neither a timeout nor local parent death proves absence. |

```mermaid
stateDiagram-v2
  [*] --> PendingApproval
  PendingApproval --> PendingApproval: invalid submission
  PendingApproval --> Denied: valid deny or expiry or cancel
  PendingApproval --> IssuancePending: atomic winner receipt obligation
  IssuancePending --> Issued: atomic unique grant and decision
  IssuancePending --> Refused: current guard fails
  Issued --> UseRefused: revoke expiry terminal or changed binding
  Issued --> Consumed: current guarded marker commit
  Consumed --> OutcomeKnown: observed effect result
  Consumed --> OutcomeUnknown: crash or acknowledgement lost
  OutcomeUnknown --> OutcomeKnown: scoped authoritative reconciliation
  OutcomeUnknown --> Held: insufficient proof
```

**Issuance versus use state.** Boundary B's issued/refused result is immutable. A later `use-refused`, `revoked`, `consumed`, `outcome-unknown` or reconciled outcome is a separately appended `AuthorizationUseReceipt` keyed by issuance plus exact effect/attempt; it never overwrites the issuance obligation/result. Revoke invalidates future use even if a receipt cannot presently be disclosed. The diagram's UseRefused is this use state, not a rewritten B refusal.

**Data/events and compatibility.** Preserve `authority.approval.resolved`, `authority.grant.issued`, `authority.decision.recorded` and effect dispatch/settlement identities. New versioned payloads bind winner/key/receipt/intent/scope. The corrected event inventory chooses exact `authority.issuance.pending`, `authority.issuance.issued`, `authority.issuance.refused` and `authority.authorization.use_refused` facts. Pending carries the full winner/key/receipt/obligation binding; issued carries the immutable key/grant/decision/authorization result; refused carries key/current guard/reason; use_refused carries key/authorization/effect/attempt/current generation and typed refusal without mutating issuance. `effects.effect.dispatched` carries the atomically consumed authorization/key and exact marker. Existing `authority.grant.revoked` retains revocation linkage; effect settlement/recovery records carry unknown/resolved outcomes. No generic operation receipt substitutes for these exact entries. Old immutable records remain old-version history; an import lacking a provable winner/issuance join is display-only and cannot recover/mint authority. It may be resolved through a new explicitly authorized operation, never guessed from an `approved:true` boolean. Unknown required variants fail closed.

**Adoption, resources and evidence.** A foreign loop injects the authority journal, authenticated mediator and effect-marker transaction without kernel or server. Producers are the mediator and authority recovery worker; consumers are effect driver, audit readers and authorized UI. Persist finite pending entries, bounded previews, finite retry/expiry and protected reconciliation capacity. Retain winning identity and anti-reuse tombstones at least while an authorization/unknown dispatch can remain relevant; no expiry horizon silently permits a second winner. **Engineered** here; **fixture-verified** requires every table cell with an independent journal/effect oracle, including cross-stream failure and concurrent revoke; **live-executed** requires actual crash/restart and admitted backend/target evidence; **public** requires the exact exported profile and independent adopter. C0 round1 for basic durable approval, C1 round2 for public mediation/routine reviewer and once-egress extension after conformance. Supports theses T1/T2/T6/T7; weakens T10's simplicity claim by making the durable obligation explicit. This qualifies original ARCH-202/205/209; it emits no renumbered requirement.

<a id="verification-evidence"></a>
## 3. Verification evidence, distinct exceptions and compatibility

S6 §§4/7.4 supplies nine exact evidence kinds. The parent's eight-kind illustration silently widened three names and lost `floor-exception`; generic `details:Json` did not preserve that contract. The corrected `verification-evidence@2` retains **integrity, registry-signature, provenance, malware-feed, vulnerability-feed, release-age, licence, floor-exception, review**, with the five existing results **pass, fail, absent, stale, unavailable**. Collector identity/version and collected-at remain explicit, alongside exact subject kind/name/version/artifact digest/target. A subject digest alone does not replace those dimensions. Manifest signing evidence and provenance-absence waiver are separate typed records referenced by the relevant review/evaluation, never aliases for registry signatures or floor exceptions.

```ts
type ArtifactRole = 'package'|'skill'|'plugin'|'dependency'|'native-helper';
type ExecutableArtifact =
  {kind:'registry-package'; role:ArtifactRole; name:string; version:string;
   registry:ImmutableRef; target:ImmutableRef; transport:ImmutableRef;
   registryIntegrity:ImmutableRef; installedTree:ImmutableRef; closure:ImmutableRef}
  | {kind:'git-tree'; role:'skill'|'plugin'|'dependency'; name:string; version?:string;
     repository:ImmutableRef; exactCommit:ImmutableRef; tree:ImmutableRef;
     target:ImmutableRef; closure:ImmutableRef}
  | {kind:'local-tree'; role:'skill'|'plugin'|'dependency'; name:string; version?:string;
     source:ImmutableRef; tree:ImmutableRef; target:ImmutableRef; closure:ImmutableRef}
  | {kind:'packed-package'; role:'package'; name:string; version?:string;
     source: {kind:'git'; repository:ImmutableRef; exactCommit:ImmutableRef; tree:ImmutableRef}
           | {kind:'local'; source:ImmutableRef; tree:ImmutableRef};
     transport:ImmutableRef; installedTree:ImmutableRef; target:ImmutableRef;
     closure:ImmutableRef; artifactDigest:ImmutableRef; implDigest:ImmutableRef}
  | {kind:'native-build'; role:'native-helper'|'dependency'; name:string; version?:string;
     build:ImmutableRef; binary:ImmutableRef; target:ImmutableRef;
     installedTree:ImmutableRef; inputClosure:ImmutableRef; closure:ImmutableRef};
// Packed local/Git packages additionally bind exact packed transport + tree/closure;
// version is optional when the accepted source has none; implDigest=artifactDigest
// for the locally packed build. No registry integrity/signature is fabricated.
type ExactArtifact = ExecutableArtifact
  | {kind:'mcp-stdio'; configuredId:ScopedId<'mcp-server'>;
     executable:ExecutableArtifact; executableDigest:ImmutableRef;
     argvBinding:ImmutableRef; environmentBinding:ImmutableRef; target:ImmutableRef};
type VerificationSubject = ExactArtifact
  | {kind:'remote-service'; configuredId:ScopedId<'remote-service'>;
     origin:ImmutableRef; tlsServerName:ImmutableRef; issuer?:ImmutableRef;
     protocol:SchemaRef; credentialAudience:ImmutableRef};
type EvidenceObservation<D,F> =
  {result:'pass'; observed:D; checkedAt:Instant}
  | {result:'fail'; observed:F; checkedAt:Instant}
  | {result:'stale'; lastObserved:{result:'pass'; observed:D}|{result:'fail'; observed:F}; lastCollectedAt:Instant;
      freshnessPolicy:ImmutableRef; evaluatedAt:Instant; reason:Reason}
  | {result:'absent'; checkedIdentity:ImmutableRef; absenceProof:ImmutableRef;
      reason:Reason; lastKnown?:ImmutableRef}
  | {result:'unavailable'; attemptedIdentity:ImmutableRef; failure:Reason;
      attemptedAt:Instant; lastKnown?:ImmutableRef};
interface EvidenceBase<K extends string,D,F,S extends VerificationSubject=ExactArtifact> {
  schema:SchemaRef; kind:K; subject:S;
  collector:{name:string; version:string; implementation:ImmutableRef};
  collectedAt:Instant; receipt:ImmutableRef; observation:EvidenceObservation<D,F>;
}
type IntegrityFailure = {reason:'digest-mismatch'; expected:ImmutableRef; observed:ImmutableRef;
  layer:'transport'|'installed-tree'|'closure'} | {reason:'malformed-digest'; raw:ImmutableRef};
type SignatureFailure = {reason:'malformed-signature'; raw:ImmutableRef; decodeFailure:Reason;
  signer:{state:'unreadable'}} | {reason:'invalid-signature'|'untrusted-signer'|'wrong-subject';
  raw:ImmutableRef; signer:{state:'parsed'; identity:ImmutableRef}|{state:'invalid'; raw:ImmutableRef};
  expectedSubject:ImmutableRef; verification:ImmutableRef};
type ProvenanceFailure = {reason:'malformed'|'wrong-builder'|'wrong-source'|'wrong-workflow'|'invalid-proof';
  raw:ImmutableRef; expectations:ImmutableRef; known:Partial<{builder:ImmutableRef;
  source:ImmutableRef; workflow:ImmutableRef; parameters:ImmutableRef}>; verification:ImmutableRef};
type FeedFailure = {reason:'hit'; feed:ImmutableRef; snapshot:ImmutableRef; queriedClosure:ImmutableRef;
  findings:ImmutableRef[]} | {reason:'malformed-feed'|'invalid-feed-signature'|'wrong-query-scope';
  raw:ImmutableRef; expectedFeed:ImmutableRef; verification:ImmutableRef};
type AgeFailure = {reason:'too-young'; publishedAt:Instant; evaluatedAt:Instant;
  authenticatedTimestamp:ImmutableRef; elapsedSeconds:SafeUInt; requiredAgeSeconds:604800}
  | {reason:'future-timestamp'; publishedAt:Instant; evaluatedAt:Instant;
     authenticatedTimestamp:ImmutableRef; requiredAgeSeconds:604800}
  | {reason:'conflicting-timestamps'|'malformed-timestamp'|'unauthenticated-timestamp';
     raw:ImmutableRef[]; evaluatedAt:Instant; requiredAgeSeconds:604800};
type LicenceFailure = {reason:'unknown-rights'|'denied-expression'|'unmet-obligation'|'wrong-scope';
  fileSet:ImmutableRef; rawExpressions:ImmutableRef; scope:DistributionScope;
  review:ImmutableRef; knownObligations:ImmutableRef[]};
type ReviewFailure = {reason:'expired'|'revoked'|'wrong-subject'|'invalid-authority'|'invalid-signature';
  record:ImmutableRef; verification:ImmutableRef};
type VerificationEvidenceV2 =
  | EvidenceBase<'integrity',{expected:ImmutableRef; observed:ImmutableRef;
      layer:'transport'|'installed-tree'|'closure'; verifier:ImmutableRef},IntegrityFailure>
  | EvidenceBase<'registry-signature',{registry:ImmutableRef; signedSubject:ImmutableRef;
      signer:ImmutableRef; signature:ImmutableRef; roots:ImmutableRef; verifier:ImmutableRef},SignatureFailure>
  | EvidenceBase<'provenance',{attestation?:ImmutableRef; expected:ImmutableRef;
      observedBuilder?:ImmutableRef; observedSource?:ImmutableRef;
      observedWorkflow?:ImmutableRef; parameters?:ImmutableRef; verification:ImmutableRef},ProvenanceFailure>
  | EvidenceBase<'malware-feed',{feed:ImmutableRef; snapshot:ImmutableRef;
      publishedAt:Instant; evaluatedAt:Instant; maxAgeSeconds:SafeUInt;
      queriedClosure:ImmutableRef; malwareHits:ImmutableRef[]},FeedFailure>
  | EvidenceBase<'vulnerability-feed',{feed:ImmutableRef; snapshot:ImmutableRef;
      publishedAt:Instant; evaluatedAt:Instant; queriedClosure:ImmutableRef;
      advisories:ImmutableRef[]; reachabilityReview?:ReviewBinding},FeedFailure>
  | EvidenceBase<'release-age',{publishedAt:Instant; authenticatedTimestamp:ImmutableRef;
      evaluatedAt:Instant; requiredAgeSeconds:604800; elapsedSeconds:SafeUInt},AgeFailure>
  | EvidenceBase<'licence',{fileSet:ImmutableRef; rawExpressions:ImmutableRef;
      primaryTexts:ImmutableRef[]; selectedExpression:ImmutableRef;
      scope:DistributionScope; decision:ImmutableRef; obligations:ImmutableRef[]},LicenceFailure>
  | EvidenceBase<'floor-exception',SecurityFloorException,ReviewFailure>
  | EvidenceBase<'review',{review:ReviewBinding; subjectOfReview:ImmutableRef;
      conclusion:ImmutableRef; limitation:ContentRef},ReviewFailure,VerificationSubject>;
interface ReviewBinding {
  id:ScopedId<'review'>; decision:RecordRef; operation:OperationRef;
  principal:ScopedId<'principal'>; currentAuthority:RecordRef;
  policy:ImmutableRef; scope:ImmutableRef; rationale:ContentRef;
  evidence:ImmutableRef[]; issuedAt:Instant; expiresAt:Instant;
  revocationDomain:ScopedId<'review-revocations'>; generation:Seq;
}
interface SecurityFloorException {
  schema:'security-floor-exception@2'; id:ScopedId<'floor-exception'>;
  subject:ExactArtifact; review:ReviewBinding; presence:RecordRef;
  independentAdvisory:ImmutableRef; fixedVersion:string|{exactRevision:ImmutableRef}; releaseNotes:ImmutableRef;
  integrity:ImmutableRef; registrySignature:ImmutableRef;
  unchangedProvenanceExpectations:ImmutableRef; provenance:ImmutableRef;
  capabilitySummary:ImmutableRef; normalFloorAt:Instant;
  expiresAt:Instant; // no later than normalFloorAt and review scope expiry
}
interface ProvenanceAbsenceWaiver {
  schema:'provenance-absence-waiver@1'; id:ScopedId<'provenance-waiver'>;
  subject:ExactArtifact; review:ReviewBinding; presence:RecordRef;
  expectedProvenance:ImmutableRef; absenceEvidence:ImmutableRef;
  reason:ContentRef; replacementPlan:ImmutableRef; recheckAt:Instant;
  allowedMissingAttestations:ImmutableRef[]; expiresAt:Instant;
  signedEnvelope:VerifiedWaiverSignature;
}
interface VerifiedWaiverSignature {
  exactWaiverBytes:ImmutableRef; encoding:SchemaRef; payloadDigest:Digest;
  signatureBytes:ImmutableRef; signer:ScopedId<'principal'>; signingKey:ImmutableRef;
  signingPurpose:'provenance-absence-waiver'; issuer:ImmutableRef;
  verification:{verifier:ImmutableRef; trustBinding:ImmutableRef; checkedAt:Instant;
    decision:RecordRef; result:'valid'};
}
interface ManifestSignatureEvidence {
  manifestBytes:ImmutableRef; signatureBundle:ImmutableRef; expectedIssuer:ImmutableRef;
  expectedWorkflow:ImmutableRef; expectedBuilder:ImmutableRef;
  root:ImmutableRef; rootEpoch:Seq; revocations:ImmutableRef; checkedAt:Instant;
}
```

These are structural joins over the accepted S6/L3/L4 contracts, not a new verification engine. A review's binding covers its exact record contents, scope, reason/evidence, decision and expiry; the author cannot substitute a different subject or policy after approval. Artifact-only evidence kinds never fabricate a tree/archive/version for an HTTP MCP endpoint. Remote identity is the exact origin/TLS/OAuth-issuer/protocol tuple and reviewed service evidence; unsupported artifact checks are explicitly not applicable under the selected policy, never recorded as pass. Git/local skill/plugin identities use exact revision/tree and retain optional original version metadata. Required package/version and manifest membership fields apply only to the artifact profile that supplies them. A missing/failed collector writes its own bounded receipt and known subject binding with absent/unavailable reason; it cannot fabricate observed signatures, snapshots or timestamps. Stale retains actual last-known evidence and evaluated freshness. An invalid signature may be an observed fail with actual invalid signature evidence. Missing release time records absent or unavailable according to the actual collector result; authenticated future, malformed or contradictory time records the typed fail branch and holds; it never creates nonnegative elapsedSeconds or a fake timestamp. The wrapper checks current reviewer authority/revocations at decision use, authenticated evidence identities, collection/freshness at one explicit instant and exact policy scope before calling **`evaluate(evidence, policy)`**. No clock/network/environment enters the pure evaluator. `consent` remains a verdict requiring action, `held` remains the operational state while requirements are unmet, and neither is permit. A project-distribution policy and an operator-extension policy are separate identities: L3's current feed gate does not silently replace S6's explicitly recorded already-admitted/offline posture.

The waiver signature covers the exact canonical payload bytes excluding its signature envelope, with an explicit encoding and digest; it binds the full subject, review/decision, missing-attestation set, reason, replacement plan, recheck and expiry. Verify signer purpose/current authority and key revocation at use. A presence receipt or manifest signature is not this signed waiver. Malformed/invalid waiver bytes are retained as failed review evidence and never construct a valid `ProvenanceAbsenceWaiver`. The artifact union prohibits unrelated identity combinations; a registry package cannot omit transport/integrity/installed closure and a stdio server cannot omit executable identity. `Partial` in a failed provenance observation records only fields actually parsed; it cannot supply a pass or current admission.

A floor exception changes only the release-age predicate for the exact security fix. It requires unchanged provenance expectations and exact integrity/signature/provenance evidence, independent advisory and reviewed release notes. A provenance waiver permits only its explicitly missing attestation(s), with reviewed reason and replacement plan; it does not make invalid provenance valid, waive the age floor, authorize a changed builder or erase a malware result. If a young artifact also lacks required provenance, each independently required record must be valid, and the stricter floor-exception prerequisites still apply: a waiver alone cannot satisfy a requirement for a passed unchanged-expectations provenance check. Changed capabilities need re-consent; changed bytes/version/target/closure invalidate the exact review. Revoked or expired reviews cannot authorize a new decision. Reaching the normal age removes the need for the age exception after normal reevaluation, not its historical expiry or the remaining evidence duties.

| Historical value or representation | Versioned correction and loss rule |
|---|---|
| S6 nine-kind `VerificationEvidence` | Preserve kinds/result/collector/subject and every detail field; add typed projections only when validated. Keep original encoding/digest. Missing new required identity is `unavailable`/held, not an invented value. |
| Parent `signature` | Ambiguous. Map to `registry-signature` only with original registry signature context and required bindings; map a manifest signature to the separate manifest record only with exact bytes/root evidence. Otherwise retain legacy value as uninterpreted evidence and refuse authority-bearing use. |
| Parent `malware`, `vulnerability` | Map to exact feed variants only with source feed/snapshot/query/evaluation evidence; a free-text review is not a feed. Preserve original label and migration receipt. |
| Parent omitted `floor-exception` | Restore the exact source variant and typed record. Do not infer an exception from prose, a release-age pass or generic review. |
| Parent `subject:ImmutableRef`, generic details | Carry original bytes and derive exact artifact+collector fields only from read, authenticated evidence. Do not synthesize version/target/collector or collapse transport/tree identity. |
| S6 record `status:'active'` vs parent `AdmissionState:'admitted'` | Distinct domains: immutable admission decision, current record lifecycle and operational flow. A versioned projection maps active to admitted only for the same exact accepted record with current validity; proposed/held/loaded are flow states, never substitutes for active authority. Superseded pinned-resume eligibility remains separate from revocation. |

**Failure/recovery and standalone use.** Collectors produce bounded immutable evidence; a standalone build pipeline or extension host supplies a bundle and policy with no kernel/server. Invalid required signature, timestamp, stale required feed, contradictory identity or missing typed exception holds/refuses; retry recollects an exact new bundle without editing old decisions. Sensitive reviewer text is encrypted from first write under separate custody. Alternative generic evidence bags are retained only as legacy data because they cannot enforce exhaustive variant distinctions. Resource limits cover artifact/closure counts, evidence bytes, collection concurrency, freshness and review life; no unbounded live polling is implied. **Engineered** here; **fixture-verified** requires every union variant, all silent-renaming negatives, cross-subject/expired/revoked exception cases and deterministic evaluator reproduction; **live-executed/public** require actual admitted collector, artifact and target evidence. C0 round1 release/extension core; optional ecosystem policies follow their owning tier. Supports T2/T6/T7, weakens T10 review simplicity; no new live fact. This qualifies ARCH-207/208 and retains the accepted original source requirements.

<a id="release-actions"></a>
## 4. Publication, distribution tags, signing and roots

The current FND-L4-013 register qualification, read as historical accepted evidence, requires independent publication/tag permission and an exact supported tool/workflow profile. Its dated npm version claims are **not refreshed facts in this repair**. X5 refreshes provider conditions; X3 chooses the concrete distribution profile; X4 executes only separately authorized fixtures/live release work. L4 §§2–4 separates the pure plan, evidence/admission, signing, publication and incident recovery. This correction gives each its own authority-bearing action. A signed manifest does not permit a registry write; OIDC publication does not imply tag management; root recovery quorum does not grant runtime capability.

```ts
type ReleaseAction = 'stage'|'publish'|'tag-set'|'tag-remove'
  |'deprecate'|'manifest-sign'|'root-rotate'|'release-revoke';
interface ReleaseToolProfile {
  schema:SchemaRef; id:ImmutableRef; action:ReleaseAction;
  toolClosure:ImmutableRef; version:string; runtimeClosure:ImmutableRef;
  providerProfile:ImmutableRef; sourceRevision:ImmutableRef;
  workflowRevision:ImmutableRef; workflowIdentity:ImmutableRef;
  environment:ImmutableRef; authMode:'oidc'|'operator-mfa-bootstrap'|'offline-quorum';
  admittedPermissions:ImmutableRef; currentPolicy:ImmutableRef;
  conformance:ImmutableRef; providerReadout:ImmutableRef; expiresAt:Instant;
}
interface ReleaseActionBase {
  operation:OperationRef; sourceRevision:ImmutableRef; workflowRevision:ImmutableRef;
  policy:ImmutableRef; revocationSnapshot:ImmutableRef; tool:ReleaseToolProfile;
  principalDecision:RecordRef; generation:GenerationTuple; expiresAt:Instant;
}
interface SignedReleaseSubject {
  subject:ExactArtifact; releaseIntent:ImmutableRef; manifestBytes:ImmutableRef;
  signingIdentity:ImmutableRef; root:ImmutableRef; rootEpoch:Seq;
}
type ReleaseActionBinding = ReleaseActionBase & (
  {action:'stage'|'publish'; release:SignedReleaseSubject;
    registry:ImmutableRef; package:string; version:string}
  | {action:'tag-set'; release:SignedReleaseSubject; registry:ImmutableRef;
     package:string; tag:string; expectedTarget:ImmutableRef|null;
     nextTarget:{version:string; artifact:ImmutableRef}}
  | {action:'tag-remove'; registry:ImmutableRef; package:string; tag:string;
     expectedTarget:{version:string; artifact:ImmutableRef}; nextTarget:null;
     incidentOrPlan:ImmutableRef}
  | {action:'deprecate'; registry:ImmutableRef; package:string;
     exactVersions:ImmutableRef; notice:ContentRef; incidentOrPlan:ImmutableRef}
  | {action:'manifest-sign'; releaseIntent:ImmutableRef; manifestBytes:ImmutableRef;
     signingIdentity:ImmutableRef; root:ImmutableRef; rootEpoch:Seq}
  | {action:'root-rotate'; oldRoot:ImmutableRef; oldEpoch:Seq;
     newRoot:ImmutableRef; newEpoch:Seq; recoveryPolicy:ImmutableRef;
     mode:{kind:'continuity'; oldQuorum:ImmutableRef; newQuorum:ImmutableRef;
       overlap:ImmutableRef}
       |{kind:'compromised-root-recovery'; outOfBandOperatorDecision:ImmutableRef;
         independentRecoveryEvidence:ImmutableRef; consumerRebootstrap:ImmutableRef;
         continuity:false}}
  | {action:'release-revoke'; subject:
       {kind:'artifact'; artifact:ExactArtifact; manifest:ImmutableRef}
       |{kind:'signing-identity'; identity:ImmutableRef; affectedInterval:ImmutableRef}
       |{kind:'root'; root:ImmutableRef; epoch:Seq};
     incident:ImmutableRef; quorumDecision:ImmutableRef; effectiveAt:Instant});
type ReleaseActionState = 'intended'|'attempted'|'reconciled-applied'
  |'reconciled-not-applied'|'unknown'|'refused';
interface ReleaseActionReceipt {
  binding:ReleaseActionBinding; state:ReleaseActionState; record:RecordRef;
  providerOperation?:string; actualArtifact?:ImmutableRef; actualTagTarget?:ImmutableRef|null;
  reconciliation:ImmutableRef[]; residual:Reason[];
}
interface ReleaseActions {
  intend(binding:ReleaseActionBinding):Promise<ControlOutcome>;
  lookup(operation:OperationRef):Promise<ReleaseActionReceipt|ScopedNotVisible>;
  attempt(operation:OperationRef):Promise<ReleaseActionReceipt>;
  reconcile(operation:OperationRef, evidence:ImmutableRef[]):Promise<ReleaseActionReceipt>;
}
```

**Exact action profiles.** `stage` is admitted only where the selected provider exposes that action; it is not an implicit publish permission. `publish` authorizes exact immutable package/version/artifact bytes under its OIDC workflow profile, with no long-lived-token fallback. First real publication may instead use a separately admitted operator MFA bootstrap under explicit operator instruction; that is a different profile, never silent fallback or a placeholder reservation. `tag-set` and `tag-remove` require their own exact permission and admitted CLI/provider behavior, target version/digest, current observed old tag and intended new state. Moving `next`/`beta`/`latest` is an external mutable effect, not merely a signed manifest field. `deprecate` is a separate reviewed registry metadata effect. `manifest-sign` binds exact UTF-8 bytes, signer/issuer/workflow/builder and current root epoch; a parsed/reformatted equivalent is different bytes. `root-rotate` binds old/new roots and epochs, two-of-three separately controlled old/new quorum where the L4 policy requires it, overlap and revocation transition; bootstrap/out-of-band recovery is independently authorized. `release-revoke` records exact artifact or compromised-identity/time-interval scope and signed incident decision. Tag removal/deprecation may follow it only under their own current actions.

**Ordering and recovery.** The pure planner creates an immutable intent with package/API/behavior/schema/target reports and separate tested-train identity. Evidence and the two typed exception records feed exact artifact admission. Manifest signing precedes publication eligibility. Intended action + verified full request commitment + current principal decision + finite reconciliation reserve commit before external work. An attempted marker commits the exact tool/auth/workflow/manifest/root/current authority binding before sending. Lost acknowledgement yields unknown. A reconciler uses an admitted read profile and verifies authoritative registry artifact digest/version or tag target against this precise intended result; a matching package name alone is not proof. It records observed state separately from proof that this operation caused it. A registry collision with different bytes is conflict/refusal, never overwrite or an automatic version bump.

Compromised-root recovery is the explicit L4 out-of-band operator decision and consumer rebootstrap branch. It cannot require or trust the compromised old quorum as its proof, and it never claims continuity. The analogous U5 local root replacement retains its checkpoint/reset disposition and cannot occur as a network fallback. Routine continuity rotation still requires both old and new thresholds. These are source-derived proposed governance records; O5 retains quorum/custodian-policy ratification and X4 the independent custody exercise.

Same operation ID returns its durable history; changed request conflicts. Internal dedupe does not promise provider idempotency. Publication's immutable package/version key prevents an admissible duplicate only under a verified exact-provider contract; tag updates are mutable and may be overwritten by another actor. If the provider lacks conditional update/idempotency support, the selected profile must serialize all admitted writers and prove the relevant target condition, or refuse automatic tag promotion. A read-then-write race is not CAS. Unknown tag outcome cannot authorize another mutation based on assumed absence. An authoritative positive observation can reconcile the target state while retaining uncertain causality; an absence observation permits retry only with proof that the old attempt cannot later apply or a provider-admitted exact idempotent operation. Otherwise hold for an explicitly reviewed recovery action under fresh authority. A retry never silently changes artifact, manifest, signing identity/epoch, workflow revision, tool version or tag target.

Authority revocation, expired decision/tool profile, changed source/workflow revision, stale required feeds/root metadata, altered artifact or notices, missing independent tag permission, unsupported tool/action, unproved target precondition, unknown prior attempt and missing protected reconciliation capacity each refuse **before dispatch**. A new root or policy does not rewrite an old receipt; it can block new use and require re-review. Builder, verifier, signer, publisher and root custodian are distinct roles; neither the package nor build job can self-select a weaker policy or access runtime secrets. The accepted Q-41 isolation and Q-48 first-write content obligations continue.

```mermaid
stateDiagram-v2
  [*] --> Planned
  Planned --> Held: missing compatibility or evidence
  Planned --> Admitted: exact evidence and independent review
  Admitted --> Signed: permitted exact manifest bytes
  Signed --> Intended: separate action authority and tool profile
  Intended --> Refused: current guard fails
  Intended --> Attempted: durable marker before external send
  Attempted --> Reconciled: authoritative exact result
  Attempted --> Unknown: ambiguous acknowledgement
  Unknown --> Reconciled: exact observed target with causality limits
  Unknown --> Held: delayed write cannot be excluded
  Reconciled --> Revoked: separately signed incident action
```

**Events, adoption and acceptance.** The complete corrected inventory includes all five L4 project-governance, four release-planning and seven release evidence/signing/publication events, with typed per-event payloads and a distinct project-audit control-stream domain. It also registers `release.action.intended`, `release.action.attempted`, `release.action.reconciled` and `release.action.refused`, each with its discriminated `ReleaseActionBinding` and exact `ReleaseActionReceipt` in [the canonical registry](X1r1_artifacts/canonical-event-registry.csv); a generic distribution namespace does not register them. Project decisions never mint runtime grants. A standalone package pipeline injects its own audit journal, artifact store and publisher; no agent run, model or Heniochos deployment is required. Exact manifest/root verification remains usable offline with explicitly pinned revocation freshness; offline evidence cannot impersonate a fresh online admission. Resources are bounded artifact matrix/evidence pages, finite action attempts, publication locks and reconciliation storage; human review/custody costs are unmeasured. **Engineered** here; **fixture-verified** requires publication-without-tag-permission, wrong tool/issuer/workflow/root/artifact, stale policy, competing tag writers, lost acknowledgement and no-idempotency refusal; **live-executed** requires actual permitted target publication/tag and independent recovery; **public** requires separately authorized release and consumer verification. C0 release infrastructure round1, later targets with their tiers. Supports T2/T6/T7; weakens T10 staffing/custody simplicity. ARCH-202/207/208 are only partial joins; accepted L4 release requirements remain the direct normative source, not the unrelated canary ARCH-224.

<a id="semantic-resolution"></a>
## 5. Semantic resolution, outcome fidelity and retained work

The corrected finding table contains one source-specific argument for each of the341 inherited contracts. Its `original_resolution` and `original_claim` preserve the old claim and mapping; the corrected anchors, contribution, scope disposition, requirement links and link arguments are separate columns. A requirement link claims only the named clause, never the entire incoming finding. Findings outside glossary/schema convergence say so and retain their original task. In particular, renderer/validator/parser selection, performance rankings, actual public installation, hosted behavior, accessibility and runtime evidence cannot be resolved by assigning a nearby type. The78 obligation rows retain the exact original question, evidence, readout, blocks and proposed owner/status;77 remain open. The47 question groups preserve each original group alongside a substantive proposed answer and remaining owner. The coordinator-only qualification CSVs begin with each exact parent-proposed row and append the qualification; they are not ordinary register proposals.

The additional audit corrected actual citation defects as well as meaning: experiment controller construction is E2:804–824; canary authority is the dated acceptance qualification; W4 standards deltas are metadata/changelog only; U6r1's historical190/40 and failed8/0/1 are retained alongside the later qualified199/40/37. U4's accepted correction is32768 outbound WebSocket messages, with128 belonging to internal/remote-control channels. W1 gives at-most-one child creation, not guaranteed creation. The research scorers remain four distinct families: categorical reference answers, citation-to-read/span validation, trace assertions, and rubric judging with optional blind pairwise comparison. A shared outcome schema is not a substitute for the fourth scorer or its public binder. P5 model-specific harness recommendations belong to exact profile behavior/provenance/debt, not the pure trust evaluator. The row-level files give the precise accepted-note and qualification anchors; these are derivations from those sources, not fresh third-party audits.

**Outcome repair.** K1:952–959 defines `Cause`; K6:208–257 supplies the complete scored-value and outcome shape. Parent `task` cannot silently stand for the wider participant-under-test category `subject`, and `operator` cannot disappear. The canonical overlay is:

```ts
type Cause = 'subject'|'infrastructure'|'instrument'|'policy'|'operator'|'unknown';
type ScoredAtom = number|boolean|{label:string}; // finite numbers; label belongs to scale
type ScoredValue = ScoredAtom|{metrics:Record<MetricId,ScoredAtom>};
type OutcomeTarget = {kind:'runtime-task'; snapshot:VerificationSnapshotRef}
 | {kind:'frozen-subject'; subject:QualifiedRun; frontier:EventRef;
    interval?:ClosedEventInterval; artifacts:ArtifactManifestRef;
    workspace?:SealedWorkspaceRef; verification?:VerificationSnapshotRef};
type ResultOutcome = {outcome:'scored'; value:ScoredValue; scale:ScaleRef}
 | {outcome:'not-scorable'; reason:NotScorableReason; cause:Cause}
 | {outcome:'errored'; reason:InstrumentError;
    cause:'instrument'|'infrastructure'|'unknown'};
interface OutcomeRecordV2 {
 schema:'heniochos/outcome@2'; id:OutcomeId; producer:OracleBinding;
 target:OutcomeTarget; task?:TaskContractRef; requirement?:RequirementId;
 attempt:AttemptRef; result:ResultOutcome; evidence:EvidenceRef[];
 observedScope:ScopeRef; coverage:CoverageRef; usage:UsageRef[]; committedAt:Instant;
 sourceProjection?:{source:ImmutableRef; sourceSchema:SchemaRef;
                   mapping:ImmutableRef; losses:ProjectionLoss[]};
}
```

A frozen subject needs no invented task contract. Preserve numeric, Boolean, categorical and multimetric values and their declared scale; never coerce to a pass bit. A validator supplies its own explicit threshold/label/assertion predicate. Initial validation is round1; retries and repairs consume the original total caps. Distinct required predicates cannot compensate for each other. `verification_unavailable` preserves K1's instrument terminal classification and attaches the original result cause separately, as K6:343 requires; it does not overwrite infrastructure/policy/unknown evidence.

Source E5 `ScoreBatch.errored{cause:'policy'}` remains readable in that source revision. Its explicit projection to this result is `not-scorable{cause:'policy', reason:<retained reason>}`, retaining the full original result reference and a declared category-change loss; it does not broaden K6's errored union. No score is created. Historical parent `task` maps to `subject` only when authenticated source evidence establishes that classification; otherwise preserve the raw value and yield `unknown` with a mapping gap. New writes use `subject` directly. Operator cancellation is preserved as `operator` and the separately predeclared E2 exclusion, not unknown/missing or zero. Subject-caused exhaustion/failure remains eligible for the independent task scorer when its instrument works; infrastructure/instrument/policy/unknown missingness and operator exclusion are counted distinctly. Native labels never outrank uncorrelated host evidence.

**Bounded closures.** FND-A3-001 closes only the unit/thesis/landscape label ambiguity under explicit qualification, not historical text or every ontology issue. OBS-A3-001 closes only the source-table rerun:314 rows comprise294 original rows plus20 accepted completion overlays. Responsibilities, not vendor product boundaries, map to the existing seven planes and Foundation/Surfaces. Workflow supersteps belong to Coordination, finite execution budgets to Run, context to Harness, derived trace/eval to Measurement, physical enforcement to Compute and principal decisions to Authority; client presentation belongs to Surfaces. Multiple assignments are legitimate. The preserved crosswalk and its independent recheck record every source row and overlay relation; no unused plane, runtime completeness or efficacy claim follows. The199 public identities,37 cases,284 mappings and all ten thesis labels remain frozen identities with their original evidence layers.

**Adoption and failure.** A standalone schema reviewer can consume the CSV/JSON resolution records without a kernel, database or provider. Producers are source-contract authors and this bounded derivation; consumers are X3 architecture, X4 independent evidence, X5 specifically routed refresh and O1 synthesis. A missing source/requirement join is a review failure, never an automatic route to a similarly named rule. Keep immutable originals and a new correction revision on retry. These are engineered artifacts; fixture/live/public labels require the actual original evidence. The finite source set and row IDs bound the work; the dataset adds no execution authority or product cost claim. It supports thesis T1's one logical ledger and T7's library of parts while weakening T10's simplicity until the joins are implemented and tested.

<a id="canonical-vocabulary"></a>
## 6. Canonical event and value census

The source census has72 rows, one per accepted source identity. It records the actual normative context read, included/migrated/excluded identities and a source-specific reason. Imported examples, protocol frame discriminators, payload paths, open string examples, human diagram labels and document/test metadata are explicitly distinguished. All444 parent event identities,193 value rows and36 migration rows remain immutable historical inputs. Corrected inventories add exact named entries and retain source-qualified local domains; a common type name does not merge unrelated meanings.

The event repair includes97 previously omitted active names, one explicitly deferred C2 effect-checkpoint name and eight repair facts (four issuance/use and four release-action facts). L4 contributes16 of the omissions: five project stewardship facts, four release-plan facts and seven distribution/signing/publication facts. Other omissions belong to skills, remote egress attachment, IFC guard/composition/defense, fleet queue/capacity/retry and budget windows, bundle/reproduction/integrity, optimizer search, distribution source/mirror, Python mapping/bridge, dependency/build evidence and deployment supervision. Each exact registration gives owner, allowed stream, body contract, source declaration and transition. Release action attempt/reconciliation facts additionally distinguish mutable tag operations from package publication; neither a namespace nor a wildcard registers an event.

The registry uses the following explicit observation notation. `Known<T>` is not a promise that T exists. It never relaxes a required successful source branch: an admitted/verified fact still requires the source-defined evidence. A failure fact may retain only bindings actually known at that stage. `Immutable<T>`/`TRef` names authenticated immutable bytes conforming to the exact source-owned T contract; it is not an untyped JSON escape hatch. New repair-derived fields are distinguished from the retained source declaration and never asserted to have existed in the accepted note.

```ts
type Known<T> = {state:'known'; value:T}
 | {state:'unavailable'; reason:Reason; lastKnown?:T}
 | {state:'not-applicable'; reason:Reason};
// Known<ApprovalDecision> unavailable never authorizes; missing collected data never means pass.
```

The bridge family uses the full L2:173–194 request/spec/frame contracts and the explicit following receipt projection, rather than requiring a successful process/result at every stage. `BridgeFrame<K,B>` means the source BridgeFrame narrowed to its matching kind/body, retaining its schema/minor/profile/operation/attempt/generation/sequence and clock-domain fields. `ReadyBody` remains the admitted profile's exact source-owned schema; no generic JSON completion is implied.

```ts
interface BridgeOperationBinding {
  deployment:DeploymentId; tenant:TenantId; store:StoreScope; run:QualifiedRun;
  parent?:QualifiedRun; experiment?:ExperimentRef; cell?:CellRef;
  trial?:TrialRef; scorer?:ScorerBinding; operation:OperationRef;
  requestDigest:Digest; attempt:AttemptRef; supervisorGeneration:Generation;
  placement:AdmittedPlacementRef; process:Known<ProcessRef>;
  producer:ProducerRef; profile:InteropProfileRef; schema:SchemaRevision;
  implementation:Digest; environment:Digest;
  hops:Immutable<SenderReceiverRouteCursorManifest>;
  originalCharge:Known<ChargeRef>;
}
interface BridgeReceipt {
  binding:BridgeOperationBinding; result:Known<EncryptedTypedArtifactRef>;
  exit:Known<ObservedExitStatus>; descendants:Known<ProcessManifestRef>;
  validPrefix:CoverageRef; sourceEffects:Immutable<EffectOutcomeManifest>;
  stop:Known<ScopedStopEvidence>; accounting:Known<AccountingReceiptRef>;
  holds:Immutable<UnresolvedFundingManifest>;
}
interface AggregateCostObservation {
  observation:EventRef; scope:UsageScope|AccountScope;
  reported:Value<Money>; estimated:Value<Money>; billing?:Value<Money>;
  usage:EventRef[]; priceTable?:Digest; route?:RouteIdentity;
  rateComponents:PriceComponent[]; coverage:CostRecord['coverage'];
  sourceService:Known<CostRecord['service']>;
  sourceEnforcement:Known<EventRef>; raw:EvidenceRef;
  attribution:'aggregate-unmatched'|'account-fee-unattributed';
}
```

Bridge admission fixes the request/attempt before dispatch; started requires an actual process and original charge, ready requires its actual ready frame, failed may have no process/result/diagnostics, and stop/settlement retains explicit unknown descendant/effect/accounting state. Aggregate cost retains source money/currency/valuation and coverage without inventing a call or source enforcement receipt; it cannot post an additional charge before canonical reconciliation. A source service label, when actually supplied, stays attached without becoming proof of one call or free service.

All registered new bodies carry the qualified stream/event identity and explicit schema revision. Source-owned payloads remain full source contracts: required fields are not discarded merely because the repair's identity/current-authority overlay adds fields. Captured content stays referenced and first-write encrypted; event metadata never embeds previews, secret bytes or signing key material. Controller/control streams identify their actual purpose and current principal authority. Closed subject/scoring streams cannot receive later publication, accounting, revocation or reconciliation writes; those use separately admitted surviving control/recovery streams with exact source links. Ephemeral model/sandbox deltas remain ephemeral and do not acquire committed sequence numbers.

The two historical `sandbox.exec.started/completed` identities now have explicit projection-only status: S2:552 uses the ordinary R3 effect lifecycle and no additional native durable per-exec facts. Derive compatibility views only from exact dispatch/settle references; never add another committed sequence or charge. R1's earlier proposal remains preserved, with loss explicit for historical records lacking the exact effect join.

**Value scope and migrations.** The complete declaration inventory retains source location, declaring type/field, exact declaration and disposition. It covers both literal branches and contextual tables; lifecycle diagrams are preserved separately as semantic transition sources, not converted automatically into global enums. The following shared conflicts are resolved explicitly in the migration artifact:

- S6 evidence uses its nine original kinds. Parent aliases `signature`, `malware`, `vulnerability` are historical projections only, requiring exact evidence/schema bindings to recover the narrower source variant. A generic signature cannot become a registry signature, and missing floor-exception data cannot be fabricated.
- Admission record status remains `active|superseded|revoked|quarantined`. The operational phases proposed/held/admitted/loaded are a different domain; `admitted` does not replace source status `active`. Routine supersession permits only previously bound pinned resumes under current checks; revocation never does.
- Three ledger evidence origins remain mediated/reported/reconstructed. H1 `inferred` compaction and turn boundaries are retained as source history and projected to **reconstructed** plus explicit `detectedBy: heuristic` and scope. An explicit participant boundary remains reported. K2’s earlier reported-plus-heuristic illustration receives the same versioned reconstructed projection when the fact was inferred rather than stated; preserve its raw original origin and detector. This follows the A3:573/R2:379 distinction between participant statement and after-the-fact derivation, while H3:454–456 requires only the three existing origins. Neither path becomes mediated. Display-level native/unknown is a separate view domain. H1 host mechanism egress and H3 broker refer to the egress enforcement component only where the exact mechanism binding agrees; raw source value is retained.
- K2 source `instructions_changed` is the canonical edit reason. Parent `instruction_change` is a versioned historical alias with exact field mapping. K1 prose `truncated-arguments` maps to K3 rejection `truncated_arguments` only in that rejection field; K1 diagnostic `unknown_stop_reason` is not a new K4 ModelErrorClass.
- U1's `proc` handle and ended live-handle state extend K2 explicitly. TTL request/price grammar widens to numeric minutes/hours or provider; an observed unknown TTL remains an observation sentinel, never a valid requested TTL. Tool deferral unknown is a capability fact distinct from a request choice.
- H1/K4 usage projects to T3 with explicit scope, source epoch, accumulation, coverage, purpose and field provenance; per-session aggregates never invent attempt/charge identity. Disjoint cache/reasoning/iteration partitions and actual overrun are retained. Missing, unavailable, suspect and declared-free values remain distinct.
- S4's new reflection value belongs to versioned **revocation cause**, not decision Basis. Resolution deciders include deadline/resume-invalidated; answer submitters do not acquire those actor classes. `proposals` extends state.write.store explicitly. Principal actions remain disjoint from run capabilities, including trust and release actions. Pipeline `improve.suspend` is authorized tightening, not blanket principal impersonation.
- H3's six governance refusals register under `hosting/<code>` with source `_hosted_<code>` aliases retained; `unknown_bound` refusal and `bound_unknown` annotation stay distinct. All41 annotation codes retain per-rule scope, evidence, safety action and metric consequence. W4 evidence-conflict and publication/review-conflict domains remain separate.
- Early handler, approval and boundary-mutation recommendations receive explicit later-contract projections. Unavailable is not accepted, refused-before-mutation is a definite no-mutation result, and unknown never becomes safe automatic retry. No diagram or source example creates a new authorization action implicitly.

A new required variant uses a new schema/feature revision; an old reader may preserve opaque authenticated history for display but must refuse a dependent action, score, authority or safety claim it cannot interpret. Malformed known variants refuse; unknown optional information can be retained with explicit coverage/loss. Extensible `_` grammars remain extensible, and unbounded source strings are not misrepresented as closed. No automatic spelling normalization across domains is allowed.

```mermaid
stateDiagram-v2
  [*] --> Located: bounded source identity
  Located --> Read: actual declaration and surrounding meaning
  Read --> Scoped: owner field and version identified
  Scoped --> Included: exact active contract
  Scoped --> Migrated: explicit source and target with loss rule
  Scoped --> Excluded: foreign example or nonwire concept
  Included --> Registered: exact body and transition
  Migrated --> Registered: raw source preserved
  Registered --> Refused: required unknown or malformed variant
  Registered --> Engineered: semantic review and mechanical joins
  Engineered --> Implemented: future admitted schema binder
  Implemented --> Verified: independent required fixtures and live evidence
```

**Responsibility and alternatives.** The registry owns names, exact meanings and compatibility. It does not select backend architecture or run an installer/publisher. A single global enum would erase source-local differences; retaining source-qualified domains plus explicit shared projections preserves standalone adoption. A library can adopt only its contract family and expose a typed unsupported result for missing families. Producers are the named source owners; consumers are schemas, public methods, folds, projections and independent checkers. Failure to bind a required event/body/transition blocks that feature. Bounded registry revisions and immutable source cuts allow deterministic recovery; they confer no authority. Engineered source/census validation is supplied here. Fixture-verified requires generated-schema and unknown-reader negatives; live-executed requires admitted backend/protocol behavior; public requires exact released imports and independent adoption. C0 round1 applies only to the inherited C0 contract subset; optional C1/C2 and research tiers do not move earlier. This supports T1/T2/T7 and exposes a concrete T10 complexity cost.

<a id="preserved-contracts"></a>
## 7. Preserved contracts and review boundary

[The 32-ruling regression table](X1r1_artifacts/preserved-rulings.csv) retains every original ruling and requirement verbatim beside a specific regression argument. [The 314-row positioning recheck](X1r1_artifacts/positioning-crosswalk-recheck.csv) retains each original source row, exact source-table text and responsibility argument. The 294 original rows and20 completion overlays remain distinct; source n/a entries and bounded supersession are preserved. The public199 identities,37 cases and284 responsibility mappings remain exact frozen inputs. The preservation checker compares these identities and bytes; it does not manufacture independent runtime evidence.

| Passing join | Preserved meaning and repair qualification |
|---|---|
| Identity, sequence and operations | Immutable origin differs from current authority/custody; committed sequence is positive, while empty head0 is a cursor. Full server-verified request commitment and durable receipt lookup precede mutable run-state checks, subject to current disclosure. |
| Approval and mediation | Actor eligibility differs from fresh presence; generation dimensions remain separate. Three evidence origins retain detectedBy, coverage and placement. Issued history cannot be overwritten by later refused/unknown use. |
| Effects and operational closure | Five classes and awaiting_input remain. Only compensation may use absenceSafe. Stop request/ack/deadline differs from observed scoped stop. Post-terminal reconciliation uses separately admitted control/recovery streams. Root-first bounded durable sweeps and NotificationSink dedupe/unknown-send remain. |
| Accounting | Full source epoch/provenance/count/cost/currency/inclusion/coverage and actual overrun survive. Aggregate/unmatched usage cannot invent attempt/charge; observations add no delta before nonoverlap is proven. Account fees are independently attributed. |
| Custody | Captured content is encrypted from first write, under a separate logical keystore. Copy reservation/alias/fresh key versus rewrap, current disclosure and lost-history restore hold remain; destination residuals are not erased by an acknowledgment. |
| Context and public surfaces | replace/refresh are C0; rewind/omit C1. Every settled suffix effect is represented at the new head. Four browser actions remain distinct from selector secret-use. Public examples and negative oracles stay exact, with executable/live/public evidence pending. |
| Evaluation and optimization | Complete score value/scale and source cause remain separate from eligibility. Four research scorer families include rubric judging; blind pairwise is optional. Independently current initial/forward optimizer authority and matched K≥2 evidence remain required. |
| Distribution and orchestration | Qualified licence/distribution gates survive; root governance is not publication authority. Local fleet is C1, qualified remote parent C2. W1 guarantees at most one created child for the identity, not eventual successful creation. |

The bounded A3 finding closes only the identifier convention (`unit`, `thesis`, `landscape` qualifiers). Its observation closes only the exact source-table plane rerun. These do not close final specification lint, architecture, product implementation or public adoption. Every other inherited finding remains open/defer and every other observation open. Live source owners include X2's eight retained scenario walks; accepted predecessor owners stay historical. O1 integrates and synthesizes; O5/operator ratifies.

```ts
// Standalone specification-review interfaces; no product implementation.
interface ResolutionRevision {
  original: Immutable<SourceRegisterRow>;
  sourceBodies: ExactSourceSpan[];
  contribution: SourceSpecificArgument;
  joins: {requirement: ExistingRequirementId; exactClause: SourceSpan;
          argument: SourceSpecificArgument}[];
  disposition: 'engineered-only'|'bounded-source-closure'|'source-contract-retained';
  remaining: {owner: UnacceptedUnitId; duty: BoundedDuty}[];
}
interface RegistryRevision {
  sourceCut: Immutable<SourceManifest>;
  events: Immutable<ExactEventContract[]>;
  values: Immutable<SourceQualifiedValueDomain[]>;
  migrations: Immutable<ExplicitLossOrRefusalRule[]>;
}
```

A standalone adopter can inspect only a family of contracts plus its source cut and compatibility rules. The repair owns specification identities and semantic joins; X3 owns concrete generated schemas, storage primitives and architecture, X4 the original independent tests, X5 only explicitly retained refresh, X2 scenario walks, and O1 synthesis. A missing/contradictory required join refuses that feature until resolved; retry produces a new immutable review revision, never edits the original source. The source set, finite rows and exact identities bound review cost; actual implementation memory/latency and human review cost remain unmeasured. No schema row confers authority.

**Acceptance and tier.** This return supplies engineered derivation and local mechanical preservation checks. Fixture-verified means independent unknown-variant, requiredness, crash and conformance tests against actual generated schemas/backends. Live-executed means admitted target behavior; public means released exact imports and independent adoption. These remain the original source gates. C0 round1 covers only inherited C0 contracts; optional C1/C2/C3 features retain their source tiers. This repair introduces no earlier product scope.

| Exact thesis label | Disposition here |
|---|---|
| thesis T1 — one logical run ledger | supports qualified causal identities and surviving control streams; physical store selection remains open |
| thesis T2 — enforced safety by default | supports current guards and typed refusal; enforcement remains unexecuted |
| thesis T3 — harness as experimental factor | supports exact bindings/accounting/causes; weakens naive cross-participant equivalence |
| thesis T4 — hosted participants | supports honest reported/reconstructed fidelity; hidden state limits claims |
| thesis T5 — profiles and assumption debt | supports exact profile/provenance/removal gates; efficacy remains unmeasured |
| thesis T6 — verification as runtime | supports full outcomes and exact evidence; actual verifier behavior remains open |
| thesis T7 — library of parts | supports injected standalone seams; packed adopter evidence remains required |
| thesis T8 — integration as moat | supports explicit protocol roles; untested peer/export/remote-parent claims remain bounded |
| thesis T9 — TS-first is viable for systems layers | supports structural pseudo-interfaces; no systems-performance proof |
| thesis T10 — a small live core is feasible first | weakens unconditional simplicity through custody/receipt/schema obligations; X3/X4 scope evidence required |

## 8. Findings and evidence limits

<a id="f1"></a>
### F1 — Source-specific resolutions replace unsupported completion joins

**Claim:** All341 inherited findings,78 obligations and47 question groups now retain originals beside unique resolution anchors, exact source duties and justified requirement clauses.
**Status:** PARTIALLY VERIFIED — engineered derivation; runtime and independent acceptance pending.
**Evidence class:** derivation; local-measurement.
**Evidence:** X1r1_artifacts/semantic-resolutions.md; X1r1_artifacts/findings-resolution.csv; X1r1_artifacts/observations-resolution.csv; X1r1_artifacts/question-resolutions.csv.
**Retrieved:** 2026-11-02T03:31:03Z–2026-11-02T05:20:58Z; individual exact read stamps/hashes are in the source-read log; no fresh external fetch.
**Counter-evidence:** The source-only A3 closure is bounded; no unexecuted obligation can be satisfied by a schema.
**Implication for the spec:** Use this exact qualification with retained source requirements and downstream gates.
**Outline delta:** CORRECTS OL-001 — preserve precise convergence and downstream evidence duties.

<a id="f2"></a>
### F2 — A durable continuation joins a winning answer to unique bounded issuance

**Claim:** Answer/receipt/obligation, grant/ask-except/issued-result and once-use/dispatch-marker are three guarded durable boundaries with stable identities and immutable outcomes.
**Status:** PARTIALLY VERIFIED — engineered derivation; runtime and independent acceptance pending.
**Evidence class:** derivation; local-measurement.
**Evidence:** docs/design/S7_approvals_policy.md:313-317; docs/design/S3_authority_capabilities.md:894-903; docs/design/S3_authority_capabilities.md:940-991; #approval-issuance.
**Retrieved:** 2026-11-02T03:31:03Z–2026-11-02T05:20:58Z; individual exact read stamps/hashes are in the source-read log; no fresh external fetch.
**Counter-evidence:** A backend lacking these atomic/continuation primitives must refuse; no implementation or successful dispatch is demonstrated.
**Implication for the spec:** Use this exact qualification with retained source requirements and downstream gates.
**Outline delta:** CORRECTS OL-054 — make the authority/effect seam recoverable.

<a id="f3"></a>
### F3 — Verification and release contracts preserve exact variants and action identities

**Claim:** Nine evidence kinds and five outcomes retain faithful observed/absent/unavailable shapes; signed provenance waiver and security-floor exception differ, as do publishing/tagging/signing/root actions.
**Status:** PARTIALLY VERIFIED — engineered derivation; runtime and independent acceptance pending.
**Evidence class:** derivation; local-measurement.
**Evidence:** docs/design/S6_supply_chain_trust.md:369-435; docs/design/S6_supply_chain_trust.md:787-812; docs/design/L3_dependency_policy.md:280-296; docs/research/L4_licence_governance_naming.md:238-265; #verification-evidence; #release-actions.
**Retrieved:** 2026-11-02T03:31:03Z–2026-11-02T05:20:58Z; individual exact read stamps/hashes are in the source-read log; no fresh external fetch.
**Counter-evidence:** No historical npm fact is refreshed and no action/tool/backend is admitted or executed. O5/operator governance ratification remains separate.
**Implication for the spec:** Use this exact qualification with retained source requirements and downstream gates.
**Outline delta:** CORRECTS OL-004 — retain distribution and admission safety gates.

<a id="f4"></a>
### F4 — The corrected vocabulary is source-qualified and explicitly versioned

**Claim:** The550-event registry preserves444 originals, restores97 active omitted names, reserves1 deferred identity and adds8 repair facts; full value/context/history inventories retain exact domain ownership and loss/refusal mappings.
**Status:** PARTIALLY VERIFIED — engineered derivation; runtime and independent acceptance pending.
**Evidence class:** derivation; local-measurement.
**Evidence:** X1r1_artifacts/source-census.csv; X1r1_artifacts/event-body-contracts.md; X1r1_artifacts/canonical-value-inventory.csv; X1r1_artifacts/canonical-migration-inventory.csv.
**Retrieved:** 2026-11-02T03:31:03Z–2026-11-02T05:20:58Z; individual exact read stamps/hashes are in the source-read log; no fresh external fetch.
**Counter-evidence:** This is a semantic source census and proposed schema contract, not validation of generated JSON Schema. Search/counts alone do not prove it; read context and per-source dispositions control.
**Implication for the spec:** Use this exact qualification with retained source requirements and downstream gates.
**Outline delta:** CORRECTS OL-001 — complete the canonical source vocabulary without global homonym coercion.

<a id="f5"></a>
### F5 — Frozen passing contracts and bounded source closures are retained

**Claim:** The37 parent files,32 requirements/rulings,314 positioning rows,199 public identities,37 cases,284 source mappings and ten thesis labels remain unchanged historical inputs, with precise regression qualifications.
**Status:** PARTIALLY VERIFIED — engineered derivation; runtime and independent acceptance pending.
**Evidence class:** derivation; local-measurement.
**Evidence:** X1r1_artifacts/frozen-parent-manifest.json; X1r1_artifacts/preserved-rulings.csv; X1r1_artifacts/positioning-crosswalk-recheck.csv; X1r1_artifacts/preservation-report.json.
**Retrieved:** 2026-11-02T03:31:03Z–2026-11-02T05:20:58Z; individual exact read stamps/hashes are in the source-read log; no fresh external fetch.
**Counter-evidence:** Mechanical preservation establishes identity only. Parent acceptance and fresh independent repair review are coordinator responsibilities and remain pending at return.
**Implication for the spec:** Use this exact qualification with retained source requirements and downstream gates.
**Outline delta:** CONFIRMS OL-001 — append-only qualified convergence, no architecture ratification.

## Question coverage

| Brief question / acceptance duty | Answer and evidence |
|---|---|
| All341 findings,78 obligations,47 question groups | §5/§7 and three complete semantic maps;466 unique resolution anchors; all original rows retained; every join source-specific;8 live X2 walks and actual O5 duties retained |
| Unique durable approval identity and failure matrix | §2 A/B/C, exact winner/receipt/issuance/ask-revision binding; crash/retry/expiry/revoke/cancel/deny/unknown-use table and unsupported-backend refusal |
| Exact evidence variants, exceptions and release permissions | §§3–4; discriminated executable versus remote subjects, faithful negative observations, separately signed exact waiver, per-action publication/tag/root bindings and unknown reconciliation |
| Full event/value census | §6;72 source rows;550 exact event registrations;1554 combined value records (193 historical+1292 declarations+37 domains+32 contextual tables);158 state machines;36 historical+29 repair migrations |
| Append-only delta, post-parent corrections and merge order | §1;345 finding and78 observation qualification rows with exact parent prefixes/claims/status; separate coordinator-only files, not ordinary proposals |
| Passing regressions, public coverage and bounded closures | §7;32 exact rulings/REQs,314 crosswalks,199 surfaces,37 cases,284 mappings,10 exact thesis labels; parent37-file manifest/check |
| Design depth and independent evidence | §§2–7 give responsibility, alternatives, pseudo-interfaces, standalone use, data/events/transitions, actors, failure/authority/resources, acceptance layers and source tiers; independent review remains coordinator gate |
| Citation, CSV, landing and hygiene checks | Final validation artifact and read-only preservation report; exact commands/results, not product conformance |

## What I did not examine

1. **Product implementation, generated JSON Schema, actual backend transactions and field-by-field executable decoder behavior:** no product code exists in this unit. Deferred to X3 binding and X4 independent fixtures; event bodies are exact source contracts plus explicit proposed stage overlays, not a claim that arbitrary JSON has been validated.
2. **Live crash/stop/custody/effect/publisher/provider or platform behavior:** not run. Original77 nonclosure observations remain open with exact required evidence/readout/blocks; X4 retains execution. S1r1 source v4 review does not supply Linux execution.
3. **Current external package/registry/provider/standard behavior:** not refreshed. Accepted note claims remain historical at their pins; X5 owns exact retained refresh, and publication needs then-current admitted profiles and separate authorization.
4. **Concrete architecture, crypto construction, governance custody/quorum/licence ratification:** not selected. X3 develops bounded alternatives/Q-22 input; O1 synthesizes; O5/operator ratifies. No accepted unit is assigned new work.
5. **Every original external repository behind the72 accepted notes:** outside this source-derived repair. Only the accepted source bodies and exact cited qualifications were reread; no claim of a fresh upstream audit. Foreign examples and noncanonical metadata remain explicitly scoped.
6. **Fresh final independent acceptance review:** not the worker's role. Coordinator supplies a separate fresh context after freeze; preliminary schema review was only a fixed §2–4 snapshot,2PASS/1PARTIAL/0FAIL, subsequently corrected here.

## Open questions

1. **X3:** bind the exact authority journal/conditional-append capability, current-generation serialization and generated event/value schemas, including all early/failure/unknown branches; refuse unsupported profiles. This is existing implementation design work, not a new semantic ambiguity in the selected continuation.
2. **X2/X4:** complete the exact retained scenario walks and original independent fixture/live/public evidence. Original scope, N and acceptance oracles remain in the resolution artifacts; no added paid authorization follows.
3. **X5:** refresh only the explicitly routed package/provider/standard profiles before capability claims or publication.
4. **O1/O4/O5/operator:** integrate the repair and source-local domains, run final normative-language/coverage review, and separately ratify concrete architecture/governance choices. No new operator decision is requested merely to accept this bounded repair.

## Spec requirements emitted

None. REQ-ARCH-300–399 remains unused. The repair qualifies the existing32 parent REQ-ARCH-200–231 and accepted source requirements without renumbering or adding product scope.

## Proposed register entries

These ordinary proposals contain only X1r1-owned sources, findings and resources. There is no new observation obligation. The separate345/78 post-parent qualification rows are **not** ordinary proposals and remain unmerged until the coordinator applies the §1 order.

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-X1r1-001,docs/research/A1_inputs_and_obligations.md,Accepted A1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:04:17Z,sha256:ff7cd810470c6337ce49e3404a4e258572682806178509d852c937dd831f2ac4,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-002,docs/research/A2_evidence_audit_spike_protocols.md,Accepted A2 source contract for convergence repair,Heniochos planning program,2026-11-02T04:04:17Z,sha256:636a7b9e6c7d25bc1e1dca69ebd40a28f5ceac0e3f457a3be8f846a2ba9bbcf5,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-003,docs/design/A3_ontology_seed.md,Accepted A3 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:51Z,sha256:4877903d6be73e6ee7382708e238341f36d85d41ea5bb70dd06797bf728a9143,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-004,docs/research/A4_prior_program_lessons.md,Accepted A4 source contract for convergence repair,Heniochos planning program,2026-11-02T04:10:28Z,sha256:f7f1a2cbcdeba65fa3285e1d84db9175d40a04664a5e517ad9b0ffbe4b56473c,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-005,docs/research/P1_mastra_voltagent.md,Accepted P1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:28:53Z,sha256:e4418c9098fba41fcf2675917292397f05fc0f931865fcf698ac502240b1fddc,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-006,docs/research/P1r1_mastra_evented_persistence.md,Accepted P1r1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:40:49Z,sha256:9485000c222940fe24c3a04e4531dd5e4fc0fe96bb3b633d1f1994bb25bbaa5f,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-007,docs/research/P2_deepseek_harness_cordis.md,Accepted P2 source contract for convergence repair,Heniochos planning program,2026-11-02T04:29:18Z,sha256:e6ccd68eec87708191e885136e1395e4a4451f8024f829a66790dfd8d48dac34,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-008,docs/research/P3_pi_openclaw.md,Accepted P3 source contract for convergence repair,Heniochos planning program,2026-11-02T04:29:18Z,sha256:6329e277a9ed7194c6b5d54a1b9204229bf914732ef6fe6d2e244e9c4f85e1f1,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-009,docs/research/P4_opencode_kilo_qwen_gemini.md,Accepted P4 source contract for convergence repair,Heniochos planning program,2026-11-02T04:48:04Z,sha256:14c62008db75b7ea564ebeb3df6ae2b8cafd2a244adfbc6be9a0e58f77a3db79,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-010,docs/research/P4r1_gemini_kilo_completion.md,Accepted P4r1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:40:49Z,sha256:b540f3ac55dedd9f15f5faad4fde931c6460636191079e656c96af6b9231eaba,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-011,docs/research/P5_batteries_harness_libraries.md,Accepted P5 source contract for convergence repair,Heniochos planning program,2026-11-02T04:31:31Z,sha256:5ca810e8809ed6556bb0df839975f6a317842a91ae570a034f0b7ed1f7ce70cb,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-012,docs/research/P6_vendor_harness_sdks.md,Accepted P6 source contract for convergence repair,Heniochos planning program,2026-11-02T04:39:23Z,sha256:f8827b4b80923e7ea7d4fe28fd2bcbbb79b8fcdf65240b88be63055774d85997,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-013,docs/research/P7_ts_durable_runtimes.md,Accepted P7 source contract for convergence repair,Heniochos planning program,2026-11-02T04:39:56Z,sha256:2bb80b77026c91e080df0a91f16b79c51930d40dbe274e0fe1e84de64be13fbb,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-014,docs/research/P8_meta_harnesses.md,Accepted P8 source contract for convergence repair,Heniochos planning program,2026-11-02T04:40:49Z,sha256:91abaf652dfd0f7110b15c9435de29c0d707bb5e34df573fab7a961aee471f8a,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-015,docs/research/P9_learning_loop_harnesses.md,Accepted P9 source contract for convergence repair,Heniochos planning program,2026-11-02T04:40:49Z,sha256:99d3489d1054b478c01ab7bab37b564fca81246f1a99b559b3a3c99215f51fd2,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-016,docs/research/P10_orchestration_platform_screen.md,Accepted P10 source contract for convergence repair,Heniochos planning program,2026-11-02T04:28:53Z,sha256:5c396d326c78c874dfa54f0e5f778d8c36c4dd074f908dc631864fbaf8860a75,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-017,docs/research/P11_eleven_system_study.md,Accepted P11 source contract for convergence repair,Heniochos planning program,2026-11-02T04:28:53Z,sha256:4186ff5c83621ac17353e5494e14975a8c8bab01d668dc2c554e2c4b792814e0,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-018,docs/research/P12_positioning_and_g1_readout.md,Accepted P12 source contract for convergence repair,Heniochos planning program,2026-11-02T04:04:21Z,sha256:a4c7d382bd4cbaa43e1cce66636d2483c2b0f5c9df5c487daf8200307d18e58c,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-019,docs/design/K1_loop_control_envelope.md,Accepted K1 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:27Z,sha256:5a15e6f2f49e5efcf753740a848ec3590b8544e2ae99b6af7f319d6696330029,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-020,docs/design/K2_context_compaction.md,Accepted K2 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:08Z,sha256:c4560412622a2062832835b395f87e0647c920188f6a69ee70386acd63221195,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-021,docs/design/K3_tools_aci.md,Accepted K3 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:43Z,sha256:cd358c65992f08f20fadf6314cc0c946e3dc80dc13eadd5e76c8e033f46073c2,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-022,docs/design/K4_model_plane.md,Accepted K4 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:34Z,sha256:e3cb1d76fde79c24c20719d068f0b0dcf1b49c60a0447fc3231cfc268092a5b5,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-023,docs/design/K5_instructions_skills_memory.md,Accepted K5 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:19Z,sha256:2564fcf9a7b804bb504fd0fc9180c0defca78fabebd04b1ed5b0718c14d9b124,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-024,docs/design/K6_verification_fabric.md,Accepted K6 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:30Z,sha256:268e3cf49e315805cb638e9411a85555d8f642d98d2187f5d83ef03841a29d60,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-025,docs/design/K7_composition_definitions.md,Accepted K7 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:34Z,sha256:9775e277371fc917a263708840be53ab2aa0ede14e04199b363a96476d814b13,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-026,docs/research/R1_ledger_prior_art.md,Accepted R1 source contract for convergence repair,Heniochos planning program,2026-11-02T05:09:07Z,sha256:66d74638b5d752be3c20178bff54cd3ac6db9e977443e6a3e84ceb3a435e8dba,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-027,docs/design/R2_ledger_design.md,Accepted R2 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:40Z,sha256:89c293b1547d9ed85ee735eecc7507bea7bf9552cdfa3c466c853d8cadc2200e,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-028,docs/design/R3_effect_transaction_model.md,Accepted R3 source contract for convergence repair,Heniochos planning program,2026-11-02T04:52:59Z,sha256:723fd43d51e41bebd6bf3f69721340b77a23721ecc8a2a2ad93431974cdb432c,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-029,docs/design/R4_recovery_fork_replay.md,Accepted R4 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:40Z,sha256:fb69822081a91472323691f8215951614ed59b57eda1d2f9401249ca0bee2e64,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-030,docs/design/R5_scheduling_triggers.md,Accepted R5 source contract for convergence repair,Heniochos planning program,2026-11-02T05:06:42Z,sha256:f41706ea17b06528dbc4aee9b12cb8c06af46ce0079f164e04a169dfa13be95c,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-031,docs/research/R6_durable_engine_adapters.md,Accepted R6 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:51Z,sha256:d818d7fe8828c7edf9d27d6651f0b3e46ac43d4a196dd7f7678e876adda1dcbd,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-032,docs/research/S1_local_sandbox.md,Accepted S1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:04:36Z,sha256:1a795cd3ae2b2819bc9edc2be8ad1929166013d4df6b8a9718cde64d8d44fa10,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-033,docs/design/S2_remote_sandbox_manifest.md,Accepted S2 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:51Z,sha256:eec2cc3b6e055309f4ff25edaf5d6c7ad9b509ae64a6108ad3af7cb298c7c94f,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-034,docs/design/S3_authority_capabilities.md,Accepted S3 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:51Z,sha256:ff5526f62581b6038b6cbd545736da2f0ab10b334f17fe2d7915f2b54aa04fb3,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-035,docs/design/S4_credentials_egress.md,Accepted S4 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:51Z,sha256:f2777f45ae39c44239aaf5ccd071fa6d31897099f4ef2ccb0a5ecb6662b8d486,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-036,docs/design/S5_injection_ifc.md,Accepted S5 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:19Z,sha256:9ad12288cac1f114ff41f692baa45ca71f41ffed72db8dd8545f8ce0fbed3c27,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-037,docs/design/S5r1_routing_repair.md,Accepted S5r1 source contract for convergence repair,Heniochos planning program,2026-11-02T03:56:49Z,sha256:b6e11b4eb3a92d8c3915e299df3dffd1cef3d1ec3dc689d52cbd44e3999ff3e1,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-038,docs/design/S6_supply_chain_trust.md,Accepted S6 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:43Z,sha256:dd6e36cb107cc787d99183d4a39d08c4288fb071fe469094d5644e8f9ec72eb0,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-039,docs/design/S7_approvals_policy.md,Accepted S7 source contract for convergence repair,Heniochos planning program,2026-11-02T04:48:16Z,sha256:520546a697a0754f98cf3a37ed7b6324a3132a2fd7e6f0fb41fe59b7260244be,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-040,docs/design/W1_subagents.md,Accepted W1 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:43Z,sha256:c90bc4bf73edf717e7301f05616c9496e440ab38e59f7b0a4da81dad63eb76cd,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-041,docs/design/W2_workflows_graphs.md,Accepted W2 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:40Z,sha256:6cb74ed7d0782e8df4f5a56fed92b7547458c07ba09906b4cb0c6956f5f15172,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-042,docs/design/W3_fleets.md,Accepted W3 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:19Z,sha256:4d35fd5669d03d6ba98a5e5ffceed17e4e26228ca65b17546c8a0ce38119e9f3,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-043,docs/design/W4_multi_agent_coordination.md,Accepted W4 source contract for convergence repair,Heniochos planning program,2026-11-02T05:08:42Z,sha256:50325650af36549c1c61c9f8b4ba31ecbf4261e377ed14d25bece2626126bb59,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-044,docs/design/H1_participant_abi.md,Accepted H1 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:13Z,sha256:7b0800487013d5d1b37025cdf151e4c00d27cc73aa5dead0b6216f3bde8657c6,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-045,docs/design/H2_being_hosted.md,Accepted H2 source contract for convergence repair,Heniochos planning program,2026-11-02T04:11:44Z,sha256:53ca63703d514c34f39d55c63abbe8255e1a02d918a599e3460ec71a062b00f3,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-046,docs/design/H3_participant_governance.md,Accepted H3 source contract for convergence repair,Heniochos planning program,2026-11-02T05:12:00Z,sha256:363e6132f264045b431244ea7cabc2973b4a2730534911ffebd3eeacad11a28c,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-047,docs/design/T1_otel_mapping.md,Accepted T1 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:43Z,sha256:2f1997c97750760ec24474e954ade5cba347003f7bc9f8aa8f7c19da144693e3,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-048,docs/design/T2_trace_viewer.md,Accepted T2 source contract for convergence repair,Heniochos planning program,2026-11-02T04:48:13Z,sha256:34d8b9cd746a6a9aa9c5e41ff5528d3a09a943f6628166107e5cfcb57d6e2d48,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-049,docs/design/T3_accounting_budgets.md,Accepted T3 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:34Z,sha256:bbddc23c610639441f145312799a9302636491b68e1fe2d8f1f9085153e13128,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-050,docs/research/E1_eval_primitives.md,Accepted E1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:38:14Z,sha256:b1cfd06cede1c7312825dfd09c9b847ef72c49507ee998cb6757c81ed7cba44f,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-051,docs/design/E2_experiment_engine.md,Accepted E2 source contract for convergence repair,Heniochos planning program,2026-11-02T05:09:07Z,sha256:d23938349ed03c98a51dd48a74c4030195289194f4eb649738589262017b8c64,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-052,docs/design/E3_benchmark_interop.md,Accepted E3 source contract for convergence repair,Heniochos planning program,2026-11-02T05:09:07Z,sha256:a368250f40d39a98c09d071be21daa883a56bdb99638c6bc61bd2fa769b7fee3,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-053,docs/design/E4_bundles_integrity.md,Accepted E4 source contract for convergence repair,Heniochos planning program,2026-11-02T04:48:04Z,sha256:537579e73f37717aae91fa8d335bbe90a1885cc39590876f4710c1f05c44d68b,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-054,docs/design/E5_production_dataset_loop.md,Accepted E5 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:15Z,sha256:7fda0d78953d5b144e32c41e47e118f993406f10021a86110427132a39a711cb,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-055,docs/design/I1_promotion_pipeline.md,Accepted I1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:21Z,sha256:d367bd0e137dd7ee2f34f637661a2416f8c7860a53341fab41a529634460c1c8,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-056,docs/design/I2_optimizers_learning.md,Accepted I2 source contract for convergence repair,Heniochos planning program,2026-11-02T04:56:21Z,sha256:a6e4a87c197c723566f551b857bf8cb354a5fc5860ceb6f5e0beb8cddeaf77c3,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-057,docs/design/I3_profiles_assumption_debt.md,Accepted I3 source contract for convergence repair,Heniochos planning program,2026-11-02T04:48:19Z,sha256:b51d95314583afdaea5ac120bb65546092bdb229d0d290ce94138c4e7d87eba3,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-058,docs/design/U1_sdk_packages.md,Accepted U1 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:34Z,sha256:814717aa79bed293c0a161ec2f719afb13bbb599ae28df0be03cfda901da3652,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-059,docs/design/U2_reference_agent_cli.md,Accepted U2 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:51Z,sha256:aae4609d2b218396796bd7564c69e5f3c44c6e94e57d9274c25608685465c168,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-060,docs/design/U3_web_app.md,Accepted U3 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:43Z,sha256:ce06d430a964af1a50fece01605539bf1fac85cd16ca5c2b137c14d39f21834c,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-061,docs/design/U4_server_api.md,Accepted U4 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:43Z,sha256:b49e01dbcfb6701bf412f03ec412d4d1c58eaf9a66499472f223095a4c6b3263,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-062,docs/design/U5_distribution.md,Accepted U5 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:57Z,sha256:81d58435de6102221c38e8322fe5fec29d285f9d48c2b0bf92b98a60f45d6b18,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-063,docs/design/U6_docs_onboarding.md,Accepted U6 source contract for convergence repair,Heniochos planning program,2026-11-02T04:11:55Z,sha256:89f5bce055c13d0cdb16e0975f5bc946e3cb9501a7a12dd0843bb9274d30df02,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-064,docs/design/U6r1_coverage_repair.md,Accepted U6r1 source contract for convergence repair,Heniochos planning program,2026-11-02T04:11:55Z,sha256:82d417d5b4112a54a5459cae2277943496647255b19ad879ebde27e9f34aaa21,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-065,docs/design/U6r2_public_case_coverage.md,Accepted U6r2 source contract for convergence repair,Heniochos planning program,2026-11-02T04:38:18Z,sha256:08c2529af5c03edcd515aa6de441b08fd8d2ab2a62dc82c5b9ba41524c9e298f,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-066,docs/research/L1_ts_runtime_toolchain.md,Accepted L1 source contract for convergence repair,Heniochos planning program,2026-11-02T05:05:34Z,sha256:dd74f125beba7d84357379a0e014db41880ce08a7a6c30b629ae30c165b8bb68,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-067,docs/design/L2_python_interop.md,Accepted L2 source contract for convergence repair,Heniochos planning program,2026-11-02T05:08:42Z,sha256:b48a5146641f8746b7b008c17b7ea77298f5290765b9b60f6c72268cdbbc4a5e,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-068,docs/design/L3_dependency_policy.md,Accepted L3 source contract for convergence repair,Heniochos planning program,2026-11-02T04:48:13Z,sha256:0d5ba83b0409e6e45c246b52f3a4e66c707146e5a6cedca3e0902374e56a2d1b,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-069,docs/research/L4_licence_governance_naming.md,Accepted L4 source contract for convergence repair,Heniochos planning program,2026-11-02T04:45:37Z,sha256:6769651382fcd3341dec61dabe3245ee75c6914e4e5664a1c32b3aaf729deafe,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-070,docs/design/L5_deployment_topologies.md,Accepted L5 source contract for convergence repair,Heniochos planning program,2026-11-02T04:45:37Z,sha256:4556e98a9654100005194634cd483883c5c1ee80b0740601a41223ad5416961b,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-071,docs/design/L6_identity_auth.md,Accepted L6 source contract for convergence repair,Heniochos planning program,2026-11-02T04:55:56Z,sha256:a49352398f9702142af3a5fd9250b873fabd8f7046701a0b3c0131f35b1f58a6,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-072,docs/design/L7_test_strategy_ci.md,Accepted L7 source contract for convergence repair,Heniochos planning program,2026-11-02T04:48:07Z,sha256:97ab87e388321a324d336659bdb37415615d6be3f42d6035eaf2b10b6c0d572f,derivation,Exact source-qualified declarations and context reread; source-read-log.csv and source-census.csv specify scope. Historical external claims not freshly verified; no runtime proof.
SRC-X1r1-073,docs/design/X1_ontology_convergence.md,Frozen unaccepted parent convergence return,Heniochos planning program,2026-11-02T03:35:55Z,sha256:87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9,derivation,Historical4PASS0PARTIAL5FAIL preserved; this repair independently reviewed before qualified parent acceptance.
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-X1r1-001,X1r1,major,Source-specific semantic resolutions preserve every inherited contract and unfinished owner while qualifying unsupported completion joins,open,F1; engineered source-derived repair only; no unexecuted observation or independent acceptance inferred,X2 exact retained scenario walks; X3 schema integration; X4 original independent evidence; O1 synthesis,docs/design/X1r1_convergence_repair.md#f1; docs/design/X1r1_artifacts/source-census.csv
FND-X1r1-002,X1r1,major,Approval answer issuance and once consumption require unique durable boundaries and immutable issuance versus use outcomes,open,F2; engineered source-derived repair only; no unexecuted observation or independent acceptance inferred,X3 authority journal and serialization binding; X4 crash concurrency and current-use fixtures; O1 synthesis,docs/design/X1r1_convergence_repair.md#f2; docs/design/X1r1_artifacts/source-census.csv
FND-X1r1-003,X1r1,major,Verification variants signed absence waivers floor exceptions and release actions require distinct exact typed bindings,open,F3; engineered source-derived repair only; no unexecuted observation or independent acceptance inferred,X3 evidence release schema and architecture; X4 original collector custody publication evidence; X5 exact provider refresh; O1 synthesis; O5 governance ratification,docs/design/X1r1_convergence_repair.md#f3; docs/design/X1r1_artifacts/source-census.csv
FND-X1r1-004,X1r1,major,The event and value census requires source-qualified domains exact per-stage bodies and explicit loss or refusal mappings,open,F4; engineered source-derived repair only; no unexecuted observation or independent acceptance inferred,X3 generated event/value schema binding; X4 unknown/negative variant fixtures; O1 canonical vocabulary synthesis,docs/design/X1r1_convergence_repair.md#f4; docs/design/X1r1_artifacts/source-census.csv
FND-X1r1-005,X1r1,note,Frozen passing contracts public coverage positioning rows and bounded A3 source closures retain their original scope,open,F5; engineered source-derived repair only; no unexecuted observation or independent acceptance inferred,O1 final coverage and plane synthesis; O4 normative-language lint; O5/operator ratification,docs/design/X1r1_convergence_repair.md#f5; docs/design/X1r1_artifacts/source-census.csv
```

**resource-log.csv**

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
X1r1,paid_model_calls,0,calls,actual,No runtime provider/model calls executed,2026-11-02T05:15:21Z
X1r1,paid_experiment_usd,0,USD,actual,Source-derived repair only; no paid execution installs Docker or publication,2026-11-02T05:15:21Z
X1r1,inference_usd,,USD,not-measured,Native worker 01a19a4f-24f3-7c72-9d7a-2cf0a0120a7e Astra/xhigh; counted once; billing unavailable; final acceptance reviewer is separate,2026-11-02T05:15:21Z
X1r1,inference_usd,,USD,not-measured,Native read-only mapping helper 01a19a50-063c-7b02-ab83-694ae42b0e91 Astra/xhigh; counted once; billing unavailable; final acceptance reviewer is separate,2026-11-02T05:15:21Z
X1r1,inference_usd,,USD,not-measured,Native read-only vocabulary helper 01a19a50-27b6-7131-893d-ad5a1a0233cc Astra/xhigh; counted once; billing unavailable; final acceptance reviewer is separate,2026-11-02T05:15:21Z
X1r1,inference_usd,,USD,not-measured,Native coordinator preliminary schema helper 01a19a63-f50d-7401-98e5-0a749b310c43 Astra/xhigh; counted once; billing unavailable; final acceptance reviewer is separate,2026-11-02T05:15:21Z
```

