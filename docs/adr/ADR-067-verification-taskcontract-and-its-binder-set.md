# ADR-067: The verification `TaskContract` and its binder set

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** REQ-ARCH-217 (SD-041)
- **Spec:** §4.1; X1 §8 (X1:530) and ruling XR-18; K6 §4.2–§4.3; W4 §6.1

## Context

X1 keeps K6's completion contract, `verification.TaskContract`, apart from W4's delegated assignment, `coordination.DelegationTaskContract`. Ordered `stopOn` references must match the exact required-validator set and the declared aggregation. `maxRounds: 3` means an initial attempt plus two repairs. A policy not-scorable outcome is neither errored nor a policy failure. T87 binds the contract's remaining fields, and T90 owns the binder that resolves `stopOn` against an assembly.

## Decision

- **Two schemas** under distinct namespaced ids: `heniochos/verification/task-contract@1` (`./harness`) and `heniochos/coordination/delegation-task-contract@1` (`./coordination`). Neither validates as the other.
- **The task contract** carries K6's members at a C0 shape: id, revision, the instruction as content, its author, scope, requirement predicates, `acceptance` (`required`, `mode: all`, class) and `binding` (`stopOn` and the aggregation), with `maxRounds` from 1 to 64. Each requirement names its closed predicate and the exact oracle bound to it (a `verify/validator@1` instance), its evidence, coverage and freshness, and two policies: `onFail` and `onNotScorable`.
- **The binder set** is checked by `checkTaskContract`, a pure contract function. `acceptance.required` is the one required set. Each required id names exactly one requirement, and `stopOn` lists exactly the oracle instances of the required requirements, once each. A missing, unbound or duplicate binder, an unknown or duplicate required id, or an empty required set under class `verified` is a typed `verify/…` issue.
- **Rounds.** `repairRounds(maxRounds)` is `maxRounds - 1`, so 3 allows two repairs. A separate repair count is no member.
- **Not-scorable.** The outcome is T5's `OutcomeRecord`. A `not-scorable` record with cause `policy` validates only as not-scorable: `errored` excludes the policy cause, and a failure is a scored value its pass rule rejects. Its handling is `onNotScorable`, which is never `onFail`.

## Consequences

- T87 adds what REQ-KRN-600 still lists, under the same id. T90's binder produces the `TaskContractRef` from a checked contract.
- A contract failing `checkTaskContract` can never be bound, so no run starts with a gate it cannot evaluate.

## Alternatives considered

- **One shared `TaskContract` type.** X1 rules it a false merge.
- **The binder rules in JSON Schema.** Set equality across members cannot be expressed in a schema.

## Revisit trigger

T87 or T90 needs a binder rule this check lacks, such as the aggregation's own requirements, or C1's fabric binding (REQ-KRN-600) changes the required set.
