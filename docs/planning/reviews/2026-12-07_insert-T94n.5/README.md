# Insert T94n.5: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.5__read-only-skill-mount.md` is the read-only skill mount, the first part of the T94n split's unit 6. It is the thirty-fifth of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.4c's 95n row, before T95. It takes ADR-352.

It lands:
- `authority`'s read-only placement root (`authority` 0.11.0);
- the run's mount root on every composed run's `exec` placement, at its start and its resume, and on every eval verifier's placement, with the mounts' parent in `write.deny`;
- the admitted tree of a skill holding a script, materialised at the mount by its own decided effect, permitted only by a host grant and never asked;
- the `instructions` requirement export (0.3.1).

Nothing runs from the mount until T94n.5a lands, and it fails closed.

## How it came to be

1. **The draft.** A drafter wrote the whole unit at 73d86daa as one insert, `095n_T94n.5__skill-scripts-and-mcp-egress.md`. It held the scripts, the read-only mount, the export and credentialed MCP egress. Ruling 2 for T94n.5 accepted its design points, with the operator's answer on the mount (addendum 26, item 38, "Approve read-only mount (Recommended)").
2. **Review round 1** read that draft at dd1f59e1, T94n.4's close (REVISE, 4 blocking and 7 advisory). Its 30 replacements were applied word for word. Ruling 3 for T94n.5 ruled two points:
   - the materialisation is permitted only by a host grant and never asks;
   - every composed run's box denies writes under the mounts' parent.
3. **The re-anchor, the price and the split.** By the revision, T94n.4b had measured about 2.85 times its price, so the whole priced at about 2,830 at 2.8 times. Ruling 4 for T94n.5 re-anchored the draft at 848e39a5, T94n.4b's close, with T94n.4c's final contract as a stub, and split it three ways:
   - **T94n.5:** the read-only root, the mount and the export;
   - **T94n.5a:** the script's execution on the mount;
   - **T94n.5b:** credentialed MCP egress, moved whole.

   The revision renamed the file and described each moved part for its drafter (`notes.md` §§ 11 and 12). It also found an obligation the first draft and review 1 had missed, ADR-331 decision 4's `mcp-stdio` push, which it gave to T94n.5b.
4. **Review round 2,** the final round, read the revision at 848e39a5 (REVISE, 3 blocking and 4 advisory). Ruling 5 for T94n.5 applied its 24 replacements word for word.
   - **The resume:** the root and the parent's deny are now added there too, through one derivation used at the start, at the resume and on the verifier.
   - **The eval verifier:** it now gets the root and the deny.
   - **The trust case:** one landed test's input moves, because its workspace held the mount root. Its assertion stays.
5. **The insert,** on T94n.4c's close. The coordinator filled the placeholders there, and added one sentence to the Plan extensions line naming ruling 5.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it, and revised it, in one fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | dd1f59e1 | REVISE (4 blocking, 7 advisory) | `6685b346` (the whole) |
| 2 | `review-2.md`, `review-2-replacements.md` | 848e39a5 | REVISE (3 blocking, 4 advisory), all exact text | `6128fdd2` |

**Round 2's block came in a second return.** Its first return printed a placeholder line where the replacement block belonged. On the coordinator's request the reviewer returned the block in full (`review-2-replacements.md`). In that return it corrected its own line 24, whose old string ends `about 1,182)`, not `about 1,127)`. The coordinator applied that correction before the replacements.

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 444 lines at the earlier prices, about 932 at 2.1 times and about 1,243 at 2.8 times. The checkpoint comes before the mount's cases, at about 286 (801 at 2.8 times), stopping past about 1,127. There is no planned cut. `notes.md` § 9's figures, 416 and 1,165, came before round 2; the contract's are the ones that bind.

**Round 2's validator dry run:** 0 violations and 85 warnings:
- the 82 accepted lines;
- T94n.4c's stub's `reqindex` line, now accepted;
- this insert's `reqindex` line for REQ-DX-110 (as a part);
- the `nextTicket` line that a copy with DOC.0 unlanded gives.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Ruling 4, between the rounds:** the re-anchor, the 2.8-times price and the split, which the drafter carried out and round 2 read.
- **Ruling 5, after round 2:**
  - finding 1, ruled the reviewer's recommended way (the trust case's input moves; its assertion stays);
  - the reviewer's own line-24 correction, applied.
- **At the insert:** the Plan extensions line names ruling 5 for T94n.5.
- **At the insert, in the contract:** deliverable 3's mount-table bullet cited `§ Notes, "For T94n.5a"`, a section the Notes do not have. T94n.5a's drafter found it. The citation now reads "how a resumed run's mount is treated is T94n.5a's to decide (ruling 5 for T94n.5, point 9)". This is the one change between `final/` and the committed contract.

## The files

- `review-1.md`, `review-2.md` and `review-2-replacements.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised for round 2.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - the drafter ran only `show`, `ls-tree`, `grep` and `archive`;
  - round 1's reviewer ran only those forms, but read one blob (`pnpm-lock.yaml`) at the commit before its read point;
  - round 2's reviewer ran only those forms. Some of its `show` reads were at d689ffb0, outside its START's listed commit (the same code as 848e39a5), and it issued its one archive command twice, into the same scratch copy;
  - none ran a command in the build worktree.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory. It renamed its working contract file at the revision.
