# Run ledger: FIX.25, `run wait` reads past a driver stop until the start-up sweep has ended (offline)

- Harness: claude-code/claude-opus-5-6/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-31T13:32:54Z (this ledger's making; the branch was made from the base at 2026-12-31T13:30:45Z)
- Closed: 2026-12-31T15:25:52Z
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
- 2026-12-31T14:30:54Z: parts 2 and 3, ADR-464, the notes and the PR body are done; every listed file is green on its own. 734 lines measured (669 added, 65 removed; the API reports and the fixture excluded), against about 1,750. No stop was met. The final gate waits for the coordinator's GO.
- 2026-12-31T14:31:10Z: **a correction to the checkpoint's figure.** Its 409 lines counted 8 lines of the API reports by mistake. Without them it is 401 (382 added, 19 removed), still under the stop at 700.
- 2026-12-31T15:25:52Z: the final gate is green on 43d66f33, nothing rerun; LV-11 ended at 2026-12-31T15:24:18Z. Closed.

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

- **How it was searched:** each changed code file against every test under `packages/` and `tooling/`, by resolved relative import (followed through the test support modules) and by its name as text.
  - **124 files:** 96 in `reference-agent`, 17 in `sdk` and 11 in `tooling/test`. Each was run alone; § Evidence log gives each result.
  - **Dropped as false hits:** files that name another package's module of the same name (`contracts`' `compute`, `docs` and `run-seams`, `testkit`'s `evidence`, tooling's `binders`, `contracts-boundary` and `examples`).
- **Text pins on the sources I change:** `scan.test.ts` (`src/`'s files and imports, and `engine.ts`' text), `headless.test.ts:56` (its source list), `lv02-prechecks.test.ts:307`, `:349` and `lv05-prechecks.test.ts:416` (lines of `roles.ts` around the store port), `scripted-slot.test.mjs:22` (`engine.ts`), `reference-agent-release.test.mjs:40` (`target-manifest.ts`). None reads a line I changed. `legs/lv02-matrix.ts:492` names `roles.ts:403` in prose, above my lines, and still holds.
- **Engine doubles that lacked the new read:** `test/headless-support.ts`' `fixtureRun` alone. The others spread a real engine, or are built over `fixtureRun`.
- **Landed cases whose reading changes:** T105f's collector case alone (`legs/lv10-host.test.ts:462`), as the contract names it. In `legs/lv10-bin.test.ts` two landed cases now call `seamControl`, a step without its resume, and keep every assertion.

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
- **Part 2, the `cancel` job's steps 2 and 3.** Each gains its resume in `stepOf` (`legs/lv10-bin.ts`), shared by the seam's form and the `bin`'s. The spend is read once, after it.
  - **What the seam needed:** a price table. Without one the resumed call has no price, so the job would hold. `Injection.prices` (`legs/driver.ts`) is new, optional, and read by no landed case. The contract does not name that file: it is a test support change, named in the PR.
  - **Mutants (13:46Z to 13:50Z),** each killed on its case's own assertion: the resume skipped, over the step's case, the job's and T105f's collector's; the resumed call left out of the spend; a zero first part read as unknown.
- **Part 3, the denial and the two gated cases.** `/bin/ps` passes by its exact path under `fence=ps` alone. Mutants at fixture (to 13:52:01Z), each killed: it passed by the answering form; it refused under its own member; any program passed under that member.
  - **The gated run: once, no rerun.** 2026-12-31T13:52:08Z to 13:52:22Z, by `WAIT_COMMAND`, on AC power, load 2.3 before and 2.2 after, 26 GiB free and 29% of memory. Two passed, six skipped.
  - **After it I changed comments only,** in `lv10-bin-denial.mjs` and `legs/lv10-bin.ts`, to say what the run showed of `/bin/ps`.

## Gap table

