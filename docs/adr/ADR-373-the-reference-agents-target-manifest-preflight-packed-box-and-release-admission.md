# ADR-373: The reference agent's target manifest, preflight, packed box and release admission (REQ-DX-328, REQ-DX-309)

- **Status:** Accepted
- **Date:** 2026-12-10
- **Ticket:** T95c
- **Requirement ids:** REQ-DX-328 (spec :4118; Appendix A :5298) and REQ-DX-309 (:4105; :5279), each stamped whole at its C0 slice. Their LV-11 CI legs are D-T95c-1 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1). This ADR holds D-T95-1's accounting (decision 7).
- **Spec:** §12.1's rows (U2:731, :750); U2 §8 (:600–647, the runtime manifest, `RuntimeManifestRef`); §3.7 (the C0 targets: macOS 14.4 on arm64 under Node 24 and 26, Linux declared and unverified until LV-12, Windows refused). **Amends ADR-367 decision 2** (the preflight joins the entry after its configuration and binding checks), as ADR-372 decision 5 amended it for the wrapped `run` binding, **and decision 3** (at the entry, a platform with no C0 layout now answers the preflight's `os_unsupported`, not the layout's `target_unsupported`; the coordinator's ruling 3 for T95c). Cites, never amends: ADR-079 and ADR-080 (admission as tooling modules; the closure and its evidence bundle), ADR-086 (the release gate's outcomes), ADR-176 and ADR-177 (the probe report and the support statement), ADR-259 (packing without AppleDouble members), ADR-279 and ADR-280 (the deployment package and its packed loop), ADR-297 (the sidecar entry), ADR-311 (the composed engine's one live run), ADR-371 (the composed world) and ADR-372 (its options, and the install summary's degraded probe).
- **Consumers:**
  - FIX.3: its gate runs this ticket's packed box and release test over its patched `sdk`, and nothing its patch moves is pinned here (decision 6);
  - T96: its headless entry joins the package this ticket packs and preflights;
  - T99: AC2's C0 composition built from the packed artifacts;
  - T106 and T121: REQ-DX-309 and REQ-DX-328 on LV-11 CI (D-T95c-1);
  - T110: the TUI's dependencies pass the same closure admission, and the assistive-technology cells are its;
  - REC.2.
- **Evidence:** in `packages/reference-agent/test/`, `preflight.test.ts` (the target manifest and the preflight), `entry.test.ts` (the ruled Windows case), `sandbox-refusal.test.ts` (the unenforceable sandbox) and `packed.test.ts` with `fixtures/denial.mjs` and `fixtures/first-run.mjs` (the packed box); and `tooling/test/reference-agent-release.test.mjs` (release admission).

## Context

After T95, T95a, T95a.1 and T95b, nothing declared the reference agent's Node floor, helpers or custody policy as one record, nothing refused a host it cannot serve before the composition starts, its packed form had no test, and its admission had no check. REQ-DX-328 asks for packaging under the accepted floor, manifest, helper and custody policy, with no first-run download and no unenforced fallback; REQ-DX-309 asks for release admission over the exact dependency closure and the supported terminal matrix.

Four facts found while building shape the decisions below:
- The glossary lint (REQ-ARCH-109) bans a bare "manifest" in a public identifier. Its allowed forms are "workspace manifest" and "package manifest", and neither names this record.
- `deployment`'s `LAYOUT_PLATFORMS` is `darwin` and `linux`, the platforms the preflight admits, so once the preflight runs no host reaches the layout's `target_unsupported` at the entry. T95's landed case expecting it for `win32` (`test/entry.test.ts`) could not hold.
- T95's scan keeps `readFile`, `parse(`, `JSON.parse` and every `node:` import out of `src`, so the record is data in `src` and its digest is recomputed with `sdk`'s `contracts.digest`.
- The committed distribution policy pins only the npm registry's signature key, so no fixture bundle can be admitted under it (the coordinator's ruling 1 for T95c, point 3).

## Decision

