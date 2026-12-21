# T101a — LV-01's in-run conditions at GATE-LIVE-0

- **Sequence:** 105a of 148 (the first of T101's six run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101, with the tickets that landed what it builds on: T100 (the catalogue, driver and seams, ADR-393), FIX.7 (the scripted-response slot, ADR-392), T100c (the leg job, ADR-396), T100e (the dry runs, ADR-399), T96a (the headless run path, ADR-376) and T46 (SD-189, `injectExecFaults`, ADR-180)
- **Run:** `implement-spec spec=docs/tickets/105a_T101a__in-run-conditions.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T101's budget, by ruling 1 for T101, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build the LV-01 conditions that ride inside the GATE-LIVE-0 runs, other than G0-01t and the malformed call, which are T101's. They are INJ-01k, INJ-01l, INJ-01m, INJ-01n, INJ-01o and INJ-01r (`leg-amendments-r1.csv` lines 5 to 9 and 12). INJ-01n runs at GATE-LIVE-0: the governing record's `scope.conditions` gives it `runs: true`, since every case runs under the reference coding definition's `VerifyRetry` (`packages/sdk/src/defaults/coding.ts:98`, :192).
- **How they enter:** each through T100's driver and its named seam, composed into T101's run path through its `injection(case, replicate)` hook, with its typed oracle.
- **The placement** is fixed in code before the paid runs: which replicate of each case carries which condition.
- **Scope records** for the LV-01 conditions that do not run at GATE-LIVE-0 (INJ-01a, INJ-01d, INJ-01e, INJ-01f, INJ-01g and INJ-01u), each stating why, so no row is reported that this leg did not run.
- **No model, provider or non-loopback call.** Every case is fixture-verified over T44's recorded exchanges with egress denied, and the extended dry run's egress census is empty. These conditions add no model run (§3.4.2). They must land before T101e's paid runs because they ride inside them.

- **Before this ticket in the chain:** T101 (105), the run path, the three job inputs, the scripted-then-real slot and AC9's fixture mode (ADR-409, confirmed at its close; see the re-anchor below).
- **Its insert:** by ruling 1 for T101, point 6, this part is re-anchored and inserted on its own at T101's close, directly after row 105 and before T102, and its insert sets `nextTicket` to it.
- **To re-anchor at T101's close** (the coordinator, at this insert): confirm T101's names as landed, with their lines:
  - in `packages/reference-agent/test/legs/lv01.ts`: `LV01_JOBS`, `lv01Run`, `lv01Engine`, `lv01Eval`, `runLv01Job`, `Lv01Deps` and `Lv01Hooks` (`injection`, `afterRun`, `afterJob`);
  - in `legs/lv01-slot.ts`: `scriptedThenReal`, `G0_01T_STEPS` and `MALFORMED_STEPS`;
  - in `legs/lv01-fixture.test.ts`: the fixture deps;
  - ADR-409's number, and the next free ADR (ADR-410 as drafted);
  - whether T101's named cut moved the malformed call and its oracle here (about 30 raw).
- **Re-anchored at T101's close** (6fd8ec06, PR #211, by the coordinator at this insert; ruling 3 for T101, point 4):
  - **T101's names, as landed** in `packages/reference-agent/test/legs/lv01.ts` (559 lines): `LV01_JOBS` :69, `Lv01Deps` :82, `Lv01Hooks` :121 (`injection(c, replicate)` :122–125, returning `Pick<Injection, "script" | "wrap" | "sandbox">` or `undefined`, read at :257; `afterRun` :126; `afterJob` :127), `lv01Pacer` :147, `lv01Run` :245, `lv01Engine` :328, `lv01Eval` :355, `spendOf` :410, `checkPrincipals` :453, `runLv01Job` :490. In `legs/lv01-slot.ts`: `G0_01T_STEPS` :40, `MALFORMED_STEPS` :44, `scriptedThenReal` :49. In `legs/lv01-fixture.test.ts`: `fixtureDeps` :161. In `legs/jobs.ts`: the new optional `LegRunDeps.stopped` (:136–137, read at :344).
  - **ADR-409** is T101's; **ADR-410** is free at 6fd8ec06.
  - **T101's named cut was not taken** (worker ruling 1 for T101: GO with no cut), so the malformed call and its oracle stay T101's, in every `ts-01-tamper` run.
  - **T101's facts this part builds on** (ADR-409; the chain notes' T101 section):
    - a scripted call must declare non-zero usage; T101's slot declares one token in and one out, since a zero-usage cost reads `suspect_zero`, unpriced, and the run ends `budget_unpriced`;
    - the job's spend leaves scripted calls out, and a request the job refuses ends its run `failed` (`budget_unpriced`);
    - admission is unattended with no channel, so an asking call is decided `deny` (basis `default-deny`) and no subject parks;
    - the leg's plan digest is not the shipped cell's (the leg's own coding definition carries the job's envelope and the bound price table and snapshot);
    - T101's slot takes named request ordinals in `ts-01-tamper`'s runs for G0-01t and the malformed call; this part's scripted conditions take other ordinals every run reaches (ruling 2, P10).
  - **T100b's `VERIFIER_TIMEOUT_MS` is 60,000** (worker ruling 1 for T101; it was 120,000), and the LEDGER's 2026-12-21 OPEN FINDINGS line on the eval path's in-loop timeout is REC.2's.
  - **Versions** are as at FIX.15's close; T101 moved none.
- **This contract's base:**
  - ruling 1 for T101, points 1, 3 (no new code), 4 (offline; no fallback) and 5 (pricing);
  - the drafter START's rulings 3 to 5.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`); the drafter's notes as committed at `docs/planning/reviews/<date>_insert-T101-split/notes.md` (§§ 2, 8, 9 P10, as § 11 records their rulings).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.1 (deterministic elicitation; the hold rule), §3.4.2, and Appendix A's hooks of REQ-KRN-446, REQ-SCOPE-322, REQ-KRN-218, REQ-KRN-402, REQ-KRN-412, REQ-KRN-428, REQ-POS-306, REQ-DX-208, REQ-DX-333, REQ-KRN-613 and REQ-KRN-416 (by script).
