# ADR-339: The resumed approvals, the takeover write and the recovery operations behind runs/cancel

- **Status:** Accepted
- **Date:** 2026-12-04
- **Ticket:** T94n.2
- **Requirement ids:** REQ-DX-110, as a part: the resumed approvals' answers, the takeover write for an answer and a cancel, and the recovery operations behind `runs/cancel`, as `sdk` assembly code adding no mechanism, with `effects`' F3 patch. T94 and the other inserts stamp their own parts, and T94o closes the id.
- **Spec:** answers ADR-311 decision 9's cut 2, ADR-316 decision 9 and ADR-317 decision 8. Builds on ADR-296, ADR-317, ADR-318 and ADR-335 to ADR-338, and rewrites none of them.

## Context

D-T94j-1 owed four items to this ticket: F3, the approval binding `effects`' fold takes; F6, the ask after a takeover, with T94j.1's restart dispatch; F7, an answer to a run that holds no lease, with T94j.1's egress resume case; and the ordinal case. D-T94h-1's cut 2 owed the recovery operations behind `runs/cancel` (with D-T63-3's wiring). D-T78-4 waited on the ordinal case and F7.

These rulings shaped the contract and the run. Each is in `docs/planning/work/_coordinator/`:

- **Ruling 1 for T94n.2:** `2026-12-03-T94n.2-ruling-1.txt`, SHA256 `0f08967b08d9a97114dbc4bacd106d6e58a6e476a5fa0ff9b295bfb566dc4e6c`. The write form, ruled as drafted (point 1).
- **Ruling 2 for T94n.2:** `2026-12-03-T94n.2-ruling-2.txt`, SHA256 `aac5778ac1a33c11db49e359d6d1924f62b7f7bb862bfb6b29445149ea1d1c5e`. Point 2 is the cut taken before review: D-T94c-1, with D-T89-5's takeover clause, moved to T94n.8.
- **Ruling 3 for T94n.2:** `2026-12-04-T94n.2-ruling-3.txt`, SHA256 `80c486c048cfd54d936831cdf47b70ddb6e5d52ebfd362fa215c97db249e7035`. The contract re-cited at T94n.1b's close (a0f2dfa6), and its seam.
- **Ruling 4 for T94n.2:** `2026-12-04-T94n.2-ruling-4.txt`, SHA256 `26349adbaa6e4aa2d49acb00768745cb8413121b721c08dd93f5789494d833d5`. The final review round: the pre-check's table check, and the REC.2 reading for `suspended` `crashed`.
- **Worker ruling 1 for T94n.2:** `2026-12-04-T94n.2-worker-ruling-1.txt`, SHA256 `1054718cd77f69ed7e38b5947189ff2687be7cd12b00df764ad8d8c9b803d6ef`. It answers the worker's stop on the gate's precondition rule (decision 3).
- **Worker ruling 2 for T94n.2:** `2026-12-04-T94n.2-worker-ruling-2.txt`, SHA256 `e18706d8c2641409a555c36e8e81609db1e951020fb8f4a1dc14be798c9cba63`. It answers the worker's checkpoint and the stage-B finding (decision 6).

Neither worker ruling changes the write form. Both move cases to a new insert, **T94n.2b**, named in decision 10.

## Decision

1. **F3: the binding comes from the decision record** (`effects/src/fold.ts`).
   - The fold kept an approval request's `approvalBinding` from the request's `requirementDigest`. Authority answers against the decision record's `approval.binding`, so a resume re-validated an answered approval against the wrong value.
   - The fold now reads the `authority.decision.recorded` of each ask's decide group (`DECISION_RECORDED_KIND`, :41). It keeps no record for it: the `id` and `binding` sit in a per-table map (:43, :87), and the request takes the binding only when the decision's `approval.id` is the request's (:126).
   - The gate's `load` reads that kind too (`gate.ts:340`, `DECISION_KIND`).
   - No export's signature changes, and `FOLD_KINDS` does not change. Its doc changes, so `effects` moves 0.5.3 → 0.5.4, a `doc-changed` patch (`pnpm api`, `pnpm semver`).
   - **Tests.** The new `waits-kill.test.ts` case fails on the landed fold and passes after. The `requirementDigest` mutant fails it.
   - **The landed assertion it turns:** `waits-kill.test.ts`' binding assertion, before `"c".repeat(64)` (the request's digest), after `"e".repeat(64)` (the decision record's binding). Its fixture's decision payload gains `approval: { id, binding }`.
2. **The resume binding's answers** (`composed-run.ts`, the binding's `approvals`: `heldAnswer` :1817, `answerResolved` :1850). After `foldBegun` and the clock uncertainty, and before `resumeApprovals`, the binding runs two steps:
   - first, F7's held answer (decision 4);
   - then each approval answered before the stop whose effect is still `pending_approval`. A deny goes through the waits' answer, which presents the call by its proposing step and never dispatches. An approve goes through the gate's `answer` with T94n's table (`recoveryActions(openSteps(…))`). A refusal is thrown, so the kernel's catch answers it.
   - **Stages B and C on this path.** An approve's dispatch would carry the authorization its re-decision mints. No approve dispatches here (decision 3), so stages B and C are not reached on this path in this ticket.
