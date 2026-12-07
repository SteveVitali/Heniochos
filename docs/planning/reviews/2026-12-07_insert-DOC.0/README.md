# Operator-requested insert DOC.0: fresh-context review record

Recorded 2026-12-07 by the coordinator.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The insert

The insert `docs/tickets/095n_DOC.0__open-source-front-door.md` is the open-source front door. The operator asked for it on 2026-12-07: a ticket at the front of the build that makes the repository's docs friendlier to open-source readers (addendum 27, item 39). It is not one of T94's run-time inserts. Its chain row reads 95n and sits directly after T94n.4b's 95n row, before T95.

It lands what depends on no later ticket:
- a provisional root README, with an honest pre-release status held by a test;
- the code of conduct (the Contributor Covenant 2.1 adopted by reference, its contacts under HUMAN-H9) and SUPPORT;
- CONTRIBUTING's development setup and issue reporting;
- SECURITY.md's Status and Reporting sections, naming GitHub's private vulnerability reporting;
- four labelled issue forms, `config.yml` with one security link, and a pull request template;
- a docs start page;
- two of DOC.3's one-line fixes;
- one offline test.

DOC.3 and DOC.4 keep what needs the finished product or later tooling, and replace or extend what DOC.0 lands. The contracts of DOC.1 to DOC.4 take dated amendment notes at the insert.

## How it came to be

1. **The request and the draft.**
   - The operator named example repositories for the coordinator's reading only. No committed file names them, and a pattern-file check keeps it so.
   - A drafter wrote the draft at c7fb5b9d, T94n.4b's insert.
   - Ruling 1 for DOC.0 accepted the scope and the split, and asked for two changes: plain tier labels, and routing that does not depend on GitHub rendering the 1.95 MB spec.
2. **Review round 1** read the draft at 848e39a5, T94n.4b's close (REVISE, 6 blocking and 11 advisory). Its 19 replacements were applied word for word.
3. **The operator's answers between the rounds** (addenda 28 and 29, items 40 to 42):
   - **Item 40:** the repository is now public, and the operator defers the follow-ups to the coordinator.
   - **Item 41,** "Enable GitHub reporting (Recommended)": the coordinator enabled the setting.
   - **Item 42,** "Leave it unnamed (Recommended)": the conduct contact stays unnamed.

   Ruling 2 for DOC.0 carried these into the revision:
   - SECURITY.md's two sections;
   - the security link;
   - the labels;
   - the code of conduct's preface, which no longer ties it to the release gate;
   - the V row's reaching `main`.
4. **The revision** priced at about 1,806 at 2.1 times. Ruling 3 accepted that with no cut. It also allowed SECURITY.md:36's wording, and recorded that project rule 7's "public repository" clause is met by the operator's own act.
5. **Review round 2,** the final round, read the revision at 848e39a5 (REVISE, 2 blocking and 4 advisory). Its 14 replacements were applied word for word:
   - **The platform claim:** the status hold now also holds the toolchain archives' platforms.
   - **AC4's scope:** it now covers only CONTRIBUTING's new sections.
6. **The insert,** on 848e39a5. The coordinator filled the placeholders there, `<ruling>` as ruling 1 for DOC.0.

## How the contract was written and reviewed

The contract was written as a scoped decompose-spec mode=extend (Phase 3):
- a drafter wrote it in a fresh context;
- two read-only reviewers, each in a fresh context, then reviewed it for Phase 4.

Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, verified from its own transcript and meta record.

| round | file | read at | verdict | contract reviewed (SHA256 prefix) |
|---|---|---|---|---|
| 1 | `review-1.md` | 848e39a5 | REVISE (6 blocking, 11 advisory) | `51956b5b` |
| 2 | `review-2.md` | 848e39a5 | REVISE (2 blocking, 4 advisory), all exact text | `a27458f8` |

**Applying the rounds.** Each round's replacements were applied word for word. Each old string occurred exactly once. Reversing all of a round's replacements by position, last first, gave back that round's files byte for byte.

**The size:** about 860 lines at the old prices, about 1,462 at 1.7 times and about 1,806 at 2.1 times, the ADR counted. There is no planned cut and no mid-run checkpoint. On a PLAN-CHECK the candidate moves are the start page, then the two fixes, each back to DOC.3.

**Round 2's validator dry run:** 0 violations and 82 warnings, identical to the accepted lines. DOC.0 stamps no requirement id.

## The coordinator's edits

These were not reviewed by a later round. Each is the coordinator's, recorded here:
- **Ruling 3, between the revision and round 2:** the size accepted; SECURITY.md:36's wording; the rule 7 sentence. The drafter carried them out, and round 2 read the result.

## The files

- `review-1.md` and `review-2.md` are the reviewers' reports, byte-exact from their transcripts.
- `notes.md` is the drafter's reasoning, as revised through round 2.

## Disclosures

- **Git commands.** These were checked from the three contexts' transcripts:
  - the drafter and both reviewers ran only the git forms their STARTs allow (`show`, `ls-tree`, `grep` and `archive` on a named commit);
  - none ran a command in the build worktree.
- **Temp files.** Each validator run put a `mktemp` shim first on PATH in its own scratch directory.
- **Writes.**
  - Round 1's reviewer briefly wrote one file (a `git show` redirect of the spec) to the session scratchpad's root, outside its directory, and deleted it at once. Its return disclosed this.
  - Round 2's reviewer wrote only its own scratch directory, and deleted it.
  - The drafter wrote only its output directory and its own scratch directory.
- **Reference names.** The coordinator's pattern-file grep (`grep -i -c -f`) over the contract, ledger lines, notes and both reviews counts zero in each.
