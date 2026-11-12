# T67 — Assembly budgets, needs and notices

- **Sequence:** 68 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T66
- **Run:** `implement-spec spec=docs/tickets/068_T67__assembly-budgets-needs-and-notices.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 480 changed lines excl. generated/fixtures

## Goal

Complete the `context` assembler's budget half on top of T66's tiers and `AssemblyRecord`: per-assembly token accounting with its estimate method and bound, static-tier budgets and the static-prefix admission check, which now **refuses** with no warn branch (Amendment 1, A-09), the four `ContextNeed` renderings, and the deterministic remaining-budget notice that is the model's only view of the execution envelope. This is MAP-HAR HAR-7's named fallback split ("assembly budgets, needs and notices").

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.1](../2_canonical_spec.md#s9-1): [REQ-KRN-508](../2_canonical_spec.md#req-req-krn-508), [REQ-KRN-509](../2_canonical_spec.md#req-req-krn-509), [REQ-KRN-510](../2_canonical_spec.md#req-req-krn-510), [REQ-KRN-511](../2_canonical_spec.md#req-req-krn-511)
- **Spec sections:** [§9.1](../2_canonical_spec.md#s9-1) section text above its table (the `context` part and its C0 slice).
- **Amendment record:** `docs/2_canonical_spec_artifacts/a1-amendment-record.md` entries R32b and R32a (A-09, REQ-KRN-509 refuses; operator answer OQ-03 item 4).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - K2:1386, :1387, :1388, :1389 (`docs/design/K2_context_compaction.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T13 (SD-179: `AssemblyRecord` and segment metadata types); T66 (SD-133: the assembler implementation this ticket extends); T53 (SD-198: the static-prefix × max-iterations consistency helper, which this ticket's refusal calls).

## In scope — deliverables

1. **Token accounting and static-tier budgets.** Per-tier and per-source token counts on every assembly, with the estimate method and its error bound recorded in T66's `AssemblyRecord`; declared budgets on the static tiers, enforced at compile or admission with a typed refusal on breach. (REQ-KRN-508)
2. **Static-prefix admission (A-09).** The static-prefix size reported at admission, and the typed admission refusal REQ-KRN-509 requires, decided by calling T53's static-prefix × max-iterations consistency helper (SD-198) with the step or call ceiling and the input-token ceiling; no second implementation of the check here. The amended row has no warn branch. (REQ-KRN-509)
3. **`ContextNeed`.** The four values and their renderings, with `metadata_only` emitting a descriptor of history spans and handles with bounded previews in place of content; C0 slice only. (REQ-KRN-510)
4. **The budget notice.** The `budget` notice provider: on the `budget` part's warning event it renders a deterministic remaining-budget notice in the volatile tier, and no other execution-envelope fact reaches the model. (REQ-KRN-511)
5. **Context kit cases.** Fixture cases for 1–4, written so T76's `context` kit (S0–S4) runs them. (REQ-KRN-508, REQ-KRN-509, REQ-KRN-510, REQ-KRN-511)

## Out of scope

- The tiers, `AssemblyRecord`, segments, cache boundaries, lookback guard and chunk reuse: T66. Context events, epochs and handles: T52. The instruction manifest, REQ-SCOPE-309's static-asset cap check and the one consistency helper (SD-198), which this ticket calls: T53.
- The envelope, ceilings and `ExecutionGuard`: T43; the budget meter and its events: T36; kernel admission, `effectiveEnvelope` recording and pre-call budget checks: T64.
- Compaction (`summarize` as a compaction trigger): T75; the summariser and the `context` kit itself (S0–S4, docs page): T76.
- Later slices: REQ-KRN-510's C1 slice; `profiles`' `context-window` rule (C1) (hand-off §5.1; gap MAP-HAR G-PROFILE).
- The live closures: LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); LV-06 (T116, 1b).

## Acceptance criteria

- [ ] AC1 — Every assembly in the fixture set records per-tier and per-source token counts with the estimate method and error bound in its `AssemblyRecord`; a static tier one token over its declared budget is refused at compile or admission with a typed refusal (T2's `Refusal` shape) naming the tier, and one at its budget is admitted. (REQ-KRN-508) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Admission reports the static-prefix size; with the step or call ceiling times that size one token above the input-token ceiling admission refuses with a typed reason, and at equality it admits. No configuration yields a warning-only outcome: a test asserts the warn branch does not exist (A-09). The refusal is decided by T53's SD-198 helper, called here (a spy shows each admission calls it), and a census finds no second static-prefix × iterations computation in `context`. (REQ-KRN-509) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Each `ContextNeed` value renders its documented form; a `metadata_only` assembly over a fixture history carries span and handle descriptors whose previews are bounded, and a byte scan of the rendered request finds no span content beyond the preview bound. (REQ-KRN-510) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The same warning event and meter state render a byte-identical notice in the volatile tier across runs; with a warning present, the stable and context tiers carry no ceiling, reservation or cost figure, and with none present no notice is rendered. (REQ-KRN-511) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The AC1–AC4 cases are registered as kit-ready fixtures in the `context` package, run under the Node 24 and 26 matrix, with no kernel import. (REQ-KRN-508, REQ-KRN-509, REQ-KRN-510, REQ-KRN-511) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-KRN-509 and -511 on LV-10 (T105 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-KRN-508 and -510 on LV-06 (T116, 1b). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC7 — ADR: Amendment 1 item A-09, REQ-KRN-509's admission refuses and its warn branch is removed (operator answer OQ-03 item 4), so REQ-SCOPE-309's consistency rule holds. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-508
REQ-KRN-509
REQ-KRN-510
REQ-KRN-511

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the `context` part stays standalone; no kernel import), **live-first acceptance** (fixtures never close these rows), **reserved strings** (the warning event's registered spelling), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned:** none.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-179 (T13); SD-015 (T16); SD-198 (T53: the consistency helper this ticket calls); SD-133 (T66).
- **ADR owned:** A-09 (`a1-amendment-record.md` R32b, R32a): a design behaviour changes, so this ticket writes the ADR (AC7).
- **Anchors to re-confirm at build time:** K2:1386–1389 (the row anchors); the K1 and T3 ceiling references in REQ-KRN-509.
- **Kit:** this ticket adds cases to the `context` kit; the kit and docs page are T76's.
- **Open questions and gaps:**
  - OQ-03 item 4 (answered "Accept all five"): A-09 amends REQ-KRN-509 to refuse (AC2, AC7).
  - Gap MAP-HAR R-SIZE (class 2): this ticket is HAR-7's named fallback split; T66 keeps the rest of HAR-7.
  - Gap MAP-HAR G-PROFILE (class 1): no `context-window` value is invented; K2's stated defaults govern at C0.
  - No Amendment 1 leg condition serves these rows, and no open question withholds an AC.
