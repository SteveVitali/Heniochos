# Source-record and typed-body inventory

Recorded 2026-11-02T09:01:33Z. 42 finite owner entries. Retained source records keep actual owner fields/domains. Ten explicit v4 event-body overlays reference sole complete approval-contract.md. Delta/provenance does not compete. Graph schema labels are locators, not production SchemaRef or full journal envelopes.

Known concrete leaves are fully expanded and independently checked; the exact source-vs-qualified projections are explicit. The inventory does not turn opaque owner-named types into invented schemas. Full journal envelopes and actual cryptographic authentication remain outside the finite body claim.

## effects.effect.intended

Owner: `docs/design/R3_effect_transaction_model.md`; SHA-256 `723fd43d51e41bebd6bf3f69721340b77a23721ecc8a2a2ad93431974cdb432c`. Read selector: [[391, 421], [482, 493]]. Revision: retained source declaration at file hash; no new event schema revision invented.
Required: tool, argsRef, argsDigest, effectClass, idempotency, boundary, key, recovery, requiresDigest, timeoutMs, stop, directive.
Conditional: tool requires id/version/surfaceName; providerCallId optional. compensation optional {tool,from:preimage|result|key|snapshot,absenceSafe:boolean}; probe optional {tool,by:key|handle|args,consistency:read-your-writes|eventual}; parentEffect/nestedOrdinal/compensates/probes/repeatOf optional. Recovery requires delivery/onDoubt/onUnknown/maxAttempts; fallback optional compensate|surface. DirectiveRef is owner-named, not concretely declared in examined R3/K1/K3/R2 source references; qualified fixture id is explicit.
Domains: effectClass pure|observe|idempotent|compensable|irreversible; idempotency natural|precondition|key|none; boundary none|workspace|host|external; stop hard|cooperative; delivery recompute|at-least-once|at-most-once; doubt recompute|reexecute|reexecute_keyed|reexecute_precondition|poll|probe|compensate|surface; unknown surface|ask|fail
Joins: One immutable intent per qualified effect; original args and requires bindings; CG-1 with initial decision and request if ask. Positive-round ask uses new continuation group, never reappends intent. tool.surfaceName is presentation, never identity. key retains R3 sha256:string domain; qualified idempotency slot is separate.

## authority.approval.requested

Owner: `docs/design/S3_authority_capabilities.md`; SHA-256 `ff5526f62581b6038b6cbd545736da2f0ab10b334f17fe2d7915f2b54aa04fb3`. Read selector: [[675, 695]]. Revision: retained source declaration at file hash; no new event schema revision invented.
Required: approvalId, effect, approvalClass, deadline, previewRef, requirementDigest, argsDigest, offeredScopes.
Conditional: No conditional required fields among these eight. S7 complete pending binding/ask envelope is separate linked immutable fixture record; never substitute it for these field identities.
Domains: approvalClass routine|principal|human-interactive; offeredScopes members once|run|standing; human-interactive only once
Joins: effect is the source run-local ordinal resolved in explicit target run context. approvalId joins initial ask and A. digest/preview/deadline/scopes equal recorded pending source binding. CG-1 initial or v3 positive-round continuation-admission group.

## effects.effect.input_required

Owner: `docs/design/R3_effect_transaction_model.md`; SHA-256 `723fd43d51e41bebd6bf3f69721340b77a23721ecc8a2a2ad93431974cdb432c`. Read selector: [[482, 493], [913, 919]]. Revision: retained source declaration at file hash; no new event schema revision invented.
Required: attempt, round, requestRef.
Conditional: Target effect and prior-marker lineage are fixture context, not invented event body fields.
Domains: positive attempt; nonnegative round; encrypted requestRef
Joins: Own group after same-attempt previous marker and before domain receipt/routing. Next C increments round exactly once, same intent/args, new request/current requirements, original caps.

## effects.effect.settled

