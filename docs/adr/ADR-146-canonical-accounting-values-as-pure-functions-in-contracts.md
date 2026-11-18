# ADR-146: The canonical accounting values as pure functions in `contracts`, and `budget`'s first slice

- **Status:** Accepted
- **Date:** 2026-11-14
- **Ticket:** T34
- **Requirement ids:** REQ-OBS-300, REQ-OBS-301, REQ-OBS-302, REQ-OBS-303, REQ-OBS-304, REQ-OBS-305, REQ-OBS-328, REQ-OBS-329, REQ-POS-1113, and REQ-ARCH-212's exact-arithmetic clause (D-T10-1) (shared decision SD-065; consumes SD-033 and SD-062)
- **Spec:** §5.3 (the `budget` part, "Unknown is never zero"); §2.4 invariant 1, read with `package-graph.csv`'s `contracts` row ("pure contract functions … no I/O"); Amendment 1 R40b/R40a (A-18); T3 §3.2–§3.5 (T3:111–217) and T3:578–583, :606–607; P9:604; the manifest's SR-11 record (POS-1113 → OBS-304)

## Context

T10 declared the accounting types and nothing else (ADR-053): `Value<T>` with unknown apart from zero, `Quantity` over 24 dimensions, `Decimal` and `Money`, the operand-rule types `QuantityBinary`, `QuantityComparison` and `MoneyBinary`, and the one `UsageRecord` and `CostRecord`. SD-065 gives T34 the semantics over them, as pure functions in `contracts`, so `model` (T35) and `budget` (T36, T43) share one meaning: exact arithmetic, the unknown-propagating fold, usage normalization, the provenance fields, the purpose domain, valuations, timing intervals and request provenance.

Four forces shaped the design:
- **Placement.** `contracts`' one runtime dependency is TypeBox (Q22-2 A), and S0 forbids import-time effects, so no decimal library can be used.
- **Error family.** It is fixed (ADR-013, ADR-014): expected failures are values, and only a broken precondition throws.
- **T10's operand types.** They return the value type, not a `Result`.
- **`budget`.** The contract says `budget` re-exports the functions, but no `budget` package existed yet.

## Decision

- **Exact arithmetic over `bigint`** (`src/arithmetic.ts`).
  - A decimal is coefficient × 10^-scale, read exactly. Results keep source precision: a sum takes the larger scale, a product the sum of the scales.
  - A result over T10's bound (128 digits, scale 0–18) is refused `decimal_out_of_range`, never clipped.
  - Rounding happens only in `roundDecimal`, and in `divideDecimal` when the caller passes a scale and one of `ROUNDING_MODES` (`down`, `up`, `floor`, `ceiling`, `half-up`, `half-even`). An unrounded quotient is exact at the smallest sufficient scale, or `decimal_inexact`.
  - `parseDecimal` and `checkDecimal` refuse an exponent, a `+` sign, NaN, infinity, a leading or negative zero and a JS number (`decimal_malformed`).
- **Money.**
  - `addMoney` and `subtractMoney` implement T10's `MoneyBinary` exactly as declared. `compareMoney` follows the same operand rule.
  - A second currency is a type error. At run time it is a broken precondition, which throws `ContractViolation` `contracts/currency_mismatch`. A malformed operand throws `contracts/<its refusal code>`.
  - `sumMoney` folds a list from untrusted records and returns the refusal as a value instead.
  - C0 converts no currency. `convertMoney` is the identity for the same currency and otherwise refuses `conversion_unsupported` (T3 §3.2: a later FX conversion is a dated, sourced valuation, not a rewrite).
- **The value states and the fold** (`src/values.ts`).
  - `knownValue`, `missingValue` and `unknownValue` build T10's three states.
  - `observeCount` reads a raw usage count. Absent is `missing`. A count that is not a canonical non-negative integer is `unknown/inconsistent`. A contradicted zero is `unknown/suspect_zero`. Absence reads as zero only when the dialect's verified contract says so, and that contract becomes the evidence.
  - `foldValues` is the unknown-propagating fold. It returns `unknown` if any input is unknown, else `missing` if any is missing, else the combination.
    - The state and reason do not depend on operand order.
    - The evidence is the union of the inputs' evidence.
    - A shared basis is kept; any `estimated` input makes the result `estimated`; otherwise it is `derived`.
  - `sumCounts`, `differenceCounts` and `sumMoney` are built on the fold. A negative difference is `unknown/inconsistent`, never zero.
- **The runtime dimension guard.**
  - `addQuantity` and `subtractQuantity` implement `QuantityBinary`, and `compareQuantity` implements `QuantityComparison`, as T10 declared them.
  - Operands of different T3 dimensions throw `contracts/dimension_mismatch`. A comparison involving a non-known side is `unknown`. A count subtracted below zero throws `contracts/count_negative`.
- **Usage semantics** (`src/model/usage.ts`).
  - **The purpose domain.** `USAGE_PURPOSES` is T10's closed set, now spelled once in `model/vocabulary.ts` and read by the schema source. `checkPurpose` refuses an absent tag (`purpose_missing`) and any other tag (`purpose_unknown`).
  - **Input normalization.** `normalizeInput` takes the dialect's wire input count, its cache classes and an inclusion contract. An excluded class is added to the inclusive total; an included one is subtracted for the uncached count. Cache-write TTL buckets are parts of `cacheWrite`: they fill a missing one, and a known one that disagrees with them is `unknown/inconsistent`. A non-zero class of unknown inclusion leaves the total and the uncached count `unknown/unresolved`. The raw counts and the contract come back unchanged as the raw mapping.
  - **Iterations.** `combineIterations` adds each excluded iteration once, by identity, and treats an unknown inclusion as unresolved.
  - **Provenance.** `usageProvenance` reads the provenance fields and each count's basis back from the record. None of them is derived from another.
  - **Segments.** `usageBreakdown` gives per-tier and per-source sums, each view with its residual. An estimated allocation stays `estimated`.
  - **Charges.** `usageCharge` gives an attempt's enforcement quantities: one model call, input, output and total tokens, unknown kept unknown. It has no strategy-step member for any purpose, compaction included. `purposeLines` keeps each purpose a separate line and counts each original charge once.
  - **Valuations.** `checkCost` checks the reported, estimated and billed valuations one by one and returns them untouched. It admits all-zero known spend only as `declared_free`, or as `served` naming a different original charge with a no-new-call proof whose records the cost record cites in `usage`. Anything else is `zero_spend_unproven`.
