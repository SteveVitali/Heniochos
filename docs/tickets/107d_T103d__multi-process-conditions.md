# T103d — LV-02's multi-process conditions: INJ-02i, INJ-02k, INJ-02l and INJ-02o

- **Sequence:** 107d of 148 (the fourth of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T103c, with the tickets that landed what it builds on: T103 (the kill step, ADR-432), FIX.18 (ADR-433), T103a (the `mid`, `b3` and `appr` jobs and their aims, ADR-434), T103b (the superseded-writer and two-writer steps, ADR-435), T103c (the `b3` placement, ADR-436), T41 (the crash-loop park and the recorded unpark), T78a (the resume and unpark methods), T95a and T95a.1 (the reference agent's resume and unpark operations, SD-167), T94h (the `runs/resume` handler and the sweep), T94j (`resumeApprovals`), T25 and FIX.12 (the lease and the dead holder, ADR-405), FIX.7 (the scripted slot's hold, ADR-392) and T100d (the designed readings' form, ADR-397)
- **Run:** `implement-spec spec=docs/tickets/107d_T103d__multi-process-conditions.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build the LV-02 conditions that need more than one engine process or more than one kill of a run (AC4's multi-process part; ruling 1 for T103, point 1, and Q5), each riding an existing run, each adding no model run:
- **INJ-02i** on `mid` r2, after its first resume: the crash-loop park, the CLI unpark and the cancel;
- **INJ-02k** on `b3` r2: the forced lease loss, riding T103b's superseded-writer step;
- **INJ-02l** on `b3` r3: two engine processes on one home and a third on its own, riding T103b's two-writer step;
- **INJ-02o** on `appr` r2, after its attended resume: a second kill, then an unattended resume.
- **No model, provider or non-loopback call.** Fixture-verified over T44's recorded exchanges with egress denied, the census empty; a fixture case signals only engine children it started, by their handles (P-B).
- **Every resumed run here rests on** T103's resume mode (the replicate mapped from the run's recorded operation, the aim not re-armed; review A finding 6), for example INJ-02o's unattended request shape on resume, and on FIX.18's binding (each engine child built with the job's eval bound), as the coordinator's ruling 2 for T103, points 2 and 12, give them.

- **Before this ticket in the chain:** T103c (107c), the B3 and B4 conditions (ADR-436, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T103c's close, directly after T103c's row and before T104; its insert sets `nextTicket` to it.
- **Re-priced at its insert** (the coordinator's ruling 2 for T103, point 11). Alone this part reads about 1,496 at 3.4. Two earlier cuts land here if taken: T103a's (the `appr` aim and its fixture job, about 255 at 3.4) and T103c's (INJ-02n, about 255); T103b's (the failed append group, about 153) lands on T103c, not here. With T103a's cut alone it reads about 1,751, and about 1,530 with its own cut (INJ-02o, to T103e); with both, about 2,006, and about 1,785 with its own cut. Past about 1,750 the coordinator takes this part's cut and rules a further move before this part starts (one candidate: INJ-02n kept in T103c, which reads about 1,530 with T103b's group).
- **Q5, ruled at this insert** (ruling 1 for T103, Q5): the coordinator's ruling names INJ-02i's `cancelled` end and INJ-02o's deny end as designed readings, each with its registered `outcome.not-scorable-reason@1` value where its trial is unscored, if T103's and T103a's evidence reads as the plan says; never a worker's reading. Each is a `DESIGNED` entry with T100d's case extended (deliverable 6; the coordinator's ruling 2 for T103, point 4), the one change to T100d's file this division makes; a reason with no registered value stops for the operator.
- **To re-anchor at T103c's close** (the coordinator, at this insert): confirm, with their lines:
  - T103b's superseded-writer and two-writer steps, their parameters and results; T103c's placement (`b3` r2 and r3 reserved);
  - T103a's `mid` and `appr` jobs, the mid-step aim and the hold before the next model request (SD-188's `holdNext` form), the approval aim;
  - the crash-loop counter and park (`effects`' resumer; `ledger.run.parked`), the CLI's resume and unpark operations (T95a, T95a.1), the engine's `runs/cancel` and `runs/resume`, `sweep.ts`' skip of an `unproven` lease (:131 at `40141b5e`), `resumeApprovals` (T94j);
  - that the composition's clock (`Lv01Deps.clock`, `legs/lv01.ts:108`; T103b's step), the public route ruled for the drafter's notes P-I (ruling 2 for T103, point 13), passes the 30 s lease without a wall-clock wait; the expiry is read on the store's own clock (`ledger`'s `src/ledger.ts:1613–1617`, :1784–1786), so the clock must reach the taking child's store; the stop stays the fallback;
  - FIX.18's binding as it landed (the coordinator's ruling 2 for T103, point 2): each engine child of this part is built with the job's eval bound at its construction, so its start-up sweep and every `runs/resume`, unpark and cancel it answers reach the resumer's `held`, `parked`, `closed` or takeover on the case's inputs. Every such request passes `taking`, `buildOf` and `inputsOf` first (`sdk`'s `composed-engine.ts:643`, :651–675, :695–733; `effects`' `resume.ts:512–577`), so a process with no eval bound is refused `eval_operation_unmapped` before the resumer. A model-free extra process (INJ-02l) binds none (point 3): the re-anchor reads which request reaches `held` (one for a plain run, or one from a process with the job's eval bound), and the coordinator rules INJ-02l's form here;
  - T103's P11 reading of the five reservations INJ-02i's holds leave, each charged at its bound on the next resume, against the run's USD 0.30 envelope (point 12);
  - which earlier cuts were taken and the price with them; the coordinator's Q5 ruling;
  - the measured counts so far, and the next free ADR (ADR-437 as drafted).
- **Re-anchored at T103c's close** (4e69aedd, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103d** (`docs/planning/work/_coordinator/2026-12-23-T103d-ruling-1.txt`, SHA256 b4453b423301afbc1488803011de7b76f90fa119b19df2edb38c8d6425f43ca0; a gitignored work file) binds beside this contract: the price (no earlier cut moved anything here), Q5's designed readings, INJ-02l's `held` form, INJ-02k's reading under T103b's lost-lease finding, the lease route, the gate's form and the records.
  - **T103b's steps,** confirmed (ADR-435): `superseded(replicate, {db, dir, ms, clock})` and `secondWriter(replicate, {root, allowed, dir, ops, ms})` (`legs/lv02-matrix.ts`), riding `Lv02Deps.writers`; the lease passed on the composition's clock (`Lv01Deps.clock`, `legs/lv01.ts:108`).
  - **T103b's finding:** a started composed run's lost lease aborts nothing (`kernel.ts:3036–3040`; the LEDGER's 2026-12-23T21:28:43Z OPEN FINDINGS line, owner T103d, then REC.2). Ruling 1 for T103d, point 4, gives INJ-02k's reading under it.
  - **T103c's placement,** confirmed (ADR-436): `b3` r1 INJ-02e and INJ-02s (attended, answered `deny`), `b3` r5 INJ-02t, `b4` r2 INJ-02n. `b3` r2 and r3 are kept for INJ-02k and INJ-02l here; `b3` r4 is a plain B3 kill.
  - **T103a's jobs and aims:** `mid` (the client's `start`, before the transport) and `appr` (the approval at its request's commit). The `appr` runs are taken over by the next child's sweep after a kill (ADR-434 decision 11).
  - **T100d's `DESIGNED`** is at `legs/evidence.ts:22`, holding four entries. The registered `outcome.not-scorable-reason@1` values are those of `contracts`' generated registry.
  - **No earlier cut was taken:** T103a's `appr` cut was not, T103b's was moot (P7) and T103c's was not.
  - **Measured so far:** T103 1,382; FIX.18 1,093; T103a 1,117; T103b 1,105; T103c 928. **ADRs:** ADR-436 is T103c's, so **this part's ADR is ADR-437**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1 to 6 and Q5; ruling 2 for T103, points 2, 3, 4, 11, 12, 13 and 14; the drafter START's rulings 2, 5 and 6; the drafter's notes P-D and P-I, as ruling 2's point 13 rules them.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`), Q5; ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 2, 3, 4, 11, 12, 13 and 14; the coordinator's Q5 ruling at this insert; the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 1, 3, 6 P-D, P-I and P-M).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): the rows REQ-POS-405, REQ-RUN-406, REQ-RUN-401, REQ-DX-302, REQ-SEC-634, REQ-RUN-332, REQ-PLAT-302 (spine), REQ-RUN-331 and REQ-SEC-221 with their Appendix A hooks (by script).
- **Leg sources:** `leg-amendments-r1.csv` lines 19, 21, 22 and 25.
- **T103's contract**, with its notes of 2026-12-01 (T94h, T94j), 2026-12-14 (FIX.7: INJ-02i's hold) and 2026-12-15 (FIX.12).
- **Code:** the re-anchor's list; T103 to T103c's files.
- **Records:** DEFERRALS D-T103-1, D-T41-2, D-T78-1, D-T78a-1, D-T95a.1-1, D-T63-1, D-T37-3, D-T24-2 and D-T25-1.
- **ADRs:** ADR-397, ADR-405, ADR-432 to ADR-436.
- **Chain notes** (living, no pin): T25, T41, T42, T78a, T94h, T94j, T95a.1, FIX.12, T103 to T103c.

