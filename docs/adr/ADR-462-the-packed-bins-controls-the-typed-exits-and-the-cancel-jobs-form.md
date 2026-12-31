# ADR-462: The packed `bin` over the production start, its controls, the typed exits and the cancel job's form

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** T105e, chain row 109e, under rulings 1 to 3 for T105e.
- **Requirement ids:** none. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts`, the `bin` or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes:
  - **New files:** `test/legs/lv10-bin.ts`, `legs/lv10-exits.ts`, `legs/lv10-bin.test.ts`, `test/lv10-bin-real.test.ts` and `test/fixtures/lv10-bin-denial.mjs`.
  - **Landed files, changed additively:** `legs/lv01.ts`, `legs/lv10.ts`, `legs/lv10-cancel.ts`, `legs/lv10-fixture.ts` and `legs/seams.ts` (decision 8), and the expectations of four landed case files.
- **Builds on:** ADR-375 (the exit table), ADR-376 (`run wait`), ADR-377 (the signals and the drain), ADR-393 (the A5 seam), ADR-399 (the shipped entry), ADR-403 and ADR-404 (the installation and the configured start), ADR-409 (the `bin`-path rows), ADR-453 (LV-10's jobs and spend), ADR-454 (the cancels), ADR-458 (what a drained run closes) and ADR-461 (the document's four members).
- **Consumers:** FIX.25, T105g, T105h, T105i, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T105e.md`.

## Context

An operator stops a headless run in four ways: Ctrl-C, a termination signal, a wait that runs out, or a reader that goes away. INJ-10i asks that the first two cancel the run and the last two leave it to be resumed. Until now this had been read only over test compositions. The packed `bin` had never placed a run on the production start in a landed case.

LV-10's `cancel` job needs those controls as its first three steps. They run in the `bin`'s own process, so they cannot be subjects of the job's eval.

## Decision

1. **The configured installation** (`installed`, `legs/lv10-bin.ts`). Each `bin` run has its own scratch `HOME` with an owner-only `trust/reference-agent.json`, written at run time.
   - It takes LV-10's inputs: the Haiku 5.5 binding, reasoning `off`, the 90,000-byte body bound, the `cancel` job's envelope (USD 0.30, `maxIdenticalToolErrors` 5) and `unattended` admission with no channel.
   - `runs.prices` and `runs.tariff` state one price, since nothing compares the two (ADR-461). A case holds them equal.
   - The `bin` writes the installation record itself, at its first start.
2. **The child and its denial.** The packed `bin` runs with an explicit environment, a fake key made at run time, and its own denial loaded before any other module. The denial follows T96b's and leaves that file alone, since T105's P7 pins its lines.
   - **The model call stays on the host** by P7's holding form: the `bin` binds the denial's `fetch` as its transport, and the request waits there until its signal aborts it.
   - **It records** every network attempt and every child asked for. Only the target manifest's two helpers pass: the sidecar's fork, and `/usr/bin/sandbox-exec` by its exact path. `/bin/ps` stays refused, and no run here asked for it.
   - **The sidecar takes no preload,** so its side is read from the run's own `egress.request.decided` and `egress.journal.gap` records. Any request it did not deny is a finding.
