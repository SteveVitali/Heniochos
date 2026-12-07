# Run-time insert T94n.4a: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_T94n.4a__egress-approval-mint.md` covers stage B's mint of one run-scoped `net.connect` grant for an approved egress ask from the unmatched default: the operator's decision 1 (addendum 21, item 30), in the record form the operator chose (addendum 24, item 36). It is the mint of unit 5 of the T94n split's second plan, moved from T94n.4 by ruling 1 for T94n.4, point 1.

It is the thirty-second of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.4's 95n row, before T95.

Its scope:
- **The coverage:** an egress-origin ask decided `default-ask` with no grant, answered `run`, whose effect requires one `net.connect`, and which the broker recorded as a tunnel on the run's `exec` placement (its committed `egress.request.decided@1`, read by stage B). It mints one permit grant of exactly the approved connection, run-scoped, with no expiry and no carve.
- **Still refused `mint_without_ask`:** a route-mode ask, an ask from an MCP server's or any other non-`exec` placement, an ask whose broker record is missing, a `standing` answer, and every other unmatched ask.
- **The records:** `heniochos/authority/grant-issued@2` and `heniochos/approval-continuation/issued@2`, each with `basis: default-ask` in place of the carve, registered after `keystoreRecordSources` (`contracts` 0.35.5, additive).
- **The v4 calls** answer `unsupported-revision` for decision 1's issuance, with no new public read.
- **The versions:** `authority` 0.9.1, a patch inside `sdk`'s `^0.9.0`; `egress` and `sdk` unmoved.

D-T94j-2, D-T94-1 and D-T94n.2b-1 take notes at the insert, and T115's contract takes an amendment note. T94n.4a opens one REC.2 row at its close.

## How it came to be

1. **The draft.** A drafter worked at 99006e48, T94n.3's insert. Ruling 1 for T94n.4a accepted the record forms, chose the view's form (a) and refused the credentialed miss. Ruling 2 accepted the revision.
2. **Review round 1** reviewed that draft at 99006e48 (REVISE, 9 findings, all advisory). Ruling 3 for T94n.4a applied its 17 replacements word for word, and narrowed two of its points:
   - **Point A:** an approval of a route-mode ask never yields a tunnel past a route's HTTP rules;
   - **Point B:** only an `exec` placement's ask mints, so an MCP placement's grants are T94n.5's under the operator's decision 3.
3. **The revision at T94n.3's close** (04c139b3). The drafter's mechanism was stage B's read of the broker's committed record of the ask, minting for a tunnel-mode `exec` ask only. Ruling 4 for T94n.4a accepted it, with readings 10 and 11.
4. **The re-anchor at T94n.4's close** (dd1f59e1, PR #151). T94n.4 landed split at its plan check: the model route's request authorization moved to a new insert, T94n.4b, after this one (worker ruling 1 for T94n.4). Under ruling 5 for T94n.4a the drafter re-anchored there:
   - registration after `keystoreRecordSources`, with `contracts` 0.35.5;
   - `authority` from 0.9.0;
   - ADR-348;
   - `TESTS` after T94n.4's;
   - the Plan extensions line naming T94n.4b.
5. **Review round 2,** the final round, reviewed that revision at dd1f59e1 (REVISE, 1 blocking and 2 advisory). Ruling 6 for T94n.4a applied its 11 replacements word for word, then 1 edit of the coordinator's own (`coord-r6`).
6. **The insert,** on dd1f59e1. The coordinator filled the placeholders there and added one sentence to the Plan extensions line, naming ruling 6.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 99006e48 | REVISE (9 advisory) | `c531b62d` |
| 2 | `review-2.md` | dd1f59e1 | REVISE (1 blocking, 2 advisory), all exact text | `48757108` |

**Round 2's blocking finding** was mechanical. The draft pinned the operator-decisions file at its hash before addendum 26 was appended, so the worker's hash check would have failed. Every pin now reads the current hash.

**Round 2's advisory findings,** the second checked by the coordinator in the code at dd1f59e1:
- **The same command's retry is asked under the same approval id.** The id is built from the run, the effect's ordinal, the requirements and the arguments (`authority/src/point.ts:417–418`), and the mediator keeps the first resolution per id (`authority/src/mediator.ts:207–219`). So only a later command's ask can be answered. It still fails closed.
- **The reviews path in the Plan extensions line** takes the date alone.

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 956 lines at the old prices and about 1,625 at 1.7 times. The checkpoint is about 380 (646), after the forms, the fold and the mint at the part layer, stopping past about 696. There is no planned cut.
- At T94n.4's landed 2.1 times the whole is about 2,008. So the checkpoint names both of AC6's resume cases as the PLAN-CHECK candidates, to T94n.7: the not-reloaded case, then the asymmetry. That leaves about 1,777 and about 1,483.

**Round 2's validator dry run:** 0 violations and 81 warnings. They are the 80 accepted lines and the insert's `reqindex` line for REQ-DX-110 (as a part).

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Ruling 3, between the rounds:** the narrowings of points A and B, which the drafter then carried out. Round 2 read the result.
- **`coord-r6`, after round 2:** the checkpoint and the note for T94n.7's drafter name both of AC6's resume cases as the PLAN-CHECK candidates, ruled together.
- **At the insert:** the Plan extensions line names ruling 6 for T94n.4a.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised through round 2.

## Disclosures

- **Git commands.** The drafter and both reviewers ran only the git forms their STARTs allow (`show`, `ls-tree`, `grep` and `archive` on a named commit), and none ran a command in the build worktree. This was checked from their transcripts.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory, so every validator temp file stayed there.
- **Writes.** Both reviewers wrote only their own scratch directories and deleted them. The drafter wrote only its output directory and its own scratch directory.
