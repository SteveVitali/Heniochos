# Run-time insert T92a: fresh-context review record

Recorded 2026-11-28 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/093a_T92a__evals-kit-docs-and-adoption-example.md` splits T92 (the local-task runner and the evals kit) at the producer/consumer seam.

## The split

T92's worker returned a plan check before it wrote any code. It sized the contract at about 2,100 changed lines raw, over the 1,100-line budget read at 1.75× (about 1,925).

**The coordinator's ruling 1 for T92** took the plan check's first cut, which left about 1,360 raw.
- **T92 keeps** the runner, the identity closure, dataset custody, the new kit-ready cases and the custody tooling test.
- **T92a takes** the kit's stages S2, S4 and S6, the docs page, the full adoption example, and D-T86-2's close.
- The alternative cut (keep the full kit) was within the read budget but too close to it, given recent overruns.

**T92 ruling 2**, sent while T92 was building, came from this insert's review round 1. It made the runner's factory pass S2's adoption check, binding the engine only at the first subject start.

**The insert's rulings:**
- **Ruling 0 for T92a** settled the drafter's points:
  - the kit constructs the runner;
  - the DEFERRALS notes at insert;
  - the case lists T92 left out;
  - the placeholders;
  - a budget of 800;
  - D-T86-2's date rule.
- **Ruling 1 for T92a** applied review round 1:
  - It moved the reading point to T92's close (5c9ab0b, PR #115).
  - It recorded that T92's kit already runs `VERIFIER_CASES`.
  - It accepted the drafter's re-estimate, so the budget is 900, read at about 1,575, on T92's landed overrun.

The drafter and round 1 read at 6efc355, T91's close with the DEFERRALS flips. The revision and round 2 read at 5c9ab0b. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (1 blocking, 9 advisory) | `6e039adb` |
| 2 | `review-2.md` | REVISE (2 blocking, 6 advisory), all exact text | `5c913b4b` |

- **Round 2's blocking findings:**
  - S6's scenario recorded its score through the loop's own run sink, which is the subject run. The fix gives it a scoring sink of its own.
  - One sentence contradicted S6's reading of the hook's `KitContext`.
- **The coordinator applied round 2's 15 replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `a2387cda`.
- **Round 2's validator dry run** gave 0 violations and 46 warnings: the 44 accepted plus exactly this insert's two reqindex lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Every context** wrote only its allowed directories, and deleted its scratch.
