# T90a insert — drafter's notes

Drafted 2026-11-27T20:23:41Z by the T90a drafter (`claude-code/claude-opus-5-5/xhigh`), read-only, against the tree at 4c7c831 (T89a's close). Revised 2026-11-27T21:24:53Z under coordinator ruling 1 for T90a, against 44fcfa0 (T90's close), applying ruling 0 and review 1. These notes give my choices, the answers to the START's five questions with their evidence, and (last section) each finding's disposition.

**Re-pinning.** Between 4c7c831 and 44fcfa0, `git diff --quiet` shows no change to:
- the kernel's `kernel.ts`, `wiring.ts`, `admission.ts`, `table.ts`, `resume.ts` and `methods.ts`, or its `wiring.test.ts`, `admission.test.ts`, `support.ts` and `resume.test.ts`;
- `packages/contracts`, `packages/strategies`, `authority`, `ledger`, `effects`, `sandbox` or `tools/src/coding.ts`;
- `tooling/test/strategies-kernel.test.mjs`;
- ADR-221, ADR-284, or the T93, T94 and T102 contracts.

So every line cited from those reads the same at both commits. What did move:
- `tooling/test/kernel-run.mjs`: `world` is :152–212, with `build` at :157 and the env at :196–203 (`decide` at :200); `completion` is :289–351;
- the kernel README (:16, :50 and :51 unchanged, a binder section added);
- `DEFERRALS.md` (D-T90-1 to -3 added; D-T88-5 still `| OPEN |`);
- `LEDGER.md` (nextTicket T91).

## The insert

