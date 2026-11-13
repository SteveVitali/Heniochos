# ADR-111: The store adapter, its streams, the one-transaction commit and the `StoreProfile` refusal

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T23
- **Requirement ids:** REQ-ARCH-902, REQ-ARCH-903, REQ-POS-903, REQ-RUN-100, REQ-RUN-101, REQ-RUN-103, REQ-RUN-203, REQ-POS-801, REQ-POS-900 (SD-057)
- **Spec:** §2.5, §2.6 (D1), §2.9, §5.1; R2 §3.3–§3.8; X3 §5.1; ADR-050, ADR-103, ADR-104

## Context

T9 declared the run seams in `contracts`: `EventSink`, `RunWriter`, `LedgerReader`, `RunLease` and `StoreProfile`, with `StoreCapabilities`, `StoreDescriptor`, `FeatureRequirement` and `StoreAdmission` (ADR-050). The contract asks `ledger` for the write and read contract over a store adapter that no database shapes. T24's SQLite store and later stores plug in behind it. One transaction must be able to span the run, control and recovery streams of one `StoreScope`, so the atomic commits of §2.6 hold: approval stages, receipt plus mutation, the unique (effect, attempt, round) marker, and usage cursor plus account delta. A feature whose capability the store lacks must be refused with a typed reason.

## Decision

- **The `Ledger` seam.** U1 §3.5 and ADR-022 home R2's `Ledger` in `contracts/run`, and no part may redeclare a seam name. So `contracts/run` declares `Ledger`: `StoreProfile`, with `reader: LedgerReader` and `createRun(header, producers, evidence?)` returning the run's `RunWriter` or the header's `AppendError`, as a `Result`. Its `RunHeader` record has a source, `heniochos/run-header@1` (ADR-112). `contracts`' seam-module test now admits T2's result convention beside its call and stream conventions. The ledger's `RunLedger` extends the seam with its registry, `transact` and `onCommit`, and its writers are `LedgerWriter`, a `RunWriter` with `tryAppend`. T25 adds the lease to the seam.
- **The adapter is dumb; the ledger is not.** `StoreAdapter` holds one scope's streams and offers `describe`, `state`, `read`, `intent`, `blob`, `commit` and `raiseFence`, with no update or delete. The ledger validates, attributes, positions and chains every record, and hands the adapter finished `EventEnvelope`s.
- **The transaction.** The store is the one place the fence, the head and a closed run are checked, atomically with the write; the ledger does no racy pre-check. `commit({ commit, writes, blobs })` checks each write in order: a stream fence above the write's is `superseded`, a closed stream is `closed`, a head other than `expected` is `conflict`, and an intent key already held is `intent_duplicate`. Then it writes every record and blob, or, on any failure, none. The CAS on (fence, expected head) allocates the positions. The ledger positions a group after the writer's head, and the store refuses it unless that head is still current, so positions are dense and gap-free, and a refused or failed group allocates none. Blobs travel in the same request (REQ-RUN-203). The content store that produces them is T33's.
- **Streams.** A `StreamRef` (T3) is a run, control or recovery stream. `streamKey` keys it within its scope, and `emptyHead` gives every store the same genesis head. `transact(groups, context)` commits groups to several streams of one scope in one transaction. It refuses a stream of another scope (`envelope_invalid`, `scope_mismatch`), a stream named twice, and more than one group on a store without `multiStreamAtomicCommit`. A kind is accepted only on the streams its registry entry lists. A recovery stream takes facts only when its subject's committed terminal event is the exact one its `RecoveryRef` binds (`ref_unresolved` otherwise): a terminal subject never receives later facts (§2.5 invariant 4).
- **`StoreProfile`.** `describe()` returns the adapter's descriptor. `admit({ feature, needs })` refuses with `store_capability_missing`, naming every absent capability, and never weakens the feature.
- **The fence.** Every writer starts at fence 1, and every append carries it to the store. `raiseFence(stream, expected)` is the CAS takeover primitive. When to take over, and `ledger.run.resumed`, are T25's.
  - `createLedger` refuses at start a store whose capabilities do not declare `atomicFencedAppend: true`. It refuses with `fence_unavailable` when `workers` is above 1 (REQ-POS-903: refuse rather than run unfenced), and with `store_unfenced` otherwise. REQ-RUN-101 makes the fence part of every append, and R1 says it must be on by default, "not optional". So no configuration turns it off, and one worker on an unfenced store is refused too. That is stricter than REQ-POS-903's multi-worker clause, never weaker.
  - `fencingKey({ run, step, attempt })` derives a duplicate-execution key from ledger identity. It refuses any other member, such as a transport message id, and a run id that is not a ledger UUIDv7.