- **Timing** (`src/timing.ts`).
  - `TIMING_INTERVALS` names REQ-OBS-328's six intervals. A `TimingInterval` is two readings of one monotonic clock domain.
  - `intervalDuration` and `timingOf` keep each kind its own value. An absent kind is `missing`.
  - `elapsedTotal` sums only intervals that share a clock domain and are pairwise disjoint. Otherwise the total is `unknown/unsupported`, because C0 states no precedence rule for an exclusive partition.
- **Request provenance** (`src/model/requests.ts`).
  - `callMetadata` splits a call's request into two parts:
    - bounded metadata: `heniochos/model/call-params@1` with the stop count and the endpoint;
    - one captured-content `ContentInput` (T33's model, sealed from its first write, Q-48), holding the stop strings and any reasoning label outside the model's declared levels.
  - A value outside its schema bound is refused `metadata_out_of_bound`.
  - `captureReceipt` turns a raw receipt into captured content. `callTiming` maps a missing first chunk to `unknown`, never `0`.
- **Refusal codes.** The closed `ACCOUNTING_REFUSAL_CODES` lists every refusal code these functions return. A thrown violation carries its code as `contracts/<code>`, and a test keeps the list and the sources equal.
- **`budget`'s first slice.**
  - T34 is the first ticket to put anything in `budget`, so it creates `packages/budget` (0.1.0; its only peer is `contracts`). Its entry re-exports the functions unchanged.
  - The package carries T7's layout, the abort gate (no cancellable state) and a T34-slice kit: S2's adoption, purpose-checked calls with token totals that a run-end check holds non-numeric over unknown usage. It also carries the `examples/budget/usage.ts` adopter, because `arch-901` needs a kit and an adopter for a landed standalone-required part (T28's precedent).
  - The pure functions have nothing to construct, so S3's construction cases wait for T43. T34's kit cases are in `test/cases.ts`, and T43 adds them to its kit (D-T34-1).
- **Version.** The new `./model` functions name root types (`Value`, `Result`, `QuantityOf`, `UInt`, `ContentInput`) that are new internal declarations in that report, which the classifier sizes as major. So `contracts` moves 0.14.0 → 0.15.0, with every peer range, `CONTRACTS_MAJOR` and the reference-part literal (ADR-052). Eleven new exported types have admission records.

## Consequences

- `model` and `budget` cannot disagree on arithmetic, unknowns, purposes or provenance: there is one implementation, in `contracts`, and `budget` re-exports it unchanged.
- Golden vectors that binary floating point rounds (0.1 + 0.2, 1.10 × 3, 2^53 + 1, `toFixed(2)` of 2.675) are exact, with a hand-computed oracle (`test/fixtures/decimal-vectors.json`).
- **Throwing operations.** The typed binary operations throw on a broken precondition. A caller holding untrusted records first checks them (`checkMoney`, `checkDecimal`, `sumMoney`), or catches the `ContractViolation`.
- **The no-new-call proof.** It is passed beside the `CostRecord`, because T10's record has no slot for it. Binding the proof to records the cost record cites keeps it recoverable from the record, but the proof's own content (that the service path made no billable call) is the producer's evidence, checked by T35 and T59.
- **Steps.** No model call charges a strategy step. Steps are counted by step identity in the kernel (T51, T64). This is how "compaction without strategy steps" holds here.
- **The later slice.** REQ-OBS-302's output/reasoning-overlap clause is not built (A-18). `usageCharge` takes `output.total` as reported.

## Alternatives considered

- **A decimal library** (decimal.js, big.js). Refused: `contracts` admits TypeBox only, and a library's own rounding defaults would be implicit.
- **Binary floating point with a fixed scale.** Refused: it rounds the golden vectors, and it cannot hold 128-digit coefficients.
- **`Result` returns for the binary operations.** Rejected, because T10 declared `MoneyBinary`, `QuantityBinary` and `QuantityComparison` to return the value. Changing them would redeclare T10's types. The `Result` forms exist where untrusted input meets the arithmetic: `parseDecimal`, `checkDecimal`, `checkMoney`, the decimal operations and `sumMoney`.
- **Folding `missing` into `unknown`.** Rejected: the two states mean different things (never reported, against reported but untrustworthy), and T3 keeps them apart.
- **Adding a proof slot to `CostRecord`.** Rejected here: the record is T10's, and a required member would be a further breaking change. The slot is a question for T35's cost records.
- **Deferring `budget`'s re-export to T36.** Rejected: AC8 is T34's, and T28's precedent is that a part lands with its kit and adopter in its first ticket.

## Revisit trigger

Reopen this decision in any of these cases:
- A round admits FX conversion, or a second account currency.
- REQ-OBS-302's output/reasoning-overlap clause lands (C1).
- T35 or T59 need the no-new-call proof inside the `CostRecord`.
- A profile states a precedence rule that would let overlapping intervals partition a span.
- T43's kit gains a construction: it then adds `ACCOUNTING_CASES` to its scenarios (D-T34-1).
