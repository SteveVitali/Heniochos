# ADR-279: A-12, the kernel-free `deployment` package, and SD-017, the C0 deployment supervisor and the home and data-root layout

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T85
- **Requirement ids:** REQ-PLAT-300, REQ-PLAT-310, REQ-PLAT-323; REQ-PLAT-325 (part: the package, its graph row and the supervisor); SD-017 (owned); Amendment 1 item A-12 (owned); SD-001, SD-004, SD-146 to SD-148, SD-024, SD-026 and SD-015 consumed
- **Spec:** §2.2 (Amendment 1's paragraph after the 40-part table), §2.4 (invariants 2, 4, 5 and 7, and the A-12 re-check), §13.4 (the topologies, and the C0 home of deployment validation), §13.6 (the census paragraph); `package-graph.csv` rows 52 and 59; `a1-census-supplement.csv`; `a1-graph-check.txt`; `a1-amendment-record.md` E004, E005, E006, E020, E021, R34b, R34a, P01, P02 and N02, and its not-edited item A-12; L5:120 (Part L5-A), L5 §3.2 and §3.3, L5 §5.1 and L5:260 (Part L5-C)

## Context

L5-A's `DeploymentProfile` and `DeploymentSupervisor` validate a deployment and start its parts in dependency order. They are REQ-PLAT-325's deployment-validation seam, and REQ-PLAT-300, -310 and -323 are C0 rows that need a home. X1 placed the seam as the `server::deployment` facet, and `server` is C1. The operator answered OQ-05 with "New kernel-free package (Recommended)": "Add a small round-1 package row to the package graph by amendment (re-checked acyclic and tier-ordered); its limits at round 1 are run and maintenance only. No reading of the contracts wording needed." The operator then confirmed the names with "Confirm both (Recommended)" (Amendment 1 confirmations). The acceptance review qualified the row: (d) its `layer` cell reads "Platform", which is outside §2.1's nine planes and layers.

## Decision

- **The package (A-12).**
  - `@heniochos/deployment` is a core, `standalone` C0 package with part label `platform`, outside the 40-part map. It depends on `contracts` only, as the peer `^0.32.0`, with `contracts` and `testkit` as `workspace:*` dev links. It is private, at 0.1.0. `sdk` imports it (T94), and `sdk` is not built here.
  - It is named after X1's facet and the `Deployment*` seam. Its part is the `platform` label that owns its rows in Appendix A. The operator confirmed both names.
  - T8's graph gate passes with the row and `sdk`'s edge. The graph file stays acyclic and tier-monotone, and a `deployment` row that reaches the kernel, closes a cycle through `sdk` or moves above C0 fails it (`tooling/test/deployment-graph.test.mjs`). `tooling/graph/graph.mjs`'s `NAMING_EXCEPTIONS` already reads the row's part.
- **Why `server` cannot host it.** `server` is C1. A C0 package of the `server` part would give `server` a C0 slice. With `sdk` importing it, that would also close a part-level `sdk` ↔ `server` cycle, because `server` depends on `sdk`.
- **The census.** `a1-census-supplement.csv` governs, as §13.6 says. It adds the `deployment` package row and re-homes the `server::deployment` facet to the package, with part `platform`. X1's `public-surface-joins.csv` line 128 and `census-supplement-o3.csv` stay frozen. The row's smallest public example is "Validate profile with injected ports and no kernel", with DOC-127. Its adopter is T85a's.
- **The acceptance review's qualification (d).** The row's `layer` cell reads "Platform". That value is outside §2.1's planes and layers, but it breaks no invariant and fails no check:
  - R8 reads the row's `part` through `NAMING_EXCEPTIONS`;
  - the plane test reads §2.2's part map, which `platform` is not in;
  - the Harness-store rule keys on `Harness` only.
  It is recorded here for REC.2, and no spec text changes. The seam diagram in §2.2 does not draw `deployment`; that is noted here too, and no spec text changes.
- **The C0 limits.**
  - Readiness bounds two limits at C0: `activeRuns` (the run limit) and `gcBatch` (the maintenance limit). Each must be set explicitly as a positive integer below 2^31; an unset one is the issue `limit_unset`.
  - `uploadBytes` and `clientQueueBytes` are C1. A profile that sets one is refused with `limit_unavailable`, so the C1 limit is never silently dropped.
- **The profile** (`heniochos/deployment@1`, `src/profile.ts`). It holds `topology`, `target.platform`, `roles.{custody,store,engine}` (each a `{ kind }` binding), `limits` and `listen`.
  - `TOPOLOGIES` gives each topology its tier: `local` C0; `local-daemon` and `team-server` C1; `cloud-template` C4; `hosted` none.
  - A topology other than `local` is refused before anything else is read: `feature_unavailable` names its tier, and `hosted` is `topology_out_of_scope`.
  - The other problems are located `Issue`s under one `profile_invalid` refusal:
    - a schema issue at its member;
    - `topology_unknown`;
    - `target_unsupported` (only `darwin` and `linux` are C0 targets);
    - `target_mismatch` when the host runs another platform;
    - `role_missing`;
    - `limit_unset` and `limit_unavailable`;
    - `listener_unavailable` (the listener is the C1 serving daemon, OQ-15);
    - `host_unavailable`;
    - each role port's own issues, under `roles/<role>`.
  - The schema is a plain JSON Schema checked by contracts' one validator (SD-154). No `contracts` record or version moves.
- **The supervisor (SD-017)** (`src/supervisor.ts`). `createDeploymentSupervisor({ deployment }, { host, custody, store, engine, clock? })` refuses `config_invalid` or `seam_missing`, and construction calls no port and reads no clock.
  - `validate(profile)` asks each role port's `check` and returns a structural `DeploymentReport`: the deployment id, the topology, the platform, the profile's digest, the role versions and the admitted limits. The report carries no path, listener credential or raw error.
  - `start(profile)` validates, then starts custody, the store and the engine, in that order. No role starts before every earlier one is ready, so no engine is admitted while custody is not ready. Custody receives only its key roots and the store only its data roots. A role that does not become ready stops what had started and refuses `<role>_unavailable`. A later `start` may succeed once custody is ready, which is HOST-05h's order.
  - **The gate** is the engine's only path to admission and to custody.
    - `admit` admits only while the deployment is `ready`.
    - `call` is a brokered call through custody.
    - `verify` checks a token through custody on every call, with no cache. A token of another custody generation is refused `token_stale`, without asking custody.
    - While custody is lost, `call` and `verify` answer `custody_unavailable`. A call custody cannot answer counts as its loss.
    - The package imports nothing that reads a file, so there is no plaintext server-secret fallback.
  - A role's loss, notified or seen on a failed call, puts a ready deployment in `degraded` with the reason `<role>_unavailable`. `status` exposes the state, its reason, each role's state, the custody generation and the admitted limits, which no later state changes.
  - `recover()` restarts the lost roles in start order. A custody restart has a new generation.
  - `drain(deadline)` stops admission (`draining`) and drains the engine by the deadline. It then stops the engine, the store and custody, custody last, and reports `completed`, `suspended` and the roles stopped in order. A drain that fails is reported as forced, never as complete.
  - `start`, `recover` and `drain` run one at a time.
- **Deviations from L5 §3.2's sketch, recorded for REC.2.**
  - `start` returns a handle with the gate.
  - `validate` returns located issues.
  - `recover` is added for L5 §3.3's "degraded → ready" transition.
  - The C0 report has no `releaseDigest`, because no release manifest exists at C0. It has no `storeId`, which the store port gives the engine. It has no `enforcement`, which is the sandbox's. It has no `residuals`.
  - `listen` is `none` only.
- **The home and data-root layout** (`src/layout.ts`; L5 §5.1). `defaultLayout({ platform, home })` is computed from injected host facts:
  - `<home>/.heniochos` holds `data/ledger.db`, `trust/`, `keys/keys.db` and `custody/root/`;
  - `CUSTODY_MODES` gives the custody root `0o700` and its KEK file `0o600`;
  - macOS and Linux share the layout;
  - a home that is not absolute and normal is refused `home_invalid`;
  - Windows has no C0 layout and is refused `target_unsupported`, because its owner-only check needs a C1 helper.
  - The supervisor reads the facts through `HostPort`. Nothing in the package reads the real home directory, the environment or the `process` global. The production port that reads them is the composition's to bind (T94, D-T85-3).
- **Kinds.** None is stated. X1's `deployment.started`, `.draining`, `.stopped` and `.degraded` (owner `deployment-supervisor`) stay unstated, and `status` exposes the state instead (REC.2).
- **The fakes T85a builds on** (coordinator ruling 1). Both modules import `@heniochos/deployment` by name and read no file at run time.
  - `packages/deployment/test/fakes.ts`:
    - `fakeDeployment({ home, platform? })` returns a `FakeDeployment` with `deps` (host, custody, store, engine and testkit's stepped clock), `log`, `ready`, `checks`, `live` (each role's connection, with `kill` and `die`), `reached`, `engineStart`, `drain`, `admissionDuringDrain` and `token()`;
    - `fsCensus(root)` records every watched file-system call under a root.
  - `packages/deployment/test/fixtures/profiles.fixture.ts`: `LOCAL_PROFILE`, `localWith`, `REFUSED_TOPOLOGIES` and `MACOS_TABLE`.
  - The kit, its adopter, the packed-tarball S2 loop, the docs page and the topology-transcript template are T85a's (coordinator ruling 1, `docs/planning/work/_coordinator/2026-11-27-T85-ruling-1.txt`).

## Consequences

- AC1 to AC3 are fixture-verified. The tests are `packages/deployment/test/import.test.ts`, `profile.test.ts` and `supervisor.test.ts`, and `tooling/test/deployment-graph.test.mjs`. The owed legs are D-T85-1 (LV-01) and D-T85-2 (LV-05 by HOST-05h). The composition's bindings are D-T85-3, and the REC.2 readings are D-T85-4.
- krn-221 reads `platform` as not-run, `kit-not-landed`, until T85a's kit lands. `arch-901.standalone-set` asks nothing of it, because the row is `standalone`, not standalone-required.
- The lockfile gains only the new importer. The locked `packages` key set is unchanged, and `tooling/release-age/lock-times.json`'s `lockfileSha256` is refreshed.

## Alternatives considered

- **Host it in `server`.** Rejected: C1, and the part-level `sdk` ↔ `server` cycle.
- **Host it in `sdk`.** Rejected: `sdk` only re-exports, and its defaults are compositions as data (ADR-047).
- **A `contracts` source for the profile.** Rejected at C0: no other part reads the profile, and a `contracts` move would size every reachable type. Revisit when `server` consumes it.
- **Ignore a C1 limit at C0.** Rejected, because it silently weakens the profile.
- **A default host port that reads the real home.** Rejected by the factory convention (REQ-DX-131) and T85's rule 3; the composition binds it.

## Revisit trigger

Any of these reopens the decision:
- the C1 local daemon or team server lands, with a listener, uploads or client queues;
- T94 binds the ports and finds a role order or gate this misses;
- X3 settles the token-verification design that L5 F4 leaves open;
- REC.2 states the `deployment.*` kinds.
