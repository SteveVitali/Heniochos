# ADR-250: The authority kit, its standalone ports, claim tiers and the approval and revocation suite

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T74
- **Requirement ids:** REQ-SEC-205, REQ-SEC-608, REQ-SEC-709, REQ-PLAT-420, REQ-SEC-644, REQ-SEC-700, REQ-SEC-701, REQ-SEC-733, REQ-SEC-734; SD-048 (T19), SD-112 (T49) and SD-119 (T62) consumed
- **Spec:** §8.0, §8.1 (the part, its kit, its C0 slice and the read-only command preset item, A-14), §3.6, §3.10; S3:1457, S5:449–483, S7:666, :702, L7:814 and §7.3

## Context

T29 to T70 each landed a slice of `authority` and left its kit partial: construction was
`createExecMatcher`, S4 was not-run, and three handoffs (D-T29-5, D-T30-5, D-T31-4) waited for cases
run through `createAuthority`. T74 closes the part as a standalone, separately adoptable part. The
module-load probe follows authority's graph row, `contracts` only, so the kit cannot load `ledger`, a
kernel or any other part. REQ-PLAT-420's Appendix A part is `testkit`, and its real surfaces (T96,
T110) have no `authority` edge.

## Decision

- **The kit** (`packages/authority/test/kit.ts`).
  - Construction is `createAuthority`. Its required keys are the protected `roots`, and its required
    seams are the store, the id source and the header seam.
  - S2's smallest adopter (`test/adopter.ts`) decides each bare-loop exec call through an admitted
    run's decision point and keeps each decision's drafts in an in-memory sink.
  - The floor case admits each runtime input as the layer it claims and decides a forced push through
    the decision point.
  - S4 has one knob per configuration key: `policies`, `roots`, `broker` and `operator`.
  - S3 adds the grant-table cases through `createAuthority` (D-T30-5), the operator layer and the
    weakening refusal (D-T31-4), the ports' consumer, the release-action cases and the revocation suite.
- **The smallest adopter as an example.** `examples/authority/standalone.ts` replaces `exec.ts` as the
  indexed example. It has a hand-rolled loop, an in-memory sink, the floor and a `once` approval whose
  authorization serves only its call. Tools act through handles bound to the decided requirement's path
  and right, each use checked by `AuthorizationGuard`. `test/packed.test.ts` runs it from packed
  `contracts` and `authority` tarballs with plain Node.
- **The standalone ports.** The ports are policy authoring (`createPolicyAuthoring`), approval
  mediation (`createApprovalMediator`), flow facts (`createFlowFacts`) and the guard: the restrict-only
  checks `restrictVerdict`, `restrictLabel` and `checkSignals`, and the release monitor `checkRelease`.
  None takes a kernel, reference-client or model-SDK seam. `test/ports.ts` imports each from the
  package alone and runs as kit cases.
- **Claim tiers in the API.** `CLAIM_TIERS` states the C0, C1 and C2 flow claims apart, each with its
  evidence layer and open gates. `CLAIM_LAYERS` is the advancement order. The docs page's table is
  held equal to it.
- **The approval and revocation suite** (`packages/testkit/src/approval-revocation.ts`). It is
  surface-parameterized through T62's `ApprovalViewAdapter`, and the mediation is reached through an
  injected `ApprovalHarness`, so testkit gains no `authority` edge. Its three checks: after an
  answered request, and after a grant revoked while displayed, the surface keeps no plaintext and no
  live control, and the dispatch is refused; reconciliation re-reads the authorized receipt with the
  issued count unchanged. Authority's harness binds it to the real mediator, stage B and `revoke`.
  A surface that keeps stale plaintext, and a mediation that answers a lost operation again, each fail
  their named checks.
- **The docs page and review record** state the threat model per admitted preset, the claim tiers,
  the refused hosted flow claims with their residuals, and the open approval-fatigue observation with
  `heniochos/preset/readonly-commands@1` as its comparison.

## Consequences

- `krn-221.conformance-kits` reads authority passed, with its digest-bound conformance plan.
- `testkit` 0.9.0 is breaking-sized only through `KIT_VERSION`. Every testkit edge is `workspace:*`.
- An auth change's eviction (REQ-SEC-626) stays `approvalViewSuite`'s. The C0 local identity has no
  session revocation, so the new suite's revocation is the post-approval grant revocation of L7 §7.3.
- For REC.2: the C0 grant revocation leaves a pending approval's controls on, because the mediator does
  not re-decide on `list`; the suite revokes after the approval, as FND-U2-009 names.

## Alternatives considered

- **Put the suite in `authority`.** Rejected. T96's and T110's surfaces cannot import `authority`, and
  Appendix A names `testkit`.
- **Keep `exec.ts` beside the new example.** Rejected. The index holds one example per part, and an
  unindexed example is never run.
- **Give the kit's probe a `ledger` admission, as ADR-247 did for `effects`.** Rejected. Authority's
  graph row has no store, and every authority case runs over testkit's fakes.

## Revisit trigger

T96 or T110 runs the suite on a real surface, a C0 session-revocation seam lands, or REC.2 rules on the
claim-tier or threat-model readings.
