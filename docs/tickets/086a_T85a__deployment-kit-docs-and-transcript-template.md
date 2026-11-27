# T85a — The deployment kit, its docs page and the topology-transcript template

- **Sequence:** 86a of 148 · **Phase:** 1a · platform · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T85
- **Run:** `implement-spec spec=docs/tickets/086a_T85a__deployment-kit-docs-and-transcript-template.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes T85's deliverable 4. The coordinator split T85 at the core and kit seam on 2026-11-27, after T85's plan check sized the whole ticket at about 1,560 changed lines raw (about 2,500 with its 60% margin) against its 650-line budget read at 1.75 times (about 1,140). This ticket:
- assembles the `deployment` package's conformance kit, for part `platform`, on T19's runner: S0–S4, with `construct` for S2's plain-library check, run through CI-11a's child, with its kit test;
- adopts T85's supervisor on testkit's bare loop through T85's fake ports, as the kit's S2 adopter;
- runs a hand-rolled loop over the supervisor from the packed `contracts`, `deployment` and `testkit` tarballs, offline;
- lands the part's indexed example, `examples/platform/local.ts`, with its `examples/index.csv` row;
- writes the part's docs page, the package README, with its test;
- writes the topology-transcript template, reported `release-gate`;
- writes its ADR.

Each item moved here is cited from T85's contract, as `T85 deliverable 4 (moved)` or `T85 ACn (moved)`, and never restated. T85's contract names the kit S0–S2. This ticket's kit is S0–S4, by T85a ruling 0, point 1, so that the part can read passed. This ticket changes no `deployment` `src` behaviour and no `contracts` surface (deliverable 8).

This ticket was inserted at run time after T85, which landed at a09ec62 (PR #103). The lines cited below are at a09ec62, T85's close. Outside `packages/deployment/`, none of the files cited below changed between d57f0ea, T84's close, and a09ec62. The worker re-confirms every file, symbol and line against the tree T85 left, and every T85 name against ADR-279 and T85's landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T85's plan check, `docs/planning/work/BUILD/inserts/T85a/T85-plan-check.md`, SHA256 `1849cd8de71f7e9d4072f87b44417943169746db0a93c3bf50ff4f128c2780d6`: its D4 rows, its kit note, the example's row and its cuts (a) and (b);
  - the coordinator's ruling 1 for T85, `docs/planning/work/_coordinator/2026-11-27-T85-ruling-1.txt`, SHA256 `99999a33b3120facddea2b8dd8620160ddc84267d27d4441d1316e8f1a940b8f`: "T85 KEEPS", "MOVES TO T85a" and "THE SEAM";
  - the coordinator's ruling 0 for T85a, `docs/planning/work/_coordinator/2026-11-27-T85a-ruling-0.txt`, SHA256 `4345a188e4766dcc129dab862f7de2ab289871e5c43de43c79c47e2b06f18f0b`: S4 added (point 1), the example kept (point 2), the template's path (point 3) and the budget (point 4);
  - the coordinator's ruling 1 for T85a, `docs/planning/work/_coordinator/2026-11-27-T85a-ruling-1.txt`, SHA256 `a7924fd98aad43e3797f23935b72375ea16471b4868dc6e64bc6fb902131171f`: S4's form, the host-safety scan, the example's directory, the budget and the real home's binding.
- **T85's contract** ([`086_T85__c0-local-deployment-validation.md`](086_T85__c0-local-deployment-validation.md)), with its dated note:
  - deliverable 4, AC4, AC5, and AC6's row for REQ-PLAT-325;
  - for the boundary only: deliverables 1 to 3, AC1 to AC3, AC6's other rows and AC7.
- **What T85 landed** (at a09ec62; re-confirm each by name):
  - ADR-279. It records:
    - `createDeploymentSupervisor({ deployment }, { host, custody, store, engine, clock? })`, which refuses `config_invalid` or `seam_missing` and calls no port at construction;
    - the `heniochos/deployment@1` profile and its refusal and issue codes;
    - `validate`'s `DeploymentReport`, which carries the deployment id;
    - `start` and its gate, `status`, `recover` and `drain`;
    - the C0 limits `activeRuns` and `gcBatch`, which are profile members, admitted at readiness and handed to the engine in `EngineStart.limits`;
    - `defaultLayout({ platform, home })`;
    - "The fakes T85a builds on".
  - `packages/deployment/test/fakes.ts`:
    - `fakeDeployment({ home, platform? })` returns a `FakeDeployment`, whose members are `deps` (host, custody, store, engine and testkit's stepped clock), `log`, `ready`, `checks`, `live` (each role's connection, with `kill` and `die`), `reached`, `engineStart`, `drain`, `admissionDuringDrain` and `token()`;
    - `fsCensus(root)` records every watched file-system call under `root`;
    - the module imports `node:fs`, `node:module`, type-only names from `@heniochos/contracts` and `@heniochos/deployment`, and `steppedClock` from `@heniochos/testkit`.
  - `packages/deployment/test/fixtures/profiles.fixture.ts`: `LOCAL_PROFILE`, `localWith`, `REFUSED_TOPOLOGIES` and `MACOS_TABLE`. It imports type-only names from `@heniochos/deployment`.
  - `packages/deployment/test/fixtures/deny-ambient.mjs`: the import test's preload, which denies file-system, environment, home-directory and clock access.
  - `packages/deployment/test/supervisor.test.ts:262–283`: construction refuses `seam_missing` at `["deps", <seam>]` and `config_invalid` at `["config"]`, and calls no port.
  - The package:
    - its exports (`src/index.ts`) and `api/index.api.json`;
    - `package.json`, whose `files` are `dist`, `api`, `LICENSE` and `NOTICE`, with `@heniochos/contracts` and `@heniochos/testkit` as `workspace:*` devDependencies.

    There is no `README.md` and no `no-network` test module.
  - `docs/build/pr/T85.md` § "Moved to T85a", and `DEFERRALS.md` D-T85-1 to D-T85-4. D-T85-3 hands the composition's bindings to T94, first among them the production host port that reads the platform and the real home directory.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, §13.4's part table and its Appendix A index row:
  - [§13.4](../2_canonical_spec.md#s13-4): [REQ-PLAT-324](../2_canonical_spec.md#req-req-plat-324) and [REQ-PLAT-325](../2_canonical_spec.md#req-req-plat-325), this ticket's rows;
  - for the boundary only:
    - REQ-PLAT-300, REQ-PLAT-310 and REQ-PLAT-323, T85's;
    - REQ-KRN-221, REQ-KRN-222, REQ-KRN-227, REQ-PLAT-406 and REQ-PLAT-407 (the kit's stages, S3's obligatory cases, the report, the digest-bound plan, and S4's knobs and limits), T19's;
    - REQ-KRN-200, the plain-library rule S2 checks, T18's;
    - REQ-DX-150, the example index and rule R9, T8's;
    - REQ-ARCH-1210, the release gate (a spec-tier rule).
- **Spec sections:**
  - [§13.4](../2_canonical_spec.md#s13-4), the text above its table: "Topologies" (the five transcripts per promised platform, the disclosed unverified cells, and REQ-PLAT-324 at the release gate) and "The C0 home of deployment validation";
  - [§2.2](../2_canonical_spec.md#s2-2), the Amendment 1 paragraph after the 40-part table: `deployment` sits outside the 40-part map, as a `standalone` core package with `contracts` as its only dependency;
  - [§2.3](../2_canonical_spec.md#s2-3): the kit rule, which binds the 40-part map, and "Live witnesses" (a part LV-09 never loads closes its standalone-adoption rows on LV-11 through its kit's S2);
  - [§3.6](../2_canonical_spec.md#s3-6), its Release list: REQ-PLAT-324 closes at the operator-approved release gate or at a CI policy check, and is listed as not live-verified.
- **Package graph:** `docs/2_canonical_spec_artifacts/package-graph.csv`:
  - row 59, `deployment`: part `platform`, `core`, `standalone`, C0, `contracts` only, no third-party runtime;
  - row 19, `egress`, the other C0 `standalone` part.
- **Design anchors** (`docs/design/L5_deployment_topologies.md`; re-confirm at build time):
  - the rows' anchors L5:502 and :503;
  - L5:120 (Part L5-A); §3.1's topology matrix (L5:122–137); §3.2's public seams and standalone adoption (L5:139–160); §5.1's placement table (L5:262–272);
  - §8's verification ladder (L5:394–404). Its live-executed step names what a transcript records (L5:400), and its public step publishes the lower-tier and unsupported cells (L5:401).
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T81a and T82c;
  - `§ Human prerequisites`: HUMAN-H10 (OBS-L6-003, the deployment legal scope), which withholds deployment-scope claims until the first public release.
- **The style guide:** `docs/contributing/style.md` (AC10).
- **Code** (at a09ec62):
  - testkit's runner, `packages/testkit/src/kit.ts`:
    - `StandaloneKit` (:104–138);
    - `refusalOf` (:201–213), which takes a refusal only with a non-empty `path`;
    - S3's obligatory cases, in `contractStage` (:394–564):
      - the refusal cases, which fail `refusal-case-missing` without `construct`, `config`, `deps` and a non-empty `required` (:416–443);
      - teardown (:460–475);
      - the namespace and envelope scan of each fixture's events (:273–293, :297, :559–563);
    - S4, `knobStage` (:566–648). A `config` key with no case fails `knob-without-effect-test` (:584–589). A knob whose two observations are equal fails `knob-inert` (:600–614);
    - `runStandalone` (:654–790):
      - S0 and S1 are not-run unless `options.stages` supplies them (:668–671);
      - S2's plain-library check and bare-loop run (:672–702);
      - S3 runs whenever `construct` is given (:703–718);
      - S4 runs when the kit declares `knobs` or `limits` (:719–728);
      - S6 with no backend (:734–735);
      - S2's probe, which is not-run unless `options.probe` supplies it (:748–755);
  - `packages/testkit/src/conformance.ts`:
    - `KIT_VERSION` 0.10.0 (:44);
    - `STAGE_TABLE`, under which a part outside the map takes S0–S4 (:59–105);
    - `requiredStages` (:186–197);
    - `foldStage` and `summarise` (:199–237);
    - the report's stage-requirement check (:390–400);
  - `packages/testkit/src/adoption.ts` (:1–16): the five lookups S2's plain-library check traps. `config` is I-JSON data, and every `deps` member is an object or a function;
  - CI-11a, `tooling/kits/standalone.mjs`:
    - `publicApiFindings` (:100–161), run over the kit's closure and the part's example (:419–431);
    - the packages S2's probe allows (:185–230);
    - `runKit` (:392–451);
    - `planFor` (:462–491), and its `plan-without-example` (:463–467);
    - `kitOutcome` (:500–528), `partKits` (:555–579) and `conformanceKitsCheck` (:581–621). A part with no kit is not-run `kit-not-landed` (:605–608), and the check is not-run `kit-not-run` unless every part passed (:613–619);
    - `standaloneSetCheck`, which reads only the standalone-required C0 parts (:651);
  - `tooling/test/standalone.test.mjs`: krn-221's whole-tree case (:88–117);
  - R9, `tooling/graph/examples.mjs`:
    - `exampleImports` (:23–47);
    - the drift, composition and own-package rules (:96–116);
    - `example-not-landed` (:126–129);
    - the run (:130–134), whose passing status is `pass`, and the check's pass rule (:139–153);
  - `tooling/graph/example-run.mjs`:
    - the example's compile, strict and with no ambient Node types (:24–35);
    - `CHILD_TIMEOUT_MS` and `KIT_CHILD_TIMEOUT_MS` (:91–93);
    - the example's run through `adopt`, which says `{ status: "pass" }` (:250–262);
  - `examples/index.csv`:
    - line 20, the `platform` row, planned;
    - line 11, `egress`'s landed row;
    - lines 4 and 9: each landed example sits under `examples/<part>/`, even where its package's name differs;
  - the packed tests:
    - `packages/ledger/test/packed.test.ts` (:23–83; its fresh environment at :26–34; T72);
    - `packages/authority/test/packed.test.ts` (T74 AC2);
    - `tooling/test/mcp-packed.test.mjs` (:1–8, and the kit's `memory.ts` copied into the box at :163; T82c);
  - the models:
    - `packages/tools/test/kit.test.ts` (:19–26: fixture S0 and S1 assertions and a passing `s2.module-load` probe; T69);
    - `packages/instructions/test/kit.ts`, `adopter.ts` and `docs.test.ts`. T81a's S4 names its limit cases `limits.<cap>`;
    - `packages/authority/test/docs.test.ts`, whose adoption section names the indexed example (T74);
    - `packages/model-aisdk/test/kit.ts` (:102–106, its adopter failing its run from `onEnd`; :111–112, `knobsFor(make)`, S4 over the construction under test) and `packages/model-aisdk/test/knobs.test.ts` (:21–35, each knob against a construction that ignores its key, failing `knob-inert`; T45);
  - `tooling/glossary/lint.mjs`: its rules (:106–146), over every product package's `.md` outside `test/` and `fixtures/` (:293–300);
  - `tooling/admission/project-licence.mjs` (:18–30, :88–99): `scanPublishedText` (ADR-092) reads each package's `package.json` and `README.md` for contact forms and provenance wording.
- **`DEFERRALS.md` rows:**
  - D-T85-3: the production host port, and the composition's other bindings, for T94;
  - for the boundary only:
    - D-T85-1, D-T85-2 and D-T85-4;
    - D-T1-3, the form of a row reported `release-gate`;
    - D-T8-2: REQ-DX-150 closes only when every C0 part's example is indexed and runs;
    - D-T19-2: krn-221's CI-11a leg, which passes only with every landed part's report passed;
    - D-T19-3: CI-13a's leg.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T1, T18 (with T19's kits and "`testkit` version"), T28, T35 (its `model-aisdk` entry, T45), T69 (and its host-safety incident), T72, T74, T81a, T82b, T82c and T85.
- **Earlier tickets:**
  - T1 (SD-001, SD-006; ADR-001, ADR-006, ADR-010: the package template and the pack harness);
  - T8 (SD-045; ADR-047 and ADR-049: the graph rules, the `platform` label and the example index);
  - T16 (SD-015; ADR-092 and ADR-094: the published-text scan, and release-group rows reported `release-gate`);
  - T18 (SD-047; ADR-099 and ADR-100: the bare loop, the plain-library check and `adopt(seams)`);
  - T19 (SD-048; ADR-101: `StandaloneKit`, the stage runner and CI-11a);
  - T20 (ADR-102: a kit's fixtures are TypeScript data modules);
  - T45 (the model kit's `knobsFor(make)` and its knob tests);
  - T72, T74 (ADR-250) and T82c (ADR-274): the packed tests and the offline form;
  - T81a (ADR-269: a kit, its adopter and its docs page, moved from a split);
  - T85 (SD-017; ADR-279).

## In scope — deliverables

1. **The `deployment` kit** (T85 deliverable 4 (moved), its kit; T85 AC4 (moved); S0–S4 by T85a ruling 0, point 1).
   - `packages/deployment/test/kit.ts` exports `kit`, a `StandaloneKit` at tier C0 for part `platform`, the part `package-graph.csv` row 59 names (ADR-047's `platform` label). krn-221 finds it by that path (`standalone.mjs:555–579`). The namespace is the default, `platform.`.
   - **Construction.** `construct` is `createDeploymentSupervisor` (ADR-279), over `config`, a `DeploymentConfig`, which is I-JSON data, and `deps`, `fakeDeployment(...).deps`. The deps' members (`host`, `custody`, `store`, `engine` and `clock`) are at the top level, each an object or a function (`adoption.ts:1–16`).
     - T85's constructor throws its own typed refusals: `config_invalid` at `["config", …]` and `seam_missing` at `["deps", <seam>]` (`supervisor.test.ts:262–283`). The kit adds no presence check and no wrapper of its own, so a refusal S3 sees is always T85's.
     - `required` is `config: ["deployment"]` and `seams: ["host", "custody", "store", "engine"]`, each refused at construction. The ADR lists `clock`, which is optional (ADR-279), with its reason, for REC.2.
   - **S2.** `adopt` is deliverable 2's adopter. S2's plain-library check runs over `construct` (`kit.ts:676–688`), and the bare loop then completes with the adoption attached (:689–701).
   - **S3** holds only the runner's obligatory cases, which run because `construct` is given (`kit.ts:703–718`): a refusal for each required key and seam, teardown, and the namespace and envelope scan.
     - The kit declares no `scenarios`. T85's own tests stay in its package suite.
     - No kind is stated for `platform`, so neither the kit nor the adopter writes an event to the loop's seams. An event of X1's `deployment.*` kinds would fail S3 `event-outside-namespace`.
   - **S4.** `knobs` holds one case per top-level key of `kit.config`, and `limits` one per numeric limit T85's code trips (named `limits.<key>`, as T81a's kit names them). Each is observed through the construction under test, passed in as T45's `knobsFor(make)` takes it (`packages/model-aisdk/test/kit.ts:112`). A key with no observable effect at C0 is left out of `kit.config`, and the ADR lists it with its reason. `test/kit.test.ts` also runs each case against a construction that ignores its key, and that case fails `knob-inert` (`packages/model-aisdk/test/knobs.test.ts:21–35`).
     - At a09ec62, `DeploymentConfig`'s one key is `deployment`, and `validate`'s `DeploymentReport` carries it (ADR-279).
     - `activeRuns` and `gcBatch` are profile members, not configuration keys. T85's code admits them at readiness and hands them to the engine, and its gate trips no load against them (ADR-279; `supervisor.ts`). So no `limits.<key>` case is expected.
     - The worker re-confirms both readings, and the ADR records each key and limit with its case, or its reason for having none.
   - **S6** is not applicable: `platform` has no real backend (`kit.ts:734–735`).
   - **Imports.** The kit and every module in its import closure:
     - import the part only as `@heniochos/deployment`, and name only exports in that entry's API report;
     - import no relative module outside `test/` (S1);
     - load no package but `deployment`, `contracts` and `testkit` (S2's probe, `standalone.mjs:185–230`), so no kernel, `compose`, `sdk` or reference agent;
     - read no file at run time. The kit's child holds only `test/`'s transpiled TypeScript.
   - **The kit test.** `test/kit.test.ts` runs the kit through T19's `runStandalone`, as `packages/tools/test/kit.test.ts` does, with fixture S0 and S1 assertions and a passing `s2.module-load` probe, as `packages/tools/test/kit.test.ts:19–26` supplies them. It checks:
     - S2's `s2.plain-library` and `s2.bare-loop` passed;
     - S3's `s3.refusal config.deployment`, each `s3.refusal deps.<seam>` of `required`, `s3.teardown` and `s3.namespace-and-envelope` passed, each by name;
     - each S4 knob and limit passed, and failed `knob-inert` against the construction that ignores its key;
     - S6 not-run;
     - the report validates, with summary `passed`.

   (REQ-PLAT-325)
2. **The adopter** (T85 deliverable 4 (moved), "S2: bare-loop adoption with no reference agent or kernel").
   - `test/adopter.ts` exports the kit's `adopt(seams)` (ADR-100). It adopts the supervisor on testkit's bare loop, through `fakeDeployment`'s ports and the public exports of `@heniochos/deployment`, as L5 §3.2 has a hand-rolled loop do (L5:139–160). It validates `LOCAL_PROFILE`, starts it, reads `status`, and drains at the end.
   - The adoption fails its run, from a hook as `model-aisdk`'s kit adopter fails from `onEnd`, unless:
     - the fakes' `log` records the start order custody, store, engine;
     - `status` reports the supervisor ready;
     - `drain` completes.

     With the custody fake held not ready (`ready.custody` false), `s2.bare-loop` fails.
   - Its layout comes from an injected home and platform (deliverable 7).
   - Every port it supplies is a member of the public `DeploymentDeps`, and the docs page lists them.
   - **Imports.** It imports only `@heniochos/*` entries, `node:` built-ins and T85's `test/fakes.ts` and `test/fixtures/profiles.fixture.ts`. The ADR lists each relative import it keeps, for T119 (LV-13 runs a page's snippets against the packed tarballs).

   (REQ-PLAT-325)
3. **The packed-tarball loop** (T85 deliverable 4 (moved); T85 AC4 (moved), "a hand-rolled loop installed from a packed tarball").
   - `test/packed.test.ts` takes the offline form of T72's, T74's and T82c's landed tests:
     - `contracts`, `deployment` and `testkit` are packed with the toolchain's pnpm under a temporary `HOME`, with its `XDG_*` directories, inside the test's box, in a fresh environment of `PATH`, `HOME`, the four `XDG_*` variables and `npm_config_update_notifier` only, never a copy of `process.env` (T72's `packed.test.ts:26–34`). `testkit` is there because `fakes.ts` imports its `steppedClock`;
     - Every child the test starts (`pnpm pack`, `tar` and the loop) is given that fresh environment as its `env` option, as T82c's are.
     - each tarball is extracted into a fresh `node_modules/@heniochos/<name>`;
     - `contracts`' third-party runtime closure (`typebox`) is linked by its realpath from the worktree's install. Neither `deployment` (row 59) nor `testkit` adds one;
     - no installer runs and nothing is fetched. `node_modules/@heniochos` holds exactly `contracts`, `deployment` and `testkit`.
   - **The loop.** `test/fakes.ts` and `test/fixtures/profiles.fixture.ts` are copied into the box beside a hand-rolled loop script, and a plain Node process with no test runner runs it, as T74's test runs its example.
     - Each copied module is erasable TypeScript that imports only `@heniochos/*` entries and `node:` built-ins, as T82c's `memory.ts` imports only `@heniochos/*` entries.
     - The loop runs under Node's type stripping with `--disable-warning=ExperimentalWarning`, as T74's does.
     - It drives the supervisor:
       - `validate` on `LOCAL_PROFILE`;
       - `start`, with the fakes recording custody, store and engine in that order;
       - `status`;
       - a custody loss, after which `status` reports `degraded` with its reason;
       - `drain`.

     Its result is JSON, which the test compares. It loads no kernel, `compose`, `sdk` or reference agent.
   - The box is removed after. The test carries an explicit bound, as T72's and T74's do.

   (REQ-PLAT-325)
4. **The indexed example** (the plan check's cut (a); kept by T85a ruling 0, point 2; its directory by T85a ruling 1, decision 3).
   - `examples/platform/local.ts` sits under the part's directory, as every landed example does (`examples/index.csv` lines 4 and 9). It exports `adopt(seams)` (ADR-100) and adopts the supervisor on R9's bare loop with its own in-memory ports:
     - they live in the example's file or directory, since an example's closure stays in its directory (`examples.mjs:23–47`; S1 over the example, `standalone.mjs:419–431`);
     - it compiles with no ambient Node types (`example-run.mjs:24–35`), so it imports no `node:` module;
     - its layout comes from an injected home literal, an absolute normal path (deliverable 7).
   - Its run fails, from a hook, unless start ran custody, store and engine in that order, `status` reported ready and `drain` completed.
   - It imports `@heniochos/deployment`, and `@heniochos/contracts` only if it needs it. It imports no composition, kernel or reference agent.
   - **The index row.** `examples/index.csv`'s `platform` row (line 20):
     - keeps its part, `platform`, and names the file in `example`;
     - lists in `packages` exactly the packages the example imports (`examples.mjs:96–106`);
     - has a `status` that reads `landed (T85a: …)`, keeps its Amendment 1 clause and names the kit.

     No other row changes.
   - **What the checks then read:**
     - R9 runs the example against the bare loop, and its details read `platform` `pass` (`examples.mjs:130–134`; `example-run.mjs:260`);
     - `dx-150.example-index` stays not-run while other C0 rows are planned (:139–153; D-T8-2);
     - krn-221's plan for `platform` takes a digest once S2's module load passed (`standalone.mjs:462–491`);
     - arch-901 does not read `platform` (:651).

     The PR records each of these.

   (REQ-PLAT-325)
5. **The docs page** (T85 deliverable 4 (moved), its docs page; T85 AC4 (moved), its docs clause).
   - `packages/deployment/README.md` is the part's docs page, as each part's package README is (`contracts`, `tools`, `context`, `authority` and `instructions`). T85 wrote none, so this ticket creates it.
   - **What it covers:** the whole part. That is T85's profile, `validate`, `start`, `recover`, `drain` and `status`, the start order and the custody gate, the degraded state, the C0 limits (run and maintenance only), the layout from an injected home and platform, and the refusals; and this ticket's kit, adopter, example, packed loop and template.
   - **Adoption.** A section on adopting the part by hand shows `test/adopter.ts` as it is, and names the indexed example by its path. A ports section names each port the adopter supplies.
   - **Claims.**
     - Every claim names its evidence layer, in BM-STATUS-01's words, and none names a layer above what its cited evidence reached.
     - At C0 nothing is claimed staging-verified, live-executed, public or human-completed.
     - The owed legs are named: REQ-PLAT-300 and -323 on LV-01 (T101, then T121); REQ-PLAT-310 on LV-05 (T104, then T121); REQ-PLAT-325 on LV-11's CI-11a (T121); and REQ-PLAT-324 at the first operator-approved release gate.
   - **Scope.**
     - The page states no deployment legal scope, since HUMAN-H10 withholds deployment-scope claims.
     - It names the local topology (the embedded SDK and the local CLI) as what C0 builds.
     - For the local daemon, the team server, cloud templates and a hosted service it says only that C0 refuses them, as T85's `validate` does.
     - It names the production host port, which reads the real home, as the composition's (T94; D-T85-3).
   - **Product prose.** The page is a published product surface:
     - it uses only the neutral phrase (Q-61), and holds none of the phrases the sibling docs tests refuse;
     - it passes `arch-109.glossary-lint` (`lint.mjs:106–146`) and `scanPublishedText` (ADR-092).
   - **The docs test,** `test/docs.test.ts`, follows instructions' and authority's. It checks that:
     - the page names the part's surface, each name an export in `api/index.api.json`;
     - its adoption section's snippet equals `test/adopter.ts`, and that adoption runs on testkit's bare loop against the kit's fixtures;
     - each port its ports section names is an export in the API report;
     - it names the indexed example, whose file exists and imports only the packages its index row lists;
     - each claim names one of BM-STATUS-01's six layer words, and none of the last four;
     - it names the owed legs and links the template;
     - it holds none of the refused phrases.

     With the adoption section or the claims removed, the docs test fails.

   (REQ-PLAT-325)
6. **The topology-transcript template** (T85 deliverable 4 (moved), its template; T85 AC5 (moved); its path by T85a ruling 0, point 3).
   - **Where.** `packages/deployment/topology-transcript.md`, outside `test/`, so the glossary lint reads it as product prose (`lint.mjs:293–300`). It is not in `package.json`'s `files`, so the tarball does not carry it: the release gate fills it in the repository. The ADR records the path and the reason.
   - **The five sections** are installation, fault, recovery, erasure and restore (REQ-PLAT-324; §13.4, "Topologies"), each with a cell per promised platform (for the local topology, macOS and Linux: L5:126's AC-A1 and T85's `C0_PLATFORMS`). Each cell records what L5 §8's live-executed step names (L5:400): the raw transcript, the versions and digests, the environment, N and the timing variance.
   - **The unverified-cells list** is the disclosure REQ-PLAT-324 and L5 §8's public step ask for (L5:401). Every cell not filled from its own evidence is listed there, with its reason.
   - **Its status.** The template states that it is reported `release-gate`:
     - it is filled for each published topology at the first operator-approved release gate (REQ-ARCH-1210), never at round-1 exit;
     - every cell starts unfilled and claims no layer;
     - the topology's scope statement comes from HUMAN-H10's readout, and is left blank here.
   - **Its test,** in `test/docs.test.ts` or beside it, holds the five sections in order, the unverified-cells list, the `release-gate` statement, that no cell is filled, and none of the docs test's refused phrases. With a section or the list removed, it fails.

   (REQ-PLAT-324)
7. **Host safety** (T85's rule: the layout from an injected home; the production host port is T94's, D-T85-3).
   - No module of the kit's closure, the adopter, the example, the packed loop's script or this ticket's tests reads or resolves the real home directory. That means no `homedir()` or `userInfo()` from `node:os`, no read of `HOME`, `USERPROFILE` or an `XDG_*` variable, and no path that starts with `~`.
   - The layout comes from an injected home and an injected platform, through `fakeDeployment`'s host port or the example's own. The home is a fixed literal path, absolute and normal (ADR-279's `home_invalid`). No test creates it, or anything under it, outside a temporary directory.
   - The packed loop's process runs with `HOME` and the `XDG_*` variables set inside its box, as T72's and T74's tests set them.
   - **The test.**
     - A source scan of those files finds no `homedir` or `userInfo` identifier, no `process.env` reference, and no string or template literal that starts with `~`.
     - `test/packed.test.ts` names `HOME` and `XDG_*` only as keys of the fresh environment object it builds, and the scan's own test is not among its targets.
     - `fsCensus` over the adopter's run, rooted at `/`, records no path outside the injected home.
     - With a `homedir()` call put into the adopter, the scan fails.
8. **The seam with T85, and the stop rule** (T85 ruling 1, "THE SEAM").
   - **T85 owns:**
     - deliverables 1 to 3: the package, `validate`, the layout and the supervisor;
     - its fake ports, the kit-ready test modules ADR-279 names;
     - AC1 to AC3, AC6's rows for REQ-PLAT-300, -310 and -323, and AC7, ADR-279.
   - **This ticket adds:** the kit and its test; the adopter; the packed loop; the example and its index row; the docs page and its test; the template and its test; the host-safety test; the ADR.
   - **It changes none of these:**
     - any line under `packages/deployment/src/`, or `packages/deployment/package.json`;
     - anything under `packages/contracts/` or `packages/testkit/`;
     - an API report. This ticket adds no export;
     - `package-graph.csv` or `pnpm-lock.yaml`;
     - any row of `examples/index.csv` but `platform`'s;
     - `tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs` or `tooling/graph/examples.mjs`;
     - `KIT_CHILD_TIMEOUT_MS`, `CHILD_TIMEOUT_MS`, `KRN_221_TIMEOUT_MS` or `WHOLE_TREE_TIMEOUT_MS`;
     - `tooling/registry/kind-fields.json`, the generated kind table or a committed schema.
   - T85's landed test modules keep their behaviour. If one is not kit-ready (it imports `../src`, or reads a file at run time), this ticket makes it so through its imports and run-time reads only, and the run ledger records it.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
     - S2's plain-library check finds a lookup in T85's construction as landed: a seam read through a nested record, an environment read, a `config` that is not data, or a `deps` member that is not an object or a function;
     - T85's constructor refuses no configuration key or seam at construction with a typed refusal, thrown or returned;
     - T85's constructor refuses without a key that has no observable effect at C0;
     - S3's teardown case finds a registration that T85's supervisor leaves after `drain` (`kit.ts:460–475`);
     - a name ADR-279 gives is missing, or behaves otherwise than the ADR states;
     - the kit, adopter, example or loop needs a T85 export that T85 did not make;
     - S2's probe finds a package loaded outside `deployment`, `contracts` and `testkit`;
     - the packed loop needs an installer or a fetched package;
     - a copied fake-port module is not erasable TypeScript, or imports a relative module or anything beyond `@heniochos/*` entries and `node:` built-ins, so it cannot run under type stripping in the box.
9. **Records.**
   - One ADR (AC9).
   - The leg-closure and release rows (AC7).
   - The run ledger and the PR body record the move: T85's deliverable 4, AC4, AC5 (with REQ-PLAT-324's `release-gate` report), and AC6's row for REQ-PLAT-325's CI-11a kit stage, with REQ-PLAT-324 whole and REQ-PLAT-325's kit part, and the example the plan check proposed. They moved from T85 by the coordinator's ruling 1 for T85 of 2026-11-27 (`2026-11-27-T85-ruling-1.txt`, SHA256 `99999a33b3120facddea2b8dd8620160ddc84267d27d4441d1316e8f1a940b8f`). The kit's S0–S4 is T85a ruling 0's (`2026-11-27-T85a-ruling-0.txt`, SHA256 `4345a188e4766dcc129dab862f7de2ab289871e5c43de43c79c47e2b06f18f0b`).

## Out of scope

- **Everything T85 keeps** (T85 ruling 1, "T85 KEEPS"): deliverables 1 to 3, AC1 to AC3, AC6's rows for REQ-PLAT-300, -310 and -323, AC7 and ADR-279, and the fake ports.
- **Earlier parts:**
  - the bare loop and the plain-library check: T18;
  - `StandaloneKit`, the stage runner and CI-11a: T19;
  - the example index and R9: T8;
  - the pack harness: T1; the packed tests of `ledger`, `authority` and `tools-mcp`: T72, T74 and T82c.
- **Later:**
  - the composition's bindings of the supervisor, first among them the production host port that reads the platform and the real home directory: T94 (D-T85-3), with the custody and broker sidecar entry point (SD-182);
  - the reference agent's install summary and flows: T95;
  - filling and publishing the topology transcripts: the first operator-approved release gate (REQ-ARCH-1210), with HUMAN-H10's scope;
  - the other planned rows of `examples/index.csv` (D-T8-2);
  - the package README header template, and the glossary lint's growth to the public set: DOC.3;
  - REQ-PLAT-325's C1 slices: storage mobility, operations and snapshot distribution.
- **The live closures:**
  - LV-11's CI-11a at GATE-LIVE-1 (T121), for REQ-PLAT-325;
  - the first operator-approved release gate, for REQ-PLAT-324;
  - LV-01 and LV-05 (T101, T104 and T121), for T85's rows.

## Acceptance criteria

- [ ] AC1 — T85 AC4 (moved), its kit clause (deliverable 1), at S0–S4 (T85a ruling 0, point 1).
  - `test/kit.test.ts` runs the kit through T19's `runStandalone`, with fixture S0 and S1 assertions and a passing `s2.module-load` probe:
    - `s2.plain-library` and `s2.bare-loop` pass;
    - `s3.refusal config.deployment`, each `s3.refusal deps.<seam>` of `required`, `s3.teardown` and `s3.namespace-and-envelope` pass, by name;
    - each S4 case passes, and fails `knob-inert` against a construction that ignores its key;
    - S6 is not-run, and the report validates with summary `passed`.
  - Through CI-11a's `runKit` on the final tree, on each Node line, S0 to S4 pass:
    - S1 finds no relative import leaving `test/` or the example's directory, no deep import and no unexported name;
    - S2's probe finds no package loaded but `deployment`, `contracts` and `testkit`.
  - krn-221's details read `platform` passed, with S0 to S4 passed and a digest-bound plan, and its findings name no `platform` stage. The check is never failed, and it is not-run `kit-not-run` unless every part reads passed (`standalone.mjs:613–619`).
  - With the adopter's custody fake held not ready, `s2.bare-loop` fails.

  (REQ-PLAT-325) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T85 AC4 (moved), its S2 clause: the adopter and the packed loop (deliverables 2 and 3).
  - The adopter adopts the supervisor on the bare loop through T85's fake ports and the part's public exports, with no reference agent, kernel or composition loaded. It imports only `@heniochos/*` entries, `node:` built-ins and T85's two fake modules, and the ADR lists each relative import.
  - `test/packed.test.ts` installs `contracts`, `deployment` and `testkit` from their packed tarballs into a fresh box, offline, in a fresh environment. `node_modules/@heniochos` holds exactly those three.
  - The hand-rolled loop runs T85's copied fake modules under type stripping. Its JSON shows the start order custody, store, engine, the ready state, `degraded` after the custody loss with its reason, and the drain.

  (REQ-PLAT-325) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The indexed example (deliverable 4).
  - R9 runs `examples/platform/local.ts` against the bare loop. `dx-150.example-index`'s details read `platform` `pass`, with no `r9.*` finding on its row.
  - The row's `packages` equal the example's imports, and S1 in the kit's `runKit` finds nothing in the example's closure.
  - No other row of `examples/index.csv` changes.

  (REQ-PLAT-325) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T85 AC4 (moved), its docs clause (deliverable 5).
  - `packages/deployment/README.md` names the part's surface, shows `test/adopter.ts` as it is, and names the indexed example. Its snippet runs against the kit's fixtures.
  - Every claim names its evidence layer, none above what its evidence reached, and none staging-verified, live-executed, public or human-completed. The owed legs are named.
  - The page states no deployment legal scope, uses only the neutral phrase, and passes `arch-109.glossary-lint` and `scanPublishedText`.
  - With the adoption section or the claims removed, the docs test fails.

  (REQ-PLAT-325) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T85 AC5 (moved) (deliverable 6).
  - The template exists with its five sections, a cell per promised platform, and an unverified-cells list.
  - It is reported `release-gate` and closes at the first operator-approved release gate, never at round-1 exit. No cell is filled.
  - It holds none of the docs test's refused phrases.
  - Its test passes, and fails with a section or the list removed.

  (REQ-PLAT-324) *(agentic · layer: engineered)*
- [ ] AC6 — Host safety (deliverable 7).
  - The source scan finds no `homedir` or `userInfo` identifier, no `process.env` reference, and no string or template literal that starts with `~`, in the files deliverable 7 names.
  - `test/packed.test.ts` names `HOME` and `XDG_*` only as keys of the fresh environment it builds.
  - `fsCensus` over the adopter's run records no path outside the injected home.
  - The packed loop runs in that fresh environment, never a copy of `process.env`.
  - Every child the test starts (`pnpm pack`, `tar` and the loop) is given that fresh environment as its `env` option, as T82c's are.
  - With a `homedir()` call put into the adopter, the scan fails.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — T85 AC6 (moved), its row for REQ-PLAT-325's CI-11a kit stage, and T85 AC5 (moved), its `release-gate` report of REQ-PLAT-324. These are a record of owed closures, closed only by their own evidence:
  - REQ-PLAT-325 on LV-11's CI-11a, kit stage S2 (T121 at GATE-LIVE-1);
  - REQ-PLAT-324, reported `release-gate`. It closes at the first operator-approved release gate (REQ-ARCH-1210) or at a CI policy check, never at round-1 exit, and is listed as not live-verified (§3.6).

  The PR and the `BUILD_INDEX.md` row record each row's closing leg or gate. A `DEFERRALS.md` row is opened at close for each, in D-T1-3's form for the release row. *(agentic · layer: engineered)*
- [ ] AC8 — The seam (deliverable 8).
  - A `git diff` against T85's close (a09ec62) shows no change:
    - under `packages/deployment/src/`, `packages/contracts/` or `packages/testkit/`;
    - to `packages/deployment/package.json`, an API report, `package-graph.csv` or `pnpm-lock.yaml`;
    - to `tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs` or `tooling/graph/examples.mjs`;
    - to the four bounds, `tooling/registry/kind-fields.json`, the generated kind table or a committed schema.
  - In `examples/index.csv`, the diff shows a change to the `platform` row only.
  - T85's package tests pass, with changes only to the imports and run-time reads deliverable 8 allows, which the run ledger lists. No package version moves.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The ADR (ADR-280 expected).
  - It notes that T85's contract held these items, and that they land here by the coordinator's ruling 1 for T85 of 2026-11-27 (`2026-11-27-T85-ruling-1.txt`, SHA256 `99999a33b3120facddea2b8dd8620160ddc84267d27d4441d1316e8f1a940b8f`).
  - It records that T85's contract named the kit S0–S2, and that S4 is added, by the coordinator's ruling 0 for T85a (`2026-11-27-T85a-ruling-0.txt`, SHA256 `4345a188e4766dcc129dab862f7de2ab289871e5c43de43c79c47e2b06f18f0b`), so the part can read passed. Without S4, testkit's S0–S4 for a part outside the map (ADR-101:36) leaves it `skipped`, and krn-221 could not pass at T106 (D-T19-2).
  - It records:
    - the kit: `createDeploymentSupervisor`, its `config` and `deps`, the required key and seams, and `clock` with its reason;
    - S3, with the runner's obligatory cases only;
    - S4: each knob and limit with its case and its ignore-key test, and each key or limit with no case at C0, with its reason, including `activeRuns` and `gcBatch` if no `limits.<key>` case applies;
    - the adopter's ports, and each relative import it keeps, for T119;
    - the packed loop's form, `testkit`'s tarball in the box, and the type-stripped fake modules;
    - the example: why it is kept, why it sits under `examples/platform/`, and what R9, `dx-150`, krn-221's plan and arch-901 read for `platform`;
    - the docs page's claim and scope rules, and the template's path, form and `release-gate` reading;
    - the host-safety rule, with the production host port T94's (D-T85-3);
    - REQ-PLAT-325's split: T85's part is the package, the graph row and the supervisor, and this ticket's is the kit;
    - the kit child's time and krn-221's (AC10).
  - Each point where the spec and L5 are silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with krn-221 reading `platform` as AC1 states and `dx-150` reading `platform` `pass`;
  - `pnpm api` drift and semver, with no change;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  On each Node line, the run ledger and the PR body record the `deployment` kit child's time through `runKit` and krn-221's time, each with its command's start and end loads. No cap or bound moves, and any ADR-267 trigger that fires is recorded. The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T85 with their ACs (T85 ruling 1, "MOVES TO T85a" and seam item 3). The manifest's generated index keeps both at T85 (Notes). This ticket stamps the first whole, and T85's PR does not stamp it. It stamps the second as a part, naming the part it holds: the `deployment` kit, whose S2 bare-loop adoption is the row's CI-11a path. T85 stamps that id's other part: the package, the graph row and the supervisor.

REQ-PLAT-324
REQ-PLAT-325

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the part outside the 40-part map has its kit and docs page; it adopts with no kernel, `compose`, `sdk` or reference agent, which S2's probe and the packed box hold; factories are `createX(config, deps)`;
- **enforced safety by default**: the adopter, the loop and the example show custody loss failing closed and a degraded state, never a weakened profile;
- **secrets**: no plaintext secret file and no key material in any fixture, page or template;
- **live-first acceptance**: no LV-11 or release-gate cell is claimed from fixtures; REQ-PLAT-324 is reported `release-gate`; the closures are owed (AC7);
- **confidentiality**: the docs page and the template are published product surfaces, so they use only the neutral phrase (Q-61);
- **out of scope**: no hosted SaaS and no publication; no transcript is filled or published here;
- **reserved strings**: the part, package and refusal names exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC9), with no shared-decision id. ADR-279 (A-12 and SD-017) covers deliverables 1 to 3. This ADR's consumers are:
  - T94, which binds the production host port (D-T85-3);
  - T106 and T121, which run CI-11a;
  - T119, which runs LV-13 and the page's snippet;
  - DOC.3, which takes the package README;
  - the first operator-approved release gate, which fills the template.
- **Shared decisions consumed:**
  - SD-001, SD-004, SD-006 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3);
  - SD-015 (T16); SD-045 (T8); SD-047 (T18); SD-048 (T19); SD-017 (T85).
- **Kit:** the `deployment` kit and its docs page are this ticket's (MAP-PLAT PLAT-6), moved from T85. The kit is S0–S4 by T85a ruling 0 (point 1), where T85's contract named S0–S2.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps both ids at T85. This ticket lists both, so the validator's two `reqindex` warnings fall on this file. T85's file has none, since the index assigns both to T85.
- **The example is kept** (deliverable 4; T85a ruling 0, point 2):
  - an index row's `example` stays empty until the part's ticket lands it (ADR-049:15), and `platform`'s row is planned (`examples/index.csv` line 20);
  - R9 reads a planned row not-run `example-not-landed`, and `dx-150` passes only when every required part's example passed (`examples.mjs:126–129`, :150–152). D-T8-2 is unblocked by each C0 part ticket's example;
  - REQ-DX-150 (T8's) asks every non-composition part for an example that becomes its documentation example. REQ-PLAT-406 (T19's) asks every standalone part for a digest-bound plan, which krn-221 seals only from an indexed example (`standalone.mjs:462–491`);
  - `egress`, the other C0 `standalone` part (row 19), landed its example (line 11);
  - no later contract names `platform`'s example.

  The example is also this ticket's first cut on size. If it is cut, the row stays planned, as T81a's did: R9 reads `example-not-landed`, krn-221's plan reads `plan-without-example`, the docs page shows `test/adopter.ts` alone, and the coordinator routes the row with D-T8-2.
- **Anchors to re-confirm at build time:**
  - the L5 lines in § Load;
  - the code lines in § Load, at a09ec62;
  - ADR-279's names: `createDeploymentSupervisor`, `fakeDeployment`, `fsCensus`, `LOCAL_PROFILE` and the refusal codes;
  - `DeploymentConfig`'s keys, and whether T85's code trips any numeric limit (deliverable 1's S4).
- **Hints from earlier gates** (not requirements):
  - A kit imports its own package by name, so `typecheck` builds the package first. A new export the kit uses fails S1 until `pnpm api` has run (chain notes, T19). This ticket adds no export.
  - The kit's child transpiles only `test/`'s TypeScript and resolves `@heniochos/*` entries only (chain notes, T69 and T82c). A kit's fixtures are TypeScript data modules (T20; ADR-102).
  - S2's traps watch the whole construction (`adoption.ts`). A seam read through a nested record is a `context-object` lookup (T82c, finding F1). T85's construction calls no port and reads no clock (ADR-279).
  - S3 takes a refusal only with a non-empty path (`kit.ts:201–213`). T85's `config_invalid` and `seam_missing` carry one.
  - Pack with the toolchain's pnpm (`.toolchain/pnpm/bin/pnpm.cjs`), never Homebrew's, whose files add `._*` members to a tarball (chain notes, T1).
  - Name binaries by absolute path, check `pwd` inside the worktree, and never use `npx`, a package-manager exec, or `cd` in an env script (chain notes, T69). A final gate wants at least about 12 GiB free (chain notes, T61).
  - The glossary lint allows only "agent definition", "reference agent", "coding agent" and `AGENTS.md`, and refuses a bare "session", "runtime", "envelope" or "manifest" (`lint.mjs:112–146`), with code spans blanked. `scanPublishedText` refuses a contact form, such as a bare `@name`, and provenance wording (`project-licence.mjs:18–30`).
  - T85's suite has no `no-network` module. Its tests use fake homes under per-test temporary roots (chain notes, T85).
  - krn-221 took 62 s on v24 and 73 s on v26 in T85's gate.
- **Size.** This contract's figures give about 565 to 760 changed lines raw:
  - the plan check's figures, about 525: the kit and its test 115, the adopter 50, the packed loop 85, the docs test 55, the README 110, the template 50, and the example 60;
  - up to about 135 more that the plan check may have left out: the template's test (about 20), the host-safety scan and census (about 25), the kit's `required` (about 15), the README's verbatim copy of `test/adopter.ts` (about 50), and the example's failure checks (about 25);
  - S4's cases (about 40 to 70) and their ignore-key test (about 30), by T85a ruling 0.

  That is a floor, not a centre. T81a ran about 47% over its plan check: its adopter was 228 lines, its README 349, its docs test 215 and its kit 182 (`docs/build/pr/T81a.md:146–157`). T82c ran about 62% over: its adopter was 214 and its packed test 198 (`docs/build/pr/T82c.md:97–104`). T85 ran about 77% over: about 1,830 against its plan check's 1,035 after the cut (`docs/build/pr/T85.md:107`).

  Read at 1.75 times, this budget is about 1,050. The plan check sizes each file against T81a's and T82c's landed counts. If it sizes this ticket raw over about 1,050, the worker returns the per-deliverable breakdown and the coordinator rules. The first cut is deliverable 4, the example, whose row would then stay planned. A ruling that cuts deliverable 4 also restates AC1's plan clause (`plan-without-example`), AC3 and AC4's example clause.
- **Why this is an insert.**
  - T85's plan check sized T85 at about 1,560 changed lines raw, against 650 read at 1.75 times (about 1,140).
  - It proposed this cut, and the coordinator accepted it (T85 ruling 1).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
