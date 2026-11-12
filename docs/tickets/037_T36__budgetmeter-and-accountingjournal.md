# T36 — BudgetMeter and AccountingJournal

- **Sequence:** 37 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T34
- **Run:** `implement-spec spec=docs/tickets/037_T36__budgetmeter-and-accountingjournal.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Give `budget` its two core seams for a single C0 run: the `BudgetMeter`, which reserves before any external dispatch and conserves a finite account under compare-and-set, and the `AccountingJournal`, with a memory journal and a ledger-backed journal on the accounting control stream. The meter keeps uncertain costs held until reconciliation, protects closure capacity, and exposes one public accounting projection. The corrections, carve-restore and post-terminal accounting rows are built only to their C0 refusal or unexercised slice.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.3](../2_canonical_spec.md#s5-3): [REQ-OBS-306](../2_canonical_spec.md#req-req-obs-306), [REQ-OBS-308](../2_canonical_spec.md#req-req-obs-308), [REQ-OBS-310](../2_canonical_spec.md#req-req-obs-310), [REQ-OBS-311](../2_canonical_spec.md#req-req-obs-311), [REQ-OBS-316](../2_canonical_spec.md#req-req-obs-316), [REQ-OBS-322](../2_canonical_spec.md#req-req-obs-322), [REQ-OBS-323](../2_canonical_spec.md#req-req-obs-323), [REQ-OBS-324](../2_canonical_spec.md#req-req-obs-324), [REQ-OBS-325](../2_canonical_spec.md#req-req-obs-325), [REQ-OBS-327](../2_canonical_spec.md#req-req-obs-327)
- **Spec sections:** [§5.3](../2_canonical_spec.md#s5-3) section text above its table (responsibility and boundary, standalone adoption, tiers, the normative T3 anchors); [§2.6](../2_canonical_spec.md#s2-6) (streams and the one-transaction store).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - T3:584, :586, :588, :589, :594, :600, :601, :602, :603, :605 (`docs/design/T3_accounting_budgets.md`)
  - T3 Part T3-B, funding accounts, transfers and corrections: T3:220, :273, :295; T3 Part T3-C, admission, independent leases and protected closure: T3:353; T3:426 (evidence readouts and limits) (`docs/design/T3_accounting_budgets.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T10 (SD-033: `Value<T>`, `Decimal`/`Money`, `UsageRecord`/`CostRecord` types); T23 (SD-057: StoreScope, streams, the one-transaction multi-stream commit); T34 (SD-065: the canonical accounting functions in `contracts`).

## In scope — deliverables

1. **`BudgetMeter` reservation and balances (SD-066).** This implements T10's `BudgetMeter` seam type, declared in `contracts` (SD-033); any change to its API goes through that declaration, and no second `BudgetMeter` type is declared here. Reserve every required additive resource, and the closure vector, durably before any external dispatch; expose the four balances with overrun explicit; declare each resource dimension with its kind and its own combination and narrowing law. (REQ-OBS-306, REQ-OBS-316)
2. **Account compare-and-set.** The run account's `accountedThrough` and account version advanced only by atomic compare-and-set carrying a source-range receipt and the balance transfer; gaps refused; duplicate ranges applied once. C0 single-run slice only. (REQ-OBS-308)
3. **Uncertain-cost retention.** Uncertain costs (abort, crash, lost receipt, erased evidence, inbox expiry) held until authoritative reconciliation; only proved-unused disjoint capacity released. C0 slice only. (REQ-OBS-322)
4. **Journal limits and protected closure.** Public journal limits and the canonical schema and serializer maxima required before an atomic-closure claim is admitted; independently sized failure, skip, hold and release capacity kept apart from normal work; oversized post-dispatch results closed by bounded authoritative references, never by re-running a producer. (REQ-OBS-324, REQ-OBS-325)
5. **The public accounting projection.** One projection carrying the fields REQ-OBS-327 lists, over the C0 single-run scope. (REQ-OBS-327)
6. **C0 refusal slices.** Correction vectors, carve restore and the post-terminal accounting stream each refused with a typed reason at C0 (or left as an unexercised path), with fixtures proving the refusal; no partial implementation of their later slices. (REQ-OBS-310, REQ-OBS-311, REQ-OBS-323)
7. **Journals (SD-066).** A memory journal and a ledger-backed journal on the accounting control stream, both behind the `AccountingJournal` capabilities, with a parity suite; the placement of the ledger-backed adapter against `contracts` seams, recorded in an ADR (gap MAP-RUN G-12). Budget kit cases for T43's kit.

