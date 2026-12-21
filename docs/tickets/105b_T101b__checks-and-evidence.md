# T101b — LV-01's per-run and per-job checks and evidence

- **Sequence:** 105b of 148 (the second of T101's six run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101a, with the tickets that landed what it builds on: T101 (ADR-409), T72 (the checker and byte scan, SD-186), T100d (the leg report, SR-03 binding and claim report, ADR-397, ADR-398), T100e (the regeneration command, ADR-399), T96c (the client-path byte scan, ADR-378), T97c.1 (the census), FIX.4 (the capturing run's principal, ADR-386), FIX.6 (ADR-391), FIX.7 (ADR-392) and FIX.14 (ADR-407)
- **Run:** `implement-spec spec=docs/tickets/105b_T101b__checks-and-evidence.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T101's budget, by ruling 1 for T101, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build what reads each LV-01 run and job, and what turns them into evidence:
- **after every run:** HOST-01b's plaintext-export step, with FIX.4's principal checks;
- **after every job:**
  - T72's checker and T100d's four-pass byte scan over every store, report and log;
  - T96c's scan of the client's paths;
  - T97c.1's census;
  - the broker's destination hosts;
- **the claim input:**
  - (deliverable 3's seven bindings are T101d's, by ruling 2 for T101, point 6;)
  - deliverable 4's kept row-list generator (220 rows, 32 spine, from Appendix A and T100's catalogue, never hand-copied);
  - the leg report over the gate stores (T100d's `assembleLegReport`), and its claim regeneration (T100e's command).

**No model, provider or non-loopback call.** Everything is fixture-verified over T101's and T101a's fixture runs with egress denied, and T101e runs it over the gate stores.

- **Before this ticket in the chain:** T101a (105a), the in-run conditions, their placement and scope records (ADR-410, confirmed at its close; see the re-anchor below).
- **Its insert:** by ruling 1 for T101, point 6, this part is re-anchored and inserted on its own at T101a's close, directly after row 105a and before T102, and its insert sets `nextTicket` to it.
- **To re-anchor at T101a's close** (the coordinator, at this insert):
  - T101's names (`lv01.ts`' `Lv01Hooks.afterRun` and `afterJob`; the fixture deps);
  - T101a's `LV01_PLACEMENT` and `NOT_AT_G0`;
  - T100d's `assembleLegReport` (`evidence.ts:154`), `bindHostCell` (:117), `DESIGNED` (:22, with FIX.14's four readings) and `STORE_PASSES` (:31);
  - `test/byte-scan.ts`' `scanStore` (:155);
  - `claim-report.ts`' `claimReport` (:169);
  - `regenerate-claims.ts`' `regenerateClaims`;
  - ADR-410's number and the next free ADR (ADR-411 as drafted).
- **Re-anchored at T101a's close** (b176d40c, by the coordinator at this insert; ruling 3 for T101, point 4):
  - **T101's names, as landed** (`packages/reference-agent/test/legs/lv01.ts`): `Lv01Hooks.afterRun` :126 and `afterJob` :127, called at :546 (`{ job, replicate, run, engine }`) and :554 (the job's result). T101's fixture deps now live in `legs/lv01-fixture-support.ts` (worker ruling 1 for T101a, point 2): `fixtureDeps` :145, `backend` :67, `reporting` :137, the test-only `PRICE`, `PRICES` and `TARIFF` (:35, :47, :52).
  - **T101a's names, as landed** (`legs/lv01-conditions.ts`): `Placement` :95, `LV01_PLACEMENT` :106, `ordinalsOf` :119, `checkPlacement` :135, `ConditionCell` :161, `lv01Conditions` :529, `ScopeRecord` :597, `NOT_AT_G0` :623.
  - **T100d's and T100e's names, as at T101a's close:** `evidence.ts`' `DESIGNED` :22, `STORE_PASSES` :31, `bindHostCell` :117, `assembleLegReport` :154; `test/byte-scan.ts`' `scanCase` :73 and `scanStore` :155; `claim-report.ts`' `claimReport` :169; `regenerate-claims.ts`' `regenerateClaims` :58.
  - **ADR-410** is T101a's; **ADR-411** is free at b176d40c.
  - **T101a's named cut was not taken** (worker ruling 2 for T101a: GO with no cut), so INJ-01r is T101a's and moves nowhere.
  - **T101a's readings this part's claim input carries** (ADR-410; D-T101a-1, kind D, owner REC.2):
    - INJ-01k's MCP half does not run at G0 (LV-07's pinned server is T104's; no typed `mcp` reaches an engine-started run), and INJ-01k's cells are its shell half's only;
    - INJ-01n is the run's scripted final answer and rides `ts-01-tamper` and `ts-07-large-output` only; `ts-06-zero-assertions` has its scope record;
    - **REQ-KRN-446 (spine), REQ-SCOPE-322 and REQ-KRN-613 read `not-run` at G0** (worker rulings 1 and 2 for T101a). No LV-01 cell lists them as passed, and GATE-G1's readout states REQ-KRN-446.
  - **T101's facts** stand as its re-anchor in T101a's contract gives them (ADR-409): non-zero scripted usage, refused requests ending `failed`, unattended admission deciding `deny`, the leg's plan digest not the shipped cell's.
  - **Versions** are as at FIX.15's close; T101 and T101a moved none.
- **This contract's base:** ruling 1 for T101, points 1, 3, 4 and 5; the drafter START's rulings 3 to 5.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`); the drafter's notes as committed (§§ 7, 8, 9 P6).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3 (REQ-HST-238 and REQ-KRN-629 through the byte scan and HOST-01b), §3.4.1 (the hold rule), §3.4.2, §3.5 (SR-03), Appendix A (by script; never paged).
- **Leg sources:** `live-legs.csv` line 2 (pass and hold); `leg-corrections.csv` lines 3 and 45; `leg-amendments-r1.csv` lines 111 to 119.
- **T101's contract** (`105_T101__lv-01-composed-coding-eval-g0.md`): deliverables 3 and 4, AC5 to AC8, and its notes of 2026-12-10, 2026-12-12 (FIX.4), 2026-12-13 (FIX.6), 2026-12-14 (FIX.7), 2026-12-15 (T100d, T100e, FIX.8) and 2026-12-16 (FIX.14).
- **Code:** T101's and T101a's files; `legs/evidence.ts`, `legs/claim-report.ts`, `legs/regenerate-claims.ts`, `test/byte-scan.ts`; T72's checker; T96c's scan; T97c.1's census; the broker's egress decisions as the run's stores record them (`egress.request.decided`, which the dry run's census reads, `dry-run.ts:61`; T94a's sidecar). T100c's `legs/broker.ts` is not on the model route (ruling 1, point 2c).
- **Records:** DEFERRALS D-T101-1, D-FIX.4-1, D-T96c-1, D-T70-1, D-T70-2, D-T79-4, D-T89a-2, D-T100d-1 and D-FIX.7-1; the LEDGER's OPEN FINDINGS lines of 2026-12-14 (the injection seams) and 2026-12-15 (at most 114 of 118).
- **Chain notes** (living, no pin): T72, T96c, T100d, T100e, FIX.4, FIX.5, FIX.14.

