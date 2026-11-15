# T37a — Bounded test parallelism

- **Sequence:** 38a of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T37
- **Run:** `implement-spec spec=docs/tickets/038a_T37a__bounded-test-parallelism.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 250 changed lines excl. generated/fixtures

## Goal

Bound the vitest workers and the turbo task concurrency that the workspace's test commands start at once: `pnpm test`, `pnpm test:matrix` and `pnpm lv11`. Children that tests spawn are listed, not bounded. The aim is that passing tests do not depend on the harness's own parallelism. Load from other processes is out of scope: it is recorded, not fixed. Assertions, the product's own limits and the tests' timeouts stay as they are; only the harness's concurrency changes.

This ticket was inserted at run time after T37. Re-confirm each point below at build time.
- **Turbo concurrency is unbounded.** `tooling/bin/turbo.mjs` passes no `--concurrency`, so Turborepo runs up to 10 package tasks at once by default.
- **Vitest workers are unbounded.** Each package's `test` script is a plain `vitest run`, with no worker bound and vitest's default 5,000 ms `testTimeout`. vitest's default pool is `forks`, with `availableParallelism()−1` workers per process (11 on this machine), capped by the file count.
- **The failure record.** T37's first `pnpm test` and `pnpm test:matrix` runs failed: `contracts` tests T37 does not touch ran just over 5,000 ms at a load average of 47.9 on 12 CPUs. The same tests take 1.2–2.5 s alone.
  - The record names other processes in that load, and the same unbounded harness passed at load 6.0 (`docs/build/runs/T37.md:79,128`). So the harness's oversubscription is one contributor, not the whole cause.
  - T33 gave two `contracts` tests explicit 30 s timeouts for the same symptom (`runs/T33.md:68`).
- **Memory.** The coordinator observed swap growing to tens of GB during build test runs, which filled this machine's disk twice. No build record measures memory, so this ticket records swap and free disk around its runs.

## Load (read these — do not re-read others)

- **Code** (re-confirm at build time):
  - `tooling/bin/turbo.mjs`, all of it;
  - `turbo.json`: its `tasks`, `globalEnv` and the absence of `envMode`, which means strict mode;
  - the root `package.json` scripts (`test`, `test:tooling`, `test:matrix`, `lv11`);
  - `tooling/matrix/node-lines.mjs` and its test `tooling/test/matrix.test.mjs` (the `process.env` pattern at about :41);
  - `tooling/vitest.config.mjs`;
  - each workspace member's `package.json` `test` script, including `tooling/package-template` (`pnpm-workspace.yaml`);
  - `tooling/lv11/run.mjs` and `tooling/lv11/registry.mjs`, since LV-11 runs the matrix;
  - for vitest 5.1.0's worker options: `maxWorkers` and `fileParallelism`, the `VITEST_MAX_WORKERS` environment variable and the default pool, read from `node_modules/vitest`;
  - for Turborepo's concurrency and strict environment mode: the docs bundled with the installed `turbo` package.
- **Records:** ADR-001 and ADR-004 (T1's turbo and matrix decisions); `docs/build/runs/T37.md` and `runs/T33.md:68`.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.

## In scope — deliverables

1. **A bounded task concurrency** (no requirement id; related to REQ-PLAT-100 and REQ-PLAT-106, which are T1's).
   - `tooling/bin/turbo.mjs` passes `--concurrency=<n>` only to `run`, inserted before any `--`, with `<n>` derived from `os.availableParallelism()`.
   - It does not insert the flag if the caller already set concurrency by flag (`--concurrency=N` or `--concurrency N`), by `TURBO_CONCURRENCY`, or in `turbo.json`. The worker count is then derived from the caller's value (a percentage resolved as turbo resolves it).
   - A caller's own `VITEST_MAX_WORKERS`, if it is a positive integer, wins in the same way.
   - When a caller's values push the product above `availableParallelism()`, each factor stays at least 1, and the run ledger records the product. The ceiling in deliverable 2 binds only the derived default.
   - `--parallel` ignores the flag; record what the wrapper does with it.
   - The run ledger records the derivation rule and the value.
2. **A bounded worker count per test process.**
   - Every workspace member's vitest run takes at most N workers, through vitest's own `VITEST_MAX_WORKERS`. That covers the ten parts, `tooling/package-template` and `//#test:tooling`.
   - The variable holds an integer that the wrapper sets and `turbo.json` lists in `globalPassThroughEnv`. Package scripts stay `vitest run`, with no per-package vitest config. Record another route only with its reason.
   - Each factor is at least 1, and their product, task concurrency times workers, stays at or below `availableParallelism()`. The ADR states the split, and why.
