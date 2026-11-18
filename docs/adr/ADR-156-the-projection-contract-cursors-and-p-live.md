# ADR-156: The projection contract, per-run cursors and P-live

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T38
- **Requirement ids:** REQ-RUN-109, REQ-RUN-240, REQ-RUN-241, REQ-RUN-242, REQ-POS-1007 (shared decision SD-069; consumed by T41, T52, T71, T78, T92, T110)
- **Spec:** §5.1; §2.6 (derived projections with declared lag and loss); R2 §6.2–§6.5; R1:848; R2:997–999

## Context

The ledger orders events within a run only, and every view other than the ledger is a projection with declared lag and loss. The reducers come from several parts. P-transcript is `context`'s (T52), P-replay the kernel's (T78), and P-eval `evals`'. Each of those parts depends on `contracts` alone. R2 §6.2 sketches `Projection<Row>` with `sources`, `drops`, `maxLagMs` and a pure `apply`, and puts `proj_search` in the store's own database.

## Decision

- **The contract is a `contracts/run` seam.** `Projection<Row>` holds a declaration and a pure `apply(event, current)`, with an optional `key(event)` for step or trial rows. The declaration is a sourced record, `heniochos/projection-declaration@1`. It states the sources, the dropped envelope fields, `maxLagMs`, the row keying and when the projection updates. Every runner applies an event through the one `projectEvent`, which filters by source and removes the declared drops before the reducer sees the event. `Projection` has a seam home, so no part declares one of its own.
- **Feed items are wake-ups.** A projector (`ledger`'s `createProjector`) reads each run's committed events after its cursor, through `LedgerReader`, and applies them in position order. `consume(feed)` uses each item only for its run and position, and `follow(ledger)` uses the commit wake-up. So redelivery, reordering and made-up items change nothing. The projector has no method that takes a row, so no part or participant writes a projection.
- **The store is the idempotency authority.** One atomic step of a `ProjectionStore` moves a run's cursor and its changed rows, each keyed by (run, key) with the position that changed it. A step at or below the run's cursor is ignored. A projector that finds a position already applied by another projector reloads that store's rows. Rows are canonical JSON in every store.
- **Rebuild, never migrate.** Rows of another schema version are refused `projection_rebuild_required` until rebuilt. `assertRebuildEqualsIncremental` catches the maintained projector up and compares each run's rows and applied positions with a rebuild from empty, throwing `rebuild_mismatch`.
- **The durable store is a separate file.** `openSqliteProjectionStore` keeps rows and cursors in their own SQLite file, under the store's durable settings. It has no schema steps. This deviates from R2's sketch, which puts `proj_search` in the store's database: it keeps the rebuild-only projection tables out of T25's numbered, fenced migration list.
- **P-search, C0 slice.** It reads the run stream's lifecycle, model-call and effect kinds and the terminal outcome, one row per run. Budget totals are on the accounting control stream, which `budget`'s projection reads (T36). Token usage rides `model.call.*` by reference, so P-search counts calls and reads no content.
- **P-live.** It delivers a committed event only after the commit returns, read through the reader after the commit wake-up. A view resumed from a position gets the committed events after it, and nothing else. `publish` takes only a kind the registry declares ephemeral, tags it with the committed position it follows, delivers it after that event, and keeps it nowhere.
- **Where the cases run.** The rebuild and redelivery cases read through `LedgerReader`, not the store adapter, so they are not store-level. They run in `ledger`'s package suite on the memory and SQLite stores, with both projection stores, not in `ledgerConformance`. The ledger kit's cases wait in `test/projection-cases.ts` for T72.

## Consequences

- T52, T78 and T92 implement reducers against `contracts` alone, and run them through `ledger`'s runner, or fold on demand with `projectEvent`.
- A view never needs the writer. A projector restarted from its durable cursor continues exactly where it stopped.
- `contracts` moves to 0.19.0 and every peer range to `^0.19.0`. `ledger` moves to 0.6.0.
- Declared lags (P-search 1000 ms, P-live 100 ms on the local tier) are claims the live legs measure. No test asserts a duration.

## Alternatives considered

- **Apply the feed item itself, ordered by a buffer.** Rejected: it makes the transport a holder of facts, which REQ-POS-900 rules out, and lets a made-up item into a row.
- **Projection tables as a store migration step.** Rejected for C0: a rebuild-only view would need the maintenance fence to change shape.
- **A `Projection` type in `ledger`.** Rejected: `context`, the kernel and `evals` have no `ledger` edge.

## Revisit trigger

C1's Postgres tier (P-live by `NOTIFY` and a cursor read, `proj_search` in the server database), or a measured lag above a declared `maxLagMs`.