3. **The gate's precondition rule, and the pin** (worker ruling 1).
   - **The finding.** `gate.answer` re-executes an `idempotent` effect with `precondition` idempotency only under the precondition its first marker recorded (`effects/src/gate.ts:1194–1202`). `write` and `edit` are such effects (`tools/src/coding.ts:332, :338`). An approve answered before the stop, of a call that never dispatched, therefore has no marker and is refused `precondition_required`. T94n's table's other steps, materialise (`natural`) and the test command (`none`), are never a model step's asked call.
   - **The pin** (`sdk/test/composed-answered-resume.test.ts`, for T94n.2b to convert). A run's first step dispatches a granted `CHECK`, so its probe is recorded. Its next step's `edit` asks, the principal approves it, and the holder is killed at the group holding the edit's dispatch marker (`markerOf`), with no stop recorded. On the resume:
     - the binding's `gate.answer` passes re-validation with the folded binding and is refused `precondition_required`;
     - nothing is dispatched or settled, the approve stays committed, the effect stays `pending_approval`, and the file is unchanged;
     - the run ends `suspended` `crashed`. The records carry no refusal code, because the kernel's catch answers the throw.
     - F3's `requirementDigest` mutant fails the pin: the resume ends `ended`, not `suspended` `crashed`.
   - **The interim reading** (T94n.2b's, not REC.2's). A committed `write` or `edit` approve that the binding meets ends `suspended` `crashed` on each resume, until the crash-loop guard parks the run (`effects/src/resume.ts:653–682`). The parked cancel then closes it.
   - **The recorder's window over the binding's answers is not built here.** No case that stays dispatches inside it: a deny never dispatches, and the egress retry would run in the kernel's drive. So the window moves to T94n.2b with its mutant, and `recovering` is set as before, by `admittedAt` only.
4. **The write form, and F7** (ruling 1, point 1, as drafted). An engine method that writes to a run holding no lease does three things, in order:
   1. It takes the run over through the composition's resumer, over a fresh build (`resumeRun` and its `resumedBuild`, `composed-resume.ts:122`: T84's gate, the reopen, R21, the restarted broker and `buildRun`).
   2. It writes only through the taken-over writer, once the hand-over has built the gate, mediator and revalidator over it.
   3. It ends with the run's own hand-over or close.

   There is never a write with no lease, and never one through an exited drive's writer.
   - **The pre-check** (`precheck`, `composed-engine.ts:246`). It is an exported module function of `composed-engine.ts`, not of `sdk`'s index, so `sdk`'s API report does not move. It reads the run's record, and only the run's own pending ask goes on. Its checks, in order:
     1. a terminal run is refused `closed`;
     2. an approval this run never requested is refused `submission-refused` `malformed-submission`;
     3. a resolved approval is answered `already-resolved`;
     4. a submission whose binding is not the decision record's is refused `answer-binding-mismatch`;
     5. a submission whose effect is neither `pending_approval` nor an egress ask with a dispatched origin (one whose dispatch marker precedes the request) is refused `stale-submission`;
     6. an approve of an effect T94n's table cannot rebuild (its recorded tool not among `REBUILT_TOOLS`: materialise, the test command, `write` and `edit`, `composed-run.ts:420`) is refused `recovery_unsupported` (ruling 4, point 1);
     7. an approve the gate would refuse `precondition_required` is refused with that code. This means `delivery` `idempotent` with `precondition` idempotency, and no first-marker precondition. Both are read from the record, as the gate reads them, so nothing is refused that the gate would pass (worker ruling 1, point 2).

     The table check runs before the precondition check. Anything refused here appends nothing and counts no resume toward the park.
   - **The held answer** (`heldMediator`, `composed-engine.ts:716`). The engine's approvals binding gives a run it does not hold a mediator whose `answer` runs the pre-check, then resumes the run (`resumed`) with the answer held for the binding.
     - The binding commits it through the resumed run's own mediator, before decision 2's answers.
     - The reply is that mediator's result. If the exit comes first, the reply is `unavailable`, coded with the exit's refusal, stop or kind, and nothing of the answer is recorded.
     - The binding's backstop refuses an approve whose step `rebuild` still refuses (a test command whose recorded arguments no longer match) before the mediator commits. It replies `unavailable` `recovery_unsupported`.
   - **The landed answer it replaces.** F7's approval, listed with its controls `route_unavailable`, that no answer resolved: an answer is now a takeover and a commit.
