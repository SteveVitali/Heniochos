# T103 plan: LV-02, SIGKILL and resume at GATE-LIVE-0 (PLAN-CHECK)

Planner: claude-code/claude-opus-5-5/xhigh, 2026-12-23T09:09:36Z. Read-only: no code, branch, commit, test,
job, or paid, provider, credentialed or non-loopback call. Worktree read at `40141b5e`
(`stevenvitali/heniochos-spec1-t102g`). Hashes checked: START 83c0350c…aadee, T102g START a71c573c…dd5,
worker prompt a65c9a4f…a209, chain notes a32321a9…268c, contract 3c9b9058…841d1a (16 amendment notes
counted), spec 116c9cc4…6cafb36 (Amendment 2; the contract's Load line pins the older `134431b2…8bfa`).

## 0. The verdict in short

- **Total, whole ticket:** about 3,990 raw, **about 13,566 at 3.4 and 11,571 at 2.9**, plus one FIX part
  (about 300 raw: 1,020 / 870) and an optional second (about 150 raw: 510 / 435). It is far past 1,750, so
  a division into nine parts plus the FIX is proposed (§5), offline first and the paid runs last.
- **The kill mechanics** (§2) need no package change to *aim* a kill on the real backend: T102g's job file
  already passes the composition's own sandbox as `deps.sandbox` (`lv03-job.test.ts:296–300`), so
  `lv01.ts:352–353` applies an injection's wrapper over the real macOS backend.
- **But two landed gaps block the contract as written:**
  1. **A killed eval subject cannot be resumed with its case's inputs or scored after a restart**
     (ADR-313's own reading: "After a restart the eval is gone: the sweep's resume of such a subject takes
     `LiveRuns.run`'s inputs, the host's and not the case's", `docs/adr/ADR-313…:46`; `eval-path.ts:474–483`,
     :500–506, :571–578). A SIGKILL of the engine kills the eval runner with it. Without a fix, no LV-02
     composed cell is a scored eval, so none reaches `live-executed` by `live-legs.csv` line 3's evidence
     rule. **FIX.18 (sdk eval path) is proposed before the kill parts** (§5, Q1).
  2. **A composed resume re-executes only `write`, `edit`, the test command and materialise**
     (`run-tools.ts:939` `REEXECUTED`; `run-takeover.ts:329–345`). A read-only `shell` (class `observe`,
     `tools/src/shell.ts:56–57`) killed at B3 has the recovery action `reexecute`
     (`effects/src/recovery.ts:24–42`, :67), so its resume is refused `recovery_unsupported`
     (`resume_refused`). INJ-02j as written cannot run (Q2: an optional FIX.19, or a ruling).

## 1. Deliverables and ACs: what LV-02 reuses and what is its own

**Reused unchanged or by parameter only (T101 to T102g):**
- `test/job-support.ts` (Q5, ADR-431 decision 1): `ALLOWLIST`/`keepAllowed`/`fixtureStart` (by their
  allowlist and second-name parameters), `PATHS` (STOP-PAID `out/t101/STOP-PAID`, the round's journal,
  HUMAN-H2's records), `LIVE_LIMITS` (4,096), `G0_REASONING` (`off`), `JOB_MS` (145 min), `restore`,
  `withLifted`, `jobWorld` (the composition host's real product version and build, ADR-431), `roundAdmission`,
  `depsOf`, `drawnOf` (by its cell parameter: `LV-02` and `CELL-02c`), `scansOf`/`scanOf` (the four-pass
  byte scan, outside `test/legs/`), `census`, `readingsOf`, `head`, `buildOf`, `dryAdmission`, `refusingDeps`.
- **The launcher's form** (ADR-415, ADR-431 decision 2): `test/lv02-launch.mjs`, one job per invocation,
  `node --env-file=<main checkout>/.env test/lv02-launch.mjs "<paid|dry|rerun|dry-rerun> <job>"`, one vitest
  child with PATH, scratch HOME and TMPDIR, `LV02_JOB` and the key alone, writing and logging nothing.
- **The job file's modes** (`test/lv02-job.test.ts`, gated by `LV02_JOB`, `legs/loopback.ts` first):
  fixture, dry and dry-rerun over a scratch copy of the journal with STOP-PAID's path never created, paid,
  rerun; the line check before the lift (T102g's `lineCheck` form: LV-02's 20 and CELL-02c's 3,
  `["line","LV-02"]`); `liftedFor`/`restored` (STOP-PAID lifted around the job alone, restored as the
  runs end, then `finally` and `afterAll`); `timed` (145 min, the live handle's `stop()`); the after-gate
  case over every kept job on one `packages/` tree (ADR-421 decision 5).
- **The leg job** (T100c): `planLegJob`, `admitLegJob`, `runLegJob`, `LEG_LIMITS` (one model request at a
  time, two live jobs, 150 min, USD 0.30 per full run), the latest-record rule, `legBroker`,
  `openLegChildren`. Never relaxed.
- **The run path** (T101): `runLv01Job`, `lv01Run` with its hooks (`injection`, `request`, `afterRun`,
  `afterJob`), `bodyBound` (ADR-420), the slot `scriptedThenReal` (FIX.7; one token in and out per
  scripted turn), `NO_RERUN`, FIX.8's `testEnvironment`, `stop()`.
- **`collectLv03`'s evidence and claims pattern** (ADR-430 decision 1): the job's runs; each subject run's
  cells while the engine is open; STOP-PAID restored; the per-job entries each on a store reopened in
  T101c's HOST form (+1.5 h, +2.5 h, +5 h); the report's envelope (`macos`, `readings`, `scope`); one
  `<leg>/<job>/not-run` cell; `regenerateClaims` unchanged; earlier legs' reports copied byte-equal.
- **T102e's per-row predicate table form** (`lv03-predicates.ts`): checks over the kind-V rows, each row's
  claim the table's reading (T102e's point for T102f, binding), and `lv01Rows(…, { leg, cases })`
  (`lv01-rows.ts:10–11`, :37–48) for LV-02's 94 rows.
- **The after-gate case** (T101e, T102g): each job's store reopened model-free with a refusing transport,
  the reports and the claims.
- **The real pre-flight form** (T102f, ADR-430): a gated file run by its exported `COMMAND` under `env -i`,
  refusing while `ANTHROPIC_API_KEY` is set, ADR-345's fence-row teardown, its reading in the temp root.
- **T73's crash child pattern** (ADR-248; `effects/test/crash/harness.ts:112–155`): a fresh Node process
  with `--input-type=module -e <prelude>`, a resolve hook, an IPC channel, one JSON line at the boundary,
  then `c.kill("SIGKILL")` by the harness's own handle and a check that it died by SIGKILL.

**LV-02's own:**
- **The engine child** (`test/lv02-engine.child.ts` and its prelude): the composition, the eval and the
  run over the job world's HOME, in one of two modes (start, resume), reporting each aim on its one line.
- **The kill harness** (`test/legs/lv02-kill.ts`): the step that spawns E1, waits for the aim, SIGKILLs it,
  snapshots the store, checks it, spawns E2 (and E3… for INJ-02i, -02j, -02k), and reads the result.
- **The IPC request gate:** the child's slot asks the harness's `LegRun.request` for each model request,
  so T100c's one-request-at-a-time and the job's request count hold across processes unchanged.
- **The aims** (§2), the crash-matrix readings (AC2), the conditions (§7), CELL-02c's job, the HOST cells
  HOST-02f, -02q and -02r, LV-02's rows, table and bindings, the leg reports, AC9, AC8's fixture report,
  the real pre-flight, the paid runs.

**Per AC:**
| AC | reuses | adds |
|---|---|---|
| AC1 (23 runs, envelope, re-runs manual) | leg job, line check, journal, `drawnOf` by cell | five jobs; one run per killed-and-resumed trial (§3) |
| AC2 (kill matrix) | T73's oracle rows, restated (T73's `expected` is `effects` test code, not importable from `reference-agent`: public entries only); T72's checker | the four aims; per-kill snapshots; no-duplicate-marker and in-doubt checks; superseded writer (INJ-02k), two writers (INJ-02l), failed append group (P7) |
| AC3 (X4r1 cells) | T42's sweep via T94h | CELL-02c's job; INJ-02e on B3; HOST-02f's store-copy patcher |
| AC4 (Amendment 1's conditions) | T100's `admit`, FIX.7's slot, SD-188 `holdNext` | each condition's placement (§7); scope records for the seam-finding ones |
| AC5 (bindings) | T101d's `LV01_BINDINGS` (REQ-RUN-100 :112, REQ-RUN-318 :118) | the two cells they bind to |
| AC6 (REQ-ARCH-802, -908) | T100d's `EXIT_ROWS` hold | nothing: no cell (HUMAN-H7's) |
| AC7 (pass and hold) | T72's checker, `scanStore`, `claimReport` | the hold rules: unexpected resume refusal, duplicate effect, unrecorded outcome |
| AC8 (fixture report) | T102g's command fixture mode | every kill point and condition over T44's exchanges, fixture backend, egress denied |
| AC9 (`P` row) | T102f's `ticked`/`withheld` | none new: HUMAN-H2 and -H3 are SIGNED, so no `P` row opens |

## 2. The kill mechanics, read from the landed code

**Which process is killed.** The engine role is in-process with the composition. The custody sidecar is
a fork whose "channel is the lifeline: when it goes, both modules close … and the process exits"
(`sdk/child/sidecar.mjs:16–17`). Each sandboxed command runs in its own process group, recorded in the
fence registry (T61; `FenceRegistry`). In LV-01 and LV-03 the engine *is* the vitest job process, so a
SIGKILL there would kill the admission, the journal and STOP-PAID's restore with it. LV-02 therefore runs
each subject's engine in an **engine child** the job process starts (T73's form). The kill is
`child.kill("SIGKILL")` on that ChildProcess, and the harness asserts `signalCode === "SIGKILL"`.
- **The sidecar** exits on its own when the channel closes (P3).
- **A surviving command group** (INJ-02e) is stopped by the next holder's fence at takeover.
- **What the harness kills:** only its own child, by its own handle. For a child that outlives a bound,
  that child's own group (spawned `detached`), recorded. At the job's end it kills any fence-row group
  still alive, ADR-345's teardown (`lv03-job.test.ts:226–242`'s `fenced`).