Owner: `docs/design/R3_effect_transaction_model.md`; SHA-256 `723fd43d51e41bebd6bf3f69721340b77a23721ecc8a2a2ad93431974cdb432c`. Read selector: [[423, 431], [482, 493]]. Revision: retained source declaration at file hash; no new event schema revision invented.
Required: attempt, outcome.
Conditional: resultRef/spill/stop/alreadyApplied/via/reason optional; effect ordinal is qualified fixture context. K3 denied requires decision (instantiated). Uninstantiated rejected requires rejection(truncated_arguments|unknown_tool|unparseable|invalid_arguments) and ArgError[]; ok result; tool_error errorClass/message plus optional result, errorClass execution_failed|output_invalid|precondition_failed|provider_unavailable|remote_protocol_error|sandbox_refused|resource_limit|_${string}; timeout stop(hard|cooperative)/acknowledged; cancelled stop; unknown no added fields; abandoned reason.
Domains: CallOutcome rejected|denied|ok|tool_error|timeout|cancelled|unknown; R3 abandoned reason cancelled|approval_expired|recheck_denied|run_ended. Settled via probe|handle; unknown only under admitted class semantics.
Joins: Denial decision reference resolves actual deny in same A group for these cases; no marker. No source replacement of decision by a reason object. One settle per effect.

## authority.decision.recorded

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: authorityKind, phase, target.
Conditional: Enforced: basis/ruleIds/grantSet/monitorVersion/decider/evaluatedAt/generations/grantIds plus branch fields. Caller: enforcedAuthority=false/recordedAt/provenance{kind,by,port,input}/verdict; deny adds reason; all authority fields forbidden. V4 approval-use/permit/standing also requires standingCurrent with originPolicy,heldGrant,serialization. Current held grant-set revision may exceed immutable admission revision.
Domains: enforced or caller-declared; instantiated enforced initial ask, issuance permit once/run/standing, approval-use permit once/run/standing, ordinary-dispatch permit, resolution-denial deny. DecisionBasis no-requirement|grant|default-ask|default-deny|no-approver|floor|forbid|budget-exhausted|fidelity|approval|deadline|revalidated|revalidation-failed|monitor-fault|unknown-kind. Consumption none|source-grants; source-grants requires nonempty consumed identities.
Joins: Actual producer/owning stream and phase; issuance refs cannot satisfy current C. Current authorization/generation/grant-set equality; caller references only caller permit; host fixes mode.

## authority.approval.resolved

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: stage, resolution.
Conditional: approved:receipt,pending; denied:receipt,decision; system-denied:approval,binding,target,decider,decision,denial
Domains: A approved|denied|system-denied
Joins: A atomic receipt/pending or actual deny; system has no human receipt; full embedded receipt equality.

## authority.issuance.pending

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: stage, key, winner, answerReceipt, selection, originalDeadline.
Conditional: Positive A only; full fixed selection, not just kind.
Domains: stage A
Joins: J1 exact winner/receipt/key/selection; originalDeadline=winner deadline; same A group.

## authority.issuance.issued

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: stage, result, key, winner, answerReceipt, resultRef, issuanceDecision, originTarget, originalDeadline, scopeKind, selection, authorization.
Conditional: run/standing require grant and carve; once forbids both.
Domains: stage B result issued; once|run|standing
Joins: J1 origin/winner/selection; same B decision/result; persistent additionally grant-issued/carve/revision; immutable across later C.

## authority.grant.issued

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: origin.
Conditional: approval:scopeKind,key,winner,answerReceipt,issued,grant,carve. Nonapproval uninstantiated:grant,sourceOrigin,ancestry,version.
Domains: approval run|standing; nonapproval root|derived
Joins: Full embedded Issued/grant/carve equals B result; same B group, same qualified grant everywhere.

## effects.effect.dispatched

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: stage, target, attempt, fence, idempotencyKey, deadline, round, preparation, marker, authority.
Conditional: ApprovalUse exact branch; ordinary has no approval identity. Preparation none/precondition/preimage/both.
Domains: C; approval-once|approval-run|approval-standing|ordinary-mediated|ordinary-caller-declared
Joins: J2 current target joins; J3 exact once consumption; J4 live persistent containment. one slot(effect,attempt,round); original caps; prior C1 lineage. Separate commit where R3 requires.

## authority.authorization.use_refused

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: stage.
Conditional: pre-use requestedKey/requestedTarget/operation/request/reason/refusal; C receipt only.
Domains: pre-use or C; pre-use six named reasons at canonical:227–229
Joins: Pre-use contains no discovered Issued/authorization/marker. C receipt exactly matches own support receipt; not-evaluated has no fabricated decision.

