# ADR-200: SD-198, the static-prefix consistency helper, and prompt accounting and budgets

- **Status:** Accepted
- **Date:** 2026-11-16
- **Ticket:** T53
- **Requirement ids:** REQ-SCOPE-309, REQ-KRN-733, REQ-KRN-734 (and REQ-KRN-509's refusal, T67's)
- **Spec:** §13.7 REQ-SCOPE-309; §9.1 REQ-KRN-509 as Amendment 1 amends it (R32b, R32a; item A-09, OQ-03 item 4); K2 §4 (K2:602), K5 §3.4 and §7 (K5:477–487); manifest § Functions in `contracts`

## Context

REQ-SCOPE-309 requires configured iteration and token caps to be consistent with the static-prefix size times the maximum iterations, and every static instruction asset to have a declared token budget enforced by a test. REQ-KRN-509, as Amendment 1 amends it (A-09), has admission refuse when the step or call ceiling times the static-prefix size exceeds the input-token ceiling. The warn branch is removed. A-09's ADR is T67's.

T67 lives in `context`, whose only edge is `contracts` (package-graph.csv row 25), so it cannot import `instructions`. The manifest keeps decision logic out of `contracts`. K2 §4 names the refusal: `refused/budget_insufficient` when `min(steps, model_calls) × staticPrefixTokens` exceeds `input_tokens`. K5 §7 forbids an invented token count: an unavailable estimator gives `unknown`, and only a supported exact or conservative whole-request bound admits a hard input limit.

## Decision

1. **SD-198.** `checkStaticPrefix(staticPrefixTokens, ceilings)` in `@heniochos/instructions` is the one implementation. It takes a `TokenCount | "unknown"` and a `BudgetVector`, both `contracts` types.
   - The iteration ceiling is the smaller of `steps` and `model_calls`.
   - With both that ceiling and `input_tokens` set, the configuration is consistent only when iterations × prefix is at most `input_tokens`. Equality admits, and anything above refuses `budget_insufficient`. The product is a `bigint`, so it never overflows.
   - An unknown prefix under both ceilings refuses `token_count_unknown`. With either ceiling absent there is nothing to refuse, and the report says `unbounded`.
   - The result is a report or a refusal. There is no warning outcome.
2. **How T67 calls it.** T67's admission takes the helper injected, typed structurally over the same `contracts` types, and the composition (T94) binds `@heniochos/instructions`' export. This follows the no-new-edge pattern of ADR-188's `EgressCheck`. It adds no edge and no `contracts` function. T67 implements no second check. A census in `packages/instructions/test/surface.test.ts` scans every package's `src`, and finds exactly one non-comment line that multiplies by a prefix, in `packages/instructions/src/budget.ts`. The hand-off is DEFERRALS D-T53-4.
3. **The OQ-03 item 4 reading.** REQ-SCOPE-309 governs. The refusal at admission is A-09's, its ADR is T67's, and T53 supplies only the helper the refusal calls.
4. **Accounting and budgets** (REQ-KRN-733, -734).
   - Each source is accounted by id, version, tier (`context`) and load stage (repository files on demand, principal guidance at startup), with bytes and tokens.
   - Tokens come only from the injected `TokenCounter`, whose counts carry their `TokenCount` method. With no counter, every count is `unknown` and the method is `none`.
   - The wrapper each source is rendered in is accounted apart. The residual is `unknown`, because the rendered request is the assembler's to measure (T66, T67).
   - A hard limit refuses `estimate_not_hard` unless the counter states an exact or conservative full-request bound. A token budget with no counter refuses `seam_missing`.
   - Required sources over a byte, token or per-file cap refuse `required_over_budget`, and an oversized required file is refused before it is read. Optional sources are taken whole in set order, and one that does not fit is excluded with reason `optional_over_budget` and its original size. Nothing is truncated.
   - The default caps are K5 §3.4's proposed C0 caps (`C0_CAPS`), uncalibrated.
5. **Static assets.** The part's own assets are the instruction wrapper (96 tokens) and the pending-change notice (160 tokens). `checkStaticAssets` refuses an asset over its budget with `static_asset_over_budget`, and an unknown count with `token_count_unknown`. A kit case enforces both budgets with a fixture counter labelled `heuristic` (one token per UTF-8 byte), and shows that an asset grown past its budget fails. The same helper serves the other static assets (system prompt, tool descriptions, guide, skill index) when their owners land them. The real tokenizer count is LV-07's.

## Consequences

- T67's contract calls "T53's helper". It gets that through injection, not an import, and its spy test observes the injected function.
- No test asserts a real token count. The budget tests prove the enforcement mechanism at the fixture layer.

## Alternatives considered

- **Placing the helper in `contracts`.** It is a refusal, which is decision logic, and the manifest keeps that out of `contracts`.
- **A `context` → `instructions` edge.** It is not in package-graph.csv, which the build never edits.
- **Warning on an inconsistent configuration.** A-09 removes the warn branch.

## Revisit trigger

T67 lands its admission and its census, or T94 binds the helper, or a calibrated tokenizer replaces K5's proposed caps.
