# T94f — The composed run's resume: the takeover through T41's resumer, the grant set on the record and the resumed run's authority, and the resume clauses

- **Sequence:** 95f of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e
- **Run:** `implement-spec spec=docs/tickets/095f_T94f__composed-run-resume-and-takeover.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the sixth of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1).
- T94 kept the surface (ADR-296).
- T94a built the custody+broker sidecar and the policy-file reader (ADR-297, ADR-298).
- T94b assembled `LiveCoreComposition`, its start order, the host port and the per-run macOS sandbox (ADR-299).
- T94c started the composed coding run with `startComposedRun` (ADR-300, ADR-301).
- T94d bound the tools plane, the model client's per-run ports, the decision point and the real backend's command path (ADR-302, ADR-303).
- T94e bound spend and the broker at admission (ADR-304, ADR-305).

T94 ruling 1 gave this slice "resume and approvals". The coordinator's ruling 0 for T94c re-lettered it T94f, and the rulings for T94c, T94d and T94e routed more resume clauses here. The coordinator's rulings 0 to 4 for T94f then made these changes (Notes, "Size"):
- moved the approval flows and strong verification to T94j;
- moved D-T63-3's recovery operations and D-T65-5's input port to T94h;
- made the resumed run's authority come from the ledger alone;
- put the resumed holder generation and the resume's writer hand-over in scope;
- moved the fence case on real `sandbox-exec` to T94n, and removed the request's caller-given fence (ruling 4).

This ticket:
- resumes a composed run through T41's real resumer over the real store. The run's effect gate, compute fence and revalidator are over the taken-over writer, and at that writer's hand-over every seam the earlier inserts bind to the run's writer is rebound (D-T78-4, D-T63-3, D-T87a-6, D-T89-5, D-T94c-1).
  - That includes those `opened` hands over and those T94e binds inside its `createRun` wrap: the broker's restart with `appended`, the model placement's `load` and `mint`, the model route, the lazy handle and client, and the account.
- records each composed run's grant set in an additive revision of `authority.grants.bound`, and reopens a resumed run's `RunAuthority` from that record and the later grant records alone (rulings 0 and 1, point 1 and point 2; REQ-RUN-400);
- runs every command of a run under the run's own holder generation, read from the ledger, the taker's after a takeover, through one narrow `sandbox` change, so a later takeover's fence reaches them. The request's caller-given fence is removed (ruling 0, point 6; ruling 4, point 2; REQ-POS-801, REQ-ARCH-209);
- builds each run's approval mediator and revalidator, and gives every decision its context from the run's mediation mode (D-T62-4's construction, D-T63-3's revalidator, D-T56-5's other clauses, D-T55-6's `current`). It binds the long-HITL check and surfaces the writable-workspace residual;
- asks T84's generation gate before every resume, and makes it the start-up sweep's gate (D-T84-5's gate);
- reattaches the run's placement so its materialised workspace is served, refolds the resume projections, and reads the probes and the usage the kernel's resume asks for (D-T48-3, D-T90a-2, D-T77a-1);
- carries the resume clauses T94d and T94e left here: the re-executed edit and the durable spill handle, the journal's takeover history, the broker's restart, and revision 2 of `secrets.bindings.bound` on a resumed run (D-T69-5, D-T36-6, D-T59-5).

The fence case on real `sandbox-exec`, with a second takeover (D-T61-4's real-backend proof), moved to T94n by ruling 4, point 1. It stays here as deliverable 6, marked moved. Strong verification (D-T89a-4) moved to T94j by ruling 2. The later inserts are T94g to T94n (Out of scope):
- T94g: context and instructions;
- T94h: the engine;
- T94i: eval, S0 and the census;
- T94j: the broker's decider, `mint` at a tool placement's dispatch and `revoke` at its settle, the reflection revocation, the approval flows and the egress ask, with D-T89a-4;
- T94k: skills, MCP and trust;
- T94l: content release and governance;
- T94m: the lease gate and the custody facts;
- T94n: the docs page, T94d's real cells, the read side, T94e's moved items, this ticket's fence case on real `sandbox-exec`, and the closes. It is the split's last insert and the shared overflow.

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). Every mechanism this ticket adds lives in the part that owns it:
- the grant set's record and the reopen in `contracts` and `authority`;
- the taker's generation in `sandbox`.

This ticket is inserted at run time after T94e. Its code citations are at c533fba, T94e's close, where T94c, T94d and T94e have landed. Their names are cited as landed, with the ADR decision that gives each. The worker re-confirms every file, symbol and line against the tree it starts from.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the owed-row table's rows for this ticket's ids;
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "MOVES TO SEVEN RUN-TIME INSERTS", its "resume and approvals" entry;
  - the coordinator's rulings 0 and 1 for T94c, `2026-11-29-T94c-ruling-0.txt` (SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`) and `2026-11-29-T94c-ruling-1.txt` (SHA256 `a5ce26eef99fdfda2beef174bb9ee97b26624fee21188fab22aab72a68f3d123`), and ruling 1 for T94c's worker, `2026-11-30-T94c-worker-ruling-1.txt` (SHA256 `100ed17e1442517fe4d923563527eee53b981e5cfa0533dbc7b8f15ba602f6dc`);
  - the coordinator's ruling 0 for T94d, `2026-11-29-T94d-ruling-0.txt` (SHA256 `95089638e4cf985d0f6e0d8bfb441309fa3f049c78075cb52e6b2e2443e59a91`), and ruling 0 for T94e, `2026-11-29-T94e-ruling-0.txt` (SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498`);
  - the coordinator's worker ruling 1 for T94e, `2026-11-30-T94e-worker-ruling-1.txt` (SHA256 `95935dd433a5ca0d6370cdff52a44a7ade5f8f8099ca2f311ac43f2e921f4ce6`): T94e's cuts to T94n and its accepted readings (point 6);
  - the rulings that set the later letters:
    - ruling 0 for T94h, `2026-11-30-T94h-ruling-0.txt` (SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`);
    - ruling 0 for T94i, `2026-11-30-T94i-ruling-0.txt` (SHA256 `2c2f92db08e62d856952612b4d295ea31e065aee4d013356677466d7b3a227da`);
    - ruling 0 for T94m, `2026-11-30-T94m-ruling-0.txt` (SHA256 `6b6604302a80c6d2292e8313822b4fc41b7cbd824b3405ff2d2d41c76b516e2f`);
    - ruling 1 for T94l, `2026-11-30-T94l-ruling-1.txt` (SHA256 `c9e0e9f385ef128d8f32f187be01344ebd64b9f08c41710b4168116804dcd315`), point 2: a member added to an exported interface sizes `signature-changed`, so every form here is a new export;
  - the coordinator's rulings for T94f, each in `docs/planning/work/_coordinator/`:
    - ruling 0, `2026-11-30-T94f-ruling-0.txt` (SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5`);
    - ruling 1, `2026-11-30-T94f-ruling-1.txt` (SHA256 `c884ed052237939e0e71b024b31c0faed4df1b7c5e7df92dd39ed5f3e7b902b1`), with review 1 (`docs/planning/work/BUILD/inserts/T94f/review-1.md`, SHA256 `6b965ac6011c9e13cb3f0fd63b196b222f04f27843c79dc78558ec1ba50f7e2f`);
    - ruling 2, `2026-11-30-T94f-ruling-2.txt` (SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a`);
    - ruling 3, `2026-11-30-T94f-ruling-3.txt` (SHA256 `5e23eec80ccf189a48b7e190b6cff679338da8d53d55f0f09d18e474c7b0cedc`): the reading point at c533fba, the writer's hand-over, the journal's takeover, what T94e left, the letters, the cut to T94n and the size;
    - ruling 4, `2026-11-30-T94f-ruling-4.txt` (SHA256 `afa8da4cebaf80b152bb7554131a6ba9fc480d833a04ac42631c14aea9e1a6ba`): the fence case's move to T94n and the worker's plan-check cut, the request's fence removed, the plan check at resume, the hand-over's seam, and a refused hand-over's reading;
  - T94e's review 2, `docs/planning/work/BUILD/inserts/T94e/review-2.md` (SHA256 `146e8857a0ab486dcd14acce2c2f20641d5609995b1e3753615e072218356364`), finding 3, the lazy handle on resume.
- **What T94 to T94e landed** (at c533fba):
  - ADR-296 (decisions 3, 4 and 10), ADR-297 (decisions 3 and 9) and ADR-299 (decision 10; its Consequences, the fence record's read-back);
  - **ADR-301 (T94c):**
    - `startComposedRun` (decision 1);
    - the in-process plan store, a durable one "which a resume reads" named as T94f's (decision 2);
    - `placementHandle` (decision 3);
    - the instance producers and `ledgerOf`'s precedence (decision 4);
    - `runAdmission` (decision 5);
    - `runRecorder` (decision 7);
    - `materializeHook` (decision 8);
    - `SandboxHandle.open` (decision 9);
    - the completion binding (decision 10);
    - the stand-ins (decision 12);
  - **ADR-302 (T94d):** `composedToolPlane` (decision 1), `runCodingTools` with the request's fence (decision 3), `effects.effect.dispatched` revision 2 (decision 4), `runCalls` (decision 7), and the stand-ins left, `ComposedRunSeams.decisions`' `context` and `validationContext`, which are T94f's (decision 12);
  - **ADR-303 (T94d):** `runDecisions` (decisions 1 to 3), with `current` named T94f's, and the real-backend harness, `tooling/test/sdk-composed-macos.test.mjs` (decision 4);
  - **ADR-304 (T94e):** `effects.effect.settled` revision 2 and `settleWithSpill` on the run's own gate (decisions 6 to 8), and the registration order (decision 9). Its Consequences: a resume reads a spilled handle (T94f);
  - **ADR-305 (T94e):**
    - the accounting journal over `accountingSink`, whose `start` a takeover passes (decision 1);
    - the meter and its request key (decision 3), and the guard factory (decision 5);
    - `connectRunBroker` (decision 8), and the order inside the `createRun` wrap (decision 9);
    - a refusal after the header (decision 10);
    - the lazy handle and client, which T94f resolves at its writer hand-over (decision 11);
    - the scripted exchanges under the run's route base (decision 12);
    - the restart on resume (decision 13);
    - what moved (decision 14), including "before T94m, a model request through the broker fails closed `budget_unavailable`";
  - T94c's, T94d's and T94e's committed contracts (`095c_…`, `095d_…`, `095e_…`), their § Out of scope and their notes for this ticket; and `docs/build/runs/T94c.md`, `T94d.md` and `T94e.md`.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - for the bindings, each owned by its landed ticket:
    - [REQ-RUN-400](../2_canonical_spec.md#req-req-run-400) and [REQ-RUN-401](../2_canonical_spec.md#req-req-run-401) (spec:1620–1621);
    - [REQ-RUN-333](../2_canonical_spec.md#req-req-run-333) (spec:1608) and [REQ-RUN-406](../2_canonical_spec.md#req-req-run-406) (spec:1625);
    - [REQ-POS-801](../2_canonical_spec.md#req-req-pos-801) (spec:1575) and [REQ-ARCH-209](../2_canonical_spec.md#req-req-arch-209) (spec:1179);
    - [REQ-KRN-131](../2_canonical_spec.md#req-req-krn-131) (spec:3019) and [REQ-KRN-136](../2_canonical_spec.md#req-req-krn-136) (spec:1773);
    - [REQ-POS-107](../2_canonical_spec.md#req-req-pos-107) (spec:3028) and [REQ-POS-208](../2_canonical_spec.md#req-req-pos-208) (spec:3041);
    - [REQ-SEC-200](../2_canonical_spec.md#req-req-sec-200) and [REQ-SEC-201](../2_canonical_spec.md#req-req-sec-201) (spec:2248–2249), and [REQ-SEC-221](../2_canonical_spec.md#req-req-sec-221) (spec:2271);
    - [REQ-SEC-605](../2_canonical_spec.md#req-req-sec-605) and [REQ-SEC-607](../2_canonical_spec.md#req-req-sec-607) (spec:2282–2283);
    - [REQ-RUN-624](../2_canonical_spec.md#req-req-run-624) (spec:1524) and [REQ-PLAT-315](../2_canonical_spec.md#req-req-plat-315) (spec:4683).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T87a, T89a, T90a, T93b and T94a to T94e.
- **The style guide:** `docs/contributing/style.md` (AC13).
- **Code** (at c533fba; re-confirm against the tree the worker starts from):
  - **The composed run** (`packages/sdk/src/defaults`; `sdk` 0.4.0):
    - `composed-run.ts`:
      - `ComposedRunRequest` (:91–114; exported at `src/index.ts:66`), whose `placement.fence` (:99–101) is a caller input this ticket removes;
      - `ComposedRunSeams` (:119–135), whose `decisions` and `validationContext` (:126) are T94f's stand-ins;
      - `startComposedRun` (:176–231) and `startOver` (:233–665), with these sites:
        - the broker (:189), `runCalls` (:265), `runBudget` (:277), `runDecisions` (:294), `runAdmission` (:302) and `placementHandle` over the request's placement (:323);
        - the validator's early binding with the request's fence (:372);
        - `runCodingTools` with the request's fence (:411–414), and `planStore` (:420);
        - the test command at `opened`, with the request's fence (:499);
        - `opened` (:481–527) and the `createRun` wrap (:580–598);
        - the kernel with its producers (:599–637, :633), the materialise hook (:638) and `kernel.start` (:648);
    - `run-parts.ts`: `producersOf` (:50), `planStore` (:79), `placementHandle` (:102–166) and `materializeHook` (:191);
    - `run-admission.ts`: `RunAdmissionSeam` (:64–71) and `runAdmission` (:79), with `authorized` and `recorded`;
    - `run-decide.ts`: `runDecisions` (:46);
    - `run-broker.ts`: `RunBroker` (:60–80), `connectRunBroker` (:83), the lazy handle (:144–165) and `admit` (:170–236), which reconnects nothing and passes no `appended`;
    - `run-budget.ts`: `accountingSink` with `start` (:110–131) and `runBudget` (:135–200);
    - `run-model.ts`: `runCalls` (:105); `run-tools.ts`: `runCodingTools` (:157–175) and `composedToolPlane` (:229); `run-records.ts`: `recordSink` (:46) and `runRecorder` (:58);
    - `packages/sdk/test/composed-support.ts`:
      - the fixture fence (:57), `ROUTE_PATH` (:61) and `sent`, the real URLs (:255, :276–284);
      - the fixture provider, which hands out the fence it is passed (:181–184, :226–233);
      - `requestOf`, whose placement carries that fence (:354, :392). `composed-admission`, `composed-broker`, `composed-run` and `composed-tools` tests build their requests through it, and so does `runScripted` (:586–611), which T94d's real-backend harness imports;
      - `composed-tools.test.ts:89, :107`, which pass the constant to `tools`' own `codingTools`, not through the request.
  - **The kernel's resume** (`packages/kernel/src`; `kernel` 0.9.0):
    - `resume.ts`: `ResumeRequest` (:38–43), `ResumePort` (:63–70), `ResumeBinding` (:72–86) and `recordedCalls` (:96–138);
    - `kernel.ts`:
      - `KERNEL_PRODUCERS` (:231–240) and `REQUIRED_SEAMS` (:242);
      - `KernelDeps` with `decisions` (:336), `timer` (:354), `inputs` (:356), `approvals` (:358) and `resume` (:362);
      - the timer's host default (:721), the code identity carrying the plan digest the kernel was built over (:739–744), and the admission, made only on a fresh run's start (:763–780);
      - `guardOf` (:1071–1077), and the lease renewed at each boundary (:1294–1301);
      - `awaited`, which denies an ask with no approval waits (:1833–1846), and `reenter` (:2179–2218);
      - `close`, whose recorded and unrecorded driver stops give one exit (:2409–2433);
      - `send` and `cancel` refused without `inputs` (:2490–2493, :2584–2590);
      - `declined`, the `resume_refused` exit (:2612–2615);
      - `resumeRun` (:2623–2755): the resumer awaited with the code identity :2652–2656, the lease and its release :2672–2683, the unknown refusal :2685, the approvals :2701, the pending wait :2714, the probes :2727–2732, and `ctl.open` :2734;
    - `assembly.ts`: `AssemblyDeps.producers` and `opened` (:22–30), and `ledgerOf`'s precedence, which wraps `createRun` only (:36–65);
    - `wiring.ts`: `DecisionInputs.context` (:107–111), and `AdmissionRequest.sink`, handed only at admission (:113–120).
  - **T41's resumer and T39's recovery** (`packages/effects/src`):
    - `resume.ts`:
      - the read-and-admit step (:4–6);
      - `ResumerDeps`, its `effects` factory's seams carrying no `resumed` body (:111–129);
      - `ResumeOptions.onRefusal` (:151) and `ResumeOptions.projections` (:155);
      - `ResumeOutcome`, whose `resumed` answer carries `writer`, `lease`, `gate` and `views` (:223–237);
      - the plan digest read from `compose.plan.bound` (:319–320), and `checkCode` (:384–393);
      - the `schema_version_unsupported` and `resume_code_mismatch` refusals (:558–569), returned before the takeover unless `onRefusal` is `close` (:617–623), and `createResumer` (:448);
    - `gate.ts`:
      - `EffectGateConfig.onUnknown` (:163), and `EffectGateDeps` (:169–187);
      - the fence's stop and its read-back (:1110–1148, `previous` at :1122, `stop_evidence_unrecorded` at :1145);
      - a new attempt's revalidator (:1330–1360), and the compensation step (:1402–);
      - `recover` (:1574–, `revalidator_missing` at :1598–1602, the takeover check at :1606).
  - **The ledger** (`packages/ledger/src`):
    - `ledger.ts`: `LedgerWriter.lease` (:194–195), `OpenRun` with its `holder` (:263–268), `attribute` (:592–601), `createRun` taking the first lease (:1423, :1508–1519), `acquire` with its writer context (:1525–1620, :1567) and `open` (:1722–1737);
    - `header.ts`: `headerGroup`, which captures only the task (:89–130);
    - `memory.ts:63` and `sqlite.ts:95`: `maxRecordBytes` 65,536;
    - `waits.ts`: `longHitl` (:365); `retention.ts`: `createGenerationGate` and `check` (:377, :404); `sweep.ts`: `SweeperDeps` (:49–57) and `createSweeper` (:81).
  - **The bound record** (`contracts` 0.35.2):
    - `src/sources/approval.ts`: `grantsBoundBodyOf` (:538–563);
    - `src/authority/vocabulary.ts`: `GRANTS_BOUND_LIMITS` (:339–344);
    - `src/schemas.ts`: `schemaSources` (:215–279), which ends with T94d's `markerRevisionSources` and T94e's `custodyRecordSources` and `settleRevisionSources`;
    - `src/run/content.ts`: `RunContent` (:57–59);
    - `src/sources/run.ts`: `ResumeRefusalSchema` (:576–592);
    - `tooling/registry/kind-fields.json`: `authority.grants.bound` at :10, and `secrets.bindings.bound`'s capped basis at :91. The derived `maxBodyBytes` is in `src/generated/registry.ts:21`;
    - `tooling/test/kind-fields.test.mjs`: the kind's structural-position case, over the v4@1 body only (:310–332).
  - **Authority** (`packages/authority/src`):
    - `admit.ts`: `AuthorityDeps.hitl` (:107–108), `RunAuthority` (:135–144), `tableOf` (:149–151), `boundBody` (:263–305), `createAuthority` (:320), the bound and revoked records (:519–532), and `RunAuthority` built only there (:560–569);
    - `grants.ts`: its rebuild sentence (:5–6), `GrantSetView` and `GrantChange` (:60–94), `openGrantTable` (:188) and grant ids from `deps.ids` (:216);
    - `floor.ts`: `BoundFloor` (:102–112); `kinds.ts`: `currentRevision` (:96) and `ADMISSION_SCHEMAS` (:108–135);
    - `point.ts`: `DecisionPointDeps.current` (:74–75) and `AuthorityDecisions.approved` (:92–109);
    - `presets.ts`: `selectMode`'s wait check (:348–399), `mediationContext` (:424) and `residualsOf` (:479);
    - `revalidate.ts`: `RevalidatorDeps` (:72–81) and `createRevalidator` (:93); `mediator.ts`: `ApprovalMediatorDeps` (:72–87), `resume` (:113) and `createApprovalMediator` (:137);
    - `continuation.ts`: `tableOf`'s use (:753);
    - `decide.ts`: `repeatFence` (:59, :355), and the unattended deny (:214, :223, :317–318);
    - `operations.ts`: `unknownPolicy` (:132–136).
  - **The sandbox** (`packages/sandbox/src`; `sandbox` 0.7.0):
    - `sandbox.ts`: `Sandbox` with `attach` and `fence` (:152–170, :164), `lazyHandle` (:369–, the attached reference's `resume` at :393), the guard over `authorizations` (:441–449) and `attach` (:597–613);
    - `provider.ts`: `resume` and `fence` (:90–92);
    - `macos/backend.ts`: `stale_fence` (:427–435), the registry's `starting` rows (:499–504, :557–562), `resume` (:869–887) and the process-group fence (:903);
    - `macos/fence.ts`: the durable registry (:1–19), and the stop's filter on the previous holder and generation (:183–189);
    - `materialize.ts`: `MaterializeDeps` (:75–91), `materializationKey` (:113–119), `rematerialize` (:253–258) and the served fact (:269–276);
    - `tools/src/files.ts:314`: each built-in command's `ExecRequest.fence` is the coding tools' configured fence.
  - **The resume clauses' sites:**
    - `budget/src/journal.ts`: `LedgerJournalDeps.history` (:203);
    - `egress/src/client.ts` (`egress` 0.4.0): `EgressDeciderDeps.context` (:82–91, :84), `BrokerClientDeps.appended` (:170), `BrokerStart.restarts` (:221), and the gap (:351–361);
    - `tools/src/files.ts`: a re-execution under the recorded pair (:7–8, :180);
    - `model/src/records.ts`: the completed record's usage artifact (:246–267);
    - `context/src/transcript.ts:318` (`TRANSCRIPT`) and `context/src/handles.ts:128` (`HANDLE_TABLE`).
  - **The harnesses:**
    - `tooling/test/kernel-resume.test.mjs`: T93b's real resumer over the real ledger (`resumeBinding` :75–144; the stopped run's lease released by hand :175; a changed binding refused `resume_code_mismatch` with the head unchanged, :187–202);
    - `tooling/test/sdk-composed-macos.test.mjs`: T94d's real-backend harness (ADR-303 decision 4);
    - `packages/kernel/test/resume-support.ts`: the checkpoint case (`checkpointFindings`, :186–208).
- **`DEFERRALS.md` rows** (each in full, at c533fba):
  - this ticket's:
    - D-T78-4; D-T84-5 (its gate); D-T55-6 (its `current`); D-T56-5 (its decision contexts, `hitl` and `residualsOf`);
    - D-T63-3 (its revalidator, `repeatFence` and `unknownPolicy`); D-T62-4 (its construction);
    - D-T48-3; D-T87a-6; D-T89-5; D-T94c-1; D-T90a-2; D-T61-4; D-T69-5; D-T36-6; D-T77a-1; D-T59-5; D-T94-1;
  - for the boundary only:
    - D-T57-5, D-T58-5, D-T89a-4, and D-T65-5's approval waits and timer (T94j's); D-T65-5's input port (T94h's);
    - D-T66-5 (the message projection's refold, T94g's); D-T80-5 (T94k's `{ part: "trust" }` producer);
    - D-T77-4, D-T79-6 and D-T79-8 (the engine's resume handlers and approval methods, T94h's and T94j's);
    - D-T84-5's restore ports (T94l's); D-T94e-1 (T94e's REC.2 readings).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T39, T40, T41, T42, T48, T55, T56, T56a, T57, T58, T61, T62, T63, T65, T66, T78, T78a, T84, T87a, T89, T89a, T90, T90a and T93b, the sections T94 to T94e add, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:**
  - T25 and T41 (ADR-118, ADR-161, ADR-162); T39 (ADR-159); T42 (ADR-163, ADR-164); T48 (ADR-185);
  - T30 (ADR-133); T49 (ADR-186, ADR-187); T55 (ADR-203, ADR-204); T56 (ADR-206); T56a (ADR-207);
  - T57, T58, T62 and T63 (ADR-208, ADR-209, ADR-218, ADR-219); T61 (ADR-215 to ADR-217); T65 (ADR-225); T66 (ADR-232);
  - T78 (ADR-260); T84 (ADR-277); T87a (ADR-283); T89 (ADR-285); T90 and T90a (ADR-287, ADR-288); T93b (ADR-295);
  - T94 to T94e (ADR-296 to ADR-305).

## In scope — deliverables

1. **The grant set on the record, and the resumed run's authority** (the coordinator's ruling 0 for T94f, point 1, and ruling 1, point 2; ruling 2, points 2 to 4; REQ-RUN-400, REQ-RUN-401, REQ-SEC-200).
   - **The gap.** A resumed run needs its `RunAuthority`. `runDecisions` reads it (ADR-303 decision 1), and so do the revalidator (`revalidate.ts:81`) and the placement handle (`run-parts.ts:111–117`).
     - `RunAuthority` is built only inside `admit` (`admit.ts:560–569`). T94e's `createRun` wrap reaches it by settling authority's header promise itself (ADR-305 decision 9), and the kernel calls the admission seam only on a fresh run's start (`kernel.ts:763–780`).
     - The bound record holds digests only (`admit.ts:263–305`; `approval.ts:538–563`).
     - So nothing on the ledger rebuilds the table, which `grants.ts:5–6` says is "rebuilt from its ledger records after a crash", while REQ-RUN-400 rebuilds a run "only from the ledger".
   - **The measurement first** (ruling 2, point 2).
     - Before choosing the form, the worker measures the reference agent's bound grant set as encoded: its grants, the credential lists, the floor's protected roots and the operator layer.
     - The measuring test is red first, in its own commit.
     - If the inline body under a C0 cap fits one 65,536-byte store record (`memory.ts:63`; `sqlite.ts:95`) with headroom, the worker takes the inline form. If not, it stops (the stop rule). The ADR records the measured sizes against the cap.
   - **The record.** `admit` records the run's grant set in an additive revision of `authority.grants.bound`, `heniochos/approval-continuation/grants-bound-body-v4@2`.
     - **Its members:** the grants and forbids with their ids, and what the reopen needs to rebuild the view without reading outside the ledger. That is the bound floor (`BoundFloor`, `floor.ts:102–112`, whose protected roots come from the host's configuration), `unmatched`, and the operator layer bound at admission (`GrantSetView`, `grants.ts:60–74`). The ADR names each member.
     - **Its registration** is after every other source in `schemaSources`, so after T94e's `settleRevisionSources` (`schemas.ts:215–279`; ADR-304 decision 9). The worker re-confirms it (ruling 2, point 4).
     - **The version.** It is a patch of `contracts` 0.35, with every peer range staying `^0.35.0`, and `kind-fields.json`'s entry takes versions `[1, 2]`.
     - **The additive form.** The v4@1 constant and its printed type stay as they are. The revision is named by a new export, as ADR-302 decision 4 and ADR-304 decisions 3 and 6 named theirs (ruling 1 for T94l, point 2).
     - **The inline form's bound** is a C0 cap that `admit` refuses past (`bounds_exceeded`) before it records, on the encoded body, under one 65,536-byte record with the measured headroom. The kind's derived `maxBodyBytes` is already 6,756,277,874,677,127 at @1 (`src/generated/registry.ts:21`), so no member cap brings it under one record as `secrets.bindings.bound`'s did (ADR-304 decision 2; `kind-fields.json:91`). The set's scope paths and `cwd` are declared structural positions in T56a's form (`kind-fields.json:10`; ADR-207).
     - **The content form** is blocked at the header. The header group captures only the run's task (`header.ts:89–130`; `RunContent`, `content.ts:57–59`), so it needs a `ledger` change and a `RunContent` member, which sizes `signature-changed`.
   - **The header's move** (ruling 2, point 3). Every composed run's header moves to @2, so T94c's to T94e's tests that hold @1 move with it, under AC10. `currentRevision` (`kinds.ts:96–105`) does not judge this kind, which `AUTHORITY_EVENT_SCHEMAS` (:34–88) omits, so it reads @1 and @2 alike as current. The ADR records that, and that a pre-revision run is refused at resume by the reopen's own version check. It also names how `admit` names the @2 schema (`admit.ts:525`): if `ADMISSION_SCHEMAS`' printed @1 entry (`packages/authority/api/index.api.json:11`) changes, the gate sizes `authority` `signature-changed` and `sdk`'s `authority` peer range follows.
   - **The reopen.** One narrow, additive `authority` export reopens a run's `RunAuthority` from the record and the run's later grant records: `authority.grant.revoked` on the run's stream, and `authority.grant.issued` on the authority control journal (`kind-fields.json:8`), whose case is T94j's. It:
     - keeps the recorded grant ids;
     - holds the reopened set's digest equal to `grantSetDigest`, or refuses typed;
     - appends nothing;
     - registers its table where `tableOf` finds it (`admit.ts:149–151`; `continuation.ts:753`), for T94j's stages.

     The change is red first, and `authority` moves as the gate sizes it. Form (b), re-admission, is rejected: it mints fresh grant ids (`grants.ts:216`) and would append (ruling 0, point 1).
   - **The resume's path to the view** (ruling 3, point 2). On a fresh run, `runAdmission`'s `authority()` and `authorized()` answer what `admit` returned (`run-admission.ts:64–71`). On a resume, the same seam answers the reopened authority, with no `admit` and no header promise. So `runDecisions`, the placement handle, the deferring guard, the revalidator and `connectRunBroker`'s `admit` read one view on both paths. The ADR names the seam's resume form.
   - **A run recorded before the revision** is refused `schema_version_unsupported` (REQ-RUN-401; `sources/run.ts:576–592`), appending nothing. The composition reads the bound record and reopens the authority before it calls `Kernel.resume` or `Kernel.unpark`, beside deliverable 4's gate, so that refusal comes before any takeover. The ADR states how a grant record committed between that read and the takeover is folded.
   - **REQ-RUN-400's "admit" and its re-validation.** "Admit" is T41's read-and-admit step, which appends nothing (`effects/src/resume.ts:4–6`), and the reopen's version check joins it. "Re-validate approvals and permits" re-decides through the revalidator against the reopened set, never against policy files read again.
   - **The tests,** red first:
     - the measuring test, in its own commit;
     - the reopened set's digest equals `grantSetDigest`, with the admitted ids, and the reopen appends nothing;
     - a policy file changed since the start leaves the reopened set unchanged, with nothing appended;
     - a grant revoked before the stop stays revoked after the resume;
     - a pre-revision run is refused `schema_version_unsupported`, with nothing appended and no takeover;
     - a set past the cap is refused `bounds_exceeded` at admission, with nothing recorded;
     - the mutant: a reopen that reads the policy files again fails the changed-file case;
     - `registry:check` and `schemas:check` read no drift.
   - **The stop.** If the measured set does not fit one store record with headroom under a C0 cap, or only a breaking form holds, the worker stops. The coordinator then rules, and puts a breaking form to the operator (ruling 1, point 2; ruling 2, point 2).
2. **The decision contexts, and each run's mediator and revalidator** (D-T56-5's other clauses; D-T55-6's `current`; D-T62-4's construction clause; D-T63-3's revalidator; REQ-SEC-605, REQ-SEC-607, REQ-RUN-624).
   - **What this replaces:** `ComposedRunSeams.decisions`' `context` and `validationContext` (`composed-run.ts:119–135, :126`), the stand-ins ADR-302 decision 12 left T94f. The materialise hook's `context` (:638) takes the same value. Removing those members sizes `sdk` `signature-changed`, a pre-1.0 major as T94d's and T94e's were (ADR-302 decision 13; ADR-305 decision 12).
   - **The context.** `DecisionInputs.context(run, effect)` (`wiring.ts:107–111`) gives each decision its `residency` and `approverEligibility` from `mediationContext` over the run's selected mediation (`presets.ts:424`). Its other members come from the run, current at the call: the principal, the generations, the clock instant, the policy and the budget account (`runBudget`'s, ADR-305 decision 3). The ADR names each member's source. The validator's context is the same provider's.
   - **The current context** (`DecisionPointDeps.current`, `point.ts:74–75`) is the same provider at a re-validation, so a re-decision never reuses the original context. It is bound through `runDecisions` (ADR-303 decision 2 names it T94f's).
   - **The long-HITL check.** `AuthorityDeps.hitl` (`admit.ts:107–108`) is `ledger`'s `longHitl` (`waits.ts:365`) over the run's resolved execution envelope. A selection asking an approval wait past the earliest bound is refused `long_hitl_unsupported`, with nothing recorded (`presets.ts:348–399`).
   - **The residual.** `residualsOf(RunAuthority.compile())` (`presets.ts:479`) is surfaced beside the run, where the ADR names (REQ-SEC-605).
   - **The mediator and the revalidator, for every run** (review 1, finding 3). `createApprovalMediator` (`mediator.ts:137`) and `createRevalidator` (`revalidate.ts:93`) are built for every run by one builder the ADR names, over the writer handed over at the start (`opened`, `composed-run.ts:481`) or at a takeover (deliverable 3).
     - **The mediator** takes stage A's deps: the run's writer, given to the mediator only; the run's reader, route, point and current context; `ledger`'s `approvalWait`; `identity` as the host's local identity's `authorize`; `proposed` over the durable proposing steps; and `channel`.
     - **The revalidator** takes `runDecisions`' point and its `approved`, the mediator's `resume` slice (`mediator.ts:113`), the run's approval-route `channel` and `RunAuthority.bound`. It is the run's effect gate's `revalidator` on a fresh run too, so an answered approval regains current authority through it (`gate.ts:1301–1360`), as recovery does (:1598–1602).
     - T94h's recovery operations and T94j's approval flows call this builder (Out of scope).
   - **The tests:**
     - **The contexts.** An attended run's decisions carry `attached` and `human`. An unattended one's carry `unattended` and `unattended-deny`, and a call its policy would ask is decided `deny` by the point (`decide.ts:214, :223, :317–318`; REQ-SEC-607).
     - **The current context.** A re-validation decides under a context whose instant is the clock's now. A mutant reusing the original context fails it.
     - **The long-HITL check.** An over-long approval wait is refused with nothing recorded. With no `hitl` bound, the selection is refused `seam_missing` (`presets.ts:361–367`).
     - **The residual.** The coding run's residual names its placement's writable workspace and the protected paths inside it.
     - **The builder.** A fresh run's gate carries the builder's revalidator, and only its mediator holds the writer for stage A.
3. **The takeover and the writer's hand-over** (D-T78-4; D-T63-3's `repeatFence` and `unknownPolicy`; D-T87a-6's and D-T89-5's takeover clauses; D-T94c-1; D-T48-3's resumed-run clause; D-T90a-2's `ResumeBinding.probes`; D-T61-4's read-back; the holder generation, by ruling 0, point 6; the hand-over, by ruling 3, point 2; the request's fence, the plan check, the hand-over's seam and a refused hand-over, by ruling 4, points 2 to 5; REQ-KRN-131, REQ-RUN-400, REQ-POS-107, REQ-POS-801, REQ-ARCH-209).
   - **One exported function** under `src/defaults/` resumes and unparks a composed run by its `RunRef`. The ADR gives its name.
     - It builds the run's kernel through the same builder as `startComposedRun` (ADR-301 decision 1), refactored out of `startOver` (`composed-run.ts:233–665`), over the same definition and implementation digests, so the code identity is equal (ADR-295). Its `KernelDeps.resume` is bound as below.
     - It is assembly code, classed for T94's no-mechanism check (ADR-296 decision 3). The ADR states its form for T94h's `resumeHandlers` (`kernel/src/runs.ts:54–69`), whose `kernel` returns a handle at once: a refusal by the gate or the reopen reaches that handle's exit as `resume_refused`, appending nothing.
     - **The plan** (the coordinator's ruling 4 for T94f, point 3). The resume recompiles and re-binds the definition in its own process, so it reads no stored plan text. ADR-301 decision 2 names a durable plan store "which a resume reads" as T94f's. The reading that a resume needs none is accepted on one condition: before the takeover, the recompiled plan's digest is compared with the one the header recorded, and a mismatch is refused typed, appending nothing.
       - **The landed check that meets it.** The kernel's code identity carries the digest of the plan it was built over (`kernel.ts:739–744`), and it passes that identity in every resumer request (:2652). T41's read-and-admit step compares it with the digest `compose.plan.bound` recorded (`effects/src/resume.ts:319–320`; `checkCode`, :384–393). On a mismatch it refuses `resume_code_mismatch` (:564–569). It returns that refusal before the takeover (:617–623), since the kernel passes no `onRefusal` (`ResumeOptions.onRefusal`, :151). The kernel's exit is then `resume_refused` (`kernel.ts:2612–2615`).
       - T93b's case shows it over the real store: a changed binding is refused with the head unchanged (`tooling/test/kernel-resume.test.mjs:187–202`).
       - So the composition builds the resumed kernel over the recompiled binding, and its port passes the request on with no `onRefusal`. The assembly's own check is only against that binding (`kernel/src/assembly.ts:76`).
       - The ADR records this reading against ADR-301 decision 2, and the REC.2 row takes it (deliverable 12).
   - **The resumer** (`ResumeBinding.resumer`) is the composition's port over `createResumer` (`effects/src/resume.ts:448`). The kernel awaits its answer before the takeover's writer reaches its loop (`kernel.ts:2652–2656`). So the writer's hand-over runs in this port, with no `kernel` change (ruling 4, point 4). The ADR states it in its planned decisions with that citation, under the `kernel` stop rule. Its deps:
     - the scope's ledger, its chain check, `SPEC_VERSIONS` and `decodeEvent` over the real registry, and `model`'s `failedDraft`, as T93b's tooling test binds them (`kernel-resume.test.mjs:75–144`);
     - `producers`: the producers the fresh run's header carried, in the same order.
       - The ledger attributes each draft to the first producer whose part owns its kind (`ledger.ts:592–601`). `acquire` takes its list from its caller (:1567), and `ledgerOf`'s precedence wraps only `createRun` (`kernel/src/assembly.ts:36–65`).
       - So the list is `ledgerOf`'s result over `KERNEL_PRODUCERS` (`kernel.ts:231–240`) and the composition's producers (`composed-run.ts:633`: `effects`, `tools`, `egress`, then `producersOf`'s instances), taken from the one `sdk` function the start uses. A later insert's producer (T94k's `{ part: "trust" }`, D-T80-5) then carries over.
       - `ledgerOf` is not exported (`kernel/src/assembly.ts:36`), and the fresh run's `createRun` wrap receives its result (`composed-run.ts:583`). The ADR states how `sdk` obtains that order, and a test holds the resumer's list equal to the list that wrap received. If it cannot without restating `ledgerOf`'s rule (ADR-301 decision 4) or a `kernel` change, the stop rule fires.
     - `projections`: `context`'s `TRANSCRIPT` and `HANDLE_TABLE` (`ResumeOptions.projections`, `effects/src/resume.ts:155`; ruling 3, point 4). The kernel's `ResumeRequest` has no such member (`kernel/src/resume.ts:38–43`), so the port adds it.
   - **The gate over the taken-over writer.** The resumer's `effects` factory (`effects/src/resume.ts:116–121`) builds the run's effect gate over the taken-over `writer`, `reader` and `lease`, with:
     - `decide` and `decisionDrafts` from `runDecisions` over deliverable 1's reopened authority;
     - `revalidator` from deliverable 2's builder. Without it, `recover` refuses `revalidator_missing` (`gate.ts:1598–1602`);
     - `fence`: the resumed run sandbox's `Sandbox.fence` (`sandbox.ts:164`; the macOS process-group fence, `backend.ts:903`), whose recorder appends `sandbox.fence.applied` through the taken-over writer;
     - `reservations`: the meter's hold (ADR-305 decision 3);
     - `onUnknown` from `unknownPolicy(residency)` (`operations.ts:132–136`; `gate.ts:163`);
     - `DecideFacts.repeatFence` bound to the recorded stop evidence of a repeated effect's last attempt (`decide.ts:59, :355`), through `runDecisions`' facts.

     The spill settle goes through that gate, the one `createEffectGate` returned (`settleWithSpill`; ADR-304 decision 7).
   - **The writer's hand-over** (ruling 3, point 2; T94e's review 2, finding 3). A resume never calls `createRun`, so neither `opened` (`kernel/src/assembly.ts:28–29`) nor T94e's `createRun` wrap (`composed-run.ts:580–598`; ADR-305 decision 9) runs.
     - **Where it runs:** in two steps, both in the composition's port, so with no `kernel` change. Recovery's actions run inside T41's resumer, in `gate.recover` after the takeover and before the `resumed` answer (`effects/src/resume.ts:632, :684–693`). So the port's `effects` factory, which the resumer calls with the taken-over `writer`, `reader` and `lease` (:603–604), first binds what they use, before it returns the gate; it is synchronous (:116–120), so anything asynchronous is prepared before `Kernel.resume` over late-bound slots. The `createRun` wrap's steps below run on the `resumed` answer (:223–237), and only then does the port answer the kernel. The factory rebinds, as the ADR lists:
       - everything `opened` binds (`composed-run.ts:481–527`): the run's writer for `runCalls`' and the spill seam's late-bound writer, the gate, and the validator's test command over it (D-T87a-6);
       - the part sink, which the kernel hands only at admission (`wiring.ts:113–120`), so on a resume it is the composition's, over the taken-over writer;
       - the sandbox core's `authorizations`, the resumed point's `guard`, through T94c's deferring guard (`sandbox.ts:441–449`), and the run's sandbox core and recorder over that part sink, which `runAdmission`'s `sandbox()` and `recorder()` answer on a resume (`run-admission.ts:68–70`) for the placement handle and the materialise hook (`run-parts.ts:111`; `composed-run.ts:643`);
       - the materialise hook's `gate` and `context`;
       - deliverable 2's mediator and revalidator.
     - **What T94e binds inside `createRun`:**
       - the run's broker, reconnected with `appended` from the ledger (deliverable 5);
       - the model placement's `load`, `bind` and `mint`, repeated;
       - the model route built over that `mint`, resolving `RunBroker.handle` and `RunBroker.client` (`run-broker.ts:60–80, :144–165`; ADR-305 decision 11);
       - the client's `append` and `content` on the taken-over writer;
       - the account opened with the scope's request key (`runBudget`'s `open`, ADR-305 decision 3).

       `connectRunBroker`'s `admit` takes the reopened authority and no header settle (deliverable 1).
     - **A refused hand-over** (ruling 4, point 5). A run suspended by a refusal after its header (ADR-305 decision 10; D-T94e-1, reading 5) has its header, its grant set and the broker's lifecycle records committed before the refusal (ADR-305 decision 9, step 3, and its Consequences), with no binding, mint or route. Its resume takes it over, and the hand-over repeats the admission steps (`compileBindings`, `load`, `bind`, `mint`, the route, the scope key and the account), with `appended` 0.
       - If a step refuses again, the port releases the lease and answers the kernel with that refusal, typed. The run stays open, with its takeover recorded.
       - The ADR records this reading for REC.2, beside D-T94e-1's reading 5, and designs nothing past it.
     - If the hand-over needs a `kernel` change, the stop rule fires.
   - **`ResumeBinding.recovery(run)`** (`kernel/src/resume.ts:74–75`):
     - `placements` are the run's recorded placements, from its `sandbox.session.created` records (`runRecorder`, ADR-301 decision 7);
     - `context` is deliverable 2's provider;
     - `actions` work over each effect's durable proposing step. `propose` presents the recorded arguments. `execute` dispatches by tool to the owning part's re-execution: materialise's `rematerialize` (`materialize.ts:253–258`), the built-ins' run (deliverable 5), and the test command, as the ADR names. It refuses any other tool, typed;
     - `probe` and `compensation` (`contracts/src/run/effects.ts:141–143`) are absent at C0, so recovery surfaces those effects. The ADR marks D-T63-3's compensation routing for REC.2 (`gate.ts:1402–`).
   - **`ResumeBinding.probes(run)`** (`kernel/src/resume.ts:85`) gives the resumed placement's probe reports (D-T90a-2). The ADR states whether they are the re-admission's or the recorded ones. A resumed `any` run without a report fails closed at its first command-path call (`kernel.ts:2727–2732`; ADR-288).
   - **`ResumeBinding.approvals`** is T94j's (T63's `resumeApprovals`). Until T94j binds it, the kernel takes the resumer's own count (`kernel.ts:2701`).
   - **The resumed placement** (D-T48-3's resumed-run clause).
     - The run's sandbox core re-admits the recorded profile and `attach`es the recorded `SandboxSessionRef` (`sandbox.ts:597–613`). The macOS backend reads the stored placement (`backend.ts:869–887`), so the workspace root is the same.
     - The materialise hook's `prior` then serves the committed fact and never re-proposes under the key (`materialize.ts:113–119, :269–276`). An open attempt is recovered by its recorded plan, and until then the hook answers `recovery_required`.
   - **The run's holder generation** (ruling 0, point 6; review 1, finding 4; REQ-POS-801, REQ-ARCH-209).
     - **Today.** The fresh run's generation is a caller input, `ComposedRunRequest.placement.fence` (`composed-run.ts:99–101`; the tests' constant, `composed-support.ts:57`). It goes to the placement's handle (`run-parts.ts:102–124`), to `runCodingTools` (`run-tools.ts:157–175`), whose built-ins stamp it on each `ExecRequest` (`tools/src/files.ts:314`), and to `TestCommandDeps.fence` (`composed-run.ts:372, :499`). Recovery's stop names the lease's holder and the writer's fence (`gate.ts:1122`), filtered by both (`macos/fence.ts:183–189`). So no takeover's stop reaches a composed run's commands today.
     - **The fix in `sdk`.** The run's generation is resolved from the ledger at the writer's hand-over:
       - on a fresh run, the lease's holder through `RunLedger.open()` (`ledger.ts:1722–1737`; `OpenRun.holder`, :263–268) and the writer's fence;
       - on a resume, `{ holder: holder.instance, generation: fence }` of the `ledger.run.resumed` record at the taken-over writer's head as the `effects` factory receives it, before `recover` appends (`effects/src/resume.ts:632, :684`), since the factory's seams carry no `resumed` body. So recovery's own commands run at the taker's generation.

       The run's command handle stamps it on every request, as it stamps the authorization, and `runCodingTools` and the test command take the same value. The ADR states how each reads it before its first use.
     - **The request's fence is removed** (the coordinator's ruling 4 for T94f, point 2). A caller-given fence that names no lease holder is a dead input once the generation comes from the ledger.
       - Removing it sizes `sdk` `signature-changed`, a pre-1.0 major (0.4.0 to 0.5.0), which the coordinator approved. It is the same `sdk` move as deliverable 2's.
       - **The landed `src` cases it touches.** The member itself (`composed-run.ts:99–101`), which is public through `ComposedRunRequest` (`src/index.ts:66`; `api/index.api.json` regenerates). Then its four readers, none of them exported:
         - `placementHandle` over the request's placement (`composed-run.ts:323`; `run-parts.ts:102–124`);
         - the validator's early binding (`composed-run.ts:372`);
         - `runCodingTools` (:411–414; `run-tools.ts:157–175`);
         - the test command at `opened` (:499).
       - **The landed tests it touches.** Only `requestOf`'s placement (`composed-support.ts:392`). Through it, the `composed-admission`, `composed-broker`, `composed-run` and `composed-tools` tests and `runScripted` (:586–611), which T94d's real-backend harness imports, build their requests. So `tooling/test/sdk-composed-macos.test.mjs` takes no edit.
       - **The tests it leaves.** The constant (:57) stays for `composed-tools.test.ts:89, :107`, which pass it to `tools`' own `codingTools`. The fixture provider (:181–184, :226–233) hands out the fence the composition passes, now the ledger's.
       - Its size is in deliverable 11's list.
     - **The `sandbox` change.** `sandbox`'s macOS `resume` re-stores the placement at a later generation, and refuses an earlier one `stale_fence`, red first, with no signature change. Today `attach` hands out the passed reference's fence (`sandbox.ts:613`), but the backend serves the stored reference (`backend.ts:869–887`), and both `stale_fence` (:427–435) and the registry's `starting` rows (:499–504, :557–562) use the stored fence. No `sdk`-only form exists: re-placing through `handle` mints a new provider id, which moves `materializationKey` (`materialize.ts:113–119`).
   - **A fresh run's lease** (D-T78-4). The kernel releases only a resumed run's lease (`kernel.ts:2678–2683`).
     - A recorded and an unrecorded driver stop give the same exit (`kernel.ts:2415–2431`). So the composition reads the run's head, and only a committed `ledger.run.suspended` naming the stop releases the writer's lease (`ledger.ts:194–195`), as T93b's test does by hand (`kernel-resume.test.mjs:175`).
     - It never releases after an unrecorded stop or `superseded`.
   - **The completion gate on a takeover** (D-T87a-6, D-T89-5, D-T94c-1). The resumed run's completion factory is T93a's pairing over the run's ledger reader and the run's clock, as T94c binds it (ADR-301 decision 10). So the resumed gate reads its rounds and its deadline back from the store, and the takeover carries `verify`'s producer.
   - **The fence record read back** (D-T61-4's read-back clause). Recovery's stop record commits through the taken-over writer, and `recover` reads it back (`gate.ts:1139–1147`).
   - **The checkpoint case** (REQ-POS-208; ADR-260 decision 6). `checkpointFindings` (`packages/kernel/test/resume-support.ts:186–208`) runs over the composed run's record, loaded as T90's census loads the kernel's test module (ADR-287). The ADR names how.
   - **The tests,** over the real SQLite store under a per-test temporary root, T94a's sidecar and T94c's to T94e's bindings.
     - **The setup.** In `sdk`'s suite, the sandbox is T94c's listed stand-in over the real core (ADR-301 decision 12). Each resume is by a fresh composition over the same store, so nothing in memory carries over (REQ-RUN-400).
     - **Model calls** go through T94e's scripted exchanges under the run's own route base (ADR-305 decision 12; `composed-support.ts:61`, `:276–284`), never across the broker, so none needs T94m's lease gate (ADR-305 decision 14).
     - **The cases:**
       - **A stop and its resume.** A run evicted mid-step records its stop, and the composition releases its lease. A resume takes it over with `reason: "released"` and the code identity `equal`, re-enters the step and completes `{ required: true, status: "passed" }`. A run whose stop was not recorded keeps its lease.
       - **The hand-over.** The resumed run's first model call carries the restart's minted base (`sent`). Reading the handle before the hand-over throws, as on a fresh run (ADR-305 decision 11).
       - **A refused hand-over** (ruling 4, point 5). A run suspended after its header by ADR-305 decision 10's refusal (a grant that binds no route, `secret_unbound`) is resumed by a fresh composition, and the refusal recurs at the hand-over. The resume answers it typed, and the lease is released. The run has no terminal record, and its `ledger.run.resumed` stands.
       - **The producers.** After the takeover, every `verify.*` verdict carries `tests-pass`'s instance, and the test command's records are under `effects`.
       - **A crash.** A run whose holder is gone, with no stop recorded, resumes with `ledger.run.suspended { driverStop: "crashed", reconstructed: true }` after the takeover.
       - **Re-dispatch.** A permitted, never-dispatched effect is re-dispatched through the revalidator under current authority, and a grant revoked meanwhile denies it. A repeat with no recorded stop evidence is denied `revalidation-failed`, `stop_evidence_unrecorded` (D-T63-3).
       - **The read-back.** Over the stand-in fence, a stop's `sandbox.fence.applied` commits through the taken-over writer and `recover` reads it back. An uncommitted one reads `stop_evidence_unrecorded`.
       - **The holder generation.** A fresh run's commands carry the lease's generation, and a resumed run's the taker's. A command at the superseded generation is refused `stale_fence`, with no process.
       - **D-T94c-1** (a leaf case of the worker's plan-check cut; Notes, "Size"). A run taken over during its test command has the command recovered as in doubt. The resumed gate holds the attempt, and the turn closes `awaiting_input` with nothing committed after the hold. The gate reads its rounds and its deadline back from the store. The mutants, the gate's `clock` not the run's and its `history` unbound, each fail.
       - **A changed definition** (ruling 4, point 3). A definition changed between start and resume is refused `resume_code_mismatch` before the takeover. The store's head is unchanged, and no lease is taken.
       - **The workspace.** It is served, not materialised again. An open materialisation reads `recovery_required` until recovery settles it.
       - **Probes.** A resumed `any` run with no probe report is refused at its first command-path call.
       - **The checkpoint case** passes over the composition. A mutant plane that runs before its intent fails it.
     - **The mutants:**
       - producers appended after `KERNEL_PRODUCERS` fail the verdict case;
       - a lease left held fails the `released` case;
       - a gate with no revalidator fails the re-dispatch case;
       - an attach at the recorded generation fails the superseded case;
       - a hand-over that skips the route fails the minted-base case;
       - a port that passes `onRefusal: "close"` fails the changed-definition case, and a refused hand-over that keeps the lease fails its case.
     - **In `sandbox`'s own suite,** red first: the macOS backend's `resume` at a later generation re-stores the placement and registers new commands under it. One at an earlier generation is refused `stale_fence`. These tests of the taker's generation stay here (ruling 2, point 1; ruling 4, point 1).

   (REQ-DX-110)
4. **The resume gate and the start-up sweep** (D-T84-5's gate; REQ-PLAT-315).
   - **Before every resume.** The composition asks `createGenerationGate(ledger)` (`retention.ts:377`) at `moment: "resume"`, with the run's committed head (:404–), before `Kernel.resume` and `Kernel.unpark`, so before T41's `Resumer.resume` inside them. A refusal appends nothing, and the resume returns it typed.
   - **The sweep.** The composition's start-up sweep is `createSweeper` (`sweep.ts:81`) over the scope's ledger, with that gate as its `gate` and deliverable 3's resume as its `resume` (:49–57), mapping the kernel's exit to the sweep's outcome. T94h runs it at the engine's start (REQ-PLAT-315; Out of scope).
   - **The tests:**
     - a run past its retention is refused `retention_expired`, and a run in an erasure-held scope `erasure_hold`, each with nothing appended;
     - the sweep skips a refused run as `gate_refused`, advances an eligible one to its terminal, and skips a parked run's lineage (CELL-02c's fixture half, T103);
     - a mutant resume that skips the gate fails the refusal case.
5. **The resume clauses T94d and T94e left here** (ruling 3, points 3 and 4). Each takes the ADR its source names.
   - **The re-executed edit** (D-T69-5's clause; a leaf case of the worker's plan-check cut, Notes, "Size").
     - Recovery's `execute` for a dispatched, unsettled built-in edit runs the built-in with the permit and the marker's recorded digest pair, which T94d's adapter passes as the dispatch precondition (ADR-302 decision 3; the marker at `effects.effect.dispatched` revision 2, decision 4). So a file already at its post-image reports `alreadyApplied` (`tools/src/files.ts:7–8, :180`).
     - The test kills a run between the edit's write and its settle. The resume settles it once with `alreadyApplied: true`, and a mutant that presents no precondition fails.
   - **The durable spill handle** (D-T69-5; ADR-304 decision 8 and its Consequences). A spilled handle is durable through `effects.effect.settled` revision 2, and the resume's `HANDLE_TABLE` refolds it. The test spills once, stops, resumes and spills again: the handle table holds `out:1` after the resume, and the second spill binds `out:2`. The port's `views.transcript` folds the run's committed messages, and a port that passes no `projections` fails both (ruling 3, point 4).
   - **The journal's takeover** (D-T36-6's takeover clause; ADR-305 decision 1).
     - The resumed run's journal is `createLedgerJournal` with `history` (`budget/src/journal.ts:203`), the accounting stream's committed records, read through the ledger's stream reader, on the stream ADR-305 decision 1 names (`acct-<run id>`).
     - Its sink is `accountingSink` with `start` at the takeover's last record of that stream (`run-budget.ts:110–131`).
     - `runBudget` takes both, so the resume reads them before `Kernel.resume`: the journal folds its history at construction (`budget/src/journal.ts:202–203`), and the gate's `reservations` hold is the meter's during `recover`. The meter is reopened over them, and the account is never funded again; the ADR states what the hand-over's `open` (`run-budget.ts:182–194`) does on an account already open.
     - The test: after a resume, the next reservation commits at the stream's head, and the account's balance continues. A journal built without the history, or a sink at the empty head, fails the case.
   - **The completed calls' usage** (D-T77a-1's resume clause; REQ-KRN-136). `ResumeBinding.usage` reads a completed call's usage artifact (`model/src/records.ts:246–267`) through the store. A call it cannot read is charged at its bound (`kernel/src/resume.ts:76–77`). The tests:
     - a run killed after `model.call.completed` and before its consumption is charged that usage, with no release;
     - one killed between its reservation and its response gets one `budget.reservation.released` at its bound, `estimated`, before the next model call.
   - **The broker's restart** (D-T59-5's restart on resume; ADR-305 decision 13).
     - At the hand-over, the resumed run reconnects the one sidecar's broker through `connectRunBroker`, one run at a time (ADR-297 decision 3). It passes `BrokerClientDeps.appended` (`egress/src/client.ts:170`), the last counter its committed egress records name, and `BrokerStart.restarts` (:221), counted from the record.
     - The model placement's `load`, `bind` and `mint` are repeated, and the model route is rebuilt.
     - The restart repeats none of T94e's moved items. The credential handle's admission and the fingerprint refusal are T94n's (ADR-305 decision 14).
     - The test kills a run while the broker holds a batch the ledger has not appended. The resume records `egress.journal.gap` first (:351–361), then the model placement's records. A fresh broker module starts its counter at `BrokerStart.counter` (`egress/src/broker.ts:815`; ADR-297 decision 3), so the gap shows only if that start passes the lost batch: the ADR states the counter the restart passes and why. If no `sdk` form records the gap, the stop rule fires.
   - **Revision 2 on a resumed run** (T94e's routing). The ADR states whether the restart's `bind` records `secrets.bindings.bound` revision 2 again, and a test holds that reading.
6. **The fence case on real `sandbox-exec`. Moved to T94n** (D-T61-4's real-backend proof; ruling 0, point 6's real case; ADR-299's Consequences; REQ-RUN-333). The coordinator's ruling 4 for T94f, point 1, takes it to T94n, the shared overflow. The text below is kept as T94n takes it; this ticket builds none of it. The `sandbox` change and its tests of the taker's generation, and the `sdk` suite's generation and read-back cases, stay in deliverable 3 (ruling 2, point 1).
   - The case is in `tooling/test/`, in T89a's pattern, over T94d's real-backend harness (`sdk-composed-macos.test.mjs`; ADR-303 decision 4):
     - **The first takeover.** A fresh composed run's long command is running when its holder stops without recording: its lease lapses under an injected clock, or the host reports the holder dead.
       - A fresh composition over the same store and the same backend state root takes the run over. The fence registry is durable, and a takeover in another process reads it (`macos/fence.ts:1–19`).
       - Recovery's fence stops the previous generation's process group. Its record commits through the taken-over writer, and `recover` reads it back, so the stop is confirmed with at least one group stopped.
       - The in-doubt command is then recovered by its class's plan.
     - **The second takeover.** The resumed run starts a command under the taker's generation and is taken over again. The second fence reaches that command.
   - No process outlives the case, and teardown signals only the groups the registry recorded.
7. **Strong verification: moved to T94j** by the coordinator's ruling 2 for T94f, point 1 (`docs/planning/work/_coordinator/2026-11-30-T94f-ruling-2.txt`, SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a`), with AC7.
   - It is D-T89a-4's T94 half: strong verification's `protection` and `capture` over the subject's and the oracle's admissions, which ruling 0 for T94d (point 3) had sent here.
   - D-T89a-4 takes a dated note at this insert's commit, and T100's fixture note follows it to T94j.
