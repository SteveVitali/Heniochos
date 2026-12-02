# T94l — Content release and data governance on the composed build: the export's release and provenance, governance and erasure

- **Sequence:** 95l of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1, T94k, T94k.1, T94k.2, T94k.3
- **Run:** `implement-spec spec=docs/tickets/095l_T94l__content-release-and-governance.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is one of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1).
- T94 kept the surface (ADR-296). T94a built the custody+broker sidecar and the policy-file reader (ADR-297, ADR-298). T94b assembled `LiveCoreComposition`, its start order and the host port (ADR-299).
- T94c started the composed coding run (ADR-300, ADR-301). T94d bound the tools plane, the model ports and the decision point (ADR-302, ADR-303). T94e bound spend and the broker at admission (ADR-304, ADR-305). T94f bound resume and takeover (ADR-306 to ADR-308).
- T94g and T94g.1 bound the context plane (ADR-309, ADR-310). T94h bound the engine (ADR-311, ADR-312). T94i bound the `eval` field and S0 (ADR-313 to ADR-315).
- T94j bound the approval flows (ADR-316, ADR-317), and T94j.1 the broker's run-time gates (ADR-318).
- T94k bound the instruction set (ADR-319); T94k.1 trust, MCP and the kernel's late admission (ADR-320, ADR-321); T94k.2 skills, the static prefix and MCP list changes (ADR-322); and T94k.3 the `sdk` census (ADR-323).

T94 ruling 1 gave "the engine, content and governance" one slice (then lettered T94f). The coordinator's ruling 0 for T94c re-lettered it T94h, and its ruling 0 for T94h cut it at the engine's seam: T94h kept the engine, and content release and data governance came here, to T94l at row 95l, with D-T70-8's decider-path clause (point 7). Since then:
- the coordinator's ruling 0 for T94l moved D-T50-4's custody facts to T94m;
- its ruling 2 for T94l re-priced the scope at 7ec430fe and had it cut before review: **T94l.1** (new, at row 95l directly after this ticket) takes T70's flow facts and the secret-use check on T94j.1's decider (D-T70-8's flow-fact, segment, rebind and decider-path clauses), and **T94m** takes D-T84-5's `authorize` and restore ports;
- its ruling 3 for T94l, applying review 2, moved **the disclosure gate and the plaintext cases** to T94l.1 too (D-T70-8's disclosure clause), so a plaintext export is refused here until T94l.1 lands (Notes, "Size").

The split's last insert, T94o, closes D-T94-1 and REQ-DX-110 (D-T94-1's dated notes). This ticket:
- binds `content/export`'s release over T70's `createContentRelease`, with the principal's own credential and an explicit export configuration, refusing a plaintext export until T94l.1 (D-T79-8's release and export clauses; D-T79-6's credential on the release; D-T70-8's release clause);
- records each export with its destination in T71's provenance index, through one new `ledger` export in `governance.ts` (D-T79-7);
- binds T71's governance module and T83's erase coordinator over the real store, custody's per-scope ports and the host, and exposes both for T95's flows (D-T71-6, D-T83-3, and D-T50-4's `erasureBody` clause).

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). The one mechanism this ticket adds is the export's provenance, a new `ledger` export in `governance.ts`. `Governance` and `GovernanceDeps` keep their printed signatures, and no peer range moves (ruling 1 for T94l, point 2).

This ticket is inserted at run time after T94k.3. Its contract is re-cited at 6d43787, T94k.3's close (PR #136), where T94c to T94k.3 have landed (the coordinator's ruling 4 for T94l). The worker re-confirms:
- every file, symbol and line against the tree T94k.3's close leaves;
- every T94 to T94k.3 name against that ticket's ADRs and landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the owed-row table's rows for this ticket's ids (L84, L85, L92–94, L99);
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "MOVES TO SEVEN RUN-TIME INSERTS", its "engine, content and governance" entry;
  - the coordinator's ruling 0 for T94c, `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`: the re-lettering (point 1);
  - the coordinator's rulings 0 and 1 for T94h, `docs/planning/work/_coordinator/2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a` (point 1, the cut to this ticket; point 7, D-T70-8's decider-path clause), and `2026-11-30-T94h-ruling-1.txt`, SHA256 `27f569b96768d55418e919d5c1f83b307494ce0c061a597fe939744a08356835` (point 4, T94f's restore-port lines carried to this ticket);
  - the coordinator's rulings 0 to 3 for T94l, each under `docs/planning/work/_coordinator/`:
    - `2026-11-30-T94l-ruling-0.txt`, SHA256 `87b74028150d02f4435eaaed4f7af02b5e89919178db838c4db9b4f001755dc1` (point 2, D-T50-4 to T94m; point 3, the settled readings);
    - `2026-11-30-T94l-ruling-1.txt`, SHA256 `c9e0e9f385ef128d8f32f187be01344ebd64b9f08c41710b4168116804dcd315` (point 2, new exports, not members; point 5, the export reservation), with review 1, `docs/planning/work/BUILD/inserts/T94l/review-1.md`, SHA256 `10ca5c04f7e9900f9aea8b29b4b5845d52773c91abb2db9a9627f304ffab34ea`;
    - `2026-12-02-T94l-ruling-2.txt`, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8` (the reading point at 7ec430fe; point 3, the census; point 5, the cuts before review; point 6, the versions);
    - `2026-12-02-T94l-ruling-3.txt`, SHA256 `6a2c833c900954cb34e39de79a51e02cb7ab3356797eee210d7415f56d1c5bb3` (point 2, the guarded identity, the reservation in `decide`, and no second meter; point 3, the disclosure gate and the plaintext cases to T94l.1), with review 2, `docs/planning/work/BUILD/inserts/T94l/review-2.md`, SHA256 `f1dfb1bc9560b3142a9a974a251f969210ff853447d5b7ef1c6fe758b7b4c6b6`;
    - `2026-12-02-T94l-ruling-4.txt`, SHA256 `56a7e59415ae789d739852083ce23d038968249e5759a4645ddd680e09da07c0` (the reading point at T94k.3's close, 6d43787; the census re-confirmed; ADR-324 and ADR-325);
  - D-T94-1's dated notes at 6d43787: T94o is the split's last insert and closes the row and REQ-DX-110.
- **What T94 to T94k.3 landed** (re-confirm each by name):
  - ADR-296 (decision 3, the export classes); ADR-299 (decision 2, the `keystore()` and `store()` fields);
  - ADR-311 (decision 1, `startEnginePlane` and `LiveRuns`; decision 3, the run host; decision 4, one content port per erasure scope, through which governance must destroy; decision 8, the credential, its close and the closed-session check; decision 10, the content read, the owner index, and `release` and `provenance` as listed stand-ins naming this ticket);
  - ADR-318 (decision 4, an egress ask from the unmatched default refused `mint_without_ask`; no case here relies on an approved egress grant);
  - ADR-323 (decision 1, `startCensusRun` over the start's own `startRun` and `buildRun`; decision 4, the five `RunEnv` seams; decision 7, the registered entries, the parts the start binds on the run; decision 8, the world's stand-ins for the custody port and `EgressBrokerHandle`; decision 9, the 60 s cap; its Consequences: each later insert's new `RunEnv` seam, registered entry or shipped component joins `test/census.ts`).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - for the bindings, each owned by its landed ticket:
    - [REQ-DX-213](../2_canonical_spec.md#req-req-dx-213) (spec:2991), [REQ-DX-214](../2_canonical_spec.md#req-req-dx-214) (spec:2992) and [REQ-POS-215](../2_canonical_spec.md#req-req-pos-215) (spec:3045);
    - [REQ-SEC-711](../2_canonical_spec.md#req-req-sec-711) (spec:2315) and [REQ-SEC-713](../2_canonical_spec.md#req-req-sec-713) (spec:2317);
    - [REQ-RUN-222](../2_canonical_spec.md#req-req-run-222) (spec:1506), [REQ-RUN-225](../2_canonical_spec.md#req-req-run-225) (spec:1509), [REQ-RUN-227](../2_canonical_spec.md#req-req-run-227) (spec:1511) and [REQ-ARCH-929](../2_canonical_spec.md#req-req-arch-929) (spec:1215);
    - [REQ-PLAT-527](../2_canonical_spec.md#req-req-plat-527) to [REQ-PLAT-533](../2_canonical_spec.md#req-req-plat-533) (spec:2565–2571), REQ-PLAT-528's export reservation (spec:2566) among them; [REQ-PLAT-530](../2_canonical_spec.md#req-req-plat-530) (spec:2568), through `erasureBody`.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate) and T94a to T94k.3.
- **The style guide:** `docs/contributing/style.md` (AC11).
- **Code** (at 6d43787; re-confirm against the tree the worker starts from):
  - **The semver gate** (`tooling/api/semver.mjs:175–181`): an exported declaration whose print changes sizes `signature-changed`, major, so a new member of a printed interface, even an optional one, is that.
  - **The versions at 6d43787:** `sdk` 0.12.1, `tools` 0.4.2, `ledger` 0.17.0, `contracts` 0.35.3. `sdk` peers `ledger ^0.17.0` (`packages/sdk/package.json:46`).
  - **The engine plane** (`packages/sdk/src/defaults/composed-engine.ts`): its custody input, `keystore` and `retire` only (:137); the run host, with `held` by run id and `handles()` (:181, :193–194); the guarded identity, whose closed-session check refuses `not_authenticated` (:279–295); the owner index from each run's `ledger.run.created` (:333–343); a run's exit retiring its scope's port (:416–428); and `contentMethods`, whose controlled read retires a scope's port that no driven run holds (:583–594), with `release` and `provenance` bound to the listed stand-in `unbound` (:580–582, :595, :597).
  - **Custody's per-scope ports** (`packages/sdk/src/defaults/roles.ts`): `CustodyStart.scoped` and `retire` (:61–71, :248–265); the `kek-file` provider (:215); the `keystore()` field (`live.ts:98, :250–253`). Custody counts a scope epoch's holders by their leases (`keystore/src/custody.ts:871–873`).
  - **A started run** (`packages/sdk/src/defaults/composed-run.ts`): `StartedRun`, which keeps the run's approvals and egress off `ComposedRun` (:325–330); the recorded placements recovery's fence stops (:278); and the run sandbox's `fence` (:1096).
  - **The engine's content methods** (`packages/kernel/src/content.ts`): `ReleasePort`, whose `open` takes no credential, `ExportDecision` and `ExportChannel` (:46–80, :79), `ExportRecord` (:82–91), `ContentMethodDeps` with `release`, `exports` (ids only) and `provenance` (:92–111, :106–107), the `export_unconfigured` refusal (:204–208), the release's `decide` with the principal's credential, and a refused `decide` answered refused (:215–229), a refused `open` answered `accepted` with `stopped` and `items: 0` (:232–248), and a provenance failure thrown as an unknown outcome (:241–245).
  - **Authority** (`packages/authority/src`):
    - `release.ts`: `ReleaseDeps` with `deliver` by recipient (:123–143, :139), `ContentReleaseAuthority` with `revoke` and `covers` (:144–156), `createContentRelease` (:295), `decide` asking the identity first (:328–335), the held decisions in memory (:299, :394–400), and `covers` (:498–510);
    - `identity.ts:105–120`, `LocalIdentity.authorize`.
  - **The vocabularies** (`packages/contracts/src/authority/vocabulary.ts`): the principal actions `content.export` and `data.erase` (:269, :281); `FLOW_LIMITS.selection`, 32 (:443); the erasure reservation classes, `export` among them (:462–468).
  - **The ledger** (`packages/ledger/src`):
    - `governance.ts`: the one writer of the `data.*` facts (:22–23), `GovernanceDeps` with `stop` as the kernel's cancel (:176–196, :184), `Governance`, whose `erase` takes no session (:237–304, :239–242), `createGovernance` (:377), a policy change refused without `authorize` (:440–450), the reads and copies a call makes of a scope's content (`redact` :739, `copy` :795, `exportRuns` :857), `erase`'s external copies (:709–716), `copy`, which is in-store only (:784–815), `exportRuns`, which reads every record and ref of whole runs and names the delivered items' scopes (:816–905, :872–875), and `holdRestored`, refused `seam_missing` with no restore ports (:938–942);
    - `ledger.ts`: `governanceSystem`, the governance writer, internal to the package (:503–518), and the guard that refuses any other `data.*` producer (:725–735);
    - `erase.ts`: `EraseAuthorize` (:90–97), `ComputeStop` (:99–102), `ErasureDestination` (:104–115), `EraseCoordinatorDeps` (:116–120), `ReserveRequest`, which takes the principal's session (:132–140), `EraseCoordinator` (:180–191), `createEraseCoordinator` (:215–220) and `reserve`, which authorizes `content.export` over that session (:693–739, :712);
    - `journal.ts:20`, `scopeJournal`.
  - **The provenance body** (`packages/contracts/src/sources/bodies.ts:598–624`): `heniochos/ledger/copy-published@1`, at most 16 source scopes (:608), whose external destination carries an `id("destination")` (:613), a profile digest and a loss-report digest.
  - **Keystore** (`packages/keystore/src/keystore.ts`): `CustodyKeystore` (:174–195) and `erasureAppliedBody` (:210–238).
  - **The registry:** `tooling/registry/kind-fields.json`, `content.disclosure.authorized` (:25) and `data.copy.published` (:29).
  - **Compute:** `packages/contracts/src/compute/index.ts:80`, `ComputeFence`.
  - **The engine's registry** (`packages/contracts/src/engine/registry.ts`): `ENGINE_METHODS`, which holds no erase or retention method.
  - **The test support:** `packages/sdk/test/live-support.ts:34–39`, T85's local profile with custody `kek-file`.
- **`DEFERRALS.md` rows** (each in full, at 6d43787):
  - this ticket's: D-T79-7; D-T79-8 (its release and export clauses); D-T79-6 (its credential on the release); D-T70-8 (its release clause); D-T71-6; D-T83-3; D-T50-4 (its `erasureBody` clause); D-T94-1;
  - for the boundary only: D-T70-8's disclosure, flow-fact, segment, rebind and decider-path clauses (T94l.1's); D-T84-5's `authorize` and restore ports (T94m's) and its gate (met by T94f and T94h); D-T50-4's custody facts (T94m's); D-T83-1, D-T83-2, D-T83-4 and D-T84-1 to D-T84-7 (the legs and the REC.2 readings).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T70, T71, T79, T83 and T84, the sections for T94c to T94k.3 (T94h's one content port per erasure scope, T94j.1's decider, T94k.3's census), and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T31 (ADR-136, ADR-138); T50 (ADR-189); T61 (ADR-217); T70 (ADR-240); T71 (ADR-241, ADR-242, ADR-243); T79 (ADR-262); T83 (ADR-275, ADR-276); T94 to T94k.3 (ADR-296 to ADR-323).

## In scope — deliverables

1. **The content release** (D-T79-8's release clause; D-T70-8's release clause; D-T79-6's credential on the release; REQ-DX-214, REQ-SEC-711, REQ-SEC-713).
   - **One release authority per store scope.** `createContentRelease` (`release.ts:295`) is built once in the engine plane over the started store, with `ReleaseDeps` (`release.ts:123–143`):
     - `identity`, the engine's guarded identity (`composed-engine.ts:279–295`; ADR-311 decisions 1, 8 and 10);
     - `journal` and `stream`, `ledger`'s `scopeJournal` (`journal.ts:20`) under producer `authority`, and the principal's authority journal stream, which the ADR names (`content.disclosure.authorized` is a control-stream kind, `kind-fields.json:25`);
     - `generations`, the current tuple and each item's current epoch or `erased` from the store's erased scopes, as the ADR states;
     - `decrypt`, the store's controlled read, the only path to plaintext. Like the engine's content read (`composed-engine.ts:586–592`), it retires the scope's port afterwards unless a driven run holds it;
     - `deliver`, deliverable 2's adapters, routed by `recipient.id` (`release.ts:139`). Under the interim neither `decrypt` nor `deliver` runs here, since `open` follows only a plaintext decision (`content.ts:232–237`); T94l.1's plaintext cases exercise both, the port's retirement after a decrypt among them (notes.md § 11.5).

     That one instance is `contentMethods`' `release`, through an adapter to `ReleasePort` (`content.ts:46–80`), and governance's `release` (deliverable 4). So `covers` answers one set of held decisions. T94l.1's gate and secret-use check take the same instance by the name the ADR gives.
   - **The credential.** The release's `decide` authorizes the credential `contentMethods` passes, the engine's `credential` for the principal (`content.ts:215–225`), through the guarded identity before anything (`release.ts:328–335`). A session the client's close dropped is refused, and nothing is recorded (ADR-311 decision 8).
   - **Plaintext waits for T94l.1** (the coordinator's ruling 3 for T94l, point 3). The `ReleasePort` adapter's `decide` refuses a `plaintext: true` request first, before any reservation and T70's `decide`, with a typed code the ADR names, so nothing is recorded or decrypted (`content.ts:226–229`). A reference-only export passes. T94l.1 replaces this refusal with the disclosure gate (notes.md § 11).
   - **The stand-in goes.** `release` stops being the engine's listed stand-in (`composed-engine.ts:580–582, :595`).
   - **The tests,** on the composed engine over the real SQLite store under a per-test temporary root and T94a's sidecar:
     - without `plaintext: true` the decision is reference-only and nothing is decrypted; with `plaintext: true` the export is refused before `open` with the ADR's code, and nothing is recorded or decrypted. A byte scan of every frame, event body, receipt and error then finds no credential and no plaintext;
     - a dropped session's credential is refused before the identity is asked, with nothing recorded.
2. **The export configuration** (D-T79-8's export clause; REQ-POS-215).
   - `contentMethods`' `exports` is an explicit composition input: a list of destinations, each with its delivery adapter. The default is none, so an unconfigured build still refuses every export `export_unconfigured` before any release call (`content.ts:204–208`). `contentMethods` takes the ids (`content.ts:106–107`), and the release's `deliver` routes each chunk by `recipient.id` (`release.ts:139`). The engine role's start refuses a destination id that repeats or fails the body's `id("destination")` (`bodies.ts:613`), so no export can deliver and then fail its provenance.
   - The ADR names the input, its home on the composition (one optional member of `LiveCoreDeps` or `LiveCoreConfig`, `live.ts:70–86`; the latter is I-JSON, so it holds no adapter), and how REQ-POS-215's "recorded on the ledger" is met: each export's decision and provenance record name its destination (deliverable 3).
   - **The tests:**
     - a configured fixture destination under the test's temporary root takes a reference-only export, decided and recorded, and receives no byte; a destination not in the list is refused `export_unconfigured` with no release call. T94h's default-refusal case holds unchanged;
     - a configuration with a repeated id, or one failing `id("destination")`, is refused at the engine role's start, and no engine starts.
3. **The export's provenance** (D-T79-7; REQ-DX-214's provenance clause; REQ-RUN-227).
   - **The export.** `contentMethods`' `provenance` records each export's `ExportRecord` (`content.ts:82–91`) as T71's `data.copy.published` on the system stream: the destination, the delivered items' erasure scopes as sources, the item count, the principal and the purpose. One new `ledger` export in `governance.ts` does it. It appends through the governance writer (`governanceSystem`, `ledger.ts:503–518`), so the one-writer rule holds, and `Governance` and `GovernanceDeps` keep their printed signatures (ruling 1 for T94l, point 2). It is red first. It is needed because:
     - the `data.*` facts have one writer, and any other producer is refused `governance_writer_only` (`governance.ts:22–23`; `ledger.ts:725–735`);
     - `copy` records an in-store copy only (`governance.ts:784–815`);
     - `exportRuns` exports whole runs' records, and an `include` profile needs a current release for every ref those runs hold (`governance.ts:816–905`), so it cannot record a selection of items.
   - **The body.** `copy-published@1` fits as it stands: an external destination with its id and the profile and loss-report digests (`bodies.ts:606–624`). So `contracts` does not change. The ADR states what the two digests cover for a content export, which the decision record beside it binds.
   - **The bound.** The release admits 32 items (`vocabulary.ts:443`), but the body holds at most 16 source scopes (`bodies.ts:608`), and provenance is recorded only after delivery (`content.ts:232–245`). So the `ReleasePort` adapter refuses `bounds_exceeded` a selection over 16 source scopes before any reservation and `decide`.
   - **The stand-in goes.** `provenance` stops being the engine's listed stand-in (`composed-engine.ts:597`).
   - **The tests:**
     - in `ledger`'s suite, on memory and SQLite in the kit's form: the export appends one `data.copy.published` whose sources are the delivered items' scopes, none for a reference-only export, as D-T79-7 and `exportRuns` read them (`governance.ts:872–875`), and `foldSystem` lists the export and its destination; a selection over the body's caps is refused before any append;
     - on the composed engine: each reference-only `content/export` is in the provenance index beside its `content.disclosure.authorized` record, naming its destination and no source scope. A later erasure's external copies are T94l.1's case, with plaintext (notes.md § 11.2);
     - a selection over 16 source scopes is refused `bounds_exceeded`, and nothing is recorded or decrypted;
     - a provenance append that fails answers an unknown outcome, never `success` (`content.ts:241–245`).
4. **Governance** (D-T71-6; D-T50-4's `erasureBody` clause; REQ-RUN-222, REQ-RUN-225, REQ-RUN-227, REQ-ARCH-929, REQ-PLAT-530).
   - `createGovernance` (`governance.ts:377`) is built once in the engine plane over the started store, with `GovernanceDeps` (`:176–196`):
     - `keystore`, custody's per-scope provider, `CustodyStart.scoped` (`roles.ts:61–71, :248–265`), which the engine plane's custody input (`composed-engine.ts:137`, now `keystore` and `retire` only) gains. Governance must destroy through the same per-scope port the scope's writer and reads use, or an erase is blocked `scope_in_use` (ADR-311 decision 4);
     - `erasureBody`, keystore's `erasureAppliedBody` (`keystore.ts:210–238`);
     - `stop`, the held handle's `cancel`, the kernel's cancel that D-T71-6 and `governance.ts:184` name, found through the run host's `held` by run id (`composed-engine.ts:181, :193`). A run this engine does not drive is left to the lease;
     - `release`, deliverable 1's `covers`;
     - no `authorize`. Its binding is T94m's (D-T84-5), so until T94m lands every policy change is refused (`governance.ts:440–450`).
   - **Every in-store copy goes through `Governance.copy`.** The worker greps the composition for content written into an erasure scope other than its source's. Each such write is routed through `copy`, and the ADR records the result, an empty list included. T94k.2's skill deliveries and T94k.1's server identities are keyed content in the run's own scope (T94k.1's and T94k.2's ledger lines, § 8), so they are run content, not copies. No scope's keys outlive a governance call: each exposed call that reads or copies a scope's content (`redact`, `copy`, `exportRuns`; `governance.ts:739, :795, :857`) retires the port of each scope it opened afterwards, a copy's target scope among them (`copy` seals into it, `ledger/src/content.ts:598–599`), unless a driven run holds it, as the engine's read does (`composed-engine.ts:586–592`).
   - **The tests,** on the composed engine over SQLite and T94a's sidecar:
     - erasing a composed run's scope after the run exits destroys its keys through the scope's port and records `ledger.erasure.applied` from the real receipt before custody answers. Its content then reads `erased`, and the run's chain still verifies;
     - a mutant that destroys through the main port while the scope's port still holds its lease is blocked `scope_in_use`; the case keeps that port open, since the run's exit retires it (`composed-engine.ts:416–428`) and custody then counts no holder (`keystore/src/custody.ts:871–873`);
     - a live run in the scope is asked to stop through the host, and the quiesce is `blocked` until its stop is observed;
     - with custody lost, an erase refuses, and nothing is destroyed.
5. **The erase coordinator, and the export reservation** (D-T83-3; REQ-PLAT-527, REQ-PLAT-528, REQ-PLAT-529, REQ-PLAT-531, REQ-PLAT-533). **This deliverable is the conditional plan-check cut** (Notes, "Size").
   - `createEraseCoordinator` (`erase.ts:215–220`) is built over the store and deliverable 4's governance, with `EraseCoordinatorDeps` (`:116–120`):
     - `authorize` (`:90–97`), over the engine's guarded identity (`composed-engine.ts:279–295`), so a session the client's close dropped is refused `not_authenticated` first (ADR-311 decision 8): the auth session's current generation, the principal's ownership of every scope through the engine's owner index (`composed-engine.ts:333–343`), and the `data.erase` or `content.export` action (`vocabulary.ts:269, :281`);
     - `compute` (`:99–102`), each holder's run sandbox `fence` (`composed-run.ts:1096`), or the fence over its recorded placements (`:278`), answering `none` only for a run that placed no compute;
     - `destinations` (`:104–115`): deliverable 2's configured export destinations, each with its `erase` outcome, and the backups, caches and raw batches the composed build has. The ADR lists each kind, and names each with no C0 instance for REC.2.
   - **Every in-store copy goes through `reserve`,** then `Governance.copy`, as deliverable 4's grep finds them.
   - **The export reservation** (REQ-PLAT-528; ruling 1 for T94l, point 5). `reserve` takes the class `export` with an external destination (`erase.ts:132–140, :693–739`; `vocabulary.ts:462–468`; spec:2566). A `content/export` reserves its source scopes before `open`, so a frozen scope refuses it `scope_frozen`, or the ADR says why not, for REC.2. Only the adapter's `decide` receives the principal's credential (`content.ts:215–225`; `open` takes none, `:79`), so the reservation is made within that call, with that credential as its session and the destination's id as its external destination, and no credential is kept for `open`. The ADR states whether it precedes the release's `decide` or follows it, revoking the recorded decision on `scope_frozen`.
   - **The tests,** on the composed engine over SQLite:
     - an erase of a scope with a parked run, a live run that placed compute, and an export records each phase in order, and its receipt reports the compute stop and each destination's outcome;
     - a session of another principal, a session the client's close dropped, a stale session, or a session whose ceiling lacks the action is refused before any record;
     - a closed session's erase, and its export's reservation, are each refused `not_authenticated` before any record (the coordinator's ruling 3 for T94l, point 2);
     - a live run whose compute stop is unobserved records `data.erase.blocked` and destroys nothing, and a mutant `compute` that answers `none` for a placed run fails that case;
     - an export of a frozen scope is refused `scope_frozen` before `open`, or the ADR's reading holds.
6. **The composition's surface** (REQ-DX-110).
   - The composition exposes the governance module and the erase coordinator for T95's flows, by the names the ADR gives, since neither has a C0 engine method (`ENGINE_METHODS`). They are additive `sdk` exports under `src/defaults/`, each classed as assembly code for T94's no-mechanism check, as the semver gate sizes them.
   - **The test:** each exposed member is the composition's bound instance over the started store, and none exists before the store role starts. Until T94m, the exposed governance refuses `override` and `restrict` `authority_unavailable` and `holdRestored` `seam_missing`, appending nothing (`governance.ts:440–450, :907–928, :938–942`).
7. **Host safety** (START's rules).
   - **No network and no model call.** The model route is T94b's over `replayExchanges`, with placeholder headers. Every test file, and every child a test forks that dials, loads a no-network guard first, `sdk`'s where it has one. No case here dials the broker.
   - **Fake credentials only** (`fakeCredential`, T3's convention). Custody is the `kek-file` provider under the test's root (`test/live-support.ts:34–39`; `roles.ts:215`), never the OS keychain.
   - **No real home, environment or policy files.** Every root, home, policy file, store, export destination and backend state root is under a per-test temporary root, removed after. No test passes Node's own environment object.
   - **Children.** A child is killed only by the test that started it, by its pid or the process groups the fence registry recorded.
   - **Real `sandbox-exec`** runs only in `tooling/test/`, in T89a's pattern. This ticket adds no such case.
   - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules. Its `homedir()` mutant still fails it.
8. **What moved before review** (rulings 0, 2 and 3 for T94l). This ticket binds none of these:
   - **T94l.1** (new, at row 95l directly after this ticket):
     - T70's flow facts on every composed run, each model request covered over T94g.1's assembled segments, and a resumed run's facts rebound;
     - `checkSecretUse` on T94j.1's decider through new `egress` exports (D-T70-8's flow-fact, segment, rebind and decider-path clauses; the form of rulings 0 and 1 for T94l). Its design is this contract's earlier deliverables 5 and 6, in the round-2 draft (SHA256 `1f5d62b0bb561b4564b4b54cb7b28ff8ce3a336d79d1051223397bdbc252f518`), with review 1's findings 2 to 4;
     - the disclosure gate and the plaintext cases (D-T70-8's disclosure clause; REQ-SEC-716), whose text is in notes.md § 11, byte for byte.
   - **T94m:** D-T84-5's `authorize` for `data.policy` and the restore ports (the round-2 draft's deliverable 9), beside D-T50-4's custody facts.
9. **The seam, and the stop rule.**
   - **This ticket adds:** deliverables 1 to 7, their tests and two ADRs (AC10).
   - **It changes only these, each as its deliverable states:**
     - in `ledger`, deliverable 3's one new export in `governance.ts`, its tests and version: `export-added`, a patch of 0.17.0;
     - `sdk`'s `src/defaults/` and its tests, the engine plane's custody input among them, and additive `sdk` exports for deliverables 2 and 6. `sdk` moves as the semver gate sizes it from T94k.3's close, 0.12.1, and a pre-1.0 major is approved (ruling 2 for T94l, point 6).
   - **It changes none of these:**
     - any export, value or test assertion ADR-296 to ADR-323 name, beyond replacing the engine's two listed stand-ins, adding this ticket's exports in T94's form, and deliverable 2's one optional input member, whose print change the semver gate sizes;
     - the print of `Governance`, `GovernanceDeps`, `CustodyKeystore` or `EgressBrokerHandle`;
     - any `src` under `contracts`, `kernel`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `tools-mcp`, `verify`, `context`, `compose`, `deployment`, `sandbox`, `strategies`, `instructions` or `testkit`; `tooling/registry/kind-fields.json`; `ledger` beyond the export above;
     - any peer range, `sdk`'s `^0.17.0` on `ledger` among them; T93's or T93a's data; any plan digest;
     - `sdk`'s dependencies, `package-graph.csv` or `pnpm-lock.yaml`;
     - `packages/sdk/README.md` (T94o's);
     - `packages/sdk/test/census.ts`'s rows, seams and registered entries (the census reading below).
   - **The census** (T94k.3, ADR-323; rulings 2 and 4 for T94l). At 6d43787 the census passes for `sdk`, and krn-224 reads it passed. This ticket keeps it passing with no change to `test/census.ts`:
     - **no shipped cell gains a component**, since the export, governance and the coordinator are no plan's instances;
     - **no `RunEnv` seam is added** to the five the kernel calls (`decide`, `budget`, `model`, `effects`, `exec`; ADR-323 decision 4). Every binding here is made in the engine plane at the engine role's start. Where one needs a driven run's sandbox fence, which `buildRun` builds (`composed-run.ts:1096`), it reads it through an internal `StartedRun` member (`:325–330`), as the run's approvals are kept. That is no `RunEnv` seam and no counted call, so a census run's work and timing are unchanged;
     - **no stand-in member is needed** in the census world (ADR-323 decision 8). The world drives `startCensusRun` over `startRun` and `buildRun`, never the engine plane, and this ticket adds no member to `CustodyKeystore` or `EgressBrokerHandle`. The engine plane's custody input gains `CustodyStart.scoped`, which already exists;
     - **no new registered entry is required.** ADR-323 decision 7 registers the parts the start binds on the run. `createContentRelease`, `createGovernance`, `createEraseCoordinator` and the new `ledger` export are bound in the engine plane, not on a run. If the worker registers any of them, its production call site is `startEnginePlane`, reachable from `src/index.ts`, as the gate checks (ADR-323 decision 7).

     If the worker adds a member to either stand-in's type, that member joins the stand-in, as ADR-323's Consequences say.
   - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases:
     - a form here sizes `signature-changed` in `ledger`;
     - no export form holds for the provenance (ruling 1 for T94l, point 2); only a breaking form goes to the operator;
     - the provenance export cannot record a selection without a `contracts` change, which is the operator's (ruling 2 for T94l, point 6);
     - governance cannot destroy through the per-scope port;
     - no fence is reachable for a placed run's compute stop;
     - a T94 to T94k.3 name is missing, or behaves otherwise than its ADR states.
10. **Records.**
    - Two ADRs (AC10).
    - **The deferral rows** (AC9):
      - **Flipped DONE** under the date rule, or carrying their met-not-flipped notes: D-T79-7, D-T71-6 and D-T83-3; D-T79-8 and D-T79-6, whose other clauses T94h's and T94j's notes record met;
      - **Dated notes:** D-T70-8, its release clause met here, and its disclosure, flow-fact, segment, rebind and decider-path clauses T94l.1's; D-T50-4, its `erasureBody` clause met here, its custody facts T94m's; D-T94-1, naming what landed here. Each stays OPEN.

      No row is deleted. Under the conditional cut, D-T83-3 is noted for T94o.
    - **The row it opens:** one kind-D row for REC.2 holding the ADRs' readings: the provenance digests, the interim plaintext refusal's code, the export reservation's order or its absence, the destinations with no C0 instance, and the compute stop of a run not driven here.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the split's last insert, T94o, which closes it.
    - **The move.** The run ledger and the PR body record it. These items came here by the coordinator's ruling 1 for T94 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), its ruling 0 for T94c, its rulings 0 and 1 for T94h (`2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`; `2026-11-30-T94h-ruling-1.txt`, SHA256 `27f569b96768d55418e919d5c1f83b307494ce0c061a597fe939744a08356835`), and its rulings 0 to 3 for T94l (`2026-11-30-T94l-ruling-0.txt`, SHA256 `87b74028150d02f4435eaaed4f7af02b5e89919178db838c4db9b4f001755dc1`; `2026-11-30-T94l-ruling-1.txt`, SHA256 `c9e0e9f385ef128d8f32f187be01344ebd64b9f08c41710b4168116804dcd315`; `2026-12-02-T94l-ruling-2.txt`, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`; `2026-12-02-T94l-ruling-3.txt`, SHA256 `6a2c833c900954cb34e39de79a51e02cb7ab3356797eee210d7415f56d1c5bb3`).

## Out of scope

- **Everything T94 to T94k.3 hold:** the surface (ADR-296); the sidecar and the policy reader (ADR-297, ADR-298); the assembly, the host port and the start order (ADR-299); the composed run's start (T94c); the tools plane, the model ports and the decision point (T94d); spend and the broker at admission (T94e); resume and takeover (T94f); the context plane (T94g, T94g.1); the engine, its content read, its credential and its run host (T94h); the `eval` field and S0 (T94i); the approval flows (T94j); the broker's run-time gates (T94j.1); the instruction set (T94k); trust, MCP and the late admission (T94k.1); skills, the static prefix and MCP list changes (T94k.2); the `sdk` census (T94k.3).
- **T94l.1 (95l, directly after this ticket):** flow facts, their rebind, `checkSecretUse` on T94j.1's decider, and the disclosure gate with the plaintext cases (deliverable 8).
- **T94m (95m):** the lease gate; D-T50-4's custody facts; D-T84-5's `authorize` and restore ports (deliverable 8).
- **T94n (95n):** the shared overflow, being split.
- **T94o (95o), the split's last insert:** `sdk` and `tooling/test/` only, with the `sdk` docs page, `packages/sdk/README.md`, and the closes of REQ-DX-110, with its LV-01 leg row, and D-T94-1; and deliverable 5 if the plan check cuts it.
- **Earlier parts:** the release (T70); the governance module (T71); the engine's content methods (T79); the erase coordinator (T83); custody (T32, T50).
- **The egress approvals' open item** (ADR-318 decision 4): no case here relies on an approved egress grant, and nothing here depends on the `authority` insert routed before T115.
- **The live closures:** each bound id's leg is its owner's row, run on LV-04, LV-05 or LV-08: T70's D-T70-1 to D-T70-7, T79's D-T79-1 to D-T79-4, and T83's D-T83-1 and D-T83-2.

## Acceptance criteria

- [ ] AC1 — The release and the export configuration (deliverables 1 and 2).
  - A reference-only export to a configured destination is decided and recorded, decrypts nothing and delivers no byte. A plaintext export is refused before `open` with the ADR's code, with nothing recorded or decrypted, and the byte scan finds no credential or plaintext.
  - A dropped session is refused with nothing recorded.
  - An unlisted destination refuses `export_unconfigured` with no release call, and T94h's default case holds. A repeated or malformed destination id is refused at the engine role's start.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Moved to T94l.1 by the coordinator's ruling 3 for T94l, point 3 (the disclosure gate and the plaintext cases; notes.md § 11). AC1's and AC3's plaintext halves moved with it. *(deterministic · layer: engineered)*
- [ ] AC3 — The export's provenance (deliverable 3).
  - `ledger`'s suite holds the new export on memory and SQLite: its sources are the delivered items' scopes, none for a reference-only export, and `foldSystem` lists the export with its destination.
  - On the composed engine, each reference-only export is in the provenance index beside its decision. A selection over 16 source scopes is refused `bounds_exceeded` with nothing recorded or decrypted. A failed append answers an unknown outcome.
  - No `contracts` source changed, and `Governance` and `GovernanceDeps` print as before.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Governance (deliverable 4).
  - An erase through the scope's port records `ledger.erasure.applied` from the real receipt before custody answers, and the scope reads `erased` with the chain verifying.
  - The main-port mutant is blocked `scope_in_use` while the scope's port holds its lease.
  - A live run is stopped through its held handle's cancel. With custody lost, nothing is destroyed.
  - The in-store copy grep and the ports' retirement after each call are in the ADR.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The erase coordinator (deliverable 5).
  - A composed erase records each phase in order, with the compute stop and each destination's outcome.
  - A wrong-principal, closed, stale or under-ceiling session is refused before any record. A closed session's erase and export reservation are each refused `not_authenticated`. An unobserved stop blocks, and the `none` mutant fails.
  - An export of a frozen scope is refused `scope_frozen` before `open`, or the ADR's reading holds. The reservation is made within `decide`, and no credential is kept for `open`.
  - If the plan check takes this cut, this AC reads "Moved to T94o".

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The surface and host safety (deliverables 6 and 7).
  - Each exposed member is the bound instance over the started store, and none exists before the store starts. Until T94m, the exposed governance refuses `override`, `restrict` and `holdRestored`, appending nothing.
  - The scan holds over the new modules, and its mutant fails. Every root is temporary, custody is `kek-file` under it, every dialling child loads the no-network guard, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — What moved (deliverable 8). A `git diff` against T94k.3's close shows no flow fact, no `checkSecretUse` call, no `egress` change, no disclosure gate, no `data.policy` authorize and no restore port bound here. *(deterministic · layer: engineered)*
- [ ] AC8 — The seam (deliverable 9).
  - A `git diff` against T94k.3's close shows changes only where deliverable 9 allows them. No peer range moves.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` finding.
  - T93's, T93a's and T94's to T94k.3's tests pass unchanged, except the export lists they hold and the engine's stand-in cases for `release` and `provenance`. The census passes with `test/census.ts` unchanged, and krn-224 reads `sdk` passed.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The records (deliverable 10).
  - D-T79-7, D-T71-6 and D-T83-3, and D-T79-8 and D-T79-6 where their other clauses are met, are flipped DONE under the date rule, or carry their met-not-flipped notes. Under the conditional cut, D-T83-3 is noted for T94o.
  - D-T70-8 and D-T50-4 are noted with the clauses met here, and stay OPEN for T94l.1 and T94m.
  - D-T94-1 takes a dated note naming what landed here, and stays OPEN for T94o.
  - The REC.2 row is opened.
  - The PR and the run ledger record the move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC10 — Two ADRs, ADR-324 and ADR-325, the next free numbers after T94k.3's ADR-323, re-confirmed at the worker's run.
  - **Content release and provenance.** It amends ADR-311 decision 10. It records:
    - the one release authority, its deps over the guarded identity and its consumers (T94l.1's gate and check among them), the credential's path, the port's retirement after a decrypt, and the stand-ins replaced;
    - the interim refusal of a plaintext export, its code, and T94l.1 as the insert that ends it;
    - the export configuration, its start-time id check, and REQ-POS-215's reading;
    - the provenance export, why neither `copy` nor `exportRuns` serves, the 16-scope bound, what the two digests cover, and its semver size.
  - **Governance and erasure.** It records:
    - `GovernanceDeps` over the per-scope provider and the custody input that gains it, `stop` through the held handle, `erasureBody` (D-T50-4's clause), the missing `authorize` until T94m, the in-store copy grep, and the ports' retirement after each call;
    - the erase coordinator's `authorize` over the guarded identity, `compute` and `destinations`, with each destination kind's C0 instance or its absence, and the export reservation within `decide` or why not; or their move to T94o;
    - the exposed members, and the census reading of deliverable 9.
  - Each notes that its items land here by the rulings deliverable 10 names. Each point where the spec, S5, L6 or R2 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC11 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` passed;
  - `pnpm api` drift and semver: `ledger` an export added (a patch) and `sdk` as the gate sizes it, with no peer range moving. A `signature-changed` size in `ledger` is the stop rule's;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed build's content release, export configuration and provenance, and its governance and erasure bindings, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and the split's last insert, T94o, closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part: the release in `authority`; the provenance export, governance and erasure in `ledger`;
- **enforced safety by default**: no export leaves without configuration and a recorded decision; no plaintext leaves until T94l.1's budgets bind; a dropped credential reaches nothing, an erase and an export's reservation among them; an erase destroys nothing while a stop is unobserved, and no policy change passes before its `authorize` is bound;
- **one ledger identity**: every export and erasure is recorded on the scope's one store, and the provenance index is its system stream;
- **secrets**: fake credentials only; no value logged, and none in an argument or the environment; no scope's keys held past the call that needed them;
- **live-first acceptance**: no LV-04, LV-05 or LV-08 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, actions and schema ids exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two (AC10). Their consumers are:
  - T94l.1, whose gate and secret-use check take deliverable 1's release authority, and whose plaintext cases end deliverable 1's interim refusal;
  - T94m, whose `authorize` and restore ports bind into deliverable 4's governance;
  - T94o, whose docs page describes them, and which takes deliverable 5 if the plan check cuts it;
  - T95, whose flows call the exposed governance and erase members and run `content/export` over this release; T96, a client of the export; the tickets that run the bound ids' legs (Out of scope);
  - REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8);
  - SD-110 (T31); SD-071 (T71); SD-121 (T70); SD-124 (T83); SD-097 (T61);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182 (T94a).
- **Kit:** none. `sdk` is a composition, and its census is T94k.3's (deliverable 9).
- **The requirement index** (form A, as T94a to T94k.3 use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp.** Each is owned by a landed ticket, and its legs are that ticket's rows:
  - REQ-DX-213, REQ-DX-214 and REQ-POS-215 (T79);
  - REQ-SEC-711 and REQ-SEC-713 (T70);
  - REQ-RUN-222, REQ-RUN-225, REQ-RUN-227 and REQ-ARCH-929 (T71);
  - REQ-PLAT-527, -528, -529, -531 and -533 (T83); REQ-PLAT-530 (T50).

  This ticket makes their composed bindings, so its PR names each one. Stamping them would add `reqindex` warnings naming tickets that already landed. REQ-SEC-716 left with the disclosure gate (T94l.1).
- **The coordinator's rulings on the drafter's points** (rulings 0 to 3 for T94l):
  - D-T50-4's custody facts to T94m (ruling 0, point 2);
  - new exports, not members (ruling 1, point 2): D-T79-7's provenance is one new `ledger` export in `governance.ts`;
  - the export reservation before `open`, or the ADR says why not (ruling 1, point 5), made within `decide` (ruling 3, point 2);
  - the cuts before review (ruling 2, point 5): flow facts and secret use to T94l.1, and D-T84-5's `authorize` and restore ports to T94m;
  - `authorize` over the engine's guarded identity, with a closed-session case (ruling 3, point 2);
  - the disclosure gate and the plaintext cases to T94l.1, with the interim refusal (ruling 3, point 3).
- **The reading settled from the code** (ruling 0 for T94l, point 3, for review to check): D-T79-7's provenance is one new `ledger` export in `governance.ts`, not a reading (deliverable 3's evidence). The composition cannot append a `data.*` fact, and neither `copy` nor `exportRuns` records a selection of items. The body needs no `contracts` change.
- **Points left to the worker, each recorded in an ADR:** the release's stream and generations; the interim refusal's code; the export configuration's input; the provenance export's name and digests; the export reservation's order or why not; the in-store copy grep; the erase destinations; the compute stop of a run not driven here; the exposed members' names.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 6d43787, against the tree the worker starts from;
  - every T94c to T94k.3 name, against its ADR and landed code: `startEnginePlane`, `LiveRuns`, the guarded identity, the run host and its `held`, the owner index, the two stand-ins, the engine plane's custody input, `CustodyStart.scoped` and `retire`, `StartedRun`, the run sandbox's `fence`, and the census's stand-ins;
  - `ledger`'s and `sdk`'s versions and dependents at the base;
  - the spec lines in § Load.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90; T94c's gate run 3).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69, T70 and T89).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
  - The API report prints each exported interface whole, so an additive change is a new export, never a new member (chain notes, T94d's lesson).
  - A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - Every `check-build-memory.sh` run takes `--json` into scratch (chain notes, T94g.1).
  - `engine-access.test.ts`'s custody-lost case has failed twice in development under load and passed on the gate lines (chain notes, T94k.1 and T94k.2). This ticket's custody-lost case should not share its timing.
  - The ledger kit's governance and erase cases run on memory and SQLite; a new export's cases follow their form (`packages/ledger/test/governance-cases.ts`, `erase-cases.ts`).
  - T89a's `tooling/test/verify-custody.test.mjs` already runs `createContentRelease` and T83's eraser over SQLite and the real keystore (chain notes, T89a), a pattern for deliverables 1 and 4.
  - A new `sdk` export joins `test/reexports.test.ts`'s `DATA` or `ASSEMBLY` set (chain notes, T94).
- **Size** (rulings 2 and 3 for T94l). It is priced on the current evidence: an `sdk` case about 46 lines, a part's case about 33 to 46 (40 here), and source about 1.75 to 2.2 times its plan (1.975 at the middle). T94k.2 landed 16% over its price (1,718 against 1,475). At 7ec430fe the round-2 scope came to about 2,870, so two cuts were taken before review. Review 2's fixes then put the rest at about 1,725, so ruling 3 took the disclosure gate and the plaintext cases (about 400) to T94l.1 too (notes.md §§ 11 and 12).
  - **By deliverable, at the middle:**
    - 1, the release with the interim refusal: source plan 55 (about 109), two cases (about 92): about 200;
    - 2, the export configuration with the start-time id check: plan 25 (about 49), two cases (about 92): about 140;
    - 3, the provenance: `ledger` plan 25 (about 49) and two kit cases (about 80); `sdk` plan 10 (about 20) and three cases (about 138): about 285;
    - 4, governance with the ports' retirement: plan 32 (about 63), four cases (about 184): about 245;
    - 5, the erase coordinator with the reservation and the closed-session case: plan 72 (about 142), five cases (about 230): about 370;
    - 6, the surface with the interim refusals: plan 15 (about 30), one case with its added assertions (about 56): about 85;
    - 7, the scan's additions: about 10.
  - **By file:** `ledger` about 130 (source 49, tests 80); `sdk` `src/defaults/` about 415; `sdk`'s tests about 800 (17 cases and the added assertions).
  - **In all:** about 1,345 at the middle, with a landing range of about 1,180 to 1,510.
  - **The conditional plan-check cut:** deliverable 5, the erase coordinator with the export reservation, about 370, to T94o, since it is `sdk`-only. Governance (deliverable 4) still erases through T71's module, and the surface exposes what is bound. Until T94o lands, no export is reserved, so an export from a frozen scope is not refused (for REC.2). T95's erase flow waits for it, since `Governance.erase` takes no session (`governance.ts:239–242`) and only the coordinator authorizes one (`erase.ts:90–97`). AC5 reads "Moved to T94o". That cut leaves about 975; review 2's R7 put the figure with both cuts at about 890, before its own fixes were priced in.
  - The worker returns the per-deliverable breakdown, and the coordinator rules.
- **The order.** Every dependency points backward: T94h's engine plane, guarded identity, credential, run host, owner index and content methods; custody's per-scope ports (T94h); the run sandbox's fence (T94b, T94c). T94l.1 follows this ticket and takes its release authority. Nothing in T94k.3 needs an item of this ticket.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750). The coordinator accepted its eight-way cut (T94 ruling 1).
  - T94c's ruling 0 re-lettered the slice, and ruling 0 for T94h cut it, giving this ticket content release and data governance. Ruling 0 for T94l moved D-T50-4 on to T94m, and rulings 2 and 3 for T94l had it cut again before review.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.
