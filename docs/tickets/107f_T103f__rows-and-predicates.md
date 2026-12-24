# T103f — LV-02's rows and per-row predicate table

- **Sequence:** 107f of 148 (the sixth of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T103e, with the tickets that landed what it reads: T103 to T103e (ADR-432 to ADR-438), FIX.18 (ADR-433), T101b (the row-list generator, ADR-411), T101f (the per-row predicate table and `NO_PREDICATE`, ADR-414), T102e (the leg parameter and the table's form, ADR-429), T100d (the claim report, `EXIT_ROWS`, ADR-398) and T100 (the catalogue)
- **Run:** `implement-spec spec=docs/tickets/107f_T103f__rows-and-predicates.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Derive the rows LV-02 observes at GATE-LIVE-0 and give each an explicit predicate over the records T103 to T103e's cells write (deliverable 4's rows; AC6; AC7's hold rules; ruling 1 for T103, point 1), so that no row passes without one, no not-scorable or scope-record cell counts as a pass, and each row's claim is the table's reading.
- **The rows:** T101b's `lv01Rows` with `{ leg: "LV-02", cases }` (T102e's parameter, `legs/lv01-rows.ts:38–44`), 94 rows (90 COMPOSED, 4 HOST; 11 spine), never hand-copied.
- **The table:** checks over LV-02's 27 kind-V rows (the drafter's notes P-K, recounted at this insert), in T102e's form.
- **No model, provider or non-loopback call.** Fixture-verified over T103a to T103e's fixture jobs and stores, egress denied, the census empty.

- **Before this ticket in the chain:** T103e (107e), CELL-02c and the HOST cells (ADR-438, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T103e's close, directly after T103e's row and before T104; its insert sets `nextTicket` to it.
- **Re-priced at its insert** (ruling 1, Q9) from the measured rates so far.
- **To re-anchor at T103e's close** (the coordinator, at this insert): confirm, with their lines:
  - every cell id form T103 to T103e landed (the kill cells `lv02/<job>/r<n>/kill<k>`, each condition's cell, the scope records, the HOST cells), and the Q5 readings as ruled;
  - T101b's `lv01Rows` and `RowLeg` (`legs/lv01-rows.ts:38`, :44), T102e's `lv03-rows.ts` and `lv03-predicates.ts` (`CHECKS` :183, `LV03_TABLE` :425, `predicateCells` :444, `readings` :498) for the form, T101f's `NO_PREDICATE`, T100d's `EXIT_ROWS` (`legs/claim-report.ts:44`) and the claim ranking (hold, `not-run`, pass);
  - the OPEN DEFERRALS rows that name T103 or LV-02 at the tip, recounted (27 unblocked by T103 at GATE-LIVE-0 at `40141b5e`, as ruling 2 for T103, point 13, agreed P-K), with D-T103c-1 and, if opened, D-T103e-1;
  - the sweeps that resumed eval subjects (FIX.18's binding) and the records each left, for REQ-PLAT-315 and REQ-POS-405; T103e's reading of REQ-SEC-635's clause;
  - the measured counts so far, and the next free ADR (ADR-439 as drafted).
- **Re-anchored at T103e's close** (4da11fe1, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103f** (`docs/planning/work/_coordinator/2026-12-24-T103f-ruling-1.txt`, SHA256 89467c9ff4577fe65b937dfa396597469c0806be917e52f05f79ed63bc943a89; a gitignored work file) binds beside this contract: the price (no earlier cut moved anything here), the held and `not-run` rows as T103 to T103e landed them, REQ-SEC-635's and REQ-PLAT-315's readings, the HOST rows, the gate's form and the records.
  - **The cell ids T103 to T103e landed,** confirmed. No kill carries a cell id of its own: each kill is read by its job's run checks (`runChecks`, `killReading` and `resumeHolds`, `legs/lv02-matrix.ts:205`, :126, :258), so the predicate cells this part writes (`lv02/<job>/r<n>/<row>`) are LV-02's first per-row ids. The ids that landed are `lv02/failed-append-group` (`FAILED_APPEND`, :470) and `lv02/mid/kill` (`LV02_CELLS`, :487), T103b's two LV-01 bindings (`LV02_BINDINGS`, :492), and the HOST entries `lv02/<condition>/<job><name>` and `lv02/HOST-02f/<job>/<name>` (`legs/lv02-cells.ts:651`, :716).
  - **The scope records and their claims,** confirmed:
    - `LV02_NOT_AT_G0` (`legs/lv02-conditions.ts:369`): INJ-02j and INJ-02m not-scorable, INJ-02g and INJ-02p seam-findings. Its `recordClaims` (:396) holds every row it names.
    - `LV02_PROCESS_RECORDS` (`legs/lv02-processes.ts:441`): INJ-02o, REQ-SEC-221, D-T103d-1, held by the same claims.
    - `LV02_UNATTENDED` and `unattendedClaims` (`legs/lv02-cells.ts:267`, :275): INJ-02s's unattended branch, REQ-SEC-635, D-T103e-1, held.
    - `FAILED_APPEND`: read `hold` by `scopeClaim` (`legs/lv02-matrix.ts:478`), as P7's seam-finding. It is the cell of REQ-RUN-100's LV-01 binding; REQ-RUN-100 is LV-01's row, not one of these 94.
    - `HOST02F_HELD` and `heldClaims` (`legs/lv02-cells.ts:551`, :562): HOST-02f's patches 1 and 4, D-T103e-2. They read REQ-RUN-114 and REQ-RUN-308 `not-run`.
    - **So seven of the 94 rows hold on scope records:** deliverable 2's five, with REQ-SEC-221 and REQ-SEC-635. Two HOST rows read `not-run`, and REQ-RUN-100's binding cell reads `hold` (ruling 1 for T103f, point 2).
  - **The Q5 readings as they landed:** no `DESIGNED` entry was added for LV-02.
    - INJ-02i's trial was scored and its run cancelled (T103d, ADR-437).
    - INJ-02o is a scope record (D-T103d-1).
    - CELL-02c's third trial reads `excluded` under `evals`' `DEFAULT_TRIAL_POLICY`, its run cancelled (ADR-438, decision 1).
    - Deliverable 2's designed-readings item therefore binds no entry.
  - **The sweeps that resumed eval subjects** under FIX.18's binding (ADR-433) are three: each kill's next child (T103a, ADR-434); INJ-02i's five children (T103d, ADR-437); and CELL-02c's restart (T103e, ADR-438, decision 1), with two root runs and no child, trials 1 and 2 advanced and scored, and trial 3 skipped `waiting`.
    - **Not observable:** with two root runs and no child, neither REQ-PLAT-315's roots-before-children order nor its `gcBatch` bound (256) shows, so each reads `not-run`, naming its clause.
    - **"Skips parked runs"** reads INJ-02i's `ledger.run.parked` run and CELL-02c's `waiting` one (`ledger`'s `src/sweep.ts:122–146`).
  - **REQ-SEC-635 as T103e's insert confirmed it:** LV-02's job world holds no public `external` call (ruling 1 for T103e, point 3). The unattended external clause is therefore not elicited, and INJ-02s's scope record holds the row (D-T103e-1; ruling 1 for T103f, point 3).
  - **T101b's, T102e's, T101f's and T100d's seams,** confirmed:
    - `RowLeg` and `lv01Rows` (`legs/lv01-rows.ts:38`, :44);
    - `LEFT_OUT` and `lv03Rows` (`legs/lv03-rows.ts:11`, :21);
    - `Clause` and `Check` (`legs/lv03-predicates.ts:61`, :67), with `CHECKS` (:183), `LV03_TABLE` (:425), `predicateCells` (:444) and `readings` (:498);
    - `NO_PREDICATE` (`legs/lv01-predicates.ts:768`);
    - `CLAIM_STATUSES`, `EXIT_ROWS` and the ranking `RANK` (`legs/claim-report.ts:35`, :44, :67): hold, then `not-run`, then pass.
  - **The kind-V recount:** 27 OPEN rows name T103 or LV-02 in their "unblocked by" cell at T103e's close, the same 27 P-K listed at 40141b5e.
    - 42 OPEN rows name T103 or LV-02 anywhere.
    - The four added since 40141b5e are D-T103-1, D-T103c-1, D-T103e-1 and D-T103e-2: T103's own row and three of REC.2's, none of kind V.
  - **T103e's OPEN FINDINGS lines of 2026-12-24T08:47:15Z** go to REC.2 (a run left with no terminal; a drain at an approval wait losing the wait), and its note on the in-flight cancel line to T105, then REC.2. None moves a row this part reads beyond REQ-RUN-308's `not-run`.
  - **Measured so far:** T103 1,382; FIX.18 1,093; T103a 1,117; T103b 1,105; T103c 928; T103d 1,176; T103e 1,277. **ADRs:** ADR-438 is T103e's, so **this part's ADR is ADR-439**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1, 2 (Q2, Q3), 4 and 5; ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 2, 4, 6, 8 and 13; ruling 2 for T101, point 5 (no row passes without an explicit predicate), as T102e applied it; the drafter's notes §§ 5 and 6 P-K.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`); the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 5, 6 P-K).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2 (decision (c): REQ-ARCH-802, REQ-ARCH-908); Appendix A's hooks of the 94 rows (by script, never paged into context); each kind-V row's statement.
