# Insert T94n.8a: fresh-context review record

Recorded 2026-12-09 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert is `docs/tickets/095n_T94n.8a__placements-and-credentials-checked.md`, the run's placements and credentials, checked.
- **What it is:** the forty-third of T94's run-time inserts, and the second part of unit 9 of the T94n split's second plan. Ruling 1 for T94n.8 split that unit into T94n.8 and this ticket.
- **Its place:** chain row 95n, directly after FIX.2 and before T95, with T94n.9 planned next.
- **Its ADR:** ADR-362. ADR-360's consumer line names this ticket's ADR as ADR-361. It was written before ruling 1 for FIX.2 placed FIX.2 first, and ADR-362's header records the swap.

**What it lands:**
- a caller's named `direct` member on the model route (`ModelRouteRequest.direct`), admitted only when the operator layer recorded on the run's grants record names it, on the start and the resume. The run broker reads the member once.
- **The refusals and limits:**
  - a member cast to the brokered kind is refused;
  - one mode per route, with no fallback to a direct dial;
  - the base origin must be one the model placement's policy declares;
  - the guard's pre-call check is kept, and every call records its mode;
  - the model placement's mint carries `bindings: []`.
- the composed REQ-SEC-521 check, over every placement a running composition holds;
- D-T94c-1 with D-T89-5's takeover clause: an attempt in doubt is held across a takeover, and the gate's round and instant are read back;
- `model`'s client refusing a response whose tool blocks repeat a call id.

**Versions:** `sdk` 0.16.1 → 0.17.0 (`signature-changed`, approved by ruling 1 for T94n.8a), sized from FIX.2's close. `model` stays 0.8.0, and no other package moves.

## How it came to be

1. **The split.** Ruling 1 for T94n.8 gave this ticket the credential handle, the composed REQ-SEC-521 check and D-T94c-1. T94e had moved the first two to T94n, and ruling 2 for the T94n split gave them to plan-r2's unit 9.
2. **The draft,** at T94n.7a's close (2aebc8e7), with T94n.6 to T94n.8 as stubs. Ruling 1 for T94n.8a read the `direct` handle as the spec's (REQ-SEC-440), under six conditions. Ruling 2 accepted the draft for review.
3. **Review round 1** read the draft at 2aebc8e7. Its verdict was REVISE: 1 blocking, 10 advisory.
   - **The blocking finding:** a `direct` member cast to the brokered kind would have passed unnamed.
   - **Ruling 3** applied all 18 of its replacements word for word, adding the brokered-kind refusal (mutant A4) and the eval verifier's placement.
4. **The revision at T94n.8's close** (104ff4a4). Ruling 4 re-anchored the draft, placed it after FIX.1 and added the repeated tool-call id. Ruling 5 accepted the revision, taking the id check as deliverable 6.
5. **The re-base, by ruling 6,** made by the coordinator's edits (`coord-edits-6.py`), not a drafter's:
   - FIX.1 landed (b147a4ab);
   - ruling 1 for FIX.2 placed FIX.2 before this ticket;
   - ADR-362;
   - the base versions and the `TESTS` place at FIX.2's close.
6. **Review round 2** read it at FIX.2's insert (bce0d5be), on FIX.1's landed code, with FIX.2's committed contract as the stub. Its verdict was REVISE: 1 blocking, 7 advisory.
   - **The blocking finding:** three amendment notes that ruling 6's edits had left reading "after FIX.1".
   - **Ruling 7** applied all 17 replacements word for word. It took finding 6, a one-read copy of the caller's member, with a case leg and mutant C2 of its own.
7. **The insert,** on FIX.2's close.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it once, in one context resumed between rounds;
- the coordinator re-based it under ruling 6;
- two read-only reviewers, each in a fresh context, reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 2aebc8e7, with T94n.6 to T94n.8 as stubs | REVISE (1 blocking, 10 advisory) | `e3f111ce` |
| 2 | `review-2.md` | bce0d5be, with FIX.2 as the stub | REVISE (1 blocking, 7 advisory) | `4d81a539` |

**Applying the rounds.** Every replacement was applied word for word, and each old string occurred exactly once. Reversing a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 574 lines at the earlier prices and about 1,607 at 2.8 times, about 15 more with ruling 7's leg.
- **The checkpoint** is the handle's `src` at about 64 (179 at 2.8 times), stopping past about 195.
- **The named moves,** in order: the id check, then D-T94c-1.

## The coordinator's edits

These are the coordinator's, recorded here:
- **Rulings 1 to 5, between the rounds.** Their decisions are listed above.
- **Ruling 6's edits** (`coord-edits-6.py`), before review 2, which reviewed them:
  - the place after FIX.2;
  - FIX.1 as landed, and FIX.2 as a stub tagged [FIX.2];
  - ADR-362, with T94n.9 to T94o.1 at ADR-363 to ADR-366;
  - the `sdk` sizing and the `TESTS` place;
  - the ledger lines' place, base, CURRENT STATE and PHASE LOG.
- **Ruling 7's edits** (`coord-edits-7.py`), after review 2, not reviewed by a later round:
  - AC2's one-read leg;
  - the mutant C2 in AC2's list and the mutant list;
  - the cross-cutting invariant's line;
  - the sentence naming the case in deliverable 2.
- **At the insert:** the Plan extensions line gains a sentence naming ruling 7.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as of round 2, with review 2's three notes replacements applied. It predates ruling 6's re-base. The contract and the ledger lines govern where they differ.

## Disclosures

- **Git commands,** checked from each context's transcript:
  - **The drafter** ran `show`, `grep`, `ls-tree` and `archive`, at 2aebc8e7 in round 1 and at 104ff4a4 in round 2, plus two `cat-file -t` checks of 104ff4a4. Its one `TaskStop` stopped its own backgrounded `git grep`.
  - **Review 1** read at 2aebc8e7 only.
  - **Review 2** read at bce0d5be only, plus one `diff --stat 104ff4a4 b147a4ab` its START allowed.
  - No context ran a command in the build worktree.
- **Probes:** none, beyond the validator. The drafter ran it in each round, and each reviewer ran it once, each on a fresh archive in its own scratch directory.
- **Writes:**
  - the drafter wrote only its three working files and its own scratch directory. Its one slip was an `ls` of the scratchpad's root, which printed a count;
  - the reviewers wrote only their own scratch directories, and deleted them.
