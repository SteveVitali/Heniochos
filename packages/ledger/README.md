# @heniochos/ledger

The run ledger decides what may be appended, and records it. This slice has the kind registry,
event envelope and identity validation, the C0 taxonomy, versions on load and the ids of runs and
conversations. It also has the write and read contract over a store adapter: fenced, atomic commit
groups, the run header, the stream model, the `StoreProfile` refusal, the reader, the per-stream hash
chain and its verifier, the run lease and takeover, the maintenance fence and the migration gate, an
in-memory store, the SQLite store on the `@heniochos/ledger/sqlite` subpath, the conformance suite
every store passes, and the invariant checker and captured-content byte scan the live legs run over a
store. On the read side it runs projections, P-search and P-live. The one dependency is `@heniochos/contracts`; the SQLite subpath uses Node's
built-ins `node:sqlite`, `node:fs`, `node:os` and `node:child_process` (the macOS start-time read), and
nothing else loads a built-in.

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
- **Structural positions.** One of REQ-SEC-223's six authority kinds may also state
  `structuralPositions`: JSON Pointers (RFC 6901, with `*` for one array index) to the policy-derived
  scope members its body holds inline, such as `authority.grants.bound`'s
  `/admissionOutcomes/*/request/scope/paths` and `.../cwd` (ADR-207). The generator refuses a list on
  any other kind, and a pointer that does not reach a path set in a `capability@2` scope in every
  committed body version. The loader refuses a list on any other kind, a malformed, empty or repeated
  pointer, and one that passes through a content slot, with `kind_spec_invalid`.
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
  arguments and outputs are content (`content_inline`). Only the exact member a kind's structural
  position names skips that name check. Its value is still walked, so inline binary, a data URI, a
  stray reference or a content field inside it is still refused, and so is a content field beside it.
  An object on the way to a declared position is checked at each occurrence; any other shared
  object is walked once, so the check stays linear;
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
writer fence and expected head, and writes all of it or nothing. It never updates or deletes a
record. It deletes ciphertext only in the commit of the system-stream record that erases or
redacts it (SD-071).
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
- **The scope journal.** `scopeJournal(ledger, context)` is `contracts`' `ScopeJournal` seam over
  `transact`: `commit(groups)`, a stream's `head` and `read`. A part with no `ledger` edge takes it
  injected, as `authority`'s approval stages do to commit and read a run's authority control stream.
  Each kind still commits only on a stream its registry entry allows (`stream_not_allowed`).

## Runs and commit groups

`createRun(header, producers)` appends the run's header group atomically and returns its writer
at fence 1. The header is `ledger.run.created` at seq 1, then `compose.plan.bound` when the run has a
plan, then `authority.grants.bound` when `authority` admitted the run (`RunHeader.grantsBound`, T49),
then `kernel.strategy.bound` for a native kernel run, then `ledger.run.started`, or the terminal
`ledger.run.refused`. Any other first group is refused `header_order`, and a header kind in a later
group is too. A run is a line: a fork is a new run whose header records its source run and the
exclusive position (`forkOf: { run, before }`).

**The plan artifact** (ADR-402). `createRun`'s `options.plan`, the plan's canonical text as UTF-8, is
committed as the structural blob (`sha256:`, never sealed) that `header.plan.plan` names, in the header
group's own transaction, so the plan is stored and retrievable by digest before the first model call.
Bytes whose structural ref is not that one, or `plan` with no header plan, are refused
`envelope_invalid` / `plan_artifact_mismatch` before anything commits. Without the option, a header
appends as before.

**The run submission and the durable receipt** (T94n.7; ADR-357). `createRun`'s `options.submission`,
the engine call's operation and its keyed request commitment, both of the store's scope, writes
`ledger.run.created` at revision 2 (`RUN_CREATED_REVISION`) with `submission` beside revision 1's
members; without it the header is revision 1 as before. A malformed or other-scope submission is
refused `envelope_invalid` / `submission_invalid` before anything commits. `createReceiptJournal(reader,
scope)` is the engine's `ReceiptJournal` over the scope's reader, and appends nothing:
- `load` rebuilds each `runs/start` receipt a revision-2 header records, in the kernel's form, ordered
  by the header's `at`, then run id. A header it cannot own gives no receipt and no error: revision 1,
  a malformed or other-scope submission, an operation of another principal than the body's, a
  `parent`, `forkOf` or `continues` link, or no end or plan binding.
