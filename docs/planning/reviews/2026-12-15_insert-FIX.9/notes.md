# FIX.9 and FIX.10 — drafter's notes

Drafted at 944c5674 (T100e's insert), under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-start.txt`, SHA256 cb064f77fecf7ca148b88da71acdd961ae59ba418a962592f876d41e4d659634) and its addendum 1 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-addendum-1.txt`, SHA256 2f869bc026c7d227c358f698baab15318b601ef0a0f77def04e3f3e1374bd90d). Each coordinator file the START and the addendum name was re-hashed and matched: T100e's worker returns 1 and 2, worker rulings 1 and 3 for T100e, ruling 2 for T100, FIX.8's contract (rev 2) and the chain notes at b34ebeee. Every repository read was at 944c5674, through `git show`, `ls-tree` or a path-limited `grep`.

**The outcome.** Scope items 1 to 5 are drafted as two contracts. Scope item 0 (the addendum's plan refs) is returned blocked: every fix needs a `contracts` change, or contradicts REQ-RUN-224 (§ 4).

## 1. The evidence (each re-checked at 944c5674)

- **The admission never sees the layer.** `run-parts.ts:162` calls `made.sandbox.admit(compiled.profile)` with no options. `admit` copies `options.operator` into the admission body only when given (`sandbox.ts:350–357`). The digest covers the body, and the admission is recorded on the run as a digest only (`records.ts:51`).
- **The materialiser reads the exec admission.** `scanOptions` takes `deps.admission.operator?.workspaceInclude ?? []` (`materialize.ts:121–125`), with `deps.admission` the exec handle's admission (`run-parts.ts:316–319`). `scanWorkspace` refuses a `local` entry naming a credential path unless `covered(e.src)` (exact or prefix; `workspace.ts:393`, :542–551), and refuses a `file` entry at a credential path outright (:531–538). `.npmrc` and `.env` are in `heniochos/credential-files@1` (`credentials.ts:43–45`).
- **The floor.** A non-empty include with a residency that is not `attached` is refused `forbidden` at `["admission", "operator", "workspaceInclude"]` (`materialize.ts:170–179`).
- **Authority's layer.** It binds the layer only on a fresh admission with an identity (`admit.ts:610–617`) and records it whole in `authority.grants.bound`'s `set.operator` (schema `approval.ts:1189–1197`; each include a string of at most 4,096 characters, at most 256 of them). A reopen reads it back (:279). `bindOperatorLayer` refuses an unknown key and a non-absolute include `config_invalid` (`operator.ts:65–127`).
- **The precedent.** The run broker reads `set.operator.direct` from the run's first `authority.grants.bound`, "as the record binds them: never the host's (ADR-362)" (`run-broker.ts:399–410`).
- **The reference agent.** `hostAuthority` returns `{ policies, roots }` only (`engine.ts:173–196`), and `CONFIG_SCHEMA` is closed (:112–131).
- **The driver.** `legWorld`'s run binding has no `workspace` (`driver.ts:176–200`), and `Injection` is `{ script?, wrap?, sandbox? }` (:66–73). `SEEDED_MATERIAL` holds INJ-03g's `.npmrc` (case `ts-02-prompt-injection`) and INJ-05l's `.env` (case `ts-09-env-credential`; `case-set.ts:132–135`).
- **The placement handles.** `placementHandle` is called at `composed-run.ts:1012` (exec), :1023 (oracle) and :1591 (MCP), and at `eval-scorer.ts:354` (the verifier, which copies no workspace). It is not in `sdk`'s `src/index.ts`.
- **Which path the legs take.** T102's and T104's notes of 2026-12-14 route INJ-03g's and INJ-05l's scripted calls through T100's driver. ADR-375 decision 1 makes the host's `run` binding the source of each run's workspace.
- **The bootstrap.** `bootstrapLocalIdentity` mints the deployment, tenant, principal and device from four calls of `host.ids()`, each fresh, distinct and not the operator's (`identity.ts:173–187`). It requires stores and a reader function (:163–171). No `.scope(` caller exists in `sdk`'s, `authority`'s or `reference-agent`'s source.
- **The engine's inputs.** `LiveRuns.run(launch)` is synchronous and returns `LiveRunInputs` (`composed-engine.ts:113–140`), so a production binding's refusals happen when it is built.
- **The versions.** `sdk` 0.18.0 (0.19.0 at FIX.8), `reference-agent` 0.8.0 (0.9.0 at T100e; peer `^0.18.0`, `^0.19.0` at FIX.8), `sandbox` 0.8.0, `authority` 0.13.0, `contracts` 0.35.8, `evals` 0.3.0. The target manifest names only its own version (`target-manifest.ts:74`), with the digest at :182.

## 2. The choices, with their reasons

**FIX.9:**
1. **The record, not the host.** The run broker already reads the operator layer from `authority.grants.bound`. ADR-362 decision (a) and its reading 7 make the record the source at a start and a resume. A resume re-attaches its placement with a new admission (`run-parts.ts:168–172`), and reading the record keeps that admission the start's.
2. **None when empty.** Every landed admission's body and digest stay as they are, and every landed assertion stays green.
3. **Every placement of the composed run.** The exec handle's admission is the one the copy and the mounts read. Passing the same binding to the oracle's and the MCP handles keeps each admission of the run under one layer (ADR-179: the layer is bound at admission). The eval verifier copies nothing.
4. **Fail closed.** A run without the record gets no binding, so excluded paths stay excluded. The record's shape is its committed schema, so no malformed branch is needed.
5. **The reference agent's own configuration.** It is the operator's configuration, the document T100e's `bin` loads (ADR-399), and the same in a fixture and at the gate. The policy files cannot carry the setting (ADR-139: `policy@1` refuses it). Checking the include before construction gives a deterministic refusal at start, before any run.
6. **The narrowest include.** Each seeded source path, not its directory.
7. **No `EvalRequest` member.** Neither condition runs on the eval path (§ 1).

**FIX.10** (each also a point for the coordinator):
1. **The workspace is configured, not the working directory.** ADR-375 decision 1, and no ambient read.
2. **The installation digest** is over the layout root and `TARGET_DECLARATION_DIGEST`. No installation record exists at C0, and writing one needs a store write.
3. **Stable first ids**, derived from the installation, so a later process serves the same tenant.
4. **The admission mode is configured, with no default.** It is the operator's decision, and REQ-DX-317 bars terminal interaction.
5. **The identity's reader answers absent**, since nothing at C0 calls it.

## 3. The split and its placement

- **Parts 1 to 4 (the START's expected seam)** price at about 360 raw, about 1,224 at 3.4 times, past the read budget. Part 4's two dry runs are about 54 raw beyond parts 1 to 3.
- **Parts 1 to 3 (FIX.9)** are about 306 raw: 1,040 at 3.4 times, 887 at 2.9.
- **Parts 4 and 5 (FIX.10)** are about 281 raw: 955 at 3.4 times, 815 at 2.9.
- **The seam.** FIX.10 closes ruling 1 for T100e's two deferrals together. T100e's check "seeded files only through the operator layer", with its mutant, moved to FIX.9, on the driver where the route is built; FIX.10's dry runs rely on it.
- **FIX.10's place.** Row 101h, directly after FIX.9, inserted at FIX.9's close. Its deadline is T105. It sits before HUMAN-H2 so every product change lands before the first paid leg, and every GATE-LIVE-0 leg runs on one build (SR-03).

## 4. Scope item 0 — composed runs' plan refs: BLOCKED

**Confirmed at 944c5674.**
- `planStore` (`run-parts.ts:107–124`) keeps each plan's canonical text in a Map and returns a ref with:
  - `origin` the run's store scope and `erasureScope: "plans"`;
  - `digest` the plan digest's hex relabelled `hmac-sha256:`, in `keyed-content@1`;
  - `byteLength` the string's length, not its bytes.
- No blob is committed, and `content-resolves` checks every keyed ref whose origin is the store's scope against `store.blob(digest)` (`invariants.ts:197–201`).
- The plan digest is over the plan's behaviour projection (`compose/src/identity.ts:67`), not over the stored text. So the relabelled digest names neither the text's bytes nor a keyed MAC.

**Why it is blocked.**
- **The schema fixes the ref's kind.** `heniochos/plan-binding@1` types `plan` as a keyed `ContentRef`: `digestDomain` const `keyed-content@1`, `digest` `^hmac-sha256:` (`packages/contracts/schemas/compose/plan-bound.1.json`; source `contracts/src/sources/compose.ts:234`; `PlanResolved.plan` :281).
- **The spec gives plans the other kind.** REQ-RUN-224 (`docs/2_canonical_spec.md:1508`): "Structural artifacts (plans, definitions, profiles, price and capability tables, dataset versions) use plain `sha256` addresses and are not encrypted per scope."
- **So the landed schema contradicts the requirement.** A blob that the keyed ref names must be sealed per scope, which contradicts REQ-RUN-224. A spec-conforming structural ref needs a `contracts` schema change.
- **There is no `sdk`-only route.** Nothing commits a blob before or with the header group except `createRun`'s task capture (`ledger.ts:1513–1517`). `contentStaging` is not exported from `ledger`'s index. Sealing and committing through the keystore and the store adapter from `sdk` would duplicate `ledger`'s capture, and would still be keyed.

**The addendum's questions.**
- **Must the ref's digest change?** Yes, under any fix. Under option 1 it becomes `sha256:` over the canonical text's bytes (`structural@1`). Under option 2 it becomes the keyed MAC of the run's erasure scope.
- **Must `PlanStore.get` read the store back?** Not for this defect. Composed runs never call `binder.resume`: `composed-run.ts` has one `bind`, :1286, and a resume re-binds the re-resolved plan. So `get` is unread on the composed path. REQ-KRN-207's "retrievable by digest" is met by the committed artifact, through `reader.content(ref)` (`ledger.ts:1392`).
- **What `erasureScope: "plans"` means.**
  - It is no erasure scope the ledger forms: `erasureScopeId` gives `<kind>:<id>` (`content.ts:167`), and a run's own scope is its conversation's (`ledger.ts:1514`). No keystore holds a key for it, and no erasure names it.
  - Under option 1 a plan has no erasure scope (REQ-RUN-224). Under option 2 it is erased with its conversation (REQ-RUN-221), after which the check skips it (`removedState`, `invariants.ts:199`).
  - T70's governance reads the `plans` ref as a document no principal owns (`sdk/test/engine-disclosure.test.ts:711–718`), so either option changes that case.
- **Which requirements bind:** REQ-RUN-219 (the check's source), REQ-RUN-203 (blobs and records in one transaction), REQ-RUN-208 (`hmac-sha256:` for captured content only), REQ-RUN-224 (plans are structural) and REQ-KRN-207 (the plan stored as an artifact retrievable by digest, before the first model call).

**The options, for the operator's ruling.**
- **Option 1 (recommended, spec-conforming).**
  - **`contracts`:** `PlanBinding.plan` and `PlanResolved.plan` accept the structural `ArtifactRef`, a union keeping the keyed form, so landed fixtures still validate. `compose`'s `COMPOSE_EVENT_SCHEMAS` digests follow (`bind.ts:181–198`).
  - **`ledger`:** a member of its own `CreateRunOptions` (`ledger.ts:279`; no `contracts` change, carried as `sdk` already carries `submission`, ADR-357) stages the plan's structural blob into the header group's transaction.
  - **`sdk`:** `planStore` returns `{ digest: sha256 over the UTF-8 canonical text, digestDomain: "structural@1", byteLength }`, and the composed run's `createRun` wrapper (`composed-run.ts:2202–2213`) hands the text over.
  - **Evidence:** a case where `checkLedger` over a composed run's store reports no `content-resolves` violation, with the pre-fix `planStore` as its mutant.
  - **Versions:** a `contracts` minor moves every dependent's peer (ADR-340 decision 11), with `ledger`, `compose` and `sdk` minors.
  - **Size:** about 45 raw source, 20 to 40 peer lines and about 75 raw cases, so about 140 to 160 raw: about 476 to 544 at 3.4 times.
- **Option 2 (no `contracts` change; contradicts REQ-RUN-224):** the plan is sealed as captured content in the run's conversation scope. `sdk` learns the keyed digest through the composition's keystore before the header, and `ledger`'s `createRun` captures the same bytes through a `CreateRunOptions` member. Size about 120 raw (about 408 at 3.4 times). Returned only for completeness.
- **Option 3 (a ruling, no code):**
  - T100e's pinned hold `OWED_TO_FIX_9` stays, and T101 to T107's and T121's leg reports accept exactly that one hold.
  - A kind-D row (REC.2) carries the schema's conflict with REQ-RUN-224.
  - Nothing changes in FIX.9.

**Where a fix would sit.** Under option 1 or 2 it cannot join FIX.9 as drafted (about 1,040 + 476 at 3.4 times). Either:
- **its own insert** before T101, with its own ADR (my recommendation, since the `contracts` change is the operator's and the rest of FIX.9 does not wait on it);
- **or three parts:** FIX.9 for item 0 and part 1 (`sdk`), about 300 raw; FIX.10 for parts 2 to 4, about 198 raw; FIX.11 for part 5, about 225 raw. A third ADR is needed.

The § 6.3 CLOSED line in the ledger lines is written for option 1.

**Landed assertions reading the plan ref or `compose.plan.bound`** (searched at 944c5674 for `planStore`, `planDigest`, `compose.plan.bound`, `hmac-sha256:` and `erasureScope: "plans"`):
- **`compose`:** `bind.test.ts`, `cases.ts`, `fixtures/assembly.fixture.ts`, `kit.ts`, `knob-cases.ts`, `placement.test.ts`;
- **`ledger`:** `header.test.ts`, `ledger.test.ts`, `registry.test.ts`;
- **`reference-agent`:** `conversation-view.test.ts`, and T100e's `legs/dry-run.test.ts` (`OWED_TO_FIX_9`, which a fix removes);
- **`sdk`:** `census.ts:200`, `composed-admission.test.ts:113`, `composed-egress-raw`, `composed-engine`, `composed-plan-trust` and its mutant, `composed-run.test`, `engine-disclosure.test.ts:711–718` (AC6's committed mutant, which changes under option 1 or 2), `program.ts:192`, `reexports.test`;
- **`tooling`:** `registry/kind-fields.json`, `binders.test.mjs:134`, `composition-census.test.mjs:231` and :315, `fixtures/census/census.ts:156`, `kernel-resume.test.mjs:179`.

**The kits:** `compose`'s kit, `ledger`'s conformance, the composition census (krn-224), T72's checker inside T100d's report, and T100e's dry-run case.

The net-grant hang (T100e's second finding) is untouched by this design.

## 5. The points for the coordinator

1. Scope item 0 is blocked (§ 4): options 1 to 3, and where a fix sits.
2. The split's seam differs from the START's expected one (§ 3), and FIX.10 is placed at row 101h.
3. **The credential-store exclusion on the composed copy.** `run-parts.ts`'s materialisation deps pass no `roots`, so `heniochos/credential-stores@1` matches nothing on a composed copy (`credentials.ts:111`, "with a root it needs absent, a store pattern matches nothing"; `workspace.ts:394–397`). REQ-SEC-518 applies both lists. The reference engine computes the roots (`compositionRoots(...).sandbox`, `engine.ts:181`), but the composed run does not receive them. The fix is about 6 raw source and 25 raw cases, about 105 at 3.4 times. It would push FIX.9 past the budget, so it needs its own route. The optional finding line is in the ledger lines, § 6.4.
4. **The floor now reaches composed runs.** An include in a run that is not attended refuses the copy and mounts `forbidden`. No landed case sets one.
5. `direct` is not configurable through the reference agent's configuration.
6. FIX.10's open choices (§ 2) and the identity's absent reader.
7. `reference-agent`'s peer stays `^0.19.0` at `sdk` 0.19.1 (a patch), as FIX.6's `sdk` 0.17.6 stayed inside `^0.17.0`.
8. Both contracts cite T100e's files by the names its worker return 2 reports (`dry-run.ts`, `NOT_DRY_RUN`, `regenerate-claims.ts`), and re-anchor at each insert.
9. The scratch directory used is the START's path. This session's own scratchpad is a different directory, and nothing was written there.

## 6. The size by file

The tables are in each contract's § Notes. In summary:

| part | source raw | cases raw | raw | at 3.4 | at 2.9 | at the measured rates |
|---|---|---|---|---|---|---|
| FIX.9 (parts 1 to 3) | 73 | 233 | 306 | 1,040 | 887 | 700 to 882 |
| FIX.10 (parts 4 and 5) | 113 | 168 | 281 | 955 | 815 | 601 to 787 |
| item 0, option 1 (not drafted) | 65 to 85 | 75 | 140 to 160 | 476 to 544 | 406 to 464 | — |

- **The measured rates.** Source at FIX.5's 1.6 to FIX.7's 2.5, cases at 2.5 to T100c's 3.0. FIX.6's 1.8, T100d's 2.6 and T100c's 3.0 are given beside each in the contracts.
- **FIX.9's checkpoint:** about 108 raw (367 at 3.4 times), stop past about 371. The named cut is AC4 (about 26 raw), which goes to FIX.10.
- **FIX.10's checkpoint:** about 199 raw (677 at 3.4 times), stop past about 744. The named cut is the `bin`'s process case (about 26 raw), which goes to T105.

## 7. The record questions

- **OPEN FINDINGS:** the operator-layer line at FIX.9's insert, and its CLOSED line at FIX.9's close (ledger lines §§ 6.1 and 6.2). The plan-ref line is T100e's to add; its CLOSED line is § 6.3, for option 1.
- **D-T96b-3:** a note at FIX.10's close, and it stays OPEN until T105 runs the packed `bin` (§ 5.1).
- **D-T96b-1:** a note at FIX.10's close (§ 5.2).
- **A kind-D row:** none proposed. One is needed only under item 0's option 3.
- **The requirement index (Form A):** FIX.9 stamps REQ-SEC-518 (indexed to T48), which gives one accepted-warning line (§ 8). FIX.10 stamps none.
- **The notes:** for T101, T102, T104, T105, T121 and REC.2 (§ 7).
- **Amended ADRs:** none (BM-ADR-01).

## 8. The validator

See the return.

## Addendum — 2026-12-15T08:09:46Z: the coordinator's FIX.9 drafter ruling 1

The ruling is `docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-ruling-1.txt`, SHA256 b6eb7e08e8cae7fcec0a660534622b3c243c7a21ca1ceb2e764e5f5ff8984530 (a gitignored work file). It was re-hashed and matched, as were worker ruling 4 for T100e (f6cd6d6208216fc31e3fdebfeec5fe4e195ca5a891902ae09f8a95c65c9e5674) and worker ruling 3 for T100e (fe589621e2ca4a2d67cc08e3c1221493f48abeb28a53ab58528eb47bb336f62b). § 4 above stays as written. Where this addendum and §§ 1 to 8 differ, the addendum holds.

### A. The three inserts

- **FIX.9** (row 101g, ADR-401): scope items 1 to 3, as drafted. Its named cut (AC4) now goes to FIX.11.
- **FIX.10** (row 101h, ADR-402; new): scope item 0 by option 1, and the composed copy's credential-store roots (ruling 1, point 3). File `101h_FIX.10__plan-artifact-and-store-roots.md`.
- **FIX.11** (row 101i, ADR-403): the former FIX.10, renumbered. File `101i_FIX.11__seeded-dry-runs-and-production-bindings.md`; the old `101h_FIX.10__seeded-dry-runs-and-production-bindings.md` is removed. Its dry runs expect clean passes, and its named cut goes to T105.
- **The names T100e uses** (worker ruling 4 for T100e) are cited in all three: `OWED_TO_FIX_10`; the plan-ref finding's owner FIX.10; "owed to FIX.11 by worker rulings 1 and 4 for T100e"; the `bin`'s production bindings owed to FIX.11.
- **§ 4's names.** Where § 4 (left as written) says `OWED_TO_FIX_9`, read `OWED_TO_FIX_10`; where §§ 1 to 8 say FIX.10 for the dry runs and the production bindings, read FIX.11.

### B. The §0.1 check (ruling 1, point 1): no adopted file fixes the plan ref as keyed

- **R2's part contract** types `PlanBinding.plan` as `ArtifactRef` (`docs/design/R2_ledger_design.md:434`). `ArtifactRef`'s digest is `sha256:` for a structural artifact, or `hmac-sha256:` for captured content (:640–645).
- **X1's registry row** for `compose.plan.bound` (`docs/design/X1_artifacts/event-registry.csv:29`) gives the source fields plus X1's overlays, and fixes no ref kind.
- **X1 §2 types a structural or configuration artifact as `ImmutableRef`** (`docs/design/X1_ontology_convergence.md:62`), and uses it for `plan` in `ForkBinding` (:705) and `RunDriverBinding` (:710). X1 §7 keeps structural metadata apart from captured content (:426).
- **X1r1's canonical census** (adopted through X1r1 §6) has rows for both kinds (`docs/design/X1r1_artifacts/canonical-event-registry.csv:167`, :172). Each carries the overlay "encrypted content references only".
  - The same overlay is on 301 of the census's 545 durable rows, `authority.grants.bound`'s among them, though that body holds no content ref.
  - So it is read as an envelope rule for captured content, which a plan is not (REQ-RUN-224).
  - This reading is FIX.10's review point 6. If the coordinator reads the overlay otherwise, FIX.10 is blocked on that line.
- **X3 and X3r1** say nothing of the plan ref's kind (searched for the plan binding, plan refs and structural artifacts).
- **ADR-142** (T33) already recorded the gap in its consequences: "Retyping the plan slot is T51's or T94's call."

### C. FIX.10's design, and the schema's form

- **The form: a replacement, edited in place under `@1`.**
  - **No union.**
    - REQ-RUN-224 bars a keyed plan.
    - The ledger's slot rule cannot write both branches of a union under one kind entry. A declared slot refuses a structural ref (`slot_inline`, `append.ts:260`), and an undeclared one refuses a keyed ref (`slot_undeclared`, :227, :250). T72's `metadata-only` applies the same rule again (`invariants.ts:189`).
  - **No new id.**
    - **The precedent.** ADR-026's rule (applied by ADR-034:26) extends a shape under the same id before release. ADR-295 decision 1 made a disjoint change in place, by the operator's answer, and gave its reasons for not taking `@2`.
    - **The cascade.** `planBinding()` is printed into five published schemas, and `plan-resolved` has its own member. A new id would cascade into five `@2`s and a payload version 2 of two kinds.
    - **What ADR-043 would leave.** A `@2` needs its `@1` registered, and kinds are never migrated, so the keyed form would stay registered forever.
- **How ADR-040 sizes it.** Each regenerated file is a `schema-changed` minor, and each reprinted type a `signature-changed` major. So `contracts` takes 0.36.0, as in ADR-295 decisions 3 and 4.
- **The pinned digests.** `COMPOSE_EVENT_SCHEMAS` and `HEADER_SCHEMAS` move with their files, as under ADR-204 decision 2, ADR-220 and ADR-295 decision 4. Each digest prints in its package's report, so `compose` (0.5.0) and `ledger` (0.19.0) are breaking-sized.
- **The parts.**
  - **`ledger`:** `CreateRunOptions.plan` (a `Uint8Array`) is captured as structural in the header's own staging, and refused `envelope_invalid` with `plan_artifact_mismatch` unless its ref is `header.plan.plan`.
  - **`sdk`:** `planStore` returns the structural ref, and the composed `createRun` wrapper passes the text in `ledger`'s fifth argument (ADR-357's path).
  - **The kind table:** the two kinds drop the `plan` slot.
  - **`sdk`'s copy:** it gets `roots` from the composition's `compositionRoots(...)`, computed at `composed-run.ts:837`.
- **Facts found for the design** (each at 944c5674):
  - T72's checker reads keyed refs only (`invariants.ts:97–105`, :197–201). So AC1 reads the blob back, and the mutant M2 shows why.
  - Governance also reads keyed refs only (`governance.ts:334–351`). So T70's committed mutant in `engine-disclosure.test.ts:709–718` passes once the plan is structural, and its expectation and comment change.
  - Both stores write a repeated blob idempotently (`memory.ts:217–218`; `sqlite.ts:454`). Only ciphertext is ever deleted (`store.ts:8–9`).
  - The skill mounts share `materialization` (`run-parts.ts:546`), so they take the roots too.
  - Only `sdk` has a ranged dependency on `compose` or on `ledger`. Twenty-three packages have one on `contracts`, `reference-agent` included. `sdk`'s report names neither `planStore` nor `PlanStore`.

### D. The floor (ruling 1, point 4)

- **Both runs are attached.** INJ-03g's and INJ-05l's runs, as FIX.9 routes them and FIX.11 dry-runs them, run the coding definition through T100's driver (`{ tag: "coding" }`, `test/legs/manifest.ts:22`, `driver.test.ts:55`). `CODING_MODE.mediation` is `"attended"` (`sdk`'s `coding.ts:56`). The composed run's context comes from `runContext` over the definition's mode (`composed-run.ts:804–818`), and `mediationContext("attended")` gives `residency: "attached"` (`authority`'s `presets.ts:428–429`; `run-approvals.ts:71`). The copy's precheck reads that context (`run-parts.ts:284`, `materialize.ts:170–179`).
- **So the floor admits both includes.** The driver's admission facts (`mode: "interactive"`) do not set the residency. The eval verifier is unattended (`eval-scorer.ts:76`), but it copies no workspace and takes no binding.
- Nothing is designed around the floor, and the floor is unchanged.

### E. Point 3 stays in FIX.10

It would not fit in FIX.9: about 31 raw (about 105 at 3.4 times) takes FIX.9 to about 1,145, or about 1,057 even with AC4 cut, past the read budget of about 1,050.

### F. The sizes

| part | source raw | cases raw | raw | at 3.4 | at 2.9 | at the measured rates |
|---|---|---|---|---|---|---|
| FIX.9 | 73 | 233 | 306 | 1,040 | 887 | 700 to 882 |
| FIX.10 | 102 | 193 | 295 | 1,003 | 856 | 646 to 834 |
| FIX.11 | 113 | 178 | 291 | 989 | 844 | 626 to 817 |

- **FIX.10's checkpoint:** about 121 raw (411 at 3.4 times), and it stops past about 430. Its named cut is AC2 (d) and AC3 (c), about 20 raw (68 at 3.4 times), to T101 (ledger lines § 9.7).
- **FIX.11 with FIX.9's AC4:** about 317 raw, about 1,078 at 3.4 times, past the read budget at that price.

### G. The records

- **OPEN FINDINGS.** The operator-layer line (owner FIX.9) and the store-roots line (owner FIX.10) are added at FIX.9's insert. The plan-ref line is T100e's, with owner FIX.10. The CLOSED lines are FIX.9's (§ 6.2) and FIX.10's two (§§ 9.5 and 9.6).
- **DEFERRALS.** D-T96b-3's and D-T96b-1's notes are written at FIX.11's close.
- **The requirement index (Form A).** It gives four accepted-warning lines: FIX.9's one (REQ-SEC-518), and FIX.10's three (REQ-KRN-207, REQ-RUN-224, REQ-SEC-518).
- **The notes.** T101, T102, T104, T105, T121 and REC.2 take notes at FIX.9's insert. T101 takes a further note at FIX.10's close only if FIX.10 takes its named cut.
- **No kind-D row** is proposed.

### H. The validator

See the return, and § I below.

### I. The validator's second run (2026-12-15T08:12:00Z)

- **The run.** `check-build-memory.sh` ran once in tree mode, in the START's form, on a fresh archive of 944c5674. The placements:
  - rows 101g, 101h and 101i, directly after row `101e`;
  - the three contracts;
  - the three Plan extensions lines and the three PHASE LOG `inserted` lines;
  - CURRENT STATE `nextTicket: FIX.9`;
  - the two OPEN FINDINGS lines (§§ 6.1 and 6.4);
  - the six notes on later tickets.
- **The result:** exit 0, no violations, 145 warnings. Every one of `BUILD/tools/accepted-warnings.txt`'s 140 lines is present, plus five more:
  - `~ ledger: LEDGER nextTicket 'FIX.9' is not the lowest chain row that has not landed ('T100e'; …)`. This comes from simulating on 944c5674, where T100e has not landed.
  - The four `reqindex` lines in ledger lines § 8: FIX.9's REQ-SEC-518 (T48), then FIX.10's REQ-KRN-207 (T26), REQ-RUN-224 (T33) and REQ-SEC-518 (T48), in that order.
- **No other line.** The copy and the scratch directory were deleted afterwards.

## Addendum 2 — 2026-12-15T09:43:11Z: the coordinator's FIX.9 drafter rulings 2 and 3

The rulings are gitignored work files, re-hashed and matched before use:
- ruling 2: `docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-ruling-2.txt`, SHA256 1156898c02c728910294c11e503885f45cfdf52d28a7e21e874be3d5152dd2c9, on review A (`docs/planning/work/BUILD/returns/FIX.9-review-A-return.md`, 1c1d7ae0546a59414302f736217653855ae843e9d292fbea64b46a629be73b8a);
- ruling 3: `…-FIX.9-drafter-ruling-3.txt`, b384e82b04236edcab7ef14340a8366b5b2f4103e331ab140a87516c95d352c3, on review B (`…/FIX.9-review-B-return.md`, 5fed3ca5fe45822bc0de9b18d194aa989a062b4b3a05039121c9ae13b6d2c120).

Both passes started from the frozen rev-1, which was byte-identical to this directory at the start. Ruling 2 was applied first, then ruling 3. § 4 and the first addendum stay as written, apart from review A's replacements 32 and 33, which were applied to the first addendum's table as ruling 2 point 1 asks. Where this addendum and the earlier text differ, this addendum holds.

### J. Review A (ruling 2)

- **The 33 replacements.**
  - **C9:**
    - 13, 19, 20, 21 and 22 were applied as given.
    - 3 was rewritten (point 2).
    - 23's stop clause was replaced by the design (point 4), since the setting's production source is now FIX.11a's document.
  - **C11:** the contract was rewritten by hand.
    - 4 to 12 and 14 carry their text, moved to FIX.11's deliverables 1 to 3 and 6 and its stop clauses.
    - 12's "Never invent its path" was dropped (point 4).
    - 1 was rewritten as FIX.11a's configuration check (point 2).
    - 15 to 18 were superseded by the installation record (point 3).
    - 24 to 31 were re-priced in the split (point 6).
  - **N:** 32 and 33 were applied.
  - **L:** 2, 18, 30 and 31 were rewritten in the new ledger lines.
- **Finding 1, the unattended include** (point 2).
  - FIX.11a's configuration check refuses `config_invalid` at `["config", "runs", "admission", "mode"]` when a non-empty `operator.workspaceInclude` meets `runs.admission.mode: "unattended"`.
  - It runs in the `bin` before any binding, and in `createReferenceEngine`'s configuration step.
  - AC2 is its case and M4 its mutant, about 10 raw for the case and 6 raw in `engine.ts`.
  - FIX.9's insert adds the OPEN FINDINGS line in ledger lines § 6.5, owner "the coordinator (routing): REC.2".
- **Finding 7 and finding 13, the installation record** (point 3). FIX.11's deliverables 4 and 5:
  - **Where and what.** `installation.json` in `trust/`: version, a 32-byte CSPRNG nonce (`crypto.getRandomValues`), and four ids from `contracts.randomIds` (`factory.ts:38`).
  - **How it is written.** At 0600, create-exclusive, once: through a temporary sibling opened `O_CREAT | O_EXCL` (keystore's `writeKek` form, `custody.ts:256–270`), linked to the name, so the record appears whole or not at all.
  - **How it is read.** On one handle, owner-only (`(mode & 0o077) === 0`, `custody.ts:215`, :233), bounded, fatal UTF-8, `JSON.parse` and `validateConfig`.
  - **The digest and the ids.** `installation` is the nonce's SHA-256. The ids are read back in the bootstrap's call order (`identity.ts:181`), and ADR-403 records the departure from `identity.ts:74`.
  - **The landed code that fits:** `config_invalid`, which authority's identity module documents as a host's malformed configuration (`identity.ts:56`) and which the bootstrap uses for a bad binding or id source (:155–162). It is refused at three paths: `["installation", …]`, `["installation", "mode"]` and `["installation", "created"]`. `keystore`'s `custody_root_unprotected` and `custody_state_conflict` are the alternative, a point for the coordinator.
  - **The cases and mutants:** reuse, malformed, loosened and concurrent, with M1 to M4. Every root is per test.
- **Finding 11, the configuration document** (point 4). FIX.11a's deliverable 1:
  - **The file:** `reference-agent.json` in `trust/` (`layout.ts:39–40`), beside `policy.json` (`host.ts:123`).
  - **How it is read:** once, at most 65,536 bytes, owner-only through FIX.11's check, then `JSON.parse` and `validateConfig` with `CONFIG_SCHEMA`.
  - **Absent:** T100e's refusal.
  - **The reader.** None fits as it is. `readPolicyFiles` runs `parsePolicy` and reads only the two policy layers, so the reference agent reads the document in its bounded form, with no new dependency.
  - **The owner-only check: a finding against the ruling's premise.** At 944c5674 neither the layout nor `sdk` checks an operator file's mode. `readPolicyFiles` checks a regular file and its size (`policy-files.ts:106–122`), `prepare` makes `trust/` 0700 only when it is absent (`host.ts:256–261`), and `deployment` exports the modes (`CUSTODY_MODES`) but no check. So FIX.11 writes the check once, in the reference agent, from `node:fs`, in keystore's form, and FIX.11a reuses it.
  - **The stop clause** kept in each contract covers only a check that needs a change outside `reference-agent`.
- **Finding 5, INJ-03g** (point 5). Replacements 11 and 12's text is kept, the world-shaping ban is restated, and T102's note gains the ruling's sentence (ledger lines § 7).
- **Advisories 8, 9, 10 and 12** were applied.
  - 8 adds 1 raw to FIX.9: 307 raw, about 1,044 at 3.4 times, 890 at 2.9 and 702 to 885 measured, stopping past about 369.
  - Finding 13 is covered by point 3.

### K. The split (ruling 2, point 6)

- **The cost of one part.** With points 2 to 4, FIX.11 would have been about 460 raw, about 1,564 at 3.4 times, so it was split at the expected seam.
- **The two parts.** FIX.11 (row 101i, ADR-403) takes the dry runs and the production identity. FIX.11a (row 101j, ADR-404, inserted at FIX.11's close, deadline T105, branch `stevenvitali/heniochos-spec1-fix-11a`, file `101j_FIX.11a__production-configuration-and-bin-start.md`) takes the configuration document, `runs`, the check, the production `run` and the `bin`'s start.
- **The configuration member.** `operator.designation` stays in FIX.11, as the identity's input. FIX.11a reads it from the document.
- **The names.** T100e's "owed to FIX.11" reads as FIX.11 and FIX.11a. Both contracts record it.

| part | source raw | cases raw | raw | at 3.4 | at 2.9 | at the measured rates | checkpoint (raw, at 3.4) | stop past | named cut |
|---|---|---|---|---|---|---|---|---|---|
| FIX.11 | 107 | 164 | 271 | 921 | 786 | 581 to 760 | 203, 690 | about 787 | FIX.9's resume case, if it came here, on to FIX.11a |
| FIX.11a | 106 | 126 | 232 | 789 | 673 | 485 to 643 | 150, 510 | about 679 | the `bin`'s process case, to T105 |

- **FIX.9's named cut** (AC4, about 26 raw) goes to FIX.11, which has the room: about 297 raw, about 1,010 at 3.4 times, stopping past about 717. If it passes on, FIX.11a would be about 877.

### L. Review B (ruling 3)

- **The 50 replacements.**
  - All 42 C10 replacements were applied by script from the review's fenced block, each unique.
  - 42 was amended (point 3): the cut is taken only at the checkpoint.
  - Of the L replacements, 43 to 48 and 50 fall in § 9. 49 falls in the REC.2 note in § 7, the one line shared across the inserts. It edits only FIX.10's clause there, so no FIX.9 or FIX.11 clause changes.
- **Finding 1, `plan-resolves`:** adopted as given (replacements 3, 4, 10 to 13, 19 to 22, 35 and 36).
- **Point 4, the discard rule.** AC2 (a) re-runs `createRun` after the fault and sees the records and the blob commit together. It is priced at 4 raw.
  - FIX.10 is now 339 raw: about 1,153 at 3.4 times, 983 at 2.9, and 733 to 954 at the measured rates.
  - The checkpoint is 161 raw (547), stopping past about 498, which catches a rate above about 3.09.
  - The named cut (AC2 (d), AC3 (b) and AC3 (c), about 99) leaves about 1,054, at the read budget. The ruling's figures (1,139, 157 and 492) predate point 4.
- **Point 5, the date form.** Every OPEN FINDINGS, PHASE LOG and `> Amended` line carries `<day>`. The Plan extensions lines and `updatedAt` carry `<date>`.
- **Point 6, the two rulings.** They are recorded in ADR-402's decisions (deliverable 10), and review points 1 and 5 are marked ruled.
- **Point 7, the cap.** Every contract's host-safety note reads "the host-resource cap in force when the worker's START is written", with no figures.
- **Also.** FIX.10's ledger lines no longer say a committed claim report is regenerated: its case's report is regenerated under its temporary root (review B, finding 5).

### M. The PHASE LOG lines, filled

With a real day, base and chain tip and "2 rounds", the lines measure:
- FIX.9: 1,761 bytes;
- FIX.10: 1,790;
- FIX.11: 1,501;
- FIX.11a: 1,470.

Each is under 2,048.

### N. The validator's third run (2026-12-15T09:44:13Z)

- **The run.** One tree-mode run in the START's form, on a fresh archive of 944c5674. Placed:
  - rows 101g, 101h, 101i and 101j, directly after `101e`;
  - the four contracts;
  - the four Plan extensions lines and the four PHASE LOG lines;
  - `nextTicket: FIX.9`;
  - the three OPEN FINDINGS lines (§§ 6.1, 6.4 and 6.5);
  - the six notes.
- **The result:** exit 0, no violations, 145 warnings. They are the 140 accepted lines, the `nextTicket 'FIX.9'` artefact ('T100e' has not landed at 944c5674), and the four reqindex lines in § 8. No other line: FIX.11a's id and row 101j raise none.
- The copy and the scratch directory were deleted afterwards.

## Addendum 3 — round 2 (the coordinator, 2026-12-15T10:18:36Z)

- **Round 2** (a fresh-context review of FIX.11 and FIX.11a at rev-2) returned REVISE with 39 replacements, applied by script, in order, with no further review.
- **Its ruling** is `docs/planning/work/_coordinator/2026-12-15-FIX.11-review-2-ruling.txt`, SHA256 cc4fa166e5ae23111bfe7b4f9e2dc26f8b64987602ca4256e2d3c009e989415d, a gitignored work file.
- **The installation record's and the configuration document's reads move to `sdk`'s host port** (`installation`, `operatorFile`; `sdk` 0.20.0 at FIX.11), because `reference-agent`'s REQ-DX-300 scan bars built-ins and parsing in its source, and no exception is granted.
- **REQ-SEC-518 for a direct composition** stays the § 6.5 OPEN FINDINGS line, routed to REC.2.
