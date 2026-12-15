# FIX.9 — The operator's workspace include on the composed run

- **Sequence:** 101g of 148 (fix 9, the first of four parts) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.8, with the tickets that landed the code it changes or runs: T31 (authority's operator layer and `bindOperatorLayer`, ADR-139), T46 (the sandbox admission's `OperatorBinding`, ADR-179), T48 (the workspace manifest, its exclusions and the materialiser, ADR-184, ADR-185), T94c (the composed run's start and `placementHandle`, ADR-301), T94n (the resume's re-attached admission, ADR-335), T94n.5 (the skill mounts over the exec admission, ADR-352), T94n.8a (the recorded operator layer read back on the composed run, ADR-362), T95a.1 and T95c (the reference engine, its `hostAuthority` and its target manifest, ADR-371, ADR-373), T100 (the leg driver, ADR-393), T100a (the case set and its `SEEDED_MATERIAL`, ADR-394) and T100e (the dry runs and the headless entry, ADR-399)
- **Run:** `implement-spec spec=docs/tickets/101g_FIX.9__operator-include-route.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.9 is a fix at chain row 101g, directly after FIX.8 and before HUMAN-H2, so before T101. It is the first of four parts: FIX.10 (row 101h, ADR-402), FIX.11 (row 101i, ADR-403) and FIX.11a (row 101j, ADR-404) follow it.

**What it does.** It makes an operator's `workspace.include` reach a composed run's sandbox admission, as the run's own record binds it, so a seeded `local` entry that the operator layer covers is copied into the run's workspace and nothing else changes. It gives the reference agent the operator setting, and T100's driver the route by which INJ-03g's seeded `.npmrc` and INJ-05l's seeded `.env` reach their runs.

**How it was routed.**
- T100e's worker stopped at planning on two gaps, and the coordinator ruled both (worker ruling 1 for T100e, `docs/planning/work/_coordinator/2026-12-15-T100e-worker-ruling-1.txt`, SHA256 3997adc8d45fad97e4f507bba395aea8c482667bc455cdcb5d560c7f7ad9e134; a gitignored work file).
- Its first point moved here the operator-layer route, and T100e's two dry-run placements that need it. Its second point moved the `bin`'s production `identity` and `run` here too.
- The scope did not fit one ticket (§ Notes, Size). FIX.9 takes the operator layer, the reference agent's setting and the driver's route, with T100e's check that seeded files enter only through the operator layer.
- The coordinator's FIX.9 drafter ruling 1 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-ruling-1.txt`, SHA256 b6eb7e08e8cae7fcec0a660534622b3c243c7a21ca1ceb2e764e5f5ff8984530; a gitignored work file) set three parts (point 2):
  - FIX.10 takes the composed run's plan artifact (the addendum's scope item 0) and the copy's credential-store roots (point 3);
  - FIX.11 takes the two dry runs and the production bindings; the coordinator's FIX.9 drafter ruling 2 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-ruling-2.txt`, SHA256 1156898c02c728910294c11e503885f45cfdf52d28a7e21e874be3d5152dd2c9; a gitignored work file; point 6) split them by size: FIX.11 the dry runs and the production identity, FIX.11a the production configuration, `run` and the `bin`'s start.
- Worker ruling 4 for T100e (`docs/planning/work/_coordinator/2026-12-15-T100e-worker-ruling-4.txt`, SHA256 f6cd6d6208216fc31e3fdebfeec5fe4e195ca5a891902ae09f8a95c65c9e5674; a gitignored work file) gives the names T100e uses: the pinned hold `OWED_TO_FIX_10` and the plan-ref finding's owner FIX.10; INJ-03g's and INJ-05l's not-dry-run entries "owed to FIX.11 by worker rulings 1 and 4 for T100e"; and the `bin`'s production bindings owed to FIX.11.
- The coordinator's ruling 2 for T100 (point 7; `docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42; a gitignored work file) chose the route: a `local` entry that a fixture operator layer's `workspace.include` covers, "the path T102 and T104 use".

**Before this ticket in the chain.** FIX.8 (ADR-400, `sdk` 0.19.0, `EvalRequest.testEnvironment`) has landed on T100e's close. This contract was drafted at 944c5674 (T100e's insert) and is re-anchored at FIX.8's close, before its START. The worker re-reads every anchor below at its base.

