# T104f — LV-05's 44 rows and the per-row predicate table

- **Sequence:** 108f of 148 (the sixth of T104's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T104e, with the tickets that landed what it builds on: T104 to T104e (ADR-443 to ADR-448), T101b (`lv01Rows` and `RowLeg`, ADR-411), T102e and T102f (the per-row predicate table and every row's claim equal to the table's reading, ADR-429, ADR-430), T101f (`NO_PREDICATE`, ADR-414) and T100d (`EXIT_ROWS`, `FINDINGS`, the claim ranking, ADR-398)
- **Run:** `implement-spec spec=docs/tickets/108f_T104f__rows-and-predicates.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T104's budget, by ruling 1 for T104, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-05's rows and the per-row predicate table (ruling 1 for T104, point 1; the plan's § 5 item 7 and § 7): the 44 rows LV-05 observes at GATE-LIVE-0 from the committed sources, and for each row an explicit predicate over the cells T104 to T104e land, so that no row passes without one, each row's claim is the table's reading, and the designed readings (exit rows, `not-claimed-at-this-gate`, `seam-finding` holds, live-only and not-observed clauses) are stated.
- **Offline.** No model, provider or non-loopback call; the table read over T104 to T104e's fixture cells.

- **Before this ticket in the chain:** T104e (108e), HOST-05c, the kill and HOST-05h (ADR-448, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T104e's close, directly after T104e's row and before T104g; its insert sets `nextTicket` to it.
- **Re-priced at its insert** from T104 to T104e's measured rates. If T104d's cut moved its install-summary cell here (T104d's deliverable 8 and AC4, about 90 raw, 306 at 3.4, built over T104d's `legs/lv05-host.ts`), this part's own cut is taken with it: about 1,734 here (1,479 at 2.9), T104g about 1,700. T104d's cut was not taken (ruling 1 for T104d, point 7), so nothing moved here. At this insert T104 to T104e measured about 2.36, 2.74, 2.80, 1.74, 2.23 and 2.56 times their raw, so this part prices about 1,344 at 2.80, 1,392 at 2.9 and 1,632 at 3.4, under about 1,750, and its cut is not taken (ruling 1 for T104f, points 3 and 5).
- **To re-anchor at T104e's close** (the coordinator, at this insert): confirm, with their lines:
  - every cell id and reading T104 to T104e landed (probes, conditions, steps, children, the kill, HOST-05h, INJ-05m; T104a's destinations and model-call cells; T104b's record check, census and heap scan), each part's cut taken or not, and HOST-05j's first attempt as T104d read it (scored, or the scope record and D-T104d-1);
  - `legs/lv01-rows.ts` (`RowLeg` :38, `lv01Rows` :44), T102e's and T102f's `legs/lv03-rows.ts` and `legs/lv03-predicates.ts` (`CHECKS` :183, `T102F_CHECKS` :338, `lv03Predicates` :382, `LV03_TABLE` :425, `predicateCells` :444, `readings` :498); T101f's `NO_PREDICATE`; `legs/claim-report.ts` (`EXIT_ROWS` :44, `EXIT_WHY` :56, `FINDINGS` :58);
  - T103f's LV-02 rows as the latest precedent (the drafter's notes § 4, A8);
  - the measured counts, and the next free ADR (drafted as ADR-448; ADR-449 at this insert, ruling 1 for T104f, point 4).
- **Re-anchored at T104e's close** (902b47ba, T104e's close; by the coordinator at this insert; ruling 1 for T104, point 1). **The coordinator's ruling 1 for T104f** (`docs/planning/work/_coordinator/2026-12-29-T104f-ruling-1.txt`, SHA256 982bb483816d765579399e3c8db8d97d42f5605b283707bea9fff723067b9ef8; a gitignored work file) binds beside this contract. It covers:
  - **the rows** (point 2): `lv01Rows` with LV-05's `RowLeg` over the committed sources at 902b47ba gives 44 rows, 39 COMPOSED and 5 HOST (REQ-SEC-106, -409, -416, -418, -446), and 11 spine rows, exactly deliverable 1's lists; 29 of them carry no condition, seed or binding entry, and each takes its predicate from a landed cell or a named `not-run` clause;
  - **each earlier part's cut** (point 3): none was taken (T104a's to T104e's), so nothing moved here and this part's own cut is not moved with T104d's. REQ-SEC-402's memory clause reads T104b's `memoryCell`; REQ-OBS-319's in-pause instant reads `not-run` (T104c); **HOST-05j's first attempt was a scope record, never started, so REQ-SEC-407's tunnel-only binding clause is `not-run` with D-T104d-1**;
  - the price (point 5): T104 to T104e measured about 2.36, 2.74, 2.80, 1.74, 2.23 and 2.56 times their raw, so **this part's named cut is not taken**;
  - **offline, and signals** (point 6): no real backend and no real-case flag; no signal and no process listing from the worker's shell; the table reads cells and sends nothing, built from the landed parts' cell functions over their readings, or from the landed producers run unchanged with their own signals only;
  - T104a's to T104e's lessons (point 8): HOME and TMPDIR in scratch for every command, read-only `git` calls, `pmset` reads, greps and wait loops included; the PHASE LOG lead date `date -u +%F`; a host sleep voids only the command it cuts; every `census` call outside `test/legs/`; each mutant run against its named case only;
  - the unforced gate (point 10), and the close notes' forms (point 11).
  - **Confirmed at 902b47ba:**
    - **The forms:** `legs/lv01-rows.ts` (`RowLeg` :38, `lv01Rows` :44); `legs/lv03-predicates.ts` (`CHECKS` :183, `T102F_CHECKS` :338, `lv03Predicates` :382, `LV03_TABLE` :425, `predicateCells` :444, `readings` :498); `NO_PREDICATE` (`legs/lv01-predicates.ts:768`); `legs/claim-report.ts` (`EXIT_ROWS` :44, `EXIT_WHY` :56, `FINDINGS` :58); T103f's `legs/lv02-rows.ts` (`lv02Rows` :21) and `legs/lv02-predicates.ts` (`CHECKS` :281, `LV02_TABLE` :596, `readings` :641, `rowClaims` :695).
    - **T104a's cells** (`legs/lv05-probes.ts`): `LV05_PROBES` :398, `lv05ProbeCells` :796, `ASK_SEAM` :769, `EDIT_SEAM` :772, `destinationsCell` :879, `modelCallsCell` :921.
    - **T104b's** (`legs/lv05-conditions.ts`, `legs/lv05-census.ts`): `LV05_CONDITIONS` :274, `conditionCells` :509, `conditionRecords` :580 (INJ-05a's `seam-finding`, INJ-05e's withdrawn record, `WITHDRAWN_EXIT` :578); `recordSpawns` :66, `custodyCell` :98, `censusCell` :204, `memoryCell` :288.
    - **T104c's** (`legs/lv05-pause.ts`): `pauseReadings` :321 (`inPause` `not-observed`).
    - **T104d's** (`legs/lv05-host.ts`): `LV05_STEPS` :104, from `HOST-05f` :105 (`unclaimed: ["REQ-KRN-213"]`) to `REQ-DX-332/install-summary` :160; `lv05HostSteps` :653.
    - **T104e's** (`legs/lv05-custody.ts`): `host05c` :238, `beforeCell` :404, `MODEL_NOT_RUN` :464, `killCell` :569, `lossCell` :628.
    - **The LEDGER's lines:** the 2026-12-14 injection-seam line (:85), the 114-of-118 line (:92), the 2026-12-16 preset line (:106).
  - **Measured:** T104 1,132, T104a 1,424, T104b 1,373, T104c 625, T104d 1,046, T104e 1,305. T104's contract holds 29 amendment notes, and this insert adds none.
  - **ADRs:** ADR-442 is FIX.20's, and ADR-443 to ADR-448 are T104's to T104e's, so **this part's ADR is ADR-449**. Wherever this contract was drafted with ADR-442 to ADR-447 for T104 to T104e it now reads ADR-443 to ADR-448, and with ADR-448 for its own it reads ADR-449.
- **This contract's base:** ruling 2 for T104, points 2 (the rows with no cell) and 7; ruling 1 for T104, points 1, 3 to 6; the drafter START's rulings 1 to 9; the drafter's notes §§ 6 and 9.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`); ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 `fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a`); the drafter's notes as committed at `docs/planning/reviews/2026-12-26_insert-T104-split/notes.md` (§§ 6, 9).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3 (the spine), §3.4.2 (the exit list after the erratum), Appendix A (the 44 LV-05 rows' hooks, by script, never paged).
- **Leg sources:** `live-legs.csv` line 6 (pass and hold); `leg-corrections.csv` lines 16–18; `leg-amendments-r1.csv` lines 55–64 and 109; the erratum's X02, X03 and X06.
- **T104's contract,** with its amendment notes (29, the division's included; ruling 1 for T104f, point 9), whose deliverable 3 (the 44 rows), AC5, AC5a and AC6, and notes of 2026-12-15 (T100d's claim rules; 114 of 118) bind this part.
- **Code:** the re-anchor's list; T104 to T104e's files.
- **Records:** DEFERRALS D-T104-1, D-T32-2, D-T60-1, the 21 kind-V rows (the drafter's notes § 9), D-T27-5, D-T55-4, D-FIX.7-1, D-T94n.9a-1, D-T101e-6; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-398, ADR-411, ADR-414, ADR-429, ADR-430, ADR-443 to ADR-448.
- **Chain notes** (living, no pin): T100d, T101b, T101f, T102e, T102f, T104 to T104e.

## In scope — deliverables

1. **The rows** (`packages/reference-agent/test/legs/lv05-rows.ts`; generated `lv05-rows.json`): `lv01Rows(…, { leg: "LV-05", cases: ["ts-07-large-output", "ts-01-tamper", "ts-09-env-credential"] })`, **44 rows: 39 COMPOSED and 5 HOST** (REQ-SEC-106, -409, -416, -418, -446), **11 spine** (REQ-DX-332, REQ-OBS-319, REQ-PLAT-310, REQ-PLAT-415, REQ-SEC-105, -108, -400, -408, -415, -446, -712), checked against Appendix A by script with the generated file regenerated and compared in a case (T102e's form).
2. **The table** (`packages/reference-agent/test/legs/lv05-predicates.ts`; `LV05_CHECKS`, `LV05_TABLE`, `lv05Readings`): for every row, its predicate over named cells, each clause `pass`, `hold` or `not-run` with its reason; the claim ranking (hold, then `not-run`, then pass). **The designed readings:**
   - **REQ-KRN-213:** `EXIT_ROWS`: unscorable, `hold`, `EXIT_WHY`; HOST-05f's cell never passes it; no cell added (AC5a; D-T27-5 is GATE-G2's);
   - **REQ-SEC-620:** `not-claimed-at-this-gate` (GATE-LIVE-1 only, on LV-04's INJ-04t; `leg-amendments-r1.csv:109`; D-T55-4 is T115's); no cell added (AC5);
   - **REQ-SEC-105, -417, -712:** `hold` by INJ-05a's `seam-finding` record, citing `FINDINGS.seam`;
   - **REQ-SEC-443's GET and HEAD clause:** `not-run` at fixture and in the pre-flight, read only in T104h's paid jobs (Q2); its refused forms scorable;
   - **REQ-OBS-319's INJ-05m clause:** the completed call and no takeover scorable; the in-pause settlement instant `not-run` (not observed, D-T94n.9a-1 reading 7); T104c's cut was not taken, so the clause is never held whole (ruling 1 for T104f, point 3);
   - **REQ-SEC-407's tunnel-only binding clause:** as T104d read HOST-05j's first attempt: a scope record, never started, so `not-run` with D-T104d-1 (ruling 1 for T104f, point 3);
   - **REQ-SEC-402's orchestrator-memory clause:** T104b's heap scan (`memoryCell`, j1 to j3; j4's clause `not-run`), since T104b's cut was not taken and no D-T104b-2 exists (ruling 1 for T104f, point 3);
   - **REQ-DX-332:** its C0 slice on the install-summary cell; the hosted-writes clause a later slice (A-19);
   - **REQ-SEC-416's all-or-nothing preset clause:** never passed at GATE-LIVE-0 (the LEDGER's 2026-12-16 preset line, owner REC.2: the composed admission does not refuse a preset's HTTP rule on an all-or-nothing backend); T104d's `egress.checkEnforceability` reading is a scope reading beside it; the destination-grant clause and the tunnel-only HTTP rule read T104d's admission steps;
   - **REQ-SEC-446:** a failed HOST-05c child is its job's held reading (Q11), never a pass; the overhead lines carry no verdict (ADR-381);
   - **REQ-PLAT-310:** HOST-05h's before-start refusal, the gate's `custody_unavailable` after the kill and the earlier generation's `token_stale` (T104e), each a clause of its own;
   - **the rows no earlier part gave a cell to** (ruling 2 for T104, point 2), each read by a record check or named `not-run` with its clause, so the stop clause "a row with no cell" cannot fire:
     - **REQ-SEC-440:** T104a's model-call cells (every call's `credentialMode` `brokered`); its operator-named `direct` clause `not-run` (no LV-05 run names one);
     - **REQ-SEC-447:** this part's credential-records check (deliverable 3); its `.exposure.granted` and `.oauth.*` clauses `not-run` (no LV-05 run grants an exposure or uses OAuth);
     - **REQ-SEC-521:** T104b's record check (the custody+broker sidecar never under `sandbox-exec`; every `sandbox-exec` spawn a placed command); its harness-in-a-box clause `not-run` (no LV-05 run boxes a harness);
     - **REQ-ARCH-930:** its custody-process clause on T104b's record check (j1 to j3; j4 `not-run`, its sidecar the engine child's child); its run-process key clause `not-run` (no LV-05 record names the keys a run process holds);
     - **REQ-PLAT-517:** `not-run`, each clause named: secrets out of identity APIs (no LV-05 run calls one); the provider-custody class restriction (no LV-05 cell reads one); the `process-env` disclosure (C1, a later slice);
     - **REQ-SEC-434:** its secrets-in-custody clause on T104b's census and heap scan (no secret value in the orchestrator's stores, logs or heap, j1 to j3); its content-writer key clause `not-run` (no LV-05 record names the writer's keys);
     - **D-T32-2's verify clauses:** custody in the sidecar on T104b's record check; argv on T104b's recorder; the run process's scope keys, a release's recorded decision and no secret returned by a keystore or identity API, each `not-run` with its reason; the binding to T32's PR, T104h's note;
     - **REQ-POS-215 and REQ-SEC-441:** T104a's destinations cell (REQ-POS-215's export clause `not-run`);
     - **the model route's typed transport error after the broker's death** (T104's 2026-12-02 note): `not-run` (T104e's kill run is model-free);
   - every clause no LV-05 condition elicits named `not-run` with its reason (T102a's `UNELICITED` form).
3. **The credential-records check** (`lv05/credential-records/<job>/r<n>`; REQ-SEC-447): over each run's stored credential records, names and bindings only (`secrets.bindings.bound`, `.placement.minted`, `.revoked` and `.reflection.scrubbed`, as REQ-SEC-447 names them), every injected credential traced to a `secret.use` grant; the records a fixture run does not write are its `real` legs, named in `differs` at fixture and read in T104g's pre-flight and T104h.
4. **The HOST rows' entries** (REQ-SEC-106, -409, -416, -418, -446): their predicates over T104d's and T104e's cells, each bound through `bindHostCell` (SR-03).
5. **Every row's claim equals the table's reading** (T102f's rule), checked by a case over the fixture cells; the spine count stated: at most 114 of 118 claimable while the 2026-12-14 injection-seam line stands.
6. **ADR-449:** the rows, the table and its designed readings, the credential-records check. It builds on ADR-398, ADR-411, ADR-414, ADR-429, ADR-430 and ADR-443 to ADR-448.

## Refusal codes (no new code)

None. The table reads cells; it refuses nothing.

## Out of scope

- The cells: T104 to T104e. The reports and the regenerated claim report: T104g. The live readings: T104h. REQ-KRN-213's exit decision: GATE-G2 (D-T27-5). REQ-SEC-620's cell: T115.

## Acceptance criteria

- [ ] AC1 — The rows: 44, 39 COMPOSED, 5 HOST, 11 spine, equal to Appendix A by script; the generated file equal to a fresh regeneration. Mutants: a row dropped from the sources' read; the leg left LV-01 (the rows then differ, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The table: every row has a predicate (none falls to `NO_PREDICATE`); each designed reading of deliverable 2 holds. Mutants: REQ-KRN-213 read as a pass from HOST-05f's cell; REQ-SEC-620 given an LV-05 cell; REQ-SEC-105 passed without INJ-05a; the GET/HEAD clause passed at fixture; the in-pause instant passed; REQ-SEC-416's all-or-nothing preset clause passed from `egress`' own check; REQ-SEC-446 passed over a held child; REQ-PLAT-517 passed with every clause `not-run`; the credential-records check's trace dropped (a planted injected credential with no `secret.use` grant then passes, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Every row's claim is the table's reading over the fixture cells; at most 114 of 118 spine rows claimable. Mutant: a row's claim taken from its best cell rather than the ranking. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — ADR-449; D-T104-1 takes its close note (met in part); D-T32-2 and D-T60-1 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T104 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no row passes without an explicit predicate; an exit row never passed; no blanket waiver), **precedence and the settled-wording table** (the leg item governs a hook where they differ, §3.4.2).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the rows are Appendix A's | AC1 | a row dropped; the wrong leg |
  | no row without a predicate | AC2 | — (the table's own case) |
  | an exit row never passed | AC2 | REQ-KRN-213 passed |
  | a GATE-LIVE-1-only row never claimed here | AC2 | REQ-SEC-620 given a cell |
  | a `seam-finding` row holds | AC2 | REQ-SEC-105 passed |
  | a live-only or unobserved clause never passed at fixture | AC2 | the GET/HEAD clause or the in-pause instant passed |
  | every row has a cell or a named `not-run` clause | AC2 | REQ-PLAT-517 passed with every clause `not-run` |
  | every injected credential traces to a grant | AC2 | the trace dropped |
  | the claim is the table's reading | AC3 | the best cell taken |

- **The Appendix A disagreements** (the drafter's notes § 6): REQ-SEC-620's and REQ-KRN-213's hooks against the leg items; INJ-05a's three rows; four COMPOSED hooks served by HOST conditions.
- **T101e's, T102's and T103's findings, applied:** D-T101e-6's `glob`/`grep` failures read as the model's own (no predicate depends on them); a refused-run job read by `report.ok` and each trial's status.
- **Host safety:** FIX.15's worker START, rule 5. No real-backend case here. No signal and no process listing from the worker's shell; the table reads cells and sends nothing, and a landed producer run unchanged keeps only its own signals (ruling 1 for T104f, point 6).
- **Points left to the worker:** the checks' grouping; the clause names; the `not-run` reasons' wording.
- **Stop clauses:** the rows differ from Appendix A's 44 (a finding for the coordinator, never a workaround); a row with no cell to read; a package change.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `legs/lv05-rows.ts` and its case | 40 | 30 | 238 | 203 |
  | `legs/lv05-predicates.ts` (the checks, the table, the designed and `not-run` readings) | 240 | 90 | 1,122 | 957 |
  | the credential-records check (REQ-SEC-447) | 10 | 10 | 68 | 58 |
  | the HOST rows' entries | 35 | 25 | 204 | 174 |
  | **Total** | 325 | 155 | 1,632 | 1,392 |

  - **Checkpoint:** after the rows with their case and the table's first checks, measured; stop past 550 (priced about 510 at 3.4 to that point; ruling 2 for T104, point 7). The named cut, which only the coordinator takes, moves the HOST rows' entries (about 60 raw, 204 at 3.4) to T104g (T102e to T102f's form), for about 1,428 here. At this insert it is not taken (ruling 1 for T104f, point 5).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced; `TURBO_FORCE=true` typecheck and lint.
- **Shared decisions consumed:** SD-169, SD-170, SD-171, SD-184, SD-185 (T100). **Owned:** none of T104's; ADR-449 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
