# ADR-026: The identity, reference and entity types (C0 slice)

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T3
- **Requirement ids:** REQ-ARCH-108, REQ-ARCH-200, REQ-ARCH-201, REQ-ARCH-204, REQ-ARCH-218 (SD-026)
- **Spec:** §4.1; D.1 (glossary and the repeated-name rulings); X1 §2 (X1:24–122), X1:557, X1:874–892; A3:754

## Context

Every later part records against one identity model: X1 §2's ids, positions, scopes, references and entities, and XR-19's namespaced homonyms. Each requirement here is at its C0 slice, and §4.1 admits value spellings only from registry entries, so the content must come from the owning notes and no new vocabulary.

## Decision

- **Scalars.** An id is `Id<K>`: a string of 1 to 128 characters with no whitespace or `/`, branded by kind and never authority. `EventSeq` and `Ordinal` are integers from 1 to 2^53 − 1 (brands `positiveEventSeq`, `positiveRunOrdinal`). A counter or epoch is an integer from 0. `Digest` is `sha256:<64 hex>`, `ContentDigest` is `hmac-sha256:<64 hex>`, and `Instant` is canonical UTC RFC 3339.
- **Scope and references, as X1 §2 gives them.** `StoreScope` (`heniochos/identity/store-scope@1`). `RunRef`, `ControlRef` (X1's ten domains), `RecoveryRef`, `EventRef`, `StreamRef` (discriminant `run`, `control` or `recovery`), `RecordRef`, `Head` (`empty` at 0 only, `committed` from 1), `OriginEvent`, `ContentRef` (the content commitment: scope, erasure scope and epoch name the key) and `RequestCommitment` (scope and epoch). Also `SchemaRef` and `ImmutableRef`. Every reference is qualified by a `StoreScope`, so a bare id fails validation.
- **REQ-ARCH-200.** `OriginBytes` keeps the origin record's canonical text, deeply read-only, with the destination binding it gains. The backend type is `StorageConnection`: an interface bound once to one `StoreScope`, whose operations are the store packages'. The public binding is `StoreScope`. No `StoreBinding` name is exported.
- **REQ-ARCH-201.** A subject run stream is `OpenSubject` (with a head) or `TerminalSubject` (its terminal event only, closed to new members). `AppendTarget` is an open subject, a control stream or a recovery stream, never a terminal subject. `WriterFence` (a fence from 1, branded) and `ReadOnlyIndex` are distinct, so an index cannot pass as writer authority.
- **REQ-ARCH-108 and -204.** These are `Conversation`, `RunIdentity` (qualified ref, scoped conversation, root, optional parent, run class), `Turn` and `Step` (run-wide step ordinal plus its turn). `Trial` has one `subject` run and `scoring` runs, each with the `causedBy` event. `RunClass` is `subject` or `scoring` with a native or hosted participant, or `controller` with a required `controllerKind` and the participant `{ kind: "controller" }` only. `AuthSession` and `Connection` are distinct from `Conversation` and `Turn` by their required members.
- **REQ-ARCH-218.** These are the D.1 rulings' namespaces, each pair two schemas:
  - `heniochos/code/code-cell@1` and `heniochos/experiments/experiment-cell@1`;
  - `heniochos/documents/json-value@1` and `heniochos/accounting/quantity@1`;
  - `heniochos/coordination/mutation-outcome@1` and `heniochos/testkit/evidence-outcome@1`;
  - `heniochos/coordination/belief-claim@1` and `heniochos/improvement/promotion-claim@1`.

  Their content follows the owning notes:
  - the closed sums MutationOutcome (X1:586), EvidenceOutcome (L7:96) and PromotionClaim (I1:262);
  - Quantity (X1:347), with a decimal-string value;
  - identity records for CodeCell (run and hosting effect), ExperimentCell (scope, cell, factor levels) and BeliefClaim (id, topic, keyed statement digest).

  `arch-218.namespaced-pairs` (LV-11) fails on a shared id, a missing member, a shared namespace or identical bodies.

## Consequences

- The owning tickets extend these shapes at their slices, under the same id or a new major. The extenders are T9 (run header and seams), T10 and T34 (accounting), the coordination, testkit, experiments and improvement tickets, and the code-mode ticket. A code-mode runtime handle, K3's `Cell` interface, takes a name of its own.
- Outcome vocabularies (`outcome@1`), the envelope and the registry stay T5's. The run header is T9's.

## Alternatives considered

- A `kind` discriminant on every entity: it would invent value spellings. Required members already keep the four types apart.
- Leaving the pairs as names only: AC8 needs schemas.

## Revisit trigger

An owning ticket's slice needs a field these shapes lack, or X1's registry gives a spelling these shapes contradict.
