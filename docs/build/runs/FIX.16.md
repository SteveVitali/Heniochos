# Run ledger: FIX.16, the eval subject's seeded entries under the operator include

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-22T12:13:19Z (the clock as this ledger was first drafted; the branch was made at 12:07Z)
- Closed: (at the close)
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

## Gap table

## Evidence log

## Evidence report
