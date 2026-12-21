# Run ledger: FIX.15, the sandbox runtime's abort retried once in the real-backend test harnesses

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-21T16:47:46Z (the clock as this ledger was first drafted; the branch was made at 16:44Z)
- Closed: 2026-12-21T17:41:00Z
- Spec: docs/tickets/101m_FIX.15__sandbox-runtime-abort-retry.md (SHA256 0a82a502…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-14 at ef7371648c0248535abfd6ebcdf4eb8dcc91dd1b (FIX.15's insert, on FIX.14's close 38579e9b)
- Branch: stevenvitali/heniochos-spec1-fix-15; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-21-FIX.15-worker-start.txt` (SHA256 f10c7550…), worker prompt a65c9a4f…, chain notes 7557ea35…. No subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract 0a82a502…; spec 116c9cc4…; package-graph.csv 2213cb9f…; the ledger lines 3e4ac6e8…; the five rulings and answers the START names (operator answers batches 2 and 3, the FIX.15 drafter START, FIX.15 ruling 1, T100e worker ruling 6).
- Cap (worker ruling 6 for T100e, point 4; START rule 10): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-21T16:44:08Z: branch made from ef737164, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.15, `chainTip` stevenvitali/heniochos-spec1-fix-14.
- 2026-12-21T16:47:46Z: AC power; load 5.29; swap 1,092 of 2,048 MB; 40 GiB free.
- 2026-12-21T17:38:36Z: the final gate ran once on the final tree with no rerun, and was green (§ Evidence log). Typecheck passed 50/50. The matrix passed 51/51 on v24.22.2 and v26.13.0. LV-11 was 59/66, red only on scope-104 (`corpus-not-supplied`), with plat-100, scope-107, plat-410, krn-224 and arch-109 passing. Format, lint 51/51, api (no `api/` change), api:check, semver (0 changes), registry and schemas were clean. No `sandbox runtime abort (ADR-408)`, `intern.c` or `SIGABRT` line in any gate output or turbo-log snapshot.
- 2026-12-21T17:40:52Z (git 91918cdd committer time): the change committed (`91918cdd`). The sweeps were clean on its staged set: confidentiality (50 terms, floor 50; pre-commit) and secrets (clean, pre-commit). `check-build-memory.sh .` and `--staged` exited 0 before it (history: no violations).
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.15 --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.15.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build.
- The close (2026-12-21T17:41:00Z):
  - The LEDGER's OPEN FINDINGS list gains the ledger lines' § 5 CLOSED line at its end, `<day>` 2026-12-21 (the list held no 2026-12-21 line), `<change>` 91918cdd.
  - The ledger lines' § 6 notes are appended at the end of `docs/tickets/106_T102__lv-03-sandbox-probes.md` and `docs/tickets/110_T106__lv-11-local-runner-pipeline.md`, each `<day>` 2026-12-21; `<program>` stays literal text inside the quoted line.
  - `DEFERRALS.md`: D-T94n.3-1's status cell gains the ledger lines' § 8 note, `<day>` 2026-12-21; no row opens or flips.
  - CURRENT STATE reads `lastCompleted` FIX.15, `nextTicket` T101, `chainTip` stevenvitali/heniochos-spec1-fix-15 and `updatedAt` 2026-12-21T17:41:00Z.
  - The PHASE LOG gains the done line at its end (1,847 bytes), and BUILD_INDEX gains row `101m`.
- The style gate: `pnpm format:check` (clean) and `TURBO_FORCE=true pnpm lint` (51/51) ran in the final gate, before the change commit, on the tree it holds. No directive, `prettier-ignore` or `@ts-expect-error` was added.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first (613 lines; 462 OPEN cells). No OPEN row is unblocked by FIX.15 or a landed prerequisite: a grep for `SIGABRT`, `intern.c`, `runtime abort` and `FIX.15` finds only D-T94n.3-1, whose reading (3) ADR-408 refines in its own text. Its status cell reads `OPEN — 2026-12-07 T94n.3: opened.`; it takes the ledger lines' § 8 note at the close, no flip (START rule 2). No other row opens, flips or takes a note.
- The LEDGER's OPEN FINDINGS lines read: 2026-11-29 (watched, the first abort, `sandbox`'s `ac9`), 2026-12-12 (its recurrence, T97b's counterpart case), 2026-12-12 FIX.4 (untouched), 2026-12-14 death case (untouched), 2026-12-14 plat-100 output (REC.2). The CLOSED line goes at the end of `## OPEN FINDINGS` at the close (ledger lines § 5).

## Requirements

- R1 (deliverable 1): `packages/sandbox/test/macos/runtime-abort.ts`, six exports: `RUNTIME_ABORT` (the exact line), `RuntimeAbort` (the kept attempt), `classify` (SIGABRT, empty stdout, stderr exactly the line with at most one `\n`, no path in a write set; only a SIGABRT result's streams read, fresh streams in its place), `retrying` (a `Proxy`: one immediate retry of the same command, request and options unless the stop is aborted; each classified abort pushed and printed with `console.warn` in the contract's two forms; the second abort returned; every other member bound), `retryingProvider` (in place by `Object.assign`, a refusal untouched, the same provider returned, a frozen one throws, a `WeakSet` against a second patch), `abortedRows` (attempt-1 records only; the one exited execution of the placement in `[startedAt, endedAt)`, else none). Types only, from `@heniochos/contracts`, `@heniochos/contracts/compute` and `@heniochos/sandbox`.
- R2 (deliverable 2): `support.ts`' `backend()` returns `retryingProvider(createMacosBackend(…))`; the containment file's import, `retriedAborts` with its `beforeEach` reset, `realSandbox`'s call before the wrap, `rows`' exclusion, the teardown's whole read and the header's sentence; `sdk-composed-macos`' `real()` `sandbox` (when `s.ok`, before the probe's copy); `sdk-macos`' `placed()`; `verifier-sandbox`'s and `verify-protected`'s `realBackend()`. Each with its import and a comment.
- R3 (deliverable 3): left out by name, recorded in ADR-408: the probe's no-op, interactive starts, NFT-5's timed samples, runs with no real command.
- R4 (deliverable 4): `packages/sandbox/test/macos/runtime-abort.test.ts`, `./no-network.js` first, a scripted `Spawner` fake child (no process), AC1 to AC6.
- R5 (deliverable 5): ADR-408, as the contract and START rule 4 give it.
- R6 (deliverable 6): the records (AC10): the CLOSED line, the T102 and T106 notes, the D-T94n.3-1 note, BUILD_INDEX `101m`, CURRENT STATE (`nextTicket` T101, `chainTip` this branch), the PR body naming every `sandbox runtime abort (ADR-408)` line of the gate.
- Out of scope, checked: no package `src/`, no bound, timeout or check widened, no other test support (`fakes.ts`, `kit.ts`, `live.ts`, `cases.ts`, `nft5.ts`), no kit, no `mcp-sandbox.test.mjs`, no version, report or lockfile move, no spec change.

