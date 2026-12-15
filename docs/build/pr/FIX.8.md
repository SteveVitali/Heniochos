# FIX.8 — The eval path's in-loop test environment

- **Spec:** `docs/tickets/101f_FIX.8__eval-test-environment.md` (SHA256 `15b377bb…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-8`, base `stevenvitali/heniochos-spec1-t100e` at `837a7dd8` (FIX.8's insert, on T100e's close `253a00e6`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-15-FIX.8-worker-start.txt`, SHA256 45af41bc…) and the worker prompt (a65c9a4f…). No ruling was asked for and no stop clause fired.
- **Commits:**
  - the change (`fix(sdk): FIX.8 the in-loop test environment of the eval path`): the slot and its check in `eval-path.ts`, the versions and the peer range, the API reports, the README, `eval-support.ts`' four options, the new `eval-environment.test.ts` and its `TESTS` entry, AC4's describe, ADR-400 and its index row, the run ledger and this body;
  - then the close (`docs(build): close FIX.8`): the run ledger, DEFERRALS, BUILD_INDEX and the LEDGER. The CI record (`docs/build/logs/ci-FIX.8.json`) is gitignored; the trace is not recorded (§ Verification).
- **ADR:** ADR-400 records the slot and why it is the eval request's, the closed key list and the refusals, the carriage, the record, the read root, the verifier, the real case's evidence (what Node needed and its times), the versions, and what it leaves as D-FIX.8-1's readings. It cites, never amends, ADR-313, ADR-365, ADR-282, ADR-286, ADR-359, ADR-215, ADR-216, ADR-290, ADR-345, ADR-388, ADR-394, ADR-323 and ADR-340.
- **Requirement ids:**
  - **REQ-EVAL-527** (spec :3711), stamped as a part, fixture-verified (AC1 to AC5) and engineered (ADR-400): the clean environment of the eval's in-loop protected test is given by the evaluation's request, independently of the subject. It holds `PATH` alone, no directory a subject can write (by path, under the case fold) and no credential, and it is checked before any subject starts. It stays indexed at T91 (one reqindex warning, accepted at the insert); its legs stay T101's and T121's.
  - **Bound, not stamped:** REQ-SEC-108 and REQ-SEC-408 (T61's: an explicit allowlist, never the parent's environment, which the slot keeps); REQ-SEC-409 (T61's spawner value refusals, which still run); REQ-ARCH-820 and REQ-KRN-610 (T91's and T87's: the slot removes one cause of an instrument failure scored as a task failure; the receipt rule's reading is D-FIX.8-1's); REQ-KRN-618 (T87's: the validation effect's own authority, unchanged); REQ-DX-110 (T94's: `sdk` assembly code, no mechanism).

## Summary

T100a's worker found that no case's protected test can start in an eval subject's verify loop on real sandbox-exec. The eval path built the in-loop `TestCommandConfig` with no `environment`, so the command started with an empty environment and `/usr/bin/env node` exited 127, scored as a failure. FIX.8 gives the eval request a test environment.

- **The slot** (`packages/sdk/src/defaults/eval-path.ts`): `EvalRequest.testEnvironment?: { readonly PATH: string }`.
- **The check** (`environmentOf`, at the top of `walk`, after the layout is read and before the runner is built). It refuses `test_environment_invalid`:
  - at `["testEnvironment"]`: not a plain object, or any key but `PATH`;
  - at `["testEnvironment", "PATH"]`: not a string of 1 to 4,096 characters, a control character, or a span `findCredentials` finds;
  - at `["testEnvironment", "PATH", <index>]`: a segment that is not absolute and normal, or one inside the layout root, or one that holds or lies in an `fs.write` include of the host's own layers (read as a directory, `dir/*` and `dir/**` alike), each compared under `sandbox`'s case fold.

  A refusal names `PATH` and an index only, never a value or a caller's key.
- **The carriage.** The frozen copy rides the eval's `Running` state to `ask` → `subjectInputs` → `configOf`, which spreads it as `environment` right after `cwd`. Unset, nothing is spread, so the config and its `configDigest` are the landed ones, the allowlist stays empty, and the host's environment reader is never read.
- **The read root:** no source change. A host grants `fs.read` over `<node bin>/**` through its own policy layer.
- **Unchanged:** the verifier, `verify`, `sandbox`, `authority`, `evals`, `contracts`, every record kind and schema, every landed code, the census and every landed assertion.

## Deviations

None. Every deliverable is built as the contract gives it, and the named cut (AC2's config leg with the `createTestCommand` capture) was not taken.

**One finding for the coordinator (M8).** M8 is killed by AC4's pass case, on its own assertion, but only by its grant-record leg. With the `fs.read` grant over `<node bin>/**` dropped, on both Node lines, the case's first three legs held: verification passed, the verdict was `demonstrated`, and the command exited 0. No other grant of the world covers `<node bin>`. So on this host (macOS, Darwin 23.4) real sandbox-exec starts `node` and runs the ruled form without a read allow over its directory: `process-exec` is allowed whole, and the binary read nothing beside itself. The contract's premise ("the run's policy must also grant Node's own directory as a read root") and its invariant line "the read root needed: AC4, with M8" are therefore not shown by this box: the grant is recorded and honoured, but not needed here. No stop clause covers needing less. The case keeps the grant the contract's host form names, and ADR-400 decision 7 records the reading.

## The landed assertions this change touches

Each file that reads the changed paths passed unchanged in the gate:
- **in `sdk`:** `eval-path.test.ts`, `eval-oracle.test.ts`, `eval-oracle-mutant.test.ts`, `composed-wrapper.test.ts`, `composed-placements.test.ts`, `composed-mount.test.ts`, `reexports.test.ts`, `live-fields.test.ts` (the import scan), `live-safety.test.ts` (one `TESTS` entry added), `docs.test.ts`, and every other `sdk` case;
- **in `verify`, `sandbox` and `evals`:** every case, their sources unchanged;
- **in `tooling/test/`:** `sdk-composed-containment.test.mjs` (its landed 25 cases; the new describe adds two), `sdk-composed-macos.test.mjs`, `verify-protected.test.mjs`, `verifier-sandbox.test.mjs`, `mcp-sandbox.test.mjs`, and every other case;
- **in `reference-agent`:** every case, `test/legs/` among them; only its peer range moves;
- **the kits:** the composition census (no entry added) and `tooling/test/composition-census.test.mjs` (krn-224); krn-221's member kits.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | `packages/sdk/test/eval-environment.test.ts`, "refuses each malformed slot before any subject starts, echoing nothing, then gives a good slot to every in-loop test command alone", after the refusals: every `EVAL_CHECK` command's allowlist `{PATH: "/opt/fixture-toolchain/bin"}` and exposures `[]` (:147); every captured `TestCommandConfig`'s `environment`, `oracleFiles` and placement (:155); every `VERIFY` allowlist the spec's `{PATH: "/usr/bin:/bin"}` (:164); the subject's terminal `verification {required: true, status: "passed"}` (:166); the sentinel in no record of the subject or the scoring run (:169) and in none of the content they reference (:170; the subject's records reference 54 items) |
| AC2 | fixture-verified | the same file, "leaves an unset slot's command environment empty and its config without one, never reading the host's": the world's reader holds `PATH` `/usr/bin:/bin`; every `EVAL_CHECK` allowlist `{}` (:182); no captured config has an `environment` key (:186); the subject passes (:188); the landed eval and composed files pass unchanged in the gate |
| AC3 | fixture-verified | the first case's twelve labelled refusals (3.1 three, 3.2 two, 3.3 one, 3.4 three, 3.5 three) at their paths (:128), each with the run count unchanged, `datasets.get` uncalled and no backend command (:136), and no value or caller key in the refusal's JSON; `findCredentials` finds the 3.3 span; then the good slot runs (AC1) |
| AC4 | fixture-verified | `tooling/test/sdk-composed-containment.test.mjs`, "the eval path's in-loop test environment on real sandbox-exec (FIX.8 AC4)", on real `/usr/bin/sandbox-exec`: the pass case (verification passed, verdict `demonstrated`, one command exit 0, one oracle fence row, `<node bin>` only as `<node bin>/**` in `authority.grants.bound` and nowhere else in the records, content or bodies) and the control (verification not passed; three commands, each exit 127) |
| AC5 | fixture-verified | M1 to M8 below, each building, each failing its named cases on its own assertion, restored byte-exact, none committed |
| AC6 | fixture-verified | the landed files above unchanged; the gate (§ Verification); § Host safety; § Size |
| AC7 | engineered | ADR-400 |
| AC8 | engineered | the LEDGER's CLOSED line for the in-loop test environment finding; D-FIX.8-1 opened; D-T94i-1 noted; no other row takes a note or a flip; all in the close commit |
| universal | engineered | the gate green; each new behaviour with a test that fails without it (M1 to M8); REQ-EVAL-527 stamped; ADR-400; BUILD_INDEX row `101f`; LEDGER advanced; dates from the clock; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only |

## Mutants

Each was applied by a scratch script asserting each replacement's one match. Its package was built (`tsc -p tsconfig.build.json`, exit 0) before its run, which was filtered by `-t` to its named case. It was then restored byte-exact (`eval-path.ts` SHA256 b52e324a…, the containment file 8d3fef06…) and rebuilt. None is committed. The source mutants were re-run on the final tree, and the lines are that run's.

| mutant | diff | failing case (its own assertion) |
|---|---|---|
| M1, the slot ignored | `configOf`'s `...(environment ? { environment } : {}),` removed | AC1 `eval-environment.test.ts:147` (allowlist `{}`); AC4's pass case `sdk-composed-containment.test.mjs:2153` (verification `undefined`) |
| M2, a hidden default | the spread replaced by `environment: environment ?? { PATH: String(inputs.host.environment().PATH) },` | AC2 `:182` (allowlist `{PATH: "/usr/bin:/bin"}` against `{}`) |
| M3, the key check dropped | the plain-object condition keeps the prototype test only | AC3 `:128`, case `3.1 key` answered `ok` |
| M4, the segment form check dropped | the `NORMAL` test removed | AC3 `:128`, case `3.4 relative` answered `ok` |
| M5a, the layout root | the layout-root test removed | AC3 `:128`, case `3.5 layout root` answered `ok` |
| M5b, the fold | `fold` removed from the layout root, the write paths and the segment | AC3 `:128`, case `3.5 fold` answered `ok` |
| M5c, the host's write grants | the write-grant test removed | AC3 `:128`, case `3.5 write grant` answered `ok` |
| M6, the credential check dropped | `findCredentials` removed from the second check | AC3 `:128`, case `3.3 credential` answered `ok` |
| M7, the check moved into `ask` | `walk` keeps the raw slot; `ask` checks it before `subjectInputs` and answers its refusal | AC3 `:128`, case `3.1 key` answered `subject_not_started` at `["engine"]` (the runner's), not `test_environment_invalid` at `["testEnvironment"]` |
| M8, AC4's read grant dropped | the `fs.read` grant over `<node bin>/**` removed from the case's host | AC4's pass case, v24 and v26, `:2155` (moved by the five removed lines): `authority.grants.bound` lacks `<node bin>/**`; § Deviations' finding |

## Host safety

The `sdk` file runs the fixture backend with `no-network.js` first, per-test temporary roots, no real home and a fake credential. AC4 is the only new case on real `/usr/bin/sandbox-exec`. It runs only through the tooling vitest config, with a test-name filter in development, in the file's own form: `no-network` first; each subject's run pushed to `cases` for the teardown's group kill and stray check; a signal death fails the case with its facts. Its PATH and read root are computed at run time and written nowhere. Every HOME for tests and mutants was a scratch root outside the worktree. No paid or network call was made.

## Deferrals

- **Opened (kind D, REC.2):** D-FIX.8-1, ADR-400's readings (1) to (5): a command that never starts still reads `assertion false`; with a `PATH` given, the test command's and the verifier's digests are host-specific; the read grant reaches every placement; the slot holds `PATH` alone; the subject-writable check is lexical.
- **Noted:** D-T94i-1 (reading (5)'s in-loop test command now takes the request's `testEnvironment`). It stays OPEN.
- **Closed by a CLOSED line:** the LEDGER's OPEN FINDINGS line on the in-loop test environment, added at T100a's close.

## Versions

`sdk` 0.18.0 → 0.19.0: its `api/index.api.json` moves `EvalRequest`'s new member only (its doc digest unchanged), and `api/package.api.json` the version only. `reference-agent`'s `@heniochos/sdk` peer moves to `^0.19.0` with no bump of its own (ADR-340 decision 11). Every other package is unmoved. No `@heniochos` package has been published, so the fix lands at these pre-release versions.

## Verification

Each command went through one scratch helper. It recorded the time, `uptime`, the free disk, the swap, `pmset -g batt`'s first line and pmset's last three Sleep, Wake and DarkWake lines before and after the command, and saved its full output. Each ran under the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power. The last power event before every window is 2026-12-14 17:50:19 -0500 (22:50:19Z), so no window held a sleep. Gate 1's own helper first matched pmset's assertion lines ("Video Wake Lock"); the event lines were read directly for its window, and the helper was fixed before gate 2.

**Gate run 1** (the tree as the change commit holds it):

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 17:18:33Z to 17:22:28Z | 50/50, 0 cached, 3 m 44.9 s | 42.89 to 36.41; 9,681 of 11,264 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 17:22:50Z to 17:59:21Z | exit 1: v24.22.2 fail (`//#test:tooling` 746 of 747, 24 m 47.3 s; `sdk`'s task cut by turbo); v26.13.0 pass (51/51, 11 m 41.3 s) | 31.52 at the start, 7.40 at the end; 9,673 of 11,264 MB to 10,759 of 12,288 MB |

The v24 failure is T97b's death case (`tooling/test/sdk-composed-containment.test.mjs:1618`, "kills the case's sidecar inside its last dispatch: through the broker curl is refused, and sent direct it is denied", 7,378 ms). Through the dead broker's port, curl met the host's denial, where the case expects `Connection refused`:

```
*   Trying 127.0.0.1:<port>...
* Immediate connect fail for 127.0.0.1: Operation not permitted
* Failed to connect to 127.0.0.1 port <port> after 1 ms: Couldn't connect to server
* Closing connection
curl: (7) Failed to connect to 127.0.0.1 port <port> after 1 ms: Couldn't connect to server
```

Its printed lines: `t97b-death: broker connect attempt 1 of 3: exit 0`; `t97b-death: {"end":{"kind":"ended","outcome":{"kind":"failed","reason":"internal","cause":"unknown","errorClass":"tools.dispatch_threw"}},"afterKillMs":194}`; `t97b-death: * connect to 127.0.0.1 port <port> failed: Connection refused`.

This is the form the LEDGER's 2026-12-14 OPEN FINDINGS line records. START's rule treats it as a signal death: one whole-gate rerun from its start under the operator's addendum 9, as evidence only, with a second failure of any real-backend case a stop. FIX.8 changes no landed real case. Its own two AC4 cases passed in the same v24 run, at 15,850 and 14,133 ms. The v24 tooling suite took 1,464.6 s under that load, against 238.8 s at FIX.7's gate, and the containment file 210.8 s (27 cases).

**Gate run 2** (the whole-gate rerun from its start, under the operator's addendum 9, as START's rule for T97b's death case gives it; the same tree):

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 18:00:34Z to 18:01:01Z | 50/50, 0 cached, 25.0 s | 4.63 to 6.15; 10,759 of 12,288 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 18:01:03Z to 18:16:10Z | 51/51 on v24.22.2 (7 m 10.1 s) and v26.13.0 (7 m 54.9 s); no signal death, no failure | 5.90 to 12.97; 10,759 to 10,828 of 12,288 MB |
| `pnpm lv11` (`CONF_TERMS` by path, floor 50) | 18:17:21Z to 18:29:23Z | exit 1: 59/66, 6 not run, red only on scope-104 `corpus-not-supplied` (expected: a build context never has the corpus); plat-100 pass on both lines; krn-221 not run (`kit-not-run`): every part's run stages passed, and six parts (egress, evals, keystore, ledger, model, sandbox) read `blocked` only on their required S6, not run. The `effects` S3 known failure did not occur. The other five not run: dx-150 (`example-not-run`, four examples not landed), plat-207, plat-211, plat-212 and plat-220 (`evidence-not-collected`) | 10.13 to 24.76; 10,796 to 11,333 of 12,288 MB |
| `pnpm format:check` | 18:30:30Z to 18:30:44Z | clean | 17.44 to 14.54; 11,277 of 12,288 MB |
| `TURBO_FORCE=true pnpm lint` | 18:30:46Z to 18:31:48Z | 51/51, 0 cached, 1 m 0.1 s | 14.54 to 17.82; 11,253 of 12,288 MB |
| `pnpm api` | 18:31:50Z to 18:32:02Z | 85 reports written, the tree's status unchanged after (no drift) | 17.82 to 16.09 |
| `pnpm semver` | 18:32:04Z to 18:32:07Z | `pass (1 change(s) against HEAD)`: `@heniochos/sdk: required major, recorded major` (the 0.x minor) | 15.52 |
| `pnpm registry:check`, `pnpm schemas:check` | 18:32:08Z to 18:32:20Z | no drift, no drift | 14.60 to 13.36 |

LV-11's evidence: a 1 s copier kept every changed turbo log under the worktree's `.turbo/` directories in scratch for LV-11's run, and was stopped by its own stop file when LV-11 ended. No failure needed it.

The watched times in gate run 2's matrix (v24.22.2, then v26.13.0):
- **`sdk`'s suite:** 567 passed and 1 skipped (149 files), 279.18 and 314.19 s (T100d's 281.46 and 266.98 s).
- **`reference-agent`'s suite:** 319 passed and 4 skipped (45 files), 87.58 and 119.21 s (T100d's 74.54 and 69.77 s). No bound applies; the v26 time came under outside load.
- **The files FIX.8 adds or changes, and the eval and composed files that read the changed paths** (file time; its slowest case where printed):
  - `eval-environment.test.ts` 2/2: 3,542 and 2,127 ms; the refusal-and-set case 1,937 and 1,141 ms, the unset case 1,604 and 985 ms;
  - `eval-path.test.ts` 9,807 and 7,603 ms; `eval-oracle.test.ts` 1,329 and 1,152 ms; `eval-oracle-mutant.test.ts` 1,350 and 1,092 ms;
  - `composed-wrapper.test.ts` 12,407 and 12,250 ms; `composed-placements.test.ts` 5,999 and 7,660 ms; `composed-mount.test.ts` 7,520 and 8,116 ms;
  - `live-safety.test.ts` 346 and 446 ms.
- **`sdk-composed-containment.test.mjs`:** 27/27 (25 landed and AC4's two), 36.6 and 37.5 s.
  - AC4: the pass case 1,363 and 1,424 ms, the control 1,481 and 1,603 ms, against the 120 s bound;
  - T97b's death case 940 and 1,364 ms, passed on both lines (its printed lines read `Connection refused` through the dead broker's port);
  - the intermittent case (:932's, "starts nothing for an oracle whose root lies outside the subject's workspace") 752 and 764 ms;
  - the fence across two takeovers 2,205 and 2,305 ms.
- **T97c.1's census** (`secret-census-run.test.mjs`): 2/2, 4,877 and 4,826 ms.
- **The composition census:** 10/10, 24.4 and 26.2 s, against ADR-327's 180 s child bound. Its real-tree cases: 5,811, 5,739 and 5,612 ms on v24; 5,979, 6,152 and 5,765 ms on v26 (the fourth under the reporter's slow threshold). No entry added.
- **`composed-secret-use.test.ts`' first case** (the 2 s decider-answer bound): 991 and 1,038 ms.
- **`ledger`'s `append.test.ts:94`:** 4,183 and 4,132 ms, against 120 s.
- **`composed-tools.test.ts` AC4's two host-timer cases** (30 s): 6,168 and 6,136 ms on v24; 6,165 and 6,115 ms on v26.
- **`standalone.test.mjs`:** 17/17, 65.3 and 71.4 s; its cap case under the reporter's slow threshold on both lines; the composition census's build race did not show (both tooling runs passed).
- **`composed-skills-direct.test.ts`:** 2/2, 1,753 and 1,762 ms. **`ledger`'s `kit.test.ts`:** 8,463 and 10,985 ms.
- **The tooling suite:** 747/747, 223.83 and 238.93 s. The package-reading checks:
  - adoption-graph 20.4 and 21.5 s;
  - api-report 23.6 and 25.5 s;
  - licence 5.0 and 7.8 s;
  - package-rules 2.9 and 2.9 s;
  - reference-agent-graph 2.0 and 1.8 s;
  - glossary 575 and 559 ms;
  - engine-surfaces 134 and 144 ms;
  - front-door 100 and 100 ms;
  - contracts-peers 44 and 48 ms.
- **krn-221** (in the matrix's tooling suite): 54.7 and 60.1 s, against ADR-267's 600 s trigger; no part's kit failed.
- No ADR-267 or ADR-271 trigger fired, and no `tsc` exit hang was seen.

**Development runs** (before the gate): AC4 on both Node lines (v24.22.2: 5,685 and 4,963 ms; v26.13.0: 3,686 and 3,063 ms); `eval-environment.test.ts` 2/2; `docs.test.ts`, `live-safety.test.ts`, `live-fields.test.ts` and `reexports.test.ts` 20/20; `licence.test.mjs` 24/24; `api-report.test.mjs` 6/6 after `pnpm api`; `pnpm api:check` no drift; `pnpm lint:glossary` clean; `sdk`'s build and typecheck exit 0.

**The trace:** `build-trace.py record` is not run, as at every earlier ticket in this build. Its measurement reads the harness's session transcripts, which the START keeps this run from reading. There is no `runs/FIX.8.trace.jsonl`.

## Size

Hand-written lines, added plus removed by `git diff --numstat` against `837a7dd8`, never multiplied (the API reports, ADR-400, its index row and the records not counted, per the contract's budget):

| deliverable | files | lines |
|---|---|---|
| 1, the slot, its check and carriage, and the versions | `eval-path.ts` 117, `sdk/package.json` 2, `reference-agent/package.json` 2, `sdk/README.md` 3 | 124 |
| 4, the test support | `eval-support.ts` 28 | 28 |
| 4, AC1 to AC3 | `eval-environment.test.ts` 190 (new), `live-safety.test.ts` 2 | 192 |
| 4, AC4 | `sdk-composed-containment.test.mjs` 125 | 125 |
| **in all** | | **469** |

The checkpoint read 270 (the source, `eval-support.ts`' options, AC4, the versions and the peer), at or under the stop at 539, so the work went on. The whole is 469 against the 600 budget (read at up to about 1,050). The named cut was not taken.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` comment or `@ts-expect-error` was added, and no style configuration was touched.

## Known limits

- **M8's finding** (§ Deviations): the read grant is not shown needed on this host.
- **D-FIX.8-1's readings** stay REC.2's.
- **No LV cell is claimed:** T101 passes the slot and grants the read root in its LV-01 runs; T121 re-checks at GATE-LIVE-1.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
