# @heniochos/budget

The budget part owns cost, latency and token accounting, budgets and live run monitoring (spec §5.3).
It re-exports the canonical accounting values from `@heniochos/contracts`, unchanged: they are pure
contract functions with no I/O, so the model part and any adopter use the same semantics. It
implements `contracts/run`'s `BudgetMeter` over an injected `AccountingJournal`, the admission bound,
broker leases and disclosure reservations, the loop-agnostic `ExecutionGuard` that enforces the
execution envelope before each model call, and the execution envelope profiles. Each piece is
adoptable on its own with its dependencies injected; none needs the kernel, and each refuses, typed,
a capability its adopter lacks.

## What the values guarantee

- **Unknown is never zero.** `knownValue`, `missingValue` and `unknownValue` build the three states of
  `Value<T>`. `observeCount` reads a raw usage count: absent is `missing`, malformed or contradicted is
  `unknown`. `foldValues`, `sumCounts` and `sumMoney` return `unknown` when any input is unknown.
- **Exact arithmetic.** Decimals and money are exact over integer coefficients, keep their source
  precision and round only when a call names a scale and a `ROUNDING_MODES` mode. A malformed or
  out-of-bound decimal is refused with a typed code from `ACCOUNTING_REFUSAL_CODES`. Money is summed
  within one currency, and `convertMoney` refuses any conversion at C0.
- **One dimension at a time.** `addQuantity`, `subtractQuantity` and `compareQuantity` throw
  `contracts/dimension_mismatch` across two resource dimensions.
- **Usage normalization.** `normalizeInput` counts each input token once, whether a dialect's wire
  count includes the cache classes or not, keeps the raw mapping, and keeps an unknown inclusion
  unknown. `usageProvenance` reads the record's orthogonal provenance fields.
- **Purposes and charges.** `checkPurpose` admits only `USAGE_PURPOSES`. `usageCharge` gives an
  attempt's calls and tokens, with no strategy step, and `purposeLines` keeps each purpose a separate
  line. `usageBreakdown` gives per-tier and per-source estimates with their residuals.
- **Valuations.** `checkCost` keeps the reported, estimated and billed valuations apart and admits zero
  served spend only with the original charge and a cited no-new-call proof.
- **Timing and request provenance.** `timingOf`, `intervalDuration` and `elapsedTotal` keep each
  interval kind apart and never sum overlapping intervals. `callMetadata` keeps request parameters and
  the endpoint as bounded metadata and hands stop strings and undeclared labels back as captured
  content; `captureReceipt` does the same for a raw receipt.

## The meter and its journal (C0, one run)

- **One account, one journal.** `createBudgetMeter(config, { journal, commit, reader? })` meters one
  finite account over an `AccountingJournal`. Its balances are a fold over the journal's committed
  records, so a meter over the same journal in another process reports the same state. `open` commits
  the account first. Every call returns X1's `ControlOutcome`: replaying an operation with the same
  request returns its first receipt, and replaying it with another request is refused.
- **Reserve before dispatch.** `reserve` resolves only after its record is committed, so a loop that
  dispatches only on an accepted reservation never dispatches unreserved. Only additive keys
  (counters) are reserved, against `available = A − C − R − P`. `balances` gives the authorized,
  consumed, reserved and available amounts, with the overrun and any deficit stated separately.
- **The conserved cursor.** `account` folds one committed suffix of the run's stream. The cursor, the
  source range and the balance transfer commit as one record, under compare-and-set on the account
  revision. A gap is refused, a range already accounted is a no-op, and consumption beyond the
  reservations is posted as overrun, never clipped.
- **Uncertain costs.** `hold` keeps a reservation unavailable after an abort, crash, lost receipt,
  erased evidence or inbox expiry. `settle` refuses a held reservation, and only the proved-unused,
  disjoint capacity in a `reconcile` returns.
- **Protected closure capacity.** The failure, skip, hold and release pools are sized separately and
  carved out of the allocation. Normal work never draws on them; `reserveClosure` draws on one pool.
  `admitClosure` admits an atomic-closure claim only over the journal's public limits and known
  serialized maxima. `closeResult` closes an oversized result by a bounded reference and never reruns
  its producer.
- **Refused at C0.** Carve transfers, correction vectors, carve restores and post-terminal accounting
  are refused with typed reasons. A released reservation never resurrects.
- **Journals.** `createMemoryJournal` is volatile and only for fixtures. `createLedgerJournal` writes
  the run store's accounting control stream. It uses only `contracts/run` seams: the `EventSink` the
  composer binds there, the `StoreProfile` and the `LedgerReader`.
- **Dimensions and the projection.** `DIMENSION_LAWS` declares each dimension a counter, gauge, path
  depth or deadline, with `combine` and `narrows` as its laws. `accountingProjection` is the one
  public view: balances, reservations, and the run's exclusive and inclusive scopes over disjoint
  charge identities. Known subtotals and unresolved coverage are kept separate, and an unknown value
  is never zero.

## Estimates and the admission bound

- **Four labels.** A `TokenEstimate` names its method and version, its request, model and dialect
  domain, and its bound kind: `exact`, `conservative` (a finite maximum error with its evidence),
  `empirical` (sample statistics) or `unknown`. `checkEstimate` refuses a missing label.
- **Reported-plus-delta is advisory.** `reportedPlusDelta` adds every appended or changed chunk to the
  prior inclusive reported input. It needs a complete, trusted report under the same model, dialect,
  rendering and unchanged prefix; a compaction, a prefix edit, a model or rendering change and a
  suspect report each refuse with their own code. Its bound is `unknown`, so it never admits a hard
  ceiling.
