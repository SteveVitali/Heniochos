# @heniochos/ledger

The run ledger decides what may be appended, and records it. This slice has the kind registry,
event envelope and identity validation, the C0 taxonomy, versions on load and the ids of runs and
conversations. It also has the write and read contract over a store adapter: fenced, atomic commit
groups, the run header, the stream model, the `StoreProfile` refusal, the reader, the per-stream hash
chain and its verifier, an in-memory store, the SQLite store on the `@heniochos/ledger/sqlite`
subpath, and the conformance suite every store passes. The one dependency is `@heniochos/contracts`;
the SQLite subpath uses Node's built-in `node:sqlite`, and nothing else loads a built-in.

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
  each capability the store lacks. A feature is never weakened to fit. `admit` reads the descriptor
  afresh each time, so a store's durability is read back at every admission.
- **Durable profile.** `durableCommit` says whether a store's settings, read back now, meet its
  durable profile. `EFFECT_CAPABLE_RUN` needs it, with the writer fence. A model-only run needs the
  fence only. The memory store is never durable, so an effect-capable run is refused on it.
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

## The hash chain

Every stream is hash-chained. Each record stores `hash = sha256(prev ‖ JCS(record))`:
- `prev` is the 32 bytes of the previous record's digest, or of the stream's genesis head;
- `record` is the RFC 8785 canonical JSON of the event envelope's fields at `heniochos/ledger@1`
  (`CHAIN_FIELDS`), without `previous` and `hash`. Its metadata body, with the artifact references in
  it, is covered; content bytes live in the content store and never are.

`chainHash(prev, record)` computes a link. `verifyChain(records, anchor, head)` recomputes a sequence,
from the genesis head or from a recorded `(seq, hash)` anchor. `ledger.verify(stream, { anchor })`
recomputes a stream up to its committed head, and a live run calls it at its end. The report is
`verified`, or `broken` at `firstBad`, the first bad position, with its reason: `position_gap`,
`link_broken`, `hash_mismatch`, `record_unreadable`, `head_mismatch` or `scope_mismatch`. Nothing is
repaired. A member outside the spec version's fields never moves a hash, so adding a column to a
store keeps old hashes valid. On a single-user machine the owner can rewrite the store and the chain
together, so the chain gives integrity, not evidence against the store's holder.

## The SQLite store

`openSqliteStore({ scope, path }, deps)` from `@heniochos/ledger/sqlite` opens, or creates, one
store in one database file on a local filesystem. Never put it on a network share. One file holds one
`StoreScope`: opening it as another tenant, store, epoch or deployment is refused
`store_scope_mismatch`. The keystore is a separate database, never this one.
- **Settings.** The store opens with `journal_mode=WAL`, `synchronous=FULL`, `fullfsync=ON` (which
  only macOS honours) and foreign keys on, and reads each back. `settings()` returns them with
  `sqlite_version()`. Every run's row records them when the run's first group commits:
  `runMetadata(run)` returns them with the run's constants. A file that reads back without WAL, a
  synchronous level or foreign keys is refused at open.
- **Process durability.** `durability: 'process'` opens at `synchronous=NORMAL`, which survives a
  process crash but not an operating-system crash or power loss. It is refused
  (`process_durability_not_configured`) unless the deployment grants it with
  `deployment: { processDurability: true }`. Such a store records `synchronous: "NORMAL"` on each run,
  declares the `sqlite-wal-normal` mode, and is not a durable profile.
- **Rows.** Event rows carry only per-event fields. The run constants (conversation, principal,
  correlation keys and participant class) are on the run's row, and producers are in their own table.
  Durability and retention come from the kind registry and are never stored. An event written under
  another conversation than its run's, such as a control-stream event, references its own context
  row. Readers rebuild the full event envelope, the same one the memory store returns.
- **Qualifiers.** Every table is keyed by tenant and StoreId, and every reference is a foreign key
  under them, enforced. A row under another StoreId is rejected.
- **Several local writers.** Several processes may open one file. Each transaction takes SQLite's
  single write lock (`BEGIN IMMEDIATE`), so their commit groups serialize, each whole. A writer that
  waits longer than `busyTimeoutMs` (default 5000) gets `unavailable` with cause `store_busy` and
  writes nothing. The limit is SQLite's single writer, and the tail latency that waiting causes:
  seven fixture runs on macOS (arm64, FULL with `fullfsync`, two writers of 30 groups each, Node 24
  and 26) measured medians of 6.3 to 10.2 ms and worst cases of 152 to 292 ms per append, against
  medians of 8.1 to 10.7 ms and worst cases of 11 to 72 ms for a writer on its own home. These are
  fixture measurements, not a benchmark. Sustained load from many writers is the server tier's job.
- **Independent homes.** Each home has its own file and its own store. There is no serving process:
  every writer opens the file itself.

## The store conformance suite

`ledgerConformance(open)` runs every case of `STORE_CASES` against fresh stores from `open` and
returns each check. `open({ fault })` gets a hook the store calls before each write of a
transaction, so a case can fail one at any point. The memory and SQLite stores pass the same suite,
with one logical schema, on Node 24 and Node 26, and every other store must.

## Example

`examples/ledger/registry.ts` registers a loop's own kinds and commits each of the loop's groups
through a run writer over the memory store. The ledger's kit is `test/kit.ts`; it runs the suite over
both stores.
