# T94d — The composed run's tools plane, the model client's per-run ports and the composed cells on the real backend

- **Sequence:** 95d of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c
- **Run:** `implement-spec spec=docs/tickets/095d_T94d__tools-plane-and-model-ports.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the fourth of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1). T94 kept the surface (ADR-296). T94a built the custody+broker sidecar and the policy-file reader (ADR-297, ADR-298). T94b assembled `LiveCoreComposition`, its start order, the host port, the per-run macOS sandbox and the model route (ADR-299). T94c started the composed coding run with `startComposedRun`, and bound each later seam by a listed stand-in (ADR-300, ADR-301). The coordinator's ruling 0 for T94c cut the old T94c in three, and gave this ticket the tools plane, the model client's per-run ports and the composed cells on the real backend (D-T94-1's dated note). T94c's plan check then took both of its cuts to this ticket (the coordinator's ruling 1 for T94c's worker).

This ticket replaces the stand-ins ADR-301 decision 12 lists for T94d: `definitionComponents`' `tools` filler; the tools plane, the output check and the registry; the model route's `identify` and content port, and the call recorder; and the decide port (decision 6). It:
- binds the kernel's `ToolPlane` over `tools`' intake, `dispatch`, the built-ins' executor and the run's effect gate, with `tools.call.rejected`, the stored previews and the registry (D-T68-5);
- binds the kernel's `OutputCheck` to `createOutputCheck` (D-T68-5; D-T65-5's output-check clause);
- builds `definitionComponents`' `tools` filler, the built-ins over the run's placement, and binds their `run` with the permit's handle and authorization, the spill seam with `bind` refusing typed, and the dispatch marker's precondition (D-T69-5's first-run clauses);
- settles a call the kernel stopped with the kernel's applied stop, and passes the kernel's stop signal to the effect gate's `dispatch` (D-T90b-5; D-T69-6's composed reading; D-T65-5's stop-signal clause, by the coordinator's ruling 0 for T94d, point 4);
- composes the model client's `content` port from the ledger's run content writer and reader, supplies `identify`, and binds the call recorder over `model`'s draft builders, with the run's request body stored (D-T44-8);
- observes D-T64a-1's remaining composed cells, among them the workspace-or-project-layer clause (T64 AC8) and HOST-03d's joint observation, and D-T90a-2's command path, on real `sandbox-exec`;
- takes T94c's two cuts: its real-`sandbox-exec` case with D-T61-4's imported-secret refusal, and its decision point with D-T55-6's three composition bindings and D-T87a-6's real-authority clause.

The spill binding's `effects.effect.settled` revision is T94e's, by the coordinator's ruling 2 for T94d, point 3, as its amendment and the coordinator's ruling 2 for T94g, point 1, place it. D-T89a-4's T94 half is T94j's (the coordinator's ruling 2 for T94f, point 1). Spend and the broker's admission deps are T94e's. Resume and takeover, the context plane and instructions, the engine over the real store, the eval field and the census, the broker's decider, `mint` and `revoke` with the approval flows, skills, MCP and trust, and content release and data governance follow as T94f to T94l. T94m, the split's last insert, holds the docs page and the lease gate, takes the closes, and is the shared overflow insert (Out of scope).

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). The one mechanism this ticket adds outside `sdk` is `kernel`'s request-body capture member, in the part that owns it (deliverable 5, by ruling 0 for T94d, point 2).

This ticket was inserted at run time on T94c's close (1eb1297, PR #123). Its code citations are at 1eb1297. The versions there are `contracts` 0.35.0, `sandbox` 0.6.0, `sdk` 0.2.0, `compose` 0.4.1 and `kernel` 0.8.1, and every `contracts` peer range reads `^0.35.0`. T94b's and T94c's names are their ADRs' and their landed code's. The worker re-confirms every file, symbol and line against the tree it starts from.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `docs/planning/work/BUILD/inserts/T94-split/T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the owed-row table's rows for this ticket's ids;
  - the coordinator's rulings 1 and 2 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt` (SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`) and `2026-11-28-T94-ruling-2.txt` (SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`);
  - the coordinator's rulings 0 and 1 for T94c, `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt` (SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`; point 1, the cut and this ticket's letter) and `2026-11-29-T94c-ruling-1.txt` (SHA256 `a5ce26eef99fdfda2beef174bb9ee97b26624fee21188fab22aab72a68f3d123`; point 2, the two cuts);
  - the coordinator's rulings 1 and 2 for T94c's worker, `docs/planning/work/_coordinator/2026-11-30-T94c-worker-ruling-1.txt` (SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`; both cuts taken, to T94d) and `2026-11-30-T94c-worker-ruling-2.txt` (SHA256 `3597fed36b69df4723c12fa06e700a1656191728d4df25287d95bfe2803402c1`; `SandboxHandle.open`);
  - the coordinator's rulings 0, 1 and 2 for T94d, `docs/planning/work/_coordinator/2026-11-29-T94d-ruling-0.txt` (SHA256 `95089638e4cf985d0f6e0d8bfb441309fa3f049c78075cb52e6b2e2443e59a91`), `2026-11-29-T94d-ruling-1.txt` (SHA256 `eae248ef8a0db20c5d17343cdf71487adb0e2bd6f230ffad8a0629559f24bae8`, with review 1, `docs/planning/work/BUILD/inserts/T94d/review-1.md`, SHA256 `5302e780c9b0f0ccae4204b624a40cb78f435cac0273f0f8b534dd35566ff99c`) and `2026-11-30-T94d-ruling-2.txt` (SHA256 `2c94101b71cfdad1433582a8e25fdcd31f5f07a967da2f5fe227d2131eb27d3c`);
  - the rulings that set the later letters: the coordinator's ruling 0 for T94e, `docs/planning/work/_coordinator/2026-11-29-T94e-ruling-0.txt` (SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498`; point 1, T94j); rulings 0 to 2 for T94f, `2026-11-30-T94f-ruling-0.txt` (SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5`), `-1.txt` (SHA256 `c884ed052237939e0e71b024b31c0faed4df1b7c5e7df92dd39ed5f3e7b902b1`) and `-2.txt` (SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a`); ruling 0 for T94g, `2026-11-30-T94g-ruling-0.txt` (SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`; point 1, T94k); and ruling 2 for T94g, `2026-11-30-T94g-ruling-2.txt` (SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`; point 1, the spill revision to T94e, with the coordinator's amendment to ruling 2 for T94d, point 3); ruling 0 for T94h, `2026-11-30-T94h-ruling-0.txt` (SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`; point 1, T94l); ruling 0 for T94i, `2026-11-30-T94i-ruling-0.txt` (SHA256 `2c2f92db08e62d856952612b4d295ea31e065aee4d013356677466d7b3a227da`; point 1, T94m, the docs page and the closes); and ruling 0 for T94j, `2026-11-30-T94j-ruling-0.txt` (SHA256 `b3de83d9a25b39e34cac4ef278dd7ec2ee937e8b34d97d6930b38a1d5ba1db83`; point 1, the lease gate to T94m). The coordinator's ruling 3 for T94d, `docs/planning/work/_coordinator/2026-11-30-T94d-ruling-3.txt` (SHA256 `838696dd3b0e783f4df9c9581ddf0ba23af59461a0e5c421bf652f6059795f58`), accepts `output` and `registry` as optional `startComposedRun` seams (point 1) and the run's mode on `ComposedRunRequest` (point 2), and sends the plan-check cut to T94m (point 3). The closes reach T94m by ruling 0 for T94i, point 1;
  - the coordinator's ruling 2 for T94b's worker, `docs/planning/work/_coordinator/2026-11-29-T94b-worker-ruling-2.txt` (SHA256 `22931d16d3a13a3122a39ee4f56d3e0059c935b3b2b40975b1baf524d4377646`): the model backends' URL join and the dispatch gate's path check;
  - the operator's answer for T94c's `contracts` move, addendum 19, item 27, of the append-only record `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`.
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)), with its dated notes of 2026-11-27 (T90a, D-T90a-2's how-to-verify) and 2026-11-29 (the split, as T94c's note re-letters it).
- **T94b's and T94c's committed contracts,** at 1eb1297:
  - [`095b_T94b__live-core-assembly-and-start-order.md`](095b_T94b__live-core-assembly-and-start-order.md): deliverable 1's per-run seams paragraph, which routes `definitionComponents`' `tools` filler here with D-T69-5 (:152–159), deliverable 6, the model route (:239–250), and AC6 (:371–377);
  - [`095c_T94c__composed-run-start-and-admission.md`](095c_T94c__composed-run-start-and-admission.md): deliverable 4's last test (:220), deliverable 5 (:223–231), deliverable 8 (:282–285), AC4's second clause (:385), AC5 (:388–393), AC8 (:406), and its Notes' cuts.