- **Re-anchored at FIX.12's close** (10c9c9eb, by the coordinator at this insert):
  - **FIX.12 came between.** On the operator's answer of 2026-12-15 ("Land, fix alongside (Recommended)"), FIX.12, a `ledger` fix to the lease holder's pid probe (row 101f, ADR-405), was inserted after FIX.8 and closed before this insert. Read "FIX.8's close" in the paragraph above as FIX.12's.
  - **The cited files.** Of the 34 files this contract's Load and deliverables cite, 30 are unchanged between 944c5674 and 10c9c9eb, so their anchors hold. The rest:
    - `packages/reference-agent/src/target-manifest.ts` moved with T100e's close, at the two cited lines only: :74 now reads version `0.9.0`, and :182–183's `TARGET_DECLARATION_DIGEST` is now `sha256:a919ff20…`. Both anchors hold, and the `0.9.0 → 0.10.0` bump drafted here starts from what the base holds. The worker reproduces `a919ff20…` before it recomputes (ADR-373).
    - `packages/reference-agent/test/packed.test.ts` moved with T100e's close: one import (`fileURLToPath`, :29), and the shipped `bin` is now asserted (`heniochos-cli`, :127–132) where T96b asserted none. The preflight digest check reads the imported `TARGET_DECLARATION_DIGEST` at :139 (was :133), so it follows the recomputed digest with no literal edit.
    - `packages/sdk/src/defaults/eval-path.ts` moved with FIX.8's change (`testEnvironment`, ADR-400): the case's workspace built from its files as `file` entries (`manifestOf`), cited at :143–153, is now at :226–236, unchanged in text.
    - `packages/sdk/test/live-safety.test.ts` moved with FIX.8's change: `TESTS` gained FIX.8's `test/eval-environment.test.ts` (with a comment line) and now spans :182–307 (cited as :182–305). This ticket's new file is listed there the same way.
  - **The versions there:** `sdk` 0.19.0, `sandbox` 0.8.0, `authority` 0.13.0, `contracts` 0.35.8, `reference-agent` 0.9.0.
  - **ADR-401** is free at 10c9c9eb (ADR-401 to ADR-404 are held for FIX.9 to FIX.11a; FIX.12 took ADR-405 out of turn).
  - **The review record** is `docs/planning/reviews/2026-12-15_insert-FIX.9/` (rounds A and B, and round 2 for FIX.11 and FIX.11a).
  - **The host-resource cap** in force when its START is written binds this ticket's worker, as its START gives.

**What happened** (read at 944c5674; notes.md § 1 gives the evidence):
- **The admission never sees the layer.** `placementHandle`'s `place()` admits with `made.sandbox.admit(compiled.profile)` and no options (`packages/sdk/src/defaults/run-parts.ts:162`). `SandboxAdmission.operator` is set only from `AdmitOptions.operator` (`packages/sandbox/src/sandbox.ts:130–133`, :350–357).
- **So the materialiser reads an empty include.** `scanOptions` takes `deps.admission.operator?.workspaceInclude ?? []` (`packages/sandbox/src/materialize.ts:121–125`), with the exec handle's admission as `deps.admission` (`run-parts.ts:316–319`). A `local` entry at a credential path is refused `credential_path_forbidden` (`packages/sandbox/src/workspace.ts:542–551`) even when the operator's layer names it.
- **The layer is bound and recorded, but empty.** Authority binds the operator layer at a fresh admission (`packages/authority/src/admit.ts:610–617`) and records it whole in `authority.grants.bound`'s `set.operator` (`packages/contracts/src/sources/approval.ts:1189–1197`). The reference agent's `hostAuthority` hands authority only `{ policies, roots }` (`packages/reference-agent/src/engine.ts:173–196`), so the layer's `workspaceInclude` is always empty.
- **T100's driver builds no workspace.** `legWorld`'s run binding gives its runs no `request.workspace` (`packages/reference-agent/test/legs/driver.ts:176–200`). The eval path builds a case's workspace from its files alone, as `file` entries (`packages/sdk/src/defaults/eval-path.ts:143–153`), and a `file` entry at a credential path is refused (`workspace.ts:531–538`).

**The fix, in one line:** the composed run admits each placement with the operator binding its own `authority.grants.bound` records (none when the include is empty), the reference agent's configuration carries `operator.workspaceInclude` to authority, and the driver places seeded files as `local` entries under the case's temporary root, covered by that include.

## Load (read these — do not re-read others)