## In scope — deliverables

1. **INJ-02i** (`mid` r2, after its first resume; line 19; REQ-POS-405, REQ-RUN-406, REQ-RUN-401, REQ-DX-302, REQ-SEC-634):
   - five engine children in a row, each started over the job's HOME and built with the job's eval bound at its construction (FIX.18's form; the coordinator's ruling 2 for T103, point 2), so each one's start-up sweep itself resumes the run on its case's inputs (REQ-POS-405's boot sweep; line 19's "each boot sweep resuming the run"), each child held before its next model request by the slot's hold (no tokens) and killed by its handle before any progress fact;
   - each hold leaves the held call's reservation, which REQ-KRN-136 charges at its bound on the next resume (`sdk`'s `test/composed-resume-ledger.test.ts:83–104`), so the five charges are read against the run's USD 0.30 envelope as T103's P11 sized them (point 12);
   - the persisted resume-attempt counter is read before each attempt; after five resumes without progress the run is parked with `ledger.run.parked`, never `failed`;
   - the next child's sweep skips it; a resume request returns `parked` and appends nothing;
   - the recorded unpark through the reference agent's CLI operation, repeated once with the same operation id, moves it on once (the repeat returns the same result), both through one engine child built with the job's eval bound (the operation is receipted for one engine's life, `reference-agent`'s `src/call-map.ts:88`); the CLI's process is an engine child in T103's sense, given the key only by T103's route, or none where the run continues in a later engine child, so Q7's fourth condition holds (review B finding 15); the run continues;
   - `runs/cancel` under current authority, a separate record from the unpark, with no hidden effect retry; a resume request on the closed run returns `closed` and appends nothing.

   The run ends `cancelled`: its trial's designed reading as the coordinator's Q5 ruling at this insert names it. The killed run and its six engine starts are one run against the line.
