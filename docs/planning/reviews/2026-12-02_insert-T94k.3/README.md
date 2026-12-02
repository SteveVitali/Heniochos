# Run-time insert T94k.3: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095k_T94k.3__sdk-census.md` is the `sdk` census, krn-224's conversion and REQ-DX-330's close. It is the sixteenth of T94's run-time inserts. Its chain row reads 95k and sits directly after T94k.2's 95k row, before row 96.

Its scope:
- **`packages/sdk/test/census.ts`:**
  - it runs compose's census over each of the four shipped cells and the five `RunEnv` seams the kernel calls, 49 composed runs in all, with each cell's component list checked;
  - its world is in memory, built whole, with a recording stand-in for the broker handle's 14 members and its own custody stand-in;
  - its census option drives the start's exported code through forwarding fillers and seams, each bound once outside compose's counting.
- **krn-224's conversion:** a new real-tree case naming no package, committed before the census.
- **T94k's bypass-mutant case** for the `instructions` row.
- **REQ-DX-330's close,** at the fixture layer.

## How it came to be

- **Ruling 2 for T94i** moved T94's `sdk` census to T94k, since no cell's census can pass without the compiled instruction set.
- **Ruling 5 for T94k** moved it on to this insert after T94k's review 1 priced it at about 1,100. Its design was T94k's drafter's notes § 11.
- **A fresh drafter** wrote this contract from that section at T94k.1's close (3470521).
- **Ruling 0** answered its points:
  - the version step;
  - the seam mutants' reading;
  - no notes at insert;
  - the repeated census runs.
- **Ruling 1** applied review round 1:
  - **the forwarder form,** since compose reads a subject's components before `buildRun` builds them;
  - **the broker handle** has 14 members, not 25, and the stand-in records through egress's drafts;
  - **krn-224's conversion** became a new case committed before the census (BM-TEST-01).
- **Ruling 2** was the pre-review revision at T94k.2's close (a94a4c9, PR #135), against ADR-322.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3), and revised it under each ruling. Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | ae1e910 | REVISE (4 blocking, 5 advisory) | `28946ec1` |
| 2 | `review-2.md` | a94a4c9 | REVISE (2 blocking, 4 advisory), all exact text | `3d912432` |

- **Round 2's blocking findings:**
  - ruling 2, point 1's reading of the broker stand-in was not in the text;
  - a forwarder bound through compose's assembly or an instrumented seam would count as a call and could bind once per run. Each forwarder now binds once, through the world's own handle.
- **Round 2's advisory findings:**
  - the custody stand-in made explicit;
  - two stale reading points;
  - T94k.2's run ledger added to Load;
  - the late member's type named as ADR-320 gives it.
- **The coordinator applied round 2's 10 replacements word for word.** Each old string occurred exactly once. Reversing every replacement, at its recorded position, gave back the pre-round-2 files byte for byte.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder to fill.
- **No amendment or DEFERRALS notes** are placed at this insert: T94k's insert routed every census line and row to T94k.3 (ruling 0, point 3).
- **Round 2's validator dry run:** 0 violations and 65 warnings. They are the 63 accepted lines and the insert's two `reqindex` lines, for REQ-DX-110 and REQ-DX-330 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning through its revision under ruling 2. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories, so every validator temp file stayed there.
- **Oversized output.** The harness saved the drafter's and each reviewer's oversized output to the coordinator session's tool-results folder.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
