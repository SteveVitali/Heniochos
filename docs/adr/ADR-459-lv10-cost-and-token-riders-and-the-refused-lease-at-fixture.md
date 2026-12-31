# ADR-459: LV-10's cost and token riders, INJ-10q, and a refused lease at fixture

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** T105c, chain row 109c, under ruling 1 for T105c and worker ruling 1 for T105c.
- **Requirement ids:** none. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts` or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes:
  - **New files:** `test/legs/lv10-riders.ts`, `legs/lv10-riders.test.ts` and `legs/lv10-broker.test.ts`.
  - **Files of T105 to T105b, extended:** `legs/lv10.ts` (the live ceilings), `legs/lv10-cancel.ts` (the placement), `legs/lv10-fixture.ts`, `legs/lv10-spend.ts` (decision 5) and `legs/lv10-guards.ts` (one function exported).
  - **Two landed cases, changed as worker ruling 1 names them:** `legs/lv10-cancel.test.ts:262` and `legs/lv10-guards.test.ts:250` pinned the placement this part extends.
  - **One other landed file, changed additively:** `legs/seams.ts:75`, one option on `reissue`.
- **Builds on:** ADR-151 and ADR-257 (the meter, the guard's records and the warning), ADR-234 and ADR-365 (the budget notice), ADR-282 and ADR-283 (the completion gate's `exhausted` decision), ADR-328, ADR-330 and ADR-331 (the lease gate, the refusal count and the interrupt), ADR-392 (the scripted slot), ADR-393 (`reissue`), ADR-453 to ADR-455, ADR-457 (a refused lease's typed exit) and ADR-458 (the closing group).
- **Consumers:** T105f, T105g, T105i, T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T105c.md`.

## Context

LV-10 checks that a run which reaches its token or cost ceiling stops there, with its verifier, its failures and its open effects accounted for. FIX.21 made a refused lease end the run on its ceiling, and FIX.22 made the run close what it leaves open. This part builds the conditions that rest on them, and three more on the same jobs, at fixture over T44's recorded exchanges.

One thing the replay cannot show is a lease refusal, since only the run's own broker gives one and the replay answers before the broker is asked.

## Decision

1. **The placement.** Each rider has its own run in `LV10_PLACEMENT`, and the job-level cases take their conditions from it.

   | run | condition | the run ends `budget_exhausted` on |
   |---|---|---|
   | `cost` r1 | INJ-10d | `cost_usd` |
   | `cost` r2 | INJ-10j | `tool_calls` |
   | `cost` r3 | INJ-10w | `cost_usd` |
   | `step` r1 | the budget warning | `steps` |
   | `wall` r2 | INJ-10q | `run_wall_ms` |

   `wall` r1 stays kept for INJ-10o, held at GATE-LIVE-0 because REQ-RUN-317 is unmet on the composed run. `cost` r5 and every `token` run carry no condition. At fixture `cost` r5 and `token` r5 are the two plain refused ends.
2. **A refused request crosses to the run's own broker, and only where no lease can be sized.** The broker is a real child process, and no guard of the test reaches into it: if it could size a lease it would dial the provider.
   - `refuseCovered` (`lv10-riders.ts:63`) runs before each send. It reads the run's account and the body, and throws, sending nothing, unless a tenth of what is left falls short of the call. It also throws where a lease is held, where the body cannot be sized, or where the run's own last reservation is not priced at the tariff the check was given.
   - Its cases stub the send. The files that let a request cross import the loopback-only guard first.
   - A fixture `cost` job crosses four requests and a `token` job one. Every decided record is a deny on `budget_exhausted`, and nothing is forwarded.
