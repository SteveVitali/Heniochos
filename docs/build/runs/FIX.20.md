# Run ledger: FIX.20, a verify hold that no input answers ends the run

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-25T23:45:29Z
- Spec: docs/tickets/107h_FIX.20__held-verify-ends-run.md (SHA256 d0dde297…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t103h at bc12eba8d159911549c4193c90315e73cda1115d (T103h's close 93f02664 and the coordinator's insert of FIX.20)
- Branch: stevenvitali/heniochos-spec1-fix-20; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-25-FIX.20-worker-start.txt` (SHA256 30904ac4…), worker prompt a65c9a4f…, chain notes d5f5a267…, rulings 1 and 2 for FIX.20 (4f309672…, f9bbff8d…). No subagents: the self-review and the gap analysis follow implement-spec's on-disk fallback (every changed file re-read from disk in full).
- Pins re-hashed at start, all matching: the START, the worker prompt, the chain notes, the contract, the spec 116c9cc4…, package-graph.csv 2213cb9f…, rulings 1 and 2 for FIX.20, worker ruling 2 for T103h (e7f569af…), PAID-GO-4 T103h (aacad125…), the operator's cached-gate answer (8454cb1b…), worker ruling 2 for T103d (e3d74f6e…), ruling 2 for T95 (76881533…), worker ruling 6 for T100e (ee570818…), the diagnosis's return (b65c9df4…) and its diff (ca99c7f2…), the review's return (c95579fd…).
- Cap: `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run; `--maxWorkers=2 --testTimeout=120000 --hookTimeout=120000` on every direct vitest run; one test or gate command at a time.
- Offline: T44's recorded exchanges or the kernel's stand-ins as every run's transport, egress denied; the fixture key and fake values made at run time; no real case; `out/t101/STOP-PAID` and the round's journal untouched.

## Status

- 2026-12-25T23:45:29Z: branch made from bc12eba8, clean. `out/t101/STOP-PAID` present, untouched. LEDGER CURRENT STATE: nextTicket FIX.20, chainTip stevenvitali/heniochos-spec1-t103h.
- 2026-12-25T23:49:20Z: host load 52.75 / 54.95 / 52.87, 21 GiB free, swap 4,030 of 5,120 MB, battery power; last Sleep 2026-12-25 06:17:39Z, Wake 06:17:57Z (none since).
- Baseline: `kernel` `test/completion.test.ts` 22/22 at bc12eba8 (4.9 s).
- 2026-12-26T00:15:31Z to 01:26:36Z: the final gate on `ca715dd9`'s tree, green on its first run (Evidence log). Then the close: the two CLOSED lines, BUILD_INDEX `107h.0a`, CURRENT STATE (lastCompleted FIX.20, nextTicket T104, chainTip this branch), the PHASE LOG done line, the PR body.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. No row names FIX.20 as its owner or trigger; no row opens or flips (the contract; START rule 2). The two OPEN FINDINGS lines FIX.20 closes are the LEDGER's T103h line of 2026-12-25T21:58:17Z (the continue turn's assistant-prefill 400) and INJ-02t's line of 2026-12-23T23:41:10Z; the three lines appended at the insert (2026-12-25T23:35:09Z) stay open.

## Requirements

1. A held decision (an `escalate` with no drafts and no feedback, read inside the section and carried on `Settled`) with no input pending commits `[ledger.turn.closed awaiting_input (directive kept), ledger.run.failed]` as one group: `verification_unavailable`, `instrument`, errorClass `verification_held`, through `verify.unavailable`.
2. An `escalate` with drafts or feedback commits its drafts and continues as landed.
3. A held decision with an input pending closes the turn `awaiting_input`; the input opens the next turn (SD-130); a later finish is asked again (ADR-283).
4. The comments at `complete` and `reopen` say so, citing FIX.20 and ADR-442.
5. The cases: `kernel`'s (AC1 to AC3), `sdk`'s held-attempt case 1, `reference-agent`'s INJ-02t case; each with its mutant.
6. AC8's fixture readings re-run, every moved count recorded, `docs/build/reports/lv02-g0-fixture/` restored.
7. ADR-442; `kernel` 0.13.1 (`package.api.json`'s `version` only); the two CLOSED lines; BUILD_INDEX `107h.0a`; the LEDGER advanced.

## Acceptance criteria

| AC | layer | summary |
|---|---|---|
| AC1 | fixture-verified | a hold no input answers ends the run typed in its close's group, both paths |
| AC2 | fixture-verified | a pending input still opens the next turn |
| AC3 | fixture-verified | only verify's hold ends the run; a feedback-only escalate continues |
| AC4 | fixture-verified | the composed path and INJ-02t read the typed end |
| AC5 | fixture-verified | nothing else changes; no API drift beyond the version |
| AC6 | fixture-verified | AC8's moved counts recorded, the committed directory restored |
| AC7 | engineered | the records |
| universal | agentic | the phase-gate AC |

## Plan

- Estimate after planning: about 135 raw (kernel source +18, kernel cases +90, `sdk` +11, `reference-agent` +16): about 459 at 3.4 and 392 at 2.9, under about 700: proceed, no PLAN-CHECK.
- Order: the kernel's escalate branch and the held flag; the kernel's cases; the dist build; `sdk`'s and `reference-agent`'s readings; the mutants; AC8's fixture re-run; the version and `pnpm api`; ADR-442; the final gate; the close.

## Test matrix

| AC | case | mutant |
|---|---|---|
| AC1 | `completion.test.ts` "ends failed/verification_unavailable · instrument in its awaiting_input close's group on both paths, with or without an input port…" | M1, the landed `continue` (the branch removed) |
| AC2 | `completion.test.ts` "with a follow-up pending, the hold closes its turn awaiting_input…" | M2, the hold ending the run with an input pending |
| AC3 | `completion.test.ts` "an escalate with feedback and no drafts is no hold…", with the landed `:248`/`:642` cases | M3a, every escalate with no input pending ending the run; M3b, the drafts-only condition |
| AC4 | `sdk` `composed-held-attempt.test.ts` case 1; `reference-agent` `legs/lv02-conditions.test.ts` INJ-02t | M4, the landed `continue` (kernel dist rebuilt under it) |
| AC5 | the forced matrix; `pnpm api` | — |
| AC6 | `lv02-job.test.ts -t "GATE-LIVE-0 jobs.*fixture"` with `LV02_JOB=fixture` | — |

## Progress

- Deliverable 1 written (`kernel` `src/kernel.ts`: the `held` flag on `Settled` at :2261, set in the section at :2304–2316, the escalate branch's end at :2362–2375, the comments at `complete` :2274–2276 and `reopen` :2381–2384); kernel cases appended; kernel dist rebuilt (`tsc -p tsconfig.build.json`).
- `kernel` `test/completion.test.ts` 25/25 with the fix (22 at the base); `sdk` `test/composed-held-attempt.test.ts` 2/2 before and after its change; `reference-agent` INJ-02t 1/1 (22.0 s) with its changed reading.
- Lint (eslint on the four files) and typecheck (`kernel`, `sdk`, `reference-agent`) clean; `pnpm lint:glossary` clean (9,862 lines).
- Mutants M1 to M4 killed (Evidence log). AC8's fixture re-run done and the committed directory restored (Evidence log).
- `kernel` 0.13.1; `pnpm api` (25/25 tasks): only `packages/kernel/api/package.api.json`'s `version` moved; `pnpm semver` pass (0 changes); `api:check` no drift.
- ADR-442 written; `adr-index.sh docs/adr` (TMPDIR and the `mktemp` shim; the shim's empty-argument case printed two `bad array subscript` lines on the first run, fixed, and the rerun wrote the same one-row index change cleanly).
- Development runs, all green at load 52–60: the kernel suite 24 files 420/420 (36.9 s); `sdk` `composed-held-attempt`, `composed-exec-turn`, `composed-interrupt`, `composed-resumed-turn` 10/10 (10.7 s); tooling `completion-gate`, `verify-integrity`, `strategies-kernel`, `strategies-command-path`, `api-report` 25/25 (31.4 s), and `binders`, `kernel-acceptance`, `kernel-resume`, `sdk-verification`, `tools-acceptance` 16/16 (5.8 s); `reference-agent` `legs/lv02-conditions.test.ts` 8/8 (57.8 s).
- The validator in tree mode: no violations (147 warnings, none FIX.20's).
- Size, measured (formatted, `git diff --numstat`): `kernel` `src/kernel.ts` +24/−3; `test/completion.test.ts` +100/−1; `sdk` `test/composed-held-attempt.test.ts` +11/−0; `reference-agent` `test/legs/lv02-conditions.test.ts` +24/−4. Counted total 167 (+159/−8), under about 700. Not counted: `package.json` and `package.api.json` (1/1 each), ADR-442, the records.

## Gap table

The contract was re-read in full from disk at the gap walk (2026-12-26), and its list was rebuilt fresh and diffed against the Requirements above. There was no extraction drift. Every changed file was re-read from disk.

| item (contract §) | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 the escalate branch ends a hold no input answers | fixture-verified | fixture-verified | met | `kernel.ts:2363–2371`; `completion.test.ts:736`; M1 |
| D1 the held flag on `Settled`, read in the section | fixture-verified | fixture-verified | met | `kernel.ts:2261`, `:2305–2310`, `:2314`; `:802`; M3a, M3b |
| D1 drafts or feedback continue as landed | fixture-verified | fixture-verified | met | the landed `:257` and `:651`, and `:802`; M3a |
| D1 a pending input opens the next turn; a later finish asks again | fixture-verified | fixture-verified | met | `:776`; M2 |
| D1 the comments at `complete` and `reopen` cite FIX.20 and ADR-442 | engineered | engineered | met | `kernel.ts:2274–2276`, `:2381–2384` |
| D2 `sdk` case 1's reading (ruled) | fixture-verified | fixture-verified | met | `composed-held-attempt.test.ts:83–93`; M4 at `:85` |
| D2 INJ-02t's reading (ruled) | fixture-verified | fixture-verified | met | `lv02-conditions.test.ts:221–245`; M4 at `:235`; the whole file 8/8 |
| D3 AC8 re-run, every moved count, restored | fixture-verified | fixture-verified | met | Evidence log; ADR-442 decision 6; `git status --porcelain docs/build/reports/` empty |
| D4 ADR-442 in ruling 2's form (the Spec bullet in ADR-330's form) | engineered | engineered | met | `docs/adr/ADR-442-a-verify-hold-no-input-answers-ends-the-run.md`; the index regenerated |
| D5 `kernel` 0.13.1, `package.api.json`'s `version` only | engineered | engineered | met | `pnpm api` (only that line), `pnpm semver` pass |
| AC1 | fixture-verified | fixture-verified | met | `:736`; M1 killed at `:748` |
| AC2 | fixture-verified | fixture-verified | met | `:776`; M2 killed at `:795` |
| AC3 | fixture-verified | fixture-verified | met | `:802`, `:257`, `:651`; M3a killed (`:262`, `:669`, `:811`); M3b killed (`:811`) |
| AC4 | fixture-verified | fixture-verified | met | `sdk` case 1; INJ-02t, with `attemptHolds` and `runChecks`; M4 |
| AC5 | fixture-verified | fixture-verified | met | the forced matrix 51/51 on both lines (0 cached), LV-11 59/66 (red only scope-104); `composed-exec-turn.test.ts`, `kernel`'s `interrupt.test.ts` and `verify-integrity.test.mjs` passed; `pnpm api` no drift but the version |
| AC6 | fixture-verified | fixture-verified | met | Evidence log (AC8) |
| AC7 | engineered | engineered | met | ADR-442; 0.13.1; the CLOSED lines; BUILD_INDEX `107h.0a` |
| Universal | engineered | engineered | met | the gate; the validator in three modes; the LEDGER; dates from `date -u`; no living-record pin |
| Out of scope: the binding's last-role check, the other paths, a model error before usage, an idle exit or input wait, any paid or real run, any refusal code, `contracts`, export or minor move | — | — | not done (correct) | the diff touches `kernel.ts` and three test files only; `pnpm semver` 0 changes |
| Cross-cutting: no `tooling/` change; no report under `docs/build/reports/`; the rows files byte-equal | — | — | met | `git diff --stat bc12eba8` |
| Clock (BM-CLOCK-01) | — | — | met | every stamp from `date -u` at writing (ADR-442 `Date:`, the run ledger, the CLOSED lines, BUILD_INDEX, CURRENT STATE, PHASE LOG); none later than its commit |
| CI (BM-CI-01) | — | — | met | `ci-boundary.sh --no-wait`: `ci: none-declared (locally-green)`; no hosted check |
| Status layers (BM-STATUS-01) | — | — | met | every row names its layer; none above fixture-verified claimed |
| Gate records (BM-GATE-05…09) | — | — | n-a | no gate in this ticket (`Gate status: none`); no operator words recorded |
| Production (BM-PROD-01) | — | — | met | `Production mutations: none`; none made |
| Tests (BM-TEST-01) | — | — | met | the new and changed cases assert behaviour over per-test stores; no living-record pin |
| Harness (BM-HARNESS-01) | — | — | met | `Harness:` in this header; CURRENT STATE `harness:` unchanged (this session's value); commits trailered |
| Records (BM-HIST-01) | — | — | met | LEDGER, BUILD_INDEX and the ADR index only gain lines at their ends; `check-build-memory.sh . --staged` exit 0 |
| Reporting (BM-DIGEST-01) | — | — | met | the return names the layer reached |
| Project rule 1, sweeps | — | — | met | both sweeps `--staged` clean before each commit (the build's REQ-SCOPE-103/-107 checks, as the START names) |
| Project rule 2, pushes and merges | — | — | met | no push, PR or merge |
| Project rule 3, no hosted CI | — | — | met | no workflow file added |
| Project rule 4, paid execution | — | — | met | offline; no paid, provider or non-loopback call; `out/t101/STOP-PAID` untouched |
| Project rule 5, installs | — | — | met | no install, dependency, Docker or account |
| Project rule 6, harness | — | — | met | Claude Code, `claude-opus-5-5`, `xhigh`, launched held and verified by the coordinator |
| Project rule 7, publication | — | — | met | nothing published |

**Gaps found after the first implementation:** none against the contract. The self-review on disk changed two things:
- the local `held` became `hold`, so it does not shadow the kernel's `held()`;
- a stray `await` came out of AC2's `during`.

The AC2 case's comment was also corrected to say what the case shows.

## Evidence log

- **Mutants** (each against its named case only by `-t`, `src/kernel.ts` restored from a scratch copy and checked by SHA256 `adb93f98…` after each; none committed):
  - M1, the landed `continue` (the branch's condition `false`): AC1's case fails at `completion.test.ts:748`, the exit `completed` where `failed/verification_unavailable` is expected.
  - M2, the hold ending the run with an input pending (`if (settled.held)`): AC2's case fails at `:795`, the exit `failed` where `completed` is expected.
  - M3a, every escalate with no input pending ending the run (the `held` test dropped): the landed `:257` (base `:248`) and `:651` (base `:642`) fail at `:262` and `:669`, and the feedback-only case at `:811`, each on its exit assertion.
  - M3b, the drafts-only condition (`decision.drafts.length === 0`): the feedback-only case fails at `:811`; `:257` and `:651` pass.
  - M4, M1 built into `kernel`'s dist (`tsc` exit 0, the dist read with the mutated branch), then the dist rebuilt from the restored source and read back: `sdk` case 1 fails at `composed-held-attempt.test.ts:85` (the landed exit `failed/budget_unpriced` · policy); `reference-agent` INJ-02t fails at `lv02-conditions.test.ts:235` (the landed `ledger.run.budget_exhausted`, cause `subject`).
- **AC8 at fixture** (deliverable 3): from `packages/reference-agent`, `env -i PATH=<worktree node bin>:/usr/sbin:/usr/bin:/bin HOME=<scratch> TMPDIR=<scratch> LV02_JOB=fixture vitest run test/lv02-job.test.ts -t "GATE-LIVE-0 jobs.*fixture" --maxWorkers=2 --testTimeout=120000 --hookTimeout=120000`, no key name set (presence check), 2026-12-25T23:58:26Z to 2026-12-26T00:02:01Z: 6 passed, 42 skipped (mid 48.4 s, b4 27.3 s, b3 89.1 s, appr 30.3 s, c02c 14.7 s, after the gate 2.4 s). Host before: load 60.44, 24 GiB free, swap 4,030 of 5,120 MB, battery; after: load 59.29, 25 GiB free, the same swap; no Sleep, Wake or DarkWake line in the window. The rewritten `docs/build/reports/lv02-g0-fixture/` was copied to scratch, read against the committed copy (`git archive HEAD`), then restored (`git checkout -- docs/build/reports/lv02-g0-fixture/`, `git status --porcelain docs/build/reports/` empty); `lv02-g0/` not written.
  - **Moved:** `b3` r5's end `ledger.run.budget_exhausted` (`steps`; 98 `continue` turns, 99 calls, as T103h's run 3 and diagnosis read it) → `ledger.run.failed` (`verification_unavailable`), 3 calls, no `continue` turn; its trial `subject`/`score`/`scored` → `instrument`/`not-scorable`/`scored`. `b3`'s final store: checked records 1,962 → 677, scan records 2,996 → 1,125, blobs 919 → 333. `b3`'s report: the attempt artifact digest of r5's 27 cells (`lv02/INJ-02t/b3/r5` and 26 `lv02/b3/r5/REQ-*`), r5's records having changed. `claims.json`: the five input digests and the seal (every report's bytes move with their clocks on any re-run).
  - **Unmoved:** every cell's outcome (r5's 27 `passed`), `b3`'s `readings` (94), `notScorable` (2), `held` (0), `hold` (2); the claim rows (124 pass, 41 hold, 432 not-run, 358 not claimed at this gate, 1 expected-not-scorable), LV-02's own 94 rows 43 / 12 / 39 and the spine 4 / 1 / 6; the job records `completed`; `mid`, `b4`, `appr` and `c02c` only by their clocks (`observedAt`, the attempts' `startedAt`/`endedAt`). The other jobs' runs as T103h's fixture reading (b3 r1–r4 `completed`/`submitted`, INJ-02e and INJ-02s at r1, INJ-02k at r2, INJ-02l at r3, INJ-02t at r5 observed; resume → fence → settle 43→44→50 each), each environment `{key: true, second: false, afterHold: false, afterJob: false}`.

- **The final gate** ran on `ca715dd9`'s tree, the change commit; only the close's records followed it. It ran with the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, one command at a time, with `HOME` and `TMPDIR` in scratch.
  - **Conditions:** `pmset -g batt` read battery power before every command. No Sleep, Wake or DarkWake line falls in any window: the last is Wake 2026-12-25 06:17:57Z, unchanged before and after every command. Swap was 4,030 of 5,120 MB throughout. Disk was 17 to 26 GiB free (a 30 s watcher in scratch), so there was no disk wait or interruption. Load came from outside work: 44.7 to 93.3 over the matrix, and up to 180 during the lint.
  - `TURBO_FORCE=true pnpm typecheck`: 50/50, 0 cached, 42.0 s (00:15:31Z to 00:16:15Z; load before 51.7).
  - `TURBO_FORCE=true pnpm test:matrix`, forced (00:16:30Z to 00:55:45Z; load before 69.1, after 50.0):
    - v24.22.2 (floor): **51/51**, 0 of 51 cached, 20m35.8s;
    - v26.13.0 (reference): **51/51**, 0 of 51 cached, 18m38.0s;
    - `node-lines`: both pass, with no rerun and no "attempt 2 of 2".
  - `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` (00:59:22Z to 01:17:06Z; load before 49.6, after 157.9):
    - **59/66 pass, 6 not-run, 1 failure:** scope-104's `corpus-not-supplied`, the expected red. `plat-100.node-lines`, `scope-107.secret-scan` and `plat-410.adoption-graph` pass, and there was no scope-107 failure at setup.
    - The copier (1 s for the package logs, 0.2 s for the root tooling log, in scratch) kept 82 copies. Inside plat-100, the package logs replayed the matrix's own runs.
  - `pnpm format:check`: clean (01:18:05Z to 01:18:14Z).
  - `TURBO_FORCE=true pnpm lint`: 51/51, 0 cached, 4m48.0s (01:18:25Z to 01:23:14Z).
  - `pnpm api`: wrote 85 files with no drift, and `git status` stayed clean. `pnpm semver`: pass (0 changes). `pnpm registry:check` and `pnpm schemas:check`: no drift. `pnpm lint:glossary`: clean (9,862 lines).
  - **No `sandbox runtime abort (ADR-408)`, `intern.c`, `SIGABRT` or "attempt 2 of 2" line** appeared in any gate output or any of the 82 copies, and there was no signal death beyond the landed cases' own SIGKILLs.
- **The watched times** (v24 / v26; every case passed on both lines with no rerun):
  - `sdk-composed-containment.test.mjs` 27/27: 52.7 / 56.6 s.
    - The intermittent case ("starts nothing for an oracle whose root lies outside the subject's workspace"): 1,232 / 1,149 ms.
    - The fence across two takeovers: 3,079 / 4,709 ms.
    - T97b's death case: 1,561 / 1,584 ms.
  - krn-221's conformance-kits case: 101.6 / 97.5 s, inside ADR-267's 600 s trigger. The context kit's shards ran in 7.4 / 7.8 s (shard 1), 4.5 / 5.3 s (shard 2) and 4.5 / 4.0 s (shard 3). The `effects` kit was 11.2 / 11.1 s, with no S3 scenario failure; the keystore kit passed.
  - **The suites** (fresh):
    - `reference-agent` 814.3 / 704.5 s: 84 files passed, 6 gated skips, 632 tests passed and 82 skipped;
    - `sdk` 437.8 / 399.3 s: 156 files, 608 passed and 1 skipped;
    - `sandbox` 13.4 / 12.8 s; `evals` 3.0 / 3.0 s;
    - `kernel` 37.2 / 32.2 s: 24 files, 420 tests.
  - **The files this change reaches:**
    - `kernel` `test/completion.test.ts` 25/25: 4,318 / 3,613 ms. Its slowest case is the landed `:651`, at 607 / 501 ms.
    - `sdk` `test/composed-held-attempt.test.ts` 2/2: 4,886 / 3,453 ms. Case 1 took 2,605 / 1,662 ms.
    - `reference-agent` `test/legs/lv02-conditions.test.ts` 8/8: 36.1 / 33.4 s. Its slowest case is INJ-02n's resume on changed code, at 18,888 / 17,147 ms; INJ-02t's case is below the reporter's slow threshold.
  - **The LV-02 files:**
    - `legs/lv02-evidence.test.ts` 8/8: 205.3 / 188.8 s. Its slowest case is 200.3 / 185.6 s, inside its 900 s bound.
    - `legs/lv02-predicates.test.ts` 6/6: 187.2 / 175.9 s. Its 94-row fixture reading passed.
    - `legs/lv02.test.ts` 16/16: 125.0 / 101.7 s. T103a's three `appr` cases passed: the AC2 case took 20.0 / 18.8 s against its 60 s bound, and `legs/lv02-matrix`'s `appr` job case 23.3 / 18.0 s.
    - T103b's two-writers case: 7.5 / 7.0 s.
    - The other files: `legs/lv02-matrix` 146.8 / 134.0 s, `legs/lv02-processes` 80.1 / 77.4 s, `legs/lv02-cells` 42.3 / 37.3 s, `lv02-job` 8.4 / 7.3 s (48 tests, 38 gated skips), `lv02-real-path` 71 / 30 ms and `dry-run-scan` 19.4 / 15.8 s. `lv02-real` and `lv02-kill-real` were skipped (gated).
    - Each is under ADR-197's 120 s default per case, except the cases bounded on their own.
  - **The other watched files:**
    - `standalone.test.mjs` 119.1 / 113.3 s and `composition-census.test.mjs` 40.9 / 38.6 s, with krn-224's gate passing. `census.test.mjs` (T97c.1's census) 30.4 / 33.6 s.
    - `sdk`: `composed-tools.test.ts` 23.4 / 24.5 s, `composed-secret-use.test.ts` 8.3 / 8.3 s, `composed-skills-direct.test.ts` 2.9 / 2.8 s.
    - `ledger`: `append.test.ts` 7.3 / 6.9 s and `kit.test.ts` 10.6 / 13.2 s.
    - `case-set.test.ts` 2.1 / 2.0 s, with INJ-01f inside its bound.
    - The tooling checks that read packages: `adoption-graph` 33.5 / 34.6 s, `package-rules` 4.3 / 5.4 s, `contracts-peers` 59 / 68 ms, `reference-agent-graph` 3.4 / 3.2 s, `engine-surfaces` 208 / 217 ms, `glossary` 0.9 / 0.8 s, `licence` 11.0 / 9.4 s, `front-door` 119 / 155 ms and `api-report` 35.2 / 32.3 s.
  - **Revisit triggers:** ADR-267's and ADR-271's did not fire.

## Evidence report

- **The fix:** `kernel`'s `src/kernel.ts`.
  - The held flag on `Settled` is at `:2261` and is set inside the section at `:2305–2310` and `:2314`.
  - The escalate branch's end is at `:2363–2371`.
  - The comments are at `complete` (`:2274–2276`) and `reopen` (`:2381–2384`).
  - A held decision with no input pending commits `[ledger.turn.closed (awaiting_input, the directive kept), ledger.run.failed]` as one group. The terminal is `failed/verification_unavailable` · instrument, errorClass `verification_held`.
- **The ACs:** all eight rows are met at their required layer (the Gap table): AC1 to AC6 fixture-verified; AC7 and the universal AC engineered. Mutants M1, M2, M3a, M3b and M4 were each killed on their own assertion.
- **The ruled readings** (ruling 1 for FIX.20, point 4):
  - INJ-02t (`lv02-conditions.test.ts:221–245`): `budget_exhausted`/`steps` became `failed`/`verification_unavailable`/`instrument`/`verification_held`, with only the terminal after the last `awaiting_input` close.
  - `sdk` case 1 (`composed-held-attempt.test.ts:83–93`) adds the same typed exit and the terminal-only tail.
- **AC8:** the moved counts are in the Evidence log and in ADR-442 decision 6, and the committed directory was restored.
- **Verification:**
  - development: the cases, the mutants, the four files' lint and typecheck, and the kernel suite;
  - the gate, all green on the first run with no rerun: typecheck, the forced matrix on both lines, LV-11 (red only on scope-104), format, the forced lint, api, semver, registry, schemas and glossary.
  - Nothing was left unrun, except the real and paid cases, which are not FIX.20's.
- **Deviations:** none. The contract named every choice, and ADR-442 records them.
- **Deferrals:** none opened or closed. OPEN FINDINGS: two CLOSED lines.
- **ci:** none-declared (locally-green).

## Closed

- Closed: 2026-12-26T01:29:47Z
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build. It reads the harness's session transcripts and task records, which the START keeps this run from reading.
- ci: none-declared (locally-green) · layer: fixture-verified · harness: claude-code/claude-opus-5-5/xhigh
