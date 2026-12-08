# Insert T94n.5a: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.5a__skill-script-execution.md` is the skill script's execution on T94n.5's read-only mount, the second part of the T94n split's unit 6. It is the thirty-sixth of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.5's 95n row, before T95. It takes ADR-353.

It lands:
- `skill.script` on the run's skill tool source, over `instructions`' requirement export and T94n.5's mount table;
- each call's `ScriptRun`, under the call's one decided effect, with its permit, handle, fence and budget, and the command fact on `propose`, so that the floor and the forbids read a script's every word;
- the mint exclusion: a script gets no credential, and `shell` is still minted;
- the per-call hash of the mount against the admitted tree;
- the refusals of an unmade, refused or resumed mount, before any effect.

`sdk` stays unmoved, and every change is internal.

## How it came to be

1. **The draft.** Ruling 4 for T94n.5 split T94n.5's unit three ways at the 2.8-times price. A fresh drafter wrote this part from T94n.5's final notes § 11, anchored at 848e39a5 (T94n.4b's close) with T94n.4c's and T94n.5's `final/` as stubs. Ruling 1 for T94n.5a accepted its answers for review.
2. **Review round 1** read the draft at 848e39a5 with the same stubs (REVISE, 1 blocking and 6 advisory). Ruling 2 for T94n.5a applied its 18 replacements word for word.
   - **The blocking finding.** The plane's `propose` gave a command only for `shell`, so the floor would read a script's interpreter words only as literal patterns, and `/bin/sh -c 'git push origin main'` would pass it. A script call now gives its full command, with a floor leg and a no-command mutant.
   - **The resumed run's refusal** was kept, with its rationale corrected.
3. **The revision at T94n.5's close.** Ruling 3 for T94n.5a had the drafter re-anchor on T94n.5's landed code (68f48f9a) and check the facts T94n.5's worker reported. Ruling 4 accepted the revision for review. It found that the landed mount table no longer refuses a resumed run's scripts alone: `prior` serves the earlier materialisation, so the table holds the mount `materialized`. The refusal now has its own check, against the resume's starting point.
4. **Review round 2,** the final round, read the revision at 68f48f9a with no stubs (REVISE, 1 blocking and 5 advisory). Ruling 5 for T94n.5a applied its 9 replacements word for word.
   - **The blocking finding.** AC4 named two resume routes, and neither passes the engine's sessions, so no skill could activate. AC4 now runs over an engine-started run, drained and resumed by a fresh engine whose build carries its sessions.
   - **The close.** It settled a disagreement between the drafter and T94n.5's worker report: a resumed process whose mount is served also empties it at its close, as the landed ADR-352 and D-T94n.5-1 say ("began a copy").
   - **A nested call** decides with no command fact, for `skill.script` as for `shell`. This is recorded as REC.2's reading 7.
5. **The insert,** on T94n.5's close. The coordinator filled the placeholders there, and added one sentence to the Plan extensions line naming ruling 5.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it, and revised it, in one fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 848e39a5, with stubs | REVISE (1 blocking, 6 advisory) | `0700d312` |
| 2 | `review-2.md` | 68f48f9a | REVISE (1 blocking, 5 advisory) | `53092429` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte. In round 1, the reviewer's own correction to its last line was applied first.

**The size:** about 539 lines at the earlier prices, about 1,132 at 2.1 times and about 1,509 at 2.8 times. The checkpoint is about 232 (650 at 2.8 times), stopping past about 753. There is no planned cut.

**Round 2's validator dry run:** 0 violations and 85 warnings: the 84 accepted lines, and this insert's `reqindex` line for REQ-DX-110 (as a part).

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 3 and 4, between the rounds:** the re-anchor at T94n.5's close and the revision's acceptance for review, which round 2 read.
- **Ruling 5, after round 2:** the close question settled as the landed records have it; the coordinator's chain notes, which had repeated the worker report's "made a copy", take a dated correction.
- **At the insert:** the Plan extensions line names ruling 5 for T94n.5a.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - every context ran only `show`, `ls-tree`, `grep` and `archive`, and each archive was the one its START named;
  - the drafter's revision also read at 410b7d09 (T94n.5's change commit, whose code equals 68f48f9a's) and, a few times, at earlier commits on the chain;
  - none ran a command in the build worktree.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
