# T103b — LV-02's kill-matrix readings, the two writer injections, the failed append group and the LV-01 bindings

- **Sequence:** 107b of 148 (the second of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T103a, with the tickets that landed what it reads: T103 (the kill step and its per-kill snapshot, ADR-432), FIX.18 (ADR-433), T103a (the jobs, the aims and the step, ADR-434), T73 (the crash matrix and its oracle, ADR-248), T72 (the ledger checker, SD-186), T41 (the resumer), T94f and T94h (the composed resume and the engine's sweep, ADR-307, ADR-311), T94n (the recorded edit's re-execution, ADR-335), T77a (`budget.reservation.released`), FIX.12 (ADR-405) and T101d (the LV-01 bindings, ADR-413)
- **Run:** `implement-spec spec=docs/tickets/107b_T103b__kill-matrix-readings.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Read LV-02's kill matrix (AC2; `live-legs.csv` line 3's pass: "resumed run reaches a typed terminal outcome with the crash-matrix outcomes; no duplicate dispatch marker; in-doubt effects settle per their recorded plan"), over T103a's four kill points, and build AC2's three injections: the superseded writer after takeover, two writer processes on one store, and the failed append group. Bind REQ-RUN-100 and REQ-RUN-318 to their LV-02 cells (AC5).
- **What each reads:** each kill's snapshot store (T103's step), the resumed run's records and its terminal, T73's oracle restated over public entries, and the store's chain.
- **No model, provider or non-loopback call.** Fixture-verified over T44's recorded exchanges with egress denied, the census empty. The two writer steps run model-free extra engines.

- **Before this ticket in the chain:** T103a (107a), LV-02's run path (ADR-434, confirmed at its close), after FIX.18 and T103.
- **Its insert:** re-anchored and inserted on its own at T103a's close (ruling 1 for T103, point 6), directly after T103a's row and before T104; its insert sets `nextTicket` to it.
- **To re-anchor at T103a's close** (the coordinator, at this insert): confirm, with their lines:
  - T103a's names: the job keys, the four aims, the step and its `Lv01Result`, LV-02's fixture deps; whether its named cut moved the `appr` aim to T103d;
  - T103's kill step, its result and its snapshot form; ADR-432's P7 (a public failed append), P10 (the B4 edit's second attempt) and P11 (the cut-off call's pricing) readings;
  - T73's oracle (`effects`' `test/crash/matrix.ts`: `expected` :116, the B1a row :130–137, the B2–B4 rows :149–169), not importable from `reference-agent` (test code of another package), so restated;
  - `effects`' public `RECOVERY_TABLE` and `recoveryAction` (`src/recovery.ts:28–70`), T72's `checkLedger`, T101d's `LV01_BINDINGS` (`legs/lv01-bindings.ts:46–52`, :55) and `boundClaims` with its `bindings` parameter (:58), the bindings' lines 112 and 118;
  - the measured counts so far, and the next free ADR (ADR-435 as drafted).
- **Re-anchored at T103a's close** (663d149b, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103b** (`docs/planning/work/_coordinator/2026-12-23-T103b-ruling-1.txt`, SHA256 34d90b0c799b4b56de62571fc7084bebe21ce12195b379cc00e7e8d06fdf70e7; a gitignored work file) binds beside this contract. It covers:
  - the price;
  - P7's scope record for the failed append group, with the cut moot;
  - the `appr` runs' reading after a kill;
  - REQ-RUN-318's cell and the mid-step kill's point;
  - P10, the lease route by the composition's clock, the gate's form and the records.
  - **T103a's names,** confirmed at 663d149b (ADR-434):
    - **the job keys:** `Lv02Key` (`legs/lv02.ts:67`): `mid`, `b4`, `b3`, `appr`, `c02c`;
    - **the jobs and their inputs:** `LV02_JOBS` :75; `lv02Input` :83; `LV02_ENVELOPE` :86; `lv02Trials` :90; `lv02Request` :118;
    - **the four aims:** `LV02_AIMS` :104, in the engine child's `aimed` and `watchAsk` (`test/lv02-engine.child.ts`);
    - **the step:** `runLv02Job` :237; its result `Lv02Result` :225 extends `Lv01Result` (`legs/lv01.ts:126`); each kill is an `Lv02Kill` (:217); `Lv02Deps` :197 carries LV-02's fixture deps;
    - **the cut-off call's charge:** `lv02Spend` :153, with its `Lv02Spend` :142;
    - **the `appr` cut was not taken:** the aim was built in T103a (checkpoint 952, final 1,117 measured).
  - **The `appr` reading after a kill** (ADR-434 decision 11): the killed run is taken over by the next child's sweep (`holder_dead`) and re-enters its wait; it is not left standing `waiting`. Ruling 1 for T103b, point 3, gives the run checks' reading.
  - **The mid-step aim's point** (ADR-434): T103's landed `mid` aim holds at the client's `start` event. That is after `model.call.requested` and its reservation, before the request reaches the transport. Ruling 1 for T103b, point 4, gives REQ-RUN-318's cell.
  - **T103's kill step,** at 663d149b. T103a's additive changes moved its lines:
    - `legs/lv02-kill.ts`: `EngineInput` :61, `EngineJob` :83 (new), `spawnEngine` :130, `emptied` :197 (exported), `killOnAim` :213, `stopGroup` :233, `snapshot` :243, `teardown` :277, `recordsOf` :371;
    - **ADR-432's readings:** P7 (no public composed append refused typed: the store port opens SQLite with the ambient deps only, `sdk`'s `defaults/roles.ts:403`); P10 (`builtinRecovery` re-executes a recorded `write` or `edit` under its first marker's precondition, ADR-335, against T73's `B4 Ip` row); P11 (the cut-off call's charge, read by T103a's `lv02Spend`).
  - **T73's oracle,** confirmed: `effects`' `test/crash/matrix.ts`, `expected` :116, the B1a row :130–137, the B2 to B4 rows :149–170. `effects`' `RECOVERY_TABLE` is at `src/recovery.ts:28` and `recoveryAction` at :57.
  - **T101d's bindings,** confirmed: `LV01_BINDINGS` (`legs/lv01-bindings.ts:55`) and `boundClaims` with its `bindings` parameter (:58).
  - **The composition's clock:** `Lv01Deps.clock` at `legs/lv01.ts:107–108` (not :106), passed to `captured` at :454–455 (not :449–450).
  - **Measured so far:** T103 1,382; FIX.18 1,093; T103a 1,117. **ADRs:** ADR-434 is T103a's, so **this part's ADR is ADR-435**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1, 3, 4 and 5; ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 2, 11 and 13; the drafter START's rulings 3, 5 and 6; the drafter's notes P-D and P-I, as ruling 2's point 13 rules them.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`); the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 1, 3, 6 P-D).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): the rows REQ-RUN-100, REQ-RUN-318, REQ-RUN-344, REQ-POS-821, REQ-RUN-313, REQ-RUN-314, REQ-RUN-332, REQ-RUN-331, REQ-PLAT-302 and REQ-KRN-136 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 3; `leg-amendments-r1.csv` lines 21, 22, 112 and 118.
