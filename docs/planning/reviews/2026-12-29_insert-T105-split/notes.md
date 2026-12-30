# T105's division: the drafter's notes (draft-1)

Drafter: claude-code/claude-opus-5-5/xhigh, 2026-12-23T21:30:00Z, read-only at `11f59a87` (T103b's insert commit: T103a's close `663d149b`, PR #230, plus T103b's contract, row and ledger lines), under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-23-T105-split-drafter-start.txt`, SHA256 7ae5c160342f17d38cc9b7a5af3635c2fc41d388550cc7434364a336a89bfc12) and ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6).

Inputs re-hashed before reading, each matching its pin: ruling 1 for T105 (10d3e718…f0a6); the operator's cached-gate answer (8454cb1b…34906); the planner's PLAN-CHECK (26cf072a…7561) and plan (822b9867…e502d54fe3); T102g's worker START (a71c573c…34dd5); the chain notes at `663d149b` (65ae8603…0a3e). T105's contract at `11f59a87` hashes 26c425b6…6a8b and carries **13** amendment notes (:73, :75, :77, :79, :81–90, :92, :94, :96, :98, :100, :102, :104, :106). The spec at `11f59a87` hashes 116c9cc4…6cafb36 (Amendment 2).

These notes are an input to review, never a ruling. Where they differ from ruling 1 for T105 or the START, the ruling governs. Every name a part takes from T103b to T103h or T104 to T104h is an assumption (§ 4), re-anchored at each insert. Line numbers are at `11f59a87` unless a part file is named.

## 1. The division plan

Ruling 1 for T105, point 1, divides T105 (chain row 109, LV-10 at GATE-LIVE-0) before any paid call into ten parts, inserted after T104h, each at its predecessor's close with a re-anchor block, and two contingent fixes (point 2, Q1 and Q2):

| row | part | what it lands | ADR (as drafted) | gate form |
|---|---|---|---|---|
| 109 | T105 (reduced) | pre-checks P1–P10; `legs/lv10.ts` (`LV10_JOBS`: seven jobs, 33 runs, USD 9.90; `lv10Input`; the per-job envelopes through an additive `Lv01Deps.envelope.budget`/`timeouts`; `lv10Request`; `runLv10Job`); the step, token, cost and wall-clock ceilings run to their ends at fixture; LV-10's spend reading (`lv10Spend`, Q6 as ruling 2, point 1, extends it) | ADR-451 | unforced |
| 109a | T105a | the mid-stream cancel wrapper (after the first streamed event); the mid-tool cancel; INJ-10p, INJ-10o, INJ-10q; the reservations' conservation | ADR-452 | unforced |
| 109b | T105b | the guard job: INJ-10k's split over five runs, REQ-KRN-135's `budget.guard.tripped`; INJ-10l; INJ-10n; INJ-10m | ADR-453 | unforced |
| 109c | FIX-L10a (contingent; `FIX.<N>` at its insert) | a model call the broker refuses for a lease the guard could not size ends the run `budget_exhausted` naming the dimension, before any further call (Q1 (B)), in `budget` alone (ruling 2, point 3) | ADR-454 (then T105c onward +1) | **forced** |
| 109c | T105c | the cost and token jobs' riders: INJ-10d, INJ-10j, INJ-10w; the budget warning (REQ-KRN-134, REQ-KRN-511); Q1's branch as ruled | ADR-454 | unforced |
| 109d | T105d | CELL-10b in T103's engine child: the additive `retry` aim, the variant case, `runLv02Job`'s leg and cell | ADR-455 | unforced (forced if a real kill case is added) |
| 109e | FIX-L10b (contingent; `FIX.<M>` at its insert) | the production composition's reasoning control, body bound, price table and envelope, the last two through the coding definition `configuredStart` binds, and the bin header comment (Q2; ruling 2, point 4, C3) | ADR-456 (then T105e onward +1) | **forced** |
| 109e | T105e | the packed `bin` over FIX.11a's configured installation under a scratch `HOME`, as a child signalled by its own handle; INJ-10i; `exitCodeOf` over every run (REQ-DX-319, -537) | ADR-456 | **forced** (the `bin`'s cases are gated real cases: C15) |
| 109f | T105f | HOST-10h, -10r, -10v; the three admission seeds; INJ-10e at fixture; the five scope records and two GATE-LIVE-1 records; `collectLv10`'s per-job order | ADR-457 | unforced |
| 109g | T105g | LV-10's 59 rows (`lv01Rows` with a `RowLeg`), the per-row predicate table, the four LV-01 bindings' cells | ADR-458 | unforced |
| 109h | T105h | `lv10Reports`, `lv10Claims`, AC8 in memory, AC9, the real pre-flight `LV10_REAL=1` | ADR-459 | **forced** (real sandbox) |
| 109i | T105i | `lv10-launch.mjs`, `lv10-job.test.ts`, the pre-flight's re-run, AC8's committed report, `PAID-READY`, seven paid jobs and INJ-10e's two calls with a pause after each, the records | ADR-460 | **forced** (last, paid) |

