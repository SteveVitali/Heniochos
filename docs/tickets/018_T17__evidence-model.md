# T17 — Evidence model

- **Sequence:** 18 of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T5, T8
- **Run:** `implement-spec spec=docs/tickets/018_T17__evidence-model.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1150 changed lines excl. generated/fixtures

## Goal

Give `testkit` the one evidence vocabulary every kit, leg and gate report uses, so that no result can be promoted, merged or silently dropped: `EvidenceCell` and `EvidenceReport` with their bindings, `validateReport`, `RedactedCommand`, distinct non-pass outcomes, quarantine, flake and safety-failure records, rerun retention against explicit budgets, retention and export policy, obligation-open retention, the requirement-to-cell coverage join over the Appendix A ids, and the `RoundOneExit` record with its per-requirement statuses and `platformsClaimed`.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§4.4](../2_canonical_spec.md#s4-4): [REQ-ARCH-225](../2_canonical_spec.md#req-req-arch-225), [REQ-PLAT-400](../2_canonical_spec.md#req-req-plat-400), [REQ-PLAT-401](../2_canonical_spec.md#req-req-plat-401), [REQ-PLAT-402](../2_canonical_spec.md#req-req-plat-402), [REQ-PLAT-416](../2_canonical_spec.md#req-req-plat-416), [REQ-PLAT-424](../2_canonical_spec.md#req-req-plat-424), [REQ-PLAT-426](../2_canonical_spec.md#req-req-plat-426)
- **Spec sections:** [§4.4](../2_canonical_spec.md#s4-4) section text above its table (responsibility, kits, tiers; the L7-A anchors); [§3.2](../2_canonical_spec.md#s3-2) the `RoundOneExit` interface; [§3.4.1](../2_canonical_spec.md#s3-4-1) (the not-scorable cell rule); [§3.5](../2_canonical_spec.md#s3-5) and [§3.6](../2_canonical_spec.md#s3-6) (per-requirement paths; the NONE rows); [Appendix A](../2_canonical_spec.md#appx-a): its header (columns and hook forms) and its index table, which the coverage join reads.
- **Spec artifacts:** `docs/2_canonical_spec_artifacts/a1-c0-paths.txt` (Appendix A's C0 path kinds after Amendment 1). The coverage join reads the spec's Appendix A table, which is the authoritative index; it does not read `docs/2_canonical_spec_artifacts/requirement-map-proposals.md`, O1's stale machine-readable copy (see Notes).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - L7:794, :795, :796, :810, :818, :820 (`docs/design/L7_test_strategy_ci.md`)
  - X1:899 (`docs/design/X1_ontology_convergence.md`)
  - L7-A evidence admission and reporting, L7:89–153 (`docs/design/L7_test_strategy_ci.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` (live-first acceptance: no false passes), `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001; SD-002 the check-result record, whose cells use this vocabulary; SD-004); T2 (SD-146, SD-147, SD-148); T3 (SD-024, SD-025 digests, SD-026); T5 (the outcome vocabulary and `not-scorable`); T8 (graph rules); T16 (SD-015 the package `license` field).

## In scope — deliverables

1. **Evidence vocabulary (SD-043).** `EvidenceCell` as execution evidence (referenced by docs example bindings, never the reverse), `EvidenceReport`, `Mode`, `NotRun` and `RedactedCommand`; every result bound to its subject, definition, runtime, fixture and oracle digests, target, mode, enforcement, clocks, artifacts and all attempts; `validateReport` over those bindings; failures preserved; the finite evidence chain never presented as release or runtime completeness. (REQ-ARCH-225, REQ-PLAT-400)
2. **Non-passes and reruns.** Failed, blocked, unavailable and skipped as distinct non-pass outcomes that no aggregate status promotes; quarantine and flake records; safety failures that cannot be quarantined out of required acceptance; reruns that keep the original results and draw on explicit budgets. (REQ-PLAT-402, REQ-PLAT-416)
3. **Retention and export.** Retention of redacted commands, raw samples and encrypted content under declared caps; export of explicitly authorized safe artifacts only. (REQ-PLAT-424)
4. **Coverage join and obligations (SD-044).** A join giving each C0 Appendix A id its fixture cell plus its live cell, or for a §3.6 NONE row its explicit no-live-leg statement, failing on a gap; every routed obligation keeps its original required evidence and open status until the actual readout exists. (REQ-PLAT-401, REQ-PLAT-426)
5. **`RoundOneExit` record (SD-183).** The record with per-requirement statuses (pass, hold, not-live, platform-held, release-gate) and `platformsClaimed` limited to platforms whose legs passed; T121 fills it at GATE-LIVE-1.

