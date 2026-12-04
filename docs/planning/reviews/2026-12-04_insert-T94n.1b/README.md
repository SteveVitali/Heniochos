# Run-time insert T94n.1b: fresh-context review record

Recorded 2026-12-04 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095n_T94n.1b__custody-loss-fails-closed.md` makes custody's loss fail closed for sealed content on the composed host. It is the twenty-sixth of T94's run-time inserts, and not one of the T94n split's units: it fixes a fail-open in landed code. Its chain row reads 95n and sits directly after T94n.1a's 95n row. T94n.2 follows it.

Its scope, in `sdk`'s `src/defaults/roles.ts` only:
- **Hole 1.** Every keystore port of a custody start reaches the child through one severable view of its channel. Both `createKeystore` calls take it, so the start's own port and every scoped port are covered. The view severs on the first of the child's `exit`, its `disconnect`, or a loss the gate marks. The sever zero-fills every held key before the deployment reads `degraded`. After it, a send refuses `custody_unavailable` at once, and a late reply's keys are zero-filled.
- **Hole 2.** The custody connection's `call` and `verify` sever the view when they reject, before the gate's `lose`. So a loss marked while the child lives fails sealed reads and seals closed.
- **The watched case's own fix** (`engine-access.test.ts:143`, :145): it asserts its one child and waits on custody's role reading `lost`.

No `keystore`, `deployment`, `ledger` or `egress` change, and `sdk`'s API report does not move.

## How it came to be

- **The watched case.** `engine-access.test.ts` "fails closed with custody lost" failed four times under load (T94j, T94k.1, T94k.2 and T94n): its direct sealed read answered `ok` after the deployment read `degraded`.
- **A read-only diagnosis** (`docs/planning/work/BUILD/returns/custody-diagnosis.md`, a gitignored work file, SHA256 cd3c1679…b1f7) found a real fail-open with two holes. The coordinator checked its central claims at cadf25dc. Engine clients that already pass the identity and owner checks, and in-process code holding `store()`, could read plaintext; nothing bypassed authorization.
- **The drafter** returned DRAFT-READY. Ruling 1 for T94n.1b ruled the form as drafted:
  - the late reply's zero-fill stays in `sdk`, restating `keystore`'s `scrub`;
  - the diagnosis's form (ii), the store's provider through the supervisor's reading, is not taken;
  - the liveness seam after a custody `recover` is not a fail-open, and is a reading of the row this ticket opens.
- **Round 1** reviewed the first draft at ff102b53 (T94n's close). Ruling 2 applied all 29 of its replacements.
- **T94n.1 and T94n.1a landed** (6dfed3e0, PR #144; 31389276, PR #145). Ruling 3 asked for a pre-review revision at 31389276. Every claim was re-cited there, and the custody-path files were found byte-identical to ff102b53. No case stops or kills a run, so the kernel finding's window is not reached.
- **Round 2,** the final round, reviewed the revision at 31389276. Ruling 4 applied it.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | ff102b53 | REVISE (2 blocking, 5 advisory) | `611c59af` |
| 2 | `review-2.md` | 31389276 | CLEAN (6 advisory), all exact text | `f691527a` |

- **Round 1's blocking findings:**
  - ruling 1's points were not carried into the drafts;
  - no case failed if the start's own port (`CustodyStart.keystore`) stayed on the child's raw channel. That port reaches the engine plane and governance's restore. Deliverable 2 now checks its `custody()` after `SIGCONT`, with a fourth mutant.
- **Round 2** found nothing blocking. It confirmed both holes closed at 31389276, every provider of a custody port on the view, and no landed loss case's assertion changed. Its six advisory points:
  - two line cites;
  - Load's chain-notes list;
  - the wording of the gate after `SIGCONT`;
  - deliverable 1's red-first form;
  - two more ADR lines the ADR should name.

  The coordinator checked two of them at 31389276 before applying them: `live-start.test.ts:108`, and the gate's refusal before it calls custody (`supervisor.ts:256–257`, :273–276).
- **The coordinator applied round 2's 7 replacements word for word.** Each old string occurred exactly once. Reversing all 7, last first, gave back the pre-round-2 files byte for byte.
- **The size.** About 289 lines at the old prices and about 491 at 1.7 times, under the contract's read budget of about 700. The checkpoint comes after deliverable 1 (about 252 at 1.7 times) and stops past about 358. No cut.
- **The committed contract** is the reviewed text with round 2 applied. Its `<rule>`, `<reason>` and `<scratch>` are command forms, not placeholders.
- **Round 2's validator dry run:** 0 violations and 75 warnings. They are the 74 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part). The two `nextTicket` warnings cleared once the chain row was placed.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 3:
  - § 7 is the pre-review revision at 31389276;
  - earlier sections are corrected only by dated entries.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Round 1's reviewer** also read the two stubs' round `ledger-lines.md` files and the accepted-warnings list, and listed two insert directories' names. All of this was read-only.
- **Round 2's reviewer** read the accepted-warnings list and ran one `git archive` for the validator, beside the allowed `show`, `ls-tree` and `grep`.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