## support.answer-receipt

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: schema, result.
Conditional: approved winner/issuance/initialIssuance; denied approval/answer/operation/request/binding/target/decider/presence/denial/committed.
Domains: approved|denied
Joins: Source-defined public body; support label is fixture journal indexing, not event identity. Self-ref commits in same A; full copies equal.

## support.use-receipt

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: command, result, use, target.
Conditional: dispatched marker/authority; use-refused issued/reason/decision/refusal.
Domains: dispatched|use-refused
Joins: Source-defined public body; support label is not event identity. Full command commitment and receipt equality; first receipt never rewritten by alias.

## support.domain-input-receipt

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: receipt, inputRequest, principal, request, inputRef, recordedAt.
Conditional: Canonical names CommittedDomainInputReceipt but does not declare its concrete fields. These fixture fields expose required K3/R3 lineage and authorized input; they are NOT an invented normative schema.
Domains: Not a new event identity
Joins: Exact embedded receipt equals fixture record; requestRef/inputRequired/priorMarker and same effect/attempt chronology; source K3:1365–1373. Authentication is an oracle assumption, not evidence.

## support.terminal-state

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: run, state.
Conditional: No source-defined terminal event asserted; fixture oracle names terminal subject state and a position for chronology only.
Domains: terminal
Joins: Used only to forbid later writes to old subject while independently admitted r2 remains live. Not a real ledger.run terminal record.

## EffectBinding

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: effect, intent, attempt, args, requirements, requirementsRef, effectClass, dispatchScope.
Conditional: initial:kind/round0; continuation:kind/positive round/previousMarker/inputRequired/inputReceipt/continuationRequest
Domains: initial|continuation
Joins: Full target equality within each phase; current positive round versus immutable origin differs only by permitted lineage/requirements.

## IssuanceKey

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: approval, winningAnswer, ordinal.
Conditional: ordinal=1
Domains: one fixed key
Joins: Qualified approval/answer scope and J1.

## Selection

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind, scope.
Conditional: once exact; run run/offeredPattern; standing principal/toolIdentity/pattern/offeredPattern
Domains: once|run|standing
Joins: Entire selection fixed A/B; exact once; bounded current scope persistent.

## WinningApproval

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: approval, answer, operation, request, answerReceipt, binding, originTarget, preview, previewDigest, askEnvelope, selection, principal, eligibility, presence, policy, fidelity, generations, deadline, wonAt.
Conditional: Presence not-required eligibility or consumed verified/consumption/challenge/sessionGeneration/principal/surface. Only not-required instantiated.
Domains: v3 winner
Joins: Full repeated winner equality; deadline, request, eligibility and source pending binding joins.

## OnceAuthorization

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind, id, issuance, result, target, scope, singleUse, entitlement, extensions, generations, expiresAt.
Conditional: singleUse=true; entitlement effect-dispatch here. egress-retry uninstantiated requires complete EgressRetryBinding.
Domains: kind once
Joins: J3 and current exact consumption in same C; original generation history not reused as current checks.

## GrantAuthorization

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind, purpose, id, issuance, result, grant, originTarget, scope, grantSet, extensions, expiresAt.
Conditional: purpose issuance-result
Domains: run|standing
Joins: Immutable B; never accepted as CurrentDispatchAuthorization.

## AtomicGrantCarve

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: matchedAsk, matchedAskRevision, committedExceptRevision, except, mintedGrant, issuanceEvent.
Conditional: No optional fake once carve
Domains: persistent only
Joins: One actual B group and grant identity; fixed selection contained in both original and current ask ceilings.

## CurrentDispatchAuthorization

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: purpose, id, target, generations, grantSet, extensions, expiresAt.
Conditional: purpose dispatch
Domains: fresh C authority
Joins: J2 target; current generation/grant revision; fresh ID versus B and preceding C.

## UseKey

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: issuance, effect, intent, attempt, round.
Conditional: canonical slot omits issuance but immutable binding must match
Domains: positive attempt / nonnegative round
Joins: Equal command/decision/use/receipt/marker fields.

## UseCommand

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: operation, request, key, use, target.
Conditional: Caller supplies command, never success Issued or authority
Domains: v3
Joins: Full request scope/method/schema/payload/qualified target commitment; original command in receipt; alias only changes operation.

