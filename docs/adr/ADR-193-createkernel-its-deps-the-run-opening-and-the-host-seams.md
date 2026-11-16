# ADR-193: `createKernel`, its injected parts, opening the run through the `Ledger` seam, and the C0 host seams

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T51
- **Requirement ids:** REQ-ARCH-104, REQ-KRN-100, REQ-KRN-101, REQ-KRN-123, REQ-POS-220, REQ-POS-300, REQ-DX-147; D-T44-8
- **Spec:** §2.4 invariants 2, 3 and 5; §9.6; K1 §3.3–§3.4; U1:1396; ADR-066, ADR-103, ADR-112, ADR-123, ADR-167

## Context

`kernel`'s graph row (package-graph.csv row 33) is a composition over `contracts`, `budget`, `context` and `tools`, and `context` and `tools` are not built. The kernel may import `contracts` and `budget` only: the ledger, the model client, the effect gate, authority and the sandbox reach it through seams. T12's `RunEnv` holds the sink, the decision point and the budget (required) and the model, exec handle, spawner and effect gate (optional). It holds no reader and no way to open a run. A native run's stream starts with the header group the kernel states, so no sink for it exists before `start`. ADR-112's consequence says the kernel calls `createRun` with its plan binding and strategy body. ADR-167 and D-T44-8 say the loop commits `model.call.requested` from `start` before the next pull.

## Decision

