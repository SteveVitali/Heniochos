# ADR-467: LV-10's real pre-flight, its fixture twin and refusal case, and the principal a store's scan takes

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** T105h.1, chain row 109h (BUILD_INDEX `109h.1`), a run-time insert of T105's, under ruling 1 and worker rulings 1 and 2 for T105h.1.
- **Requirement ids:** none. The contract stamps none; LV-10's rows close at `live-executed` only in T105i's paid runs.
- **Spec:** §3.4.2 and §3.7 (macOS 14.4). Nothing changes in the spec, a schema, the registry, `contracts`, the catalogue or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes. New: `test/lv10-preflight.ts`, `test/lv10-preflight.test.ts` and `test/lv10-real.test.ts`. One landed file changes: `test/copy-scan.ts` (T105h's, decision 7). Nothing is written under `docs/build/reports/`.
- **Builds on:** ADR-345 (the real-backend harness rules and the teardown), ADR-408 (the runtime's abort, recorded and never retried here), ADR-430, ADR-440 and ADR-451 (the earlier legs' pre-flights; ADR-451's form is this one's), ADR-432 (the engine child), and LV-10's own ADR-453, ADR-454, ADR-457 to ADR-460 and ADR-462 to ADR-465.
- **Amends:** ADR-466, decision 2 (the byte scan of every store), by decision 7 here.
- **Consumers:** T105i. It re-runs this pre-flight once over its own build before `PAID-READY`, and takes the row list below to the operator.
- **Evidence:** the run ledger `docs/build/runs/T105h.1.md` (both real runs, by name and count); `test/lv10-preflight.test.ts` (8 cases); nine mutants, named there and never committed.

## Context

T105 to T105h built LV-10 whole at fixture: seven jobs, their conditions and entries, the table that reads 59 rows, the reports and the claims. No whole job had met the real sandbox. LV-05's pre-flight (ADR-451) had found four landed readings that only the real form broke, and T105i's jobs are paid. So the leg runs once on real `/usr/bin/sandbox-exec` first, with the fixture model and no paid call. Its product is the list of rows that read otherwise there than T105g's table expects.

## Decision

1. **One composition for both forms** (`preflight(form, …)`, `test/lv10-preflight.ts`). The seven jobs run in order, one at a time, through `collectLv10`, then their rows, reports and claims are read. The real case and its twin both call it, so the twin runs all of it but the backend, the packed `bin` and the held clock.
2. **Each placed condition meets the backend once** (`PREFLIGHT_JOBS`): `step` 4 runs, `guards` 5, `token` 1, `cost` 4, `wall` 2, `c10b` 3 and `cancel` 5. LV-05's pre-flight ran each job once. LV-10's placement gives each replicate a condition of its own, so at one run a job most conditions would first meet the real backend in a paid run. `c10b` runs at its own three, since `runC10b` takes no other count.
3. **What the real form needs beyond the fixture's,** job by job. T105i's composition gives the same:

   | job | what it is given |
   |---|---|
   | every in-process job | `deps.sandbox`, always, as the composition's own backend. `lv01Run` applies a run's injected placement only over a given one, so without it INJ-10q's is dropped and nothing says so. The entries take the same backend through `Lv10Collect.sandbox` |
   | `guards`, `cancel` | none of the fixture's stand-ins (`timingOut`, `outlasting`): the commands run until their own timeout or their stop |
   | `cost` | `toBroker`'s transport, and a tariff whose rates are read as each run is charged, for INJ-10j's |
   | `wall` | the host's `Date`, held from r2's first request and passed once its `shell` is dispatched (ADR-459 decision 9), and put back as the job ends |
   | `c10b` | `EngineInput.real`, and a bound of 300 s on each line its step waits for |
   | `cancel` | `binStep` for its first three steps, and `storeScan` for their stores (decision 7) |
   | the file that runs them | `legs/loopback.ts` as its first import, not `no-network.ts`. Under the latter `cost` r3's refused requests cannot cross to their run's own broker, and r3 and r4 end `failed/budget_unpriced` |

4. **`lv10Deps` sets a job's envelope whatever its caller gives** (`legs/lv10.ts:122`). A composition therefore cannot give the `token` and `cost` jobs their live ceilings (ADR-459 decision 10). T105i changes that line. It is not changed here.
5. **What must hold, and what is only named** (`problems`, `rowsOtherwise`, `differences`).
   - **Must hold,** or the case fails: each run's designed end (`ENDS`), each trial scored, no death by a signal and no abort line, no group stopped, unconfirmed or in a fence file no run names, no permit beyond loopback, each kill its own handle's, INJ-10q's placement applied, every job reported, no report held, and each claim equal to its row's reading.
   - **Only named:** a row that reads otherwise than the table, and a cell that reads otherwise than at fixture. No landed reading is loosened to turn one.
   - **`wall` r1 may end at its ceiling or at its failed verification,** since it races 5 s (worker ruling 1). The other ends are fixed. A subject that would complete ends `failed/verification_failed`, since only the fixture backend answers the world's test command (ADR-451 decision 13).
6. **It is never admitted paid, and never starts beside a real key.** `paidFindings` refuses a job `forbidden` at `["admission"]` before any run where its STOP-PAID is no per-test root's, its admission holds the provider's key, or INJ-10e's form is not the fixture's. The real case refuses to start while `ANTHROPIC_API_KEY` is set. It reads that the key is present and never its value.
7. **A `bin` step's store is scanned under its own run's principal** (amending ADR-466's decision 2; worker ruling 2). `copyScan` proves it read a store by finding the run's principal in the files and in the records. It looked for the fixture world's `principal-1`. An installed `bin` draws its own principal at its first start (`packages/sdk/src/defaults/host.ts:559`), so the scan of its store missed both controls, and the first run's `cancel` report was held.
   - `copyScan` takes an optional `principal` (`test/copy-scan.ts:21`), `principal-1` by default. Its two landed calls are unchanged.
   - `storeScan(runs, canaries)` (`test/lv10-preflight.ts`) makes the choice, once, for this file and T105i's. A `bin` step's store takes the principal its run's first record names, read from the step's records and never from the copy scanned.
   - Every other store keeps the default, so an in-process store under an unexpected principal is still held.
   - A `bin` step whose first record names no principal is held, and its store is not scanned. There is no fall-back.
8. **The two runs,** each by the file's `COMMAND` under `env -i`, on AC power, with no host sleep, on macOS 14.4 (23E214) at both ends:

   | run | commit | time | result |
   |---|---|---|---|
   | 1 | `952a35d6` | 22:26:35Z to 22:32:00Z, 325 s | exit 1: `cancel`'s report held (decision 7), nothing else |
   | 2 | `e3c1d768` | 22:48:09Z to 22:53:32Z, 324 s | exit 0 |

   The two agree on every run's end, every cell and every row. Run 2 is the passing reading, and the one T105i compares its own with:
   - **The row list is empty.** Of 59 rows 23 pass, 24 are `not-run` and 12 hold, and of the spine's 14, 4, 5 and 5, as T105g's real form expects. REQ-KRN-135 (`guards` r5) and REQ-RUN-342 (`wall` r2), which the fixture leaves `not-run`, pass.
   - **The cells:** 326 read as at fixture. One more, `lv10/guards/r5/REQ-KRN-135`, exists only on the real form, and passes.
   - **The ends** are the designed ones. `wall` r1 ended at its failed verification and not at its ceiling.
   - **The egress:** three decisions, `cost` r3's, each a route denied `budget_exhausted` with 403. Nothing was permitted.
   - **The fence and the kills:** 58 fence rows, none stopped or unconfirmed. `c10b`'s three children each died by their own handle's `SIGKILL`, drained, and their runs resumed to `failed/verification_failed`. No other death by a signal, and no abort line.
9. **The held clock on the real backend.** In both runs INJ-10q's `edit` settled `unknown{stop_unacknowledged}`, its `shell` was dispatched and settled `unknown{run_closed}`, and the run ended `budget_exhausted{run_wall_ms}`. No lease, grant, deadline, broker decision or order of records went wrong while `Date` was held, about 35 s of real time.

## What the runs do not show

- **A fence row stamped by a held clock.** No fenced command started while `Date` was held: r2's `edit` and `shell` are both answered by the injected placement. The paid run is where one could first be read.
- **An entry's command on the real backend.** The entries' runs were built over it and started no command.
- **Anything a live model does.** Every answer was a recorded or scripted one, so the row list says what the real form can read, not what a paid run will.

## Consequences

- T105i's spend rests on a table that the real backend reads as it was written: no row needs a ruling before its `PAID-GO` on this pre-flight's account.
- T105i imports `storeScan` for its job file. With `copyScan`'s default alone, its paid `cancel` report would be held, which in run 1 turned the claims of 38 rows.
- The twin adds about a minute and a half to `reference-agent`'s tests on each Node line.
- D-T105-1 is met in part and stays OPEN for T105i.

## Alternatives considered

- **One run a job,** as the reviewed text had it. Rejected by ruling 1 (decision 2).
- **A longer `wall` ceiling on the real clock,** so no case moves the host's `Date`. Rejected by worker ruling 1: it would show another run than the one T105i pays for.
- **A copy of the scan for `bin` stores,** or dropping their control. Rejected: a second scan could drift from the first, and without its control a clean scan does not show that it read anything.
- **The run's own principal for every store.** Rejected by worker ruling 2: an in-process store under an unexpected principal would then pass.
- **Taking the principal from the copy.** Rejected: a store that is not that run's would then vouch for itself.

## Revisit trigger

- T105i's re-run reads a row or a cell otherwise than run 2 did, or meets a death by a signal.
- The world gives the real backend a test command it can run, so the designed ends of decision 5 move.
- `lv10Deps` takes its caller's envelope (decision 4), so `ENDS` must be read again.
