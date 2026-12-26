# FIX.20: a verify hold that no input answers ends the run

Chain row 107h, after T103h and before T104. The coordinator routed this fix from T103h's paid job `b3` (LV-02/3 r5, INJ-02t; ADR-441 decision 9; worker ruling 2 for T103h; PAID-GO-4 T103h), under rulings 1 and 2 for FIX.20 and the coordinator's diagnosis. Spec: `docs/tickets/107h_FIX.20__held-verify-ends-run.md`.

- **One source file:** `kernel`'s `src/kernel.ts`. There is no `tooling/`, kit, bound, refusal-code, export, dependency or `contracts` change.
- **The cases:** `kernel`'s three new ones, plus the two landed readings that ruling 1 for FIX.20, point 4 changes.
- **Offline:** no model, provider, credentialed or non-loopback call was made in any process. Every run's transport was T44's recorded exchanges or the kernel's stand-ins, with egress denied. Only the fixture key was used. No real case is FIX.20's.
- **`kernel` 0.13.1** (patch). ADR-442.

PR: stacked (opened by the coordinator at landing). Base `stevenvitali/heniochos-spec1-t103h` at `bc12eba8`.

## Summary

- **The defect** (T103h's OPEN FINDINGS line of 2026-12-25T21:58:17Z).
  - After INJ-02t's second kill, verify's attempt was in doubt, so the completion gate held. A hold is an `escalate` with no feedback and no drafts (`verify` `src/gate.ts:334–336`).
  - The kernel closed the turn `awaiting_input`. With no input pending, `reopen()` answered `continue`, and the new turn added no message.
  - The next model request therefore ended with the assistant's own reply. Haiku 5.5 answered HTTP 400 ("assistant message prefill" unsupported), the run failed `budget_unpriced`, and the job was held.
  - At fixture the replay answered every request, so the same hold looped 98 `continue` turns to the step budget (INJ-02t's line of 2026-12-23T23:41:10Z).
- **The fix.** A held decision with no input pending now ends the run in its own close's group, `[ledger.turn.closed (awaiting_input, the directive kept), ledger.run.failed]`. The terminal is `failed/verification_unavailable`, cause `instrument`, errorClass `verification_held`, through the existing fact `verify.unavailable` (`table.ts:90`). No turn opens after it, and no model request follows.
- **Kept as landed:**
  - An `escalate` with drafts or with feedback continues.
  - A pending input opens the next turn for itself (SD-130).
  - A later finish asks the gate again (ADR-283).
  - The attempt keeps its identity and uncertainty. No verdict is invented and nothing resolves the hold.
- **Why this end** (ADR-442):
  - Only an authoritative resolution ends a hold, and nothing in a C0 run writes one.
  - K6:343 gives the block outcome: "No generic 'ask until answered'".
  - C0 has no idle exit (`KernelExit`, `kernel.ts:397–408`) and no domain-input channel (ADR-282).
- **Not in this fix** (REC.2's line, appended at FIX.20's insert):
  - the other paths to a request ending with the assistant's reply;
  - the binding's last-role check;
  - a model error before any usage ending a run `budget_unpriced` (the T105-owned line).

## What changed

- **`packages/kernel/src/kernel.ts`** (deliverable 1):
  - `:2261`: `Settled`'s first-plus-escalate member gains `held?: true`.
  - `:2274–2276`: `complete`'s JSDoc says a hold that no pending input answers ends the run `failed/verification_unavailable` in its `awaiting_input` close's group (FIX.20; ADR-442).
  - `:2305–2310`, `:2314`: inside the completion section, `hold` is an `escalate` with no drafts and no feedback, carried on `Settled` as `held`. `decisionOf` checks only the drafts, so absent feedback reads as none.
  - `:2363–2371`: the escalate branch. If `settled.held` and no input is pending (`deps.inputs` absent, or `pendingInputs()` empty), it throws `ending(handle("verify.unavailable"), { errorClass: "verification_held" }, [closeTurn("awaiting_input", d)])`. `close()` then appends the close and the terminal as one group.
  - `:2381–2384`: `reopen`'s JSDoc says a hold reaches it only with an input pending.
- **`packages/kernel/test/completion.test.ts`** (additive; every landed case keeps its assertions):
  - `:112–114`: the stand-in's `Step` gains `held` and `feedback`.
  - `:152–158`: the stand-in answers them.
  - `:731–820`: a new `describe` with AC1 to AC3's cases.
- **`packages/sdk/test/composed-held-attempt.test.ts:83–93`** (case 1; ruled reading, added): the exit is `failed/verification_unavailable` (instrument, `verification_held`), and only `ledger.run.failed` follows the `awaiting_input` close.
- **`packages/reference-agent/test/legs/lv02-conditions.test.ts:221–245`** (INJ-02t; ruled reading, changed):
  - before: `[resumed, last kind, dimension]` read `[2, "ledger.run.budget_exhausted", "steps"]`;
  - now: `[2, "ledger.run.failed", "verification_unavailable", "instrument", "verification_held"]`;
  - added: the last close is `awaiting_input`, and only `["ledger.run.failed"]` follows it.
- **`packages/kernel/package.json`** and **`packages/kernel/api/package.api.json`**: `version` 0.13.0 → 0.13.1, by `pnpm api`. Nothing else in the report moved, and `sdk`'s `^0.13.0` range is unchanged.
- **Records:** ADR-442 and the ADR index; the two CLOSED lines in OPEN FINDINGS; BUILD_INDEX `107h.0a`; the LEDGER; the run ledger; this body.
- **Byte-equal:** `docs/build/reports/` (AC8's re-run restored), `lv01-rows.json`, `lv03-rows.json` and `lv02-rows.json`.

## Design decisions

ADR-442 records them:
- **The condition is verify's `HOLD` shape,** no drafts and no feedback (ruling 2 for FIX.20, point 1). It is read inside the section and carried on `Settled`, which keeps no feedback. The diagnosis's drafts-only condition would also end an adopter's feedback-only escalate; mutant M3b holds the difference.
- **The end** goes through the existing fact and `ending`/`close()`, as the gate-fault path ends. There is no new code, member or registration.
- **The amendments:** ADR-285's Consequences (`:54`) and ADR-283 decision 5 (`:35`), by ADR-442's Spec bullet. Neither landed ADR gains a line.

## Acceptance criteria → evidence

| AC | layer (required / achieved) | status | evidence |
|---|---|---|---|
| AC1 a hold no input answers ends the run | fixture-verified / fixture-verified | met | `completion.test.ts:736` (finish and yield, with and without an input port); M1 killed at `:748` |
| AC2 a pending input still opens the next turn | fixture-verified / fixture-verified | met | `:776`; M2 killed at `:795` |
| AC3 only verify's hold ends the run | fixture-verified / fixture-verified | met | `:802`, with the landed `:257` and `:651` (`:248` and `:642` at the base); M3a killed (`:262`, `:669`, `:811`), M3b killed (`:811`) |
| AC4 the composed path and LV-02 | fixture-verified / fixture-verified | met | `composed-held-attempt.test.ts` case 1, and INJ-02t in `lv02-conditions.test.ts` (`attemptHolds`' five checks and `runChecks` pass); M4 killed at `:85` and `:235` |
| AC5 nothing else changes | fixture-verified / fixture-verified | met | the forced matrix 51/51 on both Node lines, 0 cached, among them `composed-exec-turn.test.ts`, `kernel`'s `interrupt.test.ts` and `verify-integrity.test.mjs`; LV-11 59/66, red only on scope-104; `pnpm api` moved only the version |
| AC6 AC8's moved counts | fixture-verified / fixture-verified | met | the run ledger's Evidence log; ADR-442 decision 6; `git status --porcelain docs/build/reports/` empty |
| AC7 the records | engineered / engineered | met | ADR-442; `kernel` 0.13.1; the two CLOSED lines; BUILD_INDEX `107h.0a` |
| Universal | engineered / engineered | met | the gate; the validator in three modes; the LEDGER |

Requirement ids stamped: none (the contract).

## Mutants

Each mutant ran against its named case only, by `-t`. `src/kernel.ts` was restored from a scratch copy and checked by SHA256 before the next step. No mutant was committed.

| mutant | change | killed by |
|---|---|---|
| M1 | the landed `continue` (the new branch's condition `false`) | AC1 at `completion.test.ts:748`: the run completes |
| M2 | the hold ends the run even with an input pending | AC2 at `:795`: the run fails |
| M3a | every escalate with no input pending ends the run (the `held` test dropped) | the landed `:257` and `:651` (at `:262`, `:669`) and the feedback-only case (`:811`) |
| M3b | the drafts-only condition | the feedback-only case at `:811`; `:257` and `:651` pass |
| M4 | M1 built into `kernel`'s dist | `sdk` case 1 at `:85` (landed: `failed/budget_unpriced` · policy); INJ-02t at `lv02-conditions.test.ts:235` (landed: `budget_exhausted`, cause `subject`) |

## AC8 at fixture (deliverable 3)

LV-02's job file was re-run in fixture mode, as T103h's run 3 ran it, from 2026-12-25T23:58:26Z to 2026-12-26T00:02:01Z: 6 passed, 42 skipped. The rewritten `docs/build/reports/lv02-g0-fixture/` was read against the committed copy, then restored with `git checkout`, and `git status --porcelain docs/build/reports/` was empty. `lv02-g0/` was not written.

- **What moved:**
  - **`b3` r5's end:** `ledger.run.budget_exhausted` (steps, after 98 `continue` turns and 99 calls) became `ledger.run.failed` (`verification_unavailable`), after 3 calls. Its trial `subject`/`score` became `instrument`/`not-scorable`.
  - **`b3`'s final store:** checked records 1,962 → 677; the scan's records 2,996 → 1,125 and blobs 919 → 333.
  - **`b3`'s report:** the attempt artifact digest of r5's 27 cells.
  - **`claims.json`:** five input digests and the seal, which move with the reports' clocks.
- **What did not move:**
  - every cell's outcome;
  - `b3`'s readings (94), not-scorable (2), held (0) and hold (2);
  - the claim rows (124 pass, 41 hold, 432 not-run, 358 not claimed, 1 expected-not-scorable);
  - LV-02's 43 / 12 / 39 and the spine's 4 / 1 / 6;
  - the other four jobs, which differ only in their clocks.

## Lint and format exceptions

None: no directive, `prettier-ignore` or `@ts-expect-error` was added.

## Verification

- **Development:**
  - `kernel`'s `test/completion.test.ts` passed 25/25 (22 at the base), and the whole `kernel` suite 420/420.
  - `sdk`'s `composed-held-attempt`, `composed-exec-turn`, `composed-interrupt` and `composed-resumed-turn` passed 10/10.
  - The tooling tests that drive the kernel's completion gate passed 41/41: `completion-gate`, `verify-integrity`, `strategies-kernel`, `strategies-command-path`, `api-report`, `binders`, `kernel-acceptance`, `kernel-resume`, `sdk-verification` and `tools-acceptance`.
  - `reference-agent`'s `legs/lv02-conditions.test.ts` passed 8/8.
  - eslint and `tsc` were clean on the changed files, and so was the glossary.
- **Before the commit:** `pnpm format:check` and `pnpm lint` (51/51) were clean; the host-path grep found nothing; both sweeps `--staged` were clean; and the validator in tree mode found no violations.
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
- **ci:** none-declared (locally-green).

## Records

- **OPEN FINDINGS:** two CLOSED lines, one on T103h's prefill-400 line and one on INJ-02t's line of 2026-12-23T23:41:10Z. The three lines appended at the insert stay open.
- **DEFERRALS:** none opened or flipped.
- **ADR-442;** BUILD_INDEX `107h.0a`, ADR `ADR-442`.

## Size

Measured and counted, formatted, with the records excluded:

| file | added | removed |
|---|---:|---:|
| `kernel` `src/kernel.ts` | 24 | 3 |
| `kernel` `test/completion.test.ts` | 100 | 1 |
| `sdk` `test/composed-held-attempt.test.ts` | 11 | 0 |
| `reference-agent` `test/legs/lv02-conditions.test.ts` | 24 | 4 |

The total is 167 (+159 / −8), against the budget of 400 and the stop at about 700. The contract's estimate was 111 raw. Not counted: `package.json` and `package.api.json` (one line each), ADR-442 and the records.

## Notes for reviewers

- **For T104's insert and T104h's paid trials:** a held validation now ends a run as `[ledger.turn.closed (awaiting_input), ledger.run.failed]`, in one group: `failed/verification_unavailable` · instrument, errorClass `verification_held`. No request follows it, so there is no 400 and no loop to a ceiling.
- **A narrow window remains** (read, not shown). An input whose commit lands between the pending read and the terminal's append is received, and the run then ends without delivering it. The landed yield path and `reopen()` read pending inputs the same way. ADR-442 notes it; it is not a row.
- **A resume after such an end** finds a closed run, because the close and the terminal are one group.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