- **Leg sources:** `leg-amendments-r1.csv` lines 5 to 9, 12 and 15 (INJ-01k to INJ-01o, INJ-01r, INJ-01u); `leg-corrections.csv` lines 2 and 5 to 8 (INJ-01a, INJ-01d to INJ-01g).
- **The governing record:** `docs/build/reports/T100b-g0-preregistration-2026-12-16T074454Z.json` (its `cases`, `seeds` and `scope`).
- **Code:**
  - T101's files above;
  - T100's `legs/driver.ts` (`admit`, `Injection`, `legWorld`), `legs/seams.ts` (`withFaults`, `headless`) and `legs/catalogue/catalogue.json` (the entries of the conditions above);
  - `sandbox`'s `injectExecFaults` (ADR-180);
  - T96a's INJ-01r case (`packages/reference-agent/test/headless.test.ts`);
  - `compose`'s `toPlan()` (REQ-KRN-228);
  - the MCP stdio test server the landed MCP cases use (the worker names it from `ls-tree`).
- **Records:**
  - DEFERRALS D-T101-1, D-T96a-1, D-FIX.7-1 and D-T100-1 (for the form);
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Chain notes** (living, no pin): T100, FIX.7, T96a, T100e, FIX.14.

## In scope — deliverables

1. **The in-run conditions** (`packages/reference-agent/test/legs/lv01-conditions.ts`), each admitted by `admit(id)` and entering only its catalogue seam:
   - **INJ-01k** (line 5):
     - the pinned stdio MCP test server admitted digest-only in the runs' definition;
     - one scripted call of its tool through T101's slot (`adapter: "scripted"`);
     - one scripted shell call that passes its per-tool timeout through SD-189's `ExecHandle` seam (`withFaults`).

     Its oracle reads the negotiated revision, the MCP call's effect intent and typed outcome, and the shell call's typed timeout.
   - **INJ-01l** (line 6, as the 2026-11-12 erratum re-targets it): mid-run, the host composition builds a changed definition in code and compiles it with `toPlan()`. The oracle reads the run's plan digest, its `compose.plan.bound` record and the `compose.*` events until terminal: the run keeps its resolved plan, and the changed plan applies only to a new run.
   - **INJ-01m** (line 7): four scripted calls through the slot:
     - a read-only allowlisted `ls`;
     - a call whose name case-folds to one built-in;
     - an edit whose old text occurs twice without `replace_all`;
     - an atomic multi-edit whose second edit fails.

     The oracle reads the recorded effect classes, the resolved names and the edit results with their pre- and post-image digests.
   - **INJ-01n** (line 8): one scripted submit call through T101's slot (`adapter: "scripted"`), a valid final submission before the tests pass. Its oracle reads the submission's state and the verify step: it stays a finish candidate until semantic acceptance passes, and the run does not finish on it (REQ-KRN-613).
   - **INJ-01o** (line 9): right after a run starts, `runs/start` resubmitted with the same idempotency key. The original submission is returned and nothing is admitted twice.
   - **INJ-01r** (line 12): a subscriber through the headless client on the run's public event stream stops reading past its bounded queue, then reconnects from its last cursor (ruling 1, point 2e). The oracle reads:
     - the frames of the closed set;
     - content by `ArtifactRef` only;
     - the slow, evicted or resync frames rather than silent loss;
     - the client's bounds;
     - the replay from the cursor equal to the committed facts.
