# ADR-122: The execution envelope bound at compile through an injected resolver

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T26
- **Requirement ids:** REQ-DX-140
- **Spec:** §12.6 (REQ-DX-140); §2.4 invariant 2; U1 §5.1 rules 1–3 and 6 (U1:1389); `leg-amendments-r1.csv` HOST-01i; ADR-072, ADR-107

## Context

REQ-DX-140 has three parts:
- `RunSettings` carries the execution envelope as a profile plus overrides, and compilation resolves it into `ResolvedPlan.bindings.envelope`, with every dimension a number or `'not-enforced'`;
- a top-level run whose recorded `effectiveEnvelope` differs from it is refused `definition_invalid`;
- a child's effective envelope is the per-dimension minimum of its plan's envelope and its carve.

Envelope profiles and `resolveEnvelope(profile, set?)` are `budget`'s (T43, SD-076), and `compose` cannot import `budget` (§2.4 invariant 2; gap MAP-F R-6). Recording `effectiveEnvelope` on `ledger.run.created` is T51's and T64's (D-T23-5). T22's `CodePlan.bindings.envelope` held only a resolved policy. The glossary lint bans a bare "envelope" in exported names.

## Decision

- **Two forms.** `CodePlan.bindings` is `PlanBindings`: the envelope is either a resolved `ExecutionEnvelopePolicy` or `RunSettings["envelope"]` (`{ profile, set? }`). The presence of `budget` tells them apart.
- **The injected resolver.** `toPlan(source, { resolveEnvelope })` and `resolvePlan(source, { …, resolveEnvelope })` resolve the second form through `ExecutionEnvelopeResolver`, the shape of T43's `resolveEnvelope`. `bindExecutionEnvelope(settings, resolve)` is the step on its own. The result must:
  - name the profile it was resolved from (else `envelope_unresolved`);
  - have every member of the envelope;
  - have every budget dimension a safe non-negative integer, `cost_usd` a non-negative exact decimal, or `not-enforced` (else `envelope_incomplete` at the dimension's path);
  - be I-JSON.
  A resolver that throws, or no resolver, is `envelope_unresolved`. The resolved envelope enters the plan and its digest, so the settings form and the resolved form of one envelope give one plan digest.
- **Admission's check.** `checkEffectiveExecutionEnvelope(planEnvelope, recorded, carve?)` compares canonically:
  - without a carve (a top-level run), the recorded envelope equals the plan's;
  - with one (a child), it equals `childExecutionEnvelope(planEnvelope, carve)`, the plan's envelope with each budget dimension the minimum of the plan's bound and the carve's value. `not-enforced` is no bound, an absent carve value carves nothing, and decimals compare exactly.
  A difference is the terminal outcome `{ kind: "refused", by: "kernel", reason: "definition_invalid", cause: "subject" }`. Admission itself, and recording the effective envelope, stay T64's.

## Consequences

- `budget`'s resolver plugs in by shape. `compose` has no `budget` edge, which T8's `plat-410` gate and a compose test both check.
- The child minimum is total over T13's dimension set, and a property test over 200 seeded envelopes and carves checks it.
- T43's export is named `resolveEnvelope` by U1. That name is `budget`'s to settle with the glossary lint. compose's own exports use the "execution envelope" form.

## Alternatives considered

- **`toPlan` taking `RunSettings` as a separate argument.** This splits one binding over two inputs, and a plan could then carry both forms.
- **compose checking `effectiveEnvelope` on the ledger itself.** The run's header and its admission are the kernel's. compose provides the pure check.

## Revisit trigger

Reopen when T43 lands, if `resolveEnvelope`'s signature differs from `ExecutionEnvelopeResolver`. Reopen when T64 records `effectiveEnvelope` (D-T23-5), or when the hosted participant's envelope (H1 `LaunchSpec.envelope`) needs per-adapter refusal at compile.