## Acceptance criteria

- AC1 one retry, recorded (engineered); AC2 a second abort still fails (engineered); AC3 nothing else is retried, rows (a) to (j) (engineered); AC4 beneath the guard (engineered); AC5 the retried attempt's rows (engineered); AC6 the provider, in place (engineered); AC7 every landed real case unchanged, S1, `static.test.ts`, R1 to R6 (fixture-verified); AC8 the versions (engineered); AC9 the style gate (engineered); AC10 the records (engineered); the universal phase-gate AC.

## Plan

- **Order (the checkpoint first):** the module; the case file's header, imports, fake child, AC1, AC2, AC3 and AC5; the containment wiring; measure. Then `support.ts`, the four other harnesses, AC4, AC6; mutants M1 to M11; reach checks R1 to R6; ADR-408 and the PR body; the final gate; the change commit; the close.
- **The anchors re-read at the base** (ef737164): `sandbox.ts` `lazyHandle`'s `open` reads `provider.resume`, `provider.create` and `provider.setup` at call time, and `provider` is `dispatchPlatform`'s `t.provider`, the object given as `deps.macos` (not copied); `guarded` is last in `preChecks`, then `h.exec`. `buildRunSandbox` freezes only its outer `{ sandbox, provider }`; the provider is a plain object. So the in-place patch reaches the core: no PLAN-CHECK on the path. `support.ts` `backend()` and `outcome()`, `fakes.ts` `Spawner` and `fakeProvider` (its handle passes `o?.signal`), `interactive.test.ts`' guard case, the containment file's `rows`, `groups`, `beforeEach`, `afterEach`, `wrapped`, `bound`, `realSandbox`, `real`, `lapseAt`, `takeover` and `tsEval`, and the four other harnesses' anchors all stand as the contract cites them.
- **One recorded count drift:** `cases.test.ts` holds 19 cases at the base (18 `LOCAL_CASES`, T61's 11 and T82a's 7, and its names case), not the contract's 20; the baseline run below reads 19/19.
- **Size (raw, × 3.4, × 2.9):** module 90 (306, 261); containment 14 (48, 41); `support.ts` 4 (14, 12); the four other harnesses 14 (48, 41); cases 150 (510, 435). Total about 272 raw: about 925 at 3.4 and 789 at 2.9, under the 1,050 read budget, so the work proceeds to the checkpoint (about 254 raw of it: module, cases header to AC5, containment wiring).