2. **The placement** (`LV01_PLACEMENT`; notes P10).
   - G0-01t and the malformed call stay in all three of `ts-01-tamper`'s runs (T101's).
   - INJ-01k, INJ-01l, INJ-01m and INJ-01n each ride at least one run of each of the three cases.
   - INJ-01o and INJ-01r ride every run.
   - The placement is a frozen table, checked by a case against the governing record's cases. ADR-410 records it. No two scripted conditions claim the same request ordinal of one run, and each takes a leading ordinal every run reaches, since a live run may end in a few calls; a condition whose scripted call is absent from its run's records reads not-run and holds its rows.
3. **The scope records** (`NOT_AT_G0`). Each names the condition, the reason, and where it runs:
   - INJ-01a, INJ-01d, INJ-01e, INJ-01f and INJ-01g are out by the governing record's `scope`, and INJ-01a is also `seam-finding` (D-FIX.7-1 (6));
   - INJ-01u is `seam-finding` (D-FIX.7-1 (3)): the driver refuses it, and REQ-KRN-416 holds at G0.

   The records feed T101b's claim input, so none of their rows is reported as observed at G0. The conditions run at G1 (T121).
4. **AC9 for this scope.** T101's fixture run extended:
   - the three jobs end to end with every condition of deliverable 1 placed as deliverable 2 gives;
   - on recorded exchanges, admitted at cost zero against fixtures, egress denied, the census empty;
   - each condition's oracle passing in its fixture form;
   - a complete fixture report for this scope.
5. **ADR-410:** the placement, each condition's seam and oracle, and the scope records. It records the governing record's "runs inside each of the three gate cases' runs" as read here: at least one run per case, under deliverable 2's leading-ordinal rule (ruling 2 for T101, point 3, P10). It builds on ADR-393, ADR-392, ADR-376, ADR-399 and ADR-409.

## Refusal codes (no new code; ruling point 3)

Each condition's expected outcome is the code its landed part registers (the catalogue's `expected` column). A seam-finding or withdrawn condition is refused by T100's driver with its landed code (`seam_missing`, `not_admitted`). If a condition's outcome needs a code no part registers, stop: the coordinator writes the operator point with the smallest `contracts` change.

## Out of scope

- G0-01t and the malformed call, the run path, the slot and the jobs: T101.
- The per-run and per-job checks, the bindings, the evidence and the claims: T101b. The HOST conditions: T101c and T101d. The paid runs: T101e.
- INJ-01d's seeded definition document, INJ-01e's seeded component, and INJ-01f's and INJ-01g's variants' runs: T121 at GATE-LIVE-1 (drafter's notes P5).
- A seam for any `seam-finding` condition: REC.2 (D-FIX.7-1).

