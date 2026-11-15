# ADR-152: The ledger-backed journal over `contracts/run` seams, and where its tests run

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T36
- **Requirement ids:** REQ-OBS-306, REQ-OBS-308, REQ-OBS-322 (the journal they write through); gap MAP-RUN G-12 (class 2)
- **Spec:** §2.6 (every durable record in one stream of one StoreScope; D1 holds the run and control streams); §5.3 (an injected journal and meter, standalone); `package-graph.csv` (`budget` depends on `contracts` only); ADR-048 (SD-080's store exception), ADR-111 (one transaction across a scope's streams), ADR-103 (producers append their own kinds); precedents D-T28-3, the erasure test hosted in `ledger` (T30) and ADR-145

## Context

The journal has to be durable on the run's own store, never a second source of truth, and write only the accounting control stream. `budget` depends on `contracts` alone, so it cannot import `ledger`. The `contracts/run` seams are `Ledger`, `RunWriter`, `EventSink`, `LedgerReader` and `StoreProfile`:

- `EventSink` appends one commit group to one stream.
- `LedgerReader` reads only run streams and states its scope.
- `StoreProfile` states the store's capabilities and journal limits.
- The multi-stream transaction (`transact`) and the control-stream reader are the `ledger` part's own, not seams.

## Decision

1. **The adapter is in `budget` and takes seams only.** `createLedgerJournal({ stream }, { sink, store, reader, history? })`:
   - `sink` is an `EventSink` that the composer binds to the run store's accounting control stream;
   - `store` is the `StoreProfile` (a `Ledger` is one);
   - `reader` is the run store's `LedgerReader`;
   - `history` holds the stream's committed records, for a process that takes the journal over.

   It never imports `ledger`.
2. **Construction refusals:**
   - `journal_stream_invalid`, for a stream that is not an accounting control stream in the reader's scope;
   - `journal_cas_unavailable`, for a store without `conditionalControlAppend` and `atomicFencedAppend`;
   - `journal_history_invalid`, for a history that is not the stream's own `budget` records from position 1 in order.
3. **One record per transaction.** Each journal transaction is one commit group of one record. The account-revision check and the append run one at a time in the process. The composer's sink must condition each append on the head it last saw. A commit that lands anywhere but the next position means another writer reached the stream. The journal keeps the entry and fails every later transaction `journal_diverged`, and the meter reports those outcomes `unknown`. A failed append, a `HeniochosError`, is `failed`, which the meter also reports `unknown` (looked up, never repeated as a second charge).
4. **The same transaction as the run records.** The journal writes only the accounting stream. Each record holds its cursor, its source range and its balance transfer, so the account step commits as one record in D1. When a caller must commit run records in the same transaction (the guard's `budget.reservation.made`, T43 and T64), the composer's sink joins them in its multi-stream transaction (ADR-111). The suite shows this: the run record and the accounting record share one commit id, and a failed joint commit writes neither stream.
5. **Capabilities from the store.** `durable` is the store's `durableCommit`, and `limits` is the store's journal limits. `fencedCAS` and `atomicCursorAndBalance` are true. `atomicTransfer` and `postTerminalEvidence` are false at C0.
6. **Where the tests run.** The ledger-backed tests are in `packages/budget/test/ledger-journal.test.ts`. They run the same parity cases as the memory journal (`journalCases` in `test/cases.ts`) over `@heniochos/ledger`'s memory and SQLite stores. `budget` takes the ledger as a devDependency, which SD-080 allows a budget suite (ADR-048); it is not a graph edge. The kit's module-load probe admits graph edges only, so these cases stay out of the kit (as for effects, D-T28-3). The memory-journal cases (`METER_CASES`) are for T43's kit (D-T36-1).

## Consequences

- The journal reads its own stream only through the `history` handed to it, because no `contracts` seam reads a control stream. A takeover process reads the stream with its store's reader (in the composition) and passes the records in.
- The joint commit with run records depends on the composer's sink. The journal cannot verify that a sink conditions on its head. It detects a misplaced commit and stops, and the suite exercises both a conditioned sink (the stale append is refused) and an unconditioned one (`journal_diverged`).
- T94's composition writes the production sink over the ledger's `transact`. Its live leg is T105's (LV-10) and T103's (LV-02).

## Alternatives considered

- **Add a multi-stream `transact` and a control-stream read to `contracts/run`.** A breaking seam change with every fake and the ledger to follow. Not needed for one-record transactions, and outside the coordinator's rule for this ticket (the existing seams only).
- **Put the adapter in `ledger`.** It would make `ledger` know `budget`'s kinds and bodies, against ADR-103's one producer per kind, and would not give a foreign store the adapter.
- **Write budget records on the run stream.** Refused: the contract puts the journal on the accounting control stream, and a run stream closes at its terminal event.
- **Run the ledger cases in the kit.** Refused: the module-load probe fails a non-graph package (`undeclared-part-loaded`).

## Revisit trigger

A `contracts/run` seam for multi-stream commit or control-stream reads landing (T94 or an X3 amendment). A second durable journal (Postgres, C1) joining the parity suite. A composition that needs the journal to commit run-stream records itself.
