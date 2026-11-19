# Run-time insert T64a: fresh-context review record

Recorded 2026-11-18T23:26:04Z by the coordinator.

**Mode:** frozen once committed; corrections are dated addenda at the end.

The insert `docs/tickets/065a_T64a__kernel-authority-and-sandbox-wiring.md` splits T64 (kernel admission and budget enforcement) at the authority and sandbox seam.

**The split.** T64's worker returned a plan check before it wrote any code. The plan sized the contract at about 1,725 changed lines against its 900-line budget, on a subagent run that cannot compact. The coordinator accepted its proposed cut (T64 ruling 1, a gitignored work file). T64 then built and landed admission and budget (03fd67f), and T64a takes the authority and sandbox wiring. By a second ruling (T64a ruling 1), D-T57-5's kernel half, the ask's `awaiting_decision` wait, goes to T65, whose deliverable 5 already contracts it.

**How the contract was written and reviewed.** A drafter wrote it in a fresh context, as a scoped decompose-spec mode=extend (Phase 3). Four read-only reviewers then reviewed it, each in a fresh context, for Phase 4. Every context was a Claude Code general-purpose subagent on Claude Opus 5.5 at xhigh, and the coordinator verified each runtime from that context's own transcript before START.
- Rounds 1 and 2 read the repository at 9a7e3de, T63's close, while T64 was building.
- Rounds 3 and 4 read it at 03fd67f, T64's close.

Each file below is that reviewer's report for one round, saved byte-exact from the transcript.

| round | file | verdict | contract reviewed (SHA256) |
|---|---|---|---|
| 1 | `review-1.md` | REVISE (2 blocking, 9 advisory) | `e7bfffd1bc642936b775c9b2c66f2ad13c3d6cd197aaa30d5b583e6b5f33636b` |
| 2 | `review-2.md` | REVISE (1 blocking, 9 advisory) | `f7cd7a1a2b36c2b1fafb4df27a005209de5c1cc36f041a57dfcbc4debb816197` |
| 3 | `review-3.md` | REVISE (3 blocking, 3 advisory) | `be53a4c54690116c2a4e059b2f9d70b2d35aa01b53f814d80a5caa2f221a7db5` |
| 4 | `review-4.md` | CLEAN (6 advisory) | `82a19ae151446b84ac7b49661616e8afe628a6b1edab7f9ee91e91b890fb3065` |

The committed contract is the round-4 text with round 4's six advisories applied: SHA256 `0b183dca4fafb94b930ff6c4c60c70334b702baa1e4e7491e1161e72f6517598`. None of them changes a rule. Two complete exceptions, one adds a fault's fact class, one adds a fixture binding, one moves a path and one fixes a size sum. The drafter applied every finding of every round, almost always in the reviewer's own words.

**Round 1** made two corrections.
- The kernel holds no sandbox profile or backend configuration, so the read-only variant is the composition's pick.
- The generated requirement index cannot be hand-edited, so the ten ids stay at T64 and T64a stamps them.

**Round 2** removed a `CallOutcome` value that does not exist, and recorded the D-T57-5 ruling on file.

**Round 3** read T64's landed code and found three gaps.
- T64 never charged sandbox time. The kernel passes no `measured` to the guard, so T64a takes the charge.
- T64's ADR-220 found no additive form for a member on `RunHeader`, so the mode member is sized accordingly.
- The insert must set `nextTicket`.
