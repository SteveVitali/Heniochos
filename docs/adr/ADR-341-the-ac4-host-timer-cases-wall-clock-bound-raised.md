# ADR-341: The AC4 host-timer cases' wall-clock bound raised

- **Status:** Accepted
- **Date:** 2026-12-04
- **Ticket:** T94n.2a
- **Requirement ids:** none stamped. It bounds two `sdk` package test cases in `packages/sdk/test/composed-tools.test.ts`.
- **Spec:** none changed. Amends ADR-302 decision 6's bound ("each under 10 s"), set by worker ruling 1 for T94d, point 3. Follows ADR-333 and ADR-267 in form. ADR-197 applies: a test that sets its own bound keeps it.

## Context

T94d's AC4 block has two host-timer cases:
- "settles a killed shell call timeout/hard/unacknowledged, equal to kernel.interrupt.applied, and abandons a call stopped before its marker" (`:613` at T94n.2a's base);
- "fails both cases with a plane that settles by SD-139's timeoutOutcome and withholds the stop from the gate's dispatch" (`:648`).

Each runs a whole composed run whose `shell` and `edit` calls declare a 200 ms deadline (`shortDeadlines`), so the kernel's deadline fires on the host timer with the fixed 5 s grace. Each then asserts its measured time, `s.ms`, under 10,000 ms. ADR-302 decision 6 records that bound. No other test, check or ADR asserts it:
- the cases pass no timeout argument of their own, so ADR-214's whole-tree list does not hold them;
- `tooling/test/test-bound.test.mjs` holds the turbo bound and the default timeout arguments;
- ADR-255's syntax-tree rule holds the kit child's cap.

**Measured,** each a failure of that wall-clock check alone, with every other assertion of the case passing:

| gate | line | `:613` case | `:648` case | load | swap used |
|---|---|---|---|---|---|
| T94n, run 1 (2026-12-03) | v26 | 14,480 ms | 10,584 ms | 26.99 to 19.70 (42.10 seen) | 7,754 to 14,931 MiB |
| T94n.2a, run 1 (2026-12-04, 17:49Z to 18:07Z) | v24 | passed | 21,232 ms | 14.18 to 12.63 (5-min 15.18) | 18,304 of 19,456 MiB (18:08Z) |
| T94n.2a, run 3 (18:45Z to 19:07Z) | v24 | 14,263 ms | 13,809 ms | 9.15 to 18.82 (5-min 24.26) | 14,658 to 14,126 of 15,360 MiB |

- In the same runs, the other line passed both cases. In T94n.2a's run 3, v26 took 9.12 s and 10.13 s.
- T94n.2a's run 1 LV-11 and run 3 LV-11 each re-ran the v24 `sdk` tests that had failed; both cases passed there.
- The swap came from other work on this machine: about 24 GB was wired by a long-running virtual machine (worker ruling 1 for T94n.2a, point 1).
- **Not established:** nothing was measured on the base tree at this load. T94n.2a's change does not reach these cases' path: its kernel members act only in a resume's restore.

**The operator's answer** (addendum 23, item 35, received 2026-12-04T19:34:45.196Z; `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `9fc948a8e2720d003409cef6c7eed96fb48de08c7262632d10f16dd7b8a717bc`), verbatim: "Raise to 30 s (Recommended)". The option read: "One separate test(sdk) commit on T94n.2a's branch, with its own ADR, raises both assertions from 10 s to 30 s: still 150 times the 200 ms deadline, with margin over the 21.2 s worst case. Then one whole-gate rerun under the START's rules, and the worker closes."

The coordinator's worker ruling 2 for T94n.2a (`docs/planning/work/_coordinator/2026-12-04-T94n.2a-worker-ruling-2.txt`, SHA256 `359a9478f1d59aeeddbc882810df707c78f1ae0b79d2296d77dc1aa7e692cc31`) carries the answer to this branch, as one `test(sdk)` commit outside the ticket's size budget.

## Decision

1. **The bound.** Both cases assert `s.ms` under `HOST_TIMER_CASE_BOUND_MS` = 30,000 ms, one named constant in `composed-tools.test.ts`. Its comment cites this ADR and `shortDeadlines`' 200 ms deadline. The comment above the first case's assertion reads "each under 30 s; ADR-341".
2. **Nothing else changes.** Both measured times are still asserted, not removed. No other bound, cap, deadline, grace or case changes, and no whole-tree rule changes, since none holds this bound. `sdk`'s version and API reports do not move, since only a test changes.

## Consequences

- A host-timer case that finishes after 10 s and before 30 s now passes. Such a case still records its time in the run's output.
- A case that hangs still fails at the run's 120 s test timeout (`--testTimeout=120000`), as before.
- The bound says nothing about why a whole composed run slowed from about 6 to 10 s to 14 to 21 s under swap.
- The operator's answer applies the same reading to another wall-clock bound that misses only under swap. Each such change is its own ADR.

## Alternatives considered

The operator declined three options: "Land on run 3 as is", "Free memory, rerun" and "Drop the timing assertions". Dropping the assertions would lose the check that the host timer, not the case's timeout, ends the call.

## Revisit trigger

- Either case over 15 s in a gate at load below 15.
- Either case past 30 s in any gate.
- A timer seam on the composed run (ADR-302 decision 6), which would let these cases run on an injected clock.
