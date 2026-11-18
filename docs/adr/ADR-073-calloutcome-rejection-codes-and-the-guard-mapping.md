# ADR-073: `CallOutcome`, its rejection codes and the guard mapping

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** SD-178 (REQ-KRN-414 and REQ-KRN-415 are read; their acceptance is `tools`' and the kernel's)
- **Spec:** §9.6; K3 §4.4–§4.5; K1 §5.5 rule 8

## Context

Every proposed call yields exactly one recorded outcome, and K1's loop-shape guards count those outcomes. If `tools`, the kernel and `budget` each declared the outcome, they would drift apart.

## Decision

- **`CallOutcome`** (`heniochos/call-outcome@1`, `./harness`) is K3's seven kinds: `rejected`, `denied`, `ok`, `tool_error`, `timeout`, `cancelled` and `unknown`.
  - A rejection is one of `CALL_REJECTIONS` (`truncated_arguments`, `unknown_tool`, `unparseable`, `invalid_arguments`), with at most five `ArgError` records.
  - `tool_error` takes the closed `ToolErrorClass` (seven values, none `_`-prefixed).
  - `timeout` and `cancelled` carry the stop kind.
  - Each outcome names its `tool`, which keys the identical-error guard; it is optional only on a rejection.
  - A result is a `LabeledRef` and an error message a content reference, so no tool text sits in plaintext metadata.
- **The mapping** is data. `CALL_OUTCOME_GUARDS` gives each kind the counters it counts toward and the ones it resets (only `ok` resets), as K3 §4.5's table states. `REJECTION_GUARDS` maps each rejection code to exactly one counter, `maxConsecutiveMalformed`. The counters are `GUARD_COUNTERS` (`./run`), which name the envelope's guard thresholds.

## Consequences

- T68 and T69 produce outcomes, and T51 and T64 count them by the table. Because the counters are ledger-derivable, a resume recounts the same values.
- A new kind or code changes the closed set, so it is a breaking `contracts` change.

## Alternatives considered

- **A pure `guardEffect(outcome)` function.** The table states the same thing with less code, and a consumer folds it.
- **A free-text tool message** (K3's `message: string`). This would leave tool output unencrypted in ledger metadata.

## Revisit trigger

A C1 tool family needs an outcome kind or error class, or K1 adds a guard counter.
