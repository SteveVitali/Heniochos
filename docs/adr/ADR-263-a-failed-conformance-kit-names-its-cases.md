# ADR-263: A failed conformance kit names its cases

- **Status:** Accepted
- **Date:** 2026-11-25
- **Ticket:** T79 (a separate `test(tooling)` commit, outside T79's budget)
- **Requirement ids:** REQ-KRN-221, REQ-KRN-222 (the check's own reporting; no requirement's behaviour changes)
- **Spec:** CI-11a's conformance-kits check (T19, ADR-101). Coordinator ruling 2 for T79 (2026-11-25), on the operator's answer (Addendum 9, answer 16, 2026-11-25T16:07:21.972Z): "Name the case, rerun (Recommended)".

## Context

T79's final gate run 1 failed one tooling case on Node v26.13.0 only: `krn-221.conformance-kits` found `kit.s3-failed` for `packages/effects/test/kit.ts`. The check's finding names the stage and the kit, but never the failed case. The kit's report carries each case's name and reason, and the check dropped them. The failure did not recur in 22 later runs, so its cause is unknown and cannot be routed.

## Decision

1. `kitOutcome(T, report, where)` (`tooling/kits/standalone.mjs`) reads one part's kit report for `conformanceKitsCheck`. It returns:
   - one finding per failed stage, in the unchanged `{ rule, code, path, line, column }` shape that LV-11's check-result record and other readers use;
   - the part's details entry, which gains `failed` whenever any stage failed.

   `failed` lists each failed case of a failed stage as `{ stage, name, reason }`, as the report carries them. It holds at most `FAILED_CASES` (32) cases, and each name and reason is cut to 200 characters. The entry has no `failed` member when no stage failed.
2. The real-tree krn-221 case in `tooling/test/standalone.test.mjs` passes those cases to its assertion as the message (`part stage name: reason`), so vitest prints them when a kit fails.
3. A test runs a fixture kit with an injected failing S3 scenario through `runKit`. It shows that the case's stage, name and reason reach the details entry and the assertion's message, and that the finding keeps its shape.

## Consequences

- A recurrence names its case, and the coordinator routes a fix (the LEDGER's 2026-11-25 watched finding).
- Readers of `details.parts` see a new optional member only on failure. No reader breaks: LV-11 records `details` as given.
- A scenario's reason is the kit runner's (`scenario-assertion-failed`, `scenario-threw`). Which of a scenario's own checks failed is not reported, because the report does not carry it.

## Alternatives considered

- **Putting the cases in the finding records.** That changes their shape, which LV-11's record and other tests read.
- **Rerunning without naming the case.** Ruled out by the operator's answer: a recurrence would again be unroutable.

## Revisit trigger

Reopen when a kit failure needs more than the scenario's name and reason to route, or when a part's details exceed the bounds.
