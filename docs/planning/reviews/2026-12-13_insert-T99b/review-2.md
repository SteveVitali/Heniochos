REVIEW REVISE
I reviewed T99b rev-4 at 5108afc2. All 17 inputs match their hashes. There are 2 blocking findings, 7 advisory findings and 26 replacements. Replacements 1–15 and 26 go with finding 1, 16 with finding 2, and 17–25 with findings 3–8.

**Findings**
1. **Blocking (point 2).** The 200-step line holds a figure against a target that figure does not measure, and its sample count is wrong.
   - **The 199 count.** The RSS was read at every mark (`request`, `answered`, `exec`, `executed`: `nft1.test.ts:149–156`, `composed-world.ts:272`). That is about 798 reads a run, so 199 is the timing step count, not the RSS reads. It is also one world.
   - **Against the targets.** X3 §9 :628 asks for N ≥ 5 runs. T99's AC2 (:43) asks for "the C0 composition built from the packed artifacts, with N ≥ 5". ADR-389:31 says the figure is the vitest worker's, not a kernel process's. The drafter's own point 2 says 199 only satisfies `nft.ts:382–388`.
   - **Fix.** Make the line not-run `blocked` through `judgeNft`'s not-run form, quote 1,707 MiB inside ADR-389's envelope, have D-T99b-1 carry it, and leave LV-01 (D-T99-2) as its leg.
   - **Consequence.** NFT-4's claim then reads held if an idle line is held, else not-run, and never met. ADR-390 records that it does not take ADR-389's "held" reading. ADR-389 itself is not edited.
2. **Blocking (point 6).** Ledger-lines :5 says "from 2026-12-13, the date". The clock already reads 2026-12-13.
   - The insert note will put 2026-12-13 into D-T99-5, so a close that same day must flip with the full stamp (Records rule; BM-DEFER-01). Rev-4's wording would make that flip fail.
   - Contract deliverable 5 states the rule correctly; only the ledger-lines header is wrong.
3. **Advisory.** The NFT-4 measured lines need four things stated:
   - nearest rank, because `nft.ts:147–154` is not exported;
   - their phase: the custody child is read only at idle. The sidecar holds custody and the broker (`sidecar.ts:1–8`), so a met custody line must not read as covering the run's peak;
   - X3's per-role median [min–max] in the run ledger and the PR body.
4. **Advisory.** No check shows the measured starts open the existing ledger and keystore. A fresh home per start would pass every rev-4 case. The kill mutant must kill after the fixture's line, or it fails on the JSON parse instead of its own assertion.
5. **Advisory.** AC4 forbids every signal but the fixture's bound. That leaves a sidecar outliving its fixture unreapable, whereas T95c's form (`packed.test.ts:152–156`) reaps it and fails the case.
6. **Advisory.** The record shape `{…, record, memory}` has no slot for per-role instants or spawn-to-line time, which rev-4 puts "beside" the record. "at ready (peak)" is a point reading, not a peak. Units are unstated (ps reports KiB).
7. **Advisory.** The warm NFT-3 line should name its envelope: the denial loaded by `--import` and the `setImmediate` poll.
8. **Advisory.** `<rounds>` should read 2: the Plan extensions line, the PHASE LOG line and the header.
9. **Advisory, no replacement (size).** The size is credible. 320 raw comes to 1,088 at 3.4, under about 1,225, and the arithmetic checks.
   - The move will probably run above 2.0, since about 75 lines move from `packed.test.ts` :40–97 and :173–190.
   - The checkpoint stops only if the first 195 raw lines run at about 4.1 times, so it guards the right end.
   - The drafter's return table says "Driver 215 raw"; it should be 185.