- `record` accepts a `runs/start` receipt only when its run's header is one `load` rebuilds with the
  same operation and commitment, and throws otherwise, so the engine answers `outcome-unknown`. Every
  other method's receipt is held in memory for the journal's life (ADR-312 decision 1).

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

## The run lease and takeover

Only the holder of a run's lease writes it. The lease is kept on the run's row, beside its writer
fence, with an expiry on the store's clock.
- **Taking it.** `createRun` takes fence 1 and the run's lease in the header's commit. The writer's
  `lease` is `contracts`' `RunLease`, which the composer hands to `effects`; drivers keep the
  `RunWriter`. A lease names its holder: host, pid, process start time and a holder instance.
- **Keeping it.** A timer renews it every `leaseMs / 3`, whatever the run's loop is doing. The default
  `leaseMs` is 30 s, so it renews every 10 s. `deps.timers` replaces the timer. A renewal is a
  compare-and-set on the fence and holder instance, and never an event.
- **Losing it.** A renewal or an append refused `superseded`, or a renewal that fails until the lease
  has expired, loses the lease. `onLost` observers are told once, the timer stops, and the writer
  refuses every later append. `assertDispatchable(minMs)` renews first when less than `minMs` is left,
  and returns `held` only with that much left. `release()` ends the lease cleanly, so the next process
  may take the run over at once.
- **Taking a run over.** `acquire(run, producers, { leaseMs?, force? })` takes a run over only when
  its lease expired, its holder released it, its holder is a dead process on this host, or an operator
  forces it. It raises the fence by compare-and-set in the commit that records `ledger.run.resumed`
  with the reason, the previous and new holders and any operator. A live holder's run is refused
  `{ code: "held", holder, expiresAt }`, and a refusal writes nothing. Two racing takeovers serialize:
  one wins, and the other is refused `held`.
- **The same host.** `deps.host` names this process and probes other holders. The default observes
  nothing, so a takeover waits for an expiry or a release. `localHost()` from
  `@heniochos/ledger/sqlite` probes this host's processes. A holder whose pid is gone is dead, and its
  run is taken over without waiting for the expiry. On macOS, a holder whose pid is now held by a
  process that started more than 5 s later than the holder did is dead too. On other platforms, and
  where a start cannot be read, the run waits for its expiry, as before.

## The maintenance fence and migrations

The store's maintenance fence is not the writer fence, and the two never share a record. It is kept
on the store's own record, and its facts go to the store's `operations` control stream.
- **Steps.** A SQLite schema change is a numbered, forward-only step that declares minimum writer
  and reader versions (`SQLITE_MIGRATIONS`; `deps.migrations` names the steps this code knows). A
  write by code below the minimum writer version is refused `writer_below_minimum`. Code below the
  minimum reader version cannot open the file.
- **`migrate()`.** It applies the store's pending steps, each recorded as
  `ledger.migration.step_applied` with its versions. A step that raises no minimum is one every
  admitted older writer tolerates, and it runs as is. A step that raises one needs
  `migrate({ fence: true })`; without the fence it is refused and nothing is applied.
- **Fence and drain.** With `fence`, `migrate` records `ledger.maintenance.fence_taken`. While the
  fence is taken, appends, renewals and new runs are refused `store_maintenance`. `migrate` waits for
  every open run's lease to be released, expire or belong to a dead holder, applies the steps, and
  records `ledger.maintenance.fence_released`. A drain past `drainMs` applies nothing and releases the
  fence as `drain_timeout`. A fence left taken by a stopped migration is resumed under its generation.
