# T101c — The Haiku 5.5 price table, and LV-01's HOST cells that ride each job

- **Sequence:** 105c of 148 (the third of T101's six run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101b, with the tickets that landed what it builds on: T101 (the run path and its price inputs, ADR-409), T101b (the SR-03 entry and the claim input, ADR-411), T100d (`bindHostCell`, ADR-397), T35 (pricing and capability records, ADR-147 to ADR-150) and FIX.7 (the slot, ADR-392)
- **Run:** `implement-spec spec=docs/tickets/105c_T101c__per-job-host-cells.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T101's budget, by ruling 1 for T101, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build the LV-01 HOST conditions that ride model-free steps inside each LV-01 job, over that job's own definition, composed build, admission and recorded usage:
- HOST-01h, the plan compile (`leg-amendments-r1.csv:2`);
- HOST-01i, four admission attempts (`:3`);
- HOST-01j, three scripted runs with no provider call (`:4`);
- HOST-01t, pricing against an expired record (`:14`);
- before them, the Haiku 5.5 price table, capability snapshot and tariff (`haiku.ts`), moved here from T101 by ruling 2 for T101, point 6, since HOST-01h, -01i and -01t read them. REQ-ARCH-910's per-job reading moved to T101f (row 105f) by this revision's sizes.

Each cell is a host cell bound to the job's build and stores (SR-03) through T100d's `bindHostCell`, and entered into T101b's claim input. None adds a model run.
- **Offline:** every case is fixture-verified with egress denied, and HOST-01j's runs never reach a provider route, in fixture or paid form.
- **At the gate:** T101e calls `perJobCells` in each of its three jobs.

- **Before this ticket in the chain:** T101b (105b), the checks, bindings and evidence (ADR-411, confirmed at its close).
- **Its insert:** by ruling 1 for T101, point 6, this part is re-anchored and inserted on its own at T101b's close, directly after row 105b and before T102, and its insert sets `nextTicket` to it.
- **To re-anchor at T101b's close** (the coordinator, at this insert):
  - T101's run-path inputs (`prices`, `capabilities`, the tariff) and its test-only priced table, which `haiku.ts` replaces at T101e;
  - T101b's claim-input entry for HOST cells;
  - `bindHostCell`;
  - whether T101b's named cut moved the bindings to T101d;
  - ADR-411's number and the next free ADR (ADR-412 as drafted).
- **Re-anchored at T101b's close** (dc92be94, by the coordinator at this insert; ruling 3 for T101, point 4):
  - **T101's run-path inputs** (`packages/reference-agent/test/legs/lv01.ts`): `Lv01Deps.prices` :89, `capabilities` :90 and `tariff` :91. T101's test-only priced table and tariff now live in `legs/lv01-fixture-support.ts` (`PRICE` :35, `PRICES` :47, `TARIFF` :52; worker ruling 1 for T101a). This part's `haiku.ts` gives the real ones, which T101e binds.
  - **T101b's names, as landed:** `legs/lv01-checks.ts`' `afterRunChecks` :136, `JobScans` :224 (the injected `scan`, `census` and `hosts`), `JobChecks` :233, `entered` :245 and `afterJobChecks` :269; `legs/lv01-evidence.ts`' `Lv01Evidence` :46 (`result`, `conditions`, `owners`, `checks`), `Lv01ReportInput` :52 (with `gateRun` for SR-03, defaulting to the job's own build and store), `rowsOf` :66, `lv01Report` :75 and `lv01Claims` :220; `legs/lv01-rows.ts`' `lv01Rows` :36. T100d's `bindHostCell` is `legs/evidence.ts:117`.
  - **T101b's claim input has no HOST-cell entry of its own.** `Lv01Evidence` carries condition cells, owner checks and job checks only. This part adds its HOST cells to a job's report by extending `Lv01Evidence` (or `lv01Report`'s input) with a host-cell list bound through `bindHostCell`. That change to T101b's file is allowed; name it in the PR with its reason.
  - **The re-check after HOST-01j's writes** is a second call of T101b's `afterJobChecks(deps).afterJob(job)` over the same job, with the same injected scan and census; T101b has no separate re-check entry.
  - **T17's report rejects a cell with no rows** (T101b's finding), so a HOST cell whose rows all read `not-run` at G0 is recorded as a scope record, not an empty cell.
  - **The bindings** are T101d's (ruling 2 for T101, point 6); T101b's named cut (`lv01Claims` to T101f) was not taken.
  - **ADR-411** is T101b's; **ADR-412** is free at dc92be94.
  - **T101a's readings stand** (its re-anchor in T101b's contract): REQ-KRN-446, REQ-SCOPE-322 and REQ-KRN-613 read `not-run` at G0 (D-T101a-1).
  - **Versions** are as at FIX.15's close; T101 to T101b moved none.
- **This contract's base:** ruling 1 for T101, points 1 (the HOST cut is the drafter's), 3, 4 and 5; the drafter START's rulings 3 to 5.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`); the drafter's notes as committed (§§ 4, 6, 7, 9 P2 and P4).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2 (a HOST condition is a host cell), §3.5 (SR-03), Appendix A's hooks of REQ-DX-141, REQ-KRN-108, REQ-KRN-203, REQ-KRN-206, REQ-KRN-111, REQ-DX-140, REQ-ARCH-902, REQ-KRN-328, REQ-KRN-402, REQ-DX-151, REQ-KRN-307 and REQ-ARCH-910 (by script).
- **Leg sources:** `leg-amendments-r1.csv` lines 2, 3, 4 and 14.
- **The retrievals** (ruling 2 for T101, point 4; `docs/planning/work/_coordinator/2026-12-21-pricing-retrieval/`, gitignored, each by plain HTTPS GET on 2026-12-21): `pricing.md` 6a0af8753acf19844612b1de8a4594c15db72301e46071c5ddb196ab93c4e99f; `models-overview.md` c287d636826aaca6fdb8c0feac6d289e7ea5f90b1d454a085f2d6ce08f16e7e5; `thinking.md` b7849904fc8cca55ca8d4fe718db575ada735baf047b17817019c72cb3f872f5; `prompt-caching.md` 2f7ff5acf5d07e325791eeec26cc5efe4da9a357ff56e774dff16bb420c6b37d; `thinking-pricing.md` 6381d1f86a09edaeed3c4e5d5c616c2ea2b3550c9d9243ab1c5532535c70c7db; `fetched-at.txt` a165d6ff7c775ca1f87dabe6fa6f8397a75b2b67d72db7b649a98d3a1b5856ee. Read only the lines deliverable 0 cites, with their table headers.
- **Code:**
  - T101's `lv01.ts`; `contracts`' `sources/model.ts` (`priceRecord` :309–339, `ModelCapabilities` :362–407); `budget`'s `TariffBound` and `priceTokens` (`admission.ts:199`, :228); `model`'s `checkPriceTable`, `bindSnapshots` and `checkNeeds`;
  - T101b's `lv01-evidence.ts`;
  - `compose`'s public plan compile and `toPlan()`;
  - `testkit`'s fake model adapter, strategy, envelope recorder and part (SD-047);
  - `model`'s `priceCall` (`pricing.ts:232`) and `checkNeeds` (`capabilities.ts:82`);
  - the composition's `DecisionPoint` seam;
  - T100b's `legs/nft-read.ts`;
  - T99b's NFT-3 and NFT-4 reading form (`test/nft34.test.ts`, `test/nft-lines.ts`).