- **T103's contract**, with its notes of 2026-11-21 (REQ-KRN-136), 2026-11-28 (T93b's strategy id in `ledger.run.resumed`) and 2026-11-30 (T94f).
- **Code:** the re-anchor's list; T103a's and T103's files.
- **Records:** DEFERRALS D-T103-1, D-T73-1, D-T39-1, D-T37-3, D-T25-1, D-T24-2, D-T23-2, D-T41-1, D-T41-2, D-T77a-2 and D-T73-5 (T73's four readings that differ from R3's CSV).
- **ADRs:** ADR-248, ADR-307, ADR-311, ADR-335, ADR-405, ADR-413, ADR-432, ADR-434.
- **Chain notes** (living, no pin): T39, T41, T72, T73, T94f, T94h, FIX.12, T101d, T103, T103a.

## In scope — deliverables

1. **T73's oracle rows, restated and cited** (`packages/reference-agent/test/legs/lv02-matrix.ts`): each kill point's expected crash-matrix outcome, from public entries only, each citing its T73 row and pinned by a case against `effects`' `recoveryAction` over the same state and plan:
   - **B3, irreversible shell** (T73's `B3`, variant `X`): action `surface`, state `settled_unknown`, outcome `unknown`, attempts 1, nothing applied;
   - **B4, edit under its first marker's precondition** (`B4`, `Ip`): action `reexecute`, settled `ok`, attempts 2, applied once; P10 reads it on the composed run (T94n's recorded edit, ADR-335);
   - **approval pending** (`B1a`): action `leave_pending`, state `pending_approval`, no attempt;
   - **mid-step:** no effect in doubt; T41's step 4 closes the cut-off call before the next request.
