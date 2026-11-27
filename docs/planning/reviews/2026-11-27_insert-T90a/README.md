# Run-time insert T90a: fresh-context review record

Recorded 2026-11-27 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/091a_T90a__restore-any-command-path.md` is not a split. It is the operator's fix for D-T88-5, the C0 strategies' command path.

## The decision

- **The defect.** K1 declares a strategy's `tools` requirement as `'none' | 'any' | 'exec'`, and `tool-loop` declares `any` (K1:509, :550). An `any` strategy runs commands when the placement is sandboxed, and its first exec directive is refused otherwise (K1:375). T13 spelled `any` as `non-exec`, and the kernel's ADR-221 rule offers the command handle only to `exec`. So neither C0 strategy could run a command, which blocked T93's default coding definition.
- **The operator's answer** (2026-11-27, operator decisions addendum 17, item 24, through Claude Code AskUserQuestion): "Restore K1's `any` (Recommended)".
  - The chosen option: add `any` to the strategy tools vocabulary in `contracts`, keeping `non-exec` and deprecating it.
  - The kernel offers the command handle to an `any` strategy only when the placement is admitted with sandbox enforcement, and otherwise refuses its first exec call `refused/enforcement_unavailable`.
  - `tool-loop` and `verify-retry` declare `any`. One ADR amends ADR-221 and ADR-284.

**The insert's rulings:**
- **Ruling 0 for T90a** settled the drafter's points:
  - An unenforced `any` run's first call that needs the handle ends the run `refused/enforcement_unavailable`.
  - The command path is the `ExecHandle`, its file calls included.
  - The resume member is accepted.
  - The worker tries the additive `contracts` form first, and takes the breaking move only if every form sizes major.
  - The tooling helper is shared with T90b.
- **Ruling 1 for T90a** applied review round 1:
  - It moved the reading point to T90's close (44fcfa0, PR #111).
  - It made the shared helper `commandWorld` build through `createKernelFromAssembly`.
  - It recorded the completion gate's own `env.exec` under an unenforced `any` run as a REC.2 reading, outside the option.

The drafter and round 1 read at 4c7c831, T89a's close. The revision and round 2 read at 44fcfa0. No context read the build worktree.

The rulings are gitignored work files, cited by name and SHA256 in the contract and the notes.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 3 advisory) | `0adf5403` |
| 2 | `review-2.md` | REVISE (1 blocking, 5 advisory), all exact text | `269bd408` |

- **Round 1's blocking findings:**
  - Run A needed an effect gate and a decision point that permits `exec`.
  - The T94 and T102 notes had to say that authority's admission already refuses an unenforced placement for every strategy.
  - Ruling 0's lines needed applying.
- **Round 2's blocking finding:** a second check in `execute()` could never run, and so no test could show it.
- **The coordinator applied round 2's eight replacements word for word.** Each old string occurred exactly once. Reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `ba5f4e34`.
- **The validator dry run** gave 0 violations, with no new warning.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 1. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Every reviewer** wrote only its allowed scratch copy, and deleted it.
- **The harness**, not the reviewer, saved one oversized round-1 tool output to its own cache under the session's `tool-results` directory.
