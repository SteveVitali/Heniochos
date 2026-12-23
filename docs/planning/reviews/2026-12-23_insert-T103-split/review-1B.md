REVIEW REVISE

Reviewer B (T103c to T103g plus `notes.md`), read-only at `40141b5e`. All 28 input hashes matched the START. Harness: claude-code/claude-opus-5-5/xhigh.

**Findings**

1. **Blocking (D).** FIX.18's refusal reaches T103d's requests before their expected answers.
   - Every `runs/resume`, unpark and cancel goes through `taking`, `buildOf` and `inputsOf` before `resumeRun` (`sdk` `composed-engine.ts:643`, :651–675, :695–733). The resumer's `held`, `parked` and `closed` come only after that (`effects` `resume.ts:512–577`).
   - FIX.18's deliverable 3 refuses any launch without an operation while no eval runs. So a request from a child that has no eval registered gets FIX.18's code instead of INJ-02l's `held` or INJ-02i's `parked` and `closed`.
   - A boot sweep never sees an eval registered: the sweep starts when the engine is built (`composed-engine.ts:734–756`), and the eval registers only inside its own walk (`eval-path.ts:589`). So INJ-02i's "each boot sweep resuming the run" cannot happen as written.
   - The unpark's same-result repeat holds only within one engine's life (`reference-agent` `call-map.ts:88`).
   - The lease expiry is read on the store's own clock (`ledger.ts:1613–1617`, :1784–1786).
   - Replacements 1–4.
2. **Blocking (D, DL, N; this is P-M).** There is no parameter route for designed readings.
   - `assembleLegReport` reads designed not-scorable cells from `DESIGNED` alone (`legs/evidence.ts:22`, :212, :243–250). An undesigned not-scorable cell holds its rows (`claim-report.ts:161–163`).
   - T102f's `readings` are envelope fields, not designed cells.
   - ADR-397 (:42) names a `DESIGNED` change and its case as the route, and FIX.14 took that route for ts-06 (ADR-407).
   - Replacements 5–7, 12, 13 and 40.
3. **Blocking (E, EL).** INJ-02s's unattended branch, as drafted, cannot produce `failed`/`unresolved_effects`.
   - `unknownPolicy` fails only an `external` unknown (`authority` `operations.ts:132–135`; `effects` `gate.ts:1724`, :1754). REQ-SEC-635 itself says "external".
   - The built-in `shell` is `irreversible`/`none`/`workspace` (`tools` `coding.ts:354`), so its unknown surfaces and the run continues.
   - A drain at a held model request leaves no effect in doubt.
   - Replacements 24–27, 31 and 33.
4. **Blocking (E, EL).** HOST-02r's refusal comes from the store's writer fence, not a compute fence.
   - `fence_unavailable` is `createLedger`'s refusal when `workers` is above 1 over a store without `atomicFencedAppend` (`ledger.ts:549–573`). It has nothing to do with T61's compute fence.
   - The job's SQLite store declares that fence (`sqlite.ts:648`), so an engine start over the job's own store is never refused.
   - Replacements 28, 32 and 34.
5. **Blocking (E, EL, F, N).** REQ-POS-903's composed branch is the wrong observable.
   - The row says the fencing key derives from (run, step, attempt), not from transport ids. That key is `ledger`'s `fencingKey` (`ledger.ts:379–395`).
   - The fence-registry rows are process groups. A predicate over them would pass a miss.
   - Replacements 28, 35, 36 and 41.
6. **Advisory (E, G).** The HOST cells' binding form, and HOST-02f's patched copies.
   - `bindHostCell` refuses a gate run that does not read leg `LV-01`, or one on another build (`evidence.ts:117–137`). Ruling 1 for T102, Q2, set the form for LV-03 (106d deliverable 1; 106f).
   - A patched copy listed as a report store fails T72's checker, and a report that holds holds every cell (`evidence.ts:186–197`; `claim-report.ts:148–150`).
   - Replacements 30 and 38.