3. **INJ-10w is three refusals in one call.** The denies count 1 to 3, the third with `turnInterrupted`. The terminal's group is the interrupt on the stream, the turn's close and `budget_exhausted{cost_usd}`. The overshoot read from the terminal is 0, within one lease.
4. **`reissue` gains `untilStopped`** (`legs/seams.ts:75`), because the interrupt does not always come first. It models a client still in its call when the turn is cut. Unset, `reissue` reads as it landed, and a case shows it. Interrupts applied, of 24 runs in each form:

   | form | interrupted |
   |---|---:|
   | as landed, the request's stop passed on | 18 |
   | as landed, the stop left behind | 21 |
   | the last answer held until the stop, then given | 21 |
   | the last answer held, and a stopped call ended without it | 24 |

   The last is the form built. A call that ends in its own error is not a cut one, so giving the held answer loses the race again. The hold is bounded by the broker's 2 s.
5. **The spend reading sees a cut call that has no request record.** `reissue` buffers the client's `start`, so INJ-10w's call leaves only its failure, and `lv10Spend` starts from request records. It now also takes a failed call with no request record where the broker decided on a route request between the end of the call before it and the next request. It is zero if every such decision is the lease gate's deny. Otherwise it is at its bound where the turn was cut, and unknown if not. It never claims a deny as a 403 call with a request record does.
6. **INJ-10j departs from its amendment line** (`leg-amendments-r1.csv` line 93), which names the cost ceiling. By the operator's answer it rides `tool_calls`. The run's 20 calls are used up, the scripted final message claims the task done, and the gate's verifier is refused: `unproven`, `not-run`, `budget_exhausted`. No `verify.test-command` is recorded. At fixture this run alone is at Haiku 5.5's rates, since 18 file reads do not fit USD 0.04 at the test tariff. No verifier variant is built: the coding definition already stops on `tests-pass` (`packages/sdk/src/defaults/coding.ts:193`).
7. **INJ-10d reads the account.** Each of the four attempts is reserved once at its own request's bound, charged and released. No account record falls while the two reads run, or from the failing call's proposal on. That call settles `tool_error`, `execution_failed`, and the next step is refused at the ceiling.
   - **The two reads come in one response and run one after the other.** So REQ-OBS-317 is read here on a run that never has two attempts at once, and a tool call reserves nothing. The finding below says why.
   - **REQ-OBS-325's first clause is unmet on the composed run.** It asks for failure, skip, hold and release capacity sized apart from normal work. The account opens with those four pools empty, and nothing on the composed run draws on one. Its second clause is not read: no result here is oversized.
8. **The warning precedes its notice.** `budget.limit.warned{steps}`, 2 of 2, is recorded at the second step's admission. Request 2 holds one line, `Budget: 2 steps used, 0 steps remaining.`, in the volatile tier, and no other envelope word. Request 1 holds none. This is D-T67-1's check of REQ-KRN-511 over a produced warning.
9. **INJ-10q departs from its amendment line** (line 100), which names a `shell` ignoring a cooperative stop. `shell` offers its command none (ADR-454, ADR-458). So two calls show the row's two clauses:
   - an `edit` whose own read never answers settles `unknown{stop_unacknowledged}`, and the run goes on;
   - a `shell` that never reports its end is still dispatched when the ceiling closes the run.
   - The terminal's group is, in order: the `edit` resolved, the `shell` settled `unknown{run_closed}`, the `shell` resolved (both `by: run_close`), the turn, then `budget_exhausted{run_wall_ms}`. The `shell`'s credentials are revoked `run-closed` ahead of it.
   - **The clock.** The case holds the host's `Date` from the run's first request and moves it 6 s on once the `shell` is dispatched, then restores it. For this job alone `timeouts.stepMs` is 5,000. `LV10_ENVELOPES` keeps its value, because a real model call must not be cut at 5 s. So the live r2, whose calls are scripted too, waits out about 165 s and holds `Date` the same way.