## ApprovalUse

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind, use, issued, authorization, currentDecision.
Conditional: once consumption{authorization,use,marker}; run grant; standing grant plus closed grantBinding origin-held or receiving-run with exact durable admission and bounded mapping.
Domains: approval-once|approval-run|approval-standing
Joins: J1–J4 and actual current decision exact branch.

## OrdinaryUse

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind, decision.
Conditional: mediated authorization; caller enforcedAuthority=false
Domains: ordinary-mediated|ordinary-caller-declared
Joins: Exact permit phase/producer; no fallback or approval fields.

## AnswerCallResult

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind.
Conditional: committed receipt; already-resolved resolution; submission-refused operation/reason; unavailable operation/reason
Domains: committed|already-resolved|submission-refused|unavailable
Joins: Only submission-refused directly instantiated here; approved/denied receipt body exists separately. Legacy v2 cannot be returned as v3.

## ConsumeResult

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind.
Conditional: committed receipt; pre-use-refused refusal; unavailable operation/reason
Domains: committed|pre-use-refused|unavailable
Joins: Exact returned receipt equals persisted full value, including original command on alias.

## ScopedLookup

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: kind.
Conditional: visible value; unsupported-revision required; binding-conflict; not-visible; unavailable reason; absent proof
Domains: six closed branches
Joins: Only visible use receipt and unsupported-revision instantiated; disclosure always precedes reveal.

## ContinueResult

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: generated exact inherited type body; provenance checked; new bodies/rules separately read in standing-import-amendment.md. Revision: heniochos/approval-continuation@4; flattened frozen v3 with exact bounded amendment.
Required: state.
Conditional: pending obligation; issued/refused result; unavailable reason; unsupported-revision required
Domains: pending|issued|refused|unavailable|unsupported-revision
Joins: Only unsupported-revision instantiated; no prior schema successful typed cast.

## RunGrant/StandingGrant

Owner: `docs/design/S3_authority_capabilities.md`; SHA-256 `ff5526f62581b6038b6cbd545736da2f0ab10b334f17fe2d7915f2b54aa04fb3`. Read selector: [[590, 604]]. Revision: retained source declaration at file hash; no new event schema revision invented.
Required: id, kind, scope, mode, issuer, origin, holder, provenance.
Conditional: Source optional approvalClass,parent,uses,expiresAt; provenance policyDigest/ruleId/approvalId/decision optional. Actual approval grants require approvalId+decision through canonical B; imported user-policy grants carry policyDigest. Canonical RunGrant/StandingGrant additionally require createdAt/expiresAt/revocationDomain/issuance/result/derivation/scopeKind; run adds run; standing adds principal/toolIdentity/pattern/storage. Source holder is actual RunId, never issuer. Native v4 original grant holder remains r1; a distinct imported user-policy grant holds r2 through durable mapping. Finite-use origin imports refuse.
Domains: mode permit|ask; issuer operator|user|authority; origin operator-policy|user-policy|preset|definition-request|approval|parent|self-narrowing; approvalClass routine|principal|human-interactive; CapabilityKind fs.read|fs.write|exec|sandbox.weaken|net.fetch|net.connect|net.search|browser|mcp.call|model.call|secret.use|principal.ask|spawn|code.exec|state.write|budget.extend|_${string}; unknown extension kind denied unless named exactly. Source scope is structured Scope or captured-content reference for argument-derived event metadata.
Joins: S3 bare GrantId/ApprovalId expand only under explicit immutable StoreScope; canonical qualified refs are not source bare IDs. source-body-projections.json retains this distinction and every required source field. Original B is immutable; receiving-run mapping uses distinct id, current admitted holder and both current revocation/expiry checks.

## QualifiedSourceGrant

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: exact inserted v4 body and import rules from standing-import-amendment.md; canonical-provenance.json. Revision: heniochos/approval-continuation@4.
Required: id, kind, scope, mode, issuer, origin, holder, provenance.
Conditional: Source optional fields retained. id/parent/approvalId qualified; argument Scope captured by ContentRef in event metadata. Source-body projection recovers bare ids under fixed StoreScope.
Domains: S3 complete issuer/origin/mode/holder/provenance domains unchanged
Joins: Distinct source body and qualified canonical wrapper; no field-name inference, no invented S3 codec.

