# ADR-266: A crashed kit child names its cause

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T81 (a separate `test(tooling)` commit, outside T81's budget)
- **Requirement ids:** REQ-KRN-221, REQ-KRN-227
- **Spec:** REQ-KRN-221 (CI-11a); ADR-263 (a failed kit names its cases); ADR-255 (the kit child's cap); coordinator ruling 3 for T81 (`docs/planning/work/_coordinator/2026-11-26-T81-ruling-3.txt`), on the operator's flake rule (addendum 9, answer 16, received 2026-11-25T16:07:21.972Z: "Name the case, rerun (Recommended)")

## Context

In T81's matrix run 1, `krn-221.conformance-kits` failed on Node v26.13.0 only, with `kit-run-crashed` for the unchanged context kit, and named no cause. `runInChild` (tooling/graph/example-run.mjs) returns null when the child prints no report, and drops `spawnSync`'s `error`, `signal` and `status`. So a child killed at CI-11a's 180 s cap could not be told apart from one that exited without a report. The build's flake rule asks that a check failing without naming its cause first be made to name it.

## Decision

- **`runInChild`.** It takes an optional `onCrash` callback. When the child prints no report, the callback receives `{ code, signal, status, ms, cap }`:
  - `code` is the spawn error's code (`ETIMEDOUT` at the cap);
  - `signal` is the signal that ended the child (`SIGTERM` at the cap);
  - `status` is its exit status;
  - `ms` is its elapsed milliseconds, measured around the spawn;
  - `cap` is the timeout it ran under.

  It never carries stdout or stderr, so no path or output from a child enters a record. The return value is unchanged, so R9's example runner and the composition census keep their behaviour.
- **`runKit`.** It returns that `cause` beside `reason: "kit-run-crashed"`. It takes an optional `cap`, which defaults to `KIT_CHILD_TIMEOUT_MS`. The tests inject a short one; no caller passes one, and ADR-255's test holds both facts through the syntax tree.
- **`conformanceKitsCheck`.** It records a failed run's part details through `failedEntry`, which includes the `cause`. The finding keeps its shape (`REQ-KRN-221`, `kit-run-crashed`, the kit's path), so LV-11's check-result record is unchanged.
- **The krn-221 message.** The test's `failedCases` message adds `<part> child kit-run-crashed: code …, signal …, status …, <ms> ms of a <cap> ms cap` (`causeText`), as ADR-263 does for failed cases.
- **Tests** (`tooling/test/standalone.test.mjs`, "a crashed kit child names its cause (ADR-266)"):
  - a child that never exits, under an injected 1,500 ms cap, shows `ETIMEDOUT`, `SIGTERM` and the cap in the details and in the message;
  - a child that exits 3 with no report shows status 3, and none of its output.

  Neither test sleeps.

## Consequences

The next crashed kit child names its cause. A timeout at the cap gets START's one load-attributed rerun; any other cause blocks. The size, about 140 lines with this record, is recorded apart from T81's budget.

## Alternatives considered

- **Changing `runInChild`'s return value to an error object.** Every reader would change: R9 and the census treat any non-report as their own `*-crashed` codes. A callback keeps them unchanged.
- **Carrying stderr's last line.** It could hold a path or a secret-shaped string from a child; the ruling forbids output text.

## Revisit trigger

A kit child crash whose cause these fields cannot tell apart, or a reader of the finding record that needs the cause in the finding itself.
