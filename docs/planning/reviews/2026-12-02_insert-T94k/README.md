# Run-time insert T94k: fresh-context review record

Recorded 2026-12-02 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095k_T94k__instruction-set.md` is the composed run's instruction set, the thirteenth of T94's run-time inserts. Its chain row reads 95k and sits directly after T94j.1's 95j row. T94k.1, T94k.2 and T94k.3 follow it, each at row 95k.

Its scope:
- the instruction compile through the host port's new files reader, in the run's `createRun` wrap, with `instruction.discovered` before the kernel's loop;
- the finding: the bound files committed with the stored set, through one `ledger` capture option;
- a declared workspace materialised before the compile, with one `context` fold rule that keeps the materialisation out of the model's requests;
- the rebind on a resume, with `instruction_not_bound`.

## The splits and the decisions

- **How it arose.**
  - T94k was first drafted as skills, MCP and trust.
  - T94g.1's cut 4 and its finding, the `sdk` census from T94i, and REQ-DX-330's close then joined it. That put it at about 2,900 raw, against a read budget of about 1,750.
  - **Ruling 2** split it on its own seam. T94k became the instruction set and the census, written by a fresh drafter. The first draft became T94k.1.
  - **Ruling 3** split T94k.1 again, into T94k.1 (trust and MCP) and T94k.2 (skills and the static prefix).
- **Ruling 4** answered the drafter's points:
  - form (a) for the finding;
  - the pre-1.0 majors `ledger` 0.17.0, `instructions` 0.3.0 and `sdk` 0.10.0;
  - a refusal in the wrap, for REC.2 with D-T94e-1;
  - the census's cap;
  - no notes on frozen ADRs.
- **Ruling 5** applied review round 1:
  - **The census moved to a new insert, T94k.3.** Round 1 re-priced the draft at about 2,200; the census, krn-224's conversion and REQ-DX-330's close moved, about 1,150. Their design is in this record's `notes.md`, "For T94k.3: the `sdk` census".
  - **Materialise-then-compile was kept.** Without a fold rule, every live declared-workspace run's first request would carry the materialisation's body as the user's text. So ruling 5 added one `context` fold rule.
- The drafter never received ruling 4. Round 2 found each place that rests on it and gave the citations.

Every context read the repository at dc38632, T94j.1's close (PR #132). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 7 advisory) | `ddf54062` |
| 2 | `review-2.md` | REVISE (3 blocking, 4 advisory), all exact text | `eacb7e47` |

- **Round 2's blocking findings:**
  - **The fold rule.** The drafted rule rested on a false premise. `effects.effect.settled` names the effect's tool, so the rule keys on the materialisation's settle, which `context` already folds. It needs no new source and no `TranscriptView` member, so it is a patch, `context` 0.7.1.
  - **The citations.** Ruling 4 is cited wherever its decisions are used.
  - **The order.** The Plan extensions and PHASE LOG lines place T94k before T94k.1, not T94l.
- **Round 2's advisory findings:**
  - the reserved tool-id literal over an injected one;
  - D-T94g.1-1's close note, less the census close;
  - two T94b test edits the files reader forces;
  - the seams in the T94k.1 and T94n drafts.
- **The coordinator applied round 2's 26 replacements word for word.**
  - Each old string occurred exactly once.
  - Reversing every replacement, at its recorded position, gave back the pre-round-2 files byte for byte.
- **Before round 2, the coordinator renamed the file** from the drafter's `095k_T94k__instruction-set-and-census.md`, because the census had moved. It replaced the name in the contract (once) and the ledger lines (eleven times), and changed nothing else.
- **The committed contract** is the reviewed text with round 2 applied. It has no placeholder.
- **Round 2's validator dry run:** 0 violations and 61 warnings. They are the 60 accepted lines and the insert's `reqindex` line for REQ-DX-110 (form A).

## Also in this commit

The coordinator's dated notes from T94j.1's close, owed at the next insert commit, are on T115's contract and on D-T94j-2. They record ADR-318 decision 4:
- an egress ask from the unmatched default is refused `mint_without_ask`, so it fails closed;
- LV-04's egress approval legs cannot pass until an `authority` change settles it;
- that change is routed to an insert before T115, and to the operator if it widens what an approval grants.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 5. Its section "For T94k.3: the `sdk` census" is carried into T94k.3's drafting. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Temp files.** The drafter and both reviewers put a `mktemp` shim first on PATH in their own scratch directories. Every validator temp file stayed there.
- **Unrelated files.** The drafter saw `tmp.*` files appear in the system temp directory from other processes, and left them.
- **Ruling 3 mid-run.** It reached the drafter while it was working, and the drafter applied it before returning.
- **Oversized output.** The harness saved the drafter's and each reviewer's oversized output to the coordinator session's tool-results folder.
- **Writes.** Every context otherwise wrote only its allowed directories, and deleted its scratch.
