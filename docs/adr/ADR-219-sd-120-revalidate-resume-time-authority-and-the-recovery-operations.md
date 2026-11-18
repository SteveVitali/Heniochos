# ADR-219: SD-120 — revalidate, resume-time authority and the recovery operations

- **Status:** Accepted
- **Date:** 2026-11-18
- **Ticket:** T63
- **Requirement ids:** REQ-POS-520, REQ-SEC-221, REQ-SEC-621, REQ-SEC-622, REQ-SEC-634, REQ-SEC-635 (shared decision SD-120; consumes SD-194, SD-108, SD-114, SD-117, SD-118, SD-078; hand-off D-T58-6)
- **Spec:** §8.1 (approvals A/B/C, resume-time authority); §5.2 (recovery; "fresh current authorization exists"; a `repeatOf` an unknown defaults to ask for compensable or irreversible effects); §2.5 invariant 2 (every new action needs current authority); S3:1485 (REQ-SEC-221, F6); S7 F7, F9, §5.4 and the recovery defaults below its table (S7:679, :680, :692, :693); P5:723; ADR-077, ADR-153, ADR-159, ADR-161, ADR-163, ADR-203, ADR-208, ADR-209, ADR-218

## Context

T13 declared `Revalidator` (packages/contracts/src/authority/seams.ts:84) as the one injected path by which a re-dispatch, a resume or a compensation regains current authority, over `RevalidationRequest` (sources/flow.ts:92): a purpose, the effect, and what was recorded for it (`permit`, `pending-approval` or `none`). Its callers have landed, with fakes standing in for it:

- the effect gate's recovery (T39, T40) calls it for `resume` and `redispatch` with `recorded: none` (packages/effects/src/gate.ts:604);
- T42's answer path calls it for `resume` with the recorded approval (gate.ts:638): an `ask` keeps the effect pending and writes nothing, a deny settles it `denied`, a permit dispatches attempt 1;
- T41's resumer counts approvals at step 7 and expires those past their deadline, but applies no channel or residency rule.

`authority` cannot import `effects` or `ledger`, and `effects` cannot import `authority`. The decision point's own `revalidate` (T55) re-requires an authorization this process minted, so after a process loss it always fails. Stage A (T57) already has the one typed system denial, `cancel(approval, "resume-invalidated")`, and a re-decision of an approved answer that appends nothing; T62's mediator holds stage A and returns no member that exposes it. `decide` (T55) receives `repeatOf` (T39) but had no rule for it. The five operations of REQ-SEC-634 each have a registered kind owned by another part, all already stated: `ledger.run.cancelled` and `ledger.run.unparked` (`ledger`), and `effects.effect.intended` and `effects.effect.resolved` (`effects`).

## Decision

1. **`createRevalidator(deps)`** (packages/authority/src/revalidate.ts) implements `Revalidator` over the run's `DecisionPoint`, the point's `approved` decision (T58), the mediator's `resume` slice, an injected `channel()` and the run's `authority.grants.bound` record.
   - **No recorded permit is reused.** `none` and `permit` are decided by `point.decide` now. A recorded permit is first held to the call it bound (effect, argument digest, normalized requirements, store scope); any difference denies `binding_changed` before `decide` runs. The recorded authorization is never returned: the point mints a new one, bound to the current generations.
   - **A decide that fails is no permit.** The seam's promise rejects, so the gate's `decision_unavailable` holds the effect and nothing is settled. The revalidator never calls the point's `revalidate` or `verify`, so a fake that would accept a recorded permit there confers nothing.
