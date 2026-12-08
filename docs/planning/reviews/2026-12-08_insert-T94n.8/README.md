# Insert T94n.8: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.8__strong-verification-on-the-composed-run.md` covers strong verification on the composed run. It is the first part of the T94n split's unit 9 (plan-r2), and the forty-second of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.7a's, before T95. It takes ADR-359.

It lands D-T89a-4's T94 half, less the eval path's mapping, which T94o owns:
- with `oracleFiles` declared, the oracle's own `exec` placement in the run's admission, after the MCP servers';
- one repository forbid layer, with exact denies over each protected entry, each ancestor strictly under the root, and the root, in both profiles' `write.deny`;
- the validator on the oracle's handle, with no mint for the oracle's command and no unchecked re-execution: recovery refuses a strong command without changing T94n's table or `verify`;
- the protection view, answered from the two placements' sandbox admissions;
- the custody declaration, as `ledger`'s `conversationScope` for a composed run at C0;
- strong verification and the skill mount on real `/usr/bin/sandbox-exec`, in ADR-345's harness.

No package moves.

## How it came to be

1. **The draft.**
   - **The source:** T94n.8 is unit 9 of the T94n split's second plan (ruling 2 for the T94n split). A fresh drafter wrote it at T94n.5a's close (5fa90da2), with stubs for T94n.5b to T94n.7a.
   - **The split:** the whole unit priced at about 2,747 at 2.8 times. Ruling 1 for T94n.8 took the split: T94n.8 holds the run's protected files, and T94n.8a, planned directly after it, holds the run's credentials and authority placements.
2. **Review round 1** read the draft at 5fa90da2, with stubs (REVISE, 4 blocking and 7 advisory). Ruling 2 for T94n.8 applied its 25 replacements word for word.
   - **The blocking findings,** each confirmed in the code:
     - the resume's placements omitted the oracle's;
     - the takeover fence missed the oracle's box;
     - exact denies left the entry's directory renameable;
     - the eval path built no `oracleFiles`.
   - **The forbid form:** ancestor and root exact denies, an OS leg, and a stop on hard links.
   - **The eval path's mapping** went to T94o.
3. **The revision.**
   - **Ruling 3** had the drafter re-anchor at T94n.7a's close (b3f657e3), over the landed code of T94n.5b to T94n.7a and FIX.0.
   - **The drafter found two defects of its own draft.** AC3's later crash point moved to a `write` marker, since the recovery table cannot rebuild a `shell` one. A strong command held at an ask is answered `recovery_unsupported` after a takeover; it is recorded as reading 3.
   - **Ruling 4** accepted the revision for review 2, with no planned cut.
4. **Review round 2,** the final round, read the revision at b3f657e3 with no stubs (REVISE, 1 blocking and 6 advisory). Ruling 5 for T94n.8 applied its 10 replacements word for word.
   - **The blocking finding:** the model's host-side `write` and `edit` run outside Seatbelt, and the decision's and the handle's path checks compare exactly, while `canonical` keeps the case given. So, on a case-insensitive volume, a protected entry's case variant may be written host-side. AC4 gains that leg. What it observes is recorded as reading 8, and no `sandbox` or `authority` code changes here.
   - **Past this ticket:** the coordinator confirmed that the same gap reaches the floor's protected paths. Ruling 5 routes the fix to a new insert, FIX.1, planned directly after T94n.8 and before T94n.8a.
   - **The advisories:**
     - AC5 starts through the engine's `runs/start`, with an additive engine helper on the real sandbox, and `real()` passes `oracleFiles` through;
     - AC3's bad patch is in the run's initial files;
     - the fence target holds when no reference is recorded;
     - T94j.1's note names three more lines;
     - `notes.md` § 11's anchors are corrected.
   - **Confirmed sound:** no mint, the held approve's refusal, the view and custody, the forms of ADR-358, the census, the versions, and the records.
5. **The insert,** on T94n.7a's close (b3f657e3), the tree review 2 read.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- one drafter wrote it and revised it, in one context resumed between rounds;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 5fa90da2, with stubs | REVISE (4 blocking, 7 advisory) | `22f799c7` |
| 2 | `review-2.md` | b3f657e3 | REVISE (1 blocking, 6 advisory) | `1c3b9308` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 649 lines at the earlier prices and about 1,817 at 2.8 times, with review 2's additions. At the last ten inserts' highest ratio that is about 1,525.
- **The checkpoint** is the `src` at about 134 (375 at 2.8 times), stopping past about 382. The added lines are test code.
- **There is no planned cut.** If a PLAN-CHECK needs a move, the skill mount on the real backend (AC5) is the coordinator's named candidate.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Rulings 1 to 4, between the rounds.** They set:
  - the split and the size;
  - the forbid form, with the root's deny;
  - the eval path's mapping to T94o;
  - the re-anchor;
  - the dispositions of ruling 4.

  The reviewers read the results of each.
- **The routing of the case gap to FIX.1, and the size,** in ruling 5.
- **At the insert:**
  - the split ruling's placeholders are filled as ruling 1 for T94n.8, with its path and SHA256;
  - the Plan extensions line names ruling 5 for T94n.8, and FIX.1 as planned before T94n.8a.

  No contract text is changed.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - **the drafter** ran only `show`, `ls-tree`, `grep` and `archive`, at 5fa90da2 and, after ruling 3, at b3f657e3 only;
  - **the reviewers** ran only those commands, review 1 at 5fa90da2 and review 2 at b3f657e3;
  - no context ran a command in the build worktree.
- **The reviewer's probes.** Review 2 ran two probes on files of its own in its own scratch directory, and deleted them:
  - a Node `realpathSync` probe, which showed the case kept;
  - a `/usr/bin/sandbox-exec` probe, which showed Seatbelt's exact denies refusing the case-variant write, the rename and the hard link inside the box, and allowing a new file beside the entry.

  It ran no tests, builds or network calls.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
