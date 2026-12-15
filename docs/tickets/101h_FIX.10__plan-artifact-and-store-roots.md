# FIX.10 — The composed run's plan artifact and its copy's credential-store roots

- **Sequence:** 101h of 148 (fix 10, the second of four parts) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.9, with the tickets that landed the code it changes or runs: T12 (`PlanBinding` and the `compose.plan.bound` payload, ADR-069), T23 (the header group and its drafts, ADR-112), T26 (the plan binder and its `PlanStore`, ADR-120), T33 (the content model, its structural refs and capture, ADR-142), T48 (the credential lists and the materialiser, ADR-184, ADR-185), T72 (the invariant checker, ADR-244), T94c (the composed run's start, ADR-301), T94n.7 (`createRun`'s fifth argument through the composed wrapper, ADR-357), T100d (the leg report and the claim report, ADR-397, ADR-398), T100e (the dry-run case and its pinned hold, ADR-399) and FIX.9 (the operator binding on the composed run, ADR-401)
- **Run:** `implement-spec spec=docs/tickets/101h_FIX.10__plan-artifact-and-store-roots.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for FIX.9's insert and its FIX.9 drafter ruling 1; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.10 is a fix at chain row 101h, directly after FIX.9 and before HUMAN-H2, so before T101. It is the second of four parts; FIX.11 (row 101i, ADR-403) and FIX.11a (row 101j, ADR-404) follow it (FIX.9 drafter ruling 2, point 6).

**What it does.**
- A composed run's plan is committed as a structural artifact in the same transaction as the header group whose `compose.plan.bound` names it. The ref is `structural@1`: plain `sha256:` over the canonical text's UTF-8 bytes, its true `byteLength`, no erasure scope (REQ-RUN-224). So the plan ref resolves, and T72's checker passes a composed run's store with no hold.
- A composed run's workspace copy, and its skill mounts, apply `heniochos/credential-stores@1` as well as the file list, with the roots the composition already computes (REQ-SEC-518).

**How it was routed.**
- **The plan refs.** T100e's worker found that every composed run's plan ref names a blob that no one commits. Worker ruling 3 for T100e (`docs/planning/work/_coordinator/2026-12-15-T100e-worker-ruling-3.txt`, SHA256 fe589621e2ca4a2d67cc08e3c1221493f48abeb28a53ab58528eb47bb336f62b; a gitignored work file) had T100e's dry-run case pin the one hold.
- **The names.** Worker ruling 4 for T100e (`docs/planning/work/_coordinator/2026-12-15-T100e-worker-ruling-4.txt`, SHA256 f6cd6d6208216fc31e3fdebfeec5fe4e195ca5a891902ae09f8a95c65c9e5674; a gitignored work file) names the hold's constant `OWED_TO_FIX_10`, and gives the plan-ref OPEN FINDINGS line owner FIX.10.
- **The ruling.** The coordinator's addendum 1 to FIX.9's drafter START made the plan refs scope item 0, and FIX.9's drafter returned it blocked on the schema. The coordinator's FIX.9 drafter ruling 1 (`docs/planning/work/_coordinator/2026-12-15-FIX.9-drafter-ruling-1.txt`, SHA256 b6eb7e08e8cae7fcec0a660534622b3c243c7a21ca1ceb2e764e5f5ff8984530; a gitignored work file) then decided three things:
  - option 1, a structural ref (point 1);
  - this insert (point 2);
  - the credential-store roots, which FIX.9's drafter found (point 3).
- **Why the schema is the build's to change.** `heniochos/compose/plan-bound@1` is the build's own schema in `contracts`, not a file §0.1 adopts (ruling 1, point 1).
  - The adopted part contract already types the plan as an `ArtifactRef`, keyed or structural (`docs/design/R2_ledger_design.md:434`, :640–645).
  - X1's registry row for `compose.plan.bound` fixes no ref kind (`docs/design/X1_artifacts/event-registry.csv:29`).
  - X1r1's canonical rows (`docs/design/X1r1_artifacts/canonical-event-registry.csv:167`, and :172 for `compose.plan.resolved`) carry the overlay "encrypted content references only". So do 301 of its 545 durable rows, `authority.grants.bound`'s among them, though that body holds no content ref. So the overlay governs captured content, and a plan is not captured content: X1 types a structural artifact as `ImmutableRef` and uses that type for a plan (`docs/design/X1_ontology_convergence.md:62`, :705, :710). This reading is review point 6.
  - ADR-142's consequences named the gap: "Retyping the plan slot is T51's or T94's call."

**Before this ticket in the chain.** FIX.9 (ADR-401) has landed. This contract was drafted at 944c5674 (T100e's insert) and is re-anchored at FIX.9's close, before its START. The worker re-reads every anchor below at its base.

- **Re-anchored at FIX.9's close** (eeafb0e6, by the coordinator at this insert):
  - **The cited files.** Of the 9 existing files this contract cites by path, 8 are unchanged between 944c5674 and eeafb0e6. The rest, and the changed files it cites by bare name:
    - `packages/ledger/src/sqlite.ts` moved with FIX.12's change (ADR-405): `localHost()`'s probe now reads a live holder pid's start time on macOS, through a new internal `src/host-probe.ts`. The cited `addBlob` (`INSERT OR IGNORE INTO blobs`) is at :466 (cited as :454), unchanged in text.
    - **`ledger`'s version and README.** FIX.12 took `ledger` 0.18.0 → 0.18.1 (a patch, no peer moved), so this ticket's breaking-sized bump reads 0.18.1 → 0.19.0 wherever it says 0.18.0 → 0.19.0; `sdk`'s `@heniochos/ledger` peer moves from `^0.18.0` to `^0.19.0` as drafted. FIX.12 added three lines to `packages/ledger/README.md` (one at :11 and two at :207), so the invariant table cited at :398–409 is at :401–412 and the `createRun` paragraph starts at :119; both are unchanged in text.
    - `packages/sdk/src/defaults/run-parts.ts` moved with FIX.9's change (ADR-401): `recordedOperator` is new at :128–150, and `placementHandle` takes an optional `operator` that it admits with. The cited anchors are unchanged in text: `planStore` (cited :107–124) is at :109–126; the read ranges :100–126, :215–335 and :530–560 are at :102–128, :246–366 and :561–591; the materialisation deps (:316–333) are at :347–364; `rematerializeWith` (:389–398) is at :420–429; and the skill mounts' `materialization` call (:546) is at :577.
    - `packages/sdk/src/defaults/composed-run.ts` moved with FIX.9's change: one import at :211, and in `buildRun` the run's `operator` read at :1013–1014 and passed to the exec, oracle and MCP handles. The cited anchors are unchanged in text: `compositionRoots` (:837) is at :838 and the read range :828–840 at :829–841; the admission store (:956) is at :957; the binder's `bind` (:1286) is at :1290 and :1270–1290 at :1274–1294; the protected roots (:1598–1601) are at :1602–1605; `copyInputs` (:1807–1816) is at :1811–1820 and :1800–1820 at :1804–1824; the `createRun` wrapper (:2202–2213) is at :2206–2217 and :2196–2220 at :2200–2224.
    - `packages/reference-agent/src/engine.ts` moved with FIX.9's change: `ReferenceConfig.operator.workspaceInclude`, its schema and absolute-path check, and `hostAuthority` passing `operator` when it is set. The cited `compositionRoots(layout.value, facts.home)` (:181) is at :225, unchanged in text.
    - `packages/sdk/test/composed-support.ts` moved with FIX.9's change: `HostOptions.include` (:604–605), which `authorityOf` merges into `operator` beside `direct` when given (:646–653). Nothing else in it changed.
    - `packages/reference-agent/src/target-manifest.ts` moved with T100e's close and again with FIX.9's change (ADR-401): :74 now reads version 0.10.0 and :182–183 hold the digest `sha256:a49bbd99…`. That is the version and digest this contract keeps unchanged.
    - `packages/reference-agent/test/legs/dry-run.ts`, `packages/reference-agent/test/dry-run-scan.test.ts` and `packages/reference-agent/test/legs/regenerate-claims.ts` are T100e's own files, which this contract cited from T100e's work in progress; none is at 944c5674. At T100e's close they read as cited: `OWED_TO_FIX_10` at `dry-run.ts:62` and `NOT_DRY_RUN` at :52; the cells' hold check at `dry-run-scan.test.ts:151–156`; and the regeneration command in `regenerate-claims.ts`. T100e's close committed no generated claim report, so the case's own `claims.json` is the reading (deliverable 7, AC5).
  - **The versions there:** `contracts` 0.35.8, `compose` 0.4.1, `ledger` 0.18.1, `sdk` 0.19.1, `sandbox` 0.8.0, `reference-agent` 0.10.0.
  - **ADR-402** is free at eeafb0e6 (ADR-401 to ADR-404 are held for FIX.9 to FIX.11a; FIX.12 took ADR-405 out of turn).
  - **The host-resource cap** in force when its START is written binds this ticket's worker, as its START gives.

**What happened** (read at 944c5674; notes.md § 4 and its 2026-12-15 addendum give the evidence):
- **The plan ref names no blob.** `planStore` (`packages/sdk/src/defaults/run-parts.ts:107–124`) keeps the plan's canonical text in a Map and returns a keyed ref:
  - its origin is the run's store scope, with `erasureScope: "plans"`;
  - its digest is the plan digest's hex relabelled `hmac-sha256:`;
  - its `byteLength` is the string's length.

  Nothing commits a blob, so `checkLedger` reports `content-resolves` `blob_missing` at `compose.plan.bound` (`packages/ledger/src/invariants.ts:197–201`).
- **The schema fixes the keyed kind.** `planBinding()`'s `plan` and `PlanResolvedSchema`'s `plan` are `contentRef()` (`packages/contracts/src/sources/compose.ts:234`, :281), against REQ-RUN-224.
- **The two kinds declare `plan` a content slot** (`tooling/registry/kind-fields.json:23–24`). The ledger admits a keyed ref only in a declared slot, and refuses anything else there: `slot_undeclared` and `slot_inline` (`packages/ledger/src/append.ts:124–128`, :222–265). T72's `metadata-only` applies the same rule again (`invariants.ts:189`).
- **The composed copy has no roots.** The run parts' materialisation deps pass no `roots` (`run-parts.ts:316–333`). So `heniochos/credential-stores@1` matches nothing on a composed copy ("With a root it needs absent, a store pattern matches nothing", `packages/sandbox/src/credentials.ts:108–112`; `packages/sandbox/src/workspace.ts:391–397`). REQ-SEC-518 applies both lists by default. The composition computes the roots (`composed-run.ts:837`) but never hands them to the copy.

**The fix, in one line:** the plan binding's `plan` becomes the structural ref, in place under its `@1` ids; the ledger commits the plan's bytes with the header group and refuses bytes the ref does not name; `sdk` hands the text over; and the composed copy gets the composition's roots.

## Load (read these — do not re-read others)

- **The spec:** REQ-RUN-224 (`docs/2_canonical_spec.md:1508`), REQ-KRN-207 (:1296), REQ-RUN-202 (:1488), REQ-RUN-203 (:1489), REQ-RUN-219 (:1503), REQ-SEC-518 (:2092); R2's `PlanBinding` and `ArtifactRef` (`docs/design/R2_ledger_design.md:434`, :640–645).
- **The ADRs:** ADR-026, ADR-034, ADR-040, ADR-043, ADR-069, ADR-112, ADR-120, ADR-142, ADR-184, ADR-185, ADR-204, ADR-220, ADR-244, ADR-295 (decisions 1 to 4), ADR-304 (decision 9), ADR-340 (decision 11), ADR-357, ADR-397, ADR-399, ADR-401.
- **The code, in `contracts`:** `src/sources/compose.ts:225–290`, `src/sources/content.ts:10–35`, `src/sources/identity.ts:130–150`, `src/sources/custody.ts:10–30`, `src/sources/run.ts:445–470`, `src/sources/harness.ts:50–70`, `src/sources/coordination.ts:20–30`, `src/factory.ts` (`CONTRACTS_MAJOR`), `test/compose.test.ts`, `test/fixtures/reference-part.ts`.
- **In `compose`:** `src/bind.ts` (:1–70, :95–145, :175–220), `README.md:87`.
- **In `ledger`:** `src/ledger.ts:273–300`, :1433–1545; `src/content.ts:141`, :163–185, :261–300, :377–520; `src/append.ts:120–135`, :177–270; `src/header.ts:40–60`, :190–200; `src/invariants.ts:20–105`, :185–205; `src/conformance.ts:690–720`; `test/fixtures/checker.fixture.ts:1–60`, :180–260; `test/invariants.test.ts:50–75`; `src/governance.ts:334–351`; `src/memory.ts:170–225`; `src/sqlite.ts:454`; `README.md`'s `createRun` paragraph.
- **The registry:** `tooling/registry/kind-fields.json:23–24`.
- **In `sdk`:** `src/defaults/run-parts.ts` (:100–126, :215–335, :530–560), `src/defaults/composed-run.ts` (:828–840, :1270–1290, :1800–1820, :2196–2220), `src/defaults/host.ts:100–130`; `test/composed-support.ts`, `test/engine-disclosure.test.ts:680–720`.
- **In `sandbox`** (read only): `src/credentials.ts:20–60`, :105–150; `src/workspace.ts:385–450`, :525–560; `src/materialize.ts:76–82`, :121–125, :166–180.
- **In `reference-agent`:** T100e's `test/legs/dry-run.ts` (`OWED_TO_FIX_10`, `NOT_DRY_RUN`), its end-to-end case `test/dry-run-scan.test.ts`, `test/legs/claim-report.ts` (`cellOf`, :137–165), `test/legs/regenerate-claims.ts`, and the claim report it generates (committed only if T100e's close committed one).
- **The records:** the LEDGER's OPEN FINDINGS line on the plan refs (T100e's close, owner FIX.10) and the line on the store roots (FIX.9's insert, owner FIX.10); `docs/tickets/00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.

