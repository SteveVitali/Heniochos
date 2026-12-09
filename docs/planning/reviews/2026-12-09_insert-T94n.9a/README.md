# Insert T94n.9a: fresh-context review record

Recorded 2026-12-09 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/095n_T94n.9a__resumed-lease-gate-and-held-runs.md`, the resumed lease gate and the held runs.
- **What it is:** the forty-fifth of T94's run-time inserts, and the second part of unit 10 of the T94n split's second plan, the run plane. Ruling 1 for T94n.9 split that unit into T94n.9 and this ticket.
- **Its place:** chain row 95n, directly after T94n.9 and before T95, with T94o planned next.
- **Its ADR:** ADR-364. ADR-362's consumer line and ADR-342 (:117, and its Revisit trigger at :155) name T94n.9 for the resumed lease gate, which is this ticket's. ADR-364's header records both.

**What it lands:**
- **the lease gate on a resumed run:** the run's recorded `lease-` reservations settled at the restart, before any recovery act and any resumed grant, with T94m.2's host-stop lease and the pinned lease id. Every path fails closed:
  - a matched model lease is released only while still dispatched, and otherwise reconciled whole;
  - an `exec` reservation is consumed;
  - an unmatched reservation is consumed whole;
  - a settlement that cannot complete refuses the resume.

  A `direct` run takes no lease, so the gate meets brokered routes only;
- **a held run's own meter** for its plaintext export, through the live meter's own journal, which removes `plaintext_unavailable`;
- **`releases` on the secret-use check** (REQ-SEC-712);
- **the held-orchestrator case,** T43's form with the real sidecar child as the independent settler;
- **`drain`'s revokes,** moved from T94n.9: `revokeAll()` stops every live disclosure, opened or not, and latches the registry. `drain` starts the revokes, stops the runs, then awaits both under its one deadline.

**Versions:** `sdk` 0.17.1 → 0.17.2, a patch, sized from T94n.9's close. No other package moves, and there is no `contracts` or `budget` change.

## How it came to be

1. **The split.** Ruling 1 for T94n.9 split unit 10 of `plan-r2.md` in two at the engine's content plane. This ticket took the run plane, with T94n's cut 2 (the resumed lease gate) that ruling 3 for T94n had added.
2. **The draft,** at be20d9a3 (T94n.6's close), with T94n.6a to T94n.9 as stubs. Ruling 1 for T94n.9a settled its open design points.
3. **Review round 1** read the draft at 1a29f1b8 (FIX.0's insert, on T94n.6's close). Its verdict was REVISE: 2 blocking, 10 advisory.
   - **The blocking findings:**
     - a `budget` member on the built run would have reached the public run;
     - a restarted child's `lease_unknown` would have read as nothing forwarded, so the settlement failed open.
   - **Ruling 2** applied all 20 replacements word for word.
4. **The revision at T94n.8a's close** (c70423f1), under ruling 3 and its addendum 1.
   - **Ruling 3:** the re-anchor, ADR-364, and deliverable 5 kept, with `drain`'s revokes moved from T94n.9 by ruling 2 for T94n.9.
   - **Addendum 1:** T94n.9's final text as the stub, after T94n.9's review 2. With it came that review's seam list, and `revokeAll()` marking unopened slots.
   - **Ruling 4** accepted the revision for review.
5. **Review round 2** read it at 1710eba4 (T94n.9's insert, on T94n.8a's close), with T94n.9's committed contract as the stub. Its verdict was REVISE: no blocking, 7 advisory.
   - **Ruling 5** applied all 11 replacements word for word.
   - It settled the reviewer's three points as the coordinator's: the latch after `drain`, T94n.9's cases and the latch, and a held run's reserve refused while its run moves its account.
6. **The insert,** on T94n.9's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it once, in one context resumed between rounds, across a coordinator session change;
- two read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 1a29f1b8, with T94n.6a to T94n.9 as stubs | REVISE (2 blocking, 10 advisory) | `d7eeb8ad` |
| 2 | `review-2.md` | 1710eba4, with T94n.9's committed contract as the stub | REVISE (0 blocking, 7 advisory) | `4d21affe` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 577 lines at the earlier prices and about 1,616 at 2.8 times.
- **The checkpoint** is D1's `src`, the pin and AC1, at about 151 (423 at 2.8 times), stopping past about 458.
- **The smallest move** a later unit can take is the held-orchestrator case.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 5 and addendum 1, between the rounds.** Their decisions are listed above. The coordinator changed no draft text beyond applying the reviewers' replacements.
- **At the insert:** the Plan extensions line gains a sentence naming ruling 5.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as of the revision, with review 2's one notes replacement applied. The contract and the ledger lines govern where they differ.

## Disclosures

- **Git commands,** checked from each context's transcript:
  - **The drafter** ran `show`, `grep`, `ls-tree` and `archive`, at be20d9a3 in round 1 and at c70423f1 in the revision. The revision's two passes each ran one `archive`.
  - **Review 1** read at 1a29f1b8 only.
  - **Review 2** read at 1710eba4 only. Its first `archive` named a mistyped full id and extracted nothing; its second made its one tree.
  - No context ran a command in the build worktree.
- **Probes:** none, beyond the validator. The drafter ran it in each pass, and each reviewer ran it once, each on a fresh archive in its own scratch directory.
- **Writes:**
  - the drafter wrote only its three working files, directly or through its own scripts, and its own scratch directory, which it deleted;
  - the reviewers wrote only their own scratch directories, and deleted them.