- **What T94 to T94c landed** (re-confirm each by name):
  - ADR-296: decision 4 (`definitionComponents`, and the coding tools as a host-held filler whose executor serves the tools plane) and decision 10;
  - ADR-299 (T94b): decision 10 (`sandbox(request)`, the run's sandbox), decision 11 (the model route: `model(request)` over `buildModelRoute`, whose every call carries the brokered handle), decision 12 (the per-run seams left open) and decision 13 (the URL join and the dispatch gate's path check), with T94b's real-`sandbox-exec` case, `tooling/test/sdk-macos.test.mjs`;
  - ADR-301 (T94c): decision 1 (`startComposedRun`), decision 3 (`placementHandle`, the run's command handle), decision 4 (the instance producers, and the rejected `sdk` wrapper that reorders producers), decision 5 (`runAdmission`), decision 6 (the stand-in decide port and the deferring guard), decision 7 (`runRecorder`, with `sandbox.probe.recorded` and `sandbox.session.created`), decision 8 (`materializeHook`), decision 9 (`SandboxHandle.open`), decision 10 (the completion gate) and decision 12 (the listed stand-ins, and the `sdk` suite's stand-in for `sandbox(request)`);
  - D-T94-1, the moved items, with its dated notes.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - bound here, owned elsewhere: REQ-KRN-416 (spec:2820, the final-output pipeline), REQ-KRN-421 and REQ-KRN-422 (spec:2825–2826, the output budget and its handles), REQ-KRN-317 (spec:1945, what a call records), REQ-POS-209 (spec:3042) and REQ-POS-1306 (spec:3081).
- **Design anchors** (re-confirm at build time): U1:1366; K2 §6.3's binding sites, as `context/src/handles.ts:103–109` carries them; K4 §3.3's "request bodies by policy"; ADR-222 decision 6 (what denies HOST-03d's shell write); ADR-225 (the kernel's tool deadline); ADR-238 (SD-139); ADR-289 decision 3.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T64a, T90a, T90b and T94a to T94c.
- **The style guide:** `docs/contributing/style.md` (AC13).
- **Code** (at 1eb1297):
  - **T94c's composed start** (`sdk/src/defaults/`):
    - `composed-run.ts`: `ComposedRunRequest` (:68–89), which carries no run mode; `ComposedRunSeams` (:90–110), which picks `calls`, `tools` and `decisions` from `AssemblyDeps` but neither `output` nor `registry`, and carries `decide` (:100–105), `fillers` (:106–107) and `model` (:108–109); `startComposedRun` (:142): the route (:166), the deferring guard (:179–181), the command handle (:204), the decide wrapper (:209–211), the fillers (:283–285), `opened` (:331), the kernel from `createKernelFromAssembly` (:388–413) and `kernel.start` (:422–429);
    - `model-route.ts`: `ModelRouteRequest`, whose `identify` and `content` are T94d's (:33–46), and `buildModelRoute`, whose client carries the route's handle on every call (:76–109);
    - `run-parts.ts`: `placementHandle` (:97–166) and `materializeHook` (:190; its inputs :168–178); `run-admission.ts`: `runAdmission` (:77); `run-records.ts`: `runRecorder` (:58);
    - `assembly.ts`: `DefinitionFillers` (:76–80).
  - **The kernel's seams:**
    - `kernel/src/wiring.ts`: `PlaneCall`, `ProposalFacts`, `Proposal`, `Permit`, `ToolPlane` and `DecisionInputs` (:63–111); the permit's handle, which joins a command's signal with the kernel's kill (:236–240);
    - `kernel/src/kernel.ts`: `CallRecorder` (:288–296); `KernelDeps` (:323–362), with `calls` (:331), `tools` and `decisions` (:332–335), `registry` (:340–341), `credentials` (:348) and `output` (:356–357); `KernelDefinition.mode` (:253–254); tools bound only with `decisions` (:867); a declared final output refused without `output` (:951–957), and the check's call (:2136); the mode's tool set over `registry` (:1123); a call's deadline from its registry tool, else `toolCallMs` (:1659–1663); `execute` with the cooperative signal, the grace, the kill and `kernel.interrupt.applied` (:1761–1778); `tools_unbound` (:1897–1899); the model call, `requested` committed before the dispatching pull (:1364–1373), with the handle's kind as `credentialMode` (:1368), and the stream asking `capture: { requestBody: "digest" }` (:1421–1426);
    - `kernel/src/assembly.ts`: `AssemblyDeps.producers` and `opened` (:22–30);
    - ADR-193 (:15, `config` is the `KernelDefinition` the bound plan supplies; :20, the model call).
  - **`tools`:**
    - `src/assembly.ts`: `toolsFromAssembly`, the registry, the argument chain and the output strategy;
    - `src/intake.ts`: `IntakeContext` (:96–109), `intake`, `intakeNested`, `rejectedDraft` and `NESTING_LIMIT`;
    - `src/dispatch.ts`: `DispatchSeams` (:69–103), whose `effects.settle` takes the call's spill bindings (:83–98, :238–241), its own `signal`, which reaches the executor and so the command (:231, :252), and `CallRecord` (:105–118);
    - `src/output.ts`: `OutputCheckDeps` (:24–37), with `submit` (:31–32), and `createOutputCheck` (:73);
    - `src/coding.ts`: `CodingToolsConfig`, with `output` and `submit` (:59–70), `CodingToolsDeps.spill`, `BuiltinRun` and `CodingTools`' `run`, `prepare` and `executor` (:71–106), and the construction checks (:277–281);
    - `src/spill.ts`: `SpillSeam` (:25–32) and `present` (:61–76);
    - `src/stop.ts`: `timeoutOutcome` (:54);
    - `src/surface.ts`: `compileSurface`; `src/definition.ts`: `createToolRegistry`.
  - **`effects` and `contracts` (the dispatch and the settle):**
    - `contracts/src/run/effects.ts`: `EffectGate.dispatch(ticket, preparation?, options?)` (:178–182) and `EffectGate.settle(effect, outcome, options?)` (:195–199), which takes no binding;
    - `contracts/src/sources/effects.ts`: `EffectSettledBodySchema`, `heniochos/effect-settled@1`, with no `spill` member (:181–189), and `EffectProposal.parent` (:123, :162);
    - `effects/src/gate.ts`: `dispatch` (:802) and `settle` (:811);
    - `context/src/handles.ts`: `BINDING_SITES`, whose `effects.effect.settled` site is `spill` (:103–109), `HANDLE_TABLE` (:128–163), `bindHandles` (:176), `checkPrinted` (:236) and `readHandle` (:375).
  - **The model plane:**
    - `model/src/client.ts`: `CallIdentity` and `ModelClientDeps` (:80–98); the dispatch gate's path check (:216–224); `createModelClient`, which requires `fetch` and `identify` (:315–323); `identify`, called once each terminal is built (:401–433), including a call refused before `start` (:470–483); `content_missing` for a `digest+artifact` call with no content port (:496–500); the request body stored before `start` (:563–583);
    - `contracts/src/model/seams.ts`: `CallContent` (:54–70) and `ModelCallOptions.capture` (:77–81);
    - `contracts/src/run/seams.ts`: `RunWriter.head` (:59–60);
    - `model/src/records.ts`: `requestedDraft` and its required `requestRef` (:146–211, :161), `completedDraft` and `failedDraft`, whose terminal records carry structural artifacts (:63–72, :213–287); `model/test/support.ts:114`, the suite's fixture reference;
    - `contracts/src/sources/bodies.ts`: `heniochos/model/call-requested@1`, whose `request` is a required content reference (:246–267, :263);
    - `ledger/src/content.ts`: `RunContentWriter`, with `capture` and `request` (:88–107); `ledger/src/ledger.ts`: `LedgerWriter.content` (:188–198) and the reader's `content` and `request` (:240–246);
    - ADR-167 (:24, :32, :46).
  - **The decision point** (deliverable 8, cut 2): `authority/src/point.ts`, `createDecisionPoint` (:247) and its deps (:59–109); `effects/src/gate.ts`, `EffectGateDeps.decide` and `decisionDrafts` (:162–180); `sandbox/src/sandbox.ts`, `SandboxDeps.authorizations` (:103–108).
  - **The composed cells:** T64a's contract, its deliverable 3 table (:78–86); `authority/src/admit.ts`, `RunAdmission` and its `layers` (:110–122); `sandbox/src/sandbox.ts`, the admission's settings layers (:305).
  - **The harnesses whose stand-ins this ticket replaces:** `tooling/test/coding-run.mjs`, the plane (`toolsPlane` :288–393: intake :341, the effects adapter and its applied-stop settle :314–333, the precondition :322, `dispatch` :371–382, `refused` :386), the spill stand-in (:92–93), the capability record (:88) and `{ part: "tools" }` among the producers (:565); `tooling/test/tools-acceptance.test.mjs`, the hard stop (:52–61); T94c's `sdk` test support, `packages/sdk/test/composed-support.ts`.
  - **The real-backend pattern:** `tooling/test/verify-protected.test.mjs` (:1–13), T89a's; T61's `LOCAL_CASES` (`packages/sandbox/test/macos/cases.ts`); and T94b's `tooling/test/sdk-macos.test.mjs`.
