# ADR-053: The accounting and pricing types, declared in `contracts`: Value, Quantity, Money, the funding records, BudgetMeter, UsageRecord and the price records

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T10
- **Requirement ids:** REQ-ARCH-212, REQ-DX-157 (shared decision SD-033); closes the work of D-T3-4 and D-T9-6
- **Spec:** §4.1 (REQ-ARCH-212; the `BudgetMeter` seam), §2.5 (unknown is typed, never zero), §5.3, §12.6 (REQ-DX-157); X1 §6 (X1:339–423), X1:30–58, :173 (XR-04), :715–727, :886; T3 §3.2–§3.4 (T3:119–194), §4.1–§4.2 (T3:218–262); U1 §3.5 (U1:333–357), §5.8 (U1:750–766), U1:1405; K4 §3.6–§3.7 (K4:508–549)

## Context

`budget`, `model`, `sandbox`, the kernel and hosting adapters exchange usage, cost, prices, funding and reservations, but none may import another. REQ-ARCH-212 asks for:
- the complete T3 dimensions, with exact amounts;
- one original identity per charge;
- a conserved atomic cursor and reservation transfer;
- held exposure and the all-in-flight bound.

REQ-DX-157 asks for three things:
- one `UsageRecord`, K4's, for model calls and hosted participants;
- `Mediation` with its three XR-04 values;
- `Cell` naming only the experiment cell.

T10 declares these types only. The exact arithmetic and the unknown-propagating fold are T34's (SD-065), the meter and journal T36's, and pricing T35's.

The notes do not quite agree. T3 names the three-state value `Value<T>`. X1's homonym ruling (XR-19) spells the accounting member `Quantity`. T3's `heniochos/accounting/quantity@1` already holds X1's `Quantity<UInt>` at its minimal shape (D-T3-4). K4's records use binary numbers, which T3's exact values supersede (X1 §6).

## Decision

- **`Value<T>` and `Quantity`.**
  - `Value<T>` is T3's generic three-state value: `known` with a basis, or `missing` / `unknown` with a reason and no value; each state carries its evidence.
  - JSON Schema has no type parameters, so `Value<T>` is declared by hand in `src/accounting.ts`, as `ScopedId<K>` is. Each instance in a record has one TypeBox source, and type tests bind the generic to those instances.
  - `accounting.Quantity` keeps its T3 id and gains its full shape: an exact amount of one dimension. The record states its `dimension`. A known amount is a `UInt` of the dimension's unit, or a `Money` for the money dimension.
  - T34's runtime guard can therefore refuse a cross-dimension operation. The envelope's `resource` attribute, which nests `Quantity`, changes with it.
- **Dimensions.**
  - `RESOURCE_DIMENSIONS` is T3 §3.4's table, 24 dimensions with their units. It includes `storage_byte_ms` (T3's storage byte-time) and `wall_ms` (the turn, run and goal wall time).
  - A deadline is an `Instant`, not a quantity.
  - Each dimension's kind and its combination and narrowing law belong to `budget` (REQ-OBS-316, T36).
- **The type-level rule.**
  - `QuantityOf<D>` narrows `Quantity` to one dimension, and `MoneyIn<C>` narrows `Money` to one currency.
  - `QuantityBinary`, `QuantityComparison` and `MoneyBinary` are the operand rule T34 implements: the second operand is typed `NoInfer` of the first. Adding tokens to calls, money to tokens, or dollars to euros does not type-check.
  - `Decimal` is the dimensionless exact scalar: a signed coefficient of at most 128 digits, with no leading or negative zero, and a scale from 0 to 18. Its dimension is the one on the `Quantity` or `Money` that carries it.
