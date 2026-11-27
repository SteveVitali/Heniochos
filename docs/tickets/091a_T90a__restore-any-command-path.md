# T90a — Restore K1's `any`: the C0 strategies' command path

- **Sequence:** 91a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T88, T90
- **Run:** `implement-spec spec=docs/tickets/091a_T90a__restore-any-command-path.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 700 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,225, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is not a split. It is the operator's fix for D-T88-5, the C0 strategies' command path. On 2026-11-27 the operator answered the coordinator's question on it with "Restore K1's `any` (Recommended)". The answer is addendum 17 (item 24) of the gitignored record `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, recorded 2026-11-27T19:11:25Z. The chosen option, as that addendum records it, is a small run-time insert before T93:
- `any` added to the strategy tools vocabulary in `contracts`, additively, with `non-exec` kept and deprecated;
- the kernel offering the command handle to an `any` strategy only when the run's placement is admitted with sandbox enforcement, and otherwise refusing its first exec call `refused/enforcement_unavailable` (K1:375);
- `tool-loop` and `verify-retry` declaring `any`;
- one ADR amending ADR-221 and ADR-284.

**The defect.**
- K1 declares a strategy's tools requirement as `none`, `any` or `exec`. Only `exec` triggers the sandbox enforcement probe at admission (K1:509), and `tool-loop` declares `any` (K1:550). Under `any`, with no sandbox, "the first exec directive is refused" (K1:375).
- T13 spelled `any` as `non-exec` (`packages/contracts/src/sources/strategy.ts:98`), because a T11 test refuses the word `any` in the generated types (ADR-071:18; `packages/contracts/test/authority.test.ts:583–586`).
- The kernel gives a permit's `ExecHandle` only to a strategy that declares `exec` (ADR-221:37; `packages/kernel/src/kernel.ts:709`, :1711–1713).
- So T88's `toolLoop` and `verifyRetry`, which declare `non-exec` (ADR-284:21), can never run a command (ADR-284:51), and T93's default coding definition has no command path.

**This ticket:**
- adds `any` to `StrategyDeclaration.requires.tools`, keeps `non-exec` and deprecates it through T2's deprecation record;
- converts the T11 guard, so that it refuses an `any` type and admits the string literal `"any"`;
- gives the kernel its rule for `any`, at run start and at resume;
- has `toolLoop` and `verifyRetry` declare `any`;
- shows `verifyRetry` around `toolLoop` running a command through the permit's handle in `tooling/test/`;
- writes one ADR;
- closes D-T88-5.

Every line cited below is at 44fcfa0, T90's close and this ticket's base. T90 landed `createKernelFromAssembly(binding, assembly, deps)` in `packages/kernel/src/assembly.ts`, whose `AssemblyDeps` add `definition`, `producers` and `opened(writer)` to `KernelDeps` and pass `completion` through. It also landed the part binders, the kernel's census and docs-page section, and `world`'s `build` option in `tooling/test/kernel-run.mjs` (ADR-287).
- T90 changed no line of `kernel.ts`, `wiring.ts`, `admission.ts`, `table.ts`, `resume.ts` or `methods.ts`, none of the kernel's earlier tests, and nothing in `contracts` (still 0.32.6) or `strategies`. So the lines cited from those files read the same at 4c7c831 and 44fcfa0.
- T90's acceptance fixtures, its D3 and D4, moved to T90b at row 91b (ADR-287; D-T90-2). T90b builds them over this ticket's `any` strategies through deliverable 6's helper. T90 wrote no `exec` strategy (`docs/build/pr/T90.md:33`).
- The worker re-confirms every cite at its own start.

## Load (read these — do not re-read others)

