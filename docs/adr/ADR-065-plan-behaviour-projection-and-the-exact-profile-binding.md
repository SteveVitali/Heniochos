# ADR-065: The plan's behaviour projection and the exact profile binding

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** REQ-ARCH-213 (SD-040)
- **Spec:** §4.1; X1 ruling XR-14 and X1:578; I3 §3.1–§3.2; K7 §4.3 rule 1; U1 §5.2

## Context

REQ-ARCH-213 asks for resolved defaults and an exact behaviour projection, with profile domain and capability behaviour following I3 rather than U1's metadata-only shorthand. XR-14 rules that a plan identifies every value that selects behaviour and never changes for audit-only data. I3 asks for an explicit, schema-owned projection.

## Decision

- **Resolved defaults.** Each `ComponentInstance` records every knob of its declaration, its default applied where nothing was set. `configDigest` is the canonical digest of those values.
- **The projection.** `PLAN_REPORTED_MEMBERS` lists the members of `heniochos/plan@1` that record a reported fact: only `hosted.participantVersion` (K7 REQ-KRN-229). `behaviorProjection(plan)` is a pure, total contract function that returns the plan without them, with every other value kept exactly. T22 digests the projection.
- **The profile binding** (`heniochos/profile-binding@1`) is I3's: the profile id, version and behaviour digest; the domain with its provider, model, route, dialect, adapter, capability evidence, effective defaults and request configuration; the capability binding used to select behaviour; the compiled overlay; the component closure; and each applied rule's content. Debt revisions, evidence manifests, eligibility receipts and I3's `modelAdmission` evidence are audit data recorded beside the plan, so they are not members.
- **Beside the plan.** Price tables and capability snapshots stay outside the plan, in `PlanBinding.bindings` (ADR-069).

## Consequences

- Two plans that differ only in a reported version project equal, while a changed knob value, slot, binding or rule content projects different (`compose.test.ts`).
- A status-only debt change cannot alter a plan's behaviour identity, which keeps K4 AC-K4-11.

## Alternatives considered

- **Digest the whole plan.** A reported participant version would split identical behaviour.
- **Separate behaviour and audit sub-objects.** That diverges from U1's plan shape, which later tickets read.

## Revisit trigger

A new member of `plan@1` records a reported or audit fact, or T22's digest needs a projection this one does not give.
