REVIEW REVISE

1. **Diagnosis overclaims (blocking).** `T37.md:79` says the 47.9 load came from "other processes, among them an unrelated `grep` at 99 % CPU". `T37.md:128` shows the same unbounded harness passing at load 6. So the harness's oversubscription is one contributor; the record does not show it is the cause. Bounding the harness cannot deliver the Goal at contract line 14. Change line 14 to: "Passing tests must not depend on the harness's own parallelism. Load from other processes is out of scope; it is recorded, not fixed." Append to line 21: "(the record names other processes, and the same harness passed at load 6.0, `T37.md:79,128`)". In AC3 and AC4, add: "record the 1-minute load average just before each run".

2. **Name the vitest lever and the strict-mode trap (blocking).**
   - vitest 5.1.0 supports `maxWorkers` (a number or a percentage) and `fileParallelism` only (`plugin.d.LRFSN46m.d.ts:3801-3812`). `poolOptions` is removed (`index.Di8au7q4.js:8823`) and `minWorkers` does not exist.
   - The default pool is `forks` (`:8825`), with `availableParallelism()-1` workers (`:1629-1631`).
   - vitest reads `VITEST_MAX_WORKERS` itself, over both config and `--maxWorkers` (`:9039-9041`). It uses `parseInt`, so the value must be an integer: "50%" becomes 50. No package config is needed.
   - `turbo.json` sets no `envMode`, so turbo runs in strict mode (bundled `using-environment-variables.mdx:90-95`). The turbo binary's built-in list has no `VITEST*` name, so the variable is dropped silently unless it is listed.
   - Change line 49 to: "Every workspace member's vitest run (the ten parts, `tooling/package-template` and `//#test:tooling`) takes at most N workers through vitest's own `VITEST_MAX_WORKERS`, an integer the wrapper sets and `turbo.json` lists in `globalPassThroughEnv`. Package scripts stay `vitest run`. Record another route only with its reason."
   - Change line 19 to: "vitest's default pool is `forks`, at `availableParallelism()−1` = 11 workers per process, capped by the file count".

3. **The guard must show the variable reaches a task (blocking).** A static check passes even when strict mode drops the variable. Add to deliverable 4: "under turbo (`TURBO_HASH` set), the tooling suite's `process.env.VITEST_MAX_WORKERS` is not the wrapper's derived integer (the `matrix.test.mjs:41` pattern)". Add the mutation: "removing it from `globalPassThroughEnv`".

4. **AC2 cannot fail (blocking).** A forced run and a cached run with the same bound only show that hashing is deterministic. Replace with: "`node tooling/bin/turbo.mjs run test test:tooling --dry=json` under two bounds (`--concurrency=1` with `VITEST_MAX_WORKERS=1`, and the derived default) lists identical task hashes; record both. Dry runs execute nothing."

5. **Wrapper argv (advisory).** No test pins `turbo.mjs`'s argv: it forwards it verbatim (`turbo.mjs:22`), and the only callers pass `run build` (`lv11/run.mjs:33`) or `run test test:tooling` (`node-lines.mjs:52`). But a caller can set concurrency four ways: `--concurrency=N` or `--concurrency N`, `TURBO_CONCURRENCY`, or `turbo.json` `concurrency`. `--parallel` ignores the flag (`run.mdx:146-154`, `system-environment-variables.mdx:388`). Change line 46 to: "passes `--concurrency=<n>` only to `run`, inserted before any `--`, unless the caller set one by flag, `TURBO_CONCURRENCY` or `turbo.json`; the worker count is then derived from the caller's value". Line 50, "never below 1", should read "each factor at least 1".

6. **The product rule (advisory).** It is sound as a cap on vitest workers: the contracts suite alone passes at 11 forks (`T37.md:79`). Three limits should be stated:
   - The host is an Apple M3 Pro (`docs/design/E3_artifacts/spike-harbor-trials.md:20`). I did not check its core split; the 12-core part is 6 performance + 6 efficiency cores, so the margin for 2.5 s tests is thin.
   - Children that tests spawn are outside the bound: `ledger/test/multiprocess.test.ts:43,71` (3 concurrent), `effects/test/attempts.test.ts:31`, `keystore/test/sidecar.test.ts:47,198`, the `documents-yaml/src/bounded.ts:30` workers, `contracts/test/support/node.ts:11` (used by 10 files, `authority.test.ts` among them), and the tsc and pnpm runs in `pack.test.mjs:21-23` and `pack/harness.mjs:31,84`.
   - `--concurrency` also limits the tsc build and typecheck tasks. Change line 14's "test processes and workers" to "vitest workers (children that tests spawn are listed, not bounded)". The ADR should state the split, and the after run should record contracts' slowest test.

7. **Cache replays and the run budget (advisory).** `pnpm test` runs on v26.13.0, the same version as the matrix's reference line (`T37.md:128`). After the forced runs, that line replays from cache. `pnpm lv11` also runs the whole matrix (`registry.mjs:8`, `node-lines.mjs:59`). Change AC3's first bullet to "`TURBO_FORCE=true pnpm test:matrix` once on both lines". Add: "the after run of deliverable 5 is the first of the three forced runs; AC5's lv11 is the only other full run".

8. **Measurement (advisory).**
   - Line 24's swap claim has no build record that I found, and nothing measures memory.
   - The 1-minute load average lags behind the real load.
   - A separate loop can outlive a failed run, and the worker's harness may block `sleep`.
   - Change deliverable 5's last sentence to: "…sampled about every 5 s by a sampler started and stopped in the same command (a `trap` kills it on any exit; `uptime` or `os.loadavg()`), writing only to the scratchpad. Also record the idle load, `sysctl vm.swapusage` and `df -h .` before and after, and skip the before run, with the figures, if free disk is too low."

9. **Records and format (advisory).**
   - No dedicated turbo ADR exists. T1's turbo decisions are `ADR-001:17` and `ADR-004:17`. Lines 38 and 97 should read "ADR-001 and ADR-004".
   - REQ-PLAT-106, which names Turborepo and Vitest (`ADR-001:11`), belongs in lines 45 and 96.
   - Line 34 should read "each workspace member's, including `tooling/package-template` (`pnpm-workspace.yaml:5-6`)".
   - At 802b993, OPEN FINDINGS (`LEDGER.md:40-44`) has no T37 row, although line 98 says it carries one; add the row before dispatch.
   - Out of scope bullet 1 should name its owner: "(production deadlines: D-T34a-1, REC.2)".
   - Otherwise the header fields match the template and T34a's accepted form.

10. **Fit (advisory).** With the environment-variable route, the change fits 250 lines easily: about 15 wrapper lines, 1 `turbo.json` line, a 60–90 line guard and the ADR. Per-package configs would not be turbo inputs (`turbo.json:18-20`), so a later change to them would leave cached results stale without warning. Prefer the environment variable.