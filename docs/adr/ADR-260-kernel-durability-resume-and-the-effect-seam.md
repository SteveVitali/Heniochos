# ADR-260: Kernel durability, resume and the effect seam

- **Status:** Accepted
- **Date:** 2026-11-25
- **Ticket:** T78
- **Requirement ids:** REQ-ARCH-101 (part), REQ-KRN-118, REQ-KRN-131 (part), REQ-POS-107, -108, -207, -208, -305, -403, -406, -706. Consumes REQ-KRN-136 (T77a's) and reads REQ-POS-405, REQ-RUN-114, -309, -312, -313, -315, -400, -401, -403, -406 and -420. Consumes SD-042, SD-056, SD-061, SD-069, SD-072, SD-073, SD-079, SD-120, SD-129 and SD-141.
- **Spec:** §9.6 (the kernel's C0 slice and its method table), §4.1 (REQ-ARCH-101), §3.4.2 (HOST-01v); K1 §3.5, §3.8, §5.7, §6.2 (K1:431–438, :998–1003, :1424, :1437); A3:747; P1:644–645; P2:922–924; P3:1011; P4:981, :983, :991; P4r1:966; the manifest's SR-11 record (POS-207 → RUN-309). Coordinator rulings 1 and 2 for T78 split the ticket: the engine's `runs/resume` and `runs/unpark` handlers (AC6), the store's SIGKILL and T24 re-confirmation (AC5, REQ-POS-206), the whole-tree Harness-plane check and the INJ-02p and INJ-02i branches go to T78a.

## Context

The kernel's `resume` refused `feature_unavailable` (T51). A crash, an eviction or a lost fence left nothing the kernel could continue from, and a failed append exited `ledger_unavailable`. The kernel decided every tool call itself and ran a permit through the tools plane, with no use of `RunEnv.effects`. A stream cut before its terminal ended `failed/internal`.

The kernel may import only `contracts`, `budget`, `context` and `tools` (package-graph row 33). T41's resumer (`effects/replay`), T42's waits (`ledger`), T63's `resumeApprovals` (`authority`) and `model`'s usage reader are on the far side of missing edges.

## Decision

1. **`KernelState` is a projection** (K1 §3.5; gap MAP-RUN G-11). `kernelState(strategy, init)` is `P-replay`, a T38 `Projection`: per run, synchronous, sources `all`, nothing dropped. It holds the strategy's state, folded by its `reduce` over every fact after `ledger.run.started`, with the loop's turn and step and whether each is open, the open step's directive, its highest named attempt and how its last attempt ended. It also holds the counters a suspension carries, the last suspension's waits, the last takeover and the terminal. The live loop folds every commit through `projectEvent`, so the state it decides on is the fold of its ledger.
   - `foldRun` and the kernel's `replay(run)` refold the whole record, model-free, appending nothing.
   - Each event must hold the next position and name the hash of the one before it (REQ-POS-406). Any other is the typed divergence `replay_diverged`, with its position. Live, it ends the run `failed/nondeterminism` (row 32).
   - A changed payload under an unchanged hash is the chain check's to catch: T41's resumer verifies the chain before its takeover (`chain_broken`).
2. **The resume seam** (named for T78a). The kernel's entry points are `Kernel.resume(run, env)`, `Kernel.unpark(run, request, env)` and `Kernel.replay(run)`. Each resume or unpark exit is one of these:
   - `ended`, `suspended`, `awaiting_decision`;
   - `resume_refused` with a `ResumeRefusal` or a typed `Refusal`;
   - `parked`;
   - `unparked` with `repeated: true`.

   A resume of a closed run is refused `resume_refused { code: "closed", terminal }` by the kernel's own model-free replay, before the resumer is called and with nothing appended. T78a's handlers wrap these, with the engine's receipts and `operationId` idempotency.

   `ResumeBinding` injects four things: T41's resumer, typed by the members the kernel calls (`ResumePort`, structurally `effects/replay`'s `Resumer`); recovery's inputs (placements, decision context, actions); a completed call's usage reader; and T63's `resumeApprovals` (D-T63-3).

   The order is fixed:
   1. the replay, which refuses a broken sequence or a closed run;
   2. T41's procedure (the fenced claim through T25's lease, the crash-loop guard, each effect by its plan, cut-off calls closed);
   3. the kernel's refusal to cross an unknown its policy cannot answer (`unresolved_effects`; REQ-RUN-315, SR-11 POS-505);
   4. approvals, where a pending one keeps the run suspended (`awaiting_decision`) and its lease is released;
   5. the refold;
   6. the unrecorded stop's record;
   7. recovery's `fail` policy, which ends the run `failed/unresolved_effects` (row 27);
   8. `ExecutionGuard.reconcile` with the completed calls' recorded usage, before any model call (REQ-KRN-136; D-T77a-1's kernel half);
   9. the loop.