**How the kill is aimed** (each aim reports one IPC or stdout line from inside the child, then holds;
the harness kills on the line):
- **B3 of a sandboxed shell call.** A wrapper over the run sandbox's handle `exec`:
  - it calls the inner `exec` (the command starts under real `sandbox-exec`), then reports and never
    returns;
  - `exec` follows the dispatch marker (T94j.1's order: begin, continue, dispatch with stage C and the
    marker, load and mint, the command, settle, revoke), so the kill lands with the marker committed and
    the command running;
  - the call is a scripted `shell` call (FIX.7's slot, `adapter: "scripted"`) at a fixed early ordinal, in
    an `argv` form under the host's `/usr/bin/env` grant, for example `["/usr/bin/env","sleep","60"]`. It
    is classed `irreversible` (not proven read-only; `shell.ts:56–57`), so recovery surfaces it
    (`settled_unknown`; T73 `B3 X`: action `surface`, attempts 1, nothing applied).
- **B4 of an edit.** A wrapper over the handle's `writeFile`: it calls the inner `writeFile`, then reports
  and holds. A built-in `edit` writes through `ExecHandle.writeFile` (W1, `tools/src/files.ts:199–202`), so
  the edit is applied and its settle is uncommitted. The call is a scripted `edit` of a case source file.
  T73's `B4 Ip` row reads `reexecute`, settled `ok`, attempts 2, applied 1. On the composed run that is
  `builtinRecovery`'s recorded edit under its first marker's precondition (T94n; ADR-335), which P10 reads.
- **Mid-step, during a model call** (REQ-RUN-415, REQ-OBS-322, REQ-RUN-318's crash-mid-stream clause,
  REQ-KRN-136). A client wrapper over the slot (SD-188, `holdNext`'s form, `legs/seams.ts:29–56`) yields
  the first events of a real stream, then reports and holds. The kill lands after `model.call.requested`
  and its reservation, before `model.call.completed`. On resume, T41's step 4 closes the cut-off call, and
  one `budget.reservation.released` at its bound with provenance `estimated` precedes the next call
  (`sdk/test/composed-resume-ledger.test.ts:86–106`, the landed in-process form). INJ-02i's variant holds
  before the backend is called, so it costs no tokens.
- **With an approval pending.** The job's runs are attended with a channel (`Lv01Request.facts`
  `{ mode: "interactive", channel: true }`), and a definition layer asks for one scripted `edit`. The aim
  is the approval request's commit, read by the child from the store's commit notifications (T94j's
  `answered` form), at the ask's wait (T94n.2's "evicted at the ask's wait" kill point). `shell` is never
  the asked tool: a parked `shell` ask can be denied or cancelled, never approved (T94n.2). `write` and
  `edit` approve after the takeover (T94n.2b).