5. **The resume binding's count takes in a pending egress approval** that no call waits on (`composed-run.ts:1918`, landed and unchanged), so an attended resume of a run killed after its egress ask exits `awaiting_decision`. The egress pin shows it (decision 6). This answers T94j.1's open question, for REC.2.
6. **Stage B on a resumed run: the finding, and the egress pin** (worker ruling 2). The coordinator checked the finding at a0f2dfa6.
   - **The finding.** The resumed build reopens the run's authority with `runId`, `bound`, `revoked` and `placements`, with no broker endpoint and no backend (`composed-resume.ts:100–105` at a0f2dfa6). Its `createAuthority` has no `egress` enforcer (:73–92), where a start's has one (`run-admission.ts:174–186`).
   - So a stage-B issue on a resumed run is refused. First `authority/src/compile.ts:326–332` refuses `unenforceable_bound`: the placement has egress rules and no broker endpoint. With an endpoint, `authority/src/admit.ts`' backend judgment refuses `backend_dimension_missing`.
   - The reopen is T94n.1's, and this ticket leaves it unchanged. Stage B's issue on a resumed run, with the reopen fix, moves to T94n.2b.
   - **The egress pin** (`engine-held-answer.test.ts`, "the egress resume case"). A run's command meets an origin-scoped egress ask (`egressAsk`) and is answered 403 `approval_required`. Its dispatch opened the placement. Its holder is killed at the second group holding `model.call.completed`, with no stop recorded.
     - A fresh engine's `runs/resume` keeps the approval pending.
     - The principal's run-scope approve passes the pre-check's origin branch. `authority.approval.resolved` commits after the answer's own takeover.
     - The binding's `uses.issue(approval, false)` then commits `authority.issuance.pending` and `authority.issuance.refused` `unenforceable_bound` to the authority journal.
     - The pin asserts what those records show, and its origin mutant fails it. It asserts no retry: the engine's composition hands the case no broker listener.
     - The binding's issue and push stay in `heldAnswer` for an approved egress answer (`uses.issue`, then `broker.push()`), since `runEgress` arms no watcher for an ask recorded before the stop.
   - ADR-335 decision 10 (no model-placement lease or renewal between stage B's push and the kernel's guard) and the retry under the kept turn are T94n.2b's to show, with stage B.
7. **The parked cancel behind `runs/cancel`** (`cancel`, `composed-engine.ts:826`; `cancelled`, :591; `cancelRun`, `composed-resume.ts:105`; `cancelGate` and `cancelParked`, `composed-run.ts:1778, :1799`).
   - **A driven run, or an unknown one,** goes through the run methods' cancel, unchanged. A closed run is refused `closed`.
   - **A run no engine drives** goes through decision 4's form, with the build's resumer's `cancel` as the takeover. It is the resume's build without the kernel's resume: no port `finish`, no `recover` (so no admission, no kept turn's push and no mint), and no `interrupts` binding.
   - **The cancel's closing group is built after the takeover.** The hook returns a gate whose `close` does three things:
     - it captures the reason through the run's input port over the taken-over writer;
     - it asks T63's `cancel` with the principal's credential;
     - it closes with the `cancelled` terminal the operation answers.

     The gate's own close settles every open effect, `abandoned` with no attempt, in the same group before the terminal. `Resumer.cancel` takes prebuilt drafts, and the reason is captured content that commits only with the taken-over writer's append, so it cannot be built before the takeover.
   - After the close, the takeover's lease is released and the build's broker is abandoned and closed. The answer is read from the record, as the run methods' cancel answers it.
   - **The landed answer it replaces.** `engine-resume.test.ts`' pin, before "cancels, expects `run_not_driven`, then resumes". After: it resumes as before, and the parked cancel case replaces the pin.
