# ADR-002: Build tooling lives outside the product package graph and the composition census

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T1
- **Requirement ids:** REQ-PLAT-101, REQ-PLAT-232 (gap MAP-PLAT K5)
- **Spec:** §2.4 invariant 4 (core parts and tooling packages); §13.6 (the composition census)

## Context

The workspace needs tooling of its own: the LV-11 entry point and checks, the scanner, the toolchain installer, the Node-line matrix and the pack harness. Gap MAP-PLAT K5 asks where that tooling sits relative to the 58-row `package-graph.csv` and the composition census.

## Decision

Build tooling lives in `tooling/` as plain ES modules run directly by Node. It is not a workspace package, has no graph row, is never packed and has no census row. Its dependencies are root devDependencies of the workspace. The only workspace member under `tooling/` is the package template (ADR-001), which is private, has no graph row and is packed only as a pipeline fixture. Core-part rules (PLAT-101) apply to graph rows only; the spikes rule (REQ-SCOPE-106) applies to tooling too.

## Consequences

- The product graph and census stay exactly the spec's; T8's graph gate can treat `packages/*` as the product set.
- Tooling code is JavaScript checked by its tests, not by `tsc`.
- OQ-06's round-2 `trust` adoption of the build tooling's `evaluate` reads from here.

## Alternatives considered

- A private `tooling` workspace package: it would be packed by "pack every workspace package" and blur the product set.
- Tooling inside `testkit`: `testkit` is a product part with its own row.

## Revisit trigger

Tooling needs a build step, or a part must import tooling code at runtime.
