# ADR-089: The release-group dependency rules, engineered

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T15
- **Requirement ids:** REQ-PLAT-209, REQ-PLAT-215, REQ-PLAT-216 (release group, `release-gate`)
- **Spec:** §13.2; §3.6 (the Release group: closes at the operator-approved release gate, REQ-ARCH-1210); L3 §4.3 ("Dependency ownership", "Rollback"); REQ-ARCH-1502 (3)

## Context

These three rows are in the release group. They have no LV-11 leg and are built at engineered. They close at the first operator-approved release gate, never at round-1 exit.

## Decision

- **pnpm only (REQ-PLAT-209).** `checkInstaller(installer, rules)` admits a Heniochos-managed extension install only from an installer in `rules.install.installers.conformant` (`["pnpm"]`) at an exact version. Anything else is refused with `supply-chain/installer-not-conformant`. `admitExtensionInstall` applies the check first (ADR-087).
- **Cadence and triggers (REQ-PLAT-215).** These are policy data in `rules.updates`:
  - a weekly proposal (`proposalCadenceDays: 7`, used by `nextProposalDue`);
  - a monthly direct-dependency health review (`directHealthReviewDays: 30`);
  - six immediate re-review triggers.

  `planUpdate(from, to, rules)` reports each trigger over the two versions' facts:

  | trigger | raised by |
  |---|---|
  | `security` | a non-`MAL` advisory on either version |
  | `malware` | a `MAL-*` advisory |
  | `ownership` | a changed publisher or maintainer set |
  | `licence` | a changed licence |
  | `native-payload` | a new native payload or install step |
  | `protocol-api` | a major-version or protocol change |

  Automation never merges and never grants an exception (`automation`).
- **Rollback (REQ-PLAT-216).** `checkRollback` refuses a target that is not retained by exact id and digest (`rollback-not-retained`), that is revoked (`rollback-revoked`), or that comes from another source (`rollback-source-changed`). The target must also be admitted, by a `dependency-admission@1`, under the current trusted policy digest:
  - an admission under any other policy is `rollback-policy-not-current`, so a lowered floor never admits it;
  - a non-admit is `rollback-policy-fail`.
- **Recording.** Each row is reported `release-gate` in the PR and `BUILD_INDEX.md`, and each has a DEFERRALS row that closes at the first operator-approved release gate.

## Consequences

- T112's release collection and the update automation of later rounds consume these functions and the policy data. No automation is built here.
- The retained and revoked lists come from the audit store. `admission.revoked` belongs to later owners (ADR-080).

## Alternatives considered

- **Allowing npm for extension installs with a conformance flag.** REQ-PLAT-209 requires full-closure conformance first, and none exists.
- **Rollback checked against the policy the old version was admitted under.** That policy may have had a lower floor.

## Revisit trigger

Another installer passes full-closure conformance; the operator changes the cadence; or revocation records gain an owner.
