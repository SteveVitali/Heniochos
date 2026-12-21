PLAN-CHECK T101

1. **Size.** I estimated every deliverable in raw lines and multiplied by 3.4 and by 2.9. Split at the contract's seam, the whole ticket comes to 1,770 raw, about 6,020 at 3.4 and 5,130 at 2.9. The START's limit is about 1,750, and each half is over it on its own. I have implemented nothing.
2. **Half A: the paid runs with every in-run condition.** This covers deliverable 1, G0-01t with the malformed call, INJ-01k, -01l, -01m, -01o and -01r, AC1–AC3, AC4's in-run part, and AC9 and AC10 for this half. It totals **980 raw, about 3,330 at 3.4 and 2,840 at 2.9.**
   - A1, the job command and run path: 300.
   - A2, the in-run conditions through FIX.7's slot, each with its check: 260.
   - A3, the per-job checks (T72's checker and byte scan, HOST-01b after every run, T97c.1's census, the broker's destination hosts): 120.
   - A4, AC9's fixture mode of the same procedure: 100.
   - A5, tests: 200.
3. **Half B: the model-free steps, the bindings and the evidence.** This covers deliverable 2's HOST conditions, deliverables 3 and 4, AC4's HOST cells and AC5–AC8. It totals **790 raw, about 2,690 at 3.4 and 2,290 at 2.9.**
   - B1, nine HOST conditions (01h, i, j, p, q, s, t, v and c): 400.
   - B2, the bindings: 40.
   - B3, the kept row-list generator (220 rows, 32 spine), the evidence report and the claim regeneration: 150.
   - B4, tests: 200.
4. **Where Half A could split again.** The run path, G0-01t and AC9's fixture run come to about 450 raw (about 1,530 at 3.4). The other in-run conditions come to about 400 raw (about 1,360 at 3.4). Both parts have to land before any paid job, because these conditions add no model run; they must ride inside the 9 gate runs. Half B could split into the HOST conditions and the evidence with the claims.
5. **Points that need your ruling before I implement (gaps I found while planning):**
   - **The Haiku 5.5 id and list price.** The landed model table has no real Haiku 5.5 entry: T35 shipped test-only tables, and D-T35-3 says the real table is T101's "with the operator's recorded source". The only recorded sources are spec §3.8:998 (USD 0.10 in / 0.50 out per MTok) and X4:331 (cache write 0.125, cache hit 0.01). The id `claude-haiku-5-5` appears only in the design spike sheets. Your START says to take both from the landed table, so I need a ruling on the source.
   - **Nine one-trial jobs do not fit the eval runner.** `evals` runs every case at replicates 1..K in one call (`runner.ts:386`), with no way to pick one trial. The options are:
     - a one-case dataset at K = 1 per job, each job with its own store, since the trial id repeats across a case's three jobs;
     - three jobs, one case each at K = 3, reserving USD 0.90 each;
     - one job of nine runs.
   - **The key's route.** The composed run takes `importedSecrets` from the job process's environment straight into its own custody sidecar (`live.ts:256`, `takeImportedSecrets` then `startCustodySidecar`). T100c's `legBroker` is a second sidecar that only serves `openJobChildren`'s children, so it never carries the model route. I propose the key goes from `.env`, through Node's loader, into the composition's sidecar only, with `legBroker` unused.
   - **The job's process.** The leg modules are TypeScript under `test/` and load only under vitest. The paid run has to reach the loopback broker, which `reference-agent`'s no-network guard blocks. I propose a gated vitest file run by `node --env-file=… vitest run … -t …`, importing a loopback-only guard in the form of `sdk/test/loopback.ts` instead.
   - **"Headless through the shipped entry".** The shipped `bin` runs only `run`, `run wait` and `run inspect`, and `productionRun` binds no wrapper. So neither the scoring runs nor G0-01t's scripted edit can go through it. I propose the subjects start through `createReferenceEngine` with the leg's `run` binding, and HOST-01q and INJ-01r use the headless client over the gate store.
6. **State.**
   - **Branch:** `stevenvitali/heniochos-spec1-t101`, at the base `aecbf544`, with no commit.
   - **Files:** the only file is the uncommitted run ledger, `<worktree>/docs/build/runs/T101.md`, which has the plan and these points.
   - **STOP-PAID** is present at `<worktree>/out/t101/STOP-PAID`, created 2026-12-21T18:04:11Z under the gitignored root `/out/`.
   - **The journal path** will be named once you rule.
   - **Calls and processes:** no model, provider or network call has been made, and nothing is running.
   - **Host:** AC power; load 4.42; swap 1,060 of 2,048 MB; 33 GiB free.
   - **Scratch:** the directory `<scratchpad>/T101/` holds only chain-notes extracts.