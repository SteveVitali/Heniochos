# Run ledger: FIX.18, the eval subject after an engine restart

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-23T13:34:00Z
- Trace: no `runs/FIX.18.trace.jsonl`, as with every earlier ticket of this build (chain notes); `build-trace.py record --dry-run` wrote nothing.
- Closed: 2026-12-23T16:51:46Z
- ci: none-declared (locally-green)
- Spec: docs/tickets/107a_FIX.18__eval-subject-after-restart.md (SHA256 d29ccb86…, matching the START's pin; its re-anchor block read first)
- Base: stevenvitali/heniochos-spec1-t103 at 6e1b4891cdd525c983ec7748b184fce8d5f61c3f (T103's close ef84e957 and the coordinator's insert of FIX.18, records only)
- Branch: stevenvitali/heniochos-spec1-fix-18; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-23-FIX.18-worker-start.txt` (SHA256 3dab1495…), worker prompt a65c9a4f…, chain notes bd7a6868…. No subagents, so the self-review and the gap analysis follow implement-spec's on-disk fallback: each re-reads every changed file from disk and argues from what is there.
- Pins re-hashed at start, all matching: the spec 116c9cc4…; package-graph.csv 2213cb9f…; the contract d29ccb86…; ruling 1 for FIX.18 bd7f2fcb…; rulings 1 to 3 for T103 b4c41172…, 3f0bb434…, c9b08602…; worker ruling 1 for T103 9c5db14f…; ruling 2 for T95 76881533…; worker ruling 6 for T100e ee570818….
- Cap (worker ruling 6 for T100e, point 4; START rule 10): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test or gate command at a time.
- Offline: no model, provider, credentialed or non-loopback call in any process. `out/t101/STOP-PAID` present, untouched; the round's journal untouched.

## Status

- 2026-12-23T13:34:00Z: branch made from 6e1b4891, clean.
- 2026-12-23T13:51:04Z: AC power; load 3.92 / 4.23 / 5.80; swap 11,670 of 13,312 MB; 18 GiB free.
- 2026-12-23T16:47Z: change commit `716cef87` (the sweeps clean, the validator clean); the gate (run 2) green on the tree it holds.
- 2026-12-23T16:51:46Z: the close: `ci-boundary.sh --no-wait` read `ci: none-declared (locally-green)`; BUILD_INDEX row `107a`; the LEDGER's CLOSED line, CURRENT STATE (`lastCompleted: FIX.18`, `nextTicket: T104`, the lowest unlanded chain row, `chainTip` this branch) and the PHASE LOG `done` line; the D-T94i-1 and D-T103-1 notes. Interruption: the session stopped on an account error during gate run 2's matrix (the operator's re-login) and was resumed by the coordinator; the background matrix ran on and was read without a second start.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first. No row opens or flips at this close (the contract). D-T94i-1 (OPEN, kind D, REC.2) takes a note: reading (6) answered for a bound eval of the same version. D-T103-1 (OPEN, kind H) takes a note: met in part. The LEDGER's OPEN FINDINGS line opened at the insert (owner FIX.18) is CLOSED at the close.

## Requirements

None stamped (the contract). Deliverables: (1) (a) the eval's binding at the engine's construction, the resume's operation read from the run's recorded `submission.operation`, a resume over the existing root kept in `byRun`, an eval-form operation naming no bound trial refused `eval_operation_unmapped`; (2) (b) the start-up sweep resumes a bound subject on its case's inputs as the one initiator, a later `eval` call of the bound version keeps the mapping in force and waits for the sweep's end before its runner's first start; (3) (c) the replayed trial entered in `subjects` and scored once, a trial an earlier engine scored not scored again, through one optional `LocalTaskDeps` member in `evals`; (4) (d) an unbound eval subject's resume, unpark and cancel refused `eval_operation_unmapped`, appending nothing, a plain run unchanged; (5) the versions (`sdk` 0.21.0, `reference-agent`'s peer `^0.21.0`, `evals` 0.4.0, `sdk`'s range `^0.4.0`), T103's P1 case reversed, ADR-433, the OPEN FINDINGS line CLOSED, the D-T94i-1 and D-T103-1 notes.

## Acceptance criteria

- AC1 (a) the binding and the mapping (fixture-verified); AC2 (b) the sweep as the one initiator and the later call's order (fixture-verified); AC3 (c) the replayed trial, scored once (fixture-verified); AC4 (d) the refusal (fixture-verified); AC5 unchanged behaviour (fixture-verified); AC6 the records (engineered); the universal AC.

## Plan

- **The binding's public form:** an optional `LiveCoreDeps` member, `eval?: EvalRequest`, the eval bound at construction. Its mapping is resolved at the engine role's start, after the store's and before `startEnginePlane` begins the sweep (`live.ts`' engine port): each case checked and its task sealed as the walk does, each trial of the version mapped, and each subject the store already holds (a run header recording `<trial>.<attempt>` of a bound trial) entered in `subjects` with its root. A resolution that fails refuses the engine role's start.
- **The recorded operation:** `headerOf` reads `run-created@2`'s `submission.operation`; `buildOf` puts it on the launch as a new `LiveRunLaunch` member, `recorded?: OperationRef`; `ask`'s resume path maps it to its bound trial over the existing root (no `freshWorkspace`), keeping the inputs in `byRun`.
- **(d):** a resume, unpark, cancel or sweep launch whose recorded operation is of the eval form and that no bound eval maps is refused `eval_operation_unmapped` (`buildOf` answers it typed, appending nothing). A plain run (no recorded operation, or not of the eval form) is answered by `LiveRuns.run` as before.
- **(b) the later call:** `walk` for the bound version runs over the bound mapping (no new empty mapping) and awaits the engine plane's sweep (a new internal `EnginePlane.swept`) before `runner.run`. An unbound call is unchanged.
- **(c):** `evals`' `LocalTaskDeps.scored?(subject, options)` answers an earlier scoring run of the subject's terminal and trial; `trial` asks it before `scoring.attempt` and, when answered, reads that run's score back (its header caused by the terminal and carrying the trial, its one `evals.score.recorded` judging that terminal), else refuses `score_unreadable`. `sdk` answers it from the store's runs.
- **Files:** `sdk` `src/defaults/{eval-path,live,composed-engine}.ts`; `evals` `src/runner.ts`; cases: `sdk` `test/eval-restart.test.ts` (new) with `test/eval-support.ts` (a bound request at construction); `evals` a runner case; `reference-agent` `test/lv02-prechecks.test.ts` (P1 reversed).
- **Estimate (planning step):** (a) 60 + 60 cases; (b) 25 + 55 cases; (c) 75 + 70 cases; (d) 15 + 45 cases; versions, records, P1 reversed 5 + 45. **About 455 raw: about 1,547 at 3.4, 1,320 at 2.9 (proceed: under about 1,750).**
- **Checkpoint:** after (a) and (b) with AC1's and AC2's cases green; measured; stop past about 820.
- **Ending an engine in the cases:** the landed in-process form (a subject held at its model request, its engine drained, so the run is suspended `host_shutdown` with its lease released: T103's P1 `killAt`, `composed-engine.test.ts`' drained run). No process is signalled.

## Test matrix

| AC | Case (file) | Mutants |
|---|---|---|
| AC1 | `eval-restart.test.ts` the restart scenario: the subject's resume on the case's inputs (the test command's argv and cwd, the forbid layer's denies, the verification passed), the marker in the killed run's root kept, the operation read from the header; another version's subject refused | M1 mapping from memory only; M2 fresh workspace on resume; M3 another version's operation mapped; M4 the binding made after the sweep began |
| AC2 | the same scenario: the sweep alone resumed the subject once, to its terminal, before any eval; the later call's first fresh start after the sweep's end; report ok | M5 the host's inputs; M6 the eval resuming the subject itself; M7 the mapping replaced; M8 the wait dropped |
| AC3 | the same scenario on engines 2 and 3: the replayed trial scored once; engine 3 scores nothing again; one scoring run per trial attempt | M9 the replayed trial not entered; M10 an earlier-scored trial scored again |
| AC4 | the unbound restart: the sweep, `runs/resume`, `runs/unpark`, `runs/cancel` each refused `eval_operation_unmapped`, the head unmoved; a plain run resumed on `LiveRuns.run`'s inputs | M11 the refusal dropped; M12 the refusal appending; M13 a plain run refused |
| AC5 | the landed `sdk`, `evals` and `reference-agent` suites | — |
| AC6 | the records | — |
| (c) seam | `evals` runner case: an answered earlier run is read back, a mismatched one refused `score_unreadable`, absent behaves as before | M14 the answer not checked |

## Progress

- 13:55Z–14:04Z: (a) to (d) built in `sdk` (`composed-engine.ts`, `eval-path.ts`, `live.ts`) and the seam in `evals` (`runner.ts`); `test/eval-restart.test.ts` 4/4 (AC1 to AC4 over one scenario: engines 1, 1b, 2, 3) after three fixes found by its runs: `UNBOUND.reader` must be an object (`createScoringRuns`' seam check; the bind's refusal read by a temporary log in `live.ts`, removed and the file restored from its copy); the plain run's id must sort after the minted ids (the sweep walks streams by run id); the E2 reads taken before its drain.
- 14:04Z **checkpoint, measured** (prettier applied): 736 changed lines (`evals/src/runner.ts` 62, `sdk/src/defaults/composed-engine.ts` 29, `eval-path.ts` 213, `live.ts` 56, `test/eval-restart.test.ts` 294, `test/eval-support.ts` 82), with (c)'s and (d)'s source and AC3's and AC4's cases already in it. Under the 820 stop: proceed. Projection: about 870 to 950 with `evals`' case and T103's P1 reversed.
- 14:05Z–14:16Z: `evals`' read-back narrowed to the header's cause and the score's target (the subject's terminal pins the trial; `testkit`'s fake ledger carries no correlate), `sdk`'s finder keeping the header's correlate as well; `evals/test/runner-scored.test.ts` 3/3 (`evals` 51/51). T103's P1 case reversed (`reference-agent/test/lv02-prechecks.test.ts` 7/7): an unbound E2 refuses the subject `eval_operation_unmapped` at `["operation"]`, appending nothing, its eval `trial_unknown` as before; a bound E3's sweep alone resumes it (one launch, `recorded` = `<trial>.1`), and both trials are scored, one scoring run per trial. Found in its runs: E2 takes the imported key at its start, so E3 is given its own fake key (seed 118); the resumed subject runs the case's test command, which the LV-01 fixture backend cannot execute in a re-attached placement (`executor_failed`), so it ends `failed`/`verification_unavailable`, T103's B3 reading on that backend (ADR-432), and is still scored. Temporary probe lines in the test file were removed, the file restored from its copy each time.
- 14:15Z: the landed `sdk` eval and resume cases (AC5): 22 files, 80/80.
- 14:16Z–14:29Z: mutant run 1, stopped: M1 and M4 reached the case's 300 s bound (the one scenario awaited the eval, which waits on a subject left suspended), so they were not kills; M2 and M3 killed on their own assertions. The driver was stopped inside M5 by its task id, nothing of it left running; `composed-engine.ts` was restored by reversing M5's edit and every source checked against its SHA256.
- 14:30Z–14:34Z: the restart case staged so a case awaits only the steps it reads. Found: the support removes each world after each test, so a scenario shared across cases ran engine 3 on an empty world (AC3 read other runs); each case now runs its own steps. `test/eval-restart.test.ts` 4/4 (30 s).
- 14:34Z–14:41Z: mutant run 2 (driver in the scratch directory: each mutant applied, its package built, its named case run alone by `-t`, the source restored and checked by SHA256 before the next; `--testTimeout=120000`): M1 to M3 and M5 to M14 killed on their own assertions. M4 (the binding moved after the plane's start) delayed the composition's start, so `evalWorld`'s run binding was asked before the world was ready and the case reached its 120 s bound, not a reading: re-expressed as M4b, the binding resolved at the first `eval` call (after `start`), killed on its own assertion. Every source matched its SHA256 after each mutant; the packages were rebuilt from the restored sources.
- 14:39Z–14:41Z: versions. `pnpm api` then `pnpm semver` against HEAD read `@heniochos/evals: required major, recorded none` and `@heniochos/sdk: required major, recorded none` (three `signature-changed`); moved `sdk` 0.20.0 → 0.21.0 and its `@heniochos/evals` peer `^0.3.0` → `^0.4.0`, `evals` 0.3.0 → 0.4.0, `reference-agent`'s `@heniochos/sdk` peer `^0.20.0` → `^0.21.0`; `pnpm api` again; `pnpm semver` pass (required major, recorded major, for both). `pnpm lint:glossary` clean (9,862 lines, 593 items); `tooling/test/api-report.test.mjs` 6/6.
- 14:42Z–14:50Z: self-review (on-disk fallback, every changed file re-read from its diff). Two findings fixed: `rootOf`'s doc named less than it returns; the refused binding (ADR-433 decision 1) had no case, so `test/eval-restart.test.ts` gained "AC1: a bound eval whose mapping cannot be resolved starts no engine" (5/5, 33 s) and M15. The comments added past 100 columns were rewrapped (style guide: comments wrap at 100) and two comments citing two ADRs cut to one; formatting and lint clean.
- 14:50Z: measured 1,091 changed lines (below).

### Mutants

Each against its named case only; killed on its own assertion; the source restored byte-exact (SHA256) after each. Line numbers are as the runs printed them, before the comment rewrap.

| # | Check | Diff (file) | Case | Killed by |
|---|---|---|---|---|
| M1 | (a) mapping from memory only | `resumedOf` reads no recorded operation (`operation = ""`) (`eval-path.ts`) | AC1 maps | `restart-test:242`, no EVAL_CHECK in the subject's root |
| M2 | (a) a fresh workspace on resume | `freshWorkspace(held.root)` before `subjectInputs` | AC1 maps | `:246`, the subject ends `failed`, not verification passed |
| M3 | (a) another version's operation mapped | `entered` maps an unbound trial to the first bound one | AC1 maps | `:263`, the stray's resume `unsupported_requirement`, not `eval_operation_unmapped` |
| M4b | (a) the binding made after `start` | no bind at the engine port; the walk binds at the first call (`live.ts`, `eval-path.ts`) | AC1 maps | `:237`, the sweep's launch never asked for the subject |
| M5 | (b) the sweep's resume on the host's inputs | `inputsOf` gives a recorded launch `LiveRuns.run` (`composed-engine.ts`) | AC2 | `:273`, no takeover before the eval |
| M6 | (b) the eval resuming the subject itself | the sweep refused while no eval runs; the walk resumes each stored subject after the sweep | AC2 | `:273`, no takeover before the eval |
| M7 | (b) the mapping replaced | the later call's walk builds a new mapping, makes it the binding and refills it | AC2 | `:278`, report not ok (`trial_unknown`) |
| M8 | (b) the wait dropped | `await inputs.swept?.()` removed | AC2 | `:278`, report not ok (`subject_not_started` from `sweep_pending`) |
| M9 | (c) the replayed trial not entered | `entered` sets no `subjects` entry | AC3 | `:296`, report not ok (no trials) |
| M10 | (c) an earlier-scored trial scored again | the walk passes no `scored` | AC3 | `:300`, five and nine scoring runs for four trials |
| M11 | (d) the refusal dropped | `resumedOf` answers nothing for an unmapped eval operation | AC4 | `:310`, `unsupported_requirement` × 3 |
| M12 | (d) the refusal appending | the unmapped launch given the host's inputs with a refusing sandbox | AC4 | `:310`, `unsupported_requirement` × 3 (the takeover refused before mutation, so its head reading was not reached) |
| M13 | (d) a plain run refused | `resumedOf` refuses a launch with no eval-form operation | `engine-resume.test.ts` "answers a host-shutdown run's resume with its takeover…" (AC5's landed case) | `engine-resume.test.ts:88`, `refused-before-mutation`, not `success` |
| M14 | (c) seam: the answer not checked | `recorded` checks only that a score exists (`evals/src/runner.ts`) | `runner-scored.test.ts` "refuses score_unreadable…" | `:74`, `ok`, not `score_unreadable` |
| M15 | (a) a refused binding starts the engine | the engine port ignores `bind`'s refusal (`live.ts`) | AC1 "a bound eval whose mapping cannot be resolved…" | `:314`, the world started |

## Gap table

The contract re-read in full (on-disk fallback; no subagent) and its list rebuilt fresh; it matches the Phase 0 list.

| Item (contract) | Required layer | Achieved layer | Status | Evidence |
|---|---|---|---|---|
| D1 (a) a public binding at construction, before the sweep | fixture-verified | fixture-verified | met | `LiveCoreDeps.eval` (`live.ts`), `evalPath`'s `bind` called in the engine port before `startEnginePlane`; AC1 cases, M4b, M15 |
| D1 the case data resolved at the engine role's start | fixture-verified | fixture-verified | met | `bind` → `fill` (`fieldsOf` over the store's scope) at the engine port; AC1 |
| D1 the resume's operation from `submission.operation`, through `buildOf`, on a `LiveRunLaunch` member | fixture-verified | fixture-verified | met | `headerOf`/`buildOf` (`composed-engine.ts`), `LiveRunLaunch.recorded`; AC1's launch reading; M1 |
| D1 a resume over the existing root, kept in `byRun` | fixture-verified | fixture-verified | met | `resumedOf` (`eval-path.ts`), no `freshWorkspace`; AC1's marker; M2 |
| D1 an eval-form operation of no bound trial refused | fixture-verified | fixture-verified | met | `resumedOf` → `unmapped()`; AC1's stray; M3 |
| D2 (b) the sweep resumes a bound subject on its case's inputs, no other initiator | fixture-verified | fixture-verified | met | AC2 (one takeover before any eval), AC1 (the case's test command, cwd, forbid layer, verification); M5, M6 |
| D2 resume, unpark, cancel and an approval's takeover answered over the same inputs | engineered | engineered | met | all four reach `buildOf` → `inputsOf` → `ask` (`taking`, `cancelled`, `heldMediator` → `resumed`); the unbound three read by AC4 |
| D2 a later call keeps the mapping and waits for the sweep | fixture-verified | fixture-verified | met | `walk`'s `held` branch, `EnginePlane.swept`; AC2; M7, M8 |
| D3 (c) the replayed trial entered and scored once | fixture-verified | fixture-verified | met | `bind`'s store read and `entered`; AC2, AC3, P1 reversed; M9 |
| D3 an earlier-scored trial not scored again; `evals`' one optional member | fixture-verified | fixture-verified | met | `LocalTaskDeps.scored`, `recorded` (`runner.ts`); `sdk`'s `scoredRun`; AC3 (one scoring run per trial after engines 2 and 3), `runner-scored.test.ts` 3/3; M10, M14 |
| D3 with the member absent, `evals` as before | fixture-verified | fixture-verified | met | `runner-scored.test.ts` (none answered), `evals` 51/51, the unbound P1 eval `trial_unknown` |
| D4 (d) an unbound eval subject's resume, unpark, cancel refused, nothing appended; the sweep skips it | fixture-verified | fixture-verified | met | AC4; P1 reversed (unbound E2); M11, M12 |
| D4 a plain run never meets the refusal | fixture-verified | fixture-verified | met | AC2's plain run swept on `LiveRuns.run`'s inputs to `completed`; the landed `engine-resume.test.ts`; M13 |
| D5 the versions and ranges | engineered | engineered | met | `pnpm semver` pass: `sdk` 0.21.0, `evals` 0.4.0, `^0.4.0`, `^0.21.0` |
| D5 T103's P1 case reversed and named | fixture-verified | fixture-verified | met | `reference-agent/test/lv02-prechecks.test.ts` P1, 7/7 |
| D5 ADR-433; the OPEN FINDINGS line CLOSED; D-T94i-1 and D-T103-1 noted | engineered | engineered | met (at the close) | ADR-433; the close commit |
| AC1 | fixture-verified | fixture-verified | met | `eval-restart.test.ts` AC1 (two cases); M1–M4b, M15 |
| AC2 | fixture-verified | fixture-verified | met | AC2; M5–M8 |
| AC3 | fixture-verified | fixture-verified | met | AC3; M9, M10, M14 |
| AC4 | fixture-verified | fixture-verified | met | AC4; M11–M13 |
| AC5 | fixture-verified | fixture-verified | met (at the gate) | the landed `sdk` eval and resume cases 80/80; the suites and the matrix |
| AC6 | engineered | engineered | met (at the close) | the records |
| Universal AC | agentic | agentic | met (at the close) | the gate, the records, the validator |
| Out of scope: the scorer, FIX.17's placement, FIX.16's entries, the sweep's order and `bound`, the runner beyond the seam, other packages | — | — | not touched | the diff: `sdk` (`eval-path.ts`, `live.ts`, `composed-engine.ts`), `evals`' `runner.ts`, tests, versions |
| Invariants: one ledger identity, enforced safety by default, library of parts | — | — | held | AC4 (nothing appended), AC3 (one scoring run per attempt), AC1 (the case's forbid layer and placement at resume); public imports in the cases (plus `startRun` from `src`, as the landed eval cases do) |


## Evidence log

- **Gate run 1** (on the change's first final tree; the 2×2 cap on every turbo run; one command at a time; scratch `HOME`; AC power throughout; no sleep, the last Sleep/Wake lines 2026-12-22 16:47–16:52 local):
  - `TURBO_FORCE=true pnpm typecheck` 50/50 (14:57:02Z–14:57:43Z; load 35 → 50; swap 10,775 of 12,288 MB; 17 GiB free).
  - `TURBO_FORCE=true pnpm test:matrix` 51/51 on v24.22.2 (13m44s) and v26.13.0 (13m13s) (14:58:06Z–15:25:08Z; load 40 to 48; swap 10.7 GB; 17 → 14 GiB free); no `sandbox runtime abort (ADR-408)`, `intern.c`, SIGABRT or "attempt 2 of 2" line.
  - LV-11 (`CONF_TERMS=<term list> CONF_TERMS_FLOOR=50 pnpm lv11`) 59/66 pass, 6 not-run, red only on `scope-104.overlap-scan` (`corpus-not-supplied`, expected); `plat-100.node-lines` and `scope-107.secret-scan` pass; `krn-221` not-run (`kit-not-run`) as at T103 (15:27:33Z–15:44:36Z; load 33 to 43); the copier's 54 copies hold no abort line.
  - `pnpm format:check` clean; **`TURBO_FORCE=true pnpm lint` failed** on `reference-agent` (3 errors, `@typescript-eslint/no-unused-vars`: `deployment`, `lv01Pacer`, `evalRoot` left imported by T103's P1 reversal in `test/lv02-prechecks.test.ts`). The change's own defect: the three imports removed, the file re-checked (prettier, eslint, tsc), and the whole gate rerun from its start (run 2). Run 1 stands as evidence only.
- **Gate run 2** (on the final tree; the same cap and conditions; AC power; no sleep in any window):
  - `TURBO_FORCE=true pnpm lint` 51/51 (15:49:07Z–15:50:16Z) and `pnpm format:check` clean (15:50:18Z–15:50:25Z).
  - `TURBO_FORCE=true pnpm typecheck` 50/50 (15:50:31Z–15:51:12Z; load 58 → 70; swap 10,559 MB).
  - `TURBO_FORCE=true pnpm test:matrix` 51/51 on v24.22.2 (14m59s) and v26.13.0 (16m21s) (15:51:23Z–16:22:48Z; outside load 57 to 69; swap 10.55 → 8.71 GB of a total that fell from 12,288 to 10,240 MB; 15 → 17 GiB free); no `sandbox runtime abort (ADR-408)`, `intern.c`, SIGABRT or "attempt 2 of 2" line. The worker's session stopped on an account error during this command (the operator's re-login); the command ran on in the background and its result was read on resume without a second start.
  - LV-11: 59/66 pass, 6 not-run, red only on `scope-104.overlap-scan` (`corpus-not-supplied`, expected); `plat-100.node-lines` and `scope-107.secret-scan` pass; `krn-221` not-run (`kit-not-run`), as at T103 (16:26:30Z–16:42:27Z; load 35 to 52; swap 8.7 GB). The copier (each package's turbo test log every 1 s, the root tooling log every 0.2 s by mtime and size, into the scratch directory) made 54 copies, none holding a `sandbox runtime abort (ADR-408)`, `intern.c` or SIGABRT line; it was stopped by its own stop file when LV-11 ended.
  - `pnpm api`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check`: `pnpm api` rewrote the four reports unchanged and `pnpm api:check` reads no drift; `pnpm semver` pass (`sdk` and `evals` required major, recorded major); `pnpm registry:check` and `pnpm schemas:check` no drift (16:45:02Z–16:45:40Z; load 35).
- **Watched (gate run 2, v24 / v26):**
  - `tooling/test/sdk-composed-containment.test.mjs` 27/27 in 51.9 / 55.9 s: the intermittent case 1,321 / 1,339 ms, the fence across two takeovers 3.53 / 3.76 s, T97b's death case 1,246 / 1,254 ms; all passed.
  - krn-221's kits 85.8 / 140.6 s (ADR-267's 600 s trigger not reached).
  - The suites: `sdk` 608 passed, 1 skipped, in 548.4 / 530.4 s; `reference-agent` 544 passed, 42 skipped, in 472.8 / 496.9 s; `sandbox` 201 in 13.4 / 15.4 s; `evals` 51 in 3.5 / 4.7 s; tooling 747 in 408.2 / 465.5 s.
  - This change's files: `sdk/test/eval-restart.test.ts` 5/5 in 33.6 / 30.3 s; `evals/test/runner-scored.test.ts` 3/3 in 0.24 / 0.28 s; `reference-agent/test/lv02-prechecks.test.ts` 7/7 in 24.3 / 28.4 s; every case under ADR-197's 120 s default (the slowest, P5's B3 kill, 17.0 / 18.3 s in run 1).
  - `reference-agent`'s `test/legs/*.test.ts` all passed (the longest file `lv03-evidence.test.ts`, 9 cases, about 123 s in run 1), and `test/dry-run-scan.test.ts` 15.1 / 15.8 s.
  - The composition census (`composition-census.test.mjs`, 10) 56.3 / 60.0 s, under ADR-327's 180 s and 240 s; `composed-secret-use.test.ts` 7/7, its first case 1,617 / 3,289 ms with its decider answers inside the case's asserted 2 s bound; `ledger`'s `append.test.ts` 26/26 (7.5 / 34.6 s); `composed-tools.test.ts` 12/12 (25.9 / 22.8 s), its AC4 host-timer cases inside their asserted 30 s; `standalone.test.mjs` 17/17 (100.9 / 157.3 s), the cap case and the census's build race passed; `composed-skills-direct.test.ts` 2/2; `ledger/test/kit.test.ts` 3/3 (10.0 / 21.0 s); T97c.1's census (`secret-census-run.test.mjs` 2/2 in 6.2 / 5.6 s, `secret-census.test.mjs` 7/7) and krn-224's composition-census gate (9) passed.
  - The tooling checks that read packages: `adoption-graph`, `package-rules`, `contracts-peers`, `reference-agent-graph`, `engine-surfaces`, `glossary`, `licence`, `front-door` and `api-report` all passed on both lines.
  - ADR-267's and ADR-271's revisit triggers: none fired.

## Size

Measured (formatted code written; `git diff --numstat`, added plus deleted; never multiplied):

| File | Lines |
|---|---:|
| `packages/sdk/src/defaults/eval-path.ts` | 227 |
| `packages/sdk/src/defaults/live.ts` | 58 |
| `packages/sdk/src/defaults/composed-engine.ts` | 28 |
| `packages/evals/src/runner.ts` | 59 |
| `packages/sdk/test/eval-restart.test.ts` (new) | 326 |
| `packages/sdk/test/eval-support.ts` | 83 |
| `packages/evals/test/runner-scored.test.ts` (new) | 91 |
| `packages/reference-agent/test/lv02-prechecks.test.ts` (P1 reversed) | 213 |
| the three `package.json` version and range lines | 8 |
| **Total** | **1,093** |

The checkpoint measured 736 (stop past about 820). The budget read at 1.75× is about 1,750; the plan's estimate was about 1,547 at 3.4 and 1,320 at 2.9 for 455 raw. Not counted: the `api` reports (generated), ADR-433, the ADR index and the records.

## Evidence report

1. **PR:** stacked (opened by the coordinator at landing), body `docs/build/pr/FIX.18.md`.
2. **Acceptance criteria:** AC1 to AC5 met at `fixture-verified` (their required layer), AC6 and the universal AC met at `engineered`/agentic at the close; the per-item table is the gap table above, each row backed by the cases and mutants it names. No `met-engineered` row, no deferral.
3. **Gaps found after the first build, and their closure:** the bind's validation seam (`UNBOUND.reader` must be an object); the sweep's run-id order (a plain run with a fixed early id swept first); a scenario shared across cases met the support's per-test world removal (engine 3 on an empty world), so each case runs its own steps; the restart scenario first awaited the eval, so two mutants reached the time bound, so the cases were staged to fail on their own readings; the refused binding had no case (added, with M15); `evals`' read-back narrowed to the header's cause and the score's target; comments rewrapped to 100 columns; three unused imports in the reversed P1 file (found by the whole-tree lint in gate run 1).
4. **Verification:** `sdk` `test/eval-restart.test.ts` 5/5; `evals` `test/runner-scored.test.ts` 3/3; `reference-agent` `test/lv02-prechecks.test.ts` 7/7 (P1 reversed); M1 to M15 killed on their own assertions (M4 as M4b); the development suites (`evals` 7 files, `sdk` 156 files, `reference-agent` 73 files); the final gate (run 2): typecheck 50/50, the matrix 51/51 on both lines, LV-11 59/66 red only on scope-104, format and lint clean, `api` no drift, semver pass, registry and schemas no drift. No live verification applies (offline fix; `Live stage: offline-only`).
5. **Deviations:** the in-process engine end (drained at a held model request) in place of a writer crash or a SIGKILL; the later call of the bound version runs the bound request; M4 re-expressed as M4b; M12 killed on AC4's code reading. Each is in ADR-433 or the PR body.
6. **CI:** read at the close by `ci-boundary.sh --no-wait` (no push, no CI declared); the run ledger's `ci:` header line carries it.