**Replacements**
```
1 B: «is T99a's record's warm-up run (`rss.warmup.peak`, 1,789,444,096 bytes, 1,707 MiB), with `samples` the warm-up run's 199 steps (`nft1.run-1`'s warm-ups) and `warmups` 0, so held against 300 MiB, qualified in ADR-389 decision 4's words:» ⇒ «is not-run `blocked`, reason `200-step-run-needs-model-and-sandbox` (a 200-step run of the packed kernel process needs a model endpoint and real sandboxed tools, which rule 5 and this ticket's offline-only stage forbid), by `judgeNft`'s not-run form, and D-T99b-1 carries it. Its qualification quotes T99a's record's warm-up run (`rss.warmup.peak`, 1,789,444,096 bytes, 1,707 MiB; steady 1,108 MiB), never judged against 300 MiB: the worker's RSS was read at every mark (`request`, `answered`, `exec`, `executed`; `nft1.test.ts:149–156`) of one world, so it gives no sample count for X3's N ≥ 5 runs (:628) or T99's AC2, and in ADR-389 decision 4's words it is»
2 B: «no line reads `measured-by-t99b`; the 200-step line is held as deliverable 4 gives it;» ⇒ «no line reads `measured-by-t99b`; each measured NFT-4 line is met only within its limit and held otherwise, by the one verdict function; the 200-step line is not-run as deliverable 4 gives it;»
3 B: «T99a's committed record carries the 200-step RSS figure NFT-4's run line reads: the warm-up run's (ADR-389 decision 4).» ⇒ «T99a's committed record carries the 200-step worker RSS figure NFT-4's run line quotes, not-run: the warm-up run's (ADR-389 decision 4).»
4 B: «the cold-cache line; the 200-step line's envelope;» ⇒ «the cold-cache line; the 200-step line not-run, T99a's figure quoted in its envelope (ADR-389's Consequences read it held; this ticket does not);»
5 B: «NFT-3's cold-cache condition, unmeasured, with the warm line as its compensating control.» ⇒ «NFT-3's cold-cache condition, unmeasured, with the warm line as its compensating control; and NFT-4's 200-step line, not-run, with LV-01's composed run (D-T99-2) as its leg.»
6 B: «quoted only inside that envelope (X3 §9) and held against 300 MiB.» ⇒ «quoted only inside that envelope (X3 §9), in the not-run line's qualification, and never judged against 300 MiB.»
7 B: «- **The 200-step line:** the warm-up run's figure, held, in ADR-389 decision 4's words (deliverable 4).» ⇒ «- **The 200-step line:** not-run `blocked`, the warm-up run's figure quoted in ADR-389 decision 4's words (deliverable 4).»
8 B: «the 200-step line's `samples` are the warm-up run's 199 steps, since `checkNftReport` refuses a measured line under 5 samples (`nft.ts:382–388`) and X3's N ≥ 5 runs is not met by one world's figure.» ⇒ «the 200-step line is not-run, since one world's worker figure is neither X3's N ≥ 5 runs nor the kernel process, and `checkNftReport` refuses a measured line under 5 samples (`nft.ts:382–388`).»
9 BL: «and its 200-step line T99a's warm-up run's figure (1,707 MiB), held inside ADR-389's envelope.» ⇒ «and its 200-step line not-run `blocked` (D-T99b-1), T99a's warm-up run's figure (1,707 MiB) quoted only inside ADR-389's envelope.»
10 BL: «its 200-step line T99a's warm-up figure, held;» ⇒ «its 200-step line not-run, T99a's warm-up figure quoted;»
11 BL: «NFT-4's 200-step line held inside ADR-389's envelope)» ⇒ «NFT-4's 200-step line not-run with T99a's figure quoted inside ADR-389's envelope, D-T99b-1)»
12 BL: «unmeasured on the named Mac | A cold file cache needs a privileged purge or a reboot, which the host-safety rules forbid; the warm condition is measured |» ⇒ «unmeasured on the named Mac; and NFT-4's 200-step line (the kernel process over a 200-step run), not-run, T99a's worker figure (1,707 MiB peak, one world; ADR-389 decision 4) quoted in its envelope | A cold file cache needs a privileged purge or a reboot, which the host-safety rules forbid; the warm condition is measured. A 200-step run of the packed kernel process needs a model endpoint and real sandboxed tools; LV-01's composed run (D-T99-2) is its leg |»
13 BL: «REC.2 rules the condition a reading (warm only in round 1) or a measurement on a host where a purge is allowed |» ⇒ «REC.2 rules the cold-cache condition a reading (warm only in round 1) or a measurement on a host where a purge is allowed, and the 200-step line a reading or LV-01's measurement (D-T99-2) |»
14 BL: «the cold-cache lines not-run `blocked`)» ⇒ «the cold-cache lines and the 200-step line not-run `blocked`)»
15 BL: «- **REC.2:** D-T99b-1's cold-cache reading;» ⇒ «- **REC.2:** D-T99b-1's cold-cache and 200-step readings;»
16 BL: «On 2026-12-12 each note takes the full stamp; from 2026-12-13, the date.» ⇒ «A note on a day its row does not yet name takes the date; one on a day it names takes the full stamp. The coordinator's insert note puts its own day in D-T99-5, so a close on that day flips D-T99-5 with the full stamp, in the `DONE` prefix and in the note.»
17 B: «the verdict met only when `observed` is within the limit and held otherwise, which `checkNftReport` re-checks (:389–395).» ⇒ «by nearest rank as T99's statistic (`nft.ts:147–154`, not exported), the verdict met only when `observed` is within the limit and held otherwise, which `checkNftReport` re-checks (:389–395). Each line's qualification names its phase: the kernel process and the custody child at idle after the start, with no run (the sidecar holds custody and the broker, `packages/sdk/src/defaults/sidecar.ts:1–8`; its peak over a run is LV-01's, D-T99-2). The run ledger and PR body give each role's peak and steady RSS as median [min–max] (X3 §9, :628).»
18 B: «| No sleep, no signal | the fixture exits on its stdin line | a driver that kills the fixture: the exit-code check fails |» ⇒ «| Warm starts | the fixture reports whether the ledger's and custody's files under `deployment.defaultLayout` (as `packed.test.ts:163–169`) existed before its start: absent at the first warm-up start, present at every later one | a fresh home per start: the existing-state check fails |\n  | No sleep, no signal | the fixture exits on its stdin line | a driver that kills the fixture after reading its line, in place of the stdin line: the exit-code check fails |»
19 B: «no signal but a bound's `SIGKILL` to a fixture that has not exited by it, which fails the case (`packed.test.ts:148–149`'s form);» ⇒ «no signal but a bound's `SIGKILL` to a fixture that has not exited by it, or to its sidecar still alive once the fixture has exited, either of which fails the case (`packed.test.ts:148–149` and :152–156's form);»
20 B: «`process.memoryUsage().rss` at ready (peak) and after the engine has idled a fixed number of event-loop turns (steady).» ⇒ «`process.memoryUsage().rss` at ready and after the engine has idled a fixed, recorded number of event-loop turns (steady, not a timed idle), and `process.resourceUsage().maxRSS` (its high-water mark, in KiB) at the hand-off as its peak.»
21 B: «as `{ recordedAt, load: { start, end }, swap: { start, end }, record, memory }`,» ⇒ «as `{ recordedAt, load: { start, end }, swap: { start, end }, record, ready, memory }` (`ready`: per start, each role's instant and the test's spawn-to-line ms; `memory`: per start, the kernel process's RSS at ready, steady and peak and the custody child's, in bytes, `/bin/ps`'s KiB times 1,024),»
22 B: «the warm one judged by `judgeNft` over `nft3.warm` (cell `…darwin-arm64.warm`)» ⇒ «the warm one judged by `judgeNft` over `nft3.warm` (cell `…darwin-arm64.warm`), qualified with its envelope (a fresh `node` per start on an existing state root, T95c's denial loaded by `--import`, `status()` read on each `setImmediate` turn)»
23 BL: «rounds 1 (review 1 read draft 1; the coordinator corrects it if a review of this re-anchor runs)» ⇒ «rounds 2 (review 1 read draft 1; review 2 read rev-4)»
24 BL: «in fresh contexts in 1 round» ⇒ «in fresh contexts in 2 rounds»
25 BL: «verified), in 1 round» ⇒ «verified), in 2 rounds»
26 B: «so the builder writes each NFT-4 line in T99's» ⇒ «so the builder writes each measured NFT-4 line in T99's»
```

