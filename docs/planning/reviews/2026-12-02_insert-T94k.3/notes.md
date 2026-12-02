# T94k.3 — drafter's notes

The T94k.3 insert drafter (Claude Code, claude-opus-5-5, xhigh) wrote these from 2026-12-02T11:50:04Z to about 12:20Z, as a scoped decompose-spec mode=extend, Phase 3 only. It read the repository at 3470521 (T94k.1's close, PR #134) with `git show`, `ls-tree` and `grep`, one file at a time. No build, test or install ran, nothing was committed, and the build worktree was not read.

## 1. Inputs

- **The START,** `_coordinator/2026-12-02-T94k.3-drafter-start.txt`, SHA256 `8bb7b294…a887a55b25`, matched before it was read.
- **Every work file it names** matched at 2026-12-02T11:50:04Z, before any was read:
  - ruling 5 for T94k `7665b5f4…e5691`, ruling 4 for T94k `a8864125…104`, ruling 2 for T94i `c6c88de6…28c1aa`;
  - T94k's review 1 `77b0f934…0cba0` (also committed at 3470521 under `docs/planning/reviews/2026-12-02_insert-T94k/`, same hash);
  - T94k.2's draft `4aba281e…86c5f` and notes `defe0b9e…bae0bae`;
  - for seams only: T94l `1f5d62b0…252f518`, T94m `d794ef01…8441f`, T94n `f8eecd54…4fea`;
  - the chain notes `8b7199c1…5a505` and the accepted-warnings list `87ec8f70…501e` (62 lines).
- **Read at 3470521:**
  - T94k's review record: `notes.md` (SHA256 `18ac760c…bd3e42`, matching the START) in full, § 11 at lines 285–382 as the base; `review-1.md`, `review-2.md` and `README.md`;
  - T94k.1's committed contract in full and its review record's `README.md`, with its `notes.md` by grep; T94k's committed contract in full; T94's contract (deliverable 5, AC5 and its notes); T94i's review notes (§ 2 and § 11);
  - ADR-296 in full; ADR-310, ADR-313 to ADR-321 by grep for the census and in part; ADR-319 in full;
  - the DEFERRALS rows D-T94-3, D-T26-1, D-T94-1 and D-T94g.1-1 with every note, and D-T26-4 and D-T90-1;
  - the manifest's invariants, operating rules, chain rows 95 to 96, the index rows for REQ-DX-110 and REQ-DX-330, and Plan extensions; the LEDGER's CURRENT STATE and PHASE LOG tail;
  - the run ledgers T94i, T94k and T94k.1 by grep (sizes, gate timings);
  - the code § 3 cites: `compose/src/census.ts`, `intercept.ts` and `assemble.ts` in part; `tooling/kits/census.mjs`, `tooling/graph/example-run.mjs` and `tooling/test/composition-census.test.mjs`; `kernel/test/census.ts`; `sdk`'s `assembly.ts`, `coding.ts`, `overlays.ts`, `conversation.ts`, `composed-run.ts` (in parts), `run-instructions.ts`, `run-trust.ts`, `host.ts`, `live.ts` and `index.ts`; `sdk`'s tests `live-support.ts`, `live-safety.test.ts`, `no-network.ts`, `composed-support.ts` (head), the two T94k mutant files; `tooling/api/semver.mjs`;
  - the spec rows REQ-DX-110, REQ-DX-330, REQ-KRN-224, REQ-ARCH-917, REQ-PLAT-408 and REQ-SCOPE-301 (spec SHA256 `116c9cc4…6cafb36`).
- **The template** `~/agent-skills/skills/build-memory/templates/ticket.md`, the decompose-spec skill (the run-time insert paragraph, Phase 3, "Cite, don't copy"), and the validator's rule summary and stamp logic.
- **Not read:** the build worktree, `.env`, `local-only-docs/`, the term list, T94k's and T94k.1's ledger-lines work files (not pinned), and the coordinator's ruling 0 for T94k.2 (cited only as the START names it).
- **One input changed during the run.** At the dry run's comparison (2026-12-02T12:16:43Z) the accepted-warnings list had 63 lines, SHA256 `078e9bb2…6bc8a`. Its first 62 lines still hash to `87ec8f70…501e`; line 63 is T94k.2's `reqindex` line. The comparison used the 62 pinned lines (§ 8).

## 2. Choices

1. **One contract, adapted from § 11, in T94k.1's committed form.** § 11.1's deliverables 6 and 7 are this contract's deliverables 1 and 2, the bypass-mutant case its deliverable 3, and host safety, the seam and records 4 to 6. § 11.2's AC5 splits into AC1 (the census) and AC2 (the conversion); AC3 is the bypass mutant. § 11.3's ADR item is AC7.
2. **Each § 11 citation re-cited at 3470521.** `compose`, `tooling/` and `kernel/test/census.ts` are unchanged since dc38632 (`git diff --stat dc38632 3470521`), so their lines stand. `sdk`'s `composed-run.ts` moved: the per-run fillers are now :725–803 (§ 11.1's :698–753), the assembly :818–830, the env :1513–1520 (§ 11.1's :1318–1325). `kernel.ts` moved by T94k.1: `budget` :1109, `model` :1405, `decide` :1812, `effects` :1891–1918, `exec` :1910–1911. `test/live-support.ts` imports `vitest` at :26 (was :25).
3. **The module may import `sdk`'s own test modules.** § 11.1 says the module "imports only package entries". The gate's `transpileInto` transpiles every source file of the module's program under `test/` (`example-run.mjs:99–126`), so a sibling module (the world, the no-network guard) loads in the child as long as none imports `vitest`. The contract allows that, and has `test/census.ts` load `test/no-network.ts` first, whose imports are `node:` modules only. That is host safety the base did not state.
4. **R9's last clause, restated with its evidence.** R9 says the env is "never merged with `buildRun`'s env, so each removed seam's mutant fails". At 3470521 a seam mutant fails by compose's form whatever the run does: `censusRun` reports each seam from the fixture's full set, so a removed seam reads 0 calls (`compose/src/census.ts:238–242, :294, :128–131`), and the report fails (`:137–142`). The rule still matters: an env merged with the run's own would let the run complete over its uninstrumented seams, so the base run's counts would not show the seams bound. The contract keeps the rule and states why it holds (deliverable 1, "The census path"); AC7 has the ADR record the seam mutants' reading (§ 6, point 2).
5. **The subject's bound plan.** compose assembles from `subject.bound` (`census.ts:250–254`), and the kernel's binder refuses another plan's assembly `digest_mismatch` (chain notes, T90). So the contract has the subject bind each cell's compiled plan with the census host's implementation digests, whose digest equals `buildRun`'s compile (`composed-run.ts:445–449`). `planStore` is an in-memory map per run (`run-parts.ts:80–96`), so the binding is data.
6. **The bypass mutant's form.** `.fillers` is gone since T94k (ADR-319 decision 4), so "restored" now means a mutant that reads the set past compose's guard. ADR-319's not-taken alternative ("Getters for the run's read") is that read: the holder's members are getters, which `intercept` passes through uncounted (`intercept.ts:31–37`). T94k.2 adds a second read through the same filler (its draft, deliverable 4), so the mutant covers every read through `composed-run.ts:838`. The form (a `vi.mock` of `instructionsFromAssembly`, in T94k's mutant-file form) is the worker's, recorded in the ADR.
7. **D-T94g.1-1 joins the close notes.** § 11.5 names D-T94-3, D-T26-1 and D-T94-1. D-T94g.1-1's notes of 2026-12-02 (T94k's insert and its close) make its census close for `instructions` T94k.3's, so it takes a close note too, staying OPEN for cuts 2 and 3 (T94n's).
8. **REQ-PLAT-408's invariants.** D-T26-1's done-when names "the decision, checkpoint and budget invariants". compose's report fails unless they hold (`census.ts:80–106, :137–142`), so AC1 and the first test name them.
9. **Two stamped ids, form A.** The START asks this insert to stamp REQ-DX-110 and REQ-DX-330 as parts. REQ-DX-330's part is the census, which closes it at fixture; REQ-DX-110's is the census option. The `## Requirement IDs` section names no other id, so the validator gives exactly two `reqindex` lines (its stamp logic reads only that section).
10. **No amendment notes and no DEFERRALS notes at insert** (§ 4.3). T94k's insert routed every committed census line and row to T94k.3 already, and a note that repeats a landed one breaks the date rule (ruling 5 for T94k, point 4).
11. **The scan's `TESTS`.** The census's world builds a host port, so `test/census.ts` and any world module join `live-safety.test.ts`'s `TESTS` (:144–150), where a host port with a production reader, `homedir` or `process.env` fails. It is one landed-test edit, named in AC5's exceptions.

