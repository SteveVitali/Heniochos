# ADR-024: The bounded check for untrusted JSON

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T3
- **Requirement ids:** REQ-PLAT-226 (L3:498); over SD-154 (ADR-021)
- **Spec:** §13.2 REQ-PLAT-226; §4.1; ADR-021 (the one code-free validator engine)

## Context

Untrusted JSON (an MCP server's tool output, a peer's message) is checked against schemas that may be untrusted too. The check must be bounded and must never generate code. It must take no executable extension and no mutable user callback. T2's `validator` is the one engine (SD-154), so this check may add bounds but not a second engine. TypeBox's schema engine has two callback routes that a plain-JSON schema can reach. One is `~refine` refinements, which hold functions. The other is `format`, which looks up a function in TypeBox's process-wide, mutable `Format` registry.

## Decision

- `check(schema, value, bounds?)` returns `Result<JsonValue, CheckFailure>`. A `CheckFailure` is a `Refusal` or `{ kind: "invalid", issues }`.
- **Bounds.** It walks the schema, then the value, within `maxDepth` (default 64), `maxNodes` (100,000) and `maxStringLength` (1 MiB of UTF-16 units). Each is overridable up to a fixed ceiling. Over a bound it refuses `<schema|value>_too_deep`, `_too_large` or `_string_too_long`, with the path and never the content. A cycle meets the depth bound.
- **Plain JSON only.** A function, symbol key, class instance, array hole or non-finite number is refused as `_not_json`. Any `~`-prefixed key in the schema (TypeBox's refinement, codec and kind keys) is refused as `schema_extension_refused`. Bounds are numbers only, and an unknown key or a non-integer throws `ContractViolation`, since bounds come from the caller.
- **`format` is an annotation.** That is JSON Schema 2020-12's default vocabulary. The check copies the schema without `format` at keyword positions, never inside data such as `const` or a member named `format`. So no format function from any registry runs.
- **The engine.** It then calls T2's `normalizeSchema` (an invalid or other-dialect schema is refused as `schema_invalid`) and `validator`. No other module than `validator.ts` imports TypeBox's schema engine.

## Consequences

- `check` is total over untrusted input. Only a caller's bad bounds throw.
- `validator` itself still asserts `format` through TypeBox's registry, for trusted, admitted schemas (ADR-021). An owner who needs format assertion on untrusted data adds it as a pure, versioned check of its own, never a registry callback.
- REQ-PLAT-227's worker isolation and trusted registries are not this ticket's.

## Alternatives considered

- Refusing every schema that uses `format`: too strict for ordinary schemas (`date-time`).
- Snapshotting the format registry: it cannot prove that nothing was replaced.
- A second, hand-written validator: the second engine SD-154 rules out.

## Revisit trigger

TypeBox gains another callback route, or the engine changes how it treats `format`. Or an owner needs asserted formats on untrusted input.
