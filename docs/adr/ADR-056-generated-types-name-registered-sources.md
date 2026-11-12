# ADR-056: Generated types name the registered sources they contain

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T10a
- **Requirement ids:** none indexed (a run-time insert); related REQ-DX-122 and REQ-DX-113 (SD-024, SD-155)
- **Spec:** §12.6 REQ-DX-122, REQ-DX-123, REQ-DX-113; amends ADR-023 (its lines 18 and 27; its revisit trigger at line 39 fired); ADR-040, ADR-041, ADR-052

## Context

ADR-023 prints each generated type fully expanded, from `DeepReadonly<Static<source>>`. A type that embeds a registered type therefore repeats that type's whole structure at every use. The coordinator measured this at c1ca172, after T10:
- the generated `UsageRecord` is 9,622 lines, about 84 inlined copies of `RecordRef` (108 lines each);
- `CostRecord` is 9,069 lines: 77 copies of `RecordRef` (16 of them inside its 4 copies of `Quantity`) and 4 of `Quantity` (459 lines each);
- `src/generated/types.ts` grew about 21,000 lines in T10, to 29,253, and `api/model.api.json` reached 1.1 MB.

That is ADR-023's revisit trigger (line 39): the generated declarations grew too large for the API reports. Every later type that embeds a reference or a usage record would multiply it.

## Decision

- **Amending ADR-023 line 18.** Each public type is still printed by the TypeScript checker from `DeepReadonly<Static<source>>`, so it stays derived from its TypeBox source (REQ-DX-122). The derivation then prints each registered source it contains as that source's name.
- **The candidates.** A candidate is a `schemaSources` type that meets two conditions:
  - its fully expanded print contains an object type literal with at least one named member (an index signature alone does not count);
  - no other registered type has the same print. Two sources with equal prints are not candidates, and both stay inline.

  Types that print as `string`, a template literal or a literal union are never candidates.
- **The naming.** In each alias, every outermost non-root subtree whose expanded print equals a candidate's is printed as that candidate's name.
  - The comparison is always against expanded prints, so an outer type such as `RecordRef` is matched before the types it contains.
  - An alias's own root is never replaced.
  - A candidate union flattened into a larger union (or an intersection into a larger intersection) has no subtree that prints as it, so it stays inline.
- **The method** (`derive` in `tooling/schema/pipeline.mjs`; `deriveTypes` returns its text). It uses one program and one checker.
  1. `typeToTypeNode` gives each alias's fully expanded node, ADR-023's form.
  2. The roots' prints give the candidates, keyed by print.
  3. A top-down pass (`ts.visitEachChild`) visits each alias's non-root type nodes. At each node it looks up the node's print among the candidates' prints. On a match the node becomes a type reference to the candidate's name, an unqualified identifier, and is not descended into. Otherwise the pass visits its children.
  - The checker stays the printer, and nothing walks the schema (ADR-023:34).
  - The match is by printed text, so it depends on neither the registry order nor the checker's type ids.
- **Parentheses are read through.** The printer wraps a union or intersection in parentheses inside an array or a type operator. They are precedence syntax, not a subtree, so `readonly (A | B)[]` names as `readonly Shape[]`. Re-expansion restores them, because the node factory's parenthesizer adds them back. No `contracts` type has such an occurrence today; the fixture's `Holder.shapes` has one.
- **The `exactOptionalPropertyTypes` assumption** (`tsconfig.base.json:12`). With the option on, an optional property's type prints as that type alone, with no `| undefined`. So an optional candidate stays one subtree and is named: `refusal?: Refusal` in `HeniochosErrorJson`, and the fixture's `maybe?: Shape`.
  - With the option off, an optional union candidate would flatten with `undefined` and stay inline. An optional object candidate would still be named, as one member of `X | undefined`.
  - Either way the types are unchanged. Only how much the file shrinks depends on the option.
