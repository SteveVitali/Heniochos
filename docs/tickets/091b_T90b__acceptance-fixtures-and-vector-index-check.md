# T90b — The kernel and tools C0 acceptance fixtures, the no-vector-index check and the Linux record

- **Sequence:** 91b of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T90, T90a
- **Run:** `implement-spec spec=docs/tickets/091b_T90b__acceptance-fixtures-and-vector-index-check.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the half of T90 behind the seam between the composition closure and the acceptance records. The coordinator split T90 there on 2026-11-27 (T90 ruling 1). T90's plan check had sized the whole ticket at about 1,765 changed lines raw, about 2,820 with its 60% margin, against its 880-line budget read at 1.75 times (about 1,540). The cut left T90 about 1,095 and brought about 670 here.

T90 landed at 44fcfa0 (change d93ee01; PR #111; about 1,642 lines; ADR-287). It landed:
- `createKernelFromAssembly(binding, assembly, deps)`. It reads only the kernel's five slots: the control strategy, the three decisions and the outcome observers. Its `deps` are `AssemblyDeps`: `KernelDeps` without `strategy` and `seams`, plus three members:
  - `definition`, whose strategy binding is checked against the strategy slot's filler at admission;
  - `producers`, added to `KERNEL_PRODUCERS` on every run's header;
  - `opened(writer)`, handed each run's writer when its header commits.

  `completion` passes through as `KernelDeps.completion` (ADR-287 decision 1).
- the five part binders: `contextFromAssembly`, `toolsFromAssembly`, `withRequestChain`, `validatorsFromAssembly` and `instructionsFromAssembly` (decision 2);
- the kernel's census, `packages/kernel/test/census.ts`, run with `compose` injected as `census.run(compose)` (decisions 4 and 5);
- the kernel docs page's binder section.

ADR-287's Consequences name what this ticket builds on and supplies. T90's row for the items moved here is D-T90-2.

T90a is the run-time insert at chain row 91a. It is the operator's fix for D-T88-5 (operator decisions addendum 17, 2026-11-27: "Restore K1's `any` (Recommended)").
- It lands `any` in the strategy tools vocabulary in `contracts`, and makes `toolLoop` and `verifyRetry` declare it.
- The kernel offers the command handle to an `any` strategy only when the run's placement is admitted with enforcement (a probe above `none`). Otherwise the strategy's first exec call ends the run `refused/enforcement_unavailable`.
- T90a's tooling test builds its run through an exported helper, `commandWorld`, exported from `tooling/test/kernel-run.mjs` beside `world` (T90a deliverable 6): `verifyRetry` around `toolLoop`, with the real gate and the sandbox fake under a `full` probe. The helper builds its kernel through `createKernelFromAssembly` (T90a rulings 0, point 5, and 1; T90b ruling 0, point 2).

Re-confirm each T90a name, the helper's module and name among them, against T90a's ADR (ADR-288 expected) and its code.

This ticket:
- builds a coding-run harness in `tooling/test/`, over the built packages, that extends T90a's helper. It has a kernel built only through `createKernelFromAssembly`, budget's real guard, testkit's scripted model and sandbox fake, a tools plane over the built-ins and one stdio MCP test server run as a local child, the run's effect gate, and the ledger's memory store;
- runs one coding case through the kernel to a typed terminal outcome, with one eval, and a tiny-budget run that ends `budget_exhausted` (REQ-KRN-129 at fixture layer);
- extends T90a's helper's run, `verify-retry` around `tool-loop`. The run edits and tests a repository through the C0 built-ins under the sandbox fake, calls the MCP server with the negotiated revision on the ledger, and ends one `shell` call on a hard timeout stop that kills only that call's command. Every outcome is typed on the ledger (REQ-KRN-446 at fixture layer);
- adds the LV-11 check that no C0 package ships a vector index (REQ-POS-1308);
- records REQ-KRN-446's Linux half for T120, reported `platform-held` unless Linux is claimed;
- records the owed legs, closes D-T90-2 and writes its ADR.

Each item moved here is cited from T90's contract, as `T90 deliverable n (moved)` or `T90 ACn (moved)`, and never restated. This ticket writes no package source and moves no version (deliverable 6). Its code is tooling, its tests and its records.

Every line cited below is at 44fcfa0, T90's close. Between 4c7c831 (T89a's close) and 44fcfa0, only one of the files cited below changed: `tooling/test/kernel-run.mjs`, where T90 added `world`'s `build` option and exported `DECLARATION` and `BINDING`. T90's own files are cited at 44fcfa0. T90a lands between 44fcfa0 and this ticket's base, T90a's close, so none of its names is visible at 44fcfa0. The worker re-confirms every file, symbol and line against its base, and every T90a name against T90a's ADR and landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T90's plan check, `docs/planning/work/BUILD/inserts/T90b/T90-plan-check.md`, SHA256 `c3834998b5c2a400016f2171dda2c7712d85170020e42d0fa4330571b2393a0c`: its D3 and D4 rows and its two facts;
  - the coordinator's ruling 1 for T90, `docs/planning/work/_coordinator/2026-11-27-T90-ruling-1.txt`, SHA256 `ac7af910983302172d8e545491d7199c7ba7f3838fd9fc88cbd1cd52fcbf5508`: "T90 KEEPS", "MOVES TO T90b", "YOUR TWO FACTS" and "THE SEAM";
  - the coordinator's ruling 0 for T90b, `docs/planning/work/_coordinator/2026-11-27-T90b-ruling-0.txt`, SHA256 `90256cb975e57cd50e655e979d69e6e91a96cbb66ec2e64357856c996dbfe4f6`. Its points 1 to 7 cover: binder only, alignment with T90a, the `full` probe, the check's breadth, the one-decision stand-in, `tools` among the producers, and no T82a note;
  - the coordinator's ruling 1 for T90b's drafter, `docs/planning/work/_coordinator/2026-11-27-T90b-ruling-1.txt`, SHA256 `7a86dcfff4dedb19c940eb1843f96afb0d557a9299df46f7a5375c5035c089ae`: T90's landed names and T90a's helper.
- **T90's contract** ([`091_T90__kernel-composition-closure.md`](091_T90__kernel-composition-closure.md)), with its dated note:
  - deliverables 3 and 4, AC3, AC4, AC5, AC7, and AC6's rows for REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308;
  - for the boundary only: deliverables 1 and 2, AC1, AC2, AC8, and AC6's REQ-DX-146 row.
- **What T90 landed** (at 44fcfa0):
  - **ADR-287** (`docs/adr/ADR-287-the-kernel-binder-the-part-binders-and-the-kernel-census.md`): decision 1 (the binder and `AssemblyDeps`), decision 2 (the part binders), decisions 4 and 5 (the census), Consequences' "What T90b builds on" and "What T94 still owes", and its REC.2 readings;
  - **`packages/kernel/src/assembly.ts`:** `AssemblyDeps` (:23–30); the ledger it wraps, with `producers` on each header and `opened` handed the writer (:36–58); `createKernelFromAssembly` (:61–105);
  - **the part binders:** `packages/tools/src/assembly.ts` (`toolsFromAssembly`, the registry, the argument chain and the output strategy, :24–38), and `packages/{context,model,verify,instructions}/src/assembly.ts`;
  - **`tooling/test/binders.test.mjs`,** T90's AC1 test: `FILLERS` (:70–), one plan assembled by `compose` (`assembled`, :111–149), and the kernel from it with the completion gate's composition (`kernelFrom`, :152–170; the AC1 case, :181–). This is the form of the `Assembly` and of `AssemblyDeps`;
  - **`tooling/test/kernel-run.mjs`:** `world`'s `build` option (:157);
  - **the kernel docs page,** `packages/kernel/README.md`, "Building the kernel from an assembly" (:107–138);
  - **the DEFERRALS rows:** D-T90-2 (the items moved here, which this ticket closes), and for the boundary D-T90-1 (REQ-DX-146's CI-11b leg) and D-T90-3 (T90's REC.2 readings); T90's dated notes on D-T87a-6 and D-T89-5, and D-T51-5's close.
- **What T90a lands** (at this ticket's base; re-confirm each by name):
  - T90a's ADR (ADR-288 expected), which amends ADR-221 and ADR-284. It covers the offer rule for `any`, the first exec without enforcement ending the run `refused/enforcement_unavailable` (T90a ruling 0, point 1), and the strategies' declarations;
  - T90a's exported run helper, `commandWorld` in `tooling/test/kernel-run.mjs`, with its options and `world`'s additive `env` option (T90a rulings 0, point 5, and 1; T90a deliverable 6): `verifyRetry` around `toolLoop`, the real gate and the sandbox fake under a `full` probe, with its kernel built by `createKernelFromAssembly`;
  - D-T88-5's close.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.3](../2_canonical_spec.md#s9-3): [REQ-KRN-446](../2_canonical_spec.md#req-req-krn-446);
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-129](../2_canonical_spec.md#req-req-krn-129), [REQ-POS-1308](../2_canonical_spec.md#req-req-pos-1308);
  - for the boundary only: REQ-DX-146 ([§12.6](../2_canonical_spec.md#s12-6), T90's), [REQ-ARCH-1502](../2_canonical_spec.md#req-req-arch-1502) (2) and REQ-ARCH-1301.
- **Spec sections:**
  - [§9.3](../2_canonical_spec.md#s9-3), the text above its table: the C0 built-ins and the MCP revision;
  - [§9.6](../2_canonical_spec.md#s9-6), the text above its table;
  - [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` line 5 (INJ-01k, with KRN-446's Linux half) and line 111 (REQ-KRN-129's binding to LV-10);
  - [§3.5](../2_canonical_spec.md#s3-5)'s SR-03 paragraph and [§3.7](../2_canonical_spec.md#s3-7)'s Linux bullet;
  - spec line 419 (OL-107: "C0 ships no vector index over code").
- **Design-note anchors the rows cite** (re-confirm at build time): K1:1435 (`docs/design/K1_loop_control_envelope.md`), K3:1822 (`docs/design/K3_tools_aci.md`) and P11:696 (`docs/research/P11_eleven_system_study.md`).
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T87a, T89a and T90a;
  - `§ Decomposition decisions`, "A-AC co-location record" (REQ-POS-1308 has no C0 twin).
- **The style guide:** `docs/contributing/style.md` (AC8).
- **Code** (at 44fcfa0):
  - **the tooling harnesses** in `tooling/test/`:
    - `kernel-run.mjs` (T87a; T90's `build`): `world` (:152–212), whose ledger wrapper extends each run's producers with `{ part: "effects" }` (:156) and keeps each run's writer (:158–168); the stand-in guard, which admits everything (:71–83); the stand-in model (:85–99); `calls` and `bound` (:106–125); `completion`, T87's gate as `deps.completion` (:289–351);
    - `verify-run.mjs` (T89a): `subjectRun`, a real effect gate over a run's writer with testkit's decision point and decision drafts (:57–138); `testCommand`, `verify`'s test-command validator over that gate (:195–217);
    - `completion-gate.test.mjs`: the offline-score test, a subject run scored into a separate run (:219–302);
    - `strategies-kernel.test.mjs`: `runOf`, a strategy selected by data through `selectStrategy` (:27–36);
    - `mcp-packed.test.mjs`: the hand-rolled loop over `codingTools`, `createToolRegistry`, `compileSurface`, `intake`, `dispatch` and `connectServer` (:88–122);
    - `helpers.mjs`: `tempDir`, `writeTree`, `copyFromRepo` and `fixtureWorkspace` (:15–44);
  - **the kernel,** `packages/kernel/src/`:
    - `kernel.ts`:
      - `KERNEL_PRODUCERS` (:225–234), which names no `effects` or `tools` part;
      - `KernelDefinition.stopGraceMs` (:251);
      - `CompletionFactory` (:309–317) and `KernelDeps` (:318–357), `timer` among them (:346);
      - `requiresExec` (:709) and the admission step, which refuses a command-requiring run whose probe reports `none` (:738–789);
      - `drive`'s requirement check (:841–845);
      - a call's deadline, its registry tool's declared timeout or the envelope's `toolCallMs` (:1625–1628);
      - `effect` (:1630–1683), with the proposal's effect identity checked against the run (:1648);
      - `execute` (:1684–1753): a call above `pure` without `env.effects` refused `seam_missing` (:1692–1706); the permit's handle (:1711–1720); and, past the deadline, the cooperative stop, then the kill past the grace, with `kernel.interrupt.applied` and the typed `timeout` outcome (:1731–1745);
      - the completion gate's seams, the run's `env.exec`, `env.effects` and decision inputs (:1926–1932);
    - `wiring.ts`: `Permit` (:91–97), `ToolPlane` (:99–106), `KernelAdmission` (:133–137), `probeIssue` (:162–177), and `permitExec`, whose kill reaches only that permit's commands and which merges the call's own signal with the kill (:207–257, :230–234);
    - `admission.ts`: `unmetRequirement` (:130–155);
    - `test/support.ts`: `guards`, budget's real `ExecutionGuard` over its memory journal with `requestCommitter` (:808–870, :831); `withBudget` (:120–121);
    - `test/budget.test.ts`: the step ceiling's exit (:68–84);
  - **`contracts`:** `src/harness/seams.ts`, `RunEnv` (:50–59); `src/run/effects.ts`, `EffectGate` (:170–) and its `begin`, which asks the decision point itself (:171–176); `src/sources/strategy.ts`, the tools vocabulary (:98), which T90a extends;
  - **testkit,** `packages/testkit/src/`:
    - `fakes.ts`: `createFakeModel` (:343–439); `createFakeExec` (:474–588), whose isolation is `emulated` (:461–473) and whose `exec` completes at once; `createFakeProbe` (:606–642); `createFakeDecisionPoint` (:657–);
    - `authorization.ts`: `standInDecisionDrafts`;
    - `coverage.ts`: `openObligation`, `attachReadout` and `obligationStatus` (:268–304); `exit.ts`: `EXIT_STATUSES` (:9) and `roundOneExit`, which holds one status per requirement (:28–, :35–41);
  - **tools,** `packages/tools/src/`:
    - `coding.ts`: `BUILTIN_TOOLS` (:47–55); `CodingTools`, whose `executor` is T68's executor over one `ExecHandle` (:97–106); `codingTools`, which takes an absolute root (:272–); `shell`'s declared timeout (:328); the call's signal passed to the command (:356, :405);
    - `dispatch.ts`: its own `decide` (:232), its effects seam (`begin` :251, `settle` :241), and its signal to `execute` (:231, :252);
    - `intake.ts`; `effect.ts` (`classifyCall`); `requirements.ts`; `shell.ts` (`SHELL_TIMEOUT_MS`, 120,000 ms by default, :25); `stop.ts`;
  - **tools-mcp:**
    - `src/client.ts`: the header (:1–12), negotiation (:344–362), `tools.mcp.connected` with the revision (:396–406), and every tool's version `0.0.0-<revision>`;
    - `test/support.ts`: `childExec`, the test-only local-child `InteractiveExec` (:52–110); `stub` (:113–129); `world` (:133–175);
    - `test/fixtures/stub-server.mjs`, the stdio stub and its behaviour argument (:1–11);
  - **effects:** `createEffectGate`, as `verify-run.mjs` builds it (:68–77);
  - **`evals`:** `createMeasurement`, as `completion-gate.test.mjs` uses it (:244–278);
  - **budget:** `createExecutionGuard`, `createBudgetMeter`, `createMemoryJournal`, `requestCommitter` and `resolveExecutionEnvelope`, with its `timeouts` override (`packages/budget/src/index.ts`; `profiles.ts:49–55`, :76, :101–);
  - **`strategies`:** `selectStrategy`, `TOOL_LOOP_ID` and `VERIFY_RETRY_ID` (`packages/strategies/src/`);
  - **the LV-11 tooling:**
    - `tooling/lv11/registry.mjs`: the entry form (:1–5) and its last entries (:471–494);
    - `tooling/scan/rules.mjs`: `readGraph` (:25–27); `productFiles`, which is module-private (:40–43); and `checkCoreImports`, the form of a per-package scan (:75–101);
    - `tooling/scan/imports.mjs`: `scanSource`, which returns imports and runtime APIs and no export names (:7–63), and `packageOf` (:66);
    - `tooling/lib/workspace.mjs`: `listMembers` (:49–);
    - `tooling/admission/closure.mjs`: `readInputs` (:96–) and `buildClosure`, whose edges start at each importer with its categories (:173–260);
    - `tooling/test/lv11.test.mjs`: the finding form (:117–123) and the registry's invariants (:125–186);
  - `docs/2_canonical_spec_artifacts/package-graph.csv`: its `tier` column.
- **`DEFERRALS.md` rows:**
  - D-T90-2, which this ticket closes;
  - D-T87a-6, D-T89-5 and D-T82-4, which gain notes (deliverable 7);
  - for the boundary only: D-T88-5 (T90a's), D-T90-1 and D-T90-3 (T90's), D-T69-5 and D-T69-6 (T94's), and D-T80-5.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): "Checks every ticket must pass", "Package graph", and the sections for T18, T26, T43, T51, T64, T64a, T65, T69, T82, T82a, T82c, T86, T87a, T88, T89, T89a and T90.
- **Earlier tickets:**
  - T12 and T26 (SD-040, SD-192, SD-046: the `Assembly`, `PlanBinding` and the census);
  - T37 (SD-068: the effect gate); T43 (SD-076: `default@1`); T51 (SD-126, SD-127); T64 and T64a (SD-128; ADR-220 to ADR-222: admission, the probe and the permit's handle); T65 (ADR-225: the deadline and the stop);
  - T69 (ADR-238, ADR-239: the built-ins and SD-139's stop kind); T82, T82a and T82c (ADR-270, ADR-272, ADR-274: the MCP client, its stub server and its kit);
  - T86 (SD-159; ADR-281: the measurement records); T87, T87a (ADR-282, ADR-283: the completion gate and the kernel's binding); T88 (ADR-284: the strategies); T89 and T89a (ADR-285, ADR-286: the gate's history and the test command's harness);
  - T90 (SD-145; ADR-287) and T90a.

## In scope — deliverables

1. **The coding-run harness** (T90 deliverable 3 (moved), "the sandbox fake on, the ledger"; T90 ruling 1, "THE SEAM"; T90b ruling 0, points 1 and 2).
   - **Where.** A harness module in `tooling/test/`, over the built packages, that extends T90a's exported helper, `commandWorld` in `tooling/test/kernel-run.mjs` (its name, module and options re-confirmed against T90a's landed code) and builds on `kernel-run.mjs` and `verify-run.mjs`. Deliverables 2 and 3 share it.
     - T90a's helper's run is extended, never duplicated.
     - A change to T90a's helper, `kernel-run.mjs` or `verify-run.mjs` is additive (a new option or export), and every existing caller's tests pass unchanged.
     - The kernel has no `ledger`, `tools-mcp`, `effects`, `verify`, `evals` or `strategies` edge (graph row 33), so the parts first meet here.
   - **The kernel.** Each run's kernel is built only by T90's `createKernelFromAssembly`, from one `Assembly` that `compose` assembles from one bound plan. That is the form of T90's AC1 test (`binders.test.mjs:111–170`), and `kernel-run.mjs`'s `build` option (:157) takes it. The fixtures never build around the binder (T90b ruling 0, point 1).
     - The control-strategy slot's filler is a `strategies` strategy, selected by data through `selectStrategy`, as `runOf` does. It is declared under the strategy's id, so `definition`'s strategy binding matches the filler at admission (ADR-287 decision 1). It is `tool-loop` for deliverable 2 and `verify-retry` around `tool-loop` for deliverable 3, each declaring `any` after T90a. No test-only `exec` strategy is written (T90 ruling 1).
     - Everything else arrives in `AssemblyDeps`:
       - `definition`;
       - the ledger's memory store, as `kernel-run.mjs` opens it;
       - `producers`: `{ part: "effects" }` and `{ part: "tools" }`, so the effect gate's and the MCP client's records are not refused `owner_mismatch`. `tools` is added as a composition would, per D-T82-4 (T90b ruling 0, point 6);
       - `opened(writer)`, over whose writer the run's effect gate is built. The hook is synchronous and unawaited, and `env` is handed over at `start` (`assembly.ts:45–56`), so the gate behind `env.effects`, the test command's gate and the MCP connection's `record` reach the writer only after `opened` hands it over: the connection is opened, or its records held, until then;
       - the tools plane and decision inputs, the admission seam, `timer` where the hard stop uses it, and, for deliverable 3, `completion`.
   - **The guard.** budget's real `ExecutionGuard` over its memory journal, in `test/support.ts`'s `guards` form (:808–870, with `requestCommitter`, :831), built from the envelope the kernel passes. The envelope is `default@1` with `cost_usd` `not-enforced`, because testkit's scripted model reports its usage unknown (chain notes, T43). It is never the stand-in guard of `kernel-run.mjs:71–83`. `env.budget` is that guard's meter, opened before the run (`support.ts:835–839`, :893–902), through `world`'s `env` option: `world`'s env binds `budget: {}` (`kernel-run.mjs:201`), and the kernel hands `env.budget` to the guard as its meter (`kernel.ts:1034–1040`).
   - **The model.** testkit's `createFakeModel`, its turns scripted per run, with the model plane's `calls` and `bound` stand-ins of `kernel-run.mjs:106–125`. Where the run binds a `model/request@1` chain, it goes through `withRequestChain`.
   - **The sandbox fake.**
     - `env.exec` is testkit's `createFakeExec`, whose workspace holds the case's repository files in memory.
     - The harness may wrap it, for two scripted programs:
       - a test program whose exit depends on the workspace file it checks;
       - a program that never completes until the signal in its call options aborts (`exec`'s third argument, which `permitExec` merges with the kill, `wiring.ts:230–239`), and then records that abort and reports a killed exit with an integer `ms` of 0 or more, since a completion without one marks the backend lost and ends the run `sandbox.lost` (`wiring.ts:242–249`; `kernel.ts:1746–1748`).
     - Admission is a `KernelAdmission` stand-in whose probe is testkit's `createFakeProbe` at level `full`. That is a probe above `none`, so T90a's rule offers the handle (T90b ruling 0, point 3). No profile is compiled. The fake's isolation is `emulated`, and the ADR records that this is a fixture, never enforcement.
   - **The tools plane.** It implements the kernel's `ToolPlane` over the built `tools`, in `mcp-packed.test.mjs`'s form (:88–122):
     - the registry holds `codingTools`' source and the MCP connection's source;
     - `compileSurface`, `intake` and `classifyCall` make each proposal, whose effect identity names the run (`kernel.ts:1648`);
     - `dispatch` runs a permitted call through `codingTools(...).executor(permit.exec)` or the connection's `execute`, and through `permit.effects`;
     - **the effects adapter.** `dispatch`'s effects seam (`begin` and `settle` over its `ProposedEffect`, `dispatch.ts:241`, :251) is adapted to `EffectGate`: `begin` with the decision context, `dispatch` with `prepare`'s precondition, and `settle` by ordinal. The identity the plane minted at propose is reconciled with the gate's ordinal.
     - **One decision.** `permit.effects` is the run's effect gate, `effects`' `createEffectGate` over the run's writer, as `verify-run.mjs:68–77` builds one.
       - The harness answers `dispatch`'s `decide` (`dispatch.ts:232`) and the gate's port with the kernel's decision for that call.
       - The test command's own effects are decided once at the port by `createFakeDecisionPoint` with `standInDecisionDrafts`.
       - The ADR names the stand-in, and records that the real authority meets these runs at T94's composed run (T90b ruling 0, point 5).
   - **The MCP server.**
     - T82's stdio stub server (`packages/tools-mcp/test/fixtures/stub-server.mjs`) runs as a local child, through an `InteractiveExec` stand-in written in the harness in `childExec`'s form (`support.ts:52–110`).
     - It is started by the toolchain's Node, named by absolute path (`process.execPath`), with no network.
     - The connection's `record` appends to the run's stream through its writer, under producer `tools`. Its `content` goes to the run's content writer.
     - Teardown kills only the children the stand-in spawned, by their handles.
   - **The temp root.** Each test has its own `tempDir()`. It holds `codingTools`' absolute root and the stub's `state` directory and working directory. No path the run writes or works in resolves into the checkout, and nothing is written under the repository root.

   (REQ-KRN-129, REQ-KRN-446)
2. **The kernel acceptance fixture** (T90 deliverable 3 (moved), its first clause; T90 AC3 (moved)).
   - **One coding case.**
     - A scripted model runs one coding case through the kernel built by deliverable 1, under `tool-loop`. It reads a file, edits it, runs the case's test program through `shell`, and finishes.
     - The run ends with one typed terminal outcome, `completed`, recorded on the ledger as the run's terminal event.
     - Every command reaches the sandbox fake only through the permit's handle, with the permit's `Authorization`, and none runs outside it.
   - **One eval.**
     - After the subject's terminal, T86's `createMeasurement` scores the case into a scoring run of its own, as `completion-gate.test.mjs:219–302` does. The score record's target names the subject run and an event of the judged step.
     - The subject run's records stay byte-identical. C0 scores are offline only (T87a deliverable 7), and this ticket builds no scoring-run shape (SD-161, T91's).
   - **A tiny budget.**
     - The same case, under an envelope whose step ceiling is 1, ends `budget_exhausted`, `dimension` `steps`, cause `subject`, through the real guard, as `budget.test.ts:68–84` shows in the kernel suite.
     - Its terminal is recorded, and no model call or command runs past the ceiling.
   - **Both outcomes recorded.** Each run's typed outcome is read back from the store, never from the handle alone.

   (REQ-KRN-129)
3. **The tools acceptance fixture** (T90 deliverable 3 (moved), its second clause; T90 AC4 (moved)).
   - **The run.** It is the run of T90a's importable helper, `commandWorld` (`tooling/test/kernel-run.mjs`): `verifyRetry` around `toolLoop`, the real gate, and the sandbox fake under a `full` probe (T90b ruling 0, point 2; its name re-confirmed against T90a's landed code). This ticket extends it with the MCP call and the shell timeout, and never duplicates it.
     - Its kernel is built by `createKernelFromAssembly`. If the helper builds it otherwise, this ticket adds that path to it additively, or the stop rule applies.
     - `deps.completion` is `verify`'s `createCompletionGate`, bound as T90's binder test binds it (`binders.test.mjs:152–170`):
       - its one validator is `verify`'s test command over the run's effect gate and the sandbox fake, as `verify-run.mjs:195–217` builds one, filling the plan's `verify/validator@1` slot and read through `validatorsFromAssembly`, as `commandWorld` binds the gate's validator;
       - it has the head reader, `history` (the run's ledger reader) and `clock`.

       This exercises the bindings of D-T87a-6 and D-T89-5 at fixture layer, through T90's binder.
   - **Edit and test.** The scripted turns read a file, run the test program through `shell` and see it fail, edit the file through `edit` or `write`, and run it again and see it pass. Each call is a built-in of `BUILTIN_TOOLS`. At finish the gate's test command passes, and the run ends `completed` with the gate's `verification` (`{ required: true, status: "passed" }`).
   - **One MCP call.** One scripted call of the stub's `echo` tool, as INJ-01k states (line 5).
     - The negotiated revision is on the ledger twice: in `tools.mcp.connected`'s payload and in the MCP effect intent's tool version, `0.0.0-<revision>`. Both equal the revision the client and the stub negotiated, which the test fixes through the stub's behaviour argument. The plane builds the MCP proposal's `tool.version` from the registry definition's version, never a literal, as D-T82-4 has T94 build it.
     - The call ends with a typed outcome.
     - Its tool has no admitted mapping, so the effect is `irreversible` (chain notes, T82).
   - **The hard stop.** One scripted `shell` call runs the program that never completes.
     - **Its deadline** is the envelope's `toolCallMs`, set through `resolveExecutionEnvelope`'s `timeouts`, with no `deps.registry`, or else the run's timer through `deps.timer` (`kernel.ts:1625–1628`). Without a registry that deadline binds every call of the run, the MCP call over its real child among them, so it is set well above those calls' latency under the matrix's load, or `deps.timer` releases only that call's deadline and grace (`control.ts:30–44`, :72–102). With the coding tools in `deps.registry`, `shell`'s declared 120,000 ms (`shell.ts:25`, `coding.ts:328`) would be the deadline, the tooling bound itself.
     - **Its grace,** `stopGraceMs`, is small.
     - **No cooperative stop reaches it.** The tools plane passes the kernel's cooperative stop to no command. `dispatch` and the executor would otherwise pass it on (`dispatch.ts:231`, :252; `coding.ts:356`, :405), and `permitExec` would merge it with the kill (`wiring.ts:230–234`), so the stop would be recorded `cooperative`. So only the permit's kill reaches the command. The ADR records this beside D-T69-6.
     - **The records.** The run records `kernel.interrupt.applied` with target `tool` and stop `hard`, and the call's typed `timeout` outcome with stop `hard`, unacknowledged.
     - **Only its own command.** The kill reaches that call's command alone. No other command's signal aborted, the MCP stub's child is still running after the kill, and the next MCP call or the connection's close succeeds.
     - **The reading.** This is the kernel's applied stop (ADR-225). SD-139's stop kind from the placement stays D-T69-6's (T94, or REC.2).
   - **Typed on the ledger.** Every call's outcome, the MCP connection and the terminal are typed records on the run's stream, read back from the store.
   - **Small bounds.** The case runs well inside the tooling bound. No test asserts a duration (T20).

   (REQ-KRN-446)
4. **The no-vector-index check** (T90 deliverable 4 (moved); T90 AC5 (moved); T90b ruling 0, point 4).
   - **Where.** A new LV-11 check in `tooling/scan/` (a module of its own, beside `rules.mjs`), registered in `tooling/lv11/registry.mjs` after the last entry, with `requirements: ["REQ-POS-1308"]` and a comment line, as T64a's `pos-221` entry has. Its id follows the registry's `<area>-<n>.<slug>` form, for example `pos-1308.no-code-vector-index`. T106 re-reads it on LV-11 over the composed build.
   - **Scope.** Every workspace member (`listMembers`) whose `package-graph.csv` row has tier `C0`, joined by package name.
   - **What it matches** in each such package:
     - **a dependency:** a listed package in `package.json`'s `dependencies`, `peerDependencies` or `optionalDependencies` (the manifest clause), or in the package's runtime closure in the committed lock, from the importer's edges that `buildClosure` gives (the lock clause, `closure.mjs:227–260`). Development dependencies do not ship, and the ADR records that reading;
     - **a module:** in product source (`src/` without tests), an import of a listed package (static, dynamic, `require` or type-only, through `scanSource`), or a source file or exported declaration whose name a listed pattern matches.
   - **The helpers.** The check re-states `productFiles`' filter, or exports it additively, and parses exported declaration names itself (`rules.mjs:40`; `imports.mjs:7–63`).
   - **The list** is the check's data, each entry with its basis line. Its packages are vector-index, approximate-nearest-neighbour and embedding-store libraries. Its name patterns are specific enough that the clean tree passes. None matches the vectors already in C0 product source: testkit's `src/vectors.ts` and its `*_VECTORS` and `*Vector` names, and `contracts`' budget and account vectors (`vector`, `boundedVector`, `AccountVector`, `BudgetVector` and their generated types).
   - **No exception path at C0.** A code-retrieval part is admissible only after the recorded experiment REQ-POS-1308 names, which C0 has not run. So the check has no allow list, and the ADR records that adding one is a later round's change.
   - **The conservative reading of "over code."** A corpus cannot be known statically, so any vector-index package or module in a C0 package's shipped graph fails. The ADR records this reading for REC.2.
   - **Findings** use the LV-11 form (`finding("REQ-POS-1308", <code>, path, line, column)`), with kebab-case codes, one for a dependency and one for a module.
   - **The seeded failures** live only in a per-test temporary copy, built by `fixtureWorkspace` or `tempDir` with `copyFromRepo` and `writeTree`.
     - The copy holds only what the check and `readInputs` read.
     - There are three seeds: one a direct dependency, one a package reached only through the seeded lock's runtime closure, and one a module.
     - Nothing is written in the real tree.
   - **Boundary.** T90 deliverable 4's REQ-DX-146 tag stays T90's. REQ-DX-146 is T90's whole, and its CI-11b leg (D-T90-1) reads T90's census on `krn-224` (T90 ruling 1).

   (REQ-POS-1308)
5. **The Linux record** (T90 AC7 (moved)).
   - **The row.** A `DEFERRALS.md` row, kind V, opened at close. It binds REQ-KRN-446's Linux half to LV-12's recorded-stream host cell (T120, 1b; `leg-amendments-r1.csv` line 5; MAP-LEGS gap 11). The half is reported `platform-held` if Linux is not claimed (REQ-ARCH-1502 (2)), and it is never passed on macOS evidence. The macOS claim is not withheld.
   - **The routing test**, over testkit's built helpers:
     - an obligation for the Linux half, with required evidence on leg `LV-12`, kind `HOST`, gate `GATE-LIVE-1` and layer `live-executed`, stays `open` when deliverable 3's macOS fixture readout is attached;
     - with no Linux platform claimed, `roundOneExit` accepts the Linux half `platform-held`;
     - a `linux-*` platform whose LV-12 leg did not pass is refused `platform_leg_not_passed`.

     The test asserts these invariants of the helpers, never a living record's value (BM-TEST-01).
   - **One status per requirement.** `roundOneExit` holds one status per requirement (`exit.ts:35–41`), so `platform-held` on REQ-KRN-446 would contradict its macOS claim. The test keys the Linux half apart from REQ-KRN-446's own status. The ADR marks for REC.2 that SD-183's record has one status per requirement.

   (REQ-KRN-446)
6. **The seam with T90 and T90a, and the stop rule** (T90 ruling 1, "THE SEAM"; ADR-287 Consequences).
   - **T90 owns:**
     - deliverables 1 and 2: `createKernelFromAssembly` and `AssemblyDeps`, the five part binders, the static side-effect and `Assembly`-only check, the census with its mutants and the gate's injected `compose`, and the kernel docs page;
     - REQ-DX-146 whole, AC1, AC2, AC8, and AC6's REQ-DX-146 row (D-T90-1);
     - the D-T51-5 close, T90's notes on D-T87a-6 and D-T89-5, and D-T90-3.
   - **T90a owns:** `any`, the kernel's offer rule and first-exec refusal, the strategies' declarations, its exported helper and its own test, and D-T88-5.
   - **This ticket adds:**
     - the harness, as an extension of T90a's helper;
     - the three fixture tests;
     - the LV-11 check and its registry entry;
     - the routing test;
     - the records and the ADR.
   - **It changes none of these:**
     - any line under `packages/*/src/`, any package's tests or `api/` report, or any version;
     - `contracts`, any kind or `kind-fields.json` entry, `package-graph.csv`, any `package.json` dependency or `pnpm-lock.yaml`;
     - T90's binders, census or docs page, or T90a's rule;
     - any LV-11 entry but the new one, and any behaviour of T90a's helper its own callers see.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator before writing code around it, and never builds around the binder (T90b ruling 0, point 1). The likely cases are:
     - T90's binder cannot carry a scripted run. Its strategy slot cannot hold a `strategies` strategy, or `AssemblyDeps` cannot carry what a run needs: the ledger, the guard, the tools plane, `completion`, `producers`, `opened`, the envelope's timeouts, `stopGraceMs` or `timer`;
     - T90a's helper cannot be extended additively to build through `createKernelFromAssembly`, or to carry the MCP call and the shell timeout;
     - under T90a's rule, the sandbox fake's probe does not count as admitted with enforcement, so `any` gets no handle (a guard; T90b ruling 0, point 3);
     - the kernel's kill cannot reach the command through the permit's handle, or the timeout outcome is not typed on the ledger;
     - the MCP client's records cannot reach the run's stream, or a kind a run needs is unstated;
     - the gate's test command cannot run through the run's effect gate without a second decision for the kernel's calls;
     - the check needs a dependency, a graph edge or a change to another check.
7. **Records.**
   - **One ADR** (AC7).
   - **The leg rows** (AC4) and the Linux row (deliverable 5), opened at close.
   - **D-T90-2,** T90's row for the items moved here, is set `DONE` with this ticket's evidence, by a dated note on a later UTC date than any date the row already holds (it was opened on 2026-11-27). Otherwise the coordinator flips it at landing.
   - **Dated notes.** These rows stay OPEN for T94, and each note names this ticket's fixture evidence and anything T94 still owes:
     - D-T87a-6: the gate bound through `createKernelFromAssembly`'s `completion`, `{ part: "effects" }` among the run's `producers`, `opened`'s writer, and the effect records on the subject run;
     - D-T89-5: `history` and `clock` bound;
     - D-T82-4: `record` under producer `tools` on the run's stream, `{ part: "tools" }` among the run's `producers`, the MCP proposal's `tool.version` from the definition's version, and the MCP start through a local-child stand-in rather than the placement's admitted handle.
   - **A new binding row.** If the fixture shows a binding T94 needs that no OPEN row names, the worker opens a kind H row for T94.
   - **The move.** The run ledger and the PR body record that T90's deliverables 3 and 4, AC3, AC4, AC5, AC7 and AC6's rows for REQ-KRN-129, REQ-KRN-446 and REQ-POS-1308 moved here, with the three ids whole, by the coordinator's ruling 1 for T90 of 2026-11-27 (`2026-11-27-T90-ruling-1.txt`, SHA256 `ac7af910983302172d8e545491d7199c7ba7f3838fd9fc88cbd1cd52fcbf5508`).

## Out of scope

- **Everything T90 keeps** (T90 ruling 1, "T90 KEEPS"; ADR-287): the binder and the part binders, the side-effect and `Assembly`-only check, AC1's test, the census, the gate's change, the kernel docs page, REQ-DX-146 and its CI-11b row (D-T90-1), the D-T51-5 close, T90's notes on D-T87a-6 and D-T89-5, and D-T90-3.
- **T90a's fix:** the vocabulary, the offer rule, the strategies' declarations, and T90a's helper's own test (D-T88-5).
- **Earlier parts:**
  - the kernel loop, admission, the permit's handle and the deadline: T51, T64, T64a, T65;
  - the built-ins: T69. The MCP client and its stub: T82, T82a, T82c. The effect gate: T37;
  - the measurement records: T86. The gate and its binding: T87, T87a, T89, T89a. The strategies: T88.
- **Later:**
  - the composed run and its bindings (D-T69-5, D-T69-6, D-T80-5, D-T82-4, D-T87a-6, D-T89-5): T94;
  - the scoring-run shape (SD-161): T91. The default coding definition: T93;
  - the real-backend stdio session and its kill tree: T61 and T82a, already landed. A real-sandbox coding run is LV-01's.
- **The live closures:** LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-10 (T105; T121), LV-11 (T106; T121) and LV-12 (T120, 1b), for this ticket's rows (AC4, AC5).

## Acceptance criteria

- [ ] AC1 — T90 AC3 (moved) (deliverables 1 and 2). Over the built packages, with a kernel built only by `createKernelFromAssembly`:
  - one coding case under `tool-loop`, with testkit's scripted model, the sandbox fake and the memory store, ends with its typed `completed` outcome recorded as the run's terminal event, and every command reaches the fake only through the permit's handle with its `Authorization`;
  - its one eval is a score record in a separate scoring run, targeting the subject run and an event of the judged step, and the subject's records are byte-identical after scoring;
  - the same case under a step ceiling of 1 ends `budget_exhausted` (`steps`, `subject`) through budget's real guard, with no model call or command past the ceiling;
  - both terminals are read back from the store;
  - with the guard swapped for one that admits everything, the tiny-budget assertion fails.

  (REQ-KRN-129) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T90 AC4 (moved) (deliverables 1 and 3). Over the built packages, the run of T90a's helper `commandWorld` (`tooling/test/kernel-run.mjs`), extended, with no test-only strategy: `verify-retry` around `tool-loop`, each declaring `any`, its kernel built by `createKernelFromAssembly`.
  - **Edit and test.** The case's test program fails before the edit and passes after it, every edit and test going through the built-ins under the sandbox fake. The run ends `completed`, with the gate's `verification` `{ required: true, status: "passed" }`, and the test command's effect records are on the subject run under producer `effects`.
  - **The MCP call.** One call of the stdio stub server, a local child, ends with a typed outcome. The negotiated revision is in `tools.mcp.connected` and in the MCP effect intent's tool version, both equal to the revision the test fixed, and the effect is `irreversible`.
  - **The hard stop.** One `shell` call past its `toolCallMs` deadline records `kernel.interrupt.applied` (`tool`, `hard`) and a typed `timeout` outcome with stop `hard`, unacknowledged. The kill reaches that call's command alone: no other command's signal aborted, and the stub's child still answers or closes cleanly.
  - **The ledger.** Every outcome is typed on the run's stream, read back from the store.
  - **The checkout.** Nothing is written under the repository root, and every child the stand-in spawned is gone at teardown.
  - **The program's record.** The never-completing program records that its own signal aborted.
    - With a handle that drops the call options' signal, so the kill never reaches the command, the hard-stop test fails.
    - With the kernel's cooperative stop passed to the command, the stop is recorded `cooperative`, and the test fails.
    - The kernel records stop `hard` whether or not the kill reached the command (`kernel.ts:1731–1745`), so the test reads the command's own record.

  (REQ-KRN-446) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T90 AC5 (moved) (deliverable 4).
  - The check passes on the clean build with no finding, and `pnpm lv11` lists it with REQ-POS-1308.
  - In per-test temporary copies, it fails on each of three seeds in a C0 package: a direct vector-index dependency, a vector-index package reached only through the seeded lock's runtime closure, and a vector-index module. Each finding names the file and its code.
  - A seed in a package whose row is not C0, or a listed package in `devDependencies` only, yields no finding, as the ADR's readings state.
  - With the manifest clause, the lock clause or the module clause removed, its seed's test fails.
  - The real tree is never written. The check's run on it, before and after the seeded runs, reports the same empty result.

  (REQ-POS-1308) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T90 AC6 (moved), its rows. These are a record of owed closures, closed only by the leg tickets' evidence:
  - **REQ-KRN-129** on LV-01 (T101 at GATE-LIVE-0 on the three gate cases; T121 at GATE-LIVE-1), its tiny-budget clause by its Amendment 1 binding ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv` line 111) to LV-10's step, token and cost ceiling runs (T105 at GATE-LIVE-0; T121);
  - **REQ-KRN-446** on LV-01 by INJ-01k (line 5: a scripted MCP call and an over-timeout shell call in the three gate cases and the GATE-LIVE-1 runs; T101; T121), its macOS clause the GATE-LIVE-0 claim, and its Linux half deliverable 5's row;
  - **REQ-POS-1308** on LV-11 (T106 at GATE-LIVE-0; T121 at GATE-LIVE-1), bound to the composed run's build and stores (SR-03).

  AC1, AC2 and AC3 cover the same branches at fixture layer. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and a `DEFERRALS.md` row is opened at close for each. D-T90-2 is closed as deliverable 7 states. *(agentic · layer: engineered)*
- [ ] AC5 — T90 AC7 (moved) (deliverable 5). The Linux row is opened at close, naming T120, LV-12's recorded-stream host cell and `platform-held`. The routing test passes, with the Linux half keyed apart from REQ-KRN-446's own status: the obligation stays open on macOS evidence, `roundOneExit` accepts `platform-held` with no Linux claim, and it refuses a Linux platform whose leg did not pass. *(deterministic · layer: engineered)*
- [ ] AC6 — The seam (deliverable 6).
  - A `git diff` against this ticket's base shows no change:
    - under `packages/`;
    - to `package-graph.csv`, `pnpm-lock.yaml`, `kind-fields.json` or any LV-11 entry but the new one.
  - T90a's helper, `kernel-run.mjs` and `verify-run.mjs` change only additively, and every test that imports them passes unchanged.
  - Every fixture kernel is built by `createKernelFromAssembly`, and a source scan of the new tooling files finds no `createKernel(` call.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The ADR (ADR-289 expected, the next free number after ADR-287 and T90a's).
  - It notes that T90's contract held these items, and that they land here by the coordinator's ruling 1 for T90 of 2026-11-27 (`2026-11-27-T90-ruling-1.txt`, SHA256 `ac7af910983302172d8e545491d7199c7ba7f3838fd9fc88cbd1cd52fcbf5508`).
  - It records the harness:
    - T90a's helper and how it is extended;
    - each stand-in and why: the admission probe, the sandbox fake's two programs, the tools plane and its effects adapter, the model plane's builders, and the local-child MCP stand-in;
    - the decision stand-in, and that the real authority meets these runs at T94's composed run (T90b ruling 0, point 5);
    - the `Assembly` and the `AssemblyDeps` passed to `createKernelFromAssembly`;
    - the producers it added: `effects`, and `tools` per D-T82-4 (T90b ruling 0, point 6).
  - It records the fixtures:
    - the eval's separate run;
    - the tiny budget's dimension;
    - the hard stop's deadline, grace and timer;
    - the cooperative stop passed to no command, and the reading of the hard stop (ADR-225's applied stop, beside D-T69-6);
    - the revision the test fixed.
  - It records the check:
    - its rule, list, patterns, scope and codes;
    - the manifest-field and lock readings;
    - the no-exception rule;
    - the conservative reading of "over code" (T90b ruling 0, point 4).
  - It records the Linux row's routing, with the one-status-per-requirement point for REC.2.
  - Each point where the spec, K1, K3, P11, ADR-287 or T90a's ADR is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC8 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `test:tooling` among it;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with the new check passing;
  - `pnpm api` drift and semver, with nothing moving;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  On each Node line, the run ledger and the PR body record the time of each new tooling test file and of krn-221, each with its command's start and end loads. No cap or bound moves, and any ADR-267 trigger that fires is recorded. The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T90 with their ACs (T90 ruling 1, "MOVES TO T90b"; D-T90-2). The manifest's generated index keeps all three at T90 (Notes). This ticket stamps all three whole, and T90's PR did not stamp them.

REQ-KRN-129
REQ-KRN-446
REQ-POS-1308

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the kernel is built from one `Assembly` through `createKernelFromAssembly`; the parts meet only in `tooling/test/`, over the built packages; no package gains an edge;
- **enforced safety by default**: every command runs only through a permit's handle under an admitted probe, and a hard stop reaches only its own command;
- **one ledger identity**: every outcome is typed on the run's stream, the eval is in its own run, and the subject's records are unchanged by scoring;
- **live-first acceptance**: fixture results never close a leg, the Linux half is never passed on macOS evidence, and the leg rows are owed (AC4, AC5);
- **reserved strings**: kinds, outcomes, stop words and refusal codes as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC7), with no shared-decision id. SD-145 is T90's (ADR-287). Its consumers are:
  - T94, whose composed run binds what the harness stood in for (deliverable 7's notes);
  - T101, T105, T106, T120 and T121, which run the leg rows;
  - REC.2.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16);
  - SD-040, SD-192 (T12); SD-046 (T26); SD-068 (T37); SD-076 (T43); SD-126, SD-127 (T51); SD-128 (T64);
  - SD-139 (T69); SD-159 (T86); SD-140 (T87); SD-183 (T17; ADR-098: the round-one exit record); SD-145 (T90).
- **Kit:** none. The kernel has a census instead of a kit (ADR-34), and the census is T90's (ADR-287 decision 5).
- **REQ-POS-1308** has no design twin (A-AC co-location record). It is a negative CI rule, moved here from T90 with its AC.
- **The requirement index** (form A, as for T64a, T76a, T78a, T81a, T82a, T82c, T85a, T87a and T89a):
  - `00_MANIFEST.md`'s index is generated, and it keeps all three ids at T90;
  - this ticket lists all three, so the validator's three `reqindex` warnings fall on this file;
  - T90's file has none, since the index assigns all four of its ids to T90.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load;
  - ADR-287's names: `createKernelFromAssembly(binding, assembly, deps)`, `AssemblyDeps` with `definition`, `producers` and `opened`, `completion`, and the five part binders;
  - T90a's names: `any`, the offer rule and its refusal, and the exported helper `commandWorld`, its module `tooling/test/kernel-run.mjs`, its options and `world`'s `env` option;
  - `leg-amendments-r1.csv` lines 5 and 111; K1:1435, K3:1822, P11:696.
- **Hints from earlier gates** (not requirements):
  - **The guard.** `kernel-run.mjs`'s guard admits everything (:71–83), so a tiny budget needs budget's real guard. Missing usage under an enforced cost ceiling is `failed/budget_unpriced` (HOST-10r), never `budget_exhausted`.
  - **Producers.** `KERNEL_PRODUCERS` names neither `effects` nor `tools` (`kernel.ts:225–234`). Without `producers` carrying them, the effect gate's and the MCP client's records are refused `owner_mismatch` (chain notes, T87a; ADR-287 decision 1).
  - **One decision.** `dispatch` decides through its own `decide` (`dispatch.ts:232`), and the effect gate's `begin` decides on its own (`effects.ts:171–176`). The harness answers both with the kernel's decision (chain notes, T64a).
  - **Side effects.** The kernel refuses a call above `pure` with no `env.effects` (`kernel.ts:1692–1706`).
  - **The fake.** `createFakeExec`'s `exec` completes at once and reads its signal only before it starts, so the never-completing program needs the harness's wrapper. `createFakeDecisionPoint` permits an effect only when it lists every one of its requirement kinds.
  - **The deadline.** With `deps.registry` bound to the coding tools, `shell`'s 120,000 ms default becomes the call's deadline (`kernel.ts:1625–1628`), which equals the tooling bound.
  - **The MCP stub.** It is started with `process.execPath` and its behaviour as one JSON argument (`support.ts:113–129`). Its `state` directory belongs in the test's temp root.
  - **The registry.** The LV-11 registry's test checks unique ids, loadable modules and the finding form, never a count (`lv11.test.mjs:117–186`).
  - **New files.** New test files need the no-network import as their first line, and new async type exports need declaring in their API policy (chain notes, T90).
  - **Load times.** The tooling bound is 120 s (ADR-197). krn-221 took 59–73 s in T87a's to T90's gates. A final gate wants at least about 12 GiB free (chain notes, T61).
  - **Commands.** Name binaries by absolute path. Never use `npx`, a package-manager exec, `cd` in an env script (chain notes, T69), or `..` in a redirect target (chain notes, T89).
- **Size.** This contract's figures give about 670 to 1,170 changed lines raw.
  - **The plan check said about 670:** D3 about 500 (AC3 200, AC4 300), and D4 with AC7 about 170 (the check 150, the record test 20).
  - **Bottom up, about 1,170:**
    - the harness, about 420: the guard about 45; the admission and fake wrapper about 70; the tools plane, about 200, with the adapter from its effects seam to `EffectGate` (begin with context, dispatch with `prepare`'s precondition, settle by ordinal), the reconciliation of the propose-time identity with the gate's ordinal, and the decision answers; the MCP stand-in about 60; and the binder's deps about 45;
    - deliverable 2, about 170;
    - deliverable 3, about 200 beyond T90a's helper;
    - deliverable 4, about 290: the module about 130, with its own file filter and export-name parse; the entry about 10; and the test about 150, with the lock seed;
    - deliverable 5's test, about 35;
    - the mutants, the scan for `createKernel(` and the teardown checks, about 55.

    T90a's helper supplies part of the harness, so this count may fall.
  - **Recent tickets** ran 17–90% over their plan checks: T90 about 50% (about 1,095 to about 1,642), T89a about 17%, T89 about 59%, T88 about 54%, T87a about 35%, T87 about 46% and T86 about 89%. At those rates, 670 becomes about 780 to 1,270.

  Read at 1.75 times, this budget is about 1,400. If this ticket's own plan check sizes it raw over about 1,400, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut. The cuts, in order:
  - **deliverable 2's coding case reuses deliverable 3's repository and scripted reads,** with no fixture of its own (saves about 50);
  - **deliverable 5's routing test,** keeping the row and the PR record (saves about 35);
  - **by a coordinator ruling that reverses T90b ruling 0, point 4, only:** deliverable 4's lock clause, moved to a REC.2 reading in the ADR, keeping the manifest and module clauses (saves about 60).

  Never cut:
  - AC1's typed terminal, its eval and the `budget_exhausted` run;
  - AC2's edit and test, the MCP revision on the ledger, and the hard stop of its own command alone;
  - AC3's three seeds and its clean pass;
  - building every fixture kernel through `createKernelFromAssembly`.
- **Why this is an insert.**
  - T90's plan check sized T90 at about 1,765 changed lines raw, against 880 read at 1.75 times (about 1,540).
  - Its proposed cut, at the seam between the composition closure and the acceptance records, left T90 about 1,095, and the coordinator ruled that cut (T90 ruling 1). T90 landed at about 1,642.
  - The ruling named the insert T90b, since T90a is the operator's D-T88-5 fix at row 91a, so this ticket's coding run binds the real `any` strategies.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
