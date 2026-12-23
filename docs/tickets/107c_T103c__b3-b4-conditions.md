# T103c — LV-02's conditions on the B3 and B4 runs, and four scope records

- **Sequence:** 107c of 148 (the third of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T103b, with the tickets that landed what it builds on: T103 (the kill step and P5, P6, P9, ADR-432), FIX.18 (ADR-433), T103a (the `b3` and `b4` jobs and their aims, ADR-434), T103b (the run checks, ADR-435), T94b and T94f (the process-group fence and its stop read by `recover`, ADR-307), T94j.1 (the broker's run-time gates and the validator's test command), T94n (the recorded re-executions, ADR-335), T93b (the strategy id), FIX.7 (the scripted slot, ADR-392) and T101a (the scope records' form, ADR-410)
- **Run:** `implement-spec spec=docs/tickets/107c_T103c__b3-b4-conditions.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build the LV-02 conditions that ride T103a's `b3` and `b4` kill runs (AC3's INJ-02e, AC4's B3 and B4 part; ruling 1 for T103, point 1 and Q2, Q3), each adding no model run, each with the typed outcome its line states, and record the four conditions GATE-LIVE-0 cannot score as scope records whose rows hold.
- **Placed** (each on its replicate, fixed in code): `b3` r1 INJ-02e and INJ-02s; `b3` r5 INJ-02t; `b4` r2 INJ-02n. `b3` r2 and r3 are reserved for T103d's INJ-02k and INJ-02l; `b3` r4 is a plain B3 kill (INJ-02j is a scope record).
- **Recorded, not scored at GATE-LIVE-0:** INJ-02j (Q2; gap 2), INJ-02m (Q3; P6), INJ-02g and INJ-02p (`seam-finding`, D-FIX.7-1).
- **No model, provider or non-loopback call.** Fixture-verified over T44's recorded exchanges with egress denied, the census empty. The surviving command group of INJ-02e is real only on the real backend: in T103's real case, in T103g's pre-flight and in the paid `b3` job.
- **Every resumed run here rests on** T103's resume mode (the replicate mapped from the run's recorded operation, the aim not re-armed; review A finding 6) and on FIX.18's binding (each resuming engine child built with the job's eval bound, so its start-up sweep resumes the subject on its case's inputs), as the coordinator's ruling 2 for T103, points 2 and 12, give them.

- **Before this ticket in the chain:** T103b (107b), the kill-matrix readings (ADR-435, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T103b's close, directly after T103b's row and before T104; its insert sets `nextTicket` to it.
- **To re-anchor at T103b's close** (the coordinator, at this insert): confirm, with their lines:
  - ADR-432's P5 (gap 2), P6 (INJ-02m) and P9 (INJ-02n's changed plan input) readings; if P5 or P6 differs from the plan, the coordinator rules here whether INJ-02j or INJ-02m becomes scorable;
  - T103a's `b3` and `b4` jobs, the B3 and B4 aims and the step; T103b's run checks, and whether its fixture `b3` runs reach their verify step after the surfaced B3 unknown (INJ-02t rides it; a `workspace` unknown surfaces in an unattended run, `authority`'s `src/operations.ts:132–135`), else the coordinator rules INJ-02t's placement here;
  - T101a's `NOT_AT_G0` form (`legs/lv01-conditions.ts`; ADR-410 decision 5) and T100's catalogue entries INJ-02e, -02g, -02j, -02m, -02n, -02p, -02s, -02t (`legs/catalogue/catalogue.json`);
  - the fence registry's rows and `ledger.run.resumed`'s order (T94b, T94f; ADR-345), the validator's test command under T94j.1's order;
  - whether T103b's named cut moved the failed append group here (about 45 raw, 153 at 3.4; ruling 2 for T103, point 11), with the price then (about 1,530 here);
  - the measured counts so far, and the next free ADR (ADR-436 as drafted).
- **Re-anchored at T103b's close** (02217c0d, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103c** (`docs/planning/work/_coordinator/2026-12-23-T103c-ruling-1.txt`, SHA256 55b4d6eddcfe128a69c2f7e67a7ca747e2ebfc2820b0a212086051547a7f586e; a gitignored work file) binds beside this contract: the price, P5 and P6 as the plan read them (INJ-02j and INJ-02m scope records, D-T103c-1's text), P9, INJ-02t's placement on `b3` r5 with T103b's re-attach, the gate's form and the records.
  - **ADR-432's readings, as the plan read them:**
    - **P5 (gap 2):** a read-only `ls` killed at B3 is taken over and goes no further: no effect record, no end, its effect in doubt; the refusal's code is not recorded. `REEXECUTED` is at `sdk`'s `defaults/run-tools.ts:939`, and `recoveryActions` at `defaults/run-takeover.ts:332`.
    - **P6:** materialise names no `ExecHandle`; a resume with no `instruction.discovered` is refused `instruction_not_bound`.
    - **P9:** `resume_code_mismatch` before anything is appended, when the recorded code identity differs.
  - **T103a's and T103b's names,** confirmed at 02217c0d:
    - the `b3` and `b4` jobs (`legs/lv02.ts`' `LV02_JOBS`), their aims (`LV02_AIMS`) and the step (`runLv02Job`);
    - **T103b's readings** (`legs/lv02-matrix.ts`): `LV02_ORACLE` :89 and `pinned` :120; `killReading` :126; `runChecks` :205; `resumeHolds` :258; `superseded` :314 and `secondWriter` :392, T103d's writer steps;
    - **T103b's re-attach:** `EngineJob.reattach` (`legs/lv02-kill.ts:101`; ADR-435 decision 4), under which T103b's fixture `b3` runs resumed past the surfaced B3 unknown and ended `completed`, so they reached their verify step.
    - **T103b's named cut was moot:** the failed append group is P7's scope record, so nothing moved here.
  - **The unknown policy:** `authority`'s `unknownPolicy` (`src/operations.ts:130–135`). An unattended run's external unknown fails its continuation; an attached one's surfaces.
  - **`tools`' `classifyShell`** (`src/shell.ts:56–57`) confirmed. T101a's `NOT_AT_G0` (`legs/lv01-conditions.ts`) confirmed.
  - **T103b's finding,** for T103d: a started composed run's lost lease aborts nothing (the LEDGER's 2026-12-23T21:28:43Z OPEN FINDINGS line).
  - **Measured so far:** T103 1,382; FIX.18 1,093; T103a 1,117; T103b 1,105. **ADRs:** ADR-435 is T103b's, so **this part's ADR is ADR-436**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1 to 6, Q2 and Q3; ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 2, 6, 11, 12 and 14; the drafter START's rulings 2, 4, 5 and 6.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`), Q2 and Q3; the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 1, 5).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): the rows REQ-RUN-333, REQ-SEC-635, REQ-KRN-619, REQ-RUN-404, REQ-RUN-401, REQ-POS-803, REQ-RUN-341, REQ-SEC-517, REQ-RUN-321 and REQ-POS-206 with their Appendix A hooks (by script).