- **Runs keep their spec version.** A step never rewrites an event. A run created before it keeps its
  header, records and chain, and a newer writer takes it over and continues it.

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

## The content store

Event bodies carry metadata only. Every byte string a run captures goes to the content store and is
referenced by an `ArtifactRef` (ADR-142):

- **Captured content.** Each run writer's `content.capture({ bytes, mediaType })` passes the bytes
  through the capture-time redactor first. The default redactor replaces each credential-pattern match
  and records one loss entry, never the original (ADR-144). The bytes are then sealed with
  AES-256-GCM under the run's erasure scope's data key, through the `Keystore` port given as
  `deps.keystore`, and addressed by their keyed `hmac-sha256:` digest. With no port, or a refusing
  one, the capture is refused and nothing is written.
- **Structural artifacts.** `class: "structural"` marks a plan, profile or table. It is addressed by
  plain `sha256:` over its bytes and stored as it is. An absent or unknown class is captured content.
- **Erasure scopes.** A run's scope is its conversation's. A child run's scope is its parent's, and
  `content.copy(ref, { kind: "export", id })` re-encrypts into an export's own scope, returning its
  provenance link.
- **Requests.** `content.request(segments)` stores a request body as ordered chunks plus its
  `request-manifest@1`, whose keyed digest is the request digest. `reader.request(ref)` rebuilds the
  body byte for byte (ADR-143).
- **Out of line.** `content.place(value, { cap })` keeps a member inline up to the kind's cap
  (default 16 KiB) and stores it as an artifact above it. `capture(…, { maxBytes })` records a
  truncation's original size and digest.
- **Commits.** A capture is staged by its writer and committed in the transaction of the first append
  that references it. It is skipped only once a committed append, or the store's committed set,
  confirmed its digest. A failed or refused group's blobs are sent again, and a writer that takes over
  starts from the committed set.
- **Reads.** `reader.content(ref)` returns `ok` with the bytes, or `missing`, `corrupt` or
  `unavailable`.
- **The persistence policy.** `PERSISTENCE_POLICY` excludes secret values (an append whose body
  matches a credential pattern is refused `content_inline` / `secret_value_inline`) and raw streaming
  deltas (ephemeral kinds are never appended), and stores large payloads by content address.
- **The task.** `createRun(header, producers, evidence, { task })` captures the run's task and
  references it from `ledger.run.created`, in the header's own commit. Revision 2 keeps the task's
  slot, and its submission holds a keyed commitment, never the request's bytes.
- **Tests.** `testKeystore()` is a test-only port with in-memory, non-extractable keys. The suite's
  content cases and the package tests seal through it (ADR-145). A composed run injects T32's port.

## Projections

A projection is a view rebuilt from committed events, never a source of truth. Its reducer is a
`Projection<Row>` from `@heniochos/contracts/run`, applied through `projectEvent` (ADR-156):

- **The runner.** `createProjector(projection, { reader, store })` reads each run's committed events
  after its cursor, through the `LedgerReader`, and applies them in position order. `catchUp(run)`
  applies a run's new events. `follow(ledger)` catches up each run after its commit returns.
  `consume(feed)` treats each feed item as a wake-up only, so a redelivered, reordered or made-up item
  changes nothing. The projector has no method that takes a row: no part writes a projection.
- **Cursors and upserts.** A `ProjectionStore` moves a run's cursor and its changed rows in one step.
  Each row is keyed by run and key (`""` for one row per run, else a step or trial), with the
  position that changed it. A step at or below the run's cursor is ignored.
  `createMemoryProjectionStore()` is in memory. `openSqliteProjectionStore({ path })` on the SQLite
  subpath is durable, in its own file, with no schema steps.
- **Rebuild, never migrate.** Rows of another `schemaVersion` are refused
  `projection_rebuild_required` until `rebuild(runs)` runs. `assertRebuildEqualsIncremental(projector,
  runs, reader)` throws `rebuild_mismatch` when the maintained rows differ from a rebuild from empty.
