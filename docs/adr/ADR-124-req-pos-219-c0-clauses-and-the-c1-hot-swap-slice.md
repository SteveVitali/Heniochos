# ADR-124: REQ-POS-219's C0 clauses and its C1 hot-swap slice

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T26
- **Requirement ids:** REQ-POS-219, REQ-KRN-218
- **Spec:** §9.6 (REQ-POS-219, P2:941); §4.2 (REQ-KRN-218, K7:1293); K7 §3.6 and F6; manifest § Decomposition decisions, the A-AC co-location record (REQ-POS-219 rides `assemble`)

## Context

REQ-POS-219 has five clauses:
1. revertible registration;
2. a restart of dependents when a provider's identity changes;
3. sequential LIFO undo by default;
4. typed refusal on dependency cycles;
5. a swap that keeps the previous version serving until the new one is active.

Its tier note is "C0 (hot swap C1)". The A-AC co-location record re-homes it to this ticket, to ride `assemble`. AC11 asks which clauses fall in the C1 hot-swap slice. REQ-KRN-218 says a run keeps its plan for its whole lifetime and that a long-lived host swaps blue/green, which is also a C1 slice (K7:1293).

## Decision

- **C0, built here** (ADR-121), clauses 1, 3 and 4:
  - **Revertible registration:** every created component is revertible by its own disposer.
  - **Sequential LIFO undo by default:** teardown, and the undo of a failed assembly, run the disposers one at a time, newest first, and keep going past a failing one.
  - **Typed refusal on dependency cycles:** a `requires` cycle among the registered declarations is refused `dependency_cycle` before anything is created. A plan with a cycle never compiles (T22's `ordering_cycle`).
- **C1, the hot-swap slice**, clauses 2 and 5, not built:
  - **The restart of dependents when a provider's identity changes.** At C0 a provider's identity is in the plan digest (ADR-107), and a run never changes its plan (ADR-120). A changed provider is a new plan for a new run, so nothing restarts inside a run.
  - **The swap that keeps the previous version serving until the new one is active.** This is REQ-KRN-218's blue/green swap of a long-lived host, with its `compose.swap.*` events. At C0 the binder refuses a second plan for a bound run, and the ledger refuses a later `compose.plan.bound`.

## Consequences

- The C1 slice is owed by the ticket that builds the long-lived host's swap. Its kinds (`compose.swap.attempted`, `.completed`, `.rolled_back`) stay unstated in the kind table until then.
- REQ-POS-219 closes at fixture-verified in round 1 for its C0 clauses only, on LV-11 over the composed build (D-T26-4). Its C1 clauses are not claimed.

## Alternatives considered

- **Treating the restart of dependents as a rebuild on resume.** A resume rebuilds the same plan from its recorded digest. That is not a restart on a changed identity, and claiming it would overstate C0.

## Revisit trigger

Reopen when the C1 swap ticket is planned. Reopen if the round-1 exit asks REQ-POS-219 to close whole.
