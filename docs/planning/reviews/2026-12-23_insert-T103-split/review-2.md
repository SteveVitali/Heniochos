REVIEW REVISE

All inputs re-hashed and matched: the START 121e241b…bd3, T103's contract 3c9b9058…841d1a (16 notes), the coordinator's files, the three round-1 returns and all 20 rev-3 files. I read at 40141b5e only. There are 3 blocking and 5 advisory findings. All 31 replacements were applied in order to a copy of rev-3 in my directory, and each matched exactly once.

**Ruling 2's points in rev-3.** Points 3 to 14 are carried correctly. The parts are: 3 (T103d deliverable 3, AC3), 4 (T103d deliverable 6), 5 (T103e, T103g, the T106 note), 6 (T103e deliverable 2, D-T103e-1, T103f, T103c's stop), 7 (P8, T103e deliverable 3, T23), 8 (`ledger.ts:379–395`), 9 (teardown, OPEN FINDINGS line), 10 (P2), 11 (cuts; the arithmetic checks out), 12, 13 (`AFTER-GO T103h` everywhere) and 14. Point 2 is carried except for findings 1 and 2. The round-1 replacements I re-read still hold at 40141b5e: the receipt journal (`composed-engine.ts:12–14`, :972), `jobs.ts:328–332`, `fence.ts:199–208`, `lv01.ts:207–225`, :398–406 and :509–543, `support.ts:28`, :48 and :63, `job-support.ts:14`, :117 and :247–260, `sweep.ts:131` and :120–146, `ledger.ts:549–573` and :1786, `sqlite.ts:648`, `coding.ts:354`, `operations.ts:132–135`, and `evidence.ts:22`, :117–137 and :212.

**Findings**
1. **BLOCKING (X, XL, N): (c)'s second clause cannot be met inside `sdk`, but X's "Points left to the worker" says it can.** Class: a seam claimed that the code does not have.
   - The runner scores every trial it walks with `scoring: []` (`runner.ts:339–347`). `attempt` always opens a new scoring run through `open` (`scoring.ts:145–231`).
   - `sdk`'s hooks into the runner (`open`, `seams`, `reader`, `datasets`) can only create a run or refuse. A refusal is `scoring_run_refused`, which throws out of the whole eval.
   - `contracts`' `LedgerReader` lists no runs (`run/seams.ts:64–77`), so `evals` cannot find an earlier score by itself.
   - In T103a's step, each child re-walks every trial from r1 (`runner.ts:385–393`). Without the clause, every later child scores every earlier trial again: 10 extra scoring runs per K = 5 kill job, 40 in all.
   - Smallest fix: an `evals` change. It adds one optional `LocalTaskDeps` seam, which `trial` asks before `scoring.attempt` and which `sdk` answers from the scope's runs. That is about 100 raw (about 340 at 3.4), plus `evals`' version move and `sdk`'s range.
   - So the coordinator chooses at FIX.18's insert between that change and the named cut. Replacements 4, 6, 9, 14, 17, 31.
2. **BLOCKING (X, XL, A, N): a later `eval` call races the bound sweep in two ways.** Class: a seam claimed that the code does not have.
   - **Empty mapping.** `walk` sets `running = now` (`eval-path.ts:589`) before it fills `trials` (:592–605), and that fill waits on custody seals (:595). A bound sweep resume, or an approval takeover, that reaches `ask` in that window meets an empty mapping. FIX.18's (d) then refuses it, the sweep skips it, and the runner waits on it forever (ADR-313:50).
   - **`sweep_pending`.** `sweeping` clears only after a resumed run's exit settles (`composed-engine.ts:751–756`; `composed-resume.ts:346`). The runner moves on as soon as the terminal commits (`runner.ts:302–326`), scores, then starts the next trial. A `launch` in that window is refused `sweep_pending` (:771–773), which becomes `subject_not_started` (`runner.ts:276–283`) and ends the whole eval with no report (`eval-path.ts:520–523`).
   - T103a's step opens this window in every resuming child. It is timing-dependent, so a fixture pass does not rule it out in a paid job. The fix belongs in (b), inside `sdk`: about 30 raw more, giving FIX.18 about 1,258 at 3.4 (checkpoint 765, stop past 820; 1,139 after the cut). Replacements 1, 3, 5, 7, 8, 10–13, 15, 16, 25, 27–30.
