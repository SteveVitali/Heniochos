REVIEW REVISE
All input hashes matched, including T101's contract 5dfac75e… and the spec 116c9cc4…. I read the repository at aecbf544 only. Harness: claude-code/claude-opus-5-5/xhigh.

**Findings** (B = blocking, A = advisory; bracketed numbers are replacements)
1. **B. T101f's table can pass a row on part of its clauses.** F:47, :140 and :142 leave the observable to the worker, and the stop clause fires only when the how-to-verify names no LV-01 record. Several cited rows need events that no G0 run produces without a condition: D-T93a-1 (a conversation run, and an unverified definition refused; REQ-DX-303, spec :4100), D-T55-1 (forged or reused authorizations refused; REQ-SEC-202, :2250), D-T85-1 (refused profiles, a degraded role; REQ-PLAT-323, :4687), D-T93-1 (a spawn refusal), D-T87a-2 (a stale edit) and D-T69-1 (a resume and a compaction). Spec :930 says "a row whose condition is undefined is unscorable, never passed"; see also :939. Some spine rows will read `not-run` at G0. [11, 14, 22, 52, 54]
2. **B. A miss can pass.** F:51 lists a row on a run only where its observable and the general pass both hold. A run with a checker violation, a byte-scan hit or a contradicted predicate therefore never holds the row, which then passes on the other runs. This breaks contract :43 ("No held row is reported passed") and the ranking at `claim-report.ts:67` and :290. [12, 15]
3. **B. Ruling 2's P6 is not carried** (notes § 8 item 5 as B reads it: such a row also needs a composed cell). Nine COMPOSED rows have only HOST entries at G0 in the catalogue: REQ-KRN-203, -DX-140, -ARCH-902, -KRN-328, -DX-151, -EVAL-304, -KRN-307, -POS-406 and -POS-800. F:51 and notes 11.4 let each pass on its HOST cell alone. [13]
4. **B. REQ-ARCH-910 can pass on T99b's line.** F:57 gives it a G0 cell. An `nft-` cell reads `latestMeasured`'s verdict (`claim-report.ts:157–159`), which skips a not-run line (`nft-read.ts:37`) and so returns T99b's packed-box line. [18, 20]
5. **B. NFT-4's kernel idle line is not measured as defined** (F:53). The job's kernel shares the vitest worker with vitest itself; T99b read a fixture's own process (`nft34.test.ts:1–11`). If this line were judged and held, it would replace T99b's line for every later reader (`nft-read.ts:29–45`). P2's own rule says to write it not-run. [16, 17, 19, 26]
6. **B. There is no hard per-job timeout** (§3.8 :1003). E:245 relies on vitest's case timeout, which fails the case without settling the job's promise. The `finally` that restores STOP-PAID may then never run, and the admission stays unended, so the round's journal counts it as live (`legs/jobs.ts:228–238`). `runLegJob` checks the limit only between steps (:339), and `runJob` has no abort (`testkit` `jobs.ts:509`). T101 needs a `stop()` input (about +15 raw). [1, 2, 27–29, 37]
7. **B. A dry mode that ran past its admission could make a paid call before `PAID-GO`.** The dry admissions run with the real key loaded and a scratch STOP-PAID that is never created (E:109), and no case holds this. [29, 30]
8. **B. PAID EXECUTION is not carried whole.** Compared with the worker START (:68, :72, :74), E drops "assigned to GATE-LIVE-0", "never guess either", and "Every other child gets T98's isolated, allowlisted environment, with FIX.5's minted names and no key". The model id, price and tariff still name T101's `haiku.ts`, which is now T101c's (E:22, :97, :99). [33–37]
9. **B. Four EL records are wrong.**
   - The chain row is placed "after row 105d", ahead of 105f (EL:5).
   - `<base>` and the re-anchor name T101d's close (EL:3, :56).
   - EL:11 and :67 keep draft 1's command form and "the vitest main process keeps every `.env` name", which contradicts P8.
   - T105's note cites ADR-409 for the price table (EL:30); it is now ADR-412.
   
   [45–51]
