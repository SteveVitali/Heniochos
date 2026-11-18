# ADR-114: Encode before hash in the ledger: large integers and non-finite numbers

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T23
- **Requirement ids:** REQ-RUN-203, REQ-RUN-100; supports REQ-DX-158 and REQ-RUN-230 (gap MAP-RUN G-1)
- **Spec:** §5.1; R2 F14, §10(b), deviation D12; ADR-025; T10's `Decimal` (ADR-053)

## Context

`canonicalize` (T3, ADR-025) refuses any value outside I-JSON: an integer at or past 2^53 in magnitude, a non-finite number or a bigint. It never rounds. ADR-025 left the large-integer layering to each owner and asked this ticket to record the ledger's. R2 F14 says integers above 2^53 − 1 and non-finite numbers must be encoded as strings before hashing, and R2's deviation D12 keeps positions as numbers below 2^53. Spec §2.5 adds "typed refusal over silent degradation".

## Decision

- **What the ledger hashes.** A record is hashed only after the ledger has built it from validated parts. Its own numbers are safe integers: positions, fences and epochs are bounded at `Number.MAX_SAFE_INTEGER` by their schemas. An append that would allocate a position past 2^53 − 1 is refused (`position_exhausted`). Every other member, the body included, is I-JSON, so `canonicalize` cannot refuse a record the ledger builds. A refusal there is reported as `record_not_canonical` and never thrown.
- **Who encodes.** A producer encodes a value that is not I-JSON before it appends. A quantity past 2^53 − 1 is a decimal string, T10's `Decimal`. An absent or unknown value is `unknown` (`Value<T>`), never a non-finite number or zero. The ledger never converts a producer's number. A body holding an unsafe integer, a non-finite number or a bigint is refused at append (`envelope_invalid`, T21's `payload_not_json`) and writes nothing.
- **Evidence.** The conformance case `hashes-only-encoded-values` refuses 2^53, `NaN`, `Infinity` and a bigint without writing. It commits a decimal string unchanged, and recomputes every record's hash from its canonical form.

## Consequences

- The chain is reproducible from the stored records alone, on every store. T24's `verify` relies on that.
- A producer that meets a refusal learns the encoding rule from it, and nothing is ever silently rounded or turned into a string.

## Alternatives considered

- **The ledger rewriting unsafe numbers into strings.** A reader would get back a different type from the one appended. That is silent coercion, which §2.5 rules out.
- **Hashing a non-canonical serialization.** Two stores, or two runtimes, could disagree on a record's hash.
- **bigint positions** (A3, K1). R2's deviation D12 keeps numbers. REQ-RUN-248's budgets keep a run far below 2^53 events.

## Revisit trigger

- A kind needs an exact non-finite value.
- `contracts` adds a canonical encoding for bigint.
- A run approaches 2^53 events.
