# ADR-316: The composed run's decide path, its approval waits and the denied call's answer

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94j
- **Requirement ids:** REQ-DX-110, as a part: the approval flows on the composed run, as `sdk` assembly code adding no mechanism. Bound, not stamped: REQ-SEC-217 (T57), REQ-KRN-122 and REQ-POS-118 (T65).
- **Spec:** K1 §5.10 (the ask and its wait), §5.8 (the timer); S3 §4.7 rule 3 and REQ-POS-806 (the re-check at dispatch); S7 §4.2 (the answer order). Amends ADR-303 decision 3 ("Not recorded") and its remember-and-recall form. Supersedes D-T94d-2's reading 8. Builds on ADR-302 decision 1, ADR-307 decisions 6 and 14, ADR-309 decision 6, ADR-310 decisions 11 and 13, and ADR-311 decision 10.

## Context

Until this ticket, a composed run's approval plane failed closed. No approval waits were bound, so the kernel denied every ask (`kernel.ts`, `awaited`), and an ask recorded nothing because the point's `requirements` was unbound (`point.ts:73`). A call the kernel denied before any effect had no record (ADR-303 decision 3; D-T94d-2, reading 8). So the next request carried it unanswered, which `checkAnthropicRequest` admits but a provider may refuse (ADR-310, point 3).

