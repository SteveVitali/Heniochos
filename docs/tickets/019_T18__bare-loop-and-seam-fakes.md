# T18 — Bare loop and seam fakes

- **Sequence:** 19 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T8, T12
- **Run:** `implement-spec spec=docs/tickets/019_T18__bare-loop-and-seam-fakes.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 900 changed lines excl. generated/fixtures

## Goal

Give `testkit` the shared, framework-free bare loop of about 100 lines, with no kernel and no `compose`, and in-memory fakes of the seams a part is adopted through (`EventSink`/`LedgerReader`, `ModelClient`, `ExecHandle`, `DecisionPoint`, `BudgetMeter`, `Scorer`). The loop is the reference adopter every standalone-required kit runs against, and the proof that a part is a plain library taking its seams and typed config through its constructor.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.2](../2_canonical_spec.md#s4-2): [REQ-KRN-200](../2_canonical_spec.md#req-req-krn-200), [REQ-POS-1305](../2_canonical_spec.md#req-req-pos-1305)
- **Spec sections:** [§2.3](../2_canonical_spec.md#s2-3) (the standalone-required set, adoption stories and the kit rule); [§4.4](../2_canonical_spec.md#s4-4) section text above its table (kits; the hand-rolled loop as reference adopter); [§4.2](../2_canonical_spec.md#s4-2) section text above its table.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K7:1288 (`docs/design/K7_composition_definitions.md`)
  - P11:693 (`docs/research/P11_eleven_system_study.md`)
  - K7 Part K7-D the standalone-adoption conformance test, K7:934–1100 (`docs/design/K7_composition_definitions.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1, T2, T3 (layout, conventions, schemas); T8 (graph rules: the loop imports no composition); T9 (SD-031 run seam types); T10 (SD-034 `ExecHandle`, the `BudgetMeter` seam); T11 (`DecisionPoint`); T12 (`ModelClient`, `Scorer`); T16 (SD-015 the package `license` field).

## In scope — deliverables

1. **The bare loop (SD-047).** A framework-free loop of about 100 lines in `testkit` that drives a part through its `contracts` seams only, with no kernel, `compose` or composition module loaded; it is the reference adopter for the standalone-required kits and for the `context` kit. (REQ-POS-1305, REQ-KRN-200)
2. **Seam fakes (SD-047).** In-memory fakes of `EventSink`/`LedgerReader`, `ModelClient`, `ExecHandle`, `DecisionPoint`, `BudgetMeter` and `Scorer`, each typed by its `contracts` declaration and created by the factory convention, deterministic under injected clock, ids and randomness.
3. **Plain-library adoption check.** A reusable check that a part under test is constructed from its seam objects and typed config alone, with none of the five lookup kinds REQ-KRN-200 forbids, so a hand-rolled loop can adopt it. (REQ-KRN-200)
4. **Testkit docs-page section** for the bare loop and fakes (the page itself is T19's).

## Out of scope

- `StandaloneKit`, `ConformanceReport`, `runStandalone` and the stage runner: T19. Evidence vocabulary: T17. Fixtures, oracles and the timing record: T20.
- Each part's kit and smallest adopter: that part's ticket, using this loop.
- Real seam implementations: ledger (T23–T25), model (T44, T45), sandbox (T46, T61), authority (T49, T55), budget (T36), evals (T91, T92).
- The live closures: REQ-KRN-200 on LV-09 (T118, 1b); REQ-POS-1305 on LV-11 CI-11a (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1).

## Acceptance criteria

- [ ] AC1 — The bare loop is at most about 100 lines (measured and recorded in the PR), imports only `contracts` and the fakes, and T8's gate confirms no kernel, `compose` or composition module is in its import graph or loaded at run time (asserted by a module-load probe). (REQ-POS-1305) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The loop runs a synthetic part end to end over the six fakes and produces a deterministic transcript under an injected clock, ids and randomness (golden test). (REQ-POS-1305) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Each fake satisfies its `contracts` type (type test) and its documented contract cases (an append returns a position, a reader reads it back, a decision point returns a typed decision, a meter refuses past a limit, a scorer returns an outcome including `not-scorable`). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The adoption check passes a part built from seams and config alone and fails each injected fixture that reads an environment variable, a global, a registry, a container or a context object at construction. (REQ-KRN-200) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-200 on LV-09 at GATE-LIVE-1 (T118, 1b), adopting parts from tarballs; REQ-POS-1305 on LV-11 CI-11a over the composed build (T106; T121), where every standalone-required kit runs against this loop. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — The testkit docs-page section for the loop and fakes is written, with a compiled example. ADR: SD-047. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-200
REQ-POS-1305

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the standalone-required set; the smallest adopter with no kernel; factories with no import side effects), **live-first acceptance** (kits alone never close a C0 row), **one ledger identity**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (recorded in an ADR): SD-047 the bare loop and seam fakes.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-031 (T9); SD-034 (T10); SD-015 (T16).
- **Anchors to re-confirm at build time:** K7:1288; P11:693; K7 Part K7-D.
- **Open questions and gaps:** none touch this ticket.
