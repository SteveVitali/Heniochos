# Governance

This file records how project decisions are made. It names roles, not people. The roles are filled and recorded at the first public release gate (HUMAN-H9), and nothing is published before an operator-approved release gate.

## Roster

| Role | Holder | Scope |
|---|---|---|
| Project operator | the project operator | Holds every role until the first public release gate. Ratifies licence, charter, brand and root-key changes. |
| Project lead | not yet named | Convenes decisions. Never approves a release alone. |
| Package owners | not yet named | Review the contributions to the packages they own. |
| Release reviewers (at least two) | not yet named | Approve releases. No one approves their own release alone. |
| Security contacts and backups (at least two) | not yet named | Coordinate private security reports (`SECURITY.md`). |

One person may hold several roles, but never the only approval of their own work.

## Decision process

- **Routine changes** need the author and one independent package owner.
- **Public proposals** cover breaking contract changes, licence or trademark policy, new required dependencies and changes to safety defaults. Each stays open for comment for at least seven calendar days.
- **Ordinary decisions** seek consensus. Otherwise they pass by a recorded majority of the active, non-recused maintainers, with a quorum of two and of more than half the active roster.
- **Licence, charter, brand and root-key changes** need two-thirds of the active, non-recused roster, at least two distinct approvals, and the project operator's ratification.
- **Holds.** No quorum means the decision holds; it never falls back to self-approval. A tied ordinary decision is deferred, then reconsidered with a written alternative.
- **Recusal.** A member with a conflict of interest declares it, and takes no part in the vote or the approval.
- **Appeal.** An appeal goes to two uninvolved maintainers. Where there are not two, the decision holds, and the project operator names an independent reviewer.
- **Authority revocation.**
  - After 90 days without activity, a maintainer is asked privately whether they are available and has 14 days to answer. They are then recorded as emeritus, and their release authority is removed. Restoring it needs the approval of two maintainers.
  - Access may be suspended before a review where that is necessary, with the reasons recorded and a bounded review time.
  - Compromised access is revoked at once.
- **Records.** Decisions are kept, and corrections are appended, never rewritten. No vote transfers a contributor's copyright or rewrites a licence obligation.

## No runtime authority

A project role or a project decision grants no authority inside any Heniochos run:
- no filesystem, network, secret or tool access;
- no approval of a run's effects.

Project decision records are not run events. Authority inside a run comes only from that run's own authorization, through the `authority` part.

## Name and trademarks

"Heniochos" is a working name. It has had no trademark or common-law review; that review is the project operator's, before any publication (HUMAN-H8). The Apache License grants no trademark rights (`NOTICE`, and section 6 of `LICENSE`).

## Standards alignment

Each standard or protocol that Heniochos implements is governed by its own project, under that project's technical governance and its own trademark and membership rules. Implementing a published specification or wire format confers no right to its owner's marks.

Heniochos claims no affiliation with, endorsement by or membership of any foundation, standards body or project. It joins none without the project operator's separate authorization.

| Standard | Used for | Affiliation |
|---|---|---|
| JSON Schema 2020-12 | the record schemas | none claimed |
| JSON-RPC 2.0 | the engine protocol | none claimed |
| Model Context Protocol | tool servers (`tools-mcp`) | none claimed |
| OpenTelemetry | trace export (`trace-otel`) | none claimed |
| SPDX 2.3 | licence expressions and per-target inventories | none claimed |
| Developer Certificate of Origin 1.1 | contribution sign-off (`CONTRIBUTING.md`) | none claimed |
