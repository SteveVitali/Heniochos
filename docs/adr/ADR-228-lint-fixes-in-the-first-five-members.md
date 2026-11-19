# ADR-228: Lint fixes in contracts, authority, sandbox, egress and model: the empty-interface rule narrowed, and the correctness fixes

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T65b
- **Requirement ids:** none stamped (a run-time insert). Related: REQ-DX-126, REQ-DX-127, REQ-PLAT-411
- **Spec:** T65b's contract and its amendment note of 2026-11-19; coordinator ruling 1, rule 4 (the correctness class is fixed, never disabled); LEDGER GATE DECISIONS of 2026-11-19T15:09:38Z ("Narrow the rule (Recommended)"); ADR-226 (the rule set); ADR-013 and ADR-014 (the error family)

## Context

T65a's census left 350 findings in these five members. Three of them needed a decision rather than a mechanical fix:
- `@typescript-eslint/no-empty-object-type` flagged 47 deliberate empty interfaces in `contracts`' schema sources, such as `interface TIssuanceKey extends ReturnType<typeof issuanceKeyOf> {}`. Each gives a reused TypeBox shape one name in the emitted declarations. The rule's fix, a type alias, carries no name, because an alias of `ReturnType<…>` resolves to an existing `TObject<…>`. With all 47 rewritten as aliases, `tsc -p tsconfig.build.json` failed with TS7056 (an inferred type too long to serialise).
- `only-throw-error` flagged 28 throws of `authority`'s exec parser's internal `Opaque` signal, which was a plain class. The first fix, `Opaque extends Error`, failed REQ-PLAT-411's release gate (`error-class-outside-family`): no error class may stand outside `HeniochosError`'s family.
- `prefer-promise-reject-errors` flagged `model`'s replay fetch, whose stalled body rejected with the abort signal's `reason`, which may be any value.

## Decision

1. **The empty-interface rule allows one `extends`.** `eslint.config.mjs` sets `"@typescript-eslint/no-empty-object-type": ["error", { allowInterfaces: "with-single-extends" }]`, with its reason in a comment. This is the operator's own answer, "Narrow the rule (Recommended)", recorded in GATE DECISIONS at 2026-11-19T15:09:38Z, under the rule that a loosening needs it ("You approve weakening"). The rule still reports `{}` types, an empty interface with no `extends`, and one with several. The two `= {}` type-parameter defaults in `sources/authority.ts` take `Record<never, never>`.
2. **The exec parser throws a `HeniochosError`.** `Opaque` stays a plain record of its cause, detail and position. The parser throws `OpaqueInput extends HeniochosError` (code `authority/exec_opaque`, a fixed message), which carries the record. `decomposeCommand` catches `instanceof OpaqueInput` and returns the same opaque decomposition, so nothing a caller sees changes.
3. **A stalled replayed body rejects with an `Error`.** It rejects with the abort reason when that is an `Error`, as before; a `DOMException` abort or timeout reason is one. A non-Error reason is wrapped as `new Error("the request was aborted", { cause: reason })`. This is the one error-path change.
4. **Non-null assertions in source are narrowed, never asserted.** Every site uses a check the code already implies. Where an unreachable branch needs a value, it takes the outcome the code already gives for that condition, so no invariant error was added.

## Consequences

- No public API, schema, registry, API report or version moved; `api:check`, `schemas:check`, `registry:check` and `semver` pass with no regeneration.
- Three internal declarations of `contracts` (`sources/authority.d.ts`, `coordination.d.ts`, `effects.d.ts`) print `& Record<never, never>` where `& {}` was absorbed. The types have the same structure.
- An abort of the replay fetch with a non-Error reason now rejects with a wrapping `Error`, whereas a real `fetch` rejects with the reason itself.
- `checkErrorBrands` counts no code for `OpaqueInput`'s throws, because its argument is a record, not a code literal.

## Alternatives considered

- **47 `eslint-disable-next-line` directives.** These would be many times the contract's "about 10" exceptions, and would repeat one reason 47 times.
- **A member that restates an inherited one, to make each interface non-empty.** It hides the finding and changes the declarations.
- **`Opaque extends Error`.** This failed REQ-PLAT-411's gate.
- **Asserting the abort reason as `Error`.** A type assertion would silence a correctness rule without fixing anything.

## Revisit trigger

- A later TypeScript whose declaration emit keeps an alias's name for a `ReturnType<…>` alias, so that the 47 interfaces could become aliases.
- A replay consumer that needs `fetch`'s exact rejection value for a non-Error abort reason.
