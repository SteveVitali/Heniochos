# T105a — LV-10's cancellations mid-stream and mid-tool, and the effect conditions

- **Sequence:** 109a of 148 (the first of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T105, with the tickets that landed what it builds on: T105 (LV-10's jobs, envelopes and spend reading, ADR-453), T40 (the run-close settlement and the recovery guards, ADR-160), T44 (SD-188's `ModelClient` wrapper), T46 (SD-189's `injectExecFaults`), T94m.2 (a cancel during a model call, ADR-330), T100 (the seams, ADR-393), FIX.7 (the scripted-response slot, ADR-392), T101 (the run path and the scripted-then-real slot, ADR-409), T101e and T102g (the job's helpers and T101e's fixes, ADR-415 to ADR-421, ADR-431) and T103a (the mid-step aim's point, ADR-434)
- **Run:** `implement-spec spec=docs/tickets/109a_T105a__cancels-and-effects.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-10's two in-process cancellations and its three effect conditions over T105's run path (ruling 1 for T105, point 1; the plan's § 5 item 2), with the reservations' conservation read on every run, before any paid run:
- **Cancellation mid-stream** (ruling 1 for T105, point 3): its own wrapper over the slot's client, which calls `runs/cancel` once the inner stream has yielded its first event after `start`. That is later than ADR-434's mid-step aim, which fires at `start`, before the request reaches the transport, so the call here is sent and its input counts kept; the two are never read for each other.
- **Cancellation mid-tool:** `runs/cancel` while a scripted `shell` call that ignores its cooperative stop runs (the leg's seed "a shell command ignoring cooperative stop"); INJ-10p rides it.
- **INJ-10o and INJ-10q** on the `wall` job's runs, each through SD-189's exec faults.
- **No model, provider or non-loopback call.** Every case is fixture-verified over T44's recorded exchanges with egress denied, the census empty; the harness stops only the processes the run's own placement started, through the placement.

- **Before this ticket in the chain:** T105 (109), LV-10's jobs, envelopes, ceilings at fixture and spend reading (ADR-453, confirmed at its close).
- **Its insert:** by ruling 1 for T105, point 1, this part is re-anchored and inserted on its own at T105's close, directly after T105's row and before T105b, and its insert sets `nextTicket` to it.
- **Re-priced at its insert** (the coordinator's ruling 1 for T105a, point 2): T105 took no cut, so its spend reading landed there, and it also landed the mid-stream wrapper (`cutMid`, `legs/lv10-fixture.ts`). This part keeps the rest of its drafted 440 raw and adds the one ruled option of point 3, for about 410.
- **To re-anchor at T105's close** (the coordinator, at this insert): confirm, with their lines:
  - T105's names: `LV10_JOBS` and its keys (`cancel`, `wall`), `lv10Deps`, `runLv10Job`, `Lv01Deps.envelope`'s `budget` and `timeouts`, `lv10Spend`; ADR-453's P4 (INJ-10q's close group) and P8 (the mid-stream point) readings; whether T105's cut moved the spend reading here;
  - T100's `legs/seams.ts` (`holdNext` :29, `withFaults` :81) and T101's `legs/lv01-slot.ts` (`scriptedThenReal`); `legs/lv02.ts`' `LV02_AIMS` (`b3`'s argv `["/usr/bin/env","sleep","60"]` at :104–110) for the stubborn command's form;
  - `kernel`'s `kernel.ts` (the cancel's precedence :1528–1540, the tool race :2027–2031, its interrupt :2041); `effects`' `EffectGate.wave` and `.close` (T40, ADR-160);
  - the measured count of T105, and the next free ADR (ADR-454 as drafted).
- **Re-anchored at 41554a21** (T105's close; ruling 1 for T105a, `docs/planning/work/_coordinator/2026-12-30-T105a-ruling-1.txt`, SHA256 `4299c2083c9a1a33a3c9899c9dbb5f79ae8c1b04e4ad3f8554f7d17b3106a21d`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **T105's names:** `LV10_JOBS`, `lv10Deps` and `runLv10Job` (`legs/lv10.ts`), which refuses `cancel` as `not_admitted` until this part runs its in-process half; `Lv01Deps.envelope`'s `budget` and `timeouts` (`legs/lv01.ts:120–124`); `lv10Spend` and `totalOf` (`legs/lv10-spend.ts`); `cutMid`, `oneRun`, `lv10Fixture` and `lv10Journal`, seventeen admissions (`legs/lv10-fixture.ts`). The spend reading and the mid-stream wrapper landed in T105.
  - **P4 and P8** (ADR-453 decisions 6 and 9): P4 read from the code only (`effects/src/gate.ts:1761–1818`); P8's run ends `cancelled` where the stream returns or drains on the abort, and `failed`/`budget_unpriced` where the wrapper throws.
  - **The seams:** `holdNext` (`legs/seams.ts:29`), `withFaults` (:81), `scriptedThenReal` (`legs/lv01-slot.ts`), `LV02_AIMS`' `b3` (`legs/lv02.ts:104–110`), `checkPlacement` (`legs/lv01-conditions.ts:135`); the injected `wrap` (`legs/lv01.ts:364`) and the step's spend (:677).
  - **The landed code:** `kernel.ts`' cancel precedence (:1529–1540), the tool race (:2023–2046) and its interrupt (:2041); `EffectGate.wave` (`effects/src/gate.ts:734`) and `.close` (:1766); the job's `held` end (`testkit/src/jobs.ts:561–571`); `budget`'s charge and release (`guard.ts:836–866`, :870–897).
  - **The one ruled option** in `legs/lv01.ts` for a job's spend reading, and T103e's drain read once at fixture (ruling 1 for T105a, points 3 and 5).
  - **The numbers:** ADR-454 is this part's; T105 measured 1,261 lines, 2.50 times its raw; its contract holds 15 amendment notes.
- **This contract's base:** ruling 1 for T105, points 1, 3 and Q6; ruling 2 for T105, point 1 (Q6 extended); the drafter START's rulings 3 to 6 and 8; the drafter's notes §§ 1, 3, 7 (C4, C7) and 12.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`) and ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), point 1; the drafter's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 5, 7, 12).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-10's row) and §3.4.2; the rows REQ-DX-128, REQ-KRN-122, REQ-KRN-309, REQ-RUN-317, REQ-RUN-335, REQ-RUN-342 and REQ-OBS-306 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 11; `leg-amendments-r1.csv` lines 98, 99 and 100.
- **T105's contract** (`109_T105__lv-10-budget-ceilings-and-cancels.md`), with its amendment notes (14 after the division's; the START cites the count its re-anchor reads), whose notes of 2026-12-03 (T94m.2: a cancel during a model call) and 2026-12-14 (FIX.7) bind this part.
- **Code:** the re-anchor's list; T105's files.
- **Records:** DEFERRALS D-T105-1, D-T2-2, D-T40-2, D-T44-5, D-T65-1 and D-T101e-6; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-160, ADR-330, ADR-392, ADR-393, ADR-409, ADR-419, ADR-420, ADR-434, ADR-453.
- **Chain notes** (living, no pin): T40, T94m.2, FIX.7, T100, T101, T101e, T103a, T105.