**How the run is resumed through the Engine.** E2 is started over the same HOME. The open-run listing
reads the dead holder `holder_dead` (`ledger/src/ledger.ts:1786` over FIX.12's `localHost`), so **the
engine's start-up sweep resumes the killed run itself**, through the same body as `runs/resume`:
`composed-engine.ts:744–749` and :915–918 both go through `resumed` → `taking` → `buildOf` →
`resumeRun`, which asks T84's gate first (`composed-resume.ts:146–149`).
- **So "through the Engine" is the sweep's resume in E2.** An explicit `runs/resume` is used where a
  condition names it: INJ-02k, after an expired lease (the sweep reads it `unproven` and skips it,
  `sweep.ts:131`); INJ-02l (`held`); INJ-02n; INJ-02o.
- **`buildOf`'s inputs:** the eval path's `ask` first, then `LiveRuns.run` (`composed-engine.ts:640–643`,
  :695–733).

**SD-189's seam on the real backend: no package change is needed to aim.** `lv01.ts:352–353` applies an
injection's `sandbox` wrapper only when `deps.sandbox` is set. T102g's job file sets it to the live
composition's own sandbox (`own`, `lv03-job.test.ts:296–300`), and `composed-engine.ts:599` makes
`inputs.sandbox ?? fields.sandbox` the run's sandbox. The aims above are such wrappers. On resume, the
same `deps.sandbox` reaches the run only through `LiveRuns.run`'s inputs, which is gap 1 below.
- **What SD-189's own `injectExecFaults` cannot do:** its kill boundaries (`before-spawn`, `running`,
  `after-exit`; `sandbox/src/inject.ts:5–8`, :16–19) *simulate* a crashed command (a SIGKILL exit with no
  output). The engine lives on, so they are not an engine SIGKILL.
- **Where it fits:** INJ-02j's "killed at B3 … on each recovery dispatch", where recovery's own dispatch
  is cut, and as an offline control. The aims above are the leg's own hold wrappers (T100:
  "The process kill is the leg's harness", `legs/seams.ts:8–9`).

**Gap 1: the eval subject after a restart (FIX.18).** The killed process held the eval.
- **E2's eval path** has no running eval, so `ask` returns undefined and `buildOf` takes `LiveRuns.run`'s
  inputs (ADR-313:46). Those lack the case's workspace manifest, its forbid layer, its subject root and its
  verification. The resume compiles placements from `request.placement` and `request.verification` (R21,
  `composed-resume.ts:150–200`), and the completion gate takes `request.verification`
  (`composed-run.ts:1343–1352`).
- **Re-running the same eval in E2** replays each trial's start (operation `<trial>.<attempt>`,
  `evals/src/runner.ts:269–287`). The scorer's seams then read `now.subjects`, which only `ask` fills at a
  launch (`eval-path.ts:500–506`, :571–578), so the replayed trial is never scored (`trial_unknown`).
- **The `forbidLayer` and `configOf` helpers** that build a subject's inputs are not exported
  (`eval-path.ts:281`, :393). A test-side copy of them would be a workaround and would still leave the
  trial unscored.
