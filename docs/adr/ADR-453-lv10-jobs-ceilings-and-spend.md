# ADR-453: LV-10's jobs, ceilings and spend reading

- **Status:** Accepted
- **Date:** 2026-12-30
- **Ticket:** T105, chain row 109, at its reduced scope. T105a to T105i and two fixes carry the rest (D-T105-1). It ran under rulings 1 to 4 for T105, worker rulings 1 and 2 for T105 and the operator's answers of 2026-12-30T00:47:23Z.
- **Requirement ids:** none. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts` or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes:
  - **New files:** `test/legs/lv10.ts`, `legs/lv10-fixture.ts`, `legs/lv10-spend.ts`, `legs/lv10.test.ts`, `legs/lv10-spend.test.ts` and `test/lv10-prechecks.test.ts`.
  - **One landed file, changed additively:** `test/legs/lv01.ts`. `Lv01Deps.envelope` gains `budget?` and `timeouts?` (:116–124), merged in `lv01Engine` (:448–454). Unset, the bound envelope is as before.
- **Builds on:** ADR-392 (the scripted slot), ADR-396 (the leg job), ADR-400 (the seams), ADR-409 (T101's run path), ADR-412 and ADR-415 (Haiku 5.5's prices and the output cap), ADR-419 (reasoning `off`), ADR-420 (the body bound and the lease finding), ADR-423 (the error limit of 5), ADR-432 and ADR-434 (T103's child and the released charge), ADR-437 (the in-flight cancel's end), ADR-441 (LV-02/3's hold), ADR-442 and ADR-443 (`lv05Journal`).
- **Consumers:** T105a to T105i, the lease-exit fix, the production-run fix, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T105.md`.

## Context

LV-10 runs seven jobs against tight budgets, and its runs mostly end non-success by design. Before any paid call, this part builds the jobs, their envelopes and their spend reading, runs the four ceilings at fixture, and reads ten pre-checks whose answers the later parts build on. Everything here runs over T44's recorded exchanges with egress denied.

## Decision