3. **Every `bin` run is a `conversation` run.** The shipped entry gives a coding start no test command, so the packed `bin` refuses one (FIX.24's OPEN FINDINGS line).
4. **The controls, as read on the packed `bin`** (four gated cases, `LV10_BIN_REAL=1`; layer: engineered, on a held model call, never claimed live):

   | control | exit | the run's last record | its cut call |
   |---|---:|---|---|
   | SIGINT, once stdout shows `model.call.requested` | 130 | `ledger.run.cancelled` (`principal`, `operator`), 42 ms after the signal | USD 0.00062175 |
   | SIGTERM, the same | 143 | `ledger.run.cancelled` (`principal`, `operator`), 44 ms after | USD 0.000621875 |
   | `--wait-ms` 10000 runs out | 7 | `ledger.run.suspended` (`host_shutdown`, no wait) | USD 0.0006225 |
   | the reader closed before the first record | 141, `heniochos-cli: stdout/detached` | `ledger.run.suspended` (`host_shutdown`, no wait) | none |

   - A signal goes only to a child this module started, by its own handle; any other process is refused `forbidden`. A signal sent before the first model call ends the run `failed` (`cancel_reason_uncaptured`), so each one waits for stdout.
   - The cases ran twice. All four failed the first time on one wrong expectation in the test file, the ceiling's decimal spelling. The one further run ADR-345 allows passed, with the same exits, last records and charges.
5. **The closed reader stops the run before its first turn.** The client's first write breaks the pipe, the client detaches, and the drain suspends the run with `modelCalls` 0. Nothing was sent, so its spend is a known zero and the job goes on. **FIX.25's resume of that run therefore makes the run's first call.**
   - The closed reader's cut call is shown only through the A5 seam, in the form `seam` at the fixture tariff (USD 0.004459). There the reader closes while the call is held. It is never the `bin`'s reading.
6. **The resume is not here.** Rulings 2 and 3 move it to FIX.25, after a probe found that it does not work as the contract expects.
   - **The first probe,** one start with its call answered from the recorded exchange: exit 0, 32 records, `ledger.run.completed`.
   - **The second probe,** one start with its call held and `--wait-ms` 5000, then `run wait` on a new process. The first exited 7 and left the run suspended at record 33. The second exited 7 at once with `observed: suspended`, and appended nothing.
   - **The cause, read at fixture and not on the packed `bin`:** a wait started at once reads the suspended head and answers 7 before the start-up sweep has resumed the run (ADR-376 decision 7). The client then closes the engine, which stops the sweep. Left alone, the next engine resumes the same run to `completed`.
   - **No hold in the harness.** Holding the `bin`'s stdout until the run had resumed would have made the reading pass. No operator's process does that, so the case would have hidden the defect.
7. **The typed exits** (`exitOf`, `legs/lv10-exits.ts`) are T96's `exitCodeOf` over a run's last record. A run read back with no end, or an outcome its record does not hold, exits 8. LV-10's fixture throws on any run whose exit is 0 without a completion.

   | job | its runs' terminals | exits |
   |---|---|---|
   | `step`, `token`, `cost`, `wall` | `budget_exhausted` | 5 |
   | `guard` | `failed`, cause `subject` | 4 |
   | `cancel` in process | `cancelled` at r4 and r5; the three runs with no condition `completed` | 10; 0 |
   | `c10b` | `failed` (`verification_failed`) | 4 |

   None of these jobs' own runs ends `refused`. The table's row reads that exit, 3.
8. **The `cancel` job's form.** One leg job of five steps. Steps 1 to 3 run outside the eval, one at a time, each after the job's own STOP-PAID read. Steps 4 and 5 are the eval's.
   - **The mapping T105i's evidence reads:** the job's replicate 4 (mid-stream) is the eval's trial 1, and replicate 5 (mid-tool) is trial 2 (`trialConditions`). The eval is asked for two replicates.
   - **A step with a finding, or with a spend its records do not give, holds the job.** The eval then never starts, and the job ends without a report.
   - **`Lv01Deps.outside`** (`legs/lv01.ts`) is the one change to the job path. The landed path starts the eval before the first step and gives every step to a trial, so a `bin` process could only have run as a trial. Unset, the eval request is byte-equal to the landed one and the eval still starts before the first step; one case holds both.
   - **In the matrix the three steps run through the A5 seam,** since the packed `bin` places its runs on the real sandbox. Each step names its form, `seam` or `bin`.
   - `runLv10Job` still refuses the job without its first steps. `LV10_PLACEMENT` now gives r1 to r3 their conditions, and `headless()` gives a `signal` that is never sent unless called.
9. **The spend** (`spendAt`) is `lv10Spend` as landed, over a composition reopened on the run's home once its process has ended.
   - An in-process drain closes the cut call itself, so its charge is `budget.usage.consumed`'s bound (`cut`), an estimate. No `budget.reservation.released` follows. This corrects the contract's deliverable 5.
   - That composition refuses every launch, so its own sweep resumes nothing. The read throws if the run's records changed.
10. **The `bin`-path observations** for ADR-409's rows, for T121 and REC.2. None is an LV-10 claim, and T105g's report takes them from here.

    | row | what the four gated runs show |
    |---|---|
    | REQ-DX-315 | neither the prompt nor the key is in clear in any file of the run's world, its store included |
    | REQ-DX-317 | each run took one UTF-8 prompt on standard input, with no terminal. A malformed request was not tried on the `bin` |
    | REQ-DX-318 | SIGINT, SIGTERM and `--wait-ms`: a hello, a receipt, the events and one result, last, in one schema with an unbroken sequence. The closed reader: nothing. No call was answered, so no content or provisional delta was seen |
    | REQ-DX-301 | only `run` was used; no unavailable feature was asked for, so no refusal was read |
    | REQ-DX-311 | not read: no run made a diff and no command asked for one |

## Consequences

- **D-T105-1 and D-T96b-3 are met in part.** D-T96-3 and D-T96b-1 stay OPEN: their legs are live, and the resume through the CLI is FIX.25's.
- **T105i's evidence must join the job's replicates to the eval's trials** by decision 8's mapping, and must not look for trials 3 to 5.
- **FIX.24's refused start is not explained.** Its probe file is gone. The document of FIX.24's landed packed case differs from this one in its admission (`interactive` with a channel), its model and tariff (the fixture's) and its environment (the XDG roots set). None of these was tried as the cause.
- **Not shown here:** a live model behind the `bin`; a `bin` step inside a whole job; a resumed run; a signal while a tool runs in the `bin`.

## Alternatives considered

- **Closing the reader later on the `bin`,** so that its call would be cut. Not taken: a real process learns of a broken pipe only by writing, and none is pending while the call is held. That is read from `headless-entry.ts`, not from a run.
- **The three steps as eval trials with an odd subject.** Not taken: the eval would score a process it did not start.
- **Changing T96b's denial.** Not taken: T105's P7 pins its lines.

## Revisit trigger

- FIX.25 lands: add the resume to steps 2 and 3, and read `/bin/ps` on a real resume.
- T96's exit table or the drain's records change: read `exitOf` and `spendAt` again.
- The shipped entry gives a coding start its test command: decide whether the `bin` steps should be coding runs.