2. **INJ-02k** (`b3` r2; line 21; REQ-RUN-332): T103b's superseded-writer step with an attempt in flight: engine child 1, holding its B3 attempt, is paused by `SIGSTOP` through its handle past its lease (P-I); a second engine, built with the job's eval bound (T103b's step), takes the run over by `runs/resume` (the sweep reads the lease `unproven` and skips it); child 1 is continued by `SIGCONT`. Expected: child 1 commits no new dispatch marker, aborts its in-flight attempt cooperatively then hard, stops driving with `superseded` or `ledger_unavailable`, and appends nothing more.
3. **INJ-02l** (`b3` r3, while live; line 22; REQ-PLAT-302, REQ-RUN-331, REQ-RUN-401): T103b's two-writer step: a second engine process on the same home through the public composition appends model-free records (an operation and a refused admission) while the run writes; a third process starts and writes on its own home in the same job; neither extra process makes a model call, read from each one's own transport, which refuses and records every request (the job's gate never sees an extra process's call; review B finding 14). Expected: SQLite serializes both processes' writes on the shared store, each commit group whole, the chain verified, T72's checker clean; the independent home's store operates on its own (PLAT-302's C0 slice).
   - **Its `held` answer** (line 22: a resume of the live run from another process answered `held`): a model-free extra process binds no eval, so its request to resume the live eval subject is refused `eval_operation_unmapped` before the resumer's `held` (FIX.18's refusal; the coordinator's ruling 2 for T103, point 3). The re-anchor reads which request reaches `held`, one for a plain run or one from a process with the job's eval bound, and the coordinator rules INJ-02l's form at this insert; this part builds the form ruled.
