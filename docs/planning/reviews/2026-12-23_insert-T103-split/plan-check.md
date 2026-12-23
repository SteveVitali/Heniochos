PLAN-CHECK T103

1. **Estimate and division:** the whole ticket is about 3,990 raw, which is about 13,566 at 3.4 and 11,571 at 2.9. It is far past 1,750, so I propose nine parts plus FIX.18 (and an optional FIX.19), offline first and the paid runs last. At 3.4 / 2.9:
   - **T103 (reduced):** pre-checks P1–P12, the engine child, the IPC request gate, the kill step with per-kill store checks, and one gated unpaid real case. 1,632 / 1,392.
   - **FIX.18 (sdk), before T103a:** a restarted eval picks up its killed subjects and scores them. 1,020 / 870.
   - **FIX.19 (sdk, optional, Q2):** a resume re-runs a killed read-only shell call. 510 / 435.
   - **T103a, run path:** five jobs, four kill points, the scored resume. 1,700 / 1,450.
   - **T103b, kill-matrix readings:** T73's oracle rows, plus AC2's superseded writer, two writers and failed append group. 1,530 / 1,305.
   - **T103c, B3 and B4 conditions:** INJ-02e, -02j, -02m, -02n, -02s, -02t. 1,360 / 1,160.
   - **T103d, multi-process conditions:** INJ-02i, -02k, -02l, -02o. 1,428 / 1,218.
   - **T103e:** CELL-02c and HOST-02r, -02q, -02f. 1,632 / 1,392.
   - **T103f:** the 94 rows, the predicate table, the bindings and AC6. 1,632 / 1,392.
   - **T103g:** reports, claims, AC9, AC8 and the real pre-flight. 1,360 / 1,160.
   - **T103h:** launcher, job file and the paid runs. 1,292 / 1,102.

   Each part has a checkpoint and a named cut in plan §5.
2. **Kill mechanics:**
   - **What is killed:** the engine has to run in a child process that the job file starts (T73's crash-child form), so the job's admission, journal and STOP-PAID restore survive the kill. The harness kills only that child, by its own handle. The custody sidecar exits by itself when its channel goes (`sidecar.mjs:16–17`).
   - **Aiming on the real backend needs no package change.** T102g's job file already passes the composition's own sandbox as `deps.sandbox` (`lv03-job.test.ts:296–300`). That makes `lv01.ts:352–353` apply our wrappers on the real backend, so we can hold at `exec` (B3), after `writeFile` (B4), part-way through a stream (mid-step), or at the approval request's commit.
   - **Resume:** the next engine's start-up sweep resumes the killed run, because the dead holder reads `holder_dead` (FIX.12, `ledger.ts:1786`). It runs the same body as `runs/resume`, with T84's gate first.
   - **Gap 1 needs FIX.18 (Q1).** A killed eval subject cannot be resumed with its case's inputs or scored after a restart: ADR-313:46 says so, and `eval-path.ts:474–506` shows it.
   - **Gap 2 blocks INJ-02j as written (Q2).** A composed resume re-runs only `write`, `edit`, the test command and materialise (`run-tools.ts:939`), so a read-only shell killed at B3 is refused `recovery_unsupported`.
3. **Paid budget:** five jobs, one at a time.

   | Job | Kill point | K | Reserved |
   |---|---|---|---|
   | `mid` | mid-step | 5 | USD 1.50 |
   | `b4` | B4 of an edit | 5 | USD 1.50 |
   | `b3` | B3 of a shell call | 5 | USD 1.50 |
   | `appr` | approval pending | 5 | USD 1.50 |
   | `c02c` | CELL-02c restart | 3 | USD 0.90 |

   - That is USD 6.90 reserved. With LV-01's and LV-03's lines the GATE-LIVE-0 share stands at USD 11.10 of 27.00.
   - Re-runs come from LV-02's 20 and CELL-02c's 3, each through its own cell, only on your ruling.
   - A killed run and its resumed continuation count as one run, not two. A run whose resume is refused is a failed attempt and counts.
   - Beyond the required `PAID-JOB-1`, I recommend a pause after every job (Q8).
4. **Conditions:**
   - **Not scorable at G0:** INJ-02g and INJ-02p (seam-finding, D-FIX.7-1); INJ-02m (Q3: the seam can't reach materialise and the landed resume refuses `instruction_not_bound`, so spine row REQ-SEC-517 holds); INJ-02j without FIX.19.
   - **AC6:** REQ-ARCH-802 and REQ-ARCH-908 are recorded hold through T100d's `EXIT_ROWS`, with no cell.
   - **Pre-check:** whether the failed append group has a public path (P7).
5. **Open questions:**
   - **Q1:** FIX.18, or plain engine runs that are never scored (your ruling on the evidence class).
   - **Q2:** INJ-02j: a scope record (my recommendation), FIX.19, or an `edit` instead of the shell call.
   - **Q3:** how GATE-G1's readout counts the REQ-SEC-517 hold.
   - **Q4:** give LV-02 LV-03's `maxIdenticalToolErrors` 5, so failing `glob` calls don't end a resumed run.
   - **Q5:** treat INJ-02i's `cancelled` end and INJ-02o's deny as designed readings.
   - **Q6:** the two cases: ts-07 and ts-01, not ts-06.
   - **Q7:** the API key reaches the engine child through its environment. Confirm this is not a "key outside the sidecar" stop.
   - **Q8:** the pause after every job.
   - **Q9:** price T103a, T103e and T103f again at their inserts, since they sit closest to 1,750.
6. **Anchors:** every one the contract's notes name is present at 40141b5e. Two have moved: the spec hash on the Load line (Amendment 2's is current) and F3, which T94n.2 fixed. None is missing.

The worktree is unchanged and STOP-PAID is present. I made no call beyond reading files and git in the worktree.

Plan: <scratchpad>/T103-plan/plan.md