8. **Moved out by the coordinator's rulings 0 to 4 for T94f.** Each item is cited from its row, and its seam is this ticket's.
   - **To T94j** (ruling 0, point 2), with the decider, `mint`, `revoke`, the reflection revocation and the egress ask:
     - D-T55-6's `requirements`, the decide-time ask's record, and `AuthorityDecisions.approved` in stages B and C;
     - D-T57-5 and D-T58-5;
     - D-T62-4's other deps (`issuance`, `uncertainty`, `enforcement`, `wake`, `mediator.approver` to stages B and C) and `createPolicyAuthoring`;
     - D-T63-3's `resumeApprovals`, with `resume-invalidated` on an unattended resume;
     - D-T65-5's approval waits and timer (ruling 1, point 3);
     - D-T79-8's and D-T79-6's answer case;
     - D-T89a-4's T94 half (ruling 2, point 1; deliverable 7).

     The approval plane fails closed meanwhile. With no approval waits bound, the kernel denies an ask (`kernel.ts:1844–1846`).
   - **To T94h** (ruling 0, point 4; ruling 1, point 3):
     - D-T63-3's recovery operations, through deliverable 2's builder;
     - D-T65-5's input port, without which `send` and `cancel` are refused `seam_missing` (`kernel.ts:2490–2493, :2584–2590`);
     - D-T79-8's approval methods and D-T79-6's credential over an empty listing;
     - running deliverable 4's sweep at the engine's start.
   - **To T94n:**
     - deliverable 6, the fence case on real `sandbox-exec` with its second takeover (ruling 4, point 1);
     - if this ticket's plan check takes it, the worker's plan-check cut: the leaf cases D-T94c-1 and D-T69-5's re-executed edit (ruling 4, point 1; Notes, "Size").