- **The operator's answer.** Addendum 17 of `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt` (gitignored, in the main checkout): grep for `ADDENDUM 17` and read that line and the one after it. Read nothing else of that file.
- **K1** (`docs/design/K1_loop_control_envelope.md`):
  - §3.3, the admission step (K1:350–357) and the loop (K1:358–366);
  - §3.4 item 3 (K1:375);
  - §4.3, `StrategyRequirements` (K1:507–515);
  - §4.4, the family table's `tool-loop` and `verify-retry` rows (K1:550–551);
  - §4.9 and §4.10 (K1:625–638);
  - §6.1, `RefusalReason` (K1:987–993), and §6.3 rows 13, 20–26 and 40 (K1:1022, :1029–1035, :1049).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin), for the boundary only. This ticket stamps none of them (Notes):
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-KRN-126](../2_canonical_spec.md#req-req-krn-126), [REQ-KRN-131](../2_canonical_spec.md#req-req-krn-131);
  - [§9.5](../2_canonical_spec.md#s9-5): [REQ-KRN-107](../2_canonical_spec.md#req-req-krn-107), [REQ-KRN-110](../2_canonical_spec.md#req-req-krn-110), [REQ-KRN-111](../2_canonical_spec.md#req-req-krn-111);
  - [REQ-SEC-110](../2_canonical_spec.md#req-req-sec-110) (the probe) and [REQ-POS-209](../2_canonical_spec.md#req-req-pos-209) (full or partial enforcement per execution).
- **ADRs:**
  - ADR-071, its strategies bullet (:18): `non-exec` for `any`, and why;
  - ADR-221, decision 1's command-requiring bullet (:24), decision 2's permit bullet (:37), decision 6 (the materialise hook before the first command or file call), and its T94 bindings (:58–62);
  - ADR-284, decision 2's last bullet (:21), decision 7 (selection, exact version), decision 9 (the kit), its command-path consequence (:51), its REC.2 list (:61), its rejected alternative (:69) and its revisit trigger (:73);
  - ADR-019 and ADR-042: the deprecation record, its registry and its lint; ADR-020 for the code grammar (`identifiers.ts:27`);
  - ADR-040 and ADR-052: the classifier and the 0.x compatibility unit;
  - ADR-062: the generated types print union members sorted;
  - ADR-282 decision 6: the test command in an unsandboxed placement runs nothing, not-run `sandbox_unavailable`;
  - ADR-287: `createKernelFromAssembly` and `AssemblyDeps` (decision 1), and what T90b builds on (Consequences).
- **Code** (re-confirm at build time):
  - `contracts`, `packages/contracts/`:
    - `src/sources/strategy.ts`: `StrategyDeclarationSchema` and its `requires` (:83–107);
    - `src/harness/vocabulary.ts`, where the Harness plane's closed vocabularies are spelled once and read by the sources (:1–5), and `src/harness/index.ts`;
    - `src/generated/types.ts:8021–8038` (`StrategyDeclaration`), `schemas/control-strategy.1.json:147–162`, `api/harness.api.json:1324–1343` and `api/package.api.json:4614–4618` (the vocabulary entry). All are generated; never edit them by hand;
    - `test/authority.test.ts:582–587`, the T11 guard;
    - `test/control.test.ts:211–235`, the strategy contract's test;
    - `src/diagnostics.ts` (`DeprecationCode`, `emitDeprecation`), `src/identifiers.ts:26–27`, `api/deprecations.json` (empty at 44fcfa0);
    - the version touch points: `package.json:3` (0.32.6), `CONTRACTS_MAJOR` at `src/factory.ts:89` with its doc comment, and `test/fixtures/reference-part.ts:81`.
  - `tooling/api/deprecations.mjs` (the collector reads a JSDoc tag on a named declaration, :88–117; the lint, :140–175) and `tooling/api/semver.mjs` (`classify`, :111–200).
  - `kernel`, `packages/kernel/src/`:
    - `kernel.ts`: the header comment's authority and sandbox bullet (:19–24); `requiresExec` (:709); `admission()` (:738–790), whose probe judgement is `requiresExec`-only (:776); `drive`'s requirement check (:839–845) and admission call (:948–954); `loop` (:1042–); `effect()` (:1630–1677), with the proposal's run check (:1648) before the decision (:1651); `execute()` and the permit's handle (:1684–1716, :1710–1713); `completionGate` (:1924–1932); `resumeRun` (:2577–2690); `Control` (:622) and `Resuming` (:642); the stop helpers `ended` and `ending` (:687–697);
    - `wiring.ts`: its header (:6–9); `Proposal` (:76–84); `Permit` and its doc (:85–97); `AdmissionAnswer` (:120–132); `probeIssue` (:161–178); `permitExec` (:201–268);
    - `admission.ts`: `unmetRequirement` (:124–156);
    - `table.ts`: `sandbox.probe_none` (:99), row 25's outcome;
    - `resume.ts`: `ResumeBinding` (:71–81);
    - `methods.ts:40` and :249: the header reader takes the first of `ledger.run.started` and `ledger.run.refused`;
    - `assembly.ts`: `AssemblyDeps` (:23–30) and `createKernelFromAssembly` (:61–105).
  - The kernel's tests, `packages/kernel/test/`: `wiring.test.ts` (`execStrategy` :78, `sandboxStandIn` :81–96, `commanding` :98–107, `admitting` :108–128, the admission cases :144–233, "offers no exec path…" :551–572, and the `AdmissionAnswer` key assertion :568–570); `admission.test.ts:40–86`; `resume.test.ts` with `resume-support.ts`; `support.ts` (`plane` :718–750, `READ` :638–641, `strategy` :797).
  - `strategies`, `packages/strategies/`: `src/tool-loop.ts:40–47`; `src/verify-retry.ts:90`; `test/strategies.test.ts:214–233`; `test/docs.test.ts`; `README.md:9–19` and its claims table (:127–137).
  - `tooling/test/`:
    - T87a's `kernel-run.mjs`: `world` (:152–212), with T90's `build` option (:157) and each run's env (:196–203), whose decision point permits nothing (:200); `completion` (:289–351);
    - T88's `strategies-kernel.test.mjs` (:19–35);
    - T90's `binders.test.mjs`: `assembled` (:111–149), a plan through `compose`'s `toPlan`, `createPlanBinder` and `assemble`; and `kernelFrom` (:152–170), `createKernelFromAssembly` with verify's gate, `producers` and `opened`. These are the form deliverable 6's helper follows.
  - For the boundary: `packages/tools/src/coding.ts:1–7` (every built-in file and command tool runs through the call's `ExecHandle`); `contracts/src/authority/vocabulary.ts:9–26` (`CAPABILITY_KINDS`); `contracts/src/sources/compute.ts:378–426` (`ProbeReport`, levels `full`, `partial`, `none`); `packages/sandbox/src/sandbox.ts:115–129` (`SandboxAdmission`, with its `probe`); `packages/authority/src/admit.ts:310` (the grants body holds only the probe's digest); `packages/authority/src/admit.ts:485–505` and `enforce.ts:105–131` (authority's enforceability check refuses a placement whose probe does not enforce every dimension, `backend_dimension_missing`, whatever the strategy); `packages/effects/src/resume.ts:632–636` (a refusal terminal after the run started).
- **`DEFERRALS.md` rows:** D-T88-5 (closed here); for the boundary, D-T64a-1, D-T64a-3 (HOST-03a, the `exec` refusal at admission), D-T87a-6 and D-T90-2 (T90b's items).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): "Contracts and schemas" and "Checks every ticket must pass", and the sections for T2, T11 (the `any` guard), T13, T51, T61, T64, T64a, T87a, T88 and T90.
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`: this insert's line, and the T65a line (the 1.75 reading and the style gate).
- **The style guide:** `docs/contributing/style.md` (AC10).
- **Earlier tickets:** T2 (SD-152: the deprecation emitter); T6 (SD-155, SD-156: the classifier, the deprecation registry and lint); T11 (the generation guard); T13 (SD-042: `ControlStrategy` and `StrategyDeclaration`); T64 (SD-128: admission); T64a (ADR-221); T78 (the resume seam); T87 and T87a (SD-140; the completion gate; ADR-282, ADR-283); T88 (ADR-284); T90 (SD-145; ADR-287: the binder and `AssemblyDeps`).

## In scope — deliverables

1. **The vocabulary** (`contracts`; K1:509; ADR-071 amended).
   - **The values.** `StrategyDeclaration.requires.tools` takes `any`, beside `none`, `non-exec` and `exec`.
     - The values are spelled once, in `src/harness/vocabulary.ts`, as an exported constant (expected `STRATEGY_TOOLS`). `strategy.ts:98` reads it through `literals`, as the other Harness vocabularies are read.
     - The source order appends `any`: `["none", "non-exec", "exec", "any"]`. So the committed schema's `anyOf` keeps its three members at their positions and gains one.
     - The generated type prints the union sorted (ADR-062), `"any" | "exec" | "non-exec" | "none"`, whatever the source order.
     - `control-strategy@1` keeps its id: an added value is a minor of the schema (U1 V5).
   - **`non-exec` is kept and deprecated.** Every declaration that names it stays valid, and the kernel keeps its behaviour exactly (deliverable 3). The deprecation is T2's record: a JSDoc tag with the four fields, `since <the contracts version this ticket sets> removal <YYYY-MM-DD> use "any" code HENIOCHOS_DEP_0001`.
     - The collector reads a tag only on a named declaration (`deprecations.mjs:96–113`), and a union member has none. So the tag sits on an exported `contracts` declaration in `./harness` that names the deprecated value (expected a constant beside `STRATEGY_TOOLS`). The ADR records the form, since this is the build's first deprecation.
     - The code is `HENIOCHOS_DEP_0001`, the first code outside ADR-019's test-only fixture codes (9001–9003 and 9999).
     - **The removal date** is at least twelve months after the run's `date -u +%F`. While no release date is recorded in `api/policy.json`, `deprecation-window-short` is measured from today (ADR-042), so this keeps the lint clear for at least six months. The ADR records the date, and that it moves if the release slips.
     - A deprecated value is listed and linted like a deprecated type, and emits nothing (ADR-042's rule for types). The ADR records this for REC.2.
     - `pnpm api` regenerates `packages/contracts/api/deprecations.json` with the one entry. `dx-163.deprecations` passes.
   - **No consumer needs a new case.** At 44fcfa0 nothing switches over the union or maps it exhaustively. Its readers compare values: `admission.ts:152` and :155, and `kernel.ts:709`. The kernel's `any` branch is deliverable 3's. The worker re-greps at its start, `tooling/`, `examples/` and T90's additions included.
   - **Generated files and reports.** Regenerate with `pnpm schemas` and `pnpm api`. `registry:check` and `schemas:check` show no other drift. The two vocabularies are not registered domains, and no kind body reads `requires` (deliverable 5), so `tooling/registry/` and `kind-fields.json` do not change.
2. **The T11 guard, converted** (`packages/contracts/test/authority.test.ts:582–587`).
   - Today it refuses `/elided|\bany\b/` anywhere in `src/generated/types.ts`, so the literal `"any"` fails it. The invariant it states is "no generated type holds an elided placeholder or an any", the checker's `/*elided*/ any` (chain notes, T11; ADR-062).
   - The converted guard refuses the TypeScript `any` type, the `any` keyword as a type, and any `elided` text, and admits `any` inside a string literal. Reading the file with the TypeScript compiler API for `AnyKeyword` nodes is expected; a string-literal-blind pattern is acceptable if its mutants hold.
   - Mutants over a temporary copy each fail the guard: a seeded `/*elided*/ any`, a bare `any` member type, and `readonly x: any[]`. The real tree with `"any"` in it passes.
   - The conversion lands in its own commit, before the vocabulary commit, and the run ledger records both (BM-TEST-01).
3. **The kernel's rule at run start** (ADR-221 decisions 1 and 2, amended; K1:375, :509; K1 §6.3 rows 20, 23–25).
   - **Admission is unchanged for `any`.**
     - `unmetRequirement` (`admission.ts:130–156`) already reads `any` as it reads `non-exec`: the bound tools plane and decision inputs are required, or the run is refused `refused/unsupported_requirement`. No `ExecHandle` is required.
     - There is no up-front probe refusal. Only `exec` is refused at admission on a missing probe or one at `none` (ADR-221:24), unchanged.
     - The admission seam is called once per run, as for every strategy. Its refusals, its failure and the grants' bounds end the header exactly as today.
   - **The enforcement judgement.**
     - For a strategy declaring `any`, the kernel judges the admission seam's answer by the rule ADR-221:24 applies to `exec`. The run is admitted with enforcement when the seam answered `admitted` with at least one probe report and none at level `none`, which is `probeIssue(probes)` returning nothing (`wiring.ts:162–178`). `partial` counts, as it does for `exec`.
     - With no admission seam bound, the run is not admitted with enforcement, because enforcement cannot be established. Nor is it with no `env.exec` bound: there is no handle to offer.
     - The judgement is made once, before the header commits, and held for the drive. The header records nothing new: no kind, no body member. `AdmissionAnswer`'s keys stay `kind`, `probes` and `grantsBound` (`wiring.test.ts:568–570`).
   - **The handle.** A permitted call's `Permit.exec` (`kernel.ts:1710–1713`) carries the run's `ExecHandle`, through `permitExec` unchanged, in two cases: the strategy declares `exec`, as today, or it declares `any` and the run was admitted with enforcement. `non-exec` and `none` are offered no handle, as today.
   - **The first exec call.** For a strategy declaring `any` in a run not admitted with enforcement, the first call on the command path ends the run `refused/enforcement_unavailable`, by `sandbox`, cause `infrastructure`. That is K1 row 25's outcome, through the handling table's existing `sandbox.probe_none` row (`table.ts:99`); no fact class or row is added.
     - **The command path.** A call is on it when its proposal names a `command` (`Proposal.command`, `wiring.ts:77–84`; ADR-221 decision 2's "exec call"), or its proposed effect requires a capability of kind `exec`, `fs.read` or `fs.write`. Those are the kinds whose C0 built-ins run through `ExecHandle` (`packages/tools/src/coding.ts:1–7`; ADR-221 decision 6, "before the placement's first command (or file call)"). That is the `ExecHandle`'s path, its file calls included (ruling 0, point 2): an unenforced `any` run is offered no handle, as `non-exec` is today, so the first call that needs it is refused and one that needs none is unchanged. The ADR records the reading for REC.2.
     - **Where the check runs.** In `effect()`, after the plane's proposal and its run check (`kernel.ts:1644–1650`), and before the decision (:1651). So the call is never decided, no intent is committed, and no command or file call reaches any handle; `env.exec`, if bound, is never called. That one check covers every permitted call: `execute()` (:1684) is reached only from `effect()` (:1677) and from the approval wait (:1847–1848), which `dispatch` enters only with the ask `effect()` returns after the check (:1909–1913), and a resumed run with a pending approval stays suspended (:2668–2673). So `execute()` gets no second check, which no test could show.
     - **The record.** The kernel closes the turn and commits the one terminal through its existing stop path (`ending`). The outcome lands on `ledger.run.refused` after `ledger.run.started`. That order already occurs (`packages/effects/src/resume.ts:632–636`), and the engine's header reader takes the first header end (`methods.ts:40`, :249). The exit's `Refusal` has code `enforcement_unavailable`. `ending` sets none, and `close()` drops `Stop.exit.refusal` today (:562, :2397–2409), so the kernel throws row 25's outcome with that refusal, and `close()` passes a stop's refusal to its `ended` exit; no other stop sets one. The ADR states its path and message.
     - A call off the command path (a `pure` tool, or one whose requirements name none of the three kinds) is decided and run as today, with no handle. So the refusal is at the first exec call, not the first call.
     - **Why a terminal.** The chosen option names `refused/enforcement_unavailable`, a terminal outcome with a cause (K1 §6.1, :970, :992). K1:375 says the first exec directive is refused: never a silent unsandboxed run (Q-41). A typed tool result (row 24) would let the run go on without its command path. The ADR records the reading for REC.2.
   - **Nothing else changes in the kernel:**
     - `exec`'s rule (ADR-221:24, :37);
     - the mode filter, and the weaker-mode refusal (ADR-221 decision 5), except that in an `any` run not admitted with enforcement a call on the command path that also needs `sandbox.weaken` ends the run at the check, before it is decided (:1651, :1654), which the ADR records for REC.2;
     - the effect-gate rule (`kernel.ts:1690–1706`), sandbox time and the materialise hook;
     - the completion gate's seams (`kernel.ts:1924–1932`, T87a), which hand the gate the raw `env.exec` whatever the strategy declares. Under an unenforced `any` run that is outside the operator's option, and `verify`'s test command already refuses an unsandboxed placement (`sandbox_unavailable`, ADR-282 decision 6). So it is out of scope, and the ADR records it for REC.2 (coordinator ruling 1 for T90a);
     - every fact class and handling row.
4. **The kernel's rule at resume** (K1 §3.8; ADR-221 decision 1, amended).
   - A resume runs no admission (`resumeRun`, `kernel.ts:2577–2690`). An `exec` run is offered the handle on the strength of its start's admission. An `any` run needs its start's judgement, and the record does not hold it: `authority.grants.bound` carries only the probe's digest (`authority/src/admit.ts:310`).
   - So `ResumeBinding` (`resume.ts:71–81`) gains one optional member, expected `probes(run)`. It answers the probe reports the run's placements were admitted under. The composition keeps them with each `SandboxAdmission` (`sandbox.ts:115–129`) and binds the member (T94; D-T90a-2).
   - A resumed `any` run is admitted with enforcement exactly when those reports pass deliverable 3's judgement.
   - Without the member, or when it throws or answers no report, a resumed `any` run is not admitted with enforcement, and its first call on the command path ends `refused/enforcement_unavailable`, as at start. It fails closed.
   - `exec`, `non-exec` and `none` resume as today.
5. **The strategies** (ADR-284 decision 2, amended).
   - `toolLoop.requires` becomes `{ tools: "any" }` (`tool-loop.ts:46`), and its doc comment (:40, "requires tools that run no command") states `any`. `verifyRetry` inherits it through `withVerification` (`verify-retry.ts:90`), with no change there.
   - **The strategies' declared versions stay 0.1.0** (`toolLoop`'s and `verifyRetry`'s `version`; the package's own version moves as deliverable 7 says). ADR-284 decision 2 already defines the declared value as K1's `any`, so the declaration's meaning is unchanged and only its spelling moves. Every binding that names 0.1.0 stays valid under `selectStrategy`'s exact match (ADR-284 decision 7). The ADR records the reading for REC.2.
   - **`kernel.strategy.bound` and `knobsHash` do not change.** The body records `id`, `version`, `family`, `knobsHash`, `knobs` and `mode`, and no requirement (`contracts/src/sources/loop.ts:30–55`; `kernel.ts:421–446`). `knobsHash` is the digest of the binding's knob values. The body's schema and its kind size do not move.
   - **The fixtures and the kit do not change.** The conformance fixtures (`test/fixtures/strategies.fixture.ts`) name no requirement. The kit's S4 cases are its configuration keys, `strategy`, `onFinal` and `maxRounds` (ADR-284 decision 9). The declaration test (`test/strategies.test.ts:224`, :230) expects `any`.
   - **The docs page** (`packages/strategies/README.md`):
     - the family table's requirements cells (:13–14) read `tools: any`;
     - the "Not at C0" bullet's command-path sentences (:19) state the kernel's rule: commands run through the permit's `ExecHandle` only when the run's placement is admitted with enforcement, and otherwise the first exec call ends the run refused;
     - one claims row, at `fixture-verified`, names deliverable 6's test and the owed legs, LV-01 (T101, then T121) and LV-03 (T102, then T121);
     - `test/docs.test.ts` passes.
   - `tooling/test/strategies-kernel.test.mjs:19`'s comment names `any`. Its runs propose no call, so they pass unchanged.
   - **The kernel's docs page** (`packages/kernel/README.md:16`, :50 and :51 at 44fcfa0) states the rule for each value. T90's `test/docs.test.ts`, which reads only the page's binder section, passes.
6. **The tooling test** (the operator's command path, over the built packages).
   - **Where.** A test in `tooling/test/` (expected `strategies-command-path.test.mjs`), over the built `contracts`, `compose`, `kernel`, `ledger`, `testkit`, `verify` and `strategies`.
   - **The helper** is `commandWorld`, exported from `tooling/test/kernel-run.mjs` beside `world`, never a private one.
     - It is a `world` whose `build` is `createKernelFromAssembly` (ADR-287 decision 1). It runs over a plan assembled through `compose` as `binders.test.mjs`'s `assembled` does, whose control-strategy slot holds the strategy `selectStrategy` returns for the run's binding.
     - It binds `completion` to verify's real `createCompletionGate`, with its validator from `validatorsFromAssembly`, and `producers: [{ part: "effects" }]` and `opened`, as `kernelFrom` does.
     - It loads `compose` and `strategies` inside the helper, so the module's existing importers load nothing new.
     - Its options carry, each with Run A's value as default: the binding, the admission's probe level, the scripted model's steps and the calls each proposes, the plane's executor, the permitted capability kinds, the effect gate, and further fillers and deps.
     - `world` gains one additive option, `env`, merged over each run's env (:196–203), and every existing caller is unchanged.
     - T90b (row 91b), whose fixtures build only through T90's binder, imports the helper and extends the run with its MCP call and shell timeout (ruling 0, point 5; coordinator ruling 1 for T90a).
   - **Run A (enforced).** `verifyRetry` around `toolLoop`, selected by data through `selectStrategy`, as `strategies-kernel.test.mjs:27–35` does. It runs with:
     - verify's real completion gate, as the helper binds it;
     - testkit's sandbox fake as `env.exec` (`createFakeExec`);
     - an admission seam over testkit's probe fake at `full` (`createFakeProbe`), as `wiring.test.ts:108–128` builds one.

     The first scripted step proposes one command call, and the plane runs it through `permit.exec`. The command reaches the fake with the permit's `Authorization`, and the run ends `completed/submitted` with verification passed.
     - The run binds an effect gate, a stand-in the plane never calls, as `packages/kernel/test/support.ts:753–759` and :904 do. A call above `pure` without one is refused `seam_missing` and never run (`kernel.ts:1690–1706`).
     - It also binds a decision point that permits the command's `exec` requirement; the world's permits none (`kernel-run.mjs:200`).
   - **Run B (not enforced).** The same with the probe at `none`. The header starts. The first step's command call ends the run `refused/enforcement_unavailable`, by `sandbox`, cause `infrastructure`. The fake sees no command, and the model was called once.
   - **No `exec` strategy is added.** T90 wrote none (`docs/build/pr/T90.md:33`). The `exec` branch keeps the kernel suite's ADR-221 cases (`wiring.test.ts:78`, :144–233), and the C0 default needs no strategy of its own id. The ADR records that D-T88-5 is answered here.
   - **A landed case that changes outcome.** At 44fcfa0 no landed test binds `toolLoop` or `verifyRetry` with a call on the command path. T90's census strategy declares `none` (`packages/kernel/test/census.ts:289`), and `binders.test.mjs` binds `kernel-run.mjs`'s stand-in. If one is found, this ticket's rule changes its outcome by design. Convert it in its own commit, giving it an enforced admission, never by relaxing an assertion, and record it in the run ledger (BM-TEST-01).
7. **Versions** (ADR-040, ADR-052; chain notes, "Public surface changes").
   - **`contracts`.** The operator's option describes the change as additive. The worker first tries the additive form (the value appended, `non-exec` kept, nothing removed) and runs the semver gate on it.
     - If every form sizes major (`signature-changed` on `StrategyDeclaration` is expected, `semver.mjs:174–181`), it takes the breaking move under the build's rule: `contracts` to the next minor position after its version at T90's close (0.33.0 from 0.32.6), every peer range (21 at 44fcfa0, recounted at START), `CONTRACTS_MAJOR` with its doc comment, and the reference-part literal. T79, T80 and T64a made the same move.
     - The ADR records each form tried with the gate's verdict, and the coordinator tells the operator which way it went (ruling 0, point 4).
   - **`kernel`** moves from T90's 0.7.1 as the gate sizes it. `ResumeBinding` gains a member, which is likely breaking-sized; it has no ranged dependent.
   - **`strategies`** moves as the gate sizes it (a doc comment and the peer range).
   - **Nothing else moves** but the peer ranges. If the lockfile changes, note it for the coordinator's `record-lock-times.mjs` (chain notes, T64a).
   - The run ledger and the PR record the gate's verdict for each package.
8. **The seam and the stop rule.**
   - **This ticket changes:**
     - `contracts`' Harness vocabulary, the strategy source, the generated files and reports, the deprecation record, the T11 guard and the version touch points;
     - the kernel's enforcement judgement, the permit's handle condition, the first-exec-call refusal, `ResumeBinding`'s one member, and their docs;
     - `toolLoop`'s declaration and docs;
     - the tests, the docs pages and the tooling test of deliverables 2 to 6.
   - **It changes none of these:**
     - `exec`'s admission and permit rules, or anything a `non-exec` or `none` strategy is offered;
     - any kind, event body or schema other than `control-strategy@1`; any file under `tooling/registry/`;
     - any line under `packages/ledger/src/`, `authority/src/`, `sandbox/src/`, `effects/src/`, `verify/src/`, `tools/src/` or `testkit/src/`;
     - `strategies`' `decide`, `reduce`, knobs, fixtures or kit;
     - any graph edge or dependency, beyond the `contracts` peer ranges;
     - the completion gate's seams;
     - T90's landed tests, except deliverable 6's conversions; `binders.test.mjs` is not edited.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
     - a consumer that switches exhaustively over the tools union outside `contracts`, `kernel` and `strategies`;
     - the T11 guard that cannot admit the literal without admitting an `any` type;
     - a run the helper cannot build through `createKernelFromAssembly`;
     - a resume path that cannot reach the binding's member;
     - a size past the read budget (Notes, "Size").
9. **Records.**
   - **One ADR** (AC8).
   - **D-T88-5.** This ticket's close meets it, as the coordinator's insert note re-routes it.
     - If that note holds the closing date, write a met-not-flipped note, and the coordinator flips the row on a later UTC date.
     - Otherwise flip it `DONE` with that date and the evidence: deliverables 3, 4 and 6, and the ADR.
   - **D-T90a-1** (kind D, for REC.2): the C0 readings of the ADR.
   - **D-T90a-2** (kind H, for T94), beside D-T64a-1 and D-T87a-6. The composition binds:
     - the admission seam over the real probe, which decides an `any` run's enforcement;
     - `ResumeBinding.probes` from each placement's `SandboxAdmission`.

     Its coding run's commands reach the macOS sandbox through the permit's `ExecHandle`, a resumed run's included (LV-02's, T103). Authority's enforceability check still refuses, at admission and for every strategy, a placement whose probe does not enforce every dimension (`packages/authority/src/enforce.ts:105–131`), so at a composed run's start the kernel's first-exec-call refusal can fire only when admission answers no probe report.
   - **No leg row.** This ticket stamps no requirement id. The legs that observe the command path are already owed: D-T64a-3 (LV-03), D-T88-1 (LV-01) and D-T69-1 (LV-01).

## Out of scope

- **What the operator's answer did not choose:** a strategy of its own id that declares `exec`; `exec` on `toolLoop` (ADR-284:69); removing `non-exec`, which waits for its removal date and a major (ADR-042).
- **The rule's composed half:** the real admission seam over authority and the macOS sandbox, the resume binding's member, and the tools plane over the C0 built-ins. These are T94's (D-T90a-2, D-T64a-1).
- **The completion gate's handle** (T87a; ADR-283): the raw `env.exec` it gets under an unenforced `any` run is outside the operator's option. `verify`'s test command refuses an unsandboxed placement (ADR-282 decision 6), and the ADR records it for REC.2 (deliverable 3; coordinator ruling 1 for T90a).
- **Leg conditions.** No leg condition is added or changed. HOST-03a, LV-03's probe-none refusal at admission, stays an `exec` case (D-T64a-3; T102's dated note).
- **Later slices:** weaker sandbox modes and a named weaker grant (ADR-179); `code.exec` and the C1 directives (ADR-071).
- **The live closures:** LV-01 (T101; T121), LV-02 (T103; T121) and LV-03 (T102; T121), through their existing rows.

## Acceptance criteria

- [ ] AC1 — The vocabulary (deliverable 1).
  - `any`, `none`, `non-exec` and `exec` each validate against `control-strategy@1`, and an unknown value fails.
  - The constant equals the committed schema's values, in source order. The generated type prints the sorted union.
  - `pnpm schemas:check`, `pnpm registry:check` and `pnpm api` show no other drift.
  - `api/deprecations.json` lists the one entry, with its four fields and `HENIOCHOS_DEP_0001`. `dx-163.deprecations` passes, and a temporary copy with a field removed fails it.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The guard (deliverable 2). The converted T11 guard passes on the real tree with `"any"` in it, and fails on each of the three mutants. It landed in its own commit, before the vocabulary's, and the run ledger names both. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The kernel at run start, over stand-ins (deliverable 3).
  - **`any`, enforced.** An `any` run admitted under a probe at `full`, and one at `partial`, gets a permit whose handle runs the command with the permit's `Authorization` stamped. Sandbox time is charged, and the materialise hook is awaited first.
  - **`any`, not enforced.** An `any` run with a probe at `none`, with no probe report, with no admission seam, or under a `full` probe with no `env.exec` bound:
    - its header starts;
    - a call off the command path is decided and runs, with no handle;
    - the first call on the command path ends the run `refused/enforcement_unavailable`, by `sandbox`, cause `infrastructure`, its exit carrying that `Refusal`, with no decision asked, no command reaching the stand-in, and one `ledger.turn.closed` then `ledger.run.refused` after `ledger.run.started`.
  - **`any` at admission.** An `any` strategy with no tools plane bound is refused `refused/unsupported_requirement` at `["strategy", "requires", "tools"]`.
  - **`non-exec` and `none`** are offered no handle and are never refused this way, as at T90's close.
  - **`exec`.** Every existing ADR-221 case passes with no edit.
  - **Mutants.** Each of these fails a test: offering the handle to every `any` run; dropping the refusal; refusing at the first call rather than the first exec call; treating `non-exec` as `any`; dropping any one leg of the predicate (a named command, `exec`, `fs.read`, `fs.write`).

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The kernel at resume (deliverable 4).
  - A resumed `any` run whose binding's `probes` show enforcement gets the handle.
  - Without the member, when it throws, when it answers no report, or with a report at `none`, its first call on the command path ends `refused/enforcement_unavailable`.
  - A resumed `exec` run behaves as at T90's close.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The strategies (deliverable 5).
  - Both declare `{ tools: "any" }`, `verifyRetry` with its one validator, at version 0.1.0.
  - The kit passes S0–S4 with its fixtures and S4 cases unchanged, and krn-221 reads `strategies` passed.
  - The docs test passes, and the page states the rule.
  - `strategies-kernel.test.mjs` passes with only its comment changed. `kernel.strategy.bound` and `knobsHash` equal what T88 recorded.
  - The kernel's docs page states the rule for each value.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The tooling test (deliverable 6).
  - Run A completes `submitted`, with its command run through the permit's handle under the probe fake at `full`. Run B ends `refused/enforcement_unavailable` with no command run.
  - Run A is built through that exported helper, `commandWorld`, over `createKernelFromAssembly`.
  - T90's binder, census and docs tests pass unchanged. Any landed case converted under deliverable 6 is named in the run ledger with its commit.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The seam (deliverable 8). A `git diff` against T90's close shows none of deliverable 8's unchanged items changed. If the stop rule fired, the run ledger records the stop and the coordinator's ruling. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The ADR (the next free number at this ticket's start, expected ADR-288 after T90's).
  - It cites the operator's answer by its text, "Restore K1's `any` (Recommended)", and the record by path and addendum (17, item 24).
  - It amends ADR-221 (:24, :37) and ADR-284 (:21, :51, :61, :69, :73), and edits neither (BM-ADR-01). It records that ADR-071:18's spelling, and the guard behind it, are superseded.
  - It records:
    - the vocabulary and its order;
    - the deprecation's form, code and removal date, and that a deprecated value emits nothing;
    - the guard's conversion;
    - the enforcement judgement, the handle, the command-path predicate, the first-exec-call refusal and its record, and the reading of a terminal over a typed tool result;
    - the resume member and its fail-closed default;
    - the strategies' unchanged versions, and the unchanged `kernel.strategy.bound`;
    - the completion gate's unchanged handle, for REC.2;
    - the helper T90b extends;
    - each `contracts` form tried with the gate's verdict, and the versions.
  - Each point where K1, the spec or ADR-221 is silent is marked for REC.2 and listed in D-T90a-1.

  *(agentic · layer: engineered)*
- [ ] AC9 — The records (deliverable 9). D-T88-5 is flipped, or carries its met-not-flipped note, with its evidence. D-T90a-1 and D-T90a-2 are open. The PR and the `BUILD_INDEX.md` row name the operator's answer and this ticket's place. *(agentic · layer: engineered)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with `dx-163.deprecations` passing and krn-221 reading `strategies` passed;
  - `pnpm api` drift and semver, with each package moving as the gate sizes it (deliverable 7);
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  On each Node line, the run ledger and the PR body record the time of the tooling test and of krn-221, each with its command's start and end loads. No cap or bound moves. The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert that changes no requirement, and no requirement id is indexed to it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: `strategies` imports no kernel, and the kernel gains no `strategies` edge. The parts meet only in `tooling/test/`, and the kernel's graph row is unchanged;
- **enforced safety by default**: no strategy-proposed command or file call runs without an admitted enforcement probe (the completion gate's `env.exec`, `kernel.ts:1926–1932`, is unchanged and REC.2's). An `any` run fails closed at start and at resume, and `exec` is still refused at admission;
- **one ledger identity**: the refusal is the run's one terminal, after its turn's close; the judgement itself is not recorded (the header holds only the probe's digest, `authority/src/admit.ts:310`), so a resume re-reads it through the binding (deliverable 4), and the ADR records this for REC.2;
- **live-first acceptance**: every AC is fixture-verified at most, and the legs stay owed by their existing rows;
- **reserved strings**: `enforcement_unavailable` exactly as `run-refusal-reason@1` holds it; `none`, `any` and `exec` as K1:509 spells them;
- **precedence and the settled-wording table**: the operator's answer governs;
- the **public-API conventions** (T2: the deprecation record and the warn-once emitter) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one (AC8), with no shared-decision id. Its consumers are T90b (the helper), T93 and T94 (D-T90a-2), T102 (HOST-03a stays `exec`), T103 (resumed coding runs) and REC.2 (D-T90a-1).
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-152 (T2); SD-024, SD-026 (T3); SD-155, SD-156 (T6); SD-042 (T13); SD-015 (T16); SD-048 (T19); SD-128 (T64); SD-140 (T87); SD-145 (T90).
- **Related requirement rows, not stamped.**
  - This ticket makes REQ-KRN-126's "every command runs through `ExecHandle` under the default-on sandbox" hold for K1's `any`, and keeps its admission refusal for a strategy that requires command execution.
  - It keeps REQ-KRN-111's admission check and REQ-KRN-107's declared requirements, and gives REQ-KRN-110's C0 family K1's declared requirement.
  - The rows' owners are T64 and T88, and the index is unchanged. The PR body cites them as related, so no reqindex warning arises.
- **The requirement index.** No id is indexed to this ticket, and it stamps none (T10a's and T34a's form).
- **Anchors to re-confirm at build time:**
  - every line, at the worker's base;
  - the 21 peer ranges;
  - the next ADR number (ADR-288 expected, ADR-287 being T90's);
  - T90b's use of the helper's options;
  - K1:350–357, :375, :509, :550 and :1029–1035.
- **Hints from earlier gates** (not requirements):
  - **Semver.** An interface that gains a member is `signature-changed`, sized major. Regenerate the API reports after the last edit, and declare any new async member in `api/policy.json` if the report flags it (chain notes, T89).
  - **The census.** A test-local type that redeclares a `contracts` name fails the census (chain notes, T89). A new `contracts` type needs an admission record, and a constant needs none (chain notes, "Checks every ticket must pass").
  - **Load.** The schema-pipeline suite is the slowest. Give a heavy test an explicit timeout; never relax an assertion (chain notes, T11).
  - **Commands.** Name binaries by absolute path. Never use `npx` or a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
- **Size.** The operator's option estimated about 400–700 lines across `contracts`, the kernel and `strategies`. Bottom up, this contract gives about 720 changed lines raw:
  - `contracts`, about 120: the vocabulary and the deprecated declaration about 15, the version touch points and the 21 peer ranges about 25, the guard's conversion with its mutants about 45, the vocabulary and deprecation test about 35;
  - the kernel's `src`, about 85: the judgement and its threading about 30, the command-path check and the handle about 25, the resume member and its read about 20, the doc comments about 10;
  - the kernel's tests, about 260: the branches of AC3 about 190, the resume cases of AC4 about 70;
  - the two docs pages and `strategies`, about 25;
  - `tooling/test/`, about 230: the test about 130, and the helper with its plan assembly and `world`'s `env` option about 100.

  That is about 720 in all. Recent tickets ran 17–90% over their plan checks: T89a about 17% (about 1,855 to about 2,170), T89 about 59%, T88 about 54%, T87a about 35%, T86 about 89% and T85a about 87%. At 54% this becomes about 1,110. Read at 1.75 times, this budget is about 1,225. If this ticket's own plan check sizes it raw over about 1,225, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut. The cuts, in order:
  - **by coordinator ruling only:** deliverable 4 moved to T94 through D-T90a-2, with a resumed `any` run failing closed in the interim (saves about 90);
  - AC3's branches folded into one table-driven case per value (saves about 60);
  - Run B dropped from the tooling test, its branch kept in the kernel suite (saves about 40).

  Never cut:
  - deliverables 1 and 2;
  - deliverable 3;
  - Run A and its exported helper;
  - the ADR;
  - D-T88-5's closure.
- **Why this is an insert.** The operator answered it on 2026-11-27 (addendum 17), before T93, the first ticket that needs the command path. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
