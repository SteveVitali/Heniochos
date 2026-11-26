# T82a — The macOS stdio session, the real-sandbox MCP test and the tools-mcp kit stage

- **Sequence:** 83a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T82
- **Run:** `implement-spec spec=docs/tickets/083a_T82a__macos-sessions-and-tools-mcp-kit.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the half of T82 that sits behind the process-placement seam. The coordinator split T82 there on 2026-11-26, after T82's plan check sized the whole ticket at about 2,755 changed lines raw, against its 1,100-line budget read at 1.75 times (about 1,925). T82 lands an additive session seam in `contracts` beside `ExecHandle`, `InteractiveExec`, and the stdio transport over it in `tools-mcp`, tested over a child-process stand-in. This ticket:
- implements that session seam in the macOS backend: a sandboxed child with an open stdin and streamed stdout and stderr, under the placement's compiled profile, with the one-shot command's checks, fence and teardown;
- passes the session through the sandbox core's handle, behind the same checks a one-shot command passes;
- runs a stub stdio MCP server through T82's client under the real macOS backend, in `tooling/test/`, over the built packages;
- adds the `tools-mcp` module of the `tools` part's conformance kit, with its S2 bare-loop adoption, and makes krn-221 run a satellite member's kit;
- installs the satellite's third-party closure from packed tarballs offline, with no network fetch, and runs the hand-rolled loop there;
- writes its ADR.

Each item moved here is cited from T82's contract, as `T82 deliverable n (moved)` or `T82 ACn (moved)`, and never restated. This ticket changes no `contracts` surface, no `tools` or `tools-mcp` `src` behaviour, and no body, schema or kind table (deliverable 7).

This ticket was inserted at run time after T82. The lines cited below are at 3afea01, T81a's close. T82 was building when this contract was written. The coordinator read T82's staged code on 2026-11-26 (T82a ruling 0, point 1): the seam is `InteractiveExec`, whose `start(command: Command, request: ExecRequest, options?: CallOptions): Promise<InteractiveStart>` takes the one-shot exec's request, with `InteractiveCommand` and `InteractiveStart`, in `packages/contracts/src/compute/seams.ts`, at `contracts` 0.32.1, additive. This contract names those three types as T82's expected names, and cites every other T82 file by its role. The worker re-confirms each name against T82's ADR (ADR-270) and T82's landed code, and every file, symbol and line against the tree T82 leaves.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T82's plan check, `docs/planning/work/BUILD/inserts/T82a/T82-plan-check.md`, SHA256 `7a9c12f99717e8bd374a1ed66c490f036e7f8d2cfbf6f5445e18c778234b3ffe`: its finding 1 (option (b)), finding 3 (the S2 stage), its D5 and D7 rows and its proposed cut;
  - the coordinator's ruling 1 for T82, `docs/planning/work/_coordinator/2026-11-26-T82-ruling-1.txt`, SHA256 `a6fd158e6540a05cc6e1971ff3f38aca1c242a3f56ca82ed2021b61175a915cc`: "T82 KEEPS", "MOVES TO T82a", its findings 1, 3 and 4, and "RULES FOR THE SPLIT";
  - ruling 2 for T82, `docs/planning/work/_coordinator/2026-11-26-T82-ruling-2.txt`, SHA256 `61efaa93a71859ee42b34fd95a84ac2766bd332745848d8f82755bf7cffb0a9e`: point 5, that `InteractiveExec.start` keeps the one-shot exec's request, so this ticket's backend applies exec's authorization, environment, fence, cwd and time checks to a session;
  - ruling 0 for T82a, `docs/planning/work/_coordinator/2026-11-26-T82a-ruling-0.txt`, SHA256 `05eba5c1f07a13018ed58aa2bb8e3323802a1531ac18ec8b0a0fec24cca04066`: points 1 to 7, the seam's expected names, the core's pass-through, the leg rows, the kit's in-memory session, the budget, the notes and the offline stop;
  - ruling 1 for T82a, `docs/planning/work/_coordinator/2026-11-26-T82a-ruling-1.txt`, SHA256 `c30aaf2190d3d5c7d1739e0b7c01a77ab06f64afd76d70d5747353aaa48eec9b`: its decisions on review round 1, and point 6, the operator's answer on REQ-KRN-405 (deliverable 4).
- **T82's contract** ([`083_T82__tools-mcp-stdio-client.md`](083_T82__tools-mcp-stdio-client.md)), with its dated note:
  - deliverable 5's backend half, deliverable 7, AC5's real-sandbox clauses, AC7, and AC8's CI row;
  - for the boundary only: deliverables 1 to 4 and 6, deliverable 5's in-client rules, AC1 to AC4, AC6, AC5's in-client clauses and AC8's LV-07 rows.
- **What T82 lands** (re-confirm each by name):
  - its ADR (ADR-270, expected), which names the session seam, `InteractiveExec`, and its methods (start, stdin write, streamed stdout and stderr, exit, and kill), how the composition binds it, and what this ticket must supply (ruling 1, finding 1 and split rule 3), and records why the import claim takes ruling 1's four points (finding 4);
  - the seam's types in `packages/contracts/src/compute/seams.ts`, `InteractiveExec`, `InteractiveCommand` and `InteractiveStart` (`contracts` 0.32.1, additive), and their API report;
  - the `tools-mcp` package: its client constructor, its configuration keys and seams, its refusal codes, its exports and API report, and the transport over the seam;
  - its child-process stand-in and its package suite in `packages/tools-mcp/test/`, and which of its case modules import `@heniochos/tools-mcp` by name;
  - the in-client refusal when the seam reports a profile it cannot enforce (deliverable 5's in-client rules);
  - `docs/build/pr/T82.md`, `docs/build/runs/T82.md` and T82's `DEFERRALS.md` rows, which list the items moved here.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-KRN-405](../2_canonical_spec.md#req-req-krn-405), [REQ-SEC-300](../2_canonical_spec.md#req-req-sec-300), [REQ-SEC-338](../2_canonical_spec.md#req-req-sec-338) and [REQ-KRN-441](../2_canonical_spec.md#req-req-krn-441), this ticket's rows;
  - for the boundary only: [REQ-SEC-500](../2_canonical_spec.md#req-req-sec-500) (the `ExecHandle` seam and the `SandboxProvider` SPI; background start is a later slice), T46's; [REQ-KRN-221](../2_canonical_spec.md#req-req-krn-221) and [REQ-KRN-222](../2_canonical_spec.md#req-req-krn-222) (the kit's stages and S3's typed refusal on a missing configuration or seam), T19's; [REQ-DX-533](../2_canonical_spec.md#req-req-dx-533) (the empty-cache install), T1's.
- **Spec sections:**
  - [§9.3](../2_canonical_spec.md#s9-3), the section text above its table: "Standalone adoption" (satellites `tools-mcp`, DOC-026) and the Tiers paragraph as amended (C0 refuses an HTTP MCP server; the HTTP clauses of REQ-KRN-441 are C1);
  - [§2.3](../2_canonical_spec.md#s2-3): the next adoption tier (`tools`), the kit rule, and "Live witnesses" (a part LV-09 never loads closes its standalone-adoption rows on LV-11 through its kit's S2);
  - [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows 80 and 81, INJ-07q and HOST-07r: both serve REQ-KRN-441's clauses that T82 keeps, the header-annotation exclusion and the HTTP+SSE refusal (re-confirm).
- **Package graph:** `docs/2_canonical_spec_artifacts/package-graph.csv` rows 26 and 27: `tools` depends on `contracts` only; `tools-mcp` is a satellite of part `tools`, depending on `tools` and `contracts`, with `@modelcontextprotocol/client` as its third-party runtime dependency.
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, T65a's (the 1.75 reading and the style gate), T78a's and T81a's.
- **The style guide:** `docs/contributing/style.md` (AC11).
- **Code** (at 3afea01; re-confirm as T82 leaves it):
  - The macOS backend, `packages/sandbox/src/macos/`:
    - `spawn.ts`: `runSandboxed` (:57–127), whose one `spawn` (:60–66) starts `SANDBOX_EXEC` with `stdio: ["ignore", "pipe", "pipe"]` and buffers each stream to `OUTPUT_LIMIT` until close (:67–76, :109–125); the group kill at the leader's exit and the `DRAIN_MS` close (:100–108); `signalGroup` (:47–54);
    - `backend.ts`: `exec` (:380–501), with its checks in order: a closed handle (:385–387), the helper (:388–395), imported secrets (:396–403), the holder generation (:404–412), `buildEnvironment` (:413–420), the argv (:421–435), the timeout (:436–441), the write set (:442–447) and the working directory (:448–460); then the fence registry's `starting`, `started` and `exited` rows around `runSandboxed` (:462–481); `close` (:624–626); `setup` and `resume` (:719–756), which render the profile and return the handle;
    - `fence.ts`: the registry's rows (:3–8, :36–56) and the stop of a previous holder generation's live groups (:9–17);
    - `environment.ts`: `buildEnvironment` (:63) and `spawnGuard` (:136);
    - `profile.ts`: `renderProfile` (:125), and its refusals, among them a weaker-mode extension (:130–137) and a protected root inside a reachable root (:196–205).
  - The backend's tests, `packages/sandbox/test/macos/`:
    - `static.test.ts`: `spawnFindings` (:35–120), which holds `spawn.ts` as the only `node:child_process` importer, starting only the two fixed paths with no shell; the count of `runSandboxed(` calls in `backend.ts` and the `spawn` form (:172–178); and the mutation cases (:186–226);
    - `support.ts`: `world()`, per-test temp roots of fake files (:1–5, :70–117), `profileOf` (:122–151), `fenceLedger` (:153–168), `backend` and `placement` (:170–199), `listeners` and `socketAt` (:226–253), `fakeKey` (:255);
    - `cases.ts`: `LOCAL_CASES` (:91), the cases T61 hands T97's compute kit; `cases.test.ts`; `probe.test.ts` (the core's admission over the real backend, :1–60);
    - `surface.test.ts`: the subpath's import rule (:38–44) and `MACOS_BACKEND_VERSION` and `MACOS_CAPABILITIES.backend.version` in step with the package (:36–37); every test file there imports `./no-network.js` first.
  - The sandbox core, `packages/sandbox/src/`:
    - `sandbox.ts`: `SandboxHandle` (:132–141), whose `start(command)` returns a `Refusal` (:137); `admit`, which refuses a weaker-mode extension before the backend sees it (:288–294); `FEATURES`, whose `start` answers "background processes are a later slice" (:182–188); `lazyHandle` (:359), with `authorized` (:413), `guarded` (:431), `secretFree` (:441), `exec`'s pre-checks (:490–501), `close` (:526) and `start`'s refusal (:536);
    - `provider.ts`: `SandboxProvider` (:60–84), whose `setup` and `resume` return an `ExecHandle` (:75–80), and whose comment keeps background start a later slice (:64–65); `checkProbe`, which refuses `enforcement_unavailable` on a dimension the probe did not enforce (:200–214).
    - `backend.ts`'s probe (:637–709), which reports level `none` with `profile-refused-<code>` when the profile does not render (:651–672).
  - `tooling/api/semver.mjs`: a member change to an exported interface sizes `signature-changed`, major (:175–182). No package depends on `@heniochos/sandbox` at 3afea01.
  - `packages/contracts/src/compute/seams.ts`: `ExecHandle` (:40–65), "Background processes … are later slices" (:43); every call a request and response or a stream (:6–7). T82 adds `InteractiveExec`, `InteractiveCommand` and `InteractiveStart` here (T82a ruling 0, point 1).
  - `packages/authority/src/compile.ts`: `PLACEMENT_KINDS`, which holds `mcp-stdio` (:35), and `compileAuthority` (:308).
  - CI-11a, `tooling/kits/standalone.mjs`:
    - `partsOf` (:65–74), which groups members by their graph row's part, so `tools-mcp` is a member of `tools`;
    - `allowedPackages` (:184–200) and `forbiddenModules` (:216–229), the S2 probe's set, which already holds every member of the part;
    - `subjectOf` (:231–244), the core member's version and a digest over every member's built files;
    - `runKit` (:270–324);
    - krn-221's `conformanceKitsCheck` (:402–454), whose `kitFile` (:414) is the first member's `test/kit.ts`, so a second member's kit never runs;
    - `planFor` (:335–366) and arch-901's `standaloneSetCheck` (:471–516), which reads only the standalone-required C0 parts (:483).
  - `tooling/graph/example-run.mjs`: `KIT_CHILD_TIMEOUT_MS`, 300,000 ms (:93; ADR-267), and `runInChild` (:104).
  - `tooling/graph/examples.mjs` (R9): a row with no example is not-run, `example-not-landed` (:126–129); `examples/index.csv` line 15, the `tools` row, planned.
  - `tooling/test/standalone.test.mjs`: the fixture-part helpers (:34–56), krn-221's whole-tree case (:79–99) under `KRN_221_TIMEOUT_MS`, and the failed-case naming case (:102–132).
  - `tooling/test/whole-tree.mjs`: `KRN_221_TIMEOUT_MS`, 900,000 ms (:10), and the closed list's entry rule (:1–5).
  - T1's pack harness, `tooling/pack/harness.mjs`: `packAll` (:37–53); `emptyCacheInstall` (:113–179), which installs into a fresh store, cache and HOME, offline by default (:114, :151), with no lifecycle-script flag of its own; `installMatrix` (:181–220); and `tooling/test/pack.test.mjs`, which packs two template packages with no dependency (:18–48).
  - `pnpm-workspace.yaml`: `ignoreScripts: true` (SD-174), the release-age floor, and `storeDir: .pnpm-store`, the worktree's own store.
  - `packages/contracts/package.json`: `typebox` 1.4.4 is a third-party runtime dependency of `contracts` too.
  - The models:
    - `tooling/test/state-carrier.test.mjs` (:1–12): a test over the built packages, importing each `dist` entry by path;
    - `packages/tools/test/kit.ts` and `adopter.ts`: the `tools` kit and its S2 adopter over the bare loop's `ExecHandle`;
    - `packages/model-aisdk/test/kit.ts` (:1–2): a part's kit that lives in its satellite, because the core cannot depend on the satellite;
    - testkit's `knobStage` (`packages/testkit/src/kit.ts:390–444`), which fails a `kit.config` key with no case (:408–411), and `runStandalone` (:478–560), whose report passes only when every stage its part's plan requires passed (`STAGE_TABLE`'s `tools: kit()`, S0–S4).
- **`DEFERRALS.md` rows,** for the boundary only:
  - T82's rows, once T82 opens them, among them its LV-07 rows for REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441;
  - D-T61-4 (the backend's wiring for T64 and T94) and D-T61-5 (where the backend lives once `sandbox-local` exists, T108);
  - D-T46-8 (the sandbox kit's backend-run S3 cases, T97);
  - D-T1-2 (REQ-DX-533's LV-09 leg, the harness online at T118);
  - D-T19-2 (krn-221's CI-11a leg);
  - D-T69-1 to D-T69-6, which name no item moved here (re-confirm).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T1, T14 to T16, T18 (with T19's kits), T27, T28, T49, T60a, T61, T64a, T69 (and its host-safety incident), T76, T76a, T81 and T81a, and T82's once it is written.
- **Earlier tickets:**
  - T1 (SD-006, SD-174; ADR-006, ADR-010: the pack harness and the empty-cache install), T15 (SD-013; ADR-087, ADR-088: install isolation, lifecycle scripts off), T16 (SD-014: licence records), T14 and T27 (the release-age floor and the exact pins);
  - T19 (SD-048; ADR-101: `StandaloneKit`, the stage runner and CI-11a), T18 (ADR-099, ADR-100: the bare loop and `adopt(seams)`), T20 (ADR-102: a kit's fixtures are TypeScript data modules), T79 (ADR-263) and T81 (ADR-266, ADR-267: a failed kit names its cases, a crashed child its cause, and the 300 s and 900 s bounds);
  - T46 (SD-090; ADR-176: the sandbox core and the provider interface), T49 (SD-113; ADR-187: `compileAuthority` and the per-placement profile), T61 (SD-095 to SD-097; ADR-215 to ADR-217: the macOS backend, its profile and its fence);
  - T60 (SD-102: `secret.use`), T69 (ADR-239: the `tools` kit), T80 (SD-142: `admission@1`);
  - T82 (its ADR: the session seam, the transport and what this ticket supplies).

## In scope — deliverables

1. **The backend session** (T82 deliverable 5 (moved), "Every stdio server starts inside the run's sandbox, its profile compiled for its placement from the run's grants"; ruling 1, "MOVES TO T82a", first item).
   - The macOS backend's handle implements T82's `InteractiveExec`: start, stdin write, streamed stdout and stderr, exit, and kill, with `InteractiveCommand` and `InteractiveStart` as T82 defines them, by the names T82's ADR gives.
   - **One start path.** `spawn.ts` stays the only module that imports `node:child_process`. A session starts through it, by `SANDBOX_EXEC`'s fixed path with no shell, as `-p <the rendered profile> -- <argv>`, with a stdin pipe. The one-shot `runSandboxed` and the session share one `spawn` call site, or the static test names each site and holds both to that form. `/bin/ps` stays the only other program.
   - **The same checks, in the same order, as `exec`** (`backend.ts:385–460`): a closed handle, the helper, imported secrets left in the orchestrator's environment, the holder generation, `buildEnvironment` with its recorded names, the argv, the time bound, and the working directory under the profile's reading. Each refusal is the code `exec` returns, and nothing starts. The checks are one shared function or path, so the two cannot drift.
   - **The same profile.** The session runs under the profile `setup` or `resume` rendered for the placement, the handle's own rendering, never a second one.
   - **The fence.** A session appends `starting` before its spawn, `started` with its process group once the group exists and before the start is reported, and `exited` once it has ended (`fence.ts:3–8`). So a stop of a previous holder generation kills a live session's group and is confirmed as for a one-shot command (T61; ADR-217).
   - **Streaming.** Output reaches the caller as it is written, before the process exits. The backend buffers no stream without a bound. The bound, and what happens when a reader falls behind it, are T82's seam's, or the ADR states them. A one-shot command keeps `OUTPUT_LIMIT`, `DRAIN_MS` and its exit mapping unchanged.
   - **Teardown.** When the session's leader exits, the rest of its group is killed and its pipes close within `DRAIN_MS` (`spawn.ts:100–108`). `request.timeoutMs`, which `ExecRequest` requires, bounds the session's whole life. Kill, an abort, the end of that bound, `close()` on the handle and a fence stop each kill the whole group. A write after the exit is the seam's typed answer, never an unhandled `EPIPE`.
   - **Write set.** `writeSet: "watch"` refuses `capability_unsupported` as `exec` does (`backend.ts:442–447`); `diff` records a write set only where T82's `InteractiveStart` or exit can carry one, and is otherwise refused.
   - **Capability record.** If T82's seam adds a capability member, this ticket sets it in `MACOS_CAPABILITIES`. It adds none of its own.
   - **Tests** in `packages/sandbox/test/macos/`, on the real `/usr/bin/sandbox-exec`, in T61's form (`support.ts`): per-test temp roots of fake files, loopback listeners the test opens, `fakeKey`, and teardown that asserts every process group gone, signalling only the groups its fence registry recorded. Each new case joins `LOCAL_CASES` by its own id, for T97's compute kit (D-T46-8).
   - **The static test** (`static.test.ts`) is extended, in its own commit, to hold the session's start: the count and form assertions (:172–178) name every start site, and at least two new mutation cases fail, a session started from another path and one started through a shell. No existing case is dropped or loosened (BM-TEST-01).

   (REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441, their real-backend parts)
2. **The core's pass-through.** `createSandbox`'s handle (`lazyHandle`, `sandbox.ts:359`) passes T82's session seam to the backend's handle.
   - A session start passes every check `exec` passes there (:490–501): a closed handle, a file-only placement, the caller's `Authorization` present and unexpired, no credential in the argv or the environment, no name in both the allowlist and the credential environment, the spawn guard, and the decision point's guard last, so a single-use authorization is consumed only by a start that runs.
   - `SandboxHandle.start`, `features()` and `FEATURES` stay as they are. REQ-SEC-500's background start stays a later slice. The session is T82's attached stdio process, bounded by its handle. The ADR records the distinction, for REC.2.
   - **Its form.** `SandboxHandle.start` keeps its background-start refusal, so the core never carries the session as `start`. It exposes T82's `InteractiveExec` as one new `SandboxHandle` member, or as a new exported function over the handle, named in the ADR. It reaches the backend's session through a typed provider return that the ADR records. A member added to `SandboxHandle` or `SandboxProvider` sizes major, so `sandbox` goes to 0.5.0. No package depends on it, so no range moves, and `MACOS_BACKEND_VERSION` and `MACOS_CAPABILITIES.backend.version` follow (`surface.test.ts:36–37`).
   - **Re-confirm the request.** `ExecRequest` carries the `Authorization`, the spawn environment, the holder generation, the working directory and the time bound, so these checks read the start's request (T82 ruling 2, point 5; T82a ruling 0, point 1). The worker re-confirms that T82's landed `InteractiveExec.start` takes the one-shot `ExecRequest`. If it does not, the stop rule fires (deliverable 7). A session never starts through the core without the checks `exec` has.
   - **Tests** over the core's fakes, in the form of `packages/sandbox/test/handle.test.ts`, one per check, and one case over the real backend through `createSandbox`'s admission, as `probe.test.ts` does.
3. **The real-sandbox test** (T82 AC5 (moved), its real-sandbox clauses; ruling 1, "MOVES TO T82a", second item).
   - A test in `tooling/test/`, over the built packages, in `state-carrier.test.mjs`'s form. It compiles an `mcp-stdio` placement's profile from a grant set through `compileAuthority`. It admits that profile through `createSandbox` with the real macOS backend, whose probe runs under the real profile. It then starts a stub stdio MCP server through T82's client, over the core's handle (deliverable 2).
   - **The stub server** is a script the test writes into its per-test temp tree. It runs on a binary at a fixed absolute path that the placement's profile lets it read and execute: the verified toolchain's Node, with the toolchain's own Node directory, never the worktree root, declared as a read root in the placement input, or a system binary. It speaks the stdio framing T82's transport speaks. From inside the box it reports what it sees:
     - its environment: only the allowlisted names, with no fake credential's value;
     - its credentials: a read of each fake credential file in the fake home and workspace (T61's `world()`) is refused by the sandbox;
     - its network: a connection to a loopback listener the test opens, which the profile does not grant, is refused, and the listener records no connection;
     - the keystore: a read of the fake keystore path is refused, and neither the server's environment, its argv nor the compiled profile's allow rules hold that path. The custody denials T49 and T61 add are deny rules, and the reading of "no keystore path in any profile" is T82's ADR's. If that ADR is silent, it is marked for REC.2.
   - **No key material.** A scan of the stdio bytes in both directions finds no fake credential's value and no keystore path. A fake secret is bound through the backend's `deps.fingerprints` (`backend.ts:127–128`) and appears in no environment, argv or stdin of the server; its `secret.use` route is T82's.
   - **The unenforceable profile.** A profile the real backend cannot enforce is refused at `createSandbox`'s admission by the backend's probe under that profile, never by a stand-in. A protected root inside a reachable root (`profile.ts:196–205`) probes `profile-refused-config_invalid` at level `none` (`backend.ts:651–672`), and `checkProbe` refuses `enforcement_unavailable` (`provider.ts:200–214`). A weaker-mode extension is refused by the core first (`sandbox.ts:288–294`), so it is not this case. No handle is issued and T82's client gets no session: the fence registry has no `starting` row, and the process table holds no process of the test's own. A start the real backend refuses at the helper re-check (`backend.ts:388–395`) returns `enforcement_unavailable` through T82's client, which reports its in-client refusal, and nothing starts.
   - **Host safety** (T61's rules; the T69 incident). The test runs `/usr/bin/sandbox-exec` as T61's cases do: per-test temp roots, fake files, loopback listeners it opens, and a fake keystore path. Binaries are named by absolute path, with no `npx` and no package-manager exec. The test signals only the process groups its own fence registry recorded, never a process by name. Its teardown asserts each of them gone. The test's own process dials nothing: before its other imports it replaces the connecting entry points as `packages/sandbox/test/macos/no-network.ts` does, keeping `net.createServer` for its listeners.

   (REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441, their real-backend parts)
4. **The `tools-mcp` kit** (T82 deliverable 7 (moved); T82 AC7 (moved), its kit clause).
   - `packages/tools-mcp/test/kit.ts` exports `kit`, a `StandaloneKit` at tier C0 for part `tools`. It is the satellite member's module of the `tools` part's conformance kit, beside T69's `packages/tools/test/kit.ts`. It lives in the satellite because `tools` can never depend on `tools-mcp` (package-graph.csv row 26), as the model part's kit lives in `model-aisdk` (`packages/model-aisdk/test/kit.ts:1–2`). No `tools` → `tools-mcp` edge is added, as a dependency, devDependency or import.
   - **S2.** `adopt` is a hand-rolled adopter, `test/adopter.ts`, on testkit's bare loop. It uses the registry, the surface compiler, the intake pipeline and the built-ins from `@heniochos/tools`, and T82's client from `@heniochos/tools-mcp`, over the loop's `ExecHandle` and an `InteractiveExec`. It lists one MCP tool, compiles a surface that holds it, and completes one call to it through intake. No kernel, `compose` or composition is loaded.
   - **The server in the kit.** The client's session is a kit-local, in-memory stand-in for T82's seam, in `test/`, behind which an in-memory MCP server speaks T82's stdio framing over the session's byte streams. No case in the kit's child starts a process. The adopter supplies the client an `ExecHandle` and an `InteractiveExec`, in the form T82's ADR names, with no kernel and no `compose`. By the operator's answer, addendum 14, item 21, received 2026-11-26T09:54:22.346Z: "Read it as the compute seams (Recommended)" (T82a ruling 1, point 6), that meets REQ-KRN-405's "with only an `ExecHandle`". The option read: "Treat `ExecHandle` plus the additive `InteractiveExec` as meeting \"only an ExecHandle\": both are contracts compute seams, and the point is no kernel or compose. T82 and T82a record it as a C0 reading in their ADRs, and spec reconciliation (REC.2) settles the wording. No change now." This ticket's ADR records the C0 reading, for REC.2.
   - **S3.** `construct` builds T82's client by the name T82's ADR gives. `required` lists each configuration key and seam whose absence must refuse, and each absence refuses with a typed `Refusal` (REQ-KRN-222). `scenarios` holds the cases of each T82 case module that runs on the in-memory stand-in and imports `@heniochos/tools-mcp` by name, each by its id. If such a module imports `../src`, or reads a file that leaves `test/`, this ticket moves it the way T81a moved T53's and T80's modules, through its imports and run-time reads only, with every case id and check unchanged. A T82 case that needs a process stays in the package suite, and the ADR lists it.
   - **S4.** `kit.config` holds every key of T82's client configuration, less those the ADR lists with their reasons. Each key has a knob case, since testkit fails a key with none (`kit.ts:408–411`), and each numeric limit key has a limit case.
   - **Imports.** The kit and every module in its import closure import the parts only as `@heniochos/*` entries, and name only exports in each entry's API report. They import no relative module outside `test/` (S1), and import the client library only through `@heniochos/tools-mcp`.
   - **The kit test.** `test/kit.test.ts` runs the kit through T19's `runStandalone`, as `packages/tools/test/kit.test.ts` does, and checks every S3 case id by name.

   (REQ-KRN-405)
5. **krn-221's satellite kits** (ruling 1, "MOVES TO T82a", D7's second sub-item).
   - `conformanceKitsCheck` runs every member's `test/kit.ts` of a part, not only the first (`standalone.mjs:414`), each through `runKit` with the part's members, as now.
   - A part passes only when each of its member kits' reports passed. A failed or crashed member kit is a finding at that kit's own path. The part's details name that member, its failed cases (ADR-263) and a crashed child's cause (ADR-266). The whole-tree case's message (`failedCases`, `standalone.test.mjs:49–55`) names a member kit's failed cases and its cause too.
   - A part with one kit keeps its details entry exactly as now, so the readers of that shape are unchanged: `tooling/test/standalone.test.mjs`, the docs tests of `compose`, `documents-yaml` and `testkit`, and LV-11's record. Only a part with two kits or more gains a per-member entry. Its form is stated in the ADR.
   - The part's plan (`planFor`) stays the core member's report's.
   - **Unchanged:** arch-901 (`tools` is not standalone-required), R9 (the `tools` row stays planned and reads `example-not-landed`), `KIT_CHILD_TIMEOUT_MS`, `KRN_221_TIMEOUT_MS`, and `examples/index.csv`.
   - **Tests** in `tooling/test/standalone.test.mjs`, over fixture parts in `graph-fixtures.mjs`'s form, never product code:
     - a part with two member kits, both passing, passes;
     - with the satellite's kit failing one S3 case, krn-221 fails, naming that member, its case and its reason;
     - a part whose only kit is in its satellite reads as before;
     - the real-tree case still holds, and its details read `tools` with both kits passed.
6. **The packed-tarball install and loop** (T82 AC7 (moved), "from packed tarballs"; ruling 1, "MOVES TO T82a", D7's third sub-item).
   - **The gap.** At 3afea01, T1's harness cannot install any third-party runtime dependency offline. `emptyCacheInstall` installs into an empty store and cache, offline by default (`harness.mjs:113–151`), and `contracts`' own `typebox` already falls in that gap. Two landed tests run packed tarballs offline without the harness: `packages/ledger/test/packed.test.ts` (T72) and `packages/authority/test/packed.test.ts` (T74) extract each tarball into a fresh `node_modules` and link `typebox` from the workspace's installed copy, so nothing is fetched.
   - **The offline form.** This ticket puts the packed set in a fresh box seeded only from the worktree's existing install, never fetched. The ADR states the form chosen and why:
     - (a) that form, with each third-party closure root linked by realpath from the worktree's install (`packages/contracts/node_modules/typebox`, `packages/tools-mcp/node_modules/@modelcontextprotocol/client`), with no installer run;
     - (b) a fallback only: an installer run over a seed from the worktree's install, either a `file:` tarball of each closure member made from its installed copy with overrides mapping every closure name to its tarball, or a copy of the members' entries in the worktree's `.pnpm-store` with a pinned resolution.
   - **Its rules:**
     - the installed closure is exactly the lock's resolved name and version for each third-party package in the packed set's runtime closure: `tools-mcp`'s client library and its dependencies, and `contracts`' `typebox`;
     - an installer form runs with `--offline`, with lifecycle scripts off by its own flag (the workspace's `ignoreScripts` does not reach the box), and with the registry pointed at a closed loopback port, so any fetch attempt fails the install;
     - it never writes to the worktree's `.pnpm-store`, `.pnpm-cache` or `node_modules`;
     - it adds no package, version, lockfile key or licence. The release-age floor (T14, T27) and the licence classification (T16) were applied to these resolutions at T82's lock change, and the test holds the installed versions equal to the lock's.
   - **T1's form is kept.** `emptyCacheInstall`, `installMatrix` and `packAll` keep their behaviour, so `pack.test.mjs` and REQ-DX-533's empty-cache record keep their meaning, and LV-09's online run (D-T1-2) is unchanged. Form (a) needs no harness change. An installer form is a new function, or an option that defaults to today's behaviour.
   - **The loop.** A test in `tooling/test/` packs `contracts`, `tools` and `tools-mcp` with `packAll`'s pnpm. It puts them in a fresh box with the offline form, on each Node line. Then a hand-rolled loop the test writes into the consumer runs there. The loop imports only `@heniochos/contracts`, `@heniochos/tools` and `@heniochos/tools-mcp` from the installed packages, and runs the registry, the surface compiler, intake, a built-in and T82's client over an `ExecHandle` and a session stand-in. A module-load record shows no kernel or `compose`. Under an installer form, the npm installer runs too if the same no-fetch rules hold for it; otherwise its cell is recorded not-run, with its reason in the ADR.
   - The test joins ADR-214's closed list if it runs over 30 s, with its measurement and the reason `packs`.
   - **If no offline form installs the closure** without a fetch, the worker stops and returns to the coordinator before it writes any harness change (deliverable 7; T82a ruling 0, point 7).

   (REQ-KRN-405)
7. **The seam with T82, and the stop rule** (ruling 1, "RULES FOR THE SPLIT", rule 3).
   - **T82 owns:**
     - deliverables 1 to 4 and 6, and deliverable 5's in-client rules;
     - the `contracts` session seam, its name and methods, and its child-process stand-in;
     - the transport in `tools-mcp`, the client, its refusal codes and its exports;
     - AC1 to AC4, AC6, AC5's in-client clauses and AC8's LV-07 rows.
   - **This ticket adds:** the backend session, the core's pass-through, the real-sandbox test, the `tools-mcp` kit and adopter, krn-221's satellite kits, the offline form and its loop, and the ADR.
   - **It changes none of these:**
     - any `contracts` surface: a type, schema, seam, kind or generated file under `packages/contracts/`;
     - any line under `packages/tools/src/` or `packages/tools-mcp/src/`, or either package's `package.json`, other than a `@heniochos/testkit` `workspace:*` devDependency the kit needs, if T82 added none, with only that importer's lock entry; record-lock-times is then the coordinator's. The worker refreshes `tooling/release-age/lock-times.json`'s `lockfileSha256` as its START's lockfile rule says, and the coordinator regenerates the record with its own tool after landing (chain notes, T64a);
     - a landed event body, its source or its `kind-fields.json` entry, the generated kind table, or a committed schema;
     - `renderProfile`'s output, `MACOS_CAPABILITIES` (other than a member T82's seam adds, and `backend.version`, which follows `sandbox`'s version) and the one-shot `exec`'s behaviour;
     - `SandboxHandle.start`, `features()` and `FEATURES`;
     - `package-graph.csv`, `examples/index.csv`, and `pnpm-lock.yaml` beyond the testkit importer's entry above;
     - `KIT_CHILD_TIMEOUT_MS`, `KRN_221_TIMEOUT_MS` and `WHOLE_TREE_TIMEOUT_MS`.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
     - the re-confirm check fails: T82's landed `InteractiveExec.start` does not take the one-shot `ExecRequest` (T82 ruling 2, point 5), so the core's or the backend's checks would lack an input (deliverable 2), or the seam needs a `contracts` change to be served;
     - T82's client takes the session on the object that carries its `ExecHandle`, so the core's handle would need `start` to be the session's start;
     - T82's ADR reads the session as REQ-SEC-500's background start;
     - the kit, the loop or a test needs a T82 export that T82 did not make, or a T82 export behaves otherwise than its ADR states;
     - the stub server cannot run under T61's rendering of the placement's profile without a change to that rendering;
     - S2's module-load probe fails `ambient-context-loaded` because the client library's closure loads `node:async_hooks` or `node:diagnostics_channel` (`standalone.mjs:251`); the probe is never changed;
     - no offline form installs the closure without a fetch (deliverable 6), found before any harness change is written;
     - the lockfile would change beyond the testkit importer's entry. A worker that changes it so must stop for the coordinator to run `record-lock-times.mjs` (chain notes, T64a);
     - `sandbox`'s version move would change another package's range. None depends on it at 3afea01, so a major size takes `sandbox` to 0.5.0 with no range moving.
8. **Records.**
   - One ADR (AC10).
   - The leg-closure rows (AC9).
   - A dated note on D-T61-5: the session's implementation lives in `packages/sandbox/src/macos/` and moves with the backend.
   - A dated note on D-T46-8, naming the session cases added to `LOCAL_CASES`.
   - A row for T94's binding of the session through the core's handle, or a dated note on T82's row for it if T82 opened one. It names the entry this ticket adds, and the checks it runs.
   - The run ledger and the PR body record the move: T82's deliverable 7, deliverable 5's backend half, AC5's real-sandbox clauses, AC7 and AC8's CI row, with REQ-KRN-405 whole and REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441 as parts. They moved from T82 by the coordinator's ruling 1 for T82 of 2026-11-26 (`2026-11-26-T82-ruling-1.txt`, SHA256 `a6fd158e6540a05cc6e1971ff3f38aca1c242a3f56ca82ed2021b61175a915cc`).

## Out of scope

- **Everything T82 keeps** (ruling 1, "T82 KEEPS"):
  - deliverables 1 to 4 and 6, and deliverable 5's in-client rules: the environment allowlist, no keystore path and no key material, destination-bound `secret.use`, the header-annotation exclusion and the in-client refusal of an unenforceable profile;
  - the `contracts` session seam, the transport, the client, its child-process stand-in and its package suite;
  - the `tools` registry change for admitted servers (finding 2), the import claim's four points (finding 4) and T2's validator (finding 5);
  - AC1 to AC4, AC6, AC5's in-client clauses and AC8's LV-07 rows.
- **Earlier parts:**
  - the sandbox core and the provider interface: T46;
  - the macOS backend's one-shot command, profile, environment and fence: T61;
  - `compileAuthority`: T49;
  - the bare loop: T18; `StandaloneKit`, the stage runner and CI-11a: T19;
  - the `tools` kit and docs page: T69;
  - the pack harness's empty-cache install: T1.
- **Later:**
  - REQ-SEC-500's background start, PTY and ports;
  - the HTTP clauses of REQ-KRN-441 (A-16);
  - the Linux backend's session: T108 (1b; see Notes);
  - the composition's binding of the session and of the client: T94;
  - the kernel's permit handle for sessions, if T82's ADR gives it one: T94;
  - an indexed `tools` example (D-T8-2).
- **The live closures:** LV-07 (T117, 1b) for this ticket's parts of REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441; LV-11's CI-11a at GATE-LIVE-1 (T121) for REQ-KRN-405.

## Acceptance criteria

- [ ] AC1 — The backend session (deliverable 1), on the real `/usr/bin/sandbox-exec`, in `packages/sandbox/test/macos/`:
  - a stub that writes a line, then waits on stdin, delivers that line to the reader before the test writes, and answers what the test writes. So stdin is open and output streams before exit;
  - exit is reported with its kind;
  - kill, an abort, `close()` on the handle and the leader's exit each leave no process of the session's group, and teardown asserts every group gone;
  - a stop of a previous holder generation kills a live session and is `confirmed`;
  - each check of `exec` (`backend.ts:385–460`) refuses a session start with `exec`'s code, and nothing starts: no `started` row in the registry;
  - the recorded environment names only the allowlisted names, and a credential value refuses the placement;
  - `static.test.ts` holds every start site to the fixed path with no shell, and its new mutation cases fail.
  - Each new case is in `LOCAL_CASES`.

  (REQ-SEC-300, REQ-SEC-338, REQ-KRN-441) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The core's pass-through (deliverable 2):
  - through `createSandbox`'s handle, a session start is refused, with nothing started, on a closed handle, a file-only placement, a missing or expired `Authorization`, a credential in the argv or the environment, the spawn guard's refusal and the decision point's guard;
  - a start that passes them reaches the backend, and the guard's authorization is used once;
  - the session is reached through the one `SandboxHandle` member or exported function the ADR names, and `features()` and `start` answer as at T82's close.

  (REQ-SEC-300) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T82 AC5 (moved), its real-sandbox clauses (deliverable 3), in `tooling/test/`, over the built packages:
  - the stub stdio server, started through T82's client over the core's handle with an `mcp-stdio` profile compiled by `compileAuthority`, runs under the real macOS backend;
  - from inside the box, its environment holds only allowlisted names, each fake credential file and the fake keystore path is refused, and a connection to an ungranted loopback listener is refused with none recorded;
  - the protocol scan finds no key material, and the fake secret bound through `deps.fingerprints` appears in no environment, argv or stdin of the server;
  - an unenforceable profile is refused at admission by the real backend's probe, with no handle, no `starting` row and no process; a start the real backend refuses returns its typed reason through T82's client, and nothing starts;
  - teardown leaves no process group the test started.

  (REQ-SEC-300, REQ-SEC-338, REQ-KRN-441) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T82 AC7 (moved), its kit clause (deliverable 4):
  - `test/kit.test.ts` runs the `tools-mcp` kit through T19's `runStandalone`, and S2 to S4 pass: S2's bare loop completes one MCP tool call through the registry, the surface compiler and intake, every S3 case id passes by name, each required key and seam is refused at construction, and each knob and limit passes;
  - through CI-11a's `runKit` on the final tree, on each Node line, the kit passes S0 to S4: S1 finds no relative import leaving `test/`, no deep import and no unexported name, and S2's module-load probe finds no kernel, `compose` or other undeclared part;
  - no case in the kit's child starts a process;
  - T8's graph check holds `tools` to `contracts` as its only workspace dependency, and `tools-mcp` to `tools`, `contracts` and the client library;
  - with the adopter's MCP call removed, or one required key's refusal removed, the kit test fails.

  (REQ-KRN-405) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — krn-221's satellite kits (deliverable 5):
  - on the fixture parts, a two-kit part passes only when both kits pass;
  - a failing satellite kit fails krn-221, naming its member, case and reason, with the finding's shape unchanged;
  - a part whose only kit is in its satellite, and every one-kit part, keep their details entry as before;
  - on the real tree, krn-221 reads `tools` passed with both kits passed, and its findings name no `tools` stage.

  (REQ-KRN-405) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — T82 AC7 (moved), its packed-tarball clause (deliverable 6):
  - on each Node line, the offline form puts the packed `contracts`, `tools` and `tools-mcp` and their third-party closure into a fresh box with nothing fetched (no installer, or an installer run `--offline` with scripts off and the registry unreachable), and the installed versions equal the lock's;
  - the hand-rolled loop there completes one MCP tool call with no kernel or `compose` loaded;
  - with one closure member left out, the loop fails to load it; with a version that differs from the lock's, the test's version check fails;
  - the worktree's store, cache and `node_modules` are unchanged;
  - `pack.test.mjs` passes unchanged.

  (REQ-KRN-405) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The seam (deliverable 7):
  - a `git diff` against T82's close shows no change under `packages/contracts/`, `packages/tools/src/` or `packages/tools-mcp/src/`;
  - nor to `tooling/registry/kind-fields.json`, the generated kind table, a committed schema, `package-graph.csv`, `examples/index.csv`, `pnpm-lock.yaml` beyond the testkit importer's entry (deliverable 7), or the three bounds;
  - nor to `renderProfile`'s output, `FEATURES` or the one-shot `exec`'s tests other than `static.test.ts`'s extension and the new session cases and helpers in `cases.ts` and `support.ts`, with no existing case changed;
  - T61's backend tests and T46's core tests pass;
  - `sandbox` moves as the semver gate sizes it (0.5.0 if major, with no range moving), `MACOS_BACKEND_VERSION` and `MACOS_CAPABILITIES.backend.version` follow it, `contracts` does not move, and the API report lists any new export;
  - if the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The times. On each Node line, the run ledger and the PR body record each of these, with its command's start and end loads:
  - the `tools-mcp` kit child's time through `runKit`;
  - krn-221's time;
  - the real-sandbox test's time;
  - the packed-tarball test's time.

  The caps are never stretched. A kit child past two-thirds of its cap, or krn-221 past two-thirds of its bound, fires ADR-267's revisit trigger, and the run ledger records it. A kit child or krn-221 past its cap is a timeout, rerun once and load-attributed, as at T81a; no bound is raised here. Nothing stops. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — T82 AC8 (moved), its CI row, and the LV-07 legs of this ticket's parts. These are leg closures, a record of the owed legs, closed only by the leg tickets' evidence:
  - REQ-KRN-405 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1);
  - this ticket's parts of REQ-SEC-300 and REQ-KRN-441 (spine rows), and of REQ-SEC-338, on LV-07 COMPOSED (T117, 1b, at GATE-LIVE-1): the pinned stdio server under the real macOS backend in the composed run. Their in-client parts are T82's rows on the same leg.

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. Every leg named here runs later, so a `DEFERRALS.md` row is opened at close for each, naming T82's row for the other parts. *(agentic · layer: engineered)*
- [ ] AC10 — The ADR. It notes that T82's contract held these items, and that they land here by the coordinator's ruling 1 for T82 of 2026-11-26 (`2026-11-26-T82-ruling-1.txt`, SHA256 `a6fd158e6540a05cc6e1971ff3f38aca1c242a3f56ca82ed2021b61175a915cc`). It records:
  - the backend session: its start site, its shared checks, its fence rows, its stream bound and back-pressure, its teardown and its time bound;
  - the core's pass-through: the `SandboxHandle` member or exported function, the typed provider return, the version move, and why REQ-SEC-500's background start stays a later slice;
  - the real-sandbox test's stub, its binary and the reading of "no keystore path in any profile";
  - the kit: its constructor, its required keys and seams, S3's case lists by module, S4's knobs and limits with each key left out and its reason, the session stand-in, each T82 case kept in the package suite, and the C0 reading of "with only an `ExecHandle`" by the operator's answer of 2026-11-26 (addendum 14, item 21), for REC.2;
  - krn-221's per-member form;
  - the offline form, (a) or an installer fallback, why it never fetches, and, for an installer form, the npm cell;
  - that this ticket lands the `tools-mcp` S2 stage that T69's contract (Out of scope; Notes' Kit line) names as T82's.

  Each point where the spec and K3 are silent is marked for REC.2. *(agentic · layer: engineered)*
- [ ] AC11 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected;
  - `pnpm api` drift and semver;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T82 with their ACs (ruling 1, "MOVES TO T82a"). The manifest's generated index keeps all four at T82 (Notes). This ticket stamps the first whole, and T82's PR does not stamp it. It stamps the other three as parts, and T82's PR stamps their in-client parts.

REQ-KRN-405
REQ-SEC-300 (part: the server process under the real macOS backend, the core's checks on its start, and the real backend's refusal of a profile it cannot enforce; AC1 to AC3; T82 holds the in-client refusal when the seam reports a profile it cannot enforce)
REQ-SEC-338 (part: under the real backend, the allowlisted environment, the refused keystore read and the protocol scan, and no keystore path in the compiled profile's allow rules; AC1, AC3; T82 holds the in-client allowlist, no keystore path or key material it sends, and destination-bound `secret.use`)
REQ-KRN-441 (part: under the real backend, the environment allowlist, no ambient credentials and no network; AC1, AC3; T82 holds the in-client allowlist, the header-annotation exclusion and the HTTP+SSE refusal)

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: no `tools` → `tools-mcp` edge; the satellite carries the part's third-party runtime dependency; the adopter loads no kernel or `compose`, and S2's probe holds it;
- **enforced safety by default**: every extension-started process runs under the default-on sandbox; a session start passes every check a command passes; a profile the backend cannot enforce refuses the start, fail-closed;
- **secrets**: no key material reaches the server, and the keystore path is never given to it;
- **live-first acceptance**: no LV-07 or LV-11 cell is claimed from fixtures, and the legs are owed (AC9);
- **reserved strings**: the seam's, part's and refusal names exactly as registered;
- **out of scope**: no HTTP MCP at C0, and no background start;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR for the backend session, the core's pass-through, the real-sandbox test, the `tools-mcp` kit, krn-221's satellite kits and the offline form (AC10), with no shared-decision id. T82's contract owned none. Its consumers are T90 (AC4), T101 (INJ-01k at GATE-LIVE-0), T94 (the binding), T97 (the compute kit's cases), T106 and T121 (CI-11a), T108 (the Linux backend), T117 (LV-07) and T118 (the harness at LV-09).
- **Shared decisions consumed:**
  - SD-001, SD-004, SD-006, SD-174 (T1); SD-146, SD-147, SD-148, SD-154 (T2); SD-024, SD-026 (T3); SD-176 (T10);
  - SD-013 (T15); SD-014, SD-015 (T16); SD-045 (T8); SD-047 (T18); SD-048 (T19);
  - SD-090 (T46); SD-113 (T49); SD-102 (T60); SD-095, SD-096, SD-097 (T61); SD-139 (T69); SD-142 (T80).
- **Kit:** the `tools-mcp` module of the `tools` part's kit (S0–S4) is this ticket's, moved from T82. The `tools` kit and docs page stay T69's, and the `tools-mcp` package README is T82's, if T82 writes one.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps these four ids at T82. This ticket stamps REQ-KRN-405 whole, and T82's PR does not (ruling 1, "MOVES TO T82a", last item). Both tickets stamp the other three, each as a part naming the other's. So the validator's four `reqindex` warnings fall on this file, as T78a's four fell on its own.
- **The Linux backend.** T108's skeleton (1b) mirrors T61's backend. The round-1b extend that writes its body reads this ticket's ADR. It either has the Linux backend implement T82's `InteractiveExec`, or records REQ-SEC-300's Linux claim as held.
- **Anchors to re-confirm at build time:** the code lines in § Load, which are at 3afea01 and move with T82; T82's ADR's (ADR-270) names for `InteractiveExec`, `InteractiveCommand` and `InteractiveStart` in `contracts/compute/seams.ts` (`contracts` 0.32.1), their methods, the client's constructor, its configuration keys and its refusal codes; `leg-amendments-r1.csv` rows 80 and 81.
- **Hints from earlier gates** (not requirements):
  - Every `packages/sandbox/test/macos/` file imports `./no-network.js` first. A `src/macos/` module imports only `@heniochos/contracts` entries, `node:` built-ins, `./[a-z]+.js` and the core's `../credentials`, `../provider`, `../refusals` and `../support` (`surface.test.ts:38–44`).
  - `MACOS_BACKEND_VERSION` and `MACOS_CAPABILITIES.backend.version` move with `sandbox`'s version (`surface.test.ts:36–37`).
  - If the client library's closure loads `node:async_hooks` or `node:diagnostics_channel`, S2 fails `ambient-context-loaded`. That is the stop rule's case, never a probe change.
  - On macOS a write from `process.stdout` to a pipe is asynchronous. A child that reports and then blocks should report with a synchronous write (`fs.writeSync`), or the line may never reach the parent (chain notes, T78a).
  - Node needs reads at start-up that a deny-default profile may not allow. T61's cases use `/bin/sh`, `/usr/bin/true` and git. If the stub cannot start under the rendering, that is the stop rule's case, never a profile change.
  - A kit imports its own package by name, so `typecheck` builds the package first. A new export the kit uses fails S1 until `pnpm api` has run (chain notes, T19).
  - The kit's child transpiles only the kit directory's sources. A satellite's built entry resolves its third-party dependency from the satellite's own `node_modules`, as `model-aisdk`'s kit does. So the kit names the client library only through `@heniochos/tools-mcp`.
  - A whole-tree case over 30 s joins ADR-214's closed list with its measurement (`tooling/test/whole-tree.mjs:1–5`).
  - Name binaries by absolute path, check `pwd` inside the worktree, and never use `npx`, a package-manager exec, or `cd` in an env script (chain notes, T69).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
  - krn-221 took 91 s on v24 and 99 s on v26 in T81a's gate at load 6 to 13, and 576 s and 598 s in T81's gate 4.
- **Size.** The estimate is about 1,100 to 1,400 changed lines raw:
  - the plan check's figures: about 230 for the backend session, about 150 for the real-sandbox test, and about 380 for the S2 stage;
  - up to about 640 more that the plan check left out or that this contract adds:
    - the core's pass-through and its tests (about 80);
    - the static test's extension and the `LOCAL_CASES` entries (about 40);
    - krn-221's per-member run and its fixture tests (about 130);
    - the offline form (about 40 in T72's and T74's landed form, up to about 120 for an installer fallback) and the packed-tarball loop test (about 150);
    - the real-sandbox test's compiled profile, unenforceable case and teardown (about 80);
    - the kit's in-memory session stand-in (about 40).

  Read at 1.75 times, this budget is about 1,400, and the estimate's top is at it. If this ticket's own plan check sizes it raw over about 1,400, the worker returns the per-deliverable breakdown and the coordinator rules on the cut. The weakest seam is between deliverables 1 to 3 (the process placement) and deliverables 4 to 6 (the S2 stage).
- **Why this is an insert.**
  - T82's plan check sized T82 at about 2,755 changed lines raw, against 1,100 read at 1.75 times (about 1,925).
  - It proposed this cut, and the coordinator accepted it (T82 ruling 1).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-11-26: split at its fallback seam, between deliverables 1 to 3 and 4 to 6, by the coordinator's worker ruling 1 for T82a of 2026-11-26 on this ticket's plan check, which sized it at about 1,860 changed lines raw against its 800-line budget read at 1.75 times (about 1,400). Both are gitignored work files, cited by name and SHA256: `2026-11-26-T82a-worker-ruling-1.txt` (`d39fc5272b1599f4c021b22d992adb401b25c1d9b14bfa3e0a2ce85bcb23dc85`) and `T82a-plan-check.md` (`283aa84ecff7287bc4759b63fb4f16e3c6f26ebc4630d7169c5173ad14964bc9`). The run-time insert T82c, at chain row 83c of `00_MANIFEST.md` (`083c_T82c__tools-mcp-kit-and-packed-loop.md`; see that manifest's `## Plan extensions` line of 2026-11-26T23:58:24Z), takes from this contract: deliverable 4, the `tools-mcp` kit; deliverable 5, krn-221's satellite kits; deliverable 6, the packed-tarball install and loop, with its stop rule; deliverable 7's stop cases for those three; AC4, AC5 and AC6; AC8's clauses for the `tools-mcp` kit child, krn-221 and the packed-tarball test; AC9's CI-11a row, REQ-KRN-405 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1); and AC10's points on the kit, krn-221's per-member form and the offline form, with its last point, which T82c's ADR records. The plan check's findings F1, F2 and F3, on the kit, are T82c's. REQ-KRN-405 goes with those ACs: T82c stamps it whole, and this ticket does not, although its `## Requirement IDs` section still lists it; the generated index keeps it at T82. Where this contract's title, file name, chain row, Goal, deliverable 7's "This ticket adds" list, Out of scope's LV-11 closure, Notes' ADR-owned and Kit lines, or deliverable 8's record of the move name this ticket as the source of those items or of REQ-KRN-405, read T82c. This ticket keeps deliverables 1 to 3 (the backend session, the sandbox core's pass-through and the real-sandbox test), with deliverable 7's seam and stop rule and deliverable 8's records for them; AC1, AC2, AC3, AC7, AC10 for its own points and AC11; AC8's times for its own cases and the real-sandbox test; AC9's LV-07 rows; the universal phase-gate AC; and REQ-SEC-300, REQ-SEC-338 and REQ-KRN-441, stamped as parts, naming the part T82 holds. By the same ruling, T82c builds over this ticket's landed code and needs no change to its session (rule 3), and this ticket's ADR names what T82c may rely on. The size budget stays 800.