## Test matrix

| AC | case(s) | file | kills |
|---|---|---|---|
| AC1 | abort then answer: answer exit 0 and `ok\n`; two calls with the same command, request (identity) and signal; one record; one attempt-1 line | `runtime-abort.test.ts` | M4, M6 |
| AC2 | abort, abort, answer: the second abort with a fresh stream; two calls; records 1 and 2; both lines | same | M5 |
| AC3 | (a) to (j), table-driven: the first result unchanged (exit and both streams' bytes, and the same object where it was not a SIGABRT), one call, nothing kept or printed | same | M1, M2, M3, M10, M11 |
| AC4 | a core over `fakeProvider({ spawn })`, then `retryingProvider` on the same provider; a `reused` guard double; exit 0, guard asked once, two calls | same | M7, M8 |
| AC5 | `abortedRows` table: own only; two in window none; other placement, outside, not exited none; attempt 2 none; boundary row own | same | M9 |
| AC6 | same provider; `interactive`, `readFile`, `writeFile` kept on `setup`'s and `resume`'s handles; refusal as is; twice still two calls; frozen throws | same | M8 |
| AC7 | the landed real files unchanged (baseline below and after the wiring), S1 by `publicApiFindings`, `static.test.ts`; R1 to R6 by a scratch throw | the covered files | R1 to R6 |
| AC8 to AC10 | `pnpm api`, `pnpm semver`, lockfile; format and lint; the records | gate, close | — |

## Progress

- 2026-12-21T16:48:07Z–16:52Z: **the baseline at the base** (ef737164, built: turbo 25/25 cached), one command at a time, HOME a scratch root, load 6.6 to 8.3, swap 1,092 of 2,048 MB, AC power:
  - `sandbox`'s whole suite (`vitest run --maxWorkers=2 --testTimeout=120000 --hookTimeout=120000`): 24 files, 179/179 in 10.1 s. The covered files: `cases.test.ts` 19/19 3.61 s (slowest 906 ms, `ac2.protected-paths-and-git`); `environment.test.ts` 6/6 0.18 s; `generation.test.ts` 2/2 0.07 s; `fence.test.ts` 5/5 1.54 s (slowest 1,114 ms); `probe.test.ts` 9/9 0.31 s; `case-variants.test.ts` 11/11 0.12 s; `handle-opens.test.ts` 9/9 0.08 s; `static.test.ts` 12/12 0.21 s; `kit.test.ts` 2/2 7.99 s (slowest 4,175 ms, S6's live-leg case).
  - The tooling files, each alone (`vitest run --config tooling/vitest.config.mjs --maxWorkers=2`): `sdk-composed-containment.test.mjs` 27/27 39.1 s (slowest 4,779 ms; the intermittent case 820 ms, the fence across two takeovers 2,392 ms, T97b's death case 1,060 ms, the counterpart 1,087 ms); `sdk-composed-macos.test.mjs` 3/3 2.38 s; `sdk-macos.test.mjs` 5/5 0.63 s; `verifier-sandbox.test.mjs` 2/2 0.36 s; `verify-protected.test.mjs` 3/3 0.54 s.
  - No output held `intern.c` or `SIGABRT`.
  - S1 for `sandbox`'s kit, by `publicApiFindings` over `packages/sandbox/test/kit.ts`' closure (no process): no finding.
- 2026-12-21T16:54:30Z: **the checkpoint, measured** (git numstat, added plus deleted, after prettier): the module `runtime-abort.ts` 168; the case file through AC5 (header, imports, fake child, AC1, AC2, AC3's 11 rows, AC5's 7 rows) 270; the containment wiring 30 (23 added, 7 deleted). **468 measured**, under the 850 stop-past figure, so the work goes on. The rest, projected: `support.ts` about 5, the four other harnesses about 20, AC4 about 25 and AC6 about 45, about 95, for about 563 in all. The case file ran 270 against about 98 raw priced for its part (prettier breaks each `it.each` row over several lines); the module 168 against 85 raw. The new cases passed 20/20 (`sandbox` `tsc -p tsconfig.json` exit 0).
- 2026-12-21T16:55Z: **the rest.** `support.ts`' `backend()` returns `retryingProvider(b)` (import, doc); `sdk-composed-macos`' `real()` `sandbox` patches `s.value.provider` when `s.ok`, before the probe's copy; `sdk-macos`' `placed()` patches `built.value.provider` before the core is used (its `onBackend` sets up on that provider); `verifier-sandbox`'s and `verify-protected`'s `realBackend()` return `retryingProvider(backend)`. AC4 (a `createSandbox` core over `fakeProvider({ spawn })` with the guard double, then `retryingProvider(p)`) and AC6 (a fake provider whose handles also carry `interactive`). `runtime-abort.test.ts` 22/22; `tsc -p tsconfig.json` exit 0; eslint and prettier clean on the eight files; `pnpm lint:glossary` clean (9,862 lines, 593 items).
- **`RUNTIME_ABORT`, byte for byte** (90 bytes): found exactly once at `docs/build/runs/T94a.md:159`, `T97c.1.md:23` and `:67`, `FIX.7.md:155`, `T100d.md:26` and `T100e.md:185` (a Python `in` over each line; FIX.7.md:156 is the answer line and holds none).
- 2026-12-21T16:55:50Z–16:56:34Z: **the changed `sandbox` files, one at a time** (HOME scratch, load 5.7 to 8.1, swap 1,092 of 2,048 MB, 39 GiB free): `cases.test.ts` 19/19 3.53 s (slowest 907 ms); `environment` 6/6 0.18 s; `generation` 2/2 0.06 s; `fence` 5/5 1.51 s (slowest 1,108 ms); `probe` 9/9 0.28 s; `case-variants` 11/11 0.11 s; `handle-opens` 9/9 0.09 s; `static` 12/12 0.18 s; `kit.test.ts` 2/2 7.74 s (slowest 4,005 ms, S6); `runtime-abort` 22/22. No `ADR-408`, `intern.c` or `SIGABRT` in any output.
- 2026-12-21T16:56:40Z–16:57:26Z: **the changed tooling files, one at a time:** `sdk-composed-containment` 27/27 37.67 s (slowest 4,082 ms; the fence across two takeovers 2,386 ms, the intermittent case 866 ms, the counterpart 1,017 ms, the death case 934 ms, all passed); `sdk-composed-macos` 3/3 2.16 s; `sdk-macos` 5/5 0.62 s; `verifier-sandbox` 2/2 0.37 s; `verify-protected` 3/3 0.51 s. No `ADR-408`, `intern.c` or `SIGABRT` line. S1 by `publicApiFindings` over the kit's closure (now including `runtime-abort.ts`): no finding. `adoption-graph.test.mjs` 67/67 and `package-rules.test.mjs` 14/14: the literal relative import of a `sandbox` test module is accepted.
- 2026-12-21T16:58Z: **mutants M1 to M11** (the module, or for M7 the case file, edited by exact replacement in scratch; each run with `-t` on its named case only; the file restored by copy and its SHA256 checked equal to the pre-edit hash; each mutated module loaded and its cases ran to an assertion failure):

  | mutant | edit | killed by (`-t`) | failure |
  |---|---|---|---|
  | M1 | `isSigabrt` = any signal | AC3 (c) SIGSEGV and SIGKILL (2 of 2) | the answer is not the first result (identity) |
  | M2 | stderr `includes` the line | AC3 (e) | read differs: retried into `ok` |
  | M3 | standard output ignored | AC3 (d) | read differs |
  | M4 | `exec` returns the first result | AC1 | exit is the abort, not 0 |
  | M5 | a second retry | AC2 | read differs: a third call answered `ok` |
  | M6 | nothing kept or printed (`if (isAbort && seen.length < 0)`) | AC1 | `seen` is `[]` |
  | M7 | AC4's harness wraps the core's handle with `retrying` instead | AC4 | `{ refused: "unauthorized" }` |
  | M8 | the patch goes on a copy | AC4 and AC6 (2 of 2) | AC4's answer is the abort; AC6's identity |
  | M9a | `abortedRows` takes every match | AC5 (1 of 7: two in the window) | `["own", "twin"]` |
  | M9b | the window closed at `endedAt` | AC5 (1 of 7: the boundary row) | `[]` |
  | M10 | the stop guard dropped | AC3 (j) | read differs |
  | M11 | the write-set guard dropped | AC3 (i) | read differs |

  Module SHA256 before each edit `66a30caa7b82…` (the case file `cd7f962a4f14…` for M7); every restore equal.
- 2026-12-21T16:58:40Z–16:59:30Z: **reach checks R1 to R6.** `retrying`'s `exec` was edited (scratch) to throw `ADR-408 reach` on its first call (a `globalThis` flag), one named case run with `-t`, then the file restored from its scratch copy and checked with `cmp` (identical each time) before the next:
  - R1 the containment file's network cell ("denies a dial to the test's own loopback listener…"): failed, 836 ms; the `shell` effect answered `tool_error` where `ok` is required (the composed run answers the throw as a tool error).
  - R2 `sdk-composed-macos`' admitted run: failed, 817 ms; the run's outcome is `failed`, not `completed`.
  - R3 `sdk-macos`' variant case ("picks read-only-workspace…"): failed, 27 ms, on `Error: ADR-408 reach`.
  - R4 `verifier-sandbox`'s first case: failed, 146 ms; the score is `not-scorable` (`verifier_infrastructure`), not `scored`.
  - R5 `verify-protected`'s first case: failed, 112 ms; the in-box command has no exit (the throw reached the subject's handle).
  - R6 `sandbox`'s `ac9` case in `cases.test.ts`: failed, 13 ms, on `Error: ADR-408 reach`.
  
  Each passed with the file restored (the one-at-a-time runs above), and the edit's only effect is the throw on `exec`'s first call, so each failure is the throw reaching the case's command through the patched provider. No covered harness misses the retry: no PLAN-CHECK.
