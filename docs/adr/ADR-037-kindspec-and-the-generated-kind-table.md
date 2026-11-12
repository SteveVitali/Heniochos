# ADR-037: The KindSpec shape and the generated kind table

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T5
- **Requirement ids:** REQ-ARCH-121 (SD-177)
- **Spec:** §4.1; R2 §3.3 (`KindSpec`, `RetentionClass`); X1 §11 (`EventSpec`), X1:747; the T21 contract (which loads the table)

## Context

T21's kind registry loads one generated table. Per kind, it needs the owner, schema versions, durability, retention class, content slots, body cap, tier and intent key. The adopted rows state only some of these: the name, category, semantic owner, permitted streams and status.

## Decision

- **`heniochos/kind-spec@1`** (`KindSpec`) has these fields:
  - `kind` and `prefix`;
  - `owner`, X1's semantic owner verbatim;
  - `category`, verbatim: `durable-event`, `ephemeral-delta`, `durability-discriminated` or `historical-projection`;
  - `durability`: `durable`, `ephemeral` or `unknown`. A discriminated or projection-only kind is `unknown`;
  - `streams`: run, control and recovery, in that order, or `unknown` for D.3's rows, which state none. An ephemeral row (`none: P-live only`) or a projection-only row has none, and an admitted controller-run row has `run`;
  - `status`;
  - `versions`, `retention`, `contentSlots`, `maxBodyBytes`, `tier` and `intent`;
  - `sources`.
- **Unknown, never guessed.** Every field the adopted rows do not state is `unknown`, never a guessed or zero value. That covers today's `versions`, `retention`, `contentSlots`, `maxBodyBytes`, `tier` and `intent`.
- **The table.** `kindTable`, 555 entries sorted by kind: 550 census kinds and D.3's five.

## Consequences

- T21 refuses to load a kind whose required field is still `unknown`, as its AC1 asks. Each producing ticket states its kinds' versions, retention, slots, cap, tier and intent when it registers the payload schema. Until then the kind is registered but not loadable.
- Supplying those values needs a second, build-side input to the generator. Its first user designs it under a new ADR, and the adopted CSVs stay untouched.

## Alternatives considered

- Defaults (`audit` retention, tier `C0`, a fixed body cap). Rejected: each would be a fabricated value presented as registry data.
- Omitting the fields until known. Rejected: T21 could not tell "not stated" from "forgotten".

## Revisit trigger

The first ticket that states a kind's versions, retention, slots, cap, tier or intent, or a change to R2's or X1's kind specification.