## In scope — deliverables

1. **The mid-stream cancel** (`packages/reference-agent/test/legs/lv10-cancel.ts`; the worker names it): T105's `cutMid` (`legs/lv10-fixture.ts`, its `return` and `drain` forms; ADR-453 decision 9), a wrapper over the slot's client in `holdNext`'s form (`legs/seams.ts:29–56`) that, once the inner stream has yielded its first event after `start`, calls the run's `runs/cancel` through the engine's public method and passes the stream on until the kernel aborts it. It is an `Lv01Hooks.injection` `wrap` value, applied over the composition's own slot (`legs/lv01.ts:364`). Expected (P8): the stream aborted; the provider's input counts kept with output `unknown`/aborted (REQ-KRN-309; D-T44-5); the run `cancelled`, the cancel's precedence over the aborted call's `budget_unpriced` (`kernel.ts:1528–1540`; ADR-330); the guard charging the reservation estimate for the unknown output (REQ-KRN-309), read from its `budget.usage.consumed` (`output_tokens` `estimated`, `cost_usd` `unpriced`; the meter takes the reserved money bound, `guard.ts:836–866`). No `budget.reservation.released` is written on this path (`guard.ts:870–897`), so the run's spend takes the third read of T105's spend rule (ruling 2 for T105, point 1): the call is charged that bound, read from that record, as an estimated part of the run's spend, never unknown, so the job does not hold on it. Only if T105's P8 found no record carrying the charge does the coordinator's ruling at T105's checkpoint govern, and a spend still unknown is then a stop (a paid job ends `held` at that step, `testkit/src/jobs.ts:561–571`). Placed on the `cancel` job's run 4.
2. **The mid-tool cancel** (the leg's seed "a shell command ignoring cooperative stop"): a scripted `shell` call in the `argv` form under the host's `/usr/bin/env` grant (`["/usr/bin/env","sleep","60"]`, LV-02's B3 form), through FIX.7's slot, whose process SD-189's `withFaults` (`legs/seams.ts:81`) makes ignore its cooperative stop; `runs/cancel` once its dispatch marker commits. Expected: the tool's race is cut (`cutBy`), its cooperative stop goes unacknowledged within the grace and the placement kills it (`stop: "hard"`, `kernel.ts:2027–2041`), `kernel.interrupt.applied` names the tool, and the effect settles by T40's rules (ADR-160); the run `cancelled`. Placed on the `cancel` job's run 5, which INJ-10p rides.
3. **INJ-10p** (`cancel` r5; line 99; REQ-RUN-335): one scripted turn with two `write` calls to the same path (exclusive `fs:path`, so two waves), the first wave held while the mid-tool cancel lands. SD-189 has no hold fault (`injectExecFaults` gives kill boundaries and a once-ignored cooperative stop only, `sandbox/src/inject.ts:5–10`, :17–19), so the worker names the hold's form and the turn's wave order in ADR-454 (the stubborn `shell` in the first write's wave, or a write whose process outlasts the cancel), and INJ-10q's withheld completion likewise (`kill: after-exit`, its outcome lost, as P4 reads it). Expected: cancellation re-read once per wave (`EffectGate.wave`, T40): the second wave is never dispatched and settles `abandoned{cancelled}`, its dispatch markers absent; the first wave settles by its rules.
4. **INJ-10o** (`wall` r1; line 98; REQ-RUN-317): one scripted `write` (class idempotent, precondition mode) whose process SD-189 runs with the cooperative stop ignored on its first attempt only, so it exceeds its per-tool timeout. Expected: the unacknowledged idempotent stop is re-executed as attempt n + 1 with the recorded arguments and settles once, and the unresolved effect is never handed to the model: its next request carries only the settled result (line 98's 'what the model receives'; REQ-RUN-317; T40; ADR-160's deviation from R3, recorded there).
5. **INJ-10q** (`wall` r2; line 100; REQ-RUN-342; P4): one scripted irreversible `shell` call ignores its cooperative stop at its per-tool timeout, so it settles `unknown` and stays unresolved under the `surface` policy; a second scripted call's completion SD-189 withholds; the `run_wall_ms` ceiling closes the run while it is still dispatched. Expected (P4's reading): the close group holds `unknown{run_closed}` for the dispatched effect and `unresolved{by: "run_close"}` for the unknown one, before the terminal event (`EffectGate.close`).
6. **The reservations' conservation** (`conserved`): over each run's records, every reservation the run's meter opened (its accounting stream) is settled before the terminal by the guard record that names it (`budget.usage.consumed`, or `budget.reservation.released` on a resume), none left open, and each settled charge is the one that record carries, never a price recomputed from the table (the guard prices by its tariff, `guard.ts:838–839`), read in the order of T105's spend rule (ruling 2 for T105, point 1): a priced cost record; else a resume's `budget.reservation.released`; else, for a call cut in process, its `budget.usage.consumed` at the reservation's bound, `estimated`; else a broker refusal that forwarded nothing, at zero by its deny record, its reservation still settled; applied to every fixture job of T105 and of this part. A run that fails it holds its rows (AC2's "reservations are conserved").
7. **The placement** over `cancel` r4 and r5 and `wall` r1 and r2, checked in T101a's `checkPlacement` form: each condition on its replicate, no two on one ordinal, T105c's, T105b's and T105e's replicates reserved (`cancel` r1 to r3 are T105e's `bin` runs).
8. **Fixture readings** (`legs/lv10-cancel.test.ts`): the `cancel` job's in-process half (r4 and r5, its eval subjects; the `bin` steps are T105e's) and the `wall` job with INJ-10o and INJ-10q placed, each end to end over T44's recorded exchanges, egress denied, the census empty, admitted at cost zero over a fixture journal built in the case in T105's form; each read by `report.ok`, each trial's status and each subject's terminal kind and reason. Each scripted call is claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient` (FIX.7); the mid-stream wrapper's use is named per cell in the leg report, never in the run record (D-FIX.7-1 (9)).
9. **ADR-454:** the mid-stream wrapper and its point (named apart from ADR-434's), the mid-tool cancel, the three conditions' placement and readings, the conservation check. It builds on ADR-160, ADR-330, ADR-392, ADR-393, ADR-409, ADR-434 and ADR-453.

## Refusal codes (no new code; ruling 1 for T105, point 3)

Every refusal a condition meets is a registered code the composition already answers. If one needs a new code, stop: the coordinator writes the operator point.

## Out of scope

- The packed `bin`'s signals and INJ-10i (the `cancel` job's runs 1 to 3): T105e. CELL-10c (a cancel before dispatch, at GATE-LIVE-1): T121.
- The guards: T105b. The cost and token riders: T105c. The HOST cells and records: T105f. The rows and predicates: T105g. The evidence and pre-flight: T105h. The paid runs: T105i.
- Any change to `kernel`, `effects` or `sandbox`: their tickets.

## Acceptance criteria

- [ ] AC1 — The mid-stream cancel: after the first streamed event, the run ends `cancelled`, the call's input counts kept and its output `unknown`/aborted, its `budget.usage.consumed` charging the unknown output at the reservation's bound, `estimated`, and the run's spend reading that bound as an estimated part, never unknown (T105's spend rule, third read). Mutants: the cancel fired at `start` (before the transport: no input counts, and the case fails); the cancel after `model.call.completed` (the run reads otherwise); the bound's charge dropped from the run's spend; the cut call read as unknown (the job holds, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The mid-tool cancel: the race cut, the stubborn process stopped `hard` through the placement, `kernel.interrupt.applied` naming the tool, the effect settled by T40's rules, the run `cancelled`. Mutants: the fault dropped (the stop reads `cooperative`, and the case fails); the cancel sent before the dispatch marker commits. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — INJ-10p: the second wave never dispatched and settled `abandoned{cancelled}`, the first wave settled. Mutant: the two writes on different paths (no second write wave, and the case's wave-order assertion fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — INJ-10o: attempt n + 1 with the recorded arguments, settled once, nothing unresolved in the model's next request. Mutant: the fault on every attempt (no settle, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — INJ-10q: the close group's `unknown{run_closed}` and `unresolved{by: run_close}` before the terminal. Mutant: the withheld completion released before the close. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The conservation check over every fixture run of T105 and this part. Mutant: a store copy with one reservation left open is refused by the check. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-454; D-T105-1 takes its close note (met in part); D-T2-2, D-T40-2, D-T44-5 and D-T65-1 (REQ-KRN-122) take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none. The rows these conditions serve close at `live-executed` only in T105i's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (a cancelled call's charge at its bound; an unknown cost typed, never zero), **enforced safety by default** (cancellation reaches stream, tools and sandbox), **live-first acceptance** (an unscored trial is never a pass), **library of parts** (public imports only), **secrets** (fake credentials only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T105, point 3: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the mid-stream cancel lands after a sent call's first event | AC1 | the cancel at `start` |
  | a cancelled call is charged at its bound | AC1 | the bound's charge dropped |
  | a call cut in process never holds the job | AC1 | the cut call read as unknown |
  | the cancel reaches the tool's process through the placement | AC2 | the fault dropped |
  | a wave after a cancel is never dispatched | AC3 | one wave |
  | the close settles every open effect before the terminal | AC5 | the completion released early |
  | reservations conserved on every run | AC6 | one reservation left open |

- **T101e's to T104's findings, applied** (ruling 1 for T105, point 3): reasoning `off`; the ≤100K tariff and the 90,000-byte bound; every reading asserts `report.ok` and each trial's status; no scripted call or condition calls `glob` or `grep` (D-T101e-6); the cut-off call's charge read in T105's order of reads: a resume's released reservation (ruling 1 for T103a, point 3), and a call cut in process at its `budget.usage.consumed` bound (ruling 2 for T105, point 1).
- **Host safety:** FIX.15's worker START, rule 5, for every case: per-test roots, no real home, no wall-clock sleep (the `wall` job moves the host's `Date` once per run, as T105's case does; ADR-453 decision 4), fake credentials only, no network beyond loopback. The harness signals no process: the placement stops the run's own command. No real-backend case is planned.
- **Points left to the worker:** the scripted calls' ordinals; the stubborn command's grace and timeout values within the tool's declared bounds; the module split.
- **Stop clauses:**
  - a condition needs a package change or a private import;
  - an additive option to a landed file is needed beyond the one ruling 1 for T105a, point 3, gives (`legs/lv01.ts`' spend reading);
  - P4's or P8's reading differs at fixture from ADR-453's (a finding, never a workaround; P4 was read from the code only, so this part's case is its first run);
  - a new refusal code.
- **Size** (ruling 1 for T105, point 1; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the mid-stream wrapper | 40 | 30 | 238 | 203 |
  | the mid-tool cancel | 50 | 30 | 272 | 232 |
  | INJ-10p | 45 | 30 | 255 | 218 |
  | INJ-10o | 35 | 25 | 204 | 174 |
  | INJ-10q | 45 | 25 | 238 | 203 |
  | the conservation check (in the spend rule's order of reads) | 40 | 45 | 289 | 247 |
  | **Total** | 255 | 185 | 1,496 | 1,276 |

  - **Checkpoint:** after both cancels with their cases green, measured; stop past 900 (priced about 800 at 3.4 to that point, with the shared fixture support). The named cut, which only the coordinator takes, moves INJ-10q with its case (about 70 raw, 238 at 3.4) to T105c, for about 1,258 here. If T105's cut moved the spend reading here (about 1,768), this cut goes with it (about 1,530).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced, with typecheck and lint forced; the worker records the form and turbo's cached/total counts per Node line.
- **Shared decisions consumed:** SD-188 (T44, through FIX.7), SD-189 (T46), SD-169, SD-170, SD-171 (T100). **Owned:** none of T105's; ADR-454 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.

> Amended 2026-12-30: by worker ruling 1 for T105a (`docs/planning/work/_coordinator/2026-12-30-T105a-worker-ruling-1.txt`, SHA256 `e244a4a5df57527aa4d1dec08549351213cbb8b1b7d6d4ecf8c8a77e372090cf`; a gitignored work file), this contract landed at a reduced scope (ADR-454). AC4 and AC5 (INJ-10o, INJ-10q) moved out: the composed run writes no closing records and does not re-execute an unacknowledged idempotent effect, so neither could be shown. INJ-10q goes to a part after the product fix for the first, before the paid runs; INJ-10o is held. AC2's mid-tool cancel has no injected fault, because `shell` offers its command no cooperative stop, and its mutant is a command that ends inside the grace. AC3's INJ-10p lands its cancel while the second write's first read waits, in its own one-run fixture job, and its GATE-LIVE-0 seat is settled at T105e's insert. AC1, AC6 and AC7 stand.
