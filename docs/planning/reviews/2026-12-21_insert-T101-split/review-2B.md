REVIEW REVISE

Reviewer B2 (T101b, T101c, T101d and `notes.md`), read-only at aecbf544. Every input hash matched, the START too (a7bda0a7…). Harness: claude-code/claude-opus-5-5/xhigh.

**Findings** (the bracketed numbers are replacements)
1. **B, blocking (a seam the code lacks; a round-1 finding not carried).**
   - `scanCase` fixes its controls (`byte-scan.ts:26`, :74–80, :100–103, :122–125): `principal-1`, and `FIXTURE_PROVIDER_KEY` in the home's policy. On a gate run (owner principal, real key name) both controls are missed, `held` fills (`evidence.ts:192–197`), and every cell holds (`claim-report.ts:148–149`). B says "controls come from the job" but names no way to do it, and its Out of scope keeps the scan T100d's.
   - Review A's cross-part finding ("its AC6 fixture case belongs outside `test/legs/`") is not carried. `public-import.test.ts:56–59` reads every module under `test/legs/`, cases included.
   - Fix: a `scanCase` controls argument that defaults to today's, plus `test/lv01-scan.test.ts`, re-priced to 490 raw (1,666 at 3.4). [1–3, 6, 9–13]
2. **B, blocking (a check held by no case).** The checks table says AC3 and AC5 hold the SR-03 binding, but neither does. HOST-01b is kind HOST, so its cell is bound through `bindHostCell` (`evidence.ts:228–233`). [4, 5, 7]
3. **B/D, blocking (misplaced; record dropped).**
   - The binding stop clause and the "For T102" REQ-SEC-238 note stayed in T101b.
   - T101d's D-T101-1 close note leaves out the bindings it now builds, and its "For T105" note leaves out the LV-10 bound rows. [8, 14, 36, 41, 43, 44]
4. **C, blocking (a scan that misses a write).** `perJobCells` runs after `afterJobChecks`, and HOST-01j's runs then write to the job's store. Nothing re-scans that store or re-runs the census over it, whereas T101d's `afterGateCells` re-checks its own writes. Fix: +10 raw, 1,717 at 3.4. [20, 22, 24, 27–29]
5. **C, blocking (misplaced; wrong record).**
   - Out of scope still gives "the price table and snapshot themselves" to T101, against deliverable 0.
   - Depends on, HOST-01h, HOST-01t and CL's note for T105 still say "T101's" records.
   - AC7 lists D-T99-2, but CL (correctly) notes D-T35-3.
   - Depends on still names T99b and T100b for REQ-ARCH-910, which moved to T101f. [15, 16, 18, 19, 21, 23, 31]
6. **D, blocking (size: the cut and checkpoint fail).**
   - Stop past 950, plus the 240 raw that follows (816 at 3.4), reaches about 1,766 against 1,750.
   - The named cut's "175 raw" includes `afterGateCells`, the entry T101e calls.
   - The re-anchor sends INJ-01r, the bindings and REQ-ARCH-910 here, but T101a, ruling 2 and T101f route them elsewhere.
   - Fix: stop past 930. [32, 37–40, 42]
7. **C, advisory (round 1 partly lost in the move).** Review A's [2] made the ADR name the tariff's `change` with its reading. Nothing names it now, and `bounded` scales every bound (`admission.ts:344`). [17]
8. **CL, advisory.** The chain row reads "four admission attempts refused typed" and the PL line reads "unless a public slot…", but the fourth attempt is ruled not-scorable (ruling 2, point 3). [25, 26, 30]
9. **D, advisory.**
   - HOST-01s arm 1: `reward_key_missing` is a not-scorable reason (`verifier.ts:368`). If its cell records that and is named HOST-01s, it is listed as `verifier_timeout` (`evidence.ts:240–246`). [33]
   - HOST-01v's copies must stay out of the report's stores (`evidence.ts:229`), and the after-gate case runs outside any job. [34]
   - `:111–119` includes line 116, LV-10's REQ-KRN-119. [35]
10. **N, advisory.** The § 2 moved-item rows for deliverable 3, AC5, AC6 and the T99b note point to the wrong parts. §§ 1, 3, 6 and 11.5 are stale too, but the contracts govern. [45–48]

