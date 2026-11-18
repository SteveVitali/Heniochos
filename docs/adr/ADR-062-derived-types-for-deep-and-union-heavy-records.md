# ADR-062: Derived types for deep and union-heavy records

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T11
- **Requirement ids:** none indexed; related REQ-DX-122 (SD-024)
- **Spec:** §12.6 REQ-DX-122; amends ADR-056 (its method's first two steps; its consequence on union order)

## Context

The adopted approval body nests records more than ten levels deep, and its unions hold many object members. Two limits of the TypeScript checker showed under ADR-056's derivation:
- **Depth.** The printer replaces an anonymous type nested more than ten levels under one symbol with `/*elided*/ any`. Every level of `DeepReadonly` is the same mapped-type symbol, so 479 `any`s appeared in `types.ts`, and names were missed where prints differed.
- **Union order.** The checker orders union members by type-creation order. The registry order, and which alias was printed first, change that order between occurrences of the same union. So a nested union could print differently from its candidate, and the names then depended on the registry order (T10a's AC4 failed over T11's tree).

## Decision

- **Depth.** `DEEP_READONLY` recurses through eight identical aliases in turn (`DeepReadonly0` … `DeepReadonly7`), with `DeepReadonly<T>` as `DeepReadonly0<T>`. Each symbol's depth grows one in eight levels, so nothing T11 adds is elided. The type is unchanged.
- **Union order.** `derive` prints every union with its members in one canonical order: sorted by their printed text, innermost first, before the candidates are taken. Candidate prints, matching and the emitted text all use that order.

## Consequences

- `types.ts` holds no `any` and no elided placeholder, and a T11 test keeps it so. Union members print in sorted order.
- T10a's fixture golden changes one line, `Ref | null` to `null | Ref`. Its re-expansion, identity and order tests pass unchanged.
- ADR-056's consequence that inline unions can reorder with the registry order no longer holds.
- Every alias that printed without elision before prints byte-identically, apart from its union order (176 of 176 checked).
- The checker's one-million-character print limit still applies to each fully expanded alias. The largest, `CommittedUseReceipt`, is about 1.06 M characters of indented text, with no truncation.

## Alternatives considered

- **A schema-walking emitter.** ADR-023 rejected it: the checker stays the printer.
- **Naming by checker type identity.** TypeBox threads its `This` context, so equal shapes are distinct instantiations.
- **Flattening the approval records.** It would lose the adopted body's embedded joins.

## Revisit trigger

An alias's expanded print nears the one-million-character limit, or a record nests deeper than about eighty levels. Another trigger is a TypeScript release that changes the printer's elision or union ordering.
