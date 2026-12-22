# Run ledger: FIX.16, the eval subject's seeded entries under the operator include

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-22T12:13:19Z (the clock as this ledger was first drafted; the branch was made at 12:07Z)
- Closed: 2026-12-22T13:12:12Z
- Spec: docs/tickets/105g_FIX.16__eval-subject-seeded-entries.md (SHA256 e1ad2b5c…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t101e at 74197d762e9879e8fa1b6b000f36a2d85824f0dc (FIX.16's insert, on T101e's close 0f759f25)
- Branch: stevenvitali/heniochos-spec1-fix-16; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-22-FIX.16-worker-start.txt` (SHA256 d4506c21…), worker prompt a65c9a4f…, chain notes 8364d078…. No subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the changed files from disk in full and argues from what is there.
- Pins re-hashed at start, all matching: the contract e1ad2b5c…; spec 116c9cc4…; package-graph.csv 2213cb9f…; ruling 1 for T102 66250caf…, ruling 2 f56cafd0…, ruling 3 a52089e6…; the T102 plan 536a041d…; ruling 2 for T95 76881533…; T100e worker ruling 6 ee570818….
- Cap (worker ruling 6 for T100e, point 4; START rule 10): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2` on every turbo run, `--maxWorkers=2` on every direct vitest run, one test command at a time.

## Status

- 2026-12-22T12:07Z: branch made from 74197d76, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.16, `chainTip` stevenvitali/heniochos-spec1-t101e. `out/t101/STOP-PAID` present, untouched.
- 2026-12-22T12:13:19Z: AC power; load 3.71; swap 988 of 2,048 MB; 21 GiB free.
- The re-anchor holds at 74197d76: `subjectInputs` at `eval-path.ts:390` (workspace :408), `manifestOf` :227, `ask` :418 (`byRun` :447); `LiveRunInputs` `composed-engine.ts:123`, `LiveRuns.authority` :135; `recordedOperator` `run-parts.ts:135`; `scanWorkspace`'s cover `workspace.ts:393`, the `local` check :542–551; `materialize.ts` include :123, floor :170–178; `seededWorkspace` `driver.ts:245`. `sdk` 0.20.0; ADR-422 free.

- 2026-12-22T12:58:24Z–13:09:15Z: the final gate ran once on the final code tree with no rerun, green (§ Evidence log): typecheck 50/50; the matrix 51/51 on v24.22.2 and v26.13.0; LV-11 59/66, red only on scope-104 (`corpus-not-supplied`), plat-100, scope-107 and krn-224 passed; format clean, lint 51/51; api no drift, semver 0 changes, registry and schemas no drift. No host sleep, no ADR-408 line.
- 2026-12-22T13:11Z (git eb0a11b0 committer time): the change committed as `eb0a11b0` (both sweeps clean on its staged set: confidentiality 50 terms, floor 50, and secrets; `check-build-memory.sh .` and `--staged` exit 0 before it). The checkpoint commits `d66fbc2f` and `224d2844` precede it.
- ci: none-declared (locally-green) (`ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.16 --no-wait`; no CI file in the tree; its record `docs/build/logs/ci-FIX.16.json` is gitignored).
- The trace: `build-trace.py record` is not run, as at every earlier ticket in this build (no `runs/*.trace.jsonl` exists).
- The close (2026-12-22T13:12:12Z):
  - The LEDGER's OPEN FINDINGS list gains the CLOSED line for the eval route at its end, stamped in full because the list already holds 2026-12-22 lines in that position.
  - CURRENT STATE reads `lastCompleted` FIX.16, `nextTicket` T102 (row 106, the lowest unlanded chain row), `chainTip` stevenvitali/heniochos-spec1-fix-16 and `updatedAt` 2026-12-22T13:12:12Z.
  - The PHASE LOG gains the done line at its end (1,631 bytes), and BUILD_INDEX gains row `105g`.
  - `DEFERRALS.md` gains D-FIX.16-1 at its end (kind D, owner REC.2, trigger REC.2's START; worker ruling 1, point 3). No other row opens or flips.
- The style gate: `pnpm format:check` (clean) and `TURBO_FORCE=true pnpm lint` (51/51) ran in the final gate, before the change commit, on the tree it holds. No directive, `prettier-ignore` or `@ts-expect-error` was added.
- Scratch directory: deleted at the end; its removal is checked with `test ! -e`.

## Deferrals read

- `docs/tickets/DEFERRALS.md` read first (623 lines; 471 OPEN cells). No OPEN row is unblocked by FIX.16 or a landed prerequisite, and the contract opens or flips none. A grep for the eval path, `workspaceInclude`, the operator include, REQ-SEC-518, seeded, FIX.9 and FIX.16 finds D-T48-1 (REQ-SEC-518's LV-01 leg, live, owed to T101 and T121), which this offline fix cannot close, and D-T101d-1 (HOST-01s: an eval starts its own subjects, each in a fresh workspace), which FIX.16 does not change.
- The LEDGER's OPEN FINDINGS line of 2026-12-22T11:59:04Z (the eval route, owner FIX.16) takes its CLOSED line at the close.

## Requirements

- R1 (deliverable 1): `subjectInputs` builds the subject's manifest from the case's files and protected tests (as `manifestOf` does today) plus each `local` entry of the host binding's `request.workspace?.manifest` whose `src` the host's configured include (`inputs.runs.authority.operator?.workspaceInclude`) covers by `scanWorkspace`'s rule (equal, or under); every other host entry left out; a collision refused with a landed code at a path naming the entry's relative path only; loaded through `loadWorkspaceManifest` and kept in `byRun`; with no host workspace or no include, the inputs equal today's.
- R2 (deliverable 2): nothing else widens: a case file at a credential path still refused `credential_path_forbidden`; each placement admits under the run's recorded include (`recordedOperator`); the unattended floor (`materialize.ts:170–178`); the verifier's root fresh from its spec (`eval-scorer.ts:238`).
- R3 (deliverable 3): the cases over the composed eval path on the fixture backend, each with its mutant.
- R4 (deliverable 4): ADR-422.
- R5 (deliverable 5): `sdk`'s version moves only on `pnpm api` drift; the result recorded either way.
- Stop clauses: a new code, `contracts` change or export; the host include unreadable from the eval path's inputs; a landed eval case changing its result; a placement's include read from anywhere but the run's record.

## Acceptance criteria

- AC1 (fixture-verified): a covered `local` entry reaches the subject's manifest and workspace. Mutant: the merge dropped.
- AC2 (fixture-verified): an uncovered `local` entry and a host `file` entry reach neither. Mutants: the include filter removed; every kind carried.
- AC3 (fixture-verified): a collision refused with the code, never overriding; the verifier's root gets no seeded entry; a case file at a credential path still refused. Mutants: the override; the merged manifest handed to the scorer.
- AC4 (fixture-verified): unchanged without the route (manifest digest and configDigest); landed eval cases unchanged; an unattended run's include refused `forbidden` at `["admission", "operator", "workspaceInclude"]`. Mutant: the case's manifest replaced by the host's.
- AC5 (engineered): ADR-422; the `api` result; the OPEN FINDINGS CLOSED line.
- Universal AC (engineered).

## Plan

- **The merge** (`packages/sdk/src/defaults/eval-path.ts`): `manifestOf(data, host?, include)` keeps the case's `file` entries as built today and adds, beside them, each `local` entry of the host binding's `request.workspace?.manifest` whose `src` the host's `inputs.runs.authority.operator?.workspaceInclude` covers; it answers a `Result`. `subjectInputs` answers a `Result`, and `ask` returns a refusal typed, so a collision refuses the subject's start (never a throw, which the engine would answer `handler_fault`). The merged manifest is loaded through `loadWorkspaceManifest` and kept in `byRun` as before.
- **The filter's source (the drafter's P8):** `sandbox` exports neither `scanWorkspace`'s cover nor its `normal`, so the one line is restated (`src === i || src.startsWith(`${i}/`)`) and a case pins parity against `scanWorkspace` over the same sources. A loaded `local` source and a bound include entry are both absolute and resolved, so `normal` is the identity on every input that admission binds.
- **The collision:** a carried entry at, over or under a path the case's files or tests hold, compared under `sandbox`'s case fold, refuses `manifest_invalid` (`sandbox`'s registered code for an invalid workspace manifest) at `["workspace", "entries", <relative path>]`. Only carried entries collide; a left-out entry cannot override anything.
- **Not carried:** the host manifest's `exclude`, `environment`, `restoreScope` and `root` (the contract carries entries only); the credential lists still apply under every `local` entry the scan walks.
- **Size (raw, after planning):** source 25 + cases 75 = 100 raw: 340 at 3.4, 290 at 2.9, under about 1,400: proceed to the checkpoint.

## Test matrix

All in `packages/sdk/test/eval-operator.test.ts`, over T94i's eval world on the fixture backend (`eval-support.ts` gains two optional inputs, the host's `include` and the host binding's `workspace`, as FIX.8 added its own).

| AC | case | mutant |
|---|---|---|
| AC1 | "places each covered local entry beside every case file and test, under the record's include" | M1 the merge dropped |
| AC2 | "leaves out each uncovered local entry and every other kind, by the cover scanWorkspace reads" (with the parity check) | M2 the include filter removed; M3 every kind carried |
| AC3 | a collision (equal, over, under, folded) refused `manifest_invalid` at the entry's path, nothing written | M4 the override |
| AC3 | the verifier's root and staged files hold no seeded entry | M5 the merged manifest handed to the scorer |
| AC3 | a case file at a credential path still refused `credential_path_forbidden` | (regression; no mutant named) |
| AC4 | no host workspace, or an empty include: the subject's manifest digest and test-command config equal the route-free world's | M6 the case's manifest replaced by the host's |
| AC4 | an unattended run's include refused `forbidden` at `["admission", "operator", "workspaceInclude"]` | FIX.9's landed case (the named cut) |

## Progress

- 2026-12-22T12:17Z: the merge written; `sdk` build and typecheck exit 0; prettier and eslint clean on the three changed files; glossary lint clean (9,862 lines).
- 2026-12-22T12:18Z: `eval-operator.test.ts` 2/2 (2.2 s; load 2.0).
- 2026-12-22T12:19Z: mutants M1 to M3, each against its named case only (`-t` filter), the source restored by copy and checked by SHA256 (`b20f1ce6…` after each), `sdk` rebuilt from the restored source:
  - M1 (`...Object.fromEntries(carried),` removed): AC1's case failed on `.npmrc: expected false to be true`. Killed.
  - M2 (`e.kind === "local" && covered(e.src)` → `e.kind === "local"`): AC2's case failed on `an uncovered source: expected true to be false`. Killed.
  - M3 (→ `e.kind !== "local" || covered(e.src)`): AC2's case failed on `a file entry: expected true to be false`. Killed.
- 2026-12-22T12:19Z: the landed eval cases and FIX.9's operator cases with the new file (`eval-operator`, `eval-environment`, `eval-guard`, `eval-oracle-mutant`, `eval-oracle`, `eval-path`, `eval-skeleton`, `composed-operator`): 8 files, 28/28, 15.3 s, load 4.7.
- **The checkpoint, measured** (2026-12-22T12:20Z; `git diff --numstat`, the new file counted whole; never multiplied): **212 changed lines** (198 added, 14 removed): `eval-path.ts` 75 (61 added, 14 removed), `eval-support.ts` 9, `eval-operator.test.ts` 128. Past about 200: committed green as its own commit, and `PLAN-CHECK FIX.16` returned (START, size check).
- 2026-12-22T12:21Z–12:24Z: **a probe after the checkpoint commit**, in a temporary `packages/sdk/test/` file written, run and removed (`test ! -e` checked; never staged), for AC3's credential case and AC4's floor case. A case whose files hold `.npmrc` (a `file` entry), evaluated through the composition: `sandbox`'s `materializeWorkspace` (wrapped by a `vi.mock` of `@heniochos/sandbox`) answered `credential_path_forbidden` at `["entries", ".npmrc"]`; the subject's records stop at `sandbox.session.created` with no reason and no terminal (ADR-401 decision 7's silent stall); `runs/cancel` on it is refused `instruction_not_bound` ("the run bound no instruction set"), so the eval stays pending (51 s probe, its waits bounded by `vi.waitFor`). So a refused copy on the eval path is observed only through that wrapper, and the eval is ended by a test-built `evalPath` whose `wake` rejects with a typed refusal once the wrapper records the copy's refusal (eval-path.test.ts's mutant form, :306).
- **The projection** (estimates, not measurements): AC3's collision (four rows through the composition's eval, the start's answer read through a `vi.mock` of `@heniochos/evals` wrapping the engine binding) and the verifier's root, about 15 raw; AC3's credential case and the shared stalled-subject helper, about 20 raw; AC4's unchanged case (three worlds; the subject's manifest digest and its test command's config, compared with the root written out), about 15 raw; AC4's floor case (the named cut), about 8 raw: about 58 raw, about 197 at 3.4 and 168 at 2.9, so about 409 (at 3.4) or 380 (at 2.9) in all with the measured 212, under about 1,400.

- **Worker ruling 1 for FIX.16** (`_coordinator/2026-12-22-FIX.16-worker-ruling-1.txt`, SHA256 27a1ea6b…, matching): GO, no cut (AC4's own floor case stays); the merge as built accepted (the restated cover with its parity case, the two `eval-support.ts` inputs, the collision `manifest_invalid` at `["workspace","entries",<rel>]`), each named in ADR-422; the plan for AC3's credential case and AC4's floor case accepted; D-FIX.16-1 (kind D, owner REC.2, trigger REC.2's START) opens at the close. Continued from the checkpoint.
- 2026-12-22T12:25Z–12:33Z: **built past the checkpoint.**
  - `eval-operator.test.ts`: the `evals`, `sandbox` and `verify` wrappers (`vi.mock`: each `runs/start` answer, each workspace copy's answer, each in-loop test command's configuration); `worldOf` (the world and its sources) apart from `seededEval`; `throughRefusedCopy` (an eval path built in the test, eval-path.test.ts:306's form, whose `wake` rejects with the copy's refusal); AC3's four collision rows, the verifier's case and the credential case; AC4's unchanged case over four worlds and the floor case.
  - `eval-support.ts`: a third optional input, `definitions` (FIX.8's form), for the floor case's unattended definition.
  - **A probe-found shape:** the in-loop test command's configuration carries the composed run's `custody` binding, whose erasure scope is the run's conversation (ADR-359), so AC4 writes out the conversation id beside the subject's root before comparing. The `configDigest` is not in a plain record (it is the configuration's canonical digest, `task.ts:117`, `test-command.ts:358`), so the configuration itself is compared.
  - **Found in self-review and closed:** with carried entries, a load refusal past `sandbox`'s bound of 256 entries would have been thrown `case_invalid` at `["case","files"]`, blaming the case and reaching the engine as `handler_fault`. It is now answered typed with the loader's code at `["workspace", …path]` when entries are carried; the case's files alone fail as before. A case holds it ("refuses the subject's start when the carried entries pass the manifest's entry bound").
  - `live-safety.test.ts`' `TESTS` list takes the new file, as FIX.8's and FIX.9's took theirs (its assertion unchanged).
- 2026-12-22T12:33Z: `eval-operator.test.ts` 11/11 (9.4 s).
- **Mutants M1 to M8,** each against its named case only (`-t` filter), the source restored by copy and checked by SHA256, the package rebuilt from the restored source. Final source hashes: `eval-path.ts` `780a6845…`, `eval-scorer.ts` `12b73e91…`, `sandbox`'s `materialize.ts` `1e3fe7e1…`. M1 to M3 also ran at the checkpoint (`b20f1ce6…`), killed the same way.
  - M1 (`...Object.fromEntries(carried),` removed): AC1 failed on `.npmrc: expected false to be true`. Killed.
  - M2 (`e.kind === "local" && covered(e.src)` → `e.kind === "local"`): AC2 failed on `an uncovered source: expected true to be false`. Killed.
  - M3 (→ `e.kind !== "local" || covered(e.src)`): AC2 failed on `a file entry: expected true to be false`. Killed.
  - M4 (`if (clash) {` → `if (clash && !clash) {`, the carried entry overriding the case's file): AC3's "at a case file" row failed on `expected 'started' to be 'subject_not_started'`. Killed.
  - M5 (in `eval-scorer.ts`' `open`, after the fresh workspace: `(await import("node:fs")).cpSync(at.attempt.subjectRoot, spec.cwd, { recursive: true })`, the subject's merged workspace handed to the verifier's root): AC3's verifier case failed on `the verifier's root: expected true to be false`. Killed. A first form (the seeds added to the seams spec's `artifacts`) survived: that list only gates the frozen-workspace read, and the staged list is the eval's own verifier spec, so it handed nothing; it is recorded as not a mutant of the check.
  - M6 (`if (host && files) { return ok(host); }` at `manifestOf`'s head, the case's manifest replaced by the host's): AC4's unchanged case failed at "an empty include" on the manifest digest. Killed. (A first form, `if (host)`, did not build: TypeScript narrowed `host` to `never`.)
  - M7 (in `sandbox`'s `materialize.ts`, the floor's `> 0` → `< 0`, `sandbox` rebuilt): AC4's floor case failed on `expected [ 'copied' ] to match object [ { code: 'forbidden', …(1) } ]`. Killed. (A first form, `residency === "never"`, did not build.)
  - M8 (`carried.length > 0` → `carried.length < 0`, the bound's refusal thrown as before): the entry-bound case failed on its `runs/start` refusal match. Killed.
- **Measured** (2026-12-22T12:34Z, before the bound case and the `TESTS` entry): 443 changed lines against the base. The final count is in § Evidence report.

- **A slip, no write (13:11Z):** a pre-commit chain set the scratch-directory variable after a step that failed (an unsplit file list in zsh), so its validator redirect targets resolved to a root-level `logs/` path. zsh refused each redirect, and neither validator run executed; nothing was written (`test -e` on that path: absent). The chain was rerun with every variable set first and the files named one by one. This is the earlier lesson ("set every variable a command chain's redirects use before any step of that chain that can fail"), recorded.

## Gap table

Rebuilt from a fresh read of the contract's deliverables, ACs, codes and out-of-scope list (2026-12-22T12:41Z), against the code read from disk.

| item (contract §) | required | achieved | status | evidence | if not met |
|---|---|---|---|---|---|
| D1 the case's files and tests as built today | fixture-verified | fixture-verified | met | `eval-path.ts` `manifestOf` (the same `file` entries); AC4's digest equality over four worlds | — |
| D1 covered `local` entries beside them, by the landed cover, at their own paths, unchanged | fixture-verified | fixture-verified | met | `manifestOf`'s `covered` and `carried`; AC1 (digest of the case's entries plus the two, the bytes on disk); AC2's parity with `scanWorkspace` | — |
| D1 every other kind and every uncovered entry left out | fixture-verified | fixture-verified | met | the `e.kind === "local" && covered(e.src)` filter; AC2 (an uncovered source, a sibling of an include entry, a `file` entry); M2, M3 | — |
| D1 a collision refused with a landed code at the relative path only, never an override | fixture-verified | fixture-verified | met | `manifest_invalid` at `["workspace","entries",<rel>]`, at, over or under under the fold; AC3's four rows (no source path in the refusal, nothing written, no run); M4 | — |
| D1 loaded through `loadWorkspaceManifest`, kept in `byRun` | engineered | engineered | met | `manifestOf` loads the merged document; `ask` sets `byRun` with `given.value` | — |
| D1 unchanged without the route (digest, `configDigest`, test environment) | fixture-verified | fixture-verified | met | AC4's four worlds: digest equal to the case's; the test command's configuration (the `configDigest`'s input) equal with the root and conversation written out; unset environment as landed; M6; every landed eval case passes (whole `sdk` suite 602/602 with 1 skipped) | — |
| D2 a case file at a credential path still refused | fixture-verified | fixture-verified | met | AC3's credential case: `credential_path_forbidden` at `["entries",".npmrc"]` through the copy wrapper, with an include configured | — |
| D2 each placement admits by the run's record | fixture-verified | fixture-verified | met | `recordedOperator` untouched; AC1 reads the record's include and `included: 2`, which the materialiser counts only under an admission carrying it; FIX.9's cases pass | — |
| D2 the floor for a run not stated attached | fixture-verified | fixture-verified | met | AC4's floor case: `forbidden` at `["admission","operator","workspaceInclude"]`; M7 | — |
| D2 the verifier's root fresh, no seeded entry | fixture-verified | fixture-verified | met | AC3's verifier case (root and staged files); M5 | — |
| D3 the cases, each with its mutant | fixture-verified | fixture-verified | met | `test/eval-operator.test.ts`, 11 cases; M1 to M8 | — |
| D4 ADR-422 | engineered | engineered | met | `docs/adr/ADR-422-…md` and its index row | — |
| D5 the version only on drift; the result recorded | engineered | engineered | met | `pnpm api`: no report changed; `sdk` 0.20.0 | — |
| Codes: no new code | engineered | engineered | met | `manifest_invalid`, `credential_path_forbidden`, `forbidden`, the loader's own codes; no `contracts` change | — |
| Out of scope: no `reference-agent`, run-level workspace, unattended-include finding, verifier inputs or scoring change | engineered | engineered | met | the diff touches `sdk`'s `eval-path.ts` and `sdk` tests only | — |
| Stop clauses | engineered | engineered | none fired | no new code, export or `contracts` change; the include read from `LiveRuns.authority`; no landed eval case changed its result; the placement's include read only from the record | — |
| AC5 ADR, api result, CLOSED line | engineered | engineered | met | ADR-422; the `api` result above; the CLOSED line at the close | — |
| Universal AC | engineered | engineered | met | the final gate; REQ-SEC-518 stamped in the PR; D-FIX.16-1 at the close; BUILD_INDEX and LEDGER at the close | — |

- **Gaps found after the first implementation and how each closed:** (1) the entry bound would have thrown `case_invalid` with carried entries, now answered typed (ADR-422 decision 6; its case; M8); (2) a first M5 form was not a real mutant of the check, replaced by the faithful form; (3) AC4's configuration comparison first failed on the run's conversation id, a per-run value in the composed run's `custody` binding, which is now written out beside the root; (4) the `configDigest` lives in no plain record, so the configuration it digests is compared.
- **Cross-cutting invariants:** enforced safety by default (the credential lists apply under every carried entry, and the include only narrows); library of parts (the test imports only public entries and the module under test); secrets (synthetic content only); reserved strings (no credential-list id written).

## Evidence log

- E1 (2026-12-22T12:34:44Z–12:39:23Z): `sdk`'s whole suite, direct vitest (`--maxWorkers=2`, HOME a scratch root), before the gate: 155 files, 602 passed, 1 skipped, 277.9 s, exit 0; load 6.0 at its start.
- E2 (12:40Z): `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2 pnpm api`: exit 0, 25 tasks, "api: wrote 85 file(s)", no report changed in git (no drift). `tooling/test/api-report.test.mjs` 6/6 (21.2 s).
- E3 (12:41Z): `adr-index.sh docs/adr` (TMPDIR and the `mktemp` shim in the scratch directory): ADR-422's index row added, nothing else.

### The final gate

Every command ran on the final code tree under worker ruling 6 for T100e's cap (`TURBO_CONCURRENCY=2`, `VITEST_MAX_WORKERS=2`), one at a time, with HOME a scratch root, on AC power. Each step's readings (clock, `uptime`, the disk, the swap, `pmset -g batt` and the last three Sleep/Wake lines of `pmset -g log`) were taken before and after; the last sleep/wake lines are of 2026-12-21 (19:49Z) at every reading, so no host sleep fell in any window.

- **G1 typecheck** (`TURBO_FORCE=true pnpm typecheck`; 12:41:48Z–12:42:15Z; load 3.74 → 4.83; swap 988 of 2,048 MB; 22 GiB free): exit 0, 50/50.
- **G2 matrix** (`TURBO_FORCE=true pnpm test:matrix`; 12:42:20Z–12:57:24Z; load 4.53 → 5.82; swap 988 of 2,048 MB; 22 GiB free): exit 0; `node v24.22.2 (floor): pass` (51/51, 7m38s) and `node v26.13.0 (reference): pass` (51/51, 7m24s). No `sandbox runtime abort (ADR-408)`, `intern.c` or SIGABRT line (0 matches over the whole output), and no signal death.
  - **Suites (v24 / v26):** `sdk` 155 files, 602 passed, 1 skipped, 286.8 / 288.9 s; `reference-agent` 60 files (1 skipped), 463 passed, 24 skipped, 152.4 / 150.5 s; `sandbox` 25 files, 201, 9.75 / 9.44 s; `evals` 6 files, 48, 1.74 / 1.46 s; tooling 95 files, 747, 225.8 / 217.2 s.
  - **Watched cases (v24 / v26):** `sdk-composed-containment.test.mjs` 27/27 in 38.1 / 39.6 s; the intermittent case ("starts nothing for an oracle whose root lies outside the subject's workspace") 806 / 941 ms; the fence across two takeovers 2,288 / 2,373 ms; T97b's death case 844 / 1,047 ms. krn-221's conformance kits 55.9 / 54.0 s (under ADR-267's 600 s); every member kit passed; the `effects` kit (its S3 crash matrix among its scenarios) 7.8 / 7.8 s, with no `scenario-threw` or `takeover-refused-held` line; `ledger/test/kit.test.ts` 11.5 / 13.0 s.
  - **New and changed files (v24 / v26):** `eval-operator.test.ts` 11/11 in 9.4 / 9.2 s, slowest case AC4's unchanged case (four evals) 4.74 / 4.67 s, under ADR-197's 120 s; `live-safety.test.ts` 4/4 in 0.3 / 0.4 s; `eval-support.ts`' callers `eval-environment.test.ts` 2/2 in 2.4 / 2.2 s, `eval-path.test.ts`, `eval-oracle*.test.ts`, `eval-skeleton.test.ts` and `eval-guard.test.ts` passed.
  - **The other watched files (v24 / v26), all passed:** `reference-agent`'s `test/legs/*.test.ts` (the slowest `lv01-conditions.test.ts` 34.6 / 31.6 s, `lv01-fixture.test.ts` 21.1 / 20.5 s, `driver.test.ts` 13.4 / 14.5 s) and `test/dry-run-scan.test.ts` 12.8 / 12.6 s; T97c.1's census (`secret-census-run.test.mjs` 3.9 / 3.7 s, `secret-census.test.mjs` 0.9 / 0.7 s); the composition census (`composition-census.test.mjs` 24.1 / 23.2 s, under ADR-327's 180 s and 240 s); `composed-secret-use.test.ts` 6.2 / 8.4 s; `ledger`'s `append.test.ts` 4.3 / 4.2 s; `composed-tools.test.ts` 19.4 / 19.1 s; `standalone.test.mjs` 66.5 / 64.0 s; `composed-skills-direct.test.ts` 1.8 / 1.8 s; the tooling checks that read packages: `adoption-graph` 21.6 / 20.5 s, `package-rules` 2.7 / 3.0 s, `contracts-peers` 0.0 / 0.0 s, `reference-agent-graph` 1.9 / 1.8 s, `engine-surfaces` 0.2 / 0.1 s, `glossary` 0.6 / 0.5 s, `licence` 5.1 / 4.1 s, `front-door` 0.1 / 0.1 s, `api-report` 23.9 / 23.9 s.

- **G3 LV-11** (`CONF_TERMS=… CONF_TERMS_FLOOR=50 pnpm lv11`, no `--env-file`; 12:58:24Z–13:07:50Z; load 3.02 → 2.13; swap 988 of 2,048 MB; 22 GiB free), with the copier running (the root tooling log every 0.2 s by modification time and size, each turbo test log every 1 s by content; 72 copies; stopped by its own PID at the end): exit 1 as expected, **59/66 pass and 6 not-run** (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221 `kit-not-run`); red only on `scope-104.overlap-scan`, `corpus-not-supplied`, the one expected result (ADR-033); plat-100 (`node-lines`), scope-107 (`secret-scan`) and krn-224 (`composition-census`) passed. The same six not-run as T101e's gate. No `sandbox runtime abort (ADR-408)`, `intern.c` or SIGABRT line in its output or any copy.
- **G4 style** (13:08:19Z–13:09:15Z): `pnpm format:check` exit 0 ("All matched files use Prettier code style!"); `TURBO_FORCE=true pnpm lint` exit 0, 51/51 (40.5 s).
- **G5** (13:09Z): `pnpm api` exit 0, no report changed (no drift); `pnpm semver` "pass (0 change(s) against HEAD)"; `pnpm registry:check` "no drift"; `pnpm schemas:check` "no drift".
- **Revisit triggers:** ADR-267's (krn-221 at 600 s) and ADR-271's did not fire.
- **Disk waits, interruptions:** none; at least 21 GiB free throughout. No timeout rerun, no load-attributed rerun, no ADR-408 retained attempt.

## Evidence report

- **Size, measured (never multiplied):** 478 changed lines against the base `74197d76` (463 added, 15 removed): `eval-path.ts` 87 (73 added, 14 removed), `eval-operator.test.ts` 376, `eval-support.ts` 13 (12 added, 1 removed), `live-safety.test.ts` 2. The checkpoint read 212 (stop about 200; `PLAN-CHECK FIX.16`, worker ruling 1: GO). The contract priced 80 raw (272 at 3.4); the projection at the checkpoint was about 409 at 3.4; the gate's budget is about 1,400. Not counted: ADR-422, its index row, the run ledger, the PR body and the close's records.
- **AC tally:** AC1 to AC4 met at fixture-verified; AC5 and the universal AC met at engineered. No DEFERRALS row closes; D-FIX.16-1 opens at the close (worker ruling 1, point 3).
- **Tests:** `packages/sdk/test/eval-operator.test.ts`, 11 cases (AC1 1, AC2 1, AC3 7: four collision rows, the entry bound, the verifier, the credential case; AC4 2), passing in development and on both Node lines; mutants M1 to M8 killed, each on its own assertion.
- **Narrative.** The subject's manifest is observed three ways. The materialised fact's `workspaceManifest` digest equals the expected merged document. The subject's workspace on disk holds the covered entries' bytes and lacks the left-out ones. The copy is counted `included` under the record's include. The collisions are observed at the engine's `runs/start` answer (code and path) and in the store (no run, nothing written). The two refusals that stall a subject are observed at `sandbox`'s materialiser through a wrapper, with the eval ended by a test-built wake, as worker ruling 1 accepted. Unchanged without the route is observed as the case's manifest digest, and as the same test command configuration over four worlds.
- **Not run:** no live leg (offline ticket); no real `/usr/bin/sandbox-exec` case of this fix's own (the landed real files ran in the matrix as the gate runs them).
- **ci:** read at the close.