3. **Driver stops** (REQ-KRN-131; K1 §6.2). The host stops one run with `KernelRunHandle.stop('evicted' | 'host_shutdown')`. That is drained like a cancellation, but never ends the run. A resumed run renews its lease at each directive boundary, and a lost lease (`onLost`, or a renewal that reports `lost`) is `superseded` or `ledger_unavailable`.
   - **A stop the ledger can take** (eviction, host shutdown) is recorded in one group: the open step closed `error`, the turn closed `suspended`, then `ledger.run.suspended { driverStop, counters, clock }`. The lease is then released.
   - **A stop nobody could record** (a lost fence, an unavailable ledger, a failed append, a crash) is kept in the kernel's memory. It is recorded as `ledger.run.suspended { driverStop, reconstructed: true }` in the first group after the next takeover, when the last record before that takeover was not a suspension or a park. The clock is `{ confirmedAt, uncertain: { from, to } }` over the interval it cannot account for, and the waits are the last suspension's. After a process loss there is no memory, and it is `crashed`. The `ledger` part's `recordStop` is the same rule for a composition without the kernel.
4. **`recording-degraded`** (REQ-POS-706; ruling 1; for REC.2 under SR-11). A failed append is the caller-facing typed stop `recording-degraded`, surfaced at once with its `AppendError`. `run.driver-stop@1` registers no such value, so the run event recorded once the store takes appends again carries the registered `ledger_unavailable` (K1:435, :1000; X1 reserved-values.csv:73). No enum value or kind is added. A failed header commit is `recording-degraded` too, and a failed read is `ledger_unavailable`.
5. **Stream recovery is `retry_step`** (REQ-KRN-118; K1 §5.7). `continue_from_partial` is C1 vocabulary (ADR-072). The guard refuses it (ADR-165; packages/budget/src/guard.ts:348), and admission now refuses it at the header (`limit_unsupported`), so no run is driven under it.
   - **Live.** A stream cut before its terminal ends its attempt as a retryable `transport` failure. The retry policy decides on it as on any attempt, recorded and charged, and nothing the cut stream carried is dispatched.
   - **At resume.** An interrupted step is re-entered at the attempt after every attempt any record names: its model records, its `budget.usage.consumed` and its `budget.reservation.released`. So a resumed run never reuses a reconciled reservation's attempt id, which the meter would refuse. The re-entry is recorded as `kernel.retry.scheduled { errorClass: 'aborted' }`.
   - **Its bound** is the crash-loop guard (REQ-RUN-406), not `maxAttempts`, and the re-entry commits no progress kind. Closing the step instead would reset the crash-loop count at every resume, and no run would ever park.
   - **A call that is not sent again.** A call that completed (its response is content the kernel does not hold at C0; REQ-POS-807 is C1) or may have run (`providerEffects: 'may_have_run'`; REQ-RUN-403) is not re-sent. Its step closes `error` with nothing proposed, the typed synthetic result, and the strategy decides. Mark the unbounded re-entry for REC.2.
