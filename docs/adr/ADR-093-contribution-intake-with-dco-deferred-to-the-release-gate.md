# ADR-093: Contribution intake, with DCO sign-off deferred to the first public release gate (SD-016; Amendment 1, A-05)

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T16
- **Requirement ids:** REQ-PLAT-601 (release group, `release-gate`)
- **Spec:** §13.3; §3.6 (the Release group, 22 rows after Amendment 1); REQ-ARCH-1502 (3); Amendment 1 entries R05b, R05a, E012–E014 and item A-05; L4 Part A ("Contribution intake", L4:147) and L4:437; OQ-17 and its consequence, verbatim in `a1-operator-answers.md`

## Context

REQ-PLAT-601 requires DCO 1.1 certification, explicit inbound terms and third-party provenance for contributions, without inferred employer or generated-work rights. The round-1 chain's commits are agent-authored and carry no DCO sign-off. The operator answered OQ-17 "Defer to release gate (Recommended)", with the option text "DCO becomes a HUMAN row at the first public release gate; round 1 does not enforce it on the chain's history." The consequence was answered "Re-home to release group (Recommended)": "Amend REQ-PLAT-601 into the release group: it closes at the first public release gate, reported 'release-gate', and never blocks round-1 exit." Amendment 1 recorded the record entries, and its A-05 item says: "Yes: deferring DCO is a governance decision. The ADR lands in T16." This ADR is that governance record and SD-016's, as the contract allows.

## Decision

- **The intake terms** are a governance artifact, `CONTRIBUTING.md`:
  - **Inbound equals outbound:** Apache-2.0, no additional terms, the contributor keeps the copyright, and there is no CLA or assignment.
  - **No inferred rights:** none from an employment relationship, and none in generated output, which is accepted only from an accountable human who certifies it.
  - **DCO 1.1 sign-off.** A `Signed-off-by:` trailer is a rights certification, not a signature or an assignment. The text is cited by name and URL rather than reproduced, since it may not be changed.
  - **Third-party provenance.** Disclosure with source and licence. OSI copies go through the copied-source ledger (ADR-091). No copyleft copy enters an Apache-2.0 package, and no non-OSI material enters at all. Interop uses documented wire formats only (REQ-POS-100).
- **Deferral.** DCO sign-off is not enforced on the commits of round 1, and that history makes no DCO claim. No check, hook or workflow enforces it: there is no LV-11 entry for REQ-PLAT-601 and no commit-message hook. The operator decides how the DCO applies to that history at the first public release gate, before anything is published (HUMAN-H16, trigger GATE-G2).
- **Status.** REQ-PLAT-601 is reported `release-gate`, at the engineered layer. It closes at the first operator-approved release gate (REQ-ARCH-1502 (3)) and never blocks round-1 exit. Its owner in the index, T16, is unchanged. A `P` row (D-T16-4) schedules the operator's decision, and a `V` row (D-T16-3) holds the release-group closure.

## Consequences

- The chain's history carries no sign-offs. At the release gate the operator may sign off going forward, rewrite or attest the history, or publish a statement. That choice is withheld here.
- T112's release collection consumes this record (SD-016) when it assembles the release's contribution evidence.

## Alternatives considered

- **Agent sign-offs on chain commits.** An agent cannot make the DCO's personal certification. OQ-17 rejected enforcing it in round 1.
- **A commit-message check now.** It would enforce a rule the operator deferred, and it would block the chain.

## Revisit trigger

The operator's HUMAN-H16 decision at the first public release gate, or any decision to accept outside contributions before it.
