# ADR-023: The schema source, its generated artifacts and the drift gate

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T3
- **Requirement ids:** REQ-DX-122, REQ-SCOPE-312 (SD-024)
- **Spec:** §4.1 ("Each contract has one schema source, its artifacts are generated, and drift fails the build"); §12.6 REQ-DX-122 (U1:1374); §13.7 REQ-SCOPE-312 (A4:579); U1 §3.5; ADR-012

## Context

Every recorded, exchanged or documented shape needs one TypeBox definition, a TypeScript type derived from it and a committed JSON Schema 2020-12 file. CI must fail when regeneration differs. REQ-DX-124 also forbids a TypeBox type in any public signature, so `export type X = Static<typeof XSchema>` is ruled out: its declaration names TypeBox. T2 bound hand-written types to its four sources by a test until this pipeline derived them (ADR-012).

## Decision

- **Source.** Each package that has shapes keeps a registry, `src/schemas.ts`, off the export map. It exports `schemaSources` (public type name → TypeBox source) and `declaredSchemaSources`. Each source carries its `$id` (`heniochos/<name>@<major>`). In `contracts` the sources live in `src/schemas.ts` (T2's four and the credential-pattern set) and `src/sources/*.ts`.
- **Generation.** `tooling/schema/pipeline.mjs` (`pnpm schemas`) emits two kinds of file:
  - `schemas/<name>.<major>.json`: `{ "$schema": 2020-12, "$id", …source }`, from the built registry;
  - `src/generated/types.ts`: each public type, printed by the TypeScript checker from `DeepReadonly<Static<source>>`. The type is derived from the source by the compiler, every record is deeply read-only, and the file names no TypeBox type. Brands, template literals and closed sums come through as the source states them.
- **The public types.** T2's `Refusal`, `Issue`, `Diagnostic` and `HeniochosErrorJson` are now aliases of the derived types. `ErrorCode` reaches them as `${string}/${string}` through a `Type.Unsafe` annotation.
- **The one exception.** `documents.JsonValue` is recursive, and its schema is "any JSON value", so no type can be derived from it. Its type stays the declaration in `json.ts`, and its source sits in `declaredSchemaSources`: the schema is still emitted and drift-checked.
- **The drift gate.** `dx-122.schema-drift` (LV-11; also asserted in `pnpm test`) fails when a generated file is missing, differs from a regeneration or has no source. It also fails on an `heniochos/…@N` id spelled in a TypeBox-importing source module that is not registered, and on a duplicate id. The first covers a source edited without regenerating and a generated file edited by hand.
- **Closed sums.** `scope-312.closed-sums` (`tooling/schema/sums.mjs`) fails when two members of one closed sum fold to one spelling, ignoring case and the `-`, `_`, `.` and space separators. A closed sum is an `enum`, a `const` union, a discriminant's `const`s, or a TypeScript string-literal union in product source.

## Consequences

- Changing a shape is: edit the source, run `pnpm schemas`, commit the regenerated files. Review sees the JSON and the type change together.
- The derived types are expanded structurally, so `src/generated/types.ts` is long. It is generated, and equality is structural.
- Every later package that adds a `src/schemas.ts` is picked up with no change to the pipeline.
- The registry here is the pipeline's input, not T5's runtime contract registry.

## Alternatives considered

- Hand-written types bound by a type test (T2's interim): the type is checked, not derived.
- A JSON-Schema-to-TypeScript emitter: a second interpretation of the schema, which loses brands and template literals.
- Exporting `Static<>` types: TypeBox reaches the public declarations (REQ-DX-124).

## Revisit trigger

A shape needs a recursive derived type (TypeBox `Cyclic`), or the generated declarations grow too large for the API reports (T6). Or a second package adds a registry.
