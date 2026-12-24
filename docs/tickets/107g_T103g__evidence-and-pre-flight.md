# T103g — LV-02's evidence, claims, AC9 and the real pre-flight

- **Sequence:** 107g of 148 (the seventh of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T103f, with the tickets that landed what it builds on: T103 to T103f (ADR-432 to ADR-439), FIX.18 (ADR-433), T102f (the leg reports' form, `collectLv03`, `ticked`/`withheld`, the real pre-flight's form, ADR-430), T102g (the job's helpers and the job world's macOS facts, ADR-431), T101e (ADR-415 to ADR-421), T100d and T100e (the evidence and claim reports and the regeneration command, ADR-397 to ADR-399), T72 (the checker) and T94n.3 (the real backend's containment harness, ADR-345)
- **Run:** `implement-spec spec=docs/tickets/107g_T103g__evidence-and-pre-flight.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Assemble LV-02's evidence (deliverable 4; AC7; AC9; AC8 in memory; ruling 1 for T103, point 1): one leg report per job, every cell bound to the build and the job's stores, each kill's snapshot store read by T72's checker and the byte scan; the claim report regenerated over LV-01's three, LV-03's two and LV-02's five reports; AC9's reading. Then build and run once the real pre-flight that T103h re-runs before `PAID-READY` (ruling 1, point 3).
- **No model, provider or non-loopback call.** The reports and claims are fixture-verified over T103a to T103e's fixture jobs, egress denied, the census empty. The pre-flight runs the leg's kill points on real `/usr/bin/sandbox-exec` with real SIGKILLs over T44's recorded exchanges, gated, refusing to start while `ANTHROPIC_API_KEY` is set: no paid call.

- **Before this ticket in the chain:** T103f (107f), the rows and the predicate table (ADR-439, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T103f's close, directly after T103f's row and before T104; its insert sets `nextTicket` to it.
- **To re-anchor at T103f's close** (the coordinator, at this insert): confirm, with their lines:
  - T103f's `lv02Rows`, table, `predicateCells` and `readings`, and its fixture reading; every cell id form of T103 to T103e;
  - T102f's `legs/lv03-evidence.ts` (`LV01_REPORTS` :74, `NAMED_BUILD` :88, `swVers` :90, `macosHeld` :98, `ticked` :112, `withheld` :114, `decisionsOf` :127, `listed` :196, `lv03Reports` :207, `lv03Claims` :362, `collectLv03` :415), `test/lv03-real.test.ts` (`COMMAND` :42) and T100e's `legs/regenerate-claims.ts` (`regenerateClaims` :58);
  - the committed reports `docs/build/reports/lv01-g0/` and `lv03-g0/` at the tip;
  - T103's real case and its reading; T102g's `test/job-support.ts` (`jobWorld` :132, `census` :247, `scansOf` :276, moved from :273, each exported through the module's `export {` list at :333);
  - whether T103e's named cut moved HOST-02f's fourth patch here (about 102 at 3.4);
  - the measured counts so far, and the next free ADR (ADR-440 as drafted).
- **Re-anchored at T103f's close** (f8e769ca, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103g** (`docs/planning/work/_coordinator/2026-12-24-T103g-ruling-1.txt`, SHA256 782b7a94106c4a8c829ea77495bccbb5e5085f84b364e99e0d1470a2b3bb7d96; a gitignored work file) binds beside this contract: the price (no earlier cut moved anything here), the claims written to a per-test root (`lv02-g0/` is T103h's), the pre-flight's one re-run and its readings of T103f's two findings, AC8's one fixture run, the forced matrix and the records.
  - **T103f's seams,** confirmed:
    - `LEFT_OUT` and `lv02Rows` (`legs/lv02-rows.ts:13`, :21), with the generated `lv02-rows.json`;
    - `CHECKS` (`legs/lv02-predicates.ts:281`), `LV02_EXIT` (:555), `lv02Predicates` (:559), `LV02_TABLE` (:596), `predicateCells` (:612), `readings` (:641) and `rowClaims` (:695).
  - **T103f's fixture reading** (ADR-439, decision 10; `lv02-predicates.test.ts:370`): run over T103a to T103e's fixture jobs as their cases build them, under its own 900 s bound.
    - **Over the 94 rows:** 43 pass, 12 hold, 39 `not-run`. **Over the 11 spine rows:** 4 pass, 1 hold (REQ-SEC-517), 6 `not-run`.
    - REQ-ARCH-802 and -908 hold through `EXIT_ROWS`, with no entry and no cell.
    - **Two of the holds are new findings,** each an OPEN FINDINGS line of 2026-12-24T11:13:58Z with owner REC.2:
      - REQ-RUN-328: the `b4` markers carry no pre-image;
      - REQ-KRN-131: the `appr` runs, killed live at their ask, resume with no reconstructed suspension.
  - **The cell id forms T103 to T103f landed,** confirmed:
    - `lv02/failed-append-group` and `lv02/mid/kill` (`LV02_CELLS`, `legs/lv02-matrix.ts:487`), with `LV02_BINDINGS` (:492) and `lv02BindingCells` (:503);
    - `lv02Bound` (:521): T101d's `boundClaims` (`legs/lv01-bindings.ts:58`) given LV-02's bindings, deliverable 2's seam for REQ-RUN-100 and REQ-RUN-318;
    - the HOST entries `lv02/<condition>/<job><name>` and `lv02/HOST-02f/<job>/<name>` (`hostEntries`, `legs/lv02-cells.ts:618`; the ids at :651 and :716);
    - the predicate cells `lv02/<job>/r<n>/<row>` (`predicateCells`).
  - **T102f's and T100d's seams, confirmed at the lines the list above gives:**
    - `legs/lv03-evidence.ts` :74 to :415;
    - `COMMAND` (`test/lv03-real.test.ts:42`);
    - `regenerateClaims` (`legs/regenerate-claims.ts:58`);
    - `bindHostCell` (`legs/evidence.ts:117`, with its LV-01 check at :124) and its use in `assembleLegReport` (:154; :228–233);
    - the checker and the byte scan over each store (:186–197);
    - a held report holding every cell (`legs/claim-report.ts:148–150`).
  - **T102g's helpers** (`test/job-support.ts`): `jobWorld` (:132), `census` (:247) and `scansOf` (:276, moved from :273). Each is module-local and exported through the module's `export {` list (:333).
  - **The committed reports at the tip:**
    - `docs/build/reports/lv01-g0/`: `claims.json` and LV-01's three reports;
    - `lv03-g0/`: `claims.json`, LV-01's three copied byte-equal, and LV-03's two (`LV-03-j1.json`, `LV-03-j2.json`).

    Neither directory is rewritten.
  - **T103's real case** (`test/lv02-kill-real.test.ts`, `LV02_KILL_REAL=1`, `COMMAND` :24, its reading at `<tmpdir>/heniochos-t103-kill-real.json`):
    - run 1 was void, because the aim waited for `sleep 60` to exit;
    - run 2 passed (2026-12-23T12:33Z): the group outlived the kill, the next holder's fence stopped it before in-doubt recovery, nothing was left alive, and there was no ADR-408 line.

    The pre-flight takes its form and T102f's.
  - **HOST-02f's fourth patch did not move here.** T103e's named cut was not taken (worker ruling 1 for T103e, point 6). Patches 1 and 4 are scope records (`HOST02F_HELD`, D-T103e-2), so nothing is added to this part's price.
  - **Measured so far:** T103 1,382; FIX.18 1,093; T103a 1,117; T103b 1,105; T103c 928; T103d 1,176; T103e 1,277; T103f 1,261.
  - **ADRs:** ADR-439 is T103f's, so **this part's ADR is ADR-440**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1, 3, 4 and 5; ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 5, 12 and 13; T102f's points for T102g, as they bind LV-02.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`); the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 1, 5, 6 P-B, P-C and P-L).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3 (GATE-LIVE-0's spine claim), §3.5 (SR-03), §3.7 (macOS 14.4 only).
- **Leg sources:** `live-legs.csv` line 3 (its evidence class).
- **T103's contract**, AC7, AC8, AC9 and its notes of 2026-12-15 (T100d's evidence, SR-03, T100e's command, at most 114 of 118 spine rows).
- **Human rows:** `docs/build/readouts/HUMAN-H2.md` and `HUMAN-H3.md` (both SIGNED at `40141b5e`).
- **Code:** the re-anchor's list; T103 to T103f's files.
- **Records:** DEFERRALS D-T103-1.
- **ADRs:** ADR-345, ADR-397, ADR-398, ADR-399, ADR-408, ADR-430, ADR-431, ADR-432 to ADR-439.
- **Chain notes** (living, no pin): T94n.3, FIX.15, T100d, T100e, T102f, T102g, T103 to T103f.

## In scope — deliverables

1. **The leg reports** (`packages/reference-agent/test/legs/lv02-evidence.ts`; `lv02Reports`, in `lv03Reports`' form, then `assembleLegReport` unchanged): one report per job, `LV-02-<job>.json` keyed by the job; every cell bound to the build's artifact digest and the job's stores, the final store and each kill's snapshot store among them, each read by T72's checker and the byte scan; designed and unexpected not-scorable cells apart (the Q5 readings designed, as ruled); the HOST cells bound by `assembleLegReport` through `bindHostCell` to the gate run given, which reads leg `LV-01` with the job's own artifact and stores (Q2's form; `legs/evidence.ts:124`, :228–233; P-C as ruled); HOST-02f's patched copies never a report store, since T72's checker refuses a patched store and a report that holds holds every cell (`evidence.ts:186–197`; `claim-report.ts:148–150`); the envelope's `macos`, `readings` and `scope`; one `lv02/<job>/not-run` cell for the rows the table reads `not-run`; no host path in any report.
2. **The claims** (`lv02Claims`): LV-01's three committed reports and LV-03's two copied byte-equal beside LV-02's five, then T100e's `regenerateClaims` unchanged, into a per-test root here (`docs/build/reports/lv02-g0/` is written only by T103h, after LV-02's paid jobs; ruling 1 for T103g, point 2); `lv01-g0/` and `lv03-g0/` never rewritten. Every row's claim is T103f's reading; REQ-RUN-100 and REQ-RUN-318 take their LV-02 cells through T101d's `boundClaims` with LV-02's cell ids as its `bindings` parameter (T103b's AC6; its `lv02Bound`, `legs/lv02-matrix.ts:521`); REQ-ARCH-802 and -908 read unscorable; at most 114 of 118 spine rows are claimable, and REQ-SEC-517's hold is named.
3. **`collectLv02`,** the job's order for T103h (`collectLv03`'s, ADR-430 decision 1, over engine children): the job through T103a's step; each subject run's cells read from its kills' snapshots and from the live store while the job's last engine child is open; STOP-PAID restored; then T103e's per-job entries in their reopened order, each closing its engine, never two at once.
4. **AC9** (T102f's `ticked` and `withheld`): each job's `sw_vers` at its start and end; off macOS 14.4 (23E214), or a build change within a job, every row holds; with HUMAN-H2 or -H3 unticked, a `P` D-row withholds these live claims and reports "gate pending", never a pass. Both are SIGNED at `40141b5e`, so no `P` row opens.
5. **AC8 in memory:** the five jobs end to end through `collectLv02` at fixture, with every aim, condition, cell and predicate of T103 to T103f, the reports and claims made in memory, egress denied, the census empty.
6. **The real pre-flight** (`test/lv02-real.test.ts`, gated by `LV02_REAL=1`, run by its exported `COMMAND` under `env -i`; it refuses to start while `ANTHROPIC_API_KEY` is set; T102f's form): one run per kill point (`mid`, `b4`, `b3` and `appr` at K = 1) and CELL-02c's restart (`c02c` at its K = 3: two suspended runs and a parked one), over T44's recorded exchanges, on real `/usr/bin/sandbox-exec`, with real SIGKILLs of each engine child by its handle; each kill's snapshot checked; the fence rows read and INJ-02e's surviving group stopped by the next holder's fence; the sidecar's exit; the mid-stream hold over a replayed exchange; egress beyond loopback denied and read through T101b's `destinationsOf` with each verdict; T103e's per-job entries over its stores; ADR-345's rules (per-test roots, no real home, the fence-row teardown); its reading to `<tmpdir>/heniochos-t103g-real.json`. Once, before this part's close. An abort (ADR-408) or a signal death other than the harness's own SIGKILLs of its engine children and the fence's stop of INJ-02e's surviving group (the coordinator's ruling 2 for T103, point 12) is recorded with its lines, never retried; a second run comes only on a coordinator ruling (ruling 1 for T103g, point 3, gives one, after a defect in this part's own code only). **A landed-part defect it finds is a stop,** routed by the coordinator, never fixed here.
7. **ADR-440:** the reports and their bindings, the claims, `collectLv02`, AC9, the pre-flight and its reading.

## Refusal codes (no new code)

None is raised here; the pre-flight reads the cells' registered codes.

## Out of scope

- The launcher, the job file, AC8's committed report, the dry admissions and the paid runs: T103h.
- Any change to LV-01's or LV-03's committed reports.

## Acceptance criteria

- [ ] AC1 — The reports: five, keyed by job, every cell bound to the build and its store (each kill snapshot among them), the checker and the byte scan clean over every store, designed and unexpected not-scorable apart, no host path. Mutants: a kill snapshot left unscanned; a cell bound to another job's store; a host path written. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The claims: LV-01's three and LV-03's two byte-equal, every row's claim T103f's reading, at most 114 of 118 spine rows, REQ-SEC-517 held and named. Mutants: an earlier leg's report rewritten; a row lifted above the table's reading. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `collectLv02`'s order: the entries only after every engine child has exited and STOP-PAID is restored, one at a time. Mutant: an entry while an engine child is alive. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — AC9: off 14.4 (23E214) or with a build change every row holds; with a HUMAN row unticked, a `P` row and "gate pending". Mutants: the build check dropped; an unticked row read as signed. *(deterministic · layer: engineered)*
- [ ] AC5 — AC8 in memory: the five jobs end to end, a complete report and claims. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The pre-flight once, its reading recorded (each kill point's reading, the fence rows and INJ-02e's stopped group, the sidecar's exit, each egress destination with its verdict, `sw_vers` at each end, and any abort or signal death other than the harness's own SIGKILLs and the fence's stop of INJ-02e's group). *(agentic · layer: live-executed: the real backend, the fixture model)*
- [ ] AC7 — ADR-440; D-T103-1 noted (met in part). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows close at `live-executed` only in T103h's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no held row reported passed; not-scorable is missing data), **secrets** (no secret in a report; the byte scan over every store), **enforced safety by default** (macOS 14.4 only), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4):

  | Check | Case | Mutant killed |
  |---|---|---|
  | every kill's store read by the checker and the byte scan | AC1 | a snapshot unscanned |
  | the SR-03 binding | AC1 | another job's store |
  | earlier legs' reports never rewritten | AC2 | a rewrite |
  | each row's claim is the table's reading | AC2 | a row lifted |
  | the entries after every child has exited | AC3 | an entry beside a live child |
  | the build and the HUMAN rows checked (AC9) | AC4 | the check dropped |

- **T101e's and T102's findings, applied** (ruling 1, point 3): the readout line form `h2Recorded` reads (no new HUMAN readout is read); the per-job entries close the job's engine (ADR-428 decision 10); the job world's macOS facts (ADR-431) in every composition, so the pre-flight's probe records name the product version and build; every reading asserts `report.ok` and each trial's status.
- **Host safety:** FIX.15's worker START, rule 5, for every case; real `/usr/bin/sandbox-exec` and real SIGKILLs only in the pre-flight, of engine children it started, by their handles, under ADR-345's rules.
- **Points left to the worker:** the reports' module split; the pre-flight's reading fields.
- **Stop clauses:** a landed-part defect the pre-flight finds; a report that needs a change to T100d's assembly; a rewrite of an earlier leg's report; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `lv02Reports` with every kill's snapshot | 60 | 45 | 357 | 305 |
  | `lv02Claims` | 30 | 30 | 204 | 174 |
  | `collectLv02` | 30 | 20 | 170 | 145 |
  | AC9 | 10 | 15 | 85 | 73 |
  | AC8 in memory | 0 | 30 | 102 | 87 |
  | `test/lv02-real.test.ts` (the pre-flight) | 100 | 30 | 442 | 377 |
  | **Total** | 230 | 170 | 1,360 | 1,160 |

  - **Checkpoint:** after the reports, the claims, `collectLv02` and AC9 with their cases green, measured; stop past 850 (priced about 816 at 3.4 to that point). The named cut, which only the coordinator takes, moves the pre-flight (about 130 raw, 442 at 3.4) to T103h, built and first run there before `PAID-READY` (P2's precedent at T102f), for about 918 here. T103e's cut was not taken (worker ruling 1 for T103e, point 6), so nothing is added; re-priced at this insert at about 1,040 on T103f's measured rate (ruling 1 for T103g, point 1).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-169 to SD-171, SD-184 and SD-185 (T100 to T100e), SD-186 (T72). **Owned:** none of T103's; ADR-440 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
