# ADR-165: The ExecutionGuard, the admission bound and the broker-lease API

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T43
- **Requirement ids:** REQ-KRN-124, REQ-OBS-313, REQ-OBS-314, REQ-OBS-315, REQ-OBS-317, REQ-OBS-319, REQ-OBS-330, REQ-POS-600, REQ-POS-618, REQ-POS-1003, REQ-POS-1014, REQ-SEC-716 (shared decision SD-075; consumers T59, T64)
- **Spec:** §5.3 (admission, estimates, brokered calls, unknown values, the round-1 envelope ceiling); §2.4 invariant 2; K1 §5.3–§5.6 and §5.15 (K1:695–807, K1:908–913); T3 §5.1–§5.3 (T3:309–336); S5 §5.4 (S5:240–256); the manifest's SR-11 record (REQ-POS-1003 against REQ-OBS-315 and -303)

## Context

K1 places the execution envelope's enforcement core, a loop-agnostic `ExecutionGuard`, in `budget`, with its types in `contracts` and the driver mechanics in `kernel` (K1 §5.1). K1 §5.3 sketches `createGuard(p, meter, sink?, clock?)` with synchronous methods and `beforeModelCall(e: CallEstimate)`. T3 §5.1–§5.3 sets the admission policy: labelled estimates, an advisory reported-plus-delta trigger, hard admission over the rendered request, the declared output and a finite tariff, and residual exposure over every simultaneous attempt. T3 §5.2 sets the lease policy, and S5 §5.4 the disclosure handoff barrier. `budget` depends on `contracts` alone, and the meter (T36) settles a reservation only after its run records are accounted through `account`. The contract asks for counters read through the `contracts` `LedgerReader` seam.

## Decision

- **The guard's shape.** `createExecutionGuard(config, deps)` follows the construction convention (REQ-DX-131):
  - `config`: the resolved `ExecutionEnvelopePolicy`, the run, the account, the principal, and optional `depth`, `startedAt`, `moneyScale` (default 9), `hostedExposure` and `unpricedOverride`;
  - `deps`: the `BudgetMeter`, the run's `EventSink` and `LedgerReader`, with the ambient clock and ids.

  The seven methods of REQ-KRN-124 and `view` return promises, because the meter and the reader are asynchronous. Each method's `Admission` is `admit`, `stop` with a `TerminalOutcome`, or `wait` with `maxParallelCalls`. `wait` is new: K1's sketch has no answer for a parallel-call permit that is taken.
- **What the methods take.**
  - `beforeModelCall` takes a `CallBound`: a unique attempt identity, the purpose, the rendered whole request's labelled estimate, the declared output bound, the tariff, and the dimensions the route enforces before dispatch. T35's `CallEstimate` has no labels, so it cannot bind hard admission.
  - `afterResponse(attempt, usage?)` takes the canonical `UsageRecord`.
  - `admit` takes a `DirectiveSummary`: `turn`, `step` or `tool`.
- **Counters through the ledger.**
  - Every charge is one `budget.usage.consumed` record on the run's stream (contracts 0.24.0, `heniochos/budget-usage-consumed@1`, bounded at 10,187 bytes, owner `budget`, audit retention).
  - Each record carries the attempt and its reservation, the purpose, the usage observation's channel and accumulation, each charged amount with its basis, the last cumulative totals, and the guard's counters after the charge.
  - The guard folds its consumption and counters from those records through the `LedgerReader`, so a guard constructed again over the run has the same state (K1 INV-10).
  - Step and tool-outcome counters are durable at the next record. A tool outcome after the last record is counted again from the kernel's own records when T64 wires them (D-T43-9).
