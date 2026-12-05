# Run-time insert T94n.2b: fresh-context review record

Recorded 2026-12-04 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.2b__resumed-approved-calls.md` covers the resumed run's approved calls. These are the two things T94n.2's worker found and stopped on, which the coordinator's worker rulings 1 and 2 for T94n.2 moved here (ADR-339 decision 10):
- the gate's precondition rule for an approved, never-dispatched `precondition` effect;
- stage B on a resumed run.

It is the twenty-ninth of T94's run-time inserts, inside the T94n split but not one of `plan-r2.md`'s units. Its chain row reads 95n and sits directly after T94n.2a's 95n row, before T95. T94n.3 has not been inserted yet.

Its scope:
- **`effects`' gate** reads a never-dispatched `precondition` effect's first-attempt precondition after the takeover, under the taken-over lease and before its marker, through one optional reader with `effects` 0.6.0. Its answer is three-way:
  - a precondition, and the effect dispatches;
  - a failed own check, and the effect is settled `abandoned` as the fresh path settles it;
  - no read possible, and the gate refuses `precondition_required`, writing nothing.
- **`sdk`'s reopen of the run's authority** on a resume, over the restarted broker's endpoint, its egress enforcer and the run's own backend. Nothing appends, mints or starts a child before the takeover, and the run has one sandbox.
- **The rest:**
  - the recorder's window over the resume binding's answers;
  - T94n.2's two pins, converted;
  - F7's held `write`/`edit` approve, dispatched after the takeover;
  - the ordinal case.

D-T94j-1 and D-T78-4 flip at its close, and D-T94n.2b-1 (REC.2) opens there.

## How it came to be

1. **Round 1.** A drafter wrote the contract at T94n.2's close (0f09dfdd), with T94n.2a's draft as the seam. Ruling 1 for T94n.2b ruled the two design points:
   - **the reader:** gate-wide and three-way, as above;
   - **the reopen:** after the restarted broker connects, over the three members, with its constraints, a parity case, and R21 unchanged.

   It also ruled the retry's reach (test support only) and the rows. The drafter revised under it.
2. **Review round 1** reviewed that revision at T94n.2a's insert (9ea2faa0). Ruling 2 for T94n.2b:
   - applied all 20 of its replacements;
   - confirmed both blocking findings in the code: the first-group check moved to the store's `acquire` call, and the revocation check moved to the composed resume, with a stop in place of a fallback that could not fail;
   - ruled its fourth advisory finding as a recorded reading for REC.2;
   - asked for a revision at T94n.2a's close.
3. **The landing and the revision.** T94n.2a landed (PR #148, a0dca9ed). The drafter revised there:
   - review 1's two residues;
   - every changed line re-anchored;
   - ADR-342;
   - the `effects` kit's named crash-matrix scenario as a watched stop.
4. **Review round 2,** the final round, reviewed that revision at a0dca9ed. Its findings were all advisory, so the coordinator applied them and inserted the result.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context and revised it under each ruling;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 9ea2faa0 and a0f2dfa6 | REVISE (2 blocking, 5 advisory) | `96dbf70a` |
| 2 | `review-2.md` | a0dca9ed and 9ea2faa0 | REVISE (7 advisory), all exact text | `b185471b` |

**Round 2's findings,** all advisory:
- a direct case of the `sdk` binding's own mappings, an aborted signal and a tool outside `REEXECUTED` each read as no read possible, with its mutant;
- the one-recorder claim restated against `admission.resumed`'s order;
- `approvalWorld` gains an `env` test-support option for the second secret;
- the egress retry reads the last probed profile whose `net` is `broker`;
- two residues, `prepare`'s failed read recorded for REC.2, and line cites.

**Applying round 2.** The coordinator applied its 16 replacements word for word. Each old string occurred exactly once. Reversing all 16 by position, last first, gave back the pre-round-2 files byte for byte.

**The size:** about 942 lines at the old prices and about 1,601 at 1.7 times, with round 2's direct case. That is under the read budget of about 1,750. The checkpoint is about 542 (921), stopping past about 1,007.

**Round 2's validator dry run:** 0 violations and 78 warnings. They are the 77 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 2:
  - § 12 is the revision at a0dca9ed;
  - earlier sections are corrected only by dated entries.

  The coordinator filled one placeholder: the stamp of review 1's correction in § 11, as 2026-12-04T17:42:51Z, when the coordinator applied review 1.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Writes.** Both reviewers wrote only their own scratch directories, for the one validator run, and deleted them.
- **The drafter's one slip.** In its final revision, the drafter wrote one list of cited file names to the shared scratch root, moved it into its own scratch directory within seconds, and deleted it with that directory. It reported this itself, and the coordinator checked that nothing was left behind. Every context otherwise wrote only its allowed directories, and deleted its scratch.
