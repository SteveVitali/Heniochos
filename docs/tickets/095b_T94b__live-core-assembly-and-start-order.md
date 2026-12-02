# T94b — The LiveCoreComposition assembly, its start order and the host port

- **Sequence:** 95b of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a
- **Run:** `implement-spec spec=docs/tickets/095b_T94b__live-core-assembly-and-start-order.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes T94's deliverable 2, the `LiveCoreComposition` assembly, without the composed run's bindings. The coordinator split T94 eight ways on 2026-11-28, after T94's plan check sized the whole ticket at about 8,600 changed lines raw (about 13,800 with its 60% margin) against its 1,000-line budget read at 1.75 times (about 1,750). T94 keeps `sdk`'s static surface. Run-time inserts, now T94a to T94i at rows 95a to 95i (T94 ruling 1's seven, with T94c cut in three by T94c ruling 0), take the running composition, in dependency order. This ticket:
- assembles `LiveCoreComposition` from public exports only, with six of spec §3.2's seven fields bound to their kinds: the in-process engine, the model route through a brokered credential handle, the macOS sandbox, one SQLite store per scope, the custody child process and the minimal egress broker. The seventh, `eval`, is T94i's (T94b ruling 0, item 1);
- starts the deployment through T85's supervisor, custody then the store then the engine, over the composition's own role ports, and admits no engine while custody is not ready (D-T85-3);
- binds the production host port, the one module that reads the platform, the real home directory, the orchestrator's environment and the installed release (D-T85-3; T94 ruling 2's implementation digests);
- wires the macOS backend into each run's sandbox: the variant from the run's mode, the fence's recorder on the run's sink, `macosFacts`, the imported secrets, the keyed fingerprints, `spawnGuard`, and the roots and temp parent (D-T61-4's composition half, except the clauses this contract routes to T94c, T94e and T94f);
- writes the ADR for SD-164's assembly half.

Each item moved here is cited from T94's contract, as `T94 deliverable n (moved)` or `T94 ACn (moved)`, and never restated. This ticket binds none of the composed run's planes: those are T94c to T94i's (deliverable 8). It changes no part's `src`, nothing under `contracts`, and no export T94 or T94a lands.

This ticket was inserted at run time after T94a. The lines cited below are at 747d98b, T93b's close, before T94 started. T94 and T94a have since landed, at e97e058 and a671c8a, and review round 2 checked each of their names here against ADR-296 to ADR-298 and the code at a671c8a. The worker re-confirms every file, symbol and line against the tree T94a left, every T94 name against T94's ADR and landed code, and every T94a name against T94a's ADRs and landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`: its D2 row and its T94b slice;
  - T94's run-ledger plan, `docs/planning/work/BUILD/inserts/T94-split/T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: its "Requirements" paragraph (the seven fields), its D2 plan line, and the owed-row table's rows for D-T85-3 and D-T61-4;
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "T94 KEEPS", "MOVES TO SEVEN RUN-TIME INSERTS" (its T94b entry and its neighbours') and "THE SEAM AND THE RECORDS";
  - T94's second plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check-2.md`, SHA256 `a3197f9504659ece9ab5f8be4b8701c30fa62b7481e2c1dd61e56ced13d5f24c`: its last paragraph, the implementation digests;
  - the coordinator's ruling 2 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-2.txt`, SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`: "THE ROUTING", item 3, and "THE D-T94 ROW";
  - the coordinator's ruling 0 for T94b, `docs/planning/work/_coordinator/2026-11-28-T94b-ruling-0.txt`, SHA256 `b5f0aec1819a26a698477a962e3ae16ae04923a06652891bd40f7653eef42733`. It covers:
    - `eval` to T94i whole (item 1);
    - the engine's `EngineDeps` as inputs until T94h (item 2);
    - the model route's brokered handle (item 3);
    - D-T46-7 and D-T48-3 to T94c (D-T48-3's resumed-run clause to T94f), and D-T44-8 to T94d (item 4, as T94c ruling 0 re-letters it);
  - the coordinator's ruling 1 for T94b, `docs/planning/work/_coordinator/2026-11-28-T94b-ruling-1.txt`, SHA256 `04a3a4efd3a63b79c6d38f554720ce0a5e9ecbfdbb3b497cdcfcafb74439af61`, with review 1, `docs/planning/work/BUILD/inserts/T94b/review-1.md`, SHA256 `141ab37f45e64bda0e30fc46ffad358b1e5a44ee6ddd99090d76521d7da8fa3e`. Its thirteen items are applied here. The coordinator's ruling 2 for T94b, `docs/planning/work/_coordinator/2026-11-29-T94b-ruling-2.txt`, SHA256 `d6a6cdce89ba275a9074de1839185eacce194790bfaa2c760e4b4426911fbbfb`, settles the direct-handle point (deliverable 6: no `direct` handle built; `admitCredentialHandle` outside this ticket, now T94e's), and its ruling 3, `2026-11-29-T94b-ruling-3.txt`, SHA256 `fa16dafad02b4881a02b0a298a95028c39ae47ee673cba3c1da6cd2b747f7471`, re-letters the later inserts by T94c ruling 0.
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)), with its dated notes:
  - deliverable 2, AC2, and AC8's SD-164 clause (its `LiveCoreComposition` assembly);
  - for the boundary only: deliverables 1 and 3 to 6, AC1 and AC3 to AC7.
- **What T94 and T94a land** (re-confirm each by name; none is visible at 747d98b):
  - T94's ADR (SD-164's surface half): the namespace re-exports of row 52's C0 entry points, the default compositions' assembly code (`toPlan` with budget's resolver and `production: true`), the implementation digests it takes as caller input (ruling 2, item 3), the published component list, and what it names for T94b to supply;
  - T94a's ADR-297 (SD-182) and ADR-298 (SD-200), with these landed names: the starter `startCustodySidecar(options?)` (`src/defaults/sidecar.ts`), resolving to `CustodySidecar { channel, pid, lost, stop }` or a refusal; the env-import intake `options.imported`, the map `takeImportedSecrets` returns, held in the child by keystore's `holdImportedSecrets` with custody `env-import`; `AUTHORITY_PLACEMENTS` (`src/defaults/placement.ts`); and `readPolicyFiles` (`src/defaults/policy-files.ts`). Where this contract cites what T94a's ADR names, read these. They cover:
    - the custody+broker sidecar entry point;
    - its starter, which returns only the child, its pid, a loss signal and a stop;
    - its env-import intake, by which the starter passes the taken values to the entry in frames before the first `bind`, and the entry's `SecretSource` answers them with custody `env-import`;
    - the placement table;
    - not the custody report record (T94a's deliverable 4, `secrets.bindings.bound` revision 2), which did not land and is T94e's with D-T32-5 whole (ADR-297 decision 11);
    - the policy-file reader and its module under `src/defaults/`;
  - T94a's ruling 1, `docs/planning/work/_coordinator/2026-11-28-T94a-ruling-1.txt`, SHA256 `5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f`, its point 4 (a), (c) and (d), as the coordinator's note to this drafter gives them;
  - T94's D-T94 row of moved items (ruling 1, seam item 1; ruling 2's routing), which names this ticket's items.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110), this ticket's part;
  - for the boundary only: [REQ-DX-330](../2_canonical_spec.md#req-req-dx-330) (§12.1) and [REQ-KRN-231](../2_canonical_spec.md#req-req-krn-231) (§4.2), T94's; [REQ-KRN-205](../2_canonical_spec.md#req-req-krn-205) and [REQ-KRN-206](../2_canonical_spec.md#req-req-krn-206) (§4.2: the implementation digest in an instance id, and `identified: false`).
- **Spec sections:**
  - [§3.2](../2_canonical_spec.md#s3-2), the `LiveCoreComposition` pseudo-signature (spec:874–882): its seven fields and their comments;
  - [§12.6](../2_canonical_spec.md#s12-6), the text above its table (spec:4438–4447): `sdk` is re-exports only, and any hook it needs becomes a typed public seam;
  - [§2.4](../2_canonical_spec.md#s2-4), AdoptionGraph invariants 3 and 5 (spec:597, :599): compositions use public exports only, and factories are `createX(config, deps)`;
  - [§12.1](../2_canonical_spec.md#s12-1), for the boundary only.
- **Design anchors** (re-confirm at build time): U1:1366 (REQ-DX-110's row anchor); K7:408 (`implDigest`: the digest of the published package artifact, or of the packed local build); L5 §5.1's placement table (`docs/design/L5_deployment_topologies.md`, the "macOS user" row) and its custody lifecycle paragraph.
- **Package graph:** `docs/2_canonical_spec_artifacts/package-graph.csv`, row 52 (`sdk`: core, composition, C0, its C0 edges including `deployment`, `keystore`, `egress`, `ledger`, `kernel`, `model` and `model-aisdk`), and rows 59 (`deployment`), 54 (`keystore`) and 19 (`egress`).
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T85a, T93a and T94a.
- **The style guide:** `docs/contributing/style.md` (AC11).
- **Code** (at 747d98b; re-confirm against the tree T94a leaves):
  - **deployment** (T85; ADR-279):
    - `src/supervisor.ts`: the role ports and connections (:37–102); `CustodyRoots` and `StoreRoots` (:74–84); `EngineStart`, which carries the admitted limits, the store id and the gate (:86–90); `DeploymentGate` (:110–119); `createDeploymentSupervisor`, which checks its configuration and four seams and calls no port (:213–218); the gate, which admits only while ready and refuses a call or a token check `custody_unavailable` while custody is not, and a token of another generation `token_stale` (:264–303); `launch`, which starts no role while an earlier one is not ready (:306–343); `inspect`, which still calls every role port's `check` after a refused layout and refuses `profile_invalid` with located issues (:360–405); `start`'s loop over the roles and `refuseStart` (:423–453); `recover` (:455–474); `drain`, custody last (:475–492);
    - `src/layout.ts`: `HostFacts` and `HostPort` (:10–20); `defaultLayout`, with `target_unsupported` and `home_invalid` (:53–84);
    - `src/profile.ts`: `DEPLOYMENT_ROLES` in start order (:24), `RoleBinding` (:49–51) and `invalid`, the `profile_invalid` refusal (:141–145);
    - ADR-279:53, "A custody restart has a new generation", and `test/supervisor.test.ts:197–211`, the stale token after recovery;
    - `test/supervisor.test.ts`: the start order (:40–64), and "admits no engine while custody is not ready" (:66–79); custody loss (:135–221); drain (:223–261);
    - `test/fixtures/profiles.fixture.ts`: `LOCAL_PROFILE` (:7–14), whose roles are `kek-file`, `sqlite` and `embedded`;
  - **sandbox** (T46, T61, T82a; ADR-215 to ADR-217, ADR-272):
    - `src/macos/backend.ts`: `MacosBackendConfig` (:125–134: `roots`, `temp`, `variant`, `importedSecrets`); `MacosBackendDeps` (:135–148: `record`, `fingerprints`, `environment`, `facts`); `createMacosBackend`, which refuses without the fence's recorder (:226–235) and defaults `environment` to Node's process environment and `facts` to `macosFacts()` (:253–255); the imported-secret check before every command, `secret_in_environment` (:419–423); the fence over the recorder (:903);
    - `src/macos/environment.ts`: `spawnGuard` (:136), `takeImportedSecrets` (:167–181) and `importedPresent` (:183);
    - `src/macos/host.ts`: `checkHelper` (:41–59) and `macosFacts`, which reads `os.platform()` and the real system version file (:61–80); the backend calls `facts` and `checkHelper` at construction (`backend.ts:255–260`);
    - `src/support.ts`: `dispatchPlatform`, which refuses `os_unsupported` off macOS and Linux, and `backend_missing` without the platform's provider (:112–130);
    - `src/macos/profile.ts`: `LocalRoots` (:28–32) and `PROFILE_VARIANTS` (:33);
    - `src/credentials.ts`: `HENIOCHOS_STORES`, `custody`, `keystore` and `secrets` (:13), and `CredentialRoots` (:55–58);
    - `src/sandbox.ts`: `SandboxConfig`, one run per sandbox (:77–81); `SandboxDeps` (:95–109: `record`, `macos`, `platform`, `guard`, `authorizations`); `createSandbox` (:209);
    - `src/provider.ts`: `SandboxProvider`, with its `fence` (:77–94);
    - `src/macos/index.ts`: the `./macos` entry's exports;
  - **kernel** (T64a, T77, T90; ADR-221, ADR-256, ADR-287):
    - `src/engine.ts`: `EngineConfig` (:60–66) and `EngineDeps` (:67–74); `createEngine`, which refuses `config_invalid` without one store scope and `seam_missing` without `authority`, `receipts` or `commit` (:115–131);
    - `src/wiring.ts`: `AdmissionRequest`, which hands the admission seam the run, its spec, its mode and the run's part sink, the sink `MacosBackendDeps.record` binds to (:113–120); `KernelAdmission` (:134–138);
    - `src/index.ts`: `createKernelFromAssembly` and `createEngine` (:42–43);
  - **contracts:** `src/model/seams.ts`, `CredentialHandle` and `CredentialMode` (:31–48); `src/engine/seams.ts`, `EngineAuthority`, whose `authorize` is synchronous (:45–50), and `ReceiptJournal` (:88–91); `src/sources/loop.ts`, the run's mode, `read-only` or `plan` (:34, :52);
  - **model** (T44, T45; ADR-167, ADR-168): `src/client.ts`, `EndpointConfig`, `ModelClientConfig` and `ModelClientDeps`, whose `fetch` is always injected (:63–98); `src/index.ts`, `ANTHROPIC_MESSAGES`, `createModelClient` and `replayExchanges`;
  - **model-aisdk:** `src/index.ts`, `createAiSdkBackend` (:223), which sets its own identity's `implDigest` from its identity, adoption and wire (:226–231);
  - **egress** (T47, T59, T60; ADR-210 to ADR-212): `src/client.ts`, `EgressBrokerHandle` (:177–228: `load`, `routeBase`, `bind`, `fingerprints`, `mint`), `connectBroker` (:248) and `startEgressBroker` (:706); `src/secrets.ts`, `brokeredHandle` (:428–443) and `admitCredentialHandle`, which refuses a direct handle for a composition `credential_mode_refused` unless the operator layer names it (:445–462); `src/presets.ts`, `EGRESS_PRESET_IDS.anthropicMessages` (:28); `src/broker.ts`, `serveBroker` (:284);
  - **keystore** (T32, T50):
    - `src/ipc.ts`, `KEYSTORE_CHANNEL` and `serveCustody` (:23, :77), and `src/index.ts`;
    - `src/custody.ts`, the master generation, which only rotation or restore changes (:969–982, :1056–1073);
    - `test/sidecar.test.ts`: the keystore port over a custody child, `createKeystore({ dir, custodyDir, custody: "sidecar" }, { channel })` (:135–143), and its `mac`, which mints and verifies a token (:414–418);
  - **ledger** (T23, T72): `src/sqlite.ts`, `SqliteStoreConfig` (:98–108), `openSqliteStore` (:287), and its `DatabaseSync` open, which creates no directory (:324–329); `src/index.ts`, `createLedger` (:110); `package.json`, the `./sqlite` entry;
  - **effects** (T39), for the boundary only: `src/gate.ts`, the recovery's fence step, which reads the previous holder from the resumed body and accepts a stop only when each proof is a committed record on the run's own stream (:1100–1135), and `recover`'s takeover, lease and `revalidator` preconditions (:1586–1611). That read-back is T94f's (deliverable 5).
  - **compose:** `src/resolve.ts`, `identified` (:451–454);
  - **sdk** (T93, T93a; ADR-293, ADR-294): `src/index.ts`; `src/defaults/coding.ts`, the definition's `inputs.model` (:161–163) and its unidentified plan (:1–11); `package.json`;
  - **tooling:**
    - `tooling/graph/gate.mjs`, `sdk-non-reexport` (:292–301), and `tooling/graph/isolation.mjs`, `deep-import`, `undeclared-heniochos-import` and `r0.unknown-package` (:303–356): T8's graph check, which `plat-410.adoption-graph` runs in LV-11;
    - `tooling/kits/standalone.mjs`, `subjectOf`, a digest over a part's built files (:232–247; ADR-101:44);
    - `tooling/test/verify-protected.test.mjs` (:1–13): the real-`sandbox-exec` tooling pattern (T89a);
    - `tooling/test/sdk-verification.test.mjs` (T93a): an `sdk` tooling test over the built packages.
- **`DEFERRALS.md` rows** (each in full):
  - D-T85-3 and D-T61-4, this ticket's;
  - T94's D-T94 row, which names this ticket's items;
  - for the boundary only:
    - D-T46-7, D-T49-4 and D-T48-3: the run-start bindings beside this ticket's, T94c's (D-T48-3's resumed-run clause T94f's); D-T64a-1 and D-T44-8, T94d's; D-T59-5's bindings half, T94e's (D-T46-7, D-T48-3 and D-T44-8 by T94b ruling 0, item 4, as T94c ruling 0 re-letters them);
    - D-T78-4 and D-T63-3: the takeover and recovery that read the fence's record back, T94f's;
    - D-T77-4 and D-T79-8: the engine's production seams, T94h's;
    - D-T91-5 and D-T92-3: the `eval` field, T94i's;
    - D-T35-3: the round-1 model's price table and capability snapshot;
    - D-T85-1, D-T85-2 and D-T85-4. Their "T94's local composition" and sidecar now mean T94b's and T94a's.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T32, T39, T59, T60, T61, T64a, T82a, T85, T85a, T89a, T90, T90a, T93, T93a and T93b, and the sections T94 and T94a add.
- **Earlier tickets:**
  - T85 (SD-017; ADR-279) and T85a (ADR-280): the supervisor, the layout and the host-safety scan;
  - T61 (SD-095 to SD-097; ADR-215 to ADR-217) and T82a (ADR-272): the macOS backend;
  - T64a (ADR-221, ADR-222): the admission seam, its sink and the run's mode;
  - T44 and T45 (SD-085, SD-086; ADR-167, ADR-168): the model client and the brokered handle;
  - T59 and T60 (SD-100 to SD-102, SD-190; ADR-210 to ADR-212): the broker and the secret broker;
  - T32 (SD-122; ADR-140, ADR-141): custody;
  - T77 (SD-141; ADR-256): the engine;
  - T39 (SD-072; ADR-159): the effect gate's recovery;
  - T22 (SD-050; ADR-107): plan identity and `identified`;
  - T19 (SD-048; ADR-101): CI-11a's subject digest;
  - T93 and T93a (SD-165; ADR-293, ADR-294): the default definitions.

## In scope — deliverables

1. **The assembly** (T94 deliverable 2 (moved), its `LiveCoreComposition`; T94 AC2 (moved), its assembly clause).
   - `createLiveCoreComposition(config, deps)` (expected name; T94's plan names it) and its `LiveCoreComposition` type live under `packages/sdk/src/defaults/` and are re-exported from `src/index.ts`, so plat-410 reads no `sdk-non-reexport` (`gate.mjs:292–301`). Every export is assembly code, which the ADR classes for T94's no-mechanism check (T94 AC1).
   - **The six fields this ticket binds**, each to its §3.2 kind (spec:874–882), over public exports only:

     | field | §3.2 kind | binding (re-confirm each name) |
     |---|---|---|
     | `engine` | `createEngine()` in process | kernel's `createEngine` (`engine.ts:115`), started by the supervisor's engine port (deliverable 2) |
     | `model` | `anthropic-messages`, Haiku 5.5 through a brokered credential handle | model's `createModelClient` over model-aisdk's `createAiSdkBackend`, on the `ANTHROPIC_MESSAGES` dialect, with every call's credential a brokered handle (deliverable 6) |
     | `sandbox` | `macos-sandbox-exec` at C0 | sandbox's `createSandbox` per run, with `deps.macos` from `@heniochos/sandbox/macos`'s `createMacosBackend` (deliverable 5) |
     | `store` | `sqlite`, one transactional store per scope | ledger's `openSqliteStore` (`@heniochos/ledger/sqlite`) at the layout's ledger path, under `createLedger` (deliverable 2) |
     | `keystore` | the custody child process | keystore's `createKeystore` with `custody: "sidecar"` over the `CustodySidecar.channel` that `startCustodySidecar` returns (`keystore/test/sidecar.test.ts:135–143`; deliverable 2) |
     | `egress` | `minimal`: deny-by-default, the model-provider route preset | the same `CustodySidecar.channel`, reached through egress's `connectBroker(channel, start, deps)`, with `EGRESS_PRESET_IDS.anthropicMessages` for the model route (deliverable 6) |

   - **The seventh field, `eval`,** is T94i's whole, with T94 AC2's `eval` clause, D-T91-5, D-T92-3 and T94 AC6 (T94 ruling 1; T94b ruling 0, item 1). This ticket's `LiveCoreComposition` type holds the six fields above, and T94i adds `eval` to it as an additive export change. The ADR records the reading.
   - **The sandbox field's platform** is taken from the host port: `macosFacts` and `checkHelper` in production, and injected in package tests (`host.ts:41–80`; the backend calls both at construction, `backend.ts:255–260`).
     - Off `darwin` the field refuses with the core's own refusal, never a weaker backend: `backend_missing` on Linux, or `os_unsupported` elsewhere (`support.ts:112–130`).
     - The layout also refuses Windows `target_unsupported` (`layout.ts:54–60`).
     - The Linux helper's binding is T109's (AC9).
   - **Construction** follows AdoptionGraph invariant 5 (spec:599). `config` is I-JSON data and every `deps` member is an object or a function. A missing key or seam is refused with a typed refusal at a non-empty path (`config_invalid` or `seam_missing`), as T85's constructor refuses (`supervisor.ts:213–218`). Construction calls no port, reads no file, clock or environment, and starts no process.
   - **The transport.** `deps.fetch` is the caller's transport. The composition confines it to the placement's broker route base (deliverable 6), and no `sdk` module reaches an ambient `fetch`.
   - **The per-run seams this ticket does not bind.** Each field's per-run seam that a later insert binds is a typed input, named in the ADR with the row and the insert that binds it. These include, re-confirmed at build time:
     - the engine's `EngineDeps`: `authority`, `receipts`, `commit` and `methods` (D-T77-4 and D-T79-8, T94h; T94b ruling 0, item 2; the tests supply them as fixtures);
     - each run's kernel through `createKernelFromAssembly`, and its admission seam (D-T49-4, T94c);
     - the model client's per-run `identify` and `content` (D-T44-8, T94d; T94b ruling 0, item 4);
     - the sandbox core's `record` (D-T46-7, T94c, with D-T64a-1, T94d's) and its `authorizations` guard (D-T55-6's composition bindings, T94c, by T94c ruling 0, point 4);
     - the broker client's `append`, `keyed`, `decider`, `renew`, `interrupt`, `content` and secret bindings, and the sidecar's in-child `leases` and `estimate`, without which a metered model route fails closed `budget_unavailable` (D-T59-5's bindings half, T94e; ADR-297 decision 9).

     A required seam that is absent is refused `seam_missing`. This ticket's tests bind a stand-in only for a seam on this list, and the ADR lists each stand-in with the insert that replaces it. `definitionComponents`' three host-held fillers (`DefinitionFillers`, `assembly.ts:76–80`), which ADR-296 decision 10 gives T94b's host port, are each bound to a run, so this ticket supplies none and its ADR records that reading: `validator`, verify's test command over the run's seams, is T94c's (D-T87a-6); `tools`, `codingTools` over the placement, T94d's (D-T69-5); and `instructions`, the set compiled before assembly, T94g's (D-T66-5), any file read it needs going through this host port.

   (REQ-DX-110)
2. **The start order** (T94 deliverable 2 (moved), "with the deployment supervisor (T85) starting custody, then the store, then the engine"; T94 AC2 (moved), its start-up clause; D-T85-3's custody, store and engine bindings).
   - The composition starts through T85's `createDeploymentSupervisor` with the four ports D-T85-3 names:
     - `host`: deliverable 3's production host port;
     - `custody`: a port over the starter T94a's ADR names for the sidecar. `start` takes `CustodyRoots` (`supervisor.ts:74–78`).
       - T94a's starter returns only the child, its pid, a loss signal and a stop. The generation and the token check are this ticket's, through the keystore port's `mac` (`keystore/test/sidecar.test.ts:414–418`), which this ticket binds:
         - the connection's `call` reaches the keystore port;
         - `verify` checks a token with `mac.verify`;
         - `onLost` is the starter's loss signal;
         - `stop` is the starter's stop.
       - Its connection's generation is new on every custody start, `recover`'s restart included (ADR-279:53), and each token minted through the gate carries it.
       - It is not the keystore's master generation, which only rotation or restore changes (`custody.ts:969–982`).
       - Before it answers ready, the port passes the imported secrets' values as `startCustodySidecar`'s `options.imported` (deliverable 5). The starter refuses a value it cannot hand over and stops the child (`sidecar.ts:116–123`), the port answers `unavailable`, and `start` refuses `custody_unavailable` (`supervisor.ts:334–338`).
       - `check` accepts the `kek-file` binding;
     - `store`: a port that opens the scope's one SQLite store at `StoreRoots.ledger` (`supervisor.ts:80–84`) and reports its store id. `check` accepts the `sqlite` binding;
     - `engine`: a port that creates the in-process engine scoped to that store, holding the `EngineStart` gate (`supervisor.ts:86–90`). `check` accepts the `embedded` binding.
   - T85's `launch` starts no role while an earlier one is not ready (`supervisor.ts:306–343`). So the SQLite file is not opened, and no engine is created, while custody is not ready.
   - **Through the gate** (D-T85-3's engine clause, the part met here):
     - the composition's one run-admission check asks the gate's `admit`. T94h's `launch` binding (D-T79-8) calls it, which is the clause left OPEN on D-T85-3 (AC9);
     - the engine's brokered custody calls go through the gate's `call`, whose request and answer are `JsonValue` (`supervisor.ts:113–116`). The ledger seals captured content through its own `deps.keystore` (`ledger.ts:176`), bound to the `keystore` field's port over the same channel, which fails closed `custody_unavailable` once the sidecar is gone (ADR-297, Consequences). The ADR records both paths, and how the `keystore` field, that port and the broker client reach the child `recover` restarts;
     - every custody token check this ticket makes goes through the gate's `verify`.

     So custody's loss fails them closed with `custody_unavailable`, and a token of an earlier generation is refused `token_stale` (`supervisor.ts:264–303`).
     - The engine's `EngineAuthority` is an input until T94h (T94b ruling 0, item 2). The ADR records for T94h that `authorize` is synchronous (`contracts/src/engine/seams.ts:45–50`) and `verify` is not (`supervisor.ts:117–118`). This is not a stop.
   - `drain` is the shutdown path: it stops admission, drains the engine, and stops the roles in reverse, custody last (`supervisor.ts:475–492`).
   - The profile is a `heniochos/deployment@1` document the caller supplies. The ADR records the C0 profile the composition expects, its roles `kek-file`, `sqlite` and `embedded` as T85's fixture names them (`profiles.fixture.ts:7–14`), and that `sdk` does not import `deployment`'s test fixtures.

   (REQ-DX-110)
3. **The production host port** (D-T85-3, its host clause).
   - One `sdk` module (expected `src/defaults/host.ts`) is the composition's host port. It is the only `sdk` module that reads:
     - the platform, as `process.platform` spells it, and the user's home directory, through `node:os`'s `homedir()`. Together these are deployment's `HostPort` facts (`layout.ts:10–20`);
     - the orchestrator's environment, which deliverable 5's start-up takes the imported secrets from and which the macOS backend is given;
     - the installed release's files (deliverable 4), and the operator and user policy files' absolute paths, which it derives from the layout and hands T94c's admission for `readPolicyFiles` without reading them (ADR-298 decision 2; the ADR names each path, marking any S3:567–575 leaves open for REC.2);
     - the macOS host facts, through `macosFacts` and `checkHelper` (deliverable 1).
   - It also creates, when absent, the layout's `data/` and `trust/`, the backend's `state` root and the temp parent, owner-only. `openSqliteStore` creates no directory (`sqlite.ts:324–329`). No other `sdk` module touches the file system, except the policy-file reader's module, as T94a's ADR names it.
   - It reads each only when called, never at import or construction. The layout then comes from `defaultLayout` (`layout.ts:53–84`), which refuses an unsupported platform or an abnormal home.
   - **Its readers are injected for tests.** Every test passes a platform, a home under a per-test temporary root, an environment object and an installed-release root under the same root. No test calls the production readers.
   - The README is T94i's, so this ticket writes no page.

   (REQ-DX-110)
4. **The implementation digests** (T94 ruling 2, "THE ROUTING", item 3).
   - T94 takes each component's implementation digest from the installed release as caller input (ruling 2). This ticket computes it, through deliverable 3's host port, and passes it in as T94's ADR names it.
   - **What is hashed.** For each package that owns a component kind in the plans T94's assembly compiles, the digest is over that package's installed built files. That is K7:408's "packed local build", since nothing is published at C0.
     - The model adapter already carries an `implDigest`: `createAiSdkBackend` sets its identity's own from its identity, adoption and wire (`model-aisdk/src/index.ts:226–231`), and the plan checks `bindings.model.adapter.implDigest` (`resolve.ts:453`).
     - The ADR records which digest names the adapter, and how each reads K7:408's "packed local build", for REC.2.
     - The form is CI-11a's `subjectOf` line form over that one package (`standalone.mjs:232–247`; ADR-101:44): the sorted `dist/` files, each as `<package name>/<relative path>`, NUL, the file's SHA-256 and a newline.
     - So a single-member part's kit report and its plan instances name one digest. The ADR records the form, and any difference from `subjectOf`, for REC.2.
   - **Where the package is.** The host port resolves the installed package's directory and reads the files under its `dist/`. Resolution is injected for tests, as deliverable 3's readers are.
   - **When one cannot be read.** A package the host port cannot resolve or read gets no digest, never a guessed one, and is reported as a typed issue. Its components' plan then reads `identified: false` (REQ-KRN-206; `resolve.ts:451–454`). The composition reports which packages were unread.
   - **The tests** run over a per-test temporary root only: fake installed packages, each with a `package.json` and `dist/` files.

   (REQ-DX-110)
5. **The macOS backend wiring** (D-T61-4, its composition half: the row's 2026-11-19 note, without the two clauses routed on). Those are the composed run's refusals through the admission seam (the imported-secret refusal T94c's, with D-T49-4; the fingerprint refusal T94e's, with D-T59-5's `bind` and `fingerprints`) and the fence's record read back by T39's gate (T94f, with D-T78-4 and D-T63-3).
   - **Per run.** Given the admission seam's `AdmissionRequest` (`wiring.ts:113–120`), the composition builds the run's sandbox: `createMacosBackend(config, deps)` and `createSandbox({ run }, deps)`. T94c's admission binding calls it (D-T49-4).
     - **`variant`** is `read-only-workspace` for a run whose mode is `read-only` or `plan` (`loop.ts:52`), and `workspace` otherwise (REQ-POS-1306's mechanism).
     - **`deps.record`**, the fence's recorder, binds to the request's part sink, the sink D-T46-7's recorder also binds (T94c's). Reading the fence's record back through T39's `EffectGate.recover` needs a takeover at the writer's fence, a held lease and a `revalidator` (`effects/src/gate.ts:1586–1611`). Its fence step reads the previous holder from the resumed body (:1104–1110). Those are T94f's (D-T78-4, D-T63-3), so the read-back case is T94f's.
     - **`macosFacts`**, taken from the host port, is passed as `createSandbox`'s `platform`.
     - **`spawnGuard`**, over the same fingerprints, is passed as the core's `deps.guard`.
     - **`deps.fingerprints`** reads the broker client's keyed fingerprints of the run's bound secrets (`EgressBrokerHandle.fingerprints`).
     - **`deps.environment`** is the orchestrator's environment from deliverable 3, never a default.
   - **In this ticket's tests** the builder is called with the request's members directly, since T94c binds the admission seam. A test that checks the binding of `deps.record` to the sink observes it on a stand-in sink, and the ADR lists that stand-in for T94c and T94f.
   - **At start-up.** Before anything is spawned, the composition calls `takeImportedSecrets` (`environment.ts:167–181`) over its configured imported-secret names and the orchestrator's environment.
     - `takeImportedSecrets` deletes from the object it is given. So the host port gives the live environment object, never a copy.
     - The take runs before `supervisor.start`. Before custody answers ready (deliverable 2), the custody port passes the taken map as `startCustodySidecar`'s `options.imported`, sent in intake frames each acknowledged before it resolves, and held in the child by keystore's `holdImportedSecrets` with custody `env-import` (ADR-297 decisions 5 and 8). So a failed hand-over is `custody_unavailable`.
     - The names are passed as `MacosBackendConfig.importedSecrets`.
     - No value is logged.
   - **The roots** come from the layout. A root L5 §5.1 lists maps to its row:
     - `heniochos.custody` is the custody root, `heniochos.keystore` the keys directory, and `admission` the C0 operator records (`trust/`);
     - `home` is the injected home.

     The ADR records, for REC.2, each root L5 lists none for (`heniochos.secrets`, the backend's `state` root and the temp parent), each under the installation directory, outside every workspace and protected from the box.
   - **The pattern.** The tests that need real `/usr/bin/sandbox-exec` (AC5) live under `tooling/test/` (expected `sdk-macos.test.mjs`) and load each package from its `dist`. No `packages/sdk/test/` case spawns `sandbox-exec`. They take T89a's tooling pattern (`verify-protected.test.mjs:1–13`), with T61's discipline:
     - every root is a per-test temporary directory of fake files;
     - binaries are named by absolute path;
     - the test's own process dials nothing;
     - teardown signals only the process groups the fence registry recorded, and asserts each gone.

   (REQ-DX-110)
6. **The model route** (the `model` and `egress` fields; D-T59-5's `brokeredHandle` clause for the `sdk` model client, by T94b ruling 0, item 3: the route on a brokered handle only).
   - The line with D-T59-5's other halves is this:
     - the broker module's own binding (leases, `renew`, `interrupt`, the decider's deps, `keyed`, `append`, the secret bindings and `credentials.direct`) stays in the bindings half, T94e's;
     - the hosting is T94a's.
   - The model client takes its credential only as a brokered handle: `brokeredHandle` over the placement's minted credentials for the model route (`secrets.ts:428–443`). So the call records `credentialMode` `brokered`. The model route builds no `direct` handle.
     - `admitCredentialHandle`, with its `credential_mode_refused` for a `direct` handle (`secrets.ts:445–462`), is T94e's, as every other credential handle is (T94a ruling 1, point 4 (d)). `credentials.direct` stays in D-T59-5's bindings half (T94e).
   - The client's `fetch` is the composition's `deps.fetch` (deliverable 1), confined to the broker's route base for the placement (`EgressBrokerHandle.routeBase`). It is never an upstream origin and never an ambient `fetch` (`client.ts:91–98`).
   - The model route's placement loads the `heniochos/egress-preset/model-provider/anthropic-messages@1` preset (`presets.ts:28`), narrowed by no layer this ticket adds. A placement with no policy loaded has no route.
   - **No real model value.** The model reference comes from the definition's `inputs.model` (`coding.ts:161–163`). The price table and capability snapshot are inputs. This ticket commits no real model id, price or capability value: those are the legs' (D-T35-3; T101, T105).
   - **The fixture.** Model's `replayExchanges` stands in for the provider, with fake credentials and placeholder headers only. There is no network and no provider call.

   (REQ-DX-110)
7. **Host safety** (START's rules; T85a's deliverable 7 is the model).
   - No test reads or resolves the real home directory, a real policy file or the real installed release.
   - The host port's readers are injected, and the macOS backend's `environment` is always passed in.
   - A child process (the sidecar, a sandboxed command) is killed only by the test that started it.
   - **The scan.** A source scan of `packages/sdk/src/` finds these only in the host port module:
     - `homedir`, `userInfo`, `process.env`, `process.platform` and `import.meta.resolve`;
     - `macosFacts` and `checkHelper` calls;
     - an import of `node:fs`, `node:fs/promises`, `node:os` or `node:module` (with `createRequire`), or of bare `fs` or `os`.

     It admits the other `node:` imports at a671c8a in their own modules only: `node:fs/promises` and `node:path` in `src/defaults/policy-files.ts`, `readPolicyFiles`' module (ADR-298 decision 1; T94a ruling 1, point 4 (c)), and `node:child_process` and `node:crypto` in `src/defaults/sidecar.ts`, `startCustodySidecar`'s (ADR-297 decision 5).

     It finds no string or template literal that starts with `~`. A copy with a `homedir()` call put into another module fails it.
8. **The seam, and the stop rule** (ruling 1, "THE SEAM AND THE RECORDS").
   - **T94 owns** (ruling 1, "T94 KEEPS", as ruling 2 amends it): the re-export surface, the default compositions' assembly code, the implementation digests as caller input, the published component list, AC5's digest half, and SD-164's surface half.
   - **T94a owns:** the sidecar entry point, its starter and its env-import intake, the placement table, and the policy-file reader. The custody report record is T94e's (ADR-297 decision 11).
   - **The later inserts own** the composed run's planes:
     - T94c: the coding run's start, up to the command path;
     - T94d: the tools plane;
     - T94e: spend and secrets;
     - T94f: resume and approvals;
     - T94g: context, instructions, skills, MCP and trust;
     - T94h: the engine, content and governance;
     - T94i: the `eval` field, S0, the census and the docs page.
   - **This ticket adds:** deliverables 1 to 7, their tests and the ADR.
   - **It changes none of these:**
     - any line under another package's `src/`, or `packages/contracts/`;
     - an export T94 or T94a lands, or the behaviour T93's and T93a's tests hold;
     - `package-graph.csv`, `sdk`'s dependencies or `pnpm-lock.yaml`. T94 declares row 52's C0 edges, so this ticket needs none of its own;
     - `tooling/registry/kind-fields.json`, the generated kind table or a committed schema;
     - `packages/sdk/README.md` (T94i's).
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
     - a name T94's or T94a's ADR gives is missing, or behaves otherwise than the ADR states;
     - `sdk` lacks a declared edge to a package a field imports;
     - T94a's starter does not return the child, its pid, a loss signal and a stop, or T94a's ADR names no env-import intake;
     - the keystore port's `mac` cannot mint and verify a token over the sidecar's child, or the custody port cannot keep a generation that is new per start;
     - `deps.record` cannot bind to the admission request's part sink;
     - binding a field needs a kind, a body or a `contracts` seam that does not exist;
     - a field needs a per-run seam that is not on deliverable 1's list.
9. **Records.**
   - One ADR (AC10).
   - The deferral rows (AC9).
   - The run ledger and the PR body record the move: T94's deliverable 2, AC2 and AC8's SD-164 assembly clause, with REQ-DX-110 as a part, moved here by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`). The implementation digests came here by ruling 2 for T94 (`2026-11-28-T94-ruling-2.txt`, SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`). The `eval` field, the engine's inputs, the brokered-handle line and the three rows routed to T94c and T94d follow T94b ruling 0 (`2026-11-28-T94b-ruling-0.txt`, SHA256 `b5f0aec1819a26a698477a962e3ae16ae04923a06652891bd40f7653eef42733`). The clauses routed to T94c, T94e, T94f, T94h and T109 follow T94b ruling 1 (`2026-11-28-T94b-ruling-1.txt`, SHA256 `04a3a4efd3a63b79c6d38f554720ce0a5e9ecbfdbb3b497cdcfcafb74439af61`). Four things follow T94a ruling 1 (`2026-11-28-T94a-ruling-1.txt`, SHA256 `5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f`), as the coordinator's note relays it: the env-import intake, the starter's return, the reader's module in the scan, and `admitCredentialHandle` as T94e's.

## Out of scope

- **Everything T94 keeps** (ruling 1, as ruling 2 amends it): the re-export surface, the default compositions' assembly code, the plan digests and the hand assembly, the component list, krn-224's pending reading, AC1, AC5's digest half, AC7's rows, SD-164's surface half, and REQ-KRN-231.
- **T94a's:** the sidecar entry point, its starter and env-import intake, the placement table, the policy-file reader (SD-200), D-T59-5's hosting half, and SD-182 (ADR-297, ADR-298). The custody report record (T94a's deliverable 4, D-T32-5 whole) is T94e's (ADR-297 decision 11).
- **The composed run's planes,** by row:
  - T94c, which takes:
    - the coding run's start and the admission seam over authority (D-T49-4);
    - the sandbox core's recorder (D-T46-7) and the materialise hook (D-T48-3, its start clause), both by T94b ruling 0, item 4;
    - D-T61-4's imported-secret refusal on the composed run through the admission seam;
    - the instance producers (T94 ruling 2, item 1);
  - T94d: the tools plane, with D-T64a-1's composed cells and the model client's `content` port (D-T44-8, by T94b ruling 0, item 4);
  - T94e: spend and secrets, with the broker client's bindings (D-T59-5's bindings half), `admitCredentialHandle`, and D-T61-4's fingerprint refusal;
  - T94f: resume and approvals, among them the lease release and the generation gate before a resume (D-T78-4, D-T84-5), D-T48-3's resumed-run clause, and D-T61-4's fence record read back by T39's `recover`;
  - T94g: context, instructions, skills, MCP and trust;
  - T94h: the engine's receipts, authority and committer (D-T77-4), its methods and `launch` (D-T79-8), content and governance, and D-T85-3's remaining clauses: `launch` calling the gate's `admit`, and the engine's token checks through `verify`;
  - T94i: the `eval` field (D-T91-5, D-T92-3), S0, the census and the docs page (T94 AC6). REQ-DX-110 closes there.
- **Earlier parts:** the supervisor (T85), the macOS backend (T61, T82a), the client and the brokered handle (T44, T60), custody (T32), the broker (T59), the engine (T77) and the kernel binder (T90).
- **Later:**
  - the Linux helper (T108 and T109), and the `sandbox` field's `linux-helper` binding, owner and trigger T109's round-1b extend (AC9's row);
  - the round-1 model's price table and capability snapshot: D-T35-3 (T101, T105);
  - the reference agent's install summary, over the same exports: T95.
- **The live closures:** LV-01, on which REQ-DX-110 is live-executed (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1), and LV-03 and LV-05 for the macOS backend and the broker (T102, T104, T121).

## Acceptance criteria

- [ ] AC1 — T94 AC2 (moved), its assembly clause: "`LiveCoreComposition` assembles from public exports only (T8's graph check and an import scan), with each field bound to its §3.2 kind" (deliverable 1).
  - Each of the six fields is bound to its kind, shown by test:
    - `engine` is the in-process engine;
    - `model` is a client of the `anthropic-messages` dialect over model-aisdk's backend;
    - `sandbox`'s provider is `sandbox.macos-seatbelt`;
    - `store` is a SQLite store of the run's scope;
    - `keystore` is the keystore port with `custody: "sidecar"`, and `egress` is the broker client. Both run over the one `CustodySidecar.channel` that `startCustodySidecar` returns, whose `pid` is not the test's.
  - With injected host facts that are not `darwin`, the sandbox field refuses with the core's own refusal: `backend_missing` on Linux, and `os_unsupported` elsewhere.
  - The `LiveCoreComposition` type holds those six fields, and the ADR records `eval` as T94i's (T94b ruling 0, item 1).
  - Construction refuses each required key and seam with a typed refusal at a non-empty path, and calls no port.
  - **T8's graph check:** `plat-410.adoption-graph` reads no `sdk` finding: no `sdk-non-reexport`, `deep-import`, `undeclared-heniochos-import` or `r0.unknown-package` (`gate.mjs:292–301`, `isolation.mjs:303–356`).
  - **The import scan:** an `sdk` test lists every import of the assembly's modules. Each is a `@heniochos/*` entry point or subpath that the package's `exports` names and that row 52 lists as a C0 edge, or a `node:` built-in in the host port module or in the T94a module that imports it: `node:child_process` and `node:crypto` in `src/defaults/sidecar.ts`, `node:fs/promises` and `node:path` in `src/defaults/policy-files.ts`. Copies with a deep import, an undeclared package, or a relative import leaving the package each fail it.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T94 AC2 (moved), its start-up clause, "start-up runs custody, store, engine in that order through T85's supervisor, and the engine is not admitted while custody is not ready", and D-T85-3 (deliverable 2).
  - Over a per-test temporary home, the composition starts T94a's sidecar, then opens `<home>/.heniochos/data/ledger.db`, then creates the engine. The engine's store scope is the store's.
  - With custody held not ready, `start` refuses `custody_unavailable`, no `ledger.db` exists under the root, no engine is created, and `status` reads `refused`.
  - **Custody loss.** After the test kills the sidecar child it started:
    - the gate's next `call`, `verify` and `admit`, and the composition's run admission, are refused `custody_unavailable`;
    - `status` reads `degraded` with its reason.
  - **Recovery.** After `recover`, the restarted custody has a new generation, and a token of the earlier generation is refused `token_stale`.
  - With the imported secrets' hand-over failing, custody does not answer ready, and `start` refuses `custody_unavailable`.
  - `drain` stops custody last, and the child is gone.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — D-T85-3's host clause (deliverable 3).
  - With injected platform and home readers, the host port's facts give deployment's layout under the per-test root.
  - `win32` is refused `profile_invalid` with the issue `target_unsupported` at `host/platform`, and a relative home with `home_invalid` at `host/home`. No role port's `start` is called.
  - The layout's `data/` and `trust/`, the backend's `state` root and the temp parent are created owner-only under the per-test root when absent.
  - The port reads nothing at import or construction.
  - No test calls the production readers.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T94 ruling 2's implementation digests (deliverable 4).
  - Over fake installed packages in a per-test temporary root, each digest equals an independent recomputation in `subjectOf`'s line form over that package's `dist/`.
  - A changed byte in one file changes only that package's digest.
  - An unresolvable package, or one with no `dist/`, gets no digest and a typed issue, and a plan with one of its components reads `identified: false`.
  - The digests reach T94's assembly as the caller input T94's ADR names, and the plan T94 compiles from them reads `identified: true`.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — D-T61-4's composition half (deliverable 5), on the real macOS backend through `/usr/bin/sandbox-exec`, in T89a's pattern, in a `tooling/test/` case (expected `sdk-macos.test.mjs`) that loads `dist`. No `packages/sdk/test/` case spawns `sandbox-exec`.
  - **The variant.** A run whose mode is `read-only` or `plan` gets `read-only-workspace`, and a command's workspace write is refused under the real profile. The same write succeeds in a run with no mode.
  - **The imported secrets.** After start-up, a configured imported name is absent from the injected environment. Its fake value went through `startCustodySidecar`'s `options.imported`, and keystore's `holdImportedSecrets` answers it in the child with custody `env-import`. With the name put back, the next command is refused `secret_in_environment` naming it, with no fence-registry row and no process.
  - **The fingerprints.** A fake secret, bound in the broker and not credential-shaped, is refused by its keyed fingerprint when a command's environment holds its value, through the backend's `fingerprints` and `spawnGuard` as the core's guard. With `fingerprints` unbound, the same command is not refused by fingerprint.
  - **The facts and roots.**
    - The admission's platform facts are `macosFacts`.
    - The probe under the composition's roots reports every custody target `unreachable`.
    - A sandboxed read of the per-test custody root's fake files is refused.
  - **The recorder's binding.** The backend's `deps.record` is the request's part sink, shown on a stand-in sink. The read-back through T39's `recover` is T94f's.
  - Teardown finds every recorded process group gone.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The model route (deliverable 6), on `replayExchanges` with fake credentials.
  - A call's request goes to the placement's broker route base, with placeholder headers and no credential value. Its record's `credentialMode` reads `brokered`.
  - A source scan of the model route finds no `direct` handle built. `admitCredentialHandle`'s `credential_mode_refused` is T94e's.
  - The model route's placement loads the `anthropic-messages` preset. A placement with no policy loaded has no route base.
  - A source scan finds no ambient `fetch` in the assembly.
  - No real model id, price or capability value is committed.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Host safety (deliverable 7).
  - The source scan finds the host reads only in the host port module, and no literal that starts with `~`.
    - It covers `node:fs/promises`, `node:module` and `createRequire`, and bare `fs` and `os`.
    - It admits a file-system import in two modules only: the host port's, and `src/defaults/policy-files.ts`, whose `readPolicyFiles` imports `node:fs/promises` (ADR-298).
    - Its `homedir()` mutant fails it.
  - No test passes the real home, a real policy file, the real installed release or Node's own environment object.
  - Each child is killed only by the test that started it.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The seam (deliverable 8).
  - A `git diff` against T94a's close shows no change:
    - under another package's `src/`, or `packages/contracts/`;
    - to `package-graph.csv`, `pnpm-lock.yaml`, `sdk`'s dependencies or `packages/sdk/README.md`;
    - to the kind fields, the generated kind table or a committed schema.
  - `sdk`'s API report gains only this ticket's exports, and no export of T94's or T94a's changes.
  - T93's, T93a's, T94's and T94a's `sdk` tests pass unchanged.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The deferral rows.
  - D-T85-3 and D-T61-4 get dated notes naming the clauses met here, and stay OPEN:
    - D-T85-3 for the `admit` call and the engine's token checks through `verify`, owner and trigger T94h (D-T79-8, D-T77-4);
    - D-T61-4 for the composed run's refusals through the admission seam, the imported-secret refusal owner T94c (D-T49-4) and the fingerprint refusal owner T94e (D-T59-5's `bind` and `fingerprints`), with D-T64a-1's composed cells T94d's; and for the fence record, owner T94f.
  - D-T59-5 gets a dated note for the `sdk` model route's brokered handle (T94b ruling 0, item 3). The row stays OPEN for T94e's bindings half and T94f's restart on resume; its hosting half landed with T94a (its note of 2026-11-29).
  - D-T85-1 and D-T85-2 get dated notes: their "T94's local composition" and sidecar mean T94b's and T94a's.
  - A kind H row is opened for the `sandbox` field's `linux-helper` binding, owner and trigger T109's round-1b extend.
  - T94's D-T94 row gets a dated note naming what landed here.
  - This ticket opens no LV-01 row for REQ-DX-110: its leg row is opened where the id's last part lands (T94i).
  - Each per-run stand-in in the tests is listed in the ADR with the insert that replaces it. Each REC.2 reading is a row or an ADR entry.

  *(agentic · layer: engineered)*
- [ ] AC10 — The ADR (T94 AC8 (moved), its SD-164 clause for the `LiveCoreComposition` assembly; the next free number when it lands).
  - It notes that T94's contract held these items, and that they land here by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), with the implementation digests by ruling 2 (`2026-11-28-T94-ruling-2.txt`, SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`). The readings of T94b's rulings 0 and 1 are cited by path and SHA256 as § Load gives them.
  - It records:
    - each field's binding and the `eval` field's reading;
    - the per-run seams this ticket leaves to T94c to T94i, each with its row, and the clauses of D-T85-3 and D-T61-4 left OPEN;
    - the role ports and the expected profile;
    - custody's per-start generation;
    - for T94h, that `EngineAuthority.authorize` is synchronous and the gate's `verify` is not;
    - the host port's reads and the directories it creates;
    - the digest form, and its difference from `subjectOf`, if any;
    - which digest names the model adapter, and how each reads K7:408's "packed local build";
    - the roots, with the ones L5 does not list;
    - the imported-secret hand-over;
    - the variant pick;
    - the model route's handle and preset;
    - each export's class for T94's no-mechanism check.
  - Each point where the spec, K7, L5 or S4 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC11 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` as T94 left it;
  - `pnpm api` drift and semver: `sdk`'s report gains only this ticket's exports, sized as the gate sizes them, and no other package's report changes;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown, and the real-`sandbox-exec` test's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This moved here from T94 with deliverable 2 and AC2 (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming the part it holds: the `LiveCoreComposition` assembly's six fields, its start order through T85's supervisor, the production host port with the implementation digests, and the macOS backend's wiring. T94 stamps the re-exports and default compositions part, and T94a to T94i each stamp their own. T94i closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's declared edges; factories are `createX(config, deps)`; product defaults live in `sdk`, under `src/defaults/`;
- **enforced safety by default**: custody and the broker stay outside every sandbox; no engine before custody is ready; custody's loss fails closed; a read-only or plan run gets the read-only variant; no command while an imported secret is in the orchestrator's environment;
- **one ledger identity**: one SQLite store per scope, and the fence's recorder bound to the run's own part sink;
- **secrets**: credentials only as brokered handles; fake credentials in every fixture; no value logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01, LV-03 or LV-05 cell is claimed from fixtures;
- **reserved strings**: the preset, backend, kind and refusal names exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC10), for SD-164's assembly half. T94's ADR holds the surface half. Its consumers are:
  - T94c to T94i, which bind the composed run's planes over this assembly;
  - T95, whose install summary and flows use the composition, and T96, whose client drives it;
  - T97, T98, T99 and T100, which measure or harness the composition;
  - T101 to T105 and T121, which run the legs over it;
  - REC.2, for the readings marked in the ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-045 (T8); SD-015 (T16); SD-048 (T19);
  - SD-050 (T22); SD-122 (T32); SD-072 (T39); SD-085, SD-086 (T44); SD-090 (T46); SD-100, SD-190 (T59); SD-101, SD-102 (T60);
  - SD-095, SD-096, SD-097 (T61); SD-141 (T77); SD-017 (T85); SD-145 (T90); SD-165 (T93); SD-164 (T94, its surface half); SD-182, SD-200 (T94a).
- **Kit:** none. `sdk` is a composition. Its census and S0 are T94i's.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file. T94's file has none.
- **Points left to the worker, each recorded in the ADR:**
  - the composition's configuration keys;
  - the names of the host port and the per-run sandbox builder;
  - the roots L5 does not list;
  - which digest names the model adapter.
- **Routed on by T94b's rulings 0 and 1.** These are not this ticket's:
  - D-T85-3's `launch` calling `admit`, and the engine's token checks through `verify` (T94h);
  - D-T61-4's composed-run refusals through the admission seam (the imported-secret refusal T94c, the fingerprint refusal T94e), and its fence record read back by T39's `recover` (T94f);
  - D-T46-7 and D-T48-3 (T94c; D-T48-3's resumed-run clause T94f), and D-T44-8 (T94d);
  - the `linux-helper` binding (T109);
  - this contract's cuts, if taken (the replay run T94d, the fingerprint case T94e).
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 747d98b, against the tree T94a leaves;
  - T94's ADR (its exports, its caller input for the digests, the D-T94 row's id);
  - T94a's ADRs: the names they give the sidecar's starter (the child, its pid, the loss signal and the stop), its env-import intake, and the policy-file reader's module;
  - spec:874–882; K7:408; L5 §5.1's rows.
- **Hints from earlier gates** (not requirements):
  - The glossary lint reads each name `src/index.ts` exports, split into words, and `package.json`'s description (`lint.mjs:229–284`). Each new export's name avoids a bare "session", "runtime", "envelope" or "manifest" (chain notes, T93a).
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - A new async type export is declared in the package's API policy (chain notes, T90).
  - Custody's keys are made in per-test temporary directories and deleted. Never touch the OS keychain, and never put a secret on argv or in the environment (chain notes, T32).
  - Git, where a test needs it, runs with its own HOME and `GIT_CONFIG_GLOBAL=/dev/null` (chain notes, T61).
  - Name binaries by absolute path, check `pwd` inside the worktree, and never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
- **Size.** This contract's figures give about 1,300 to 1,750 changed lines raw, with a centre near 1,475 (review 1, item 4).
  - The plan check's T94b slice said about 1,050. T94's D2 row was about 900: about 550 source and 350 tests.
  - By file:
    - `src/defaults/`, about 675:
      - the assembly and its configuration, about 230;
      - the role ports, about 140;
      - the host port with the digests and the directories, about 130;
      - the per-run sandbox builder, about 100;
      - the model route, about 60;
      - the re-exports, about 15;
    - the tests, about 800:
      - the start order and the custody loss over the real sidecar, about 200;
      - the field kinds, construction and the import scan with its mutants, about 160;
      - the host port and the host-safety scan, about 90;
      - the digests, about 100;
      - the real-`sandbox-exec` tooling test (AC5), about 150, now that the fence-record case is T94f's. This is a floor: T89a's single real-sandbox scenario took 406 + 217 lines;
      - the model route, about 100.
  - Recent tickets ran 17–90% over their own plan checks: T93a about 1,369 against 1,090, and T93 about 1,103 against 885 (chain notes, T93 and T93a).

  Read at 1.75 times, this budget is about 1,750, which covers the centre with about 19% headroom. If this ticket's own plan check sizes it raw over about 1,750, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut. The cuts, in order:
  - **First, AC6's replay run, about 60.** It moves to T94d with D-T44-8, the client's per-run `content` port. The handle and preset checks stay here.
  - **Second, AC5's broker-sourced fingerprint case, about 70.** It moves to T94e with D-T59-5's `fingerprints` binding. A stand-in `RegisteredFingerprints` case stays here, so the backend's `fingerprints` and `spawnGuard` binding is still shown.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750).
  - The coordinator accepted its eight-way cut (T94 ruling 1). This ticket's slice is about 1,050 raw in the plan check, and ruling 2 adds the implementation digests.
  - T94b's ruling 0 settled the drafter's five points, and ruling 1 applied review 1's thirteen items. Ruling 1 also moved the fence-record case to T94f.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-11-30: by the coordinator's ruling 0 for T94e of 2026-11-29 (`2026-11-29-T94e-ruling-0.txt`, a gitignored work file, SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498`), point 1, with the letters of its ruling 2 of 2026-11-30 (`2026-11-30-T94e-ruling-2.txt`, SHA256 `7771168a59b2ef7e266bd18b7464528d5555709a02225f6c51741a9ae763659b`), point 5, part of D-T59-5's bindings half, which deliverable 1's list of per-run seams and deliverable 6 give T94e, is the later inserts'. The sidecar's in-child `leases` and `estimate` with the broker client's `renew` and `interrupt` are T94m's. The client's `decider`, `mint` at a tool placement's dispatch and `revoke` at its settle, and the reflection revocation are T94j's. T94e (`095e_T94e__spend-and-secret-bindings.md`) connects each run's broker and binds the client's `append`, `keyed`, `content`, `compileBindings`, `bind` and `fingerprints`, the model placement's `load` and `mint`, and the fingerprint refusal. `admitCredentialHandle` with `credentials.direct` is T94n's, by the coordinator's ruling 3 for T94e of 2026-11-30 (`2026-11-30-T94e-ruling-3.txt`, SHA256 `e3fbafebea9249366d4c1d1a5835f2e6b173f0bbc1dc56d0a8fd950b6a1596c7`), point 1. Until T94m lands, a model request that crosses the broker fails closed `budget_unavailable`, as deliverable 1 states. Where AC9 opens REQ-DX-110's leg row "where the id's last part lands (T94i)", read T94n. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 0 for T94g of 2026-11-30 (`2026-11-30-T94g-ruling-0.txt`, a gitignored work file, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`), T94g (`095g_T94g__context-plane-and-instructions.md`) holds the context plane and the instruction set, which deliverable 1 routes to it with `definitionComponents`' `instructions` filler. Skills, MCP and trust, which the lists at :271 and :307 give T94g, are T94k's, at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the `sdk` docs page (`packages/sdk/README.md`; :198, :280, :309), or AC9 or a note opens REQ-DX-110's leg row, at T94i or T94n, read T94o, the split's last insert, at row 95o (the coordinator's ruling 0 for T94o of 2026-11-30, `2026-11-30-T94o-ruling-0.txt`, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3`). Nothing else here changes.

> Amended 2026-12-01: by the coordinator's worker ruling 1 for T94g of 2026-12-01 (`2026-12-01-T94g-worker-ruling-1.txt`, a gitignored work file, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`), the instruction set with `definitionComponents`' `instructions` filler, and the composition half of the context plane, which this contract's lists (:271, :307) and its note of 2026-12-01 give T94g, are T94g.1's, the run-time insert at chain row 95g after T94g (`095g_T94g.1__context-plane-composition.md`). Nothing else here changes.

> Amended 2026-12-01: by the coordinator's rulings 0 and 2 for T94h of 2026-11-30 and 2026-12-01 (`2026-11-30-T94h-ruling-0.txt`, a gitignored work file, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`; `2026-12-01-T94h-ruling-2.txt`, SHA256 `c7704007a579cb7c22b4fa6bb8ea1049c442fad689c391e19146d45e74f2b03d`), the content and governance this contract names as T94h's are T94l's, at row 95l after T94k. The engine's `EngineDeps` (D-T77-4, D-T79-8) and `launch` calling the gate's `admit` (D-T85-3) stay T94h's (`095h_T94h__engine-over-the-real-store.md`), which binds them at the engine role's start in place of decision 12's inputs. No C0 engine call presents a token, so the engine's token checks through `verify` go to round 2's decomposition by a row T94h opens (REQ-DX-241, REQ-SEC-436). Read T94h's ADR for `LiveCoreDeps.engine`'s change. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the client's `decider`, `mint` at a tool placement's dispatch and `revoke` at its settle, and the reflection revocation (:533), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract's note of 2026-12-01 makes skills, MCP and trust T94k's (:535), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Where its note of 2026-12-01 gives T94k the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close (:541), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). Where its note of 2026-12-01 gives T94g.1 the instruction set with `definitionComponents`' `instructions` filler (:537), read T94k, the run-time insert at chain row 95k (`095k_T94k__instruction-set.md`), by the coordinator's worker ruling 2 for T94g.1 of 2026-12-01 (`2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`), point 2: the filler is the run's set holder, and the host port gains the instruction files reader. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T82-4 whole, or D-T82-4 less its refresh clause, that clause is T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z): each MCP connection refreshed before each model request, the changed surface recorded before it with its `refresh_prefix` edit and install check, and each changed summary appended, never rewritten, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what the notes above give T94k.2, a skill script's execution (D-T81-5's script clause) goes to a later insert with an `authority` change, and the budget notice (D-T67-3's notice clause) to T94o (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), points 3 and 7. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 6 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-6.txt`, a gitignored work file, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`), point 1, where this contract or its notes name T94m for the client's `turn` or `interrupt`, the refusal count by turn, the third same-reason refusal's turn interrupt and the cases that reach one, or the in-flight stop (D-T94h-1), read T94m.2, the run-time insert at chain row 95m of `00_MANIFEST.md` after T94m.1 (`095m_T94m.2__turn-and-interrupt.md`). The lease gate, with the in-child `leases` and `estimate` and the client's `renew`, stays T94m's (`095m_T94m__lease-gate.md`). Until T94m.2 lands, no `turn` is pushed and `interrupt` stays unbound. Nothing else here changes.
