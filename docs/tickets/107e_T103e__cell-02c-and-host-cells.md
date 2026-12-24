# T103e — CELL-02c's job and LV-02's HOST cells

- **Sequence:** 107e of 148 (the fifth of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T103d, with the tickets that landed what it builds on: T103 (P8, P12, ADR-432), FIX.18 (the eval subject after a restart, ADR-433), T103a (the `c02c` job entry and the step, ADR-434), T103b to T103d (ADR-435 to ADR-437), T42 (the persisted waits and the start-up sweep), T94f and T94h (`composedSweeper` and the engine's start-up sweep, ADR-307, ADR-311), T94j (`resumeApprovals`), T38 (inspect), T41 (the reader's and the resumer's typed answers), T23 (`ledger`'s writer fence and its `fence_unavailable`, HOST-02r's refusal; not T61's compute fence, by the coordinator's ruling 2 for T103, point 7), T101c (the HOST form, ADR-412), T102d and T102f (the per-job entries and `collectLv03`'s order, ADR-428, ADR-430)
- **Run:** `implement-spec spec=docs/tickets/107e_T103e__cell-02c-and-host-cells.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build CELL-02c's job (AC3; OQ-01's three GATE-LIVE-0 runs) and LV-02's HOST cells (AC3's HOST-02f, AC4's HOST part), and order the per-job entries after each job's runs in `collectLv03`'s reopened form (ADR-430 decision 1), each bound through `bindHostCell` to a gate run that reads leg `LV-01` with the job's own artifact and stores (SR-03; the drafter's notes P-C, as the coordinator's ruling 2 for T103, point 5, rules it).
- **CELL-02c** (`leg-corrections.csv` line 11; REQ-PLAT-315, spine, and REQ-ARCH-220): restart the engine with two suspended runs and one parked on an approval wait; expected, a bounded roots-before-children sweep that skips the parked run. INJ-02s's unattended branch rides its non-parked suspended run (line 29).
- **HOST-02r** per job (line 28; REQ-POS-903), **HOST-02q** per store (line 27; REQ-RUN-442), **HOST-02f** over a copy of each `b4` store patched four ways (corrections line 35; REQ-RUN-114, REQ-POS-817, REQ-POS-606, REQ-RUN-308).
- **No model, provider or non-loopback call.** Fixture-verified over T44's recorded exchanges with egress denied, the census empty. The HOST cells are model-free, on compositions with no provider key.
- **Every resumed run here rests on** T103's resume mode (the replicate mapped from the run's recorded operation, the aim not re-armed; review A finding 6) and on FIX.18's binding (the restart's engine built with the job's eval bound), as the coordinator's ruling 2 for T103, points 2 and 12, give them.

- **Before this ticket in the chain:** T103d (107d), the multi-process conditions (ADR-437, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T103d's close, directly after T103d's row and before T104; its insert sets `nextTicket` to it.
- **Re-priced at its insert** (ruling 1, Q9) from the measured rates so far; INJ-02o lands here if T103d's cut was taken (about 221 at 3.4).
- **To re-anchor at T103d's close** (the coordinator, at this insert): confirm, with their lines:
  - ADR-432's P12 (CELL-02c's construction under the one-live-run limit) and P8 (HOST-02r's public input) readings; if either found none, the coordinator rules this part's form for it here;
  - **FIX.18's binding as it landed** (the coordinator's ruling 2 for T103, point 2): CELL-02c's restart builds its engine with the `c02c` job's eval bound at its construction, so its start-up sweep itself advances the two suspended subjects on their case's inputs, with no other initiator; the binding's public form and name, and its `sweep_pending` reading. If FIX.18 was dropped, or stopped for the operator's points (REQ-PLAT-315 and REQ-POS-405's boot sweep held, or CELL-02c run unscored), this part follows that ruling here;
  - T103a's `c02c` entry and the step; T103c's INJ-02s B3 branch; T103d's placement;
  - T102f's `collectLv03` (`legs/lv03-evidence.ts:415`) and its reopened offsets; T102d's `hostCells` form; T101c's HOST form; `bindHostCell`;
  - P-C as ruled (the coordinator's ruling 2 for T103, point 5): each HOST cell bound through `bindHostCell` to a gate run that reads leg `LV-01` with the job's own artifact and stores (ruling 1 for T102's Q2 form for LV-03), never the LV-01 gate run's own build, since LV-02 builds after FIX.18's `sdk` change; HOST-02f's patched copies never a report store;
  - which public call a scripted step can propose whose effect boundary is `external` (deliverable 2; the built-in `shell`'s is `workspace`), and, if none, the coordinator's confirmation of the scope record, the `not-run` reading and the kind-D row (ruling 2 for T103, point 6);
  - P8's input and the store it runs over, and the coordinator's ruling on HOST-02r's SR-03 binding (ruling 2 for T103, point 7);
  - the measured counts so far, and the next free ADR (ADR-438 as drafted).
- **Re-anchored at T103d's close** (fb61317d, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103e** (`docs/planning/work/_coordinator/2026-12-24-T103e-ruling-1.txt`, SHA256 8bdba94c4d08b2c457b11df14f4985bfc0b020e68b43aab0e240a74efca65804; a gitignored work file) binds beside this contract: the price (no earlier cut moved anything here), the third run's cancel, INJ-02s's unattended scope record and D-T103e-1, HOST-02r's public form and binding, the gate's form and the records.
  - **P12 and P8 as ADR-432 records them:** the sweep stands a run `parked` only after `ledger.run.parked` and `waiting` at an unanswered approval wait, and with `gcBatch` 256 and two root runs neither the order nor the bound shows anything, so there is no construction for them (P12). `createLedger({ workers: 2 })` over a store that declares no `atomicFencedAppend` is refused `fence_unavailable`; the SQLite store declares it, and the composed store port calls `createLedger({}, …)`, so no public composition input configures more than one worker (P8). Ruling 1 for T103e, points 2 and 4, gives this part's forms for them.
  - **FIX.18's binding as it landed** (ADR-433 decisions 1, 3, 7 and 9): `LiveCoreDeps.eval?: EvalRequest`, the eval bound at the composition's construction and its mapping resolved at the engine role's start, before `startEnginePlane` begins the sweep; a binding that cannot be resolved starts no engine; a resume maps over the existing root and the replayed trial is scored once; `launch`'s `sweep_pending`, the sweep's order and its `bound` are unchanged. `sdk` 0.21.0, `evals` 0.4.0.
  - **T103a's to T103d's seams,** confirmed: the `c02c` job (`job("c02c", LARGE, 3, "CELL-02c")`, `legs/lv02.ts:80`) with no aim yet (`c02c: {}`, :109), so this part's step builds CELL-02c's construction; T103c's INJ-02s B3 branch (`b3` r1, attended, answered `deny`; ADR-436); T103d's placement (`LV02_PROCESSES` and `checkProcesses`, `legs/lv02-processes.ts:73`, :79; ADR-437).
  - **The per-job entries' seams,** confirmed: T102f's `collectLv03` (`legs/lv03-evidence.ts:415`) with its reopen offsets +1.5 h, +2.5 h and +5 h (`HOURS`, :411); T102d's `hostCells` (`legs/lv03-host.ts:685`); T101c's HOST form; `bindHostCell` (`legs/evidence.ts:117–137`), which binds by `storeId` (:112–114), the store's scope identity.
  - **P-C as ruled** (ruling 2 for T103, point 5): each HOST cell binds through `bindHostCell` to a gate run that reads leg `LV-01` with the job's own artifact and stores, never the LV-01 gate run's own build; HOST-02f's patched copies are never a report store.
  - **No public `external` call in LV-02's job world:** the built-in `shell` is `irreversible`, `none`, `workspace` (`tools`' `src/coding.ts:354`), and no built-in tool declares `external`. A non-first-party tool source or an MCP tool takes the foreign default, `external` (`tools`' `src/definition.ts:169–173`), but LV-02's job composition holds none. Ruling 1 for T103e, point 3, confirms deliverable 2's scope record and D-T103e-1.
  - **INJ-02o's cut was not taken:** T103d landed INJ-02o as its scope record (D-T103d-1), so nothing moved here.
  - **Measured so far:** T103 1,382; FIX.18 1,093; T103a 1,117; T103b 1,105; T103c 928; T103d 1,176. **ADRs:** ADR-437 is T103d's, so **this part's ADR is ADR-438**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1 to 6 and Q9; ruling 2 for T103, points 2, 5, 6, 7, 8, 11, 12 and 14; the drafter START's rulings 3, 5 and 6; the drafter's notes P-C (ruled by point 5), P-E and P-N (folded into point 2).

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`); ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 2, 5, 6, 7, 8, 11, 12 and 14; the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 1, 3, 6 P-C, P-E and P-N, 10).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.1 and §3.8 (CELL-02c's funding); the rows REQ-PLAT-315, REQ-ARCH-220, REQ-SEC-635, REQ-POS-903, REQ-RUN-442, REQ-RUN-114, REQ-POS-817, REQ-POS-606 and REQ-RUN-308 with their Appendix A hooks (by script).
- **Leg sources:** `leg-corrections.csv` lines 11 and 35; `leg-amendments-r1.csv` lines 27, 28, 29, 120 and 121.
- **T103's contract**, with its notes of 2026-11-28 (T93b's code identity in HOST-02f's resume checks), 2026-11-30 and 2026-12-01 (CELL-02c's sweep through T94f, T94h, T94j).
- **Code:** the re-anchor's list; T103 to T103d's files; `sdk`'s `defaults/eval-path.ts` as FIX.18 left it.
- **Records:** DEFERRALS D-T103-1, D-T42-1, D-T42-2, D-T63-1, D-T23-3, D-T38-2, D-T21-2, D-T40-1 and D-T41-2.
- **ADRs:** ADR-307, ADR-311, ADR-412, ADR-428, ADR-430, ADR-432 to ADR-437.
- **Chain notes** (living, no pin): T38, T41, T42, T94f, T94h, T94j, T101c, T102d, T102f, T103 to T103d, FIX.18.

