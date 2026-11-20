# Run-time insert T76a: fresh-context review record

Recorded 2026-11-20 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/077a_T76a__summariser-role-and-compaction-charging.md` splits T76 (the summariser role, the state block and the context kit) at the summariser seam.

## The split

T76's worker returned a plan check before it wrote any code. It sized the contract at about 2,305 changed lines raw, about 3,230 with the build's 40% margin, against a 1,030-line budget read at 1.75×.
- **The coordinator's ruling 1** accepted the cut it proposed:
  - T76a takes T76's D1 (the summariser role) and D2 (compaction usage and charging), AC1 to AC3, AC9's INJ-06b and INJ-10m, those rows' AC8 legs and STATE-PRES-1's four summariser-stub cells;
  - T76 keeps the state block, its invariants, the kit and the docs page;
  - the ruling also approved widening the compaction record's `handles` bound, which T76 did.
- **Ruling 0** settled the drafter's points:
  - the four moved ids stay indexed to T76 and T76a stamps them, as T64a did, with four accepted reqindex warnings;
  - REQ-KRN-539 is stamped by T76;
  - an additive driver step on T76's grid is allowed;
  - T76a has its own template-shaped stub texts;
  - a budget of 800, raised to 850 in revision 2.

The rulings are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript. Both rounds read the repository at 99e137f, T75a's close, while T76 was building.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (1 blocking, 9 advisory) | `8f8730d6` |
| 2 | `review-2.md` | CLEAN (2 advisory) | `fe5e1a63` |

Round 2 returned CLEAN. The drafter applied its two advisory findings word for word, and nothing else changed. The committed contract is `d87bd6fb`.

Round 1's blocking finding was real: the summariser's fallback records cannot be written through T75's chain as it landed. T76a may now extend those seams additively: `finish`'s input, `pendingSummary`, `summaryRequest`'s return and `SUMMARIZE_OLDEST_KNOBS`.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, with an r2 section that maps round 1's findings.

## Disclosures

- **Round 1** wrote only the allowed scratch copy. One stray redirect was refused, and one `cd` into the worktree opened no file and ran no git command.
- **Round 2** wrote only the allowed scratch copy.
- Both scratch copies are deleted.
