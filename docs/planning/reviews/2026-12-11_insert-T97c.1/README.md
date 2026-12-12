# Insert T97c.1: fresh-context review record

Recorded 2026-12-11 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/098c_T97c.1__census-run.md`: the C0 secret-path census on the composed build.
- **What it is:** the last of T97's four run-time inserts. The coordinator's ruling 1 for T97 kept the kits at T97 (ADR-379, PR #182) and moved the rest to inserts: T97a, the S1 probes (ADR-380, PR #183); T97b, the broker probe set (ADR-381, PR #184); T97c, the census scanner (ADR-382, PR #185); and **T97c.1, the census run** (this insert). Ruling 1 for the T97 split, point 3, divided the census between T97c and T97c.1.
- **Its place:** the second chain row 98c, directly after T97c and before T98. It is inserted on T97c's close (4fe871ea, PR #185).
- **Its ADR:** ADR-383, which records SD-103.

**What it lands** (tooling cases; no package source):
- **The C0 census** on the fixture backend, through T97c's command, with each C0 class bound and the others' refusals recorded. It reads clean, with each pass's positive control found.
- **The residual census** for rows 11 and 13 (ruling 6, below). Its finds are pinned and recorded as residuals.
- **The OS-reached rows** on the real backend, in the one real-backend file, in T97a's and T97b's forms.
- **The path subset by tier,** with the residuals and the C1 rows; ADR-383; D-T97-1's flip; and REQ-SEC-445's LV-05 leg row and the REC.2 row.

## How it came to be

1. **The draft.** The split's fresh drafter wrote the census whole at T96c's close (810591cb), while T97 built.
2. **Round 1** read the drafts at 810591cb (`review-1.md`) and returned REVISE. Point 3 of ruling 1 for the split divided the census into T97c's scanner and this run.
3. **Revision 1.** The drafter split the census.
4. **Round 2** read this contract in full at T97's close (84c5065b; `review-2.md`). Ruling 4 for the split applied its replacements.
5. **T97a, T97b and T97c landed** (PRs #183 to #185).
6. **The re-anchor.** The drafter re-anchored this contract at T97c's close: 12 anchors, 20 names, 25 records and no substantive change. It wrote in the scanner's interface as built (ADR-382) and T97b's forms (ADR-381).
   - **It named one difference:** T97c's pattern pass reports any credential-shaped value, so residual rows 11 and 13 could not read clean in the C0 census.
7. **Ruling 6 for the T97 split** (`ruling-6.txt`):
   - Rows 11 and 13 leave the C0 census and run in a residual census of their own, with a known-format and an unknown-format value per row.
   - Its finds are pinned and recorded as residuals.
   - A known-format value in a sink that a landed redactor covers is a stop.
   - `apply-ruling-6.py` applied it to the re-anchored files. As with rulings 4 and 5, no further review round ran.
8. **The insert,** on T97c's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote, split and re-anchored it, and two read-only reviewers, each in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | T97c.1 text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 810591cb | REVISE (7 blocking, 3 advisory, all drafts; the census then whole) | draft 1's census |
| 2 | `review-2.md` | 84c5065b | REVISE (2 blocking, 5 advisory) | `b4a7cccc` |

**The re-anchor's validator run** gave 0 violations, the accepted warnings and T97c.1's reqindex line. The filled PHASE LOG line was 1,357 bytes before ruling 6, and 1,411 after it.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,660. A measured line count is never multiplied by the factor.
- **T97c.1:** about 360 raw with the residual census: about 1,224 at 3.4 times, 1,044 at 2.9, and about 784 at the measured rates of T97b's cases and real-backend probes.
- **The checkpoint** falls after the fixture-backend run, at about 1,140 measured lines. The named cut there is deliverable 2, the OS rows.

## The coordinator's edits

- **Ruling 6** (above), applied before the insert.
- **At the insert:** D-T97-1's note takes the full stamp, since its row already holds the insert's date. T104 takes its SD-103 amendment note.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. They also covered T97a, T97b and T97c; their findings on those files are recorded with those inserts.
- `ruling-6.txt` is the coordinator's ruling, byte-exact.
- `notes.md` is the drafter's reasoning. Its § 14 lists the re-anchor's changes, and § 15 ruling 6's. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 810591cb, 84c5065b, 264fc1ee, 81ac8372 and 4fe871ea, with `git show`, `ls-tree`, a path-limited `grep`, `archive` and the allowed `diff` forms. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **Both reviews** read in the same read-only forms at their commits, plus one `archive` each for the validator's run. Each wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