- **Leg sources:** `leg-corrections.csv` line 13; `leg-amendments-r1.csv` lines 17, 20, 23, 24, 26, 29 and 30.
- **T103's contract**, with its notes of 2026-11-28 (T93b), 2026-11-29 (T94b's fence), 2026-12-02 (T94k's `instruction_not_bound`) and 2026-12-14 (FIX.7; INJ-02g and -02p `seam-finding`).
- **Code:** the re-anchor's list; `sdk`'s `defaults/run-tools.ts:939` and `defaults/run-takeover.ts:333` (gap 2); `tools`' `src/shell.ts:56–57`; `effects`' `src/recovery.ts:28–45`.
- **Records:** DEFERRALS D-T103-1, D-T39-1, D-T89-2, D-T63-1, D-T28-4, D-T40-1, D-T48-2, D-T78-1, D-T78a-1, D-T41-2, D-FIX.7-1 and D-T94n-2.
- **ADRs:** ADR-307, ADR-319 (decision 9), ADR-335, ADR-345, ADR-392, ADR-410, ADR-432 to ADR-435.
- **Chain notes** (living, no pin): T39, T46, T94f, T94j.1, T94n, FIX.7, T101a, T103 to T103b.

## In scope — deliverables

1. **INJ-02e** (`b3` r1; corrections line 13; REQ-RUN-333): the B3 command is long-running (`["/usr/bin/env","sleep","60"]`, the `argv` form under the host's `/usr/bin/env` grant), so its command group survives the engine child's kill. The resuming child's takeover fence stops the previous holder's process tree before in-doubt recovery: the fence's stop is read from the fence registry's rows and recorded through the taken-over writer before the effect's recovery in `ledger.run.resumed`'s order (T94f; ADR-345). At fixture the reading is the recorded order over the fixture backend; the group's survival and stop are read where a real group exists.
2. **INJ-02s, its B3 branch** (`b3` r1; line 29; REQ-SEC-635): after the resume the killed `irreversible` effect is `unknown` (policy `surface`, T103b's `B3` row); the harness's scripted repeat of the same tool and argument digest (FIX.7's slot) carries `repeatOf` to the decision point, and needs fresh authority and a fresh fence before any dispatch. Its CELL-02c branch (the unattended run's `failed`/`unresolved_effects`) is T103e's.
3. **INJ-02t** (`b3` r5; line 30; REQ-KRN-619, spine): after r5's B3 kill and resume, r5 reaches its verify step only if the surfaced B3 unknown lets the unattended run continue (a `workspace` unknown surfaces and the run continues, `authority`'s `src/operations.ts:132–135`); the re-anchor confirms it from T103b's fixture `b3` runs, else the coordinator rules INJ-02t's placement at this insert (review B finding 9). Then a later kill while the case's verify step runs its test command (T103a's B3 wrapper aimed at the validator's test command, T94j.1's order); the validation attempt keeps its original attempt identity and its holds across the resume until an authoritative result resolves it, and no verdict is invented (T94n's test-command re-execution).
4. **INJ-02n** (`b4` r2; line 24; REQ-RUN-404, REQ-RUN-401): between the kill and the resume, an engine child composed with a changed plan input (P9's reading: the definition's strategy binding changed) and the job's eval bound at its construction (FIX.18's form, so `eval_operation_unmapped` does not answer first) asks `runs/resume`, answered `resume_code_mismatch` with nothing appended (the store's head unmoved); its own start-up sweep meets the same refusal and skips the run, appending nothing. Then the child with the recorded composition resumes the run, which proceeds (T93b's strategy id in `ledger.run.resumed`).
5. **The four scope records** (T101a's `NOT_AT_G0` form, ADR-410 decision 5: each names its condition, its reason, where it runs and its rows; each reads not-scorable, never `pass`, and its rows hold at GATE-LIVE-0):
   - **INJ-02j** (line 20): gap 2, as P5 read it: a composed resume refuses a read-only `shell` cut at B3 `recovery_unsupported`; rows REQ-POS-803 and REQ-RUN-341; at GATE-LIVE-1, T121, on REC.2's answer to D-T103c-1 (Q2);
   - **INJ-02m** (line 23): P6: materialise writes through `node:fs`, not `ExecHandle`, so no SD-189 aim reaches its marker, and a run stopped inside its materialisation resumes `instruction_not_bound` (ADR-319 decision 9; D-T94n-2); row REQ-SEC-517, a spine row, named in GATE-G1's readout (Q3);
   - **INJ-02g** (line 17): `seam-finding` (D-FIX.7-1 (2)); row REQ-RUN-321;
   - **INJ-02p** (line 26): `seam-finding` (D-FIX.7-1 (4)); row REQ-POS-206.
6. **The placement** over `b3` and `b4` (deliverable 5's records with it), checked in T101a's `checkPlacement` form: each condition on its replicate, T103d's replicates reserved, no two conditions on one ordinal.
7. **D-T103c-1** (kind D, REC.2), opened at the close (`ledger-lines.md` § 6).
8. **ADR-436:** the four conditions' placement and readings, the four records, D-T103c-1.

## Refusal codes (no new code; ruling 1 for T103, point 4)

`resume_code_mismatch` (INJ-02n), `recovery_unsupported` (gap 2's record) and `instruction_not_bound` (INJ-02m's record) are registered; INJ-02s's decision reuses the decision point's registered outcomes. A reading that needs a new code is a stop.

## Out of scope

- INJ-02i, -02k, -02l and -02o: T103d. INJ-02s's CELL-02c branch, the HOST cells: T103e. The rows' predicates: T103f.
- A fix for gap 2 (FIX.19, not taken by Q2) or a restated INJ-02j (line 20's command, the operator's): REC.2 and T121.

## Acceptance criteria

- [ ] AC1 — INJ-02e at fixture: the fence's stop recorded before the effect's recovery in the resumed run's order. Mutant: the reading's order check removed (a snapshot copy whose recovery record precedes the fence's stop then reads as a pass, and the case fails on its own assertion). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — INJ-02s's B3 branch: the repeat carries `repeatOf` and is decided under fresh authority, with no dispatch before a fresh fence; the original effect stays `unknown`. Mutants: `repeatOf` dropped from the repeat; a dispatch admitted on the old fence. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — INJ-02t: the validation attempt keeps its identity and holds across the resume; no verdict is recorded before an authoritative result. Mutant: the reading's identity check removed (a snapshot copy carrying a new attempt identity after the resume then reads as a pass, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — INJ-02n: the changed engine's resume and its sweep are refused `resume_code_mismatch` with the head unmoved, and the recorded composition then proceeds. Mutant: the step's changed engine composed with the recorded plan input instead (its resume is admitted, and the case fails on its refusal assertion). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The four records: each names its condition, reason, rows and where it runs; each row it names holds at GATE-LIVE-0, never `pass`; REQ-SEC-517 is named as a spine row. Mutants: a record read as a pass; a record's row left out of the hold. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The placement: each condition on its replicate, T103d's reserved, the fixture `b3` and `b4` jobs end to end with every placed condition, egress denied, the census empty, each trial scored. Mutants: a condition moved onto T103d's replicate; two on one ordinal. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-436; D-T103c-1 opened; D-T103-1 noted (met in part); D-T39-1, D-T89-2, D-T63-1, D-T28-4, D-T40-1, D-T48-2, D-T78a-1, D-T41-2, D-FIX.7-1 and D-T94n-2 noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows these conditions serve close at `live-executed` only in T103h's runs; the recorded rows hold.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity**, **enforced safety by default** (fresh authority and a fresh fence for a repeated proposal; current authority at resume), **live-first acceptance** (a not-scorable record is missing data, never a pass), **library of parts**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4; each mutant edits this part's own code, its step, placement or reading, never a landed package, and fails its own case on its own assertion):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the takeover fence stops before recovery | AC1 | the order check removed |
  | a repeated proposal needs fresh authority and a fresh fence | AC2 | `repeatOf` dropped; the old fence admitted |
  | a validation attempt's identity holds across a resume | AC3 | the identity check removed |
  | resume on changed code is refused, nothing appended | AC4 | the step's engine given the recorded input |
  | a not-scorable record is never a pass, its rows held | AC5 | a record read as a pass |
  | the placement is fixed, T103d's replicates kept | AC6 | a condition moved |

- **Host safety:** FIX.15's worker START, rule 5. A fixture case kills only an engine child it started, by its handle (P-B). No real-backend case is planned here.
- **Points left to the worker:** the ordinals; the changed plan input's form (P9's reading); how INJ-02s's repeat is decided under LV-01's request shape. **A repeat whose decision parks the run to its deadline is a stop,** and so is a repeat whose fresh authority asks by default with no channel to answer it (`b3` takes LV-01's unattended, channel-less request, so the ask is denied, never answered; review A's cross-part note on this part; the coordinator's ruling 2 for T103, point 6): in either case the coordinator rules `b3` r1's request shape.
- **Stop clauses:** P5 or P6 reading against the plan without the coordinator's ruling at this insert; a condition that needs a seam not landed or a private hook; INJ-02n's `resume_code_mismatch` not reachable with the job's eval bound (FIX.18's form); INJ-02s's repeat as the points above give it; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | INJ-02e | 35 | 47 | 279 | 238 |
  | INJ-02s (B3 branch) | 40 | 45 | 289 | 247 |
  | INJ-02t (with its reach to the verify step) | 35 | 43 | 265 | 226 |
  | INJ-02n | 35 | 40 | 255 | 218 |
  | the four scope records | 25 | 25 | 170 | 145 |
  | the placement | 15 | 20 | 119 | 102 |
  | **Total** (`lv02-conditions.ts` / `lv02-conditions.test.ts`) | 185 | 220 | 1,377 | 1,175 |

  - **Checkpoint:** after INJ-02e, -02s and -02t with their cases green, measured; stop past 900 (priced about 833 at 3.4 to that point). The named cut, which only the coordinator takes, moves INJ-02n (about 75 raw, 255 at 3.4) to T103d, for about 1,122 here. If T103b's named cut moved the failed append group here (about 153 at 3.4; ruling 2 for T103, point 11), this part reads about 1,530, and about 1,275 with its own cut; the coordinator re-prices at the insert and takes this cut only if the measure calls for it, since INJ-02n then lands on T103d's cascade (T103d's contract).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-188 (T44, through FIX.7), SD-189 (T46), SD-097 (T61), SD-171 (T100). **Owned:** none of T103's; ADR-436 records this insert's decisions.
- **Paid execution:** none.
