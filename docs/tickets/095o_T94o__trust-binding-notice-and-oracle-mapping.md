# T94o — The plan's trust binding, the budget notice and the eval path's oracle mapping

- **Sequence:** 95o of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1, T94k, T94k.1, T94k.2, T94k.3, T94l, T94l.1, T94m, T94m.1, T94m.2, T94m.3, T94n, T94n.1, T94n.1a, T94n.1b, T94n.2, T94n.2a, T94n.2b, T94n.3, T94n.4, T94n.4a, T94n.4b, DOC.0, T94n.4c, T94n.5, T94n.5a, T94n.5b, T94n.6, FIX.0, T94n.6a, T94n.7, T94n.7a, T94n.8, FIX.1, FIX.2, T94n.8a, T94n.9, T94n.9a
- **Run:** `implement-spec spec=docs/tickets/095o_T94o__trust-binding-notice-and-oracle-mapping.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the forty-sixth of T94's run-time inserts, at chain row 95o, directly after T94n.9a. It is the first of the two parts of the T94n split's last unit (`plan-r2.md` § 3, "T94o"), over its design base, `plan.md` § 8, items 2 to 4. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1). Priced at this insert's rates, the unit passed the read budget, so its drafter START split it by the coordinator's ruling 3 there: this ticket holds the code, and T94o.1, directly after it, holds the `sdk` docs page and the closes of T94's family (§ Notes, "The split").

- **What landed.** T94 to T94n.9a landed `sdk`'s surface and its running composition: the sidecar, the assembly, the composed run with its planes, its resume, its containment, its egress and credential checks, its recorded request and its readers, the durable receipt, strong verification, the named `direct` route, the disclosure gate and the lease gate on a resumed run (ADR-296 to ADR-364). FIX.1 and FIX.2 made the macOS handle's deny-side checks fold the volume's spelling and its opens link-free and regular-file-only (ADR-360, ADR-361).
- **The gap this ticket closes.** Three bindings are still open, each a part of T94's composed run that a row gives T94o, and two fixes are given to it:
  - **The plan's trust binding** (D-T80-5's last clause; T94k.1's cut 5). The start binds `compileDefinition`'s `toPlan` resolution (`composed-run.ts:1224–1231`), which checks no placement, so `compose.plan.bound` can never list an in-process admission id (`compose/src/resolve.ts:571–578`).
  - **The budget notice** (D-T67-3's last clause; T94k.2's cut 1). The guard records `budget.limit.warned` at `RUN_WARN_FRACTION` (`run-budget.ts:65`), but no request tells the model: the context plane's notices are the plan's alone (`run-context.ts:230`).
  - **The eval path's oracle mapping** (ruling 2 for T94n.8, point 3; D-T89a-4). `configOf` (`eval-path.ts:263–292`) builds a test command with no `oracleFiles`, so no eval subject is strong, and `BenchmarkCase` has no field for them (`evals/src/dataset.ts:140–156`). T94n.8's strong verification therefore reaches no eval case (ADR-359; T94n.8's contract, § Notes, reading 5).
  - **The model client's hang** (D-T94n.9-1, kind F; ADR-362's finding). When the content port refuses a call's request body, the attempt awaits the backend iterator's `return()` (`model/src/client.ts:570`) while the backend's fetch waits at the dispatch gate (:239), which is released only after the call's `start` (:584), so neither settles.
  - **`evals`' stale comment** (FIX.1's review 3, point 3). `ABSENT`'s comment (`evals/src/verifier.ts:414`) says the macOS backend answers `entry_unreachable` for an absent file, which it has answered `not_found` since FIX.1 (`sandbox/src/macos/backend.ts:830–837`).

**What this ticket does.**
- **The plan's trust binding** (deliverable 1). An identified plan is resolved at its fresh start through `compose`'s `resolvePlan`, so `binding.trust` lists each in-process placement's admission id. An unidentified plan keeps `toPlan`'s resolution (ADR-301 decision 1).
- **The budget notice** (deliverable 2). `context`'s `budgetNotice` joins every run's context plane, reading the run's last committed `budget.limit.warned`.
- **The oracle mapping** (deliverable 3). `configOf` maps a case's `tests.files` into `oracleFiles`, each entry's digest binding the file's bytes; the eval world's fixture backend is seeded with the cases' test files, so it lists them.
- **D-T89a-4's real case** (deliverable 4). The mapped `oracleFiles` verify on real `/usr/bin/sandbox-exec`, and a digest that does not bind the bytes reads `evidence_tampered`.
- **D-T49-4's egress clause** (deliverable 4a). A composed start whose preset holds a destination the broker cannot hold is refused before its header.
- **The model client's refused body** (deliverable 4b). The attempt aborts and then releases its gate, so no request is sent, the backend's iterator settles, and the attempt ends `request_not_stored` as now.
- **`evals`' comment** (deliverable 4c). `ABSENT`'s comment states each code's meaning on each backend; the behaviour stands.
- **The rows** (deliverable 7): D-T80-5, D-T67-3 and D-T94n.9-1 flip; D-T89a-4 takes its note and stays OPEN for its T100 half; D-T49-4 takes its egress clause's note.

**Where its items come from.**
- **The trust binding:** `plan.md` § 8, item 2, from T94k.1's `notes.md` § 13 (cut 5, by the coordinator's ruling 5 for T94k.1).
- **The notice:** `plan.md` § 8, item 3, from T94k.2's `notes.md` § 14 (cut 1, by the coordinator's ruling 1 for T94k.2, point 7).
- **The mapping:** the coordinator's ruling 2 for T94n.8, point 3 (option b), which routed it here.
- **D-T89a-4's real case:** the row's note of 2026-12-02, which names T94o for a case on real `sandbox-exec` (§ Notes, "D-T89a-4's real case").
- **D-T49-4's egress clause:** the coordinator's addendum 1 to review 1, point 11.
- **The model client's hang:** D-T94n.9-1, opened at T94n.9's insert for T94o (ruling 3 for T94n.9, point 6, from the coordinator's landing note for T94n.8a, point 3), and kept here by ruling 3 for T94o, point 7.
- **The comment:** FIX.1's review 3, point 3, given here by ruling 3 for T94o, point 8.
- **Taken elsewhere:** `plan.md` § 8, item 5's conditional items. The held-orchestrator case is T94n.9a's (ADR-364), the plaintext export's gate T94n.9's (ADR-363), and D-T84-5's ports T94m.3's (ADR-334).
- **Out, to T94o.1:** the docs page and the closes (D-T94-1's accounting table and flip, REQ-DX-110's close with its LV-01 leg row, and the D-T81-4, D-T82-4, D-T79-6, D-T84-5 and D-T49-4 flips).

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/_coordinator/`, cited by path and SHA256):
  - **This insert's drafter START,** `2026-12-08-T94o-drafter-start.txt`, SHA256 `f6f97c36a653383f010414cb5a2524c0bc1345a99e2b43efa46762fa48e7f058`: the scope, the coordinator's rulings 1 to 5 for this draft (the page, the prices, the split, the census and the closes), the security and host-safety rules.
  - **Rulings 1 to 3 for T94o:** `2026-12-08-T94o-ruling-1.txt`, SHA256 `ed090c4c3bdcfea3fa81e2d92d069fa42832bb20d8266a6865561a9aad1ca7a1` (the split, the real case as the planned cut, the patch, the census's entries, D-T49-4's note); `2026-12-08-T94o-ruling-2.txt`, SHA256 `f16b22fa067279bfb2599f2ca214c3f71562849380cb4257846b43c832129023` (review 1 applied; D-T49-4's flip to T94o.1, point 5(a)); `2026-12-09-T94o-ruling-3.txt`, SHA256 `7565e82dd70d66e62c4fb75b1ba5f80adf25887e19b75a9f62f15b565fcbb444` (the revision at T94n.9a's close: the listing form, the model client's hang, `evals`' comment, the re-price).
  - **The coordinator's addendum 1 to review 1,** `2026-12-08-T94o-review-1-addendum.txt`, SHA256 `7ac59107821d3d724bbe2dc03c1898844f7883b1112b708bdcd0b187053347fb`: point 11, D-T49-4's egress clause.
  - **Ruling 2 for the T94n split,** `2026-12-02-T94n-split-ruling-2.txt`, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`: it adopted `plan-r2.md`, whose § 3 gives this unit.
  - **Ruling 2 for T94n.8,** `2026-12-07-T94n.8-ruling-2.txt`, SHA256 `8d81f5fa5d2cf8754f042cfb3b982f75c3b68cf59c4c6278adb0f33b2581e33a`: point 3, the mapping routed here.
  - **The model client's hang:** the coordinator's landing note for T94n.8a, `2026-12-09-T94n.8a-landing-note.txt`, SHA256 `1367259d6f972f9d5188fa4371fc72260c9d7994382b017bab687335502de121` (point 3), and ruling 3 for T94n.9, `2026-12-09-T94n.9-ruling-3.txt`, SHA256 `99a9b03c3fe6c9919d65180d1529692050053e61dadf73d0c5159aa9b05d6fc5` (point 6).
- **The split's plans:** `docs/planning/work/BUILD/inserts/T94n-split/plan.md` (SHA256 `daa4aedabfcd6e9d6040d94d7e8953fed3f8291c3d07a6766107fbd1fc3a7b37`) § 8, and `plan-r2.md` (SHA256 `3df3e0fe854b41d6f0527b71462a1d779e5adb13d54e485fdf557b651745f67b`) § 3, "T94o".
- **The design base:** T94k.1's `BUILD/inserts/T94k.1/notes.md` § 13 (SHA256 `c99eec61884b1a0abda181dfed85915488d0049331c170fd175cdfe4296b90ee`) and T94k.2's `BUILD/inserts/T94k.2/notes.md` § 14 (SHA256 `defe0b9e507f08d745f682cc482698e8aa422b0c0dcd40a23dc7a11b6ffe0bae`).
- **The ADRs** (committed):
  - the start and its plan: ADR-296 (decision 7, the digests), ADR-301 (decisions 1 and 5: an unidentified plan, the admission seam), ADR-311 (decision 6, `definitionDigest`), ADR-321 (the run's trust);
  - the notice: ADR-233 and ADR-234 (`budgetNotice`, a notice is no transcript source), ADR-257 (the warning's body), ADR-305 (decision 5, the warn fraction), ADR-310 and ADR-322 (the context plane);
  - strong verification: ADR-286 and ADR-359; the eval path, ADR-313; the real backend's harness, ADR-345; the handle's forms, ADR-360 and ADR-361;
  - the model client's hang: ADR-362 (its finding and Revisit trigger);
  - the census: ADR-323 and ADR-327.
- **The contracts** (committed): T94k.1's and T94k.2's (each with its notes), T94n.8's, FIX.1's and FIX.2's, and T100's.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin): REQ-DX-110 (:4472); REQ-SEC-342 (:2733); REQ-SEC-301 (:1326), REQ-KRN-216 (:1299) and REQ-KRN-217 (:1300); REQ-KRN-511 (:2631); REQ-SCOPE-301 (:4795).
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, and `§ Plan extensions` (this insert's line, T65a's, and T94n.6's to T94n.9a's, with FIX.1's and FIX.2's).
- **The style guide:** `docs/contributing/style.md` (AC7).
- **Code** (cited at 2e20d254, T94n.9a's close, the tree the worker starts from; the drafter re-read each line there):
  - **`compose`** (0.4.1, unmoved since T94k.1): `src/resolve.ts` (`toPlan` :520–526, `resolvePlan` :534–580, `binding.trust` :571–578); `src/source.ts` (`CodePlan` :82–95, `ResolveContext` :98–107, `firstParty` :102, `PlanResolution` :116–130); `src/placement.ts` (`admit` :55–94, `checkPlacement` :97–145, the first-party check :131–134); `src/index.ts:30`, :34, :41–42 (the exports); `src/census.ts:134` (`no-call-site`).
  - **`contracts`:** `src/generated/types.ts:6850–6869` (`plan-binding@1`'s optional `trust`); `src/authority/seams.ts:134–137` (`AdmissionReader.current`).
  - **`context`:** `src/budgets.ts` (`BudgetWarning` :104–109, `BudgetWarnings` :111, `budgetNotice` :123–138, its key :133); `src/index.ts:103`, :107.
  - **`sdk`'s `src/defaults/`:**
    - `assembly.ts`: `DefinitionCompileOptions` :55–, its `implDigests` :58, `withDigest` :90–95, `compileDefinition` :102–150, its `toPlan` call :116–120, `definitionComponents` :217–233;
    - `host.ts`: `ownerOf` :131, `implDigests` :264–295 (only `@heniochos/*` kinds take a digest);
    - `run-trust.ts`: `runTrust` :51–100, answering the `AdmissionReader`;
    - `composed-run.ts`: the host's digests :684; `compileDefinition`'s call :685–689; `runTrust` :821–831; the resolution and the plan binder :1224–1231; the request body's capture :2335; `identified` :2365;
    - `run-budget.ts`: `RUN_WARN_FRACTION` :65;
    - `run-context.ts`: `refOf` :109; the config's `notices` :230 (in :226–233); `inputOf` :371–405; `assembled` :406–;
    - `run-admission.ts:181–184` (the egress check bound to `checkEnforceability` over `BROKER_ENFORCEMENT`);
    - `eval-path.ts`: `manifestOf` :143–152; `forbidLayer` :154–173; `configOf` :263–292 (its `cwd: root` :275); `subjectInputs` :295–316.
  - **`model`:** `src/client.ts` (the gate: `go` :195–196, the gated fetch's wait :237–241, `release` :265; the attempt's controller :369; `createGate` :512; the first-part race :528–538; the refused-gate path :554–562; the refused body :565–572; `adapter` :580; the release :584; the `finally` :778–783); `src/wire.ts:69–70` (`WIRE_VERSION`) and :400; `test/client.test.ts` (`./no-network.js` first, :3; the body-store case :315–333); `test/support.ts` (`run`, `deps`); `test/wire.test.ts:153–163` (the version held equal); `api/wire.api.json:66–71`; `ledger/src/content.ts:409`, :426, :433 (the port's refusals).
  - **`evals`:** `src/dataset.ts` (`BenchmarkCase` :140–156; `files()` :165–171, `files(16)` :200, so `tests.files` holds 1 to 16 entries, each path relative and without `..`); `src/verifier.ts` (`ABSENT`'s comment :414, `ABSENT` :415, its use :520).
  - **`verify`:** `src/protect.ts` (`ProtectedEntry` :25, `OracleFiles` :30, `ORACLE_FILES_SCHEMA` :52–73 with 1 to 64 entries at :60–61; `listed` :132–153; `intact` :154–165; `checkProtection` :167–206, an unlisted entry `oracle_unprotected` at :199–201 and a moved digest `evidence_tampered` at :202–205). The listing's digest is `sha256:` over the file's bytes: `sandbox/src/macos/backend.ts` (`sha` :175–176, the link-free walk's digest :376, `list` :894–913) and `testkit/src/fakes.ts` (`sha` :492, `list` :573–583).
  - **The read refusals:** `sandbox/src/macos/backend.ts` (`readFile`'s absent file and unreachable entry :830–837; `openFile` :194–215); `testkit/src/fakes.ts` (`readFile` :545–553).
  - **`sdk`'s tests:**
    - `composed-run.test.ts` (the start :68–; the unidentified start :157–163); `composed-spend.test.ts` (`enveloped` :42; the warning case :146–167); `composed-egress.test.ts` (the preset set by `over` :69–83; `brokerWorld` with `brokerHop: true` :87–96);
    - `eval-path.test.ts` (:95–218, :220–246, :248–299, :301–335, :337–357) and `eval-support.ts` (`CASES` :55–68; the in-loop test command's script :134–138; the backend :146);
    - `composed-support.ts` (`backend` :203–, its `files` :208–209, each placement seeded :257–267) and `composed-strong.test.ts:132–135` (T94n.8's seeded `files`);
    - `composed-mount.test.ts:268–275`; `composed-placements.test.ts:261–268`;
    - `census.ts` (`shippedCells` :55–66, their digests :62–64; `ORACLES` :101–124; `REGISTERED` :133–182, `lastSurface` :181); `census-world.ts` (`implDigests` :208–212; `configOf` :591);
    - `live-safety.test.ts` (`TESTS` :182–288, T94n.9a's entries :283–287); `census-tools-mutant.test.ts:22`; `sidecar.test.ts:94`.
  - **The real backend:** `tooling/test/sdk-composed-containment.test.mjs` (ADR-345's harness: its host-safety header :14–20; `dist` :76 and its imports :77–79; `real` :217–, its `oracleFiles` :238; T94n.8's strong cases :763–938, with `strongCase` :789–806 and `oracleGroups` :809).
- **`DEFERRALS.md` rows** (each in full, at the tree the worker starts from): D-T80-5, D-T67-3, D-T89a-4, D-T49-4, D-T94n.9-1 and D-T94-1.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, so it takes no pin): the sections for T80, T89a, T94k.1, T94k.2, T94k.3, T94n.3, T94n.8, FIX.1, FIX.2, T94n.8a, T94n.9 and T94n.9a, and "Records".

## In scope — deliverables

1. **The plan's trust binding** (`sdk`'s `src/defaults/`; D-T80-5's last clause; REQ-SEC-342, REQ-SEC-301 and REQ-KRN-216 bound; `plan.md` § 8, item 2).
   - **The resolution.** One internal function (in a new `src/defaults/run-plan.ts`, not exported from `src/index.ts`) resolves a compiled plan for a run's fresh start:
     - **an unidentified plan** (`plan.identified` false) returns `compileDefinition`'s resolution unchanged (ADR-301 decision 1). A component with no digest is never first-party, so `checkPlacement` would refuse it `trust/not_admitted` (`placement.ts:131–140`, :55–62); the start of an unidentified plan does not change;
     - **an identified plan** is resolved by `compose`'s `resolvePlan` (`resolve.ts:534–580`) over the source `compileDefinition` compiled (`CompiledPlan.source`), with a `ResolveContext` holding:
       - `compileDefinition`'s own compile options, the same object it passes to `toPlan` (`assembly.ts:116–120`: `resolveEnvelope`, `production: true` and the run's `credentialChecks`), shared through one internal helper so the two calls cannot drift;
       - `run`, the run's reference;
       - `firstParty`: the host port's digests for the plan's kinds (`implDigests`, `host.ts:264–295`), which are the installed release's packages' own (`ownerOf`, :131, digests only `@heniochos/*` kinds);
       - `admissions`: for each component whose digest is not first-party, the reader's `current(implDigest)` (`AdmissionReader`, `seams.ts:134–137`) over the reader `runTrust` returns (`run-trust.ts:51–100`), keyed by the component's kind, read before `resolvePlan` runs, since it is synchronous.
     - **Its result** is `resolvePlan`'s: a placement trust refuses ends the start with `compose`'s issues and their paths, before the header; otherwise the plan digest is `compileDefinition`'s, and `binding.trust` lists the in-process admission ids, sorted, when any in-process placement relied on an admission (`resolve.ts:571–578`).
   - **The start binds it.** In `buildRun`, a fresh start's resolution (`composed-run.ts:1224–1231`) is this function's result in place of `compiled.value.resolution`, after `runTrust` (:821–831), with T94h's `definitionDigest` set on its binding as now (ADR-311 decision 6). The plan binder (:1231), the kernel and the header's `compose.plan.bound` take it unchanged.
   - **A resume** keeps the compiled resolution, as now. Its header was recorded at the start, the plan binder compares plan digests only, and a resumed run's placements are not revalidated at C0: REQ-KRN-217 is `later-slice` (T22's), and `resolvePlan`'s `resume` is not wired here (§ Out of scope; a REC.2 reading).
   - **A shipped cell's binding is unchanged.** Every component of a shipped cell is an `@heniochos/*` kind whose digest the host reads, so each is first-party, relies on no admission, and `checkPlacement` returns no issue (`placement.ts:131–134`). Its binding equals `toPlan`'s, with no `trust` member, and its digest is unchanged.
   - **It never widens an admission.** `resolvePlan` checks and refuses; it never moves a placement. The context adds no admission: each comes from the reader's `current`, which answers only an active admission whose subject is the component's own installed digest, and `checkPlacement` checks its state, scope and `tcb` (`placement.ts:55–94`).
   - **The stop clauses** (each a stop: the worker stops and returns):
     - `resolvePlan` moves or refuses an identified shipped cell's digest;
     - `compileDefinition`'s compile options cannot reach `resolvePlan` without a `compose` change;
     - an unidentified plan's start changes (`composed-run.test.ts:157–163`);
     - any `compose` or `contracts` change is needed.
2. **The budget notice** (`sdk`'s `src/defaults/run-context.ts`; D-T67-3's notice clause; REQ-KRN-511 bound; `plan.md` § 8, item 3).
   - **The provider.** `budgetNotice` (`context/src/budgets.ts:123–138`), under one fixed id, recorded as the assembly record's notice `provider` (a component instance id by the record's form, `context/src/assemble.ts:607–610`, within the id pattern of `contracts/schemas/assembly-record.1.json:381–384`), joins the plane's config `notices` after the plan's (`run-context.ts:230`) on every run, fresh or resumed.
   - **Its reader** (`BudgetWarnings`, :111) is a projection of the run's last committed `budget.limit.warned` in the lineage `inputOf` read for that request (:371–405), the same lineage its assembly input is folded from. The warning is no transcript source (ADR-234), so the transcript view does not carry it:
     - `event` is that record's reference (`refOf`, :109);
     - `dimension`, `consumed` and `remaining` are read from its body by name, with no conversion (D-T67-3's note of 2026-11-21; ADR-257);
     - with no warning in the lineage, it answers `null`, and the provider renders nothing, so the request's bytes are as before.
   - **The guard** commits the warning at `RUN_WARN_FRACTION`, once per dimension a run (`run-budget.ts:65`; `budget/src/guard.ts:438–480` and :713). A run with two warned dimensions carries the last one's line, keyed `budget-<dimension>-<seq>` by `budgetNotice` (`budgets.ts:133`).
   - **The seam** is `runContextPlane`'s config, inside `sdk`. A `context` or `budget` change is a stop.
3. **The eval path's oracle mapping** (`sdk`'s `src/defaults/eval-path.ts`; D-T89a-4's mapping; ruling 2 for T94n.8, point 3).
   - **The map.** One function in its own internal module, `src/defaults/eval-oracle.ts` (exported from that module for its cases, not from `src/index.ts`), maps a case to `oracleFiles`; `configOf`, nested in `evalPath` (`eval-path.ts:263`), calls it. A call inside `eval-path.ts` cannot be replaced by `vi.mock`, so AC4's mutant needs this module boundary, as `run-plan.ts` gives AC2's:
     - `root` is the subject's workspace root, the `cwd` `configOf` already gives (:275), so the oracle's root is the subject's workspace, as T94n.8's protection view requires (ADR-359);
     - one entry per `tests.files` path, in the record's key order, each `{ path, digest }`, its digest `sha256:` and the lowercase hex of SHA-256 over the file's UTF-8 bytes, the bytes `manifestOf` gives the materialiser (:143–152). The fixture schema bounds `tests.files` to 1 to 16 entries (`dataset.ts:165–171`, :200), inside `ORACLE_FILES_SCHEMA`'s 1 to 64 (`protect.ts:60–61`), so no new refusal is needed.
   - **`configOf`** sets `oracleFiles` from it on the in-loop test command. It sets no `custody`, so the composition declares the run's erasure scope (ADR-359).
   - **The eval world's listing: `backend`'s `files`, seeded** (test support; no `src` change; ruling 3 for T94o, point 5). The protection check lists each entry's parent through the oracle placement's handle and reads each entry's kind and digest (`protect.ts:132–153`, :199–205). T94n.8's fixture backend lists only the in-memory files a placement's fake was seeded with (`composed-support.ts:208–209`, each placement seeded at :257–267; `testkit/src/fakes.ts:573–583`, each digest `sha256:` over the bytes, :492), and T94n.8's strong cases seed them through `backend`'s `files` (`composed-strong.test.ts:132–135`). The eval world's backend seeds none (`eval-support.ts:146`, `backend({ scripts })`), and the materialiser writes the host's disk, so with the mapping alone every eval subject would read `oracle_unprotected` (`protect.ts:199–201`) and `eval-path.test.ts:120` would fail.
     - **The form:** at `eval-support.ts:146`, `backend` takes as `files` the union of `CASES`' `tests.files` (:55–68), the same strings each case declares, so each oracle placement lists its case's protected test with the mapping's digest. A listed test file of the other case is not read: the check reads only the declared entries.
     - **What it leaves unchanged:** no landed eval case reads the fake's files. The in-loop test command's script reads the host's disk (:134–138), and the default verdict ignores what was staged (`passed`, :112); no `evalWorld` caller gives another verdict.
     - **The form not taken:** an opt-in disk listing in `composed-support.ts`, which would add a second fixture listing beside T94n.8's.
   - **What follows** (ADR-359): every eval subject whose definition stops on a validator is strong. Its run admits the oracle's `exec` placement beside the subject's, both behind the forbid over the protected entries, and the validator's command runs on the oracle's placement and mints nothing. The eval path's own forbid layer over the instrument files and outputs (`forbidLayer`, :154–173) is unchanged.
   - **Why the bytes, not the record's form.** `intact` compares each entry's digest with the backend's listing, which hashes the file's bytes. A digest over the case's canonical JSON form would never match, so every eval subject would read `evidence_tampered`.
4. **D-T89a-4's real case** (`tooling/test/`; § Notes, "D-T89a-4's real case").
   - **Its file.** It joins `tooling/test/sdk-composed-containment.test.mjs` (ADR-345), where T94n.8's real strong cases landed (:763–938). No new real file is added.
   - **Its world.** One composed run through the file's `real` (:217–) on the composition's own per-run macOS sandbox, in the file's host-safety form, in `strongCase`'s form (:789–806). Its `setup` writes a fixture-format case's `files` and `tests.files` into the run's workspace host-side, the same UTF-8 strings the case declares, and its test command's `oracleFiles` are deliverable 3's map of that case over the workspace root, imported from the built `sdk` as the file imports its other built modules (`dist`, :76, :77–79) and passed as `real`'s `oracleFiles` (:238). No real case materialises a workspace manifest, so this one does not either.
   - **The good path:** the oracle's command runs on its own placement and finds the protected test, and the run completes `{ required: true, status: "passed" }`.
   - **The byte binding:** with the mapping's digest replaced by `digest(text)` (`contracts`' canonical digest of the record's string form, :77), the attempt reads `evidence_tampered`, the run never completes `passed`, and no command of the oracle's runs (`oracleGroups`, :809).
   - **FIX.1's and FIX.2's forms** (ADR-360, ADR-361) meet this case only through the oracle's listing on the macOS handle, which walks link-free and lists a link by its path and kind alone (`backend.ts:906–913`). The case's protected entries are regular files written host-side under the world root, as T94n.8's strong cases' are, so they list as files with their byte digests. The case writes no case variant, so FIX.1's folding meets nothing of it. They meet nothing else of this ticket: the eval world lists through testkit's fake, and the trust, notice, egress and `model` cases act on no host path through the handle.
   - Without the real backend the case fails at its start, naming what is missing, as its file's cases do (ADR-345 decision 1): never skipped, never passed.
4a. **D-T49-4's egress clause** (`sdk`'s landed binding, its first composed case; the coordinator's addendum 1 to review 1, point 11). The composed run binds authority's egress check to `egress`' `checkEnforceability` over the broker's report (`run-admission.ts:181–184`; `BROKER_ENFORCEMENT`, `egress/src/broker.ts:98–106`), and no landed composed case refuses through it. One composed case, in `composed-egress.test.ts`' world (`brokerWorld`, `brokerHop: true`, :87–96, the preset set through `request.placement.presets` as `over` sets it, :69–83):
   - **the input:** a sealed egress preset whose one `permit` destination matches `protocol: "tcp"` on a loopback host and port, in `tunnel` mode, which the exec placement's policy takes as `preset:<the destination's id>` (`authority/src/compile.ts:280–297`) and the broker cannot hold (`egress/src/enforce.ts:71–72`);
   - **the refusal:** the start is refused before its header with authority's `unenforceable_bound`, the first issue's code (`authority/src/enforce.ts:164–172`; `admit.ts:687–697`, `fromIssues` :289–298), at that rule: nothing recorded on the run's stream, no session created and no command run;
   - **its mutant,** in its own file: `vi.mock` of `@heniochos/egress` whose `checkEnforceability` answers `[]` admits the start, and the case fails. With the binding dropped the start would be refused `backend_dimension_missing` at rule `egress` (`authority/src/enforce.ts:155–162`), which the code assertion also fails.
4b. **The model client's refused request body** (`model`'s `src/client.ts`; D-T94n.9-1, kind F; ADR-362's finding; ruling 3 for T94o, point 7). `model`'s `src` joins this ticket's seams for this one change.
   - **The hang.** With `capture.requestBody: "digest+artifact"`, the attempt stores the prepared body through the content port before its `start` (`client.ts:565–572`). On a refusal it awaits the backend iterator's `return()` (:570). The backend's pending `next()` is the gated fetch, waiting at `await go` (:239) for a release that comes only after `start` (:584), and an async generator's `return()` queues behind its pending `next()`, so neither settles. The composed run stores every request body (`sdk/src/defaults/composed-run.ts:2335`), and its port can refuse `keystore_unavailable` or `content_staging_full` (`ledger/src/content.ts:409`, :426, :433). Nothing is sent, and no record is lost.
   - **The fix.** On a refused body, the attempt aborts its own controller (`ac`, :369, whose signal the gate holds, :512), then releases the gate. The gated fetch, released with its signal aborted, throws the signal's reason (:240–241) before any credential or transport, so no request is sent and the backend's pending `next()` settles. The attempt then ends `error`, `{ class: "unknown", retryable: false }`, with the `request_not_stored` warning, as now (:571), awaiting nothing the gate holds.
   - **The abort is the fix.** The gated fetch resumes from `await go` only in a later microtask and then reads the signal (:239–241), so both calls are made synchronously, abort first and then release, with no `await` between. A release with no abort would resolve the credential and send the request; the case's no-transport assertion holds that. A release made synchronously just before the abort would also send nothing, so no case tells those two orders apart, and none is asked to.
   - **What does not change:** every other path through the gate (the first part before the gate, :542–553; the refused gate, :554–562), every code, the `contracts` types and the records. A stop: the fix needs a new code, a `contracts` change, or a change outside the refused-body path.
   - **Its case** (AC5b), in `model/test/client.test.ts` (which loads `./no-network.js` first, :3), beside the body-store case (:315–333), over `support.ts`' `run`, with `requestBody: "digest+artifact"` and a content port whose `request` answers a refusal (`keystore_unavailable`, as the composed run's port can):
     - the terminal is `error`, class `unknown`, not retryable, with the warning `request_not_stored`;
     - no request reaches the transport (`replay.received` is empty);
     - the stream and the backend's iterator settle within the case's bound, a timer the case races, set under the test's own timeout and cleared on the good path, so the hang fails by name and not by vitest's timeout; the bound is the case's own, not a client deadline.
   - **Its mutant** is the landed await: the case, run on the landed client, fails at its bound. The run ledger and the PR record that run, as a `src` mutant is recorded.
4c. **`evals`' comment** (`evals/src/verifier.ts:414`; FIX.1's review 3, point 3; ruling 3 for T94o, point 8). `evals`' `src` joins this ticket's seams for this one comment.
   - **What it says now:** a read refusal that means no file is there, "testkit's workspace says `not_found`, the macOS backend `entry_unreachable`".
   - **What each code means at T94n.9a's close:** on the macOS backend, after its read decision, an absent file is `not_found` (ADR-360), and a link anywhere in the path, a path through a file, an entry that is not a regular file, or any other failed open is `entry_unreachable` (ADR-361; `sandbox/src/macos/backend.ts:830–837`, `openFile` :194–215). Testkit's workspace answers an absent file `not_found` (`testkit/src/fakes.ts:545–553`).
   - **The comment** states that, in substance: "A read refusal that means no regular file is there to read: `not_found` for an absent file (testkit's workspace and the macOS backend, ADR-360), and the macOS backend's `entry_unreachable` for a link in the path, a path through a file, a non-regular entry or another failed open (ADR-361)." Its words and wrapping are the worker's, within the style guide.
   - **The behaviour stands:** `ABSENT` (:415) keeps both codes, and its use (:520) is unchanged. The comment is on an unexported constant, so `evals`' API report does not move.
5. **The landed assertions** (each with its before and after; the PR body and run ledger list each):
   - **Expected unchanged:**
     - `composed-run.test.ts:69–155` and :157–163: a shipped cell's `compose.plan.bound` names its digest, and an unidentified start completes;
     - every eval-world case, each subject now strong under deliverable 3, its command on the oracle's placement (ADR-359): `eval-path.test.ts:95–218` (each subject's workspace, its `passed` verification at :120 and its subject profile's denial, read on `PLACEMENT`), :220–246, :248–299, :301–335 and :337–357; `composed-mount.test.ts:268–275` (the oracle's placement takes the mount read-only, as every `exec` placement does); and `composed-placements.test.ts:261–268` (the verifier's probed profile);
     - `composed-spend.test.ts:146–167`: its run warns after the fourth of five calls, its last request, so no request carries the notice;
     - every landed composed case whose requests follow no warning: no body changes;
     - the landed cases whose requests follow a warning (`composed-context.test.ts:266–303` and :352–371, `composed-validation-budget.test.ts:37–53`, `composed-lease.test.ts:116–`, `composed-interrupt.test.ts:80–`): none asserts a body the notice line changes, so each passes unchanged;
     - `model`'s landed cases, the body-store case among them (`client.test.ts:315–333`), whose refusal without a port is `content_missing` before the gate.
   - Any landed assertion that changes is a stop, except a comment line naming the eval subject's command placement, which the PR lists.
6. **The census** (T94k.3; ADR-323; ADR-327). The census is active: the notice joins every run's context plane, and the trust resolution every fresh start.
   - **It stays passing, its world and expectations unchanged.**
     - The census cells are identified with the census digest (`census.ts:55–66`, their digests :62–64), and the census world's host gives every kind that digest (`census-world.ts:208–212`), so each start resolves through `resolvePlan` with every component first-party, relies on no admission, and binds as before.
     - No census run reaches a `budget.limit.warned`, so the notice renders nothing, and no oracle reads a request's body (`census.ts:101–124`).
     - No census test command declares `oracleFiles` (`census-world.ts:591`, `configOf({ argv: [CHECK], cwd: ROOT })`), so deliverable 3 does not reach it (ADR-359).
   - **It re-runs** in the `sdk` suite's census cases on each Node line, in the real-tree cases of `tooling/test/composition-census.test.mjs`, and in LV-11's krn-224. Their times are recorded in the run ledger against ADR-327's bounds. A bound that misses is the coordinator's to raise, never a case to weaken.
   - **Two `REGISTERED` entries** (the coordinator's ruling 1 for T94o, point 5; ADR-323's Revisit trigger): in `test/census.ts`, after `entry("lastSurface", "@heniochos/tools"),` (:181), the comment `// The plan's trust binding and the budget notice (ADR-365).`, then `entry("resolvePlan", "@heniochos/compose"),` and `entry("budgetNotice", "@heniochos/context"),`. The registered check is static: an entry with no production call site reads `no-call-site` (`compose/src/census.ts:134`), never a run-time reach, so `budgetNotice`, which no census run renders, passes, and removing either call fails its entry. krn-224 reads two more entries (44); `census-world.ts` and every other census expectation are unchanged.
7. **The rows** (AC8).
   - **D-T80-5** flips DONE at the close under the date rule (its latest note is dated 2026-12-02, and the insert's note `<date>`), on deliverable 1's cases, or takes its met-not-flipped note.
   - **D-T67-3** flips DONE likewise, on deliverable 2's case, or takes its met-not-flipped note.
   - **D-T94n.9-1** flips DONE likewise (its open note is dated 2026-12-09, and the insert's note `<date>`), on deliverable 4b's case (ruling 3 for T94o, point 7).
   - **D-T89a-4** takes a note: its T94 half is met, the eval path's mapping (deliverable 3) and its real case (deliverable 4) included. It stays OPEN for its T100 half.
   - **D-T49-4** takes a note: its egress clause is met (deliverable 4a), with no flip. The coordinator's note before T94o.1's insert names its other clauses' landings (ruling 1 for T94o, point 6), and T94o.1 flips the row (ruling 2 for T94o, point 5(a)).
   - **D-T94-1** takes a note naming this ticket's part, with no flip; the closes are T94o.1's.
   - One REC.2 row opens with § Notes' readings (D-T94o-1 expected).
8. **Versions, host safety and `TESTS`.**
   - **`sdk`** moves 0.17.2 → 0.17.3, a patch with no API report change but its `version` line: `api/package.api.json`'s `version` moves with `package.json`'s, `pnpm api` regenerates it, and a stale one fails the gate (T94n.9's first gate run). The resolution, the reader and the map are internal, and no export of `src/index.ts` changes, so `pnpm semver` sizes none.
   - **`model`** stays at 0.8.0. `pnpm semver` sizes none, since the fix changes no export. A bump would move `WIRE_VERSION`, which `test/wire.test.ts:153–163` holds equal to the package version, and with it `api/wire.api.json`'s `WIRE_VERSION` signature (:66–71) and the wire backend's identity (`src/wire.ts:69–70`, :400), which every call's `start` carries as `adapter` (`client.ts:580`). T94n.8a's `model` fix left it unmoved likewise (ADR-362). No registered code or `contracts` type moves.
   - **`evals`** stays at 0.3.0: the comment is on an unexported constant, and `pnpm semver` sizes none.
   - `compose`, `context`, `verify`, `budget` and `contracts` are unmoved, and `pnpm-lock.yaml` is unmoved. If the gate sizes anything else, the worker stops and returns.
   - **Host safety.** No provider call, and no network beyond each test's own loopback listeners. Per-test temporary roots, `kek-file` custody, fake credentials only, and a child killed only by its own test. A forked sidecar child runs with `execArgv: []` (`sidecar.test.ts:94`). Real `/usr/bin/sandbox-exec` runs only in deliverable 4's case, in a file that already runs it. The `model` case loads `./no-network.js` first, as its file does, and sends nothing.
   - **`TESTS`.** Each new `sdk` test or support file loads `./no-network.js` first; one that connects to the broker's listener loads `./loopback.js` first. Each joins `live-safety.test.ts`' `TESTS` after T94n.9a's last entry (:287), under a comment naming this ticket. The `model` case joins a landed file, so no list changes for it.

## Out of scope

- **T94o.1's** (the second part, by the coordinator's ruling 3 in this insert's START): `packages/sdk/README.md`, its snippet and its docs test; D-T94-1's accounting table and flip; REQ-DX-110's close and its LV-01 leg row; the D-T81-4, D-T82-4, D-T79-6, D-T84-5 and D-T49-4 flips.
- **`plan.md` § 8, item 5's conditional items,** each taken elsewhere: the held-orchestrator case (T94n.9a, ADR-364), the plaintext export's gate (T94n.9, ADR-363), and D-T84-5's ports (T94m.3, ADR-334).
- **A resumed run's revalidation** of its placements (REQ-KRN-217, `later-slice`): `resolvePlan`'s `resume` is not wired, and a resume keeps the compiled resolution. A REC.2 reading.
- **A trust domain** (`binding.trust.domains`): C0 places nothing in a component host, so `resolvePlan` lists none (`resolve.ts:571–578`).
- **D-T89a-4's T100 half:** the benchmark fixture's protected entries and expectations stay T100's. This ticket maps what a case declares and adds no field to `BenchmarkCase`.
- **`ABSENT`'s behaviour** and any other `evals` or `model` change than deliverables 4b and 4c.
- **The live closures:** no LV cell is claimed from these cases. LV-01's G0-01t (T101) runs over the mapping.
- **Earlier parts:** compose's resolution and placement checks, `context`'s notice provider, the guard's warning, strong verification's seams (ADR-359), the handle's forms (ADR-360, ADR-361) and the census's world and oracles stay as landed.

## Acceptance criteria

- [ ] AC1 — The plan's trust binding, called directly (deliverable 1; REQ-SEC-342). The run-plan resolution, over a test plan built with `compileDefinition`'s options whose one third-party component is placed `in-process` and carries its own implementation digest:
  - with that digest's admission active, carrying the `tcb` statement and the run's scope, the result's `binding.trust` is `{ admissions: [<its id>], domains: [] }`, and its plan digest equals `toPlan`'s over the same source;
  - with a second admission id for the same subject in its place, the plan digest is unchanged and `binding.trust` names the new id;
  - with no admission, the result is refused `trust/not_admitted` at the component's `placement` path, and with a revoked one `trust/revoked`;
  - a shipped cell, compiled with the host's digests, resolves to `toPlan`'s binding exactly, with no `trust` member;
  - an unidentified plan returns `compileDefinition`'s resolution itself.

  The mutant that answers `toPlan`'s resolution for an identified plan fails the first bullet. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The start binds it (deliverable 1). On the composed run over the SQLite store:
  - the reference cell's `compose.plan.bound` binding equals the resolution's for its compiled plan, with `definitionDigest`, and holds no `trust` member;
  - with the run-plan module replaced by one that adds a test admission id to an identified plan's binding (`vi.mock`, in its own file), the started run's `compose.plan.bound` lists it, so the start binds the function's result, not `compiled.value.resolution`;
  - the mutant start that passes no `firstParty` is refused `trust/not_admitted` before any header record, so the shipped cell's first-party reading is load-bearing;
  - the unidentified start (`composed-run.test.ts:157–163`) completes unchanged.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The budget notice (deliverable 2; REQ-KRN-511 bound). On a composed run whose envelope bounds two dimensions so that both warn before a later request (`composed-spend.test.ts`' `enveloped` form, :42):
  - no request before the first `budget.limit.warned` carries a budget line;
  - the next request after the second warning carries exactly one line, the last warning's, as `budgetNotice` renders it from that record's `dimension`, `consumed` and `remaining`, keyed by its dimension and its event's `seq`;
  - the mutant reader that takes the first warning in the lineage fails the case, in its own mutant file.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The oracle mapping (deliverable 3). On the eval world (`eval-support.ts`, its backend seeded with the cases' test files), one case's subject:
  - its test command's `oracleFiles` are `{ root: <its workspace root>, entries }`, one entry per `tests.files` path, and each entry's digest equals `sha256:` over the bytes of `<root>/<path>` as materialised, read back from disk, and the protection check finds each entry intact on the oracle placement's listing;
  - its run admits the oracle's `exec` placement beside the subject's (ADR-359), its command runs there, and it completes `{ required: true, status: "passed" }`;
  - the mutant that drops the mapping (`vi.mock` of `../dist/defaults/eval-oracle.js` answering no `oracleFiles`, in its own file, as `census-tools-mutant.test.ts:22` mocks `../dist/defaults/run-tools.js`) fails the case: no `oracleFiles`, no oracle placement admitted, the command on the subject's placement.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — D-T89a-4's real case (deliverable 4), on real `/usr/bin/sandbox-exec`: the mapped config passes, and the canonical-digest mutant reads `evidence_tampered` with no oracle command run; its time on each Node line is recorded in the PR against its file's bounds. *(deterministic · layer: fixture-verified on the real backend)*
- [ ] AC5a — D-T49-4's egress clause (deliverable 4a): the composed start whose preset holds a raw-TCP destination is refused `unenforceable_bound` before its header, at rule `preset:<the destination's id>`, with nothing recorded, no session created and no command run; the mutant whose `checkEnforceability` answers `[]` admits it and fails the case. *(deterministic · layer: fixture-verified)*
- [ ] AC5b — The model client's refused body (deliverable 4b): over a content port that refuses the body, the terminal is `error` (`unknown`, not retryable) with the `request_not_stored` warning, no request reaches the transport, and the stream and the backend's iterator settle within the case's bound; the landed await, run as its mutant, fails at the bound, and the run ledger and PR record it. *(deterministic · layer: fixture-verified)*
- [ ] AC5c — `evals`' comment (deliverable 4c): the comment states each code's meaning on each backend as deliverable 4c gives it; `ABSENT`'s codes and its use are unchanged, and `evals` is unmoved. The PR quotes the comment before and after. *(agentic · layer: engineered)*
- [ ] AC6 — The landed assertions (deliverable 5): each named one passes unchanged, and the run ledger and PR body list each; any change but the comment line deliverable 5 allows is a stop. *(agentic · layer: engineered)*
- [ ] AC7 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `pnpm test:tooling` with it, deliverable 4's real case among the tooling cases;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` passed;
  - `pnpm api` drift and semver: `sdk` 0.17.3, a patch whose API report moves only its `version` line; `model` (0.8.0) and `evals` (0.3.0) unmoved, `pnpm semver` sizing none for each; every other package unmoved, and `pnpm-lock.yaml` unmoved, as `pnpm api` and `pnpm semver` confirm from T94n.9a's close before the gate. If the gate sizes anything else, the worker stops and returns;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - the composition census passes with deliverable 6's two `REGISTERED` entries, every other entry and expectation unchanged, and its runs' times recorded;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The rows (deliverable 7): D-T80-5, D-T67-3 and D-T94n.9-1 each flipped DONE under the date rule or carrying its met-not-flipped note; D-T89a-4 noted, OPEN for T100; D-T49-4 noted for its egress clause, no flip; D-T94-1 noted, no flip; one REC.2 row opened (D-T94o-1 expected). *(agentic · layer: engineered)*
- [ ] AC9 — ADR owned: one (ADR-365; T94n.9a took ADR-364). It records the resolution and where it binds, the forms rejected, the notice's reader, the map and its digest form, the eval world's seeded listing, the real case, the egress case, the model client's fix with its order and `model`'s version, `evals`' comment, the census's re-run with its two entries under ADR-323's Revisit trigger, the versions, and the readings for REC.2. It names its consumers. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the plan's trust binding on a fresh start, the budget notice on every run's context plane, and the eval path's mapping of a case's protected tests into strong verification, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and T94o.1 closes it. The `model` fix and `evals`' comment are row fixes (D-T94n.9-1; FIX.1's review), stamping no id.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the composition uses public exports only, through row 52's edges. `compose` owns the resolution and the placement check, `context` the notice provider, `budget` the warning, `verify` the protection check, `evals` the case format and the verifier's reads, and `model` the attempt and its gate; `sdk` binds them.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **An in-process admission is listed beside the plan digest, never widened:** AC1, with the `toPlan` mutant; AC2's seam case and its no-`firstParty` mutant. A shipped cell's binding is unchanged (AC1, AC2).
  - **The model hears the run's last budget warning:** AC3, with the first-warning mutant.
  - **Each `oracleFiles` entry's digest binds the file's bytes:** AC4's read-back of each digest, with the dropped-mapping mutant; AC5's canonical-digest mutant on the real backend.
  - **An egress rule the broker cannot hold refuses the start:** AC5a, with the no-issue mutant.
  - **A refused request body sends nothing, and the attempt settles:** AC5b, with the landed await as its mutant.
  - **No public input reaches a test seam:** the run-plan function, the notice's reader and the map are internal, and no test-only member or option is added to any exported `src` type.
- **one ledger identity:** `compose.plan.bound` is the run's header record on its own stream, over one SQLite store per scope;
- **secrets:** fake credentials only, and no key, secret or credential in a body or a log;
- **live-first acceptance:** no LV cell is claimed from these cases (T101, T121);
- **reserved strings:** the kinds, schema ids and refusal codes exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (`notes.md`, at the insert's directory, gives the evidence):
  1. **The resolution resolves only an identified plan, at a fresh start.** ADR-301 decision 1 stands. A resume keeps the compiled resolution, since its header is recorded and C0 does not revalidate placements on resume.
     - **Forms rejected:**
       - resolving every plan through `resolvePlan`: an unidentified plan's components have no digest, so they would be refused `trust/not_admitted`, and its start would change (the stop clause);
       - wiring `resume: true` on a resume: no composed resume can hold an admitted in-process component at C0 (the composed run assembles only the parts' own kinds, `assembly.ts:217–233`), so the wiring would have no case that fails without it;
       - a `ComposedRunRequest` member carrying admissions by kind: it would size `sdk` `signature-changed`, and the reader already holds them.
  2. **`firstParty` is the host's own digests.** The host digests only `@heniochos/*` kinds' packages, over their installed `dist/`, so those digests are the installed release's artifacts, which `ResolveContext.firstParty` names. A component of any other kind gets no digest from the host and leaves its plan unidentified.
  3. **The notice reads the lineage the request is assembled from,** so the notice and the request are one view, and the same records render the same bytes on replay (`budgets.ts:119–122`). A resumed run's first request carries a pre-stop warning's line.
  4. **The map hashes bytes.** `intact` lists the files and compares raw-byte digests; the mapping's digest is the one the listing gives, so a good subject passes and a tampered file does not. The eval world's seeded files are the listing T94n.8's fixture backend already gives.
  5. **A refused body aborts, then releases.** The gate's own abort check (`client.ts:240–241`) is the only path that releases without sending, so the fix reuses it and adds no refusal code. The abort is what stops the request; both calls are synchronous, with no `await` between them.
- **D-T89a-4's real case.** The row's note of 2026-12-02 gives T94o its T94 half "with its case on real `sandbox-exec`". T94n.8's close took that half, with its real cases on hand-declared `oracleFiles` (ADR-359), and left the eval path's mapping open. So this ticket's real case is the mapping's: the mapped digests checked against the real backend's own listing. The coordinator's ruling 1 for T94o, point 3, keeps it here as the mapping's real case and the planned cut: if the whole passes about 1,750 at 2.8 times, the coordinator may take it, with T100 as its owner (ruling 3 for T94o, point 9); the worker never takes it.
- **ADR owned:** one (AC9; ADR-365, after T94n.9a's ADR-364). Its consumers:
  - T94o.1, whose docs page describes it, and whose closes count its part;
  - T95, whose flows start runs whose headers carry the binding and whose requests may carry the notice;
  - T100, whose benchmark fixture's cases reach strong verification through the mapping;
  - T101 and T121, whose LV-01 legs (G0-01t among them) run eval subjects strong;
  - REC.2, for the readings marked in it.
- **Shared decisions consumed:** SD-001 and SD-004 (T1); SD-146, SD-147 and SD-148 (T2); SD-050 and SD-051 (compose's resolution and placement, T22); SD-160 (the fixture format, T91); SD-164 (T94, its surface half; T94b, its assembly half).
- **Kit:** no part's kit changes.
- **The security cases** (START; each a case that fails without its check): AC1 to AC5b, with the mutants they name.
- **The readings for this ticket's REC.2 row** (D-T94o-1 expected, opened at the close):
  1. **A resume does not revalidate its placements** (REQ-KRN-217, `later-slice`): a revoked admission would still serve a resumed run's in-process component, which no composed run can hold at C0.
  2. **`firstParty` is the host's digests of the plan's own kinds,** not a list an installed release publishes; a release manifest would replace it.
  3. **A component whose kind is not `@heniochos/*` leaves its plan unidentified,** so its placement is never checked against trust at C0 (ADR-301 decision 1).
  4. **The notice names only the last warning,** so a run warned on two dimensions tells the model about one.
  5. **Every eval subject is strong once its definition stops on a validator,** and its test command mints nothing (ADR-359), so a case whose tests need a credentialed route cannot pass.
  6. Each other point its ADR marks.
- **The requirement index** (form A, as T94a to T94n.9a use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists the id, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp:**
  - REQ-SEC-342 (T80's), REQ-SEC-301 and REQ-KRN-216 (T22's);
  - REQ-KRN-511 (T67's);
  - REQ-SCOPE-301 (T26's), by the census's two entries (ruling 1 for T94o, point 5).

  Each landed at its own layer, and its legs are its own rows. The PR names each binding.
- **Ruled:**
  - **By ruling 2 for the T94n split, with `plan-r2.md`:** this unit, its items and its packages.
  - **By the coordinator's ruling 5 for T94k.1 and ruling 1 for T94k.2:** the trust binding and the notice, to T94o.
  - **By ruling 2 for T94n.8, point 3:** the mapping, to T94o.
  - **By this insert's START:** the split (ruling 3), the prices (ruling 2), the census's points (ruling 4), and a `compose` change as a stop.
  - **By the coordinator's ruling 1 for T94o:** no relief move (point 2); the real case, the mapping's, as the planned cut (point 3); the patch (point 4); the census's two entries (point 5); D-T49-4's other clauses, the coordinator's note (point 6).
  - **By the coordinator's addendum 1 to review 1, point 11:** D-T49-4's egress clause (deliverable 4a).
  - **By ruling 2 for T94o:** review 1 applied, and D-T49-4's flip to T94o.1 (point 5(a)).
  - **By ruling 3 for T94o:** the re-anchor at T94n.9a's close and ADR-365 (points 2 to 4); the eval world's listing form (point 5); the model client's hang (point 7); `evals`' comment (point 8); the re-price (point 9).
- **Points left to the worker, each recorded in the ADR:**
  - the run-plan function's, the notice id's and the map's names;
  - the shared compile-options helper's form;
  - the new test files' names, and whether AC4 joins `eval-path.test.ts` or a file of its own;
  - how AC4 reads the subject's config (a wrap of the eval world's `ask`, for instance);
  - the mutants' forms (each in its own file where `vi.mock` needs one, as the landed `*-mutant.test.ts` files do);
  - the envelope bounds AC3 uses;
  - the `model` fix's statements within its order, and AC5b's bound.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, which the drafter re-read at T94n.9a's close (2e20d254);
  - every name against its landed ADR (`compileDefinition`, `resolvePlan`, `runTrust`, `budgetNotice`, `configOf`, `manifestOf`, `strongCase`, T94n.8's placement and protection names);
  - spec :1299, :1300, :1326, :2631, :2733, :4472 and :4795.
- **Hints from earlier gates** (not requirements):
  - **Exported names.** A member removed from, or added to, an exported interface sizes `signature-changed`, even an optional one (chain notes, T94d). `DefinitionCompileOptions` is exported (`sdk/api/index.api.json`), so the shared helper reads its members and adds none.
  - **Versions.** A version bump moves the package's API report `version` line, which `pnpm api` regenerates (chain notes, T94n.9).
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp`. Give every validator run `--json` into scratch.
  - **Disk.** A final gate wants at least about 12 GiB free (chain notes, T61).
  - **Watched gates:** the composition census (every fresh start now resolves through `resolvePlan`); krn-221; the real-backend cases' bounds (ADR-345); `model`'s suite.
  - **Wall-clock bounds.** A bound that misses only under swap is the coordinator's to raise; one that mirrors a product deadline goes to the operator. The worker stops and returns on either.
- **Size** (code at the earlier prices, 2.1 times and 2.8 times, as ruling 2 in this insert's START prices code; a part's case about 40 lines and a mutant file about 15; `notes.md` § 7 gives the size by file).

  | deliverable | earlier prices | at 2.1 times | at 2.8 times |
  |---|---|---|---|
  | 1, the trust binding: `run-plan.ts` 32, the shared options 5, the start's wiring 8; AC1 45, AC2 25, the seam's mutant file 25 | about 140 | about 294 | about 392 |
  | 2, the notice: the reader and its binding 25; AC3 50, its mutant file 15 | about 90 | about 189 | about 252 |
  | 3, the mapping: the map and `configOf` 14, the eval world's seeded files 4; AC4 31, its mutant 15 | about 64 | about 134 | about 179 |
  | 4, D-T89a-4's real case 55, its mutant 15 | about 70 | about 147 | about 196 |
  | 4a, D-T49-4's egress clause: the composed case 30, its mutant file 15 | about 45 | about 95 | about 126 |
  | 4b, the model client's fix 8, its case 40 (its mutant the landed await, run and recorded, no committed lines) | about 48 | about 101 | about 134 |
  | 4c, `evals`' comment | about 1 | about 2 | about 3 |
  | 5, the landed assertions' comment lines | about 8 | about 17 | about 22 |
  | 6, the census's two `REGISTERED` entries | about 3 | about 6 | about 8 |
  | 8, the version 1, the `TESTS` entries 6 | about 7 | about 15 | about 20 |
  | **T94o** | **about 476** | **about 1,000** | **about 1,332** |

  The middle figure, code at 2.8 times, is about 1,332 against the read budget of about 1,750.
- **The worker's checkpoint.**
  - **What comes first:** the two bindings the census sees, deliverables 1 and 2 with their cases and mutants, and deliverable 6's two entries: about 233 at the earlier prices, about 652 at 2.8 times. It is green alone, the census re-run with it. Then the worker measures.
  - **The rest** is about 243 at the earlier prices: the mapping with the eval world's seeded files 64, the real case 70, the egress case 45, the model client's fix and case 48, the comment 1, and the shared lines 15.
  - **The stop-past figure.** If the count is above about 857 (1,750 × 652 / 1,332), the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown.
  - **The planned cut,** taken only if the whole passes about 1,750 at 2.8 times (ruling 3 for T94o, point 9): D-T89a-4's real case (deliverable 4; about 196 at 2.8 times), whose fixture half AC4 already holds, with T100 as its owner. The coordinator takes it; the worker never does.
- **Why this is an insert.**
  - **T94's plan check** sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750). The coordinator accepted the eight-way cut it proposed (T94 ruling 1), and its later rulings cut the run plane into the inserts T94c to T94n.9a.
  - **T94k.1's and T94k.2's reviews** cut the trust binding and the notice to T94o (cut 5 and cut 1). The T94n split's second plan (`plan-r2.md`) gave T94o the docs page, both bindings and the closes, and ruling 2 for T94n.8 added the mapping. T94n.9's insert opened D-T94n.9-1 for T94o, and ruling 3 for T94o added `evals`' comment.
  - **Priced at this insert's rates,** the unit's middle figure was about 2,630 (the code at 2.8 times about 1,680, the page's prose at 2.1 times about 945), past the read budget, so the coordinator's ruling 3 in this insert's START split it: this ticket, the code, and T94o.1, the page and the closes.
  - **Reviews.** Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