## authority.grants.bound

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: exact inserted v4 body and import rules from standing-import-amendment.md; canonical-provenance.json. Revision: heniochos/approval-continuation@4.
Required: grantSetDigest, version, vocabularies, floorDigest, policyDigests, presets, admissionOutcomes, enforcement, mode, standingImports.
Conditional: version1; source header obligations retained; import list may be empty.
Domains: interactive|unattended; source admission outcomes granted-permit|granted-ask|dropped|refused; grant required iff granted-*
Joins: Header before intent/C; exact binding and actual user policy; immutable version1 differs from later current revisions.

## StandingGrantBinding

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: exact inserted v4 body and import rules from standing-import-amendment.md; canonical-provenance.json. Revision: heniochos/approval-continuation@4.
Required: kind, grant.
Conditional: receiving-run adds originGrant,admission,binding; origin-held forbids those.
Domains: origin-held|receiving-run
Joins: Origin-held uses original actual holder; receiving-run uses distinct SourceGrant id/holder mapped to immutable original B.

## StandingImportBinding

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: exact inserted v4 body and import rules from standing-import-amendment.md; canonical-provenance.json. Revision: heniochos/approval-continuation@4.
Required: originKey, originResult, originGrant, receivingRun, importedGrant, principal, toolIdentity, pattern, scope, originalExpiresAt, admittedAt, policy, grantSet.
Conditional: importedGrant is complete SourceGrant; source uses absent required in this import profile.
Domains: source issuer user/origin user-policy/mode permit; finite expiry
Joins: Both identities explicit; exact mapping in durable GrantsBoundBodyV4; no scope/expiry/count widening.

## StandingCurrentGuard

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: exact inserted v4 body and import rules from standing-import-amendment.md; canonical-provenance.json. Revision: heniochos/approval-continuation@4.
Required: originPolicy, heldGrant, serialization.
Conditional: originPolicy originGrant/policy/status/expiresAt/revocationGeneration/checkedAt; heldGrant grant/holder/grantSet/status/expiresAt/checkedAt; serialization commitGroup/generations
Domains: active status only for positive standing permit; failure yields refusal
Joins: Both revocation and expiry predicates serialize with C; current grant-set independently selected, no historical-admission shortcut.

## GrantAdmissionOutcome

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: exact inserted v4 body and import rules from standing-import-amendment.md; canonical-provenance.json. Revision: heniochos/approval-continuation@4.
Required: request, outcome.
Conditional: request kind/scope/required; weaker optional source WeakerMode. grant required exactly for granted-* outcomes.
Domains: granted-permit|granted-ask|dropped|refused; weaker none|network-direct|write-outside-roots|unix-socket|nested-weaker
Joins: Actual granted receiving id joins imported source grant and version1 header.

## V4UseRefusal

Owner: `docs/design/X1r4_artifacts/approval-contract.md`; SHA-256 `8c6688bc5871c3d611dde5402125c71fc01af3dc926c03aab6e3011cf6e11edb`. Read selector: exact inserted v4 body and import rules from standing-import-amendment.md; canonical-provenance.json. Revision: heniochos/approval-continuation@4.
Required: value refinement.
Conditional: Inherited TypedUseRefusal remains source-owned/opaque; two explicit added reason values only.
Domains: standing-import-invalid|standing-import-unavailable
Joins: Invalid mapping versus absent/unsupported mapping; two new qualified value overlays, no new event identities.

## S7 linked immutable pending fixture

Owner: `docs/design/S7_approvals_policy.md`; SHA-256 `520546a697a0754f98cf3a37ed7b6324a3132a2fd7e6f0fb41fe59b7260244be`. Read selector: [[291, 317]]. Revision: retained S7 previsibility semantic obligations; field arrangement below is a disclosed linked fixture, not an invented normative schema.
Required: approval, target, binding, askEnvelope, preview, previewDigest, policy, fidelity, approvalClass, principalRoute, offeredChoices, offeredScopes, offeredPatterns, deadline, askEnvelopeDigest, committedBeforeVisibility.
Conditional: All requests bind policy/fidelity/class/route/preview and complete offers before visibility. Persistent offers bind id to scope; positive winner and submitted persistent pattern join that original offer. Once submits no offeredPatternId. Default-ask deny/system/stale examples name actual recorded policy/revision without a fabricated source grant.
Domains: source approvalClass routine|principal|human-interactive; choices deny|approve; scopes once|run|standing; pending state retained until valid answer/system resolution
Joins: Original immutable linked fixture commits with requested/ask before A; winner policy/fidelity/preview/digest/binding/envelope equal that fixture. Expanded ask-envelope commitment and full preview captured bytes independently recomputed. Encoded wrapper fields are not a new event identity.

