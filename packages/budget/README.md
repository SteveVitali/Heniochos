# @heniochos/budget

The budget part owns cost, latency and token accounting, budgets and live run monitoring (spec §5.3).
This first slice re-exports the canonical accounting values from `@heniochos/contracts`, unchanged:
they are pure contract functions with no I/O, so the model part and any adopter use the same
semantics. The meter, the journal, the admission bound and the `ExecutionGuard` come with later
slices, and so does this part's full docs page.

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

The adoption example is `examples/budget/usage.ts`.
