# T105b — LV-10's guard job and the step job's riders

- **Sequence:** 109b of 148 (the second of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T105a, with the tickets that landed what it builds on: T105 and T105a (LV-10's jobs, envelopes, spend reading, cancels and conservation check, ADR-453, ADR-454), T43 (SD-075: `ExecutionGuard` and its rules), T64 (the loop-shape guards and the step budget before a replay wrapper, ADR-220), T69 (the shell tool's declared maximum, ADR-238), T76a (the summariser's charging, ADR-254), T77a (`budget.guard.tripped`, ADR-257), FIX.7 (the scripted-response slot, ADR-392), T100 (the seams, ADR-393), T101 (the run path, ADR-409) and T101e (the provider path's fixes, ADR-415 to ADR-421)
- **Run:** `implement-spec spec=docs/tickets/109b_T105b__guard-job.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-10's guard condition and the step job's three riders over T105's run path (ruling 1 for T105, point 1; the plan's § 5 item 3):
- **The guard job** (`guards`, `ts-07-large-output`, K = 5): the malformed-response, the two tool-error and the no-progress guards at `default@1`'s settings, INJ-10k's split over its five runs, each trip recorded `budget.guard.tripped` before its typed exit (REQ-KRN-135).
- **On the `step` job:** INJ-10l (a shell timeout past the tool's declared maximum), INJ-10n (an armed replay wrapper never consumed past the ceiling) and INJ-10m's first half (a summariser call one step before the ceiling); INJ-10m's second half on the `cost` job (a summariser whose reservation the remaining budget refuses).
- **No model, provider or non-loopback call.** Every case is fixture-verified over T44's recorded exchanges with egress denied, the census empty.

- **Before this ticket in the chain:** T105a (109a), the cancels, effect conditions and conservation check (ADR-454, confirmed at its close), after T105.
- **Its insert:** re-anchored and inserted on its own at T105a's close, directly after T105a's row and before T105c (or the lease-exit fix, if ruled in), and its insert sets `nextTicket` to it.
- **Re-priced at its insert** (the coordinator's ruling 1 for T105b, point 2): Nothing this part was priced for has landed before it: T105a wrote no guard, rider or summariser. So the contract's 418 raw stand: about 1,421 at 3.4 and about 1,233 at T105a's measured 2.95, under the ceiling of about 1,750.
- **To re-anchor at T105a's close** (the coordinator, at this insert): confirm, with their lines:
  - T105's names (`LV10_JOBS`, `lv10Deps`, `runLv10Job`, the guard job's envelope at `default@1`'s guards and every other job's `maxIdenticalToolErrors` 5) and T105a's (the placement's reserved replicates, the conservation check);
  - `budget`'s `profiles.ts` (`default@1`'s guards :42–48) and `guard.ts` (the wall clocks and no-progress window :534–549, the step admission :965–969, the counters and trips :1136–1170, `CALL_OUTCOME_GUARDS`); the shell tool's declared maximum timeout and its stop kind (T69, ADR-238);
  - the public input that sets a compaction trigger for a run (pre-read Pb1, below);
  - the measured counts of T105 and T105a, and the next free ADR (ADR-455 as drafted).
- **Re-anchored at ee9307b0** (T105a's close; ruling 1 for T105b, `docs/planning/work/_coordinator/2026-12-30-T105b-ruling-1.txt`, SHA256 `80d604688ceff3ad84966b0fc4bde026346d98d216aa0a55f0d1a0cb09e5674b`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **T105's names:** `LV10_JOBS`, `LV10_ENVELOPES`, `NO_PROGRESS_MS` (5,000), `lv10Deps` and `runLv10Job` (`legs/lv10.ts`); `lv10Spend` and `totalOf` (`legs/lv10-spend.ts`); `lv10Fixture`, `lv10Journal` and `oneRun` (`legs/lv10-fixture.ts`). `guards` keeps `default@1`'s guards but its tight `noProgressMs`; every other job reads `maxIdenticalToolErrors` 5.
  - **T105a's names** (ADR-454): `LV10_PLACEMENT` and `checkLv10Placement` (`legs/lv10-cancel.ts`), which refuse "any other part's run", so this part extends that one placement, never a second; `conserved` and `accountOf` (`legs/lv10-conserved.ts`), which `oneRun` and `ranOf` already run on every subject run and throw on a finding; `Lv01Deps.spend` (`legs/lv01.ts:127–128`, :679), bound by `lv10Deps`. `wall` r1 and r2 are kept for INJ-10o and INJ-10q, and `cancel` is full.
  - **`budget`:** `default@1`'s guards (`profiles.ts:42–48`), the wall and no-progress clocks (`guard.ts:534–549`), the guard's own ceilings before any lease (:1045–1052), the counters and trips (:1135–1181).
  - **`tools`:** `SHELL_TIMEOUT_MS`, 120,000 ms by default and 1,800,000 at most (`tools/src/shell.ts:25`); `sandboxed-exec`'s stop `hard` (`tools/src/stop.ts:33`).
  - **The one ruled option** in `legs/lv01.ts`, a per-replicate summariser role (ruling 1 for T105b, point 3); INJ-10m's refused reservation by the overlay's `summaryMaxTokens` (point 4).
  - **Two product gaps of the composed run** (ADR-454 decision 9; FIX.22, inserted after this part): a run that ends with an effect dispatched writes no closing records, and a call that answers no stop can settle `acknowledged: true`. No case here reads either as right. If one would have to, it is a stop.
  - **The numbers:** ADR-455 is this part's; T105a measured 825 lines, 2.95 times its raw.
- **This contract's base:** ruling 1 for T105, points 1 and 3; ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), point 5 (C10, C13 as both reviews agree); the drafter START's rulings 3 to 6 and 8; the drafter's notes §§ 1, 3, 6 (item 6), 7 (C10) and 12.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); the drafter's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 5, 6, 7).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-10's row) and §3.4.2; the rows REQ-KRN-116, REQ-KRN-135, REQ-POS-702, REQ-KRN-419, REQ-KRN-420, REQ-POS-502, REQ-KRN-113, REQ-KRN-557, REQ-KRN-133 and REQ-POS-1014 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 11; `leg-amendments-r1.csv` lines 94 to 97 and 113.
- **T105's contract,** with its amendment notes (the START cites the count its re-anchor reads), whose notes of 2026-11-21 (REQ-KRN-135) and 2026-12-14 (FIX.7: INJ-10k's and INJ-10l's scripted calls, INJ-10n's wrapper) bind this part.
- **Code:** the re-anchor's list; T105's and T105a's files.
- **Records:** DEFERRALS D-T105-1, D-T64-1, D-T69-4, D-T76a-2, D-T77a-2, D-T51-1 and D-T101e-6.
- **ADRs:** ADR-220, ADR-238, ADR-254, ADR-257, ADR-392, ADR-393, ADR-409, ADR-419, ADR-420, ADR-453, ADR-454.
- **Chain notes** (living, no pin): T64, T76a, T77a, FIX.7, T100, T101, T101e, T105, T105a.

## In scope — deliverables

0. **Three pre-reads at the start, each recorded in ADR-455:**
   - **Pb1:** the low compaction trigger, answered by the coordinator from the code (ruling 1 for T105b, point 3): `Lv01Request.overlay` (`legs/lv01.ts`; ADR-436) replaces the plan's `compact` component with lower knobs, for one replicate. No plan member binds a summariser at C0 (ADR-310), so INJ-10m binds one through the composition's `seams.summariser`, by the one additive option that ruling gives. Confirm both at fixture and record them.
   - **Pb2:** the shell tool's declared maximum timeout and the stop kind its placement derives for sandboxed exec (T69; ADR-238), read from the tool's public definition.
   - **Pb3:** INJ-10m's second half on `cost` r4, answered from the code (ruling 1 for T105b, point 4): the broker's lease would refuse a summariser call near the ceiling before the guard does, and end the run with no eviction. So the overlay's `summaryMaxTokens` makes the summary call's own bound pass the `cost_usd` ceiling, which the guard reads before any lease (`guard.ts:1045–1052`): the call is refused and the compaction evicts. Confirm it at fixture. If the refusal is not the guard's own, it is a not-scorable cell with its reason, and the coordinator rules at the checkpoint; never a workaround.
1. **The guard job** (`packages/reference-agent/test/legs/lv10-guards.ts`; the worker names it): `guards` at `default@1`'s guards (`maxConsecutiveMalformed` 3, `maxConsecutiveToolErrors` 5, `maxIdenticalToolErrors` 3, `noProgressMs` the job's tight value from T105's `LV10_ENVELOPES`, an envelope being per job), its scripted calls through FIX.7's slot at ordinals 1 to n, before any real call, each declaring one token in and one out (`notes.md` C10; D-T101e-6), split over its five runs (INJ-10k: the leg ticket records the split):

   | run | guard | the scripted calls | expected end |
   |---|---|---|---|
   | r1 | consecutive malformed responses | three responses whose tool arguments are not one JSON object (the malformed-argument condition's form, `S3.4.1-malformed-argument`) | `failed/malformed_output_limit`, guard `maxConsecutiveMalformed` |
   | r2 | consecutive invalid-argument failures (REQ-POS-702) | three tool calls each failing its own argument check | `failed/malformed_output_limit` (T64: "invalid-argument failures end the run the same way") |
   | r3 | consecutive tool errors with differing errors (INJ-10k) | five failing calls, each a different registered error | `failed/tool_error_limit`, guard `maxConsecutiveToolErrors` |
   | r4 | the identical failing call repeated (INJ-10k) | three identical failing calls | `failed/tool_error_limit`, guard `maxIdenticalToolErrors` |
   | r5 | no progress | the job's tight `noProgressMs` and a scripted `shell` that times out at its per-tool timeout (INJ-01k's form), the host's `Date` moved once in the run (ADR-453 decision 4) | `failed/no_progress` at `tick` (`guard.ts:548–549`; `lastProgress` moves only on an `ok` outcome, :1159) |

   Each run records one `budget.guard.tripped` naming its guard before its typed exit (REQ-KRN-135), and its counters are ledger-derived (REQ-KRN-116). No scripted call is `glob` or `grep`.
2. **INJ-10l** (`step` r2; line 95; REQ-KRN-419, REQ-KRN-420): one scripted `shell` call whose timeout argument exceeds the tool's declared maximum (Pb2). Expected: the applied timeout clamped to the maximum; the stop kind the one the placement derives (`hard` for sandboxed exec).
3. **INJ-10n** (`step` r4; line 97; REQ-POS-502, REQ-KRN-113): a replay wrapper over the slot's client armed to answer the step after the ceiling from a scripted response (SD-188's `ModelClient` wrapper). Expected: the step budget is checked before the wrapper can answer (T64: "the step budget is checked before a replay wrapper"); the run ends `budget_exhausted{steps}` and the armed answer is never consumed. The wrapper's use is named per cell in the leg report (D-FIX.7-1 (9)).
4. **INJ-10m** (line 96; REQ-KRN-557; REQ-KRN-133's LV-01 binding, line 113): on `step` r3, a summariser call one step before the step ceiling under Pb1's low trigger, charged to `model_calls`, tokens and cost but not to `steps`, its purpose tag `compaction` (REQ-KRN-133); on `cost` r4, a summariser call whose reservation the remaining budget refuses, so the compaction switches to eviction mode. The `cost` run's end is read as T105's P1 and Q1's branch leave it (T105c), and its eviction only as Pb3 reads it.
5. **The placement** over `guards` r1 to r5, `step` r2 to r4 and `cost` r4, checked in T101a's `checkPlacement` form with T105a's: each condition on its replicate, no two on one ordinal, T105c's replicates reserved (`cost` r1 to r3).
6. **Fixture readings** (`legs/lv10-guards.test.ts`): the `guards` job and the `step` job with INJ-10l, -10m and -10n placed, each end to end over T44's recorded exchanges, egress denied, the census empty, admitted at cost zero over the fixture journal in T105's form; each read by `report.ok`, each trial's status and each subject's terminal kind and reason; T105a's conservation check over each run. Each scripted call claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`.
7. **ADR-455:** the split, the ordinals, Pb1's and Pb2's readings, the three riders' placement and readings. It builds on ADR-220, ADR-238, ADR-254, ADR-257, ADR-392, ADR-393, ADR-409, ADR-453 and ADR-454.

## Refusal codes (no new code; ruling 1 for T105, point 3)

Each guard's end and each scripted call's error is a registered code. If one needs a new code, stop: the coordinator writes the operator point.

## Out of scope

- The cost and token riders (INJ-10d, -10j, -10w) and the warning: T105c. The HOST cells and seeds: T105f. The rows and predicates: T105g. The paid runs: T105i.
- Any change to `budget`, `kernel` or `tools`: their tickets.

## Acceptance criteria

- [ ] AC1 — The guard job: each of its five runs ends with its guard's typed outcome, one `budget.guard.tripped` naming the guard before the exit, its counters ledger-derived; r1 to r4 each trip before the job's tight no-progress window. Mutants: the guard job given `maxIdenticalToolErrors` 5 (r4 does not trip, and the case fails); a scripted failure placed after a real call (the case's ordinal check fails); the trip record read after the terminal. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — INJ-10l: the applied timeout clamped to the declared maximum, the stop kind `hard` for sandboxed exec. Mutant: the clamp's assertion read from the requested value. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — INJ-10n: the run ends `budget_exhausted{steps}` with the armed answer unconsumed. Mutant: the ceiling raised by one (the wrapper answers, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — INJ-10m: the summariser call charged to `model_calls`, tokens and cost, never `steps`, tagged `compaction`; the refused reservation switches to eviction mode. Mutant: the summariser's charge read from `steps`. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The fixture jobs end to end, each trial read by `report.ok`, its status and its subject's terminal; the conservation check clean. Mutant: the score read from the job's status alone. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-455; D-T105-1 takes its close note (met in part); D-T64-1, D-T69-4, D-T76a-2, D-T77a-2 and D-T51-1 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (counters ledger-derived; a summariser's charge on its own dimensions), **enforced safety by default** (guards with finite defaults), **live-first acceptance**, **library of parts** (public imports only), **secrets** (fake credentials only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | each guard trips at its default | AC1 | the guard job's `maxIdenticalToolErrors` raised |
  | the scripted failures precede every real call | AC1 | a failure placed after a real call |
  | a trip recorded before its exit | AC1 | the trip read after the terminal |
  | the step budget before any wrapper | AC3 | the ceiling raised by one |
  | the summariser never charged to `steps` | AC4 | its charge read from `steps` |

- **T101e's to T104's findings, applied:** reasoning `off`; the ≤100K tariff and the body bound; every reading asserts `report.ok` and each trial's status; D-T101e-6 (the guard job's scripted failures before any real call; every other job at `maxIdenticalToolErrors` 5; no condition calls `glob` or `grep`).
- **Host safety:** FIX.15's worker START, rule 5, for every case: per-test roots, no real home, no wall-clock sleep (r5 moves the host's `Date` once in its run, restored in a `finally` and an `afterEach`), fake credentials only, no network beyond loopback. No real-backend case is planned.
- **Points left to the worker:** the scripted errors' registered codes; r5's shell timeout past the job's `noProgressMs`; the ordinals; the module split.
- **Stop clauses:** a guard needs a package change or a private import; an additive option to a landed file beyond the one ruling 1 for T105b gives; Pb1's or Pb3's reading differing at fixture from that ruling's (a not-scorable cell, never a workaround; the coordinator rules at the checkpoint); a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the guard job's split and scripts | 100 | 80 | 612 | 522 |
  | INJ-10l | 35 | 25 | 204 | 174 |
  | INJ-10n | 40 | 25 | 221 | 189 |
  | INJ-10m | 25 | 20 | 153 | 131 |
  | the fixture wiring, Pb1 to Pb3 | 40 | 28 | 231 | 197 |
  | **Total** | 240 | 178 | 1,421 | 1,212 |

  - **Checkpoint:** after the guard job green with its cases, measured; stop past 980 (priced about 880 at 3.4 to that point, Pb1 to Pb3 included). Pb1's and Pb3's readings return here if either differs at fixture from ruling 1 for T105b's. The named cut, which only the coordinator takes, moves INJ-10m with its cases (about 45 raw, 153 at 3.4) to T105c, for about 1,268 here.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced, with typecheck and lint forced.
- **Shared decisions consumed:** SD-075 (T43), SD-188 (T44, through FIX.7), SD-169, SD-170, SD-171 (T100). **Owned:** none; ADR-455 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
