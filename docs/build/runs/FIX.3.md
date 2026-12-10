# Run ledger: FIX.3, slot release and typed refusals

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-10T09:02:07Z (the clock at the branch's creation)
- Closed: 2026-12-10T09:46:15Z
- Spec: docs/tickets/096c_FIX.3__slot-release-and-typed-refusals.md (SHA256 e5d37410…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t95c at d9c670f568fb15bfe6c97e3167d897913ffcdf51 (FIX.3's insert on T95c's close 75966c35)
- Branch: stevenvitali/heniochos-spec1-fix-3; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-10-FIX.3-worker-start.txt` (SHA256 7654c3d1…), worker prompt a65c9a4f…, chain notes 239e5ad5…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract; spec 116c9cc4…; package-graph.csv 2213cb9f…; the insert's notes 7a2b467e…; the ledger lines f2866c62…; rulings 1 (b2874c5d…) and 2 (180302dd…) for FIX.3; ruling 1 for T95c (a83322be…, point 4).

## Status

- 2026-12-10T09:02:07Z: branch made from d9c670f5, clean. Load 5.9 to 8.6, disk 20 GiB free, swap 6.36 of 7.17 GB in use.
- 2026-12-10T09:46:15Z: closed, done at fixture-verified: the change `2f658731`, then the close; D-T95a.1-2 met and OPEN for the coordinator's flip; D-FIX.3-1 opened.

## Deferrals read

`awk` over `docs/tickets/DEFERRALS.md` names one OPEN row with FIX.3, read in full with both notes:
- **D-T95a.1-2** (kind F, this ticket's). Its clauses: a coding start without `verification` answered with a typed refusal and nothing appended (deliverable 1; AC1); a throw on the launch, the resume or the parked cancel after the claim releasing the slot and closing any broker it connected, so the same engine then starts a run (deliverables 2 and 3; AC3 to AC5); the insert note adds the parked cancel's taken lease and the resume's held handle (deliverables 4 and 5; AC4, AC6); "or its ADR names what it leaves and why" (ADR-374 decision 7, D-FIX.3-1). Every clause is this ticket's. The row holds 2026-12-10 (opened 05:11:33Z, insert note 08:55:33Z), so a close on 2026-12-10 takes the full stamp and the stay-open form of § 5.3, and the coordinator flips it.

## Requirements

- **D1, typed construction refusals (form (a)):** in `buildRun`, the early test-command binding, `definitionComponents` in the assembly and `bindCodingTask` each answer a thrown `RefusedError` as the build's `err`, as thrown; any other throw propagates; the pure constructions unchanged; the census's assembly not built.
- **D2, the slot (form (b)):** in `launch`, `taking` and `cancelled`, from the claim to the `keep` (or the parked cancel's answer), a throw releases the slot before it propagates; the release idempotent; `keep` outside it.
- **D3, the broker (form (b)):** a throw after the connect abandons and closes the broker, then propagates: `startRun` around `buildRun`; `resumedBuild` from after the connect through `buildRun` (the run authority, `takenAccount`); `cancelRun` around `built.cancel`.
- **D4, the lease:** `cancelParked` releases the taken lease through `closed` on a throw `answered` rethrows with `taken` set; `answered` unchanged.
- **D5, the held handle:** the host's `hold` drops a handle whose exit rejects; `lateHandle`'s `done` carries a handler; `wake`'s exit hint takes `then(done, done)`; the late handle's `exit` still rejects, so the kernel still answers `handler_fault`.
- **D6, the cases:** AC1 to AC6 in one new file, `packages/sdk/test/engine-claim-release.test.ts`, `./no-network.js` first, no `TESTS` entry.
- **D7, the mutants:** M1a to M5c, run, never committed.
- **D8, versions and records:** `sdk` 0.17.3 → 0.17.4; D-T95a.1-2's close note; D-FIX.3-1 opened (kind D, REC.2); ADR-374.
- **Out of scope, confirmed not built:** the answer after a throw (kept `handler_fault`); `kernel`, `contracts`, `effects`, `authority`, `egress`, `reference-agent`; the pure constructions; a throw after `buildRun` returns; the resumed drive's `answered`; the sweep's stop; the kernel's `settle`; the parked cancel's typed `append_refused`; the slot's visibility.

## Acceptance criteria

AC1 a coding start without `verification` (fixture-verified); AC2 the other refused constructions (fixture-verified); AC3 a throw on the launch (fixture-verified); AC4 a throw on the resume (fixture-verified); AC5 a throw on the parked cancel before its takeover (fixture-verified); AC6 after its takeover (fixture-verified); AC7 the mutants (fixture-verified); AC8 no landed assertion changes (fixture-verified); AC9 the gate (fixture-verified); AC10 ADR-374 (engineered); AC11 the records (engineered); the universal phase-gate AC.

## Plan

- **`composed-run.ts`:** `constructed(construct)`, internal, answers a `RefusedError` as `err(e.refusal)` and rethrows anything else; used at the three constructions. `closedOnThrow(broker, build)`, exported to `composed-resume.ts` only (not from `index.ts`), abandons and closes the broker on a throw and rethrows the error thrown (a close that also fails does not replace it); used in `startRun`. `cancelParked` gains a `catch` that releases the taken lease through `closed`.
- **`composed-resume.ts`:** `resumedBuild`'s post-connect region inside `closedOnThrow`; `cancelRun`'s `built.cancel` inside it.
- **`composed-engine.ts`:** `releasedOnThrow(release, build)`, internal, used in `launch` and `taking` with `keep` outside it; `cancelled` releases in a `finally`; `hold` drops a rejecting handle; `lateHandle`'s `done` gets a `catch`; `wake`'s hint `then(done, done)`.
- **Points left to the worker:** the helpers' names and forms (above); the release's form (a helper with a catch in `launch` and `taking`; a `finally` in `cancelled`, which releases after every answer); the schema leg's field, `minExecuted: 0` (the schema's minimum is 1); fixture names in the new file; AC6's seam is the identity's `authorize` for `runs.cancel`, if the recovery operation does not answer it typed.

## Test matrix

| AC | case (in `engine-claim-release.test.ts`) | mutants |
|---|---|---|
| AC1 | coding start with `request` `{ verification: undefined }`; the public entry over `composed()` and `depsOf` | M1b |
| AC2 | conversation definition given `verification`; `minExecuted: 0`; a resume without `verification` | M1c; M1a; M1b |
| AC3 | a throwing getter on `request`; a throwing tariff; the public entry with a throwing tariff | M2a; M2a, M3a; M3a |
| AC4 | an evicted run's resume with a throwing tariff, then a start, the parked cancel and the drain | M2b, M3b, M5a, M5b, M5c |
| AC5 | an evicted run's parked cancel with a throwing tariff, then a start and a second cancel | M2c, M3b |
| AC6 | an evicted run's parked cancel with the identity throwing for `runs.cancel`, then a start and a second cancel read `released` | M2c, M3c, M4 |

## Progress

- 2026-12-10T09:08:21Z: deliverables 1 to 5 written in `src`; `sdk` typecheck and the three files' prettier and eslint clean; `sdk`'s `dist` rebuilt.
- **The checkpoint** (the contract's § Notes, "The worker's checkpoint"): `sdk`'s whole suite green over the `src` of deliverables 1 to 5, 531/531 in 149.8 s on v24 (09:08:28Z to 09:10:59Z; load 9.9, swap 6.35 of 7.17 GB). **Measured** (`git diff --numstat`, hand-written, never multiplied): `composed-engine.ts` +69/−42 (111), `composed-resume.ts` +79/−74 (153, of which `git diff -w` reads +7/−2: `resumedBuild`'s post-connect region is re-indented inside `closedOnThrow`), `composed-run.ts` +75/−20 (95): **359** (`git diff -w` reads 133), under the stop at about 618, so the work went on.
- 2026-12-10T09:12Z: the new file, 11 cases, all passing on its first run (10.0 s; HOME a scratch root). The glossary lint is clean.
- 2026-12-10T09:13:01Z to 09:13:55Z: the thirteen mutants, each applied to `src` alone, `sdk`'s `dist` rebuilt, run against its named cases only by a `-t` filter, and the source restored byte-exact (SHA256 checked) before the next; `dist` rebuilt after the last. Each failed its named cases (§ Evidence log). A probe copy of the file (scratch-made, in the worktree for one run and deleted) showed M5a's drain leg too.
- 2026-12-10T09:15Z: `sdk` 0.17.3 → 0.17.4; `pnpm api` wrote only `package.api.json`'s version line (`index.api.json` unchanged); `pnpm semver` passes; `tooling/test/api-report.test.mjs` 6/6.
- 2026-12-10T09:15:48Z to 09:18:05Z: over the patched `sdk` (0.17.4, `dist` rebuilt): `sdk`'s whole suite 144 files, 542/542 (531 landed and the new file's 11), 114.9 s, exit 0; `reference-agent`'s suite 14 files, 83/83, 21.7 s, exit 0 (load 8.1 to 12.6, swap 6.28 of 7.17 GB). The glossary lint, re-run with ADR-374 on disk, is clean over 9,403 lines in 592 items. `adr-index.sh docs/adr` (the mktemp shim first on PATH, TMPDIR in scratch) added ADR-374's one row to `docs/adr/README.md`.
- 2026-12-10T09:18:23Z: the final gate started on the final tree (no `src`, test, ADR or report edit after it; § Evidence log).
- **Self-review** (implement-spec Phase 3, the on-disk fallback, since this run spawns no agent): the whole `git diff -w` of the three `src` files, the new file and ADR-374 re-read from disk; `cancelParked`, `answered`, `finish` and `closed` (`composed-run.ts:1920–2072`) and `refusalOf` (`composed-engine.ts:186–189`) read beside it. Findings, none needing a change:
  - `taking` and `launch` now answer `buildOf`'s and `inputsOf`'s `err` through the landed `err(refusalOf(…))` path where each returned it directly. Both errors are `Refusal`s (`inputsOf` is typed `Result<LiveRunInputs, Refusal>`, and `taking` returned `built` as its own `Result<…, Refusal>`), and `refusalOf` is the identity on a non-array, so each answer is unchanged; the slot is released once, by the landed `err` release.
  - `cancelParked`'s new `catch` cannot release twice: for the parked cancel `admitted` stays false ("No recovery runs, so nothing is admitted"), so `closed` is `lease.release().catch(() => undefined)` only, which does not throw; `answered`'s `RefusedError` branch and `finish` release and return, never throw.
  - `closedOnThrow` swallows only the cleanup's own `close()` failure, so the error that propagates is the one thrown (REQ-DX-127); the landed `err` paths' `close()` are unchanged. It is exported from `composed-run.ts` for `composed-resume.ts`; `src/index.ts` does not re-export the module's internals, and `index.api.json` is unchanged.
  - The `keep` calls stay outside `releasedOnThrow`, so a kept run's slot is released only at its exit; `cancelled`'s `finally` releases after the answer as the landed line did, and on a throw.
  - `lateHandle`'s `exit` is unchanged and still rejects; only the derived `done` gains a handler, so a caller awaiting `done` still sees the rejection.
  - No directive or `prettier-ignore` is added; no `engine-support.ts` or `composed-support.ts` option.
- **The trace:** `build-trace.py record` is not run, as at every earlier ticket in this build: it reads the harness's session transcripts and task records, which the START keeps this run from reading.
- 2026-12-10T09:18:23Z to 09:43:45Z: the final gate on the final tree, whole, with no rerun, no disk wait and no interruption (§ Evidence log).
- 2026-12-10T09:44Z: both sweeps clean on the staged change; the change committed as `2f658731` (the three `src` files, the new file, `sdk` 0.17.4 and its package report, ADR-374 and its index row).
- 2026-12-10T09:44:30Z: `ci-boundary.sh --no-wait`: `ci: none-declared (locally-green)` (`docs/build/logs/ci-FIX.3.json`, which git ignores).
- 2026-12-10T09:44:39Z: the close records written: D-T95a.1-2's note in § 5.3's stay-open form at the full stamp, D-FIX.3-1 opened after D-T95c-1 with readings (1) to (5), BUILD_INDEX `96c.0a`, LEDGER's CURRENT STATE (`nextTicket` T96, `lastCompleted` FIX.3, `chainTip` this branch) and its PHASE LOG `done` line (1,639 bytes).

## Gap table

Rebuilt from a fresh read of the whole contract (399 lines, SHA256 `e5d37410…` re-checked), against § Requirements and § Acceptance criteria above: no extraction drift.

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 the early binding's `RefusedError` as `buildRun`'s `err`, as thrown | fixture-verified | fixture-verified | met | `composed-run.ts` `constructed` and the binding (`buildRun`); AC2 schema; M1a |
| D1 the assembly's (`definitionComponents`), skipped under the census | fixture-verified | fixture-verified | met | the `components` site; AC1 both legs, AC2 resume; M1b; `composition-census.test.mjs` 10/10 on both lines, krn-224 passes |
| D1 the task's (`bindCodingTask`) | fixture-verified | fixture-verified | met | the `tasked` site; AC2 conversation; M1c |
| D1 any other throw propagates; the pure constructions and their tests unchanged | fixture-verified | fixture-verified | met | `constructed` rethrows; AC3 entry rejects with the thrown object; `digests.test.ts`, `verification.test.ts` pass unchanged |
| D1 what follows: start, resume, parked cancel, F7, sweep answers through the landed `err` paths; `startComposedRun` and `resumeComposedRun` resolve a value | fixture-verified (start, resume, entry); engineered (F7, sweep, parked cancel's refusal) | as required | met | AC1, AC2; the landed paths unchanged (`git diff`), ADR-374 decision 1 |
| D2 the slot released on a throw in `launch`, `taking`, `cancelled`; `keep` outside; idempotent | fixture-verified | fixture-verified | met | `releasedOnThrow`; `cancelled`'s `finally`; AC3 to AC6; M2a to M2c; the one-live-run case passes unchanged |
| D3 the broker closed on a throw in `startRun`, `resumedBuild` (authority, `takenAccount`, `buildRun`), `cancelRun` | fixture-verified | fixture-verified | met | `closedOnThrow`; AC3 tariff and entry, AC4, AC5, AC6; M3a to M3c |
| D4 the parked cancel's taken lease released on a throw after its takeover; `answered` unchanged | fixture-verified | fixture-verified | met | `cancelParked`'s `catch`; AC6's `reason: "released"`; M4 (`lease_expired`) |
| D5 `hold` drops a rejecting handle; `done` handled; `wake` `then(done, done)`; `exit` still rejects | fixture-verified | fixture-verified | met | AC4 (cancel through the takeover, drain `completed: true`, no unhandled rejection); M5a to M5c |
| D6 the cases in one new file, `./no-network.js` first, no `TESTS` entry | fixture-verified | fixture-verified | met | `engine-claim-release.test.ts`, 11 cases; `live-safety.test.ts` passes unchanged |
| D7 the mutants, run, not committed | fixture-verified | fixture-verified | met | § Evidence log; `git status` clean of them |
| D8 `sdk` 0.17.4; the records; ADR-374 | engineered | engineered | met | `package.json`, `package.api.json`; DEFERRALS; ADR-374 |
| AC1 | fixture-verified | fixture-verified | met | both legs |
| AC2 | fixture-verified | fixture-verified | met | three legs, each then completing |
| AC3 | fixture-verified | fixture-verified | met | three legs |
| AC4 | fixture-verified | fixture-verified | met | resume, start, parked cancel, drain; no unhandled rejection (vitest exit 0) |
| AC5 | fixture-verified | fixture-verified | met | cancel, start, second cancel |
| AC6 | fixture-verified | fixture-verified | met | `asked` `["runs/cancel","runs.cancel"]`; armed and disarmed legs; `released` |
| AC7 | fixture-verified | fixture-verified | met | 13 mutants, each failing its named cases, each restored byte-exact |
| AC8 | fixture-verified | fixture-verified | met | every listed landed file passes unchanged in the forced matrix (`sdk` 542, `reference-agent` 83, tooling 712 with both real kits); no support option; fake credentials only; host safety as § Evidence log |
| AC9 | fixture-verified | fixture-verified | met | § Evidence log, the gate |
| AC10 | engineered | engineered | met | ADR-374: decisions 1 to 7, the cited ADRs, the consumers, the worker's points, the pre-release sentence |
| AC11 | engineered | engineered | met | D-T95a.1-2's stay-open note; D-FIX.3-1 |
| Universal AC | engineered | engineered | met | the gate; every behaviour with a killing mutant; ids stamped in the PR; ADR-374; BUILD_INDEX and LEDGER; the clauses below |
| Out of scope: the answer after a throw, `kernel`, `contracts`, `effects`, `authority`, `egress`, `reference-agent`, the pure constructions, a throw after `buildRun` returns, the resumed drive's `answered`, the sweep's stop, `settle`, the typed `append_refused`, the slot's visibility | — | — | not built | `git show --stat 2f658731` (only `sdk`, ADR-374 and its index row); ADR-374 decision 7, D-FIX.3-1 |
| Invariant: library of parts (no new graph edge, export or signature) | engineered | engineered | met | `index.api.json` unchanged; adoption-graph, package-rules, plat-410 pass |
| Invariant: enforced safety by default (each check with its failing case) | fixture-verified | fixture-verified | met | M1a to M5c |
| Invariant: one ledger identity (nothing appended by a refused start, resume or cancel before its takeover) | fixture-verified | fixture-verified | met | AC1 to AC5's `runsOf` and `recordsOf` checks |
| Invariant: secrets; live-first acceptance (no LV cell claimed); reserved strings as landed | engineered | engineered | met | fake credentials; no LV claim; the codes asserted as landed |
| Clause: Clock (BM-CLOCK-01) | engineered | engineered | met | every stamp from `date -u` at writing |
| Clause: CI (BM-CI-01) | engineered | engineered | met | `ci: none-declared (locally-green)` |
| Clause: Status layers (BM-STATUS-01) | engineered | engineered | met | each AC's layer above |
| Clause: Gate records (BM-GATE-05…09) | — | — | n-a | no gate in this ticket |
| Clause: Production (BM-PROD-01) | — | — | n-a | `Production mutations: none`; none made |
| Clause: Tests (BM-TEST-01) | engineered | engineered | met | no living-record pin; no landed assertion changed |
| Clause: Harness (BM-HARNESS-01) | engineered | engineered | met | this header; commits trailered |
| Clause: Records (BM-HIST-01) | engineered | engineered | met | appends only; `check-build-memory.sh . --staged` |
| Clause: Reporting (BM-DIGEST-01) | engineered | engineered | met | the layer named in each progress line and the return |
| Project rule 1: sweeps before every commit | engineered | engineered | met | both sweeps clean on each staged commit |
| Project rules 2 to 6: no push or merge, no hosted CI, no paid execution, no install, the harness | engineered | engineered | met | nothing pushed; no workflow file; no provider call; the lockfile unmoved; `claude-code/claude-opus-5-5/xhigh` |

## Evidence log

- **Mutants** (09:13:01Z to 09:13:55Z; load 13.3 to 15.5; swap 6.28 of 7.17 GB): each applied to `src` alone, `dist` rebuilt, the new file run with a `-t` filter naming its cases, the source restored and its SHA256 checked (`composed-run.ts` 5905f8d8…, `composed-engine.ts` 9e73d32d…, `composed-resume.ts` cf14b17c…), `dist` rebuilt after the last (exit 0).
  - M1a (the binding's conversion) fails AC2 schema: `outcome-unknown` where `refused-before-mutation`.
  - M1b (the assembly's) fails AC1 engine, AC1 entry and AC2 resume.
  - M1c (the task's) fails AC2 conversation.
  - M2a (`launch`'s release) fails AC3 inputs and tariff: the next start `run_limit_reached`.
  - M2b (`taking`'s) fails AC4; M2c (`cancelled`'s, the release after the answer only) fails AC5 and AC6, each `run_limit_reached`.
  - M3a (`startRun`'s close) fails AC3 tariff (`config_invalid`, the open broker) and AC3 entry (its broker still serves); M3b (`resumedBuild`'s) fails AC4 and AC5; M3c (`cancelRun`'s) fails AC6, each `config_invalid`.
  - M4 (the lease) fails AC6: the second takeover reads `lease_expired` where `released`.
  - M5a (`hold`'s rejection branch) fails AC4: the parked cancel answers `outcome-unknown`, with 2 unhandled rejections; a probe copy with soft checks showed `drain` answering `completed: false` too.
  - M5b (`done`'s handler) and M5c (`wake`'s rejection branch): AC4's case passes and the run reports 1 unhandled rejection (the tariff's fault through `buildRun`), so vitest exits 1.
- **The final gate** on the tree committed as `2f658731`, 09:18:23Z to 09:43:45Z, each command's full output saved in scratch:

| command | window | result | load (1 min) at start, end | swap used, of total |
|---|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 09:18:23Z to 09:18:55Z | 50/50, none cached | 14.3, 13.9 | 6.28, of 7.17 GB |
| `TURBO_FORCE=true pnpm test:matrix` | 09:18:55Z to 09:33:45Z | 51/51 on v24.22.2 (6 m 20.2 s) and v26.13.0 (8 m 29.9 s): tooling 712, `sdk` 542, `reference-agent` 83 on each | 13.9, 12.1 (5-minute average 21.5 at its end) | 6.28 of 7.17 GB, then 6.95 of 8.19 GB |
| `pnpm lv11` (CONF_TERMS by path, floor 50) | 09:33:45Z to 09:42:12Z | exit 1: 59/66 pass, 6 not-run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221), as at the base; the one red is scope-104, `corpus-not-supplied`; scope-107, plat-410 and krn-224 pass | 12.1, 8.8 | 6.95 of 8.19 GB |
| `pnpm format:check` | 09:42:12Z to 09:42:43Z | exit 0 | 8.8, — | 6.95 of 8.19 GB |
| `TURBO_FORCE=true pnpm lint` | 09:42:43Z to 09:43:28Z | 51/51, none cached | —, 13.3 | 6.95 of 8.19 GB |
| `pnpm api` | 09:43:28Z to 09:43:39Z | only `packages/sdk/api/package.api.json`'s version line differs from HEAD | — | — |
| `pnpm semver` | 09:43:39Z | pass | — | — |
| `pnpm registry:check`, `pnpm schemas:check` | 09:43:40Z to 09:43:45Z | no drift | 14.8 at the end | 6.95 of 8.19 GB |

  Disk: 21 GiB free at the start, 20 GiB at the end; no wait. `pnpm-lock.yaml` unmoved.
- **The watched times** (v24, then v26):
  - `sdk`'s suite 238.9 and 366.4 s; the new file 10.7 and 19.1 s.
  - `reference-agent`'s suite 34.2 and 51.7 s; `packed.test.ts` 11.3 and 28.0 s; `resume.test.ts` 32.4 and 46.9 s.
  - `composed-secret-use.test.ts` 9.1 and 16.6 s; its first case 1,551 and 4,400 ms, its per-answer 2 s decider bound holding.
  - `ledger`'s `append.test.ts:94` 10.5 and 9.8 s (the file 10.8 and 10.1 s).
  - krn-221's conformance-kits case 123.4 and 151.1 s (600 s bound).
  - The context kit's shards: shard 1 15.5 and 13.4 s, shard 2 9.6 and 9.5 s, shard 3 9.1 and 18.0 s.
  - The composition census 63.9 and 88.1 s, 10/10, no entry added.
  - `sdk-composed-containment.test.mjs` 16/16, 35.6 and 55.1 s, no signal death; its :909 case ("starts nothing for an oracle whose root lies outside the subject's workspace") 1,275 and 1,151 ms. `sdk-composed-macos.test.mjs` 3/3, 3.3 and 3.3 s.
  - Tooling checks: adoption-graph 33.8 and 32.1 s; package-rules 4.0 and 4.5 s; contracts-peers 67 and 149 ms; reference-agent-graph 2.5 and 2.5 s; engine-surfaces 190 and 135 ms; glossary 949 and 952 ms; licence 10.3 and 16.0 s; front-door 135 and 99 ms; api-report 52.2 and 79.6 s.
  - Six `TimeoutOverflowWarning` lines on each line, as at the base.

## Evidence report

- **Commits:** `2f658731`, the change; then the close (`docs(build): close FIX.3`), with this ledger, the PR body, DEFERRALS, BUILD_INDEX and LEDGER.
- **Acceptance:** AC1 to AC9 met at fixture-verified; AC10, AC11 and the universal AC at engineered. REQ-DX-126, REQ-POS-316 and REQ-PLAT-323 stamped as parts in the PR; REQ-DX-127 bound, read only.
- **Owed rows:** D-T95a.1-2 met, OPEN for the coordinator's flip (it already held 2026-12-10); D-FIX.3-1 opened (kind D, REC.2), readings (1) to (5). No § 5.3 word is made wrong by a landed fact.
- **Size:** 664 hand-written lines by `git diff --numstat` (D1 71, D2 97, D3 170, D4 7, D5 14, D6 303, D8 2), never multiplied; the checkpoint read 359 (stop at about 618). Of D3's 170, `composed-resume.ts`' 153 is mostly re-indentation (`git diff -w` +7/−2).
- **Deviations:** none; the named cut was not taken.
- **CI:** `ci: none-declared (locally-green)`.
