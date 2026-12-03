# ADR-331: The composed run's turn and interrupt

- **Status:** Accepted
- **Date:** 2026-12-03
- **Ticket:** T94m.2
- **Requirement ids:** REQ-DX-110, as a part: the turn push and the interrupt's binding on a fresh composed run, as `sdk` assembly code adding no mechanism (T94o closes it). Bound, not stamped: REQ-SEC-413 (T59's), its count per participant and turn and its interrupt; the lease gate and the fail-closed refusal are T94m's (ADR-328), and a resumed run's T94n's.
- **Spec:** spec:2159, :4472; S4:472–473; `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv`:106 (INJ-10w). Builds on ADR-210 (decision 7), ADR-302 (decision 7), ADR-305, ADR-311, ADR-318 (decisions 5 and 9), ADR-321 (decisions 13 and 14), ADR-323 (decisions 7 to 9), ADR-326 (decisions 2 and 8), ADR-327, ADR-328 and ADR-330. **Ends ADR-328 decision 10's interim for the model placement, and amends ADR-323 decision 8** for the census stand-in's `turn`.

## Context

D-T59-5's `turn` and `interrupt` clauses: the broker counts refusals per placement, turn and basis and posts `interrupt` at the third (`egress/src/broker.ts:357–370`), but only the client's `turn` sets a placement's turn and clears its counts (:913–925), nothing called it, and `BrokerClientDeps.interrupt` was unbound (ADR-328 decision 10). ADR-330 gives the kernel its turn interrupt.

The items land here by the coordinator's rulings named in ADR-330's context, each cited with its path and SHA256 in the contract's § Load and in the run ledger; ruling 2 for T94m.2 (`2026-12-03-T94m.2-ruling-2.txt`, SHA256 `2f0d2e45831dcfb03904587fe2f025b20a96f6fe83fe3a9b7f8b2bf30244d6d6`), point 2, moved the `exec` placement's push to T94n.1, and ruling 3 for T94m (point 6) the census stand-in's `turn` here. Worker ruling 1 for T94d (point 1) keeps the writer wrap observe-only.

Every reading marked **(REC.2)** is on D-T94m.2-2.

## Decision

1. **Where each opening is learned.** T94d's observe-only writer wrap (`sdk/src/defaults/run-model.ts`; ADR-302 decision 7) tells `RunCallsInputs.opened` the turn of each `ledger.turn.opened` in a group, once that group's append has committed. It does not await it, adds no record, reorders no producer and delays no append. `composed-run.ts` binds `opened` to `RunBroker.turn`, which sends `client.turn("model-<run id>", String(turn))` at once, the turn as its decimal string, and keeps the answer.
2. **Where the push is awaited.** In the recorder's `named` hook, before `model.call.requested` is drafted (ADR-326 decision 2): `composed-run.ts`'s `named` awaits `RunBroker.turned()`, the last push's answer, and then the context plane's bind. So no request of a turn, a summariser's among them, is sent before the broker holds its turn. The wrap's append is not delayed: with turn 2's answer held, the run's `ledger.step.opened` still commits (`composed-interrupt.test.ts`).
3. **The `exec` placement's push: moved to T94n.1** (ruling 2 for T94m.2, point 2; the split's `plan-r2.md`, § 3), with its composed case and mutant. **The interim, until T94n.1:** an `exec` dispatch's refusals count under no pushed turn, over that one dispatch (ADR-318 decision 9), and its third same-reason refusal's event names no turn, so it interrupts nothing; its decided record still reads `turnInterrupted: true`. The kernel's tool stop is ADR-330's, with its own case.
4. **No push for an `mcp-stdio` placement.** It compiles no egress, so no request of it reaches the broker (ADR-321 decisions 13 and 14). Where one gains egress (addendum 21, item 31), T94n.5 adds it to the one push at each opening. `composed-mcp.test.ts` shows the one push naming the model placement.
5. **A refused `turn`, and an unanswered one.** The broker refuses `turn` only for a placement that is not loaded, or when the broker is gone. Then the placement's own requests are refused or fail typed (REQ-SEC-418; `composed-lease.test.ts`, the broker-gone case), so a refused push ends nothing, is not retried, and the request goes to the broker as before. An unanswered push is waited on with no deadline (`egress/src/client.ts:458–471`), inside the kernel's own `requested`, so a wedged child holds a cancel there (REC.2). No case rests on a refused push.
6. **When the count is read, and what `turnInterrupted` records.** The broker reads the count when it makes the refusal (`broker.ts:362`), so a cut turn's request refused after the next push counts in that next turn. `turnInterrupted: true` records the broker's ask; a stale event, or an uncut gate, can leave it with nothing interrupted (REC.2).
7. **The binding.** `BrokerClientDeps.interrupt` is a late-bound slot in `connectRunBroker`'s client deps, beside the decider and `renew`, filled through `RunBroker.interrupts` by `startRun` with the kernel handle it starts, right after `kernel.start`. For an event that names a placement of the run and a turn the composition pushed for it, it calls `handle.interrupt(Number(turn))`; until T94n.1 only the model placement's turns are pushed. Any other event, one naming no turn among them, calls nothing, and an unbound slot interrupts nothing. `composed-engine.ts`'s `lateHandle` forwards `interrupt` to the started handle.
8. **Where a third refusal comes from at C0.**
   - **A step's own refused model call never reaches a third.** Under an enforced `cost_usd` the first ends the run `failed/budget_unpriced` (ADR-328 decision 10). Under a `not-enforced` one the broker's `permission_error` classes `unknown`, which `default@1` does not retry, so the first ends the run `failed/model_error`.
   - **A summariser's call,** under a `not-enforced` `cost_usd`, answers `refused`, the compaction evicts and the run goes on, so it counts toward a third with no script.
   - **INJ-10w re-issues the refused request twice inside the one in-flight call,** scripted at C0: that is the model placement's form here, the test's transport re-issuing it.
   - **An `exec` dispatch's command** can be refused three times with no script: production's form, whose interrupt is T94n.1's (REC.2 for all four).
