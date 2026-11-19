# ADR-234: The four `ContextNeed` views, static-tier budgets and the budget notice

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T67
- **Requirement ids:** REQ-KRN-508, REQ-KRN-510, REQ-KRN-511 (C0 slices); SD-179 (ADR-074) and SD-133 (ADR-232) extended
- **Spec:** §9.1; K2 §3.4 (`ContextNeed`, notices, `metadata_only`), §4.3 (the summariser request), F15 and K2:1386, :1388, :1389; K1 §5.12 (`budget.limit.warned`)

## Context

T66's assembler served the `full` view only. Its `AssemblyRecord` (ADR-074) already carries tier and source counts with the estimate's method and error bound. T67 adds three things: declared budgets on the static tiers, the other three views of REQ-KRN-510 (C0 slice), and REQ-KRN-511's `budget` notice.

Four forces shaped the design:
- ADR-074 left `metadata_only` out of `ContextNeed` and the record as C1. The spec row is now C0 · 1 for the view's C0 slice, and ADR-074's revisit trigger is "a C1 view or tier".
- `ContextNeed` is also the step directive's `need`, inside `ledger.step.opened@1`'s committed body and `Directive`. The kernel cannot serve `metadata_only` at C0, because K2 ties it to code mode.
- `context` imports `contracts` only, so the budget part's guard view cannot be read directly.
- `budget.limit.warned` is registered (X1r1 row 89, owner `accounting/guard`), but no ticket yet produces it or states its body.

## Decision

- **`contracts` 0.30.0 (breaking).** No additive form holds: a metadata-only assembly cannot be recorded truthfully under `need: "full" | "fresh" | "summarize"`, and a parallel record type is against D-T3-4.
  - `ContextNeed` (`heniochos/context-need@1`) gains `{ view: "metadata_only", previewBytes }`, with `previewBytes` bounded 0–4,096.
  - `AssemblyRecord.need` gains `metadata_only`. Both are edited under their ids, since old records still validate.
  - The directive's three C0 views are registered as `StepNeed` (`heniochos/step-need@1`; admission users strategies, context and trace). `Directive` and `StepOpenedBody` print it by name. `ledger.step.opened@1`'s committed body, its digest and its `maxBodyBytes` do not move.
  - All 16 `contracts` peer ranges move to `^0.30.0`, and `CONTRACTS_MAJOR` and the reference-part literal move to `0.30`. `context` 0.3.0 is breaking-sized and has no dependents.
- **The views** (`assemble`, packages/context/src/assemble.ts). The record names the view.
  - **`full`** is T66's behaviour.
  - **`fresh`** renders the stable and context tiers, then the prompt (read as content) as one user chunk in the history tier. The chunk's source is `context`, its trust `unknown` and its ref the step event.
  - **`metadata_only`** renders the stable and context tiers, then one descriptor chunk in place of history (source `context`, trust `untrusted`). It lists every live span with its bound handle (or `item <seq>.<n>`), source, role and byte size. Each preview is the span's leading bytes, at most `previewBytes`, cut back to a character boundary, and JSON-quoted. Placeholders apply first, so a credential-pattern span previews as its placeholder, and pending placeholder edits refuse `edits_pending`.
  - **`summarize`** is K2 §4.3's request: the stable tier, with tools disabled by an empty allowed-tools restriction, and the live items inside `span` as history. It has no context tier and no notice, and a span with no live item refuses `span_unknown`. The summariser's template, model role and output cap stay T76's (REQ-KRN-523).
  - **Appended tool declarations** stay in the history tier ahead of a `fresh` prompt or a descriptor.
- **The prefix rule holds between `full` requests.** Another view renders a different prompt in place of history.
  - `lastRequest` returns the lineage's last `full` request.
  - `assemble` checks `prefix_unstable` and places the lookback guard only between `full` requests.
  - `checkPrefixStability` compares each `full` request with the previous `full` one.
  - A prior with no context tier lends none.
  So a sub-call or a summariser request between two main steps neither breaks nor masks the main prefix.
- **Static-tier budgets** (REQ-KRN-508). `AssemblerConfig.budgets` (`StaticBudgets`) declares token budgets for the `stable` and `context` tiers. `admitContext` enforces them at admission, one token over refusing `static_budget_exceeded` with the tier as its path, before SD-198's helper is asked (ADR-233). Assembly does not re-check them.
- **The budget notice** (REQ-KRN-511). `budgetNotice(id, warnings)` is a `NoticeProvider`. Its injected `BudgetWarnings` reader returns the run's last `budget.limit.warned` before the step, with the guard's consumed and remaining figures for that dimension (`BudgetWarning`), or `null`. It renders `Budget: <consumed> <unit> used, <remaining> <unit> remaining.` in the volatile tier, keyed `budget-<dimension>-<seq>`, with money in its exact decimal text. Nothing else in any tier carries a ceiling, reservation or cost figure. K2's `when` knob (`once` per crossing) is REQ-KRN-512's (round 2), so at C0 the notice renders on every request after a warning.

## Consequences

- The fixture-layer evidence is the five kit cases in `packages/context/test/budgets.ts`, which T76's kit takes over.
- Two bindings fall to the composition (T94): the warning reader, over the budget part's `budget.limit.warned` and its guard view, and `checkStaticPrefix`. `budget.limit.warned` has no producer and no stated body yet. That is recorded as a deferral for the coordinator to route, because REQ-KRN-511's live leg (LV-10) needs a real warning event.
- A kernel directive cannot ask for `metadata_only` at C0. A hand-rolled loop can, through `assemble`.
- `StepNeed` is a new public type, so it carries an admission record.

## Alternatives considered

- **Changing the directive's `need` to the four views.** Rejected. It moves `ledger.step.opened@1`'s committed body and its digest pins, and the kernel cannot serve the view at C0.
- **`metadata_only` as a `context`-only type outside `ContextNeed`.** Rejected. REQ-KRN-510 names `ContextNeed`'s four values, and the record must name the view.
- **Folding `budget.limit.warned` into the P-transcript.** Rejected. Its body is unstated, and the transcript's sources are context facts.
- **Budgets checked on every assembly.** Rejected. The row says "at compile or admission", and a mid-run refusal would strand a run that admission accepted.

## Revisit trigger

Reopen this if any of these happens: the budget part states `budget.limit.warned`'s body, or a producer lands; REQ-KRN-512's notice knobs land (round 2); code mode brings `metadata_only` to the step directive (C1); or T76's summariser needs the context tier, a state block or notices in its request.
