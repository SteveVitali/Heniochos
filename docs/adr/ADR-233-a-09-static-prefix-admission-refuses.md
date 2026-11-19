# ADR-233: Amendment 1 item A-09, the static-prefix admission refuses and has no warn branch

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T67
- **Requirement ids:** REQ-KRN-509 (revised by Amendment 1, A-09; R32b, R32a), REQ-SCOPE-309; SD-198 (ADR-200); D-T53-4
- **Spec:** §9.1 (REQ-KRN-509 and its Appendix A row); `a1-amendment-record.md` R32b and R32a; K2:1387 and F15; K1 §5.3 and T3 (the ceilings)

## Context

K2's REQ-KRN-509 had admission "refuse or warn" when the step or call ceiling times the static-prefix size exceeds the input-token ceiling. REQ-SCOPE-309 asks that caps stay consistent with prefix size × iterations, and a warning lets an inconsistent run start. The operator answered OQ-03 item 4 with "Accept all five (Recommended)", whose option text includes "4 amend the design to refuse". Amendment 1 (A-09) then revised the part-table row (R32b) and the Appendix A row (R32a). The row now reads "admission refuses", and its disposition says "the warn branch removed". The record names T67 as the ticket that writes this ADR.

T53 already owns the one helper for the check (SD-198, ADR-200): `checkStaticPrefix` in `packages/instructions/src/budget.ts`. It refuses `budget_insufficient` and never warns, and it also refuses an unknown prefix under both ceilings. Its census finds a single implementation in the tree. `context` imports `contracts` only (package-graph.csv row 25), so it cannot import `instructions` (row 30). D-T53-4 asks T67 to take the helper injected, typed over `contracts` types only, with a spy and with no second computation in `context`.

## Decision

- **Admission refuses; nothing warns.** `admitContext` (`packages/context/src/budgets.ts`) returns `Result<ContextAdmission, Refusal>`. `ContextAdmission` holds only the report: `staticPrefix`, the two static `tiers` and the counter's `errorBound`. No warning member exists, and no configuration yields one.
- **The size is reported at admission.** The static prefix is the stable and context tiers, rendered as the run's first request renders them (the run-start surface, the plan text, the context-tier inputs and K2's placement for the dialect). It is counted with the request's `ChunkCounter`, so it equals the first `AssemblyRecord`'s two tier counts. The method travels with the value as a `TokenCount`.
- **The decision is SD-198's helper's, injected.** `AdmissionDeps.checkStaticPrefix` has the type `StaticPrefixCheck`: `(staticPrefixTokens: TokenCount | "unknown", ceilings: BudgetVector) => Result<unknown, Refusal>`. Every type in it is a `contracts` type. Each admission that passes the static budgets calls it exactly once, with the reported size and the run's ceilings, and its refusal is returned unchanged as the admission's (`budget_insufficient`, path `input_tokens`). `context` computes no product of the prefix and an iteration ceiling. The composition (T94) binds `@heniochos/instructions`' `checkStaticPrefix` here.
- **Order.** Admission refuses a static tier over its declared budget first (REQ-KRN-508, `static_budget_exceeded`; ADR-234), and only then asks the helper.

## Consequences

- REQ-SCOPE-309's consistency rule holds at admission: a run whose ceilings cannot carry its static prefix does not start.
- The evidence sits at three layers.
  - The `context` kit case `budgets.static-prefix-admission` uses a recording stand-in that returns scripted verdicts and computes nothing. It shows one call per admission with the reported size and the ceilings, the helper's refusal passed through, and a grid of 24 configurations that only admit or refuse.
  - `tooling/test/static-prefix.test.mjs` binds the built `instructions`' real helper to the built `context` under a spy. Equality admits, one token over refuses, the `model_calls` ceiling is read when it is the smaller, and every admission calls the helper.
  - `context`'s census (`surface.test.ts`) and T53's tree census (`instructions/test/surface.test.ts`) each find no second static-prefix × iterations line.
- D-T53-4's consumer half is closed. The binding into the composed run stays with T94, under D-T66-5's wiring.
- The counter's error bound is reported beside the size, and the size passed is the counted value. Whether admission should pass the upper bound (value plus error bound) is open for REC.2 with T3's estimator choice (OBS-K2-004).

## Alternatives considered

- **A second check in `context`.** Rejected: SD-198 names one helper, and D-T53-4 forbids a second computation.
- **An `instructions` edge for `context`.** Rejected: the graph row has none, and the spec's graph is normative.
- **Keeping a warn mode behind a knob.** Rejected: Amendment 1 removed the branch, so no knob can bring it back.

## Revisit trigger

Reopen this if T3's estimator choice or REC.2 rules that admission passes a conservative upper bound rather than the counted size, if the helper's signature changes, or if a profile (C1) declares its own static-prefix rule.
