# ADR-116: The SQLite store on `node:sqlite`: open settings, normalized rows, qualifiers and local writers

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T24
- **Requirement ids:** REQ-PLAT-102, REQ-RUN-205, REQ-RUN-209, REQ-PLAT-501, REQ-RUN-246, REQ-PLAT-302 (its C0 slice, Amendment 1 A-02), REQ-RUN-245
- **Spec:** §2.6 (D1 and the separate keystore), §5.1, §8.5, §13.1, §13.4; R2 §3.5, §5.2, §7.5; L1:427; L5:480–481 and §4.1; L6:647; ADR-111, ADR-113, ADR-115

## Context

The C0 local tier is embedded SQLite through `node:sqlite`, behind T23's store adapter, passing the one `ledgerConformance` suite the memory store passes (REQ-RUN-245). The package graph puts it behind the `ledger/sqlite` subpath, with the built-in only, and keeps it out of the root entry. Several local processes may write one store, serialized by SQLite under a bounded busy timeout. Independent homes each keep their own store, and there is no serving daemon at C0 (A-02). The physical rows are normalized (REQ-RUN-209), every table is qualified by tenant and StoreId with enforced foreign keys (REQ-PLAT-501), and the opened settings are recorded on every run (REQ-PLAT-102, REQ-RUN-205).

## Decision

