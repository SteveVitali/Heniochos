# T93b — The code identity's strategy id as a component id (D-T78-3)

- **Sequence:** 94b of 148 · **Phase:** 1a · run · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T41, T78, T93a (T93a for sequence only)
- **Run:** `implement-spec spec=docs/tickets/094b_T93b__code-identity-strategy-id.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 350 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 610, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is not a split. It is the coordinator's routing of D-T78-3, which T78 found and left for the coordinator to route before T94's START (`docs/build/pr/T78.md:105–111`; ADR-260, Consequences).

**The defect.**
- `heniochos/code-identity@1` types `strategy.id` with the generic id grammar, `id("strategy")` (`packages/contracts/src/sources/run.ts:518`; `ID_PATTERN`, `packages/contracts/src/sources/identity.ts:14`). That grammar admits no `@`, `/` or `#`.
- Every strategy binding is a component id, `<package>#<export>`, which `kernel.strategy.bound@1` records (`packages/contracts/src/sources/loop.ts:36–55`). R4 states the code identity's strategy member as that body's `{ id, version, knobsHash }` (R4:286, :346), and so does ADR-161 decision 5.
- T41's resumer folds the recorded binding from `kernel.strategy.bound` (`packages/effects/src/resume.ts:321–331`). It records the running identity on the takeover's `ledger.run.resumed` (:571–575) and in a `resume_code_mismatch` refusal (:565–569).
- So every native kernel run's takeover record fails its own registered schema, `heniochos/ledger/run-resumed@1`. The kernel suite's ledger checks each body against its committed schema and refuses it `body_invalid` (`packages/kernel/test/support.ts:283–288`). That is why the kernel's stand-in records the plan digest alone (`packages/kernel/test/resume-support.ts:98–106`). The real stores record it as given (Notes, "The real stores").

**Why now.** T94's composed run binds T41's real resumer (D-T78-4), and the takeover clauses of D-T87a-6 and D-T89-5 are met on that run. None of them can be met while the takeover record fails its own schema.

**This ticket:**
- gives the code identity's `strategy.id` the grammar `kernel.strategy.bound@1`'s `id` takes, in place under `heniochos/code-identity@1`;
- regenerates the code identity's own schema and the four that embed it, the generated types, `ledger.run.resumed`'s derived cap and the API reports;
- moves `contracts`, and `ledger`'s pinned digest of `run-resumed@1`, as the semver gate sizes them;
- converts T41's one fixture strategy id, which no kernel could bind;
- leaves T41's fold and `checkCode` unchanged;
- has the kernel's stand-in record the full code identity;
- shows in `tooling/test/`, over the built packages, a real resume of a kernel run bound to T88's `toolLoop` through T41's `createResumer` over the real ledger, memory and SQLite;
- writes one ADR, and closes D-T78-3.

Every line cited below is at 720f65e, T93a's close (PR #118) and this ticket's base. Between the T93a insert commit 02bc072 and 720f65e, T93a changed only these, with its records:
- `packages/sdk/` (0.1.1);
- `tooling/test/kernel-run.mjs`, where `commandWorld`'s `completion` may be a function of the compile;
- `tooling/test/coding-run.mjs`;
- a new `tooling/test/sdk-verification.test.mjs`;
- ADR-294.

`contracts` is unchanged at 0.33.1, and no `effects`, `kernel`, `ledger` or `strategies` file changed. The worker re-confirms every file, symbol and line at its own start.

## Load (read these — do not re-read others)

- **The routing record.** `docs/tickets/DEFERRALS.md` row D-T78-3, whole, with the coordinator's note that routes it here; and the coordinator's ruling 0 for T93b (`2026-11-28-T93b-ruling-0.txt`, SHA256 `614784ce0569758d07dd5a7b5815036f189d3c459d69ab88e012a7b94736c5b5`), points 1 to 6, and the operator's answers of 2026-11-28 that settled points 1 and 4 (operator decisions addendum 18): "Honest type, 0.34.0 (Recommended)" and "Edit @1 in place (Recommended)". For the boundary only: D-T78-4, D-T87a-6, D-T89-5 and D-T90a-2, the rows T94 owes; D-T41-2 and D-T78-1, the LV-02 legs.
- **The finding:** `docs/build/pr/T78.md:105–111`.
- **ADRs:**
  - ADR-161 (T41): decision 4, the resumed record; decision 5, code identity; Consequences.
  - ADR-260 (T78): decision 2, the resume seam and `ResumeBinding`; Consequences (:61); its revisit trigger (:77).
  - ADR-288 (T90a), decision 8: the `contracts` breaking move and its 21 peer ranges, the precedent for deliverable 3.
  - ADR-287 (T90): `createKernelFromAssembly`. ADR-284 (T88): the strategies' ids and `selectStrategy`.