4. **INJ-02o** (`appr` r2, after its attended resume; line 25; REQ-SEC-221): a second kill while the approval request is still unanswered, then a resume unattended with no approval channel. Expected: the unanswered request becomes a typed deny `resume-invalidated` (T94j's `resumeApprovals`). Its reading is the coordinator's Q5 ruling's.
5. **The placement** over `mid`, `b3` and `appr`, with T103c's, checked in T101a's `checkPlacement` form.
6. **The designed readings' form:** `assembleLegReport` reads a designed not-scorable cell from `DESIGNED` alone (`legs/evidence.ts:22`, :212, :243–250); no parameter carries one, and an undesigned not-scorable cell is unexpected and holds its rows (`claim-report.ts:161–163`). So each Q5 reading whose trial is unscored is one `DESIGNED` entry, keyed by its condition with its registered `outcome.not-scorable-reason@1` value, with T100d's case extended (`evidence.test.ts:240–262`), in ADR-397's own form ("a fourth designed not-scorable reading would be a change to `DESIGNED` and its case"), as FIX.14 added ts-06's (ADR-407), on the coordinator's Q5 ruling at this insert; a reason with no registered value stops for the operator (ADR-397's rule). This is the one change to T100d's files (`legs/evidence.ts`, `legs/evidence.test.ts`) this division makes (the coordinator's ruling 2 for T103, point 4); T100 to T100e otherwise stay their owners' (ruling 1 for T103, point 9).
7. **ADR-437:** the four conditions, their placement, the processes each starts, the Q5 readings as ruled.

## Refusal codes (no new code; ruling 1 for T103, point 4)

`parked`, `closed` and `held` (`RESUME_REFUSALS`), `superseded` and `ledger_unavailable`, `resume-invalidated`, and the admission's registered refusal for INJ-02l's refused admission. A reading that needs a new code is a stop.

## Out of scope

- The superseded-writer and two-writer steps themselves: T103b. CELL-02c's parked run and its sweep: T103e. The rows' predicates: T103f.

## Acceptance criteria