- **Reserve, then consume.**
  - `beforeModelCall` computes `hardAdmissionBound`. It refuses the call when the bound plus every in-flight bound (and, for cost, the hosted exposure) exceeds a ceiling. It then reserves the bound on the meter for every key the account funds (INV-3).
  - `afterResponse` charges the actuals. A cumulative report is differenced against the last one of its scope. A measured overshoot ends the run `budget_exhausted` with its overshoot.
  - Usage with unavailable provenance (no record, or a total that is not known) has its tokens charged at the reserved bound, basis `estimated`, and its cost recorded `unpriced`, never zero (K1 §5.5 rule 4, §5.15). Under a cost ceiling with no override, that ends the run `failed/budget_unpriced`: HOST-10r's expected outcome. The meter takes that call's money at its reserved bound.
  - The meter is accounted, then each reservation settled, once no attempt is in flight. Each consumption is then drawn from its own reservations, and the meter posts no false overrun across simultaneous attempts.
  - The documented maximum overshoot (REQ-POS-618) is `residualExposure` over every attempt in flight, each reserved in full, plus `hostedExposure`. Under conservative bounds the observed overshoot never exceeds it.
- **Typed outcomes.**
  - Before any call has run, an admission-bound refusal ends the run `refused`, by `kernel`: `budget_unpriced` for a missing or unbounded tariff under a cost ceiling, and `unsupported_requirement` otherwise.
  - After a call has run, the same refusal ends it `failed`: `budget_unpriced`, or `invariant_violated` with `INV-3`.
  - A meter refusal of `budget_exhausted` ends the run `budget_exhausted` on the first unfunded key. Any other meter refusal, a throw or an unreachable meter ends it `failed/budget_meter_unavailable`, cause `infrastructure` (K1 §5.15).
  - `unpricedOverride` is a recorded override's reference. REQ-KRN-114 (T64) states the override clause.
- **SR-11 (REQ-POS-1003).** The provenance, channel and accumulation vocabularies are REQ-OBS-303's and -315's, the canonical `UsageRecord`'s:
  - channel: `provider`, `gateway`, `egress`, `participant`, `estimator` or `local_meter`;
  - accumulation: `final`, `cumulative` or `incremental`;
  - a per-field basis: `reported`, `measured`, `derived` or `estimated` for tokens, and `priced`, `estimated` or `unpriced` for cost.

  REQ-POS-1003's own words (`proxy`, `participant-reported`, `estimated`; cumulative or incremental) are superseded for vocabulary only. Its rule holds: unpriced spend under a budget is a typed refusal or a recorded override, never zero.
- **Construction refusals.**
  - A C0-required dimension (K1 §5.5 rule 1, `C0_FINITE_DIMENSIONS`) left `not-enforced` is refused `limit_not_finite`.
  - A C1 value is refused `limit_unsupported`: `ledger_events` enforced, `yield_to_principal`, or `continue_from_partial`. No configured limit is silently inert.
- **Guard rules.**
  - Thresholds trip on reaching their maximum.
  - `onToolOutcome` follows `CALL_OUTCOME_GUARDS`. Identical errors are keyed by tool and error class (or `denied`, `timeout`), and the record keeps the 32 highest keys.
  - `tick` ends the run when the turn wall time (from `admit({ kind: "turn" })`), the run wall time (from `startedAt`) or the no-progress window (since the last `ok` outcome) is exceeded.
  - `onSpawn` carves no more than requested and refuses a request beyond the remainder. `onChildUsage` charges the child's spend with a record that names the child.
- **The turn-boundary adapter (REQ-POS-600).** `turnBoundary(guard, { stop })` checks the clocks, one step and the call before each model turn, and the charge and the clocks after its response. At a stop it calls the host's typed exit or interrupt.
- **The admission bound (REQ-OBS-313–315, -317).**
  - **Labels.** `TokenEstimate` carries its method, version, request/model/dialect domain and bound kind.
  - **Hard admission.** Only `exact` and `conservative` (estimate plus its maximum error) bound it. `hardAdmissionBound` takes the highest reachable rate per token class, scaled by a bounded price change, and refuses each missing bound with its own code.
  - **Reported-plus-delta.** `reportedPlusDelta` is advisory, with an `unknown` bound. Each of its five invalidations has its own code.
  - **Residual exposure.** `residualExposure` counts each unique attempt once and refuses an unbounded term.
