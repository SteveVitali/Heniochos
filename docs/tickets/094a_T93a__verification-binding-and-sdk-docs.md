# T93a — The coding definition's verification binding and its `sdk` docs section

- **Sequence:** 94a of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T93
- **Run:** `implement-spec spec=docs/tickets/094a_T93a__verification-binding-and-sdk-docs.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 650 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,140, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the half of T93 that sits behind the consumer seam. The coordinator split T93 there on 2026-11-28, after T93's plan check sized the whole ticket at about 1,395 changed lines raw (about 2,230 with its 60% margin) against its 650-line budget read at 1.75 times (about 1,140).

T93 landed at 17f9720 (PR #117; about 1,103 lines). It holds:
- the `sdk` package and its edges;
- the default coding definition as data (`referenceCodingDefinition`), with its `RunSettings`, its values, its debt records AD-U2-01 to AD-U2-03 and the overlays A1 and A3;
- zero spawns, and the sandbox on with no automated reviewer.

ADR-293 decision 12 names the seam. This ticket:
- binds the published definition's verification: the run's task contract from the definition's `verify.stopOn`, its `tests-pass` component and its strategy's resolved `maxRounds`, with the test command's configuration outside the plan digest and U2:154's policies as data. So the task and the strategy agree by construction, and a missing or differing test command is refused;
- pairs the contract with its validator through verify's own constructor when the definition is compiled, so a definition missing its required verification is refused before any run;
- adds the conversation definition, which binds no verification, and shows the two labels apart on a run's record;
- creates `packages/sdk/README.md` with the default definition's section, its values and its debt records, and its test;
- writes its ADR.

Each item moved here is cited from T93's contract, as `T93 deliverable n (moved)` or `T93 ACn (moved)`, and never restated. This ticket changes no export ADR-293 decision 12 names, no value of T93's definition, and nothing in any part's `src` (deliverable 5).

This ticket was inserted at run time after T93. The lines cited below are at 17f9720, T93's close. T93 changed `packages/sdk/`, `tooling/test/composition-census.test.mjs`, the lockfile and its records, and no part's source or other tooling file between 53ef962 and 17f9720. The worker re-confirms every file, symbol and line against that tree, and every T93 name against ADR-293 and T93's landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T93's plan check, `docs/planning/work/BUILD/inserts/T93a/T93-plan-check.md`, SHA256 `6ddf2101559e76f4801026e91bf871d638b34be0ae43929efb2f02fcc4969951`: its D2, AC2 and D5 rows, its proposed cut and its four readings;
  - the coordinator's ruling 1 for T93, `docs/planning/work/_coordinator/2026-11-28-T93-ruling-1.txt`, SHA256 `53fa741423cc01a5ed9545e73151b2960fefaa9bc9f7bf44b6b234caa4b73944`: "T93 KEEPS", "MOVES TO T93a", "YOUR READINGS" and "THE SEAM";
  - the coordinator's ruling 0 for T93a, `docs/planning/work/_coordinator/2026-11-28-T93a-ruling-0.txt`, SHA256 `db00da161e8a84a0c688badb14b8101ff23650aa57c72307f1de59ad45b67a33`:
    - the refusal at compile (point 1);
    - the conversation definition (point 2);
    - the stop rule's edges (point 4);
  - the coordinator's ruling 1 for T93a, `docs/planning/work/_coordinator/2026-11-28-T93a-ruling-1.txt`, SHA256 `4920b8c8920cf9075be7ff637cf45630d65c9f116156d09a755437e3392d71c0`:
    - the re-pin to 17f9720;
    - U2:154's policies as data;
    - the dropped admission run;
    - the size.
- **T93's contract** ([`094_T93__default-coding-definition-data.md`](094_T93__default-coding-definition-data.md)), with its dated notes:
  - deliverables 2 and 5, AC2, AC5, and AC6's row for REQ-DX-303;
  - for the boundary only: deliverables 1, 3 and 4, AC1, AC3, AC4, AC7, AC6's other rows, and its 2026-11-27 note (T90a: `verifyRetry` around `toolLoop`, both declaring `any`).
- **What T93 landed** (at 17f9720):
  - **ADR-293** (`docs/adr/ADR-293-the-default-coding-definition-as-data-in-sdk-its-values-debt-records-overlays-and-safety-defaults.md`):
    - decision 1: the data lives under `src/defaults/`, and `src/index.ts` only re-exports;
    - decision 2: the edges;
    - decision 3: the definition and its components;
    - decision 5: the plan compiles unidentified until T94 binds the implementation digests;
    - decisions 7 and 9: the overlays, A2, and the test argv;
    - decision 10: the census readings;
    - decision 12 (:48–53): the seam. This ticket builds on `referenceCodingDefinition` (with the definition's `strategy` and `verify.stopOn`), the `tests-pass` component in `CODING_COMPONENTS` (its kind, version and placement), `CODING_VALUES.repair.maxRounds` and `ABLATE_VALIDATOR.verify`, and changes none of them.
  - **The package,** `packages/sdk/`:
    - `package.json` (:31–59): `@heniochos/sdk` 0.1.0, `private`. It has twelve peers, each also a `workspace:*` dev edge, plus `testkit`. It has no `kernel` and no `ledger` edge;
    - `src/defaults/coding.ts`:
      - `CODING_DEFINITION` (:38) and `DECLARATION_VERSION` (:43);
      - `strategyComponent` (:80–89);
      - `CODING_COMPONENTS` (:97–159), whose `tests-pass` component is `TEST_COMMAND_KIND` at `DECLARATION_VERSION` and `sandboxed-exec` (:152–158);
      - `CodingDefinition` (:166–176) and `referenceCodingDefinition` (:184–213), with its strategy binding (:192) and `verify.stopOn: ["tests-pass"]` (:193);
    - `src/defaults/values.ts`: `freeze` and `digestOf` (:21–29), and `CODING_VALUES`, whose `repair.maxRounds` is `verifyRetry`'s default (:49–58);
    - `src/defaults/overlays.ts`: `ABLATE_VALIDATOR` (:32–42), with `verify: { stopOn: [] }` (:41);
    - `src/defaults/debt.ts`: `CODING_DEBT`, `valuePaths` and `valueAt`;
    - `src/index.ts` (:9–38), re-exports only, and `api/index.api.json` and `api/policy.json`;
    - `test/definition.test.ts`: the compile helper over `toPlan` with budget's resolver (:57–61), `withOverlay` (:63–66), and the overlay case (:255–296), which holds A1, A3 and the base at three distinct digests; `test/safety.test.ts`.

    There is no `README.md`, no docs test and no `test/no-network.ts`.
  - **The records:**
    - `docs/build/pr/T93.md`;
    - `docs/build/runs/T93.md`;
    - the chain notes' T93 section;
    - `DEFERRALS.md`:
      - D-T93-1, the LV-01 legs of REQ-DX-305 and -307 (:493);
      - D-T93-2, LV-03 (:494);
      - D-T93-3, the items moved here, opened 2026-11-28 (:495);
      - D-T93-4, A2 (:496);
      - D-T93-5, the REC.2 readings (:497).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, §12.1's part table and its Appendix A index row:
  - [§12.1](../2_canonical_spec.md#s12-1): [REQ-DX-303](../2_canonical_spec.md#req-req-dx-303), this ticket's whole, and [REQ-DX-305](../2_canonical_spec.md#req-req-dx-305), this ticket's docs part;
  - for the boundary only:
    - REQ-DX-307 and REQ-POS-508, T93's;
    - REQ-DX-304, the A3 overlay as a compound treatment (C1);
    - REQ-DX-110, REQ-DX-330 and REQ-KRN-231, T94's (`sdk` adds no mechanism; the census and plan digests);
    - REQ-KRN-224, the composition census, T26's;
    - REQ-ARCH-109, the glossary lint, T5's; REQ-PLAT-600, the published-text scan, T16's.
- **Spec sections:** [§12.1](../2_canonical_spec.md#s12-1), the text above its table ("Defaults": the product defaults live in the reference agent and `sdk`); [§12.6](../2_canonical_spec.md#s12-6), the text above its table (`sdk` is a composition of re-exports; any hook it needs becomes a typed public seam).
- **Design anchors** (`docs/design/U2_reference_agent_cli.md`; re-confirm at build time):
  - the rows' anchors U2:725 and :727;
  - U2 §3.2 (U2:150–182): the binding list (:152); the completion contract (:154); the A3 overlay (:156); the profile table (:158–170); `resolveEnvelope` (:172); the debt records (:174–179) and their fields (:181).
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T85a, T89a, T90a, T90b and T92a.
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (at 17f9720):
  - `verify`:
    - `src/gate.ts`:
      - `CompletionGateConfig` and `CompletionGateDeps` (:78–105);
      - `createCompletionGate` (:136–297): `requireSeams` for `run` and `snapshot` (:146); the task bound or refused `task_invalid` (:147–158); the required requirement paired with its validator, reading only the validator's `binding`, `validator_missing` at `["deps", "validator"]` (:178–188); then `checkValidator` (:189–192). Up to its return (:298), construction checks and defines its methods, and calls no seam;
      - the unverified allow, `{ required: false, status: "not-run" }` (:314–321); the verified allow, `{ required: true, status: "passed" }` (:371–377); the round rule (:379–389); and the block's reason, `verification_failed` for a refuted verdict, else `verification_unavailable` (:390–391);
    - `src/verdict.ts`: `handlingOf` (:91–101). A refuted verdict takes `onFail`, and any other takes `validator.onNotScorable`;
    - `src/contract.ts`: `bindTaskContract` (:123–174), its contract fields (:52–66) and requirement fields (:68–90), and one required predicate at C0 (:158–166);
    - `src/record.ts`: `checkValidator` (:93–138), with `oracle_mismatch` at `["oracle"]` (:126–133) and `policy_conflict` at `["policy"]` (:134–136);
    - `src/test-command.ts`: `TEST_COMMAND_KIND` (:86), `TestCommandConfig` (:96–119), its schema (:170–195), and `createTestCommand`, whose binding's `configDigest` is the digest of the validated configuration (:252–275, the binding at :265–271);
    - `src/assembly.ts`: `validatorsFromAssembly` (:10–12); `src/index.ts`: the exports;
    - `README.md` and `test/docs.test.ts` (:13–141), the docs page's model.
  - `contracts`:
    - `src/harness/rules.ts`: `repairRounds` (:26–27) and `checkTaskContract` (:30–103), with `required_empty` (:48–56) and the `stopOn` binder rules (:73–101);
    - `src/factory.ts`: `requireSeams` (:48–63) and `validateConfig` (:65–83);
    - `schemas/terminal-outcome.1.json` (:42–95): `completed`'s `verification`, where `required: true` admits only `passed`. No `turn*` schema carries a verification member.
  - `strategies`:
    - `src/verify-retry.ts`: `VERIFY_RETRY_ID` (:26), `TASK_VALIDATORS` (:29), the `maxRounds` knob, 1 to 64 with default 3 (:48–57), `requires.validators` (:90), the repair and give-up rule (:96–99), and the finish's reason `submitted` (:101–102);
    - `src/tool-loop.ts`: `TOOL_LOOP_ID` (:15), `requires: { tools: "any" }` (:46), and the finish's reason `answered` (:62);
    - `src/catalogue.ts`: `selectStrategy`, which resolves every knob (:29–52).
  - `compose`: `src/index.ts`'s exports (`toPlan`, `createPlanBinder`, `assemble`, `PlanOverlay`); `src/bind.ts`: `BoundPlan` and `PlanBinder` (:42–62).
  - `kernel`:
    - `src/assembly.ts`: `AssemblyDeps` (:22–30) and `createKernelFromAssembly` (:61–105);
    - `src/kernel.ts`:
      - the completion gate's doc (:37–40); `CompletionFactory` (:307–322); `KernelDeps.completion` (:360–361); `decisionOf` (:606–622);
      - the strategy's requirements judged (:866–870) and refused `unsupported_requirement` (:941–949);
      - the gate built at a run's first finish (:1963–1971); `blockedWith` (:1983–1989);
      - `complete` (:1996–2093), where no gate completes `{ required: false, status: "not-run" }` (:2012–2014), and a gate that throws ends `failed/verification_unavailable` (:2020–2026, :2079–2082);
    - `src/admission.ts`: `unmetRequirement` (:124–156), whose validators rule is :149–151;
    - `test/completion.test.ts:445–461`: a strategy that declares a validator is refused `unsupported_requirement` at `["strategy", "requires", "validators"]` without the gate, and completes with it.
  - `tooling/test/`:
    - `kernel-run.mjs`:
      - `world` (:146–217), whose `run` calls `build` (:189) before `start` (:210);
      - `DECLARATION` and `BINDING` (:219–238), and `TASK` (:240–273);
      - `commandWorld` (:389–599), with its options (:389–407) and its completion factory over `validatorsFromAssembly`, whose `completion` option takes only `false` today (:544–558);
    - `coding-run.mjs`:
      - its network block (:31–48);
      - `codingWorld` (:394–593): its fixed configuration (:424); `opened`, which builds the test command over the run's gate (:445–478); and the validator filler, whose `binding` reads that command (:501–506);
      - its `commandWorld` call, with the validator, the fixed task and `completion` passed through (:540–560);
    - `verify-run.mjs`: `VALIDATOR`, whose `onNotScorable` is `retry` (:140–150), and `configOf`, with `onFail` `retry` and an `over` argument (:152–165); `requirementOf` (:168–192);
    - `kernel-acceptance.test.mjs` (:25, :34, :64–70: `tool-loop` with no gate completes) and `tools-acceptance.test.mjs` (:76–94: `verify-retry` completes `{ required: true, status: "passed" }`);
    - `strategies-command-path.test.mjs`, the smallest test over `commandWorld`.
  - `tooling/graph/gate.mjs:292–300`: plat-410 refuses a local export in any `sdk` file outside `src/defaults/` (`sdk-non-reexport`).
  - `tooling/kits/census.mjs`: `compositionCensusCheck` (:145–208). A `private` composition with no `test/census.ts` is listed in `details.pending` (:154–165).
  - The published-text rules:
    - `tooling/glossary/lint.mjs`: its rules (:34–147), over every product package's `.md` outside `test/` and `fixtures/` (:293–300);
    - `tooling/admission/project-licence.mjs`: `scanPublishedText` (:18–48; ADR-092), over every line of each package's `package.json` and `README.md`, code blocks and spans included (:85–100).
  - The docs-page models: `packages/evals/README.md` and `test/docs.test.ts` (T92a); `packages/strategies/test/docs.test.ts`.
- **`DEFERRALS.md` rows:**
  - D-T93-3, this ticket's to close (deliverable 6);
  - D-T87a-6, the composition's binding of the completion gate, which T94 owns (deliverable 6's note);
  - for the boundary only:
    - D-T93-1 (REQ-DX-305's LV-01 leg, which the page documents) and D-T93-2;
    - D-T93-4 and D-T93-5;
    - D-T90a-2 and D-T88-3.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T26, T87, T87a, T88, T90, T90a, T90b, T92a and T93, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:**
  - T22 and T26 (SD-050, SD-046: plan identity and the census; ADR-120 to ADR-123);
  - T43 (SD-075, SD-076: `default@1`);
  - T87 and T87a (SD-140; ADR-282 and ADR-283: the task contract, the test command, the gate and the kernel's binding);
  - T88 (ADR-284: `toolLoop`, `verifyRetry`, `selectStrategy`);
  - T89a (ADR-286) and T92a (ADR-292): a docs page and its test, moved from a split;
  - T90 (SD-145; ADR-287: the binder), T90a (ADR-288: K1's `any`), T90b (ADR-289: `codingWorld`);
  - T93 (SD-165; ADR-293).

## In scope — deliverables

1. **The task binding** (T93 deliverable 2 (moved), its task and strategy; T93 AC2 (moved), its first clause).
   - **Where.** All new code goes in `packages/sdk/src/defaults/`, beside T93's `coding.ts` (plat-410's `sdk-non-reexport`, `tooling/graph/gate.mjs:292–300`), and is re-exported from `src/index.ts`. Every export this ticket adds is definition data or assembly code (REQ-DX-110), and the ADR classifies each for T94's AC1.
   - **The task contract.** An exported function binds the run's `TaskContract` (`contracts` `./harness`) from three inputs:
     - the published verified definition (`referenceCodingDefinition`'s value);
     - the task's test-command configuration, a `TestCommandConfig` (`test-command.ts:96–119`);
     - the task's own fields that `bindTaskContract` checks and the definition does not fix (its id, revision and author; the instruction; the requirement's id, statement, predicate, evidence and coverage; the workspace scope; and the aggregation reference; `contract.ts:52–90`), which a composition captures (T94).

     The contract holds:
     - **one requirement,** whose `oracle` is the binding verify's `createTestCommand` derives from that configuration. Its component kind is `TEST_COMMAND_KIND`, with the configuration's version and implementation digest; `configDigest` is the configuration's digest; and `instance` is the configuration's instance (`test-command.ts:86`, :265–271). `tooling/test/verify-run.mjs:168–192` builds one the same way.
       - The configuration's `instance`, the oracle's and `binding.stopOn` are the definition's `verify.stopOn` (`coding.ts:193`).
       - The kind and version are `tests-pass`'s in `CODING_COMPONENTS` (`coding.ts:152–158`).
       - A configuration whose `instance` or `version` differs is refused `config_invalid` at its path.
       - `implDigest` is the configuration's until T94 binds the release's (ADR-293 decision 5);
     - **`acceptance`** `{ required: [that requirement's id], mode: "all", class: "verified" }`, and `binding.stopOn` naming exactly that instance (`rules.ts:42–101`);
     - **`maxRounds`** equal to the `maxRounds` that `selectStrategy` resolves over the definition's `strategy` (`coding.ts:192`; `catalogue.ts:29–52`; `verify-retry.ts:48–57`). For the published definition it equals `CODING_VALUES.repair.maxRounds` (`values.ts:54–57`), and AC1 holds the two equal. Its value 3 counts the first test and two repairs (U2:154; `repairRounds`, `rules.ts:26–27`; AD-U2-03);
     - **the policies U2:154 states:** `onFail` `retry` and `validator.onNotScorable` `block` (`verdict.ts:91–101`; `gate.ts:390–391`).
       - T93 lands neither (ADR-293 decision 12), so this ticket states them once, as data beside T93's definition, cited to U2:154.
       - The requirement's `onFail` and `onNotScorable` are those values, which `checkValidator` requires of the validator too (`record.ts:134–136`).
       - A configuration whose `onFail` or `validator.onNotScorable` differs is refused `config_invalid` at its path, since its digest is the oracle's identity (`test-command.ts:268`).
       - The tooling test's configuration carries them through an additive option (deliverable 3).

     The bound contract passes `bindTaskContract` with no issue (`contract.ts:123–174`).
   - **The test argv sits outside the plan digest** (T93 ruling 1, reading 3; ADR-293 decision 9). The configuration enters the contract's oracle identity as its digest, never a plan knob. Two configurations that differ only in `argv` give one plan digest and two contract identities.
   - **The strategy agrees by construction.**
     - `verifyRetry` declares the validator `task-contract` (`TASK_VALIDATORS`, `verify-retry.ts:29`, :90), which is the run's task contract's required validators. So it requests no validator absent from the contract (U2:154).
     - The binding takes the rounds from the strategy's resolved knob and has no rounds input of its own, so no caller can make them disagree.
   - **No test command, no task.**
     - For the verified definition, a missing test-command configuration is refused before anything is compiled (U2:154: headless `--definition coding-verified` "refuses admission when the test command is missing").
     - The refusal is typed, with a non-empty path, and its code is one the construction convention already gives (`config_invalid` or `seam_missing`; `factory.ts:48–83`), never a new one. The ADR names it.
     - A definition whose `verify.stopOn` is empty (the conversation definition, and A3's `verify`, `overlays.ts:41`) has no task to bind, and the binding refuses it the same way.

   (REQ-DX-303)
2. **Pairing at compile, and the refused variants** (T93 deliverable 2 (moved), "a definition missing its required verification refused"; T93 AC2 (moved), its second clause; T93a ruling 0, point 1).
   - **The compile.** Compiling a definition means compose's `toPlan`, `createPlanBinder(...).bind` and `assemble`, then `validatorsFromAssembly` (`verify` `assembly.ts:10–12`) and the pairing function, whose per-run factory a composition passes to `createKernelFromAssembly` (`kernel` `assembly.ts:61–105`) as `deps.completion`.
     - `sdk` has no `kernel` edge, so its package test stops at the pairing function, and the kernel half is the tooling test's (deliverable 3).
     - T90a's `commandWorld` compiles this way (`kernel-run.mjs:408–599`, its factory at :544–558).
   - **The rule.**
     - A definition whose strategy declares validators (`verifyRetry`, `verify-retry.ts:90`) compiles only with its bound task contract and a validator paired to it. Otherwise it is refused before any factory is returned and before any run starts. Verify's constructor accepts a contract that pairs no requirement (`gate.ts:301`, :314–322), and the kernel asks only that a gate be bound (`kernel.ts:866–870`), so for such a definition the pairing function itself refuses variant (f), the contract's class set to `unverified` with its required set and `stopOn` emptied, `config_invalid` at `["config", "task", "acceptance", "class"]`; unrefused, that run would complete `{ required: false, status: "not-run" }` with reason `submitted`.
     - A definition whose strategy declares none (`toolLoop`, `tool-loop.ts:46`: the conversation definition and the A3 overlay) binds no completion gate.
   - **The mechanism.**
     - `sdk` adds no mechanism (REQ-DX-110), so the pairing check is verify's own constructor. An exported assembly function of `sdk` constructs `createCompletionGate` once, before it returns the kernel's factory. It does so over the bound contract and `validatorsFromAssembly(assembly)[0]`, for the bound plan's run (`BoundPlan.run`, compose `bind.ts:42–43`), with the caller's `snapshot` seam.
     - The constructor checks its seams' presence, binds the contract and pairs the required requirement with its validator. It calls no seam (`gate.ts:136–297`).
     - The factory the kernel takes builds each run's gate from the same contract and validator, adding the run's head reader (`kernel.ts:307–322`, :1963–1971).
     - The pairing function takes the gate's `snapshot`, `history`, `clock` and `limits` from its caller. The validator's own deps stay the composition's (T94; D-T87a-6), and the ADR lists them.
     - Its type is structural over `contracts` and `verify` types, so `sdk`'s `src` imports nothing from `kernel`.
   - **The validator's binding at compile.**
     - The constructor reads only the validator's `binding` (`gate.ts:180`, :189).
     - Verify's test command's binding is a function of its configuration (`test-command.ts:252–271`). But `createTestCommand` checks every seam before it derives that binding (`test-command.ts:254–263`), and its other deps are the run's (D-T87a-6), so a composition's validator filler must answer `binding` before any run opens, and deliverable 1 computes the oracle from the configuration as `verify-run.mjs:172–180` does, with no stand-in seam in `src`; AC1 holds it equal to the binding `createTestCommand` derives.
     - `codingWorld`'s filler reads it from the command it builds in `opened` (`coding-run.mjs:445–478`, :501–506). That throws a `TypeError` at compile.
     - Deliverable 3 adds an option, absent by default, under which that `binding` is the one `createTestCommand` derives from the world's configuration before the run opens. The ADR records this for T94.
   - **Never lazily.** A gate built only inside the kernel's factory turns each refused variant into a run that starts, calls the model and ends `failed/verification_unavailable` (errorClass `gate_threw`) at its first finish (`kernel.ts:2020–2026`, :2079–2082). That is not a refusal (T93a ruling 0, point 1).
   - **The variants.** Each is derived from the published verified definition by one change:
     - **(a)** the `tests-pass` component removed, the task unchanged: verify's `RefusedError`, `validator_missing` at `["deps", "validator"]` (`gate.ts:178–188`);
     - **(b)** a validator that is not the contract's exact oracle (another configuration digest, version or implementation digest): `oracle_mismatch` at `["oracle"]` (`record.ts:126–133`), thrown by the constructor (`gate.ts:189–192`);
     - **(c)** the contract's required set emptied, its class still `verified`: `task_invalid` at `["config", "task", "acceptance", "required"]`, from `verify/required_empty` (`rules.ts:48–56`; `gate.ts:147–158`);
     - **(d)** no test-command configuration: deliverable 1's refusal;
     - **(e)** the completion gate unbound under `verifyRetry`: the kernel's own refusal at the run's admission, `refused` with `unsupported_requirement` at `["strategy", "requires", "validators"]` (`admission.ts:149–151`; `kernel.ts:941–949`), before any model call. The kernel's own test holds it (`packages/kernel/test/completion.test.ts:445–461`), and this ticket cites that test and adds none.

     Each refusal is typed with a non-empty path, and none is a new code.
   - **Not refused.** The A3 overlay removes `tests-pass`, sets `verify.stopOn` to `[]` and rebinds control to `toolLoop`, as one declared compound treatment (U2:156; ADR-293 decision 7; REQ-DX-304 is C1). It compiles with no gate, as the conversation definition does.

   (REQ-DX-303)
3. **The conversation definition and the labels** (T93 deliverable 2 (moved), "unverified conversation labelled apart from verified work"; T93 AC2 (moved), its third clause, with the tooling run test over `commandWorld`; T93a ruling 0, point 2).
   - **The conversation definition** is data in `src/defaults/`, over T93's definition (U2:154: the onboarding "presents an explicitly unverified conversation definition").
     - It keeps T93's `RunSettings` and every component except `tests-pass` and `control`, which it rebinds to `toolLoop` through T93's `strategyComponent` (`coding.ts:80–89`), as A3 does (`overlays.ts:36`), since the kernel refuses a strategy binding that is not its strategy slot's filler (`kernel.ts:425–439`, :928–936). Its strategy binding is `toolLoop` (`tool-loop.ts:15`), and its `verify.stopOn` is `[]`. It binds no task contract and no completion gate.
     - It has its own name and version, distinct from A3 by identity; its plan digest may equal A3's. The ADR records whether it does and, if equal, why that is sound: the label is the terminal's `verification`, not the digest. T94's census and digest checks read it (T94 AC5).
   - **The labels** are the `completed` terminal's `verification` member (`terminal-outcome.1.json:42–95`):
     - **verified:** a run of the verified definition completes only on a demonstrated pass, `{ required: true, status: "passed" }`, with reason `submitted` (`gate.ts:371–377`; `kernel.ts:606–622`; `verify-retry.ts:101–102`). Its `verify.requirement.verdict` and `verify.task.verdict` are committed first. A failing or unavailable verification ends `failed/verification_failed` or `failed/verification_unavailable`, never `completed` (`kernel.ts:1983–1989`);
     - **unverified:** a run of the conversation definition completes `{ required: false, status: "not-run" }`, with reason `answered` (`kernel.ts:2012–2014`; `tool-loop.ts:62`), and no verification verdict on its record;
     - the schema admits `required: true` only with `passed`, so no unverified run can carry the verified label. The model's text is the result's content, never the label (U2:154);
     - the label is the run's: at C0 a turn close carries no verification member, and every completion of a verified run passes the gate (`kernel.ts:37–40`).
   - **The tooling run test** is in `tooling/test/`, over the built packages, through T90a's `commandWorld` and T90b's `codingWorld`, which extends it (`coding-run.mjs:394–593`).
     - It adds options to them, each absent by default and keeping today's behaviour, as T90b added (ADR-289). The run ledger lists each. The likely ones are:
       - `commandWorld`'s `completion`, which takes only `false` today (`kernel-run.mjs:544–558`; passed through at `coding-run.mjs:559`), so that it can take the caller's factory over what the default factory binds (the world's reader as `history`, and its clock);
       - `codingWorld`'s fixed configuration (:424), so that it can carry U2:154's policies;
       - its validator's binding (:501–506), so that it is answered before the run opens.
     - The existing tests over both harnesses pass unchanged.
     - Every root and working directory is under the test's own temporary root, and its process dials nothing (`coding-run.mjs:31–48`).

     Its runs:
     - **The verified run.** It uses the verified definition's strategy binding and the contract deliverable 1 binds over the world's configuration, with verify's real test command in the validator slot (`coding-run.mjs:548`). The run's `deps.completion` is deliverable 2's pairing function. The test fails, the file is edited and the test passes. The run completes `{ required: true, status: "passed" }`, reason `submitted`, with one `verify.task.verdict` per round, the last an allow.
     - **The conversation run.** It uses the conversation definition's binding with no gate (`completion: false`). The run completes `{ required: false, status: "not-run" }`, reason `answered`, with no `verify.*` record.
     - **The rounds run, the agreement's consequence.** Under the verified binding, with a test that never passes, the run ends `failed/verification_failed` after exactly `maxRounds` task verdicts: the gate's block (`gate.ts:379–391`). With the contract's rounds one above the strategy's, the same run ends `failed/strategy_gave_up` instead (`verify-retry.ts:96–99`; chain notes, T88). So the case fails if the binding stops taking the rounds from the strategy.

   (REQ-DX-303)
4. **The `sdk` docs section** (T93 deliverable 5 (moved); T93 AC5 (moved)).
   - **The page.** `packages/sdk/README.md` is `sdk`'s docs page, which T94 completes (T94 deliverable 6). T93 wrote none, so this ticket creates it with:
     - the package's title, and a short scope paragraph stating only what has landed;
     - the neutral phrase, "This package contains no third-party proprietary material.", as `verify`'s and `evals`' pages carry it;
     - the section for the default coding definition;
     - the claims.
   - **What the section covers:**
     - the components U2:152 binds, by the kinds `CODING_COMPONENTS` names (ADR-293 decision 3);
     - `RunSettings`: the `default@1` execution envelope and the other profile fields of U2:158–170, each value as `CODING_VALUES` holds it, with the part it comes from. `minSavingsTokens` 1024 and `stateBlockBudgetTokens` 4096 are named as U2's own provisional values (U2:169; ADR-293 decision 4);
     - the debt records AD-U2-01 to AD-U2-03 (`CODING_DEBT`; U2:176–178), each with its assumption, its re-check owner and readout, its calibration obligation and U2:181's fields. Publishing a hypothesis does not meet its observation obligation (U2:181);
     - zero spawns, the sandbox on with a non-empty command policy, and no automated reviewer at C0 (ADR-293 decision 8);
     - the overlays A1 and A3, and that A2 does not ship at C0 (ADR-293 decision 7);
     - the verification binding (deliverables 1 and 2): the contract from `verify.stopOn`, `tests-pass` and the strategy's rounds, U2:154's policies, the test command outside the plan digest, and the refusals;
     - the conversation definition and the two labels (deliverable 3).
   - **Values come from the data.** The section shows the values in tables. The docs test reads every value, debt record and component from `sdk`'s exports, and fails if one is missing from the section. So the page cannot omit a value the data holds, and the test pins no literal (BM-TEST-01).
   - **The snippet compiles the definition.** One module under `test/` (for example `test/compile.snippet.ts`) is shown in the section as it is.
     - It compiles the published definition through compose's `toPlan`, with budget's resolver as T93's tests inject it (`test/definition.test.ts:57–61`), to its plan and digest.
     - It binds the definition's verification task through deliverable 1, over a stand-in test-command configuration.
     - It imports `@heniochos/*` entries only.
     - The docs test runs it, and checks that its digest equals `toPlan` over `sdk`'s exported definition, computed in the test, and that its task passes `bindTaskContract`.
   - **Claims.** A claims table, as `verify`'s page has ("Claims and their evidence layers"):
     - every claim names its evidence layer in BM-STATUS-01's words, none above `fixture-verified`;
     - the owed legs are named: REQ-DX-303, -305 and -307 on LV-01 (T101, then T121), and REQ-POS-508 on LV-03 (T102, then T121).
   - **Product prose.** The page is a published product surface:
     - it passes `arch-109.glossary-lint` (`lint.mjs:34–147`, :293–300) and `scanPublishedText` (`project-licence.mjs:18–48`, :85–100; ADR-092), which reads every line, code blocks and spans included;
     - it holds none of the phrases the sibling docs tests refuse.
   - **The docs test,** `packages/sdk/test/docs.test.ts`, follows `verify`'s (`packages/verify/test/docs.test.ts:13–141`). It checks that:
     - each name the section gives is in a code span and is an export in `sdk`'s API report;
     - every value, debt record and component of the data appears in the section;
     - the section's snippet equals its module, and runs as stated;
     - each claim names one of BM-STATUS-01's first two layer words, and the claims name the owed legs;
     - the page holds the neutral phrase and none of the refused phrases.

     With the section or the claims removed, a value dropped from the section, or a claim's layer raised, the docs test fails.

   (REQ-DX-305, its docs part)
5. **The seam with T93, and the stop rule** (T93 ruling 1, "THE SEAM"; ADR-293 decision 12).
   - **T93 owns:**
     - the `sdk` package and its edges;
     - deliverable 1: the definition as data, its `RunSettings`, the debt records and the overlays A1 and A3;
     - deliverables 3 and 4;
     - AC1, AC3, AC4, AC7, AC6's rows for REQ-DX-305, REQ-DX-307 and REQ-POS-508 (D-T93-1, D-T93-2), and the census invariant case.
   - **This ticket adds:**
     - deliverables 1 to 4's exports, tests and page;
     - deliverable 3's additive harness options;
     - the ADR;
     - the records.
   - **It changes none of these:**
     - any export ADR-293 decision 12 names, any value, debt record, component, overlay or plan binding of T93's definition, or any assertion of T93's tests. The verified definition's plan digest is the same before and after this ticket;
     - `packages/sdk/package.json`, except its `version` as the semver gate sizes it: no dependency, no peer range, and `private` kept;
     - anything under `packages/contracts/`, `compose/`, `kernel/`, `verify/`, `strategies/`, `budget/` or `testkit/`;
     - a kind, `tooling/registry/kind-fields.json`, the generated kind table, a committed schema, `package-graph.csv` or `pnpm-lock.yaml`;
     - `packages/sdk/test/census.ts`, which is T94's, or `tooling/kits/census.mjs`;
     - `tooling/test/kernel-run.mjs` or `coding-run.mjs`, except deliverable 3's additive options.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
     - a name ADR-293 decision 12 gives is missing, or behaves otherwise than the ADR states;
     - `sdk`'s `package.json` at T93's close lacks the `verify`, `strategies` or `compose` edge the binding needs (each in graph row 52), or the binding needs a `kernel` type in `src`. All three edges are present at 17f9720;
     - `createCompletionGate`'s construction is not pure at T93's close, so the pairing cannot run at compile without calling a seam;
     - no additive option lets `codingWorld`'s validator answer its `binding` before the run opens;
     - the conversation definition cannot be stated as data over T93's definition without changing it.
6. **Records.**
   - One ADR (AC8).
   - The leg row for REQ-DX-303 (AC5).
   - **The deferral rows** (AC6):
     - D-T93-3, which holds the moved items (`DEFERRALS.md:495`, opened 2026-11-28), takes a dated note with each item's evidence, under the date rule (chain notes, "Records"). A flip needs a `date -u +%F` later than every date the row holds and its opening. Otherwise the note reads "met, not flipped", for the coordinator;
     - D-T87a-6, which T94 owns, takes a dated note, with no flip. It names the pairing function T94 binds as `deps.completion`, the seams its caller supplies, the validator binding answered before a run opens, and the conversation definition, which binds none.
   - The run ledger and the PR body record the move. These items moved by the coordinator's ruling 1 for T93 of 2026-11-28 (`2026-11-28-T93-ruling-1.txt`, SHA256 `53fa741423cc01a5ed9545e73151b2960fefaa9bc9f7bf44b6b234caa4b73944`; D-T93-3):
     - T93's deliverable 2, with its package test and the tooling run test over `commandWorld`;
     - deliverable 5, with its docs test;
     - AC2, AC5, and AC6's row for REQ-DX-303;
     - REQ-DX-303 whole and REQ-DX-305's docs clause as a part.

## Out of scope

- **Everything T93 keeps** (T93 ruling 1, "T93 KEEPS"): the package, deliverables 1, 3 and 4, AC1, AC3, AC4, AC7, AC6's rows for REQ-DX-305, -307 and REQ-POS-508, the census invariant case, and ADR-293.
- **Earlier parts:**
  - the task contract, the test command, the completion gate and the kernel's binding of it: T87 and T87a;
  - the strategies and `selectStrategy`: T88;
  - the binder: T90; K1's `any`: T90a; `codingWorld`: T90b;
  - the plan, the binder and the census mechanism: T22 and T26; `default@1`: T43.
- **Later:**
  - T94:
    - the `sdk` re-exports and `LiveCoreComposition`;
    - the composed run's binding of this ticket's pairing as `deps.completion`, with the seams its caller supplies and a validator filler that answers `binding` before any run opens (D-T87a-6);
    - the census of every shipped reference definition, the conversation definition among them;
    - the rest of the docs page;
  - T95: the reference agent's flows, among them the onboarding that asks for the test argv or presents the conversation definition;
  - T96: the headless client's refusal of `--definition coding-verified` without a test command, and its exit codes;
  - T110 (1b): the plain interactive surface, its turn lifetime (REQ-DX-306) and its display of verification apart from the model's prose;
  - C1: the A3 overlay as an experiment treatment (REQ-DX-304), and A2 (D-T93-4);
  - DOC.3: the package README header template.
- **The live closures:** LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1 on all cases); LV-03 (T102; T121), which the page names.

## Acceptance criteria

- [ ] AC1 — T93 AC2 (moved), its first clause (deliverable 1). An `sdk` package test compiles the published verified definition and binds its task contract:
  - the contract's oracle equals the binding `createTestCommand` derives from the same configuration;
  - the oracle's instance and `stopOn` are the definition's `verify.stopOn`, and its kind and version are `tests-pass`'s;
  - a configuration whose `instance`, `version`, `onFail` or `validator.onNotScorable` differs is refused `config_invalid` at its path;
  - `maxRounds` equals the strategy's resolved knob and `CODING_VALUES.repair.maxRounds`, and follows the knob when it changes;
  - the requirement's policies are U2:154's data;
  - the contract passes `bindTaskContract`, and the strategy declares only `task-contract`;
  - two configurations that differ only in `argv` give one plan digest and two contract identities.

  (REQ-DX-303) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T93 AC2 (moved), its second clause (deliverable 2).
  - In the package test, variants (a) to (c) and (f) are each refused when the pairing function is called, before it returns a factory, and variant (d) by deliverable 1's binding before the pairing function is reached, each with the code and path deliverable 2 names, verify's own or the construction convention's.
  - Variant (e) is the kernel's own refusal at admission, held by `packages/kernel/test/completion.test.ts:445–461`, which the PR cites.
  - The A3 overlay and the conversation definition compile with no gate, and are not refused; the conversation definition's `control` component is `toolLoop`'s, as its strategy binding is.
  - With the pairing removed from the compile, so that the gate is built only inside the kernel's factory, variant (a)'s case fails.

  (REQ-DX-303) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T93 AC2 (moved), its third clause (deliverable 3). The tooling run test over `commandWorld` passes its three runs:
  - the verified run, through the pairing function, completes `{ required: true, status: "passed" }`, reason `submitted`, with its verdicts committed before the terminal;
  - the conversation run completes `{ required: false, status: "not-run" }`, reason `answered`, with no `verify.*` record;
  - the rounds run ends `failed/verification_failed` after `maxRounds` task verdicts. Its mutant, with the contract's rounds one above the strategy's, ends `failed/strategy_gave_up`.

  With the conversation definition bound to the verified gate, the conversation run's case fails. Each option added to a harness is absent by default, and the existing tests over both harnesses pass unchanged. (REQ-DX-303) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T93 AC5 (moved) (deliverable 4).
  - `packages/sdk/README.md` lists every default value with its source and its debt record, read from the data.
  - Its snippet compiles the definition to the digest `toPlan` gives over `sdk`'s export, and binds its task.
  - Every claim names its evidence layer, none above `fixture-verified`, and the owed legs are named.
  - The page carries the neutral phrase, and passes `arch-109.glossary-lint` and `scanPublishedText`.
  - With the section or the claims removed, a value dropped, or a claim's layer raised, the docs test fails.

  (REQ-DX-305) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T93 AC6 (moved), its row for REQ-DX-303.
  - This is a record of an owed closure, closed only by the leg tickets' evidence: REQ-DX-303, a spine row, on LV-01 COMPOSED (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1 on all cases).
  - The PR and the `BUILD_INDEX.md` row record the closing leg and leg ticket, and a `DEFERRALS.md` row is opened at close.
  - REQ-DX-305's docs part opens no row: its LV-01 leg is D-T93-1's, whose values, digests and debt records the page documents. The PR and D-T93-3's note say so.

  *(agentic · layer: engineered)*
- [ ] AC6 — The deferral rows (deliverable 6).
  - D-T93-3 takes a dated note naming each moved item with its evidence. It flips to `DONE` only on a `date -u +%F` later than every date it holds and its opening (2026-11-28); otherwise the note reads "met, not flipped".
  - D-T87a-6 takes a dated note, for T94, naming the pairing function, the seams its caller supplies, the validator binding before a run opens, and the conversation definition. It does not flip.
  - A hand-off row for T95 and T96 records U2:154's onboarding (the test argv asked for, or the conversation definition presented) and the headless refusal of the verified definition without a test command, over this ticket's binding and conversation definition. No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC7 — The seam (deliverable 5).
  - A `git diff` against 17f9720 shows no change:
    - to an export ADR-293 decision 12 names; to any value, debt record, component, overlay or plan binding of T93's definition; or to an assertion of T93's tests;
    - to `packages/sdk/package.json` but its `version`;
    - under `packages/contracts/`, `compose/`, `kernel/`, `verify/`, `strategies/`, `budget/` or `testkit/`;
    - to a kind, `tooling/registry/kind-fields.json`, the generated kind table, a committed schema, `package-graph.csv` or `pnpm-lock.yaml`;
    - to `tooling/kits/census.mjs`; and `packages/sdk/test/census.ts` does not exist.
  - Every new `sdk` source file is under `src/defaults/`, and plat-410 reads no `sdk-non-reexport`.
  - `tooling/test/kernel-run.mjs` and `coding-run.mjs` change only by additive options.
  - T93's tests pass unchanged, and the verified definition's plan digest equals T93's.
  - krn-224 still lists `sdk` in `details.pending`, never run or passed (`census.mjs:154–165`).
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The ADR (the next free number after ADR-293).
  - It notes that T93's contract held these items, and that they land here by the coordinator's ruling 1 for T93 of 2026-11-28 (`2026-11-28-T93-ruling-1.txt`, SHA256 `53fa741423cc01a5ed9545e73151b2960fefaa9bc9f7bf44b6b234caa4b73944`), with the refusal at compile and the conversation definition by T93a ruling 0 (`2026-11-28-T93a-ruling-0.txt`, SHA256 `db00da161e8a84a0c688badb14b8101ff23650aa57c72307f1de59ad45b67a33`).
  - It records:
    - each export this ticket adds to `sdk`, classed as definition data or assembly code, for T94's AC1;
    - the task binding's inputs, U2:154's policies as data with their citation, each refusal's code and path, and the reading that the argv sits outside the plan digest;
    - the pairing's mechanism, verify's constructor at compile, each variant's code and path, and why a lazily built gate is not a refusal;
    - the validator binding answered before a run opens, and the seams the pairing function takes from its caller, for T94;
    - the conversation definition's identity, whether its plan digest equals A3's and, if equal, why that is sound: the label is the terminal's `verification`, not the digest;
    - the two labels, and each harness option the tooling test adds;
    - the docs section's sources and claim rules;
    - REQ-DX-305's split: T93's part is AC1's values, digests, debt records and overlays, and this ticket's is the docs section;
    - what T94 binds: the pairing function as `deps.completion`, no gate for the conversation definition, its census, and the rest of the page.
  - Each point where the spec and U2 are silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with krn-224 reading `sdk` pending, plat-410 reading no `sdk-non-reexport`, and `arch-109.glossary-lint` reading the new page clean;
  - `pnpm api` drift and semver: `sdk`'s report gains only this ticket's exports, sized as the gate sizes them, and no other package's report changes;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T93 with AC2, AC5 and AC6's row for REQ-DX-303 (T93 ruling 1, "MOVES TO T93a"; D-T93-3). The manifest's generated index keeps both at T93 (Notes). This ticket stamps REQ-DX-303 whole, and T93's PR did not stamp it. It stamps REQ-DX-305 as a part, naming the part it holds: the docs section (AC4). T93 stamped that id's other part: AC1's values, digests, debt records and overlays.

REQ-DX-303
REQ-DX-305

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: product defaults live in `sdk`; every export this ticket adds is definition data or assembly code under `src/defaults/`, and each refusal's code is an existing part's or the construction convention's;
- **enforced safety by default**: a definition missing its required verification is refused before any run; no unverified run carries the verified label;
- **one ledger identity**: the labels are the terminal's own `verification` member, read back from the store, with the verdicts committed before it;
- **live-first acceptance**: no LV-01 or LV-03 cell is claimed from fixtures; the closure is owed (AC5);
- **confidentiality**: the page is a published product surface, so it uses only the neutral phrase (Q-61);
- **secrets**: no credential or key material in any fixture, snippet or page;
- **reserved strings**: the kinds, codes and component kinds exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC8), with no shared-decision id. SD-165 is T93's, and ADR-293 covers the definition. This ADR's consumers are:
  - T94, which binds the pairing as `deps.completion`, binds no gate for the conversation definition, censuses it, and completes the page;
  - T95 and T96, whose onboarding and headless flows present the conversation definition or refuse a missing test command;
  - T101 and T121, which run the leg rows;
  - DOC.3, which takes the package README;
  - REC.2, for the readings marked in the ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16);
  - SD-050 (T22); SD-046 (T26); SD-075, SD-076 (T43); SD-140 (T87); SD-145 (T90); SD-165 (T93).
- **Kit:** none of its own. `sdk` is a composition; its census and S0 stage are T94's.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps both ids at T93. This ticket lists both, so the validator's two `reqindex` warnings fall on this file. T93's file has none, since the index assigns both to T93.
- **What the checks read once this lands.**
  - krn-224 lists `sdk` in `details.pending`, because `sdk` stays `private` with no `test/census.ts` (`census.mjs:154–165`; ADR-293 decision 10). It passes on the kernel's own census.
  - krn-221 and arch-901 exclude compositions, and this ticket adds no kit and no example. `examples/index.csv` has no `sdk` row.
  - plat-410 reads every new `sdk` file under `src/defaults/`.
  - `arch-109.glossary-lint` and the published-text scan read the new page.
- **The label is the run's** (deliverable 3). U2:154 also lets "an ordinary conversational answer … end a turn with `verification.not-run`". At C0 the label exists only on the `completed` terminal: no `turn*` schema carries a verification member. Every completion of a verified run passes the gate (`kernel.ts:37–40`), so a verified run has no not-run end. Interactive turns are REQ-DX-306's and T110's. No AC here depends on a turn-level label.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 17f9720;
  - ADR-293 decision 12's names;
  - U2:152–181, :725 and :727.
- **Hints from earlier gates** (not requirements):
  - The glossary lint blanks code blocks, code spans, link targets, URLs and comments (`lint.mjs:201–219`). Its rules (`lint.mjs:34–147`) refuse:
    - a bare "agent" (only "agent definition", "reference agent", "coding agent" and `AGENTS.md` pass), "session", "runtime", "envelope" (write "execution envelope") or "manifest";
    - "arm", "artefact", "thread", "Lab", "meta-harness", "trace store", "control plane", "execution plane", "HIR", "Harness IR", "comparison plane", "object level", "instrument level", "policy stack", "harness step operator", "model boundary", "environment boundary", "eval harness", "evaluation harness", "benchmark harness" and "planning ledger";
    - a bare T1 to T10 or H1 to H8;
    - θβΔκΨ, and a model-facing mode named with an authority verb in one clause, unnegated (REQ-POS-521; `lint.mjs:162–199`).

    It reads `package.json`'s description too, and each name `src/index.ts` exports, split into words (`lint.mjs:229–284`), so every new export's name obeys the same rules.
  - `scanPublishedText` reads every line, code blocks and spans included. It refuses a contact form, such as a bare `@name` (a JSDoc tag such as `@param` in the shown snippet counts), provenance wording (such as "inspired by", "internal implementation" or "derived from the existing") and a trademark claim (`project-licence.mjs:20–48`).
  - Where a package's tests share a no-network module (the kernel's do), each new test file imports it first. `sdk`'s tests have none at 17f9720. A new async type export is declared in the package's API policy (chain notes, T90).
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - Name binaries by absolute path, and check `pwd` inside the worktree.
  - Never use `npx`, a package-manager exec, or `cd` in an env script, and never use `..` in a redirect target.
  - A final gate wants at least about 12 GiB free (chain notes, T61 and T69).
  - krn-221 took 53.9 s and 55.4 s in T93's gate (chain notes, T93).