7. **Advisory (E).** CELL-02c's skipped run reads `waiting` at an approval wait, and `parked` only after `ledger.run.parked` (`sweep.ts:120–145`). With two root runs and no child, neither the roots-before-children order nor the `gcBatch` bound is observable. Replacement 29.
8. **Advisory (F).** Findings 1 and 3 leave REQ-POS-405's boot-sweep clause, REQ-PLAT-315's sweep advance and REQ-SEC-635's unattended clause to the coordinator's rulings. Replacement 37.
9. **Advisory (C).** INJ-02t needs `b3` r5 to reach its verify step after the surfaced B3 unknown. Replacement 17.
10. **Advisory (C, D).** Several mutants target landed product properties rather than the part's own code: C's AC1, AC3 and AC4, and D's AC1 (the counter read from memory; the repeat applied twice). Replacements 10 and 18.
11. **Advisory (C, CL, D, DL).** D-T78-1 moved INJ-02p and INJ-02i to D-T78a-1 (its row text), so noting D-T78-1 is misplaced. Replacements 11, 14–16 and 19–22.
12. **Advisory (CL).** A B3 cut leaves the effect `in_doubt`, not settled-unknown (`recovery.ts:28–45`). Replacement 23.
13. **Advisory (D, size).** If all three earlier cuts land on T103d it prices at about 2,091. Its own cut still leaves about 1,870, so it is not buildable without a further move. Replacement 9.
14. **Advisory (D).** The job's gate never sees an extra process's model call, so that mutant cannot read the gate's count. Replacement 8.
15. **Advisory (D).** Q7 does not say whether the CLI's process is an engine child that may take the key. Replacement 42.
16. **Advisory (G).** CELL-02c's pre-flight needs its three runs, not K = 1. Replacement 39.

**Checked and clean**
- **The rows.** 94 rows by script: 90 COMPOSED and 4 HOST, 11 spine, with REQ-KRN-136. The four GATE-LIVE-1-only rows are REQ-RUN-307, -334, -336 and REQ-PLAT-526.
- **The DEFERRALS counts.** 34 OPEN rows name T103 or LV-02; 27 are the kind-V rows P-K names.
- **The claim report.** `EXIT_ROWS` (`claim-report.ts:44`, :257) and `NOT_AT_G0` (`lv01-conditions.ts:623`) are as cited.
- **The cited lines.** Every `lv03-evidence`, `lv03-predicates`, `job-support`, `lv01-rows`, `regenerate-claims` and `lv03-real` line my parts cite is correct.
- **The codes.** `["/usr/bin/env","sleep","60"]` classes `irreversible`. `RESUME_REFUSALS` is as cited, and `resume_code_mismatch` is refused before the takeover, appending nothing (`resume.ts:544–577`).
- **The B3 repeat.** It is unattended with no channel, so it is asked and then denied, never parked (`decide.ts:354–383`).
- **The records.**
  - HUMAN-H2 and HUMAN-H3 are SIGNED. ADR-432 to ADR-440 are free. No host path appears in my parts.
  - PHASE LOG lines, filled, in bytes: C 1,361, D 1,479, E 1,485, F 1,387, G 1,369. After my replacements C is 1,352 and the others are unchanged. None uses a landing word as its event word.

**Validator** (tree mode, run once on a fresh `40141b5e` archive with every block placed exactly once): 0 violations and 148 warnings. Those are the 147 accepted lines, all seen, plus the expected `ledger` line that `nextTicket` 'T103h' is not the lowest unlanded row. Nothing else.

