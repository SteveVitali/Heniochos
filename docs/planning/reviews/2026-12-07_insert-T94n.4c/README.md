# Insert T94n.4c: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.4c__model-route-request-check.md` is the model route's request check. It is the thirty-fourth of T94's run-time inserts. Its chain row reads 95n and sits directly after DOC.0's 95n row, before T95.

It carries the part of T94n.4b that worker ruling 1 for T94n.4b moved whole at T94n.4b's checkpoint, which measured about 2.81 times its price:
- `RunEgress.request` and the model route's binding;
- `egress`'s own check (`egress` 0.6.0);
- the interim stand-in's removal, which flips D-T94n.4b-1 at its close;
- the cases AC2 to AC7.

T94n.4b landed the forms and the request decision (PR #153, ADR-349). T94n.4c wires them, and takes ADR-351.

## How it came to be

1. **The draft.** A drafter wrote the draft at 848e39a5, T94n.4b's close. Ruling 1 for T94n.4c settled its points: the flip's fallback, ADR-351, and the reviewers' model.
2. **Review round 1** read the draft at 848e39a5 (REVISE, 2 blocking and 8 advisory). Its 20 replacements were applied word for word.
   - **B1:** deciding an attempt now retires every unused earlier attempt of the call, whatever its digest.
   - **B2:** an absent `RunEgressInputs` member the request check reads now denies.
3. **The revision,** under ruling 2 for T94n.4c, carried B1 and B2 throughout and re-priced at 2.8 times. It made the `use` members required inside `use`, changing no landed call site.
4. **Review round 2,** the final round, read the revision at 848e39a5 (REVISE, 2 blocking and 7 advisory). Its 24 replacements were applied word for word by ruling 3 for T94n.4c.
   - The case built without `use` now reports the consult's own binding, so its deny is not the binding check's.
   - A permit is kept only after its record's append commits.
5. **The insert,** on DOC.0's close. The coordinator filled the placeholders there, and added one sentence to the Plan extensions line naming ruling 3.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 848e39a5 | REVISE (2 blocking, 8 advisory) | `fbca24ba` |
| 2 | `review-2.md` | 848e39a5 | REVISE (2 blocking, 7 advisory), all exact text | `2685c327` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 572 lines at the earlier prices, about 1,201 at 2.1 times and about 1,602 at 2.8 times. The checkpoint is the binding and its unit layer, at about 367 (1,028 at 2.8 times), stopping past about 1,123. There is no planned cut.

**Round 2's validator dry run:** 0 violations and 83 warnings: the 82 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part).

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Ruling 3, after round 2:** review 2's fixes accepted, and a census run outside ADR-327's bounds named a stop for the operator.
- **At the insert:** the Plan extensions line names ruling 3 for T94n.4c.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised through round 2.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - the drafter and both reviewers ran only the git forms their STARTs allow (`show`, `ls-tree`, `grep` and `archive` on a named commit);
  - none ran a command in the build worktree.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.**
  - Both reviewers wrote only their own scratch directories, and deleted them.
  - The drafter wrote only its working files and its own scratch directory.
