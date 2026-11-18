# Run-time insert T34a: fresh-context review record

Recorded 2026-11-14T21:21:38Z by the coordinator.

**Mode:** frozen once committed; corrections are dated addenda at the end.

The insert `docs/tickets/035a_T34a__documents-yaml-cases-independent-of-machine-load.md` was written through a scoped decompose-spec mode=extend after T34. One read-only reviewer reviewed it in a fresh context (Claude Code general-purpose subagent, Claude Opus 5.5 at xhigh). The coordinator verified that runtime from the reviewer's own transcript before START. Each file below is that reviewer's report for one round, saved byte-exact from the transcript.

| round | file | verdict | contract reviewed (SHA256) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (4 blocking, 5 advisory) | `cb96bfd0cf8cb78d09a3643357be4390b1382bf1a92ddcb55b5880f5ed92958e` |
| 2 | `review-2.md` | REVISE (1 blocking, 2 advisory) | `39453e8ced9de9c803a5a91165a0f65b0e5ec14a5b56f6a412869f35a4a0f296` |
| 3 | `review-3.md` | CLEAN | `f5815d11d7c8de0f969871be95c9589786ed289880e5ba791890bc6390838807` |

The committed contract is the round-3 text, SHA256 `f5815d11d7c8de0f969871be95c9589786ed289880e5ba791890bc6390838807`. The coordinator applied every finding, almost always in the reviewer's own words.

Round 1 widened the coordinator's diagnosis. The deadline starts when the worker comes online, so it also counts the worker's module load and any main-thread stall. And the kit's own parsers also ran at the default deadline.