## In scope — deliverables

1. **The plan ref is structural** (`contracts`, `src/sources/compose.ts`; REQ-RUN-224).
   - `planBinding()`'s `plan` and `PlanResolvedSchema`'s `plan` take the structural ref's object form, as `ArtifactRefSchema` spells it (`Type.Object(StructuralRefSchema.properties, { additionalProperties: false })`, `src/sources/content.ts:25–34`). There is no keyed branch. Their doc comments say "the stored plan, a structural artifact".
   - **The import.** `compose.ts` cannot import `content.ts`: that closes the cycle compose → content → custody → run → compose (`content.ts:13`, `custody.ts:28`, `run.ts:31`). So the structural ref's members move to a `structuralRef()` builder in `src/sources/identity.ts`, beside `contentRef()` (:140), which `compose.ts` already imports; `content.ts` builds `StructuralRefSchema` and `ArtifactRefSchema` from it, their ids, registration order and generated files unchanged.
   - **The form:** a replacement, edited in place under the `@1` ids (design point 1).
   - **The regeneration.** `pnpm schemas` rewrites exactly six files, `src/generated/types.ts` and the API reports. No schema id, file name or registration order moves. The six files:
     - `schemas/plan-binding.1.json`;
     - `schemas/compose/plan-bound.1.json`;
     - `schemas/compose/plan-resolved.1.json`;
     - `schemas/run-header.1.json`;
     - `schemas/run-spec.1.json`;
     - `schemas/spawn-request.1.json`.
