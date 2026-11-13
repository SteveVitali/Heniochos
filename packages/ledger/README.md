# @heniochos/ledger

The run ledger decides what may be appended, and records it. This slice has the kind registry,
event envelope and identity validation, the C0 taxonomy, versions on load and the ids of runs and
conversations. It also has the write and read contract over a store adapter: fenced, atomic commit
groups, the run header, the stream model, the `StoreProfile` refusal, the reader, an in-memory store
and the conformance suite every store passes. The SQLite store comes next. The one dependency is
`@heniochos/contracts`.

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

## Stores and streams

A store adapter (`StoreAdapter`) holds the streams of one `StoreScope`: run streams, the control
streams and the per-subject recovery streams. It knows no database. The ledger validates, positions
and chains every group. The adapter commits a transaction under a compare-and-set on each stream's
writer fence and expected head, and writes all of it or nothing. It has no update or delete.
`createMemoryStore({ scope })` is the reference store. It keeps records for its process's lifetime
and declares durability `memory`.

`createLedger(config, { store })` implements `contracts/run`'s `Ledger` seam over the store, and
checks the store at start. A store that declares no atomic writer
fence is refused: `fence_unavailable` when `workers` is above 1, `store_unfenced` otherwise. The
fence is never optional.
- **Store profile.** `describe()` returns the store's descriptor and capabilities.
  `admit({ feature, needs })` admits a feature, or refuses it with `store_capability_missing`, naming
  each capability the store lacks. A feature is never weakened to fit.
- **One transaction per scope.** `transact(groups, context)` commits groups to several streams of the
  scope in one transaction, for example a run's dispatch marker with an `authority` decision, or a
  usage cursor with an `accounting` delta. A stream of another scope is refused, and so is a store
  without `multiStreamAtomicCommit`. A recovery stream takes facts only once its subject is
  terminal, bound to that exact terminal event.

## Runs and commit groups

`createRun(header, producers)` appends the run's header group atomically and returns its writer
at fence 1. The header is `ledger.run.created` at seq 1, then `compose.plan.bound` when the run has a
plan, then `kernel.strategy.bound` for a native kernel run, then `ledger.run.started`, or the terminal
`ledger.run.refused`. Any other first group is refused `header_order`, and a header kind in a later
group is too. A run is a line: a fork is a new run whose header records its source run and the
exclusive position (`forkOf: { run, before }`).

`writer.append(group)` is the `EventSink` seam. `writer.tryAppend(group)` gives the same outcome as a
value:
- **Positions.** A group commits at consecutive positions after the head, or not at all. A refused or
  failed group allocates no position.
- **The fence.** Every append carries the writer's fence, and the store checks it with the position.
  After a takeover raises the fence, the old writer's append is refused `superseded` and writes
  nothing. `fencingKey({ run, step, attempt })` derives a duplicate-execution key from ledger
  identity, never from a transport message id.
- **Producers.** Each draft is validated against its own producer, the producer of its kind's owner,
  or a hand-rolled loop's `_<owner>` producer. A mixed group is checked draft by draft.
- **Intents.** An intent kind names its `correlationId` in its body, and is unique per run,
  correlation id and kind. A replayed or concurrent duplicate is refused `intent_duplicate`.
  `reader.intent(run, kind, correlationId)` returns the one committed event.
- **Immutability.** A committed event is frozen. A correction is a new event whose `causes` names its
  target by position and hash, and an unresolved reference is refused `ref_unresolved`. After the
  run's terminal event, an append is refused `closed`.
- **Encoding.** A body is I-JSON. An integer past 2^53 − 1, a non-finite number or a bigint is
  refused, never coerced. A large quantity is encoded as a decimal string before it is appended.
- **Errors.** A failed `append` rejects with `AppendFailed`, which carries the typed `AppendError`.

`onCommit(listener)` hears a wake-up after each commit returns. A wake-up carries a stream and its
new head, never the facts, which a consumer reads from `reader`. `traceActions(sink)` and
`checkActionBoundaries(trace)` check a producer's rule: the group before an external action is
durable before the action starts, and the events between two actions are one group.

## The store conformance suite

`ledgerConformance(open)` runs every case of `STORE_CASES` against fresh stores from `open` and
returns each check. `open({ fault })` gets a hook the store calls before each write of a
transaction, so a case can fail one at any point. The memory store passes the suite, and every
other store must.

## Example

`examples/ledger/registry.ts` registers a loop's own kinds and commits each of the loop's groups
through a run writer over the memory store. The ledger's kit is `test/kit.ts`.
