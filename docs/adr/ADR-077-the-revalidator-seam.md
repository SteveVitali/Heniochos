# ADR-077: The `Revalidator` seam

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** SD-194 (REQ-SEC-221 and REQ-SEC-634 are read; their acceptance is T63's)
- **Spec:** §2.5 invariant 2 (current authority); §8.1; T11's `DecisionPoint`

## Context

Re-dispatch (T39), resume (T41, T78) and compensation (T40) must each regain current authority through one injected path, which T63 implements. T11's `DecisionPoint.revalidate` re-decides from a recorded `Authorization`. A pending approval, or an effect with nothing recorded, has no such authorization.

## Decision

- **`Revalidator`** (`./authority`, in `seamTypeHomes`) is an interface with one method: `revalidate(request, effect, context, options?) → Promise<Decision>`. It returns T11's `Decision`: `permit` with a fresh authorization, `ask` for an approval still pending, or a typed `deny` (T63's `resume-invalidated`).
- **`RevalidationRequest`** (`heniochos/revalidation-request@1`) holds the purpose (`redispatch`, `resume` or `compensation`; T11's spelling), the effect, and what was recorded for it: a permit with its authorization, a pending approval with its binding and deadline, or nothing. A recorded value is never permission.
- `contracts` ships no implementation. The seam is injected, and a fake that refuses blocks re-dispatch in T39's tests.

## Consequences

- T63 implements it over `DecisionPoint`. Recovery and the kernel call only this seam, never `decide` directly, to regain authority.

## Alternatives considered

- **Reusing `DecisionPoint.revalidate` as the seam.** It cannot carry a pending approval, and it makes every consumer depend on the whole decision point.

## Revisit trigger

T63 needs a purpose or a recorded form this lacks, such as an unpark or an unknown attestation (REQ-SEC-634).