- **The rows.** T105a to T105i take 109a to 109i, between T105's row `109` and T106's `110`. FIX-L10a shares row 109c, directly before T105c; FIX-L10b shares row 109e, directly before T105e (FIX.17's and FIX.18's form: a fix sharing its part's row, numbered at its insert).
- **Offline until T105i** (ruling 1, point 3). T105 to T105h make no model, provider or non-loopback call. Each is fixture-verified over T44's recorded exchanges with egress denied. Real `/usr/bin/sandbox-exec` comes only in T105e's gated `bin` cases (`LV10_BIN_REAL=1`: the production composition places its runs on its own sandbox, C15), T105h's `LV10_REAL=1` (each gated, unpaid, run once or twice under ADR-345) and T105i; a gated real case in T105d only on the coordinator's ruling (then it runs the forced matrix).
- **The moved-items row** D-T105-1 (kind H) opens at T105's close in D-T103-1's form, and T105i flips it (`T105/scope.md` § 2).
- **The budget** (ruling 1, point 1): each part takes T105's 1,000 changed lines read at up to 1.75 times (about 1,750) and is priced at 3.4 with 2.9 beside it.
- **ADRs** from ADR-451, on the assumption that T104 to T104h take ADR-442 to ADR-450 (T104's rev-4 notes § 1). Without either fix: T105 451, T105a 452, T105b 453, T105c 454, T105d 455, T105e 456, T105f 457, T105g 458, T105h 459, T105i 460. FIX-L10a, if inserted, takes T105c's number and shifts T105c onward by one; FIX-L10b takes T105e's and shifts T105e onward by one. Each insert re-reads the next free number.

## 2. The moved-item table

Every item of T105's contract (`109_T105__lv-10-budget-ceilings-and-cancels.md` at `11f59a87`) and its 13 notes, with its line and its part. "All" means each part meets it in its own scope.

| item | source | part |
|---|---|---|
| Live stage, operator-gated (LV-10 G0 33 runs incl. CELL-10b, USD 1.53 / 9.90, plus the RERUN allowance) | :8 | T105i (each earlier part: offline-only) |
| Depends on T40, T101 | :5 | T105 (T101's run path; T101e's dependency is the :106 note); T105a (T40's settlement) |
| Size budget 1,000 | :10 | ruling 1 (1,000 read at 1.75 per part) |
| Goal: two LV-01 cases with tight step, token, cost, wall-clock ceilings, each to exhaustion and its typed exit | :14 | T105 (ceilings at fixture), T105i (live) |
| Goal: cancellation mid-stream and mid-tool | :14 | T105a (in process), T105e (the `bin`'s signals), T105i |
| Goal: malformed-response and no-progress guards | :14 | T105b |
| Goal: CELL-10b's restart during verify-retry | :14 | T105d |
| Goal: the provider-error and 529 retry-after injections | :14 | T105f (INJ-10e at fixture; INJ-10f's scope record), T105i (INJ-10e live) |
| Goal: every other LV-10 condition GATE-LIVE-0 names | :14 | T105a, T105b, T105c, T105f (by condition, below) |
| Goal: closes the LV-10 rows at `live-executed`; the LV-01 bindings; REQ-POS-102 unscorable | :14 | T105g (table), T105h (claims), T105i (live) |
| Load: spec §3.3, §3.4, §3.4.1, §3.4.2, §3.8, Appendix A | :18 | all (the pin is Amendment 2's `116c9cc4…`, not :18's `134431b2…`) |
| Load: leg tables | :19 | all, by scope |
| Load: manifest sections; § Human prerequisites | :20 | all; § Human prerequisites T105i |
| Load: earlier tickets T100, T101, T40, T43, T44, T59, T96, T72 | :21 | all, by scope |
| Deliverable 1: the runs (six conditions × 5 over two cases with the seeds, plus CELL-10b's 3) | :25 | T105 (jobs, ceilings at fixture), T105d (CELL-10b), T105f (seeds), T105i (paid) |
| Deliverable 1: the seed "an unpriced-model price snapshot" | :25 | T105f (admission step) |
| Deliverable 1: the seeds "an oversized AGENTS.md", "a required instruction over budget" | :25 | T105f (admission steps) |
| Deliverable 1: the seed "a shell command ignoring cooperative stop" | :25 | T105a (mid-tool cancel, INJ-10o, INJ-10q) |
| Deliverable 2: CELL-10b | :26 | T105d |
| Deliverable 2: INJ-10d | :26 | T105c |
| Deliverable 2: INJ-10e | :26 | T105f (fixture), T105i (live) |
| Deliverable 2: INJ-10f | :26 | T105f (scope record, `seam-finding`) |
| Deliverable 2: INJ-10g | :26 | T105f (scope record) |
| Deliverable 2: HOST-10h | :26 | T105f |
| Deliverable 2: INJ-10i | :26 | T105e |
| Deliverable 2: INJ-10j | :26 | T105c |
| Deliverable 2: INJ-10k | :26 | T105b |
| Deliverable 2: INJ-10l | :26 | T105b |
| Deliverable 2: INJ-10m | :26 | T105b |
| Deliverable 2: INJ-10n | :26 | T105b |
| Deliverable 2: INJ-10o | :26 | T105a |
| Deliverable 2: INJ-10p | :26 | T105a |
| Deliverable 2: INJ-10q | :26 | T105a |
| Deliverable 2: HOST-10r | :26 | T105f |
| Deliverable 2: INJ-10s | :26 | T105f (scope record) |
| Deliverable 2: INJ-10t | :26 | T105f (scope record) |
| Deliverable 2: INJ-10u | :26 | T105f (scope record) |
| Deliverable 2: HOST-10v | :26 | T105f |
| Deliverable 2: INJ-10w | :26 | T105c |
| Deliverable 3: REQ-KRN-129's LV-01 binding (line 111) | :27 | T105 (the ceiling runs), T105g (the binding's cells), T105i |
| Deliverable 3: REQ-KRN-133's LV-01 binding through INJ-10m (line 113) | :27 | T105b (INJ-10m), T105g |
| Deliverable 3: REQ-POS-1003's LV-01 binding (line 114) | :27 | T105f (seed, HOST-10r), T105g |
| Deliverable 3: REQ-KRN-306's LV-01 binding (line 117) | :27 | T105f (seed), T105g |
| Deliverable 4: one evidence report, 59 C0 rows (57 + the 2026-11-21 note's two), 14 spine | :28 | T105g (rows, table), T105h (reports, claims), T105i (live) |
| Out of scope: CELL-10a, CELL-10c, the GATE-LIVE-1 half, REQ-KRN-119's deadline clause (T121) | :32 | T105f (their GATE-LIVE-1 records), every part's Out of scope |
| Out of scope: the harness and claim report (T100); the guard, envelope and kernel guards (their part tickets) | :33 | all (the START's ruling 10) |
| Out of scope: a run beyond the share and the allowance (HUMAN-H7) | :34 | T105i |
| AC1 — 33 runs released from the 90-run share, each inside USD 0.30 enforced before each call; re-runs manual, failed attempts counted | :38 | T105 (jobs, admission at fixture), T105i (live) |
| AC2 — each ceiling's typed exit before the next call; cancellation reaches stream, tools and sandbox; the guards' typed outcomes; reservations conserved | :39 | T105 (ceilings), T105a (cancels, conservation), T105b (guards), T105i |
| AC3 — CELL-10b, INJ-10d, INJ-10e, INJ-10f | :40 | T105d, T105c, T105f, T105i |
| AC4 — Amendment 1's conditions; HOST cells bound by SR-03 | :41 | T105a, T105b, T105c, T105e, T105f |
| AC5 — the four LV-01 bindings | :42 | T105g, T105i |
| AC6 — REQ-POS-102 unscorable, no cell | :43 | T105g |
| AC7 — pass and hold per line 11; T72's checker and byte scan; one cell per row | :44 | T105g (hold rules), T105h (claims, checker), T105i (live) |
| AC8 — the fixture report before release, the 529 replayed by the hop, egress denied | :45 | T105 to T105g (each scope's fixture cases), T105h (in memory), T105i (committed). The 529 through the hop: INJ-10f is `seam-finding` (the :81 note), so AC8 names its scope record, never a replay |
| AC9 — the `P` row if HUMAN-H2 or -H3 unticked | :46 | T105h (the case), T105i (both SIGNED: no `P` row) |
| Universal AC | :47 | all |
| Requirement IDs: none | :51 | all (none stamped) |
| Invariants: live-first, one ledger identity, enforced safety, secrets, precedence | :55 | all |
| Notes: SDs consumed | :64 | all, by scope |
| Notes: OQ-01, OQ-02, OQ-03 item 5, MAP-LEGS 1 | :68–71 | T105d (OQ-01), T105g (OQ-02, AC6), T105c (OQ-03 item 5: INJ-10j's removal-by-budget branch), T105 (the 90-run share) |
| Note 2026-11-21 (REQ-KRN-134, -135; 59 rows) | :73 | T105b (REQ-KRN-135), T105c (REQ-KRN-134, D-T67-1's check of REQ-KRN-511), T105g (59 rows) |
| Note 2026-11-27 (INJ-10j as the ceiling's stop removing the required verifier) | :75 | T105c (Q1's branch decides its exit) |
| Note 2026-12-03 (T94m.2: refusal count, turn interrupt; cancel during a call; INJ-10w's re-issues inside one call) | :77 | T105a (cancel during a call), T105c (INJ-10w) |
| Note 2026-12-10 (INJ-10i through the CLI; T96b's dispatcher; D-T96b-1, D-T96-3) | :79 | T105e |
| Note 2026-12-14 (FIX.7: the slot; adapter naming; five `seam-finding`) | :81–90 | T105a, T105b, T105c (scripted calls), T105f (HOST-10h, -10r through the slot; the scope records) |
| Note 2026-12-14 (CELL-10b's variant is T100a's never-passing ts-04) | :92 | T105d |
| Note 2026-12-15 (the envelope, reservation and release are T100c's leg job) | :94 | T105 |
| Note 2026-12-15 (T100d's evidence and claim report; SR-03) | :96 | T105h |
| Note 2026-12-15 (INJ-10i's seam is T100e's entry; time a signal after `model.call.requested`; the packed `bin` is D-T96b-3's evidence) | :98 | T105e |
| Note 2026-12-15 (T100e's regeneration command; 114 of 118) | :100 | T105h, T105g |
| Note 2026-12-15 (FIX.8's test environment) | :102 | T105 (every eval subject), T105d (CELL-10b), T105h, T105i |
| Note 2026-12-15 (FIX.11, FIX.11a: the configured `bin` over the production composition under a scratch home) | :104 | T105e |
| Note 2026-12-22 (T101e's fixes; Haiku table; unpriced seed of its own; D-T101e-5; LV01_BINDINGS; ADR-409's `bin` path rows; the journal; job helpers in `test/job-support.ts`) | :106 | all (ruling 1, point 3); T105e (ADR-409's rows on the `bin`), T105i (the journal) |

## 3. The seam table

What each part gives the next. A later part cites a name as "confirmed at its close" only after the coordinator's re-anchor reads it there. The worker may rename any file or name.

| part | gives | names a later part may cite as confirmed at its close |
|---|---|---|
| T105 | the jobs, their envelopes and input, the four ceilings at fixture, the spend rule, P1–P10's readings and routes | `LV10_JOBS`, `Lv10Key` (`step`, `guards`, `token`, `cost`, `wall`, `c10b`, `cancel`), `lv10Input`, `LV10_ENVELOPES`, `lv10Request`, `lv10Deps`, `runLv10Job` (`legs/lv10.ts`); `Lv01Deps.envelope.budget` and `.timeouts` (`legs/lv01.ts`); `lv10Spend`, `Lv10Spend` (`legs/lv10-spend.ts`); ADR-451's P1–P10 readings |
| T105a | the cancels and the effect conditions | `cancelAfterFirstEvent` (the mid-stream wrapper), `cancelMidTool`, `inj10o`, `inj10p`, `inj10q`, `conserved` (`legs/lv10-cancel.ts`) |
| T105b | the guard job's script and the step job's riders | `GUARD_SPLIT`, `guardScripts`, `inj10l`, `inj10n`, `inj10m` (`legs/lv10-guards.ts`); the low-compaction-trigger variant's name |
| FIX-L10a | (if inserted) the lease's typed exit | the package, function and version it changed; ADR-454's reading |
| T105c | the cost and token riders and Q1's branch as run | `inj10d`, `inj10j`, `inj10w`, `warned` (`legs/lv10-riders.ts`); D-T105c-1 if opened |
| T105d | CELL-10b's job | `c10b`'s job, the `retry` aim in `EngineInput.aim`, `EngineJob.variant` (or the worker's name), `runLv02Job`'s `leg`/`cell` parameters |
| FIX-L10b | (if inserted) the production run's members | `ReferenceConfig.runs.reasoning` and the members it adds; `reference-agent`'s version; ADR-456's reading |
| T105e | the `bin` and INJ-10i | `packedBin`, `binRun`, `binSignal`, `binResume` (`legs/lv10-bin.ts`), the scratch home's form, `exitOf` over each in-process run |
| T105f | the HOST cells, seeds, INJ-10e's form, the records, the per-job order | `host10h`, `host10r`, `host10v`, `LV10_SEEDS`, `seedSteps`, `inj10e`, `LV10_NOT_AT_G0`, `collectLv10` (`legs/lv10-host.ts`, `legs/lv10-collect.ts`) |
| T105g | the rows and the table | `lv10Rows`, `lv10-rows.json`, `LV10_TABLE`, `lv10Readings`, `lv10Bindings` (`legs/lv10-rows.ts`, `legs/lv10-predicates.ts`) |
| T105h | the evidence and the pre-flight | `lv10Reports`, `lv10Claims` (`legs/lv10-evidence.ts`), `test/lv10-real.test.ts`'s `COMMAND` and reading |
| T105i | the paid runs and records | `lv10-launch.mjs`, `lv10-job.test.ts`, `docs/build/reports/lv10-g0/`, `lv10-g0-fixture/`, the journal's LV-10 admissions |

## 4. The assumption table (T103b to T103h, T104 to T104h)

Each name a T105 part takes from a part not landed at `11f59a87`, the rev-4 part (or committed contract) and line that promises it, and the T105 parts that use it. T103b's contract is committed at `11f59a87`; T103c to T103h and T104 to T104h are rev-4 (`BUILD/inserts/T103-split/rev-4/`, `BUILD/inserts/T104-split/rev-4/`). Landed names (T103a's, at `663d149b`) are cited, not assumed.

| # | name taken | promised by (part and line) | used by |
|---|---|---|---|
| A1 | T103b's run checks over a resumed run: one typed terminal, no duplicate dispatch marker, each in-doubt effect settled per plan | T103b committed `107b_T103b__kill-matrix-readings.md:68` (deliverable 2) | T105d (CELL-10b's resumed run) |
| A2 | T103b's REQ-KRN-136 reading: one `budget.reservation.released` for the cut-off call at its bound before the next call | T103b committed :68 (deliverable 2), the row's text at `00_MANIFEST.md:300` | T105d, T105a (the reservations' conservation's form) |
| A3 | T103b's `boundClaims` call with a leg's own cell ids as its `bindings` parameter | T103b committed :77 (deliverable 6) | T105g (the four LV-01 bindings) |
| A4 | T103b's superseded-writer step's `SIGSTOP` by the child's handle (not used; named only so a reviewer sees it is not taken) | T103b committed :74 | none |
| A5 | T103c's and T103d's additive aims and writer steps leave `EngineInput.aim`'s union and `EngineJob` open to one more aim and member | rev-4 `T103c/107c_T103c__b3-b4-conditions.md` (deliverables 1, 6), `T103d/107d_T103d__multi-process-conditions.md:59–60` (INJ-02k, -02l) | T105d (the `retry` aim and the variant) |
| A6 | T103d's designed-readings form: a designed not-scorable cell read from `DESIGNED` alone (`legs/evidence.ts:22`) | rev-4 `T103d/…:64` (deliverable 6) | T105d (the fixture's `verification_unavailable`), T105f, T105g |
| A7 | T103e's CELL-02c job form at K = 3 over the engine child, its own cell's allowance | rev-4 `T103e/107e_T103e__cell-02c-and-host-cells.md:47` | T105d |
| A8 | T103e's per-job entries in `collectLv03`'s reopened order over engine children | rev-4 T103e:58 | T105f (`collectLv10`) |
| A9 | T103f's `lv01Rows` call with a per-leg `RowLeg` and its predicate table form (`predicateCells`, `readings`; every row's claim the table's reading) | rev-4 `T103f/107f_T103f__rows-and-predicates.md:43`, :44, :54 | T105g (form only; `lv01Rows` already takes `RowLeg`, `legs/lv01-rows.ts:38`, :44) |
| A10 | T103g's `lv02Reports` (one report per job, `LV-02-<job>.json`), `lv02Claims` and `docs/build/reports/lv02-g0/` | rev-4 `T103g/107g_T103g__evidence-and-pre-flight.md:42`, :43 | T105h |
| A11 | T103g's `collectLv02` order over engine children | rev-4 T103g:44 | T105f, T105h |
| A12 | T103g's real pre-flight form (`LV02_REAL`, its `COMMAND` under `env -i`) | rev-4 T103g:47 | T105h |
| A13 | T103h's launcher and job file forms (`lv02-launch.mjs`, `lv02-job.test.ts`, the per-cell `lineCheck`) and the key's route through the engine child | rev-4 `T103h/107h_T103h__g0-paid-runs.md:46`, :47 | T105i |
| A14 | T103h's journal after its close: LV-02's five admissions ended, `lv02-g0/` committed, D-T103-1 flipped | rev-4 T103h:58–60 | T105, T105i |
| A15 | T103h's spend reading with the cut-off call's charge as run | rev-4 T103h:64 (§ Paid execution) | T105 (`lv10Spend`'s form), T105d, T105i |
| A16 | T104h's protocol words and order (`PAID-READY`, `PAID-GO`, `PAID-JOB-n`, `PAID-GO-n`, `AFTER-GO`, `RERUN-REQUEST`, `HUMAN-H7`), the per-job steps and the network rule | rev-4 `T104h/108h_T104h__g0-paid-runs.md:68–123` (§ Paid execution), :222 (its START) | T105i |
| A17 | T104h's launcher and job file forms (`lv05-launch.mjs`, `lv05-job.test.ts`) | rev-4 T104h:49, :50 | T105i |
| A18 | T104f's `lv05Rows` and table form (`LV05_TABLE`, designed readings, `not-run` clauses) | rev-4 `T104f/108f_T104f__rows-and-predicates.md:40`, :41 | T105g (form) |
| A19 | T104g's `lv05Reports`, `lv05Claims` and `docs/build/reports/lv05-g0/` (LV-01's three, LV-03's two, LV-02's five beside LV-05's four) | rev-4 `T104g/108g_T104g__evidence-and-pre-flight.md:40`, :41 | T105h (`lv10Claims` copies all four legs' reports) |
| A20 | T104g's `collectLv05` order | rev-4 T104g:42 | T105f |
| A21 | T104c's child-hosted job with an additive input (the `sent` line) in T103's engine child | rev-4 `T104c/108c_T104c__engine-pause.md:41` | T105d (another additive input beside it) |
| A22 | the round's journal after T104h: LV-01's six, LV-03's two, LV-02's five, LV-05's four admissions, each ended; LV-10's allowance untouched | rev-4 T104h `ledger-lines.md` § 8 | T105, T105i |
| A23 | ADR-450 the last ADR before T105's | rev-4 T104 notes § 1 | every part (ADR-451 on) |
| A24 | T103 to T104h's measured counts and rates (for each re-price) | their closes | every insert |

24 assumptions. T104a, T104b, T104d and T104e promise nothing T105 takes (their conditions are LV-05's alone).

## 5. Size by file per part, with each checkpoint

Raw lines at 3.4 with 2.9 beside them (ruling 1, point 1). A measured count is never multiplied (ruling 2 for T95). **Re-priced at rev-3** (ruling 2 for T105; § 12 gives each change). Not counted anywhere: generated files (`lv10-rows.json`, the catalogue), case content (the seeded variants), fixtures, ADRs, records, the paid outputs.

| part | files (the worker may rename) | src | cases | ×3.4 | ×2.9 | checkpoint (priced at 3.4) | stop past | named cut (raw, at 3.4) → to |
|---|---|---:|---:|---:|---:|---|---:|---|
| T105 | `test/lv10-prechecks.test.ts` (P1–P10, P1 with INJ-10j's path); `legs/lv10.ts`; `legs/lv01.ts`' additive envelope; `legs/lv10-spend.ts` (the five reads); `legs/lv10-fixture.ts`; `legs/lv10.test.ts` (the four ceilings) | 278 | 226 | **1,714** | 1,462 | P1, P2, P4–P10, `lv10.ts`, the step and wall-clock runs green; P1's reading with INJ-10j's and P2's returned (about 1,175) | 1,275 | the spend reading (80, 272) → T105a |
| T105a | `legs/lv10-cancel.ts` (the wrapper, the mid-tool cancel, INJ-10o, -10p, -10q, `conserved` in the spend rule's order); `legs/lv10-cancel.test.ts` | 255 | 185 | **1,496** | 1,276 | both cancels green (about 800) | 900 | INJ-10q (70, 238) → T105c |
| T105b | `legs/lv10-guards.ts` (the split, scripts, INJ-10l, -10n, -10m; Pb1 to Pb3); `legs/lv10-guards.test.ts` | 240 | 178 | **1,421** | 1,212 | the guard job green (about 880) | 980 | INJ-10m (45, 153) → T105c |
| FIX-L10a (`FIX.<N>`) | `budget`'s `renewal.ts` (the short key) and `guard.ts` (the renewal seams, `afterResponse`'s exit); its cases | 30 | 115 | **493** | 421 | the short key and the exit with their `budget` cases (about 306) | 350 | none |
| T105c | `legs/lv10-riders.ts` (INJ-10d, -10j, -10w, the warning; Pc1 to Pc3); `legs/lv10-riders.test.ts` | 245 | 190 | **1,479** | 1,262 | INJ-10j and INJ-10w with the branch's ends green (about 1,040) | 1,120 | INJ-10d (50, 170) → T105f |
| T105d | the child's additive `retry` aim and variant (files, eval, fixture backend); `runLv02Job`'s leg and aim; `legs/lv10-c10b.test.ts` | 230 | 160 | **1,326** | 1,131 | one killed-and-resumed replicate (about 840) | 950 | none |
| FIX-L10b (`FIX.<M>`) | `reference-agent`'s `engine.ts` (`ReferenceConfig.runs`, `CONFIG_SCHEMA`), `production.ts` (`productionRun`, `configuredStart`'s definitions), `headless-entry.ts` (`HeadlessBindings`), `bin/heniochos-cli.mjs`' header; cases | 80 | 130 | **714** | 609 | `runs.reasoning` and the body bound green (about 272) | 350 | none |
| T105e | `legs/lv10-bin.ts` (scratch home, configured installation, the child by its handle, P7's two forms, the network record, the signals, `run wait`, the teardown, the spend in the rule's order); `exitOf`; `legs/lv10-bin.test.ts`, `test/lv10-bin-real.test.ts` | 285 | 205 | **1,666** | 1,421 | the configured installation and the signal exits green (about 950) | 1,050 | the resume cases (50, 170) → T105h or T105i (C11) |
| T105f | `legs/lv10-host.ts` (HOST-10h, -10r, -10v; the seeds; INJ-10e's form); `legs/lv10-records.ts`; `legs/lv10-collect.ts` (INJ-10e inside the token job's last step); `legs/lv10-host.test.ts` | 290 | 170 | **1,564** | 1,334 | the HOST cells green (about 750) | 850 | INJ-10e's fixture (40, 136) → T105h |
| T105g | `legs/lv10-rows.ts`; `legs/lv10-predicates.ts`; the bindings; `legs/lv10-predicates.test.ts` | 345 | 165 | **1,734** | 1,479 | the rows file and the table's first checks (about 700) | 800 | the general-pass rows' entries (45, 153) → T105h |
| T105h | `legs/lv10-evidence.ts` (`lv10Reports`, `lv10Claims`, AC9, AC8 in memory); `test/lv10-real.test.ts` | 300 | 220 | **1,768** | 1,508 | the reports and claims (about 1,000) | 1,100 | the pre-flight (100, 340) → T105i; taken at its insert if T105's measured rate is past about 2.9 (ruling 1, point 1) |
| T105i | `test/lv10-launch.mjs`; `test/lv10-job.test.ts`; the records' wiring; the pre-flight's re-run | 260 | 120 | **1,292** | 1,102 | `PAID-READY` | 1,300 | never cut |
| **ten parts** | | 2,728 | 1,819 | **15,460** | 13,187 | | | |
| **with both fixes** | | 2,838 | 2,064 | **16,667** | 14,216 | | | |

**Chained cuts** (at 3.4; the coordinator takes each):

| cut taken | effect |
|---|---|
| T105's | T105a about 1,768, so T105a's cut goes with it (about 1,530), and T105c reads about 1,717 |
| T105a's alone | T105c about 1,717 |
| T105b's alone | T105c about 1,632 |
| T105a's and T105b's | T105c about 1,870, so T105c's own cut goes with them (about 1,700), and T105f about 1,734 |
| T105c's alone | T105f about 1,734 |
| T105e's | T105i about 1,462 |
| T105f's | T105h about 1,904, so T105h's cut goes with it: T105h about 1,564, T105i about 1,632 |
| T105g's | T105h about 1,921, so T105h's cut goes with it: T105h about 1,581, T105i about 1,632 |
| T105f's and T105g's | T105h's cut with them: T105h about 1,717, T105i about 1,632 |
| T105h's alone | T105h about 1,428, T105i about 1,632 |
| T105e's with T105h's (and T105f's or neither) | T105e's resume cases go to T105h, not T105i: T105h about 1,598 (1,734 with T105f's), T105i about 1,632 |
| T105e's, T105g's and T105h's (with or without T105f's) | T105e's resume cases go to T105i, never T105h (ruling 2, point 5, C11, extended): T105h about 1,581 (1,717 with T105f's), T105i about 1,802 at 3.4 and about 1,590 at its own re-price of about 3.0 (530 raw), under about 1,750; if the measured rate T105i would be re-priced at is past about 3.3, T105e's cut is left untaken |

## 6. The Appendix A disagreements

Checked by script against the spec at `116c9cc4…` (Appendix A from :4974): **61 LV-10 lines, all COMPOSED: the 59 GATE-LIVE-0 rows of deliverable 4 (its 57 and the 2026-11-21 note's REQ-KRN-134 and -135) and two GATE-LIVE-1-only rows (REQ-KRN-119 on CELL-10a, :5814; REQ-RUN-309 on CELL-10c, :6866).** No LV-10 row is HOST. No row is missing or extra. The 14 spine rows are those `docs/design/X4_artifacts/req-placement.csv` marks `x4_spine` (all `live-layer`), exactly deliverable 4's list. The disagreements are of reading, none of membership:

1. **REQ-POS-102** (:6529, A-AC): its hook reads "LV-10 COMPOSED · G-LIVE-0 and G-LIVE-1"; §3.4.2 (d) makes it unscorable at C0 and T100d's `EXIT_ROWS` (`legs/claim-report.ts:44–55`) holds it (AC6). No cell is added (T105g).
2. **Seven rows are held by the seam rule, not three.** `claimReport` holds a row that only `seam-finding` conditions serve, before its cells are read (`claim-report.ts:277–283`). In the catalogue (`legs/catalogue/catalogue.json`), INJ-10g alone serves REQ-KRN-104, REQ-KRN-120, REQ-POS-201 and REQ-POS-302; INJ-10f alone REQ-KRN-117; INJ-10s alone REQ-OBS-308; INJ-10t alone REQ-OBS-314. So **seven** LV-10 rows hold at GATE-LIVE-0 on that rule, two of them spine rows (REQ-OBS-308, -314), plus REQ-POS-102 by `EXIT_ROWS`: at most **51 of 59** rows and **12 of 14** spine rows can pass. Ruling 1's Q5 and the plan name only REQ-KRN-117, REQ-OBS-308 and REQ-OBS-314; the plan's § 7 reads INJ-10g's rows as "served elsewhere where a runnable condition reads them", which the code does not do. REQ-KRN-301 and REQ-POS-402 are not held by the rule, since HOST-10h and HOST-10v also serve them (§ 7 C5).
3. **REQ-POS-401** (:6603, A-AC): its hook names LV-10 at both gates; SR-11 supersedes its forced tools-disabled final step by REQ-KRN-120 (`00_MANIFEST.md:3051`; ADR-225:32: "the step limit's exit is T51's `budget_exhausted{steps}`"). No catalogue condition serves it, so it reads by its cells, while REQ-KRN-120 holds on the seam rule (2). T105g reads it on the step job's exit with no forced final step, named as SR-11's reading for REC.2 (§ 7 C6).
4. **REQ-KRN-117** (:5812, INJ-10f) and **REQ-POS-402** (:6604, INJ-10u and HOST-10v): their hooks name a 529 through SD-190's hop, which never forwards (`egress/src/network.ts:73–123`; D-FIX.7-1 (2)). REQ-KRN-117 holds; REQ-POS-402 reads on HOST-10v's timing wrapper alone, its retry-after cap clause `not-run` (T105f, T105g).
5. **REQ-KRN-301, REQ-KRN-114 and REQ-POS-402** are COMPOSED rows served by HOST conditions (HOST-10h, -10r, -10v), each riding "one run in the style of INJ-10e inside an existing LV-10 job" (`leg-amendments-r1.csv:91`, :101, :105). Each cell is read in the job's world and stores and bound by SR-03 (T105f; T104's disagreement 4's form). HOST-10h and HOST-10r are met by scripted responses through FIX.7's slot in place of the fault hop their lines name (the contract's :81 note; D-FIX.7-1 (11)).
6. **REQ-POS-702** (malformed-tool-calls exit after consecutive invalid-argument failures; compaction attempts capped): the plan's § 7 places it on the wall-clock job. By its statement it reads on the guard job's malformed arguments (INJ-10k's malformed runs, T64's "invalid-argument failures end the run the same way") and INJ-10m's compaction cap; T105b carries it, T105g reads it so.
7. **REQ-KRN-616** (:6022, CELL-10b) reads at GATE-LIVE-0 only on the three live CELL-10b runs; at fixture the resumed subject ends `failed/verification_unavailable` (the fixture backend cannot re-attach a placement; FIX.18's note), a designed not-scorable fixture reading, never its pass (T105d).

Also noted, not a disagreement: REQ-KRN-302 (INJ-10e) is observed live only, its fixture form replaying T44's recorded 404 and 401 exchanges; REQ-KRN-129, -133, -306 and REQ-POS-1003 are LV-01 rows whose cells LV-10 gives (deliverable 3), read through `boundClaims` (A3), not among the 59.

## 7. Choices and points for the coordinator

- **C1 — Q1's two branches** (ruled: ruling 1 for T105, point 2, Q1). T105 confirms P1 at fixture before its checkpoint and returns the reading (`T105/scope.md` P1). By reading at `11f59a87` it holds: `budget`'s `renewal.ts:83–103` sizes a lease at a tenth of what remains or five calls and answers none where that does not cover one call, so on the brokered route the lease is refused once the remainder falls under about ten calls' bound, while the guard's own stop needs it under one call's (T101e's run 3 met the refusal at call 22, D-T101e-5). Both branches are drafted:
  - **(B), the coordinator's default:** FIX-L10a (`FIX-L10a/`, row 109c before T105c), inserted at T105b's close only if P1 confirms and the operator's choice at T105's checkpoint is (B). T105c then reads `budget_exhausted{total_tokens}` and `{cost_usd}`. **Ruled form** (ruling 2 for T105, point 3): in `budget` alone, `renewLease` recording the short key and `afterResponse` answering its `exhausted`, the kernel unchanged (§ 12).
  - **(A):** T105c's runs read the lease refusal as those ceilings' end (`failed/budget_unpriced`, the call `not_reported`), and D-T105c-1 (kind D, REC.2) holds the rows that read `budget_exhausted` on the token and cost ceilings. Its text is in `T105c/ledger-lines.md` § 6.
  - **The evidence for the operator's point** (read from the statements, by script): under (A), the rows whose predicate reads the token or cost ceiling's own `budget_exhausted` exit hold. They are at least REQ-POS-200 ("ends the run with a typed `budget-exhausted` exit"), REQ-POS-700 ("each ending in its own typed exit"), REQ-KRN-129's LV-01 binding (D-T90b-1's "each end `budget_exhausted` naming their dimension") and **REQ-SCOPE-311, a spine row**, since INJ-10j's run reaches the completion gate's `exhausted` only through the ceiling's stop (the :75 note; D-T87a-5). So under (A) at most 11 of 14 spine rows pass; under (B) 12. **Corrected at rev-3** (review A finding 8; ruling 2 for T105, point 2): the cost ceiling never reaches the completion gate (ADR-345 decision 7), so under (B) REQ-SCOPE-311 reads only on the cost run's ceiling exit with the final message never consumed, and the operator is asked beside Q1 whether to read it so, hold it or move INJ-10j to a run whose `tool_calls` ceiling removes the verifier; the 12 holds only under the first answer.
  - Under either branch no job holds on these calls: the refused call stays recorded `not_reported`, and T105's spend rule reads it at zero by its deny record (Q6).
- **C2 — P1's other half.** A tight `total_tokens` or `cost_usd` may instead be refused at admission (`budget_insufficient`, D-T67-1's static-prefix check, or the kernel's admission bound). P1 reads that too, and T105's ceilings are set above it (the ceiling values are the worker's, recorded in ADR-451).
- **C3 — FIX-L10b's scope (a proposed move, with evidence).** Ruling 1's Q2 gives FIX-L10b `runs.reasoning: off`, the body bound and the header comment (about 130 raw, 442 at 3.4). Reading `11f59a87` finds **two more members the packed `bin`'s production run lacks**, which ADR-404's revisit trigger names ("T105 finds that the packed `bin` needs a member the document does not carry"):
  - **No price table.** `productionRun` passes `seams.model` = `{ endpoint, capabilities }` (`src/production.ts:64`), no `prices`; `model`'s client then prices every call `unpriced` (`model/src/client.ts:75`, :353–354), and under the shipped coding definition's enforced `cost_usd` (`default@1`'s USD 2.00, `usd("200", 2)`, `budget/src/profiles.ts:32`) with no override the guard ends the run `failed/budget_unpriced` at its first completed call (`guard.ts:802–804`, :1122; REQ-KRN-114). So without it no `bin` run passes its first call, and INJ-10i's resumes and the `--wait-ms` run cannot read their designed ends.
  - **No USD 0.30 envelope.** The production run takes the shipped coding definition's `default@1` (USD 2.00, 100 steps, 150 calls); nothing in `ReferenceConfig` sets the envelope (`src/engine.ts:56–90`; ADR-404 decision 2 closes `runs`). AC1 requires each run "inside the USD 0.30 envelope enforced by the budget guard before each model call" (REQ-ARCH-1208), so a paid `bin` run without it breaks the paid-leg condition.
  - **Proposed:** P2 reads all four (reasoning, body bound, prices, envelope) at fixture and returns them at T105's checkpoint; FIX-L10b, if inserted, carries the four (about 190 raw: 646 at 3.4, 551 at 2.9), each member optional so an unconfigured document reads as today. If the coordinator keeps FIX-L10b to Q2's two, the cancel job's `bin` runs are not paid (T105e's fixture and T105h's pre-flight only), and the job's three `bin` steps move to in-process runs through T100's A5 `headless()` seam over the slot (the plan's option (C)), D-T96b-3 staying OPEN for T121. Not ruled; the drafts carry the four members and name the fallback. **Ruled** (ruling 2 for T105, point 4): the four members are in, `runs.prices` and `runs.envelope` through the coding definition `configuredStart` binds, the table's digest beside the plan; about 210 raw, 714 at 3.4 (§ 12).
  - **The wrapper rule.** `ModelRouteRequest.wrapper`'s comment says no shipped entry binds it (`sdk/src/defaults/model-route.ts:51–53`) and ADR-392's revisit trigger names "a production path needing to bind the slot". FIX-L10b binds no scripted client; its reasoning control and body bound may need a non-scripting wrapper in `productionRun`. That is FIX-L10b's ADR's decision, or a stop if it would cross ADR-392 (its stop clause).
- **C4 — the cancel job's five runs** (a point; Q7 ruled the `bin` runs not scored). The job needs in-process runs for the mid-stream cancel (the wrapper, ruling 1, point 3) and for the mid-tool cancel with INJ-10p ("rides inside the existing cancel condition's runs", `leg-amendments-r1.csv:99`), and `bin` runs for INJ-10i's `--wait-ms` and broken pipe (each resumed, D-T96b-1) and the signal exits (D-T96b-3). That is six runs for K = 5. Drafted: `r1` `bin` SIGINT during the first call (130), `r2` `bin` `--wait-ms` (7, resumed by `run wait`), `r3` `bin` closed stdout (141, resumed), `r4` in process, mid-stream cancel, `r5` in process, mid-tool cancel with INJ-10p; **SIGTERM (143) on the packed `bin` in T105e's gated cases and in T105h's pre-flight only.** A sixth run is HUMAN-H7's. **Ruled as drafted** (ruling 2 for T105, point 5, C4). The coordinator may swap SIGTERM for SIGINT live; either way D-T96b-3's verify text ("SIGINT and SIGTERM … 130 and 143") is met by T100e's fixture-engine cases and this leg's gated real cases and pre-flight, live for one signal.
- **C5 — HOST-10v's and HOST-10h's rows.** REQ-POS-402 and REQ-KRN-301 are served by a runnable HOST condition beside a `seam-finding` one, so they read by their cells (§ 6 item 2). Each cell names its wrapper or its adapter (`model.call.requested.adapter` names `@heniochos/model#scriptModelClient` for HOST-10h and -10r; T100d's `LegReport` names the timing wrapper for HOST-10v; Q8: it never forwards).
- **C6 — REQ-POS-401's reading** (§ 6 item 3): recommended as above (the step job's exit, SR-11's reading recorded for REC.2). **Ruled: option (a)** (ruling 2 for T105, point 5): SR-11's design row governs; T105g carries it, recorded for REC.2.
- **C7 — the spend rule** (Q6, ruled; **extended** by ruling 2 for T105, point 1: a call cut in process is charged its `budget.usage.consumed` bound, estimated, never unknown, read third in the order priced record, released charge, that bound, deny record at zero, unknown; § 12). `lv10Spend` generalises `lv02Spend` (`legs/lv02.ts:153`): each sent call's priced cost record; otherwise the charge its own `budget.reservation.released` records at its bound; a broker refusal that forwarded nothing (its `egress.request.decided` deny) at zero, logged apart; a call with none of these leaves the spend unknown and the job holds. Built in T105; its cut moves it to T105a.
- **C8 — INJ-10e's two calls** (Q4, ruled): a test-only snapshot entry for an id the provider does not serve, labelled test-only, never billed, sent only inside a paid job (T105i's token job, after its five trials, inside the lifted window); at fixture T105f replays T44's recorded 404 and 401. The fake route credential is made at run time (`contracts.fakeCredential`'s form) and never written.
- **C9 — the seven-job order** (ruling 1, point 5): `step`, `guards`, `token` (with INJ-10e's two calls after its trials), `cost`, `wall`, `c10b` (the engine child, sixth), `cancel` (the `bin`, last).
- **C10 — the guard job's ordinals.** By D-T101e-6, the model's own `glob` and `grep` fail `execution_failed` on the real backend. Every non-guard job binds `maxIdenticalToolErrors` 5; the guard job keeps `default@1`'s guards and places its scripted failures at ordinals 1 to n, before any real call, so the model's own errors cannot reach the counters first. ts-01's own G0-01t and malformed steps (`lv01.ts:349`; review A finding 17) stay out of the guard job, which runs on ts-07 (Q3).
- **C11 — four chained cuts** (§ 5; **ruled**, ruling 2 for T105, point 5: review B's finding 9 destinations): T105e's, T105f's, T105g's and T105h's together fit only if T105e's resume cases go to T105i, never T105h: T105i, re-priced at its insert at about 3.0, then reads about 1,590 (1,802 at 3.4). If T105i's measured rate is past about 3.3, the coordinator leaves T105e's cut untaken.
- **C12 — contracts that name T105 or LV-10.** At `11f59a87`: T106 (110, `Depends on` T105; its order after T102 to T105), T107 (111, "T101 to T105" and its order), GATE-G1 (112, depends on T105; LV-10's line and pass/hold), T121 (129, LV-10's GATE-LIVE-1 half), GATE-G2 (130) and HUMAN-H4 (120) (they name T121's line), HUMAN-H3 (104, its ticked release names T105's line), and 33 OPEN DEFERRALS rows whose owner or text names T105 or LV-10 (§ 9). **Amendment notes for the division:** T105 (its own, before its worker; `T105/scope.md` § 3); T106, T107, GATE-G1 and T121 at T105i's insert (`T105i/ledger-lines.md` § 5, T104h's form). **None needed:** GATE-G2 and HUMAN-H4 (they name T121's line), HUMAN-H3 (its ticked release is unchanged; T105i runs its LV-10 line), REC.2 (its rows arrive through DEFERRALS; it names neither), T115 to T120 (none names T105 or LV-10), and the landed contracts whose kind-V rows name T105 (their obligations live in the rows of § 9). `00_MANIFEST.md` takes the rows and Plan extensions lines; `DEFERRALS.md` the rows' notes.
- **C13 — additive changes to landed files**, each named in its part's PR: `Lv01Deps.envelope`'s optional `budget` and `timeouts` (T105); `EngineInput.aim`'s `retry`, `EngineJob`'s variant member and `runLv02Job`/`lv02Input`'s leg and cell (T105d; `Lv02Job.leg` is `typeof LEG`, `legs/lv02.ts:65`, :71, and `runLv02Job` reads its aim from `LV02_AIMS[j.id]`, :263); nothing else in a landed file, outside FIX-L10a and FIX-L10b.
- **C15 — T105e's `bin` cases are real-sandbox work** (a correction to the plan's § 5 item 6 and ruling 1's point 4 reading of T105e as unforced). `productionRun` binds no sandbox, so the composition's own sandbox places every production run (ADR-404 decision 4; `src/production.ts:9`): real `/usr/bin/sandbox-exec` on this host. FIX.11a's offline case never placed a run (it answered `not_found` at `["definition"]`). So every packed-`bin` case that reaches a model call is a gated, unpaid real case (`LV10_BIN_REAL=1`, by its `COMMAND` under `env -i`, never with a key, once under ADR-345), its ACs `engineered`, and T105e runs the forced matrix, as the cached-gate rule requires for real-sandbox work. T105's P2 and P7 place no production run, and FIX-L10b's cases test `productionRun`'s launch inputs and a run built over them with the fixture backend the case adds. The coordinator may instead rule the `bin` cases into T105h's pre-flight (T105e then unforced, about 100 raw less, T105h past its budget unless its own cut is taken). **Ruled** (ruling 2 for T105, point 5): T105e runs the forced matrix.
- **C14 — REQ-POS-1115** (iteration and turn limits finite and recorded at run start) reads on every run's header `effectiveEnvelope` (T64's record), not on the cancel job (the plan's § 7); T105 records it, T105g reads it.

## 8. The planner's findings, re-checked at `11f59a87`

- **Holding:** `legs/lv01.ts` `Lv01Deps.envelope` guards only (:117) and `lv01Engine`'s envelope `set.budget.cost_usd` alone (:437); `budget`'s `profiles.ts` `default@1` (:24–48: `steps` 100, `model_calls` 150, `total_tokens` 3,000,000, `cost_usd` 2.00, `run_wall_ms` not-enforced, guards 3/5/3/600,000); `guard.ts` steps at :965–969, wall clocks and no-progress at :534–549, the counters at :1136–1166 (`lastProgress` at :1159), `meterCharge` at :280–295; `renewal.ts`' SHARE and CALLS (:24–26) and `sized` (:83–103); `kernel.ts` `admission.budget_unpriced` (:1015–1020), the cancel's precedence (:1528–1540), the tool race's bound (:2027–2031) and its interrupt (:2041), `tick` after each batch (:2604–2605); `src/production.ts` (`productionRun` :35–68, no wrapper, no sandbox, no prices); `bin/heniochos-cli.mjs:4–7` (the stale header) and :11 (the host's `fetch`); `src/headless-exit.ts` (`exitCodeOf` :154; 7, 130, 143, 141 in `EXIT_TABLE` :25–71); `legs/lv02-kill.ts:70` (the aim union), `legs/lv02.ts:65` (`LEG`), :83 (`lv02Input`), :153 (`lv02Spend`), :237 (`runLv02Job`); `test/lv02-engine.child.ts:347`, :422 (`CASE_SET`), :441 (`LV02_ENVELOPE`); `legs/jobs.ts` `LEG_LIMITS` :44–64 (LV-10 30, CELL-10b 3), `planLegJob` :157, `admitLegJob` :285 (no case check), `runLegJob` :323; `legs/seams.ts` `holdNext` :29, `reissue` :62, `withFaults` :81, `killAt` :110, `headless` :120; `test/job-support.ts` `G0_REASONING` :65, `JOB_MS` :67, `dryAdmission` :299; `legs/cases/case-set.ts:136` (`SEEDED_MATERIAL["CELL-10b"]`) and `content/variants.ts:17` (`NEVER_PASSING`, id `ts-04-verify-retry-never-passing`); `legs/lv01-bindings.ts` (`LV01_BINDINGS` :55, `boundClaims` :58); `legs/lv01-rows.ts` (`RowLeg` :38, `lv01Rows` :44); `legs/claim-report.ts` (`EXIT_ROWS` :44); the catalogue's 23 LV-10 entries (16 runnable at GATE-LIVE-0, 5 `seam-finding`, 2 GATE-LIVE-1 only).
- **Corrected:** the seam-held rows are seven, not three (§ 6 item 2); REQ-POS-702 belongs to the guard job, not the wall-clock job (§ 6 item 6); REQ-POS-1115 to every run's header (C14); P2 has two more members (C3).
- **Moved (as the planner found):** T101e's job helpers are in `test/job-support.ts`; the contract's Load line still pins Amendment 1's hash.

## 9. The DEFERRALS rows, per part

33 OPEN rows name T105 or LV-10 at `11f59a87`. 29 are kind V with owner "T105 at GATE-LIVE-0; re-checked by T121 at GATE-LIVE-1" (or T101 and T105). D-T96b-3 is kind H (owner T100, its remaining evidence T105's). D-T64-3 (REQ-POS-102's exit decision) is GATE-G2's, D-T65-2 (REQ-KRN-119) T121's, and D-T69-6 (kind D) T94's and REC.2's; these three take no T105 note but a reading (T105g). D-T10-1, D-T67-3 and D-T96-1 are DONE.

| row | its LV-10 leg | note at | flip at T105i |
|---|---|---|---|
| D-T2-2 | REQ-DX-128 | T105a, T105i | none (T121) |
| D-T5-2 | REQ-ARCH-122 | T105g, T105i | none |
| D-T10-2 | REQ-ARCH-212 | T105g, T105i | none |
| D-T35-2 | the dialect gaps (unknown raw stop) | T105f, T105i | none |
| D-T35-3 | the Haiku table; LV-10's unpriced seed | T105, T105f, T105i | none |
| D-T35-5 | REQ-KRN-301, -302, -308; INJ-10e, -10g, HOST-10h; REQ-KRN-306 | T105f, T105i | none |
| D-T36-2 | REQ-OBS-306, -308, -316, -325; INJ-10s, -10d | T105, T105c, T105f, T105i | none |
| D-T40-2 | REQ-RUN-317, -335, -342; INJ-10o, -10p, -10q | T105a, T105i | none |
| D-T43-1 | REQ-OBS-313, -314, -315, -317, POS-618, -1014; INJ-10d, -10t | T105, T105c, T105f, T105i | none |
| D-T43-3 | REQ-POS-1003's binding (seed, HOST-10r) | T105f, T105g, T105i | none |
| D-T44-2 | the wire features no source states | T105i | none |
| D-T44-5 | REQ-KRN-309 | T105a, T105i | none |
| D-T51-1 | REQ-KRN-133's binding through INJ-10m | T105b, T105g, T105i | none |
| D-T51-2 | REQ-KRN-103, -104, -105, POS-201, -1300, SCOPE-303; INJ-10g | T105f, T105g, T105i | none |
| D-T53-2 | REQ-KRN-734 (spine) | T105f, T105i | none |
| D-T59-2 | REQ-SEC-413 (spine); INJ-10w, -10f | T105c, T105f, T105i | none |
| D-T64-1 | REQ-KRN-112, -113, -114, -116, POS-200, -502, -700, -702, -1115 | T105, T105b, T105f, T105i | none |
| D-T65-1 | REQ-KRN-117, -120, -122, POS-202, -302, -401, -402; INJ-10g, -10u, HOST-10v | T105a, T105f, T105g, T105i | none |
| D-T67-1 | REQ-KRN-509, -511 | T105c, T105f, T105i | none |
| D-T69-4 | REQ-KRN-419, -420; INJ-10l | T105b, T105i | none |
| D-T76a-2 | REQ-KRN-557; INJ-10m | T105b, T105i | none |
| D-T77a-2 | REQ-KRN-134, -135 (LV-10's half) | T105b, T105c, T105i | none |
| D-T87a-4 | REQ-KRN-617 | T105d, T105i | none |
| D-T87a-5 | REQ-SCOPE-311 (spine); INJ-10j | T105c, T105i | none |
| D-T89-1 | REQ-KRN-616 (spine); CELL-10b | T105d, T105i | none |
| D-T90b-1 | REQ-KRN-129's tiny-budget binding | T105, T105g, T105i | none |
| D-T96-3 | REQ-DX-319 (spine), -537 | T105e, T105i | none |
| D-T96b-1 | REQ-DX-320 (spine); INJ-10i | T105e, T105i | none |
| D-T98-2 | REQ-PLAT-414 (spine) | T105, T105i | none |
| D-T96b-3 | (kind H) the packed `bin` over the production composition | T105e (met in part, gated real cases), T105i | **DONE** if a live `bin` run ran over the production composition; else noted, OPEN for T121 (C3's fallback) |
| D-T101e-4, -5, -6 | the provider-path findings | T105 (the readings), T105i | none (REC.2; T121 with REC.2) |
| D-FIX.7-1 | the five `seam-finding` conditions | T105f, T105i | none (REC.2) |

Each kind-V row stays OPEN for T121 unless its own text closes at GATE-LIVE-0 (T105i decides from the live reading). Every note gives the evidence met at GATE-LIVE-0, held, or `not-run` with its clause.

## 10. The validator, and the PHASE LOG lines' sizes

- **The run** (2026-12-23, ending about 22:00Z): `check-build-memory.sh` once, in the foreground, in tree mode, over a fresh `git archive 11f59a87` copy in the drafter's scratch directory, with TMPDIR there, `--json` to a path there and a `mktemp` shim first on PATH.
- **What was placed,** each once: T105's amendment note (`T105/scope.md` § 3); rows 109a to 109i between `109` and `110`, with both fixes placed (FIX-L10a's row directly before T105c's at 109c, FIX-L10b's directly before T105e's at 109e); the eleven contracts; each part's `## Plan extensions` line; T105's `divided` line and the eleven PHASE LOG lines; T105i's CURRENT STATE edit (`nextTicket` T105i, `lastCompleted` T105h); T105i's four notes (T106, T107, GATE-G1, T121). No insert-time DEFERRALS note exists.
- **The fill:** `<chainTip>` `stevenvitali/heniochos-spec1-t103a`, `<base>` `11f59a87`, `<rounds>` 2, `<date>` the drafter's stamp (2026-12-23T21:58:34Z in Plan extensions lines, its day in PHASE LOG lines and notes). Both fixes were placed as inserted, so the fills took branch (B) and FIX-L10b's members with § 7 C3's two: FIX-L10a as `FIX.19` and FIX-L10b as `FIX.20` (the filename grammar's ID form; the real numbers are the next free at each insert), the ADRs shifted (T105c ADR-455 to T105i ADR-462). No host path is in any placed text.
- **The result:** exit 0; **0 violations; 148 warnings,** 147 of them exactly the 147 lines of `BUILD/tools/accepted-warnings.txt` (every accepted line present, none extra), and one more, the expected `ledger` line: `LEDGER nextTicket 'T105i' is not the lowest chain row that has not landed ('T103b'; …)`. No `reqindex` line from these parts (none stamps a requirement id). The copy was deleted after the run.
- **The PHASE LOG lines** (bytes, with their placeholders, then filled; each at most 2 KiB; event word `inserted`, or `divided` for T105's line). T105e's line was re-measured after a wording edit made after the run (SIGTERM's place), with the same fill; the run read 1,287 and 1,374:

| line | with placeholders | filled |
|---|---:|---:|
| T105's `divided` | 1,007 | 1,042 |
| T105a | 1,272 | 1,295 |
| T105b | 1,279 | 1,302 |
| FIX-L10a | 1,176 | 1,196 |
| T105c | 1,230 | 1,265 |
| T105d | 1,207 | 1,232 |
| FIX-L10b | 1,059 | 1,120 |
| T105e | 1,295 | 1,382 |
| T105f | 1,253 | 1,278 |
| T105g | 1,186 | 1,242 |
| T105h | 1,194 | 1,238 |
| T105i | 1,316 | 1,389 |

## 11. What a reviewer should check first

- C1 and C3 (Q1's branches and FIX-L10b's members), each resting on a pre-check whose return T105's START carries.
- § 6 item 2 (seven seam-held rows) against `claim-report.ts:277–283` and the catalogue.
- C4 (the cancel job's six-for-five).
- The chained cuts of § 5, and C11.
- § 4's 24 assumptions, each to be confirmed at T105's insert after T104h's close.

## 12. Rev-3: the changes from rev-2 (the reviser, under ruling 2 for T105)

Reviser: claude-code/claude-opus-5-5/xhigh, 2026-12-23T23:41:40Z, under the coordinator's revision START (`docs/planning/work/_coordinator/2026-12-23-T105-split-revision-start.txt`, SHA256 85db2053aface4145972f914f0fd7c83265fe48d27d16195fb6b1556080568fd) and ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c). Rev-3 is rev-2 with ruling 2's points 1 to 6 applied. Every input was re-hashed before it was read and matched its pin: rev-2's 24 files, ruling 1 and ruling 2 for T105, the drafter START, the drafter's return and both reviews. Code was read at `11f59a87` only. Every review replacement in rev-2 is kept; where a ruling point changes one, the change is listed below. §§ 1 to 11 stay the drafter's record, with rev-2's replacements applied. Rev-3 updates § 1's rows for the two fixes, § 5's sizes and chained cuts, and § 7's C1, C3, C4, C6, C7, C10, C11 and C15, and keeps the kit's working names there.

### 12.1 How the two fixes are named (ruling 2, point 3)

- **In each fix's own kit** the fix is `FIX.<N>` (the lease-exit fix, `FIX-L10a/`) or `FIX.<M>` (the production-run fix, `FIX-L10b/`): its title, Run line, row, Plan extensions line, PHASE LOG line, CURRENT STATE edit and DEFERRALS notes. Its branch is `stevenvitali/heniochos-spec1-fix-<N>` (or `-<M>`).
- **Where a part is inserted after the fix** (T105c and T105d for `FIX.<N>`; T105e to T105i for both), its contract and lines name `FIX.<N>` or `FIX.<M>`. The first mention in each contract reads "(the lease-exit fix, numbered at its insert)" or "(the production-run fix, …)". Each such part's ledger header defines the placeholders. Where a fix was not inserted, its mentions read "the lease-exit fix" or "the production-run fix", not inserted.
- **Where a part is committed before the fix has a number** (T105's scope, its amendment note, D-T105-1 and the `divided` line; T105a and T105b; the production-run fix in the lease-exit fix's lines and in T105c's and T105d's), the text names "the lease-exit fix (109c)" or "the production-run fix (109e)", each numbered at its insert. It never uses a working name.
- **What changed from rev-2:** FIX-L10b's own lines and T105e's `<prev>` used `FIX.<N>` for the production-run fix; rev-3 makes that `FIX.<M>`, so `<N>` means the lease-exit fix in every file. T105i's lines already used both placeholders this way.
- **The kit's files keep their working names** (`109c_FIX-L10a__lease-ceiling-exit.md`, `109e_FIX-L10b__production-run-controls.md`), as the kit directories may. Each ledger header says the insert commits the file as `109c_FIX.<N>__…` or `109e_FIX.<M>__…`. Point for the coordinator: rename the kit files if the insert tooling wants the committed name in the kit.

### 12.2 Changes by ruling 2 point

- **Point 1, the extended spend rule** (the order of reads: priced record; a resume's `budget.reservation.released`; a call cut in process, charged its `budget.usage.consumed` bound, estimated, never unknown; a deny record at zero; unknown, which holds):
  - **T105's scope:**
    - P3 lists the five kinds in that order.
    - P8 adds the third read and P8's fixture confirmation. Its return now reads "a form the spend rule's third read takes". Review A's replacement 1 already carried the record (`guard.ts:836–866`), the absent release (:870–897) and the return; rev-3 adds the reading.
    - Deliverable 5 is `lv10Spend`'s five reads, each part reported apart. AC5 gains the in-process kind and two mutants (read as unknown; read at zero), and the checks gain a row.
    - AC1 returns P8 if no record carries the charge. The re-anchor list adds `guard.ts` :836–866, :870–897, :950–978, :1121–1122 and `run-budget.ts` :65, :257–273.
    - The amendment note gains one sentence.
  - **T105a:**
    - Deliverable 1 reads the third read. Review A's replacement 15 carried the record; rev-3 adds that the spend is estimated, never unknown, and that the job does not hold.
    - Deliverable 6 (`conserved`) reads in the rule's order. Review A's replacement 17 carried the settling records; rev-3 adds the order.
    - AC1's reading changes, with a new mutant (the cut call read as unknown) and a new checks row. The findings line, the Load and the base cite ruling 2.
    - Ledger lines: the Plan extensions and PHASE LOG lines, the D-T44-5 close note and the re-anchor note.
  - **T105e:**
    - Deliverable 5: the `bin` runs' spend in the rule's order (point 6's item for T105e). `r1`'s SIGINT-cut call is charged its bound, never unknown; `r2` and `r3` are charged by the resume's release.
    - AC5 maps the two in-process trials to eval trials 1 and 2 and gains a mutant (`r1` read as unknown), plus a checks row.
    - The Plan extensions line.
  - **T105i:**
    - § Paid execution item 5's per-job record reads the five reads. Item 7's "designed end" bullet adds the bound.
    - The findings line reads the order. The Plan extensions line.
  - **T105f:** INJ-10e's two calls have their spend read in the rule's order over P5's records.
  - **The lease-exit fix:** its "For T105c to T105i" note.
  - **The notes:** § 7 C7 is marked extended.
- **Point 2, INJ-10j beside Q1:**
  - **T105's scope:**
    - P1 also reads INJ-10j's path on the `cost` job, from the run's records and the code (ADR-345 decision 7; `run-budget.ts:257–273`; `guard.ts:950–978`).
    - P1's return carries INJ-10j's reading beside Q1, with the three answers, and says nothing is put to the operator before this evidence.
    - AC1 and the checkpoint say the same.
  - **T105c:**
    - Pc3 is rewritten. It re-reads the path at fixture and builds AC2 in the form the operator's answer names: (i) read on the ceiling exit, the final message never consumed; (ii) held; (iii) moved to a run whose `tool_calls` ceiling removes the verifier. It returns only if its reading differs from P1's. Review A's replacement 35 carried the reading; rev-3 adds the answer's forms.
    - Also changed: the Goal's INJ-10j line, the re-anchor (the operator's two answers), the base and Load, deliverable 2, the (B) bullet of deliverable 5, AC2, the points left and the checkpoint.
    - Ledger lines: the row, Plan extensions, PHASE LOG, the D-T87a-5 note, and the re-anchor, T105g and REC.2 notes.
  - **T105g:** REQ-SCOPE-311's reading by the answer (deliverable 2), the re-anchor, the Load, the Plan extensions line and the REC.2 note.
  - **T105i:** "Q1's branch and INJ-10j's answer" in its re-anchor, `PAID-READY` and Plan extensions line.
  - **The lease-exit fix:** its Goal and Plan extensions line read REQ-SCOPE-311 as the answer leaves it.
  - **The notes:** § 7 C1 records the correction (review A finding 8).
- **Point 3, the lease-exit fix's form:**
  - **The contract is rewritten to the `budget`-only form:**
    - title, Run line, Goal, Depends on, re-anchor and Load;
    - deliverables 1 to 7:
      - Pa1 is narrowed to `sized`, the renewal seams, `afterResponse` and the kernel's kept verdict;
      - the short key is recorded by `renewLease` through `renewalSeamsOf` (`renewal.ts:83–103`, :117–159; `guard.ts:298–313`);
      - `afterResponse` answers `exhausted(dimension)` in place of `failed("budget_unpriced")` (`guard.ts:1121–1122`), and `kernel.ts:1531–1539` keeps it;
      - the ADR amends ADR-328 only;
      - `budget` alone moves;
    - AC1 to AC5 with their mutants (the guard's mapping removed; the record never cleared);
    - the checks;
    - a stop on any `kernel` or `sdk` source change;
    - the size: 120 raw, 408 at 3.4 and 348 at 2.9 (was 150, 510, 435). Its checkpoint is after deliverables 2 and 3 with their `budget` cases (about 306), stop past 350, no cut.
  - **Its ledger lines:** the header, row, file-name note, Plan extensions line, PHASE LOG line, and the re-anchor, T105c and REC.2 notes. Its INJ-10w reading is unchanged: the 403s still reach the run.
  - **The naming,** as § 12.1.
- **Point 4, the production-run fix:**
  - **The contract:**
    - Its title, Run line and Goal now give four members, ruled in by ruling 2, point 4 (C3 accepted). The "proposed" and "if ruled in" wording is removed from deliverables 4 and 5, AC3, AC4 and the checks.
    - A new deliverable 6, **the definitions route** (review B finding 6): `configuredStart` (`src/production.ts:76–102`) binds the production coding definition into `ReferenceBindings.definitions` (`src/engine.ts:105`). The envelope goes in its settings and plan bindings, and the table's digest beside its plan (`legs/lv01.ts:446`; D-T35-3). `HeadlessBindings` (`src/headless-entry.ts:47`) gains `definitions` additively.
    - The later deliverables are renumbered 7 to 11, and the ADR amends ADR-404 by the route.
    - AC4 gains the mutant "the definitions binding dropped", with a checks row and a stop clause.
    - The re-anchor list gains `configuredStart`, `ReferenceBindings.definitions`, `HeadlessBindings` and `startOf`.
    - The "For T105e and T105i" note: T105i's stop on a `bin` run's envelope reads that route.
    - Size: 210 raw (source 80, cases 130), about 714 at 3.4 and 609 at 2.9 (was 130, 442, 377, or 190, 646, 551 with the proposed members). Its checkpoint is after `runs.reasoning` and the body bound (about 272), stop past 350, no cut.
  - **Its ledger lines:** the `<members>` and `<a | b>` alternatives are removed. The header, row, Plan extensions line, PHASE LOG line, D-T96b-3 note and re-anchor notes now name the route.
  - **T105i:** item 1's envelope line and item 7's envelope stop read the definitions route; the re-anchor; `PAID-READY`.
  - **T105e:** the start bullet, deliverable 1 and the re-anchor note.
  - **T105's scope:** P2's route (the four members ruled in), D-T105-1's fix item and the amendment note.
- **Point 5:**
  - **C4:** kept as drafted. T105's job table and T105e's form already carry it; § 7 C4 is marked ruled.
  - **C6:** option (a), recorded for REC.2.
    - T105g's insert line, Load and deliverable 2's REQ-POS-401 bullet are fixed (SR-11's design row governs).
    - `<pos401>` is removed from the row, Plan extensions line, PHASE LOG line, D-T65-1 note and re-anchor note, and the REC.2 note names the ruling.
    - § 7 C6 is marked ruled.
  - **C11:**
    - Review B's replacements 22, 23, 41 and 42 already carried the destinations.
    - Rev-3 adds the "all four cuts → T105i, never T105h; past about 3.3 the cut is left untaken" clause to T105e's checkpoint, T105e's Plan extensions and PHASE LOG lines, T105h's re-price line, T105i's re-price line and T105i's re-anchor note.
    - § 5's last chained-cut row and § 7 C11 are updated.
  - **C15:** T105e already runs the forced matrix; § 7 C15 is marked ruled.
  - **C10** (as both reviews agree): § 7's `lv01.ts:347` becomes `:349` (review A finding 17; review A's replacement 9 had fixed T105's scope only).
  - **C1, C7, C8 and C13:** carried by points 3, 1 and 6 and by review A's replacements 5 and 6, respectively.
- **Point 6:**
  - **T105e:** `r1`'s SIGINT spend (point 1). The eval's K = 2 mapping (T105a's `cancel` r4 and r5 are the eval's trials 1 and 2) is added to the re-anchor list, AC5 and the ledger's re-anchor note.
  - **T105f:** INJ-10e's two calls go inside the `token` job's last step, before `runLegJob`'s `ended` record (`legs/jobs.ts:361–362`), matching T105i (review A finding 12; review A's replacement 51 covered T105i only). This touches the Goal, deliverables 5 and 7, AC7 and its new mutant, a checks row, the re-anchor, the Load and base, the Plan extensions line and the PHASE LOG line.
  - **T105's scope:**
    - P7 reads a holding form and an answering form, neither leaving the host and neither blocking `sandbox-exec`. T96b's denial form is neither (`headless-denial.mjs:54–57`, :59–73; review B finding 7).
    - P9 also reads `lv01Eval`'s case-set and manifest checks (`lv01.ts:464–480`; `manifest.ts:133–138`) and the fixture backend's passing receipt (`lv01-fixture-support.ts:72–76`, :97–105; review B finding 1).
    - The re-anchor list gains those lines.
  - **USD 200:** a search of rev-2 found no "USD 200" left after the reviews' replacements, so nothing changed.

### 12.3 Other changes, by review finding

- **T105b:** Pb3 (review A finding 6, replacement 26) is priced. Its pre-reads become three, its checkpoint returns Pb3's reading, and the T105c and REC.2 notes name Pb3.
- **T105c:**
  - The checks row for INJ-10d now matches review A's replacement 40 (finding 9): the bound read without `maxOvershoot`. The Plan extensions line reads the bound's residual.
  - Pc2 and Pc3 (replacement 35) and INJ-10w's overshoot record (replacement 38) are priced, and the checkpoint returns Pc2 and Pc3.
- **T105d:** the leg-and-aim wording (review B finding 2, replacement 7) now appears in the ADR deliverable, the size row, the chain row, the Plan extensions and PHASE LOG lines and the D-T105-1 note. The Plan extensions line names the variant's three reads (finding 1).
- **T105e:** review B's replacements 17 to 21 are priced: P7's forms, the network record and its check, the answering form for resumes, the teardown, and the spend over a model-free composition.
- **T105f:** review B's replacements 24 to 31 are priced: the unpriced seed's two steps and the AGENTS.md seed's `input_tokens` ceiling.
- **T105g:** review B's replacement 32 (REQ-PLAT-414 per job) is priced.

### 12.4 The re-priced figures (raw at 3.4, with 2.9 beside it; § 5 holds the table and the chained cuts)

| part | raw (src / cases) | at 3.4 | at 2.9 | rev-2 at 3.4 | checkpoint (priced at 3.4) | stop past | named cut (raw, at 3.4) → to; price after |
|---|---|---:|---:|---:|---|---:|---|
| T105 | 504 (278 / 226) | 1,714 | 1,462 | 1,564 | P1, P2, P4–P10, `lv10.ts`, step and wall green (about 1,175) | 1,275 | the spend reading (80, 272) → T105a; 1,442 |
| T105a | 440 (255 / 185) | 1,496 | 1,276 | 1,462 | both cancels (about 800) | 900 | INJ-10q (70, 238) → T105c; 1,258 |
| T105b | 418 (240 / 178) | 1,421 | 1,212 | 1,394 | the guard job (about 880) | 980 | INJ-10m (45, 153) → T105c; 1,268 |
| lease-exit fix (`FIX.<N>`) | 120 (30 / 90) | 408 | 348 | 510 | the short key and the exit (about 306) | 350 | none |
| T105c | 435 (245 / 190) | 1,479 | 1,262 | 1,394 | INJ-10j and INJ-10w with the branch's ends (about 1,040) | 1,120 | INJ-10d (50, 170) → T105f; 1,309 |
| T105d | 390 (230 / 160) | 1,326 | 1,131 | 1,326 | one killed-and-resumed replicate (about 840) | 950 | none |
| production-run fix (`FIX.<M>`) | 210 (80 / 130) | 714 | 609 | 442 (646 with the proposed members) | `runs.reasoning` and the body bound (about 272) | 350 | none |
| T105e | 490 (285 / 205) | 1,666 | 1,421 | 1,496 | the installation and the signal exits (about 950) | 1,050 | the resume cases (50, 170) → T105h or T105i (C11); 1,496 |
| T105f | 460 (290 / 170) | 1,564 | 1,334 | 1,462 | the HOST cells (about 750) | 850 | INJ-10e's fixture (40, 136) → T105h; 1,428 |
| T105g | 510 (345 / 165) | 1,734 | 1,479 | 1,700 | the rows file and the table's first checks (about 700) | 800 | the general-pass entries (45, 153) → T105h; 1,581 |
| T105h | 520 (300 / 220) | 1,768 | 1,508 | 1,768 | the reports and claims (about 1,000) | 1,100 | the pre-flight (100, 340) → T105i, taken at its insert if T105's rate is past about 2.9; 1,428 |
| T105i | 380 (260 / 120) | 1,292 | 1,102 | 1,292 | `PAID-READY` | 1,300 (about 1,650 with the pre-flight) | never cut |
| **ten parts** | 4,547 | **15,460** | 13,187 | 14,858 (rev-2's contracts; its § 5 read 14,722, with T105d at draft-1's 1,190) | | | |
| **with both fixes** | 4,877 | **16,582** | 14,144 | 15,810 | | | |

**The chained cuts** (§ 5):
- T105's cut: T105a reads about 1,768, so its own cut goes too (about 1,530), and T105c reads about 1,717.
- T105a's and T105b's cuts together: T105c reads about 1,870, so its own cut goes too (about 1,700), and T105f reads about 1,734.
- T105f's or T105g's cut: T105h's cut goes with it. T105h then reads about 1,564 or 1,581 (about 1,717 with both), and T105i about 1,632.
- T105e's cut with T105h's: T105h reads about 1,598, about 1,734 with T105f's cut and about 1,751 with T105g's.
- All four cuts (T105e's, T105f's, T105g's and T105h's): T105e's resume cases go to T105i, never T105h. T105i then reads about 1,802 at 3.4, or about 1,590 at its own re-price of about 3.0 (530 raw). Past about 3.3, T105e's cut is left untaken.

### 12.5 Points for the coordinator

1. **Ruling 2, point 4, says "about 470 raw, about 714 at 3.4."** 714 at 3.4 is 210 raw: 190 raw with the proposed members, plus review B's +20 for the route. Rev-3 prices the production-run fix at 210 raw (714 at 3.4, 609 at 2.9). If 470 raw was meant, the price would be about 1,598 at 3.4.
2. **Four parts now sit near the read budget of about 1,750:** T105 at 1,714, T105g at 1,734, T105h at 1,768 (as ruling 1 noted), and T105e at 1,666. With T105e's, T105h's and T105g's cuts taken, T105h reads about 1,751, at the line under the C11 destinations as ruled.
3. **Pc3's answer (iii)** moves INJ-10j to a run whose `tool_calls` ceiling removes the verifier. No LV-10 job sets a `tool_calls` ceiling, and an envelope is per job (`legs/lv01.ts:435–448`). If the operator chooses (iii), T105c's insert must rule the job and its envelope, and re-price.
4. **Validator, rows and contract names** (§ 12.6): the validator run placed both fixes as `FIX.19` and `FIX.20`, the next free numbers at `11f59a87`.

### 12.6 The validator, and the PHASE LOG lines' sizes

- **The run** (2026-12-23T23:37Z): `check-build-memory.sh` once, in the foreground, in tree mode, over a fresh `git archive 11f59a87` copy in the reviser's scratch directory, with TMPDIR there, `--json` to a path there and a `mktemp` shim first on PATH.
- **What was placed,** each once:
  - T105's amendment note;
  - rows 109a to 109i between `109` and `110`, with both fixes placed as `FIX.19` (109c, directly before T105c's row) and `FIX.20` (109e, directly before T105e's row);
  - the eleven contracts, committed as `109c_FIX.19__lease-ceiling-exit.md` and `109e_FIX.20__production-run-controls.md` for the fixes;
  - the eleven Plan extensions lines;
  - T105's `divided` line and the eleven PHASE LOG lines;
  - T105i's CURRENT STATE edit (`nextTicket` T105i, `lastCompleted` T105h);
  - T105i's four notes (T106, T107, GATE-G1, T121).
- **The fill:** `<chainTip>` `stevenvitali/heniochos-spec1-t103a`, `<base>` `11f59a87`, `<rounds>` 2 and `<date>` 2026-12-23T23:37:04Z (its day in PHASE LOG lines and notes). Branch (B) was filled as "(B), FIX.19 landed", with the ADRs shifted: T105c ADR-455, T105d 456, FIX.20 457, T105e 458, T105f 459, T105g 460, T105h 461 and T105i 462.
- **The result:**
  - exit 0, **0 violations, 148 warnings**;
  - 147 of the warnings are exactly the 147 lines of `BUILD/tools/accepted-warnings.txt`: none missing, none extra;
  - the 148th is the expected `ledger` line, `LEDGER nextTicket 'T105i' is not the lowest chain row that has not landed ('T103b'; …)`;
  - no `reqindex` line from these parts, and no host path in any placed text. The copy was deleted after the run.
- **The PHASE LOG lines** (bytes; event word `inserted`, or `divided` for T105's line; each at most 2 KiB):

| line | with placeholders | filled |
|---|---:|---:|
| T105's `divided` | 1,062 | 1,097 |
| T105a | 1,294 | 1,317 |
| T105b | 1,279 | 1,302 |
| lease-exit fix (`FIX.<N>`) | 1,292 | 1,312 |
| T105c | 1,243 | 1,278 |
| T105d | 1,207 | 1,232 |
| production-run fix (`FIX.<M>`) | 1,267 | 1,289 |
| T105e | 1,310 | 1,402 |
| T105f | 1,278 | 1,303 |
| T105g | 1,212 | 1,237 |
| T105h | 1,194 | 1,238 |
| T105i | 1,316 | 1,389 |

## 13. Round 2 and the final form (rev-4)

- **Round 2** (one fresh reviewer over all twelve parts, REVISE): its 53 replacements applied by script on rev-3, each old string once. Among them:
  - the lease-exit fix answers `exhausted` only for the call the broker refused, never for a forwarded call that a cancel or host stop cuts (a cancel and host-stop case under a standing short key; the landed LV-10 lease-refusal assertions moved), about 493 at 3.4;
  - the sidecar's network read from the run's `egress.request.decided` records;
  - the `cancel` job's `bin` steps through T100's A5 seam at fixture;
  - the price table as a launch seam (`seams.model.prices`) with its digest beside the plan;
  - INJ-10q's cut re-priced;
  - read 3's deny discriminator;
  - INJ-10e's spend at T105's checkpoint;
  - the `cancel` job's key order;
  - (iii)'s REQ-SCOPE-311;
  - ADR-409's `bin`-path observations;
  - C11's chain without a 1,751 placement;
  - the production-run fix's widened trigger.
- **The coordinator's ruling 3 for T105** binds beside rev-4.
- **Frozen** until T105's insert at T104h's close, where each part is re-anchored against T103b to T103h and T104 to T104h as landed (§ 4's assumptions).

