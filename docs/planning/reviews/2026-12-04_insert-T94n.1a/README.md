# Run-time insert T94n.1a: fresh-context review record

Recorded 2026-12-04 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095n_T94n.1a__turn-pushes-and-unanswered-calls.md` covers the turn pushes and the unanswered calls on the composed build. It is the twenty-fifth of T94's run-time inserts, inside the T94n split but not one of `plan-r2.md`'s units: two later rulings made it. Its chain row reads 95n and sits directly after T94n.1's 95n row. T94n.1b follows it.

Its scope:
- **D-T94m.2-1's five paths,** closed where the composed transcript is folded (`context`'s P-transcript; form A).
  - `TranscriptView` gains one optional open-step call member. An `error` close withdraws that call's `model` item, and a retry withdraws its call's item. The schema version is 3.
  - `context` moves to 0.8.0, and `kernel`'s and `sdk`'s peer ranges on it to `^0.8.0`. `kernel` changes only in its tests and manifest.
  - `context`'s recorded-run oracle passes a response so withdrawn at C8, and checks every other item as before.
- **The `exec` placement's turn push,** awaited before each dispatch's `mint`.
- **A resumed run's turns and interrupt binding.** The resumed writer is observed as a fresh run's is. The kept open turn is pushed directly after T94n's admission inside `recover`, and `interrupts` is bound on the resumed handle.

## How it came to be

- **The cut.** Ruling 1 for T94n.1 cut D-T94m.2-1 (with a fifth path, an overflow `finish` retried) and T94m.2's `exec` push from T94n.1 into this insert. Ruling 4 for T94n, point 3, had already moved the resumed turn's push and binding out of T94n.
- **The drafter** first returned DRAFT-BLOCKED: the fold rule T94n.1's notes proposed was unsound for an `error` close, which could withdraw an earlier answered response.
  - Ruling 1 for T94n.1a ruled form A, with the retry rule, and approved `context` 0.8.0 as a pre-1.0 major.
- **Round 1** reviewed the first draft at T94m.3's close (cadf25dc), with T94n's insert (1c6da9af) as the seam. Ruling 2 applied it:
  - **C8's home:** C8 is fixed here, in `context`, with a narrow pass;
  - **the possible sixth path** (a resume after a `finish` close whose calls were never dispatched) was left to the coordinator.
- **The revision** followed ruling 2.
- **T94n and T94n.1 landed** (ff102b53, PR #143; 6dfed3e0, PR #144), and T94n.1's conditional cut was not taken.
  - Ruling 3 asked for a pre-review revision at 6dfed3e0. That re-cited every claim on T94n and T94n.1, dropped the contingency for the cut, and added the kernel finding's window.
  - The sixth path is that same kernel finding, which ruling 1 for T94n.2, point 3, routes to T94n.2a.
  - Five claims changed. Above all, the resumed cases now run on T94n.1's kill support, since the resume forwards no `modelPolicy` (D-T94n-1 reading 10).
- **Round 2,** the final round, reviewed the revision at 6dfed3e0. Ruling 4 applied it.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | cadf25dc and 1c6da9af | REVISE (4 blocking, 5 advisory) | `ac545ceb` |
| 2 | `review-2.md` | 6dfed3e0 | REVISE (1 blocking, 4 advisory), all exact text | `4c8a465b` |

- **Round 1's blocking findings:**
  - the five `kernel` cases were not red first, and one assertion proved nothing;
  - the resumed cases kept no turn;
  - the stale-turn mutant survived as written;
  - oracle C8 was reached on path 5 and failed.

  The coordinator checked the second and fourth at cadf25dc before applying them.
- **Round 2's blocking finding.** The deliverable 2 and 3 case files reach the broker's listener, so they must load `./loopback.js` in place of `./no-network.js` (ADR-335 decision 14). The coordinator read `sdk/test/loopback.ts` and `composed-dispatch.test.ts` at 6dfed3e0 before applying it.
- **Round 2's advisory points.** The coordinator checked the two kernel timings at 6dfed3e0:
  - path 3's stop must come before the `finish` is pulled, or the step closes `finish` inside the window;
  - the binding case's event must come after `reenter`'s `held(open)`, or the skip-`pushed` mutant survives.

  The other two points are C8's cites and the census stand-in's line.
- **The coordinator applied round 2's 7 replacements word for word.** Each old string occurred exactly once. Reversing all 7, last first, gave back the pre-round-2 files byte for byte.
- **The size.** About 849 lines at the old prices and about 1,443 at 1.7 times, under the read budget. The checkpoint comes after deliverable 1 (about 748 at 1.7 times) and stops past about 907. No cut.
- **The committed contract** is the reviewed text with round 2 applied. Its `<rule>`, `<reason>`, `<run>` and `<scratch>` are command forms, not placeholders.
- **Round 2's validator dry run:** 0 violations and 74 warnings. They are the 73 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through ruling 3:
  - § 12 is the revision under ruling 2;
  - § 13 is the pre-review revision at 6dfed3e0;
  - earlier sections are corrected only by dated entries.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Round 1's reviewer** ran one `git diff --stat` and some directory-wide `git grep` runs, all read-only.
- **Round 2's reviewer:**
  - ran several directory-wide `git grep` and `ls-tree` runs at 6dfed3e0, outside the one-file-at-a-time form;
  - read work files from the working tree;
  - listed the scratchpad's root once, to confirm its own directory was deleted.

  All of this was read-only.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