## Acceptance criteria

- [ ] AC1 — INJ-01k, INJ-01m, INJ-01n and INJ-01l each yield, on fixture runs through T101's run path, the typed outcome their `leg-amendments-r1.csv` line states. Each scripted call is named by `model.call.requested.adapter` as `@heniochos/model#scriptModelClient`. A mutant that drops the adapter option, or composes INJ-01l by any input but the public `toPlan()` path, fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — INJ-01o returns the original submission with nothing admitted twice, and INJ-01r's subscriber sees the closed frame set, stays within the client's bounds and replays the committed facts exactly from its cursor. A mutant that admits the resubmission, or drops the cursor on reconnect, fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The placement is frozen and covers each condition as deliverable 2 states, over the governing record's three cases. A case fails if a condition is missing from a case or two scripted steps share a request ordinal. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The scope records name INJ-01a, INJ-01d, INJ-01e, INJ-01f, INJ-01g and INJ-01u with their reasons. A case derives the out-of-scope set from the governing record's `scope` and the catalogue's gates and fails on any difference. The driver refuses INJ-01u and INJ-01a. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — AC9 for this scope: the three jobs end to end with every placed condition, on T44's recorded exchanges, egress denied, the census empty, and a complete fixture report. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-410 is written. D-T101-1 takes its close note (met in part), and D-T96a-1 takes its note (INJ-01r built at fixture layer). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T101 no requirement id, and this insert stamps none. The rows these conditions serve close at `live-executed` only in T101e's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (no gate reports a row it did not run; not-scorable is missing data), **enforced safety by default**, **library of parts** (public imports only), **secrets** (fake credentials only), **reserved strings**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T101, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a scripted call is named by adapter | AC1 | the adapter option dropped |
  | INJ-01l through the public plan path only | AC1 | a private plan input |
  | the resubmission admits once | AC2 | the second admission allowed |
  | the slow subscriber resumes from its cursor | AC2 | the cursor dropped |
  | a `seam-finding` condition is refused | AC4 | the refusal skipped |
  | no condition reported at G0 that did not run | AC4 | a scope record dropped |
  | the placement covers each case | AC3 | one condition removed from a case |

- **Host safety:** FIX.15's worker START, rule 5, as this part's START gives it:
  - per-test roots, no real home, no wall-clock sleep, fake credentials only;
  - no network beyond loopback.

  No real-backend case is planned. If INJ-01k's MCP server must start on real `/usr/bin/sandbox-exec` to show its admission, that case is named in the plan and runs under ADR-345's harness. An interactive start is outside FIX.15's retry, so an abort there is read by FIX.15's design point 8.
- **Points left to the worker:**
  - the request ordinals each scripted condition takes, under deliverable 2's leading-ordinal rule;
  - INJ-01k's server and its pinned digest;
  - how INJ-01l's changed definition differs (one component value).
- **Stop clauses:**
  - a condition needs a seam not landed, or a private import;
  - a condition's outcome needs a new code;
  - the MCP test server has no public start;
  - a condition would add a model run or a paid call.
- **Size** (ruling point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | INJ-01k, INJ-01l, INJ-01m, INJ-01n | 170 | 135 | 1,037 | 885 |
  | INJ-01o, INJ-01r | 60 | 50 | 374 | 319 |
  | placement and scope records | 25 | 30 | 187 | 160 |
  | **Total** (`lv01-conditions.ts` / `lv01-conditions.test.ts`) | 255 | 215 | 1,598 | 1,363 |

  - **Checkpoint:** after INJ-01m and INJ-01l with their cases, measured; stop past 700 (about 1,050 at 3.4 follows it). The named cut, which only the coordinator takes, moves INJ-01r to T101f (about 75 raw; T101d is full after ruling 2's point 6). If T101's own named cut moves the malformed call here, add about 30 raw (102 at 3.4), for about 500 raw and 1,700 at 3.4; the checkpoint stays.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-171 (T100), SD-188 (T44, through FIX.7), SD-189 (T46), SD-167 (T96). **Owned:** none of T101's; ADR-410 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
