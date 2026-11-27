# Run-time insert T90b: fresh-context review record

Recorded 2026-11-27 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/091b_T90b__acceptance-fixtures-and-vector-index-check.md` splits T90 (the kernel composition closure) at the seam between the composition closure and the acceptance records.

## The split

T90's worker returned a plan check before it wrote any code. It sized the contract at about 1,765 changed lines raw, over the 880-line budget read at 1.75× (about 1,540).

**The coordinator's ruling 1 for T90** accepted the plan check's cut, which left about 1,095 raw.
- **T90 keeps** the binder (`createKernelFromAssembly` and the five part binders) and the kernel's census and docs page.
- **The moved items** are the deterministic acceptance fixtures (one coding case with one eval and a tiny-budget run; a coding run through the built-ins with one stdio MCP call and a hard-stopped shell timeout), the vector-index CI check, and the Linux record. REQ-KRN-129, -446 and REQ-POS-1308 move whole.
- **The name.** The plan check called the insert T90a, but that name was already the operator's command-path fix. So these items went to T90b, after T90a. That way T90b's coding run uses T90a's restored `any` strategies, with no test-only `exec` strategy.

**The insert's rulings:**
- **Ruling 0 for T90b** settled the drafter's seven points:
  - The fixtures build only through T90's binder.
  - They extend T90a's helper.
  - The fake's `full` probe counts as enforced.
  - The vector-index check excludes dev dependencies, includes the lockfile, and reads "over code" conservatively.
  - The one-decision stand-in is accepted at the fixture layer.
  - No new producer row is opened, since D-T82-4 covers `tools`.
  - No note goes on T82a.
- **Ruling 1 for T90b** applied review round 1, and moved the reading point to T90's close (44fcfa0, PR #111).

The drafter and round 1 read at 4c7c831, T89a's close. The revision and round 2 read at 44fcfa0. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 5 advisory) | `7b36f00a` |
| 2 | `review-2.md` | REVISE (1 blocking, 7 advisory), all exact text | `fd092876` |

- **Round 1's blocking findings:**
  - T90b's two rulings could collide unless T90a's helper builds through T90's binder.
  - The vector-index check never tested its lockfile clause.
  - The hard stop had no means of staying short and unacknowledged.
- **Round 2's blocking finding:** the contract had to name T90a's helper, `commandWorld` in `tooling/test/kernel-run.mjs`.
- **The coordinator applied round 2's 20 replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `ee38d974`.
- **The validator dry run** gave 0 violations and 44 warnings: the 41 accepted plus exactly this insert's three reqindex lines.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The drafter** read T90a's drafter START and rulings, read-only, to align the seam.
- **Round 2's reviewer** ran `git init` inside its own scratch copy for the staged validator run, and deleted it.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch.
