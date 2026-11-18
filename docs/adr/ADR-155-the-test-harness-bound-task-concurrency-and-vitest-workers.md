# ADR-155: The test harness's bound: task concurrency and vitest workers

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T37a
- **Requirement ids:** none (a run-time insert); related, not stamped: REQ-PLAT-100 and REQ-PLAT-106 (T1's)
- **Spec:** amends ADR-001 (the turbo wrapper and the tasks) and ADR-004 (the Node-line matrix); the T37a contract, deliverables 1–4

## Context

`pnpm test`, `pnpm test:matrix` and `pnpm lv11` all run `tooling/bin/turbo.mjs run …`. The wrapper passed no `--concurrency`, so Turborepo 2.11.10 ran up to 10 tasks at once (`node_modules/turbo/docs/reference/run.mdx`, `--concurrency`, default 10). Each part's `test` script is `vitest run`, and vitest 5.1.0 then starts `availableParallelism() − 1` forked workers per run (`node_modules/vitest/dist/chunks/index.Di8au7q4.js:1629-1631`, default pool `forks` at `:8825`). On this 12-CPU host, that is up to 10 × 11 workers beside 10 vitest main processes. `contracts` tests that take 1.2–2.5 s alone passed vitest's 5,000 ms default at a load average of 47.9 (`docs/build/runs/T37.md:79`). Other processes shared that load, so the harness's oversubscription is one contributor, not the whole cause.

Turbo's default environment mode is strict, so a task sees only the variables `turbo.json` lists (`node_modules/turbo/docs/reference/configuration.mdx`, `envMode`). vitest reads `VITEST_MAX_WORKERS` after its config and its command line (`index.Di8au7q4.js:8872`, then `:9039-9041`).

## Decision

- **The wrapper bounds every run.** For a `run`, or turbo's implicit run (a task name where the subcommand goes), it appends `--concurrency=<c>` before any `--`. It leaves turbo's other subcommands unchanged (`ls`, `query`, `watch` and the rest of `turbo --help`).
- **A caller's value wins**, in turbo's precedence: the flag (`--concurrency=N` or `--concurrency N`), then `TURBO_CONCURRENCY`, then `concurrency` in `turbo.json` (or `global.concurrency`). The wrapper then adds no flag. An empty `TURBO_CONCURRENCY` counts as unset, as turbo reads it. A percentage resolves as turbo 2.11.10 resolves it: ⌊P × pct / 100⌋, at least 1. A caller's `VITEST_MAX_WORKERS` that is a positive integer wins in the same way.
- **The split.** P is `os.availableParallelism()`. With nothing set, c = ⌊√P⌋ and w = max(1, ⌊P / c⌋ − 1). A caller's c gives w = max(1, ⌊P / c⌋ − 1), and a caller's w gives c = max(1, ⌊P / (w + 1)⌋). On this host (P = 12) the default is c = 3 and w = 3: a product of 9, with 12 harness processes counting each run's vitest main process.
  - **Why the −1.** Each task's vitest main process transforms modules and collects results, so the split keeps c × (w + 1) ≤ P. With c = 1 this gives vitest's own default, P − 1.
  - **Why the square root.** The task graph has two shapes: many small part suites, and a few large ones (the tooling suite, `contracts`). The square root balances task concurrency against the workers each large suite gets.
  - Each factor is at least 1, and the derived product stays at or below P. Only a caller's own values can push it higher (for example `--concurrency=20` gives w = 1, a product of 20).
- **The worker count travels as `VITEST_MAX_WORKERS`**, which the wrapper sets and `turbo.json` lists in `globalPassThroughEnv`. A second pass-through variable, `HENIOCHOS_TEST_BOUND`, records the caller's resolved values, so the guard can recompute the wrapper's choice inside a task: a task cannot see the flag. Neither variable is in `globalEnv` or a task's `env`, so the bound keys no cache. `HENIOCHOS_NODE_VERSION` still keys it per Node line. Every member's `test` script stays exactly `vitest run`, with no per-package vitest config.
- **`--parallel` is refused** (exit 2). It runs every task at once and makes turbo ignore `--concurrency`, so no run under it is bounded. It is deprecated in 2.11, and no caller uses it. A caller's concurrency that turbo would refuse (`0`, `1.5`, `abc`) is refused the same way.
- **The guard** is `tooling/test/test-bound.test.mjs`. It fails when the wrapper adds no bound to a run, and when a member's script is not `vitest run`. Under turbo (`TURBO_HASH` set), it also fails when this process's `VITEST_MAX_WORKERS` is not the derivation's value for the recorded inputs (the `matrix.test.mjs` pattern).

## Consequences

- At most c test tasks run at once, each with at most w workers.
- **Children that tests spawn are outside the bound**, and no ticket owns them:
  - the ledger's multiprocess tests (`packages/ledger/test/multiprocess.test.ts`);
  - the effects attempt children (`packages/effects/test/attempts.test.ts`);
  - the keystore custody sidecar and its CLI (`packages/keystore/test/sidecar.test.ts`);
  - `documents-yaml`'s worker per parse (`packages/documents-yaml/src/bounded.ts`);
  - the `contracts` node-support helper (`packages/contracts/test/support/node.ts`) and `testkit`'s loader probes (`packages/testkit/test/index.test.ts`, `loop.test.ts`);
  - in the tooling suite, the pack harness's `tsc` and `pnpm` runs and the other `run()` children (`tooling/pack/harness.mjs`, `tooling/graph/example-run.mjs`).
- **Heterogeneous cores.** The host is an Apple M3 Pro with 6 performance and 6 efficiency cores (`sysctl hw.perflevel0.logicalcpu`, `hw.perflevel1.logicalcpu`). `availableParallelism()` counts all 12, and macOS gives no core affinity. So once more than 6 harness processes are busy, some run on the slower efficiency cores. The split counts logical CPUs only, so it carries to any host. It does not pin to performance cores.
- Load from other processes on the machine is not bounded here.
- `turbo watch` is not bounded. Its tasks are persistent, and no workspace script runs it.
- `turbo.json` is read as JSON. A comment in it would stop the wrapper rather than be ignored.

## Alternatives considered

- **Per-package `vitest.config` with `maxWorkers`.** It is not a turbo input (`turbo.json` task `inputs`), so changing it would leave stale cache results, and it would be 11 files instead of one variable.
- **`VITEST_MAX_WORKERS` in `globalEnv`.** It would key the cache by the bound, so a different bound would never replay a result.
- **A product of P with no allowance for the main process** (c = 3, w = 4 on this host). This gives 15 harness processes on 12 CPUs.
- **Performance cores only** (`hw.perflevel0` on macOS). This is host-specific, and it would leave the efficiency cores idle.
- **Passing `--parallel` through.** That would be a run with no bound.

## Revisit trigger

Any of these:
- turbo leaves 2.11, or changes how it resolves concurrency or its environment modes;
- vitest leaves 5.1, or changes how it reads `VITEST_MAX_WORKERS`;
- a measured run shows the split leaves the CPUs idle, or still oversubscribes them;
- a ticket takes ownership of the children that tests spawn, or of host load.
