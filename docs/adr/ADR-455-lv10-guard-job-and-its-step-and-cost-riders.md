# ADR-455: LV-10's guard job and its riders on `step` and `cost`

- **Status:** Accepted
- **Date:** 2026-12-30
- **Ticket:** T105b, chain row 109b, under ruling 1 for T105b and worker rulings 1 to 3 for T105b.
- **Requirement ids:** none. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts` or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes:
  - **New files:** `test/legs/lv10-guards.ts` and `legs/lv10-guards.test.ts`.
  - **T105a's files, extended:** `legs/lv10-cancel.ts` (the placement) and `legs/lv10-fixture.ts`. Their cases are unchanged.
  - **One other landed file, changed additively:** `test/legs/lv01.ts`. `Lv01Request` gains `summariser?` (:173–174), passed to the run's seams (:396).
  - **LV-02's two-writers case, fixed (decision 12):** `test/lv02-engine.child.ts`, `legs/lv02-kill.ts`, `legs/lv02-matrix.ts` and `legs/lv02-matrix.test.ts`.
- **Builds on:** ADR-220 (the envelope and each limit's check point), ADR-238 (the stop kind), ADR-254 (the summariser's charge and eviction), ADR-257 (the trip's record), ADR-302 (a failed `prepare` check), ADR-310 (no plan binds a summariser), ADR-392 (the scripted slot), ADR-393 (the seams), ADR-409 (T101's run path), ADR-435 (LV-02's second writer), ADR-436 (a run request's overlay), ADR-453 and ADR-454. The finding below reads ADR-317 and ADR-339.
- **Consumers:** T105c (the `cost` job), T105g to T105i, FIX.23, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T105b.md`.

## Context

LV-10 checks that a run which keeps failing is stopped by the right guard, and that three edge conditions hold near the step and cost ceilings. This part builds both at fixture, over T44's recorded exchanges with egress denied. Running the whole leg suite beside it showed two LV-02 fixture failures that this part's change cannot cause. One was a test's timing and is fixed here. The other led to a product defect, which has its own ticket.

## Decision

1. **The guard job's split** (INJ-10k: the leg ticket records it). Every failure is scripted through FIX.7's slot from the first ordinal, before any real call.

   | run | the scripted calls | guard | the run ends |
   |---|---|---|---|
   | r1 | three responses, each with one call whose arguments are not one JSON object | `maxConsecutiveMalformed` at 3 | `failed/malformed_output_limit` |
   | r2 | `write`, `edit` and `shell`, each failing its own argument check | `maxConsecutiveMalformed` at 3 | `failed/malformed_output_limit` |
   | r3 | five failures, no two alike | `maxConsecutiveToolErrors` at 5 | `failed/tool_error_limit` |
   | r4 | one `read` of an absent file, three times | `maxIdenticalToolErrors` at 3 | `failed/tool_error_limit` |
   | r5 | a `shell` that reaches its own timeout, 6,000 ms, past the job's window of 5,000 | `noProgressMs` | `failed/no_progress` |

   Each run holds one `budget.guard.tripped`, before its last record. For r1 to r4 its counter equals the failed calls the run's own records hold.
