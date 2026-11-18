# ADR-088: Package-manager isolation from user and global configuration

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T15
- **Requirement ids:** REQ-PLAT-214
- **Spec:** §13.2 (REQ-PLAT-214); L3 §4.3 ("Resolver defense", "Executable installation") and §5.3 stage 2; Appendix D.2 (`~/.npmrc` is a credential store); ADR-010, ADR-011

## Context

REQ-PLAT-214 isolates the package-manager configuration and rejects unreviewed hooks, configuration dependencies and build caches. Measured on the pinned pnpm 10.32.1, a user's `~/.npmrc` `global-pnpmfile` setting loads and runs a hook during this workspace's install. With no workspace setting, a user's `only-built-dependencies` re-enables a dependency's lifecycle scripts. The workspace's `ignoreScripts: true` already outranks user and global configuration and `npm_config_*` variables, and so do the settings below. Only command-line flags outrank them.

## Decision

- **Settings.** `pnpm-workspace.yaml` adds `ignorePnpmfile: true`, so no pnpmfile runs, the workspace's or one that user or global configuration names. It also adds `sideEffectsCache: false`, so no side-effects build cache is read or written. `turbo.json` adds `remoteCache: { enabled: false }`, so no remote build cache is used.
- **`checkPmIsolation(root, rules)`** reads only the workspace's own files: `pnpm-workspace.yaml`, the root `.npmrc`, `package.json` and `turbo.json`. It never reads a user's home or global configuration. It finds:
  - `pm-hooks-not-ignored`: `ignorePnpmfile` is not `true`;
  - `pm-hook-unreviewed`: a `.pnpmfile.cjs` or `.pnpmfile.mjs` without a reviewed entry (path and sha256), or a `pnpmfile` or `globalPnpmfile` setting in the workspace file, the root `.npmrc` or the manifest's `pnpm` field;
  - `config-dependency-unreviewed`: a `configDependencies` pin with no reviewed entry by exact name, version and hex digest;
  - `build-cache-enabled`: `sideEffectsCache` is not `false`, `sideEffectsCacheReadonly` is set, or turbo's remote cache is not disabled.

  The reviewed lists are `rules.install.isolation` in the trusted policy, and both are empty.
- **The LV-11 check** is `plat-214.pm-isolation`. The test installs a fixture with a hostile `HOME` (a user `.npmrc` and global rc re-enabling scripts and naming a pnpmfile) and hostile `npm_config_*` variables. No script or hook runs. The effective `ignore-scripts`, `ignore-pnpmfile`, `side-effects-cache` and `minimum-release-age` equal those of a clean `HOME`. Without the two settings, the same hostile configuration loads its hook.

## Consequences

- The worktree's own `pnpm install --frozen-lockfile --offline` is unchanged: no lockfile change and no new dependency.
- **Network settings are not covered.** `registry`, TLS and proxy settings from user configuration or the environment still apply, because pnpm 10 does not take them from the workspace file. They cannot change installed bytes, which the lock's integrities fix (T14's closure). An isolated `HOME` and config, as T1's install harness uses, remains the way to run a fully isolated install.

## Alternatives considered

- **A committed `.npmrc` pinning `registry`.** `**/.npmrc` is a credential-file pattern (Appendix D.2), and `npm_config_registry` would still outrank it.
- **A wrapper that every install must use.** Plain `pnpm install` would bypass it. The workspace settings hold for every invocation.

## Revisit trigger

pnpm moves network settings into the workspace file, or adds a hook or cache surface; or a configuration dependency or pnpmfile is proposed for review.