## Out of scope

- The canonical accounting values and functions: T34. Model usage, cost and pricing records: T35.
- The admission bound, estimator labels, residual exposure, the USD ceiling, broker leases, the ExecutionGuard, envelope profiles, and the budget kit and docs page: T43.
- In-doubt recovery and run-close settlement that consume the retention rules: T39, T40. Persisted waits: T42. The broker's lease gate: T59. Kernel budget enforcement: T64.
- Later slices: child and controller carves and transfers (C1), goals (C2), and the C1 and C2 slices of REQ-OBS-308, -311, -322, -323, -324 and -327 as their source notes state (hand-off §5.1).
- The live closures: LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-02 (T103; T121), LV-01 (T101; T121), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — Against a fake dispatcher, no dispatch is observable before its reservation has committed (a fixture reorders the two and fails); the four balances are exposed and an overrun is reported as overrun, never clamped. (REQ-OBS-306) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Every C0 dimension is declared with one of the four kinds, and a property test per kind checks its combination and narrowing law. (REQ-OBS-316) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Two concurrent account updates: exactly one compare-and-set wins and the loser retries on the new version; a non-contiguous source range is refused; the same range twice changes the balance once. (REQ-OBS-308) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — For each uncertain-cost cause in deliverable 3 a fixture keeps the held amount until a reconciliation record arrives; capacity is released only when the record proves it unused and disjoint. (REQ-OBS-322) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — An atomic-closure claim is refused with a typed reason when journal limits or the schema and serializer maxima are absent; with them present it is admitted. (REQ-OBS-324) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Normal work cannot draw on the protected closure capacity; an oversized post-dispatch result is closed by a bounded reference and its producer is not called again (call-count assertion). (REQ-OBS-325) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The public projection returns every REQ-OBS-327 field, unknown values typed as unknown (never zero), and inclusive and exclusive scopes disjoint (snapshot plus property test). (REQ-OBS-327) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — A correction vector, a carve restore and a post-terminal accounting write are each refused with a typed reason at C0; no later-slice path exists. These NONE (later) rows close at fixture-verified in round 1 and are listed as not live-verified. (REQ-OBS-310, REQ-OBS-311, REQ-OBS-323) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The memory and ledger-backed journals pass one parity suite; the ledger-backed journal writes only to the accounting control stream, in the same transaction as the run records it accounts for. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-OBS-306, -308, -316 and -325 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-OBS-322 on LV-02 (T103; T121); REQ-OBS-327 on LV-01 (T101; T121); the CI row REQ-OBS-324 on LV-11 (T106; T121), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC11 — Amendment 1 condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-OBS-308 is observed on LV-10 by INJ-10s (a duplicated and an out-of-order source-range receipt). This ticket's AC3 fixtures cover the same branches, so the leg evidence binds back to them. The live condition itself is owed to T105 and T121 and recorded by this contract's leg-closure record AC. (REQ-OBS-308) *(deterministic · layer: fixture-verified)*
- [ ] AC12 — ADR: SD-066, including the ledger-backed journal placement (gap MAP-RUN G-12). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-OBS-306
REQ-OBS-308
REQ-OBS-310
REQ-OBS-311
REQ-OBS-316
REQ-OBS-322
REQ-OBS-323
REQ-OBS-324
REQ-OBS-325
REQ-OBS-327

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (the journal is a stream of the run's store, never a second source of truth; unknown is typed), **library of parts** (`budget` is standalone-required and imports only `contracts`), **live-first acceptance**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-066 the `BudgetMeter` implementation of T10's seam type (API changes go through T10's declaration in `contracts`), AccountingJournal capabilities, accounting control stream; ledger-backed journal placement (ADR).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-033 (T10, including the `BudgetMeter` seam type implemented here); SD-015 (T16); SD-057 (T23); SD-065 (T34).
- **Anchors to re-confirm at build time:** T3:584–605 (the row anchors); T3:220–250 (`BudgetMeter`, `AccountingJournal`); T3:353 (protected closure).
- **Open questions and gaps:**
  - Gap MAP-RUN G-12 (class 2): the ledger-backed journal placement against `contracts` seams; ADR here.
  - OQ-02 (answered, Mixed): REQ-OBS-308's LV-10 condition is now defined by Amendment 1 as INJ-10s (AC11); nothing in this ticket is withheld.