2. **"Differing" means what the guard means: another pair of tool and error.** The contract asks for five different registered errors. Without `glob` and `grep` (D-T101e-6) only four can be reached here. r3 uses `read` `execution_failed`, `read` `sandbox_refused`, `write` `precondition_failed`, `edit` `execution_failed` and `shell` `timeout`. The guard counts an identical failure by that pair, so none repeats.
3. **r2 to r4 make their calls in one response.** The job's window of 5 s is real time and a loaded host uses it up. At a 1-minute load of 22, r1 to r4 took about 1.0 s from the run's request to its first call and 1.1 to 1.4 s from there to its end. The guard reads the window at every step and at every tool call, so one response narrows the risk and does not remove it. A run that did pass the window would end `no_progress` and fail the case.
4. **r5 moves the host's `Date` once,** as its command reaches its timeout (ADR-453 decision 4), and the case restores it. The fixture placement runs no process: `timingOut` answers a `tail` as killed by its timeout. The same form refuses a directory's read as the macOS handle does.
5. **INJ-10l is `step` r2.** A `shell` asks for 1,860,000 ms. The call's own record and the placement's request both hold 1,800,000, and the stop asked for is `hard`. Nothing waits for it.
6. **INJ-10n is `step` r4.** The slot's script is the replay wrapper (`scriptModelClient`). It is armed at ordinal 3, the one after the ceiling of 2. The run ends `budget_exhausted{steps}` after two calls and the answer is never used.
7. **INJ-10m's first half is `step` r3.** An overlay replaces the `compact` component's knobs for that run, and the new option binds a summariser.
   - **The reading:** call 1 is step 1. Call 2 is the summary, charged one model call, its tokens and its cost, purpose `compaction`, with `steps` still 1. Call 3 is step 2. A second summary, call 4, comes before the refused step 3. The run ends at two steps with four calls.
   - **What it shows:** a test configuration's summariser. No shipped plan binds one, so a shipped run compacts with no model call.
   - **The trigger sits in a narrow band.** Before step 2 only the task's message can be summarised, which saves about 258 units of the counter. The trigger and the target are set in the middle of that band. The prompt names the eval root once, so the setting adds that path's length. It held at roots 58 and 142 characters longer.
   - **Step 1 is scripted** (a `read` of the case's harness file), so the request before step 2 has one size.
8. **INJ-10m's second half is `cost` r4.** `summaryMaxTokens` is 128,000, so the summary call's own bound passes the USD 0.04 ceiling and a main call's does not. The guard refuses it before any lease. Ordinal 3 has no request and no reservation, the record applies `evict` with the summariser's role and no summary, and the run goes on at call 4. With a cap of 200 the same run makes the call.
   - **For T105c, the live bound** (ruling 1 for T105b, point 4): at Haiku 5.5's tariff the cap must pass 80,000 tokens at USD 0.04, and the model's most is 128,000. So the form holds only for a cost ceiling up to USD 0.064.
9. **For the live runs (T105c, T105i): `riderHooks` takes the run's window and output reserve.** Its defaults are a fixture run's, 200,000 (the composed run's fallback) and 256. The band was measured on fixture prompts. If a live prompt's size differs, the compaction does not happen, or not one step before the ceiling. That cell is not scorable, and the settings are measured again.
10. **The placement** gains `guards` r1 to r5, `step` r2 to r4 and `cost` r4. `cost` r1 to r3 are T105c's: the placement does not name them, and its check refuses a use of one as another part's.
11. **The pre-reads agree with ruling 1.**

    | | read |
    |---|---|
    | Pb1 | the overlay lowers the trigger for one run; with no role bound the same overlay evicts |
    | Pb2 | `SHELL_TIMEOUT_MS` is 120,000 by default and 1,800,000 at most; `stopKindOf("sandboxed-exec")` is `hard` |
    | Pb3 | the refusal is the guard's own, with no lease asked |
12. **LV-02's two-writers case builds its overlap** (worker rulings 2 and 3, `legs/lv02-matrix.ts:426`). The case asserts that a job run writes while the second writer writes. It failed when the writer started late.
    - **Why:** once the resumed run ends, replicate 2 starts and stops at its first request, which waits for its step. That step cannot open until the writer's own `beside` returns. So a writer that starts after replicate 2's last record has nothing left to meet.
    - **The option:** `overlaps`, set by this case alone. `beside` ends at the writer's first operation, so the step opens. The writer appends its second operation once a job run has moved, waiting at most 30 s. `rest`, a writer step at the next replicate, waits for the writer to finish.
    - **Waiting alone was not enough.** With `beside` still held open, a late writer waited out its bound and the case failed in the same way.
    - INJ-02l's writers do not set the option. The case keeps every assertion.

## Finding: an approval offered but refused just after a restart (FIX.23)

- A run resumed with an approval pending releases its lease and then closes its servers and broker. Until its exit settles, the engine still holds it and offers `approve`, and refuses the answer as `ledger_unavailable`. Nothing is recorded, and the same answer is accepted once the exit settles.
- ADR-317 names this refusal as F7. ADR-339 answers it for a run the engine no longer holds, and not for this span.
- LV-02's `appr` job asks once, so an answer in that span stops the job at its bound. A job stopped that way gives the 94-row reading exactly 21, 41, 32 and 4, 2, 5.
- Nothing is changed here. FIX.23 fixes it, and `approve` in `test/lv02-engine.child.ts` stays as it is so that the defect still shows.

## Consequences

- **D-T105-1 is met in part:** the guard job, INJ-10k, INJ-10l, INJ-10m and INJ-10n, at fixture.
- **The leg report names the scripted slot per cell** (D-FIX.7-1 (9)): T105g's and T105i's.
- **Not shown here:** anything live, a real command stopped at its timeout, and a plan-bound summariser (REC.2, ADR-310).

## Alternatives considered

- **One failing call to a step in r2 to r4.** Built first and green. Not kept: with a step between the calls, r3 took up to 2.2 s from its first call to its last, at a load of 43 to 73.
- **A wider no-progress window for the job.** Not taken: r5 needs it tight, and an envelope is per job.
- **Compacting before the refused step 3 only.** Not taken: that summary comes at the ceiling, not one step before it.
- **Holding the resumed run at its own request until the writer has written.** Not taken: it needs a new hold in the job's child, and `beside` ending early gives the same order.
- **Repeating a refused `approve` in LV-02's child.** Not taken: it would hide the defect FIX.23 fixes.
- **A summariser call near the cost ceiling with an ordinary cap.** Not taken: the broker's lease refuses first and ends the run, so no eviction would show (ruling 1, point 4).

## Revisit trigger

- The prompt, the tool set or the ts-01 or ts-07 task changes: measure the band again (decision 7).
- A plan member binds the summariser: read INJ-10m from the plan.
- The guards' defaults or the shell's maximum change.
- FIX.23 lands: read the finding again.
- FIX.21 changes how a lease's refusal ends a run: re-read decision 8 for T105c.
