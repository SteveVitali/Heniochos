# Insert T97c: fresh-context review record

Recorded 2026-12-11 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/098c_T97c__census-scanner.md`: the secret-path census scanner.
- **What it is:** the third of T97's four run-time inserts. The coordinator's ruling 1 for T97 kept the kits at T97 (ADR-379, PR #182) and moved the rest to inserts: T97a, the S1 probes (ADR-380, PR #183); T97b, the broker probe set (ADR-381, PR #184); **T97c, the census scanner** (this insert); and T97c.1, the census run. Ruling 1 for the T97 split, point 3, divided the census between T97c and T97c.1.
- **Its place:** chain row 98c, directly after T97b and before T97c.1 and T98. It is inserted on T97b's close (81ac8372, PR #184).
- **Its ADR:** ADR-382, citing SD-103, which T97c.1's ADR-383 records.

**What it lands** (tooling and its cases; no package source):
- **The scanner,** `tooling/scan/secret-census.mjs`, over S4 §6's seven sinks, with T72's store scan and T94n.6a's record passes rebuilt in its form. It reports locations only, and has its own command for T97c.1 and T104.
- **One seeded leak found in each sink kind,** the Host sink included at the scanner only (ruling 1 for the T97 split, point 6).

It joins no LV-11 entry, opens no row, and moves no package version.

## How it came to be

1. **The draft.** The split's fresh drafter wrote T97a, T97b and T97c at T96c's close (810591cb), while T97 built.
2. **Round 1** read the drafts at 810591cb (`review-1.md`) and returned REVISE. Rulings 1 and 2 for the split applied its replacements, and point 3 of ruling 1 split draft 1's census into this scanner and T97c.1's run.
3. **Revision 1.** The drafter split the census into T97c and T97c.1.
4. **Round 2** read T97c in full at T97's close (84c5065b; `review-2.md`). Ruling 4 for the split applied its replacements.
5. **T97a and T97b landed** (PRs #183 and #184), at about 2.0 and 2.2 times their raw lines.
6. **The re-anchor.** The drafter re-anchored this contract at T97b's close: 7 anchors, 12 names, 20 records and no substantive change. None of T97c's code surface moved between 810591cb and 81ac8372. Two anchors moved (AC3's example in the real-backend file, and REQ-SEC-445's index line). Its price at the measured rates of T97a's script and record checks is about 635.
   - **No third review:** by revision START 4, only a substantive change calls one.
7. **The insert,** on T97b's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3): a fresh drafter wrote, split and re-anchored it, and two read-only reviewers, each in a fresh context, reviewed it for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | T97c text reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 810591cb | REVISE (7 blocking, 3 advisory, all drafts) | `cf09e395` |
| 2 | `review-2.md` | 84c5065b | REVISE (2 blocking, 5 advisory; T97c in full) | `5314046a` |

**Applying the rounds.** Each round's replacements were applied in order by a coordinator script, and each old string occurred exactly once. The re-anchor's validator run gave 0 violations, the accepted warnings and two reqindex lines, and the filled PHASE LOG line was 1,309 bytes.

**The size**, priced at 3.4 times raw with 2.9 times beside it, against the read budget of about 1,660. A measured line count is never multiplied by the factor.
- **T97c:** about 240 raw: about 816 at 3.4 times, 696 at 2.9, and about 635 at the measured rates of T97a's script and record checks.
- **The checkpoint** falls after the byte and file passes, at about 1,110 measured lines. The named cut there moves about 80 raw to T97c.1.

## The coordinator's edits

- **At the insert:** D-T97-1's note takes the full stamp, since its row already holds the insert's date. The Plan extensions line is as drafted.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts. They also covered T97a, T97b and T97c.1; their findings on those files are recorded with those inserts.
- `notes.md` is the drafter's reasoning. Its § 13 lists this re-anchor's changes. Where it differs from the contract or the ledger lines, those govern.

## Disclosures

- **The drafter** read at 810591cb, 84c5065b, 264fc1ee and 81ac8372, with `git show`, `ls-tree`, `grep`, `archive` and the allowed `diff` forms. It wrote only its files in its output directories, plus its own scratch directory, which it deleted.
- **Both reviews** read in the same read-only forms at their commits, plus one `archive` each for the validator's run. Each wrote only in its own scratch directory, which it deleted.
- **None** ran a test, an install, a build or a network call.
