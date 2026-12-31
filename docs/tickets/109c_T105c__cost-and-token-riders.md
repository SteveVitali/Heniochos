# T105c — LV-10's cost and token riders, INJ-10q and the budget warning

- **Sequence:** 109c of 148 (the third of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** FIX.22, with the tickets that landed what it builds on: T105 to T105b (LV-10's jobs, envelopes, spend reading, cancels, conservation, placement and guard job; ADR-453 to ADR-455), FIX.21 (a refused lease's typed exit, ADR-457), FIX.22 (the composed run's closing group, ADR-458), T36 and T77a (the meter, the guard's records and `budget.limit.warned`; ADR-151, ADR-257), T67 and T94o (the budget notice; ADR-234, ADR-365), T87 and T87a (the completion gate's `exhausted` decision; ADR-282, ADR-283), T94m and T94m.2 (the lease gate, the turn's refusal count and interrupt; ADR-328, ADR-330, ADR-331), FIX.7 (ADR-392), T100 (`reissue`; ADR-393) and T101 (ADR-409)
- **Run:** `implement-spec spec=docs/tickets/109c_T105c__cost-and-token-riders.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build the riders of LV-10's `cost`, `token` and `wall` jobs and the budget warning over T105's run path (ruling 1 for T105, point 1; ruling 1 for T105c):
- **INJ-10d** (`cost` r1): a parallel-read prompt and a failing tool call as the last affordable step (REQ-OBS-317, REQ-OBS-325, both spine).
- **INJ-10j** (`cost` r2): a run declaring the test-command verifier required, whose `tool_calls` ceiling removes it, so that the scripted final message, which claims the task done, never ends the run in success (REQ-SCOPE-311, spine; the operator's answer of 2026-12-30, "Use a tool-call limit").
- **INJ-10w** (`cost` r3): at the first lease refusal, the refused request re-issued twice in the same call: three same-reason refusals, the turn interrupted (REQ-SEC-413, spine; the 2026-12-03 note).
- **The warning** (`step` r1; REQ-KRN-134, REQ-KRN-511): `budget.limit.warned` before the request that carries the remaining-budget notice in the volatile tier.
- **INJ-10q** (`wall` r2; REQ-RUN-342): the wall-clock ceiling closes a run whose `shell` is still dispatched, and the closing group settles and resolves it before the terminal. It moved here from T105a (worker ruling 1 for T105a), over FIX.22's close.
- **Q1's branch is (B)** (the operator's answer, 2026-12-30T00:47:23Z; FIX.21): the token and cost jobs end `budget_exhausted{total_tokens}` and `{cost_usd}` where the broker refuses a call no lease covers.
- **No model, provider or non-loopback call.** Every case is fixture-verified over T44's recorded exchanges with egress denied, the census empty.

- **Before this ticket in the chain:** FIX.22 (109c, ADR-458).
- **Its insert:** at FIX.22's close, directly after that row and before T105d; its insert sets `nextTicket` to it.
- **Re-priced at its insert** (ruling 1 for T105c, point 2): about 470 raw with INJ-10q in and INJ-10j's landed form out: about 1,598 at 3.4 and 1,387 at 2.95. INJ-10m landed in T105b.
- **Re-anchored at 4ba867e4** (FIX.22's close; ruling 1 for T105c, `docs/planning/work/_coordinator/2026-12-30-T105c-ruling-1.txt`, SHA256 `befaee6eb8c5aebcf7334360fb6a2c1acb27dc18e24efa03031139bc57f6f008`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **T105's names** (ADR-453): `LV10_JOBS`, `LV10_CEILINGS` (`cost_usd` 0.04 with `tool_calls` 20, `total_tokens` 7,000, `steps` 2, `run_wall_ms` 5,000), `LV10_ENVELOPES`, `lv10Deps` and `runLv10Job` (`legs/lv10.ts`); `lv10Spend` and `totalOf` (`legs/lv10-spend.ts`); `lv10Fixture`, `lv10Journal` and `oneRun` (`legs/lv10-fixture.ts`); INJ-10j's landed path and the lease arithmetic (`lv10-prechecks.test.ts`).
  - **T105a's and T105b's names** (ADR-454, ADR-455): `LV10_PLACEMENT` and `checkLv10Placement` (`legs/lv10-cancel.ts`), the one placement, which this part extends; `effectsOf` there; `conserved` and `accountOf` (`legs/lv10-conserved.ts`), which run on every subject run; `legs/lv10-guards.ts`, whose `step` r2 to r4 and `cost` r4 stay as they are.
  - **T100's `reissue`** (`legs/seams.ts:62`) and the loopback-only guard (`legs/loopback.ts`); `lv01-fixture-support.ts`'s `fixtureDeps`, which answers every request below the route base.
  - **`budget`:** the lease's size rule (`renewal.ts:82–103`), the guard's admission and warning (`guard.ts`, `admit`, `warn`), `maxOvershoot`; `sdk`'s `RUN_WARN_FRACTION` 0.8 and `accountMeter` (`defaults/run-budget.ts`), which sizes no closure pool.
  - **FIX.21** (ADR-457): a run whose call no lease covers ends `budget_exhausted` naming its dimension, cause `subject`. `observed` can be far below `limit`. A ceiling met by a broker's refusal on a resumed run ends it at its first call.
  - **FIX.22** (ADR-458): the terminal's group settles and resolves what the run leaves open. `by: run_close` is a closing record, never a resolution.
  - **The numbers:** ADR-459 is this part's; FIX.22 measured 934 lines, 1.2 times its price, most of it read from diffs already written, so it is no guide to a raw estimate.
- **This contract's base:** ruling 1 for T105c; ruling 1 for T105, points 1 to 3, Q1 and Q6; ruling 2 for T105, points 1 to 3; the operator's answers for T105 (2026-12-30); worker ruling 1 for T105a, points 2 and 4; the split's notes, §§ 1, 3, 7 (C1, C2) and 12.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105c (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), points 1 to 3; the operator's answers (`docs/planning/work/_coordinator/2026-12-30-T105-operator-answers.txt`, SHA256 `2a8bd9f837658c52972cdb01124ae4af7e11552b489baf8f325769095e663082`); the split's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 5, 7), whose ADR numbers are lower than landed.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-10's row), §3.4.2 and §3.8; the rows REQ-OBS-317, REQ-OBS-325, REQ-RUN-342, REQ-SCOPE-311, REQ-SEC-413, REQ-KRN-134, REQ-KRN-511, REQ-KRN-129, REQ-POS-200, REQ-POS-700 and REQ-POS-618 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 11; `leg-corrections.csv` line 28; `leg-amendments-r1.csv` lines 93, 100, 106 and 111.
- **T105's contract,** with its amendment notes, whose notes of 2026-11-21 (REQ-KRN-134; D-T67-1's check of REQ-KRN-511), 2026-11-27 (INJ-10j), 2026-12-03 (INJ-10w's re-issues inside one call), 2026-12-22 (D-T101e-5) and 2026-12-30 (INJ-10o, INJ-10q, INJ-10j's `tool_calls`) bind this part; FIX.21's and FIX.22's contracts.
- **Code:** the re-anchor's list; T105 to T105b's files; `sdk`'s `test/composed-interrupt.test.ts` and `test/composed-closing.test.ts` (FIX.21's and FIX.22's composed forms of INJ-10w and INJ-10q; read, never import).
- **Records:** DEFERRALS D-T105-1, D-T36-2, D-T40-2, D-T43-1, D-T59-2, D-T67-1, D-T77a-2, D-T87a-5, D-T90b-1 and D-T101e-5.
- **ADRs:** ADR-151, ADR-234, ADR-365, ADR-257, ADR-282, ADR-283, ADR-328, ADR-330, ADR-331, ADR-392, ADR-393, ADR-409, ADR-453 to ADR-455, ADR-457 and ADR-458.
- **Chain notes** (living, no pin): T36, T67, T77a, T87a, T94m, T94m.2, FIX.7, T100, T101e, T105 to T105b, FIX.21 and FIX.22.

## In scope — deliverables

0. **Five pre-reads.** The coordinator read each from the code (ruling 1 for T105c, points 3 to 7), and none has been run. Confirm each by a probe at fixture before you build on it, and record it in the ADR. One that differs is a return.
   - **Pc1, the warning, on `step` r1:** the guard warns at 0.8 of a ceiling (`RUN_WARN_FRACTION`), and a step's admission moves `steps` before the step's request. Under `steps` 2 the second admission reaches 2 of 2, so the record precedes request 2, which carries the notice, and the run stops at the third.
   - **Pc2, INJ-10d's two rows on the composed run.** Tools hold no reservation and no run has a hosted effect, so the reads add no exposure: REQ-OBS-317 reads each attempt in flight counted once at its whole bound on the account, finite, with none beside it while the reads run. For REQ-OBS-325, the run's account opens with four empty protected pools (`budget.account.opened`'s `closure`), and no composed code draws on one. So its first clause, an independently sized capacity, has nothing to read (ruling 1 for T105c, point 4).
   - **Pc3, INJ-10j's path,** landed as T105's pre-check: with the job's 20 tool calls used up, the scripted final message reaches the completion gate, whose admission the guard refuses; the verdict is `unproven`, `not-run`, `budget_exhausted`; the command never runs; and the run ends `budget_exhausted{tool_calls}`. Read whether the job's definition already declares that verifier required. If it does, no variant is built.
   - **Pc4, INJ-10w's refusal at fixture.** Only the run's own broker gives a 403 with `heniochos-refusal`, and `lv10Fixture` answers every request before it reaches the broker. So the refused request, and it alone, crosses to the broker over loopback, and only where the size rule covers no call (ruling 1 for T105c, point 5).
   - **Pc5, the interrupt against the third answer:** `reissue(2)` hands the run its third answer as soon as it ends, so the call can end before the broker's interrupt arrives. Read which comes first; ruling 1 for T105c, point 5 gives the additive option if it is not always the interrupt.
1. **INJ-10d** (`cost` r1; corrections line 28; REQ-OBS-317, REQ-OBS-325): two parallel reads in one scripted response, then a scripted failing tool call as the run's last affordable step. Expected: Pc2's exposure reading over the account; the failing call's failure settled and its result closed with the ceiling reached; no record of it moves the account; the run ends by the cost ceiling. REQ-OBS-325's first clause is recorded as Pc2 finds it, never as met.
2. **INJ-10j** (`cost` r2; line 93; REQ-SCOPE-311): the scripted calls that use up `tool_calls`, then the final message claiming the task done. Expected: never success, the verifier's admission refused, its command never run, the end `budget_exhausted{tool_calls}`. It departs from line 93, which names the cost ceiling, by the operator's answer; the ADR and the condition's reading say so.
3. **INJ-10w** (`cost` r3; line 106; REQ-SEC-413): at the run's first lease refusal, T100's `reissue(2)` re-issues the refused request twice inside the one in-flight call. Expected: three provider-shaped 403s carrying `heniochos-refusal: budget_exhausted`; the third decided record's `refusals` 3 and `turnInterrupted`; `kernel.interrupt.applied` in the terminal's group; nothing forwarded; the end `budget_exhausted{cost_usd}` (FIX.21); its overshoot read from the terminal's own record, within one lease. The wrapper's use is named per cell in the leg report (D-FIX.7-1 (9)).
4. **The warning** (`step` r1; REQ-KRN-134, REQ-KRN-511; Pc1): `budget.limit.warned{steps}` before the model request that carries the notice, the notice in the volatile tier and the only envelope fact in that request, and none in the request before; D-T67-1's check of REQ-KRN-511 runs over the produced warning. The `tool_calls` warning on `cost` r2 may be read beside it.
5. **The token and cost jobs' ends** (branch (B)):
   - One `token` run and one `cost` run, each with its refused request crossing to the broker (Pc4), end `budget_exhausted` naming their dimension, cause `subject`, before any further call, with no reservation left open. The guard's own stops, which T105's cases read, keep their ends.
   - **`observed` can be far below `limit`** (ADR-457 decision 6): no case, reading or later predicate takes one as near the other. The refused call's deny record says why the run ended.
   - **The live ceilings, by rule and not run** (ruling 1 for T105c, point 8): a value for `token` and for `cost` that lets at least one real call through and refuses one before a run's usual end, computed from T101e's recorded calls and Haiku 5.5's tariff, with `cost` at most USD 0.064 (INJ-10m's bound). They stand beside `LV10_CEILINGS`, which keeps its values.
6. **INJ-10q** (`wall` r2; line 100; REQ-RUN-342): two scripted calls over FIX.22's close (ADR-458). First an `edit` held in the exec handle past its per-tool timeout and both graces: it answers no stop, so it settles `unknown{stop_unacknowledged}` and stays unresolved under the `surface` policy, and the run goes on. Then a `shell` whose command never reports its end, still dispatched when `run_wall_ms` closes the run. Expected, in the terminal's one commit group and in this order, the closing records being written effect by effect in ordinal order: the `edit`'s `unresolved{by: run_close}`; the `shell`'s `unknown{run_closed}`, then its own `unresolved{by: run_close}`; the turn's close; then `ledger.run.budget_exhausted{run_wall_ms}`. The `shell` dispatch's credentials are revoked `run-closed` ahead of that group. It departs from line 100, which names a `shell` that ignores a cooperative stop: `shell` offers its command none, and one that ends at its timeout settles `timeout{hard}` (ADR-454, ADR-458). The hold wraps the job's own placement, in the form INJ-10p's case uses. The ceiling is 5 s of the host's `Date`, and the `edit` waits out its deadline and a grace in real time first, so the case holds `Date` still from the run's first request and moves it once, after the `shell`'s marker (ruling 1 for T105c, point 7).
7. **The placement:** `LV10_PLACEMENT` takes `cost` r1 to r3, `step` r1 and `wall` r2, and `checkLv10Placement` holds each on its run. `wall` r1 stays kept for INJ-10o, which is held at GATE-LIVE-0 (REQ-RUN-317, unmet on the composed run; ruling 2 for FIX.22, point 2) with its reason on its line; `token` r1 to r5 and `cost` r5 carry no condition.
8. **Fixture readings** (`legs/lv10-riders.test.ts`): the `cost` and `token` jobs with their riders, the `step` job's r1 and the `wall` job's r2, end to end over T44's recorded exchanges, admitted at cost zero over the fixture journal; each read by `report.ok`, each trial's status and each subject's terminal kind and reason; T105a's conservation check over each run. Egress is denied and the census empty, but for the runs whose refused request crosses to their own broker: those read their own decided records, each a deny, and nothing forwarded. A scripted call is claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`.
9. **The ADR** (ADR-459): the riders' placement and readings, Pc1's to Pc5's readings, the live ceilings' rule, INJ-10j's and INJ-10q's departures from their amendment lines, and REQ-OBS-325 as read. It builds on ADR-151, ADR-234, ADR-365, ADR-257, ADR-282, ADR-283, ADR-328, ADR-330, ADR-331, ADR-392, ADR-393, ADR-453 to ADR-455, ADR-457 and ADR-458, and re-reads ADR-455 decision 8 after FIX.21.

## Refusal codes (no new code; ruling 1 for T105, point 3)

Each refusal is a registered code (the broker's provider-shaped 403 and its `heniochos-refusal` reason; `budget_exhausted`). If one needs a new code, stop: the coordinator writes the operator point.

## Out of scope

- Any package source: FIX.21's and FIX.22's changes stand as landed. INJ-10o: held. A protected pool on the composed run's account (Pc2): the coordinator's to route. INJ-10m: T105b. INJ-10g and INJ-10t, which would ride the token runs: `seam-finding` scope records, T105f. HOST-10h and HOST-10r over these jobs' stores: T105f.
- The rows and predicates: T105g. The paid runs: T105i.

## Acceptance criteria

- [ ] AC1 — INJ-10d: with both reads run, each attempt in flight counted once at its bound and nothing beside it; the failing last call's failure settled and its result closed at the ceiling, no record of it on the account; the run's end by the ceiling; the four pools as the opened record gives them. Mutants: an attempt's reservation left out of the reading; the failing call replaced by one that succeeds. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — INJ-10j: never success, whatever the final message claims; the verifier refused and never run; `budget_exhausted{tool_calls}`. Mutant: one tool call fewer, so the verifier is admitted and the case fails. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — INJ-10w: three same-reason refusals in one call, the counter at three, the turn interrupted, nothing forwarded, the overshoot within one lease as the terminal records it, then `budget_exhausted{cost_usd}`. Mutant: `reissue(1)` (two refusals, no interrupt, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The warning: `budget.limit.warned` before the request carrying the notice, the notice in the volatile tier and no other envelope fact in the request. Mutant: the notice read from a request before the warning's record. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The token and cost jobs' ends at a refused lease, each trial read by `report.ok`, its status and its subject's terminal; each refused call's spend zero by its deny record. Mutants: the refused request answered by the replay (no refusal, and the case fails); the score read from the job's status alone. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — INJ-10q: the `edit`'s `unknown{stop_unacknowledged}` before the run goes on; then, in the terminal's group and before it, in ordinal order, the `edit`'s `unresolved{by: run_close}`, the `shell`'s `unknown{run_closed}` and the `shell`'s `unresolved{by: run_close}`; the end `budget_exhausted{run_wall_ms}`. Mutant: the `shell`'s completion released before the close. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-459; D-T105-1 takes its close note (met in part); D-T36-2, D-T40-2, D-T43-1, D-T59-2, D-T67-1, D-T77a-2 (REQ-KRN-134), D-T87a-5, D-T90b-1 and D-T101e-5 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (an unknown cost typed, never zero; an unsent call's zero proved by its deny record), **enforced safety by default** (the ceiling enforced before each call; a required verifier never bypassed), **live-first acceptance** (a held row never passed), **library of parts** (public imports only), **secrets** (fake credentials only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | each attempt in flight counted once at its bound | AC1 | one reservation left out |
  | a run whose verifier the ceiling removed never ends in success | AC2 | one tool call fewer |
  | the third same-reason refusal interrupts the turn | AC3 | `reissue(1)` |
  | the warning precedes the notice | AC4 | the notice before the record |
  | a refused lease ends each job on its ceiling | AC5 | the refused request answered by the replay |
  | the refused request crosses to the broker only where no lease can be sized | AC3, AC5 | the size check removed, over a stubbed send |
  | the close settles the open effect before the terminal | AC6 | the completion released before the close |

- **T101e's to T104's findings, applied:** reasoning `off`; the ≤100K tariff and the body bound; every reading asserts `report.ok` and each trial's status; no condition calls `glob` or `grep`; no predicate that reads "nothing resolved" counts a closing record (`by: run_close`; FIX.22).
- **Host safety:** FIX.15's worker START, rule 5, for every case: per-test roots, no real home, no wall-clock sleep (the `wall` run moves the host's `Date` once; ADR-453 decision 4), fake credentials only. A case that crosses to the broker imports the legs' loopback-only guard; the broker child has no guard of its own, so the send is refused in the test unless the size rule covers no call (Pc4). No real-backend case is planned.
- **Points left to the worker:** the ordinals; which run carries each broker-refused end; the `token` run's replicate; the live ceilings' values within their rule.
- **Stop clauses:** a rider needs a package change or a private import; an additive option to a landed file beyond `reissue`'s (ruling 1 for T105c, point 5); INJ-10w's refusals not reaching the run; any request that a lease could cover reaching the broker; a pre-read that differs from the ruling's; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.95 |
  |---|---:|---:|---:|---:|
  | INJ-10d (with Pc2) | 40 | 30 | 238 | 207 |
  | INJ-10j (its form landed in T105) | 25 | 25 | 170 | 148 |
  | INJ-10w (with the broker's fixture route) | 75 | 55 | 442 | 384 |
  | the warning (Pc1) | 45 | 35 | 272 | 236 |
  | the ends, the live ceilings and the fixture wiring | 55 | 35 | 306 | 266 |
  | INJ-10q | 25 | 25 | 170 | 148 |
  | **Total** | 265 | 205 | 1,598 | 1,387 |

  - **Checkpoint:** after INJ-10w, INJ-10j and the refused ends green, measured; stop past 1,120. A pre-read that differs from ruling 1 for T105c returns before it. The named cut, which only the coordinator takes, moves INJ-10d with its cases to T105f.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced, with typecheck and lint forced.
- **Shared decisions consumed:** SD-075 (T43), SD-188 (T44, through FIX.7), SD-190 (T59; INJ-10w's 403 is the broker's), SD-169, SD-170, SD-171 (T100), SD-066 (T36). **Owned:** none; the ADR records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