## RecordEnvelope — deliberately not instantiated

Owner: `docs/design/X1_ontology_convergence.md`; SHA-256 `87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9`. Read selector: [[75, 94]]. Revision: retained proposed X1 source envelope; no full dense journal claim.
Required: schema, stream, seq, previous, hash, commit, at, kind, producer, causes, evidence, payload.
Conditional: schema SchemaRef, stream discriminated StreamRef, positive EventSeq, previous/hash Digest, causes RecordRef[], evidence Mediation. Graph ref/schema/group/writer/producer/body metadata is explicitly fixture-only and does not replace this envelope.
Domains: StreamRef run|control|recovery; Mediation origin mediated|reported|reconstructed; completeness complete|partial|unknown; full source mediation domains remain declared at X1:81–94
Joins: Actual density/hash chain/commit authentication is unexecuted. Complete finite body and reference-join claims do not imply a complete source journal envelope.

## GenerationTuple

Owner: `docs/design/X1_ontology_convergence.md`; SHA-256 `87ee0313f681b37236d4f780e2362690fce32945889f2d9edb74e68570f32da9`. Read selector: [[175, 177], [211, 213]]. Revision: X1 seven-field base; approval canonical identity section explicitly preserves additional source generation where the profile requires it.
Required: storeEpoch, session, principalPolicy, grants, writer, scopeFreeze, placement.
Conditional: Finite approval fixture profile also includes source. This is the explicit approval-family source-generation refinement, not an undeclared source schema or scalar replacement.
Domains: Seq fields integers0..9007199254740991; writer Ordinal integer1..9007199254740991; source profile generation uses bounded Seq. Dimensions are independent, never interchangeable.
Joins: Every current C tuple equals its guarded authorization/commit facts; historical B tuple is immutable; later newly issued continuation B cannot roll the same authority/session/grant dimensions backward.

## Concrete leaves and projection boundary

{
  "artifact": "fixture-constructor-expansion.json",
  "expanded_graphs": "expanded-witnesses.json",
  "retained_source_projections": "source-body-projections.json",
  "independent_checks": "expanded-source-check-report.json",
  "source": "docs/design/X1_ontology_convergence.md:24\u201394,128\u2013149,175\u2013177; S3:514\u2013528,594\u2013603,680\u2013688; R2:369\u2013400",
  "known_types": [
    "StoreScope",
    "RunRef",
    "ScopedId",
    "EventRef(run)",
    "RecordRef(control)",
    "OperationRef",
    "Digest",
    "ContentDigest",
    "ContentRef",
    "SchemaRef",
    "RequestCommitment",
    "RequestBinding",
    "GenerationTuple",
    "captured source Scope"
  ],
  "rules": "Known declared leaves expand completely. Qualified canonical references project to source bare ids only with explicit scope context. Request binding target is StreamRef, full body remains committed. Source Grant scope metadata is actual ContentRef with a synthetic structured Scope payload. No fixture encoding is a normative product codec.",
  "opaque_owner_named_types": "Named but concretely undeclared canonical types such as EligibilityDecision, Policy, Fidelity, NormalizedArgumentPattern, OfferedPattern, AdmittedSurface, AuthenticatedDecider, MonitorVersion, TypedDenial, UnavailableGuard, CommittedDomainInputReceipt, ProfileExtension and EnforcementProbe use disclosed symbolic finite fixtures. These are not claimed compiled schema inhabitants. Source-declared leaves nested within them still expand."
}

sourceAtoms/pendingBindings/current/recordContexts/calls are explicit synthetic content, linkage, current-state oracles and public interaction fixtures. support.terminal-state is a state oracle, not an event. Graph ref/schema/group/writer/producer/body wrappers are not a full RecordEnvelope or dense journal. EventRef<T> in approval canonical is the logical qualified record-ref abstraction and may resolve control RecordRef; expanded tags preserve run/control distinction.
