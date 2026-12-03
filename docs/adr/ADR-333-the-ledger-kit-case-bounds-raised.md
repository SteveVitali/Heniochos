# ADR-333: The ledger kit's case bounds raised

- **Status:** Accepted
- **Date:** 2026-12-03
- **Ticket:** T94m.2
- **Requirement ids:** none stamped; it bounds the ledger kit's package test (`packages/ledger/test/kit.test.ts`).
- **Spec:** none changed. Builds on ADR-197 (a test that sets its own bound keeps it). Follows ADR-267 (T81's raised bounds, the decision the operator's answer names), ADR-271 and ADR-327 in form.

## Context

T94m.2's gate runs 2 and 3 failed in `ledger`'s `test/kit.test.ts` by test timeouts only. `ledger` depends on `contracts` and `testkit` and none of T94m.2's changes. In T94m.1's gate the whole file took about 17 s. The three cases had their own bounds:
- "passes S2, S3 and S4 over the bare loop…" (:19) and "registers S6 for LV-11's CI-11a…" (:70), each 60 s;
- "stages T42's wait seams…" (:96), 30 s.

**Measured,** in seconds for the whole file (bold: the run had a case that timed out):

| run | window (UTC) | load | swap used | v24 | v26 |
|---|---|---|---|---|---|
| gate 2, run A | 07:34 to 07:50 | 59.9 to 14.6 | 22 to 23.5 GiB | **99.6** (:96) | **155.9** (:19, :70, :96) |
| gate 2, run B (the one rerun) | 07:50 to 07:57 | 13.1 to 36.6 | 22 to 23.5 GiB | **151.3** (:19, :70, :96) | not run |
| gate 3 | 08:08 to 08:48 | 42 (75 at 08:17) to 39.5 | 10.9 to 16.4 GB | **156.3** (:70, :96) | 76.4, all passed |

- In run A on v24, the two other cases passed in 33.1 s and 36.4 s.
- The swap came from other work on this machine.
- **Not established:** nothing was measured on the base tree at this load.

**The operator's answer** (addendum 22, item 34, received 2026-12-03T09:38:21.283Z; `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `abd6c0160e0a0200f8b1a4f3149abecc32b22035928c095cdb5247e4dada8b8c`), verbatim: "Raise them (Recommended)". The option read: "One separate test commit in T94m.2 with an ADR, like the earlier decision to raise the T81 bounds: the three ledger kit cases go from 30 s to 120 s and from 60 s to 240 s. Nothing is removed, and every time is still recorded."

## Decision

1. **The bounds.** The two stage cases (:19 and :70) take `KIT_STAGE_CASE_TIMEOUT_MS` = 240,000 ms, and the wait-seams case takes `WAIT_SEAMS_CASE_TIMEOUT_MS` = 120,000 ms. Both are named constants in `kit.test.ts`.
2. **No rule changes.** Nothing in the tree asserts these bounds:
   - ADR-214's whole-tree guard (`tooling/test/whole-tree.test.mjs`) reads `tooling/test` only.
   - `tooling/test/test-bound.test.mjs` holds the turbo bound and the default timeout arguments, not a case's own bound.
   - ADR-255's syntax-tree rule holds the kit child's cap in `runInChild`.
3. **Nothing else.** No case is removed or weakened, and every time is still recorded. No other bound, cap or case changes, and `ledger`'s version does not move, since only a test changes.

## Consequences

- A case that hangs now takes up to 240 s, or 120 s, before it fails.
- The gate takes longer when the machine is loaded. The bound says nothing about why the file slowed from about 17 s.

## Alternatives considered

- **Keeping the bounds and rerunning.** The operator declined it ("Keep them, rerun"), and a repeat timeout is a stop.
- **Reducing the load.** The operator declined it ("I'll reduce the load").

## Revisit trigger

- The file over 60 s in a gate at load below 15.
- A pass that shows the file's time on the base at this load.
