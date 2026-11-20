# ADR-249: The C0 release-action refusal lives in `authority`

- **Status:** Accepted
- **Date:** 2026-11-20
- **Ticket:** T74
- **Requirement ids:** REQ-ARCH-811, REQ-ARCH-1210
- **Spec:** §4.1 (REQ-ARCH-811's row), §12.5 Permissions, §3.6 (the later group); X2:903

## Context

REQ-ARCH-811 asks that release actions need their own exact authority and tool profile, distinct from
optimizer approval and run grants, and that an ambiguous publication or tag outcome be held pending
authoritative reconciliation. Its Appendix A row names `contracts` as the part, and §12.5 places the
action-specific permissions in `distribution`, which is C2. T74's deliverable 4 asks for the C0 slice:
a typed refusal, a hold that is never retried, and no C0 path that performs a release. Round 1
publishes nothing (REQ-ARCH-1210). No C0 part has a release tool, and none would consume a shared type.

## Decision

- **Placement.** The C0 slice is authority's: `packages/authority/src/publication.ts`, exported from the
  package index. It is a decision about authority, and the reference monitor is its owner at C0. No
  `contracts` type is added, because no second part consumes one in round 1.
- **The refusal.** `authorizePublication(action)` takes a release action (`PUBLICATION_ACTIONS`:
  publish, dist-tag, tag, sign, root), its exact target and the authority it asserts
  (`PUBLICATION_AUTHORITIES`). It never permits:
  - a run's grants or an optimizer's approval give `release_authority_required`, whatever they hold,
    including grants that would permit the publishing command itself;
  - a release authority gives `feature_unavailable`, since C0 performs no release;
  - a malformed action gives `invalid_params`.
- **The hold.** `reconcilePublication(outcome)` settles an outcome only on an authoritative `published`
  or `absent` read. Anything else is held with `release_outcome_ambiguous` and `retry: false`.
- **No release path.** `packages/authority/test/publication.test.ts` scans every executable source
  (each package's `src` and `child`, the tooling outside its tests, the examples) for a publication,
  dist-tag or tag command, and catches each seeded form.

## Consequences

- REQ-ARCH-811 closes at fixture-verified as a NONE (later) row and is listed as not live-verified in
  round 1 (D-T74-3).
- The vocabulary moves to `contracts` when a release tool or `distribution` lands and a second part
  needs it. That later move is for REC.2.
- `authority` 0.8.1 is additive.

## Alternatives considered

- **Put the vocabulary and the check in `contracts`, as Appendix A's part column reads.** Rejected for
  C0. It would add a `contracts` surface with no consumer, and an admission record for each type, for a
  check whose only C0 caller is the kit.
- **Classify exec commands such as `npm publish` inside `decide`.** Rejected. It would change T55's pure
  monitor and invent a command list from memory. The scan holds that no C0 path issues one.

## Revisit trigger

A release tool, the `distribution` part or an operator-approved release gate lands, or REC.2 rules on
Appendix A's part column for REQ-ARCH-811.
