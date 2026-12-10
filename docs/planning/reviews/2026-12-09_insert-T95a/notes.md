# The T95 split: the drafter's notes for T95a, T95b and T95c

Drafted 2026-12-09 (from 2026-12-09T14:44:06Z) by a fresh-context drafter (claude-code/claude-opus-5-5/xhigh) under the split's drafter START (`docs/planning/work/_coordinator/2026-12-09-T95-split-drafter-start.txt`, SHA256 `fd6055ed9665c9a0dce96d36ab3916abf56dee465f6274f19949c8995857030a`), which records the coordinator's rulings 1 to 6 for this draft, and ruling 1 for T95 (`2026-12-09-T95-ruling-1.txt`, SHA256 `ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3`). The repository was read at 778a4990 (T94o.1's close) only; T95's code was not read, since its worker is building it. Each part's contract is drafted against T95's plan, for the coordinator's revision at T95's close.

**Revised at T95's close,** 2026-12-09 (from 2026-12-09T17:01:14Z), in the same drafter context, under the revision START (`docs/planning/work/_coordinator/2026-12-09-T95-split-revision-start.txt`, SHA256 `55b3a6b6b12eb02fcc55ba9db0471d62dd4f4a706340e088a493df761e8275b2`). Review 1 (`review-1.md`, SHA256 `9d2615a72e616f5d1759af23052c8f11e125502148ecf89b42bf600e79d4dc5a`) returned REVISE, and the coordinator's ruling 1 for the split (`2026-12-09-T95-split-ruling-1.txt`, SHA256 `d6a55b99f9c8f5f6dd24ad24187e2389f710935f415e874f799a13aeb10dc2d5`) applied its 33 replacements and settled draft 1's four points. T95 landed as PR #172, close 71e86025, and the coordinator's ruling 3 for T95 (`2026-12-09-T95-ruling-3.txt`, SHA256 `919afeebb6053395e9dd892dd0f245bbcf551100e8166c3a8e3c9ac69a2c215c`) accepted its graph-gate change and fixed the ADR numbers. The repository was read at 71e86025, and at 778a4990 only to diff T95's change. Every review 1 replacement is kept, re-anchored where it cited e1cd7dcb; § 11 lists each change this revision made, with the four places where T95's landed code changed a replacement's substance. Draft 1 is frozen at `draft-1/`.

**Ruling 2 applied,** 2026-12-09 (from 2026-12-09T17:23:59Z), in the same drafter context. The coordinator's ruling 2 for the split (`docs/planning/work/_coordinator/2026-12-09-T95-split-ruling-2.txt`, SHA256 `a56b1b688ef569ecb25a79b6dbaf5450740c2b5f75d2dab86c4b57449b8d311c`) moved the onboarding to T95b at T95a's insert (point 1), accepted the packed box's five third-party links (point 2), and left the sidecar's check to the supervisor's start on three conditions (point 3). This round applies points 1, 3(a) and 3(b) in place; the revision is frozen at `rev-1/`, and § 12 lists this round's changes.

## 1. The files

| part | contract | ledger lines |
|---|---|---|
| T95a | `T95a/096a_T95a__call-map-and-resume-operations.md` | `T95a/ledger-lines.md` |
| T95b | `T95b/096b_T95b__session-diff-and-install-views.md` | `T95b/ledger-lines.md` |
| T95c | `T95c/096c_T95c__packaging-and-release-admission.md` | `T95c/ledger-lines.md` |

## 2. My choices

1. **The slugs** name each part's deliverables: the call map and the resume operations; the session, diff and install views; packaging and release admission.
2. **The call map and the declarations are one table in T95a** (ruling 1's reason: a flow without a complete declaration does not register). The map lists every U2 §3.4 flow, including those whose surface is another ticket's (headless: T96; approve and deny, interactive: T110; the views: T95b), so the refusal and the registration rule hold for every later flow without moving its build.
3. **The refusal uses the registry's own code,** `engine/feature_unavailable` (`contracts/engine/vocabulary.ts:79`), and the declaration is checked against `MethodSpec` (tier, `action`, `mutating`), never typed twice.
4. **Diff's declaration is T95a's, its view T95b's.** REQ-DX-302 asks for diff to be declared "where C0 has it"; the view is REQ-DX-311's. The declaration ties the view to the map, so T95b adds no refusal of its own.
5. **The composed world is rebuilt from `sdk`'s public exports** in `reference-agent`'s tests (T95a), since `sdk`'s test support is not exported. A parked run is started through the Session's `runs/start` by tag or digest, so the engine's resume can read its definition (an inline start's resume is refused `definition_unavailable`), then parked by INJ-02i's restarts or `resumeComposedRun` takeovers; the worker picks one. At T95's close it is built over T95's `world` and `reference`, with a scripted transport as the `fetch` binding and a `run` binding answering `LiveRunInputs` with the fixture backend, its fake exec and probe `testkit`'s through a dev edge or a backend over `sdk`'s `sandbox` export (ruling 1 for the split, point 3).
6. **D-T93a-2 is noted, not flipped, at T95b's close** (ruling 2 for the split moved the onboarding there from T95a): its headless clause stays T96's, so the row stays OPEN (the START allows "flips it, or notes it, as its clauses read then").
7. **The install summary covers both readings of "broker mode"** (§ 7, point 2): the recorded credential mode (T95's notes on T94e and T94n.8a) and the egress modes with method enforcement (U2:671, A-15, T104's AC2 and AC5), with the sandbox's enforcement from the admission's probe reports (T95's note on T94c). Ruling 1 for the split confirmed both, with U2:671's typed refusal (point 2's (2)).
8. **The release admission runs in one tooling test** with `tooling/admission`'s own modules over fixture bundles (§ 7, point 3), since admission is tooling, not a package (ADR-079), `reference-agent` reaches nothing outside `sdk`, and the real lock has no committed evidence until T106. Ruling 1 for the split confirmed it (point 2's (3)).
9. **One kind-V row per leg per part:** HOST-01q serves REQ-DX-301 (T95a) and REQ-DX-311 (T95b), so it has two rows, each naming the other half.
10. **No leg ticket takes an amendment note:** T101, T103, T104 and T106 already list every moved id among their rows (T101 :26, :28; T103 :26, :28; T104 :28, :42; T106 :28) and name no T95 item. The kind-V rows name the leg tickets, and § 7 of each `ledger-lines.md` carries their drafter notes. T94o.1 gave T101 a note only because REQ-DX-110's whole leg had no row there.
11. **T95's contract takes one note, at T95a's insert** (ruling 1, point 5), naming all three parts; the later inserts add none to it.
12. **Prose:** none. The parts write no README; the reference agent's docs page is T110's (ruling 6).

## 3. The moved items

| item | part | source |
|---|---|---|
| deliverable 2: the call map, the `engine/feature_unavailable` refusal, the no-fallback trace and its mutant | T95a | T95's contract, deliverable 2 and AC2; plan check item 2 (230 raw); ruling 1, T95a |
| deliverable 3: resume and unpark as declared operations over the Resumer (diff, fork and idle activation declared or refused), with the composed-world test support | T95a | T95's contract, deliverable 3 and AC3; plan check item 3 (500 raw, about 260 of support); ruling 1, T95a |
| D-T93a-2's onboarding half | T95b | DEFERRALS D-T93a-2; T95's run-ledger plan, deliverable 1's onboarding (115 raw); ruling 1, T95a and point 4; moved on to T95b at T95a's insert by ruling 2 for the split, point 1 |
| AC9's ADR for SD-166's call map and refusal | T95a (ADR-370) | T95's AC9; ruling 1, T95a and "T95 KEEPS", AC9 |
| REQ-DX-301 (HOST-01q, LV-01; T101, T121) and REQ-DX-302 (INJ-02i, LV-02; T103, T121), with AC8's leg rows | T95a | T95's AC8; ruling 1, "AC8's leg rows" |
| deliverable 4: the session view, and the C0 diff view from `runs/events` and `content/read` | T95b | T95's contract, deliverable 4 and AC4; plan check item 4 (430 raw); ruling 1, T95b |
| AC9's MAP-MS G1 ADR | T95b (ADR-371) | T95's AC9 and its Notes' gap MAP-MS G1; ruling 1, T95b |
| deliverable 5: the install summary | T95b | T95's contract, deliverable 5 and AC5, with its notes on T94b, T94c, T94e and T94n.8a; plan check item 5 (180 raw); ruling 1, T95b |
| REQ-DX-311 (HOST-01q, LV-01; T101, T121), REQ-DX-312 (LV-02; T103, T121), REQ-DX-332's C0 slice (LV-05; T104, T121), with AC8's leg rows | T95b | T95's AC8; ruling 1 |
| deliverable 6: packaging under the Node floor and custody policy, the packed box, the unenforceable-sandbox refusal, release admission | T95c | T95's contract, deliverable 6 and AC6; plan check item 6 (410 raw); ruling 1, T95c |
| REQ-DX-309 and REQ-DX-328 (LV-11 CI; T106, T121), with AC8's leg row | T95c | T95's AC8; ruling 1 |
| the moved-items row's flip | T95c | ruling 1, "THE SEAM AND THE RECORDS", point 1 |

## 4. What each part builds on from T95 (at 71e86025)

Each item is T95's as it landed (PR #172; ADR-367, ADR-368 and ADR-369). Paths are under `packages/reference-agent/` unless named.

**The entry.** `createReferenceEngine(config, bindings)` (`src/engine.ts:221–286`) answers `Promise<Result<ReferenceEngine, Refusal>>`: every refusal is a typed value with its part's code, and only a non-refusal throw propagates (ADR-367 decision 3, its one departure from U2 §3.1's pseudo-signature). In order (`:225–285`): the configuration (`config_invalid`) and the four required bindings (`seam_missing`); each definition compiled with `production: true` (`compileAll`, `:131–152`); the policy files through `readPolicyFiles` (`hostAuthority`, `:155–178`); the composition constructed (`createComposition`, by default `createLiveCoreComposition`) and started with `config.profile` through the supervisor (`:275`); a started composition whose engine field refuses, drained at once (`:279–284`).
- `ReferenceConfig` (`:47–58`): `deployment`, `scope`, `profile` (a `heniochos/deployment@1` profile), `model` (`endpoint`, `model`) and optional `importedSecrets`.
- `ReferenceBindings` (`:60–75`): `host` (the composition's `CompositionHost`), `fetch`, `identity`, `run` (`LiveRuns["run"]`, each launch's `LiveRunInputs`, `sdk/src/defaults/composed-engine.ts:122–128`, whose `sandbox` at :127 is a test's fixture backend), and the optional `yaml`, `definitions` and `createComposition`, with `AmbientDeps`' `clock` and `ids`. `LiveRuns` is built at `:248–253`.

**The started engine.** `ReferenceEngine` (`:83–91`) extends the `Engine` (`call`, `bind`) with `scope`, `commands`, `definitions`, `open(credential?)` and `close(deadline)`. `open` answers a `ReferenceConnection` (`:77–81`, `:198–210`): `client`, the generated `contractsEngine.engineClient` over one in-process client, and `close()`. That client is the Session. `close(deadline)` drains the engine, then the store, then custody (`:211`). The composition is held only inside `referenceOf` (`:181–214`); no other field of `LiveCoreComposition` (`sdk/src/defaults/live.ts:106–132`) is exposed: not `sandbox()` (:112), `governance()` (:122), `erasure()` (:124) or `status()` (:131).

**The command tree** (`src/commands.ts`): `DefinitionEntry` (`:13–24`), `CommandNode` (`:26–31`), `ROOT_COMMAND` (`:34`), `definitionEntry` (`:37–47`), `commandTree(entries)` (`:56–65`: a `start` and a `definitions` branch, one leaf per definition, frozen) and `commandAt` (`:68–74`). It has no registration point and calls nothing (`:8`). `test/commands.test.ts:87–90` pins its shape.

**The fixture support** (`test/support.ts`): `world(label, readers?)` (`:113–129`; its injected readers `platform`, `home`, `environment`, `macosFacts`, `checkHelper`, `packageDir` and `instructionFiles`, `:118–127`); `reference(w, bindings?, config?)` and `started(w, bindings?)` (`:190–218`; the `createComposition` wrapper at `:195–199` is how a test reaches the composition); `bindings` (`:176–187`; its `run` throws "this test drives no run", `:181–183`); `fakeComposition(refusal?, started?)` (`:232–251`; its `status` answers `{ state: "refused" }`); `noTransport` (`:83–84`); `steppedClock` (`:78–81`); `localIdentity` (`:155–174`); `policyPath`, `writePolicy`, `filesUnder`, `later` and `tempRoot`; and `SCOPE`, `PROFILE` (`:43–50`, `kek-file` custody), `MODEL`, `CONFIG`, `FACTS` and `LATER`. No T95 test drives a run, so T95 keeps no host-safety list of run-driving tests. A second start over the same world finds the store under its home (`test/entry.test.ts:61`).

**The scan and the guard.** `test/scan.test.ts` pins the source files to `commands.ts`, `engine.ts` and `index.ts` (`:66`) and their imports to exactly `./commands.js`, `./engine.js` and `@heniochos/sdk` (`:69`). Its `scan` (`:42–57`) finds any import but `sdk`'s entry point and relative modules inside `src`, and its `READERS` (`:18–19`) any `readFile`, `readFileSync`, `openSync`, `createReadStream`, `parsePolicy` or `parse(` call, or `JSON.parse`. Each part's new modules join both pins, and the rules stay. `test/no-network.ts` replaces `fetch`, `http`'s and `https`' `request` and `get`, `net`'s `connect` and `createConnection`, and `tls`' `connect` with throwing functions (`:14–26`); every test file imports it first. `test/release-gates/abort.mjs` lists no abort scenario, since T95 opens no stream; a part that opens one lists it there.

**The manifest** (`package.json`): `@heniochos/reference-agent`, private 0.1.0, ESM, `sideEffects: false`; `exports` `.` and `./package.json`; `files` `dist`, `api`, `LICENSE` and `NOTICE`; `engines.node` `>=24.15.0`; no `bin` and no `dependencies`; `peerDependencies` `@heniochos/contracts` `^0.35.0` and `@heniochos/sdk` `^0.17.0`, each with its `workspace:*` dev link. Ruling 3 for T95 (point 2) reads the boundary as one implementation edge, `sdk`, plus REQ-DX-102's `contracts` peer. T8's `edgeRules` (`tooling/graph/isolation.mjs:83`) admits `contracts` from every package (`:90`; ADR-369) and a `testkit` dev edge (`:91–92`); `tooling/test/reference-agent-graph.test.mjs` holds the package's graph cases.

**The definitions' tags.** By default `coding` (`referenceCodingDefinition`, named `reference-coding`, verified) and `conversation` (`referenceConversationDefinition`, `reference-conversation`, unverified) (`src/engine.ts:235–238`; `test/commands.test.ts:95–100`). `LiveRuns.definitions` stores each under its tag at every engine start (`composed-engine.ts:135–136`).

**What each part adds in `reference-agent`, since T95 does not build it.** Each is priced in § 5, and none needs a change outside the package.

| part | addition | why | ADR |
|---|---|---|---|
| T95a | the tree's registration point: each registered flow's command joins the tree as data naming its map entry | `commandTree` takes entries only (`src/commands.ts:56–65`) | ADR-370 amends ADR-367 decision 6 |
| T95a | `governance()` and `erasure()` on `ReferenceEngine`, for the governance flows | not exposed (`src/engine.ts:83–91`) | ADR-370 amends decision 5 |
| T95a | the composed world: a scripted transport as `fetch`, a `run` binding with the fixture backend in `sandbox`, the parking form | the support drives no run (`test/support.ts:181–183`) | ADR-370 |
| T95a | optionally, a `testkit` dev edge for the fake exec and probe | `sdk` does not export them (ruling 1 for the split, point 3) | ADR-370 |
| T95b | a health read (`status()`) on `ReferenceEngine` | not exposed (`src/engine.ts:83–91`) | ADR-371 amends decision 5 |
| T95b | the `run` binding wrapped per start, so the onboarding's answer reaches `LiveRunInputs.request.verification` (`sdk/src/defaults/composed-run.ts:266–270`) | the binding is fixed at the entry's call (`src/engine.ts:248–253`) | ADR-371 amends decision 2 |
| T95c | the preflight inside `createReferenceEngine`, after the checks and before construction | the entry's order (`src/engine.ts:225–285`) | ADR-372 amends decision 2 |
| T95c | its packed run's network denial, as its own module | T95's guard covers only `fetch`, `http`, `https`, `net` and `tls`, in a test file that imports it | ADR-372 |
| T95c | the target manifest's helper entries, each naming its check (the sidecar's is the supervisor's start), and the packed box's missing-sidecar case | the host port does not expose `child/sidecar.mjs` (`sdk/src/defaults/host.ts:88–92`); ruling 2 for the split, point 3 | ADR-372 |

## 5. The size by file, at ruling 2's prices

Code only, at the earlier prices (T95's run-ledger plan, re-split by file, and re-priced at T95's close) and at 2.1, 2.2 and 2.8 times; 2.2 times is the checkpoint's and the stop's. All paths are under `packages/reference-agent/` unless named. "Ruling 2" here is the drafter START's ruling 2 on prices; the coordinator's ruling 2 for the split is named in full.

**T95's landing.** T95 measured 1,478 changed lines against its raw 965: 0.95 on D0, 1.65 on D1, 2.02 on D7 and 1.53 over the whole (ruling 2 for T95's checkpoint figures: 0.88, 1.60, 2.02 and 1.49), its tests and fixture support running over most (`docs/build/pr/T95.md` § Size). Code stays priced at 2.2 times. The re-pricing adds what T95 did not build (§ 4's table) and review 1's added cases; nothing T95 built is priced again.

### T95a

| file | earlier | 2.1 | 2.2 | 2.8 |
|---|---|---|---|---|
| `src/call-map.ts` (the map and the refusal, with the export and governance entries) | 110 | 231 | 242 | 308 |
| `src/engine.ts` (the governance handle on `ReferenceEngine`) | 10 | 21 | 22 | 28 |
| `src/operations.ts` (the declarations and registration) | 70 | 147 | 154 | 196 |
| `src/resume.ts` (resume and unpark) | 60 | 126 | 132 | 168 |
| wiring (`src/index.ts`; `src/commands.ts`' registration point; the pins in `test/commands.test.ts` and `test/scan.test.ts`) | 35 | 74 | 77 | 98 |
| `test/call-map.test.ts` (trace, governance and export cases, mutants) | 150 | 315 | 330 | 420 |
| `test/operations.test.ts` | 60 | 126 | 132 | 168 |
| `test/resume.test.ts` (INJ-02i's order) | 120 | 252 | 264 | 336 |
| `test/composed-world.ts` (support) | 200 | 420 | 440 | 560 |
| **T95a** | **815** | **about 1,712** | **about 1,793** | **about 2,282** |

- **With the onboarding** (draft 1's form, and the revision's), T95a priced at 940, about 2,068 at 2.2 times, past about 2,012. The coordinator's ruling 2 for the split (point 1) moved the onboarding (`src/onboarding.ts` 55, the `run` binding's wrapper 10, `test/onboarding.test.ts` 60: 125) on to T95b at this insert.
- **Against draft 1 (845, with the onboarding's 115):** the registration point 15, the governance handle 10, and review 1's export and governance entries 20 and their cases 40 are added; the onboarding and its wrapper leave.
- **Checkpoint:** the call map with its cases, the declarations, the governance handle and the wiring: 435 at the earlier prices, about 957 at 2.2 times (a share of 0.534). **Stop past:** about 1,074 (2,012 × 957 / 1,793).
- **Second measure point** (review 1's), once the composed world parks a run: 635, about 1,397 at 2.2 times. **Stop past:** about 1,568 (2,012 × 1,397 / 1,793).
- **Named move:** none. The onboarding has moved; the call map and the operations do not move (AC3's rule ties them).

### T95b

| file | earlier | 2.1 | 2.2 | 2.8 |
|---|---|---|---|---|
| `src/session-view.ts` | 90 | 189 | 198 | 252 |
| `src/diff-view.ts` | 100 | 210 | 220 | 280 |
| `src/install-summary.ts` | 85 | 179 | 187 | 238 |
| `src/onboarding.ts` (from T95a) | 55 | 116 | 121 | 154 |
| `src/engine.ts` (the health read on `ReferenceEngine`, 10; the `run` binding's wrapper, 10, from T95a) | 20 | 42 | 44 | 56 |
| wiring (`src/index.ts`, the commands through T95a's registration point, the scan's pins) | 20 | 42 | 44 | 56 |
| `test/session-view.test.ts` (scan, mutants) | 90 | 189 | 198 | 252 |
| `test/diff-view.test.ts` (byte check, mutants) | 110 | 231 | 242 | 308 |
| `test/install-summary.test.ts` (with the tunnel's typed refusal and the health cases) | 110 | 231 | 242 | 308 |
| `test/onboarding.test.ts` (from T95a) | 60 | 126 | 132 | 168 |
| test support (the fixture runs) | 55 | 116 | 121 | 154 |
| **T95b** | **795** | **about 1,670** | **about 1,749** | **about 2,226** |

- **Against T95's plan** (deliverables 4 and 5 at 610): the views are 465 here (430 in the plan, plus about 30 of fixture runs for the holds and the shell write without a patch, and 5 of pins), and the install summary 205 (180 in the plan, of which about 30 is the egress reading; plus the health read, 10, and review 1's typed-refusal case and the health cases, 15). The onboarding is 125 (T95's plan priced it at 115 inside its deliverable 1, plus the `run` binding's wrapper, 10).
- **Checkpoint:** the session view, its test, the wiring and the support, then the onboarding and its test: 380, about 836 at 2.2 times (a share of 0.478). **Stop past:** about 962 (2,012 × 836 / 1,749).
- **Named move:** the install summary (205; about 451 at 2.2 times) to T95c. With it, T95b is about 590 (about 1,298) and T95c about 660 (about 1,452).

### T95c

| file | earlier | 2.1 | 2.2 | 2.8 |
|---|---|---|---|---|
| `package.json` (T95 set the floor and `files`; a field only if the target manifest's form needs one) | 5 | 11 | 11 | 14 |
| the target manifest (data in `src`, each helper with its check) | 50 | 105 | 110 | 140 |
| `src/preflight.ts` | 60 | 126 | 132 | 168 |
| wiring (the preflight in `createReferenceEngine`, the scan's pins) | 10 | 21 | 22 | 28 |
| `test/preflight.test.ts` (with the unenforceable-sandbox case) | 70 | 147 | 154 | 196 |
| `test/packed.test.ts` (with the test's own denial module, its self-check, the process record and the missing-sidecar case) | 155 | 326 | 341 | 434 |
| `tooling/test/reference-agent-release.test.mjs` (each `link:` followed to its importer) | 105 | 221 | 231 | 294 |
| **T95c** | **455** | **about 956** | **about 1,001** | **about 1,274** |

- **Against draft 1 (410):** +45. The manifest drops 10, since T95 set the floor and `files`. Review 1's denial self-check and process record add 20 to the packed box, and its link-following adds 15 to the release test. The coordinator's ruling 2 for the split (point 3) adds the missing-sidecar case, 15, and each helper's check in the target manifest, 5.
- **Checkpoint:** packaging, its preflight and the sandbox case: 195, about 429 at 2.2 times (a share of 0.429). **Stop past:** about 862 (2,012 × 429 / 1,001).
- **Named move:** none; nothing moves past T96.

### Across the parts

- **Each part is under about 2,012 at 2.2 times:** T95a about 1,793, T95b about 1,749 and T95c about 1,001.
- **At T95's landing ratios** (1.53 over the whole, 2.02 on its most test-heavy deliverable), the parts would be T95a about 1,247 to 1,646, T95b about 1,216 to 1,606 and T95c about 696 to 919.
- **No merge:** T95b and T95c together price at about 2,750 at 2.2 times, over the START's about 1,750.
- **With T95b's named move taken:** the install summary in T95c makes T95b about 1,298 and T95c about 1,452.

## 6. The contracts that depend on T95, and the notes at each insert

`git grep` over `docs/tickets` at 778a4990 found two contracts whose Depends-on line names T95 (both byte-identical at 71e86025, where `docs/tickets` differs from 778a4990 only in `DEFERRALS.md`): T96 (`097_T96__headless-and-ci-client.md:5`) and T99 (`100_T99__nft-benchmarks.md:5`). Every other contract naming T95 is earlier in the chain.

| insert | notes appended |
|---|---|
| T95a | T95's (the split, by ruling 1, point 5, with the onboarding at T95b by ruling 2 for the split); T96's (depends on T95a: the call map, the refusal, the resume operation AC4 calls; D-T93a-2's headless half stays T96's, its onboarding half is T95b's) |
| T95b | T96's (depends on T95b: a headless inspect reads the session view; the onboarding's answer port and labels are T95b's) |
| T95c | T96's (depends on T95c: the headless entry joins the packed, preflighted package); T99's (depends on T95c: AC2's packed artifacts) |

T110 (a skeleton until GATE-G1) and the leg tickets T101, T103, T104, T106 and T121 take no note (§ 2, choice 10); each part's § 7 carries their drafter notes.

## 7. Points for the coordinator

**This round's points:**
1. **Point 3(c) binds through the Load list.** This round writes points 3(a) and 3(b) into T95c's contract, as asked. Condition (c), which is to stop with the evidence if the landed supervisor does not answer a missing sidecar with a typed refusal in bounded time, is not restated as contract text. It binds T95c's worker because ruling 2 for the split is on T95c's Load list and its Ruled line. At 71e86025 that refusal is `custody_unavailable` (`deployment/src/supervisor.ts:199`, `:337`, `:449`; `sdk/src/defaults/roles.ts:313–337`), and T95c's deliverable 2 names it with its anchors. If you want (c) in the contract's own words, it fits as one sentence after that bullet.
2. **T95b's checkpoint now comes after the session view and the onboarding** (about 836 at 2.2 times, stopping past about 962), so that the onboarding is measured with the view that shows its label. The named move stays the install summary, to T95c.

**The revision's points, as ruling 2 for the split settled them:**
1. **The onboarding's move:** taken at T95a's insert (point 1). T95a is about 1,793 at 2.2 times and T95b about 1,749. D-T93a-2 is noted at T95a's insert as moved on to T95b and is met at T95b's close.
2. **The packed box's five third-party links:** accepted (point 2). T95c's worker still counts them at its own base, and a different count is recorded, not a stop, if every link is accounted for in the closure.
3. **The sidecar's check:** left to the supervisor's start (point 3). (a) and (b) are applied in T95c's deliverables 1 and 2, AC1, AC2, AC9 and its security cases. (c) binds through the ruling (point 1 above).

**Draft 1's points, as ruling 1 for the split settled them:**
1. **The onboarding's move up front:** not taken then (point 2's (1)). Ruling 2 for the split took it after the re-pricing.
2. **REQ-DX-332's broker mode:** both readings, with U2:671's typed refusal (point 2's (2)). T95b's deliverable 3 and AC3 carry them.
3. **T95c's one tooling test:** confirmed, in the form of T95's graph test, with `tooling/admission/` unchanged (point 2's (3)).
4. **The C0 terminal matrix:** the plain and headless paths on `tooling/pack/targets.json`'s two cells, with every assistive-technology cell listed and none claimed, and a claimed cell without its evidence refused (point 2's (4)). REQ-PLAT-421 is C1. OBS-U2-002 is due in C0 build round 1 "before accessibility claims" (U2:814) but has no evidence yet. The rich terminal is T110's.
5. **No merge of T95b and T95c:** they now price at about 2,750 at 2.2 times, still over about 1,750.
6. **The packed box's counts:** 23 tarballs (`reference-agent`, `sdk` and `sdk`'s 21 workspace peers) and 5 third-party links, anchored at 71e86025.
7. **The parked run's start:** anchored on T95's `run` binding and `LiveRunInputs.sandbox` (§ 4). The form stays the Session's `runs/start` by tag.
8. **D-T95-1's insert note:** the row exists at 71e86025, and the validator run in § 10 places the note.

## 8. Evidence for the design points

- **T95a.** `ENGINE_METHODS` holds 19 C0 methods, with no `runs/fork` or `runs/diff` (`registry.ts:105–254`); `MethodSpec.tier` is "the method's tier in process; every wire binding is C1" (`registry.ts:48–49`); `runs/resume` and `runs/unpark` are `run.control`, rpc-only, C0 (`:191–206`); a registered method with no handler answers `feature_unavailable` (`kernel/src/engine.ts:234`, `:289`, `:301`); `RESUME_REFUSALS` (`run/vocabulary.ts:246`); receipts of resume and unpark last one engine's life (T95's note on T94n.7); `LiveRunInputs.sandbox` takes a test's fixture backend (`composed-engine.ts:122–128`); `sdk`'s parking form (`engine-resume.test.ts:29–74`, `:113–160`); INJ-02i's order (`leg-amendments-r1.csv` line 19); U2:154 (the onboarding) and `bindCodingTask` (`sdk/src/defaults/task.ts:97`).
- **T95b.** U2 §3.3's `DiffView` fields and `workspace-current` as the mutating variant (:202); U2 §3.4's diff row, "missing method disables current-workspace view, not a local shell fallback" (:218); HOST-01q (`leg-amendments-r1.csv` line 11); the write and edit digest pair (`tools/src/coding.ts:109`); the plan binding's `workspaceManifest` (`contracts/src/sources/compose.ts:195`); `supportStatement` (`sandbox/src/support.ts:65`) and `checkProbe` (`provider.ts:194`); `BROKER_ENFORCEMENT` (`egress/src/broker.ts:98–106`), `checkEnforceability` (`enforce.ts:41`), the presets (`presets.ts:26–30`, `:82–110`); `status()` (`sdk/src/defaults/live.ts:131`).
- **T95, at 71e86025.** § 4's anchors; `docs/build/runs/T95.md` and `docs/build/pr/T95.md` (§ Size: 1,478 lines, with ratios of 0.95, 1.65, 2.02 and 1.53); ADR-367 to ADR-369; DEFERRALS' D-T95-1 to D-T95-3, D-T93a-2, D-T22-1 and D-T76-3 with their close notes of 2026-12-09T16:37:20Z; the chain notes' T95 section (`_coordinator/2026-12-09-chain-notes-at-71e86025.md`, SHA256 `b275a68d2f9020b0dcd665d07d876285c6f38b455abee67115363c1038fa41f2`); `sdk`'s `CompositionHost` (`sdk/src/defaults/host.ts:88–92`) and `LiveRunInputs.request.verification` (`composed-run.ts:266–270`); the workspace manifests' `dependencies` for the packed box's 5 third-party packages.
- **T95c.** U2 §8 (:600–647: the launch contract, the artifact metadata, the typed preflight refusals, "Dependencies cannot be fetched to repair them silently", PTY and SEA at C1); `sdk`'s `engines.node` `>=24.15.0` and `files`; `kek-file` the only C0 custody provider (`keystore/src/config.ts:28`); T85a's packed form (`deployment/test/packed.test.ts`); admission's modules (`closure.mjs:96`, `:126`, `:173`, `:341`; `evaluate.mjs:363`, `:376`; `admit.mjs`' `TRUSTED_POLICY_DIGEST`); the chain notes on T14 (`admit.mjs gate` fails closed until T106) and T16 (`LICENSE` and `NOTICE`).
- **The missing sidecar, at 71e86025** (ruling 2 for the split, point 3). `sdk` forks `child/sidecar.mjs` by a fixed URL (`sdk/src/defaults/sidecar.ts:38`) and refuses `custody_unavailable` when the child is gone before it answers (`:41`, `:81`). The custody port answers unavailable when the sidecar does not start or custody does not answer, stopping the child (`sdk/src/defaults/roles.ts:313–337`). The supervisor starts custody first (`deployment/src/supervisor.ts:325`), answers a role not ready as `<role>_unavailable` (`:199`, `:337`), and refuses the start with no later role started (`:423–426`, `:449`).

## 9. The PHASE LOG lines' byte counts

UTF-8, newline excluded. "Filled" puts `2026-12-09` for `<date>`, `71e86025` for `<base>` (the revision START's fill for T95a, and an eight-character stand-in for T95b's and T95c's bases), each part's chain tip at its insert for `<chainTip>` (`stevenvitali/heniochos-spec1-t95`, `-t95a` and `-t95b`), and `2` for `<rounds>`. D-T95-1 is now literal.

| part | as written | filled | limit |
|---|---|---|---|
| T95a | 1,566 | 1,587 | 2,048 |
| T95b | 1,760 | 1,782 | 2,048 |
| T95c | 1,500 | 1,522 | 2,048 |

## 10. The validator's run

One run of `check-build-memory.sh`, in the foreground and in tree mode, at 2026-12-09T17:24:49Z, after ruling 2 for the split was applied (the revision's ran at 2026-12-09T17:10:38Z with the same result, and draft 1's at 2026-12-09T14:53Z over 778a4990). It ran over a fresh `git archive` of 71e860257491f2e16935cfde2aabe645bd8186cd in the drafter's scratch directory, with TMPDIR and `--json` in scratch and a `mktemp` shim first on PATH.

**What was placed:**
- the three chain rows after row 96;
- the three contracts;
- T95a's insert lines:
  - its Plan extensions line, at the section's end;
  - its PHASE LOG line, after T95's `done` line;
  - the CURRENT STATE edit (`nextTicket` T95a, `updatedAt` 2026-12-09T17:24:49Z);
  - T95's and T96's amendment notes, each after its contract's last note;
  - D-T95-1's and D-T93a-2's insert notes, each at the end of its row's status cell.

`<base>` was filled as `71e86025`, `<chainTip>` as `stevenvitali/heniochos-spec1-t95`, `<rounds>` as `2`, and `<date>` from the drafter's clock in each record's form.

**Result:** exit 0 and no violations, with 116 warnings.
- 109 match the 109 lines of `BUILD/tools/accepted-warnings.txt`, each of which occurred.
- 7 are new, all of them expected: the seven `reqindex` lines of § 6 in each part's `ledger-lines.md` (T95a's REQ-DX-301 and -302; T95b's REQ-DX-311, -312 and -332; T95c's REQ-DX-309 and -328).
- Draft 1's `ledger` warning is gone: at 71e86025 T95 has landed, so `nextTicket` T95a is the lowest chain row not landed.

No other warning appeared. The copy was deleted after the run.

## 11. This revision's changes, by file and line

Line numbers are the revised files' as frozen at `rev-1/`; each changed line is compared with `r1-applied/`. **Throughout** (step 1): ADR-369, ADR-370 and ADR-371 became ADR-370, ADR-371 and ADR-372 (ruling 3 for T95, point 4), and `<D-T95 row>` became D-T95-1. Every "expected" on an ADR number or a path is gone.

**`T95a/096a_T95a__call-map-and-resume-operations.md`**
- 16, 23: what landed (PR #172, close 71e86025, ADR-367 to ADR-369); ADR-370 amends ADR-367.
- 32–33, 35: the Load list takes ruling 3 for T95 and ruling 1 for the split; T95's ADRs and run ledger.
- 41, 47–48: code cited at 71e86025; T95's files with their anchors, and `edgeRules` :83, :90 and :91–92.
- 59: explain's `definitions.get` is served by T95's `definitions` leaves.
- 62: the command tree as built, and the registration point this ticket adds (ADR-370 amends decision 6).
- 72–73: the composed world over T95's `world` and `reference`; the onboarding answer through the `run` binding (amends decision 2).
- 75, 77: deliverable 4's boundary (two peers, the `testkit` dev edge as the one exception, the stops); the census.
- 95, 97, 105, 113: AC5's pins, AC7's D-T95-1 note, lv11's scope-104, AC9's ADR-370 and the decisions it amends.
- 126: the invariants restated. 146–157: "What this ticket builds on from T95" replaces "What this ticket needs".
- 173, 178–179, 181: REC.2; Ruled adds ruling 3; the anchors list (`engine-resume.test.ts` :29–74; T95's files).
- 190–200: the size table re-priced and the checkpoint (957/931; 1,397/1,359), with the onboarding's move named.

**`T95a/ledger-lines.md`**
- 3–4, 6, 8, 12–14: form and fills at 71e86025; D-T95-1 defined; the rulings list.
- 21, 27, 30–31: the chain row; the Plan extensions line re-priced, and the variant if the move is taken at the insert.
- 41, 46, 53–54: CURRENT STATE's other fields; the PHASE LOG line; where each amendment note goes at 71e86025.
- 60, 65, 71: the T95 and T96 notes (ADR numbers, D-T95-2 named).
- 83, 95, 105, 108, 114: the D-T95-1 heading and the other rows at 71e86025; the close notes' ADR-370.
- 122–123, 143, 162: the kind-V rows' ADR; the drafter notes for SD-166's three ADRs and for REC.2.

**`T95b/096b_T95b__session-diff-and-install-views.md`**
- 16, 23, 32–33, 35, 41, 47–48: what landed, ADR-371, the rulings, the contracts, code at 71e86025, T95's files.
- 66, 69–70: the install summary through T95a's registration point; both readings by ruling 1 for the split, point 2's (2).
- 73, 88, 90, 92: deliverable 4's two peers; AC4's pins; AC6's D-T95-1 note; AC8's ADR-371 (amends decision 5).
- 106, 125–129: the invariants; "What this ticket builds on", with the health read it adds.
- 145, 147–148, 150: REC.2; Ruled; the anchors list.
- 159–168: the size table re-priced (1,474) and the checkpoint (561/766).

**`T95b/ledger-lines.md`**
- 4, 8, 13–14: the date rule; D-T95-1 defined; ruling 3 and ruling 1 for the split replace the pending ruling.
- 21, 27, 30: the chain row; the Plan extensions line (ADR-371, the tunnel's typed refusal, the health read, two peers, 1,474 and 766); the move variant's size.
- 46, 56: the PHASE LOG line; T96's note (ADR-371).
- 68, 84, 87, 93–95, 138: the D-T95-1 headings and close note; the kind-V rows; REC.2.

**`T95c/096c_T95c__packaging-and-release-admission.md`**
- 16, 23–24, 33–34, 36: what landed; D-T95-1 flipped; the rulings; the contracts and ADRs.
- 40, 42, 47–48: code at 71e86025; `sdk`'s host port; T95's files.
- 56: the manifest as T95 set it (review 1's C:1 text, re-anchored).
- 67, 69–70, 77–79: the preflight through the host binding (the sidecar left to the supervisor's refusal; amends decision 2); the packed box's 23 tarballs and 5 third-party links; the tooling test by ruling 1 for the split, point 2's (3).
- 96, 98, 100, 113: AC5's pins; AC7's flip; AC9's ADR-372; the invariants.
- 132–133, 136–137: "What this ticket builds on"; additions stay in `reference-agent`.
- 153, 155–156, 158: REC.2; Ruled; the anchors list.
- 168–177: the size table re-priced (957) and the checkpoint (418/879).

**`T95c/ledger-lines.md`**
- 4, 8, 13–14: the date rule; D-T95-1, flipped at this close; ruling 3 and ruling 1 for the split.
- 21, 27: the chain row; the Plan extensions line (ADR-372, the exact runtime closure, the C0 matrix, two peers, 957 and 879).
- 46, 56, 62: the PHASE LOG line; T96's and T99's notes (ADR-372).
- 74, 88, 90, 93: the D-T95-1 headings; the flip's status-cell form, as D-T76-3's at T95's close; the close note.
- 101, 123, 131: the kind-V row; the T110 note (AT cells listed, none claimed); REC.2.

**`notes.md`**
- 5–6: the revision's header.
- 21, 23–24: choices 5, 7 and 8, as settled.
- 37, 40: § 3's ADR numbers.
- 47–79: § 4, rewritten as what each part builds on from T95 at 71e86025, with the table of additions.
- 80–149: § 5, re-priced by file, with T95's landing ratios.
- 153: § 6, read at 71e86025.
- 163–178: § 7, this revision's three points and draft 1's eight, settled.
- 182, 184: § 8's evidence (the `engine-resume` anchors; T95 at 71e86025).
- 187–195: § 9's byte counts. From 197: § 10, this run; § 11, this list.

**Review 1's replacements whose substance changed** (each kept, with its finding met):
- C:1, T95c's manifest: re-anchored to the manifest as T95 set it (`files`, the floor, two peers, no `bin`).
- C:2, T95c's preflight: the host facts come through the host binding, and the sidecar check is left to the supervisor's typed refusal (§ 7, point 3).
- A:2's `engine-resume.test.ts` anchor: read as :29–74 in T95a's anchors list, matching the parking form's lines.
- T95a's checkpoint: review 1's second measure point kept, re-priced (1,397, stopping past 1,359).

## 12. Ruling 2's changes, by file and line

Line numbers are the live files'; each changed line is compared with `rev-1/`. Points 1, 3(a) and 3(b) of the coordinator's ruling 2 for the split are applied. Each file that cites the ruling gives its path and SHA256, and no review 1 replacement changed beyond the onboarding's move.

**`T95a/096a_T95a__call-map-and-resume-operations.md`** (point 1)
- 17, 22, 24: the gap, the list and the ADR line drop the onboarding. ADR-370 amends ADR-367 for the started engine and the tree only. The items' source records the move.
- 32–33, 39–40, 48: the Load list. Ruling 2 is added. U2 §3.2 is dropped, ADR-294 is narrowed to decision 3, and the rows are D-T95-1 only.
- 72–73: the onboarding deliverable is removed, and the versions deliverable is now 3.
- 81, 86, 93–96, 104, 111: out of scope (T95b's onboarding); the onboarding's AC is removed and AC4 to AC8 renumbered. AC6 drops D-T93a-2's note, and AC8 drops the onboarding's labels and decision 2.
- 127, 155, 168: the invariants (AC5); the ADR's consumers; the onboarding's security case is removed.
- 176–179: Ruled (ruling 2); the points left (no answer port); the anchors (no `composed-run.ts` or U2 :154).
- 190, 192, 195–197: the size table without the onboarding (815; about 1,793 at 2.2 times); the checkpoints stop past about 1,074 and about 1,568; no named move.

**`T95a/ledger-lines.md`** (point 1)
- 14–15, 22, 28, 30, 45: ruling 2 joins the rulings list. The chain row, the Plan extensions line and the PHASE LOG line drop the onboarding and give the new sizes, and the move-variant paragraph is removed.
- 60–61, 70: the T95 note's T95a and T95b bullets; the T96 note (the onboarding half is T95b's).
- 85, 91: the insert notes. D-T95-1 records the move, and D-T93a-2's onboarding half moves on to T95b.
- 107, 109: the D-T95-1 close note; the D-T93a-2 close note and its move line are removed.
- 130, 136, 141: the drafter notes for T95b, T96 and T110.

**`T95b/096b_T95b__session-diff-and-install-views.md`** (point 1)
- 5, 14, 17, 23–24, 26: Depends on (T93a); the goal, the gap, the list, ADR-371's amendment (entry and started engine) and the items' source.
- 35, 41–42, 44, 49–50: the Load list. Ruling 2 is added, with U2 §3.2, ADR-294 decisions 3 and 6, `sdk`'s definitions and `bindCodingTask`, `LiveRunInputs.request.verification`, T95's `run` binding and tags, and D-T93a-2.
- 75–76: deliverable 4, the onboarding (ADR-371 amends decision 2); the versions deliverable is now 5.
- 82, 84, 91–96, 113: out of scope (T96's and T110's); AC4 is the onboarding, and AC5 to AC9 are renumbered. AC7 adds D-T93a-2's note, AC8 cites T95a's AC7, and AC9 adds the onboarding's form and decision 2. The invariants cite AC6.
- 129, 131–132, 134, 149: design point 5; what it builds on (the `run` binding); the ADR's consumers; the onboarding's security case.
- 153–155: Ruled (ruling 2); the move-variant line is removed; the points left (the answer port); the anchors.
- 167–168, 170, 172, 174–176: the size table with part 4 (795; about 1,749 at 2.2 times); the checkpoint after the session view and the onboarding (about 836, stopping past about 962); the named move's prices.

**`T95b/ledger-lines.md`** (point 1)
- 14–15, 22, 28, 30, 45: ruling 2 joins the rulings list. The chain row, the Plan extensions line and the PHASE LOG line add the onboarding and give the new sizes, and the move-variant paragraph is removed.
- 55, 70, 73: the T96 note (the onboarding is T95b's); the D-T95-1 insert note; no D-T93a-2 note at this insert.
- 86, 89–94: the D-T95-1 close note; the D-T93a-2 close note, now this ticket's.
- 123, 128: the drafter notes for T96 (D-T93a-2) and T110 (the answer port).

**`T95c/096c_T95c__packaging-and-release-admission.md`** (points 3(a) and 3(b), and point 1's cascade)
- 16, 21, 35, 85: what landed and the out-of-scope list (the onboarding); the packed box's line; ruling 2 in the Load list.
- 63: 3(b), the helper manifest names each helper's check, with the sidecar's as the supervisor's start.
- 68: the preflight refuses a missing sandbox helper, and the sidecar is left to the supervisor by ruling 2.
- 72: 3(a), the missing-sidecar case: the supervisor's registered refusal (`custody_unavailable` at 71e86025, anchored) before the store or the engine starts, nothing fetched, installed or substituted, and every child reaped.
- 94–95, 101–102, 151: AC1 and AC2 (the sidecar case and its mutant); AC8 cites T95a's AC7; AC9 adds the missing sidecar's refusal; the security case.
- 158–159, 161: Ruled (ruling 2, points 2 and 3); the named move's whole (about 1,452); the anchors (`roles.ts`, `supervisor.ts`).
- 171–172, 174, 176, 178–180: the size table (455; about 1,001 at 2.2 times); the checkpoint (about 429, stopping past about 862).

**`T95c/ledger-lines.md`**
- 14–15, 22, 28, 47: ruling 2 joins the rulings list. The chain row, the Plan extensions line and the PHASE LOG line add the sidecar case and give the new sizes.
- 57, 63: the T96 note (the missing-sidecar refusal); the T99 note's path is no longer marked "expected".
- 94, 128: the D-T95-1 flip note puts the onboarding at T95b; the T106 drafter note adds the missing-sidecar refusal.

**`notes.md`**
- 7–8: this round's header.
- 24, 38: choice 6 (D-T93a-2 noted at T95b's close); the moved-items row (T95b).
- 78, 81: § 4's additions; the `run` binding's wrapper is now T95b's, and T95c's helper entries and missing-sidecar case are added.
- 83–153: § 5, re-priced by file for the move and the sidecar case.
- 161–162: § 6's notes.
- 167–186: § 7, this round's two points and the settled points.
- 194: § 8's sidecar evidence.
- 202–204, 208, 216, 231: § 9's byte counts; § 10's run; § 11's line-number qualifier. From here: § 12, this list.

## 13. The coordinator's edit before review 2

- **T95c's contract, deliverable 2's missing-sidecar bullet:** after "none is left alive when the refusal answers.", the coordinator added one sentence that restates ruling 2 for the split, point 3(c), in the contract's own words: if the start does not answer with a registered refusal in bounded time, the worker stops with the evidence and the smallest change, and never works around it. This answers the drafter's point 1 in its third return.
