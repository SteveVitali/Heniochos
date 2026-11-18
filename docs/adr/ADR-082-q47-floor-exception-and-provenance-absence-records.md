# ADR-082: The Q-47 floor-exception record and the provenance-absence record

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T14
- **Requirement ids:** REQ-DX-511, REQ-PLAT-210, REQ-PLAT-615 (shared decision SD-012)
- **Spec:** §13.2 (the Q-47 exception); L3 §4.2 (`SecurityFloorReview`), §4.3 ("Security exception", "Provenance"); S6 F18 and §4.4; ADR-011

## Context

Q-47 lets one security-fix release skip the floor, but only after a recorded review. REQ-DX-511 and REQ-PLAT-210 bind that review to a list of facts. L3 also keeps a separate waiver for provenance that is absent, and it never stands in for age. T1's `tooling/release-age/exceptions.json` records the reviewed pnpm exclude-list entries (ADR-011). It says that the Q-47 records themselves are T14's.

## Decision

- **`security-floor-review@1`** follows L3's `SecurityFloorReview`. Its subject is the exact `{ name, version, integrity }`. `checkFloorReview` names each missing binding of the eight below:
  - `exact-artifact`;
  - `independent-advisory`: an id and an `https` URL;
  - `release-notes`: an `https` URL;
  - `integrity-and-signature`: both evidence digests;
  - `human-review`: a reviewer, an instant and `interactive: true`;
  - `unchanged-provenance`: the expectations digest and the provenance evidence;
  - `capability-summary`;
  - `expiry`.
- **When it applies.** The wrapper applies a review only to an artifact that is inside the floor, and only when all of these hold:
  - the review is complete;
  - its subject equals the artifact's name, version and integrity;
  - the bundle references its digest;
  - its `unchangedProvenanceExpectations` equals the bundle's `expectationsDigest`;
  - `evaluatedAt` is before `expiresAt`, and `expiresAt` is no later than the artifact's floor-clear instant.
- **What it yields.** The artifact passes with `code: q47-exception` and the review's digest. The materialized evidence gains a `review` item. An expiry never admits anything else, and a changed version, digest or set of provenance expectations falls back to the floor.
- **`provenance-absence@1`** is its own type. It holds the exact subject, a human review, the explanation and the replacement plan. `checkProvenanceAbsence` checks it. The floor never applies it: a provenance-absence record supplied as a review admits nothing.
- **T1's register.** It stays the review register of the pnpm exclude list. An excluded version without a T14 floor review is still refused by the T14 gate.

## Consequences

- T15 consumes the provenance-absence record for direct dependencies without verified provenance. T112 cites both records in release evidence.
- Each record is persisted as an audit file (ADR-083) before a bundle can reference it.

## Alternatives considered

- **One waiver type with a `kind`.** REQ-PLAT-615 asks for distinct records.
- **An exception keyed by name and version.** A republished artifact under the same version would inherit it.
- **An open-ended expiry.** L3 makes it expire when the normal floor is reached.

## Revisit trigger

T15 defines the provenance expectations record, and the comparison moves from a digest to that record. Another trigger: the operator rules a different Q-47 binding set.