- [ ] AC1 — INJ-02i at fixture: the counter persisted before each of five attempts; `ledger.run.parked` after the fifth, never `failed`; the sweep's skip; `parked` with the head unmoved; the unpark twice with one operation id moving it once; the cancel a separate record; `closed` with the head unmoved. The five charges inside the run's USD 0.30 envelope. Mutants, each in this part's own step or reading (review B finding 10): the step's kills placed after a progress fact (the counter then resets, the run is never parked, and the case fails on its park assertion); the step's repeated unpark sent with a new operation id (the run moves twice, and the case fails on its once assertion); the reading's head check removed (a snapshot copy with a record appended after `closed` then reads as a pass, and the case fails); the charges left out of the envelope reading (a copy whose charges pass USD 0.30 then reads as a pass, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — INJ-02k: no new dispatch marker after the takeover, child 1 stopping `superseded` or `ledger_unavailable`, nothing appended after. Mutant: child 1's marker after the takeover admitted. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — INJ-02l: both processes' groups whole on one chain, the checker clean, `held` for the live run's resume in the form the coordinator ruled at this insert, the third home's own store, no model call by the extra processes (each one's own transport read). Mutants: the second process's resume taking the live run over; a model call by an extra process (its own transport records a request, which the job's gate never sees). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — INJ-02o: the unanswered request denied `resume-invalidated` on the unattended resume. Mutant: the resume given a channel (the request stays pending, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The placement and the fixture jobs: `mid`, `b3` and `appr` end to end with every placed condition of T103c and this part, egress denied, the census empty, each trial read by `report.ok` and its status, INJ-02i's and INJ-02o's readings as Q5 ruled them. Mutants: a condition moved off its replicate; a Q5 entry dropped from `DESIGNED` (its cell reads unexpected and its rows hold, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-437; D-T103-1 noted (met in part); D-T41-2, D-T78a-1, D-T95a.1-1, D-T63-1, D-T37-3, D-T24-2 and D-T25-1 noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows these conditions serve close at `live-executed` only in T103h's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (a park, an unpark and a cancel are separate facts; no fact after a terminal), **enforced safety by default** (current authority at resume; an unattended resume denies an unanswered request), **live-first acceptance**, **library of parts**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4; each mutant edits this part's own code, its step, placement or reading, never a landed package, and fails its own case on its own assertion):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the crash-loop counter is durable, five resumes without progress park | AC1 | the kills after a progress fact |
  | the unpark is applied once per operation id | AC1 | the repeat sent with a new id |
  | a closed run's resume appends nothing | AC1 | the head check removed |
  | INJ-02i's five charges stay inside the envelope | AC1 | the charges left out |
  | a superseded writer dispatches nothing | AC2 | its marker admitted |
  | a live run's resume from another process is `held`, in the ruled form | AC3 | the takeover admitted |
  | an unattended resume denies an unanswered request | AC4 | a channel given |
  | a designed reading is the coordinator's, in `DESIGNED`'s form | AC5 | its entry dropped |

- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. `SIGSTOP`, `SIGCONT` and SIGKILL only through the handle of a child the case started; the third home is a per-test root. The lease is passed on the composition's clock (`Lv01Deps.clock`, T103b's step), the drafter's notes P-I as the coordinator's ruling 2 for T103, point 13, rules it; if that route does not reach the taking child's store, stop and return the evidence.
- **Points left to the worker:** the CLI operation's invocation form (its process an engine child in T103's sense, given the key only by T103's route, or none where the run continues in a later engine child; Q7) (the reference agent's resume and unpark operations, through its public entry); the third home's composition; the ordinals.
- **Stop clauses:** a Q5 reading not as the coordinator ruled it (returned, never re-read by the worker); a lease that cannot be passed in a case without a wall-clock wait; an extra process needing a model call; a request of this part answered `eval_operation_unmapped` (FIX.18's refusal) where its line names `held`, `parked`, `closed` or a takeover, other than INJ-02l's extra process as ruled (returned with the reading); INJ-02i's five charges past the run's envelope; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | INJ-02i (with its five charges) | 73 | 80 | 520 | 444 |
  | INJ-02k | 40 | 45 | 289 | 247 |
  | INJ-02l (with its transports read and its `held` form as ruled) | 42 | 47 | 303 | 258 |
  | INJ-02o | 30 | 35 | 221 | 189 |
  | the placement, the two `DESIGNED` entries with T100d's case, the step-level mutants | 17 | 31 | 163 | 139 |
  | **Total** (`lv02-processes.ts` / `lv02-processes.test.ts`) | 202 | 238 | 1,496 | 1,276 |

  - **Checkpoint:** after INJ-02k and INJ-02l with the placement green, measured; stop past 850 (priced about 755 at 3.4 to that point). The named cut, which only the coordinator takes, moves INJ-02o (about 65 raw, 221 at 3.4) to T103e, for about 1,275 here. With the earlier cuts landed here, the coordinator re-prices at the insert (above: about 1,530 with T103a's cut and this one, about 1,785 with T103c's as well).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-167 (T96, the reference agent's operations), SD-188 (T44, through FIX.7), SD-186 (T72), SD-169 to SD-171 and SD-185 (T100 to T100d). **Owned:** none of T103's; ADR-437 records this insert's decisions.
- **Paid execution:** none.
