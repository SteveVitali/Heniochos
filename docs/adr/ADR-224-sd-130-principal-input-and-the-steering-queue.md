# ADR-224: SD-130, PrincipalInput (operationId, whenBusy) and the steering queue

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65
- **Requirement ids:** REQ-KRN-121, REQ-POS-400 (consumers T77, T78, T79, T94, T115)
- **Spec:** §9.6 (REQ-KRN-121, REQ-POS-400); K1 §5.10 (K1:829–838), §3.3 B.1 (K1:359), §7.1 family 3 (K1:1085); `leg-amendments-r1.csv` INJ-04i

## Context

T51 left `RunHandle.send` refusing `feature_unavailable`. REQ-KRN-121 asks that each input carry an operation id and a `whenBusy` of `steer` or `follow_up`. A steer is recorded before the next model request and applied only at the next step boundary. A follow-up opens the next turn. No input may change the execution envelope, the strategy, the tool set or authority. REQ-POS-400 asks that prompt admission be a ledger event with an idempotent item id, the first admission winning, and that execution be woken advisorily and continue from recorded history, with no in-memory tool loop. The registry has `ledger.input.received` and `ledger.input.steered` (owner `ledger`, run stream, K1 family 3: `operationId`, `whenBusy`; dur / audit), with no stated body. `ledger`'s wait fold already reads `ledger.input.received`'s `operationId` as a string (`packages/ledger/src/waits.ts:123`).

## Decision

1. **The records** (contracts 0.29.1, additive; exported from `./harness`).
   - `ledger.input.received` (`heniochos/ledger/input-received@1`, `InputReceivedBody`): `operationId`, `principal`, `whenBusy`, the input as a `ContentRef` in content slot `input`, and `request`, the scope's keyed `RequestCommitment` a resubmission is matched on. It is `audit`, C0, with `maxBodyBytes` 1,724.
   - `ledger.input.steered` (`heniochos/ledger/input-steered@1`, `InputSteeredBody`): `operationId` and the `turn` and `step` it was applied before. It is `audit`, C0, with no slot and `maxBodyBytes` 194.
   - The kernel appends both under the ledger's producer, as it does the turn and step kinds.
2. **Admission (`send`).**
   - The input must be a closed `principal-input@1` record. One with any other member is refused `input_invalid`, so no input can carry an envelope, a strategy, tools or a grant.
   - `whenBusy` defaults to `follow_up`.
   - The item id is the operation id. A resubmission with the same request is answered from its committed record, `replayed: true`, and appends nothing. The same id with another request is refused `operation_conflict`.
   - The input's bytes go through the injected `InputPort.capture` into the run's erasure scope, and never inline.
   - The receipt's `binding` names `runs.send`, `principal-input@1` and the run's stream, with the request commitment from `InputPort.commit` (budget's `RequestCommitter`).
   - Refusals are typed and snake_case: `seam_missing` (no port), `input_invalid`, `operation_conflict`, `bounds_exceeded`, `follow_up_disabled`, `after_terminal` and `run_not_driven`.
3. **The queue is the run's record.** The pending inputs are a fold over the run's committed records alone. A steer leaves the queue at its `ledger.input.steered`. A follow-up leaves when a turn opens with trigger `input`. Nothing is queued in memory, so an input another holder admitted is applied too: the loop is only woken.
4. **Application.**
   - At each directive boundary (K1 §3.3 B.1, after the cancellation check), each pending steer is recorded `ledger.input.steered` and delivered in that decision's `Observation.inputs`.
   - Each steer is also in the next step's `ProjectionView.inputs` (`AppliedInput`, the content by reference). Steering is never injected mid-stream.
   - At a turn close (`yield_turn` or `await_input`), any pending input opens the next turn with trigger `input`, before `finishTurn` is asked. Its follow-ups are delivered at that turn's first boundary.
5. **The envelope's `steering`.** `maxQueued` bounds the pending inputs: one more is refused `bounds_exceeded`. `followUpWhenIdle: false` refuses a `follow_up` with `follow_up_disabled`.

## Consequences

- **The engine's receipts.** The receipt is the kernel's in-process one. The engine's `operationId` router and receipt horizon are T77's, and `runs.send` is T79's.
- **Resume.** A suspended or stopped run refuses input with `run_not_driven`. A resume re-folds the same queue from the record (T78).
- **The fold's cost.** It reads the run's input and turn records at every boundary, so it is linear in them per decision. This is enough at C0; a projection may replace it (T78).
- **Idle runs.** An idle run does not wait for input: with no pending input at a turn close, `finishTurn` decides as before.
- **The composition binds the port** (T94, D-T65-5).
- **The live leg** INJ-04i (LV-04, T115) is owed. The kernel's half is fixture-verified (`packages/kernel/test/control.test.ts`, "principal input and the steering queue").

## Alternatives considered

- **An in-memory queue.** This contradicts REQ-POS-400's "continues from recorded history", and is lost on a restart.
- **Inline input text in the record.** The input is captured content (REQ-RUN-223), so it travels by reference only.
- **Steer mid-stream.** That breaks the transcript's form (K1 §5.10, F9).
- **Treat `followUpWhenIdle: false` as a no-op.** Every envelope knob has an observable effect (ADR-125).

## Revisit trigger

Reopen when T77's operation router lands, so its receipts replace the kernel's; when T78's resume re-folds the queue; or if INJ-04i observes an input applied anywhere but a step boundary or a turn's opening.
