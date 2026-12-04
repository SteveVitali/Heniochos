# Run-time insert T94n.2a: fresh-context review record

Recorded 2026-12-04 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.2a__resumed-proposed-calls.md` covers the resumed run's proposed calls: the kernel finding that a resume restores neither the drive's `last` nor its `proposed`.
- It is the twenty-eighth of T94's run-time inserts, inside the T94n split but not one of `plan-r2.md`'s units (ruling 1 for T94n.2, point 3).
- Its chain row reads 95n and sits directly after T94n.2's 95n row. T94n.2b follows it.

Its scope:
- `kernel`'s `reenter` restores `last` and `proposed` whole from the closed step's own completion, through one optional `ResumeBinding` member carrying the calls and the ids the record answers, with `kernel` 0.13.0;
- the restored calls' outcome, per call:
  - a first dispatch through the gate where the record keeps the turn;
  - ADR-330 decision 4's batch rule where it closed the turn;
- `sdk`'s binding at C0, which fills the member only when no intent and no rejection follow the close.

The composed mid-batch residual is D-T94n.2a-1, carried to T94n.7.

## How it came to be

1. **Round 1.** A drafter wrote the contract at T94m.3's close (cadf25dc), with T94n's insert (1c6da9af) as the seam and T94n.1's, T94n.1a's and T94n.2's drafts as stubs. Ruling 1 for T94n.2a:
   - ruled the outcome form as drafted;
   - brought the mid-batch residual into scope.
2. **The drafter's stop.** The record at cadf25dc names no tool call's id in a form a resume can read alone, so the drafter returned DRAFT-BLOCKED. Ruling 2 for T94n.2a split the per-call form:
   - `kernel`'s per-call form here;
   - its reach from the record to T94n.7 (D-T94n.2a-1);
   - forms 1 and 3 refused.
3. **Review round 1** reviewed round 2 at cadf25dc and 1c6da9af. Ruling 3 applied all 15 of its replacements, and ruled its operator points:
   - in a restored closed turn, an approved ask runs once and every permitted call after it is answered `cancelled`;
   - the kernel's set check covers id membership and emptiness only.
4. **The landings.** T94n, T94n.1, T94n.1a, T94n.1b and T94n.2 landed (PRs #143 to #147). Ruling 4 asked for a pre-review revision at T94n.2's close (0f09dfdd), with:
   - every claim re-cited there;
   - each resumed composed case dispatching a granted `CHECK` before its stop (ADR-337 decision 6);
   - the kill points built from the landed support;
   - a check that no case needs T94n.2b's items.
5. **Review round 2,** the final round, reviewed that revision at 0f09dfdd. Ruling 5 applied it, and ruled in the reviewer's operator point: a direct case of the `sdk` helper's fail-closed paths, with its mutant.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context and revised it under each ruling;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | cadf25dc and 1c6da9af | REVISE (3 blocking, 4 advisory) | `514cc0c8` |
| 2 | `review-2.md` | 0f09dfdd | REVISE (1 blocking, 3 advisory), all exact text | `dc7e780c` |

**Round 2's findings:**
- **Blocking:** a misstated mutant. In case (d), the batch's answered-set rule and `dispatch`'s answered-ordinal rule each masked the other's mutant. The fix is one mutant, the restore without the answered set, and `dispatch`'s rule alone stays case (c)'s.
- **Advisory:**
  - the stop wins `execute`'s race, so case (d)'s call 1 reads `cancelled`;
  - the composed cases run over `backend({ brokerHop: true })`;
  - three line cites.

**Applying round 2.** The coordinator applied its 7 replacements word for word. Each old string occurred exactly once. Reversing all 7, last first, gave back the pre-round-2 files byte for byte.

**The size:** about 714 lines at the old prices and about 1,214 at 1.7 times, with ruling 5's case. That is under the read budget of about 1,750. The checkpoint is about 302 (513), stopping past about 767.

**Round 2's validator dry run:** 0 violations and 77 warnings. They are the 76 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 4:
  - § 15 is the pre-review revision at 0f09dfdd;
  - earlier sections are corrected only by dated entries.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Writes.** Both reviewers wrote only their own scratch directories, for the one validator run, and deleted them. Every context otherwise wrote only its allowed directories, and deleted its scratch.