3. **BLOCKING (S): Q7's first condition has no mutant.** That condition is an explicit environment, never the job's whole one. T103's AC4 and T103h's AC2 hold only conditions 2 to 4. Class: a check that can pass a miss. Replacements 21, 22.
4. **Advisory (S): a killed child's request stays open in the gate.** `LegRun.request` counts a request until its `call` settles (`jobs.ts:328–338`). A child SIGKILLed mid-stream (the mid-step kill, INJ-02i's holds) never settles its call unless the gate ends it when the channel closes. Otherwise the next child's first request is refused. Replacements 18, 19.
5. **Advisory (S): the teardown is stricter than the fence.** `fence.ts:204–207` stops a group whose leader has gone, since its id is not reused while a member lives. T103's text would fail the case instead and leave that group alive. Replacement 20.
6. **Advisory (A): `appr` is resumed by the approval's takeover, not by the sweep.** The sweep reads the run `waiting` and skips it (`sweep.ts:146`; T103's own P12). The answer's F7 takeover then resumes it through `buildOf` (`composed-engine.ts:814–840`). T103a's deliverable 7 and its AC4 mutant should say so. Replacements 23, 24.
7. **Advisory (X): (d) also refuses a cancel.** The parked cancel goes through `buildOf`/`inputsOf` (`composed-engine.ts:679–693`), so the subject of an abandoned eval cannot be cancelled. ADR-433 and REC.2 should record this. Replacement 2.
8. **Advisory (E): CELL-02c's waiting run should be ruled at T103e's insert, not left to the worker.**
   - An answer works only after both swept subjects end, because its takeover claims the one live-run slot (`composed-engine.ts:459–467`). It also depends on the approval's deadline.
   - A cancel grades the trial by its recorded cause (`trial.ts:27–34`), which may need a `DESIGNED` entry beyond the one change to T100d's file that point 4 allows.
   - Replacement 26.

**The START's questions on FIX.18.**
- **A public way to bind at construction:** none exists at 40141b5e. `LiveCoreDeps` has no eval member (`live.ts:83–104`), the eval path is built inside the composition (:190–200), and it registers only in `walk`, which needs the started engine (`eval-path.ts:511–515`). FIX.18 can add one in `sdk` alone: every type involved is `sdk`'s (`LiveCoreDeps`, `EvalRequest` :66, `LiveRunLaunch`, `EvalRunInputs` :165), `trialId` is already imported (`eval-path.ts:46`), and the engine port's callback (`live.ts:218–233`) can resolve the case data before `startEnginePlane`. That needs no `contracts` change and no new package.
- **Whether the sweep then resumes a bound subject on its case's inputs:** yes. The sweep's resume goes `resumed` → `taking` → `buildOf` → `inputsOf` → `i.evals` (`composed-engine.ts:643`, :715), the same `ask` that `live.ts:228` passes. A SIGKILLed holder reads `holder_dead`, so the run is actionable. `buildOf` must read `submission` (`headerOf` reads only principal and conversation, :193–208), and the resume must skip `freshWorkspace` (`eval-path.ts:496–497`). Two exceptions: `appr` (finding 6) and the races in finding 2.
- **Whether (c) needs `evals`:** yes, as finding 1 gives it.
- **The `sweep_pending` race:** finding 2.
- **The stop and its two operator points:** stated as ruled (114 minus REQ-PLAT-315 is 113; REQ-POS-405 is not a spine row). Since (a), (b) and (d) need no `contracts` change or new package, the stop should not fire. Only (c)'s second clause meets the "outside `sdk`" stop, and finding 1 moves that decision to the insert.

**Checked and clean**
- **Kill harness:** kills by own handle with `signalCode` (`harness.ts:137–147`); no reported pid is ever a target; P2's fallback as point 10 gives it; the gate refuses and never queues; resume-mode mapping; spend over every segment, with the cut-off call's charge.
- **Paid path:**
  - No credentialed, provider or non-loopback call before `PAID-GO`: the real cases run under `env -i` and refuse while the key is set, fixture mode refuses the key, and the dry admissions stop at admission over a refusing transport.
  - STOP-PAID lifts and restores only in the job process. Kills reach only engine children, and the child's requests pass the job's gate, which checks STOP-PAID per step (`jobs.ts:351`). So a kill cannot leave it lifted; a SIGKILL of the job process itself could, as at T102g.
  - Also clean: the scratch journal copy, the tariff, the body bound, reasoning `off`, a pause after each job with `AFTER-GO`, the per-cell line check, and one TMPDIR root.
