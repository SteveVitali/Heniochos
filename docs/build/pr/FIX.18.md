# FIX.18 — The eval subject after an engine restart

- **Spec:** `docs/tickets/107a_FIX.18__eval-subject-after-restart.md` (SHA256 `d29ccb86…`, the START's pin), unedited, with its re-anchor block and the coordinator's ruling 1 for FIX.18 (`bd7f2fcb…`).
- **Branch:** `stevenvitali/heniochos-spec1-fix-18`, base `stevenvitali/heniochos-spec1-t103` at `6e1b4891` (T103's close `ef84e957` and the FIX.18 insert). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-23-FIX.18-worker-start.txt`, SHA256 3dab1495…) and the worker prompt (a65c9a4f…). The checkpoint (after (a) and (b) with AC1's and AC2's cases green) measured 736 changed lines, with (c)'s and (d)'s source and cases already in it, against its stop of about 820, so the run went on.
- **Commits:** the change (code, cases, versions, the `api` reports, ADR-433 and its index row, the run ledger and this body), then the close (`docs(build): close FIX.18`): the LEDGER, BUILD_INDEX, the D-T94i-1 and D-T103-1 notes and the run ledger.
- **ADR:** ADR-433.
- **Requirement ids:** none stamped (the contract). It serves REQ-PLAT-315's start-up sweep, REQ-POS-405's boot sweep and REQ-RUN-400 for an eval's subject, with CELL-02c and INJ-02i, which close at `live-executed` only in LV-02's cells.

## Summary

T103's P1 confirmed gap 1 in its refused form: a composed eval subject killed with its engine was met by the next engine's start-up sweep alone, which asked for its inputs and got `LiveRuns.run`'s, the host's; its resume on them was refused `unsupported_requirement` at `["mcp","servers"]`, so the subject stayed suspended, and the same eval in the new engine replayed each trial's start with no launch and refused its scoring `trial_unknown`. No LV-02 composed cell could be a scored eval.

The fix, in `sdk` with one optional seam in `evals`:

- **(a) the binding:** `LiveCoreDeps.eval?: EvalRequest`, the eval bound at construction. At the engine role's start, after the store's and before `startEnginePlane` begins the sweep, its configuration is validated as `evals` validates it, each case checked and its task sealed, each trial of its version bound, and each subject the store holds entered with its root. A binding that cannot be resolved starts no engine. The resume's operation is read from the run's `run-created@2` `submission.operation` by `buildOf` and reaches the eval path's `ask` as a new launch member, `LiveRunLaunch.recorded`.
- **(b) the sweep:** a resume, unpark, parked cancel or sweep launch of a bound subject takes its case's inputs over its existing root (no fresh workspace), kept in `byRun`; so the start-up sweep itself resumes the subject, and nothing else does. A later `eval` call of the bound version runs the bound eval over that mapping (never a new one) and waits for the sweep's end (a new internal `EnginePlane.swept`) before its runner's first start.
- **(c) the replayed trial:** it is in the binding's subjects, so its replayed start is scored once its run ends; `evals`' `LocalTaskDeps.scored?` is asked before a new scoring run is opened, and `sdk` answers it, for the bound eval only, with the scoring run the store holds for that terminal and trial, which `evals` reads back (its header caused by the terminal, its score judging it, else `score_unreadable`). With the member absent `evals` behaves as before.
- **(d) the refusal:** a resume, unpark, cancel or sweep launch whose recorded operation is of the eval form and that no bound eval maps is refused `eval_operation_unmapped` at `["operation"]` (the code `sdk` already raises), before any build, so nothing is appended. A plain run never meets it.

Nothing else changes: the scorer, FIX.17's verifier placement, FIX.16's seeded entries, the sweep's order and `bound`, `launch`'s `sweep_pending`, a launch inside an eval's life, and every plain run.

**The reversal (the regression):** T103's P1 case (`packages/reference-agent/test/lv02-prechecks.test.ts`, now "P1, reversed by FIX.18: …") reads an unbound restarted engine refusing the killed subject `eval_operation_unmapped` at `["operation"]` with nothing appended (where T103 read `unsupported_requirement`), its header recording `<trial>.1` and the unbound eval `trial_unknown` as before; then an engine constructed with the eval bound, whose start-up sweep alone resumes the subject (one launch, `recorded` = `<trial>.1`, one takeover, the case's test command run), and whose eval scores both trials, one scoring run each: replicate 1's read back from engine 1, replicate 2's the bound engine's. On the LV-01 fixture backend the resumed subject's in-loop test command cannot run in a re-attached placement (`executor_failed`), so it ends `failed`/`verification_unavailable`, as T103's B3 kill reads there (ADR-432); `sdk`'s fixture backend runs it, and AC1's subject completes with its verification passed.

## Deviations

- **Ending an engine in the cases:** the landed in-process form (a subject held at its model request and its engine drained, so it is suspended `host_shutdown` with its lease released: T103's P1 `killAt`, `composed-engine.test.ts`' drained run), not a writer crash or a SIGKILL. No process is signalled.
- **The later call of the bound version** runs the request given at construction (its own `config`, `verifier`, `datasets`, `sandbox` and `testEnvironment` are not read), and its walk does not re-read the bound cases (ADR-433 decision 6 and its alternatives).
- **M4** (the binding made after `start`) as first written (the bind moved after `startEnginePlane`) delayed the composition's start, so the test world's run binding was asked before the world was ready and the case reached its time bound, not a reading; it was re-expressed as M4b (the binding resolved at the first `eval` call), killed on its own assertion.
- **M12** (the refusal appending) was killed on AC4's code reading: its takeover on the host's inputs was refused before mutation, so the head reading was not the one reached.

## The landed assertions this change touches

- `reference-agent`'s `test/lv02-prechecks.test.ts`: T103's P1 case, reversed into this fix's regression (the one landed case whose result changes). Its source assertion on `eval-path.ts`' refusal literal is replaced by the refusal read from the engine.
- `sdk`'s `test/eval-support.ts` (test support): `evalWorld` takes `bind` (an eval request bound at construction) and `runs` (the subjects' engine inputs wrapped), and builds its request before the composition; every landed caller is unchanged.

