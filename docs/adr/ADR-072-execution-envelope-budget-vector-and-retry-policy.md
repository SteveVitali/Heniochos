# ADR-072: The execution envelope, `BudgetVector` and `RetryPolicy`

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** SD-191 (REQ-KRN-112 and REQ-DX-140 are read; their acceptance is the kernel's and compose's)
- **Spec:** §9.6; K1 §5.3 (K1:706–721) and §5.7; U1 §5.1 (U1:593); T12's D-T12-1

## Context

K1 §5.3 declares the envelope's types in `contracts`, and U1 places them in `contracts/run`, "unchanged". T10 owns the accounting types: 24 resource dimensions in exact units, money as an exact `Decimal`, and the meter's `AccountVector` for reservations. K1's budget dimensions (REQ-KRN-112) are envelope ceilings, spelled in K1's snake case (U1 §4.2). T12 bound the envelope in `plan@1` by profile and digest only, pending this type (D-T12-1).

## Decision

- **Dimensions.** `BUDGET_DIMENSIONS` holds K1's 13 dimensions. `BUDGET_METERS` maps each to the one T3 resource dimension it is metered on (`cost_usd` to `money`, both wall dimensions to `wall_ms`, `sandbox_ms` to `sandbox_instance_ms` and `recursion_depth` to `depth`). So the envelope composes T10's vocabulary and declares no unit of its own.
- **Amounts.** A count is a safe integer. `cost_usd` is T10's `Decimal`, in USD, never a float.
- **`ExecutionEnvelopePolicy`** (`heniochos/execution-envelope-policy@1`) is K1's interface with every dimension required, as a value or `not-enforced`. `Ceiling<D>` is derived from it. `ExecutionEnvelopeOverrides` has the same shape with every field optional, and has no `profile`.
- **`BudgetVector`** (`heniochos/budget-vector@1`) carries carves, guard views and outcome amounts. Reservations stay T10's `AccountVector`.
- **`RetryPolicy`** has `retryable` over T12's `ModelErrorClass@1` (unique items), `maxAttempts` of at least 1, and K1's backoff.
- **The `decideRetry` contract** is `DecideRetry = (failure, attempt, policy) => RetryDecision`: pure, total and deterministic. `StepFailure` carries the class, any retry-after, and whether the request may have been sent. `AttemptInfo` carries the durable attempt ordinal and a recorded jitter draw, so a replay decides the same.
- **D-T12-1.** `plan@1`'s `bindings.envelope` is the complete resolved policy (U1 §5.1 rule 1), and `RunSettings.envelope` gains `set`, the overrides. Both keep their ids.
- **The bump.** This is a breaking change to existing types, so `contracts` goes 0.4.0 → 0.5.0 under ADR-052, with the peer range, `CONTRACTS_MAJOR` and the fixture literal.

## Consequences

- T22 and T26 resolve the profile plus `set` into the plan, T64 admits it, and T65 implements `DecideRetry` as the default `kernel/decision-retry@1` filler.
- A guard compares a `BudgetVector` amount with a meter `Quantity` through `BUDGET_METERS`. T34's arithmetic converts `Decimal` money exactly.
- The C1 values `yield_to_principal` and `continue_from_partial` are vocabulary. Admission refuses them at C0.

## Alternatives considered

- **Money as a JSON number**, as K1's sketch reads. This is inexact, and T10 rules float money out.
- **T3's 24 dimensions as the envelope's.** These lose REQ-KRN-112's separate turn and run walls.
- **The envelope by digest only.** U1 §5.1 rule 1 requires the complete resolved values in the plan.

## Revisit trigger

A new budget dimension, a ceiling in a dimension T3 does not meter, or a C1 retry rule (for example `continue_from_partial`) that needs more than the failure, the attempt and the policy.
