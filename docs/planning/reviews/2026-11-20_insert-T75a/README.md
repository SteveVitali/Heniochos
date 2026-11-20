# Run-time insert T75a: fresh-context review record

Recorded 2026-11-20 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/076a_T75a__state-manifest-fold-and-state-pres-1.md` splits T75 (the compaction chain) at the state-manifest seam.

## The split

T75's worker returned a plan check before it wrote any code. It sized the contract at about 2,460 changed lines raw, about 3,440 with the build's 40% margin, against a 1,190-line budget read at 1.75×. The coordinator's ruling 1 accepted the cut the plan check proposed:
- **T75a takes** T75's deliverable 5 (the state manifest fold over S1 to S9, and the STATE-PRES-1 battery), its AC9 and the SD-143 ADR.
- **T75 keeps** the compaction body, including its final `state` member, and an exported state port.

Ruling 2, prompted by the draft, made two corrections:
- the state manifest and STATE-PRES-1 are K2-C §5.2 and §5.4, not K2-D;
- the port must pass the run's recorded lineage, not only a `TranscriptView`.

Both rulings are gitignored work files, cited by name and SHA256 in the contract.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript. Both rounds read the repository at 119bab7, T74's close, while T75 was building.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 7 advisory) | `2391fc5f` |
| 2 | `review-2.md` | REVISE (2 blocking, 2 advisory, each a one-line text edit) | `945a513c` |

**No round returned CLEAN.** Round 2's four findings each came with exact replacement text. The drafter applied them word for word, including one optional change round 2 offered, and changed nothing else. The committed contract is `4fa1a486`.

## The operator's answer

Round 1 raised one point for the operator: whether S4's paths and exit codes may be empty at C0. The answer, received 2026-11-20T17:55:17Z through Claude Code AskUserQuestion, was "Empty at C0, for REC.2 (Recommended)". The contract routes it to REC.2 as D-T75a-2.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, with an r2 section.

## Disclosures

- **Round 1** wrote a scratchpad copy of K2, two output files and two checker JSON reports, and deleted them all.
- **Round 2** wrote one scratch copy, as allowed, and deleted it.
- **The harness** saved long tool outputs under the session's `tool-results` directory in both rounds.

## Addendum: a coordinator correction at the commit

The validator's reqindex check reads every id named in a contract's `## Requirement IDs to satisfy and stamp in the PR` section as stamped. That section's one sentence named REQ-KRN-535 and REQ-KRN-539, which T76 stamps, while saying T75a stamps none. Left as it was, it would have raised two warnings outside the build's accepted list and stopped T75a's landing boundary. The coordinator reworded that sentence to point at § Load, which still names both rows; nothing else changed. The committed contract's SHA256 therefore differs from the round-2 revision's `4fa1a486`.
