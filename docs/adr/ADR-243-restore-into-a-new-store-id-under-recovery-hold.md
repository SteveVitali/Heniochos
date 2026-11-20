# ADR-243: Restore into a new StoreId under recovery hold, and store-bound projection cursors

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T71
- **Requirement ids:** REQ-ARCH-928, REQ-PLAT-306; gap MAP-F R-2 (REQ-ARCH-928 re-sized into T71); REQ-SEC-707's restore path (D-T70-9)
- **Spec:** §4.1, §5.1 (Restore), §13.4 (Restore); X3:1674; L5:484 and L5 §4.3's operation table; FND-U4-009

## Context

A restored store must mint a new StoreId and start in recovery hold, and every cursor read from another store must resync before replay. L5's table keeps the recovered runs' ids, positions and head hashes at the backup's head and records `restoredFrom`. Each record's chain link covers its `stream`, and the stream names its store scope, so a recovered record cannot be rewritten into the new StoreId without breaking its chain. The SQLite store keys streams without their scope and reads each record back with the stream as first written. Its schema is a numbered migration list, and a new file starts at step 1. Projection cursors were keyed by run id only. Leaving the hold is T84's governance policy (REQ-PLAT-514; a recorded operator release after reconciliation).

## Decision

- **`restoreSqliteStore({ backup, path, scope })`.** It refuses a target that exists (`restore_target_exists`) and a scope that changes the deployment or tenant or keeps the StoreId (`restore_scope_invalid`). It copies the backup with `VACUUM INTO` into a temporary file and rebinds every table's `(tenant, store)` qualifier to the new StoreId in one transaction with deferred foreign keys. Only then does it rename the file into place, so a crash at any step leaves no store at the target.
- **Recovered records keep their bytes.** Each recovered stream still names its origin store, so its records, positions and head hashes are the backup's. `verify` anchors a stream at the genesis of the stream as first written, so a recovered chain verifies under the new StoreId.
- **The recovery hold is the data.** A SQLite store that holds a stream first written under another StoreId is restored (`restoredFrom`). Its descriptor reports `recoveryHold: true`, and every commit and lease renewal is refused `recovery_hold`, so no run starts, resumes or appends. An intact restart reopens the same file under the same scope, keeps the StoreId and holds nothing. No schema step is added.
- **Cursors name their store.** `ProjectionStore` gains `bound` and `bind`. A projector binds its projection to the reader's `StoreScope` at its first catch-up. Over another store, a restored one included, it refuses `store_changed`, and `rebuild` resyncs it from empty under the new store.

## Consequences

- **REQ-SEC-707's restore path (D-T70-9).** A restore carries every record byte for byte, flow and provenance records included, under a new store generation, in one atomic file publication. The live leg stays LV-08's.
- **For T84 (D-T71-7).** Leaving the hold needs a recorded release, which this store refuses while held. T84 adds that one exempt path. The restored store's own new streams must not share a key with a recovered stream: the SQLite store keys a stream by its scope-free key, so the system stream is the first collision. T84 owns that choice too: a key that names the origin store for recovered streams, or a schema step.
- **The memory store** has no restart or backup, so restore is SQLite's at C0.
- **For REC.2.** The hold is derived from the recovered streams, not from a stored flag, and `restoredFrom` lists origin StoreIds rather than one record.

## Alternatives considered

- **Rewrite each recovered record into the new scope.** Rejected. Every hash and every reference to it would change, which L5 rules out.
- **Keep the StoreId and raise `storeEpoch`.** Rejected. REQ-ARCH-928 asks for a new StoreId, and the epoch qualifies the records as well.
- **Persist the hold as a column (schema step 2).** Rejected for C0. A new file starts at step 1 and later steps run only under `migrate`, so every fresh store would need a migration first.
- **Hold through the maintenance fence.** Rejected. `migrate` resumes a fence it finds taken and would release the hold.

## Revisit trigger

T84 records the release, a C1 store tier (Postgres) restores, or a clone or destination-tier creation (REQ-PLAT-306's C1 slice) lands.
