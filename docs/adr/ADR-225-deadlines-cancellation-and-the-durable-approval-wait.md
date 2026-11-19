# ADR-225: Deadlines, output validation, cancellation and the durable approval wait

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65
- **Requirement ids:** REQ-KRN-119, REQ-KRN-120, REQ-KRN-122, REQ-POS-118, REQ-POS-302, REQ-POS-401 (hand-offs D-T43-8, D-T57-5's kernel half; consumers T68, T69, T78, T94, T105, T115, T121)
- **Spec:** §9.6; K1 §5.8–§5.10 (K1:817–847); `leg-amendments-r1.csv` INJ-10g and the REQ-KRN-119 binding to CELL-02a; T64a ruling 1 (D-T57-5's kernel half)

## Context

T13's envelope carries five deadlines (`modelFirstChunkMs`, `modelCallMs`, `toolCallMs`, `stepMs`, `approvalDeadlineMs`). Nothing fired them, and D-T43-8 owed their fires tests. T51 executed no tool call's stop. It left `RunHandle.cancel` refused, rejected a declared final output at C0, and drove no child. T64a's interim closed the turn `awaiting_decision` on an `ask` and stopped, with nothing durable. T64a ruling 1 gives the kernel half of D-T57-5 to this ticket: an ask closes the turn `awaiting_decision`, and the run suspends with the stage's waits, which the composition binds (T94; D-T62-4).

The kernel may import only `contracts`, `budget`, `context` and `tools`. Stage A, `ledger`'s wait builders, the revalidator, the content store and T68's output pipeline therefore reach it only through injected seams (`packages/kernel/src/control.ts`).

## Decision

1. **The timer.** Every deadline, backoff and grace waits on the injected `Timer` over the run's clock (`hostTimer` by default), through `bounded(timer, work, ms, cancel)`. Tests use a manual timer, and none sleeps on the wall clock.
2. **Model deadlines** (K1 §5.8).
   - `modelFirstChunkMs` runs from dispatch (the pull after `start`) to the first event after it. `modelCallMs` runs from dispatch to the terminal event. Either one aborts the stream through its signal. The stream gets `stopGraceMs` to end, as a client ends one on abort, and is otherwise cut.
   - The attempt ends as a `timeout`: the client's `aborted` relabelled `by: "timeout"`, or, when it ended without its terminal, a kernel-made `error{timeout}`. It is recorded through the model plane's builder, and the policy may retry it (ADR-223).
   - `stepMs` runs from the step's opening across its attempts. It ends the step with `ledger.step.closed{stop: "error"}` and no retry. The strategy then decides on `last.stop: "error"`, and the time counts toward the no-progress window.
3. **Tool deadlines.**
   - A call's deadline is its registry tool's declared `execution.timeoutMs.default` (within the tool's own `max`), or else `toolCallMs`, and never past the batch's `stepMs`.
   - At the deadline, the kernel aborts the plane's cooperative signal (`ToolPlane.execute`'s new `options.signal`). If the call settles within `stopGraceMs` (default `STOP_GRACE_MS` = 5,000 ms, `KernelDefinition.stopGraceMs`), the stop is `cooperative`. Otherwise the kernel's kill reaches every command's signal through the permit's `ExecHandle`, so the sandbox kills it, and the stop is `hard`.
   - The outcome is the typed `timeout{stop, acknowledged}`. A cooperative stop is never reported hard.
   - Each stop is recorded as `kernel.interrupt.applied{target: "tool", stop}`: the stop the kernel applied and how it took, the durable record the stop kind rides on. T69 owns the built-ins' own timeouts and `unknown` on an unacknowledged stop.
4. **Output validation** (K1 §5.9).
   - A length-truncated response executes none of its calls: T51's sticky `maxTokensHit` and typed `truncated_arguments`, kept.
   - A call whose arguments did not parse (`tool_call.parsed.malformed`) is answered `rejected/unparseable`, and is never proposed.
   - A final output the execution envelope declares (`validation.finalOutput`) is typed by the injected `OutputCheck` (T68's pipeline). Each failure reaches the model as its typed rejection and counts toward the consecutive-malformed guard. It gets at most `maxRepairAttempts` repair steps of purpose `validation`, and a truncated output gets none. Past the bound the finish is refused, and the strategy decides on the rejection.
   - A run that declares a final output with no check bound is refused `refused/unsupported_requirement` at admission.
   - The step limit's exit is T51's `budget_exhausted{steps}`, and the token, cost and wall-clock ceilings still bound the run. SR-11: REQ-POS-401's forced tools-disabled final step is superseded by REQ-KRN-120 (manifest § SR-11 records).
5. **Cancellation** (K1 §5.10; the handling table's row 35).
   - `cancel(reason, by)` captures the reason as content through the `InputPort` and aborts the run's signal.
   - At every directive boundary (before each decision, each model attempt, each call of a batch), the loop stops.
   - In flight, it aborts the stream, recorded `kernel.interrupt.applied{target: "stream"}` (cooperative when the stream ended, hard when cut). It stops each running call cooperatively and then by the kill (`target: "tool"`), and the call's outcome is `cancelled{stop}`.
   - It then cancels each child the run spawned through the permit's tracking `Spawner`, last-spawned first, and gives it the grace to end (`target: "child"`), all before the parent's own terminal, `ledger.run.cancelled{by, reason, cause: "operator"}`.
   - `cancel` is idempotent, inert after the terminal, and refused `run_not_driven` for a suspended run.
6. **The approval wait** (REQ-KRN-122, REQ-POS-118; D-T57-5's kernel half).
   - An `ask` commits, in one group, the turn's close `awaiting_decision` and the `ledger.run.suspended` draft the injected `ApprovalWaits.suspend` builds over stage A's wait (`ledger`'s `approvalWait` and `suspendedDraft`, bound by T94).
   - With the advisory `answered` wake bound, the same holder continues in place once woken, or at the request's own deadline. Only the injected `Revalidator` (T63's, over the run's `DecisionPoint`) answers: `purpose: "resume"`, `pending-approval` with the ask's approval, binding and deadline. At the deadline it returns stage A's typed default, the deny, and the run continues (REQ-KRN-119's approval clause).
   - Nothing before the wait runs again. The call is neither re-proposed nor re-decided by the plane. It is dispatched with the revalidator's own `Authorization`, or denied with its record, in a turn opened with trigger `continue`.
   - Without a wake the kernel stops with `awaiting_decision`, the run suspended on its record for T78's resume.
   - With no `ApprovalWaits` bound, or a suspension the seam refuses, the call is a typed `denied`. It names the approval's committed request, or the run's bound grants, or its creation record. A call site that cannot obtain approval denies, and never hangs or dispatches.
   - Stage A's resolution record carries the decision, the approver and the scope (T57).

## Consequences

- **Continuing after a suspension.** The in-place continuation appends after the run's own `ledger.run.suspended` without a `ledger.run.resumed`, because no takeover happened: the holder never released the run. `ledger`'s wait fold reads the wait as resolved once its effect settles. This reading is for REC.2.
- **Unbounded waits.** A model client that ignores its abort is cut after the grace. A tool plane that ignores both stops is left after a second grace, and its outcome stands as hard. The effect gate's recovery owns the doubt (T40, T94).
- **The grace is this ADR's choice.** No source names a number. It is `KernelDefinition.stopGraceMs`.
- **The bindings are the composition's** (T94, D-T65-5): the input port, the approval waits with stage A's wake and T63's revalidator, the output check (T68), and the timer.
- **The live legs are owed.** LV-10 (T105, T121), LV-02's CELL-02a (T121) and LV-04 (T115). D-T43-8 is met at fixture layer (`packages/kernel/test/control.test.ts`, "the envelope's deadlines").

## Alternatives considered

- **Leave the ask's interim, with nothing durable.** That does not meet REQ-KRN-122's "durable `awaiting_decision` state" or T64a ruling 1.
- **Always stop on an ask, and leave the resolution to T78.** Then no fixture shows an ask resolved only through the decision point. The wake is optional, so a composition can still choose that.
- **Re-decide through `RunEnv.decide`.** That re-runs the decision, not the answer: T58's `approved` path and T63's revalidator are the one path back.
- **Report every timeout as hard.** K1 §5.8 forbids reporting a cooperative stop as hard.

## Revisit trigger

Reopen when T78's resume lands for a run waiting on approval; when T94 binds the seams on a real store; if LV-10 or LV-02 observes a deadline firing anywhere but its bound, or a stop reported other than as it took; or if REC.2 rules against the in-place continuation after a suspension.
