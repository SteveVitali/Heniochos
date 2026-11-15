# Run-time insert T37a: fresh-context review record

Recorded 2026-11-15T04:12:26Z by the coordinator.

**Mode:** frozen once committed; corrections are dated addenda at the end.

The insert `docs/tickets/038a_T37a__bounded-test-parallelism.md` was written through a scoped decompose-spec mode=extend after T37. One read-only reviewer reviewed it in a fresh context (Claude Code general-purpose subagent, Claude Opus 5.5 at xhigh). The coordinator verified that runtime from the reviewer's own transcript before START. Each file below is that reviewer's report for one round, saved byte-exact from the transcript.

| round | file | verdict | contract reviewed (SHA256) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 6 advisory) | `1d6dac08ffb58ec546fce1afbc5389875a0eced34cc581a48d03eadc81abbe21` |
| 2 | `review-2.md` | REVISE (3 blocking, 1 advisory) | `2ef6b577ef290fc8ec638fecaf434d50a58006a21e3ea83bd5a810fd091f8341` |
| 3 | `review-3.md` | CLEAN | `7ba11997b822369f1abcb6108ae079c3cc111ee33d322a4687cfd5670cd46104` |

The committed contract is the round-3 text, SHA256 `7ba11997b822369f1abcb6108ae079c3cc111ee33d322a4687cfd5670cd46104`. The coordinator applied every finding, almost always in the reviewer's own words.

Round 1 narrowed the coordinator's diagnosis. T37's record names other processes in the 47.9 load, so the insert bounds only the harness's own share. It also found the lever, vitest's own `VITEST_MAX_WORKERS`, and the strict-environment trap that would have dropped that variable without a word.
