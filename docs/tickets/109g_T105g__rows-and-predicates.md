# T105g — LV-10's 59 rows and the per-row predicate table

- **Sequence:** 109g of 148 (the seventh of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** FIX.25, with the tickets that landed what it builds on: T105 to T105f (every LV-10 cell, ADR-453, ADR-454, ADR-456, ADR-459, ADR-460, ADR-462 and ADR-463), FIX.21 and FIX.22 (the ceiling exit and the closing group, ADR-457 and ADR-458), T100 to T100d (the catalogue, `EXIT_ROWS`, the claim report's rules, ADR-393 to ADR-398), T101b (`lv01Rows` and its `RowLeg`, ADR-411), T101d (`LV01_BINDINGS` and `boundClaims`, ADR-413), T101f (the per-row predicate form, ADR-414), T102e (the row-claim rule, ADR-429), T103b (`boundClaims` with a leg's own cell ids), T103f and T104f (the tables' forms over their legs, as landed)
- **Run:** `implement-spec spec=docs/tickets/109g_T105g__rows-and-predicates.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Give every LV-10 row its predicate, so the claim report reads each row from the table and never from a cell's status alone (ruling 1 for T105, point 1; the plan's § 5 item 8; T102e's point for T102f, binding here):
- **The rows:** LV-10's 59 GATE-LIVE-0 rows from Appendix A (the contract's 57 and the 2026-11-21 note's REQ-KRN-134 and -135), 14 spine; REQ-KRN-119 and REQ-RUN-309 GATE-LIVE-1 only, not claimed.
- **The table:** each row's statement, the records it reads and the observable that meets it, from its job and condition.
- **The held rows:** REQ-POS-102 unscorable (AC6); the seven rows only `seam-finding` conditions serve (the split's notes § 6 item 2); and three rows the composed run was read not to meet: REQ-KRN-734, REQ-OBS-325 (both spine) and REQ-RUN-317 (ruling 1 for T105g, point 3).
- **The LV-01 bindings:** REQ-KRN-129, -133, -306 and REQ-POS-1003, each bound to its LV-10 cells through `boundClaims` with LV-10's cell ids (T103b's form).
- **No model, provider or non-loopback call.**

- **Before this ticket in the chain:** FIX.25 (109g), and T105f (109f) before it.
- **Its insert:** re-anchored and inserted on its own at FIX.25's close, directly after its row and before T106's; its insert sets `nextTicket` to it. REQ-POS-401's reading is ruled: SR-11's design row governs it (ruling 2 for T105, point 5, C6, option (a)).
- **Re-priced at its insert** (ruling 1 for T105g, point 9): the reviewed 510 raw stand, about 1,734 at 3.4 and about 1,408 at 2.76, the measured rate of the last leg table (T104f).
- **Re-anchored at 9f4a3b39** (FIX.25's close; ruling 1 for T105g, `docs/planning/work/_coordinator/2026-12-31-T105g-ruling-1.txt`, SHA256 `f6638479fac98bcbdbcb1c9a43ecc6a44034de6d31b8d53ed13fe7e64aeb06e8`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **The rows and claims:** `RowLeg` (`legs/lv01-rows.ts:38`), `lv01Rows` (:44) and `rowsText` (:109); `LV01_BINDINGS` (`legs/lv01-bindings.ts:55`) and `boundClaims` with its `bindings` parameter (:58); `CLAIM_STATUSES` (`legs/claim-report.ts:35`), `EXIT_ROWS` (:44), `EXIT_WHY` (:56) and the seam rule (:277–284); `DESIGNED` (`legs/evidence.ts:22`) and `bindHostCell` (:117).
  - **The tables as landed:** LV-05's (`legs/lv05-predicates.ts`: `Clause` :61, `Check` :67, `predicateCells` :564, `lv05Readings` :597, `lv05Claims`), LV-02's (`legs/lv02-predicates.ts`: `predicateCells` :612, `readings` :641) and LV-03's (`legs/lv03-predicates.ts`).
  - **LV-10's cells:** `Lv10Evidence`, `Lv10Subject`, `Lv10Store` and `LV10_ENTRIES` (`legs/lv10-collect.ts`), `Lv10Cell` (`legs/lv10-host.ts`), `LV10_SEEDS` (`legs/lv10-seeds.ts`), `INJ10E` (`legs/lv10-errors.ts`), the scope records (`legs/lv10-records.ts`), the placement (`legs/lv10-cancel.ts:56`, with `legs/lv10-guards.ts` and `legs/lv10-riders.ts`), CELL-10b's `attemptsOf` and `attemptHolds` (`legs/lv10-c10b.ts:180`, :199), `exitOf` (`legs/lv10-exits.ts`) and `trialConditions` (`legs/lv10-bin.ts:467`).
  - **The `cancel` job's steps 2 and 3** end at their runs' terminal records since FIX.25 (ADR-464): the entries that read them (REQ-DX-320 among them) read the resumed run's own end.
  - **The rows by script:** 59 at GATE-LIVE-0, 14 spine, and 2 at GATE-LIVE-1 only, read from the pinned spec at this insert.
  - **The answers:** branch (B) was taken, so D-T105c-1 was not opened; INJ-10j rides `tool_calls` on `cost` r2.
  - **The numbers:** ADR-465 is this part's. T104f's table measured 1,326 lines, 2.76 times its raw, the second rate here.
- **This contract's base:** ruling 1 for T105g; ruling 1 for T105, points 1, 2 (Q5) and 3; ruling 2 for T105, points 2 and 5 (C6); the operator's answers at T105's checkpoint; the split's notes §§ 1, 3, 4, 6, 7 (C1, C5, C6, C14) and 12.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105g (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), points 2 and 5 (C6: REQ-POS-401); the operator's answers at T105's checkpoint (`docs/planning/work/_coordinator/2026-12-30-T105-operator-answers.txt`, SHA256 `2a8bd9f837658c52972cdb01124ae4af7e11552b489baf8f325769095e663082`); the split's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 4, 6, 7), whose ADR numbers are lower than landed.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3, §3.4 (LV-10's row), §3.4.2 (the rows decided at exit), §3.5 (SR-03); Appendix A's 61 LV-10 lines and each row's statement, by script, never paged into context; `docs/design/X4_artifacts/req-placement.csv`'s `x4_spine`.
- **Leg sources:** `live-legs.csv` line 11 (pass and hold); `leg-corrections.csv` lines 25 to 29 and 36; `leg-amendments-r1.csv` lines 90 to 106, 111, 113, 114 and 117.
- **T105's contract,** with its amendment notes, whose notes of 2026-11-21 (59 rows), 2026-11-27 (INJ-10j's reading), 2026-12-14 (the adapter rule; the five `seam-finding`) and 2026-12-15 (T100d's claim rules; 114 of 118) bind this part; `00_MANIFEST.md § Decomposition decisions`, the SR-11 record (POS-401 → KRN-120, :3051).
- **Code:** the re-anchor block's list.
- **Records:** DEFERRALS D-T105-1, the 29 kind-V rows (the split's notes § 9), D-T64-3 and D-T65-2; the LEDGER's OPEN FINDINGS lines of 2026-12-14 (the injection seams), 2026-12-15 (the spine count), 2026-12-25T23:35:09Z with its notes, 2026-12-30T03:27:24Z with its notes, 2026-12-31T00:59:26Z and 2026-12-31T13:20:14Z.
- **ADRs:** ADR-225, ADR-397, ADR-398, ADR-411, ADR-413, ADR-414, ADR-429, ADR-449 (the last table), ADR-453, ADR-454, ADR-456 to ADR-460, ADR-462, ADR-463 and ADR-464.
- **Chain notes** (living, no pin): T100d, T101b, T101d, T101f, T102e, T103b, T103f, T104f, T105 to T105f, FIX.21, FIX.22, FIX.25.

## In scope — deliverables

1. **The rows** (`packages/reference-agent/test/legs/lv10-rows.ts`; generated `lv10-rows.json`): `lv01Rows(…, { leg: "LV-10", cases: ["ts-07-large-output", "ts-01-tamper", "ts-04-verify-retry-never-passing"] })` (`legs/lv01-rows.ts:38`, :44), 59 rows, all COMPOSED, 14 spine (REQ-DX-319, REQ-DX-320, REQ-KRN-616, REQ-KRN-734, REQ-OBS-306, REQ-OBS-308, REQ-OBS-313, REQ-OBS-314, REQ-OBS-315, REQ-OBS-317, REQ-OBS-325, REQ-PLAT-414, REQ-SCOPE-311, REQ-SEC-413), read from Appendix A by script, never hand-copied; REQ-KRN-119 and REQ-RUN-309 listed `not-claimed-at-this-gate` (GATE-LIVE-1 only).
2. **The predicate table** (`legs/lv10-predicates.ts`; T102e's, T103f's and T104f's form): a kept table keyed by row id; each entry cites the row's statement, names the records it reads, the observable that meets it and the job and run or condition that gives it, shared where rows share an observable; the checks over the 29 kind-V rows. Its readings:
   - **held by rule:** REQ-POS-102 through `EXIT_ROWS` (AC6; §3.4.2 (d); D-T64-3 decides it at GATE-G2), no cell; REQ-KRN-104, -117, -120, REQ-OBS-308, -314, REQ-POS-201 and -302, which only `seam-finding` conditions serve (`claim-report.ts:277–283`), citing the 2026-12-14 injection-seam line, two of them spine;
   - **held as read** (ruling 1 for T105g, point 3), each with its reason and its OPEN FINDINGS line: REQ-KRN-734 (T105f's required seed: the refusal is not recorded; its optional half has no path on a composed run), REQ-OBS-325 (the account opens with its four protected pools empty) and REQ-RUN-317 (no re-execution of an unacknowledged idempotent effect; INJ-10o holds). What the runs did show stands in the entry; it lifts nothing;
   - **the ceilings' own exits** (branch (B), taken; the operator's answer Q1, FIX.21): each row whose predicate reads the token or cost ceiling's own `budget_exhausted` reads it on the `token` and `cost` runs. D-T105c-1 was not opened. **REQ-SCOPE-311** (spine) reads on `cost` r2, INJ-10j's run, by the operator's second answer: its tool-call limit blocks the check, the final message is made, and the run ends `budget_exhausted{tool_calls}`, never `completed`; the departure from `leg-amendments-r1.csv` line 93 is named in the entry;
   - **REQ-POS-401** as ruled (ruling 2 for T105, point 5, C6, option (a)): SR-11's design row governs it (`00_MANIFEST.md:3051`; ADR-225:32), so it reads on the step job's `budget_exhausted{steps}` with no forced tools-disabled final step, the reading recorded for REC.2;
   - **the general pass** (rows every run reads: REQ-ARCH-122, REQ-ARCH-212, REQ-KRN-103, REQ-KRN-105, REQ-KRN-112, REQ-SCOPE-303, REQ-POS-202, REQ-POS-1115 and REQ-POS-1300): each over every LV-10 run's records; REQ-PLAT-414 (spine; D-T98-2) per job, over its admission's journal entry and its spend reading (authorization, named credential, reserved ceiling, per-call, trial and job limits, an unknown cost held), never a run's records alone;
   - **the rest** on their jobs and conditions as T105 to T105f placed them, each `not-run` where a clause has no observation at GATE-LIVE-0, named with its clause (REQ-POS-402's retry-after cap on INJ-10u; REQ-POS-702's compaction cap if INJ-10m's runs show none);
   - **LV-10's hold rule** (`live-legs.csv` line 11): any overrun past a ceiling or an untyped exit holds the rows that read it.
3. **The LV-01 bindings** (deliverable 3 of the contract; AC5): REQ-KRN-129 (line 111) on the `step`, `token` and `cost` ceiling runs; REQ-KRN-133 (line 113) on INJ-10m's summariser calls; REQ-KRN-306 (line 117) on the unpriced-model seed's scripted call (its `CostRecord` `unpriced` with its reason; T105f deliverable 4); REQ-POS-1003 (line 114) on the seed's admission refusal and HOST-10r; each read through T101d's `boundClaims` with LV-10's cell ids as its `bindings` parameter (T103b's form, A3), so the bound row passes only on its LV-10 cells at its gate.
4. **The cells and the readings:** `predicateCells` (`lv10/<job>/r<n>/<row>`) and `readings` (each row's status in `CLAIM_STATUSES`), so T105h gives **every row the table's reading**: a condition's cell never lifts a row the table reads `not-run` or `hold`.
5. **The fixture reading** over T105 to T105f's fixture jobs: pass, hold and `not-run` counts over the 59 and the spine's, recorded in the ADR with each `not-run` row's clause and each fixture limit the live form reads (CELL-10b's designed `verification_unavailable`; INJ-10e's replays).
6. **The ADR** (ADR-465): the rows, the table, the held rows and their rules, REQ-POS-401's reading, the bindings, the row-claim rule. It builds on ADR-225, ADR-397, ADR-398, ADR-411, ADR-413, ADR-414, ADR-429, ADR-449, ADR-453, ADR-454, ADR-459, ADR-460, ADR-462 and ADR-463.

## Refusal codes (no new code)

None is met; the table reads records only.

## Out of scope

- The leg reports, the claim report regenerated and the pre-flight: T105h. The paid runs: T105i.
- Any row's implementation: its owning part ticket. REQ-POS-102's exit decision: GATE-G2 (D-T64-3).

## Acceptance criteria

- [ ] AC1 — The rows: 59 from Appendix A, 14 spine, none hand-copied; REQ-KRN-119 and REQ-RUN-309 not claimed at this gate. Mutant: one row dropped from the script's read (the count assertion fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The table: every row has an entry naming its records, observable and source; every kind-V row's check is present. Mutant: an entry with no records named (refused by the table's own check). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The held rows: REQ-POS-102 unscorable with no cell; the seven seam-held rows held, citing the finding; REQ-KRN-734, REQ-OBS-325 and REQ-RUN-317 held, each with its reason and its line. Mutants: REQ-POS-102 given a cell; a seam-held row read by its cells; REQ-OBS-325's held clause dropped (INJ-10d's run would lift it). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The bindings: each of the four LV-01 rows read through `boundClaims` on its LV-10 cells. Mutant: a binding left to LV-01's own cells (it reads `not-run`, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Every row's claim is the table's reading over the fixture cells: no cell lifts a row the table holds or reads `not-run`. Mutant: a condition's passing cell lifting a held row. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The ADR; D-T105-1 takes its close note (met in part); the rows of `ledger-lines.md` § 6 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (unscorable rows never passed; no pass without an explicit predicate; no blanket waiver), **precedence and the settled-wording table** (Appendix A governs a row's leg, kind and gate; SR-11), **one ledger identity**, **library of parts**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the rows read from Appendix A by script | AC1 | a row dropped |
  | every entry names its records | AC2 | an entry with none |
  | an unscorable or seam-held row never passed | AC3 | a cell on REQ-POS-102; a seam-held row read by cells |
  | a bound row passes only on its LV-10 cells | AC4 | the binding left to LV-01's cells |
  | the claim is the table's reading | AC5 | a cell lifting a held row |

- **Host safety:** FIX.15's worker START, rule 5. No process, network or real backend.
- **Points left to the worker:** the table's module layout; the shared checks' grouping.
- **Stop clauses:** Appendix A's LV-10 rows differ from 59 and 2 (the split's notes § 6: a finding); a row whose observable needs a cell no part built (named `not-run` with its clause, never a new cell: an added cell is HUMAN-H7's); a package change.
- **Size** (raw lines at 3.4 with 2.76 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.76 |
  |---|---:|---:|---:|---:|
  | `lv10-rows.ts` and its case | 30 | 25 | 187 | 152 |
  | `lv10-predicates.ts` (the table, the held rows, the readings, REQ-SCOPE-311 on `cost` r2) | 245 | 105 | 1,190 | 966 |
  | the bindings | 40 | 20 | 204 | 166 |
  | the general-pass rows' entries (REQ-PLAT-414 per job) | 30 | 15 | 153 | 124 |
  | **Total** | 345 | 165 | 1,734 | 1,408 |

  - **Checkpoint:** after the rows file and the table's first checks green, measured; stop past 800 (priced about 700 at 3.4 to that point). The named cut, which only the coordinator takes, moves the general-pass rows' entries (about 45 raw, 153 at 3.4) to T105h, which then takes its own cut with it (`notes.md` § 5), for about 1,581 here.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced, with typecheck and lint forced.
- **Shared decisions consumed:** SD-184, SD-185 (T100d). **Owned:** none; the ADR records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