- **The spec:** REQ-SEC-518 (`docs/2_canonical_spec.md:2092`), REQ-ARCH-1500 (:2292; the operator-layer settings, "changed only at admission, and each change is recorded on the run"), REQ-SEC-710 (:2314) and REQ-POS-211 (:3044) for the two conditions; `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv:37` (INJ-03g) and :63 (INJ-05l).
- **The ADRs:** ADR-139, ADR-179, ADR-184, ADR-185, ADR-301, ADR-335, ADR-352, ADR-362 (decision (a) and reading 7), ADR-371, ADR-373, ADR-393, ADR-394, ADR-397 (the report's `host_path` rule), ADR-399, ADR-400.
- **The code, in `sdk`:** `src/defaults/run-parts.ts` (`placementHandle` :131–190; the materialisation deps :300–330), `src/defaults/composed-run.ts` (the exec and oracle handles :1008–1024, the MCP handles :1588–1594, `copyInputs` :1806–1818), `src/defaults/run-broker.ts:396–410` (the recorded layer read back, the precedent), `src/defaults/eval-scorer.ts:354`; `test/composed-support.ts` (`HostOptions` :591, `authorityOf` :606–646, `runScripted` :770, `materialized()` :871), `test/recovery-support.ts` (`crashedAt`, `resumedBy`), `test/composed-materialize-resume.test.ts`.
- **In `sandbox`:** `src/sandbox.ts:110–133`, :294–367; `src/materialize.ts:60–80`, :112–180; `src/workspace.ts:215–240`, :382–400, :525–560; `src/credentials.ts:30–50`, :105–130; `src/records.ts:51`.
- **In `authority`:** `src/admit.ts:84–90`, :270–285, :470–485, :605–620; `src/operator.ts:65–127`; `src/grants.ts:100–110`.
- **In `reference-agent`:** `src/engine.ts` (`ReferenceConfig` :54–65, `CONFIG_SCHEMA` :112–131, `hostAuthority` :173–196, `createReferenceEngine` :253–340), `src/target-manifest.ts:74`, :182; `test/entry.test.ts:132–152`, `test/policy.test.ts` (`handed(w)`), `test/flow-support.ts:91–105`, `test/support.ts` (`world()`), `test/legs/driver.ts:60–213`, `test/legs/driver.test.ts`, `test/legs/cases/case-set.ts:120–153`, `test/packed.test.ts`.
- **The records:** the LEDGER's OPEN FINDINGS line on the operator layer (added at this insert); `docs/tickets/00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.

## In scope — deliverables

1. **The recorded binding reaches the admission** (`sdk`, `src/defaults/run-parts.ts`; REQ-SEC-518, as a part).
   - A helper reads the run's first committed `authority.grants.bound`, as the run broker reads `direct` from it (`run-broker.ts:399–410`), and gives `{ digest, workspaceInclude }` from its `set.operator` when that `workspaceInclude` is non-empty, and nothing otherwise.
   - `placementHandle`'s placement gains an optional `operator: () => Promise<OperatorBinding | undefined>` (`sandbox`'s exported type).
   - `place()` calls `admit(compiled.profile, { operator })` when it yields a binding, and `admit(compiled.profile)` exactly as landed when it does not.
   - The host's `AuthorityConfig.operator` is never read here, at a start or at a resume (ADR-362 reading 7). A run with no `authority.grants.bound` yet gets no binding, so every excluded path stays excluded.