- **The identity proof.**
  - *Re-expansion* (T10a AC1(b)). Replace each name in the generated module with its alias's re-expanded type, and print through the same printer. The result is byte for byte the fully expanded derivation. The printer lays out re-substituted parsed nodes exactly as it lays out the synthesized ones, so no token-for-token fallback is needed.
    - The fully expanded derivation also equals T10's committed `types.ts` at c1ca172 byte for byte.
    - No non-root node other than a name re-expands to a candidate's print.
    - Every name is a candidate, unqualified, and never a root.
  - *Type identity* (AC2). A probe built the way `deriveTypes` builds its own asserts `expectTypeOf<Generated.X>().toEqualTypeOf<DeepReadonly<Static<source>>>()` for every registered type, using `DEEP_READONLY`, which is now exported. Any diagnostic fails it.
    - `toEqualTypeOf` is the checker's identity relation, so a dropped `readonly` fails it, which mutual assignability would admit. A temp-copy mutant that drops `StoreScope.storeEpoch` or its `readonly` fails.
    - The drift gate is unchanged.
- **Amending ADR-023 line 27.** `src/generated/types.ts` now grows with the number of types, not with how deeply they nest. Equality stays structural, and a reader follows names. At this commit:
  - `types.ts` is 2,247 lines (29,253 before);
  - `UsageRecord` is 497 (9,622) and `CostRecord` 364 (9,069);
  - 408 names stand in 76 of the 119 aliases.
- **How a change shows in the reports.** A change to a named type now appears on that type's own export, in the entry point that exports it. In every other report whose exports reach it, it appears as an `internal` entry: `report.mjs` lists the unexported declarations an export reaches.
  - `semver.mjs` sizes a changed export signature (:112) and a changed `internal` entry (:117) as major alike. So a change is classified at the same size as before, when it appeared inline in every export that held it.
  - At this commit the subpath reports gained `internal` entries: run 17 → 30, model 0 → 17, compute 8 → 21. The root's 16 are unchanged.
- **The version.** Every reprinted export and every new `internal` entry is `signature-changed` (129 major changes against T10's reports), so `contracts` goes from 0.1.0 to 0.2.0, the minor position in 0.x (ADR-040:30). ADR-052:39 covers this with no new ruling. `CONTRACTS_MAJOR` is `"0.2"`, the reference part's literal is `"0.2"`, and `testkit` peers at `^0.2.0`. The classifier is unchanged.

## Consequences

- The reports shrink with the file:
  - `api/model.api.json` 1,095,122 → 59,390 bytes;
  - `run.api.json` 414,358 → 39,023;
  - `index.api.json` 211,971 → 57,449;
  - `compute.api.json` 79,745 → 16,719.
  
  The schemas are byte-identical.
- Inline unions can print their members in another order when the registry order changes, as they could before this ADR. Examples are the unregistered value states of `UsageRecord` and `CostRecord`. The names and their paths do not change with the order.
- Registering a type whose shape already appears inline elsewhere turns those occurrences into names, and that reprints the exports that hold them. Those are `signature-changed`, so the bump is major-sized in 0.x. Registering a second type with the same print as an existing candidate makes both inline, with the same effect.
- Local `$defs` that are not registered sources stay inline: usage's `Tokens`, cost's `Cash`, and the attempt and aggregate attributions. So do index-signature-only sources such as `AccountVector`. Naming them would add exports and admission records, which no ticket owns.
- Names refer only within one package's module. No package imports another's generated types.

## Alternatives considered

- **Let the checker alias** (an enclosing declaration and alias symbols). Nested occurrences are anonymous instantiations of `DeepReadonly` over `Static`, so they carry no alias symbol. Matching by type object would also miss equal shapes that separate builder calls produce.
- **A schema-walking emitter.** ADR-023:34 rejected it: it is a second interpretation of the schema, and it loses brands and template literals.
- **Innermost-first naming.** It names the inner types first, so the outer type no longer prints as itself, and `RecordRef` would stay inline with named parts. The rule matches the outer type first.
- **A structural-identity exemption in the classifier**, so that a reprint is not a break. It is out of scope, and no ticket owns it.
- **Keeping redundant parentheses** (`readonly (Shape)[]`). They are syntax around a single name.

## Revisit trigger

- A TypeScript upgrade lays out re-substituted nodes differently, and AC1(b)'s byte comparison fails. The fallback is to compare token for token.
- A shape needs a recursive derived type (`Cyclic`) that names itself.
- A second package adds a registry, and its types would name another package's types.
- Two registered sources come to share a print, and a type needs one of them named.
