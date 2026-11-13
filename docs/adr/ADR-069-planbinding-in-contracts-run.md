# ADR-069: `PlanBinding` in `contracts/run`, and the `compose.plan.bound` payload

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** none indexed (SD-192; with REQ-DX-147, implemented by T51)
- **Spec:** §4.1; R2 §3.5 (the run header); U1 §5.2 and §5.5; K7 §4.3 rule 5; the registry's `compose.plan.bound` row and its `compose.plan.bound.bindings` path

## Context

R2's run header carries `plan?: PlanBinding`, written as `compose.plan.bound` at seq 2. The kernel (T51), the header order (T23) and `compose`'s emission (T26) all read the one shape. U1 records the price-table and capability-snapshot digests beside the plan digest, in `compose.plan.bound.bindings`.

## Decision

- **`PlanBinding`** (`heniochos/plan-binding@1`) is exported from `./run`: the plan digest; the definition digest or `sdk-built`; `identified`; the stored plan as content; and `bindings`, which holds the price-table, capability, profile, authority-policy, sandbox-configuration and workspace digests recorded beside it. The source lives with the compose sources, off the export map.
- **The payload.** `PlanBound` (`heniochos/compose/plan-bound@1`, `./compose`) is the run and its `PlanBinding`. The registry's `compose.plan.bound.bindings` path is `binding.bindings`.
- **No kind sizes here.** T12 produces no event: T26 emits it, and T21 designs the generator input for its kind-table fields (D-T5-4).

## Consequences

`RunSpec.plan` carries the binding to a participant. The header group order is T23's.

## Alternatives considered

The payload as a second copy of `PlanBinding`'s members. T10a would print the shared shape twice, and the two could drift.

## Revisit trigger

The header gains another binding beside the digest, or T23's commit groups need a field the binding lacks.