## Out of scope

- The LV-11 entry point, check registry and check-result record: T1 (consumed; this ticket supplies the vocabulary its cells use).
- The bare loop and seam fakes: T18. `StandaloneKit`, `ConformanceReport` and the stage runner: T19. Fixtures, oracles and the timing record: T20.
- Live-job control and STOP-PAID: T98. Leg evidence assembly and injection seams: T100. Filling `RoundOneExit`: T121 (1b).
- Writing any status for a real requirement: that is the gate tickets' work, never this one's.
- The live closures: LV-01 (T101 at GATE-LIVE-0, three cases; T121 at GATE-LIVE-1), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — `validateReport` rejects a report whose result lacks any one binding REQ-PLAT-400 names (table test, one case per binding) and accepts a complete one; every attempt is retained in the report. (REQ-PLAT-400) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — An `EvidenceCell` is referenced by an example-binding fixture and has no field pointing back to it; a report over a failed cell keeps the failure; no report type has a completeness flag that a finite chain could set. (REQ-ARCH-225) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Folding a report with one failed, blocked, unavailable or skipped cell among passes never yields pass (property test over all four kinds); the four stay distinct in the output. (REQ-PLAT-402) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Quarantining a safety-failure cell is refused with a typed reason; a quarantine record without a date is refused; a rerun appends a new attempt, keeps the original, and is refused when its explicit budget is spent. (REQ-PLAT-416) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Retention keeps redacted commands (no raw credential survives redaction, using T3's fake-credential fixtures), raw samples and encrypted content up to a declared cap and refuses beyond it; export emits only artifacts marked authorized-safe and refuses the rest. (REQ-PLAT-424) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The coverage join over the amended spec's Appendix A table (not `requirement-map-proposals.md`) reports every C0 id §3.5 counts (953) with its fixture cell and live cell or explicit no-live statement, and its C0 path-kind counts equal `a1-c0-paths.txt`'s; a synthetic index with one C0 id missing a cell fails, and a NONE row without its statement fails. (REQ-PLAT-401) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — An obligation record stays open, with its original required evidence, until a readout of that evidence is attached; attaching a different kind of evidence does not close it. (REQ-PLAT-426) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — `RoundOneExit` accepts only the five statuses; `platformsClaimed` refuses a platform whose leg result is not pass; a hold is never rendered as pass. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-PLAT-400 on LV-01 (T101, three cases; T121, all cases); the CI rows REQ-ARCH-225, REQ-PLAT-401, -402, -416, -424 and -426 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC10 — The testkit docs-page section for the evidence module is written (the page itself is T19's). ADRs: one per owned shared decision below. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-225
REQ-PLAT-400
REQ-PLAT-401
REQ-PLAT-402
REQ-PLAT-416
REQ-PLAT-424
REQ-PLAT-426

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no false passes; a not-scorable cell is missing data; fixture acceptance never closes a C0 row), **secrets** (redacted commands), **confidentiality**, **one ledger identity**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-043 the evidence vocabulary; SD-044 the requirement-to-cell coverage join over the Appendix A ids; SD-183 the `RoundOneExit` record.
- **Record ownership:** SD-043's text also names the check-result record; the plan's review revision 4 returned that record to T1 (SD-002), so this ticket defines the vocabulary and does not redefine the record.
- **Shared decisions consumed:** SD-001, SD-002, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-025, SD-026 (T3); SD-015 (T16).
- **Anchors to re-confirm at build time:** L7:794–820 and L7-A; X1:899; the Appendix A column order in the spec's Appendix A table.
- **Open questions and gaps:**
  - Gap MAP-F R-8 (settled): the authoritative id set is Appendix A (hand-off §3).
  - Stale copy: `requirement-map-proposals.md` is O1's machine-readable copy (2,328 rows, none of REQ-ARCH-1500 to -1504), which predates O3, O4r1, O5 and Amendment 1. Amendment 1's 2026-11-12 erratum E5 (`a1-amendment-record.md` entry X07) corrected the spec's pointer to it: Appendix A now names itself the authoritative index and governs where the copy differs. AC6 therefore reads Appendix A.
  - Gap MAP-F R-9 (settled by §3.8): pre-G0 provider fixtures are synthetic or come from released legs; re-confirm L7 §4.1 here at build time (T98 does the same).
  - No open question touches this ticket.
