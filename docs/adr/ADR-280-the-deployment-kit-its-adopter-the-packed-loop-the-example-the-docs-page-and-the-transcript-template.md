# ADR-280: The `deployment` kit, its adopter, the packed loop, the indexed example, the docs page and the topology-transcript template

- **Status:** Accepted
- **Date:** 2026-11-27
- **Ticket:** T85a
- **Requirement ids:** REQ-PLAT-324 (whole); REQ-PLAT-325 (part: the `deployment` kit, whose S2 bare-loop adoption is the row's CI-11a path; T85 holds the package, its graph row and the supervisor)
- **Spec:** §13.4 ("Topologies" and "The C0 home of deployment validation"), §2.2 (Amendment 1's paragraph after the 40-part table), §2.3 (the kit rule and "Live witnesses"), §3.6 (the Release group); `package-graph.csv` rows 19 and 59; L5:126, §3.2 (L5:139–160), §5.1 (L5:262–272), §8 (L5:394–404), L5:502 and :503

## Context

T85's contract held these items as its deliverable 4, with AC4, AC5 and AC6's row for REQ-PLAT-325's CI-11a kit stage. They land here by the coordinator's ruling 1 for T85 of 2026-11-27 (`docs/planning/work/_coordinator/2026-11-27-T85-ruling-1.txt`, SHA256 `99999a33b3120facddea2b8dd8620160ddc84267d27d4441d1316e8f1a940b8f`), which split T85 at the core and kit seam on its plan check. T85's contract named the kit S0–S2. The coordinator's ruling 0 for T85a (`2026-11-27-T85a-ruling-0.txt`, SHA256 `4345a188e4766dcc129dab862f7de2ab289871e5c43de43c79c47e2b06f18f0b`) added S4, so that the part can read passed. Without S4, testkit's S0–S4 for a part outside the map (ADR-101) leaves the part `skipped`, and krn-221 could not pass at T106 (D-T19-2). The coordinator's worker ruling 1 for T85a (`2026-11-27-T85a-worker-ruling-1.txt`, SHA256 `a59eef06d360df27a655d6dcf13b68506fd309e1ceef5a09b0f96203da5100b0`) kept every deliverable, the example included, with no cut.

## Decision

- **The kit** (`packages/deployment/test/kit.ts`, part `platform`, tier C0, the default namespace `platform.`).
  - `construct` is `createDeploymentSupervisor` (ADR-279), over `config`, a `DeploymentConfig`, and `deps`, `fakeDeployment({ home }).deps` from T85's `test/fakes.ts`. The deps' five members sit at the top level, each an object or a function. The kit adds no presence check, so every refusal S3 sees is T85's own: `config_invalid` at `["config"]` and `seam_missing` at `["deps", <seam>]`.
  - `required` is `config: ["deployment"]` and `seams: ["host", "custody", "store", "engine"]`. `clock` is not required: `DeploymentDeps` takes it through contracts' `AmbientDeps`, which defaults it to the system clock, and construction reads no clock (ADR-279).
  - **S2.** `adopt` is the adopter below. S2's plain-library check runs over `construct`, and the bare loop then completes with the adoption attached.
  - **S3** holds only the runner's obligatory cases: one refusal per required key and seam, teardown, and the namespace and envelope scan. The kit declares no scenarios, so T85's own tests stay in its package suite. No kind is stated for `platform`, so neither the kit nor the adopter writes an event.
  - **S4.** `kit.config` is `{ deployment }`, `DeploymentConfig`'s one key. Its knob case observes `validate(LOCAL_PROFILE)`'s `report.deployment` through the construction under test, passed in as T45's `knobsFor(make)` takes it. `test/kit.test.ts` runs it against a construction that pins the key, and it fails `knob-inert`.
  - **No limit case.** `activeRuns` and `gcBatch` are members of the profile, not configuration keys. T85's `supervisor.ts` admits them at readiness and hands them to the engine in `EngineStart.limits`, and the gate's `admit` checks only the deployment's state and counts nothing. So no load trips either, and a `limits.<key>` case would have no boundary to observe.
  - **S6** is not applicable: `platform` has no real backend.
- **The adopter** (`test/adopter.ts`). `adoptWith(fake)` validates `LOCAL_PROFILE`, starts it, and at the loop's end reads `status` and drains. Its `onEnd` hook throws unless the fake ports' log shows custody, store, engine, `status` read `ready` and the drain completed, so the run fails. `adopt` uses fresh fakes over the injected home `/fixture/home/adopter` on `darwin`. The ports it supplies are `DeploymentDeps`' `host`, `custody`, `store`, `engine` and `clock`, and the docs page lists them. It keeps two relative imports, both T85's kit-ready modules, for T119 (LV-13 runs the page's snippet against the packed tarballs): `./fakes.js` and `./fixtures/profiles.fixture.js`.
- **The packed loop** (`test/packed.test.ts`, in the offline form of T72, T74 and T82c). `contracts`, `deployment` and `testkit` are packed with the toolchain's pnpm and extracted into a fresh `node_modules/@heniochos/<name>`. `testkit` is in the box because `fakes.ts` imports its `steppedClock`. `typebox`, contracts' one runtime dependency, is linked by its realpath, and neither `deployment` nor `testkit` adds one. No installer runs and nothing is fetched. Every child (`pnpm pack`, `tar` and the loop) gets the fresh environment as its `env`: `PATH`, a `HOME` inside the box, its four `XDG_*` directories and `npm_config_update_notifier`. `tar` also gets `COPYFILE_DISABLE=1` (ADR-259). The loop (`test/fixtures/packed-loop.mjs`) runs T85's copied `fakes.ts` and `profiles.fixture.ts` under Node's type stripping, both erasable TypeScript importing only `@heniochos/*` entries and `node:` built-ins. Its JSON shows the start order, `ready`, `degraded` with `custody_unavailable` after custody's loss, the drain custody last, and the Heniochos packages loaded: exactly the three.
- **The example** (`examples/platform/local.ts`). It is kept for three reasons. R9 and `dx-150` read a planned row as not-run (ADR-049, D-T8-2). krn-221 seals a digest-bound plan (REQ-PLAT-406) only from an indexed example. And `egress`, the other C0 `standalone` part, landed its example. It sits under `examples/platform/` because every landed example sits under its part's directory, whatever its package's name. Its in-memory ports live in its own file, and it compiles with no ambient Node types. Its home is the literal `/home/example`, on `linux`. Its `examples/index.csv` row lists `deployment`, the one package it imports. What the checks read for `platform`:
  - R9's run reads `pass`;
  - `dx-150` stays not-run while other C0 rows are planned;
  - krn-221 reads it passed, S0 to S4, with a plan digest;
  - `arch-901` does not read it, because `platform` is `standalone`, not standalone-required.
- **The docs page** (`packages/deployment/README.md`). It covers the whole part. Every claim names its BM-STATUS-01 layer, none above `fixture-verified`. The owed legs are named. It states no deployment legal scope, because HUMAN-H10 withholds deployment-scope claims. It names the local topology as what C0 builds, says only that C0 refuses the other topologies, and gives the production host port to the composition (T94, D-T85-3). It uses the neutral phrase, and passes the glossary lint and `scanPublishedText`.
- **The template** (`packages/deployment/topology-transcript.md`). It sits outside `test/`, so the glossary lint reads it as product prose, and outside `files`, so the tarball does not carry it: the release gate fills it in the repository. Its five sections each have a cell per promised platform (macOS and Linux, `C0_PLATFORMS`). Each cell's columns are L5:400's: the raw transcript, the versions and digests, the environment, N and the timing variance. Its unverified-cells list is L5:401's disclosure. It is reported `release-gate`: filled at the first operator-approved release gate (REQ-ARCH-1210), never at round-1 exit, with every cell unfilled and its scope statement left blank for HUMAN-H10's readout.
- **The host-safety rule.** No module of the kit's closure, the adopter, the example, the loop's script or this ticket's tests names `homedir` or `userInfo`, reads `process.env` or holds a `~` literal (`test/host-safety.test.ts`, by the TypeScript parser). A census rooted at `/` over the adopter's run records no path outside the injected home. The production host port that reads the real home is T94's (D-T85-3).
- **REQ-PLAT-325's split.** T85's part is the package, its graph row and the supervisor. This ticket's is the kit, whose S2 bare-loop adoption is the row's CI-11a path.
- **For REC.2,** where the spec and L5 are silent:
  - whether an ambient seam's default (`clock`) counts as a permissive default under REQ-KRN-201;
  - that S4 has no limit case at C0, because REQ-PLAT-323's limits are admitted but trip no load until a C1 consumer counts against them;
  - that S3's namespace scan reads no `platform.*` event, because X1's `deployment.*` kinds stay unstated (D-T85-4);
  - the template's path, its six columns per cell, and its two promised platforms for the local topology.
- **Times.** Through `runKit`, the kit's child took 888 ms on v24 and 764 ms on v26, and krn-221 took 28.7 s and 28.6 s, at load 3.2 to 3.9. The final gate's times are in `docs/build/runs/T85a.md`.

## Consequences

- AC1 to AC4 and AC6 are fixture-verified, and AC5, AC7 and AC9 engineered. REQ-PLAT-325's CI-11a leg is D-T85a-1 (T121), and REQ-PLAT-324's `release-gate` report is D-T85a-2.
- krn-221 reads `platform` passed. The check stays not-run `kit-not-run` until every part's kit passes (D-T19-2).
- No `deployment` source, `contracts` surface, `testkit`, tooling, bound, API report or lockfile changes, and no version moves.

## Alternatives considered

- **A `limits.activeRuns` case.** Rejected: nothing trips at the limit, so the case would never fire, and a vacuous case is refused (ruling 0, point 1).
- **A kit-own wrapper that checks presence.** Rejected: S3 must see T85's own typed refusals.
- **The example under `examples/deployment/`.** Rejected: every landed example sits under its part's directory (ruling 1 for T85a, decision 3).
- **The template in `files`.** Rejected: the published tarball would carry an unfilled template. The release gate fills it in the repository.
- **The loop script inline in the test.** Rejected: a separate module is what the host-safety scan reads as the loop's script.

## Revisit trigger

Any of these reopens the decision:
- T85's supervisor gains a configuration key or a limit it trips;
- `platform` states a `deployment.*` kind, which S3's namespace scan would then read;
- T94 binds the production ports and the adopter's port list changes;
- the first operator-approved release gate fills the template and finds a cell its columns cannot hold.