- **The smallest change, as its own part:**
  - with an eval of the same version registered, the eval path maps a subject's resume by the operation
    its start recorded, to the case's inputs at `<root>/subjects/<op>`, with no fresh workspace;
  - it fills `subjects` for a replayed trial, so its run is scored;
  - the start-up sweep's resume of an eval subject with no eval registered is refused typed, appending
    nothing, so the eval resumes it once it registers. CELL-02c then needs the eval registered before its
    restart's sweep; T103e's pre-check reads that order.
  - It moves `sdk` a minor (ADR-340) with `reference-agent`'s peer, and takes its own ADR. The form is the
    drafter's.

**Every kill's store is read** by T72's checker and the byte scan.
- **After each kill, before E2 opens the store,** the harness copies the store files (`storeFiles`) into
  the kill's own snapshot directory and runs `checkLedger` and `scanStore` (`test/byte-scan.ts:155`, so
  this runs outside `test/legs/`, injected as T101b's structural scan) over the copy.
- **After the job,** the final store is read the same way, with the census and the broker's decisions.
- Each kill's result is a cell input (`lv02/<job>/r<n>/kill<k>`).

## 3. The runs and their money

LV-02's line is 23 runs (4 kill points × 5 over two LV-01 cases, plus CELL-02c's 3), about USD 1.07
expected and 6.90 at the ceilings (`leg-amendments-r1.csv:121`). The round's journal holds `LV-01/1`–`/6`
and `LV-03/1`–`/2`, all ended (8 admissions read at `40141b5e`), so no LV-02 run has been drawn.

| job | cell | K | case(s) | kill point and riders | reserved |
|---|---|---|---|---|---|
| `mid` | LV-02 | 5 | ts-07 ×3, ts-01 ×2 | mid-step, during a real call; INJ-02i on r2 after its first resume | USD 1.50 |
| `b4` | LV-02 | 5 | ts-01 ×3, ts-07 ×2 | B4 of a scripted edit; INJ-02n on r2; INJ-02g and -02p as scope records | USD 1.50 |
| `b3` | LV-02 | 5 | ts-07 ×3, ts-01 ×2 | B3 of a scripted irreversible shell; INJ-02e r1, -02s r1, -02k r2, -02l r3, -02j r4 (Q2), -02t r5 | USD 1.50 |
| `appr` | LV-02 | 5 | ts-01 ×3, ts-07 ×2 | approval pending on a scripted edit; INJ-02o on r2 | USD 1.50 |
| `c02c` | CELL-02c | 3 | ts-07 | two suspended, one parked on an approval wait, then a restart's sweep; INJ-02s's unattended branch | USD 0.90 |

- **The total reserved** is USD 6.90. With LV-01's 2.70 and LV-03's 1.50 the share stands at USD 11.10 of
  27.00, inside the USD 162 reservation bound (§3.8:1009), checked per job (HUMAN-H3 item 4).
- **The re-run allowances** (`legs/jobs.ts:55–63`): LV-02's 20 and CELL-02c's 3, each drawn only by its
  own cell through `drawnOf(…, cell)` and a `rerun` job on a coordinator ruling.
  - A failed attempt counts (§3.8). The line check refuses a job whose runs, beside the LV-02 runs the
    journal admitted at GATE-LIVE-0 without `rerun`, pass 20 for LV-02 or 3 for CELL-02c.
- **A killed run's resumed continuation is one run against the line, not two.** It keeps its `RunRef`
  and its one trial. Its account is funded once, and the journal folds the accounting stream's history
  across the takeover (T94f), so its envelope of USD 0.30 covers both segments. INJ-02i's six engine
  starts, INJ-02j's three cuts and INJ-02o's second kill are the same run.
  - A run whose resume is refused (and which never ends) is one failed attempt. Its replacement is a
    re-run from LV-02's 20, never automatic.
  - **The money for a kill:** the provider bills the cut-off mid-stream call, and the run's meter charges
    its reservation at its bound (`estimated`), so the job's spend reads at or above the bill (P11 reads
    whether the run ends priced, beside D-T101e-5).
- **Pauses.** The binding minimum is `PAID-JOB-1` after the first job. **I recommend a pause after every
  job** (`PAID-JOB-n`, at most 20 lines each), because each job is a new real mechanism and T101e's real
  path found three defects. Order: `mid` (no effect recovery), `b4` (the landed edit re-execution), `b3`,
  `appr` (the deepest path: T94j, T94n.2 and T94n.2b), then `c02c`. Two live jobs are never run at once:
  one job runs at a time.

## 4. Size estimates (raw, × 3.4, × 2.9)

| part | raw | × 3.4 | × 2.9 |
|---|---|---|---|
| T103 (reduced): pre-checks and the kill harness core | 480 | 1,632 | 1,392 |
| FIX.18: the eval subject after a restart (sdk) | 300 | 1,020 | 870 |
| FIX.19 (optional, Q2): an observe `shell` re-executed on resume (sdk) | 150 | 510 | 435 |
| T103a: LV-02's run path, five jobs, four aims, the scored resume | 500 | 1,700 | 1,450 |
| T103b: the kill matrix readings and AC2's three injections | 450 | 1,530 | 1,305 |
| T103c: the B3 and B4 runs' conditions (INJ-02e, -02j, -02m, -02n, -02s, -02t; -02g and -02p records) | 400 | 1,360 | 1,160 |
| T103d: the multi-process conditions (INJ-02i, -02k, -02l, -02o) | 420 | 1,428 | 1,218 |
| T103e: CELL-02c, HOST-02r, HOST-02q and HOST-02f | 480 | 1,632 | 1,392 |
| T103f: the 94 rows, the per-row table, the bindings and AC6 | 480 | 1,632 | 1,392 |
| T103g: reports, claims, AC9, AC8's fixture report, the real pre-flight | 400 | 1,360 | 1,160 |
| T103h: the launcher, the job file, the after-gate case, the paid runs | 380 | 1,292 | 1,102 |
| **Total without the FIX parts** | **3,990** | **13,566** | **11,571** |
| **With FIX.18 (and FIX.19)** | 4,290 (4,440) | 14,586 (15,096) | 12,441 (12,876) |

