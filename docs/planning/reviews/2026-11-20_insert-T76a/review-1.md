REVIEW REVISE

1. **BLOCKING.** The two fallback records need T75's `finish` changed, but Out of scope (draft :137) gives "the chain … and the body" to T75. At 99e137f:
   - a summarising plan with no summary is refused `summary_unrecorded` (compact.ts:777–783);
   - `model` is `{ role }` only beside a summary (:849);
   - `attempts` is fixed at 1 and there is no `fallback` (:876–885);
   - `pendingSummary` returns one call (:467).

   So neither AC1's nudge fallback nor AC3's refused record can be written through the landed seams. Add to deliverable 1: "- **The chain's seams.** This ticket extends T75's `finish` input, `pendingSummary`, `summaryRequest`'s return and `SUMMARIZE_OLDEST_KNOBS` additively, so that a record can carry the nudge's attempts and fallback, or a refused reservation. That is not a stop." Append to :137: "; this ticket extends the chain's seams only as deliverable 1 says". In AC6 (:192), read "lists the new exports and each changed signature".
2. **Advisory.** The fallback cut (:274) leaves REQ-KRN-529's LV-06 leg in AC7 (:197) while 529's AC moves. Read: "with AC3, AC8's INJ-10m and AC7's legs for REQ-KRN-529 and REQ-KRN-557".
3. **Advisory.** AC3's "and cost" (:171) has no named source: `UsageCharge` holds only calls and tokens, and "reads usage only" (usage.ts:301–331). Append: "; the cost is the call's `CostRecord`, checked by `checkCost` and summed with `sumMoney`, and `context` prices nothing".
4. **Advisory.** AC3's iterations clause (:170) is ambiguous:
   - `usageCharge` ignores iterations (usage.ts:325–331);
   - a record's iterations cite other usage records (sources/model.ts:179–185);
   - `combineIterations` takes resolved tokens (usage.ts:140–146).

   Read: "the compaction call's usage record lists two iterations, one excluded and one included, each resolved to its record; the line's tokens equal `combineIterations` over them". AC9 should also mark iterations inside a `main` call (provider-native) as C1's, for REC.2.
5. **Advisory.** The nudge adds a commit boundary that the grid never crashes at. `Crash` has only none, before-record and after-record (state-pres.ts:83), and K2:951 asks for a crash at each boundary. Add to AC4: "In the `empty` stub's cells, a crash after the first off-template reply and before the nudge's request resumes with the nudge's call alone, to the uncrashed run's record". If the driver step cannot add this, the ADR marks it for REC.2.
6. **Advisory.** Deliverable 5 (:122) omits the S1 rule that T75a stated (076a:133; standalone.mjs:96–154). Add: "Its cases module imports the part only as `@heniochos/context` and names only exports in that entry's API report (S1)."
7. **Advisory.** The stub grid is 2 triggers × 4 stubs × 3 crash points × 5 repetitions = 120 runs. That is four times T75a's 30, under the 60 s child cap. `runBattery` already takes a summarising subject and stubs at the base (state-pres.ts:90–95, :113–127, :581). Add to AC5: "The plan check times that grid at the base and records the time."
8. **Advisory (gap in the split).** T76 keeps the docs page (ruling 1) but cannot document a summariser it does not build, and :135 excludes the page here, so no ticket documents the summariser. Add to deliverable 6: "- A summariser section appended to T76's `context` docs page, with one snippet its snippet test runs". Then :135 reads "… and its docs page, apart from deliverable 6's section".
9. **Advisory.** The reserved strings (:252) omit the role name, which K2:710 and :737 give as `compaction`. Add: "the summariser role `compaction`".
10. **Advisory.** The refused-reservation bullet in AC9 (:217) should also say which of the three forms a summariser error (K2:848) takes once T94 binds it.

**Checked and sound:**
- **The split.** Ruling 1's MOVES list and its three seam items are all held, nothing is claimed by both tickets, and ruling 0's five points are applied.
- **The spec.** REQ-KRN-523, -524, -529 and -557 (spec :2639–2659) match AC1 to AC3, AC7 and AC8, and the cited K2-B and K2-C lines re-confirm.
- **The refused form validates.** `summary` is optional and `model` is `'none' | { role }` (context.ts:167–180). `kind-fields.json` states no per-field optionality.
- **The seams exist.** `combineIterations`, `usageCharge` and `purposeLines` are at usage.ts:140, :325 and :357; `createModelClient` at client.ts:311; `StatePort` at compact.ts:333 and `ChainDeps` at :354. The draft names neither of the last two, though `ChainDeps.state` is required.
- **Charging matches T34.** `usageCharge` posts no step, and `compaction` is in `USAGE_PURPOSES`.
- **The ACs.** Every AC is tagged with its layer, and the universal phase-gate AC is present.

**Feasibility.** 1,290 to 1,370 lines with the margin, against 800 read at 1.75 times (1,400), is credible only at the edge: T75a landed at about 2.3 times its raw estimate. The estimate counts fixtures, which the budget excludes (plan check :5, draft :10), and that helps. Deliverable 2 is the right cut, because the usage line is independent of the grid; apply finding 2 with it.

**Records:**
- The chain row sits between rows 77 and 78.
- The PHASE LOG line is 1,505 bytes once filled, under 2 KiB. The Plan extensions line is about 2.25 KB, against T75a's 2,093; I found no bound on it.
- The T76 note matches ruling 1, and the T84 note matches T84:5, :25, :32, :39 and :48. The later-contract claims in ledger-lines §7 hold.
- check-build-memory on `git archive 99e137f`: 0 violations and 13 warnings, which equal the accepted list. With the contract, the row, both lines and both notes applied: 0 violations and 17 warnings. The four new warnings are byte-identical to ledger-lines §6 (:57–60).

**Operator-only:** none new. AC5 already sends a kit time over 60 s to the operator.

**Writes:**
- The only write was the allowed `mktemp -d` scratch copy, with TMPDIR and `--json` inside it, now deleted.
- A stray `> /dev/stdin` redirect was refused, so nothing was written.
- One `cd` went into the worktree, with no file opened and no git command run.