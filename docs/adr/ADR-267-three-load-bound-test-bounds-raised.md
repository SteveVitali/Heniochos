# ADR-267: Three load-bound test bounds raised: the kit child cap, krn-221, and two context cases

- **Status:** Accepted
- **Date:** 2026-11-26
- **Ticket:** T81 (a separate `test` commit, outside T81's budget)
- **Requirement ids:** REQ-KRN-221, REQ-KRN-517, REQ-POS-1301
- **Spec:** ADR-255 (the kit child's cap), ADR-214 (the whole-tree bound), ADR-197 (the 120 s default), ADR-266 (a crashed kit child names its cause); coordinator ruling 4 for T81 (`docs/planning/work/_coordinator/2026-11-26-T81-ruling-4.txt`)

## Context

The operator answered addendum 11, item 18, received 2026-11-26T03:13:15.210Z: "Raise the bounds (Recommended)". The option read verbatim:

> One separate test commit in T81, with an ADR: the kit child cap goes from 180 s to 300 s, the all-kits check from 600 s to 900 s, and the two named context tests from 120 s to 300 s. Every time is still measured and recorded, and nothing is removed. Then the whole gate reruns once. About 1.5 hours.

The measurements behind it, each at a recorded load on a 12-CPU host:

- **T81's gate 2** (`docs/build/runs/T81.md`; the blocked-2 return).
  - Matrix run 1, v26.13.0, load 37 to 46: `compaction.test.ts` › pairing › "over 200 generated histories…" timed out at 153,000 ms, and `state.test.ts` › "state-pres.grid summarize-oldest/summarise" at 123,554 ms, against 120,000 ms.
  - The rerun, v24.22.2, load 33 to 39: the same pairing case timed out again, at 126,427 ms.
  - The rerun, v26.13.0: krn-221 took 498,757 ms. It reported the context kit's child, named by ADR-266 as "code ETIMEDOUT, signal SIGTERM, status none, 180018 ms of a 180000 ms cap".
  - In T81's gate 1, krn-221 took 465,169 ms (v24) and 409,420 ms (v26).
- **T79's gate run 2** (`docs/build/runs/T79.md`).
  - Run 1: the same two cases timed out on v24 at load 32 to 43 (141,994 and 134,929 ms). On v26, krn-221 (530,994 ms) found the context kit's child past its 180 s cap, and one `runKit` alone then ran 191,084 ms at load about 40.
  - The rerun: the pairing case timed out again (140,563 and 167,023 ms), and so did the grid cell (138,616 ms).

None of these failures came from a change to `context`, which T79 and T81 do not touch.

## Decision

The `test` commit changes exactly these bounds:

- **The kit child cap.** `KIT_CHILD_TIMEOUT_MS` (tooling/graph/example-run.mjs) goes from 180,000 to 300,000 ms, for every kit. `runInChild`'s 60,000 ms default for examples and censuses is unchanged. ADR-255's test now holds the cap at 5 × `CHILD_TIMEOUT_MS`.
- **krn-221's bound.** `krn-221.conformance-kits` takes its own named bound, `KRN_221_TIMEOUT_MS` = 900,000 ms (tooling/test/whole-tree.mjs).
  - Its list entry names it in a new `bound` field. Every other case and hook on ADR-214's closed list keeps `WHOLE_TREE_TIMEOUT_MS` at 600,000 ms.
  - `whole-tree.test.mjs` reads the named bounds (`BOUNDS`) by their import. It holds each listed entry to the bound it names (`listed-with-another-bound`), holds that only krn-221 names one, and gains a tenth mutation.
  - No outer limit cuts krn-221 below 900,000 ms: vitest's explicit per-case timeout wins over the wrapper's `--testTimeout`, and neither turbo nor the matrix runner has a timeout of its own.
- **The two context cases** go from ADR-197's 120,000 ms default to an explicit per-case 300,000 ms each:
  - `compaction.test.ts` › pairing › the "over 200 generated histories" case;
  - `state.test.ts` › "state-pres.grid summarize-oldest/summarise", through a `LONG_CASES` table that the case-name test holds to real case ids.
- **Nothing else changes.** No case is removed, skipped, reduced or made cheaper, and no other bound moves. Every time is still measured and recorded at each gate.

## Consequences

- **What this amends.**
  - It raises ADR-255's 180 s cap, which came from addendum 6.
  - It gives krn-221 a bound of its own beside ADR-214's.
  - It gives the two cases explicit bounds past ADR-197's default.
- **The cost.** A child, krn-221 or either case can now take longer before failing, so a real hang in them costs up to 300 s or 900 s before it is reported. The kit child names its cause when it is cut (ADR-266).
- **Size.** About 70 changed lines of code and tests, and this record, outside T81's budget.

## Alternatives considered

- **Rerunning at a lower load only.** The build's rule takes no pass by rerun, and the host's load comes from outside the build.
- **Making the cases cheaper**, with fewer generated histories or a smaller grid. The operator's option keeps every case whole.

## Revisit trigger

At two-thirds of each new bound, at any measured load:

- a kit child over 200 s;
- krn-221 over 600 s;
- either context case over 200 s.
