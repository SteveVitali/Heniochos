# ADR-096: The LV-11 check-result record in the evidence vocabulary

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T17
- **Requirement ids:** REQ-PLAT-402 (shared decisions SD-043 and SD-002)
- **Spec:** §4.4; L7 §3.1–§3.2; T1's LV-11 entry point and record (SD-002, `tooling/lv11/run.mjs`); ADR-026; ADR-044 (a not-run gate is never a pass)

## Context

The coordinator's START asked this ticket to reconcile its outcomes with the record T1's LV-11 entry point writes, rather than add a parallel set, and to record any difference in an ADR. The two sides spell outcomes differently:
- **T1's record** (`lv11.check-result`, schema version 1) gives each check a `status` of `pass`, `fail`, `error` or `not-run`. A not-run check carries a reason code such as `evidence-not-collected`, `licence-review-pending` or `nothing-landed`.
- **The evidence vocabulary** uses `contracts`' `EvidenceOutcome`, which is `passed`, `failed` or `not-run`. T3 registered it as a REQ-ARCH-218 pair member, from L7:96. A not-run outcome also needs a class (ADR-095).

## Decision

- **No third set.** Both spellings stay. T1's record is landed, deferral rows already cite its statuses and reasons in their verification text, and SD-002 keeps it T1's. `EvidenceOutcome` is a registered closed sum, so renaming it would be a breaking `contracts` change for no gain. `not-run` is spelled the same on both sides. Reason codes keep T1's grammar, `^[a-z0-9][a-z0-9.-]*$`, which `testkit` exports as `REASON_CODE`.
- **One lift.** `checkResultEvidence(entry)` in `tooling/kits/evidence.mjs` maps one record entry into the vocabulary:

  | T1 status | evidence outcome |
  |---|---|
  | `pass` | `passed` |
  | `fail` | `failed` |
  | `error` | `failed`, with T1's own `check-error` code as its reason, so it stays distinguishable |
  | `not-run` | `not-run`, keeping its reason code, with its class from `NOT_RUN_CLASSES` |

  An unknown status is refused as `check-status-unknown`. A reason with no class is refused as `not-run-unclassified`. A class is never guessed.
- **The classes of today's reasons.**
  - `blocked`: the check's subject, evidence, review or authority is missing. That covers `evidence-not-collected`, `example-not-run`, `licence-review-pending`, `no-audit-records`, `no-covered-package-landed`, `no-example-landed`, `no-generator-armed`, `no-product-package-landed` and `nothing-landed`.
  - `unavailable`: a resource is absent here. That is `closure-not-installed`.
  - `skipped`: no LV-11 reason today, because the entry point runs every registered check.
- **Drift is a test failure.** `tooling/test/evidence.test.mjs` scans every registered check module for `notRun: "<code>"` literals and requires each to have a class. A ticket that adds a reason adds its class in the same change. The test also requires each class to be one of `testkit`'s `NOT_RUN`, and a lifted not-run entry to validate as an attempt.
- **The record is unchanged.** Its schema, its summary counts and the entry point's exit rule stay T1's.

## Consequences

- T106 and T121 can attach LV-11 results to an evidence report without reinterpreting them. A not-run check stays a non-pass, and a check error stays a failure.
- `corpus-not-supplied` is a `fail` finding code, not a not-run reason, so it lifts to `failed`. That matches its red status in a build worktree (ADR-033).

## Alternatives considered

- **Rewriting T1's record to `passed`/`failed`, or adding the class to each not-run entry.** Either redefines SD-002's record, which the plan's review returned to T1, and it breaks the verification text of landed deferral rows.
- **An `errored` evidence outcome.** It would fork the registered closed sum. T5's `errored` belongs to scorer outcomes, a different record.
- **A class table inside `testkit`.** It would ship the build's LV-11 reason codes in a published library.

## Revisit trigger

T1's record gains a schema version 2, or a check returns a reason that fits none of the three classes. Another trigger is a gate ticket needing the lift as a published API rather than build tooling.
