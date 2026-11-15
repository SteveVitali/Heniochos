# @heniochos/budget

The budget part owns cost, latency and token accounting, budgets and live run monitoring (spec §5.3).
It re-exports the canonical accounting values from `@heniochos/contracts`, unchanged: they are pure
contract functions with no I/O, so the model part and any adopter use the same semantics. It
implements `contracts/run`'s `BudgetMeter` over an injected `AccountingJournal`. The admission bound,
the `ExecutionGuard` and this part's full docs page come with a later slice (T43).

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

The adoption example is `examples/budget/usage.ts`.
