# ADR-194: Context event payloads and epoch numbering (SD-131)

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T52
- **Requirement ids:** REQ-KRN-556, REQ-POS-708, REQ-KRN-553, REQ-KRN-514, REQ-KRN-554
- **Spec:** §9.1 (section text and rows); §2.5 (durable before visible; typed refusal); K2 §3.6, §4.9, §6.6 and §7 (K2:1166–1196); X1r1 canonical-event-registry.csv:237–247; ADR-105, ADR-111, ADR-056

## Context

R1 family 9 has three kinds, all registered to owner `context` with every kind-table field `unknown` (registry.ts:58–60). A real store refuses an unstated kind, and a kind's `maxBodyBytes` is derived from its committed, bounded body schema (ADR-105). K2 §7 makes all three durable with `replay` retention: the edits and the compaction overlay decide the transcript, so replay and resume need them (DK2-1 moves compaction from K1's drafted `eval`). The C0 edit subset already exists in `contracts` as `heniochos/context-edit@1` (T13), but its `refresh_prefix.tiers` array and the `ImmutableRef` schema id it carries are unbounded. `context.compaction.recorded`'s fields are K2 §4.9's, and its behaviour is T75's: a covered span list and its `hist:<n>` bindings decide its bound. A `HandleBinding` is at most 3,343 bytes and a `ContextItemRef` at most 747, against the stores' 65,536-byte record limit. K2 §6.6's rule E5 says every edit starts a new epoch. K2 §3.7 numbers the run-start epoch E0.

## Decision

- **Two bodies, stated now** (`contracts` 0.26.3, additive; `src/sources/context.ts`, registered last):
  - `heniochos/context/edit-recorded@1` (`ContextEditRecordedBody`, at most 28,614 bytes): `{ edit, epoch, handles }`. `edit` is `context-edit@1`'s two C0 members with `tiers` bounded to 2 and the binding's schema id to 256 characters; the generated type still prints `ContextEdit` (ADR-056). `epoch` is at least 1. `handles` holds at most 8 bindings, because a C0 edit binds none, and `omit` and `rewind` are C1. Content slots: `replacement`, `content`, `labelRef`.
  - `heniochos/context/message-appended@1` (`ContextMessageAppendedBody`, at most 26,513 bytes): `{ purpose, role, ref, source, items? }`, as K2 §3.6 states it. `purpose` also takes `pin` (K2 §5.2's S3) and a `_`-prefixed extension. `source.path` is captured content (X1r1:247). `items` holds at most 32 entries. Content slots: `ref`, `path`.
  - Both are stated in `tooling/registry/kind-fields.json` with retention `replay`, tier C0, not intent kinds. Both are exported from `./harness` with admission records.
- **`ref` is a `ContentRef`, not K2's `ArtifactRef`** (a narrowing, recorded for REC.2). A `context` segment is content and never structural (REQ-KRN-504: only `plan` and `framework` segments are structural). The `ArtifactRef` form would also have made `StructuralRef` reachable from `./harness`, which the classifier sizes as breaking.
- **`context.compaction.recorded` is not stated here** (D-T52-1, owner T75). Its retention is `replay` by DK2-1, and the registry keeps it durable. Its bounds belong to T75's span and binding design. Until then a real store refuses it, as it refuses any unstated kind. T52's fold reads only its overlay fields `outcome`, `epoch`, `covered`, `cleared`, `replacement`, `handles` and `state.manifestDigest`. T75 keeps those names, or moves the fold with them.
- **Epochs.** The run starts at epoch 0. Each recorded edit, and each applied compaction, carries the next epoch: one more than the lineage's current epoch, which the P-transcript folds from the recorded `epoch` fields. `editDrafts` numbers the edits of one group consecutively, e+1, e+2 and so on. A skipped or failed compaction changes no epoch.
- **Every record is versioned and appended.** Each draft names its committed schema by id `@n` and digest (`CONTEXT_SCHEMAS`, held by a test). An edit only appends a `context.edit.recorded`: the event it edits, and its content, are never removed or rewritten (REQ-POS-708; rule E1).
- **DK2-1 to DK2-5.** DK2-1 is recorded above, and its statement is T75's. DK2-2, `model.call.requested.assembly`, is the assembler's (T66). DK2-3 is the spill binding on `effects.effect.settled` (T68) and the handles on `ledger.input.received` (C1). T52's handle table already reads both binding sites. DK2-4 is C1. DK2-5, `Observation.context` and the `compact` directive's `implicit`, is already in `contracts`.

## Consequences

- The part writes only family 9's three kinds and adds none. The registry gives owner `context` exactly those three, each durable, and each one stated keeps `replay` retention. Tests hold these, and the committed digests.
- Both bodies fit the 65,536-byte record limit, so closure admission can count them.
- A real-store admission of a compaction record waits on T75 (D-T52-1). T52's compaction fixture uses testkit's fake ledger, which states no kinds.

## Alternatives considered

- **State `context.compaction.recorded` now, with T52's own maxima.** Rejected. K2 §4.9's `covered` list and its per-span `hist` bindings would cap a compaction at a handful of spans at 3,343 bytes a binding. Choosing those caps is T75's design. A wrong `@1` would cost a `@2`.
- **Reuse `heniochos/context-edit@1` as it is.** Rejected: it is unbounded, so no `maxBodyBytes` could be derived. Changing it would reprint every type that uses it.
- **Number epochs from a counter in the part.** Rejected: that is state outside the ledger (REQ-KRN-550).

## Revisit trigger

T75 states `context.compaction.recorded` with different overlay field names, or a C0 edit needs to bind more than 8 handles, or a `context` message needs a structural reference.
