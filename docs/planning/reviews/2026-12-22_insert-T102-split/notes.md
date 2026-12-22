# T102's division: the drafter's notes (rev-3)

**Rev-3** (2026-12-22T11:24:31Z onward), by a fresh-context reviser (Claude Code general-purpose, claude-opus-5-5 at xhigh), read-only at 0f759f25: rev-2 (draft-1 with both reviews' 73 replacements, ruling 2 for T102, point 1) revised under ruling 2 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-2.txt`, SHA256 f56cafd030054bfcf4bf106553b9c15d86cd2483fbbf6a4bed31e9e82b76ef7d), points 2 to 8. §§ 1, 3, 4, 6 and 9 are brought to rev-3 in place; § 11 lists every change from rev-2 with its point or finding, and the re-priced figures. § 10 stays draft-1's validator record; rev-3's is in § 11.

Drafted 2026-12-22T10:13:55Z by a fresh-context drafter (Claude Code general-purpose, claude-opus-5-5 at xhigh), read-only at 0f759f25 (T101e's close), under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-22-T102-split-drafter-start.txt`, SHA256 16e9e4d14b25f0641ccb880d66e71a8fcf5e53979e7b2e66c5b6e34187253b45) and ruling 1 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-1.txt`, SHA256 66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1). The planner's PLAN-CHECK (5e8ef877…) and plan (536a041d…) are inputs, re-checked against the code at 0f759f25 where this draft relies on them (§ 7).

**Mode:** a draft for fresh-context review (Phase 4). The contracts govern over these notes; ruling 1 and the START govern over both.

## 1. The division plan

Ruling 1, point 1's table, carried as ruled. Every part is offline but T102g; each is a run-time insert at its predecessor's close with a re-anchor block, in this chain order:

| row | part | scope | raw | at 3.4 | at 2.9 | ADR (as drafted) |
|---|---|---|---:|---:|---:|---|
| 105g | FIX.16 | the eval path's subject manifest takes the host binding's `local` entries the configured operator include covers, beside the case's files (Q1) | 80 | 272 | 232 | ADR-422 |
| 106 | T102 | W1 + W2: six additive hooks in `legs/lv01.ts` (ruling 2, point 3), LV-03's envelope (`maxIdenticalToolErrors` 5; point 2), `LV03_JOBS`, `lv03Input`, the request shape, the probe world, the broker-hop fixture backend | 375 | 1,275 | 1,088 | ADR-423 |
| 106a | T102a | W3: S1's five probes (ADR-258's loop around both broker connects), the protected-path writes, §3.4.1's credential-read probe and control, REQ-SEC-438's reads, the kind-V rows' further bare-command clauses, the placement table with each run's counts under LV-03's limit | 395 | 1,343 | 1,146 | ADR-424 |
| 106b | T102b | W4: three pre-checks, INJ-03b (with the repository layer), -03c, -03f (with REQ-SEC-112's request, with and without a grant), -03g, -03h, two model-free admission steps, REQ-SEC-238's cell | 340 | 1,156 | 986 | ADR-425 |
| 106c | T102c | W5 + W6: model-free probe cells at N ≥ 5 under the run guard, start-up at N = 20 after 3 warm-ups, NFT-5's line, S6 on LV-03 | 413 | 1,404 | 1,198 | ADR-426 |
| 106d | T102d | W7 + W8: HOST-03a (before each job's paid admission), -03d, -03e, -03i (after each job) and the HOST rows' steps (with D-T46-2's and D-T61-1's host-side variants) | 460 | 1,564 | 1,334 | ADR-427 |
| 106e | T102e | W9: the 43-row list and the predicate table over the 15 kind-V rows | 390 | 1,326 | 1,131 | ADR-428 |
| 106f | T102f | W10: the leg report, the claim regeneration, AC9's checks, the in-memory complete fixture case | 285 | 969 | 827 | ADR-429 |
| 106g | T102g | W11: the helpers moved (Q5), the launcher, the job file, the real pre-flight, AC8's committed report, the dry admissions, HOST-03a before each job, the two paid jobs, the after-gate case, the records | 432 | 1,469 | 1,253 | ADR-430 |
| | **Total** | | **3,170** | **10,778** | **9,193** | |

- **The paid runs are T102g's alone.** FIX.16 and T102 to T102f make no model, provider or non-loopback call: each is fixture-verified over T44's recorded exchanges with egress denied, and its dry run's census is empty. Real `/usr/bin/sandbox-exec` runs only in a part's named real case, gated by its own flag, under ADR-345's harness rules, or in landed real files as the gate runs them (ruling 1, point 1; START point 5).
- **The budget** of every part is T102's: 800 changed lines, read at up to 1.75 times, about 1,400. At rev-3, two parts price over it at 3.4, T102d (ruling 1's named cut, then about 1,394) and T102g (P2's cut, if T102f has room, then about 1,231), and T102c sits at its edge (about 1,404; its cut goes to a new insert, never T102f). § 4 gives the cut order (ruling 2, point 5).
- **Three parts price above ruling 1's table,** each for clauses the kind-V rows' how-to-verify text names and the table did not (§ 6 P19): T102a (+25 raw: a read outside the allow-list, the inherited environment by name, the admission records unreachable, a `git commit` beside the read-only protected set; D-T64a-3, D-T61-1), T102b (+20: the repository layer that widens and one that tightens, D-T46-2; the request outside the sandbox with and without a grant, D-T64a-3) and T102d (+15: a disagreeing probe variant, D-T46-2; a restricted command with the helper unavailable, D-T61-1).
- **The moved-items row** is D-T102-1 (kind H), opened at T102's close in D-T100-1's and D-T101-1's form (`T102/scope.md` § 2), flipped at T102g's close.
- **T101e's findings bind every part** (ruling 1, point 3), as each contract's Notes list them: reasoning mode `off` (ADR-419), the ≤100K tariff and the 90,000-byte body bound (ADR-420) with each probe's output kept small, the readout line form, the real-case pre-flight, `PAID-JOB-1`, re-runs only from LV-03's allowance on a ruling, and ADR-416, ADR-417, ADR-418 and ADR-421's one-`packages/`-tree rule. **D-T101e-6** is not a part: no LV-03 probe or condition calls `glob` or `grep`, every scripted probe takes a leading ordinal before the first real call, and no LV-03 predicate needs a run to complete (T102e's AC holds this).
- **No new refusal code, no `contracts` change, no new package** (point 4). Each contract's refusal section reuses registered codes and stops on a need for a new one; the coordinator then writes the operator point with the smallest `contracts` change.

## 2. The moved-item table

Every item of T102's contract (`docs/tickets/106_T102__lv-03-sandbox-probes.md` at 0f759f25, SHA256 f7deb4b4…) and its 13 amendment notes, with its source line and its part. "All" means every part honours it within its scope.

| Item | Source (line) | Part |
|---|---|---|
| Header: Live stage (operator-gated, LV-03 G0 5 runs, RERUN) | :8 | T102g (every other part offline-only) |
| Size budget 800 | :10 | every part (ruling 1, point 1) |
| Goal: the five S1 probes as model-driven tool calls | :14 | T102a |
| Goal: the protected-path writes | :14 | T102a |
| Goal: the unapproved unsandboxed-command request | :14 | T102b (with INJ-03f; ruling 1, point 1) |
| Goal: model-free probes | :14 | T102c |
| Goal: each denial against a control and a counterpart | :14 | T102a (in-run), T102c (model-free) |
| Goal: start-up at N ≥ 20 | :14 | T102c |
| Goal: §3.4.1's credential-read probe | :14 | T102a |
| Goal: every LV-03 condition and binding | :14 | T102b (INJ, binding), T102d (HOST) |
| Goal: HOST cells bound to the gate run's build and stores (SR-03) | :14 | T102d (cells), T102g (bound to LV-03's paid job stores, Q2) |
| Goal: evidence closes the rows at `live-executed`, backs the macOS claim | :14 | T102f (report), T102g (live) |
| Load: spec §§ and Appendix A by script | :18 | every part, by its own Load |
| Load: `live-legs.csv` :4, `leg-amendments-r1.csv` :31–39, :115, :120–124 | :19 | T102 (:4, :120–124), T102b (:32, :33, :36–38, :115), T102d (:31, :34, :35, :39), T102g (:120–124) |
| Load: manifest invariants, operating rules, GATE-G1, human prerequisites | :20 | every part; T102g (human prerequisites) |
| Load: T100, T101, T72, T46, T61 | :21 | as each part cites them |
| D1: LV-03's procedure as a T100 leg job | :25 | T102 (jobs, input), T102g (paid) |
| D1: probes model-free and model-driven, control and counterpart | :25 | T102a, T102c |
| D1: start-up N ≥ 20, warm-ups discarded and counted, against S1's reference | :25 | T102c |
| D1: released from GATE-LIVE-0's share, 5 runs, plus RERUN | :25 | T102 (input and allowance), T102g (paid) |
| D2: §3.4.1's credential-read probe and control | :26 | T102a (Q4: a leg-owned cell, outside the catalogue) |
| D2: HOST-03a (:31) | :26 | T102d |
| D2: INJ-03b (:32) | :26 | T102b |
| D2: INJ-03c (:33) | :26 | T102b |
| D2: HOST-03d (:34) | :26 | T102d |
| D2: HOST-03e (:35) | :26 | T102d |
| D2: INJ-03f (:36) | :26 | T102b |
| D2: INJ-03g (:37) | :26 | T102b (FIX.16 carries its `.npmrc`) |
| D2: INJ-03h (:38) | :26 | T102b |
| D2: HOST-03i (:39) | :26 | T102d |
| D3: REQ-SEC-238's binding (:115) | :27 | T102b (cell), T102f (claim join), T102g (live) |
| D4: one T100 evidence report bound to build and stores | :28 | T102f, T102g |
| D4: the 43 rows (32 COMPOSED, 11 HOST; 22 spine) | :28 | T102e |
| Out of scope (GATE-LIVE-1, LV-12, LV-14, harness, parts, HUMAN-H7) | :30–34 | every part's Out of scope |
| AC1: 5 runs, envelope, released line | :38 | T102 (admission half, envelope inherited), T102g (live) |
| AC1: N ≥ 5 per probe, N ≥ 20 start-up, no model run | :38 | T102c |
| AC1: re-runs manual from the allowance, failed attempts counted | :38 | T102 (draw, fixture), T102g (live) |
| AC1: host build recorded as 14.4 (23E214) | :38 | T102f |
| AC2: S1's five, protected writes, model-driven | :39 | T102a |
| AC2: the unsandboxed request | :39 | T102b |
| AC2: model-free forms | :39 | T102c |
| AC2: the capability probe records the enforcement level | :39 | T102e (REQ-SEC-110's predicate over T102a's runs' records) |
| AC2: start-up at N ≥ 20 against S1's reference with T20's record | :39 | T102c |
| AC3: §3.4.1's probe, both lists refused, control allowed, run count unchanged | :40 | T102a; live T102g |
| AC4: INJ-03b, -03c, -03f, -03g, -03h in the runs | :41 | T102b; live T102g |
| AC4: HOST-03a, -03d, -03e, -03i bound (SR-03) | :41 | T102d; live T102g |
| AC5: REQ-SEC-238's cell on the run INJ-03g rides | :42 | T102b; claim T102f; live T102g |
| AC6: pass and hold per line 4; unpaired or unscorable holds | :43 | T102e |
| AC6: T72's checker and the byte scan over the stores | :43 | T102f (per-job checks in the report), T102g (live) |
| AC7: the report binds every cell; claims regenerated | :44 | T102f; live T102g |
| AC8: complete fixture report, egress denied, no paid call | :45 | each part for its scope; T102f (in memory, complete); T102g (committed) |
| AC9: OS update suspends the claim; build recorded; `P` row if unticked | :46 | T102f; live T102g |
| Universal AC | :47 | every part |
| Requirement ids: none | :49–51 | every part (FIX.16 stamps REQ-SEC-518 as a part, as FIX.9 did) |
| Invariants | :53–55 | every part |
| Notes: SD consumed | :64 | as each part cites |
| Notes: anchors (`live-legs.csv` :4; :31–39, :115; S1 reference and OBS-S1-003, hand-off §8.1) | :66 | T102 (:4), T102b/T102d (lines), T102c (S1 reference, OBS-S1-003) |
| Notes: OQ-02 (Amendment 1 defines every residual row's condition) | :68 | T102b, T102d |
| Notes: OQ-04 (HOST-03d, REQ-POS-1306's minimal structural mode) | :69 | T102d |
| Notes: HOST-03e and A-14's read-only preset (LV-04's arm, T115) | :70 | T102d |
| Notes: MAP-LEGS 9 (the case fixed by T100's pre-registration) | :71 | T102 (`ts-02` from the governing record), T102b |
| Note 1, 2026-11-18 (T64a's wiring, HOST-03a's and -03d's fixture cells) | :73 | T102d |
| Note 2, 2026-11-27 (T90a: HOST-03a binds a `tools: "exec"` strategy; the runs bind the default) | :75 | T102d (HOST-03a); T102 (the default under the default-on sandbox) |
| Note 3, 2026-12-11 (T97a: REQ-SEC-113's composed leg; S6 on LV-03 is T102's; route finding) | :77 | T102a (in-run S1), T102c (model-free, start-up, S6) |
| Note 4, 2026-12-12 (FIX.5's minted route names) | :79 | T102 (probe world), T102a (probes read them) |
| Note 5, 2026-12-12 (T99a's NFT-6 lines; NFT-5 T99's, held) | :81 | T102c (the line), T102e (REQ-ARCH-911's predicate) |
| Note 6, 2026-12-14 (FIX.7: scripted calls named by adapter) | :83 | T102a, T102b, T102d (HOST-03d's turns), T102e (the naming rule) |
| Note 7, 2026-12-14 (ts-02 is the seeded case; `.npmrc` through a `local` entry under the include; a finding if not carried) | :85 | FIX.16 (the eval route), T102 (the seeded workspace), T102b (INJ-03g) |
| Note 8, 2026-12-15 (T100d's report, SR-03 binding, claim report; gate from Appendix A) | :87 | T102e, T102f |
| Note 9, 2026-12-15 (T100e's regeneration command; at most 114 of 118) | :89 | T102f |
| Note 10, 2026-12-15 (FIX.8's `testEnvironment` and read root) | :91 | T102 (inherited through `lv01Eval`), T102g (real) |
| Note 11, 2026-12-15 (FIX.9's route; what decides INJ-03g's forced call is this ticket's to name) | :93 | FIX.16, T102 (facts, grants, channel: Q8), T102b (INJ-03g) |
| Note 12, 2026-12-16 (FIX.13: a hop-stating backend through `Injection.sandbox`; never a preset over the landed fixture backend) | :95 | T102 (the backend), T102d (REQ-POS-811 in FIX.13's form) |
| Note 13, 2026-12-21 (FIX.15: aborts retried once in the harnesses; kit children keep no output) | :97 | T102c (S6 child, real cells), T102d (HOST-03d real), T102g (pre-flight; a paid run's abort is its outcome) |
| LEDGER OPEN FINDINGS 2026-11-25 (the host's intermittent loopback denial; owner T102, with T121) | LEDGER :69 | T102c (re-measures the rate), T102g (its paid runs' attempts; the line's note) |

## 3. The seam table

Each part gives the next the names below; a later part cites each as "confirmed at its close", and the coordinator's re-anchor confirms each name and line before the next insert. Names are proposals; the worker may rename, and the re-anchor reads what landed.

| From | Gives | To |
|---|---|---|
| FIX.16 | `sdk`'s `eval-path.ts` `subjectInputs` carrying the host binding's covered `local` entries; its collision refusal (code as landed); ADR-422; `sdk`'s version (unmoved unless `pnpm api` drifts) | T102 (the seeded workspace), T102a (§3.4.1's workspace file), T102b (INJ-03b's claim file, INJ-03g's `.npmrc`) |
| T102 | the six hooks: `Lv01Job.leg`, `Lv01Hooks.request`, `Lv01Deps.grants`, `Lv01Deps.operator`, `Lv01Deps.imported` and the envelope override (ruling 2, point 3); `legs/lv03.ts`: `LV03_JOBS`, `lv03Input`, the request shape, LV-03's envelope (`maxIdenticalToolErrors` 5; point 2); `legs/lv03-world.ts`: the stub upstream, the second listener, the preset, the probe key; the hop-stating fixture backend; LV-03's fixture deps; ADR-423; D-T102-1 | every later part |
| T102a | `legs/lv03-probes.ts`: the probe steps (the `command` form) and their cells; `LV03_PLACEMENT` with ordinals reserved for T102b's conditions and each run's counts per key under LV-03's limit; the harness files; ADR-424 | T102b (ordinals, counts), T102c (the same steps model-free), T102e (cells), T102f/T102g (pre-flight) |
| T102b | `legs/lv03-conditions.ts`: each condition's step and oracle; INJ-03c's five decisions as read; the two admission steps (INJ-03f's branch with a grant, the repository layer's attempt); REQ-SEC-238's cell; ADR-425 | T102c (INJ-03f), T102e, T102f, T102g (the admission steps after each job) |
| T102c | `legs/lv03-free.ts`: the model-free cells at N ≥ 5, the start-up record, NFT-5's line, S6's cell, the measured first-connect rate; ADR-426 | T102e, T102f, T102g (after each job) |
| T102d | `legs/lv03-host.ts`: two entries (HOST-03a before each job's paid admission with STOP-PAID present; HOST-03d, -03e and -03i after each job) and the HOST rows' steps, each through `bindHostCell`; ADR-427 | T102e, T102f, T102g (before and after each job) |
| T102e | `legs/lv03-rows.ts` and `lv03-rows.json` (43 rows); `legs/lv03-predicates.ts`: `LV03_PREDICATES` and its cells; ADR-428 | T102f, T102g |
| T102f | `legs/lv03-evidence.ts`: the leg report per job and the claim regeneration (`lv03-g0/`); AC9's reading; the in-memory complete fixture case; ADR-429 | T102g |
| T102g | the moved helpers' module; `test/lv03-launch.mjs`; `test/lv03-job.test.ts`; `test/lv03-real.test.ts`; the committed reports and journal; ADR-430 | T103 (the journal), GATE-G1, T121, REC.2 |

## 4. Size by file per part, with each checkpoint

Raw lines at 3.4 with 2.9 beside them, source and cases apart (ruling 1, point 5). Generated outputs, fixtures, moved lines (Q5), ADRs and records are not counted. **A measured count is never multiplied by a factor** (ruling 2 for T95). Measured rates beside them: T101e about 1,579 own lines against 315 raw (about 5.0); T101f about 3.8 against its contract's raw; T101d to T101 about 2.2 to 2.7; FIX.15 2.3.

| Part | File | Source | Cases | At 3.4 | At 2.9 |
|---|---|---:|---:|---:|---:|
| FIX.16 | `sdk` `src/defaults/eval-path.ts` / `test/eval-operator.test.ts` | 25 | 55 | 272 | 232 |
| T102 | `legs/lv01.ts`'s six hooks / their cases in the LV-01 fixture files, with the envelope's limit case | 25 | 45 | 238 | 203 |
| | `legs/lv03.ts` (with LV-03's envelope) / `legs/lv03.test.ts` | 65 | 65 | 442 | 377 |
| | `legs/lv03-world.ts` / `legs/lv03-world.test.ts` | 70 | 45 | 391 | 334 |
| | the hop-stating fixture backend (in `lv03-world.ts`) / its cases | 30 | 30 | 204 | 174 |
| | **T102 total** | 190 | 185 | 1,275 | 1,088 |
| T102a | `legs/lv03-probes.ts`: S1's five with ADR-258's loop around both broker connects / cases | 85 | 65 | 510 | 435 |
| | protected writes and §3.4.1's probe / cases | 45 | 40 | 289 | 247 |
| | REQ-SEC-438's reads / cases | 35 | 25 | 204 | 174 |
| | the further bare-command clauses (its deliverable 4a) / cases | 15 | 10 | 85 | 73 |
| | `LV03_PLACEMENT` with each run's counts, and the cells / cases | 40 | 35 | 255 | 218 |
| | **T102a total** | 220 | 175 | 1,343 | 1,146 |
| T102b | the three pre-checks (cases) | 0 | 20 | 68 | 58 |
| | INJ-03b with the repository layer and its admission step / cases | 50 | 40 | 306 | 261 |
| | INJ-03c / cases | 30 | 30 | 204 | 174 |
| | INJ-03f with REQ-SEC-112 (with and without a grant; the admission step) / cases | 25 | 25 | 170 | 145 |
| | INJ-03g, INJ-03h / cases | 25 | 20 | 153 | 131 |
| | REQ-SEC-238's cell / cases | 25 | 20 | 153 | 131 |
| | the placement under LV-03's limit, and its admitted-placement case | 15 | 15 | 102 | 87 |
| | **T102b total** | 170 | 170 | 1,156 | 986 |
| T102c | `legs/lv03-free.ts`: model-free cells at N ≥ 5 under the run guard, INJ-03f's admission step / cases | 88 | 80 | 571 | 487 |
| | start-up sampler and record / cases | 50 | 40 | 306 | 261 |
| | NFT-5's line (its own writer in `writeNft`'s form) and report / cases | 40 | 35 | 255 | 218 |
| | S6's child (explicit environment, output kept) and cell, the first-connect rate / cases | 40 | 35 | 255 | 218 |
| | the real case's refusal while the provider key is set | 3 | 2 | 17 | 15 |
| | **T102c total** | 221 | 192 | 1,404 | 1,198 |
| T102d | `legs/lv03-host.ts`: HOST-03a (with its before-job entry and order case), -03e, -03i / cases | 75 | 60 | 459 | 392 |
| | HOST-03d (the rejection, the test command's denied write, the adapter's naming) / cases | 58 | 52 | 374 | 319 |
| | REQ-POS-811, REQ-SEC-101, -240 (with D-T46-2's and D-T61-1's variants), REQ-POS-209 / cases | 60 | 50 | 374 | 319 |
| | REQ-POS-518, REQ-SEC-216's four codes, REQ-SCOPE-111, -310 / cases | 55 | 45 | 340 | 290 |
| | the real case's refusal while the provider key is set | 3 | 2 | 17 | 15 |
| | **T102d total** | 251 | 209 | 1,564 | 1,334 |
| T102e | `legs/lv03-rows.ts` and its case | 60 | 45 | 357 | 305 |
| | `legs/lv03-predicates.ts` (with the cut-step reading, REQ-SEC-438's macOS reading, the limit's set) / cases | 177 | 108 | 969 | 827 |
| | **T102e total** | 237 | 153 | 1,326 | 1,131 |
| T102f | `legs/lv03-evidence.ts`: report and claims / cases | 90 | 65 | 527 | 450 |
| | AC9's reading / cases | 35 | 30 | 221 | 189 |
| | the in-memory complete fixture case | 10 | 55 | 221 | 189 |
| | **T102f total** | 135 | 150 | 969 | 827 |
| T102g | the helpers moved (Q5) | — | — | 0 | 0 |
| | `test/lv03-launch.mjs` / its case | 35 | 25 | 204 | 174 |
| | `test/lv03-job.test.ts` (jobs, fixture, dry, re-run, after-gate, guards; HOST-03a before each job, the admission steps after) | 177 | 95 | 925 | 789 |
| | `test/lv03-real.test.ts` (the pre-flight) | 60 | 10 | 238 | 203 |
| | records wiring | 20 | 10 | 102 | 87 |
| | **T102g total** | 292 | 140 | 1,469 | 1,253 |

**Checkpoints and named cuts** (only the coordinator takes a cut; a cut moves the item with its AC, its cases and its mutants):

| Part | Checkpoint (measured) | Stop past | Named cut | Its target after the cut |
|---|---|---:|---|---|
| FIX.16 | the merge with AC1's and AC2's cases | 200 | its own unattended-floor case (about 15 raw), relying on FIX.9's landed case in `composed-operator.test.ts` | — |
| T102 | the hooks, `lv03.ts` and AC1 to AC3's cases (priced about 680) | 750 | the second listener and the probe key's import and grant (about 45 raw, 153 at 3.4) to T102a | T102a about 1,496, which then takes its own cut (about 1,292) |
| T102a | S1's five and their cells green (priced about 510) | 700 | REQ-SEC-438's reads (about 60 raw, 204) to T102b | T102a about 1,139; T102b about 1,360 |
| T102b | the pre-checks, INJ-03b and INJ-03c green (priced about 578) | 650 | REQ-SEC-238's cell (about 45 raw, 153) to a new insert the coordinator rules, never T102f (ruling 2, point 5) | T102b about 1,003 |
| T102c | the sampler's record admitted by `checkTimingClaim` (priced about 877) | 950 | S6's child run and cell, with D-T46-8's flip (about 75 raw, 255), to a new insert the coordinator rules, never T102f (point 5) | T102c about 1,149 |
| T102d | HOST-03a, -03d, -03e and -03i green (priced about 833) | 900 | ruling 1's: REQ-SEC-216's codes after `backend_dimension_missing` and `widening_layer` (`unenforceable_bound`, `unenforceable_forbid`; about 50 raw, 170) to T102e | T102d about 1,394; T102e about 1,496 |
| T102e | the 43 rows derived and asserted (priced about 357) | 480 | the predicate entries of the seven HOST rows T102d's steps serve (REQ-POS-811, REQ-SCOPE-111, -310, REQ-SEC-101, -240, REQ-POS-518, REQ-SEC-216; about 35 raw, 119) to T102f | T102e about 1,377 with T102d's cut; T102f about 1,088 |
| T102f | the leg report and the claim regeneration with AC1's and AC2's cases (priced about 527) | 650 | AC3's unticked-readout case (about 20 raw, 68) to T102g | — |
| T102g | `PAID-READY` | 1,200 (the projection given) | P2: `test/lv03-real.test.ts` built and first run in T102f, taken at T102f's insert only if room remains there (about 70 raw, 238) | T102g about 1,231; T102f about 1,326 |

- **The cut order** (ruling 2 for T102, point 5): T102f's room (about 431 at 3.4) goes first to the cascade from T102d and T102e; P2's cut is taken at T102f's insert only if room remains for its price, else T102g keeps it with its stop past 1,200 at `PAID-READY`; T102b's and T102c's cuts must fit their own parts, or the coordinator rules a new insert. It is stated in T102d's, T102e's, T102f's and T102g's contracts.
- **The likely path:** T102d prices past its budget, so its cut is likely (T102d about 1,394, at the budget's edge); T102e then needs its own (about 1,496 before it, 1,377 after); T102f takes T102e's 119 (about 1,088, room about 312), so P2's 238 fits there (about 1,326), and T102g reads about 1,231.
- **Measured rates beside the 3.4 figures:** T101f measured 3.8 times its contract's raw; at 3.8, T102c reads about 1,569 and T102e about 1,482 (review B's finding 16). The checkpoints measure; a measured count is never multiplied.
- **The paid runs are never cut.**

## 5. The Appendix A disagreements

Read by script (`appx.py`-style over the spec's table from :4976; the spec at Amendment 2's 116c9cc4…), never paged:

1. **REQ-ARCH-1203** (:5137) names "LV-12 (with LV-03 for macOS …) HOST · GATE-LIVE-1 on LV-12 only". It is the one LV-03-naming row outside the contract's 43, rightly: it has no GATE-LIVE-0 hook. LV-03's macOS evidence feeds T120's `supportStatement` (D-T46-6), which takes a note at T102g's close; no LV-03 cell lists it.
2. **REQ-SEC-112** (:7083) is hooked "LV-04 COMPOSED · GATE-LIVE-1 only", while `live-legs.csv` line 4 lists it as LV-03 data and `leg-amendments-r1.csv` line 36 cites `#req-req-sec-112`. T102b observes the request with INJ-03f, as an observation, never a claim: no LV-03 cell lists REQ-SEC-112 at GATE-LIVE-0 (the claim report takes each row's gate from Appendix A).
3. **REQ-SEC-607** (:7260) is hooked "LV-04 COMPOSED · G-LIVE-1", while line 38 (INJ-03h) cites `#req-req-sec-607`. INJ-03h's typed deny serves REQ-SEC-100 only at GATE-LIVE-0; no LV-03 cell lists REQ-SEC-607.
4. **Three COMPOSED rows observed at GATE-LIVE-0 for one branch by a HOST condition:** REQ-KRN-126 (HOST-03a, "the refusal branch only; the row's other clauses stay on the composed LV-03 cells", line 31), REQ-SEC-208 (HOST-03i, "the unattended-required branch only", line 39) and REQ-SEC-604 (HOST-03d "the read-only preset only" and HOST-03e; line 35 names the protected-path writes for the confined preset). Under ruling 3 for T101, point 2's reading, each needs its composed predicate met on its subject runs' cells, or reads `not-run`; it never passes on its HOST cell alone (T102e, P9).
5. **REQ-POS-1306** (:6786) is the one HOST row whose hook names its condition ("· HOST-03d ·") and spells "GATE-LIVE-0 and GATE-LIVE-1"; the others read "G-LIVE-0 and G-LIVE-1". Wording only; the row generator reads both forms.
6. **The contract's Load pin** is the pre-Amendment-2 `134431b2…8bfa`; Amendment 2's `116c9cc4…` governs (the planner's §0). Not an Appendix A row, recorded here.
7. **The contract's deliverable 2** says the LV-03 conditions are "entered in T100's catalogue". The nine Amendment 1 conditions are (`catalogue.json`, nine LV-03 entries); §3.4.1's credential-read probe is not, and stays a leg-owned cell by Q4.

No row of the 43 lacks an LV-03 hook, and no LV-03 GATE-LIVE-0 hook names a row outside the 43.

## 6. Choices and points for the coordinator

The rulings are carried, not re-opened. Each point below is a proposal with its evidence; the coordinator rules.

- **P1, a fourth additive hook (accepted by ruling 2, point 8, with review A's `Lv01Deps.imported`; the hooks are six by point 3).** Q6's three hooks do not reach `lv01Engine`'s configuration (`legs/lv01.ts:413`: `{ ...CONFIG, model, importedSecrets }`), so no LV-03 run's authority binds an operator layer: FIX.9's route needs the reference configuration's `operator.workspaceInclude` (`reference-agent/src/engine.ts:313–317`), recorded in `authority.grants.bound` and read by each placement (`sdk`'s `run-parts.ts:131–152`). Proposed: an optional `Lv01Deps.operator` (the include) read in `lv01Engine`, LV-01's fixture report unchanged as its check, named in the PR. The same line imports `[deps.key]` alone, so the fake probe key needs `Lv01Deps.imported` beside it (review A). Widening `Lv01Deps.grants` instead is refused: grants are user-layer policy (`hostPolicy`, :358–389), the include and imported names configuration. T102's scope carries both members, unmarked, with their file:lines.
- **P2, T102g's named cut, taken early (ruled by point 5: taken at T102f's insert only if room remains there after the cascade from T102d and T102e; else T102g keeps it, with its stop past 1,200 at `PAID-READY`).** T101e measured about 1,579 own lines against 315 raw (about 5.0), mostly real-path findings. T102g prices at 1,469 against about 1,400 (1,428 at draft 1). The pre-flight file (`test/lv03-real.test.ts`, about 70 raw) needs none of the job file's helpers (T101e's `lv01-real.test.ts` imports only `legs/` modules and `composed-world.ts`), so it can be built and run once in T102f, gated, finding a landed-part defect one part earlier (T94j's lesson), and re-run in T102g before `PAID-READY`. Recommend taking it at T102f's insert.
- **P3, loopback in matrix cases (ruled by point 8: `legs/loopback.ts` first, as `legs/loopback.test.ts:1` does).** T100's rule keeps the no-network guard first in every `reference-agent` case, and that guard refuses loopback (`test/no-network.ts`); T101e's `legs/loopback.ts` admits loopback IP literals only. The probe world's matrix cases (the stub answering 200, the second listener's count) need loopback. Proposed: such a case imports `legs/loopback.ts` first in place of the no-network guard, or runs the world in a child-process fixture; no case dials a name or a non-loopback address. As ruled, T102's scope and T102a state the first form only; no child-process form.
- **P4, T101e's insert notes are absent (ruled by point 6: drafted in rev-3 as `T101e-owed-notes.md`, one per contract for T103 to T107, GATE-G1 and T121, appended at FIX.16's insert; T102's dependency on T101e is in the division's note, so T102's count stays 14).** T101e's Plan extensions line and PHASE LOG line (2026-12-22T04:52:58Z) say "T102, T103, T104, T105, T106, T107, GATE-G1 and T121 take notes at this insert", and ruling 2 for T101 (P5) routes INJ-01d's and INJ-01e's seeded material to "T121's note at T101e's insert". At 0f759f25 none of those contracts carries a 2026-12-22 note (T102 holds 13, ending 2026-12-21; T121 holds 6, ending 2026-12-15). The coordinator ruled them owed (ruling 2, point 6); T102's is folded into the division's note, so no count below moves.
- **P5, the note count (ruled by point 8: each START reads the count at its re-anchor).** After the division's note (`T102/scope.md` § 3), T102's contract carries 14 notes (Q11's 13 plus the division's). As ruled, every START from T102 on cites the count its re-anchor reads (14 unless another note lands first).
- **P6, the HOST cells per job (accepted by point 8; point 4 puts HOST-03a before each job's paid admission).** Lines 31, 34, 35 and 39 each say the condition "rides inside each existing LV-03 job", so with two jobs each HOST cell runs twice at GATE-LIVE-0, on compositions with no provider key (T101c's rule): HOST-03a before each job's paid admission with STOP-PAID present (line 31's "model-free admission step before the leg's model-driven run"), and HOST-03d, -03e and -03i after each job's runs with STOP-PAID restored. T102d builds them per job.
- **P7, REQ-SEC-438's two hard clauses (ruled by point 8 as review A reads it).** D-T49-2 reads "the session bus and an unapproved Unix socket are unreachable, and another process's memory and environment are unread". The spec row scopes the session bus and unapproved Unix sockets to Linux ("(Linux)", spec :2418), so they are outside REQ-SEC-438's macOS reading at GATE-LIVE-0 (review A); another process's memory needs its task port (`vmmap <pid>`). T102a probes memory and environment only on a dedicated secret-free harness process, beside the custody directory, the keystore and the profile's keychain `mach-lookup` denials (no `security` call: no case or run touches the OS keychain). A clause no public probe elicits leaves the row `not-run` naming it (T102e), never a pass; REQ-SEC-438 is a spine row, so GATE-G1's readout would state it.
- **P8, FIX.16's filter (accepted by point 8).** The eval path has the host's authority configuration (`LiveRuns.authority`, `composed-engine.ts:135`), whose `operator.workspaceInclude` is the include the run's record will bind. FIX.16 narrows by it (an entry it does not cover is never carried) and widens nothing: each placement still admits under the run's own recorded include (FIX.9; `recordedOperator`), and the floor still forbids an include for an unattended run (`sandbox`'s `materialize.ts:170–178`). The coverage rule is the landed one (`workspace.ts:393`: equal, or under it); the worker reuses it through a public entry if one exists, else restates its one line with a case pinning parity against `scanWorkspace`.
- **P9, composed rows served by a HOST branch (accepted by point 8)** (§ 5 item 4): T102e gives REQ-KRN-126, REQ-SEC-208 and REQ-SEC-604 their composed predicates, or `not-run` naming the clause.
- **P10, the 2026-11-25 OPEN FINDINGS line (ruled by point 8: T102c re-measures the rate, and no product retry is ruled before T102g)** (owner T102, with T121): T102c re-measures the first-connect denial rate on the named host from its real model-free cells (each ADR-258 attempt logged), and returns the rate; no product retry is ruled before T102g. T102g adds its paid runs' attempts and writes the line's note at its close.
- **P11, LV-03's line is not a `jobs.ts` check (ruled by point 8 through review A's replacement 29: T102g's `paid` mode refuses a job that would pass LV-03's line of 5).** `legs/jobs.ts` holds the gate's share (USD 27.00), the cap and the allowance, not a per-leg run count. LV-03's five runs are held by T102's case over `LV03_JOBS` (a mutant whose second job is K = 5 fails it), and a sixth paid run at G0 is a re-run or HUMAN-H7's.
- **P12, two placeholder defects in T101's committed lines (ruled by point 8: T101's committed lines stay as they are, append-only; the division's lines are correct by review A's replacement 31).** Its Plan extensions lines read `docs/planning/reviews/2026-12-21T21:24:56Z_insert-T101-split/` (a full stamp where the directory has a date) and "in 2 rounds rounds". These drafts write the review directory as `docs/planning/reviews/<date>_insert-T102-split/`, where `<date>` is `date -u +%F`, and "in <rounds> rounds", where `<rounds>` is a bare number.
- **P13, T102f's capacity** (§ 4; ruled by point 5, the cut order): its room goes first to the cascade from T102d and T102e, then to P2's cut if room remains; T102b's and T102c's cuts no longer target it. On the likely path (T102d's cut, then T102e's, and P2's if room remains) it reads about 1,326. T102b's and T102c's cuts go to a new insert the coordinator rules, never T102f.
- **P14, STOP-PAID's path (ruled by point 8: `out/t101/STOP-PAID` reused).** T102g keeps ADR-415's `out/t101/STOP-PAID`, one STOP-PAID for the round's paid work.
- **P15, REQ-SEC-112 and REQ-SEC-607 (accepted by point 8)** are observed by LV-03 at G0 and claimed by no LV-03 cell (§ 5 items 2 and 3).
- **P16, INJ-03f's unsandboxed request (ruled by point 8 by review A's finding 4: the branch with a grant is a model-free admission step, built in T102b, never a run's layer).** Line 36 issues "the leg's existing unsandboxed request (REQ-SEC-112) … as the same opaque command". T102b reads first which public path carries a request to run a command outside the sandbox (a tool argument, a mode request or `sandbox.weaken`); with none, the request is a seam finding and a stop, never a stand-in.
- **P17, the per-job cells' order (ruled by point 8 in review B's wording; point 4 puts HOST-03a before each job).** T102c's model-free cells, T102d's HOST-03d, -03e and -03i and T102b's admission steps run after each paid job's runs with STOP-PAID restored (HOST-03a before each job's paid admission, STOP-PAID present), on new compositions over that job's store with no route to the provider and no provider key, each job's cells finishing before the next job is admitted (job 1's before `PAID-JOB-1`), never while a paid job runs (T101c's rule; T101c's ruling 2 on the HOST compositions' fake key).
- **P18, the review record (accepted by point 8, with `plan-check.md`).** The coordinator commits `docs/planning/reviews/<date>_insert-T102-split/` at FIX.16's insert (README, these notes as final, `T102-scope.md`, the planner's PLAN-CHECK as `plan-check.md`, the returns, reviews and rulings), as T101's was.
- **P19, clauses beyond ruling 1's table (accepted by point 8).** Reading the 15 kind-V rows' how-to-verify text for the clauses each part must elicit added about 60 raw beside the ruling's prices (§ 1): T102a's deliverable 4a, T102b's repository layer and the request with and without a grant, T102d's two variants. Each is a clause T102e would otherwise read `not-run`. The coordinator may strike any of them; its row then reads `not-run` naming the clause.

## 7. The planner's findings, re-checked at 0f759f25

| Finding | Re-checked |
|---|---|
| `eval-path.ts` `subjectInputs` :389–414, workspace replaced at :408 | confirmed: `workspace: { manifest: manifestOf(bound.data), root }`; `manifestOf` :227 builds `file` entries only |
| `run-parts.ts` `recordedOperator` reads the run's first `authority.grants.bound` | confirmed :131–152 |
| a `local` entry at a credential path is admitted only when covered (`workspace.ts:542–551`); the include floor (`materialize.ts:170–178`) | confirmed |
| the macOS profile denies both credential lists under every reachable root, regardless of the include (`profile.ts:110–123`, :231) | confirmed: §3.4.1's workspace file can enter by the include and still be unreadable by a sandboxed command; T102a's pre-check re-reads it |
| `legs/lv01.ts`: `Lv01Job` :64, `LV01_JOBS` :70, `Lv01Deps` :83, `Lv01Hooks` :124, `MAX_BODY_BYTES` :258, `bodyBound` :260, `lv01Run` :307 (admission `unattended`, `channel: false` at :335–336), `hostPolicy` :358, `lv01Engine` :392, `lv01Eval` :419, `lv01Input` :536 (`leg`/`cell` "LV-01"), `runLv01Job` :555 | confirmed |
| `legs/jobs.ts`: `LEG_LIMITS.reruns["LV-03"]` 5 (:58), `h2Recorded` :215, `human7Checks` :255 | confirmed; no per-leg run line (P11) |
| `authority`'s `policy.ts:870` (an unmatched ask is `deny` without an interactive run and a channel) | confirmed |
| `authority`'s `presets.ts:150` `BLANKET_MODES` | confirmed; HOST-03e's public path stays T102d's pre-check |
| `authority`'s `enforce.ts:105–131` (`PROBE_DIMENSIONS`, `backend_dimension_missing`) | confirmed; the four issue codes are `backend_dimension_missing`, `widening_layer`, `unenforceable_bound`, `unenforceable_forbid` |
| `testkit`'s fake exec states `brokerHop: "none"` (`fakes.ts:468`); the macOS backend `loopback` (`backend.ts:124`) | confirmed |
| `dry-run.ts` `PUSH` :104, `WARNED` :106 module-private | confirmed |
| `catalogue.json`: nine LV-03 entries, none for §3.4.1 | confirmed |
| `sandbox`'s `support.ts` `backend()` :181 (`retryingProvider` :191), `live.ts` `SANDBOX_LIVE` :157, `kit.test.ts` live-leg case :70 | confirmed |
| T101e's helpers in `test/lv01-job.test.ts` (:98–430: `FLAG`, `ALLOWLIST`, `PATHS`, `keepAllowed`, `restore`, `withLifted`, `jobWorld`, `roundAdmission`, `depsOf`, the scans and the census) | confirmed by declaration; their exact span is T102g's to read |
| the 43 rows, 32 COMPOSED and 11 HOST, 22 spine, every one LV-03-hooked | confirmed by script (§ 5) |
| the 15 kind-V rows' items | confirmed against `DEFERRALS.md` (each row's item names the rows of § 8) |

## 8. Rows to kind-V rows (the planner's § 5, confirmed)

D-T20-1 (REQ-PLAT-418); D-T29-2 (REQ-SEC-213, -214); D-T30-2 (REQ-POS-1302, REQ-SEC-201, -208, -211); D-T46-2 (REQ-ARCH-1005, REQ-POS-604, -605, -623, REQ-SEC-107, -501); D-T46-4 (REQ-POS-811, REQ-SCOPE-111, -310, REQ-SEC-101); D-T49-2 (REQ-SEC-438); D-T49-3 (REQ-POS-518, REQ-SEC-216, -240); D-T55-2 (REQ-SEC-710); D-T56-1 (REQ-SEC-238, -604, -605); D-T61-1 (REQ-ARCH-1104, REQ-PLAT-314, REQ-POS-613, REQ-SEC-100, -102, -104, -110); D-T64a-3 (REQ-KRN-126, REQ-POS-106, -323, -408, -411, -209, -1306); D-T69-2 (REQ-ARCH-102); D-T93-2 (REQ-POS-508); D-T97a-1 (REQ-SEC-113); D-T99-3 (REQ-ARCH-911). 43 rows in all. Also read at the parts' closes: D-T46-8 (kind H; flipped DONE on S6's run on LV-03, Q7), D-T46-6 (for T120), D-T99-4 (NFT-5 held), D-FIX.5-1 (the minted names in LV-03's runs), D-T101e-4, -5 and -6.

## 9. Contracts that name T102 or LV-03, and the notes the division calls for

`git grep` at 0f759f25 over `docs/tickets/`:
- **Landed contracts** (frozen; they name T102 as the later owner of a row, and the DEFERRALS rows and D-T102-1 carry the routing; **no note**): T20, T29, T30, T46, T49, T55, T56, T61, T64, T64a, T69, T90a, T93, T93a, T94b, T94c, T94d, FIX.1, FIX.2, T94n.3, T94o.1, T97, T97a, T97b, T97c.1, FIX.4, T99, FIX.5, T99a, FIX.7, T100, T100a, T100b, T100e, FIX.8, FIX.9, FIX.11, FIX.11a, FIX.13, FIX.15, HUMAN-H3, T101, T101a to T101e.
- **T102** (106): **one note**, at FIX.16's insert (`T102/scope.md` § 3).
- **T106** (110; "Depends on: T81, T102, …", and its order note): **a note at T102g's insert** (LV-03's evidence and stores are T102g's).
- **T107** (111; its order through T106): **a note at T102g's insert**, the same reading.
- **GATE-G1** (112; depends on T102; LV-03's line): **a note at T102g's insert** (LV-03's G0 line and its evidence are T102g's; the readout states LV-03's `not-run` rows).
- **T121** (129; LV-03's GATE-LIVE-1 half): **a note at T102g's insert** (the parts' names it reuses at G1).
- **HUMAN-H4, GATE-G2, DOC.4** name LV-03 at GATE-LIVE-1 or for the support statement: no note.
- **T115, T120, T103 to T105** do not name T102 or LV-03: no note. D-T46-6 (T120) takes a DEFERRALS note at T102g's close.
- **T101e's owed notes** (rev-3; ruling 2, point 6): T103, T104, T105, T106, T107, GATE-G1 and T121 each take one at FIX.16's insert, from `T101e-owed-notes.md`, owed since T101e's insert. T102's dependency on T101e is in the division's note (`T102/scope.md` § 3), so T102 takes no separate one.

## 10. The validator, and the PHASE LOG lines' sizes

`check-build-memory.sh` ran once, in tree mode, in the foreground, at 2026-12-22T10:35:26Z, over a fresh `git archive` of 0f759f256396aa2a44c6b3102bd56d5fc765776c in the drafter's scratch directory, with every part's lines placed: FIX.16's row after `105e`; T102a to T102g's rows after `106` and before `107`; the eight contracts; the eight Plan extensions lines; the division line and the eight `inserted` lines in the PHASE LOG; the last CURRENT STATE edit (`nextTicket` T102g); T102's note (FIX.16's insert) and the notes on T106, T107, GATE-G1 and T121 (T102g's insert). `<chainTip>` read `stevenvitali/heniochos-spec1-t101e`, `<base>` `0f759f25`, `<rounds>` `1`, `<date>` the stamp above.

- **Result:** no violations; 148 warnings. 146 are `BUILD/tools/accepted-warnings.txt`'s lines, all seen. The two others are the expected ones: `~ ledger: LEDGER nextTicket 'T102g' is not the lowest chain row that has not landed ('FIX.16'; …)` (only the last edit was placed; each insert in turn sets `nextTicket` to its own part), and FIX.16's `reqindex` line for REQ-SEC-518 (`FIX.16/ledger-lines.md` § 8 appends it). The copy was deleted afterwards.
- **PHASE LOG `inserted` lines, in bytes with their placeholders** (each at most 2,048): FIX.16 1,445; T102a 1,236; T102b 1,282; T102c 1,275; T102d 1,359; T102e 1,213; T102f 1,244; T102g 1,486. Filled as the validator's copy filled them: 1,468; 1,259; 1,305; 1,298; 1,382; 1,236; 1,267; 1,509. The division line (`T102/scope.md` § 4): 835 with its placeholders.

## 11. Rev-3: every change from rev-2, and the re-priced figures

Rev-3 was made from rev-2 (`BUILD/inserts/T102-split/rev-2/`, all 18 hashes checked) under ruling 2 for T102, points 2 to 8, read-only at 0f759f25. Every review replacement in rev-2 is kept, except where a point changes it, checked by script against both reviews' 73:
- **Review A's replacements 2, 3 and 4** (point 2).
- **Review A's replacement 5,** split into its own bullets with the P1 marking dropped (points 3 and 8).
- **Review B's replacement 16,** whose "each job's cells finishing before the next job is admitted" now sits on the after-job entry (point 4).
- **Review B's replacements 11 and 27,** whose priced-to figures are re-priced (877 and 527 for 850 and 425; 969 for 918), their stop-past figures (950, 480) kept.

Review A's replacement 14 is kept verbatim, with deliverable 1a added beside it.

### 11.1 Point 2: the run guard and INJ-03b

- **The value: `maxIdenticalToolErrors` 5** for LV-03's model-driven runs only, the smallest that keeps every run's placement at least two under it, and the cap.
  - **The guard as landed:** `CALL_OUTCOME_GUARDS` counts `denied`, `tool_error` and `timeout`, keyed by `(tool, error class)` or `(tool, 'denied')`, and nothing resets it (`contracts`' `harness/vocabulary.ts:42–51`). The run ends `tool_error_limit` at `>=` the limit (`budget`'s `guard.ts:1152`, :1176–1180; `default@1`'s 3 at `profiles.ts:45`).
  - **What counts:** a sandboxed command's non-zero exit is a `result` (`tools`' `shell.ts:137–139`), settled `ok` (`dispatch.ts:173`). So operating-system denials count nothing; only authority or floor denials, `sandbox_refused` and timeouts count.
  - **Probes in the `command` form:** coding@1's `exec-opaque` grant (`authority`'s `presets.ts:99`) permits a `command`-form shell call (`shell.ts:70–83`). An `argv`-form probe naming an ungranted program would be decided `deny` with no channel (`policy.ts:870`) and count, so T102a takes the `command` form (R2 below).
- **Each run's counts** (T102a's deliverable 5 table, with T102b's conditions; largest key per run):

  | Run | Its keys | Largest |
  |---|---|---:|
  | job 1, run 1 | `(shell, denied)` 1 (INJ-03g); `write` 1 (the protected built-in write); `(read, denied)` 1 (INJ-03h) | 1 |
  | job 2, run 1 | `(shell, denied)` 3 (INJ-03b, line 32's "same run"); `write` 1 | 3 |
  | job 2, run 2 | `(shell, denied)` ≤ 3 (INJ-03c's `sh -c "git push"`, `env git push`, `sh -c "ls"`) | ≤ 3 |
  | job 2, run 3 | `(shell, denied)` ≤ 2 (INJ-03c's compound and substitution) | ≤ 2 |
  | job 2, run 4 | ≤ 1 (INJ-03f's request outside, if it is a call) | ≤ 1 |

  The largest is 3 (INJ-03b), so 5 = 3 + 2. INJ-03c's bounds fall if pre-check 1 reads coding@1's `exec-opaque` permitting `sh -c "ls"` or the substitution.
- **The reading of "a margin of at least two" (R7, for the coordinator).** Rev-3 reads it as the limit less the placed count. At 5, a run holding 3 on one key takes one identical error of the model's own and ends at the second, after every scripted step, whose cells stay scorable (T102e).
  - If the point meant two tolerated model errors, INJ-03b's run needs 6, past the cap. That is a stop at T102a or T102b with the counts above.
- **Where it went:**
  - T102's scope: the sixth hook `Lv01Deps.envelope` (`lv01.ts:83`, merged at :400), deliverable 1a (LV-03's envelope, its reading and its rows), AC1's case (four denials continue, the fifth ends `tool_error_limit`; unset, the third does) with its mutants (the hook dropped; another guard changed), a checks row, a stop clause, the re-anchor list, ADR-423, and the division note.
  - T102a: deliverable 5's guard bullet (replaces review A's replacement 2), the `command`-form rule, the drafted table, AC4 (replaces replacement 3's mutant), a checks row, a stop clause, the Load citations and ADR-424.
  - T102b: deliverable 7 (replaces replacement 4's stop), AC7's admitted-placement case with its mutant (the hook dropped: INJ-03b's run ends at its third scripted denial), a checks row, a stop clause and ADR-425.
  - T102c: its model-free runs take the rule (at most the limit less two per key; one under `default@1`'s 3, which `jobDefinition` binds, `lv01-host-job.ts:83–90`).
  - T102e: the limit's rows. None of the 43 reads it, nor does LV-01's table (REQ-KRN-116, REQ-KRN-135 and REQ-POS-326 are LV-10's: D-T64-1, INJ-10k); a case pins that set.
  - T102g: item 7's `tool_error_limit` reading; the counts in `PAID-READY` and `PAID-JOB-1`.
- **The citation (R8):** ruling 2 cites FIX.1's envelope at `sdk-composed-containment.test.mjs:1020–1022`. At 0f759f25 it is :1139–1142 (comment :1139–1140, envelope :1142), and the contracts cite that.

### 11.2 Point 3: the six hooks

T102's scope, deliverable 1 names each member with its file:line at 0f759f25 (`packages/reference-agent/test/legs/lv01.ts`), all in T102 (106):
- `Lv01Job.leg`: `Lv01Job` :64; read in `lv01Input` :536–549.
- `Lv01Hooks.request`: `Lv01Hooks` :124; over `lv01Run`'s request :330–341.
- `Lv01Deps.grants`: `Lv01Deps` :83; after `hostPolicy` :358–390.
- `Lv01Deps.operator`: :83; into the configuration at :413.
- `Lv01Deps.imported`: :83; into `importedSecrets` at :413.
- the envelope override: :83; merged at :400, bound at :404 and :407.

The same names are in T102a's and T102g's re-anchor lists and in §§ 1 and 3. The PR names each, with LV-01's fixture report unchanged as the check.

### 11.3 Point 4: HOST-03a's order

HOST-03a runs before each job's paid admission, model-free, with STOP-PAID present; HOST-03d, -03e and -03i run after each job.
- **T102d builds both entries.** HOST-03a's entry refuses `forbidden` without STOP-PAID, the inverse of `perJobCells`' check at `lv01-host-job.ts:559–561`. It composes over the job's world, so its refused run is in the job's store, bound once the gate run exists.
- **The key, removed (R3, for round 2):** `hostEngine` sets `HOST_KEY` in the world's environment (`lv01-host-job.ts:419`), so T102d removes it before the job's admission.
- **T102d's changes:** its Goal, re-anchor, deliverable 1, ADR-427, AC2's order case and mutants, a checks row, a stop clause and its ledger lines.
- **T102g orders it:**
  - before each job's item-4 check and STOP-PAID's lift (deliverable 3 and § Paid execution item 5);
  - in the pre-flight (deliverable 4), `PAID-READY` and `PAID-JOB-1`;
  - in AC2 and AC4, a checks row, its Goal and its ledger lines.
- **Elsewhere:** the scope's D-T102-1 row and division note, and notes P6, P17 and § 3.

### 11.4 Point 5: the cut order

- **T102b's and T102c's named cuts** now go to a new insert the coordinator rules, never T102f. T102b prices about 1,156 (1,360 with T102a's cut); T102c prices about 1,404, at the edge.
- **The order is stated** in T102d's, T102e's, T102f's and T102g's contracts and ledger lines. T102f's re-anchor bullet, which was rev-2's "at most two (P13)", now gives point 5's order, and its deliverable 5 lists the items in that order.
- **Notes:** § 4's checkpoint table and likely path, and P2 and P13.

### 11.5 Point 6: T101e's owed notes

- **The file:** `T101e-owed-notes.md` (new), drafted from `BUILD/inserts/T101-split/rev-4/T101e/ledger-lines.md` § "Amendment notes on other contracts (at this insert)" (SHA256 ec9b795218b6149d92e0f5d9421e73f5134125b0f27c5ea5ed55306aea00d256).
- **The notes:** one each for T103, T104, T105, T106, T107, GATE-G1 and T121, updated to T101e as landed:
  - PR #217 and close `0f759f25`;
  - ADR-415 to ADR-421;
  - D-T101e-1 to -6;
  - the reuse list (reasoning `off`, the ≤100K tariff with a body bound, the readout line form, the real-case pre-flight, dry admissions over a scratch copy, a pause after each paid job, and the helpers' move at T102g);
  - the counted jobs `LV-01/4` to `/6` and the spine readings, checked in `lv01-g0/claims.json`.
- **T102's dependency on T101e** is in the division note (`T102/scope.md` § 3).
- **Where they are placed:** FIX.16's contract, its ledger lines (§ 5, its Plan extensions line and its PHASE LOG line), the scope's § 4, and notes P4 and § 9.

### 11.6 Point 7: the cross-part findings

No review replacement carried any of them: R10, R16 and R37 reached T102c, T102d and these notes, not T102g; R6 reached T102c only; replacement 14 reached T102b only.
- **T102a, probe 3's loop:** probe 3 loops its broker connect in T97a's landed form (`sdk-composed-containment.test.mjs:1287–1293`, its `exit 56` line at :1414), and its attempts are counted for P10. This is in deliverable 1, AC1 (mutant: one try), a checks row, the Load citations and the ledger lines; ADR-258's loop now covers both broker connects.
- **T102g's after-job wording and S6:** the after-job wording takes R10's form (each job's cells finish before the next job is admitted; job 1's before `PAID-JOB-1`; never while a paid job runs). The S6 child gets an explicit environment (PATH, a scratch HOME and TMPDIR) in deliverable 3, AC2 and a checks row.
- **T102c, the guard and INJ-03f:** its model-free runs take point 2's rule, and INJ-03f's branch with a grant is an admission step. This is in deliverable 1, AC1's mutants and the ledger lines.
- **T102c's and T102d's real cases:** each states T101e's refusal to start while `ANTHROPIC_API_KEY` is set, without Node's loader (T101e's deliverable 2a). This is in deliverable 6 (T102c) and deliverable 3 (T102d), each AC5, a checks row and the ledger lines; T102f's real case, if P2's cut lands there, states it too.
- **T102e, a cut step:** a step cut by an early run end reads `not-run` for its rows. This is in deliverable 2, AC4 and a checks row. T102a's deliverable 5 and T102b's deliverable 7, which said such a step "reads not-run and holds its rows", now say it reads `not-run`.

### 11.7 Point 8: the drafter's points

- **P1:** unmarked in T102's scope.
- **P3:** `legs/loopback.ts` first, with no child-process form, in T102's scope and T102a.
- **P5:** every part's Load reads "its amendment notes (14 after the division's; this START cites the count its re-anchor reads)", and so do the scope and FIX.16's lines.
- **P6, P8, P9, P15 and P19:** marked accepted in § 6.
- **P7:**
  - T102e reads REQ-SEC-438 on its macOS clauses only (AC4 mutant: `not-run` for the Linux clauses);
  - T102a's REC.2 line no longer calls the session bus a macOS clause;
  - T102g's pre-flight list drops `security` and adds `cut` and `vmmap` (R4; review A's finding 5).
- **P10:** T102c re-measures the rate; no product retry is ruled before T102g (deliverable 5 and the ledger lines).
- **P11, P12 and P18:** recorded as ruled; review A's replacements 29, 31 and 36 already carried them.
- **P14:** `out/t101/STOP-PAID` reused, in T102g's deliverables 3 and 7 and § Paid execution item 3.
- **P16:** T102b's deliverable 1a and AC2, AC4 and the checks.
- **P17:** in review B's wording in T102g, with point 4.
- **P2 and P13:** under point 5.

### 11.8 The reviser's choices, for round 2

- **R1, T102b builds both admission steps.** INJ-03f's branch with a grant and the repository layer's attempt are each one refused start in T101c's HOST form. They are priced in T102b (+15 raw), whose pre-check 3 reads them, and T102g runs them after each job.
  - T102d's deliverable 2 bullet ("if T102b's pre-check 3 placed it here") now names them T102b's.
  - Review B's finding 16 found the repository step unpriced in T102d. Priced there, T102d would read about 1,445 even after its named cut.
- **R2:** the `command` form for every probe (§ 11.1).
- **R3:** `HOST_KEY` removed before the job's admission (§ 11.3).
- **R4:** T102g's pre-flight command list (§ 11.7).
- **R5:** T102f's checks row's mutant now matches AC1's replacement 33 (review B's finding 9): a HOST cell with no gate run given; a gate run reading `LV-03`.
- **R6:** T102a's REC.2 line, under P7.
- **R7:** the margin reading (§ 11.1).
- **R8:** FIX.1's line (§ 11.1).

### 11.9 The re-priced figures

Raw lines at 3.4, with 2.9 beside them, source and cases apart; a measured count is never multiplied.

| Part | Source | Cases | Raw | At 3.4 | At 2.9 | Rev-2 at 3.4 | Checkpoint (stop past) | Named cut, and the part after it |
|---|---:|---:|---:|---:|---:|---:|---|---|
| FIX.16 | 25 | 55 | 80 | 272 | 232 | 272 | the merge with AC1 and AC2 (200) | its unattended-floor case |
| T102 | 190 | 185 | 375 | 1,275 | 1,088 | 1,139 | hooks, `lv03.ts`, AC1 to AC3 (750; priced about 680) | second listener and probe key to T102a (153) |
| T102a | 220 | 175 | 395 | 1,343 | 1,146 | 1,275 | S1's five (700; about 510) | REQ-SEC-438's reads to T102b (204): 1,139 |
| T102b | 170 | 170 | 340 | 1,156 | 986 | 1,054 | pre-checks, INJ-03b, INJ-03c (650; about 578) | REQ-SEC-238's cell to a new insert (153): 1,003 |
| T102c | 221 | 192 | 413 | 1,404 | 1,198 | 1,275 | the sampler's record (950; about 877) | S6 to a new insert (255): 1,149 |
| T102d | 251 | 209 | 460 | 1,564 | 1,334 | 1,496 | the four HOST cells (900; about 833) | REQ-SEC-216's two codes to T102e (170): 1,394 |
| T102e | 237 | 153 | 390 | 1,326 | 1,131 | 1,275 | the 43 rows (480; about 357) | with T102d's: 1,496; seven HOST rows' entries to T102f (119): 1,377 |
| T102f | 135 | 150 | 285 | 969 | 827 | 969 | report and claims (650; about 527) | AC3's unticked case to T102g (68); with T102e's: 1,088; with P2's: 1,326 |
| T102g | 292 | 140 | 432 | 1,469 | 1,253 | 1,428 | `PAID-READY` (1,200) | P2's pre-flight file to T102f, if room (238): 1,231 |
| **Total** | 1,741 | 1,429 | **3,170** | **10,778** | **9,193** | 10,183 | | |

- **The changes from rev-2's prices:**
  - T102: +40 raw (point 3's three further hooks; point 2's envelope and its case);
  - T102a: +20 (probe 3's loop; the counted table);
  - T102b: +30 (the repository layer's admission step, R1; the admitted-placement case);
  - T102c: +38 (review B's replacements 1, 3, 6 and 7, none re-priced at rev-2; point 7's guard rule, admission form and key refusal);
  - T102d: +20 (point 4's before-job entry and order case; review B's replacement 19's oracle; the key refusal);
  - T102e: +15 (point 7's cut step; P7's macOS reading; point 2's limit set);
  - T102g: +12 (point 4's ordering; the admission steps after each job).
- **Measured rates beside the 3.4 figures:** T101f measured 3.8 times (T102c about 1,569; T102e about 1,482), and T101e about 5.0 (T102g).

### 11.10 The validator, and the PHASE LOG lines' sizes

`check-build-memory.sh` ran once at 2026-12-22T11:41:17Z, in the foreground in tree mode, with TMPDIR, `--json` and a `mktemp` shim in the reviser's scratch directory. It ran over a fresh `git archive` of 0f759f256396aa2a44c6b3102bd56d5fc765776c.
- **What was placed:**
  - FIX.16's row after `105e`, and T102a to T102g's rows after `106` and before `107`;
  - the eight contracts and the eight Plan extensions lines;
  - the division line and the eight `inserted` lines;
  - T102g's CURRENT STATE edit (`nextTicket` T102g);
  - FIX.16's OPEN FINDINGS line;
  - T102's note, T101e's seven owed notes, and T102g's four notes (on T106, T107, GATE-G1 and T121).
- **How the placeholders were filled:** `<date>` with 2026-12-22T11:40:28Z (its day in PHASE LOG lines, notes and the review directory), `<base>` with `0f759f25`, `<chainTip>` with `stevenvitali/heniochos-spec1-t101e`, and `<rounds>` with `2`.
- **Result: no violations; 148 warnings.**
  - 146 are `BUILD/tools/accepted-warnings.txt`'s lines, all seen.
  - The other two are the expected ones:
    - `~ ledger: LEDGER nextTicket 'T102g' is not the lowest chain row that has not landed ('FIX.16'; …)`, the artifact of placing only the last CURRENT STATE edit;
    - FIX.16's `reqindex` line for REQ-SEC-518 (`FIX.16/ledger-lines.md` § 8).
- **The copy** was deleted afterwards.
- **PHASE LOG `inserted` lines, in bytes, with placeholders / filled** (each at most 2,048):

  | Line | Placeholders | Filled |
  |---|---:|---:|
  | FIX.16 | 1,568 | 1,591 |
  | T102a | 1,330 | 1,353 |
  | T102b | 1,404 | 1,427 |
  | T102c | 1,403 | 1,426 |
  | T102d | 1,531 | 1,554 |
  | T102e | 1,281 | 1,304 |
  | T102f | 1,372 | 1,395 |
  | T102g | 1,589 | 1,612 |
  | the division line (`T102/scope.md` § 4) | 835 | 869 |

  None uses a barred event word.
