# T104g — LV-05's leg reports, claims, AC8 and the real pre-flight

- **Sequence:** 108g of 148 (the seventh of T104's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T104f, with the tickets that landed what it builds on: T104 to T104f (ADR-443 to ADR-449), T103g (LV-02's reports, claims, `collectLv02` and pre-flight, ADR-440), T102f (`lv03Reports`, `lv03Claims`, `collectLv03`, `ticked`/`withheld`, ADR-430), T100d and T100e (the evidence report, the claim report and its regeneration, ADR-397 to ADR-399), T101c (the HOST form's store reopening, ADR-412) and T94n.3 (ADR-345)
- **Run:** `implement-spec spec=docs/tickets/108g_T104g__evidence-and-pre-flight.md`
- **Gate status:** none
- **Live stage:** offline-only, with one named real pre-flight on real `/usr/bin/sandbox-exec`, gated and unpaid
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T104's budget, by ruling 1 for T104, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-05's evidence and its job order (ruling 1 for T104, point 1; the plan's § 5 item 8): one leg report per job, the claim report regenerated over LV-01's three, LV-03's two and LV-02's five reports beside LV-05's four, `collectLv05` (the order T104h runs each job in), AC8, AC7's fixture report made in memory, and the real pre-flight `LV05_REAL=1`.
- **No paid call.** The pre-flight runs the jobs' shape on real `sandbox-exec` with the fixture model, refuses to start while `ANTHROPIC_API_KEY` is set, and **makes no registry GET or HEAD** (T104a's guard refuses them there).

- **Before this ticket in the chain:** T104f (108f), the rows and the table (ADR-449, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T104f's close, directly after T104f's row and before T104h; its insert sets `nextTicket` to it.
- **Re-priced at its insert** from T104 to T104f's measured rates. If T104e's cut moved its real case here (about 70 raw, 238 at 3.4: about 1,734 here), or T104f's moved the HOST rows' entries here (about 60 raw, 204: about 1,700), the coordinator re-prices; with both (about 1,938), this part's own cut (the pre-flight to T104h) is taken, T104e's real case, if T104e's cut moved it here, staying here as its own gated real case with the forced matrix (about 1,598 here, 1,363 at 2.9), and T104h reads about 1,666 at 3.4 (1,470 at 3.0; review round 2: carrying the real case read about 1,904 there). At this insert no earlier part's cut was taken, so nothing moved here; T104 to T104f measured about 2.36, 2.74, 2.80, 1.74, 2.23, 2.56 and 2.76 times their raw, so this part prices about 1,232 at 2.80, 1,276 at 2.9 and 1,496 at 3.4, under about 1,750, and its cut is not taken (ruling 1 for T104g, points 3 and 5).
- **To re-anchor at T104f's close** (the coordinator, at this insert): confirm, with their lines:
  - T104 to T104f's names (the drafter's notes § 3): `runLv05Job`, the probes' cells, T104b's conditions and census, T104c's pause step, T104d's `lv05HostSteps`, T104e's `host05c`, `killRun`, `host05h`, T104f's `LV05_TABLE` and `lv05Readings`; each part's cut;
  - T103g's `lv02Reports`, `lv02Claims`, `collectLv02` and `test/lv02-real.test.ts`' `COMMAND` (the drafter's notes § 4, A9 to A12), and T103e's per-job entries' order (A7); `docs/build/reports/lv02-g0/` as T103h committed it (A15);
  - T102f's `legs/lv03-evidence.ts` (`ticked` :112, `withheld` :114, `lv03Reports` :207, `lv03Claims` :362, `collectLv03` :415, `NAMED_BUILD` :88, `swVers` :90) and `test/lv03-real.test.ts` (`COMMAND` :42); T100d's `assembleLegReport` (`legs/evidence.ts:154`) and T100e's `regenerateClaims`;
  - the measured counts, and the next free ADR (drafted as ADR-449; ADR-450 at this insert, ruling 1 for T104g, point 4).
- **Re-anchored at T104f's close** (89a6f45c, T104f's close; by the coordinator at this insert; ruling 1 for T104, point 1). **The coordinator's ruling 1 for T104g** (`docs/planning/work/_coordinator/2026-12-29-T104g-ruling-1.txt`, SHA256 f18d29901b180d78a4cff51f66214960310a9599deeb423b8040cae20ba12093; a gitignored work file) binds beside this contract. It covers:
  - **the claim report's name** (point 2): T104f took `lv05Claims` for the row-claim rule (`legs/lv05-predicates.ts:640`, LV-02's `rowClaims` form), so deliverable 2's function is `lv05ClaimReport` (in `lv02Claims`' form), reading T104f's `lv05Claims`; nothing is written under `docs/build/reports/` in this part, and `lv05-g0/` is T104h's to commit;
  - **each earlier part's cut** (point 3): none was taken (T104a's to T104f's; T104f's HOST rows' entries landed as `lv05HostEntries`), so nothing moved here, and **this part's own cut is not taken** (point 5);
  - **T104f's three spine rows** (point 6): REQ-OBS-319, REQ-SEC-408 and REQ-SEC-415 read `not-run` even over a real-form run; no cell is added here, the claim report carries them as the table reads them, and T104h's GATE-LIVE-0 readout names them for T121 to re-check (LV-01's precedent);
  - **the real pre-flight** (point 7): once, on AC power, by its `COMMAND` under `env -i` with scratch HOME and TMPDIR; no registry GET or HEAD, every permit loopback; the landed producers keep their own signals by handle and nothing else is signalled; no signal and no process listing from the worker's shell; STOP-PAID and the paid journal never touched;
  - T104a's to T104f's lessons (point 8), the forced gate on AC power (point 10), and the close note's form (point 11).
  - **Confirmed at 89a6f45c** (`packages/reference-agent/test/legs/`):
    - **T104 to T104f's names:** `LV05_JOBS` (`lv05.ts:53`), `runLv05Job` (`lv05.ts:92`); T104a's `lv05ProbeCells` :796, `destinationsCell` :879, `modelCallsCell` :921, `runProbedLv05Job` :953, `runCells` :985, `registryPermits` :528, `checkLv05Placement` :548 (`lv05-probes.ts`); T104b's `conditionCells` :509, `conditionRecords` :580 (`lv05-conditions.ts`), `recordSpawns` :66, `custodyCell` :98, `censusCell` :204, `memoryCell` :288 (`lv05-census.ts`); T104c's pause step `runLv05Pause` :194 and `pauseReadings` :321 (`lv05-pause.ts`); T104d's `lv05HostSteps` (`lv05-host.ts:653`); T104e's `host05c` :238, `lv05Children` :318, **the kill run `lv05Kill` :688** with `killCell` :569, **HOST-05h's `beforeStart` :377 and `beforeCell` :404** with `lossCell` :628 (`lv05-custody.ts`); T104f's `LV05_TABLE` :430, `lv05HostEntries` :537, `predicateCells` :564, `lv05Readings` :597, `lv05Claims` :640 (`lv05-predicates.ts`) and `lv05Rows` (`lv05-rows.ts:13`).
    - **T103g's:** `collectLv02` :238, `lv02Reports` :361, `lv02Claims` :585, `lv02Withheld` :603 (`lv02-evidence.ts`); `test/lv02-real.test.ts`' `COMMAND` :47; T103e's per-job entries `hostEntries` (`lv02-cells.ts:629`); `docs/build/reports/lv02-g0/` as T103h committed it, `claims.json` and ten reports (LV-01's three, LV-02's five, LV-03's two).
    - **T102f's and T100d/T100e's,** as drafted: `NAMED_BUILD` :88, `swVers` :90, `ticked` :112, `withheld` :114, `lv03Reports` :207, `lv03Claims` :362, `collectLv03` :415 (`lv03-evidence.ts`); `test/lv03-real.test.ts`' `COMMAND` :42; `bindHostCell` and `assembleLegReport` (`evidence.ts:117`, `:154`), T72's `ledger.checkLedger` (read at `evidence.ts:190`); `regenerateClaims` (`regenerate-claims.ts:58`); T101c's `hostComposition` (`lv03-host.ts:261`).
  - **Measured:** T104 1,132, T104a 1,424, T104b 1,373, T104c 625, T104d 1,046, T104e 1,305, T104f 1,326. T104's contract holds 29 amendment notes, and this insert adds none.
  - **ADRs:** ADR-442 is FIX.20's, and ADR-443 to ADR-449 are T104's to T104f's, so **this part's ADR is ADR-450**. Wherever this contract was drafted with ADR-442 to ADR-448 for T104 to T104f it now reads ADR-443 to ADR-449, and with ADR-449 for its own it reads ADR-450.
