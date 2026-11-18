# ADR-071: Loop-control and terminal-outcome types

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** SD-042 (no REQ id of its own; consumed by T43, T51, T64, T65, T78, T86 to T88, T94)
- **Spec:** §9.6; Appendix D.2 (`run.*`, `turn.outcome@1`); K1 §3.3, §4.3, §6.1–§6.2; X1 §8

## Context

The kernel, the strategies and the evaluators must agree on what a strategy decides, how a turn and a run end, and why, without importing one another. K1 sketches these with `_`-prefixed extension values, but the registry admits exact entries only, and `reserved-values.csv` holds each domain closed. T5 already declares REQ-ARCH-122's five run outcomes (`heniochos/run-outcome@1`); `run.terminal@1` must be typed over them, never redeclared.

## Decision

- **Domains.** `RUN_CAUSES`, `RUN_COMPLETED_REASONS`, `RUN_FAILED_REASONS`, `RUN_REFUSAL_REASONS`, `DRIVER_STOPS` and `TURN_OUTCOMES` (`./run`) each equal their registered domain, with a schema each (`heniochos/run-cause@1`, `run-completed-reason@1`, `run-failed-reason@1`, `run-refusal-reason@1`, `driver-stop@1`, `turn-outcome-kind@1`). No `_`-prefixed value is a member at C0.
- **`TerminalOutcome`** (`heniochos/terminal-outcome@1`) is K1 §6.1's union. Its kinds are T5's `RUN_OUTCOMES`, imported, and its branches are keyed by them, so the source spells no outcome. A required verification has passed (REQ-KRN-132). A failure's cause is never `operator`, and a cancel's always is. A cancel's reason is captured content, by reference: K1's free-text reason would sit in plaintext metadata. Budget amounts are a count, or T10's `Decimal` for money. `seam` uses T12's slot-key grammar.
- **`TurnOutcome`** carries the kind and the sticky `maxTokensHit`. A driver stop is its own domain and never a terminal outcome.
- **Strategies** (`./harness`). `Directive` holds K1's C0 directives (`model_step`, `dispatch`, `invoke`, `validate`, `compact`, `await_input`, `yield_turn`, `finish`, `give_up`). `give_up` carries T5's `Reason`, and `compact` has K2's `implicit` flag. `StrategyBinding` holds the component kind, version and knob values. The `ControlStrategy` data is `StrategyDeclaration` (`heniochos/control-strategy@1`), and the interface `ControlStrategy<S>` adds `init`, `decide` and `reduce` over `StrategyContext`, `Observation` and `EventEnvelope`. This is ADR-064's form for `Assembly`: an interface over sourced records. K1's requirement value `any` is spelled `non-exec`, because `any` cannot appear in the generated types (the T11 generation guard).

## Consequences

- T86 and the evaluators read the cause from the record alone. T64 and T65 build outcomes from closed values. T51 holds a strategy's binding by its digest.
- An extension value needs a registry entry and a minor-position `contracts` bump.
- The C1 directives (`exec_code`, `subcall`, `spawn`) and the requirements `codeIsolate`, `subcalls` and `children` are absent until their slice lands.

## Alternatives considered

- **K1's open `_${string}` sets.** These would make each domain differ from its registered domain.
- **A `heniochos/run-terminal@1` set.** This would be a second declaration of T5's outcomes.
- **`ControlStrategy` as one TypeBox source.** A schema cannot state the three functions.

## Revisit trigger

A registry revision adds a value to one of these domains, or a C1 slice adds the directives and requirements it names.