**The six points**
1. **Yes, rev-4 carries ruling 2's point 4.**
   - Conditions met: one function; met only within the limit, else held; its own case and mutant ("Miss holds"); ADR-390 under ADR-387's trigger.
   - `checkNftReport` accepts lines whose target comes from the `measured-by-t99b` line, with 20 samples. It refuses a met line past its limit (:389–395), a measured line under 5 samples (:382–388) and a null figure (:375).
   - It does not refuse a held line inside its limit; the "at each limit met" case covers that.
2. **199 is not honest** (finding 1). Not-run `blocked`, with the figure quoted inside ADR-389's envelope, serves better than held.
3. **State the rule, not the verdict** (replacement 2).
4. **Yes.**
   - X3 :627 asks for cold-cache and warm conditions separately. A claim is met only when every line is (`nft.ts:239–257`).
   - Neither REQ-ARCH-910 nor §14.2 :4871 nor T99's AC2 conflicts.
   - `blocked` fits `evidence.ts:38` ("a missing prerequisite or authority"): a purge needs root.
5. **Yes.**
   - T99b writes a new file, so T99a's report stays byte-identical.
   - T99a's cases read only `SOURCES.t99` and `SOURCES.nft1` and call `t99aReport` (`nft-lines.test.ts:64–67`, :142–162). New `SOURCES` keys and a `--insert T99b` branch leave them green.
   - The AC4 path list is right.
