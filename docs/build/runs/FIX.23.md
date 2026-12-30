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

## Progress

- 2026-12-30: the checkpoint, after deliverables 2 and 3 (with the drain's mark, which the route reads). Measured: 629 changed lines, source 284 (`composed-engine.ts` 165 added and 51 removed, `composed-run.ts` 45 and 1, `composed-resume.ts` 19 and 3), the cases 345. Under 700, and every reading as the contract expects: recorded, and the run goes on. The contract's 11 landed `sdk` files after it: 87/87.
- M2 as first written (the signal open at the build, still shut by the count) passed its case. It named a gap, not a kill: nothing sent an answer before the count. The case at the count was added, and M2 was rewritten as the contract gives it.