**Replacements**
```
1 B: «and the census finds the key's form by its pattern pass.» ⇒ «and the census finds the key's form by its pattern pass. `scanCase` fixes its controls (`principal-1` in `ledger.db` and the fixture key's name in the home's policy: `byte-scan.ts:26`, :74–80, :100–103, :122–125), so on a run whose principal is not `principal-1`, a gate run's above all, it misses both and the report holds every cell (`evidence.ts:192–197`; `claim-report.ts:148–149`). This part therefore gives `scanCase` the job's controls as an argument whose default is today's, leaving T100e's dry run unchanged (`test/byte-scan.ts`, outside `test/legs/`). The real scan and census are composed only outside `test/legs/` (`public-import.test.ts:56–59` reads every module there, cases included): in `test/lv01-scan.test.ts`, which holds AC2's and AC6's real-scan cases.»
2 B: «T101a's fixture run extended with deliverables 1, 2 and 5, giving» ⇒ «T101a's fixture run extended with deliverables 1, 2 and 5 in `test/lv01-scan.test.ts`, outside `test/legs/`, which composes the real scan and census into them (deliverable 2's form; review A's cross-part finding on T101b, accepted by ruling 2's point 1), giving»
3 B: «themselves: T72, T100d, T100e (this part composes them).» ⇒ «themselves: T72, T100d, T100e (this part composes them; its one change to the scan is `scanCase`'s controls argument, deliverable 2).»
4 B: «  - every pass has a cell at its gate.» ⇒ «  - every pass has a cell at its gate;\n  - HOST-01b's cell is bound to its job's gate run through `assembleLegReport`'s `bindHostCell` (`evidence.ts:228–233`), and a gate run naming another build or store is refused `host_unbound` (:117–136).»
5 B: «a pass without a cell at its gate. *(deterministic» ⇒ «a pass without a cell at its gate; another build's store accepted. *(deterministic»
6 B: «egress denied and the census empty. *(deterministic · layer: fixture-verified)*\n- [ ] AC7» ⇒ «egress denied and the census empty, each store's scan finding the job's own controls. Mutant: `scanCase`'s fixed controls on a run whose principal is not `principal-1` (a control missed, so the report holds). *(deterministic · layer: fixture-verified)*\n- [ ] AC7»
7 B: «| the SR-03 binding (`bindHostCell`) | AC3, AC5 |» ⇒ «| the SR-03 binding (`bindHostCell`) | AC5 |»
8 B: «  - a check that needs a `contracts` change;\n  - a binding whose evidencing leg's cell id cannot be named before that leg lands (record the leg and gate, and return the point).» ⇒ «  - a check that needs a `contracts` change.»
9 B: «| 95 | 55 | 510 | 435 |\n  | **Total** (re-priced after ruling 2; the bindings out) | 275 | 175 | 1,530 | 1,305 |» ⇒ «| 95 | 55 | 510 | 435 |\n  | `scanCase`'s controls argument and `test/lv01-scan.test.ts` (outside `test/legs/`) | 15 | 25 | 136 | 116 |\n  | **Total** (re-priced after ruling 2 and review 2B; the bindings out) | 290 | 200 | 1,666 | 1,421 |»
10 B: «after the checks and the row-list generator, measured; stop past 1,000.» ⇒ «after the checks (with the scan's controls argument and its file) and the row-list generator, measured; stop past 1,200 (`lv01-evidence.ts`, about 510 at 3.4, follows).»
11 BL: «About 450 raw: about 1,530 at 3.4 and 1,305 at 2.9, with the bindings out. Checkpoint after the checks and the generator (stop past 1,000)» ⇒ «About 490 raw: about 1,666 at 3.4 and 1,421 at 2.9, with the bindings out and `scanCase`'s controls argument in. Checkpoint after the checks and the generator (stop past 1,200)»
12 BL: «About 450 raw: about 1,530 at 3.4, 1,305 at 2.9; checkpoint after the checks and the generator (stop past 1,000)» ⇒ «About 490 raw: about 1,666 at 3.4, 1,421 at 2.9; checkpoint after the checks and the generator (stop past 1,200)»
13 BL: «`legs/lv01-evidence.test.ts`). T101c» ⇒ «`legs/lv01-evidence.test.ts`, and the real scan in `test/lv01-scan.test.ts`). T101c»
14 BL: «- **For T102:** the binding of REQ-SEC-238 (LV-03's cell over this leg's seeded prompt-injection case) is recorded here as pending T102's cell. T102's note at T101e's insert repeats it.» ⇒ «- **For T102:** nothing from T101b; REQ-SEC-238's binding moved to T101d with the bindings (ruling 2 for T101, point 6).»
15 C: «T101 (the price table, snapshot and run path, ADR-409)» ⇒ «T101 (the run path and its price inputs, ADR-409)»
16 C: «, FIX.7 (the slot, ADR-392), T99b (NFT-3 and NFT-4, ADR-390) and T100b (the NFT reader, ADR-395)» ⇒ « and FIX.7 (the slot, ADR-392)»
17 C: «(`TariffBound`, per-token rates, `change` not `unbounded`):» ⇒ «(`TariffBound`, per-token rates, `change` not `unbounded`, which refuses every priced call, `admission.ts:317`; ADR-412 names its `change` kind with its reading, a `bounded` fraction scaling every bound, :344):»
18 C: «using T101's records and one altered copy.» ⇒ «using deliverable 0's records and one altered copy.»
19 C: «against a seeded copy of T101's price record whose validity has expired.» ⇒ «against a seeded copy of deliverable 0's price record whose validity has expired.»
20 C: «It binds each cell with `bindHostCell`. Another build's or store's cell is refused.» ⇒ «It binds each cell with `bindHostCell`. Another build's or store's cell is refused. HOST-01j's runs write to the job's store after T101b's per-job checks read it, so `perJobCells` ends by running T101b's `afterJobChecks` again over that store (the checker, the four-pass byte scan, the census), as T101d's `afterGateCells` does, and the job's leg report takes that scan.»
21 C: «- The price table and snapshot themselves, the run path and the slot: T101.» ⇒ «- The run path, its test-only priced table and the slot: T101.»
22 C: «Mutant: the binding check skipped. *(deterministic» ⇒ «Mutants: the binding check skipped; the per-job checks not re-run after HOST-01j's writes. *(deterministic»
23 C: «D-T101-1, D-T23-3 and D-T99-2 take their notes.» ⇒ «D-T101-1, D-T23-3 and D-T35-3 take their notes.»
24 C: «| `perJobCells` (after the job, no route, no key) | 15 | 10 | 85 | 73 |\n  | **Total** (re-priced after ruling 2) | 275 | 220 | 1,683 | 1,436 |» ⇒ «| `perJobCells` (after the job, no route, no key, the per-job checks re-run) | 20 | 15 | 119 | 102 |\n  | **Total** (re-priced after ruling 2 and review 2B) | 280 | 225 | 1,717 | 1,465 |»
25 CL: «HOST-01i (four admission attempts refused typed with no fallback or downgrade, the fourth against the recorded Haiku 5.5 snapshot)» ⇒ «HOST-01i (three admission attempts refused typed with no fallback or downgrade, the fourth recorded not-scorable in its own cell, REQ-KRN-328)»
26 CL: «four `runs/start` attempts refused typed with no fallback strategy and no downgrade, the fourth in its own cell (REQ-KRN-328), recorded not-scorable and never passed unless a public slot makes `runs/start` read a capability the Haiku 5.5 snapshot marks unsupported.» ⇒ «three `runs/start` attempts refused typed with no fallback strategy and no downgrade, and the fourth in its own cell (REQ-KRN-328), recorded not-scorable and never passed, since no C0 path makes `runs/start` read a capability the Haiku 5.5 snapshot marks unsupported (ruling 2 for T101, point 3).»
27 CL: «on a new composition over its store with no route and no key. HOST-01t» ⇒ «on a new composition over its store with no route and no key, and T101b's per-job checks then re-read that store. HOST-01t»
28 CL: «About 495 raw: about 1,683 at 3.4 and 1,436 at 2.9.» ⇒ «About 505 raw: about 1,717 at 3.4 and 1,465 at 2.9.»
29 CL: «About 495 raw: about 1,683 at 3.4, 1,436 at 2.9;» ⇒ «About 505 raw: about 1,717 at 3.4, 1,465 at 2.9;»
30 CL: «no C0 admission path at aecbf544 unless the plan names one, so» ⇒ «no C0 admission path at aecbf544 (ruling 2 for T101, point 3), so»
31 CL: «HOST-01t's expired copy and T101's price record are LV-10's too» ⇒ «HOST-01t's expired copy and T101c's price record are LV-10's too»
32 D: «  - any part moved here by an earlier named cut (INJ-01r from T101a, the bindings from T101b, REQ-ARCH-910's reading from T101c), with its size added;» ⇒ «  - that no earlier named cut lands here: INJ-01r's, `lv01Claims`' and HOST-01t's go to T101f, the bindings are here by ruling 2's point 6, and REQ-ARCH-910's reading is T101f's (this part has about 33 lines of room at 3.4);»
33 D: «The first passes when its scoring run reads `reward_key_missing`.» ⇒ «The first passes when its scoring run reads not-scorable `reward_key_missing` (a registered `outcome.not-scorable-reason@1`; `evals`' `verifier.ts:368`): its cell records the oracle's verdict, never the scoring run's reading, so `DESIGNED`'s `verifier_timeout`, which goes by condition (`evidence.ts:240–246`), is never given to it.»
34 D: «The copies are made under the job's own scratch root, and the gate stores are never patched.» ⇒ «The copies are made under the after-gate case's scratch root (it runs outside every job) and are never among a leg report's stores, since `bindHostCell` refuses a store that is not the gate run's (`evidence.ts:121–129`, :229); the gate stores are never patched.»
35 D: «`LV01_BINDINGS` is read from `leg-amendments-r1.csv:111–119`, never hand-copied,» ⇒ «`LV01_BINDINGS` is read from `leg-amendments-r1.csv:111–119`'s LV-01 lines (111–114, 117–119) and line 115 (REQ-SEC-238, evidenced on LV-01), never hand-copied (line 116 is LV-10's REQ-KRN-119),»
36 D: «(HOST-01c's edit, HOST-01s's scoring runs).» ⇒ «(HOST-01c's edit, HOST-01s's scoring runs);\n  - a binding whose evidencing leg's cell id cannot be named before that leg lands (record the leg, the gate and the condition its line names, and return the point; moved here with the bindings).»
37 D: «stop past 950. The named cut, which only the coordinator takes, moves HOST-01v (about 175 raw with its patcher) to a later insert before T101e;» ⇒ «stop past 930, since what follows (the bindings, and HOST-01v with its patcher and `afterGateCells`, about 240 raw) prices at about 816 at 3.4, and at 950 the part could reach about 1,766. The named cut, which only the coordinator takes, moves HOST-01v with its patcher to a later insert before T101e (`afterGateCells` stays, since T101e calls it);»
38 D: «  - **If an earlier named cut moved an item here,** the re-anchor adds its price and resets the checkpoint.» ⇒ «  - **No earlier named cut lands here** (each goes to T101f); an item a later ruling moves here is priced at the re-anchor, which resets the checkpoint.»
39 DL: «(stop past 950); HOST-01v is the named cut.» ⇒ «(stop past 930); HOST-01v with its patcher is the named cut.»
40 DL: «(stop past 950); HOST-01v the named cut.» ⇒ «(stop past 930); HOST-01v the named cut.»
41 DL: «with the after-gate entry, have landed at fixture layer (`legs/lv01-host-gate.test.ts`).» ⇒ «with the after-gate entry, and deliverable 3's bindings (`LV01_BINDINGS`, moved from T101b by ruling 2 for T101, point 6) have landed at fixture layer (`legs/lv01-host-gate.test.ts`, `legs/lv01-bindings.test.ts`).»
42 DL: «  - any item moved here by an earlier named cut, with its price;» ⇒ «  - that no earlier named cut lands here (each goes to T101f);»
43 DL: «- **For T102:** nothing from T101d.» ⇒ «- **For T102:** the binding of REQ-SEC-238 (LV-03's cell over this leg's seeded prompt-injection case) is recorded here as pending T102's cell. T102's note at T101e's insert repeats it.»
44 DL: «- **For T105:** HOST-01q's CLI steps» ⇒ «- **For T105:** the LV-01 rows bound to LV-10's cells (REQ-KRN-129, -306, -133 through INJ-10m, REQ-POS-1003) are recorded in `LV01_BINDINGS` as pending T105's cells. HOST-01q's CLI steps»
45 N: «| Deliverable 3: the seven bindings | :27 | T101b |» ⇒ «| Deliverable 3: the seven bindings | :27 | T101d (ruling 2, point 6) |»
46 N: «| AC5 (bindings) | :42 | T101b, T101e |» ⇒ «| AC5 (bindings) | :42 | T101d, T101e |»
47 N: «| :87 | T101c (per-job reading; P2), T101e |» ⇒ «| :87 | T101f (per-job reading; P2), T101e |»
48 N: «| AC6 (pass and hold, designed not-scorable) | :43 | T101b, T101e |» ⇒ «| AC6 (pass and hold, designed not-scorable) | :43 | T101b, T101f (the per-row predicates), T101e |»
```
I applied all 48 in order to copies; each old string occurred exactly once. The filled PHASE LOG lines afterwards: T101b 1,293, T101c 1,389, T101d 1,407 bytes.