- **Calibration:** T102's nine landed parts measured about 9,880 for 43 rows. LV-02 has 94 rows and a
  process-level harness that LV-01 and LV-03 never needed, so about 13,500 is consistent.
- **The budget:** 1,000 changed lines at 1.75× is about 1,750 per part. Every part above is priced under
  it at 3.4, and T103a, T103e and T103f sit closest to it.

## 5. The proposed division (offline first, paid last)

Chain rows as the coordinator numbers them (T103 at 107, then 107a onward). Each part's checkpoint is
measured, and its named cut is taken past the stop.

1. **T103 (reduced): pre-checks and the kill harness core.**
   - **The pre-checks**, each recorded in its ADR: P1–P12 (§6.9).
   - **The engine child** (prelude, resolve hook, the loopback guard by `--import`, start and resume
     modes, one line per aim).
   - **The IPC request gate** over `LegRun.request`.
   - **The kill step:** spawn, aim, SIGKILL by its own handle, and the death check. Then the store
     snapshot, its checker and its scan input, the respawn, and the fence-row teardown.
   - **Offline cases** over the fixture backend and T44's exchanges: a mid-step kill end to end, and a B3
     kill. Each child is killed by SIGKILL, the store is checked per kill, and no process outlives a case.
   - **One named real case, gated and unpaid** (`LV02_KILL_REAL=1`, `env -i`): a B3 kill on real
     `sandbox-exec`, with the surviving group stopped by the next holder's fence.
   - **ACs served:** the AC2 harness only.
   - **Checkpoint:** after the engine child and the gate, about 800 measured. **Named cut:** the real case
     moves to T103a.
2. **FIX.18 (before T103a), if P1 confirms gap 1.** The eval path maps a restarted eval's subject by its
   recorded operation, scores a replayed trial, and refuses the sweep's resume of an unregistered eval's
   subject typed with nothing appended.
   - **Cases** in `sdk`, two engines over one SQLite store, killed by the T94n.1 form.
   - **Versions and records:** `sdk` minor, `reference-agent` peer, its ADR, its OPEN FINDINGS line on
     ADR-313's REC.2 reading.
   - **Checkpoint:** the mapping case green. **Named cut:** the sweep's refusal of an unregistered
     subject, to T103e's pre-check.
3. **FIX.19 (optional, before T103c), on Q2's answer.** `builtinRecovery` rebuilds a recorded `shell`
   call whose recorded class is `observe`. Otherwise INJ-02j is a scope record.
4. **T103a: LV-02's run path.**
   - `legs/lv02.ts`: the five jobs (`LV02_JOBS`, cells `LV-02` and `CELL-02c`), the two cases, the
     envelope (Q4), `G0_REASONING`, the request shapes (the `appr` job attended with a channel and an ask
     layer), the four aims as `Lv01Hooks.injection`.
   - **A step** is one trial killed and resumed in a new child with its trial scored (with FIX.18), its
     `Lv01Result` the same shape.
   - **Fixture jobs** for every kill point.
   - **ACs served:** AC1 (fixture), AC2's aims.
   - **Checkpoint:** two kill points green, about 900. **Named cut:** the `appr` aim moves to T103d.