8. **The operations kept per run** (`composed-run.ts`, in the hand-over after `runApprovals`; `StartedRun.operations`, :391, and the internal `BuiltRun`, :406).
   - Each composed run builds T63's `createRecoveryOperations` over the deps' identity (its `authorize`, :1148–1152), the run's point, `runApprovals`' revalidator and the run's `runContext`. On a resumed run these are over the reopened authority. A composition given no identity builds none.
   - They are kept on the internal `StartedRun`, never on `ComposedRun`, so `sdk`'s API report does not move. None is exported. T95's contract names none of them, and if T95 needs one, that is T95's to raise.
   - Each commit is its owning part's (`committing`, :1270). A definite attest's resolution commits through the gate's `resolve`. A compensation answers its decision only, and nothing of it is dispatched here.
   - This adds the operations' build to the hand-over, beside the approvals the operations need. The contract's seam lists `handOver` unchanged and its deliverable 5 builds the operations there. This is that reading.
   - **At C0,** of the operations only the cancel reaches an undriven run (here). Attest, compensation and undo have no C0 engine method (D-T94h-3, reading 4).
9. **The cases.** The run ledger names each case's stop or kill point, its probe state and its place against the kernel finding's window. Each `sdk` case was hand-run against its mutants, each mutant restored, and each mutant failed its case, except where a survivor is named below.
   - **`effects`, `waits-kill.test.ts`:** F3's case. Its mutant reads the binding from `requirementDigest`.
   - **`sdk`, `composed-answered-resume.test.ts` (decision 3's pin):** the pre-check's resolved and other-run cases, put to `precheck` directly. That is the function the held mediator calls first, since `approvals/answer` takes the listed approval's own run's mediator (`kernel/src/approvals.ts:134–138`). Their mutants: dropping the resolved check, and taking the run's own request for another run's id.
   - **`sdk`, `engine-held-answer.test.ts`** (`./loopback.js`), over a fresh engine on the same SQLite world:
     - **F6 and the restart dispatch.** A lapsed holder is killed at the second `model.call.completed` group and taken over past its lease's expiry: the takeover reads `lease_expired`, with the `crashed` stop reconstructed.
       - A permitted `CHECK` dispatches in the wrapper's order: intended, decision, marker, the exec placement's `egress.policy.loaded` and `secrets.placement.minted`, the command, the settle, the revoke.
       - The later ask's request commits through the taken-over writer, after the takeover and the revoke, and the run suspends at its wait. Then the run methods' cancel closes the driven run.
       - Mutants: the resumed admission's `broker.admit` bound to the start's writer fails, and so does the gate's writer (the decide path) bound to it. The revalidator's writer bound to it survives, because nothing in the case commits through the revalidator, so the decide path's mutant is the one the case carries.
     - **F7.** A stale binding is refused `answer_binding_mismatch`, and a `shell` approve `recovery_unsupported`, each with the head unchanged. A deny then commits after the answer's own takeover (the run's second), the call settles `denied`, and the run completes.
       - Mutants: dropping the binding check; dropping the table check (a takeover appends); the deny through the table (no completion); the exited drive's mediator as today (stale writer: `route_unavailable`); the exited drive's mediator with its route served (no lease: its append is answered `unavailable`).
     - **The parked cancel.** An `edit` approve is refused `precondition_required` with nothing appended. Then `runs/cancel` commits:
       - the takeover, checking the code as the resume's did;
       - the reason, captured in the run's erasure scope;
       - the pending call settled `abandoned` `run_ended` in the closing group, with no dispatch, no lease open and nothing minted.

       An answer to the cancelled run's approval is then refused `closed`. Mutants: dropping the precondition check; dropping the terminal check (`stale_submission`); the cancel routed through the run methods, with no takeover (refused, not `cancelled`); the close through the exited drive's writer (the cancel refused); and the terminal appended past the gate's own close (the pending call not settled in the closing group). A retention-expired run's cancel is refused `retention_expired`, appending nothing, and the mutant that skips T84's gate for the cancel fails that case.
     - **The egress pin** (decision 6), with the origin mutant.
   - **`sdk`, `composed-recovery-operations.test.ts`.** A run's approved `ASKED` dispatch is killed at its settle group (`settleOf`); its dispatch opened the placement. A fresh composition resumes it, so the command settles `unknown`, and its first model request is held. On that live drive:
     - a credential without `run.control` is refused before any operation, nothing recorded;
     - a definite attest commits `effects.effect.resolved` (`applied`, by `principal`, with its evidence) through the gate's `resolve`;
     - a compensation of a new effect is decided now (an `ask`). Once its grant is revoked it is refused `default_deny`, with nothing recorded or dispatched;
     - the run then completes.

     Mutants: the operations over a revalidator answering `permit` with no current decision; the attest left uncommitted.
