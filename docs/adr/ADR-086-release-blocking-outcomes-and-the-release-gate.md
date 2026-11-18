# ADR-086: Release-blocking outcomes and the release gate over T14's wrapper

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T15
- **Requirement ids:** REQ-PLAT-220; SD-011 consumed
- **Spec:** §13.2 (REQ-PLAT-220); L3 §5.2 ("Unknown critical schema fields reject rather than downgrade") and §5.3 (stage 1, "Failure/recovery"); ADR-081

## Context

REQ-PLAT-220 treats CI consent, stale required evidence and an unknown critical bundle schema as release-blocking outcomes. L3 adds that a captured bundle reproduces an old decision but cannot stand in for a current freshness check.

## Decision

- **`releaseGate(bundle, policy, { at, … })`** in `tooling/admission/evaluate.mjs` is T14's distribution admission with the supply layer always applied (ADR-084), at an explicit release instant. It is pure. Its outcome is one of two values:
  - **`release-admitted`** only on an admit;
  - **`release-blocked`** otherwise, with a cause:

  | cause | when |
  |---|---|
  | `evidence-refused` | T14 refuses the bundle: an unknown bundle schema, an unknown field, an evidence item of an unknown schema, or an untrusted policy |
  | `evidence-stale` | the bundle is older than `rules.supply.release.maxEvidenceAgeSeconds` (86400) at `at`, or `at` is invalid or earlier than it |
  | `evidence-held` | stale or unavailable evidence of any kind |
  | `ci-consent` | a consent verdict, which only an independent human-signed decision clears |
  | `rejected` | a reject |

  No outcome is a warning.
- **Unknown critical schema.** T14's `checkInputs` now also refuses any `evidence` item whose schema is not a registered reading kind. It is never skipped or downgraded.
- **Where it runs.**
  - `node tooling/admission/admit.mjs release` evaluates the committed bundle at the clock's instant and exits 0 only on `release-admitted`. It is the gate T112's release collection runs before a release.
  - The LV-11 check `plat-220.release-outcome` evaluates at the bundle's own instant: a committed bundle reproduces its decision, and the live path is fresh by construction. This keeps later build contexts from going red just because a committed bundle is a day old.

## Consequences

- A release needs a supply-complete bundle collected within 24 h, a fresh feed snapshot and an admit.
- T14's frozen-lock `gate` keeps release age as its required kind. It also evaluates the supply layer whenever the committed bundle carries supply readings, which `collect` now always writes.

## Alternatives considered

- **A warning for consent.** REQ-PLAT-220 forbids it.
- **Clock freshness in the LV-11 check.** Every build context after T106 would fail `plat-220` once a day had passed.

## Revisit trigger

T112 defines the release manifest and needs other inputs; or the operator sets a different freshness bound.