- **Declarations.** Each projection declares its sources, its dropped event envelope fields, its maximum
  lag, its row keying and when it updates (`heniochos/projection-declaration@1`). A dropped field is
  removed before the reducer sees it.
- **P-search.** `SEARCH_PROJECTION` keeps one `SearchRow` per run: status, times, the terminal
  outcome, and counts of model calls, failures, effects and resumes. Budget totals are on the
  accounting control stream, which `budget`'s projection reads.
- **P-live.** `createLive(ledger)` delivers a run's committed events to each view only after the
  commit returns. `subscribe(run, listener, { from })` replays the committed events after `from`,
  then follows. `publish(run, delta)` takes only a kind the registry declares ephemeral (refused
  `kind_not_ephemeral` or `kind_unknown`), tags it with the committed position it follows, and keeps
  it nowhere, so a resumed view never sees it.
- **The fault wrapper.** `perturbFeed(feed, { redeliver, reorderWindow })` redelivers and reorders a
  projection feed for injected-fault legs (ADR-158). It never redelivers an event of an effect whose
  recorded plan is `at-most-once`. `ledgerFeed(reader, runs)` interleaves runs' committed events.

## Persisted waits and the start-up sweep

The C0 persisted wait (SD-074; T42; spec §5.1) is an unresolved condition in the run's own record, never a Promise, a timer or a queue.
- **The record.** `suspendedDraft` builds `ledger.run.suspended` (`heniochos/ledger/run-suspended@1`): the run's open waits (at most 16), each with its identity, its source, its tier, its target acceptance TTL and its captured content by reference, plus the accumulated counters and the last confirmed instant. A driver appends it at a durable boundary, then releases the lease.
- **Triggers.** `admitTrigger` admits the C0 sources (a timer, a HITL response, an input) on the wait and manual tiers, targeting the run itself. Cron, interval and source triggers are refused `unsupported_source`, the deadline and scheduler tiers `tier_unsupported`.
- **The TTL (Amendment 1, A-17).** `approvalWait` binds a committed `authority.approval.requested` and takes its deadline as the TTL. Every other wait is `held`, and no clock expires it. `readWaits` folds the run's events at an instant the caller gives: a timer is `due` at its instant, an approval `expired` at its request's recorded deadline (a wait record cannot move it) and `resolved` once its effect is dispatched or settled, an input `resolved` once it is received.
- **Restarts.** After a takeover from a holder that died or whose lease expired, `recordStop` reconstructs the stop as `ledger.run.suspended { driverStop: 'crashed', reconstructed: true }`, with the counters carried unchanged and the interval from the last committed record to the takeover recorded as `uncertain`.
- **Long HITL (SD-199, OQ-12 A).** C0 has no long-HITL profile. `longHitl` refuses a request for one, and a wait past the execution envelope's earliest HITL bound, with `long_hitl_unsupported` naming that bound; it relaxes no default.
- **Listing and sweep.** `RunLedger.open()` lists the open runs with their lease standing (`live`, `released`, `holder_dead`, `expired`). `createSweeper` lists every open run's standing with no client (`parked`, `lineage_parked`, `live`, `engine_bound`, `unproven`, `gate_refused`, `waiting`, `actionable`); `advance` resumes an actionable run only through the injected resume, which takes the lease and fence; `sweep` visits roots before children, stops at its bound and never advances a child whose parent was held. A parked run holds its whole lineage until an authorized unpark or cancel, and an expired lease is never proof that its holder stopped.

## Erasure and data governance

