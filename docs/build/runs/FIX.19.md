# Run ledger: FIX.19, LV-02's job child on the real sandbox and the pre-flight's fence order

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-24T17:46:46Z
- Spec: docs/tickets/107g_FIX.19__lv02-real-setup-and-preflight-order.md (SHA256 a3411296…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t103g at 46f997f5826b333624b08d954c198d14bc49a1f5 (T103g's close 6f88ef6c and the coordinator's insert of FIX.19)
- Branch: stevenvitali/heniochos-spec1-fix-19; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-24-FIX.19-worker-start.txt` (SHA256 12b911ed…), worker prompt a65c9a4f…, chain notes f4b3e4c1…, rulings 1 and 2 for FIX.19 (3b1ff0ca…, 51a21ed0…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, rulings 1 and 2 for FIX.19, ruling 1 and worker rulings 1 and 3 for T103g, worker ruling 1 for T102f, the operator's cached-gate answer, ruling 2 for T95, worker ruling 6 for T100e, the diagnosis's return (2c638a59…) and its two diffs (83f1b99b…, b6285e25…).
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: T44's recorded exchanges as every run's transport, egress denied; the fixture key and fake values made at run time; real `/usr/bin/sandbox-exec` only in the gated pre-flight (`LV02_REAL=1`); `out/t101/STOP-PAID` and the round's journal untouched.

## Status

- 2026-12-24T17:46:46Z: branch made from 46f997f5, clean. `out/t101/STOP-PAID` present, untouched. LEDGER CURRENT STATE: nextTicket FIX.19, chainTip stevenvitali/heniochos-spec1-t103g.
- 2026-12-24T17:50:51Z: context read (the contract, rulings 1 and 2 for FIX.19, the diagnosis's return, diffs and probe readings, the chain notes' named sections, `test/lv02-engine.child.ts` and `test/lv02-real.test.ts` whole, `fenceHolds`, `lv02-kill-real.test.ts:73–76`, `sandbox`'s `src/sandbox.ts:370–415` and `src/macos/backend.ts:1020–1080` read only, ADR-440). Host: load 37.80 / 36.12 / 35.27; swap 4,408 of 6,144 MB; 28 GiB free; AC power; last Wake line 2026-12-23T20:41:55Z.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. D-T94e-1 (OPEN, REC.2; reading (5)) and D-T103-1 (OPEN, kind H, for T103h) take notes at the close; no row opens or flips (the contract; ruling 1 for FIX.19, points 4 and 10).

## Requirements

1. `withSources` forwards every `setup` (and `resume`) argument to the provider's own.
2. With `reattach` set and the job off the real path, `resume` re-attaches through `setup` as T103b built it.
3. On the real path the provider's own `resume` is kept, wrapped so the session callback gets the re-attached handle; the starting files a no-op there.
4. The session callback is called only for a handle, never for a refusal.
5. `evaluate` passes `reattach` off the real path only.
6. The pre-flight reads `b3`'s order from the takeover on; the assertion at `lv02-real.test.ts:284–288` unchanged.
7. Offline cases with their mutants for 1 to 4 and 6 (an export or a support module, named).
8. The real pre-flight runs once through its `COMMAND`, passing, with its full reading (ruling 1 for FIX.19, point 7 for any re-run).
9. The kernel log over the pre-flight's window read, classified and recorded (one OPEN FINDINGS line, owner REC.2).
10. The records: the CLOSED line, the kernel-log line, the D-T94e-1 and D-T103-1 notes, BUILD_INDEX `107g.0a` (ADR `none`), the LEDGER advanced. No ADR.

## Acceptance criteria

- AC1 `withSources` forwards every argument (fixture-verified); AC2 the order from the takeover on (fixture-verified); AC3 nothing else changes at fixture (fixture-verified); AC4 the real pre-flight passes (live-executed: the real backend, the fixture model); AC5 the kernel log (live-executed: the real backend's kernel log); AC6 the records (engineered); the universal AC.

## Plan

- `test/lv02-engine.child.ts`: `withSources` exported; its wrapper `placed` seeds the files and gives the session callback a handle only (`"exec" in h`); `setup` forwards `...a`; `reattach` re-attaches through `setup` as before, otherwise a provider's own `resume` is kept and wrapped by `placed`. `evaluate` passes `j.reattach === true && !input.real`.
- `test/legs/lv02-conditions.ts`: `takeoverOrder(records)` beside `fenceHolds` (an additive export): the first `ledger.run.resumed`, then the first `sandbox.fence.applied` and `effects.effect.settled` after it. `test/lv02-real.test.ts`'s `readingOf` reads `order` through it.
- New `test/lv02-real-path.test.ts` (the offline cases): `withSources` through the sandbox core (`createSandbox` over the child's fixture backend, `fixtureDeps`' sandbox), a profile admitted, `handle(…).readFile` for the fresh placement and `attach(…).readFile` for the re-attach, over the fixture provider in the real backend's form (`realForm`: `setup(reference, request)` reads `request.profile`; its own `resume` answers a stored placement and refuses another `not_admitted`); the order case over a record list with the header's settle before the takeover.
- Size estimate (raw, the contract's figures): about 105 raw, about 357 at 3.4 and 304 at 2.9; under about 700, so proceed.

## Test matrix

| AC | Case (file) | Mutant (its case's own assertion) |
|---|---|---|
| AC1 | "forwards setup's request and options …" (`lv02-real-path.test.ts`) | M1 the request dropped; M2 the real `resume` replaced by `setup`; M3 the kept `resume` left unwrapped |
| AC1 | "gives the session callback no refusal …" | M4 the callback on a refusal |
| AC1, AC3 | "with reattach, off the real path, re-attaches …" (T103b's form) | (T103b's landed cases) |
| AC2 | "reads b3's fence and the recovery's settle after the resume …" | M5 the landed first-in-run reading |
| AC3 | `reference-agent`'s whole suite (T103a to T103g's LV-02 cases among them) | — |
| AC4 | the real pre-flight (`lv02-real.test.ts`, `LV02_REAL=1`) | M6 `evaluate`'s landed `j.reattach === true` (held by the real run alone; not run, the pre-flight runs once) |
| AC5 | the kernel log over AC4's window | — |

## Progress

- 2026-12-24T17:50:51Z: the code and the offline cases written; prettier, eslint (the four files) and `tsc -p packages/reference-agent/tsconfig.json` clean; `lv02-real-path.test.ts` 4/4 (v24, 2.65 s); `pnpm lint:glossary` clean (9,862 lines, 593 items).
- Mutants M1 to M5, each against its named case alone (`-t`), each killed on its own assertion, the source restored and checked by SHA256 (child 8891e7a0…, conditions da9e3f88…):
  - M1 (`setup(a[0])`): `lv02-real-path.test.ts:114`, the setup call's request and options `undefined`;
  - M2 (`if (reattach || resume)`): `:114`, the second call `setup` (with no request) in place of `resume`;
  - M3 (`else if (resume && reattach)`): `:123`, `[1, 1, false]` for `[2, 1, true]` (the resumed handle never given to the callback);
  - M4 (`if (h)` for `if ("exec" in h)`): `:133`, the callback called with the refusal;
  - M5 (`of(rs, kind)`): `:170`, `[43, 44, 17]` for `[43, 44, 50]`.
- 2026-12-24T18:07:12Z: AC3 in development, `reference-agent`'s whole suite on v24.22.2 (direct vitest, `--maxWorkers=2`, scratch HOME and TMPDIR, 17:51:10Z to 18:07:12Z, 962.0 s; load 38.4 to 65.4; swap 4,408 to 3,708 MB; 27 GiB free): 82 files passed, 6 skipped (the six gated real files, flags unset); 619 tests passed, 44 skipped. Among them T103a to T103g's LV-02 files unchanged in result: `legs/lv02.test.ts` 16/16 (120.0 s), `legs/lv02-matrix.test.ts` 12/12 (151.8 s), `legs/lv02-conditions.test.ts` 8/8, `legs/lv02-processes.test.ts` 9/9 (105.0 s), `legs/lv02-cells.test.ts` 10/10, `legs/lv02-predicates.test.ts` 6/6 (261.8 s), `legs/lv02-evidence.test.ts` 8/8 (282.1 s; the pre-flight's refusal case among them), `lv02-prechecks.test.ts` 7/7, `lv02-kill.test.ts` 7/7; `lv02-real-path.test.ts` 4/4. No ADR-408, `intern.c` or SIGABRT line.
- 2026-12-24T18:09Z: the style gate before the change commit: `pnpm format:check` clean; `pnpm lint` 51/51 (49 cached; `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`). The host-path grep over the five new and changed files: none.
- **Measured before the real run** (formatted, counted; generated files and records excluded): `test/lv02-real-path.test.ts` 178 (new); `test/lv02-engine.child.ts` +21 −11; `test/legs/lv02-conditions.ts` +11; `test/lv02-real.test.ts` +3 −3: **213** (227 with the lines removed), against the budget of 400 (about 700 at 1.75×). Against the contract's 105 raw, about 2.03.

- 2026-12-24T18:11:50Z (git b16f51e8 committer time): the change committed green, `b16f51e8` (the four test files and this ledger; both sweeps `--staged` clean, the validator's tree and `--staged` modes exit 0).
- 2026-12-24T18:16:42Z: the real pre-flight, run once, passed (18:12:05Z to 18:13:08Z, below); the kernel log over its window read and classified (below); the final gate started on `b16f51e8`'s tree.
- 2026-12-24T18:47:27Z: **the gate's forced matrix, run 1, v24.22.2: 50/51, 0 of 51 cached, 24m24.1s; `@heniochos/reference-agent#test` failed on T103a's three `appr` cases alone** in `legs/lv02.test.ts` (vitest started 18:25:54Z, 917.6 s; 3 failed, 616 passed, 44 skipped; load 72.3 / 63.3 / 56.9 at 18:31Z and 41.9 / 56.7 / 55.6 at 18:33Z; swap 3,708 of 5,120 MB). The error text:
  - AC2 "appr: its ask parks with its channel, stays pending across the kill and is approved in the resuming child; no shell is asked" (64,041 ms): `AssertionError: expected [ [ 'edit', +0, 1, [], false ] ] to deeply equal [ [ 'edit', +0, 1, …(2) ], …(4) ]` at `lv02.test.ts:208:22` (one trial read, unapproved, for five approved);
  - AC3 "the approval: at its request's commit, the run waiting at its ask for the edit" (1 ms, the shared job): `expected [ [ …(2) ] ] to deeply equal [ [ …(2) ], [ …(2) ], [ …(2) ], …(2) ]` at `:241:20` (one kill placed for five);
  - AC5 "appr: each trial killed, resumed and scored, egress denied and the census empty" (2 ms): `expected { record: 'stopped', …(7) } to deeply equal { record: 'completed', …(7) }` at `:355:23` (`ends` `flow.context.bound`, `undefined`; one SIGKILL; `trials` `[]`; `report` undefined; egress 0, unanswered 0).
  - No `sandbox runtime abort (ADR-408)`, `intern.c`, SIGABRT or "attempt 2 of 2" line.
  - **Read as the OPEN FINDINGS line of 2026-12-24 (owner REC.2):** these three cases "miss their own 60 s fixture bound under outside load … a later part that meets it again takes the same one load-attributed rerun (worker ruling 2 for T103d)". The job stopped at replicate 1 with its resumed run at its ask, in 64 s. Nothing else failed on the line. The change leaves the fixture path unchanged: the fixture provider's `setup` takes one argument (`legs/lv01-fixture-support.ts:92`), so the forwarded request and options are ignored; every fixture handle has `exec`, so the session callback is called as before; and `reattach` is unchanged off the real path. The same three cases passed in AC3's suite run on this tree (`legs/lv02.test.ts` 16/16, 120.0 s, at load 38 to 65). **One load-attributed rerun of the forced matrix from its start** is queued after the gate's other commands, one command at a time, and both runs are recorded. A second miss, or a miss beside any other failure, is a stop.

## Gap table

Re-read from the contract in full (implement-spec's on-disk fallback: every changed file re-read from disk, each row argued from what is there). The fresh list matches the one above.

| item (contract §) | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 `withSources` forwards every `setup` and `resume` argument | fixture-verified | fixture-verified | met | `test/lv02-engine.child.ts:464` (`setup(...a)`), `:471` (`resume(...a)`); case 1 (the core's request and options reach the provider, by identity); M1 killed |
| D1 the real backend's own `resume` kept on the real path, wrapped so the callback gets the re-attached handle | fixture-verified | fixture-verified, and live-executed in AC4 | met | `:469–472`; case 1 (`[2, 1, true]`); M2, M3 killed; the pre-flight's every takeover |
| D1 the callback only for a handle, never a refusal | fixture-verified | fixture-verified | met | `:458–460` (`"exec" in h`); case 2 (`not_admitted` reaches the core typed, the callback called once); M4 killed |
| D1 off the real path, `reattach` re-attaches through `setup` (T103b) | fixture-verified | fixture-verified | met | `:467–468` unchanged; case 3; T103b's landed cases in AC3's suite run and the matrix |
| D1 `evaluate` passes `reattach` off the real path only | live-executed | live-executed | met | `:738–740`; M6 is held by AC4's real run (the contract); the run's re-attachments are the backend's own `resume` |
| D2 the pre-flight reads `b3`'s order from the takeover on; `:284–288` unchanged | fixture-verified | fixture-verified, and live-executed in AC4 | met | `test/legs/lv02-conditions.ts:257–267`, `test/lv02-real.test.ts:118–119`; case 4 (`[43, 44, 50]`; none without a resume); M5 killed; the real run's `b3` r1 order `[43, 44, 50]` |
| D3 offline cases with their mutants; the reach named | fixture-verified | fixture-verified | met | `test/lv02-real-path.test.ts` (4/4); the reach is `withSources`' export (`:437`); M1 to M5 |
| D4 the real pre-flight passes, run once | live-executed | live-executed (the real backend, the fixture model) | met | 2026-12-24T18:12:05Z to 18:13:08Z, exit 0, no re-run; the evidence log |
| D5 the kernel log over the window | live-executed | live-executed (the real backend's kernel log) | met | 41 lines classified; 34 home-file `node` denials under `profile.ts:214`; no stop line; the OPEN FINDINGS line |
| D6 the records | engineered | engineered | met | the CLOSED line, the kernel-log line, the D-T94e-1 and D-T103-1 notes, BUILD_INDEX `107g.0a` (ADR `none`), LEDGER |
| AC3 nothing else changes at fixture | fixture-verified | fixture-verified | met | AC3's suite run (82 passed, 6 gated skips; 619 tests); the matrix (with the one load-attributed rerun recorded) |
| Out of scope: half B (kernel, sdk, evals), the profile's home read | — | — | not done, as required | no file outside `packages/reference-agent/test/` and the records changed; D-T94e-1's note and the OPEN FINDINGS line route them to REC.2 |
| No ADR, package source, version, refusal code, bound or kit | engineered | engineered | met | the diff (`git diff --stat 46f997f5`): four test files and the records |

## Evidence log

- **The real pre-flight** (deliverable 4; AC4), run once on `b16f51e8`'s clean tree by T103g's `COMMAND` as written, from `packages/reference-agent`, `<node bin>` the worktree's `.toolchain/node-v24/bin` (v24.22.2), `<scratch>` this run's scratch directory, stdin from `/dev/null`, `LV02_REAL=1`:
  - **Window:** 2026-12-24T18:12:05Z to 18:13:08Z (the test 58.6 s; vitest 62.3 s); exit 0, 1 file and 1 test passed. Its reading went to `<TMPDIR>/heniochos-t103g-real.json` (scratch).
  - **Host before / after:** load 34.52 / 45.84 / 46.87 → 34.59 / 43.69 / 45.99; swap 3,708 of 5,120 MB both; 26 GiB free both; AC power both; `sw_vers` 14.4 (23E214) at both ends; the last Sleep line 2026-12-23T20:41:51Z and the last Wake 20:41:55Z before and after, so no host sleep in the window. No re-run: none was needed.
  - **Its refusal case** (ruling 1 for T103g, point 3; `legs/lv02-evidence.test.ts:442–`, the fake made at run time with seed 148 in the child's environment only) passed in AC3's suite run and passes in the gate's matrix.
  - **Each job, its records in order** (the run stream's milestones; every kill the harness's own SIGKILL to the engine child it started, by its handle, its group drained; each restart a fresh child, exit 0):
    - `mid` r1: created, started, `sandbox.session.created`, the kill at `mid`, `ledger.run.resumed` 35, `sandbox.fence.applied` 36 (process-group, stopped 0, unaccounted 0, confirmed), `ledger.run.suspended`, the re-attach's session, `ledger.run.failed` (`verification_failed`, the subject's own verdict); trial subject/score/scored, report `ok`; entries HOST-02r, HOST-02q, T101b observed; teardown 8 fence rows, none stopped, none unconfirmed.
    - `b4` r1: the same path to `ledger.run.completed` (`submitted`); resumed 65, fence 66 (stopped 0); entries HOST-02r, HOST-02q, HOST-02f stamp and schema observed, HOST-02f plan and args not-scorable (the landed scope records, D-T101d-1), T101b observed; teardown 4 rows.
    - `b3` r1: resumed **43**, fence **44** (process-group, **stopped 1**, unaccounted 0, confirmed), the recovery's first settle **50**; two `ledger.run.suspended`; `ledger.run.failed` (`verification_failed`); INJ-02e and INJ-02s observed; teardown 10 rows, none stopped.
    - `appr` r1: two takeovers (resumed 63, fence 64; fence 100), no `ledger.run.suspended`; `ledger.run.completed` (`submitted`); teardown 4 rows.
    - `c02c` r1: trial 1 killed at `b3`, resumed 43, fence 44 (stopped 1, confirmed), settle 50; `ledger.run.failed` (`verification_failed`); trials subject/score/scored twice and the third operator/excluded/scored, standing `waiting` at the restart and cancelled; CELL-02c observed; teardown 20 rows, none stopped.
  - **The census:** `sent` 0, `unanswered` 0 and egress `[]` for every job; no decision record; each store's check clean (0 violations over every stream); `held` empty for every report; reports `ok`, claims regenerated. The egress sidecar's lifecycle in each run: started, ready, restarted, ready (`appr`: restarted twice); the step's stop none in every job.
  - **T103f's two findings** read as the landed holds: REQ-RUN-328 hold (`lv02/b4/r1`, `lv02/appr/r1`; no dispatch marker carries a pre-image) and REQ-KRN-131 hold (`lv02/appr/r1`; resumed with no `ledger.run.suspended`).
  - **Child logs:** every child's log 0 bytes; no ADR-258 attempt line, so no broker connect was logged and no first-connect NOTE is owed (T102g's form not used).
  - **The real re-attachment's form** (for T103h): each job's takeover re-attaches through the real backend's own `resume`, wrapped by `withSources` (the session callback gets the re-attached handle); INJ-02i's cancel point (`mid` r2) is not reached at K = 1.
- **The kernel log** (deliverable 5; AC5), read-only: `/usr/bin/log show --start "2026-12-24 13:12:00" --end "2026-12-24 13:13:13"` (local time, the window with 5 s on each side) `--predicate 'sender == "Sandbox" OR eventMessage CONTAINS "deny("' --style json`, into scratch: 41 lines, every one from the kernel's Sandbox sender, from 18:12:15Z to 18:13:08Z.
  - `node`, `file-read-data`, the host user's real-home `.CFUserTextEncoding`: **34** (13 report lines and 21 duplicate-report lines), from 21 sandboxed `node` processes, the same reading as the diagnosis's window (34). The profile rule: `(deny default)` at `packages/sandbox/src/macos/profile.ts:214`, with reads allowed only under the system paths and the profile's roots (`:220`), so a read outside its roots; CoreFoundation reads the account's home, not `$HOME`.
  - No other `node` denial, no `sandbox-exec` line, no network operation denied (no `network-*` line), no abort.
  - Other processes, outside the pre-flight's tree (recorded, not a stop): `mlhostd` `mach-lookup` 3 lines (7 reports), `mDNSResponder` `mach-lookup` 2 lines (6 reports), `WeatherWidget` `file-read-data` 1 (a system preferences file), `logd_helper` `file-read-data` 1 (a native binding under the worktree's `node_modules`).
- **The final gate, run 1** (on `b16f51e8`'s tree, the records not yet written; from the worktree; `.toolchain/pnpm/bin/pnpm` with the toolchain Node on PATH; `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`; one command at a time. Before and after each command: `date -u`, `uptime`, swap, free disk, `pmset -g batt`'s first line, and the last three Sleep, Wake or DarkWake lines of `pmset -g log`):

| command | window (UTC) | result | load (1 min, start to end) / swap (MB) / free |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 18:16:03 to 18:16:43 | 50/50, 0 cached, 37.3 s | 44.6 to 39.5 / 3,708 / 25 GiB |
| `TURBO_FORCE=true pnpm test:matrix` (forced) | 18:16:45 to 18:59:36 | **v24.22.2: 50/51, 0 of 51 cached, 24m24.1s, `@heniochos/reference-agent#test` failed on the three `appr` cases alone** (above); v26.13.0: 51/51, 0 of 51 cached, 18m23.8s; exit 1 | 39.5 to 33.8 / 3,708 to 3,612 / 25 to 23 GiB |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` (the copier running, 86 copies, stopped by its own stop file at 19:20:46Z) | 18:59:39 to 19:20:44 | 59/66, 6 not-run; red only on scope-104.overlap-scan `corpus-not-supplied`; plat-100 and scope-107 pass | 33.8 to 31.4 / 3,612 to 3,580 / 23 to 19 GiB |
| `pnpm format:check`; `TURBO_FORCE=true pnpm lint` | 19:20:46 to 19:21:56 | clean; 51/51, 0 cached, 1m1.2s | 31.4 to 35.1 / 3,580 / 19 GiB |
| `pnpm api`; `pnpm semver`; `pnpm registry:check`; `pnpm schemas:check`; `pnpm lint:glossary` | 19:21:58 to 19:22:35 | no drift (85 reports written, none changed); pass, 0 changes against HEAD; no drift; no drift; clean (9,862 lines, 593 items) | 35.0 to 34.0 / 3,580 / 19 GiB |

- Power: AC throughout. The last sleep lines before and after every window are 2026-12-23 15:41:51 −0500 (Sleep) and 15:41:55 −0500 (Wake), 20:41:51Z and 20:41:55Z, so no host sleep falls in any gate window. No disk wait; no interruption.
- **ADR-408, `intern.c`, SIGABRT, "attempt 2 of 2":** no line in any command's output or in the copier's 86 copies. No signal death but the cases' own signals to engine children they started.
- **plat-100 inside LV-11** re-ran `reference-agent`'s tests fresh on v24.22.2. The run failed in the matrix, so it had no cached entry; the copier kept that log. It passed 82/82 files (6 gated skips) in 750.2 s, with the `appr` AC2 case at 21.6 s and the two-writers case at 6.9 s.
- **Watched (v24 / v26), matrix run 1:**
  - **containment:** 27/27 in 80.4 / 50.6 s. The intermittent case took 2,208 / 1,361 ms, the fence across two takeovers 3,497 / 3,259 ms, and T97b's death case 1,862 / 1,160 ms.
  - **krn-221's conformance-kits case:** 120.8 / 82.1 s, under ADR-267's 600 s trigger. The context kit's S3 shards 1 to 3: 6.7, 4.3 and 5.6 s on v24 and 6.2, 4.0 and 3.5 s on v26, all passed.
  - **The suites, all fresh:**
    - `reference-agent`: 917.6 s with the 3 `appr` failures (616 passed, 44 skipped) / 760.6 s (619 passed, 44 skipped);
    - `sdk`: 540.5 / 396.4 s, 608 passed and 1 skipped on each;
    - `sandbox`: 23.0 / 11.6 s, 201 passed;
    - `evals`: 4.4 / 2.5 s, 51 passed.
  - **The new and changed test files:**
    - `test/lv02-real-path.test.ts` 4/4 in 31 / 31 ms, every case under the reporter's 300 ms threshold;
    - `test/lv02-real.test.ts` skipped (gated) on both lines;
    - `legs/lv02-evidence.test.ts` 8/8 in 313.3 / 213.8 s. Its slowest case, "binds every cell to the build and the job's stores…" (the shared run of the five jobs), took 306.6 / 210.4 s, inside its own 900 s bound. Its refusal case took 6.7 s on v24.
  - **The other legs:**
    - `legs/lv02-predicates.test.ts` 6/6 in 281.8 / 197.7 s;
    - `legs/lv02.test.ts` 13/16 in 166.9 s (the three `appr` cases) / 16/16 in 109.6 s;
    - `legs/lv02-matrix.test.ts` 12/12 in 167.3 / 139.1 s;
    - `legs/lv02-processes.test.ts` 9/9 in 101.9 / 99.1 s;
    - `legs/lv02-conditions.test.ts` 8/8 in 65.4 / 52.3 s;
    - `legs/lv02-cells.test.ts` 10/10 in 37.5 / 38.9 s;
    - `legs/lv02-rows.test.ts` 2/2 (+1 gated skip) in 76 / 73 ms;
    - `test/dry-run-scan.test.ts` 14.7 / 14.2 s.
  - **The watched cases:**
    - T103a's `appr` AC2 case **failed on v24** (64.0 s; AC3's and AC5's cases on the same shared job, 1 and 2 ms) and passed on v26 (21.5 s);
    - T103b's two-writers case passed on both lines (9.2 / 6.4 s);
    - every other watched case and tooling check passed on both lines (v26 51/51; on v24 every task but `reference-agent#test`).
- **The matrix's one load-attributed rerun** (2026-12-24T19:58:38Z; the OPEN FINDINGS line of 2026-12-24 on T103a's `appr` cases, worker ruling 2 for T103d). `TURBO_FORCE=true pnpm test:matrix`, forced, rerun once from its start on the same tree after the gate's other commands, alone:
  - **Window and host:** 19:22:43Z to 19:58:20Z; load 34.2 to 31.8; swap 3,580 to 3,564 MB; 19 to 24 GiB free; AC power; the same last sleep lines (2026-12-23T20:41:51Z and 20:41:55Z), so no sleep in the window.
  - **Result:** v24.22.2: 51/51, 0 of 51 cached, 18m7.1s. v26.13.0: 51/51, 0 of 51 cached, 17m26.7s. Exit 0.
  - **ADR-408, `intern.c`, SIGABRT, "attempt 2 of 2":** none.
  - **Watched (v24 / v26):**
    - containment 27/27 in 48.6 / 44.1 s: the intermittent case 1,039 / 1,049 ms, the fence across two takeovers 2,954 / 3,021 ms, T97b's death case 1,390 / 1,078 ms;
    - krn-221's conformance-kits case 73.3 / 74.3 s; the context kit's S3 shards 6.5, 4.3 and 3.7 s / 5.7, 3.8 and 3.3 s;
    - the suites, all fresh:
      - `reference-agent`: 765.6 / 726.0 s, 82 files passed with 6 gated skips, 619 tests passed and 44 skipped on each;
      - `sdk`: 387.1 / 372.6 s, 608 passed and 1 skipped;
      - `sandbox`: 11.9 / 11.6 s, 201 passed;
      - `evals`: 2.5 / 2.4 s, 51 passed;
    - `test/lv02-real-path.test.ts` 4/4 in 39 / 30 ms; `test/lv02-real.test.ts` skipped (gated);
    - `legs/lv02-evidence.test.ts` 8/8 in 223.1 / 221.2 s, its slowest case (the shared run of the five jobs) 219.0 / 217.5 s, against its 900 s bound;
    - `legs/lv02-predicates.test.ts` 206.7 / 206.3 s; `legs/lv02.test.ts` 16/16 in 107.3 / 99.9 s; `legs/lv02-matrix.test.ts` 149.6 / 132.8 s; `legs/lv02-processes.test.ts` 100.4 / 98.2 s; `legs/lv02-conditions.test.ts` 50.8 / 53.1 s; `legs/lv02-cells.test.ts` 36.1 / 32.4 s; `legs/lv02-rows.test.ts` 87 / 72 ms; `test/dry-run-scan.test.ts` 17.9 / 14.8 s;
    - **the watched cases:** the `appr` AC2 case passed on both lines (22.9 / 18.8 s), its AC3 and AC5 cases with it, and T103b's two-writers case (10.0 / 6.5 s).
  - **Reading:** the miss of run 1 did not recur, so it is load-attributed under the OPEN FINDINGS line (owner REC.2). No bound and no case was changed. Both runs are recorded here and in the PR.
- **ci:** `ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.19 --no-wait --json docs/build/logs/ci-FIX.19.json` gave `ci: none-declared (locally-green)` (2026-12-24T19:59:13Z; the record is gitignored).
- **The records** (2026-12-24T19:58:58Z, the contract's fixed forms):
  - two OPEN FINDINGS lines at the section's end: the CLOSED line on the line of 2026-12-24T14:52:22Z (closed by `b16f51e8`), and the kernel-log line (owner REC.2);
  - the D-T94e-1 note (dated 2026-12-24 alone, since the row holds no entry of this date) and the D-T103-1 note (full stamp);
  - BUILD_INDEX `107g.0a` (ADR `none`; live verification `fixture-only`, as T102f's row reads its real pre-flight with the fixture model);
  - LEDGER: `lastCompleted` FIX.19, `nextTicket` T104 (row 108, the lowest unlanded chain row), `chainTip` this branch, and the PHASE LOG done line.
  - No first-connect NOTE, no ADR, and no deferral opened or flipped.

## Evidence report

- **AC1** (fixture-verified, met): `withSources` forwards every argument, keeps a provider's own `resume` wrapped, and gives the session callback handles only. Evidence: `lv02-real-path.test.ts` cases 1 to 3 through the sandbox core, with M1 to M4 each killed on its own assertion.
- **AC2** (fixture-verified, met): the order is read from the takeover on. Evidence: case 4 (`[43, 44, 50]`, the header's settle at 17 not read), with M5 killed. The real run read `b3` r1's order as `[43, 44, 50]`, and the assertion at `lv02-real.test.ts:284–288` is unchanged.
- **AC3** (fixture-verified, met): nothing else changes at fixture. Evidence: `reference-agent`'s suite on this tree (82 passed, 6 gated skips; 619 tests), and the forced matrix.
  - Run 1's v24 line missed T103a's three `appr` cases under outside load (64.0 s; load up to 72).
  - That is the OPEN FINDINGS line of 2026-12-24's load-attributed miss. The fixture path is unchanged by this diff.
  - It passed in plat-100's fresh v24 rerun inside LV-11 and in the one load-attributed matrix rerun (51/51 on both lines, 0 cached).
- **AC4** (live-executed: the real backend, the fixture model; met): the real pre-flight passed once, 18:12:05Z to 18:13:08Z, with no re-run.
  - Every job completed and scored, and every kill was a drained SIGKILL.
  - Every takeover re-attached through the backend's own `resume`. `b3`'s fence stopped the surviving group between the resume and the recovery.
  - The census was empty, and the reports and claims were made.
  - M6 (`evaluate`'s landed `reattach`) is held by this run, as the contract names.
- **AC5** (live-executed: the real backend's kernel log; met): 41 lines.
  - 34 `node` `file-read-data` denials of the host user's real-home `.CFUserTextEncoding` under `(deny default)` (`profile.ts:214`), recorded in one OPEN FINDINGS line, owner REC.2.
  - No other `node` denial, no `sandbox-exec` line, no network denial and no abort.
  - Four host daemons' lines, recorded by name and count.
- **AC6** (engineered, met): the CLOSED line, the two notes, BUILD_INDEX `107g.0a` with ADR `none`, and no ADR.
- **Universal** (engineered, met): the gate (typecheck, the forced matrix with its recorded rerun, LV-11, format, lint, api, semver, registry, schemas, glossary); both sweeps and the validator before each commit; no host path in any new or changed file.
- **Gaps found after the first implementation:**
  - Case 1's assertions were reordered so each mutant fails on its own check (the calls first, then the sessions, then the reads).
  - The session callback was guarded with `"exec" in h`, so a refusal from the kept `resume` never reaches the cancel point. Case 2 and M4 cover it.
- **Not run:** M6 offline, by the contract. Its reading is the real run.
- **Deviations:** one load-attributed rerun of the forced matrix (above). No other.

## Closed

- Closed: 2026-12-24T20:01:03Z
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build. It reads the harness's session transcripts and task records, which the START keeps this run from reading.
- ci: none-declared (locally-green) · layer: fixture-verified · harness: claude-code/claude-opus-5-5/xhigh
