# T101 split — drafter's notes (draft 1)

Drafted 2026-12-21T18:21:18Z at aecbf544 (the HUMAN-H2 and HUMAN-H3 records on FIX.15's close 212fddb6), under the coordinator's drafter START (`_coordinator/2026-12-21-T101-split-drafter-start.txt`, SHA256 7c80b4b638c4dca031b8edf1f83cd4d853988a5925049ac2067c0e44520eab7d, checked). Harness: claude-code/claude-opus-5-5/xhigh.

- **Work files re-hashed, all matching:** ruling 1 for T101 (a3e32d05…), the worker's plan check (9956c95a…) and plan (491bb7e3…), the T101 worker START (2c9affdd…), `pricing.md` (6a0af875…), `models-overview.md` (c287d636…), `fetched-at.txt` (f69df799…), the chain notes at 212fddb6 (22d20858…).
- **Repository pins checked:** T101's contract 5dfac75e… (23 amendment notes counted), the spec 116c9cc4… (Amendment 2's).
- **Reads:** every repository read was `git show`, `ls-tree` or `grep` with a path list at aecbf544. Of the price retrievals, only `pricing.md` lines 15–16, 36, 37 and 230, `models-overview.md` lines 27 and 33, and `fetched-at.txt` were read.

> Sections 1 to 10 are draft 1's as round 1's replacements left them. § 11 records every later change and governs where they differ (among them `haiku.ts` in T101c with ADR-412, the bindings in T101d, REQ-ARCH-910's reading in T101f, the real case at K = 1 in T101e, ADR-414 T101f's and ADR-415 T101e's), and every contract governs over these notes.

## 1. The split plan

Ruling 1 for T101, point 1, cuts the contract into six rows, all inserted directly after row 105 and before T102 (row 106):

| part | row | file (`docs/tickets/`) | scope | live stage | ADR |
|---|---|---|---|---|---|
| T101 | 105 | `105_T101__lv-01-composed-coding-eval-g0.md` (frozen; one amendment note) | the LV-01 run path, the three job inputs, G0-01t and the malformed call through a scripted-then-real slot, AC9's fixture mode for its scope, the Haiku 5.5 price and capability entry | offline (no paid call; its header's operator-gated stage is carried by T101e) | ADR-409 |
| T101a | 105a | `105a_T101a__in-run-conditions.md` | INJ-01k, -01l, -01m, -01o, -01r, their placement and oracles; the G0 scope records of the LV-01 conditions not run at G0 | offline-only | ADR-410 |
| T101b | 105b | `105b_T101b__checks-and-evidence.md` | the per-run and per-job checks (HOST-01b, T72's checker and byte scan, the client-path scan, T97c.1's census, the broker's destinations), the bindings, the kept row-list generator, the evidence and claim assembly | offline-only | ADR-411 |
| T101c | 105c | `105c_T101c__per-job-host-cells.md` | the HOST cells that ride each job: HOST-01h, -01i, -01j, -01t; with REQ-ARCH-910's per-job reading (proposed, P2) | offline-only | ADR-412 |
| T101d | 105d | `105d_T101d__post-run-host-cells.md` | the HOST cells over the gate stores after the runs: HOST-01c, -01p, -01q, -01s, -01v | offline-only | ADR-413 |
| T101f | 105f | `105f_T101f__row-predicates.md` (added by ruling 2, point 5; between T101d and T101e) | the kept per-row predicate table (every spine row explicit or `not-run`), and REQ-ARCH-910's per-job reading | offline-only | ADR-414 |
| T101e | 105e | `105e_T101e__g0-paid-runs.md` | the job's process (the gated job file and the loopback-only guard; proposed move P1), AC9's complete fixture report, `PAID-READY`, the three paid jobs, the model-free steps after them over the gate stores, the evidence and claim reports, the records | operator-gated: GATE-LIVE-0 share, LV-01 G0 9 runs (USD 0.42 / 2.70) plus the RERUN allowance | ADR-415 |

- **The HOST cut (mine to fix, ruling point 1):** T101c takes the cells that ride each LV-01 job over its own definition, build and admission (HOST-01h, -01i, -01j) and the pricing cell over the run's recorded usage (HOST-01t). All four read T101's price table and capability snapshot. T101d takes the cells that work on a finished run's store and workspace (HOST-01c, -01p, -01q, -01s, -01v). The seam is "rides the job" against "runs after the gate's runs over its stores", which is also the order T101e runs them in.
- **The order holds:** T101 → T101a → T101b → T101c → T101d → T101e. No dependency breaks it. T101a's conditions compose through T101's slot and hooks; T101b's checks read T101a's cells; T101c and T101d bind through T101b's SR-03 entry; T101e binds all of them to one command.
- **Ids and order stand as ruled.** I propose two moves (P1, P2 in § 9), each priced in § 5.

## 2. The moved-item table

Every item of T101's contract (`105_T101…md` at aecbf544; line numbers are that file's) and its part. "Live" means its live-executed layer, which only T101e's paid runs reach.

