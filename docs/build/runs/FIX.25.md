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
- 2026-12-31T14:30:54Z: parts 2 and 3, ADR-464, the notes and the PR body are done; every listed file is green on its own. 734 lines measured (669 added, 65 removed; the API reports and the fixture excluded), against about 1,750. No stop was met. The final gate waits for the coordinator's GO.
- 2026-12-31T14:31:10Z: **a correction to the checkpoint's figure.** Its 409 lines counted 8 lines of the API reports by mistake. Without them it is 401 (382 added, 19 removed), still under the stop at 700.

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
| the final gate | locally-green | not run yet | waits for the coordinator's GO | § Evidence log |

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
