# Run-time insert T56a: fresh-context review record

Recorded 2026-11-16T14:25:57Z by the coordinator.

**Mode:** frozen once committed; corrections are dated addenda at the end.

The insert `docs/tickets/057a_T56a__policy-derived-scopes-in-authority-bodies.md` was written through a scoped decompose-spec mode=extend after T55, while T56 ran. One read-only reviewer reviewed it in a fresh context (Claude Code general-purpose subagent, Claude Opus 5.5 at xhigh). The coordinator verified that runtime from the reviewer's own transcript before START. The reviewer read the repository at fea35b9 only, through `git show` and `git grep`, because the T56 worker was live in the worktree. Each file below is that reviewer's report for one round, saved byte-exact from the transcript.

| round | file | verdict | contract reviewed (SHA256) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (6 blocking, 7 advisory) | `303b42042dba5bfa14926b3e5285d73b8a5ad8c49831454f7868ef946b164d5a` |
| 2 | `review-2.md` | REVISE (2 blocking, 7 advisory) | `7302f1324480add1b28245f76355b867001d9d8fb2b565ba276f5261f28c13e1` |
| 3 | `review-3.md` | CLEAN | `562c42ee7fb40b1daac454f69f7c5094f070c52d989658b1d2974149a1fc3dca` |

The committed contract is the round-3 text, SHA256 `562c42ee7fb40b1daac454f69f7c5094f070c52d989658b1d2974149a1fc3dca`. The coordinator applied every finding, almost always in the reviewer's own words.

**Round 1** made three corrections.
- It narrowed the coordinator's ruling. A scope from a repository layer, or any other repository- or attacker-chosen source, is content, and gets no position (X1:426, R2:667).
- It narrowed the mechanism to the colliding members themselves (`paths`, `cwd`). A skip over the whole scope would admit any content field under it, because the ledger never checks a body against its schema.
- It found that the walk's global seen-set would let an aliased object bypass the check once the verdict depends on position.

It also corrected the version claim: an optional `KindSpec` member is sized breaking, so `contracts` moves to 0.27.0.

**Round 2** made two corrections.
- It fixed the resolver rule's level.
- It replaced an unverifiable "SDK-built" premise with what the code shows: only definition-layer requests fill `admissionOutcomes`. The residual is stated in the ADR.