## In scope — deliverables

1. **CELL-02c's job** (`c02c`, `ts-07-large-output`, K = 3, cell CELL-02c; T103a's entry; P12's construction as the re-anchor records it): two subject runs suspended (each drained at a held model request, its lease released) and one parked on an approval wait (attended with a channel, its request committed and unanswered); then one engine restart, its engine built with the job's eval bound at its construction (FIX.18's form; the coordinator's ruling 2 for T103, point 2), whose start-up sweep, run before any run is admitted (T94h), advances the two suspended runs roots before children, bounded by `gcBatch` (its `bound` answering no run at C0), and skips the parked run (the sweep's standing for it is `waiting` at an unanswered approval wait and `parked` only after `ledger.run.parked`, `ledger`'s `src/sweep.ts:120–145`; with two root runs and no child, the roots-before-children order and the `gcBatch` bound show nothing unless P12 found otherwise, and T103f reads them as recorded). The sweep itself resumes the two subjects on their case's inputs (FIX.18's (b)), and the job's eval then scores each replayed trial once (FIX.18's (c)); the parked run stays parked, its approval pending with its original deadline, read before anything answers it. **Then the job answers that approval or cancels the run** (`runs/cancel` under current authority), so the eval's runner, which waits on each subject's terminal (ADR-313:50), does not wait; the coordinator rules which at this insert from P12's reading, and ADR-438 records it: an answer only after both swept subjects' terminals (the answer's takeover claims the one live-run slot, `composed-engine.ts:473–481`, and a running subject refuses it `run_limit_reached`) and within the approval's deadline; or a cancel, its trial graded by its recorded cause under `evals`' `DEFAULT_TRIAL_POLICY` (`src/trial.ts:27–34`; `operator` is `excluded`), read only as T103f's table and T100d's assembly already read it, never by a `DESIGNED` entry beyond T103d's; and the third trial is read by `report.ok` and its status as it ends (the coordinator's ruling 2 for T103, point 12). Its three runs are CELL-02c's line (USD 0.90 reserved), drawing CELL-02c's allowance on a re-run.
2. **INJ-02s's unattended branch** (line 29; REQ-SEC-635): one of the two suspended runs is started unattended and left by a kill at B3 (T103a's B3 form, its engine child killed by its handle; a drain at a held model request leaves no effect in doubt), so its resume meets an unknown effect. By REQ-SEC-635 ("default unattended external unknown continuation to fail") it ends `failed`/`unresolved_effects` only if that effect's boundary is `external`: `authority`'s `unknownPolicy` fails `external` alone (`src/operations.ts:132–135`; `effects`' `gate.ts:1724`, :1754), and the built-in `shell` is `irreversible`, `none`, `workspace` (`tools`' `src/coding.ts:354`), so its unknown surfaces and the run continues. The re-anchor names the public call with an `external` boundary a scripted step can propose (none among the built-ins at `40141b5e`); with none, the branch is a not-scorable scope record in T101a's form, REQ-SEC-635's unattended clause reads `not-run` (T103f), and a kind-D row for REC.2 opens at this part's close (`ledger-lines.md` § 6). The coordinator confirms that form at this insert (the coordinator's ruling 2 for T103, point 6); it becomes an operator point only if a waiver is wanted (ruling 2, point 16).
3. **HOST-02r, per job** (line 28; REQ-POS-903, the no-fence branch only): after the job's runs, a model-free engine start through the public composition configured for more than one worker over a store that declares no atomic writer fence (P8's input), refused `fence_unavailable` before anything is written: `ledger`'s `createLedger` refuses so only when `workers` passes 1 over a store lacking `atomicFencedAppend` (`src/ledger.ts:549–573`), and the job's SQLite store declares it (`src/sqlite.ts:648`), so over the job's own store the start is never refused; the re-anchor records P8's input and the store it runs over, and the coordinator rules its SR-03 binding here. A HOST branch never passes REQ-POS-903, a composed row, alone: its composed branch is each step attempt's fencing key, the digest of (run, step, attempt) and never a transport id (`ledger`'s `fencingKey`, `src/ledger.ts:379–395`), read from the runs' records unchanged across each kill and resume, or `not-run` for it (T103f reads both).
4. **HOST-02q, per store** (line 27; REQ-RUN-442, the inspect branch only): the public inspect operation at several positions of each job's store, twice each: identical results, the chain verified, nothing appended (the store's head unmoved). Its erased-content clause is CELL-02b's, at GATE-LIVE-1.
5. **HOST-02f, over each `b4` store** (corrections line 35): a copy of the job's gate store, patched by fixture four ways, each read model-free by the reader and the resume with its typed answer:
   - a patched plan digest: the replay stops (`nondeterminism`) and the resume is refused;
   - a stamped higher schema version: `schema_version_unsupported`;
   - an unknown record schema version: the reader's typed refusal;
   - altered recovery-dispatch arguments: the resume's typed refusal, nothing dispatched.

   Each answer is read against its row's statement (REQ-RUN-114, REQ-POS-817, REQ-POS-606, REQ-RUN-308) and named in the PR; the original store is never patched, and a patched copy is never a report store (T72's checker refuses a patched store, and a report that holds holds every cell; the coordinator's ruling 2 for T103, point 5).