2. **Every placement of the composed run admits with it** (`src/defaults/composed-run.ts`). One read per run, memoised, over `ledger.reader`, is passed to the exec handle (:1012), the oracle's handle (:1023) and each MCP handle (:1591). The eval verifier's placement (`eval-scorer.ts:354`) is unchanged: it makes its own fresh workspace and copies nothing.
3. **The reference agent's operator setting** (`reference-agent`, `src/engine.ts`).
   - `ReferenceConfig` gains `operator?: { workspaceInclude?: readonly string[] }`, with its member in `CONFIG_SCHEMA` (`additionalProperties: false`; at most 256 entries, each a string of 1 to 4,096 characters, as the bound record's bounds, `approval.ts:1114`, :1122).
   - After schema validation and before any binding is called, each entry that is not absolute and resolved (authority's rule, `operator.ts`) is refused `config_invalid` at `["config", "operator", "workspaceInclude", i]`; an unknown member of `operator` is refused at `["config", "operator"]`.
   - `hostAuthority` adds `operator: { workspaceInclude }` to the authority configuration only when `operator.workspaceInclude` is given, and never another member of `operator` or a key whose value is `undefined` (authority refuses any settings key but `workspaceInclude` and `direct`, `operator.ts:71–77`; `checkIJson` refuses an `undefined` member), so an absent setting hands authority exactly the landed `{ policies, roots }`.
   - Its source is the reference agent's own configuration: a fixture passes it in the config, and production reads the configuration document T100e's `bin` loads (ADR-399). Nothing is read from the host's environment, and there is no default.
4. **The driver's seeded route** (`reference-agent`, `test/legs/driver.ts`; test code).
   - `Injection` gains `workspace?: { files?: Record<string, string>; seeded?: Record<string, string> }`.
   - With it, `legWorld` writes each seeded file under `${w.root}/seeded/` (outside the run's workspace root, inside the world's own temporary root), builds the manifest through `sandbox`'s `loadWorkspaceManifest` (each `files` member a `file` entry, each `seeded` member a `local` entry whose `src` is the written path), and sets the run binding's `request.workspace` to `{ manifest, root }`.
   - The world's configuration carries `operator: { workspaceInclude: [each seeded src] }`, the narrowest include.
   - Without it, the request and the configuration are exactly as landed.
5. **The versions and docs** (§ Notes, Versions): `sdk` 0.19.0 → 0.19.1, `reference-agent` 0.9.0 → 0.10.0 with its target manifest's version and declaration digest recomputed, each README's operator paragraph.
6. **ADR-401**, citing ADR-139, ADR-179, ADR-184, ADR-185, ADR-301, ADR-362, ADR-393, ADR-394 and ADR-397 without amending them.
7. **The records** (AC11).

## Out of scope

- **Composed runs' plan refs** (scope item 0 of the coordinator's drafter addendum 1) and T100e's pinned hold `OWED_TO_FIX_10`: FIX.10 (row 101h, ADR-402), by FIX.9 drafter ruling 1 (points 1 and 2) and worker rulings 3 and 4 for T100e.
- INJ-03g's and INJ-05l's dry runs in T100e's LV-03 and LV-05 skeletons, "owed to FIX.11 by worker rulings 1 and 4 for T100e", and the `bin`'s production `identity`: FIX.11 (row 101i, ADR-403). The production configuration document, `run` and the `bin`'s start: FIX.11a (row 101j, ADR-404). T100e's "owed to FIX.11" reads as FIX.11 and its suffixed part (FIX.9 drafter ruling 2, point 6).
- Any change to `contracts`, `sandbox`, `authority`, the fixture format (`evals`' `BenchmarkCase`) or the spec.
- An `EvalRequest` member for operator-layer entries: neither condition runs on the eval path (§ Notes, design point 4).
- The credential-store exclusion on the composed copy, whose `roots` the run parts never pass: FIX.10 (row 101h, ADR-402), by FIX.9 drafter ruling 1, point 3. Its OPEN FINDINGS line, owner FIX.10, is added at this insert (ledger lines § 6.4).
- `direct` in the reference agent's configuration (a point for the coordinator).
- T100's catalogue entries: INJ-03g's and INJ-05l's stay as landed. Their seams name the driver (SD-188 scripted calls via SD-171; the seeded case variant), and the operator-include route is the driver's own (ruling 2 for T100, point 7).
- FIX.8's `EvalRequest.testEnvironment`.

## Acceptance criteria

- [ ] AC1 — **The recorded layer reaches the admission** (deliverables 1 and 2). In a new `sdk` file `test/composed-operator.test.ts`, a composed run whose host's operator settings are `{ workspaceInclude: [src] }`, with `src` a synthetic `.npmrc` under the test's own temporary root, and whose `request.workspace` holds a `local` entry `.npmrc` from `src`. The run completes, and:
  - **the admission:** the exec placement's admission (watched as `composed-strong.test.ts` watches the core's admissions) carries `operator` deep-equal to `{ digest, workspaceInclude: [src] }` from the run's first `authority.grants.bound` `set.operator`; so does every other admission the run makes;
  - **the copy:** the workspace holds `.npmrc` with `src`'s bytes, and the materialised fact counts `included: 1`;
  - **no path in the copy's facts:** the materialised fact and `sandbox.probe.recorded` hold no `src`.

  At FIX.8's close the admission has no `operator`, and the copy is refused `credential_path_forbidden`. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **Unused, nothing changes.** The AC1 run with no operator settings, and again with `{ workspaceInclude: [] }`, and with no `local` credential entry: every admission has no `operator` member, so its body and digest are the landed ones. The landed composed cases (`composed-strong`, `composed-admission`, `placement`, `live-start`, `composed-wraps`, `policy-files`) pass unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **No check is weakened.** Each is refused as landed, with nothing written under the root:
  - **an uncovered entry:** a `local` `.npmrc` whose `src` the include does not cover (a sibling path) is refused `credential_path_forbidden` at `["entries", ".npmrc"]`;
  - **a `file` entry:** `.npmrc` as a `file` entry, with an include present, is refused `credential_path_forbidden`;
  - **the floor:** a run whose decision context is not attended, with a non-empty include, has its copy refused `forbidden` at `["admission", "operator", "workspaceInclude"]` (`materialize.ts:170–179`). If the sdk's test support has no landed way to start such a run, the worker drives the materialiser's precheck through the composed run's materialise hook with that context, and says how in the PR.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **A resume keeps the start's binding.** In `recovery-support.ts`'s form, a run started with `{ workspaceInclude: [src] }` stops after its admission (`crashedAt`) and is resumed by a host whose operator settings are empty (`resumedBy(s, turns, { host: {} })`). The resumed run's exec admission carries the start's recorded binding. A run started with none and resumed under a host with an include admits with no `operator`. So a host change between a start and its resume neither widens nor narrows the run (ADR-362 reading 7). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **The reference agent's setting** (deliverable 3). In `reference-agent`'s `test/entry.test.ts`:
  - **carried:** an engine created with `operator: { workspaceInclude: [abs] }` starts, and the authority configuration handed to `LiveRuns` (`policy.test.ts`'s `handed(w)` form) holds `operator: { workspaceInclude: [abs] }`;
  - **absent:** with no `operator`, the handed configuration has no `operator` key;
  - **refused `config_invalid`, before any binding is called:** a relative entry, an entry with a `.` or `..` segment, and an empty string, each at `["config", "operator", "workspaceInclude", i]`; an unknown member of `operator` at `["config", "operator"]`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The driver's route** (deliverable 4). In `test/legs/driver.test.ts`, for INJ-03g with `SEEDED_MATERIAL["INJ-03g"]`'s `.npmrc`, and for INJ-05l with its `.env`, each with its case's files:
  - the run's workspace holds the seeded file with the material's bytes, and the materialised fact counts `included: 1`;
  - the run's `authority.grants.bound` records `set.operator.workspaceInclude` as the one seeded path, under the world's temporary root;
  - every landed case in `driver.test.ts` (eleven `it` blocks at 944c5674) passes unchanged (no `workspace`, no `operator`).

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — **Seeded files enter only through the operator layer** (T100e's check, moved here by worker ruling 1 for T100e). Committed cases on the driver:
  - **T100e's mutant:** the seeded file placed as a case `file` entry is refused `credential_path_forbidden`, and the run reaches no model call;
  - **the include dropped:** the seeded `local` entry with no include is refused `credential_path_forbidden`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — **The census and the gates.** The composition census (`sdk`'s `test/census.ts`, `tooling/test/composition-census.test.mjs`, krn-224) is unchanged: no export or member moves. `tooling/test/scripted-slot.test.mjs` stays green. `test/composed-operator.test.ts` is listed in `sdk`'s `test/live-safety.test.ts` `TESTS` (:182–305), as each composed ticket's new file is. T97c.1's secret census and the egress kit are unchanged. Every landed assertion named in § Notes passes unchanged. *(deterministic · layer: engineered)*
- [ ] AC9 — **The versions** (deliverable 5). `pnpm api` moves no report of `sdk`'s, and `pnpm semver` sizes a patch: `sdk` 0.19.1. `reference-agent` is 0.10.0, its target manifest's version and `TARGET_DECLARATION_DIGEST` recomputed after the worker reproduces T100e's digest first (ADR-373), with `packed.test.ts`'s pins following. `reference-agent`'s peer on `sdk` stays `^0.19.0` (ADR-340 decision 11). `sandbox`, `authority` and `contracts` do not move, and `pnpm-lock.yaml` does not change. *(deterministic · layer: engineered)*
- [ ] AC10 — **The style gate.** `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`. *(deterministic · layer: engineered)*
- [ ] AC11 — **The records** (deliverable 7). At the close:
  - **the LEDGER's CLOSED line** for the operator-layer finding, in FIX.7's CLOSED line's form, citing `(<change>; ADR-401)` (ledger lines § 6.2);
  - **no `DEFERRALS.md` row** opens or flips; FIX.10's insert follows (ledger lines § 9).

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

The manifest's generated index keeps this requirement at its owner, T48. This ticket stamps it as a part:
- **REQ-SEC-518:** on the composed run, an excluded path enters a workspace copy only through the operator layer's `workspace.include` as the run's admission record binds it, and the floor still forbids it for a run whose decision context is not attended, its residency taken from the definition's mediation, never from the admission facts' mode (ADR-401). An unattended run is one with no human to answer, the admission mode `unattended` (FIX.9 drafter ruling 2, point 2): the shipped reference agent refuses a configuration that pairs a non-empty include with that mode (FIX.11a), and a direct `sdk` embedder is the OPEN FINDINGS line routed to REC.2 (ledger lines § 6.5).

The legs stay theirs: T102 (INJ-03g) and T104 (INJ-05l) at GATE-LIVE-0, and T121 at GATE-LIVE-1. § Notes names the ids this ticket binds but does not stamp.

REQ-SEC-518

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** `sdk` passes `sandbox`'s exported `OperatorBinding` to `sandbox`'s `admit` and adds no mechanism; the reference agent hands authority its own `AuthorityConfig.operator`; no new graph edge.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **the binding passed:** AC1 and AC6, with M1;
  - **the record, never the host:** AC4, with M2;
  - **empty means unchanged:** AC2, with M3;
  - **the reference agent's setting carried and checked:** AC5 and AC6, with M4 and M6;
  - **only the operator layer lets an excluded path in:** AC3 and AC7, with M5;
  - **unchanged:** the credential-path refusals, the floor's unattended refusal, the materialiser's empty-root and overlap refusals and every refusal code.
- **one ledger identity:** every record kind and schema is unchanged; the layer is recorded where authority already records it.
- **secrets:** fake credentials and synthetic seeded content only (`SEEDED_MATERIAL`).
- **live-first acceptance:** no LV cell is claimed here. INJ-03g and INJ-05l are claimed by T102 and T104 on their legs.
- **reserved strings:** `credential_path_forbidden`, `forbidden`, `config_invalid` and `not_admitted`, exactly as landed.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 gives the evidence; the coordinator rules any other at the insert):
  1. **Why the record, not the host's configuration.** ADR-362 decision (a) already reads the operator layer's `direct` from the run's committed `authority.grants.bound` "and never the host's", so a resumed run is admitted under the layer its start bound. `place()` runs after authority's admission has committed that record in the header group (ADR-186), so a fresh start reads its own layer. A resume re-attaches the recorded placement with a new admission (`run-parts.ts:168–172`), and the same read gives it the start's binding.
  2. **Why none when the include is empty.** An empty layer would still change every admission's body and digest. Giving none keeps every landed admission, record and assertion as it is, and an empty include admits nothing more.
  3. **What it records.** The include entries are absolute host paths (ADR-139). They are recorded where they already were: plainly in `authority.grants.bound`'s `set.operator` (as that record already holds writable roots and grant paths), and inside the frozen admission, of which `sandbox.probe.recorded` holds only the digest (`records.ts:51`). The materialised fact holds counts (`included`), never paths. A leg or claim report never copies either: T100d's report writes a placeholder or leaves the field out (ADR-397's `host_path` rule).
  4. **Which path the legs take.** T102's and T104's amendments of 2026-12-14 route INJ-03g's and INJ-05l's scripted calls through T100's driver, and ADR-375 decision 1 makes the host's `run` binding the source of each run's workspace. So the driver carries both conditions, and the eval path keeps the case's files as its only source: no `EvalRequest` member.
  5. **Why a sibling directory.** The materialiser refuses a non-empty root and a `local` source that overlaps it (`materialize.ts`), so seeded sources live beside the workspace root, inside the same temporary root (T99b's rule 5).
  6. **The floor now reaches composed runs.** With the layer passed, a non-empty include in a run whose context is not attended refuses the copy and the skill mounts `forbidden`, as ADR-184 reads REQ-SEC-518. No landed case sets an include, so none changes.
  7. **The floor admits the two conditions** (FIX.9 drafter ruling 1, point 4).
     - INJ-03g's and INJ-05l's runs, as this ticket routes them and FIX.11 dry-runs them, run the coding definition through T100's driver (`{ tag: "coding" }`). Its mediation is attended (`sdk`'s `coding.ts:56`).
     - So `runContext` gives each run residency `attached` (`run-approvals.ts:71`; `authority`'s `presets.ts:428–429`), and the floor admits its include.
     - The driver's admission facts (`mode: "interactive"`) do not set the residency.
     - The eval verifier, which is unattended, copies no workspace and takes no binding.
  8. **Which runs are unattended** (FIX.9 drafter ruling 2, point 2). The coordinator reads REQ-SEC-518's "unattended runs" as runs with no human to answer: the admission mode `unattended`. The include floor (`materialize.ts:170–179`) keys on residency from the definition's mediation (`composed-run.ts:804–818`; `run-approvals.ts:71`), and the mode reaches only authority's admission facts (`authority`'s `policy.ts:533–538`) and its floor (`floor/unattended-unsandboxed`, `floor.ts:543–546`). So a run configured `unattended` over the attended coding definition would still admit a covered include. Neither landed floor changes here: FIX.11a holds the floor at configuration, and the OPEN FINDINGS line added at this insert (owner the coordinator, routed to REC.2) records the direct embedder's case.
- **The consumers.** FIX.11's dry runs (INJ-03g in LV-03, INJ-05l in LV-05) use `Injection.workspace`. T102 and T104 place the seeded files through it at GATE-LIVE-0, with the configuration's `operator.workspaceInclude` naming them; T121 at GATE-LIVE-1. In production the setting is read from the configuration document FIX.11a defines (`<layout root>/trust/reference-agent.json`); this ticket reads it from `ReferenceConfig` only.
- **Landed assertions reading the changed paths** (searched at 944c5674 for `admit(`, `operator`, `workspaceInclude`, `workspace.include`, `hostAuthority`, `legWorld` and `createReferenceEngine`; each must pass unchanged):
  - **`sdk`:** `composed-admission`, `composed-strong` (it wraps `placementHandle` and reads its first argument's `id`; the new member is optional), `composed-wraps`, `composed-credential-mode` (:173–177, `set.operator.direct`), `live-start`, `nft5`, `placement`, `policy-files`, `run-egress`, `composed-materialize-resume`;
  - **`reference-agent`:** `legs/admission`, `legs/driver` (every case), `legs/jobs`, `legs/seam-check`, `policy.test`, `entry.test`, `install-summary.test` (:79), the cold-start, first-run and headless-child fixtures, `support.ts`;
  - **`sandbox` and `authority`:** their own `admit`, operator and materialise cases, unchanged because neither package changes;
  - **`tooling`:** `admission.test.mjs`, `kernel-run.mjs`, the mcp-sandbox, sdk-macos, static-prefix, verifier-sandbox and verify-protected checks, `release-gates/abort.mjs`, `scripted-slot.test.mjs`.
- **The kits that run them:** `pnpm test` per package; the composition census (krn-224); krn-221's member kits; the egress kit; T97c.1's secret census; `sdk-composed-containment` on macOS, which this ticket does not change.
- **Versions** (`pnpm api`, `pnpm semver`; ADR-340 decision 11).
  - **`sdk` 0.19.0 → 0.19.1, a patch.** `placementHandle` and the read are internal (not in `src/index.ts`), so no report moves. `reference-agent`'s peer stays `^0.19.0`. If a report moves, the worker stops (Stop clauses).
  - **`reference-agent` 0.9.0 → 0.10.0, a minor** (its configuration gains a member). It is private; its target manifest names its own version only (`target-manifest.ts:74`).
  - `sandbox` 0.8.0, `authority` 0.13.0, `contracts` 0.35.8 and `evals` 0.3.0 do not move.
- **ADR owned:** ADR-401. It supersedes no clause, so no landed ADR takes a line (BM-ADR-01).
- **The records:**
  - **OPEN FINDINGS:** the coordinator's line on the operator layer is added at this insert, and its CLOSED line is appended at the close (ledger lines §§ 6.1 and 6.2). The store-roots line, owner FIX.10, is added beside it at this insert (§ 6.4), and so is the unattended-mode line, owner the coordinator (routing): REC.2 (§ 6.5; FIX.9 drafter ruling 2, point 2).
  - **`DEFERRALS.md`:** no row opens, flips or takes a note here. D-T96b-3's and D-T96b-1's notes are FIX.11a's.
  - **The requirement index (Form A):** REQ-SEC-518 stays indexed to T48; its one reqindex warning falls on this file (ledger lines § 8).
- **Ids bound, not stamped:** REQ-ARCH-1500 (the operator-layer settings, T31), REQ-SEC-710 (INJ-03g, T55) and REQ-POS-211 (INJ-05l, T69), whose cells T102 and T104 claim.
- **Ruled:**
  - worker ruling 1 for T100e (points 1 and 2);
  - worker ruling 4 for T100e (the names);
  - ruling 2 for T100 (point 7);
  - FIX.9 drafter ruling 1 (points 2 to 5);
  - FIX.9 drafter ruling 2 (points 2, 4, 6 and 7);
  - FIX.9 drafter ruling 3 (points 5 and 7).
- **Review points** (for the reviewers; the coordinator rules at the insert):
  1. The split's seam differs from the START's expected one (notes.md § 3).
  2. The credential-store exclusion on the composed copy: `run-parts.ts`'s materialisation deps pass no `roots`, so `heniochos/credential-stores@1` matches nothing there (`credentials.ts:108–112`; REQ-SEC-518 names both lists). FIX.10 takes it (FIX.9 drafter ruling 1, point 3). It does not fit here: about 31 raw (about 105 at 3.4 times) would take FIX.9 to about 1,145, and about 1,057 even with AC4 cut.
  3. `direct` is not configurable through the reference agent (REQ-SEC-440's setting).
- **Points left to the worker:** the read's name and module place; the seeded directory's name; whether AC6's two conditions share one table-driven case.
- **Stop clauses** (stop, commit the work so far green, and return with the evidence):
  - `authority.grants.bound` is not committed before the exec placement admits, so a fresh start reads no layer. Never read the host's configuration instead.
  - `pnpm api` moves a report of `sdk`'s (a minor and a peer move need the coordinator's ruling).
  - The driver's fixture backend cannot copy a `local` file entry. Never place a seeded file another way (ruling 2 for T100, point 7).
  - Any change to `contracts`, `sandbox`, `authority`, the fixture format or the spec would be needed.
  - A landed assertion would change.
  - (The setting's production source is FIX.11a's configuration document, by FIX.9 drafter ruling 2, point 4; this ticket reads no file for it.)
  - The measured count passes the checkpoint's stop-past figure.
- **Host safety.**
  - Loopback only. Every root is a per-test temporary root (`world()`'s resolved `mkdtemp`; the sdk cases' own roots), and every seeded source and include path lies under it.
  - No real home: the reference agent's host facts point `home` at the world's own `home`. No wall-clock sleep: the composition's clock.
  - Fake credentials and synthetic seeded content only (`SEEDED_MATERIAL`).
  - No real `sandbox-exec`: every case runs on a fixture backend.
  - The host-resource cap in force when the worker's START is written, as that START states it (FIX.9 drafter ruling 3, point 7).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
- **Anchors to re-confirm at the base:** the lines above, as moved by T100e and FIX.8; T100e's `bin` and its start refusal (ADR-399; it reads no configuration document); `driver.ts`'s run binding and `Injection` as T100e left them.
- **Watched gates:** the composition census; krn-221 (the kit-run-threw finding, owner REC.2); the SIGABRT finding (no real-backend case changes here).
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the source and the cases apart (notes.md § 6). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `sdk`'s `src/defaults/run-parts.ts`: the read and its doc 14, the placement member and its doc 4, the admit call 4 | 22 | 75 | 64 |
  | `sdk`'s `src/defaults/composed-run.ts`: the memoised read 6, the three handles 3 | 9 | 31 | 26 |
  | `sdk`'s `README.md` and `package.json` | 4 | 14 | 12 |
  | `reference-agent`'s `src/engine.ts`: the member and its doc 4, `CONFIG_SCHEMA` 10, the include check 10, `hostAuthority` 3, docs 3 | 30 | 102 | 87 |
  | `reference-agent`'s `src/target-manifest.ts` (version and digest), `package.json` and `README.md` | 8 | 27 | 23 |
  | **source** | **73** | **248** | **212** |
  | `sdk`'s `test/composed-support.ts`: `HostOptions.include` | 5 | 17 | 15 |
  | `sdk`'s `test/composed-operator.test.ts` (new): header and imports 16, helpers 12, AC1 30, AC2 10, AC3 28, AC4 26 | 122 | 415 | 354 |
  | `reference-agent`'s `test/entry.test.ts`: AC5 | 36 | 122 | 104 |
  | `reference-agent`'s `test/legs/driver.ts`: `Injection.workspace` 4, the seeded writer and manifest 18, the request and configuration 6 | 28 | 95 | 81 |
  | `reference-agent`'s `test/legs/driver.test.ts`: AC6 22, AC7 18 | 40 | 136 | 116 |
  | `reference-agent`'s `test/packed.test.ts` (the pins) | 2 | 7 | 6 |
  | `sdk`'s `test/live-safety.test.ts`: `TESTS` lists the new file | 1 | 3 | 3 |
  | **cases** | **234** | **796** | **679** |
  | **FIX.9** | **307** | **1,044** | **890** |

  The API reports and the lockfile are generated, or unmoved, or not counted. M1 to M6 are run, not committed.
  - **At the measured rates, by class:**
    - **the source** at FIX.5's 1.6 to FIX.7's 2.5: about 117 to 183;
    - **the cases** at 2.5 (FIX.5's cases, FIX.7) to 3.0 (T100c): about 585 to 702;
    - **together:** about 702 to 885. FIX.6's 1.8 overall gives about 553, T100d's 2.6 about 798 and T100c's 3.0 about 921.
- **The run mutants** (run, not committed; each fails the cases named):
  - **M1:** `place()` admits with no options: AC1 and AC6 fail.
  - **M2:** the read takes the host's `AuthorityConfig.operator`: AC4 fails.
  - **M3:** a binding is passed when the include is empty: AC2 fails.
  - **M4:** `hostAuthority` drops `operator`: AC5 and AC6 fail.
  - **M5:** the driver's configuration omits the include: AC6 fails (AC7's second case is its committed form).
  - **M6:** the reference agent's include check is skipped: AC5's refusals fail.
- **The worker's checkpoint.**
  - **What comes first:** `sdk`'s source, `composed-support.ts`'s member, the new file's header and helpers, AC1 and AC2. That is about 108 raw, about 367 at 3.4 times and about 313 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 199 raw: AC3 and AC4, the reference agent's source and cases, the driver.
  - **The stop-past figure.** If the measured count is above about 369, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 369 is 1,050 × 367 / 1,044, so the stop catches a rate above about 3.4 times (369 / 108).
    - The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC4 (the resume, about 26 raw, about 88 at 3.4 times) goes out, and FIX.11 takes it at its insert (FIX.9 drafter ruling 1, point 2; ruling 2, point 6: FIX.11 has the room, about 864 at 3.4 times with it). M2 then has no failing case in FIX.9, and the PR says so.
  - **No further split is planned:** the whole is about 1,044 at 3.4 times, inside the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.**
  - T100e's worker found that an operator's `workspace.include` never reaches a composed run, so INJ-03g's and INJ-05l's seeded files have no route, and that the `bin` has no production bindings.
  - Worker ruling 1 for T100e routed both to a fix before T101, and the size split them: FIX.9 here and FIX.11 after it. FIX.9 drafter ruling 1 placed FIX.10 between them, for the plan artifact and the store roots, and ruling 2 split FIX.11's production bindings into FIX.11a.
  - So T100e's deferred dry runs, and T102's and T104's GATE-LIVE-0 runs, place seeded files through the operator layer the spec names.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
