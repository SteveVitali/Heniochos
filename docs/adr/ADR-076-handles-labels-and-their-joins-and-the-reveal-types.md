# ADR-076: Handles, labels and their joins, and the reveal types

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** REQ-ARCH-215, REQ-ARCH-216 (SD-038)
- **Spec:** §4.1 (X1:889, X1:890); §9.1; X1 §8, §8.1 and §13 (`FlowLabel`); S5 §4.1–§4.2

## Context

Context, tools and authority all handle labelled content. The label type and its joins were moved into `contracts` to break an ordering loop between the Harness and Authority planes (gap MAP-AUTH R8). X1 types handles, labels, rewinds, reveals, revocations, memory acceptance and selected imports. Their C0 slices are typing only; behaviour arrives with T52, T53, T66 and T70, and later with C1.

## Decision

- **Handles** (`./harness`). `HandleBinding` carries a `HandleId` (kind and ordinal), its `lineage`, its origin run, the exact `ContextItemRef` that introduced it, and either an epoch or a head, but not both. Content and `labelRef` are content references. `HandleResolution` is X1's `available` or `unavailable` union. `ContextEditReceipt` gains `createdHandles` under its existing id (D-T12-2).
- **Labels** (`./authority`). `FlowLabel` (`heniochos/flow-label@1`) is X1's label in a form a join can be computed over:
  - `integrity`;
  - `readers`, a list of reader policies whose intersection may read, or `unknown`, which permits none;
  - `coverage`;
  - `sources`, the origin edges, each an encrypted provenance with its generation. A bound label has one edge.

  A label is stored only encrypted. `LabeledRef` names it by content reference, and no other record embeds the label's shape.
- **Joins** are pure. `joinIntegrity` takes the less trusted level (`FLOW_INTEGRITY`: endorsed, untrusted, unknown). `joinFlowLabels` takes the least trusted integrity, the union of reader constraints, `opaque` if any input is, and every edge, sorted canonically so input order is irrelevant. There is no empty join.
- **`untrustedSinceTrustedInput`** is a fold over `ExposureFact`s. An authenticated principal input resets it, to whether that input quotes untrusted data, and an untrusted or unknown input sets it. It never clears a label.
- **The rewind receipt's typing** (C0; the edit itself is C1). `ContextRewindReceipt` enumerates the suffix's settled effects with their outcomes (`still-applied-not-reverted`) beside the held unresolved ones. It states the suffix's effect count, and it removes only `principal-input` items. `checkRewindReceipt` refuses an enumeration that names a different number of distinct effects, or one that names an effect twice.
- **REQ-ARCH-216's typing** (`./harness`):
  - `InstructionReveal` names the plan that bound the bytes and has no member for new content.
  - `BehaviorChange` requires `recompile` (from-plan, to-plan and the new admitted binding).
  - `Revocation` only withdraws, and `narrowBy` returns a subset of the active set.
  - `MemoryAcceptance` is one record holding content, copy lineage, receipt and the channel's expected-base CAS, or `unreachable`.
  - `SelectedImport` is `inert: true` and lists every source field with its disposition (`complete: true`). A secret need is a name only, and every string in the record is pattern-bound.

## Consequences

- T70 implements binding and recording over these joins, and T66 labels segments with the integrity enum. A derived label's new provenance record is `authority`'s I/O, so it stays outside the pure join.
- S5's finite limits (4,096 dependency nodes, depth 64) are enforcement, so they are T70's, not the type's.

## Alternatives considered

- **X1's single `readers` reference and single provenance.** A pure join cannot intersect two policy references or merge two provenances without I/O.
- **Rewind completeness as a schema flag only.** Anyone can write a flag, so a stated count is checked against the enumeration instead.

## Revisit trigger

T70 needs a label member these lack, C1 lands the rewind and omit edits, or C2's closed-flow admission needs labels beyond C0's recorded form.