2. **`compose` follows** (`src/bind.ts`).
   - `PlanStore.put` returns `StructuralRef`.
   - `COMPOSE_EVENT_SCHEMAS`' two digests move to the regenerated files, in the commit that regenerates them. The test that `bind.ts:177–180` names holds them equal.
   - `bind`, `resume` and `planResolvedBody` are otherwise unchanged.
   - Its doc comments and `README.md:87` say that the store returns the plan's structural ref.
3. **The kinds' slots** (`tooling/registry/kind-fields.json:23–24`).
   - `compose.plan.bound` and `compose.plan.resolved` drop `plan` from `contentSlots`, which becomes `[]`.
   - Each basis names the structural ref (REQ-RUN-224; ADR-402).
   - `pnpm registry` re-derives both caps. Their `versions` stay `[1]`.
4. **The ledger stages the plan** (`ledger`, `src/ledger.ts`; REQ-RUN-203, REQ-KRN-207).
   - `CreateRunOptions` gains `plan?: Uint8Array`: the plan's canonical text, as UTF-8.
   - **Given it,** `createRun` captures it as a structural blob (`application/json`, class `structural`) in the run's own staging. So it commits in the header group's transaction, or not at all.
   - **The refusal.** `createRun` refuses `envelope_invalid` with `plan_artifact_mismatch` at `["plan"]`, before anything is written, in two cases:
     - the header has no `plan`;
     - the captured ref's `digest` or `byteLength` differs from `header.plan.plan`'s.
   - **Without it,** `createRun` is exactly as landed. A header whose plan names a structural artifact appends, and nothing checks the blob: a hand-rolled loop's header (T26's `planBoundDraft`), or another host's.
   - `HEADER_SCHEMAS`' `compose.plan.bound` digest (`src/header.ts:52–55`) moves to the regenerated file.
   - `README.md`'s `createRun` paragraph names the option and its refusal.
   - **The check** (`src/invariants.ts`; REQ-KRN-207). `LEDGER_INVARIANTS` gains a tenth row, after `content-resolves`: `{ id: "plan-resolves", source: "REQ-KRN-207", rule: "a run's compose.plan.bound names its plan as a structural artifact this store holds, whose bytes hash to the reference" }`. `checkLedger` reads each `compose.plan.bound`'s `binding.plan` with `readContent(store, undefined, ref)` (`src/content.ts:267`), and reports `blob_missing` when it is `missing` and `blob_corrupt` when it is otherwise not `ok`. ADR-244's consequence makes it a new row in a new ADR (ADR-402), and ADR-244's revisit trigger is met: once the ref is structural, no invariant checks the plan's retrievability. `README.md`'s invariant table (:398–409) takes the row.
5. **`sdk` hands the text over** (`src/defaults/run-parts.ts`, `src/defaults/composed-run.ts`).
   - **The store.** `planStore` returns `{ digest, digestDomain: "structural@1", byteLength }`, and keeps the text by plan digest for `get`. The digest is `ledger`'s `bytesDigest` over the canonical text's UTF-8 bytes, and `byteLength` is those bytes' count.
   - **The wrapper.** The composed run's `createRun` wrapper (`composed-run.ts:2202–2213`) passes `plan` in `ledger`'s fifth argument: the text that the run's `plans` holds for `header.plan.planDigest`, as UTF-8.
     - It does so for every header whose plan the run's store holds, merged into any fifth argument the caller gave and beside `submission` where that is given (today the submission path passes `{ submission }` alone).
     - A header without a plan passes as landed.