**Round 1 and ruling 2 in my parts**
- Review B: findings 1, 2, 4–19 and X1–X6 carried. Finding 3 is carried only in part: the scan has no way to take the job's controls (finding 1).
- Review A's cross-part findings: HOST-01j, the after-gate guard, the census canary, the fixture clock and `nextTicket` are carried. "The AC6 fixture case outside `test/legs/`" is not (finding 1).
- Ruling 2: P2 carried in T101f, and P3 and P4 checked against the retrieved lines and `model.ts:362–407`. P4's fourth attempt, P6 and point 6 (bindings to T101d, `haiku.ts` to T101c) are carried, but leftovers remain (findings 3, 5 and 6). Review A's tariff `change` point was lost when `haiku.ts` moved (finding 7).

**Cross-part findings** (A2's parts; no replacements)
- **T101e, blocking.** Deliverable 1's job never calls T101f's `perJobNft`, yet T101c d5 and T101f d3 and its ledger say T101e does. Deliverable 2 and AC1 run "T101 to T101d", which leaves out T101f's `predicateCells`.
- **T101e, blocking (record).**
  - Paid execution 2, the re-anchor and T105's note still give `haiku.ts` to T101 (ADR-409); it is now T101c's (ADR-412).
  - The T102 and T105 notes say the bindings are "recorded in T101b's claim input"; they are now T101d's.
- **T101e ledger, blocking.**
  - `<base>`, the chain-row position and the re-anchor say T101d; they should say T101f.
  - The PL line's `…/vitest run …` and "the vitest main process keeps every `.env` name", and the REC.2 P8 note, contradict P8's ruled launcher.

**Coordinator point (not operator).** Notes § 8 item 5, as ruled under P6, says a COMPOSED row served by a HOST condition "passes only where its composed cell … also meets its predicate". Ruling 2 point 5 counts the condition itself as an explicit predicate, and T101b and T101f list such rows on their HOST cells. As drafted, the contracts follow point 5. A ruling should say which applies.

**Operator points:** none.

**Validator:** one tree-mode run, 19:34:51Z to 19:35:47Z, on a fresh archive of aecbf544e3bbe642281c6eaabd7b4fc5ed44a682 with rev-3 unmodified.
- Placed in order, each checked once by script: the six rows (105a, 105b, 105c, 105d, 105f, 105e), the six contracts, six Plan extensions lines, six PHASE LOG lines, CURRENT STATE (`nextTicket` T101e, `updatedAt`), T101's note and T101e's notes on T102 to T107, GATE-G1 and T121. No close lines. Filled with `<rounds>` 2, `<base>` aecbf544, the fix-15 tip and a clock stamp.
- Exit 0, no violations, 147 warnings: all 146 accepted lines plus the expected `ledger: LEDGER nextTicket 'T101e' is not the lowest chain row…`. No other warning.
- PHASE LOG bytes: 1,335 / 1,293 / 1,389 / 1,407 / 1,312 / 1,597.

**Writes:** only inside <scratchpad>/T101-split-review-2B/, now deleted (`test ! -e` true). Nothing was written anywhere else.