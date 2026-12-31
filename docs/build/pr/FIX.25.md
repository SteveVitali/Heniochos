# FIX.25 — `run wait` reads past a driver stop until the start-up sweep has ended

- **Contract:** `docs/tickets/109g_FIX.25__run-wait-reads-past-a-driver-stop.md` (chain row 109g). Ruling 1 for FIX.25 binds beside it.
- **Base:** `stevenvitali/heniochos-spec1-t105f` at `9e695f40`.
- **Branch:** `stevenvitali/heniochos-spec1-fix-25`. PR stacked (opened by the coordinator at landing).
- **ADR:** ADR-464.
- **Requirement ids stamped:** none.
- **Layer:** fixture-verified. AC6 is engineered: two gated cases on the packed `bin`, on a model call answered on the host. No paid, provider or non-loopback call was made.
- harness: claude-code/claude-opus-5-6/xhigh

## Summary

When a headless run is stopped by its host, the next `run wait <run>` is meant to resume it and follow it to its end. It did not. The new engine resumes such runs in a start-up sweep, but the client stopped at the old suspension first, exited 7 and closed the engine, which ended the sweep.

`run wait` now waits at that suspension until the sweep has ended, then reads the run once more and exits by what the records say. A `run` sent again with its operation id does the same. Neither sends a mutation: the sweep is still the only thing that resumes a run.

**What the reviewer should know:**

