REVIEW REVISE: T99a rev-2, round 2. I found 4 blocking and 7 advisory findings and wrote 27 replacements. I tested all 27 on copies of rev-2: each old string occurs exactly once, they apply in order, and the filled PHASE LOG line is still 1,541 bytes. All 12 input hashes matched.

**Findings** (anchors are at 1ffdac80; "A:n" is a line of rev-2's contract)

1. **Blocking (point 3): the operations-page lines judge a figure against a target it does not measure.**
   - X3:630 opens NFT-6 with three items from X1 §5.1's OperationsPort: the operations list, `reconcileStart` and NotificationSink (X1:312–334).
   - The spec's engine method inventory puts `operations.*`, "the OperationsPort", at C1 (spec :2968). X3's ADR-30 C0 listing "without a resident daemon" (X3:533) has no landed part: no package `src` names `recoveryCandidates`, `OperationsPort` or `operations.list` (git grep over all 24 package `src` trees).
   - The run pages are REQ-DX-202's `runs.*` methods (spec :2957), so they are not this surface.
   - Fix: the line becomes not-run `skipped` (`no-c0-operations-list`), and the reading goes to D-T99a-1. Replacements 1, 2, 3 and 26.
2. **Blocking (point 2): rev-2's AC3 drops T99's AC3, and it lets the NFT-6 claim read met on a partial census.**
   - T99's AC3 (T99 contract :44) says "the report lists each with the S4 stage result it relies on". Rev-2's own T102 amendment note (ledger-lines :42) and D-T99-3 close note (:66) also put every cap in the report.
   - `claimsOf` (nft.ts:239–257) judges only the lines that are present. With the other caps listed only in ADR-389, four met lines would make NFT-6's claim read met.
   - Fix: every other C0 queue or page gets a not-run line through `judgeNft`'s not-run form. Replacements 1 and 2.
3. **Blocking (point 1): as written, a cap whose guard is removed still writes `met`.**
   - "`observed` the largest the part accepted at the cap (its control)" (A:65) always equals the cap, whatever the guard does. `checkNftReport` re-checks only `observed` against the limit (:389–395).
   - No case or mutant covers the NFT-6 verdict.
   - Going around `judgeNft` hits ADR-387's "one judgement" consequence (ADR-387:164–167) and its revisit trigger (:186), so ADR-389 must record it.
   - Replacements 2 to 6.
4. **Blocking (record, point 6): D-T99-5's insert note goes in the wrong cell.** Rev-2 says "evidence cell", but D-T97-1 and D-T98-4 carry every dated note in the last cell. Replacement 24.
5. **Advisory (point 6): the D-T99-5 close note lacks the precedent's form.** D-T97-1's T97a note carries "Change commit …; PR: …" and "Stays OPEN for …". Replacement 25.
6. **Advisory (census): `approvals/list` is unpaged.** It has no `limit` (contracts engine.ts:217–220) and returns every view of every run (kernel approvals.ts:106–118). It is no cap, so it gets no line; it is a D-T99a-1 reading. Replacements 7 and 26.
7. **Advisory (point 4): the warm-up layout passes, but two things should be stated.**
   - `checkTimingClaim` accepts it (timing.ts:367–391), and `count(0)` passes `nft_warmups_missing` (nft.ts:352–358).
   - Runs 2 to 5 should be qualified so that 0 warm-ups is not read as a cold run.
   - All conditions must share one `collection` (:472–478).
   - Replacement 9.
8. **Advisory (NFT-1 reachability): one risk is unverified.** The ceilings route holds: `set` overrides, the host clock, 300 tool calls, a fake exec under 100 ms a call (testkit fakes.ts:536), and `noProgressMs` on the host clock. But the definition has a `compact` component (sdk coding.ts:110–120) that the script does not answer. Replacement 10.
9. **Advisory (anchors):** `check: true` is at composed-world.ts:240 (:41 is `CHECK`). The journal-gap draft is at client.ts:611–628. The met check is at nft.ts:389–395. Replacements 11, 12 and 2.
10. **Advisory (mutants):** "the assertion loosened to `!ok`" is not a product mutant. Replacements 13 and 14.
11. **Advisory (records):**
    - T99's contract has no split amendment note (78 lines; its last note is dated 2026-12-11). Replacement 8.
    - The rounds are 2. Replacements 19, 20 and 23.
    - D-T99a-1's evidence is fixture-verified. Replacement 27.
    - Size: my additions add about 15 raw. Replacements 15 to 18, 21 and 22.

**Replacements**
```
1 A: «each NFT-6 cap with at least 5 overflows has a line naming its case, the `operations-page` lines among them, and every other C0 cap in § Notes is listed with its case or stage in ADR-389;» ⇒ «every C0 queue or page in § Notes' NFT-6 list has a line naming its case or the S4 stage it relies on (T99's AC3: the report lists each): measured where its case overflows at least 5 times, met only when its observed count is within its cap and held otherwise, else not-run `skipped` (`under-five-overflows`) or, with no case, `blocked` (`needs-real-backend`); `nft-6.operations-page.any` is not-run `skipped` (`no-c0-operations-list`); NFT-6's claim is never met while any of its C0 lines is not-run or held;»
2 A: «`samples` the case's overflows (5), `warmups` 0, `observed` the largest the part accepted at the cap (its control), `met` only within the limit, as `checkNftReport` re-checks (:382–394), and the qualification naming the case and its exact outcome. A line is written only for a cap whose case overflows at least 5 times (`TIMING_MIN_SAMPLES`; a measured line under it is refused, :382–387): the four caps of deliverable 2 and T99's `operations-page`. T99's `operations-page` target (C0, 100 per page; ADR-387 decision 2) is read on the engine's run pages: one line each for `runs/list`, `runs/events` and `runs/receipts`, observed 1024 against 100, so held, qualified with the cap's refusal past 1024 (§ Notes, "Points for the coordinator"). Every other C0 cap keeps its landed case or S4 stage in ADR-389, the run ledger and the PR body, not as a line.» ⇒ «`part` the cap's package, `samples` the case's overflows (5), `warmups` 0, `observed` the largest count the part accepted over the control at the cap and the 5 overflows, as the case asserts it (the cap while the guard holds, more once it is removed), its verdict from one builder function, `met` only when `observed` is within the limit and `held` otherwise, as `checkNftReport` re-checks (:389–395), and the qualification naming the case and its exact outcome. A measured line needs at least 5 overflows (`TIMING_MIN_SAMPLES`; :382–388): deliverable 2's cases give six, one per run page (limit 1024), the ledger group (64), the release chunk count (the case's decision's `limits.chunks`) and the broker batch (32). Every other C0 queue or page in § Notes' list has a line too, in `judgeNft`'s not-run form, its source the landed case or S4 stage it relies on: `skipped` (`under-five-overflows`) where its case overflows fewer than 5 times, `blocked` (`needs-real-backend`) where none exists (the interactive pipe); a per-item bound has none. T99's `operations-page` target (C0, 100 per page; ADR-387 decision 2) is X1 §5.1's OperationsPort list, the first of the three §5.1 items X3 §9's NFT-6 row opens with (X3:630), whose surface `operations.*` the spec's method inventory places at C1 (`docs/2_canonical_spec.md:2968`); no C0 part lists operations or recovery candidates at 1ffdac80, and the engine's run pages (REQ-DX-202) are not it, so `nft-6.operations-page.any` is not-run `skipped` (`no-c0-operations-list`), qualified with that reading, D-T99a-1's. NFT-6's claim is therefore not-run, never met on a partial census.»
3 A: «- **Points for the coordinator** (T99 as built): NFT-6's lines are written in T99's line form, not by `judgeNft`, which judges only timing conditions; T99's `operations-page` target at 100 is read on the engine's 1024-item pages, so held; caps cited from a landed case with fewer than 5 overflows are listed, not lines.» ⇒ «- **Points for the coordinator** (T99 as built): NFT-6's measured lines are written in T99's line form, not by `judgeNft`, which judges only timing conditions, so ADR-389 records it under ADR-387's revisit trigger ("a check this record does not have") and the verdict stays in one builder function; T99's `operations-page` target has no C0 surface, so its line is not-run; a cap whose case overflows fewer than 5 times is a not-run line, so the report lists each cap (T99's AC3).»
4 A: «| a builder writing `met` without `judgeNft`: the built-record case fails on the verdict |» ⇒ «| a builder writing `met` without `judgeNft`: the built-record case fails on the verdict |\n  | NFT-6 miss holds | an NFT-6 entry built in the case whose observed count passes its cap is written held, and one at its cap met | the builder writing `met` without comparing `observed` to the limit: the built-entry case fails on its verdict |»
5 A: «or one whose warm-up run is counted as measured, is refused.» ⇒ «or one whose warm-up run is counted as measured, is refused; an NFT-6 entry whose observed count passes its cap is written held.»
6 A: «the NFT-6 readings for D-T99a-1;» ⇒ «the NFT-6 readings for D-T99a-1; NFT-6's measured lines in T99's line form outside `judgeNft`, under ADR-387's revisit trigger, with their verdict in one builder function;»
7 A: «are not queues or pages.» ⇒ «are not queues or pages. `approvals/list` has no page bound at all (`contracts/src/sources/engine.ts:217–220`; `kernel/src/approvals.ts:106–118`): no cap, so no line, and a D-T99a-1 reading.»
8 A: «AC5 and its notes, with the split's amendment note)» ⇒ «AC5 and its notes; the split is recorded in ADR-387 decision 1 and D-T99-5, and T99's contract has no amendment note for it)»
9 A: «so run 1's lines give 199 warm-ups and the others 0, and the warm-up run is counted once;» ⇒ «so run 1's lines give 199 warm-ups and the others 0, each of runs 2 to 5 qualified as following the warm-up run in the same worker, and the warm-up run is counted once; every condition takes one `collection`, `isolated` in the committed record and `parallel-suite` in the short run (`timing.ts:472–478`);»
10 A: «Each world is drained by a deadline read from that clock, never `LATER`.» ⇒ «Each world is drained by a deadline read from that clock, never `LATER`. The script answers every request: a compaction request (the definition's `compact` component, `packages/sdk/src/defaults/coding.ts:110–120`) or any other it does not hold ends the run, which the driver fails on, never padding the script.»
11 A: «The world is opened `check: true` (`composed-world.ts:41`)» ⇒ «The world is opened `check: true` (`composed-world.ts:240`, :286, :381; `CHECK`, :41)»
12 A: «(`egress/src/client.ts:576–611`, moved by FIX.5 from :530–565, text unchanged)» ⇒ «(`egress/src/client.ts:576–589` and the gap draft at :611–628, moved by FIX.5, text unchanged)»
13 A: «each mutant that loosens the guard or the assertion fails it.» ⇒ «each mutant that removes the guard or answers another outcome fails it on its exact outcome, which a reading of `!ok` alone would pass.»
14 A: «| the cap guard removed, or the assertion loosened to `!ok`: each case fails on its code |» ⇒ «| the cap guard removed, or its outcome changed to another refusal (which a `!ok` reading passes): each case fails on its exact outcome |»
15 A: «(ten NFT-1 lines; NFT-6 lines in T99's form; `operations-page`) | 55 | 20 | 255 | 218 | 233» ⇒ «(ten NFT-1 lines; a line for every C0 cap, measured or not-run; the NFT-6 verdict and its case) | 65 | 25 | 306 | 261 | 279»
16 A: «| **All** | 185 | 160 | **1,173** | **1,001** | **856** |» ⇒ «| **All** | 195 | 165 | **1,224** | **1,044** | **902** |»
17 A: «3.4 comes nearest, at 1,173.» ⇒ «3.4 comes nearest, at 1,224.»
18 A: «Past about 647 measured lines there (1,225 less the rest's 578 at 3.4)» ⇒ «Past about 596 measured lines there (1,225 less the rest's 629 at 3.4)»
19 AL: «rounds 1 (review 1 read draft 1; the coordinator corrects it if a review of this re-anchor runs)» ⇒ «rounds 2 (review 1 read draft 1; review 2 read this re-anchor)»
20 AL: «reviewed in fresh contexts in 1 round (» ⇒ «reviewed in fresh contexts in 2 rounds (»
21 AL: «About 345 raw: about 1,173 at 3.4 times, 1,001 at 2.9, 856 at the measured rates of its file classes; checkpoint after the driver, stopping past about 647 measured lines;» ⇒ «About 360 raw: about 1,224 at 3.4 times, 1,044 at 2.9, 902 at the measured rates of its file classes; checkpoint after the driver, stopping past about 596 measured lines;»
22 AL: «About 345 raw: about 1,173 at 3.4, 1,001 at 2.9; checkpoint after the driver (stop past about 647).» ⇒ «About 360 raw: about 1,224 at 3.4, 1,044 at 2.9; checkpoint after the driver (stop past about 596).»
23 AL: «verified), in 1 round ·» ⇒ «verified), in 2 rounds ·»
24 AL: «**At the insert (coordinator), appended to D-T99-5's evidence cell:**» ⇒ «**At the insert (coordinator), appended to D-T99-5's last cell, after its OPEN note (D-T97-1's and D-T98-4's form):**»
25 AL: «- D-T99-5: `— <when> T99a (ADR-389): met in part: T99a's items have landed (the NFT-1 driver and its committed record, the past-cap cases, the NFT-6 lines and the dated report). T99b's remain; T99b's close flips this row.`» ⇒ «- D-T99-5: `— <when> T99a (ADR-389): met in part. This row's T99a items have landed at fixture layer, each with its test and ADR-389: deliverable 1's measurement (packages/reference-agent/test/nft1.test.ts; its record docs/build/reports/T99a-nft1-macos.json) and deliverable 3's NFT-6 half (the past-cap cases, the runs/list, runs/events and runs/receipts pages' among them, and a line for every C0 cap in docs/build/reports/T99a-nft-macos.json; NFT-6's operations page not-run, D-T99a-1). Change commit <sha>, with this note in T99a's close commit; PR: stacked, opened by the coordinator at landing. T99b's items are owed. Stays OPEN for T99b's close.`»
26 AL: «ruling 1 for the T99 split, point 2) | Each is a reading» ⇒ «ruling 1 for the T99 split, point 2); T99's `operations-page` target (C0, 100 a page; ADR-387 decision 2) has no C0 surface: X1 §5.1's OperationsPort list is `operations.*`, C1 in the spec's method inventory (`docs/2_canonical_spec.md:2968`), X3's ADR-30 C0 listing without a daemon has no landed part, and the engine's run pages are not it, so its line is not-run; `approvals/list` answers every approval of every run unpaged (`packages/contracts/src/sources/engine.ts:217–220`; `packages/kernel/src/approvals.ts:106–118`); and NFT-6's measured lines are case-backed records in T99's line form, outside `judgeNft` (ADR-389) | Each is a reading»
27 AL: «| engineered: `packages/ledger/test/sweep.test.ts:207` (truncated, bound_reached); ADR-389 |» ⇒ «| fixture-verified: `packages/ledger/test/sweep.test.ts:207` (truncated, bound_reached); `docs/build/reports/T99a-nft-macos.json` (NFT-6's lines); engineered: ADR-389 |»
```

**The six points**
1. **NFT-6 lines in `NftLine` form:** acceptable, with conditions.
   - `checkNftReport` accepts a well-formed new target (nft.ts:324–339). An `operations-page` line must carry T99's exact fields, or it is refused `nft_target_altered`.
   - It refuses a met line past its limit (:389–395), fewer than 5 samples (:382–388) and missing counts.
   - It cannot see an `observed` that was written regardless of the case. Finding 3 fixes this with the observed count taken over the overflows, one verdict function, and a built-entry case with its mutant.
2. **Caps under 5 overflows:** "listed, not lines" is wrong (finding 2). A not-run `skipped` line with a reason serves better.
3. **Operations page:** see finding 1.
   - If the coordinator instead reads X1 §3's `OperationPort.list` as the operations list, then `runs/receipts` alone is its C0 analogue (held, 1024 against 100). `runs/list` and `runs/events` would still not be.
   - T99's committed line (`measured-by-t99a`, C0, 100) and its `NFT_TARGETS` row are as rev-2 says.
4. **Warm-up layout:**
   - `checkTimingClaim` accepts it.
   - `checkNftReport` does not refuse 0 warm-ups (0 is a count).
   - The warm-up run is counted once, on run 1's lines.
   - Finding 7 adds the qualification for runs 2 to 5.
5. **The builder:** right package and path, with no graph edge change.
   - `reference-agent` already has a `testkit` dev edge (package.json; composed-world.ts:33).
   - It runs under plain node, as nft-report.ts does (the package is `"type": "module"`), and reads JSON, never composed-world.ts.
6. **D-T99-5's notes:** the date rule holds (the rows hold 2026-12-12 from 20:46:17Z). The insert note's cell is wrong (finding 4), and the close note's form needs finding 5.

**Hunt items 2, 3 and 5 to 8**
- **NFT-1 (item 2):** per-run lines with X3's medians, as C1 gives them. It is a record, never a wall-clock assertion. Reachability is as in finding 8.
- **NFT-6 census (item 3):** nothing added or dropped since rev-1 beyond the moved `client.ts` anchor. FIX.5 added no queue or page cap; its 128-character and clash refusals are per-item.
- **Host safety (item 5):** holds as AC4 states.
- **Code paths (item 6):** every other anchor I checked holds.
- **Records (item 7):** the chain row, Sequence, Plan extensions (naming T100, with T99b following), CURRENT STATE and Form A index lines are right. ADR-389 is free.
- **Size (item 8):** rev-2's arithmetic is exact and credible at T99's 3.1. With these fixes the checkpoint has no slack at 3.4 (595 expected against a stop at 596; FIX.5's had 3), and 211 at T97b's 2.2.

**Validator:** run once in tree mode. Exit 0, 0 violations, 136 warnings.
- **The warnings:** exactly the 134 accepted lines (none missing), plus T99a's two `reqindex` lines, byte-identical to rev-2 §7. There is no `nextTicket` line and no other warning.
- **Placed in the copy, each block once (checked by count):** the row after `100a`, the contract, the Plan extensions line, the PHASE LOG line at the end, the 2 CURRENT STATE lines, the 4 amendment notes, and D-T99-5's insert note in the evidence cell, as rev-2 gives it (the validator does not check the cell).
- **Fill:** `<date>` 2026-12-12T22:24:10Z (`%F` where the form takes a date); `<when>` the same stamp; `<DAY>` 2026-12-12; rounds 2; base `1ffdac8`; chainTip `stevenvitali/heniochos-spec1-fix-5`. The PHASE LOG line is 1,541 bytes filled.

**Operator points**
1. If REC.2 rules that X3's ADR-30 C0 OperationsPort listing is owed in round 1, against spec :2968's C1, that is a scope question.
2. Paging `approvals/list` would be a `contracts` change.

**Writes:** nothing outside my own directory. That directory is deleted, and `test ! -e` confirmed it.
- **One breach of the read rule:** I ran one `git show 697a65ea:packages/egress/src/client.ts`, a read at a commit other than 1ffdac80. Nothing from it is used here except rev-2's own shift, which it confirmed.
- **Otherwise:** git only for `show`, `ls-tree`, `grep` with path lists, and the one `archive` at 1ffdac80. No tests, builds or installs.

harness: claude-code/claude-opus-5-5/xhigh