2. **Resume-time approvals (REQ-SEC-221, REQ-POS-520, REQ-SEC-621, -622).** A `pending-approval` request is answered from the run's committed records alone, through the mediator's `resume.recorded()`.
   - **The recorded request.** The cited approval must be recorded for exactly this call (`approval_unknown` otherwise), with the recorded binding, deadline and argument digest (`binding_changed`).
   - **An approved answer** is honoured only if re-validation passes. T58's revalidation set is applied first as the enforcement the answer was given under: its placement and freeze generations must equal the context's (`enforcement_changed`). Then stage A's `revalidate`, unchanged, re-decides through `decide`; its refusal is the deny. When it answers the same ask, the point's `approved` mints the single-use permit, basis `revalidated`, scope `once` (B's own coverage for the origin effect).
   - **A denied or system-denied answer** denies with its own code, naming its resolution record.
   - **An unanswered request** past its original deadline gets stage A's deadline denial (`approval_expired`). Before it, the request is re-decided now. It stays pending only as the same ask (the same derived approval id, at no higher class) or a permit, while the resume is attended (`residency: attached`) and a channel is bound. It is then returned as the recorded ask: its id, binding, class and original deadline, so no clock restarts. Otherwise stage A's `cancel(approval, "resume-invalidated")` records the system denial, and the deny names that record. A permit now does not drop the recorded request: it stays the obligation, pending or invalidated.
   - **`resumeApprovals`** applies the same path, purpose `resume`, to every unanswered approval of a resumed run, as its proposing step presents the effect. One with no proposing step is reported and left as recorded.
3. **The mediator's `resume`** (additive on `ApprovalMediator`) is the system-only slice the revalidator works through: `recorded`, stage A's `revalidate` and `expire`, and `invalidate`, which is `cancel(approval, "resume-invalidated")`. It has no answer, receipt lookup or free-decider cancel. T62's member-list pin is converted to that invariant in its own commit (BM-TEST-01). The run's writer still reaches stage A only through the mediator (D-T62-4).
4. **REQ-SEC-635 in `decide`** (step 8b; `DECIDE_VERSION` moves to `heniochos/authority-decide@2`, so a recomputation names the procedure a decision was made by). A `repeatOf` proposal is denied, basis `revalidation-failed`, code `stop_evidence_unrecorded` (effects' existing fence reason), until `DecideFacts.repeatFence` names the committed stop evidence for the repeated effect's last attempt. A fenced compensable or irreversible repeat that a grant would permit becomes an ask of class `principal`, which an unattended run denies (`no-approver`), as S7 §5.4 rules. The repeat is a new effect with its own decision, so the unknown effect's authorization never verifies for it. `unknownPolicy(residency)` is the default for the gate's `onUnknown`: `fail` for an unattended run's external unknown, `surface` attended (`ask` is C1).
5. **REQ-SEC-634's operations** (packages/authority/src/operations.ts). `createRecoveryOperations` takes five typed requests (`RECOVERY_OPERATIONS`): cancel, compensation, undo, attest and unpark.
   - **Authority.** Each is authorized at every call through T31's principal boundary (`runs.cancel`, `runs.compensate`, `runs.undo`, `runs.attest`, `runs.unpark`, all with action `run.control`).
   - **Records.** Each answers the record its owning part's stated kind commits, and `authority` produces none of those kinds:
     - cancel: the `cancelled` terminal outcome of `ledger.run.cancelled`, which T41's `cancel` commits with no recovery and no retry;
     - unpark: the `ledger.run.unparked` body T41's `unpark` takes;
     - attest: an `effects.effect.resolved` resolution `by: principal` citing its evidence record, or none for leave-unknown, the default;
     - compensation and undo: new effects, each with its own current decision (a compensation's through the revalidator, purpose `compensation`; an undo's through `decide`). A deny refuses the operation.
   - **No retry.** No operation dispatches or retries an effect.
   - **Repeats.** A repeated operation id with the same request answers its first record after the current check. A compensation or an undo is decided again instead, so a record never replays a permit. Another request under the id is `operation_conflict`. The durable unpark dedupe stays T41's (it appends nothing for a recorded operation).
6. **D-T58-6** is not closed here. No registered kind and no stated body member carries a dispatched use's operation and request commitment. The C decision `authority.decision.recorded@1` has none. Adding one would move a committed body schema, and its digest is pinned by testkit's stand-in drafts, `effects`' child fixtures and the ledger's stated-draft fixture. Inventing a kind is forbidden. The row's dated note asks REC.2 to rule whether the use key's receipt suffices, rebuilt from the marker and the C decision without the command, or whether a body revision carries the command.

## Consequences

- **Versions.** `authority` 0.7.0 is breaking-sized, as `pnpm semver` sizes it: `DECIDE_VERSION`'s literal, the mediator's new member, and the new exports. It has no dependent with a version range. `contracts` (0.27.6), `ledger` (0.9.1), `effects` (0.5.1) and `testkit` (0.7.0) are unchanged; no graph edge, kind or schema is added.
- **The callers meet it at T94.** AC1 is proved in `authority`'s suite through a stand-in of the gate's call shapes (packages/authority/test/revalidate-support.ts `gateStandIn`: gate.ts:604's recovery, :638's answer, and a compensation helper). The real gate first takes the real revalidator in T64's kernel and T94's composition (D-T63-3).
- **Deviations for REC.2.**
  - The landed gate's compensation (`compensate` → `runEffect` → `decide`) decides the helper fresh through `decide`, not through the seam's `compensation` purpose. Both are current authority and neither reuses a permit; D-T63-3 asks the wiring to route it through the revalidator, or REC.2 to rule that the fresh decide suffices.
  - The floor digest is not compared at resume, as B compares it at issuance: the floor is bound once per run at admission (`floor@1`), and `decide` still applies its rules.
  - The operations' in-process dedupe is per process; durable dedupe is the owning part's.
- **Wiring** (D-T63-3, T64 and T94):
  - the revalidator into `EffectGateDeps.revalidator`;
  - `resumeApprovals` at resume;
  - `DecideFacts.repeatFence` from the recorded stop evidence;
  - `unknownPolicy` into the gate's `onUnknown`;
  - the operations behind the Engine's run-control methods.

## Alternatives considered

- **The point's own `revalidate` for a recorded permit.** After a process loss it fails every permit, which turns REQ-SEC-221's re-validation into a blanket deny, and in process it would stand on the recorded permit's brand.
- **A fresh `decide` for an unanswered approval, returned as is.** Its ask carries a new deadline from the resume's instant, which would silently extend the approval clock (REQ-SEC-622). The recorded ask is returned instead.
- **The revalidator returning `resume_invalidated` without stage A's record.** The approval would stay pending in stage A while the gate settled the effect denied. Stage A's one system denial is the record, and the deny names it.
- **A second deny path for invalidation.** Forbidden by T57's design, and unnecessary.
- **The `repeatOf` rule in the revalidator or the operations.** A repeat is a new proposal that reaches `begin` → `decide`, so only `decide` sees every one, and only the point can mint the ask a fresh review needs.
- **Authority drafting `ledger.run.*` or `effects.*` records.** Producers append only their own kinds (ADR-103).
- **Closing D-T58-6 with a `decision-recorded@2` carrying the use command.** It is a committed schema move across three packages' fixtures for a question REC.2 owns, and the contract allows recording the ruling instead.

## Revisit trigger

- T94's composed run binds the real gate to the revalidator, or the gate's compensation is routed through the seam.
- REC.2 rules on D-T58-6, or on the v4 bodies (ADR-209).
- A presence verifier (C1), `ask` for an unknown attestation (C1), or REQ-SEC-634's C1 slice lands.
- The composition advances the placement generation on a plain resume, which would make every approved answer `enforcement_changed` at resume.
