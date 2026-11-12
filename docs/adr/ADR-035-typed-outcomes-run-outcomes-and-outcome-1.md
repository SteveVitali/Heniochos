# ADR-035: Typed outcomes, run outcomes and outcome@1

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T5
- **Requirement ids:** REQ-ARCH-117, REQ-ARCH-122 (SD-028)
- **Spec:** §4.1 (typed outcomes); §2.5; D.1 (scorer, validator; the repeated-name ruling for `Outcome`); A3:763, :768, §7.3; X1:40 (`Reason`), X1:515–521 (`OutcomeRecord`, `OutcomeCause`, separate outcome namespaces); K6 §4.1 (`heniochos/outcome@1`); manifest A-D1

## Context

Validators and scorers need one outcome vocabulary in which missing data is never a failure. Run terminals need a closed set that no generic error can stand in for. T13's `run.terminal@1` consumes the run-outcome set (A-D1), T86 builds measurement records on `outcome@1`, and T87 builds validators on it. D.1 rules a bare `Outcome` a namespaced homonym.

## Decision

- **`heniochos/outcome@1`** (`OutcomeRecord`, X1's name). Each record is exactly one of three kinds:
  - `scored`: target, scale, raw value, evidence;
  - `not-scorable`: target, an X1 `OutcomeCause` (`task`, `policy`, `instrument`, `infrastructure`, `unknown`) and a `Reason`;
  - `errored`: target, cause `instrument`, `infrastructure` or `unknown`, and a `Reason`.
- **No shared members.** No branch carries another's members. A not-scorable record cannot carry a score, and a scored record cannot carry a reason.
- **Failure.** A failure is a scored value its pass rule rejects, or an errored instrument. Not-scorable is neither.
- **The fold.** `tallyOutcomes` is the vocabulary's one counting fold. It counts not-scorable records apart, and it throws `ContractViolation` on a value outside the vocabulary.
- **`heniochos/reason@1`** (`Reason`, X1:40). A code within a registered reason schema, with an optional details `ContentRef`. The not-scorable reason domain is registry data (ADR-036), and T86 binds it.
- **`heniochos/run-outcome@1`** (`RunOutcome`). Exactly `completed`, `failed`, `cancelled`, `budget_exhausted` and `refused`, in REQ-ARCH-122's order (`RUN_OUTCOMES`, `isRunOutcome`). This is the registry's `run.terminal@1` value set. A generic error neither type-checks nor validates.

## Consequences

- T13 types `run.terminal@1` over `RunOutcome` and adds its terminal reasons and causes without redeclaring the set.
- T86 records one outcome per result over `OutcomeRecord`, draws the not-scorable reason from `outcome.not-scorable-reason@1` with its source qualifier, and builds per-scorer aggregates on the tally rule.
- K1 run outcome, K6 measurement outcome, W4 mutation outcome and L7 evidence outcome stay separate types (X1:521).

## Alternatives considered

- K6's full `OutcomeRecord` (producer, attempt, coverage, usage and more) here. Rejected: those members are T86's and T87's records. X1's converged union is the shared vocabulary.
- A `failed` member in the measurement vocabulary. Rejected: X1 and K6 keep pass and fail in the validator's pass rule over a scored value, so a fourth kind would invent a spelling.
- `RunOutcome` as an object union with reasons. Rejected: the reasons and causes are T13's (SD-042).

## Revisit trigger

T13, T86 or T87 needs a member these shapes lack, or X1 or K6 changes the outcome vocabulary.