**Replacements** (all 42 apply once and in order; I tested them on copies):
```
1 D: «  - whether a public lease or clock input lets a case pass the 30 s lease without a wall-clock wait (the drafter's notes P-I);» ⇒ «  - whether a public lease or clock input lets a case pass the 30 s lease without a wall-clock wait (the drafter's notes P-I); the expiry is read on the store's own clock (`ledger`'s `src/ledger.ts:1613–1617`, :1784–1786), so the input must reach the taking child's store;\n  - where FIX.18's refusal sits, and whether any start-up sweep can still resume an eval subject (P1's reading 4; the drafter's notes P-N): every `runs/resume`, unpark and cancel passes `taking`, `buildOf` and `inputsOf` before the resumer's `held`, `parked`, `closed` or takeover (`sdk`'s `composed-engine.ts:643`, :651–675, :695–733; `effects`' `resume.ts:512–577`), so each request of this part comes from a child with the job's eval registered, or FIX.18's code answers it first; a model-free extra process (INJ-02l) registers none, so the coordinator rules its `held` form here;»
2 D: «each started over the job's HOME, each start-up sweep resuming the run, each child held» ⇒ «each started over the job's HOME, each resuming the run by its start-up sweep or, where FIX.18's refusal answers the sweep, by the job's eval registered after it (REQ-POS-405's boot-sweep clause as the coordinator rules at this insert), each child held»
3 D: «moves it on once (the repeat returns the same result); the run continues;» ⇒ «moves it on once (the repeat returns the same result), both through one engine child holding the job's eval (the operation is receipted for one engine's life, `reference-agent`'s `src/call-map.ts:88`); the run continues;»
4 D: «an extra process needing a model call; a new refusal code.» ⇒ «an extra process needing a model call; a request of this part answered by FIX.18's code where its line names `held`, `parked`, `closed` or a takeover (returned with the reading); a new refusal code.»
5 D: «6. **The designed readings' form:** each Q5 reading reaches T100d's evidence assembly by parameter (as T102f's `readings` did), never by editing T100d's `DESIGNED` table (`legs/evidence.ts:22`); a reading whose reason has no registered `outcome.not-scorable-reason@1` value stops for the operator (ADR-397's rule).» ⇒ «6. **The designed readings' form:** `assembleLegReport` reads a designed not-scorable cell from `DESIGNED` alone (`legs/evidence.ts:22`, :212, :243–250); no parameter carries one, and an undesigned not-scorable cell is unexpected and holds its rows (`claim-report.ts:161–163`). So each Q5 reading whose trial is unscored is one `DESIGNED` entry, keyed by its condition with its registered `outcome.not-scorable-reason@1` value, with T100d's case extended (`evidence.test.ts:240–262`), in ADR-397's own form ("a fourth designed not-scorable reading would be a change to `DESIGNED` and its case"), as FIX.14 added ts-06's (ADR-407), on the coordinator's Q5 ruling at this insert; a reason with no registered value stops for the operator (ADR-397's rule).»
6 D: «a designed reading added to `DESIGNED` (the harness's table, whose pin then fails)» ⇒ «a Q5 entry dropped from `DESIGNED` (its cell reads unexpected and its rows hold, and the case fails)»
7 D: «  | a designed reading is the coordinator's, by parameter | AC5 | `DESIGNED` edited |» ⇒ «  | a designed reading is the coordinator's, in `DESIGNED`'s form | AC5 | its entry dropped |»
8 D: «a model call by an extra process (the request count moves)» ⇒ «a model call by an extra process (its own transport records a request, which the job's gate never sees)»
9 D: «Past about 1,750 with them, the coordinator takes this part's own cut (INJ-02o, to T103e) or rules a further move before this part starts.» ⇒ «With all three it reads about 2,091, and its own cut (INJ-02o, to T103e) still leaves about 1,870: past about 1,750 the coordinator takes that cut and rules a further move before this part starts (T103b's failed append group to T103c instead, for about 1,717 here and 1,513 there).»
10 D: «- **The checks** (ruling 1 for T103, point 4):» ⇒ «- **The checks** (ruling 1 for T103, point 4; each mutant edits this part's own code, its step, placement or reading, never a landed package, and fails its own case on its own assertion):»
11 D: «D-T78-1, D-T78a-1, D-T95a.1-1, D-T63-1, D-T37-3, D-T24-2 and D-T25-1 noted.» ⇒ «D-T78a-1, D-T95a.1-1, D-T63-1, D-T37-3, D-T24-2 and D-T25-1 noted.»
12 DL: «reaching T100d's assembly by parameter.» ⇒ «each a `DESIGNED` entry in ADR-397's form where its trial is unscored.»
13 DL: «the designed readings' parameter.» ⇒ «the designed readings' `DESIGNED` entries; where FIX.18's refusal sat for this part's requests.»
14 DL: «D-T78-1 and D-T78a-1 (INJ-02i)» ⇒ «D-T78a-1 (INJ-02i, which D-T78-1 moved there)»
15 DL: «eight LV-02 rows take notes at the close» ⇒ «seven LV-02 rows take notes at the close»
16 DL: «eight LV-02 rows noted at close» ⇒ «seven LV-02 rows noted at close»
17 C: «  - T103a's `b3` and `b4` jobs, the B3 and B4 aims and the step; T103b's run checks;» ⇒ «  - T103a's `b3` and `b4` jobs, the B3 and B4 aims and the step; T103b's run checks, and whether its fixture `b3` runs reach their verify step after the surfaced B3 unknown (INJ-02t rides it; a `workspace` unknown surfaces in an unattended run, `authority`'s `src/operations.ts:132–135`), else the coordinator rules INJ-02t's placement here;»
18 C: «- **The checks** (ruling 1 for T103, point 4):» ⇒ «- **The checks** (ruling 1 for T103, point 4; each mutant edits this part's own code, its step, placement or reading, never a landed package, and fails its own case on its own assertion):»
19 C: «D-T78-1, D-T78a-1, D-T41-2, D-FIX.7-1 and D-T94n-2 noted.» ⇒ «D-T78a-1, D-T41-2, D-FIX.7-1 and D-T94n-2 noted.»
20 CL: «D-T48-2 (INJ-02m), D-T78-1 and D-T78a-1 (INJ-02p), each:» ⇒ «D-T48-2 (INJ-02m), D-T78a-1 (INJ-02p, which D-T78-1 moved there), each:»
21 CL: «eleven LV-02 rows take notes» ⇒ «ten rows take notes»
22 CL: «eleven LV-02 rows noted» ⇒ «ten rows noted»
23 CL: «names `reexecute` for a settled-unknown `observe` effect (`packages/effects/src/recovery.ts`' `RECOVERY_TABLE`)» ⇒ «names `reexecute` for an in-doubt or settled-unknown `observe` effect whose plan re-executes it (`packages/effects/src/recovery.ts`' `RECOVERY_TABLE` and `recoveryAction`)»
24 E: «one of the two suspended runs is started unattended and holds an unknown irreversible effect when it is drained (a scripted `shell` at B3 in T103a's form); the sweep's resume continues it and it ends `failed` with `unresolved_effects` by default.» ⇒ «one of the two suspended runs is started unattended and left by a kill at B3 (T103a's B3 form, its engine child killed by its handle; a drain at a held model request leaves no effect in doubt), so its resume meets an unknown effect. By REQ-SEC-635 ("default unattended external unknown continuation to fail") it ends `failed`/`unresolved_effects` only if that effect's boundary is `external`: `authority`'s `unknownPolicy` fails `external` alone (`src/operations.ts:132–135`; `effects`' `gate.ts:1724`, :1754), and the built-in `shell` is `irreversible`, `none`, `workspace` (`tools`' `src/coding.ts:354`), so its unknown surfaces and the run continues. The re-anchor names the public call with an `external` boundary a scripted step can propose (none among the built-ins at `40141b5e`); with none, the branch is a not-scorable scope record in T101a's form, REQ-SEC-635's unattended clause reads `not-run` (T103f), and the coordinator rules at this insert.»
25 E: «- [ ] AC2 — INJ-02s's unattended branch: the continued run ends `failed`/`unresolved_effects`. Mutant: the run given a channel (it parks rather than failing).» ⇒ «- [ ] AC2 — INJ-02s's unattended branch as deliverable 2's re-anchor reads it: with an `external` call, the continued run ends `failed`/`unresolved_effects`; with none, its scope record reads not-scorable, never `pass`. Mutants: the run started attended (its unknown surfaces, the run continues, and the case fails); the record read as a pass.»
26 E: «  | an unattended unknown effect fails the run | AC2 | a channel given |» ⇒ «  | an unattended external unknown fails the run, or its record is never a pass | AC2 | the run attended; the record read as a pass |»
27 E: «  - the coordinator's ruling on P-C (LV-02's own job stores);» ⇒ «  - the coordinator's ruling on P-C (LV-02's own job stores, in ruling 1 for T102's Q2 form);\n  - which public call a scripted step can propose whose effect boundary is `external` (deliverable 2; the built-in `shell`'s is `workspace`), and the ruling if none;»
28 E: «a model-free engine start through the public composition with more than one writer configured and no compute fence bound (P8's input), refused (`fence_unavailable`); the start appends nothing to the job's store. A HOST branch never passes REQ-POS-903, a composed row, alone: its composed branch is each run's own fence rows (T103f reads both).» ⇒ «a model-free engine start through the public composition configured for more than one worker over a store that declares no atomic writer fence (P8's input), refused `fence_unavailable` before anything is written: `ledger`'s `createLedger` refuses so only when `workers` passes 1 over a store lacking `atomicFencedAppend` (`src/ledger.ts:549–573`), and the job's SQLite store declares it (`src/sqlite.ts:648`), so over the job's own store the start is never refused; the re-anchor records P8's input and the store it runs over, and the coordinator rules its SR-03 binding here. A HOST branch never passes REQ-POS-903, a composed row, alone: its composed branch is each step attempt's fencing key, the digest of (run, step, attempt) and never a transport id (`ledger`'s `fencingKey`, `src/ledger.ts:379–395`), read from the runs' records unchanged across each kill and resume, or `not-run` for it (T103f reads both).»
29 E: «and skips the parked run. The two advanced subjects» ⇒ «and skips the parked run (the sweep's standing for it is `waiting` at an unanswered approval wait and `parked` only after `ledger.run.parked`, `ledger`'s `src/sweep.ts:120–145`; with two root runs and no child, the roots-before-children order and the `gcBatch` bound show nothing unless P12 found otherwise, and T103f reads them as recorded). The two advanced subjects»
30 E: «each cell bound to the job's own store and the build through `bindHostCell` (P-C).» ⇒ «each cell bound through `bindHostCell` to a gate run that reads leg `LV-01` with the job's own artifact and stores (ruling 1 for T102, Q2's form for LV-03; `legs/evidence.ts:117–137`; P-C as ruled): the LV-01 gate run's own build cannot bind them, since LV-02 runs on a later build (FIX.18's `sdk`).»
31 EL: «with INJ-02s's unattended branch (`failed`/`unresolved_effects`)» ⇒ «with INJ-02s's unattended branch (an external unknown failing the run, or a scope record)»
32 EL: «an engine with more than one writer and no fence refused» ⇒ «an engine for more than one worker over a store with no writer fence refused»
33 EL: «(line 29: an unknown irreversible effect, the continuation ending `failed`/`unresolved_effects`)» ⇒ «(line 29: an unattended run's external unknown failing its continuation, or a scope record if no public call is external)»
34 EL: «an engine with more than one writer configured and no compute fence refused `fence_unavailable`» ⇒ «an engine configured for more than one worker over a store with no atomic writer fence refused `fence_unavailable`»
35 EL: «(each run's fence rows; the runs' own inspect reads)» ⇒ «(each step attempt's fencing key in the runs' records; the runs' own inspect reads)»
36 F: «REQ-POS-903 reads each run's fence rows beside HOST-02r;» ⇒ «REQ-POS-903 reads each step attempt's fencing key (`ledger`'s `fencingKey`, `src/ledger.ts:379`: the digest of (run, step, attempt), never a transport id) from the runs' records, unchanged across each kill and resume, beside HOST-02r;»
37 F: «   - **REQ-RUN-100's LV-01 binding**» ⇒ «   - **the clauses FIX.18's refusal and the built-ins leave unobserved** read as the coordinator ruled them at T103d's and T103e's inserts, each `not-run` naming its clause where no cell observes it: REQ-POS-405's "a boot sweep resumes claimed runs", REQ-PLAT-315's sweep advance (spine), REQ-SEC-635's unattended external clause; REQ-PLAT-315's "skips parked runs" also reads INJ-02i's crash-loop park;\n   - **REQ-RUN-100's LV-01 binding**»
38 G: «the HOST cells named with their bindings (the drafter's notes P-C, as ruled);» ⇒ «the HOST cells bound by `assembleLegReport` through `bindHostCell` to the gate run given, which reads leg `LV-01` with the job's own artifact and stores (Q2's form; `legs/evidence.ts:124`, :228–233; P-C as ruled); HOST-02f's patched copies never a report store, since T72's checker refuses a patched store and a report that holds holds every cell (`evidence.ts:186–197`; `claim-report.ts:148–150`);»
39 G: «(`mid`, `b4`, `b3` and `appr` at K = 1) and CELL-02c's restart» ⇒ «(`mid`, `b4`, `b3` and `appr` at K = 1) and CELL-02c's restart (`c02c` at its K = 3: two suspended runs and a parked one)»
40 N: «are drafted to reach T100d's assembly by parameter, as T102f's `readings` did, never by editing T100d's `DESIGNED` table (`legs/evidence.ts:22`; ADR-397: "a fourth designed not-scorable reading would be a change to `DESIGNED` and its case"), since T100 to T100e stay their owners' (ruling 1, point 9).» ⇒ «are each a `DESIGNED` entry (`legs/evidence.ts:22`) with T100d's case extended, in ADR-397's own form ("a fourth designed not-scorable reading would be a change to `DESIGNED` and its case"), as FIX.14 added ts-06's (ADR-407): `assembleLegReport` reads designed cells from `DESIGNED` alone (:212, :243–250) and no parameter carries one (review B), so the coordinator's Q5 ruling at T103d's insert authorizes the entries.»
41 N: «(each run's fence rows; the runs' own inspect reads)» ⇒ «(each step attempt's fencing key, `ledger.ts:379`; the runs' own inspect reads)»
42 D: «- **Points left to the worker:** the CLI operation's invocation form» ⇒ «- **Points left to the worker:** the CLI operation's invocation form (its process an engine child in T103's sense, given the key only by T103's route, or none where the run continues in a later engine child; Q7)»
```