10. **A. E:71 overstates P8.** Custody's take deletes the key from the worker's own `process.env` (`host.ts:511`, `live.ts:256`), so the vitest main process keeps the key for its whole life. [40]
11. **A. Missing seams.** T101e never calls `perJobNft` or `predicateCells` (E:67, :73), though FL:44 expects both, and AC9's report leaves out T101f (E:75). [38, 39, 44]
12. **A. Stop-past figures are too loose.**
   - After T101a's and T101f's checkpoints, about 1,050 and 1,040 at 3.4 remain (notes § 5). A stop at 900 can therefore land near 1,950; 700 keeps them within budget.
   - T101e's named cut targets T101f, which has already closed by that checkpoint.
   
   [5, 9, 10, 21, 24, 25, 42]
13. **A. P9's real case is missing from `PAID-READY`'s steps and return,** and the contract never says it starts without Node's loader. [31, 32, 41]
14. **A. Records.**
   - D-T101-1's note leaves out T101f (AL:31).
   - AL:37 still says "five parts".
   - The re-anchor still checks the old real-case cut (A:27, AL:41).
   - There are 18 kind-V rows, not 17. FL:7, :11 and :15 also say 17 and are not replaced.
   
   [3, 6–8, 22, 54]
15. **A. Round 1 A's finding 17 (the committed notes path) is not carried** (A:34, E:42, F:37). Notes §§ 1–10 also contradict § 11. [4, 23, 43, 53]
16. **A. GATE-G1's note (EL:34) leaves out the count of 121 rows and T121's re-check.** The claim report's reason reads "no cell at this gate". [52]

