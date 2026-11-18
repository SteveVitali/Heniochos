# ADR-015: The factory convention: createX and openX with config and deps

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-131 (shared decision SD-148)
- **Spec:** §12.6 REQ-DX-131; §2.4 invariant 5; U1 C8 (U1:417–566), U1:1383

## Context

Every part is constructed the same way, so that a hand-rolled loop can pass plain data and its own objects. No part may find configuration or collaborators through the environment, files or a global registry. Every later part ticket writes a factory against this convention.

## Decision

- **The shape.** `createX(config, deps)`, or `openX(config, deps): Promise<X>` when opening needs I/O.
- **Config.** `validateConfig(part, schema, config)` checks that `config` is I-JSON (`checkIJson`). It then validates it against the part's published schema, using the one validator engine (ADR-021). Failing either check throws `RefusedError` `<part>/config_invalid`, with `path` `["config", …]` at the first issue. The reason names the rule, never the value.
- **Deps.** `deps` holds seams only. `requireSeams(part, deps, names)` throws `RefusedError` `<part>/seam_missing` (`path` `["deps", name]`) for the first named seam that is not an object or function, including when `deps` itself is absent.
- **Ambient seams.** `Clock { now(): number }` (epoch milliseconds), `IdSource { next(): string }` and `RandomSource { next(): number }` are injected through `deps.clock`, `deps.ids` and `deps.random`. `ambient(deps)` fills the real defaults (`Date.now`, `crypto.randomUUID`, `Math.random`), which are read only when called.
- **No ambient lookups.** `contracts` offers no helper that reads the environment, files or a registry. A test constructs the reference part with `process.env`, the `fs` reads, `Symbol.for` and the three defaults all stubbed to throw. It also checks that no global was added, and that the injected clock, ids and randomness reach the results.
- **Codes.** `seam_missing` and `config_invalid` follow the spec's `<noun>_<adjective>` style (`definition_invalid`, `schema_unconvertible`, `version_mismatch`). No registered spelling existed for either.

## Consequences

- Compositions (`sdk`, `reference-agent`, `server`) may offer `fromEnv()` helpers. Parts never do.
- `Clock` is the minimal instant source. If T3 or T5 types instants (R2's `Instant`), that ticket refines the type in `contracts`, at this one declaration site (REQ-DX-123).

## Alternatives considered

- Returning a `Result` from factories: U1 C8 and K7 REQ-KRN-201 make construction refusals thrown.
- Per-part seam types for clocks and ids: they would be declared many times over.

## Revisit trigger

T3 or T5 defines `Instant` or the identity types, or a part's seam needs a non-object form.