- **The subpath.** `@heniochos/ledger/sqlite` exports `openSqliteStore(config, deps)`, returning a `SqliteStore`: a `StoreAdapter` plus `settings()`, `runMetadata(run)` and `close()`. It also exports `durabilityOf`, `SQLITE_JOURNAL_LIMITS` (equal to the memory store's), `DEFAULT_BUSY_TIMEOUT_MS` (5000) and `SQLITE_SCHEMA_VERSION`. The subpath is the only module that loads a built-in, `node:sqlite`. No native addon and no new dependency.
- **`node:sqlite` on both Node lines.** Neither v24.22.2 nor v26.13.0 needs a flag, and neither emits an experimental warning (probed at the start of this ticket). Their APIs differ: v26 adds the asynchronous `Database` and `Statement` classes and some statement methods. The store uses only `DatabaseSync` and `StatementSync` (`prepare`, `exec`, `get`, `all`, `run`, `isTransaction`, `close`), and the constructor options `timeout` and `enableForeignKeyConstraints`, which both lines share. The SQLite library differs too (3.53.4 on v24, 3.54.0 on v26). That is why each run records `sqlite_version()`.
- **Open.**
  - `PRAGMA journal_mode=WAL`, `synchronous=FULL`, `fullfsync=ON` and `foreign_keys=ON`, then each is read back. `fullfsync` is set on every platform and honoured only by macOS.
  - A read-back without WAL, at `synchronous=OFF`, or without foreign keys is refused at open (`store_settings_unmet`), because no durability mode describes it.
  - `durability: 'process'` opens at `synchronous=NORMAL`. It is refused (`process_durability_not_configured`) unless `config.deployment.processDurability` is true, the deployment's grant.
  - The busy timeout is configuration, from 1 to 60,000 ms.
- **One file is one `StoreScope`.** The `stores` table holds exactly one row: tenant, StoreId, epoch and deployment. Opening the file as any other scope is refused (`store_scope_mismatch`). `PRAGMA user_version` holds the physical schema version, and a newer file is refused (`store_schema_newer`), so migrations stay forward-only (R2 §7.5). The keystore is never in this file (§2.6 D2; T32).
- **Recorded on every run.** When a run stream's first group commits, its `runs` row records the settings read back at that moment: `sqlite_version()`, `journal_mode`, `synchronous`, `fullfsync` and the configured durability. `runMetadata(run)` returns them with the run's constants. A `process` run shows `synchronous: "NORMAL"` and `durability: "process"`.
- **Normalized, lossless rows** (REQ-RUN-209). The tables are `stores`, `producers`, `contexts`, `streams`, `runs`, `events`, `intents` and `blobs`, all `STRICT`.
  - `events` holds per-event fields only: position, kind, schema, commit, time, producer reference, the run-local ordinals, causes, mediation evidence, attributes, the metadata body and the hash. `previous` is derived from the prior row (R2 D2).
  - `runs` holds the run constants: conversation, principal, correlation keys and participant class.
  - Producer identity is a row in `producers`, which `events.producer` references.
  - Durability and retention are the kind registry's, and no table stores them.
  - An event whose conversation or correlation keys are not its run's (any control-stream event, or a run-stream group written under another context) references an interned `contexts` row instead. So the store is lossless, and the reader rebuilds the same logical event envelope the memory store returns, deep-frozen.
- **Qualifiers** (REQ-PLAT-501). Every table's primary key begins with `(tenant, store)`. Every reference is a composite foreign key under them: to `stores`, `streams`, `producers`, `contexts` and `events`. `foreign_keys` is on and read back. A row under another StoreId has no parent, and SQLite rejects it.
- **The transaction.** Each `commit` is one `BEGIN IMMEDIATE` transaction. It runs the memory store's checks in the memory store's order: superseded, closed, conflict on position and hash, and intent duplicate. It calls the fault hook before each blob and record. Then it commits all of it, or rolls back. `raiseFence` is a compare-and-set in its own immediate transaction. The writer fence stays mandatory: the store declares `atomicFencedAppend`, and nothing turns it off.
- **Local writers** (REQ-RUN-246, A-02). Several processes open one file, and `BEGIN IMMEDIATE` takes SQLite's single write lock, so their transactions serialize. A writer that waits past its busy timeout gets `unavailable` with cause `store_busy`, and writes nothing. `raiseFence` throws `ledger/store_busy`, which is retryable. There is no daemon and no socket: each process opens the file.
- **The documented limit.** SQLite has one writer at a time. SQLite's busy handler is not fair, so the tail latency is what a waiting writer pays. The multi-process test records it on every run. The setting is macOS 14.4 arm64, FULL with `fullfsync`, and two writers of 30 three-event groups each (60 appends). Seven runs on 2026-11-13 gave these figures:
  - alone on v26.13.0, at 12:21:58Z: p50 6.3 ms, maximum 268.9 ms;
  - under the parallel matrix on v24.22.2, at 12:33:03Z: p50 8.1 ms, maximum 174.9 ms;
  - under the parallel matrix on v26.13.0, at 12:34:05Z: p50 10.2 ms, maximum 151.9 ms;
  - under the parallel matrix on v24.22.2, at 12:37:21Z: p50 9.1 ms, maximum 275.9 ms;
  - under the parallel matrix on v26.13.0, at 12:38:24Z: p50 8.1 ms, maximum 292.1 ms;
  - under the parallel matrix on v24.22.2, at 12:42:43Z: p50 8.9 ms, maximum 239.0 ms;
  - under the parallel matrix on v26.13.0, at 12:43:46Z: p50 8.0 ms, maximum 169.8 ms.

  One writer on its own home had medians of 8.1 to 10.7 ms and maxima of 11.1 to 72.3 ms. These are fixture figures, not a performance claim (REQ-SCOPE-208). OBS-R2-001 and OBS-R2-002 are the benchmark tickets. Sustained multi-writer load is the server tier's (C1).
- **Fsync per batch** (gap MAP-HAR R-POS206, re-confirmed). One commit group is one SQLite transaction. In WAL mode with `synchronous=FULL`, SQLite syncs the WAL at every transaction commit, and with `fullfsync=ON` on macOS that sync is `F_FULLFSYNC`. So each batch is made durable by its own sync. This meets REQ-POS-206's "fsync per batch"; that row itself is T78's.
- **The kit.** S3 gains the suite over SQLite stores in a temporary directory that the scenario removes. S6 stays blocked. S6 is a live leg against the disk store, which only passes in a live mode and runs through the live hook that the live-leg tickets supply (ADR-101). This contract is offline-only and defines no S6 mode.

## Consequences

- REQ-PLAT-302's C0 slice is SQLite serialization across local processes plus independent homes. The live condition (INJ-02l: a second engine process on the same home, and a resume refused as held) needs T25's lease and the engine. It is owed to T103 and T121.
- A store opened on a network filesystem is not detected. R2 §5.2 rules it out, and the documentation says so.
- The ids of interned rows are allocated inside the write transaction, under the write lock, so they are dense and never race.

## Alternatives considered

- **A native SQLite addon** (better-sqlite3). That is a third-party native dependency, where `node:sqlite` ships with Node (R2 §5.3; REQ-PLAT-102).
- **Denormalized event rows carrying the run constants.** They contradict REQ-RUN-209, and the rows would be larger (R2 F6).
- **Deferred transactions (`BEGIN`).** A read-to-write upgrade can fail with `SQLITE_BUSY` without waiting, so writers would see spurious failures. `IMMEDIATE` takes the lock first and waits under the busy timeout.
- **The async `Database` class.** Only v26 has it.
- **Several scopes in one file.** One file per home is R2 §5.2's layout, and refusing another scope keeps one store's records out of another's.

## Revisit trigger

- `node:sqlite` changes `DatabaseSync` or its options on a supported line, or a line drops it.
- OBS-R2-001 or OBS-R2-002 measure a tail that breaks a C0 target.
- T25's lease or T38's projections need columns this schema lacks, which takes a `user_version` 2 migration.
- The server tier (C1) shares this logical schema and needs another physical layout.
