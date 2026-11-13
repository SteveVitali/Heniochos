# ADR-085: The public malware and vulnerability feed: OSV, with no account

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T15
- **Requirement ids:** REQ-PLAT-212 (gap MAP-PLAT K7)
- **Spec:** §13.2 (REQ-PLAT-212); L3 §4.3 ("Signatures and feeds"); S6:982–983 (REQ-SEC-309, -310); hand-off §7.7 (no account; no network outside LV-11)

## Context

REQ-PLAT-212 rejects malware and gates releases on fresh feeds plus a scoped vulnerability review. Gap MAP-PLAT K7 leaves the feed open. It must be public, need no account, and add nothing to the closure that would have to pass the release-age floor. It may be read only in LV-11.

## Decision

- **The feed is OSV** (`https://api.osv.dev`), for the `npm` ecosystem.
  - It is public and needs no account or key.
  - It carries the OpenSSF malicious-packages advisories as `MAL-*` ids, the vocabulary S6's REQ-SEC-309 uses, and the GitHub and CVE vulnerability advisories in one query.
- **Floor status.** The feed adds no dependency. The collector is the dependency-free `collectSupply` (`node:` built-ins only), so no artifact enters the closure and the release-age floor has nothing new to gate.
- **The reads.** There is one `POST /v1/querybatch` with the closure's npm names and versions, the only POST the collectors make. Then there is one `GET /v1/vulns/<id>` per advisory id for its severity. All reads are bounded by T14's limits, carry no credentials and follow no redirects. They run only under `ADMISSION_LIVE=1`; every test uses recorded responses.
- **The snapshot.** `feed-snapshot@1` holds every queried artifact with its advisories and their severities. An incomplete read is typed `unavailable` or `over-bound`, and its entries are empty.
- **Verdicts at the bundle's instant**, from `rules.supply.feed`:
  - a `MAL-*` advisory rejects (`malware-flagged`), whatever its severity;
  - a snapshot older than `maxAgeSeconds` (86400, L3's 24 h) is `stale`;
  - an outage is `unavailable`;
  - a snapshot that does not cover an artifact is `absent`.

  Stale and unavailable evidence holds, and an absent snapshot rejects. None of these can admit, and none releases.
- **Scoped vulnerability review.** An advisory of severity `HIGH`, `CRITICAL` or unknown blocks. It is cleared only by a `vulnerability-review@1` that names this closure's digest, the artifact and the advisory, with a decision of `not-reachable` or `mitigated`, a rationale, a human interactive review and an expiry. A severity dismissal is not a decision value. The scope is every closure category (`rules.supply.feed.scope`).
- **Out of the feed's scope.** Toolchain archives are not indexed by OSV and get no feed verdict; T1's checksum pin and T14's floor cover them.

## Consequences

- At T106 the operator's runner reaches `api.osv.dev` once per collection. A `MODERATE` or `LOW` advisory is recorded but does not block.
- A committed snapshot reproduces an old decision. A release needs one no older than 24 h at the release instant (ADR-086).

## Alternatives considered

- **GitHub's advisory API.** It needs an account token.
- **The npm bulk-advisory endpoint.** It is also a POST, and it does not carry the `MAL-*` vocabulary.
- **OSV's full npm export.** It is large and slow to fetch on every collection.

## Revisit trigger

OSV changes its API or terms. Other triggers: the operator names another feed; or Python or OCI artifacts enter the closure (C1), so the feed's ecosystems must grow.