- **Hard admission.** `hardAdmissionBound` binds the rendered whole request's `exact` or
  `conservative` estimate, the declared output bound and a finite `TariffBound` (the highest reachable
  rate per token class, scaled by the price-change bound). A missing bound, an empirical or unknown
  estimate, an unbounded tariff and a required enforcement the route cannot provide are each refused
  typed (`ADMISSION_REFUSAL_CODES`). `priceTokens` prices tokens exactly.
- **Residual exposure.** `residualExposure` sums each unique simultaneous attempt's unreserved exposure
  once, plus a bounded unmediated-host exposure, and refuses an unbounded term.

## Broker leases and disclosures

- **Leases.** `createLeaseBroker(config, { log })` keeps its own lease log, a fold over synchronous
  entries (`createMemoryLeaseLog` is volatile), so a restarted broker reconstructs every grant and
  attempt. `grant` reserves the lease's vector on the account through the meter first. A broker writes
  under a generation, and `fence` makes every older generation stale. `reserve` takes an attempt's bound
  within the lease before forwarding; `settle` (partial: only the proven-unused rest returns) and `hold`
  settle it once; `close` needs no live attempt and keeps held amounts held. These calls are
  synchronous and touch only the log, so settlement does not wait on the orchestrator's event loop.
- **Disclosures.** `createDisclosureGate` reserves a disclosure's resource (on the account), capture and
  recipient budgets before `prepare` admits it. `handoff` runs the last check and starts the send in
  one step of the same order as `revoke` and `erase`: one ordered before it cancels the handoff, and one
  ordered after it is recorded as after.

## The ExecutionGuard

- **Construction.** `createExecutionGuard(config, { meter, sink, reader, clock?, ids? })` takes the
  resolved execution envelope, the run, the account and the principal. A missing seam is refused
  `seam_missing`; a C0-required dimension left `not-enforced` is refused `limit_not_finite`; a C1
  value (`ledger_events` enforced, `yield_to_principal`, `continue_from_partial`) is refused
  `limit_unsupported`, so no configured limit is silently inert.
- **Seven methods.** `admit` (a turn, a step or a tool call), `beforeModelCall`, `afterResponse`,
  `onToolOutcome`, `onSpawn`, `onChildUsage` and `tick`, plus `reconcile` on resume and `view`. Each
  returns an `Admission`: `admit`, `stop` with a typed `TerminalOutcome`, or `wait` when the
  parallel-call permit is taken.
- **Reserve, then consume.** `beforeModelCall` refuses a call whose hard bound, with everything in
  flight, exceeds a token or USD ceiling, and reserves it on the meter. `afterResponse` charges the
  actuals and releases the rest; a count the response did not report is charged at its reserved bound,
  never zero, and that call's cost is `unpriced`. A cumulative report is differenced against the last
  one of its scope. The documented
  maximum overshoot is the residual exposure over every attempt in flight plus the hosted bound.
- **Unpriced is typed.** Under a cost ceiling, a call with no tariff is refused `budget_unpriced`
  before any call has run, or ends the run `failed/budget_unpriced` after one, and so does a response
  whose usage is unavailable; a recorded operator override (`unpricedOverride`) lets it proceed.
  Without a cost ceiling, its cost is recorded `unpriced`, never zero.
- **Counters from the ledger.** Every charge is a `budget.usage.consumed` record on the run's stream
  with its purpose, channel, accumulation, per-field basis and the guard's counters after it. The guard
  folds its counters from those records through the `LedgerReader`, so a guard constructed again over
  the same run has the same counters, and a retry cannot reset them.
- **Loop-shape guards.** `onToolOutcome` follows `contracts/harness`' `CALL_OUTCOME_GUARDS`: malformed
  calls, consecutive tool errors and identical errors per tool and class, each failing the run with
  its guard; `tick` checks the turn and run wall clocks and the no-progress window. A trip records
  `budget.guard.tripped` (the guard, its counter, the reason, the stop and the profile) before the stop
  is returned, and a guard constructed again over the run returns that stop with no second record.
- **Warnings.** When a charge brings a consumable counter to `warnFraction` of its ceiling (an exact
  decimal in (0, 1), default 0.8), counting no reservation in flight, the guard records
  `budget.limit.warned` with the dimension, its ceiling, the consumed and remaining figures and the
  fraction, once a run. A warning is never a stop. The wall clocks and the depth are never charged, so
  they never warn.
- **Resume.** A guard constructed over a run that has open reservations of its own refuses a model call
  until `reconcile(recorded?)` runs. Each such reservation whose call's usage the caller supplies is
  charged that usage; any other is charged its reserved bound, basis `estimated` and priced at the
  reserved money, never free, with one `budget.reservation.released`; one a record already names is
  settled from it. The meter is then accounted and each reservation settled. Reservation ids are
  derived from the run and the attempt, so the account must fund every token dimension for a bound to
  be recoverable; a reservation without one fails closed.
- **Foreign loops.** `turnBoundary(guard, { stop })` is the turn-boundary adapter: a check before each
  model turn and after its response, ending the host loop through its own typed exit or interrupt.

## Execution envelope profiles

`resolveExecutionEnvelope(profile, set?)` resolves a published profile with per-field overrides into a
complete `ExecutionEnvelopePolicy`, every budget dimension a value or `not-enforced`. It has the shape of
`compose`'s injected resolver, so a loop without the kernel resolves the same execution envelope a
compiling plan does. `DEFAULT_EXECUTION_ENVELOPE` is `default@1`, uncalibrated.

The adoption example is `examples/budget/usage.ts`. The conformance kit is `test/kit.ts` (S0–S4); its
hand-rolled loop is `test/hand-loop.ts`.
