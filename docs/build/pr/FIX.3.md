# FIX.3 — Slot release and typed refusals

- **Spec:** `docs/tickets/096c_FIX.3__slot-release-and-typed-refusals.md` (SHA256 `e5d37410…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-3`, base `stevenvitali/heniochos-spec1-t95c` at `d9c670f5` (FIX.3's insert, on T95c's close `75966c35`). PR stacked (opened by the coordinator at landing).
- **Commits:**
  - the change (`fix(sdk): release the composed engine's slot and broker on every claiming path, and answer refused builds typed (FIX.3, ADR-374)`, `2f658731`): `sdk`'s three `src` files, the new test file, `sdk` 0.17.4 with its package report, ADR-374 and the ADR index;
  - then the close (`docs(build): close FIX.3`): the run ledger, this body, DEFERRALS, BUILD_INDEX and LEDGER.
- **ADR:** ADR-374 records the three constructions' refusals answered as `buildRun`'s `err`, the slot, the broker, the lease and the held handle released on every way out before `keep`, the answer after a throw kept, and what it leaves as D-FIX.3-1's readings. It refines ADR-311 (decisions 3, 5, 12, 13), ADR-305 decision 13, ADR-339 decision 7, ADR-363's order and ADR-371 (decisions 1 and 9), and amends none.
- **Requirement ids, each stamped as a part** (the owners' rows stay T2's, T77's and T85's):
  - **REQ-DX-126** (spec :4480): a composed start's or resume's request that a construction refuses (no test command for a plan with a validator, a definition and config that do not match, a config outside its schema) is answered as a value of the operation's `Result`, never thrown past `startRun`, `resumeRun` or `cancelRun`. The constructions themselves still throw, as construction refusals (ADR-374 decision 1);
  - **REQ-POS-316** (:3057): such a `runs/start`, `runs/resume`, `runs/unpark` or parked `runs/cancel` answers `refused-before-mutation` (F7's held answer `unavailable`), appending nothing, where it answered `outcome-unknown`; a throw keeps `outcome-unknown`, and nothing retries it (ADR-374 decisions 1 and 6);
  - **REQ-PLAT-323** (:4687): the engine's bounded run limit (the admitted `activeRuns`, at most one composed run) is held only by a live run. A start, resume or parked cancel that refuses or throws before its handle is kept frees its slot and its broker, so the bound never narrows silently to none (ADR-374 decisions 2 to 5).
  - **Bound, not stamped:** REQ-DX-127 (:4481), read only: every error that propagates is the one thrown.

## Summary

A throw on the composed engine's launch, resume or parked-cancel path after it claimed its one live-run slot left the slot claimed and the run's broker open, so that engine refused every later start and resume `run_limit_reached`; a coding start without `verification` was one such throw. Now a request the build refuses is answered typed, and every throw frees what its path took.

- **Typed refusals at the source** (`composed-run.ts`). An internal `constructed(construct)` answers a thrown `RefusedError` as `buildRun`'s `err`, as thrown (code, reason, path), and rethrows anything else. It wraps the early test-command binding, `definitionComponents` in the assembly and `bindCodingTask`. The landed `err` paths then close the broker and release the slot, and the Session answers `refused-before-mutation` with nothing appended.
- **The slot** (`composed-engine.ts`). An internal `releasedOnThrow(release, build)` covers `launch` and `taking` from the claim to the build's answer, with `keep` outside it; `cancelled` releases in a `finally`.
- **The broker.** An internal `closedOnThrow(broker, build)` (`composed-run.ts`, used by `composed-resume.ts`) abandons and closes the broker on a throw and rethrows the error thrown: around `startRun`'s `buildRun`, `resumedBuild` from the connect through `buildRun`'s return (the run authority and `takenAccount` included), and `cancelRun`'s `built.cancel`.
- **The parked cancel's lease.** `cancelParked` releases the taken lease through `closed` on a throw `answered` rethrows; `answered` is unchanged.
- **The held handle.** The host's `hold` drops a handle whose exit rejects, `lateHandle`'s `done` carries a handler, and `wake`'s exit hint is `then(done, done)`. The late handle's exit still rejects, so the kernel still answers `handler_fault`.
- **Unchanged:** the kernel's `outcome-unknown` (`handler_fault`) after a throw; `refuse`, `fillerOf`, `definitionComponents`, `bindCodingTask` and `createTestCommand` with their throws and tests; every other package; every `sdk` export.

## Deviations

None. Every deliverable is built as the contract gives it, and no coordinator ruling moved one; the named cut (deliverable 4, AC6's second cancel and M4) was not taken. The points the contract left to the worker are recorded in ADR-374: the helpers `constructed`, `releasedOnThrow` and `closedOnThrow`, with a `finally` in `cancelled`; the schema leg's field `minExecuted: 0`, which the command's schema bounds at 1; the new file's fixtures; and AC6's seam, the host identity's `authorize` for the recovery operation's own `runs.cancel`, which the recovery operation does not answer typed, so no other seam was needed. `build-trace.py record` was not run, as at every earlier ticket in this build: it reads the session transcripts and task records the START keeps this run from reading.

## The landed assertions this change touches

None changes (AC8). Each file that reads the changed paths passes unchanged over `sdk` 0.17.4:
- **`sdk`:** `test/digests.test.ts:205–217` and `test/verification.test.ts:105–127` (the pure constructions' throws); `test/composed-engine.test.ts`' one-live-run case (:133–156); `test/engine-resume.test.ts`, `test/engine-held-answer.test.ts` (the parked cancel, F7), `test/engine-disclosure.test.ts` and `test/engine-export.test.ts` (the resume's order); `test/composed-refused-fingerprints.test.ts`; and every other `sdk` case: 531 landed and 11 new, 542/542.
- **`reference-agent`:** `test/resume.test.ts`, the composed world's flows, T95b's onboarding and views, and T95c's packed and release cases: 83/83.
- **The real kits:** `tooling/test/sdk-composed-containment.test.mjs` (`resumeComposedRun` on real `sandbox-exec`) and `tooling/test/sdk-composed-macos.test.mjs` (`startComposedRun`), in the forced matrix's tooling leg.

`engine-support.ts` and `composed-support.ts` are unchanged: no additive option.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | the engine leg: `refused-before-mutation`, `config_invalid` at `["fillers","validator"]`, `runsOf` unchanged, then a verified run completes; the public entry: `{ ok: false }` with the same refusal, `k.brokers[0].fingerprints([])` answers `egress_unavailable`, no event appended |
| AC2 | fixture-verified | the conversation leg at `["definition","verify","stopOn"]`; the schema leg (`minExecuted: 0`) at `["config","minExecuted"]`; the resume leg at `["fillers","validator"]` with the run's records unchanged; each then completes a verified run |
| AC3 | fixture-verified | the inputs leg (a throwing `verification` getter) and the tariff leg each answer `outcome-unknown`, `handler_fault`, with `runsOf` unchanged, then complete a verified run; `startComposedRun` rejects with the tariff's own error object and the broker answers `egress_unavailable` |
| AC4 | fixture-verified | the resume answers `handler_fault`, records unchanged; then a verified run completes, the parked cancel answers `success` with `ledger.run.resumed` and `ledger.run.cancelled` on the evicted run, and `drain(LATER)` reads `completed: true`; the file's run reports no unhandled rejection |
| AC5 | fixture-verified | the parked cancel answers `handler_fault`, records unchanged; then a verified run completes and a second cancel answers `success`, its last record `ledger.run.cancelled` |
| AC6 | fixture-verified | the world's `asked` reads `["runs/cancel", "runs.cancel"]`; armed, the cancel answers `handler_fault`, the stream gaining `ledger.run.resumed` and no `ledger.run.cancelled`; disarmed, a verified run completes and the second cancel answers `success`, its first record `ledger.run.resumed` with `reason: "released"` and its last `ledger.run.cancelled` |
| AC7 | fixture-verified | the thirteen mutants below, each failing its named cases |
| AC8 | fixture-verified | the landed files above, each passing unchanged; no secret; the host-safety facts below |
| AC9 | fixture-verified | § Verification |
| AC10 | engineered | ADR-374 |
| AC11 | engineered | D-T95a.1-2's close note (stay-open form) and D-FIX.3-1, in the close commit |

## Mutants

Each was applied to `sdk`'s `src` alone, `sdk`'s `dist` rebuilt (`tsc -p tsconfig.build.json`), the new file run with a `-t` filter naming its cases (HOME a scratch root), and the source restored byte-exact, its SHA256 checked, before the next; `dist` was rebuilt after the last. None is committed. They ran at 2026-12-10T09:13:01Z to 09:13:55Z, before the final gate.

| mutant | diff | failing cases | the failure |
|---|---|---|---|
| M1a | the early binding's `constructed(…)` replaced by a plain `ok(f())` | AC2 schema | `outcome-unknown` where `refused-before-mutation` |
| M1b | the assembly's `constructed(…)` the same | AC1 engine, AC1 entry, AC2 resume | `outcome-unknown`; the entry rejects |
| M1c | the task's `constructed(…)` the same | AC2 conversation | `outcome-unknown` |
| M2a | `launch`'s `releasedOnThrow` given a no-op release | AC3 inputs, AC3 tariff | the next start `run_limit_reached` |
| M2b | `taking`'s the same | AC4 | the next start `run_limit_reached` |
| M2c | `cancelled`'s `finally` emptied, the release after the answer only | AC5, AC6 | the next start `run_limit_reached` |
| M3a | `startRun`'s `closedOnThrow` replaced by a plain call | AC3 tariff, AC3 entry | the next start `config_invalid` (the open broker); the entry's broker still serves |
| M3b | `resumedBuild`'s the same | AC4, AC5 | the next start `config_invalid` |
| M3c | `cancelRun`'s the same | AC6 | the next start `config_invalid` |
| M4 | `cancelParked`'s `catch` without its `closed(taken.lease)` | AC6 | the second takeover reads `lease_expired` where `released` |
| M5a | `hold`'s `then(drop, drop)` back to `then(drop)` | AC4 | the parked cancel answers `outcome-unknown` (the driven cancel), with 2 unhandled rejections; a probe copy with soft checks also showed `drain` answering `completed: false` |
| M5b | `lateHandle`'s `done.catch(…)` removed | AC4's file | the case passes; the run reports 1 unhandled rejection (the tariff's fault through `buildRun`, `composed-resume.ts`), so vitest exits 1 |
| M5c | `wake`'s `then(done, done)` back to `then(done)` | AC4's file | the same: 1 unhandled rejection, exit 1 |

## Host safety

- **No network:** the new file imports `./no-network.js` first. No run reached a non-loopback address.
- **No provider call:** the runs use `composed-support.ts`' fixture backend and scripted exchanges with fake credentials only. No real `sandbox-exec` ran in my development runs; the real kits ran only in the gate's matrix, as landed.
- **Isolation:** each case runs on `engineWorld`'s or `composed()`'s per-test temporary root, and nothing reads the real home. Every test, mutant and gate run of mine set `HOME` and `TMPDIR` to scratch. No wall-clock sleep: every wait is `terminalOf`'s, `until`'s or the engine's own.
- **Processes:** only my own, each ended; no Docker, no account, no publication.

## Deferrals

- **Met, staying OPEN:** D-T95a.1-2. AC1 to AC6 meet each of its clauses, and ADR-374 names what it leaves. The row already held 2026-12-10, so its note carries the full stamp and the stay-open form, and the coordinator flips it on a later date.
- **Opened (kind D, REC.2):** D-FIX.3-1, ADR-374's readings (1) to (5). No reading (6): the named cut was not taken.
- **Untouched:** D-T95-1 and D-T93a-2.

## Versions

`@heniochos/sdk` moves from 0.17.3 to 0.17.4, a patch, and stays private. `pnpm api` moves only `api/package.api.json`'s version line; `api/index.api.json` is unchanged, since `startComposedRun`'s doc comment was not extended. `pnpm semver` passes. `reference-agent`'s peer range `^0.17.0` holds 0.17.4, so it does not move (ADR-340 decision 11), nor does its `workspace:*` dev edge. `pnpm-lock.yaml` is unmoved, and no other package moves. No `@heniochos` package has been published.

## Verification

The final gate ran once, whole, on the tree committed as `2f658731`, from 2026-12-10T09:18:23Z to 09:43:45Z, with no rerun, no disk wait and no interruption. Before it, `sdk`'s suite (542/542) and `reference-agent`'s (83/83) passed over the patched `sdk`, and the new file passed 11/11 at its first run.

| command | result |
|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 50/50, none cached |
| `TURBO_FORCE=true pnpm test:matrix` | 51/51 on v24.22.2 (6 m 20.2 s) and v26.13.0 (8 m 29.9 s); tooling 712, `sdk` 542 and `reference-agent` 83 on each line |
| `pnpm lv11` | 59/66 pass, 6 not-run, as at the base; the one red is `scope-104` `corpus-not-supplied` (expected); `scope-107`, plat-410 and krn-224 pass |
| `pnpm format:check` | exit 0 |
| `TURBO_FORCE=true pnpm lint` | 51/51, none cached |
| `pnpm api` | only `sdk`'s `package.api.json` version line moves |
| `pnpm semver` | pass |
| `pnpm registry:check` | no drift |
| `pnpm schemas:check` | no drift |

The watched suites (v24, then v26):
- **`sdk`:** 238.9 and 366.4 s; `engine-claim-release.test.ts` 10.7 and 19.1 s.
- **`reference-agent`:** 34.2 and 51.7 s; `packed.test.ts` 11.3 and 28.0 s; `resume.test.ts` 32.4 and 46.9 s.
- **`composed-secret-use`:** 9.1 and 16.6 s; its first case 1,551 and 4,400 ms, its per-answer 2 s decider bound holding.
- **`ledger`:** `append.test.ts:94` 10.5 and 9.8 s.
- **Kits:** krn-221's conformance-kits case 123.4 and 151.1 s (600 s bound); the context kit's shards 15.5 and 13.4 s, 9.6 and 9.5 s, 9.1 and 18.0 s.
- **The composition census:** 10/10, 63.9 and 88.1 s, no entry added.
- **The real kits:** `sdk-composed-containment.test.mjs` 16/16 (35.6 and 55.1 s), no signal death, its intermittent :909 case passing in 1,275 and 1,151 ms; `sdk-composed-macos.test.mjs` 3/3.
- **The package-reading tooling checks:** `adoption-graph` 33.8 and 32.1 s, `package-rules` 4.0 and 4.5 s, `reference-agent-graph` 2.5 and 2.5 s, `licence` 10.3 and 16.0 s, `api-report` 52.2 and 79.6 s, and `contracts-peers`, `engine-surfaces`, `glossary` and `front-door` each under 1 s.

The load ran from about 9 to 15 (a 5-minute average of 21.5 at the matrix's end), and swap from 6.28 of 7.17 GB to 6.95 of 8.19 GB. Disk stayed at 20 to 21 GiB free. Six `TimeoutOverflowWarning` lines appeared on each line, as at the base. Both sweeps were clean on each staged commit. `ci: none-declared (locally-green)`.

## Size

Hand-written lines, added plus removed by `git diff --numstat` against `d9c670f5`, never multiplied:

| deliverable | files | lines |
|---|---|---|
| 1, the typed refusals | `composed-run.ts`: `constructed` 15, the binding 30, the assembly 12, the task 14 | 71 |
| 2, the slot | `composed-engine.ts`: `releasedOnThrow` 13, `taking` 21, `cancelled` 14, `launch` 49 | 97 |
| 3, the broker | `composed-run.ts`: `closedOnThrow` 13, `startRun` 4; `composed-resume.ts` 153 (`git diff -w` +7/−2: `resumedBuild`'s post-connect region re-indented) | 170 |
| 4, the lease | `composed-run.ts`: `cancelParked` 7 | 7 |
| 5, the held handle | `composed-engine.ts`: `hold` 4, `done` 8, `wake` 2 | 14 |
| 6, the cases | `test/engine-claim-release.test.ts` 303 | 303 |
| 8, the version | `package.json` 2 | 2 |
| **in all** | | **664** |

The checkpoint, after deliverables 1 to 5, read 359 (133 under `git diff -w`), under the stop at about 618, so the work went on. The whole is 664 against the 1,150 budget, read at up to about 2,012. Besides these: the package report's version line (2), ADR-374 (77) and its index row (1).

## Lint and format exceptions

None. No `eslint-disable` directive or `prettier-ignore` comment was added, and no style configuration was touched.

## Known limits

- **The answer after a throw** stays `outcome-unknown`, `handler_fault`, even where nothing was appended. That is the kernel's answer, kept by design (ADR-374 decision 6), and D-FIX.3-1's reading (1) for REC.2.
- **The broker's catch ends at `buildRun`'s return.** A throw in `kernel.start`, `kernel.resume`, `kernel.unpark`, `interrupts` or `closingWith` still frees the slot, but its broker is not covered (reading (2)); the census found no such throw.
- **The cases cover the start, the resume and the parked cancel.** F7's held answer and the start-up sweep share the resume's `taking` and the landed `err` paths, and are read from code, not given a case of their own (ADR-374 decision 1).
- **A run whose build the host's own inputs refuse** is refused typed on every resume or parked cancel, so it stays suspended and listed until the host supplies what the build needs (reading (4)).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
