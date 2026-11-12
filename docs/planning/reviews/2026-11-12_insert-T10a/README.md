# Run-time insert T10a: fresh-context review record

Recorded 2026-11-12T21:24:38Z by the coordinator.

**Mode:** frozen once committed; corrections are dated addenda at the end.

The insert `docs/tickets/011a_T10a__generated-types-name-registered-sources.md` was written through a scoped decompose-spec mode=extend after T10. One read-only reviewer reviewed it in a fresh context (Claude Code general-purpose subagent, Claude Opus 5.5 at xhigh). The coordinator verified that runtime from the reviewer's own transcript before START. Each file below is that reviewer's report for one round, saved byte-exact from the transcript.

| round | file | verdict | contract reviewed (SHA256) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (3 blocking, 7 advisory) | `4f2b6524f8652e76efc027d36c2722d29e0b751176b128b7874900c1e6bacaaf` |
| 2 | `review-2.md` | REVISE (2 blocking, 3 optional) | `ea460ebe613c5452bd888a6571f5b947fb997e090d82b9b21d1d8c50ad731f94` |
| 3 | `review-3.md` | CLEAN | `2a963db997640075fa20e7e55eacf9df9ba0004076b0af4793d6fc6fe536f2fe` |

The committed contract is the round-3 text, SHA256 `2a963db997640075fa20e7e55eacf9df9ba0004076b0af4793d6fc6fe536f2fe`. The coordinator applied every finding, almost always in the reviewer's own words.

Round 1 corrected the coordinator's first measurement. The copies inlined in `UsageRecord` are `RecordRef`, not `Quantity`.
