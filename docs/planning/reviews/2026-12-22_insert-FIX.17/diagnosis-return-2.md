DIAGNOSIS-DONE K2 (2026-12-22T16:57:07Z; worktree at 7b2e1b94; offline at fixture; one command at a time, each with `--maxWorkers=2`; free disk stayed at 23 GiB or more, swap about 0.98 of 2 GiB, load 6 to 16)
RESULT: confirmed. The cause is the one reported in DIAGNOSIS-A. The `net.fetch 127.0.0.1:9` grant in the host's user layer makes the scoring run's `evals-verifier` exec placement networked. That run has no broker endpoint, so its admission is refused and every trial's scoring run fails to open, whatever K is. The diff fixes it, and once it is applied no second defect appears behind replicate 2.
UNFIXED, from my probe `zz-diag-k2.test.ts` (it covers T102a's two probes; output in logs/probes.txt):
- 1a, j1 at K = 1: 1 run, report refused `scoring_run_refused` ("the scoring run was not opened: unavailable", `["open"]`).
- 1b, T101's path at K = 2 with only the `net.fetch` grant added (no preset, no `secret.use`, no import): 1 run, the same refusal. The grant alone is enough.
- 1c, LV-03's full request at K = 2 minus the `net.fetch` grant: 2 runs and 2 trials, both scored, with the exec placement still in broker mode through the preset's route. The grant is necessary.
- j2 at K = 4: completed with 4 steps but 1 run, the same refusal. The finding reproduces.
- In every refused case, `evals-verifier` was probed with network `none` and no scoring run was committed. That matches a refusal at compile, before the header.
FIXED (rebased diff applied, authority and sdk dist rebuilt; only `compile.js`/`.d.ts` and `eval-scorer.js` changed in dist):
- `lv03.test.ts`: 6/6 pass, including the stricter AC5 check and the new K = 2 case.
- `authority/test/compile.test.ts`: 20/20 pass.
- `sdk/test/eval-path.test.ts`: 6/6 pass.
- `lv01-fixture.test.ts`: 10/10 pass.
- `lv03-probes.test.ts`: 9/9 pass.
- Probes 1a, 1b and 1c are all scored: each trial's scoring run is `scored`, the verifier records `network: "none"`, and each run ends `ledger.run.completed`.
- **j2 at K = 4: 4 runs and 4 trials, each replicate scored. The subject exec placement ran in broker mode and the verifier with no network. The job took 4,956 ms at fixture under this load.**
- Without the fix: the stricter AC5 check and the K = 2 case both fail against the original dist (the K = 2 case reads `["completed", 2, 1, false]`). They are the regression cases the fix needs.
PROBE C, a separate issue that FIX.17 does not fix. Probe c is LV-03's request at K = 2 with `presets: []`. It hangs the same way with and without the fix.
- What the records show: run 1 stops after `ledger.run.started` and three `egress.broker.lifecycle` records (started, ready, stopped). No model call is made, and `stop()` at 80 s does not end the run; the test times out at 120 s.
- Inferred from code, not confirmed: no route declares the probe key's destination, so the grant falls to the model placement (`run-broker.ts:730-737`). There `compileBindings` refuses it `secret_unbound` (`run-broker.ts:457-461`) after the header has committed, and the run gets no terminal.
- LV-03's real request always carries the preset, so its paths are not affected. I suggest recording it as its own finding: a refusal after the header should end the run with a typed terminal, and cancel should reach it.
OBSERVATION: whenever the host `net.fetch` grant is present, the subject's `exec-lv01.oracle` placement is probed in broker mode too (it is `none` in 1c). The oracle does not need network. Giving it `network: "none"` is a possible follow-up for FIX.17 to decide on; my diff does not touch it.
STILL RECOMMENDED for FIX.17 (not in the diff): a step whose replicate never ran should hold the job (`lv01.ts` step, around `spendOf(undefined)` at about :511 and :642). Today such a job reads `completed`.
DIFFS:
- At c8c0fd4e: <scratchpad>/K2-diag/FIX.17-K2.diff (sha256 15094c92b5c1d6254e30fa6952acd6b9a049bdc82a79dc9410f9bcadb6e214ba).
- Rebased to 7b2e1b94: <scratchpad>/K2-diag/FIX.17-K2-7b2e1b94.diff (sha256 94a4c36d91509f06a3d5f0cc21e9bf98e2f98f5fe1e69ad9714785371e086c50, -p1). Only the `lv03.test.ts` hunks moved; the content is the same.
TREE:
- The four files were reverted with `git checkout -- <file>`, and each SHA256 equals HEAD's and the pre-trial value.
- Both dist directories were restored from backup and their file manifests match the pre-trial ones exactly.
- The probe file is deleted.
- `git status --porcelain` is empty and HEAD is 7b2e1b94. No other file in the worktree changed, and none of my processes is left running.
SCRATCH: kept until you say. It holds both diffs, the probe source, the dist backups and the logs (`probes.txt`, `run-*.txt`, `fixed-*.txt`, `head-shas.txt`).