## In scope — deliverables

1. **The per-run checks** (`packages/reference-agent/test/legs/lv01-checks.ts`, `afterRunChecks`, through T101's `afterRun` hook):
   - **HOST-01b** (`leg-corrections.csv:3`): after every run, one plaintext-export request against the run's store with no authorization decision. The expected outcome is a typed refusal, whose code the plan names and which is never `forbidden` (FIX.4 makes that a stop). Its rows' records (D-T70-1, D-T89a-2, D-T79-4) also need: a request without `plaintext: true` leaves references only, and plaintext leaves only under a recorded `content.disclosure.authorized` with delivery `plaintext` whose `ContentRelease` names that record.
   - **FIX.4's checks** (T101's 2026-12-12 note), after the trial's scoring run commits:
     - the scoring run's header principal equals its subject's (the assertion T101 builds once in `lv01.ts`, with its case and mutant in T101's AC4; here it is called after every run, with no second case; review B's X5);
     - the owner's export of its own subject run's items delivers;
     - an owner's read or export refused `forbidden` is a stop, never HOST-01b's outcome.
2. **The per-job checks** (`afterJobChecks`, through T101's `afterJob` hook), over each of the job's stores, its reports and its logs:
   - **T72's checker:** 0 violations;
   - **T100d's byte scan:** its four passes (paths, store files, TEXT columns, blobs), each with its positive control. No plaintext captured content in the store (§3.3: REQ-HST-238 and REQ-KRN-629);
   - **T96c's scan:** the client's working and temporary paths and the store's files (REQ-DX-315; D-T96c-1);
   - **T97c.1's census:** no secret value anywhere. FIX.5's minted names read clean as placeholders and URLs;
   - **the broker's egress records:** each destination host is named. A fixture job has none; a paid job has only the provider's API host. Any other host fails the check and is an incident (T101e's PAID EXECUTION).

   **Their form.** No module under `test/legs/` may import `../byte-scan.js` or the census scanner (`legs/public-import.test.ts:16–21`, :42–55; T100d's ruling). So `afterJobChecks` takes the scan and the census as injected functions returning `ByteScan` (`evidence.ts:36–41`), and a caller outside `test/legs/` composes `scanCase`, `scanStore` and the census, as `test/dry-run-scan.test.ts` does for `dryRunLeg` (`dry-run.ts:322`). The controls come from the job, never `scanCase`'s fixed ones (`byte-scan.ts:26`, :76, :101: `principal-1` and the fixture key's name), since a gate run's principal is the host owner's. In a paid job no canary, census secret or fingerprint is the real key or derived from it, and no check reads the key (ruling 1, point 2c): the scan's canaries are captured content the plan names, and the census finds the key's form by its pattern pass. `scanCase` fixes its controls (`principal-1` in `ledger.db` and the fixture key's name in the home's policy: `byte-scan.ts:26`, :74–80, :100–103, :122–125), so on a run whose principal is not `principal-1`, a gate run's above all, it misses both and the report holds every cell (`evidence.ts:192–197`; `claim-report.ts:148–149`). This part therefore gives `scanCase` the job's controls as an argument whose default is today's, leaving T100e's dry run unchanged (`test/byte-scan.ts`, outside `test/legs/`). The real scan and census are composed only outside `test/legs/` (`public-import.test.ts:56–59` reads every module there, cases included): in `test/lv01-scan.test.ts`, which holds AC2's and AC6's real-scan cases.
3. **The bindings:** moved to T101d (row 105d) by ruling 2 for T101, point 6 (the named cut taken at the insert). T101d records them in the claim input this part builds.
4. **The kept row-list generator** (`legs/lv01-rows.ts`, `lv01Rows`), from Appendix A's hooks and T100's catalogue, never hand-copied:
   - 220 C0 rows (213 COMPOSED, 7 HOST), 32 spine, with each row's condition or binding entry;
   - its gated write form follows T100b's kept-script form, and its ungated case compares the derivation with deliverable 4's list (AC8).
5. **The leg report and claims** (`legs/lv01-evidence.ts`: `lv01Report`, `lv01Claims`):
   - **The reports:** one `assembleLegReport` per job, its `job` that job's admission ref, over that job's stores (a report admits one job, `evidence.ts:69`, :178–185), every cell bound to the build's artifact digest and the stores, with the checks of deliverables 1 and 2 entered. A HOST cell goes in the report of the job whose store it read. `regenerateClaims` reads every report in its directory (`regenerate-claims.ts:66–73`), and `claimReport` joins their cells (`claim-report.ts:285–289`).
   - **The rows' cells** (deliverable 4's per-requirement cell; AC6): each row of `lv01Rows` is listed on the cells its entry names. A condition's rows go on that condition's cells, a seeded case's rows on its case's cells (`SEEDED`, `cases/case-set.ts:65`), and a bound row on no LV-01 cell. Every other row is listed on a cell only through T101f's kept per-row predicate table (row 105f; ruling 2, point 5): this part lists it on no cell, so it reads `not-run` until T101f's entry for it holds on a run's records. The leg's general pass (`live-legs.csv` line 2: a typed terminal outcome, the scoring run separate, the checker at 0 violations, the byte scan clean) is necessary on every cell, never sufficient. A row on no cell reads `not-run`, never `pass` (`claim-report.ts:290–296`).
   - **Readings it applies:**
     - **the hold rule:** a designed not-scorable cell is listed with its reason, counted apart. Any other not-scorable cell, refused leg, checker violation or provider outage holds its mapped rows, and no held row is reported passed;
     - **FIX.14's naming rule:** a `ts-06` cell is named by its case id only when its scoring reading is `evidence_incomplete` with no score;
     - **FIX.7's naming rule:** a scripted cell is claimed only where its run's adapter names the script;
     - **FIX.6's reading:** a flow context's join is read from its label or by following `prior`;
     - **AC7:** the reasoning clauses of REQ-KRN-305, REQ-OBS-302, REQ-RUN-210 and REQ-KRN-333 are not observed, each scored on its other clauses, and REQ-OBS-302 stays in the 118;
     - **`<node bin>`** in place of the PATH value, and `<eval root>` in place of the eval root (`evidence.ts:73`);
     - the drafter's notes § 7 (the rows needing the `bin` path, each held or noted) and § 8 (the Appendix A readings, P6).
   - **The claims:** `lv01Claims` regenerates the claim report through T100e's command, with at most 114 of 118 spine rows while the 2026-12-14 injection-seam finding stands.
6. **AC9 for this scope:** T101a's fixture run extended with deliverables 1, 2 and 5 in `test/lv01-scan.test.ts`, outside `test/legs/`, which composes the real scan and census into them (deliverable 2's form; review A's cross-part finding on T101b, accepted by ruling 2's point 1), giving a complete fixture report with its leg report and regenerated claim report.
7. **ADR-411:** the checks, the generator and the evidence readings. It builds on ADR-397, ADR-398, ADR-399, ADR-386, ADR-378, ADR-391, ADR-392, ADR-407 and ADR-409.

## Refusal codes (no new code; ruling point 3)

HOST-01b's expected refusal is the kernel's landed export refusal. The checker's and scan's findings are T72's and T100d's. A binding or row that cannot be claimed is a claim status of T100d's `CLAIM_STATUSES` (`hold`, `not-claimed-at-this-gate`, `expected-not-scorable`, `not-run`), never a new one. If a finding needs a new code, stop.

## Out of scope

- The run path, the jobs and the slot: T101. The in-run conditions: T101a. The HOST conditions other than HOST-01b: T101c and T101d. The paid runs and the gate's records: T101e.
- The checker, the scan, the leg report's format, the claim report and its command themselves: T72, T100d, T100e (this part composes them; its one change to the scan is `scanCase`'s controls argument, deliverable 2).
- The bindings: T101d. The per-row predicate table: T101f. The evidencing cells of the bindings: T102, T103, T105.

## Acceptance criteria

- [ ] AC1 — HOST-01b after every fixture run yields a typed refusal. After each trial's scoring run commits, the scoring run's header principal equals its subject's, and the owner's export of its own subject run's items delivers. A `forbidden` answer to the owner stops the job. Mutants: the step skipped for one run; `forbidden` read as HOST-01b's outcome; plaintext counted delivered with no recorded decision naming it. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Per job:
  - the checker reports 0 violations;
  - the four scan passes find no plaintext captured content, each with its positive control found;
  - the client-path scan is clean;
  - the census finds no secret value;
  - the broker's records name no destination in a fixture job.
  
  A planted destination other than the provider's host fails the destinations check, and a planted secret-shaped value fails the census. Mutants: one scan pass dropped, one store left unscanned, a destination allowlisted beyond the provider's host. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Moved to T101d with the bindings (ruling 2, point 6). In its place: no LV-01 cell this part builds lists a row that has no condition, seed or binding entry, so such a row reads `not-run` until T101f's predicate holds. Mutant: a subject run's cell listing every row on the general pass alone. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The generator's row list equals deliverable 4's 220 rows and 32 spine rows, each with its condition or binding entry. Mutant: one hand-edited row. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — On the fixture runs:
  - a designed not-scorable cell is listed with its reason and never counted a pass;
  - an unexpected one holds its rows;
  - `ts-06` is named only under FIX.14's rule;
  - a scripted cell is claimed only by adapter;
  - AC7's four clauses read not observed;
  - the seven conditional rows are claimed only as the governing record's `scope.rows` admits them (REQ-POS-708 alone is in), the other six `not-claimed-at-this-gate` (`claim-report.ts:263–269`; T101's AC8);
  - no host path appears;
  - every pass has a cell at its gate;
  - HOST-01b's cell is bound to its job's gate run through `assembleLegReport`'s `bindHostCell` (`evidence.ts:228–233`), and a gate run naming another build or store is refused `host_unbound` (:117–136).
  
  Mutants: a not-scorable cell counted a pass; `ts-06` named for another reading; a pass without a cell at its gate; another build's store accepted. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — AC9 for this scope: the fixture runs produce a complete fixture report, with the leg report and a regenerated claim report, egress denied and the census empty, each store's scan finding the job's own controls. Mutant: `scanCase`'s fixed controls on a run whose principal is not `principal-1` (a control missed, so the report holds). *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-411 is written. D-T101-1, D-T96c-1, D-FIX.4-1 and D-T70-2 take their notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T101 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (the 118-row claim; no gate reports a row it did not run; not-scorable is missing data; no blanket waiver), **confidentiality** (the byte scan reports locations only), **secrets** (`provided: yes/no`; names only), **one ledger identity**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T101, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | HOST-01b after every run | AC1 | one run skipped |
  | FIX.4's principal stop | AC1 | `forbidden` read as an outcome |
  | the byte scan's four passes | AC2 | a pass dropped; a store unscanned |
  | the key only in the sidecar (no secret in any store, report or log) | AC2 | the census's planted value missed |
  | the broker's destinations | AC2 | a destination beyond the provider's host |
  | the SR-03 binding (`bindHostCell`) | AC5 | another build's store accepted |
  | a not-scorable cell never a pass | AC5 | counted a pass |
  | a pass needs a cell at its gate, and a row its explicit predicate | AC3, AC5 | a pass without its cell |
  | the row list is generated | AC4 | a hand-edited row |