6. **The effect seam** (REQ-POS-208, -108, -305, -403). A permitted call whose effect class is above `pure` runs only with `RunEnv.effects` bound. `Permit.effects` hands the gate to the plane's executor, the one path through which the intent and its class commit before dispatch (T37). Without the seam the call is refused `seam_missing` through the plane's typed refusal, and never run.
   - The checkpoint conformance case (`packages/kernel/test/resume-support.ts`, `checkpointFindings`) fails a composition that runs a side-effecting call with no intent and class before its action. That covers a composition without the seam and a plane that runs around the gate.
   - T94 binds the plane's executor to the gate over the kernel's decision, never a second decision (ADR-221's note), and runs the case over the sdk's composition.
   - In-doubt recovery by class is T39's and T40's, proven by T73's crash matrix (ADR-248). The kernel only hands recovery to the resumer and never dispatches a settled effect itself.
7. **The C0 fork binding is `forkOf { run, before }`** (REQ-POS-107; ruling 1; for REC.2). `Kernel.fork(source, before, spec, env)` mints a fresh run id whose `ledger.run.created` carries `forkOf`. REQ-RUN-420's other members (purpose, changes, world binding, seed, source head, detached effects, prefix identity) are its C1 · 2 tier, per the spec row's tier column, so none is recorded.
8. **The strategy restarts from its knobs** (for REC.2). At resume and replay, `init` takes the recorded knobs, an empty budget and no task. The budget is observed afresh at each decision, and the task is captured content the run's record holds by reference. The state is then the fold of every fact after the header. A strategy that keeps state from its task must reduce it from facts.
9. **The resumed message projection's history starts empty.** Its earlier steps are the transcript the context projection refolds from the ledger (T52's `resumeContext`), which T94 binds into the message projection (D-T66-5).

## Consequences

- No Harness-plane state survives outside the ledger. The kernel's only private memory is the unrecorded stop, which a restart loses by design, and the next holder then records `crashed`.
- A real composition's resume is blocked by a landed schema mismatch. `heniochos/code-identity@1` types `strategy.id` with the generic id pattern, which admits no `@`, `/` or `#`, and every strategy binding is a component id (`…#Name`, kernel.strategy.bound@1). So T41's takeover record cannot carry a kernel's code identity, and the store would refuse `body_invalid`. The kernel's stand-in resumer records the plan digest alone. D-T78-3 routes the fix to the coordinator.
- D-T43-9's post-record counter fold is not taken. Since ADR-257, every guard record carries the counters, and an outcome after the guard's last record has no per-outcome record at C0 to refold from. The row gets a dated note.
- The kernel is 0.5.0, breaking-sized: `KernelExit`, `KernelRunHandle` and `Kernel` gained members, and `Permit` gained `effects`. No part has a kernel edge. `contracts` and `budget` do not move.

## Alternatives considered

- **Closing an interrupted step at resume with `ledger.step.closed`.** Rejected: it is a progress fact, so a crash in the first step after every resume would never park.
- **The kernel running its own takeover over `Ledger.acquire`.** Rejected: T41's procedure owns the order (REQ-RUN-400), and two procedures would drift.
- **The kernel calling `EffectGate.run` itself.** Rejected at C0: the plane holds the `EffectProposal` and the outcome mapping, and the gate's `begin` decides again, which ADR-221's note forbids. Handing the gate to the executor keeps one decision.
- **A new `recording_degraded` value on `run.driver-stop@1`.** Rejected: it is not in the registry, and an invented value fails the reserved-strings invariant.
- **Bounding the re-entry by `maxAttempts`.** Rejected: with the default 3, a run would fail terminally before the crash-loop guard parks it at 5, which REQ-RUN-406 forbids.

## Revisit trigger

Reopen when any of these happens:
- REC.2 rules on decision 4, 5, 7 or 8;
- the code-identity mismatch (D-T78-3) is fixed;
- T94's composed run binds the real resumer, gate and plane;
- REQ-POS-807's served steps reach C0;
- a later ticket records the fork binding's C1 members.
