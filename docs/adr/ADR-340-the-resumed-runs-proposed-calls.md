# ADR-340: The resumed run's proposed calls

- **Status:** Accepted
- **Date:** 2026-12-04
- **Ticket:** T94n.2a
- **Requirement ids:** REQ-DX-110, as a part: `sdk`'s binding of a resumed run's restored calls, as assembly code adding no mechanism. REQ-KRN-415 is bound: each proposed call gets exactly one recorded outcome, a `kernel` mechanism (T68's requirement). T94 and the other inserts stamp their own parts of REQ-DX-110, and T94o closes the id.
- **Spec:** amends ADR-260 decision 2 by one member of `ResumeBinding`. Builds on ADR-309, ADR-330 decision 4, ADR-335 and ADR-337 to ADR-339, and rewrites none of them.

## Context

A resume refolds the run's record into `KernelState`, but the drive variables a step's close sets, `last` and `proposed`, live only in the process that ran the step. Before this ticket, a run stopped after a close that proposed calls and before every call had an outcome was resumed with `last` and `proposed` empty. `tool-loop` then stepped again, and the next request carried the assistant's calls with no results, which a provider refuses (REQ-KRN-415). ADR-337 decision 8 and ADR-339 decision 9 kept their cases out of this window, the kernel finding's window.

These rulings shaped the contract and the run. Each is in `docs/planning/work/_coordinator/`:

- **Ruling 1 for T94n.2:** `2026-12-03-T94n.2-ruling-1.txt`, SHA256 `0f08967b08d9a97114dbc4bacd106d6e58a6e476a5fa0ff9b295bfb566dc4e6c`. Point 3 inserts this ticket and approves `kernel`'s pre-1.0 major.
- **Ruling 1 for T94n.2a:** `2026-12-03-T94n.2a-ruling-1.txt`, SHA256 `7ab6c0d843dbef7ca224de1775dc6fdcd5705e74dd50198847b377f159ef5e40`. Point 1 rules the outcome form (decision 3), and point 3 approves `sdk`'s version as the gate sizes it.
- **Ruling 2 for T94n.2a:** `2026-12-03-T94n.2a-ruling-2.txt`, SHA256 `cecc2269dab10ce18a84b6381c15128d37a0f5dc85fc748dcf5042d1193c30dd`. Point 1 makes the member's shape final and applies the form per call; it rejects answering by position. Point 2 opens D-T94n.2a-1.
- **Ruling 3 for T94n.2a:** `2026-12-03-T94n.2a-ruling-3.txt`, SHA256 `d110bca7e38412e9c861b10b05b45510ca06d6df517f46c3701e413258155a44`. Point 2 holds the batch's refusal past an approved ask (decision 5).
- **Ruling 4 for T94n.2a:** `2026-12-04-T94n.2a-ruling-4.txt`, SHA256 `317102048931a1c8111c6c59cd53140d6a84b6c374302367a50d06c825c7c495`. The probe (point 2), the kill and hold points (point 3), T94n.2b's items (point 4) and the binding beside T94n.2 (point 5).
- **Ruling 5 for T94n.2a:** `2026-12-04-T94n.2a-ruling-5.txt`, SHA256 `3f9bb8ed5e2df848bfad20d77d9415f5f3b6fdb1333888c5ff60c7b488c2d005`. Point 2 adds the direct case of the `sdk` helper's fail-closed paths (decision 9).

## Decision

1. **The member** (`kernel/src/resume.ts:87–98`). `ResumeBinding` gains one optional member, `proposed(completed)`. It takes the closed step's own `model.call.completed` envelope and answers one of two things:
   - nothing, so nothing is restored;
   - `{ calls, answered? }`. The calls are the completed call's stored tool calls, in order, each as the stream gave it (`type`, `call`, `name`, `argumentsJson`, `parsed`), and `answered` holds the ids the record already answers.

   The answer's type is written inline, so no new export is added. Its shape is final here: T94n.7 fills `answered` in `sdk` without moving `kernel` again. This amends ADR-260 decision 2's list of what the binding injects (the resumer, recovery's inputs, `usage`, `approvals`, `probes`) by this one member.
2. **The restore** (`restoredCalls`, `resume.ts:178`, beside `recordedCalls`; called from `reenter`, `kernel.ts:2479–2493`). The helper is exported from its module for `kernel.ts` only and is not in `index.ts`. `KernelState` is unchanged.
   - **When.** Only where no step is open, the folded last close proposed calls, it was not truncated, and the handling table hands its stop to the strategy (`next: "decide"`: `end_turn`, `stop_sequence`, `tool_use`; never `error`, `max_tokens`'s truncation or an overflow), with the member bound.
   - **What it reads.** One pass over the run's own stream through `deps.ledger.reader`: every `ledger.step.closed`, every `model.call.completed` and the two answer kinds. The completion handed to the member is the one naming the step's call, `ks.call` (ADR-309 decision 6), at its last attempt. A summariser's or a judge's completion is never handed, and nothing given with the resume is read. The last close gives the step's `turn`.
   - **The checks.** Each failure suspends the run `ledger_unavailable` before any dispatch (the usage read's form, `kernel.ts:2466–2475`):
     - a throw, or no completion for the step before its close;
     - a count other than the close's `proposed` and the completion's `toolCalls`;
     - a call that is not a `tool_call`, has an empty id, or repeats an id;
     - an answered id that names no call, or repeats;
     - an answered set that is empty while an `effects.effect.intended` or `tools.call.rejected` follows the close, or non-empty while none does. Those two kinds are the first durable record of any call that runs: the gate's decide group commits the intent first, and the plane records a rejection.
   - **What it restores.** If every call is answered, nothing. Otherwise `last` from the close, `proposed` whole at its own ordinals, and the answered ordinals, a drive variable that `dispatch` clears where it clears `proposed` (`kernel.ts:2196`), as a new close does (:1747).
3. **The outcome form, per call** (ruling 1 for T94n.2a, point 1; ruling 2, point 1).
   - **An answered call is never dispatched by the restore.** Its outcome is the record's. Where a `dispatch` names an answered ordinal, `dispatch` leaves it out (`kernel.ts:2165–2169`): it is not proposed, decided or run, and it takes no outcome in the batch. The ceiling and the admission count only the calls that run. An answered call with an intent and no settle is recovery's, which runs before the loop (ADR-335 decision 2).
   - **A kept turn** (decision 4): the strategy decides on the restored observation, `last` restored and `outcomes` empty. A `dispatch` sends the unanswered calls through `effect` as a first dispatch, with intake, the decision point, an ask's landed wait, and a permit's `execute` at attempt 1.
   - **A closed turn:** at the resumed drive's first boundary, before `cutClose` and `boundary()` (`kernel.ts:2596–2598`), `restoredClose` (:2553) dispatches the unanswered calls as one batch, by ADR-330 decision 4's rule. Each call is proposed and decided. A permitted call is refused through the plane's `refused` with code `cancelled`, and its outcome is the kernel's own `{ kind: "cancelled", stop: "cooperative" }` (`effect`, :1969). A denied call keeps its denial, and an ask takes its landed wait. The strategy then decides on those outcomes.
   - **Its evidence.** Each restored call gets exactly one recorded outcome: the record's, a first dispatch's, or the batch's `cancelled`, denial or answered ask (REQ-KRN-415). An unanswered call has no intent on the record (decision 2's check), so it was never dispatched and the gate holds no effect for it; its first dispatch begins a new effect at attempt 1, and the gate's rule that only `recover` dispatches an earlier writer's effect is not reached. T94n's re-execution table covers effects with an intent; these calls are one step earlier, proposed and not yet decided. The batch's `cancelled` is REQ-POS-207's `not-started` typed result, read as REQ-RUN-309's `abandoned` (SR-11). No tool-error guard counts it.
4. **The turn test** (`resume.ts:240`). The step's turn is kept only while the record holds that very turn open: `ks.openTurn`, and the closed step's `ledger.step.closed` names `ks.turn`. Every other case is a closed turn: a recorded host stop (the turn closed `suspended`), an ask's wait (`awaiting_decision`), a strategy's own close after the step's, or a later turn the record holds open. That later turn was opened by an earlier resume that stopped before its batch answered the calls, or by an in-place approval's answer.
5. **The divergence from ADR-330 decision 4's live rule** (ruling 3 for T94n.2a, point 2). The batch's refusal is its own flag, `refusing`, held from its first call to its last (`restoredClose`'s `try`/`finally`), never the turn's stop. So once an in-place answer opens a turn (`awaited`), the approved call runs there through `awaited`'s own `execute`, and each restored call after it is still answered `cancelled`. Live, the calls after an ask run in the turn its answer opens. An approval answers one call, not the batch behind it, and the refusal honours the operator's stop. Marked for REC.2.
6. **The composed binding** (`sdk`). `proposedCalls` (`run-takeover.ts:140`, beside `completedUsage`) is bound as `proposed` on the line after `usage` (`composed-run.ts:1886`), in the binding the resume returns.
   - It reads the run's stream after the completion through the run's ledger reader. If any intent or rejection follows, it answers nothing.
   - Otherwise it reads `completed.payload.response` through the same reader. It checks the form `heniochos/model/response@1` with role `assistant`, and answers the `tool_call` parts in order, each with `parsed` rebuilt by `model`'s `parseToolArguments`, and an empty answered set.
   - A response the store cannot read, another form, or a `tool_call` part without a string `call`, `name` and `argumentsJson` throws, so the kernel suspends the run.
   - It reads nothing from the resume's request or options, and it calls and changes nothing T94n.2 added (ruling 4, point 5). The kernel reads it in `reenter`, after `approvals` has run, so the binding's answers are on the record first.
7. **The interim, and D-T94n.2a-1** (ruling 2 for T94n.2a, point 2). At this ticket no record names a tool call's id in a form the binding can read by itself: the intent carries only the effect slot, `tools.call.rejected` names it only in its stored content, and the plane's call-to-effect maps are in memory. So the binding answers nothing once any answer follows the close. A stop inside a batch, or during an ask's wait, leaves the calls the batch never reached unanswered on the composed build, as before. The receiver is T94n.7: the intent's revision 2 carries the call id in its body, and the binding fills the answered set. D-T94n.2a-1 stays OPEN for it. The `kernel` side is complete here, and its cases (c) and (d) drive a binding handed the answered set directly.
8. **The kernel cases** (`kernel/test/resume-proposed.test.ts`, with `resume-support.ts`'s `toolRecorder`, `intentGate`, `holding` and `never`). Each resume is a second kernel over the same test ledger through the stand-in resumer, with scripted models. The stand-in strategies require `tools: "none"`, so no probe applies (ruling 4, point 2).
   - The kernel's test ledger refuses an `effects` kind from `KERNEL_PRODUCERS`. So the stand-in gate commits each intent through the fake store's own sink and the test log, before it dispatches. That is the worker's chosen way to commit an intent in a kernel case.
   - The cases:
     - (a) a custom strategy's dispatch of a restored call, with its unbound variant;
     - (b) a recorded host stop before the dispatch, with its second resume;
     - (c) and (d), a stop inside a batch under a kept and a closed turn;
     - (e) every call answered, and a member that answers nothing;
     - (f) ten answers the record does not hold;
     - (g) a restored call that asks, under a kept and a closed turn.
   - (a), (b), (c), (d), (f) and (g) are red at the base and pass; (e) and (a)'s unbound variant pass at both. Nineteen hand-run source mutants each fail their cases. The run ledger lists them.
9. **The composed cases** (`sdk/test/composed-restored-calls.test.ts`, under `./no-network.js`, in `live-safety.test.ts`'s `TESTS`). Each resumes by a fresh composition over the same SQLite store, over `backend({ brokerHop: true })` and T94n.1's support, unchanged.
   - **The crash** (a kept turn). Step 1 dispatches a granted CHECK, so its probe is recorded. Step 2's one CHECK call closes, and the holder is killed before the second group holding an intent, its lease left to lapse. The resume dispatches the call once: intent, decision, marker, load, mint, settle, revoke on the restarted broker. Its intent's arguments are the stored call's, and the first request carries its result on `toolu_2`.
   - **The recorded host stop** (a closed turn). Step 1's granted CHECK records the probe, as in the crash. Step 2's close is held through `writersWith`, the run is stopped `host_shutdown`, and then the close is appended. The batch commits the call's intent and decision and settles it `abandoned`, never dispatched, with nothing minted. The first request carries the call followed by its typed `cancelled` answer.
   - **The interim.** One step's two calls, the holder killed at call 2's intent after call 1's settle, so call 1's dispatch recorded the probe. Nothing is restored, and the run is driven to completion.
   - **Ruling 5's direct case** of the helper. An unreadable response, another form and a malformed call part each throw. A well-formed response answers its calls with an empty set, and an answer after the completion answers nothing.
   - The crash and host-stop cases are red at the base and with the binding's member removed. The interim fails with the helper's lineage read removed, and the direct case fails when the helper answers nothing instead of throwing.
   - No case needs T94n.2b's items: every call is a granted `shell` CHECK decided by the kernel's own path, no case issues egress, and the binding answers no approval (ruling 4, point 4).
10. **The kernel finding's window is closed for the restore.** ADR-337 decision 8 and ADR-339 decision 9 kept their cases out of the window between a close that proposes calls and their dispatch. A run stopped there now has its calls restored, or answered by the batch. Mid-batch on the composed build stays D-T94n.2a-1's.
11. **The census and the versions.**
    - The member is read only in `reenter`, which only a resume reaches. The batch and the answered-ordinal rule act only on restored calls. No census cell drives a resume, `ResumeBinding` is none of the five `RunEnv` seams the census binds (ADR-323 decision 4), and the helper is internal. So `test/census.ts` is re-run once and passes unchanged; its time is in the run ledger's gate table against ADR-327's bounds. T94n.2's census statement (ADR-339 decision 11) stands.
    - `kernel` moves 0.12.0 → 0.13.0, a `signature-changed` major on `ResumeBinding` only (`pnpm api`, `pnpm semver`), as ruling 1 for T94n.2, point 3, approves.
    - `sdk`'s peer range on `kernel` moves `^0.12.0` → `^0.13.0`. `sdk`'s API report does not move, and `pnpm semver` sizes no change, so `sdk` stays 0.14.0. `pnpm-lock.yaml` does not change: the lockfile holds only the `workspace:*` dev edge.
    - No other package moves.

## Consequences

- A resumed run stopped between a close and its dispatch answers every proposed call before its next model request, so the request a provider receives holds a result for each call. That holds in the kernel for every stop, and on the composed build for a stop before the batch's first answer.
- A restored call goes through the same gate, decision and credential path as a first dispatch. No call with a recorded intent is dispatched again by the restore, and no permitted call runs in a turn the record closed.
- A binding that answers wrongly suspends the run rather than restoring from a record it cannot read.
- **For REC.2,** where the spec, K1 and K3 are silent (D-T94n.2a-2):
  - the answered set and the every-call-answered rule;
  - the batch's `cancelled` for a closed turn's unanswered calls, read as REQ-POS-207's `not-started`, and an ask in that batch taking its landed wait;
  - a stop during an ask's wait read as a closed turn, so the calls after the ask are answered `cancelled`, where live they run in the turn the answer opens;
  - the suspension on an answer the record does not hold;
  - the kernel's landed lenience toward a custom strategy that leaves proposed calls undispatched (live, and under a restored kept turn), and the batch's answer to them once the turn is closed;
  - the transcript's positional answer, exact only for a batch dispatched in proposal order;
  - the calls after an approved ask in a restored closed turn's batch answered `cancelled` (decision 5);
  - a later turn the record holds open read as closed;
  - a truncated close's calls left unanswered by a stop before the plane's rejections;
  - a turn cut by an interrupt the record does not show (a `finish` in the drain, ADR-330 decision 2) read as kept;
  - the refusal's reason text, "the run was stopped before this call was dispatched, and its turn is closed".
- The member's shape is final. T94n.7 changes only `contracts` (the intent's revision 2) and `sdk` (the answered set).

## Alternatives considered

- **A first dispatch everywhere.** After a recorded host stop, `tool-loop` would dispatch nothing, since its `fresh` is set by the resumed turn's `ledger.turn.opened`. A strategy without a turn rule would run a permitted call in a turn the operator's stop closed.
- **The batch everywhere.** A crash with no stop recorded would answer `cancelled` calls the run could still have made, against the kept turn's continuity.
- **The kernel running the restored calls itself,** around `effect`. That bypasses intake, the decision point and the gate's intent: case (a)'s executor-bypass mutant fails `checkpointFindings`.
- **The strategy's first directive deciding.** That leaves the closed turn's calls to a strategy that may step first, which is the finding itself.
- **Answering by position.** It is exact only for `tool-loop`. A custom strategy that dispatches a subset, or reorders, would dispatch an answered call a second time (ruling 2 for T94n.2a, point 1).
- **The refusal read from the turn's stop,** ADR-330's live rule. The approved ask's answer opens a turn with a fresh stop, so the calls after it would run: case (g)'s closed-turn mutant.

## Revisit trigger

- T94n.7's intent revision 2, when `sdk`'s binding fills the answered set and D-T94n.2a-1's composed mid-batch case runs.
- Any strategy that needs the restored calls answered otherwise.
- REC.2's ruling on any reading above.
- A record kind that answers a call and is neither an intent nor a rejection.
