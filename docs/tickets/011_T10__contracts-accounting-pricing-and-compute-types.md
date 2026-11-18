# T10 — contracts accounting, pricing and compute types

- **Sequence:** 11 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T9
- **Run:** `implement-spec spec=docs/tickets/011_T10__contracts-accounting-pricing-and-compute-types.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 880 changed lines excl. generated/fixtures

## Goal

Declare in `contracts` the accounting, pricing and compute types that budget, model, sandbox and the kernel exchange without importing one another: `Value<T>` (unknown, never zero), exact `Quantity`/`Decimal`/`Money`, the one `UsageRecord` plus `CostRecord`, `PriceRecord`/`PriceTable`, `CallEstimate`, `ModelCapabilities`, the `BudgetMeter` seam, `ExecHandle` with its capability record, and the spawn-environment contract and `PlacementCredentials` type parts. Types and pure helpers only; C0 slices only.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.1](../2_canonical_spec.md#s4-1): [REQ-ARCH-212](../2_canonical_spec.md#req-req-arch-212)
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-157](../2_canonical_spec.md#req-req-dx-157)
- **Spec sections:** [§4.1](../2_canonical_spec.md#s4-1) responsibility paragraph (the `BudgetMeter` and `ExecHandle` seams; the `compute` subpath); [§2.5](../2_canonical_spec.md#s2-5) (unknown is typed, never zero); [§5.3](../2_canonical_spec.md#s5-3) section text above its table (what `budget` consumes); [§7.1](../2_canonical_spec.md#s7-1) section text above its table (what `sandbox` implements behind `ExecHandle`).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - U1:1405 (`docs/design/U1_sdk_packages.md`)
  - X1:173, :886 (`docs/design/X1_ontology_convergence.md`)
  - X1 §6 accounting and bounded closure, X1:339–423 (`docs/design/X1_ontology_convergence.md`)
  - T3 §3.2 canonical types and §3.4 dimension algebra, T3:119–194; T3 §4.2 conservation, T3:251–262 (`docs/design/T3_accounting_budgets.md`)
  - S4 `PlacementCredentials`, S4:381–396 (`docs/design/S4_credentials_egress.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001, SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-026); T6 (the declaration census AC4 runs); T8 (the package-rule gate AC5 runs); T9 (the run seam and effect lifecycle types these reference).

## In scope — deliverables

1. **Accounting and pricing types (SD-033).** `Value<T>` with an explicit unknown that is never zero; exact `Quantity`, `Decimal` and `Money` types over the complete T3 unit dimensions (declarations only: the exact arithmetic and the unknown-propagating `Value<T>` fold are T34's, SD-065); the original charge identity; the conserved atomic cursor and reservation-transfer types; held exposure and the all-in-flight bound as typed values; one `UsageRecord` (K4's) serving model calls and hosted participants, with `CostRecord`, `PriceRecord`/`PriceTable`, `CallEstimate` and `ModelCapabilities`; the `BudgetMeter` seam. The execution envelope itself is T13's. (REQ-ARCH-212, REQ-DX-157)
2. **Naming rulings kept.** `Mediation` with its three values as X1 XR-04 ruled, and `Cell` in `contracts` naming the experiment cell only. (REQ-DX-157)
3. **Compute types (SD-034, SD-176).** `ExecHandle` and the capability-record type; the spawn-environment contract's type part (explicit allowlist with recorded names, the merge point for `PlacementCredentials.env`, the guard-hook signature) and the `PlacementCredentials` type. Implementations are the sandbox's, broker's and keystore's.

## Out of scope

- Canonical accounting semantics (the pure arithmetic and canonical values), including the exact `Decimal`/`Money` arithmetic and the unknown-propagating `Value<T>` fold: T34 (SD-065), which implements them over these types. Price tables, records and `priceCall`: T35. `BudgetMeter` and the accounting journal: T36.
- The execution envelope, `BudgetVector` and `RetryPolicy`: T13.
- `ExecHandle` implementations and the spawn-env allowlist runtime: T46, T61. `SecretRef`, bindings, the placeholder format and broker types: T60. Keystore custody spawn: T32.
- The `SandboxProfile` shape and `DecisionPoint`: T11.
- The later slices (C1, C2) of REQ-ARCH-212.
- The live closures: LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-01 (T101, three cases; T121, all cases).

## Acceptance criteria

- [ ] AC1 — `Value<T>` distinguishes unknown from zero at the type level: unknown is its own variant, not assignable to or from a number (type test), and a schema check rejects an unknown serialized as `0`. The unknown-propagating fold is T34's and is tested there (T34 AC1). (REQ-ARCH-212) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `Quantity`, `Decimal` and `Money` are typed by T3 dimension: adding or comparing quantities of different dimensions does not type-check (type test). The exact arithmetic REQ-ARCH-212 names, with its golden vectors and its runtime dimension guard, is T34's and is tested there (T34 AC2). (REQ-ARCH-212) *(deterministic · layer: fixture-verified)*
- [ ] AC2a — REQ-ARCH-212's exact-arithmetic clause is recorded as tested by T34 (T34 AC2), not here: the PR and the `BUILD_INDEX.md` row record it, and at close a `DEFERRALS.md` row is opened for it, owed to T34, which T34 closes. (REQ-ARCH-212) *(agentic · layer: engineered)*
- [ ] AC3 — A charge carries its original charge identity through a transfer; a reservation-transfer fixture conserves the total; a held-exposure and all-in-flight fixture validates against its schema. (REQ-ARCH-212) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — One `UsageRecord` type is used by a model-call fixture and a hosted-participant fixture; T6's census finds no second declaration; `Mediation` has exactly the three ruled values; `Cell` is declared only for the experiment cell. (REQ-DX-157) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `ExecHandle`, the capability record, the spawn-environment contract and `PlacementCredentials` have one TypeBox source each, generated schemas, and sit in the `compute` subpath; none imports an implementation package (T8's gate). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — These types join the `contracts` S0 cases. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-212 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-DX-157 on LV-01 (T101, three cases; T121, all cases). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-212
REQ-DX-157

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (unknown is typed, never fabricated or zero), **library of parts** (seams in `contracts`, no cross-part import), **secrets** (credential types carry references, never values), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-033 accounting and pricing types, declarations only (the envelope is T13's; the exact arithmetic and the unknown-propagating fold are T34's, implemented over these types); SD-034 `ExecHandle` and capability-record types; SD-176 the spawn-environment contract and `PlacementCredentials` types.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3).
- **Anchors to re-confirm at build time:** X1:886, X1:173 (XR-04); U1:1405; T3 §3–§4; S4:381–396.
- **Open questions and gaps:**
  - Gap MAP-MC R6 (settled by REQ-ARCH-113): `ExecHandle` is declared here and the `SandboxProfile` shape in T11, both before every compute and authority consumer (T46–T49, T56, T59, T61).
  - No open question touches this ticket.