2. **The run checks**, over every resumed run of T103a's fixture jobs (and, in T103h, the paid ones):
   - the run reaches one typed terminal outcome, and each takeover's `ledger.run.resumed` carries T93b's strategy binding;
   - no duplicate dispatch marker: per effect one intent, at most one settle and one resolve, attempts dense and in order;
   - each in-doubt effect settles as its recorded plan gives it (deliverable 1's rows);
   - REQ-KRN-136 on every mid-step kill: before the resumed run's next model call, exactly one `budget.reservation.released` for the cut-off call's reservation, charged at its bound with provenance `estimated` (P11's reading; `sdk`'s `test/composed-resume-ledger.test.ts:86–106` is the landed in-process form);
   - a resume refusal of an unexpected kind, a duplicate effect or an unrecorded outcome holds its rows (`live-legs.csv` line 3's hold).
3. **The superseded writer after takeover** (the step INJ-02k rides; the drafter's notes P-D): a parameterised step in which engine child 1, holding a run, is paused by `SIGSTOP` through its handle until its lease is past (on the composition's own lease clock; never a wall-clock sleep in a case), a second engine takes the run over, and child 1 is continued by `SIGCONT`. On an eval subject (T103a's fixture jobs), the taking engine is built with the job's eval bound at its construction (FIX.18's form; the coordinator's ruling 2 for T103, point 2), since an engine with none is refused `eval_operation_unmapped` before the takeover (review B's cross-part finding X1). Its typed result: child 1 stops driving with `superseded` or `ledger_unavailable` and appends nothing more. T103d's INJ-02k calls it with an attempt in flight.
4. **Two writer processes on one store** (the step INJ-02l rides): a parameterised step in which a second engine process, opened on the same home through the public composition in T101c's HOST form with no provider key imported (Q7's fourth condition), appends model-free records while a run writes. Its typed result: SQLite serializes both processes' writes, each commit group whole, the chain verifies, and T72's checker finds no violation. T103d's INJ-02l calls it with its operation, refused admission and `runs/resume`.
5. **The failed append group** (P7): where P7 found a public composed append that the store refuses typed with the head unmoved, its cell reads that refusal and that no position is allocated (REQ-RUN-100: "a failed append allocates no position"); where P7 found none, the cell is a `seam-finding` scope record (as INJ-02p's, D-FIX.7-1 (4)), and REQ-RUN-100's LV-02 binding holds at GATE-LIVE-0.
6. **AC5's two cells:** REQ-RUN-100's on deliverable 5's cell (line 112) and REQ-RUN-318's on the mid-step kill (line 118: the crash-mid-stream clause is LV-02's mid-step kill), each bound through T101d's `boundClaims` with LV-02's cell ids given by its `bindings` parameter (`legs/lv01-bindings.ts:58`), since lines 112 and 118 name no catalogued cell and `LV01_BINDINGS` carries none for them (:46–52); LV-01's rows, claimed in LV-01's claim report as T103g regenerates it.
7. **ADR-435:** the restated rows and their pins, the run checks, the two writer steps, P7's reading, the bindings.

## Refusal codes (no new code; ruling 1 for T103, point 4)

The readings reuse `superseded` and `ledger_unavailable` (the writer's stop), the store's registered append refusal (P7), and `RESUME_REFUSALS` (`contracts`' `run/vocabulary.ts:246–253`). A reading that needs a new code is a stop.

## Out of scope

- The aims and the step: T103a. INJ-02k's and INJ-02l's riders: T103d. The kill harness: T103.
- The predicate table's entries for these rows: T103f. The claim report: T103g.

## Acceptance criteria

- [ ] AC1 — The oracle rows: each restated row equals `effects`' `recoveryAction` over its state and plan, and each kill point's fixture runs read it (B3 `surface`/`settled_unknown`, attempts 1; B4 `reexecute`, `ok`, attempts 2, applied once; the approval `leave_pending`). Mutants: a row changed (the pin fails); the B4 run read against the B3 row. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The run checks over T103a's four fixture jobs: one typed terminal per run; no duplicate marker; in-doubt effects per plan; one `budget.reservation.released` at the bound, `estimated`, before the next call on each mid-step kill; each resumed record carrying the strategy binding. Mutants: a duplicated marker injected into a snapshot copy (the check fails); the release absent; an unexpected refusal read as a pass. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The superseded writer: child 1, continued after the takeover, stops `superseded` or `ledger_unavailable` and appends nothing more (the store's head and chain read after). Mutant: child 1's later append admitted (the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The two writers: both processes' groups whole, the chain verified, no checker violation. Mutant: the second process given its own home (no shared store; the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The failed append group, as P7 found it: the typed refusal with no position allocated, or the scope record with REQ-RUN-100's binding held. Mutant: the scope record read as a pass. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The bindings: REQ-RUN-100 and REQ-RUN-318 bound to their LV-02 cells through `boundClaims` with LV-02's cell ids given by its `bindings` parameter (deliverable 6). Mutant: a binding to the wrong cell. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-435; D-T103-1 noted (met in part); D-T73-1, D-T39-1, D-T37-3, D-T25-1, D-T24-2, D-T23-2, D-T41-1 and D-T77a-2 noted (built at fixture; live legs T103h's). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows these readings serve close at `live-executed` only in T103h's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (accepted, performed and stopped are separate facts; no fact after a terminal), **enforced safety by default** (current authority at resume), **live-first acceptance** (no held row reported passed), **library of parts** (public imports only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a restated row equals the public oracle | AC1 | a row changed |
  | no duplicate dispatch marker | AC2 | a duplicated marker in a snapshot copy |
  | the cut-off call's reservation released once, `estimated` | AC2 | the release absent |
  | an unexpected refusal holds, never passes | AC2 | read as a pass |
  | a superseded writer appends nothing | AC3 | its append admitted |
  | two processes, one chain | AC4 | the second process on its own home |
  | a scope record is never a pass | AC5 | read as a pass |

- **T101e's and T102's findings, applied:** every reading asserts `report.ok` and each trial's status; no step calls `glob` or `grep`.
- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. `SIGSTOP`, `SIGCONT` and SIGKILL only through the handle of a child the case started (P-B). The public input is the composition's clock (`Lv01Deps.clock`, `legs/lv01.ts:107–108`, :454–455), which the SQLite store's lease expiry and open-run reading take (`sdk`'s `defaults/roles.ts:403`; `ledger`'s `src/sqlite.ts:889`, :960, :986): the taking engine runs on a clock past the paused holder's expiry. If that route does not reach the child, stop and return the evidence (the drafter's notes P-I: the composition's clock is the public route, with this stop kept as the fallback, by the coordinator's ruling 2 for T103, point 13).
- **Points left to the worker:** the module split; the snapshot copy a mutant edits; the steps' parameters for T103d.
- **Stop clauses:** a restated row differing from the public oracle (a T73 reading, routed to REC.2 beside D-T73-5, never changed here); a writer step that needs a private hook; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the oracle rows | 30 | 40 | 238 | 203 |
  | the run checks | 70 | 80 | 510 | 435 |
  | the superseded writer | 35 | 40 | 255 | 218 |
  | the two writers | 35 | 40 | 255 | 218 |
  | the failed append group | 15 | 30 | 153 | 131 |
  | the two bindings | 15 | 20 | 119 | 102 |
  | **Total** (`lv02-matrix.ts` / `lv02-matrix.test.ts`) | 200 | 250 | 1,530 | 1,305 |

  - **Checkpoint:** after the oracle rows and the run checks over the four kill points, measured; stop past 850 (priced about 748 at 3.4 to that point). The named cut, which only the coordinator takes, moves the failed append group (about 45 raw, 153 at 3.4) to T103c (the coordinator's ruling 2 for T103, point 11, so that T103d's cascade stays near about 1,750), for about 1,377 here.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-077 (T73), SD-186 (T72), SD-189 (T46), SD-169 to SD-171 (T100). **Owned:** none of T103's; ADR-435 records this insert's decisions.
- **Paid execution:** none.