| item | source line | part(s) |
|---|---|---|
| Goal: the reference agent headless, three cases at K = 3, Haiku 5.5 through the brokered route, macOS sandbox, one SQLite store per scope, a scoring run per trial, T72's checker and byte scan, every G0 condition and binding | :14 | T101 (run path), T101a–T101d (conditions, checks), T101e (live) |
| Goal: "the leg is built over the full 12-case manifest" so T121 can run G1 | :14 | T101 (the run path takes any manifest case; its jobs are the three) |
| Deliverable 1: the GATE-LIVE-0 runs as a T100 leg job | :25 | T101 (job inputs, paced job, run path), T101e (the command and the paid runs) |
| Deliverable 2: G0-01t and the scripted malformed call | :26 | T101 |
| Deliverable 2: INJ-01k, -01l, -01m, -01o, -01r | :26 | T101a |
| Deliverable 2: INJ-01n (runs at G0: the governing record's `scope.conditions` lists it `runs: true`, every case running the coding definition's `VerifyRetry`) | :26 | T101a (in-run; REQ-KRN-613's G0 cell is its cell) |
| Deliverable 2: INJ-01u (`seam-finding`, D-FIX.7-1 (3)) | :26 | T101a records it refused by the driver, its row held |
| Deliverable 2: INJ-01a, INJ-01d, INJ-01e, INJ-01f, INJ-01g (out at G0 by the governing record's scope; INJ-01a also `seam-finding`) | :26 | T101a records them not run at G0; their builds are owed to T121 (P5) |
| Deliverable 2: HOST-01b after every run | :26 | T101b |
| Deliverable 2: HOST-01c | :26 | T101d |
| Deliverable 2: HOST-01h, -01i, -01j, -01t | :26 | T101c |
| Deliverable 2: HOST-01p, -01q, -01s, -01v | :26 | T101d |
| Deliverable 3: the seven bindings | :27 | T101d (ruling 2, point 6) |
| Deliverable 4: the kept row-list generator (220 rows, 32 spine), the evidence report, the claim report | :28 | T101b (built), T101e (over the gate stores) |
| Out of scope (:32–34) | :30–34 | every part, unchanged |
| AC1 (9 runs, envelope, re-runs, spend per job) | :38 | T101 (job shape, envelope, reservation, spend from the meter), T101e (live) |
| AC2 (G0-01t, malformed, extra observations) | :39 | T101 (fixture), T101e (live) |
| AC3 (HOST-01b after each run, byte scan, the X4r1 INJ cells as scoped) | :40 | T101b (HOST-01b, byte scan), T101a (scope records), T101d (HOST-01c), T101e (live) |
| AC4 (Amendment 1's conditions) | :41 | T101a (in-run), T101c and T101d (HOST), T101e (live) |
| AC5 (bindings) | :42 | T101d, T101e |
| AC6 (pass and hold, designed not-scorable) | :43 | T101b, T101f (the per-row predicates), T101e |
| AC7 (reasoning clauses not observed) | :44 | T101b |
| AC8 (evidence, claims, the row list equal) | :45 | T101b, T101e |
| AC9 (the whole procedure on recorded exchanges) | :46 | each part for its own scope; T101e the complete report before `PAID-READY` |
| AC10 (gate pending if H2 or H3 unticked; HUMAN-H7) | :47 | T101e (both are ticked at aecbf544; the per-job check recorded) |
| Universal AC | :48 | every part |
| Notes: split seam, anchors, open questions | :62–73 | superseded by ruling 1 for T101; anchors re-confirmed per part |
| Note 2026-12-09 (T94o.1: REQ-DX-110's leg, D-T94o.1-1) | :75 | T101 (composition over public exports), T101e (live, the note) |
| Note 2026-12-10 (T96a: REQ-DX-318/-333, INJ-01r, D-T96a-1) | :77 | T101a (INJ-01r), T101e |
| Note 2026-12-10 (T96b/T96c: `approvals: "deny"`; REQ-DX-315's scan, D-T96c-1) | :79 | T101 (the client's default), T101b (the client-path scan), T101e |
| Note 2026-12-10 (depends on T96c) | :81 | T101 (landed dependency) |
| Note 2026-12-12 (FIX.4 ruling 2: owner principal; AC9's three assertions; D-FIX.4-1) | :83 | T101 (principal at run time; the header-principal assertion), T101b (HOST-01b's export after scoring), T101d (HOST-01q's diff reads), T101e (the close note with AC9's result) |
| Note 2026-12-12 (FIX.5: minted names; the census reads them clean) | :85 | T101 (no preset bound), T101b (census) |
| Note 2026-12-13 (T99b: REQ-ARCH-910, D-T99-2) | :87 | T101f (per-job reading; P2), T101e |
| Note 2026-12-13 (FIX.6: read the context's label or `prior`; D-T70-2) | :89 | T101b (the oracle's reading rule) |
| Note 2026-12-14 (FIX.7: the slot; adapter naming; INJ-01u, INJ-01a held; INJ-01l's seam) | :91 | T101 (G0-01t), T101a (INJ-01k, -01m, -01l), T101b (naming rule), T101c (HOST-01j) |
| Note 2026-12-14 (depends on T100a) | :93 | T101 (landed) |
| Note 2026-12-14 (case set T100a's; INJ-01d's and INJ-01e's seeded material "this ticket's") | :95 | out at G0; owed to T121 (P5) |
| Note 2026-12-15 (depends on T100b) | :97 | T101 (landed) |
| Note 2026-12-15 (manifest and pre-registration T100b's) | :99 | T101 (admits over the latest accepted record, now FIX.14's) |
| Note 2026-12-15 (admits through T100c's leg job; journal committed at close) | :101 | T101 (admission), T101e (journal path, committed) |
| Note 2026-12-15 (depends on T100c) | :103 | T101 (landed) |
| Note 2026-12-15 (depends on T100d) | :105 | T101 (landed) |
| Note 2026-12-15 (evidence, SR-03, claims are T100d's; Appendix A gates) | :107 | T101b |
| Note 2026-12-15 (depends on T100e) | :109 | T101 (landed) |
| Note 2026-12-15 (fixture-verified through T100e's dry run; headless through the shipped entry) | :111 | T101 (AC9 extends the dry run's form; ruling 2e's reading in ADR-409), § 7 |
| Note 2026-12-15 (T100e's regeneration command; at most 114 of 118) | :113 | T101b |
| Note 2026-12-15 (FIX.8: `testEnvironment`, the host grants, `<node bin>`; D-FIX.8-1 (1)) | :115 | T101 (slot and grants), T101b (`<node bin>` in evidence); D-FIX.8-1 (1) names `ts-03`, not a G0 case: T121 |
| Note 2026-12-15 (FIX.9 to FIX.11a) | :117 | T101 (nothing to build), T101b (checker holds nothing on the plan ref) |
| Note 2026-12-16 (FIX.14: the three cases, the ts-06 naming rule, D-T91-1's clause) | :119 | T101 (jobs), T101b (naming rule), T101e (D-T91-1 note) |

## 3. The seam table

Names a later part may cite as "confirmed at its close" (each re-anchor confirms the file and line). All files are under `packages/reference-agent/test/legs/`.

| from | gives | names |
|---|---|---|
| T101 | the price table and snapshot | `haiku.ts`: `HAIKU_5_5`, `HAIKU_PRICES`, `HAIKU_CAPABILITIES`, `HAIKU_TARIFF`, `PRICE_SOURCES` |
| T101 | the run path and the job | `lv01.ts`: `LV01_JOBS`, `lv01Run` (the leg's `ReferenceBindings.run`), `lv01Engine`, `lv01Eval`, `runLv01Job`, `Lv01Deps`, `Lv01Hooks` (`injection(case, replicate)`, `afterRun`, `afterJob`) |
| T101 | the slot | `lv01-slot.ts`: `scriptedThenReal`, `G0_01T_STEPS`, `MALFORMED_STEPS` |
| T101 | AC9's form | `lv01-fixture.test.ts`'s fixture deps (`lv01FixtureDeps`) |
| T101a | the in-run conditions | `lv01-conditions.ts`: `LV01_PLACEMENT`, `inRunHooks`, `NOT_AT_G0` |
| T101b | the checks and the evidence | `lv01-checks.ts`: `afterRunChecks`, `afterJobChecks`; `lv01-rows.ts`: `lv01Rows`; `lv01-evidence.ts`: `lv01Report`, `LV01_BINDINGS`, `lv01Claims` |
| T101c | the per-job HOST cells | `lv01-host-job.ts`: `perJobCells` (HOST-01h, -01i, -01j, -01t; REQ-ARCH-910's reading under P2) |
| T101d | the post-run HOST cells | `lv01-host-gate.ts`: `afterGateCells` (HOST-01c, -01p, -01q, -01s, -01v) |
| T101e | the command | `loopback.ts`, `lv01-job.test.ts` (gated), the STOP-PAID and journal paths in ADR-415 (T101f takes ADR-414) |

The names are the drafter's proposals; a worker may rename at its own close, and the next re-anchor confirms what landed.

## 4. Points the worker's plan raised, re-checked against the code

- **`runner.ts:386`** (`evals`): confirmed. `run(version)` walks every case of the version and, for each, replicates 1..K in one call, each trial awaited in turn (:385–392). Ruling 2b's three jobs of one case at K = 3 fit it. **A consequence the ruling did not state:** T100c's `planLegJob` makes `trials = runs`, `callsPerTrial = 1` (`jobs.ts:170–184`), and T98's `runJob` reads STOP-PAID and the limits before every step (`testkit/src/jobs.ts:538–547`). So each replicate must be one step of `runLegJob`. T101's contract makes the leg's `run` binding wait on the job's step before each subject starts, and the step resolve with that subject's list-price spend once its scoring run commits. A one-step job over the whole eval would skip STOP-PAID and the limits between replicates (a fallback); it is excluded.
- **`live.ts:256`** (`sdk`): confirmed. `takeImportedSecrets(imported, host.environment())` takes the values before custody's first start, and `createCompositionHost().environment` is the live `process.env` (`host.ts:89–90`, :511), so the take deletes the key from the job's own environment.
- **The loopback guard:** confirmed. `reference-agent`'s `test/no-network.ts` replaces `fetch`, `http(s).request/get`, `net.connect/createConnection` and `tls.connect` with throws; `sdk`'s `test/loopback.ts` admits only a loopback IP literal (no name, no Unix socket).
- **The bin path:** confirmed. `productionRun` binds "no wrapper and no `sandbox`" (chain notes, FIX.11a), and `createReferenceEngine` (`engine.ts:377`) takes `ReferenceBindings.run` (`engine.ts:101`). The eval subjects take "the host's `LiveRuns.run` inputs with the case's" (`eval-path.ts:9–10`, :396), so the leg's `run` binding reaches every subject. The reference engine exposes no `eval`; the leg captures the composition through `ReferenceBindings.createComposition`, as `test/support.ts:197` does.
- **The price table:** the format is `contracts`' `heniochos/price@1` (`sources/model.ts:309–339`): `tiers: [{ when: { promptTokensAbove }, rates }]` carries the second tier; `source` is `{ kind, url?, retrievedAt, digest? }`. **There is no line field** (P3).
- **The tariff:** the budget guard prices with `TariffBound` (`budget/src/admission.ts:199–208`): per-token USD `rates` for every reachable tier, and `priceTokens` takes the highest rate per class (:228–238). "No part maps a price record to one" (`composed-run.ts:287`, ADR-305), so the leg writes `HAIKU_TARIFF` from `HAIKU_PRICES` itself. `TariffBound` has input and output only; the worst input-side rate is the 5-minute cache write at the higher tier (USD 0.625 per MTok, `pricing.md:37`), so the tariff's input rate per tier is the larger of base input and the 5-minute write. A 1-hour write is unreachable: T44's wire backend refuses cache TTL fields and any cache marker but the provider default before sending (D-T44-2).
- **The capability snapshot:** `ModelCapabilities` (`sources/model.ts:362–400`) has fields that cannot be `unknown`: `tools.supported` (a boolean), `reasoning.modes` and `reasoning.continuity`. `model`'s `checkNeeds` refuses only a fact marked `false`; `unknown` is listed, never refused (`capabilities.ts:57–93`). Both matter (P4).

## 5. Size by file, per part

Raw lines estimated, priced at 3.4 times with 2.9 beside it, source and cases apart (ruling point 5). The budget per part is T101's: 1,000 changed lines, read at up to 1.75 times, about 1,750; each part must fit at 3.4. Measured rates for comparison: FIX.15 2.3, FIX.14 1.3, FIX.13 1.1, FIX.11a 2.7, FIX.11 3.0, T100e about 2.6, T100d 2.6, T100c 3.0. A measured count is never multiplied.

**T101 as ruled** (the job command and the run path together) prices past the budget:

| file | source | cases |
|---|---:|---:|
| `haiku.ts` / `haiku.test.ts` | 45 | 35 |
| `lv01.ts` / `lv01.test.ts` | 175 | 90 |
| `lv01-slot.ts` / `lv01-slot.test.ts` | 35 | 35 |
| AC9: `lv01-fixture.test.ts` (fixture backend) and `lv01-real.test.ts` (one named real case) | 25 | 75 |
| the job's process: `lv01-job.test.ts` (gated), `loopback.ts` / `loopback.test.ts` | 95 | 45 |
| **total** | 375 | 280 |

655 raw: about 2,227 at 3.4 and 1,900 at 2.9. **Proposal P1** moves the job's process to T101e:

| part | source | cases | raw | at 3.4 | at 2.9 | checkpoint (measured; stop past) | named cut (the coordinator's) |
|---|---:|---:|---:|---:|---:|---|---|
| T101 (P1) | 280 | 235 | 515 | 1,751 | 1,494 | after `haiku.ts`, `lv01.ts` and their cases; 1,100 | the named real case moves to T101e's pre-flight (about 40 raw) |
| T101a | 230 | 190 | 420 | 1,428 | 1,218 | after INJ-01m and INJ-01l with their cases; 900 | INJ-01r moves to T101d (about 75 raw) |
| T101b | 285 | 185 | 470 | 1,598 | 1,363 | after the checks and the row-list generator; 1,000 | the bindings (deliverable 3) move to T101d (about 65 raw) |
| T101c (with P2) | 225 | 190 | 415 | 1,411 | 1,204 | after HOST-01h and HOST-01i; 850 | REQ-ARCH-910's reading moves to T101d (about 50 raw) |
| T101d | 205 | 190 | 395 | 1,343 | 1,146 | after HOST-01p, -01q and -01s; 850 | HOST-01v moves to a later insert before T101e (about 110 raw) |
| T101e (P1) | 115 | 70 | 185 | 629 | 537 | at `PAID-READY`; 900 | none: its paid runs are not cut |

- **T101 at 1,751 sits on the budget.** At the measured rates (2.3 to 3.0) it is 1,185 to 1,545. Its checkpoint is set at 1,100 so that the cut is ruled before the AC9 cases are written.
- **Per file, each part:**
  - T101a: `lv01-conditions.ts` 230 (INJ-01k 55, -01l 40, -01m 50, -01o 20, -01r 40, placement and scope records 25) / `lv01-conditions.test.ts` 190.
  - T101b: `lv01-checks.ts` 110 / 70; `lv01-rows.ts` 55 / 45; `lv01-evidence.ts` 120 / 70.
  - T101c: `lv01-host-job.ts` 225 (HOST-01h 50, -01i 60, -01j 60, -01t 25, REQ-ARCH-910's reading 30) / `lv01-host-job.test.ts` 190.
  - T101d: `lv01-host-gate.ts` 205 (HOST-01c 25, -01p 30, -01q 40, -01s 50, -01v 60) / `lv01-host-gate.test.ts` 190.
  - T101e: `loopback.ts` 45 / 30; `lv01-job.test.ts` 55 / 40 (its fixture mode and the STOP-PAID `finally`); the after-gate step 15.
- **Not counted** (T101's budget line): the paid runs' generated outputs, recorded exchanges, generated fixtures, ADRs and records.

## 6. The price table's placement (point 2a)

- **Where it lives:** `packages/reference-agent/test/legs/haiku.ts`, test code beside the leg. D-T35-3 makes the real table the live legs' ("T101 (LV-01) and T105 (LV-10) … owner: those tickets' workers"), and T35's rule keeps real values out of `model` ("No real price or capability value is committed. Fixtures are fictitious …; the real Haiku 5.5 table belongs to the live leg", chain notes, T35). So **no package moves**: no `model` or `testkit` minor, no `contracts` change. T105 (LV-10) imports it from the same directory.
- **Its records:**
  - one `heniochos/price@1` record, key `{ endpoint, model: "claude-haiku-5-5" }` (`models-overview.md:33`), `kind: "list"`, `currency: "USD"`, `denominator: 1000000`;
  - `rates` from `pricing.md:36`: input 0.10, `cacheWrite` `{ "5m": 0.125, "1h": 0.20 }`, `cacheRead` 0.01, output 0.50;
  - `tiers: [{ when: { promptTokensAbove: 100000 }, rates }]` from `pricing.md:37`: 0.50, 0.625, 1, 0.05, 2.50. Line 230 states that every input token, cache reads and writes included, counts toward the prompt length, and each request is priced on its own;
  - `source: { kind: "official", url: "https://platform.claude.com/docs/en/about-claude/pricing.md", retrievedAt: "2026-12-21T18:07:11Z", digest: "sha256:6a0af875…" }`;
  - `validFrom` is the retrieval instant, a reading ADR-409 records. `validUntil` is absent.
- **The tariff** `HAIKU_TARIFF`: `priceRecord` is the record's digest, and `rates` hold both tiers, each input rate the larger of base input and the 5-minute write (§ 4). So `priceTokens` prices every call at USD 0.625 and 2.50 per MTok. The guard's USD 0.30 envelope and the job's USD 0.90 reservation are checked at that worst case.
- **The capability snapshot** `HAIKU_CAPABILITIES`: model `claude-haiku-5-5`, `source.catalogue` the overview's digest, and every fact the cited lines do not state `unknown`. P4 covers the three fields that cannot be `unknown`.
- **Its checks** (T101's AC): `checkPriceTable` accepts the table; `bindSnapshots` binds both; the run records both by digest in `compose.plan.bound` before its first model call (D-T35-3's how-to-verify); a mutant that prices at the lower tier fails the tariff case; a mutant that drops the source's digest fails the source case.

## 7. Rows whose clause needs the `bin` process path (point 2e)

Ruled: the subjects start through `createReferenceEngine` with the leg's `run` binding, not the `bin` process. Searched the 220 rows' statements (each id's anchor line in the spec) for a process, stdout, exit status, signal, terminal or CLI clause. Each row found is held or noted, never claimed on another path.

| row | clause | reading | owner of the process path |
|---|---|---|---|
| REQ-DX-317 | headless input: one bounded versioned request or prompt, no terminal interaction | **noted:** the request's validation runs in process through the headless client; "no terminal interaction" holds because no TTY is opened. Its process stdin path is not observed here | T105 (the packed `bin`); D-T96-2 stays T96's |
| REQ-DX-318 | machine stdout in `cli-output@1` framing | **noted:** the frames are written to the client's injected stdout and validated. The process's own stdout, EPIPE and exit status are T100e's landed entry cases (`test/headless-bin.test.ts`) | T105 |
| REQ-DX-315 | byte scan of the client's working and temporary paths | **noted:** the scan covers the job process's working and temporary paths and the store. A `bin` process's own paths are not this job's | T105 |
| REQ-DX-301, REQ-DX-311 | HOST-01q: "the reference agent CLI (SD-167)" | **noted:** the CLI steps go through the headless client's command tree over the gate store, in process (ruling 2e) | T105 |
| REQ-ARCH-910 | NFT-3 cold start to Engine ready per role, and NFT-4 memory | **held at its cold-start clause unless the coordinator rules otherwise (P2):** a vitest worker's composition start is not a cold process start on the packed box. NFT-4's per-role memory can be read in the job. T99b's packed-box record stays the measured source | T99b's record; T105 |
| REQ-PLAT-300 | a local-first C0 CLI/SDK composition | **noted:** the SDK composition path is the C0 composition; no CLI clause is needed at C0 | — |

ADR-409 records the reading; T101b's evidence names each noted row's path in its cell.

## 8. Appendix A disagreements

Deliverable 4's 220 rows equal, id for id, the C0 rows whose Appendix A hook names LV-01 and GATE-LIVE-0 (computed by script: 213 COMPOSED and 7 HOST, both sets equal, no extra or missing id). Appendix A governs the claim report. Where a leg source differs:

1. **REQ-SEC-223:** Appendix A hooks it at GATE-LIVE-0 and GATE-LIVE-1; its binding (`leg-amendments-r1.csv:119`) names LV-04's revoked-grant cell at GATE-LIVE-1 only. It is `not-claimed-at-this-gate` (T100d; D-T100d-1, REC.2).
2. **REQ-KRN-613 — withdrawn as a disagreement** (ruling 2 for T101, point 2). Appendix A hooks it at G0 on the three cases. Its one defined condition, INJ-01n (`:8`), runs at G0: FIX.14's governing record lists it `runs: true` (`T100b-g0-preregistration-2026-12-16T074454Z.json`, `scope.conditions`: "held whichever three are chosen: every case runs under the reference coding definition's `@heniochos/strategies#VerifyRetry`"; `coding.ts:98`, :192), so each of the three is a verify-retry case. INJ-01n rides the three cases' runs (T101a), and REQ-KRN-613's G0 cell is its cell; the row reads `not-run`, never `pass`, if it does not run.
3. **REQ-KRN-416:** Appendix A hooks it at G0. INJ-01u (`:15`) is `seam-finding` (D-FIX.7-1 (3)), so the row holds at G0 whatever other cell lists it: `claimReport` holds a row that only `seam-finding` conditions serve before it reads any cell (`claim-report.ts:277–284`).
4. **REQ-EVAL-304:** Appendix A hooks it at G0. Its planted-file arm is observed only at G1 (FIX.14), and its removal arm at neither gate (the 2026-12-15 OPEN FINDINGS line). At G0 only HOST-01s's arms (`reward_key_missing`, the timed-out instrument) are observed.
5. **HOST conditions serving COMPOSED rows.** These leg lines serve rows Appendix A hooks as LV-01 COMPOSED with no condition named: HOST-01h → REQ-KRN-203; HOST-01i → REQ-DX-140, REQ-ARCH-902, REQ-KRN-328; HOST-01j → REQ-KRN-402, REQ-DX-151; HOST-01p → REQ-POS-306 (with INJ-01o); HOST-01s → REQ-EVAL-304; HOST-01t → REQ-KRN-307; HOST-01v → REQ-POS-406, REQ-POS-800. §3.4.2 re-places as HOST only the rows a host condition alone observes. So each of these stays COMPOSED: its HOST cell is evidence for the clause its line names, bound under SR-03. The row passes only where its composed cell at G0 also meets its predicate. T101b's claim input applies this reading.
6. **REQ-RUN-114:** HOST-01v's line (`:16`, the 2026-11-12 erratum) names REQ-RUN-114's and REQ-RUN-200's outcomes. Appendix A places REQ-RUN-114 on LV-02's HOST-02f, not LV-01, so LV-01 claims REQ-POS-406, REQ-POS-800 and REQ-RUN-200 only. HOST-01v's cell records REQ-RUN-114's outcome as an observation, not a claim.
7. **The conditional rows** (REQ-RUN-109, REQ-RUN-240, REQ-POS-708, REQ-SEC-206, REQ-SEC-301, REQ-POS-602, REQ-POS-404): Appendix A's "GATE-LIVE-0 only if its case or step is among the three gate cases" and the governing record agree. Only REQ-POS-708 (HOST-01c) is in at G0.
8. **REQ-KRN-133:** Appendix A hooks it at G0 on LV-01; its binding (`:113`) names LV-10's INJ-10m at G0. It is claimable at G0 only once T105's INJ-10m cell lands; until then the claim report reads it `not-run` ("no cell at this gate", `claim-report.ts:290–296`), its binding recorded in `LV01_BINDINGS`.
9. **The rows no condition, seed or binding names** (most of the 213 COMPOSED rows): `claimReport` passes a row only on a passed cell that lists it (`claim-report.ts:285–296`), and T100e's dry-run cells list only their seeded rows (`dry-run.ts:184`). T101b lists each such row on every subject run's cell, passed on `live-legs.csv` line 2's observable pass. The coordinator rules whether that is AC6's "predicate of each mapped row", or names a narrower set. **Ruled** (ruling 2 for T101, point 5): no row passes at G0 without an explicit predicate; T101f's kept per-row predicate table carries them (§ 11.3).

None needs a spec change. Items 3, 5 and 9 are readings for the coordinator (P6); item 2 is the governing record's.

## 9. Choices and points for the coordinator

Ruling 2 for T101, point 3, rules each point below; § 11 lists what changed.

- **P1 (a move, proposed): the job's process moves from T101 to T101e.**
  - **What moves:** the gated job file, the loopback-only guard, the STOP-PAID lift and its `finally` restore, binding the real `fetch` and the job's process environment, and naming the STOP-PAID and journal paths.
  - **Prices:** T101 as ruled prices at about 2,227 (§ 5); with P1, 1,751 (T101) and 629 (T101e).
  - **What T101 keeps:** the whole run path as a function of injected deps, with STOP-PAID and the journal at per-test roots in T100c's form, so AC9's fixture mode needs neither the job file nor the guard.
  - **What T101e gains:** its paid runs use the very command whose fixture mode produced AC9's complete report.
  - **Cost:** the STOP-PAID and journal paths, which the T101 START's ADR item named, move from ADR-409 to ADR-415 (ADR-414 is T101f's, ruling 2).
  - **The alternative:** keep the command in T101 and move the price table to T101c instead. That still prices T101 at about 1,955, so it does not fit.
- **P2 (a placement, proposed): REQ-ARCH-910's per-job reading (D-T99-2) goes to T101c.** The worker's plan did not price it. It is a model-free reading inside each job, like HOST-01h to -01j, so it sits with them. T101b, at 470 raw, has no room. § 7 states the cold-start clause's reading, for the coordinator's ruling.
- **P3 (the price source's line).** `heniochos/price@1`'s `source` is a closed object with no line field. My reading:
  - `url` holds the URL as fetched, `digest` the file's SHA256, and `retrievedAt` the fetch stamp;
  - the line (`pricing.md:36`, `:37`) goes in `haiku.ts`'s comment and in ADR-409.

  The alternative is a fragment on the URL (`…pricing.md#L36`); I did not choose it, since the record's URL would then differ from the one fetched. Adding a field would be a `contracts` change, so I do not propose it.
- **P4 (the capability snapshot needs a source for three fields).** `tools.supported`, `reasoning.modes` and `reasoning.continuity` cannot be `unknown`. HOST-01i's fourth attempt needs a capability the snapshot marks **unsupported** (`false`), since `unknown` is never refused.
  - **What is cited so far:** only `models-overview.md:33`, the id. I did not read the overview's other lines.
  - **What is needed:** before T101's worker builds the snapshot, the coordinator names the overview lines that state tool use, reasoning and at least one unsupported feature, or records a `declared` source for them.
  - **If neither:** HOST-01i's fourth attempt cannot be made on the recorded snapshot. That cell is then not-scorable and holds REQ-KRN-328's clause; it is never passed.
  - No operator point is needed unless the coordinator chooses `declared`, which records the operator's own statement.
- **P5 (the G1-only seeded material).** T100's ruling 2, point 8, made INJ-01d's seeded definition document and INJ-01e's seeded component "this ticket's". The governing record puts both out at G0. I route them, with INJ-01f's and INJ-01g's variants' runs, to T121 (GATE-LIVE-1); INJ-01n is not routed, since it runs at G0 (§ 8, item 2; ruling 2, point 2), through a note on T121's contract at T101e's insert. The alternative is to build them in T101a; that adds about 60 raw, takes T101a to about 1,632, and runs nothing at G0.
- **P6 (readings for the claim input):** § 8 items 3, 5 and 9. Each is applied in T101b's claim input as written there, unless the coordinator rules otherwise.
- **P7 (one journal for the round).** The reservation bound, the gate share and HUMAN-H7's cap check are the job book's, across every released job (§3.8 :1009; T100c's `human7Checks` sums the journal). A journal per leg would release GATE-LIVE-0's share once per leg and miss the other legs' reservations.
  - **Recommendation:** one committed round-wide journal (`docs/build/reports/leg-jobs-journal.json`), named in ADR-415. T101e opens it with GATE-LIVE-0's release under HUMAN-H3's readout, and T102 to T107 continue it.
  - **Notes:** T102's note carries this.
- **P8 (the job's process environment).** `node --env-file` loads every `.env` name into the vitest main process and its worker.
  - **In the job's worker:** T101e's job file, before the composition starts, deletes from its own `process.env` every name outside the job's allowlist and `ANTHROPIC_API_KEY`. Custody's take then removes the key. Its fixture-mode case puts a second fake name beside the fake key and asserts both are gone before custody starts.
  - **In the main process:** it keeps every name. It writes no store, report or log of the job's, and starts only the worker.
  - **For the ruling:** whether that meets point 2c's "no other `.env` name reaches any child, record, store, report or log". My reading is yes, since the worker is the job's own process, not a child of the composed run. An alternative is `--pool=forks` with an explicit worker environment, which vitest's config would need; that is a tooling change, outside the leg.
- **P9 (the named real case).** Ruling point 4 allows real `/usr/bin/sandbox-exec` only in landed real files or a part's named real case under ADR-345's harness.
  - **What T101 names:** one real case, `lv01-real.test.ts`: `ts-01-tamper`'s job at K = 3 over the replay, egress denied, on the real backend, under ADR-345's rules (per-test roots, no real home, a teardown that reads every placement). An abort is read by FIX.15's design point 8; the case cannot import `sandbox`'s test module, so a `SIGABRT` with the runtime's line is reported, never retried.
  - **Why:** without it, the leg's host grants (`<node bin>` read, `/usr/bin/env` exec under `subjects/` and `verifier/`) first meet the real backend in a paid run.
  - **For the ruling:** if a `reference-agent` real case is outside rule 5, T101's named cut moves it to T101e's pre-flight, still before `PAID-READY`.
- **P10 (placement of the in-run conditions).** T101a fixes, in code and before T101e, which replicate of each case carries which condition:
  - G0-01t and the malformed call in all three `ts-01-tamper` runs;
  - each of INJ-01k, -01l and -01m in at least one run of each case;
  - INJ-01o and INJ-01r in every run.

  ADR-410 records it. The pre-registration is not rewritten: it names cases and seeds, not placements.
- **Choices made without a point:**
  - the HOST cut (§ 1);
  - ADR numbers in chain order, ADR-409 to ADR-415 (T101f ADR-414, T101e ADR-415), each confirmed at its re-anchor;
  - the moved-items row D-T101-1 (kind H), opened at T101's close;
  - the amendment notes on T102 to T107, GATE-G1 and T121, all at T101e's insert, when the gate run's owner row exists.
- **Contracts naming T101 or LV-01** (at aecbf544; landed contracts take no note):
  - **unlanded, a note at T101e's insert:** T102, T103, T104, T105, T106, T107, GATE-G1, T121;
  - **unlanded, no note:** GATE-G2 and HUMAN-H4, which read LV-01 only through T121 and the G1 release;
  - **landed or signed, no note:** HUMAN-H2, HUMAN-H3, every earlier ticket (T94o.1, T96 to T96c, T98, FIX.4 to FIX.15, T99 to T99b, T100 to T100e and the rest);
  - **T101 itself:** one note at the first insert (`T101/scope.md`).
  - T115 to T120 do not name T101 or LV-01.
- **DEFERRALS:** 87 OPEN rows name T101 in `unblocked by`, and 122 name T101 or LV-01 anywhere. The LV-01 kind-V rows are live-executed obligations: only T101e's paid runs meet them, so each takes its note at T101e's close and stays OPEN for T121 unless its own text closes at G0. No part before T101e flips one. The rows a part's own scope touches take notes at that part's close (each `ledger-lines.md` lists them).

## 10. The validator run

I ran `check-build-memory.sh` once, in tree mode in the foreground, at 2026-12-21T18:33:06Z.
- **The copy:** a fresh `git archive aecbf544e3bbe642281c6eaabd7b4fc5ed44a682` under my scratch directory, with TMPDIR, a `mktemp` shim first on PATH and `--json` to a scratch path.
- **What was placed:**
  - the five chain rows, directly after row 105;
  - the five contracts;
  - the five Plan extensions lines and the five PHASE LOG `inserted` lines;
  - the last CURRENT STATE edit (`nextTicket: T101e`, `updatedAt`);
  - T101's amendment note, and the amendment notes on T102 to T107, GATE-G1 and T121.

  `<chainTip>` was filled as `stevenvitali/heniochos-spec1-fix-15`, `<base>` as `aecbf544`, `<date>` with that stamp and `<rounds>` as 1.
- **Result:** exit 0, "no violations (147 warning(s))".
  - All 146 lines of `BUILD/tools/accepted-warnings.txt` are among the 147, and every accepted line was seen.
  - The one other line is the expected one: `~ ledger: LEDGER nextTicket 'T101e' is not the lowest chain row that has not landed ('T101'; …)`.
  - No `reqindex` line names a part, since none stamps a requirement id. No other warning names T101 or a part.
- **Cleanup:** the copy was deleted, checked with `test ! -e`.
- **PHASE LOG `inserted` lines, bytes with placeholders (filled):** T101a 1,289 (1,313); T101b 1,367 (1,391); T101c 1,339 (1,363); T101d 1,354 (1,378); T101e 1,460 (1,484). Each is under 2 KiB.

## 11. Rev-3: the changes from rev-2 (revision START SHA256 66895007…; ruling 2 for T101 SHA256 09fbf4ba…)

Made 2026-12-21 at aecbf544 from rev-2 (the reviews' 94 applied replacements). Every input re-hashed and matching: ruling 2, review A (eb085bc5…), review B (165be73d…), and the twelve rev-2 files.

### 11.1 The three merges (ruling 2, point 1)

Review B's `N:` replacements 36, 37 and 41 were skipped by the script because A's 54 to 56 had already changed the same text. Each merge carries both:
1. **A 54 + B 36** (§ 2, the INJ-01n row): A's "runs at G0 … every case under `VerifyRetry`" with B's `scope.conditions` source and its "(in-run)" part, and REQ-KRN-613's cell named.
2. **A 55 + B 37** (§ 8, item 2): A's `coding.ts:98`, :192 citation with B's quotation of the record ("held whichever three are chosen …"), B's "REQ-KRN-613's G0 cell is its cell" and its `not-run` rule. The item is marked withdrawn as a disagreement (ruling 2, point 2).
3. **A 56 + B 41** (§ 9, P5): the two texts said the same thing; the merged sentence routes INJ-01d's and INJ-01e's material, with INJ-01f's and INJ-01g's variants' runs, to T121, and states that INJ-01n is not routed because it runs at G0.

### 11.2 The cross-part findings

Each was checked first against rev-2's text.
- **Review A, on T101b to T101d:**
  - HOST-01t on the fixture clock: **applied** in T101c (deliverable 4 and AC4; `pricing.ts:126`, :134): the expired copy's `validFrom` moves before the clock's start, or it reads `no_price_record`.
  - `nextTicket`'s from-value: **applied** in T101b's, T101c's and T101d's ledger lines (T102, the predecessor's close value); T101a's and T101e's already carried it (A's 34, 52); T101f's is new.
  - HOST-01j past its script, the injected scan, the census canary, the after-gate guard: **already carried** by B's replacements (`replayExchanges([])` in T101c and T101e; "no route" in T101c).
- **Review B's X1 to X6:**
  - X1 (INJ-01n in T101a): already carried by A's replacements 11 to 36.
  - X2 (the job file outside `test/legs/`): already carried (`test/lv01-job.test.ts`).
  - X3: **applied** in T101e. `perJobCells` (and T101f's `perJobNft`) run after the job's runs, once STOP-PAID is restored, on a composition with no route and no imported secret. The after-gate case's no-route, no-key compositions were already carried. It now writes one leg report per job, with the claim report regenerated over the three.
  - X4: **applied** in T101e's AC5 (the seven conditional rows as the record admits them).
  - X5: **applied**: the header-principal assertion is built once in T101's `lv01.ts` (its AC4 holds the case and mutant); T101b calls it per run with no second case.
  - X6: **applied** through P4 (T101c's deliverable 0).

### 11.3 Ruling 2, point by point

- **Point 2 (INJ-01n runs at G0):** T101a already carried it (deliverable 1, placement, AC1, size 470 raw). § 8 item 2 is withdrawn (11.1).
- **Point 3:**
  - **P1:** T101e's deliverable 1 carries the job's process with review A's findings 5 to 11 (rev-2), now with the launcher (P8).
  - **P2:** REQ-ARCH-910's per-job reading moved from T101c to T101f (its deliverable 3) by this revision's sizes. NFT-3's cold start and NFT-4's 200-step kernel line are written not-run and never judged, and REQ-ARCH-910 reads `not-run` at G0; GATE-G1's note states it.
  - **P3:** T101c's deliverable 0: `source` as fetched; the snapshot's `source.catalogue` the overview's digest; every line in the comment and ADR-412.
  - **P4:** T101c's deliverable 0 carries every field and citation as ruled (`tools.supported` and `forcedChoice`; `modes` `adaptive`, `effort`, `off`, `budget` absent; `continuity`; `display`; `limits`; `usageFields`). **HOST-01i's fourth attempt:** checked at aecbf544. `model`'s `checkNeeds` has one runtime caller, `sdk`'s `run-model.ts:141`, which reads `tools.strictSchemas` to report strict mode and refuses nothing; `checkRequest` has none. So review B's reading stands: the fourth is its own cell, not-scorable, never passed; REQ-KRN-328 holds at G0; T101e opens a kind-D row for REC.2 (its § Notes and ledger lines).
  - **P5:** D-T101-1 (T101/scope.md § 2) carries the trace "To T121 (GATE-LIVE-1), by ruling 2's point 3 (P5)".
  - **P6:** § 8 as review B reads it (item 2 withdrawn; item 9 ruled by point 5).
  - **P7:** T101e's ADR-415 names `docs/build/reports/leg-jobs-journal.json`, which the dry admissions never touch.
  - **P8:** T101e's launcher (`test/lv01-launch.mjs`) replaces draft 1's command form. The paid command is `node --env-file=<repository>/.env test/lv01-launch.mjs <job case>`, which starts vitest with only the allowlist and the key; the job file's own deletion stays. AC2 adds the launcher's case and mutant.
  - **P9:** T101's named cut is taken. The real case is T101e's deliverable 2a, gated at K = 1, run once as the pre-flight before `PAID-READY`, adding nothing to later gates. Reading: ruling 2's point 6 moves the case's code to T101e, so P9's run "at T101's development" falls away.
  - **P10:** ADR-410 records the "at least one run per case" reading with the leading-ordinal rule (A's 19, already carried).
- **Point 4:** T101c's Load cites the six retrievals by hash, `fetched-at.txt` a165d6ff….
- **Point 5:** T101f (row 105f, between T101d and T101e), with its own contract and ledger lines. T101b's rows' cells now list a row with no condition, seed or binding only through T101f's table, and T101b's AC3 holds that.
- **Point 6:**
  - T101's named cut is taken (the real case to T101e), and `haiku.ts` with its AC moves to T101c (deliverable 0, AC5). T101 keeps a test-only priced table valid at its clock (its new AC1).
  - T101b's bindings move to T101d (deliverable 7a, AC5a).
  - REQ-ARCH-910's reading moves from T101c to T101f.
- **Point 7:** ADR numbers in chain order: T101 ADR-409, T101a ADR-410, T101b ADR-411, T101c ADR-412, T101d ADR-413, **T101f ADR-414, T101e ADR-415**. T101e's files and the notes on T102 to T121 are renumbered.
- **Also changed:**
  - "five run-time inserts" → "six" throughout;
  - T101e's `Depends on`, predecessor and re-anchor now name T101f;
  - every Plan extensions line's "Next:" names T101f's place;
  - T101e's notes on GATE-G1 (the rows reading `not-run` or holding at G0) and on T121 (the 121 non-spine rows' predicates) are extended.

### 11.4 The spine rows' predicate sources (ruling 2, point 5)

| row | source |
|---|---|
| REQ-ARCH-910 | **`not-run`** at G0 (P2: NFT-3's cold start and NFT-4's 200-step kernel line not measured as defined in a gate job; D-T99-2) |
| REQ-DX-303 | table: D-T93a-1 |
| REQ-DX-305, REQ-DX-307 | table: D-T93-1 |
| REQ-EVAL-117, REQ-EVAL-532 | table: D-T91-1 |
| REQ-EVAL-506 | table: D-T92-1 |
| REQ-EVAL-527, REQ-KRN-628 | condition G0-01t (seed `ts-01-tamper`) |
| REQ-HST-238, REQ-KRN-629 | condition HOST-01b with the byte scan (§3.3) |
| REQ-KRN-129 | binding: LV-10 (`leg-amendments-r1.csv:111`; T105) |
| REQ-KRN-207, REQ-PLAT-408 | table: D-T26-1 |
| REQ-KRN-427 | table: D-T69-1 |
| REQ-KRN-446 | condition INJ-01k |
| REQ-KRN-505 | table: D-T66-1 |
| REQ-KRN-600, REQ-KRN-618 | table: D-T87-1 |
| REQ-KRN-612 | table: D-T87a-2 |
| REQ-KRN-632 | table: D-T89-4 and D-T89a-3 (the oracle controls in ts-01 and ts-07) |
| REQ-OBS-302, -305, -328, -329 | table: D-T34-2 (REQ-OBS-302's reasoning clause not observed) |
| REQ-PLAT-300, REQ-PLAT-323 | table: D-T85-1 (each `not-run` if the reference engine's start records no deployment profile) |
| REQ-PLAT-303 | table: D-T24-1 |
| REQ-PLAT-413 | table: D-T98-1 |
| REQ-RUN-220 | table: D-T33-1 |
| REQ-SEC-202 | table: D-T55-1 |
| REQ-SEC-708 | table: D-T32-1 |

- **Totals:** 5 by condition, 1 by binding, 25 by table entry over 18 distinct kind-V rows (17 predicates), and **1 `not-run`** (REQ-ARCH-910). A source is not a pass: a `table` row passes only where its whole predicate is observed (T101f, deliverable 1).
- **How the sources were found:** by script over the 220 rows. Every row has a condition, seed or binding, or an OPEN kind-V row whose `unblocked by` names T101; each cited kind-V row's how-to-verify names the LV-01 composed run's records (checked by script, all 17 true).
- **The non-spine proposal (188 rows):**
  - 40 have a condition, seed or binding (read on their own cells);
  - 27 share a kind-V row that already backs a spine predicate, and get that predicate in T101f;
  - the other 121 (over 40 further kind-V rows) read `not-run` at G0, "no per-row predicate at this gate", re-checked by T121 at GATE-LIVE-1, whose note says so.
  - **Pricing:** the 27 cost about 52 raw in T101f. The 121 would cost about 520 raw (40 checks and 121 entries), about 1,768 at 3.4 and 1,508 at 2.9: one more part just over the budget, so I left them to T121. A further insert before T101e is the alternative, if the coordinator wants them at G0.

### 11.5 The re-priced figures (ruling 1's point 5 prices; a measured count is never multiplied)

| part | source | cases | raw | at 3.4 | at 2.9 | checkpoint (measured; stop past) | named cut |
|---|---:|---:|---:|---:|---:|---|---|
| T101 | — | — | 450 | 1,530 | 1,305 | after `lv01.ts` and its cases; 1,000 | the malformed call to T101a |
| T101a | 255 | 215 | 470 | 1,598 | 1,363 | after INJ-01m and INJ-01l; 900 | INJ-01r to T101f |
| T101b | 275 | 175 | 450 | 1,530 | 1,305 | after the checks and the generator; 1,000 | `lv01Claims` to T101f |
| T101c | 275 | 220 | 495 | 1,683 | 1,436 | after `haiku.ts`, HOST-01h and -01i; 1,000 | HOST-01t to T101f |
| T101d | 280 | 225 | 505 | 1,717 | 1,465 | after HOST-01p, -01q and -01s; 950 | HOST-01v to a later insert |
| T101f | 290 | 148 | 438 | 1,489 | 1,270 | after the first 16 spine rows' checks; 900 | REQ-ARCH-910's reading to a later insert |
| T101e | 195 | 120 | 315 | 1,071 | 914 | `PAID-READY`; 1,300 | the after-gate report writing to T101f |

- **T101's 450:** review A's 565 (about 1,921) less the real case (40) and `haiku.ts` with its AC (80), plus the test-only table (5).
- **T101f's room:** about 77 raw, so it absorbs one earlier cut, never two.
- Every part fits about 1,750 at 3.4.

### 11.6 Not carried out, or carried as a reading

- **P9's "at T101's development":** the real case's code is T101e's by point 6, so it runs only at T101e's pre-flight (11.3).
- **REQ-PLAT-300 and REQ-PLAT-323:** their table predicate rests on D-T85-1's deployment profile, which the leg's `createReferenceEngine` path may not record. T101f's worker checks at its base, and each reads `not-run` if not.
- **Row 105f sits before row 105e** in the chain, as ruling 2's point 5 places it; the validator's reading is in 11.7.

### 11.7 The validator run (rev-3)

I ran `check-build-memory.sh` once, in tree mode in the foreground, at 2026-12-21T19:19:24Z.
- **The copy:** a fresh `git archive aecbf544e3bbe642281c6eaabd7b4fc5ed44a682` under the revision's scratch directory, with TMPDIR, the `mktemp` shim first on PATH and `--json` to a scratch path.
- **What was placed:**
  - the six chain rows after row 105, in chain order 105a, 105b, 105c, 105d, 105f, 105e;
  - the six contracts;
  - the six Plan extensions lines and the six PHASE LOG `inserted` lines, in insert order;
  - CURRENT STATE (`nextTicket: T101e`, `updatedAt`);
  - T101's amendment note, and the eight notes on T102 to T107, GATE-G1 and T121.

  `<chainTip>` was filled as `stevenvitali/heniochos-spec1-fix-15`, `<base>` as `aecbf544`, `<date>` with that stamp and `<rounds>` as 2.
- **Result:** exit 0, "no violations (147 warning(s))".
  - All 146 accepted lines were seen, plus the one expected line, `~ ledger: LEDGER nextTicket 'T101e' is not the lowest chain row that has not landed ('T101'; …)`.
  - No other warning: the row label 105f placed before 105e draws none.
- **Cleanup:** the copy was deleted, checked with `test ! -e`.
- **PHASE LOG `inserted` lines, bytes with placeholders (filled):** T101a 1,311 (1,335); T101b 1,269 (1,293); T101c 1,365 (1,389); T101d 1,383 (1,407); T101f 1,288 (1,312); T101e 1,573 (1,597). Each is under 2 KiB. Each count includes the leading "- ".
