# Run-time insert T94h: fresh-context review record

Recorded 2026-12-01 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095h_T94h__engine-over-the-real-store.md` is the composed engine over the real store, the eighth of T94's run-time inserts. Its chain row reads 95h and sits directly after T94g.1's 95g row.

Its scope:
- the in-process engine's four seams, bound at the engine role's start over the store, the supervisor's gate and the host's local identity;
- `launch` asking the gate's `admit`, with the run's inputs from one composition input;
- the definitions store's C0 reading;
- the run submission's durable receipt (D-T77-4, an additive `run-created@2` with an optional `CreateRunOptions` member);
- the run control and its recovery operations (D-T63-3), and the input port (D-T65-5);
- the resume handlers over T94f's resume function, with the start-up sweep;
- the empty approvals listing.

## The split and the decisions

- **T94 ruling 1** gave the slice "the engine, content and governance". T94c's ruling 0 re-lettered it T94h, and T94e's and T94f's rulings routed more engine items here.
- **Ruling 0** took the drafter's cut. This insert keeps the engine, and content release and data governance went to T94l. It also ruled:
  - D-T77-4's header form, the additive form first, with the breaking form stopping the worker for the operator;
  - the definitions store's C0 reading;
  - D-T85-3's `verify` clause, to a new row for round 2.
- **Ruling 1** applied review round 1. D-T77-4 takes the additive form, an optional `ledger` `CreateRunOptions` member plus `run-created@2`, with no `kernel` change.
- **Ruling 2** was the revision before round 2, at T94g.1's close. It moved the reading point from 99fd78f past six landed inserts (T94c to T94g.1), and applied the T94o letter map: the closes are T94o's, and REQ-DX-330 closes at T94k. It also:
  - sized `ledger` `signature-changed` for the new member;
  - set the resume function's form;
  - named the ADRs from ADR-311.

The drafter and round 1 read at 99fd78f, T94c's insert commit. Ruling 2 and round 2 read at e134308, T94g.1's close (PR #128). No context read the build worktree.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 10 advisory, with ruling 0's line list) | `69c3417f` |
| 2 | `review-2.md` | REVISE (4 blocking, 5 advisory), all exact text | `dd4dc5ea` |

- **Round 2's blocking findings:**
  - **`launch`'s run inputs.** `startComposedRun` needs a whole request and its dependencies, which `runs/start` and `LiveCoreDeps` do not carry. They now come from the host port, the composition's own fields and one composition input that replaces `LiveCoreDeps.engine`, as the ADR names them.
  - **The definition after a restart.** The resume function compiles the request's definition, and a handler holds only the run's reference. So the adapter, the sweep and a parked run's cancel read the definition from the store by the recorded digest. A run started under an inline definition is refused typed on resume, appending nothing.
  - **The empty listing.** The mediator's stand-in `identity` authenticates nobody, so `list` throws. It is now bound to the host's local identity behind the closed-session check, amending ADR-307 decision 6.
  - **Each run's internals.** The start and resume functions drop what the run control and the listing bind over, so the engine starts each run through an unexported form over the same `buildRun`.
- **Round 2's advisory findings** covered:
  - the resume handlers' `reader`;
  - three citations still read at 99fd78f;
  - the sweep's bound;
  - the rebuilt receipt and `Ledger.createRun`'s four parameters;
  - D-T77-4's note of 2026-11-25;
  - `sdk`'s major, the coordinator's call at the plan check;
  - four record lines.
- **The coordinator applied round 2's 20 replacements word for word.** It added seven of its own (`K1` to `K7`, below). Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **The coordinator's seven replacements.** Ruling 2 for T94h, point 7, carried an older route for deliverable 4's conditional cut, the durable receipt, to T94m. Ruling 0 for T94m, point 1, and ruling 0 for T94n, point 1, had already made T94n the shared overflow for every conditional item, and the T94m and T94n drafts already send the receipt there. Round 2 named the double claim and left it to the coordinator. The seven replacements send the cut to T94n in the contract's § Out of scope, AC4, § Notes "Size", the Plan extensions line, D-T94-1's note and § 8.
- **The committed contract** is `5f7e6b15`.
- **Round 2's validator dry run** gave 0 violations and 57 warnings: the 56 accepted lines and the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 2. Round 2's changes are this record's, not the notes'.

## Disclosures

- **Round 1's reviewer** briefly wrote a copy of `kernel.ts` to the session scratchpad's root, and deleted it at once (ruling 1, point 6).
- **Round 2's reviewer** built its validator scratch copy twice; the first attempt stopped at a debug print before changing any ledger file. The validator itself ran once.
- **The harness saved oversized output** from the drafter and each reviewer to the coordinator session's tool-results folder.
- **The drafter's transcript** holds one harness-written rate-limit entry (2026-11-30), which is not model output.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch.