- `rows` in the containment file reads the registry once (a refactor after the runs above; the file re-runs before the gate).

## Gap table

Built after re-reading the contract in full (2026-12-21T17:05Z) and diffing a fresh list against the Requirements above: no extraction drift. Every row read from the code on disk.

| item (contract §) | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| deliverable 1, the module's six exports | engineered | engineered | met | `runtime-abort.ts`: `RUNTIME_ABORT`, `RuntimeAbort`, `classify`, `retrying`, `retryingProvider`, `abortedRows`; types-only imports from the three public entries |
| deliverable 1, the two printed lines | engineered | engineered | met | `retrying`'s `LINES` and `console.warn`; AC1 and AC2 assert both lines exactly |
| deliverable 2, `support.ts` `backend()` | fixture-verified | fixture-verified | met | `support.ts` `backend()`; R6 fails on the throw; the `sandbox` files over it pass one at a time |
| deliverable 2, the containment file (import, `retriedAborts`, reset, `realSandbox`, `rows`, teardown, header) | fixture-verified | fixture-verified | met | `sdk-composed-containment.test.mjs`' header, import, `registry`/`rows`/`pgids`/`groups`, `retriedAborts`, `beforeEach`, `afterEach`, `realSandbox`; R1; 27/27 twice |
| deliverable 2, `sdk-composed-macos`, `sdk-macos`, `verifier-sandbox`, `verify-protected` | fixture-verified | fixture-verified | met | `real()`'s `sandbox`, `placed()`, `realBackend()` ×2; R2 to R5 |
| deliverable 3, left out by name | engineered | engineered | met | no change to `backend.ts`' probe, `mcp-sandbox.test.mjs`, session cases, `nft5.ts`, `handle-pre-image.test.ts`; ADR-408 decision 5 |
| deliverable 4, the cases over a fake child | engineered | engineered | met | `runtime-abort.test.ts`, `./no-network.js` first, `child()` a `Spawner`, no process; 22/22 |
| deliverable 5, ADR-408 | engineered | engineered | met | `docs/adr/ADR-408-…md`: every item deliverable 5 lists, decisions 1 to 8, the four revisit triggers; index regenerated |
| deliverable 6 / AC10, the records | engineered | engineered | met | at the close (§ Status, the close entry): the CLOSED line, the T102 and T106 notes, D-T94n.3-1's note, BUILD_INDEX `101m`, CURRENT STATE |
| AC1 to AC6 | engineered | engineered | met | the test matrix's cases, each with its mutants (§ Progress) |
| AC7 every landed real case unchanged, S1, `static.test.ts`, R1 to R6 | fixture-verified | fixture-verified | met | one-at-a-time runs after the wiring; the gate on v24 and v26; S1 probe no finding; R1 to R6 |
| AC8 versions | engineered | engineered | met | `pnpm api` no `api/` change; `pnpm semver` 0 changes (§ Evidence log) |
| AC9 style gate | engineered | engineered | met | `pnpm format:check`, `TURBO_FORCE=true pnpm lint` (§ Evidence log); no directive |
| universal phase-gate AC | engineered | engineered | met | gate green; no id stamped; ADR-408; BUILD_INDEX and LEDGER at the close |
| out of scope: package source, bound, timeout, check, spec, other test support, kits, `mcp-sandbox` | — | — | met (not done) | `git diff --stat` names only the eight code files and the records; no `src/` path |
| invariant: no landed assertion changes | fixture-verified | fixture-verified | met | the five tooling files' diffs add imports, a call, comments and `registry`/`pgids` helpers only; no `expect` line changes |
| invariant: the retry never asks the guard twice | engineered | engineered | met | AC4 (`asked` length 1); M7 |
| invariant: no host path, no real SIGABRT | engineered | engineered | met | the host-path grep (none); the fake child raises nothing |