- **The broker-lease API (REQ-OBS-319).**
  - A broker owns a synchronous lease log, and its state is a fold over that log, so a broker built again reconstructs every grant and attempt.
  - `grant` reserves the lease's vector on the account first. `fence` raises the generation, and an older broker is refused `generation_stale`.
  - `reserve` takes an attempt's bound within the lease before forwarding. `settle` (partial) and `hold` settle the attempt once, and `close` needs no live attempt.
  - Settlement is synchronous and touches only the log. A worker-thread broker settles while the orchestrator's thread is blocked (INJ-05m's branch).
  - At C0 the lease log is the broker's own; `budget.lease.*` stay unstated.
- **Disclosure reservations (REQ-SEC-716).**
  - `createDisclosureGate` reserves the resource (on the account), capture and recipient budgets before `prepare` admits a disclosure.
  - `handoff`, `revoke` and `erase` run in one serial order. The last check and the start of the send happen in one step. A revoke or erase ordered before it cancels the send; one ordered after it is recorded as after.
- **Limits fire (REQ-POS-1014).**
  - The kit's S4 has one generated `LimitCase` for each limit the guard enforces: twelve budget dimensions and the five guards. A test holds that set equal to the policy's.
  - A mutant guard that ignores a limit is reported `limit-never-fires`, which is the inert report.
  - The envelope's timeouts are the kernel's to execute (K1 §5.8), so their fires tests are T65's (D-T43-8).
- **contracts 0.24.0.**
  - The new body type sizes as breaking (ADR-052), so every `contracts` peer range moves to `^0.24.0`.
  - Adding it pushed `schemaSources`' inferred declaration past the compiler's serialization limit (TS7056). It now has a named intersection type over its groups, which keeps every key's schema type.
  - The checker's type-creation order changed, so the generated types and `contracts`' API reports reprint with members reordered. No package outside `contracts` changed its report, and the pipeline's own check shows no drift.

## Consequences

- A kernel (T64), a hand-rolled loop (`test/hand-loop.ts`, 69 lines) and an adapter call the same guard with no kernel import.
- The kit runs S0–S4 on the CI side, through T19's runner and its module-load probe. The kit takes over T34's and T36's cases (D-T34-1, D-T36-1).
- The guard's meter reservations stay open while any attempt is in flight. A loop that never drains its in-flight set leaves the meter unreconciled until it does. The guard's own counters stay exact meanwhile.
- The guard is its run's only accountant on its account. A composer that also accounts the same stream must route through it (D-T36-6 stays T94's).
- Records written through the composer's sink must carry producer `budget` on a real ledger (ADR-103). The testkit fake ledger does not check this.

## Alternatives considered

- **Counters held only in memory.** These are lost on resume, against K1 INV-10 and the contract's reader seam.
- **One record per tool outcome.** This is a durable fact per outcome, against K1 §5.17's expectation of about two events per step and one per trip.
- **Accounting the meter after every response.** The meter draws consumption from open reservations in order, so a later response could post a false overrun against an earlier attempt's reservation.
- **`CallEstimate` as the admission input.** It has no estimator labels, domain or bound kind, so it cannot satisfy REQ-OBS-313.
- **Stating `budget.lease.granted` and `budget.lease.settled` now.** The lease log is the broker's own at C0, and no ticket consumes run-stream lease records yet.

## Revisit trigger

- Reopen when T64 wires the kernel's use and its tool records (D-T43-9), or when T59's broker needs run-stream lease records.
- Reopen when a C1 slice adds descendants' exposure, controller carves or SDK adapters.
- Reopen when a composed run shows the in-flight reconciliation policy leaving reservations open too long.
