# Run-time insert T93b: fresh-context review record

Recorded 2026-11-28 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/094b_T93b__code-identity-strategy-id.md` is not a split. It is the coordinator's routing of D-T78-3, which T78 found and left to be routed before T94's START.

## The defect and the decisions

- **The defect.** `heniochos/code-identity@1` types `strategy.id` with the generic id pattern, while every strategy binding is a component id (`…#Name`), as `kernel.strategy.bound@1` records it. So a real kernel's takeover through T41's resumer would be refused, and T94's composed run needs resume.
- **Ruling 0 for T93b** settled the drafter's points:
  - the honest type form;
  - `ledger/src/lease.ts`'s pinned digest;
  - the real stores' missing body checks, sent to REC.2 (D-T93b-1);
  - `@1` edited in place;
  - the T103 note;
  - the helper options.
- **The operator decided both points that review round 1 called operator-only** (operator decisions addendum 18, 2026-11-28, through Claude Code AskUserQuestion):
  - "Honest type, 0.34.0 (Recommended)";
  - "Edit @1 in place (Recommended)".
  So `contracts` goes to 0.34.0, breaking, with every peer range.
- **Ruling 1 for T93b** applied review round 1, and moved the reading point to T93a's close (720f65e, PR #118).

The drafter and round 1 read at 02bc072, the insert commit on T93's close. The revision and round 2 read at 720f65e. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (2 blocking, 6 advisory, and two operator-only points) | `aaa5c130` |
| 2 | `review-2.md` | REVISE (2 blocking, 3 advisory), all exact text | `e190fcdf` |

- **Round 1's blocking findings:**
  - `verifyRetry`'s changed binding also changes the plan digest;
  - ruling 0's edits needed applying.
- **Round 2's blocking findings:**
  - The matching takeover would be refused `held` on both real stores, because the kernel releases only a resumed run's lease. So the test releases the lease through the run's writer, standing in for the composition, and T94's note records that the composition owes this.
  - `verifyRetry`'s refusal also differs in `knobsHash`.
- **The coordinator applied round 2's 14 replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `f1be1189`.
- **Round 2's validator dry run** gave 0 violations and the 48 accepted warnings, with nothing new: the insert stamps no requirement id.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Every context** wrote only its allowed directories, and deleted its scratch.