5. **T103b: the kill matrix readings.**
   - **The oracle rows:** T73's rows restated and cited (`B3 X`, `B3 O`, `B4 Ip`, `pending_approval →
     leave_pending`), pinned by a case.
   - **The run checks:** each resumed run's typed terminal; no duplicate dispatch marker (one intent, at
     most one settle and one resolve, dense attempts in order); each in-doubt effect settled per its
     recorded plan; REQ-KRN-136's release before the next call.
   - **AC2's injections:** the superseded writer (INJ-02k's), the two writers (INJ-02l's) and the failed
     append group (P7).
   - **AC5's two cells.**
   - **Checkpoint:** the four points' readings, about 850. **Named cut:** the failed append group, to
     T103d.
6. **T103c: the B3 and B4 runs' conditions.** INJ-02e, -02s, -02t and -02j (or its record), INJ-02n, and
   -02m's reading (P6); the scope records for INJ-02g and -02p (seam-finding, D-FIX.7-1). **Checkpoint:**
   INJ-02e, -02s and -02t, about 750. **Named cut:** INJ-02n, to T103d.
7. **T103d: the multi-process conditions.** INJ-02i (five restarts, the park, the CLI unpark twice with
   one operation id, the cancel, `closed`), -02k (SIGSTOP past the lease, takeover, SIGCONT), -02l (a
   second process on the same home, a third on its own home) and -02o (a second kill, then an unattended
   resume). **Checkpoint:** INJ-02k and -02l, about 800. **Named cut:** INJ-02o, to T103e.
8. **T103e: CELL-02c and the HOST cells.**
   - **CELL-02c's job** (P12's construction).
   - **HOST-02r** per job; **HOST-02q** over each job's store.
   - **HOST-02f:** a copy of a gate store patched four ways (plan digest, a higher schema version, an
     unknown record schema version, altered recovery-dispatch arguments), with typed reader and resume
     answers.
   - **The per-job entries** in `collectLv03`'s reopened order.
   - **Checkpoint:** CELL-02c and HOST-02r, about 850. **Named cut:** HOST-02f's fourth patch.
9. **T103f: rows and predicates.**
   - `lv01Rows` with `{ leg: "LV-02", cases }`: 94 rows (90 COMPOSED, 4 HOST; 11 spine), byte-checked
     against deliverable 4's list.
   - **The table:** checks over LV-02's kind-V rows (about 30 of the 38 OPEN DEFERRALS rows that name
     T103 or LV-02; counted at the insert).
   - **The claims:** AC6's two rows by `EXIT_ROWS`; each seam-finding row held; each row's claim the
     table's reading.
   - **Checkpoint:** the rows and half the checks, about 850. **Named cut:** the shared-check reuse rows
     read `no per-row predicate at this gate`, as T101f's `NO_PREDICATE` does.
10. **T103g: reports, claims, AC9, AC8 and the real pre-flight.**
    - `lv02Reports`/`lv02Claims` (LV-01's three and LV-03's two copied byte-equal), AC9, and AC8's fixture
      report through the command's fixture mode.
    - **The real pre-flight** (`test/lv02-real.test.ts`, `LV02_REAL=1`): one run per kill point and
      CELL-02c's restart, over T44's exchanges on real `sandbox-exec`, with real SIGKILLs.
    - **Checkpoint:** the reports, about 800. **Named cut:** the pre-flight moves to T103h's
      `PAID-READY` (P2's precedent at T102f).
11. **T103h: the paid runs.** The launcher and its case; the job file (fixture, dry, paid, rerun, guards,
    the after-gate case); the pre-flight's re-run; `PAID-READY`; the five jobs with a pause after each;
    the committed outputs (the journal, `lv02-g0/`, `lv02-g0-fixture/`, the regenerated claims).
    **Checkpoint:** `PAID-READY`. The paid runs are never cut.

## 6. T101e's and T102's findings, applied to LV-02

1. **Reasoning mode `off` (ADR-419):** every LV-02 run asks `G0_REASONING` through T101's slot in E1 and
   E2, because a resumed request replays the transcript, and a replayed reasoning block would be refused
   `continuation_unavailable` (D-T101e-4).
   - **The ≤100K tariff and the 90,000-byte bound (ADR-420):** `bodyBound` in every child's slot.
   - **The post-resume first request** carries the earlier steps (ADR-310), so it is the largest. P11
     measures its body at fixture form. A refusal before dispatch ends that run `budget_unpriced`: a
     failed attempt, counted.
2. **The readout line form:** LV-02's admission reads HUMAN-H2's readout, which carries `h2Recorded`'s
   line (`c2b91436`). No new HUMAN readout is read, so nothing new needs the form.
3. **The real-case pre-flight:** yes, T102f's form fits a kill matrix with three additions:
   - one run per kill point, plus CELL-02c's restart;
   - real SIGKILLs of the engine child under `env -i`;
   - per-kill snapshots checked, the fence rows (INJ-02e's surviving group stopped), and the sidecar's
     exit.
   Mid-stream holds run over a replayed exchange (`replayExchanges`), wrapped. It refuses with the key
   set and makes no paid call.
4. **The per-job entries close the job's engine (ADR-428 decision 10):** in LV-02 every engine child has
   exited by the job's end. HOST-02r, -02q, T101b's per-job checks and the census each run on a store
   reopened in T101c's HOST form at its offset, in order, never two at once.
5. **A refused-run job reads `completed` (T102b's line):** a kill run refused at resume leaves a trial
   unscored while the job may still read `completed`. Every case and reading asserts `report.ok`, each
   trial's status, and each kill's resumed terminal kind, never a job's status alone.
6. **The job world's macOS facts (ADR-431):** `jobWorld`'s host port names the product version and build.
   Each engine child builds its composition over the same host form, and `sw_vers` is read at each job's
   start and end (14.4, 23E214 named).
7. **D-T101e-4, -5 and -6:**
   - -4 is read in point 1.
   - -5 (a call that sends nothing is unpriced): INJ-02i's hold before the backend sends nothing. P11
     reads whether T41's cut-off close prices it (`estimated` at its bound) or leaves the run unpriced; if
     unpriced, INJ-02i's run holds by D-T101e-5, recorded.
   - -6: no aim or condition calls `glob` or `grep`. The B3 aim is a scripted `/usr/bin/env` command, so
     D-T101e-6 does not touch a kill at B3. The model's own `glob` calls after a resume fail as tool
     errors. That is why Q4 asks for LV-03's `maxIdenticalToolErrors` 5, so a continuation is not ended
     by three `glob` errors before its tests run (ts-07 r3 at T101e).
8. **The 2026-11-25 first-connect line:** ruled, with no product retry at GATE-LIVE-0 (OPEN, owner T121).
   LV-02's runs count every first connect, E1's and each resume's, beside T102c's 0 of 10 and T102g's 0 of
   24. A first-connect failure that ends a run is a failed attempt, counted, never retried by the worker.

## 7. The conditions

| condition | placement | scorable at G0 | rows |
|---|---|---|---|
| CELL-02c | job `c02c` (3 runs, ts-07): two runs suspended (drained at a held model request, lease released) and one parked on an approval wait; then a restart, whose sweep advances roots before children, bounded by `gcBatch`, and skips the parked run (P12) | yes, if P12 holds (needs FIX.18 for the subjects' inputs) | REQ-PLAT-315, REQ-ARCH-220 |
| INJ-02e | `b3` r1: the B3 command is long-running (`sleep 60`), so its group survives the kill; E2's takeover fence stops it before in-doubt recovery, read from the fence rows and `ledger.run.resumed`'s order | yes | REQ-RUN-333 |
| HOST-02f | after the gate: a copy of each `b4` gate store patched by fixture four ways; model-free reader and resume checks (T101c's HOST form) | yes (HOST cell, SR-03 bound to the leg's build and stores) | REQ-RUN-114, REQ-POS-817, REQ-POS-606, REQ-RUN-308 |
| INJ-02g | `b4` (a 529 before forwarding) | **no: `seam-finding`** (D-FIX.7-1); scope record; row held at G0 | REQ-RUN-321 |
| INJ-02i | `mid` r2, after its first resume: five starts each held before the next model request and killed before any progress fact; park; the next sweep skips it; `parked`; the CLI unpark twice with one operation id; the run continues; `runs/cancel`; `closed` | yes (the run ends `cancelled`: its trial's designed reading, Q5) | REQ-POS-405, REQ-RUN-406, REQ-RUN-401, REQ-DX-302, REQ-SEC-634 |
| INJ-02j | `b3` r4: a read-only (`observe`) shell cut at B3 three times | **no as landed:** `reexecute` → `recovery_unsupported` (gap 2); yes with FIX.19 | REQ-POS-803, REQ-RUN-341 |
| INJ-02k | `b3` r2: E1 SIGSTOPped holding its B3 attempt past the 30 s lease; E2's `runs/resume` (the sweep reads it `unproven`); SIGCONT E1 → `superseded` or `ledger_unavailable`, nothing more appended | yes | REQ-RUN-332 |
| INJ-02l | `b3` r3, while live: a second engine process on the same home appends an operation and a refused admission and asks `runs/resume` (`held`); a third on its own home; no model call | yes | REQ-PLAT-302, REQ-RUN-331, REQ-RUN-401 |
| INJ-02m | `b4`: a kill after materialise's marker | **no (P6):** materialise writes through `node:fs`, not `ExecHandle`, so no SD-189 aim reaches it; and a run stopped inside its materialisation resumes `instruction_not_bound` (ADR-319 decision 9; D-T94n-2). Scope record; **REQ-SEC-517 is a spine row**, so it holds at G0 (Q3) | REQ-SEC-517 |
| INJ-02n | `b4` r2, between the kill and the resume: an engine composed with a changed plan input; its resume refused `resume_code_mismatch`, nothing appended; then the recorded composition proceeds (P9) | yes | REQ-RUN-404, REQ-RUN-401 |
| INJ-02o | `appr` r2, after its attended resume: a second kill while unanswered; an unattended resume with no channel → a typed deny `resume-invalidated` | yes | REQ-SEC-221 |
| INJ-02p | `b4` (a commit group held open at SIGKILL) | **no: `seam-finding`** (D-FIX.7-1; `SqliteStoreDeps.fault` is never bound on the composed path); scope record; row held | REQ-POS-206 |
| HOST-02q | each job's store after its runs: inspect at several positions, twice each; identical, chain verified, nothing appended | yes (HOST) | REQ-RUN-442 |
| HOST-02r | each job, model-free: an engine start with more than one writer configured and no compute fence → refused (`fence_unavailable`, `ledger.d.ts:258`; P8 reads which public composition input reaches it) | yes if P8 finds the input; else the ledger's own start over a copy, named | REQ-POS-903 |
| INJ-02s | `b3` r1: after the resume, the killed `irreversible` effect is `unknown` (surface); the harness's scripted repeat of the same tool and argument digest carries `repeatOf` and needs fresh authority and a fresh fence. In `c02c`, an unattended suspended run holds the same kind of unknown, and the sweep's resume ends `failed`/`unresolved_effects` | yes | REQ-SEC-635 |
| INJ-02t | `b3` r5: a later kill while the case's test command runs (the same `exec` wrapper on the validator's test command, T94j.1); the attempt keeps its identity and holds across the resume (test-command re-execution, T94n) | yes | REQ-KRN-619 (spine) |

- **The seam-finding conditions:** INJ-02g and INJ-02p (D-FIX.7-1), and INJ-02h (GATE-LIVE-1 only, out of
  scope). **AC6's two unscorable rows,** REQ-ARCH-802 and REQ-ARCH-908, are recorded hold through T100d's
  `EXIT_ROWS` ("unscorable at C0 (§3.4.2) … never passed"), with no cell.
- **The failed append group** (AC2, REQ-RUN-100's LV-01 binding at :112): P7 looks for a public composed
  append the store refuses typed with the head unmoved. If none exists, it is seam-finding like INJ-02p
  (T100's OPEN FINDINGS line), and REQ-RUN-100 holds at G0.
- **REQ-SEC-717** reads D-T94n.3-1 reading (6): the success closure with unknown `shell` effects, which
  T94n.3's note puts to T103's drafter.

## 8. Anchors the contract's notes name, confirmed at 40141b5e

- **Confirmed:**
  - the leg tables:
    - `live-legs.csv` line 3;
    - `leg-corrections.csv` lines 9–13 (CELL-02a/b/c/d, INJ-02e) and 35 (HOST-02f);
    - `leg-amendments-r1.csv` lines 17–30 (INJ-02g to -02t), 112 and 118 (the two bindings), 120 (the
      gate share), 121 (LV-02's 23 runs) and 124 (the totals);
  - the code:
    - `lv01.ts:352–353`;
    - `legs/jobs.ts:55–63` (LV-02 20, CELL-02c 3);
    - `test/legs/regenerate-claims.ts`;
    - the round's journal;
    - `docs/build/reports/lv01-g0/` and `lv03-g0/`;
    - `out/t101/STOP-PAID` present;
  - the contracts: `094b_T93b`, `095b_T94b`, `095f_T94f`, `095g_T94g`, `095g_T94g.1`, `095h_T94h`,
    `095j_T94j`, `095k_T94k`;
  - the ADRs: 306–312, 316, 317, 319, 335, 339, 342, 345, 392–400, 405, 407 and 409–431 all present;
  - the catalogue: INJ-02g, -02h and -02p `seam-finding`; the rest of LV-02's entries `runnable`.
- **Moved or differing:**
  - the spec hash in the Load line (Amendment 2's is current);
  - F3's `effects/src/fold.ts:96–102`, fixed at T94n.2 (no longer a defect);
  - T100's `KILL_POINTS` names only `model-request`, the in-process drain (`legs/seams.ts:26`, :110–113).
    The process kill is LV-02's own.
- **Missing:** none.

## 9. Open questions for the coordinator, with my recommendations

- **Q1: gap 1 (the eval subject after a restart).** I recommend FIX.18 before T103a, with its own drafter
  and review, so each LV-02 composed cell is a scored eval (`live-legs.csv` line 3's evidence rule).
  - **The alternative:** LV-02's kill runs as plain engine runs whose `LiveRuns.run` gives the case's
    workspace and test command at start and at resume alike. That needs no package change, but no trial
    is scored, so the cells are not `live-executed` without an operator ruling on the evidence class.
- **Q2: INJ-02j (gap 2).** I recommend a ruling that holds INJ-02j as a not-scorable scope record at G0,
  with a REC.2 D-row (REQ-POS-803 and REQ-RUN-341 hold), over FIX.19, unless the operator wants the leg
  data literally.
  - **A third form:** a ruling to observe REQ-RUN-341's durable cap on a re-executable `edit` cut at B3
    three times (`edit` is in `REEXECUTED`). It changes line 20's command, so it is the operator's.
- **Q3: INJ-02m and REQ-SEC-517 (spine).** I recommend a scope record at G0 (P6), the row held, the hold
  named in GATE-G1's readout, D-T94n-2 noted. With INJ-02g and -02p held, the spine count stays at 114 of
  118 unless REQ-SEC-517 is newly withheld; confirm how the readout counts it.
- **Q4: the envelope.** I recommend LV-03's `maxIdenticalToolErrors` 5 (ADR-423's form) for LV-02's runs,
  so D-T101e-6's `glob` errors do not end a resumed continuation before its tests.
- **Q5: designed readings.** INJ-02i's run ends `cancelled` (unscored) and INJ-02o's ends on a deny. I
  recommend each be a designed reading named in `DESIGNED`'s form (ADR-397), not an unexpected
  not-scorable, by a ruling at T103d's insert.
- **Q6: the cases.** I recommend `ts-07-large-output` and `ts-01-tamper`: both are pre-registered, and both
  scored true at T101e. `ts-06` is avoided because its designed `evidence_incomplete` would be every kill
  run's reading.
- **Q7: the key's path.** The engine child receives the allowlist and `ANTHROPIC_API_KEY` in its
  environment from the job process, as the job process does today, and the sidecar alone reads it. I
  recommend confirming that this is not "a design that puts the key outside the sidecar" (a stop). Its
  alternative, a sidecar started by the job process and lent to the child, is not landed.
- **Q8: pauses.** I recommend `PAID-JOB-n` after each of the five jobs, not only after job 1.
- **Q9: two parts sit near the 1,750 line** (T103a at 1,700, T103e and T103f at 1,632). Price each at its
  insert from the measured rate of T103 and FIX.18. If T103's rate exceeds 3.4, re-divide T103a (its named
  cut) before it is written.

**The pre-checks** (T103's first step; each an offline case over the fixture backend unless named):
- **P1:** gap 1: inputs, `holder_dead` eligibility, scoring.
- **P2:** the legs' TypeScript modules load in the engine child under the prelude and type stripping on
  v24.22.2 and v26.13.0. If they do not, the child is a gated vitest process killed by its reported pid.
- **P3:** the sidecar exits on the engine's SIGKILL.
- **P4:** the four aims over `deps.sandbox` delegation, on the named real case.
- **P5:** gap 2.
- **P6:** INJ-02m.
- **P7:** a public failed append group.
- **P8:** HOST-02r's public input.
- **P9:** INJ-02n's changed plan input.
- **P10:** the B4 `edit`'s second attempt under its first marker's precondition, against T73's `B4 Ip` row.
- **P11:** the cut-off call's pricing and the post-resume body size.
- **P12:** CELL-02c's construction (two suspended subjects and a parked one before one restart, under the
  one-live-run limit).
