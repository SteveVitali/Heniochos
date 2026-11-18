# @heniochos/ledger

The run ledger decides what may be appended, and records it. This is its first slice, the part
that decides: the kind registry, event envelope and identity validation, the C0 taxonomy, versions
on load and the ids of runs and conversations. Commit groups, the stores and the reader come next.
The one dependency is `@heniochos/contracts`.

This package contains no third-party proprietary material.

## The kind registry

`loadKindRegistry()` loads the generated kind table from `contracts` exactly as generated. A kind
loads only when every field is stated: its owner, schema versions, durability, retention class,
closed content slots, body cap, tier and intent key. Every other entry stays registered, but it is
refused at load with a typed reason, so an append of it is refused too.
- **Stating a kind.** A kind's owner states these fields in `tooling/registry/kind-fields.json` when
  it registers the kind's payload schema. The generator derives the body cap from the committed,
  bounded body schema of each version. A cap is never typed in by hand, and an unbounded body fails
  generation.
- **Durable records.** Authority decisions, approvals and effect outcomes load only as `durable`
  with `audit` retention. An ephemeral kind is published live and never appended: an append of one
  is refused `ephemeral_kind`.
- **Owners.** A kind is appended by its owner's producer. A hand-rolled loop, whose producer part is
  its own `_<owner>`, may append standard kinds whose facts match their schemas. It may also append
  its own `_<owner>.<noun>.<verb>` kinds, where the owner is an npm scope without `@` or a
  reverse-DNS name. The loop registers those through `extensions`, and the ledger keeps their bodies
  opaque.
- **The C0 taxonomy.** At C0 the registry admits the run lifecycle, scope structure, input and
  signals, model calls, effects, authority, budget, context, compute, score kinds, redaction and
  erasure, stream deltas, `kernel.*` and `compose.plan.bound`. `taxonomyOf(kind)` names a kind's
  family. A kind of a family that starts at C1 is refused at a C0 load.

## Validation at append

`validateDraft(draft, context)` and `validateGroup(group, context)` check each draft before a store
records it. The context names the registry, the producer and the run's conversation. On a refusal
they return an `AppendError` from `contracts/run`, naming the draft's index, the reason and the
field, never the content:
- the kind is an exact loaded entry (`unknown_kind`, with the registry's admission reason for a
  wildcard, a namespace, a removed proposal such as `kernel.directive.issued`, or an unloaded entry);
- it is durable (`ephemeral_kind`), appended under its owner (`owner_mismatch`) and at a version
  the kind registers (`version_unsupported`);
- the draft carries only the event envelope's members, so an event has no id of its own; its
  identity is its run and position;
- its ordinals, causes, attributes, producer and correlation keys are well formed
  (`envelope_invalid`);
- its body is JSON metadata within the kind's cap (`body_too_large`). Captured content and media
  appear only as references in the kind's declared slots. Error bodies, command lines, paths,
  arguments and outputs are content (`content_inline`);
- provider and participant ids are `surface` fields, never join keys.

The event envelope's `producer` names the part, the component instance, the version and any participant.
`scope` holds the conversation and the run-local turn, step and effect ordinals, and `correlate`
holds the optional principal, experiment, cell, trial and case.

`createValidatingSink(config, deps)` puts this validation in front of any `EventSink`. A refused
group never reaches the inner sink, so it writes nothing.

## Versions and ids

`decodeEvent(event, registry)` decodes every version a kind registers and returns the stored event
itself, never a migrated copy. A newer version, or a run created under a newer spec version, is
refused with a typed reason. `admitPersisted(id, accept)` loads a persisted schema only from an
explicit accept-list. `admitStateBlob` admits resumable state only as a projection that names the
ledger head it was folded from. `runIds(uuidv7({ clock, random }))` mints UUIDv7 run and
conversation ids from injected sources.

## Example

`examples/ledger/registry.ts` registers a loop's own kinds and validates every group the loop
appends. The ledger's kit is `test/kit.ts`.
