# Insert T94n.9: fresh-context review record

Recorded 2026-12-09 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/095n_T94n.9__disclosure-gate-and-plaintext-export.md`, the disclosure gate and the plaintext export.
- **What it is:** the forty-fourth of T94's run-time inserts, and the first part of unit 10 of the T94n split's second plan. Ruling 1 for T94n.9 split that unit into this ticket and T94n.9a.
- **Its place:** chain row 95n, directly after T94n.8a and before T95, with T94n.9a planned next.
- **Its ADR:** ADR-363. ADR-362's consumer line names T94n.9 for the resumed lease gate, which is T94n.9a's. AC9 records it.

**What it lands:** a plaintext `content/export` of one run the engine does not hold, to a configured destination, over `budget`'s disclosure gate (`createDisclosureGate`):
- **the budgets:** reserved on that run's own account, `acct-<run>`, before the release's `open`. The meter is rebuilt from the store under the run scope's key, and the key is zero-filled after;
- **each decrypt and handoff:** `prepare` before each decrypt, and each handoff inside the gate's barrier step;
- **`revoke` and `erase`:** `revoke` on the export call's abort, and `erase` on a governance erase of a source scope. The `erase` also refuses an export decided but not yet opened;
- **the reservation:** released with nothing consumed, once, on every path out;
- **the refusals,** each before anything: a held run's plaintext export (`plaintext_unavailable`) and one over several runs (`bounds_exceeded`);
- **a resume:** never at once with a plaintext export of the same run. The resume takes the run's slot before its `claim`;
- **governance's content-bearing export:** kept refused `release_required` on the composed engine.

**Versions:** `sdk` 0.17.0 → 0.17.1, a patch, sized from T94n.8a's close. No other package moves, and there is no `contracts` change.

## How it came to be

1. **The unit.** Ruling 2 for the T94n split adopted `plan-r2.md`, whose unit 10 holds T94l.1's cut 2 (the disclosure gate and the plaintext export) and T94m's held-orchestrator case. Ruling 3 for T94n added the lease gate on a resumed run.
2. **The draft,** at 2e4fed3d (T94n.6's insert), with T94n.6a to T94n.8a as stubs.
   - The drafter priced the unit at about 2,968 at 2.8 times, so it split it at the engine's content plane.
   - **Ruling 1** accepted the split, relaxation 1 as the spec's form, and design points 1(a) to 1(f), with form (a) for governance.
3. **Review round 1** read the draft at 2e4fed3d. Its verdict was REVISE: 5 blocking, 3 advisory.
   - **The blocking findings:**
     - the gate's `handoff` and `send()`;
     - the erase's quiesce and freeze before anything;
     - the registry's erase awaited outside `retiring`;
     - every path out ending the slot once, by `settle`;
     - a held run's exit awaited before the held check.
   - **Ruling 2** applied all 31 replacements word for word.
4. **The revision at T94n.8a's close** (c70423f1), under ruling 3: the re-anchor, ADR-363, and seven defects fixed.
   - **The move:** re-priced at about 1,686 at 2.8 times, past ruling 2's 1,600. So `drain`'s revokes, their leg and mutant D1 moved to T94n.9a, as its deliverable 5.
   - **The hang:** the model client's `request_not_stored` hang, which T94n.8a's landing note confirmed, goes to T94o through D-T94n.9-1, opened at this insert.
   - **Ruling 4** accepted the revision for review.
5. **Review round 2** read it at c70423f1. Its verdict was REVISE: 2 blocking, 6 advisory.
   - **The blocking findings:**
     - the registry's `erase` missed an export between its slot and its `open`;
     - a resume could overlap an export of the same run across `claim`'s await.
   - **Ruling 5** applied all 14 replacements word for word.
6. **The insert,** on T94n.8a's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it once, in one context resumed between rounds;
- two read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 2e4fed3d, with T94n.6a to T94n.8a as stubs | REVISE (5 blocking, 3 advisory) | `999c4ef8` |
| 2 | `review-2.md` | c70423f1 | REVISE (2 blocking, 6 advisory) | `40f26907` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 569 lines at the earlier prices and about 1,593 at 2.8 times. Review 2's fixes add about 13 (36 at 2.8 times).
- **The checkpoint** is the `src` at about 161 (451 at 2.8 times), stopping past about 484.
- **The smallest move** a later unit can take is AC5's provenance-and-erasure case.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 5, between the rounds.** Their decisions are listed above. The coordinator changed no draft text beyond applying the reviewers' replacements.
- **At the insert:** the Plan extensions line gains a sentence naming ruling 5 and the checkpoint with review 2's fixes.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as of the revision. It predates review 2, which replaced none of it. The contract and the ledger lines govern where they differ.

## Disclosures

- **Git commands,** checked from each context's transcript:
  - **The drafter** ran `show`, `grep`, `ls-tree` and `archive`, at 2e4fed3d in round 1 and at c70423f1 in the revision.
    - It also ran `show` and one `ls-tree` at 3f69db62, for T94l.1's round-1 contract, which its START allowed.
    - In round 1 it ran `archive` twice at 2e4fed3d, where its START named one. The second replaced the first extract in its own scratch directory, before it placed the drafts.
  - **Review 1** read at 2e4fed3d only, plus one `show` of T94l.1's contract at 3f69db62, which its START allowed.
  - **Review 2** read at c70423f1 only.
  - No context ran a command in the build worktree.
- **Probes:** none, beyond the validator. The drafter ran it in each round, and each reviewer ran it once, each on a fresh archive in its own scratch directory.
- **Writes:**
  - the drafter wrote only its three working files and its own scratch directory, which it deleted;
  - the reviewers wrote only their own scratch directories, and deleted them.
