# T94c — The composed coding run's start: the compaction filler, the kernel from the composed assembly, and its admission

- **Sequence:** 95c of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b
- **Run:** `implement-spec spec=docs/tickets/095c_T94c__composed-run-start-and-admission.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the third of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition. T94 kept the surface (ADR-296). T94a built the custody+broker sidecar entry point and the policy-file reader, and T94b the `LiveCoreComposition` assembly, its start order and the host port.

T94 ruling 1 gave T94c "the composed coding run's start". T94's ruling 2, the routing of D-T94-4, and T94a's and T94b's rulings added to it, and the coordinator's ruling 1 for T94a's worker moved T94a's deliverable 4 and AC4 here. This contract's drafter sized the whole at about 3,600 changed lines raw against this budget, so the coordinator cut it in three (the coordinator's ruling 0 for T94c, recorded on D-T94-1; Notes, "Size"). This ticket keeps the run's start up to its command path:
- fixes `context/compact@1`'s filler through compose (D-T94-4), so the reference agent assembles through `assemble`;
- starts a composed coding run from `sdk`: T94's compile with T94b's implementation digests, compose's plan binder and `assemble` over T94's `definitionComponents`, and the kernel from `createKernelFromAssembly`, over the real SQLite store;
- gives the composed components' events their instance-bearing producers (T94 ruling 2; REQ-RUN-216's composed binding);
- admits the run through `createAuthority` over T94b's per-run macOS sandbox, `sandbox(request)` (ADR-299 decision 10), with the definition's mode as its selection (D-T56-5's selection clause) and the egress check bound to egress's `checkEnforceability` (D-T49-4);
- builds the run's decision point from its `RunAuthority`, as the run's `decide` and its effect gate's, with the point's guard as the sandbox's authorizations (D-T55-6's three composition bindings, moved here by ruling 0);
- binds the sandbox core's recorder to the run's part sink, stating the two sandbox kinds it needs (D-T46-7), and the materialise hook to `materializeWorkspace` (D-T48-3);
- binds T93a's completion-gate pairing as the kernel's completion factory, with the run's ledger reader and clock (D-T87a-6, D-T89-5);
- refuses, on the composed run, a command while an imported secret is in the orchestrator's environment (D-T61-4's first composed refusal).

The tools plane, the model client's per-run ports and the composed cells on the real backend go to the next insert, T94d. The budget, broker and credential bindings go to the one after, T94e, with T94a's deliverable 4 and D-T32-5 whole. Resume and approvals, the context plane, the engine and the eval field follow as T94f to T94i, and T94j, after T94i, takes the broker's run-time gates (Out of scope).

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). Every mechanism this ticket adds lives in the part that owns it: `contracts`, `compose`, `sandbox` and, by the coordinator's ruling 0 for T94c (point 3), `kernel`.

This ticket was inserted at run time after T94b. Its code citations are at 0d25cef, T94b's close. T94a landed at a671c8a (PR #121; ADR-297, ADR-298) and T94b at 0d25cef (PR #122; ADR-299), so their names are the landed names, cited by ADR decision. The worker still re-confirms everything against the tree it starts from:
- every file, symbol and line;
- every T94 name against ADR-296 and T94's code;
- every T94a and T94b name against ADR-297, ADR-298 and ADR-299 and their landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its second, `T94-plan-check-2.md`, SHA256 `a3197f9504659ece9ab5f8be4b8701c30fa62b7481e2c1dd61e56ced13d5f24c`: the T94c slice and the census finding;
  - T94's run-ledger plan, `docs/planning/work/BUILD/inserts/T94-split/T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the owed-row table's rows for this ticket's ids;
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "MOVES TO SEVEN RUN-TIME INSERTS", its T94c entry;
  - the coordinator's ruling 2 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-2.txt`, SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`: "THE ROUTING", item 1;
  - the coordinator's routing of D-T94-4, `docs/planning/work/_coordinator/2026-11-29-D-T94-4-routing.txt`, SHA256 `bedb0bce070ce4049a629ca588a79556f1d7f6c251f49d652696b7e5b6c820e1`: "THE SPEC'S READING" and "WHAT T94c'S CONTRACT MUST SAY";
  - T94a's ruling 1, `docs/planning/work/_coordinator/2026-11-28-T94a-ruling-1.txt`, SHA256 `5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f`, point 4 (b) and (d);
  - T94b's rulings 0, 1 and 2, `docs/planning/work/_coordinator/2026-11-28-T94b-ruling-0.txt` (SHA256 `b5f0aec1819a26a698477a962e3ae16ae04923a06652891bd40f7653eef42733`, item 4), `2026-11-28-T94b-ruling-1.txt` (SHA256 `04a3a4efd3a63b79c6d38f554720ce0a5e9ecbfdbb3b497cdcfcafb74439af61`, point 2) and `2026-11-29-T94b-ruling-2.txt` (SHA256 `d6a6cdce89ba275a9074de1839185eacce194790bfaa2c760e4b4426911fbbfb`, "THE SEAM T94c OWES", which this ticket hands to T94e);
  - the coordinator's ruling 1 for T94a's worker, `docs/planning/work/_coordinator/2026-11-29-T94a-worker-ruling-1.txt`, SHA256 `a651e057c3b677e9fd24ddff3b1464279710ffa7db6b5e963bc8fc231cd65585`: "THE CUT", which moved T94a's deliverable 4 and AC4 to T94c, and which ruling 0 for T94c (point 5) amends to T94e;
  - the coordinator's ruling 0 for T94c, `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`: the three-way cut and the re-lettering (point 1), D-T94-4's form (point 2), the `kernel` change (point 3), D-T55-6's three bindings (point 4) and T94a's deliverable 4 (point 5);
  - the operator's answer to D-T94-4's form, addendum 19, item 27, of the gitignored record `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt` (append-only, so cited by its addendum and item, not by a hash): "SlotContract member, 0.35.0 (Recommended)", as ruling 0 quotes it;
  - the coordinator's ruling 1 for T94c, `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-1.txt`, SHA256 `a5ce26eef99fdfda2beef174bb9ee97b26624fee21188fab22aab72a68f3d123`, with review 1, `docs/planning/work/BUILD/inserts/T94c/review-1.md` (SHA256 `d229c34978b8fda19cc13fe4d9a2bca3547436aa53ff1b7acb5af74bd623ef7a`): its eighteen findings are applied here, with point 2's selection clause, admission bound, tariff and cut order;
  - the coordinator's ruling 2 for T94c, `docs/planning/work/_coordinator/2026-11-30-T94c-ruling-2.txt`, SHA256 `35aba92b74edee09d6350c41e7f9b4e2bb3a1508c01cf4a80bffa8f29036f2f4`: the reading point at 0d25cef and the landed names, the host-held fillers, T94j, D-T89a-4 and D-T65-5's stop signal, T94b's cuts, and its URL fix;
  - the coordinator's ruling 0 for T94d, `docs/planning/work/_coordinator/2026-11-29-T94d-ruling-0.txt`, SHA256 `95089638e4cf985d0f6e0d8bfb441309fa3f049c78075cb52e6b2e2443e59a91`: point 3 (D-T89a-4 to T94f) and point 4 (D-T65-5's stop-signal clause to T94d);
  - the coordinator's ruling 0 for T94e, `docs/planning/work/_coordinator/2026-11-29-T94e-ruling-0.txt`, SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498`: point 1, the new T94j (row 95j, after T94i) with D-T59-5's run-time clauses, and the closes of REQ-DX-110 and D-T94-1 moved there. D-T59-5's dated note at T94e's insert commit names each clause's insert;
  - the coordinator's rulings 1 and 2 for T94b's worker, `docs/planning/work/_coordinator/2026-11-29-T94b-worker-ruling-1.txt`, SHA256 `d711fbbe105db8a742321cf85e9e3344233391230bfea850ef94ab11164f9023` (no cut taken) and `docs/planning/work/_coordinator/2026-11-29-T94b-worker-ruling-2.txt`, SHA256 `22931d16d3a13a3122a39ee4f56d3e0059c935b3b2b40975b1baf524d4377646` (the model backends' URL fix, ADR-299 decision 13).
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)), with its dated notes of 2026-11-21 (T77a), 2026-11-27 (T90a), 2026-11-28 (T93a, T93b) and 2026-11-29 (the eight-way split, at T94a's insert): the paragraphs that bind a row to "the composed run".
- **What T94, T94a and T94b landed** (at 0d25cef; re-confirm each by name):
  - ADR-296: decision 4 (`compileDefinition`, `compileShipped`, `definitionComponents`), decision 7 (the implementation digests as caller input), decision 9 (the compaction finding) and decision 10 (what the inserts take);
  - ADR-297 (SD-182):
    - the starter `startCustodySidecar(options?)` (`src/defaults/sidecar.ts`), resolving to `CustodySidecar { channel, pid, lost, stop }` (decision 5);
    - the env-import intake through `options.imported` and keystore's `holdImportedSecrets` (decisions 5 and 8);
    - the one-run-at-a-time limit (decision 3; T94a's contract, `095a_T94a__sidecar-entry-and-policy-reader.md`, :197 and :492, as a second source);
    - the in-child deps left unbound, so a metered call through the broker fails closed `budget_unavailable` until they are bound (decision 9);
    - `AUTHORITY_PLACEMENTS` (`src/defaults/placement.ts`; decision 10);
  - ADR-298 (SD-200): `readPolicyFiles(files, deps?, options?)` (`src/defaults/policy-files.ts`), answering `HostPolicies { policies, absent }` (decisions 1, 6 and 8);
  - ADR-299 (SD-164's assembly half):
    - `createLiveCoreComposition(config, deps)` (`src/defaults/live.ts`; decision 1);
    - its six fields as calls, `engine()`, `model(request)`, `sandbox(request)`, `store()`, `keystore()` and `egress(start, deps)` (decision 2);
    - `createCompositionHost(readers?)`, with `CompositionRoots.policyFiles` derived and unread (`src/defaults/host.ts`; decision 6);
    - `implDigests(kinds)` (decision 7) and the roots (decision 8);
    - `sandbox(request)` over `RunSandboxRequest { run, mode, sink, record, fingerprints, authorizations }`, answering `Result<RunSandbox, Refusal>` (`live.ts:88`), `RunSandbox { sandbox, provider? }` (`src/defaults/run-sandbox.ts:36–53`; decision 10);
    - `model(request)`, answering `Result<ModelRoute, Refusal>` (`live.ts:86`), `ModelRoute { client, credentials }` (`src/defaults/model-route.ts:34–51`; decision 11);
    - the per-run seams it leaves and its tests' stand-ins, with `definitionComponents`' three host-held fillers, none supplied (decision 12);
    - the URL fix: each backend keeps the base URL's path, and the dispatch gate admits only a request under the base, by origin and path prefix (decision 13);
    - `sdk` 0.1.4 (decision 16). `contracts` is 0.34.0;
  - the D-T94 rows: D-T94-1 (the moved items), D-T94-4 (the compaction filler).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6), this ticket's part;
  - [REQ-RUN-216](../2_canonical_spec.md#req-req-run-216) (§5.1, spec:1501): the envelope's `producer` carries the K7 component instance id when the producer is a composed component;
  - [REQ-KRN-516](../2_canonical_spec.md#req-req-krn-516) (spec:2635) and [REQ-KRN-522](../2_canonical_spec.md#req-req-krn-522) (spec:2641): the `context/compact` chain runs its components in order, and each strategy is a component in that slot;
  - for the boundary only: [REQ-SEC-521](../2_canonical_spec.md#req-req-sec-521) (§7.1, spec:2093) and [REQ-SEC-440](../2_canonical_spec.md#req-req-sec-440) (§7.2, spec:2170), whose composed bindings are T94e's.
- **Design anchors** (re-confirm at build time): K7:242, :244 and :246 (`docs/design/K7_composition_definitions.md` §3.4: `model/request` and `tools/args` are chains, `context/compact` a "chain (ordered strategy list, REQ-POS-506)"); S2:535–552 (`docs/design/S2_remote_sandbox_manifest.md`, the source payloads of `sandbox.probe.recorded` and `sandbox.session.created`, as `docs/design/X1_artifacts/event-registry.csv:339, :341` cite them); U1:1366.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T87a, T90a, T93a, T93b, T94a and T94b.
- **The style guide:** `docs/contributing/style.md` (AC13).
- **Code** (at 0d25cef, T94b's close; re-confirm against the tree the worker starts from):
  - **D-T94-4's sites:**
    - `contracts`: `src/compose/vocabulary.ts`, the `slot` helper and `SLOT_CATALOGUE` (:74–110; `context/compact@1` at :102, `model/request@1` at :104, `tools/args@1` at :106); `src/sources/compose.ts`, `SlotContractSchema` (:47–60); `api/compose.api.json`, `SlotContract`'s report entry (:412–426);
    - `compose`: `src/assemble.ts`, the slot contract's lookup and the chain check (:292, :307–309), and the `slot` and `chain` accessors (:396–409); `src/intercept.ts`, an object filler fronted by a proxy whose non-function members read through (:20–45); `src/resolve.ts`, a chain's members sorted by their declared ordering (:251);
    - `context`: `src/assembly.ts`, the binder's read of the slot (:27–29), and `src/compact.ts`, `CompactionStrategy` (:126–137);
    - `sdk`: `src/defaults/assembly.ts`, the `summarize-oldest` filler built for its instance (:171–178);
    - `tooling/test/binders.test.mjs`, the context binder's read with `compaction: []` (:217–222);
    - `tooling/api/semver.mjs`: a changed signature sizes `signature-changed`, major (:175–181), and a changed schema digest `schema-changed`, minor (:262–263);
    - the breaking move's sites: the 22 `^0.34.0` peer ranges in `packages/*/package.json`, `CONTRACTS_MAJOR` (`contracts/src/factory.ts:89`) and the reference literal (`contracts/test/fixtures/reference-part.ts:81`), none of them in the lockfile;
    - where `heniochos/slot-contract@1` is read: only `contracts/schemas/slot-contract.1.json` and `contracts/api/package.api.json:408`. `heniochos/plan@1` holds slot keys only, and resolve reads only a slot's kind, removability, cardinality and order (`compose/src/resolve.ts:146, :211, :221, :247–251`).
  - **The run's start:**
    - `sdk`: `src/defaults/assembly.ts`, `compileDefinition` (:94–136), `compileShipped` (:142–156) and `definitionComponents` (:205–221); `src/defaults/completion.ts`, `pairCompletionGate` and its inputs (:26–87);
    - `compose`: `src/bind.ts`, `PlanBinderDeps` and `createPlanBinder` (:64–66, :95);
    - `kernel`: `src/assembly.ts`, `AssemblyDeps` with `producers` and `opened` (:22–30) and `createKernelFromAssembly` (:61–105); `src/kernel.ts`:
      - `REQUIRED_SEAMS`, `decide` among them (:241), checked at start (:863);
      - `KernelDeps` (:323–362), with `bound` and `tariff` (:343–347);
      - the refusal of an unpriced run under an enforced `cost_usd` (:871–874, :961), which `default@1` enforces (`budget/src/profiles.ts:32`);
      - the refusal of a strategy whose validators no gate meets (:866–869, :941–950);
      - the admission call (:770–777), the header's commit (:1025) and the grants record settled after it (:1050–1051);
      - the materialise hook's one call (:1124–1135);
    - `sdk/src/defaults/completion.ts`, `CompletionInputs.limits` (:34);
    - the tooling harnesses whose stand-ins this ticket replaces: `tooling/test/kernel-run.mjs` (the conservative bound :112–125, `world` :156–227, `commandWorld` :423–624) and `tooling/test/coding-run.mjs` (`codingWorld` :407–615).
  - **The instance producers:**
    - `contracts/src/generated/types.ts`, `ProducerRef`'s optional `instance` (:406–415);
    - `kernel/src/kernel.ts`, `KERNEL_PRODUCERS` (:229–239) and the header's `createRun` with them (:1025–1028); `kernel/src/assembly.ts`, `same` (:33) and `ledgerOf`, which appends the composition's producers after the kernel's (:36–58, :45–46);
    - `ledger/src/ledger.ts`, `attribute`: a draft takes the first header producer whose part owns its kind (:592–601, :688–692, :1513); `ledger/src/append.ts`, `checkProducer` (:342–366);
    - `compose/src/census.ts`, a non-silent instance passes only on an event whose `producer.instance` is its id (:111); `compose/src/assemble.ts`, `sinks.component(instance)` given only to a component that needs `sink` (:16–19, :138, :293–299);
    - `sdk/src/defaults/coding.ts`: every declaration's `needs: []` (:73), and the non-silent components' `emits`: `compact` (:110–121), `instructions` (:143–151) and `tests-pass` (:152–158).
  - **The admission:**
    - `authority/src/admit.ts`: `AuthorityConfig` (:82–87); `AuthorityDeps` with `header`, `append`, `egress` and `hitl` (:88–109), whose `header` and `append` carry no run id (:92–97); `RunAdmission` with `placements`, `backend` and `selection` (:111–122); `RunAuthority` and `Authority` (:135–147); the required `store` and `ids` (:183–185); `selectMode` over the selection and `resolvePolicy` over its presets (:383, :398–402); `deps.identity` binding the operator layer (:436–442);
    - `authority/src/grants.ts`, `openGrantTable` awaiting the bound record (:320); `authority/src/presets.ts`, `selectMode`, which needs `hitl` only for an approval wait or a long-HITL profile (:348–367); `authority/test/grant-cases.ts`, the operator layer in `policyDigests` (:228–233);
    - `sdk/src/defaults/coding.ts`, `READONLY_COMMAND_RULES` (:45) and `CODING_MODE` (:54–59);
    - `authority/src/enforce.ts`, `EgressCheck` (:62), `EnforcementBackend`, which admission probes directly (:63–67), and the refusal of a placement whose probe does not enforce every dimension (:105–131);
    - `egress/src/enforce.ts`, `checkEnforceability` (:41–45);
    - `kernel/src/wiring.ts`: `AdmissionRequest`, `AdmissionAnswer` and `KernelAdmission` (:113–138), `grantsBoundIssue` (:149–161) and `probeIssue` (:162–);
  - **The decision point:** `authority/src/point.ts`, `DecisionPointConfig` and `DecisionPointDeps` (:59–90: `grants`, `bound`, `facts`, `requirements`, `current`), `AuthorityDecisions` (:92–109: `point`, `guard`, `drafts`, `approved`) and `createDecisionPoint` (:247); `effects/src/gate.ts`, `EffectGateDeps.decide` and `decisionDrafts` (:162–180); `sandbox/src/sandbox.ts`, `SandboxDeps.authorizations` (:103–108); `kernel/src/wiring.ts`, `DecisionInputs.facts` (:107–111); and the stand-in decide port the harness routes today (`coding-run.mjs:444–453, :464–475`).
  - **The recorder and the materialise hook:** `sandbox/src/sandbox.ts`, `SandboxFact`, `SandboxRecorder` and `SandboxDeps.record` (:82–96), and the core's `admit`, which records the admission fact (:358); `kernel/src/wiring.ts`, the part sink, which appends only once the header commits (:118); `contracts/src/sources/compute.ts`, the stated sandbox bodies (`WorkspaceMaterializedBodySchema` :343, `SandboxFenceAppliedBodySchema` :446); `contracts/src/generated/registry.ts`, the `sandbox.probe.recorded` and `sandbox.session.created` rows (`versions: "unknown"`); `tooling/registry/kind-fields.json` (no entry for either) and `generate.mjs` (`kind-unregistered` :196–199, `body-unbounded` :255–262); `sandbox/src/materialize.ts`, `MaterializeDeps` (:73–89) and `materializeWorkspace` (:237–240); `kernel/src/wiring.ts`, `Materialize` (:139–140).
  - **The imported secret:** `sandbox/src/macos/backend.ts`, `secret_in_environment` before every command (:419–426).
  - **The real-backend pattern:** `tooling/test/verify-protected.test.mjs` (:1–13), T89a's, and T94b's real-`sandbox-exec` tooling case, `tooling/test/sdk-macos.test.mjs`.
- **`DEFERRALS.md` rows** (each in full):
  - this ticket's: D-T94-4; D-T49-4; D-T55-6 (its three composition bindings, by ruling 0, point 4); D-T56-5 (its selection clause, by ruling 1, point 2); D-T46-7; D-T48-3; D-T87a-6; D-T89-5; D-T90a-2; D-T61-4; D-T94-1;
  - for the boundary only: D-T21-1 (REQ-RUN-216's LV-01 leg); D-T64a-1, D-T68-5, D-T69-5, D-T69-6, D-T90b-5, D-T44-8 and D-T65-5's stop-signal clause (T94d's); D-T36-6, D-T77a-1, D-T59-5's admission clauses and D-T32-5 (T94e's); D-T89a-4, D-T56-5's other clauses, D-T65-5's other clauses and D-T78-4 (T94f's); D-T59-5's run-time clauses (T94j's); D-T31-4 (a weakening refusal recorded as authority's deny, DONE).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T46, T48, T49, T55, T61, T64a, T87a, T89, T90, T90a, T90b, T93, T93a and T93b, the sections T94, T94a and T94b add, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T26 (SD-046, the census); T22 (SD-050, plan identity); T49 (SD-112, SD-113; ADR-186 to ADR-188); T55 (SD-114; ADR-203, ADR-205); T46 (SD-090; ADR-176, ADR-179); T48 (SD-092; ADR-185); T61 (ADR-215 to ADR-217); T64a (ADR-221, ADR-222); T87a (ADR-283); T89 (ADR-285); T90 (SD-145; ADR-287); T90a (ADR-288); T93 and T93a (ADR-293, ADR-294); T94 (ADR-296); T94a (ADR-297, ADR-298); T94b (ADR-299); ADR-064 (the component model's types) and ADR-121 (assembly's create and guarded calls).

## In scope — deliverables

1. **The compaction filler through compose** (D-T94-4, first; the coordinator's routing of 2026-11-29; REQ-KRN-516, REQ-KRN-522).
   - **The defect** is ADR-296 decision 9's: the catalogue makes `context/compact@1` a `chain` (`vocabulary.ts:102`), and `assemble` refuses any chain filler that is not a function (`assemble.ts:307–309`). context's binder reads the slot as `CompactionStrategy` objects (`context/src/assembly.ts:27–29`; `compact.ts:126–137`), and K7:244, REQ-KRN-516 and REQ-KRN-522 read it that way: an ordered list of strategy components. compose's rule stays right for the stage chains, `model/request` and `tools/args` (K7:242, :246).
   - **The form: (a), the catalogue carries the filler form,** by the operator's answer, addendum 19, item 27, "SlotContract member, 0.35.0 (Recommended)" (ruling 0, point 2). `SlotContract` gains one optional member naming a chain slot's filler form, a stage function or a strategy object, and the ADR names it and its values. Absent, a chain's filler is a stage function, as today. `SLOT_CATALOGUE` sets it to the strategy form on `context/compact@1` only. compose's create check refuses a non-function chain filler unless the slot's contract names the strategy form. So the catalogue stays the one source of slot shapes, and no slot key is written into compose.
     - Form (b), a compose-only rule over existing catalogue data, has no data to read. `context/compact@1`, `model/request@1` and `tools/args@1` are each `chain`, `0..many` and removable (`vocabulary.ts:102, :104, :106`), and differ only in `key` and `owner`. So (b) is the hard-coded key the routing names as the fallback. The ADR records both forms with the semver gate's verdicts, as T93b's did, with (b)'s evidence.
     - Everything else about the slot is unchanged. A chain's members are still sorted by their declared ordering (`resolve.ts:251`). Each filler is still guarded through `intercept`, whose proxy reads an object's non-function members through (`intercept.ts:20–45`). The `chain(key)` accessor still calls stage functions only, and the ADR states what it does on a strategy-form slot.
   - **Semver.** The gate runs on this form first, and the ADR records its verdict.
     - The likely verdict is major. `SlotContract`'s printed signature changes (`compose.api.json:412–426`), which `semver.mjs:175–181` sizes `signature-changed`, as T90a's additive value on `StrategyDeclaration` sized (chain notes, T90a; ADR-288). `heniochos/slot-contract@1`'s digest also moves, `schema-changed`, minor (`:262–263`).
     - So `contracts` moves from 0.34.0 to 0.35.0, with all 22 peer ranges at `^0.35.0`, and `CONTRACTS_MAJOR` (`src/factory.ts:89`) and the reference literal (`test/fixtures/reference-part.ts:81`) at `"0.35"`, as T90a's and T93b's breaking moves did (chain notes, T90a and T93b). The operator's answer authorizes it (addendum 19, item 27; ruling 0, point 2). If the gate sizes it otherwise, the worker stops.
     - **`heniochos/slot-contract@1` is edited in place,** its new member optional (ruling 1, point 2). No record or other schema carries it: it is read only by `schemas/slot-contract.1.json` and `api/package.api.json:408`. Addendum 18, item 26, edited `@1` in place for the same reason, that no stored record changes its meaning. The ADR records the reading.
     - **No plan digest moves.** `heniochos/plan@1` holds slot keys only, and resolve reads only a slot's kind, removability, cardinality and order (`resolve.ts:146, :211, :221, :247–251`). T93b's peer-range move bumped no dependent's version.
     - `compose` moves as the gate sizes its change.
   - **The tests,** each red at T94's close and green after, as the routing lists them:
     - the reference agent's plan, with its compaction component, assembles through compose's `assemble`, filled by T94's `definitionComponents` (ADR-296 decision 4);
     - `contextFromAssembly(assembly).compaction` then holds the `summarize-oldest` strategy for the plan's `compact` instance, its `instance` member equal to that instance's id;
     - A3 and the conversation definition also assemble;
     - a non-function filler of a stage chain (`tools/args@1`) is still refused `create_failed`, and so is one of `model/request@1`;
     - T90's binders test fills the slot (`binders.test.mjs:217–222`) and reads the filler back;
     - a mutant compose that admits a non-function filler on every chain slot fails the stage-chain case. One keyed on `context/compact@1`'s key fails a test that holds compose's source free of `SLOT_KEYS` and of every catalogue slot key as a literal.

     T94's tests that work around the defect pass unchanged: `digests.test.ts:180–204` assembles A1, which has no compaction component, and `reexports.test.ts:24–38`'s program runs the conversation definition less `compact`. The new cases are this ticket's, beside them.
2. **The composed coding run's start** (T94 ruling 1, T94c's entry; ADR-296 decisions 4, 7 and 10).
   - **One exported function** under `sdk`'s `src/defaults/` starts a composed run of a published definition over `createLiveCoreComposition` (ADR-299 decisions 1 and 2). The ADR gives its name. It is assembly code, which the ADR classes for T94's no-mechanism check (ADR-296 decision 3). It:
     - compiles the definition through `compileDefinition` with the implementation digests `createCompositionHost`'s `implDigests` computes (ADR-299 decision 7), so the plan reads `identified: true` (ADR-296 decision 7);
     - binds the plan through compose's `createPlanBinder` over a plan store the ADR names, and assembles it through `assemble` with `definitionComponents`' fillers (`DefinitionFillers`, `assembly.ts:76–80`). ADR-296 decision 10 gives the three host-held fillers to T94b's host port, but each is bound to a run, so T94b supplies none (ADR-299 decision 12). `validator` is real here, verify's test command over the run's seams (deliverable 7, D-T87a-6). `tools` and `instructions` are listed stand-ins, below;
     - builds the kernel through `createKernelFromAssembly` over the bound plan's binding, with deliverables 3 to 7's deps;
     - starts the run over the scope's SQLite store, the `store()` field (ADR-299 decision 2).
   - **The run's env.** The kernel takes `env.exec` at start, before it calls the admission seam (`kernel.ts:770–777`). So the run's command handle resolves to the placement deliverable 4's admission creates, and the ADR states how. The handle refuses any call before admission has placed the run, and never runs a command outside that placement.
   - **What the run binds by a listed stand-in.** Each per-run seam a later insert binds is bound in this ticket's tests by a stand-in. The ADR lists each one with its insert:
     - `definitionComponents`' `tools` filler, `codingTools` over the placement: T94d (D-T69-5);
     - its `instructions` filler, the set compiled before assembly: T94g (D-T66-5), any file read going through `createCompositionHost`;
     - the tools plane (`ToolPlane`), the output check and the tool registry: T94d (D-T68-5, D-T69-5, D-T69-6, D-T90b-5);
     - the model client's `content` port and `identify`, and the call recorder: T94d (D-T44-8);
     - the guard's journal sink, warn fraction and account funding: T94e (D-T36-6, D-T77a-1). The tests use budget's real guard over its memory journal, as `coding-run.mjs:109–147` does;
     - the broker client's per-run deps and the credential admission: T94e (admission deps and credential admission) and T94j (run-time gates) (D-T59-5's bindings half; REQ-SEC-440). Until T94j binds the sidecar's in-child `leases` and `estimate`, a metered call through the broker fails closed `budget_unavailable` (ADR-297 decision 9);
     - the decision contexts and the long-HITL check: T94f (D-T56-5). This ticket passes `RunAdmission.selection` as the definition's `mode`, D-T56-5's selection clause moved here by ruling: `CODING_MODE` names no approval wait, so `selectMode` needs no `hitl` (`presets.ts:348–367`);
     - the input port, approvals and timer, and the resume binding: T94f (D-T65-5, D-T78-4). The output check and the stop signal are T94d's, with D-T68-5 and D-T65-5's stop-signal clause (ruling 0 for T94d, point 4);
     - the request's admission bound and the tariff (`KernelDeps.bound`, `tariff`, `kernel.ts:343–347`): T94e, with spend. default@1 enforces `cost_usd` (`budget/src/profiles.ts:32`), so a run with no tariff is refused at start (`kernel.ts:871–874, :961`). The tests bind `kernel-run.mjs:112–125`'s conservative bound and a fixture tariff;
     - the message projection and the assembler in the model step: T94g (D-T66-5, D-T75-3);
     - the engine's seams: T94h (D-T77-4).

     A required seam that is absent is refused `seam_missing`. Every stand-in is a `contracts` type, and none is exported from `sdk`.
   - **The tests,** over the real SQLite store under a per-test temporary root, T94a's sidecar (`startCustodySidecar`, ADR-297 decision 5), and T94b's model route with fake credentials:
     - **The model route.** Each model call goes through `model(request)` (ADR-299 decision 11). Its request goes to `<route base>/v1/messages`, under the route base's path, which the dispatch gate admits by origin and path prefix (decision 13). `replayExchanges` answers it as the composition's `deps.fetch`, so no broker lease is exercised. Nothing here depends on the old origin-only join. The placement's credentials are minted over stand-in broker deps, as T94b's tests mint them (decision 12).
     - **The sidecar.** The three runs use the one sidecar in turn, as ADR-297 decision 3's limit requires, and the ADR records it.
     - **The sandbox.** In `sdk`'s suite the composition's `sandbox` field is a listed stand-in: sandbox's own `createSandbox` given the request's `record`, `authorizations` and `spawnGuard` over its `fingerprints`, as `run-sandbox.ts:98–107` builds it, over a test-local `SandboxProvider` on testkit's exec and probe fakes in place of the macOS backend. `buildRunSandbox` builds that backend on darwin facts (`run-sandbox.ts:69–80`), no provider fake is exported (sandbox's is `packages/sandbox/test/fakes.ts`), and the host port's readers (ADR-299 decision 6) change only the facts. So deliverables 5 and 6, whose refusals and records are the core's (`sandbox.ts:292–358, :425–443`), run over the real core. One `sdk` case calls the real `sandbox(request)` with `macosFacts` injected off macOS: no provider is built, and admission refuses with no command. Real `sandbox-exec` is deliverable 4's `tooling/test/` case only.

     The cases:
     - the reference coding definition's run records `compose.plan.bound` with the compiled plan's digest, which equals `compileDefinition`'s, and ends `completed` with its verification `{ required: true, status: "passed" }` (deliverable 7);
     - the same start with the A3 overlay, and with the conversation definition, ends `completed` with no gate;
     - a definition compiled with one package's digest unread starts with its plan `identified: false` (`release_unreadable`, ADR-299 decision 7), and the ADR records whether the composition refuses that run;
     - each model request's URL is under the placement's route base, at `<base path>/v1/messages` (ADR-299 decision 13), and the kernel hands the call recorder, a T94d stand-in (D-T44-8), `credentialMode` `brokered` (`kernel.ts:1368`; decision 11).

   (REQ-DX-110)
3. **The instance producers** (T94 ruling 2, "THE ROUTING", item 1; REQ-RUN-216's composed binding).
   - **What the composition passes.** Through T90's binder option `producers` (`kernel/src/assembly.ts:26–27`), the run's header names one instance-bearing producer, `{ part, instance, version }` (`types.ts:406–415`), for each non-silent composed component of the compiled plan: its part, its instance id and the instance's `identity.version`, since REQ-RUN-216 also names the producer's version. On the reference agent those are `compact`, `instructions` and `tests-pass`, each with its `emits` (`coding.ts:110–158`). T93's data and plan digests are unchanged: every declaration keeps `needs: []` (`coding.ts:73`).
   - **Why the binder option alone is not enough.** The ledger gives a draft the first header producer whose part owns its kind (`ledger.ts:592–601`). `ledgerOf` appends the composition's producers after `KERNEL_PRODUCERS` (`assembly.ts:45–46`), and `KERNEL_PRODUCERS` already names `{ part: "verify" }` (`kernel.ts:229–239`). So an appended `{ part: "verify", instance }` is never chosen, and `tests-pass`'s verdicts would keep a part-only producer.
   - **The fix, by the coordinator's ruling 0 for T94c, point 3:** `ledgerOf` places a composition producer that names an instance before the kernel's part-only producer of the same part, and keeps every other order as it is. It is a `kernel` source change of the binder alone, only the precedence that lets `tests-pass`'s verdicts carry their instance, which the ADR records against ADR-287, red first at T94's close (ruling 0, point 3).
     - The alternative is an `sdk` wrapper that reorders the header's producers inside the ledger seam. §12.6 makes any hook `sdk` needs a typed public seam, so that wrapper would be `sdk` mechanism. The ADR records it as rejected.
     - The kernel's semver is sized by the gate.
   - **The reading at C0.** Attribution is by part, so each part has at most one non-silent composed component on a run. The reference agent, A1, A3 and the conversation definition meet that. A plan with two non-silent instances of one part is refused at start with a typed refusal the ADR names, and the ADR marks the reading for REC.2.
   - **The tests,** on the composed run over SQLite:
     - the header's producers name the three instances;
     - every `verify.*` verdict record carries `tests-pass`'s instance id;
     - every other event carries a part-only producer;
     - a mutant `ledgerOf` that appends instead of placing first fails the verdict case.

     The `context` and `instructions` kinds land with T94g's bindings (D-T75-3, D-T66-5), and the census over all three is T94i's. The ADR names both for those inserts.
   - The kernel's own test, in `packages/kernel/test/`, holds the precedence over the memory store, with a part that has no instance producer unchanged.
4. **The admission** (D-T49-4; D-T90a-2's admission clause; `sandbox(request)`, ADR-299 decision 10).
   - **The host's authority.** The composition builds `createAuthority(config, deps)` for each run's admission, because neither `deps.header` nor `deps.append` carries a run id (`admit.ts:92–97`):
     - `config.policies` is `readPolicyFiles`' `policies` (ADR-298 decisions 1 and 8), read over `CompositionRoots.policyFiles`, which the host port derives and hands on unread (ADR-299 decision 6);
     - `config.roots` are the protected roots among ADR-299 decision 8's roots, the custody and keystore roots among them;
     - `deps.header` hands `authority.grants.bound` to the kernel's admission seam. The answer's `grantsBound` is checked and committed in the header group, and the seam's `recorded` settles `deps.header` with the committed record (`wiring.ts:121–138`; `grantsBoundIssue` :149–161; ADR-221). `deps.append` appends a mid-run grant change through the run's writer;
     - `deps.egress` is bound to egress's `checkEnforceability` (`egress/src/enforce.ts:41–45`) over egress's `BROKER_ENFORCEMENT` (`egress/src/broker.ts:96`), the report the broker enforces, a static export that needs no live broker (T94e's). This is D-T49-4's composition clause;
     - `deps.store` and `deps.ids` (required, `admit.ts:183–185`). `deps.identity` is the host's `LocalIdentity` (authority's `bootstrapLocalIdentity`), so `policyDigests` names the operator layer, D-T31-4's form (`admit.ts:436–442`; `grant-cases.ts:228–233`). `config.operator` is the host's `OperatorSettings`, which `bindOperatorLayer` takes (`admit.ts:437`) and whose `direct` T94e reads as `operatorDirect` (ruling 0 for T94e, point 4). The ADR names `config.broker`, the broker's endpoints (`admit.ts:329`). Any of these not bound here is a listed stand-in naming T94e.

     The seam answers `admitted` from inside `deps.header`, and `RunAuthority` is taken when `recorded` settles it (`grants.ts:320`; `kernel.ts:777, :1050–1051`). `env.decide`, like `env.exec`, is given at start (`kernel.ts:241, :863`) and defers to deliverable 5's point. The ADR states the order, and a test holds that admission answers within one bounded wait.
   - **Each run's admission.** The kernel's `admission.admit` (`wiring.ts:113–120`) calls `admit` with a `RunAdmission` (`admit.ts:111–122`):
     - the run's id and facts;
     - the run's definition and repository layers;
     - one placement input per placement, with its workspace roots, its bound read forbids and its egress preset documents;
     - `selection`, the definition's `mode` (`CODING_MODE`, `coding.ts:54–59`), so its preset and the read-only command rules (`coding.ts:45`) reach `resolvePolicy` (`admit.ts:383, :398–402`). `CODING_MODE` names no approval wait, so `selectMode` needs no `hitl` (`presets.ts:348–367`). This is D-T56-5's selection clause (ruling 1, point 2); its decision contexts and long-HITL check stay T94f's;
     - as `backend`, a factory over `sandbox(request)` (ADR-299 decision 10). It is given the request's `run`, `mode` and `sink`, and deliverable 6's `record`. Authority calls it inside `admit` (`admit.ts:445`), before the header (:524) and the grant table (:535), and `createDecisionPoint` needs `RunAuthority.bound` (`point.ts:69`). So its `authorizations` is a guard that defers to deliverable 5's point once `RunAuthority` is taken, and answers `absent` before that, so the core refuses `unauthorized`. Its `fingerprints` stays unbound, a listed stand-in for T94e (D-T61-4's fingerprint clause). Its `RunSandbox.provider` is the `EnforcementBackend` that authority probes (a `SandboxProvider` is one, `authority/src/enforce.ts:63`), and the ADR states where the answer's probe reports are read before `RunAuthority` exists.

     It maps the answer to `AdmissionAnswer`: the admitted probe reports and grants record, or authority's typed refusal by its K1 cause.
   - **Enforcement decided by the real probe** (D-T90a-2's admission clause). An `any` run's command path follows the probe reports this admission answers (ADR-288). Authority still refuses, at admission and for every strategy, a placement whose probe does not enforce every dimension (`authority/src/enforce.ts:105–131`). So the kernel's first-exec-call refusal fires only when admission answers no report. The resumed-run clause, `ResumeBinding.probes`, is T94f's.
   - **The tests:**
     - in `sdk`, over a stand-in `EnforcementBackend` (`authority/src/enforce.ts:64–67`) built on testkit's probe fake: an admitted run records `authority.grants.bound` in its header group under producer `authority`, and the kernel's `recorded` receives the committed record;
     - a placement whose egress rules the bound enforcer cannot hold is refused at admission with egress's issue code, and nothing is placed;
     - a policy layer whose document does not parse is refused with authority's code and path;
     - the selected preset and the read-only command rules are in the grants record, and admission answers within one bounded wait. A selection naming a blanket mode is refused `presence_verifier_not_admitted` with nothing recorded, which needs no `hitl` (`presets.ts:303–309`; D-T56-5's how-to-verify);
     - in `tooling/test/`, on real `/usr/bin/sandbox-exec` in T89a's pattern: the composed run is admitted under the macOS backend's real probe, and the grants record binds the probe report T94b's AC5 shows with every custody target `unreachable`. The `any` run's permits carry the run's command handle, and the test command the completion gate runs (deliverable 7) executes in the real sandbox. With the probe stubbed to `none`, the run is refused at admission, authority's refusal, with no command. Tool calls through the real tools plane on the real backend are T94d's (D-T90a-2's command-path clause).

   (REQ-DX-110)
5. **The decision point** (D-T55-6's three composition bindings; by the coordinator's ruling 0 for T94c, point 4, which moves them here from resume and approvals, now T94f).
   - **Built from the run's authority.** After admission, the composition calls `createDecisionPoint(config, deps)` (`point.ts:247`) with `deps.grants` over `RunAuthority.view` and `deps.bound` as `RunAuthority.bound` (`admit.ts:135–144`). `deps.facts` reads the facts the kernel hands `DecisionInputs.facts` (`wiring.ts:107–111`), so an opaque exec call's command reaches the floor. The ADR names `config`'s approval deadline and permit validity.
   - **Its three uses.** Its `point` is the run's `env.decide` and the run's effect gate's `decide`, with its `drafts` as `decisionDrafts` (`gate.ts:162–180`). Its `guard` is the sandbox core's `authorizations` (`sandbox.ts:103–108`), passed as `RunSandboxRequest.authorizations` (ADR-299 decision 10). This replaces the stand-in port `coding-run.mjs:444–453` routes.
   - **Left to T94f:** `deps.requirements` and `deps.current`, the decide-time ask's approval record, and the approved-effect path (`AuthorityDecisions.approved`).
   - **The tests,** on the composed run:
     - a command carries an authorization the point minted for this run;
     - a forged, reused or mismatched authorization is refused `unauthorized`, naming which, with no process;
     - an opaque exec call is decided with its command in the facts, so a command the read-only command rules do not admit is denied with the floor's basis;
     - each decision commits one `authority.decision.recorded` in the decide group.
6. **The sandbox recorder and the materialise hook** (D-T46-7; D-T48-3's start clause; `sandbox(request)`, ADR-299 decision 10).
   - **The recorder.** The sandbox core's `record` (`sandbox.ts:82–96`) is `RunSandboxRequest.record`. It and the `sink` given to `sandbox(request)`, through which the fence recorder appends (`run-sandbox.ts:90`), append through the request's part sink, except while the completion section is open, when both append through the writer `opened` hands over (deliverable 7; D-T87a-6). The ADR states the switch. Each fact is committed before the core answers:
     - an admission is `sandbox.probe.recorded`;
     - a placement's reference before setup is `sandbox.session.created`;
     - a materialised workspace is `sandbox.workspace.materialized`, already stated;
     - a refused weakening is an `authority.decision.recorded` deny with the refusal's code, D-T31-4's form. It is appended under producer `authority` through the run's seam T74's kit case uses (`authority/test/grant-cases.ts`, `the-operator-layer-and-weakening-refusals-reach-the-run-record`), never the part sink, which appends only the sandbox's own kinds.
   - **The two kinds this needs, stated additively** (D-T46-7's note of 2026-11-18). `sandbox.probe.recorded` and `sandbox.session.created` are registered with `versions: "unknown"` and no `kind-fields.json` entry. Their source payloads are S2:535–552 (`X1_artifacts/event-registry.csv:339, :341`). Each takes a bounded body in `contracts/src/sources/compute.ts`, beside the stated sandbox bodies (:343, :446), and a `kind-fields.json` entry at versions `[1]`, run, C0, producer `sandbox`, in T77a's and T87a's form. `sandbox` gains a draft builder for each. Each derived bound fits one store record. The ADR records each body against S2, and every member S2 leaves unbounded. The note's third name, `sandbox.weaken`, is a `capability@2` value, not a kind (`contracts/src/generated/registry.ts:751`); a refused weakening is authority's deny, and the ADR records that reading.
   - **The materialise hook** (D-T48-3). The kernel's `materialize` (`wiring.ts:139–140`) is bound to `materializeWorkspace` (`materialize.ts:237–240`) through the run's effect gate, with `MaterializeDeps` (`:73–89`):
     - `prior` from the run's records;
     - `propose` storing the intent as the proposal's arguments;
     - `result` storing the fact's body as content;
     - `record` as the recorder above;
     - `admission` as the placement's.

     The core's `admit`, which records the admission fact (`sandbox.ts:358`), runs once the header commits, since the part sink appends only after it (`wiring.ts:118`). Authority's admission probes the provider directly (`authority/src/enforce.ts:63–67`).

     The resumed-run clause, which serves the fact or recovers and never re-proposes under the key, is T94f's, with the resume binding.
   - **The tests,** on the composed run over SQLite:
     - the admission and the reference are committed before the placement answers, with the admission's `full` or `partial` enforcement on each execution's record;
     - a request to run a command outside the sandbox is refused with a typed reason and recorded as a deny;
     - the workspace is materialised once, before the placement's first command, with no command before its body commits;
     - with the recorder failing, nothing is placed;
     - `registry:check` and `schemas:check` read no drift.
7. **The completion gate** (D-T87a-6's and D-T89-5's start clauses; T93a's `pairCompletionGate`).
   - The kernel's `completion` is the factory `pairCompletionGate(definition, { run, assembly }, inputs)` returns (`completion.ts:53–87`). Without it, the reference agent's run is refused `unsupported_requirement` (`kernel.ts:866–869, :941–950`). Its inputs:
     - `task` from `bindCodingTask`;
     - `limits` (`completion.ts:34`), as the ADR names;
     - `history` as the run's ledger reader;
     - `clock` as the run's own clock, the kernel's;
     - `snapshot` as the ADR names.

     The validator filler answers its `binding` before a run opens (ADR-294 decision 5).
   - **The validator's seams are the run's** (D-T87a-6), as `coding-run.mjs:464–497` binds them over stand-ins:
     - the run's effect gate over the writer `opened` hands over, with deliverable 5's decision point;
     - its own decision context;
     - the permit's command handle;
     - its fence;
     - the run's budget admission;
     - `propose` and `capture` through the run's content writer.

     `{ part: "effects" }` is among the run's producers, so the test command's effect records are not refused `owner_mismatch`. Its sandbox records reach the run through the handed writer, never the part sink, while the completion section is open.
   - **Left to T94f:** the strong-verification seams `protection` and `capture` (D-T89a-4) are T94f's, with a real-`sandbox-exec` case in T89a's pattern (ruling 0 for T94d, point 3). `KERNEL_PRODUCERS` and the writer on a resumed run's takeover (D-T87a-6), and a takeover's gate continuing the record's counts (D-T89-5), are T94f's.
   - **The tests,** on the composed run over SQLite:
     - the test command's intent, decision, marker and settle are on the subject run under producer `effects`;
     - the token's head is the head after them;
     - the run completes `{ required: true, status: "passed" }`;
     - a held attempt closes the turn `awaiting_input` with nothing committed after the hold (D-T89-5);
     - while the completion section is open, the validator's sandbox facts reach the subject run through the handed writer, and the part sink receives none;
     - with the gate's `clock` not the run's, a mutant fails the case that reads the attempt's instant;
     - with the gate's `history` unbound, the mutant fails the case that reads a round back from the store.
8. **The imported-secret refusal** (D-T61-4's first composed-run refusal; T94b ruling 1, point 2).
   - On the composed run, a command is refused `secret_in_environment` while an imported secret is in the orchestrator's environment (`backend.ts:419–426`). That is through the admission seam and `sandbox(request)`, with ADR-299 decision 9's names in `MacosBackendConfig.importedSecrets`, never through `sandbox(request)` alone, which T94b's `tooling/test/sdk-macos.test.mjs` already showed.
   - The test runs in deliverable 4's `tooling/test/` case. After start-up, a configured imported name is put back into the injected environment, and the run's next command is refused naming it, with no fence-registry row and no process.
   - The fingerprint refusal, a bound secret refused by its keyed fingerprint, needs the broker's binding of the run's secrets, and is T94e's (D-T59-5's `bind` and `fingerprints`).
9. **Host safety** (START's rules).
   - **No network and no model call.** The model route is T94b's (ADR-299 decisions 11 and 13), with `replayExchanges` as its transport and placeholder headers. Every test file, and every child a test forks that dials, loads a no-network guard first, `sdk`'s where it has one.
   - **Fake credentials only** (`fakeCredential`, T3's convention).
   - **No real home, environment or policy files.** Every root, home, policy file and store is under a per-test temporary root, removed after. No test passes Node's own environment object.
   - **Children.** A child is killed only by the test that started it, by its pid or the process groups the fence registry recorded.
   - **Real `sandbox-exec`** runs only in `tooling/test/`, in T89a's pattern, over the built packages.
   - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules. Its `homedir()` mutant still fails it.
10. **The seam, and the stop rule.**
    - **This ticket adds:** deliverables 1 to 8, their tests and two ADRs (AC12).
    - **It changes only these, each as its deliverable states:**
      - in `contracts`, the `SlotContract` member and its catalogue value (deliverable 1), the two sandbox bodies (deliverable 6), `CONTRACTS_MAJOR` (`src/factory.ts:89`) and the reference literal (`test/fixtures/reference-part.ts:81`), and their regenerated outputs and version;
      - in `compose`, the create check;
      - in `kernel`, `ledgerOf`'s precedence, only as far as `tests-pass`'s verdicts carrying their instance needs (ruling 0, point 3);
      - in `sandbox`, the two draft builders;
      - `tooling/registry/kind-fields.json`, the two sandbox entries;
      - all 22 packages' `contracts` peer ranges, at `^0.35.0` (ruling 0, point 2);
      - `tooling/test/binders.test.mjs`'s compaction filler and its read-back.
    - **It changes none of these:**
      - any export, value or test assertion ADR-296, ADR-297, ADR-298 or ADR-299 name, beyond adding this ticket's exports in T94's form;
      - T93's or T93a's data, or any plan digest. T93a's fence on T93's plan digest and T94's digest tests pass unchanged across deliverable 1's `contracts` move;
      - any `src` under `ledger`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `verify`, `context`, `deployment`, `strategies`, `instructions` or `testkit`;
      - `sdk`'s dependencies, `package-graph.csv`, or `pnpm-lock.yaml` beyond regenerated peer ranges;
      - `packages/sdk/README.md` (T94i's).
    - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
      - the D-T94-4 form sizes otherwise than deliverable 1 says;
      - a name ADR-297, ADR-298 or ADR-299 gives is missing, or behaves otherwise than the ADR states;
      - a model call over T94b's route needs any change under `model/src/` or `model-aisdk/src/` (ADR-299 decision 13's fix is T94b's);
      - the run's command handle cannot resolve to the placement admission creates without a kernel change;
      - authority's `admit` needs a long-HITL check or a decision context the ADR cannot list as a stand-in, to admit the reference agent, permit its test command or apply its command rules;
      - either sandbox body cannot be bounded to one store record from S2's fields;
      - the instance precedence needs more than `ledgerOf`;
      - a plan digest moves.
11. **Records.**
    - Two ADRs (AC12).
    - **The deferral rows** (AC11):
      - D-T94-4 is flipped DONE under the date rule with deliverable 1's evidence, or carries its met-not-flipped note;
      - D-T49-4 and D-T46-7 are flipped DONE under the date rule, or carry their met-not-flipped note, with D-T64a-1's cells marked D-T46-7. D-T87a-6, D-T89-5, D-T90a-2 and D-T61-4 each take a dated note naming the clause met here and the rest's insert (T94f; T94f; T94d and T94f; T94e and T94f), and stay OPEN;
      - D-T48-3, D-T55-6 and D-T56-5 take dated notes, and stay OPEN for their resumed-run, approval and decision-context clauses (T94f);
      - D-T21-1 takes a dated note: REQ-RUN-216's composed binding lands here for `tests-pass`, and with T94g for `compact` and `instructions`;
      - D-T94-1 takes a dated note naming this ticket's items and their evidence, with no flip.

      No row is deleted.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the ticket that closes it, T94j (ruling 0 for T94e, point 1).
    - **The move.** The run ledger and the PR body record it. These items came here by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), ruling 2 (`2026-11-28-T94-ruling-2.txt`, SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`), the routing of D-T94-4 (`2026-11-29-D-T94-4-routing.txt`, SHA256 `bedb0bce070ce4049a629ca588a79556f1d7f6c251f49d652696b7e5b6c820e1`), and the coordinator's rulings 0 and 1 for T94c (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`; `2026-11-29-T94c-ruling-1.txt`, SHA256 `a5ce26eef99fdfda2beef174bb9ee97b26624fee21188fab22aab72a68f3d123`). The `contracts` move is the operator's answer, addendum 19, item 27.

## Out of scope

- **Everything T94, T94a and T94b hold:** the re-export surface and the default compositions' assembly; the sidecar, the placement table and the policy-file reader (ADR-297, ADR-298); `LiveCoreComposition`'s fields, the start order, the host port, `sandbox(request)`, the model route and the URL fix (ADR-299).
- **T94d (95d), the tools plane, the model client's per-run ports and the composed cells on the real backend:**
  - D-T68-5, D-T69-5, D-T69-6 and D-T90b-5;
  - D-T44-8;
  - D-T64a-1's rest after T94a's widening cell, with the workspace-or-project-layer clause (T64 AC8) and HOST-03d's joint observation;
  - D-T90a-2's command-path clause;
  - D-T65-5's stop-signal clause, with its output check (ruling 0 for T94d, point 4).
- **T94e (95e), spend and secrets:**
  - D-T36-6, and D-T77a-1's warn fraction and account funding;
  - D-T59-5's admission clauses (ruling 0 for T94e, point 1);
  - D-T32-5 whole: T94a's deliverable 4 and AC4, the custody report record, moved from T94a by the coordinator's ruling 1 for T94a's worker (`2026-11-29-T94a-worker-ruling-1.txt`, SHA256 `a651e057c3b677e9fd24ddff3b1464279710ffa7db6b5e963bc8fc231cd65585`) and cited from T94a's committed contract (`095a_T94a__sidecar-entry-and-policy-reader.md`), with its binding of revision 2 to every composed run at admission. Ruling 0 for T94c (point 5) sends it on to T94e, amending that ruling, so the record's schema, its producer and that binding stay in one ticket, because the binding goes through egress's `bind` on the composed run, D-T59-5's `bind` clause;
  - REQ-SEC-440's composed binding, with `admitCredentialHandle` and every credential handle but T94b's model route's (T94a ruling 1, point 4 (d); T94b ruling 2);
  - the composed REQ-SEC-521 check, which re-checks T94a's placement table (T94a ruling 1, point 4 (b));
  - D-T61-4's fingerprint refusal;
  - the request's admission bound and the tariff (`KernelDeps.bound`, `tariff`; ruling 1, point 2);
  - the one sidecar's one-run-at-a-time limit, for T94e's per-run broker (ADR-297 decision 3).

  T94a's second cut, the repeated placement checks, was not taken, so they stay T94a's.
- **T94f to T94i,** which were T94d to T94g before the cut:
  - T94f: resume and approvals, with D-T55-6's approval clauses, D-T56-5's decision contexts, long-HITL check and `residualsOf`, and D-T89a-4 (ruling 0 for T94d, point 3);
  - T94g: context, instructions, skills, MCP and trust;
  - T94h: the engine, content and governance;
  - T94i: the `eval` field, S0, the census and the docs page. REQ-DX-330 closes whole there.
- **T94j (95j), new, after T94i,** by the coordinator's ruling 0 for T94e, point 1. It takes the broker's run-time gates, D-T59-5's run-time clauses: the lease gate, the decider, a tool placement's `mint` and `revoke`, and the reflection revocation. It is the split's last insert, so it closes REQ-DX-110 and D-T94-1.
- **Earlier parts:** the catalogue (T12), assembly (T26, ADR-121), the kernel binder (T90), `createAuthority` (T49), the decision point (T55), the sandbox core and materialisation (T46, T48), the macOS backend (T61), the completion gate (T87, T87a, T89).
- **The live closures:** REQ-DX-110 and REQ-RUN-216 on LV-01 (T101, then T121; D-T21-1); REQ-KRN-516 and REQ-KRN-522 on LV-06 (T116; D-T75-1).

## Acceptance criteria

- [ ] AC1 — D-T94-4 (deliverable 1).
  - The reference agent's plan assembles through compose's `assemble` with `definitionComponents`' fillers, and `contextFromAssembly(assembly).compaction` holds the `summarize-oldest` strategy for its `compact` instance. A3 and the conversation definition assemble.
  - A non-function filler of `tools/args@1` or `model/request@1` is still refused `create_failed`. T90's binders test fills the slot.
  - Each case was red at T94's close. Both mutants fail, and compose's source holds no slot-key literal.
  - The semver gate's verdict on the form is recorded, and `contracts` moved as the operator's answer authorized.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The run's start (deliverable 2).
  - Over SQLite and T94a's sidecar, the reference agent's composed run records `compose.plan.bound` with `compileDefinition`'s digest, and ends `completed`, its verification passed.
  - A3's and the conversation definition's runs end `completed` with no gate. An unread digest gives `identified: false`.
  - Each model request goes under the placement's route base (ADR-299 decisions 11 and 13), and the kernel hands the stand-in call recorder `credentialMode` `brokered` (`kernel.ts:1368`).
  - `tools` and `instructions` are listed stand-ins, and `validator` is real.
  - Every stand-in is a `contracts` type, listed in the ADR with its insert, and no `sdk` export is one.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The instance producers (deliverable 3).
  - The header names `compact`'s, `instructions`' and `tests-pass`'s instances.
  - Every verdict record carries `tests-pass`'s instance id, and every other event a part-only producer. The append-order mutant fails.
  - The kernel's precedence test holds, and T93's plan digests are unchanged.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The admission (deliverable 4).
  - An admitted run records `authority.grants.bound` in its header group, with the selected preset and the read-only command rules, and admission answers within one bounded wait. An unenforceable egress placement and an unparsed policy layer are refused with their codes.
  - On real `sandbox-exec`: the run is admitted under the macOS probe, and the grants record binds the probe report T94b's AC5 shows with every custody target `unreachable`. The `any` run's permits carry the run's command handle, and the gate's test command executes in the real sandbox. A `none` probe is refused at admission with no command.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The decision point (deliverable 5).
  - A command carries the point's authorization, and a forged, reused or mismatched one is refused `unauthorized`.
  - An opaque exec call's command is read by the floor.
  - Each decision commits one `authority.decision.recorded`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The recorder and the materialise hook (deliverable 6).
  - `sandbox.probe.recorded@1` and `sandbox.session.created@1` are stated, with `kind-fields.json` entries. Each derived bound fits one store record, and `registry:check` and `schemas:check` read no drift.
  - On SQLite, the admission and the reference commit before the placement answers. A refused weakening is a deny decision, and the workspace is materialised once before the first command. A failing recorder places nothing.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The completion gate (deliverable 7).
  - The test command's records are on the subject run under `effects`, the token's head is after them, and the run completes passed.
  - A held attempt closes the turn `awaiting_input` with nothing committed after it.
  - While the completion section is open, the validator's sandbox facts reach the run through the handed writer, and the part sink receives none.
  - The unbound-`history` and wrong-`clock` mutants fail.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The imported-secret refusal (deliverable 8). On real `sandbox-exec`, the composed run's next command after an imported name is put back is refused `secret_in_environment` naming it, with no fence-registry row and no process. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Host safety (deliverable 9).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every dialling child loads the no-network guard, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC10 — The seam (deliverable 10).
  - A `git diff` against T94b's close shows changes only where deliverable 10 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` finding.
  - T93's, T93a's, T94's, T94a's and T94b's tests pass unchanged, except the export lists they hold. krn-224's `sdk` reading is still pending.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC11 — The records (deliverable 11).
  - D-T94-4, D-T49-4 and D-T46-7 are flipped DONE under the date rule, or carry their met-not-flipped notes, with D-T64a-1's cells marked D-T46-7.
  - D-T87a-6, D-T89-5, D-T90a-2 and D-T61-4 take dated notes naming the clause met here and the rest's insert (T94f; T94f; T94d and T94f; T94e and T94f), and stay OPEN.
  - D-T48-3, D-T55-6, D-T56-5, D-T21-1 and D-T94-1 each take their dated note.
  - The PR and the run ledger record the move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC12 — Two ADRs, the next free numbers after ADR-299, re-confirmed at the worker's run.
  - **The compaction slot's filler form.** It amends ADR-064's catalogue and ADR-121's assembly rule, and resolves ADR-296 decision 9. It records:
    - the defect;
    - the spec's reading (K7:242–246, REQ-KRN-516, REQ-KRN-522);
    - forms (a) and (b) with their evidence and semver verdicts, as T93b's did, and the operator's answer;
    - the member's name and values, and the in-place edit of `heniochos/slot-contract@1` with its reading (ruling 1, point 2);
    - the `chain(key)` accessor on a strategy-form slot.
  - **The composed run's start.** It records:
    - the start function and its name;
    - the plan store;
    - how the run's command handle resolves to the admitted placement;
    - the instance producers with their version, `ledgerOf`'s precedence, the rejected `sdk` wrapper and the one-non-silent-instance-per-part reading;
    - the admission's config, deps and `RunAdmission`, with the definition's mode as its selection and no long-HITL check;
    - the per-run authority, and the order of `deps.header`, `recorded`, `RunAuthority` and the point;
    - `deps.identity`'s binding, or its stand-in with its insert;
    - the decision point's config and its three uses;
    - the recorder's map from fact to kind, the two bodies against S2, and the weakening deny's path;
    - the materialise hook's deps;
    - the completion inputs;
    - every stand-in with the insert that replaces it, the `tools` and `instructions` fillers among them, and the `sdk` suite's stand-in for `sandbox(request)`.
  - Each notes that its items land here by the rulings deliverable 11 names. Each point where the spec, K7, S2 or S3 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC13 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` pending;
  - `pnpm api` drift and semver: `contracts`, `compose`, `kernel`, `sandbox` and `sdk` as the gate sizes them, each dependent peer range following;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown, and the real-`sandbox-exec` case's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed coding run's start, its admission and its completion gate, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and T94j closes it (ruling 0 for T94e, point 1).

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part: the slot shape in `contracts`, the check in `compose`, the producer order in `kernel`, and the sandbox drafts in `sandbox`. The catalogue stays the one source of slot shapes;
- **enforced safety by default**: no command before admission places the run; a placement whose probe does not enforce every dimension is refused; every command carries the point's authorization; no command while an imported secret is in the orchestrator's environment;
- **one ledger identity**: one SQLite store per scope, the composed components' events naming their instances, and the sandbox's facts committed on the run before the answer;
- **secrets**: fake credentials only; no value logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01, LV-05 or LV-06 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, schema ids and slot keys exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two (AC12). Their consumers are:
  - T94d to T94j, which bind the rest of the composed run over this start and replace its stand-ins;
  - T95 and T96, whose flows start composed runs; T97, whose S1 probes run through the composed admission; T98 and T100, which run the live core and its census;
  - T101, T102, T103, T104 and T116, which run the legs over it;
  - REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8); SD-040 (T12);
  - SD-046 (T26); SD-050 (T22); SD-110 (T31); SD-090 (T46); SD-092 (T48); SD-112, SD-113 (T49); SD-114 (T55); SD-116 (T56);
  - SD-095, SD-096, SD-097 (T61); SD-128 (T64); SD-140 (T87); SD-145 (T90); SD-165 (T93);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182, SD-200 (T94a).
- **Kit:** none. `sdk` is a composition, and its census and S0 are T94i's.
- **The requirement index** (form A, as the recent inserts use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp.** REQ-RUN-216's owner is T21, and REQ-KRN-516's and REQ-KRN-522's is T75. Both landed, and their legs are D-T21-1 (LV-01) and D-T75-1 (LV-06). This ticket makes REQ-RUN-216's composed binding for `tests-pass` and lets the compaction slot assemble, so its PR names each binding, and D-T21-1 takes a note. Stamping them would add three `reqindex` warnings naming tickets that already landed.
- **Points left to the worker, each recorded in an ADR:** the `SlotContract` member's name and values; the start function's name; the plan store; the two bodies' bounds; the decision point's config values; the completion gate's `limits` and `snapshot`; the typed refusal of a plan with two non-silent instances of one part.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 0d25cef, against the tree the worker starts from;
  - ADR-296's names, and ADR-297's, ADR-298's and ADR-299's: `startCustodySidecar`, `readPolicyFiles`, `createLiveCoreComposition`, `createCompositionHost`, `sandbox(request)`, `model(request)`, and ADR-299 decision 12's stand-in list;
  - spec:1501, :2093, :2170, :2635 and :2641; K7:242–246; S2:535–552.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Git, where a test needs it, runs with its own HOME and `GIT_CONFIG_GLOBAL=/dev/null` (chain notes, T61).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
  - A `contracts` breaking move regenerates every peer range and the reference literal. Its peer-range pins are the compatibility-unit invariant (chain notes, T90a).
- **Size.** This contract's figures give about 1,700 to 1,850 changed lines raw, at the read budget (ruling 1, point 2; review 1, finding 16).
  - Ruling 1's estimate for T94c's row list was about 1,300. This contract's drafter estimated the whole scope at about 3,200 (about 2,700 to 3,700): the rows, D-T94-4, the instance producers, and the T94a and T94b items. T94a's deliverable 4 adds about 410, so the whole is about 3,600 (about 3,100 to 4,100), before T94b's conditional cuts. So the coordinator cut it in three (the coordinator's ruling 0 for T94c, point 1).
  - By file:
    - `contracts`: the `SlotContract` member and catalogue value about 15, the two sandbox bodies about 70, and the 22 peer ranges, `CONTRACTS_MAJOR` and the reference literal about 25;
    - `kind-fields.json`: about 25;
    - `compose`'s check about 10, with about 45 of tests;
    - `kernel`'s precedence about 10, with about 40 of tests;
    - `sandbox`'s draft builders about 40, with about 30 of tests;
    - `sdk` `src/defaults/`, about 430: the run's start about 130, the admission with its selection, identity and order about 120, the decision point about 40, the recorder about 40, the materialise hook about 35, the completion binding about 30, the producers about 25, and the re-exports about 10;
    - `sdk`'s tests, about 745: the compaction assembly about 60, the run's start over SQLite, three runs in turn, about 130, the producers about 60, the admission with its order and bounded wait about 140, the decision point about 70, the recorder and materialise hook about 110, the completion gate with its section and clock cases about 130, the `tools` and `instructions` stand-ins and the route-base assertions about 30, and the scan's additions about 15;
    - `tooling/test/`: the binders test's filler about 10, and the real-`sandbox-exec` case (the admission under the real probe, the gate's command in the real sandbox and the imported secret) about 300, near T89a's single real-sandbox scenario of 406 + 217 lines.
  - That is about 1,795, within the range: ruling 2 for T94c adds only the two filler stand-ins and the route-base assertions, about 30.
  - Recent tickets ran 17–90% over their plan checks. T93a landed about 1,369 against its plan check's 1,090.

  Read at 1.75 times, this budget is about 1,750, so the centre sits at the budget with no headroom, and both cuts stay ready for the plan check (ruling 1, point 2). If this ticket's own plan check sizes it raw over about 1,750, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut. The cuts, in order:
  - **First, the real-`sandbox-exec` case,** about 310: deliverable 4's last test, deliverable 8, AC4's second clause and AC8, to T94d, which builds the real-backend harness. A ruling that cuts it leaves deliverable 4's `sdk` tests and moves D-T61-4's imported-secret clause to T94d.
  - **Second, deliverable 5, the decision point,** about 110, to T94d with D-T87a-6's real-authority clause, not to T94f: T94d's D-T64a-1 policy-denied cell and T94j's decider both need it. A ruling that cuts it binds the stand-in decide port here, and drops AC5.
- **The cuts of T94a and T94b.** None comes to this ticket. T94a's first cut was taken (the coordinator's ruling 1 for T94a's worker): its deliverable 4 and AC4 go to T94e with D-T32-5 whole, by ruling 0 for T94c, point 5, as § Out of scope names. T94a's second cut was not taken. Neither of T94b's two cuts was taken (the coordinator's ruling 1 for T94b's worker): its AC5 and AC6 landed with it.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750).
  - The coordinator accepted the eight-way cut it proposed (T94 ruling 1), and narrowed what T94 keeps (T94 ruling 2).
  - This ticket's drafter found the T94c slice about 3,600 raw with T94a's deliverable 4, and the coordinator cut it in three, re-lettering the later inserts (the coordinator's ruling 0 for T94c; D-T94-1's dated note).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-11-30: by the coordinator's ruling 1 for this ticket's worker (`2026-11-30-T94c-worker-ruling-1.txt`, a gitignored work file, SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`), both of this contract's cuts were taken, to T94d, the run-time insert at chain row 95d of `00_MANIFEST.md` (`095d_T94d__tools-plane-and-model-ports.md`; see that manifest's `## Plan extensions` line of 2026-11-30T11:02:26Z). The first is the real-`sandbox-exec` case: deliverable 4's last test, deliverable 8 (D-T61-4's imported-secret refusal), AC4's second clause and AC8. The second is deliverable 5, the decision point, with AC5, D-T55-6's three composition bindings and D-T87a-6's real-authority clause. This ticket bound a stand-in decide port in its place (ADR-301 decision 6). Read those items as T94d's. Where deliverable 11 ("No leg row of its own"), § Out of scope's T94j entry and the requirement-id paragraph name T94j as the ticket that opens REQ-DX-110's LV-01 leg row and closes the id, read the split's last insert, T94m (the coordinator's ruling 0 for T94i of 2026-11-30, `2026-11-30-T94i-ruling-0.txt`, SHA256 `2c2f92db08e62d856952612b4d295ea31e065aee4d013356677466d7b3a227da`, point 1), which also closes D-T94-1. Nothing else here changes.

> Amended 2026-11-30: by the coordinator's ruling 3 for T94e of 2026-11-30 (`2026-11-30-T94e-ruling-3.txt`, a gitignored work file, SHA256 `e3fbafebea9249366d4c1d1a5835f2e6b173f0bbc1dc56d0a8fd950b6a1596c7`), point 1, REQ-SEC-440's composed binding and the composed REQ-SEC-521 check, which this ticket gives T94e (`095e_T94e__spend-and-secret-bindings.md`), are T94n's, the run-time insert at chain row 95n, by its own note. By the letters of its ruling 2 of 2026-11-30 (`2026-11-30-T94e-ruling-2.txt`, SHA256 `7771168a59b2ef7e266bd18b7464528d5555709a02225f6c51741a9ae763659b`), point 5, where this ticket names T94j for the lease gate, read T94m, and where it names T94j for REQ-DX-110's close, its leg row and D-T94-1's close, read T94n. Nothing else here changes.

> Amended 2026-11-30: by the coordinator's rulings 0 to 2 and 4 for T94f of 2026-11-30 (`2026-11-30-T94f-ruling-0.txt`, a gitignored work file, SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5`; `2026-11-30-T94f-ruling-1.txt`, SHA256 `c884ed052237939e0e71b024b31c0faed4df1b7c5e7df92dd39ed5f3e7b902b1`; `2026-11-30-T94f-ruling-2.txt`, SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a`; `2026-11-30-T94f-ruling-4.txt`, SHA256 `afa8da4cebaf80b152bb7554131a6ba9fc480d833a04ac42631c14aea9e1a6ba`), in deliverable 2's stand-in list "the input port, approvals and timer" read T94h for the input port and T94j for the approval waits and the timer, and the resume binding stays T94f's. In deliverable 7's "Left to T94f" and in § Out of scope, D-T89a-4 and "D-T55-6's approval clauses" read T94j; D-T56-5's decision contexts, long-HITL check and `residualsOf` stay T94f's. The admission this contract binds records the run's grant set in `authority.grants.bound`'s revision from T94f on. Every command, the validator's among them, runs under the run's own holder generation, read from the ledger, and `ComposedRunRequest.placement.fence` is removed in `sdk` 0.5.0 (ruling 4, point 2), as T94f's ADR records. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's worker ruling 1 for T94g of 2026-12-01 (`2026-12-01-T94g-worker-ruling-1.txt`, a gitignored work file, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`), where this contract gives T94g the `instructions` filler (:158), the message projection and the assembler in the model step (:166), the `context` and `instructions` kinds' bindings (:195) or REQ-RUN-216's binding for `compact` and `instructions` (:324), read T94g.1, the run-time insert at chain row 95g after T94g (`095g_T94g.1__context-plane-composition.md`). Nothing else here changes.

> Amended 2026-12-01: by the coordinator's rulings 0 and 2 for T94h of 2026-11-30 and 2026-12-01 (`2026-11-30-T94h-ruling-0.txt`, a gitignored work file, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`; `2026-12-01-T94h-ruling-2.txt`, SHA256 `c7704007a579cb7c22b4fa6bb8ea1049c442fad689c391e19146d45e74f2b03d`), the entry "T94h: the engine, content and governance" in § Out of scope reads: T94h (95h), the engine, with "the engine's seams: T94h (D-T77-4)" among the stand-ins above; and T94l (95l, after T94k), content release and data governance. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the broker's run-time gates, D-T59-5's run-time clauses and the decider (:26, :123, :162, :356, :532), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). Where they give T94j D-T89a-4 (:544), read T94o, the split's last insert, chain row 95o, by the coordinator's ruling 2 for T94j.1 of 2026-12-02 (`2026-12-02-T94j.1-ruling-2.txt`, SHA256 `dee61d4b13ebef5214f59108fce1d7987747cf8f82f7f4f8db91545b1ade0789`), point 4. The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-5.txt`, a gitignored work file, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract's note of 2026-12-01 gives T94k the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close (:550), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). By the coordinator's worker ruling 2 for T94g.1 of 2026-12-01 (`2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`), point 2, where this contract's note of 2026-12-01 gives T94g.1 the `instructions` filler (:158), the `instructions` kinds' binding (:195) or REQ-RUN-216's binding for `instructions` (:324), read T94k, the run-time insert at chain row 95k after T94j.1 (`095k_T94k__instruction-set.md`). Nothing else here changes.

> Amended 2026-12-02: where § Out of scope gives T94g "context, instructions, skills, MCP and trust" (:353), trust and MCP are T94k.1's, the run-time insert at chain row 95k of `00_MANIFEST.md` after T94k (`095k_T94k.1__trust-and-mcp.md`; see that manifest's `## Plan extensions` line of 2026-12-02T09:39:22Z), by the coordinator's ruling 3 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-3.txt`, a gitignored work file, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`), point 1, and ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5: D-T80-5's bindings less its load-facts clause and `resolvePlan`'s `binding.trust`, D-T82-4 less its refresh clause, and D-T67-3's kernel member. T94k.1 adds `{ part: "trust" }` to `buildRun`'s producers and a late-admission member to the admission seam this ticket built. Nothing else here changes.

> Amended 2026-12-02: where § Out of scope gives T94g "context, instructions, skills, MCP and trust" (:353), skills and the static prefix are T94k.2's, the run-time insert at chain row 95k of `00_MANIFEST.md` after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z), by the coordinator's ruling 3 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-3.txt`, a gitignored work file, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`), point 1: D-T81-5 less its script clause, D-T81-4's composed part, D-T80-5's load-facts clause, and the static-prefix admission. So are MCP list changes, D-T82-4's refresh clause with the install check on each later surface, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. A skill script's execution, with the `instructions` export, goes to a later insert with an `authority` change, and the budget notice to T94o, by the coordinator's rulings 1 and 2 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`, points 3 and 7; `2026-12-02-T94k.2-ruling-2.txt`, SHA256 `97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802`, point 2). T94k.2's static-prefix admission is one step in the late-admission member T94k.1 adds to the admission seam this ticket built. Nothing else here changes.