- **`DEFERRALS.md` rows** (each in full, at 1eb1297):
  - this ticket's: D-T68-5; D-T69-5; D-T69-6; D-T90b-5; D-T44-8; D-T64a-1 (its rest, after T94a's widening cell and T94c's D-T46-7 cells; the row's 2026-11-30 note); D-T90a-2 (its command-path clause; the 2026-11-30 note); D-T65-5 (its output-check and stop-signal clauses); D-T61-4 (its imported-secret refusal), D-T55-6 (its three composition bindings) and D-T87a-6 (its real-authority clause), each by its 2026-11-30 note; D-T94-1;
  - for the boundary only: D-T46-7 (DONE) and D-T94c-1 (T94f's); D-T36-6, D-T77a-1 and D-T59-5 (T94e's admission deps; T94j's decider, `mint` and `revoke`; T94m's lease gate); D-T89a-4 (T94j's); D-T78-4 and D-T48-3's resumed-run clause (T94f's); D-T66-5 and D-T54-4 (T94g's); D-T82-4 (T94k's); D-T69-1 and D-T64a-2 to -5 (the legs).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T44, T51, T52, T54, T55, T61, T64, T64a, T65, T68, T69, T90, T90a and T90b, the sections T94 to T94c add, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T44 (SD-085; ADR-167); T51 (ADR-193); T52 (ADR-195); T54 (ADR-201); T55 (SD-114; ADR-203, ADR-205); T64a (ADR-221, ADR-222); T65 (ADR-225); T68 (ADR-235 to ADR-237); T69 (ADR-238, ADR-239); T90 (ADR-287); T90a (ADR-288); T90b (ADR-289); T94 (ADR-296); T94a (ADR-297, ADR-298); T94b (ADR-299); T94c (ADR-300, ADR-301).

## In scope — deliverables

1. **The tools plane** (D-T68-5, its plane clauses).
   - **One `sdk` assembly function** under `src/defaults/` builds the run's `ToolPlane` (`wiring.ts:99–106`). The ADR gives its name. It replaces ADR-301 decision 12's stand-in, as `coding-run.mjs:288–393` does over the built `tools`, less the MCP stub, which is T94k's (D-T82-4):
     - `propose` runs `intake` over the run's surface, the proposing model's id, the resolved profile and the run's repair rules (`IntakeContext`, `intake.ts:96–109`). A valid call's arguments and preview are stored as content, the preview naming its repairs and model id. An invalid or unknown call answers its typed outcome;
     - `execute` runs `dispatch` (`dispatch.ts:69–103`) with the kernel's permit, the built-ins' executor over `permit.exec` (deliverable 3), and an adapter from `dispatch`'s effects seam to the run's effect gate (`permit.effects`): `begin` with the decision context, the gate's `dispatch` with the call's precondition and the kernel's stop signal (deliverable 4), and `settle` by the gate's ordinal;
     - `refused` answers the kernel's refusal as the call's typed tool result.
   - **A rejected call** appends `tools.call.rejected` through `rejectedDraft`, with the raw call stored as content, under producer `tools`. So `{ part: "tools" }` joins the run's producers through `AssemblyDeps.producers` (`assembly.ts:26–27`), beside T94c's.
   - **A nested call** (`intakeNested`, `NESTING_LIMIT`) maps its parent call id to its proposal's `parent` ordinal (`sources/effects.ts:123, :162`).
   - **The registry** is `toolsFromAssembly(assembly).registry`, as `KernelDeps.registry` (`kernel.ts:340–341`), so a read-only or plan run's tool set is filtered from it (`kernel.ts:1123`) and a call's deadline is its registry tool's (`kernel.ts:1659–1663`). `startComposedRun` passes no `registry` today (`ComposedRunSeams`, `composed-run.ts:90–93`), so this ticket adds it, and the `output` of deliverable 2, to the kernel's deps there (Notes, point 1). The surface is `compileSurface` over the registry and the run's bound capability records, which are inputs: no real capability value is committed (D-T35-3).
   - **The tests,** on the composed run over SQLite, through `startComposedRun`:
     - each proposed call has exactly one recorded outcome: a valid built-in call, an unknown tool and invalid arguments, the last two as `tools.call.rejected` with the raw call readable back as content;
     - a repaired call's stored preview names its rules and its model id;
     - a nested call's intent names its parent's ordinal;
     - a read-only run's surface keeps no tool above `observe`;
     - with ADR-301's stand-in plane bound instead, the one-outcome case fails.

   (REQ-DX-110)
2. **The final-output check** (D-T68-5, its `OutputCheck` clause; D-T65-5's `OutputCheck` clause).
   - `KernelDeps.output` is `createOutputCheck` (`output.ts:24–37, :73`), with no adapter. Its `schema` reads the plan's schema store, which the ADR names; `store` is the run's content writer; `maxRepairAttempts` is the resolved envelope's `validation.maxRepairAttempts`; `strictApplied` is the model part's strict echo.
   - **The tests:** a run whose envelope declares a final output (a test definition the ADR names, the reference agent's plan with that one envelope value) ends with its output typed by the bound check; a repairable output is repaired within the bound, and at a bound of 0 stays invalid; an output cut at `max_tokens` is never accepted. Without `output`, the run is refused at start (`kernel.ts:951–957`).
3. **The built-ins** (D-T69-5's first-run clauses).
   - **The `tools` filler.** `definitionComponents`' `tools` filler (`DefinitionFillers.tools`, `sdk/src/defaults/assembly.ts:76–80`) is this ticket's: `codingTools` over the run's placement (ADR-296 decision 4). T94b's committed contract routes it here with D-T69-5 (:159), and it replaces ADR-301 decision 12's stand-in, `ComposedRunSeams.fillers.tools` (`composed-run.ts:106–107`). This ticket builds it for each run before the run's assembly, since a component's `create` does no I/O:
     - its config is the placement's workspace root, the run's fence, the child environment, the output knob, and `submit`, the schema the plan's schema store resolves for `validation.finalOutput` when declared (`coding.ts:68–69`), whose tool's surface name is the output check's `submit` (`output.ts:31–32`). The fence is a fresh run's first holder generation (`ComposedRunRequest.placement.fence`, `composed-run.ts:76–78`);
     - its executor is over `permit.exec`, which stamps each command with the permit's authorization (`coding.ts:71–106`);
     - what is known only once the header commits is late-bound to the writer `opened` hands over (`composed-run.ts:331`).
   - **The dispatch marker's precondition** is `prepare`'s digest pair, passed to the gate's `dispatch`. A create's `absent` pre-image passes none (`coding-run.mjs:322`).
   - **The spill seam** (`spill.ts:25–32`), late-bound to that writer:
     - `store` is the run's content writer, in the run's erasure scope;
     - `read` is `context`'s `readHandle` (`handles.ts:375`);
     - `bind` refuses typed, so an output over the budget is a typed tool error and no handle is ever printed unrecorded. The spill binding's durable home, `effects.effect.settled`'s revision 2 with its composed case, is T94e's, by the coordinator's ruling 2 for T94d, point 3, as amended (the coordinator's ruling 2 for T94g, point 1). T94e lands right after this ticket and before T101 (D-T69-1), so `bind` refuses only until then. The ADR names the refusal's code.
   - **The tests,** on the composed run over SQLite:
     - a built-in edit runs through `permit.exec` carrying the permit's authorization, and its marker records `prepare`'s digest pair; a create records none;
     - an output over the budget is refused typed by `bind`, with no handle in the call's text and no binding on the run.
   - **Left to T94e, T94f and T94g:** the spill revision, with its composed case, is T94e's. A re-executed edit reading the marker's recorded pair and reporting `alreadyApplied` is a recovery, with the resume binding (T94f). A later request printing the handle only after its commit (`checkPrinted`, `handles.ts:236`) is T94g's, with D-T66-5.
4. **The kernel's applied stop** (D-T90b-5; D-T69-6's composed reading; D-T65-5's stop-signal clause, by ruling 0 for T94d, point 4).
   - **The settle.** The kernel writes no call outcome. So the adapter of deliverable 1 settles a call the kernel stopped with the kernel's applied stop: `timeout`, with `hard` or `cooperative` and the kernel's acknowledgement, equal to the `kernel.interrupt.applied` the kernel committed (`kernel.ts:1761–1778`), never SD-139's placement stop (`timeoutOutcome`, `stop.ts:54`). This is T90b's harness form (`coding-run.mjs:314–333`; ADR-289 decision 3) made production.
   - **The stop signal** (D-T65-5's clause). `execute`'s `options.signal` is passed to the effect gate's `dispatch` (`permit.effects.dispatch(ticket, preparation, { signal })`; `run/effects.ts:178–182`), so a stop before the marker commits none. It is not passed into the command, as T90b withholds it (`coding-run.mjs:382`): a call the kernel's kill ended settles `hard`, unacknowledged, and one that ended in the grace `cooperative`. The ADR states how the adapter tells them apart, and marks the settle-against-grace race for REC.2.
     - Passed into `tools`' `dispatch` instead, the signal would reach the command (`dispatch.ts:231, :252`), where the permit's handle joins it with the kernel's kill (`wiring.ts:236–240`), so the adapter could not tell `cooperative` from `hard` (`kernel.ts:1771–1777`).
   - **D-T69-6's readings stay REC.2's.** The kernel times a call by its registry tool's declared default (`kernel.ts:1659–1663`), where SD-139 derives the stop from the placement. The ADR records the composed run's reading for REC.2, and LV-10's INJ-10l observes the placement's stop kind (T105).
   - **The tests,** in T90b's form (`tooling/test/tools-acceptance.test.mjs`), on the composed run:
     - a `shell` call past its deadline that the kernel's kill ends settles `timeout`/`hard`/unacknowledged, equal to `kernel.interrupt.applied`, and the model's view of the call agrees with the ledger;
     - one that ends in the grace settles `cooperative`, and a stop before the marker commits none;
     - a mutant settling with `timeoutOutcome` fails the first case, and one that withholds the signal from the gate's `dispatch` fails the second.
5. **The model client's per-run ports and the call recorder** (D-T44-8, whole, with `identify`'s charge and enforcement records by ruling 0 for T94d, point 5).
   - **The per-run client.** Each run's `env.model` is T94b's model route, `model(request)` over `buildModelRoute` (ADR-299 decision 11; `model-route.ts:76–109`). Its requests reach the broker's route base over the URL join and the dispatch gate's path check ADR-299 decision 13 records (`client.ts:216–224`). This ticket fills `ModelRouteRequest`'s `identify` and `content` (`model-route.ts:33–46`), which ADR-301 decision 12 lists as T94d's stand-ins, inside `startComposedRun` (`composed-run.ts:166`):
     - `content`: the `CallContent` port (`seams.ts:54–70`) composed from the run's content writer (`request`, `capture`; `content.ts:88–107`) and the store's reader (`content`; `ledger.ts:240–246`), late-bound to the writer `opened` hands over;
     - `identify` (`client.ts:80–98`): the run, the committed `model.call.requested` record as the usage observation, and the charge and enforcement records of the run's guard reservation for that attempt.
       - `identify` is synchronous and is called when each terminal is built (`client.ts:401–433`), so the ADR states how it names records the kernel committed (ADR-167's revisit trigger, :46). The ADR states how the composition learns the committed refs, for example `RunWriter.head` (`contracts/src/run/seams.ts:59–60`), the writer `opened` hands over, or the guard factory's sink. ADR-301 decision 4 rejects only an `sdk` wrapper that reorders the header's producers. Any wrap of the ledger seam `identify` needs is assembly code, which the ADR classes and records for REC.2.
       - For a call refused before `start` (`client.ts:470–483`), no request record exists. The ADR states what `identify` names then, or the stop rule fires.
       - D-T44-8's 2026-11-16 note routed the charge and enforcement records to T64, which never landed them. This ticket takes them, and the ADR records the reading (ruling 0 for T94d, point 5).
   - **The call recorder** (`CallRecorder`, `kernel.ts:288–296`) replaces ADR-301's stand-in `ComposedRunSeams.calls`. It is `model`'s `requestedDraft`, `completedDraft` and `failedDraft`, with each terminal record's structural artifacts stored through the run's content writer before the draft returns (`records.ts:63–72, :146–287`). Each requested record carries the credential mode the kernel hands it, the route's handle's kind (`kernel.ts:1368`). The recorder stays at `model.call.requested` revision 1. T94g takes revision 2, over the assembler's chunk manifest (D-T66-5; the coordinator's ruling 0 for T94g, point 4).
   - **The request body.** `model.call.requested@1`'s `request` is a required content reference (`bodies.ts:263`; `records.ts:161`), and the kernel asks every call for `digest` only (`kernel.ts:1424`), so `start` carries no stored body to reference. Only `digest+artifact` sets `start.request.ref` (`client.ts:563–583`), and `model`'s own tests fake it (`model/test/support.ts:114`). By the coordinator's ruling 0 for T94d, point 2, narrowly:
     - the run's request-body capture is a `KernelDeps` member, an object in `KernelDeps`, never `config`, which the bound plan supplies (ADR-193:15), so no plan digest moves. The composed run asks `digest+artifact` (K4 §3.3, "request bodies by policy");
     - so the recorder's `request` is the stored body's manifest reference from `start`;
     - the kernel's default stays `digest`. The member is shown by a test that is red first, `kernel` moves as the gate sizes it, and the ADR records it against ADR-193.

     No other `kernel` change is allowed. The member stays once landed: T94g's ADR states whether the composed path still asks for it after revision 2 (the coordinator's ruling 0 for T94g, point 4). The route's client already sets every call's credentials over the caller's (`model-route.ts:102–107`), but rewriting the kernel's capture option the same way would put a policy in `sdk`, so it is rejected (§12.6).
   - **The tests,** on the composed run over SQLite, with T94b's model route on `replayExchanges` and fake credentials:
     - the replay fetch shows no request before `model.call.requested` commits;
     - every terminal record cites that record as its usage observation, and the guard's reservation as its charge and enforcement;
     - the requested record's `request` resolves through the reader's `request`, byte for byte, and its `credentialMode` reads `brokered`;
     - the records are valid against their registered schemas;
     - a mutant `identify` naming another record fails the observation case; with `content` unbound, a `digest+artifact` call is refused `content_missing` (`client.ts:496–500`);
     - the kernel's own test, in `packages/kernel/test/`, red first: a run given the capture member asks `digest+artifact`, and one without it asks `digest`.

     The broker client's per-run deps stay ADR-301's listed stand-ins: the admission deps T94e's; the decider, `mint` and `revoke` T94j's; and the lease gate, the sidecar's in-child `leases` and `estimate` with `renew` and `interrupt`, T94m's (ADR-299 decision 12; the coordinator's ruling 0 for T94e, point 1, and ruling 0 for T94j, point 1).

   (REQ-DX-110)
6. **The composed cells** (D-T64a-1's rest; D-T90a-2's command-path clause).
   - **The cells,** each from T64a's deliverable 3 table (T64a's contract, :78–86), on the composed run with a scripted model (T94b's recorded-exchange route). The cells marked D-T46-7 are met by T94c (D-T46-7 DONE), and the widening user file by T94a (the row's notes):
     - **in `sdk`'s suite,** in ADR-301 decision 12's form: the composition's `sandbox` field is a listed stand-in, `sandbox`'s own `createSandbox` over a test-local `SandboxProvider` on testkit's exec and probe fakes, so the stand-in is only the macOS provider and the core is real:
       - a workspace or project layer cannot widen (T64 AC8): a repository layer in `RunAdmission.layers` (`ComposedRunRequest.admission.layers`) that widens is refused `widening_layer` at admission (`admit.ts:110–122`), with no command. That is the row's composed half, the policy layer (T64a's contract, :82); the composition carries no sandbox settings layer (`sandbox.ts:305`), and T46's suite covers `resolveSettings`;
       - sandbox configuration cannot re-enable a policy-denied tool: under a permissive sandbox setting, a call the run's policy forbids is denied by deliverable 8's decision point, with its basis, and no command. The ADR names where the permissive setting enters the run, or the stop rule fires;
     - **on real `/usr/bin/sandbox-exec`,** in `tooling/test/`, in T89a's pattern, over the real-backend harness deliverable 8's first item builds:
       - network denied, a read outside the workspace and allow-list denied, and the host environment absent, each as a built-in `shell` call under the compiled profile, in T61's `LOCAL_CASES` form;
       - authority's compiled profile rendered and enforced in one run: the protected set denied, and `git commit` succeeding in the workspace;
       - the read-only or plan mode's variant pick with HOST-03d's joint observation, observed as ADR-222 decision 6 reads it: the shell call refused by the tool set, and a kept call's write denied by the read-only-workspace profile. `ComposedRunRequest` carries no run mode, so `KernelDefinition.mode` (`kernel.ts:253–254`) is never set on a composed run (`composed-run.ts:68–89, :388–394`). This ticket adds the run's mode to the request (Notes, point 2).
   - **The command path** (D-T90a-2, its first clause). On the composed coding run, `verify-retry` around `tool-loop`, admitted under the macOS backend's real probe, runs the model's built-in commands through the permit's handle (`placementHandle`, ADR-301 decision 3) into the sandbox. The test command's run in the real sandbox is deliverable 8's first item, and a resumed run's command path, with `ResumeBinding.probes`, is T94f's.
   - **No cell is claimed live.** Each is fixture-verified. REQ-POS-209's and REQ-POS-1306's legs are D-T64a-2 to -5 (T102, T121).

   (REQ-DX-110)
7. **Moved to T94j** by the coordinator's ruling 0 for T94d, point 3 (`docs/planning/work/_coordinator/2026-11-29-T94d-ruling-0.txt`, SHA256 `95089638e4cf985d0f6e0d8bfb441309fa3f049c78075cb52e6b2e2443e59a91`), as the coordinator's ruling 2 for T94f, point 1, places it (`2026-11-30-T94f-ruling-2.txt`, SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a`), with AC7: D-T89a-4's T94 half, strong verification's `protection` and `capture`.
8. **T94c's two cuts,** both taken to this ticket by the coordinator's ruling 1 for T94c's worker (`2026-11-30-T94c-worker-ruling-1.txt`, SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`). Each is cited from T94c's committed contract at 1eb1297, never restated:
   - **First, the real-`sandbox-exec` case:** T94c's deliverable 4's last test (:220), its deliverable 8, D-T61-4's imported-secret refusal (:282–285), AC4's second clause (:385) and AC8 (:406).
     - This ticket builds the composed run's real-backend harness in `tooling/test/`, in T89a's pattern, beside T94b's `sdk-macos.test.mjs`. Deliverable 6's real cells extend it.
     - The admission and the command handle are ADR-301's (decisions 3 and 5). The off-macOS case on the real `sandbox(request)` stays T94c's, in `sdk`'s suite (worker ruling 1, cut 1).
   - **Second, the decision point:** T94c's deliverable 5 (:223–231) with AC5 (:388–393), carrying D-T55-6's three composition bindings and D-T87a-6's real-authority clause.
     - It replaces ADR-301 decision 6's stand-in decide port, `ComposedRunSeams.decide` (`composed-run.ts:100–105`): the run's `env.decide`, the effect gate's `decide` with its `decisionDrafts`, and the guard behind the sandbox core's `authorizations`, through T94c's deferring guard (`composed-run.ts:179–181`), which defers to the point once `RunAuthority` is taken. `env.decide` (`composed-run.ts:424`) and the gate's `decide` and `decisionDrafts` (:333–340) are bound before `RunAuthority` exists, so each defers to the point the same way, as T94c's :205 says of `env.decide`. `DecisionInputs.facts` feeds the point's `facts`, and `ComposedRunSeams.decisions`' `context` stays T94f's stand-in. The gate's `decide` answers a tool call with the kernel's decision for it, and decides itself only an effect the kernel did not decide, such as the validator's or the materialisation's, as the harness's router does (`coding-run.mjs:445–452`). So the intent commits with the kernel's decision and not a second one (D-T55-6's 2026-11-19 note; `gate.ts:456`). A test holds that each tool call's committed decision names the authorization its command carries, and a mutant whose gate re-decides fails it.
     - The validator's command keeps the authorization its own effect was minted (ADR-301 decision 6). D-T87a-6's real-authority clause is the real point deciding that effect.
     - D-T55-6's `current` is T94f's, and its `requirements`, the decide-time ask's record and `approved` are T94j's, with the approval flows (the coordinator's ruling 0 for T94f, point 2).
9. **Host safety** (START's rules).
   - **No network and no model call.** The model route is T94b's over `replayExchanges`, with placeholder headers. Every test file, and every child a test forks that dials, loads a no-network guard first, `sdk`'s where it has one.
   - **Fake credentials only** (`fakeCredential`, T3's convention).
   - **No real home, environment or policy files.** Every root, home, policy file, git configuration and store is under a per-test temporary root, removed after. Git runs with its own HOME and `GIT_CONFIG_GLOBAL=/dev/null`. No test passes Node's own environment object.
   - **Children.** A child is killed only by the test that started it, by its pid or the process groups the fence registry recorded.
   - **Real `sandbox-exec`** runs only in `tooling/test/`, in T89a's pattern, over the built packages.
   - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules. Its `homedir()` mutant still fails it.
10. **The seam, and the stop rule.**
    - **This ticket adds:** deliverables 1 to 6 and 8, their tests, and two ADRs (AC12).
    - **It changes only these, each as its deliverable states:**
      - in `sdk`, `startComposedRun`'s request and seams, only to replace ADR-301 decision 12's T94d stand-ins with this ticket's bindings, to add `output` and `registry` as optional seam members and pass them, and to add the run's mode to the request (ruling 3 for T94d, points 1 and 2). `sdk` moves as the semver gate sizes it;
      - in `kernel`, only the request-body capture member (ruling 0 for T94d, point 2); no other `kernel` change;
      - each dependent's peer range, only as the gate's verdict moves it.
    - **It changes none of these:**
      - any other export, value or test assertion ADR-296 to ADR-301 name, beyond adding this ticket's exports in T94's form;
      - T93's or T93a's data, or any plan digest of a shipped definition;
      - anything under `packages/contracts/`, `tooling/registry/kind-fields.json` or a committed schema;
      - any `src` under `ledger`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `tools-mcp`, `verify`, `context`, `compose`, `deployment`, `sandbox`, `strategies`, `instructions` or `testkit`;
      - `sdk`'s dependencies, `package-graph.csv`, or `pnpm-lock.yaml` beyond regenerated peer ranges;
      - `packages/sdk/README.md` (T94m's, the docs page; the coordinator's ruling 0 for T94i, point 1).
    - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
      - `identify` cannot name the committed request record and the guard's records, or name anything for a call refused before `start`, without a `kernel`, `model` or `budget` change;
      - the capture member is not red first, or the request body needs another `kernel` change;
      - the adapter cannot settle with the stop the kernel applied, in every order, without a `kernel` change;
      - a name ADR-299 or ADR-301 gives is missing, or behaves otherwise than the ADR states;
      - replacing a stand-in needs a change to `startComposedRun` beyond the three this deliverable allows;
      - a composed cell needs a policy, profile, setting or tool the shipped definitions and test layers cannot give.
11. **Records.**
    - Two ADRs (AC12).
    - **The deferral rows** (AC11):
      - D-T68-5 and D-T90b-5 are flipped DONE under the date rule, or carry their met-not-flipped note;
      - D-T44-8 is flipped DONE under the date rule, or carries its met-not-flipped note. Its note records that the records its 2026-11-16 note routed to T64 never landed, and that T94d took `identify` whole (ruling 0 for T94d, point 5);
      - D-T64a-1 is flipped DONE under the date rule with T94a's, T94c's and this ticket's evidence, or carries its met-not-flipped note, or, under the plan-check cut (Notes, "Size"), a dated note naming T94m's cells;
      - D-T69-5 takes a dated note and stays OPEN for its spill revision (T94e), its re-executed edit (T94f) and its later request (T94g);
      - D-T69-6 takes a dated note and stays OPEN for REC.2's ruling and LV-10's INJ-10l (T105);
      - D-T90a-2 takes a dated note and stays OPEN for `ResumeBinding.probes` (T94f);
      - D-T65-5 takes a dated note naming its output-check and stop-signal clauses met here, and stays OPEN for its input port (T94h) and its approval waits and timer (T94j);
      - D-T61-4 takes a dated note naming its imported-secret refusal met here, and stays OPEN for its fingerprint refusal (T94e) and its fence record's read-back (T94f);
      - D-T55-6 takes a dated note naming its three composition bindings met here, and stays OPEN for `current` (T94f) and its approval clauses (T94j);
      - D-T87a-6 takes a dated note naming its real-authority clause met here, and stays OPEN for its takeover clause (T94f);
      - D-T94-1 takes a dated note naming this ticket's items and their evidence, with no flip.

      No row is deleted.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the ticket that closes it, the split's last insert, T94m (the coordinator's ruling 0 for T94i, point 1).
    - **The move.** The run ledger and the PR body record it. These items came here by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as the coordinator's rulings 0 and 1 for T94c amend it (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`; `2026-11-29-T94c-ruling-1.txt`, SHA256 `a5ce26eef99fdfda2beef174bb9ee97b26624fee21188fab22aab72a68f3d123`), by the coordinator's ruling 1 for T94c's worker (`2026-11-30-T94c-worker-ruling-1.txt`, SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`), and by the coordinator's rulings 0 to 2 for T94d (`2026-11-29-T94d-ruling-0.txt`, SHA256 `95089638e4cf985d0f6e0d8bfb441309fa3f049c78075cb52e6b2e2443e59a91`; `2026-11-29-T94d-ruling-1.txt`, SHA256 `eae248ef8a0db20c5d17343cdf71487adb0e2bd6f230ffad8a0629559f24bae8`; `2026-11-30-T94d-ruling-2.txt`, SHA256 `2c94101b71cfdad1433582a8e25fdcd31f5f07a967da2f5fe227d2131eb27d3c`), and its ruling 3 (`2026-11-30-T94d-ruling-3.txt`, SHA256 `838696dd3b0e783f4df9c9581ddf0ba23af59461a0e5c421bf652f6059795f58`).

## Out of scope

- **Everything T94 to T94c hold:** the re-export surface and the default compositions' assembly; the sidecar, the placement table and the policy-file reader; `LiveCoreComposition`'s fields, the start order, the host port, `sandbox(request)` and the model route, with its URL join and the dispatch gate's path check (ADR-299 decision 13); `startComposedRun`, the plan store, the command handle, the instance producers, the admission, the recorder, the materialise hook with `SandboxHandle.open`, and the completion gate's binding (ADR-301); `definitionComponents`' `validator` filler (T94c's).
- **T94e (95e), spend and secrets:** D-T69-5's spill revision, `effects.effect.settled` revision 2 with its composed case, registered after T94e's own revision (ruling 2 for T94d, point 3, as amended); the request's admission bound and the tariff; D-T36-6 and D-T77a-1's fraction and funding, so the guard's journal sink (this ticket's `identify` reads the guard's run records, never its journal); D-T59-5's admission deps; D-T32-5 whole; REQ-SEC-440's and REQ-SEC-521's composed bindings; D-T61-4's fingerprint refusal.
- **T94f (95f), resume and takeover:** D-T69-5's re-executed edit; D-T90a-2's `ResumeBinding.probes`; D-T55-6's `current`; D-T87a-6's and D-T89-5's takeover clauses; D-T61-4's fence record's read-back; D-T94c-1.
- **T94g (95g), the context plane and instructions:** D-T69-5's later request, reading the binding T94e's revision commits; D-T66-5's assembler and `model.call.requested` revision 2; `definitionComponents`' `instructions` filler; D-T54-4's strict warning.
- **T94h (95h), the engine over the real store:** with D-T65-5's input port.
- **T94i (95i):** the `eval` field, S0 and the census.
- **T94j (95j), the broker's decider, `mint` and `revoke`, and the approval flows:** those of D-T59-5's run-time clauses; D-T55-6's approval clauses; D-T65-5's approval waits and timer; D-T89a-4's T94 half.
- **T94k (95k), skills, MCP and trust:** D-T82-4 whole, with the MCP stub and placement this ticket's plane leaves out; D-T80-5's `{ part: "trust" }` producer.
- **T94l (95l), content release and data governance** (the coordinator's ruling 0 for T94h, point 1).
- **T94m (95m), the split's last insert:** the docs page, `packages/sdk/README.md`; the lease gate, the sidecar's in-child `leases` and `estimate` with `renew` and `interrupt` (REQ-SEC-413 whole; ruling 0 for T94j, point 1); the shared overflow. It closes D-T94-1 and REQ-DX-110, with REQ-DX-110's LV-01 leg row (the coordinator's ruling 0 for T94i, point 1).
- **Earlier parts:** the pipeline and built-ins (T68, T69), the model client (T44), the kernel's seams (T51, T64a, T65), the handles (T52), the decision point (T55).
- **The live closures:** REQ-DX-110 on LV-01 (T101, then T121); D-T69-1 (T101); D-T64a-2 to -5 (T102, T121); LV-10's INJ-10l (T105).

## Acceptance criteria

- [ ] AC1 — The tools plane (deliverable 1).
  - Over SQLite, each proposed call has exactly one recorded outcome, and a rejected call is `tools.call.rejected` under producer `tools`, its raw call readable back.
  - A repaired call's stored preview names its rules and model id, and a nested call's intent names its parent's ordinal.
  - A read-only run's surface keeps no tool above `observe`. The stand-in-plane case fails.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The final-output check (deliverable 2). A declared final output is typed by the bound check, repaired only within the bound, and never accepted when cut at `max_tokens`. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The built-ins (deliverable 3).
  - An edit runs through `permit.exec` with the permit's authorization, and its marker records `prepare`'s pair; a create records none.
  - An over-budget output is refused typed by `bind`, with no handle printed and no binding on the run.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The kernel's applied stop (deliverable 4).
  - A `shell` call the kernel's kill ends settles `timeout`/`hard`/unacknowledged, equal to `kernel.interrupt.applied`, and the model's view agrees with the ledger.
  - One that ends in the grace settles `cooperative`, and a stop before the marker commits none.
  - Both mutants fail.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The model client's per-run ports (deliverable 5).
  - No request reaches the replay fetch before `model.call.requested` commits. Every terminal record cites it as the usage observation, with the guard's reservation as charge and enforcement.
  - The requested record's `request` resolves byte for byte, and its `credentialMode` reads `brokered`. The records are schema-valid.
  - The `identify` mutant fails, and an unbound `content` refuses `content_missing`. The kernel's capture member was red first.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The composed cells (deliverable 6).
  - In `sdk`'s suite: a widening repository layer is refused with no command, and a policy-denied tool stays denied under a permissive sandbox setting, entering where the ADR names.
  - On real `sandbox-exec`: network, a read outside the workspace and the host environment are denied or absent under the compiled profile; the protected set is denied and `git commit` succeeds; HOST-03d's shell write, on a run started in read-only mode, is refused by the tool set and by the read-only-workspace profile, as ADR-222 decision 6 reads it.
  - `verify-retry` around `tool-loop` runs the model's commands through the permit's handle in the real sandbox.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Moved to T94j (ruling 0 for T94d, point 3; ruling 2 for T94f, point 1).
- [ ] AC8 — T94c's two cuts (deliverable 8), each by T94c's AC as cited: AC4's second clause and AC8 on the real backend; AC5 with the real decision point replacing the stand-in decide port, each tool call's committed decision naming the authorization its command carries (the re-deciding mutant fails), and the validator's effect decided by the real point (D-T87a-6's real-authority clause). *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Host safety (deliverable 9).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every dialling child loads the no-network guard, git runs with its own HOME, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC10 — The seam (deliverable 10).
  - A `git diff` against T94c's close shows changes only where deliverable 10 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` finding.
  - T93's, T93a's and T94's to T94c's tests pass unchanged, except the export lists they hold and the stand-ins this ticket replaces. krn-224's `sdk` reading is still pending.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC11 — The records (deliverable 11).
  - D-T68-5, D-T90b-5, D-T44-8 and D-T64a-1 are flipped DONE under the date rule, or carry their met-not-flipped notes (D-T64a-1, under the plan-check cut, its note naming T94m's cells). D-T44-8's note records `identify` taken whole.
  - D-T69-5, D-T69-6, D-T90a-2, D-T65-5, D-T61-4, D-T55-6 and D-T87a-6 take dated notes naming the clause met here and the rest's owner, and stay OPEN.
  - D-T94-1 takes its dated note.
  - The PR and the run ledger record the move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC12 — Two ADRs, the next free numbers after ADR-301.
  - **The composed run's tools plane and model ports.** It records:
    - the plane's function and name, its intake context, the adapter and the producer;
    - the output check's schema store, and `output` and `registry` passed by `startComposedRun`;
    - the built-ins' config, the precondition, the spill seam's late binding, and `bind`'s refusal until T94e's revision;
    - the applied stop, the stop signal on the gate's `dispatch`, how the adapter tells `cooperative` from `hard`, the settle-against-grace race for REC.2, and D-T69-6's reading for REC.2;
    - the per-run client's `identify` and `content`, how `identify` names the committed records and how the composition learns them, what it names for a call refused before `start`, the T64-routed records taken whole (ruling 0 for T94d, point 5), and the call recorder;
    - the request-body capture member, against ADR-193 (ruling 0 for T94d, point 2), and the rejected `sdk` option rewrite;
    - each composed cell, the scripted exchanges, the test layers, the run's mode on the request, and where the permissive sandbox setting enters the run;
    - every stand-in it replaces, by ADR-301 decision 12's name, and every stand-in it leaves, with its insert.
  - **The composed run's decision point and real backend** (T94c's two cuts). It records the point's `config` (approval deadline, permit validity) and its three uses replacing ADR-301 decision 6's stand-in, the real-backend harness, and the imported-secret refusal's path through the admission seam.
  - Each notes that its items land here by the rulings deliverable 11 names. Each point where the spec, K2, K3, K4 or ADR-222 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC13 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` pending;
  - `pnpm api` drift and semver: `kernel` and `sdk` as the gate sizes them, each dependent peer range following;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown, and each real-`sandbox-exec` case's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3; T94c ruling 0, point 1). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed run's tools plane, its final-output check, the model client's per-run ports and call recorder, its decision point, and the composed cells on the real backend, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and the split's last insert, T94m, closes it (the coordinator's ruling 0 for T94i, point 1).

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part: the request-body capture in `kernel`, and the pipeline, built-ins, handles and decision point in `tools`, `context` and `authority`;
- **enforced safety by default**: every command runs through the permit's handle and carries an authorization the run's real decision point minted; a policy-denied tool stays denied whatever the sandbox setting; no layer widens; a read-only run keeps no write tool; no command while an imported secret is in the orchestrator's environment;
- **one ledger identity**: each call's outcome, rejection, decision and model record on the run's own stream, over one SQLite store per scope;
- **secrets**: fake credentials only, brokered handles only; no value logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01, LV-03 or LV-10 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, schema ids and handle forms exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two (AC12). Their consumers are:
  - T94e to T94m, which bind the rest of the composed run over this plane, these ports and this decision point;
  - T95, whose flows run composed runs; T100, whose dry runs use the model route; T101, T102, T104 and T105, which run the legs over it;
  - REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8);
  - SD-085, SD-086, SD-088 (T44); SD-114 (T55); SD-136, SD-137, SD-138 (T68); SD-139 (T69); SD-145 (T90);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182, SD-200 (T94a).
- **Kit:** none. `sdk` is a composition, and its census and S0 are T94i's.
- **The requirement index** (form A, as T94a to T94c use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp:** REQ-KRN-416 and REQ-POS-602 (T68's), REQ-KRN-421 (T69's), REQ-KRN-317 (the model part's), and REQ-POS-209 and REQ-POS-1306 (T64a's). Each landed at its own layer, and its legs are its own rows. The PR names each binding.
- **Ruled** by the coordinator's ruling 0 for T94d: the `kernel` capture member, narrowly (point 2); D-T89a-4 out (point 3, now T94j's); D-T65-5's stop signal here (point 4); `identify` whole (point 5). By ruling 2 for T94d: T94c's two cuts here (point 2), and the spill revision to T94e (point 3, as amended; the coordinator's ruling 2 for T94g, point 1). By ruling 3 for T94d: `output` and `registry` as optional `startComposedRun` seams (point 1), the run's mode on the request (point 2), and the plan-check cut to T94m (point 3). By ruling 0 for T94i, point 1: the closes at the split's last insert, T94m.
- **Ruled by ruling 3 for T94d** (notes.md § 15 gives the evidence):
  1. **`output` and `registry`.** ADR-301 decision 12 lists "the tools plane, the output check and the registry" as T94d's stand-ins, but `ComposedRunSeams` picks neither `output` nor `registry` (`composed-run.ts:90–93`), so no composed run has either today. So this contract adds both, as optional members, to `startComposedRun`'s seams, binds them and passes them to the kernel's deps; the ADR records the gap against ADR-301 (point 1).
  2. **The run's mode.** `ComposedRunRequest` carries no run mode, and `startComposedRun` sets no `KernelDefinition.mode` (`composed-run.ts:68–89, :388–394`). So no composed run can start read-only, which HOST-03d's cell and the variant pick need. This contract adds the mode to the request.
  3. **The plan-check cut's destination: T94m** (point 3), the shared overflow insert (the coordinator's ruling 0 for T94i, point 1), not T94e, which the spill revision puts at about 1,655, so the cut would put it at about 1,885. Nothing between this ticket and T94m needs those cells, since no LV leg runs before T95.
- **Points left to the worker, each recorded in an ADR:** the plane's function name; the plan's schema store; `bind`'s refusal code; how `identify` names the committed records, and what it names for a call refused before `start`; how the adapter tells `cooperative` from `hard`; the capture member's name; the decision point's `config`; the test definition with a declared final output; the scripted exchanges and test layers of each cell; where the permissive sandbox setting enters the run; the run mode's request member.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 1eb1297;
  - ADR-296's, ADR-299's and ADR-301's names (`startComposedRun`, `ComposedRunSeams`, `placementHandle`, `runAdmission`, `runRecorder`, `materializeHook`, `SandboxHandle.open`, `buildModelRoute`, `ModelRouteRequest`, `sandbox(request)`, and ADR-301 decision 12's stand-in list);
  - spec:1945, :2820, :2825–2826, :3042, :3081 and :4472; K2 §6.3; K4 §3.3; ADR-222 decision 6.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90; T94c's run ledger, gate run 3).
  - Regenerate the API reports after the last edit (chain notes, T68).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Git, where a test needs it, runs with its own HOME and `GIT_CONFIG_GLOBAL=/dev/null` (chain notes, T61).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69 and T89; T94c's run ledger).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
- **Size.** This contract's figures give about 1,710 changed lines raw (about 1,450 to 1,970), against a read budget of about 1,750. By deliverable:
  - 1, the tools plane, with `registry` passed: about 195 in `src/defaults/` and 140 of tests, about 335;
  - 2, the output check, with `output` passed: about 35 and 60, about 95;
  - 3, the built-ins: about 50 in `src/defaults/` and 50 of tests, about 100;
  - 4, the applied stop and the stop signal: about 25 and 80, about 105;
  - 5, the model ports and the recorder: about 150 in `src/defaults/`, 10 in `kernel`, and 160 of tests, about 320;
  - 6, the composed cells, with the run's mode: about 85 in `sdk` and its suite and 280 in `tooling/test/` (the real cells about 200, the command path about 30, the harness's growth about 50), about 365;
  - 8, T94c's two cuts: the real-`sandbox-exec` case about 260 beyond the harness growth counted in 6, and the decision point about 120 (T94c's plan check: about 310 and about 120), about 380;
  - 9, the scan's additions, about 10.

  The ruling's figure was about 1,625: my earlier 1,815 with both of T94c's cuts, less the spill revision's 190. This count is about 85 higher. Deliverable 3's remaining tests (about 50) were inside the spill figure before, and the two `startComposedRun` additions (points 1 and 2) add about 35.

  Recent tickets ran 17–90% over their plan checks; T94a and T94b ran 54% and 59% over their plans (T94c review 2, finding 12), and T94c landed about 2,627 against its plan check's 1,690. The centre is at 98% of the read budget. If this ticket's own plan check sizes it raw over about 1,750, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut. The remaining cut:
  - **Deliverable 6's real-`sandbox-exec` cells,** about 230, to T94m, which has the tools plane and the real backend by then (ruling 3 for T94d, point 3). A ruling that cuts it leaves deliverable 6's `sdk`-suite cells, the command path and deliverable 8's real case here, about 1,480. Not T94e: about 1,655 with the spill revision (the coordinator's ruling 2 for T94g, point 1), it would then be about 1,885, over the read budget (Notes, point 3).
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750).
  - The coordinator accepted the eight-way cut it proposed (T94 ruling 1).
  - T94c's drafter found its slice about 3,600 raw, and the coordinator cut it in three, giving this ticket the tools plane (the coordinator's ruling 0 for T94c; D-T94-1's dated note).
  - The coordinator's rulings for T94d moved D-T89a-4 out and the spill revision to T94e, and T94c's plan check sent its two cuts here.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-11-30: the spill seam's `bind`, which deliverable 3 refuses `spill_unrecorded` until T94e's revision, now stores its binding through `effects.effect.settled` revision 2. That revision lands in T94e, the run-time insert at chain row 95e of `00_MANIFEST.md` (`095e_T94e__spend-and-secret-bindings.md`; see that manifest's `## Plan extensions` line of 2026-11-30T18:23:54Z), by the coordinator's ruling 2 for T94g of 2026-11-30 (`2026-11-30-T94g-ruling-2.txt`, a gitignored work file, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`), point 1. So AC3's second clause, and the over-budget assertions of `sdk/test/composed-tools.test.ts`'s case "edits with prepare's digest pair on its marker, creates with none, refuses an over-budget output at bind, and commits each call with the kernel's one decision", read as T94e's stored binding from T94e's close. A permitted call's preview, which deliverable 1 reads before commit, takes its durable home in T94e's `effects.effect.intended` revision 2, by the coordinator's ruling 4 for this ticket's worker (`2026-11-30-T94d-worker-ruling-4.txt`, SHA256 `ec44ad75e4581ffe80c2aa6fd2aeb1000c6ada82ecd4ffbb0b65e770e9048210`), item 2. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's worker ruling 1 for T94g of 2026-12-01 (`2026-12-01-T94g-worker-ruling-1.txt`, a gitignored work file, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`), where this contract gives T94g the later request's `checkPrinted` (:134, :224, :242), the statement of whether the composed path still asks the capture member (:157), D-T66-5's assembler, `model.call.requested` revision 2 or the `instructions` filler (:242), read T94g.1, the run-time insert at chain row 95g after T94g (`095g_T94g.1__context-plane-composition.md`). Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the decider, `mint` and `revoke` (:96, :166, :245), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). Where they give T94j D-T89a-4's T94 half, with deliverable 7 and AC7 (:25, :96, :182, :245, :284, :371), read T94o, the split's last insert, chain row 95o, by the coordinator's ruling 2 for T94j.1 of 2026-12-02 (`2026-12-02-T94j.1-ruling-2.txt`, SHA256 `dee61d4b13ebef5214f59108fce1d7987747cf8f82f7f4f8db91545b1ade0789`), point 4. The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract gives T94k skills, MCP and trust, D-T82-4 whole with the MCP stub and placement, or D-T80-5's `{ part: "trust" }` producer (:39, :96, :103, :246), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Where its note of 2026-12-01 gives T94k the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close (:414), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T82-4 whole, or D-T82-4 less its refresh clause, that clause is T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z): each MCP connection refreshed before each model request, the changed surface recorded before it with its `refresh_prefix` edit and install check, and each changed summary appended, never rewritten, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what the notes above give T94k.2, a skill script's execution (D-T81-5's script clause) goes to a later insert with an `authority` change, and the budget notice (D-T67-3's notice clause) to T94o (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), points 3 and 7. Nothing else here changes.

> Amended 2026-12-02: deliverable 6's real-`sandbox-exec` cells, which this contract's plan-check cut sends to T94m (:223, :299, :375, :402), are T94n.3's, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.2, by the coordinator's ruling 0 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-0.txt`, a gitignored work file, SHA256 `b058d861126ff2f013dffa4a3823ea988bbf3b0257700165a2e52ef367d495a5`), point 1, over its plan. T94m (`095m_T94m__lease-gate.md`) holds the lease gate. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 6 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-6.txt`, a gitignored work file, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`), point 1, where this contract or its notes name T94m for the client's `turn` or `interrupt`, the refusal count by turn, the third same-reason refusal's turn interrupt and the cases that reach one, or the in-flight stop (D-T94h-1), read T94m.2, the run-time insert at chain row 95m of `00_MANIFEST.md` after T94m.1 (`095m_T94m.2__turn-and-interrupt.md`). The lease gate, with the in-child `leases` and `estimate` and the client's `renew`, stays T94m's (`095m_T94m__lease-gate.md`). Until T94m.2 lands, no `turn` is pushed and `interrupt` stays unbound. Nothing else here changes.