## 3. The seams

### 3.1 The census's reach through T94k.2

- **The cells** (`assembly.ts:154–168`): the reference agent (seven instances: control, `assemble`, `compact`, `coding-tools`, `output`, `instructions`, `tests-pass`; `coding.ts:97–159`); A1 drops `compact` (`overlays.ts:26–30`); A3 drops `tests-pass` and rebinds control to `toolLoop` (:32–42); the conversation definition does the same under its own identity (`conversation.ts:31–44`). Eight kinds in all.
- **The slots and seams,** each a mutant (`census.ts:303–306`): 7 + 5, 6 + 5, 6 + 5 and 6 + 5, so 13, 12, 12 and 12 runs: 49 runs, 45 mutants. The composed env binds `sink` (rejecting), `decide`, `budget`, `model`, `effects` and `exec`, and no `spawn` (`composed-run.ts:1513–1520`; `contracts/src/harness/seams.ts:50–59`). The kernel never calls `env.sink` (grep of `kernel.ts` at 3470521: no `env.sink`).
- **T94k** (ADR-319 decision 4): the context plane reads `filler?.current()?.set` (`composed-run.ts:1141`), the filler from `instructionsFromAssembly(assembled.value)` (:838), so compose counts it (`assemble.ts:229`).
- **T94k.1:** the late member is bound only with servers (`composed-run.ts:598`). `runTrust` reconciles nothing without a configuration (`run-trust.ts:57–59`), `{ part: "trust" }` is part-only (`composed-run.ts:465`), and `checkAdmissionStore` runs in the pre-header seam on the admission root's path (`run-admission.ts:159–168`). `offersInstall` runs in `surfaceOf` on every compile. None adds a census row or seam; their part exports are registered entries.
- **T94k.2** (its draft, deliverable 4, :166–171): `runAdmission`'s `late` on every fresh run; `lateAdmission` then connects no server, extends nothing, records the first surface and runs the static prefix over `filler?.current()?.set`. One more counted call per fresh run, no `RunEnv` seam (the member is `KernelDeps.admission`'s, `kernel.ts:1147–1148`), and the static budgets seam is unset in a shipped run (its draft :173), so nothing is refused. Skills: no shipped cell names a selection (its draft :96). MCP list changes: no connection.
- **Mutant interplay:** with `instructions`' slot removed, `filler` is undefined, both reads find no set, the run proceeds, and the row reads `unexercised`, so the mutant fails. With `context/assemble@1` removed, the projection and the static prefix have no assembler, so the run fails, and the mutant fails.

### 3.2 The census path

