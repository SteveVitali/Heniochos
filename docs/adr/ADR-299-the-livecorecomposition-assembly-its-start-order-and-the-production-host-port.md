# ADR-299: The LiveCoreComposition assembly, its start order and the production host port

- **Status:** Accepted
- **Date:** 2026-11-29
- **Ticket:** T94b
- **Requirement ids:** REQ-DX-110, as a part: the `LiveCoreComposition` assembly's six fields, its start order through T85's supervisor, the production host port with the implementation digests, and the macOS backend's per-run wiring. T94 holds the re-exports and default compositions, T94a the sidecar and the policy reader, and T94i closes the row. Boundary only: REQ-DX-330 and REQ-KRN-231 (T94's), REQ-KRN-205 and REQ-KRN-206 (the implementation digest in an instance id, and `identified: false`). Composed, not stamped: REQ-SEC-440 (the model route's brokered handle), REQ-POS-1306 (the variant pick), REQ-SEC-408 (the imported secrets' take).
- **Spec:** §3.2 (`LiveCoreComposition`, spec:874–882), §12.6 (`sdk` is re-exports only, spec:4438–4447), §2.4 invariants 3 and 5 (spec:597, :599), §12.1. Anchors re-confirmed at build time: U1:1366 (REQ-DX-110), K7:408 (`implDigest`: "digest of the published package artifact, or of the packed local build"), L5 §5.1's "macOS user" row and its custody lifecycle paragraph (L5:262–275), S3's layering table (S3:567–575).
- **Shared decision:** SD-164, its assembly half. T94's ADR-296 holds the surface half.

## Context