- **Rulings 4–8 and 11 carried; each part's checks run on its own code:** clean apart from finding 3.
- **File:line citations:** true at 40141b5e, apart from finding 5 and one range: `evidence.test.ts`' case is :240–262 (notes say :238–263).
- **Records:**
  - Rows: FIX.18 shares 107a ahead of T103a; the Plan extensions lines are right.
  - PHASE LOG: no landing word; event words `inserted` and `divided`.
  - CURRENT STATE edits are right.
  - New DEFERRALS rows have D-T102-1's 7 columns.
  - ADR-432 to ADR-441 are free (ADR-431 is the last).
  - `sdk` is 0.20.0 and `reference-agent`'s peer is `^0.20.0`.
  - The OPEN FINDINGS line is right, and no host path appears anywhere.
- **Sizes:** all arithmetic checked against about 1,750 at 3.4. FIX.18 is 1,258 with finding 2, and about 1,600 if the `evals` form is released.

**Validator:** run once, tree mode, at 2026-12-23T11:13:14Z, over a fresh archive of 40141b5e.
- **What I placed, each exactly once:**
  - T103's note, the teardown OPEN FINDINGS line and the division line;
  - nine rows after 107 and nine contracts;
  - nine Plan extensions lines and nine `inserted` lines;
  - T103h's CURRENT STATE and FIX.18's OPEN FINDINGS line;
  - T103h's four notes.
- **Result:** 0 violations and 148 warnings. Those are the 147 accepted lines, all seen, plus the expected `nextTicket 'T103h'` ledger line, and nothing else. I read `BUILD/tools/accepted-warnings.txt` from the work tree, since it is gitignored.
- **PHASE LOG bytes, filled:** division 928, FIX.18 1,359 (1,361 after replacement 16), T103a 1,513, T103b 1,402, T103c 1,388, T103d 1,519, T103e 1,534, T103f 1,387, T103g 1,369, T103h 1,591.

