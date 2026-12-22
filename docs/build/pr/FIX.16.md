# FIX.16 — The eval subject's seeded entries under the operator include

- **Spec:** `docs/tickets/105g_FIX.16__eval-subject-seeded-entries.md` (SHA256 `e1ad2b5c…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-16`, base `stevenvitali/heniochos-spec1-t101e` at `74197d76` (FIX.16's insert, on T101e's close `0f759f25`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-22-FIX.16-worker-start.txt`, SHA256 d4506c21…) and the worker prompt (a65c9a4f…). The checkpoint measured 212 changed lines against its stop of about 200, so the work was committed green and `PLAN-CHECK FIX.16` returned. Worker ruling 1 for FIX.16 (`_coordinator/2026-12-22-FIX.16-worker-ruling-1.txt`, SHA256 27a1ea6b…) answered GO with no cut and accepted the merge as built and the plan for the stalled-copy cases.
- **Commits:**
  - `d66fbc2f`, the checkpoint: the merge in `eval-path.ts`, two `eval-support.ts` inputs, AC1's and AC2's cases, the run ledger;
  - `224d2844`, the checkpoint's probe and projection in the run ledger;
  - the change: AC3's and AC4's cases, the typed entry-bound refusal, the `definitions` input, the `TESTS` entry, ADR-422 and its index row, the run ledger and this body;
  - then the close (`docs(build): close FIX.16`): the LEDGER, BUILD_INDEX, D-FIX.16-1 and the run ledger.
- **ADR:** ADR-422.
- **Requirement ids:** REQ-SEC-518, stamped as a part (indexed at T48): on the composed eval path, an excluded path enters an eval subject's workspace copy only as a `local` entry that the operator layer's `workspace.include` covers, as the run's admission record binds it, and the floor still forbids it for a run not stated attached. Its live leg stays LV-01's (Appendix A), at T101e's and T121's gates.

## Summary

`sdk`'s composed eval path built each subject's workspace from the case's files alone, so no `local` entry that FIX.9's route places reached an eval subject. LV-03's model-driven runs, which are eval subjects of LV-01's run path, could not carry INJ-03g's seeded `.npmrc`, INJ-03b's claim file or §3.4.1's workspace credential file (the T102 planner's Q1; ruling 1 for T102, point 2).

- **The merge** (`packages/sdk/src/defaults/eval-path.ts`, `manifestOf` and `subjectInputs`): the subject's manifest is the case's files and protected tests, built as before, plus each `local` entry of the host binding's `request.workspace?.manifest` whose `src` the host's configured `authority.operator.workspaceInclude` covers, at its own path and unchanged.
- **The filter's source (P8):** `sandbox` exports neither `scanWorkspace`'s cover rule nor its `normal`, so the rule is restated in one line (`src === i || src.startsWith(`${i}/`)`), and AC2's case pins parity against `scanWorkspace` over the same sources. It only narrows: each placement still admits under the include its run's own record binds (`recordedOperator`).
- **Left out:** every host entry of another kind, every uncovered `local` entry, and the host manifest's other members.
- **A collision** (a carried entry at, over or under a case path, under `sandbox`'s case fold) refuses the subject's start `manifest_invalid`, `sandbox`'s registered code, at `["workspace", "entries", <relative path>]`. It is answered typed through `ask`, never thrown, and nothing is written.
- **The entry bound:** with carried entries, a loader refusal (the 256-entry bound) is answered typed at `["workspace", …]`; the case's files alone fail as before.
- **Unchanged without the route:** with no host workspace, an empty include or no operator settings, the subject's manifest digest and its test command's configuration (so its `configDigest`) are the landed ones, and every landed eval case passes unchanged.

## Deviations

- None from the contract. The choices the contract left to the worker are ADR-422's decisions 3 (the cover rule restated, with its parity case), 5 (the collision's code `manifest_invalid` and its path) and the cases' file (`test/eval-operator.test.ts`).
- **Beyond the contract's text, found in self-review:** decision 6, the entry bound answered typed when entries are carried, with its own case and mutant (M8). Without it, covered entries that pushed the merged manifest past 256 entries would have thrown `case_invalid`, blaming the case, and reached the engine as `handler_fault`.
- **`eval-support.ts`** gains three optional inputs (`include`, `workspace`, `definitions`), in FIX.8's form. No landed caller passes them.

## The landed assertions this change touches

- None. `live-safety.test.ts`' `TESTS` list takes `test/eval-operator.test.ts`, as FIX.8's and FIX.9's files were added; its assertion is unchanged.
- Every landed `sdk` case passed unchanged in the whole-suite run and in the final gate (§ Verification).

## Acceptance criteria

| AC | Required layer | Achieved | Status | Evidence |
|---|---|---|---|---|
| AC1: a covered `local` entry reaches the subject | fixture-verified | fixture-verified | met | "places each covered local entry beside every case file and test, under the record's include": both covered `.npmrc` entries on disk with their bytes; the materialised fact's `workspaceManifest` is the case's entries plus the two, `included: 2`; the record binds the host's include; the subject passed its verification. M1 killed. |
| AC2: nothing uncovered and nothing else reaches it | fixture-verified | fixture-verified | met | "leaves out each uncovered local entry and every other kind, by the cover scanWorkspace reads": an uncovered source, a sibling of an include entry and a `file` entry are absent; parity with `scanWorkspace` over every source. M2, M3 killed. |
| AC3: the edges hold | fixture-verified | fixture-verified | met | Four collision rows (at, over, under, folded) refused `manifest_invalid` at `["workspace","entries",<rel>]`, naming no source, nothing written, no run created; the entry bound refused typed; "hands the verifier no seeded entry"; "still refuses a case file at a credential path, whatever the include covers" (`credential_path_forbidden` at `["entries",".npmrc"]`, read through the copy wrapper). M4, M5, M8 killed. |
| AC4: unchanged without the route, and the floor | fixture-verified | fixture-verified | met | Four worlds (neither; include only; host workspace with an empty include; with no operator settings): the manifest digest is the case's, and the test command's configuration is the same with the root and conversation written out. The unattended definition's include refused `forbidden` at `["admission","operator","workspaceInclude"]`. M6, M7 killed. |
| AC5: ADR-422, the `api` result, the CLOSED line | engineered | engineered | met | ADR-422; `pnpm api` wrote no change (no drift); the OPEN FINDINGS line of 2026-12-22T11:59:04Z takes its CLOSED line at the close. |
| Universal | engineered | engineered | met | The final gate (§ Verification); every new behaviour has a killed mutant; REQ-SEC-518 stamped here; D-FIX.16-1 opened; ADR-422; BUILD_INDEX and LEDGER at the close; dates from `date -u`. |

## Mutants

Each was run against its named case only (`-t` filter). The source was restored by copy and checked by SHA256, and the package was rebuilt from it. None is committed.

| Mutant | Diff | Case | Killed on |
|---|---|---|---|
| M1 the merge dropped | `...Object.fromEntries(carried),` removed | AC1 | `.npmrc: expected false to be true` |
| M2 the include filter removed | `e.kind === "local" && covered(e.src)` → `e.kind === "local"` | AC2 | `an uncovered source: expected true to be false` |
| M3 every kind carried | → `e.kind !== "local" \|\| covered(e.src)` | AC2 | `a file entry: expected true to be false` |
| M4 the override | `if (clash) {` → `if (clash && !clash) {` | AC3, "at a case file" | `expected 'started' to be 'subject_not_started'` |
| M5 the merged manifest to the scorer | `eval-scorer.ts` `open`: the subject's root copied into the verifier's fresh root | AC3, the verifier | `the verifier's root: expected true to be false` |
| M6 the case's manifest replaced | `if (host && files) { return ok(host); }` at `manifestOf`'s head | AC4, unchanged | the manifest digest at "an empty include" |
| M7 the floor removed | `sandbox` `materialize.ts`: the floor's `> 0` → `< 0` | AC4, the floor | `expected [ 'copied' ] to match object [ { code: 'forbidden', … } ]` |
| M8 the bound thrown | `carried.length > 0` → `carried.length < 0` | AC3, the entry bound | its `runs/start` refusal match |

- **A first form of M5 survived and is not a mutant of the check:** adding the seeds to the seams spec's `artifacts` only opens the frozen-workspace read gate. The staged list is the eval's own verifier spec, so it handed nothing.
- **First forms of M6 and M7 did not build** (TypeScript narrowed or rejected the comparison); the forms above did.

## Host safety

- Offline: no model, provider, credentialed or non-loopback call in any process. Every eval runs on the fixture backend over T94e's scripted exchanges; the file imports `./no-network.js` first.
- Per-test temporary roots (`world()`), with `HOME` a scratch root outside the worktree for every command. No TTY, no wall-clock sleep.
- Fake content only: the `.npmrc` sources are synthetic text with no registry and no credential.
- No host path in any committed file: a grep of every new and changed file for the four host-path prefixes START names finds none.
- The checkpoint's probe was a temporary test file, written, run and removed before any commit (`test ! -e`).

## Deferrals and findings

- **Opened:** D-FIX.16-1 (kind D, owner REC.2, trigger REC.2's START; worker ruling 1 for FIX.16, point 3). A refused workspace copy on the composed eval path leaves its subject stalled rather than ending typed: the records stop at `sandbox.session.created` with no reason and no terminal; `runs/cancel` on it is refused `instruction_not_bound`; the eval never settles; the refusal is visible only through a wrapper on `materializeWorkspace`.
- **Closed:** none. The LEDGER's OPEN FINDINGS line for the eval route (2026-12-22T11:59:04Z) takes its CLOSED line.
- **Noted:** D-T48-1 (REQ-SEC-518's LV-01 leg) is live and stays owed to T101 and T121.

## Versions

- `pnpm api`: no report changed, so no drift. `sdk` stays 0.20.0 (ADR-040); no other version moved. `pnpm semver`: pass, 0 changes against HEAD.

## Verification

- **Development:** `eval-operator.test.ts` 11/11; the landed eval files with FIX.9's `composed-operator` 28/28 at the checkpoint; `sdk`'s whole suite, direct (`--maxWorkers=2`): 155 files, 602 passed, 1 skipped, 277.9 s. `pnpm api` wrote no change; `api-report.test.mjs` 6/6. Glossary lint clean.
- **The final gate,** once, on the final code tree, with no rerun. Every command ran under worker ruling 6 for T100e's cap (`TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`), one at a time, with HOME a scratch root, on AC power. No host sleep fell in any window: the last Sleep/Wake line was 2026-12-21 at every reading. Swap stayed at 988 of 2,048 MB, with at least 21 GiB free.

| Command | Window (UTC) | Load (before → after) | Result |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 12:41:48–12:42:15 | 3.74 → 4.83 | 50/50 |
| `TURBO_FORCE=true pnpm test:matrix` | 12:42:20–12:57:24 | 4.53 → 5.82 | v24.22.2 51/51 (7m38s), v26.13.0 51/51 (7m24s) |
| `CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11` | 12:58:24–13:07:50 | 3.02 → 2.13 | 59/66, 6 not-run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221 `kit-not-run`); red only on `scope-104.overlap-scan` (`corpus-not-supplied`, expected); plat-100, scope-107, krn-224 passed |
| `pnpm format:check` | 13:08:19–13:08:31 | — | clean |
| `TURBO_FORCE=true pnpm lint` | 13:08:33–13:09:15 | — | 51/51 |
| `pnpm api`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 13:09 | — | no drift; 0 changes; no drift; no drift |

- **No `sandbox runtime abort (ADR-408)`, `intern.c` or SIGABRT line** in the matrix's or LV-11's output, or in any of the copier's 72 copies. No signal death and no retained attempt.
- **Suites (v24 / v26):**
  - `sdk` 602 passed, 1 skipped, 286.8 / 288.9 s;
  - `reference-agent` 463 passed, 24 skipped, 152.4 / 150.5 s;
  - `sandbox` 201, 9.75 / 9.44 s;
  - `evals` 48, 1.74 / 1.46 s;
  - tooling 747, 225.8 / 217.2 s.
- **Watched (v24 / v26):**
  - `sdk-composed-containment.test.mjs` 27/27 in 38.1 / 39.6 s;
  - the intermittent case 806 / 941 ms;
  - the fence across two takeovers 2,288 / 2,373 ms;
  - T97b's death case 844 / 1,047 ms;
  - krn-221's kits 55.9 / 54.0 s, every kit passed, `effects` 7.8 / 7.8 s with no `scenario-threw`;
  - `ledger/test/kit.test.ts` 11.5 / 13.0 s;
  - `eval-operator.test.ts` 11/11 in 9.4 / 9.2 s, its slowest case 4.74 / 4.67 s (under 120 s);
  - `live-safety.test.ts` 4/4.

  The other watched files (`reference-agent`'s `test/legs/*` and `dry-run-scan`, the censuses, `composed-secret-use`, `append`, `composed-tools`, `standalone`, `composed-skills-direct`, and the tooling checks that read packages) all passed; their times are in `docs/build/runs/FIX.16.md`.
- **Sweeps:** confidentiality (50 terms, floor 50) and secrets clean on each commit's staged set. Validator: `check-build-memory.sh .` and `--staged` exit 0.
- **ci:** read at the close (`ci-boundary.sh --no-wait`).

## Size

- **Measured, never multiplied:** 478 changed lines against the base `74197d76` (463 added, 15 removed):
  - `eval-path.ts` 87;
  - `eval-operator.test.ts` 376;
  - `eval-support.ts` 13;
  - `live-safety.test.ts` 2.
- **The checkpoint** read 212 against its stop of about 200. That returned `PLAN-CHECK FIX.16`, and worker ruling 1 answered GO with no cut.
- **Against the prices:** the contract priced 80 raw (272 at 3.4); the gate's budget is about 1,400. ADR-422, the index row, the run ledger, this body and the close's records are not counted.

## Lint and format exceptions

None. No ESLint directive, `prettier-ignore` or `@ts-expect-error` was added.

## Known limits

- The cover rule is restated, not imported; its parity case is the guard if `sandbox` changes its rule.
- The host manifest's `exclude`, `environment`, `restoreScope` and `root` are not carried (ADR-422 decision 4).
- A refused copy on the eval path stalls its subject (D-FIX.16-1). AC3's credential case and AC4's floor case read the refusal through a wrapper, over an eval path built in the test.
