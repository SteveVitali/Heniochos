# T94e — The composed run's spend and its secret bindings at admission: the guard's journal and funding, the bound and the tariff, the broker's admission-time deps, the additive record revisions and the credential handle

- **Sequence:** 95e of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d
- **Run:** `implement-spec spec=docs/tickets/095e_T94e__spend-and-secret-bindings.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the fifth of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1). Its ruling 0 for T94c cut T94c's routed scope in three, and gave this insert spend and secrets (point 1), with T94a's deliverable 4 and D-T32-5 whole (point 5). What came before:
- T94 kept the surface (ADR-296).
- T94a built the custody+broker sidecar and the policy-file reader (ADR-297, ADR-298).
- T94b assembled `LiveCoreComposition` (ADR-299).
- T94c started the composed run up to its command path (ADR-300, ADR-301; close 1eb1297).
- T94d bound the tools plane, the model client's per-run ports and the real decision point (ADR-302, ADR-303; close ea57d21).

The coordinator's ruling 0 for T94e cut the broker's run-time gates out of this ticket (point 1). By the later rulings' letters:
- T94j takes the decider, a tool placement's `mint` and `revoke`, and the reflection revocation;
- T94m takes the lease gate.

The coordinator's ruling 2 for T94g (point 1) and the coordinator's ruling 4 for T94d's worker (item 2) added two additive record revisions here. The coordinator's ruling 3 for T94e (point 1) moved two leaf checks on to T94n, the shared overflow: the credential handle and the composed REQ-SEC-521 check (deliverables 8 and 9, kept below as moved).

This ticket keeps everything bound before the run's first model call, and the two revisions:
- binds the run's meter and execution guard (D-T36-6, D-T77a-1): the ledger-backed accounting journal over the scope's SQLite store, the account's funding, the warn fraction, and the validator's budget admission;
- binds the request's admission bound and the tariff (`KernelDeps.bound`, `tariff`), so `default@1`'s enforced `cost_usd` holds with no live price;
- connects each run's broker over T94a's sidecar, one run at a time, and binds the broker client's admission-time deps (D-T59-5's bindings half, its admission clauses): `append`, `keyed`, `content`, `compileBindings` before each `load`, `fingerprints` before the compile, and the model placement's `load` and `mint`, over which it builds the run's model route and handle lazily (ruling 3 for T94e, point 2);
- lands the custody report record, T94a's deliverable 4 and AC4 (moved), and binds its revision 2 to every composed run at admission (D-T32-5 whole);
- lands the spill revision, `effects.effect.settled` revision 2 with the gate's settle writing it, in place of T94d's `spill_unrecorded` refusal (D-T69-5's settle clause);
- gives a permitted call's stored preview its durable home, in an additive revision of `effects.effect.intended` (D-T68-5's preview clause);
- refuses, on the composed run, a command whose environment holds a bound secret by its keyed fingerprint (D-T61-4's fingerprint refusal).

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). Each mechanism this ticket adds lives in the part that owns it:
- in `contracts`, the custody report's source and the three additive revisions;
- in `egress`, the report seam, the empty list and the census reading;
- in `effects`, the gate writing the two revisions.

This ticket was inserted at run time after T94d. Its code citations are at ea57d21, T94d's close, as the coordinator's rulings 2 and 3 for T94e set. T94a's contract is cited as committed at a671c8a, unchanged at ea57d21, and T94b's, T94c's and T94d's contracts as committed at ea57d21. Names T94b to T94d landed are cited from their ADRs. The worker re-confirms every file, symbol and line against the tree ea57d21 left, and every name against ADR-296 to ADR-303 and their code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and T94's run-ledger plan, `…/T94-split/T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the owed-row table's rows for this ticket's ids;
  - the coordinator's rulings 1 and 2 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt` (SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`) and `2026-11-28-T94-ruling-2.txt` (SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`);
  - the coordinator's ruling 1 for T94a's worker, `docs/planning/work/_coordinator/2026-11-29-T94a-worker-ruling-1.txt`, SHA256 `a651e057c3b677e9fd24ddff3b1464279710ffa7db6b5e963bc8fc231cd65585`: "THE CUT", which moved T94a's deliverable 4 and AC4 out of T94a;
  - the coordinator's rulings 0 and 1 for T94c, `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt` (SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`: points 1 and 5) and `2026-11-29-T94c-ruling-1.txt` (SHA256 `a5ce26eef99fdfda2beef174bb9ee97b26624fee21188fab22aab72a68f3d123`: the admission bound and the tariff, point 2);
  - the coordinator's ruling 2 for T94b, `docs/planning/work/_coordinator/2026-11-29-T94b-ruling-2.txt`, SHA256 `d6a6cdce89ba275a9074de1839185eacce194790bfaa2c760e4b4426911fbbfb`: "THE SEAM T94c OWES", which T94c's routing hands to this ticket;
  - T94a's review 2, `docs/planning/work/BUILD/inserts/T94a/review-2.md`, SHA256 `50b74c8b93f6e33de20fa0c1d2d97509e50092c0aa17998f6f6f7f2accaf5ac9`: findings 2 (`egress` sizes major) and 3 (the registration order);
  - the operator's answer for T94c's `contracts` move, addendum 19, item 27, of `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt` (SHA256 `0672cee08eb9e7f3284943f951fb38f0c8dc2d25f9e27bdae3b783555159584a`), as T94c's ruling 0 quotes it;
  - the coordinator's rulings 0 to 3 for T94e:
    - `docs/planning/work/_coordinator/2026-11-29-T94e-ruling-0.txt` (SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498`): the cut (point 1), the joint commit (point 2), the tariff (point 3) and `operatorDirect` (point 4);
    - `2026-11-29-T94e-ruling-1.txt` (SHA256 `010f8b91b38e99cc6953d27660f73c2cce2c95c5b23ba8615aedc900c80a3be6`), with review 1 (`docs/planning/work/BUILD/inserts/T94e/review-1.md`, SHA256 `329c2c865e7da2df4949659a883f0e2e90fbe60a22bf3961c100bfa8493c014e`): review 1's findings;
    - `2026-11-30-T94e-ruling-2.txt` (SHA256 `7771168a59b2ef7e266bd18b7464528d5555709a02225f6c51741a9ae763659b`): the reading point, the spill revision, the preview's home, the wraps' composition, the routing and the plan-check cuts;
    - `2026-11-30-T94e-ruling-3.txt` (SHA256 `e3fbafebea9249366d4c1d1a5835f2e6b173f0bbc1dc56d0a8fd950b6a1596c7`): both plan-check cuts taken to T94n (point 1), and the model route's handle built lazily (point 2);
  - the coordinator's rulings for T94d's worker, `docs/planning/work/_coordinator/2026-11-30-T94d-worker-ruling-<n>.txt`: 1 (SHA256 `9fb4e67bb2b52ef693a63ada762ae650e304e85b02bb33f835d701f24636c6cc`, `identify`'s two wraps), 4 (SHA256 `ec44ad75e4581ffe80c2aa6fd2aeb1000c6ada82ecd4ffbb0b65e770e9048210`, item 2, the preview's durable home here) and 5 (SHA256 `e866378fc1a3e71faf36097266ca387f1f06e6c04269f1e44e372072df534f59`, `effect-dispatched@2` and the registration order);
  - the coordinator's ruling 2 for T94g, `docs/planning/work/_coordinator/2026-11-30-T94g-ruling-2.txt`, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`, point 1: the spill revision is this ticket's. T94g's ledger lines, § 8, carry its evidence (`docs/planning/work/BUILD/inserts/T94g/ledger-lines.md`, SHA256 `9f55cc210c781f428b953003d2cb1e0b5ebcc984266775f7cf591e64ba70c5ad`);
  - the coordinator's ruling 1 for T94l, `docs/planning/work/_coordinator/2026-11-30-T94l-ruling-1.txt`, SHA256 `c9e0e9f385ef128d8f32f187be01344ebd64b9f08c41710b4168116804dcd315`, point 2: a new member on an exported interface sizes `signature-changed`, so the additive forms here are new exports.
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)): its dated note of 2026-11-21 (T77a: the guard factory's `warnFraction` and the funding rule), and its notes of 2026-11-29 and 2026-11-30.
- **T94a's contract at a671c8a** ([`095a_T94a__sidecar-entry-and-policy-reader.md`](095a_T94a__sidecar-entry-and-policy-reader.md), SHA256 `87170d16480ffcf144a16bede561bb65310a687f9014c3095fb1bcb95ae36693` as `git show` gives it): deliverable 4 (:266–297), AC4 (:457–465), deliverable 7's lists for `contracts`, `egress` and `kind-fields.json` (:367, :369, :371), the stop-rule items on the `contracts` form and the store-record bound (:378–379), and REQ-DX-110's leg row (:394), with its dated notes.
- **T94b's contract** ([`095b_T94b__live-core-assembly-and-start-order.md`](095b_T94b__live-core-assembly-and-start-order.md)), deliverable 1's per-run seams (:157), deliverable 5's fingerprint refusal (:213, :219), deliverable 6's credential handle (:239–248), AC6's scan (:373) and AC9 (:401–406).
- **T94c's contract** ([`095c_T94c__composed-run-start-and-admission.md`](095c_T94c__composed-run-start-and-admission.md)): its stand-ins naming this ticket (:161–165), the admission's static broker report (:202) and its Out of scope (:340–356).
- **T94d's contract** ([`095d_T94d__tools-plane-and-model-ports.md`](095d_T94d__tools-plane-and-model-ports.md)): deliverable 3's spill seam and `bind`'s refusal (:127–134), AC3's second clause (:261–263), and its Out of scope for this ticket (:240).
- **What T94 to T94d landed** (re-confirm each by name):
  - ADR-296 decisions 3, 4 and 10; ADR-297 decisions 3, 5, 9, 10 and 11; ADR-298 decision 8;
  - ADR-299 (T94b): decision 2's `store()` field; decision 10, `sandbox(request)` with `request.fingerprints` read by the backend and by `spawnGuard`; decision 11, the `model(…)` field over `buildModelRoute`; decision 12, the per-run seams it left;
  - ADR-301 (T94c): decision 1, `startComposedRun`; decision 5, `runAdmission` with `identity` and the static `BROKER_ENFORCEMENT`; decision 6, the deferring guard; decision 10, the validator's budget admission (stand-in, this ticket's); decision 12, the stand-ins naming this ticket;
  - ADR-302 (T94d): decision 3, the spill seam's `bind` refusing `spill_unrecorded`; decision 4, `effects.effect.dispatched` revision 2; decision 7, `runCalls` with its two observe-only wraps; decision 10, the preview's durable home as this ticket's; decision 12, the stand-ins left (the admission bound and tariff, the guard's journal and the validator's budget, this ticket's);
  - ADR-303 (T94d): decision 1, `runDecisions`, the run's decision point; decision 3, which paths record a decision;
  - the rows D-T94-1, D-T94a-1, D-T94c-1, D-T94d-1 and D-T94d-2.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6), this ticket's part;
  - bound here, not stamped (Notes): [REQ-SEC-447](../2_canonical_spec.md#req-req-sec-447) (spec:2176), [REQ-KRN-114](../2_canonical_spec.md#req-req-krn-114) (:3007), [REQ-KRN-134](../2_canonical_spec.md#req-req-krn-134) (:1771) and [REQ-OBS-306](../2_canonical_spec.md#req-req-obs-306) (:1743);
  - for the moved deliverables 8 and 9, T94n's (ruling 3 for T94e, point 1): [REQ-SEC-440](../2_canonical_spec.md#req-req-sec-440) (:2170), [REQ-ARCH-1500](../2_canonical_spec.md#req-req-arch-1500) (:2292) and [REQ-SEC-521](../2_canonical_spec.md#req-req-sec-521) (:2093);
  - for the boundary only: [REQ-SEC-413](../2_canonical_spec.md#req-req-sec-413) (:2159) and [REQ-OBS-319](../2_canonical_spec.md#req-req-obs-319) (:1752), the lease gate's (T94m's), and [REQ-KRN-136](../2_canonical_spec.md#req-req-krn-136) (:1773), the resume's (T94f's).
- **Design anchors** (re-confirm at build time): S4:491 (`secrets.bindings.bound` at run admission, after `authority.grants.bound`); S4:1007 (the run headers carry `keystore.custody` inside it); S4:315 (no broker API returns a secret value); S4:699–703 (the broker's process); S2:1126 (REQ-SEC-521); K2 §6.3 (the binding sites); U1:1366.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T77a, T94a, T94b, T94c and T94d.
- **The style guide:** `docs/contributing/style.md` (AC15).
- **Code** (at ea57d21; re-confirm against the tree it leaves):
  - **Spend:**
    - `kernel/src/kernel.ts`: `REQUIRED_SEAMS`, `budget` among them (:242); `GuardFactory` (:299–307); `KernelDeps` (:324–365) with `guard` (:328), `bound` (:343–346), `tariff` (:347–348), `credentials` (:349) and `capture` (:350–351); the unpriced refusal (:874–877, :964–971); the header's `createRun`, awaited before the loop (:1025–1058); `guardOf` (:1071–1077); the model step's uses (:1371, :1409, :1428) and the tariff's on resume (:2199);
    - `kernel/src/assembly.ts`: `AssemblyDeps` with `producers` and `opened` (:22–30), `ledgerOf`, with T94c's instance precedence, calling `opened` synchronously after the header (:36–65), and `createKernelFromAssembly`, which passes the deps, `credentials` among them, to the run's kernel (:68–112);
    - `budget/src/journal.ts`: `LedgerJournalDeps` and `createLedgerJournal` (:195–324); `budget/test/ledger-journal.test.ts`, the composer's accounting sink (:107–130) and the joint commit (:239–268);
    - `budget/src/meter.ts`: the conserved cursor (:12–15); `requestCommitter` (:132); `BudgetMeterConfig` and `BudgetMeterDeps` (:155–170); `AccountMeter.open` (:195–197); `createBudgetMeter` (:536);
    - `budget/src/guard.ts`: `DEFAULT_WARN_FRACTION` (:102); `CallBound` (:126–135); `ExecutionGuard` (:166–191); `ExecutionGuardConfig` and `ExecutionGuardDeps` (:193–215); `createExecutionGuard` (:312); the record-then-account order (`reconcileMeter` :541–600, `append` :621–631, `afterResponse` :1090–1101); the funded keys (:1034–1060);
    - `budget/src/admission.ts`: `TokenEstimate` and `EstimateBound` (:54–77), `ADMISSION_REFUSAL_CODES` with `tariff_bound_missing` (:80–95), `TariffBound` (:200–208); `budget/src/profiles.ts`, `default@1` (:24–40, `cost_usd` :32);
    - `verify/src/test-command.ts`: `ValidationAdmission` and `ValidationBudget` (:132–143), the validator's admission per attempt (:420);
    - `model/src/pricing.ts`: `selectPrice` (:113–135), the heuristic input estimate (:448–463) and `estimate` (:472–); `contracts/src/sources/model.ts`, the price record (:309–339);
    - `ledger/src/ledger.ts`: `StreamGroup` (:221–226) and `transact` (:291–295); `ledger/src/sqlite.ts`, the store's capabilities (:617–619);
  - **The landed composition** (`sdk/src/defaults/`):
    - `composed-run.ts`: `ComposedRunSeams` (:110–127), whose `guard`, `bound`, `tariff`, `budget`, `validationBudget` and `model.credentials` name this ticket; `ComposedRunDeps` with `authority` and `identity` (:128–137); the route built from the seam's minted credentials before the kernel (:197–209); the kernel's construction with `calls.ledger`, `credentials: route.value.credentials` and the run's producers (:504–544, :534, :538); the start with `budget: calls.meter(seams.budget)` (:553–560);
    - `run-model.ts`: `runCalls` (:105), its `ledger` wrap of `createRun` (:140–147) and its `meter` wrap of `reserve` (:148–);
    - `run-admission.ts`: `RunAdmissionInputs` (:43–60) and the `sandbox(request)` call, which passes no `fingerprints` (:126–132);
    - `run-sandbox.ts`: `RunSandboxRequest.fingerprints` (:44–45) and `buildRunSandbox` (:69);
    - `model-route.ts`: `ModelRouteRequest.credentials` (:34–46) and `buildModelRoute`, whose client carries its handle on every call (:76–108, :105–106);
    - `run-tools.ts`: `SPILL_UNRECORDED` (:69–70), the spill seam with `bind`'s refusal (:99–157), and the effects adapter's `begin`, passing the proposal's `preview` (:264–280), and `settle` (:344–354);
    - `run-decide.ts`: `runDecisions` (ADR-303 decision 1);
    - `sdk/test/composed-support.ts`: the stand-ins this ticket replaces (:9–10, :87–94, :269, :426–439); `sdk/test/composed-tools.test.ts`: the preview read before commit (:227) and the over-budget refusal (:317, :373–384).
  - **The broker client and the secret bindings:**
    - `egress/src/client.ts`: `EgressDeciderDeps` (:79–89); `BrokerClientDeps` (:151–170: `append` :153, `keyed` :155, `content` :169); `EgressBrokerHandle` (:177–234); `connectBroker` (:248) and its commit chain (:263–276); `load`, which records before it pushes (:470–509); `bind` (:540–600: the empty-list refusal :541–549, the content check :550–559, the draft :579–582); `fingerprints`, which commits nothing (:601–615); `mint`, which skips a route with no bound binding (:616–680, :625–634);
    - `egress/src/secrets.ts`: `compileBindings` (:128); `fingerprintCheck` (:412–419); `brokeredHandle` and `admitCredentialHandle` (:421–462); `credentialCensus` (:507–522, :517);
    - `egress/src/broker.ts`: `BROKER_ENFORCEMENT` (:96) and the lease gate, which fails closed `budget_unavailable` with no lease (:413–455);
    - `egress/src/records.ts`: `SECRET_EVENT_SCHEMAS` (:42–59) and `bindingsBoundDraft` (:81–82);
    - `contracts/src/sources/egress.ts`: `SecretsBindingsBoundBodySchema` (:339–361, `minItems: 1` :357) and `secretBodySources` (:402–407);
    - `keystore/src/custody.ts`, `CustodyReport` (:99–110); `keystore/src/keystore.ts`, `KeystoreSecrets` (:104–118) and `custody()` (:180, :657–658);
    - `compose/src/source.ts`, `CompileOptions.credentialChecks` (:77), and `compose/src/resolve.ts` (:316); `sdk/src/defaults/assembly.ts`, `DefinitionCompileOptions` (:49–53) and `compileDefinition` (:94); `sdk/src/defaults/coding.ts`, the plan's `secrets: []` (:208).
  - **The record revisions:**
    - `contracts/src/sources/effects.ts`: `EffectProposal.preview` (:120); `EffectIntendedBodySchema`, `heniochos/effect-intended@1`, with no `preview` (:155–166); `EffectSettledBodySchema`, `heniochos/effect-settled@1`, with no `spill` (:181–189); `EffectDispatchedBodyV2Schema` and `markerRevisionSources`, the form and the last registration (:272–286);
    - `contracts/src/schemas.ts`, `schemaSources`, ending with `sandboxRecordSources` and `markerRevisionSources` (:212–274); `contracts/src/run/effects.ts`, `EffectGate`, whose `begin` takes the proposal (:172–176) and whose `settle` takes no binding (:195–199); `contracts/src/sources/bodies.ts`, T66's revision form (:550–555);
    - `effects/src/drafts.ts`: `EFFECT_EVENT_SCHEMAS` (:26–43), `EFFECT_MARKER_REVISION` (:50), `intendedDraft` (:66) and `settledDraft` (:108);
    - `tools/src/dispatch.ts`, whose settle seam takes the call's spill bindings (:83–98, :238–241);
    - `context/src/handles.ts`, `BINDING_SITES` with the settled kind's `spill` site (:104–109) and `bindingsOf`, which reads the site whatever the revision (:118–123);
    - `tooling/registry/kind-fields.json`: `effects.effect.dispatched` at `[1, 2]` (:38), `effects.effect.intended` (:39), `effects.effect.settled` (:41) and `secrets.bindings.bound` (:91); `tooling/api/semver.mjs`, `signature-changed` (:175–181).
  - **The credential handle:** `authority/src/admit.ts`: `AuthorityConfig.operator` (:81–87); `AuthorityDeps.identity` (:98–104); `RunAuthority` (:135–147); the operator layer bound at admission (:435–441) and carried to the bound record (:539); `authority/src/operator.ts` (:1–43); `contracts/src/model/seams.ts`, `CredentialHandle` (:39–52); `contracts/src/sources/bodies.ts`, `credentialMode` (:265).
  - **The fingerprint refusal:** `sandbox/src/macos/backend.ts`, `MacosBackendDeps.fingerprints` (:135–148); `sandbox/src/macos/environment.ts`, `spawnGuard` (:133–153); `sandbox/src/sandbox.ts`, the core's guard (:102, :461–482).
- **`DEFERRALS.md` rows** (each in full):
  - this ticket's: D-T36-6; D-T77a-1 (its fraction and funding); D-T59-5 (its bindings half's admission clauses); D-T32-5; D-T32-4 (its note, moved with the record); D-T69-5 (its settle clause); D-T68-5 (its preview clause); D-T61-4 (its fingerprint clause); D-T94-1;
  - for the boundary only: D-T70-8 (T94l's decider-path clause) and D-T82-4 (T94k's `PlacementCredentials` clause); D-T35-3 (the real price table); D-T94a-1, D-T94c-1, D-T94d-1 and D-T94d-2; D-T56-5 and D-T78-4 (T94f's).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T32, T36, T59, T60, T64, T66, T77a, T85, T93b, T94, T94a, T94b, T94c and T94d, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T32 (SD-122; ADR-140); T35 (SD-082; ADR-148); T36 (SD-066; ADR-151, ADR-152); T43 (SD-075, SD-076; ADR-165, ADR-166); T31 (SD-110; ADR-139); T39 and T40 (the effect gate); T49 (SD-112, SD-113; ADR-186); T59 (SD-100, SD-190; ADR-210); T60 (SD-101, SD-102; ADR-212, ADR-213); T64 (SD-128; ADR-220); T66 (ADR-232); T69 (ADR-239, the spill's binding note); T77a (ADR-257); T94 to T94d (ADR-296 to ADR-303).

## In scope — deliverables

1. **The run's meter and guard** (D-T36-6; D-T77a-1's fraction and funding; T94's dated note of 2026-11-21).
   - **What this replaces:** `ComposedRunSeams.guard`, `budget` and `validationBudget` (ADR-301 decisions 10 and 12; ADR-302 decision 12), whose test stand-ins are budget's real guard over its memory journal and an admit-all validator budget (`composed-support.ts:269, :426–428`).
   - **The accounting journal** (ADR-152 decisions 1, 3 and 4). For each run, `createLedgerJournal({ stream }, { sink, store, reader })` (`journal.ts:195–324`) over the scope's SQLite ledger, the composition's `store()` field (ADR-299 decision 2):
     - `stream` is the run account's accounting control stream, in the run store's scope;
     - `sink` commits each group through the ledger's `transact` (`ledger.ts:221–226, :291–295`) on that stream, at the head it last saw, as T36's composer sink does (`ledger-journal.test.ts:107–130`);
     - `store` is the ledger, whose SQLite capabilities include `conditionalControlAppend` and `atomicFencedAppend` (`sqlite.ts:617–619`);
     - `reader` is the ledger's reader;
     - `history` is empty on a fresh run. The takeover's history is T94f's (D-T36-6's takeover clause).
   - **The joint commit** (the coordinator's ruling 0 for T94e, point 2). The guard appends each run-stream record before the meter accounts it, and the account step names that record's committed hash (`guard.ts:541–600, :621–631, :1090–1101`; `meter.ts:12–15`). So D-T36-6's clause reads as met by the conditioned accounting sink and the conserved cursor. T36's suite holds the joint commit over SQLite (`ledger-journal.test.ts:239–268`). The sink keeps an input for joint groups, empty at C0, and the ADR records the reading for REC.2.
   - **The meter.** For each run, `createBudgetMeter({ account, owner, allocation }, { journal, commit, reader })` (`meter.ts:155–170, :536`), opened before the run's first model call (`open`, :195–197); one account funds one run at C0 (:157). `commit` is `requestCommitter(key, epoch)` (:132) over a scope key the ADR names; no fixed key is used outside tests. The meter is the run's `env.budget` (`kernel.ts:242`), which `startComposedRun` passes through T94d's observe-only meter wrap (`calls.meter`, `composed-run.ts:553–560`; ADR-302 decision 7).
   - **The funding rule** (D-T77a-1; ADR-257 decision 8). The account funds `model_calls`, `input_tokens`, `output_tokens` and `total_tokens`, and `money:USD` whenever the run's envelope enforces `cost_usd`. The ADR names each allocation, derived from the run's resolved envelope (`profiles.ts:24–40`). A token dimension `default@1` leaves `not-enforced` is still funded, at an allocation the ADR names that never binds before an enforced ceiling.
   - **The guard factory** (`KernelDeps.guard`, `kernel.ts:299–307, :328`): `createExecutionGuard` (`guard.ts:193–215, :312`) over the run's policy, run, account and principal, with `meter` and `sink` from the kernel's seams (`kernel.ts:1071–1077`) and the ledger's reader.
     - `warnFraction` is 0.8, T77a's default (ADR-257 decision 2), passed or omitted, as the ADR says, since the guard's default is the same value (`guard.ts:102`).
     - The ADR names this factory as the one the kernel's model path uses, which T94g's summariser call reserves through with purpose `compaction` (T94g's ledger lines, § 8).
     - `ResumeBinding.usage` (D-T77a-1's resume clause) is T94f's.
   - **The validator's budget admission** (ADR-301 decision 10; `ComposedRunSeams.validationBudget`). verify's `ValidationBudget.admit` (`test-command.ts:132–143, :420`) is bound over the run's guard, so the validator's attempt, purpose `validation` (REQ-KRN-133), is admitted against the run's own account. The ADR names how a test command's attempt maps to the guard's directive.
   - **The tests,** over the real SQLite store under a per-test temporary root:
     - the journal's records land on the run store's accounting control stream at a conditioned head, and a stale append is refused. A mutant sink that does not condition on its head fails the case;
     - each model call's reservation commits before its dispatch, and each `budget.usage.consumed` is accounted by the next account step, whose cursor names it;
     - a run whose consumption reaches 0.8 of a ceiling records one `budget.limit.warned` with that fraction, once (REQ-KRN-134). A guard built with another fraction fails the case;
     - with `cost_usd` enforced, the account funds `money:USD` and each priced call reserves money; with it `not-enforced`, money is not funded. A mutant allocation without `total_tokens` fails the funded-keys case;
     - the validator's attempt is admitted by the run's guard, and with the run's ceiling spent it ends the gate's attempt `budget_exhausted`;
     - three runs in turn each open their own account.
2. **The request's admission bound and the tariff** (`KernelDeps.bound` and `tariff`; ruling 1 for T94c, point 2).
   - **What this replaces:** `ComposedRunSeams.bound` and `tariff`, the conservative bound and the fixture tariff of T94c's tests (`composed-support.ts:87–94, :438–439`; ADR-301 decision 12).
   - **The bound** (`kernel.ts:343–346`, used at :1409). Its `request` is a `TokenEstimate` (`admission.ts:54–77`) whose count is the bound `model`'s `estimate` states for the request: its heuristic value plus its error bound, the request's UTF-8 bytes, under ADR-148's one-byte assumption (`pricing.ts:448–463, :472–`). It is labelled `conservative`, with the evidence and domain the ADR names, so `sdk` computes no estimate of its own.
     - `tariff` is the tariff below. `supported` is absent, so every dimension is enforced before dispatch (`guard.ts:126–135`).
     - `contextWindow` comes from the capability snapshot the model route takes as input (ADR-299 decision 11), as the ADR names.
     - For REC.2: whether the one-byte assumption holds for the round-1 model's tokenizer.
   - **The tariff is a typed input** (the coordinator's ruling 0 for T94e, point 3). `KernelDeps.tariff` (`kernel.ts:347–348`) takes budget's `TariffBound` (`admission.ts:200–208`).
     - No part maps a price record (`sources/model.ts:309–339`; `selectPrice`, `pricing.ts:113–135`) to a `TariffBound`, and no live price is fetched. So the tariff stays a typed input of the composition, beside the price table and capability snapshot the route takes. The composition prices nothing.
     - With no tariff, `default@1`'s enforced `cost_usd` (`profiles.ts:32`) refuses the run at start, `tariff_bound_missing` (`kernel.ts:874–877, :964–971`; REQ-KRN-114). That is an existing `budget` code (`admission.ts:80–95`). The composition never sets `cost_usd` `not-enforced` and never records an override.
     - The tests bind a test-only tariff with fake rates (D-T35-3, the operator's rule). The ADR records, for REC.2, that a price-to-tariff mapping is owed.
   - **The tests:**
     - with the test tariff, the reference agent's run completes under an enforced `cost_usd`, each call reserving money;
     - with none, the run is refused at start `tariff_bound_missing` with no model call, no broker record and no route;
     - the bound is `conservative` and equals `model`'s estimate's bound. A mutant that under-counts fails the case where a call over the remaining tokens is refused before dispatch.
3. **The broker client's admission-time per-run deps** (D-T59-5's bindings half, its admission clauses; ADR-297 decision 9).
   - **What this replaces.** T94c's admission reads egress's static `BROKER_ENFORCEMENT` and connects no broker (T94c's contract, :202; ADR-301 decision 5). Its tests mint over stand-in broker deps, and `ComposedRunSeams.model.credentials` is the stand-in's minted credentials (ADR-301 decision 12; ADR-299 decision 12; `composed-run.ts:110–127`). So this ticket connects each run's broker (`connectBroker`, `client.ts:248`) over T94a's sidecar channel (`CustodySidecar.channel`, ADR-297 decision 5) and binds its deps.
   - **The deps:**
     - `append` (`client.ts:153`) commits each client group through the run's writer, under producer `egress`, which joins the run's producers (`composed-run.ts:538`). The ADR states which group each client record joins (the client's commit chain, `client.ts:263–276`);
     - `keyed` (:155) is the conversation scope's keyed digest (REQ-RUN-208), over the content writer's key, as the ADR names, and never a plain digest;
     - `content` (:169) is the run's content writer;
     - `compileBindings` (`secrets.ts:128`) runs over the run's `secret.use` grants (`RunAuthority.view()`, `admit.ts:135–147`) and each placement's compiled egress policy, before that placement's `load` (`client.ts:470–509`). The model route's binding is its placement's, under `modelRoutePolicy` (ADR-299 decision 11);
     - `fingerprints` (`client.ts:601–615`) runs over the run's bound secrets before the plan is compiled. Its answer reaches compose's `toPlan` as `fingerprintCheck` (`secrets.ts:412–419`) in `credentialChecks` (`compose/src/source.ts:77`; `resolve.ts:316`), through one new `credentialChecks` member of `compileDefinition`'s options (`assembly.ts:49–53`; ADR-296 decision 4). It is also the run's sandbox `fingerprints` (deliverable 10);
     - the model placement's `load` and `mint` at admission, which `brokeredHandle` takes; T94f's restart repeats them.
   - **The model route's `secret.use` grant.** The reference definition's plan binds no secret (`coding.ts:208`), and no `sdk` source at ea57d21 requests `secret.use`. REQ-SEC-447's census needs every injected credential to trace to such a grant (`secrets.ts:507–522`). So the ADR names the layer that grants the model route's `secret.use`. If none can without a change outside deliverable 12, the worker stops.
   - **One run at a time** (ADR-297 decision 3; D-T94a-1, reading 1). A run connects its broker only after the previous run's client has closed, and closes it after the run's terminal. The ADR records the order, what a second run that starts while one is open meets, and, for T94f, how a resumed run reconnects (D-T59-5's restart with `appended`).
   - **The order at admission.**
     - **The records.** The broker's lifecycle records, `load`, `bind` and the model placement's `mint` each commit through `append` on the run's stream (`client.ts:263–276`). That stream exists only once the header group commits (`ledger/src/header.ts:1–10`). `fingerprints` commits nothing and precedes the compile, which precedes the header. `append` never resolves before its group commits, so `load` and `mint` still record before they push.
     - **The commit point.** The broker connects before the compile. Its records wait in `append`, and the composition's `ledger.createRun` commits them after the header group and before the kernel's loop, with `load`, `bind` and the model `mint`. The kernel awaits `createRun` before its loop (`kernel.ts:1025–1058`), while `opened` is synchronous (`assembly.ts:36–65`) and runs only after the composition's `createRun` returns (:54–61), so `append` and `content` bind to the writer the inner `createRun` returns. **The grants.** `RunAuthority`, whose `view()` `compileBindings` reads, exists only once `recorded` settles authority's header promise (`authority/src/admit.ts:524–566`; `run-admission.ts:101–106, :155–158`), which the kernel does after `createRun` returns (`kernel.ts:1015–1023, :1053–1054`); the header's `authority.grants.bound` body holds digests, not grants (`contracts/src/sources/approval.ts:538–561`). The ADR names how `createRun` reaches the grants: for example, it settles that promise itself with the committed `authority.grants.bound` record, read back as `kernel.ts:818–831` reads it (the kernel's later settle is then a no-op), and awaits `RunAuthority` before `compileBindings`. A header that records a refusal (`kernel.ts:1012, :1048–1051`) gets no broker record and no route. `fingerprints` reads no grant, so the ADR names the secrets it fingerprints. If no form avoids a `kernel` change, the stop rule's `kernel` item fires.
     - **What the ADR states:** the run's outcome when `bind` refuses after the header.
   - **The model route and its handle, built lazily** (the coordinator's ruling 3 for T94e, point 2; a planned decision of this ticket's ADR).
     - **Why.** Landed `startComposedRun` builds the model route from `ComposedRunSeams.model.credentials` before the kernel, and passes `credentials: route.value.credentials` at construction (`composed-run.ts:197–209, :534`). But the model placement's `mint` commits only after the header.
     - **What the code allows.** The kernel reads `KernelDeps.credentials` only at a model call: its `kind` at `kernel.ts:1371`, and the object itself at :1428. `createKernelFromAssembly` copies the reference, not its fields (`assembly.ts:99–103`). The route's client puts its own handle on every call (`model-route.ts:106`). `runCalls` already reads the client and the base URL through closures (`composed-run.ts:191–200`).
     - **The handle.** The composition makes one handle object before the kernel and passes it as `KernelDeps.credentials`. Its fields resolve to the brokered handle `buildModelRoute` returns.
     - **The route.** `buildModelRoute` runs inside the composition's `ledger.createRun`, after the model placement's `mint` commits, over `mint`'s credentials. The run's model client, given at `kernel.start` (`composed-run.ts:553–560`), delegates to the route's client once it is built, as `runCalls`' closures do.
     - **Reading the handle early** throws a programming error, since no model call can precede `createRun`'s return. A resume never calls `createRun`, so T94f builds the route and resolves the handle at its writer hand-over.
     - **No `kernel` change.** If the worker finds that the kernel reads the handle before `createRun` resolves, the stop rule's `kernel` item fires.
     - **`ComposedRunSeams.model.credentials` is removed.** The composition now mints from the broker it connects, so the credentials are no longer the caller's to supply. Every landed composed case can mint through the test broker, since `composed-support.ts`'s `modelPlacement` already mints through `connectBroker` over the sidecar (:315–410).
       - **The cases it touches:**
         - `composed-support.ts`'s `modelPlacement`, `seamsFor` (:416–449) and `runScripted` (:652–696). Their scripted exchanges' path is computed from the minted base before the start, and must now come from the run's own route base;
         - `composed-admission.test.ts:90` and `composed-run.test.ts:57`;
         - `tooling/test/sdk-composed-macos.test.mjs`, through the support.
       - **Its sizing.** The removal, with the removed `guard`, `budget`, `validationBudget` and `bound` and `DefinitionCompileOptions`' new `credentialChecks` member, sizes `sdk` `signature-changed`, a pre-1.0 major (0.3.0 to 0.4.0), which is the coordinator's, sized by the gate, as ADR-302 decision 12's removals were. The ADR records the choice, its sizing and these cases.
   - **The two `createRun` wraps compose** (the coordinator's ruling 2 for T94e, point 4). T94d's `runCalls` wraps `createRun`'s writer and the meter, observe-only (ADR-302 decision 7; `run-model.ts:140–163`). This ticket's wrap and T94d's stack without reordering producers: `ledgerOf`'s instance precedence (`assembly.ts:36–65`) and T94d's observed `model.call.requested` references are unchanged. A test holds both: with both wraps bound, `identify` still names each call's committed request record and reservation, and the broker's records commit after the header group in the order the ADR states. A mutant wrap that reorders the producers fails it.
   - **Until T94m binds `leases` and `estimate`,** a model request that crosses the broker fails closed `budget_unavailable` (ADR-297 decision 9; `broker.ts:413–455`). No placement is loaded `unmetered`, and the tests run the model on `replayExchanges`.
   - **Left to later inserts.** D-T59-5's run-time clauses (ruling 0 for T94e, point 1, with the later letters of the coordinator's ruling 2 for T94e, point 5) go to two inserts. T94b's contract (:157) and ADR-297 decision 9 name T94e for them, so the move takes dated notes, and this ticket's ADR records it against ADR-297 decision 9:
     - **T94j:** the decider's deps, on T94d's decision point (`runDecisions`, ADR-303 decision 1); `mint` at a tool placement's dispatch and `revoke` at its settle; the reflection revocation; and the egress ask;
     - **T94m:** the lease gate, that is, the sidecar's in-child `leases` and `estimate`, with `renew` and `interrupt`.
   - **The tests,** over SQLite and T94a's sidecar:
     - an unmatched target through a run's placement is denied, with `egress.request.decided` on the run's stream under producer `egress`, its target a keyed `hmac-sha256:` digest, and no record holding the host in plain text;
     - each placement's `egress.policy.loaded` precedes its first decided record;
     - the run's bindings are compiled from its `secret.use` grants. A binding with no grant is refused with `compileBindings`' code, naming the grant;
     - a definition whose knob holds a bound secret's value is refused at compile by the fingerprint check, with compose's code, and no run starts;
     - the run's `egress.broker.lifecycle`, `egress.policy.loaded`, `secrets.bindings.bound` and the model placement's `secrets.placement.minted` all commit after the header group and before the first `model.call.requested`;
     - the first model call carries the minted base URL and the minted placeholder;
     - a run that `bind` refuses after the header makes no model call and never resolves the handle;
     - T94d's `identify` and content cases still pass over the lazily built route;
     - the two wraps' composition case;
     - three runs connect the one sidecar in turn, each with its own listener. A second run that starts while one is open meets the answer the ADR names, never the other run's listener.
4. **The custody report record** (T94a deliverable 4 (moved) and AC4 (moved); D-T32-5; T94a ruling 1, point 2).
   - T94a's deliverable 4 (:266–297) and AC4 (:457–465), with their stop-rule items (:378–379), are this ticket's, as committed at a671c8a. They moved by the coordinator's ruling 1 for T94a's worker and ruling 0 for T94c, point 5. They read here with these readings:
     - **`contracts`.** Every `contracts` peer range is `^0.35.0` at ea57d21, where `contracts` is 0.35.1 (ADR-302 decision 13). So deliverable 4's "every `contracts` peer range stays `^0.34.0`" reads `^0.35.0`, and the additive move is a patch of 0.35. If the form sizes major, the worker stops (T94a's stop item :378).
     - **The registration order.** This ticket's sources register after every other source in `schemaSources`, after T94d's `markerRevisionSources` (`schemas.ts:212–274`; worker ruling 5 for T94d, item 1). This record's two sources come first, then deliverable 6's revision, then deliverable 7's. So no earlier type's printed form changes, as with T66's revision 2 (T94a review 2, finding 3).
     - **`egress`.** The report seam is a new `BrokerClientDeps` or `EgressBrokerHandle` member, which the gate sizes `signature-changed` (`semver.mjs:175–181`; T94a review 2, finding 2). So `egress` likely moves 0.3.0 to 0.4.0, and `sdk`'s `egress` peer range moves from `^0.3.0` to `^0.4.0`; `sdk` is `egress`'s only dependent. This is planned, not a stop.
     - **What stays outside T94a** (:295–297): "T94c binds revision 2 to every composed run" reads this ticket's deliverable 5.
     - **The record test** runs over T94a's sidecar (`startCustodySidecar`, ADR-297 decision 5), the keystore port over its channel (`keystore()`, ADR-299 decision 2), and the run's content port.
     - **The bound.** Revision 1's `maxBodyBytes` is 50,926 bytes at 16 bindings (chain notes, T60). So the report has about 14,600 bytes before one 65,536-byte record (ADR-212), and the roots' cap comes first.
   - D-T32-4's dated note, which T94a's deliverable 8 owed, moved with the record (T94a's run ledger), and is this ticket's (deliverable 13).
5. **Revision 2 on every composed run at admission** (D-T32-5's composed clause; T94a ruling 1, point 2; ADR-297 decision 11).
   - **The call.** Every composed run calls `bind` once at admission with its bindings, an empty list when it binds none, and with the custody report through deliverable 4's seam. The report is the keystore port's `custody()` over the sidecar channel (`keystore.ts:180, :657–658`).
   - **Every run states revision 2** (S4:491, S4:1007), the reference agent's with the model route's one binding. A brokered run always binds that one, because `mint` skips a route with no bound binding (`client.ts:625–634`).
   - **The group.** The header group admits five kinds only (`header.ts:1–10`), so `bind` commits in the run's first group after it (deliverable 3's order). The ADR records S4:491's "header group" against that, for REC.2 (T94a's deliverable 4, :296–297).
   - **A refused report.** If `custody()` refuses, the run is refused before its first model call with that code, and nothing is bound.
   - **The tests,** on the composed run over SQLite:
     - the reference agent, A3 and the conversation definition each commit one `secrets.bindings.bound@2` after the header group and before the first `model.call.requested`, with the model route's binding and the report: placement `sidecar`, `kek-file` per class, `no-escrow`, the KEK epoch, the two roots and `ledgerBackup` `unverified`;
     - `credentialCensus` over the run's grants, revision-2 records and decided records finds nothing (REQ-SEC-447). With the run's bound record withheld, a decided record naming its binding yields one finding. Without that case the check is vacuous, because a decided record of an unmatched target carries no binding (`secrets.ts:517`);
     - with custody lost before admission, the run is refused `custody_unavailable`, with no `secrets.bindings.bound` and no model call.
   - **Moved to T94n,** with deliverable 8 (the coordinator's ruling 3 for T94e, point 1): the zero-binding composed case. A run with no binding, deliverable 8's operator-named `direct` run, commits `bindings: []`, and a mutant composition that calls `bind` only when the run has a binding fails that case. T94a AC4's zero-binding record over the real store stays here (deliverable 4).
6. **The spill revision** (D-T69-5's settle clause; the coordinator's ruling 2 for T94g, point 1; ruling 2 for T94e, point 2; T94g's ledger lines, § 8).
   - **The gap.** `context`'s only binding site for a tool's output is `effects.effect.settled`'s `spill` (`handles.ts:104–109`). `heniochos/effect-settled@1` has no such member (`sources/effects.ts:181–189`). `EffectGate.settle` takes no binding (`contracts/src/run/effects.ts:195–199`), though `tools`' `dispatch` hands the bindings to its settle seam (`tools/src/dispatch.ts:83–98, :238–241`).
   - **T94d's refusal.** T94d's spill seam binds `bind` refusing `spill_unrecorded` until this revision lands (ADR-302 decision 3; `run-tools.ts:69–70, :99–157`).
   - **The form, additive** (ruling 2 for T94e, point 2; ruling 1 for T94l, point 2):
     - `effects.effect.settled` takes revision 2, `heniochos/effect-settled@2`, with an optional bounded `spill` of `HandleBinding`s, in T94d's form for `effect-dispatched@2` (`sources/effects.ts:272–286`) and T66's (`bodies.ts:550–555`). It is registered after deliverable 4's sources (deliverable 4's order).
     - The gate's settle takes the bindings through new exports only, a `contracts` export and an `effects` export, and writes revision 2 only when a call spilled; revision 1 otherwise. No member is added to `EffectGate` or to an exported options type or schema object.
     - Every `effects` reader of a settle accepts both revisions. `bindingsOf` reads the site whatever the revision (`handles.ts:118–123`), so `context` does not change.
     - `kind-fields.json`'s `effects.effect.settled` entry (:41) takes versions `[1, 2]`, with `labelRef` among its content slots if a spill binding carries one (`ledger/src/append.ts:247–254`).
     - `contracts` and `effects` move as the gate sizes them. If only a breaking form holds (`signature-changed` on `EffectGate`, a `contracts` move past 0.35, or an `effects` change that breaks a dependent), the worker stops before writing code around it, for the operator.
   - **The replacement.** The composition's spill seam stores the output and binds it through the gate's settle, in place of `SPILL_UNRECORDED`. This turns T94d's case `sdk/test/composed-tools.test.ts`, "edits with prepare's digest pair on its marker, creates with none, refuses an over-budget output at bind, and commits each call with the kernel's one decision" (:317), from a refusal into a stored binding. Its over-budget assertions (:373–384) and T94d's AC3 second clause read as this deliverable's case, the one T94d assertion this ticket changes. D-T69-5's later request (`checkPrinted`) stays T94g's.
   - **The tests:**
     - on the composed run over SQLite, an output over the budget is stored once and shown as head, tail and one handle line, and its binding is committed in its settle's group as revision 2, which `HANDLE_TABLE` folds;
     - a second spill takes the next ordinal, read from the ledger;
     - a mutant that settles without the binding fails the fold case;
     - in `effects`' own suite, the gate writes revision 2 only for a call given bindings and revision 1 otherwise, each valid against its committed schema, and each reader reads both;
     - `registry:check` and `schemas:check` read no drift.
7. **The preview's durable home** (D-T68-5's preview clause; the coordinator's worker ruling 4 for T94d, item 2; ruling 2 for T94e, point 3).
   - **The gap.** A permitted call's stored preview is referenced by no committed record, and a capture commits only with an append that references it, so the preview is never durable (ADR-302 decision 10). The gate's `begin` already receives it, as `EffectProposal.preview` (`sources/effects.ts:120`; `run-tools.ts:264–280`), but `heniochos/effect-intended@1` has no member for it (:155–166).
   - **The form, the narrowest non-breaking one:**
     - `effects.effect.intended` takes revision 2, `heniochos/effect-intended@2`, with an optional `preview` content reference, registered after deliverable 6's revision.
     - The gate's `begin` writes the intent at revision 2 with the proposal's preview, in T94d's form for its markers (`EFFECT_MARKER_REVISION`, `drafts.ts:50`), through an added revision export. Every reader of an intent accepts both revisions.
     - `kind-fields.json`'s `effects.effect.intended` entry (:39) takes versions `[1, 2]`, with the content slot the generator requires.
     - No member is added to an exported interface or schema object (ruling 1 for T94l, point 2).
     - If only a breaking form holds, the worker stops for the operator.
   - **The tests:**
     - on the composed run over SQLite, a permitted call's preview, naming its repairs and model id, is read back from its committed intent's reference after the run ends. T94d's before-commit case (`composed-tools.test.ts:227`) stays as it is;
     - a mutant gate that writes the intent at revision 1 fails it;
     - in `effects`' own suite, a revision-1 intent is still read by each reader;
     - `registry:check` and `schemas:check` read no drift.
8. **The credential handle. Moved to T94n** (REQ-SEC-440's composed binding; T94b ruling 2, "THE SEAM T94c OWES", which T94c routed here; the coordinator's ruling 3 for T94e, point 1, takes it to T94n, the shared overflow, with its zero-binding `direct` run). The text below is kept as T94n takes it; this ticket builds none of it. Its handle is the brokered one deliverable 3's lazy route carries.
   - `admitCredentialHandle(handle, { adopter: "composition", operatorDirect })` (`secrets.ts:445–462`) is called in the model route, `buildModelRoute` (ADR-299 decision 11), once for each run before its first model call. Its answer is the run's credential mode.
   - **`operatorDirect`** (the coordinator's ruling 0 for T94e, point 4) is read from `AuthorityConfig.operator.direct`, bound at admission.
     - That setting is `OperatorSettings.direct`, host configuration, not a policy-file member (`admit.ts:81–87`; `operator.ts:29–43`). `deps.identity.bindOperatorLayer` binds it at admission (`admit.ts:98–104, :435–441`), and the run's `authority.grants.bound` records it (:539; REQ-ARCH-1500).
     - T94c's `runAdmission` passes `ComposedRunDeps.authority` and `identity` (ADR-301 decision 5; `composed-run.ts:128–137`). So `operatorDirect` is true exactly when the operator layer bound at this run's admission names the handle.
     - A `direct` handle carries no name (`contracts/src/model/seams.ts:39–52`), so the ADR names the path and what the layer's names are read against.
   - **No `direct` handle is built.** The keystore returns no value to the orchestrator (`keystore.ts:104–118`; S4:315), so the composition admits a caller-given `direct` handle only when the operator layer names it. `buildModelRoute` carries its own handle on every call (`model-route.ts:105–106`), so the admitted handle is the one the route carries. T94b's scan for a built `direct` handle (its AC6, :373) holds unchanged.
   - **Every other model client.** ADR-297 decision 9 gives this ticket every credential handle but the model route's. The ADR lists every other model client the composed run holds, and admits each one the same way, or records that there is none at C0.
   - **The recorded mode.** The admitted handle is the run's `KernelDeps.credentials` (`kernel.ts:349, :1428`), by deliverable 3's order. So every call records its mode through T94d's call recorder (`kernel.ts:1371`; ADR-302 decision 7; `credentialMode`, `bodies.ts:265`).
   - **The tests:**
     - a brokered handle is admitted, and each `model.call.requested` records `credentialMode` `brokered`;
     - a caller-given `direct` handle that the operator layer does not name is refused `credential_mode_refused` before any model call, and the run is refused as the ADR names;
     - with the operator layer naming it, the handle is admitted, each call records `direct`, the grants record carries the operator layer's digest, and the run, which binds no credential, commits `secrets.bindings.bound@2` with `bindings: []` (deliverable 5);
     - a mutant that always passes `operatorDirect: true`, and one that passes `adopter: "standalone"`, each fail the refusal case.
9. **The composed REQ-SEC-521 check. Moved to T94n** (T94a ruling 1, point 4 (b); ADR-297 decision 10, "For T94e"; the coordinator's ruling 3 for T94e, point 1, takes it to T94n, the shared overflow). The text below is kept as T94n takes it; this ticket builds none of it.
   - **What the check re-reads.** Over a running composed run, with deliverables 1, 3 and 5 bound, it re-reads `AUTHORITY_PLACEMENTS` against the running composition. Each authority-bearing component runs in the process its row names, never in a sandboxed placement:
     - the decision point (T94d's `runDecisions`);
     - the ledger store and writer;
     - the budget guard (deliverable 1);
     - the broker and the keystore (the sidecar).
   - **The sandbox placement holds no ambient authority.** No grant token, ledger writer, keystore port or broker channel reaches a command it runs, and the custody denials hold under the run's compiled profile (ADR-297 decision 10).
   - **The tests,** in `sdk`'s suite:
     - each row's component is found in its row's process;
     - nothing the run's commands see carries the sidecar's channel or a keystore root;
     - a mutant that hands the sandbox placement the sidecar's channel fails the check.
10. **The fingerprint refusal** (D-T61-4's fingerprint clause; T94b's contract, :213, :401).
    - **The binding.** The run's registered fingerprints (deliverable 3) reach its sandbox as `RunSandboxRequest.fingerprints` (`run-sandbox.ts:44–45`; ADR-299 decision 10). T94c's `runAdmission` passes none today (`run-admission.ts:126–132`), so this ticket passes them with the request. The backend's `fingerprints` and the core's `spawnGuard` both read them (`backend.ts:135–148`; `environment.ts:133–153`; `sandbox.ts:102, :461–482`).
    - **The refusal.** On the composed run, a command whose merged environment holds a bound secret's value is refused `secret_in_environment` by the core's guard, naming it, with no process. With the run's fingerprints unbound, the same command is not refused by fingerprint.
    - **Where it runs.** The guard is the core's, so the case runs in `sdk`'s suite, over T94c's package-test provider stand-in (ADR-301 decision 12). The ADR names the path the command takes. T94b's AC5 shows the backend path on real `sandbox-exec` (:362), and stays T94b's.
11. **Host safety** (START's rules).
    - **No provider call and no network.** The model runs on `replayExchanges`, with placeholder headers. Every request that crosses the broker targets a loopback stub the test starts, by IP literal. Every new test file loads a no-network guard first: `sdk`'s own, or its loopback-only guard (`sdk/test/loopback.ts`) where a test dials the broker's listener (chain notes, T94a).
    - **Fake credentials only** (`fakeCredential`, T3's convention). The test tariff has fake rates.
    - **No real home, environment, policy files or OS keychain.** Custody's provider is `kek-file`. Every root, home, policy file and store is under a per-test temporary root, removed after. No test passes Node's own environment object.
    - **Children.** A child, the sidecar included, is killed only by the test that started it, by its pid or the process groups the fence registry recorded.
    - **No test spawns real `sandbox-exec`.**
    - **The scan.** `sdk`'s source scan of `packages/sdk/src/` (ADR-299 decision 15) holds over this ticket's modules, and its `homedir()` mutant still fails it.
12. **The seam, and the stop rule.**
    - **This ticket adds:** deliverables 1 to 7 and 10, their tests and two ADRs (AC14). Deliverables 8 and 9 are T94n's (ruling 3 for T94e, point 1).
    - **It changes only these, each as its deliverable states:**
      - in `contracts`, deliverable 4's two sources (T94a's deliverable 7 list, :367) and deliverables 6's and 7's revisions with their new exports, in that order after `markerRevisionSources`, with the regenerated outputs and the version, a patch of 0.35;
      - in `egress`, what T94a's deliverable 7 lists for it (:369), at the version the gate sizes;
      - in `effects`, the gate writing deliverable 6's and 7's revisions through new exports, and its readers accepting both revisions of each, at the version the gate sizes;
      - in `tooling/registry/kind-fields.json`, the versions and bases of `secrets.bindings.bound` (:371), `effects.effect.settled` and `effects.effect.intended`;
      - in `sdk`, assembly code under `src/defaults/`. That covers:
        - this ticket's modules;
        - `compileDefinition`'s one additive `credentialChecks` option;
        - the members of `ComposedRunSeams` this ticket binds in place of their stand-ins (`guard`, `budget`, `validationBudget`, `bound`, and `model.credentials`), removed as ADR-302 decision 12 removed T94d's, with `sdk` a pre-1.0 major as the gate sizes it;
        - `startComposedRun`'s model route and handle, built lazily inside the run's `createRun` (deliverable 3);
        - `runAdmission`'s `fingerprints`, and its `RunAuthority` awaited inside the run's `createRun` (deliverable 3);
        - the run's producers' `{ part: "egress" }`;
        - the spill seam's `bind`, and the effects adapter's `settle` (`run-tools.ts:344–358`), which passes its call's spill bindings to the gate's settle export whatever outcome it applies, on the run's own gate rather than the kernel's `effects` proxy (`composed-run.ts:494–502`) if the export keys on the gate;
        - `sdk`'s `egress` peer range, which follows `egress`;
      - T94d's one case, `composed-tools.test.ts:317`, whose over-budget assertions turn from the refusal into the stored binding (deliverable 6), and `sdk`'s test support where it held the replaced stand-ins or supplied the minted model credentials (deliverable 3's cases).
    - **It changes none of these:**
      - any `src` under `ledger`, `authority`, `budget`, `kernel`, `sandbox`, `compose`, `keystore`, `model`, `tools`, `verify`, `context`, `deployment`, `documents-yaml` or `testkit`;
      - `sdk/child/sidecar.mjs`, whose in-child deps are T94m's;
      - any other export, value or test assertion ADR-296 to ADR-303 name;
      - T93's or T93a's data, or any plan digest;
      - `package-graph.csv`, or `pnpm-lock.yaml` beyond regenerated peer ranges;
      - `packages/sdk/README.md` (T94n's).
    - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
      - the custody record's `contracts` form sizes major, or revision 2 cannot fit one store record with at most two capped roots and a bindings cap of at least 1 (T94a's stop items :378–379);
      - deliverable 6's or 7's form needs a member on `EffectGate`, an exported options type or a schema object, a `contracts` move past 0.35, or an `effects` change that breaks a dependent. The worker stops for the operator;
      - the model route's `secret.use` grant has no layer to come from;
      - the admission order (deliverable 3) needs a kernel change for the run's records to precede its first model call;
      - the run's handle, or a `bind` refusal after the header, needs a `kernel` change (a per-run `credentials` or an awaited seam after the header), or the kernel reads the handle before `createRun` resolves (ruling 3 for T94e, point 2);
      - the two `createRun` wraps cannot compose without reordering producers;
      - a landed name in ADR-299 to ADR-303 is missing, or behaves otherwise than the ADR states.
13. **Records.**
    - Two ADRs (AC14).
    - **The deferral rows** (AC13):
      - D-T32-5 is flipped DONE under the date rule, with deliverables 4 and 5's evidence, or carries its met-not-flipped note;
      - D-T36-6 takes a dated note naming the clauses met here and the joint-commit reading (ruling 0 for T94e, point 2), with the takeover's history T94f's. The row does not flip on this reading alone, and stays OPEN;
      - D-T77a-1 takes a dated note naming the fraction and the funding, with `ResumeBinding.usage` T94f's, and stays OPEN;
      - D-T59-5 takes a dated note naming the admission clauses met here, with these clauses left:
        - `credentials.direct` through `admitCredentialHandle`, and the composed REQ-SEC-521 check, T94n's (ruling 3 for T94e, point 1);
        - the decider, a tool placement's `mint` and `revoke`, the reflection revocation and the egress ask, T94j's;
        - the lease gate, T94m's;
        - the restart on resume, T94f's;
        - `BROKER_CASES`, T97's.

        It stays OPEN;
      - D-T69-5 takes a dated note naming its settle clause met by deliverable 6, with its later request T94g's and its re-executed edit T94f's. ADR-239's binding note is amended in this ticket's ADR;
      - D-T68-5 takes a dated note naming its preview clause met by deliverable 7 (worker ruling 4 for T94d, item 2);
      - D-T61-4 takes a dated note naming the fingerprint refusal, with its fence record T94f's;
      - D-T32-4 takes the dated note T94a's deliverable 8 owed: the kind and revision where each run's custody record lives, for T121;
      - D-T94-1 takes a dated note naming this ticket's items and their evidence, with no flip. Its close and REQ-DX-110's are the split's last insert's, T94n's (the coordinator's ruling 0 for T94m);
      - one new kind D row holds this ticket's REC.2 readings, owner and trigger REC.2. They are the joint commit, the price-to-tariff mapping owed, the bound's one-byte assumption, and `bind`'s group. The operator layer's `direct` reading goes with deliverable 8 to T94n.

      No row is deleted.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the ticket that closes it, T94n.
    - **The move.** The run ledger and the PR body record it. These items came here by the coordinator's rulings cited in Load, each with its path and SHA256: ruling 1 for T94, ruling 1 for T94a's worker, ruling 2 for T94b, rulings 0 and 1 for T94c, worker ruling 4 for T94d, ruling 2 for T94g, and rulings 0 to 3 for T94e. Deliverables 8 and 9 left for T94n by ruling 3 for T94e, point 1, and the run ledger names them as moved.

## Out of scope

- **Everything T94 to T94d hold:**
  - the re-export surface and the default compositions' assembly;
  - the sidecar entry, its starter, the placement table and the policy-file reader;
  - `LiveCoreComposition`'s fields, the start order, the host port, the per-run sandbox builder and the model route's brokered handle;
  - the run's start, its admission and its instance producers;
  - the tools plane, the model client's per-run ports with their observe-only wraps, and the decision point.
- **D-T59-5's run-time clauses** (ADR-297 decision 9, which T94b's contract routes to T94e at :157, until the notes map them):
  - **T94j** (ruling 0 for T94e, point 1): the decider's deps on T94d's decision point; `mint` at a tool placement's dispatch and `revoke` at its settle; the reflection revocation; the egress ask and the approval flows;
  - **T94m** (the coordinator's ruling 0 for T94m): the lease gate, that is, the sidecar's in-child `leases` and `estimate` with `renew`, `interrupt` and the client's `turn` (REQ-SEC-413, REQ-OBS-319);
  - **T94l:** D-T70-8's decider-path `checkSecretUse` clause (ruling 0 for T94h, point 7);
  - **T94k:** D-T82-4's `PlacementCredentials` clause (ruling 0 for T94g, point 5).
- **T94n, the shared overflow, by the coordinator's ruling 3 for T94e, point 1:** deliverable 8, the credential handle (REQ-SEC-440's composed binding, `admitCredentialHandle` with `operatorDirect`, and its operator-named `direct` run, deliverable 5's zero-binding composed case), and deliverable 9, the composed REQ-SEC-521 check.
- **T94f, resume and takeover:** D-T36-6's history on a takeover; D-T77a-1's `ResumeBinding.usage`; D-T59-5's restart with `appended`, repeating the model placement's `load` and `mint`; D-T69-5's re-executed edit; D-T61-4's fence record; D-T56-5's decision contexts.
- **T94g:** D-T69-5's later request, `checkPrinted` over this ticket's binding, and `model.call.requested` revision 2.
- **T94h to T94n**, by the letter map of the coordinator's ruling 2 for T94e, point 5:
  - T94h, the engine;
  - T94i, eval, S0 and the census;
  - T94k, skills, MCP and trust;
  - T94l, content release and governance;
  - T94m, the lease gate and the custody facts;
  - T94n, the docs page, the real cells, the read side and the closes. REQ-DX-330 closes whole at T94i.
- **Later:** the egress kit's `BROKER_CASES` and `SECRET_CASES` (T97); the real price table and capability snapshot (D-T35-3; T101, T105).
- **Earlier parts:** the meter and the journal (T36), the guard and the admission bound (T43), the kernel's admission (T64), the guard's kinds (T77a), the broker and the secret broker (T59, T60), custody and its report (T32), the operator layer (T31), `createAuthority` (T49), the effect gate (T39, T40).
- **The live closures:**
  - REQ-DX-110 on LV-01 (T101, then T121);
  - REQ-SEC-440, REQ-SEC-447 and REQ-SEC-521 on LV-05 (T104, then T121);
  - REQ-KRN-114 and REQ-KRN-134 on LV-10 (T105, then T121);
  - D-T69-1's spill legs on LV-01 (T101);
  - each run's custody record on LV-08 (T107, T121; D-T32-4).

## Acceptance criteria

- [ ] AC1 — The run's meter and guard (deliverable 1).
  - Over SQLite, the journal's records land on the run store's accounting control stream at a conditioned head, and the unconditioned-sink mutant fails.
  - Each reservation commits before its call's dispatch, and each guard record is accounted by the next account step.
  - One `budget.limit.warned` at 0.8 is recorded once, and the other-fraction mutant fails.
  - The account funds the four token dimensions, and `money:USD` only under an enforced `cost_usd`. The allocation mutant fails.
  - The validator's attempt is admitted by the run's guard.
  - The ADR records the joint-commit reading.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The bound and the tariff (deliverable 2).
  - With the test tariff, the reference agent's run completes under an enforced `cost_usd`.
  - With none, the run is refused `tariff_bound_missing` with no model call.
  - The bound is `conservative` and equals `model`'s estimate's bound. The under-counting mutant fails.
  - No real price is committed.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The broker client's admission-time deps (deliverable 3).
  - An unmatched target's decided record is on the run's stream under `egress`, its target a keyed digest, after its placement's `egress.policy.loaded`.
  - Bindings are compiled from the run's `secret.use` grants, and an ungranted binding is refused naming its grant.
  - A bound secret's value in a knob is refused at compile.
  - The client's admission records, the model placement's `mint` among them, commit after the header group and before the first model call.
  - The model route and its handle are built lazily inside `createRun`. The first model call carries the minted base URL and placeholder. A run that `bind` refuses after the header makes no model call and never resolves the handle. T94d's `identify` and content cases still pass.
  - `ComposedRunSeams.model.credentials` is removed, and the ADR names its sizing and the cases it touches.
  - The two `createRun` wraps compose, and the reordering mutant fails.
  - Three runs use the one sidecar in turn.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T94a AC4 (moved), as deliverable 4 reads it.
  - `secrets.bindings.bound@2` and the report's source are committed, registered after `markerRevisionSources`, with `kind-fields.json` at versions `[1, 2]`.
  - The derived bound fits one store record, and `registry:check` and `schemas:check` read no drift.
  - The gate sizes `contracts` a patch of 0.35, and `egress` as it sizes it, with `sdk`'s range following.
  - T94a AC4's other clauses hold as written there (:457–465).

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Revision 2 on every composed run (deliverable 5).
  - The reference agent, A3 and the conversation definition each commit one `secrets.bindings.bound@2` after the header group and before the first model call, with the model route's binding and every report member.
  - `credentialCensus` finds nothing, and one finding with the bound record withheld.
  - With custody lost, the run is refused `custody_unavailable` with nothing bound.
  - The zero-binding composed case and its mutant moved to T94n with deliverable 8 (ruling 3 for T94e, point 1). AC4 keeps the record-level zero-binding case.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The spill revision (deliverable 6).
  - An over-budget output is stored once and shown as head, tail and one handle, its binding committed in its settle's group as `effects.effect.settled@2`, which `HANDLE_TABLE` folds.
  - A second spill takes the next ordinal, and the unbound-settle mutant fails.
  - T94d's case at `composed-tools.test.ts:317` reads the stored binding in place of the refusal.
  - In `effects`' suite, revision 2 is written only for a call given bindings, and both revisions validate and are read.
  - The forms are new exports only, and `contracts` is a patch of 0.35.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The preview's durable home (deliverable 7).
  - A permitted call's preview is read back from its committed `effects.effect.intended@2` after the run ends, and the revision-1 mutant fails.
  - A revision-1 intent is still read by each reader.
  - `registry:check` and `schemas:check` read no drift.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The credential handle (deliverable 8). **Moved to T94n** by the coordinator's ruling 3 for T94e, point 1; kept as T94n takes it, and not this ticket's to meet.
  - A brokered handle is admitted, and every call records `brokered`.
  - A caller-given `direct` handle is refused `credential_mode_refused` unless the bound operator layer names it, and is admitted, recording `direct`, when it does.
  - Both mutants fail, and no `direct` handle is built.
  - The ADR lists every other model client, or records none at C0.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The composed REQ-SEC-521 check (deliverable 9). **Moved to T94n** by the coordinator's ruling 3 for T94e, point 1; kept as T94n takes it, and not this ticket's to meet. Each placement table row's component runs in its row's process on the running composition. No command of the run sees the sidecar's channel or a keystore root, and the channel-to-sandbox mutant fails. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — The fingerprint refusal (deliverable 10). On the composed run, a command whose environment holds a bound secret's value is refused `secret_in_environment` by the core's guard, naming it, with no process. With the fingerprints unbound, it is not refused by fingerprint. *(deterministic · layer: fixture-verified)*
- [ ] AC11 — Host safety (deliverable 11).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every new test file loads a no-network guard, and every dial is to a loopback stub the test started.
  - No test kills a child it did not start or spawns real `sandbox-exec`, and no real price or credential is committed.

  *(deterministic · layer: fixture-verified)*
- [ ] AC12 — The seam (deliverable 12).
  - A `git diff` against T94d's close (ea57d21) shows changes only where deliverable 12 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` finding.
  - T93's to T94d's tests pass unchanged, except the export lists they hold, the support for the replaced stand-ins and the removed `model.credentials`, and T94d's one spill case. krn-224's `sdk` reading is still pending.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC13 — The records (deliverable 13).
  - D-T32-5 is flipped DONE under the date rule, or carries its met-not-flipped note.
  - D-T36-6, D-T77a-1, D-T59-5, D-T69-5, D-T68-5, D-T61-4, D-T32-4 and D-T94-1 each take their dated note, and the OPEN ones name the rest's insert. D-T36-6's note says the row does not flip on the joint-commit reading alone.
  - One kind D row holds the REC.2 readings.
  - The PR and the run ledger record the move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC14 — Two ADRs, the next free numbers after ADR-303.
  - **The additive record revisions.** It amends ADR-212's record for `secrets.bindings.bound`, settles ADR-297 decision 11, and amends ADR-239's binding note and ADR-302 decisions 3 and 10. It records:
    - T94a's AC8 custody-report items: revision 2 at S4:1007, the rejected header-group alternative, the two-root bound and path cap, the producer seam and `bind`'s empty list;
    - the every-run reading and `bind`'s group against S4:491;
    - the spill revision's form and the gate's settle exports, with T94d's refusal replaced;
    - the intent's revision with the preview;
    - the registration order after `markerRevisionSources`;
    - the semver verdicts for `contracts`, `egress` and `effects`.
  - **The composed run's spend and secret bindings at admission.** It records:
    - the journal's stream, sink and history, and the joint-commit reading (ruling 0 for T94e, point 2);
    - the meter's account, its request key, the allocation per dimension, and the validator's budget admission;
    - the guard factory, as the model path's and the summariser's, and the warn fraction;
    - the bound's labels, the tariff as a typed input, and the price-to-tariff mapping owed (point 3);
    - the per-run broker, each client dep and its binder, the client records' groups and the order at admission;
    - **planned:** the model route and its handle built lazily inside `createRun`, after the model `mint` (ruling 3 for T94e, point 2):
      - the one handle object made before the kernel and the client that delegates once the route is built;
      - the programming error on an early read;
      - `ComposedRunSeams.model.credentials` removed, with its sizing and the cases it touches;
    - the run's outcome when `bind` refuses after the header, and the two wraps' composition;
    - the one-run-at-a-time order, and how a resumed run reconnects, for T94f;
    - the model route's `secret.use` grant;
    - the fingerprints' two uses;
    - the gates' move to T94j and T94m against ADR-297 decision 9, and deliverables 8 and 9's move to T94n (ruling 3 for T94e, point 1): the credential handle's admission with `operatorDirect`'s path from `AuthorityConfig.operator.direct` (ruling 0, point 4), and the composed REQ-SEC-521 check, each T94n's to record;
    - every stand-in it replaces, by ADR-301 decision 12's and ADR-302 decision 12's names, and every clause left to T94f, T94g, T94j, T94m and T94n.
  - Each notes that its items land here by the rulings deliverable 13 names. Each point where the spec, K2, S3, S4, K1 or T3 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC15 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` pending;
  - `pnpm api` drift and semver: `contracts` a patch of 0.35, and `egress`, `effects` and `sdk` as the gate sizes them, each dependent peer range following;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed run's spend and its secret bindings at admission, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and T94n, the split's last insert, closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. The custody report's source and the record revisions are `contracts`', the producer seam `egress`'s, the revisions' writer `effects`', and the meter, guard and journal `budget`'s. `sdk` prices nothing and estimates nothing;
- **enforced safety by default**: a cost ceiling with no tariff refuses the run; the model route carries only the brokered handle minted for the run, and no `direct` handle is built; no model call before the run's records and its `mint` commit; no command whose environment holds a bound secret; no model request through the broker before the lease gate is bound;
- **one ledger identity**: one SQLite store per scope, the accounting stream in the run store's scope, every run's custody record, spill binding and preview on its own stream;
- **secrets**: fake credentials only; no value in a record, a frame back from the sidecar, an argument or the environment; an unmatched target only as a keyed digest;
- **live-first acceptance**: no LV-01, LV-05, LV-08 or LV-10 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, schema ids and frame tags exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two (AC14). Their consumers are:
  - T94f, which resumes the run's journal, guard, broker and record revisions; T94g, whose `checkPrinted` reads the spill binding and whose summariser reserves through the guard; T94j and T94m, which bind the broker's run-time gates over these deps; T94n, which documents them;
  - T95, whose install summary shows the run's credential mode; T97, whose egress kit runs over the composed broker; T98, whose children reach keys through the broker;
  - T101, T104, T105, T107 and T121, which run the legs over the composed run;
  - REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8);
  - SD-122 (T32); SD-082 (T35); SD-066 (T36); SD-075, SD-076 (T43); SD-110 (T31); SD-112, SD-113 (T49); SD-100, SD-190 (T59); SD-101, SD-102 (T60); SD-128 (T64); SD-145 (T90);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182, SD-200 (T94a).
- **Kit:** none. `sdk` is a composition, and its census and S0 are T94i's.
- **The requirement index** (form A, as T94a to T94d use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp.** REQ-SEC-447 is T60's, REQ-KRN-114 T64's, REQ-KRN-134 T77a's and REQ-OBS-306 T36's, and all have landed. This ticket makes their composed bindings, so its PR names each, and their legs are LV-05, LV-10 and LV-01's tickets'. Stamping them would add four `reqindex` warnings naming tickets that already landed. REQ-SEC-440's and REQ-SEC-521's composed bindings (deliverables 8 and 9) are T94n's (ruling 3 for T94e, point 1).
- **Points left to the worker, each recorded in an ADR:**
  - the meter's request key, the allocation per dimension, and the validator's attempt's mapping;
  - whether `warnFraction` is passed or omitted;
  - the bound's evidence and domain, and where `contextWindow` comes from;
  - the groups the broker client's records join, and the run's outcome when `bind` refuses after the header;
  - what a second run that starts while one is open meets;
  - the custody report's subpath, its path cap and the report seam's name (T94a's deliverable 4);
  - the names of the spill settle's and the intent revision's exports;
  - how the test support's scripted exchanges find the run's own route base once `model.credentials` is removed.
- **The model route's handle is a planned decision, not an open point** (the coordinator's ruling 3 for T94e, point 2). Landed `startComposedRun` built the route and the kernel's `credentials` from minted credentials before the header. So deliverable 3 builds the route lazily inside `createRun`, after the model `mint`. It passes the kernel one handle object, made before the kernel, whose fields resolve to the route's brokered handle, and removes `ComposedRunSeams.model.credentials`. The ADR records the form. The stop rule's `kernel` item fires only if the kernel reads the handle before `createRun` resolves.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at ea57d21;
  - ADR-299 to ADR-303's names: `startComposedRun`, `ComposedRunSeams`, `runAdmission`, `runCalls`, `runDecisions`, `buildModelRoute`, `buildRunSandbox` with `RunSandboxRequest.fingerprints`, the spill seam's refusal and the stand-in lists;
  - spec:1743, :1771, :2093, :2170, :2176, :2292 and :3007; S4:315, :491, :699–703 and :1007; S2:1126.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90). A test that dials the broker's listener loads `test/loopback.ts` (chain notes, T94 and T94a).
  - After a sidecar kill, wait for `exit`, then one more tick, before the closed-state asserts (T94a's Notes).
  - A keystore port first called after its sidecar is gone refuses only at its `callTimeoutMs`, 15 s by default (D-T94a-1, reading 6).
  - An additive body revision goes in as `markerRevisionSources` did: a new schema export registered last, the writer at the new revision, and every reader accepting both (chain notes, T94d; ADR-302 decision 4).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
  - Start a command only with at least 5 GiB free, and wait for about 12 GiB before the final gate's matrix (worker ruling 1 for T94d).
- **Size.** This contract's figures give about 1,840 changed lines raw (about 1,610 to 2,090), after both cuts and the lazy route (the coordinator's ruling 3 for T94e, points 1, 2 and 5). That is still over the read budget of about 1,750.
  - **By file:**
    - `contracts`: the custody report's two sources about 80, the spill revision with its settle export about 35, the intent revision about 15, and the registration about 6, so about 136, with the generated files not counted;
    - `kind-fields.json`: about 8;
    - `egress`: revision 2's draft and schema ref, the report seam, the empty list and the census reading, about 70, with about 95 of tests;
    - `effects`: the gate writing both revisions through new exports, with its readers, about 70, with about 90 of tests;
    - `sdk` `src/defaults/`, about 470:
      - the meter and guard about 105, the validator's budget about 20, and the bound and tariff about 45;
      - the per-run broker and its admission deps about 140, the admission order with the model placement's `load` and `mint` and the `createRun` wrap about 45, and the lazy route and handle about 20;
      - the every-run bind about 25 and the spill seam's store and bind about 25;
      - the fingerprints into the compile and the sandbox request about 25;
      - the seam members' removal about 10, and the re-exports about 10;
    - `sdk`'s tests, about 900:
      - the meter and guard about 150, the validator's budget about 30, and the bound and tariff about 70;
      - the broker's admission deps with the connection about 160, the admission order with the wraps' composition about 45, and the lazy route's cases about 35;
      - the custody record over SQLite (T94a's) about 160, and the every-run binding with its census case about 45;
      - the spill case about 60 and the preview read back about 30;
      - the fingerprint refusal about 35;
      - the scan about 15, and the support for the replaced stand-ins and the removed `model.credentials` about 65.
  - **Moved to T94n** (the coordinator's ruling 3 for T94e, point 1): deliverable 9, the composed REQ-SEC-521 check, about 80, and deliverable 8, the credential handle, about 90, with its zero-binding `direct` run. T94n's firm scope rises by about 170.
  - **Recent overruns.** Recent tickets ran 17–90% over their plan checks: T94c landed about 2,627 against its contract's centre of about 1,765, and T94d about 3,250 against about 1,735 (chain notes, T94c and T94d).
  - **The worker's plan-check cut** (ruling 3 for T94e, point 1), to T94n: deliverable 10 whole, its binding with its case, and the validator's budget admission, about 85, each a leaf over parts bound by then; `ComposedRunSeams.validationBudget` then stays a stand-in, and T94n sizes its removal. It would leave about 1,755, at the read budget, the position T94c's contract held at about 1,765. If this ticket's own plan check sizes it raw over about 1,750, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut.
- **The cut that made this insert's scope** (the coordinator's ruling 0 for T94e, point 1).
  - The routed scope was about 1,820 raw. The broker's run-time gates, about 455, left: the lease gate (now T94m's), the decider, a tool placement's `mint` and `revoke`, and the reflection revocation (T94j's).
  - The seam is admission against the run.
  - The two revisions (deliverables 6 and 7) came after it, by the coordinator's ruling 2 for T94g and worker ruling 4 for T94d.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750).
  - The coordinator accepted the eight-way cut it proposed (T94 ruling 1).
  - T94c's drafter found the T94c slice about 3,600 raw, and the coordinator cut it in three, giving this insert spend and secrets (the coordinator's ruling 0 for T94c).
  - This contract's drafter found spend and secrets about 1,820 raw, and the coordinator cut the broker's run-time gates out (the coordinator's ruling 0 for T94e).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-01: by the coordinator's worker ruling 1 for T94g of 2026-12-01 (`2026-12-01-T94g-worker-ruling-1.txt`, a gitignored work file, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`), where this contract gives T94g D-T69-5's later request (`checkPrinted` over this ticket's binding) or `model.call.requested` revision 2 (:337, :363, :535), read T94g.1, the run-time insert at chain row 95g after T94g (`095g_T94g.1__context-plane-composition.md`). Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the decider, a tool placement's `mint` and `revoke`, the reflection revocation and the egress ask (:22, :194, :331, :357, :535, :592), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract gives T94k skills, MCP and trust, or D-T82-4's `PlacementCredentials` clause (:120, :360, :367), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Where its note of 2026-12-01 gives T94k the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close (:604), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T82-4 whole, or D-T82-4 less its refresh clause, that clause is T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z): each MCP connection refreshed before each model request, the changed surface recorded before it with its `refresh_prefix` edit and install check, and each changed summary appended, never rewritten, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what the notes above give T94k.2, a skill script's execution (D-T81-5's script clause) goes to a later insert with an `authority` change, and the budget notice (D-T67-3's notice clause) to T94o (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), points 3 and 7. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, a gitignored work file, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`), point 5, where this contract or its notes give T94l D-T70-8's decider-path `checkSecretUse` clause (:120, :359), read T94l.1, the run-time insert at chain row 95l after T94l (`095l_T94l.1__flow-facts-and-secret-use.md`). Content release and data governance stay T94l's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 6 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-6.txt`, a gitignored work file, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`), point 1, where this contract or its notes name T94m for the client's `turn` or `interrupt`, the refusal count by turn, the third same-reason refusal's turn interrupt and the cases that reach one, or the in-flight stop (D-T94h-1), read T94m.2, the run-time insert at chain row 95m of `00_MANIFEST.md` after T94m.1 (`095m_T94m.2__turn-and-interrupt.md`). The lease gate, with the in-child `leases` and `estimate` and the client's `renew`, stays T94m's (`095m_T94m__lease-gate.md`). Until T94m.2 lands, no `turn` is pushed and `interrupt` stays unbound. Nothing else here changes.

> Amended 2026-12-07: where the worker's plan-check cut gives T94n deliverable 10, the fingerprint refusal with its binding and its case (:280–284, :445), and the validator's budget admission (:141, :147), which the coordinator's worker ruling 1 for T94e (`2026-11-30-T94e-worker-ruling-1.txt`, a gitignored work file, SHA256 `95935dd433a5ca0d6370cdff52a44a7ade5f8f8099ca2f311ac43f2e921f4ce6`) took as cut 1 (:590), read T94n.3, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.2b (`095n_T94n.3__real-backend-containment.md`), by the coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`) with its plan `plan-r2.md` § 3. If T94n.3's conditional cut is taken, the validator's budget admission is T94n.8's, and `ComposedRunSeams.validationBudget` stays the listed stand-in until then. Nothing else here changes.

> Amended 2026-12-09: where this contract gives T94n its deliverables 8 and 9, the credential handle with deliverable 5's zero-binding composed case and the composed REQ-SEC-521 check (:225, :255–279, AC8, AC9, and the Notes at :361 and :588), read T94n.8a, the run-time insert at chain row 95n of `00_MANIFEST.md` after FIX.2 (`095n_T94n.8a__placements-and-credentials-checked.md`; see that manifest's `## Plan extensions` line of 2026-12-09T00:23:39Z). The coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, a gitignored work file, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`) gave them to unit 9 of its plan, and the coordinator's ruling 1 for T94n.8 (`2026-12-07-T94n.8-ruling-1.txt`, SHA256 `16f2260e6851b25af410f5cbdf9dd47cb63dbbcbd063138bea75fe065b4150e5`) gave them to T94n.8a. By the coordinator's ruling 1 for T94n.8a (`2026-12-07-T94n.8a-ruling-1.txt`, SHA256 `a47fa19f17c5e590dc26be11302c1c7204400ba05ea8ac16d8dd30a092d64a20`), point 1, `operatorDirect` is read from the operator layer recorded on the run's `authority.grants.bound` record, on the start and the resume alike, not from `AuthorityConfig.operator.direct` (:257). So the admission is in the run broker's admission, which reads that record, and not in `buildModelRoute` (:256). The handle is a caller-given named member, and none is built (:261). `admitCredentialHandle` is called only for a route that carries that member, not once for each run (:256); a brokered route's mode is its handle's kind, recorded `brokered` (:265). Nothing else here changes.