6. **The form is right; the date rule is not** (finding 2).
   - The insert note goes in the last cell, after its notes, and the flip follows D-T98-4's form, with T99a's "Change commit" form.

**Other checks**
- **The ready instant is reachable.** The `createComposition` binding exists (`engine.ts:81`, :301), `createLiveCoreComposition` is exported (`sdk/src/index.ts:94`), and `status` is at `live.ts:325`. The supervisor sets roles at `supervisor.ts:340` and emits no event.
  - The store and the engine may first read ready on the same loop turn, which still satisfies "at or before".
- **Real execution.** The denial passes `/usr/bin/sandbox-exec` (`target-manifest.ts:163`), so a real execution is caught only by the process-list check. That is enough.
- **Citations.** Every file:line rev-4 cites holds at 5108afc2: X3 :627–628 and :1656; spec :1206, :4871–4872 and :5090.
- **Records.**
  - The chain row, Sequence line and Plan extensions line (naming T100) are correct, and the CURRENT STATE edit sets `nextTicket` to T99b.
  - The amendment notes are correct; T106's AC6 quote matches its line :43.
  - The index is Form A, and the accepted-warning line matches the emitted warning byte for byte. ADR-390 is free.
  - D-T99b-1 is kind D with owner REC.2, extended by finding 1.
- **PHASE LOG line.** 1,452 bytes filled as rev-4 stands (with "2 rounds"), 1,462 after the replacements; both are under 2,048.

**Validator.** One run, tree mode, against the archive copy. I placed the row after `100b`, the contract, the Plan extensions line, the PHASE LOG line, the CURRENT STATE edit, the four amendment notes and D-T99-5's insert note. Each block was placed exactly once.
- Fill: stamp 2026-12-13T00:11:55Z, `<when>` 2026-12-13, rounds 2.
- Result: 0 violations and 137 warnings. That is the 136 accepted lines plus T99b's `reqindex` line (REQ-ARCH-910 on 100c). There is no `nextTicket` line and no other warning.

**Operator points.** None is required. If the coordinator wants a figure for the kernel process over a 200-step packed run before LV-01, that run needs real sandboxed tools, so only the operator could authorize it, as an exception to rule 5.

**Writes.** I wrote nothing outside `/private/tmp/claude-501/s/529820194874/scratchpad/T99b-review-2/`, which is removed (`test ! -e` passed). Git use was `show`, `ls-tree`, `grep` with path lists, and the one `archive`, all at 5108afc2.