The contract (SHA256 9ca508ca…16be), the START and ruling 1 for FIX.25 were re-read from disk.

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| ruling 1's point 6, the probe | a fixture reading | a fixture reading | met, as the ruling expects | § Progress |
| D1 the public read | fixture-verified | fixture-verified | met: `swept` on both engines | `sdk/src/defaults/roles.ts:99`, `:458`; `reference-agent/src/engine.ts:162`, `:622`; `sdk/test/engine-resume.test.ts:176`, `:191`; two mutants |
| D2 / AC1 | fixture-verified | fixture-verified | met | `headless-swept.test.ts:73`, both forms; four mutants |
| D2 / AC2 | fixture-verified | fixture-verified | met | `:100`, `:153`; two mutants |
| D2 / AC3 | fixture-verified | fixture-verified | met | `:169` (two forms), `:185`, `:195`; two mutants |
| D2 / AC4 | fixture-verified | fixture-verified | met. Of the two ways the contract gives to hold the page, the case holds stdout | `:207`, `:217`; two mutants |
| D2, the denial's exception and the kept frame | fixture-verified | fixture-verified | met | `:239`; two mutants |
| D2, an observation that met no driver stop | fixture-verified | fixture-verified | met by landed cases | one mutant fails five cases of `headless.test.ts` |
| ruling 1's point 3, the end sampled before each read | engineered | fixture-verified | met | `src/headless.ts:336`, before the read at `:338` |
| D3 / AC5 | fixture-verified | fixture-verified | met | `legs/lv10-bin.test.ts:119`, `:327`; `legs/lv10-host.test.ts:462`; five mutants |
| D4 / AC6 | engineered | engineered | met. **One reading differs from the contract's expectation:** neither resume asked for `/bin/ps`, so its member is held at fixture only | `lv10-bin-real.test.ts:167`; § Evidence log; three mutants at fixture |
| D5 / AC7 ADR-464 | engineered | engineered | met | the ADR; its index |
| D6 the versions and the digest | engineered | engineered | met | `pnpm semver`; § Progress |
| AC7 the notes and the OPEN FINDINGS line | engineered | engineered | met: two notes, no flip; the CLOSED line is written at the close | `DEFERRALS.md`; the LEDGER |
| out of scope | engineered | engineered | met: no change to the sweep, the kernel, the resume, the drain or `contracts`; the run refused after its header is left as it was | the diff |
| the stop clauses | engineered | engineered | met: none reached | the diff; § Evidence log |
| host safety | engineered | engineered | met: no paid or non-loopback call, no signal; real `sandbox-exec` in the two gated cases alone; no host path | the grep before each commit |
| clause: clock (BM-CLOCK-01) | engineered | engineered | met | every stamp from `date -u` as written |
| clause: CI (BM-CI-01) | engineered | engineered | met: `none-declared` (locally-green) | § Evidence report |
| clause: status layers (BM-STATUS-01) | engineered | engineered | met | this table; the ADR; the notes |
| clause: gate records (BM-GATE-05 to -09) | engineered | engineered | met: no gate here | the contract's header |
| clause: production (BM-PROD-01) | engineered | engineered | met: none | the contract's header |
| clause: tests (BM-TEST-01) | engineered | engineered | met | no case pins a living record |
| clause: harness (BM-HARNESS-01) | engineered | engineered | met | this ledger's header; the commit trailers |
| clause: records (BM-HIST-01) | engineered | engineered | met | `check-build-memory.sh . --staged` before each commit of records |
| clause: reporting (BM-DIGEST-01) | engineered | engineered | met | each return names its layer |
| the final gate | locally-green | locally-green | met | § Evidence log |

## Evidence log

### The two gated cases on the packed `bin`

| | `--wait-ms` expired | reader closed |
|---|---|---|
| started | 2026-12-31T13:52:08Z | 2026-12-31T13:52:21Z |
| exits, first process and `run wait` | 7, 0 | 141, 0 |
| records, before the resume and after | 33, 70 | 12, 39 |
| `ledger.run.resumed` at | 34 | 13 |
| the run's end | `completed`, `answered`, at 70 | `completed`, `answered`, at 39 |
| model calls, by the denials | one held, one answered | none, one answered |
| spend, cut and priced | USD 0.000623375, USD 0.0000013 | zero, USD 0.0000013 |
| first process's children | the sidecar's fork 1, `sandbox-exec` 1 | the sidecar's fork 1, `sandbox-exec` 1 |
| the resuming process's children | the sidecar's fork 1 | the sidecar's fork 1 |
| `/bin/ps` | 0 | 0 |
| network attempts, refused children | none, none | none, none |
| sandbox groups left in the registry | none | none |
| the prompt or the key in clear in any file | none | none |

