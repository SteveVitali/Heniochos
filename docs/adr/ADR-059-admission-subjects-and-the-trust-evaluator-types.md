# ADR-059: Admission subjects and the trust evaluator types (`admission@1`)

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T11
- **Requirement ids:** REQ-ARCH-207, REQ-ARCH-208 (shared decision SD-037)
- **Spec:** §4.1, §2.8 (executable admission); X1 §4.1 (X1:225–251), XR-08, XR-09; OQ-06 A

## Context

One pure trust evaluator must give reproducible verdicts, so the instant and freshness are materialized before it runs. Held is operational state, not a verdict. Executables and remote services are different subjects, and supersession, revocation and imported evidence are different facts. OQ-06 A makes the evaluator's C0 implementation private build tooling (T14). This ticket declares only the contract types.

## Decision

- **The evaluator.** `TrustEvaluator.evaluate(evidence, policy)` takes exactly two arguments and returns `TrustVerdict`: `admit`, `consent` or `reject`, with reasons.
- **The wrapper.** `TrustWrapper.materialize(EvidenceBundle, policy)` takes the bundle, which carries the explicit instant (`evaluatedAt`) and each piece of evidence's `collectedAt`. It returns `TrustMaterialization`: `ready` evidence, or an operational `hold` with at least one reason.
- **Policies.** `ProjectTrustPolicy` (`project-distribution`) and `ExtensionTrustPolicy` (`operator-extension`) are distinct types, and `TrustPolicy` is their union.
- **Subjects.** `AdmittedSubject` (`heniochos/admission@1`) discriminates an `executable` (closure, installed tree, transport) from a `remote-service` (endpoint, protocol, credential audience). Its `AdmissionState` includes `held` and keeps `revoked` apart from `superseded`.
- **Selection.** `AdmissionSelection` admits a `new-selection` of an `admitted` subject only. A `pinned-resume` of an immutable plan admits an `admitted` or `superseded` subject. Neither admits a revoked, held, proposed or quarantined one.
- **Imported evidence.** `ImportedAdmission` is evidence from another store: its origin and the state it had there. It has no scope, admission id or state, so it never validates or type-checks as current local authority.

## Consequences

- T14 implements `evaluate` as build tooling outside the product graph, and round 2's `trust` adopts it. T22, T26 and T80 consume the subject types.
- REQ-ARCH-207 and -208 are NONE (property) rows. They close at fixture-verified through these fixtures and the API report, and are listed as not live-verified. The LV-11 re-read over the composed build is D-T11-4.

## Alternatives considered

- **X1's single `TrustPolicy` with a `scope` member.** The two policies would then be one type, which REQ-ARCH-207 rules out.
- **A `hold` verdict.** XR-08 rules that hold is not a fourth verdict.

## Revisit trigger

T14 lands the evaluator, or round 2's `trust` adopts it. Other triggers: a remote-service fidelity record is needed in the subject; or a revocation cause needs its own record.