**Replacements**
```
1 S: «and the eval records that trial failed.» ⇒ «and the eval records that trial failed.\n     - a `stop()` input, which T101e's 150-minute timer calls (§3.8 line 1003: per-job runner timeouts are hard bounds; `runLegJob` reads the limit only between steps, `legs/jobs.ts:339`): from then on no step starts, every waiting or new model request is refused typed and never sent, the live subject run is cancelled through the engine's public `runs/cancel`, and the job ends `stopped`, its end recorded in the journal.»
2 S: «STOP-PAID read once, spend not read.» ⇒ «STOP-PAID read once, spend not read, `stop()` ignored by a live run's next request.»
3 A: «  - whether T101's named cut (the real case to T101e) was taken.» ⇒ «  - whether T101's named cut moved the malformed call and its oracle here (about 30 raw).»
4 A: «the drafter's notes as committed (§§ 2, 8, 9 P10).» ⇒ «the drafter's notes as committed at `docs/planning/reviews/<date>_insert-T101-split/notes.md` (§§ 2, 8, 9 P10, as § 11 records their rulings).»
5 A: «after INJ-01m and INJ-01l with their cases, measured; stop past 900.» ⇒ «after INJ-01m and INJ-01l with their cases, measured; stop past 700 (about 1,050 at 3.4 follows it).»
6 AL: «T101b to T101e's items are owed.» ⇒ «T101b, T101c, T101d, T101f and T101e's items are owed.»
7 AL: «with all five parts placed» ⇒ «with all six parts placed»
8 AL: «Also: whether T101's named cut moved the real case to T101e;» ⇒ «Also: whether T101's named cut moved the malformed call here (about 30 raw);»
9 AL: «Checkpoint after INJ-01m and INJ-01l (stop past 900)» ⇒ «Checkpoint after INJ-01m and INJ-01l (stop past 700)»
10 AL: «checkpoint after INJ-01m and INJ-01l (stop past 900)» ⇒ «checkpoint after INJ-01m and INJ-01l (stop past 700)»
11 F: «the run record kinds it reads, and the observable that meets it;» ⇒ «the run record kinds it reads, and the observable that meets it;\n   - **the whole row:** a `table` entry's observable covers every clause of the row's statement that its kind-V row's how-to-verify checks. A clause the gate's runs do not elicit (an injected refusal or fault, a resume or compaction, a spawn request, a stale edit, another definition or profile, a suite outside the run: D-T93a-1's conversation run, D-T93-1's spawn refusal, D-T55-1's forged authorization and D-T85-1's refused profiles among them), unless a placed condition of T101 to T101d produces it, leaves the row unscorable at G0: its entry reads `not-run` naming the clause, never `pass` (spec :930, REQ-ARCH-1301; :939). Only the four reasoning clauses of `leg-corrections.csv:45` (T101's AC7) are scored on the row's other clauses;»
12 F: «2. **`predicateCells`:** lists a row on a run's cell only when its entry's observable holds over that run's records, and only on a cell that already meets `live-legs.csv` line 2's general pass. A row with no entry, or whose observable is absent, is on no cell and reads `not-run` (`claim-report.ts:290–296`).» ⇒ «2. **`predicateCells`:** gives each row with a `table` entry its own cell on every subject run whose records its predicate reads, never only on the runs where it held. The cell passes only when `live-legs.csv` line 2's general pass and the row's whole predicate hold over that run's records. A run that fails the general pass (a checker violation, a byte-scan hit, an untyped terminal, an unexpected not-scorable reading), or whose records contradict the predicate, makes the cell failed, so the row holds (T101's AC6; `claim-report.ts:67`, :290). A row with no entry, or with a clause no run elicits (deliverable 1), is on no cell and reads `not-run` (:290–296).»
13 F: «A condition's, seed's or binding's rows stay as T101a to T101d list them.» ⇒ «A condition's, seed's or binding's rows stay as T101a to T101d list them, except that a COMPOSED row only HOST conditions serve at G0 (the drafter's notes § 8, item 5, as ruling 2's P6 reads it: REQ-KRN-203, REQ-DX-140, REQ-ARCH-902, REQ-KRN-328, REQ-DX-151, REQ-EVAL-304, REQ-KRN-307, REQ-POS-406 and REQ-POS-800) also needs its composed predicate: without a `table` entry met on its subject runs' cells, it goes on one cell with no attempt, so it reads `not-run` and never passes on its HOST cell alone.»
14 F: «Mutant: a predicate that returns true without reading its records.» ⇒ «An entry whose kind-V row checks a clause the fixture runs do not elicit reads `not-run` naming it. Mutants: a predicate that returns true without reading its records; a predicate that passes its row on the clauses observed while another is not.»
15 F: «Mutant: the general pass listing a row with no entry.» ⇒ «Mutants: the general pass listing a row with no entry; a row left off a run that failed its general pass or contradicted its predicate, so that it passes on the other runs.»
16 F: «   - each job's composition ready instant, and per-role resident memory (the kernel process idle, and custody), on T20's timing record;» ⇒ «   - each job's composition ready instant, and custody's resident memory (the sidecar's own process), on T20's timing record;»
17 F: «These are NFT-3's cold start, which a vitest worker's composition start is not, and NFT-4's kernel line over a 200-step run (spec :4872), which no G0 run is;» ⇒ «These are NFT-3's cold start, which a vitest worker's composition start is not, and NFT-4's kernel lines: idle, since the job's kernel shares the vitest worker's process with vitest and the harness while T99b read a fixture's own process on the packed box (`test/nft34.test.ts:1–11`), and over a 200-step run (spec :4872), which no G0 run is;»
18 F: «REQ-ARCH-910's G0 cell lists only lines measured as defined. Its predicate needs NFT-3 and NFT-4 (D-T99-2), so the row reads `not-run` at GATE-LIVE-0, and GATE-G1's readout states it.» ⇒ «Its predicate needs NFT-3 and NFT-4 as defined (D-T99-2), so no LV-01 cell lists REQ-ARCH-910 at G0: the job's lines go in the dated report only, and the row reads `not-run` ("no cell at this gate", `claim-report.ts:290–296`), which GATE-G1's readout states. An `nft-` cell listing it would read `latestMeasured`'s verdict (`claim-report.ts:157–159`), which skips a not-run line and returns T99b's packed-box line (`nft-read.ts:37`), so the row would pass on lines the job never measured.»
19 F: «with NFT-3's cold start and NFT-4's 200-step kernel line written not-run and never judged» ⇒ «with NFT-3's cold start and NFT-4's kernel lines written not-run and never judged»
20 F: «Mutants: a missed line reported met; NFT-4's 200-step line judged over a shorter run; the row passed.» ⇒ «Mutants: a missed line reported met; NFT-4's 200-step line judged over a shorter run; an `nft-` cell listing REQ-ARCH-910, which passes it on T99b's line.»
21 F: «after the table and the checks for the first 16 spine rows, measured; stop past 900.» ⇒ «after the table and the checks for the first 16 spine rows, measured; stop past 700 (about 1,040 at 3.4 follows it).»
22 F: «So: 5 by condition, 1 by binding, 25 by table entry over 17 distinct kind-V rows, and 1 `not-run`.» ⇒ «So: 5 by condition, 1 by binding, 25 by table entry over 18 kind-V rows (17 predicates), and 1 `not-run`. A source is not a pass: a `table` row passes only where its whole predicate is observed (deliverable 1).»
23 F: «the drafter's notes as committed (§ 11).» ⇒ «the drafter's notes as committed at `docs/planning/reviews/<date>_insert-T101-split/notes.md` (§ 11).»
24 FL: «Checkpoint after the table and the first 16 spine rows' checks (stop past 900)» ⇒ «Checkpoint after the table and the first 16 spine rows' checks (stop past 700)»
25 FL: «checkpoint after the first 16 spine rows' checks (stop past 900)» ⇒ «checkpoint after the first 16 spine rows' checks (stop past 700)»
26 FL: «NFT-3's cold start and NFT-4's 200-step kernel line are written not-run in a gate job» ⇒ «NFT-3's cold start and NFT-4's kernel lines are written not-run in a gate job»
27 E: «the per-job case timeout: at most the job's 150 minutes, the hard per-job runner timeout §3.8 line 1003 requires, since `runLegJob` reads the limit only between steps (`legs/jobs.ts:339`).» ⇒ «the per-job hard timeout (§3.8 line 1003): the job file's own timer calls `runLv01Job`'s `stop()` (T101) before 150 minutes from the admission, and the job's `finally` restores STOP-PAID once the job has ended. The vitest case timeout sits above it as a backstop only, with an `afterAll` that also restores STOP-PAID: a case timeout fails the case without settling the job's promise, so its `finally` may never run before the worker is torn down, leaving STOP-PAID lifted and the admission unended in the round's journal (`legs/jobs.ts:228–238`).»
28 E: «  - STOP-PAID is restored in the `finally` when the job throws;» ⇒ «  - STOP-PAID is restored in the `finally` when the job throws, and by the `afterAll` when the case times out; the timer's `stop()` ends a live job;»
29 E: «the after-gate case given the job's transport. Each fails its case.» ⇒ «the after-gate case given the job's transport; the dry mode running past its admission; the `afterAll` restore skipped. Each fails its case.»
30 E: «Record each answer. The real STOP-PAID stays present.» ⇒ «The dry mode returns after the admission: it starts no composition and binds only a transport that refuses every request (`replayExchanges([])`), so nothing it does reaches a provider. Record each answer. The real STOP-PAID stays present.»
31 E: «   2. Produce AC9's complete fixture report (deliverable 2).» ⇒ «   2. Produce AC9's complete fixture report (deliverable 2), and run deliverable 2a's named real case once.»
32 E: «      - AC9's report path and result;» ⇒ «      - AC9's report path and result, and the named real case's;»
33 E: «the RERUN allowance, drawn only on a coordinator ruling;» ⇒ «the RERUN allowance, assigned to GATE-LIVE-0, drawn only on a coordinator ruling (item 7);»
34 E: «at the worst-case tier (T101's tariff)» ⇒ «at the worst-case tier (T101c's tariff)»
35 E: «   - Haiku 5.5's id and list price come from T101's `haiku.ts`, citing the coordinator's retrieval.» ⇒ «   - Haiku 5.5 through the brokered route, as the contract's Goal gives it; its id and list price come from T101c's `haiku.ts`, citing the coordinator's retrieval. Never guess either.»
36 E: «The key reaches the composition's custody sidecar only (ruling 2c). If a design» ⇒ «The key reaches the composition's custody sidecar only (ruling 2c). Every other child gets T98's isolated, allowlisted environment, with FIX.5's minted names and no key. If a design»
37 E: «T101's `LV01_JOBS`, `runLv01Job` and `haiku.ts`;» ⇒ «T101's `LV01_JOBS`, `runLv01Job` and its `stop()`;»
38 E: «T101c's `perJobCells` run after the job's runs,» ⇒ «T101c's `perJobCells` and T101f's `perJobNft` run after the job's runs,»
39 E: «then T101b's `lv01Report` and `lv01Claims` with T101f's predicate table,» ⇒ «then T101f's `predicateCells`, then T101b's `lv01Report` and `lv01Claims`,»
40 E: «Under the launcher, the vitest main process, its pool worker and every child of the composed run hold at most the key, and only until custody's take (ruling 2, point 3, P8).» ⇒ «Under the launcher (ruling 2, point 3, P8), the vitest main process and its pool worker hold no `.env` name but the key: the worker until custody's take, the main process for its whole life, since the take deletes from the worker's own `process.env` only (`host.ts:511`). Every other child of the composed run holds no key.»
41 E: «on real `/usr/bin/sandbox-exec`, under ADR-345's rules» ⇒ «on real `/usr/bin/sandbox-exec`, started without Node's loader and with the fixture key (it refuses to start while `ANTHROPIC_API_KEY` is in its environment), under ADR-345's rules»
42 E: «moves the after-gate case's report writing into T101f's own fixture case, leaving the command for the jobs only.» ⇒ «moves the after-gate case's report writing into T101f's own fixture case, and is taken at T101f's insert, since T101f has closed by this checkpoint; past 1,300 here, return the measured count with a projection, and the coordinator rules before `PAID-GO`.»
43 E: «the drafter's notes as committed (§§ 7, 9 P1, P7, P8, P9).» ⇒ «the drafter's notes as committed at `docs/planning/reviews/<date>_insert-T101-split/notes.md` (§§ 7, 9 P1, P7, P8, P9, as § 11 records their rulings).»
44 E: «every condition, check and host cell of T101 to T101d;» ⇒ «every condition, check, host cell and predicate of T101 to T101f;»
45 EL: «## Chain row (directly after row 105d and before row 106)» ⇒ «## Chain row (directly after row 105f and before row 106)»
46 EL: «`<base>` is T101d's close commit.» ⇒ «`<base>` is T101f's close commit.»
47 EL: «- **For its re-anchor (at T101d's close):**» ⇒ «- **For its re-anchor (at T101f's close):**»
48 EL: «one job per invocation, run as `node --env-file=<the repository's .env> …/vitest run …`.» ⇒ «one job per invocation, started by a launcher under Node's `--env-file` loader (below).»
49 EL: «through `importedSecrets`; the vitest main process keeps every `.env` name (P8).» ⇒ «through `importedSecrets`; under the launcher no other `.env` name reaches vitest (P8).»
50 EL: «P8's environment reading (the vitest main process keeps every `.env` name, though no child of the composed run does);» ⇒ «P8's environment reading (the launcher alone holds every `.env` name; the vitest main process holds the key, beside the allowlist, for its whole life);»
51 EL: «LV-10 prices against T101's Haiku 5.5 price table and capability snapshot (`packages/reference-agent/test/legs/haiku.ts`, ADR-409; D-T35-3)» ⇒ «LV-10 prices against T101c's Haiku 5.5 price table and capability snapshot (`packages/reference-agent/test/legs/haiku.ts`, ADR-412; D-T35-3)»
52 EL: «and the non-spine rows with no per-row predicate read `not-run`; this readout states them.» ⇒ «and the 121 non-spine rows with no per-row predicate, with every row whose predicate needs a clause the gate's runs do not elicit, read `not-run` (the claim report's reason is "no cell at this gate"; T101f's table gives each one's own), re-checked by T121 at GATE-LIVE-1; this readout states them.»
53 N: «## 1. The split plan» ⇒ «> Sections 1 to 10 are draft 1's as round 1's replacements left them. § 11 records every later change and governs where they differ (among them `haiku.ts` in T101c with ADR-412, the bindings in T101d, REQ-ARCH-910's reading in T101f, the real case at K = 1 in T101e, ADR-414 T101f's and ADR-415 T101e's), and every contract governs over these notes.\n\n## 1. The split plan»
54 N: «25 by table entry over 17 distinct kind-V rows, and **1 `not-run`** (REQ-ARCH-910).» ⇒ «25 by table entry over 18 distinct kind-V rows (17 predicates), and **1 `not-run`** (REQ-ARCH-910). A source is not a pass: a `table` row passes only where its whole predicate is observed (T101f, deliverable 1).»
```
All 54 were applied in order to copies in my directory, and each old string occurred exactly once.

**Round 1 and ruling 2**
- **Review A:**
  - Carried: findings 1–5, 6 (E:63), 7 (E:64), 8 (E:73), 10 (E:104), 13 (S:23), 14 (S:89), 15 (S:14) and 16 (A:79).
  - Finding 9: carried in E, not in EL (finding 9).
  - Finding 11: carried in words but not as a hard bound (finding 6).
  - Finding 12: belongs to T101c (B2).
  - Finding 17: carried except the notes path (finding 15).
- **Review B:** X1, X2, X4 and X5 carried. X3 carried except `perJobNft` and `predicateCells` (finding 11). X6 belongs to T101c (B2).
- **Ruling 2:**
  - Carried: point 2, P1, P5 (S § 2, A:100, EL:36), P7 (E:85, :109) and P10 (A:79, :90).
  - P6 item 5: not carried (finding 3).
  - P8: carried in E (wording, finding 10), not in EL (finding 9).
  - P9: carried as a reading, but not in `PAID-READY` (finding 13).
  - Point 5: partly carried (findings 1–4).
  - Point 6: carried, but the stop-past figures are loose (finding 12).
  - The hand merges are carried (notes 11.1; § 2:38, § 8:180, § 9:213).
- **Sizes:** the four prices are credible against about 1,750.
  - T101: 1,530, about 1,580 with finding 6.
  - T101a: 1,598.
  - T101f: 1,489, about the same after findings 1–5.
  - T101e: 1,071, about 1,105 with findings 6 and 7.

**Cross-part findings** (reviewer B2's parts; no replacements)
- The T101b, T101c and T101d close notes on D-T101-1 leave out T101f's items (ledger-lines :29).
- T101c:5 still names T101's price table (ADR-409), and T99b and T100b for REQ-ARCH-910.
- Notes § 8 item 5 says T101b's claim input applies the item 5 reading, but no T101b clause does (finding 3's nine rows).

**Operator points:** none.
- Finding 1 may lower LV-01's G0 spine count; ruling 2 point 9 covers this.
- For the coordinator: scripted conditions in T101a could elicit some of finding 1's clauses at no model run. Any child the vitest main process starts itself inherits the key.

**Validator:** one tree-mode run, 2026-12-21T19:33:47Z to 19:34:42Z, on a fresh archive of aecbf544.
- Placed: six rows (105a, b, c, d, f, e, before 106), six contracts, six Plan extensions lines, six PHASE LOG lines, CURRENT STATE (`nextTicket` T101e), T101's note, and T101e's notes on T102–T107, GATE-G1 and T121. Each was checked once; no close lines were placed.
- Result: exit 0, no violations, 147 warnings: the 146 accepted lines (all seen) plus the expected `nextTicket` line. There were no others.
- Filled PHASE LOG bytes, counting the leading "- ": T101a 1,335; T101b 1,293; T101c 1,389; T101d 1,407; T101f 1,312; T101e 1,597.

**Writes:** only in `<scratchpad>/T101-split-review-2A/`, now deleted (`test ! -e` true).