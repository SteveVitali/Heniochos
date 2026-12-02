# ADR-317: The composed run's approval stages, its mediator's deps, policy authoring and approvals at resume

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94j
- **Requirement ids:** REQ-DX-110, as a part (as ADR-316). Bound, not stamped: REQ-SEC-219, -610 (T57), REQ-SEC-220, -613 (T58), REQ-SEC-603, -614 (T62), REQ-SEC-221, -621, -622 (T63), REQ-DX-210 (T79).
- **Spec:** S3 §4.7 (the approval stages), REQ-SEC-714 (a prepared permit's seal), S7 §4.1 and §5.2 (the view and its holds), REQ-SEC-221 (approvals at resume). Builds on ADR-208, ADR-209, ADR-218, ADR-219, ADR-307 decisions 6 and 14, ADR-310 decision 1, ADR-311 decisions 3, 10 and 12, and ADR-316. Its items came by the rulings ADR-316 names.

## Context

T94f's `runApprovals` builds each run's mediator and revalidator, and left `channel` and `proposed` at defaults that answered nothing (ADR-307 decision 14). T94h bound the mediator's `identity` and the engine's approval methods (ADR-311 decision 10). This ticket binds the rest of D-T57-5, D-T58-5, D-T62-4, D-T63-3's `resumeApprovals`, D-T78-4's approvals and refold, and the answer case of D-T79-8 and D-T79-6.

## Decision

1. **The mediator's other deps,** each bound through `runApprovals`' inputs (`sdk/src/defaults/run-approvals.ts`; their sources in `composed-run.ts`):
   - **`proposed`:** each begun call as its proposing step presents it, keyed on the gate's ordinal. In-process this is the tools plane's `proposed` (ADR-316 decision 1). At a resume it is the index folded from the record (decision 6).
   - **`channel`:** whether an approval route serves the run now. That is the engine's approval methods over the run it holds (`host.held(run)`, `composed-engine.ts`), and none for a run the engine does not hold.
   - **`issuance`:** the continuation's `lookup` (decision 2).
   - **`uncertainty`:** the run's recorded clock-uncertainty interval, the latest suspension's or resume's `clock.uncertain`, read from the record at a resume; 0 at a start.
   - **`enforcement`:** the placement's admitted probe, as T94c keeps it: the admission's probe reports on a start (`RunAdmissionSeam.probes`), the recorded ones on a resume, each enforcing above `none` (ADR-288's rule).
   - **`wake`:** the store's commit notification for the run's stream.
   - **`clock`:** the run's injected clock (ADR-316 decision 5).
   - **The holds** were each shown through these inputs over a run's own record: `route_unavailable`, `clock_uncertain`, `enforcement_unavailable` (`sdk/test/composed-mediator.test.ts`).
2. **Stages B and C** (`createApprovalContinuation`, built in `runApprovals` for every run).
   - **Its deps:**
     - `run`, and `route` (the run's principal route);
     - the run's reader;
     - `ledger`'s `scopeJournal` over the scope's store, producer `authority`;
     - the run's `RunAuthority`, the reopened one on a resume;
     - the point, its drafts and guard, and its `approved` wrapped so each permit's authorization is the use's latest (ADR-316 decision 6);
     - the mediator's `approver`;
     - the stages' `current` (decision 3);
     - `proposed` (decision 1);
     - `dispatch` (below);
     - `standingTtlMs` from the run's envelope: its `run_wall_ms`, else its `turn_wall_ms` (30 minutes on `default@1`), else the approval deadline (REC.2).
   - **Where B runs:** stage B's `continue` is called when the run's revalidator first permits an asked call under its approved answer. That is in the approval waits' revalidator (ADR-316 decision 4), over the issuance key the committed resolution names (`run-use.ts`, `issue`). So a `run` or `standing` answer's grant is minted, and its B group committed on the authority journal, before the use.
   - **C, the use:** at the call's dispatch, the tools plane's adapter hands the dispatch to `use` (`run-use.ts`). It builds the use command from the record (the issuance key, the intent's record, the request's digests and requirements, the principal's operation `use-<ordinal>`, and a request commitment keyed by the conversation scope's MAC), and calls `consume`.
     - `consume`'s `dispatch` is the gate's dispatch of that effect's ticket, with the authorization's re-check and stage C's `hook(command)` as `EffectPreparation.hook`. So C's current decision commits in the dispatch marker's group.
     - A refused use is recorded by `consume` (`authority.authorization.use_refused`), the effect settles `abandoned`/`recheck_denied`, and the call is answered `denied`, naming that record.
   - **The cases** (`sdk/test/composed-stages.test.ts`):
     - a `run` approval's B group is `issuance.pending`, `issuance.issued` and one `grant.issued`; its use's marker group is `[effects.effect.dispatched, authority.decision.recorded]` (C, `basis: revalidated`);
     - a `standing` approval likewise;
     - the no-hook mutant (M6) commits the marker alone.
3. **The seal: stages B and C read the run's admitted grant set (F5, worker ruling 3, point 1).**
   - **The bug.** Stage B seals a permit with `context.policy` (`continuation.ts:454–461`). `runContext` names that policy as the current grant-set digest (ADR-307 decision 6). B's own mint of a `run` or `standing` grant changed that digest, so C refused every such use `permit_invalidated`.
   - **The form.** The stages' `current` is `runContext`'s context with `policy` naming the run's admitted grant set: `authority.grants.bound`'s schema, and `RunAuthority.bound`'s hash. `runContext` is unchanged for every other caller, and ADR-307 decision 6 is not amended.
   - **What the seal compares:** the admitted grant set's reference and the principal-policy generation, with the arguments, the selection and the destination.
   - **What it still catches:** a principal-policy change.
     - C0 has none mid-run. The policy files are read at admission, and authoring's write refuses (decision 4).
   - **What it no longer catches:** a grant-set change after admission, as such. C's current re-decision catches any that removes the coverage:
     - a revoked minted grant, refused `revalidation_failed`;
     - a narrowing that drops it, refused `revalidation_failed`;
     - the field is the current decision's grants, which lack the minted grant.
   - **Under the current-digest form** the narrowing is refused the same way, since dropping the minted grant restores the admitted digest. So no protection is lost.
   - **The cases:** `run` and `standing` admitted, revoked and narrowed between B and C refused (`composed-stages.test.ts`), and `once` unchanged (`composed-approvals.test.ts`). The current-digest mutant (M4) fails the `run` case.
   - This reading is marked for REC.2.
4. **Policy authoring.** `createPolicyAuthoring` is built for every run (`RunApprovals.authoring`):
   - **`workspace`:** the bound workspace manifest's digest, or the plan's digest with none, as the completion gate's snapshot reads it.
   - **`fidelity`:** at C0, the admitted probe's `capabilities` digest, the backend's capability record. No C0 part produces a fidelity record (REC.2).
   - **`commit`:** refuses `feature_unavailable`. A policy write's home is the host's operator or user policy file, which the C0 composition does not write (REC.2).
   - **The case:** a preview whose workspace moved is refused `binding_changed` at `["binding","workspace"]`, with nothing appended.
5. **Stage A through each run's mediator** (D-T57-5).
   - An approve with the request's binding digest commits `authority.approval.resolved` on the SQLite store. Its decider is the human principal from the authenticated session; its `bindingDigest` is the decision's. The call's re-decided dispatch follows it.
   - A mismatched digest is refused `answer-binding-mismatch`, and an answerer for another principal's run `ineligible-answerer`. Neither resolves anything.
6. **Approvals at resume and the refold** (D-T63-3's `resumeApprovals`, D-T78-4's approvals and refold).
   - **The binding.** `ResumeBinding.approvals` runs T63's `resumeApprovals` over `runApprovals`' revalidator, the mediator's `resume` slice, `runContext` and the index of begun calls folded from the record: each asked call's intent, its decision's origin, and its approval request with the captured requirements read back, keyed on the gate's ordinal.
     - Each call it denies is answered through the gate (ADR-316 decision 3).
     - It answers the count that stays pending (`kernel.ts:2855`).
   - **The refold needs no projection of this ticket's own.** T94g.1's message projection folds the ledger at each request (ADR-310 decision 1), and the resumer passes `TRANSCRIPT` and `HANDLE_TABLE`.
   - **The cases** (`sdk/test/composed-resume-approvals.test.ts`):
     - an attended run resumes `awaiting_decision`, its approval listed through the resumed mediator, still pending under its original deadline, an approve held `enforcement_unavailable`;
     - with no channel, the approval takes `resume-invalidated` after the takeover, its call is answered `denied`, and the resumed run's first request holds both earlier steps, each `tool_use` paired with its answer.
   - **The mutants:** unbound `approvals` (M8) fails the invalidated case, and a projection holding only this process's history (M9) fails the refold.
7. **The answer case over T94h's methods** (D-T79-8, D-T79-6). `approvals/list` lists a composed run's pending approval `eligible: true` to its principal. A forged session for another principal is refused by the boundary before the mediator is asked. `approvals/answer` with the binding resolves it through the run's mediator under the principal's own credential, and the run completes. The byte scan finds neither the fake credential nor the session in any answer or record (`sdk/test/engine-approvals.test.ts`).
8. **What moved to T94n, on D-T94j-1** (worker ruling 5):
   - **F7: answering a parked run's approval.** A run resumed with an approval pending is parked at once and its lease released, so its mediator lists the approval but an answer is refused `ledger_unavailable`. The form, an answer that unparks or a write through a takeover, is for T94n's drafter to propose. The parked approval's name reads `unknown`, because the eviction's suspension record carries no waits (REC.2).
   - **Deliverable 8's ordinal case,** with a summariser's call between two steps. It needs command outputs, whose placement a composed resume cannot re-attach until T94n.
   - The answer committed before the stop, and F6, as ADR-316 decision 9 states.

## Consequences

- An approved call on a composed run runs through stages A, B and C on the real store, its C decision in its marker's group. A `run` or `standing` approval's minted grant serves its use.
- **An approval left pending at a stop** stays pending through an attended resume, and is invalidated at a resume with no channel. Its answer after the resume waits for T94n (F7).
- **Readings for REC.2:**
  - the stages' admitted-policy seal;
  - `standingTtlMs` from the envelope's wall clocks;
  - the fidelity stand-in;
  - the C0 policy write's refusal;
  - `channel` as the engine's hold;
  - `answered` from commit notifications;
  - the parked approval's `unknown` name.
- **A latent engine defect, fixed here:** the engine's run-exit hook read the run's erasure scope with no catch, so a store drained while a run's exit settled left an unhandled rejection. Its read and retire are now one guarded chain (`composed-engine.ts`, `keep`).

## Alternatives considered

- **Amend `runContext`'s `policy` for every caller.** Rejected by worker ruling 3: it amends ADR-307 decision 6 and a landed pin, for no gain over the stages' own context.
- **Drive the use through the kernel's dispatch with no `consume`.** Rejected: a stage C refusal would then record nothing, and end the run as a dispatch fault.
- **Run B at the answer's commit.** Rejected: B must start from the run's own re-validation of the approved call, and the waits' revalidator is the one path back to authority.

## Revisit trigger

- T94n lands F7's form, F3's fix or the re-attach.
- A C1 policy write lands, so the seal must catch a mid-run principal-policy change.
- REC.2 rules on the readings above.
