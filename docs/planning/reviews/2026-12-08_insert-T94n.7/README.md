# Insert T94n.7: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.7__durable-run-receipt.md` is the durable run receipt, the first part of the T94n split's unit 8. It is the fortieth of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.6a's, before T95. It takes ADR-357.

It lands:
- `run-created@2`, a header revision carrying a `runs/start` run's `submission` (its operation and request commitment), registered after T94n.4b's request-decision source (`contracts` 0.35.7);
- `ledger`'s `CreateRunOptions` member and `createReceiptJournal`, whose `load` rebuilds each `runs/start` receipt from its run's header and whose `record` checks it (`ledger` 0.18.0, a pre-1.0 major the coordinator approved, with `sdk`'s peer range `^0.18.0`);
- the composed engine's commitment carried to `launch`, so a `runs/start` retried after a restart is answered from the first run's receipt.

## How it came to be

1. **The draft.** A fresh drafter wrote T94n.7 from the T94n split's second plan (unit 8), anchored at T94n.4a's close (4507151d). Ruling 1 for T94n.7 approved `ledger`'s pre-1.0 major.
2. **The re-anchor and the split.** Ruling 2 for T94n.7 had the drafter re-anchor at T94n.4c's close (92d070a5), price at 2.8 times, and split the unit. Ruling 3 accepted the split: T94n.7 keeps the durable receipt and T94n.7a takes the intent revision. The file is renamed at the insert by its slug alone.
3. **Review round 1** read the draft at 68f48f9a, with stubs for T94n.5a to T94n.6a (REVISE, 1 blocking and 6 advisory). Ruling 4 for T94n.7 applied its 15 replacements word for word.
   - **The blocking finding was a security fix,** confirmed by the coordinator in the code. One malformed header would have stopped the kernel's engine for good, and a header naming another principal's or scope's operation could have answered a retry with another submission's run.
   - **The fix:** `createRun` refuses a malformed or other-scope submission, `load` skips every header it cannot own and throws on none, and `record` compares canonically.
   - **Ruling 4 also decided:** D-T77-4 flips DONE at the close, and ADR-312 is amended for `runs/start`, not superseded.
4. **The revision.** Ruling 5 for T94n.7 had the drafter re-anchor at T94n.6a's close (8e6180f5), over the landed code of T94n.5a to T94n.6a and FIX.0, under the insert name. The coordinator accepted the revision's pricing of review 1's fix at about 47 lines.
5. **Review round 2,** the final round, read the revision at 8e6180f5 with no stubs (REVISE, 0 blocking and 3 advisory). Ruling 6 for T94n.7 applied its 4 replacements word for word:
   - `record` refuses what `load` would skip;
   - a bad `submission` is refused in `causes`' form, with no new `AppendError` reason;
   - `LiveRunLaunch` gains no member.
6. **The insert,** on T94n.6a's close (8e6180f5), the tree review 2 read.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it, in one context resumed between rounds;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 68f48f9a, with stubs | REVISE (1 blocking, 6 advisory) | `2d97e937` |
| 2 | `review-2.md` | 8e6180f5 | REVISE (0 blocking, 3 advisory) | `56781baa` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 523 lines at the earlier prices and about 1,464 at 2.8 times. The checkpoint is about 359 (1,005 at 2.8 times), stopping past about 1,201. There is no planned cut.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 1 to 3 and 5, between the rounds:**
  - `ledger`'s major;
  - the re-anchors, the price and the split;
  - the rename;
  - the revision at T94n.6a's close.

  The reviewers read the results of each.
- **The size,** accepted in review 2's START: review 1's fix at about 47 lines, not ruling 4's 20.
- **At the insert:** the Plan extensions line names ruling 6 for T94n.7. No contract text is changed.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - **the drafter** ran only `show`, `ls-tree`, `grep` and `archive`, at the commits its START, its rulings and the coordinator's revision messages named (4507151d, bd0d688a and 8e6180f5, among others);
  - **the reviewers** ran only those commands, review 1 at 68f48f9a and review 2 at 8e6180f5;
  - no context ran a command in the build worktree.
- **The drafter's transcript search.** In the revision, the drafter searched its own session transcript once for blob ids of the earlier anchor commit, and found none. It read no other context's transcript.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