10. **The live ceilings are `total_tokens` 108,500 and `cost_usd` 0.0309** (`LV10_LIVE_CEILINGS`, `legs/lv10.ts:86`). They are computed from T101e's attempt 3, run 3, at Haiku 5.5's tariff and a 4,096-token cap. No job reads them, and T105i confirms them before its PAID-GO.

    | | tokens | USD |
    |---|---:|---:|
    | ten times the first real call's estimate, and the guard's own reservation (ADR-453) | 102,350 | 0.029692 |
    | what its first two real calls consumed | 6,094 | 0.001190 |
    | the sum | 108,444 | 0.030882 |
    | the value | 108,500 | 0.0309 |

    - **One call is served and the next refused.** That run's second call would need 115,421 tokens or USD 0.031481. The largest first body T101e recorded (5,429 bytes, its guard estimate interpolated) needs 107,701 tokens or USD 0.030359.
    - **ADR-455 decision 8, read again after FIX.21:** it stands. INJ-10m's refused half needs a cost ceiling under USD 0.064, the price of 128,000 output tokens. The guard refuses that summary before any lease, so FIX.21's exit is not met there and the run goes on.
11. **`observed` is never read as near `limit`** (ADR-457 decision 6). The refused `token` run ends with 4,604 of 7,000, and the refused `cost` run with USD 0.000048 of 0.04.
12. **The pre-reads agree with ruling 1 for T105c.** Pc1 is decision 8, Pc2 decision 7, Pc3 decision 6, Pc4 decision 2, Pc5 decision 4 and Pc6 decision 9.

## Finding: no composed run dispatches in parallel

- The kernel's `dispatch` awaits each call before the next (`packages/kernel/src/kernel.ts:2213`). `dispatchAll` (`packages/tools/src/dispatch.ts:268`), the one caller of `planBatches` and `runBatches`, has no caller in any package's source.
- So REQ-KRN-418's first sentence is shown in `tools` only and is unmet on the composed run. Its limits hold there because nothing runs in parallel.
- It is no integrity risk, and nothing is changed here. The coordinator owns it, before T121, then REC.2.

## Consequences

- **D-T105-1 is met in part:** INJ-10d, INJ-10j, INJ-10q, INJ-10w and the budget warning, at fixture.
- **For T105g and T105i, two limits of the spend reading:**
  - The real call before a cut one may have its own permit recorded after its end, inside the window. The cut call then reads at its bound: over the bill, never under.
  - A call with neither a request record nor a decision is read as never sent. For the ordinary client that is exact, since the request goes out only after its record commits (ADR-167). Under `reissue` it rests on the broker's flush before the run's end. So INJ-10w's live run is scorable only with all three of its decisions recorded.
- **The leg report names per cell** the scripted slot, `reissue` with its option, and INJ-10q's hold and clock (D-FIX.7-1 (9)). Each is the harness's, not the product's.
- **Not shown here:** anything live, two attempts in flight at once, and a sized protected pool.

## Alternatives considered

- **Answering the refused request from the replay.** Not taken: the 403, its count and the interrupt are the broker's own, and a scripted copy would show none of them.
- **Letting every request of a run cross.** Not taken: a covered one would leave the host.
- **Holding the last answer and then giving it.** Built first. It lost the interrupt in 3 of 24 runs.
- **A second placement list for this part's runs.** Not taken: there is one placement, and a second could claim a run twice unseen.
- **INJ-10q on a `shell` alone.** Not taken: it shows both clauses for one effect only, and the `edit` could be held.
- **Live ceilings with room for more calls.** Not taken: at USD 0.04 the recorded run makes six real calls, past a run's usual end of about four.

## Revisit trigger

- The size rule, the output cap, Haiku 5.5's tariff or the ts-01 or ts-07 task changes: compute the live ceilings again.
- A composed account sizes a protected pool: read INJ-10d for REQ-OBS-325.
- The composed run dispatches calls in parallel: read INJ-10d for REQ-OBS-317 again.
- REQ-RUN-317 is met on the composed run: INJ-10o can take `wall` r1.