- **The factory** (`createKernel(config, deps)`; spec §2.4 invariant 5). `config` is the `KernelDefinition` data: the `PlanBinding` (instead of a definition hash; REQ-DX-147), the `StrategyBinding`, the resolved `ExecutionEnvelopePolicy`, the model reference and the output bound. `deps` are the injected parts. Five are required, and a missing one is refused at construction (`RefusedError`, `seam_missing`, its path naming the part): `ledger`, `strategy`, `guard`, `project` (the message projection) and `calls` (the model plane's record builders). Four are optional: `judge`, `tools`, `bound` (the request's admission bound) and `credentials`, plus `seams` and the ambient clock, ids and random. Nothing is linked by default: no provider, sandbox or store.
- **Opening the run** (coordinator ruling 3). `deps.ledger` is the `contracts/run` `Ledger` seam's `createRun` and `reader`. `start` mints the run id from the ambient ids, so `RunHandle.run` is known at once, and commits the kernel's `RunHeader` through `createRun` with `KERNEL_PRODUCERS`, handing the spec's task over as captured content (T33's `RunContent`). Every later group of the run goes through the `RunWriter` that `createRun` returns. The kernel folds what it committed back into the strategy through `reader`, and `RunHandle.events` reads the committed events through it.
- **`RunEnv.sink` in a native run (recorded for REC.2).** A native run's stream begins with the header the kernel states, so no sink bound to that stream can exist before `start`. The kernel does not append through `RunEnv.sink` at `start`. It still requires the sink, as T12's participant contract does, and it refuses a run without one. The sink is the participant's borrowed append capability for an existing run: hosted participants append through it, and the kernel's resume (T78) appends through the writer that `Ledger.acquire` returns. T77's engine, which builds `RunEnv`, settles whether a native start passes a sink at all.
- **Required run seams** (`REQUIRED_SEAMS`). These are `sink`, `decide`, `budget` and `model`. A run missing one is refused before anything runs: the header commits ending in `ledger.run.refused` (`refused/unsupported_requirement`, by `kernel`, cause `policy`). The kernel's exit carries the typed refusal `seam_missing`, whose path names the seam. The terminal outcome itself has no member to name it.
- **The limits.** `deps.guard(run, { sink, meter })` builds the run's `ExecutionGuard` over the run's writer and `RunEnv.budget`. The loop asks it to admit each turn and each step, to bound each model call before the stream is pulled, and to charge each response. `deps.bound(request)` supplies the call's token estimate and tariff. T64 binds the conservative all-in-flight estimate. Without it, an enforced token or cost ceiling refuses the call: a typed stop, never an unbounded call.
- **The model call.** `env.model.stream(request, { capture, credentials })`. On `start`, `deps.calls.requested(request, start, credentialMode)` builds `model.call.requested`, and the loop commits it before pulling again: the pull that `model`'s dispatch gate waits on. The terminal event's record is built by `deps.calls.ended`. The kernel never builds a `model.*` body (ADR-103; `model`'s payload builders, bound by the composition). The charge and enforcement records in `identify` are T64's, and the content port and the composed check are T94's (D-T44-8).
- **The C0 host seams** (REQ-KRN-123, REQ-POS-300). Each is named by its `contracts/compose` slot key (`HOST_SEAMS`), has a default (`defaultSeams`), and is called inside a guard that turns a throw, a rejection or a malformed return into `kernel.seam.faulted` and `failed/seam_fault` with the seam id:
  - `prepareRequest(request, at)` returns `use` or `{ replace }`. A replacement must keep the call, the attempt and the purpose.
  - `finishTurn(at)`, asked when the strategy yields a turn, returns `end` (the default; the run completes, as a run not kept open does) or `continue` (the turn closes `idle` or `awaiting_input`, and the next turn opens with trigger `continue`, bounded by the guard's turn admission). This is pi's `finishTurn`, which replaced `shouldStopAfterTurn` (P3 F2).
  - `decideRetry(failure, attempt)` returns `retry` with a delay, or `give_up`. The default is the envelope's `RetryPolicy` (`policyRetry`). A retry is recorded as `kernel.retry.scheduled` and a give-up as `kernel.retry.abandoned`.
  - `afterOutcome(outcome)` fires for every proposed call's outcome, executed or never executed (a truncated call's `rejected/truncated_arguments` included), and returns nothing.
- **What the core leaves out.** `RunHandle.send` and `cancel` refuse `feature_unavailable` (steering, follow-up and cancellation are T65's), and `resume` refuses likewise (T78). A dispatch or invoke executes only through a bound `ToolDispatch`, which receives the run's decision point, exec handle and effect gate.
- **No part imports the kernel; no census yet.** The graph's `r3.part-depends-on-composition` rule refuses any edge to it. T26's composition-census gate (ADR-123) failed a composition without `test/census.ts`, but the kernel's census is T90's (HAR-21). An unpublished (`private`) composition may now land before its census. It is listed, never run or passed, and with no census to run the gate is not-run `census-not-landed`, classed blocked. A published composition without one still fails `census-missing`.

## Consequences

- The kernel's tests drive every seam with stand-ins of its `contracts` type: a `Ledger` over testkit's fake ledger that refuses what a real store refuses here (an unstated kind, an owner the writer lacks, a body over its cap or failing its committed schema), a scripted `ModelClient` that dispatches on the pull after `start`, a call recorder, a strategy, and budget's real `ExecutionGuard` over its memory journal. The stand-ins first meet the real ledger, `model` and the composition on T94's composed run.
- `krn-224.composition-census` reads not-run until T90 lands the kernel's census (D-T51-3).

## Alternatives considered

- **Appending the header through `RunEnv.sink`.** The kernel would rebuild `ledger`'s header bodies (`specVersion`, the writer fence) across a missing edge, and a sink cannot be bound to a stream before its run exists.
- **The three-argument `createKernel(def, parts, seams)` of K1's sketch.** The factory convention puts every function in `deps`.
- **A minimal kernel census now.** It needs a `compose` edge the graph does not give the kernel, and the census is T90's.

## Revisit trigger

- T77's engine settles `RunEnv` for a native start (REC.2).
- T64 binds admission, the conservative estimate and `createAuthority`; T65 cancellation and steering; T78 resume; T90 the binder and the census.
- A C1 host seam (`admitToolBatch`, `completeTurnOverride`, `hydrateDeferredTool`) lands.
