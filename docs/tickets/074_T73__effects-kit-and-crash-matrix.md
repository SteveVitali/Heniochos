# T73 — Effects kit and crash matrix

- **Sequence:** 74 of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T20, T40, T41
- **Run:** `implement-spec spec=docs/tickets/074_T73__effects-kit-and-crash-matrix.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures

## Goal

Ship the `effects` conformance kit around the crash matrix (SD-077), which kills the process at each boundary of each effect class and adds mutants and a lease, fence and resume storm, run against the memory and SQLite stores and a hand-rolled `ledger` plus `effects` adoption; the fixture-layer SIGKILL acceptance on a shell and an edit; and the part's docs page with the adoption example, the class and delivery table and the matrix.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§5.2](../2_canonical_spec.md#s5-2): [REQ-POS-821](../2_canonical_spec.md#req-req-pos-821), [REQ-RUN-306](../2_canonical_spec.md#req-req-run-306), [REQ-RUN-343](../2_canonical_spec.md#req-req-run-343), [REQ-RUN-344](../2_canonical_spec.md#req-req-run-344), [REQ-RUN-360](../2_canonical_spec.md#req-req-run-360)
- **Spec sections:** [§5.2](../2_canonical_spec.md#s5-2) section text above its table (the `effects` part, its kit and its C0 slice).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - P7:694 (`docs/research/P7_ts_durable_runtimes.md`)
  - R3:1089, :1130, :1131, :1143 (`docs/design/R3_effect_transaction_model.md`)
  - R3 §3.5, the hand-rolled adoption example the docs page publishes (`docs/design/R3_effect_transaction_model.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`, and `§ Decomposition decisions` (the SR-11 record for REQ-POS-821).
- **Earlier tickets:** T8 (SD-080: effects and budget suites take ledger stores as devDependencies); T19 (SD-048: `StandaloneKit` and the stage runner); T20 (SD-049: fixture and oracle harnesses); T37 (SD-068: the `EffectGate` API and effect-state fold); T39 (SD-072: the recovery report and the class × state action table); T40 (recovery guards and run-close settlement); T41 (SD-073: the resumer API).

## In scope — deliverables

1. **The crash-matrix harness and oracle (SD-077).** Every executable boundary × effect-class cell with a SIGKILL at the boundary, the matrix's mutants, and the lease, fence and concurrent-resume storm tests, run against the memory and SQLite adapters and a hand-rolled adoption of `ledger` and `effects`; the oracle checking each cell's typed outcome against T39's action table, with no duplicate or reordered effect and an intact ledger after the storm. (REQ-RUN-343, REQ-POS-821)
2. **The hand-rolled adoption (kit stage S2).** A loop that adopts only `ledger` and `effects` through `begin`, `dispatch`, `settle`, `resolve`, `recover` and `run`, and receiving the guarantees REQ-RUN-306 lists for it (durable intents and markers, keys, typed unknowns, recovery by class, the lease). (REQ-RUN-306)
3. **SIGKILL acceptance on shell and edit (fixture layer).** A process harness killed during a fixture shell-class effect and during an edit-class effect, then resumed through T41's resumer, recording the typed outcomes the matrix gives for those cells; the same oracle T103 applies to the live leg. (REQ-RUN-344)
4. **The `effects` kit and docs page.** S0–S4 on T19's runner, and the docs page publishing the hand-rolled adoption example, the class and delivery table and the crash matrix. (REQ-RUN-360, REQ-RUN-306)

## Out of scope

- The `EffectGate`: T37. Recovery and its guards: T39, T40. The resumer: T41. Persisted waits: T42.
- The live SIGKILL leg on the reference agent: T103 (LV-02). The LV-11 pipeline: T1, T106.
- Later slices: `accept` and `inputRequired` (C1), the Postgres adapter (hand-off §5.1).
- The live closures: LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-11 (T106; T121), LV-13 (T119, 1b).

## Acceptance criteria

- [ ] AC1 — The matrix enumerates every executable boundary × class cell; with a SIGKILL at each boundary on memory, SQLite and the hand-rolled adoption, each cell's resumed outcome equals the action table's; every mutant is rejected; the storm leaves no duplicate or reordered effect and the ledger verifies. The PR records the SR-11 superseded clause (REQ-POS-821's re-run with the same key, which REQ-RUN-343 and REQ-RUN-314 restrict per class) with both ids. (REQ-RUN-343, REQ-POS-821) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A hand-rolled loop importing only `ledger` and `effects` (graph check: no kernel or composition import) receives each guarantee REQ-RUN-306 lists through the six methods, and passes the kit's S2 stage. (REQ-RUN-306) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Killed during a shell-class and during an edit-class effect fixture, the process resumes and records the typed outcome the matrix gives for each cell. (REQ-RUN-344) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The `effects` kit passes S0–S4; the docs page carries the adoption example, the class and delivery table and the crash matrix, and its snippets run against the kit's fixtures. (REQ-RUN-360, REQ-RUN-306) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-RUN-344 and REQ-POS-821 on LV-02 (T103 at GATE-LIVE-0; T121 at GATE-LIVE-1); the CI row REQ-RUN-343 on LV-11's CI-11a (T106; T121) and REQ-RUN-306 on LV-11's CI-11a at GATE-LIVE-1 (T121); REQ-RUN-360 on LV-13 against the packed tarballs (T119, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — ADR: SD-077. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-POS-821
REQ-RUN-306
REQ-RUN-343
REQ-RUN-344
REQ-RUN-360

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kit rule; a hand-rolled adoption with no kernel), **one ledger identity** (accepted, performed and stopped as separate facts; unknowns typed), **live-first acceptance** (the kit never closes a C0 row alone), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-077 Crash-matrix harness and oracle.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-080 (T8); SD-015 (T16); SD-048 (T19); SD-049 (T20); SD-068 (T37); SD-072 (T39); SD-073 (T41).
- **Anchors to re-confirm at build time:** R3:1089, :1130, :1131, :1143 (the row anchors); R3 §3.5; P7:694.
- **Kit:** the `effects` kit (S0–S4) and docs page are this ticket's.
- **Open questions and gaps:**
  - SR-11 (design governs): REQ-POS-821 against REQ-RUN-343 and REQ-RUN-314 (AC1).
  - No Amendment 1 condition serves these rows, and no open question withholds an AC.