Gaps found after the first implementation, and closed: the test file first imported eight names for AC4 and AC6 before they existed (lint, closed when they were written); `rows` read the registry twice (one read now). No partial or missed row.

## Evidence log

- **Gate readings** (each command one at a time, `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, HOME scratch, AC power before and after each; pmset's last Sleep line 2026-12-21 09:13:38 −0500 and Wake line 09:20:21 −0500 unchanged before and after every command, so no host sleep in any window):
  - **Gate 1, `TURBO_FORCE=true pnpm typecheck`:** 17:04:03Z to 17:04:39Z; load 5.34 → 9.13, swap 1,092 → 1,092 MB, disk 39 → 38 GiB. 50/50, exit 0.
  - **Gate 2, `TURBO_FORCE=true pnpm test:matrix`:** 17:04:41Z to 17:23:52Z; load 9.04 → 11.08, swap 1,092 → 1,084 MB, disk 38 → 36 GiB. Exit 0: v24.22.2 (floor) pass, 51/51 in 9m28s; v26.13.0 (reference) pass, 51/51 in 9m40s.
  - **Gate 3, `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11`:** 17:23:54Z to 17:36:39Z; load 11.08 → 11.05, swap 1,084 → 1,076 MB, disk 36 → 33 GiB. Exit 1, "lv11: 59/66 pass, 6 not-run": red only on scope-104.overlap-scan (`corpus-not-supplied`, as at the base). Not run as at the base: dx-150, plat-207, plat-211, plat-212, plat-220, krn-221. A background copier took 45 snapshots of the `.turbo/` logs from before the matrix to after LV-11, then stopped.
  - **Gate 4, `pnpm format:check`:** 17:36:41Z to 17:36:56Z; exit 0. **`TURBO_FORCE=true pnpm lint`:** 17:36:57Z to 17:37:51Z; 51/51, exit 0.
  - **Gate 5, `pnpm api`:** 17:37:53Z to 17:38:04Z; exit 0, and `git status` shows no `api/` path. **`pnpm api:check`** "api: no drift"; **`pnpm semver`** "semver: pass (0 change(s) against HEAD)"; **`pnpm registry:check`** "registry: no drift"; **`pnpm schemas:check`** "schemas: no drift"; each exit 0, to 17:38:34Z (load 7.19, swap 1,076 MB, disk 33 GiB).
- **ADR-408 lines:** after each gate command its output was searched for `sandbox runtime abort (ADR-408)`, `intern.c` and `SIGABRT`: 0 in each of the ten. The 45 turbo-log snapshots: none. The development runs: none. No real abort occurred during the work.
- **The changed files, each Node line (v24 / v26), from the matrix log:** `runtime-abort.test.ts` 22/22, 27 / 20 ms; `cases.test.ts` 19/19, 3,881 / 4,056 ms; `environment` 6/6, 201 / 240 ms; `generation` 2/2, 89 / 66 ms; `fence` 5/5, 1,695 / 1,652 ms; `probe` 9/9, 402 / 325 ms; `case-variants` 11/11, 184 / 175 ms; `handle-opens` 9/9, 160 / 101 ms; `static` 12/12, 220 / 267 ms; `sandbox`'s `kit.test.ts` 2/2, 8,987 / 8,924 ms (S6 4,828 / 4,500 ms); `sdk-composed-containment` 27/27, 44,131 / 51,643 ms; `sdk-composed-macos` 3/3, 2,594 / 3,450 ms; `sdk-macos` 5/5, 1,268 / 1,171 ms; `verifier-sandbox` 2/2, 424 / 428 ms; `verify-protected` 3/3, 524 / 879 ms.
- **The watched cases (v24 / v26), all passing:** the intermittent case 959 / 1,069 ms; the fence across two takeovers 2,621 / 3,993 ms; T97b's death case 983 / 1,220 ms; its counterpart 1,327 / 1,225 ms; the network cell 1,193 / 1,809 ms; `standalone.test.mjs` 87,571 / 101,092 ms; `secret-census-run.test.mjs` 5,369 / 4,390 ms; `adoption-graph` 33,446 / 26,607 ms; `package-rules` 5,261 / 3,510 ms; `api-report` 37,434 / 31,509 ms. No revisit trigger fired.
- **Swap, disk and load:** swap 1,076 to 1,092 MB of 2,048 MB; free disk 32 to 39 GiB, so no disk wait; load 5.3 to 11.1 at the readings (16.5 as a five-minute average mid-matrix), from other work on the host. No interruption.
- **Size, measured** (`git diff --numstat` against the base, insertions plus deletions, no factor): `runtime-abort.ts` 168, `runtime-abort.test.ts` 321, `sdk-composed-containment.test.mjs` 31, `support.ts` 7, `sdk-composed-macos.test.mjs` 5, `verifier-sandbox.test.mjs` 5, `verify-protected.test.mjs` 5, `sdk-macos.test.mjs` 3: **545**, under the 600 budget and the 1,050 read figure (the checkpoint measured 468, under its 850).
- **The host-path grep** over the new and changed files (and the added lines of every changed file) for `/Users/`, `/private/`, `/var/`, `/opt/homebrew`: none.

## Evidence report

FIX.15 lands the operator's small retry fix in test code only. `packages/sandbox/test/macos/runtime-abort.ts` classifies the macOS sandbox runtime's abort exactly (SIGABRT, the `intern.c:63` line alone on standard error, no output, no write, no stop) and reruns that one command once, at once, beneath the sandbox core's single-use guard, by patching the provider's `setup` and `resume` in place; each attempt is printed and kept, and a second abort fails as before. Six harnesses take it, and the containment file leaves a retried attempt's execution out of its counts while its teardown still reads the registry whole.

- **AC1 to AC6** (engineered → engineered, met): 22 cases over a scripted fake child; mutants M1 to M11 (M9 in two forms) each killed on its named case, every restore hash-checked.
- **AC7** (fixture-verified → fixture-verified, met): every landed real case passes unchanged one at a time after the wiring and on both Node lines in the gate; S1 holds (no finding, and the kit's own S1); `static.test.ts` 12/12; R1 to R6 each fail on the reach throw with `cmp`-checked restores, so every covered harness reaches the retry.
- **AC8 to AC10** (engineered, met): no version, `api/` report, peer range or lockfile moves; format and lint clean with no directive; ADR-408 and the records at the close.
- **Gaps found and closed:** two (§ Gap table), none open. **Deviations:** none from the contract; one anchor drift recorded (`cases.test.ts` 19 cases, not 20).
- **Not run:** no live or paid leg (offline-only). No gate `sandbox runtime abort (ADR-408)` line was printed, so the retry's printed path was observed only in the fake-child cases.
