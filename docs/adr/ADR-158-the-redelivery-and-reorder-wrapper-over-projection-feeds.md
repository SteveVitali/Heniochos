# ADR-158: The redelivery and reorder wrapper over projection feeds

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T38
- **Requirement ids:** REQ-RUN-109, REQ-RUN-240 (their INJ-01a condition) (shared decision SD-187; consumed by T100, T101)
- **Spec:** §5.1; §3.4.2 Amendment 1 (INJ-01a: a fault-injecting delivery wrapper on the P-transcript and projection feeds redelivers and reorders updates across two runs); T28's delivery table (REQ-RUN-312)

## Context

LV-01's INJ-01a needs a public seam that injects redelivery and reordering into the feeds projectors consume, inside composed runs. The injected fault must stay within what the system's delivery contract allows. Under T28's table, `compensable` and `irreversible` effects are dispatched at most once.

## Decision

- **The wrapper.** `perturbFeed(feed, { redeliver, reorderWindow })` in `ledger` delivers a projection feed with the asked faults. `redeliver(event, index)` gives extra deliveries per source item, and each window of `reorderWindow` items is delivered reversed. `ledgerFeed(reader, runs)` gives the source feed, interleaving runs one event at a time.
- **The delivery table.** The wrapper reads each effect's intent as recorded: the plan's delivery is T28's table output. It never redelivers an event of an effect whose recorded plan is `at-most-once`. `ledger` needs no `effects` import for this.
- **What it proves.** A projector takes each item as a wake-up only (ADR-156), so the faulted feed gives the rows of one in-order pass. The tests show this on both stores and across two runs.

## Consequences

- T100 and T101 wrap a composed run's projection feeds with no private hook.
- The wrapper reads the delivery table from the record in source order. A source feed that is itself already reordered could put a marker before its intent. Callers wrap the ledger's own feed.

## Alternatives considered

- **Importing `effects`' `DELIVERY` table.** Rejected: there is no graph edge from `ledger` to `effects`, and the recorded plan is the authority for a recorded effect.
- **A random shuffle.** Rejected: a test or leg names its faults deterministically.

## Revisit trigger

A leg that needs faults on a cross-process feed (C1), or a delivery mode added to T28's table.
