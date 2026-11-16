# ADR-197: An ample default test and hook timeout for every package suite, set by the turbo wrapper

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T52
- **Requirement ids:** REQ-PLAT-100
- **Spec:** chain notes "Load-independent tests (T34a)"; ADR-155 (the bounded test harness); T34a's rule

## Context

The coordinator routed this fix before T52's change (ruling 3, 2026-11-16T06:30Z). T52's final gate ran `TURBO_FORCE=true pnpm test:matrix` twice on a shared 12-CPU machine at a 1-minute load of 33 to 107. The load came from work outside the build. Both runs failed only on vitest's default 5,000 ms per-test timeout, in `@heniochos/contracts`' heavy schema-validation cases, and some cases repeated. The same suite passed 490 of 490 on the same tree at load 11 to 13. T34a's rule is to keep load-sensitive limits out of tests that are not about them. vitest's 5 s default is such a limit: it applies to every package test that sets no bound of its own. Tooling's suite already runs at `testTimeout: 120_000` and `hookTimeout: 120_000` (tooling/vitest.config.mjs). The package suites run on vitest's defaults. Every package's `test` script must stay exactly `vitest run`, with no per-package vitest config (ADR-155's guard). vitest 5.1 reads its worker count from `VITEST_MAX_WORKERS`, but it has no environment variable for a timeout.

## Decision

- **One place.** `tooling/bin/turbo.mjs`, the bounded wrapper every turbo run goes through (ADR-155), appends `--testTimeout=120000` and `--hookTimeout=120000` (`TEST_TIMEOUT_MS`) to the run's pass-through arguments.
  - It does so only when every task the run names is a vitest task: `test` or `test:tooling`, alone or package-qualified.
  - turbo hands pass-through arguments to the tasks a run names, never to their dependencies. A run of `test` gives its `build` dependencies nothing (observed on turbo 2.11.10: `tsc -p tsconfig.build.json`, then `vitest run --testTimeout=120000 --hookTimeout=120000`). A run naming any other task (`build`, `typecheck`, or `build test`) gets no timeout arguments, because they would reach that task too.
  - A caller's own `--testTimeout` or `--hookTimeout` after `--`, in camel or kebab case, wins over the default.
- **The value is tooling's own, 120 s.** `test:tooling` keeps its config, and the flag it now also receives is that config's value. A tooling test holds the two equal, so the config stays the value in force.
- **What it does not change.** A test that sets its own bound keeps it, because vitest's per-test timeout overrides the default, and a test about a deadline keeps its short bound. The `test` scripts stay `vitest run`, and no vitest config is added.
- **The proof** is in `tooling/test/test-bound.test.mjs`:
  - the wrapper adds the default to vitest runs and to no other run;
  - a caller's value wins;
  - the workspace's vitest, run over two synthetic files, honours both flags, and a test's own 100 ms bound still fails it.

## Consequences

- A package test fails by time only when it is slower than 120 s, or slower than its own bound. A load spike no longer fails a test that is not about time. T52's gate records every case that still runs over 5 s, so the coordinator can see what the old default would have refused.
- The pass-through arguments are part of turbo's task hash, so the first forced run after this change misses the cache once, as any argument change does.
- A direct `vitest run` in a package directory, outside the wrapper, keeps vitest's 5 s default. The build's gate commands all go through the wrapper.

## Alternatives considered

- **A `testTimeout` in each package's vitest config.** Rejected: ADR-155's guard forbids per-package config, and the value would be repeated in every package.
- **One root vitest config passed by `--config`.** Rejected: it would replace each package's resolution of its own root and change every script.
- **An environment variable.** Rejected: vitest 5.1 reads none for timeouts, only `VITEST_MAX_WORKERS` among the bounds.
- **Raising individual heavy tests' bounds.** Rejected as the general fix. It moves the limit case by case, and the next heavy case fails the next gate.

## Revisit trigger

vitest gains a timeout environment variable or a workspace-level default, a run must mix vitest and non-vitest tasks under one turbo invocation, or a package suite's slowest case approaches 120 s.