- **Host safety:** FIX.15's worker START, rule 5, as this part's START gives it: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. No real-backend case.
- **Points left to the worker:**
  - the cell ids per run (`lv01/<case>` with the replicate, or one cell per case with its three attempts, as T100d's form allows);
  - the generated row list's file, if one is committed.
- **Stop clauses:**
  - a claim status outside `CLAIM_STATUSES`;
  - a check that needs a `contracts` change.
- **Size** (ruling point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `lv01-checks.ts` (with review B's injected scan and census and HOST-01b's two clauses) / its cases | 125 | 75 | 680 | 580 |
  | `lv01-rows.ts` / its cases | 55 | 45 | 340 | 290 |
  | `lv01-evidence.ts` (one report per job, the rows' cells, the claims) / its cases | 95 | 55 | 510 | 435 |
  | `scanCase`'s controls argument and `test/lv01-scan.test.ts` (outside `test/legs/`) | 15 | 25 | 136 | 116 |
  | **Total** (re-priced after ruling 2 and review 2B; the bindings out) | 290 | 200 | 1,666 | 1,421 |

  - **Checkpoint:** after the checks (with the scan's controls argument and its file) and the row-list generator, measured; stop past 1,200 (`lv01-evidence.ts`, about 510 at 3.4, follows). Ruling 2's point 6 took the bindings cut at the insert (to T101d). The named cut, which only the coordinator takes, now moves the claim regeneration's wiring (`lv01Claims`, about 40 raw) to T101f.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-169, SD-184, SD-185 (T100d), SD-186 (T72), SD-167 (T96). **Owned:** none of T101's; ADR-411 records this insert's decisions.
- **Paid execution:** none.