- **Identities (root).**
  - `AccountRef` is X1's `ScopedId<'budget-account'>` and `ChargeRef` its `ScopedId<'charge'>`. `UInt`, `Decimal`, `Money` and `ResourceDimension` sit beside them.
  - `ClosureProfile.protected.work` is now a required `AccountRef` under the same `heniochos/closure-profile@1` (X1 §13.1; ADR-050's handoff).
- **Funding and the seam (`./run`, U1 §3.5).**
  - `AccountVector` is an exact amount per account key: a count dimension, or `money:<currency>` in the account's quantum.
  - The records are `ChargeIdentity` (the original charge, minted at its run event), `ChargePosting`, `ReservationTransfer`, `FundingState`, `AccountingCursor`, `AccountingAdvance`, `HeldExposure`, `InFlightBound`, `ReservationRequest`, `ReservationSettlement` and `ChargeCorrection`.
  - A posting funded through a transfer has no slot for a second identity.
  - A transfer rebinds one reservation for one target run and binding.
  - An advance states the cursor move, the consumption and the overrun as one record, so they commit together.
  - The bound lists every held exposure beside its tariff, retry and closure terms.
  - `BudgetMeter` follows T3 §4.1 under T2's conventions: `reserve`, `transfer`, `account`, `correct`, `settle`, `view` and `exposure`. Each mutation takes its own `OperationRef` and resolves to X1's `ControlOutcome`, so a lost reply is looked up, never repeated. `correct` refuses at C0 (REQ-OBS-310).
- **`Mediation` (`./run`, U1 §3.5).** It is the closed origin set `mediated | reported | reconstructed` (`heniochos/mediation@1`). The detection mechanism, per-rule placement grade, evidence layer and caveats form the evidence record, which is T11's (REQ-ARCH-203). That record carries this origin, and T11 adds it to the envelope as `evidence` (D-T5-5). There is no scalar safety grade.
- **`Cell`.** The glossary's `cell` is the experiment cell, and its contract type is T3's `ExperimentCell` (XR-19). T10 adds no bare `Cell`. A test holds that any later `Cell` export would have to be the experiment cell's signature.
- **The model records (`./model`, a new entry point, U1 §3.5).**
  - `UsageRecord` is K4's `heniochos/usage@1` as X1 converged it. The base observation stays orthogonal to channel, source class, scope, accumulation and coverage. Attribution is a discriminated `attempt` (it posts to its own original charge only) or `aggregate` (evidence only). The fixtures cover a native model call and a hosted participant's session.
  - `CostRecord` keeps reported, estimated and billed valuations as separate `Value<Money>` fields. A `served` cost names the charge that paid for it.
  - `PriceRecord` (`heniochos/price@1`) and `PriceTable` (`heniochos/prices@1`) keep K4's keys, tiers, cache-write rates, modifiers, source and validity. Their rates are exact `Decimal`s in one currency per `denominator` tokens.
  - `CallEstimate` states exact tokens with a method and error bound, the output cap, and a cost that is `bounded`, `unpriced` or `free`.
  - `ModelCapabilities` is K4 §3.7 with U1 §5.8's additions. Each fact is a value or `unknown`, never guessed.
  - `ModelRef` and `UsagePurpose` (X1's purposes) are declared here because those records need them. T12's `ModelClient` reuses them.
- **Schema size.** Inlining the evidence reference into every value state took `usage.1.json` and `cost.1.json` past 1.5 MB each. Those two schemas now name their repeated parts once, as local `$defs`, which the one engine resolves. Their public types are derived from the same builders over the inline parts, so the types are the plain structural ones. The schemas are 62 KB and 148 KB.
- **Version.** These additions ride T10's 0.1.0 bump (ADR-052), which the two same-id extensions require.

## Consequences

- T34 implements the arithmetic and the fold over these types and closes D-T10-1. T35 implements pricing over the price records, T36 the meter over `BudgetMeter`, and T43 the admission bound over `InFlightBound`. None of them declares a second shape (T6's census).
- Every event producer that states a `resource` attribute now writes each quantity's `dimension`.
- The `resource` attribute's key and a quantity's `dimension` can disagree in a record; the schema cannot relate a key to a value. Producers keep them equal.
- `PriceComponent` drops K4's free-text `unit`: its quantity's dimension states the unit.

## Alternatives considered

- **`Quantity` as only the three-state wrapper (X1's generic), with dimensions elsewhere.** Dimension typing would then need a second, parallel quantity type, which D-T3-4 forbids.
- **A schema per `Value<T>` instance (`value-uint@1`, `value-money@1`).** Two ids for one generic concept, and no single declaration site for the generic.
- **A bare `Cell` alias of `ExperimentCell`.** A second name for one entity, which XR-19's namespacing removed.
- **Cross-document `$ref` to the registered `record-ref@1`.** The engine resolves references within one document only.

## Revisit trigger

T34 needs an operand rule this does not state. Other triggers: a new resource dimension (an additive vocabulary value); T11's evidence record lands and the envelope takes it; a C1 slice adds child or controller inclusion postings; or a schema compatibility checker lands that can judge the `$defs` form.