- compose's order: `fixture()` (sync), the seams instrumented, `assemble(subject.bound, { components, seams, sinks })`, then `run(assembly, seams)` (`census.ts:234–276`). The subject's components are read at the assembly, before `run`, so `buildRun`'s per-run fillers (the coding tools over the run's root, fence and store; the validator over the run's gate and broker; the set holder) must exist as components before the run builds them. Their inputs are late-bound (`liveFence`, `store.writer()`, `command`, `setHolder`), but compose reads `components` synchronously before `run`, and the validator reads `exec.placement` and `contextOf(run)` as it is built (`composed-run.ts:670–673, :729–739`), so compose takes forwarders the option binds at the build (review 1, finding 1).
- The fixture's seams must exist before `buildRun` builds the run's own, so they forward to the run's seams at call time (§ 11.1, "each forwarding to the run's seam").
- compose calls `fixture()` once more per cell to list the seams (`census.ts:305`), so a fixture's world is built on first use (`kernel/test/census.ts:409–411` hands its world over through `current`).
- **The option's form and the version.** A new export is `export-added` (`semver.mjs:188–191`), a patch in 0.x; a member on `ComposedRunRequest` or `ComposedRunDeps`, or a changed `startComposedRun` signature, is `signature-changed` (:175–181), a pre-1.0 major (:16–18). `BuildOptions` is not exported from `src/index.ts` (:52–157). A new export joins `test/reexports.test.ts`'s `ASSEMBLY` set (:155).

### 3.3 The world and the cap

