# ADR-236: SD-137, the final-output pipeline

- **Status:** Accepted
- **Date:** 2026-11-19
- **Ticket:** T68
- **Requirement ids:** REQ-KRN-416, REQ-SCOPE-306 (the final-output clause); SD-137; SD-180 (ADR-075) consumed; D-T65-5's `OutputCheck` half (T94's binding)
- **Spec:** §9.3; K3 §9.3 (FO-1 to FO-7), K1 §5.9

## Context

T13 typed `FinalOutput` (ADR-075) as `valid`, `invalid` or `truncated`, with `strict` as `enforced`, `downgraded` or `unrepresentable`. T65 put the kernel's `OutputCheck` seam in `packages/kernel/src/control.ts`: `(schema: SchemaRef, response: readonly ModelEvent[]) => Promise<FinalOutput>`. The kernel loops repair steps up to `validation.maxRepairAttempts` and treats `truncated` as never repairable. `tools` cannot import the kernel, so the seam's type is matched by its `contracts` parts.

## Decision

- **`createOutputCheck(deps)`** (packages/tools/src/output.ts) returns `FinalOutputCheck`, which has exactly the seam's shape. The kernel's suite binds it as `KernelDeps["output"]`, with no adapter, in packages/kernel/test/control.test.ts. Its dependencies are:
  - `schema`: resolves the envelope's `SchemaRef` to the declared schema. An unresolvable one throws `RefusedError` (`tools/tool_schema_invalid`), which the kernel reads as its `verify.unavailable` fault.
  - `store`: writes a valid result as content.
  - `maxRepairAttempts`: K1's bound.
  - `submit`: the tool route's surface name, default `submit`.
  - `rules`, and the optional `strictApplied` echo.
- **Route and truncation.** A `tool_call` with the submit name is the `submit` route, and its parsed object (or its raw text) is the output. Otherwise the text deltas are the `native` route. A response whose `finish` stop is `max_tokens` is `{ kind: "truncated", route }` before anything is parsed, so it is never repaired, stored or accepted.
- **Stages.** These are the intake stages over the declared schema: parse (syntactic rules only for unparseable text), validate, the schema rules R1–R7 after a failure, then strict re-validation. They share intake's rule set and its one-reading rule.
- **The repair bound.** Repairs run only while `maxRepairAttempts` is at least 1, so at 0 a repairable output stays `invalid`. Each further round is the kernel's, which counts each `invalid` toward the malformed guard and asks a `validation`-purpose step (K3 FO-5, FO-6).
- **`strict`.** `unrepresentable` for a schema outside the part's strict subset. `downgraded` when the injected echo reports the provider did not apply strict. `enforced` otherwise. `enforced` names Heniochos's own strict stage, which always ran, and never a provider's claim (REQ-KRN-413).

## Consequences

- T94 binds `deps.output = createOutputCheck({ schema: <the plan's schema store>, store: <ledger's content writer into the run's erasure scope>, maxRepairAttempts: <the resolved envelope's validation.maxRepairAttempts>, strictApplied: <model's per-call echo> })`. D-T65-5 stays OPEN for that binding.
- Acceptance stays the validators' (K6). `valid` is well-typed only.
- The `submit` tool's definition and its `finish{reason:'submitted'}` are T69's built-in and the kernel's.

## Alternatives considered

- **Repair counted per applied rule against the bound.** Rejected: one call's mechanical repairs are one attempt, and the kernel owns the rounds.
- **`downgraded` whenever no echo is known.** Rejected: it would warn on every output from a model part that does not echo, while the local strict stage did enforce the schema.

## Revisit trigger

Reopen this if any of these happens: the kernel's `OutputCheck` signature changes; K4 records a provider strict echo for structured outputs; or FO-8 (provider refusal) needs a typed final-output kind.