6. **The per-job entries, in `collectLv03`'s reopened order** (ADR-430 decision 1; ADR-428 decision 10): after a job's runs, with every engine child exited and STOP-PAID restored, HOST-02r, HOST-02q, HOST-02f (on `b4`) and T101b's per-job checks, each on a store reopened in T101c's HOST form at its offset after the job's last record (+1.5 h, +2.5 h, +5 h), each closing its engine, never two at once; each cell bound through `bindHostCell` to a gate run that reads leg `LV-01` with the job's own artifact and stores (ruling 1 for T102, Q2's form for LV-03; `legs/evidence.ts:117–137`; P-C as the coordinator's ruling 2 for T103, point 5, rules it): the LV-01 gate run's own build cannot bind them, since LV-02 runs on a later build (FIX.18's `sdk`).
7. **The fixture job `c02c`** end to end, and the per-job entries over T103a's fixture jobs' stores, egress denied, the census empty, each trial read by `report.ok` and its status.
8. **ADR-438:** CELL-02c's construction and the sweep's order, INJ-02s's unattended branch, the three HOST cells and their bindings, the entries' order.

## Refusal codes (no new code; ruling 1 for T103, point 4)

`fence_unavailable` (HOST-02r), `nondeterminism`, `schema_version_unsupported` and the reader's and resumer's registered refusals (HOST-02f), `unresolved_effects` (INJ-02s). A reading that needs a new code is a stop.

