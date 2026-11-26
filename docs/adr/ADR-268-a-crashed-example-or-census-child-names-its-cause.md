# ADR-268: A crashed example or census child names its cause

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T81 (a separate `test(tooling)` commit, outside T81's budget)
- **Requirement ids:** REQ-DX-150, REQ-KRN-224
- **Spec:** ADR-266 (a crashed kit child names its cause), ADR-255 (the child caps); coordinator ruling 5 for T81 (`docs/planning/work/_coordinator/2026-11-26-T81-ruling-5.txt`), widening ruling 3 (`2026-11-26-T81-ruling-3.txt`), on the operator's flake rule (addendum 9, answer 16, received 2026-11-25T16:07:21.972Z: "Name the case, rerun (Recommended)")

## Context

In T81's gate 3, LV-11's `dx-150.example-index` failed with `r9.example-run-failed` at `examples/index.csv:13`. The keystore example's details read `example-run-crashed`, and named no cause. Ruling 3 had kept R9's example runner and the composition census unchanged when it made a crashed kit child name its cause (ADR-266). Ruling 5 widens that rule to them.

## Decision

- **R9's runner.** `runExampleOnBareLoop` passes `runInChild`'s `onCrash` and returns the crash's `cause` beside `example-run-crashed`. The cause is `{ code, signal, status, ms, cap }`, with no stdout or stderr. R9's per-part details carry it, and so do `dx-150`'s.
- **The census.** `runCompositionCensus` does the same for `census-run-crashed`. `krn-224`'s details now record a failed census as `{ status: "fail", reason, cause }`.
- **Unchanged.**
  - Finding records keep their shape.
  - No cap or bound changes: examples and censuses keep `runInChild`'s 60,000 ms default. Each runner takes an optional `cap` whose default is that one, for the tests. No production caller passes one, and ADR-255's test and the documents-example test hold that through the syntax tree.
- **`causeText`.** It is defined in `tooling/graph/example-run.mjs` and re-exported from `tooling/kits/standalone.mjs`. It writes the cause as one line for R9's real-tree case and for krn-221's message.
- **Tests.**
  - `tooling/test/examples.test.mjs`, "a crashed example child names its cause (ADR-268)": an example that never exits, under an injected 1,500 ms cap, names `ETIMEDOUT` and `SIGTERM` in R9's details and message. An example that exits 3 with no report names status 3, and none of its output.
  - `tooling/test/composition-census.test.mjs`: a census that exits 5 names status 5 in the details.

  None of them sleeps.

## Consequences

The next crashed example or census child names its cause. A timeout gets START's one load-attributed rerun; any other cause blocks. The size, about 200 lines with this record, is recorded apart from T81's budget.

## Alternatives considered

- **Leaving R9 unchanged and rerunning LV-11.** The flake rule takes no pass by rerun without a named cause.
- **Raising the example cap.** Ruling 5 changes no bound, and the example passed in 5,090 ms when run alone at load 73.

## Revisit trigger

An example or census crash whose cause these fields cannot tell apart, or a reader that needs the cause in the finding itself.