T94j's contract (deliverables 5 and 11) binds the decide-time ask's record, the denied call's answer, the waits and the timer. Its scope came by the rulings its contract cites, and by the coordinator's worker rulings 1 to 5 for T94j under `docs/planning/work/_coordinator/`:
- `2026-12-01-T94j-worker-ruling-1.txt` (SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`): the approval-flows half stays here, and the broker's gates and strong verification move to T94j.1; F1 and F2 accepted.
- `2026-12-01-T94j-worker-ruling-2.txt` (SHA256 `1eb736d8d27585d5a0dfbb54efdf77b5ecdaa81baa65595a0ffdf31c97bbab39`): deliverable 11's broker half and the third-refusal cases move to T94j.1.
- `2026-12-01-T94j-worker-ruling-3.txt` (SHA256 `6b7a845856b0e0895927150678067c43cbaee271bf3ef973039dc45483dfe8c8`): F4 accepted, F5 by form (a) (ADR-317), F3 a stop.
- `2026-12-01-T94j-worker-ruling-4.txt` (SHA256 `2069d77a0239118cdec61af7b419fc6f6efd1842adb209aa8467c291d90e8824`): F6's case moves to T94n.
- `2026-12-01-T94j-worker-ruling-5.txt` (SHA256 `20efbdfb319e2cdf6374ef5152f691a6b2cc466288510cb133cb157c51da8149`): F3, F7 and deliverable 8's ordinal case move to T94n on D-T94j-1.

## Decision

1. **The decide path begins the call's effect (F1, amending ADR-303 decision 3).**
   - The kernel's `env.decide` is `decidePath` (`sdk/src/defaults/composed-run.ts`). For a call the tools plane proposed, it calls the plane's new `begin` (`run-tools.ts`), which begins the call's effect on the run's gate with the decision context.
   - The gate decides it once, through the run's point, and commits its intent with that decision:
     - a permit: the decision;
     - an ask: the decision and the approval request with its captured requirements;
     - a deny: the decision and the `denied` settle (`effects/src/gate.ts:470–495`).
   - The kernel is answered with that decision. A begin that records nothing denies the call (`decision_unrecorded`, naming the run's `authority.grants.bound`), so it never runs.
   - **The proposal carries the gate's ordinal.** The plane numbers proposals with its own counter, and the gate's counter runs ahead of it once the materialisation or a validator command has begun an effect. So after the begin, the proposal's `effect` is the gate's.
     - The approval request, the kernel's revalidation request, stages B and C and `resumeApprovals` then key on one number (ADR-309 decision 6). The revalidator compares the request's effect with the presented one (`revalidate.ts:146–148`).
     - The case: a workspace setup's effect moves an asked call to gate ordinal 3, while the plane's count is 2, and its request, its B issuance and its C decision all name 3 (`sdk/test/composed-stages.test.ts`). The plane's-own-counter mutant (M7) fails it.
   - **`runDecisions` no longer remembers.** Each call is decided once at its begin, so T94d's remember-and-recall pair is removed (`run-decide.ts`). A re-decision, such as the revalidator's, stage A's or stage B's, is never recalled as a call's decision.
   - `execute`'s adapter continues the begun effect, with no second begin.
2. **The ask's record.** The wrapping `decide` (`runDecisions`) captures an asked effect's requirements as content through the run's writer, after the point answers `ask` and before the gate builds its drafts. The point reads them synchronously (`point.ts:547`). So the approval request commits in the decision's group, with the intent. Without the capture, the ask records no request and the gate refuses its group (mutant M1).
3. **The denied call's answer (F2; D-T94g.1-1's denied call).** Every decision the kernel answers a call with is on the record:
   - **A deny at `env.decide`** settles `denied` in its begin group. `context`'s fold answers the call with it (ADR-310 decision 11), paired by order (decision 13), before the batch's next call.
   - **A deny after the effect began** is answered through the gate's T42 `answer` (`gate.ts:1307–1390`), which settles `denied`. This covers the revalidator's deny of an asked call, `awaited`'s deny when `suspend` refuses, and an ask `resumeApprovals` denies (`run-waits.ts`, `answer`).
   - **Past the request's deadline,** the gate settles `abandoned`/`approval_expired`, so the model sees that for an expired ask (REC.2).
   - **The cases** (`sdk/test/composed-approvals.test.ts`):
     - a denied call and a permitted one in one turn, each `tool_result` paired with its own `tool_use`;
     - the revalidator's deny of an answered denial;
     - the no-route deny (decision 4);
     - the expiry.
   - **The drop-answer mutant (M3)** fails the pairing: `toolu_1` received the next call's result, and the request was still sent past the client's `checkAnthropicRequest`.
4. **The approval waits** (`KernelDeps.approvals`, bound in `buildRun` for a start and a resume alike; `run-waits.ts`).
   - **`suspend`** is `ledger`'s `approvalWait` over the ask's committed approval request, in a `suspendedDraft` with the run's counters folded by `kernel`'s `foldRun`.
   - **With no approval route serving the run,** `suspend` refuses `route_unavailable`. First, the run's own revalidator settles the approval's typed system denial: REQ-SEC-221 keeps an ask only attended and with a channel. Then the gate answers the call. So an ask nothing can answer is denied at once rather than held (REC.2).
   - **The channel** is `BuildOptions.channel`: the engine binds whether it holds the run (`composed-engine.ts`); a plain `startComposedRun` has none.
   - **`answered`** is advisory. It settles once the approval has a committed resolution, read from the run's record on each of the store's commit notifications for the run's stream. Its credential is none: it reads the record, never a submission.
   - **`revalidator`** is `runApprovals`' (ADR-307 decision 6), wrapped. On a pending approval's deny, the gate answers the call; on its permit, stage B issues first (ADR-317).
   - **The no-waits mutant (M2)** denies the ask with no suspension.
5. **The timer and the clock.** `ComposedRunDeps.timer` is the kernel's timer, the host's by default (`kernel.ts:744`). It is injected with `deps.clock`, which the kernel, the gate and `runApprovals`' mediator and revalidator read (`run-approvals.ts`, `clock`).
   - With both past the deadline, the call is denied `approval_expired`. With only the timer past, the run ends `approval_unresolved` (`kernel.ts:2026`).
   - `runContext`'s instant stays the host's (ADR-307 decision 6). So a test's injected clock reads the host's time plus an offset. A clock far from the host's would make the wait's timeout overflow the host timer (REC.2).
6. **The approved call's latest authorization (F4, worker ruling 3, point 2).**
   - **The problem.** The point mints a new authorization for an effect at each of its re-decisions: the gate's dispatch re-check (`point.ts:470–505`), and stage B's and stage C's `approved`. The authorization the kernel's permit handle stamps is therefore superseded before the command. The gate's re-check refused it `authorization_mismatch`, and the sandbox guard refused it `mismatched`.
   - **The rule.** An approved call's re-check and its command present the authorization the point last minted for the same effect, arguments and requirements (`latestAuthorization`, `run-decide.ts`; the composed run's `redecided`). This is T94d's validator precedent.
   - **Unchanged:** any other authorization is presented as stamped, and the guard's checks are unchanged.
   - **The cases:** the approved command passes (`composed-approvals.test.ts`), and `latestAuthorization` substitutes nothing when the arguments, requirements or effect differ (`run-decide.test.ts`). The kernel-stamped mutant (M5) is refused `authorization_mismatch`.
7. **The gates at a resumed run's restart (deliverable 11, approval side).** The waits, the decide path, the ask's capture and the continuation are built in `buildRun`, over `runApprovals` on the writer the resume's hand-over binds and the reopened authority. So a resumed run carries them as a fresh one does.
   - Deliverable 8's resume cases show it: the resumed mediator lists the pending approval, and `resumeApprovals` invalidates and answers it after the takeover (ADR-317 decision 6).
   - The broker half of deliverable 11 is T94j.1's (worker ruling 2). The ask-after-a-takeover case is T94n's (F6, decision 9).
8. **The verifier's guard: the authority-side form is ruled out** (D-T94i-1, reading 7; the coordinator's ruling 4 for T94j, point 4; recorded here once). `verifierGuard` (ADR-315) stays, unchanged.
   - **The premise does not hold.** T94j.1's `mint` is the broker's `PlacementCredentials` (`egress/src/client.ts:675–738`), while an `Authorization` is minted by the decision point (`point.ts`; `decide.ts:404–413`).
   - **A per-command form needs a `contracts` major.** The guard's `use(ref, call)` sees the call's run, effect and args only (`AuthorizationCall`, `contracts/src/authority/seams.ts:84–100`). So "each declared command consumed once" needs the command on the call, which changes `AuthorizationGuard`'s printed signature (`signature-changed`, a `contracts` major, the operator's).
   - **A plain use count is wider than ADR-315.** It would relax single-use for every multi-command `exec` requirement in every run.
   - **For REC.2:** whether one single-use authorization covers a declared command sequence (S3's single-use rule against E3:463 rule 1).
9. **What moved to T94n, on D-T94j-1** (worker rulings 4 and 5):
   - **F6:** deliverable 11's ask after a takeover, with its fresh-writer mutant. A run stopped before its first placement has no recorded probe, so ADR-288's rule refuses the resumed run's first command-path call `enforcement_unavailable`, and the re-attach that would supply it is D-T94f-2's.
   - **F3:** an answer committed before the stop, dispatched after re-validation. Its smallest `effects` fix is in Consequences.

## Consequences

- From this ticket on, an ask on a composed run suspends it `awaiting_decision` when an approval route serves it, and is denied at once when none does.
- **Every denied call is answered on the record** before the next request, paired by order. T94g.1's composed cell now shows the denied call's answer (`composed-cells.test.ts`, moved under AC12).
- **The `sdk` surface:** `ComposedRunDeps.timer` and the plane's `begin` and `proposed` are new members of exported interfaces, so `sdk` sizes `signature-changed`. It moves to 0.9.0, a pre-1.0 major, as START approved. No new export.
- **F3, the effects fold's binding (for T94n, D-T94j-1).** The fold takes the approval request's `requirementDigest` as the approval's binding (`effects/src/fold.ts:101–102`), but authority's revalidator compares T57's approval binding (`revalidate.ts:150–153`). So the gate's `answer` always denies an asked effect `binding_changed`, with no resolution recorded.
  - F2's denies are unaffected: any deny settles `denied`.
  - The smallest fix is a patch beside `fold.ts:96–102` with no API change: fold the binding from the decision record's `approval.binding`, committed in the request's group.
- **Readings for REC.2:**
  - an expired ask answers `abandoned`/`approval_expired`, not `denied`;
  - with no channel, an ask is denied at once;
  - `answered` reads commit notifications, not the mediator's `watch`;
  - an injected clock must track the host's for the wait's timeout;
  - F4's substitution;
  - the authority-side verifier guard (decision 8).

## Alternatives considered

- **Remember the kernel's decision and begin at execute (T94d's form).** Rejected: an ask's binding would name the plane's ordinal, which the revalidator then refuses, and a deny would never be recorded.
- **Begin at `propose`.** Rejected: the kernel hands the decision's facts, an exec call's command among them, only after `propose` and before `decide`.
- **Settle a later deny with an `abandoned` settle.** Rejected while the gate's `answer` records `denied`, which the model reads as the denial (worker ruling 3, point 4).
- **Hold an ask no route serves until its deadline.** Rejected: nothing can answer it, and the kernel's own rule denies a call site that cannot obtain approval.
- **Re-stamp nothing and let the guard refuse.** Rejected: no approved call could run.

## Revisit trigger

- T94n lands F3's `effects` fix or F6's re-attach.
- A kernel member lets the permit carry the latest authorization.
- REC.2 rules on the readings above.
