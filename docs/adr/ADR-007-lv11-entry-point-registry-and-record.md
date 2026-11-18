# ADR-007: The one LV-11 entry point, its check registry and the check-result record

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-100, REQ-PLAT-101, REQ-PLAT-105, REQ-PLAT-112, REQ-PLAT-232, REQ-SCOPE-106 (shared decision SD-002)
- **Spec:** §3.4 (LV-11, on the operator's local runner, never hosted CI); §3.5 (CI rows bind to the composed run's build and stores; `sourceSha` is LV-12's binding); §13.5

## Context

LV-11 runs the real pipeline over the real artifacts. Every later CI check (T4, T6, T8, T14, T17, T19, T27) plugs into one entry point, and each result must bind to the composed build.

## Decision

- **Entry point.** `pnpm lv11` (`node tooling/lv11/run.mjs`). Without `--artifacts` it composes the build (`turbo run build`, then `packAll` into `out/lv11/artifacts`); with `--artifacts <dir>` it takes a composed run's tarballs. `--store-id` (repeatable) names the composed run's StoreIds. It runs every registered check in order and exits 0 only when all pass.
- **Registry.** `tooling/lv11/registry.mjs` exports an array; each entry is `{ id, requirements, decisions?, module, export? }`, and a later ticket appends entries. A check object's `run(ctx)` gets `{ root, now, artifacts, storeIds }` and returns `{ findings, details? }`. A throw is recorded as `error`, never `pass`.
- **Record** (`lv11.check-result`, schemaVersion 1; default `out/lv11/check-result.json`): `startedAt`, `finishedAt`, `build` (`artifactsFrom`, each artifact's file, name, version and sha256, `artifactSetSha256`, `storeIds`, and `sourceSha: null`, reserved for LV-12), `checks` (id, requirements, status, location-only findings per ADR-008, optional details) and `summary`.

## Consequences

- T1 registers six checks: `plat-105.pm-config`, `plat-100.node-lines`, `plat-112.toolchain`, `plat-101.core-imports`, `scope-106.spikes-excluded` and `plat-103.packed-artifacts`.
- Fixture runs never close an LV-11 row (live-first acceptance). T106 runs it at GATE-LIVE-0 over the composed run's artifacts and StoreIds, and T121 re-checks it at GATE-LIVE-1 (D-T1-1).

## Alternatives considered

- One script per check: no single record and no single exit status.
- A JSON registry: it cannot carry the check code, and a module array is just as easy to append to.

## Revisit trigger

T17's evidence vocabulary defines the round-1 evidence record, or T106 needs fields the record lacks.
