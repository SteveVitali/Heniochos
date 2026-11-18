# ADR-020: Identifier grammars and validators

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T2
- **Requirement ids:** REQ-DX-132 (shared decision SD-153); REQ-ARCH-121 (event kinds, as revised)
- **Spec:** §12.6 REQ-DX-132 (LV-11 CI); §4.1 REQ-ARCH-121; U1 C9 (U1:417–566), U1:1384; the reserved event registries (hand-off §4.8: `event-registry.csv` and X1r1's `canonical-event-registry.csv`)

## Context

REQ-DX-132 fixes one grammar per identifier kind, lower camelCase field names, and the `_` prefix reserved for third-party extensions. The exact patterns have to be written once, in `contracts`, for every part and lint to share.

## Decision

- **One pattern per kind.** `identifierPatterns` holds one ECMAScript pattern string per kind. The same text serves a `RegExp` (unicode mode) and a JSON Schema `pattern`. Here kebab is `[a-z][a-z0-9]*(-[a-z0-9]+)*`, snake is `[a-z][a-z0-9]*(_[a-z0-9]+)*`, and major is `0` or a number without a leading zero.
  - `eventKind`: a prefix (a part id or a registered domain prefix, kebab or snake), then one or more snake_case segments.
  - `schemaId`: `heniochos/<kebab>(/<kebab>)*@<major>`.
  - `slotKey`: `<kebab>/<kebab>@<major>`.
  - `componentKind`: `<npm package name>#<JavaScript identifier>`.
  - `errorCode`: `<kebab>/<snake>`.
  - `deprecationCode`: `HENIOCHOS_DEP_` and four digits.
  - `fieldName`: `[a-z][a-zA-Z0-9]*`.
- **The `_` prefix.** `eventKind`, `slotKey`, `errorCode` and `fieldName` admit a leading `_` for extensions. `validateIdentifier(kind, value, origin)` returns a `Result`: `first-party` refuses `_` (`reserved_prefix`), `extension` requires it (`extension_prefix_missing`), and `any` accepts both. The schema-id, component-kind and deprecation-code kinds have no `_` form.
- **Event kinds: met differently.** REQ-DX-132 writes the event grammar as `<part>.<noun>.<verb>`. REQ-ARCH-121 (as revised by O3) calls three segments "the convention" (X1:747). The reserved registries hold names of other lengths, which a ticket must use exactly. `canonical-event-registry.csv` has 36 two-segment, 14 four-segment and 1 five-segment names among its 550 (for example `instruction.refused` and `improve.debt.owner.changed`); its prefixes include the snake_case `supply_chain`. So the grammar accepts two or more segments, and three stays the convention. A test asserts that every name in both registries (frozen artifacts) passes as first-party.
- **The LV-11 check.** `dx-132.identifiers` (`tooling/scan/identifiers.mjs`) lints the literal identifiers in every graph-row package's source with contracts' own validator: the first argument of `new HeniochosError(...)` and `new ContractViolation(...)`, every `$id`, and every `HENIOCHOS_DEP_…` literal, as first-party. At run time, `HeniochosError` and `emitDeprecation` refuse a malformed code too.

## Consequences

- Vocabulary values keep their owners' spellings (budget dimensions stay snake_case record keys). The field-name rule applies to field names, not to closed-vocabulary values.
- T5's registries (event kinds, the contract registry) and T6's deprecation registry validate their entries with these functions.

## Alternatives considered

- Exactly three event segments: that rejects 51 registered names.
- A second copy of the patterns in the tooling: two sources would drift, so the check imports the built `contracts`.

## Revisit trigger

A registry adds a name this grammar rejects, X1 lints vocabularies with a different rule, or L4 settles the public scope (which changes the `schemaId` host).
