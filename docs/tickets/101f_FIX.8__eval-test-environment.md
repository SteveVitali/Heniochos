# FIX.8 — The eval path's in-loop test environment

- **Sequence:** 101f of 148 (fix 8) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T100e, with the tickets that landed the code it changes or runs: T94i (the eval path, ADR-313), T94o (`configOf`'s oracle mapping, ADR-365), T87 (the test command, ADR-282), T89a (strong verification, ADR-286), T94n.8 (the oracle's placement, ADR-359), T61 (the macOS backend's spawn environment and profile, ADR-215, ADR-216), T91 (the reward-file verifier, ADR-290), T94n.3 (the real cases' form, ADR-345) and T100a (the ruled case form, ADR-394)
- **Run:** `implement-spec spec=docs/tickets/101f_FIX.8__eval-test-environment.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.8 is a fix at chain row 101f, after T100e and before HUMAN-H2, so before T101. It is not one of T100's run-time inserts.

**What it does.** It gives each eval subject's in-loop test command a non-secret environment, so a TypeScript protected test in T100a's ruled form can start in the subject's verify loop on real sandbox-exec. T100a's worker found that none can.

**How it was routed.**
- Worker ruling 1 for T100a (point 1) ruled the case form: `tests.command` is `["/usr/bin/env", "node", "--experimental-strip-types", <test or reporter>, …]`, with no PATH and no host path in any case content.
- The same ruling (point 2) routed the gap to this coordinator fix, placed before T101.
- T100a's close adds the OPEN FINDINGS line on the in-loop test environment, with owner FIX.8. FIX.8's close appends its CLOSED line and opens D-FIX.8-1 (REC.2) for the readings it leaves.
- FIX.8 changes no `DEFERRALS.md` row at its insert.

**Before this ticket in the chain.** T100a to T100e (rows 101a to 101e, ADR-394 to ADR-399) are `reference-agent` test code under `test/legs/`, and change no package source. T100e's dry runs use the fixture backend, so nothing before T101 runs a case on the real sandbox.
- **This contract was drafted at 4e7eac6c** (T100a's insert, on T100's close b6c3decb). The coordinator re-anchors it at T100e's close.
- **Re-anchored at T100e's close** (253a00e6, by the coordinator at this insert):
  - **Every code anchor above still holds there:** `eval-path.ts:267–297` (the config literal :274–295), `test-command.ts:112`, :296 and :402–404, `spawn.ts:68–76`, `profile.ts:50–64` and :220, `compile.ts:164–170`, `verifier.ts:97` and :568–576, `runner.ts:277–287`, `credentials.ts:45` and :68, and `records.ts:46–58`. T100a to T100e changed no package source outside `reference-agent`.
  - **The versions there:** `sdk` 0.18.0, `verify` 0.4.2, `sandbox` 0.8.0 and `evals` 0.3.0, as drafted.
    - `reference-agent` is 0.9.0 (T100e's entry), and its `@heniochos/sdk` peer `^0.18.0` is now at `packages/reference-agent/package.json:36`.
    - The peer moves to `^0.19.0` with no bump of its own, as drafted. T100e's `bin`, `target-manifest.ts` and packed pins are unchanged by FIX.8.
  - **Evidence never holds a host path** (T100d's rule, ADR-397). A leg report or claim report writes Node's bin directory as `<node bin>`. This ticket's own records name no host path, and AC4's real case builds its PATH at run time.
  - **ADR-400** is the next free number (T100e's is ADR-399).
  - **The host-resource cap** in force when its START is written (worker ruling 6 for T100e, point 4, which replaced worker ruling 2 for T100e's relaxed cap) binds this ticket's worker while it stands, as its START gives.
- **The versions at the draft base:** `sdk` 0.18.0, whose one dependent is `reference-agent` (peer `^0.18.0`, `packages/reference-agent/package.json:33`), with a `workspace:*` dev edge; `verify` 0.4.2, `sandbox` 0.8.0, `evals` 0.3.0.

**What happened** (read at 4e7eac6c; notes.md § 1 gives the evidence):
- **The eval path sets no environment.** `configOf` (`packages/sdk/src/defaults/eval-path.ts:267–297`, its config literal :274–295) builds the in-loop `TestCommandConfig` with no `environment`.
- **So the allowlist is empty.** `TestCommandConfig.environment` is optional (`packages/verify/src/test-command.ts:112`), and the command passes `{ allowlist: { ...c.environment }, exposures: [] }` (:296).
- **So sandbox-exec starts with an empty environment.** The macOS start passes exactly that environment (`packages/sandbox/src/macos/spawn.ts:68–76`).
- **The effect.** `/usr/bin/env node` searches only its default path, finds no `node`, and exits 127. A non-zero exit with no receipt reads `assertion false`, a scored failure (`test-command.ts:402–404`).
- **The read roots.** The macOS profile reads only `SYSTEM_READ_PATHS` plus the profile's read allows (`packages/sandbox/src/macos/profile.ts:50–64`, :220), so the run's policy must also grant Node's own directory as a read root.

**The fix, in one line:**
- **The slot:** `sdk`'s `EvalRequest.testEnvironment?: { readonly PATH: string }`. It is checked before any subject starts, and carried by `configOf` into each subject's `TestCommandConfig.environment`. With no slot, the config is the landed one and the allowlist stays empty.
- **The read root:** the host's own `fs.read` permit over the running Node's bin directory, the directory `PATH` names, through the policy's landed path (`packages/authority/src/compile.ts:164–170`). No source change.
- **The verifier:** unchanged. Its spec's `environment` already reaches its command (`packages/evals/src/verifier.ts:97`, :568–576).
- **No check is weakened and no fallback is added:**
  - the host process's own environment is never read;
  - no production default fills the slot;
  - every record kind, schema and check stays.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, under `docs/planning/work/`, cited by path and SHA256):
  - **T100a's worker return 1,** `BUILD/returns/T100a-worker-return-1.md`, SHA256 `630d96d9734a42bda0cbb249d627d93070b88f0a9eed2f2acd93d680e73628da`: the evidence, the probes and the two smallest fixes.
  - **Worker ruling 1 for T100a,** `_coordinator/2026-12-14-T100a-worker-ruling-1.txt`, SHA256 `71e8d746be2547153c451bbed2fe56a8280f45598722f192157d3c00d119def1`: the case form (point 1) and the routing (point 2).
  - **This insert's drafter START,** `_coordinator/2026-12-14-FIX.8-drafter-start.txt`, SHA256 `7edfb57bef2a21a93bc45afc81d96cfbcffe4958a407da55f07e543e932c0059`: the scope, the evidence, the records and the size.
- **The drafter's notes** (`docs/planning/reviews/2026-12-15_insert-FIX.8/notes.md`):
  - § 1, the finding re-checked;
  - § 2, the slot, its keys and its refusals;
  - § 3, the record question;
  - § 4, the read root and the verifier;
  - § 5, the landed readers, the census and the kits;
  - § 6, the versions;
  - § 7, the size.
- **The ADRs** (committed; cited, never amended):
  - ADR-313, the eval path: decision 11 (the eval root and the absolute `cwd`), decision 13 (the forbid layer) and decision 14 (the subject's test command);
  - ADR-365 decision 3, `configOf`'s oracle mapping;
  - ADR-282, the test command and its receipt rule;
  - ADR-286, strong verification;
  - ADR-359, the oracle's placement;
  - ADR-215 decision 3, the spawn environment and its record of names;
  - ADR-216, the profile's reads;
  - ADR-290, the verifier's clean environment;
  - ADR-345 decision 1, the real cases' form and host safety;
  - ADR-388, FIX.5's minted environment, which the oracle never takes;
  - ADR-394, T100a's case form;
  - ADR-323, the sdk census;
  - ADR-340 decision 11, a peer range moved only for a depended-on package's minor;
  - ADR-392, FIX.7's, for the form of a fix insert.
- **The contracts** (committed): FIX.7's (`100e_FIX.7__scripted-response-slot.md`), for the form; T100a's (`101a_T100a__benchmark-case-set.md`), deliverable 1's case form; T101's (`105_T101__lv-01-composed-coding-eval-g0.md`), AC6 and AC9.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin):
  - REQ-ARCH-819 (:1198), REQ-ARCH-820 (:1199), REQ-SEC-108 (:2083), REQ-SEC-408 (:2155), REQ-SEC-409 (:2156), REQ-KRN-610 (:2884), REQ-KRN-618 (:2889) and REQ-EVAL-527 (:3711);
  - §3.4.1's LV-01 hold rule (:938).
- **Manifest:** `00_MANIFEST.md`'s `§ Cross-cutting invariants`, `§ Operating rules` and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (read at 4e7eac6c; re-confirm each at the tree the worker starts from):
  - **`sdk`:**
    - `src/defaults/eval-path.ts`: the module doc :1–14, `EvalRequest` :62–74, `Running` :104–110, `fail` :119–121, `check` :190–215, `configOf` :263–297, `subjectInputs` :299–321, `ask` :323–354, `walk` :376–445;
    - `src/defaults/eval-oracle.ts` (`caseOracle`);
    - `src/defaults/eval-scorer.ts`: `verifierRequirement` :171–184, the verifier's root :235 and placement :264;
    - `src/defaults/run-parts.ts`: `ORACLE_SUFFIX` :457, `oracleOf` :466;
    - `src/defaults/task.ts:117–126` (the oracle's `configDigest`);
    - `src/defaults/composed-run.ts:1559` (the test command's stored arguments, `{ argv }` only);
    - `src/defaults/host.ts:59`, :231 (the host's environment reader, which the slot never reads);
    - `src/defaults/live.ts:190`, :296 (the eval field);
    - `src/index.ts:79` (`EvalRequest`'s export) and `README.md`'s "The eval path" bullet (:392) and claims table (:549).
  - **`verify`:** `src/test-command.ts`: `TestCommandConfig` :96–119, the requirement :271–275, the exec :286–300, `configDigest` :358, `observe` :373–405.
  - **`sandbox`:** `src/macos/environment.ts:43–59` (the value checks, names only); `src/macos/spawn.ts:68–76`; `src/macos/profile.ts:50–64`, :216 (`process-exec` allowed whole), :220 (the reads), :221 (metadata on ancestors).
  - **`authority`:** `src/compile.ts:143–170` (`profileFor`'s read allows); `src/literals.ts:28–92`, :326–400 (`env` is a wrapper, and an `opaque` permit matches a decomposed command).
  - **`evals`:** `src/verifier.ts:96–97`, :242–247 (the spec's `environment`), :568–576 (its exec).
  - **Tests:**
    - `sdk`'s `test/eval-support.ts` (`evalWorld` :116–267, its `run` :159–182, `grant` :270–282, `caseRun` :288), `test/eval-path.test.ts` (the refusals :191–202, `runsIn` :43), `test/eval-oracle.test.ts:14–22` (the `createTestCommand` capture), `test/composed-support.ts` (`backend`'s `seen` :225 and :277, `authorityOf` :606–646, `depsOf` :648–720), `test/live-safety.test.ts:182` (`TESTS`);
    - `tooling/test/sdk-composed-containment.test.mjs`: the header :1–22, the hooks :135–157, `wrapped` :168–205, `realSandbox` :211–220, `contexts` :225–231, `real` :241–304, `scan` :324, the oracle-mapping real case :958–1015;
    - `tooling/test/mcp-sandbox.test.mjs:69–71` (the Node read root from `process.execPath`).
- **`DEFERRALS.md` rows** (read only): D-T94i-1 (readings 4 and 5), D-T87-4, D-T91-1 and D-T91-3, D-FIX.7-1 for the D-row form.
- **LEDGER:** `OPEN FINDINGS`: T100a's in-loop test environment line, and FIX.7's CLOSED line, for the form.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at T100's close as `_coordinator/2026-12-14-chain-notes-at-b6c3decb.md`, SHA256 `e6791054f628d0b8c68ae83f0f7fbca84378ba3f781fdea7d340ee94c21aa8bc`): T94i, T94n.3, T94o, FIX.7, T100 and "Records".

## In scope — deliverables

1. **The slot** (ADR-400 decisions 1 to 3). In `sdk`'s `src/defaults/eval-path.ts`:
   - **The member.** `EvalRequest` gains `readonly testEnvironment?: { readonly PATH: string }`, with a doc saying that it is each subject's in-loop test command's whole environment, that it holds `PATH` alone, that it is checked before any subject starts, and that none leaves the environment empty. The type is inline, so there is no new `sdk` export.
   - **The check,** at the top of `walk`, after the layout root and before the runner is built, so a refused request starts nothing. Each failure is refused `test_environment_invalid` through `fail`, with a reason naming the rule, never a value and never a key the caller gave:
     - not a plain object, or any key other than `PATH`: path `["testEnvironment"]`;
     - `PATH` not a string, empty, longer than 4,096 characters, holding a control character (U+0000 to U+001F, U+007F), or holding a span `findCredentials` finds: path `["testEnvironment", "PATH"]`;
     - a segment (split on `:`) that is empty, not absolute, or not normal (an empty, `.` or `..` component, or a trailing `/` on any segment but `/`): path `["testEnvironment", "PATH", <index>]`;
     - a segment equal to or inside the layout root (`defaultLayout(host.facts())`'s `root`, which holds every eval subject's and verifier's root, the run temp parent and the skill mounts, `host.ts:121`, `run-parts.ts:446`), or equal to, inside or holding the path of an `fs.write` grant (`permit` or `ask`) of the host's own policy layers (`inputs.runs.authority.policies`, each include read as `compile.ts:106–117` reads it, `dir/*` as the subtree `dir`), which reach every subject's write allows (`compile.ts:180–186`), so no subject can put a program on the command's path: the same path. Every comparison is made under `sandbox`'s case fold (ADR-360; `packages/sandbox/src/credentials.ts:68`, not a package export, so its one line is repeated here). The check is lexical: a link, or a spelling the fold does not join, is D-FIX.8-1 (5).
   - **The carriage.** The check reads `PATH` once into a string and checks that string, and `Running` keeps it, frozen, `{ PATH }` alone; an absent or `undefined` member is unset. `subjectInputs` passes it to `configOf`, which spreads `...(environment ? { environment } : {})` into the config literal. A resumed subject takes the cached inputs (`ask` :328–331), so it keeps the same config.
   - **Nothing else moves.** `check`, `fieldsOf`, the forbid layer, the scorer and every refusal code stay. No `node:` import is added (`sdk`'s import scan, `test/live-fields.test.ts:179–183`); `findCredentials` comes from `@heniochos/contracts`.
   - **The docs.** The module doc (:1–14) gains one line. `README.md`'s "The eval path" bullet gains one sentence and its claims table one row for the new case file, with no build words (`test/docs.test.ts:147–155`).
2. **The read root** (ADR-400 decision 5). No source change. A host grants Node's bin directory (`<node bin>`, `dirname(realpathSync(process.execPath))`, the directory the slot's `PATH` names) as a read root through its own user- or operator-layer policy, as an `fs.read` permit over `<node bin>/**`, which `profileFor` compiles into every placement's read allows (`compile.ts:164–170`).
   - **Narrower than `mcp-sandbox.test.mjs`' install root** (`dirname(dirname(NODE))`, :71), so an install prefix's global npm configuration (`<prefix>/etc/npmrc`, which the credential-file list's `**/.npmrc` does not match, `packages/sandbox/src/credentials.ts:45`) is never readable in the box.
   - The real case (AC4) shows that this alone suffices on real sandbox-exec, with the exec grant of `/usr/bin/env` under the subjects' root. If Node needs a read outside its bin directory, the worker stops (§ Notes, stop clauses).
3. **The verifier** (ADR-400 decision 6). No change. Its spec's `environment` reaches its command as its whole allowlist (`verifier.ts:568–576`), the spec flows from `request.verifier(record)` through the scorer's seams (`eval-path.ts:411–424`), and the spec's schema admits `PATH` (`verifier.ts:242–247`). A case for this is T91's (`tooling/test/verifier-sandbox.test.mjs:412`).
4. **The cases** (AC1 to AC5; notes.md § 5):
   - **`sdk`'s `test/eval-support.ts`:** `evalWorld` takes four optional, additive members: `seen` (passed to the fixture `backend`), `grants` (a function of the eval root, joined to the host's grants), `seams` (passed to the subjects' `seamsFor`) and `subjects` (the subjects' sandbox field in place of the fixture's). Every landed caller passes none of them and is unchanged.
   - **a new `packages/sdk/test/eval-environment.test.ts`,** listed in `test/live-safety.test.ts`' `TESTS`: AC1 to AC3, with `eval-oracle.test.ts`' capture of `createTestCommand`'s configs;
   - **`tooling/test/sdk-composed-containment.test.mjs`:** AC4, a new describe in ADR-345's one file for real cases.
5. **The mutants** (AC5). M1 to M8 are run and not committed.
6. **Versions and the records** (§ Notes, "Versions" and "The records"):
   - **`sdk` 0.18.0 → 0.19.0;**
   - **the peer range:** `reference-agent`'s `@heniochos/sdk` moves to `^0.19.0`, with no other version moving;
   - **the LEDGER's CLOSED line** for T100a's in-loop test environment finding;
   - **D-FIX.8-1** opened (kind D, REC.2), and a note on D-T94i-1;
   - **ADR-400.**

## Out of scope

- **`contracts` and the fixture format.** `BenchmarkCase`, the dataset version and every schema, kind and registry row stay. No case content holds a PATH or a host path. If the work needs a `contracts` or spec change, the worker stops and returns.
- **`verify`, `sandbox`, `authority` and `evals` source.** The test command's receipt rule (`test-command.ts:402–404`) stays: a command that never starts still reads `assertion false`. That reading is D-FIX.8-1's, for REC.2.
- **An operator-layer environment.** A policy-file member for it would be a `contracts` or `authority` schema change.
- **More keys.** A locale, `TZ`, `HOME` or `NODE_OPTIONS` stays out; adding a key is a later change with its own case.
- **`ts-05`'s stale reward file** (whether a workspace file reaches the verifier's clear). It is T100b's re-anchor question, and FIX.8's design does not touch it.
- **T101's policy files and leg driver.** T101 grants the read root and passes the slot in its own runs (its note).
- **The live legs.** No LV cell is claimed (T101 to T105, T121).

## Acceptance criteria

- [ ] AC1 — **The slot reaches the in-loop test command** (deliverable 1). On `evalWorld` with `seen`, an eval of case a in its own cell with `testEnvironment: { PATH: "/opt/fixture-toolchain/bin" }`:
  - **the command's environment is the slot:** every command whose argv[0] is `EVAL_CHECK` reaches the backend with `environment.allowlist` deep-equal to `{ PATH: "/opt/fixture-toolchain/bin" }` and `environment.exposures` `[]` (the validator's dispatch may add its minted `credentials`, `composed-run.ts:1084`);
  - **the config holds it:** every captured `TestCommandConfig` has `environment` deep-equal to `{ PATH: "/opt/fixture-toolchain/bin" }`, and its `oracleFiles` and placement are as `eval-oracle.test.ts` asserts them;
  - **the verifier keeps its spec's:** every `VERIFY` command's allowlist is its spec's `{ PATH: "/usr/bin:/bin" }`;
  - **the subject still passes:** its terminal carries `verification: { required: true, status: "passed" }`;
  - **no record holds the value:** the string `/opt/fixture-toolchain/bin` is in no record of the subject's or the scoring run (their events as JSON) and in no content those records reference.

  At 4e7eac6c the slot is not a member and the allowlist is empty, so the first leg fails. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **Unused, nothing changes.** The same eval with no `testEnvironment`, in a world whose host environment reader holds `PATH` (`live-support.ts`' `world()` gives `/usr/bin:/bin`):
  - every `EVAL_CHECK` command's allowlist is `{}`;
  - every captured config has no `environment` key, so its `configDigest` is the landed one;
  - every landed case of `eval-path.test.ts`, `eval-oracle.test.ts`, `eval-oracle-mutant.test.ts`, `composed-wrapper.test.ts`, `composed-placements.test.ts` and `composed-mount.test.ts` passes unchanged.

  So an unset slot is the landed path, and nothing reads the host's own environment. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **Refused before any subject starts.** Each request below is refused `test_environment_invalid` at its path, the store's run count is unchanged (`runsIn`), the request's `datasets.get` is never called (a counting wrapper), and the refusal's JSON holds neither the value nor any key the caller gave:
  1. a key other than `PATH` (`{ PATH: <good>, HOME: "/h" }` and `{ NODE_OPTIONS: "--x" }`), and a non-object: `["testEnvironment"]`;
  2. `PATH` empty, and `PATH` holding a control character: `["testEnvironment", "PATH"]`;
  3. a credential-shaped value, a segment holding `fakeCredential("npm-token", 81)` (the worker confirms `findCredentials` finds its span): `["testEnvironment", "PATH"]`;
  4. an empty segment (`/a::/b`), a relative one (`bin`), and a non-normal one (`/a/../b`): `["testEnvironment", "PATH", <index>]`;
  5. a segment inside the layout root (`<eval root>/subjects/x/bin`), the same with the layout root's last component upper-cased, and a segment under a user-layer `fs.write` permit outside the layout root (`grants` adding `fs.write` over `<home>/tools/**`, the segment `<home>/tools/bin`, `<home>` the world's host home): `["testEnvironment", "PATH", 0]`.

  A good slot over the same world then runs (AC1's eval), so the checks refuse only what they name. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **A TypeScript protected test passes in-loop on real sandbox-exec, through the eval path** (deliverable 2; ADR-345's form). In `tooling/test/sdk-composed-containment.test.mjs`, a new describe "the eval path's in-loop test environment on real sandbox-exec", two cases, each its own `evalWorld`:
  - **The world.** The subjects' sandbox is the composition's real one (`evalWorld`'s `subjects`, a function of the started composition), wrapped as `realSandbox` wraps it with no `allow` or `route` option, so the wrap adds no variable, each subject's run pushed to `cases` for the teardown; the subjects' seams are `contexts()`; the verifiers stay on the fixture backend.
  - **The case.** One sealed case in T100a's ruled form: `src/answer.ts` exporting a typed constant; `tests/check.ts`, a TypeScript test with a type annotation that imports `../src/answer.ts`, checks it and prints the receipt line `{"assertions_executed":1,"assertions_failed":0}`; `tests.command` `["/usr/bin/env", "node", "--experimental-strip-types", "tests/check.ts"]`; `receiptKey` `assertions_executed`. No case content holds a PATH or a host path.
  - **The host.** The user layer grants `exec` of `/usr/bin/env` under `<eval root>/subjects/**`, and `fs.read` over `<node bin>/**`. `<node bin>` is `dirname(realpathSync(process.execPath))`, computed at run time from `mcp-sandbox.test.mjs:70`'s `NODE`; it is both the PATH and the read root.
  - **The pass case:** with `testEnvironment: { PATH }`, the subject's terminal carries `verification: { required: true, status: "passed" }`, its test command's `verify.requirement.verdict` is passed, each oracle command completed with exit 0, and `scan` finds the PATH value in none of the subject's records but its `authority.grants.bound`, which holds it only as the host's read grant's path (`<node bin>/**`; the probe record holds the profile's digest alone, `packages/sandbox/src/records.ts:46–58`; the scan takes records by kind first, since `scan` reports them as one bucket, `sdk-composed-containment.test.mjs:324–332`), and in none of its captured content or the model's request bodies.
  - **The control case:** the same eval, in its own world and cell, with no `testEnvironment`, never passes. Its terminal's `verification.status` is not `"passed"`, and every oracle command exited non-zero.
  - **Host safety:** the file's own form (`no-network.ts` first, the teardown's group kill and stray check, a signal death failing the case with its facts, as `real()` does). The scoring run's reading is not asserted; its verifier is the fixture's.

  At 4e7eac6c the pass case cannot be written (the slot is not a member), and its legs fail under M1. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The mutants,** each failing its named cases. They are run and not committed, and the PR names each mutant, its diff and its failing cases:
  - **M1, the slot ignored** (`configOf` spreads nothing): AC1's first two legs and AC4's pass case;
  - **M2, a hidden default** (an unset slot takes the host environment reader's `PATH`): AC2's first leg;
  - **M3, the key check dropped:** AC3.1;
  - **M4, the segment form check dropped:** AC3.4;
  - **M5, the subject-writable check dropped,** run in turn as three variants (the layout root, the fold, the host's write grants), each killed by its own case of AC3.5;
  - **M6, the credential check dropped:** AC3.3 (the sandbox would refuse later, after subjects start);
  - **M7, the check moved into `ask`,** at each subject's start: AC3's code legs (the runner answers `subject_not_started`, `packages/evals/src/runner.ts:277–287`; `ask` refuses before `startRun`, `composed-engine.ts:789–795`, so the run count does not move) and its `datasets.get` leg;
  - **M8, AC4's read grant dropped** from the case's host: AC4's pass case.

  Each mutant builds before its run is read (chain notes, T97b). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **No other landed assertion changes, and the gate passes** on the final tree in the build's forms.
  - **Every other landed assertion passes unchanged.** The PR lists each file that reads the changed paths (notes.md § 5):
    - **in `sdk`:** `eval-path.test.ts`, `eval-oracle.test.ts`, `eval-oracle-mutant.test.ts`, `composed-wrapper.test.ts`, `composed-placements.test.ts`, `composed-mount.test.ts`, `reexports.test.ts` (`EvalRequest`'s name), `live-fields.test.ts` (the import scan), `live-safety.test.ts`, `docs.test.ts`, and every other `sdk` case;
    - **in `verify`, `sandbox` and `evals`:** every case, their sources unchanged;
    - **in `tooling/test/`:** `sdk-composed-containment.test.mjs` but its new describe, `sdk-composed-macos.test.mjs`, `verify-protected.test.mjs`, `verifier-sandbox.test.mjs`, `mcp-sandbox.test.mjs`, and every other case;
    - **in `reference-agent`:** every case, `test/legs/` among them;
    - **the kits:** the composition census (`sdk`'s `test/census.ts`) and `tooling/test/composition-census.test.mjs` (krn-224); krn-221's member kits.

    If another must change, the worker stops and returns.
  - **The gate:**
    - forced typecheck;
    - the forced matrix on both Node lines, with `pnpm test:tooling` (AC4 runs there, under the file's 120 s per-case bound);
    - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
    - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
    - **`pnpm api` drift and semver:**
      - `sdk` 0.19.0, its `api/index.api.json` moving only `EvalRequest`'s member (and its doc digest), and its `api/package.api.json` its version line only;
      - `reference-agent` moving only its peer range;
      - every other package unmoved.

      The lockfile does not move: it holds only the `workspace:*` dev edge (ADR-340 decision 11). If the gate sizes anything else, the worker stops and returns;
    - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
    - the composition census passes, with no entry added;
    - krn-221's member kits pass unchanged;
    - both sweeps;
    - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.
  - **Host safety:**
    - the fixture backend in AC1 to AC3; real `/usr/bin/sandbox-exec` only in AC4's two cases, in the landed real file's form, run only as the gate runs it;
    - `no-network` first in each file;
    - loopback only;
    - per-test temporary roots and no real home;
    - no wall-clock sleep;
    - fake credentials only;
    - the PATH value never enters a committed file, the PR, the run ledger or the ADR; any text that must name it writes `<node bin>`.

  The PR records the size against this budget, read at up to 1.75 times, with a per-file breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR owned: one (ADR-400). It records:
  1. **the slot:** `EvalRequest.testEnvironment`, why the eval request (beside `verifier(record)`, which carries the verifier's environment), and not the host's `LiveRuns` or the operator layer;
  2. **the closed key list and the refusals,** checked in `walk` before any subject starts, echoing no value and no caller key;
  3. **the carriage:** `configOf`'s spread, the resumed subject's cached inputs, and why an unset slot is the landed config;
  4. **the record:** the sandbox records the name `PATH` alone (ADR-215 decision 3); the slot's value reaches the records only inside the test command's `configDigest` and the oracle's identity (`task.ts:117–126`), beside the absolute `cwd`; the composed run stores `{ argv }` only; the read root, the same directory on a real host, is host policy data, recorded in plain form in every run's `authority.grants.bound` under that host policy (the subjects', the scoring runs' and any other run's), as every granted path is, the probe record holding the profile's digest only, never as the slot; nothing reaches case content, a dataset digest or committed evidence;
  5. **the read root:** the host's `fs.read` permit, no source change, and that it reaches every placement of the run, the subject's own commands included (read-only);
  6. **the verifier:** unchanged; a spec that carries `PATH` makes its `instrumentDigest` host-specific, as D-T94i-1's reading (4) records for its `cwd`;
  7. **the real case's evidence:** what Node needed under the box, and its time on both Node lines;
  8. **the versions** and the peer range;
  9. **what it leaves,** as D-FIX.8-1's readings.

  It cites, never amends, ADR-313, ADR-365, ADR-282, ADR-286, ADR-359, ADR-215, ADR-216, ADR-290, ADR-345, ADR-388, ADR-394, ADR-323 and ADR-340, and names its consumers (§ Notes). It says that no `@heniochos` package has been published, so the fix lands at these pre-release versions. *(agentic · layer: engineered)*
- [ ] AC8 — **The records** (deliverable 6). At the close:
  - **the LEDGER's CLOSED line** for T100a's in-loop test environment finding, in FIX.7's CLOSED line's form, citing `(<change>; ADR-400)` (ledger lines § 6.2);
  - **opened:** D-FIX.8-1 (kind D, REC.2), with ADR-400's readings (ledger lines § 6.1);
  - **noted:** D-T94i-1 (ledger lines § 6.1);
  - **no other row** takes a note or a flip.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

The manifest's generated index keeps this requirement at T91. This ticket stamps it as a part:
- **REQ-EVAL-527:** the clean environment of the eval's in-loop protected test is given by the evaluation's request, independently of the subject. It holds `PATH` alone, no directory a subject can write (by path, under the case fold; links are D-FIX.8-1 (5)) and no credential, and is checked before any subject starts (ADR-400 decisions 1, 2 and 4).

The legs stay theirs: T101 at GATE-LIVE-0 under G0-01t (D-T91-3), and T121 at GATE-LIVE-1. § Notes names the ids this ticket binds but does not stamp.

REQ-EVAL-527

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `sdk` assembles the test command's existing `environment` member and adds no mechanism (REQ-DX-110);
  - the slot is a member of an existing export;
  - no new graph edge, and no `node:` import outside the host port.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **the slot honoured:** AC1 and AC4, with M1;
  - **no hidden default:** AC2, with M2;
  - **one key:** AC3.1, with M3;
  - **a normal, absolute path:** AC3.4, with M4;
  - **no subject-writable directory:** AC3.5, with M5;
  - **no credential:** AC3.3, with M6;
  - **before any subject starts:** AC3, with M7;
  - **the read root needed:** AC4, with M8;
  - **unchanged:** the sandbox's fingerprint and credential-pattern refusals, its record of names, the oracle's protection and every forbid layer.
- **one ledger identity:** every record kind and schema is unchanged.
- **secrets:** fake credentials only; no credential, secret reference or exposure enters the slot.
- **confidentiality:** no host path enters case content, a dataset digest or committed evidence (AC6's host-safety list).
- **live-first acceptance:** no LV cell is claimed.
- **reserved strings:** `test_environment_invalid`, new; every landed code exactly as landed.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 to § 4 give the evidence; the coordinator rules any other at the insert):
  1. **Why the eval request.**
     - The verifier's environment is already the request's, through `verifier(record)`'s spec, so both instruments' environments come from the same caller, per eval.
     - `LiveRuns` would bind it for every eval of an engine, and the eval path discards the host's `verification` (`eval-path.ts:303`).
     - An operator-layer member would need a policy schema change.
     - The slot is not case content, so it reaches no dataset digest.
  2. **Why `PATH` alone.** It is the one variable the ruled case form needs. An unset locale is deterministic, and the cases print counts only.
  3. **Why the layout root and the host's write grants.** A subject writes only under its root and run temp, both in the layout root, and under any host `fs.write` grant, which `profileFor` gives every `exec` placement (`compile.ts:180–186`); compared under the fold, no admitted `PATH` directory is one a subject writes. The profile allows `process-exec` whole (`profile.ts:216`), so a planted `node` would run.
  4. **Why no key is echoed.** A refusal names `PATH` and a segment's index only, so a caller's mistaken value or key never reaches a refusal, a log or a record.
  5. **Why no source change for the read root.** `profileFor` compiles every permitted `fs.read` grant into each placement's read allows. The oracle's placement, the subject's and the verifier's all take the host's layers. The workspace form (`mcp-sandbox.test.mjs`) would grant writes on an `exec` placement.
  6. **Why the bin directory.** It is all `/usr/bin/env` and the `node` binary need, and it keeps the install's prefix (its `etc/npmrc` and global packages) out of every placement's reads.
- **The consumers.** No source outside `eval-path.ts` reads the slot. The verifier, the scorer, the census and the engine are unchanged.
- **The census and the kits.**
  - **The composition census** (ADR-323) stays passing, with no entry added. No shipped component and no `RunEnv` seam is new, and no census cell reaches the eval path.
  - **krn-224 and krn-221's member kits** run unchanged.
  - **AC4 runs in `pnpm test:tooling`** (vitest, `tooling/vitest.config.mjs`, 120 s a case), inside `pnpm test:matrix` on both Node lines (v24.22.2 and v26.13.0), and in LV-11's plat-100. Expected: about 5 to 30 s per case on each line. T94n.3's real cases took 1.0 to 10.9 s, and an eval adds the engine, the subject's model step and one fixture scoring run. Past 120 s on either line, the worker stops; no whole-tree bound is added.
- **Versions** (notes.md § 6):
  - **`sdk` moves 0.18.0 → 0.19.0.** `EvalRequest` gains an optional member, a signature change, the minor digit in 0.x (chain notes, T68; FIX.7's `ModelRouteRequest`).
  - **The dependent's peer range moves** by ADR-340 decision 11's rule, with no bump of its own: `reference-agent`'s `@heniochos/sdk` to `^0.19.0`.
  - **Unchanged:** `verify`, `sandbox`, `authority`, `evals`, `contracts` and every other package.
- **ADR owned:** ADR-400 (AC7). Its consumers are:
  - **T100b,** whose verifier spec passes `environment: { PATH }` (its note, placed at its own insert);
  - **T101,** which passes the slot and grants the read root in its LV-01 runs, and reads `ts-03`'s in-loop verdict by D-FIX.8-1;
  - **T102, T103, T104 and T105,** whose runs use T100a's cases;
  - **T121,** the re-checks at GATE-LIVE-1;
  - **REC.2,** for D-FIX.8-1's readings.
- **The records.**
  - **At the insert** (by the coordinator):
    - no `DEFERRALS.md` row changes;
    - T101, T102, T103, T104, T105, T121 and REC.2 take notes (ledger lines § 5).
  - **At the close** (ledger lines § 6):
    - the CLOSED line;
    - **D-FIX.8-1** (kind D, REC.2) opened;
    - D-T94i-1 noted;
    - no other row takes a note.
- **The outdated statements.** Each is recorded without an edit of a landed record:
  - **ADR-313 decision 14's test command** lists no environment. ADR-400 adds it, and ADR-313 takes no line (BM-ADR-01).
  - **ADR-313's Consequences** ("No real-backend case is added"): still true of `sdk`'s suite. AC4 is in `tooling/test/`, ADR-345's one file.
- **The ids this ticket binds but does not stamp:**
  - REQ-SEC-108 and REQ-SEC-408 (T61's: an explicit allowlist with recorded names, never the parent's environment, which the slot keeps);
  - REQ-SEC-409 (T61's: the spawner's value refusals, which still run);
  - REQ-ARCH-820 and REQ-KRN-610 (T91's and T87's: the slot removes one cause of an instrument failure scored as a task failure; the receipt rule's reading is D-FIX.8-1's);
  - REQ-KRN-618 (T87's: the validation effect's own authority, unchanged);
  - REQ-DX-110 (T94's: `sdk` assembly code, no mechanism).

  The PR names them.
- **The spec.**
  - REQ-SEC-108 and REQ-SEC-408 ask for an explicit allowlist, never the parent's environment. The slot is an explicit allowlist the evaluation gives, and the host's environment is never read.
  - REQ-EVAL-527 asks for a clean environment independent of the subject. The slot comes from the request and refuses a directory a subject can write.
  - REQ-SEC-409's value checks still run in the spawner.
  - REQ-ARCH-820 makes instrument failures not-scorable. The slot removes the eval path's cause of one; the receipt rule's reading of a command that never starts is D-FIX.8-1's.

  No requirement is contradicted, no spec change is needed, and no `contracts` type changes.
- **Ruled:**
  - **By worker ruling 1 for T100a:** the case form (point 1) and the routing to this fix before T101 (point 2).
  - **By this insert's START:** the place, the ADR, the scope, the host-safety rules, the versions' sizing, the census and the kits, and the size.
- **Review points** (the drafter's choices, for the coordinator):
  1. **The slot's place:** the eval request (design point 1). The alternatives are a `LiveRuns` member or a host input.
  2. **The key list:** `PATH` alone (design point 2).
  3. **The read root reaches every placement.** A host `fs.read` grant is not per placement, so the subject's own commands can read Node's bin directory too. It is read-only and holds no secret. D-FIX.8-1 (3) records it.
  4. **The refusal code:** `test_environment_invalid` is new. `config_invalid` at the same paths is the alternative.
  5. **The no-start reading** stays verify's (D-FIX.8-1 (1)). Changing it in FIX.8 would move a landed predicate and `verify`'s version.
  6. **AC4's world:** `evalWorld` over the composition's real sandbox, not `real()`, because the case must go through `k.c.eval`. No landed case runs the eval path on the real backend, so AC4 comes first (§ Size).
- **Points left to the worker,** each recorded in the ADR:
  - the check's helper name and its exact reasons;
  - the new file's helper names, world labels and cells;
  - AC4's case text, its world labels and whether a case-local `package.json` is needed (a stop clause below);
  - the mutants' exact diffs.
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion would change, or a landed predicate would move (AC6);
  - a `contracts` schema, type or registry row, the fixture format, or the spec would need to change;
  - a source change outside `sdk`'s `src/defaults/eval-path.ts`, beyond the README, the `package.json` files, the API reports, the test support, the new and changed tests and the records;
  - AC4 needs more than the slot, the `fs.read` grant over `<node bin>` and the `exec` grant to pass: a further read (Node's install prefix, or its package scope lookup above the workspace, among them), a system read path, another key, or a case-local file that T100a's cases do not hold. The worker returns with the denial, its path written relative to `<node bin>` or the world's root, never widening the profile;
  - AC4 takes over 120 s on either Node line;
  - the PATH value appears in a record other than `authority.grants.bound`, in captured content or in output (AC1's last leg, AC4's scan);
  - either Node line refuses `--experimental-strip-types`;
  - the gate sizes a version other than § Notes' "Versions";
  - the measured count at the checkpoint passes the stop-past figure (§ Size).
- **Host safety:**
  - the fixture backend in AC1 to AC3;
  - real `/usr/bin/sandbox-exec` only in AC4, in ADR-345's file and form, run only as the gate runs it;
  - `no-network` first;
  - loopback only;
  - per-test temporary roots and no real home;
  - no wall-clock sleep;
  - fake credentials only;
  - the PATH value computed at run time and never written down (AC6).
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at 4e7eac6c, against the tree the worker starts from (FIX.8's insert commit on T100e's close);
  - `sdk` 0.18.0 and `reference-agent`'s peer `^0.18.0`;
  - that T100b to T100e moved no package source;
  - spec :938, :1198, :1199, :2083, :2155, :2156, :2884, :2889 and :3711.
- **Hints from earlier gates** (not requirements):
  - **READMEs.** `sdk`'s README sentences avoid the build words `docs.test.ts` refuses (:147–155): ticket, ADR and decision ids among them.
  - **Imports.** `sdk`'s import scan admits `node:` built-ins only in `host.ts`, `sidecar.ts` and `policy-files.ts`; split the path with string operations (chain notes, T94o).
  - **Evals.** On one engine, a repeated trial id replays, and the eval then refuses `trial_unknown`; give each eval its own cell (chain notes, T94i).
  - **Real cases.** A command killed by a signal fails the case with its facts, never a pass (ADR-345); a gate under heavy outside load has failed landed real cases before (chain notes, FIX.7). Rule each by addendum 9.
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e). The `sdk` suite took 250.6 and 267.9 s at T100's gate.
  - **Mutants.** A mutant's kill must be its case's own assertion, and a mutant must build before its run is read (chain notes, T97b).
  - **Commands.**
    - Name binaries by absolute path, and check `pwd` inside the worktree.
    - Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69).
    - Give every validator run `--json` into scratch.
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4). ADR-400 supersedes no clause, so no landed ADR takes a line.
  - **Watched gates:** the composition census; krn-221 (the kit-run-threw finding, owner REC.2); the SIGABRT and death-case findings in the containment file (owner REC.2).
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the source and the cases apart (notes.md § 7). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `sdk`'s `src/defaults/eval-path.ts`: the member and its doc 6, the check 38 (keys and value 8, segments 12, the layout root and the fold 7, the host's write grants 8, the credential 3), `Running`'s field 1, the call in `walk` 2, the carriage 4, the module doc 1 | 52 | 177 | 151 |
  | `sdk`'s `README.md` (a sentence and a claims row) and `package.json` | 4 | 14 | 12 |
  | `reference-agent`'s `package.json` (the peer) | 1 | 3 | 3 |
  | **source** | **57** | **194** | **165** |
  | `sdk`'s `test/eval-support.ts`: the four options 12 | 12 | 41 | 35 |
  | `sdk`'s `test/live-safety.test.ts` (`TESTS`) | 1 | 3 | 3 |
  | `sdk`'s `test/eval-environment.test.ts` (new): header and imports 18, the capture 8, AC1 32, AC2 18, AC3 51 | 127 | 432 | 368 |
  | `tooling/test/sdk-composed-containment.test.mjs`: imports 4, the case and its world 24, the pass case 24, the control 14 | 66 | 224 | 191 |
  | **cases** | **206** | **700** | **597** |
  | **FIX.8** | **263** | **894** | **763** |

  The API reports and the lockfile are generated, or unmoved, or not counted. M1 to M8 are run, not committed.
  - **At the measured rates, by class:**
    - **the source** at FIX.5's 1.6 to FIX.7's 2.5: about 91 to 143;
    - **the cases** at FIX.5's and FIX.7's 2.5: about 515;
    - **together:** about 606 to 658. FIX.6's 1.8 overall gives about 473, T100's 2.3 about 605, and FIX.7's 2.5 about 658.
    - No measured rate puts FIX.8 past the read budget of about 1,050.
- **The worker's checkpoint.**
  - **What comes first:** the source, `eval-support.ts`' options and AC4 (the real case, the riskiest), with the versions. That is about 135 raw, about 459 at 3.4 times and about 392 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 128 raw: the new `sdk` file (AC1 to AC3) and `TESTS`.
  - **The stop-past figure.** If the measured count is above about 539, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 539 is 1,050 × 459 / 894, so the stop catches a rate above about 4.0 times (539 / 135).
    - The measured count is compared as it stands, never multiplied.
    - Past about 900 measured lines in all, the named cut is taken.
  - **The named cut.** On a PLAN-CHECK, or past 900, AC2's config leg and the `createTestCommand` capture go out (about 14 raw, about 48 at 3.4 times). AC2 keeps the empty allowlist and the landed eval cases, and AC1 keeps the command's environment. The PR says so.
  - **No split is planned:** the whole is about 894 at 3.4 times, under the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.**
  - T100a's worker found that no case's protected test can start in an eval subject's verify loop on real sandbox-exec: the eval path gives the test command an empty environment.
  - Worker ruling 1 for T100a ruled the case form and routed the fix here, before T101.
  - So LV-01's verify attempts at GATE-LIVE-0 run the case's protected test, and an instrument that cannot start is not read as the subject's failure for want of a PATH.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
