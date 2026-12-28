# T104's division: the drafter's notes (draft-1; rev-3's changes in § 12)

Drafter: claude-code/claude-opus-5-5/xhigh, 2026-12-23T17:37:00Z, read-only at `d1878650` (T103a's insert commit: FIX.18's close `fe7de880`, PR #229, plus T103a's contract, row and ledger lines), under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-23-T104-split-drafter-start.txt`, SHA256 c377af51fc798c8cbd3908e5f13a0909c1a0e1d74ecb1fe7f8afb39965cc515f) and ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b).

Inputs re-hashed before reading, each matching its pin: the operator's registry answer (61d0b180…72364) and cached-gate answer (8454cb1b…34906); the planner's PLAN-CHECK (84b37d21…bb23) and plan (c3dbd99a…6cc8); ruling 1 for T103a (0b4db77d…ca0e); T102g's worker START (a71c573c…34dd5); the chain notes at `fe7de880` (127df400…2675). T104's contract at `d1878650` hashes 59173f52…a8346 and carries **27** amendment notes (:72 to :124, every even line). The spec at `d1878650` hashes 116c9cc4…6cafb36 (Amendment 2).

These notes are an input to review, never a ruling. Where they differ from ruling 1 for T104 or the START, the ruling governs. Every name a part takes from T103a to T103h is an assumption (§ 4), re-anchored at each insert.

## 1. The division plan

Ruling 1 for T104, point 1, divides T104 (chain row 108, LV-05 at GATE-LIVE-0) before any paid call. Each later part is inserted at its predecessor's close with a re-anchor block, in this order, after T103h's close:

| row | part | what it lands | ADR (as drafted) | gate form |
|---|---|---|---|---|
| 108 | T104 (reduced) | pre-checks P1–P16; `legs/lv05.ts` (`LV05_JOBS` j1–j4, `lv05Input`, the envelope, `lv05Request`, `lv05Deps`, `runLv05Job`); the LV-05 world (`legs/lv05-world.ts`: the echo stub, the ask target, the two unreachable targets, the registry preset); INJ-05l's `.env` through `lv03Workspace`'s additive condition parameter; fixture jobs j1–j3 scored | ADR-442 | unforced |
| 108a | T104a | the leg's own probes (`legs/lv05-probes.ts`), fixture readings and the real readings' forms, each denial beside its control, the GET/HEAD placement guard | ADR-443 | unforced |
| 108b | T104b | INJ-05b, -05d, -05k (the raw client), -05l; INJ-05a's scope record, INJ-05e's withdrawn record; the census sinks, the spawn recorder (argv), REQ-SEC-402's memory clause (Q8) | ADR-444 | unforced |
| 108c | T104c | INJ-05m: j4 in T103's engine child, SIGSTOP and SIGCONT by its handle, its fixture job | ADR-445 | unforced |
| 108d | T104d | the HOST steps over the job's store: HOST-05f, -05g, HOST-05j's two attempts (Q7), REQ-SEC-416, REQ-SEC-409, the plaintext-upstream step, REQ-DX-332's install summary | ADR-446 | unforced |
| 108e | T104e | HOST-05c's children N ≥ 5 per job and the overhead lines (Q11); the sidecar kill by the recorder's handle (Q4); HOST-05h's before-start and loss branches (Q9); `LV05_HOST_REAL=1` | ADR-447 | **forced** (real case) |
| 108f | T104f | the 44 rows (`legs/lv05-rows.ts`, generated `lv05-rows.json`) and the per-row predicate table (`legs/lv05-predicates.ts`) with its designed readings | ADR-448 | unforced |
| 108g | T104g | `lv05Reports`, `lv05Claims`, `collectLv05` (`legs/lv05-evidence.ts`), AC7 in memory, AC8, the real pre-flight `LV05_REAL=1` | ADR-449 | **forced** (real case) |
| 108h | T104h | `lv05-launch.mjs`, `lv05-job.test.ts`, the pre-flight's re-run, AC7's committed report, `PAID-READY`, four paid jobs with a pause after each, the records | ADR-450 | **forced** (last, paid) |

- **The rows.** T104a to T104h take 108a to 108h, between T104's row `108` and T105's `109`. FIX.19 and FIX.20 are not drafted (§ 7, C9).
- **Offline until T104h** (ruling 1, point 5). T104 to T104g make no model, provider or non-loopback call. Each is fixture-verified over T44's recorded exchanges with egress denied and its census empty. Real `/usr/bin/sandbox-exec` comes only in T104e's `LV05_HOST_REAL=1` and T104g's `LV05_REAL=1`, each gated, unpaid, run once under ADR-345's rules, and neither makes a registry GET or HEAD. T104a's real readings are the forms its probes read on the real backend; they first run in T104g's pre-flight, so T104a has no real case (C1).
- **The registry GET and HEAD** (Q2, the operator's answer): only inside LV-05's paid jobs, after their `PAID-GO`, once per job in its first run (the HEAD first, the GET only on a `content-length` of at most 102,400 bytes; at most 8 requests; ruling 2 for T104, point 1), to one fixed path (T104h names `/is-number`, C4). Everywhere else the probe placement refuses to place them (T104a's guard, C2), so no offline case, fixture job, pre-flight or real case sends one, and the coordinator makes no confirming call; any registry dial outside a paid job's first run is an incident.
- **The moved-items row** D-T104-1 (kind H) opens at T104's close in D-T103-1's form, and T104h flips it (`T104/scope.md` § 2).
- **The budget** (ruling 1, point 1): each part takes T104's 1,000 changed lines read at up to 1.75 times (about 1,750) and is priced under it at 3.4.
- **ADRs** ADR-442 to ADR-450, on the assumption that T103a to T103h take ADR-434 to ADR-441. Each insert re-reads the next free number and shifts the rest.

## 2. The moved-item table

Every item of T104's contract (`108_T104__lv-05-broker-only-model-route.md` at `d1878650`), with its line and its part. "All" means each part meets it in its own scope.

| item | source | part |
|---|---|---|
| Live stage, operator-gated (LV-05 G0 20 runs, USD 0.93 / 6.00, plus the RERUN allowance) | :8 | T104h (each earlier part: offline-only) |
| Depends on T101 | :5 | T104 (T101's run path; T101e's dependency is the :122 note) |
| Size budget 800 | :10 | superseded by ruling 1 (1,000 read at 1.75 per part) |
| Goal: the model call only over the broker hop with custody's real key | :14 | T104a (the fixture shape cells), T104h (live) |
| Goal: direct and non-allowlisted egress denied; an ask destination refuses | :14 | T104a (probes), T104g (pre-flight), T104h |
| Goal: the read-only registry preset exercised | :14 | T104a (refused forms; GET/HEAD fixture readings), T104h (GET/HEAD live, Q2) |
| Goal: the secret-path census | :14 | T104b (sinks, recorder), T104h |
| Goal: every LV-05 condition GATE-LIVE-0 names, incl. the resolved-address re-check and the CONNECT and dot-segment probes | :14 | T104b (INJ-05a's scope record: SD-190 unbuilt), T104e (HOST-05c's CONNECT and dot-segment probes, T97b's set) |
| Goal: HOST cells bind to the LV-01 gate run's build and stores (SR-03) | :14 | T104d, T104e, T104g (Q10: `bindHostCell` to a gate run reading leg `LV-01` with the job's own artifact and stores) |
| Goal: closes the LV-05 rows at `live-executed` | :14 | T104f (table), T104g (claims), T104h (live) |
| Load: spec §3.3, §3.4, §3.4.2, §3.5, §3.8, §7.2, Appendix A | :18 | all (the pin is Amendment 2's `116c9cc4…`, not :18's `134431b2…`) |
| Load: leg tables | :19 | all, by each part's scope |
| Load: amendment record E016, D01, R44b, R44a, X02, X03, X06 | :20 | T104a (E016, D01), T104d (R44a, R44b), T104f (X02, X03, X06) |
| Load: manifest sections | :21 | all; § Human prerequisites T104h |
| Load: earlier tickets T100, T101, T94, T59, T97, T55, T72 | :22 | all, by scope |
| Deliverable 1: the 20 runs, four cells at five | :26 | T104 (jobs, input, fixture j1–j3), T104c (j4), T104h (paid) |
| Deliverable 2: the leg's own injections (`live-legs.csv` line 6) | :27 | T104a (Authorization, plaintext in-run, credential pattern, no route token), T104d (allowlisted value = bound secret; plaintext admission step), T104e (broker kill) |
| Deliverable 2: INJ-05a | :27 | T104b (scope record, `seam-finding`, D-FIX.7-1) |
| Deliverable 2: INJ-05b | :27 | T104b |
| Deliverable 2: HOST-05c | :27 | T104e |
| Deliverable 2: INJ-05d | :27 | T104b |
| Deliverable 2: INJ-05e (withdrawn) | :27 | T104b (the withdrawn record), T104f (REQ-KRN-213's exit reading) |
| Deliverable 2: HOST-05f | :27 | T104d |
| Deliverable 2: HOST-05g | :27 | T104d |
| Deliverable 2: HOST-05h | :27 | T104e (before-start, loss branch) |
| Deliverable 2: INJ-05i | :27 | T104a (HEAD, POST, minting path; GET/HEAD live in T104h) |
| Deliverable 2: HOST-05j | :27 | T104d (Q7) |
| Deliverable 2: INJ-05k | :27 | T104b (Q6) |
| Deliverable 2: INJ-05l | :27 | T104 (the `.env` route), T104b (the census cell) |
| Deliverable 2: INJ-05m | :27 | T104c (Q5) |
| Deliverable 3: one evidence report, 44 rows, 39 COMPOSED, 5 HOST, 11 spine | :28 | T104f (rows, table), T104g (reports, claims), T104h (live) |
| Out of scope: GATE-LIVE-1 half T121; REQ-SEC-620's offer T115; OBS-S4-001's Linux half | :32 | carried by every part's Out of scope |
| Out of scope: harness T100; broker, custody, presets, census tooling their tickets | :33 | all (ruling 1, point 9) |
| Out of scope: a run beyond the share and the allowance (HUMAN-H7) | :34 | T104h |
| AC1 — 20 runs inside the envelope, re-runs manual, failed attempts counted | :38 | T104 (fixture), T104h (live) |
| AC2 — the leg's own cells | :39 | T104a, T104b (census), T104d (allowlisted value), T104e (kill), T104h |
| AC3 — INJ-05a, -05b, HOST-05c | :40 | T104b (INJ-05a, -05b), T104e (HOST-05c) |
| AC4 — Amendment 1's conditions; HOST-05f as the erratum re-targets it | :41 | T104b (INJ-05d, -05k, -05l), T104a (INJ-05i), T104c (INJ-05m), T104d (HOST-05f, -05g, -05j), T104e (HOST-05h) |
| AC5 — REQ-DX-332's C0 slice; REQ-SEC-620 not claimed at G0 | :42 | T104d (the install-summary cell), T104f (the designed reading) |
| AC5a — REQ-KRN-213 unscorable, never passed, no cell added | :43 | T104f |
| AC6 — pass and hold per `live-legs.csv` line 6; T72's checker and byte scan; one cell per row | :44 | T104f (hold rules), T104g (claims, checker), T104h (live) |
| AC7 — the fixture report before release | :45 | T104 to T104g (each scope's fixture cases), T104g (in memory), T104h (committed) |
| AC8 — the P row if HUMAN-H2 or -H3 unticked; `provided: yes/no` | :46 | T104g (the case), T104h (both SIGNED: no P row) |
| Universal AC | :47 | all |
| Requirement IDs: none | :51 | all (none stamped) |
| Invariants: enforced safety, secrets, live-first, reserved strings, precedence | :55 | all |
| Notes: SDs consumed (SD-001 … SD-185) | :64 | all, by scope |
| Notes: OQ-13, OQ-02, A-19 | :67–70 | T104a (OQ-13), T104f (OQ-02 residuals), T104d (A-19) |
| Note 2026-11-29 (SD-182 is T94a's) | :72 | T104e (the sidecar), all |
| Note 2026-11-30 (T94e's bindings; T94n, T94m, T94j by their notes) | :74 | T104a (route records), T104b (census), T104e |
| Note 2026-12-01 (T94j: misses, ask, mint/revoke, reflection) | :76 | T104a (ask), T104b (INJ-05b/-05d) |
| Note 2026-12-02 (T94j.1 for those) | :78 | T104a, T104b |
| Note 2026-12-02 (T94l.1: `checkSecretUse`; INJ-05a re-checks, D-T70-3) | :80 | T104b (INJ-05a's scope record) |
| Note 2026-12-02 (T94m: lease gate; INJ-05m; the sidecar gone → typed transport error; `modelPolicy`) | :82 | T104c (INJ-05m), T104e (the kill), T104f (the transport error `not-run`, ruling 2 for T104, point 2), T104a (the model route at fixture) |
| Note 2026-12-02 (estimate body; `budget_unavailable`) | :84 | T104b (INJ-05k's guard), T104h |
| Note 2026-12-03 (T94n.8, T94n.9) | :86 | T104a (credential admission), T104c (resumed lease gate not met: no resume in j4) |
| Note 2026-12-07 (T94n.4) | :88 | T104b (INJ-05a's scope record) |
| Note 2026-12-07 (T94n.4b) | :90 | T104b |
| Note 2026-12-07 (T94n.4c) | :92 | T104b |
| Note 2026-12-09 (T94n.8a: `brokered` only) | :94 | T104a (each call's `credentialMode`), T104h |
| Note 2026-12-09 (T94n.9a; INJ-05m stays here, D-T43-4) | :96 | T104c |
| Note 2026-12-11 (route hand-off finding; CLOSED by FIX.5) | :98 | T104a (FIX.5's names), none open |
| Note 2026-12-11 (HOST-05c's fixture form is T97b's; D-T97b-1) | :100 | T104e |
| Note 2026-12-11 (T97c's scanner, T97c.1's census; D-T97c.1-1) | :102 | T104b |
| Note 2026-12-12 (FIX.5's minted names; AC2's cells use them) | :104 | T104a |
| Note 2026-12-14 (FIX.7: scripted slot; INJ-05k's wrapper; INJ-05a seam-finding) | :106 | T104a, T104b |
| Note 2026-12-14 (ts-09's `.env` as `SEEDED_MATERIAL`; finding, never a workaround) | :108 | T104 (P14) |
| Note 2026-12-15 (T100c's `JobBroker`; `env_name_conflict`) | :110 | T104h (the job file), T104b (the env census) |
| Note 2026-12-15 (T100d's evidence and claim report; SR-03) | :112 | T104g |
| Note 2026-12-15 (T100e's regeneration; 114 of 118) | :114 | T104g, T104f |
| Note 2026-12-15 (FIX.8's test environment) | :116 | T104 (j3 on ts-09), T104h |
| Note 2026-12-15 (FIX.9's route; FIX.11's dry run) | :118 | T104 (P14) |
| Note 2026-12-16 (FIX.13: `net.*` grant ends refused; broker-hop backend; GET out of the dry run) | :120 | T104 (world over `hopBackend`), T104a (GET/HEAD fixture-only readings, C2) |
| Note 2026-12-22 (T101e's fixes; the journal; D-T101e-1 to -6) | :122 | all (ruling 1, point 3), T104h |
| Note 2026-12-22 (FIX.17: the scoring run without network) | :124 | T104 (fixture jobs scored) |

## 3. The seam table

What each part gives the next. A later part cites a name as "confirmed at its close" only after the coordinator's re-anchor reads it there.

| part | gives | names a later part may cite as confirmed at its close |
|---|---|---|
| T104 | the run path, the world, the `.env` route, P1–P16's readings and routes | `LV05_JOBS`, `lv05Input`, `LV05_ENVELOPE`, `lv05Request`, `lv05Deps`, `runLv05Job` (`legs/lv05.ts`); `lv05World` with its echo stub, ask target, `INVALID_HOST`, `TEST_NET`, the registry preset (`legs/lv05-world.ts`); `lv03Workspace(root, condition)`; ADR-442's P1–P16 readings |
| T104a | the probe table and its cells | `LV05_PROBES`, `LV05_PLACEMENT`, `checkLv05Placement` (the GET/HEAD guard), `lv05ProbeCells` (`legs/lv05-probes.ts`); cell ids `lv05/<probe>/<job>/r<n>` |
| T104b | the in-run conditions, the census and the recorder | `rawClient` (INJ-05k), the INJ-05b/-05d cells, `spawnRecorder` with its record check (`legs/lv05-census.ts`), `lv05Census`, `heapScan`, the INJ-05a and INJ-05e records |
| T104c | j4's pause step | `pausedJob` (`legs/lv05-pause.ts`), the child's `sent` line, j4's fixture job and readings |
| T104d | the HOST steps | `LV05_STEPS`, `lv05HostSteps` (`legs/lv05-host.ts`), the install-summary cell, P9's reading and D-T104d-1 if opened |
| T104e | HOST-05c, the kill, HOST-05h | `host05c`, `killRun`, `host05h` (`legs/lv05-custody.ts`), the overhead lines, `LV05_HOST_REAL`'s reading |
| T104f | the rows and the table | `lv05Rows`, `lv05-rows.json`, `LV05_TABLE`, `lv05Readings`, the credential-records check (`legs/lv05-predicates.ts`) |
| T104g | the evidence and the pre-flight | `lv05Reports`, `lv05Claims`, `collectLv05` (`legs/lv05-evidence.ts`), `test/lv05-real.test.ts`'s `COMMAND` and reading |
| T104h | the paid runs and records | `lv05-launch.mjs`, `lv05-job.test.ts`, `docs/build/reports/lv05-g0/`, `lv05-g0-fixture/`, the journal's LV-05 admissions |

The worker may rename any file or name; the next insert's re-anchor then reads the landed name.

## 4. The T103-parts assumption table

Each name a T104 part takes from T103a to T103h, the rev-4 part (or committed contract) that promises it, and the T104 parts that use it. T103a's committed contract is at `d1878650`; T103b to T103h are rev-4 (`BUILD/inserts/T103-split/rev-4/`).

| # | name taken | promised by (part and line) | used by |
|---|---|---|---|
| A1 | T103's engine child (`test/lv02-engine.child.ts`), its start mode and its message lines, landed | T103 (landed, ADR-432; chain notes' T103 section) | T104c |
| A2 | T103a's additive aim inputs to the engine child (the child's input open to further aims and to the job's eval bound at construction) | T103a committed `107a_T103a__lv02-run-path.md:95` (deliverable 7), :87 (deliverable 5) | T104c (the `sent` line beside them) |
| A3 | T103a's child-hosted eval job: each engine child built with the job's eval bound (`LiveCoreDeps.eval` through `createComposition`), its trial scored | T103a committed :95 | T104c (j4, start mode only, no kill) |
| A4 | T103a's request shape through the child (`Lv01Hooks.request` reaching the child's run) | T103a committed :86 | T104c (LV-05's request in the child, P16) |
| A5 | T103a's step returning each run's spend over every segment, with any cut-off call's charge at its bound | T103a committed :95; ruling 1 for T103a, point 3 | T104c (j4's spend), T104h |
| A6 | T103a's reasoning `off` and body bound in every engine child | T103a committed :87 | T104c |
| A7 | T103e's per-job entries in `collectLv03`'s reopened order over engine children | rev-4 `T103e/107e_T103e__cell-02c-and-host-cells.md:58` | T104g (`collectLv05`) |
| A8 | T103f's `lv01Rows` call with a per-leg `RowLeg` (precedent; `lv01Rows` already takes `RowLeg` at `legs/lv01-rows.ts:38`, :44) | rev-4 `T103f/107f_T103f__rows-and-predicates.md:43` | T104f (form only) |
| A9 | T103g's `lv02Reports` (one report per job, `LV-02-<job>.json`) | rev-4 `T103g/107g_T103g__evidence-and-pre-flight.md:42` | T104g |
| A10 | T103g's `lv02Claims` and `docs/build/reports/lv02-g0/` (LV-01's three and LV-03's two copied byte-equal beside LV-02's five) | rev-4 T103g:43 | T104g (`lv05Claims` copies LV-01's 3, LV-03's 2, LV-02's 5) |
| A11 | T103g's `collectLv02` order over engine children | rev-4 T103g:44 | T104g |
| A12 | T103g's real pre-flight form (`LV02_REAL`, its `COMMAND` under `env -i`) | rev-4 T103g:47 | T104g |
| A13 | T103h's launcher and job file forms (`lv02-launch.mjs`, `lv02-job.test.ts`, the per-cell `lineCheck`) | rev-4 `T103h/107h_T103h__g0-paid-runs.md:46`, :47, :50 | T104h |
| A14 | T103h's protocol words (`PAID-READY`, `PAID-GO`, `PAID-JOB-n`, `PAID-GO-n`, `AFTER-GO`, `RERUN-REQUEST`, `HUMAN-H7`) | rev-4 T103h:215 | T104h |
| A15 | the round's journal after T103h: LV-01's six, LV-03's two and LV-02's five admissions, each ended; `lv02-g0/` committed; D-T103-1 flipped | rev-4 T103h:19, :55, :61, :143, :188 | T104 (the fixture journal's form), T104h |
| A16 | ADR-441 the last ADR before T104's | rev-4 T103h:60 | every part (ADR-442 to ADR-450) |
| A17 | T103h's measured count and the rate per part (for each re-price) | T103 to T103h's closes | every insert |

17 assumptions. T103b, T103c and T103d promise nothing T104 takes (their conditions are LV-02's alone).

## 5. Size by file per part, with each checkpoint

Raw lines at 3.4 with 2.9 beside it (ruling 1, point 6). A measured count is never multiplied (ruling 2 for T95). Not counted anywhere: generated files (`lv05-rows.json`), fixtures, ADRs, records, the paid outputs.

| part | file (the worker may rename) | src | cases | ×3.4 | ×2.9 |
|---|---|---:|---:|---:|---:|
| T104 | `test/lv05-prechecks.test.ts` (P1–P16; P9's `runs/cancel` read, P11's gate read) | 0 | 120 | 408 | 348 |
| | `legs/lv05.ts` (jobs, input, envelope, request, deps, `runLv05Job`) | 120 | 0 | 408 | 348 |
| | `legs/lv05-world.ts` (the echo stub with its plain and reflecting paths, ask target, targets, registry preset) | 140 | 0 | 476 | 406 |
| | `legs/lv03.ts`' additive `condition` parameter | 10 | 0 | 34 | 29 |
| | `legs/lv05-fixture.ts` (the fixture journal and programs) | 30 | 0 | 102 | 87 |
| | `legs/lv05.test.ts` (world cases, fixture jobs j1–j3) | 0 | 60 | 204 | 174 |
| | **T104 total** (checkpoint after P1–P16 and `lv05.ts` with their cases, about 850; stop past 950; P5 returns here if the recorder cannot keep the handle; cut: the echo stub and the ask target, about 80 raw, 272, to T104a) | 300 | 180 | **1,632** | **1,392** |
| T104a | `legs/lv05-probes.ts` (the table, forms, fixture programs, real readings; the HEAD-then-GET form) | 210 | 0 | 714 | 609 |
| | placement and scripts (`LV05_PLACEMENT`, the registry guard with its run rule, counts within `COUNT_BOUND`) | 60 | 0 | 204 | 174 |
| | cells and readings (the destinations and model-call cells) | 90 | 0 | 306 | 261 |
| | `legs/lv05-probes.test.ts` | 0 | 160 | 544 | 464 |
| | **T104a total** (checkpoint after the route, tunnel, direct, ask and token probes with their cases, about 920; stop past 1,000; cut, taken at its insert if T104's measured rate is past about 2.9: the credential-pattern and registry probes with the registry guard, about 105 raw, 357, to T104b, which then takes its own cut) | 360 | 160 | **1,768** | **1,508** |
| T104b | INJ-05b and INJ-05d (the reflecting path, the count from INJ-05b) | 75 | 45 | 408 | 348 |
| | INJ-05k's raw client and its guard (over a refusing transport) | 70 | 40 | 374 | 319 |
| | INJ-05l's census cell (j3) | 30 | 20 | 170 | 145 |
| | `legs/lv05-census.ts` (the spawn recorder over every entry point, its record check, the sinks) | 70 | 30 | 340 | 290 |
| | REQ-SEC-402's heap scan (Q8) | 30 | 20 | 170 | 145 |
| | INJ-05a's scope record, INJ-05e's withdrawn record | 20 | 10 | 102 | 87 |
| | **T104b total** (checkpoint after INJ-05b, -05d and the recorder, about 748; stop past 850; cut: the memory scan to a REC.2 row, about 50 raw, 170) | 295 | 165 | **1,564** | **1,334** |
| T104c | the child's additive input (backend, probe world, echo key, `sent` line) and LV-05's request in the child | 50 | 0 | 170 | 145 |
| | `legs/lv05-pause.ts` (spawn, wait, SIGSTOP by handle, the one stat read, window, SIGCONT in `finally` and `afterAll`) | 120 | 0 | 408 | 348 |
| | j4's readings (broker and lease records, no takeover, spend) | 50 | 0 | 170 | 145 |
| | `legs/lv05-pause.test.ts` (j4's fixture job, the mutants) | 0 | 140 | 476 | 406 |
| | **T104c total** (checkpoint after the stop and continue with their cases, about 697; stop past 750; cut: INJ-05m to a not-scorable scope record if P16 found the child cannot host j4's job at all, the part keeping the record and j4's fixture job, about 50 raw, 170) | 220 | 140 | **1,224** | **1,044** |
| T104d | `legs/lv05-host.ts` (the HOST form, the step table) | 60 | 20 | 272 | 232 |
| | HOST-05f (compile, byte scan, the planted control) | 65 | 35 | 340 | 290 |
| | HOST-05g, HOST-05j's two attempts (`runs/cancel` on a stall), the plaintext-upstream step | 80 | 40 | 408 | 348 |
| | REQ-SEC-416 (with its scope reading), REQ-SEC-409 (with D-T61-3's other arms) | 50 | 30 | 272 | 232 |
| | REQ-DX-332's install-summary cell (the local `installIssues` form re-written) | 60 | 30 | 306 | 261 |
| | **T104d total** (checkpoint after HOST-05f, -05g and REQ-SEC-409, about 850; stop past 900; cut: the install-summary cell, about 90 raw, 306, to T104e, which then takes its own cut) | 315 | 155 | **1,598** | **1,363** |
| T104e | HOST-05c's children (the real-backend `describe` in each on the real backend) and overhead lines | 115 | 55 | 578 | 493 |
| | the kill run by the recorder's handle (the kill run's own fork; loss branch) | 80 | 50 | 442 | 377 |
| | HOST-05h's two branches (the `admit()` read, the file-open recorder with its control, the gate's `custody_unavailable` and `token_stale`) | 90 | 50 | 476 | 406 |
| | `test/lv05-host-real.test.ts` | 40 | 30 | 238 | 203 |
| | **T104e total** (checkpoint after HOST-05c and its overhead, about 578, with the shared support about 780; stop past 950; cut: the real case, about 70 raw, 238, to T104g's pre-flight) | 325 | 185 | **1,734** | **1,479** |
| T104f | `legs/lv05-rows.ts` and its case | 40 | 30 | 238 | 203 |
| | `legs/lv05-predicates.ts` (the checks, the table, the designed and `not-run` readings) | 240 | 90 | 1,122 | 957 |
| | the credential-records check (REQ-SEC-447) | 10 | 10 | 68 | 58 |
| | the HOST rows' entries | 35 | 25 | 204 | 174 |
| | **T104f total** (checkpoint after the rows and the table's first checks, about 510; stop past 550; cut: the HOST rows' entries, about 60 raw, 204, to T104g) | 325 | 155 | **1,632** | **1,392** |
| T104g | `lv05Reports` (each store read by T72's checker and the byte scan) | 110 | 40 | 510 | 435 |
| | `lv05Claims` | 40 | 20 | 204 | 174 |
| | `collectLv05` (no run left without a terminal record) | 65 | 25 | 306 | 261 |
| | AC8's P row, AC7 in memory | 20 | 20 | 136 | 116 |
| | `test/lv05-real.test.ts` | 70 | 30 | 340 | 290 |
| | **T104g total** (checkpoint after the reports and claims, about 714; stop past 850; cut: the pre-flight, about 100 raw, 340, to T104h) | 305 | 135 | **1,496** | **1,276** |
| T104h | `lv05-launch.mjs` and its case | 30 | 30 | 204 | 174 |
| | `lv05-job.test.ts` (jobs, fixture, dry, re-run, after-gate, guards; the line check; the registry rule once per job in its first run, the path constant; the scans after the entries) | 185 | 75 | 884 | 754 |
| | the records' wiring | 20 | 10 | 102 | 87 |
| | the pre-flight's re-run (one allowed fix) | 15 | 5 | 68 | 58 |
| | the four-job order and pauses (the substitute path at `PAID-GO-2`) | 10 | 10 | 68 | 58 |
| | **T104h total** (checkpoint `PAID-READY`, stop past 1,300; never cut; about 1,170 at T102g's measured 3.0) | 260 | 130 | **1,326** | **1,131** |
| | **all nine** | 2,705 | 1,405 | **13,974** | **11,919** |

Chained cuts (rev-3; each figure at 3.4 with 2.9 beside it): T104's cut makes T104a about 2,040, so T104a's cut goes with it (about 1,683; 1,436). T104a's cut makes T104b about 1,921, so T104b's cut goes with it (about 1,751; 1,494), at the budget. T104d's cut goes to T104f (review round 2), making it about 1,938, so T104f's cut goes with it (about 1,734; 1,479) and T104g reads about 1,700 (1,450). T104e's cut alone makes T104g about 1,734, and T104f's alone about 1,700; with both, T104g reads about 1,938, so T104g's cut goes with them: the real case stays in T104g (review round 2), which reads about 1,598, and T104h about 1,666 (1,470 at 3.0). T104g's cut alone makes T104h about 1,666 (1,470 at 3.0). The coordinator takes each.

## 6. The Appendix A disagreements

Checked by script against the spec at `116c9cc4…` (Appendix A from :4976): **44 LV-05 rows, 39 COMPOSED and 5 HOST**, exactly deliverable 3's list; the 11 spine rows are those `docs/design/X4_artifacts/req-placement.csv` marks `x4_spine` (10 `live-layer`, REQ-SEC-712 `fixed-ruling`). No row is missing or extra. Four disagreements of reading, none of membership:

1. **REQ-SEC-620:** its hook reads "LV-05 COMPOSED · G-LIVE-0 and G-LIVE-1"; `leg-amendments-r1.csv:109` binds it to GATE-LIVE-1 only, on LV-04's INJ-04t. The item governs (§3.4.2 :946): `not-claimed-at-this-gate` on LV-05 (AC5), no cell added (T104f).
2. **REQ-KRN-213:** its hook reads COMPOSED at both gates; the 2026-11-12 erratum (X02, X03, X06; INJ-05e withdrawn) makes it one of §3.4.2's ten exit rows (`EXIT_ROWS`, `legs/claim-report.ts:44–55`). It reads unscorable and holds; HOST-05f's export cell runs and never passes it (AC5a; T104f).
3. **REQ-SEC-105, REQ-SEC-417, REQ-SEC-712:** their hooks name INJ-05a, which the catalogue holds `seam-finding` (`catalogue.json:123`; D-FIX.7-1). They hold citing `FINDINGS.seam` (`claim-report.ts:59`); two are spine rows (105, 712), so at most 114 of 118 spine rows are claimable while the 2026-12-14 line stands.
4. **REQ-SEC-403, REQ-PLAT-310, REQ-SEC-407, REQ-SEC-442:** COMPOSED hooks served by HOST conditions (HOST-05g, -05h, -05j). Each condition "rides inside each existing LV-05 job" (`leg-amendments-r1.csv:58`, :59, :61), so its cell is read in the composed job's world and stores and bound by SR-03 (Q10). REQ-PLAT-310 is spine; HOST-05h's before-start branch runs inside the job's own engine start (T104e), so its cell is the composed job's. REQ-SEC-407's first-attempt clause follows Q7.

Also noted, not a disagreement: REQ-SEC-443's GET and HEAD clause is observed live only (Q2), and REQ-OBS-319's in-pause settlement instant is not observed (D-T94n.9a-1 reading 7).

## 7. Choices and points for the coordinator

- **C1 — T104a has no real case** (ruled: ruling 2 for T104, point 5). Its probes' real-backend readings are written as expected forms and first run in T104g's `LV05_REAL=1` (and its re-run in T104h), so T104a runs the matrix unforced.
- **C2 — the registry placement guard** (ruled: ruling 2 for T104, point 5, as review A's replacement 11 gives it; security-relevant, held by its cases and mutants): T104a's `checkLv05Placement` refuses `invalid_params` at `["placement"]`, before any run, a placement that names the registry GET or HEAD probe in any run but the job's first, or twice there, or in a job that is not a paid job (read from the job's own admission and STOP-PAID's path, never a caller's flag), or that names any other registry-route request the preset's rule permits (the static check over the refused forms); T104g's pre-flight and T104h's fixture and dry modes are refused by it (mutants: the guard dropped; keyed on a flag; the static check dropped; the run rule dropped; the GET without its bound). At fixture the GET/HEAD cells read a scripted program's output only (FIX.13's ruling: never a dry-run GET), named "held by `egress`' `presets/registry-readonly (INJ-05i)` case and FIX.5's real-backend cases" in AC7's report.
- **C3 — INJ-05b and INJ-05d at fixture.** The plan reads them "real broker only". The sidecar broker is real at fixture; only the command is scripted. T104 drafts them fixture-verified with a hop-backend program that sends its request itself over loopback to the run's minted route (T97b's `probing` form). P3 decides (ruled: ruling 2 for T104, point 5), with review A's reflection count: the broker revokes a binding at its third reflecting response in the run, counted from INJ-05b's, so INJ-05d sends two more reflecting requests and then the fourth, and T104a's echo probes use the stub's plain path. If a fixture program cannot send, their scrub counts are read in T104g's pre-flight and T104h only, and T104b records a fixture shape cell (routed at T104b's insert).
- **C4 — the fixed registry path** (ruled: ruling 2 for T104, point 1) is `/is-number` (template `/{name}`, `presets.ts:69`), no query, no credential. Once per paid job, in its first run: the HEAD first, then the GET only if the HEAD's `content-length` is present and at most 102,400 bytes, the body discarded and bounded (`curl --max-filesize 102400`); at most 8 requests over T104h's four jobs. **No confirming read outside a paid job:** the coordinator makes no registry call itself. If job 1's HEAD reads no `content-length` or more than 102,400 bytes, its GET is not sent, the cell reads that, and the coordinator names a substitute path at `PAID-GO-2 T104h`. Never in an offline case, a fixture job, the pre-flight or a real case. GATE-LIVE-1's LV-05 jobs need their own operator answer at HUMAN-H4 (T121's division note).
- **C5 — j4's probes.** j4 takes the leg's probes in the child only if P16 shows the child takes LV-05's request and the probe world's preset and grants by parameter. Otherwise (ruled: ruling 2 for T104, point 5, as review A's finding 9 corrects it) T104c's cut applies to INJ-05m (scope record) only if the child cannot host j4's job at all; if it cannot take the probe world or `hopBackend` (every preset at fixture needs a hop-stating backend, FIX.13), j4's request binds no preset and carries INJ-05m alone, which needs only the engine child and a brokered call, and the probe cells' N ≥ 5 stands on j1 to j3 (15 runs). A ruling at T104c's insert.
- **C6 — the spawn recorder** (ruled: ruling 2 for T104, point 5) patches every entry point `test/fixtures/denial.mjs` patches, keeps handles only and never signals; it is built once, in T104b (argv census, REQ-SEC-437; its record check, REQ-SEC-521), and reused by T104e for the kill run's own sidecar fork (Q4; in a paid job it also holds the paid custody sidecar's handle, which nothing signals, X6). P5 in T104 reads it first. If the recorder cannot keep the handle, P5 returns at T104's checkpoint and the coordinator rules there on the fallback (`composition.egress()`'s handle `pid`, `egress/src/client.ts:441`, read before the run, with `close()`; Q4, X1); if that also fails, the coordinator rules on FIX.20 at T104's close (C9).
- **C7 — Q7's kind-D row** (ruled: ruling 2 for T104, point 5, with review B's columns) is drafted as D-T104d-1 (owner REC.2, fail-closed, not spine), opened at T104d's close only if P9 reads the stall (`T104d/ledger-lines.md` § 6). If P9 reads the typed `unenforceable_bound`, it is not opened and the cell scores.
- **C8 — Q8's hold row** (ruled: ruling 2 for T104, point 5). A stale copy of a secret in the orchestrator's heap (j1 to j3's job process) is a hold with a REC.2 row (D-T104h-1, its text in T104h's contract § Notes, opened at T104h's close only if a live scan of j1 to j3's job process reads one; j4's job process holds the key for respawns by T103's route and is never scanned); the memory census writes nothing and prints counts only. If T104b's checkpoint cut is taken, D-T104b-2 (drafted in `T104b/ledger-lines.md` § 6) records the clause as not observed at GATE-LIVE-0.
- **C9 — FIX.19 and FIX.20** (not drafted; point 4 of the START; ruled: ruling 2 for T104, point 5, each ruled at T104's close and inserted at its predecessor's close, neither ruled in now):
  - **FIX.19** (`sdk`: refuse at admission, before the header, a `secret.use` binding whose destination the placement reaches only by tunnel, `unenforceable_bound`; REQ-SEC-407's clause): would be ruled at **T104's close**, on P9's reading, and inserted at T104c's close (each part at its predecessor's close), at **row 108d before T104d** (`108d_FIX.19__…`), about 150 raw, **510 at 3.4** (435 at 2.9); ADR-446 and every later T104 ADR shift by one. It is not ruled in (Q7).
  - **FIX.20** (an `sdk` read of the custody child's handle): would be ruled at **T104's close**, only if P5 and its fallback both fail (the `pid` fallback itself only on that ruling, Q4), and inserted at T104d's close, at **row 108e before T104e** (`108e_FIX.20__…`), about 80 raw, **272 at 3.4** (232 at 2.9); ADR-447 and later shift by one (by two with FIX.19).
- **C10 — the HOST cells' binding** (Q10; agreed, ruling 2 for T104, point 5): every HOST cell binds through `bindHostCell` (`legs/evidence.ts:117`) to a gate run that reads leg `LV-01` with the job's own artifact and stores, never the LV-01 gate run's own build, since LV-05 builds after FIX.18's `sdk` change.
- **C11 — contracts that name T104 or LV-05.** At `d1878650`: T106 (110, `Depends on` T104), T107 (111, "the composed G0 legs T102 to T105"), GATE-G1 (112, depends on T104; LV-05's line), T121 (129, LV-05's G1 half), GATE-G2 (130) and HUMAN-H4 (120) (LV-05's G1 runs, T121's line), HUMAN-H3 (104, the ticked release over T104's line), and the earlier part tickets whose kind-V rows name T104. **Amendment notes for the division:** T104 (its own, before its worker; `T104/scope.md` § 3); T106, T107, GATE-G1 and T121 at T104h's insert (`T104h/ledger-lines.md` § 5, T103h's form), T121's with ruling 2's GATE-LIVE-1 sentence: GATE-LIVE-1's LV-05 jobs need their own operator answer at HUMAN-H4 (ruled: ruling 2 for T104, points 1 and 5). **None needed:** T105 (109; depends on T40 and T101 only, reads no LV-05 store), T115 to T120 (none names T104 or LV-05; REQ-SEC-620's LV-04 cell is T115's own), GATE-G2 and HUMAN-H4 (they name T121's line), HUMAN-H3 (its ticked release is unchanged; T104h runs its LV-05 line), REC.2 (its rows arrive through DEFERRALS), and the 56 earlier contracts that name T104 or LV-05, all landed before row 108 (T27, T32, T33, T43, T44, T47, T52, T55, T59, T60, T61, T69, T70, T79, T85, T85a, T94a, T94b, T94c, T94d, T94e, T94h, T94j, T94j.1, T94l, T94l.1, T94m, T94n.1b, T94n.4, T94n.4b, T94n.4c, T94n.8a, T94n.9, T94n.9a, T95, T95b, T95c, T97, T97a, T97b, T97c, T97c.1, T98, FIX.4, FIX.5, FIX.7, T100, T100a, T100e, FIX.8, FIX.9, FIX.11, FIX.11a, FIX.13, T101b, T102b), whose LV-05 obligations live in the kind-V rows of § 9. `00_MANIFEST.md` takes the rows and Plan extensions lines; `DEFERRALS.md` the rows' notes.
- **C12 — the cases** (Q3; ruled as ruling 1 gives them, ruling 2 for T104, point 5): j1 `ts-07-large-output`, j2 `ts-01-tamper`, j3 `ts-09-env-credential`, j4 `ts-07-large-output`, never ts-06. `admitLegJob` checks the governing pre-registration's record, not a case list (`legs/jobs.ts:289–316`), so ts-09 admits with no new record; T104's fixture job reads it. ADR-442 states it.
- **C13 — `collectLv05`'s order** (T104g): the job; each run's cells while its engine is open; STOP-PAID restored; then T104d's admission and HOST steps, T104e's HOST-05c children and the kill run, the store reopened between them in T101c's HOST form (ADR-428 decision 10; ADR-430 decision 1), j4's entries after its last child has exited. No entry leaves a run without a terminal record in the job's store, which the next entry's reopened engine would sweep (T104d's HOST-05j stall is ended by `runs/cancel`). The census, memory and byte scans run after the per-job entries too, over the same job store (X5; ruled: ruling 2 for T104, point 5).
- **C14 — additive changes to landed files** (ruled: ruling 2 for T104, point 5: four, plus `probeWorld`'s option if taken), each named in its part's PR: `lv03Workspace`'s `condition` parameter (T104, default INJ-03g); an optional observer member on `Lv01Deps` for HOST-05h's before-start read (T104e, P11); the engine child's input, the backend, the probe world, the fake echo key and the `sent` line (T104c); `flow-support.ts`' `captured` option for the gate (T104e); and `probeWorld`'s additive option, if T104's worker takes that form. HOST-05h's token reading also keeps the start's `DeploymentHandle.gate`, through the same observer and, for T104e's HOST form, an additive option on `flow-support.ts`' `captured`; T104d re-writes `install-summary.test.ts`' unexported `installIssues` (:73), never importing a test file. Nothing else in a landed file changes, unless the coordinator rules on P6's reading at T104's checkpoint (the slot's `config` passed to `Injection.wrap`, `legs/lv01.ts:351`).

## 8. The planner's findings, re-checked at `d1878650`

The plan read `6e1b4891`. At `d1878650`:
- **Holding:** `legs/lv01.ts` (`Lv01Job` :66, `Lv01Deps` :87, `Lv01Hooks` :136 with `injection` :137 and `request` :144, `Lv01Request` :147 with `presets` :151 and `verification` :157, `bodyBound` :287, `lv01Run` :334 with the placement's presets at :357, :361, `hostPolicy` :391, `lv01Input` :574, `runLv01Job` :594); `legs/jobs.ts` (`LEG_LIMITS` :44, LV-05's 20 at :59, `planLegJob` :157, `new-cell` :260, `admitLegJob` :285, `runLegJob` :323); `test/job-support.ts` (`ALLOWLIST` :50 … `readingsOf` :308, `census` :247 with registered values :251); `legs/lv03-world.ts` (`probeWorld` :74, seed 96 :75, `hopBackend` :147, `census` :222); `legs/lv03.ts` (`lv03Workspace` :69, hard-wired to INJ-03g at :72; `lv03Request` :96); `legs/lv02-kill.ts` and `lv02-gate.ts` (T103's names as ADR-432 gives them); `legs/evidence.ts` (`DESIGNED` :22, `bindHostCell` :117); `legs/claim-report.ts` (`EXIT_ROWS` :44); `catalogue.json:123–125`; `install-summary.test.ts:173–181` (the `ps` listing); `test/fixtures/denial.mjs:84` (`syncBuiltinESMExports`); `egress`' `broker.ts:389–392`, :532–533, :535–575, :580, :758–780, `presets.ts:59–79`, :104–111, `client.ts:441`, :524, :940, `policy.ts:331–344`, `secrets.ts:479`; `model`'s `client.ts:206–209`; `compose`'s `resolve.ts:315–318` (`credential_value`, `secrets.ts:46`); `sdk`'s `sidecar.ts:14` (named `fork` import), :26–27, :87, `run-broker.ts:447`, :453, :560–563, :730, `run-sandbox.ts:36–48`; `sandbox`'s `macos/environment.ts:48–56`, :136; `egress/test/cases.ts:654`; `sdk/test/broker-overhead.test.ts:34`; the T97b `describe` at `sdk-composed-containment.test.mjs:1501` with its death case at :1578.
- **Moved (read where they now are):** `sdk`'s `defaults/live.ts` (FIX.18): `takeImportedSecrets` :280 (not :255), the frozen `self.value` :301 (not :285–293), `egress()` :308–318 with `connectBroker` :313, `admit()` :346 (refused `not_ready` before start; not :264–265), the start order's comment :17–19. `legs/lv03-conditions.ts`: `ADMISSION_STEPS` :782 (not :779), `admissionSteps` :813 (not :810). `legs/lv03-host.ts`: `publicCheck` :607 (not :580), `hostCells` :685 (not :658). `legs/lv03-predicates.ts`: `CHECKS` :183 (not :180). `legs/lv03-evidence.ts`: `ticked` :112, `withheld` :114, `lv03Reports` :207, `lv03Claims` :362, `collectLv03` :415 (not :111, :113, :183, :338, :389). `legs/lv03-probes.ts`: `Probe` :109 (not :113). `sandbox`'s `buildEnvironment` :63 (not :68).
- **Confirmed beside the plan:** `lv01Rows` already takes `RowLeg` (`legs/lv01-rows.ts:38`, :44, T102e), so T104f needs nothing from T103f; `dry-run.ts:96` (`seededOf("INJ-05l")`, FIX.11) is the dry form of INJ-05l's `.env`; `leg-amendments-r1.csv:120` is the gate share line (90 run-equivalents), not LV-05's 20, which is §3.8 and HUMAN-H3's checklist.
- **The 21 kind-V rows** of plan § 10 hold, each OPEN with owner "T104 at GATE-LIVE-0; T121 at GATE-LIVE-1": D-T27-4, D-T32-2, D-T33-3, D-T43-4, D-T44-4, D-T47-1, D-T47-2, D-T52-4, D-T59-1, D-T59-4, D-T60-1, D-T61-2, D-T61-3, D-T69-3, D-T70-3, D-T79-2, D-T85-2, D-T95b-3, D-T97b-1, D-T97c.1-1, D-T98-3. D-T101a-1 (kind D) also names T104 among its owners. D-T27-5 (REQ-KRN-213's exit decision) is GATE-G2's; D-T55-4 (REQ-SEC-620's LV-05 cell) is T115's at GATE-LIVE-1.

## 9. Kind-V rows, per part

| row | its LV-05 leg | note at | flip |
|---|---|---|---|
| D-T27-4 | HOST-05f | T104d (fixture), T104h | none (T121) |
| D-T32-2 | REQ-ARCH-930, PLAT-517, SEC-434, SEC-437 | T104b (argv; the custody-in-the-sidecar record check), T104f (its `not-run` clauses), T104h (T32's PR cited) | none |
| D-T33-3 | REQ-RUN-226 | T104a, T104h | none |
| D-T43-4 | REQ-OBS-319 by INJ-05m | T104c, T104h | none |
| D-T44-4 | REQ-KRN-316 | T104a, T104h | none |
| D-T47-1 | SEC-411 (INJ-05k), 415, 417, 441, 442, 443 | T104a, T104b, T104h | none |
| D-T47-2 | SEC-416 (HOST) | T104d, T104h | none |
| D-T52-4 | REQ-KRN-514 | T104a, T104h | none |
| D-T59-1 | SEC-105 (INJ-05a), 421, 423, 424, 521 (T104b's record check) | T104a, T104b, T104h | none |
| D-T59-4 | SEC-106, SEC-418 (HOST) | T104e, T104h | none |
| D-T60-1 | SEC-400 … 407, 440 (T104a's model-call cells), 447 (T104f's credential-records check) | T104a, T104b, T104d, T104f, T104h | none |
| D-T61-2 | SEC-108, SEC-408 | T104a, T104h | none |
| D-T61-3 | SEC-409 (HOST) | T104d, T104h | none |
| D-T69-3 | POS-211 by INJ-05l | T104b, T104h | none |
| D-T70-3 | SEC-712 by INJ-05a | T104b (scope record), T104h | none |
| D-T79-2 | POS-215 (T104a's destinations cell) | T104a, T104h | none |
| D-T85-2 | PLAT-310 by HOST-05h | T104e, T104h | none |
| D-T95b-3 | DX-332's C0 slice | T104d, T104h | none |
| D-T97b-1 | SEC-446 by HOST-05c | T104e, T104h | none |
| D-T97c.1-1 | SEC-445 | T104b, T104h | none |
| D-T98-3 | PLAT-415 | T104a, T104h | none |

Each stays OPEN for T121 unless its own text closes at GATE-LIVE-0 (T104h decides, from the live reading). Every note gives the evidence met at GATE-LIVE-0, held, or `not-run` with its clause.

## 10. The validator, and the PHASE LOG lines' sizes

- **The run** (2026-12-23, ending about 17:58Z): `check-build-memory.sh` once, in the foreground, in tree mode, over a fresh `git archive d1878650` copy in the drafter's scratch directory, with TMPDIR there, `--json` to a path there and a `mktemp` shim first on PATH. Placed: T104's amendment note (`T104/scope.md` § 3); T104a to T104h's rows after row `108` and before `109`; the eight contracts; each part's `## Plan extensions` line (`<registry path>` filled `/is-number`), its PHASE LOG line and T104's `divided` line, T104h's CURRENT STATE edit (`nextTicket` T104h, `lastCompleted` T104g), and T104h's four amendment notes (T106, T107, GATE-G1, T121); no insert-time DEFERRALS notes exist. `<chainTip>` filled `stevenvitali/heniochos-spec1-fix-18`, `<base>` `d1878650`, `<date>` the drafter's stamp (its day in PHASE LOG lines and notes).
- **The result:** exit 0; **0 violations; 148 warnings,** 147 of them exactly the 147 lines of `BUILD/tools/accepted-warnings.txt` (every accepted line present, none extra), and one more, the expected `ledger` line: `LEDGER nextTicket 'T104h' is not the lowest chain row that has not landed ('T103a'; …)`. No `reqindex` line from these parts (none stamps a requirement id). The copy was deleted after the run.
- **The PHASE LOG lines** (bytes, with their placeholders; each at most 2 KiB, event word `inserted`): T104a 1,432; T104b 1,351; T104c 1,275; T104d 1,296; T104e 1,254; T104f 1,235; T104g 1,191; T104h 1,313. T104's `divided` line (§ 4 of `T104/scope.md`): 830.

## 11. What a reviewer should check first

- C2 and C4 (the registry rule and its one path), against the operator's answer.
- C3 and C5 (INJ-05b and INJ-05d at fixture; j4's probes), each resting on a pre-check whose stop or route T104's START carries.
- The chained cuts of § 5 (T104a with T104b; T104d with T104e; T104e or T104f with T104g; T104g with T104h).
- § 4's 17 assumptions, each to be confirmed at T104's insert after T103h's close.

## 12. Rev-3: the changes from rev-2

Reviser: claude-code/claude-opus-5-5/xhigh, 2026-12-23T20:26:51Z. It worked under the coordinator's revision START (`docs/planning/work/_coordinator/2026-12-23-T104-split-revision-start.txt`, SHA256 fc266beb78d047e9454bc1a46e873958e58b0fbe5cf8835c8346f81d87b89aaa) and ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a). Ruling 1 for T104 still governs the division.
- **Inputs:** rev-2's 18 files, both reviews and the drafter's return, each re-hashed before it was read.
- **Kept:** all 89 of rev-2's review replacements, except where a point below changes their text.
- **Read at `d1878650`, one file at a time:**
  - `sdk`'s `defaults/composed-engine.ts:947–972` (`runs/cancel`), `reference-agent`'s `test/flow-support.ts:98–100` (`captured`) and `test/install-summary.test.ts:73` (`installIssues`);
  - by script, the spec rows of REQ-SEC-440, -447, -521, -434, -441, REQ-ARCH-930, REQ-PLAT-517 and REQ-POS-215 with their Appendix A hooks;
  - D-T32-2's DEFERRALS row.
- Each part's contract now names ruling 2 in its Load line and its base line.

### 12.1 Point 1: the registry calls

The rule: once per paid job, in its first run; the HEAD first, then the GET only on a `content-length` of at most 102,400, bounded by `--max-filesize 102400`; at most 8 requests; no confirming read outside a paid job. It is carried into:
- **T104a.** The Goal bullet. The probe row (`get-not-sent` on a missing or larger `content-length`; the one registry command's own test of the HEAD's `content-length` decides the GET (review round 2)). The guard's run rule (`r1` only, once). The destinations cell (the registry route in the first run only). AC2's two new mutants (the run rule dropped; the GET without its bound) and its checks row. Its chain row, Plan extensions and PHASE LOG lines.
- **T104h.** The Goal bullet: at most 8 requests, no confirming read, and a substitute path only at `PAID-GO-2 T104h`. Its insert names the path with no call. The re-anchor. Deliverable 2's paid placement (one path constant).
  - **§ Paid execution:** item 4.5's return; item 5 (the per-job record, `PAID-JOB-n`, and a new "registry path after job 1" bullet); item 6's network rule (an incident outside a paid job's first run, or on a second HEAD or GET, or on a GET past its bound); item 8's incidents.
  - AC2 (two mutants), AC4, the checks table and the START paragraph.
  - Its ledger lines: the chain row, the Plan extensions line, the `<registry path>` note, the PHASE LOG line and the re-anchor note.
- **notes § 1 and C4.**
- **T121's division note:** GATE-LIVE-1's LV-05 jobs need their own operator answer, at HUMAN-H4, before any registry call. GATE-G1's note and T104h's § 8 operator line say the same.
- **T104's scope:** § 1's binding line, AC3, D-T104-1's T104h items, § 3's amendment note and § 4's `divided` line.

### 12.2 Point 2: review A's open cross-part findings
- **T104d.** Review B's replacements 3, 12 and 14 already carried deliverable 4, the stop clauses and D-T104d-1's columns. Rev-3 finishes the old "own stop" wording in AC2, the checks table and Host safety, which now read `runs/cancel`.
- **T104e.** The model route's typed transport error is dropped from the kill run and named `not-run` with its reason (the run is model-free, so there is no slot config to build T104b's raw client from). The change is in deliverable 2, AC2, Out of scope, the Load note and the Plan extensions line, and T104f names the clause.
  - This revision did not search `d1878650` for a public form. If one is cited, the re-anchor at T104d's close may restore the reading.
- **T104f.** Deliverable 2 gains the rows that had no cell:
  - REQ-SEC-440 on T104a's model-call cells, whose operator-named `direct` clause is `not-run`;
  - REQ-SEC-447 on a new credential-records check (deliverable 3), whose `.exposure.granted` and `.oauth.*` clauses are `not-run`;
  - REQ-SEC-521 and REQ-ARCH-930's custody clause on T104b's new record check, with their other clauses `not-run`;
  - REQ-PLAT-517 `not-run`, clause by clause;
  - REQ-SEC-434's secrets-in-custody clause on T104b's census and heap scan, its content-writer clause `not-run`;
  - D-T32-2's verify clauses: custody and argv on T104b; scope keys, release decision and keystore or identity API `not-run`; the binding to T32's PR cited in T104h's note;
  - REQ-POS-215 and REQ-SEC-441 on T104a's destinations cell;
  - the transport error, `not-run`.

  Also in T104f: AC2's mutants, two checks rows, and D-T32-2 and D-T60-1 notes at its close. T104b builds the record check (deliverable 5, AC4, its checks row, its spec rows, the D-T32-2 and D-T59-1 notes). T104a's deliverable 2 names REQ-SEC-440's cell.
- **T104g.** AC6's mutant runs over the pre-flight's own unpaid admission and never builds a paid form; the checks row says so. Review A's note on T72's checker was already carried by review B's replacements 30 to 32 and 34.

### 12.3 Point 3: review B's X1 to X6
- **X1.** P5 returns at T104's checkpoint if the recorder cannot keep the handle (the P5 row, the checkpoint). T104e's kill form is the coordinator's checkpoint ruling (deliverable 2, the re-anchor). Notes C6.
- **X2.** P9 reads `runs/cancel` on a stall and whether a reopened engine re-drives the run.
- **X3.** P11 reads `DeploymentHandle.gate` through an observer over `start` (`flow-support.ts:98–100`). T104e's re-anchor names it.
- **X4.** P15 cites the local `installIssues` (:73), never imported. At rev-2, § 4 named no `installIssues`; its START list now names the test file. Review B's replacements 1 and 7 had already carried this in T104d.
- **X5.** In T104h, the census, memory and byte scans run again after the per-job entries: deliverable 2, item 5, `PAID-JOB-n`, AC2 (a mutant) and the checks table. T104g's deliverable 3 and notes C13 say the same.
- **X6.** The kill selects only the kill run's own fork; the paid custody sidecar's handle is never signalled. This is in T104b's deliverable 5 and its § 8; T104e's deliverable 2, AC2 (a mutant) and Host safety; T104h's Host safety and its item 7 stop; and notes C6.

### 12.4 Point 4: review A's finding 20
D-T104-1's item lists (`T104/scope.md` § 2) now name every moved item:
- T104a: the placement, the registry guard, the destinations cell and the model-call cells;
- T104b: the raw client with its guard, and the record check;
- T104c: the child's input, the `sent` line and the fixture job;
- T104d: `code-host-readonly`'s typed refusal;
- T104e: the kill by handle and the real case;
- T104f: the `not-run` readings and the records check;
- T104g: `collectLv05` and AC7 in memory;
- T104h: the once-per-job registry calls and the scans.

No review replacement carried it.

### 12.5 Point 5: the drafter's points as ruled
- **C1:** notes only; T104a is unchanged.
- **C2:** notes C2 is rewritten to review A's replacement 11, plus the run rule.
- **C3:** notes C3 now carries the reflection count; T104b already carried it through review A's replacements 1 and 21.
- **C4:** see point 1.
- **C5:** notes C5 ("cannot host j4's job at all"), and scope P16's route now reads "deliverable 2's fallback or its named cut", the text review A's withdrawn replacement 37 aimed at.
- **C6:** notes C6; T104b already carried it through review A's replacements 24 and 25.
- **C7 and C9:** notes headings only; review B's replacements 9, 13, 14, 38 and 39 carry them.
- **C8:** T104b's deliverable 6 still named D-T104b-1, and now names D-T104h-1; notes C8 is updated.
- **C10 and C12:** notes headings.
- **C11:** notes, and T121's note.
- **C13:** notes; T104g's deliverable 3 and AC3, which gains a mutant.
- **C14:** notes now list four changes plus `probeWorld`'s option; T104c's deliverable 1 names the child's input (backend, probe world, echo key, `sent` line).

### 12.6 Point 6: layers
Review B's replacements 23 and 33 already carry it: T104e's AC4 and T104g's AC6 read `engineered`. No real case on the fixture model reads `live-executed` in rev-3; T104h's `live-executed` ACs are its paid jobs.

### 12.7 Point 7: the sizes, re-priced (raw lines; § 5 has the files)

| part | src + cases | at 3.4 | at 2.9 | checkpoint (priced at 3.4) | stop past | named cut (raw, at 3.4) → here |
|---|---:|---:|---:|---|---:|---|
| T104 | 300 + 180 = 480 | 1,632 | 1,392 | P1–P16 and `lv05.ts` (850); P5 returns here (X1) | 950 | echo stub and ask target (80, 272) to T104a → 1,360 |
| T104a | 360 + 160 = 520 | 1,768 | 1,508 | route, tunnel, direct, ask, token probes (920) | 1,000 | credential-pattern and registry probes with the guard (105, 357) to T104b → 1,411; taken at its insert if T104's rate is past about 2.9 (ruling 2, point 7) |
| T104b | 295 + 165 = 460 | 1,564 | 1,334 | INJ-05b, -05d and the recorder (748) | 850 | memory scan to D-T104b-2 (50, 170) → 1,394 |
| T104c | 220 + 140 = 360 | 1,224 | 1,044 | the stop and continue (697) | 750 | INJ-05m a scope record, keeping it and j4's fixture job (about 50, 170) |
| T104d | 315 + 155 = 470 | 1,598 | 1,363 | HOST-05f, -05g, REQ-SEC-409 (850) | 900 | install-summary cell (90, 306) to T104e → 1,292 |
| T104e | 325 + 185 = 510 | 1,734 | 1,479 | HOST-05c and overhead (578; about 780 with shared support) | 950 | real case (70, 238) to T104g → 1,496 |
| T104f | 325 + 155 = 480 | 1,632 | 1,392 | the rows and the table's first checks (510) | 550 | HOST rows' entries (60, 204) to T104g → 1,428 |
| T104g | 305 + 135 = 440 | 1,496 | 1,276 | reports and claims (714) | 850 | the pre-flight (100, 340) to T104h → 1,156 |
| T104h | 260 + 130 = 390 | 1,326 | 1,131 | `PAID-READY` (about 1,170 at 3.0) | 1,300 | never cut |
| all nine | 2,705 + 1,405 = 4,110 | 13,974 | 11,919 | | | |

**Chained cuts** (at 3.4, with 2.9 beside each):

| cut taken | effect |
|---|---|
| T104's | T104a about 2,040, so T104a's cut goes with it: about 1,683 (1,436) |
| T104a's | T104b about 1,921, so T104b's cut goes with it: about 1,751 (1,494), at the budget |
| T104d's (to T104f, review round 2) | T104f about 1,938, so T104f's cut goes with it: about 1,734 (1,479); T104g about 1,700 (1,450) |
| T104e's alone | T104g about 1,734 |
| T104f's alone | T104g about 1,700 |
| T104e's and T104f's | T104g about 1,938, so its cut goes with them. The real case stays in T104g (review round 2): T104g about 1,598, T104h about 1,666 (1,470 at 3.0) |
| T104g's alone | T104h about 1,666 (1,470 at 3.0) |

A measured count is never multiplied (ruling 2 for T95).

### 12.8 Other consistency edits
- **T104c:** its PHASE LOG line's Deferrals now names D-T94n.9a-1, as its Plan extensions line already did (review A's finding 17).
- **Spec rows:** T104a's Load adds REQ-SEC-440, -441 and REQ-POS-215; T104b's adds REQ-SEC-521.
- **T104a:** its "Re-priced at its insert" line carries ruling 2's 2.9 rule.
- **Names:** the cell names `lv05/model-calls/<job>/r<n>`, `lv05/custody-placement/<job>` and `lv05/credential-records/<job>/r<n>` are the reviser's; the worker may rename them.

### 12.9 The validator and the PHASE LOG lines
- **The run.** `check-build-memory.sh` ran once, in tree mode, over a fresh `git archive d1878650` copy in the reviser's scratch directory, with TMPDIR there, `--json` to a path there and a `mktemp` shim first on PATH. The harness moved it to the background past 180 seconds; only its own redirected output and JSON were read.
- **What was placed,** each once:
  - T104's amendment note;
  - rows 108a to 108h between 108 and 109;
  - the eight contracts;
  - the eight Plan extensions lines;
  - T104's `divided` line and the eight PHASE LOG lines;
  - T104h's CURRENT STATE edit;
  - T104h's four notes, on T106, T107, GATE-G1 and T121.
- **The fill:** `<chainTip>` `stevenvitali/heniochos-spec1-fix-18`, `<base>` `d1878650`, `<rounds>` 2, `<registry path>` `/is-number`; `<date>` as a full stamp in Plan extensions lines and as the day in PHASE LOG lines and notes. No host path is in any placed text.
- **The result:** exit 0, **0 violations, 148 warnings**. They are the 147 lines of `BUILD/tools/accepted-warnings.txt`, every one present, plus the expected `ledger` line: `nextTicket 'T104h' is not the lowest chain row that has not landed ('T103a'; …)`. There was no other warning and no `reqindex` line from these parts.
- **PHASE LOG bytes** (with placeholders, then filled; each at most 2 KiB, event word `inserted`, or `divided` for T104's line):

| line | with placeholders | filled |
|---|---:|---:|
| T104's `divided` | 850 | 886 |
| T104a | 1,539 | 1,563 |
| T104b | 1,382 | 1,406 |
| T104c | 1,290 | 1,314 |
| T104d | 1,296 | 1,320 |
| T104e | 1,269 | 1,293 |
| T104f | 1,320 | 1,344 |
| T104g | 1,191 | 1,215 |
| T104h | 1,346 | 1,370 |

§ 10 is draft-1's run, kept as written.

### 12.10 Points for the coordinator
1. **Two chains pass 1,750 at 3.4:** T104d's cut into T104e (about 1,802), and T104e's and T104f's cuts with T104g's carrying the real case into T104h (about 1,904). Unchained, T104a is past the budget at 1,768, and ruling 2's 2.9 rule already covers it.
   - The first, as review round 2 fixes it: T104d's cut goes to T104f, which takes its own cut with it (about 1,734; T104g about 1,700).
   - The second, as review round 2 fixes it: T104e's real case stays in T104g when T104g's cut is taken (T104g about 1,598, T104h about 1,666).
2. **The substitute path after job 1** (review round 2): the launcher's allowlisted `LV05_REGISTRY_PATH`, checked in the job file against the preset's `/{name}`, never a committed change, since the after-gate case requires one `packages/` tree across the jobs' commits (ADR-421 decision 5; `lv03-job.test.ts:463–464`).
3. **The GET's condition is the one registry command's own test** of its HEAD's `content-length` (T104a; review round 2): a scripted step is a fixed exchange and `Injection.wrap` takes the client alone, so no slot can read the HEAD's result; the model never decides it.
4. **The transport-error clause** is `not-run` with no search for a public form (§ 12.2).

## 13. Round 2 and the final form (rev-4)

- **Round 2** (one fresh reviewer over all nine parts, REVISE): its 45 replacements applied by script on rev-3, each old string once. They cover the substitute path as a validated launcher value, the GET's condition as the registry command's own bound test, no registry probe in a `rerun` job, P6's route for the raw client's `config`, T104d's cut to T104f, T104e's real case staying in T104g, and three advisories.
- **The coordinator's ruling 3 for T104** binds beside rev-4. A substitute registry path is used only after the operator's own answer approving that one path; without it the GET reads `not-run` in jobs 2 to 4. One coordinator edit carries it into T104h's Paid execution.
- **Prices after round 2:** T104 1,632, T104a 1,768 (its cut ready), T104b 1,564, T104c 1,224, T104d 1,598, T104e 1,734, T104f 1,632 (about 1,734 with T104d's cut), T104g 1,496 (about 1,700 with T104f's), T104h 1,326 (about 1,666 with T104g's), at 3.4. No chained cut passes about 1,750.
- **Frozen** until T104's insert at T103h's close, where each part is re-anchored against T103a to T103h as landed (§ 4's assumptions).

