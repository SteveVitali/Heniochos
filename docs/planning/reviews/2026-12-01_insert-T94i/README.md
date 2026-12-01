# Run-time insert T94i: fresh-context review record

Recorded 2026-12-01 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095i_T94i__eval-path-and-census.md` is the composed run's eval path and the `sdk` S0 stage, the ninth of T94's run-time inserts. Its chain row reads 95i and sits directly after T94h's 95h row. The file's slug still names the census, but the census moved to T94k before review round 2 (below), so the H1 and the chain row name the eval path and S0.

Its scope:
- `LiveCoreComposition`'s `eval` field, binding evals' local-task runner over the composed engine;
- the scorer's separate run and placement (D-T91-5), with the verifier's admission inside the composition's `open`;
- the subject's coding task and in-loop test command from the case, through `LiveRunLaunch.operation` and the run inputs T94h's `LiveCoreDeps.runs` carries;
- the `sdk` S0 stage.

## The split and the decisions

- **T94 rulings 1 and 2** gave this slice the `eval` field, S0, the docs page and the census, with REQ-DX-330 closing here.
- **Ruling 0** took the drafter's cut 1: the docs page went to the split's last insert. That is now T94o, by ruling 0 for T94o.
- **Ruling 1** applied review round 1. Its rulings:
  - the verifier's profile as an `evals` `AttemptSeams` member, with `evals` 0.3.0;
  - the in-loop `tests-pass` runs the case's own `tests.command`, since the protected tests are visible to the subject and the separate scoring run decides.
- **Ruling 2** was the revision before round 2, at T94h's close. It moved the reading point from 99fd78f past seven landed inserts (T94c to T94h), and applied the current letter map: the closes and the docs page are T94o's, and REQ-DX-330 closes at T94k.
- **The census moved to T94k** under its point 3, on the drafter's evidence: every shipped cell holds an `instructions` instance whose filler is still a stand-in value until T94k (T94g.1's cut 4), so no cell's census could pass here. The census, its missing-binder mutants, D-T94-3's census part, krn-224's conversion and REQ-DX-330's close went with it.
- **Two points the coordinator settled before round 2:**
  - REQ-DX-330 is not stamped here;
  - an eval subject that the start-up sweep resumes after a restart is a reading for REC.2.

The drafter and round 1 read at 99fd78f, T94c's insert commit. Ruling 2 and round 2 read at 4da5456, T94h's close (PR #129). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (2 blocking, 8 advisory, one point for the coordinator) | `7fb6796f` |
| 2 | `review-2.md` | REVISE (2 blocking, 8 advisory), all exact text | `163a76fd` |

- **Round 2's blocking findings:**
  - **A resumed eval subject was never mapped.** A resume or the sweep builds its launch with no operation, so the resume handlers' adapter now asks the eval path by the run's id first.
  - **The verifier's sandbox.** Scoring runs pass through neither `launch` nor the resume adapter, so on darwin they would have reached real `sandbox-exec`. The eval request now carries an optional `sandbox`, as a subject's run inputs do.
- **Round 2's advisory findings** covered:
  - the scoring run's event order around the sandbox's records;
  - the eval not waiting for the sweep, since the engine exposes no sweep end;
  - two runner readings for REC.2, replayed receipts and a suspended subject;
  - the in-loop test command meeting the forbid layer;
  - four citations;
  - T94a's and T94h's census lines missing from the notes;
  - the seams in the T94j, T94k, T94m and T94n drafts.
- **The coordinator applied round 2's 21 replacements word for word.** Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `858b43c9`.
- **Round 2's validator dry run** gave 0 violations and 58 warnings: the 57 accepted lines and the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 2. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The harness saved oversized output** from the drafter and each reviewer to the coordinator session's tool-results folder.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch.
