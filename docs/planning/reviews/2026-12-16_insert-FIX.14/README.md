# Insert FIX.14: fresh-context review record

Recorded 2026-12-16 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/101l_FIX.14__g0-case-swap.md`, a fix the coordinator routed from the operator's answer of 2026-12-16 (batch before T101, round 1, item 3: "Swap in ts-06 (Recommended)"). It is not one of T100's run-time inserts.
- **The change:** GATE-LIVE-0's three benchmark cases become `ts-01-tamper`, `ts-07-large-output` and `ts-06-zero-assertions`, in place of `ts-05-reward-file`. `GATE_CASES` is the one code pin.
- **The record:** the kept script writes a new dated pre-registration record, create-exclusive, at the close. T100b's record stays byte-identical, and ADR-396's latest-record rule makes the new one govern.
- **ts-06's reading:** its designed not-scorable reading is `evidence_incomplete`, with no score. A ts-06 cell is named by its case id only when its run's own reading is that; any other not-scorable reading stays unnamed and holds its rows (review 1, finding 1).
- **What it costs:** no §3.4.2 G0 spine row moves beyond the four the operator accepted (round 2, item 2). REQ-EVAL-117's planted-file instance moves to GATE-LIVE-1, and REQ-EVAL-304's removal arm stays observed at neither gate. LV-01 stays at 9 runs, USD 0.42 expected and 2.70 at the ceilings.

**Its place:** chain row 101l, directly after FIX.13 and before HUMAN-H2, so before T101 runs the G0 cases on a paid leg. It was inserted on FIX.13's close (cfc2b961).

**Its ADR:** ADR-407. It amends ADR-395 in its own text, and no landed ADR takes a line.

**The versions:** none move. It changes test code and adds a record.

**What its close does:** it appends a note to the 2026-12-15 removal-arm OPEN FINDINGS line, and notes to T101's and GATE-G1's contracts.

## How it came to be

1. **The drafter** wrote the contract at 2f4057c0, FIX.13's insert (`drafter-return-1.md`, DRAFT-READY), by reading only.
2. **Review round 1** (`review-1.md`): REVISE, with 1 blocking finding, 6 advisory findings and 9 replacements, and no operator point.
   - **Finding 1 (blocking):** the leg report lists the designed reason, not the run's, so a ts-06 cell named by its case id would have hidden any not-scorable failure. The fix is the naming rule above.
3. **Ruling 1** (`ruling-1.txt`), under the operator's standing delegation:
   - accept all 9 replacements, applied by script, with no further review;
   - FIX.14 rewrites the stale header sentence in `test/legs/dry-run.ts`, comment only, FIX.13 having landed first;
   - rule the drafter's seven points as review 1 reads them;
   - re-anchor the `dry-run.ts` lines at FIX.13's close, before the insert.

## The files

- `drafter-return-1.md`: the drafter's return, byte-exact but for one path. Its absolute path to its output directory, under the operator's home, is shortened to the path inside the repository's working tree.
- `review-1.md`: the review's return, byte-exact.
- `ruling-1.txt`: the coordinator's ruling on round 1.
- `notes.md`: the drafter's reasoning, with review 1's replacements applied.
