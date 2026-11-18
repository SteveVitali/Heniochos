# ADR-004: The Node-line test matrix

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-100 (shared decision SD-004)
- **Spec:** §13.1 (REQ-PLAT-100: v26 reference from 2026-10-28, v24 floor until 2028-04-30)

## Context

CI runs every part's tests on each supported Node LTS line. Turborepo does not hash the Node version on its own, so one line's cached results could stand in for another's.

## Decision

- `tooling/matrix/node-lines.json` lists the lines, each on its verified toolchain archive (ADR-003): 24 (floor, `.toolchain/node-v24`) and 26 (reference, `.toolchain/node-v26`, per the operator's 2026-11-12T04:54:39Z ruling).
- `tooling/matrix/node-lines.mjs` holds the policy (v24 required through 2028-04-30, v26 always), the definition check (a missing line or a changed role fails), line resolution (the line's toolchain binary, counted only if its `--version` has the line's major; the host's Node is never used) and the runner. `pnpm test:matrix` runs `turbo run test test:tooling` once per line on that line's binary.
- The turbo wrapper sets `HENIOCHOS_NODE_VERSION`, a turbo `globalEnv`, to the running binary's exact version, so the cache is keyed per line, and it puts the verified pnpm first on PATH. A test asserts that, under turbo, it runs on that very binary.
- The LV-11 check `plat-100.node-lines` runs the whole matrix.

## Consequences

Adding a line (v28) is one entry plus a policy row. A line that cannot be resolved fails the check; it is never skipped.

## Alternatives considered

- Hosted CI matrix jobs: not allowed on `program/wave-1` or `main` (operating rule 3).
- `turbo --force` for each line: correct but discards caching.

## Revisit trigger

A Node LTS line starts or ends (v28 in April 2027; v24's end of life on 2028-04-30), or a line's pinned release changes.
