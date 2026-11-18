# Run-time insert T60a: fresh-context review record

Recorded 2026-11-17T09:41:40Z by the coordinator.

**Mode:** frozen once committed; corrections are dated addenda at the end.

The insert `docs/tickets/061a_T60a__load-tolerant-whole-tree-bounds.md` was written through a scoped decompose-spec mode=extend after T60's second block, while T60 waited for a low-load window. Six read-only reviewers reviewed it, each in a fresh context (Claude Code general-purpose subagent, Claude Opus 5.5 at xhigh). The coordinator verified each runtime from the reviewer's own transcript before START. The reviewers read the repository through `git show` and `git grep` only:
- rounds 1 and 2 at 210dc11, while T60's change was staged in the worktree;
- rounds 3 to 6 at 7e2ee3d, T60's close. No cited file changed between the two commits.

Rounds 1 and 2 also read T60's gate logs, read-only. T60's worker deleted those logs at its close, so the log lines these reviews cite are the remaining record of them. Each file below is that reviewer's report for one round, saved byte-exact from the transcript.

| round | file | verdict | contract reviewed (SHA256) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 6 advisory) | `84148e93ef0d14e4c49ca8eb8ffc62b3ed0aead26a8d53efff6b915be3f27d25` |
| 2 | `review-2.md` | REVISE (2 blocking, 5 advisory) | `caf1e9f3c735d77fd48febbc3e69f75b6cba7a22558e8f82d78cbf817b49cb9e` |
| 3 | `review-3.md` | REVISE (1 blocking, 9 advisory) | `f99eb538726db28f84a6874f1e197091847a5bf6bceb7840f7bb5b626653a9ba` |
| 4 | `review-4.md` | REVISE (3 blocking, 5 advisory) | `9b419d6262fb9e6a61a5d1c76092a4ddd39248ead36061b1cd2822eb0c2ceb6a` |
| 5 | `review-5.md` | REVISE (1 blocking, 3 advisory) | `e4ac600c34c8010d51a9d786ee7521d95fe8e84eca8aaa13e54ae090cbbc3925` |
| 6 | `review-6.md` | CLEAN (2 advisory) | `553b59aae3e8eca6f94e87ed2e35f7910121bca9e8927d4fb495a8c273281710` |

The committed contract is the round-6 text with round 6's two wording advisories applied, SHA256 `7d9d051aace7ec63d946e286d708dc57be0b1c7819f1620603f7ee19c10083ce`. Neither advisory changes a rule. One narrows "any other call" to test and suite calls, and the other names which three kinds of bound are meant. The coordinator applied every finding of every round, almost always in the reviewer's own words.

**Round 1** made four corrections.
- The documents example declares its own deadline, because the runner gives an example no deadline channel and two runners run it.
- The seed list was completed and its candidates settled.
- `beforeAll` hooks doing whole-tree work joined the list.
- A numeric reopen clause replaces the watched finding's trigger.

**Round 2** made two corrections.
- The guard's resolution rules now follow vitest 5.1.0's runner: a hook never inherits a describe's timeout, and a test merges its parents' options.
- The reopen clause now uses only what gates record: per-command start and end loads, and file durations for hooks. T106 is the local-runner pipeline, and hosted CI is T120's.

**Round 3** found that `packages/documents-yaml/README.md` embeds `frontmatter.ts` byte for byte (`test/docs.test.ts:25`), so the README copy changes in step.

**Round 4** corrected three things.
- The rename mutation's expected findings: two, not one.
- The contract's reading of ADR-197, whose load was also from outside the build, and whose revisit trigger names package suites only.
- One line cite.

It also raised the size budget to 400 lines.

**Round 5** found that the guard must match calls by their `vitest` import, since vitest itself exports `suite`, and removed a contradiction over `describe.each` that round 4's edit had made.

**A disclosure.** The round-2 reviewer wrote one scratch file outside the repository, a copy of vitest's row from pnpm's index, in breach of its read-only rule, and reported it. The coordinator deleted it. Nothing in the repository was touched.