- **Why built whole.** `test/live-support.ts:26` imports `vitest`, and `composed-support.ts` imports it (:47), so neither loads in the gate's child (`transpileInto` writes no `node_modules`; a bare `vitest` resolves from the temp directory and fails). The child's prelude maps only first-party specifiers (`example-run.mjs:82–88`).
- **Its parts at 3470521:** `createMemoryStore` (`ledger/src/index.ts:84`) and `testKeystore` (:233); `createFakeExec` and `createFakeProbe` (testkit); `replayExchanges` (model); `LiveCoreComposition`'s five fields the run uses (`live.ts:88–110`: `store`, `model`, `sandbox`, `keystore`, `egress`) as stand-ins; `EgressBrokerHandle` (`egress/src/client.ts:238–282`, 14 members, as review 1, finding 3, counted; T94k's review 1 had 25) and `CustodyKeystore` (`keystore/src/keystore.ts:174`). The model route's builder is not exported from `sdk` (`index.ts:92–97` exports `MODEL_ROUTE` and `modelRoutePolicy` only), so the world builds its route over `model`'s client, as `test/program.ts` does (ADR-296 decision 8).
- **The cap.** The gate's child runs under `CHILD_TIMEOUT_MS`, 60 s (`example-run.mjs:91`, `:162–187`), and each real-tree case under the describe's 60 s (`composition-census.test.mjs:47`). Four real-tree cases (:54, :130, :143 and deliverable 2's) each run every composition's census, the kernel's (0.43 s, chain notes T90) and `sdk`'s 49 runs. At recent gates the composition census file took 2.3 to 29.5 s with the kernel's census alone (T94i: 23.8/29.5 s; T94k: 3.0/2.3 s; T94k.1: 2.3/5.4 s), so under load the file slows several times over. R16's 6 s per 13-run cell is about 0.46 s a run.

### 3.4 The later drafts' census lines

Ledger lines § 8 gives each, line by line. In brief:
- **T94l:** :16, :279 and :408 name T94i for the census, and :329's "T94's to T94k's tests" reads T94k.3. :408's "The census still matches an egress permit carrying an extra requirement kind" may mean T60's credential census; its drafter re-confirms.
- **T94m:** :16 (by order), :206, :236 and :351 name T94i.
- **T94n:** :16 (by order), :177, :178 (REQ-DX-330 "stamped whole at T94i"), :204, :228 and :341 name T94i.
- **T94k.2's draft** names T94k.3 throughout (:17, :89, :96, :215, :217, :231, :251, :362, :370).

## 4. The row-by-row binding table, and the greps

### 4.1 The binding table

Evidence at 3470521. "D" is this contract's deliverable.

| row | what it asks | the seam | evidence | here |
|---|---|---|---|---|
| D-T94-3 (`DEFERRALS.md:504`) | each cell's component list against its census; REQ-DX-330's census part | `CompiledPlan.components` against the report's rows | `assembly.ts:140–145`; `census.ts:117–126`; `digests.test.ts:88`; ADR-296 decision 10 | D1 |
| D-T26-1 (:128) | REQ-PLAT-408's census of the reference agent, with the invariants and its mutants (fixture half) | the census path; compose's invariants | `census.ts:80–106, :137–142, :301–316` | D1 |
| D-T94-1 (:502) | the census over every shipped cell, its mutants, the list check, krn-224's conversion, REQ-DX-330's close | `test/census.ts`; the gate | `census.mjs:101–209`; `composition-census.test.mjs:129–148` | D1, D2 |
| D-T94g.1-1 (:514) | the census close for `instructions` | the set holder's counted `current()` | `composed-run.ts:838, :1141`; `intercept.ts:20–45`; ADR-319 decision 4 | D1, D3 |
| T94's D5 and AC5, census half | the census over every shipped definition and overlay, a call site and evidence per bound part, the mutant failing, the list matching | the census path | T94 contract :38, :54; ADR-296 decision 10 | D1 |
| T94k's D1, its fourth test | the bypass mutant | the filler's read | `composed-run.ts:838, :1141`; ADR-319, "Getters for the run's read" | D3 |
| T94k's D6 (§ 11.1) | the census | — | T94k notes § 11.1 | D1 |
| T94k's D7 (§ 11.1) | krn-224's conversion | the real-tree cases | `composition-census.test.mjs:47–60, :129–148` | D2 |
| T94k's AC9, second ADR (§ 11.3) | the census ADR | — | T94k notes § 11.3 | AC7 |
| REQ-DX-330 | its stamp, close at fixture and accepted-warning line | form A | `00_MANIFEST.md:818`; spec:4119 | Requirement IDs; ledger § 7 |
| REQ-DX-110 | the option's part | form A | `00_MANIFEST.md:691`; spec:4472 | Requirement IDs; ledger § 7 |
| ruling 4 for T94k, point 4 | the cap, never raised, no module per cell | the stop rule | `example-run.mjs:91`; `composition-census.test.mjs:47` | D1, D5, Out of scope |
| review 1, R9 | the census path | `buildRun`'s fillers, the assembly, the env | `composed-run.ts:725–803, :818–830, :1513–1520`; `census.ts:250–273` | D1 |
| review 1, R16 | time one cell first | the gate's child | `composition-census.test.mjs:54, :130, :143` | D1, D5 |
| START: the reach | T94k, T94k.1 and T94k.2 each named | as § 3.1 | as § 3.1 | Goal |
| D-T26-4 (:131), D-T90-1 (:472) | krn-224's LV-11 legs | — | their rows | Out of scope |

**The shipped cells, re-confirmed:** no skill, `tools-mcp`, trust, content-release or governance component in `CODING_COMPONENTS` (`coding.ts:97–159`), A1, A3 (`overlays.ts:26–42`) or the conversation definition (`conversation.ts:31–44`).

### 4.2 The ADR-296 decision 10 entries, re-confirmed

`assembly.ts` imports `toPlan` (compose, :27–33), `assemble` and `summarizeOldest` (context, :34–39), `toolLoop` and `verifyRetry` (strategies, :41) and `present` (tools, :42), and each is used in `fillerOf` or `compileDefinition`. `src/index.ts` re-exports `./defaults/assembly.js` (:52–62), so `callSites` reaches it.

### 4.3 The amendment grep

`git grep -n -i census` over `docs/tickets/` at 3470521, each line naming a T94 ticket:
- **Covered by a landed 2026-12-02 note routing the census to T94k.3:** T94 (:123), T94a (:629), T94b (:545), T94c (:554), T94d (:418), T94e (:608), T94f (:772), T94g (:529), T94g.1 (:399), T94h (:472), T94i (:392), T94j (:659), T94j.1 (:494) and T100 (:101). Every body line in them naming T94i or T94k for the census (for example T94b :273, :309, :479; T94j.1 :31, :277, :429) is re-routed by an earlier note to T94k and then by that note to T94k.3. T94j.1's note names its lines (:31, :277, :321, :429).
- **T94k's and T94k.1's contracts** name T94k.3.
- **The split's parent, T94:** T22 :96; T26 :14, :53, :67, :103; T77 :41; T90 :42; T90b :59; T93 :39, :75, :77; T93a :87, :230, :302, :413, :460, :468. Not noted, as T94i's and T94k's inserts did not note them (§ 6, point 4).
- **Other censuses** (the schema census, the credential census, the docs census join) are out of this scope.

## 5. The size by file

Priced on round 2's evidence (START): an `sdk` case about 46 lines; source and support at 1.75 to 2.2 times their plan, middle about 1.975.

| file or group | plan | low | middle | high |
|---|---|---|---|---|
| `test/census.ts`: the world, built whole | 230 | 403 | ~455 | 506 |
| `test/census.ts`: four cells and their scripted exchanges | 90 | 158 | ~180 | 198 |
| `test/census.ts`: the oracles (eight kinds) | 30 | 53 | ~60 | 66 |
| `test/census.ts`: the registered entries (about 40) | 35 | 61 | ~70 | 77 |
| `test/census.ts`: the subjects, the option's call, the merge, the export | 55 | 96 | ~110 | 121 |
| `src/defaults/`: the census option | 70 | 123 | ~140 | 154 |
| `sdk` census tests (5 cases) | | 150 | ~230 | 290 |
| the bypass-mutant case (1 case) | | 30 | ~46 | 58 |
| `tooling/test/`: the conversion's case | | 15 | ~20 | 25 |
| the export lists and the scan's `TESTS` | | 5 | ~5 | 5 |
| **total** | | **~1,095** | **~1,315** | **~1,500** |

- **By deliverable:** D1 about 1,250; D2 about 20; D3 about 46.
- **Against § 11.6** (about 1,150): the world is priced at about 455, not 350. It replaces the stores, the route, the sandbox provider, the authority layer and the request that `live-support.ts` and `composed-support.ts` give every other composed test (`composed-support.ts` is 774 lines, `live-support.ts` 189), plus the broker handle's and keystore's stand-ins that the sidecar gives them. The cases are priced at 46, not 40.
- **Calibration:** T94k landed at 1,191 against its priced 1,190, and T94k.1 at 1,717 against its priced 1,760, both on these prices, so the band is also the landing range. Its top, about 1,500, is under the read budget of about 1,750.
- **No cut is taken.** The conditional plan-check cuts, in order, to T94o: AC1's no-other-kind case (about 46), then the bypass-mutant case (about 46).

## 6. Points for the coordinator

1. **The option's form sets `sdk`'s version.** A new export is a patch (0.12.1, if T94k.2 lands 0.12.0). A member on `ComposedRunRequest` or `ComposedRunDeps`, or a changed `startComposedRun` signature, is a pre-1.0 major (0.13.0), which needs your approval at START.
2. **The seam mutants fail by compose's form** (choice 4). R9's rule is kept, with its reason restated. Whether a missing-binder mutant that cannot survive meets REQ-ARCH-917's "missing-binder mutants that fail" is a reading the ADR marks for REC.2. The census's evidence is the base run's rows, seam counts, invariants and oracles.
3. **D-T94g.1-1 takes a close note** beside § 11.5's three rows (choice 7).
4. **No note at insert.** No contract and no DEFERRALS row needs one (ledger lines §§ 5 and 6). The T94-parent census lines in T22, T26, T77, T90, T90b, T93 and T93a are left as earlier inserts left them; each is one sentence if you want them.
5. **T94k.2's lines are cited from its draft.** T94k.2 changes `composed-run.ts`, so the contract's lines there need a re-cite at T94k.2's close, as ruling 6 for T94k.1 had T94k.1 re-cited at T94k's. The contract names the late member on every run and the static prefix's read by T94k.2's draft; if review changes them, deliverable 1's reach bullet and deliverable 3 follow.
6. **The time cost beyond the cap.** Four real-tree cases each run `sdk`'s 49 runs, LV-11 runs them once more, and the `sdk` suite's census tests run them again. A shared real-tree result would cut the tooling file's time, but it changes landed cases outside this seam, so it is yours.
7. **The accepted-warnings list changed during this run** (§ 1): 63 lines, its 63rd T94k.2's line. The dry run was read against the 62 pinned lines.

## 7. Host safety and writes

- Written only in `docs/planning/work/BUILD/inserts/T94k.3/` (the contract, `ledger-lines.md`, these notes) and the scratch directory `…/scratchpad/T94k.3-draft/`, which is deleted at the end.
- The validator ran once, in the foreground, on a `git archive 3470521` copy under the scratch directory, with TMPDIR, `--json` and a `mktemp` shim inside it.
- No `.env`, `local-only-docs/` or term list was opened. Nothing ran on the network, and no build, test or install ran. Python ran as `python3 -I -B`.

## 8. The validator dry run

- **When:** 2026-12-02T12:14:31Z to 12:16:23Z, one run, foreground, exit 0. Free disk was 34 GiB.
- **The copy** was a fresh `git archive 3470521` under the scratch directory. `tools/apply.py` placed:
  - a stub chain row for T94k.2 (`| 95k | 095k_T94k.2__stub.md | … |`) after T94k.1's row, with a stub contract;
  - this contract, and its row after the stub's;
  - the Plan extensions line, its `<date>` the clock's instant 2026-12-02T12:14:26Z;
  - the PHASE LOG line in the day form, with base `abc1234`, `stevenvitali/heniochos-spec1-t94k-2` and `two`;
  - `nextTicket` T95 to T94k.3 and `updatedAt` 2026-12-02T12:14:26Z.

  No amendment or DEFERRALS note was placed, since none is drafted.
- **Result:** 0 violations and 65 warnings, and the JSON report agrees (violations 0, warnings 65). Against the 62 pinned accepted lines, every one was printed, plus exactly three:
  - `~ ledger: LEDGER nextTicket 'T94k.3' is not the lowest chain row that has not landed ('T94k.2'; …)`, the stub's;
  - `~ reqindex: ticket 095k_T94k.3__sdk-census.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`;
  - `~ reqindex: ticket 095k_T94k.3__sdk-census.md stamps REQ-DX-330 but the manifest index assigns it to 'T94'`.

  The two `reqindex` lines are byte-equal to ledger lines § 7.
- **Cleanup.** The shim held all 17 of the run's temp files in the copy's TMPDIR, and none appeared in the OS temp directory or `/tmp` in the run's window. The copy was deleted at 12:17:04Z.

## 9. Lengths

`wc -c`, without the newline:
- **the PHASE LOG line:** 1,624 bytes as written, 1,649 filled (limit 2,048), with no `|`;
- **the chain row:** 887;
- **the Plan extensions line:** 3,109 as written, 3,123 filled;
- **the contract:** 47,006 bytes, 352 lines. The dry run read it at 46,937 bytes; after it, one Goal sentence gained the eval insert's letters ("lettered T94g then, T94i since the coordinator's ruling 0 for T94c"), which changes no id, dependency, section or row the validator reads.

## 10. Revision 1, at ae1e910 (the coordinator's ruling 1 for T94k.3, review 1)

Revised from 2026-12-02T12:44:20Z. The coordinator's ruling 1 for T94k.3 (`_coordinator/2026-12-02-T94k.3-ruling-1.txt`, `7e60a23b…2c59f06`), this contract's review 1 (`BUILD/inserts/T94k.3/review-1.md`, `038ea4a7…f3ce3ac0`) and ruling 0 for T94k.3 (`_coordinator/2026-12-02-T94k.3-ruling-0.txt`, `32f66653…061a3b2`) each matched before they were read. My three files matched the hashes ruling 1 gives (`28946ec1…0dcc20`, `4c18ae58…116b1b`, `1ffb5d49…ef0f6e3`), and were copied to scratch before any edit.

### 10.1 What was read at ae1e910

- `git diff --stat 3470521 ae1e910`: documents only (T94k.2's insert), so every code line cited at 3470521 stands at ae1e910.
- T94k.2's committed contract (`docs/tickets/095k_T94k.2__skills-and-static-prefix.md`, SHA256 `affab15b…f53af`; the work file under `inserts/T94k.2/` now hashes the same): deliverable 4, the admission (:166), the member on every run (:171) and the static budgets (:173); :96, no shipped cell names a skill selection; its ADR, ADR-322 (:234). Its notes are committed at `docs/planning/reviews/2026-12-02_insert-T94k.2/notes.md` with the hash I read (`defe0b9e…bae0bae`), § 2, point 3.6 at :40.
- The manifest at ae1e910: T94k.2's row at :201, row 96 at :202, REQ-DX-110 at :692 and REQ-DX-330 at :819. The LEDGER: `nextTicket: T94k.2`, `updatedAt: 2026-12-02T12:10:45Z`.
- Review 1's citations, each re-read: `EgressBrokerHandle`'s 14 members (`egress/src/client.ts:238–282`), egress's exported drafts (`index.ts:59–67`), `egress_unavailable` (`client.ts:10`; `broker.ts:808`), `CustodyKeystore` (`keystore/src/keystore.ts:174`), the validator's `exec.placement` (`composed-run.ts:670–673`), the `context` producer (:457–468), and the plane's refusal without `permit.exec` or `permit.effects` (`run-tools.ts:685`). That last one also shows `exec` and `effects` are called through the kernel's permit, so they count through the given env.

### 10.2 Each replacement

All nineteen were applied as written. Each old string occurred exactly once in its file, and the positions are recorded in my scratch log before its deletion.

| R | where | done |
|---|---|---|
| R1 | contract, D1 census path | applied as written |
| R2 | contract, D5 stop clause | applied as written |
| L:R3 | ledger § 2 | applied as written |
| N:R4 | notes § 3.2 | applied as written |
| R5 | contract, D5 version | applied as written |
| R6 | contract, AC7 | applied as written |
| R7 | contract, D1 caps | applied as written |
| R8 | contract, § Load | applied as written |
| R9 | contract, Notes "Ruled" | applied as written |
| R10 | contract, § Load code | applied as written |
| R11 | contract, D1 world | applied as written |
| R12 | contract, D2 | applied as written |
| R13 | contract, D1 run count | applied as written |
| R14 | contract, D1 tests | applied as written |
| R15 | contract, AC1 | applied as written |
| R16 | contract, D5 stop clause | applied as written |
| R17 | contract, Notes index | applied as written |
| L:R18 | ledger § 8 intro | applied as written |
| L:R19 | ledger § 5 | applied as written |

### 10.3 What else changed, and why

- **The unbound-forwarder case** (ruling 1, point 1): a test bullet in D1, a clause in AC1 (whose third bullet now names the forwarders bound at the build, with no filler built twice), and "the forwarders' form, and where they live" among the points left to the worker.
- **T94k.2 cited from its committed contract** (ruling 1, point 0): the Goal's T94k.2 lines (`inserted at ae1e910`; "its contract at ae1e910, deliverable 4, :166–173"), the reading point (ae1e910; the re-cite at T94k.2's close is the pre-review revision's, ruling 0, point 4), and § Load's T94k.2 bullet, now the committed contract and the committed notes.
- **Ruling 1 cited:** § Load gains its bullet, with this contract's review 1, and Notes "Ruled" its line.
- **R12 carried through:** AC2, the Goal's bullet, the chain row, the Plan extensions line and the PHASE LOG line each read "a new real-tree case … committed before the census", where they said "in its own commit".
- **The PHASE LOG line** names the forwarders ("binding compose's forwarding fillers and seams at the build"), and both log lines carry the new size.
- **The census path's heading** cites this contract's review 1, finding 1, beside T94k's R9.
- **Ledger § 5** says review 1 re-ran the grep at ae1e910; § 8.2 gives the handle's 14 members; the header names this revision.
- **§ Load's code heading** reads "at ae1e910, unchanged from 3470521".

### 10.4 The size, re-priced (ruling 1, point 6)

| file or group | plan | low | middle | high |
|---|---|---|---|---|
| `test/census.ts`: the world (store and keystore 15, model route 30, sandbox 40, the custody port's 11 members 15, the broker handle's 14 members recording through egress's drafts 45, host 30, authority 30, requests and seams 40, the forwarding fillers and seams 30) | 275 | 481 | ~545 | 605 |
| `test/census.ts`: cells and exchanges | 90 | 158 | ~180 | 198 |
| `test/census.ts`: oracles | 30 | 53 | ~60 | 66 |
| `test/census.ts`: registered entries | 35 | 61 | ~70 | 77 |
| `test/census.ts`: subjects, the option's call, the merge | 55 | 96 | ~110 | 121 |
| `src/defaults/`: the option, binding the forwarders | 80 | 140 | ~160 | 176 |
| census tests (6 cases) | | 180 | ~275 | 348 |
| bypass-mutant case | | 30 | ~46 | 58 |
| the conversion's case | | 15 | ~20 | 25 |
| exports and the scan's `TESTS` | | 5 | ~5 | 5 |
| **total** | | **~1,220** | **~1,465** | **~1,680** |

- **By deliverable:** D1 about 1,400; D2 about 20; D3 about 46.
- The world is about 545, a little above review 1's "nearer 500". That is because I price the forwarders (about 59) and the recording stand-in (about 89) separately.
- The source rises from 70 to 80 plan: the option binds forwarders where it had built fillers ahead.
- The middle is under the read budget of about 1,750, and so is the band's top, at about 1,680. No cut is taken. The conditional cuts stand in ruling 0's order, to T94o: AC1's no-other-kind case (leaving about 1,420), then the bypass-mutant case (about 1,370).

### 10.5 Points for the coordinator

1. **The forwarders' home** is left to the worker. They can live in the census's world, so that test code builds them, or in the option, as `sdk` assembly code. The second puts more in `src/defaults/` but still adds no exported signature if it sits behind the one new export. Either keeps ruling 0, point 1's preferred form.
2. **R11's "every other member refuses `egress_unavailable`".** A member with no `Result` (`state`, `flush`, `close`, and the data members `endpoint`, `enforcement` and `pid`) cannot refuse. The contract keeps R11 as written. The reading is that a member the run calls answers as egress's client does, and the stand-in answers the rest `egress_unavailable` wherever its type allows.
3. **The band's top** (about 1,680) is now near the read budget. If the plan check reads over about 1,750, ruling 0's two cuts free about 92.
4. **The CURRENT STATE edit** keeps "T95 to T94k.3", for T94k.2's close. The dry run at ae1e910 changed `nextTicket: T94k.2` instead, as review 1's did.

No stop.

### 10.6 The dry run, revision 1

- **When:** 2026-12-02T12:48:41Z to 12:50:26Z, one run, foreground, exit 0, with 34 GiB free.
- **The copy** was a fresh `git archive ae1e910` under the scratch directory, with no stub. `tools/apply.py` (run as `python3 -I -B`) placed:
  - this contract, and its row after T94k.2's committed `95k` row;
  - the Plan extensions line, its `<date>` the clock's instant 2026-12-02T12:48:37Z;
  - the PHASE LOG line in the day form, with base `abc1234`, `stevenvitali/heniochos-spec1-t94k-2` and `two`;
  - `nextTicket` T94k.2 to T94k.3 and `updatedAt` 2026-12-02T12:48:37Z.
- **Result:** 0 violations and 66 warnings, and the JSON report agrees. Against the 63 accepted lines (SHA256 `078e9bb2…6bc8a`, re-hashed after the run), every one was printed, plus exactly three:
  - the `nextTicket` line, `T94k.3` against the unlanded T94k.2;
  - the two `reqindex` lines, byte-equal to ledger lines § 7.
- **Cleanup.** The shim held all 17 of the run's temp files in the copy's TMPDIR, and none appeared in the OS temp directory or `/tmp` in the run's window. The copy was deleted at 12:50:50Z, and the scratch directory once these notes were written.

### 10.7 Lengths, revision 1

`wc -c`, without the newline:
- **the PHASE LOG line:** 1,663 bytes as written, 1,688 filled (limit 2,048), with no `|`;
- **the chain row:** 937;
- **the Plan extensions line:** 3,174 as written, 3,188 filled.

## 11. Revision 2, at a94a4c9 (the coordinator's ruling 2 for T94k.3): the pre-review revision at T94k.2's close

Revised from 2026-12-02T13:28:34Z. Ruling 2 (`_coordinator/2026-12-02-T94k.3-ruling-2.txt`, `df5f6f21…235fb3`) matched before it was read. My files stood at its hashes (`23d0c0ec…2fb61a`, `ae3fda89…bc4438`, `9b504680…f1ee52b`) and were copied to scratch before any edit. The chain notes matched `86981369…80bdce3`, and the accepted list `078e9bb2…6bc8a` (63 lines).

### 11.1 What was read at a94a4c9

- ADR-322 in full, and the chain notes' T94k.2 section (lines 2550–2596 of the hashed file).
- `git log` and `git diff --stat ae1e910 a94a4c9`. Under `packages/`, T94k.2 changed only `sdk`: `composed-engine.ts`, `composed-resume.ts`, `composed-run.ts`, `run-context.ts`, `run-mcp.ts` and `run-tools.ts`, the new `run-skills.ts`, and tests and support. Every other file the contract cites is unchanged since 3470521 (`git diff --stat 3470521 a94a4c9` over each: `compose`, `kernel`, `tooling`, `egress`, `ledger/src/index.ts`, `keystore/src/keystore.ts`, `contracts/src/harness/seams.ts`, `testkit/src/conformance.ts`, and `sdk`'s `assembly.ts`, `coding.ts`, `overlays.ts`, `conversation.ts`, `run-instructions.ts`, `run-trust.ts`, `run-admission.ts`, `index.ts`, `test/live-safety.test.ts`, `test/live-support.ts`, `test/no-network.ts`, `test/reexports.test.ts`, `test/digests.test.ts`: empty).
- `composed-run.ts` (all of its cited regions), `run-context.ts` (`RunContextPlane`, `runContextOf`, `admit`), `run-skills.ts` (its imports and their call sites), `run-tools.ts` (`extend`, the executor's permit check), and `context/src/budgets.ts:55–98` (`admitContext`).
- The manifest (T94k.2's row :201, row 96 :202, the index :692 and :819), the LEDGER's CURRENT STATE (`nextTicket: T95`, `lastCompleted: T94k.2`, `chainTip: stevenvitali/heniochos-spec1-t94k-2`), and T94k.2's DEFERRALS changes (D-T94k.2-1 opened; D-T94-1's close note).
- `docs/build/runs/T94k.2.md`: the size (1,718 changed lines against its priced 1,475) and its gate's composition census file, 3.1/2.2 s.

### 11.2 The lines re-cited (`composed-run.ts`, at 3470521 and ae1e910, then at a94a4c9)

| cite | was | now |
|---|---|---|
| `startComposedRun` | :305–311 | :343–349 |
| `startRun`; the broker's connection; `kernel.start` | :314–369; :328–346; :353 | :352–407; :366–384; :391 |
| `buildRun`; the compile | :430–438; :445–449 | :468–476; :483–487 |
| `extra`; `{ part: "trust" }` | :461–468; :465 | :499–506; :503 |
| `runTrust`'s call | :524 | :563 |
| the late member | :598, only with servers | :646–647, on every fresh run |
| the validator's handle; its early binding | :670–673; :729–739 | :719–722; :778–788 |
| the per-run fillers: validator, set holder, coding tools | :725–803 (:725–756, :773–794, :795–803) | :774–852 (:774–805, :822–843, :844–852) |
| the plan's bind; the assembly; the filler | :804–817; :818–830; :838 | :853–866; :867–879; :887 |
| `lateAdmission` | :1079–1085 | :1125–1143, the admission at :1139 |
| `runContextPlane`, `instructions` through `current()` | :1133–1141, :1141 | :1219–1228, :1227 (`skills` :1228) |
| the kernel over the assembly; the env | :1459–1502; :1513–1520 | :1570–1613; :1624–1631 |

**New cites:** `run-context.ts`, `RunContextPlane.admit` (:139–151, :402–414), the set's read in `runContextOf` (:278) and `surfaced` (:237). `run-skills.ts`: `createSkills` (:284), `createYamlParser` (:292), `treeDigest` (:234), `catalogueChannel` (:411) and `messageDraft` (:395). `run-tools.ts`: `extend(sources, replace?)` (:278, :682) and the executor's refusal without the permit's `exec` or `effects` (:716, :685 at 3470521). `context/src/budgets.ts:61–98`. The notes' earlier sections keep their 3470521 lines as written then; this table maps them.

**T94k.2's contract citations replaced by ADR-322's forms:** decision 21 (the member on every fresh run), 22 (the first surface's record in it), 23 (`RunContextPlane.admit`), 24 (a `default@1` run admitted as before), 1, 3 and 4 (the loader, only for a selection) and 28 (`extend(sources, replace?)`), with its Consequences ("T94k.3's census counts the context plane's `current()` calls, now two per run").

### 11.3 The census's reach at a94a4c9

- **No shipped cell holds a skill kind.** `coding.ts`, `overlays.ts`, `conversation.ts` and `assembly.ts` are unchanged since 3470521. A run names a skill selection only through `ComposedRunRequest.skills` (ADR-322 decision 1), which no shipped cell sets, so `skilled` is undefined and `RunContext.skills` empty (`composed-run.ts:1228`).
- **Each census run passes through the late member.** It is bound on every fresh run (:646–647), and `lateAdmission` connects no server: `mcp` is undefined, the sources are empty, so `extend` is not called (:1133–1135). Then `planeOfContext.admit(staticCeilings)` (:1139). `admit` returns at once only for a run with no surface (`run-context.ts:403–405`); a census run has its plane, so it records the first surface (`surfaced`) and builds the run context through `runContextOf`, whose `inputs.instructions?.()` is `filler?.current()?.set` (:278; `composed-run.ts:1227`). That is one counted `current()` per fresh run.
- **No static refusal.** `admitContext`'s inputs are the static budgets (unset in a shipped run, ADR-322 decision 25) and the envelope's `steps`, `model_calls` and `input_tokens` as enforced (decision 24). The model window the world sets for a compaction is not among them (`budgets.ts:61–98`), so a shipped `default@1` run is admitted as before.
- **The mutants keep their outcome.** With `instructions`' slot removed, `admit` reads no set and admits, and the row reads `unexercised`. With `context/assemble@1` removed, the admission renders its tiers without the assembler, but the projection has none, so the run fails.
- **`exec` and `effects` are called through the env.** The plane's executor refuses a call whose permit lacks `exec` or `effects` (`run-tools.ts:716`), and the kernel builds the permit from `env.exec` and `env.effects` (`kernel.ts:1909–1918`). So the given seams receive those calls. The contract's D1 "The seams" now says so.
- **New registered entries** (T94k.2's, with production call sites reachable from `src/index.ts` through `composed-run.ts`):

  | entry | module | call site |
  |---|---|---|
  | `createSkills`, `catalogueChannel`, `treeDigest` | `@heniochos/instructions` | `run-skills.ts:284`, `:411`, `:234` |
  | `checkStaticPrefix` | `@heniochos/instructions` | `run-context.ts:412` |
  | `createYamlParser` | `@heniochos/documents-yaml` | `run-skills.ts:292` |
  | `admitContext`, `toolSetChange` | `@heniochos/context` | `run-context.ts:413`, `:255` |
  | `messageDraft` | `@heniochos/context` | `run-skills.ts:395`, `run-mcp.ts:268` |
  | `lastSurface` | `@heniochos/tools` | `run-context.ts:239` |

  `recordSurface` was already called (`run-context.ts:252`). `checkStaticPrefix` is used as a shorthand property (`{ …, checkStaticPrefix }`), which `census.mjs`'s `isUse` counts, since it excludes only a `PropertyAssignment`'s name.
- **The scan's `TESTS`.** T94k.2's new test files (`skill-support.ts`, `composed-skills*.test.ts`, `composed-static-prefix.test.ts`, `composed-list-change*.test.ts`) and its changed support (`engine-support.ts`, `mcp-support.ts`) build no host port and reach no real home or `process.env` (grep: 0 each). So nothing beyond `test/census.ts` joins `TESTS`. `run-skills.ts` is `src`, covered by T94b's source scan: it imports `documents-yaml` and `instructions`, no file-system module.

### 11.4 The records

- **The chain row** sits directly after T94k.2's `95k` row (:201), before row 96.
- **The PHASE LOG line** carries base `a94a4c9` and chain tip `stevenvitali/heniochos-spec1-t94k-2`, filled now (ruling 2, point 3). `<date>` and `<rounds>` remain.
- **The CURRENT STATE edit** is `nextTicket` T95 to T94k.3, as T94k.2's close left T95.
- **No notes at insert.** The re-grep at a94a4c9 finds no contract change at T94k.2's close (`git diff --stat ae1e910 a94a4c9 -- docs/tickets` lists only `DEFERRALS.md`). Its notes name T94k.3 for the census: D-T94-1's "Still owed: T94k.3 (the census)". D-T94k.2-1 holds no census item.
- **The ADR** is ADR-323, the next free number after ADR-322 (`docs/adr/` at a94a4c9 ends at ADR-322).
- **The version:** `sdk` 0.12.0 at a94a4c9, so the step is 0.12.1 (a new export) or 0.13.0 (a changed signature), both approved (ruling 0 for T94k.3, point 1).

### 11.5 The size

Not re-stated: no re-cite or new registered entry moves it. The registered entries' line already priced "about 40" with T94k.2's, which are nine data lines. One calibration fact is new: T94k.2 landed at 1,718 against its priced 1,475, 16% over. At that rate the middle, about 1,465, lands near 1,700, still under the budget of about 1,750. The contract's calibration sentence now says so.

### 11.6 Points for the coordinator

1. **The census's counted calls per run are now two kinds,** the admission and each request (ADR-322, Consequences). AC1 still asserts a count above zero, never a pinned count.
2. **T94k.2's 16% overrun** puts this ticket's middle near 1,700 if it repeats. Ruling 0's two conditional cuts, about 92 together, are the margin.
3. **The executor's permit check** (`run-tools.ts:716`) shows `exec` and `effects` reach the given env, which settles a doubt that the base run might call them through closures.

No stop.

### 11.7 The dry run, revision 2

- **When:** 2026-12-02T13:33:31Z to 13:34:06Z, one run, foreground, exit 0.
- **The copy** was a fresh `git archive a94a4c9` under the scratch directory, with no stub. `tools/apply.py` placed:
  - this contract, and its row after T94k.2's `95k` row;
  - the Plan extensions line, its `<date>` 2026-12-02T13:33:27Z and `<rounds>` `two`;
  - the PHASE LOG line in the day form;
  - `nextTicket` T95 to T94k.3 and `updatedAt` 2026-12-02T13:33:27Z.
- **Result:** 0 violations and 65 warnings, and the JSON report agrees. Every one of the 63 accepted lines (`078e9bb2…6bc8a`) printed, plus exactly the two `reqindex` lines, byte-equal to ledger lines § 7. There is no `nextTicket` warning.
- **Cleanup.** The shim held all 17 temp files in the copy's TMPDIR, and none appeared in the OS temp directory or `/tmp` in the window. The copy was deleted at 13:34:18Z, and the scratch directory once these notes were written.

### 11.8 Lengths, revision 2

`wc -c`, without the newline:
- **the PHASE LOG line:** 1,689 bytes as written, 1,688 filled (limit 2,048), with no `|`;
- **the chain row:** 937;
- **the Plan extensions line:** 3,194 as written, 3,207 filled.