- **No signal was sent** in either case.
- **`/bin/ps` was started by neither resume.** Neither run's records hold a placement, so the takeover's fence had no target (`sandbox/src/macos/fence.ts:171`, read, not run).

### The listed files, each run alone before the gate

2026-12-31T13:55Z to 2026-12-31T14:30:04Z, on f4f4542b's code, one file at a time under `--maxWorkers=2`. **All 124 exited 0:** 1,175 cases passed and 116 skipped, the skipped ones each file's gated cases. No LV-02 `appr` case stopped, and no log holds `sandbox runtime abort (ADR-408)`, `intern.c` or `SIGABRT`. Only records changed in the tree while they ran.

- **Tooling, 11 files:** `adoption-graph` 67 (20 s); `api-report` 6 (22 s); `contracts-peers` 41 (1 s); `engine-surfaces` 4 (0 s); `front-door` 34 (1 s); `glossary` 5 (1 s); `licence` 24 (5 s); `package-rules` 14 (3 s); `reference-agent-graph` 7 (2 s); `reference-agent-release` 5 (0 s); `scripted-slot` 13 (1 s).
- **`sdk`, 17 files:** `composed-engine` 7 (11 s); `custody-gate-loss` 2 (32 s); `custody-recorder` 6 (3 s); `custody-view` 2 (1 s); `engine-access` 12 (13 s); `engine-answer-closing` 24 (32 s); `engine-approvals` 1 (2 s); `engine-claim-release` 11 (7 s); `engine-disclosure` 21 (14 s); `engine-erasure` 5 (19 s); `engine-export` 5 (4 s); `engine-governance` 5 (8 s); `engine-held-answer` 10 (16 s); `engine-policy` 2 (1 s); `engine-restore` 5 (5 s); `engine-resume` 6 (6 s); `reexports` 5 (1 s).
- **`reference-agent`'s `test/legs/`, 57 files:** `legs/admission` 5 (1 s); `legs/broker` 2 (0 s); `legs/cases/case-set` 19 (2 s); `legs/catalogue` 3 (2 s); `legs/claim-report` 7 (1 s); `legs/driver` 16 (12 s); `legs/dry-run` 2 (0 s); `legs/evidence` 11 (0 s); `legs/jobs` 8 (1 s); `legs/lv01-checks` 5 (11 s); `legs/lv01-conditions` 14 (35 s); `legs/lv01-fixture` 11 (27 s); `legs/lv01-host-gate` 3 (12 s); `legs/lv01-host-job` 2 (4 s); `legs/lv01-predicates` 37 (10 s); `legs/lv01-rows` 1 and 1 skipped (1 s); `legs/lv02-cells` 11 (29 s); `legs/lv02-conditions` 8 (28 s); `legs/lv02-evidence` 8 (152 s); `legs/lv02-matrix` 12 (118 s); `legs/lv02-predicates` 6 (145 s); `legs/lv02-processes` 9 (75 s); `legs/lv02-rows` 2 and 1 skipped (1 s); `legs/lv02` 17 (102 s); `legs/lv03-conditions` 9 (24 s); `legs/lv03-evidence` 9 (65 s); `legs/lv03-free` 6 (29 s); `legs/lv03-host` 5 (7 s); `legs/lv03-predicates` 6 (18 s); `legs/lv03-probes` 9 (22 s); `legs/lv03-rows` 2 and 1 skipped (1 s); `legs/lv03-world` 2 (0 s); `legs/lv03` 6 (12 s); `legs/lv05-conditions` 4 (14 s); `legs/lv05-custody` 5 (40 s); `legs/lv05-evidence` 9 (185 s); `legs/lv05-host` 10 (5 s); `legs/lv05-pause` 8 (34 s); `legs/lv05-predicates` 15 (37 s); `legs/lv05-probes` 10 (19 s); `legs/lv05-rows` 2 and 1 skipped (1 s); `legs/lv05` 11 (26 s); `legs/lv10-bin` 32 (29 s); `legs/lv10-broker` 4 (17 s); `legs/lv10-c10b` 21 (12 s); `legs/lv10-cancel` 12 (32 s); `legs/lv10-guards` 9 (15 s); `legs/lv10-host` 30 (79 s); `legs/lv10-riders` 6 (26 s); `legs/lv10-spend` 6 (13 s); `legs/lv10` 9 (39 s); `legs/net-grant` 3 (3 s); `legs/preregister` 3 and 1 skipped (0 s); `legs/preregistration` 5 (1 s); `legs/public-import` 1 (2 s); `legs/regenerate-claims` 3 and 1 skipped (0 s); `legs/seam-check` 2 (1 s).
- **the rest of `reference-agent`'s `test/`, 39 files:** `byte-scan` 4 (0 s); `dry-run-scan` 1 (12 s); `entry` 21 (2 s); `headless-approvals` 12 (2 s); `headless-bin` 10 (6 s); `headless-child` 3 (3 s); `headless-dispatch` 7 (6 s); `headless-gate` 20 (3 s); `headless-output` 11 (1 s); `headless-scan` 5 (4 s); `headless-swept` 11 (4 s); `headless` 9 (12 s); `lv01-job` 11 and 18 skipped (7 s); `lv01-real` 1 skipped (0 s); `lv01-scan` 4 (39 s); `lv02-job` 10 and 38 skipped (7 s); `lv02-kill-real` 1 skipped (0 s); `lv02-kill` 7 (11 s); `lv02-prechecks` 7 (23 s); `lv02-real-path` 4 (0 s); `lv02-real` 1 skipped (1 s); `lv03-free-real` 1 skipped (1 s); `lv03-host-real` 1 skipped (1 s); `lv03-job` 10 and 13 skipped (4 s); `lv03-real` 1 skipped (1 s); `lv05-census` 7 (10 s); `lv05-host-real` 1 skipped (0 s); `lv05-job` 13 and 27 skipped (13 s); `lv05-prechecks` 8 (15 s); `lv05-preflight` 6 (59 s); `lv05-readings` 4 (9 s); `lv05-real` 1 skipped (1 s); `lv10-bin-real` 2 and 6 skipped (4 s); `lv10-prechecks` 14 (23 s); `packed` 3 (6 s); `preflight` 9 (1 s); `production-controls` 26 (13 s); `production` 64 (1 s); `scan` 10 (1 s).

