# ADR-103: The kind registry runtime, `KindSpec.owner` enforcement at append and the C0 taxonomy

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T21
- **Requirement ids:** REQ-RUN-106, REQ-RUN-211, REQ-RUN-213, REQ-RUN-215, REQ-RUN-223, REQ-RUN-115 (SD-055)
- **Spec:** §5.1; R2 §3.1 (the boundary rule), §3.3 (`KindSpec`), §3.4 (the namespace for hand-rolled loops); R1 §5.2; ADR-036, ADR-037; OQ-07 #1

## Context

The ledger decides what may be appended. T5's generated kind table registers 555 kinds, but states each kind's versions, retention, content slots, body cap, tier and intent as `unknown` until its owner states them (ADR-037, D-T5-4). The contract asks for three things: a kind missing a field is refused at load, `KindSpec.owner` is enforced at append, and the C0 taxonomy admits only REQ-RUN-213's families. R1 §5 separates the owning part from the producer, and R2 §3.4 lets a hand-rolled loop append standard kinds under its own `_`-prefixed producer. X1's semantic owners are not always part ids (`authority/presence`, `accounting/guard`).

## Decision

- **Loading.** `loadKindRegistry({ table, extensions, tier })` loads each entry exactly as it is in the table. A loaded kind's `spec` is the table's own object. An entry loads only when its owner, durability, versions, retention, content slots, body cap, tier and intent are all stated and well formed. Otherwise it stays registered and is refused at load with a typed `Refusal`, which an append of it carries as `kind_unloaded`. The codes are `field_unstated`, `kind_spec_invalid`, `retention_invalid`, `owner_unresolved`, `audit_retention_required`, `tier_above_registry`, `outside_c0_taxonomy`, `extension_kind_malformed`, `owner_mismatch` and `kind_duplicate`. Loading never throws on an entry.
- **Durable records** (REQ-RUN-106). Authority decisions (`authority.decision.*`), approvals (`authority.approval.*`, `approval.*`) and effect outcomes (`effects.effect.settled`, `.resolved`) load only as `durable` with `audit` retention. Retention durations are deployment policy (R2 §7; L6), so no other class is known to keep a record at least as long; "at least `audit`" reads as `audit` until L6 orders the classes. A durable kind never takes retention `none`.
- **Owner resolution.** A kind's owner resolves to a part: the owner itself when it is a package-graph part id, or the part before `/`. An owner naming no part (`accounting/guard`) is refused `owner_unresolved` until its producing ticket states a part owner through the generator input (ADR-105). `partIds` is exported from `contracts` for this.
- **Owner enforcement at append** (SD-055). A first-party kind is appended under its owner's producer. A producer whose part is another first-party part is refused `owner_mismatch`. A hand-rolled loop's producer, `_<owner>`, may append standard kinds (REQ-RUN-215; R2 §3.4) and its own `_<owner>.*` kinds, and no other loop's. So a kernel that appends model-call facts appends them through a producer of `model`, as T41's injected builder does for the reconstructed `model.call.failed` (SD-079).
- **Extension kinds** (REQ-RUN-215). An adopter registers its `_<owner>.<noun>.<verb>` kinds through `extensions`, with every field stated. The owner is an npm scope without `@` (one segment) or a reverse-DNS name (two or more), so a kind has at least three segments. The owner must be the spelling's `_<owner>`. A malformed `_` kind is refused at load and at append. At append the ledger keeps their bodies opaque (ADR-104).
- **The C0 taxonomy** (REQ-RUN-213). `taxonomyOf(kind)` maps R1 §5.2's families onto the registered kinds by owning part and noun.
  - **Admitted at C0:** families 1–7, 9, 11, 14's score kinds, 15's redaction and erasure, 16 (the delta kinds), `kernel.*` and `compose.plan.bound`.
  - **Starting at C1:** families 8, 10, 12 and 13, the other `compose.*` kinds, the other measurement kinds (`experiments.*`, `evals.*` other than score) and the other maintenance kinds (`ledger.retention`, `.projection`, `.position`).
  - **Out of C0:** `supply_chain.*`, whose decisions are committed audit files (OQ-07 #1).

  A kind stating tier C0 in a C1 family is refused `outside_c0_taxonomy`, and a kind above the registry's tier `tier_above_registry`.

## Consequences

- With today's input, three kinds load: `ledger.run.created`, `model.call.requested` and `model.call.completed`. Every other kind is refused at load, and an append of it is refused `unknown_kind`/`kind_unloaded`, until its owner states it. That is D-T5-4's done-when.
- **Deviations from R1 §5 and R2's taxonomy** (REQ-RUN-115; the full mapping is in the PR):
  - Kinds of parts that postdate R1's sixteen families (`tools.*`, `trust.*`, `flow.*`, `identity.*`, `instruction.*`, `skill.*` and others) belong to no family. They take the tier their owner states.
  - D.3's `ledger.store.*`, `ledger.maintenance.*` and `ledger.migration.*` are X3's store-profile records, not family 15. T25 loads them at C0.
- A first-party part cannot append another part's facts under its own producer. That moves the commit-group question for the kernel's mixed groups to T23 and T51: each draft is validated against its own producer (`validateDraft`), not one producer per group.

## Alternatives considered

- **Refusing the whole table when any entry is unstated.** Every kind would be unloadable until all 555 are stated.
- **Owner enforcement as producer part equal to owner, with no exception.** It would refuse REQ-RUN-215's hand-rolled loop appending a standard kind. R2 §3.4 sets `producer.part` to the loop's own owner.
- **Classifying every prefix into R1's families.** It would invent family memberships the notes never assigned, and could refuse a later part's C0 kinds.

## Revisit trigger

- L6 orders the retention classes by duration.
- A producing ticket needs another part to append its kinds.
- R2 or X1 revises the taxonomy, or a C1 ticket moves a family's tier.