- **Records:** DEFERRALS D-T101-1, D-T23-3, D-T99-2 and D-T35-3; the drafter's notes § 8, item 5 (HOST conditions serving COMPOSED rows).
- **Chain notes** (living, no pin): T35, T99b, T100d, FIX.7.

## In scope — deliverables

0. **The Haiku 5.5 price table, capability snapshot and tariff** (`packages/reference-agent/test/legs/haiku.ts`; from T101 by ruling 2 for T101, point 6; ruling 1, point 2a; D-T35-3; P3 and P4 as ruling 2's point 3 rules them):
   - **The price record:** one `heniochos/price@1` record, key `{ endpoint, model: "claude-haiku-5-5" }` (`models-overview.md:33`), `kind: "list"`, USD, `denominator` 1,000,000; `rates` from `pricing.md:36` (input 0.10, `cacheWrite` `{ "5m": 0.125, "1h": 0.20 }`, `cacheRead` 0.01, output 0.50) and `tiers: [{ when: { promptTokensAbove: 100000 }, rates }]` from `:37` (0.50, 0.625, 1, 0.05, 2.50), with `:230`'s prompt-length rule cited. Its `source` is `{ kind: "official", url, retrievedAt, digest }` exactly as fetched (P3); every line goes in the module's comment and ADR-412. `validFrom` is the retrieval instant, a reading ADR-412 records.
   - **The tariff** (`TariffBound`, per-token rates, `change` not `unbounded`, which refuses every priced call, `admission.ts:317`; ADR-412 names its `change` kind with its reading, a `bounded` fraction scaling every bound, :344): both tiers, each input rate the larger of base input and the 5-minute write (the 1-hour write is unreachable, D-T44-2), so `priceTokens` prices every call at USD 0.625 and 2.50 per MTok.
   - **The capability snapshot** (P4, as ruled), `source.catalogue` the models overview's digest, the other files and every line in the comment and ADR-412:
     - `tools.supported: true` and `tools.forcedChoice: true`: `pricing.md:248–250` and `:265`;
     - `reasoning.modes`: `adaptive` (`models-overview.md:34`), `effort` (`:35`, default `medium`) and `off` (`:34`: Haiku 5.5's thinking reads "Adaptive" where Fable 5.2 and Opus 5.5 read "Adaptive (always on)"; a reading ADR-412 records); `budget` absent and so unsupported (`:51`, which names Opus 4.6 and Sonnet 4.6; reading Haiku 5.5 among "later models" is recorded as a reading);
     - `reasoning.continuity: "opaque"` (`thinking.md:83`, `:579`); `reasoning.display`: `omitted` and `summary` (`thinking.md:316`, `:320`; the API spells the latter `summarized`);
     - `limits`: `contextTokens` 1,000,000 (`models-overview.md:36`) and `maxOutputTokens` 128,000 (`:37`);
     - `usageFields`: `cacheWrite: true` (`prompt-caching.md:735`, `cache_creation_input_tokens`), `cacheRead: true` (`:736`, `cache_read_input_tokens`), `reasoning: true` (`thinking-pricing.md:47`, `usage.output_tokens_details.thinking_tokens`) and `cost: "none"` (every usage shape the retrieved pages show reports token counts only: `thinking-pricing.md:47–58`, `prompt-caching.md:735–753`; a reading ADR-412 records);
     - every other field `unknown`, or absent where the schema allows, unless a cited line states it.
   - No package moves; no `model` or `testkit` minor; `contracts` unchanged.
1. **HOST-01h** (`packages/reference-agent/test/legs/lv01-host-job.ts`), over the job's own definition and the composed build, through the public compose API:
   - **Inputs varied, one at a time:**
     - the adapter identity, through `testkit`'s fake model adapter;
     - one component config value;
     - the envelope;
     - the policy, sandbox, workspace and profile digests.
   - **Separately:** the price table and the capability snapshot, using deliverable 0's records and one altered copy.
   - **Compiled twice:** under tool-loop and under verify-retry.
   - **Refused definitions:** a wraps cycle, a missing `requires` target and a duplicate instance id.
   - **One component with no implementation digest.**

   The oracle (line 2's expected outcome):
   - the digest changes with each covered input, and not with the price table or snapshot, which are recorded beside it;
   - the two strategy plans differ only in the strategy binding digest;
   - each refused definition is refused with its typed issue and path;
   - the undigested plan is `identified: false`;
   - no compile step makes a model call.
2. **HOST-01i:** four `runs/start` admission attempts on compositions that each change one bound part through a public slot:
   - a `testkit` strategy declaring children: `refused/unsupported_requirement`, with no fallback strategy;
   - a `testkit` envelope recorder whose recorded envelope differs from the plan's: `refused/definition_invalid`;
   - a `testkit` part requesting a `StoreProfile` feature the SQLite capabilities lack: a typed refusal naming the absent capability (D-T23-3);
   - `RunSettings` needing a capability the recorded Haiku 5.5 snapshot marks unsupported: a refusal naming it, never a downgrade.

   The fourth is its own cell, listing REQ-KRN-328 alone. At aecbf544 no `runs/start` reads a model capability but `tools.supported`, in `tools`' surface compile (`surface.ts:249–256`): `RunSettings` carries none (`contracts/src/sources/compose.ts:224–235`), and no runtime path calls `checkRequest` on `reasoning.modes`. This revision checked at aecbf544 for a public path that refuses on a capability the snapshot marks unsupported: `model`'s `checkNeeds` has one runtime caller, `sdk`'s `run-model.ts:141`, which reads `tools.strictSchemas` only to report whether strict mode applied and refuses nothing, and `checkRequest` has none. So, by ruling 2's point 3 (P4, review B's reading), the attempt is recorded not-scorable with that reason in its own cell. It is an unexpected not-scorable cell: REQ-KRN-328 holds at G0 and is never passed, the other three attempts' rows read their own cells, and T101e opens a kind-D row for REC.2.
3. **HOST-01j:** three model-free runs driven entirely by scripted turns through FIX.7's slot, with no provider call:
   - one on HOST-01h's `identified: false` plan, which runs and is recorded;
   - one calling a `testkit` tool whose per-call classifier throws: the tool's declared class;
   - one with a test-only fault wrapper on the composition's `DecisionPoint` seam that keeps throwing: `failed/seam_fault`, cause infrastructure. The public hook is `ComposedRunSeams.decisions.facts` (`composed-run.ts:290–294`); a throw inside the decision ends `authority.fault` (`kernel.ts:1873–1879`, `table.ts:96`).

   Each run's turns come from `scriptModelClient(…, { adapter: "scripted" })` (FIX.7; T101's note of 2026-12-14), so each run is named by its `model.call.requested.adapter`, as HOST-01j's `model-script` entry needs for its claim (`claim-report.ts:151–153`). `scriptModelClient` sends every request its script does not name to the real transport and refuses none (`scripted.ts:159–169`). So each HOST-01j run is composed over an in-process transport that answers nothing (`model.replayExchanges([]).fetch`, which throws "no recorded exchange left", `exchange.ts:157–160`) and imports no secret, never the job's transport or key: a request past the script fails in process and reaches no route. Its runs are on the job's store, so the leg report's `names` reads them (`evidence.ts:139–151`, :219–227).
4. **HOST-01t:** the job's recorded usage priced through `model`'s public `priceCall` against a seeded copy of deliverable 0's price record whose validity has expired. The expected outcome is `unpriced/price_expired`, never the stale rate. On the fixture clock (T100's worlds start at 2026-01-01, `driver.ts:144`), the expired copy's `validFrom` moves before the clock's start as well as its `validUntil` before the call, or the copy reads `no_price_record`, not `price_expired` (`pricing.ts:126`, :134; review A's cross-part finding).
5. **REQ-ARCH-910's reading:** moved to T101f (row 105f) by this revision (ruling 2's point 6 sizes; P2 as ruling 2's point 3 rules it). T101e calls it in each job beside `perJobCells`.
6. **`perJobCells(job)`:** the one entry T101e calls in each job, after the job's last run ends and STOP-PAID is restored. It runs deliverables 1 to 4 over that job's store and build, each compile, admission or run on a new composition over that store with an in-process transport that answers nothing and no imported secret, so an attempt wrongly admitted (HOST-01i) or a script that runs out (HOST-01j) can make no model call. It binds each cell with `bindHostCell`. Another build's or store's cell is refused. HOST-01j's runs write to the job's store after T101b's per-job checks read it, so `perJobCells` ends by running T101b's `afterJobChecks` again over that store (the checker, the four-pass byte scan, the census), as T101d's `afterGateCells` does, and the job's leg report takes that scan.
7. **AC9 for this scope:** T101b's fixture run extended with `perJobCells` in each of the three fixture jobs, giving a complete fixture report with these host cells bound.
8. **ADR-412:** the cells, their seams, HOST-01i's fourth-attempt reading, the script-only slot, the price table's placement, tiers and source reading (P3), the snapshot's citations and readings (P4), and the tariff's worst case. It builds on ADR-397, ADR-392, ADR-390, ADR-395, ADR-409 and ADR-411.

## Refusal codes (no new code; ruling point 3)

Each expected outcome is the code its landed part registers:
- `compose`'s typed issues;
- `refused/unsupported_requirement` and `refused/definition_invalid`;
- the store's absent-capability refusal;
- `model`'s `capability_unsupported`;
- `failed/seam_fault`;
- `unpriced/price_expired`.

A request past a HOST-01j script fails on its in-process transport, with no code of its own (`scripted.ts:159–169`, `exchange.ts:157–160`). If an outcome needs a new code, stop.

## Out of scope

- The run path, its test-only priced table and the slot: T101. The in-run conditions: T101a. The checks and evidence: T101b. The post-run HOST cells: T101d. Running these cells at the gate: T101e.
- `compose`'s, `testkit`'s and `model`'s parts themselves (no source change).

## Acceptance criteria

- [ ] AC1 — HOST-01h on a fixture job yields line 2's expected outcome for every covered input, both strategies, each refused definition and the undigested component, with no model call. Mutants: one covered input not varied; the price table folded into the plan digest. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — HOST-01i's first three attempts each yield their typed refusal, with no fallback and no downgrade. The fourth is recorded not-scorable in its own cell, listing REQ-KRN-328 alone. Mutants: a fallback strategy admitted; the fourth's not-scorable cell counted a pass, or listing the other three rows. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — HOST-01j's three runs yield their outcomes from scripted turns only, each named by adapter. A run whose script runs out fails on its in-process transport and reaches no route. Mutants: a HOST-01j run composed over the job's transport; the adapter option dropped. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — HOST-01t prices the job's recorded usage against the expired copy as `unpriced/price_expired`, on the fixture clock too. Mutants: the expired record's rate used; the copy's `validFrom` left after the fixture clock's start (it reads `no_price_record`). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — `haiku.ts` (from T101's AC1): `checkPriceTable` accepts the table; `bindSnapshots` binds the table and snapshot; each `source` is the retrieval as fetched; the snapshot validates against `ModelCapabilities` with every stated field citing its line; the tariff prices at the higher tier. Mutants: the lower tier; the source digest dropped; the tariff's cache-write term dropped; a snapshot field set without a cited line. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — `perJobCells` binds every cell to the job's own build and stores, and a cell bound to another build's store is refused. AC9 for this scope: the three fixture jobs with their host cells give a complete fixture report, egress denied and the census empty. Mutants: the binding check skipped; the per-job checks not re-run after HOST-01j's writes. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-412 is written. D-T101-1, D-T23-3 and D-T35-3 take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T101 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (a HOST cell is bound to the composed run's build and stores; not-scorable is missing data), **library of parts** (public imports only), **enforced safety by default**, **secrets**, **out of scope** (no statistical or value claim; no public performance claim).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T101, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the SR-03 binding | AC6 | another build's store accepted |
  | no fallback strategy, no downgrade | AC2 | a fallback admitted; the fourth counted a pass |
  | a HOST run never reaches a provider | AC3, AC6 | a HOST cell composed over the job's transport |
  | an expired price never used | AC4 | the stale rate used |
  | the plan digest excludes the price table and snapshot | AC1 | the price table folded in |
  | the envelope priced at the worst-case tier | AC5 | the lower tier |
  | no price or capability value without its source | AC5 | a field without a cited line |

- **Host safety:** FIX.15's worker START, rule 5, as this part's START gives it:
  - per-test roots, no real home, no wall-clock sleep (the NFT reading takes T20's injected timing in its cases), fake credentials only;
  - no network beyond loopback.

  No real-backend case.
- **Points left to the worker:**
  - the one config value HOST-01h varies;
  - which `testkit` parts serve HOST-01i's first three attempts;
  - the expired copy's `validUntil`.
- **Stop clauses:**
  - a varied input or an attempt needs a private seam;
  - an outcome needs a new code;
  - HOST-01j's runs cannot be made script-only through the public slot;
  - a snapshot field the schema requires has no cited line (return it; ruling 2's point 4 lists the retrievals).
- **Size** (ruling point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `haiku.ts` / `haiku.test.ts` (from T101, with P4's fields) | 50 | 40 | 306 | 261 |
  | HOST-01h | 50 | 45 | 323 | 276 |
  | HOST-01i (the fourth attempt its own cell) | 65 | 50 | 391 | 334 |
  | HOST-01j (over `replayExchanges([])`, `adapter: "scripted"`) | 65 | 50 | 391 | 334 |
  | HOST-01t (the fixture clock) | 30 | 25 | 187 | 160 |
  | `perJobCells` (after the job, no route, no key, the per-job checks re-run) | 20 | 15 | 119 | 102 |
  | **Total** (re-priced after ruling 2 and review 2B) | 280 | 225 | 1,717 | 1,465 |

  - **Checkpoint:** after `haiku.ts`, HOST-01h and HOST-01i with their cases, measured; stop past 1,000. The named cut, which only the coordinator takes, moves HOST-01t (about 55 raw) to T101f.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-047 (`testkit`'s fakes), SD-082 (T35's pricing), SD-188 (through FIX.7), SD-169 and SD-185 (T100d). **Owned:** none of T101's; ADR-412 records this insert's decisions.
- **Paid execution:** none.