- **Leg sources:** `live-legs.csv` line 3 (pass and hold); `leg-corrections.csv` lines 9 to 13 and 35; `leg-amendments-r1.csv` lines 17 to 30, 112 and 118.
- **T103's contract**, deliverable 4 and its notes of 2026-11-21 (94 rows), 2026-12-01 (REQ-KRN-507, -513, -547, -550 on a resumed run), 2026-12-15 (seam-finding rows hold; GATE-LIVE-1-only rows not claimed).
- **Code:** the re-anchor's list; T103 to T103e's files.
- **Records:** DEFERRALS D-T103-1, the 27 kind-V rows, D-T20-3 and D-T40-3.
- **ADRs:** ADR-398, ADR-411, ADR-414, ADR-429, ADR-432 to ADR-438.
- **Chain notes** (living, no pin): T101b, T101f, T102e, T102f, T103 to T103e.

## In scope — deliverables

1. **The rows** (`packages/reference-agent/test/legs/lv02-rows.ts`; generated `lv02-rows.json`): `lv01Rows(…, { leg: "LV-02", cases: ["ts-07-large-output", "ts-01-tamper"] })`, 94 rows (90 COMPOSED, 4 HOST: REQ-POS-606, REQ-POS-817, REQ-RUN-114, REQ-RUN-308; 11 spine: REQ-KRN-619, REQ-OBS-322, REQ-PLAT-302, REQ-PLAT-315, REQ-PLAT-316, REQ-POS-821, REQ-RUN-344, REQ-RUN-415, REQ-RUN-607, REQ-SCOPE-307, REQ-SEC-517), each with its LV-02 conditions from the catalogue. A case pins the list to T103's deliverable 4 with its 2026-11-21 note (REQ-KRN-136 added), and names the four GATE-LIVE-1-only rows left out (REQ-RUN-307 and -336, CELL-02a; REQ-PLAT-526, CELL-02b; REQ-RUN-334, CELL-02d). LV-01's `lv01-rows.json` and LV-03's `lv03-rows.json` stay byte-equal.
2. **The predicate table** (`legs/lv02-predicates.ts`, T102e's form): a kept table keyed by row id; each entry cites the row's statement, names the records it reads and the observable that meets it, from its kill point or condition; the checks over the 27 kind-V rows, shared where rows share an observable. Its readings:
   - **a clause the GATE-LIVE-0 runs do not elicit** reads `not-run`, naming the clause;
   - **a HOST branch never passes a composed row alone:** REQ-POS-903 reads each step attempt's fencing key (`ledger`'s `fencingKey`, `src/ledger.ts:383`: the digest of (run, step, attempt), never a transport id) from the runs' records, unchanged across each kill and resume, beside HOST-02r; REQ-RUN-442 the runs' own reads beside HOST-02q (the drafter's notes § 5, item 6);
   - **the scope-record rows hold,** never pass: REQ-RUN-321 (INJ-02g), REQ-POS-206 (INJ-02p), REQ-POS-803 and REQ-RUN-341 (INJ-02j; D-T103c-1), REQ-SEC-517 (INJ-02m; spine); with, as they landed, REQ-SEC-221 (INJ-02o; D-T103d-1) and REQ-SEC-635 (INJ-02s's unattended branch; D-T103e-1) (ruling 1 for T103f, point 2);
   - **REQ-PLAT-315 (spine) and REQ-POS-405's "a boot sweep resumes claimed runs"** read from the start-up sweeps that resume LV-02's eval subjects on their case's inputs, each engine built with its job's eval bound (FIX.18's form; the coordinator's ruling 2 for T103, point 2): every kill's next child, INJ-02i's five children and CELL-02c's restart. REQ-PLAT-315's roots-before-children order and its `gcBatch` bound read as T103e recorded them (with two root runs and no child, not observable: `not-run`, naming the clause); its "skips parked runs" reads INJ-02i's crash-loop park (`ledger.run.parked`), CELL-02c's skipped run standing `waiting`, not `parked` (`ledger`'s `src/sweep.ts:122–146`). If FIX.18 stopped and the operator chose a hold, the two rows read as the operator's answer gives them;
   - **REQ-SEC-635's unattended external clause** as T103e's insert confirmed it (ruling 2, point 6): not elicited, since LV-02's job world holds no public `external` call, so the entry names the clause and the row holds on INJ-02s's scope record beside D-T103e-1 (ruling 1 for T103f, point 3);
   - **REQ-RUN-100's LV-01 binding** reads T103b's failed-append cell as P7 found it (a typed refusal, or held);
   - **the designed readings** as the coordinator's Q5 ruling named them (INJ-02i's `cancelled`, INJ-02o's deny), each a `DESIGNED` entry where its trial is unscored (ruling 2 for T103, point 4);
   - **a resume refusal of an unexpected kind, a duplicate effect or an unrecorded outcome holds its rows** (`live-legs.csv` line 3's hold), read from T103b's run checks.
3. **AC6:** REQ-ARCH-802 and REQ-ARCH-908 recorded unscorable on LV-02 at GATE-LIVE-0 through T100d's `EXIT_ROWS` ("unscorable at C0 (§3.4.2) … never passed"), with no cell (an added cell is HUMAN-H7's); decided at round-1 exit (GATE-G2; D-T20-3, D-T40-3).
4. **The cells and the readings:** `predicateCells` (`lv02/<job>/r<n>/<row>`) and `readings` (each row's status in `CLAIM_STATUSES`), so T103g gives **every row the table's reading** (T102e's point for T102f, binding here): a condition or kill cell never lifts a row the table reads `not-run` or `hold`.
5. **The fixture reading** over T103a to T103e's fixture jobs: pass, hold and `not-run` counts over the 94, and the spine's, recorded in ADR-439 with each `not-run` row's clause and each fixture limit the real form reads.
6. **ADR-439:** the rows, the table, the HOST-branch rule, the held rows, AC6's records, the row-claim rule.

## Refusal codes (no new code)

None is raised here; the table reads registered codes only.

## Out of scope

- The cells themselves: T103 to T103e. The leg reports and the claim report: T103g. The paid runs: T103h.
- An added cell for REQ-ARCH-802 or -908 (HUMAN-H7's), and their exit decision (GATE-G2).

## Acceptance criteria

- [ ] AC1 — The rows: 94, 90 COMPOSED and 4 HOST, 11 spine, derived not copied, equal to deliverable 4's list with REQ-KRN-136, the four GATE-LIVE-1-only rows left out with their reasons; LV-01's and LV-03's row files byte-equal. Mutants: a GATE-LIVE-1-only row admitted; REQ-KRN-136 dropped; the leg parameter ignored (LV-01's rows returned). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The table: an entry for each of the 94; each kind-V row's check reads its records; a not-elicited clause reads `not-run`; REQ-POS-903 and REQ-RUN-442 never pass on their HOST branch alone; the seven scope-record rows hold (ruling 1 for T103f, point 2); an unexpected refusal holds. Mutants: an entry missing (the row would pass with none: the case fails); a HOST branch passing a composed row alone; a scope-record row read as a pass; an unexpected refusal read as a pass. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — AC6: REQ-ARCH-802 and -908 unscorable through `EXIT_ROWS`, no cell, never passed. Mutant: a cell added for one (the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The row-claim rule: over the fixture jobs, each row's status in `readings` equals the table's reading, never lifted by a condition or kill cell. Mutant: a condition cell listing a row the table reads `not-run` lifting it to pass. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — ADR-439 with the fixture reading; D-T103-1 noted (met in part); D-T20-3 and D-T40-3 noted (recorded unscorable at GATE-LIVE-0). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows close at `live-executed` only in T103h's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (unscorable rows never passed; no blanket waiver; no pass without a cell at its gate), **precedence and the settled-wording table** (the rows' statements quoted from the spec).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the rows derived, the G1-only rows out | AC1 | a G1-only row admitted |
  | no row passes without an explicit predicate | AC2 | an entry missing |
  | a HOST branch never passes a composed row alone | AC2 | the HOST branch alone |
  | a not-scorable or scope-record cell is never a pass | AC2 | a scope-record row passed |
  | no pass without a cell at its gate; AC6's rows have none | AC3 | a cell added |
  | each row's claim is the table's reading | AC4 | a condition cell lifting a row |

- **Host safety:** FIX.15's worker START, rule 5. No child process is started here beyond those T103a to T103e's fixture jobs start.
- **Points left to the worker:** the checks' sharing; the module split.
- **Stop clauses:** a row whose statement no record of the cells can meet and no clause reading can state (returned with the row); a recount of the kind-V rows that differs from the re-anchor's; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the rows (the json generated, not counted) | 20 | 40 | 204 | 174 |
  | the checks over the 27 kind-V rows (with REQ-PLAT-315's, REQ-POS-405's and REQ-SEC-635's clause readings) | 233 | 152 | 1,309 | 1,117 |
  | AC6, the held rows, the row-claim rule | 20 | 20 | 136 | 116 |
  | **Total** (`lv02-rows.ts`, `lv02-predicates.ts` / their cases) | 273 | 212 | 1,649 | 1,407 |

  - **Checkpoint:** after the rows and half the checks with their cases green, measured; stop past 900 (priced about 859 at 3.4 to that point). The named cut, which only the coordinator takes, reads the shared-check reuse rows `no per-row predicate at this gate` (T101f's `NO_PREDICATE`), each `not-run`, never pass (about 80 raw, 272 at 3.4), for about 1,377 here.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-169 to SD-171, SD-184 and SD-185 (T100 to T100d). **Owned:** none of T103's; ADR-439 records this insert's decisions.
- **Paid execution:** none.