10. **Moved to T94n.2b,** with each case's mutants:
    - by worker ruling 1: deliverable 1's composed dispatch of a call approved before the stop; F7's held approve dispatched after the takeover; the gate's first attempt for an answered, never-dispatched precondition effect; and the recorder's window over the binding's answers;
    - by worker ruling 2: stage B's issue on a resumed run, with the reopen fix; the egress case's retry and its watcher-only mutant; and deliverable 4, the ordinal case (D-T94j-1 item 4).

    Moved before review (ruling 2 for T94n.2, point 2): deliverable 6, D-T94c-1 with D-T89-5's takeover clause, to T94n.8. **The interim:** both rows stay OPEN until T94n.8. The composed run's gate is paired over the run's ledger reader and clock on a start and a resume alike (ADR-301 decision 10; ADR-307 decision 11), but no case reads either across a takeover. It holds because a held attempt still closes the turn on a fresh run (T89's cases), and nothing is released or answered that the record does not hold.
11. **The census and the versions.**
    - The census drives fresh starts only. F3's fold runs on every run, and the gate's `load` reads one more kind. That adds no seam, member or call, and changes no committed record. A fresh run's approved call is dispatched by the kernel's own ask path. So no cell gains a component and no registered entry is added.
    - `test/census.ts` passes unchanged, and the gate records its time against ADR-327's bounds.
    - Versions: `effects` 0.5.4 (patch, `doc-changed`), with `sdk`'s `^0.5.0` range holding. `sdk` moves as the gate sizes it, with its API report unchanged. No other package moves.

## Consequences

- An engine answer or cancel for a run nobody drives is a takeover and a write through the taken-over writer, and every refusal the pre-check makes appends nothing.
- At C0 a parked `shell` ask can be denied or cancelled, not approved (ruling 4, point 5). Until T94n.2b, neither can a parked `write` or `edit` ask.
- **For REC.2** (D-T94n.2-1):
  - the write form;
  - an answer whose resume stops after its takeover and before the answer, replied `unavailable` with the takeover recorded;
  - the parked cancel's takeover, which records `ledger.run.resumed` and counts a resume before the cancel;
  - an answered approve whose step T94n's table does not hold. It is answered `suspended` `crashed` by the kernel's catch, with nothing of the effect run, the approve left committed and the effect `pending_approval`. Each later resume ends the same way until the crash-loop guard parks the run, and the parked cancel closes it. Only the takeover is committed, `leave` releases the lease, and nothing is minted. F7's held approve of such a step is refused by the pre-check before any takeover;
  - the resume binding's count taking in an egress approval no call waits on;
  - the operations kept per run, with no C0 method for attest, compensation and undo;
  - F7's reach: only runs whose approvals this engine built (`keep`, `composed-engine.ts:541–558`), an unheld run's controls reading `route_unavailable`;
  - a cancelled run's approval, left unresolved and listed pending, as on a fresh cancel;
  - the pre-check's order, where the spec, R3 and K1 are silent.

## Alternatives considered

- **Leave the table check to the binding.** Rejected by ruling 4: an approve refused after the takeover still appends `ledger.run.resumed` and counts toward the park.
- **Read only the recorded delivery mode for the precondition check.** Not needed: the first marker is on the record, so the check mirrors the gate exactly (worker ruling 1, point 2).
- **Reopen the resumed authority over the restarted broker here.** Rejected by worker ruling 2: it is an authority and enforceability path of T94n.1's reopen, drafted and reviewed at T94n.2b.
- **Capture the cancel's reason before the takeover** (T94h's design base). Not taken: before the takeover the run holds no lease and no writer of its own.

## Revisit trigger

- T94n.2b lands: it converts decision 3's pin and decision 6's egress pin, shows the moved cases, and flips D-T94j-1 and D-T78-4.
- REC.2 rules the readings in D-T94n.2-1.
- T95 needs an operation exported, or a C0 method for attest, compensation or undo.
