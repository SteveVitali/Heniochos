# Run ledger: FIX.25, `run wait` reads past a driver stop until the start-up sweep has ended (offline)

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-31T13:32:54Z (this ledger's making; the branch was made from the base at 2026-12-31T13:30:45Z)
- Closed:
- Spec: docs/tickets/109g_FIX.25__run-wait-reads-past-a-driver-stop.md (SHA256 9ca508ca…16be), read with its re-anchor block and the coordinator's ruling 1 for FIX.25 (SHA256 7ba22cd2…af48), which governs where they differ
- Base: stevenvitali/heniochos-spec1-t105f at 9e695f40d8656a300dfad19103eba0b352dbfd6f
- Branch: stevenvitali/heniochos-spec1-fix-25; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory (`docs/build`); START `_coordinator/2026-12-31-FIX.25-worker-start.txt` (SHA256 33a7270a…4617). No subagents.
- Pins hashed at start, all matching: the spec 116c9cc4…; package-graph.csv 2213cb9f…; the START, the worker prompt, the chain notes, the contract, and the seven rulings and answers the START names. `out/t101/STOP-PAID` is left in place.
- Scratch: `<scratchpad>/FIX.25/` with `home/` and `tmp/`.
- Live stage: none. No model, provider or non-loopback call in any process. Real `/usr/bin/sandbox-exec` only in this ticket's two gated cases.

## Status

- 2026-12-31T13:34:22Z: ruling 1's point 6 probe is done and reads as the ruling expects. The build goes on.
- 2026-12-31T13:42:10Z: **checkpoint.** The read past a driver stop is built, AC1 to AC4's cases are green and their mutants killed, and every reading is as ruled. 409 lines measured (`packages/`, the API reports excluded) against the stop at 700. No return.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. Notes due at close, no flip: D-T96b-1 and D-T105-1 (met in part).

## Requirements

- Deliverables 1 to 6 of the contract, with its re-anchor block and ruling 1. No requirement id stamped.

## Acceptance criteria

- AC1 to AC7 and the universal AC.

## Plan

1. `LiveEngine.swept` and `ReferenceEngine.swept`; the read past a driver stop in `src/headless.ts`; the probe; AC1 to AC4's cases and mutants. **The checkpoint commit.**
2. The `cancel` job's steps 2 and 3 with their resumes, their spend, and T105f's collector case.
3. The denial's `/bin/ps` member and its header comment; the two gated cases, once each.
4. The versions, the API reports, the target digest; ADR-464, the records, GATE-READY, the gate, the close.

Estimate: about 267 raw, 908 at 3.4 and 999 at 3.74. Under about 1,750: proceed.

## Search: landed cases and pins that read a file this ticket touches

## Test matrix

| AC | cases | mutants |
|---|---|---|
| AC1 | `headless-swept.test.ts` 1 and 2 (`run wait`; the run's own `run` sent again), composed world | the read past dropped (both cases); `runs/resume` sent; the engine's read settled at once |
| AC2 | the same file, 3 (composed world, an engine that refuses every launch, the sweep's end held) and 4 (fixture run, a `running` head) | the end not awaited; the end read only at a suspended head |
| AC3 | 5 to 8: a parked head, a suspension with no driver stop, `--wait-ms`, SIGINT | the rule widened to every suspension, and to every stop |
| AC4 | 9 and 10: the records with the sweep's end; both while the page is still being written | the last read dropped; the end sampled after the read |
| deliverable 2 | 11: the client's accepted denial, and the frame still awaited kept | the exception dropped; the frame asked for again |
| deliverable 1 | `sdk`'s `engine-resume.test.ts`, two cases: held, ended, nothing to sweep; ended by the host's drain | the read settled at once |
| AC5 | the `cancel` job's cases and T105f's collector case | the resume skipped; the resumed call left out; the zero first part read as unknown |
| AC6 | `lv10-bin-real.test.ts`, two gated cases; `lv10-bin.test.ts`' child cases for the denial's new member | read at fixture, in the child cases |

## Progress

- **Ruling 1's point 6, the probe** (13:32:54Z to 13:34:22Z; at fixture, in process: T95a.1's composed world over `productionRun`'s inputs read from a `trust/` document, the fixture backend, egress denied). One `conversation` run, its call held, its engine drained at a broken pipe (141); then `run wait` sent at once on the next engine.
  - **The run's records in order:** 1 to 33, `ledger.run.created` to `ledger.run.suspended` (`host_shutdown`, no wait), the cut call at 27 to 30 (`model.call.requested`, `model.call.failed`, `budget.usage.consumed`, `kernel.interrupt.applied`); then `ledger.run.resumed` at 34, the second call at 65 to 67 (`model.call.completed`), and `ledger.run.completed` (`answered`) at 70.
  - **Before the fix:** exit 7, `suspended`; the store still ends at 33.
  - **After it:** exit 0, `completed`, `answered`, six times in six. The wait sent `runs/get`, `runs/subscribe` and `runs/events` only.
  - The probe's file was never committed.
- **Part 1, the checkpoint.** The public read is `swept` on `LiveEngine` and on `ReferenceEngine`: the plane's own promise, handed through. The rule is in `observe` (`src/headless.ts`): `isSwept` is sampled before `readOn`; `isPast` marks an observation that has gone on past a driver stop; the wait then also races the sweep's end.
  - **Mutants (13:38Z to 13:39Z),** each run against its named case only, restored by SHA256, and killed on its case's own assertion: the read past dropped, twice; `runs/resume` sent; the engine's read settled at once; the end not awaited; the end read only at a suspended head; the rule widened to every suspension, and to every stop; the last read dropped; the end sampled after the read; the awaited frame asked for again; the denial's exception dropped; `sdk`'s read settled at once.
    - The last one's first run survived: `sdk`'s cases read the built `dist`, which that run had not rebuilt. Built first (T97b's lesson), it is killed, and the build is restored.
    - One more, that a settled sweep ends an observation that met no driver stop, fails five landed cases of `headless.test.ts`.
  - **Landed files, one at a time, all green:** `headless` 9, `headless-approvals` 12, `headless-output` 11, `headless-dispatch` 7, `headless-gate` 20, `headless-bin` 10, `headless-scan` 5, `headless-child` 3, `scan` 10, `legs/driver` 16, `packed` 3, `preflight` 9.
- **The versions:** `sdk` 0.21.2 → 0.22.0; `reference-agent` 0.13.0 → 0.14.0, its peer range on `sdk` `^0.22.0`. The landed target digest `sha256:832c1fa0…` was reproduced from the landed declaration with `contracts.digest`, then recomputed as `sha256:3e09f34e…`. `pnpm api` and `pnpm semver`: `sdk` required major, recorded major; `reference-agent` the same. The lockfile holds no line of the peer range. `api-report` 6, `reference-agent-release` 5, `contracts-peers` 41 and `package-rules` 14 pass.
  - My first run of those four tooling files used the wrong runner (`node --test`), and each failed at load before any check ran. Through the root vitest config they pass.