## Out of scope

- CELL-02a, CELL-02b and CELL-02d (GATE-LIVE-1, T121); HOST-02q's erased-content clause (CELL-02b's).
- The rows' predicates: T103f. The leg reports and claims: T103g. The paid runs: T103h.

## Acceptance criteria

- [ ] AC1 — CELL-02c at fixture: the restart's sweep, its engine built with the job's eval bound, advances the two suspended runs and skips the parked run (its standing `waiting`); the roots-before-children order and the `gcBatch` bound recorded as the construction shows them (with two root runs and no child, not observable); the advanced subjects resume on their case's inputs and are scored once; the parked run's approval stays pending with its deadline until the job answers it or cancels the run, and the eval's runner then ends. Mutants: the step answering the waiting approval before the restart (the sweep then advances that run, and the case fails); the restart's engine built without the job's eval bound (the sweep's resumes are refused `eval_operation_unmapped`, the subjects unscored, and the case fails); the job leaving the third trial unanswered (the runner waits, and the case fails on its timeout). The `gcBatch` mutant is dropped: `gcBatch` is 256 (`test/support.ts:48`), so a mutant with three runs cannot fail, and `lv01Engine` exposes no profile input to lower it (the coordinator's ruling 2 for T103, point 12). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — INJ-02s's unattended branch as deliverable 2's re-anchor reads it: with an `external` call, the continued run ends `failed`/`unresolved_effects`; with none, its scope record reads not-scorable, never `pass`. Mutants: the run started attended (its unknown surfaces, the run continues, and the case fails); the record read as a pass. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — HOST-02r: the start for more than one worker over P8's unfenced store refused `fence_unavailable`, nothing written. Mutant: the step given the job's own SQLite store, which declares the writer fence (the start admitted, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — HOST-02q: identical results on every call, the chain verified, the head unmoved. Mutant: an inspect that appends (the head moves). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — HOST-02f: each patch's typed answer, the original store untouched. Mutants: a patch applied to the original store; a patch whose refusal is read as a pass. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The entries' order: every engine child exited and STOP-PAID restored before the first entry; each entry on a reopened store at its offset, one at a time, each bound to the job's store and the build. Mutants: an entry before the job's runs end; two entries' engines open at once; a cell bound to another job's store. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-438; D-T103-1 noted (met in part); D-T42-1, D-T42-2, D-T63-1, D-T23-3, D-T38-2, D-T21-2, D-T40-1 and D-T41-2 noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows these cells serve close at `live-executed` (CELL-02c) or at their HOST layer bound to the gate stores (HOST-02f, -02q, -02r) only in T103h's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (a read appends nothing), **enforced safety by default** (no engine runs unfenced; an unattended continuation with an unknown effect fails by default), **live-first acceptance** (a HOST branch never passes a composed row alone), **library of parts**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the sweep skips the waiting run | AC1 | the approval answered before the restart |
  | a swept eval subject resumes on its case's inputs | AC1 | the engine built without the eval bound |
  | the third trial ends, so the runner does not wait | AC1 | the trial left unanswered |
  | an unattended external unknown fails the run, or its record is never a pass | AC2 | the run attended; the record read as a pass |
  | no engine starts for more than one worker over a store with no writer fence | AC3 | the job's fenced store given |
  | inspect appends nothing | AC4 | an appending inspect |
  | a patched copy never touches the gate store | AC5 | the original patched |
  | the SR-03 binding to the job's own store | AC6 | another job's store |
  | the entries run after the job, one at a time | AC6 | an early entry; two open at once |

- **T101e's and T102's findings, applied:** the per-job entries close the job's engine (ADR-428 decision 10); the job world's macOS facts (ADR-431) in every HOST composition; every reading asserts `report.ok` and each trial's status.
- **Host safety:** FIX.15's worker START, rule 5. A fixture case kills or drains only engine children it started, by their handles (P-B). No real-backend case is planned here.
- **Points left to the worker:** the patches' byte forms; the inspect positions; the module split.
- **Stop clauses:** no CELL-02c construction under the one-live-run limit (ruled at this insert); FIX.18's binding not letting the restart's sweep resume the subjects on their case's inputs (a finding, for the coordinator's ruling); HOST-02r with no public input (ruled at this insert); INJ-02s with no public `external` call (ruled at this insert, deliverable 2); a patch that needs a private writer; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | CELL-02c's job and construction (the waiting run answered or cancelled; the `gcBatch` mutant dropped) | 82 | 73 | 527 | 450 |
  | INJ-02s's unattended branch | 15 | 20 | 119 | 102 |
  | HOST-02r (over P8's unfenced store) | 33 | 32 | 221 | 189 |
  | HOST-02q | 25 | 30 | 187 | 160 |
  | HOST-02f's four patches | 50 | 50 | 340 | 290 |
  | the per-job entries | 40 | 40 | 272 | 232 |
  | **Total** (`lv02-cells.ts` / `lv02-cells.test.ts`) | 245 | 245 | 1,666 | 1,421 |

  - **Checkpoint:** after CELL-02c with INJ-02s's unattended branch, and HOST-02r, with their cases green, measured; stop past 950 (priced about 867 at 3.4 to that point). The named cut, which only the coordinator takes, moves HOST-02f's fourth patch (altered recovery-dispatch arguments; about 30 raw, 102 at 3.4) to T103g, for about 1,564 here. If T103d's cut moved INJ-02o here (about 221; about 1,887 with it), the coordinator takes this cut with it (about 1,785) and, past about 1,750, rules a further move at the insert.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-186 (T72), SD-185 (T100d), SD-169 to SD-171 (T100). **Owned:** none of T103's; ADR-438 records this insert's decisions.
- **Paid execution:** none.