### The final gate

On 43d66f33, the final tree, after the coordinator's GO (2026-12-31T14:33:12Z): 2026-12-31T14:33:39Z to **15:24:18Z, LV-11's end**. One command ran at a time under the 2x2 cap (`TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`), with `HOME` in scratch, each in its own process group. Load, disk, memory, swap, the power line and the last Sleep/Wake lines were read before and after each command, and the disk and memory every 15 s while it ran.

| command, in order | start | result | free before: disk, memory |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 14:33:39Z | exit 0; 50/50, 0 cached, 26.4 s | 26.6 GiB, 31% |
| `TURBO_FORCE=true pnpm lint` | 14:34:08Z | exit 0; 51/51, 0 cached, 45.0 s | 26.5 GiB, 28% |
| `pnpm format:check` | 14:34:56Z | exit 0 | 26.5 GiB, 26% |
| `pnpm lint:glossary` | 14:35:11Z | exit 0, clean | 26.5 GiB, 26% |
| `pnpm registry:check` | 14:35:14Z | exit 0, no drift | 26.5 GiB, 26% |
| `pnpm schemas:check` | 14:35:17Z | exit 0, no drift | 26.5 GiB, 27% |
| `pnpm semver` | 14:35:25Z | exit 0, 0 changes against HEAD | 26.5 GiB, 27% |
| `pnpm api` | 14:35:28Z | exit 0, 85 files, the tree clean after it: no drift | 26.5 GiB, 27% |
| `TURBO_FORCE=true pnpm test:matrix` | 14:35:45Z | exit 0; v24.22.2 51/51, 0 cached, 19m45.6s; v26.13.0 51/51, 0 cached, 18m58.3s | 26.5 GiB, 28% |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 15:14:41Z | exit 1, 59/66 pass, 6 not-run; red only on `scope-104.overlap-scan`, `corpus-not-supplied` (expected) | 26.0 GiB, 28% |

