# Run-time insert T65a, T65b and T65c: fresh-context review record

Recorded 2026-11-19T06:21:13Z by the coordinator.

**Mode:** frozen once committed; corrections are dated addenda at the end.

**The request.** On 2026-11-19 the operator asked for a TypeScript linter that "always succeeds before we open new PR's", modelled on respected open-source TypeScript projects, inserted immediately after the running ticket (T65). The request is quoted in full in T65a's contract.

**The insert.** Three contracts, all landing before T66:
- `docs/tickets/066a_T65a__lint-and-format-toolchain-and-reformat.md`: the toolchain, the config and guard, a repo-local one-level ternary rule, the reformat, the automatic fixes, the census, the docs and the format gate;
- `docs/tickets/066b_T65b__lint-fixes-contracts-authority-sandbox-egress-model.md`: lint fixes for five parts;
- `docs/tickets/066c_T65c__remaining-lint-fixes-and-the-lint-gate.md`: the remaining fixes, and the lint gate across the whole tree.

**How they were written and reviewed.** A drafter wrote them as a scoped decompose-spec mode=extend (Phase 3), in a fresh context. Five read-only reviewers then reviewed them, each in its own fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, and the coordinator verified each runtime from that context's own transcript before START.
- Round 1 read the repository at 3e51dbe, T64a's tip, while T65 was building.
- Rounds 2 to 5 read it at 4352c97, T65's close.

**The operator's answers.** Nine answers were given through the coordinator's question dialog, and each one shaped the drafts:
- licences approved by family;
- width 100;
- no baseline: every finding is fixed;
- budgets read at 1.75× from T66 on;
- the reference-loop bound raised, first to 160 and then to 200;
- size rules in the style guide only;
- one nested ternary allowed, with Prettier's default layout;
- loosening the style config needs the operator's answer.

Each answer is a GATE DECISIONS row in `docs/build/LEDGER.md`, with the operator's words verbatim. The coordinator's ruling 1 is a gitignored work file, cited by name and SHA256 in the rows. It turned the no-baseline answer into the three-ticket split.

Each file below is that reviewer's report for one round, saved byte-exact from the transcript. `research.md` is the drafter's research record, byte-exact, which T65a's contract pins by SHA256.

| round | file | verdict | contracts reviewed (SHA256 prefixes: 66a / 66b / 66c) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (6 blocking, 9 advisory) | `2662e7e6` (one ticket) |
| 2 | `review-2.md` | REVISE (6 blocking, 10 advisory) | `b1115f53` / `344c131d` / `e244fc34` |
| 3 | `review-3.md` | REVISE (3 blocking, 6 advisory) | `6bead712` / `1796769e` / `96fc3443` |
| 4 | `review-4.md` | REVISE (2 blocking, 4 advisory) | `4176ee6c` / `2d16180f` / `5e733df7` |
| 5 | `review-5.md` | REVISE (1 blocking, 4 advisory) | `3923ee4f` / `a81dc3c3` / `5e733df7` |

**No round returned CLEAN.** Each of round 5's findings came with exact replacement text, and its one blocking finding was in the coordinator's own boundary script, not in a contract. The drafter applied all five findings word for word. The coordinator then verified each edit by fixed-string match, instead of running a sixth round. The committed contracts are:
- 66a `b994a8aa4f42a852f6673693053fa4506187b01bc497d04f48b8e1527c1c7d01`;
- 66b `d4c1969afbdd3a2e647bcb2eaab45f00d6680c16028b078abc6ea74b29236e21`;
- 66c `14d60edf9a437683704aba53adedb9ef506eed08ee8d439f593f11af8864019b`.

**What each round changed:**
- **Round 1.** It named the layout-dependent tests the reformat would break, and found that the 100-line loop budgets are spec rows. It required exact licence ids, and closed the ways a later ticket could get round the gate.
- **Round 2.** It moved the loop bound to the operator's 200, and blocked directive comments for the correctness rules. It defined resizing per member with caps, and linted T65a's own files.
- **Round 3.** It found a lint-scope extraction bug, and found that a nested config file could loosen one package. It established that Prettier breaks a short nested ternary only when it overflows the width, which led to the operator's answer 9.
- **Round 4.** It found that a second root config file could slip past the check, and that T65a's boundary did not lint T65a's own style files.
- **Round 5.** It found a SIGPIPE false stop in the boundary's tightening check under `pipefail`.

**A disclosure.** The round-3 reviewer wrote one file outside its read-only scope: a copy of `docs/build/LEDGER.md` at 4352c97, in the session scratchpad. It reported this. The coordinator deleted the file, and nothing in either checkout was touched. Rounds 4 and 5 were told to write no file at all.