- **Size.** This contract's figures give about 950 to 1,250 changed lines raw, with a centre near 1,100.
  - The plan check said about 510: D2 about 350 (100 for the binding and 250 for the tests) and D5 about 160.
  - By file:
    - `src/defaults/`: the binding with its checks and U2:154's policy data, about 110; the pairing function, about 45; the conversation definition, about 35; `src/index.ts`'s re-exports, about 10;
    - the package test (AC1 and AC2): about 290. T93's AC1 test alone is 297 lines (`test/definition.test.ts`);
    - the tooling run test: about 150, with the three harness options about 40 more; the rounds run with its mutant is about 60 of that;
    - the README: about 220, with its value tables and its copy of the snippet;
    - the snippet module: about 40;
    - the docs test: about 160.
  - Recent tickets ran 17–90% over their own plan checks. T93 landed about 1,103 against 885, and T92a about 1,393 against its own plan check's 1,190 (`docs/build/pr/T93.md:174`; `docs/build/pr/T92a.md:130`).

  Read at 1.75 times, this budget is about 1,140, which covers the centre. If this ticket's own plan check sizes it raw over about 1,140, the worker returns the per-deliverable breakdown and the coordinator rules on the cut. The cuts, in order:
  - **First, the rounds run with its mutant, about 60.** T88's real-kernel cases already hold that the gate's block ends a run with equal rounds (chain notes, T88). A ruling that cuts it also restates AC3, and the agreement is then held by value alone (AC1).
  - **No second cut is proposed.** Each remaining item is one that T93's AC2 or AC5 names, so a further overrun returns to the coordinator.
- **Why this is an insert.**
  - T93's plan check sized T93 at about 1,395 changed lines raw, against 650 read at 1.75 times (about 1,140). Its smaller cut, D5 only, left about 1,235.
  - The coordinator accepted the cut it proposed, which left T93 about 885 (T93 ruling 1). T93 landed at about 1,103.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
