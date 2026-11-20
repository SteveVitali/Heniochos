# ADR-244: SD-186, the ledger invariant checker, its invariant set and the captured-content byte scan

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T72
- **Requirement ids:** none of its own (SD-186; gap MAP-LEGS item 5); the invariants are taken from REQ-RUN-100, REQ-RUN-103, REQ-RUN-200, REQ-RUN-202, REQ-RUN-210, REQ-RUN-214, REQ-RUN-219 and REQ-RUN-230; the scan serves REQ-RUN-220 (D-T33-1)
- **Spec:** §5.1 (the `ledger` part); T72 deliverable 4 and AC4, AC6; R2:961–992

## Context

T100's leg harness and every leg ticket (T101–T107, T115–T121) need one checker over a store's records and one byte scan over its files, each reporting locations only. The decomposition moved both out of LEG-0 into the ledger suite (confirmation revision 8) and asked that the invariant set be defined row by row from cited spec rows, built on T24's `verify` and T20's oracles. The checker reads committed records, so it must work over any `StoreAdapter`, including a third party's, and it must agree with `verify` on the chain. `ledger` has only `contracts` as a runtime edge, and `testkit` only as a dev edge, so the checker cannot import T20's oracle types.

## Decision

- **Placement.** `checkLedger(store, { registry })` and `LEDGER_INVARIANTS` are in `packages/ledger/src/invariants.ts`, on the root entry, over `StoreAdapter` and the kind registry. `scanStoreFiles(files, captured)`, `storeFiles(path, role)`, `STORE_FILE_KINDS` and `SCAN_FINDING_LIMIT` are in `src/scan.ts`, re-exported from `@heniochos/ledger/sqlite`, the one subpath that may load file-system built-ins.
- **The invariant set.** Each invariant is the rule its row states, read back from committed records:

  | id | source row | the rule over committed records |
  |---|---|---|
  | `positions-dense` | REQ-RUN-100 | positions run 1 to the head with no gap or repeat (`verifyChain`'s `position_gap`) |
  | `chain-links` | REQ-RUN-230 | each `previous` is the prior hash, each hash recomputes, the stored head is the last record (`verifyChain`'s other reasons) |
  | `record-on-its-stream` | REQ-RUN-200 | a record's `stream` is the stream that holds it, so (stream, seq) is its identity |
  | `header-order` | REQ-RUN-202 | a run's first commit group passes `headerOrderBreak`, and no later group holds a header kind |
  | `terminal-last` | REQ-RUN-214 | no record follows a run's terminal lifecycle event |
  | `intent-unique` | REQ-RUN-103 | an intent kind is unique per run, correlation id and kind |
  | `maintenance-on-system-stream` | REQ-RUN-214 | maintenance kinds (`SYSTEM_KINDS`) are on the system stream, which holds nothing else |
  | `metadata-only` | REQ-RUN-210 | `checkMetadataBody` over each body with its kind's slots and positions finds nothing inline |
  | `content-resolves` | REQ-RUN-219 | each keyed reference into this store names a committed blob, or a removal `foldSystem` records |

- **Report.** A violation carries its invariant, its source row, the stream key, a position and a snake_case reason, never a value. The two chain invariants are `verifyChain`'s result, so the checker and `verify` cannot disagree.
- **T20's oracles.** The ledger kit uses the checker as the oracle of its required mutants (`MutantSuite`, `runMutants`): the clean fixture ledger (`test/fixtures/checker.fixture.ts`) passes it, and each of nine seeded corruptions, one per invariant, must be killed. The package tests hold each corruption to exactly one violation, named for its invariant and row, on the memory and SQLite stores, and an at-rest change to a SQLite file to the two violations it causes.
- **The scan.** It reads each file whole and reports every offset where a supplied plaintext occurs, by path, kind (`database`, `wal`, `shm`, `journal`), role (`ledger` or `projection`) and item index, keeping at most `SCAN_FINDING_LIMIT` per file and item and saying when it truncated. An empty item is refused, because it matches everywhere.

## Consequences

- Every leg runs one checker and one scan, and T100's harness consumes them without redefining the set. A new invariant is a new row in this table, in a new ADR.
- The checker skips the metadata check for a kind its registry does not hold, so a leg passes the registry its run used.
- `content-resolves` covers every reference to this store's content, while the append-time rule (ADR-245) covers only the writer's own erasure scope: a dangling reference into another scope is the checker's to report.
- The scan finds plaintext only as the caller's bytes; an encoding the caller does not supply (another character set, compression) is not searched.

## Alternatives considered

- **The checker in `testkit`.** It would import T20's types directly, but `testkit` has no `ledger` edge, so it could not read a store or call `verifyChain`, and a second chain verifier would follow.
- **One violation per invariant per store.** Reporting the first only would hide a second corruption; each occurrence is reported, and the seeded fixtures make exactly one.
- **The scan on the root entry.** It would load `node:fs` from the runtime-neutral root, which the package page excludes.

## Revisit trigger

A leg ticket finds a property of committed records that a row states and no invariant checks; a store tier with files other than SQLite's (C1's Postgres or an object store) needs a scan; or T100 needs the report in T17's evidence vocabulary rather than its own.