1. **The jobs** (`legs/lv10.ts`). `LV10_JOBS` holds seven jobs, each one case at K under its own key: `step`, `guards` and `token` on ts-07 at 5; `cost` and `wall` on ts-01 at 5; `c10b` on the never-passing ts-04 variant at 3, in cell CELL-10b; `cancel` on ts-07 at 5. That is 33 runs and USD 9.90 reserved.
   - **The input:** `lv10Input` is `lv01Input` with leg LV-10 and the job's cell. A re-run draws its own cell's allowance: 30 for LV-10 and 3 for CELL-10b, failed attempts counted.
   - **The form:** `runLv10Job` runs the in-process jobs only. It refuses `c10b` (T105d's) and `cancel` (T105a's and T105e's) `not_admitted`.
2. **The envelopes** (`LV10_ENVELOPES`). Each job sets its ceiling over `default@1` and the leg's cost line. Every job but `guards` binds `maxIdenticalToolErrors` 5 (D-T101e-6). `guards` keeps `default@1`'s guards with `noProgressMs` 5,000. Every run asks reasoning `off` under the 90,000-byte body bound. The run header carries the envelope but never `timeouts`, which reach the bound policy.
3. **The ceilings' values and fixture ends.** Each job ran at K = 5, and every trial was `scored`, with no egress and a clean census.

   | job | ceiling | each run ends `budget_exhausted` on | calls |
   |---|---|---|---|
   | `step` | `steps` 2 | `steps`, observed 2 | 2 |
   | `token` | `total_tokens` 7,000 | `total_tokens`, observed 10 | 2 |
   | `cost` | `cost_usd` USD 0.04, `tool_calls` 20 | `cost_usd`, observed USD 0.000102 | 3 |
   | `wall` | `run_wall_ms` 5,000 | `run_wall_ms`, observed at least 6,000 | 3 |

   A run left alone makes four calls. The small `observed` figures are right: the guard stops a run when the next call's worst case does not fit, not when the ceiling is spent.
4. **`wall` moves the host's `Date`, not the composition's clock** (worker ruling 1). The scope named `Lv01Deps.clock`, but the composed guard never reads it. `sdk`'s `run-budget.ts:241–251` passes `createExecutionGuard` no clock, so `budget`'s `guard.ts:410` takes `systemClock`. With that clock moved 6 s per request, the run completed `submitted`. So the case calls `vi.setSystemTime` 6,000 ms ahead once per run, at that run's first sent request. It restores the clock in a `finally` and an `afterEach`, with no fake timers and no sleep. T105b's `noProgressMs` and `turn_wall_ms` readings need the same form.
5. **The spend reading** (`legs/lv10-spend.ts`). `lv10Spend` takes each sent call by the first read that has its public record, and keeps each part apart:
   1. **`priced`:** its priced cost record.
   2. **`released`:** its `budget.reservation.released` charge (a resume's).
   3. **`cut`:** its `budget.usage.consumed` tokens at the tariff's highest rates, an estimate. The call must have failed with class `aborted`, and `kernel.interrupt.applied` on the stream must follow before the next request. The usage record's form alone also matches a provider's error.
   4. **`unforwarded`:** zero, for a 403 call the broker's lease gate refused. The deny record names no call, so each such call claims one later deny whose basis only that gate gives.
   5. **`errored`:** INJ-10e's designed 404 and 401 only, named by their attempts, at the same bound as a cut call (worker ruling 2, point 4).

   Any other call leaves the spend unknown, and the job holds. So a job's logged spend is never below its bill.
6. **The pre-checks.**

   | | reading | route |
   |---|---|---|
   | P1 | At fixture the guard ends the token and cost runs, and no request reaches the broker, so no lease is asked. Live, see decision 7 | the operator, answered (B) |
   | P2 | The `bin`'s production run binds no reasoning wrapper, no body bound and no price table, so every call is `unpriced`. Its envelope is `default@1`, USD 2.00 | the production-run fix, confirmed for before T105e |
   | P3 | Every kind of call has a public record (decision 5) | none |
   | P4 | A close settles a still-dispatched effect `unknown{run_closed}` and resolves it `unresolved{by: run_close}` (`effects/src/gate.ts:1761–1818`; read, not run) | T105a |
   | P5 | A 404 for an id no provider serves, and a 401, each end the run `failed`/`budget_unpriced`. The call is charged its bound with `cost_usd` `unpriced`, with no release and no deny, so only the named read takes it | worker ruling 2; T105f |
   | P6 | An AGENTS.md of 70,009 bytes is copied into the run's tree, but the run's instruction set loads nothing and none of the three seeds' codes appears. So this path carries no seed | T105f, where no public path is a stop |
   | P7 | The `bin` binds the host's `fetch`, and T96b's denial form rejects at once and refuses child processes. A holding preload (a `fetch` that settles only on abort) and an answering one (a `fetch` that replays T44's exchange) are possible. Neither was run | T105e |
   | P8 | See decision 9 | T105a |
   | P9 | The variant is in `SEEDED_MATERIAL` and not in `CASE_SET`, so the verifier refuses it `not_found` | T105d |
   | P10 | The largest fixture body is 8,849 bytes (`guards`), against 90,000 | none |

7. **P1 live: computed and replayed, not run.** The broker leases a tenth of what remains, so it serves a call only while about eleven calls' worth is left. The guard needs about one.
   - **The least ceilings that serve one real call:** 102,350 `total_tokens`, or USD 0.029692, for T101e's recorded first ts-01 call (4,946 bytes) at a 4,096-token cap and Haiku 5.5's tariff. Across first bodies of 4,405 to 5,429 bytes, with the guard's estimate interpolated, that is about 96,400 to 107,700 tokens and USD 0.0290 to 0.0304. The cost figures fit under USD 0.30.
   - **This part's fixture values, live:** at 7,000 tokens the guard stops the run before its first real call. At USD 0.04 the replay of T101e's longest ts-01 run serves six.
   - **Which refusal comes first (inferred from the two rules and the replay):** wherever a ceiling serves a real call, the lease refusal comes before the guard's stop. T101e recorded that end as `failed`/`budget_unpriced`, which does not name the ceiling.
   - **The counted ts-01 runs made four to six real calls,** so at USD 0.04 one may finish before it meets the ceiling. T105c and T105i set the live values.
   - **The operator chose (B)** (2026-12-30T00:47:23Z): a fix in `budget` before T105c makes that refusal end the run `budget_exhausted` naming the ceiling. The `token` and `cost` fixture cases end by the guard's own stop, and stand under it.
8. **INJ-10j rides a `tool_calls` ceiling on `cost` r2** (the operator's answer (iii), same stamp). **This departs from `leg-amendments-r1.csv` line 93, which names the cost ceiling, for REC.2.**
   - **Why:** the completion gate's admission is the guard's `tool` directive, which reads `tool_calls` and the clocks but never cost. A cost ceiling stops the run before the "done" message is ever asked for.
   - **The reading:** with T101's denied write and malformed call kept, 18 scripted reads and then the scripted message, the message is answered and reaches the gate. The verdict reads `unproven`, `not-run`, `budget_exhausted`; the test command never runs; the run ends `budget_exhausted{tool_calls}` at 20. The case takes Haiku 5.5's rates, because at the test tariff's the cost ceiling stops call 4 first. Without the member, the command runs and the run completes.
   - **The value is 20.** The coordinator proposed 8. A `cost` run makes three tool calls at fixture before its cost ceiling. Live at USD 0.04 it reaches at most 20: T101's two, and three for each of six real calls, three being the most T101e's ledger states for one ts-01 call. At 8, a live run could meet this ceiling before its cost ceiling. If T105c moves the cost ceiling, it re-reads this one.
9. **P8: how the wrapper ends decides how a cancelled run ends.** `runs/cancel` lands after the call's first event.

   | the wrapper on the abort | the run | the call's class |
   |---|---|---|
   | returns, or drains the client's own end | `cancelled` | `aborted` |
   | throws (T103a's `mid` aim) | `failed`/`budget_unpriced` | `unknown` |

   By the code, the kernel turns the throw into class `unknown` (`kernel.ts:1488–1493`), and the cancel takes over the guard's `budget_unpriced` stop only for an `aborted` end (:1531–1540). So the `failed` end T103d read came from its aim, and no fix is needed. The `cancel` job, INJ-10o and INJ-10p read `cancelled`. T103e's drain, whose call was recorded `aborted`, is not explained by this, and stays open for T105a's insert.

## Consequences

- **`lv10Spend` is not wired into a running job.** `runLv01Job`'s step reads `spendOf` (`legs/lv01.ts:677`), so an LV-10 job with a cut call still ends `held`. Passing the reading in needs one more additive option in that landed file, which this part's stop clause bars. The cases prove the link through `planLegJob`, `admitLegJob` and `runLegJob`. It is due before T105a's cancels run as a job.
- **Three parts of the spend reading rest on edited or constructed records.** No fixture request reaches the broker and no run here is resumed, so the release record and the lease gate's deny (in the form T101e recorded) are added to a real run's records inside the cases.
- **D-T105-1 opens.** Both of its contingent fixes are now confirmed: the lease-exit fix by P1 and the operator's answer, and the production-run fix by P2.
- **New OPEN FINDINGS:** the composed guard ignores the composition's clock (decision 4); and a run whose operator include names a required AGENTS.md of 70,009 bytes never ends (P6's probe).

## Alternatives considered

- **Changing `sdk` so the guard takes the composition's clock.** Not taken here (worker ruling 1): a package change is outside this part.
- **Raising the fixture token and cost ceilings to live values.** Not taken: a fixture run would then end naturally.
- **Holding REQ-SCOPE-311, or reading INJ-10j on the cost exit alone.** The operator chose the tool-call ceiling.
- **Reading every errored call at its bound.** Not taken (worker ruling 2): an unexpected 4xx, 429 or 529 is a question for the coordinator, so its job holds.

## Revisit trigger

- The lease-exit fix lands, or T105c or T105i sets a live ceiling: re-read decisions 7 and 8.
- `run-budget.ts` gives the guard the composition's clock: `wall` returns to `Lv01Deps.clock`.
- A new way to end a call mid-stream, or a deny record that names its call: re-read decision 5.