**Cross-part findings** (no replacements)
- **X1 (FIX.18).** Deliverable 3, with "where the refusal sits" left to its worker, answers every eval-less `runs/resume`, unpark and cancel before the resumer's own refusals (finding 1). It also stops any boot sweep from resuming an eval subject.
  - It touches T103b's superseded-writer and two-writer steps: the taker needs the eval registered, and a model-free second process cannot register one.
  - It touches REQ-POS-405 and REQ-PLAT-315 (spine).
  - An option inside `sdk` is to let an eval register before the engine role's sweep.
- **X2 (T103/scope.md P8).** P8 has finding 4's misreading. The refusal needs `workers` above 1 over a store with no atomic writer fence, and SQLite declares that fence. P8 should read the store input, not a compute fence.
- **X3 (T103b).** T103b's named cut sends the failed append group to T103d, which drives the 2,091 cascade. T103c is the better landing (finding 13).

**The drafter's points**
- **P-C: I support the draft.**
  - The leg sources name LV-02's own stores (corrections :35; amendments :27, :28).
  - `bindHostCell` requires the cell's build to equal the gate run's (`evidence.ts:126`). LV-02 builds after FIX.18's `sdk` change, so LV-01/4 to /6 cannot bind its cells.
  - For LV-03, ruling 1 for T102's Q2 read SR-03 (§3.5) as the job's own composed gate run, named leg `LV-01`. That is the form here; finding 6 makes it explicit.
- **P-D: I agree; no move.** X1 applies to the taker in T103b's writer steps.
- **P-M: I disagree.** No parameter seam exists (finding 2).
- **P-N: it is real, and wider than CELL-02c.**
  - No designable order exists: the sweep starts when the engine is built, and the eval's starts are refused `sweep_pending` until it ends (`composed-engine.ts:734–756`). The eval registers only in its walk (`eval-path.ts:589`).
  - It also covers INJ-02i and REQ-POS-405.
  - I recommend ruling it at FIX.18's insert, before T103d and T103e are inserted.

**Operator points**
- If no order lets a sweep advance a scored eval subject: either CELL-02c becomes unscored plain sweep runs (a change of evidence class), or REQ-PLAT-315, a spine row, holds beside REQ-SEC-517 at GATE-LIVE-0. Both are the operator's.
- If no public call is `external`, REQ-SEC-635's unattended clause is undefined at C0. That is the coordinator's ruling with a REC.2 row, unless the operator wants a waiver.

**Writes:** I wrote nothing outside my own directory, `…/scratchpad/T103-split-review-B/`. It is deleted, and `test ! -e` confirmed the removal.