**Replacements**
```
1 X: «A `runs/resume`, an unpark or a cancel of a bound subject is answered over the same inputs.» ⇒ «A `runs/resume`, an unpark, a cancel or an approval's takeover of a bound subject is answered over the same inputs. **A later `eval` call of the bound version** keeps the bound mapping in force from its first statement, so no resume meets an empty mapping while its walk reads its cases (`eval-path.ts:589–605`), and waits for the start-up sweep's end before its runner's first start, so no start of it meets `sweep_pending` (`composed-engine.ts:751–756`, :771–773), which would reach the runner as `subject_not_started` and end the whole eval with no report (`evals`' `runner.ts:276–283`; `eval-path.ts:520–523`; ADR-313:47).»
2 X: «A plain run (an operation not of the eval form, or none recorded) never meets the refusal and resumes on `LiveRuns.run`'s inputs as before.» ⇒ «A plain run (an operation not of the eval form, or none recorded) never meets the refusal and resumes on `LiveRuns.run`'s inputs as before. ADR-433 records that the suspended subject of an eval no later engine binds is so refused its resume, unpark and cancel alike, a reading for REC.2 beside D-T94i-1.»
3 X: «the eval resuming the subject itself (a second resume, and the case fails).» ⇒ «the eval resuming the subject itself (a second resume, and the case fails); the later `eval` call's walk replacing the bound mapping with an empty one (a sweep resume held until that walk begins is refused `eval_operation_unmapped`, and the case fails); the wait dropped (the swept subject's exit held past its terminal, the runner's next start is refused `sweep_pending` and the eval ends `subject_not_started`, and the case fails).»
4 X: «one scoring run per trial attempt), **enforced» ⇒ «one scoring run per trial attempt, unless the named cut is taken), **enforced»
5 X: «  | (b) the sweep is the one initiator, on the case's inputs | AC2 | the host's inputs; a second resume by the eval |» ⇒ «  | (b) the sweep is the one initiator, on the case's inputs | AC2 | the host's inputs; a second resume by the eval |\n  | (b) a later `eval` call keeps the binding and starts after the sweep | AC2 | the mapping replaced; the wait dropped |»
6 X: «  - how (c)'s single score is met inside `sdk` (the scorer's seams and `open` are `sdk`'s, `eval-path.ts:572`, :576–586);» ⇒ «  - how (c)'s first clause is met inside `sdk` (the scorer's seams, `eval-path.ts:576–586`, find the replayed trial's bound case and root). **(c)'s second clause is not met inside `sdk`:** the runner scores every trial it walks, the trial's `scoring` always empty (`evals`' `runner.ts:339–347`); `attempt` always opens a new scoring run through `open` (`scoring.ts:145–231`), whose only answers are a new run or a refusal that ends the eval (`scoring_run_refused`); and `contracts`' `LedgerReader` lists no runs (`run/seams.ts:64–77`), so `evals` cannot find an earlier score itself. Its smallest form is an `evals` change: an optional `LocalTaskDeps` seam that `trial` asks before `scoring.attempt` (:346–347), answered by `sdk` with the scoring run its scope already holds for that subject terminal and trial (its header's cause and correlate, `scoring.ts:209–221`), whose score is read back as :348–354 reads a new one; about 100 raw across the two packages (about 340 at 3.4), `evals`' version as the gate sizes it with `sdk`'s `^0.3.0` range. The coordinator rules at this fix's insert, before its worker starts, between that form and the named cut;»
7 X: «  - how a later `eval` call meets the binding it was constructed with;» ⇒ «  - how a later `eval` call keeps the binding it was constructed with and waits for the sweep's end (deliverable 2; the plane's sweep promise, reached inside `sdk`), recorded in ADR-433;»
8 X: «\n  - **the order with `launch`'s `sweep_pending`:** while the sweep awaits a resumed subject's exit, `launch` refuses `sweep_pending` (:739–743, :771–773), which reaches the runner as `subject_not_started` (ADR-313:47). The worker reads whether the runner's next start, after the swept subject's terminal and its score, can meet it, and records the reading in ADR-433; a form that needs a change beyond (a) to (d) to clear it is a stop.» ⇒ «»
9 X: «the same `PLAN-CHECK FIX.18`, which the coordinator rules.» ⇒ «the same `PLAN-CHECK FIX.18`, which the coordinator rules, unless its ruling at this fix's insert released (c)'s `evals` form or took the named cut (Points left to the worker).»
10 X: «point 2, about 340 raw):» ⇒ «point 2, about 340 raw; about 370 with deliverable 2's order with a later `eval` call):»
11 X: «  | (b) the sweep's resume of a bound subject / its cases | 20 | 45 | 221 | 189 |» ⇒ «  | (b) the sweep's resume of a bound subject and a later `eval` call's order / its cases | 30 | 65 | 323 | 276 |»
12 X: «  | **Total** | 130 | 210 | 1,156 | 986 |» ⇒ «  | **Total** | 140 | 230 | 1,258 | 1,073 |»
13 X: «stop past 720 (priced about 663 at 3.4 to that point)» ⇒ «stop past 820 (priced about 765 at 3.4 to that point)»
14 X: «each earlier trial's second scoring run then recorded and each report still counting the trial once, for about 1,037 here.» ⇒ «each earlier trial then scored again by every later engine's eval (in T103a's step up to K − 1 more scoring runs a trial, 10 in each K = 5 kill job and 40 in all, model-free, each naming attempt 1 again, `scoring.ts:163`) and each report still counting the trial once, for about 1,139 here.»
15 XL: «About 340 raw: about 1,156 at 3.4 and 986 at 2.9. Checkpoint after the binding and the sweep's resume (stop past 720)» ⇒ «About 370 raw: about 1,258 at 3.4 and 1,073 at 2.9. Checkpoint after the binding and the sweep's resume (stop past 820)»
16 XL: «About 340 raw: about 1,156 at 3.4, 986 at 2.9; checkpoint after the binding and the sweep's resume (stop past 720)» ⇒ «About 370 raw: about 1,258 at 3.4, 1,073 at 2.9; checkpoint after the binding and the sweep's resume (stop past 820)»
17 XL: «(then each LV-02 job's store holds a second scoring run for each earlier trial, and the REC.2 row names it)» ⇒ «(then every later engine child's eval scores each earlier trial again, up to K − 1 more scoring runs a trial, and the REC.2 row names them)»
18 S: «a concurrent request is refused and stops the job as in process, never queued; a refusal reaches the child's slot typed.» ⇒ «a concurrent request is refused and stops the job as in process, never queued; a refusal reaches the child's slot typed. A request in flight when its child is killed (the mid-step kill, INJ-02i's holds) is ended when that child's IPC channel closes, so the job's count is back to zero before the next child asks.»
19 S: «the count kept per child. *(deterministic» ⇒ «the count kept per child; a killed child's request left open (the next child's first request is refused, and the mid-step case fails). *(deterministic»
20 S: «whose leader is still the recorded process by its start time (the product fence's check, `sandbox`'s `src/macos/fence.ts:199–208`, which `lv03-job.test.ts:226–242`'s signal-0 probe lacks)» ⇒ «whose leader, where still present, is the recorded process by its start time (the product fence's check, `sandbox`'s `src/macos/fence.ts:199–208`, which `lv03-job.test.ts:226–242`'s signal-0 probe lacks; a group whose leader has exited keeps its id while a member lives, so the fence stops it too)»
21 S: «Mutants: the key in another child's environment;» ⇒ «Mutants: the engine child spawned with the job process's environment whole (a planted name outside the allowlist reaches the child, and the case fails); the key in another child's environment;»
22 S: «| the key's path (Q7) | AC4 | the key in another child;» ⇒ «| the key's path (Q7) | AC4 | the child given the job's whole environment; the key in another child;»
23 A: «so its own start-up sweep resumes the subject on its case's inputs (FIX.18's (b)); the child» ⇒ «so its own start-up sweep resumes the subject on its case's inputs (FIX.18's (b)); for `appr` the sweep reads the run `waiting` at its unanswered approval and skips it (`ledger`'s `src/sweep.ts:146`), and the harness's answer resumes it through the approval's takeover (`composed-engine.ts:814–840`), over the same bound inputs (`buildOf`, :695–732); the child»
24 A: «(its sweep's resume is refused `eval_operation_unmapped`, the trial unscored, and the case fails)» ⇒ «(its sweep's resume, or for `appr` its approval's takeover, is refused `eval_operation_unmapped`, the trial unscored, and the case fails)»
25 A: «or the runner's next start meets `sweep_pending` (a finding» ⇒ «or the runner's next start meets `sweep_pending` despite FIX.18's wait (a finding»
26 E: «the worker names which in ADR-438,» ⇒ «the coordinator rules which at this insert from P12's reading, and ADR-438 records it: an answer only after both swept subjects' terminals (the answer's takeover claims the one live-run slot, `composed-engine.ts:459–467`, and a running subject refuses it `run_limit_reached`) and within the approval's deadline; or a cancel, its trial graded by its recorded cause under `evals`' `DEFAULT_TRIAL_POLICY` (`src/trial.ts:27–34`; `operator` is `excluded`), read only as T103f's table and T100d's assembly already read it, never by a `DESIGNED` entry beyond T103d's;»
27 N: «| | (b) the sweep's resume of a bound subject, and its cases | 20 | 45 | 221 | 189 |» ⇒ «| | (b) the sweep's resume of a bound subject and a later `eval` call's order, and its cases | 30 | 65 | 323 | 276 |»
28 N: «| | **total** | 130 | 210 | **1,156** | **986** |» ⇒ «| | **total** | 140 | 230 | **1,258** | **1,073** |»
29 N: «| **all** | | 2,190 | 2,255 | **15,113** | **12,891** |» ⇒ «| **all** | | 2,200 | 2,275 | **15,215** | **12,978** |»
30 N: «| FIX.18 | (a) and (b) with their cases | 663 | 720 |» ⇒ «| FIX.18 | (a) and (b) with their cases | 765 | 820 |»
31 N: «only on the coordinator's ruling against point 2 (c); (a), (b) and (d) are never cut | 1,037 |» ⇒ «on the coordinator's ruling at FIX.18's insert, since `sdk` alone cannot meet it (otherwise an `evals` change); (a), (b) and (d) are never cut | 1,139 |»
```
Notes § 10.3 is left as rev-3's own record, so it keeps rev-3's FIX.18 figures.

**The reviser's points (§ 10.5)**
- **FIX.18's new named cut:** keep it. It is more than a narrowing, though: it is the only form `sdk` can meet alone (finding 1), and its cost was understated (replacement 14).
- **(c) and `evals`:** yes, it needs the runner change that finding 1 describes.
- **`sweep_pending`:** the race is real and affects every resuming child. There is also a second race the reviser did not name, the empty mapping (finding 2).
- **The two worst cascades (about 1,785):** they arise only if two upstream cuts both land, and they are about 2% over 1,750. Ruling at the insert is fine as written, and INJ-02n kept in T103c is the right candidate.
- **CELL-02c's waiting run:** finding 8.

**Operator points:** none. The choice in finding 1 is the coordinator's, since ruling 1's point 4 is a coordinator ruling.

**Writes:** nothing outside `<scratchpad>/T103-split-review-2/`. That directory is now deleted, and `test ! -e` passed.
