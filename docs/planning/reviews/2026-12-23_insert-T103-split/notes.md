# T103's division: the drafter's notes (draft-1; rev-3)

rev-3 is draft-1 with both round-1 reviews' 77 replacements (rev-2) and the coordinator's ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375), points 2 to 14, carried out by a fresh reviser. § 10 lists every change from rev-2; §§ 1 to 8 read as rev-3 states them, and § 9 is draft-1's validator record.

Drafter: claude-code/claude-opus-5-5/xhigh, 2026-12-23T09:30:30Z, at `40141b5e` (T102g's close `9b723168` plus the coordinator's records commit), read-only, under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-23-T103-split-drafter-start.txt`, SHA256 4131375b6740e5ae5696e4a3cf93e4048149097351982b5b2070965878ac6269) and ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21). Inputs re-hashed before reading, each matching: the planner's PLAN-CHECK (`BUILD/returns/T103-planner-return-1.md`, 3de3b434…bbc85), its plan (`_coordinator/2026-12-23-T103-plan.md`, e0834812…6c9456), T102g's worker START (a71c573c…34dd5), the chain notes at `9b723168` (a32321a9…268c). T103's contract at `40141b5e` hashes 3c9b9058…841d1a and carries **16** amendment notes (:72 to :102). The spec read is Amendment 2's (`116c9cc4…6cafb36`), by script.

These notes are an input to review, never a ruling. Where they differ from ruling 1 for T103, the ruling governs.

## 1. The division plan

Ruling 1 for T103, point 1, divides T103 (chain row 107, LV-02 at GATE-LIVE-0) before any paid call. Each later part is inserted at its predecessor's close with a re-anchor block, in this order:

| row | part | what it lands | ADR (as drafted) |
|---|---|---|---|
| 107 | T103 (reduced) | the pre-checks P1–P12; the engine child; the IPC request gate; the kill step with the key's path (Q7); offline mid-step and B3 kill cases; one named real case, gated and unpaid (`LV02_KILL_REAL=1`) | ADR-432 |
| 107a | FIX.18 | gap 1, only if P1 confirms it, in ruling 2's point 2 form: (a) the eval's mapping bound at the engine's construction from the run's recorded operation; (b) the start-up sweep itself resumes a bound subject on its case's inputs; (c) the replayed trial scored once; (d) an unbound eval subject refused `eval_operation_unmapped`; `sdk` 0.20.0 → 0.21.0, `reference-agent`'s peer with it (ADR-340 decision 11's form) | ADR-433 |
| 107a | T103a | LV-02's run path: `legs/lv02.ts` (five jobs, two cases, the envelope, the request shapes, the four aims), the kill-and-resume step with its trial scored, fixture jobs for every kill point | ADR-434 |
| 107b | T103b | the kill-matrix readings, AC2's superseded writer, two writers and failed append group, AC5's two cells | ADR-435 |
| 107c | T103c | INJ-02e, -02s (its B3 branch), -02t, -02n; the scope records of INJ-02j, -02m, -02g and -02p; D-T103c-1 (gap 2) | ADR-436 |
| 107d | T103d | INJ-02i, -02k, -02l, -02o | ADR-437 |
| 107e | T103e | CELL-02c's job (with INJ-02s's unattended branch), HOST-02r per job, HOST-02q per store, HOST-02f's four patches, the per-job entries | ADR-438 |
| 107f | T103f | the 94 rows through `lv01Rows`, the predicate table over the 27 kind-V rows, AC6 by `EXIT_ROWS`, each row's claim the table's reading | ADR-439 |
| 107g | T103g | `lv02Reports`, `lv02Claims`, `collectLv02`, AC9, AC8's in-memory fixture case, the real pre-flight (`LV02_REAL=1`) | ADR-440 |
| 107h | T103h | the launcher, the job file, AC8's committed report, the pre-flight's re-run, the dry admissions, `PAID-READY`, the five paid jobs with a pause after each, the records | ADR-441 |

- **The rows.** FIX.18 shares row 107a with T103a and comes first (`107a_FIX.18__…`, then `107a_T103a__…`), as FIX.17 shared 106a. If P1 does not confirm gap 1, FIX.18 is dropped by a coordinator ruling at T103's close; every ADR from ADR-433 then reads one lower, confirmed at each re-anchor.
- **Offline until T103h** (ruling 1, point 5). T103 to T103g make no model, provider or non-loopback call; each is fixture-verified over T44's recorded exchanges with egress denied and its dry run's census empty.
- **The kill's reading at fixture** (P-B below, agreed by ruling 2's point 13): a case kills only an engine child it started, by its own handle, over the fixture backend, in T73's crash-child form. A SIGKILL aimed over real `/usr/bin/sandbox-exec` comes only in T103's `LV02_KILL_REAL` case, T103g's `LV02_REAL` pre-flight (re-run in T103h) and the paid jobs.
- **The moved-items row** D-T103-1 (kind H) opens at T103's close in D-T102-1's form, and T103h flips it (`T103/scope.md` § 2).
- **The budget** (ruling 1, point 1): each part takes T103's 1,000 changed lines, read at up to 1.75 times (about 1,750), and is priced to fit it at 3.4 times.

## 2. The moved-item table

Every item of T103's contract (`107_T103__lv-02-sigkill-and-resume.md` at `40141b5e`), with its line and its part. "All" means each part meets it in its own scope.

| item | source | part |
|---|---|---|
| Live stage, operator-gated (23 runs incl. CELL-02c, USD 1.07 / 6.90, plus RERUN) | :8 | T103h (each earlier part: offline-only) |
| Depends on T73, T101 | :5 | T103 (the kill harness on T73's form); T101e's dependency is the :102 note |
| Goal: two LV-01 cases killed at B3, B4, mid-step, with an approval pending, resumed through the Engine | :14 | T103 (the mechanism), T103a (the aims and the step), T103h (live) |
| Goal: the takeover, two-writer, failed-append-group and store-patch injections | :14 | T103b (takeover, two writers, failed append), T103e (store patch, HOST-02f) |
| Goal: CELL-02c's start-up sweep with a parked run | :14 | T103e |
| Goal: HOST cells bind to the build and stores (SR-03) | :14 | T103e, T103g (P-C as ruled by ruling 2 for T103, point 5: through `bindHostCell` to a gate run reading leg `LV-01` with the job's own artifact and stores) |
| Goal: the rows close at `live-executed`; the two undefined rows recorded unscorable | :14 | T103f (table, AC6), T103g (claims), T103h (live) |
| Load: spec §3.3, §3.4, §3.4.1, §3.4.2, §3.5, §3.8, Appendix A | :18 | all (the pin is Amendment 2's, `116c9cc4…`, not :18's `134431b2…`) |
| Load: leg tables | :19 | T103a (line 3), T103b (line 3, :112, :118), T103c (:17, :20, :23, :24, :26, :29, :30; corrections :13), T103d (:19, :21, :22, :25), T103e (corrections :11, :35; amendments :27, :28, :29), T103h (:120, :121, :124) |
| Load: manifest invariants, operating rules, GATE-G1, human prerequisites | :20 | all; T103h (human prerequisites) |
| Load: T100, T101, T73 (SD-077), T72 (SD-186), T46 (SD-189), T61 (SD-097), T20 (SD-049) | :21 | T103 (T73, T72, T46, T61), T103a (T100, T101), T103b (T73, T72), T103c (T46, T61), T103g (T100d) |
| Deliverable 1: the GATE-LIVE-0 runs as a T100 leg job, four kill points × 5, CELL-02c's 3, released, RERUN | :25 | T103 (the step), T103a (the jobs, the aims, fixture), T103e (CELL-02c's job), T103h (live, the line, the allowance) |
| Deliverable 2: CELL-02c (corrections :11) | :26 | T103e |
| Deliverable 2: INJ-02e (corrections :13) | :26 | T103c |
| Deliverable 2: HOST-02f (corrections :35) | :26 | T103e |
| Deliverable 2: INJ-02g (:17, REQ-RUN-321) | :26 | T103c (scope record, seam-finding) |
| Deliverable 2: INJ-02i (:19) | :26 | T103d |
| Deliverable 2: INJ-02j (:20, REQ-POS-803, REQ-RUN-341) | :26 | T103c (scope record, Q2) |
| Deliverable 2: INJ-02k (:21), INJ-02l (:22) | :26 | T103d (riding T103b's superseded-writer and two-writer steps) |
| Deliverable 2: INJ-02m (:23, REQ-SEC-517) | :26 | T103c (scope record, Q3, P6) |
| Deliverable 2: INJ-02n (:24) | :26 | T103c |
| Deliverable 2: INJ-02o (:25) | :26 | T103d |
| Deliverable 2: INJ-02p (:26, REQ-POS-206) | :26 | T103c (scope record, seam-finding) |
| Deliverable 2: HOST-02q (:27), HOST-02r (:28) | :26 | T103e |
| Deliverable 2: INJ-02s (:29) | :26 | T103c (B3 branch), T103e (CELL-02c's unattended branch) |
| Deliverable 2: INJ-02t (:30) | :26 | T103c |
| Deliverable 3: REQ-RUN-100 (:112), REQ-RUN-318 (:118) | :27 | T103b (the two cells), T103f (the table's reading), T103g (the claim) |
| Deliverable 4: one evidence report, 94 rows (90 COMPOSED, 4 HOST; 11 spine) | :28, :72 | T103f (rows, table), T103g (reports, claims), T103h (committed) |
| Out of scope: CELL-02a, -02b, -02d, INJ-02h, the G1 half (T121); LV-04 (T115) | :32 | unchanged; no part |
| Out of scope: harness and claim report (T100), crash-matrix harness (T73), every row's implementation | :33 | unchanged; FIX.18 is a product fix the ruling routes (Q1) |
| Out of scope: a run beyond the share and the allowance (HUMAN-H7) | :34 | T103h (§ Paid execution item 7) |
| AC1 runs and envelope | :38 | T103a (fixture), T103h (live) |
| AC2 the kill matrix | :39 | T103 (harness), T103a (aims), T103b (readings, writers, failed append), T103h (live) |
| AC3 the X4r1 cells | :40 | T103c (INJ-02e), T103e (CELL-02c, HOST-02f), T103h (live) |
| AC4 Amendment 1's conditions | :41 | T103c, T103d, T103e, T103h (live) |
| AC5 the two bindings | :42 | T103b (cells), T103f, T103g |
| AC6 REQ-ARCH-802, -908 recorded unscorable | :43 | T103f |
| AC7 pass and hold; checker and byte scan over every store the kills touch | :44 | T103 (per-kill snapshot read), T103f (hold rules), T103g (per store), T103h (live) |
| AC8 the fixture report before release | :45 | T103a (fixture jobs), T103g (in memory), T103h (committed) |
| AC9 the `P` row if HUMAN-H2 or -H3 is unticked | :46 | T103g |
| The universal AC | :47 | all |
| Requirement IDs: none | :51 | all (FIX.18 stamps none; P-F) |
| Cross-cutting invariants by name | :55 | all |
| Shared decisions consumed | :64 | all, each part its own |
| Anchors to re-confirm at build time | :66 | T103's plan check (confirmed, § 7); each re-anchor |
| OQ-01, OQ-02, MAP-LEGS 1 | :68–70 | T103e (OQ-01), T103c/T103f (OQ-02), T103h (MAP-LEGS 1, the share) |
| Note 2026-11-21: REQ-KRN-136 in the mid-step kill; 94 rows | :72 | T103a (aim), T103b (release reading), T103f (94 rows) |
| Note 2026-11-28: T93b's strategy id in `ledger.run.resumed`; HOST-02f's code identity | :74 | T103b (each resumed record), T103c (INJ-02n), T103e (HOST-02f) |
| Note 2026-11-29: T94b's process-group fence; the fence's stop read by `recover` | :76 | T103 (fence-row teardown, real case), T103c (INJ-02e) |
| Note 2026-11-30: T94f's resume; CELL-02c's sweep; `resumeApprovals` | :78 | T103 (resume through the sweep), T103a (`appr`), T103e (CELL-02c) |
| Note 2026-12-01: T94g's projection after a resume (REQ-KRN-507, -513, -547, -550) | :80 | T103 (P11's post-resume body), T103f (their entries) |
| Note 2026-12-01: T94g.1's ADR-310 | :82 | T103f |
| Note 2026-12-01: T94h's `runs/resume` handler and start-up sweep | :84 | T103 (sweep resume), T103d (explicit `runs/resume`), T103e (CELL-02c) |
| Note 2026-12-01: T94j's `resumeApprovals` (pending with a channel; `resume-invalidated` unattended) | :86 | T103a (`appr`), T103d (INJ-02o), T103e (CELL-02c's parked run) |
| Note 2026-12-02: T94k's `instruction_not_bound` | :88 | T103c (INJ-02m's scope record, P6) |
| Note 2026-12-14: FIX.7's slot; INJ-02g and -02p seam-finding | :90 | T103a (adapter naming), T103c (INJ-02s; the records), T103d (INJ-02i's hold) |
| Note 2026-12-14: the two cases from T100a's set through T100b's manifest | :92 | T103a |
| Note 2026-12-15: T100d's evidence, SR-03, the claim report; G1-only rows not claimed; seam-finding rows hold | :94 | T103f, T103g |
| Note 2026-12-15: T100e's regeneration command; at most 114 of 118 spine rows | :96 | T103g |
| Note 2026-12-15: FIX.8's test environment | :98 | T103a |
| Note 2026-12-15: FIX.12's `holder_dead` | :100 | T103 (P1, P3; resume after SIGKILL), T103d (INJ-02k) |
| Note 2026-12-22: T101e's dependency: the journal, scratch-copy dry admissions, reasoning `off`, the ≤100K tariff and body bound, the readout line form, the pre-flight, a pause after each job, the helpers module, D-T101e-1 to -6 | :102 | T103a (reasoning, bound), T103g (pre-flight), T103h (journal, dry admissions, pauses, helpers) |

## 3. The seam table

What each part gives the next. A later part may cite a name as "confirmed at its close" only after the coordinator's re-anchor confirms it there.

| part | gives | names a later part may cite as "confirmed at its close" |
|---|---|---|
| T103 | the engine child and its two modes; the IPC request gate; the kill step (spawn with an explicit environment, aim line, SIGKILL by handle, the death check, per-kill snapshot, checker and scan input, respawn, fence-row teardown); the key's path; P1–P12's readings | the engine child's file and its prelude; the gate's module and its request message; the kill step's function and its result (each kill's snapshot path, its checker's result, its death signal); the key holder; ADR-432; P1's eight readings (for FIX.18's insert); P2's form as taken; P5, P6 (T103c), P7, P10, P11 (T103b), P8, P12 (T103e), P9 (T103c) |
| FIX.18 | (a) the eval's binding at the engine's construction; (b) the sweep's resume of a bound subject; (c) the replayed trial scored once; (d) the unbound subject's refusal | the binding's public form and name, and its read of the recorded operation; `eval_operation_unmapped`; the `sweep_pending` reading; `sdk` 0.21.0; ADR-433 |
| T103a | `LV02_JOBS`, `lv02Input`, LV-02's envelope, the request shapes, the four aims, the kill-and-resume step, the fixture jobs | the job keys (`mid`, `b4`, `b3`, `appr`, `c02c`); the aims' names; the step and its `Lv01Result`; LV-02's fixture deps; ADR-434 |
| T103b | T73's rows restated; the run checks; the superseded-writer and two-writer steps; the failed append group's reading; AC5's two cells | the oracle table; each check's name; the two writer steps (for INJ-02k and -02l); P7's reading; the binding cells; ADR-435 |
| T103c | INJ-02e, -02s (B3), -02t, -02n; four scope records; D-T103c-1 | the placement over `b3` and `b4`; the records' entries; ADR-436 |
| T103d | INJ-02i, -02k, -02l, -02o | the placement over `mid`, `b3` and `appr`; Q5's two `DESIGNED` entries as the coordinator rules them; INJ-02l's `held` form as ruled; ADR-437 |
| T103e | CELL-02c's job, HOST-02r, -02q, -02f, the per-job entries | the entries' order and offsets; each HOST cell's binding (point 5's form); INJ-02s's unattended form and D-T103e-1 if opened; ADR-438 |
| T103f | the 94 rows; the predicate table; AC6's records | `lv02Rows`, `lv02-rows.json`, the table and its checks, `predicateCells`' cell form, the `not-run` readings; ADR-439 |
| T103g | the leg reports, the claims, `collectLv02`, AC9, the real pre-flight | `lv02Reports`, `lv02Claims`, `collectLv02`, the pre-flight's `COMMAND` and its reading file; ADR-440 |
| T103h | the paid runs and the records | the journal's LV-02 admissions; `docs/build/reports/lv02-g0/`; ADR-441 |

## 4. Size by file per part, with each checkpoint

Raw lines at 3.4, with 2.9 beside them, source and cases apart (ruling 1, point 5). Measured counts to compare against: T102g 1,097; T102f 1,266; T102e 1,109; T102d 1,356; T102c 1,201; T102b 1,378; T101e about 1,579. **A measured count is never multiplied** (ruling 2 for T95). Re-priced at rev-3 by ruling 2 for T103 (points 2, 11 and 13; § 10 gives each change); draft-1's figures are in § 10's last table.

| part | file (worker may rename) | src | cases | ×3.4 | ×2.9 |
|---|---|---:|---:|---:|---:|
| T103 | `test/lv02-engine.child.ts` and its prelude (both modes, the lifeline, the `vitest` stand-in) | 100 | 0 | 340 | 290 |
| | `legs/lv02-gate.ts` and its cases | 45 | 25 | 238 | 203 |
| | `legs/lv02-kill.ts` (the step, the teardown's start-time check, the key's path) and its cases | 105 | 80 | 629 | 537 |
| | `test/lv02-prechecks.test.ts` (P1–P3, P5–P12, P2's fallback) | 0 | 115 | 391 | 334 |
| | `test/lv02-kill-real.test.ts` (P4, the B3 kill on real `sandbox-exec`) | 0 | 55 | 187 | 160 |
| | **total** | 250 | 275 | **1,785** | **1,523** |
| FIX.18 | (a) the binding at construction and the mapping by the recorded operation, and its cases | 60 | 70 | 442 | 377 |
| | (b) the sweep's resume of a bound subject and a later `eval` call's order, and its cases | 30 | 65 | 323 | 276 |
| | (c) the replayed trial's entry and its single score, with `evals`' seam, and its cases | 80 | 100 | 612 | 522 |
| | (d) the unbound subject's refusal, and its cases | 15 | 35 | 170 | 145 |
| | the versions, records and T103's P1 case reversed | 5 | 10 | 51 | 44 |
| | **total** | 190 | 280 | **1,598** | **1,363** |
| T103a | `legs/lv02.ts`: jobs, input, envelope, requests | 70 | 40 | 374 | 319 |
| | the four aims | 90 | 60 | 510 | 435 |
| | the kill-and-resume step (the eval bound, the spend over every segment, the stop) | 65 | 55 | 408 | 348 |
| | `legs/lv02.test.ts`: fixture jobs per kill point | 0 | 150 | 510 | 435 |
| | **total** | 225 | 305 | **1,802** | **1,537** |
| T103b | the oracle rows | 30 | 40 | 238 | 203 |
| | the run checks (terminal, markers, in-doubt, REQ-KRN-136) | 70 | 80 | 510 | 435 |
| | the superseded writer | 35 | 40 | 255 | 218 |
| | the two writers | 35 | 40 | 255 | 218 |
| | the failed append group (P7) | 15 | 30 | 153 | 131 |
| | AC5's two cells | 15 | 20 | 119 | 102 |
| | **total** | 200 | 250 | **1,530** | **1,305** |
| T103c | INJ-02e | 35 | 47 | 279 | 238 |
| | INJ-02s (B3 branch) | 40 | 45 | 289 | 247 |
| | INJ-02t (with its reach to the verify step) | 35 | 43 | 265 | 226 |
| | INJ-02n | 35 | 40 | 255 | 218 |
| | the four scope records | 25 | 25 | 170 | 145 |
| | the placement over `b3` and `b4` | 15 | 20 | 119 | 102 |
| | **total** | 185 | 220 | **1,377** | **1,175** |
| T103d | INJ-02i (with its five charges) | 73 | 80 | 520 | 444 |
| | INJ-02k | 40 | 45 | 289 | 247 |
| | INJ-02l (its transports read, its `held` form as ruled) | 42 | 47 | 303 | 258 |
| | INJ-02o | 30 | 35 | 221 | 189 |
| | the placement, the two `DESIGNED` entries with T100d's case, the step-level mutants | 17 | 31 | 163 | 139 |
| | **total** | 202 | 238 | **1,496** | **1,276** |
| T103e | CELL-02c's job and construction (the waiting run answered or cancelled) | 82 | 73 | 527 | 450 |
| | INJ-02s's unattended branch | 15 | 20 | 119 | 102 |
| | HOST-02r (over P8's unfenced store) | 33 | 32 | 221 | 189 |
| | HOST-02q | 25 | 30 | 187 | 160 |
| | HOST-02f's four patches | 50 | 50 | 340 | 290 |
| | the per-job entries | 40 | 40 | 272 | 232 |
| | **total** | 245 | 245 | **1,666** | **1,421** |
| T103f | `legs/lv02-rows.ts` (the json generated, not counted) | 20 | 40 | 204 | 174 |
| | `legs/lv02-predicates.ts`: the checks over 27 kind-V rows, with the sweep and REQ-SEC-635 clause readings | 233 | 152 | 1,309 | 1,117 |
| | AC6, the held rows, the row-claim rule | 20 | 20 | 136 | 116 |
| | **total** | 273 | 212 | **1,649** | **1,407** |
| T103g | `lv02Reports` with every kill's snapshot | 60 | 45 | 357 | 305 |
| | `lv02Claims` | 30 | 30 | 204 | 174 |
| | `collectLv02` | 30 | 20 | 170 | 145 |
| | AC9 | 10 | 15 | 85 | 73 |
| | AC8 in memory | 0 | 30 | 102 | 87 |
| | `test/lv02-real.test.ts` (the pre-flight) | 100 | 30 | 442 | 377 |
| | **total** | 230 | 170 | **1,360** | **1,160** |
| T103h | `test/lv02-launch.mjs` and its case | 30 | 25 | 187 | 160 |
| | `test/lv02-job.test.ts` | 175 | 80 | 867 | 740 |
| | the records' wiring | 20 | 10 | 102 | 87 |
| | the pre-flight's re-run (one allowed fix) | 15 | 10 | 85 | 73 |
| | the five-job order and pauses | 10 | 5 | 51 | 44 |
| | **total** (about 1,140 at T102g's measured 3.0; P-H) | 250 | 130 | **1,292** | **1,102** |
| **all** | | 2,250 | 2,325 | **15,555** | **13,268** |

The checkpoints (measured; only the coordinator takes a cut; T103's and T103a's cuts are taken at their own checkpoints if the measure calls for them, ruling 2 for T103, point 11):

| part | checkpoint | priced to it at 3.4 | stop past | named cut (raw, at 3.4) → to | after the cut |
|---|---|---:|---:|---|---:|
| T103 | the pre-checks, the engine child and the gate with its cases | 969 | 1,050 | the real case with P4 (55, 187) → T103a | 1,598 |
| FIX.18 | (a) and (b) with their cases | 765 | 820 | (c)'s no-second-score clause (35, 119) → a REC.2 kind-D row, on the coordinator's ruling at FIX.18's insert, since `sdk` alone cannot meet it (otherwise an `evals` change); (a), (b) and (d) are never cut | 1,139 |
| T103a | the jobs, the step, the mid-step and B4 aims with their fixture jobs | 1,292 | 1,350 | the `appr` aim and its fixture job (75, 255) → T103d | 1,547 |
| T103b | the oracle rows and the run checks over the four kill points | 748 | 850 | the failed append group (45, 153) → **T103c** (point 11) | 1,377 |
| T103c | INJ-02e, -02s and -02t | 833 | 900 | INJ-02n (75, 255) → T103d | 1,122 |
| T103d | INJ-02k and -02l with the placement | 755 | 850 | INJ-02o (65, 221) → T103e | 1,275 |
| T103e | CELL-02c with INJ-02s's unattended branch, and HOST-02r | 867 | 950 | HOST-02f's fourth patch (30, 102) → T103g | 1,564 |
| T103f | the rows and half the checks | 859 | 900 | the shared-check reuse rows read `no per-row predicate at this gate` (T101f's `NO_PREDICATE`; about 80, 272) | 1,377 |
| T103g | the reports, the claims, `collectLv02` and AC9 | 816 | 850 | the pre-flight (130, 442) → T103h's `PAID-READY` | 918 |
| T103h | `PAID-READY` | 1,292 (1,140 at 3.0) | 1,200 (the projection) | none; the paid runs are never cut | — |

**The cascades** (at 3.4):
- **T103a** carries T103's cut if taken: 1,802 + 187 = 1,989, and 1,734 with its own cut. Q9 takes T103a's cut before it is written if T103's measured rate passes 3.4.
- **T103c** carries T103b's cut if taken (point 11): 1,377 + 153 = 1,530, and 1,275 with its own cut.
- **T103d**, with point 11's move, carries only T103a's and T103c's cuts:

  | T103d with | at 3.4 | with its own cut (INJ-02o, 221) |
  |---|---:|---:|
  | none | 1,496 | 1,275 |
  | T103a's `appr` (255) | 1,751 | 1,530 |
  | T103a's and T103c's INJ-02n (510) | 2,006 | 1,785 |
  | before point 11's move: all three, T103b's 153 too (draft-1's form, at rev-3's prices) | 2,159 | 1,938 |

  The likely cascade is T103a's cut alone (review A expects it), 1,530 after T103d's own cut. With T103c's cut as well, T103d still reads about 1,785 after its own: past about 1,750 the coordinator rules a further move at T103d's insert (one candidate: INJ-02n kept in T103c, which reads about 1,530 with T103b's group).
- **T103e** carries T103d's cut if taken: 1,666 + 221 = 1,887, and 1,785 with its own cut; past about 1,750 the coordinator rules a further move at T103e's insert.
- **T103g** carries T103e's cut if taken: 918 + 102 = 1,020 with its own cut taken, or 1,462 without it.
- **T103h** carries T103g's cut if taken: about 1,530 at T102g's 3.0 (1,734 at 3.4).

## 5. The Appendix A disagreements

`lv01Rows`' rule over Appendix A (a C0 row whose hook names the leg at GATE-LIVE-0) gives 98 rows naming LV-02; four are GATE-LIVE-1 only (REQ-RUN-307 and -336, CELL-02a; REQ-PLAT-526, CELL-02b; REQ-RUN-334, CELL-02d). The other 94 equal deliverable 4's list with REQ-KRN-136 added (90 COMPOSED, 4 HOST), and the 11 spine rows equal the part tables' `· spine` marks. The readings where the leg data, the spec or the contract differ from a row's hook:

1. **REQ-SEC-517 (spine)** is hooked LV-02 COMPOSED at GATE-LIVE-0, but its only LV-02 condition, INJ-02m, is a scope record at GATE-LIVE-0 (Q3; P6): materialise writes through `node:fs`, so no `ExecHandle` aim reaches it, and a run stopped inside its materialisation resumes `instruction_not_bound` (ADR-319 decision 9; D-T94n-2). It holds; GATE-G1's readout names it beside the spine count (at most 114 of 118 claimable, unchanged).
2. **REQ-RUN-321 and REQ-POS-206** are hooked at GATE-LIVE-0; INJ-02g and INJ-02p are `seam-finding` (D-FIX.7-1), so both hold (the contract's note at :94).
3. **REQ-POS-803 and REQ-RUN-341** are hooked at GATE-LIVE-0; INJ-02j is their only condition reaching the attempt cap, and it is a scope record (Q2; gap 2), so both hold. D-T103c-1 (kind D) carries gap 2 to REC.2.
4. **REQ-ARCH-802 and REQ-ARCH-908** are hooked LV-02 COMPOSED at both gates, while §3.4.2 (c) leaves them undefinable without added runs: recorded unscorable by `EXIT_ROWS`, never passed, decided at exit (AC6; D-T40-3, D-T20-3).
5. **REQ-KRN-136** is in Appendix A at GATE-LIVE-0; the contract's body lists 93 rows without it, and its :72 note adds it. The note governs: 94.
6. **REQ-POS-903 and REQ-RUN-442** are COMPOSED rows whose LV-02 conditions are HOST (HOST-02r, HOST-02q). A HOST branch never passes a composed row alone (T102e's rule): each also needs its composed branch from the runs (each step attempt's fencing key, `ledger.ts:379`; the runs' own inspect reads), or reads `not-run` for it.
7. **REQ-RUN-100 and REQ-RUN-318** are LV-01's rows (hooked LV-01), evidenced on LV-02's cells by lines 112 and 118; they are not among the 94. REQ-RUN-100 holds at GATE-LIVE-0 if P7 finds no public failed-append path.
8. The contract's Load line pins `134431b2…`; Amendment 2's `116c9cc4…` is current and changes no LV-02 line but REQ-KRN-136.

## 6. Choices and points for the coordinator

- **P-A: one case per job.** The plan's jobs mix two cases at 3 + 2 (§ 3), but `Lv01Job` is one case at K (`legs/lv01.ts:66–73`) and the eval runs every case of its version at one replicate count (`eval-path.ts`' `walk`). **Drafted:** each kill point's job runs one case at K = 5, the one the plan gives three of that job's runs: `mid` and `b3` on `ts-07-large-output`, `b4` and `appr` on `ts-01-tamper`; `c02c` on `ts-07-large-output` at K = 3. Five jobs, 23 runs, USD 6.90 reserved, each case at two kill points. **The alternative:** nine one-case jobs (each kill point at 3 + 2), the same runs and spend, nine pauses. The coordinator rules before T103a's insert. **Ruled:** agreed (ruling 2 for T103, point 13).
- **P-B: "real SIGKILLs" at fixture.** Ruling 1, point 5, puts real `/usr/bin/sandbox-exec` and real SIGKILLs in named real cases, gated, or in landed real files. **Drafted reading:** a fixture case may SIGKILL only an engine child it started, by its own handle, over the fixture backend (no real sandbox, no real command group), in T73's crash-child form (`effects`' `test/crash/harness.ts:112–155`, which the gate already runs). A SIGKILL aimed over the real backend comes only in T103's `LV02_KILL_REAL` case, T103g's pre-flight and the paid jobs. If the coordinator reads the point the other way, each part's fixture kill cases move behind a gate flag, and AC8's fixture report is made by the gated command. **Ruled:** agreed (point 13).
- **P-C: the HOST cells' stores.** The contract (:26, :40, :41) binds the HOST cells to the LV-01 gate run's build and stores; the leg data name LV-02's own (corrections :35, "a copy of a live LV-02 store"; amendments :27, :28, "each existing LV-02 job"). **Ruled** (ruling 2 for T103, point 5, as both reviews supported): the HOST cells bind through `bindHostCell` to a gate run that reads leg `LV-01`, with the job's own artifact and stores, ruling 1 for T102's Q2 form for LV-03. The LV-01 gate run's own build cannot bind them, since LV-02 builds after FIX.18's `sdk` change. HOST-02f's patched copies are never a report store.
- **P-D: the base writer steps.** AC2's superseded writer and two writers are T103b's; INJ-02k and INJ-02l ride inside them and are T103d's (ruling 1's table). **Drafted:** T103b lands the two steps as parameterised functions (pause past the lease and continue; a second engine on the same home), and T103d's conditions call them with their riders. No move proposed. **Ruled:** agreed (point 13). With FIX.18's form, the takeover's taking engine is built with the job's eval bound (T103b's deliverable 3; review B's X1).
- **P-E: FIX.18's named cut.** The sweep's refusal is load-bearing for every kill's resume, not only CELL-02c: an engine's start-up sweep runs before an eval can register (T94h; ADR-313's "the eval does not wait for the start-up sweep"), so without the refusal E2's sweep resumes the killed subject with the host's inputs. **Drafted:** the cut is as ruled, but it is taken only if P1 shows an order in which the eval's registration precedes the sweep's resume of its subjects; otherwise FIX.18 carries its refusal past its stop and the coordinator rules. **Ruled:** folded into ruling 2 for T103, point 2. FIX.18 binds the eval's mapping at the engine's construction, so the start-up sweep itself resumes a bound subject, and only an unbound eval subject is refused (`eval_operation_unmapped`). Draft-1's cut (the refusal, to T103e's pre-check) is withdrawn; FIX.18's named cut is now (c)'s no-second-score clause, only on the coordinator's ruling (§ 4).
- **P-F: FIX.18 stamps no requirement id** (FIX.17's form): its rows close at `live-executed` in LV-02's cells, and it adds no `reqindex` line. **Ruled:** agreed (point 13).
- **P-G: the reply after job 5.** Ruling 1, point 7, sets `PAID-JOB-n` after each of the five jobs and `PAID-GO-n` for the next; after `PAID-JOB-5 T103h` no job is next. **Drafted:** the worker waits, and runs the after-gate case and the records only after a coordinator reply. **Ruled:** that reply begins `AFTER-GO T103h` (ruling 2 for T103, point 13), everywhere; the word "gate" stays out of a reply word.
- **P-H: T103h's price.** T101e, its model, measured about 5.0 times its raw and T102g about 3.0. At 5.0 T103h's 380 raw reads about 1,900. Re-price it at its insert from T103a to T103g's measured rates; if T103g's cut moved the pre-flight here (+442 at 3.4), rule a move before T103h starts. **Ruled:** re-price T103h at its insert from T102g's measured rate, about 3.0 with the shared helpers (point 13): about 1,140, and about 1,530 with the pre-flight.
- **P-I: the lease in a fixture case.** INJ-02k needs E1 paused past its lease. A case never sleeps on the wall clock (FIX.15's rule 5), so the fixture form needs a public lease or clock input reaching the engine child; T103d's worker reads it first, and a missing one is a stop. The paid job waits the real 30 s lease inside its own step. **Ruled:** the composition's clock (`Lv01Deps.clock`) is the public route (review A's replacement 28), with the stop kept as the fallback (point 13).
- **P-J: the review record's directory** is written `docs/planning/reviews/<day>_insert-T103-split/`, where `<day>` is the record commit's `date -u +%F`, so no insert script fills it with a full stamp (T102's Plan-extensions correction of 2026-12-23T06:57:35Z). **Ruled:** agreed (point 13).
- **P-K: the kind-V count.** 34 OPEN rows name T103 or LV-02 at `40141b5e` (not about 38): 27 are unblocked by T103 at GATE-LIVE-0 (D-T9-1, D-T21-2, D-T23-2, D-T23-3, D-T24-2, D-T25-1, D-T28-4, D-T33-2, D-T36-3, D-T37-3, D-T38-2, D-T39-1, D-T40-1, D-T41-2, D-T42-1, D-T42-2, D-T48-2, D-T52-3, D-T63-1, D-T66-2, D-T73-1, D-T77a-2 for REQ-KRN-136, D-T78-1, D-T78a-1, D-T89-2, D-T95a.1-1, D-T95b-2); D-T20-3 and D-T40-3 are GATE-G2's; D-T37-4, D-T65-2 and D-T84-3 are T121's; D-T41-1 is LV-01's REQ-RUN-318 (its binding is AC5's); D-T101d-1 is REC.2's. D-FIX.7-1 names INJ-02g and -02p. T103f's insert counts again. **Ruled:** agreed, 34 OPEN rows and 27 kind-V (point 13; both reviews counted the same by script).
- **P-L: the one fixable defect.** As ruling 1 for T102g, point 1, gave T102g, T103h may fix one defect in T103g's pre-flight test code and run it once more; a defect in landed product code or another part's code is a stop. **Ruled:** agreed (point 13).
- **P-M: the designed readings' form.** Q5's two designed readings (INJ-02i's `cancelled` end, INJ-02o's deny) are each a `DESIGNED` entry (`legs/evidence.ts:22`) with T100d's case extended, in ADR-397's own form ("a fourth designed not-scorable reading would be a change to `DESIGNED` and its case"), as FIX.14 added ts-06's (ADR-407): `assembleLegReport` reads designed cells from `DESIGNED` alone (:212, :243–250) and no parameter carries one (review B), so the coordinator's Q5 ruling at T103d's insert authorizes the entries. Each unscored designed reading needs a registered `outcome.not-scorable-reason@1` value; none registered is a stop for the operator. The coordinator's Q5 ruling at T103d's insert names each value. **Ruled:** P-M as drafted is replaced by review B finding 2 (ruling 2 for T103, point 4): each designed reading is a `DESIGNED` entry with T100d's case extended, in ADR-397's form, which is the one change to T100d's file this division makes; a reason with no registered value stops for the operator.
- **P-N: CELL-02c and FIX.18's refusal.** CELL-02c's expected reading is the restart's sweep itself advancing the two suspended runs (corrections line 11). With FIX.18's refusal, a sweep that runs before the eval registers refuses them, and the eval, not the sweep, resumes them. So CELL-02c needs its eval registered before its restart's sweep (the plan's § 2). **Ruled:** folded into ruling 2 for T103, point 2. The restart's engine is built with the `c02c` job's eval bound, so its sweep itself advances the two suspended subjects on their case's inputs; no order question remains. If FIX.18 stops for a `contracts` change or a new package, the operator's points (REQ-PLAT-315 and REQ-POS-405's boot sweep held, or CELL-02c and INJ-02i unscored) decide it.
- **Registered codes only.** No refusal in any part needs a new code. The drafted readings reuse `recovery_unsupported` (gap 2), `instruction_not_bound` (INJ-02m), `resume_code_mismatch` (INJ-02n), `held`, `parked`, `closed` (`RESUME_REFUSALS`, `contracts`' `run/vocabulary.ts:246–253`), `superseded` or `ledger_unavailable` (INJ-02k), `resume-invalidated` (INJ-02o), `fence_unavailable` (HOST-02r), `schema_version_unsupported` and `nondeterminism` (HOST-02f), `budget_insufficient` (the line check) and `eval_operation_unmapped` for FIX.18's refusal (ruling 2 for T103, point 2). A refusal needing another code is a stop; the coordinator then writes the operator point with the smallest `contracts` change.
- **No operator point** needs an answer now (ruling 2 for T103, point 16). FIX.18's stop (point 2) and INJ-02s's no-external-call case (point 6) become operator points only if they arise.

## 7. The planner's findings, re-checked at 40141b5e

- `legs/lv01.ts:352–353` applies an injection's `sandbox` wrapper only over `deps.sandbox`; T102g's job file passes the composition's own sandbox (`own`, `test/lv03-job.test.ts:296–300`). Confirmed: aiming on the real backend needs no package change.
- **Gap 1:** `eval-path.ts`' `ask` (:474–506) returns nothing while no eval runs, maps a resume by `byRun` (in memory) and makes a fresh workspace only for a launch with an operation; the scorer's seams read `now.subjects` (:571–580), which only `ask` fills. ADR-313 decision on "a resumed eval subject" (`docs/adr/ADR-313-the-composed-eval-path.md:46`) and D-T94i-1 reading (6) say so. Confirmed in the code; P1 confirms it by a case.
- **Gap 2:** `run-tools.ts:939` `REEXECUTED = ["write", "edit"]`; `run-takeover.ts:333` refuses any other step `recovery_unsupported`; `tools`' `classifyShell` (`shell.ts:56–57`) gives `observe` only to a proven read-only argv; `effects`' `RECOVERY_TABLE` and `recoveryAction` (`recovery.ts:28–45`) name `reexecute` for an in-doubt or settled-unknown `observe` effect whose plan re-executes it (a B3 cut leaves the effect `in_doubt`; review B finding 12). Confirmed; P5 confirms it by a case.
- `composed-engine.ts`: `inputs.sandbox ?? fields.sandbox` (:599); `inputsOf` asks the eval path first (:642–643); the sweeper and the resume handlers both go through `resumed` (:744–750, :915–918). `ledger.ts:1786` reads a dead holder `holder_dead`. `legs/jobs.ts:55–63` holds LV-02's 20 and CELL-02c's 3. `legs/seams.ts:26` names only `model-request`. `sidecar.mjs:16–17` ("the channel is the lifeline"). `effects`' `crashChild` (`test/crash/harness.ts:112`) kills by its own handle and checks `signalCode`. All confirmed.
- **One differs:** the plan's mixed-case jobs (P-A).

## 8. Contracts that name T103 or LV-02, and the notes the division calls for

`git grep` at `40141b5e` over `docs/tickets/` finds 72 contracts naming T103 or LV-02, besides the manifest and DEFERRALS.
- **Landed contracts** (frozen; they name T103 or LV-02 as a later owner, and the DEFERRALS rows and D-T103-1 carry the routing; **no note**): T9, T20, T21, T23, T24, T25, T28, T33, T36, T37, T38, T39, T40, T41, T42, T46, T48, T52, T61, T63, T65, T66, T73, T77a, T78, T78a, T84, T89, T89a, T90a, T93b, T94, T94c, T94f, T94g, T94g.1, T94h, T94j, T94k, T94n.2a, T94n.3, T94n.6, T94n.6a, T95, T95a, T95a.1, T95b, FIX.3, FIX.7, T100, T100e, FIX.8, FIX.12, HUMAN-H3, T101, T101b, T101d, FIX.16, T102a to T102g.
- **T103** (107): **one note**, by the coordinator in a records commit before T103's worker starts (`T103/scope.md` § 3).
- **T106** (110; "Depends on: … T103 …"): **a note at T103h's insert**: read T103h, whose close lands LV-02's gate stores and evidence.
- **T107** (111; its order through T106): **a note at T103h's insert**, the same reading.
- **GATE-G1** (112; depends on T103; LV-02's line, :17): **a note at T103h's insert**: LV-02's line runs in T103h; the claim report is `docs/build/reports/lv02-g0/`; the readout names REQ-SEC-517's hold beside the spine count, and each LV-02 row held by a scope record.
- **T121** (129; LV-02's GATE-LIVE-1 half): **a note at T103h's insert**: the G1 half reuses T103 to T103h's parts by name, with D-T103c-1's gap and INJ-02j and -02m's records to be read at G1.
- **T105** names only LV-02's CELL-02a at G1; **GATE-G2** and **HUMAN-H4** name LV-02's G1 lines; **T104** and **T115** do not name T103 or LV-02; **REC.2** reads LV-02 through its D-rows: no note.

## 9. The validator, and the PHASE LOG lines' sizes

`check-build-memory.sh` ran in tree mode, in the foreground, at 2026-12-23T09:53:29Z (its first run named FIX.18 as stamping two rows, from ids its "Requirement IDs" section cited; that section was reworded to name none, and the run was repeated once on the same copy), over a fresh `git archive` of 40141b5ec27c25f61dad86f7ef52f2b5ca00734a in the drafter's scratch directory, with TMPDIR and a `mktemp` shim there and `--json` to a scratch path. Placed: T103's amendment note (`T103/scope.md` § 3); FIX.18's row directly after `107` and T103a to T103h's rows after it and before `108`; the nine contracts; the nine Plan extensions lines; the division line and the nine `inserted` lines in the PHASE LOG; the last CURRENT STATE edit (`nextTicket` T103h, `lastCompleted` T103g); FIX.18's OPEN FINDINGS line at its insert; the notes on T106, T107, GATE-G1 and T121 (T103h's insert). `<chainTip>` read `stevenvitali/heniochos-spec1-t102g`, `<base>` `40141b5e`, `<rounds>` `1`, `<date>` the stamp above (its day in the PHASE LOG lines and the notes), `<day>` its day.

- **Result:** no violations; 148 warnings. 147 are `BUILD/tools/accepted-warnings.txt`'s 147 lines, all seen. The other is the expected `~ ledger: LEDGER nextTicket 'T103h' is not the lowest chain row that has not landed ('T103'; …)` (only the last edit was placed; each insert in turn sets `nextTicket` to its own part). No part adds a `reqindex` line. The copy was deleted afterwards.
- **PHASE LOG `inserted` lines, in bytes with their placeholders** (each at most 2,048): FIX.18 1,242; T103a 1,454; T103b 1,378; T103c 1,338; T103d 1,456; T103e 1,462; T103f 1,364; T103g 1,346; T103h 1,540. Filled as the validator's copy filled them: 1,265; 1,477; 1,401; 1,361; 1,479; 1,485; 1,387; 1,369; 1,563. The division line (`T103/scope.md` § 4): 893 with its placeholders. After the run, two checkpoint prices were corrected in T103a's and T103e's text (T103a's PHASE LOG line grew by 24 bytes, counted above); nothing the validator reads changed in kind. No line's event word is one the START bars (`inserted`; the division line's `divided`, T102's precedent).

## 10. rev-3: every change from rev-2

Reviser: claude-code/claude-opus-5-5/xhigh, 2026-12-23T10:44:01Z, at `40141b5e`, read-only, under the coordinator's revision START (`docs/planning/work/_coordinator/2026-12-23-T103-split-revision-start.txt`, SHA256 1e3ee20954bc8a334e7192e79adf4036efcc24594a3bc2ff64f9968d85cdf15d), carrying out ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375), points 2 to 14. Every input and all 20 rev-2 files were re-hashed before reading, each matching. Every review replacement in rev-2 stands except where a point below rewrites it. New code citations were read at `40141b5e` one file at a time: `sdk`'s `eval-path.ts`, `composed-engine.ts`, `live.ts`, `composed-resume.ts`; `evals`' `runner.ts`, `scoring.ts`; `ledger`'s `ledger.ts:549–575`, `sqlite.ts:644–650`; `sandbox`'s `fence.ts:195–210`; `reference-agent`'s `test/support.ts:45–55`, `test/lv03-job.test.ts:224–243`, `test/legs/evidence.ts:18–30`, `test/legs/evidence.test.ts:238–263`; ADR-313:40–56 and ADR-357's decisions.

### 10.1 By ruling point

Each entry says first whether a review replacement already carried the point.

- **Point 2, FIX.18's form.** Carried in part: review A's 1, 2, 14, 15, 17, 18 and 21 to 25 and review B's 1 to 4, 13 and 37 named the defect and routed the form to the coordinator. rev-3 writes the ruled form.
  - **FIX.18's contract, rewritten:**
    - its Goal, now with the sweep's order and the replayed start;
    - the P1 readings its insert reads, now eight, each confirming a premise;
    - its re-anchor list, adding `live.ts`, `buildOf`, `headerOf`, `sweep_pending`, `composedSweeper` and the runner's `trial`;
    - deliverables (a) to (d) as numbered 1 to 4, and 5 for the versions, records and T103's P1 case reversed;
    - AC1 to AC6, a case and a mutant for each of (a) to (d), in the checks table;
    - the stop with its two operator points: REQ-PLAT-315 and REQ-POS-405's boot sweep held at GATE-LIVE-0 (113 of 118 spine rows), or CELL-02c and INJ-02i run unscored. A change outside `sdk`, such as `evals`' runner, is the same `PLAN-CHECK FIX.18`, ruled by the coordinator;
    - the `sweep_pending` reading, a point left to the worker;
    - its price;
    - the note for T103a to T103h.
  - **FIX.18's ledger lines:** § 0's eight readings, the chain row, the Plan extensions and PHASE LOG lines, the OPEN FINDINGS lines, the close notes, the stop's operator points in § 6, and § 8.
  - **The other parts:**
    - T103's P1 row (what it reads, and its route to point 2's form);
    - T103's deliverable 2, whose construction inputs stay open for T103a's binding;
    - T103's D-T103-1 row and its amendment note;
    - T103a's goal, re-anchor, deliverable 7, AC4 mutant, stop and ledger lines;
    - T103b's deliverable 3 (the taker built with the eval bound; review B's X1);
    - T103c's INJ-02n deliverable 4, its stop and its Plan extensions line;
    - T103d's re-anchor, INJ-02i deliverable 1, INJ-02k's taker, the stop and its ledger lines;
    - T103e's re-anchor, deliverable 1, AC1 mutant, stop and ledger lines;
    - T103f's REQ-PLAT-315 and REQ-POS-405 readings, which replace review B's replacement 37 bullet;
    - notes §§ 1, 3, 6 (P-E, P-N) and 8.
- **Point 3, INJ-02l.** Carried in part: review B's replacement 1 left INJ-02l's `held` form to the coordinator. rev-3 adds:
  - T103d's deliverable 3 `held` sub-bullet: a model-free extra process binds no eval and is refused `eval_operation_unmapped`. The re-anchor reads which request reaches `held`, and the coordinator rules at T103d's insert;
  - T103d's AC3, its check row, the re-anchor bullet and the stop's exception;
  - T103d's ledger lines (the Plan extensions, PHASE LOG and Deviations entries, and § 8).
- **Point 4, the designed readings.** Carried: review B's 5 to 7, 12, 13 and 40. rev-3 adds "the one change to T100d's file this division makes" to T103d's Q5 bullet and deliverable 6 (with ruling 1's point 9 for T100 to T100e otherwise), to T103f's designed-readings bullet and to notes P-M.
- **Point 5, P-C.** Carried in part: review B's 27, 30 and 38. Review A's 34 left the T106 note open; rev-3 writes it as ruled. Also changed:
  - T103e's goal, its re-anchor bullet, its deliverable 5 (patched copies never a report store) and its deliverable 6's citation;
  - T103e's Plan extensions line;
  - notes P-C and § 2's HOST row.
- **Point 6, INJ-02s.** Carried in part: review B's 24 to 27, 31 and 33 (the unattended branch). rev-3 adds:
  - the kind-D row D-T103e-1, opened at T103e's close only if no public call is `external` (T103e's ledger lines § 6, written whole). It also appears in T103e's deliverable 2, its Plan extensions and PHASE LOG lines and § 8;
  - the coordinator's confirmation at T103e's insert, with the operator point only if a waiver is wanted (point 16);
  - T103f's REQ-SEC-635 reading;
  - the B3 repeat's stop in T103c (fresh authority asking by default with no channel). It answers review A's cross-part note on T103c, which had no replacement.
- **Point 7, HOST-02r and P8.** Carried in T103e: review B's 28, 32 and 34. Not carried, and written in rev-3:
  - T103's P8 row, as the store input and the writer fence, never a compute fence (review B's X2);
  - T103e's Depends on: T61 is replaced by T23 (`createLedger`'s writer fence; D-T23-3 is HOST-02r's row), and SD-097 leaves its shared decisions;
  - T103e's AC3 mutant (the job's fenced store given), its check row, a re-anchor bullet for P8's input, and its ledger Deviations.
- **Point 8, REQ-POS-903's composed branch.** Already carried whole by review B's 28, 35, 36 and 41. No change.
- **Point 9, the teardown.** The start-time check was carried by review A's 5 and 6. Not carried, and written in rev-3:
  - the LV-03 gap's OPEN FINDINGS line (owner REC.2) in T103's § 4, for the records commit before T103 starts;
  - its reach, in T103's deliverable 4: it binds only an LV-03 re-run, which takes T103's form;
  - `fence.ts:199–208` in T103's START confirmations.
- **Point 10, P2's fallback.** Review A's 8 carried P2's reading only. rev-3 writes the pre-ruled fallback in T103's P2 row: the plain child; then the resolve hook's `vitest` stand-in; then a harness-spawned process running the engine on its own main thread, with no worker pool or fork, killed by its own spawn handle, its SIGKILL proven to end the engine, its sidecar and every group. If neither works, stop. Also:
  - the stop clause (P2 only if neither form works);
  - ADR-432's line;
  - T103's START note in § 4.
- **Point 11, the cuts.** Review B's 9 carried a cascade at draft-1's prices, with the move left as an option. rev-3 makes these changes:
  - T103b's cut now goes to T103c, in T103b's contract and ledger lines. T103c's re-anchor, checkpoint, ledger lines and D-T103-1 note now carry it;
  - T103's and T103a's cuts are taken at their own checkpoints if the measure calls for them;
  - T103d's re-priced cascade is in its contract and § 4. Every part is re-priced (§ 10.3).
- **Point 12, the cross-part notes.**
  - T103d: INJ-02i's five charges were not carried. They are now in deliverable 1, AC1 (case and mutant), the check row, the re-anchor, the stop and the ledger lines, and in T103's P11 row with its route.
  - T103e: the `gcBatch` mutant is dropped and the reason given in AC1, with the line corrected to `test/support.ts:48` (review A cited :51). The waiting third trial is answered or cancelled by the job (deliverable 1, AC1 mutant, check row, T103's P12).
  - T103g: the signal-death exemption (review A's 10 covered only T103's real case) is in deliverable 6, AC6 and the ledger line. The same exemption is in T103h's PAID-READY bullet and items 7 and 9.
  - T103c to T103e: the resume-mode line is added to each goal.
- **Point 13, the drafter's points.**
  - P-A, P-B, P-D, P-F, P-J, P-K and P-L are marked agreed in notes § 6, and in T103a's and T103h's references.
  - P-G: `AFTER-GO T103h` replaces the drafter's reply word everywhere (T103h's item 5 and its START note, its ledger lines, notes P-G).
  - P-H: T103h is re-priced from T102g's measured rate of about 3.0, giving about 1,140 (contract, checkpoint, ledger lines, notes).
  - P-I: the composition's clock route was already in T103b by review A's 28. rev-3 marks it as ruled with the stop as fallback, and rewrites T103d's re-anchor and host-safety lines.
  - P-M becomes point 4, and P-N is folded into point 2 (notes).
- **Point 14, the advisories without replacements.**
  - Review A finding 9, `spendOf`: review A's 11 carried P11's reading. rev-3 adds what reads it: T103a's step adds any cut-off call's charged bound so a job's logged spend is never below its bill (deliverable 7, AC4 mutant), T103h records that spend per job (item 5), and P11's route.
  - B7: T103e's AC1 (the waiting run, the order and the bound not observable), its check rows, T103's P12 and T103f's reading.
  - B9: T103c's deliverable 3 (r5 reaches its verify step only if the surfaced unknown lets the run continue, else the coordinator rules) and its ledger § 8.
  - B10: T103c's AC1, AC3 and AC4 and T103d's AC1 mutants rewritten to edit this part's own step or reading, with their check rows.
  - B12: T103's P5 row and notes § 7 now say in-doubt or settled-unknown.
  - B14: T103d's deliverable 3 reads each extra process's own transport.
  - B15: T103's Q7 condition 4 (no CLI process unless an engine child) and T103d's deliverable 1 (the CLI's process).

### 10.2 Consistency changes that follow from accepted findings

- **`boundClaims` in place of `LV01_BINDINGS`** where rev-2 still named the latter after review A's 27 (finding 12): T103b's AC6, its re-anchor (`lv01-bindings.ts:46–52`, :58) and its Plan extensions line; T103g's deliverable 2 and its Plan extensions line.
- **T103's AC2 and its check row** gain the mutant "the second request queued" (review A finding 4; replacement 3 changed the AC's text only).
- **T103's checkpoint paragraph** carries a per-file size table.
- **Each file's title** reads "(draft-1; rev-3)" where it said "(draft-1)". notes.md gains a two-line header.

### 10.3 The re-priced figures

Raw at 3.4, with 2.9 beside it. The sources of each rise: review A's findings 4 to 7 (T103) and 6 (T103a); point 2's price for FIX.18; points 3, 4, 12 and B10 for T103d; point 12 with B7 and point 7 for T103e; B9 and B10 for T103c; the clause readings for T103f.

| part | raw rev-2 → rev-3 | ×3.4 | ×2.9 | checkpoint priced | stop past | named cut (raw, 3.4) → to | after the cut |
|---|---|---:|---:|---:|---:|---|---:|
| T103 | 480 → 525 | 1,785 | 1,523 | 969 | 1,050 | real case with P4 (55, 187) → T103a | 1,598 |
| FIX.18 | 300 → 340 | 1,156 | 986 | 663 | 720 | (c)'s no-second-score clause (35, 119) → REC.2 row, on a ruling | 1,037 |
| T103a | 500 → 530 | 1,802 | 1,537 | 1,292 | 1,350 | `appr` (75, 255) → T103d | 1,547 |
| T103b | 450 → 450 | 1,530 | 1,305 | 748 | 850 | failed append group (45, 153) → T103c | 1,377 |
| T103c | 400 → 405 | 1,377 | 1,175 | 833 | 900 | INJ-02n (75, 255) → T103d | 1,122 |
| T103d | 420 → 440 | 1,496 | 1,276 | 755 | 850 | INJ-02o (65, 221) → T103e | 1,275 |
| T103e | 480 → 490 | 1,666 | 1,421 | 867 | 950 | HOST-02f's fourth patch (30, 102) → T103g | 1,564 |
| T103f | 480 → 485 | 1,649 | 1,407 | 859 | 900 | shared-check rows `NO_PREDICATE` (80, 272) | 1,377 |
| T103g | 400 → 400 | 1,360 | 1,160 | 816 | 850 | the pre-flight (130, 442) → T103h | 918 |
| T103h | 380 → 380 | 1,292 (1,140 at 3.0) | 1,102 | `PAID-READY` | 1,200 | none (the paid runs) | — |
| **all** | 4,290 → 4,445 | **15,113** | **12,891** | | | | |

**T103d's cascade with point 11's move** (§ 4 has the table): alone 1,496; with T103a's cut 1,751, or 1,530 after its own cut; with T103a's and T103c's cuts 2,006, or 1,785 after its own. Before the move (draft-1's form at rev-3's prices) it was 2,159, or 1,938. The landing cascades: T103a 1,989 (1,734 with its own cut), T103c 1,530 (1,275), T103e 1,887 (1,785), T103g 1,462 (1,020), and T103h about 1,530 at 3.0 with the pre-flight.

### 10.4 The validator, and the PHASE LOG lines' sizes

- **The run.** `check-build-memory.sh` ran once, in the foreground, in tree mode, at 2026-12-23T10:58:30Z. It ran over a fresh `git archive` of 40141b5ec27c25f61dad86f7ef52f2b5ca00734a in the reviser's scratch directory, with TMPDIR and a `mktemp` shim there and `--json` to a scratch path.
- **What was placed:**
  - T103's amendment note;
  - FIX.18's row directly after `107`, and T103a to T103h's rows after it and before `108`;
  - the nine contracts;
  - the nine Plan extensions lines;
  - the division line and the nine `inserted` lines in the PHASE LOG;
  - the last CURRENT STATE edit (`nextTicket` T103h, `lastCompleted` T103g, `updatedAt` the stamp);
  - two OPEN FINDINGS lines: point 9's LV-03 teardown line and FIX.18's line at insert;
  - the notes on T106, T107, GATE-G1 and T121.
- **The fill:** `<chainTip>` read `stevenvitali/heniochos-spec1-t102g`, `<base>` `40141b5e`, `<rounds>` `2`, `<date>` the stamp (its day in the PHASE LOG lines and the amendment notes), `<day>` its day.
- **Result:** no violations, 148 warnings. 147 are `BUILD/tools/accepted-warnings.txt`'s 147 lines, all seen. The other is the expected `~ ledger: LEDGER nextTicket 'T103h' is not the lowest chain row that has not landed ('T103'; …)`. No part adds a `reqindex` line. The copy was deleted with the scratch directory.
- **PHASE LOG lines, in bytes** (with placeholders, then filled; each at most 2,048):

  | line | with placeholders | filled |
  |---|---:|---:|
  | FIX.18 | 1,336 | 1,359 |
  | T103a | 1,490 | 1,513 |
  | T103b | 1,379 | 1,402 |
  | T103c | 1,365 | 1,388 |
  | T103d | 1,496 | 1,519 |
  | T103e | 1,511 | 1,534 |
  | T103f | 1,364 | 1,387 |
  | T103g | 1,346 | 1,369 |
  | T103h | 1,568 | 1,591 |
  | the division line | 893 | 928 |

  The event words are `inserted` and `divided`.

### 10.5 Points for the coordinator from this revision

- **FIX.18's named cut is new.** It is (c)'s no-second-score clause, to a REC.2 kind-D row, and it narrows point 2 (c), so it is taken only on a ruling. If the coordinator strikes it, FIX.18 carries no cut, since (a), (b) and (d) are load-bearing.
- **(c)'s single score may need a change outside `sdk`,** because `evals`' runner opens a scoring run for every trial it walks (`runner.ts:341–347`; `scoring.ts:163`). FIX.18's stop routes that case to `PLAN-CHECK FIX.18`, and the coordinator rules it.
- **`sweep_pending`:** while the bound sweep awaits a resumed subject's exit, `launch` refuses `sweep_pending` (`composed-engine.ts:771–773`), which reaches the runner as `subject_not_started` (ADR-313:47). FIX.18 reads and records the runner's next start against it, and T103a's stop names it.
- **The worst cascades pass about 1,750 at rev-3's prices,** although point 11 aimed below it:
  - T103d with T103a's and T103c's cuts reads about 1,785 after its own cut. Candidate: INJ-02n kept in T103c.
  - T103e with INJ-02o reads about 1,785 after its own cut.

  Each is re-priced and ruled at its insert (Q9). The likely cascade, T103a's cut alone, gives T103d about 1,530.
- **The waiting run is answered or cancelled:** for CELL-02c's third run, the choice is left to T103e's worker and recorded in ADR-438.

## 11. rev-4: the round-2 review and ruling 3

- The round-2 review's 31 replacements (`BUILD/returns/T103-split-review-2-return-1.md`), applied by script to a copy of rev-3, each matching once.
- The coordinator's ruling 3 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-3.txt`), point 2: (c)'s `evals` form is released. FIX.18 adds one optional `LocalTaskDeps` member in `evals` (0.3.0 → 0.4.0; `sdk`'s range `^0.3.0` → `^0.4.0`), answered by `sdk`. FIX.18 is about 470 raw, 1,598 at 3.4, and its named cut is a fallback past its stop. The division is about 15,555 at 3.4.
- The edits made by the coordinator, in FIX.18's contract and ledger lines and this file's size tables: the seam in deliverable 3; the versions in deliverable 5; Out of scope; AC5 and AC6; the stop on a change outside `sdk`; the size table and the named cut; the price lines; D-T103-1's note at FIX.18's close.
