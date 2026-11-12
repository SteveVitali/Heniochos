# ADR-012: The contracts package scaffold, its export map and its schema sources

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-124 (no TypeBox type in a public signature); the scaffold deliverable of T2 (spec §4.1, §2.4 invariants 1 and 5)
- **Spec:** §4.1 (responsibility and boundary of `contracts`); §2.4 invariants 1 and 5; `package-graph.csv` row `contracts` (third-party runtime `typebox`); U1 C1–C2 (U1:417–566)

## Context

`contracts` is the first product package. Every later part peers on it, and every later ticket adds types to it. Its layout, its one runtime dependency and the way its TypeBox definitions reach T3's schema pipeline have to be settled before any of that lands. U1 C2 asks that each recorded shape have one TypeBox definition with its TypeScript type derived from it, and also that no TypeBox type appear in a public signature.

## Decision

- **Package.** `packages/contracts`, named `@heniochos/contracts`, private, version 0.0.0, copied from T1's template (ADR-001): `type: module`, `sideEffects: false`, compiled JavaScript with `.d.ts`, `files: ["dist"]`.
- **Export map.** The root `.` export (with `types` and `default` conditions), and `./package.json`. There are no wildcards, no `./internal` and no deep paths. A later plane subpath (`./run`, `./engine`, `./compute`, `./compose`, `./authority`; spec §4.1) is built from `src/<subpath>/index.ts` and exported as `./<subpath>`.
- **Runtime dependency.** `typebox` 1.4.4, the newest release past the seven-day floor on 2026-11-12. Versions 1.4.5 and 1.4.6 were inside it. It is used only through `typebox` (`Type`) and `typebox/schema` (`Check`, `Errors`, `Meta`). `@standard-schema/spec` 1.1.0 is a dev dependency only, used by the vendored interface's conformance test (ADR-021).
- **No import-time effects.** A module's top level only defines values. A test imports the built package in a child process with every file, process, network, environment, clock, randomness and stdio access stubbed to record and throw. The test asserts that nothing was touched and that no global or process listener was added.
- **Schema sources.** `src/schemas.ts` holds the TypeBox definitions of the shapes that are recorded or exchanged: `heniochos/refusal@1`, `heniochos/issue@1`, `heniochos/error@1` and `heniochos/diagnostic@1`. It also exports `schemaSources`, the list T3's pipeline reads. The module stays off the export map, so no TypeBox type reaches the public declarations. The public types (`Refusal`, `Issue`, `Diagnostic`, `HeniochosErrorJson`) are written as plain declarations, and a type-level test binds each to its source's `Static`. `Refusal` and `Issue` are bound as deep-equal types; `Diagnostic` is bound by assignability and equal keys.

## Consequences

- T3's pipeline (REQ-DX-122) picks the sources up from `schemaSources` and emits `schemas/<name>.<major>.json`. Until T3 derives the public types from them, the type-level test is the binding, and a drift fails `pnpm typecheck`.
- `contracts` is a core row whose curated third-party set is `typebox` (ADR-009's scanner and `plat-101.core-imports` pass).

## Alternatives considered

- Exporting the TypeBox values publicly, typed as TypeBox types: this breaks REQ-DX-124.
- `export type Refusal = Static<typeof RefusalSchema>`: the emitted declaration names TypeBox's `Static`, so TypeBox would reach the public API.
- Leaving `$id` off until T3: C2 puts the schema id in the one definition, so the source carries it.

## Revisit trigger

T3's pipeline lands and derives the public declarations from the sources. Or a TypeBox release past the floor carries a fix this package needs.
