# ADR-166: Execution envelope profiles, the resolver and `default@1`

- **Status:** Accepted
- **Date:** 2026-11-15
- **Ticket:** T43
- **Requirement ids:** REQ-DX-142 (shared decision SD-076; consumers T26, landed, and T64, which records the effective envelope)
- **Spec:** §12.6 (where envelope resolution ships); §2.4 invariant 2; U1 §5.1 (U1:1391, REQ-DX-142); K1 §5.11 (K1:848–862); U2 §3.2 (U2:160–167); ADR-072, ADR-122

## Context

REQ-DX-142 places envelope profiles and `resolveEnvelope` in `budget`, so a loop without the kernel resolves the same profile the kernel uses. `compose` cannot import `budget` (§2.4 invariant 2; gap MAP-F R-6). T26 therefore takes the resolver by injection as `ExecutionEnvelopeResolver = (profile, set?) => ExecutionEnvelopePolicy`, and ADR-122 left the export's name to `budget` and the glossary lint. K1 §5.11 proposes `default@1`, uncalibrated, and U2 §3.2 adopts it for the reference agent with the values K1 leaves open: the not-enforced dimensions, `maxQueued: 16` and `followUpWhenIdle: true`. Neither note lists the default retryable classes. K1 §5.3's `RetryPolicy` names `rate_limited`, `overloaded`, `transport` and `timeout` as its example.

## Decision

- **The name.** The export is `resolveExecutionEnvelope(profile, set?)`. The glossary bans a bare "envelope" in public identifiers, so U1's `resolveEnvelope` is spelled the way compose's `…ExecutionEnvelope…` exports are. Its signature is exactly `ExecutionEnvelopeResolver`'s, and ADR-122's revisit trigger (a differing signature) does not fire.
- **Profiles.** `EXECUTION_ENVELOPE_PROFILES` maps each published name to a complete, frozen `ExecutionEnvelopePolicy`. C0 publishes only `default@1` (`DEFAULT_EXECUTION_ENVELOPE`).
- **Resolution** (U1 §5.1 rule 1).
  - With no overrides, the result is a fresh copy of the profile.
  - With `set`, each budget dimension and each member of `guards`, `timeouts`, `retry`, `validation` and `steering` that `set` names replaces the profile's, while `onExhausted` and `streamRecovery` replace whole. The result keeps the profile's name.
  - Refusals are typed `RefusedError`s: an unknown profile is `profile_unknown`, and an unknown member or field, or a malformed bound, is `override_invalid`. A compiling `compose` reports each as `envelope_unresolved`.
- **`default@1`'s values,** from K1 §5.11 as U2 §3.2 adopts them:
  - **Budget.** `steps` 100, `model_calls` 150, `total_tokens` 3,000,000, `cost_usd` 2.00 (an exact decimal), `turn_wall_ms` 1,800,000, `tool_calls` 300, `sandbox_ms` 1,200,000, `spawns` 0 and `recursion_depth` 0. `input_tokens`, `output_tokens`, `run_wall_ms` and `ledger_events` are `not-enforced`.
  - **Guards.** Malformed 3, consecutive tool errors 5, identical tool errors 3, no progress 600,000 ms, parallel calls 4.
  - **Timeouts.** First chunk 60,000 ms, model call 600,000, tool call 120,000, step 900,000, approval 900,000.
  - **Retry.** 3 attempts, from 1,000 ms by a factor of 2 to a cap of 60,000 ms, with jitter, honouring retry-after.
  - **Other members.** One final-output repair; steering `maxQueued` 16 with `followUpWhenIdle`; `streamRecovery: retry_step`; `onExhausted: end`.
  - **Retryable classes.** The default retryable classes are K1 §5.3's four example classes, the only list either note gives.
- **Recording.** Recording the effective envelope on `ledger.run.created` stays T64's (HAR-2). The guard refuses an envelope that leaves a C0-required dimension not enforced, or that sets a C1 value (ADR-165).

## Consequences

- A hand-rolled loop resolves `default@1` through `budget` alone. A compiling plan resolves the same settings through compose's `bindExecutionEnvelope` with this resolver injected, and the two are equal (`tooling/test/execution-envelope.test.mjs`, over the built packages, since neither package may depend on the other).
- `default@1` is uncalibrated: E2 calibrates it, and any change is a new profile version, never an edit of `default@1`.
- A `profiles.test.ts` snapshot holds `default@1` equal to the frozen design notes' table.

## Alternatives considered

- **Exporting `resolveEnvelope` as U1 spells it.** This fails the glossary lint.
- **Leaving the retryable classes empty.** That disables retries by default, against K1 §5.7's bounded default policy.
- **Deep-merging every member, `onExhausted` and `streamRecovery` included.** Those two are single values, so merging them means only replacing them.

## Revisit trigger

- E2's calibration publishes a new profile version.
- A C1 profile surface (a long-HITL profile, a harness profile's envelope) needs a profile outside `budget`.
- T64's recording of the effective envelope shows a member the resolver leaves unresolved.