1. **Only `--wait-ms` or a signal bounds the wait in time.** The sweep's end is not a time bound, because the sweep may first drive other runs to their exits.
2. **A run the sweep does not resume still exits 7,** now only once the sweep has ended. The client cannot say why, since the sweep reports its refusals to nobody (an OPEN FINDINGS line, REC.2's).
3. **One gap stays.** If the first page already holds both the suspension and the resume, the client treats the run as live. Were that resume then to exit recording nothing, only `--wait-ms` or a signal would end the wait. Any run whose driver died without a recorded stop behaves this way today.
4. **`/bin/ps` was never asked for on the packed `bin`.** The contract expected each resume's fence to read the process table. Neither run had recorded a placement, so there was nothing to fence. The denial's new member is held only by a case over a plain Node child.

## What changed

- **`sdk` 0.22.0:** `LiveEngine.swept` (`src/defaults/roles.ts:99`, built at `:458`), a promise that settles once the engine's start-up sweep has ended. It never rejects.
- **`reference-agent` 0.14.0:** `ReferenceEngine.swept` (`src/engine.ts:162`, `:622`). In `src/headless.ts`, `observe` reads on by it. The sweep's end is sampled at `:336`, before the read at `:338`, and the stop test is at `:346` to `:350`.
- **Landed test files, each named:**

  | file | change |
  |---|---|
  | `test/headless-support.ts:179`, `:185`, `:217`, `:234` | the fixture engine gains `swept`, settled by default, with frames that can stay open and records a case can reveal |
  | `test/legs/seams.ts:138`, `:163` | the A5 seam gains the `run wait` command line |
  | `test/legs/driver.ts:82`, `:230` | `Injection.prices`, optional: without it the resumed call has no price |
  | `test/legs/lv10-bin.ts` | steps 2 and 3 of the `cancel` job gain their resume (`waited` `:309`, `stepOf` `:400`, `seamStep` `:446`, `binStep` `:459`); the held client holds its first call only |
  | `test/legs/lv10-bin.test.ts:53`, `:364` | two calls name `seamControl`, a step with no resume. **Their assertions are unchanged** |
  | `test/legs/lv10-host.test.ts:473` | **T105f's collector case changes:** steps 2 and 3 end `completed`, not `suspended` |
  | `test/fixtures/lv10-bin-denial.mjs:6`, `:10`, `:34` | `/bin/ps` passes under `fence=ps` alone; the header no longer names a `form` query the code never reads |
  | `test/lv10-bin-real.test.ts` | the two gated cases and `WAIT_COMMAND`; T105e's four run only without the new flag |

- **Records:** ADR-464, two deferral notes, the LEDGER, the run ledger, BUILD_INDEX `109g` and this body.
- **Versions:** `pnpm semver` sized both moves (required major in 0.x, recorded major). `reference-agent`'s peer range on `sdk` is `^0.22.0`. The target digest is `sha256:3e09f34e…`, after the method reproduced the landed `sha256:832c1fa0…`.

## The readings

- **T105e's own case, at fixture:** a drained `conversation` run over the production run's inputs, a wait sent at once. Before the fix it exited 7, `suspended`, its store ending at record 33. After it, six times in six, it exited 0, `completed`: `ledger.run.resumed` at 34, `ledger.run.completed` at 70.
- **The packed `bin`,** each case run once, 2026-12-31T13:52:08Z to 13:52:22Z:

  | first process | exits, first and `run wait` | records | model calls | spend, cut and priced |
  |---|---|---|---|---|
  | `--wait-ms` expired | 7, 0 | 33, then 70 | one held, one answered | USD 0.000623375, USD 0.0000013 |
  | reader closed | 141, 0 | 12, then 39 | none, then one answered | zero, USD 0.0000013 |

  Both runs ended `completed`, `answered`. No network attempt, no refused child, no signal sent, no process group left. After those runs I changed only comments in two of the harness's files.

## Acceptance criteria

| AC | layer | cases |
|---|---|---|
| AC1 a wait started at once reads the resumed run to its end | fixture-verified | `headless-swept.test.ts:73`, two forms |
| AC2 a run not resumed, and a `running` head nobody drives, exit 7 at the sweep's end | fixture-verified | `:100`, `:153` |
| AC3 a parked head, another suspension, `--wait-ms` and SIGINT, while the sweep is held | fixture-verified | `:169`, `:185`, `:195` |
| AC4 records written at the sweep's end are read | fixture-verified | `:207`, `:217` |
| AC5 the `cancel` job's steps 2 and 3 | fixture-verified | `legs/lv10-bin.test.ts:119`, `:327`; `legs/lv10-host.test.ts:462` |
| AC6 the packed `bin` | engineered | `lv10-bin-real.test.ts:167`, gated |
| AC7 the records | engineered | ADR-464, the versions, the two notes, T105e's OPEN FINDINGS line |
| the universal AC | engineered | the run ledger's gap table |

## Mutants

22, with the source restored by SHA256 and none committed. Each is killed on an assertion of its case. 21 ran against their named case only, and one over its whole file.

| for | mutants |
|---|---|
| AC1 | the read past dropped, in both forms; `runs/resume` sent; the engine's read settled at once |
| AC2 | the sweep's end not awaited; the end read only at a suspended head |
| AC3 | the rule widened to every suspension; and to every stop |
| AC4 | the last read dropped; the end sampled after the read |
| the rest of the rule | the client's accepted denial ignored; the awaited frame asked for again; a settled sweep ending an observation that met no driver stop (five landed cases of `headless.test.ts` fail) |
| `sdk`'s read | settled at once |
| AC5 | the resume skipped (three cases); the resumed call left out of the spend; a zero first part read as unknown |
| the denial | `/bin/ps` passed by the answering form; refused under its own member; any program passed under it |

`sdk`'s mutant survived its first run, because `sdk`'s cases read the built `dist` and I had not rebuilt it. Built first, it is killed.

## Verification

- **Before the gate:** the 124 test files that read a changed file, found by import and by name, each run alone: all green, 1,175 cases passed and 116 gated ones skipped.
- **The final gate** ran on `43d66f33`, the final tree, from 2026-12-31T14:33:39Z to 15:24:18Z. One command ran at a time with `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with no host sleep. Nothing was rerun, and nothing waited for disk or memory.

| command, in order | result | free before: disk, memory |
|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 50/50, 0 cached, 26.4 s | 26.6 GiB, 31% |
| `TURBO_FORCE=true pnpm lint` | 51/51, 0 cached, 45.0 s | 26.5 GiB, 28% |
| `pnpm format:check`, `pnpm lint:glossary` | clean | 26.5 GiB, 26% |
| `pnpm registry:check`, `pnpm schemas:check` | no drift | 26.5 GiB, 26% |
| `pnpm semver` | pass, 0 changes against HEAD | 26.5 GiB, 27% |
| `pnpm api` | no drift | 26.5 GiB, 27% |
| `TURBO_FORCE=true pnpm test:matrix` | v24.22.2 pass, 51/51, 0 cached, 19m45.6s; v26.13.0 pass, 51/51, 0 cached, 18m58.3s | 26.5 GiB, 28% |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 59/66, 6 not-run; red only on `scope-104.overlap-scan` (expected); `scope-107.secret-scan`, `plat-100.node-lines` and `plat-410.adoption-graph` passed | 26.0 GiB, 28% |

- **No** `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line in any output or in the 205 log copies.
- **The lowest readings** while a command ran: 25.9 GiB of disk, and 19% of memory in the matrix.

**The watched times** (v24 / v26; the full list is in the run ledger):

| file or case | v24 | v26 |
|---|---|---|
| `headless-swept.test.ts` (new) 11/11; its slowest case | 3.3; 1.3 s | 3.4; 1.4 s |
| `sdk`'s `engine-resume.test.ts` 6/6 | 6.2 s | 6.1 s |
| `lv10-bin` 32/32; `lv10-host` 30/30; `lv10`; `lv10-cancel` | 28.2; 72.2; 31.1; 26.5 s | 27.6; 68.4; 27.4; 25.3 s |
| `headless`; `headless-dispatch`; `headless-bin`; `packed` | 11.6; 5.7; 5.4; 4.9 s | 11.8; 5.7; 5.3; 4.9 s |
| `legs/lv02` 17/17; its slowest `appr` case | 93.8; 13.1 s | 91.0; 14.1 s |
| `lv05-evidence` 9/9; `lv05-custody` 5/5 | 212.0; 41.3 s | 204.6; 39.5 s |
| `sdk-composed-containment.test.mjs` 27/27 | 36.4 s | 36.0 s |
| the fence across two takeovers; T97b's death case; T94n.8's oracle case | 2,250; 966; 812 ms | 2,414; 786; 902 ms |
| krn-221; the census | 60.3; 19.4 s | 58.3; 20.8 s |
| suites: `reference-agent` (967 passed, 118 skipped); `sdk` (652, 1 skipped); the root tooling (756) | 937.0; 327.0; 230.1 s | 907.7; 314.0; 225.3 s |

- **ci:** none-declared (locally-green).
- **Host-path grep** before each commit: none in a line this ticket adds.

## Lint and format exceptions

None.

## Measured size

| file | added | removed |
|---|---:|---:|
| `reference-agent/package.json` | 2 | 2 |
| `reference-agent/src/engine.ts` | 3 | 0 |
| `reference-agent/src/headless.ts` | 37 | 12 |
| `reference-agent/src/target-manifest.ts` | 2 | 2 |
| `reference-agent/test/headless-support.ts` | 23 | 2 |
| `reference-agent/test/headless-swept.test.ts` | 267 | 0 |
| `reference-agent/test/legs/driver.ts` | 3 | 0 |
| `reference-agent/test/legs/lv10-bin.test.ts` | 60 | 2 |
| `reference-agent/test/legs/lv10-bin.ts` | 113 | 27 |
| `reference-agent/test/legs/lv10-host.test.ts` | 2 | 2 |
| `reference-agent/test/legs/seams.ts` | 10 | 3 |
| `reference-agent/test/lv10-bin-real.test.ts` | 99 | 12 |
| `sdk/package.json` | 1 | 1 |
| `sdk/src/defaults/roles.ts` | 6 | 0 |
| `sdk/test/engine-resume.test.ts` | 41 | 0 |

The total is 669 added and 65 removed, 734 in all, against about 1,750. It leaves out the API reports (generated) and the denial fixture (9 added, 4 removed). The checkpoint measured 401, under its stop at 700.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