- **Intents** (REQ-RUN-103). The `contracts` envelope has no correlation member, and T21 reads a body's `correlationId` as a join key (ADR-104). So an intent kind (`intent: true`) names its correlation id in its body's `correlationId`, and an intent without one is refused. Its uniqueness key is (kind, correlation id) on its run's stream, so the key is unique per (run, correlation id, kind). A duplicate in one group, or against a committed intent, is refused `intent_duplicate` and writes nothing. `reader.intent(run, kind, correlationId)` returns the one committed event. The unique effect slot, the dispatch marker per (effect, attempt, round), is this mechanism under the marker's kind.
- **Producers.** A draft is appended under the producer of its kind's owner part among the writer's `producers`, else under a hand-rolled loop's `_<owner>` producer, else under the first producer, which T21's validation then refuses `owner_mismatch` (ADR-103). Each draft of a mixed group is validated against its own producer.
- **Writers and errors.** A writer serializes its own appends, each positioned after the last committed head. `tryAppend` returns `Result<AppendReceipt, AppendError>`. `append`, the `EventSink` seam, rejects with `AppendFailed`, a `HeniochosError` coded `ledger/<code or reason>` that carries the typed error, retryable only when the store is `unavailable`. That settles how a writer surfaces an `AppendError`, which ADR-104 left to this ticket.
- **Visibility.** `onCommit` listeners run after the commit returns, and a listener's throw never affects it. A wake-up carries the stream and head only: transport messages are wake-ups, never facts (REQ-POS-900). Records are cloned and deep-frozen when built, so a reader cannot alter what the store holds.
- **Journal limits.** Groups are held to the store's `JournalLimits` (X1 §13.1): events per group, metadata bytes per group, and bytes per record.
- **The memory store.** `createMemoryStore({ scope, limits })` provides every C0 capability. It checks every write before staging anything, and stages before any record is visible. Its `fault` hook fails a transaction at any write point, and the store is then left unchanged. It declares durability `memory`: `contracts`' durability modes named only disk modes, so `heniochos/store-capabilities@1` gains `memory` under the same id. A store never claims a mode it lacks.
- **The chain value.** Each record's `hash` is the digest of the record without it, chained through `previous` from the stream's genesis head. The chain format and `verify` are T24's (SD-059), and refine this in the ledger, so every store keeps the same chain.

## Consequences

- T24's SQLite store implements `StoreAdapter`: its `commit` is one SQLite transaction with the same checks, and it passes `ledgerConformance` (ADR-113).
- T57, T58, T36 and T37 commit their atomic pairs through `transact` on one scope, with no cross-store primitive at C0 (Q22-5 A).
- `contracts` moves to 0.8.0 with this ticket's schema changes (ADR-112), and every `contracts` peer range to `^0.8.0`.

## Alternatives considered

- **Positions assigned by the store.** The ledger could not chain or bound a record before commit, and two stores could disagree on the chain.
- **An off switch for the fence on a single-worker store.** R1 and REQ-RUN-101 make the fence non-optional.
- **A separate intent index outside the commit.** Uniqueness would not be atomic with the append, and concurrent intents could both commit.
- **Throwing `RefusedError` from `append`.** That class is for construction refusals (ADR-013). An append's failure carries its own typed `AppendError`.

## Revisit trigger

- T24 or a later store cannot provide the transaction's check order.
- T25's takeover needs a store primitive beyond `raiseFence`.
- An intent kind needs a correlation key that is not a body member.
- A deployment needs a single worker on a store without an atomic fence.
