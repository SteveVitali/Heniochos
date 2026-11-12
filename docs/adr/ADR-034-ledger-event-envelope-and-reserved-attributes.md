# ADR-034: The ledger-event envelope and its reserved attributes

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T5
- **Requirement ids:** REQ-ARCH-107 (SD-027)
- **Spec:** §4.1 (ids and the ledger-event envelope; data, events and vocabulary); §2.5 (typed refusal: unknown is typed, never zero); A3:753, A3 F8 and §7.3 (absence markers); R2 §3.3 (`attrs`) and §3.5; X1:76 (`RecordEnvelope`)

## Context

Every recorded fact is a ledger event, and REQ-ARCH-107 reserves three cross-cutting attributes on its envelope, with absence recorded as `unknown`, never zero. The notes give the attributes' names and the absence rule but no body shapes. X1's `RecordEnvelope` is the converged envelope; its `evidence` member is mediation evidence, which T11 owns (REQ-ARCH-203), with `Mediation` T10's (REQ-DX-157). T21 validates the envelope at append (SD-056).

## Decision

- **Schema.** `heniochos/event-envelope@1` (`EventEnvelope`) carries X1's members `schema`, `kind` (event-kind grammar), `stream`, `seq`, `previous`, `hash`, `commit`, `at`, `producer`, `causes` and `payload`, plus R2's `attrs`. It omits `evidence` until its owners land it.
- **Reserved attributes.** `heniochos/reserved-attributes@1`. `attrs` requires `resource`, `provenance` and `profile`, in that order. Each is `unknown`, `not-applicable` (an explicit statement, A3 §7.3) or a known body:
  - `resource`: `{ quantities }`, at least one dimension, each a T3 `accounting.Quantity` (known, missing or unknown);
  - `provenance`: `{ sources }`, at least one `RecordRef`;
  - `profile`: `{ ref }`, an `ImmutableRef`.
- **Never zero.** No attribute admits a bare number, an empty string, `null` or an empty body. A measured zero is a known quantity with its basis and evidence, never an absence.
- **The fill rule.** `reserveAttributes(given)` gives the stored form: an omitted attribute becomes `unknown`, never `not-applicable` or zero. `RESERVED_ATTRIBUTES` names the three.
- **Placement.** The schema is at the `contracts` root, beside the ids, as §4.1's first bullet lists them.

## Consequences

- T21 validates envelopes against this schema at append and adds its envelope fields (run-local ordinals, correlation attributes, the producer reference's detail) under the same id while the package is unreleased (ADR-026's rule). T10 or T11 adds `evidence`.
- T10 owns the resource dimensions' vocabulary and arithmetic; the attribute keeps any dimension id until T10 closes the set.
- The schema's `kind` checks only the grammar. Exact-entry admission is `admitKind` (ADR-036), applied at append by T21.

## Alternatives considered

- Optional attributes with absence meaning unknown (R2's draft form). Rejected: a reader could not tell an absent attribute from a writer that forgot it, and REQ-ARCH-107 says absence is *recorded*.
- Numeric resource fields defaulting to 0. Rejected: this is the exact failure REQ-ARCH-107 bans.
- Declaring `Mediation` here. Rejected: T10 owns it, and a second declaration would fail T6's census.

## Revisit trigger

T10, T11 or T21 needs an envelope member or an attribute body this shape lacks, or a reserved attribute gains a fourth sibling.