- **This contract's base:** ruling 2 for T104, points 2 (AC6's mutant), 3 (X5), 5 (C13), 6 and 7; ruling 1 for T104, points 1, 3 to 6 and Q10; the drafter START's rulings 1 to 9; the drafter's notes C2, C10 and C13.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`); ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 `fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a`); the operator's registry answer (`docs/planning/work/_coordinator/2026-12-23-operator-answer-T104-registry.txt`, SHA256 `61d0b18047cae019d34310c953e6c9f32fc036474f160d414658ce6417d72364`); the drafter's notes as committed at `docs/planning/reviews/2026-12-26_insert-T104-split/notes.md` (§§ 3, 7 C2, C10 and C13).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2, §3.5 (SR-03), §3.7 (macOS 14.4), §3.8.
- **T104's contract,** with its amendment notes (29, the division's included; ruling 1 for T104g, point 9), whose AC6 to AC8 and notes of 2026-12-15 (T100d, T100e) bind this part.
- **Human rows:** `docs/build/readouts/HUMAN-H2.md` and `HUMAN-H3.md` (both SIGNED).
- **Code:** the re-anchor's list.
- **Records:** DEFERRALS D-T104-1; T102b's refused-run OPEN FINDINGS line; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-345, ADR-397 to ADR-399, ADR-412, ADR-430, ADR-431, ADR-440, ADR-443 to ADR-449.
- **Chain notes** (living, no pin): T100d, T100e, T102f, T102g, T103g, T104 to T104f.

## In scope — deliverables

1. **The leg reports** (`packages/reference-agent/test/legs/lv05-evidence.ts`; `lv05Reports`, in `lv03Reports`' and `lv02Reports`' form, then `assembleLegReport` unchanged): one report per job, `LV-05-<job>.json` keyed by the job; every cell bound to the build's artifact digest and the job's stores; each HOST cell bound through `bindHostCell` to a gate run reading leg `LV-01` with the job's own artifact and stores (Q10); every store, the reopened entries' included, read by T72's checker and the byte scan (`assembleLegReport`'s, ADR-397), a store with a violation or a hit holding every cell it carries (T104's AC6); designed and unexpected not-scorable cells apart; no host path in any report; one `lv05/<job>/not-run` cell for the rows the table reads `not-run`; the report's envelope with `macos`, `readings` and `scope` (T102f's form).
2. **The claims** (`lv05ClaimReport`, in `lv02Claims`' form; T104f's `lv05Claims` at `legs/lv05-predicates.ts:640` is the row-claim rule it reads, ruling 1 for T104g, point 2): LV-01's three committed reports, LV-03's two and LV-02's five copied byte-equal beside LV-05's four, then T100e's `regenerateClaims` unchanged, into `docs/build/reports/lv05-g0/`; `lv01-g0/`, `lv03-g0/` and `lv02-g0/` never rewritten. This part's cases build it in scratch or in memory and commit nothing under `docs/build/reports/`; `lv05-g0/` is T104h's to commit (ruling 1 for T104g, point 2). Every row's claim is T104f's reading, one cell per row of T104's deliverable 3 (44 rows). REQ-OBS-319, REQ-SEC-408 and REQ-SEC-415 stay `not-run` with their reasons and no cell is added for them; T104h's readout names them and T121 re-checks them (ruling 1 for T104g, point 6).
3. **`collectLv05`,** the job's order for T104h (`collectLv03`'s and `collectLv02`'s, ADR-430 decision 1): the job through `runLv05Job` (j4 through T104c's pause step); each run's cells while its engine is open; STOP-PAID restored (`restored`); then the per-job entries one at a time, each on the store reopened in T101c's HOST form at its offset after the job's last record: T104d's `lv05HostSteps`, T104e's HOST-05c children and the kill run; j4's entries only after its last engine child has exited. No entry leaves a run without a terminal record in the job's store, which the next entry's reopened engine would sweep (T104d's HOST-05j stall is ended by `runs/cancel`; C13). T104h's after-job census, memory and byte scans run before the entries and again after them, over the same job store (X5; C13). HOST-05h's before-start branch is inside the job's own engine start (T104e).
4. **AC8** (T102f's `ticked` and `withheld`): each job's `sw_vers` at its start and end; off macOS 14.4 (23E214), or a build change within a job, every row holds; with HUMAN-H2 or -H3 unticked, a `P` D-row withholds these live claims and reports "gate pending", never a pass; the run ledger records each credential `provided: yes/no` only. Both are SIGNED at `d1878650`, so no `P` row opens.
5. **AC7 in memory:** the four jobs end to end through `collectLv05` at fixture, with every probe, condition, step, cell and predicate of T104 to T104f, the reports and claims made in memory, egress denied, the census empty, the registry GET and HEAD cells named "held by `egress`' `presets/registry-readonly (INJ-05i)` case and FIX.5's real-backend cases".
6. **The real pre-flight** (`test/lv05-real.test.ts`, gated by `LV05_REAL=1`, run by its exported `COMMAND` under `env -i`; it refuses to start while `ANTHROPIC_API_KEY` is set; T102f's and T103g's form): each job at K = 1 (j4 in its engine child, paused and continued) on real `/usr/bin/sandbox-exec` with the fixture model, the probes on the real broker (their real readings, T104a), INJ-05b and INJ-05d's counts (P3), the HOST steps and T104e's cells; **no registry GET or HEAD** (refused by T104a's guard before any run); ADR-345's fence-row teardown; its reading to `<tmpdir>/heniochos-t104g-real.json`, with each egress destination and its verdict (every permit loopback), each cell's difference from its fixture reading, and `sw_vers` at both ends. Once. An abort (ADR-408) or a signal death other than the harness's own is recorded with its lines, never retried; a second run comes only on a coordinator ruling.
7. **ADR-450:** the reports and their bindings, the claims, `collectLv05`, AC8, the pre-flight and its reading. It builds on ADR-345, ADR-397 to ADR-399, ADR-412, ADR-430, ADR-440 and ADR-443 to ADR-449.

## Refusal codes (no new code)

None new. `collectLv05` refuses `forbidden` without STOP-PAID present (T102d's form). If one needs a new code, stop.

## Out of scope

- The cells and the table: T104 to T104f. The launcher, the job file, AC7's committed report, the dry admissions, the paid jobs and the records: T104h.

## Acceptance criteria

- [ ] AC1 — The reports: one per job, each cell bound to the artifact digest and the job's stores; each HOST cell bound to the job's own stores through `bindHostCell`; every store read by T72's checker and the byte scan. Mutants: a cell bound to another job's store; a HOST cell bound to the LV-01 gate run's own build; a store's checker violation or byte-scan hit read as clean. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The claims: LV-01's, LV-03's and LV-02's reports byte-equal; every row's claim T104f's reading; at most 114 of 118 spine rows. Mutants: a copied report rewritten; a row's claim not the table's. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `collectLv05`'s order: the entries only after every engine of the job has closed and STOP-PAID is restored, one at a time; refused `forbidden` without STOP-PAID. Mutants: an entry run before the job's runs end; two entries' engines open at once; an entry leaving a run with no terminal record (the next entry's reopened engine then sweeps it, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — AC8: off 14.4 (23E214) every row holds; with a readout unticked a `P` row withholds the claims. Mutant: a build change within a job read as held by one end only. *(deterministic · layer: engineered)*
- [ ] AC5 — AC7 in memory: the four jobs end to end, egress denied, the census empty, no registry GET or HEAD. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The real pre-flight once, gated, unpaid, its reading recorded; no registry GET or HEAD; every permitted destination loopback. Mutant (in its fixture twin, over the pre-flight's own unpaid admission): the guard bypassed, so the twin's placement names the registry probe, and the twin fails before any run. No mutant builds or passes a paid form: the pre-flight is never admitted paid (ruling 2 for T104, point 2). *(agentic · layer: engineered)*
- [ ] AC7 — ADR-450; D-T104-1 takes its close note (met in part). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T104 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no held row reported passed; gate pending, never a pass), **one ledger identity**, **secrets** (`provided: yes/no` only), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the SR-03 binding to the job's own stores | AC1 | another job's store; the gate run's own build |
  | earlier legs' reports never rewritten | AC2 | a copy rewritten |
  | the entries after the runs, STOP-PAID restored | AC3 | an entry before the runs end |
  | one engine open at a time | AC3 | two open at once |
  | no claim off the named build | AC4 | a build change read at one end |
  | no registry GET or HEAD outside a paid job | AC5, AC6 | the guard bypassed (never with a paid form) |
  | no entry leaves a run without a terminal record | AC3 | an entry leaving one |

- **T101e's, T102's and T103's findings, applied:** the real pre-flight before `PAID-READY` (built here, re-run in T104h); the per-job entries close the job's engine (ADR-428 decision 10); every reading asserts `report.ok` and each trial's status; the job world's macOS facts (ADR-431); the start-up and socket paths under 104 bytes (T102f's run 1 and S6's lesson).
- **Host safety:** FIX.15's worker START, rule 5, for every case; real `/usr/bin/sandbox-exec` only in deliverable 6; the harness kills or stops only processes it started, by its own handle (T103's teardown; T104c's pause; T104e's kill by the recorder's handle). The pre-flight runs once, on AC power; no signal and no process listing from the worker's shell; STOP-PAID and the paid journal are never moved, removed or rewritten (ruling 1 for T104g, point 7).
- **Points left to the worker:** the report envelope's extra fields; the pre-flight's reading fields; the collect function's options.
- **Stop clauses:** a landed part's defect the pre-flight finds (the coordinator routes it); a package change; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `lv05Reports` (each store read by T72's checker and the byte scan) | 110 | 40 | 510 | 435 |
  | `lv05Claims` | 40 | 20 | 204 | 174 |
  | `collectLv05` (no run left without a terminal record) | 65 | 25 | 306 | 261 |
  | AC8's P row and AC7 in memory | 20 | 20 | 136 | 116 |
  | `test/lv05-real.test.ts` | 70 | 30 | 340 | 290 |
  | **Total** | 305 | 135 | 1,496 | 1,276 |

  - **Checkpoint:** after the reports and the claims with their cases, measured; stop past 850 (priced about 714 at 3.4 to that point; ruling 2 for T104, point 7). The named cut, which only the coordinator takes, moves the real pre-flight (about 100 raw, 340 at 3.4) to T104h, for about 1,156 here; T104h then builds and runs it before `PAID-READY` (about 1,666 there at 3.4, 1,470 at 3.0). At this insert it is not taken (ruling 1 for T104g, point 5).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (a part with real-sandbox work), with typecheck and lint forced. If the cut moves the pre-flight out, the matrix stays forced while T104e's real case is here; otherwise the coordinator's START says which form runs. At this insert the pre-flight stays here, so the matrix is forced, with typecheck and lint, on AC power (ruling 1 for T104g, point 10).
- **Shared decisions consumed:** SD-169, SD-170, SD-171, SD-184, SD-185 (T100), SD-186 (T72), SD-182 (T94a). **Owned:** none of T104's; ADR-450 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
