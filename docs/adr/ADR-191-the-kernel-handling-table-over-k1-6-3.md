# ADR-191: The kernel's handling table over K1 §6.3, its fact classes and the default row

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T51
- **Requirement ids:** REQ-KRN-105, REQ-KRN-103, REQ-KRN-104, REQ-KRN-102, REQ-POS-201, REQ-POS-1300, REQ-SCOPE-303 (SD-126)
- **Spec:** §9.6; K1 §3.6, §6.1–§6.3, §7.3

## Context

SD-126 is this ticket's: the exhaustive table over every fact class the kernel can observe. K1 §6.3 lists 41 rows and a default row D, and REQ-KRN-105 requires that an unmapped fact end the run `failed/internal` with the fact class recorded, never `completed`. The terminal outcome type, its reasons and its causes are T13's (`heniochos/terminal-outcome@1`). At C0 the kernel core binds no validator, context assembler, tool runtime, sandbox or child spawner, so many rows' facts cannot occur yet, but the table must still map them, because T64, T65 and T78 wire those parts onto the same table.

## Decision

- **One table, as data.** `HANDLING` in `packages/kernel/src/table.ts` has one entry per fact class, named `<source>.<fact>` (`model.stop.max_tokens`, `strategy.give_up`, `seam.fault`, `ledger.append_failed`, …). Each entry names its K1 §6.3 rows and either a transition (`decide`, `step`, `dispatch`, `validate`, `compact`, `truncate`, `retry`, `finish`, `close_turn`, `continue`, `await_decision`, `driver_stop`, `outcome`) or a complete terminal outcome with its reason and cause. Every row 1–41 is covered by at least one class. `outcome` is for facts that carry their own outcome: a guard's stop (rows 15–17), a cancellation (35, 38), a verification pass (18) and the event ceiling (33).
- **The default row.** `handle(fact)` returns the class's entry, or `failed/internal` with cause `unknown` and the fact class as `errorClass` (row D). The loop routes its own contract breaks of an injected part through the default row on purpose, so they are recorded by class and never guessed: a model stream with no terminal event (`model.stream_unterminated`), a usage record without a closed purpose tag (`model.usage_untagged`), a model-plane record builder that refuses (`model.record_refused`), a tool dispatch that throws or returns the wrong number of outcomes, and a guard verdict the loop does not drive (`guard.wait`). A model stream that throws is closed as a non-retryable `unknown` model error (row 7) and recorded through the model plane's builder, so the call's record is closed.
- **Classifiers.** `stopFact`, `errorFact` and `directiveFact` map each closed vocabulary onto classes. `end_turn` and `stop_sequence` go to the strategy (row 1), `tool_use` too (row 2), `max_tokens` truncates (row 3), `refusal` and `content_filter` are `refused/model_refusal` (row 4), and `context_window_exceeded` is the overflow row (8). `paused`, `compaction` and `error` are in K4's closed set but have no C0 path, so they end `failed/internal` with `errorClass: unsupported_stop_reason` rather than being read as an end of turn (row 5). A model error is retryable only when the envelope's `RetryPolicy` lists its class (row 6), `context_overflow` is row 8, and every other class is row 7.
- **Turn outcomes.** Each turn closes with exactly one `ledger.turn.closed`: `run_ended` when the run ends inside it, `idle` or `awaiting_input` when the strategy yields and the host's `finishTurn` continues. `maxTokensHit` is set by a truncated step and never cleared within the turn.
- **Driver stops.** A refused or lost append (row 30) and a process loss (row 41) leave the run suspended, never terminal. The kernel's exit reports `suspended` with the `DriverStop` and the `AppendError`, and `RunHandle.done` stays pending.
- **SR-11 record (REQ-POS-201 → REQ-KRN-104).** REQ-POS-201 names turn outcomes `completed`, `blocked`, `max-tokens`, `aborted` and `error`. Design governs: the turn outcome is REQ-KRN-104's `TurnOutcome` (`idle`, `awaiting_input`, `awaiting_decision`, `suspended`, `run_ended`) with the sticky `maxTokensHit` flag. K1 §6.4 maps `blocked` to `awaiting_decision`, `max-tokens` to the flag, `aborted` to the run's `cancelled`, and `error` to the run's `failed/*`. The superseded clause is REQ-POS-201's `blocked` and `aborted` names; the manifest's SR-11 records list it.

## Consequences

- AC3's generated test enumerates `FACT_CLASSES` and checks each row's mapping against the terminal-outcome schema, the closed run-outcome and cause sets, and K1's row numbers. A second test feeds every `STOP_REASONS`, `MODEL_ERROR_CLASSES` and directive kind through the classifiers.
- Rows whose parts are not bound at C0 (verification 18–19, authority 20–22, sandbox 23–26, effects 27, coordination 37–39) are mapped but not driven here. Their facts first reach the loop in T64, T65, T78 and T89, which use the same table.
- A strategy directive that needs an unbound part (`validate`, `compact`, a `judge` step without a judge guard, a dispatch without a tool dispatch) is not admissible with the bound parts: `failed/strategy_invalid_directive` (row 13).

## Alternatives considered

- **A `switch` in the loop.** It cannot be enumerated by a test, and an unhandled branch could fall through.
- **`failed/model_error` for a contract break of the model client.** It would misattribute the cause to the provider. The default row records the class instead.
- **Reading `paused` as an end of turn.** K1 row 5 forbids reading an unknown or unsupported stop as an end of turn.

## Revisit trigger

- A C1 path for `paused` or provider-native compaction lands (REQ-KRN-522).
- T64, T65, T78 or T89 needs a fact class or a transition the table lacks.
- K1 or REQ-KRN-105 revises the fact classes.