1. **The target manifest** is one immutable record in `src/target-manifest.ts`, a module that imports nothing. In code it is `TARGET_DECLARATION`, of type `TargetDeclaration`, with its digest `TARGET_DECLARATION_DIGEST`. The glossary bans a bare "manifest" in identifiers (the coordinator's ruling 3 for T95c, point 4, as ADR-372 recorded T95b's rename); the file and the prose keep "target manifest". It is deep-frozen, and its digest is a literal, `contracts.digest` over the record. Its fields:
   - **`schema`** `heniochos/reference-agent/target-manifest@1`, and **`reference`**, its own name and version;
   - **`definitions`**, the shipped definitions by tag (`coding`, `conversation`). It holds no plan digest: each plan digest carries the host's implementation digests over the installed packages' `dist/`, so a literal would pin what any other package's release moves. The plan digests are read where they are compiled, from the started engine's `definitions`;
   - **`protocol`** (`contractsEngine`'s `ENGINE_PROTOCOL` and `ENGINE_REVISION`), **`targets`** (`tooling/pack/targets.json`'s two advertised targets, Linux declared until LV-12, Windows refused `os_unsupported`, each as the support statement gives it) and **`node.floor`** (`24.15.0`, `package.json`'s `engines`);
   - **`dependencies`**: each workspace package by name only, since the lock links it with no version and FIX.3's patch would otherwise move the record; and each third-party package by its lock id `npm:<name>@<version>`, with its hex integrity (23 workspace packages, 22 third-party at this tree);
   - **`helpers`**, each with the check that covers it: `/usr/bin/sandbox-exec`, checked by the preflight, and `@heniochos/sdk/child/sidecar.mjs`, checked by the supervisor's start. The port does not expose the sidecar's entry, so the preflight adds no file read for it;
   - **`custody`** `kek-file`, and **`terminal`**: the plain and headless paths claimed on both targets, and the screen-reader cells listed and not claimed (OBS-U2-002).

   It names no secret, no workspace path and no workspace package's version but its own.
2. **The preflight** (`src/preflight.ts`, `preflight(input, manifest?, digest?)`) is synchronous and reads the host only through the `host` binding. The Node version is an argument (`process.versions.node` at the entry) and the custody provider comes from `config.profile`. In order, it refuses, each with a registered code:
   - a manifest that does not recompute to its digest, `digest_mismatch` at `["manifest"]`, before any field is read;
   - a Node below the floor, `unsupported_requirement` at `["runtime", "node"]`. A version that does not read as `x.y.z` is below it;
   - a platform no advertised or declared target names, at `["host", "platform"]`, with the code read from the support statement's refusing cell (`os_unsupported`). A macOS release or architecture other than 14.4 on arm64 is the statement's declared, unverified tier (`supportEntry`), so it passes, and its facts are reported;
   - a helper the port reads as missing or untrusted, `helper_missing` at `["host", "helper"]`. On Linux this refuses truthfully, since the composition has only the macOS backend;
   - a custody provider other than `kek-file`, `custody_provider_not_admitted` at `["profile", "roles", "custody", "kind"]`.

   A pass reports the digest, the platform and, on macOS, the host's facts. Nothing is repaired, fetched or substituted.
3. **Where it joins the entry (amends ADR-367 decisions 2 and 3).** `createReferenceEngine` calls the preflight directly after the configuration and binding checks, before the definitions are compiled, the policy files read, the layout taken or anything constructed. A refusal therefore compiles, reads and constructs nothing. A Windows host answers the preflight's `os_unsupported`, never the layout's `target_unsupported`. T95's landed case changed by exactly that, under the coordinator's ruling 3 for T95c: its fourth allowed landed assertion. The layout's own refusal stays `deployment`'s, covered by its own tests.
4. **The packed box** (`test/packed.test.ts`, in T85a's form):
   - **The box.** 23 tarballs (`reference-agent`, `sdk` and `sdk`'s 21 workspace peers, read from `sdk`'s manifest at test time) are packed with the toolchain's pnpm under a HOME in the box. They are extracted with `/usr/bin/tar` under `COPYFILE_DISABLE=1`, each known by its packed `package.json`'s name, never its file name. The 5 third-party packages the packed manifests' `dependencies` name are linked by realpath: `typebox`, `yaml`, `@ai-sdk/anthropic`, `@ai-sdk/provider` and `@modelcontextprotocol/client`. Every child gets a fresh environment with its own home in the box. No installer runs, and the box is removed after.
   - **The network denial** (`test/fixtures/denial.mjs`, loaded by `--import` before any other module) blocks and records each attempt through `http`, `https`, `net` (with the socket's `connect`), `tls`, `dns` and `fetch`. It records each process `child_process` starts and passes only a helper the packed target manifest names. It loads the manifest from the box by file, since that module imports nothing, and then calls `syncBuiltinESMExports()`. The first run (`test/fixtures/first-run.mjs`) proves the denial first: one `connect` through a named import, at a socket path in the box, must be blocked and recorded as `net.connect`. It then preflights, starts the composition with a C0 local profile and drains it, starting no run. The sidecar's fork is the one process started.
   - **The missing sidecar.** With `sdk`'s `child/sidecar.mjs` removed, the start answers the supervisor's `custody_unavailable`. The store's database is never written, nothing is fetched or substituted (the box's `node_modules` are unchanged but for the removal), and the forked child has exited when the refusal answers. It answered in under a second.
   - **The unenforceable sandbox** is admission's, read over T95a.1's composed world with T95b's `check` and `level` options. The world gains one option, `commands`, a list the test owns, off by default. The fixture exec pushes each command it runs onto that list, so a refused run's list stays empty.
5. **Release admission** (`tooling/test/reference-agent-release.test.mjs`) uses admission's own modules and fixture bundles, never a fetch. It reads the target manifest from source.
   - **The closure.** The exact closure is built at test time from `readInputs` and `buildClosure`: the workspace packages `reference-agent`'s `dependencies` and `peerDependencies` reach (each link followed to its importer by name), and every third-party artifact those importers reach through prod, optional and peer edges, never a dev edge. `checkClosure` answers no finding, and the test's own comparison finds it equal to the manifest's dependency manifest. That comparison is exact both ways, since `checkClosure` never reports an added artifact.
   - **The fixture bundle** is built with the per-artifact helpers over that closure: publish readings outside the floor, provenance for each direct third-party package, a signature by the per-run key for each npm artifact, the keys, and a feed snapshot with its `entries` given. `bundleOf` binds it to a policy digest.
   - **The accepted policy, read at fixture level** (ruling 1 for T95c, point 3): the gate runs under `fixturePolicy()`, the committed policy with only its pinned key replaced and re-identified, at its own digest, and admits. The same readings bound to the unaltered committed policy at `TRUSTED_POLICY_DIGEST` are `rejected` for `signature-invalid` alone. At that digest, the fixture policy is refused `policy-untrusted` and the fixture-bound bundle `bundle-policy-mismatch`. The fixture key is trusted only inside the test, and a signature by the registry's own key is checked only on the live leg.
   - **The matrix.** The plain and headless paths on each advertised target are supported. A claimed cell outside them, or a claimed assistive-technology cell, is refused before the gate runs.
6. **Versions and pins.** `reference-agent` moves from 0.4.0 to 0.4.1, as `pnpm semver` sizes its added exports (`preflight`, `TARGET_DECLARATION`, `TARGET_DECLARATION_DIGEST` and their types). No other package moves, and the lock and `lock-times.json` are unmoved. No peer, dependency or dev edge is added, and the census is unchanged. No case or committed record names `sdk`'s exact version, a tarball's file name, bytes or digest, or a digest over `sdk`'s built files. The release test builds its closure from the tree at test time, and the packed test knows each tarball by its packed name.
7. **D-T95-1's accounting**, one row per item the coordinator's ruling 1 for T95 moved:

   | item | part | ADR | close and PR | its row |
   |---|---|---|---|---|
   | the call map and its `engine/feature_unavailable` refusal (REQ-DX-301) | T95a | ADR-370 | 490b49a1, #173 | D-T95a-1 OPEN (LV-01, HOST-01q) |
   | the declared operations (REQ-DX-302's declarations) | T95a | ADR-370 | 490b49a1, #173 | with REQ-DX-302's leg below |
   | T95a's AC3: the composed world, and resume and unpark run over it (REQ-DX-302, stamped whole) | T95a.1, by the coordinator's ruling 1 for T95a | ADR-371 | 80bf339a, #174 | D-T95a.1-1 OPEN (LV-02, INJ-02i) |
   | the session view, landed as the conversation view (REQ-DX-312) | T95b | ADR-372 | 8f865b33, #175 | D-T95b-2 OPEN (LV-02) |
   | the C0 diff view (REQ-DX-311; MAP-MS G1) | T95b | ADR-372 | 8f865b33, #175 | D-T95b-1 OPEN (LV-01, HOST-01q) |
   | the install summary (REQ-DX-332's C0 slice) | T95b | ADR-372 | 8f865b33, #175 | D-T95b-3 OPEN (LV-05) |
   | D-T93a-2's onboarding half | T95b, by the coordinator's ruling 2 for the T95 split | ADR-372 | 8f865b33, #175 | D-T93a-2 OPEN for T96's headless refusal |
   | packaging under the floor, manifest, helper and custody policy (REQ-DX-328) | T95c | ADR-373 | this ticket's close, stacked | D-T95c-1 OPEN (LV-11) |
   | release admission over the exact closure and the terminal matrix (REQ-DX-309) | T95c | ADR-373 | this ticket's close, stacked | D-T95c-1 OPEN (LV-11) |

   Every moved item has landed. D-T95-1 already holds this close's date (2026-12-10), so its note carries the full stamp, and the row stays OPEN for the coordinator's flip.

## Consequences

- A host the reference agent cannot serve is refused before anything is compiled, read or constructed, with a typed code a client can show. A tampered record is refused before it is read.
- The packed artifact starts offline with only its sidecar, and a missing sidecar answers a registered refusal without repair. The denial's self-check means a denial that did not load, or that a named import bypassed, fails the case rather than passing quietly.
- Release admission is checked over the reference agent's own closure at fixture level only. The real lock's evidence, and a signature by the registry's key, wait for T106's collection (D-T95c-1).
- The target manifest's dependency block names exact third-party versions and integrities, so a lock change that moves the reference agent's closure fails the release test until the record and its digest are updated with it. This is intended: the record is what was packed.
- **Readings for REC.2.** The release test's exactness and matrix checks are the test's own, beside T15's gate, and are not admission modules. A later admission module for a composition's own closure would replace them. On Linux the preflight passes the platform and refuses at the helper, since no Linux backend exists at C0.

## Alternatives considered

- **The record as a field of `package.json`.** The scan bans reading or parsing JSON in `src`, so the preflight could not read it there; a module that imports nothing is read by both `src` and the tooling test.
- **Plan digests in the record.** Each carries other packages' built-output digests, so `sdk`'s patch would move it (decision 6).
- **Keeping `target_unsupported` for Windows.** The contract requires the preflight's `os_unsupported`, and no admitted platform still reaches the layout's refusal, so the landed case changed under ruling 3.
- **T95's `no-network.ts` as the denial.** It guards fewer modules, only in a test file that imports it, and records nothing.
- **Fetching or collecting real evidence in the release test.** Ruled out: the real evidence is T106's, and `admit.mjs collect` never runs in a build context.
- **The release closure as `buildClosure`'s whole record.** That record holds the tooling's dev dependencies, which the packed reference agent never loads.

## Revisit trigger

- **A Linux backend lands (LV-12, T108).** The preflight's helper check reads that backend's prerequisite, and Linux may become an advertised target.
- **An assistive-technology cell gains its evidence (T110, OBS-U2-002).** The record claims it, and the matrix admits it.
- **The reference agent's closure moves** (a dependency added or upgraded). The dependency block and its digest change with it, under the release test.
- **Admission gains a module for a composition's own closure.** The release test's exactness and matrix checks move into it.