9. **Every basis counts,** as REQ-SEC-413 says: a deny or an ask from T94j.1's decider, and a failed secret-use check's `default_deny` (ADR-326 decision 8), as well as the lease gate's `budget_exhausted`.
10. **The composed cases** (`sdk/test/composed-interrupt.test.ts`, over T94m's `leaseWorld`, `modelStub` and `startLeased`, through the real sidecar; `leaseWorld` takes an optional transport wrapper):
    - **interrupted, fail closed,** under `default@1`'s enforced `cost_usd` with `model_calls: 1`: the decided records read `refusals` 1, 2 and 3, the third `turnInterrupted: true`; `kernel.interrupt.applied` (`stream`) is in the terminal's group, the run ends `failed/budget_unpriced`, turn 1 closed `run_ended`; the call charged at its bound, no `budget.reservation.released`, no `kernel.retry.scheduled`;
    - **interrupted, then counted afresh,** under a `not-enforced` `cost_usd` with `total_tokens: 12000`, which funds two of the guard's reservations (4,064 tokens each at turn 1) while each call's estimate passes a tenth of what remains, so no lease is sized: turn 1 closes `awaiting_input`, the follow-up the test sent opens turn 2, whose first request waits for its delayed push; its refusal reads `refusals: 1` and ends the run `failed/model_error`;
    - **the in-flight host stop** is `composed-engine.test.ts`'s drained inline run, suspended `host_shutdown`, its suspension the run's head;
    - **no push for an MCP placement** is `composed-mcp.test.ts`'s case.

    Hand-run mutants each fail: `interrupt` unbound (no `kernel.interrupt.applied`); `cancel` in its place, by the test's own wrap of `ComposedRunDeps.composition.egress` (the run ends `cancelled`); the kernel's verdict set aside for the interrupt (the run goes on); and a push at the first opening only (turn 2's refusal reads 4).
11. **The landed cases** are ADR-330 decision 9's. From here, `engine-access.test.ts`'s cancel during an in-flight call now ends `cancelled`, and the two drain cases meet a suspended run.
12. **A resumed run's interim, for T94n.** No wrap observes a resumed run's writer (`run-model.ts:160–167`) and the resume's handle (`composed-resume.ts:162`) is not bound, so until T94n its refusals count under no turn and its events interrupt nothing. The open turn a resume keeps is pushed at the hand-over then.
13. **The suspended lease an in-flight host stop now reaches.** Before, that stop ended the run. Its leases close ahead of the suspension group (`closingBefore`), and one whose attempt is still live there stays reserved, for T94n (ADR-328 decisions 8 and 9; `RunBroker.close("suspended")`).
14. **The census** (amends ADR-323 decision 8 on one member). Every census run now pushes `turn` at each opening, so the world's broker stand-in's `turn` answers `ok` and records nothing, as `flush` does, and its header says so. Nothing else joins: no component, seam, stand-in member or registered entry (`REGISTERED` stays at 42). Its time is recorded against ADR-327's bounds in the run ledger.
15. **Versions.** `sdk`'s range on `kernel` is `^0.12.0`. `RunBroker`, `RunCallsInputs` and `lateHandle` are internal modules, so `sdk`'s API report does not move (the gate confirms it).

## Consequences

- On a fresh composed run REQ-SEC-413's count is per turn for the model placement, and its third same-reason refusal interrupts that turn.
- Every model request waits for its turn's push answer, one IPC round trip per turn.
- ADR-328 decision 10's interim stands only for the `exec` placement (T94n.1) and a resumed run (T94n).

## Alternatives considered

- **Awaiting the push in the writer wrap:** the wrap only observes (worker ruling 1 for T94d).
- **Pushing from a kernel seam:** a `kernel` change for an `sdk` concern.
- **Interrupting on any event:** a stale event or another placement's could cut a turn it does not name.
- **Retrying a refused push:** the placement's own requests already fail typed.

## Revisit trigger

REC.2 rules on a reading marked above; T94n.1 pushes the `exec` placement's turn; T94n binds the resume; or an `mcp-stdio` placement gains egress (T94n.5).