The governance module is `createGovernance` (T71: the one scope freeze/quiesce primitive, erasure, redaction, copies and exports, all on the store's system stream) and `createEraseCoordinator(ledger, governance, deps)` (SD-124; T83; REQ-PLAT-527, -528, -529, -531 and -533). Every claim below is `fixture-verified` on the memory and SQLite stores by the kit's `ERASE_CASES`. The live legs on LV-08 are owed to the composed run, so the custody, compute and destination ports here are stand-ins (`engineered` until then).
- **The operation.** `erase(request)` needs current authority for `data.erase` through the injected `authorize`; a refusal appends nothing. `data.erase.requested` binds the operation id to the request's digest: a repeat continues the same operation, a completed one answers its receipt, and another request under its id is refused `operation_conflict`. `status` reads the receipt back for an authorized auth session.
- **The sequence.** The plan, the parked runs' recorded cancel, then T71's `quiesce`: the freeze, then the live and suspended runs' cancel. Then every holder's writer stop and compute stop (`compute`, over T61's `StopResult`), T71's `erase` through custody's `destroy` with `data.erase.key_destroyed` per scope, the propagation and the report. An unobserved stop records `data.erase.blocked` and destroys nothing.
- **The guard.** From the freeze, every append checks the scope's generation, not only when its writer was taken. A run in a frozen scope appends only on the fenced bookkeeping lane (`ERASURE_LANE_KINDS`: its end, the takeover that fences its holder out, a driver stop, the turn and step closes, the interrupt, an effect's settle and resolution, the fence row and an approval's system denial), with no captured content beyond its end's own reason. Content, an effect, a new run and a copy that names a frozen scope are refused `scope_frozen`. A resume or an unpark waits on the cancellation hold, and `acquire` answers it `unavailable` with cause `erasure_hold`.
- **Copies.** `reserve` records `data.copy.reserved` against the sources' generation. `inventory(scope)` lists the copy inventory: every inherited run and every own-child, dataset, summary, derivation and export copy, reserved or published, each with the scope an erasure destroys with the source. A copy scope that also holds another source's content must be accepted in the request's `collateral`, or the erase is refused `collateral_unaccepted`. A copy and its provenance record commit in one transaction, so a crash at any write point leaves both or neither.
- **The report.** Each destination, raw batch, backup, cache and recipient copy has its own `data.erase.copy_result`, in one of seven outcome states: `verified_deleted`, `acknowledged_unverified`, `retention_pending`, `unsupported`, `failed`, `unknown` and `out_of_control`. A failing destination leaves the others reported. `data.erase.completed` is `complete` only when every outcome is `verified_deleted` and no escrow or ciphertext residual is named, else `residual`. It names the metadata duties kept after content deletion (`structural_history`, `provenance_journal`, `metadata_export`). The receipt's assurance is `engineering-only` and its legal disposition `unresolved`: it claims no compliance.
- **One writer.** The `data.*` facts are appended by the governance module only. Any other writer or producer is refused `owner_mismatch` with `governance_writer_only`.

### Retention, the generation gate and restore

The retention part of governance (SD-125; T84; REQ-PLAT-514, -523, -524, -525, -526 and -532). Every claim below is `fixture-verified` on the memory and SQLite stores by `test/retention.test.ts`, and the restore on SQLite by `test/restore.test.ts`. The live legs on LV-02, LV-06 and LV-08 are owed to the composed run, so the authority, custody, source-fence and journal ports here are stand-ins (`engineered` until then).
- **Defaults.** `RETENTION_DEFAULTS` gives each class a finite expiry tied to a purpose, with its rationale and a deployment ceiling. The defaults are proposals, not legal periods: `content` 30 days after the run closes and never past the 90-day ceiling after capture; `metadata` 90 days after closure (from creation while open); `sessions` 30 days after the auth session closes; `datasets` 90 days after the version is created; `exports` 30 days; `backups` 7 days. None is unbounded.
- **Overrides.** `override` sets one class's expiry as an authorized decision on the policy version it names, recorded as `data.policy.changed`. It is refused without current authority for `data.policy`, without a version (`policy_version_required`), on a stale one (`policy_version_stale`), unbounded (`retention_unbounded`) or above the ceiling (`ceiling_exceeded`). A restriction is a separate decision under its own authority (`restrict`), holding one scope until a review at most `RESTRICTION_REVIEW_DAYS` ahead (`review_unbounded` otherwise).
- **The gate.** `createGenerationGate(ledger)` implements the `ResumeGate` seam. It appends nothing, and expiry comes from a run's creation and closure records, so neither a read nor a suspension extends it. Before start-up access and before a resume, it refuses `recovery_hold`, `restored_run`, `head_moved`, `scope_erased`, `erasure_hold` (the same frozen scopes the append guard holds), `retention_expired` and `restricted_pending_review`. The start-up sweep asks it at `start-up` and again at `resume` before an advance. Wiring it into the engine's and the resumer's resume moments is the composition's job.
- **Summaries and claims.** `redact` suppresses, in the same commit, every summary whose compaction's covered span holds the item (rule `heniochos/redaction/summary-suppressed@1`). Its result claims denied reads and deleted ciphertext, with a backup residual. A `backup_wide` claim is refused `shared_key_retained`, because the scope's shared key still decrypts old copies of the item.
- **Restore under recovery hold.** After `restoreSqliteStore`, `holdRestored` records the hold once: the StoreIds it came from, a fresh installation generation, custody's new credential generation, the source installation's fence, and the latest deletion journal. Every erasure and redaction the journal holds that the backup lacks is carried in, with its restored ciphertext deleted, so erased content reads `erased`. A held store refuses every other write `recovery_hold` but its lane (ADR-334): the hold's and release's own records on its system stream, and `keystore.restore.applied` alone on another of its own control streams. `releaseHold` records the operator's release, which is refused while the journal was unavailable (`journal_unavailable`) or the source unfenced (`source_unfenced`). After the release, the store's own control streams are keyed under its new StoreId and never share a recovered stream's key. A recovered run confers no authority and is never resumed, so a missing effect is never read as absent.
- **Identifiers.** Opaque ids, digests, timestamps, producer names and positions are potentially linkable metadata. They are governed by the same finite policy, never declared anonymous because of their class or because the content beside them is encrypted.

## The store conformance suite

`ledgerConformance(open)` runs every case of `STORE_CASES` against fresh stores from `open` and
returns each check. `open({ fault, clock })` gets a hook the store calls before each write of a
transaction, so a case can fail one at any point, and the clock the store reads. The lease, takeover
and maintenance-fence cases move that clock and their timers with `fixtureTime()`, so no case waits
on real time. The memory and SQLite stores pass the same suite, with one logical schema, on Node 24
and Node 26, and every other store must. Its content cases seal through `testKeystore()`.

The suite holds every round-1 clause of REQ-RUN-207, each in its own case: dense positions after an
injected failure (`commits-a-group-atomically`), fence refusal after a takeover
(`takes-over-only-by-rule`), intent uniqueness (`collapses-duplicate-intents`), header order
(`orders-the-header-group`), chain verification and tamper detection (`verifies-the-chain`),
crypto-erasure (`erases-a-scope-by-its-keys-and-ciphertext`: the scope's keys destroyed, its
ciphertext deleted in the commit of `ledger.erasure.applied`, every reference then reading `erased`
and both chains still verifying), and no reference to an uncommitted blob after a takeover
(`sends-a-blob-until-a-commit-confirms-it`). The idempotent retry clause is the server tier's.

The last clause rests on a rule at append: a reference into the writer's own erasure scope must name
a blob the store already holds or the group commits, or the group is refused `ref_unresolved` with
`content_unresolved`. So a writer that takes a run over cannot name a blob its predecessor staged
and never committed. Before any step walks a body, the ledger also bounds the body's size read as a
tree, each shared object counted at every occurrence but measured once, by the kind's cap and the
store's per-record limit, so a body built from shared objects costs linear work.

The suite needs no test runner. `ledgerConformance` is a plain async function of the published
package, and a third party's backend runs it from its own code: the package's tests pack `contracts`
and `ledger`, install the tarballs into an empty directory, and run the suite with plain Node over a
store adapter written by hand in JavaScript against the `StoreAdapter` contract.

## Checking a store

`checkLedger(store, { registry })` reads every stream a store holds and reports each violation of
`LEDGER_INVARIANTS` by invariant, source row, stream key, position and a reason code, never by value.
The invariants are the rows the ledger enforces at append, read back from committed records:

| invariant | row | holds |
|---|---|---|
| `positions-dense` | REQ-RUN-100 | positions run 1 to the head with no gap or repeat |
| `chain-links` | REQ-RUN-230 | each record links to the one before, its hash recomputes, and the head is the last |
| `record-on-its-stream` | REQ-RUN-200 | a record's stream identity is the stream that holds it |
| `header-order` | REQ-RUN-202 | a run's first commit group is its header, and no later group holds a header kind |
| `terminal-last` | REQ-RUN-214 | a run's terminal lifecycle event is its last record |
| `intent-unique` | REQ-RUN-103 | an intent kind is unique per run, correlation id and kind |
| `maintenance-on-system-stream` | REQ-RUN-214 | maintenance kinds are on the system stream, and it holds nothing else |
| `metadata-only` | REQ-RUN-210 | a body carries metadata only, with captured content by reference in its slots |
| `content-resolves` | REQ-RUN-219 | each reference to this store's captured content names a committed blob or a recorded removal |
| `plan-resolves` | REQ-KRN-207 | a run's `compose.plan.bound` names a structural plan this store holds, whose bytes hash to it |

The chain and position invariants are `verifyChain`'s own result, so the checker and `verify` agree.
`scanStoreFiles(files, captured)` on `@heniochos/ledger/sqlite` reads each file `storeFiles(path)`
lists (the database, its WAL, its shared-memory index and any rollback journal, for the ledger's
store or a projection store) and reports each place a captured item's plaintext occurs, by file,
kind, item index and byte offset only. A clean store holds none, because captured content is sealed
from its first write. The live legs run both over each leg's stores.

```ts
import {
  type KindRegistry,
  type OpenStore,
  type StoreAdapter,
  checkLedger,
  ledgerConformance,
} from "@heniochos/ledger";
import { scanStoreFiles, storeFiles } from "@heniochos/ledger/sqlite";

/** A backend's own test: the ids of the suite's cases its store fails (none, for a conforming store). */
export async function failingCases(open: OpenStore): Promise<readonly string[]> {
  return (await ledgerConformance(open)).filter((c) => !c.holds).map((c) => c.id);
}

/** After a run: each invariant violation, and each place a captured item's plaintext sits in the store's files. */
export async function audit(
  store: StoreAdapter,
  path: string,
  captured: readonly Uint8Array[],
  registry?: KindRegistry,
) {
  const { violations } = await checkLedger(store, registry ? { registry } : {});
  const { findings } = scanStoreFiles(storeFiles(path), captured);
  return { violations, findings };
}
```

The ledger's kit (`test/kit.ts`) runs the suite over both stores and T38's projection cases in S3,
and uses the checker as its oracle: the clean fixture ledger passes it, and one seeded corruption per
invariant (`test/fixtures/checker.fixture.ts`) must each be caught. Its S6 is `LIVE_CASES`, the suite
and the checker with the byte scan against the disk store, which LV-11's CI-11a runs through the live
hook; offline, S6 stays not-run.

`test/nft2.ts` is NFT-2's append and replay benchmark (REQ-RUN-249): R2's seeded 200-step workload
written through the ledger into a fresh SQLite store per replicate, at the default durability, each
commit group timed from the encoding of its content to the commit's return, then one replay. It
records one warm-up replicate apart and five samples as the timing record `@heniochos/testkit`
defines, and `judgeNft2` sets it against the targets: commit-group p50 at most 1 ms and p99 at most
5 ms, and the replay's median at most 50 ms. A miss holds the performance claim and is never
reported as a pass.

## Example

`examples/ledger/registry.ts` registers a loop's own kinds and commits each of the loop's groups
through a run writer over the memory store; when the loop ends it runs `examples/ledger/waits.ts`, the
kernel-free adoption of the persisted wait (a timer recorded, read back by a fresh reader and resumed
once by the sweep). The ledger's kit is `test/kit.ts`; its S2 adoption runs the wait seams and its S3
stage `WAIT_CASES` (`test/wait-cases.ts`); it runs the suite over
both stores, and the SQLite migration gate.
