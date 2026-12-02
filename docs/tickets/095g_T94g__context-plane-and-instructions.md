# T94g — The composed run's context plane: the compaction chain and the assembler in the model step, the recorded request and the instruction set

- **Sequence:** 95g of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f
- **Run:** `implement-spec spec=docs/tickets/095g_T94g__context-plane-and-instructions.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the seventh of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1). T94 kept the surface (ADR-296). The inserts before this one have landed:
- T94a: the custody+broker sidecar and the policy-file reader (ADR-297, ADR-298);
- T94b: the `LiveCoreComposition` assembly (ADR-299);
- T94c: the composed coding run's start, with each later seam a listed stand-in (ADR-300, ADR-301);
- T94d: the tools plane, the model client's per-run ports and the real-backend decision point (ADR-302, ADR-303);
- T94e: spend and secrets at admission, and the spill revision (ADR-304, ADR-305);
- T94f: resume and takeover (ADR-306 to ADR-308; PR #126).

T94 ruling 1 gave "context, instructions, skills, MCP and trust" eleven rows, then lettered T94e; the coordinator's ruling 0 for T94c re-lettered it T94g. This contract's drafter sized that scope at about 2,900 changed lines raw against the read budget of about 1,750 (Notes, "Size"). The largest single item is a `kernel` change the rows assume but no landed ticket made: the kernel cannot await the assembler, run a compaction before a model step, take a `compact` directive or retry an overflow (deliverable 1).

So the coordinator's rulings for T94g cut the scope, with the letters of ruling 0 for T94o:
- skills, MCP and trust, with D-T67-3, go to T94k (ruling 0 for T94g);
- `inspect`'s views (D-T52-7), the strict warning (D-T54-4) and the byte scan (D-T53-3) left T94k as its cut 1, to T94n (rulings 0 and 1 for T94g; ruling 0 for T94o);
- the spill revision, which ruling 2 for T94d sent here, went on to T94e (ruling 2 for T94g), so the `kernel` change stays whole here;
- REQ-DX-110's close, with its LV-01 leg row, D-T94-1's close and the `sdk` docs page are the split's last insert's, T94o's (ruling 0 for T94o).

This ticket keeps the context plane of the composed run's model step:
- the kernel drives the plan's compaction chain at K1's points and awaits its message projection (D-T75-3, D-T76-3; REQ-KRN-519 to -521). This is a `kernel` change, form (b) by ruling 0 for T94g, point 2;
- the message projection is the plan's assembler over the run's P-transcript (D-T66-5; ADR-260 decision 9), and a later request prints a spilled handle only once its binding has committed, reading the binding T94e's revision commits (D-T69-5's later-request clause);
- each assembled request is recorded as `model.call.requested` revision 2, with its stored assembly and request-body chunks, through an additive `model` builder (D-T66-5; ruling 0 for T94g, point 3). Its `adapter.kind` admits `model-aisdk`'s landed adapter kind (the coordinator's ruling 6 for T94d's worker; ruling 3 for T94g, point 4);
- the compaction chain and the real state port are bound from the plan, with the summariser's composition half (D-T75-3 and its note of 2026-11-20; D-T76-3);
- the run's instruction set is compiled through the host port and committed before first use, and a resumed run rebinds it from the stored set (D-T66-5; ADR-299 decision 12). With T94c's producers, the `compact` and `instructions` instances' events carry their instance ids (REQ-RUN-216's composed binding);
- a resumed run's projection refolds from the transcript (D-T78-4's refold clause, by the coordinator's ruling 0 for T94f, point 5), through T94f's shared builder.

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). Every mechanism this ticket adds lives in the part that owns it: K1's loop points in `kernel` (deliverable 1), revision 2's builder in `model` and its `adapter.kind` pattern in `contracts` (deliverable 3).

This ticket was inserted at run time after T94f. Its code citations are at T94f's close, e07b6a6 (PR #126; base t94e), by the coordinator's ruling 3 for T94g, point 1. The versions there are contracts 0.35.3, authority 0.9.0, kernel 0.9.1, sandbox 0.8.0 and sdk 0.5.0, with `sdk`'s peers `authority ^0.9.0` and `sandbox ^0.8.0`. The names T94c to T94f supply are cited as landed, by ADR-300 to ADR-308. The worker re-confirms:
- every file, symbol and line against the tree it starts from;
- every T94 to T94f name against ADR-296 to ADR-308 and their landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the owed-row table's rows for this ticket's ids;
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "MOVES TO SEVEN RUN-TIME INSERTS", its T94e entry;
  - the coordinator's rulings 0 and 1 for T94c, `2026-11-29-T94c-ruling-0.txt` (SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`; point 1, the re-lettering) and `2026-11-29-T94c-ruling-1.txt` (SHA256 `a5ce26eef99fdfda2beef174bb9ee97b26624fee21188fab22aab72a68f3d123`);
  - the coordinator's ruling 1 for T94c's worker, `2026-11-30-T94c-worker-ruling-1.txt`, SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`: both of T94c's cuts went to T94d;
  - the coordinator's rulings 0 and 2 for T94d: `2026-11-29-T94d-ruling-0.txt` (SHA256 `95089638e4cf985d0f6e0d8bfb441309fa3f049c78075cb52e6b2e2443e59a91`), point 1, D-T69-5's later request this ticket's; and `2026-11-30-T94d-ruling-2.txt` (SHA256 `2c94101b71cfdad1433582a8e25fdcd31f5f07a967da2f5fe227d2131eb27d3c`), point 3, which took T94d's spill cut to this ticket, from where ruling 2 for T94g sent it on to T94e;
  - the coordinator's ruling 6 for T94d's worker, `2026-11-30-T94d-worker-ruling-6.txt`, SHA256 `e9c51cb4f8e35c349e7adac673a914a46dbbbf058c4d596eb24fcd99de5a9c1f`: the request record's `adapter.kind` goes to this ticket's revision 2;
  - the coordinator's rulings 0 and 1 for T94e, `2026-11-29-T94e-ruling-0.txt` (SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498`) and `2026-11-29-T94e-ruling-1.txt` (SHA256 `010f8b91b38e99cc6953d27660f73c2cce2c95c5b23ba8615aedc900c80a3be6`, point 2: D-T82-4's `PlacementCredentials` clause, which ruling 0 for T94g, point 5, sends to T94k);
  - the coordinator's rulings 0 and 1 for T94f, `2026-11-30-T94f-ruling-0.txt` (SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5`, point 5: D-T78-4's refold is this ticket's) and `2026-11-30-T94f-ruling-1.txt` (SHA256 `c884ed052237939e0e71b024b31c0faed4df1b7c5e7df92dd39ed5f3e7b902b1`, point 5), with T94f's review 1, `docs/planning/work/BUILD/inserts/T94f/review-1.md` (SHA256 `6b965ac6011c9e13cb3f0fd63b196b222f04f27843c79dc78558ec1ba50f7e2f`), finding 5;
  - the coordinator's worker rulings 1 to 3 for T94f: `2026-11-30-T94f-worker-ruling-1.txt` (SHA256 `75e6f3f4d22af2453d76f43732a21f3d55cfd47c20f908c53d3e04ccbe9a3bef`: `kernel`'s `headerProducers` export, and D-T69-5's re-executed edit to T94n), `2026-11-30-T94f-worker-ruling-2.txt` (SHA256 `8f71614e0ab43c3a791c8ad4000a5dc4093d803de91643cf8fcbe6ef23850eda`: `positions.mjs`'s at-least-one-version rule) and `2026-12-01-T94f-worker-ruling-3.txt` (SHA256 `a7181e067c85b967678d46b7150b7f2b9be45b1cce03ea7184e084c219a32e2f`: the durable spill handle's refold case to T94n; D-T94f-2);
  - the coordinator's rulings 0 to 3 for T94g: `docs/planning/work/_coordinator/2026-11-30-T94g-ruling-0.txt` (SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`: the cut to T94k; the `kernel` change, form (b); the additive `model` export; T94d's capture member stays; D-T82-4 whole to T94k; T94f's resume function passing the resumer's views; the size), `2026-11-30-T94g-ruling-1.txt` (SHA256 `7a07f7130e786c0367a4edf12aebe4ba91626cc3c85648a97da371a202562df8`), with review 1 (`docs/planning/work/BUILD/inserts/T94g/review-1.md`, SHA256 `e96962c4d6f1f00be627e034a36f9df8996af897ea2dbb088c15b47df4b77b0b`), `2026-11-30-T94g-ruling-2.txt` (SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`: the spill revision to T94e; deliverable 6 the conditional plan-check cut to T94j), and `2026-12-01-T94g-ruling-3.txt` (SHA256 `8d992cd59e0bb2a8e04ea2caa320e06456b333f562f9b9cab3652b6ad7180b64`: the reading point at e07b6a6, T94f's landed resume, T94e's landed facts, `adapter.kind`, D-T69-5, and the letter map);
  - the coordinator's ruling 0 for T94h, `2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`, and ruling 0 for T94o, `2026-11-30-T94o-ruling-0.txt`, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3`: the letter map through T94o, with the docs page and the closes at T94o and T94n the shared overflow.
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)), with its dated notes from 2026-11-28 on.
- **The landed inserts' contracts** at e07b6a6, cited by path and the SHA256 `git show` gives:
  - T94c ([`095c_T94c__composed-run-start-and-admission.md`](095c_T94c__composed-run-start-and-admission.md), `155b8cff119a1949df5a15ab0dcedd15c233e14e524141622d0ee08a55d8c305`): deliverable 2's stand-ins (the `instructions` filler, and the message projection and the assembler in the model step, both T94g's) and deliverable 3 (the instance producers);
  - T94d ([`095d_T94d__tools-plane-and-model-ports.md`](095d_T94d__tools-plane-and-model-ports.md), `c59b10542004b2258fafb9aef58e6b4ff67df67b80e4e2d51218c3b3fd4222de`): the call recorder at revision 1 and the request-body capture member;
  - T94e ([`095e_T94e__spend-and-secret-bindings.md`](095e_T94e__spend-and-secret-bindings.md), `9a844448a9f38b85f96d996e4bcd8d5f1e21543a54651cda12cd63a5d5caf62c`): the spill revision, whose committed binding deliverable 2's later request reads;
  - T94f ([`095f_T94f__composed-run-resume-and-takeover.md`](095f_T94f__composed-run-resume-and-takeover.md), `7375be19e5d6bb49329c27ed4798d40c6310639d2853543e675fb22e3c623c07`): the resume, which deliverable 6 rests on.
