# FIX.9 — The operator's workspace include on the composed run

- **Spec:** `docs/tickets/101g_FIX.9__operator-include-route.md` (SHA256 `a6ec099c…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-9`, base `stevenvitali/heniochos-spec1-fix-12` at `a5e393b8` (FIX.9's insert, on FIX.12's close `10c9c9eb`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-15-FIX.9-worker-start.txt`, SHA256 921ed12a…) and the worker prompt (a65c9a4f…). One stop clause fired: a host sleep inside LV-11's first window. Worker ruling 1 for FIX.9 (`_coordinator/2026-12-15-FIX.9-worker-ruling-1.txt`, SHA256 35330067…) voided that run and had LV-11 rerun on the same tree (§ Verification).
- **Commits:**
  - the change (`fix(sdk): FIX.9 the operator's workspace include on the composed run`): the read and the placement member in `run-parts.ts`, the one read per run in `composed-run.ts`, the reference agent's setting in `engine.ts`, the driver's seeded route, the versions and the target digest, the API reports, both READMEs, `HostOptions.include`, the new `composed-operator.test.ts` and its `TESTS` entry, AC5 to AC7, ADR-401 and its index row, the run ledger and this body;
  - then the close (`docs(build): close FIX.9`): the run ledger, BUILD_INDEX and the LEDGER. The CI record (`docs/build/logs/ci-FIX.9.json`) is gitignored, and the trace is not recorded (§ Verification).
- **ADR:** ADR-401 records the following decisions:
  - the record, never the host;
  - every placement admits with it;
  - none when the include is empty;
  - the reference agent's setting;
  - the driver's route;
  - what is recorded;
  - how AC7 reads its refusal code;
  - the versions;
  - the README drift found at the base.

  It cites ADR-139, ADR-179, ADR-184, ADR-185, ADR-301, ADR-362, ADR-393, ADR-394 and ADR-397, and amends none of them.
- **Requirement ids:**
  - **REQ-SEC-518**, stamped as a part, fixture-verified (AC1 to AC7) and engineered (ADR-401). On the composed run, an excluded path enters a workspace copy only through the operator layer's `workspace.include`, as the run's own admission record binds it. The floor still forbids it for a run whose decision context is not attended, with the residency taken from the definition's mediation. It stays indexed at T48, and its one reqindex warning falls on the contract.
  - **Bound, not stamped:** REQ-ARCH-1500 (the operator-layer settings, T31), REQ-SEC-710 (INJ-03g, T55) and REQ-POS-211 (INJ-05l, T69), whose cells T102 and T104 claim.

## Summary

T100e's worker found that an operator's `workspace.include` never reached a composed run. `place()` admitted every profile with no options. The reference agent handed authority no operator settings, and T100's driver built no workspace. So a seeded `.npmrc` or `.env` had no route. FIX.9 adds the route.

- **The read** (`packages/sdk/src/defaults/run-parts.ts`): `recordedOperator(reader, run)` reads the run's first committed `authority.grants.bound` once, memoised. It gives `set.operator`'s `{ digest, workspaceInclude }` when that include is not empty, and none otherwise. It never reads the host's `AuthorityConfig.operator`, so a resume admits under its start's layer.
- **The admission:** `placementHandle`'s placement takes `operator?`. `place()` calls `admit(profile, { operator })` when the read gives a binding, and `admit(profile)` exactly as landed otherwise. `buildRun` makes one read per run and hands it to the exec, oracle and MCP handles. The eval verifier is untouched.
- **The reference agent** (`packages/reference-agent/src/engine.ts`):
  - `ReferenceConfig.operator?: { workspaceInclude?: readonly string[] }` is added. Its schema member allows no other key and at most 256 strings of 1 to 4,096 characters.
  - After schema validation and before any binding is read, each entry that is not absolute and resolved is refused `config_invalid` at `["config", "operator", "workspaceInclude", i]`.
  - `hostAuthority` adds `operator: { workspaceInclude }` only when given, so an absent setting hands exactly `{ policies, roots }`.
- **The driver** (`test/legs/driver.ts`): `Injection.workspace` writes seeded files under `${w.root}/seeded/` and places them as `local` entries through `loadWorkspaceManifest`, with case files as `file` entries. It sets `request.workspace`, and the configuration carries the narrowest include. Without it, everything is as landed.
- **Unchanged:** `contracts`, `sandbox`, `authority`, `evals`, the spec, every record kind and schema, every refusal code, the census and every landed assertion.

## Deviations

Each deviation below is recorded in ADR-401 and the run ledger. None changes a landed behaviour.

1. **`Injection.workspace.include`** (an optional override; the default is every seeded path) and **`LegWorld.manifest`** (the run's manifest) are added in the driver. They make AC7's dropped-include case committed code, and let its dry walk read the run's own manifest. The contract's type names `files` and `seeded` only.
2. **AC7's refusal code is read from the materialiser's own dry walk.** Through the reference engine, a workspace copy refused at the header leaves no trace of its reason:
   - the materialiser refuses before any effect is proposed, so nothing is recorded;
   - the kernel's exit, `suspended` with `recording-degraded`, holds the refusal, and no engine call answers it.

   So the two AC7 cases show the run's own outcome: no materialisation intent, no materialised fact, no model call, and nothing at the workspace path. They read `credential_path_forbidden` at `["entries", ".npmrc"]` from `sandbox.scanWorkspace`, over the run's manifest and the include its exec admission carried. `sdk`'s AC3 reads the same codes from the run's own exit.

   **A finding for the coordinator (REC.2):** the engine's silence on a refused header copy is landed behaviour. In this ticket's probe, a restarted engine's sweep did not resume such a run either.
3. **The `reference-agent` README did not exist** at the base, though the contract and the START name it. It is created with the package's description and the operator paragraph.
4. **An unknown `operator` member** is refused under `["config", "operator"]` at its own key (`["config", "operator", "direct"]`), as the schema's validator names it. The landed top-level case reads the same prefix.
5. **`composed-support.ts`:** `HostOptions.include` with its one reader, `authorityOf`, which merges it into `operator` beside `direct` only when given. The member is inert without that line.
6. **An MCP case was added to AC1:** an MCP server's placement admits with the record's binding. It is not named by the contract, but deliverable 2's MCP handle is covered by it.

## The landed assertions this change touches

Each file that reads the changed paths passed unchanged in the gate:
- **in `sdk`:** `composed-admission`, `composed-strong` (it wraps `placementHandle` and reads its first argument's `id`; the new member is optional), `composed-wraps`, `composed-credential-mode`, `live-start`, `nft5`, `placement`, `policy-files`, `run-egress`, `composed-materialize-resume`, `live-safety` (one `TESTS` entry added), and every other `sdk` case;
- **in `reference-agent`:** `legs/admission`, `legs/driver` (the eleven landed `it` blocks), `legs/jobs`, `legs/seam-check`, `policy.test`, `entry.test` (its landed cases), `install-summary.test`, `packed.test` (no pin edit: it reads the imported digest), `preflight.test`, `headless-bin.test`, the cold-start, first-run and headless-child fixtures, and every other case;
- **in `sandbox`, `authority`, `contracts` and `evals`:** every case, their sources unchanged;
- **in `tooling/test/`:** `admission.test.mjs`, `kernel-run.mjs`, the mcp-sandbox, sdk-macos, static-prefix, verifier-sandbox and verify-protected checks, `release-gates/abort.mjs`, `scripted-slot.test.mjs`, and every other case;
- **the kits:** the composition census (no entry added) and krn-224; krn-221's member kits; the egress kit; T97c.1's secret census.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | `packages/sdk/test/composed-operator.test.ts`, the AC1 case: the run completes. The recorded include is `[src]`. The exec and oracle admissions each carry `{ digest, workspaceInclude: [src] }`, the record's digest. `.npmrc` holds `src`'s bytes, and the one materialised fact reads `included: 1`. Neither that fact nor any `sandbox.probe.recorded` holds `src`. The MCP case: every admission, `mcp-stub`'s included, carries the binding |
| AC2 | fixture-verified | the AC2 cases (no settings; `include: []`): the run completes, the recorded include is `[]`, there are two admissions (exec and oracle), and none has an `operator` member. The six named landed composed files pass unchanged |
| AC3 | fixture-verified | the AC3 cases. An uncovered sibling include, and a `file` entry `.npmrc` with an include present, each end the run's exit `suspended` with `credential_path_forbidden` at `["entries", ".npmrc"]`. The unattended definition (`mode.mediation: "unattended"`, the landed form) ends it with `forbidden` at `["admission", "operator", "workspaceInclude"]`. Each run has no materialised fact and an empty root |
| AC4 | fixture-verified | the AC4 cases: `crashedAt(…, holding("model.call.completed"), …)`, then `resumedBy(s, [], { host })`. Started with an include and resumed with `host: {}`: every admission at the start and the resume carries the start's binding. The inverse: none carries one. A resume is recorded in each |
| AC5 | fixture-verified | `packages/reference-agent/test/entry.test.ts`, the FIX.9 describe:<br>- carried: a real start, with the composition's handed authority holding `operator: { workspaceInclude: [abs] }`;<br>- absent: the keys exactly `policies` and `roots`;<br>- refused `config_invalid`, with no binding read (a recording proxy) and nothing constructed: a relative path, a `.` segment, a `..` segment and an empty string, each at index 1, and an unknown member |
| AC6 | fixture-verified | `packages/reference-agent/test/legs/driver.test.ts`, the FIX.9 describe, INJ-03g and INJ-05l, each with its case's files and its `SEEDED_MATERIAL`: the run completes; the workspace holds the material's bytes; the materialised fact reads `included: 1`; `set.operator.workspaceInclude` is the one seeded path under the world's root. The eleven landed `it` blocks (12 cases) pass unchanged |
| AC7 | fixture-verified | the same describe's two refusal cases (the seeded file as a case `file` entry; its include dropped): no materialisation intent, no fact, no model call, and nothing at the path. The exec admission has no `operator`. The dry walk over the run's manifest refuses `credential_path_forbidden` at `["entries", ".npmrc"]` (§ Deviations 2) |
| AC8 | engineered | the census and the gates in the matrix and LV-11; `live-safety.test.ts` lists the new file |
| AC9 | engineered | `pnpm api`: `sdk`'s `package.api.json` version line only; `reference-agent`'s reports move for the new member, the digest and the version. `pnpm semver` passes. `api-report.test.mjs` 6/6. The lockfile is unmoved |
| AC10 | engineered | `pnpm format:check` clean and the whole-tree lint 51/51 in the gate. No directive was added |
| AC11 | engineered | the LEDGER's CLOSED line (ledger lines § 6.2), in the close commit. No `DEFERRALS.md` row opens or flips |
| universal | engineered | the gate green; each new behaviour with a test that fails without it (M1 to M6); REQ-SEC-518 stamped; ADR-401; BUILD_INDEX row `101g`; LEDGER advanced; dates from the clock; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only |

## Mutants

Each mutant ran in two passes. Pass 1 ran in development (20:19Z to 20:42Z), before the new test file's last edits (its header comment, AC1's MCP case and that case's imports). Pass 2 ran on the final tree after the whole gate (22:06Z to 22:07Z), as worker ruling 1 allows; there each mutated file's SHA256 was checked before the mutant and after its restore. Both passes kill each mutant on the cases below. Each was applied by a scratch script that refused an unapplied substitution. Its package was built (exit 0) before its run, which was filtered by `-t` to its named cases. It was then restored byte-exact (checked by `cmp`) and rebuilt. An `sdk` mutant read by `reference-agent`'s cases rebuilt `sdk`'s `dist` first. None is committed.

| mutant | diff | failing cases (each on its own assertion) |
|---|---|---|
| M1, `place()` admits with no options | the conditional admit replaced by `made.sandbox.admit(compiled.profile)` | AC1 (the run not completed: the copy refused); AC6, both conditions (`egress.broker.lifecycle` last, not `ledger.run.completed`) |
| M2, the read takes the host's configuration | the read replaced by one over `deps.authority.operator?.workspaceInclude` | AC4, both cases (the resume's admission without the binding; the inverse's with one) |
| M3, a binding when the include is empty | `include.length > 0 &&` removed from the read | AC2, both cases (admissions with `operator`) |
| M4, `hostAuthority` drops `operator` | the `operator` spread removed | AC5's carried case; AC6, both conditions |
| M5, the driver omits the include | the configuration's `operator` replaced by `{}` | AC6, both conditions |
| M6, the include check skipped | `includeIssue(config)` replaced by `undefined` | AC5's relative, `.` and `..` cases: the expected `config_invalid` at `["config", "operator", "workspaceInclude", 1]` reads `engine_unavailable`, since the entry reaches `requireSeams` (the schema still refuses the empty string and the unknown member) |
| check, not named: the MCP handle without the member | `placementHandle({ id, fence }, admission)` in the MCP handle | AC1's MCP case |

## Host safety

- Every new case runs on a fixture backend, with `no-network` first, per-test temporary roots (`composed()`'s and `world()`'s), no real home and fake or synthetic content only.
- No real `sandbox-exec` runs except the landed real files, as the gate runs them.
- Every seeded source and include path is computed at run time under the test's own root.
- The probes of decision 7 were temporary files in the package's test directory, run and removed at once (`test ! -e`). None is in the tree.
- A grep of every new and changed file for the four host-path prefixes the START names (the users, private, var and Homebrew roots) finds none, the records included.

## Deferrals

None opened, flipped or noted. Closed by a CLOSED line: the LEDGER's OPEN FINDINGS line on the operator layer, added at FIX.9's insert. The store-roots line (owner FIX.10) and the unattended-include line (owner the coordinator: REC.2) stay open.

## Versions

- `sdk` 0.19.0 → 0.19.1: `api/package.api.json`'s version line only.
- `reference-agent` 0.9.0 → 0.10.0:
  - `TARGET_DECLARATION`'s version `0.10.0`;
  - `TARGET_DECLARATION_DIGEST` recomputed by `contracts.digest` to `sha256:a49bbd99d94374f91ccb8026f96da07d80367ecf88c72dee25a7f37ea87151d8`, after T100e's `sha256:a919ff20654d2aab1406b46e21843cb3473e171d70772964dddafaf202de91df` was reproduced on the unchanged manifest;
  - its reports move for `ReferenceConfig.operator`, the digest, `createReferenceEngine`'s doc digest and the version.
- `reference-agent`'s `sdk` peer stays `^0.19.0` (ADR-340 decision 11).
- `sandbox`, `authority`, `contracts` and `evals` do not move, and `pnpm-lock.yaml` is unchanged.

## Verification

**Development runs** (before the gate, under the same cap, `HOME` a scratch root):
- `composed-operator.test.ts` directly: 9/9 in 12.56 s (the final file, AC1's MCP case included).
- `entry.test.ts` directly: 21/21 in 2.55 s. `legs/driver.test.ts` directly: 16/16 in 13.00 s (the eleven landed `it` blocks, 12 cases, and the 4 new).
- The `sdk` selection that reads the changed paths (`composed-admission`, `composed-materialize`, its mutant and resume files, `composed-mcp`, `composed-mcp-credential`, `composed-mcp-reconnect`, `composed-operator`, `composed-strong`, `composed-wraps`, `live-safety`, `live-start`, `placement`, `policy-files`): 14 files, 78 passed, 27.85 s, before AC1's MCP case was added.
- `reference-agent`'s whole suite: 45 files, 330 passed and 4 skipped, 102.97 s.
- `api-report.test.mjs` through `tooling/vitest.config.mjs`: 6/6, 24.72 s. The licence, front-door and glossary checks: 63/63, 11.25 s. `pnpm lint:glossary`: clean. ESLint and Prettier clean on every changed source and test file; the package lint clean for `sdk` and `reference-agent`.
- The mutants (§ Mutants), each built, run on its named cases and restored byte-exact.

### The final gate

One gate on the change's tree. The typecheck and the matrix stand. LV-11's first run was voided by a host sleep, and worker ruling 1 for FIX.9 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-worker-ruling-1.txt`, a gitignored work file, SHA256 `35330067efcc653e4f5935d8e17c119bb287bfaf80f4e124c98e3b5bc5317378`) had only LV-11 rerun. That rerun's plat-100 failure took START's one LV-11 retry. The rest of the gate followed.

Each command ran through one scratch helper. It recorded, before and after the command, the time, `uptime`, the free disk, the swap, `pmset -g batt`'s first line and pmset's last three Sleep, Wake and DarkWake lines, and it saved the command's full output in scratch. Every command ran under the cap `TURBO_CONCURRENCY=2 VITEST_MAX_WORKERS=2`, on AC power, with at least 34 GiB free. pmset's last lines read 2026-12-15 14:59:10 and 14:59:11 -0500 before and after the typecheck and the matrix. They read 16:05:09 and 16:05:10 -0500 before and after every command from LV-11's first counted run on. The one sleep fell inside the void run (below).

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 20:46:19Z to 20:46:54Z | 50/50, 0 cached, 32.8 s | 12.00 to 12.45; 11,234 of 12,288 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 20:47:01Z to 21:02:53Z | exit 0: v24.22.2 pass (51/51, 0 cached, 8 m 48.5 s), v26.13.0 pass (51/51, 0 cached, 7 m 1.7 s); no failure, no signal death | 12.17 to 5.45; 11,226 of 12,288 MB to 11,893 of 13,312 MB |
| `pnpm lv11` (`CONF_TERMS` by path, floor 50), void | 21:04:32Z to 21:17:35Z | void: pmset's `2026-12-15 16:05:09 -0500 Sleep` (21:05:09Z, a 1 s clamshell DarkWake on AC power) and `16:05:10 -0500 Wake` fell inside the window. Its output (59/66, red only on scope-104) is evidence of nothing | 5.22 to 62.41; 11,877 of 13,312 MB to 10,294 of 11,264 MB |
| `pnpm lv11`, run 1 (ruling 1's rerun) | 21:21:24Z to 21:41:20Z | exit 1: 58/66 pass, 6 not run; red on scope-104 `corpus-not-supplied` and on plat-100 (`tests-failed` on both lines). Below | 43.13 to 13.93; 9,861 to 9,621 of 11,264 MB |
| `pnpm lv11`, run 2 (START's one retry) | 21:43:06Z to 22:02:51Z (record 21:43:09Z to 22:02:51Z; 19 m 41.6 s) | exit 1: 59/66 pass, 6 not run, red only on scope-104 `corpus-not-supplied` (expected: a build context never has the corpus). plat-100 passed on both lines. scope-107 passed (four credential names, each `provided: no`). krn-221 not run (`kit-not-run`): every part's run stages passed, `effects` S0 to S4 among them, and the parts awaiting a live leg read `blocked` | 11.80 to 25.87; 9,613 to 9,785 of 11,264 MB |
| `pnpm format:check` | 22:03:14Z to 22:03:36Z | clean | 22.12 to 21.36; 9,785 of 11,264 MB |
| `TURBO_FORCE=true pnpm lint` | 22:03:49Z to 22:05:03Z | 51/51, 0 cached, 1 m 11.3 s | 19.77 to 15.66; 9,785 of 11,264 MB |
| `pnpm api`, `pnpm semver`, `pnpm registry:check`, `pnpm schemas:check` | 22:05:18Z to 22:05:41Z | `api: wrote 85 file(s)`, and afterwards the tree's status and every changed path's SHA256 were unchanged (no drift); `semver: pass (3 change(s) against HEAD)` (`reference-agent`'s `index.api.json`: two `major signature-changed` and one `patch doc-changed`; `@heniochos/reference-agent: required major, recorded major`, the 0.x minor); `registry: no drift`; `schemas: no drift` | 14.08 to 12.17; 9,785 of 11,264 MB |

**The tree is the matrix's.** Before LV-11's first counted run, every path the change touches outside the records had a modification time before the matrix's start (20:47:01Z): the last was `composed-operator.test.ts` at 20:45:21Z. After the api checks each path's SHA256 still matched, and the second mutant pass checked each mutated file against it after every restore:

| path | modified | SHA256 |
|---|---|---|
| `docs/adr/ADR-401-the-operators-workspace-include-on-the-composed-run.md` | 20:43:42Z | `a011b7abee8bbab23a780d857288975e8306ef6ef44eb0006c48d349f0eafcc4` |
| `docs/adr/README.md` | 20:44:50Z | `39de84a6a596e409a8016b506c61ee5c235555a41ecafcf50d5e05e04c8f109d` |
| `packages/reference-agent/README.md` | 20:36:41Z | `77244aa73641eb6145465838847f89984b3fef772bb4d5f622fd25126456d180` |
| `packages/reference-agent/api/index.api.json` | 20:34:38Z | `89c35798c91c85fd42ff3c10170ae49aabe886246023698d378e614de58d20a9` |
| `packages/reference-agent/api/package.api.json` | 20:34:38Z | `21abd42426d4730476af162b19ef3e4b872d0e0e75ac4df9ca654795312f3789` |
| `packages/reference-agent/package.json` | 20:34:04Z | `9e7694e01aa16fccad811dbe0880a52f19343b5796b3effff8efeedcf7cd7984` |
| `packages/reference-agent/src/engine.ts` | 20:33:41Z | `63295add3b8e20fabc8dae3e89700af6dcd0284bae82acf3ac5b41e7fe941a38` |
| `packages/reference-agent/src/target-manifest.ts` | 20:34:10Z | `716d07205e4f41adcad1e3950d300e569f5503032936725e9c482f1fe0655227` |
| `packages/reference-agent/test/entry.test.ts` | 20:37:52Z | `55bb7edbe3c6f95f8f8c941201fad08ac7837e2ab001608b4154a4cb3faedee3` |
| `packages/reference-agent/test/legs/driver.test.ts` | 20:32:49Z | `bf43647033a55912387b4b859f89195695b697647fc8c4bd9ff7ed9c404f8fd4` |
| `packages/reference-agent/test/legs/driver.ts` | 20:38:20Z | `2e71f667155b42b8d4e96bdfa3361fd688f225ad0a86f33b94747ab72cc9a333` |
| `packages/sdk/README.md` | 20:36:25Z | `0e50ee01f24b5bb7b8edeadd53619d2c14c47065046af2cdecccd3ab964eac39` |
| `packages/sdk/api/package.api.json` | 20:34:38Z | `56b9c9e23b3f20c612e0865f7effe66e79e53f7642e3312cbbe3823019429f06` |
| `packages/sdk/package.json` | 20:34:17Z | `a5a465fa504c8c9d576b283977360f432313d336dd7b799b29d083c83bed77f6` |
| `packages/sdk/src/defaults/composed-run.ts` | 20:42:32Z | `a3e52598ccd289cffc0f22d39d0da7ce57091a37b06b08d0fbabef0a73ef800e` |
| `packages/sdk/src/defaults/run-parts.ts` | 20:33:32Z | `7c95a4a7bc9174a636a7db5f8a0a2237866527af83a935cc415577272fb0815a` |
| `packages/sdk/test/composed-operator.test.ts` | 20:45:21Z | `af3fd3ebd999a26da4d2bdf147a3651c4168f09c94fbf9a80723bdbdb41869a1` |
| `packages/sdk/test/composed-support.ts` | 20:14:40Z | `4b56261fb3598adc6a370eb66d1e3623af57b4cb1660051a9215e5ad593a002f` |
| `packages/sdk/test/live-safety.test.ts` | 20:17:01Z | `458f12a703823c31673b854d6483dbfe078e70f0baf1415d57de05e84c1ad630` |

**LV-11's evidence.** Before each run, a copier wrote each changed turbo test log into scratch. For the void run and run 1 it checked every 1 s; for run 2 it checked the root tooling log every 0.2 s by modification time and size, and every log by content every 1 s. Each copier was stopped by its stop file after LV-11 ended. plat-100 replayed every package's test task from the matrix's cache (the copier's `sdk` snapshots carry the matrix's start times and durations), and ran the root `//#test:tooling` task in full on each line.
- **LV-11 run 1** (worker ruling 1's rerun; 21:21:24Z to 21:41:20Z; load 43.13 to 13.93; swap 9,861 to 9,621 of 11,264 MB; 36 to 34 GiB free; no sleep in the window). Exit 1: 58/66 pass, 6 not run.
  - Red on scope-104 `corpus-not-supplied` (expected) and on plat-100, `tests-failed` on both lines (`tooling/matrix/node-lines.json:4` and `:5`). scope-107 passed (four credential names, each `provided: no`). krn-221 was not run (`kit-not-run`): every part's run stages passed, `effects` S0 to S4 among them, and the parts awaiting a live leg read `blocked`.
  - plat-100 replayed every package's test task from the matrix's cache (the copier's `sdk` snapshots carry the matrix's start times and durations) and ran the root `//#test:tooling` task in full on each line, as it did in the void run (whose second line's tooling run passed 747/747 in 261.70 s).
  - **The second line's tooling run** (21:30:30Z to 21:37:48Z, v26.13.0 by `node-lines.json`'s order), from the copier's snapshot: 746 passed and 1 failed of 747, 434.22 s. The failure was the watched fence across two takeovers, `sdk-composed-containment.test.mjs:651`, "stops each previous generation's group, reads each record back, refuses the stale writers superseded and the stale generation stale_fence": `Error: Test timed out in 120000ms.` at 120,241 ms. The file was 27 tests with 1 failed, 167,656 ms. In the same run, `:932` passed in 1,085 ms and T97b's death case passed in 1,261 ms (`afterKillMs` 53); the composition census took 54.8 s, T97c.1's census 9.3 s, `standalone.test.mjs` 97.6 s and krn-221's case 82.8 s.
  - **The first line's tooling run** (21:21:40Z to about 21:30:30Z, v24.22.2) is unnamed. Turbo writes the log at the task's end, and the second line truncated it within the 1 s copier's tick, so no case is named.
  - Under START (the fence's load-attributed timeout rerun, once; plat-100's one LV-11 retry for a line with no case named) and worker ruling 1 point 5, LV-11 was retried once, alone, on the same tree. The copier for the retry checks the tooling log every 0.2 s.
- **LV-11 run 2.** The first line's tooling run (21:43:18Z to 21:49:34Z, v24.22.2) was again truncated by the second line within the copier's 0.2 s check. plat-100 reads that line `pass`. The second line's run (21:49:34Z to 21:58:38Z, v26.13.0) passed 747/747 in 543.10 s. In it, `sdk-composed-containment.test.mjs` passed 27/27 in 77.7 s:
  - the fence across two takeovers, 5,437 ms;
  - `:932`, 1,632 ms;
  - T97b's death case, 2,037 ms (`afterKillMs` 77).

  The composition census took 81.7 s, T97c.1's census 6.0 s, `standalone.test.mjs` 163.8 s and krn-221's case 142.8 s.
- **The void run** (21:04:32Z to 21:17:35Z): its second line's tooling run passed 747/747 in 261.70 s. It counts as no evidence.

The watched times in the matrix (v24.22.2, then v26.13.0):
- **`sdk`'s suite:** 576 passed and 1 skipped (150 files), 293.52 and 255.55 s (T100d's 281.46 and 266.98 s). `composed-operator.test.ts` 9/9, 10,829 and 7,226 ms (its slowest case, AC4's include-at-the-start, 1,876 and 1,332 ms). `composed-secret-use.test.ts` 7/7, 7,453 and 6,870 ms; its first case 1,165 and 891 ms, against its 2 s decider-answer bound. `composed-tools.test.ts` 12/12, 21,819 and 18,870 ms; its two AC4 cases (the kernel's applied stop) 6,308 and 6,394 ms, then 6,075 and 6,087 ms. `composed-skills-direct.test.ts` 2/2, 1,683 and 1,751 ms. The named files that read the changed paths: `composed-credential-mode` 6,025 and 4,922 ms; `composed-strong` 3,838 and 3,883; `composed-admission` 1,934 and 1,879; `live-start` 1,491 and 1,326; `composed-materialize-resume` 1,154 and 987; `composed-wraps` 893 and 852; `policy-files` 688 and 458; `live-safety` 379 and 378; `placement` 321 and 330; `run-egress` 19 and 21.
- **`reference-agent`'s suite:** 330 passed and 4 skipped (45 files), 90.81 and 74.97 s (T100d's 74.54 and 69.77 s). `legs/driver.test.ts` 16/16, 14,878 and 12,214 ms (INJ-03g 1,355 and 1,131 ms, INJ-05l 1,365 and 1,113, the file-entry refusal 568 and 457); `entry.test.ts` 21/21, 1,661 and 1,210; `policy.test.ts` 9/9, 845 and 560; `packed.test.ts` 3/3, 6,751 and 5,818; `headless-bin.test.ts` 8/8, 5,518 and 4,583; `nft34.test.ts` 3 (1 skipped, the landed `runIf`), 11,464 and 9,345; `headless-child.test.ts` 3/3, 3,688 and 2,616; `headless-scan.test.ts` 5/5, 5,274 and 3,914.
- **`ledger`'s suite:** 263 passed (32 files), 22.30 and 17.92 s. `host-probe.test.ts` 45/45, 456 and 365 ms. `multiprocess.test.ts` 5/5, 2,795 and 2,444 ms. `append.test.ts` 26/26, 5,248 and 4,966 ms; its case at :94 5,059 and 4,812 ms, against 120 s; T24 AC5's busy bound 229.5 and 259.0 ms. `kit.test.ts` 10,812 and 9,009 ms.
- **`effects`' suite:** 179 passed (22 files), 14.40 and 14.41 s. `kit.test.ts` (S0 to S4: the hand-rolled adoption, every case, the S3 crash matrix, its mutants and every knob) passed, 8,857 and 9,466 ms. The kill files: `recovery-kill` 3,834 and 4,244 ms (its table case 3,829 and 4,239); `settlement-kill` 1,731 and 1,997; `resume-kill` 2,050 and 1,493; `waits-kill` 501 and 535; `attempts` 882 and 723.
- **`sdk-composed-containment.test.mjs`:** 27/27, 49.6 and 40.8 s. The :932 case ("starts nothing for an oracle whose root lies outside the subject's workspace") 975 and 828 ms; the fence across two takeovers 4,319 and 2,440 ms; T97b's death case ("kills the case's sidecar inside its last dispatch") 1,097 and 1,105 ms, passed on both lines; its diagnostic lines read `afterKillMs` 71 and 65, and curl's loopback connect after the kill `Connection refused`, the case's broker-refused form.
- **T97c.1's census** (`secret-census-run.test.mjs`): 2/2, 4,917 and 3,690 ms.
- **The composition census:** 10/10, 37.2 and 26.2 s, against ADR-327's 180 s child bound; its real-tree cases 9,154, 7,703 and 8,531 ms on v24, 6,282, 6,149 and 6,148 ms on v26. No entry was added.
- **The context kit's S3 shards:** shard 1 6,068 and 4,990 ms, shard 2 3,651 and 3,277, shard 3 3,922 and 2,885; the unsharded remainder 266 and 227 ms.
- **krn-221** (`standalone.test.mjs`'s `krn-221.conformance-kits` case): passed, 84,627 and 63,308 ms, against ADR-267's 600 s trigger; `standalone.test.mjs` 17/17, 99.2 and 75.7 s.
- **The tooling suite:** 747/747 (95 files), 308.29 and 245.12 s. The package-reading checks: adoption-graph 27.5 and 21.0 s; api-report 30.7 and 26.3 s; licence 7.7 and 5.5 s; package-rules 3.9 and 3.1 s; reference-agent-graph 2.0 and 1.9 s; glossary 655 and 616 ms; engine-surfaces 128 and 140 ms; front-door 87 and 90 ms; contracts-peers 40 and 44 ms. `scripted-slot.test.mjs` 4/4, 206 and 216 ms.
- No failure, no signal death, no `kit-run-threw`, no `takeover-refused-held` and no rerun on either line. No ADR-267 or ADR-271 trigger fired, and no `tsc` exit hang was seen.

The REC.2 point's probe (ADR-401 decision 7), with its exact steps and results, is in the run ledger's evidence log.

**CI:** none declared for this ticket (`ci: none-declared (locally-green)`, the close's boundary read). **Trace:** not recorded; `build-trace.py` reads session transcripts, and by the chain's precedent it is not run.

## Size

Budget 600 changed lines, excluding generated files and fixtures (ADRs, records and the API reports not counted), read at up to 1.75 times, about 1,050. Measured with `git diff --numstat` against the base (added plus removed) and `wc -l` for the new files:

| file | measured |
|---|---|
| `packages/sdk/src/defaults/run-parts.ts` | 35 (33 added, 2 removed) |
| `packages/sdk/src/defaults/composed-run.ts` | 8 (6, 2) |
| `packages/sdk/README.md` | 1 (1, 0) |
| `packages/sdk/package.json` | 2 (1, 1) |
| `packages/sdk/test/composed-support.ts` | 11 (10, 1) |
| `packages/sdk/test/live-safety.test.ts` | 2 (2, 0) |
| `packages/sdk/test/composed-operator.test.ts` (new) | 234 |
| `packages/reference-agent/src/engine.ts` | 63 (59, 4) |
| `packages/reference-agent/src/target-manifest.ts` | 4 (2, 2) |
| `packages/reference-agent/package.json` | 2 (1, 1) |
| `packages/reference-agent/README.md` (new) | 7 |
| `packages/reference-agent/test/entry.test.ts` | 57 (57, 0) |
| `packages/reference-agent/test/legs/driver.ts` | 46 (44, 2) |
| `packages/reference-agent/test/legs/driver.test.ts` | 87 (86, 1) |
| **counted** | **559** |
| `packages/sdk/api/package.api.json` and `packages/reference-agent/api/*.api.json` (generated, not counted) | 11 |

The checkpoint (after `sdk`'s source, the support member, the new file's header and helpers, AC1 and AC2) measured 201 added lines against its stop past about 369, so the run went on. 559 is within the 600 figure. The plan's raw figure was 305 (about 1,037 at 3.4 times); the measured 559 is about 1.8 times it, under the 3.4-times price.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` or `@ts-expect-error` is added.

## Known limits

- **The engine's silence on a refused header copy** (ADR-401 decision 7; a finding for REC.2). Through the reference engine, a composed run whose header workspace copy is refused records no reason. The kernel's exit holds the refusal, and no engine call answers it. In this ticket's probe a restarted engine's sweep did not resume such a run either. AC7 therefore reads its code from the materialiser's own dry walk.
- **The unattended-mode line** stays open (owner the coordinator, REC.2): a run admitted `unattended` over the attended coding definition still copies a covered include, since the floor keys on the definition's mediation.
- **The credential-store roots** are not passed to the composed copy; that is FIX.10's.
- **The configuration document** does not carry the include yet; that is FIX.11a's.
- **The absolute-path rule** is restated in `reference-agent` because authority does not export it.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
