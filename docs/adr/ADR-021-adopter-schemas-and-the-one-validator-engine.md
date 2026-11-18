# ADR-021: Adopter-schema normalisation and the one code-free validator engine

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-124, REQ-DX-125, REQ-DX-133 (shared decision SD-154); REQ-PLAT-226 (T3's bounded check, which runs over this engine)
- **Spec:** §12.6 REQ-DX-124, -125, -133; §3.4.2 (Amendment 1 conditions INJ-07f and HOST-09g); `package-graph.csv` row `contracts`; U1 C2, C3, C10 and §4.7 (U1:417–566), U1:1376–1377, U1:1385

## Context

Adopters supply schemas as raw JSON Schema or through Standard JSON Schema. Those schemas must be normalised once to 2020-12, and only the normalised form recorded. A schema from an untrusted source (an unadmitted MCP server or component) must be validated without generating code. U1 §4.7 left open whether TypeBox offers a non-generating path. T3's bounded check must apply its bounds over this engine rather than build a second one.

## Decision

- **Where it sits.** Under the `contracts` row of `package-graph.csv`, whose third-party runtime set is `typebox`:
  - the normaliser is `src/schema.ts`;
  - the validator engine is `src/validator.ts`;
  - the I-JSON check is `src/json.ts`;
  - the vendored Standard Schema interfaces are `src/standard-schema.ts`.

  They are pure functions, with no I/O and no new dependency. No graph row is added.
- **The engine.** `validator(schema)` interprets the schema keyword by keyword with TypeBox 1.4.4's `typebox/schema` `Check` and `Errors`. TypeBox has two paths: the interpretive `Check*` functions, and `Build`/`Compile`, which evaluate generated code through `new globalThis.Function` (`system/environment/evaluate.mjs`). The engine never calls `Compile` or `Build`.
  - It first checks that the schema is valid 2020-12, against the 2020-12 meta-schema, with the same engine. A schema that fails throws `ContractViolation` `contracts/schema_invalid`, because normalising first is the documented precondition.
  - The validating function is total. Issues carry the failed keyword and the value's path, never the value. A degenerate schema (an unproductive `$ref` cycle) yields `schema_unevaluable` instead of a stack overflow.
- **The evidence.** A test runs in a child process whose preload records and refuses every route to code generation: the `Function`, `AsyncFunction` and generator constructors, `eval` and `node:vm`. A crafted untrusted schema, with property names, `$id` and `enum` values shaped as code and a recursive `$defs`, normalises and validates with no route reached. A control run of TypeBox's `Compile` under the same preload is recorded. A mutant that validates through `Compile` fails the test.
- **One engine.** It is the one engine for every schema origin. An accelerated path for admitted schemas is not built in round 1. If one is ever added, it is never used for untrusted schemas. T3's bounded `Check` (REQ-PLAT-226) wraps this engine with size and depth bounds.
- **Normalisation.** `normalizeSchema(input)` accepts a raw JSON Schema, a boolean schema, or a `StandardJSONSchemaV1` object (converted through `~standard.jsonSchema.input({ target: "draft-2020-12" })`, called as a method). It returns a frozen, plain I-JSON copy with `$schema` set to 2020-12. It refuses `schema_unconvertible` in five cases:
  - there is no converter;
  - the converter throws;
  - the result is not I-JSON;
  - it declares another dialect (draft-07 and older are refused, not translated);
  - it is not a valid 2020-12 document.

  A part records only the returned value.
- **The vendored interfaces.** The Standard Schema interfaces are vendored unchanged from `@standard-schema/spec` 1.1.0, the current release, published 2025-12-15. The MIT notice is kept in the shipped declaration. A type-level test holds the copy equal to the upstream dev dependency.
- **The I-JSON check.** `checkIJson(value)` rejects:
  - class instances, `Date`, `Map` and `Set`;
  - bigints, functions and symbols;
  - `undefined` values and array holes (implicit absence);
  - non-finite numbers, and integers of magnitude 2^53 or more;
  - unpaired surrogates, symbol keys and cycles.

  Each issue is located, and none quotes the record.

## Consequences

- REQ-DX-124 and REQ-DX-125 close at their live legs: HOST-09g on LV-09 (T118) and INJ-07f on LV-07 (T117). This ticket reaches fixture-verified (DEFERRALS).
- TypeBox reports a `false` subschema as keyword `boolean`; the engine renames it `false_schema`.
- Interpreting costs more per call than compiled code. K3 owns the per-call validation budget, and REQ-SCOPE-208 asks for a measurement before any claim.

## Alternatives considered

- TypeBox `Compile` with acceleration turned off (`Settings.useAcceleration`): that is a global switch any code can flip, and the compile path still builds code strings.
- Ajv: it compiles code by design and has four dependencies (U1 F3).
- Translating draft-07: there is no requirement for it, and a lossy translation would sit at the trust boundary.

## Revisit trigger

T3's bounded check lands (and wraps this engine), K3 measures validation cost against its budget, TypeBox changes its interpretive path, or a Standard Schema release changes the converter interface.
