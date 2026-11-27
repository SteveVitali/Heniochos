# Run-time insert T87a: fresh-context review record

Recorded 2026-11-27 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/088a_T87a__verdict-records-and-kernel-binding.md` splits T87 (the task contract and the test-command validator) at the record-and-bind seam.

## The split

T87's worker returned a plan check before it wrote any code. It sized the contract at about 2,630 changed lines raw, over the 1,090-line budget read at 1.75× (about 1,910).

**The coordinator's ruling 1 for T87** cut deeper than the plan check proposed.
- The worker's cut (the kernel binding and D-T75a-1's fold, about 460) left about 2,170, still over the read budget. Moving deliverable 5's recording as well (about 330) left about 1,840.
- T87 keeps the task contract's C0 slice, the pass rule and policy, the test-command validator, the additive `CompletionGate` seam in `contracts` `./harness`, and `verify`'s gate, which returns decisions as values.
- T87a takes the two verdict kinds, the commit-first rule, the terminal-run refusal, offline scores, the kernel's binding and `completed` summary, and D-T75a-1's fold.

**The insert's rulings:**
- **Ruling 0 for T87a** settled the drafter's seven points:
  - escalation at C0 reads as the turn closing `awaiting_input`;
  - `task-state@1` is kept;
  - `verify` builds only its two kinds' drafts;
  - REQ-POS-110 is stamped whole for its C0 rule, with the scoring run's shape left to T91;
  - INJ-10j is read as T87's `exhausted` decision ending in `budget_exhausted`;
  - the cut order;
  - the placeholders.
- **Ruling 1 for T87a** applied review round 1. It moved the reading point to T87's close and ADR-282's landed names, and asked for evidence on round 1's finding 1. It also took INJ-10j's reading as a coordinator reading under SR-11's precedence rule and ADR-225, with a dated note for T105, which the operator may override.
- **Ruling 2 for T87a** confirmed round 1's finding 1 at 1d72fd4.
  - T87's gate mints its token over the candidate's head, while the run's effect gate commits the validation's own records on the subject run. So `admit` would refuse every `allow`.
  - T87's tests missed it because their stand-in effect gate writes no ledger record. The defect is latent at T87's close, since no kernel binds the gate before T87a.
  - The ruling chose option (b), an optional head reader in `verify`'s gate, with three guards: one writer under `ctl.serial`, an allow case over the real gate that is never cut, and an ADR that amends ADR-282 decision 7 without editing it.

T87 landed (1d72fd4, PR #106) between the drafter's first draft and review round 1's revision. The drafter and round 1 read at 06990f5, T86's close. The revision and round 2 read at 1d72fd4. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 8 advisory, and one point it called operator-only) | `d1d603bd` |
| 2 | `review-2.md` | REVISE (4 blocking, 3 advisory), all exact text | `4eff638f` |

- **Round 2's findings** each gave exact text, 19 replacements in all. They include ruling 2's three guards, and the effect records' producer on a kernel run (handed to T94, after D-T80-5's precedent).
- **The coordinator applied all 19 word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 contract byte for byte.
- **The coordinator filled the placeholders at commit:** the dates, and `T87a ruling 2, 2026-11-27`.
- **The committed contract** is `c4f2ca55`.
- **Round 2's validator dry run** gave 0 violations and 38 warnings: the 31 accepted plus exactly this insert's seven reqindex lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Every reviewer** wrote only the allowed scratch copy, and deleted it.
- **The drafter** wrote only in its insert directory and its own scratch directory, which it deleted.
