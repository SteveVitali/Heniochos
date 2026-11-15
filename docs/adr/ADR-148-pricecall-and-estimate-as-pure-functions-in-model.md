# ADR-148: `priceCall` and `estimate` as pure functions in `model`

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T35
- **Requirement ids:** REQ-KRN-306, REQ-KRN-307, REQ-KRN-308 (shared decision SD-082; consumers T43, T44, T45, T51, T64, T86; consumes SD-033 and SD-065)
- **Spec:** §6.1; K4 §3.5 rule 5 and §3.6 (K4:470–532); Amendment 1 §3.4.2 (HOST-01t, and REQ-KRN-306's binding to LV-10's unpriced-model seed); ADR-053 (the record types), ADR-146 (the exact arithmetic)

## Context

K4 sketched `CostRecord` with an `effective` member, a numeric `divergence` and K4's own unpriced reasons. T10 superseded those numbers with X1's converged record (ADR-053). That record keeps the reported, estimated and billed valuations as separate `Value<Money>` fields, with no `effective` and no `divergence` member, and its value states have no `price_expired` reason. SD-082 places `priceCall` and `estimate` in `model` as pure functions over T10's types. No real price may enter a committed table: the operator's rule for this ticket defers real values to the live legs.

## Decision

- **Content addresses.** `priceTableDigest` is the digest of a table's entries and `priceRecordDigest` that of one record. `checkPriceTable` refuses a table whose digest is not its entries' (`price_table_digest_mismatch`) and two records sharing a key and a `validFrom` (`price_table_ambiguous`).
- **Selection** (`selectPrice`). A record applies when its key matches the endpoint, the model and the routed upstream exactly, and the call's instant is in `[validFrom, validUntil)`. Instants compare at nanosecond precision. The latest valid record wins. When none is valid and one of the key's records has expired, the result is `price_expired`, never the stale rate. Otherwise it is `no_price_record`.
- **`priceCall`** builds T10's `CostRecord`, with the purpose and charge of the usage's attribution:
  - `reported` is the response's reported cost, when given.
  - `estimated` is the sum of per-component amounts: uncached input, cache reads, cache writes per TTL class, and output. Each amount is exact (T34) at the record's request-wide tier, the highest threshold the prompt exceeds, times the call's modifiers.
  - A modifier the record does not price, or a component it has no rate for, is `no_price_record`. Usage that is not known is `usage_unknown`. An expired or missing record is that reason.
  - In each of those cases the estimate is a typed `unknown`, and the reason is recorded as `unpriced:<reason>` in `coverage.missing`.
  - A record of kind `free` makes the call `declared_free`, with a derived zero. A zero sum for a new call is `unknown/suspect_zero`, never a zero cost, so `checkCost` (T34) always admits the record.
- **Effective cost and divergence are derived, never stored twice.**
  - `effectiveCost` reads K4 §3.5 rule 5 off the record: reported wins, then declared free, then the estimate, then `unpriced` with its reason.
  - `costDivergence` gives the exact difference and the relative divergence, rounded as the caller requests.
- **`estimate(req)`** returns T10's `CallEstimate`:
  - the input tokens from the caller's counter, or the default heuristic, which is UTF-8 bytes / 4 with an error bound up to the byte count, assuming no token is shorter than one byte;
  - the output cap;
  - a bound priced at the highest reachable tier for the largest reachable input count. The input side takes the highest input-side rate (input, cache read, any cache write), the output side the output cap at the output rate. A modifier the call does not fix takes its largest factor, and the bound is rounded up.
  - Otherwise the cost is `unpriced` or `free`.
- **No real price ships.** The tests and kit cases use fictitious, test-only tables. The real Claude Haiku 5.5 table is D-T35-3's.

## Consequences

- T43's admission and T64's run admission price through these functions, and `refused/budget_unpriced` follows from an `unpriced` estimate (K4:532).
- HOST-01t's host step calls `priceCall` over the run's recorded usage with a seeded expired record, and LV-10's unpriced-model seed reaches the `no_price_record` path. Both are public.
- The heuristic's error bound is an assumption, recorded here. T3's estimator policy, or a provider count, replaces it through `inputTokens`.

## Alternatives considered

- **Add `effective` and `divergence` to T10's `CostRecord`.** They would be a second storage of facts the record already holds, and a change to T10's shape. Derivation keeps one source.
- **A default zero, or the latest stale rate, for an expired record.** REQ-KRN-307 forbids both.
- **Round every component to a currency quantum.** That rounds without a request (ADR-146). Amounts stay exact, and only a non-terminating quotient is rounded, at scale 18 with the rule's reference recorded.

## Revisit trigger

T36's meter needs the effective cost on the record itself. Other triggers: T43 or T64 needs a different bound rule; a tier keyed on something other than prompt tokens appears; or a live leg's real price table needs a modifier kind this does not price.
