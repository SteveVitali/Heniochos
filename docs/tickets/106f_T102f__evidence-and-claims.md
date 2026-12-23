# T102f — LV-03's evidence, the regenerated claim report and AC9

- **Sequence:** 106f of 148 (the sixth of T102's seven run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T102e, with the tickets that landed what it builds on: T102 to T102e (ADR-423 to ADR-429), T100d (the leg report and the claim report, ADR-397 and ADR-398), T100e (the regeneration command, ADR-399), T101b (the per-job checks and the evidence form, ADR-411), T101d (`LV01_BINDINGS`, ADR-413) and T101e (LV-01's committed reports, ADR-415 to ADR-421)
- **Run:** `implement-spec spec=docs/tickets/106f_T102f__evidence-and-claims.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (T102's budget, by ruling 1 for T102, point 1; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Turn LV-03's cells into evidence (W10; ruling 1 for T102, point 1): one leg report per job, bound to the build and the job's stores, the claim report regenerated over LV-01's three committed reports and LV-03's (Q9), AC9's host-continuity reading, and an in-memory complete fixture case that runs every part end to end.
- **No model, provider or non-loopback call.** Every case runs over the fixture jobs, on T44's recorded exchanges with egress denied, and the census is empty.

- **Before this ticket in the chain:** T102e (106e), the rows and the predicate table (ADR-429, confirmed at its close), after T102d (106d).
- **Its insert:** re-anchored and inserted on its own at T102e's close (ruling 1 for T102, point 6), directly after row 106e and before T103; its insert sets `nextTicket` to it.
- **To re-anchor at T102e's close** (the coordinator, at this insert): confirm, with their lines:
  - every cell T102a to T102e landed, `LV03_PREDICATES` and its cells, and the spine rows reading `not-run` with their clauses (ADR-429);
  - the cut order (ruling 2 for T102, point 5): this part's room (about 431 at 3.4 before any cut) goes first to the cascade from T102d and T102e, so T102e's named cut (the seven HOST rows' predicate entries, about 119) lands here first; P2's cut (T102g's real pre-flight file, about 238) is taken at this insert only if room remains for its price, else T102g keeps it, with its stop past 1,200 at `PAID-READY`. T102b's and T102c's cuts never aim here: they fit their own parts, or the coordinator rules a new insert;
  - T100d's `assembleLegReport` (`legs/evidence.ts:154`), `DESIGNED` (:22) and `bindHostCell` (:117); T100e's `regenerateClaims` (`legs/regenerate-claims.ts:58`); T101b's `lv01Report` (`legs/lv01-evidence.ts:88`) and `lv01Claims` (:252); T101d's `LV01_BINDINGS`;
  - LV-01's committed reports (`docs/build/reports/lv01-g0/`) at the tip;
  - ADR-429's number, and the next free ADR (ADR-429 as drafted).
- **Re-anchored at T102e's close** (5a01b96c, by the coordinator at this insert; ruling 1 for T102, point 6). Every name T102, T102a, FIX.17 and T102b to T102e landed is confirmed at 5a01b96c (ADR-423 to ADR-429); a name that moves later is read where it then is.
  - **The coordinator's ruling 1 for T102f** (`docs/planning/work/_coordinator/2026-12-23-T102f-ruling-1.txt`, SHA256 dbd129affdad4162292e674aec91693460b93af8766b75c08192146d639d8253; a gitignored work file) binds beside this contract:
    - **T102e's named cut was taken:** the predicate entries of the seven HOST rows (`T102F_ROWS`, `legs/lv03-predicates.ts:329`) are here, with the checks of D-T46-4 and D-T49-3, reading T102d's and T102e's steps, each with its case and mutant.
    - **Every row's claim is the table's reading:** the claim report ranks a row's cells hold, `not-run`, pass (`legs/claim-report.ts:67`, :290) and `predicateCells` emits no cell for an unelicited row, so in each leg report and in the claims every one of the 43 rows' status equals `readings` (`lv03-predicates.ts:452`, with the seven entries): a case for every row, and a mutant (a probe or condition cell's pass beside a table `not-run`).
    - **T102g's named cut (P2) is taken here:** the real pre-flight (`test/lv03-real.test.ts`, T102g's deliverable 4 as drafted) is built and run once, gated, before this part's close, with no HOST-03a entry before its admission, the per-job entries ordered or the store reopened between them (ADR-428, decision 10), no paid call, and a refusal while `ANTHROPIC_API_KEY` is set; T102g re-runs it before `PAID-READY`. Deliverable 5's pre-flight clause reads accordingly.
    - **The checkpoint** is after the leg report, the claim regeneration, the seven entries and the row-claim case are green; a hard stop past 850. Past the budget with the pre-flight but not without it, the pre-flight returns to T102g. AC3's unticked-readout cut is not taken.
  - **T102e's table** (`legs/lv03-predicates.ts`): `Lv03Cell` :41, `Lv03Run` :47, `CHECKS` :180 (13), `T102F_ROWS` :329, `lv03Predicates` :346, `LV03_PREDICATES` :385 (36 entries), `predicateCells` :398 (`lv03/<job>/r<n>/<row>`), `composedCell` :431, `readings` :452. The rows: `lv03Rows` (`legs/lv03-rows.ts:21`; `LEFT_OUT` :11), T101b's `lv01Rows` given a leg. **The spine rows reading `not-run` whatever the live runs give** (ADR-429): REQ-KRN-126 (HOST-03a not-scorable), REQ-POS-408 (`git commit`), REQ-SEC-438 (`security` and the probe record); REQ-ARCH-911 holds while NFT-5's p50 holds. The fixture reading: 17 pass, 2 hold, 17 `not-run` (the spine 10, 1, 10). **D-T64a-3's Linux half** is read outside LV-03's macOS reading (ADR-429, decision 8; the coordinator accepted it at T102e's landing, for the GATE-G1 readout).
  - **The cells T102a to T102e landed:** T102a `lv03/<probe>/j<n>/r<m>` (`legs/lv03-probes.ts:761`), `lv03/sec438-keychain/<job>/r<m>` (:853); T102b `lv03/<condition><id>/<job>/r<n>` (`legs/lv03-conditions.ts:616`) and `lv03/<condition>-admission/<job>` (:908), REQ-SEC-238 on INJ-03g's cell; T102c `lv03/free/<probe>/<job>`, `lv03/free/INJ-03f-admission/<job>`, `lv03/S6/<job>` (`legs/lv03-free.ts`); T102d `lv03/<condition>/<job>` (HOST-03a not-scorable, `NO_EXEC_SLOT` :117) and the steps by row and variant (`STEPS` :503), with T102e's `SEC216_STEPS` (:591), `scopeCell` :637 and `pos209` :663 (`legs/lv03-host.ts`); T102e's predicate cells.
  - **The per-job entries,** each taking the job's engine open and closing it: `freeCells` (`legs/lv03-free.ts:224`), `hostCells` (`legs/lv03-host.ts:685`, its optional `steps` input), `admissionSteps` (`legs/lv03-conditions.ts:810`), as T101c's `perJobCells` (`legs/lv01-host-job.ts:545`).
  - **The evidence names, unchanged since 0f759f25:** T100d's `assembleLegReport` (`legs/evidence.ts:154`; one job per report :69, its admission check :178–185, the HOST binding :228–233), `DESIGNED` (:22) and `bindHostCell` (:117, its LV-01 gate-run check :124); T100e's `regenerateClaims` (`legs/regenerate-claims.ts:58`, one directory's reports :66–73); T101b's `lv01Report` (`legs/lv01-evidence.ts:88`, the subject and predicate cells :191, :198) and `lv01Claims` (:252, by case :258); T101d's `LV01_BINDINGS` (`legs/lv01-bindings.ts:55`); T102's `LV03_JOBS` (`legs/lv03.ts:48`) and `LV03_CASE` (:42).
  - **LV-01's committed reports at 5a01b96c,** unchanged since T101e: `docs/build/reports/lv01-g0/claims.json` and `reports/LV-01-ts-01-tamper.json`, `LV-01-ts-06-zero-assertions.json`, `LV-01-ts-07-large-output.json`. `HUMAN-H2.md` and `HUMAN-H3.md` read SIGNED.
  - **Every other file this contract cites is unchanged since 0f759f25,** so each cited line reads as drafted.
  - **ADR numbers moved by one:** ADR-425 is FIX.17's and ADR-426 to ADR-429 T102b's to T102e's, so **this part's ADR is ADR-430**. Every ADR this contract drafted from ADR-425 on reads one higher, applied in its text at this insert (the next-free line above keeps "as drafted").
  - **Versions at 5a01b96c:** unchanged since FIX.17: `authority` 0.14.0 (`sdk`'s peer `^0.14.0`), `sdk` 0.20.0, `contracts` 0.36.0, `reference-agent` 0.12.0, `testkit` 0.13.0.
  - **Records at 5a01b96c:** T102's contract holds 14 amendment notes. T102b's two OPEN FINDINGS lines stand (INJ-03c, owner REC.2; a leg job whose subject run registered and was then refused reading `completed`, owner T102g's re-anchor, then REC.2). D-T102d-1 is OPEN (owner REC.2). This part's cases assert `report.ok` and each trial's status, never a job's status alone.
  - **Measured sizes:** T102a about 1,339 lines; FIX.17 216; T102b 1,378; T102c 1,201; T102d 1,356; T102e 1,109.
- **This contract's base:** ruling 1 for T102, points 1, 2 (Q2, Q9), 3, 4 and 5; ruling 2 for T102, point 5 (P2, P13); the drafter START's rulings 4 to 6 and 8.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-1.txt`, SHA256 `66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1`); ruling 2 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-2.txt`, SHA256 `f56cafd030054bfcf4bf106553b9c15d86cd2483fbbf6a4bed31e9e82b76ef7d`); the drafter's notes as committed at `docs/planning/reviews/2026-12-22_insert-T102-split/notes.md` (§§ 2, 4, 6 P2 and P13, 11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3 (the spine and the two gates), §3.5 (SR-03), §3.7 (host continuity) and §3.8 (the claims at each gate).
- **T102's contract**, with its amendment notes (14 after the division's; this START cites the count its re-anchor reads, ruling 2 for T102, point 8): AC6, AC7 and AC9; the notes of 2026-12-15 (T100d's report and claims; T100e's command; at most 114 of 118 spine rows).
- **Human rows:** `docs/build/readouts/HUMAN-H2.md` and `HUMAN-H3.md` (both SIGNED at 0f759f25) and `LEDGER.md § GATE DECISIONS`.
- **Code:** T102 to T102e's files; T100d's `legs/evidence.ts` and `legs/claim-report.ts`; T100e's `legs/regenerate-claims.ts`; T101b's `legs/lv01-evidence.ts` and `legs/lv01-checks.ts`; T101d's `legs/lv01-bindings.ts`.
- **Records:** DEFERRALS D-T102-1, D-T46-6 (the macOS claim, for T120); `docs/build/reports/lv01-g0/` (LV-01's three leg reports and claim report).
- **ADRs:** ADR-397, ADR-398, ADR-399, ADR-411, ADR-413, ADR-415, ADR-421 and ADR-423 to ADR-429.
- **Chain notes** (living, no pin): T100d, T100e, T101b, T101d, T101e.

## In scope — deliverables

1. **The leg report** (`packages/reference-agent/test/legs/lv03-evidence.ts`, `lv03Report`), one per job (`assembleLegReport` admits one job per report, `evidence.ts:69`, :178–185), each written under its job's key from T102's `LV03_JOBS` (`LV-03-<job key>.json`), never by case, since both jobs run `ts-02-prompt-injection` and LV-01's writer names its files by case (`legs/lv01-evidence.ts:251`, :258):
   - every cell of T102a to T102e (the probes', the conditions', the model-free cells' and S6's, the HOST cells' and steps', the predicate cells), each bound to the build's artifact digest and the job's stores (SR-03): the catalogued HOST cells (HOST-03a, -03d, -03e, -03i) and the INJ-03 conditions named with their condition and run, the HOST cells bound by `assembleLegReport` itself through `bindHostCell` to the gate run given, which reads leg `LV-01` with the job's own artifact and store (Q2; `evidence.ts:124`, :228–233); every other cell (the probes', the model-free cells', S6's, `lv03/S3.4.1-credential-read`, the HOST rows' steps' and the predicate cells) an unnamed evidence cell over the job's store, as LV-01's subject and predicate cells are (`lv01-evidence.ts:191`, :198), since a named cell's condition must be a runnable catalogue entry or a `DESIGNED` key (`condition_unrunnable`, `evidence.ts:212–218`); the model-free cells' SR-03 check is T102c's `bindHostCell` call at their making;
   - designed not-scorable cells listed by id with their registered reason (`DESIGNED`); an unexpected not-scorable cell holds its row;
   - T72's checker and the byte scan's result per store, taken as inputs of their structural type (no `legs` module imports the byte scan; T101b's form), and the job's journal entry by reference;
   - no host path: a report writes `<eval root>`, `<node bin>` or leaves the field out.
2. **The claim regeneration** (Q9): T100e's `regenerateClaims` over LV-01's three committed reports and LV-03's two, written to `docs/build/reports/lv03-g0/` at T102g (to a per-test root here). `regenerateClaims` reads the leg reports of one directory (`regenerate-claims.ts:66–73`), so LV-01's three are copied byte-equal from `lv01-g0/reports/` into `lv03-g0/reports/` beside LV-03's two, a case pinning each copy's digest to its committed original. LV-01's `lv01-g0/` is never rewritten. REQ-SEC-238's cell joins T101d's `LV01_BINDINGS` (line 115). The report holds one cell per row of T102's deliverable 4, no row LV-03 did not run, and at most 114 of the 118 spine rows.
3. **AC9** (§3.7; the contract's AC9):
   - `sw_vers`' product version and build read at each job's start and end, and recorded in its report;
   - the LV-03 rows, which carry the macOS claim, held when a job ran on a build other than macOS 14.4 (23E214), or when the build changed within the leg;
   - HUMAN-H2's and HUMAN-H3's ticks read at the base: ticked, no `P` row; unticked (a fixture readout only), the `P` D-row's text withholding these live claims, for the close.
4. **The in-memory complete fixture case:** both LV-03 jobs (K = 1 and K = 4) at fixture, end to end, with every probe, condition, model-free cell, HOST cell and predicate of T102 to T102e, the leg reports and the claim regeneration in memory, on T44's recorded exchanges, egress denied, the census empty. T102g commits AC8's report through its command's fixture mode.
5. **The items a named cut moved here** (each with its contract's AC and mutant), in ruling 2 for T102's point 5 order: first T102e's seven HOST rows' predicate entries (the cascade from T102d), then T102g's real pre-flight file (the drafter's notes P2) only if room remains for its price, as the coordinator took them. If the pre-flight file lands here, it runs once, gated, under ADR-345's rules, started without Node's loader and refusing to start while `ANTHROPIC_API_KEY` is in its environment (T101e's deliverable 2a), and T102g re-runs it before `PAID-READY`.
6. **ADR-430:** the leg report's form per job, the claim regeneration's inputs and path, AC9's reading. It builds on ADR-397, ADR-398, ADR-399, ADR-411, ADR-413, ADR-415, ADR-421 and ADR-423 to ADR-429.

## Refusal codes (no new code; ruling 1, point 4)

The report and the claims use T100d's and T100e's landed refusals (`hand_edited` among them). If a reading needs a code no part registers, stop.

## Out of scope

- The cells and the predicates: T102a to T102e. The job's process, AC8's committed report, the paid runs and the committed reports: T102g.
- GATE-G1's readout: the operator's. The macOS support statement's tier: T120 (D-T46-6).

## Acceptance criteria

- [ ] AC1 — The leg report per job binds every cell to the build's artifact digest and the job's stores, lists the designed not-scorable cells by id and reason, holds a row on an unexpected not-scorable cell, and writes no host path. Mutants: a HOST cell with no gate run given (`host_unbound`); a gate run whose leg reads `LV-03`; an unexpected not-scorable cell read as designed; a host path in a report. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The claim regeneration over LV-01's three reports and LV-03's: one cell per row of deliverable 4, no row reported that LV-03 did not run, REQ-SEC-238 joined through T101d's binding, LV-01's committed reports byte-equal, at most 114 of 118 spine rows. Mutants: LV-01's reports rewritten; a row with no cell reported passed. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — AC9: a job on another build, or a build change between a job's start and end, holds the LV-03 rows; the build is recorded; ticked HUMAN rows open no `P` row, and an unticked fixture readout yields the `P` row's text. Mutants: the build check skipped; the end read skipped. *(deterministic · layer: engineered)*
- [ ] AC4 — The in-memory complete fixture case: both jobs end to end, every cell and predicate, the reports and claims in memory, egress denied, the census empty. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — ADR-430 is written. D-T102-1 takes its close note (met in part). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no row reported that the leg did not run; a pass needs a cell at its gate), **secrets** (no host path or secret in a report), **library of parts**, **reserved strings**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T102, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the SR-03 binding of every HOST cell (the model-free cells' at T102c's making) | AC1 | a HOST cell with no gate run given; a gate run whose leg reads `LV-03` |
  | a not-scorable cell is never a pass | AC1 | an unexpected not-scorable read as designed |
  | no pass without a cell at its gate; no row the leg did not run | AC2 | a row with no cell passed |
  | LV-01's committed evidence is never rewritten | AC2 | LV-01's reports rewritten |
  | the macOS claim held off the named build | AC3 | the build check skipped |

- **Host safety:** FIX.15's worker START, rule 5; no real-backend case, unless T102g's named cut moved the real pre-flight here (then it runs once, gated, under ADR-345's rules, refusing to start while the provider key is set, as T102g's contract gives it).
- **Points left to the worker:** `lv03Report`'s inputs; the fixture roots; how AC9's unticked fixture readout is made (a per-test copy).
- **Stop clauses:** a landed report or claim-report change; a write under `docs/build/reports/lv01-g0/`; a new code.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `lv03-evidence.ts`: the report and the claims | 90 | 65 | 527 | 450 |
  | AC9's reading | 35 | 30 | 221 | 189 |
  | the in-memory complete fixture case | 10 | 55 | 221 | 189 |
  | **Total** | 135 | 150 | 969 | 827 |

  - **Checkpoint:** after the leg report and the claim regeneration with AC1's and AC2's cases, measured; stop past 650 (priced about 527 at 3.4 to that point; AC9 and the fixture case about 442 after it), re-set at the re-anchor for each item a cut moves here. The named cut, which only the coordinator takes, moves AC3's unticked-readout case (about 20 raw, 68 at 3.4) to T102g. Each item another part's cut moves here adds its own price (the drafter's notes § 4).
  - **The cut order** (ruling 2 for T102, point 5): this part's room (about 431 at 3.4) goes first to the cascade from T102d and T102e: with T102e's named cut, about 320 raw (1,088 at 3.4), leaving about 312. P2's cut (T102g's pre-flight file, about 70 raw, 238 at 3.4) is taken at this insert only if room remains for its price: on that path about 390 raw (1,326 at 3.4). Else T102g keeps it, with its stop past 1,200 at `PAID-READY`. T102b's and T102c's cuts never land here.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-169, SD-170, SD-184, SD-185 (T100 to T100e), SD-186 (T72). **Owned:** none of T102's; ADR-430 records this insert's decisions.
- **Paid execution:** none.