## Acceptance criteria

| AC | Layer | Status | Evidence |
|---|---|---|---|
| AC1 (a) the binding and the mapping | fixture-verified | met | `sdk/test/eval-restart.test.ts` "AC1: maps the bound subject…" (the launch's `recorded`, the case's test command and cwd, the forbid layer at the subject's root, the verification passed, the killed run's file kept, another version's run refused) and "AC1: a bound eval whose mapping cannot be resolved starts no engine"; M1, M2, M3, M4b, M15 |
| AC2 (b) the sweep as the one initiator | fixture-verified | met | "AC2: …" (one takeover to the terminal before any eval; the bound eval called while the sweep is held at the plain run, all four trials; the swept subject never resumed again; the plain run completed on `LiveRuns.run`'s inputs); M5, M6, M7, M8 |
| AC3 (c) the replayed trial, scored once | fixture-verified | met | "AC3: …" (engines 2 and 3 report each trial once, all scored; one scoring run per trial attempt in the store after each; engine 3 reads back engine 1's and engine 2's runs); `evals/test/runner-scored.test.ts` 3/3; M9, M10, M14 |
| AC4 (d) the refusal | fixture-verified | met | "AC4: …" (engine 1b: the sweep, `runs/resume`, `runs/unpark`, `runs/cancel` each `eval_operation_unmapped`, `refused-before-mutation`, nothing appended); M11, M12, M13 |
| AC5 unchanged behaviour | fixture-verified | met | the landed `sdk` eval and resume cases (22 files, 80/80), `evals`, `reference-agent`'s LV-01, LV-03 and T103 cases (P1 aside), the suites and the matrix on both lines |
| AC6 the records | engineered | met | versions and ranges as ruling 1 gives them (`pnpm semver` pass); P1 reversed and named; ADR-433; the OPEN FINDINGS line CLOSED; D-T94i-1 and D-T103-1 noted |
| Universal | agentic | met | the gate, the validator, the records |

## Mutants

Each against its named case only, by a test-name filter, its package built first, the source restored and checked by SHA256 before the next; each killed on its own assertion.

| # | Mutant | Case | Killed by |
|---|---|---|---|
| M1 | the mapping from memory only (`resumedOf` reads no recorded operation) | AC1 maps | no case test command in the subject's root |
| M2 | a fresh workspace on resume | AC1 maps | the subject ends `failed`, not verified |
| M3 | another version's operation mapped | AC1 maps | the stray's resume `unsupported_requirement`, not `eval_operation_unmapped` |
| M4b | the binding made after `start` (at the first `eval` call) | AC1 maps | the sweep's launch never asked for the subject |
| M5 | the sweep's resume answered by `LiveRuns.run` | AC2 | no takeover before the eval |
| M6 | the eval resuming the subject itself (the sweep deferred) | AC2 | no takeover before the eval |
| M7 | the later call's walk replacing the bound mapping | AC2 | report `trial_unknown` |
| M8 | the wait dropped | AC2 | report `subject_not_started` (`sweep_pending`) |
| M9 | the replayed trial not entered | AC3 | report not ok |
| M10 | an earlier-scored trial scored again (no `scored`) | AC3 | five and nine scoring runs for four trials |
| M11 | the refusal dropped | AC4 | `unsupported_requirement` × 3 |
| M12 | the refusal appending (the host's inputs with a refusing sandbox) | AC4 | `unsupported_requirement` × 3 |
| M13 | a plain run refused | `engine-resume.test.ts`, "answers a host-shutdown run's resume with its takeover…" | `refused-before-mutation`, not `success` |
| M14 | `evals`' read-back not checked | `runner-scored.test.ts`, "refuses score_unreadable…" | `ok`, not `score_unreadable` |
| M15 | a refused binding ignored | AC1 "a bound eval whose mapping cannot be resolved…" | the world started |

## Host safety

Offline: no model, provider, credentialed or non-loopback call; every case imports the no-network guard first; fake credentials only, made at run time (seed 118 for the reversed P1's third engine, apart from the seeds in use); per-test roots and a scratch `HOME`; no real `/usr/bin/sandbox-exec` case of this ticket's; no process signalled by any case. `out/t101/STOP-PAID` and the round's journal untouched. No host path in any committed file.

## Deferrals and findings

- No DEFERRALS row opened or flipped (the contract).
- D-T94i-1: a note (reading 6 answered for a bound eval of the same version); stays OPEN.
- D-T103-1: a note (met in part: gap 1 fixed in `sdk` 0.21.0 with one optional seam in `evals` 0.4.0); stays OPEN for T103a to T103h.
- The LEDGER's OPEN FINDINGS line on the restart (owner FIX.18) is CLOSED.

## Versions

`sdk` 0.20.0 → 0.21.0 and its `@heniochos/evals` peer `^0.3.0` → `^0.4.0`; `evals` 0.3.0 → 0.4.0; `reference-agent`'s `@heniochos/sdk` peer `^0.20.0` → `^0.21.0`. `pnpm semver` sized both packages major (three `signature-changed`: `LiveCoreDeps.eval`, `LiveRunLaunch.recorded`, `LocalTaskDeps.scored`), the minor position in 0.x (ADR-340), and passes. No other version, no lockfile change, no new dependency.

## Verification

The final gate (gate run 2) on the final tree, under the 2×2 cap (`TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, one command at a time), AC power, no host sleep in any window, scratch `HOME`; outside load 34 to 70 and swap 8.7 to 10.6 GB throughout:

| Command | Result | Window (UTC) |
|---|---|---|
| `TURBO_FORCE=true pnpm lint` | 51/51 | 15:49:07–15:50:16 |
| `pnpm format:check` | clean | 15:50:18–15:50:25 |
| `TURBO_FORCE=true pnpm typecheck` | 50/50 | 15:50:31–15:51:12 |
| `TURBO_FORCE=true pnpm test:matrix` | 51/51 on v24.22.2 (14m59s) and v26.13.0 (16m21s); no ADR-408, `intern.c`, SIGABRT or "attempt 2 of 2" line | 15:51:23–16:22:48 |
| `CONF_TERMS=<term list> CONF_TERMS_FLOOR=50 pnpm lv11` | 59/66, 6 not-run, red only on `scope-104.overlap-scan` (`corpus-not-supplied`, expected); `plat-100` and `scope-107` pass; the copier's 54 copies hold no abort line | 16:26:30–16:42:27 |
| `pnpm api` / `pnpm api:check` | the four reports unchanged; no drift | 16:45 |
| `pnpm semver` | pass: `sdk` and `evals` required major, recorded major | 16:45 |
| `pnpm registry:check`, `pnpm schemas:check` | no drift | 16:45 |

**Gate run 1** (14:57Z–15:46Z) read the same everywhere (typecheck 50/50; the matrix 51/51 in 13m44s and 13m13s; LV-11 59/66, red only on scope-104; format clean) but failed `pnpm lint` on three unused imports this change left in `reference-agent`'s `test/lv02-prechecks.test.ts`; they were removed and the whole gate rerun from its start. The worker's session stopped on an account error during gate run 2's matrix; the command ran on and its result was read on resume, with no second start.

**Watched (gate run 2, v24 / v26):** containment 27/27 in 51.9 / 55.9 s (the intermittent case 1,321 / 1,339 ms, the fence across two takeovers 3.53 / 3.76 s, T97b's death case 1,246 / 1,254 ms); krn-221's kits 85.8 / 140.6 s; `sdk` 608 (+1 skipped) in 548.4 / 530.4 s; `reference-agent` 544 (+42 skipped) in 472.8 / 496.9 s; `sandbox` 201 in 13.4 / 15.4 s; `evals` 51 in 3.5 / 4.7 s; tooling 747 in 408.2 / 465.5 s; `eval-restart.test.ts` 5/5 in 33.6 / 30.3 s; `runner-scored.test.ts` 3/3 in 0.24 / 0.28 s; `lv02-prechecks.test.ts` 7/7 in 24.3 / 28.4 s; the composition census 56.3 / 60.0 s with krn-224; `composed-secret-use.test.ts`' first case 1,617 / 3,289 ms, its decider answers inside the case's 2 s; `composed-tools.test.ts`' host-timer cases inside 30 s; `standalone.test.mjs` 17/17; `composed-skills-direct.test.ts` 2/2; `ledger`'s `append.test.ts` and `kit.test.ts` passed; T97c.1's census passed; the tooling checks that read packages passed. Every case of this change under ADR-197's 120 s. No revisit trigger fired.

**Before the gate:** the development suites of the three packages (`evals` 7 files, `sdk` 156, `reference-agent` 73 with 5 skipped), the landed `sdk` eval and resume cases (22 files, 80/80), the glossary lint (clean) and `tooling/test/api-report.test.mjs` (6/6).

## Size

## Size

1,093 changed lines measured (`git diff --numstat`, never multiplied): `eval-path.ts` 227, `live.ts` 58, `composed-engine.ts` 28, `evals/src/runner.ts` 59, `eval-restart.test.ts` 326 (new), `eval-support.ts` 83, `runner-scored.test.ts` 91 (new), `lv02-prechecks.test.ts` 213, the `package.json` lines 8. The checkpoint measured 736 against its stop of about 820; the budget read at 1.75× is about 1,750. The `api` reports, ADR-433 and the records are not counted.

## Lint and format exceptions

None: no directive, `prettier-ignore` or `@ts-expect-error` added.

## Known limits

- The suspended subject of an eval no later engine binds is refused its resume, unpark and parked cancel alike (a reading for REC.2 beside D-T94i-1).
- A bound subject whose resume leaves it suspended with no terminal is waited on by the runner without end, as before (REC.2).
- A scoring run opened by an earlier engine but never scored is not read back: the trial is scored again, and that unscored run stays in the store.
- The binding and the bound eval's `scored` answer read every run header of the store (once per engine start, and once per trial), with no index (D-T94n.7-1 reading 3).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
