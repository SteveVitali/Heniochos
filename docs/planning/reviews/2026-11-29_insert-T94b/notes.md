# T94b drafter's notes

Drafted by a fresh Claude Code context (claude-opus-5-5, xhigh), START verified at SHA256 `df62af38…e19d`, starting 2026-11-28T19:18:37Z. Every source was read at the fixed commit 747d98b (T93b's close) through `git show`, `ls-tree` or `grep`. Nothing in the build worktree was read, and no git command ran there.

Inputs re-hashed, all equal:
- the plan check, `f4858ada…0b4`;
- the run-ledger plan, `f991536d…160`;
- ruling 1, `a9ba588a…1d0`;
- ruling 2, `38e8e59c…bc`, from the coordinator's mid-task note;
- the second plan check, `a3197f95…24c`, which ruling 2 cites.

## The five questions

### 1. The seven fields (spec §3.2, spec:874–882)

| field | §3.2 kind | binding at 747d98b | whose |
|---|---|---|---|
| `engine` | `createEngine()` in process | `@heniochos/kernel` `createEngine(config, deps)` (`engine.ts:115`; `EngineConfig` :60–66, `EngineDeps` :67–74), started by the supervisor's engine port with `EngineStart`'s store id and gate | T94b binds the field; its `EngineDeps` production values (the ledger-backed `ReceiptJournal`, T31's `EngineAuthority`, the request committer) are D-T77-4's, and `methods`/`launch` D-T79-8's, both T94h |
| `model` | `ModelClientRef<'anthropic-messages'>`, Haiku 5.5 through a brokered credential handle | `@heniochos/model` `createModelClient` (`client.ts:72–98`) over `@heniochos/model-aisdk` `createAiSdkBackend` (:223), on `ANTHROPIC_MESSAGES`, with every call's `CredentialHandle` (`contracts/src/model/seams.ts:31–48`) from `@heniochos/egress` `brokeredHandle` (`secrets.ts:428–443`) admitted by `admitCredentialHandle` (:445); `fetch` over `EgressBrokerHandle.routeBase` (`client.ts:177–228`) | T94b; the model reference comes from the definition's `inputs.model` (`sdk/src/defaults/coding.ts:161–163`); no real model id, price or snapshot is committed (D-T35-3, the legs'); the per-run `identify`/`content` are D-T44-8's (unrouted, see below) |
| `sandbox` | `SandboxBackendRef<'macos-sandbox-exec' \| 'linux-helper' \| 'windows-refusal'>` | `@heniochos/sandbox` `createSandbox({run}, deps)` per run (`sandbox.ts:209`, `SandboxDeps` :95–109) with `deps.macos` = `@heniochos/sandbox/macos` `createMacosBackend` (`backend.ts:226`), `platform: macosFacts` (`host.ts:61`), `guard: spawnGuard(...)` (`environment.ts:136`) | T94b (D-T61-4); Linux is T108/T109; Windows refuses at the layout (`layout.ts:54–60`); the core's `record` is D-T46-7's and `authorizations` D-T55-6's |
| `store` | `StoreScopeRef<'sqlite'>`, one transactional store per scope | `@heniochos/ledger/sqlite` `openSqliteStore({scope, path})` (`sqlite.ts:98–108`, :287) at `StoreRoots.ledger`, under `@heniochos/ledger` `createLedger` (index :110) | T94b |
| `keystore` | `CustodyProcessRef`, the custody child process | T94a's sidecar: T32's `serveCustody` (`keystore/src/ipc.ts:77`) beside T59's `serveBroker` in one child; the supervisor's custody port starts it over `CustodyRoots` | T94a builds the entry point and starter (SD-182); T94b binds them as the field and the custody port |
| `egress` | `EgressBrokerRef<'minimal'>`, deny-by-default, model-provider route preset | the same child's broker module (`serveBroker`, `broker.ts:284`), reached through `connectBroker` (`client.ts:248`); `EGRESS_PRESET_IDS.anthropicMessages` (`presets.ts:28`) on the model route | T94a hosts it; T94b binds the field and the model route; the broker client's per-run deps are D-T59-5's bindings half (T94e) |
| `eval` | `EvalPathRef<{dataset; 'test-command'; 'local-task'; 'separate'}>` | `@heniochos/evals` `createLocalTaskRunner` (`runner.ts:248`) and `createScoringRuns` | **T94i's** (D-T91-5, D-T92-3, T94 AC6). Constructing the runner *is* D-T92-3's binding (the engine, credential, `wake`, `reader`, `open`, `seams`), so nothing of it is left to bind here. T94b's type holds six fields, and T94i adds `eval` additively. |

### 2. The start order

T85's `createDeploymentSupervisor` (`supervisor.ts:213`):
- `start` loops over `DEPLOYMENT_ROLES` = custody, store, engine (`profile.ts:24`; `supervisor.ts:446–451`);
- `launch` refuses a role while an earlier one is not ready, with `before.find((r) => roles[r] !== "ready")` (:306–314). So no store or engine starts while custody is not ready, and `refuseStart` stops what started (:423–427);
- the gate's `admit` answers `admitted` only in `ready` (:265–271);
- its `call` and `verify` refuse `custody_unavailable` without a ready custody, and `verify` refuses `token_stale` across generations (:272–302).

The tests are `packages/deployment/test/supervisor.test.ts`:
- :41–64, "starts custody, then the store, then the engine, each with only its own paths, and is ready";
- :66–79, "admits no engine while custody is not ready, then starts once custody is (HOST-05h's shape)";
- custody loss at :135–221 and drain at :223–261.

All of these run over fakes. T94b's AC2 re-runs the shape over the composition's real ports: T94a's sidecar, the SQLite file and `createEngine`, in a temporary home.

### 3a. D-T85-3: the host port

Deployment imports `contracts` only, so `HostPort { facts(): HostFacts }` (`layout.ts:10–20`) has no production binding. D-T85-3 asks for the one production port that reads the platform and the real home, together with the custody, store and engine bindings.

**The rule.** One `sdk` module reads `process.platform` and `homedir()` when it is called, never at import, along with the orchestrator's environment and, after ruling 2, the installed release. Every test injects its readers over a per-test temporary root, and no test calls the production readers. A host-safety source scan, T85a deliverable 7's model, holds every other `sdk` module free of `homedir`, `userInfo`, `process.env`, `process.platform`, `import.meta.resolve`, `node:fs`, `node:os` and `~` literals, with a `homedir()` mutant.

**Evidence.**
- ADR-279 and the layout comment (`layout.ts:1–6`) put the production port with the composition.
- T85a's chain notes record its host-safety scan with three mutants.

### 3b. D-T61-4: the macOS backend's wiring

The row's 2026-11-19 note leaves the composition half OPEN:
- the variant from the mode;
- `MacosBackendDeps.record` bound to the sink, read back by T39's gate on a real store;
- `macosFacts`;
- the start-up secrets, the fingerprints, `spawnGuard`, the roots and the temp parent.

The kernel half is met: `AdmissionRequest` hands `mode` and the part `sink` (`wiring.ts:113–120`), and `mode` is `read-only` or `plan` (`contracts/src/sources/loop.ts:52`).

The backend's own defaults are the hazards the composition must override:
- `environment` defaults to Node's process environment (`backend.ts:253`);
- `facts` defaults to `macosFacts()` (:255).

**Is real `sandbox-exec` needed?** Yes, for three clauses:
- the variant, since `read-only-workspace` drops workspace writes only under the rendered profile (`profile.ts`);
- the fence's record, since `createProcessGroupFence` (`backend.ts:903`) stops a real process group and records through the recorder;
- the probe's custody targets under the composition's roots.

The imported-secret and fingerprint refusals happen before any spawn (`backend.ts:419–423`; `environment.ts:136`), but they must be shown on the same real backend.

**The pattern.** T89a's tooling test, `tooling/test/verify-protected.test.mjs:1–13`: real `/usr/bin/sandbox-exec`, per-test temporary roots of fake files, binaries by absolute path, the test's own process dialling nothing, and teardown signalling only the process groups the fence registry recorded. That is T61's `LOCAL_CASES` discipline, which T61's chain notes record. T82a's `mcp-sandbox.test.mjs` is the same pattern for a long-lived session. It is not needed here.

**T39's gate.** The effect gate's fence step accepts a stop only when each proof is a committed record on the run's own stream, else `stop_evidence_unrecorded` (`effects/src/gate.ts:1100–1135`). That is how "T39's gate reads it back as proof".

### 4. T8's graph check and the import scan

T8's graph check is `plat-410.adoption-graph` in LV-11. It runs:
- `tooling/graph/isolation.mjs` (:303–356): `deep-import` for a specifier its package's `exports` does not name; `undeclared-heniochos-import` with the edge rules; `r0.unknown-package`; and `r6.third-party-runtime-import`;
- `tooling/graph/gate.mjs`'s `sdk-non-reexport` (:292–301), which allows local code only under `src/defaults/`.

`sdk`'s row 52 lists every package a field imports as a C0 edge. T94's D1 adds the nine edges `sdk` lacks at 747d98b (ledger, model, tools-mcp, kernel, evals, keystore, egress, documents-yaml, deployment; the run-ledger plan's "Requirements" paragraph). So T94b adds none. A missing one is a stop.

The import scan is an `sdk` test listing the assembly modules' imports. Each must be a `@heniochos/*` entry or subpath its package exports and that row 52 lists at C0, or a `node:` built-in in the host module only. Mutants: a deep import, an undeclared package, and a relative import leaving the package.

## My choices

- **Slug:** `live-core-assembly-and-start-order`. File `095b_T94b__live-core-assembly-and-start-order.md`, sequence 95b, phase `1a · measurement+surfaces` (T94's), and depends on T94 and T94a.
- **Budget:** 1,000 changed lines, read at up to 1.75 (about 1,750). The plan check's slice says about 1,050, and ruling 2's digests add about 100 more. My per-file figures give 1,250 to 1,700, with a centre near 1,450. Recent tickets ran 17–90% over.
  - First cut: AC5's fence-record case, to T94f, about 110.
  - Second cut: AC6's replay run, to T94d with D-T44-8, about 60.
- **The requirement index:** form A, as T85a, T87a and T93a used it. REQ-DX-110 stays indexed to T94, and T94b lists it as a part, so there is exactly one warning (ledger-lines §5).
- **The implementation digests (ruling 2, item 3)** are deliverable 4 and AC4, tested over a temporary root only.
  - K7:408 defines `implDigest` as the digest of the published package artifact, or of the packed local build. Nothing is published at C0.
  - So I chose CI-11a's `subjectOf` line form (`tooling/kits/standalone.mjs:232–247`; ADR-101:44) over each owning package's installed `dist/`, so a single-member part's kit report and its plan instances agree.
  - An unread package gets no digest, and its plan reads `identified: false` (REQ-KRN-206; `compose/src/resolve.ts:451–454`). Never a guessed digest.
- **The engine's seams.** `createEngine` requires `authority`, `receipts` and `commit` (`engine.ts:115–131`). Their production bindings are D-T77-4's (T94h), whose how-to-verify needs a `contracts` move for the header's operation. So T94b's composition takes `EngineDeps` as a typed input, and its tests supply stand-ins, each listed in the ADR. This is point 2 below.
- **The gate and token checks.** D-T85-3 asks that the engine's "brokered calls and token checks go through the gate". `EngineAuthority.authorize` is synchronous (`contracts/src/engine/seams.ts:45–50`), and `DeploymentGate.verify` is async (`supervisor.ts:117–118`). The contract makes the ADR say where each token check goes through the gate, and stops if none can.
- **Roots.** L5 §5.1 lists `data/ledger.db`, `trust/`, `keys/keys.db` and `custody/root/`, which map to `admission`, `heniochos.keystore` and `heniochos.custody`. It lists no `heniochos.secrets`, no backend `state` root and no temp parent. The worker places them under the installation directory and records them for REC.2.
- **The imported secrets' values** go to the broker's `env-import` custody in T94a's sidecar. That needs an input on T94a's starter. If T94a's ADR gives none, the stop rule fires.

## Points for the coordinator

1. **The `eval` field and AC2's clause.** I read `eval` as T94i's whole (D-T92-3 is the runner's construction). T94b's type holds six fields, and T94i adds `eval` additively. So T94 AC2's "each field bound to its §3.2 kind" is met in T94b for six fields, and for `eval` in T94i. Please confirm, and say whether T94i's contract restates AC2's `eval` clause.
2. **The engine's `EngineDeps` stay inputs until T94h.** T94b binds `createEngine` through the supervisor. The receipt journal, `EngineAuthority` and committer are D-T77-4's (T94h), so they are composition inputs with test stand-ins in T94b. The alternative would move D-T77-4's authority and committer clauses into T94b and leave only the journal and its `contracts` move with T94h, about +80 lines.
3. **D-T59-5's `brokeredHandle` and `admitCredentialHandle` clause for the `sdk` model client.** This sits in the row's T60 note, and ruling 1 splits the row into T94a (hosting) and T94e (bindings). The model field is meaningless without the clause, so I put it in T94b (deliverable 6, AC6), with a dated note on D-T59-5. Please rule it here, or keep it with T94e, in which case AC6 shrinks to the route base and the preset.
4. **Rows that name T94's composition only in a note, not in "unblocked by"** (so T94's 50-row awk missed them), adjacent to T94b's scope:
   - **D-T46-7:** the sandbox core's recorder binding, with three unstated sandbox kinds. D-T64a-1 says its marked cells close with that row. I'd route it to T94c, with D-T64a-1 (T94d's). Stating kinds is a `contracts` and registry move.
   - **D-T48-3:** the materialise hook bound to `materializeWorkspace` through `RunEnv.effects`, and the resumed-run clause. T94c, or T94f for the resume clause.
   - **D-T44-8:** the model client's `content` port from the ledger's run content writer and reader, with the real client's replay-fetch and `digest+artifact` checks on the composed run. T94d, which T94b's second cut would also feed.

   T94b takes none of them. Its sandbox and model fields leave these seams as typed inputs.
5. **The first cut, if T94b's plan check overruns,** is AC5's fence-record case, to T94f (D-T78-4's takeover). D-T61-4 would then stay OPEN for that clause, and my T103 note's fence sentence would move to T94f's note.

## Process notes

- **One scratch-rule slip, at 19:18:56Z.** I wrote one file, a copy of the manifest at 747d98b with no secret, to the scratchpad root by mistake: `…/scratchpad/T94b-draft-manifest.tmp`. I removed it in the next command, within about a second, and confirmed the root listing. All later scratch files went under `…/scratchpad/T94b-draft/`, which is deleted at the end.
- **Validator.** I ran `check-build-memory.sh` in tree mode on a fresh `git archive 747d98b` copy under my scratch directory, with `TMPDIR` and `--json` inside it.
  - The baseline gave no violations and 48 warnings, equal to `accepted-warnings.txt`.
  - I then added:
    - a stub T94a row 95a and a stub contract;
    - this contract and its row 95b, after row 95;
    - both `## Plan extensions` lines;
    - this PHASE LOG line, with sample values.
  - With those, it gave no violations and 50 warnings. The only additions were the stub's own reqindex line and the expected `~ reqindex: ticket 095b_T94b__live-core-assembly-and-start-order.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`.
  - So the grammar accepts `095b` with row 95a present.
  - The copy was deleted afterwards.
- **No network, build, test or install** was run. No subagent was used. Nothing was committed.

## Revision 1 (T94b ruling 1, 2026-11-28T20:12:33Z)

Inputs re-hashed, all equal:
- ruling 1, `04a3a4ef…af61`;
- ruling 0, `b5f0aec1…2733`;
- review 1, `141ab37f…a3e`.

I spot-checked review 1's code citations at 747d98b before applying them:
- `profile_invalid` (`deployment/src/profile.ts:142`);
- ADR-279:53;
- the keystore master generation (`custody.ts:969–982`);
- `dispatchPlatform`'s `os_unsupported` and `backend_missing` (`sandbox/src/support.ts:112–130`);
- `credential_mode_refused` (`egress/src/secrets.ts:445–462`);
- `createAiSdkBackend`'s own `implDigest` (`model-aisdk/src/index.ts:226–231`);
- `openSqliteStore`'s `DatabaseSync` open (`sqlite.ts:324–329`);
- `recover`'s takeover, lease and revalidator (`effects/src/gate.ts:1586–1611`).

Each holds. I still read only at 747d98b, as ruling 1, point 3 says. Where the contract names something T94 or T94a will supply, it now cites that ticket's ADR, for example "the starter T94a's ADR names". The assembly's own expected export name is T94b's, so it stays.

How each item was applied:
1. **Custody's generation:** review 1's text is in deliverable 2. The stop rule now adds "a generation that is not new per start", and AC2's recovery bullet names the new generation.
2. **D-T85-3 and D-T61-4 stay OPEN:** AC9 takes review 1's text. Deliverable 2's last bullet takes the review's replacement, which is not a stop, and the stop item "no token check can go through the gate" is removed. Deliverable 5's heading names both routed clauses, and Out of scope names T94c, T94e, T94f and T94h.
3. **The fence record moves to T94f:** AC5's "The fence's record" bullet and deliverable 5's read-back clause are deleted. `deps.record` binding to the part sink stays, shown on a stand-in sink. The stop item is now "`deps.record` cannot bind to the admission request's part sink", and the effects lines in § Load are boundary-only. T103's note (ledger-lines § 6.7) points to T94f's ADR.
4. **Size:** the figures now give 675 source and 800 tests, a centre near 1,475. AC5 drops to about 150 without the fence case, which is a floor against T89a's 406 + 217. The cuts are review 1's: first AC6's replay run (about 60) and then AC5's broker-sourced fingerprint case (about 70), to T94d and T94e respectively, with a stand-in `RegisteredFingerprints` case kept.
5. **AC3:** review 1's text, replacing the old refusal. The § Load line for `inspect` (`supervisor.ts:360–405`) and `invalid` is added.
6. **Directories:** deliverable 3 adds the directories the host port creates, with `openSqliteStore`'s cite. The scan in deliverable 7 and AC7 is widened to `node:fs/promises`, `node:module` and `createRequire`, and bare `fs` and `os`. AC3 checks the directories.
7. **Platform source:** deliverable 1's bullet is now "The sandbox field's platform", taken from the host port, with `backend_missing` and `os_unsupported`. Deliverable 3 and the scan add `macosFacts` and `checkHelper`. AC1's non-darwin case names both codes.
8. **Imported secrets:** review 1's text is in deliverable 5's start-up bullet, and deliverable 2's custody port hands the values over before it answers ready. AC2 adds the failed-hand-over case.
9. **Transport and adapter digest:** `deps.fetch` is a deliverable 1 bullet, and deliverable 6 uses it. Deliverable 4 adds `createAiSdkBackend`'s own `implDigest` and `resolve.ts:453`, and the ADR records which digest names the adapter (AC10).
10. **`linux-helper`:** AC9 opens the kind H row (owner and trigger T109's round-1b extend), and Out of scope names it.
11. **Test location:** deliverable 5's pattern bullet and AC5 name `tooling/test/` (expected `sdk-macos.test.mjs`), loading `dist`, with no `packages/sdk/test/` case spawning `sandbox-exec`.
12. **Ruling 0's lines:**
    - § Load adds rulings 0 and 1 and review 1;
    - the Goal, deliverable 1 and AC1 cite ruling 0, item 1, with T94 AC2's `eval` clause;
    - the `EngineDeps` line cites item 2 and says the tests supply fixtures;
    - D-T44-8 is T94d's by item 4;
    - deliverable 6 cites item 3 and names the line with D-T59-5's other halves;
    - a direct handle is refused `credential_mode_refused`, with `credentials.direct` in D-T59-5's bindings half;
    - Out of scope adds D-T48-3 to T94c and D-T44-8 to T94d;
    - deliverable 9, AC10 and the Notes cite rulings 0 and 1;
    - AC9's D-T59-5 note reads "for the `sdk` model route's brokered handle (T94b ruling 0, item 3)";
    - the ledger-lines Plan extensions and PHASE LOG lines route D-T46-7 and D-T48-3 to T94c and D-T44-8 to T94d.
13. **Records:**
    - the Plan extensions line says "and T94a landed at <T94a close> (<T94a PR>; …)";
    - AC9 notes D-T85-1 and D-T85-2, and § Load explains their reading;
    - the chain row, the CURRENT STATE edit and the accepted-warning line are unchanged.

Ruling 1, point 2's routed items are in ledger-lines § 7, as notes for the T94c, T94d, T94e, T94f and T94h drafters and for T109.

The earlier "Points for the coordinator" above are settled by ruling 0, and kept as history:
- point 1: item 1;
- point 2: item 2;
- point 3: item 3;
- point 4: item 4;
- point 5's first-cut proposal: superseded by ruling 1, which moved the fence case outright.

No item was left unapplied.

**The validator.** I ran `check-build-memory.sh` again on a fresh `git archive 747d98b` copy with stub row 95a and a stub contract. The result is in the drafter's return. The copy was deleted afterwards.

### Revision 1, its T94a alignment (the coordinator's note, from T94a ruling 1, `5566ed78…042f`)

1. **The imported secrets** now go through the env-import intake T94a's ADR names: the starter's frames to the entry before the first `bind`, which the entry's `SecretSource` answers with custody `env-import`. This is in deliverable 2's custody port, deliverable 5's start-up bullet, AC5's imported-secrets bullet, § Load and ledger-lines § 2. No identifier is guessed.
2. **Custody's generation and token check are T94b's.** They go through the keystore port's `mac` (`keystore/test/sidecar.test.ts:414–418`), with the port built as `createKeystore({ dir, custodyDir, custody: "sidecar" }, { channel })` (:135–143) over the child T94a's starter returns. That starter returns only the child, its pid, a loss signal and a stop.
   - The `keystore` row of deliverable 1's table, deliverable 2's custody port, AC1, the stop items and the anchors say so.
   - The stop rule now fires only if the starter does not return those four, or names no env-import intake, or if `mac` cannot mint and verify over the child.
3. **The scan** admits `node:fs` in the host port's module and in the policy-file reader's module under `src/defaults/`, as T94a's ADR names it. This is in deliverables 3 and 7 and AC7.
4. **The custody report.** Each mention now reads "the custody report every composed run states" as `secrets.bindings.bound` revision 2 at admission.
5. **`admitCredentialHandle`.** T94a ruling 1, point 4 (d) reads: "The model route's brokered handle is T94b's (T94b ruling 0, item 3). `admitCredentialHandle` and every other credential handle are T94c's." That conflicts with review 1, item 12's line, which I had applied: "A `direct` handle is refused `credential_mode_refused`". I followed the later ruling:
   - deliverable 6's model route builds only the brokered handle, and the call records `brokered`;
   - `admitCredentialHandle` and its `credential_mode_refused` are T94e's;
   - AC6 checks instead that the route builds no `direct` handle;
   - ledger-lines § 7 tells T94e's drafter.

   This is the one point for the coordinator to confirm.

### Revision 1, the dry run (2026-11-29T17:46:21Z)

An API usage limit stopped this session before the return, and the coordinator then resumed it.

**What I ran.** A fresh `mktemp -d` copy from `git archive 747d98b`, with:
- a stub row 95a and stub contract;
- this contract and its row 95b;
- both `## Plan extensions` lines;
- the PHASE LOG line, filled to 1,849 bytes;
- the CURRENT STATE edit, `nextTicket: T94b`;
- the seven notes appended to T95 to T100 and T103.

**What `check-build-memory.sh` found.** No violations, and 51 warnings: the 48 accepted ones, plus three new ones:
- the expected `~ reqindex: ticket 095b_T94b__live-core-assembly-and-start-order.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`;
- the stub 095a's reqindex line;
- `~ ledger: LEDGER nextTicket 'T94b' is not the lowest chain row that has not landed ('T94'…)`. This comes only from the stubs, because T94 and T94a are unlanded in the copy.

An earlier run with a future `updatedAt` had added a clock warning, which was an artifact of the sample time. The copy was deleted.

## Re-lettering (2026-11-29T20:47:26Z)

This follows coordinator ruling 3 for the T94b drafter and T94c's ruling 0 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c1…63f8`). Both were re-hashed, and the T94c draft (`1ed12fbb…e25e`) too. Every later-insert letter in the three files is re-pointed to the insert that now holds the item:
- old T94d becomes T94f, old T94e becomes T94g, old T94f becomes T94h, and old T94g becomes T94i;
- the items earlier routed to T94c are split as T94c's draft places them:
  - T94c keeps D-T49-4, D-T46-7, D-T48-3's start clause, D-T61-4's imported-secret refusal, the instance producers, and the sandbox `authorizations` guard (D-T55-6's composition bindings, by T94c ruling 0, point 4);
  - T94d takes D-T44-8, D-T64a-1 and the replay-run cut;
  - T94e takes D-T59-5's bindings half (`credentials.direct` and the secret bindings among it), `admitCredentialHandle`, D-T61-4's fingerprint refusal and the fingerprint-case cut;
  - T94f takes D-T48-3's resumed-run clause.

One quotation is left as written: the verbatim text of T94a ruling 1, point 4 (d) in this file's T94a-alignment section ("… are T94c's."). That ruling's routing is now T94e's. Nothing else changed, except the PHASE LOG length record that the re-lettered line moves (ledger-lines § 8: 1,835 raw, 1,863 filled).
