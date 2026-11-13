# ADR-105: The kind table's build-side input, with body caps derived from bounded schemas

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T21
- **Requirement ids:** REQ-RUN-211, REQ-ARCH-121 (SD-177, SD-029); D-T5-4; serves D-T9-5 and D-T11-5
- **Spec:** §5.1; R2 §3.3 (`KindSpec`), REQ-RUN-210 (a per-kind body cap); §2.9 (exact maxima wait for generated schemas); ADR-037, ADR-050, ADR-057

## Context

ADR-037 left six `KindSpec` fields `unknown`, because no adopted row states them. It assigned their statement to each producing ticket, "through a build-side generator input that the first such ticket designs under a new ADR". The adopted CSVs stay untouched. Two further rows depend on how the body cap is supplied. D-T9-5's closure maxima must be "derived from a generated source … never typed in by hand". D-T11-5's ten approval kinds need a `maxBodyBytes` "derived from bounded body schemas through T21's input". Regeneration must stay byte-identical under `arch-121.registry-drift`.

## Decision

- **The input.** `tooling/registry/kind-fields.json` holds one entry per line, sorted by kind. Each names a registered kind and states:
  - `versions`, increasing positive integers;
  - `body`, the payload schema's name `heniochos/<name>`, whose version `v` is `heniochos/<name>@<v>`;
  - `retention`, `contentSlots`, `tier` and `intent`;
  - `basis`, the notes and requirements the values come from;
  - optionally `owner`, a part id, when X1's semantic owner names no part (ADR-103).

  An unknown member, `maxBodyBytes` included, refuses the input.
- **The derivation.** For each listed version, `tooling/registry/generate.mjs` finds the committed schema `packages/*/schemas/<name>.<v>.json`, whose `` must match. It computes the schema's serialized-size bound with `tooling/registry/bound.mjs`. `maxBodyBytes` is the largest bound across the versions.
- **The bound.** It is the most UTF-8 bytes of any instance's canonical JSON, from what the schema states.
  - **Strings** are bounded by `const`, `enum`, `maxLength` (six bytes a code point, the worst JSON escape), or an anchored pattern of literals, classes, groups and bounded quantifiers (one byte an ASCII character).
  - **Numbers** are bounded by their integer bounds, or by 25 bytes, the longest finite double.
  - **Objects** are bounded by their closed `properties`, each counted present, or by `maxProperties` over bounded `patternProperties`.
  - **The rest.** Arrays are bounded by `maxItems`, `anyOf` and `oneOf` by their largest member, `allOf` by its smallest bounded member, and a local `` by its target.
  - **Unbounded.** Anything else is unbounded: an open object, an unbounded string or array, or recursion.
- **Recording.** Each stated field replaces `unknown`. The entry's `sources` gains the input line and each body schema file (`<path>:1`), so the derivation names its inputs.
- **Failing loudly.** A malformed entry stops generation and names its location. The codes are `field-unknown`, `kind-unregistered`, `kind-duplicate`, `versions-invalid`, `body-invalid`, `body-schema-missing`, `body-unbounded <id> <location>`, `retention-invalid`, `content-slots-invalid`, `tier-invalid`, `intent-invalid`, `basis-missing` and `owner-not-a-part`.
- **What T21 states.** It states `ledger.run.created` (audit, no slot in its C0 body), `model.call.requested` (eval, slot `request`) and `model.call.completed` (eval, slot `response`), each at C0, version 1, not an intent kind. It states no approval kind and no closure transition.

## Consequences

- **How a producing ticket states its kinds:**
  1. Register the payload body as a `contracts` source with every string, array and map bounded, and run `pnpm schemas`.
  2. Add one line to `kind-fields.json` with the fields and their basis, and run `pnpm registry`.
  3. The kind then loads in the ledger (ADR-103).

  A later version adds the next major and appends it to `versions`. The cap becomes the largest bound across all versions, so every stored version stays decodable.
- **D-T9-5.** A closure transition's maximum can now be computed from a generated, bounded body with `maxEncodedBytes`, never typed in. Each C0 closure kind's body still waits for its producer, so the row stays open.
- **D-T11-5.** The approval bodies bound none of their arrays. Their producer adds `maxItems` and states the ten kinds here.
- **Conservative caps.** Today's bounds are conservative, because a `maxLength` counts six bytes a code point. `model.call.requested` derives 8,774 bytes, under REQ-RUN-210's 16 KiB default.
- **Regeneration.** The drift gate covers the input and the body schemas, so an edited body without `pnpm registry` is drift.

## Alternatives considered

- **A stated `maxBodyBytes` per kind.** That is a cap typed in by hand, which D-T9-5 and D-T11-5 forbid.
- **Extra CSV columns.** The adopted CSVs stay untouched (ADR-037).
- **A derivation record in the generated table.** It would need a new `KindSpec` member. `sources` already names the input line and the schema files.
- **Tighter string bounds from Unicode analysis.** Not needed for a cap. The bound is an upper bound, and tightening it waits on a measured need.

## Revisit trigger

- A producing ticket needs a bounded construct `bound.mjs` does not read (`if`/`then`, `prefixItems`, a remote ``).
- A cap derived this way exceeds a store's limits.
- REQ-ARCH-906's exact maxima arrive in round 2.
