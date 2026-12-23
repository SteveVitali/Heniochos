REVIEW REVISE

All inputs re-hashed and matched, including START 784c9adf…4586 and T103's contract 3c9b9058…841d1a, which has 16 notes. I read at 40141b5e only. 6 findings are blocking and 16 are advisory. Every replacement below was checked as unique in its file and applied in order on a copy; all 35 apply.

**Findings**
1. **BLOCKING (S, X, A).** The receipt journal is not in memory at 40141b5e.
   - Evidence: `runs/start`'s receipt is rebuilt from the run's header (`composed-engine.ts:12–14`, :972). ADR-357 says a retry after a restart "is answered `success` with `replayed: true` … and starts no second run".
   - So in E2 the runner's replayed start returns the still-suspended run with no `launch` and no `ask`. The runner then waits for the run's terminal (`evals`' `runner.ts:302–326`; ADR-313:50), and nothing resumes the run.
   - FIX.18 claims "the eval resumes it once it registers", but no deliverable builds that.
   - Each later child also scores every earlier trial again in a new scoring run (`scoring.ts:163`).
   - Fix: replacements 1, 2, 14, 16, 17, 18, 24.
2. **BLOCKING (X).** Deliverable 3 makes every start-up sweep refuse every eval subject.
   - Four items need the boot sweep itself to resume LV-02's eval subjects: REQ-PLAT-315 (spine, "Engine startup performs a bounded roots-before-children sweep"), REQ-POS-405 ("a boot sweep resumes claimed runs"), CELL-02c (corrections line 11) and INJ-02i (line 19).
   - No order at 40141b5e lets an eval register first: `run` needs the started engine (`eval-path.ts:510–515`), and that start begins the sweep (`composed-engine.ts:744–756`).
   - Fix: replacement 15 routes the form to the coordinator at FIX.18's insert. My recommendation is to bind the eval's mapping before the engine role starts.
3. **BLOCKING (X).** FIX.18's stop clause "a landed case changes its result" fires by design on T103's P1 case, which asserts gap 1. AC4 also omits T103's landed cases. Fix: 20, 21.
4. **BLOCKING (S).** AC2's gate loosens a refusal. `LegRun.request` refuses a second concurrent request and stops the job (`legs/jobs.ts:328–332`); the draft holds it in a queue instead. Fix: 3, 4.
5. **BLOCKING (S).** The kill step contradicts itself and can reach a process the harness did not start.
   - "No pid read from … a file" conflicts with the fence-row teardown, which reads pgids from a file.
   - The landed `fenced` form signals after only a signal-0 probe (`lv03-job.test.ts:226–242`), so a reused pgid can be killed. The product fence checks the group leader's start time (`fence.ts:199–208`).
   - Fix: 5, 6.
6. **BLOCKING (S, A).** A resumed run in a new child cannot make model requests, and its step reports no cost.
   - `Lv01Pacer.replicate` maps a run only by the launch's operation or its in-memory map (`legs/lv01.ts:207–216`). A resumed run in a new child is unmapped, so every request is refused `not_admitted` (:223–225), and `appr` loses its channel.
   - The aim would also re-arm on resume.
   - The step's cost comes from an in-process `Captured` (:654) that the job process no longer holds. A step with no cost holds the job (`jobs.ts:134–135`).
   - Fix: 7, 25, 26.
7. **Advisory (S).** P2 will likely fail as written. `test/support.ts:28` and :63 call vitest's `afterEach` at load, and `job-support.ts:14` and :117 call `afterAll`. Fix: 8. The coordinator could pre-rule the fallback form in T103's START to avoid the stop.
8. **Advisory (S).** The host exec grant covers only `<eval root>/subjects/**` and `<eval root>/verifier/**` (`legs/lv01.ts:398–406`). A plain run's workspace is the eval root itself (:359), so its B3 call would be denied before any marker. Fix: 9.
9. **Advisory (S).** Five smaller fixes:
   - The real case's signal-death rule should exempt the harness's own SIGKILL and the fence's stop of the surviving group (10).
   - `spendOf` prices only `model.call.completed` and `model.call.failed` cost records (`legs/lv01.ts:509–543`), so P11 should read whether the cut-off call is counted (11).
   - The § 3 note should split INJ-02s's two branches (12, 13).
   - The census registers fake-key index 7 only (`job-support.ts:247–260`), so AC4's planted-key mutant survives unless the case uses that key (35).
10. **Advisory (X).** In-process, a holder cannot be "read dead". The landed crash form releases the lease (`recovery-support.ts:212–242`); a lapsed lease reads `unproven` and is skipped (`sweep.ts:131`). Fix: 19.
11. **Advisory (X).** The refusal code to reuse is `eval_operation_unmapped` (`eval-path.ts:490–494`). `subject_not_started` belongs to `evals`, not `sdk`. Also, `ask` is synchronous (`composed-engine.ts:165`), so the header read happens in `buildOf`. Fix: 22, 23.
12. **Advisory (B).** Four fixes:
   - `LV01_BINDINGS` carries no cell for leg lines 112 and 118 (`lv01-bindings.ts:46–52`); bind through `boundClaims`' parameter (27).
   - P-I has a public route through the composition's clock (28).
   - The second writer engine should be in T101c's HOST form with no key imported (29).
   - The ledger lines say "eight LV-02 rows", but D-T41-1 is LV-01's; "eight kind-V rows" is accurate (30, 31).
13. **Advisory (H, HL).** Three fixes:
   - T103h's host-safety line contradicts P-B (32).
   - A refused resume should stop the job at once rather than wait out the 145-minute timer (33).
   - The T106 note assumes P-C is already ruled (34).
14. **Advisory (size).** Credible, but optimistic for T103 and T103a.
   - Findings 4–7 add about 45 raw lines to T103 (about 1,785 at 3.4) and about 30 to T103a (about 1,800). Expect T103's cut and T103a's `appr` cut.
   - FIX.18's resume initiator adds about 40 raw (about 1,156). The checkpoints and stop-past figures are useful.
15. **Records: correct.**
    - The rows (FIX.18 shares 107a ahead of T103a), the Plan extensions lines and the CURRENT STATE edits are right.
    - D-T103-1 follows D-T102-1's form, and the date rule is met.
    - ADR-432 is the next free id.
    - No host path appears anywhere.
    - PHASE LOG bytes with placeholders, then filled: FIX.18 1,242/1,265; T103a 1,454/1,477; T103b 1,378/1,401; T103h 1,540/1,563; division line 893/928. Event words are `inserted` and `divided`.

**Replacements**
```
1 S: «how a replayed trial's start resolves in E2 (the receipt journal is in memory, ADR-312)» ⇒ «how a replayed trial's start resolves in E2 (ADR-357, amending ADR-312 for `runs/start`: its receipt is rebuilt from the run's header, `run-created@2`'s `submission`, so a replay answers `replayed: true` with the recorded run and calls no `launch`, and `ask` never sees it; ADR-313:49 predates it); who then resumes the refused subject (the runner only waits on its terminal, `evals`' `runner.ts:302–326`; ADR-313:50); whether a later engine scores an earlier trial again in a new scoring run (`evals`' `scoring.ts:163`, from `runner.ts:341`'s empty `scoring`)»
2 S: «route: FIX.18's insert reads all six.» ⇒ «route: FIX.18's insert reads all eight.»
3 S: «with two children asking at once, the gate admits one request and holds the second until the first answers;» ⇒ «with two children asking at once, the gate admits one request and the second is refused `budget_exhausted` (`["limits", "model-requests"]`) and stops the job, as `LegRun.request` refuses it in process (`legs/jobs.ts:328–332`), never queued;»
4 S: «A refusal reaches the child's slot typed, as in process.» ⇒ «Each message names its replicate, so the job process's `Lv01Pacer` (`legs/lv01.ts:175–270`) opens and paces the steps as in process; a concurrent request is refused and stops the job as in process, never queued; a refusal reaches the child's slot typed.»
5 S: «   - it never signals a process it did not start: no pid read from a line, a file or a listing is ever a kill target.» ⇒ «   - it never signals a process it did not start: no pid read from a line or a listing is ever a kill target, and the one file read is the teardown's: only a group the case's own fence registry recorded under the case's own HOME, not `exited`, whose leader is still the recorded process by its start time (the product fence's check, `sandbox`'s `src/macos/fence.ts:199–208`, which `lv03-job.test.ts:226–242`'s signal-0 probe lacks); a row it cannot so confirm is recorded and fails the case, never signalled.»
6 S: «the teardown skipped (a live group remains, and the case fails).» ⇒ «the teardown skipped (a live group remains, and the case fails); a fence row whose leader's start time differs from its `startedAt` signalled.»
7 S: «It builds the composition and the run over the job world's HOME in one of two modes, start and resume, and reports each aim on one IPC line, then holds.» ⇒ «It builds the composition and the run over the job world's HOME in one of two modes, start and resume, and reports each aim on one IPC line, then holds; it exits when its IPC channel closes (the sidecar's lifeline form, `child/sidecar.mjs:16–17`). In resume mode it maps the resumed run to its replicate before the run is built, from the run's recorded operation (`run-created@2`'s `submission`, ADR-357), since `Lv01Pacer.replicate` reads only a launch's operation or its in-memory map (`legs/lv01.ts:207–216`) and an unmapped run's every request is refused `not_admitted` (:223–225), its injection and request shape lost; it arms no aim unless the case names a later kill. A plain run's operation is never of the eval form `trial-<32 hex>.<n>`, so FIX.18's refusal never meets it.»
8 S: «load in a plain Node child under the prelude and type stripping, on v24.22.2 and v26.13.0 |» ⇒ «load in a plain Node child under the prelude and type stripping, on v24.22.2 and v26.13.0; `legs/lv01.ts` imports `../support.js`, which calls vitest's `afterEach` at load (`test/support.ts:28`, :63), as `test/job-support.ts` calls `afterAll` (:14, :117), so the plain form needs the resolve hook to give `vitest` a stand-in, or fails |»
9 S: «a scripted `shell` call in the `argv` form under the host's `/usr/bin/env` grant, held after the inner `exec`, killed;» ⇒ «a scripted `shell` call in the `argv` form under the host's `/usr/bin/env` grant, its `cwd` under `<eval root>/subjects/` (the grant's include, `legs/lv01.ts:398–406`; a plain run's workspace is the eval root, :359, which the grant does not cover), held after the inner `exec`, killed;»
10 S: «A sandbox runtime abort (ADR-408) or a signal death is recorded with its lines, never retried;» ⇒ «A sandbox runtime abort (ADR-408) or a signal death other than the harness's own SIGKILL of its engine child and the fence's stop of the surviving group is recorded with its lines, never retried;»
11 S: «or leaves the run unpriced (D-T101e-5);» ⇒ «or leaves the run unpriced (D-T101e-5), and whether `spendOf` (`legs/lv01.ts:509–543`, which prices only `model.call.completed` and `model.call.failed` cost records) counts the cut-off call, so a job's logged spend is never below its bill;»
12 S: «INJ-02e, -02s, -02t, -02n and the scope records of INJ-02j, -02m, -02g and -02p are T103c's (107c);» ⇒ «INJ-02e, INJ-02s's B3 branch, -02t, -02n and the scope records of INJ-02j, -02m, -02g and -02p are T103c's (107c);»
13 S: «CELL-02c, HOST-02r, -02q, -02f and the per-job entries are T103e's (107e);» ⇒ «CELL-02c with INJ-02s's unattended branch, HOST-02r, -02q, -02f and the per-job entries are T103e's (107e);»
14 X: «  3. how a replayed trial's start resolves in E2, whose receipt journal (ADR-312) is new: to the recorded run (resumed) or to a new run;» ⇒ «  3. how a replayed trial's start resolves in E2: by ADR-357 (`ledger`'s receipt journal over the store, `composed-engine.ts:12–14`, :972) to the recorded run, `replayed: true`, with no `launch` and so no `ask`, the run still suspended; so who resumes it once the eval registers (the runner only waits on its terminal, `evals`' `runner.ts:302–326`), and whether a later engine scores an earlier trial again in a new scoring run (`evals`' `scoring.ts:163`);»
15 X: «  4. whether E2's start-up sweep runs before an eval can register (T94h; ADR-313's "the eval does not wait for the start-up sweep"), so that deliverable 3 is load-bearing for every kill's resume and not only CELL-02c's;» ⇒ «  4. whether E2's start-up sweep runs before an eval can register (T94h; ADR-313's "the eval does not wait for the start-up sweep"; at `40141b5e` it does: `run` needs the started engine role, `eval-path.ts:510–515`, whose start begins the sweep, `composed-engine.ts:744–756`), so that deliverable 3 is load-bearing for every kill's resume; and, since deliverable 3 as drafted makes every start-up sweep refuse an eval subject, how REQ-PLAT-315 (spine: "Engine startup performs a bounded roots-before-children sweep of eligible suspended runs"), REQ-POS-405 ("a boot sweep resumes claimed runs"), CELL-02c (corrections line 11) and INJ-02i (line 19: "each boot sweep resuming the run") are still met. The coordinator rules the form here; the drafter's notes P-E and the review's recommendation: the eval's mapping bound before the engine role starts, so the start-up sweep itself resumes an eval subject on its case's inputs and deliverable 3 refuses only a subject whose eval is not bound;»
16 X: «ADR-312 (the receipt journal), » ⇒ «ADR-312 and ADR-357 (the receipt journal; `runs/start`'s rebuilt from the run's header), »
17 X: «2. **The replayed trial's scoring.** When the eval's runner replays a trial whose subject run started before the restart (P1's reading 3), the eval path enters that trial in `subjects` with its bound case and root, so the scorer's seams find it and the run is scored; its report counts the trial once.» ⇒ «2. **The replayed trial's resume and scoring.** When the eval's runner replays a trial whose subject run started before the restart (P1's reading 3; ADR-357), the eval path enters that trial in `subjects` with its bound case and root, so the scorer's seams find it and the run is scored; a suspended subject is resumed on its inputs (deliverable 1) by the initiator the coordinator rules at the insert on P1's readings 3 and 4, never left waiting; its report counts the trial once, and a trial an earlier engine already scored is read as the coordinator rules there.»
18 X: «Mutant: the replayed trial not entered (the scorer answers `trial_unknown`).» ⇒ «Mutants: the replayed trial not entered (the scorer answers `trial_unknown`); the suspended subject not resumed (the runner never reads its terminal).»
19 X: «which then ends at a group without a close (its holder read dead, FIX.12)» ⇒ «which then ends at a group without a close (its lease released, as `test/recovery-support.ts:212–242`'s crash leaves it, so engine 2's sweep reads it actionable; a lapsed lease reads `unproven` and is skipped, `ledger`'s `src/sweep.ts:131`)»
20 X: «and `reference-agent`'s LV-01 and LV-03 fixture jobs pass unchanged.» ⇒ «and `reference-agent`'s LV-01 and LV-03 fixture jobs and T103's landed cases, its P1 case aside, pass unchanged.»
21 X: «  - a landed case changes its result;» ⇒ «  - a landed case changes its result, other than T103's P1 case, which shows gap 1 and whose expectation this fix reverses into its regression, named in the PR;»
22 X: «  6. which code `sdk` already raises that deliverable 3's refusal reuses (the eval path's own, such as `eval_operation_unmapped` or `subject_not_started`, or the sweep's).» ⇒ «  6. which code `sdk` already raises that deliverable 3's refusal reuses: the review reads `eval_operation_unmapped` (`eval-path.ts:490–494`); `subject_not_started` is `evals`' (`runner.ts:277–287`), not `sdk`'s.»
23 X: «how the mapping reads the run's start record (P1's reading 2);» ⇒ «how the mapping reads the run's start record (P1's reading 2: `run-created@2`'s `submission.operation`, ADR-357 decision 1; `ask` is synchronous, `composed-engine.ts:165`, so the read is `buildOf`'s, :695–700, reaching `ask` on the launch, a `LiveRunLaunch` member `pnpm api` sizes);»
24 A: «the next engine child's start-up sweep refuses the eval subject while no eval runs (FIX.18), the child registers the job's eval again, and the eval path resumes the subject on its case's inputs and scores it (FIX.18).» ⇒ «the next engine child resumes the eval subject on its case's inputs through the initiator FIX.18's insert rules, and the eval scores it (FIX.18).»
25 A: «child n+1 registers the job's eval, its sweep having refused the subject (FIX.18), resumes the subject on its case's inputs and scores the trial; then it starts the next replicate.» ⇒ «child n+1, in T103's resume mode (the replicate mapped from the run's recorded operation, the aim not re-armed), registers the job's eval, has the subject resumed on its case's inputs by FIX.18's initiator as ruled, and its trial scored; then it starts the next replicate. Each step returns its run's spend over every segment (`spendOf`, `legs/lv01.ts:509–543`, read by the child that sees the terminal and sent over the gate), since the job process holds no `Captured` (:654) and a step with no cost holds the job (`legs/jobs.ts:134–135`); a refused resume stops the job at once through its `stop()`.»
26 A: «a trial resumed in the same child.» ⇒ «a trial resumed in the same child; the resuming child's replicate left unmapped (its requests refused `not_admitted`); the aim re-armed on the resume; a step with no cost.»
27 B: «each bound through T101d's `LV01_BINDINGS` (LV-01's rows, claimed in LV-01's claim report as T103g regenerates it).» ⇒ «each bound through T101d's `boundClaims` with LV-02's cell ids given by its `bindings` parameter (`legs/lv01-bindings.ts:58`), since lines 112 and 118 name no catalogued cell and `LV01_BINDINGS` carries none for them (:46–52); LV-01's rows, claimed in LV-01's claim report as T103g regenerates it.»
28 B: «If no public lease or clock input reaches the child to pass its lease without a wall-clock wait, stop and return the evidence (the drafter's notes P-I).» ⇒ «The public input is the composition's clock (`Lv01Deps.clock`, `legs/lv01.ts:106`, :449–450), which the SQLite store's lease expiry and open-run reading take (`sdk`'s `defaults/roles.ts:403`; `ledger`'s `src/sqlite.ts:889`, :960, :986): the taking engine runs on a clock past the paused holder's expiry. If that route does not reach the child, stop and return the evidence (the drafter's notes P-I).»
29 B: «a second engine process, opened on the same home through the public composition, appends model-free records while a run writes.» ⇒ «a second engine process, opened on the same home through the public composition in T101c's HOST form with no provider key imported (Q7's fourth condition), appends model-free records while a run writes.»
30 BL: «D-T103-1 and eight LV-02 rows take notes at the close» ⇒ «D-T103-1 and eight kind-V rows take notes at the close»
31 BL: «D-T103-1 and eight LV-02 rows noted at close» ⇒ «D-T103-1 and eight kind-V rows noted at close»
32 H: «  - real `/usr/bin/sandbox-exec` and real SIGKILLs of engine children only in the paid jobs, in deliverable 3's pre-flight and in landed real files;» ⇒ «  - real `/usr/bin/sandbox-exec` only in the paid jobs, in deliverable 3's pre-flight and in landed real files; SIGKILLs of engine children there and, over the fixture backend, in the fixture mode (the drafter's notes P-B, as ruled);»
33 H: «**A killed run whose resume is refused** (and which never ends) is one failed attempt, its trial unscored and its rows held;» ⇒ «**A killed run whose resume is refused** (and which never ends) is one failed attempt, its trial unscored and its rows held, and the step stops its job at once through `stop()`, never waiting out the 145-minute timer;»
34 HL: «LV-02's HOST cells bind to LV-02's own paid job stores, on the same build as the LV-01 gate run. Nothing else here changes.» ⇒ «LV-02's HOST cells bind as the coordinator's ruling on the drafter's notes P-C at T103e's insert gives them (drafted: LV-02's own paid job stores, on the same build as the LV-01 gate run). Nothing else here changes.»
35 S: «Offline, every case uses a fake key (`contracts.fakeCredential`, pinned apart from the fixture keys in use, T102a's lesson).» ⇒ «Offline, every case uses a fake key (`contracts.fakeCredential`, pinned apart from the fixture keys in use, T102a's lesson), and the census over every kill's store and logs is registered with that key's fingerprint (`test/job-support.ts:247–260` registers index 7 only), so AC4's planted-key mutant is found.»
```

**Cross-part findings** (reviewer B's parts; no replacements)
- **T103d.** INJ-02i says "each start-up sweep resuming the run" (:48). As drafted, FIX.18's refusal makes the sweeps of children 2–6 refuse `mid` r2's subject (finding 2). INJ-02i's five pre-egress holds also each leave a reservation that REQ-KRN-136 charges at its bound on the next resume (`composed-resume-ledger.test.ts:83–104`). Those charges count against the run's USD 0.30 envelope, so P11 should size them.
- **T103e.**
  - CELL-02c's sweep clause has the same dependency on finding 2.
  - CONFIG's `gcBatch` is 256 (`test/support.ts:51`), so AC1's "a third eligible run past `gcBatch`" mutant cannot fail with three runs, and `lv01Engine` exposes no profile input to lower it.
  - The parked third trial leaves the runner waiting (ADR-313:50) unless it is answered or cancelled.
- **T103g.** Deliverable 6 and AC6's "signal death, never retried" should exempt the harness's own SIGKILLs and the fence's stop of INJ-02e's group.
- **T103c to T103e.** Every resumed run rests on T103's resume-mode mapping (finding 6), for example INJ-02o's unattended request shape on resume.
- **T103c.** `b3` takes LV-01's unattended, channel-less request, so INJ-02s's repeat needs fresh authority that "by default asks", with no channel to answer. T103c's stop covers parking only.
- **Drafter process.** notes § 9 records two validator runs; its START said run once.

**The drafter's points**
- **P-A:** agree. `Lv01Job` is one case at K (`lv01.ts:66–73`), `lv01Eval` builds a one-case version (:454–490), and T101e's three one-case jobs are the precedent.
- **P-B:** agree. T73's crash children are SIGKILLed by their handle in every gate run (`effects` `test/crash/harness.ts:144`). Watch per-file times, though: each fixture kill starts a composition and a custody sidecar.
- **P-E:** agree that the refusal is load-bearing. With `running` unset, `ask` answers nothing and `inputsOf` falls back to the host's inputs (`eval-path.ts:475–478`; `composed-engine.ts:642–644`). But no order exists at 40141b5e that lets the cut be taken, and the refusal as drafted forecloses the boot sweep (finding 2). I recommend binding the eval before the engine starts.
- **P-F:** agree; this is FIX.17's form (`106a_FIX.17…:94–96`).
- **P-G:** agree. T102g had no pause after its last job, so a reply word is needed here.
- **P-H:** T102g, measured at about 3.0 with the shared helpers already in place, is a closer model than T101e's 5.0. Pricing at 3.4 is credible; re-price at the insert.
- **P-I:** a public route exists. The composition's clock is passed through the reference engine (`src/engine.ts:437`), into `storePort` (`live.ts:216`), to `openSqliteStore` (`roles.ts:403`). The lease expiry (`sqlite.ts:889`, :986) and the open-run read (:960; `ledger.ts:1784–1786`) both use it. Keep the stop as a fallback.
- **P-J:** agree, per T102g's correction line of 2026-12-23T06:57:35Z.
- **P-K:** confirmed by script. 34 OPEN rows name T103 or LV-02, and the 27 owned by T103 at GATE-LIVE-0 match the drafter's list.
- **P-L:** agree, per ruling 1 for T102g, point 1.

**Operator points**
- Conditional on finding 2: if no FIX.18 form lets engine startup's sweep resume eval subjects on their case's inputs, then either REQ-PLAT-315 (spine) and REQ-POS-405's boot-sweep clause hold at GATE-LIVE-0 (at most 113 of 118 spine rows), or CELL-02c and INJ-02i run unscored. The second option changes the evidence class, which is the operator's call. Otherwise none.

**Validator:** tree mode, one foreground run on a fresh `archive` copy, with every block placed once (checked). `<date>` was 2026-12-23T10:13:43Z. Result: 0 violations and 148 warnings, which are the 147 accepted lines plus the expected `ledger` line saying `nextTicket` 'T103h' is not the lowest unlanded row ('T103'). No other warning.

**Writes:** none outside `<scratchpad>/T103-split-review-A/`, which I deleted (`test ! -e` passed). One deviation: `python3 -I -B` read `BUILD/tools/accepted-warnings.txt` in place, read-only, rather than a copy in my directory.

harness: claude-code/claude-opus-5-5/xhigh
