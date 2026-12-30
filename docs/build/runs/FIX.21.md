# Run ledger: FIX.21, a ceiling's typed exit when the broker refuses a lease the guard could not size

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-30T12:51:38Z
- Closed: 2026-12-30T14:12:27Z
- Spec: docs/tickets/109c_FIX.21__lease-ceiling-exit.md (SHA256 ede4521a…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-23 at 7cded7c6a23b520bea4a1a7463dff8396fc826f8 (FIX.23's close 59ec0136 and the coordinator's insert of FIX.21)
- Branch: stevenvitali/heniochos-spec1-fix-21; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-30-FIX.21-worker-start.txt` (SHA256 93b92b1d…), worker prompt a65c9a4f…, chain notes cda8eb43…, ruling 1 for FIX.21 (dd906db1…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, and the seven rulings and answers the START lists.
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: the composed cases send their model requests through the sidecar's broker to a loopback stub; fake credentials made at run time; `out/t101/STOP-PAID` and the round's journal untouched.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. D-T101e-5, D-T90b-1 and D-T87a-5 take a note at the close and no flip (START rule 2). No row opens or flips.

## Requirements

1. Pa1, confirmed by probes before building, recorded in ADR-457.
2. The short key recorded by `renewLease` through the guard's renewal seams, only for a refused call.
3. The exit in `afterResponse`, in place of `budget_unpriced` and nowhere else.
4. Nothing else changes.
5. The cases, each with its mutant, and the two landed `sdk` ends moved.
6. ADR-457.
7. `budget`'s version, as `pnpm api` and `pnpm semver` size it.

## Acceptance criteria

| AC | layer | summary |
|---|---|---|
| AC1 | fixture-verified | a token-ceiling and a cost-ceiling run each end `budget_exhausted` naming their dimension at the call the lease could not cover |
| AC2 | fixture-verified | other refusals keep today's end; a forwarded call cut or failed with no usage keeps its own |
| AC3 | fixture-verified | the dimension is the short key's; with two, the guard's before-call order |
| AC4 | fixture-verified | INJ-10w's form: three refusals, the interrupt, then `budget_exhausted{cost_usd}` |
| AC5 | fixture-verified | nothing else changes |
| AC6 | engineered | the records |
| universal | agentic | the phase-gate AC |

## Pa1's readings

Probes over the landed source at 7cded7c6, before any source edit: a scratch test file, run from `packages/sdk/test` and removed after each run, that wrapped `renewLease` and `createExecutionGuard` at the module boundary and only observed. Every reading is as ruling 1 for FIX.21, points 2 and 3, expects.

| # | What was asked | What it read |
|---|---|---|
| 1 | a refused call (`model_calls: 1`), after `first` | the account's open reservations: the guard's own alone, no `lease-`; one attempt in flight; the renewal null; the broker's 403 `budget_exhausted` |
| 2 | a covered call held at the stub while the background ask finds the next lease short | the account shows a `lease-` reservation `dispatched` beside the guard's; the ask answered null; one attempt in flight |
| 3 | the usage each hands to `afterResponse` | the same for a refused call and for a forwarded one cut before its first event: `channel` `provider`, input and output `missing`, `not_reported` |
| 4 | the held call's own end today | a cancel: `cancelled`; a host stop: `suspended`, `host_shutdown`; the guard's verdict under both is `failed/budget_unpriced`, which the kernel sets aside |
| 5 | whether a live lease can leave `exposure` | no: `meter.ts:1003` lists every reservation not released, one drawn to nothing included (read) |

- **A `model_calls` ceiling does not give reading 2.** Under 12 calls the background ask at call 11 answered null with a lease live, but its size covered the call and the meter refused the reservation. So the held cases use a token ceiling and a request that grows.

## Plan

- Estimate after planning: about 45 raw in source and 140 in cases, 185 in all: about 629 at 3.4 and 537 at 2.9, under about 1,750: proceed, no PLAN-CHECK.
- Order: the short key and the exit with their `budget` cases and mutants; the checkpoint commit and its measure; the composed cases and the two moved ends; the version; ADR-457; the final gate; the close.

## Test matrix

`budget`'s cases are in `packages/budget/test/renewal.test.ts`, "the ceiling a lease falls short of". Each mutant was built (the build checked), run against its named case alone, and the source and the build restored by SHA256.

| AC | case | mutant, and what its case then read |
|---|---|---|
| AC1 | "ends the refused call on its total_tokens ceiling …" (one row for each of the five dimensions) | M1, the guard's mapping removed: `failed/budget_unpriced` |
| AC2 | "records nothing for a lease refused for another reason …" (the meter, a lost granter, a declining one, eight conflicts) | M2a, every unrenewed lease recorded: `budget_exhausted` |
| AC2 | "records nothing while a lease of the run is live …" | M2b, the live-lease check removed: `budget_exhausted{total_tokens}` |
| AC2 | "drops the record at a grant, and at its own attempt's charge …" | M2c, the record not bound to its attempt: the next call read `budget_exhausted`; M2f, a grant does not drop it: the same; M2g, the exit given to a priced call: a stop in place of `admit` |
| AC2 | "records nothing with no attempt in flight, with two, or where the exposure is not read" | M2d, an unread exposure taken as no lease; M2e, two attempts in flight taken as one: `budget_exhausted` in both |
| AC3 | the total_tokens row above | M3a, a fixed dimension: `cost_usd` |
| AC3 | "names the first of several short keys …" (each suffix of the order, the vector both ways round) | M3b, the vector's own order: `cost_usd` in place of `model_calls` |

## Progress

- 2026-12-30T13:00:59Z: the checkpoint, after deliverables 2 and 3 with their `budget` cases green (135/135) and the ten mutants above killed. **Measured: 236 changed lines** (`guard.ts` 31, `renewal.ts` 50, `renewal.test.ts` 155). Under 450, and every reading as the contract expects: recorded, and the run goes on. Unforced `pnpm lint` 51/51, `pnpm typecheck` 50/50 and `pnpm format:check` clean.
- 2026-12-30T13:16:30Z: **`renewal.ts` reworked after the checkpoint.** `reference-agent/test/lv10-prechecks.test.ts:118` cites `renewal.ts` lines 82 to 103 (`SHARE` to `return undefined`), and the checkpoint's form had rewritten `sized` and moved it, so that landed case failed. `sized` is now as it landed, and the short key is found by sizing each key alone (`shortOf`). The case passes with no change to it. All ten `budget` mutants were run again on this form, and each was killed again on its case's own assertion.
- 2026-12-30T13:16:30Z: the composed cases, in the new `packages/sdk/test/composed-ceiling.test.ts` (5) and in `composed-interrupt.test.ts` (one more), with the two ruled landed ends moved. `lease-support.ts` gains `enveloped` (moved from the interrupt's file) and a provider error's answer at the stub.

| AC | composed case | mutant, and what its case then read |
|---|---|---|
| AC1 | `composed-ceiling` 81 (`total_tokens` 73,000) and 82 (`cost_usd` USD 0.07) | S1, the guard's mapping removed: `failed/budget_unpriced` in both |
| AC1 | `composed-lease`, the refused call (moved, `model_calls: 1`) | S1: `failed` |
| AC2 | `composed-ceiling` 84 (a cancel), 85 (a host stop), and the provider error | S2, the live-lease check removed: `budget_exhausted` in all three |
| AC3 | `composed-ceiling` 81 | S3, a fixed dimension: `cost_usd` |
| AC4 | `composed-interrupt`, the `cost_usd` form (USD 0.02) | S1: `failed`; S4, the refusal suppressed (a short size granted as one call): `completed` |

- 2026-12-30T13:16:30Z: suites run directly after the rework: `budget` 135/135, `kernel` 420/420, `sdk`'s nine lease, interrupt, stop, spend and resume files 56/56, LV-10's five files 50/50 (72.4 s), `api-report.test.mjs` 6/6. With the source changed and no case moved yet, exactly the two ruled ends had failed, and 38 other `sdk` cases passed.
- 2026-12-30T13:16:30Z: `budget` 0.4.1 to 0.4.2, a patch: `pnpm semver` reads `doc-changed` on `renewLease` and nothing else. No peer range moves.
- 2026-12-30T13:16:30Z: **a reading that differs from ruling 1, point 2 (a stop: PLAN-CHECK).** The point takes a forwarded call's lease to be live when its background ask is read. It is not live once the broker has settled that call's attempt: `first` then closes the lease, and the account shows what a refused call's shows (the guard's own reservation alone, one attempt in flight).
  - **Forced** (the background ask held until the stub's 500 had come back, the guard not yet told): the run ended `budget_exhausted{total_tokens}`, observed 9,781 of 103,511, where a provider error ends `failed/budget_unpriced`.
  - **Not held:** 0 of 50 runs whose third call the stub answered 500 (25 at once, 25 after the ask), load 2.2 to 3.5. The lease was live at the ask in all 50.
  - **A cancel** sent as the ask was let go, at 16 offsets of 0 to 15 event-loop turns: `cancelled` in 16 of 16. The lease was still live at each ask.
  - **Not closable in `budget`:** the two calls give the guard the same exposure, attempts and usage; only the broker knows which it refused.
- 2026-12-30T13:16:30Z: ADR-457 is drafted and not committed, since an ADR is written once and the ruling may change it. **Measured size so far: 444 changed lines** (source 60, cases 384), without the records, the version and the API report. Unforced `pnpm lint` 51/51, `pnpm typecheck` 50/50, `pnpm format:check` and `pnpm lint:glossary` clean.
- 2026-12-30T13:20:41Z: **worker ruling 1 for FIX.21** (SHA256 cc09bd89…): the reading above is accepted as a second form of ruling 1 point 8's race, with no source change, on the condition that a run suspended by a host stop with its next lease short ends, when resumed, `budget_exhausted` on the same dimension at its first call. The probes it asked for, over the built fix, each a scratch file removed after its run:

| Reading | How it was taken | The run's end |
|---|---|---|
| the resumed run | case 85's shape, the ask not held, stopped at the third call; resumed by a fresh composition over the same world, its requests through the broker to the same stub | `budget_exhausted{total_tokens}`, limit 103,511, observed 19,558, at its first call: one answer, 403 `budget_exhausted`; nothing forwarded; no reservation open |
| a host stop, forced, the provider's answer settled at the broker (500; and 200) | the answer held in the client's process, then the stop, then the ask let go, then the guard told | `budget_exhausted{total_tokens}`, observed 9,786, terminal, in both |
| a cancel, forced, the same (500; and 200) | the same | `budget_exhausted{total_tokens}`, observed 9,788, in both |
| a host stop and a cancel, forced, the provider not answering | the ask let go 4,000 event-loop turns after the cut, before the guard was told | suspended `host_shutdown`; `cancelled`. The lease was still `dispatched` at the ask |

  - The last row bounds the race: a cut does not settle an attempt whose provider has not answered. So the 16 cancels above, sent before the provider had answered, could not have shown the race, and are not evidence that it is rare. The 50 provider errors are.
  - The resumed run's reading holds for a first request about as large as the cut one. By the size rule, one at least about 9% smaller could still be leased (computed, not run).
- 2026-12-30T13:20:41Z: ADR-457 written with both forms of the race, and one OPEN FINDINGS line (owner REC.2). The coordinator's GO for the final gate came with the condition above, which is met, so no GATE-READY was returned.
- 2026-12-30T14:12:27Z: the final gate green on 48b20dfc (Evidence log). Closing.

## Gap table

The contract (SHA256 ede4521a…), the START, ruling 1 for FIX.21 and worker ruling 1 for FIX.21 were re-read from disk.

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 Pa1's probes, recorded in ADR-457 | a fixture reading | a fixture reading | met, with one reading not as ruling 1 point 2 expected (returned as a PLAN-CHECK, ruled) | "Pa1's readings" and the two tables of 2026-12-30 above; ADR-457 § Context and "The accepted race" |
| D2 the short key recorded | fixture-verified | fixture-verified | met | `renewal.ts:108`, `:133`, `:147`; `guard.ts:310`, `:1400`; M2a, M2b, M2d, M2e, M2f |
| D3 the exit | fixture-verified | fixture-verified | met | `guard.ts:811`, `:1133`, `:1141`; M1, M2c, M2g |
| D4 nothing else changes | fixture-verified | fixture-verified | met | `sized` as it landed; the forced matrix; no source outside `budget`'s two files |
| D5 the cases, each with its mutant, and the two moved ends | fixture-verified | fixture-verified | met | the test matrix above |
| D6 ADR-457 | engineered | engineered | met | the ADR |
| D7 the version | engineered | engineered | met | `budget` 0.4.2; `pnpm api` no drift; `pnpm semver` pass |
| AC1, AC2, AC3, AC4 | fixture-verified | fixture-verified | met | the test matrix above, each mutant killed on its case's own assertion |
| AC5 nothing else changes | fixture-verified | fixture-verified | met | the forced matrix on both lines; LV-10's five fixture files 50/50 with no case changed |
| AC6 the records | engineered | engineered | met | ADR-457, the version, the three notes |
| worker ruling 1: the forced forms, the resumed run, the records | fixture-verified | fixture-verified | met | the table above; the OPEN FINDINGS line; ADR-457 |
| the stop clauses | engineered | engineered | met (one stop returned: ruling 1 point 2's reading) | no new code, outcome, export or `contracts` change; no `kernel`, `sdk` or `egress` source |
| out of scope: the size rule, the broker's refusal, LV-10's conditions, D-T101e-5's other branch | engineered | engineered | not touched | the diff |
| the size | engineered | engineered | met | 444 measured, under about 1,750 |
| host safety: no paid or non-loopback call, no signal by a new case, no real `sandbox-exec`, no `glob` or `grep`, no host path | engineered | engineered | met | the new case file imports the no-network guard first |
| operating clauses | engineered | engineered | met | this ledger; `check-build-memory.sh . --staged` |
| self-review (implement-spec's on-disk fallback; no subagents) | engineered | engineered | met | the two source files and the cases re-read from disk; it found the accepted race's second form, and three sentences of the ADR corrected before it was committed |

## Evidence log

- **The final gate, on 48b20dfc, the final tree** (2026-12-30T13:22:27Z to 14:11:20Z), after the coordinator's GO. One command ran at a time under the 2x2 cap (`TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`). Load, disk, memory, swap, the power line and the last Sleep/Wake lines were read before and after each; while a command ran, the disk was read every 15 s and the lowest kept.
  - `TURBO_FORCE=true pnpm typecheck` (13:22:27Z): exit 0; 50/50, 0 cached, 27.1 s. 27.5 GiB and 33% of memory free before.
  - `TURBO_FORCE=true pnpm test:matrix`, **forced** (13:22:58Z to 13:59:52Z): exit 0. v24.22.2 passed 51/51 in 18m20.2s and v26.13.0 passed 51/51 in 18m30.9s, each with 0 of 51 cached. 27.4 GiB and 30% before; the lowest 27.2 GiB. 59 log copies kept.
  - `pnpm format:check` (14:00:00Z), `pnpm lint:glossary` (9,862 lines in 593 items), `pnpm registry:check`, `pnpm semver` (0 changes) and `pnpm schemas:check` (to 14:00:23Z): each exit 0, clean. 27.3 GiB and 32% free.
  - `TURBO_FORCE=true pnpm lint` (14:00:24Z): exit 0; 51/51, 0 cached, 48.4 s. 27.3 GiB and 32% before.
  - `pnpm api` (14:01:16Z): exit 0; 85 files written, the tree clean, so no drift. 27.3 GiB and 30% before.
  - `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` (14:01:29Z to 14:11:20Z), with the log copier running (43 copies): exit 1, 59/66 pass, 6 not-run. Red only on `scope-104.overlap-scan`, `corpus-not-supplied` (expected). `scope-107.secret-scan`, `plat-100.node-lines` and `plat-410.adoption-graph` passed. 27.3 GiB and 31% before; the lowest 27.1 GiB.
  - Load averages 3.0 to 7.4 where read; swap used 6,469 to 6,501 MB. The power read `AC Power` throughout. The last wake (2026-12-29T22:32:46Z) came before the gate, so no window held a sleep.
  - **Nothing was rerun, and nothing waited** for disk or for memory. No command was stopped. No `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or log copy.
- **The watched times** (v24 / v26; FIX.23's in brackets where the START lists one):
  - **New and changed files:** `sdk` `composed-ceiling` 5/5 in 7.6 / 7.7 s, slowest case 85 (2.1 / 2.1 s); `composed-interrupt` 3/3 in 1.9 / 2.0 s; `composed-lease` 16/16 in 12.4 / 11.9 s (35.2 / 13.2); `budget` `renewal` 14/14 in 0.1 / 0.1 s.
  - **`sdk`:** `engine-answer-closing` 24/24 in 40.3 / 36.1 s (71.6 / 72.0); `composed-tools` 12/12 in 20.1 / 19.6 s; `composed-secret-use` 7/7 in 6.6 / 7.3 s; `composed-skills-direct` 2/2 in 1.8 / 2.0 s; `composed-resumed-lease` 1.4 / 1.7 s.
  - **LV-10:** `legs/lv10` 9/9 in 32.0 / 31.0 s (37.1 / 38.7); `legs/lv10-cancel` 12/12 in 26.4 / 25.9 s (28.7 / 26.0); `legs/lv10-guards` 9/9 in 11.3 / 9.7 s (11.4 / 14.5); `legs/lv10-spend` 6/6 in 11.0 / 10.3 s; `lv10-prechecks` 14/14 in 19.2 / 18.7 s (20.7 / 25.4).
  - **LV-02:** `legs/lv02` 17/17 in 94.3 / 94.0 s (138.2 / 118.7); `legs/lv02-predicates` 6/6 in 150.4 / 143.3 s (189.2 / 222.0); `legs/lv02-matrix` 12/12 in 113.5 / 112.3 s; `legs/lv02-evidence` 151.7 / 160.8 s; `legs/lv02-processes` 72.9 / 76.3 s; `legs/lv02-cells` 26.8 / 27.7 s; `legs/lv02-conditions` 24.1 / 23.8 s. No `appr` case stopped.
  - **The other legs:** `lv01-fixture` 18.9 / 17.2 s; `lv01-conditions` 28.7 / 26.6 s; `lv01-checks` 7.0 / 6.4 s; `lv01-host-gate` 9.1 / 8.8 s; `lv01-host-job` 2.9 / 2.9 s; `lv01-predicates` 7.8 / 7.7 s; `lv03` 8.3 / 7.7 s; `lv03-evidence` 60.4 / 69.6 s; `lv03-free` 27.5 / 30.1 s; `lv03-conditions` 21.1 / 20.4 s; `lv03-predicates` 15.3 / 16.2 s; `lv03-probes` 19.6 / 20.1 s; `lv03-host` 5.4 / 5.0 s; `lv05` 19.4 / 18.8 s; `lv05-evidence` 213.0 / 221.2 s; `lv05-custody` 39.2 / 41.1 s; `lv05-pause` 31.0 / 30.8 s; `lv05-predicates` 33.6 / 35.8 s; `lv05-probes` 17.6 / 17.7 s; `lv05-conditions` 12.4 / 12.8 s; `lv05-host` 3.6 / 3.5 s; `lv05-preflight` 59.3 / 63.7 s; `lv05-prechecks` 15.0 / 16.9 s; `case-set` 19/19 in 1.4 / 1.4 s; `dry-run-scan` 11.1 / 11.3 s.
  - **`tooling/test/sdk-composed-containment.test.mjs`** 27/27 in 34.7 / 36.9 s (62.0 / 63.6): the fence across two takeovers 2,237 / 2,264 ms; T97b's death case 787 / 1,060 ms; T94n.8's oracle case 741 / 779 ms.
  - **krn-221** 57.6 / 58.2 s (101.4 / 87.1), against ADR-267's 600 s. The context kit's shards 4.9, 3.2, 2.8 / 4.5, 3.1, 2.5 s; the `effects` kit 8.7 / 9.4 s, with no S3 failure; the `egress` kit 1.7 / 1.8 s; `ledger`'s kit 9.1 / 9.1 s and `append.test.ts` 4.3 / 4.3 s.
  - **The censuses:** 20.2 / 20.3 s; the composition census 26.4 / 25.2 s; `standalone` 68.8 / 68.5 s; `secret-census-run` 6.6 / 4.1 s; `secret-census` 0.7 / 0.7 s; `kit-shards` 4.3 / 3.8 s.
  - **Tooling checks that read packages:** `adoption-graph` 21.5 / 21.2 s; `api-report` 24.2 / 24.5 s; `licence` 6.0 / 5.2 s; `package-rules` 2.9 / 2.8 s; `reference-agent-graph` 2.0 / 2.2 s; `glossary` 0.6 / 0.6 s; `engine-surfaces` 0.1 / 0.2 s; `front-door` 0.1 / 0.1 s; `contracts-peers` under 0.1 s.
  - **Suites:** `reference-agent` 798 passed and 112 skipped (910) in 847.9 / 864.3 s; `sdk` 638 passed and 1 skipped (639, FIX.23's 633 and this ticket's six) in 327.3 / 329.5 s; `kernel` 420 in 25.4 / 24.9 s; `budget` 135 in 2.8 / 2.7 s; `sandbox` 201 in 9.4 / 8.8 s; `evals` 51 in 2.0 / 1.9 s; the root tooling 747 in 233.3 / 228.5 s.

## Evidence report

- **Verdict:** AC1 to AC5 met at fixture-verified; AC6 and the universal AC met, engineered. No live leg ran, and none is this fix's.
- **Not verified here:** anything live. The accepted race's first form (a cancel while the broker waits for its renewal) was read from the code and not run. That a resumed request at least about 9% smaller could still be leased was computed and not run.
- **Open for the coordinator:** the new OPEN FINDINGS line, and what T105c's and T105i's predicates read of `observed` (ADR-457 decision 6).
- **Changed:** 444 lines (413 added, 31 removed), against about 1,750. The checkpoint measured 236.
- **The trace line:** `runs/FIX.21.trace.jsonl`, its usage `not-measured`: the START forbids the transcripts it would be measured from.
- **ci:** none-declared (locally-green).
