# Run-time insert T94j: fresh-context review record

Recorded 2026-12-01 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

The insert `docs/tickets/095j_T94j__broker-gates-and-approval-flows.md` is the broker's run-time gates and the approval flows on the composed run, the tenth of T94's run-time inserts. Its chain row reads 95j and sits directly after T94i's 95i row.

Its scope:
- the broker's decider on every composed run, and an egress ask answered by the approval flows;
- `load` and `mint` at a tool placement's dispatch, `revoke` at its settle, and the reflection revocation;
- the decide-time ask's record, **the denied call's answer**, and the approval waits and timer;
- stages A to C through each run's mediator, with policy authoring;
- approvals and **the refold** at resume;
- the answer case over T94h's methods;
- strong verification;
- the gates at a resumed run's restart.

## The split and the decisions

- **Ruling 0** took the drafter's cut: the lease gate, with REQ-SEC-413 whole, went to T94m.
- **Ruling 1** applied review round 1, with the egress ask through stage B.
- **Ruling 2** accepted an additive `egress` export, the decider's own effect builder, so an egress ask's effect is rebuilt durably with no `authority` change.
- **Ruling 3** was the revision before round 2, at T94i's close. It moved the reading point from 99fd78f past eight landed inserts (T94c to T94i). It sent the conditional cuts to T94n, the shared overflow. It added:
  - T94g.1's refold (its cut 1);
  - the answer for a call the kernel denies before any effect (D-T94g.1-1);
  - the question of an authority-side multi-command permit (T94i's ADR-315).
- **Ruling 4** settled the drafter's three routing points as drafted, and accepted the multi-command permit as ruled out:
  - the egress ask is firm here, since T94l builds on its builder;
  - D-T78-4 is met here but not flipped, and T94n flips it;
  - the size stands at about 1,900 kept, with strong verification and then policy authoring as plan-check cuts to T94n;
  - the authority-side form needs a `contracts` major, which is the operator's.

The drafter and round 1 read at 99fd78f, T94c's insert commit. Rulings 3 and 4 and round 2 read at 45b4576, T94i's close (PR #130). No context read the build worktree.

The operator paused the build after ruling 3's revision returned, and resumed it before round 2. The drafter's files were complete at the pause, and their hashes were re-checked on resume.

## How the contract was written and reviewed

A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Two read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 8 advisory) | `daa21ce8` |
| 2 | `review-2.md` | REVISE (4 blocking, 3 advisory, seams), all exact text | `e36a76bf` |

- **Round 2's blocking findings:**
  - **The refold's by-reference clause** waits for revision 2, which is T94n's by T94g.1's cut 2, so no T94j case asserts it.
  - **The denied call's answer pairs by order,** not by ordinal (ADR-310 decision 13), so the deny's group commits before the batch's next call. A case puts a permitted call after a denied one in one turn.
  - **Two more kernel denials** would reach a provider unanswered: `awaited`'s own deny when `suspend` refuses, and, at a resume, an ask that `resumeApprovals` denies. Both are now answered. An answer honoured after a stop needs a named dispatch path, or the stop rule fires.
  - **Ruling 4** is now cited, and the notes match it.
- **Round 2's advisory findings** covered:
  - the `egress` export's size (`export-added`);
  - D-T63-3's and D-T62-4's notes;
  - the live-leg check of a paired denied call, which no later contract names yet;
  - the seams in the T94k, T94l, T94m and T94n drafts.
- **The coordinator applied round 2's 22 replacements word for word.** Each old string occurred exactly once, and reversing every replacement gave back the pre-round-2 files byte for byte.
- **The committed contract** is `2896b516`.
- **Round 2's validator dry run** gave 0 violations and 59 warnings: the 58 accepted lines and the insert's reqindex line for REQ-DX-110 (form A).

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, through its revision under ruling 3. Round 2's changes are this record's, not the notes'.

## Disclosures

- **The validator's two bare `mktemp` calls** (`check-build-memory.sh:202, :204`) use the default temp location. Round 1's reviewer routed them into its scratch copy with an exported bash function. Round 2's reviewer could not, because zsh does not export functions, so those two temp files went to the default location.
- **The harness saved oversized output** from the drafter and each reviewer to the coordinator session's tool-results folder.
- **Every context** otherwise wrote only its allowed directories, and deleted its scratch.
