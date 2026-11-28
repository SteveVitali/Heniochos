# T92a — The evals kit, its docs page and the local-task adoption example

- **Sequence:** 93a of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T92
- **Run:** `implement-spec spec=docs/tickets/093a_T92a__evals-kit-docs-and-adoption-example.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 900 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,575, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the half of T92 that sits behind the producer/consumer seam. The coordinator split T92 there on 2026-11-28, after T92's plan check sized the whole ticket at about 2,100 changed lines raw (about 3,360 with its 60% margin) against its 1,100-line budget read at 1.75 times (about 1,925).

T92 landed at 5c9ab0b (PR #115; about 2,398 lines). It holds:
- the `local-task` runner, `createLocalTaskRunner`;
- the identity record `heniochos/evals/identity-closure@1` (`identityClosure`, `checkIdentityClosure`);
- dataset custody;
- the kit-ready `RUNNER_CASES` and `IDENTITY_CASES`, which S3 of T86's partial kit runs with T86's `EVALS_CASES` and T91's `VERIFIER_CASES`;
- the fakes of `packages/evals/test/runner-support.ts`.

ADR-291 decision 10 names the seam. This ticket:
- completes the `evals` conformance kit on T19's runner, over the runner's construction: S2 (a bare-loop adopter), S4 (a knob case for every configuration key) and S6 (bound to LV-01);
- writes the kit's S2 adopter over T92's fakes;
- lands the full adoption example, `examples/evals/local-task.ts`, run from the indexed `examples/evals/score.ts`, with the `evals` row of `examples/index.csv` kept at `contracts;evals`;
- writes the part's docs page, `packages/evals/README.md`, for the whole part, with its test;
- closes D-T86-2 and D-T92-4;
- writes its ADR.

Each item moved here is cited from T92's contract, as `T92 deliverable 4 (moved)` or `T92 ACn (moved)`, and never restated. This ticket changes no `evals` `src` behaviour, adds no export and changes no `contracts` surface (deliverable 6).

This ticket was inserted at run time after T92. The lines cited below are at 5c9ab0b, T92's close. T92 changed `packages/evals/` and added `tooling/test/evals-custody.test.mjs`. Nothing else cited below changed between 6efc355, T91's DEFERRALS flip commit, and 5c9ab0b. The worker re-confirms every file, symbol and line against that tree, and every T92 name against ADR-291 and T92's landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T92's plan check, `docs/planning/work/BUILD/inserts/T92a/T92-plan-check.md`, SHA256 `0201c91a4bc6d5184b91bf2a5e30f4f15b76a18e070120133d0336c046afb92b`: its D4 rows and its proposed cut;
  - the coordinator's ruling 1 for T92, `docs/planning/work/_coordinator/2026-11-28-T92-ruling-1.txt`, SHA256 `68b20db111e0ff6eaa57f783fe79a8a49601b5725fc6f414699f578b0000063d`: "T92 KEEPS", "MOVES TO T92a" and "THE SEAM";
  - the coordinator's ruling 2 for T92, `docs/planning/work/_coordinator/2026-11-28-T92-ruling-2.txt`, SHA256 `caf69719ec632cd7f60fc28efddbad5f57db291e873d85ed824fdf2f529eac11`: the constraints on the runner's factory, which make it pass S2's plain-library check;
  - the coordinator's ruling 0 for T92a, `docs/planning/work/_coordinator/2026-11-28-T92a-ruling-0.txt`, SHA256 `2404db8cf402bbad67d410ec265505f0e0cd83c69aca27d4a91ff15ff6725485`:
    - the kit constructs the runner (point 1);
    - the case lists (point 3);
    - D-T86-2's date rule;
  - the coordinator's ruling 1 for T92a, `docs/planning/work/_coordinator/2026-11-28-T92a-ruling-1.txt`, SHA256 `0adbf3515a3a18ecf652900fcc072c4def317d7d94de43962b16d0a925e5c34c`:
    - the re-pin to 5c9ab0b;
    - S6's reading of the live context;
    - the size.
- **T92's contract** ([`093_T92__local-task-runner-evals-kit.md`](093_T92__local-task-runner-evals-kit.md)), with its dated note:
  - deliverable 4, AC4, and AC5's rows for REQ-ARCH-1501 and REQ-EVAL-501;
  - for the boundary only: deliverables 1 to 3, AC1 to AC3, AC6 and AC5's other rows.
- **What T92 landed** (at 5c9ab0b):
  - **ADR-291:**
    - decision 1: `createLocalTaskRunner(config, deps)`. Its configuration keys are `runner`, `experiment`, `cell`, `replicates` (1 to 64, `RUNNER_LIMITS`), `definition`, `principal` and an optional `policy`. Its eight seams are `engine`, `credential`, `reader`, `wake`, `datasets`, `open`, `verifier` and `seams`. It refuses `config_invalid` and `seam_missing`;
    - decisions 5 to 8: the seal rule, the aggregate, custody (`task_not_in_custody`) and the identity closure;
    - decision 10: the seam this ticket builds on, which passes S2's plain-library check under T92 ruling 2, and what this ticket supplies.
  - **The runner,** `packages/evals/src/runner.ts`:
    - `RUNNER_LIMITS` (:69), `LocalTaskConfig` (:71–84) and `LocalTaskDeps` (:93–112);
    - the configuration schema (:153–171), in which every key but `policy` is required, and its `SEAMS` (:172–181);
    - `isKeyed` (:194–199): a task in custody is a `keyed-content@1` `ContentRef` with an `hmac-sha256:` digest of the run's own store;
    - the factory (:247–262), which validates `config` and the seams, then the policy;
    - the engine bound at the first subject start (:264);
    - `checkCustody` (:290–299).
  - **The fakes,** `packages/evals/test/runner-support.ts`: `SCOPE`, `H`, `DECLARATION` and `CONFIG` (:46–67); `PASS`, `FAIL` and `KEY_MISSING` (:68–71); `Script` and `WorldOptions` (:107–124); the custody stand-in's `keyedRef` (:126–134); and `world(options)` (:217–342). `world` is async. It returns the store, the version, the starts, the scoring headers (`opened`), the `deps`, the `config` and `runner()`.
  - **The kit-ready cases,** each taking no context and building its own `world()` over stand-ins:
    - `packages/evals/test/runner-cases.ts` (`RUNNER_CASES`; :46–50, and `evals.runner.plain-library` at :288);
    - `identity-cases.ts` (`IDENTITY_CASES`; :60–64);
    - T91's `verifier-cases.ts` (`VERIFIER_CASES`; :362–366).
  - **The partial kit:**
    - `packages/evals/test/kit.ts:1–30`: construction is `createMeasurement`, and `SCENARIOS` (:20) is `EVALS_CASES`, `VERIFIER_CASES`, `RUNNER_CASES` and `IDENTITY_CASES`. Its header (:9–10) gives S2, S4 and S6 to this ticket;
    - `test/kit.test.ts:9–41`: the three `createMeasurement` refusals (:24–26) and `SCENARIOS` by name; S2 and S4 `skipped`; S6 `blocked`; summary `blocked`.
  - **The package:** `evals` 0.2.1, its exports (`src/index.ts`) and `api/index.api.json`.
  - **The records:**
    - `docs/build/pr/T92.md`'s "The cut" and "The seam constraint";
    - the chain notes' T92 section;
    - DEFERRALS D-T92-1 to D-T92-4 (`docs/tickets/DEFERRALS.md:488–491`), and T92's notes on D-T86-2 (:443) and D-T91-5 (:487).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, §11.2's part table and its Appendix A index row:
  - [§11.2](../2_canonical_spec.md#s11-2): [REQ-ARCH-1501](../2_canonical_spec.md#req-req-arch-1501) and [REQ-EVAL-501](../2_canonical_spec.md#req-req-eval-501), this ticket's parts;
  - for the boundary only:
    - REQ-EVAL-506, T92's whole; and T86's rows (the nine D-T86-1 lists) and T91's (the seven D-T91-1 to -3 list), which the docs page describes;
    - REQ-KRN-221, REQ-KRN-222, REQ-KRN-226, REQ-KRN-227, REQ-PLAT-406, REQ-PLAT-407 and REQ-ARCH-901 (the kit's stages, S3's obligatory cases, the standalone set, the report, the digest-bound plan, and S4's knobs and limits), T19's;
    - REQ-KRN-200, the plain-library rule S2 checks, T18's;
    - REQ-DX-150, the example index and rule R9, T8's;
    - REQ-ARCH-109, the glossary lint, T5's; and REQ-PLAT-600, the published-text scan, T16's.
- **Spec sections:**
  - [§11.2](../2_canonical_spec.md#s11-2), the text above its table: "The round-1 eval path", "Standalone adoption" ("`evals` runs a dataset through a scorer into separate scoring runs") and "Tiers";
  - [§2.3](../2_canonical_spec.md#s2-3): the kit rule (S6 only for a part with a real backend), `evals` among the thirteen standalone-required parts, and "Live witnesses" (LV-09 adopts `evals` from packed tarballs).
- **Design anchors** (re-confirm at build time): E4 §3.2, "Schema and full identity closure" (`docs/design/E4_bundles_integrity.md:128`), for the docs page's name of the identity record; and the rows' anchors E4:560 and :565.
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T85a and T89a.
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (at 5c9ab0b):
  - the cases' modules: `packages/evals/test/cases.ts:801–811` (`EVALS_CASES`); `test/fixtures/benchmark.fixture.ts` (T86's twelve synthetic cases);
  - the example: `examples/evals/score.ts`, its header (:1–7) and `adopt` (:59–133); and `examples/index.csv`:
    - line 19, the `evals` row (`examples/evals/score.ts`, `contracts;evals`, status `landed (T86: …)`);
    - lines 17 and 18, `verify`'s planned row and `strategies`' landed row;
  - `@heniochos/contracts/engine`: `Engine` and `EngineBinding` (`packages/contracts/src/engine/seams.ts:25–34`) and `engineClient`;
  - testkit's runner, `packages/testkit/src/kit.ts`:
    - `KitContext` (:62–67), whose `seams` are `LoopSeams` (`packages/testkit/src/loop.ts:54–62`: `model`, `sink`, `reader`, `exec`, `decisions`, `meter` and `scorer`);
    - `StandaloneKit` (:105–138), whose `deps` is synchronous (:113) and whose `adopt` may be async (:120), with `live` (:126); `LiveLeg` (:157–160); `RunOptions` (:161–180);
    - `refusalOf` (:201–213), which takes a refusal only with a non-empty `path`;
    - S3's obligatory cases in `contractStage` (:395–564): the refusal cases (:416–443) and teardown when `adopt` is given (:460–475);
    - S4, `knobStage` (:566–648): `knob-without-effect-test` for a `config` key with no case (:584–589), and `knob-inert` (:600–614);
    - `runStandalone` (:654–790):
      - S2's plain-library check and bare-loop run (:672–702), S3 (:703–718) and S4 (:719–728);
      - S6 (:734–747): `not-applicable` with no backend; `live-leg-not-run` without the live hook or `live` scenarios;
      - S2's probe (:748–755);
  - `packages/testkit/src/conformance.ts`:
    - `KIT_VERSION` 0.10.0 (:44);
    - `STAGE_TABLE` (:64–105), where `evals` is `live("the sandboxed verifier")` (:92), so S6 is required;
    - `STANDALONE_REQUIRED` (:108–119), with `evals` at C0 (:115);
    - `requiredStages` (:187–197), `foldStage` (:200–222) and `summarise` (:224–237);
    - `conformancePlan` (:548–568) and `checkConformancePlan` (:574 on);
  - `packages/testkit/src/adoption.ts:1–17`: the five lookups S2's plain-library check traps. `config` is I-JSON data, and every `deps` member is an object or a function;
  - CI-11a, `tooling/kits/standalone.mjs`:
    - `publicApiFindings` (:101), run over the kit's closure and the indexed example's closure (`runKit`, :419–426);
    - `allowedPackages` (:186–204), the packages S2's probe allows;
    - `runKit` (:402–452);
    - `planFor` (:463–491): `plan-without-example` (:465–467) and `plan-not-kernel-free` (:468–472);
    - `kitOutcome` (:505–529), `partKits` (:563–579) and `conformanceKitsCheck` (:581–621). The check is not-run `kit-not-run` unless every part passed (:613–619);
    - `standaloneSetCheck` (:639–685): `adopter-missing` and `adopter-run-failed` (:662–670);
  - `tooling/test/standalone.test.mjs`: krn-221's whole-tree case (:88–117), which pins only `contracts`' entry and `testkit`'s plan, so `evals`' reading moves no pin;
  - R9, `tooling/graph/examples.mjs`:
    - `exampleImports` (:24–47), which follows relative imports inside the example's directory;
    - the drift rule (:96–106) and the composition and own-package rules (:107–116);
    - `example-not-landed` (:126–129), the run (:130–135) and the check's pass rule (:139–153);
  - `tooling/graph/example-run.mjs`:
    - the compile, strict and with no ambient Node types (:25–36);
    - `CHILD_TIMEOUT_MS` and `KIT_CHILD_TIMEOUT_MS` (:91–93);
    - the example's run through `adopt` on the bare loop (:251–263);
  - `tooling/test/examples.test.mjs:134–152`: R9's planned-row case holds `evals` planned by its own override, so the row's status change moves no tooling pin;
  - T106's AC2 (`docs/tickets/110_T106__lv-11-local-runner-pipeline.md:39`): "no S6 stage runs in this model-free pipeline, since S6 stages are evidenced by their own legs (T101, T107)";
  - the models, the latest full kits:
    - `packages/strategies/test/kit.ts`:
      - `construct` (:34–43), which throws a returned refusal typed;
      - `knobsFor(make)` (:60–82) and `kit` (:116–126);
      - its `test/kit.test.ts`: S2 and S3 by name (:41–65), and each key ignored, failing `knob-inert` (:67–77);
    - `packages/verify/test/kit.ts` (`knobsFor` :79–94; `kit` :114–125), `test/kit.test.ts` (:18–25 and :34–80) and `test/adopter.ts` (its run failed from `onEnd`, :41–45);
    - `packages/keystore/test/kit.ts`: a key with one valid C0 value observed as its refusal code (`constructs`, :68–71; the `backup` and `provider` cases, :88–89); its `live` (:91) and `test/kit.test.ts:62–69` (S6 read `live-leg-not-run`);
    - `packages/model-aisdk/test/kit.test.ts:79–83` (`summary.required` with S6);
    - the docs tests:
      - `packages/verify/test/docs.test.ts`: `problems` (:69–99), and the section-removal and raised-layer cases (:128–140);
      - `packages/strategies/test/docs.test.ts`: the indexed example and its row (:56–63);
  - `tooling/glossary/lint.mjs`: its rules (:34–147), over every product package's `.md` outside `test/` and `fixtures/` (:293–300);
  - `tooling/admission/project-licence.mjs` (:20–48, :88–99): `scanPublishedText` (ADR-092) reads each package's `package.json` and `README.md` for contact forms, provenance wording and trademark claims.
- **`DEFERRALS.md` rows:**
  - D-T86-2 and D-T92-4, this ticket's to close (deliverable 5). T92's note on D-T86-2 gives its close to this ticket;
  - for the boundary only:
    - D-T92-1 (T92's LV-01 legs) and D-T92-3 (the runner's T94 and T100 bindings, which the example and the adopter bind by hand);
    - D-T91-5, whose kit item T92 met (its note), and whose T94 and T100 items remain;
    - D-T86-1, D-T91-1 to -3, D-T19-2 (krn-221's CI-11a leg) and D-T8-2 (REQ-DX-150).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T18 (with T19's kits and "`testkit` version"), T28, T86, T88, T89, T89a, T91 and T92, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:**
  - T8 (SD-045; ADR-049: the example index); T16 (SD-015; ADR-092: the published-text scan);
  - T18 (SD-047; ADR-099 and ADR-100: the bare loop, the plain-library check and `adopt(seams)`);
  - T19 (SD-048; ADR-101: `StandaloneKit`, the stage runner and CI-11a); T20 (ADR-102: a kit's fixtures are TypeScript data modules);
  - T86 (SD-159, SD-160; ADR-281: the records, the dataset version, the partial kit and `score.ts`);
  - T91 (SD-161, SD-162; ADR-290: the verifier, the scoring runs and `VERIFIER_CASES`);
  - T92 (SD-163; ADR-291: the runner, the identity closure, custody, `RUNNER_CASES`, `IDENTITY_CASES` and the fakes);
  - the models:
    - the full kits of T88 (ADR-284), T89 (ADR-285) and T89a (ADR-286);
    - T50's keystore kit (S6 bound to a leg);
    - T85a (ADR-280: a kit, its adopter, its docs page and its example, moved from a split).

## In scope — deliverables

1. **The full `evals` kit** (T92 deliverable 4 (moved), its kit stages S2, S4 and S6; T92 AC4 (moved), its kit clause).
   - `packages/evals/test/kit.ts` exports `kit`, a `StandaloneKit` at tier C0 for part `evals`, with the default namespace, `evals.`. krn-221 finds it by that path.
   - **Construction** (T92a ruling 0, point 1). `construct` is `createLocalTaskRunner` (ADR-291 decision 1), the part's C0 standalone surface (§11.2, "Standalone adoption").
     - `config` is a `LocalTaskConfig`, which is I-JSON data.
     - `deps(seams)` returns `LocalTaskDeps` from T92's fakes. Its members are the eight seams of ADR-291 decision 1, each at the top level and an object or a function. `StandaloneKit.deps` is synchronous (`kit.ts:113`) and `world()` is async (`runner-support.ts:217`), so the kit takes its construction-only deps from a world built once when the module loads. S2's plain-library check and S3's refusal cases only construct. Every run of S4's observations and of the adopter builds its own world. S6 builds none: it reads only the hook's `KitContext` (below).
     - `required` is `config`'s six required keys (`runner`, `experiment`, `cell`, `replicates`, `definition` and `principal`; `runner.ts:153–171`) and the eight seams (:172–181). The runner refuses each at construction: `config_invalid` at `["config", …]` and `seam_missing` at `["deps", <seam>]`, each with a non-empty `path` (`kit.ts:201–213`). The kit adds no presence check and no wrapper of its own, so a refusal S3 sees is always T92's. The ADR lists `policy`, which is optional, with its reason, for REC.2.
     - **T86's measurement refusals stay checked.** `createMeasurement`'s three refusals (`config.declarations`, `deps.reader`, `deps.sink`; `kit.test.ts:24–26`) become one S3 scenario, `evals.measurement.construction`, with a check per refusal, so no check T86 landed is lost.
   - **S2.** `adopt` is deliverable 2's adopter. S2's plain-library check runs over the construction (`kit.ts:672–688`). It passes by T92 ruling 2 (ADR-291 decision 10, `evals.runner.plain-library`). The bare loop then completes with the adoption attached (:689–701).
   - **S3** runs, by name and in this order:
     - the runner's obligatory refusal cases, then `s3.policy re-run`;
     - `s3.teardown`, which runs now that `adopt` is given (:460–475);
     - `evals.measurement.construction`;
     - `SCENARIOS`, which is `EVALS_CASES`, `VERIFIER_CASES`, `RUNNER_CASES` and `IDENTITY_CASES`;
     - `s3.namespace-and-envelope`.

     At 5c9ab0b, T92's partial kit already runs all four lists (`kit.ts:20`). So this ticket wires no list (ruling 0, point 3), and the worker re-confirms that none is missing.
   - **S4.** `knobs` holds one case for each key of `kit.config`. Each is observed through the construction under test, passed in as `knobsFor(make)` (`packages/strategies/test/kit.ts:60–82`), over a fresh `world()` per observation. ADR-291 decision 10 names the keys: `runner`, `experiment`, `cell`, `replicates`, `definition` and `principal`. Likely observations:
     - `experiment` and `cell`: the trial ids, which derive from both (ADR-291 decision 2);
     - `replicates`: the number of trials;
     - `definition`: the `runs/start` requests' definition (`world().starts`);
     - `principal`: the scoring headers' principal (`world().opened`).

     The rules:
     - **A key with one valid C0 value,** such as `runner`, whose one value is `local-task` (REQ-ARCH-1501), cannot show two observations. It takes a case whose second value is refused, observed as its refusal code, as the keystore kit's `backup` and `provider` cases are (`packages/keystore/test/kit.ts:68–71`, :88–89).
     - **`policy`.** The runner's re-run policy is an embedded retry policy, so S3 runs REQ-KRN-222's policy case for it (`kit.ts:444–459`): `policies` holds one `PolicyCase`, `re-run`, over a one-case world at K = 1 whose case ends `infrastructure` then `answered`. Switched off, every cause allows 0 re-runs; switched on, it is `DEFAULT_TRIAL_POLICY`. Its attempts are the report's re-run attempts, and its observed count the closure's attempts with a `rerunOf`. `policy` stays out of `kit.config`, and the ADR records why.
     - **Limits.** `RUNNER_LIMITS.replicates` (64) is a fixed bound that refuses at construction, not a configuration key a load trips. So no `limits` case is expected, and the ADR records the reading.
     - **The ignore-key test.** `test/kit.test.ts` also runs each case against a construction that ignores its key, and that case fails `knob-inert` (`packages/strategies/test/kit.test.ts:67–77`).
   - **S6 is bound to LV-01.** `STAGE_TABLE` names `evals`' real backend, "the sandboxed verifier" (`conformance.ts:92`), so S6 is required and the kit names no `backend` of its own. S6 stages are evidenced by their own legs (T106 AC2, `110_T106__lv-11-local-runner-pipeline.md:39`), and for `evals` that leg is LV-01: T101 at GATE-LIVE-0 and T121 at GATE-LIVE-1.
     - `live` holds the kit's `lv01.` scenarios. Each reads the hook's `KitContext` (`packages/testkit/src/kit.ts:62–67`), never a fresh fixture or a stand-in for a seam the context carries, and the ADR records how each reads it, for T101.
     - At least one scenario scores the leg's own run through the context's `scorer` seam, which T101's hook is to bind to the sandboxed verifier (`conformance.ts:92`; AC5's row). It is `score.ts`'s shape over the live seams:
       - it runs the bare loop on `ctx.task` and `ctx.config` over `ctx.seams`;
       - it scores the terminal through `ctx.seams.scorer` with T86's `createMeasurement` over `ctx.seams.reader` and a scoring sink of the scenario's own, since `KitContext` carries no scoring run, as `score.ts` keeps one (`score.ts:63–79`). It never records through `ctx.seams.sink`, the loop's own run sink (`loop.ts:349–355`; `MeasurementDeps.sink` is "the scoring run's sink", `measure.ts:45`), where the score would land in the subject run and a real store would refuse it `closed`;
       - it holds only when the result is one `outcome@1`, a not-scorable one carries its source-qualified reason, and the subject's records read the same before and after.
     - **No case list is mapped into S6.** The landed lists take no context and build their own `world()` over stand-ins (`runner-cases.ts:46–50`, `identity-cases.ts:60–64`, `verifier-cases.ts:362–366`). `KitContext`'s seams carry no `engine`, `open`, `datasets` or `verifier` (`loop.ts:54–62`), so the runner cannot run over them. The runner's and the identity closure's live evidence is T101's composed run (AC5).
     - With no hook, S6 reads not-run, `blocked`, `live-leg-not-run` (`kit.ts:736–737`), never a pass. The live leg's evidence is T101's and T121's, never this kit's.
   - **Imports.** The kit and every module in its import closure:
     - import the part only as `@heniochos/evals`, and name only exports in that entry's API report (S1, `standalone.mjs:101`);
     - import no relative module outside `test/`;
     - load no package but `evals`, `contracts` and `testkit` (S2's probe, `standalone.mjs:186–204`): no kernel, `compose`, `ledger`, `sandbox`, `keystore`, `sdk` or reference agent;
     - read no file at run time. The kit's child holds only `test/`'s transpiled TypeScript.
   - **The kit test.** `test/kit.test.ts` runs the kit through T19's `runStandalone`, with fixture S0 and S1 assertions and a passing `s2.module-load` probe, as `packages/verify/test/kit.test.ts:18–25` supplies them. It checks:
     - S2's `s2.plain-library`, `s2.bare-loop` and `s2.module-load` passed;
     - S3's cases passed, each by name, in deliverable 1's order;
     - each S4 knob passed, and failed `knob-inert` against the construction that ignores its key;
     - S0 to S4 passed; S6 required, not-run, `blocked`, `live-leg-not-run`; `kit.live` non-empty, each id beginning `lv01.`;
     - `summary.required` is S0, S1, S2, S3, S4 and S6, and the summary is `blocked`, never `passed` (`packages/model-aisdk/test/kit.test.ts:79–83`);
     - the report validates.

   (REQ-ARCH-1501, REQ-EVAL-501)
2. **The adopter** (T92 deliverable 4 (moved), its S2 stage).
   - `test/adopter.ts` exports the kit's `adopt(seams)` (ADR-100). It adopts the runner on testkit's bare loop, through T92's `world()` (whose custody stand-in keys each task, `runner-support.ts:126–134`) and the public exports of `@heniochos/evals`, with no kernel, composer or reference agent loaded.
   - At the loop's end it runs the runner over a fixture dataset version from T92's world (T86's `test/fixtures/benchmark.fixture.ts`), with K of 2 or more. It fails the loop's run from a hook, as `packages/verify/test/adopter.ts:41–45` fails from `onEnd`, unless:
     - there is one trial per case and replicate, each with its identity;
     - each trial has exactly one recorded outcome per scorer, scored or not-scorable;
     - each subject run is sealed before its scoring run starts;
     - each scoring run is separate from its subject run;
     - the aggregate equals the counts recomputed from the stored score records with T86's `aggregate`;
     - the run's identity closure passes `checkIdentityClosure`.
   - With one of those checks broken through the adopter's own inputs (a score record dropped, or a replicate count that differs from the trials), `s2.bare-loop` fails.
   - **Imports.** It imports only `@heniochos/*` entries, `node:` built-ins, T92's `test/runner-support.ts` and the kit's fixtures. The ADR lists each relative import it keeps, for T119 (LV-13 runs a page's snippets against the packed tarballs) and T118 (LV-09 adopts `evals` from packed tarballs).

   (REQ-ARCH-1501, REQ-EVAL-501)
3. **The full adoption example** (T92 deliverable 4 (moved), its example; T92 AC4 (moved), "the adoption example runs in CI"; ruling 1 for T92: `examples/evals/local-task.ts`, run from `score.ts`, row `contracts;evals`).
   - `examples/evals/local-task.ts` runs `createLocalTaskRunner` over the example's own hand-rolled seams, binding by hand what D-T92-3 gives T94:
     - the engine is an object of `contracts`' `Engine` type (`@heniochos/contracts/engine`; `seams.ts:25–34`). Its `runs/start` opens a subject run whose header captures the task, and the runner binds it through `engineClient(engine.bind(credential()))` (ADR-291 decisions 1 and 3; `runner.ts:264`);
     - a hand-rolled custody stand-in gives each captured task a keyed `ContentRef` over `contracts` types (`keyed-content@1`, an `hmac-sha256:` digest, the store's scope as origin; `runner.ts:194–199`), with no `keystore` import. Otherwise the runner refuses `task_not_in_custody` (:290–299);
     - the store is the example's own reader and writers, and refuses a write to a sealed subject run;
     - the `wake` hint, `open` and the verifier placement are the example's own stand-ins for the seams ADR-291 decision 1 names;
     - the dataset version is built in the file with T86's dataset functions, and the file reads no file;
     - the example builds the run's identity closure with `identityClosure` and checks it with `checkIdentityClosure`.
   - It imports only `@heniochos/contracts` (with its subpaths) and `@heniochos/evals`. It imports no kernel, composer, server, `testkit`, `keystore` or `node:` module, so it compiles with no ambient Node types (`example-run.mjs:25–36`). Every module it uses sits in `examples/evals/`, since an example's closure stays in its directory (`examples.mjs:24–47`).
   - It exports one function that `score.ts`'s `adopt` awaits at the loop's end, after T86's scoring.
     - That function throws unless the trials, the recorded outcomes, the seal, the separate scoring runs, the aggregate and the identity closure all hold, as deliverable 2 lists them. So R9's run of `score.ts` fails when one does not.
     - `score.ts`'s header (:6–7) calls the runner a later slice; it is changed to say that `local-task.ts` runs it.
   - **The index row.** `examples/index.csv` line 19, the `evals` row:
     - keeps `example` as `examples/evals/score.ts` and `packages` as `contracts;evals`, which equal the imports R9 reads over both files (`examples.mjs:96–106`);
     - has a `status` that keeps T86's clause, replaces its two T92 clauses ("T92 adds the local-task runner…" and "(S3; S2 and S4 with T92)"), and names `local-task.ts`, this ticket and the kit's stages as "(S0–S4; S6 on LV-01)", as the `keystore` row writes them, using no comma.

     No other row changes.
   - **What the checks then read** (the PR records each):
     - R9's details read `evals` `pass` (`examples.mjs:130–135`), and `dx-150.example-index` stays not-run while other C0 rows are planned (:139–153; D-T8-2);
     - arch-901 reads `evals` `pass`, with no `adopter-loads-*` code (`standalone.mjs:639–685`);
     - S1 in the kit's `runKit` finds nothing in the example's closure (:419–426);
     - krn-221's plan for `evals` takes a digest, with adoption entries `@heniochos/contracts` and `@heniochos/evals` (:463–491).

   (REQ-ARCH-1501, REQ-EVAL-501)
4. **The docs page** (T92 deliverable 4 (moved), its docs page; T92 AC4 (moved), "the docs page's snippets run against the kit's fixtures").
   - `packages/evals/README.md` is the part's docs page, as each part's package README is (`strategies`, `verify`, `deployment`). T86 and T91 wrote none, and ruling 1 for T92 moves T92's to this ticket, which creates it.
   - **What it covers:** the whole part. That is:
     - T86's measurement records, aggregates, trial causes, dataset versions and fixture format;
     - T91's reward-file verifier and scoring runs;
     - T92's runner, identity closure and dataset custody;
     - this ticket's kit, adopter and example.

     Each `evals` name the page gives is an export in `api/index.api.json`.
   - **Adoption.** A section on adopting `evals` by hand shows `test/adopter.ts` as it is, and names both example files, `examples/evals/score.ts` (indexed) and `examples/evals/local-task.ts`.
   - **The identity record** is named "the identity closure", after E4 §3.2's title, never with a bare "manifest" outside a code span.
   - **Claims.**
     - Every claim names its evidence layer, in BM-STATUS-01's words, and none names a layer above what its cited evidence reached. At C0 nothing is claimed above `fixture-verified`.
     - The owed legs are named:
       - LV-01 (T101, then T121), for every row the page describes;
       - HOST-01s and G0-01t (T91's D-T91-2 and D-T91-3);
       - LV-09's adoption from packed tarballs (T118);
       - LV-11's CI-11a (T106, then T121).
   - **Product prose.** The page is a published product surface:
     - it carries the neutral phrase (Q-61), "This package contains no third-party proprietary material.", as `verify`'s page does, and holds none of the phrases the sibling docs tests refuse;
     - it passes `arch-109.glossary-lint` (`lint.mjs:34–147`) and `scanPublishedText` (ADR-092).
   - **The docs test,** `test/docs.test.ts`, follows `verify`'s and `strategies`'. It checks that:
     - the page names the part's surface, each name in a code span and an export in the API report;
     - its adoption section's snippet equals `test/adopter.ts`, and that adoption completes testkit's bare loop against the kit's fixtures;
     - it names both example files; the row's `example` and `packages` read `examples/evals/score.ts` and `contracts;evals`;
     - each claim names one of BM-STATUS-01's six layer words and none of the last four, and the claims name the owed legs;
     - it holds the neutral phrase and none of the refused phrases.

     With the adoption section or the claims removed, or a claim's layer raised, the docs test fails (`packages/verify/test/docs.test.ts:128–140`).

   (REQ-ARCH-1501, REQ-EVAL-501)
5. **D-T86-2's and D-T92-4's closes** (ruling 1 for T92, "MOVES TO T92a" and seam item 5; T92a ruling 0, the date rule).
   - **What closes them.** D-T86-2's "how to verify" is met by deliverables 1 to 4:
     - the kit passes S0 to S4 with S2's bare-loop adoption and module-load probe, so krn-221 seals `evals`' digest-bound plan;
     - S4's knobs and limits: a knob case per key, and no limit case by deliverable 1's reading of `RUNNER_LIMITS.replicates`, which the note states;
     - S6 bound to LV-01;
     - the docs page `packages/evals/README.md`;
     - the example runs the runner over a hand-rolled engine;
     - T86's and T91's cases run in S3.

     D-T92-4's "how to verify" is met by those, by the moved AC5 rows (AC5) and by D-T86-2's close.
   - **The date rule** (chain notes, "Records"). A flip needs a dated note whose `date -u +%F` is not already in the row, and a row opened and closed on the same UTC date cannot flip. At 5c9ab0b:
     - D-T86-2 holds 2026-11-28 (T91's and T92's notes);
     - D-T92-4 was opened on 2026-11-28, at T92's close.

     So the worker appends to each row a dated note with the evidence. If the date is later than every date the row holds and than its opening, it flips the row to `DONE` with that date. A close on 2026-11-28, or on any date the row then holds, writes "met, not flipped", as T89a recorded D-T89-8. The coordinator then flips the row on a later UTC date.
   - **If deliverable 3 is cut** (Notes, Size), D-T86-2's example item stays owed. Both rows take a note naming it, and neither flips.
   - **D-T91-5** owes this ticket nothing: T92's kit met its kit item, and its T94 and T100 items remain. This ticket adds no note to it.
6. **The seam with T92, and the stop rule** (ruling 1 for T92, "THE SEAM"; ADR-291 decision 10).
   - **T92 owns:**
     - deliverables 1 to 3: the runner, the identity closure and custody;
     - `RUNNER_CASES`, `IDENTITY_CASES` and `runner-support.ts`'s fakes, the kit-ready test modules ADR-291 names;
     - the AC3 tooling test, `tooling/test/evals-custody.test.mjs`;
     - AC1 to AC3, AC6, and AC5's rows (D-T92-1).
   - **This ticket adds:**
     - the kit's construction, S2, S4 and S6, and its test;
     - the adopter;
     - `evals.measurement.construction`;
     - the example and the row's status;
     - the docs page and its test;
     - the ADR.
   - **It changes none of these:**
     - any line under `packages/evals/src/`, or `packages/evals/package.json`;
     - an API report or `api/policy.json`. This ticket adds no export;
     - anything under `packages/contracts/` or `packages/testkit/`;
     - `package-graph.csv` or `pnpm-lock.yaml`;
     - any row of `examples/index.csv` but `evals`', or that row's `example`, `packages` or `tier`;
     - `tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs` or `tooling/graph/examples.mjs`;
     - `KIT_CHILD_TIMEOUT_MS`, `CHILD_TIMEOUT_MS`, `KRN_221_TIMEOUT_MS` or `WHOLE_TREE_TIMEOUT_MS`;
     - `tooling/registry/kind-fields.json`, the generated kind table or a committed schema.
   - **Landed test modules.** T86's, T91's and T92's landed test modules keep their behaviour.
     - If one is not kit-ready (it imports `../src`, or reads a file at run time), this ticket makes it so through its imports and run-time reads only, and the run ledger records it.
     - `test/kit.test.ts` is rewritten for the full kit, keeping every case it named.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
     - S2's plain-library check fails over `createLocalTaskRunner` as landed, which T92 ruling 2 and `evals.runner.plain-library` say it does not;
     - S3's teardown finds a registration the runner leaves after the loop ends (`kit.ts:460–475`);
     - a name ADR-291 gives is missing, or behaves otherwise than the ADR states;
     - the kit, the adopter or the example needs an export T92 did not make;
     - S2's probe finds a package loaded outside `evals`, `contracts` and `testkit`;
     - the example needs `testkit`, a `node:` module, or a package outside `contracts` and `evals` (such as `keystore` for custody), so that the row would change.
7. **Records.**
   - One ADR (AC8).
   - The leg-closure rows (AC5) and the deferral notes and flips (AC6).
   - The run ledger and the PR body record the move. These items moved from T92 by the coordinator's ruling 1 for T92 of 2026-11-28 (`2026-11-28-T92-ruling-1.txt`, SHA256 `68b20db111e0ff6eaa57f783fe79a8a49601b5725fc6f414699f578b0000063d`; D-T92-4):
     - T92's deliverable 4's kit stages S2, S4 and S6, its docs page and its example;
     - D-T86-2's close;
     - AC4, and AC5's rows for the parts of REQ-ARCH-1501 and REQ-EVAL-501 that AC4 holds.

## Out of scope

- **Everything T92 keeps** (ruling 1 for T92, "T92 KEEPS"): deliverables 1 to 3, `RUNNER_CASES`, `IDENTITY_CASES`, the fakes, the AC3 tooling test, AC1 to AC3, AC6, D-T92-1 and ADR-291.
- **Earlier parts:**
  - the measurement records, the dataset version and the partial kit: T86;
  - the verifier, the scoring runs and `VERIFIER_CASES`: T91;
  - the bare loop and the plain-library check: T18;
  - `StandaloneKit`, the stage runner and CI-11a: T19;
  - the example index and R9: T8.
- **Later:**
  - the composition's bindings of the runner and the scorer: D-T92-3 and D-T91-5, for T94 and T100;
  - the leg harness and the twelve benchmark cases: T100;
  - the live hook for S6: T101 and T121;
  - the package README header template, and the glossary lint's growth to the public set: DOC.3;
  - the other planned rows of `examples/index.csv` (D-T8-2);
  - imported environments, the full REQ-EVAL-310 runner, the C1 capsule, REQ-EVAL-506's C1 slice and the P-eval wide rows (T92's Out of scope).
- **The live closures:** LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1 on all cases); LV-09 (T118); LV-11's CI-11a (T106, then T121).

## Acceptance criteria

- [ ] AC1 — T92 AC4 (moved), its kit clause (deliverable 1).
  - `test/kit.test.ts` runs the kit through T19's `runStandalone`, with fixture S0 and S1 assertions and a passing `s2.module-load` probe:
    - `s2.plain-library`, `s2.bare-loop` and `s2.module-load` pass;
    - each S3 case passes by name, in deliverable 1's order, with each required key's and seam's refusal, `s3.policy re-run`, `s3.teardown`, `evals.measurement.construction` and every case of `SCENARIOS` among them;
    - each S4 case passes, and fails `knob-inert` against a construction that ignores its key;
    - S0 to S4 pass;
    - S6 is required and reads not-run, `blocked`, `live-leg-not-run`, and `kit.live` holds at least one `lv01.` scenario;
    - the report validates with summary `blocked`.
  - Through CI-11a's `runKit` on the final tree, on each Node line, S0 to S4 pass:
    - S1 finds no relative import leaving `test/` or the example's directory, no deep import and no unexported name;
    - S2's probe finds no package loaded but `evals`, `contracts` and `testkit`.
  - krn-221's details read `evals` `blocked`, with S0 to S4 passed, S6 not-run and a digest-bound plan, and its findings name no `evals` stage. The check is never failed, and it is not-run `kit-not-run` while any part reads other than passed (`standalone.mjs:613–619`).
  - With one of the adopter's checks broken, `s2.bare-loop` fails.

  (REQ-ARCH-1501, REQ-EVAL-501) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T92 AC4 (moved), its S2 clause: the adopter (deliverable 2).
  - The adopter runs the runner on the bare loop through T92's fakes and the part's public exports, with no kernel, composer or reference agent loaded.
  - Its run fails unless all of these hold: the trials, one recorded outcome per trial and scorer, the seal, the separate scoring runs, the recomputed aggregate and the identity closure.
  - It imports only `@heniochos/*` entries, `node:` built-ins, T92's `runner-support.ts` and the kit's fixtures, and the ADR lists each relative import.

  (REQ-ARCH-1501, REQ-EVAL-501) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T92 AC4 (moved), "the adoption example runs in CI" (deliverable 3).
  - R9 runs `examples/evals/score.ts`, which runs `examples/evals/local-task.ts`, against the bare loop. `dx-150.example-index`'s details read `evals` `pass`, with no `r9.*` finding on its row, and arch-901 reads `evals` `pass` with no `adopter-loads-*` code.
  - The row's `packages` stay `contracts;evals` and equal the imports R9 reads over both files. S1 in the kit's `runKit` finds nothing in the example's closure.
  - The example imports no kernel, composer, server, `testkit`, `keystore` or `node:` module. It keys each task through its custody stand-in, and builds and checks its identity closure.
  - The example's run throws unless each of deliverable 3's conditions holds, and the ADR lists each condition.
  - In `examples/index.csv`, only the `evals` row's `status` changes.

  (REQ-ARCH-1501, REQ-EVAL-501) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T92 AC4 (moved), its docs clause (deliverable 4).
  - `packages/evals/README.md` names the part's surface, each `evals` name an export in the API report. It shows `test/adopter.ts` as it is, and names both example files. Its snippet runs against the kit's fixtures.
  - Every claim names its evidence layer, none above what its evidence reached and none above `fixture-verified`. The owed legs are named.
  - The page names the identity record "the identity closure", carries the neutral phrase, and passes `arch-109.glossary-lint` and `scanPublishedText`.
  - With the adoption section or the claims removed, or a claim's layer raised, the docs test fails.

  (REQ-ARCH-1501, REQ-EVAL-501) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T92 AC5 (moved), its rows for the parts of REQ-ARCH-1501 and REQ-EVAL-501 that AC1 to AC4 hold. These are a record of owed closures, closed only by the leg tickets' evidence (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1 on all cases):
  - REQ-ARCH-1501's part on LV-01, through S6's `lv01.` scenarios under the leg's hook;
  - REQ-EVAL-501's part on T101's composed run, where the run's identity closure passes `checkIdentityClosure`, since `IDENTITY_CASES` cannot run over the hook's `KitContext` (deliverable 1, S6).

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. A `DEFERRALS.md` row is opened at close, beside D-T92-1. T101's contract names no S6 hook, so the row carries it, as D-T50-1 does for `lv08.*`: its how-to-verify states that T101's hook runs the kit's S6 over the composed run's `KitContext`, with the sandboxed verifier as its `scorer`, and that S6 passes in a live mode. The ADR names, for T101, the one bare-loop run each `lv01.` scenario makes over the context's `model`. *(agentic · layer: engineered)*
- [ ] AC6 — D-T86-2's and D-T92-4's closes (deliverable 5).
  - Each row's dated note names each part of its "how to verify" with its evidence.
  - A row flips to `DONE` only on a `date -u +%F` later than every date it holds and its opening. Otherwise the note reads "met, not flipped", for the coordinator.
  - No row is deleted, and D-T91-5 is not touched.

  *(agentic · layer: engineered)*
- [ ] AC7 — The seam (deliverable 6).
  - A `git diff` against 5c9ab0b, T92's close, shows no change:
    - under `packages/evals/src/`, `packages/contracts/` or `packages/testkit/`;
    - to `packages/evals/package.json`, an API report, `api/policy.json`, `package-graph.csv` or `pnpm-lock.yaml`;
    - to `tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs` or `tooling/graph/examples.mjs`;
    - to the four bounds, `tooling/registry/kind-fields.json`, the generated kind table or a committed schema.
  - In `examples/index.csv`, the diff shows a change to the `evals` row's `status` only.
  - T86's, T91's and T92's package tests pass, with changes only to the imports and run-time reads deliverable 6 allows, which the run ledger lists. No package version moves.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The ADR (the next free number after ADR-291).
  - It notes that T92's contract held these items, and that they land here by the coordinator's ruling 1 for T92 of 2026-11-28 (`2026-11-28-T92-ruling-1.txt`, SHA256 `68b20db111e0ff6eaa57f783fe79a8a49601b5725fc6f414699f578b0000063d`), with the kit's construction by T92a ruling 0 (`2026-11-28-T92a-ruling-0.txt`, SHA256 `2404db8cf402bbad67d410ec265505f0e0cd83c69aca27d4a91ff15ff6725485`).
  - It records:
    - the kit's construction, `createLocalTaskRunner`, and `evals.measurement.construction`, which keeps T86's refusals;
    - `required`, and `policy` with its reason, for REC.2;
    - S3's lists, all four wired by T92;
    - S4:
      - each key with its case and its ignore-key test;
      - `runner`'s refused-value case;
      - the `re-run` policy case, and why `policy` stays out of `kit.config`;
      - the reading that `RUNNER_LIMITS.replicates` takes no limit case;
    - S6:
      - its `lv01.` scenarios and how each reads the `KitContext`, for T101;
      - why no case list is mapped;
      - why the kit states no `backend`;
    - the adopter's fakes, and each relative import it keeps, for T118 and T119;
    - the example:
      - its engine, custody stand-in, store, wake, `open` and verifier placement;
      - why it is run from `score.ts`;
      - what R9, `dx-150`, krn-221's plan and arch-901 read for `evals`;
    - the docs page's claim and name rules;
    - the split of REQ-ARCH-1501 and REQ-EVAL-501. T92's parts are the runner and the identity closure. This ticket's are their standalone adoption: the kit, the adopter, the example and the docs page;
    - D-T86-2's and D-T92-4's closes, or their "met, not flipped" notes;
    - the kit child's time and krn-221's (AC9).
  - Each point where the spec and E4 are silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with krn-221 reading `evals` as AC1 states, and `dx-150` and arch-901 reading `evals` `pass`;
  - `pnpm api` drift and semver, with no change;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  On each Node line, the run ledger and the PR body record the `evals` kit child's time through `runKit` and krn-221's time, each with its command's start and end loads. No cap or bound moves, and any ADR-267 trigger that fires is recorded. The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T92 with AC4 and AC5's rows (T92 ruling 1, "MOVES TO T92a" and seam item 3; D-T92-4). The manifest's generated index keeps both at T92 (Notes). This ticket stamps both as parts, each naming the part T92 holds: T92's are the `local-task` runner and the identity closure, and this ticket's are their standalone adoption: the full kit, its adopter, the adoption example and the docs page.

REQ-ARCH-1501
REQ-EVAL-501

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: `evals` is standalone-required, with its kit, its docs page and an adoption with no kernel, which S2's probe, arch-901 and R9 hold; the example imports only `contracts` and `evals`; factories are `createX(config, deps)`;
- **one ledger identity**: the adopter and the example score every trial in a run separate from its sealed subject, and the aggregate comes from the stored score records, where a not-scorable trial is missing data, never zero;
- **enforced safety by default**: the example keys each task from its first write and refuses a write to a sealed subject run;
- **live-first acceptance**: no LV-01, LV-09 or LV-11 cell is claimed from fixtures; S6 reads not-run until the leg's hook runs it over the leg's own seams; the closures are owed (AC5);
- **confidentiality**: the docs page is a published product surface, so it uses only the neutral phrase (Q-61);
- **secrets**: no key material or credential in any fixture, page or example;
- **reserved strings**: the part, kind, schema and reason names exactly as registered, `heniochos/evals/identity-closure@1` and `outcome.not-scorable-reason@1` among them;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC8), with no shared-decision id. SD-163 is T92's, and ADR-291 covers the runner and the identity closure. This ADR's consumers are:
  - T101 and T121, which supply S6's live hook and run the leg rows;
  - T106 and T121, which run CI-11a;
  - T118, which adopts `evals` from packed tarballs on LV-09;
  - T119, which runs LV-13 and the page's snippet;
  - T94 and T100, which bind for real what the example binds by hand (D-T92-3);
  - DOC.3, which takes the package README;
  - REC.2, for the readings marked in the ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3);
  - SD-015 (T16); SD-045 (T8); SD-047 (T18); SD-048 (T19);
  - SD-159, SD-160 (T86); SD-161, SD-162 (T91); SD-163 (T92).
- **Kit:** the full `evals` kit (S0–S4, S6 bound to LV-01), its docs page and the full adoption example are this ticket's, moved from T92.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps both ids at T92. This ticket lists both, so the validator's two `reqindex` warnings fall on this file. T92's file has none, since the index assigns all its ids to T92.
- **What the checks read once this lands.**
  - krn-221 reads `evals` `blocked`, and only because S6 reads `live-leg-not-run`: S0 to S4 pass, `summary.required` includes S6 (`conformance.ts:92`), and the plan has a digest (`standalone.mjs:463–491`).
  - The check stays not-run `kit-not-run` while other parts read blocked, as `ledger`, `model`, `sandbox` and `keystore` do.
  - arch-901 and R9 read `evals` `pass`.
  - Until this lands, krn-221 reads `evals` blocked, `plan-not-kernel-free` (`docs/build/pr/T92.md`, "Readings for `evals`").
- **The construction** is the runner, by T92a ruling 0, point 1. The alternative, keeping `createMeasurement`, was rejected. T86's three refusals keep their checks in `evals.measurement.construction`.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 5c9ab0b;
  - ADR-291's names: `createLocalTaskRunner`, `LocalTaskConfig`, `LocalTaskDeps`, `LocalTaskReport`, `trialId`, `identityClosure` and `checkIdentityClosure`; `RUNNER_CASES`, `IDENTITY_CASES` and `runner-support.ts`'s exports;
  - E4 §3.2's title, and E4:560 and :565.
- **Hints from earlier gates** (not requirements):
  - A kit imports its own package by name, so `typecheck` builds the package first. A new export the kit uses fails S1 until `pnpm api` has run (chain notes, T19). This ticket adds no export.
  - The kit's child holds only the transpiled files under the kit's directory, and resolves only `@heniochos/*` entries to the build (`example-run.mjs:99–126`, :248–249; `standalone.mjs:402–452`). A kit's fixtures are TypeScript data modules (T20; ADR-102).
  - S2's traps watch the whole construction. A collaborator read from a member of an injected object is a `context-object` lookup (`adoption.ts:10`). T92's factory binds nothing while it runs (`runner.ts:264`; ruling 2 for T92).
  - S3 takes a refusal only with a non-empty path (`kit.ts:201–213`). `validateConfig` and `requireSeams` give `["config", …]` and `["deps", <seam>]` (`packages/contracts/src/factory.ts:49–84`).
  - The example compiles under `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` and `types: []` (`example-run.mjs:25–36`), and runs in a child capped at 60 s (:91).
  - `runner-support.ts` builds its store and placements on testkit's `createFakeLedger` and `createFakeExec` (:43). The example may not import `testkit`, so it hand-rolls both, which is most of its size.
  - The glossary lint blanks code spans. Among its rules (`lint.mjs:34–147`):
    - a bare T1 to T10 or H1 to H8 (:106–111);
    - "arm", "artefact", "trace store", "thread", "eval harness" or "benchmark harness", "instrument level", "Lab" and "planning ledger";
    - a bare "agent", "session", "runtime", "envelope" or "manifest". For "agent", only "agent definition", "reference agent", "coding agent" and `AGENTS.md` are allowed.

    It reads `package.json`'s description too. `scanPublishedText` refuses a contact form, such as a bare `@name`, provenance wording and a trademark claim (`project-licence.mjs:20–31`).
  - R9's planned-row case already holds `evals` planned by its own override (`tooling/test/examples.test.mjs:134–152`), so no separate first commit is needed, unlike T86's and T88's.
  - **Host safety and disk** (chain notes, T61 and T69; T89's host-safety incident):
    - name binaries by absolute path, and check `pwd` inside the worktree;
    - never use `npx`, a package-manager exec, or `cd` in an env script;
    - never use `..` in a redirect target;
    - a final gate wants at least about 12 GiB free.
  - krn-221 took 55.5 s and 56.6 s on the two Node lines in T92's gate, and the `evals` kit file 786 and 751 ms (`docs/build/pr/T92.md`, "Durations").
- **Size.** This contract's figures give about 1,250 to 1,600 changed lines raw, with a centre near 1,400.
  - The plan check said about 750.
  - T92 landed about 76% over its own plan check, at about 2,398 against about 1,360 (`docs/build/pr/T92.md` § Size). The same overrun on 750 gives about 1,320.
  - By file:
    - `test/kit.ts` grows by about 170: the runner's construction and deps, `knobsFor(make)` with six or seven cases, the `lv01.` scenario and `evals.measurement.construction`;
    - `test/kit.test.ts` is about 140;
    - `test/adopter.ts` is about 100;
    - the README is about 330, with its copy of the adopter;
    - `test/docs.test.ts` is about 170;
    - `examples/evals/local-task.ts`, with `score.ts`'s change, is about 450 to 550. It is a hand-rolled engine, custody stand-in, sealing store, wake, scoring-run opener and verifier placement, without `testkit`. `runner-support.ts` is 398 lines with `testkit`'s fake ledger and exec.
  - Recent tickets ran 17–90% over their plan checks: T92 about 76%, T91 about 72%, T89a about 17%, T89 about 59%, T88 about 54%, T86 about 89% and T85a about 87%. T81a's kit, kit test, adopter, README and docs test came to about 1,058 lines, with no example (`docs/build/pr/T81a.md` § Size).

  Read at 1.75 times, this budget is about 1,575, which covers the centre. If this ticket's own plan check sizes it raw over about 1,575, the worker returns the per-deliverable breakdown and the coordinator rules on the cut. The cuts, in order:
  - **First, deliverable 3's `local-task.ts`, about 450 to 550.** `score.ts` and its row stay as T86 left them, and the docs page names `score.ts` and `test/adopter.ts` alone. A ruling that cuts it also restates AC3, AC4's example clause and deliverable 5's D-T86-2 example item, which stays owed, so that D-T86-2 and D-T92-4 take notes and neither flips.
  - **No second cut is proposed.** Each remaining item is one that D-T86-2's "how to verify" or AC4 names, so a further overrun returns to the coordinator.
- **Why this is an insert.**
  - T92's plan check sized T92 at about 2,100 changed lines raw, against 1,100 read at 1.75 times (about 1,925).
  - It proposed this cut, which left T92 about 1,360. The coordinator ruled it over the alternative (keep the kit, about 1,700), because recent tickets ran 17–90% over their plan checks (T92 ruling 1). T92 landed at about 2,398.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