- **What T94 to T94f landed** (re-confirm each by name):
  - ADR-296: decision 4 (`definitionComponents`, the `instructions` filler as "the instruction set, which the host compiles before assembly") and decision 10 (the census's call sites);
  - ADR-299: decision 2 (`store()`), decision 6 (`createCompositionHost`, the one module that reads the host) and decision 12 (the `instructions` filler, T94g's, "any file read through this host port");
  - ADR-300: the strategy form of `context/compact@1` (D-T94-4); ADR-301: `startComposedRun`, the writer `opened` hands over, the instance producers, and the stand-in list, `ComposedRunSeams.project` and `.fillers` among them;
  - ADR-302: the tools plane (`composedToolPlane`, with its compiled `surface`), the recorder over `model`'s builders (`runCalls`), and the request-body capture member;
  - ADR-304 decisions 6 to 8: `effects.effect.settled` revision 2, `effects`' `settleWithSpill`, and the composition's spill seam binding through it;
  - ADR-305: decision 5 (the guard factory, `runBudget`), decision 10 (a refusal after the header suspends the run), decision 11 (the model route's lazy handle, built inside `createRun` after the mint), decision 12 (the removed seam members) and decision 14 (until T94m, a model request through the broker fails closed `budget_unavailable`);
  - ADR-307: decision 1 (`resumeComposedRun` and the shared builder `buildRun`), decision 3 (the resumer's port, passing `TRANSCRIPT` and `HANDLE_TABLE` as `projections`), decision 4 (`headerProducers` over `buildRun`'s `extra`), decision 6 (the decision context, `runContext`, replacing `ComposedRunSeams.validationContext` and `decisions.context`) and decision 9 (`ComposedRunRequest.placement.fence` removed); ADR-308 (its moved cases);
  - the D-T94 rows: D-T94-1 (the moved items, with its dated notes), D-T94-3, D-T94-4, D-T94f-1 and D-T94f-2.
- **ADRs of the parts bound here:** ADR-193 (`KernelDeps`; `config` from the bound plan), ADR-232 (the assembler, revision 2, "the request-body chunks are the assembler's chunks", and its revisit trigger), ADR-251 (the chain; :59, "driving the chain from the kernel's step goes to T94's composed run"), ADR-252 (`ChainDeps.state`), ADR-253 (the state block, INV-K2-1 and INV-K2-2), ADR-254 (the summariser; decisions 1 and 11), ADR-260 (decision 9: the resumed projection's history starts empty, the transcript refolded), ADR-287 (the binders; the kernel builds no other part's object), and ADR-198 and ADR-199 (the instruction set and its records). For the boundary only: ADR-201 (`checkStrictEcho`), ADR-233 and ADR-234, ADR-264, ADR-265 and ADR-270 (T94k's and T94n's).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - bound here, owned elsewhere: [REQ-KRN-519](../2_canonical_spec.md#req-req-krn-519), [REQ-KRN-520](../2_canonical_spec.md#req-req-krn-520) and [REQ-KRN-521](../2_canonical_spec.md#req-req-krn-521) (spec:2638–2640, T75's), [REQ-KRN-523](../2_canonical_spec.md#req-req-krn-523) (spec:2642, T76's), [REQ-KRN-507](../2_canonical_spec.md#req-req-krn-507) (spec:2627, T66's), [REQ-POS-204](../2_canonical_spec.md#req-req-pos-204) (spec:3037), [REQ-POS-300](../2_canonical_spec.md#req-req-pos-300) (spec:3049, the projection as an injected seam), REQ-KRN-317 (what a call records), REQ-KRN-546 (T52's; a handle printed only once bound) and REQ-RUN-216 (spec:1501, T21's);
  - for the boundary only: [REQ-KRN-509](../2_canonical_spec.md#req-req-krn-509), [REQ-KRN-511](../2_canonical_spec.md#req-req-krn-511) and [REQ-KRN-417](../2_canonical_spec.md#req-req-krn-417), whose composed bindings are T94k's and T94n's.
- **Design anchors** (re-confirm at build time): K2 §3.3–§3.9 (the tiers and reuse), §4.3 (the three commit groups), §4.4 and :706–711 (the summariser and its nudge), §4.12, §6.3 (the binding sites); K1 §6.3 row 8; U1:1366.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T75a, T76a, T87a, T90a and T94a to T94f.
- **The style guide:** `docs/contributing/style.md` (AC13).
- **Code** (at e07b6a6; re-confirm against the tree the worker starts from):
  - **The kernel's model step:**
    - `kernel/src/kernel.ts`: `KERNEL_PRODUCERS` (:231–240); `ProjectionView`, `MessageProjection` and `CallRecorder` (:268–297); `KernelDeps` (:324–365), `project` (:331), `calls` (:332) and T94d's `capture` (:350–351, the member at :351); the admission order (:924–996); the header's commit (:1028); the in-memory `history` (:1120); the inline model-call path (:1363–1619), with `calls.requested` and the credential mode (:1371), the synchronous projection call (:1388), `prepareRequest` and the mode's filtering (:1398–1404), the stream's `capture` (:1424–1429), a `context_window_exceeded` stop's fact (:1520–1523), and an error's fact with the run's end on a non-retryable one (:1567–1569); the drive loop's branches, where a `compact` transition falls to `${d.kind}_unbound` (:2298–2328);
    - `kernel/src/table.ts`: row 8's overflow end (:72), `strategy.compact` to the `compact` transition (:84), and `stopFact` and `errorFact` (:148–161);
    - `kernel/src/assembly.ts`: the binder's rule, that the kernel reads only its own slots and every other part's object reaches it injected (:1–14), `AssemblyDeps` (:23–30), `headerProducers` (:42) and `ledgerOf` (:55);
    - `kernel/src/wiring.ts`: `ToolPlane` (:99–106), the form of an injected plane typed in `kernel`;
    - `kernel/package.json`: peers `budget`, `contracts` and `tools`; `docs/2_canonical_spec_artifacts/package-graph.csv:33`, the kernel row, whose deps include `context`; `sdk/package.json:44`, `sdk`'s `@heniochos/kernel` range `^0.9.0`;
    - `tooling/test/kernel-run.mjs:209`, the harnesses' empty projection;
    - `tooling/api/semver.mjs`: a changed signature sizes `signature-changed`, major (:175–181), a minor bump in 0.x (:16–18); an added export sizes minor (:188–191).
  - **`context`** (unchanged since 0d25cef):
    - `src/assembly.ts`: `contextFromAssembly` and `AssembledContext` (:11–31);
    - `src/assemble.ts`: `DialectLayout` (:56), `RunContext` (:86), `AssemblerConfig` and `AssemblerDeps` (:116–129), `AssemblyInput` (:142), `Assembled` (:185), `requestParts` (:771) and `assemble` (:832);
    - `src/edits.ts`: `editDrafts` (:51) and `prepareHistory` (:177);
    - `src/requests.ts`: `REQUESTED_WITH_ASSEMBLY` (:40), `readRequest` (:84), `lastRequest` (:135) and `checkPrefixStability` (:183);
    - `src/handles.ts`: `BINDING_SITES`, whose `effects.effect.settled` site is `spill` (:104–109), `bindingsOf` (:118–123), `HANDLE_TABLE` (:128), `bindHandles` (:176) and `checkPrinted` (:236);
    - `src/transcript.ts`: `TRANSCRIPT_PURPOSES` and the fold's sources (:92–102), `TRANSCRIPT` (:318), `foldLineage` (:342) and `resumeContext` (:361);
    - `src/compact.ts`: `CompactionObservation` (:71–83), `ChainConfig` (:414–428), `ChainDeps` (:429–432), `SummaryRequest`, "a summariser call the composition makes" (:441–452), `FinishInput` (:453–460), `CompactionChain` (:489–522), `createCompactionChain` (:622) and `checkCompactionBindings` (:1179);
    - `src/block.ts`: `createStatePort` (:193) and `checkStateInvariant` (:245–250);
    - `src/usage.ts`: `usageLines`;
    - `test/compaction.ts` (`observe` :125, `compact` :180, `overflowRun` :242, `summarised` :309), the driver that plays the kernel's part, and `test/harness.ts`, which plays the composition's recording of revision 2.
  - **`model` and the request's record:** `model/src/records.ts`, the module's rule that `model` is the sole writer of model attempts (:1–8), `MODEL_EVENT_SCHEMAS` at revision 1 (:43–60), `RequestedInput` (:146–168) and `requestedDraft` (:170); `model/src/client.ts`, the `digest+artifact` capture storing the dialect body as one segment (:565–575); `contracts/src/sources/bodies.ts`, the shared `adapter()` (:227–237), `ModelCallRequestedBodySchema` (:246) and `ModelCallRequestedBodyV2Schema` (:550–555); `contracts/src/identifiers.ts:23`, `componentKind`, which admits no hyphen after the `#`; `model-aisdk/src/index.ts:68`, the landed kind `@heniochos/model-aisdk#aisdk-anthropic-messages`; `contracts/src/generated/types.ts`, `ModelRequest` (:2513–2560), which has no `allowedTools` member.
  - **`ledger`** (unchanged): `src/content.ts`, `RunContentWriter` with `capture` and `request` (:88–107); `src/ledger.ts`, the owner check at append (:25), `LedgerWriter.content` (:196–197), the reader's `content` and `request` (:240–246), and `attribute`, a draft under the first header producer whose part owns its kind (:592–601).
  - **`instructions`** (unchanged): `src/compile.ts`, `InstructionSelection` with `workspace` and `generation` (:62–71), `ContentPort` (:73–80), `CompileDeps` (:85–90), `BoundInstructions` (:102–108), `compileInstructions` (:248) and its `instruction.discovered` draft (:517–532); `src/binding.ts`, `resumeInstructions`, which rebinds the set from the stored set with nothing re-read (:221–240); `src/files.ts`, `nodeFiles` (:61).
  - **`tools`** (unchanged): `src/surface.ts`, `recordSurface` (:374).
  - **`sdk`:**
    - `src/defaults/composed-run.ts`: `ComposedRunSeams` (:151–167), whose `project` and `fillers` (:159–160) are the stand-ins this ticket replaces; `Resumption` (:196–212); `startComposedRun` (:237); `buildRun` (:342), shared by the start and the resume, with its `resumption` argument; `extra` (:369–374), the producers `headerProducers` orders on the header and the takeover; the assembly with `definitionComponents`' fillers (:593–599); the writer's hand-over (`handOver` :651, `opened` :716); the resumer port's `projections` (:821–845); and the kernel's deps (:879–918), with `project: seams.project` (:889), `capture: { requestBody: "digest+artifact" }` (:906) and `resume` (:915);
    - `src/defaults/composed-resume.ts`: `resumeComposedRun` (:43), and its `buildRun` call with the `Resumption` (:116);
    - `src/defaults/run-model.ts`: `runCalls` (:105) and its `recorder`, `requestedDraft` with the start's `adapter` and `request.ref` (:213–240);
    - `src/defaults/run-tools.ts`: `ComposedToolPlane.surface` (:197–199), compiled and never recorded; the spill seam (:104);
    - `src/defaults/run-budget.ts`: `runBudget` (:176), the guard the summariser's call reserves through;
    - `src/defaults/run-approvals.ts`: `runContext` (:54);
    - `src/defaults/assembly.ts`: `DefinitionFillers` (:84–88) and the fillers of `assemble`, `summarize-oldest` and `instructions` (:181–196); `src/defaults/coding.ts`, the `compact` and `instructions` components (:110–121, :143–151); `src/defaults/overlays.ts`, A1 with no `compact` instance (:26–31); `src/defaults/values.ts:32–35`; `src/defaults/host.ts`, `HostReaders` (:42) and `createCompositionHost` (:148);
    - `test/composed-support.ts`: the scripted exchanges under each run's route base, and the stand-in `project` and `fillers` (:321–341).
  - **`effects`:** `src/resume.ts`, `ResumeOptions.projections` (:155), refolded at the resume's context step (:795–810); and, for the boundary only, `contracts/src/sources/effects.ts`'s `heniochos/effect-settled@2` (:295–303) and `effects`' `settleWithSpill` (T94e's).
- **`DEFERRALS.md` rows** (each in full, at e07b6a6):
  - this ticket's: D-T66-5; D-T75-3, with its note of 2026-11-20; D-T76-3, with T94's note of 2026-11-28; D-T69-5, its later-request clause, with T94d's, T94e's and T94f's notes; D-T78-4, its refold clause, with T94f's note; D-T21-1 (a note); D-T44-8, its `adapter.kind` clause, with T94d's note; D-T94-1;
  - for the boundary only: D-T67-3, D-T80-5, D-T81-4, D-T81-5 and D-T82-4 (T94k's); D-T52-7, D-T53-3 and D-T54-4 (T94n's); D-T94-3, D-T94-4, D-T94f-1 and D-T94f-2; D-T44-8 (T94d's note naming this ticket's revision for `adapter.kind`); D-T66-1 to -4, D-T75-1, D-T76-1 and D-T69-1 (the legs).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T52, T53, T66, T67, T69, T75, T75a, T76, T76a, T78, T87a, T90, T90b, T93, T93a, T94 to T94f, and "Records" (the DEFERRALS flip rule).
- **T94f's run ledger,** `docs/build/runs/T94f.md`: § Gap table and § Correction.
- **Earlier tickets:** T21 (REQ-RUN-216); T51 (ADR-193); T52 (ADR-194 to ADR-196); T53 (ADR-198, ADR-199); T66 (ADR-232); T69 (ADR-238, ADR-239: the spill seam, for the boundary); T75 (ADR-251); T75a (ADR-252); T76 (ADR-253); T76a (ADR-254); T78 (ADR-260); T90 (ADR-287); T93 and T93a (ADR-293, ADR-294); T94 (ADR-296); T94a (ADR-297, ADR-298); T94b (ADR-299); T94c (ADR-300, ADR-301); T94d (ADR-302, ADR-303); T94e (ADR-304, ADR-305); T94f (ADR-306 to ADR-308).

## In scope — deliverables

1. **The context plane in the kernel's model step** (D-T75-3's kernel half; D-T76-3's INV-K2-1 and INV-K2-2; D-T66-5's awaited projection; REQ-KRN-519 to -521; form (b) by the coordinator's ruling 0 for T94g, point 2).
   - **The gap at e07b6a6.**
     - The kernel calls `deps.project` synchronously (`kernel.ts:331, :1388`). The assembler reads content and answers a promise (`assemble.ts:832`), so it cannot be the projection as typed.
     - A strategy's `compact` directive maps to the `compact` transition (`table.ts:84`), which the drive loop has no branch for, so the run ends `strategy_invalid_directive` with `errorClass: 'compact_unbound'` (`kernel.ts:2328`).
     - An overflow ends the run `failed/context_overflow` on row 8 (`table.ts:72, :148–161`), from an error (`kernel.ts:1567–1569`) or a `context_window_exceeded` stop (`kernel.ts:1520–1523`). REQ-KRN-519 has the kernel retry the step up to `overflowAttempts` instead.
     - Nothing runs before a `model_step`, where REQ-KRN-520 puts threshold compaction as the driver's implicit directive.
     - The kernel's peers are `budget`, `contracts` and `tools` (`kernel/package.json`), but its graph row allows `context` (`package-graph.csv:33`). ADR-251:59 sends "driving the chain from the kernel's step" to this composed run. Context's own seams leave the summariser's reservation, call and charge to the composition (`compact.ts:441`; ADR-254, Context). Since `sdk` adds no mechanism (REQ-DX-110), that driving is the kernel's, a composition-kind part (`package-graph.csv:33`).
   - **The form: (b), the kernel drives the injected chain at K1's points** (ruling 0 for T94g, point 2):
     - the kernel takes its `context` edge, as a peer at the range `sdk` holds, with a `workspace:*` dev edge, only as `package-graph.csv` already allows. If the CSV must change, the worker stops. It imports `context`'s types and pure functions only, as it already imports from `budget` and `tools`, and builds no `context` object itself. The composition injects `contextFromAssembly(assembly)`'s objects, the chain `createCompactionChain(config, deps)` builds (deliverable 4) and the seams below through one `KernelDeps` member the ADR names. That keeps the binder's rule, that the kernel builds no other part's object (`kernel/src/assembly.ts:1–14`; ADR-287), and `ToolPlane`'s form (`wiring.ts:99–106`);
     - **where it goes:** the member and the projection (deliverable 2) are built inside `buildRun` and passed in its `createKernelFromAssembly` deps (`composed-run.ts:879–918`), in place of `project: seams.project` (:889). `buildRun` is shared by the start and the resume (ADR-307 decision 1), so both carry over a takeover with no resume-side code;
     - `MessageProjection` may answer a promise, which the kernel awaits. REQ-POS-300 keeps the projection an injected seam;
     - **before each `model_step`**, the kernel runs the chain's `needs` as the implicit directive (REQ-KRN-520). When a component's trigger fires, it runs `plan`, the summariser's request and any nudge, then `finish`, and commits the record before the next main request (K2 §4.3; `compact.ts:489–522`);
     - **a strategy's `compact` directive** takes `explicit`, for a non-threshold reason only;
     - **an overflow on row 8** takes `onOverflow`: a model-free compaction, then the step retried, each retry a `kernel.retry.scheduled` with `errorClass: 'context_overflow'`, up to `overflowAttempts` (REQ-KRN-519). `onOverflow`'s `end`, and `Finished.end`, are the run's terminal outcome, `failed/context_overflow` with `errorClass: 'compaction_limit'` among them (REQ-KRN-521);
     - **the summariser's call** (ADR-254 decision 11; D-T75-3's note of 2026-11-20) runs through the kernel's own model-call path (`kernel.ts:1363–1619`), extracted so the summariser's call and the main step share it, with purpose `compaction`. That covers the guard's reservation (the run's guard from `runBudget`, ADR-305 decision 5), the run's model client with the request's `maxOutputTokens` and its rendered `summarize` assembly (`SummaryRequest`), the call recorder, and the nudge's second call when `nudge` asks one.
       - A refused reservation is handed to `finish` as `refused`.
       - The charge is to model calls, tokens and cost, never to steps, so `usageLines` reports compaction as its own line.
       - No summariser call enters the transcript (`TRANSCRIPT_PURPOSES`, `transcript.ts:92`).
       - The ADR states how `parts.allowedTools` reaches the request (`[]` as `toolChoice: 'none'`), since `ModelRequest` has no such member (`contracts/src/generated/types.ts:2513–2560`). A main request at C0 carries none;
     - **INV-K2-1.** Before each main request that follows an applied compaction, the kernel calls the injected state check, `checkStateInvariant` (`block.ts:245–250`) over that request's chunks. A failure ends the run `failed/invariant_violated` before the request;
     - **INV-K2-2.** A compaction record that fails `checkCompactionBindings` (`compact.ts:1179`) is never appended, and the ADR names the run's outcome.
     - **What the member carries.** Beside the chain, it injects, by names the ADR gives: the observation builder (the lineage's folds, the last recorded request's segment counts, else the counter over stored bytes, the model's window and `output.maxTokens`); the summariser's request assembler over `SummaryRequest.assembly`; and the state check over the chunks the projection assembled for that attempt. The ADR states how the projection's chunks, record and stored references reach the check, the overflow fact and the recorder. If any of these needs a function `context` does not export, or a change to `MessageProjection` or `CallRecorder` beyond the awaited return, the stop rule fires.

     Without the member, a run is exactly as at e07b6a6: no compaction, row 8 ends the run, and a `compact` directive is `compact_unbound`.
   - **The limits,** as ruling 0 for T94g (point 2) and the coordinator's rulings for T94c (ruling 0, point 3) and T94d (ruling 0, point 2) set them:
     - every behaviour above is shown by a test that is red first;
     - `kernel` moves as the semver gate sizes it, with each dependent's range following (deliverable 10);
     - the ADR records the change against ADR-193, ADR-260 and ADR-287;
     - no other `kernel` change, no `context` source change, and no `package-graph.csv` change.
   - **The forms not taken,** which the ADR records:
     - (a) a port typed in `kernel` over `contracts` types alone, which `sdk` drives. The sequencing (observe, needs, plan, the summariser's call, finish, commit) would then be `sdk` mechanism (§12.6), and every `context` type the port takes would need restating in `contracts`;
     - (c) a driver exported by `context` over `contracts`-typed seams. That puts K1's loop points (the step boundary, row 8, the directive table) in `context`, and changes `context`'s source.
   - **The tests,** in `packages/kernel/test/`, each red at the tree the worker starts from, over the memory store with `context`'s real chain:
     - a threshold crossing compacts before the next `model_step`, with its record committed before the next `model.call.requested`;
     - an overflow, by an error and by a `context_window_exceeded` stop, is answered by a model-free compaction and a retried step, with one `kernel.retry.scheduled{errorClass: 'context_overflow'}`, and a second overflow past `overflowAttempts` ends `failed/context_overflow`;
     - a run past `maxCompactionsPerTurn` ends `failed/context_overflow` with `errorClass: 'compaction_limit'`;
     - a `compact` directive with a non-threshold reason compacts once, recorded;
     - a summarising compaction records the summariser's call under purpose `compaction`, charged to a model call and never a step, with its `allowedTools` restriction on the request; a refused reservation evicts;
     - a tampered manifest digest ends `failed/invariant_violated` before the next main request, and a record with an unbound span is not appended;
     - a projection that answers a promise is awaited;
     - without the member, a `compact` directive is still `compact_unbound` and an overflow still ends the run.
2. **The message projection over the assembler** (D-T66-5's assembler clauses; ADR-260 decision 9; D-T69-5's later-request clause).
   - **One `sdk` assembly function** under `src/defaults/` builds the run's `KernelDeps.project` (`kernel.ts:285–289, :331`), inside `buildRun` (deliverable 1). The ADR gives its name. It replaces `ComposedRunSeams.project` (`composed-run.ts:151–167`, ADR-301's stand-in) and no other projection: T87a's tooling harness keeps its empty one (`kernel-run.mjs:209`), which the awaited form still accepts. For each request it runs the plan's assembler, `contextFromAssembly(assembly).assemble` (`context/src/assembly.ts:22–31`), over these inputs (`AssemblyInput`, `assemble.ts:142`):
     - `view`: the run's P-transcript, folded from the run's lineage through `TRANSCRIPT` (`transcript.ts:318`), never from the kernel's in-memory `history` (`kernel.ts:1120`). So a resumed run reads its earlier steps from the ledger (ADR-260 decision 9; deliverable 6);
     - `stable`: the plan's system prompt and framework text, from the source the ADR names;
     - `surfaces`: every `tools.surface.recorded` of the lineage. The tools plane compiles the run's surface but records none (`ComposedToolPlane.surface`, `run-tools.ts:197–199`; ADR-302), so the run's first surface is recorded through `recordSurface` (`tools/src/surface.ts:374`) before the first request. Without one, the assembler refuses `surface_unbound`;
     - `context` (`RunContext`, `assemble.ts:86`): the run-start event, the bound instruction set (deliverable 5), and the host snapshot of the workspace root, the sandbox and network summary, the platform and secret names only (K2's runtime snapshot). It has no skills index; that is T94k's (D-T81-5);
     - `step`: the step's recorded `ledger.step.opened` and its time;
     - `window`: from the model's recorded capabilities;
     - `need`: the directive's (`full` for a main step);
     - `prior`: `lastRequest` over the lineage (`requests.ts:135`), so a later request reuses the recorded stable and context chunks by reference (REQ-KRN-507).

     Its config is the assembler's identity and instance, a `DialectLayout` from the model's recorded capabilities, never a guessed value (ADR-232), the plan's notice providers (`contextFromAssembly(assembly).notices`) and the `stepTime` knob. Its `budgets` (`assemble.ts:116–128`) are left for T94k's D-T67-3. Its deps are the run's content reader and a `ChunkCounter` the ADR names.
   - **Before rendering,** `prepareHistory`'s edits (`edits.ts:177`) commit through the writer `opened` hands over, so no request is refused `edits_pending` (ADR-232). The ADR states where in the step they commit.
   - **After rendering,** before the request is dispatched:
     - the request's chunks are stored through the run's content writer's `request` (`ledger/src/content.ts:88–107`), and the stored assembly as its structural artifact (`Assembled.artifact`, `assemble.ts:185`). Deliverable 3's record cites both, and deliverable 1's state check reads the chunks;
     - `checkPrinted` (`handles.ts:236`) checks the request's text against the committed `HANDLE_TABLE` (`handles.ts:128`), so a handle is printed only once its binding has committed in its settle's group, as T94e's `effects.effect.settled` revision 2 (ADR-304 decisions 6 to 8; D-T69-5's later-request clause; REQ-KRN-546). The ADR states the run's outcome on that refusal.
   - **The answer** is the assembler's `parts`: `system`, `messages` and `tools`. A read-only or plan run's tool filtering (`kernel.ts:1398–1404`) is unchanged. On the composed run, the transcript's model item is its completed call's `response` (`transcript.ts:154–180`), which T94d's recorder holds as the normalized terminal only (`run-model.ts:253–287`; ADR-302 decision 7); `requestParts` renders each history chunk as one text part (`assemble.ts:771–811`), which `model-aisdk` drops from a `tool` message (`model-aisdk/src/index.ts:120–141`); and a call rejected at intake records only `tools.call.rejected`, which the transcript does not fold (`transcript.ts:93–102`). The ADR states what a completed call's `response` holds and how each earlier step's text, tool calls and tool results reach the body the model receives.
   - The projection is assembly code over `context`'s exports and the ledger's reader, classed for T94's no-mechanism check (ADR-296 decision 3). It reads through the ledger's reader, and writes only through the writer `opened` hands over.
   - **The model calls in its tests** go through T94e's scripted exchanges under the run's own route base (`test/composed-support.ts`), since a model request through the broker fails closed `budget_unavailable` until T94m (ADR-305 decision 14).
   - **The tests,** on the composed run over SQLite, through `startComposedRun`:
     - each main request holds the task and each earlier step's text, tool calls and tool results, a rejected call's typed error among them, read back from the ledger and asserted in the body the scripted exchange received (`test/composed-support.ts`, `bodies`). With the stand-in projection bound instead, this case fails;
     - a second request reuses the first request's stable and context chunks by reference;
     - a spilled output's handle appears in the next request only after its binding commits, and a mutant that assembles before that commit is refused by `checkPrinted`;
     - an edit `prepareHistory` drafts is committed before the request that renders it.

   (REQ-DX-110)
3. **The recorded request: `model.call.requested` revision 2** (D-T66-5's recorder clauses; ADR-232; by the coordinator's ruling 0 for T94g, points 3 and 4, ruling 6 for T94d's worker, and ruling 3 for T94g, point 4).
   - **The builder, in `model`** (ruling 0, point 3). `requestedDraft` writes revision 1 only (`model/src/records.ts:43–60, :170`). Revision 2 is stated, `heniochos/model/call-requested@2` (`contracts/src/sources/bodies.ts:550–555`). `model` is the sole writer of model attempts (`records.ts:1–8`; ADR-103), so revision 2 is built in `model` and never reshaped in `sdk` (§12.6), as ADR-301 and ADR-302 reject `sdk` wrappers.
     - **Additive first:** one new `model` export builds revision 2 from `RequestedInput` and the stored assembly's reference (`export-added`, minor). `RequestedInput`, `requestedDraft` and `MODEL_EVENT_SCHEMAS` are unchanged, so no peer range moves. `model` moves as the gate sizes it.
     - **If only a breaking form holds,** for example a changed `RequestedInput` (ADR-232: "Changing `RequestedInput` resizes `model` as breaking"), the worker stops.
     - The ADR records each form tried with the semver gate's verdict, as T93b's and T94c's did.
   - **`adapter.kind`** (ruling 6 for T94d's worker; ruling 3 for T94g, point 4). `model-aisdk`'s landed adapter kind is `@heniochos/model-aisdk#aisdk-anthropic-messages` (`model-aisdk/src/index.ts:68`). The shared `adapter()` takes `componentKind` (`bodies.ts:227–237`; `identifiers.ts:23`), which admits no hyphen after the `#`. So revision 2's own `adapter.kind` pattern admits it, in `contracts`:
     - by widening the `@2` schema's pattern in place, never `identifierPatterns.componentKind`, which plan identity and other bodies share, or by the form the ADR names;
     - in place, because no landed producer writes revision 2 before this ticket (only `context`'s test harness does), a wider pattern keeps every record that was valid valid, and `context`'s `readRequest` and `lastRequest` key on `call-requested@2` (`requests.ts:40, :90, :147`), so a `@3` would need a `context` change;
     - sized as the semver gate does it, every `contracts` peer range staying `^0.35.0` if it sizes a patch. If it sizes `signature-changed`, the worker stops;
     - the ADR records the conflict, the form and the reading of the in-place edit (as ruling 1 for T94c, point 2, recorded `slot-contract@1`'s).
   - **The recorder.** T94d's recorder, `runCalls`' `recorder` (`sdk/src/defaults/run-model.ts:105, :213–240`; ADR-302), records each assembled request, main and summariser alike, as revision 2. It cites the stored assembly and the chunk manifest deliverable 2 stored for that call and attempt. The ADR states how the recorder learns those references, without an `sdk` wrapper over the kernel's records.
   - **Which reference `request` names.** Revision 2's `request` is the manifest of the assembler's chunks. `readRequest` reads it back only when its chunk count equals the stored assembly's segment count (`requests.ts:84–130`). So it is never the client's own stored body, which `digest+artifact` stores as one segment (`client.ts:565–575`).
   - **T94d's capture member stays** (ruling 0, point 4), and the composed run asks `digest+artifact` (`composed-run.ts:906`). The ADR states whether the composed path still asks it once revision 2 is recorded, and records it for REC.2 if unused.
   - **The tests,** on the composed run over SQLite:
     - every assembled call commits revision 2, valid against its committed schema, `adapter.kind` included;
     - `readRequest` reads back its stored assembly and chunks, and `requestParts` rebuilds the request the model client received, byte for byte (REQ-POS-204);
     - `checkPrefixStability` over the run finds nothing;
     - `credentialMode` still reads `brokered`, as T94d's case holds;
     - in `contracts`' own suite, a revision-2 request record with `model-aisdk`'s adapter kind validates, and a kind that fails `componentKind` for another reason is still refused;
     - in `model`'s own suite, the new builder's draft validates against `call-requested@2`, and `requestedDraft`'s is unchanged.

   (REQ-DX-110)
4. **The compaction chain and the state port, bound from the plan** (D-T75-3's composition clauses, with its note of 2026-11-20; D-T76-3's port; D-T94-4's result).
   - **The chain** is `createCompactionChain(config, deps)` (`compact.ts:622`):
     - `config.components` is `contextFromAssembly(assembly).compaction`, the `summarize-oldest` strategy that T94c's fix of D-T94-4 lets assemble (ADR-300);
     - `config.limits` and `knobs` are the plan's compaction values (U2's, `coding.ts:110–121`);
     - `config.window` is the model's recorded capability window, and `fallbackWindow` the composition's declared fallback, which the ADR names (ADR-251's REQ-KRN-518 reading);
     - `config.summariser` is the role the ADR names. No plan member, knob or `contextFromAssembly` output binds one at e07b6a6 (`context/src/assembly.ts:12–32`; `compact.ts:226–237`; `sdk/src/defaults/values.ts:32–35`). So shipped runs compact model-free, the summarising cases bind it in a test configuration, and REQ-KRN-523's "bound in the plan" is marked for REC.2. `lineage` and `origin` are the run's;
     - `deps.content` and `capture` are the run's content reader and writer, late-bound to the writer `opened` hands over, as the spill seam is; `counter` is deliverable 2's; `state` is `createStatePort` (`block.ts:193`) over the same, never `TASK_STATE_PORT` (chain notes, T76).
   - **The dormant report.** `dormantKnobs` reach the plan's dormant report (D-T75-3; ADR-251:59) where the ADR names.
   - D-T76-3's `production: true` compile clause is met for the `sdk` compositions (T94's note of 2026-11-28), and its case passes unchanged; the reference agent's own compile is T95's, by that note (note 5.1).
   - **The tests,** on the composed run over SQLite with T94e's scripted exchanges, as D-T75-3's and D-T76-3's how-to-verify read:
     - the run compacts at its trigger, with the record committed before the next main request;
     - a scripted overflow is answered by a model-free compaction and a retried step;
     - a run past `maxCompactionsPerTurn` ends `failed/context_overflow` with `errorClass: 'compaction_limit'`;
     - a threshold knob the run cannot reach is reported dormant;
     - with the summariser role bound in the test configuration, a summarising compaction's call records under purpose `compaction`, and `usageLines` reports it as its own line;
     - a tampered recorded manifest digest ends `failed/invariant_violated` before the next main request, and an applied record with an unbound span is refused at append;
     - with `TASK_STATE_PORT` bound instead, a mutant fails the state-block case.

   (REQ-DX-110)
5. **The instruction set** (D-T66-5's bound instruction set; `definitionComponents`' `instructions` filler, ADR-299 decision 12; REQ-RUN-216's composed binding for `compact` and `instructions`).
   - **The compile.** `compileInstructions(selection, deps)` (`compile.ts:248`) runs over the placement's workspace roots, with the selection's `workspace` and `generation` (`compile.ts:62–71`) as the ADR names them:
     - `deps.files` comes from the host port, because any file read goes through `createCompositionHost` (ADR-299 decisions 6 and 12). The host port gains one reader, instructions' `nodeFiles` (`files.ts:61`) in production and injectable in tests. The ADR names it, and T94b's host scan still holds;
     - `deps.content` is the run's content port, in the run's erasure scope.
   - **The capture before the header.** ADR-296 decision 4 has the set compiled before assembly, because a component's `create` does no I/O. But a capture needs the run's content writer (`LedgerWriter.content`, `ledger.ts:196–197`), which exists only once the header commits (`kernel.ts:1028`), after `assemble` has read the filler (`composed-run.ts:593–599`). So the set is compiled with the writer the header hands over, before the run's first model request. `opened` is synchronous and its fault is swallowed (`kernel/src/assembly.ts:29, :72–78`), so the compile runs where a refusal reaches the kernel, such as the run's `createRun` wrap after T94e's admission steps (`composed-run.ts:860–877`; ADR-305 decision 9), and a compile refused after the header suspends the run before any model call (ADR-305 decision 10). The ADR states the point and the order.
   - **The filler.** The filler stays a value at assembly. The run's set reaches `RunContext.instructions` from the compile at `opened`, and the ADR names the census's call site. If the filler itself must hold the run's set, the stop rule fires. `ComposedRunSeams.fillers` (`composed-run.ts:159–160`), ADR-301's stand-in, is removed.
   - **The record.** The compile's `instruction.discovered` draft (`compile.ts:517–532`) commits before the run's first model request, under the producer T94c's header names for the `instructions` instance. The stored set is keyed content in the run's erasure scope.
   - **The producers** (REQ-RUN-216; T94c's deliverable 3; ADR-307 decision 4).
     - Every `context.compaction.recorded` carries `compact`'s instance id, and every `instruction.*` record the `instructions` instance's id. T94c's case that holds every other event part-only is amended for these kinds only.
     - **The reading, for REC.2.** The ledger attributes a draft to the first header producer whose part owns its kind (`ledger.ts:592–601`), and `KERNEL_PRODUCERS` has no part-only `context` producer (`kernel.ts:231–240`). So a `context` kind `compact` does not emit, `context.edit.recorded` from `prepareHistory` among them, carries `compact`'s instance id. The ADR records which kinds do and marks it for REC.2.
     - **A plan with no `compact` instance** (A1, `overlays.ts:26–31`) has no `context` producer on its header, so a `prepareHistory` edit would be checked against a non-owner and refused (`ledger.ts:25, :592–601`). On such a plan, the ADR states the attribution. If the edit would be refused, `buildRun` adds a part-only `{ part: "context" }` to `extra` (`composed-run.ts:369–374`). `headerProducers` (`kernel/src/assembly.ts:42`) then orders it after the instance producers on the header and on a takeover alike. If that cannot hold, the stop rule fires.
     - T94k adds `{ part: "trust" }` to the same `extra` (T94f's review 1, finding 5; ADR-307 decision 4).
   - **The tests,** on the composed run over SQLite, with the workspace and its instruction files under a per-test temporary root:
     - `instruction.discovered` commits before the first `model.call.requested`, under the `instructions` instance's producer;
     - the first request's context tier holds the bound files in K5's order, rendered once;
     - a change to an instruction file after the start does not reach the run's later requests (REQ-KRN-501);
     - with no instruction file in the workspace, the set is empty and the run proceeds;
     - on A1, a credential-pattern edit commits, and the resumed run's producers equal the fresh run's (T94f's case, extended).

   (REQ-DX-110)
6. **The resumed run** (D-T78-4's refold clause, by the coordinator's ruling 0 for T94f, point 5; ADR-260 decision 9; restated by ruling 3 for T94g, point 2).
   - **What T94f landed** (ADR-307): `resumeComposedRun(request, deps, { unpark? })` (`composed-resume.ts:43`) over the shared `buildRun` (decision 1); the resumer's port already passes `{ transcript: TRANSCRIPT, handles: HANDLE_TABLE }` as `projections` (`composed-run.ts:821–845`; decision 3); the takeover's producers are `headerProducers(KERNEL_PRODUCERS, extra)` (decision 4).
   - **So this ticket adds** only:
     - any projection of its own to that `projections` object. The ADR states whether one is needed, since the projection reads the transcript from the ledger at each request;
     - the instruction set on a resume: `buildRun`'s `resumption` argument (`composed-resume.ts:116`; `Resumption`, `composed-run.ts:196–212`) is the seam that tells it it builds a resume. On a resume, the run's bound set is `resumeInstructions` over the lineage (`instructions/src/binding.ts:221–240`), never a second compile: no second `instruction.discovered` is appended, and a file changed before the resume does not reach the resumed run's requests. No member is added to `Resumption`; if one must be, it sizes `signature-changed`. A resume calls neither `opened` nor `createRun`, and its `effects` factory is synchronous (ADR-307 decision 5), so `resumeInstructions` runs in `buildRun` before the kernel is built, or in the resumer port's `finish` (`composed-run.ts:822–840`), as the ADR names; every writer deliverables 2 and 4 late-bind is the one `handOver` binds in that factory. A lineage with no `instruction.discovered` (a run stopped before its compile committed) is refused `instruction_not_bound` (`binding.ts:235–236`), and the ADR states the resumed run's answer.
   - The member and projection of deliverables 1 and 2 are built in `buildRun`, so they carry over the takeover. The chain's counts and the handle table refold from the lineage (`resumeContext`, `transcript.ts:361`).
   - **The tests,** through `resumeComposedRun`:
     - a run killed after two steps and resumed sends a next request whose history holds both steps' items, with the prior request's stable and context chunks by reference (REQ-KRN-507; D-T66-2's live leg is T103's);
     - a mutant projection that reads the kernel's in-memory `history` fails this case;
     - the resumed run appends no second `instruction.discovered`, and an instruction file changed before the resume is not in its requests.

   (REQ-DX-110)
7. **Moved to T94n,** with AC7: D-T54-4's strict warning and D-T53-3's byte scan. The coordinator's ruling 1 for T94g, point 6, moved them to T94k (`docs/planning/work/_coordinator/2026-11-30-T94g-ruling-1.txt`, SHA256 `7a07f7130e786c0367a4edf12aebe4ba91626cc3c85648a97da371a202562df8`). They left T94k with D-T52-7 as its cut 1, to T94n (ruling 0 for T94o; ruling 3 for T94g, point 6).
8. **Moved to T94e** by the coordinator's ruling 2 for T94g, point 1 (`docs/planning/work/_coordinator/2026-11-30-T94g-ruling-2.txt`, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`), with AC8: the spill revision, which T94e landed (ADR-304 decisions 6 to 8). D-T69-5's later-request clause stays here (deliverable 2), reading the binding that revision commits.
9. **Host safety** (START's rules).
   - **No network and no model call.** The model route is T94b's over the recorded exchanges (`replayExchanges`), with placeholder headers, under each run's route base as T94e's scripted exchanges place it. Every test file, and every child a test forks that dials, loads a no-network guard first, `sdk`'s where it has one.
   - **Fake credentials only** (`fakeCredential`, T3's convention).
   - **No real home, environment, policy or instruction files.** Every root, home, instruction file and store is under a per-test temporary root, removed after. No test passes Node's own environment object.
   - **Children.** A child, the custody sidecar among them, is killed only by the test that started it.
   - **Real `sandbox-exec`** is not needed here. If a case uses it, it runs only in `tooling/test/`, in T89a's pattern.
   - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules, and its `homedir()` mutant still fails it.
10. **The seam, and the stop rule.**
    - **This ticket adds:** deliverables 1 to 6, their tests and two ADRs (AC12).
    - **It changes only these, each as its deliverable states:**
      - in `kernel`, deliverable 1's member, the awaited projection and the extracted model-call path, its `context` peer and dev edge, its tests and its version;
      - in `model`, the revision-2 builder, its tests and its version;
      - in `contracts`, revision 2's `adapter.kind` pattern (deliverable 3), its regenerated outputs and its version;
      - in `sdk`, the new assembly code under `src/defaults/` and the host port's files reader, with its tests. That replaces `ComposedRunSeams.project` and `.fillers` (ADR-301's stand-ins) and amends T94c's producer case for the `context` and `instruction` kinds. It touches `composed-run.ts` and `run-model.ts`, and `composed-resume.ts` and `run-takeover.ts` only where deliverable 6 needs them. Removing the two seam members sizes `sdk` `signature-changed`, as ADR-302 decision 12 and ADR-305 decision 12 removed theirs, and so does the host port's new reader on `HostReaders` and `CompositionHost` (`host.ts:42, :71`), which print whole (the coordinator's ruling 1 for T94l, point 2); the semver gate sizes it;
      - each dependent's peer range on `kernel`, `model` or `contracts`, and `pnpm-lock.yaml`'s regenerated peer ranges, only as the gate's verdict moves them, with the kernel's new workspace link.
    - **It changes none of these:**
      - any export, value or test assertion ADR-296 to ADR-308 name, beyond adding this ticket's exports in T94's form and replacing the stand-ins those ADRs list;
      - T93's or T93a's data, or any plan digest;
      - any `src` under `context`, `effects`, `ledger`, `authority`, `budget`, `egress`, `keystore`, `model-aisdk`, `tools`, `tools-mcp`, `verify`, `compose`, `deployment`, `sandbox`, `strategies`, `instructions` or `testkit`, or under `contracts` beyond revision 2's pattern;
      - `package-graph.csv`, or `tooling/registry/`;
      - `packages/sdk/README.md` (T94o's, by ruling 0 for T94o).
    - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
      - deliverable 1's change needs more than it lists, such as a `contracts` type, a `context` source change or a `package-graph.csv` change;
      - the member's observation builder, summariser request assembler or state check needs a function `context` does not export, or a change to `MessageProjection` or `CallRecorder` beyond the awaited return;
      - revision 2 holds only in a breaking `model` form, or its `adapter.kind` only in a `signature-changed` `contracts` form;
      - the instruction set cannot be compiled and committed before the first request without a change outside this list, or the filler itself must hold the run's set;
      - on a plan with no `compact` instance, a `prepareHistory` edit is refused and a part-only `{ part: "context" }` producer in `extra` cannot hold;
      - the assembler needs a fact (a surface, the layout, the window) that neither the run's records nor the model's recorded capabilities can give, or an earlier step's text, tool calls or tool results cannot reach the body the model receives without a `CallRecorder`, `context` or `model-aisdk` change;
      - the summariser's call needs a guard or model seam the kernel does not hold;
      - a name ADR-300 to ADR-308 give is missing, or behaves otherwise than the ADR states;
      - a plan digest moves.
11. **Records.**
    - Two ADRs (AC12).
    - **The deferral rows** (AC11):
      - D-T66-5 is flipped DONE under the date rule, or carries its met-not-flipped note, which names its skills-index clause as D-T81-5's, at T94k;
      - D-T75-3 is flipped DONE under the date rule, or carries its met-not-flipped note; D-T76-3 takes a dated note naming its port and invariants met here and its reference agent's compile T95's (T94's note of 2026-11-28), with no flip at T94g;
      - D-T69-5 takes a dated note naming its later-request clause met here, and its other clauses T94n's: the re-executed edit (worker ruling 1 for T94f) and the durable spill handle's refold case (worker ruling 3 for T94f; D-T94f-2). It does not flip at T94g (ruling 3 for T94g, point 5);
      - D-T78-4 takes a dated note naming its refold clause met here, and stays OPEN for the clauses its earlier notes route on (T94j's approvals among them);
      - D-T21-1 takes a dated note: REQ-RUN-216's composed binding lands here for `compact` and `instructions`; D-T44-8, whose last open clause is the request record's `adapter.kind` (its T94d note of 2026-11-30; ADR-302 decision 7), is flipped DONE under the date rule once revision 2 validates there, or carries its met-not-flipped note;
      - D-T94-1 takes a dated note naming this ticket's items and their evidence, with no flip.

      No row is deleted.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the ticket that closes it, the split's last insert, T94o (ruling 0 for T94o).
    - **The move.** The run ledger and the PR body record it. These items came here by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as ruling 0 for T94c re-letters it (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`), by rulings 0 and 2 for T94d (`2026-11-29-T94d-ruling-0.txt`, SHA256 `95089638e4cf985d0f6e0d8bfb441309fa3f049c78075cb52e6b2e2443e59a91`; `2026-11-30-T94d-ruling-2.txt`, SHA256 `2c94101b71cfdad1433582a8e25fdcd31f5f07a967da2f5fe227d2131eb27d3c`), ruling 6 for T94d's worker (`2026-11-30-T94d-worker-ruling-6.txt`, SHA256 `e9c51cb4f8e35c349e7adac673a914a46dbbbf058c4d596eb24fcd99de5a9c1f`) and ruling 0 for T94f (`2026-11-30-T94f-ruling-0.txt`, SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5`). They were cut by rulings 0 to 3 for T94g (`2026-11-30-T94g-ruling-0.txt`, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`; `2026-11-30-T94g-ruling-1.txt`, SHA256 `7a07f7130e786c0367a4edf12aebe4ba91626cc3c85648a97da371a202562df8`; `2026-11-30-T94g-ruling-2.txt`, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`; `2026-12-01-T94g-ruling-3.txt`, SHA256 `8d992cd59e0bb2a8e04ea2caa320e06456b333f562f9b9cab3652b6ad7180b64`) and lettered by ruling 0 for T94o (`2026-11-30-T94o-ruling-0.txt`, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3`).

## Out of scope

- **Everything T94 to T94f hold:** the re-export surface and the default compositions' assembly; the sidecar, the placement table and the policy-file reader; `LiveCoreComposition`'s fields, the host port and the model route; the run's start, the instance producers, the admission and the completion gate (T94c); the tools plane, the output check, the built-ins, the spill seam, the decision point, the model client's per-run ports and the call recorder at revision 1 (T94d); spend and secrets at admission, and the spill revision (T94e); resume and takeover, with `buildRun`, `headerProducers` and the resumer's views (T94f).
- **The later inserts,** in the letter map of ruling 0 for T94o:
  - **T94h:** the engine;
  - **T94i:** eval, S0 and the census (REQ-DX-330 closes whole there);
  - **T94j:** the decider, `mint` and `revoke`, the reflection revocation, the approval flows and the egress ask;
  - **T94k:** skills, MCP and trust, closing nothing. That is D-T80-5, D-T81-4, D-T81-5 and D-T82-4 whole, with its `PlacementCredentials` clause through T94j's `mint` (ruling 0 for T94g, point 5), and D-T67-3: `admitContext` in the kernel's admission order, `AssemblerConfig.budgets` in this ticket's projection, and `budgetNotice`'s reader over T94e's `budget.limit.warned`. It brings the skills index into this ticket's `RunContext.skills`, and each MCP server's surface refresh and summaries ahead of this ticket's requests;
  - **T94l:** content release and data governance;
  - **T94m:** the lease gate and the custody facts;
  - **T94n (95n):** T94d's real-`sandbox-exec` cells and the read side, T94k's cut 1 (D-T52-7's `inspect` views, D-T54-4's strict warning and D-T53-3's byte scan), every item cut from T94e and T94f, D-T69-5's re-executed edit and refold case among them, and the shared overflow for plan-check cuts;
  - **T94o (95o):** `sdk` and `tooling/test/` only, the split's last insert. It takes the `sdk` docs page (`packages/sdk/README.md`) and the closes: REQ-DX-110 with its LV-01 leg row, and D-T94-1.
- **Earlier parts:** the assembler (T66), the views and budgets (T67), the built-ins and spill seam (T69), the chain (T75), the fold (T75a), the state block (T76), the summariser (T76a), the instruction manifest (T53), the handles and transcript (T52), the kernel's loop (T51, T65) and the resume seam (T78).
- **The live closures:** D-T66-1 (T101), D-T66-2 (T103), D-T66-3 and D-T75-1 and D-T76-1 (T116), D-T66-4 (T117), D-T69-1 (T101, then T121), and D-T21-1 (T101, then T121).

## Acceptance criteria

- [ ] AC1 — The context plane in the kernel's model step (deliverable 1).
  - A threshold crossing compacts before the next `model_step`, its record before the next request. An overflow, by error or by stop, is answered by a model-free compaction and a retried step, one `kernel.retry.scheduled{errorClass: 'context_overflow'}` each, up to `overflowAttempts`.
  - A run past `maxCompactionsPerTurn` ends `failed/context_overflow` with `errorClass: 'compaction_limit'`, and a `compact` directive compacts once.
  - The summariser's call runs through the extracted model-call path under purpose `compaction`, charged to a model call, and a refused reservation evicts. INV-K2-1 and INV-K2-2 hold.
  - A promised projection is awaited, and without the member a run is as at e07b6a6. Every case was red first, and the ADR records the form, the member's contents and the forms not taken.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The message projection (deliverable 2).
  - Over SQLite, each main request holds the task and the earlier steps' items read from the ledger, and the stand-in-projection case fails.
  - A second request reuses the first's stable and context chunks by reference.
  - A spilled handle is printed only after its binding commits, and the early-assembly mutant is refused by `checkPrinted`. A drafted edit commits before the request that renders it.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The recorded request (deliverable 3).
  - Every assembled call commits revision 2, schema-valid with `model-aisdk`'s adapter kind. `readRequest` reads it back and `requestParts` rebuilds the sent request byte for byte, and `checkPrefixStability` finds nothing.
  - `model`'s new builder is additive, `requestedDraft` is unchanged, and revision 2's `adapter.kind` admits `@heniochos/model-aisdk#aisdk-anthropic-messages` without touching `componentKind`. The semver verdicts of each form tried are recorded, and the ADR states what the composed path asks of T94d's capture member.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The chain and the state port (deliverable 4). On the composed run: compaction at the trigger with its record first; the overflow answered and retried; the compaction limit's outcome; the dormant knob reported; the summariser's own usage line in the test configuration; the tampered digest and the unbound span refused. The `TASK_STATE_PORT` mutant fails. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The instruction set (deliverable 5).
  - `instruction.discovered` commits before the first request, under the `instructions` instance's producer, and the context tier holds the bound files once, in K5's order. A later file change does not reach the run, and an empty set proceeds.
  - Every `context.compaction.recorded` carries `compact`'s instance id. The ADR records the `context` kinds attributed to `compact`'s instance, for REC.2. On A1 a credential-pattern edit commits, and the resumed run's producers equal the fresh run's.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The resumed run (deliverable 6). Through `resumeComposedRun`, the next request after a resume holds the earlier steps' items with the prior's stable and context chunks by reference, and the in-memory-`history` mutant fails. The resumed run's bound set is `resumeInstructions` over the lineage: no second `instruction.discovered` is appended, and a file changed before the resume does not reach its requests. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Moved to T94n (ruling 1 for T94g, point 6; ruling 0 for T94o).
- [ ] AC8 — Moved to T94e, which landed it (ruling 2 for T94g, point 1).
- [ ] AC9 — Host safety (deliverable 9).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every dialling child loads the no-network guard, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC10 — The seam (deliverable 10).
  - A `git diff` against T94f's close shows changes only where deliverable 10 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` or `kernel` finding, the kernel's new `context` edge included.
  - T93's, T93a's and T94's to T94f's tests pass unchanged, with four exceptions:
    - the export lists they hold;
    - the stand-ins this ticket replaces (`ComposedRunSeams.project` and `.fillers`, and `test/composed-support.ts`'s stand-ins for them);
    - T94c's producer case, for the `context` and `instruction` kinds;
    - T94d's composed call-recorder cases that read revision 1 and the client's stored body, which revision 2 replaces (ruling 0 for T94g, point 4).

    krn-224's `sdk` reading is still pending.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC11 — The records (deliverable 11).
  - D-T66-5, D-T75-3 and D-T76-3 are flipped DONE under the date rule, or carry their met-not-flipped notes, D-T66-5's naming its skills-index clause as D-T81-5's at T94k.
  - D-T69-5 takes a dated note naming its later-request clause met here and its other clauses T94n's, with no flip. D-T78-4, D-T21-1 and D-T94-1 take their dated notes, and D-T44-8 is flipped DONE under the date rule, or carries its met-not-flipped note.
  - The PR and the run ledger record the move and the cut with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC12 — Two ADRs, ADR-309 and ADR-310, the next free numbers after T94f's (ruling 3 for T94g, point 1), re-confirmed at the worker's run.
  - **ADR-309, the context plane in the kernel's model step.** It amends ADR-193 and ADR-260, and follows ADR-287's binder rule. It records:
    - the gap at e07b6a6;
    - the `KernelDeps` member, its name and what it injects: the chain, the observation builder, the summariser's request assembler and the state check, and how the projection's chunks, record and references reach them;
    - the awaited projection and the extracted model-call path;
    - K1's points and their records: the implicit directive, the `compact` directive, row 8's retry and its end, and the summariser's call with its reservation, charge, refusal and `allowedTools`;
    - INV-K2-1's and INV-K2-2's call sites and outcomes;
    - the `context` edge;
    - forms (a) and (c), not taken;
    - the semver verdict and the dependents' ranges.
  - **ADR-310, the composed run's context plane.** It records:
    - the projection's function and name, where it is built in `buildRun`, each `AssemblyInput` member's source, the layout, the window, the counter and the edits' commit point;
    - the chunk and assembly storage, and `checkPrinted`'s outcome;
    - revision 2's builder and its `adapter.kind` form, each form tried with its verdict, the in-place edit's reading, how the recorder learns the references, which reference `request` names against ADR-232's revisit trigger, and whether the composed path still asks T94d's capture member;
    - the chain's config and deps, the fallback window, the summariser role and its REC.2 reading, and the dormant report's place;
    - the instruction set's compile, the selection's `workspace` and `generation`, the host port's reader, the filler at assembly, the census's call site and the order after `opened`;
    - the producers, the `context`-kind attribution reading and A1's;
    - the resumed run's refold, `resumeInstructions` over `buildRun`'s `resumption`, and any projection added to the resumer's views;
    - every stand-in it replaces, by ADR-301's and ADR-302's names, and every stand-in it leaves, with its insert.
  - Each notes that its items land here by the rulings deliverable 11 names. Each point where the spec, K1, K2, K4 or K5 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC13 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` or `kernel` finding and krn-224 reading `sdk` pending;
  - `pnpm api` drift and semver: `kernel`, `model`, `contracts` and `sdk` as the gate sizes them, each dependent peer range following;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3; T94c ruling 0, point 1). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed run's context plane, its recorded requests and its instruction set, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and the split's last insert, T94o, closes it (ruling 0 for T94o).

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part: K1's loop points in `kernel`, through its allowed `context` edge; revision 2's builder in `model` and its `adapter.kind` pattern in `contracts`; the assembler, chain, state block and handles in `context`; the instruction compile and its file reads in `instructions`;
- **enforced safety by default**: no handle printed before its binding commits; no state block omitted from an applied compaction; instruction text never at rest in plaintext;
- **one ledger identity**: every model-visible input a ledger fact, so each request rebuilds from the ledger alone, over one SQLite store per scope, with the composed components' events naming their instances;
- **secrets**: fake credentials only; secret names only in the host snapshot; no value logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01, LV-02 or LV-06 cell is claimed from fixtures;
- **reserved strings**: the kinds, schema ids, slot keys, refusal codes and handle forms exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two, ADR-309 and ADR-310 (AC12). Their consumers are:
  - T94h to T94o, which bind the rest of the composed run over this context plane, and T94k, which adds the skills index, the MCP surfaces and the admission's static prefix to it;
  - T95, T96, T98 and T100, whose flows and legs run composed runs; T101, T103, T116 and T117, which run the legs over it;
  - REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8);
  - SD-131, SD-132 (T52); SD-134 (T53); SD-133 (T66); SD-144 (T75); SD-143 (T75a); SD-145 (T90); SD-165 (T93);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182, SD-200 (T94a).
- **Kit:** none. `sdk` is a composition, and its census and S0 are T94i's.
- **The requirement index** (form A, as T94a to T94f use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp:** REQ-KRN-500 to -507, -533 and REQ-POS-204 (T66's); REQ-KRN-515 to -522 and -558 (T75's); REQ-KRN-523, -535 to -539 and -549 (T76's and T76a's); REQ-KRN-545 and -546 (T52's); REQ-KRN-317 (the model part's); REQ-RUN-216 (T21's); REQ-POS-300 (T51's). Each landed at its own layer, and its legs are its own rows. The PR names each binding. Stamping them would add a `reqindex` warning for each landed owner.
- **The questions this contract settles** (START's five):
  1. **The assembler in the model step.** It needs a `kernel` change (deliverable 1; ruling 0, point 2): at e07b6a6 the kernel cannot await the assembler, run the implicit directive, take `compact` or retry an overflow. With it:
     - the projection is the assembler over the ledger's transcript (deliverable 2), recording `prepareHistory`'s edits as `context.edit.recorded` and storing its chunks and assembly as content;
     - each request is `model.call.requested@2` (deliverable 3);
     - the chain records one `context.compaction.recorded` per directive under `compact`'s instance, with the state block in its `state` member (ADR-253). Its summariser's calls are `model.call.*` under purpose `compaction`, and each overflow retry is `kernel.retry.scheduled{context_overflow}` (deliverables 1 and 4);
     - the instruction set records `instruction.discovered` under the `instructions` instance before first use (deliverable 5);
     - each spill binding is on its call's `effects.effect.settled` revision 2, which T94e commits and deliverable 2's `checkPrinted` reads.

     D-T67-3's static prefix and notice are T94k's.
  2. **Skills** (D-T81-4, D-T81-5): T94k's, by ruling 0 for T94g, point 1. The seam is in the code:
     - `createSkills` needs `authSessions`, "the engine's authentication" in D-T81-5's text (`instructions/src/skills.ts:89–96`), which comes with T94h's engine bindings (ADR-299 decision 5 leaves the engine's authority to T94h), and an invocation reaches the run only as a principal input, through T94h's input port (the coordinator's ruling 1 for T94f, point 3);
     - each script call binds the run's decision context, `runContext` (ADR-307 decision 6), and the tools plane (T94d's), since `SKILL_SCRIPT_TOOL` is a tool.

     **The refused skill's durable record** (D-T81-4): no registered record admits it. The six `skill.*` kinds name owner `skills`, which no graph part is (ADR-265), and `instruction.refused` is unstated (chain notes, T53). So T94k either states a record its owner allows, as an additive `contracts` source, or records REC.2's owner ruling.
  3. **MCP and trust** (D-T82-4, D-T80-5): T94k's.
     - **The placement** is `SandboxHandle.interactive` over the placement's admission, with the decision's authorization stamped on each start (D-T82-4's notes of 2026-11-26 and 2026-11-27), the fence, the placement's stop kind, the lifetime and the protected roots (`tools-mcp/src/client.ts:67–77`). Its surface refresh and summaries ride this ticket's projection.
     - **The credentials:** this ticket calls no T94e handle at an MCP server's start. T94e's handle is the model placement's, minted at admission (ADR-305 decision 9). An MCP server's `PlacementCredentials` is a tool placement's, which only `mint` at that placement's dispatch returns, and that is T94j's (ruling 1 for T94e, point 2). It rejoins D-T82-4 in T94k, after T94j's `mint` (ruling 0 for T94g, point 5).
     - **Trust:** `{ part: "trust" }` joins `buildRun`'s `extra`, so `headerProducers` puts it on the header and the takeover alike (ADR-307 decision 4; T94f's review 1, finding 5). The trust journal and `admissionReader` feed both skills and `tools-mcp` (`instructions/src/admission.ts:364`), which is why trust goes with them.
  4. **`inspect`'s views and the byte scan** (D-T52-7, D-T53-3): both T94n's, as T94k's cut 1 (ruling 0 for T94o).
     - The composed run's `inspect` passes `TRANSCRIPT` and `HANDLE_TABLE` as `InspectDeps.projections` (`effects/src/replay.ts:270–281`), a read-side binding over this ticket's records.
     - The byte scan is fixture-verified over SQLite with the real keystore, after the set is compiled, revealed (`revealInstruction`, `instructions/src/binding.ts:49`) and committed. Its live-only leg is LV-07 COMPOSED at T117 (D-T53-1), and `inspect`'s live legs are D-T52-2 to -6.
  5. **The resumed run.** It refolds from the transcript and rebinds the instruction set through `resumeInstructions` (deliverable 6), over T94f's shared `buildRun`, whose resumer port already passes `TRANSCRIPT` and `HANDLE_TABLE` (ADR-307 decision 3). The producers that carry over are `buildRun`'s `extra` through `headerProducers` (ADR-307 decision 4): T94c's instance producers, `{ part: "effects" }`, `{ part: "tools" }` and `{ part: "egress" }`, A1's `{ part: "context" }` if deliverable 5 adds it, and later T94k's `{ part: "trust" }`.
- **Ruled by the coordinator's rulings for T94g:**
  - **ruling 0** (`2026-11-30-T94g-ruling-0.txt`, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`):
    1. the cut to T94k is taken;
    2. the `kernel` change is form (b), with red-first tests, `kernel` as the gate sizes it, and its `context` peer only as `package-graph.csv` allows;
    3. the additive `model` export for revision 2 is accepted;
    4. T94d's request-body capture member stays, and the ADR states whether the composed path still asks for it;
    5. D-T82-4's `PlacementCredentials` clause rejoins D-T82-4 in T94k;
    6. T94f's resume function passes `TRANSCRIPT` and `HANDLE_TABLE`, which it now does (ADR-307 decision 3);
    7. the size, with its plan-check cuts, which rulings 1 to 3 replaced;
  - **ruling 1** took deliverable 7 to T94k now (point 6), and kept the summariser's half here, so the `kernel` change is not split;
  - **ruling 2** (`2026-11-30-T94g-ruling-2.txt`, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`) took the spill revision on to T94e (point 1), and made deliverable 6 the conditional plan-check cut, to T94j (point 2);
  - **ruling 3** (`2026-12-01-T94g-ruling-3.txt`, SHA256 `8d992cd59e0bb2a8e04ea2caa320e06456b333f562f9b9cab3652b6ad7180b64`) moved the reading point to T94f's close, routed `adapter.kind` here, ended D-T69-5's flip at T94g, and gave the letter map of ruling 0 for T94o.
- **Points left to the worker, each recorded in an ADR:** the kernel member's name; the projection's name; the stable text's source; the chunk counter; the fallback window; the summariser role's configuration; where `prepareHistory`'s edits commit; how the recorder learns the stored references; the `adapter.kind` form; the host port reader's name; the selection's `workspace` and `generation`; the instruction set's order after `opened`; the dormant report's place; INV-K2-2's outcome; the run's outcome on a `checkPrinted` refusal; whether the resumer's views need a projection of this ticket's.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at e07b6a6, against the tree the worker starts from;
  - ADR-296's and ADR-299's names, and ADR-300's to ADR-308's (`startComposedRun`, `buildRun`, `Resumption`, `extra`, `headerProducers`, `ComposedRunSeams.project` and `.fillers`, `opened`, `runCalls`, the capture member, `ComposedToolPlane.surface`, the spill seam, `runBudget`, `runContext` and `resumeComposedRun`);
  - spec:1501, :2627, :2638–2642, :3037, :3049 and :4472; K2 §3–§4 and §6.3; K1 §6.3 row 8.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90).
  - Regenerate the API reports after the last edit (chain notes, T68).
  - A structural position declared on a revision need resolve only in that revision (`tooling/registry/positions.mjs`'s at-least-one-version rule; worker ruling 2 for T94f).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a, T75a, T66).
  - The context kit's children run long under load. Measure krn-221 and the context kit child at the gate (chain notes, T76a, T81 and T82b).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
  - A `contracts` peer range reads `^0.35.0` (the operator's answer, addendum 19, item 27), at contracts 0.35.3.
- **Size.** The whole routed scope was about 2,900 changed lines raw, against a read budget of about 1,750, so the rulings cut it. T94's plan check had put this slice at about 1,300, at about 130 lines a row. It did not count deliverable 1's `kernel` change, which no row's text sized.
  - **Kept here,** by deliverable, re-sized at e07b6a6 (ruling 3 for T94g, point 9):
    - 1, the kernel's context plane: about 355 in `kernel/src` (the member and its plumbing about 60, the awaited projection 10, the implicit directive 70, the summariser's call over the extracted model-call path 120, `compact` 15, row 8's retry by error and stop with its end 55, INV-K2-1 and -2 25) and 300 of tests, about 655;
    - 2, the projection, with the later request's case: about 170 in `src/defaults/` and 130 of tests, about 300;
    - 3, revision 2 with `adapter.kind`: about 25 in `model` and 35 of its tests, about 5 in `contracts` and 20 of its tests, and about 25 in `src/defaults/` and 60 of tests, about 170;
    - 4, the chain and the state port, with the member's observation builder, summariser request assembler and state check: about 150 and 150, about 300;
    - 5, the instruction set and the producers, with the host port's reader and A1's case: about 65 and 115, about 180;
    - 6, the resumed run, now that the views are passed and `buildRun` is shared: about 20 (the `resumeInstructions` branch on `resumption`) and 80 of tests, about 100;
    - removing `ComposedRunSeams.project` and `.fillers`, with `test/composed-support.ts`'s stand-ins: about 30;
    - 9, the scan's additions: about 10.
  - That is about 1,745 (about 1,500 to 2,000), at the read budget's edge (about 1,750). Recent tickets ran 17–90% over their plan checks, and T94b about 55%. Extracting the model-call path (`kernel.ts:1363–1619`, about 255 lines) counts its moved lines as removed and added, so deliverable 1 alone may reach about 900, and both conditional cuts are then likely.
  - **If this ticket's own plan check sizes it raw over about 1,750,** the worker returns the per-deliverable breakdown, and the coordinator rules on the conditional cuts, in order. Neither touches the `kernel` change:
    - **first** (ruling 2 for T94g, point 2): deliverable 6 (the refold and `resumeInstructions`, about 100), to T94j, beside D-T78-4's `resumeApprovals`, so D-T78-4 closes there. A ruling that takes it moves AC6 and D-T78-4's refold clause to T94j. This ticket is then about 1,645;
    - **second,** proposed here: deliverable 3 (revision 2's builder, `adapter.kind` and the recorder, about 170), to T94n, the shared overflow (ruling 0 for T94o; ruling 3 for T94g, point 6), before T101. It has no `kernel` part. Until it lands, each request stays revision 1 with the client's stored body, which T94d's recorder records. Since `lastRequest` reads only revision 2 (`requests.ts:135–150`) and a capture commits only with the record that cites it (`ledger.ts:196`), the cut takes with it AC2's chunk-reuse case, AC6's by-reference clause, deliverable 2's chunk and assembly storage, D-T66-5's recorder clauses and D-T44-8, and notes 5.1 to 5.3 drop revision 2. That is about 1,475, less what moves with it.
  - **T94k** is about 1,640 with cut 1 (about 1,430 to 1,880), less its cut 1 to T94n (D-T52-7 about 110, D-T54-4 and D-T53-3 about 130), so about 1,400 (about 1,200 to 1,650) as ruling 0 for T94o leaves it. It is D-T80-5's eight bindings about 340, D-T81-5 with `ScriptRun` in the sandbox about 420, D-T81-4 about 80, D-T82-4 whole with its credentials and a composed stdio case about 360, and D-T67-3 about 200. Its D-T67-3 likely needs a narrow `kernel` touch, which its drafter weighs from the code and the coordinator rules on. Its plan-check cuts go to T94n, the shared overflow.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750).
  - The coordinator accepted the eight-way cut it proposed (T94 ruling 1), and T94c's ruling 0 re-lettered this slice T94g.
  - This contract's drafter found it about 2,900 raw. Ruling 0 for T94g took skills, MCP and trust to T94k, ruling 1 moved deliverable 7 there (now T94n's), ruling 2 sent T94d's spill revision on to T94e, and ruling 3 moved the reading point to T94f's close.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-01: by the coordinator's worker ruling 1 for T94g of 2026-12-01 (`2026-12-01-T94g-worker-ruling-1.txt`, a gitignored work file, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`), this ticket was cut at the package boundary. It kept deliverable 1, the `kernel` change, with AC1, AC9 over `kernel`'s new modules, AC10 over point 4's narrowed list, AC11's dated notes with no flip, AC12 as ADR-309 only, and AC13; the composition kept its stand-in projection and bound no chain. Deliverables 2 to 6 with AC2 to AC6, the removal of `ComposedRunSeams.project` and `.fillers` with their test stand-ins, ADR-310's content, and the records that go with them (D-T69-5, D-T78-4, D-T21-1, D-T44-8, and D-T66-5's, D-T75-3's and D-T76-3's composition clauses) moved to T94g.1, the run-time insert at chain row 95g after this one (`095g_T94g.1__context-plane-composition.md`; see `00_MANIFEST.md § Plan extensions`, its line of 2026-12-01T07:39:23Z), with this ticket's two conditional plan-check cuts as its own. AC2's first case moved with deliverable 2 (point 3), and its form is the coordinator's rulings 0 and 1 for T94g.1 (`2026-12-01-T94g.1-ruling-0.txt`, SHA256 `d87a3370e3192bcfda164f0f45d4d530ad5c9781367a44552ddbcc8d3fef6bc0`; `2026-12-01-T94g.1-ruling-1.txt`, SHA256 `e401d46b5a1c93abeb1bc834b6f7f65d121dc2433c714a0ea308a4d167029d40`). Where a later contract or note names T94g for one of those items, read T94g.1. By the coordinator's worker ruling 2 for T94g (`2026-12-01-T94g-worker-ruling-2.txt`, SHA256 `ac24e9d91a0f32c4f2634fe6535737874763e367a9e1ea0e2f788114983a835a`), deliverable 1's summariser request carries no tool definitions and no `toolChoice` (`model/src/wire.ts:102–103`), and `ToolPlane` gains one optional member for the calls the kernel rejects itself; ADR-309 records both. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the decider, `mint` and `revoke`, the reflection revocation and the egress ask, and the `mint` D-T82-4's `PlacementCredentials` takes (:317, :318, :469), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract or its notes give T94k skills, MCP and trust: D-T80-5, D-T81-4, D-T81-5, D-T82-4 with its `PlacementCredentials` clause, D-T67-3, the skills index, `{ part: "trust" }` and its size (:25, :53, :56, :73, :77, :117, :170, :176, :243, :300, :318, :374, :443, :461, :462, :466, :467, :469, :474, :477, :481, :516, :520), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Its "T94k's cut 1" (D-T52-7, D-T54-4 and D-T53-3; :26, :264, :321, :471, :484) was the cut of T94k's skills, MCP and trust draft, since split into T94k.1 and T94k.2, and stays T94n's. Where its note of 2026-12-01 gives T94k the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close (:525), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). Of deliverables 5 and 6, AC5 and AC6, which its note of 2026-12-01 sends to T94g.1 (:523), the instruction set's compile, its filler, its record and `resumeInstructions` on a resume (:232–262, :274–275, :347–352) are T94k's, the run-time insert at chain row 95k (`095k_T94k__instruction-set.md`), by the coordinator's worker ruling 2 for T94g.1 of 2026-12-01 (`2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`), point 2. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where this contract gives T94k each MCP server's surface refresh and summaries, or the MCP surfaces, in this ticket's projection (:318, :443), the first surface is T94k.1's (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k), and each later surface, the refresh before each request and the summaries are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z), as D-T82-4's refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Each later surface commits before the next request with `context`'s `refresh_prefix` edit, since this ticket's layout renders no tool change append-only. The budget notice in this ticket's projection is T94o's (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), point 7. Of D-T81-5, which the notes above give T94k.2, a skill script's execution, with the `instructions` export, goes to a later insert with an `authority` change, by the same ruling, point 3, and the coordinator's ruling 2 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-2.txt`, SHA256 `97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802`), point 2. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.
