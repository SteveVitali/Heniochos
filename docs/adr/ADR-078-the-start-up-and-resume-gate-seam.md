# ADR-078: The start-up and resume-gate seam

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T13
- **Requirement ids:** SD-195 (REQ-PLAT-526 is read; its acceptance is T84's)
- **Spec:** §5.1 and §13.4 (start-up and resume); T84's generation gate

## Context

Before the engine's start-up sweep touches a run, and before any resume, retention and erasure generations must be checked. The resumer (T41) and the kernel (T78) land before the gate's implementation (T84), so they need an injected seam to call.

## Decision

- **`ResumeGate`** (`./run`, in `seamTypeHomes`) is an interface with one method: `check(request, options?) → Promise<ResumeGateVerdict>`.
- **`ResumeGateRequest`** (`heniochos/resume-gate-request@1`) names the run, the moment (`start-up` or `resume`) and the run's current head.
- **`ResumeGateVerdict`** is `admit`, or `refuse` with a typed `Reason`. A check never extends an expiry.
- `contracts` ships no implementation.

## Consequences

- T84 implements the gate in `ledger` governance, and T41 and T78 refuse a resume the gate refuses, appending nothing.

## Alternatives considered

- **A synchronous gate.** Generations are store state, so the check is a call with T2's call options.

## Revisit trigger

T84 needs more than the run, the moment and the head, for example a recovery-hold flag.
