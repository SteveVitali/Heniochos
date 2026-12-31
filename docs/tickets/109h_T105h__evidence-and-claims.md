# T105h — LV-10's leg reports, the claim report, AC8 in memory and AC9

- **Sequence:** 109h of 148 (the eighth of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T105g, with the tickets that landed what it builds on: T105 to T105g (every LV-10 cell, its rows and table, ADR-453, ADR-454, ADR-459, ADR-460, ADR-462, ADR-463 and ADR-465), FIX.21, FIX.22 and FIX.25 (ADR-457, ADR-458 and ADR-464), T100d (`assembleLegReport`, `claimReport`, `bindHostCell`, ADR-397, ADR-398), T100e (`regenerateClaims`, ADR-399), T72 (the invariant checker and the byte scan, ADR-244), T102f (the report envelope, `ticked` and `withheld`, ADR-430), and T103g and T104g (`lv02Reports`, `lv02Claims`, `lv05Reports` and `lv05ClaimReport`, ADR-440 and ADR-450)
- **Run:** `implement-spec spec=docs/tickets/109h_T105h__evidence-and-claims.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Assemble LV-10's evidence and claims, and prove the whole leg in memory at fixture, with no paid call (ruling 1 for T105, points 1 and 4; the plan's § 5 item 9):
- **The leg reports:** one per job, every cell bound to the build's artifact digest and the job's stores.
- **The claims:** the four earlier legs' committed reports copied byte-equal beside LV-10's seven, then T100e's `regenerateClaims` unchanged, into a per-test root (`docs/build/reports/lv10-g0/` is T105i's to write); every row's claim T105g's reading.
- **AC8 in memory** and **AC9** (the contract's).
- **The real pre-flight is not here:** the named cut was taken at this insert, and T105h.1 builds it and runs it (ruling 1 for T105h, point 2).

- **Before this ticket in the chain:** T105g (109g), the rows and predicates.
- **Its insert:** re-anchored and inserted on its own at T105g's close, directly after T105g's row and before T106's; its insert sets `nextTicket` to it. **After it:** T105h.1 (109h), the real pre-flight, then T105i (109i), the paid runs.
- **Re-priced at its insert** (ruling 1 for T105h, points 2 and 8): as reviewed, 520 raw is about 1,768 at 3.4, past the ceiling of about 1,750, so the cut is taken. What stays is 420 raw: about 1,428 at 3.4 and about 1,247 at 2.97, the measured rate of the last part of this kind (T104g).
- **Re-anchored at c28b915d** (T105g's close; ruling 1 for T105h, `docs/planning/work/_coordinator/2026-12-31-T105h-ruling-1.txt`, SHA256 `022216103e10bb7d4d5f648ead29ddf25406a8999b82c399835a77ceabe55a49`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **T105g's names:** `lv10Rows` (`legs/lv10-rows.ts:16`), `lv10Hooks` (:20) and `LV10_LATER` (:29), over the generated `legs/lv10-rows.json`; `Lv10Run` (`legs/lv10-predicates.ts:49`), `overruns` (:70), `LV10_CHECKS` (:586), `LV10_EXIT` (:819), `lv10Predicates` (:823), `LV10_TABLE` (:840), `unnamed` (:842), `lv10Cells` (:851), `lv10Readings` (:854), `admissionCell` (:877), `lv10Runs` (:906), `LV10_BOUND` (:943), `LV10_BINDINGS` (:957), `lv10BindingCells` (:963) and `lv10Bound` (:974); its cases `legs/lv10-readings.test.ts` form the claims over `lv05Claims`.
  - **The cells and stores:** `Lv10Evidence`, `Lv10Subject`, `Lv10Store`, `Lv10Collect` and `collectLv10` (`legs/lv10-collect.ts:60`, :40, :54, :72, :139); `LV10_JOBS` (`legs/lv10.ts:54`), seven jobs; the scope records (`legs/lv10-records.ts`).
  - **The form:** T104g's `legs/lv05-evidence.ts` (`LV05_WRAPPERS` :98, `runEnds` :207, `lv05Reports` :497, `lv05ClaimReport` :709, `lv05Withheld` :727); T103g's `legs/lv02-evidence.ts` (`lv02Reports` :361, `lv02Claims` :585); T102f's `legs/lv03-evidence.ts` (`swVers` :90, `macosHeld` :98, `ticked` :112, `withheld` :114, `listed` :196).
  - **The reports' own parts:** `assembleLegReport` (`legs/evidence.ts:154`), `bindHostCell` (:117), `storeId` (:113); `regenerateClaims` (`legs/regenerate-claims.ts:58`).
  - **The earlier reports:** `docs/build/reports/lv01-g0/reports/` (three), `lv03-g0/reports/` (LV-03's two), `lv02-g0/reports/` (LV-02's five) and `lv05-g0/reports/` (LV-05's four): fourteen.
  - **HUMAN-H2's and HUMAN-H3's readouts** (`docs/build/readouts/`) are SIGNED, so no `P` row opens.
  - **The numbers:** ADR-466 is this part's; T105h.1 takes the next. T104g measured 1,249 lines, 2.97 times its raw, the second rate here.
- **This contract's base:** ruling 1 for T105h; ruling 1 for T105, points 1, 3, 4 and 6; the split's notes §§ 1, 3, 4 and 5.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105h (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); the split's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 4, 5), whose ADR numbers are lower than landed.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3, §3.4.2 and §3.5 (SR-03); Appendix A by script.
- **Leg sources:** `live-legs.csv` line 11.
- **T105's contract,** with its amendment notes, whose notes of 2026-12-15 (T100d's evidence and claim report; T100e's regeneration; 114 of 118) bind this part; HUMAN-H2's and HUMAN-H3's markers.
- **Code:** the re-anchor block's list.
- **Records:** DEFERRALS D-T105-1; the LEDGER's OPEN FINDINGS lines of 2026-12-14 (the injection seams), 2026-12-15 (the spine count), T102b's refused-run line and 2026-12-31T13:20:14Z (a run refused after its header).
- **ADRs:** ADR-244, ADR-397, ADR-398, ADR-399, ADR-430, ADR-440, ADR-450 (the last part of this kind), ADR-453, ADR-454, ADR-459, ADR-460, ADR-462, ADR-463 and ADR-465.
- **Chain notes** (living, no pin): T72, T100d, T100e, FIX.15, T102f, T103g, T104g, T105 to T105g, FIX.25.

## In scope — deliverables

1. **The leg reports** (`packages/reference-agent/test/legs/lv10-evidence.ts`; `lv10Reports`, in `lv03Reports`' form, then `assembleLegReport` unchanged): one report per job, `LV-10-<job>.json` keyed by the job; every cell bound to the build's artifact digest and the job's stores (each store `collectLv10` returns by name: the job's own, CELL-10b's kill snapshots, each `bin` step's under its scratch home, INJ-10e's two and the required seed's), T72's checker and the byte scan run over each store; each HOST cell bound through `bindHostCell` (SR-03); each wrapper's use named per cell (D-FIX.7-1 (9)).
2. **The claims** (`lv10Claims`): LV-01's three, LV-03's two, LV-02's five and LV-05's four committed reports copied byte-equal beside LV-10's seven, then T100e's `regenerateClaims` unchanged, into a per-test root, never under `docs/build/reports/`; `lv01-g0/`, `lv03-g0/`, `lv02-g0/` and `lv05-g0/` never rewritten. Every row's claim is T105g's reading; the four LV-01 bindings take their LV-10 cells; the spine reads at most 114 of 118 claimable.
3. **AC9** (T102f's `ticked` and `withheld`): each job's `sw_vers` at its start and end; off macOS 14.4 (23E214), or a build change within a job, every row holds; with HUMAN-H2 or -H3 unticked, a `P` D-row withholds these live claims and reports "gate pending", never a pass. Both are SIGNED at the base, so no `P` row opens.
4. **AC8 in memory:** the seven jobs end to end through `collectLv10` at fixture (the `cancel` job's steps 1 to 3 through T100's A5 seam in process, T105e's fixture form), with every condition, cell and predicate of T105 to T105g, the reports and claims made in memory, egress denied, the census empty; INJ-10f's 529 named by its `seam-finding` record (the 2026-12-14 note), never replayed; INJ-10e by its recorded replays.
5. **Not here: the real pre-flight** (`test/lv10-real.test.ts`, its `COMMAND`, its refusal case and AC5). It is T105h.1's, with this contract's reviewed text carried whole (ruling 1 for T105h, point 2).
6. **The ADR** (ADR-466): the reports and their bindings, the claims, AC9, AC8 in memory, and the pre-flight named as T105h.1's. It builds on ADR-244, ADR-397, ADR-398, ADR-399, ADR-430, ADR-440, ADR-450, ADR-453, ADR-454, ADR-459, ADR-460, ADR-462, ADR-463 and ADR-465.

## Refusal codes (no new code)

None is met or added.

## Out of scope

- The real pre-flight: T105h.1. The launcher, the job file, AC8's committed report and the paid runs: T105i.
- Any change to T105 to T105g's code: a defect found is a stop.

## Acceptance criteria

- [ ] AC1 — The leg reports: one per job, every cell bound to the artifact digest and the job's stores, the checker and the byte scan clean over each store. Mutant: a cell bound to another job's store (the binding check fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The claims: the earlier legs' reports byte-equal, `regenerateClaims` unchanged, every row's claim the table's reading, the bindings on LV-10's cells, at most 114 of 118 spine rows. Mutants: an earlier leg's report rewritten (the byte-equality check fails); a row's claim from a cell's status alone. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — AC9: a build change within a job holds every row; an unticked HUMAN-H2 or -H3 opens the `P` row and reports "gate pending". Mutant: the `sw_vers` check dropped. *(deterministic · layer: engineered)*
- [ ] AC4 — AC8 in memory: the seven jobs end to end at fixture, egress denied, the census empty, a complete in-memory report. Mutant: one job's entries skipped (the report's completeness check fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Moved to T105h.1 with the real pre-flight (ruling 1 for T105h, point 2): not this part's, and listed so in its gap table, never as a gap.
- [ ] AC6 — The ADR; D-T105-1 takes its close note (met in part). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no gate reports a row it did not run; a hold never reported passed), **secrets** (the byte scan over every store), **one ledger identity**, **library of parts**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | each cell bound to its own job's stores | AC1 | a cell on another store |
  | earlier legs' reports never rewritten | AC2 | a report rewritten |
  | the claim is the table's reading | AC2 | a claim from a cell's status |
  | a build change holds every row | AC3 | the `sw_vers` check dropped |

- **T101e's to T104's findings, applied:** every reading asserts `report.ok` and each trial's status; the job world's macOS facts (ADR-431); the per-job entries close the job's engine (ADR-428 decision 10).
- **Host safety:** FIX.15's worker START, rule 5, for every case. No real sandbox, no packed `bin`, no network. CELL-10b's fixture job starts and kills its own engine children inside its landed harness; no other process or signal.
- **Points left to the worker:** the report module split.
- **Stop clauses:** a landed-part defect found by any case; the checker or the byte scan red over a store (ruling 1 for T105h, point 4); an earlier leg's committed report that does not match its file; a package change.
- **Size** (raw lines at 3.4 with 2.97 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.97 |
  |---|---:|---:|---:|---:|
  | `lv10Reports` | 100 | 50 | 510 | 446 |
  | `lv10Claims` | 40 | 30 | 238 | 208 |
  | AC9 and AC8 in memory | 60 | 50 | 374 | 327 |
  | the wiring | 30 | 60 | 306 | 267 |
  | **Total** | 230 | 190 | 1,428 | 1,247 |

  - **Checkpoint:** after the reports and the claims green, measured; stop past 1,100. The named cut has been taken, and there is no other.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced, with typecheck and lint forced (the pre-flight, this part's real-sandbox work, moved to T105h.1).
- **Shared decisions consumed:** SD-169, SD-184, SD-185 (T100d), SD-186 (T72). **Owned:** none; the ADR records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