3. **Caching and the matrix stay correct.** The bound never keys turbo's cache: it is a pass-through variable. `HENIOCHOS_NODE_VERSION` keeps keying the cache by Node line, and `test:matrix` keeps running its lines one after another.
4. **A guard.** A tooling test fails in any of these cases:
   - the wrapper runs a `run` with no concurrency bound;
   - under turbo (`TURBO_HASH` set), the tooling suite's `process.env.VITEST_MAX_WORKERS` is not a positive integer equal to the value the wrapper chose, as given by the wrapper's exported derivation for the concurrency and variable in force, following the `matrix.test.mjs` pattern;
   - a member's `test` script is not exactly `vitest run`.

   Mutation-check it three ways: remove the wrapper's flag; remove `VITEST_MAX_WORKERS` from `globalPassThroughEnv`; and set one member's script to pass its own `--maxWorkers`. Each must fail the guard.
5. **Measurement.**
   - Record before and after the wall time of one forced `pnpm test` (`TURBO_FORCE=true`), its peak load average and contracts' slowest test.
   - Sample about every 5 s with a sampler started and stopped in the same command: a `trap` kills it on any exit. Use `uptime` or `os.loadavg()`, and write only to your scratch subdirectory.
   - Also record the idle load, `sysctl vm.swapusage` and `df -h .`, each before and after.
   - If free disk is under 6 GiB, skip the before run and record the figures instead.

## Out of scope

- **Test behaviour.** No assertion changes, nor any test's own timeout, nor vitest's `testTimeout` default. T34a's test bounds and the explicit 30 s timeouts stay as they are.
- **Product deadlines and limits.** None change. The production deadline question is D-T34a-1, owned by REC.2.
- **Children that tests spawn.** The multiprocess ledger tests, the effects attempt tests, the keystore sidecar, `documents-yaml`'s bounded workers, the `contracts` node-support helper, and the pack harness's tsc and pnpm runs. They are listed in the ADR and not bounded here; no ticket owns them.
- **Load from other processes on the machine.** No ticket owns it.
- **Hosted CI and the runners.** No workflow file is added. The operator's runner settings are T106's and T121's.
- **Toolchain versions and pins** (T1).

## Acceptance criteria

- [ ] AC1 — `turbo.mjs` passes a bounded `--concurrency` to `run` unless the caller set one. Every member's vitest run receives the integer `VITEST_MAX_WORKERS` through `globalPassThroughEnv`. The guard of deliverable 4 enforces both, and its three mutation checks are recorded. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The bound does not key the cache.
  - Run `node tooling/bin/turbo.mjs run test test:tooling --dry=json` under two bounds: `--concurrency=1` with `VITEST_MAX_WORKERS=1`, and the derived default. Both list identical task hashes; record both. Dry runs execute nothing.
  - `test:matrix` still runs both lines one after another.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The suite passes under the bound. Record the 1-minute load average just before each run, and every count.
  - Run `TURBO_FORCE=true pnpm test:matrix` once, on both lines.
  - Run three consecutive forced `pnpm test` runs (`TURBO_FORCE=true`) on one line. The after run of deliverable 5 is the first of these three.
  - Deliverable 5's before run and AC5's `pnpm lv11` are the only other full runs. Run no more than that, because this machine's memory and disk are tight.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The before and after measurements of deliverable 5 are recorded, including the 1-minute load average just before each run. The after run's peak load average is at or below about twice `availableParallelism()`, net of the recorded idle load. If it is not, report the figures and why. *(agentic · layer: engineered)*
- [ ] AC5 — `pnpm typecheck` passes. `pnpm lv11` passes, except for the expected `scope-104.overlap-scan corpus-not-supplied`. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no result is promoted, and a load failure is never accepted by rerunning) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Related requirement rows (not stamped):** REQ-PLAT-100 and REQ-PLAT-106, which are T1's.
- **Decisions owned:** the concurrency and worker split, recorded in an ADR that amends ADR-001 and ADR-004. The ADR also lists the spawned children that remain outside the bound.
- **Hardware:** the build host is an Apple M3 Pro (`docs/design/E3_artifacts/spike-harbor-trials.md:20`), so its cores are not uniform. Record the split you choose with that in mind.
- **Why this is an insert:** the same harness-load symptom reached the T33, T34 and T37 boundaries. The coordinator observed swap growth during test runs that filled this machine's disk twice. The ledger's OPEN FINDINGS carries the finding until this ticket lands. A fresh-context review of this contract asked for revisions, and they are applied.