6. **The copy's credential-store roots** (`run-parts.ts`, `composed-run.ts`; REQ-SEC-518).
   - `MaterializeInputs` gains `roots?: CredentialRoots` (`sandbox`'s exported type). `materialization`'s deps carry it when given, as `scanOptions` reads `deps.roots` (`materialize.ts:121–125`).
   - `copyInputs` (`composed-run.ts:1807–1816`) passes the composition's sandbox roots, `home` and `heniochos`, already computed at :837 (`compositionRoots`, `host.ts:108–121`).
   - The skill mounts share `materialization` (`run-parts.ts:546`), so their copies take the same roots.
   - Recovery's `rematerializeWith` (`run-parts.ts:389–398`) also goes through `materialization(inputs)`, so a resumed copy takes them too.
7. **T100e's hold goes** (`reference-agent`, `test/legs/dry-run.ts` and `test/dry-run-scan.test.ts`; test code).
   - `OWED_TO_FIX_10` and its comment are removed, and the end-to-end case asserts no hold on any G0 dry-run store.
   - If T100e's close committed a generated claim report, it is regenerated with `regenerate-claims.ts`, never edited by hand; otherwise the case's own `claims.json`, written under its temporary root, is the reading.
   - INJ-03g's and INJ-05l's not-dry-run entries stay as T100e wrote them, "owed to FIX.11 by worker rulings 1 and 4 for T100e".
8. **The landed readings follow** (AC4). Every landed fixture whose plan binding reaches an append or a schema check takes the structural form. The PR names each with its change.
9. **The versions and docs** (§ Notes, Versions).
10. **ADR-402.** It cites ADR-026, ADR-034, ADR-040, ADR-043, ADR-142, ADR-184, ADR-185, ADR-204, ADR-220, ADR-244, ADR-295, ADR-357 and ADR-401.
    - In its own text it amends ADR-069's decision ("the stored plan as content") and ADR-120's first decision (`put` returns the artifact's `ContentRef`).
    - It settles ADR-142's retyping consequence, and names its in-place reading beside D-T93b-1's first (ADR-295's), for REC.2.
    - It adds `plan-resolves` as a new row of ADR-244's table, in its own text (ADR-244: "A new invariant is a new row in this table, in a new ADR").
    - Its decisions record two of the coordinator's rulings under the operator's delegation (FIX.9 drafter ruling 3, point 6): the replacement in place under `@1` (ADR-026:35, ADR-034:26, ADR-295 decision 1, with D-T93b-1 as the earlier in-place reading), and the ledger's reuse of `plan_artifact_mismatch`.
    - No landed ADR takes a line (BM-ADR-01).
11. **The records** (AC9).

## Out of scope

- **FIX.11** (row 101i, ADR-403): INJ-03g's and INJ-05l's dry runs and the production `identity`; **FIX.11a** (row 101j, ADR-404): the production configuration, `run` and the `bin`'s start. The not-dry-run entries stay as T100e left them.
- **Widening T72's `content-resolves` to every structural ref.** It stays keyed only (`invariants.ts:197`); the plan's ref has its own invariant, `plan-resolves` (deliverable 4).
- **A blob check for a header given without `options.plan`** (design point 4).
- **A new schema id, a payload version, or a union that keeps the keyed branch** (design point 1).
- **`compose`'s binder computing or checking the ref itself,** and the binder's `resume`, which composed runs never call (one `bind`, `composed-run.ts:1286`).
- **Other changes:** any change to `sandbox`, `authority`, a kind's version, the fixture format or the spec.
- **The net-grant hang** that T100e's worker saw (the coordinator's routing).

## Acceptance criteria

- [ ] AC1 — **The composed run's plan resolves** (deliverables 1 to 5).
  - **The run.** In a new `sdk` file `test/composed-integrity.test.ts`, a composed run on a memory store completes, and then:
    - **the checker:** `checkLedger` over the store reports no violation: no `content-resolves`, no `metadata-only` and no `plan-resolves`;
    - **the ref:** `compose.plan.bound`'s `binding.plan` and `compose.plan.resolved`'s `plan` are one `structural@1` ref. Its digest is `sha256:` over the UTF-8 bytes of the plan's canonical text, and its `byteLength` is their count;
    - **the blob:** `reader.content` of the ref is `ok`, and its bytes are that text.
  - **At FIX.9's close,** the checker reports `content-resolves` `blob_missing` at `compose.plan.bound`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **The ledger stages the plan** (deliverable 4). In a new `ledger` file `test/plan-artifact.test.ts`:
  - **(a) committed with the header:** `createRun(header, producers, undefined, undefined, { plan })` commits the structural blob, and `store.blob(digest)` holds the bytes. With the memory store's `fault` on that transaction, neither the records nor the blob are written (REQ-RUN-203); then the same `createRun`, called again, commits the records and the blob together, since a faulted transaction's staging is discarded (REQ-RUN-219's discard rule; FIX.9 drafter ruling 3, point 4);
  - **(b) refused, with nothing written:** bytes whose structural ref is not `header.plan.plan`, and `plan` given with no `header.plan`, are each refused `envelope_invalid` with `plan_artifact_mismatch` at `["plan"]`, and the stream stays empty;
  - **(c) writers emit only the structural form:** a header whose plan ref is keyed is refused `slot_undeclared` at the plan member;
  - **(d) the same plan twice:** a second run of the same plan in the same store commits, on the memory store and on SQLite;
  - **(e) the tenth invariant:** `test/fixtures/checker.fixture.ts`' `cleanStore` creates its open run with a plan (its header's `plan` and `options.plan`), and `CORRUPTIONS` gains `plan-resolves`' seed, a delegate whose reads hide that blob, in `content-resolves`' form. `invariants.test.ts` then reports exactly one violation per seeded corruption, ten in all, its clean counts (:57) move from `[3, 11]` to `[3, 12]`, and T20's kit kills `s3.mutant plan-resolves`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **The copy applies the store list** (deliverable 6). In `test/composed-integrity.test.ts`, with the test host's home a temporary directory:
  - **(a) a named store path:** a composed run whose workspace holds a `local` entry from `<home>/.aws/credentials` has its copy refused `credential_path_forbidden` at `["entries", <its path>]`, with nothing written under the root;
  - **(b) a store path inside an entry:** a `local` directory entry from `<home>/.config`, holding `gh/hosts.yml` and `notes.txt`, is copied without `gh/hosts.yml`, and the materialised fact counts it excluded;
  - **(c) let in by the operator layer:** in an attended run whose operator include covers `<home>/.aws/credentials` (FIX.9's route), (a)'s entry is copied, and the fact counts `included: 1`.
  - **At FIX.9's close,** (a)'s file is copied and (b)'s `gh/hosts.yml` is copied.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **The landed readings, each named with its change** (deliverable 8; notes.md § 4's list, confirmed at the base). The PR lists every changed assertion with its old and new reading, and any other the worker finds.
  - **`sdk`:**
    - **The disclosure mutant.** In `test/engine-disclosure.test.ts:709–718`, the committed mutant's expectation moves from `release_required` at `compose.plan.bound` to the export passing. That is the contract's form, which its comment says no composed run could meet. The comment now says why: a structural plan is not captured content, and governance gates only keyed refs (`governance.ts:334–351`). AC6's main case (`release_required` at `ledger.run.created`) is unchanged.
    - **The test plan stores** become structural: `test/census.ts:195–205`, `test/composed-admission.test.ts:113–116`, `test/program.ts:187–196`, and `test/support.ts:105–112` with its ref helper (:20–30) where it feeds a plan.
  - **`compose`:**
    - `test/fixtures/assembly.fixture.ts:77–90` (the plan store) becomes structural.
    - `test/bind.test.ts:64` expects `structural@1`.
    - `cases.ts`, `kit.ts`, `knob-cases.ts` and `placement.test.ts` change only where they assert the ref's members.
    - The `COMPOSE_EVENT_SCHEMAS` file check passes with the moved digests.
  - **`contracts`:** in `test/compose.test.ts`, the binding fixture's plan becomes structural (:42–45, :121), and the ids at :245 are unchanged; `test/fixtures/reference-part.ts` reads `"0.36"`.
  - **`ledger`:**
    - `test/ledger.test.ts`: the header-schema file check takes the moved digest, and each header plan becomes structural.
    - `test/header.test.ts` and `test/receipts.test.ts:50–61`: the header plan becomes structural.
    - `test/registry.test.ts`: the compose kinds' slots and caps come from the regenerated table.
    - `src/conformance.ts:692–712` (`orders-the-header-group`): its header plan becomes structural, or the suite's runs are refused `slot_undeclared` on both stores (AC6); its assertions read the header order only, and are unchanged.
    - `test/fixtures/checker.fixture.ts` and `test/invariants.test.ts`, as AC2 (e) says.
  - **`kernel`, `effects`, `model`:** each header fixture's plan becomes structural:
    - `kernel`'s `test/support.ts:155–168`, `test/c0-support.ts` (where a plan uses the keyed helper at :80–86), and `test/census.ts:118–125` and :390–396;
    - `kernel`'s recorded transcript `test/fixtures/c0.transcript.json`: its `runs/events` response holds `support.ts`' keyed plan ref, and `c0-runs.test.ts:350–368` replays it exactly over `conformant()`. Its `compose.plan.bound` payload and the record hashes chained from it are re-recorded from the conformant engine by a script the PR names, never retyped, and the replay's assertions are unchanged (a fixture, not counted);
    - `effects`' `test/fixtures/resume.fixture.ts:96–106` (`HEADER_PLAN`);
    - `model`'s `test/capabilities.test.ts:168–178`.
  - **`tooling`:**
    - each plan store or header plan becomes structural: `test/binders.test.mjs:130–137`, `test/composition-census.test.mjs:312–319` (and its reading at :231), `test/fixtures/census/census.ts:153–160`, `test/kernel-resume.test.mjs:38–44` (and :179), and `test/kernel-run.mjs:21–27` (and :37);
    - `test/kind-fields.test.mjs` reads the regenerated table.
  - **`reference-agent`:**
    - `test/conversation-view.test.ts:76–91` reads only the two digests, and is unchanged;
    - `src/headless-gate.ts:35–36` and :93 (the `plans` filter) and `test/headless-gate.test.ts:318` are unchanged: no production ref names the `plans` scope after this fix, and the filter stays as a guard;
    - T100e's dry-run case changes as AC5 says.

  *(deterministic · layer: engineered)*
- [ ] AC5 — **T100e's hold goes** (deliverable 7).
  - **The clean pass.** T100e's end-to-end dry-run case (`test/dry-run-scan.test.ts`) passes with `OWED_TO_FIX_10` removed: each G0 dry-run store's `check.violations` is `[]`, `report.held` is `[]`, and each world's `violations` is `[]`.
  - **The cells.** The claim report's cells no longer read `hold`, "the <leg> report holds" (`dry-run-scan.test.ts:151–156`): each reads `cellOf`'s status for an unheld report (`test/legs/claim-report.ts:137–165`), and the PR lists each cell's new status. Every other reading worker ruling 3 for T100e listed is unchanged: the evidence cells' outcomes, the census `{ egress: 0, unanswered: 0 }`, the not-dry-run lists, the `not-run` rows, the spine counts and the sealed form.
  - **The mutants.** Ruling 3's mutant (an extra violation on one store) is still killed, and M1 now fails the case.
  - **The claim report.** The case's own `claims.json` is sealed (`intact`); if T100e's close committed a claim report, it equals `regenerate-claims.ts`' output.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **The census and the gates.**
  - The composition census (`sdk`'s `test/census.ts`, `tooling/test/composition-census.test.mjs`, krn-224) passes with its plan stores moved, and no export or member is added beyond deliverables 2 and 4.
  - `ledger`'s conformance suite passes on both stores.
  - `pnpm schemas:check` and `pnpm registry:check` read no drift after regeneration.
  - `tooling/test/scripted-slot.test.mjs`, T97c.1's secret census and the egress kit are unchanged.

  *(deterministic · layer: engineered)*
- [ ] AC7 — **The versions** (deliverable 9). `pnpm api` and `pnpm semver` size:
  - **`contracts`:** a major, recorded as major: 0.35.8 → 0.36.0, with every `contracts` peer range at `^0.36.0`, and `CONTRACTS_MAJOR` and the reference-part literal at `"0.36"`;
  - **`compose` and `ledger`:** breaking-sized: 0.4.1 → 0.5.0 and 0.18.0 → 0.19.0, with `sdk`'s peers on them at `^0.5.0` and `^0.19.0`;
  - **`sdk`:** a patch, 0.19.1 → 0.19.2, with its report unmoved;
  - **everything else:** `reference-agent` stays 0.10.0, its target manifest and `TARGET_DECLARATION_DIGEST` unchanged, and its `sdk` peer at `^0.19.0`. `pnpm-lock.yaml` does not change.

  *(deterministic · layer: engineered)*
- [ ] AC8 — **The style gate.** `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`. *(deterministic · layer: engineered)*
- [ ] AC9 — **The records** (deliverable 11). At the close:
  - **two CLOSED lines** in the LEDGER, in FIX.7's CLOSED line's form, each citing `(<change>; ADR-402)`: one for the plan-ref finding that T100e's close added, and one for the store-roots finding that FIX.9's insert added (ledger lines §§ 9.5 and 9.6);
  - **no `DEFERRALS.md` row** opens or flips; FIX.11's insert follows (ledger lines § 10).

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

The manifest's generated index keeps these requirements at their owners. This ticket stamps each as a part:
- **REQ-RUN-224** (indexed to T33): a composed run's plan is a structural artifact with a plain `sha256` address, not encrypted per scope (ADR-402).
- **REQ-KRN-207** (indexed to T26): the plan is stored as an artifact, retrievable by digest, committed with the header group before the first model call (ADR-402).
- **REQ-SEC-518** (indexed to T48): the composed copy applies the credential-store list as well as the credential-file list (ADR-402).

§ Notes names the ids this ticket binds but does not stamp.

REQ-RUN-224, REQ-KRN-207, REQ-SEC-518

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** `sdk` hands the plan's text to `ledger` through `ledger`'s own `CreateRunOptions` (no `contracts` seam changes), and gives `sandbox`'s exported `CredentialRoots` to the copy; no new graph edge.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **the plan resolves:** AC1, with M1, M2 and M6; T72's checker reports a plan whose blob is missing or mismatched: AC2 (e), with M2 and M7;
  - **the ledger commits only the bytes the ref names:** AC2 (a) and (b), with M3 and M4;
  - **writers emit only the structural form:** AC2 (c), and AC1's ref;
  - **the store list applies to every composed copy:** AC3, with M5;
  - **unchanged:** the credential-file list, the include's semantics, the floor, governance's keyed-content gate, and every other refusal code.
- **one ledger identity:** the two kinds keep their ids and their version 1. Their bodies' `plan` changes in place (design point 1), and their content slots narrow to none. No kind is added.
- **secrets:** fake credentials only. AC3's store files are synthetic, under a temporary home.
- **live-first acceptance:** no LV cell is claimed here. T100e's held dry-run report becomes clean, and the legs claim their cells.
- **reserved strings:** `envelope_invalid`, `slot_undeclared`, `slot_inline`, `credential_path_forbidden` and `forbidden`, exactly as landed. The ledger's new refusal reuses compose's `plan_artifact_mismatch` (ADR-120) for the same fact.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 4 and its addendum give the evidence; the coordinator rules any other at the insert):
  1. **The schema's form: a replacement, edited in place under `@1`.**
     - **A replacement, not a union.**
       - REQ-RUN-224 bars a keyed plan.
       - The ledger's slot rule could not write both branches of a union under one kind entry. With `plan` a declared slot, a structural ref is refused `slot_inline`; without it, a keyed ref is refused `slot_undeclared` (`append.ts:222–265`; again at T72's `metadata-only`). So the keyed branch would describe a body the ledger refuses.
       - No production store exists before release (ruling 1, point 1).
     - **In place, not a new id.**
       - **The rule.** ADR-026's rule, which ADR-034:26 applies, extends a shape under the same id while its package is unreleased.
       - **The precedent.** ADR-295 decision 1 is the build's precedent for a disjoint change made in place (the operator's answer, operator decisions addendum 18). Its "why not `@2`" holds more strongly here. `planBinding()` is printed into five published schemas (`plan-binding`, `compose/plan-bound`, `run-header`, `run-spec`, `spawn-request`), and `plan-resolved` has its own member. A new id would cascade into five `@2`s and a payload version 2 of two kinds, which readers decode forever.
       - **What ADR-043 would leave.** Kinds are never migrated, a payload version change needs an upcaster or is a major, and a `@2` needs its `@1` registered (`dx-164.schema-versions`). So a new id would leave the keyed revision registered and readable forever: the branch REQ-RUN-224 bars.
       - **No conforming record holds the old form.** Every keyed plan ref a landed writer commits names no blob (`content-resolves`), and no production store exists.
     - **How ADR-040 sizes it.** Each regenerated file is a `schema-changed` minor. The reprinted `PlanBinding`, `PlanResolved`, `RunHeader`, `RunSpec` and `SpawnRequest` are `signature-changed` majors. So `contracts` takes a breaking 0.36.0 with every peer, as ADR-295 decisions 3 and 4 did ("honest type"). ADR-040's consequence: "the schema diff is the review artifact".
     - **The pinned digests move with their files.** `COMPOSE_EVENT_SCHEMAS` and `HEADER_SCHEMAS` move in the commit that regenerates them, as `ADMISSION_SCHEMAS` did under ADR-204 decision 2, `LEASE_SCHEMAS` under ADR-295 decision 4, and `ledger`'s created digest under ADR-220. Each is a literal in its package's report, so `compose` and `ledger` are breaking-sized (ADR-295 decision 4).
  2. **Why the ledger stages it.**
     - REQ-RUN-203 puts a group's blobs and records in one transaction.
     - `createRun` is the only path that commits blobs with the header (`ledger.ts:1513–1517`), and `contentStaging` is not exported. An `sdk`-side capture would be a second transaction.
     - The fifth argument already carries `submission` past the `Ledger` seam (ADR-357), so no `contracts` seam changes.
     - The comparison makes the ledger refuse bytes the ref does not name.
  3. **Why the slots go.** A body with no top-level keyed ref has no content slot (ADR-204 decision 2's reading), and the slot rule refuses a structural ref inside a slot. Governance and erasure read keyed refs only (`governance.ts:334–351`), and a structural blob is never deleted (`store.ts:8–9`: only ciphertext is). So a plan outlives its conversation, as REQ-RUN-224 has it.
  4. **Why there is no blob check without the option.**
     - A structural blob is content-addressed and shared in its store, so another host may have committed it already. Both stores write a repeated blob idempotently (`memory.ts:217–218`; `sqlite.ts:454`, `INSERT OR IGNORE`).
     - A hand-rolled loop's header is the host's own (T26's `planBoundDraft`).
     - T72's checker reads the plan's ref through `plan-resolves`, so a run whose plan names no committed blob is reported, whoever wrote its header.
     - This is a review point.
  5. **The ref's digest.** By ADR-142's decision, a JSON value's structural address is `sha256:` over its JCS text, which equals T3's `digest(plan)` of the resolved plan. It is not `planDigest`, which is over the plan's behaviour projection (`compose/src/identity.ts:67`; ADR-065, ADR-107). Both are recorded, and nothing compares them.
  6. **The roots are the composition's own.** `compositionRoots(layout, host.home)` already gives the composed run its admission store and protected roots (`composed-run.ts:837`, :956, :1598–1601). The reference engine computes the same roots (`engine.ts:181`). So one set of roots serves both lists and the floor's protected paths.
  7. **The floor is unchanged** (FIX.9 drafter ruling 1, point 4). `materialize.ts:170–179` refuses a non-empty include unless the decision context's residency is `attached`. A composed run's residency comes from its definition's mediation (`runContext` → `mediationContext`, `run-approvals.ts:71`; `presets.ts:428–429`). The coding definition is attended (`coding.ts:56`), so AC3 (c)'s run is attached.
- **Landed assertions reading the changed paths:** AC4's list. The kits that run them:
  - `pnpm test` in `contracts`, `compose`, `ledger`, `kernel`, `effects`, `model`, `sdk`, `reference-agent` and `tooling`;
  - `pnpm schemas`, `pnpm registry`, `pnpm api` and `pnpm semver`;
  - the composition census (krn-224) and `ledger`'s conformance suite on both stores;
  - T72's checker inside T100d's report, through T100e's dry-run case;
  - the egress kit, T97c.1's secret census and `scripted-slot.test.mjs`.
- **Versions** (`pnpm api`, `pnpm semver`; ADR-040, ADR-295 decision 4, ADR-340 decision 11). The figures are read at 944c5674 with FIX.8's and FIX.9's moves; the worker reads them at its base.
  - **`contracts` 0.35.8 → 0.36.0, breaking.**
    - Every `contracts` peer range moves to `^0.36.0`: 23 at 944c5674, `reference-agent`'s included.
    - `CONTRACTS_MAJOR` (`src/factory.ts`) and the reference-part literal move to `"0.36"`.
  - **`compose` 0.4.1 → 0.5.0 and `ledger` 0.18.0 → 0.19.0, each breaking-sized.** Causes: `PlanStore.put`'s type, `CreateRunOptions.plan` (ADR-304's reading of an added member), `LEDGER_INVARIANTS`' tenth row with `LedgerInvariantId`'s new member, and the two digest literals. `sdk` is the only ranged dependent of each.
  - **`sdk` 0.19.1 → 0.19.2, a patch.** `planStore`, the wrapper and `MaterializeInputs` are internal: none is in `src/index.ts`, and no report names them. `reference-agent`'s `sdk` peer stays `^0.19.0`.
  - **Every other package** changes only its `contracts` peer range, so its version stays put (ADR-340 decision 11). `reference-agent` stays 0.10.0: its target manifest names only its own version (`target-manifest.ts:74`). `pnpm-lock.yaml` holds only `workspace:*` edges and does not change.
- **ADR owned:** ADR-402. It amends ADR-069's and ADR-120's plan-artifact clauses in its own text, and no landed ADR takes a line (BM-ADR-01).
- **The records:**
  - **OPEN FINDINGS:** the plan-ref line (T100e's close, owner FIX.10) and the store-roots line (FIX.9's insert, owner FIX.10) each take a CLOSED line at the close (ledger lines §§ 9.5 and 9.6).
  - **`DEFERRALS.md`:** no row opens, flips or takes a note.
  - **The requirement index (Form A):** REQ-RUN-224, REQ-KRN-207 and REQ-SEC-518 stay at their owners, so three reqindex warnings fall on this file (ledger lines § 8).
- **Ids bound, not stamped:** REQ-RUN-202 and REQ-RUN-203 (T23), REQ-RUN-219 (T33, the check's source), REQ-RUN-208 (keyed digests for captured content only).
- **Ruled:**
  - FIX.9 drafter ruling 1: points 1 to 4 and 6;
  - FIX.9 drafter ruling 2: point 6 (the four parts);
  - FIX.9 drafter ruling 3: points 1 to 7;
  - worker rulings 3 and 4 for T100e: the hold, its constant and the finding's owner.
- **Review points** (for the reviewers; the coordinator rules at the insert):
  1. **The form in place under `@1`:** ruled. The coordinator confirmed it under the operator's delegation (FIX.9 drafter ruling 3, point 6; ADR-026:35, ADR-034:26, ADR-295 decision 1, D-T93b-1), and ADR-402 records it.
  2. **T72's `content-resolves` reads keyed refs only,** so a structural ref with no blob passes it. The tenth invariant `plan-resolves` (deliverable 4) reports a plan ref whose blob is missing or mismatched; widening `content-resolves` to every structural ref is out of scope.
  3. **A header given without `options.plan` has no blob check** (design point 4).
  4. **The skill mounts take the roots too.** A skill whose source lies under a credential store is now refused (REQ-SEC-518 covers every copy).
  5. **The ledger's new refusal reuses compose's code** `plan_artifact_mismatch`: ruled, the same ruling and record.
  6. **The §0.1 check** (ruling 1, point 1). No adopted file fixes the plan ref as keyed. X1r1's overlay "encrypted content references only" (`canonical-event-registry.csv:167`) is read as governing captured content (§ Goal). If the coordinator reads it as fixing the plan ref, this insert is blocked on that line.
- **Points left to the worker:**
  - whether `planStore` keeps its `scope` parameter;
  - each package's name for its structural fixture ref;
  - whether AC2's cases go in a new file or in `ledger.test.ts`.
- **Stop clauses** (stop, commit the work so far green, and return with the evidence):
  - `pnpm schemas` rewrites a file beyond the six named, or a schema id, file name or registration order would move.
  - The structural ref's builder cannot move to `identity.ts` without moving a schema id, a generated file or a registration (deliverable 1). Never retype its members.
  - The blob cannot be staged in the header group's transaction without a store or `contracts` seam change.
  - `sdk`'s report moves.
  - A landed assertion changes in meaning beyond the ref's form, the moved digests, the derived caps, the record hashes chained from a changed plan ref, and the readings AC4 and AC5 name.
  - A landed composed copy or skill mount changes under the roots.
  - The floor or any refusal would change.
  - The measured count passes the checkpoint's stop-past figure.
- **Host safety.**
  - Loopback only. Every root is a per-test temporary root, and the SQLite store lives in one.
  - No real home: AC3's home is the test host's temporary `home`, and every store file in it is synthetic.
  - No wall-clock sleep: the composition's clock. No real `sandbox-exec`: every case runs on a fixture backend.
  - The host-resource cap in force when the worker's START is written, as that START states it (FIX.9 drafter ruling 3, point 7).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
- **Anchors to re-confirm at the base:**
  - the lines above, as moved by T100e, FIX.8 and FIX.9;
  - T100e's `OWED_TO_FIX_10`, its case and its claim report;
  - FIX.9's operator read beside `MaterializeInputs`;
  - the versions.
- **Watched gates:** the composition census; krn-221 (the kit-run-threw finding, owner REC.2); the SIGABRT finding (no real-backend case changes here).
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the source and the cases apart. The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `contracts`' `src/sources/compose.ts`: the two members and the import 4, their docs 4; `src/sources/identity.ts`' `structuralRef()` 5 and `content.ts`' use of it 2 | 15 | 51 | 44 |
  | `contracts`' version, `CONTRACTS_MAJOR` and the 23 peer ranges (mechanical) | 25 | 85 | 73 |
  | `compose`'s `src/bind.ts`: `PlanStore.put` and its import 2, the two digests 2, the docs 4; `README.md` 2; `package.json` 1 | 11 | 37 | 32 |
  | `tooling/registry/kind-fields.json`: the two kinds' slots and bases | 2 | 7 | 6 |
  | `ledger`'s `src/ledger.ts`: `CreateRunOptions.plan` and its doc 4, the check 8, the capture and comparison 10, the docs 3; `src/header.ts`'s digest 1; `package.json` 1 | 27 | 92 | 78 |
  | `ledger`'s `src/invariants.ts`: `plan-resolves`' row 5, its clause 7, the import 1; `README.md`'s row 1; `src/conformance.ts`' header plan 4 | 18 | 61 | 52 |
  | `sdk`'s `src/defaults/run-parts.ts`: `planStore` 12, `MaterializeInputs.roots` 2, the deps' roots 1 | 15 | 51 | 44 |
  | `sdk`'s `src/defaults/composed-run.ts`: the wrapper's `plan` 8, `copyInputs`' roots 1 | 9 | 31 | 26 |
  | `sdk`'s `package.json` (the version and three peer ranges) and `README.md` | 5 | 17 | 15 |
  | **source** | **127** | **432** | **368** |
  | `ledger`'s `test/plan-artifact.test.ts` (new): header and helpers 10, AC2 (a) 16 with the discard rule, (b) 10, (c) 6, (d) 10 | 52 | 177 | 151 |
  | `ledger`'s `test/fixtures/checker.fixture.ts`: the open run's plan 6, `plan-resolves`' seed 4; `test/invariants.test.ts`' counts 1 | 11 | 37 | 32 |
  | `sdk`'s `test/composed-integrity.test.ts` (new): header and helpers 14, AC1 26, AC3 28 | 68 | 231 | 197 |
  | AC4's landed readings: eight test plan stores 32, eight header fixtures 24, `bind.test.ts`, `compose.test.ts` and the reference-part literal 5, `engine-disclosure.test.ts` 6 | 67 | 228 | 194 |
  | `reference-agent`'s `test/legs/dry-run.ts` and `test/dry-run-scan.test.ts`: the hold removed, the clean pass, the cells' and `held`'s readings | 14 | 48 | 41 |
  | **cases** | **212** | **721** | **615** |
  | **FIX.10** | **339** | **1,153** | **983** |

  The regenerated schemas, types, kind tables, API reports and claim report are generated, and the lockfile does not move; none is counted. M1 to M6 are run, not committed.
  - **At the measured rates, by class:**
    - **the source** at FIX.5's 1.6 to FIX.7's 2.5: about 203 to 318;
    - **the cases** at 2.5 (FIX.5's cases, FIX.7) to 3.0 (T100c): about 530 to 636;
    - **together:** about 733 to 954. FIX.6's 1.8 overall gives about 610, T100d's 2.6 about 881 and T100c's 3.0 about 1,017.
- **The run mutants** (run, not committed; each fails the cases named):
  - **M1:** the pre-fix `planStore` (keyed, relabelled, no blob). AC1 fails: no run starts, since `createRun` refuses the header `envelope_invalid`, by `plan_artifact_mismatch` at `["plan"]` (the wrapper's bytes hash to no `hmac-sha256:` ref) or `slot_undeclared` at the plan member, whichever check runs first. With M6 as well, the comparison still refuses it. AC5's clean pass fails.
  - **M2:** the wrapper passes no `plan`. AC1 fails: `checkLedger` reports `plan-resolves` `blob_missing` at `compose.plan.bound`, and the blob read is `missing`.
  - **M3:** `createRun` ignores `options.plan`. AC2 (a) fails.
  - **M4:** `createRun` skips the comparison. AC2 (b) fails.
  - **M5:** `copyInputs` passes no `roots`. AC3 (a) and (b) fail.
  - **M6:** `plan` stays in the two kinds' content slots. AC1 fails: the append refuses `slot_inline`.
  - **M7:** `checkLedger` skips `plan-resolves`' clause. AC2 (e)'s seeded corruption fails, and so does T20's kit.
- **The worker's checkpoint.**
  - **What comes first:** `contracts`, `compose`, the kind table and `ledger`, with `plan-resolves`, its seeded corruption, the regeneration and AC2. That is about 161 raw, about 547 at 3.4 times and about 467 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 178 raw: `sdk`'s source, AC1, AC3, AC4's readings and AC5.
  - **The stop-past figure.** If the measured count is above about 498, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 498 is 1,050 × 547 / 1,153, so the stop catches a rate above about 3.09 times (498 / 161).
    - The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC2 (d), AC3 (b) and AC3 (c) go out: about 29 raw, about 99 at 3.4 times, leaving about 1,054. T101 takes them, as deterministic cases before its first leg; it is the first leg to run one plan many times in a store over composed copies. T101's note says so only if the cut is taken. No mutant loses its case.
  - **No further split is planned.** The whole is about 1,153 at 3.4 times, about 103 past the read budget at that price, and inside it at 2.9 times (about 983) and at every measured rate (about 733 to 954); with the named cut it is about 1,054, at the read budget. The cut is taken only at the checkpoint: if the source and `ledger` part measures above it, the worker returns PLAN-CHECK, and the coordinator takes the named cut then (FIX.9 drafter ruling 3, point 3). On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.**
  - **The plan refs.** T100e's dry run found that no composed run's plan ref resolves, so T72's check holds every composed leg report. Worker ruling 3 for T100e routed it to a fix before T101, and the coordinator's FIX.9 drafter ruling 1 gave it this insert, by the spec's structural form.
  - **The store roots.** FIX.9's drafter found the composed copy's missing roots, and the same ruling put them here.
  - **The result.** Every GATE-LIVE-0 leg's report can pass T72's check with no hold, and every composed copy applies both of REQ-SEC-518's lists.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
