# ADR-010: Lifecycle scripts are disabled in the workspace configuration

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** shared decision SD-174; the lifecycle-off clause that REQ-PLAT-213 and REQ-DX-513 (T15's rows) build on
- **Spec:** §13.2; §2.4 invariant 6 (no install scripts)

## Context

pnpm 10 already withholds dependency build scripts unless allow-listed, but it still runs the workspace's own `preinstall`, `install`, `postinstall` and `prepare` hooks, and an allow-list entry re-enables a dependency's.

## Decision

`pnpm-workspace.yaml` sets `ignoreScripts: true`, which stops every lifecycle script, allow-listed or not. The `plat-105.pm-config` check fails when `ignoreScripts` is not `true`, when `onlyBuiltDependencies` or `dangerouslyAllowAllBuilds` appears, and when the root `.npmrc` or the root manifest's `pnpm` field sets one of those settings or the floor. A test installs a fixture whose `preinstall`, `install` and `postinstall` scripts would write marker files, together with a root `postinstall`, under the committed settings with the dependency allow-listed. No marker appears. The same install with scripts allowed writes all four, so the absence is the setting's effect.

## Consequences

A tool that needs a postinstall (none today: turbo, rolldown, lightningcss and the TypeScript tooling ship platform binaries as optional dependencies) must be admitted as a separate, bounded build step (T15; REQ-DX-513 is refusal-only at C0). Explicit `pnpm run` scripts still run.

## Alternatives considered

- pnpm's default (dependency builds withheld): it still runs the workspace's own hooks.
- `strictDepBuilds`: it fails installs on any unreviewed build script, but leaves the root hooks on.

## Revisit trigger

T15 admits a bounded build step, or pnpm changes the meaning of `ignoreScripts`.
