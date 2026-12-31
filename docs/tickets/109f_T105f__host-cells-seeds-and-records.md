# T105f — LV-10's HOST cells, admission seeds, INJ-10e and the scope records

- **Sequence:** 109f of 148 (the sixth of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T105e, with the tickets that landed what it builds on: T105 to T105e (LV-10's jobs to its packed `bin`, ADR-453 to ADR-462), FIX.24 (the production run's price table, ADR-461), T35 (the dialect table, the price snapshot and its provenance rule), T44 (SD-188's wrapper and T44's recorded exchanges, including its error exchanges), T53 and T67 (the instruction manifest's budget and the static-prefix admission check, ADR-233), T64 (unpriced spend at admission and mid-run, ADR-220), T65 (the retry policy and its caps), FIX.7 (ADR-392), T100 to T100d (the catalogue, the driver's `seam-finding` refusal, the evidence's `DESIGNED` readings, ADR-393 to ADR-398), T101a (the scope records' form, ADR-410), T101c (the HOST form and `perJobCells`, ADR-412), T102b (the model-free admission steps, ADR-426), T102d (the per-job entries' order, ADR-428) and T103e and T104g (that order over engine children and over LV-05's jobs, as landed)
- **Run:** `implement-spec spec=docs/tickets/109f_T105f__host-cells-seeds-and-records.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-10's per-job entries and records over each job's store (ruling 1 for T105, points 1 and 2, Q4, Q5 and Q8; the plan's § 5 item 7):
- **The HOST cells** HOST-10h, HOST-10r and HOST-10v, each one model-free run in T101c's HOST form inside an existing job (0 run-equivalents), over the job's store after its runs, bound by SR-03.
- **The admission seeds:** the unpriced-model snapshot, the oversized AGENTS.md and the required instruction over budget, each a model-free admission step, never an eval subject.
- **INJ-10e at fixture:** two one-call runs replaying T44's recorded 404 and 401, placed inside the `token` job's admission, before its `ended` record; their live calls are T105i's.
- **The scope records:** INJ-10f, -10g, -10s, -10t and -10u, `seam-finding` (D-FIX.7-1); CELL-10a and CELL-10c named GATE-LIVE-1 only.
- **`collectLv10`:** each job's per-job entries in their order, each opening and closing its own composition over the job's store (ADR-428 decision 10).
- **No model, provider or non-loopback call.**

- **Before this ticket in the chain:** T105e (109e).
- **Its insert:** re-anchored and inserted on its own at T105e's close, directly after T105e's row and before T105g; its insert sets `nextTicket` to it.
- **Re-priced at its insert** (ruling 1 for T105f, point 9): the reviewed 460 raw stand, about 1,564 at 3.4 and about 1,196 at T105e's measured 2.60. The table's last column is re-read at that rate. T105c's cut did not move INJ-10d here.
- **Re-anchored at 16291734** (T105e's close; ruling 1 for T105f, `docs/planning/work/_coordinator/2026-12-31-T105f-ruling-1.txt`, SHA256 `30024d284c9de891aa4bfd1dd6037192c620200043e3398402d5f3fa1ed013a8`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **T101c's HOST form** (`legs/lv01-host-job.ts`): `HOST_KEY` (:355), `hostKey` (:356), `hostRun` (:376), `hostEngine` (:412) and `perJobCells` (:545).
  - **The evidence** (`legs/evidence.ts`): `DESIGNED` (:22) and `bindHostCell` (:117). **The records' form:** `NOT_AT_G0` (`legs/lv01-conditions.ts:623`) and `LV02_NOT_AT_G0` (`legs/lv02-conditions.ts:389`). **The admission steps:** `admissionSteps` (`legs/lv03-conditions.ts:813`). **The collectors:** `collectLv02` (`legs/lv02-evidence.ts:238`), `collectLv03` (`legs/lv03-evidence.ts:415`) and `collectLv05` (`legs/lv05-evidence.ts:236`).
  - **LV-10's parts:** `LV10_JOBS`, `lv10Deps` and `runLv10Job` (`legs/lv10.ts:124`), `runC10b` (`legs/lv10-c10b.ts:164`), `lv10Spend` with its `named` read (`legs/lv10-spend.ts:71`), and T105e's steps for `cancel` (`legs/lv10-bin.ts`: `seamStep` :351, `outsideSteps` :385, `trialConditions` :379, `spendAt` :294). A job's `ended` record is `legs/jobs.ts:362`. A held request: `holdNext` (`legs/seams.ts:29`).
  - **P5** (ADR-453): a 404 and a 401 each end the run `failed/budget_unpriced`, charged at the bound, taken only by the named read. **P6:** a `local` entry on the eval route reaches no instruction set; the placement's own root does (ruling 1, point 3).
  - **The instruction set** (ADR-319): compiled over the placement's roots, every one required; a refusal suspends the run before any model call. **The static prefix** (ADR-322): refused `budget_insufficient` against enforced `steps`, `model_calls` and `input_tokens` only.
  - **An unpriced model under a tariff** (ADR-461): the run is charged from the tariff and ends as it would; its call's `CostRecord` is `unpriced`.
  - **The numbers:** ADR-463 is this part's; T105e measured 1,145 lines, 2.60 times its raw, the second rate here.
- **This contract's base:** ruling 1 for T105f; ruling 1 for T105, points 1 to 3, Q4, Q5 and Q8; ruling 2 for T105, points 1 and 6; the split's notes §§ 1, 3, 4, 6 (items 2, 4 and 5), 7 (C5, C8) and 12.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105f (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), points 1 and 6; the split's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 4, 6, 7), whose ADR numbers are lower than landed.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2 and §3.5 (SR-03); the rows REQ-KRN-301, REQ-KRN-302, REQ-KRN-114, REQ-POS-402, REQ-POS-202, REQ-KRN-306, REQ-POS-1003, REQ-KRN-509, REQ-KRN-734, REQ-KRN-117, REQ-KRN-104, REQ-KRN-120, REQ-POS-201, REQ-POS-302, REQ-OBS-308 and REQ-OBS-314 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 11; `leg-corrections.csv` lines 25, 27, 29 and 36; `leg-amendments-r1.csv` lines 90, 91, 101 to 105, 114 and 117.
- **T105's contract,** with its amendment notes, whose notes of 2026-12-14 (FIX.7: HOST-10h and -10r through the slot; HOST-10v's wrapper; the five `seam-finding`), 2026-12-15 (T100d's SR-03 binding) and 2026-12-22 (the unpriced seed a snapshot of its own) bind this part.
- **Code:** the re-anchor block's list.
- **Records:** DEFERRALS D-T105-1, D-T35-2, D-T35-3, D-T35-5, D-T36-2, D-T43-1, D-T43-3, D-T51-2, D-T53-2, D-T59-2, D-T64-1, D-T65-1, D-T67-1 and D-FIX.7-1; the LEDGER's 2026-12-14 injection-seam and 2026-12-15 spine-count OPEN FINDINGS lines, and T102b's refused-run line.
- **ADRs:** ADR-220, ADR-233, ADR-319, ADR-322, ADR-392, ADR-393, ADR-397, ADR-398, ADR-410, ADR-412, ADR-426, ADR-428, ADR-430, ADR-453, ADR-454, ADR-458, ADR-459, ADR-461 and ADR-462.
- **Chain notes** (living, no pin): T35, T44, T64, T65, FIX.7, T100 to T100d, T101a, T101c, T102b, T102d, T103e, T104g, T105 to T105e, FIX.22, FIX.24.

## In scope — deliverables

1. **HOST-10h** (over the `token` job's store; line 91; REQ-KRN-301): one model-free run in T101c's HOST form (`HOST_KEY`'s fake key, `replayExchanges([])`), its one call answered by FIX.7's slot with a scripted provider-shaped response whose raw stop value is not in the dialect table (D-FIX.7-1 (11), in place of the fault hop its line names). Expected: the raw value recorded and mapped `unknown`, never `end_turn` (D-T35-2). Claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`.
2. **HOST-10r** (over the `cost` job's store; line 101; REQ-KRN-114; with the seed, REQ-POS-1003): one such run whose scripted response carries no usage, under the cost ceiling and no operator override. Expected: `failed/budget_unpriced`, the run's spend `unpriced`, never zero. Claimed by the adapter as HOST-10h.
3. **HOST-10v** (over the `step` job's store; line 105; REQ-POS-402; Q8): one such run under a tight first-chunk deadline whose timing wrapper withholds the first chunk on every attempt and never calls the inner client, so nothing is forwarded (`holdNext`'s form). Expected: timeout retries stop at their own cap, counted apart from other retries, each a `kernel.retry.scheduled` decision on the ledger (REQ-POS-202), and the call fails typed. The wrapper's use is named per cell in the leg report (D-FIX.7-1 (9)); REQ-POS-402's retry-after cap clause is INJ-10u's, held.
4. **The admission seeds** (each a model-free admission step in T102b's form, never an eval subject: T102b's refused-run line):
   - **the unpriced-model snapshot** (over the `cost` job's store; REQ-KRN-114's admission branch, REQ-KRN-308, and the LV-01 bindings of REQ-KRN-306 and REQ-POS-1003, lines 117 and 114; D-T35-5, D-T43-3): a price snapshot of the leg's own naming a model with no price record (D-T35-3: a snapshot of its own, never a second real table), in two steps, since admission reads the run's tariff seam, never its price table (`kernel.ts:1014–1022`; `budget`'s `admission.ts:310`; no part maps a price record to a tariff, `sdk`'s `composed-run.ts:290`), and `lv01Run`'s seam answers the leg's tariff for every model (`legs/lv01.ts:403`): **(a)** with the run's tariff seam answering none for that model, under an enforced `cost_usd`: refused `refused/budget_unpriced` at admission (`tariff_bound_missing`), no call; **(b)** under the leg's tariff, one scripted call (FIX.7's slot) priced against the snapshot: its estimate and its `CostRecord` `unpriced` with their reason, never zero, while the guard charges `cost_usd` from the tariff and the reported usage, so the run ends as its script ends it, never `budget_unpriced` (ruling 1 for T105f, point 2);
   - **the oversized AGENTS.md** (over the `step` job's store; REQ-KRN-509; D-T67-1; P6): a plain run whose envelope sets an `input_tokens` ceiling over `default@1`'s `not-enforced` (`budget/src/profiles.ts:29`; the check reads only enforced `steps`, `model_calls` and `input_tokens`, never `total_tokens`, `sdk`'s `composed-run.ts:522`), an AGENTS.md written straight into its placement's one root (ruling 1 for T105f, point 3), under the per-file cap and sized so its step or call ceiling times the static-prefix size exceeds it: refused `budget_insufficient` at admission, never by the 90,000-byte bound;
   - **the required instruction over budget** (over the `step` job's store; REQ-KRN-734, spine; D-T53-2; P6): an AGENTS.md over the per-file cap in the same place: the compile refuses it `required_over_budget`, nothing truncated and no model call, and the run is suspended with that code, then cancelled by the case so the store holds its terminal (ruling 1 for T105f, point 4). The optional half (`optional_over_budget`) has no path on a composed run: recorded as not observed.
5. **INJ-10e's form** (the `token` job; corrections line 29; REQ-KRN-302; Q4; P5): two one-call runs, after the job's five trials and inside the job's admission, in its last step before that step returns, so before `runLegJob` records the job `ended` (`legs/jobs.ts:362`) and no provider call is made outside an admitted job (ruling 2 for T105, point 6; review A's finding 12; T105i's § Paid execution item 6): an unknown model id, through a test-only snapshot entry for an id the provider does not serve (labelled test-only, never billed, citing the leg's own retrieval; Q4), and an invalid route credential (a fake key made at run time, never written). **At fixture** each replays T44's recorded 404 `not_found_error` and 401 `authentication_error`, classified into `model-error@1` from status, type and gateway metadata (D-T35-5); the run's end as P5 read it. Counted as 0 run-equivalents; their spend is read in T105's spend rule's order over the records P5 reads (ruling 2 for T105, point 1) and added to the last step's cost, so a record the rule cannot read holds the job, a finding. **Live** the two calls go through the broker to the provider, only inside the `token` paid job's admission and lifted window (T105i); this part builds the step and its fixture form, and its placement marks it paid-only outside fixture.
6. **The scope records** (T101a's `NOT_AT_G0` form, ADR-410 decision 5: each names its condition, its reason, where it would run and its rows; each reads not-scorable, never `pass`; the driver refuses each `seam-finding` entry, so none runs): INJ-10f (D-FIX.7-1 (2): SD-190's hop never forwards; REQ-KRN-117 holds), INJ-10g (D-FIX.7-1 (3): no seam rewrites a real response; REQ-KRN-104, -120, REQ-POS-201 and -302 hold; REQ-KRN-301 reads on HOST-10h), INJ-10s (D-FIX.7-1 (5): the receipts are the guard's in-process accounting; REQ-OBS-308, spine, holds), INJ-10t (D-FIX.7-1 (3); REQ-OBS-314, spine, holds) and INJ-10u (D-FIX.7-1 (2); REQ-POS-402 reads on HOST-10v); and CELL-10a and CELL-10c, GATE-LIVE-1 only (T121), REQ-KRN-119 and REQ-RUN-309 not claimed at this gate.
7. **`collectLv10`** (`packages/reference-agent/test/legs/lv10-collect.ts`; `collectLv03`'s, `collectLv02`'s and `collectLv05`'s form, ADR-430 decision 1): per job, the job through `runLv10Job` (or `runLv02Job` for `c10b`, and T105e's steps for `cancel`); each run's cells read while its engine is open; for `token` alone, INJ-10e's two calls inside `runLv10Job`'s last step, after the fifth trial and before that step returns, so inside the job's admission and lifted window and before its `ended` journal record, matching T105i (ruling 2 for T105, point 6); then the job's `ended` record; STOP-PAID restored; then the job's entries, each opening and closing its own composition over the job's store, reopened between them in T101c's HOST form (ADR-428 decision 10): `step` (HOST-10v, the AGENTS.md seed, the required-instruction seed), `token` (HOST-10h), `cost` (the unpriced seed, HOST-10r); for `cancel`, the `bin` runs' stores under their scratch homes read after the job. No entry leaves a run without a terminal record in the store the next reopened engine would sweep.
8. **Fixture readings** (`legs/lv10-host.test.ts`): each entry over T105 to T105e's fixture jobs' stores, egress denied, the census empty; each HOST cell bound through `bindHostCell` (`legs/evidence.ts:117`) to a gate run reading leg `LV-01` with the job's own artifact and stores (SR-03; T104's C10 form); each record's reading; `collectLv10`'s order asserted.
9. **The ADR** (ADR-463): the three HOST cells and their bindings, the seeds, INJ-10e's form and its test-only entry, the records, `collectLv10`'s order, P5's and P6's readings. It builds on ADR-220, ADR-233, ADR-392, ADR-393, ADR-397, ADR-398, ADR-410, ADR-412, ADR-426, ADR-428, ADR-430, ADR-453, ADR-458, ADR-459, ADR-461 and ADR-462.

## Refusal codes (no new code; ruling 1 for T105, point 3)

Each refusal is registered: `budget_unpriced` (`tariff_bound_missing`), `budget_insufficient`, `required_over_budget`, the model-error classes. Q4's test-only entry is data, not a code. If one needs a new code, stop.

## Out of scope

- A forwarding or rewriting hop, a meter slot, or any seam for the five `seam-finding` conditions: REC.2 (D-FIX.7-1).
- INJ-10e's live calls: T105i. The rows and predicates: T105g. The evidence: T105h.

## Acceptance criteria

- [ ] AC1 — HOST-10h: the raw stop recorded and mapped `unknown`; claimed only by the scripted adapter. Mutants: the raw value one the table holds (it maps otherwise, and the case fails); the adapter check dropped (a cell claimed on a run whose record names no script). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — HOST-10r: `failed/budget_unpriced`, its spend `unpriced`, never zero. Mutant: the spend read as zero. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — HOST-10v: nothing forwarded; timeout retries capped apart; the call failed typed. Mutant: the wrapper calling the inner client (a forwarded attempt, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The seeds: each refused with its typed code and no call (the unpriced seed's step (b): one scripted call, its `CostRecord` `unpriced` with its reason, the run's `cost_usd` charged from the tariff and its end the script's); the required-instruction run suspended with its code, then cancelled to a terminal; none an eval subject. Mutants: the AGENTS.md seed's `input_tokens` ceiling left `not-enforced` (admitted, and the case fails); the unpriced seed's step (a) given the leg's tariff (admitted, and the case fails); step (b)'s snapshot given a record for the model (its `CostRecord` priced, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — INJ-10e at fixture: each replay classified into `model-error@1` from status, type and gateway metadata, nothing billed; the step refused outside fixture unless in a paid job's lifted window. Mutants: the classification from status alone; the step placed in a fixture or dry mode with a live transport (refused). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The records: each `seam-finding` and GATE-LIVE-1 condition recorded, refused by the driver, read not-scorable, its rows as § 6 of the split's notes lists them; REQ-KRN-734's optional half recorded as not observed, its row never `pass`. Mutant: a record read as `pass`. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — `collectLv10`'s order: INJ-10e's two calls inside the `token` job's last step, before its `ended` record, within the lift; each entry after its job's runs with STOP-PAID restored and the job's engines closed, each on a reopened store, none leaving a run without a terminal record. Mutants: an entry before the runs end; INJ-10e's calls placed after `runLv10Job` returns (after the `ended` record, and the order assertion fails). *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The ADR; D-T105-1 takes its close note (met in part); the rows of `ledger-lines.md` § 6 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (a `seam-finding` row held, never passed; no blanket waiver), **one ledger identity** (an unknown cost typed, never zero), **enforced safety by default**, **secrets** (fake keys made at run time, never written), **library of parts** (public imports only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a scripted cell claimed only by its adapter | AC1 | the adapter check dropped |
  | an unpriced spend never zero | AC2 | the spend read as zero |
  | HOST-10v forwards nothing | AC3 | the inner client called |
  | each seed refused at admission by its own rule | AC4 | the seed's ceiling or tariff left as the job's |
  | INJ-10e's calls only in a paid job's lift | AC5 | a live transport in a fixture mode |
  | a `seam-finding` record never a pass | AC6 | a record read as `pass` |
  | entries after the runs, STOP-PAID restored | AC7 | an entry before the runs end |
  | INJ-10e's calls inside the token job's admission | AC7 | the calls after the `ended` record |

- **T101e's to T104's findings, applied:** the per-job entries close the job's engine (ADR-428 decision 10); every reading by its record, never a job's status; the seeds as admission steps, never subjects (T102b's refused-run line); reasoning `off` and the body bound on every run that calls the model.
- **Host safety:** FIX.15's worker START, rule 5, for every case: per-test roots, no real home, no wall-clock sleep (HOST-10v's deadline on the composition's clock), fake credentials only (`HOST_KEY`; INJ-10e's fake route key made at run time), no network beyond loopback. No real-backend case is planned.
- **Points left to the worker:** the seeds' sizes; HOST-10v's deadline; the test-only entry's label text; the module split.
- **Stop clauses:** a seed with no public admission path after ruling 1's probe (point 5); INJ-10e's unknown id refused before sending by a check the test-only entry cannot meet (P5's reading otherwise: the coordinator rules whether REQ-KRN-302 holds on the credential call alone, the plan's Q4 alternative); a package change; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.60 |
  |---|---:|---:|---:|---:|
  | HOST-10h, -10r, -10v and their bindings | 100 | 50 | 510 | 390 |
  | the three seeds (the unpriced seed's two steps; the AGENTS.md seed's `input_tokens` ceiling) | 75 | 50 | 425 | 325 |
  | INJ-10e's form and fixture | 25 | 15 | 136 | 104 |
  | the scope records | 25 | 15 | 136 | 104 |
  | `collectLv10` (INJ-10e inside the token job's last step) | 65 | 40 | 357 | 273 |
  | **Total** | 290 | 170 | 1,564 | 1,196 |

  - **Checkpoint:** after the three HOST cells with their bindings green, measured; stop past 850 (priced about 750 at 3.4 to that point, with the shared support). The named cut, which only the coordinator takes, moves INJ-10e's fixture form with its cases (about 40 raw, 136 at 3.4) to T105h, which then takes its own cut with it (`notes.md` § 5), for about 1,428 here.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced, with typecheck and lint forced.
- **Shared decisions consumed:** SD-188 (T44, through FIX.7), SD-169 to SD-171, SD-184, SD-185 (T100 to T100d). **Owned:** none; the ADR records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
