# ADR-001: Workspace layout and the package template

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-106, REQ-PLAT-103 (shared decision SD-001)
- **Spec:** §13.1 (REQ-PLAT-103, REQ-PLAT-106); §2.2 (package identities `<scope>/<part>`); §13.3 (the name is open, OBS-L4-002)

## Context

Every later ticket adds a part as a package, so the layout, the package shape and the build have to be settled once. REQ-PLAT-106 names pnpm workspaces, Turborepo and Vitest. REQ-PLAT-103 requires compiled JavaScript with `.d.ts` that runs without runtime type stripping. The public package name is still open (§13.3), and round 1 publishes nothing (REQ-ARCH-1210).

## Decision

- **Workspace.** pnpm workspaces (`pnpm-workspace.yaml`), pnpm pinned by `packageManager: pnpm@10.32.1` and installed verified in the worktree (ADR-003). Members are `packages/*`, where each product part lives as `packages/<part>` with the name `<scope>/<part>` and `<part>` is its `package-graph.csv` `package` value, and `tooling/package-template`. Nothing else is a member.
- **Scope.** The working scope is `@heniochos`, held in one constant (`tooling/lib/common.mjs` `SCOPE`) and in each manifest's name, until OBS-L4-002 settles the public name.
- **Tasks.** Turborepo (`turbo.json`) runs `build`, `typecheck` and `test` per package with caching, plus the root task `//#test:tooling`. `tooling/bin/turbo.mjs` runs the pinned turbo with telemetry off and its config inside the checkout.
- **Tests.** Vitest 5.1.0 in every package; the tooling suite runs from `tooling/vitest.config.mjs`, which never reaches `spikes/`.
- **Compiler.** TypeScript 6.0.3 (exact pin) with the shared `tsconfig.base.json`: `module`/`moduleResolution` `nodenext`, `target` es2024, `lib` es2024 only (no DOM; web-standard globals come from `@types/node` 24), strict, `verbatimModuleSyntax`, declarations on, no source maps.
- **Template.** `tooling/package-template` (`@heniochos/package-template`, private) is the package every part copies: `type: module`, `sideEffects: false`, an export map with `types` and `default` conditions over `dist/`, `files: ["dist"]`, `engines.node >= 24`, `tsconfig.json` (typecheck of `src` and `test`, no emit) and `tsconfig.build.json` (emits `dist`), and a Vitest test. A part copies the directory to `packages/<part>`, renames the package and keeps `private: true` until a release gate.

## Consequences

- The build emits plain ES modules plus declarations, so consumers never need type stripping (checked on packed tarballs, ADR-006).
- TypeScript 6.0.3 rather than 7.0.2 (the latest): 7.0 ships its compiler API only under `unstable/*` exports, and the scanner (ADR-009) and later API-report tooling need the stable JavaScript API that 6.0 still has.
- A part without a graph row is outside the PLAT-101 scan until T8's graph gate rejects it.

## Alternatives considered

- npm or Yarn workspaces, Nx: REQ-PLAT-106 names pnpm and Turborepo.
- TypeScript 7.0.2: faster, but its API is unstable; revisit below.
- The template under `packages/`: it would be a product package with no graph row.

## Revisit trigger

TypeScript 7 ships a stable compiler API; OBS-L4-002 settles the public scope; or a part needs an export-map form the template does not show.
