# Insert T94n.5b: fresh-context review record

Recorded 2026-12-08 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.5b__credentialed-mcp-egress.md` is the credentialed MCP egress, the third part of the T94n split's unit 6. It is the thirty-seventh of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.5a's 95n row, before T95. It takes ADR-354.

It carries out the operator's decision 3 (addendum 21, item 31, the narrow form): one explicit grant per server placement, injected at the broker, checked by T94n.4's permitting-route check, and never shared with the run's own commands. It lands:
- an `mcp-stdio` placement compiling its bound presets' credentialed routes, never a grant's destination, keeping a route only when its binding is one of the server's own (`authority` 0.11.1, an internal change);
- `ComposedRunRequest.mcp.presets`, keyed by server, at the start and the resume (`sdk` 0.16.0);
- each `secret.use` grant bound over one placement;
- the server's bound policy loaded under its start's effect as origin, so T94n.4's credential mode decides, records and checks each credentialed request before the broker injects;
- the server's placement pushed in the turn at its open, after its load, and at each later opening (ADR-331 decision 4).

## How it came to be

1. **The draft.** Ruling 4 for T94n.5 split T94n.5's unit three ways at the 2.8-times price. A fresh drafter wrote this part from T94n.5's final notes § 12, anchored at 848e39a5 (T94n.4b's close) with T94n.4c's and T94n.5's `final/` and T94n.5a's `r1-applied/` as stubs. Ruling 1 for T94n.5b accepted its design points and versions for review.
2. **Review round 1** read the draft at 848e39a5, with T94n.4c's code at 92d070a5 and the same stubs (REVISE, 1 blocking and 6 advisory). Ruling 2 for T94n.5b applied its 18 replacements word for word.
   - **The blocking finding.** The draft pushed a server's placement in the turn only when its loaded policy bound a route. The broker keys a refusal on the pushed turn, and the run's binding drops a null turn, so a server with compiled routes but no bound route would have taken refusals without limit, with nothing to interrupt it. The push is now keyed on compiled egress, with a no-grant server's leg and its mutant.
3. **The revision at T94n.5a's close.** Ruling 3 for T94n.5b had the drafter re-anchor on T94n.5's and T94n.5a's landed code (5fa90da2) and check the facts T94n.5a's worker reported, the mint exclusion above all. Nothing moved the size.
4. **Review round 2,** the final round, read the revision at 5fa90da2 with no stubs (REVISE, 7 advisory, none blocking). Ruling 4 for T94n.5b applied its 8 replacements word for word.
   - **The leak check** named the binding census, which reads no value, as its scan. It now names the value scan beside the census. The coordinator treats this as blocking in substance; the same slip was in the coordinator's drafter START.
   - **The route filter** is a membership test on the server's own binding ids. A preset's routes are copied whole, and only the routes a grant's destination matches are rewritten, so a route naming another placement's binding would otherwise have survived.
   - **The open's push** follows the placement's load. The ask-verdict path, the stale comments, ADR-337's Revisit trigger, and notes on T94n.1a's and T94n.1's contracts were added.
5. **The insert,** on T94n.5a's close. The coordinator filled the placeholders there, and added one sentence to the Plan extensions line naming ruling 4.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it, and revised it, in one fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 848e39a5 and 92d070a5, with stubs | REVISE (1 blocking, 6 advisory) | `4738ca6c` |
| 2 | `review-2.md` | 5fa90da2 | REVISE (7 advisory) | `63e54fd2` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 453 lines at the earlier prices, about 951 at 2.1 times and about 1,270 at 2.8 times. The checkpoint is about 159 (445 at 2.8 times), stopping past about 614. There is no planned cut.

**Round 2's validator dry run:** 0 violations and 86 warnings: the 85 accepted lines, and this insert's `reqindex` line for REQ-DX-110 (as a part).

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Ruling 3, between the rounds:** the re-anchor at T94n.5a's close, which round 2 read.
- **Ruling 4, after round 2:** finding 1 treated as blocking in substance.
- **At the insert:** the Plan extensions line names ruling 4 for T94n.5b.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as final.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - every context ran only `show`, `ls-tree`, `grep` and `archive`;
  - the drafter read at 848e39a5 and archived d689ffb0 (DOC.0's insert, as its START named) for round 1, and read and archived at 5fa90da2 for the revision;
  - review 1 read at 848e39a5 and 92d070a5 and archived d689ffb0, as its START named; review 2 read and archived only at 5fa90da2;
  - none ran a command in the build worktree.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.** Both reviewers wrote only their own scratch directories, and deleted them. The drafter wrote only its working files and its own scratch directory.
