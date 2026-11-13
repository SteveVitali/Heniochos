# ADR-123: The composition census, its missing-binder mutants and the LV-11 gate (SD-046)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T26
- **Requirement ids:** REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301
- **Spec:** §2.4 invariant 8; §2.9 (AdoptionGraph); §4.1 (REQ-ARCH-917, X3:1663); §4.2 (REQ-KRN-224, K7:1324); §4.4 (REQ-PLAT-408, L7:802); §13.7 (REQ-SCOPE-301, A4:568); K7 §6.5 census rules 1–4; L7 §5.1 and §5.3; X3 §5.3; ADR-101, ADR-121

## Context

SD-046 is this ticket's: `CensusRow`, `checkCensus` and the missing-binder mutant. T94 applies them to the shipped compositions, and T90 adds the kernel's entry. The sources differ in places:
- K7 §6.5 and X3 §5.3 say every bound seam and component is exercised, a component produces an event under its instance id or declares `silent`, and a missing-binder mutant fails.
- L7 §5.3 adds that a silent declaration "excuses only a producer event, not an unused binding", and that each row has a semantic oracle.
- REQ-SCOPE-301 asks that every registered part, tool, hook or surface entry have a production call site.
- K7 rule 4 asks that budgets be enforced, a checkpoint come before the first side effect, and a decision be recorded before the first effect, on the same run.
- X3 calls the check "a testkit export". The manifest and START place SD-046 in `compose`.
- No composition package exists yet.

## Decision

- **Where it lives.** `checkCensus`, `runCensus` and their types live in `compose`. `testkit` depends only on `contracts`, and the census needs `assemble` and the plan binding. The two consumers, `kernel` (T90) and `sdk` (T94), already depend on `compose`.
- **A row** (`CensusRow`) is one plan instance: its kind and slot, its calls (`RunAssembly.calls`), the sequence number of the first event naming its instance id as `producer`, its declared `silent` reason, and its oracle. Its verdict is the first that applies:
  1. `unexercised`: no call. `silent` excuses only the event, never the call.
  2. `no-event`: no event under its instance id, and no `silent` declaration.
  3. `oracle-missing`: the subject gives no oracle for its kind.
  4. `oracle-failed`: the oracle does not hold on the run, or it throws.
  5. `passed`.
- **The rest of `checkCensus`**, a pure function over a run's evidence:
  - every bound run seam needs at least one call;
  - every registered entry needs at least one production call site;
  - three invariants over the ordered seam-call log must hold:
    - `budget`: a `budget.*` call precedes each `model.*` call since the last one;
    - `decision`: a `decide.*` call precedes the first `exec.*` call;
    - `checkpoint`: a durable `sink.append` (one that has resolved) or an `effects.*` call precedes the first `exec.*` call;
  - the run must not have thrown, and its assembly must not have been refused.
- **`runCensus(subject)`** runs the composition once over fresh fixture seams. The seams are wrapped at the public boundary to count and log calls, so the instrumentation is test-only. It then runs the composition again once per bound slot and once per bound seam, with that binder missing:
  - for a slot, the assembly handed to the run never yields its fillers;
  - for a seam, the seam is unbound.
  Each mutant's census must fail. The result passes only when the base census passes, there is at least one mutant, and every mutant failed.
- **The gate.** The LV-11 check is `krn-224.composition-census` (REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408, REQ-SCOPE-301; `tooling/kits/census.mjs`). Every workspace package whose `package-graph.csv` row is a composition carries `test/census.ts`, exporting `census`:
  - `composition`;
  - `registered` entries, each `{ entry, class, module, export }`;
  - `run()`, which returns the `runCensus` result.
  The gate runs that module in a fresh process against the built packages (T19's child runner). It then finds each registered export's production call sites statically: a use of the named, imported export in a file reachable from the composition's `src/index.ts`. The gate's findings:
  - `census-missing`;
  - `census-failed`;
  - `mutant-survived`, when a mutant passed or there is none;
  - `entry-without-call-site`;
  - and the run failures.
  Until a composition lands it is not-run `composition-not-landed`, class `blocked`. A synthetic composition exercises it here.

## Consequences

- T90 and T94 each write `test/census.ts`, with real oracles and real registered entries, and they inherit the mutants.
- `silent` never hides a missing binding. A component whose declaration says `silent` must still be called on the fixture run.
- The invariants are read from seam calls, not other parts' event kinds. They stay valid before the kernel, `effects` and `authority` kinds land, and they read real calls once those parts are bound.
- L7's `fixtureCell` and `liveCell` columns are the LV-11 record's and the leg tickets'. A row does not repeat them.

## Alternatives considered

- **The check in `testkit`**, as X3 sketches it. It would need `compose` in `testkit`'s graph edges, which `package-graph.csv` does not list.
- **Mutants per instance.** Binders bind slots, so a missing binder is a slot that is never read. A per-instance mutant would need the composition's own wiring.
- **Invariants over event kinds.** No producer of the decision, checkpoint or budget kinds has landed, and compose would have to name other parts' kinds.

## Revisit trigger

Reopen when T90 or T94 needs a per-instance mutant, an oracle over the ledger reader rather than the events, or registered entries that are not named exports. Reopen when the research composition's rubric and scorer bindings (L7 §5.3) land at C1.