- **Design notes,** cited, never restated:
  - R4 §3.4 (`docs/design/R4_recovery_fork_replay.md:286`, :346): the pinned check and `CodeIdentity`;
  - U1 V5 (`docs/design/U1_sdk_packages.md:904`): schema majors and ledger kinds.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin), for the boundary only. This ticket stamps none of them (Notes):
  - [REQ-RUN-404](../2_canonical_spec.md#req-req-run-404), [REQ-RUN-401](../2_canonical_spec.md#req-req-run-401), [REQ-RUN-402](../2_canonical_spec.md#req-req-run-402) and [REQ-POS-817](../2_canonical_spec.md#req-req-pos-817) (§5.2);
  - [REQ-KRN-107](../2_canonical_spec.md#req-req-krn-107) (§9.5);
  - [REQ-DX-132](../2_canonical_spec.md#req-req-dx-132), one grammar per identifier kind.
- **Code** (re-confirm at build time):
  - `packages/contracts/src/sources/run.ts`:
    - `semverText` (:502–507);
    - `CodeIdentitySchema` (:508–533);
    - `codeIdentity()` (:534–535);
    - `ResumeFactsSchema` (:542–553);
    - `ResumeRefusalSchema` (:568–586);
    - `LeaseRequestSchema` (:592–604).
  - `packages/contracts/src/sources/bodies.ts:133–153`, `RunResumedBodySchema`.
  - `packages/contracts/src/sources/loop.ts`, `StrategyBoundBodySchema`:
    - :36–55, its id at :38–40;
    - its imports, :10–26.
  - The component-kind grammar and its uses:
    - `packages/contracts/src/identifiers.ts:15–30`, `identifierPatterns.componentKind` at :22–23;
    - the bounded form, at `bodies.ts:229–231` and `measurement.ts:67–69`.
  - The cycle (deliverable 1): `packages/contracts/src/sources/strategy.ts:16` and `harness.ts:30`.
  - Generated:
    - `packages/contracts/schemas/code-identity.1.json`, `resume-facts.1.json`, `lease-request.1.json`, `ledger/run-resumed.1.json` and `resume-refusal.1.json`;
    - `kernel/strategy-bound.1.json`;
    - `src/generated/types.ts:996–1011`, `CodeIdentity`;
    - `src/generated/registry.ts:348` and :373.
  - The kind table: `tooling/registry/kind-fields.json:60` and :75. The cap's derivation: `tooling/registry/bound.mjs:1–13` and :207–216.
  - The gates:
    - `tooling/schema/pipeline.mjs:2–12`, the drift gate;
    - `tooling/api/semver.mjs:2–18` and :111–328, the classifier;
    - `tooling/api/versioning.mjs:1–9`.
  - `contracts`' version touch points:
    - `packages/contracts/package.json:3`, 0.33.1;
    - `src/factory.ts:89`, `CONTRACTS_MAJOR`;
    - `test/fixtures/reference-part.ts:81`;
    - every `"@heniochos/contracts": "^0.33.0"` peer range, 22 at 720f65e.
  - `packages/ledger/src/lease.ts:18–44` (`LEASE_SCHEMAS`, the `run-resumed@1` digest at :22) and its test `packages/ledger/test/ledger.test.ts:270–277`. `packages/ledger/api/index.api.json:899–905`. `packages/ledger/package.json:3`, 0.15.0.
  - The real stores' append and takeover:
    - `packages/ledger/src/append.ts:374–599`, `validateDraft`;
    - `packages/ledger/src/ledger.ts:464–488`, `REQUEST_SCHEMA`, and :1525–1595, `acquire`.
  - `packages/effects/src/resume.ts`:
    - `ResumeOptions` (:144–159);
    - `Facts.recorded` (:281–287);
    - `canon` and `same` (:299–306);
    - the fold (:321–338);
    - `identity` (:379–381);
    - `checkCode` (:383–403);
    - the admit step (:544–576);
    - the cancel path's takeover facts (:917–936).
  - `packages/kernel/src/kernel.ts`:
    - `KERNEL_SCHEMAS` (:171–175), whose strategy-bound digest is pinned;
    - `KERNEL_PRODUCERS` (:230–239);
    - `strategyBody` (:425–451);
    - the running `code` (:734–741);
    - `resumeRun` (:2609–2752).
  - `packages/kernel/src/resume.ts:37–86`: `ResumeRequest`, `ResumePort` and `ResumeBinding`.
  - The kernel suite:
    - `packages/kernel/test/resume-support.ts:87–148`, the stand-in;
    - `packages/kernel/test/support.ts`: the committed-schema check (:181–198, :283–288) and `STRATEGY_ID` (:122);
    - `packages/kernel/test/resume.test.ts`.
  - T41's rig:
    - `packages/effects/test/fixtures/resume.fixture.ts`: `STRATEGY` (:89–93), `CODE` (:95), `HEADER_STRATEGY` (:107–110), the gate factory (:329–342) and `createResumer` (:372–397);
    - `packages/effects/test/resume.test.ts:171–173` and :255.
  - The tooling helpers:
    - `tooling/test/kernel-run.mjs`: `world` (:146–217) and `commandWorld` (:389–613), with T93a's `completion` function (:406–410, :548–549, :574–582);
    - `tooling/test/scoring-runs.test.mjs:12–24` and :93, a SQLite store in a tooling test.
  - The strategies: `packages/strategies/src/tool-loop.ts:15` (`TOOL_LOOP_ID`) and `verify-retry.ts:26` (`VERIFY_RETRY_ID`).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout):
  - "Contracts and schemas" and "Checks every ticket must pass";
  - the sections for T41, T51, T78, T78a, T87a, T88, T90, T90a and T93a.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`: this insert's line, and the T65a line (the 1.75 reading and the style gate).
- **The style guide:** `docs/contributing/style.md` (AC10).

## In scope — deliverables

1. **The code identity's strategy id** (`contracts`).
   - In `CodeIdentitySchema`, `strategy.id` takes `kernel.strategy.bound@1`'s `id` schema (`loop.ts:38–40`). That is `identifierPatterns.componentKind` (`identifiers.ts:22–23`; REQ-DX-132; ADR-020) at that body's bound, `maxLength` 256, typed `` `${string}#${string}` `` as that body types it. The pattern is read from `identifierPatterns`, which `run.ts` already imports (:9), and never retyped. The bounded form is the one `bodies.ts:229–231` and `measurement.ts:67–69` already spell.
   - The node is not imported from `loop.ts`. `loop.ts` imports `strategy.ts` (:26), which imports `harness.ts` (`strategy.ts:16`), which imports `run.ts` (`harness.ts:30`), so the import would close a module cycle.
   - `loop.ts` is not edited, so `kernel/strategy-bound.1.json` regenerates byte-identical. The kernel pins that file's digest (`kernel.ts:173–174`).
   - `version` and `knobsHash` stay as they are: `semverText()` carries the pattern and bound of the bound body's `version`. The schema's doc comment says the strategy binding is `kernel.strategy.bound`'s `{ id, version, knobsHash }` (R4:286; ADR-161 decision 5).
   - The edit is in place, under `heniochos/code-identity@1` (Notes, "The form").
2. **Regeneration.**
   - `pnpm schemas` rewrites the code identity's own schema and the four that embed it, each from this one source:
     - `code-identity.1.json`, `resume-facts.1.json` and `lease-request.1.json`;
     - `ledger/run-resumed.1.json`, through `RunResumedBodySchema.resume`;
     - `resume-refusal.1.json`, in `resume_code_mismatch`'s `recorded` and `running`.

     It also rewrites `src/generated/types.ts`, where `CodeIdentity.strategy.id` then prints `` `${string}#${string}` ``.
   - `pnpm registry` re-derives `ledger.run.resumed`'s `maxBodyBytes` from its committed body (`bound.mjs:207–216`). The value is 3,951 at 720f65e (`registry.ts:373`). The id's bound moves from 130 to 1,538 bytes (6 × 256 + 2), so the cap is expected near 5,359. It is never typed by hand, and the kind table (`kind-fields.json:75`) is unchanged.
   - `pnpm api` regenerates the reports (deliverable 3). Every generated file comes from a regeneration, and none is edited by hand (`pipeline.mjs:2–12`).
   - Nothing else embeds the code identity: no other committed schema, kind body or engine artifact (Notes, "Other strategy ids").
3. **Versions and pins** (ADR-040, ADR-052).
   - **`contracts`** (ruling 0, point 1). `CodeIdentity` is an export of `./run` whose printed type changes, so the classifier sizes it `signature-changed`, major (`semver.mjs:175–181`; `api/run.api.json:653–672`). Its copies in the `compose`, `harness` and `index` reports change too. The five schema edits are `schema-changed` minors (:253–264).
     - In 0.x the minor is the breaking position, so `contracts` moves 0.33.1 → 0.34.0.
     - Every `contracts` peer range moves to `^0.34.0`, and `CONTRACTS_MAJOR` and the reference-part literal to `"0.34"`, as ADR-288 decision 8 did. That rule is in the chain notes, "Checks every ticket must pass".
     - **The other form** (ruling 0, point 1). Keeping the `identityKind: "strategy"` brand over the new pattern sizes only `schema-changed` minors (0.33.2) but types a component kind as an opaque id, so it does not hold; the worker runs it once through `pnpm semver`, uncommitted, and records the verdict.
     - The lockfile holds no `contracts` peer range and stays unchanged.
   - **`ledger`** (ruling 0, point 2). `LEASE_SCHEMAS["ledger.run.resumed"].digest` (`lease.ts:22`) names the committed file by its canonical digest, and `ledger.test.ts:270–277` holds the two equal. It moves to the regenerated file's digest, in the commit that regenerates it. Its literal is in `ledger`'s report (`api/index.api.json:905`), so `ledger` moves as the gate sizes it, expected 0.15.0 → 0.16.0, breaking-sized. No package has a ranged `ledger` dependency.
   - **The rest.** Every other package moves only as the gate sizes it. `effects` and `kernel` change only tests here (deliverables 4 and 6), and their reports name `CodeIdentity` by name.
4. **Landed tests and fixtures.**
   - T41's fixture strategy id `react` (`resume.fixture.ts:89–93`) becomes a component id. `HEADER_STRATEGY` (:107–110) and the version case at `resume.test.ts:255` carry it.
   - The conversion lands in the commit that lands deliverable 1. The old grammar admits no `#` and the new one requires one, so no fixture value passes both. `resume.test.ts:171–173` checks the takeover against the committed schema both before and after.
   - Any other landed case that fails only because a code identity's strategy id is not a component id is converted the same way and named in the run ledger with its commit. No assertion is removed or weakened (BM-TEST-01).
5. **T41's resumer: no change expected.**
   - The fold copies the first `kernel.strategy.bound`'s `{ id, version, knobsHash }` as given (`resume.ts:321–331`). `checkCode` compares each member by canonical JSON (:299–306, :383–403). So a component id compares as an opaque string, with no dependence on its grammar.
   - The kernel's running binding comes from the same `strategyBody` that the header records (`kernel.ts:425–451`, :734–741).
   - `packages/effects/src/` changes only if deliverable 7's test shows the fold or the check must. Any such change is the smallest that does it, with its evidence in the ADR, and `effects` then moves as the gate sizes it.
6. **The kernel's stand-in** (test only).
   - `standInResumer`'s takeover records `identity: o.code`, the full code identity, as T41's resumer records it (`resume.ts:573`). Its D-T78-3 comment (`resume-support.ts:98–99`) goes.
   - The kernel suite's ledger checks every takeover body against the committed schema, so every resume case then validates a component-id strategy binding.
   - One kernel resume case asserts that the takeover's `resume.code.identity` equals the run's code identity, read from the header, with the strategy binding its `kernel.strategy.bound` records.
   - `support.ts:4–6`'s "a body that fails its committed schema" is reworded as the test ledger's own check, which a real store does not make (D-T93b-1).
   - No kernel `src` changes, and `kernel`'s version does not move.
7. **The real resume** (`tooling/test/`). A new test file, expected `tooling/test/kernel-resume.test.mjs`, over the built packages. It runs once over each of two stores:
   - `ledger`'s memory store;
   - the SQLite store from `ledger/dist/sqlite.js`, on a per-test temporary file that is removed afterwards, as `scoring-runs.test.mjs:21` and :93 open one.

   **The run.** A kernel run bound to T88's `toolLoop`, selected by data, built by T90a's `commandWorld` over `createKernelFromAssembly` with no completion gate. It is suspended by a recorded driver stop, `KernelRunHandle.stop("evicted")` (ADR-260 decision 3), so the ledger records the stop. The kernel releases only a resumed run's lease (`kernel.ts:2669–2681`), and the ledger's default host finds no holder dead (`lease.ts:69–77`), so the stopped run's lease stays held and renewed, and the match's takeover would be refused `held`. After the stop the test releases it through the run's writer (`writer().lease.release()`), standing in for the composition (D-T78-4), so each takeover's reason is `released`.

   **The resume binding.** `ResumeBinding.resumer` is T41's `createResumer` (`effects/dist/replay.js`), over:
   - the same ledger's `reader` and `acquire`;
   - the run's producers: `KERNEL_PRODUCERS` and `{ part: "effects" }`, the list its header was committed under;
   - `effects`' real `createEffectGate` over the taken-over writer, with `contracts`-typed stand-ins of its decision drafts, revalidate seam and fence, as T41's rig binds them (`resume.fixture.ts:329–342`, :372–397);
   - the ledger's chain check;
   - `versions`, from `ledger`'s `SPEC_VERSIONS` and `decodeEvent` over the real registry;
   - `callFailed`, a stand-in of `ReconstructedCallBuilder` that fails the test if it is called. A recorded stop cuts off no call.

   `recovery`, `usage` and `approvals` are stand-ins of their members, and the run begins no effect.

   **The refusals first.** Two kernels, each bound to a changed strategy binding, resume the run. Both keep `toolLoop`'s version. The knob change keeps the composed plan, so its refusal differs only in `strategy.knobsHash`; `verifyRetry`'s filler changes the plan (`kernel-run.mjs:438`, :455–458; `assembly.ts:95`), so its refusal differs in `planDigest`, `strategy.id` and `strategy.knobsHash`, its resolved knobs adding `maxRounds` (`verify-retry.ts:89`; `strategies-kernel.test.mjs:103`):
   - `toolLoop` with one knob changed (`onFinal: "yield"`), so `knobsHash` differs;
   - T88's `verifyRetry`, so `id` and `knobsHash` differ.

   For each:
   - `Kernel.resume` exits `resume_refused` with `resume_code_mismatch` (REQ-RUN-401);
   - each has a `strategy` member, and those differ; for the knob change they agree on `planDigest`;
   - the store's head is unchanged;
   - the refusal value is valid against the committed `resume-refusal.1.json`.

   **Then the match.** The kernel bound as the run started resumes it, and exactly one `ledger.run.resumed` is committed.
   - Its `resume.code` is `{ check: "pinned", result: "equal", identity }`. `identity` is `{ planDigest, strategy }`, equal to the header's `compose.plan.bound` digest and to its `kernel.strategy.bound`'s `{ id, version, knobsHash }`, both read from the store and never typed in. `strategy.id` equals `TOOL_LOOP_ID`.
   - Its payload is valid against the committed `ledger/run-resumed.1.json`, and its `resume` against `resume-facts.1.json`.
   - The run then goes on under the raised fence to the typed terminal the test states. Its scripted turn proposes no command, since without `probes` the resumed `any` run is offered no `ExecHandle` (`kernel.ts:2723–2742`).

   **Red first.** Before deliverable 1, the worker runs this test at its base and records in the run ledger that it fails only on the schema checks. The real stores admit the body (Notes, "The real stores").

   **The helpers.** `tooling/test/kernel-run.mjs` gains only additive options over T93a's landed form (T93a deliverable 3; ruling 0, point 6), each absent by default, as T90a and T90b extended it. Every existing caller is unchanged. Expected options:
   - a `store` for `world` and `commandWorld`;
   - a hook that receives a run's handle before its exit is awaited;
   - the run's kernel and env among what `run` returns;
   - a builder of the world's kernel and env that starts no run.

   A sibling helper module that imports from it is an equal choice. The ADR names each option.
8. **What stays unchanged** (the stop rule).
   - No `src` changes in `kernel`, `strategies`, `compose`, `verify`, `budget`, `testkit`, `sdk`, `authority`, `sandbox`, `model` or `tools`.
   - In `contracts` `src`, only `run.ts`'s code identity and `factory.ts`'s `CONTRACTS_MAJOR` change, with the generated files. In `ledger` `src`, only `lease.ts`'s one digest. In `effects` `src`, nothing, unless deliverable 5 requires it.
   - A `package.json` changes only in its `version` or its `contracts` peer range (deliverable 3).
   - `kernel.strategy.bound@1`, every other schema source and every kind-table entry stay as they are. No dependency or graph edge is added.
   - A helper option that conflicts with one T93a landed fires the stop rule.

   If anything else would need to change, the worker stops and returns to the coordinator.
9. **The ADR** (AC8).
10. **The records** (AC9).

## Out of scope

- **T94's composed bindings:**
  - the resume binding on the `sdk` composition (D-T78-4);
  - `KERNEL_PRODUCERS` and the writer on a resumed run's takeover, and a takeover's gate continuing the record's counts (D-T87a-6, D-T89-5);
  - `ResumeBinding.probes` (D-T90a-2).

  This ticket's test binds T41's resumer in a tooling test only.
- **A store's body check** (ruling 0, point 3). Neither real store checks a body against its registered schema at append. Whether one should is a reading for REC.2 (D-T93b-1), and this ticket changes no `ledger` behaviour.
- **C1:** replay-checked resume and its migration path (REQ-RUN-405, ADR-161 decision 5's SR-11), snapshots and tree resume.
- **Other identifiers.** `kernel.strategy.bound@1` and the strategies' ids do not change. The compaction record's `applied[].strategy` is a component instance id, not a binding, and is not touched (Notes, "Other strategy ids").
- **Docs pages.** None changes. The `effects` page's code-identity paragraph (`packages/effects/README.md:232–235`) stays true.
- **The live closures:** LV-02 (T103; T121), through D-T41-2 and D-T78-1.

## Acceptance criteria

- [ ] AC1 — The schema (deliverables 1 and 2).
  - A `contracts` test reads the committed `code-identity.1.json` and each of the four schemas that embed it. Each admits a code identity whose strategy id has the forms T88's and the kernel suite's strategies use, `@heniochos/strategies#ToolLoop` and `@heniochos/kernel-test#loop`. Each refuses one with no `#` (T41's former `react`), one with whitespace, and one longer than 256 characters.
  - The same test holds the code identity's `strategy.id` node deep-equal to `kernel/strategy-bound.1.json`'s `id` node, each read from its committed file.
  - `CodeIdentity.strategy.id` prints `` `${string}#${string}` `` in `src/generated/types.ts`.
  - `kernel/strategy-bound.1.json` is byte-identical to 720f65e's, and the kernel's pin of its digest passes.
  - `ledger.run.resumed`'s `maxBodyBytes` is the generator's derivation. The run ledger records it before and after.
  - `pnpm schemas:check` and `pnpm registry:check` show no drift.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Versions and pins (deliverable 3).
  - `pnpm semver` passes, with each package moving as the gate sizes it. The expected moves:
    - `contracts` 0.34.0, breaking, with every peer range `^0.34.0` and `CONTRACTS_MAJOR` and the reference-part literal `"0.34"`;
    - `ledger` 0.16.0, breaking-sized.
  - If the gate sizes a package otherwise, the PR records the verdict and follows it.
  - `ledger.test.ts:270–277` passes against the regenerated file.
  - `pnpm api` shows no drift after the last edit, and only the reports the gate's verdict names change.
  - The lockfile is unchanged.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Landed tests (deliverable 4).
  - T41's fixture strategy id is a component id, converted in the commit that lands deliverable 1.
  - `effects`' resume suites pass on the memory and SQLite stores with their assertions unchanged, `resume.test.ts:171–173` included.
  - Every converted case is named in the run ledger with its commit.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The resumer (deliverable 5). `git diff` shows no change under `packages/effects/src/`, and AC6 holds T41's fold and `checkCode` over a component-id binding, equal and mismatched. If deliverable 5's exception applied, the ADR records the change and its evidence, and `effects`' version moves as the gate sizes it. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The kernel's stand-in (deliverable 6).
  - The stand-in records the full code identity.
  - The kernel suite passes over its committed-schema check.
  - The new case fails on the former stand-in's `{ planDigest }` alone.
  - `git diff` shows no change under `packages/kernel/src/`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The real resume (deliverable 7). On each store:
  - each changed binding is refused `resume_code_mismatch`, with nothing appended and the refusal valid against its committed schema;
  - the matching resume commits one `ledger.run.resumed` whose `resume.code` carries the kernel's code identity with `result: "equal"`, valid against `run-resumed.1.json` and `resume-facts.1.json`;
  - the run then reaches the typed terminal the test states.

  The run ledger records the red run at the base. No existing caller of `kernel-run.mjs` changes, and its existing tests pass unedited. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The seam (deliverable 8). A `git diff` against T93a's close shows changes only where deliverables 1 to 7 place them. If the stop rule fired, the run ledger records the stop and the coordinator's ruling. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The ADR (the next free number at this ticket's start, expected ADR-295 after T93a's ADR-294).
  - It notes that this ticket is the coordinator's routing of D-T78-3, an insert and not a split.
  - It amends ADR-161 decision 5: the recorded strategy binding's id is a component id, `kernel.strategy.bound@1`'s grammar. It amends ADR-260's Consequences (:61), whose block is lifted and whose `body_invalid` reading holds for the kernel suite's ledger, not the real stores, and its revisit trigger (:77), which is met; and decision 3, whose lease release the kernel makes only for a resumed run (deliverable 7). It edits neither (BM-ADR-01).
  - It records:
    - the defect, and how each store treats the defective body;
    - the form: in place under `@1`, the grammar reused from `identifierPatterns` at the bound body's bound, why `loop.ts`'s node is not imported (the cycle), and why not `@2` (Notes, "The form");
    - the regenerated files, and the cap before and after;
    - each package's version with the gate's verdict; both type forms, each with the semver gate's verdict, and the operator's two answers by their text and addendum (18);
    - the unchanged fold and `checkCode`, with the evidence;
    - the fixture conversion and the stand-in;
    - the test, its seams and each helper option.
  - Each point where R4, U1 or ADR-161 is silent is marked for REC.2 and listed in D-T93b-1. That includes the in-place reading under U1 V5 and the stores' body check.

  *(agentic · layer: engineered)*
- [ ] AC9 — The records (deliverable 10).
  - D-T78-3 is closed with its evidence. It flips to `DONE` only on a `date -u +%F` later than every date the row holds, its routing note's included; otherwise the note reads "met, not flipped".
  - D-T78-4 carries a dated note: T41's `createResumer` is bound as `ResumeBinding.resumer` over the real ledger in a tooling test, and the composed binding is still T94's, with the release of a fresh run's lease after a recorded driver stop, which the kernel does not make (deliverable 7).
  - D-T93b-1 is open (kind D, for REC.2).
  - The PR and the `BUILD_INDEX.md` row name this ticket's place and the routing.

  *(agentic · layer: engineered)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with `dx-108.contracts-peers`, `arch-121.registry-drift` and `plat-411.generated-drift` passing;
  - `pnpm api` drift and semver, with each package moving as the gate sizes it (deliverable 3);
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  On each Node line, the run ledger and the PR body record the time of the tooling test and of the schema-pipeline suite, each with its command's start and end loads. No cap or bound moves except the derived one. The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert that changes no requirement, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the kernel gains no `effects` or `ledger` edge, and `effects` none to the kernel. The kernel and T41's resumer meet only in `tooling/test/`, over the built packages, and no graph row changes;
- **one ledger identity**: every takeover record a native run commits is valid against its own registered schema, and the code identity is read back from the ledger alone;
- **live-first acceptance**: every AC is fixture-verified at most, and the LV-02 legs stay owed by their existing rows;
- **reserved strings**: `resume_code_mismatch`, `pinned`, `equal` and `evicted` exactly as their registered vocabularies hold them;
- **precedence and the settled-wording table**: R4:286 and ADR-161 decision 5 state the binding as `kernel.strategy.bound`'s; T41's narrower grammar yields to them;
- the **public-API conventions** (T2: the minor is the compatibility unit before 1.0, and the peer ranges move with it) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one (AC8), with no shared-decision id. Its consumers:
  - T94, which binds the real resumer (D-T78-4) and the takeover clauses of D-T87a-6 and D-T89-5;
  - T103, whose LV-02 runs and HOST-02f resume natively;
  - REC.2 (D-T93b-1).
- **Shared decisions consumed:**
  - SD-153 (the identifier grammars; ADR-020);
  - SD-024 and SD-026 (T3);
  - SD-155 and SD-157 (T6);
  - SD-061 (T25), SD-073 (T41), SD-127 (T51) and SD-145 (T90).
- **Related requirement rows, not stamped.**
  - This ticket makes REQ-RUN-404's pinned check hold for a native kernel run on the real ledger, with REQ-RUN-402's resumed record and REQ-RUN-401's `resume_code_mismatch` valid against their schemas. It keeps REQ-KRN-107's recorded binding, and REQ-DX-132's one grammar per identifier kind.
  - REQ-RUN-404, REQ-RUN-401, REQ-RUN-402 and REQ-POS-817 are T41's, REQ-KRN-107 is T88's, and REQ-DX-132 is T2's. The index is unchanged.
  - The PR body cites them as related, so no reqindex warning arises.
- **The requirement index.** No id is indexed to this ticket, and it stamps none (T90a's form).
- **The form** (question 1; ruling 0, point 4).
  - The two grammars are disjoint: the old admits no `#` and the new requires one.
  - Every `strategy` member T41's fold can record comes from a `kernel.strategy.bound` body, which `kernel.strategy.bound@1` holds to the component-kind grammar. A kernel's resume takes a run over only on a passed check, since it sets no `onRefusal` and its `ResumePort` has no `cancel` (`kernel/src/resume.ts:38–43`, :63–70), so its takeover records the run's own bound id; only T41's `onRefusal: "close"` and `cancel`, which no kernel calls, record a caller's running identity as given (`effects/src/resume.ts:617–645`, :925–936). So no kernel run whose records all met their registered schemas could commit a takeover with a `strategy` member the old grammar admits, and records without one validate unchanged.
  - The only committed non-component code-identity value is T41's synthetic fixture `react`, and it had a fixture schema id of its own (`resume.fixture.ts:108`). `ledger`'s conformance header records `strategies/tool-loop#1` in a `kernel.strategy.bound` payload that fails that body's schema (`ledger/src/conformance.ts:153–156`); no code identity comes from it, and it stays unchanged.
  - `contracts` is `private` (`package.json:4`). Nothing is published (REQ-ARCH-1210; operating rule 7), and no store outlives a test before GATE-LIVE-0.
  - U1 V5 moves a schema's major only for an incompatible change (U1:904). Here, no reader's acceptance of any conforming record changes, so the id stays `@1`. The ADR marks this reading for REC.2.
  - A `code-identity@2` would cascade into `resume-facts@2`, `lease-request@2`, `resume-refusal@2` and `ledger/run-resumed@2`. The last is a second payload version of `ledger.run.resumed`, which readers keep decoding forever (`versioning.mjs:5–6`; U1:904). It would also still reprint `CodeIdentity`.
- **The real stores** (ruling 0, point 3).
  - Neither real store checks a body against its schema at append. `validateDraft` checks the envelope, kind, owner, version, scope, causes, attributes, content slots, size, I-JSON, join keys, canonical form and credential patterns (`append.ts:374–599`).
  - `acquire` records the resume facts "as given". It checks only that `code` is present and that `resumesWithoutProgress` is an integer of at least 1 (`ledger.ts:464–488`, :1574–1582).
  - So on a real store a native takeover commits a record that fails `run-resumed@1`, and only the kernel suite's schema-checking ledger refuses it `body_invalid`. This is why deliverable 7's red run fails on its schema checks, and not at the takeover.
- **Other strategy ids** (question 1).
  - The code identity is the only strategy binding under the generic grammar. `StrategyBinding.id` and `StrategyDeclaration.id` use `componentKind` (`strategy.ts:22–23`, :80–83 and :85–87), and `kernel.strategy.bound@1` the bounded form. The header's strategy is `{ schema, payload }` (`run.ts:465`).
  - The compaction record's `applied[].strategy` (`packages/contracts/src/sources/context.ts:135`) is a component instance id (`id("component-instance")`), written from a compaction strategy's `instance` (`packages/context/src/compact.ts:883`). It is a different identifier kind, correctly generic.
  - Only the code identity's own schema and the four that embed it (deliverable 2) contain `knobsHash` beside `strategy-bound.1.json`, and only `run-resumed.1.json`'s digest is pinned in code (`lease.ts:22`).
- **Anchors to re-confirm at build time:**
  - every line, at the worker's base;
  - `contracts` 0.33.1, `ledger` 0.15.0 and the 22 peer ranges;
  - the next ADR number (ADR-295 expected after T93a's ADR-294);
  - T93a's landed helper options in `kernel-run.mjs` and `coding-run.mjs`, beside which this ticket's stay additive;
  - R4:286, :346 and U1:904.
- **Hints from earlier gates** (not requirements):
  - **Semver.** A printed type change of a `contracts` export sizes major. Regenerate the reports after the last edit. A breaking `contracts` bump moves every peer range, `CONTRACTS_MAJOR` and the reference literal in the same ticket. The peer-range pins became a compatibility-unit invariant at T90a, so no test pins a literal range (chain notes, "Checks every ticket must pass" and T90a).
  - **Order.** The schema edit, its regeneration, `lease.ts`'s digest and T41's fixture land together. The old and new grammars share no value with a `strategy` member, so no split order is green.
  - **Builds.** A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`). The schema-pipeline suite is the slowest: give a heavy test an explicit timeout, and never relax an assertion (chain notes, T11).
  - **Commands.** Name binaries by absolute path. Never use `npx` or a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89). A final gate wants at least about 12 GiB free (chain notes, T61 and T69).
- **Size.** Bottom up, this contract gives about 300 changed lines raw:
  - `contracts`: about 75.
    - The schema and its doc comment, about 6.
    - The AC1 test, about 40.
    - The version touch points and the 22 peer ranges, about 25.
  - `ledger`: the digest and the version, about 2.
  - The kernel suite: the stand-in about 4, and the new assertion about 12.
  - `tooling/test/`: about 210.
    - The test over two stores, its refusal and match cases and its schema checks, about 180.
    - The helper options, about 30.
  - T41's fixture: about 2. Fixtures are not counted.

  Recent tickets ran 17–90% over their plan checks (T90a about 29%, T93 about 25%, T88 about 54%). At 54%, about 300 becomes about 460. Read at 1.75 times, this budget is about 610. If this ticket's own plan check sizes it raw over about 610, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut. The cuts, in order:
  - the `verifyRetry` refusal, keeping the knob refusal on both stores (saves about 25);
  - **by coordinator ruling only:** the refusals on the memory store alone, with the match on both (saves about 20).

  Never cut:
  - deliverables 1 to 4;
  - the match on both stores, with its schema checks;
  - the red run;
  - the ADR;
  - D-T78-3's closure.
- **Why this is an insert.** D-T78-3's trigger is T94's START. T94's composed run resumes through T41's resumer (D-T78-4), and D-T87a-6 and D-T89-5 ask that a takeover's gate continue the record's counts. None of that holds while the takeover record fails its own schema. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
