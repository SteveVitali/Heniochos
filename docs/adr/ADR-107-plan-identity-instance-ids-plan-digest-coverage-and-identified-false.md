# ADR-107: Plan identity: instance ids, the plan digest's coverage and `identified: false`

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T22
- **Requirement ids:** REQ-KRN-205, REQ-DX-141, REQ-KRN-206, REQ-KRN-228 (SD-050)
- **Spec:** §4.2, §12.6; K7 §4.3 and §5.9 (K7:1298, :1299, :1314), U1:1390; ADR-064, ADR-065, ADR-069

## Context

Experiments need an identifier that moves exactly when a behaviour-relevant input moves (K7 F7). REQ-KRN-205 lists the instance id's inputs and the plan digest's, and REQ-DX-141 states the digest's coverage, with price tables, capability snapshots and a hosted participant's reported version recorded beside it. REQ-KRN-206 keeps an undigested plan runnable but marked. REQ-KRN-228's C0 slice is `toPlan()`, which succeeds for every expressible plan. T12 put `heniochos/plan@1`, its behaviour projection and `PlanBinding` in `contracts`. Its kit cases, T26's assembly, T78's experiments and T94's `sdk` consume this decision.

## Decision

- **Configuration digest.** It is `contracts`' canonical digest of every declared knob, the set value or else its default. Stating a default and leaving it out give one digest. A set name that the declaration does not declare is refused `knob_undeclared`; the rest of the knob validator (schemas, effect tests, dormant knobs) is T27's.
- **Instance id.** It is the canonical digest of `{ domain: "heniochos/component-instance@1", kind, implDigest?, slot, configDigest, ordinal }`. The slot key carries the contract major, and the ordinal is the 0-based position in the slot after sorting (`plan@1`'s `ordinal` is a `safeUInt`). Without a code digest the member is left out. K7's fallback to the module specifier and export name is the kind itself.
- **Plan digest.** It is the canonical digest of `behaviorProjection(plan)`, over the canonical plan (the plan is parsed back from its RFC 8785 text and frozen). The plan holds the instances (code, configuration, slot, chain order), `bindings` (model reference and adapter identity, the whole resolved execution envelope with the budget vector, the effect policy, the authority policy, the sandbox configuration, the workspace and the profile binding) and the overlay stack. Each overlay's digest covers its components' kinds, versions, code digests, names, slots, set values and placements, and its exclusions; its description does not count. Annotations, descriptions and task input have no member in the plan, so they cannot move it.
- **Beside the digest.** `PlanResolution.binding` is the run header's `PlanBinding` without the stored plan: the digest, `definitionDigest: "sdk-built"`, `identified`, and `bindings` with the price-table and capability digests the source gives, beside the profile, authority-policy, sandbox and workspace digests. T26 adds `plan` when it stores the plan. A hosted participant's reported version stays in the plan, outside the projection.
- **`identified`** is false when any component identity in the plan lacks a code digest: an instance, the model adapter or a hosted adapter. Such a plan compiles, resolves and runs. It is recorded in the binding.
- **`toPlan(source)` and `resolvePlan(source, context)`.** `toPlan` compiles any expressible plan and checks no placement, so a component-host placement, an unadmitted package and a model-authored component all compile. It refuses only what plan@1 cannot express: bad slots, cycles, missing `requires` targets, duplicate names, run seams named as slots, undeclared knobs, unknown placement classes and values outside I-JSON. `resolvePlan` is the compile for one run, adding the placement checks of ADR-108. A credential-pattern value (A-21) is refused by T27's SD-201, and no T22 test asserts either outcome for one.
- **`researchOnly`** is true when a research-only knob is set away from its default (REQ-DX-144's C0 flag). It is in the plan, so it is digested.

## Consequences

- A knob value, slot, chain order, bound policy, profile, sandbox configuration, workspace, budget vector, model reference, adapter identity, execution-envelope field or overlay moves the digest. Annotations, descriptions, task input, price tables, capability snapshots and a reported participant version do not (`identity.test.ts`, one mutation per input).
- Two strategy plans differ only in the control-strategy instance (HOST-01h's strategy step at the fixture layer).
- Cross-machine stability (REQ-KRN-205's C1 slice) follows from the canonical digests, but its test is C1's.

## Alternatives considered

- **Digest the whole plan.** A reported participant version would split identical behaviour (ADR-065).
- **1-based ordinals,** as run-local ordinals are. `plan@1` types this member `safeUInt`, and it is a position in a list, not a run ordinal.
- **`toPlan` checking placement.** It would fail for expressible plans that only a run's trust facts refuse, against REQ-KRN-228's "always succeeds".

## Revisit trigger

T27's knob validator changes what a configuration is; `plan@1` gains a member; T26's stored plan needs a different binding shape; or experiments need an identity input this one lacks.
