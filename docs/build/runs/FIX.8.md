# Run ledger: FIX.8, the eval path's in-loop test environment

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-15T16:38:25Z (the clock as this ledger was first written; the branch was made at 16:32:22Z)
- Closed: 2026-12-15T18:36:38Z
- Spec: docs/tickets/101f_FIX.8__eval-test-environment.md (SHA256 15b377bb…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t100e at 837a7dd8495ada81a04d5436154ae88b8951121e (FIX.8's insert on T100e's close 253a00e6)
- Branch: stevenvitali/heniochos-spec1-fix-8; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-15-FIX.8-worker-start.txt` (SHA256 45af41bc…), worker prompt a65c9a4f…, chain notes ca0546ae…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract 15b377bb…; spec 116c9cc4…; package-graph.csv 2213cb9f…; T100a's worker return 1 630d96d9…; worker ruling 1 for T100a 71e8d746…; the drafter START 7edfb57b…; ruling 1 for FIX.8 29c4b64a…; ruling 2 for T95 76881533…; worker ruling 2 for T100d 4c1abb7b…; worker rulings 2, 6 and 7 for T100e a5eba040…, ee570818…, 911b9e60…; the ledger lines db8ebbb2….
- Cap (worker ruling 6 for T100e, point 4): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-15T16:32:22Z: branch made from 837a7dd8, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.8, `chainTip` stevenvitali/heniochos-spec1-t100e.
- 2026-12-15T16:38:25Z: load 18.46 / 21.05 / 23.58, 41 GiB free, swap 9,853 of 11,264 MB in use, AC power.
- 2026-12-15T18:35:05Z (git 5ec80920 committer time): the change committed (`5ec80920`), the sweeps clean on its staged set (confidentiality 50 terms, floor 50; secrets clean, names only), and the validator clean in tree and staged modes.
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.8 --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.8.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build. Its measurement reads the harness's session transcripts, which the START keeps this run from reading. There is no `runs/FIX.8.trace.jsonl`.
- The close (2026-12-15T18:36:38Z): DEFERRALS gains D-FIX.8-1 as its last row and the note on D-T94i-1, as ledger lines § 6.1 give them, with `<date>` and `<when>` the date alone (neither row held the close's UTC date). The LEDGER gains the CLOSED line at the end of OPEN FINDINGS (§ 6.2, `<change>` 5ec80920), CURRENT STATE (`nextTicket` T101, `lastCompleted` FIX.8, `chainTip` stevenvitali/heniochos-spec1-fix-8, `updatedAt`) and the PHASE LOG done line (1,623 bytes). BUILD_INDEX gains row `101f`. No other row takes a note or a flip.

## Deferrals read

`grep -E '^\| D-' docs/tickets/DEFERRALS.md | grep -E 'FIX\.8([^0-9a-z]|$)' | grep -v '| DONE'` names no row: no OPEN row is FIX.8's at its base.

The close's rows (ledger lines § 6): § 6.1, D-FIX.8-1 (kind D, REC.2) opened after the file's last row, and a note on D-T94i-1; § 6.2, the LEDGER's CLOSED line for the in-loop test environment finding (LEDGER OPEN FINDINGS, the 2026-12-15 line added at T100a's close, owner FIX.8). No other row takes a note or a flip. Read only: D-T94i-1 (readings 4 and 5), D-T87-4, D-T91-1, D-T91-3, D-FIX.7-1 (the D-row form).

## Requirements

- D1 (ADR-400 decisions 1 to 3): `sdk`'s `EvalRequest.testEnvironment?: { readonly PATH: string }`, inline, with its doc; its check at the top of `walk`, after the layout root and before the runner is built, refused `test_environment_invalid` through `fail` with a reason naming the rule, never a value or a caller's key: not a plain object or any key but `PATH` at `["testEnvironment"]`; `PATH` not a string, empty, over 4,096 characters, a control character or a `findCredentials` span at `["testEnvironment", "PATH"]`; a segment empty, not absolute or not normal, or equal to or inside the layout root, or equal to, inside or holding a host `fs.write` grant's path (`permit` or `ask`, the host's own policy layers, `dir/**` and `dir/*` a subtree), every comparison under the case fold, at `["testEnvironment", "PATH", <index>]`; `PATH` read once, `Running` keeps `{ PATH }` frozen, `subjectInputs` passes it to `configOf`, which spreads `...(environment ? { environment } : {})`; nothing else moves; no `node:` import; `findCredentials` from `@heniochos/contracts`; the module doc one line, README's eval bullet one sentence and its claims table one row.
- D2 (decision 5): the read root: the host's `fs.read` permit over `<node bin>/**`, no source change, shown by AC4.
- D3 (decision 6): the verifier: no change.
- D4: `evalWorld`'s four optional members (`seen`, `grants`, `seams`, `subjects`); the new `sdk` `test/eval-environment.test.ts` (AC1 to AC3) in `live-safety.test.ts`' `TESTS`; AC4's new describe in `tooling/test/sdk-composed-containment.test.mjs`.
- D5: the mutants M1 to M8 (M5 as three variants), run and not committed.
- D6: `sdk` 0.18.0 → 0.19.0; `reference-agent`'s `@heniochos/sdk` peer `^0.19.0`; ADR-400; the LEDGER's CLOSED line; D-FIX.8-1 opened; D-T94i-1 noted.
- Stamped as a part: REQ-EVAL-527. Bound, not stamped: REQ-SEC-108, REQ-SEC-408, REQ-SEC-409, REQ-ARCH-820, REQ-KRN-610, REQ-KRN-618, REQ-DX-110.

## Acceptance criteria

AC1 to AC8 and the universal AC, as the contract gives them (fixture-verified for AC1 to AC6, engineered for AC7 and AC8).

## Plan

1. Source (D1): `eval-path.ts` — the member, the check helper, `Running`'s field, the call in `walk`, the carriage through `ask` → `subjectInputs` → `configOf`, the module doc line.
2. `eval-support.ts`' four options (D4), then AC4's describe in the containment file (the riskiest: the real backend), with the versions, the peer and `pnpm api`.
3. The checkpoint: measure; past 539, commit green and return PLAN-CHECK.
4. The new `sdk` file (AC1 to AC3) and `TESTS`; the README.
5. The mutants M1 to M8; the style gate; ADR-400; the final gate; the records; both commits.

## Test matrix

| AC | case | file |
|---|---|---|
| AC1 | the set slot: `EVAL_CHECK` allowlist, captured configs, the verifier's allowlist, the passed terminal, the value in no record or referenced content | `packages/sdk/test/eval-environment.test.ts` |
| AC2 | the unset slot over a world whose environment reader holds `PATH`: empty allowlist, no `environment` key; the landed eval cases unchanged | the same, and the landed files |
| AC3 | the twelve refused slots at their paths (3.1 three, 3.2 two, 3.3 one, 3.4 three, 3.5 three), nothing started, `datasets.get` uncalled, nothing echoed; then a good slot runs | the same |
| AC4 | the pass case and the control on real sandbox-exec | `tooling/test/sdk-composed-containment.test.mjs` |
| AC5 | M1 to M8, each against its named case by a test-name filter | run, not committed |

## Progress

- 16:43:59Z: the source (D1), `eval-support.ts`' options and AC4's describe in place. The sdk build and typecheck exit 0. AC4 passes on both Node lines at the first attempt; Node needed only the slot's PATH, the `fs.read` grant over `<node bin>/**` and the `exec` grant of `/usr/bin/env`, with no case-local `package.json`. No stop clause fired.
- 16:46:27Z, **the checkpoint** (`git diff --numstat`, formatted code): `eval-path.ts` 106+7 = 113, `eval-support.ts` 23+5 = 28, `sdk-composed-containment.test.mjs` 124+1 = 125, `sdk/package.json` 2, `reference-agent/package.json` 2: **270**, at or under 539, so the run went on. Projection for the rest: the new file about 190, `TESTS` 2, the README 3.
- Just before the checkpoint's 16:46:27Z, `pnpm api` wrote the reports. Only `EvalRequest`'s new member moves in `sdk`'s `index.api.json` (its doc digest unchanged), and only the version in `package.api.json`. `pnpm semver`: `@heniochos/sdk: required major, recorded major` (the 0.x minor), pass.
- `eval-environment.test.ts` (AC1 to AC3), its `TESTS` entry, and the README's sentence and claims row (`REQ-EVAL-527 on LV-01`). `docs.test.ts`, `live-safety.test.ts`, `live-fields.test.ts` and `reexports.test.ts`: 20 passed. `licence.test.mjs`: 24 passed. `pnpm lint:glossary`: clean. eslint and prettier on the changed files: clean.
- The mutants M1 to M8 (§ Evidence log). Each was applied by an exact replacement from scratch, built before its run was read (`tsc -p tsconfig.build.json`, exit 0, for each source mutant), killed by its named case's own assertion, and restored byte-exact (SHA256 checked), then rebuilt.
- AC3's table rows carry a case label, so each mutant's failure names the case that killed it.
- The self-review (on disk; the harness gives a worker no subagent): each changed file re-read in full. It found one wording fault: `hostWrites`' doc and ADR-400 decision 2 said `dir/*` reads "as `authority` compiles it". `authority` drops `dir/*` from a box's allows (`compile.ts:110–115`) while its monitor still permits writes there, so the check's reading is wider than the compile. Both texts were corrected; the code is unchanged. `contentOf` was checked to be non-vacuous: the AC1 subject's records reference 54 content items, 53 read non-empty.
- The size after the cases: 468 counted changed lines (`eval-path.ts` 116, `eval-environment.test.ts` 190, `eval-support.ts` 28, `live-safety.test.ts` 2, the containment file 125, README 3, two `package.json` files 4). The API reports are not counted. That is under the 600 budget.

## Gap table

The contract was re-read from disk in full before this table (implement-spec 4.1, on-disk fallback). Its requirements and ACs were rebuilt fresh and diffed against § Requirements: no drift. One wording fault turned up and was fixed (§ Progress, the self-review).

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 the slot, its check and its carriage | fixture-verified | fixture-verified | met | `packages/sdk/src/defaults/eval-path.ts`: `EvalRequest.testEnvironment` (:76–80), `environmentOf` and its helpers (:132–204, the function ending at :203), the call in `walk` before the runner, `Running.environment`, `ask` → `subjectInputs` → `configOf`'s spread; AC1 to AC3; M1 to M7 |
| D2 the read root, no source change | fixture-verified | fixture-verified | met | AC4's host grant `fs.read` over `<node bin>/**`, recorded in `authority.grants.bound`; no `authority` or `sandbox` source changed; M8 (the finding: the grant is not shown needed on this host) |
| D3 the verifier unchanged | fixture-verified | fixture-verified | met | AC1's `VERIFY` allowlist leg (:164); `verify` and `evals` sources unchanged |
| D4 the cases | fixture-verified | fixture-verified | met | `eval-support.ts`' four options; `eval-environment.test.ts` (2 cases) in `TESTS`; AC4's describe (2 cases) |
| D5 the mutants | fixture-verified | fixture-verified | met | § Evidence log, M1 to M8 (M5 three variants), run and not committed |
| D6 versions and records | engineered | engineered | met | `sdk` 0.19.0; the peer `^0.19.0`; ADR-400; the CLOSED line, D-FIX.8-1, the D-T94i-1 note, BUILD_INDEX `101f`, the LEDGER advance (close commit) |
| AC1 | fixture-verified | fixture-verified | met | `eval-environment.test.ts:147`, :155, :164, :166, :169, :170 |
| AC2 | fixture-verified | fixture-verified | met | `eval-environment.test.ts:182`, :186, :188; the landed eval and composed files in the gate |
| AC3 | fixture-verified | fixture-verified | met | `eval-environment.test.ts:128` over twelve labelled slots, :136; then AC1's eval |
| AC4 | fixture-verified | fixture-verified | met | `tooling/test/sdk-composed-containment.test.mjs` describe at :2150, both Node lines, real `/usr/bin/sandbox-exec` |
| AC5 | fixture-verified | fixture-verified | met | § Evidence log, the mutant table |
| AC6 | fixture-verified | fixture-verified | met | the gate (§ Evidence log); the landed files unchanged (`git diff --stat` against 837a7dd8 names no landed test but `live-safety.test.ts`' one `TESTS` entry and the containment file's imports and appended describe) |
| AC7 | engineered | engineered | met | `docs/adr/ADR-400-the-eval-paths-in-loop-test-environment.md`: points 1 to 9 as decisions 1 to 9; the thirteen ADRs cited, none amended; the consumers; no package published |
| AC8 | engineered | engineered | met | the close commit's LEDGER, DEFERRALS lines (ledger lines § 6, as written, `<date>`, `<when>` and `<change>` filled) |
| universal | engineered | engineered | met | the gate green; M1 to M8; REQ-EVAL-527 stamped in the PR; ADR-400; BUILD_INDEX and LEDGER; dates from `date -u`; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only; harness in the header |
| out of scope | — | — | met | no change to `verify`, `sandbox`, `authority`, `evals`, `contracts`, schemas or the spec; no other version; no census entry; no LV cell claimed |

## Evidence log

### AC4 on real sandbox-exec (the tooling config, filtered to the describe)

- Run 1, 2026-12-15T16:43:59Z, v24.22.2, load about 18.6: 2 passed, 25 skipped, 11.45 s.
- Verbose, v24.22.2: the pass case 5,685 ms, the control 4,963 ms. Verbose, v26.13.0: the pass case 3,686 ms, the control 3,063 ms. Load about 17 to 19.
- What it observed (a diagnostic copy, restored byte-exact after its run, with the directory written as `<node bin>`):
  - the pass case: one command `["/usr/bin/env","node","--experimental-strip-types","tests/check.ts"]`, exit code 0; terminal `ledger.run.completed`, `verification {required: true, status: "passed"}`, verdict `demonstrated`;
  - the control: three commands (the verify loop's attempts), each exit code 127 (`env` finds no `node`); terminal `ledger.run.failed`, `verification_failed`, three verdicts `refuted`.
- The PATH scan: `authority.grants.bound` holds the directory only as `<node bin>/**`. No other record, no captured content and no request body holds it.

### AC5, the mutants (run, not committed)

Each is an exact replacement in scratch, built before its run (`tsc -p tsconfig.build.json` exit 0), then restored byte-exact and rebuilt. Each was first run on the tree as it then stood, and every source mutant was re-run on the final source and cases (`eval-path.ts` SHA256 b52e324a…, `eval-environment.test.ts` 7fde37b6…, the containment file 8d3fef06…), killed by the same assertion; the lines below are the final run's.

| mutant | diff | run | killed by |
|---|---|---|---|
| M1, the slot ignored | `configOf`'s `...(environment ? { environment } : {}),` removed | AC1 (sdk) | `eval-environment.test.ts:147`, the `EVAL_CHECK` allowlist `[{}, []]` against `[{PATH: <slot>}, []]` |
| M1 | the same | AC4's pass case (tooling, v24) | `sdk-composed-containment.test.mjs:2153`, terminal `verification` `undefined` against `{required: true, status: "passed"}` |
| M2, a hidden default | the spread replaced by `environment: environment ?? { PATH: String(inputs.host.environment().PATH) },` | AC2 | `eval-environment.test.ts:182`, allowlist `{PATH: "/usr/bin:/bin"}` against `{}` |
| M3, the key check dropped | the condition reduced to the prototype check | AC3 | `:128`, case `3.1 key` answered `ok` |
| M4, the segment form check dropped | the `NORMAL` test removed | AC3 | `:128`, case `3.4 relative` answered `ok` |
| M5a, the layout root | the layout-root test removed | AC3 | `:128`, case `3.5 layout root` answered `ok` |
| M5b, the fold | `fold` removed from the layout root, the write paths and the segment | AC3 | `:128`, case `3.5 fold` answered `ok` |
| M5c, the host's write grants | the write-grant test removed | AC3 | `:128`, case `3.5 write grant` answered `ok` |
| M6, the credential check dropped | `findCredentials` removed from the second check | AC3 | `:128`, case `3.3 credential` answered `ok` |
| M7, the check moved into `ask` | `walk` keeps the raw slot; `ask` checks it before `subjectInputs` and answers its refusal | AC3 | `:128`, case `3.1 key` answered `subject_not_started` at `["engine"]` (the runner's), not `test_environment_invalid` at `["testEnvironment"]` |
| M8, AC4's read grant dropped | the `fs.read` grant over `<node bin>/**` removed from `tsEval`'s host | AC4's pass case, v24 and v26 | `sdk-composed-containment.test.mjs:2155` (the grant-record leg, its line moved by the 5 removed lines): `authority.grants.bound` lacks `<node bin>/**` |

**M8's finding.** M8 is killed by the pass case's own assertion, but only by its grant-record leg. Under M8, on both Node lines, the case's first three legs held: verification passed, the verdict was `demonstrated`, and the one command exited 0. So on this host (macOS, Darwin 23.4) real sandbox-exec started `node` and ran the TypeScript test with no read allow over `<node bin>`. No other grant of the eval world covers it: the world's host grants only `EVAL_CHECK`'s and `VERIFY`'s `exec`, and `<node bin>` is a real directory in the worktree, outside every system read path. The contract's premise (its Goal, "the run's policy must also grant Node's own directory as a read root") and its invariant line "the read root needed: AC4, with M8" are therefore not shown by this box. The grant is recorded and honoured, but not needed for the ruled form here. No stop clause covers needing less, so the run went on: the case keeps the grant the contract's host form names, and ADR-400 decision 7 records the reading for the coordinator.

### The final gate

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

## Evidence report

The PR body (`docs/build/pr/FIX.8.md`) is the full report, drawn from this ledger. In short:
- **What was driven.** The fixture cases set, unset and twelve malformed slots on the eval path. Each refusal starts nothing, reads no dataset and echoes nothing; the set slot reaches every in-loop test command and config alone; unset, the landed config holds. On real sandbox-exec, a TypeScript protected test in T100a's ruled form passed in an eval subject's verify loop through `k.c.eval` with the slot's PATH, and without it every oracle command exited 127. Both Node lines took 1.4 to 5.7 s a case at low load, and 14 to 16 s at load 30 to 40.
- **The mutants.** M1 to M8 each fail their named case on its own assertion. M8's kill is AC4's grant-record leg only: on this host the command passes without the read grant (§ Evidence log, M8's finding).
- **The gate.** Gate run 1's matrix failed on v24 only, by T97b's death case in the host-denial form the LEDGER records, with no sleep. Gate run 2, the whole gate rerun from its start under addendum 9 as START rules, passed: typecheck 50/50; matrix 51/51 on both lines; LV-11 59/66, red only on scope-104's expected `corpus-not-supplied`; format and lint clean; api, semver, registry and schemas with no drift.
- **AC tally:** AC1 to AC6 met (fixture-verified); AC7, AC8 and the universal AC met (engineered). None is met-engineered, partial or missed.
- **Not run:** no live leg (none is this ticket's). The trace is not recorded (§ Status).