9. **What this leaves for T94j** (the coordinator's ruling 0 for T94e, point 1, and ruling 0 for T94f, point 2). The ADR names each seam:
   - **The decision context.** Deliverable 2's provider is the context the egress decider takes (`EgressDeciderDeps.context`, `egress/src/client.ts:84`, called with no effect). The ADR states the provider's form for that call.
   - **The broker's restart on resume.** Deliverable 5's reconnection through `connectRunBroker` is the call T94j's decider, `mint` and `revoke` join. So they are bound again at a resumed run's restart. The lease gate's re-binding is T94m's, over the same call.
   - **The approval flows' seams:**
     - deliverable 2's mediator and revalidator builder;
     - `ResumeBinding.approvals`, which T94j binds;
     - the reopened table, registered for `tableOf`;
     - `KernelDeps.approvals` and the point's `requirements`.
10. **Host safety** (START's rules).
    - **No network and no model call.** The model route is T94b's over T94e's scripted exchanges, with placeholder headers. Every test file, and every child a test forks that dials, loads a no-network guard first, `sdk`'s where it has one.
    - **Fake credentials only** (`fakeCredential`, T3's convention).
    - **No real home, environment or policy files.** Every root, home, policy file, git configuration, store and backend state root is under a per-test temporary root, removed after. Git runs with its own HOME and `GIT_CONFIG_GLOBAL=/dev/null`. No test passes Node's own environment object.
    - **Children.** A child is killed only by the test that started it, by its pid or the process groups the fence registry recorded. A fence stop in a test is that case: the test starts the command, and the fence it drives stops only that command's group.
    - **No `tooling/test/` case on the real backend.** Deliverable 6 is T94n's. The `sdk` suite's fence and generation cases run over T94c's stand-in. `sandbox`'s new cases run in that suite's macOS pattern (`packages/sandbox/test/macos/support.ts`, `fence.test.ts`), where every group a test starts is its own and teardown asserts each gone.
    - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules. Its `homedir()` mutant still fails it.
11. **The seam, and the stop rule.**
    - **This ticket adds:** deliverables 1 to 5, with their tests and two ADRs (AC12). Deliverable 6 is T94n's (ruling 4, point 1).
    - **It changes only these, each as its deliverable states:**
      - in `contracts`, the `authority.grants.bound` revision, its new export, and their regenerated outputs and version, a patch of 0.35 (deliverable 1);
      - `tooling/registry/kind-fields.json`, the kind's entry at versions `[1, 2]`, with its bound and structural positions. `tooling/test/kind-fields.test.mjs`'s case for the kind (:310–332) reads the v4@1 body only, so it may take the revision beside it, and nothing else under `tooling/test/` changes;
      - in `authority`, `admit`'s record of the set and the reopen export, their tests, and the regenerated outputs and version, as the gate sizes them;
      - in `sandbox`, the macOS backend's `resume`, its tests and version (deliverable 3);
      - `sdk`'s `src/defaults/` and its tests, the landed composition among them, with `sdk`'s version a pre-1.0 major, 0.4.0 to 0.5.0, which the coordinator approved (ruling 4, point 2):
        - `startOver`'s builder, and the seams deliverable 2 replaces;
        - the generation's source;
        - the removal of `ComposedRunRequest.placement.fence` and its four readers, about 5 `src` lines and 5 test lines (deliverable 3 names each case), with `api/index.api.json` regenerated.
    - **It changes none of these:**
      - any export, value or test assertion ADR-296 to ADR-305 name, beyond this ticket's exports in T94's form, the seams it replaces, `ComposedRunRequest.placement.fence` with its readers (ruling 4, point 2), and the bound record's revision;
      - any `src` under `ledger`, `effects`, `kernel`, `budget`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `verify`, `context`, `compose`, `deployment`, `strategies`, `instructions` or `testkit`;
      - any `contracts` peer range, T93's or T93a's data, or any plan digest;
      - `sdk`'s dependencies, `package-graph.csv` or `pnpm-lock.yaml`, except `sdk`'s `authority` peer range following the gate's size of `authority` (AC13);
      - `packages/sdk/README.md` (T94n's).
    - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases:
      - the reference agent's measured grant set does not fit one store record with headroom under a C0 cap, or the record holds only in a breaking form;
      - the takeover's producer order needs a `kernel` change;
      - the writer's hand-over, or any seam it rebinds, needs a `kernel` change or a change to the part that owns it;
      - the run's generation needs more than the macOS backend's `resume` and `sdk`;
      - `attach` cannot serve the materialised workspace;
      - the fence's record cannot be committed through the taken-over writer;
      - the recompiled plan's digest does not reach T41's code check, so a changed definition is not refused before the takeover;
      - the usage artifact cannot be read without a `model` change;
      - the broker cannot reconnect with `appended` without a change to `egress` or the sidecar entry;
      - a landed name is missing, or behaves otherwise than its ADR states.
12. **Records.**
    - Two ADRs (AC12).
    - **The deferral rows** (AC11):
      - **Flipped DONE** under the date rule, or carrying their met-not-flipped notes:
        - D-T56-5 (its last clauses), D-T48-3, D-T87a-6, D-T89-5 and D-T94c-1;
        - D-T90a-2, and D-T77a-1 (ADR-305 decisions 4 and 5 met its fraction and funding).

        Each is flipped only when every earlier clause has landed, as its dated notes record. If the worker's plan-check cut is taken (Notes, "Size"), D-T94c-1 takes a dated note naming T94n instead, and stays OPEN.
      - **Dated notes,** each row staying OPEN for the clauses another insert holds:
        - D-T78-4: approvals at resume, T94j; the message projection's refold, T94g, by D-T66-5; the tools plane's executor on `Permit.effects`, T94d's (ADR-302 decision 1);
        - D-T84-5: the restore ports and `authorize`, T94l; the handlers' and the sweep's engine clauses, T94h;
        - D-T55-6: its approval clauses, T94j;
        - D-T63-3: `resumeApprovals`, T94j; the recovery operations, T94h; its compensation routing, marked for REC.2;
        - D-T62-4: its other deps and authoring, T94j;
        - D-T61-4: its read-back over the real store met here; its real-backend case, T94n (ruling 4, point 1);
        - D-T69-5: its later request, T94g; and its re-executed edit, T94n, if the plan-check cut is taken;
        - D-T36-6: the joint-commit reading stays REC.2's (D-T94e-1);
        - D-T59-5: the decider, `mint` and `revoke`, T94j; the lease gate, T94m; the credential handle and the REQ-SEC-521 check, T94n; `BROKER_CASES`, T97;
        - D-T94-1.

      No row is deleted.
    - **The rows it opens:** one kind-D row for REC.2 holding the ADRs' readings:
      - the probe reports' source;
      - revision 2 on a resumed run;
      - REQ-RUN-400's "admit" and re-validation;
      - the grant set's C0 cap;
      - a run refused again at its hand-over: the lease released and the run left open, its takeover recorded, beside D-T94e-1's reading 5 (ruling 4, point 5);
      - the plan store's reading against ADR-301 decision 2, held by T41's code check before the takeover (ruling 4, point 3);
      - D-T63-3's compensation routing.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the ticket that closes it, the split's last insert, T94n.
    - **The move.** The run ledger and the PR body record it. These items came here by:
      - the coordinator's ruling 1 for T94 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`);
      - its rulings for T94c, T94d and T94e (§ Load);
      - its rulings 0 to 4 for T94f.

## Out of scope

- **Everything T94 to T94e hold** (ADR-296 to ADR-305): the surface, the sidecar and policy reader, the assembly and host port, the composed start, the tools plane and decision point, spend and the broker at admission.
- **T94g (95g), context and instructions:** D-T78-4's message projection, refolded after a resume (D-T66-5; ruling 0, point 5); D-T69-5's later request.
- **T94h (95h), the engine:**
  - the engine's `runs/resume` and `runs/unpark` handlers (ADR-261), calling deliverable 3's resume;
  - the start-up sweep at the engine's start;
  - D-T63-3's recovery operations (ruling 0, point 4), and D-T65-5's input port (ruling 1, point 3);
  - D-T79-8's approval methods and D-T79-6's credential over an empty listing.
- **T94i (95i):** eval, S0 and the census. REQ-DX-330 closes whole there.
- **T94j (95j):** the broker's decider, `mint` at a tool placement's dispatch and `revoke` at its settle, the reflection revocation, the approval flows and the egress ask, with D-T89a-4, over deliverable 9's seams.
- **T94k (95k):** skills, MCP and trust, with `{ part: "trust" }` (D-T80-5), which deliverable 3's producers carry.
- **T94l (95l):** content release and governance, with D-T84-5's restore ports and `authorize`.
- **T94m (95m):** the lease gate and the custody facts. Until it lands, a model request through the broker fails closed `budget_unavailable` (ADR-305 decision 14).
- **T94n (95n), the split's last insert and the shared overflow:**
  - the docs page and T94d's real cells;
  - T94e's moved items: the credential handle, the composed REQ-SEC-521 check, the fingerprint refusal, the validator's budget and the preview's durable home;
  - deliverable 6, the fence case on real `sandbox-exec` with its second takeover (ruling 4, point 1);
  - the worker's plan-check cut, if taken: D-T94c-1 and D-T69-5's re-executed edit;
  - the closes of REQ-DX-110, with its LV-01 leg row, and of D-T94-1.
- **Earlier parts:**
  - the resumer (T41), recovery (T39, T40), the waits and the sweep (T42), the generation gate (T84);
  - the grant table and admission (T30, T49), the decision point and presets (T55, T56);
  - the approval stages, the mediator and the revalidator (T57, T58, T62, T63);
  - the kernel's resume (T78), the macOS backend and its fence (T61).
- **The live closures:** LV-02 (T103, then T121), whose composed resume, fence read-back and start-up sweep run over this ticket; LV-01 (T101); LV-04 (T115).

## Acceptance criteria

- [ ] AC1 — The grant set and the resumed authority (deliverable 1).
  - The reference agent's set was measured first, red first, and fits one store record with headroom under the cap.
  - Every composed run's `authority.grants.bound` is the revision and carries its set within its stated bound. A set past the cap is refused before it records.
  - The reopened set's digest equals `grantSetDigest`, with the admitted ids, and the reopen appends nothing.
  - A changed policy file leaves the reopened set unchanged, and the re-reading mutant fails. A revoked grant stays revoked.
  - A pre-revision run is refused `schema_version_unsupported`, with nothing appended and no takeover.
  - `contracts` moves a patch of 0.35 with every peer range unchanged, and `registry:check` and `schemas:check` read no drift.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The decision contexts, the mediator and the revalidator (deliverable 2).
  - Decisions carry `mediationContext`'s values for the run's mediation, and an unattended run's would-be ask is decided `deny`.
  - A re-validation decides under a current context, and the reuse mutant fails.
  - An over-long wait is refused with nothing recorded, and the coding run's residual is surfaced.
  - A fresh run's gate carries the builder's revalidator, and only its mediator holds the writer for stage A.
  - `ComposedRunSeams`' `decisions` context and `validationContext` stand-ins are gone.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The takeover and the hand-over (deliverable 3).
  - **A stop and its resume.** Over SQLite, by a fresh composition each time, an evicted run's lease is released, and the run resumes through T41's resumer with `reason: "released"` and an equal code identity. It completes, its verification passed. An unrecorded stop keeps the lease, and a crashed run's stop is reconstructed after the takeover.
  - **The hand-over.** The resumed run's first model call carries the restart's minted base, and reading the handle before the hand-over throws. A run whose refusal after its header recurs at the hand-over is refused typed, with its lease released and the run left open.
  - **Producers and re-dispatch.** After the takeover, the verdicts carry `tests-pass`'s instance. A re-dispatch goes through the revalidator, and a revoked grant or an unfenced repeat is denied.
  - **The fence and the generation.** A stop record committed through the taken-over writer is read back. Every command carries the run's own generation, read from the ledger, the taker's after a takeover, and a superseded one is refused with no process, in `sdk`'s suite and in `sandbox`'s. `ComposedRunRequest` has no `placement.fence`.
  - **D-T94c-1.** A held test command closes the turn `awaiting_input` with nothing committed after it, and the `clock` and `history` mutants fail.
  - **The rest.** A definition changed between start and resume is refused `resume_code_mismatch` before the takeover, with the head unchanged and no lease taken, and the `onRefusal` mutant fails. The workspace is served, not re-materialised, and a resumed `any` run with no probe fails closed. The checkpoint case passes over the composition, and each mutant fails its case.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The gate and the sweep (deliverable 4). A run the gate refuses is refused typed, with nothing appended. The sweep skips it, advances an eligible run and skips a parked lineage. The skipping mutant fails. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The resume clauses (deliverable 5).
  - A re-executed edit settles once with `alreadyApplied`, and a spilled handle is refolded, so the next spill binds `out:2`.
  - The resumed journal continues the account from its history and its start head.
  - A completed call is charged its recorded usage, and a cut-off one is released at its bound.
  - The broker's restart records `egress.journal.gap` before its next record and repeats the model placement's `load` and `mint`.
  - Revision 2's reading on a resumed run is tested.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The fence case (deliverable 6). **Moved to T94n** by the coordinator's ruling 4 for T94f, point 1; kept as T94n takes it, and not this ticket's to meet. On real `sandbox-exec`:
  - a takeover's fence stops the previous generation's command, records `sandbox.fence.applied` through the taken-over writer, and is read back as proof;
  - a second takeover's fence reaches the resumed run's command;
  - no process outlives the case.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Moved to T94j, by the coordinator's ruling 2 for T94f (deliverable 7). *(agentic · layer: engineered)*
- [ ] AC8 — Moved to T94j, T94h and T94n (deliverables 6 and 8). The PR body names each moved item with its ruling. The approval plane fails closed: an ask on a composed run is denied, never suspended. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Host safety (deliverable 10).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every dialling child loads the no-network guard, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC10 — The seam (deliverable 11).
  - A `git diff` against T94e's close shows changes only where deliverable 11 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` finding.
  - T93's, T93a's and T94's to T94e's tests pass unchanged, except the export lists they hold, the seams deliverable 2 replaces, the generation's source with `requestOf`'s placement, and the bound record's revision. No file under `tooling/test/` changes but `kind-fields.test.mjs`'s case for the kind. krn-224's `sdk` reading is still pending.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC11 — The records (deliverable 12).
  - The rows deliverable 12 names are flipped DONE under the date rule, or carry their met-not-flipped notes.
  - The noted rows each take a dated note naming the clause met here and the rest's insert, and stay OPEN.
  - The REC.2 row is opened.
  - The PR and the run ledger record the move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC12 — Two ADRs, the next free numbers after ADR-305, re-confirmed at the worker's run.
  - **The grant set on the record and the resumed run's authority.** It amends ADR-133, ADR-186 and ADR-204. It records:
    - the gap and the strict reading of REQ-RUN-400;
    - the measurement;
    - the two forms of the record, weighed with their semver verdicts;
    - the revision's members, its bound, its cap and its structural positions;
    - the header's move, with `currentRevision`'s reading;
    - the reopen export, what it refuses, and the pre-revision refusal;
    - REQ-RUN-400's "admit" and re-validation readings;
    - form (b)'s rejection.
  - **The composed run's resume.** It amends ADR-301 decisions 2 and 10 and ADR-302 decision 3. It records:
    - the resume function and the builder it shares with `startComposedRun`;
    - the resumer's port, its deps and projections, and the producers' order with its source;
    - the gate over the taken-over writer;
    - the writer's hand-over, with every seam it rebinds, `opened`'s and the `createRun` wrap's;
    - the hand-over's seam: the composition's resumer port, which the kernel awaits before its loop (`kernel.ts:2652–2656`), so no `kernel` change, under the `kernel` stop rule (ruling 4, point 4);
    - a run refused again at its hand-over: its lease released and the run left open with its takeover recorded, marked for REC.2 beside D-T94e-1's reading 5 (ruling 4, point 5);
    - the resume's path to `RunAuthority`;
    - the mediator and revalidator builder, and the seams deliverable 2 replaces;
    - `recovery`'s placements, context and action table, with `probe` and `compensation` absent;
    - the probes' source;
    - the resumed placement, the run's generation, its source, and the `sandbox` change;
    - the removal of `ComposedRunRequest.placement.fence`, with the `sdk` major (ruling 4, point 2);
    - the lease rule;
    - the checkpoint case's loader;
    - the decision contexts' sources, the `hitl` binding and where the residual is surfaced;
    - the gate and the sweep;
    - the resume clauses, with revision 2's reading;
    - the plan store's reading against ADR-301 decision 2, with T41's code check that refuses a changed plan before the takeover (ruling 4, point 3);
    - deliverable 6's move to T94n, and the plan-check cut if the worker takes it (ruling 4, point 1);
    - deliverable 9's seams.
  - Each notes that its items land here by the rulings deliverable 12 names. Each point where the spec, R4, S3 or S2 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC13 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` pending;
  - `pnpm api` drift and semver: `contracts`, `authority`, `sandbox` and `sdk`, as the gate sizes them, each dependent peer range following. `sdk` moves 0.4.0 to 0.5.0 (ruling 4, point 2). A `contracts` size other than a patch is the stop rule's;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed run's resume, the grant set on the record and the resumed run's authority, the decision contexts, and the resume clauses, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and the split's last insert, T94n, closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part:
  - the grant set's record in `contracts` and `authority`, and the reopen in `authority`;
  - the takeover in `effects/replay`;
  - the gate and the sweep in `ledger`;
  - the placement's reattachment at the taker's generation in `sandbox`;
- **enforced safety by default**:
  - no recovery before the previous holder's compute is fenced with a committed record;
  - every command runs under its run's own generation, so a later fence reaches it;
  - a resume the gate refuses appends nothing;
  - a resumed `any` run with no probe report runs no command;
  - no resumed decision reuses a recorded permit or the original context, or rebuilds the grant set from outside the ledger;
- **one ledger identity**: a resume rebuilds the run from its store alone, grant set included. The taken-over writer is the run's only writer, and its producers are the header's;
- **secrets**: fake credentials only; no value logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01, LV-02 or LV-04 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes and schema ids exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two (AC12). Their consumers are:
  - T94g, whose message projection is refolded after a resume (D-T66-5);
  - T94h, whose engine handlers call the resume, which runs the sweep at the engine's start, and whose recovery operations use the builder;
  - T94j, over deliverable 9's seams; T94k, whose `{ part: "trust" }` the resume carries; T94m, whose lease gate the restart re-binds;
  - T94n, whose fence case on real `sandbox-exec` (deliverable 6) runs over the resume, the run's generation and the `sandbox` change;
  - T95, whose resume and unpark flows run over it; T103, whose LV-02 legs run over it;
  - REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8);
  - SD-061 (T25); SD-072 (T39); SD-073, SD-079 (T41); SD-074 (T42); SD-092 (T48);
  - SD-108 (T30); SD-112, SD-113 (T49); SD-114 (T55); SD-116 (T56); SD-117 (T57); SD-118 (T58); SD-119 (T62); SD-120 (T63);
  - SD-129, SD-130 (T65); SD-125 (T84); SD-097 (T61);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182, SD-200 (T94a).
- **Kit:** none. `sdk` is a composition, and its census and S0 are T94i's.
- **The requirement index** (form A, as T94a to T94e use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp.** Each is owned by a landed ticket, and its legs are that ticket's rows:
  - REQ-RUN-400 and REQ-RUN-401 (T41); REQ-RUN-333 (T39); REQ-POS-801 (T23); REQ-ARCH-209 (T9);
  - REQ-KRN-131, REQ-POS-107 and REQ-POS-208 (T78); REQ-KRN-136 (T77a); REQ-SEC-221 (T63); REQ-SEC-605 and REQ-SEC-607 (T56);
  - REQ-PLAT-315 and REQ-RUN-624 (T42); REQ-SEC-200 and REQ-SEC-201 (T30).

  This ticket makes their composed bindings, so its PR names each one. Stamping them would add `reqindex` warnings naming tickets that already landed.
- **Points left to the worker, each recorded in an ADR:**
  - the record's members, its cap and its bound;
  - the reopen's name and refusal codes;
  - the resume function's name and the shared builder's shape;
  - how `sdk` obtains the producers' order;
  - the builder's name and the action table;
  - the probes' source, and the context members' sources;
  - where the residual is surfaced;
  - revision 2's reading.
- **Anchors to re-confirm at build time:** the code lines in § Load, at c533fba, against the tree the worker starts from, and the spec lines in § Load.
- **The drafter's five points, as the coordinator's ruling 4 for T94f settled them:**
  1. **The cut now.** The fence case on real `sandbox-exec`, with its second takeover (about 230), went to T94n, as deliverable 6 and AC6 record. The worker's plan-check cut is named below ("Size").
  2. **The request's fence.** `ComposedRunRequest.placement.fence` is removed, and the generation comes from the ledger. `sdk` moves 0.4.0 to 0.5.0, a pre-1.0 major the coordinator approved. Deliverable 3 names every landed case it touches, and deliverable 11 sizes it.
  3. **The plan store.** The reading that a resume reads no stored plan is accepted on one condition: a changed plan is refused typed before the takeover, appending nothing. T41's landed code check does this (deliverable 3, "The plan"), and a test holds it over the composition. The ADR records the reading against ADR-301 decision 2, and the REC.2 row takes it.
  4. **The hand-over's seam.** The composition's resumer port, which the kernel awaits before its loop (`kernel.ts:2652–2656`), is accepted. So there is no `kernel` change, and the ADR states it under the `kernel` stop rule. The only other awaited hook with the writer after the takeover is `ResumeBinding.approvals` (`kernel.ts:2701`), which is T94j's.
  5. **A run suspended after its header.** The reading is accepted. The resume repeats the admission steps at the hand-over. If the refusal recurs, the lease is released and the run stays open, with its takeover recorded. It is marked for REC.2 beside D-T94e-1's reading 5, with nothing designed past it, and a test holds the recurring refusal.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Git, where a test needs it, runs with its own HOME and `GIT_CONFIG_GLOBAL=/dev/null` (chain notes, T61).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
  - A body's revision is kept additive by a new export, registered last, with the old constant unchanged (ADR-302 decision 4; ADR-304 decisions 3, 6 and 9).
  - A definition-layer request scope's paths in a header body need structural positions, or a real store refuses the header (chain notes, T56a).
  - Tests run vitest with the build's `--testTimeout` (ADR-305 Consequences).
  - T41's watched finding: a Node v26 `tsc` that hangs at exit is recorded, killed by its own pid and reported, never passed by rerun (chain notes, T41).
- **Size.** This contract's drafter re-sized it at c533fba, after the coordinator's ruling 4 for T94f. Recent tickets ran far over their centres: T94c landed about 2,627 lines, and T94d about 3,250.
  - **By file, after ruling 4:**
    - `contracts`: the revision's source and its export about 45, `kind-fields.json` about 5, and the measuring and bound tests about 20, so about 70;
    - `authority`: `admit`'s record about 25, the reopen about 90, and their tests about 100, so about 215;
    - `sandbox`: the macOS `resume` about 15, and its tests about 45, so about 60;
    - `sdk` `src/defaults/`, about 615:
      - the resume function, the resumer's port and its projections about 170, and the builder refactored out of `startOver` about 70;
      - the hand-over about 95 (`opened`'s rebinding about 55, and the `createRun` wrap's broker, route, handle and account about 40);
      - the action table about 35, the resumed placement and the run's generation about 60, and the request's fence removed about 5 (point 2);
      - the contexts and the replaced seams about 50, the builder about 30, and the gate and the sweep about 30;
      - the resume clauses (the journal's history and start, the usage, the broker's `appended` and `restarts`) about 45, the lease rule about 15, and the pre-revision refusal about 10;
    - `sdk`'s tests, about 910:
      - the resume about 120, the hand-over about 40, re-dispatch about 60, the workspace about 35, probes about 20, the checkpoint case about 30, and the lease about 20;
      - the run's generation about 40, with `requestOf`'s placement about 5 (point 2); the read-back about 20; D-T94c-1 about 70;
      - the changed definition's head, lease and `onRefusal` mutant about 10 (point 3), and the recurring refusal at the hand-over about 35 (point 5);
      - the contexts about 70, the builder about 25, the gate and the sweep about 60;
      - the reopen through the composition about 50, and the resume clauses about 200, with the spill handle's refold;
    - `tooling/test/`: `kind-fields.test.mjs`'s case for the revision, if it needs one, about 10.

    That is about 1,880 (about 1,600 to 2,150), about 7% over the read budget of about 1,750. Ruling 4 took deliverable 6, about 230, to T94n. Points 2, 3 and 5 added about 65.
  - **The worker's plan-check cut** (ruling 4, point 1). If this ticket's own plan check sizes it raw over about 1,750, the leaf cases go to T94n: D-T94c-1 (about 70) and D-T69-5's re-executed edit (about 45), about 115. Nothing in T94g to T94m reads either. That would leave about 1,765. D-T94c-1's and D-T69-5's notes then name T94n (deliverable 12). The worker returns the per-deliverable breakdown, and the coordinator rules.
  - **T94n's load.** It is about 950 firm (the coordinator's ruling 0 for T94m), plus T94e's moved items (worker ruling 1 for T94e, cuts 1 and 2, about 210; ruling 3 for T94e, about 170), so about 1,330. The fence case brings it to about 1,560, firm by ruling 4, and the leaf cases would bring it to about 1,675.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750). The coordinator accepted its eight-way cut (T94 ruling 1).
  - T94c's ruling 0 re-lettered this slice, and the rulings for T94c to T94f routed its items.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-01: by the coordinator's worker ruling 1 for T94g of 2026-12-01 (`2026-12-01-T94g-worker-ruling-1.txt`, a gitignored work file, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`), where this contract gives T94g context and instructions (:40), the message projection's refold after a resume (:211, :490, :519, :692) or D-T69-5's later request (:496, :519), read T94g.1, the run-time insert at chain row 95g after T94g (`095g_T94g.1__context-plane-composition.md`). Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the decider, `mint`, `revoke`, the reflection revocation and the egress ask, and their re-binding at the broker's restart (:43, :420, :440, :498, :526), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). Where they give T94j strong verification, with D-T89a-4, deliverable 7, AC7 and T100's fixture note (:23, :39, :43, :210, :416, :418, :526, :586), read T94o, the split's last insert, chain row 95o, by the coordinator's ruling 2 for T94j.1 of 2026-12-02 (`2026-12-02-T94j.1-ruling-2.txt`, SHA256 `dee61d4b13ebef5214f59108fce1d7987747cf8f82f7f4f8db91545b1ade0789`), point 4. The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract gives T94k skills, MCP and trust, or D-T80-5's `{ part: "trust" }` producer that the resume carries (:44, :211, :290, :527, :694), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Where its note of 2026-12-01 gives T94k the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close (:768), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). Where its note of 2026-12-01 gives T94g.1 the instructions of "context and instructions" (:40, :766), read T94k (`095k_T94k__instruction-set.md`), by the coordinator's worker ruling 2 for T94g.1 of 2026-12-01 (`2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`), point 2: the instruction set and its rebind on a resume, in `buildRun`. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T82-4 whole, or D-T82-4 less its refresh clause, that clause is T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z): each MCP connection refreshed before each model request, the changed surface recorded before it with its `refresh_prefix` edit and install check, and each changed summary appended, never rewritten, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what the notes above give T94k.2, a skill script's execution (D-T81-5's script clause) goes to a later insert with an `authority` change, and the budget notice (D-T67-3's notice clause) to T94o (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), points 3 and 7. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, a gitignored work file, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`), point 5, where this contract or its notes give T94l D-T84-5's restore ports and `authorize` (:213, :491, :528), read T94m, the run-time insert at chain row 95m of `00_MANIFEST.md`, beside D-T50-4's custody facts. Content release and data governance otherwise stay T94l's (`095l_T94l__content-release-and-governance.md`). Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.

> Amended 2026-12-02: where this contract leaves T94m the lease gate's re-binding on the broker's restart (:440, :498, :694), it is T94n's, the run-time insert at chain row 95n of `00_MANIFEST.md`, by the coordinator's ruling 5 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-5.txt`, a gitignored work file, SHA256 `37f358dab0ad457b932fa8bd8d3b70727c26539b4ccc4635702a6289ff115569`), point 2, and its ruling 0 for the T94n split (`2026-12-02-T94n-split-ruling-0.txt`, SHA256 `b058d861126ff2f013dffa4a3823ea988bbf3b0257700165a2e52ef367d495a5`), point 1. T94m (`095m_T94m__lease-gate.md`) binds a fresh run's. Until T94n lands, a resumed run's broker is lease-gated afresh, and an earlier child's lease reservation stays open. Nothing else here changes.

> Amended 2026-12-03: where the note of 2026-12-02 above gives T94n the lease gate's re-binding on the broker's restart, read T94n.9 for its lease part (the earlier child's `lease-` reservations and `renew`), the T94n split's unit for budget's lease-module gates on the composed build, at chain row 95n of `00_MANIFEST.md`, by the coordinator's ruling 3 for T94n of 2026-12-03 (`2026-12-03-T94n-ruling-3.txt`, a gitignored work file, SHA256 `601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17`), point 1. Until T94n.9 lands, ADR-328 decision 9 stands. The resumed run's turn push and `interrupt` binding are T94n.1a's, directly after T94n.1, by the coordinator's ruling 4 for T94n of 2026-12-03 (`2026-12-03-T94n-ruling-4.txt`, a gitignored work file, SHA256 `94ff22de3db1bdd2a92142e8eb37a0c94647e287bfdb23c157da5108bb2cb136`), point 3, which revises ruling 3's point 2. Until it lands, ADR-331 decision 12 stands: a resumed run's refusals count under no turn, and its events interrupt nothing. Each refusal still refuses its own call.

> Amended 2026-12-04: where this contract gives T94n the leaf case D-T94c-1 by the worker's plan-check cut, which the coordinator's worker ruling 1 for T94f took as D-T94c-1's note of 2026-12-01 records (:367, :437, :488, :534, :759), read T94n.8, the T94n split's unit for strong verification, planned at chain row 95n of `00_MANIFEST.md`, with D-T89-5's takeover clause. The coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, a gitignored work file, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`), with its plan `plan-r2.md` § 3, gave it to T94n.2 (`095n_T94n.2__resumed-approvals-and-parked-runs.md`), and the coordinator's ruling 2 for T94n.2 of 2026-12-03 (`2026-12-03-T94n.2-ruling-2.txt`, SHA256 `aac5778ac1a33c11db49e359d6d1924f62b7f7bb862bfb6b29445149ea1d1c5e`), point 2, moved it on to T94n.8 before review. Nothing else here changes.

> Amended 2026-12-07: where this contract gives T94n deliverable 6 and AC6, the fence case on real `sandbox-exec` with its second takeover (:39, :408–415, :451, :454, :580–583), by the coordinator's ruling 4 for T94f, point 1, and where the coordinator's worker ruling 3 for T94f moved to T94n deliverable 3's stand-in read-back and unfenced repeat (:364–365; D-T94f-2), read T94n.3, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.2b (`095n_T94n.3__real-backend-containment.md`), by the coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, a gitignored work file, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`) with its plan `plan-r2.md` § 3, and the coordinator's ruling 2 for T94n of 2026-12-03 (`2026-12-03-T94n-ruling-2.txt`, SHA256 `fa9da71c0c8a91fa114196c0cb46cc4f209d7ba9c4f7463428de3b6b5f130096`), point 3. Nothing else here changes.

> Amended 2026-12-09: where the note of 2026-12-03 above (:784) gives T94n.9 the lease part of the lease gate's re-binding on the broker's restart (the earlier child's `lease-` reservations and `renew`), read T94n.9a for the reservations (`renew` stays as landed, answered once the kernel makes the resumed run's guard, ADR-335 decision 10), the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.9 (`095n_T94n.9a__resumed-lease-gate-and-held-runs.md`; see that manifest's `## Plan extensions` line of 2026-12-09T05:40:25Z), by the coordinator's ruling 1 for T94n.9 (`2026-12-07-T94n.9-ruling-1.txt`, a gitignored work file, SHA256 `adc80109bf8c43bbb5b21dfca7cb3b5b5d4ed3e3fca99e165c8203c87bb83104`), point 1. Until it lands, ADR-328 decision 9 stands. Nothing else here changes.