- **ID, place and file:** `T90a`, chain sequence `91a`, file `091a_T90a__restore-any-command-path.md`, between `091_T90__…` and T90b's `091b_T90b__…` (row 91b, inserted in the same commit), before `092_T91__…`. It depends on T88 and T90. The validator's grammar accepts it: `FNAME_RE` in `check-build-memory.sh:379–380` matches `091a_T90a__…`, as it matches `090a_T89a__…`.
- **Slug:** `restore-any-command-path`.
- **Budget:** 700 changed lines (the top of the operator's 400–700), read at 1.75 times, about 1,225.
  - Bottom up, it is about 720: contracts about 120, kernel `src` about 85, kernel tests about 260, docs and strategies about 25, `tooling/test/` about 230 (the helper over `createKernelFromAssembly` with its plan assembly about 100).
  - At T88's 54% overrun rate, that is about 1,110, under 1,225.
  - The contract's Notes give three cuts in order, the first by coordinator ruling only, and a never-cut list.
- **Requirement ids:** none stamped. This is an operator fix that changes no requirement. It follows T10a's and T34a's form ("None. This is a run-time insert…"). The related rows are cited in Notes:
  - REQ-KRN-126 (T64), the row this makes hold for `any`;
  - REQ-KRN-111 (T64), unchanged admission;
  - REQ-KRN-107 and REQ-KRN-110 (T88), declared requirements and the C0 family.

  So no reqindex warning arises, and there are no accepted-warning lines.

## Q1. The vocabulary

**Rule:**
- `any` is appended in source order, `["none", "non-exec", "exec", "any"]`, spelled once as a constant in `contracts/src/harness/vocabulary.ts` and read by `strategy.ts` through `literals`.
- `non-exec` is kept and deprecated by a four-field `@deprecated` tag on a named `./harness` declaration of the value, code `HENIOCHOS_DEP_0001`, with a removal date at least twelve months out.
- The deprecated value is listed and linted, and emits nothing.

**Evidence:**
- **Where it lives.** `StrategyDeclarationSchema.requires.tools` is `literals(["none", "non-exec", "exec"])` at `packages/contracts/src/sources/strategy.ts:98`, exported from `./harness` (`api/harness.api.json:1324–1343`). The Harness vocabularies are "spelled once and read by the schema sources" (`harness/vocabulary.ts:1–5`).
- **Order.** The generated type prints union members sorted (ADR-062; `types.ts:8034` reads `"exec" | "non-exec" | "none"`), so `types.ts` reads `"any" | "exec" | "non-exec" | "none"` whatever the order. Only the committed schema's `anyOf` keeps source order (`schemas/control-strategy.1.json:147–162`). Appending keeps its three members at their positions.
- **The T11 guard blocks `any` today.** `packages/contracts/test/authority.test.ts:583–586` refuses `/elided|\bany\b/` over the whole of `types.ts`, and `\bany\b` matches `"any"`. That guard is why T13 chose `non-exec` (ADR-071:18; `docs/build/runs/T13.md:69`; chain notes, T13: "Spell such a value differently…"). Its stated invariant is "no generated type holds an elided placeholder or an any", the checker's `/*elided*/ any` (chain notes, T11; ADR-062). So the contract converts it, in its own commit first, to refuse an `any` type (an `AnyKeyword` node, expected) and admit the literal, with three mutants (deliverable 2, AC2). This is a converted test, not a relaxed one: the type invariant is kept whole (BM-TEST-01).
- **The schema.** `control-strategy@1` keeps its id: "Additive changes (… new vocabulary values) are minors of the schema" (U1 V5). The value is not a registered domain (no `non-exec` in `generated/registry.ts` or the registry artifacts), so `tooling/registry/` and `kind-fields.json` do not change.
- **The semver gate's likely verdict is major-sized.**
  - `StrategyDeclaration`'s printed signature changes, which is `signature-changed`, major (`tooling/api/semver.mjs:174–181`).
  - Beside it come `vocabulary-value-added` (the `package.api.json:4614–4618` entry), `export-added` (the constant) and a schema body edited under its id, each minor.
  - In 0.x a major is a minor-position bump: `contracts` 0.32.6 → 0.33.0, every `contracts` peer range to `^0.33.0` (21 packages at 4c7c831), and `CONTRACTS_MAJOR` (`src/factory.ts:89`) and the reference literal (`test/fixtures/reference-part.ts:81`) to `"0.33"`. T79, T80 and T64a did the same (chain notes).
  - "Additive" in the operator's text holds in values: no value is removed, and every existing declaration still validates.
- **The deprecation record.**
  - The collector reads a JSDoc tag only on a named declaration (`tooling/api/deprecations.mjs:96–113`), and a union member is none. So the tag goes on a named `./harness` declaration of the value.
  - No package has a deprecation yet: every `api/deprecations.json` at 4c7c831 is empty. `HENIOCHOS_DEP_0001` matches `^HENIOCHOS_DEP_[0-9]{4}$` (`identifiers.ts:27`). ADR-019's fixture codes are 9001–9003 and 9999.
  - While no release date is recorded, ADR-042 measures the six-month window from today. A removal date at today plus six months would turn `deprecation-window-short` red the next day, so it needs at least twelve months.
  - ADR-042: "Deprecated types and interfaces have no runtime. They are listed and linted, but they emit nothing." A deprecated value is treated the same, which keeps `process.emitWarning` out of the kernel suites. This is marked for REC.2.
- **No exhaustive consumer.** At 4c7c831 the union's readers compare values only: `kernel/src/admission.ts:152` (`!== "none"`), :155 (`=== "exec"`) and `kernel/src/kernel.ts:709` (`=== "exec"`). Elsewhere it appears only in tests (`kernel/test/admission.test.ts:52`, :82; `wiring.test.ts:555`; `strategies/test/strategies.test.ts:224`, :230) and a comment (`tooling/test/strategies-kernel.test.mjs:19`). No `switch`, map or `satisfies` covers it, and testkit reads no `requires`. `authority/src/floor.ts:399`'s `case "exec"` is a capability kind, not this union.

## Q2. The kernel's rule

**Rule:**
- Admission is unchanged for `any`: no refusal at admission on the probe.
- The run's enforcement is judged once, before the header commits, by ADR-221:24's rule: an `admitted` answer with at least one probe report and none at `none`, which is `probeIssue` returning nothing. `partial` counts. With no seam bound, the run is not enforced.
- A permit carries the run's `ExecHandle` for `exec`, as today, or for `any` when enforced.
- Without enforcement, an `any` run's first call on the command path ends it `refused/enforcement_unavailable`, by `sandbox`, cause `infrastructure`, before the call is decided. The command path is a named `command`, or an `exec`, `fs.read` or `fs.write` requirement. The outcome goes through the existing `sandbox.probe_none` row (K1 row 25), recorded as `ledger.run.refused` after `ledger.run.started`.
- A resumed `any` run reads its placements' probe reports through one optional `ResumeBinding` member, and fails closed without it.

**Evidence:**
- **Where ADR-221's rule lives** (T64a, `packages/kernel/src/`):
  - `kernel.ts:709` sets `requiresExec`;
  - `admission()` (:738–790) judges the probe only when `requiresExec` (:749–751, :776);
  - `execute()` builds the permit's handle as `env.exec && requiresExec ? permitExec(…)` (:1710–1713);
  - `probeIssue` (`wiring.ts:161–178`) is the judgement, and `permitExec` (`wiring.ts:201–268`) the handle;
  - the seam's answer has only `kind`, `probes` and `grantsBound` (`wiring.ts:120–132`; asserted at `wiring.test.ts:568–570`), so the judgement needs no new seam at start.
- **"ADR-221 item 24"** in the START reads as ADR-221's line 24, decision 1's command-requiring bullet: refused "in either of two cases: no probe report, or a report at level `none`". That is exactly `probeIssue`.
- **Admission is unchanged for `any`.**
  - `unmetRequirement` (`admission.ts:130–156`) already requires the tools plane for anything but `none` (:152), and an `ExecHandle` only for `exec` (:155).
  - The seam's failure path refuses every strategy alike (`kernel.ts:762–774`).
  - K1:509 says only `exec` "triggers the sandbox enforcement probe at admission", and the operator's option has no refusal at admission for `any`.
- **"The first exec call" needs a predicate the kernel can see.**
  - The kernel sees the plane's `Proposal` (`wiring.ts:76–84`): its `command`, "an exec call's command" in ADR-221 decision 2, and its effect's requirements.
  - The C0 built-ins run every file and command tool through the call's `ExecHandle` (`packages/tools/src/coding.ts:1–7`), and ADR-221 decision 6 names "the placement's first command (or file call)". So the predicate is a named `command`, or a requirement of kind `exec`, `fs.read` or `fs.write` (`contracts/src/authority/vocabulary.ts:9–26`).
  - Safety never rests on the predicate, because an unenforced `any` run is never offered the handle. The predicate only decides when the run ends refused rather than letting the plane answer a call it cannot run.
- **Where the refusal runs.** In `effect()`, after `propose` and the run check (`kernel.ts:1644–1650`) and before `decide` (:1651). So no decision, intent or command exists for it.
- **The outcome is a terminal, not a typed tool result.**
  - The operator's chosen text names `refused/enforcement_unavailable`, and the START adds "cause `infrastructure`". That is a `TerminalOutcome` with a cause (K1 §6.1, K1:970; `RefusalReason`, K1:987–993), while a `CallOutcome` carries no cause.
  - The table already maps row 25 to exactly that outcome (`table.ts:99`), so no fact class is added.
  - A post-start `refused` terminal is admitted by the ledger: `ledger.run.refused` is not a header-only kind (`packages/ledger/src/header.ts:30–36`, :64–67). It already occurs (`packages/effects/src/resume.ts:632–636`), and the engine's header reader takes the first header end (`kernel/src/methods.ts:40`, :249).
  - The turn closes and the terminal commits through the existing stop path (`ended` and `ending`, `kernel.ts:687–697`).
- **Resume.**
  - `resumeRun` (`kernel.ts:2577–2690`) runs no admission. It hands `loop` the same `env`, and `exec` is offered the handle on the start's word.
  - The record cannot answer for `any`: `authority.grants.bound`'s `enforcement.probe` is only a digest (`packages/authority/src/admit.ts:309–310`), and no kernel kind records the judgement.
  - The composition holds the start admission's probe with each placement (`SandboxAdmission.probe`, `packages/sandbox/src/sandbox.ts:115–129`; `attach(reference, admission)` reuses it). So `ResumeBinding` (`kernel/src/resume.ts:71–81`, "the composition's resume binding (T94)") gains one optional member, and it fails closed without it.
  - Without this, LV-02's resumed coding runs (T103) and CELL-10b's resumed verify-retry case (T105) would end refused at their first command after a resume.
- **The completion gate is not changed.** It gets `env.exec` whatever the strategy declares (`kernel.ts:1924–1932`, T87a; ADR-283). That is outside the operator's option, and `verify`'s test command keeps its own isolation check. It is recorded for REC.2 (deliverable 3, Out of scope).

## Q3. The strategies

**Rule:**
- `toolLoop.requires` becomes `{ tools: "any" }`, and `verifyRetry` inherits it.
- The component versions stay 0.1.0, and `kernel.strategy.bound`, the knob hash, the fixtures and the kit's S4 cases are unchanged.
- The two docs pages, the declaration test and a comment change.

**Evidence:**
- `tool-loop.ts:46` and its doc at :40 change. `verify-retry.ts:90` spreads `inner.requires`, so it needs no change.
- **Versions.** ADR-284 decision 2 (:21) already defines the declared value as "T13's spelling of K1's `any`", so the declaration's meaning does not move. Literal `"0.1.0"` bindings sit in the README snippet (:110), `test/adopter.ts:81`, `test/kit.test.ts:24`, :94 and `tooling/test/strategies-kernel.test.mjs:18`. A bump would break them under `selectStrategy`'s exact match (ADR-284 decision 7; `catalogue.ts:38–40`), and possibly T90's fixtures.
- **`kernel.strategy.bound` and `knobsHash` do not change.** The body is `id`, `version`, `family`, `knobsHash`, `knobs` and `mode`, with no requirement (`contracts/src/sources/loop.ts:30–55`; `kernel.ts:421–446`). `knobsHash` is the digest of the binding's knob values (:435). The schema and its kind size do not change.
- **The fixtures and the kit do not change.** `test/fixtures/strategies.fixture.ts` names no requirement (it names only `version`, :63). S4's cases are `strategy`, `onFinal` and `maxRounds` (ADR-284 decision 9; chain notes, T88). The kit's construction is `selectStrategy`.
- **The changed tests and pages:**
  - `test/strategies.test.ts:224` and :230 expect `any`;
  - `README.md:13–14`'s requirements cells, and :19's sentence "Neither strategy declares `tools: exec`, so a kernel run offers it no command path…", which becomes false;
  - one claims row; `test/docs.test.ts` is unaffected except by the new row;
  - the kernel README (`packages/kernel/README.md:16`, :50 and :51, the same at 44fcfa0) states the `exec` rule and must state `any`'s. T90's `test/docs.test.ts` reads only the page's binder section.
- **T88's tooling tests pass unchanged.** `tooling/test/strategies-kernel.test.mjs` binds no admission seam and proposes no call (:19–22), so `any` changes nothing there.

## Q4. The tests

**Rule:** see the contract's AC3, AC4 and AC6.
- **Kernel, over stand-ins** (`packages/kernel/test/`, with `wiring.test.ts`'s `sandboxStandIn`, `commanding`, `admitting` and `execStrategy` forms):
  - `any` under a `full` or `partial` probe gets the handle, and its command runs with the permit's `Authorization`, sandbox time and the materialise hook;
  - `any` under `none`, with no probe or no seam, starts, runs an off-path call, and ends refused at its first command-path call with nothing decided or run;
  - `any` with no tools plane is refused `unsupported_requirement` (`admission.test.ts:40–77`'s table gains a row);
  - `non-exec` and `none` get no handle and no refusal (`wiring.test.ts:551–572` extended);
  - `exec`'s existing cases pass unedited;
  - four mutants;
  - resume, with and without the member.
- **Tooling, through an exported helper.** The helper is `commandWorld` in `tooling/test/kernel-run.mjs`, beside `world`. It is a `world` whose `build` is `createKernelFromAssembly` (ADR-287 decision 1; `packages/kernel/src/assembly.ts:61–105`), over a plan assembled as T90's `binders.test.mjs` `assembled` does (:111–149), with `completion`, `producers` and `opened` as its `kernelFrom` binds them (:152–170).
  - Run A, `verifyRetry` around `toolLoop` selected by data, runs one command through `permit.exec` under testkit's `createFakeExec` and a `createFakeProbe` admission at `full`, and completes `submitted`. It binds a stand-in effect gate (`support.ts:753–759`, :904) and a decision point that permits `exec`, because `kernel.ts:1690–1706` refuses any non-`pure` call without the gate and `kernel-run.mjs:200`'s point permits nothing (review 1, finding 1).
  - At `none`, it ends refused with no command.
  - `world` gains an additive `env` option. T90b imports the helper and extends it with its MCP call and shell timeout (ruling 0, point 5; ruling 1).
- **T90 wrote no `exec` strategy.** Its D3 and D4 moved to T90b (`docs/build/pr/T90.md:33`; ADR-287; D-T90-2). So the draft's "T90's AC4 test-only `exec` strategy" was dropped, and the `exec` branch is covered by the kernel suite's existing ADR-221 cases.
- **No landed case changes outcome.** T90's census strategy declares `none` (`packages/kernel/test/census.ts:289`), and `binders.test.mjs` binds `kernel-run.mjs`'s stand-in (`tools: "none"`, :139). The conversion rule stays as a contingency.

## Q5. The later contracts

`git grep` at 44fcfa0 for `non-exec`, `D-T88-5`, `tools: exec`, `command path`, `toolLoop`, `verifyRetry`, `tool-loop`, `verify-retry`, `HOST-03a` and `KRN-126` over `docs/tickets/`:
- **T93 needs a note** (5a). Its deliverable 2 binds U2's `verifyRetry` around `toolLoop` (`docs/design/U2_reference_agent_cli.md:152`), the binding D-T88-5 left without a command path. Its deliverable 4's sandbox now gives it one.
- **T94 needs a note** (5b). D-T88-5's trigger is "T94's START", and T94 binds the admission seam (ADR-221:58–62) and the resume binding (`resume.ts:71`), which T90a's rule reads.
- **T102 needs a note** (5c), a finding beyond the START's list. HOST-03a (`leg-amendments-r1.csv:31`) is "one coding run whose strategy requires command execution … refused at admission with refused/enforcement_unavailable; no model call and no command is made".
  - The C0 default no longer declares a strategy that requires command execution, so HOST-03a's subject is an `exec` strategy.
  - Review 1 (finding 2) corrected my reason. Authority's own enforceability check refuses any placement whose probe does not enforce every dimension, whatever the strategy (`packages/authority/src/admit.ts:485–505`; `enforce.ts:105–131`, `backend_dimension_missing`). So a composed run under a probe at `none` is still refused at admission, and the kernel's `any` rule decides a composed run only when admission answers no probe report. The T94 and T102 notes and D-T90a-2 now say so.
  - D-T64a-3 already says "an exec-requiring run", so it needs no note.
- **No note needed:**
  - T95, T101, T103 and T105 reach the command path and the resume binding through T94 (D-T90a-2). T101's HOST-01h binds strategies by id, version and knobs only.
  - T88 and T90 have landed and are frozen. T90b is drafted with this insert, depends on it, and builds on its helper.
  - T91, T92, T96–T100, T104, T106–T121, the markers and the tail name none of it. T106 runs `dx-163` as registered, and T112 records release dates, from which ADR-042's window then runs.
- **The DEFERRALS note for D-T88-5** (ledger-lines §6) routes it to T90a by the operator's answer. The D-T88-5 row holds no date at 44fcfa0, so the note's `<date>` decides the flip rule (contract deliverable 9).

## Points for the coordinator

Ruling 0 settled the first draft's three points and the version, and ruling 1 settled the gate's raw `env.exec` (out of scope, REC.2). What is left:
1. **The helper's module.** `commandWorld` sits in `tooling/test/kernel-run.mjs`, as review 1 expected, and loads `compose` and `strategies` inside the function, so existing importers load nothing new. T90b's draft, written at 4c7c831, names its own harness module that "builds on … whatever T90a added to `kernel-run.mjs`". So the two align if T90b imports `commandWorld` and extends it through its options.
2. **The operator report** (ruling 0, point 4): whether `contracts` went additive or took the breaking 0.33.0 across 21 ranges is known only at T90a's gate.

## Revision 1: the findings

- **Finding 1 (Run A cannot reach the fake): applied.** I re-pinned review 1's `kernel-run.mjs:194–201` and :198 to :196–203 and :200 at 44fcfa0, because T90's `build` option shifted them. I dropped "T90's" from "an effect gate (T90's, or a stand-in …)", because T90 landed no effect-gate fixture.
- **Finding 2 (the composed run is refused by authority): applied as worded.** It covers ledger-lines 5c's lead, the T102 note, the T94 note and D-T90a-2. I verified `admit.ts:485–505` and `enforce.ts:105–131` at 44fcfa0.
- **Finding 3 (:294–295 overclaim): applied as worded** (the cross-cutting invariants).
- **Finding 4 (branches with no rule or test): applied as worded.** The `execute()` sentence (`kernel.ts:1684`, :1847–1848, unchanged at 44fcfa0), the no-`env.exec` sentence, the AC3 predicate mutant and AC4's four cases are all in.
- **Finding 5 (two date forms): applied.** `<stamp>` is the full stamp, at the Plan extensions head, the "line of" references and CURRENT STATE's `updatedAt`. `<date>` is YYYY-MM-DD.
- **Ruling 0, point 2 (the `ExecHandle` path): applied as worded**, appended to deliverable 3's predicate.
- **Ruling 0, point 4 (additive first): applied.** The wording is review 1's, with "21 at 4c7c831" re-pinned to "21 at 44fcfa0", which I recounted. The AC8 line and the Plan extensions phrase are in too.
- **Ruling 0, point 5, and ruling 1 (the shared helper): applied, adjusted.** It is named `commandWorld` in `tooling/test/kernel-run.mjs` and builds through `createKernelFromAssembly`, so T90b can extend it. Its gate binding follows `kernelFrom`'s verify gate rather than T87a's `completion(w)`.
- **Ruling 1 (the gate's raw `env.exec`): applied.** It is out of scope, and the ADR records it for REC.2, citing ADR-282 decision 6's `sandbox_unavailable`. It appears in deliverable 3, Out of scope and AC8.
- **Ruling 1 (T90 landed): applied.** Everything is re-pinned to 44fcfa0. ADR-287's names are used. The non-existent T90 `exec` strategy is dropped, and kernel 0.7.1 is named. The records use base 44fcfa0, chainTip `stevenvitali/heniochos-spec1-t90`, nextTicket T91 → T90a, with T90b's lines after them.

## The validator

Revision 1 ran it under `TMPDIR` and `--json` inside a `mktemp -d` copy under my scratch directory, built from `git archive 44fcfa0` (since deleted).
- **The baseline:** 0 violations, 41 warnings, all of them existing `reqindex` lines.
- **With every draft applied:** the contract, the chain row, the Plan extensions line, the three notes, D-T88-5's note, the PHASE LOG line, and CURRENT STATE `nextTicket: T90a` with `updatedAt`. The result is 0 violations and the same 41 warnings, with no `ledger` warning.
- **A first pass** had stamped a time ahead of the clock and drew one `clock` warning. Re-stamped from `date -u`, it cleared.
- The first draft's run at 4c7c831 had drawn one `ledger` warning only because T90 had not landed.
