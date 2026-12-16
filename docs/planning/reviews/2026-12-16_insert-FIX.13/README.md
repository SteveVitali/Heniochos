# Insert FIX.13: fresh-context review record

Recorded 2026-12-16 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/101k_FIX.13__net-grant-run-end.md`, a fix the coordinator routed from the net-grant OPEN FINDINGS line that T100e's close added (worker ruling 3 for T100e, point 4). It is not one of T100's run-time inserts.
- **The finding:** T100e's worker probed a composed run whose user policy held a `net.fetch` grant, and the run did not end within the case's bound.
- **The diagnosis:** no part hung. Over T100's fixture backend, whose capability record (`testkit`'s) states no broker hop, `authority`'s enforceability check refuses a `net.fetch` or `net.connect` grant `unenforceable_bound` at admission. The header group then ends `ledger.run.refused`, in place of `ledger.run.started`. The probe's wait, like the dry run's `ended`, accepted only `ledger.run.completed` or `ledger.run.failed`.
- **The fix:** test code in `reference-agent` only. The dry run's wait accepts every outcome in `contracts.RUN_OUTCOMES`, the test-support `egress_rule` refusal goes, and T100's `Injection` gains `grants?`, so a dry-run step can enter a grant and read its typed end.

**Its place:** chain row 101k, directly after FIX.11a and before HUMAN-H2, so before T101 and before T104 (LV-05) runs egress on a paid leg. It was inserted on FIX.11a's close (719d92bd).

**Its ADR:** ADR-406. It amends ADR-399 decision 4 in its own text, and no landed ADR takes a line.

**The versions:** none move. It changes test code only.

**What its insert adds:** the OPEN FINDINGS line on an egress preset over a backend with no broker hop (review point 2), owner the coordinator (routing): REC.2.

**What its close does:** it appends the CLOSED line for the net-grant finding, and notes to T102's and T104's contracts.

## How it came to be

1. **The drafter** wrote the contract at 9fa7534e, FIX.10's insert (`drafter-return-1.md`, DRAFT-READY), by reading only.
2. **Review round 1** (`review-1.md`): REVISE, with 3 blocking findings, 8 advisory findings and 38 replacements.
   - **Finding 1 (blocking):** the refusal record sits in the header group, in place of `ledger.run.started`, not before the header.
   - **Finding 2 (blocking):** a `net.connect` grant needs its `origin`.
   - **Finding 3 (blocking):** the first mutant was killed only by the case's bound. AC1 now asserts `RUN_ENDS` against `contracts.RUN_OUTCOMES` before any run.
3. **Ruling 1** (`ruling-1.txt`), under the operator's standing delegation:
   - accept all 38 replacements, applied by script, with no further review;
   - rule the drafter's five points: LV-05's dry run keeps the registry preset's GET out; the preset path is an OPEN FINDINGS line at the insert; a broker-hop fixture is left to the legs; the refusal record names the cause only; no requirement is stamped;
   - re-anchor the `dry-run.ts`, `dry-run-scan.test.ts` and `driver.ts` lines at FIX.11a's close, before the insert.

## The files

- `drafter-return-1.md`: the drafter's return, byte-exact.
- `review-1.md`: the review's return, byte-exact.
- `ruling-1.txt`: the coordinator's ruling on round 1.
- `notes.md`: the drafter's reasoning, as revised.
