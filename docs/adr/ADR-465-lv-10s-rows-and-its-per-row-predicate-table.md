# ADR-465: LV-10's 59 rows, its per-row predicate table and LV-01's bindings on its cells

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** T105g, chain row 109g, under ruling 1 and worker ruling 1 for T105g.
- **Requirement ids:** none. The contract stamps none; LV-10's rows close at `live-executed` only in T105i's paid runs.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts`, the catalogue or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes, under `test/legs/`:
  - **New files:** `lv10-rows.ts`, `lv10-rows.json` (generated), `lv10-predicates.ts`, `lv10-rows.test.ts`, `lv10-predicates.test.ts` and `lv10-readings.test.ts`.
  - **LV-10's own files, changed additively:** `lv10-bin.ts` (a step gives the result it printed) and `lv10-collect.ts` (a run names its step; a hook reads a run while its engine is open).
- **Builds on:** ADR-225 (SR-11 for REQ-POS-401), ADR-397 and ADR-398 (the evidence, SR-03's binding, the claim report), ADR-411, ADR-413 and ADR-414 (the row list, LV-01's bindings, the first predicates), ADR-429 and ADR-449 (the table's form, reused by parameter), and LV-10's parts: ADR-453, ADR-454, ADR-456 to ADR-460 and ADR-462 to ADR-464. It amends none of them.
- **Consumers:** T105h (the reports, the regenerated claims and the pre-flight), T105i (the paid runs), T121 (GATE-LIVE-1), REC.2 (REQ-POS-401's reading and the cited findings) and GATE-G2 (REQ-POS-102).
- **Evidence:** the run ledger `docs/build/runs/T105g.md`.

## Context

LV-10 claims a row at GATE-LIVE-0 only where its own cells or records meet every clause of that row's statement. A run that merely ended well proves nothing about a row. T105 to T105f built the jobs, the conditions, the entries and the collector. This part says, row by row, which record is read and what it must show, and names what no run at this gate can show.

## Decision

1. **The rows** (`lv10Rows`). `lv01Rows`, given LV-10 and its jobs' cases, reads 59 rows from Appendix A: all COMPOSED, 14 of them spine. Appendix A names LV-10 at GATE-LIVE-1 only for two more, REQ-KRN-119 and REQ-RUN-309. They read `not-claimed-at-this-gate`, with that reason, and are never counted among the 59.
2. **The table** (`LV10_TABLE`) is T104f's, through its exported functions. It has 58 entries: the 59 rows less the exit row. There is one check for each of the 29 kind-V rows that name LV-10 with T105 as owner, and the case reads that list from `DEFERRALS.md`.
   - Each check splits its how-to-verify into clauses. A clause is a test, a named clause no run elicits, or a hold with its reason.
   - Three checks have no row clause of their own, since T105i makes their comparisons over live answers: D-T35-2, D-T35-3 and D-T44-2.
   - The table refuses an entry that names no record, no observable or no source.
3. **How a row reads.** A failed cell holds the row. After that comes a held clause, then a clause no run elicits (`not-run`). A row passes only when each of its tests is met on some run. Every claim equals its row's reading, and no cell lifts one.
4. **LV-10's hold rule** (`live-legs.csv` line 11). A run that left a reservation open, passed a ceiling or exits untyped fails every clause it would have met. A wall clock is checked at a boundary, so its overshoot is measured and is not an overrun.
5. **The general pass.** Nine rows read every run: REQ-ARCH-122, -212, REQ-KRN-103, -105, -112, REQ-SCOPE-303, REQ-POS-202, -1115 and -1300. REQ-PLAT-414 reads each **job** instead: its named release, its credentials, its reserved ceiling, its call, trial and job limits, and its end within the reservation. An unknown cost meets it only where it held the job. It never reads a run's records alone.
6. **What counts as a clause.** An exception in a statement ("unless an override is recorded") permits something and need not be shown. Everything the statement or its how-to-verify requires must be, and a near neighbour never stands for it.
7. **The twelve held rows.** The contract and ruling 1 list eleven. Worker ruling 1 for T105g adds REQ-OBS-306, a departure from the contract's list.

   | rows | why |
   |---|---|
   | REQ-POS-102 | the exit row (`EXIT_ROWS`): no entry, clause or cell; GATE-G2 decides it |
   | REQ-KRN-104, -117, -120, REQ-OBS-308, -314, REQ-POS-201, -302 | only `seam-finding` conditions serve them (the 2026-12-14 injection-seam line) |
   | REQ-KRN-734 | the required half's refusal is not recorded on the run, and no composed run can mark an instruction root optional (2026-12-31T13:20:14Z) |
   | REQ-OBS-306, REQ-OBS-325 | the run's account opens with its four protected pools empty, so no closure vector is reserved and no closure capacity is sized apart from normal work (2026-12-31T00:59:26Z) |
   | REQ-RUN-317 | the composed run never re-executes an unacknowledged effect, so INJ-10o did not run (2026-12-30T03:27:24Z) |

   A clause the composed run is known not to meet is a hold. It is not a clause that no run elicits. The runs meet the other clauses of REQ-OBS-306 and REQ-OBS-325, so only the held clause keeps each from a pass, and a case shows it.
8. **Rows read by a decision of record.**
   - **REQ-POS-401** reads the `step` job's `budget_exhausted{steps}` with no forced tools-disabled final step. SR-11's design row governs (`docs/tickets/00_MANIFEST.md:3051`; ADR-225), and REC.2 settles the text.
   - **REQ-SCOPE-311** reads `cost` r2, which ends `budget_exhausted{tool_calls}` and never completes. That departs from `leg-amendments-r1.csv` line 93, whose cost ceiling and forced final step the run does not use.
   - **REQ-POS-200 and REQ-POS-700** read each ceiling's own exit: steps, tokens, cost and wall clock.
   - **REQ-KRN-616** reads CELL-10b against the bound its gate recorded, never a constant.
   - **REQ-DX-320** reads `cancel` r1 to r3 as ADR-464 leaves them: the exit, the state left, the resume, and the result the last process printed.
9. **HOST-10v's limit.** It shows the timeout cap with `cost_usd` not enforced. Under an enforced cost ceiling the guard ends the run at its first failed call, before any retry decision. Neither REQ-POS-402 nor REQ-POS-202 names a cost ceiling, so both entries state this limit and neither counts it as a missing clause. Both rows read `not-run` for other reasons: REQ-POS-402's cap on a retry-after, and REQ-POS-202's intercepted decision, are INJ-10u's.
10. **The bindings** (`LV10_BINDINGS`). LV-01's four rows bound to LV-10 are read on LV-10's cells through `boundClaims`, in T103b's form:

    | row | LV-10 cells |
    |---|---|
    | REQ-KRN-129 | `lv10/step/ceiling`, `lv10/token/ceiling`, `lv10/cost/ceiling` |
    | REQ-KRN-133 | `lv10/step/INJ-10m` |
    | REQ-KRN-306 | `lv10/seed-unpriced/cost` |
    | REQ-POS-1003 | `lv10/seed-unpriced/cost`, `lv10/HOST-10r/cost` |

11. **The two readings.**

    | | pass | not-run | hold | spine: pass, not-run, hold |
    |---|---:|---:|---:|---|
    | at fixture, over T105 to T105f's seven jobs | 21 | 26 | 12 | 4, 5, 5 |
    | in the real form, the table's ceiling | 23 | 24 | 12 | 4, 5, 5 |

    - The spine rows that pass are REQ-DX-319, REQ-DX-320, REQ-PLAT-414 and REQ-SCOPE-311.
    - The real form differs from the fixture in two runs. Guards r5 trips its no-progress window (REQ-KRN-135), and `wall` r2's `shell` is still dispatched at the ceiling (REQ-RUN-342). At fixture both need the host's clock moved, which this part does not do. `lv10-guards.test.ts` and `lv10-riders.test.ts` show each on a moved clock.
    - Two more fixture limits move no count. INJ-10e's calls replay recorded errors, and no fixture run writes a cost lease on its account.
    - The contract expected CELL-10b to end `verification_unavailable` at fixture. As landed (ADR-460) its runs end `failed/verification_failed` there too, so REQ-KRN-616 and REQ-KRN-617 read their tests at fixture.
12. **The 24 rows that stay `not-run` in the real form**, each on a clause this gate cannot elicit:

    | row | the clause |
    |---|---|
    | REQ-DX-128 | an operation with no outcome type rejecting with `signal.reason`: no record holds a rejection |
    | REQ-DX-537 | the released examples: no run prints one |
    | REQ-KRN-112, REQ-POS-502 | an approval's wait on the wall clocks: CELL-10c, GATE-LIVE-1 only |
    | REQ-KRN-113, REQ-OBS-317 (spine), REQ-POS-618 | attempts in flight at the same time: a composed run dispatches nothing in parallel |
    | REQ-KRN-116 | a guard's counter kept across a retry and a resume |
    | REQ-KRN-122 | a child's stop (C1) and a cancel at an approval |
    | REQ-KRN-301 | a length-truncated stop: INJ-10g's |
    | REQ-KRN-302 | gateway metadata and `retryAfterMs`: gateways are C1. At fixture both calls replay recorded errors |
    | REQ-KRN-309 | a stream its route cuts: INJ-10f's |
    | REQ-KRN-509 | the static prefix's size as admission reports it: no record holds it |
    | REQ-KRN-616 (spine) | the gate's deadline, and an allow vetoed at its admission |
    | REQ-KRN-617 | a predicate that stays unscorable |
    | REQ-OBS-313 (spine) | the estimator's version and its bound's kind: no record holds them |
    | REQ-OBS-315 (spine) | an unsupported enforcement refused: no run asks for one |
    | REQ-OBS-316 | a gauge's, a path depth's and a deadline's own law: no record names a kind |
    | REQ-POS-202, REQ-POS-402 | a hook-modified decision and the retry-after cap: INJ-10u's |
    | REQ-POS-702 | a turn's cap on automatic compactions |
    | REQ-POS-1014 | each limit no run reaches: `model_calls`, `turn_wall_ms`, `sandbox_ms`, `spawns`, `recursion_depth`, `maxParallelCalls` and three deadlines |
    | REQ-RUN-335 | a pending cancel before the next wave: INJ-10p rides no run at this gate |
    | REQ-SEC-413 (spine) | a renewal delayed past its 2 s wait, and INJ-10f's faults |

## Consequences

- At most 23 of LV-10's 59 rows, and 4 of its 14 spine rows, can pass at GATE-LIVE-0. The coordinator reads that before T105i spends anything. A cell, run or condition added to raise it is HUMAN-H7's.
- Two spine rows, REQ-OBS-306 and REQ-OBS-325, wait on one thing: a run's account that opens with its protected pools funded.
- REQ-SEC-413 also reads a cost lease on the run's account, which no fixture run writes. T105i's runs may show it, but the row stays `not-run` on its other clause.
- No deferral row opens or flips. D-T105-1 is met in part, and eight others take notes.

## Alternatives considered

- **Reading REQ-OBS-306 `not-run` on its closure vector,** as this part first did. Rejected by worker ruling 1 for T105g: the clause is known to be unmet.
- **Moving the host's clock in this part's cases,** so that the fixture reading also shows REQ-KRN-135 and REQ-RUN-342. Rejected: the START forbids it, and two landed cases already show both runs.
- **Reading the real form from a hand-made run in which every test returns true.** Rejected: it would show the table's arithmetic and not whether the tests read real records.
- **Reading REQ-OBS-316 from `budget`'s declared dimension kinds, or REQ-DX-537 from the exported examples.** Rejected: neither is a record of an LV-10 run.

## Revisit trigger

- A record gains the estimator's version, the bound's kind or the static prefix's size.
- A composed seam lands for INJ-10f, -10g, -10s, -10t or -10u, or REC.2 settles REQ-POS-401's text.
- The run's account opens with a funded closure pool.
- GATE-LIVE-1 runs CELL-10a and CELL-10c.
