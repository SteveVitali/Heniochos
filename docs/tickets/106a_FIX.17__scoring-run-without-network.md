# FIX.17 — The scoring run's verifier placement without a network

- **Sequence:** 106a of 148 (fix 17) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T102a, with the tickets that landed what it changes: T91 (the verifier's separate placement with network `none`, ADR-290 decision 3), T94i (the composed eval path and its scoring run, ADR-313 decision 8), T49 (`authority`'s `createAuthority`, compile, enforceability check and broker issue, ADR-186 and ADR-187), T64a (the kernel's authority and sandbox wiring), FIX.13 (a network grant on the fixture backend, ADR-406), T101 (the LV-01 run path, ADR-409), T102 (LV-03's run path and probe world, ADR-423) and T102a (LV-03's probes and their fixture job, ADR-424)
- **Run:** `implement-spec spec=docs/tickets/106a_FIX.17__scoring-run-without-network.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (T102's budget, by ruling 1 for T102, point 1; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.17 is a fix at chain row 106a, directly after T102a and before T102b, so before every later LV-03 part and its paid runs (T102g).

**What it fixes.** On a host whose user or operator layer grants a network permission (`net.fetch` or `net.connect`), an eval's scoring run is refused at admission, so no trial is scored:
- a user-layer grant is bound into every run of the host, the scoring run included (`authority`'s `policy.ts:760–780`);
- `authority`'s compile makes each `net.fetch` or `net.connect` grant a tunnel destination of every `exec` placement (`compile.ts:256–277`), the scoring run's `evals-verifier` placement included, and raises `unenforceable_bound` (rule `broker`) for a networked placement when no broker endpoint is configured (`compile.ts:365–373`); `authority`'s `test/compile.test.ts:235–241` pins that issue;
- the scoring run has no broker (`sdk`'s `defaults/eval-scorer.ts:254–270`: its config is the host's, built with no broker endpoint, `reference-agent`'s `src/engine.ts:314–318`), so the issue refuses its admission (`enforce.ts:93`, through `admit.ts:761` and `run-admission.ts:227–231`); the scorer answers `unavailable("verifier_admission_refused: unenforceable_bound")` (`eval-scorer.ts:293–294`), reported `scoring_run_refused` with its cause hidden (`evals`' `scoring.ts:222–228`);
- the eval's runner stops at trial 1's scoring, so a K > 1 job's later replicates never start.

LV-03's probe world grants `net.fetch` of the loopback literal (`reference-agent`'s `test/legs/lv03-world.ts:113`, through `Lv01Deps.grants`), so every LV-03 run meets it, at fixture and on the real backend alike (the issue is raised at compile, before any probe). LV-01's paid runs did not: their user layer holds no network grant.

**The fix:** the scoring run's verifier placement compiles with no network, whatever the host's layers grant. The verifier already records `network: "none"` (`evals`' `scoring.ts:251`), and the spec gives the verifier phase no network unless a case's `public` network is granted per phase (REQ-EVAL-303, deferred to round 2, which this fix neither stamps nor narrows; ADR-290 decision 3), so the scoring run of REQ-EVAL-117, REQ-EVAL-306 and REQ-EVAL-532 is no longer refused under a host network grant. Nothing else changes: every other placement's network, the broker issue for a networked placement, the grant-level broker-hop check and the subject's own broker are as they were.

**How it was found and routed.** T102a's worker found that a K > 1 LV-03 job registered only its first subject run, and its eval's report was refused `scoring_run_refused` (T102a's run ledger; the LEDGER's OPEN FINDINGS line at T102a's close, owner FIX.17). The coordinator's diagnosis read the cause from code (`docs/planning/work/BUILD/returns/K2-diagnosis-return-1.md`, SHA256 80846fdd573656552db97d515504e4ed112785c009b91a7bc07071f1a6902a4e; a gitignored work file) and its probes at T102a's close (`K2-diagnosis-return-2.md`, SHA256 cb91446f7224586c93d707447cb1407d13b20c69a2a19cbbffa09a45eaf00808) confirm it; without that confirmation this contract is not inserted. Worker rulings 1 and 2 for T102a routed it here.

- **Before this ticket in the chain:** T102a (106a), LV-03's probes (ADR-424).
- **Its insert:** at T102a's close, directly after row `106a` (T102a's) and before row `107`; its insert sets `nextTicket` to it. T102b is inserted at this fix's close.
- **To re-anchor at its insert** (the coordinator): confirm at the tip it is dispatched on:
  - `authority`: `PlacementInput` (`compile.ts:43–51`), `egressFor` (:219–323, the `exec` branch at :256–277), the broker issue (:365–373), `test/compile.test.ts:235–241`; `policy.ts:760–780`; `enforce.ts:93`; `admit.ts:761`;
  - `sdk`: `defaults/eval-scorer.ts` (the verifier's `runAdmission` at :254–270, `withMount` at :266, the refusal at :293–294), `defaults/run-admission.ts:227–231`, `defaults/eval-path.ts:542–547` and `defaults/composed-run.ts:945`;
  - `evals`: `scoring.ts:222–228` and :251;
  - `reference-agent`: `src/engine.ts:314–318`; `test/legs/lv01.ts` (`lv01Pacer` :175 and its `open` :251–258; `spendOf` :509–512; `runLv01Job` :590); `test/legs/lv03-world.ts:113`; T102's AC5 case (`test/legs/lv03.test.ts:342–391`) and T102a's fixture job as landed;
  - return 2's readings: probe c's 120 s hang (K = 2, the grants and no preset; `j2diag-run.txt`) re-run with the diff applied; and T102a's AC4 fixture run of job 2 read for its K: at K = 4 this fix starts its runs 2 to 4, which is this contract's to absorb or a stop;
  - the versions (`authority` 0.13.0, `sdk` 0.20.0 at c8c0fd4e) and the next free ADR.
- **Re-anchored at T102a's close** (7b2e1b94, by the coordinator at this insert). T102a changed only `reference-agent` test files, so every package line cited above holds at 7b2e1b94 as at c8c0fd4e; what moved or was learned:
  - **The diagnosis's probes confirm the cause** (its return 2, `K2-diagnosis-return-2.md`, SHA256 cb91446f7224586c93d707447cb1407d13b20c69a2a19cbbffa09a45eaf00808; at 7b2e1b94, offline, at fixture). Unfixed: job j1 at K = 1 runs one run and its report is refused `scoring_run_refused` ("the scoring run was not opened: unavailable", `["open"]`); T101's path at K = 2 with the `net.fetch` grant alone does the same, so the grant alone suffices; LV-03's full request at K = 2 without that grant runs and scores both trials, so the grant is necessary; job j2 at K = 4 reads `completed` with 4 steps and 1 run. In every refused case the verifier was probed with network `none` and no scoring run was committed (a refusal at compile, before the header).
  - **With the diagnosis's diff applied** (rebased to 7b2e1b94: `docs/planning/work/BUILD/diagnoses/K2-broker/FIX.17-K2-7b2e1b94.diff`, SHA256 94a4c36d91509f06a3d5f0cc21e9bf98e2f98f5fe1e69ad9714785371e086c50, a gitignored work file; an input, not a binding form): `lv03.test.ts` 6/6 (the stricter AC5 and a K = 2 case), `authority`'s `compile.test.ts` 20/20, `sdk`'s `eval-path.test.ts` 6/6, `lv01-fixture.test.ts` 10/10 and `lv03-probes.test.ts` 9/9 pass. **Job j2 at K = 4 runs 4 runs and 4 trials, each scored, each subject's exec placement in broker mode and each verifier with no network, in about 5 s at fixture: no second defect sits behind replicate 2.** Without the fix, the stricter AC5 and the K = 2 case fail (the latter reads `["completed", 2, 1, false]`).
  - **The AC5 cases as landed:** T102's is `lv03.test.ts:307–356` (its report read at :313); T102a's fixture job is `lv03-probes.test.ts:376` (its report read at :379). T102's helpers `roundJournal` and `lv03Fixture` are now in `legs/lv03-fixture.ts` (:17, :33).
  - **T102a's AC4 case runs job j2 whole** (`lv03-probes.test.ts:353`, through `probed(J2)` at K = 4). With this fix its runs 2 to 4 start and are scored; the diagnosis's run of it passed 9/9 with the fix. The case reads only run 1's cells, so it is absorbed, not a stop; its time is watched.
  - **Not this fix's (recorded, not changed):**
    - **probe c:** LV-03's request at K = 2 with no preset (the probe key granted, no route declaring its destination) stalls with and without the fix: run 1 stops after `ledger.run.started` and its broker's lifecycle records, makes no model call, and the job's stop does not end it. Read from code, not confirmed: the grant falls to the model placement, whose broker refuses it `secret_unbound` (`sdk`'s `run-broker.ts:457–461`, :730–737) after the header, and the run gets no terminal. LV-03's runs always bind the preset, so no LV-03 path meets it. It is the stall class of the LEDGER's 2026-12-16 OPEN FINDINGS line; this insert adds an OPEN FINDINGS line for it, owner REC.2;
    - **the subject's oracle placement** (`exec-lv01.oracle`) is admitted in broker mode whenever the host grants network; it needs none, but the subject phase's broker hop is REQ-EVAL-303's allowance and narrowing it is not this fix's.
  - **Versions at 7b2e1b94:** `authority` 0.13.0, `sdk` 0.20.0 (no version moved from FIX.16's close to T102a's). **ADR-424** is T102a's; **ADR-425** is free.

## Load (read these — do not re-read others)

- **Rulings and the diagnosis:** worker rulings 1 and 2 for T102a (`docs/planning/work/_coordinator/2026-12-22-T102a-worker-ruling-1.txt`, SHA256 650a7b751db034bbf089f75ea76789ffa85a453e0a301a15293cf5280581427b; `…-ruling-2.txt`, SHA256 2418cc0fcd44a195d47279fd6327f60146f5a196d7431ff34c165fa340426cbd); the diagnosis's returns, and its unapplied diff `docs/planning/work/BUILD/diagnoses/K2-broker/FIX.17-K2.diff` (SHA256 15094c92b5c1d6254e30fa6952acd6b9a049bdc82a79dc9410f9bcadb6e214ba) as an input, not a binding form.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): REQ-EVAL-303 and REQ-EVAL-325 (§11.2), and the scoring run's rows their Appendix A hooks name (by script).
- **Contracts:** T94i's, FIX.13's (`101k_FIX.13__net-grant-run-end.md`), T102's (`106_T102__lv-03-sandbox-probes.md`) and T102a's (`106a_T102a__in-run-probes.md`).
- **ADRs:** ADR-290 (decision 3: the verifier's placement, network `none`), ADR-313 (decision 8: the verifier's authority over the host's layers), ADR-186 and ADR-187 (the compile and its broker issue), ADR-406 (FIX.13), ADR-409, ADR-423 (its decisions 6 and 7) and ADR-424.
- **Code:** the re-anchor's list above, with `authority`'s `test/compile.test.ts`, `sdk`'s `test/eval-path.test.ts` and `test/composed-support.ts`, and `reference-agent`'s `test/legs/lv03.test.ts`, `lv03-fixture.ts` and `lv03-probes.test.ts`.
- **Chain notes** (living, no pin): T94i, FIX.13, T101, T102, T102a, "Records".

## In scope — deliverables

1. **A placement with no network** (`authority`'s `compile.ts`): `PlacementInput` takes an optional `network?: "none"`.
   - Such a placement compiles no egress destination from any grant, so its profile's network is `none` and it raises no broker issue;
   - a preset bound to it is refused with a registered code (the worker names it from the landed set; `config_invalid` as the diagnosis drafts it) at `["placements", <id>, "presets"]`;
   - left out, the grants decide as today, and every other placement, the broker issue for a networked placement, and the grant-level broker-hop check (`enforce.ts:188–197`) are unchanged.
2. **The scoring run's verifier placement** (`sdk`'s `eval-scorer.ts`) is given `network: "none"`, which matches what the verifier records (`scoring.ts:251`). No other input of the scoring run changes, and no subject placement takes it.
3. **The job holds on a step with no run** (`reference-agent`'s `test/legs/lv01.ts`): a paced step whose replicate registered no subject run (the eval ended, or its scoring was refused, before the step's run opened) ends the job typed, never `completed`, and the job's record names the step. Today such a step is opened after the eval has ended (`lv01.ts:251–258`) and priced at USD 0 (`spendOf`, :509–512), so a job whose later replicates never ran reads `completed` with K steps. LV-01's landed jobs, each of whose steps ran, read as before. The hold rests on the step's missing run, never on its cost alone: `runJob` ignores usage on an unpaid admission (`testkit`'s `jobs.ts:558–560`), and on a paid one a missing cost ends it `held` (`reservation_held`), its reservation kept until reconciled. A step released by the job's own stop (the pacer's `close`, `lv01.ts:264–268`) is not runless: the stop's ending stands, and `legs/lv01-fixture.test.ts:169–266` reads as before.
4. **The scored reports are asserted:** T102's AC5 case and T102a's fixture job assert `report.ok` and each trial's scoring outcome `scored`, beside what they read today (ruling 2 for T102a, point 3).
5. **The cases** (each with its mutant, § Notes):
   - `authority`'s `test/compile.test.ts`: a placement with `network: "none"` under a `net.fetch` grant compiles to no destination and no broker issue while a networked placement beside it keeps its issue; with a broker configured, the networked placement is brokered and the other stays `none`; a preset on it is refused;
   - `sdk`: an eval on the composed path whose host grants `net.fetch` scores its trial, its verifier probed with no network (`sdk`'s `test/eval-path.test.ts`, or a new file the worker names), over `composed-support`'s backend with `brokerHop` (`test/composed-support.ts:227`, :243–249), since `testkit`'s record states `brokerHop: "none"` and the grant-level check (`enforce.ts:188–197`) would refuse the subject first (ADR-406 decision 1); the verifier's profile is `none` with or without the fix (`compile.ts:207–210`), so `report.ok` and `scored` kill AC2's mutant;
   - `reference-agent`: LV-03's job j2 at K = 2 at fixture registers two subject runs, each scored in a scoring run whose verifier has no network, while each subject's exec placement stays in broker mode; and the held step of deliverable 3.
6. **ADR-425** (or the next free number): the placement's `network: "none"`, the verifier's use of it, REQ-EVAL-303's reading for round 1, the job's hold on a runless step, and the OPEN FINDINGS line it closes. It amends ADR-313 decision 8 by one member of the verifier's placement, and builds on ADR-187, ADR-290, ADR-406, ADR-409, ADR-423 and ADR-424.
7. **The versions:** `authority` moves by ADR-040's rule as ADR-340 decision 11 applied it to an added optional member: `PlacementInput`'s text changes, a `signature-changed` major, 0.13.0 → 0.14.0 as `pnpm api` and `pnpm semver` size it, which this contract approves; `sdk`'s peer range on `authority` follows (`^0.13.0` → `^0.14.0`); `sdk` and `reference-agent` move only if their own reports drift. The worker names each move.

## Refusal codes (no new code)

The preset's refusal is a registered code (`config_invalid` as drafted). The held step's ending is one the leg job registers (the worker names it from `runLegJob`'s set). If either needs a code no part registers, stop: the coordinator writes the operator point with the smallest `contracts` change.

## Out of scope

- A verifier phase that has a network (REQ-EVAL-303's granted `public` network, REQ-EVAL-325's non-hermetic flag): round 2's, unchanged; no landed case grants one.
- LV-03's probes, conditions, cells, rows, reports and paid runs: T102a to T102g.
- The `effects` S3 finding (the LEDGER's OPEN FINDINGS line of T102a's close, owner REC.2).
- Any change to the subject's broker, its custody sidecar, the egress presets or the grant-level checks.

## Acceptance criteria

- [ ] AC1 — A placement with no network compiles to `none` with no destination, route or literal and raises no broker issue under a `net.fetch` grant; a networked placement beside it keeps `unenforceable_bound` (rule `broker`); with a broker configured, the networked one is `broker` and the other `none`; a preset on it is refused with its registered code; under a grant set with no network grant, one placement with and without `network: "none"` compiles to equal profile and egress digests (AC5's clause). Mutants: the `network` member ignored; the preset check dropped; the member carried into the profile or the egress policy. Each fails its own assertion. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The scoring run scores under a host network grant: an eval on the composed path whose host's user layer grants `net.fetch` ends with `report.ok`, its trial `scored`, its verifier started with `network: "none"`. Mutant: the verifier's `network: "none"` dropped (the report is refused `scoring_run_refused`). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — LV-03 at K = 2 at fixture: two subject runs registered, each scored, each verifier with no network, each subject's exec placement in broker mode; T102's AC5 case and T102a's fixture job assert `report.ok` and `scored`. Mutant: the same as AC2's, which fails these cases too. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A step with no run holds the job: a paced job whose eval ends before its second step's run opens ends typed, never `completed`, naming the step; LV-01's fixture jobs (`legs/lv01-fixture.test.ts`) and `test/lv01-scan.test.ts` pass unchanged. Mutant: the hold dropped (the job reads `completed`). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Nothing else changes: with no network grant on the host, every placement's profile and egress digests are byte-identical to today's; the grant-level broker-hop check and the subject's broker are unchanged; every landed `authority`, `sdk`, `evals` and `reference-agent` case passes, the one at `compile.test.ts:235–241` unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-425 (or the next free) written; each version move named; the LEDGER's OPEN FINDINGS line of T102a's close that names this cause (owner FIX.17) takes a CLOSED line at the close. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The verifier phase's network row is round 2's in the manifest's index, and the scoring run's round-1 rows are stamped at their own tickets; § Goal names the rows this fix cites.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (default-on, fail-closed: the fix removes a network the verifier never had a broker for; it widens nothing), **live-first acceptance** (no gate reports a row it did not run; a refused scoring run is never a pass), **library of parts** (public imports only), **secrets** (fake credentials only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a no-network placement compiles to `none` with no broker issue | AC1 | the member ignored |
  | a networked placement keeps its broker issue | AC1, AC5 | (the landed case) |
  | a preset on a no-network placement is refused | AC1 | the check dropped |
  | with no network grant, the member changes no digest | AC1, AC5 | the member carried into an artifact |
  | the scoring run scores under a host network grant | AC2, AC3 | the verifier's `none` dropped |
  | a runless step holds the job | AC4 | the hold dropped |

- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. No real-backend case is planned.
- **Points left to the worker:**
  - the preset refusal's registered code and the held step's ending code;
  - the `sdk` case's file;
  - where the hold of deliverable 3 sits in `lv01.ts` (the pacer, `runLv01Job` or the job's record).
- **Stop clauses:**
  - the fix needs a new code, a `contracts` change, or a change to the subject's broker, the presets or a grant-level check;
  - a landed case changes its result (other than T102's and T102a's AC5 assertions, which this fix extends);
  - a landed case grants the verifier phase a network;
  - probe c's hang persists with the fix on LV-03's own request shape (the preset bound);
  - the diagnosis's probes (its return 2) show a second defect behind replicate 2 that this contract does not name.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `compile.ts` / its cases | 15 | 35 | 170 | 145 |
  | `eval-scorer.ts` / the `sdk` case | 3 | 30 | 112 | 96 |
  | the hold in `lv01.ts` / its case | 15 | 25 | 136 | 116 |
  | LV-03's K = 2 case and the AC5 assertions | 0 | 45 | 153 | 131 |
  | **Total** | 33 | 135 | 571 | 488 |

  - **Checkpoint:** after deliverables 1 and 2 with AC1's and AC2's cases green, measured; stop past 400. The named cut, which only the coordinator takes, moves deliverable 3 (the hold, about 40 raw) to T102b.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **For T102b to T102g:** every LV-03 trial is scored at fixture; a K > 1 job runs each replicate; a job whose step has no run holds. T102g's paid jobs read `report.ok` before any claim.
- **Shared decisions consumed:** SD-161 and SD-162 (T91), SD-163 (T92), through T94i. **Owned:** none; ADR-425 records this fix's decisions.
- **Paid execution:** none.
