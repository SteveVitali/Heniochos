# ADR-094: The release-group governance artifacts, by role and engineered

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T16
- **Requirement ids:** REQ-PLAT-602, REQ-PLAT-603, REQ-PLAT-604, REQ-PLAT-624 (release group, `release-gate`)
- **Spec:** §13.3 ("Governance": maintainer and security roles and the private route are operator facts, OBS-L4-003); §3.6 Release; L4 Part A (L4:147) and L4:438–440, :460; hand-off §7.5 (HUMAN-H8, -H9)

## Context

These four rows are in the release group. They are built at the engineered layer and close at the first operator-approved release gate. Maintainer and security staffing and the private reporting route are the operator's facts (HUMAN-H9), and the name's trademark review is the operator's too (HUMAN-H8). Neither is done. L4 asks for "no invented contact addresses or claim of staffing". The build rule is that governance artifacts name no person, address or handle.

## Decision

- **`GOVERNANCE.md`** (REQ-PLAT-602, REQ-PLAT-624):
  - **Roster by role.** The project operator holds every role until the first public release gate. The lead, the package owners, the release reviewers (at least two) and the security contacts and backups (at least two) are "not yet named".
  - **L4 Part A's decision process.** Author plus one independent owner; seven-day public proposals; a quorum of two and of more than half the roster; two-thirds, two approvals and the operator's ratification for licence, charter, brand and root-key changes; hold rather than self-approval; recusal; appeal; 90-plus-14-day inactivity, suspension and revocation; append-only records.
  - **No runtime authority.** No project role or decision grants authority in a run, and project records are not run events.
  - **Name and trademarks.** A working name, not reviewed (HUMAN-H8).
  - **Standards alignment.** Each standard the project implements stays under its own project's governance, trademark and membership rules. Heniochos claims no affiliation, endorsement or membership and joins nothing without the operator's separate authorization. The table lists six standards, each "none claimed".
- **`SECURITY.md`** (REQ-PLAT-603, REQ-PLAT-604):
  - **Status.** No contact is named and no route has been set up or exercised (HUMAN-H9). Report nothing publicly meanwhile.
  - **Supported versions.** "None: nothing has been released", with the support policy for after release.
  - **L4's disclosure and response targets,** taking effect when the route is staffed.
  - **The private-evidence rule.** Encryption from the first write under separately held keys, pointing at the ledger's content store (the erasure scope's data key; T33), the `keystore` part (T32) and the `contracts/authority` types. Only reviewed metadata is public. Until those exist, the audit store refuses a confidential attachment (ADR-083).
- **Checks.** `governance.test.mjs` holds each artifact's required statements and the absence of claims. `scanPublishedText` (ADR-092) finds any address, handle, provenance wording or trademark claim. Each row is reported `release-gate` (D-T16-3), and the operator's work is scheduled as `P` rows (D-T16-5 for HUMAN-H9, D-T16-6 for HUMAN-H8).

## Consequences

- At the release gate the operator fills the roster and the security contacts, sets up and exercises the private route, and records the name review. These files then change in that release's ticket.
- The disclosure targets are documented now but take effect only with staffing, so no support is implied before then.

## Alternatives considered

- **Naming the operator or using an email alias.** The build rule forbids personal details, and an alias would claim a route that has not been exercised.
- **Leaving the artifacts until the release gate.** The rows require documented processes now, at the engineered layer.

## Revisit trigger

The operator's HUMAN-H9 or HUMAN-H8 completion, a first outside contribution, or an operator decision to join or align with a foundation.