- **Against T105e's forced matrix:** 19m45.6s and 18m58.3s, where it read 18m55.5s and 18m27.4s.
- **LV-11,** in 9m37s: `scope-107.secret-scan`, `scope-103.confidentiality-sweep`, `plat-100.node-lines` and `plat-410.adoption-graph` passed. The six not run are the usual ones: `dx-150`, `plat-207`, `plat-211`, `plat-212`, `plat-220` and `krn-221`, whose kits the matrix runs. The root tooling ran afresh on each line, 756 passed each time, in 211.1 and 208.8 s.
- **The power** read `AC Power` at all 20 readings. The last wake (2026-12-29T22:32:46Z) came before the gate, so no window held a sleep.
- **Nothing was rerun, nothing waited** for disk or memory, and no command was stopped. No `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or in the 205 log copies (128 in the matrix, 77 in LV-11).

| run | readings | free disk at start, lowest | lowest memory | highest load | highest swap |
|---|---:|---|---|---|---|
| the matrix | 154 | 26.5, 25.9 GiB | 19% | 10.0 | 7,135 MB |
| LV-11 | 38 | 26.0, 25.9 GiB | 21% | 7.1 | 7,095 MB |

The matrix started above its 20% floor of memory. The 19% was read while it ran, for which no floor is set.

**The watched times** (v24 / v26):

- **This ticket's files:** `headless-swept` 11/11 in 3.3 / 3.4 s, its slowest case 1.3 / 1.4 s; `sdk`'s `engine-resume` 6/6 in 6.2 / 6.1 s, its two new cases 1.1 and 0.9 / 1.0 and 0.9 s; `lv10-bin` 32/32 in 28.2 / 27.6 s, its slowest case the five steps, 10.8 / 10.5 s; `lv10-host` 30/30 in 72.2 / 68.4 s, its slowest `cancel`'s collection, 10.3 / 10.7 s; `lv10-bin-real` 2 and 6 skipped, 3.2 / 3.1 s.
- **The headless client's other files:** `headless` 11.6 / 11.8 s; `headless-dispatch` 5.7 / 5.7 s; `headless-bin` 5.4 / 5.3 s; `headless-scan` 3.5 / 3.8 s; `headless-child` 2.5 / 2.6 s; `headless-gate` 2.4 / 2.4 s; `headless-approvals` 1.3 / 1.4 s; `headless-output` 0.4 / 0.3 s; `production-controls` 12.7 / 12.9 s; `packed` 4.9 / 4.9 s; `legs/driver` 11.6 / 11.4 s; `dry-run-scan` 10.8 / 11.1 s; `case-set` 1.3 / 1.4 s.
- **LV-10's other files:** `lv10` 31.1 / 27.4 s; `lv10-cancel` 26.5 / 25.3 s; `lv10-guards` 10.9 / 9.7 s; `lv10-spend` 11.1 / 9.9 s; `lv10-broker` 13.0 / 10.9 s; `lv10-riders` 24.4 / 23.9 s; `lv10-c10b` 11.0 / 10.3 s; `lv10-prechecks` 19.3 / 17.4 s.
- **LV-02:** `lv02` 17/17 in 93.8 / 91.0 s; `lv02-predicates` 141.8 / 137.8 s; `lv02-matrix` 111.4 / 110.3 s; `lv02-evidence` 158.9 / 157.8 s; `lv02-processes` 73.2 / 73.1 s; `lv02-cells` 27.2 / 26.5 s; `lv02-conditions` 24.6 / 23.0 s; `lv02-kill` 10.9 / 10.6 s; `lv02-prechecks` 21.2 / 21.1 s; `lv02-job` 5.5 / 5.4 s. **No `appr` case stopped:** all passed, at most 13.1 / 14.1 s against the 60 s bound.
- **LV-05:** `lv05-evidence` 9/9 in 212.0 / 204.6 s; `lv05-custody` 41.3 / 39.5 s; `lv05` 21.2 / 17.3 s; `lv05-pause` 31.0 / 30.5 s; `lv05-predicates` 34.2 / 32.1 s; `lv05-probes` 17.4 / 17.6 s; `lv05-conditions` 12.3 / 12.5 s; `lv05-host` 3.6 / 3.6 s; `lv05-preflight` 61.6 / 58.4 s; `lv05-prechecks` 15.4 / 16.2 s; `lv05-job` 11.0 / 10.8 s; `lv05-census` 8.8 / 8.7 s.
- **LV-01 and LV-03:** `lv01-fixture` 18.3 / 17.0 s; `lv01-conditions` 28.9 / 25.9 s; `lv01-checks` 7.1 / 6.0 s; `lv01-host-gate` 9.0 / 8.7 s; `lv01-host-job` 2.9 / 2.9 s; `lv01-predicates` 8.0 / 7.3 s; `lv01-scan` 36.6 / 34.9 s; `lv01-job` 5.2 / 5.1 s; `lv03` 8.4 / 7.7 s; `lv03-evidence` 61.0 / 60.6 s; `lv03-free` 27.9 / 27.3 s; `lv03-conditions` 22.8 / 19.7 s; `lv03-predicates` 16.0 / 15.7 s; `lv03-probes` 17.5 / 19.0 s; `lv03-host` 5.1 / 4.9 s.
- **`tooling/test/sdk-composed-containment.test.mjs`** 27/27 in 36.4 / 36.0 s: the fence across two takeovers 2,250 / 2,414 ms; T97b's death case 966 / 786 ms; T94n.8's oracle case outside the workspace 812 / 902 ms.
- **krn-221's conformance case** 60.3 / 58.3 s, against ADR-267's 600 s. No revisit trigger of ADR-267 or ADR-271 fired.
- **The censuses:** `census` 19.4 / 20.8 s; `composition-census` 23.8 / 25.2 s; `standalone` 71.4 / 68.9 s; `secret-census-run` 5.6 / 3.9 s; `secret-census` 0.7 / 0.7 s; `kit-shards` 4.0 / 3.8 s.
- **Tooling checks that read packages:** `adoption-graph` 21.4 / 21.7 s; `api-report` 23.4 / 24.5 s; `licence` 6.0 / 5.3 s; `package-rules` 2.7 / 3.0 s; `reference-agent-graph` 2.3 / 2.1 s; `glossary` 0.6 / 0.6 s; `engine-surfaces` 0.2 / 0.1 s; `front-door` 0.1 / 0.1 s; `contracts-peers` under 0.1 s.
- **Kits and `sdk`'s watched files:** the context shards 5.1, 3.2, 2.8 / 4.3, 3.0, 2.5 s; `effects`' kit 8.8 / 7.5 s; `egress`' 1.6 / 1.6 s; `ledger`'s kit 8.7 / 10.4 s and `append` 4.3 / 4.3 s; `composed-closing` 7.0 / 7.1 s; `composed-tools` 22.4 / 22.0 s; `composed-ceiling` 8.5 / 6.3 s; `composed-lease` 12.3 / 11.5 s; `composed-interrupt` 2.0 / 2.0 s; `composed-secret-use` 6.4 / 6.0 s; `composed-skills-direct` 1.9 / 1.7 s.
- **Suites:** `reference-agent` 967 passed and 118 skipped (1,085: the base's 1,069 and this ticket's 16) in 937.0 / 907.7 s; `sdk` 652 and 1 skipped (the base's 650 and this ticket's 2) in 327.0 / 314.0 s; `kernel` 420 in 25.0 / 24.6 s; `sandbox` 201 in 9.2 / 9.0 s; `effects` 183 in 13.1 / 11.7 s; `budget` 135 in 2.6 / 2.6 s; `evals` 51 in 1.8 / 1.7 s; the root tooling 756 in 230.1 / 225.3 s.

## Evidence report

- **Verdict:** AC1 to AC5 met at fixture-verified; AC6, AC7 and the universal AC met, engineered. AC6 is two gated cases on the packed `bin`, on a model call answered on the host.
- **Not verified here:** anything live; a `/bin/ps` read by a real resume's fence, since neither gated run had recorded a placement (the coordinator's GO, point 1, accepts it as ADR-464's revisit trigger); a resume recorded before the wait's first read that then exits recording nothing (ADR-464's consequences).
- **Host safety: no incident.** No paid, provider or non-loopback call; no signal sent; real `sandbox-exec` in the two gated cases and the landed real cases alone; `STOP-PAID` untouched.
- **Records:** ADR-464; notes on D-T96b-1 and D-T105-1, no flip; T105e's OPEN FINDINGS line on `run wait` closed by a line of its own. No finding opened.
- **Changed:** 669 lines added and 65 removed, 734 in all, against about 1,750. The checkpoint measured 401.
- **Host-path grep** before each commit: none in a line this ticket adds. Landed lines of the LEDGER and DEFERRALS hold some from before.
- **The trace line:** `runs/FIX.25.trace.jsonl`. Its usage reads `not-measured`: the tool measures it from the harness's transcripts, which the START forbids.
- **ci:** none-declared (locally-green).