T94's contract held its deliverable 2 (the `LiveCoreComposition` assembly and the supervisor's start order), AC2 and AC8's SD-164 assembly clause. They land here by the coordinator's ruling 1 for T94 of 2026-11-28 (`docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0), and the implementation digests by ruling 2 (`docs/planning/work/_coordinator/2026-11-28-T94-ruling-2.txt`, SHA256 38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc).

The coordinator's rulings for T94b's contract shape it:
- ruling 0 (`2026-11-28-T94b-ruling-0.txt`, SHA256 b5f0aec1819a26a698477a962e3ae16ae04923a06652891bd40f7653eef42733): `eval` is T94i's whole, the engine's `EngineDeps` stay inputs, and the model route is on a brokered handle only;
- ruling 1 (`2026-11-28-T94b-ruling-1.txt`, SHA256 04a3a4efd3a63b79c6d38f554720ce0a5e9ecbfdbb3b497cdcfcafb74439af61), applying review 1: custody's generation is new per start, and the clauses routed to T94c, T94e, T94f, T94h and T109;
- ruling 2 (`2026-11-29-T94b-ruling-2.txt`, SHA256 d6a6cdce89ba275a9074de1839185eacce194790bfaa2c760e4b4426911fbbfb): no `direct` handle is built, and `admitCredentialHandle` is T94e's;
- ruling 3 (`2026-11-29-T94b-ruling-3.txt`, SHA256 fa16dafad02b4881a02b0a298a95028c39ae47ee673cba3c1da6cd2b747f7471): the later inserts' letters, by T94c's ruling 0.

Two worker rulings followed. Worker ruling 1 (`2026-11-29-T94b-worker-ruling-1.txt`, SHA256 d711fbbe105db8a742321cf85e9e3344233391230bfea850ef94ab11164f9023) was GO with no cut. Worker ruling 2 (`2026-11-29-T94b-worker-ruling-2.txt`, SHA256 22931d16d3a13a3122a39ee4f56d3e0059c935b3b2b40975b1baf524d4377646) lifted the stop rule for decision 13's fix.

## Decision

1. **The assembly.** `createLiveCoreComposition(config, deps)` in `packages/sdk/src/defaults/live.ts`, re-exported from `src/index.ts`.
   - `config` is I-JSON: `deployment` (the supervisor's id), `scope` (the store scope, `{ deployment, tenant, store, storeEpoch }`) and `importedSecrets` (variable names, `SECRET_NAME_PATTERN`, at most `SECRET_LIMITS.bindings`, unique).
   - `deps` is `host` (decision 6's port), `fetch` (the caller's transport), `engine` (`EngineDeps`), and the ambient `clock` and `ids`.
   - A missing key is refused `config_invalid` at `["config", …]`. A missing seam is refused `seam_missing` at `["deps", <seam>]`, or at `["deps", "engine", <seam>]` for `authority`, `receipts` and `commit`.
   - Construction builds the supervisor over the three role ports and calls nothing: no port, file, clock or environment is read, and no process starts (tested over trapping readers and the process table).
2. **The six fields, each bound to its §3.2 kind.** `LiveCoreComposition` holds them as calls, because each is live only once its role is started, or is built per run:
   - `engine()`: kernel's in-process `createEngine({ store: scope }, deps.engine)`, created by the supervisor's engine port;
   - `model(request)`: `createModelClient` over model-aisdk's `createAiSdkBackend()` (dialect `anthropic-messages`), on the brokered handle of the placement's minted credentials (decision 11);
   - `sandbox(request)`: `createSandbox({ run }, deps)` with `deps.macos` from `createMacosBackend` (`sandbox.macos-seatbelt`) on macOS (decision 10);
   - `store()`: `openSqliteStore({ scope, path: layout.ledger })` under `createLedger`, with `localHost()` as its lease host;
   - `keystore()`: `createKeystore({ dir: layout.keys, custodyDir: layout.custodyRoot, custody: "sidecar" }, { channel })` over the current `CustodySidecar.channel`;
   - `egress(start, deps)`: `connectBroker(channel, start, deps)` over the same channel.

   Before its role is ready, each of `engine`, `store` and `keystore` answers `<role>_unavailable`. **`eval` is T94i's** (T94b ruling 0, item 1), and it joins the type as an additive export change.
3. **The start order.** `start(profile)` runs one start at a time:
   - it lets the supervisor refuse an invalid profile as it is, before anything is taken or made;
   - it makes the directories (decision 6);
   - it takes the imported secrets (decision 9);
   - it calls `supervisor.start`, whose `launch` starts custody, then the store, then the engine, and no role while an earlier one is not ready (`supervisor.ts:306–343`). So with custody not ready, no `ledger.db` is opened and no engine is created.

   `admit()` is the gate's `admit`, and `recover`, `drain` and `status` are the supervisor's. **The expected C0 profile** is `heniochos/deployment@1`, topology `local`, the host's target, roles `kek-file`, `sqlite` and `embedded`, both C0 limits set, and `listen: "none"`. `sdk` does not import deployment's fixtures; its tests hold their own copy of T85's local profile. The role versions the report names are `keystore/kek-file`, `ledger/sqlite@<SQLITE_SCHEMA_VERSION>` and `kernel/embedded@<ENGINE_REVISION>`.
4. **Custody's per-start generation and its tokens.**
   - The custody port starts T94a's sidecar, builds the keystore port over its channel, and is ready only once custody answers its custody report. A refusal or a failed call stops the child and answers `unavailable`.
   - Its connection's generation counts the port's starts, from 1, `recover`'s restart included (ADR-279:53). It is not the keystore's master generation, which only rotation or restore changes (`keystore/src/custody.ts:969–982`).
   - **The gate's call** is `{ op: "mac.mint", purpose, subject, data }`, answered `{ kind: "minted", token: { generation, value } }`. `value` encodes custody's MAC token and the data it covers, never a key. A token check is `mac.verify` in custody.
   - **The MAC covers the generation** (`heniochos/custody-token@1:<generation>:` then the data). Because the keystore's master survives a restart, a value minted before `recover` would otherwise verify again if relabelled with the new generation. Bound this way, a stale token is `token_stale` at the gate, and a relabelled one is `token_invalid`. Worker ruling 2 accepted this design fix.
   - A refusal `custody_unavailable` from the keystore port is thrown, so the gate marks custody lost and fails closed.
5. **The two custody paths, and the restarted child.**
   - The engine's brokered custody calls and token checks go through the gate's `call` and `verify`, which T94h's binding uses (D-T85-3's open clause).
   - The ledger seals captured content through its own `deps.keystore`, a provider that answers the current custody start's port. A lost child's port refuses `custody_unavailable` itself (ADR-297, Consequences), so capture fails closed.
   - The `keystore` field, that provider and the `egress` field all read the custody slot that the port's `start` fills and its `stop` clears. So after `recover` each reaches the restarted child.
   - **For T94h:** `EngineAuthority.authorize` is synchronous (`contracts/src/engine/seams.ts:45–50`) and the gate's `verify` is not (`supervisor.ts:117–118`), so the engine's token checks cannot sit inside `authorize` as it is typed.
   - The engine port's `drain` reports `completed`, with nothing suspended, until T94h's `launch` admits runs.
6. **The production host port.** `createCompositionHost(readers?)` in `src/defaults/host.ts` is `sdk`'s one module that reads the host. Each reader can be injected, and the production one reads only when called:
   - the platform (`process.platform`) and the home (`homedir()`), as deployment's `HostFacts`;
   - the orchestrator's live environment object (`process.env`, never a copy);
   - `macosFacts()` and `checkHelper()`;
   - an installed package's directory (`import.meta.resolve("<name>/package.json")`).

   `prepare(layout)` makes `data/`, `trust/`, the backend's state root and the temp parent with mode 0700 when absent. A path held by another kind of file, or a failed make, is refused `host_unavailable` at `["host", "directories"]`, which the composition's `start` reports as a `profile_invalid` issue.

   **The policy files** are derived and handed on unread, as `CompositionRoots.policyFiles`, for T94c's admission to read through `readPolicyFiles`: operator `<root>/trust/policy.json` and user `<root>/policy.json`. *For REC.2:* S3:567–575 places the user layer in `~/.heniochos/` and the operator layer at "server or machine scope", and names no file. These names are this ticket's reading.
7. **The implementation digests** (T94 ruling 2, item 3).
   - `CompositionHost.implDigests(kinds)` maps each component kind `@heniochos/<package>#<name>` to its owning package's digest, and returns that map for `compileDefinition`'s `implDigests` (ADR-296 decision 7).
   - **The form is `subjectOf`'s line form over one package:** its sorted `dist/` files (`node_modules` skipped), each as `<name>/<path from the package directory>`, NUL, the file's SHA-256 hex, and a newline. The difference from `subjectOf`: it is one package, never a part's member set. So for a single-member part the kit report and the plan name one digest.
   - **K7:408's reading.** Nothing is published at C0, so the digest is over the packed local build, the installed `dist/`.
   - A package that does not resolve, or has no `dist/`, gets no digest, never a guessed one. It is listed in `unread`, with issue `release_unreadable` at `["implDigests", <package>]`, and its components' plan reads `identified: false`.
   - **The model adapter's digest is model-aisdk's own:** `createAiSdkBackend` sets `identity.implDigest` from its identity, adoption and wire (`model-aisdk/src/index.ts:226–231`), which the plan checks (`compose/src/resolve.ts:453`). The file digest names component kinds only. *For REC.2:* the adapter's identity-derived digest does not move when its code does. Decision 13's fix changed model-aisdk's `dist/` digest and left its identity digest equal. K7:408's "packed local build" reads as the file digest for components, and as the identity digest for the adapter.
8. **The roots.** From the layout:
   - `heniochos.custody` is the custody root (`<root>/custody/root`);
   - `heniochos.keystore` is the keys directory (`<root>/keys`);
   - `admission` is the C0 operator records (`<root>/trust`);
   - `home` is the injected home.

   *For REC.2:* L5 §5.1 lists no row for `heniochos.secrets` (`<root>/secrets`), the backend's state root (`<root>/state`) or the temp parent (`<root>/temp`). Each sits under the installation directory, outside every workspace. The profile denies the stores, the admission and the state roots, and each run temp sits under the temp parent, outside every protected root.
9. **The imported-secret hand-over.**
   - `start` calls sandbox's `takeImportedSecrets(config.importedSecrets, host.environment())` on the live object, before `supervisor.start`, so the values leave the environment before anything is spawned.
   - The custody port passes them as `startCustodySidecar`'s `options.imported`, where keystore's `holdImportedSecrets` answers each with custody `env-import` (ADR-297 decisions 5 and 8). A value the holder refuses stops the child, and `start` refuses `custody_unavailable`.
   - The names go to `MacosBackendConfig.importedSecrets`, so a command is refused `secret_in_environment` while one is back. No value is logged.
   - The values reach the first custody start only. *For REC.2:* a custody restarted by `recover` holds no imported value, so binding one is refused `secret_unavailable` until the composition is started again (S4 §3.3 calls env-import a development source; keeping the values in the orchestrator for restarts was not chosen).
10. **The run's sandbox.** `sandbox(request)` takes the admission request's `run`, `mode` and `sink`, plus the run's other seams.
    - The variant is `read-only-workspace` for a `read-only` or `plan` mode, `workspace` otherwise.
    - The fence's recorder appends one `sandbox.fence.applied` draft through `request.sink` and answers its record. The schema digest is pinned as the committed file's, which a test holds equal, as egress pins its own.
    - The backend's `fingerprints` and the core's `spawnGuard` both read `request.fingerprints`, the broker client's `fingerprints` answer, so each refuses a bound value (refusal paths `["environment", <name>]` beneath the core, and `["request", "environment", <name>]` at the core).
    - The environment is `host.environment()`, `facts` and the core's `platform` are `host.macosFacts`, `helper` is `host.checkHelper`, and the roots are decision 8's.
    - Off macOS no backend is built, so the core refuses with its own reason: `backend_missing` on Linux and `os_unsupported` elsewhere. The layout refuses Windows `target_unsupported`.
11. **The model route.**
    - `modelRoutePolicy(placement, grantSet)` is a deny-by-default policy with the `heniochos/egress-preset/model-provider/anthropic-messages@1` preset's route, narrowed by no layer here. A placement with no loaded policy has no route base.
    - `model({ endpoint, credentials, identify, content?, prices?, capabilities? })` builds `brokeredHandle(credentials, "anthropic-messages")` and a client whose every call carries that handle, whatever the caller passed. No `direct` handle is built (source scan).
    - `ModelRoute.credentials` is that handle, for the kernel's `credentials`, whose `kind` is the `credentialMode` each `model.call.requested` records (`kernel/src/kernel.ts:1368`).
    - The transport is `deps.fetch` itself. The client's dispatch gate admits a call only under the handle's base, by decision 13, so a call reaches the route base and never an upstream origin.
    - The endpoint comes from the definition's `inputs.model`. Prices and capabilities are inputs, and no real model id, price or capability is committed (D-T35-3).
12. **The per-run seams left open, and the tests' stand-ins.** Each is a typed input, with the row and the insert that binds it:
    - the engine's `authority`, `receipts`, `commit` and `methods` (D-T77-4, D-T79-8; T94h): stand-ins in the tests;
    - each run's kernel through `createKernelFromAssembly` and its admission seam (D-T49-4; T94c), which calls `sandbox(request)`;
    - the sandbox core's `record` (D-T46-7; T94c) and the part sink (T94c, with its read-back through T39's `recover` T94f's, D-T78-4 and D-T63-3): stand-ins, and the tooling case's sink is a stand-in;
    - the core's `authorizations` guard and each command's `Authorization` (D-T55-6's composition bindings; T94c): a stand-in authorization in the tooling case;
    - the model client's `identify` and `content` (D-T44-8; T94d): a stand-in `identify`;
    - the broker client's `append`, `keyed`, `content`, `decider`, `renew` and `interrupt`, the secret bindings (`compileBindings`, `bind`, `fingerprints`, `mint`), and the sidecar's in-child `leases` and `estimate` (D-T59-5's bindings half; T94e): the tests drive `bind`, `mint` and `fingerprints` themselves with stand-in deps;
    - `definitionComponents`' three host-held fillers (ADR-296 decision 10), of which this ticket supplies none, since each is bound to a run: `validator` is T94c's (D-T87a-6), `tools` T94d's (D-T69-5) and `instructions` T94g's (D-T66-5, any file read through this host port).
13. **The defect fixed under worker ruling 2.**
    - Both model backends built the request URL as `new URL("/v1/messages", baseUrl)` (`model/src/wire.ts:458`, `model-aisdk/src/index.ts:278`), which drops the base's path. A brokered route base, `<origin>/<route token>/<route id>` (`egress/src/client.ts:449–463`), was reduced to its origin, and the dispatch gate compared origins only (`model/src/client.ts:216`). So no brokered model call could reach the broker's route (REQ-SEC-440).
    - **Now** each backend appends the wire path to the base without its trailing slashes, so an origin still sends to `/v1/messages`. The gate admits a request only on the base's origin and at or below the base's path, and refuses anything else `destination_mismatch`, the code already there.
    - The red-first tests are `packages/model/test/base-path.test.ts` and `packages/model-aisdk/test/base-path.test.ts`. Nothing else under either `src/` changed.
    - A grep of every landed preset, fixture and test found no base with a path that relies on the drop. egress's `compileEndpoint` already prefixes a gateway's base path to its route paths, so it expects the path kept.
    - **The verdicts:** the semver gate sees no surface change in `model` or `model-aisdk` (`semver: pass`), so neither moves and no peer range follows.
14. **The export classes** (ADR-296 decision 3), held by `test/reexports.test.ts`:
    - definition data: `MODEL_ROUTE`;
    - assembly code: `createLiveCoreComposition`, `createCompositionHost`, `compositionRoots` and `modelRoutePolicy`, and the types `LiveCoreComposition`, `LiveCoreConfig`, `LiveCoreDeps`, `LiveEngine`, `LiveStore`, `CompositionHost`, `CompositionRoots`, `HostReaders`, `ImplementationDigests`, `ModelRoute`, `ModelRouteRequest`, `RunSandbox` and `RunSandboxRequest`.

    No new export returns a promise, so `api/policy.json` is unchanged.
15. **The import scan and the host-safety scan.**
    - Every import of `sdk`'s source is one of three things: a row-52 C0 edge's exported entry point; a module inside the package; or a `node:` built-in in the host port, in `sidecar.ts` (`node:child_process`, `node:crypto`) or in `policy-files.ts` (`node:fs/promises`, `node:path`).
    - The host reads (`homedir`, `userInfo`, `process.env`, `process.platform`, `import.meta.resolve`, the `macosFacts` and `checkHelper` calls, `createRequire`, and any file-system or `os` import) are in the host port only, besides the policy reader's `node:fs/promises`. No literal starts with `~`.
    - Mutants of each fail the scans.
16. **Versions.** `sdk` moves 0.1.3 to 0.1.4: export-added, which the semver gate sizes minor, recorded minor. Nothing else moves. `contracts`, the kinds, the graph and the lockfile are unchanged.

## Consequences

- A host can start the round-1 composition from a profile and a home, with custody, the store and the engine in L5's order, and fail closed on custody's loss. A token of an earlier custody start is refused.
- T94c binds the composed run over these fields: the admission seam calls `sandbox(request)`, and the kernel takes `model(request).credentials`. T94d to T94i bind the rest of decision 12's list.
- No model call on a brokered handle could have reached the broker before decision 13. T101's live legs now go through the route base.
- D-T85-3 stays OPEN for T94h: `launch` calling `admit`, and the engine's token checks through `verify`. D-T61-4 stays OPEN for the composed run's refusals through the admission seam (the imported-secret refusal T94c's, the fingerprint refusal T94e's, D-T64a-1's cells T94d's) and for the fence record's read-back (T94f).
- The `sandbox` field's `linux-helper` binding is T109's round-1b extend (D-T94b-1).

## Alternatives considered

- **Fields as values, not calls.** The engine, store and keystore exist only once their roles start, and the sandbox and model client are per run. A value would be undefined before `start` and stale after `recover`. Rejected.
- **The keystore's master generation as the connection's generation.** It survives a restart, so `token_stale` could not fire after `recover` (review 1, item 1). Rejected.
- **Rewriting the model call's URL in `sdk`'s transport.** That adds a mechanism to `sdk` (REQ-DX-110) and leaves both backends broken for every other adopter. Rejected for decision 13's fix.
- **A transport wrapper in `sdk` confining calls to the route base.** It duplicated the fixed gate and could never fire. Removed.
- **Keeping the imported values in the orchestrator for custody restarts.** It holds plaintext the environment no longer has, for the composition's life. Rejected (decision 9, for REC.2).
- **Hard-coding the policy files' names in the reader.** ADR-298 keeps the reader free of home-relative paths, so the host port derives them.

## Revisit trigger

- T94c finds `sandbox(request)` or `ModelRoute` short of a member the composed run needs.
- T94h binds the engine's token checks and needs an asynchronous authority seam (decision 5).
- REC.2 rules on the policy files' names, the unlisted roots, the env-import values after a restart, or the adapter's digest (decisions 6 to 9).
- A published release, when the implementation digest moves from the packed local build to the published artifact (K7:408).
