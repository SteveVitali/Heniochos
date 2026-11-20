REVIEW CLEAN. No blocking finding. Two optional one-line advisories are below.

**Review 1's ten findings are all applied as worded:**
- F1: deliverable 1 :98, verbatim. The Out of scope clause is appended to the T75 line at :139, and AC6 :196 carries its text.
- F2: :279. F3 and F4: AC3 :172–173, and AC9 :220.
- F5: AC4 :182. F6: deliverable 5 :123. F7: AC5 :191, with the drafter's lead-in sentence.
- F8: deliverable 6 :127, and the "apart from" text at :137. F9: :256. F10: :221.

**Sanity pass:**
- **Split and rulings:** ruling 1's MOVES list and seam items 1 to 3 are held, nothing is orphaned or claimed by both tickets, and ruling 0's five points are honoured (the budget is 850, as accepted).
- **Spec and K2:** spec rows :2639–2641 and :2659 match AC1 to AC3, AC7 and AC8. K2:706–711, :717, :748, :761, :797, :809, :848–854, :949 and :968 all re-confirm.
- **Contracts at 99e137f:** `summary` is optional in context.ts:167. `evict` is in `COMPACTION_OPS` (vocabulary.ts:100).
- **Code seams:** all exist. `combineIterations` and `usageCharge` are at usage.ts:81 and :157 in my excerpt, and `purposeLines` and `checkCost` follow them. `sumMoney` is at values.ts:229. `createModelClient` is at client.ts:311, `StatePort` at compact.ts:333 and `ChainDeps` at :354. `compaction` is in `USAGE_PURPOSES`, and `usageCharge` has no step member.
- **The other cited anchors** in the draft and in the T76 and T84 notes match 99e137f, and every AC is tagged with its layer, the universal phase-gate AC included.
- **check-build-memory:** on `git archive 99e137f` it reports 0 violations and 13 warnings, which equal `accepted-warnings.txt`. With the contract, the chain row, both log lines and both notes applied, it reports 0 violations and 17 warnings. The four new warnings are byte-identical to ledger-lines :57–60.
- **Records:** the PHASE LOG line is 1,432 bytes once filled with a short outcome, under 2 KiB. The Plan extensions line is 2,271 bytes; I found no bound on it.

**Findings (both advisory):**
1. **AC5 :191 understates the grid.** It says 120 runs, but AC4 :182 (F5) adds a crash point at the nudge boundary to the `empty` stub's cells. Read: "The stub grid is 2 triggers × 4 stubs × 3 crash points × 5 repetitions, 120 runs (deliverable 3), plus AC4's nudge-boundary cells."
2. **The nudge and `maxSummaryAttempts` could conflict.** K2:717 sets `maxSummaryAttempts` to a default of 1, while K2:711 and AC1 :159 call for one repair nudge, which is a second call. If a worker reads the knob as total attempts, the nudge never happens and AC1 fails. In AC9 :219, read: "the summariser knobs that C0 declares, and how `maxSummaryAttempts` (K2:717, default 1) counts the one repair nudge and the record's `attempts`;".

**Operator-only:** none.

**Writes:** the only write was the allowed `mktemp -d` scratch copy in the session scratchpad, with TMPDIR and `--json` inside it. The insert was applied only in that copy, and the copy is deleted. In the worktree I ran only git show, grep, ls-tree and the allowed archive, with no `cd` into it, and I opened no `.env`, `local-only-docs/` or term-list file.