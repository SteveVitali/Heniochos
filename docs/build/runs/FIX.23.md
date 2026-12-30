# Run ledger: FIX.23, an answer or a cancel sent while a held run is closing

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-30T09:13:46Z (git reflog: the branch's creation)
- Spec: docs/tickets/109c_FIX.23__answer-while-closing.md (SHA256 3f47b0d2…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t105b at 649291d6377681054e244409243d9ae40fc8f585 (T105b's close 2380c574 and the coordinator's insert of FIX.23)
- Branch: stevenvitali/heniochos-spec1-fix-23; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-30-FIX.23-worker-start.txt` (SHA256 520f6844…), worker prompt a65c9a4f…, chain notes a20202a2…, rulings 1 and 2 for FIX.23 (1d1d8f35…, 3d6c51b4…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, the six rulings and answers the START lists, T105b's worker return 3 and the contract review's return.
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: recorded exchanges as every run's transport; the fixture key and fake values made at run time; no real case; `out/t101/STOP-PAID` and the round's journal untouched.

## Status

- 2026-12-30T09:13:46Z: branch made from 649291d6, clean; the committed `dist` equal to a fresh `tsc` build.
- 2026-12-30T09:17:24Z: `sdk` baseline, the contract's 11 files: 87/87 (206.5 s).
- 2026-12-30T09:38:34Z: `reference-agent` baseline (`resume`, `conversation-view`, `lv05-prechecks`, `legs/lv01-fixture`, `legs/lv02`, `legs/lv02-matrix`, `legs/lv02-cells`, `legs/lv10`, `legs/lv10-cancel`, `legs/lv10-guards`): 93/93 (291.7 s). LV-02's `appr` did not stop.
- 2026-12-30T10:40:58Z: both lists again, after the last source edit: `sdk` 87/87 (75.8 s) and `reference-agent` 94/94 (215.0 s), the 93 and this ticket's LV-02 case.
- 2026-12-30T10:43:42Z: stopped before the gate for a ruling (Findings, 1). Deliverables 1 to 7 and 9 are committed. ADR-456 is drafted and not committed, because the ruling can change what it says. No gate command has run.
- 2026-12-30T11:23:35Z: worker ruling 1 for FIX.23 (SHA256 3a809863…, matching) done: the approval aim holds, and a run that had parked is resumed before `approve` (its section below). ADR-456 is committed with it.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. No row names FIX.23 as its owner or trigger; no row opens or flips (the contract; START rule 2).

## Requirements

1. Pa1's probes, read first and recorded in ADR-456.
2. The signal: one member on `StartedRun`, off `ComposedRun`.
3. The answer's route, the order of waiting calls, the aborted wait, and the hold after a refused resume.
4. The cancel's route, by the same rule and order.
5. The drain's mark, read by every takeover of an answer or a cancel after its claim and after its build, and by `keep`.
6. The `sdk` cases, each with its mutant.
7. LV-02's case over real child processes, answered from the takeover's last commit.
8. ADR-456.
9. `sdk`'s version, as `pnpm api` and `pnpm semver` size it.

## Acceptance criteria

| AC | layer | summary |
|---|---|---|
| AC1 | fixture-verified | an approve and a deny in the span are each committed once, after the exit, through one takeover |
| AC2 | fixture-verified | an answer between the count and the lease's release is committed through the takeover |
| AC3 | fixture-verified | a driven run's answer does not wait; a stopped run's signal is shut; a refused resume leaves the run held |
| AC4 | fixture-verified | two answers, an answer with a cancel, and an answer waiting on a failed resume are each answered typed |
| AC5 | fixture-verified | a cancel in the span ends the run `cancelled` once; one before a zero count is taken in place |
| AC6 | fixture-verified | nothing takes a run over after a drain |
| AC7 | fixture-verified | LV-02's `appr` run answers at the first asking in five of five |
| AC8 | fixture-verified | nothing else changes |
| AC9 | engineered | the records |
| universal | agentic | the phase-gate AC |

## Pa1's readings

Probes over the landed source at 649291d6, from the scratch directory: no `src/` or `dist/` edit. The exit was held at the broker's close or at the taken lease's release. No premise of § Goal read false.

| # | What was asked | What it read |
|---|---|---|
| 1 | `runs/resume` of a driven run | refused `run_limit_reached`; then `runs/send` was refused `run_not_driven`, and the run's next ask was denied `system-denied` |
| 2 | a cancel in the span | before the kernel's exit `outcome-unknown` `handler_fault`; after it `run_not_driven`; nothing recorded either time, and the run closed only by a second cancel after the exit |
| 3 | an approve in the span, the close held | offered (`approve: true`), then `unavailable` `ledger_unavailable`, nothing recorded; the same answer succeeded after the exit |
| 4 | an answer between the count and the lease's release | `success`, recorded, and nothing drove the run on: its last record stayed `authority.approval.resolved` until a later `runs/resume` |
| 5 | a started run stopped `evicted` at its ask, its close held | its answer `unavailable` `ledger_unavailable`, with the lease released; its cancel accepted by a drive that records nothing |
| 6 | the drain | an answer whose takeover was building, and one sent after the drain had read its runs, each took the run over and drove it to `completed` while the drain was still open; once the drain had ended, the build was refused `egress_unavailable` |
| 7 | the exited run's content port | a governance call that delays the retirement lets it close a port the next takeover is using: a `seal` in flight was refused `keystore_closed`. The run still completed. The takeover there began after the exit, on ADR-339's landed path, so the reading does not come from this fix |
| 8 | `runs/send`, `runs/resume` and `runs/unpark` in the span | `runs/send` `run_not_driven`; a second `runs/resume` waits behind the first's answer, then succeeds; an unpark with the older head is refused `conflict` |
| 9 | a `runs/resume` refused in an unparked run's span | refused `run_limit_reached`; the listing then read `route_unavailable`, an answer was refused `run_limit_reached`, and a drain ended without waiting for the exit |

## Plan

- Estimate after planning: about 110 raw in source and 190 in cases, 300 in all: about 1,020 at 3.4 and 870 at 2.9, under about 1,750: proceed, no PLAN-CHECK.
- Order: the signal; the host's two holds; the route and the answer; AC1 to AC3 with their mutants; the checkpoint commit and its measure; the cancel and the drain; AC4 to AC6; LV-02's case; the version; ADR-456; the final gate; the close.
- Reading 7 is recorded and not fixed: it is outside the contract's deliverables, and it stands without this fix. It takes an OPEN FINDINGS line.

## Test matrix

Cases in `packages/sdk/test/engine-answer-closing.test.ts` unless named. Each mutant was built, run against its named case alone, and restored by SHA256.

| AC | case | mutant, and what its case then read |
|---|---|---|
| AC1 | "commits the approve/deny once, after the exit, through one takeover (held at the close)" | M1, the route reads the hold alone: `unavailable` `ledger_unavailable` in place of the wait |
| AC2 | the same (held at the release) | M2, the signal opens at the build and the count never shuts it: `success` from the leaving drive |
| AC2 | the same (held at the count) | M2b, the signal open until the count: `success` before the count |
| AC3 | "answers a resumed run's later ask in place" | M3b, the signal never opens: the answer read `closed` |
| AC3 | "keeps a driven run held when a resume of it is refused", "takes an answer in the span as if a resume refused there had not been sent" | M3a, a late handle drops the run's hold: `approve` not offered, in both |
| AC3 | "shuts a started run's signal at the kernel's own exit" | M3c, the signal does not shut: it read open with the close held |
| AC4 | "gives two answers in the span one resolution, one takeover and one `already_resolved`", "takes an answer and a cancel that wait together in the order they came" | M4, a waiting call does not wait its turn: the second approve was not `already_resolved`, and the answer beside the cancel read `unavailable` |
| AC4 | "refuses an answer behind a cancel `closed`"; "answers a call that waits on a resume that ends refused / crashed" | held by the cases |
| AC4 | "ends a waiting call the caller aborts" | M7, the abort is not heard: the call still waited |
| AC5 | "ends the run `cancelled` once, after the exit" (held at the release, and at the close) | M5a, the cancel reads the hold alone: `outcome-unknown` `handler_fault` at the release, a refusal at the close |
| AC5 | "is taken in place when the resume it waits on counts no approval pending" | M5b, the drive is not read again after the wait: the cancel was refused |
| AC6 | "answers a waiting answer and a waiting cancel `host_shutdown`, and neither takes the run over" | M6a, no mark: both calls still waited, and a second takeover followed the exit |
| AC6 | "ends the answer's / cancel's takeover that waits at the connect" | M6b, no check after the build, one mutant for each: `success` |
| AC6 | "ends the answer's / cancel's takeover that waits at the close" | M6c, no check after the claim, one mutant for each: one more broker connected |
| AC6 | "stops a run whose start is still building when the drain begins" | M6d, `keep` does not stop it: the run ended `ledger.run.completed` |
| AC7 | `reference-agent`'s `legs/lv02.test.ts`: "appr: each first answer, sent from the takeover's last commit, succeeds, and its run goes on" | M8, AC1's mutant over real children: killed in 8 of 8 repeats, each at the first replicate. The answer read `success`, its last record stayed 98, `authority.approval.resolved`, and nothing drove the run on |

## Progress

- 2026-12-30: the checkpoint, after deliverables 2 and 3 (with the drain's mark, which the route reads). Measured: 629 changed lines, source 284 (`composed-engine.ts` 165 added and 51 removed, `composed-run.ts` 45 and 1, `composed-resume.ts` 19 and 3), the cases 345. Under 700, and every reading as the contract expects: recorded, and the run goes on. The contract's 11 landed `sdk` files after it: 87/87.
- M2 as first written (the signal open at the build, still shut by the count) passed its case. It named a gap, not a kill: nothing sent an answer before the count. The case at the count was added, and M2 was rewritten as the contract gives it.
- 2026-12-30T10:43:42Z: deliverables 4 to 7 and 9. Commit fb85c679, then the version. The new `sdk` file 24/24 (52.8 s) and `legs/lv02.test.ts` 17/17. Measured from the base: 1,020 changed lines, `sdk`'s source 325 (`composed-engine.ts` 257, `composed-run.ts` 46, `composed-resume.ts` 22), its cases 627 and LV-02's 68. Under about 1,750.
- `sdk` 0.21.0 to 0.21.1, a patch (behaviour only, as FIX.20 moved `kernel`). `pnpm api` moved the report's version line alone; `pnpm semver` passes with 0 changes. No peer range moves.
- **M6d as first written did not compile,** so it showed nothing. It was rewritten and then killed.
- **LV-02's case took three forms.** The first listed the approval after the takeover's last commit, and its mutant passed 6 of 6 repeats: the answer came after the span. The second read the view first, but could send at an earlier context's binding. The third waits until the takeover has bound as many contexts as the killed run had. A kill that lands on a parked run was then added (Findings, 1), and forced in all five replicates: the case passes, and its mutant is killed.
- **Two slips of this run, neither with an effect on a result kept.** One unmutated repeat of LV-02's case was still running when the next mutant loop began, so two test commands overlapped; that repeat and the loop's first iteration were set aside. The mutant builds' disk guard read 6 GiB where a build's floor is 14; each reading taken was 23 GiB, the earlier builds' readings were not kept, and the guard now reads 14.

## Findings

1. **LV-02's `appr` job can still stop at its 60 s bound, by a landed cause that is not this ticket's defect.** Each child is killed at its approval request. When the kill lands just after that child has parked the run (its last records `ledger.turn.closed` and `ledger.run.suspended`, 63 and 64), the next engine's start-up sweep skips the run, as it does any parked run, and the engine lists no approval for a run it has never driven (`approvalsOf` is filled only by `keep`). The child's `approve` reads an empty listing until the bound, and the job stops.
   - **Met by chance** twice in about 45 `appr` jobs of this run, at loads of about 10 to 20: once traced, once not, with the same reading.
   - **Forced** by placing each kill after the park, with the landed child and `approve`: stopped at the first replicate, both on this branch and on the base's own `sdk` source.
   - **Its signature:** the killed run's snapshot ends `ledger.run.suspended`, and no `ledger.run.resumed` follows it.
   - **A repair tried in a scratch copy, not applied:** the child calls `runs/resume` on such a run before `approve`. With each kill forced late, the landed `appr` jobs of `lv02`, `lv02-matrix` and `lv02-cells` complete. One landed assertion still fails, AC3's "the approval: at its request's commit", because it pins the snapshot's last records.
   - **Resolved, 2026-12-30T11:23:35Z** (worker ruling 1 for FIX.23): the approval aim now holds the child at its request, and a killed run that had parked anyway is resumed before `approve`. Both are in `test/lv02-engine.child.ts` alone (ADR-456 decision 8). The section "Worker ruling 1" gives the readings.
2. **The exited run's content port** can be closed while the next takeover is using it (Pa1, reading 7).
3. **A plaintext export of a run held by a late handle alone** waits for that handle, while the resume waits for the export's slot. Read from the code, not run.
4. **As the contract routes them:** erasure's stop of a run in the span, and a sweep's next run or a `runs/start` in flight that outlives a drain. Read from the code.
5. **The kernel's timer overflows on a far deadline.** `hostTimer` passes any wait to `setTimeout` (`packages/kernel/src/control.ts:41`), and Node cuts a wait past 2,147,483,647 ms, about 24.8 days, to 1 ms. An ask whose deadline is further away than that fails its run at once with `approval_unresolved`. Run at fixture, where the two clocks differ. `default@1` sets 15 minutes. The contract's `approvalDeadlineMs` has no upper bound, and whether a configured one can reach this was not run.
6. **An engine lists no approval of a parked run it has never driven** (from finding 1), until a `runs/resume` drives it.

## Worker ruling 1

`reference-agent`'s `test/lv02-engine.child.ts` alone: 22 lines added and 4 removed. No landed assertion and no package source changed. Every delayed or late kill was a scratch variant, restored by SHA256 and not committed.

- **The line leaves before the block.** The job grants the step's model request only after it has read all that came before, and since then the child has sent that step's few short lines alone. Measured apart from the job, with the reader busy: behind 0 to 7,000 unread bytes the line left at once; behind 100,000 it stayed queued.
- **The race forced: the job's kill delayed by 500 ms.** Each row is one `appr` job of five replicates.

| the children's clock | the hold | the five snapshots end at | the job |
|---|---|---|---|
| the fixture's, from 2026-01-01 | in place | 62, `authority.approval.requested`, all five | completed |
| the host's (`clock: Date.now()`, as the c02c job takes it) | in place | 62, `authority.approval.requested`, all five | completed |
| the host's | removed (the mutant) | 64, `ledger.run.suspended`, all five: parked | completed, each run resumed by the second part |
| the fixture's | removed (the mutant) | 65, `ledger.run.failed`, at the first replicate | stopped there, `not_admitted` |

- **The fourth row is not what the ruling expected,** which was a parked run. The cause is the fixture's clock. The ask's deadline is on the host's clock, about 363 days past the fixture's, and that is more than a Node timer holds. Node sets such a timer to 1 ms, so the kernel reads the wait as timed out (`approval_unresolved`) and ends the run. Delays of 100 and 200 ms read the same. The hold keeps the job clear of it. The overflow is its own finding, below.
- **The second part forced: each kill placed after the park.** The `appr` jobs of `legs/lv02`, `legs/lv02-matrix` and `legs/lv02-cells` completed: 39 of 40 cases passed. Two assertions failed over the four files, and both rest on the snapshot's last record:
  - `legs/lv02.test.ts`, AC3's "the approval: at its request's commit, the run waiting at its ask for the edit";
  - `legs/lv02-predicates.test.ts:420`, the 94 rows: 43, 11 and 40 in place of 43, 12 and 39. A second run of that case named the row: REQ-KRN-131, which the case holds for five runs "each killed live at its ask", read `not-run`. The case stopped there, so its own pin of the same last record, at `:427`, was not reached.
- **The seven files, once each on the final child,** every one green: `legs/lv02` 17 and `legs/lv02-cells` 11 (113.0 s together), `legs/lv02-matrix` 12 (134.5 s), `legs/lv02-predicates` 6 (155.3 s), `legs/lv02-evidence` 8 (207.9 s), `legs/lv02-conditions` 8 (33.7 s), `legs/lv02-processes` 9 (76.5 s). 22 to 23 GiB and 30 to 34% of memory free.
- **The natural jobs:** 16 more `appr` jobs alone, checked by script: 80 snapshots of 80 end at 62, `authority.approval.requested`; every first answer read `success`; none stopped. With the seven files' own jobs, more than 20, with no stall and no late snapshot.
- **AC7's mutant again,** with the holding child: killed on its own assertion, at the first replicate.
- **Measured from the base:** 1,038 changed lines: `sdk`'s source 325, its cases 627, LV-02's 86. Under about 1,750.
