# ADR-460: CELL-10b, killed mid-retry and resumed in the engine child

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** T105d, chain row 109d, under ruling 1 and worker ruling 3 for T105d.
- **Requirement ids:** none. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts` or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes:
  - **New files:** `test/legs/lv10-c10b.ts` and `legs/lv10-c10b.test.ts`.
  - **Landed files, changed additively:** `legs/lv02-kill.ts`, `test/lv02-engine.child.ts`, `legs/lv02.ts` and `legs/lv01.ts` (decision 6); and `legs/lv05-custody.ts`, with one case in its `lv05-custody.test.ts` (decision 9).
- **Builds on:** ADR-394 (the variant case), ADR-432 (the engine child and the kill step), ADR-433 (the eval subject after a restart, and its bound), ADR-434 (the mid-step point and the kill-and-resume step), ADR-435 (the run checks and the re-attach), ADR-437, ADR-442, ADR-446 (`EngineJob.leg`), ADR-453 (LV-10's jobs) and ADR-458 (the closing group).
- **Consumers:** T105g, T105h, T105i, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T105d.md`.

## Context

A run whose verifier keeps failing retries a fixed number of times and then ends as failed. CELL-10b asks whether a crash in the middle of those retries hands any of them back (REQ-KRN-616, REQ-KRN-617). Its case is T100a's `ts-04-verify-retry-never-passing`, which no repair can pass.

LV-02's engine child already kills a run and resumes it. It knew nothing of verification rounds, of a case outside `CASE_SET`, or of another leg's job. The fixture backend also answers every test command as passed, so at fixture no round could fail.

## Decision

1. **The `retry` aim** (`retryAim`, `legs/lv10-c10b.ts`). It holds where `mid` holds: after `model.call.requested` and its reservation, before the transport. The request it holds is the first after the run's first failed round.
   - **What arms it is the store.** At each commit to the run, the child reads the run's records for the first `verify.task.verdict` that decided `retry` over at least one verdict. Nothing is read from the gate's memory, and no file is polled.
   - **A request that arrives before that notification is held** until the round's record has been read, never on a timer.
   - A run with no engine store behind it is refused. The aim belongs to a job, whose eval resumes the run.
2. **The variant** (`EngineJob.variant`). The child takes the variant cases of the named `SEEDED_MATERIAL` entry in place of `CASE_SET`, in three reads:
   - the subject's files;
   - the eval request, through one option on `lv01Eval`;
   - the fixture backend (`withFailing`). Each placement holds the variant's tests, and its test command answers exit 1, a receipt with one failed assertion, and reward `passed` 0. The landed backend still runs and records every command. The wrapper sits under `withSources`, so a re-attached placement fails the same way.
3. **Two dataset versions, both recorded here.** The job is admitted under the governing pre-registration, whose dataset does not hold the variant: admission checks the record, not the case.

   | dataset | version |
   |---|---|
   | the pre-registration's (FIX.14's record) | `sha256:ff3c4374c978c39c3f0a18f02633633cb7573087d74a2786c119dd08e95ea908` |
   | this job's, holding the variant alone | `sha256:1156191cbba3c40d855bff4635a70ab786e3d52c7d49f1c96d0d3acb84def681` |

4. **The job** (`runC10b`) is `runLv02Job` over LV-10's `c10b`, K = 3. `runLv02Job` now also takes a `HostedJob`: a job of another leg, with its own key, leg and aim. The plan's cell is CELL-10b, so a re-run draws that cell's 3. The child's own defaults already give the job's envelope: USD 0.30, `maxIdenticalToolErrors` 5 and reasoning `off`.
5. **The attempts are read from the run's records** (`attemptsOf`, `attemptHolds`), split at the last record of the kill's own copy. Every child re-attaches the recorded placement, so the resumed run judges its remaining rounds at fixture. Each of the three replicates reads the same:

   | reading | value |
   |---|---|
   | rounds before the kill | 1, `retry` 1 of 3 |
   | rounds after the restart | 2: `retry` 2 of 3, then `block` |
   | the gate's bound, as its own decision records it | 3 |
   | test commands run | 3, one a round |
   | the run's end | `failed/verification_failed` |
   | the trial | scored, assertion false |

   The stop is the gate's own `block` record. The case keeps no count that could stand in for it.
6. **Every change to a landed file is an option that is off by default.**

   | option | unset |
   |---|---|
   | `EngineInput.aim: "retry"` (`legs/lv02-kill.ts`) | the other aims read as they landed |
   | `EngineJob.variant` (`legs/lv02-kill.ts`) | `CASE_SET` and the landed backend |
   | `HostedJob`, and `lv02Input`'s `leg` (`legs/lv02.ts`) | leg LV-02, and the aim of `LV02_AIMS` |
   | `lv01Eval`'s `cases` (`legs/lv01.ts`) | `CASE_SET`; LV-01's eval request is byte-equal |

7. **One call a run is scripted, and named as scripted.** Ruling 1 for T105d, point 5, expected the recorded exchanges to end before the bound. They do not: the child's transport answers each request with its own replay. The fixture job still scripts call 1, through the landed `at` and `edit` members, as an edit of the variant's `README.md`, which no test reads. It makes each run a repair before its first round, and it shows that the workspace holds the variant's files. The cut-off call, call 3, is a replayed one that never reached the transport.
8. **The spend** is `lv02Spend`, unchanged: the priced calls plus the cut-off call's charge at its bound. It leaves the scripted call out, as it does for LV-02.
9. **A held HOST-05c cell prints its reason** (`sayHeld`, `legs/lv05-custody.ts`; worker ruling 3 for T105d). This is LV-05's cell, not this job's. In this ticket's first final gate one such cell was held, and nothing said which child failed or why.
   - When the cell is held, it now prints its id, its `why`, and for each failed case of each child the case's title and the first line of its failure message, at most 300 characters.
   - It prints to standard output alone, and nothing for an observed cell. The repository's root and the temporary root are printed as `<repo>` and `<tmp>`.
   - The cell, the report and every landed assertion are unchanged.

## Consequences

- **D-T105-1 is met in part:** CELL-10b's job at fixture. **D-T87a-4 and D-T89-1 stay OPEN:** their legs are live, and T105i's.
- **T105i's live run reads the same checks.** `attemptHolds` compares with the bound the gate recorded, not with a constant.
- **Not shown here:** a live model's repairs, a kill on the real backend (T105h's pre-flight), and a verifier that cannot be read, which would end `verification_unavailable`.

## Alternatives considered

- **Arming the aim on the first repair request seen by the wrapper.** Not taken: a request says nothing about whether a round was recorded, so the kill could land before the round it is meant to follow.
- **Adding the variant to `CASE_SET`.** Not taken: it would change LV-01's manifest and the pre-registered dataset.
- **Leaving the re-attach out.** The resumed run would then show no round after the restart, which is the reading the cell exists for.
- **A script for every call past the first.** Not taken: the replay answers them, and a script in the resumed child would need one more option.

## Revisit trigger

- The completion gate's round bound or its decision record changes: read `attemptsOf` again.
- The governing pre-registration is replaced: record its dataset version beside this job's again.
- `CASE_SET` takes the variant in: drop `EngineJob.variant` and `lv01Eval`'s option.
