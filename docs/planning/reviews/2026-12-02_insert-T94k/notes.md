# T94k — drafter's notes

The T94k insert drafter (Claude Code, claude-opus-5-5, xhigh) wrote these from 2026-12-02T03:22:33Z to 2026-12-02T06:45Z, revising them under the coordinator's ruling 3 for T94k from about 05:50Z (§ 9) and under its ruling 5, with review 1, from 07:15Z to about 07:30Z (§§ 10 and 11), reading the repository at dc38632 (T94j.1's close) with `git show`, `ls-tree` and `grep`, one file at a time. No build, test or install was run, nothing was committed, and the build worktree was not read.

## 1. Inputs

The START (`_coordinator/2026-12-02-T94k-drafter-start.txt`, `8b57e538…c412c8`) matched before it was read, and every file it names matched before it was read:
- ruling 2 for T94k `16e673ac…089434`; worker rulings 1 and 2 for T94g.1 `a0d3d091…cacf1c` and `e53e38b4…a97c`; T94g.1's plan check `1d27eeaf…bbb6d8` and return `7b6de4b6…fcda5`; ruling 2 for T94i `c6c88de6…28c1aa`;
- T94i's notes `852f5da0…6432c8` and ledger lines `faf59aea…55c3`; rulings 0 for T94o `47f88f1d…59c3`, T94m `6b660430…6e2f` and T94n `f5784b3f…9a99f14`;
- the drafts for seams: T94k.1's `f773272d…bae8`, T94l's `1f5d62b0…252f518`, T94m's `d794ef01…8441f` and T94n's `f8eecd54…4fea`;
- the chain notes `892c342f…dd93`; the two reference patches `594fe874…a8a40` and `9c19cd17…5b`;
- received mid-run, the coordinator's ruling 3 for T94k (`_coordinator/2026-12-02-T94k-ruling-3.txt`, `2822158e…417a86`), which matched before it was read (§ 9).

**One change during the run.** T94k.1's draft was renamed to `095k_T94k.1__skills-mcp-and-trust.md` and revised by its own drafter while this draft was written (the inserts directory showed it at 77,656 bytes, against 76,188 hashed). Every line of it cited here was read from the hashed version, and the renamed file was not read. Ledger-lines § 8.1 says so.

## 2. Choices

1. **One new contract, not a revision.** Ruling 2 for T94k, point 2, has the drafter write T94k fresh. T94g.1's committed deliverable 5 text (which defers to T94g's deliverable 5) and ADR-310 Part 3 are cited as the reviewed base, and T94i's drafter's census text (its choices 8 to 10 and 12, and ledger lines § 8) as the census's base. Both are re-cited at dc38632 and adapted; neither is restated.
2. **Two ADRs.** The instruction set and the census share no code beyond the set holder's call, and T94i split its ADRs the same way (ADR-313, ADR-314).
3. **The compile stays in the `createRun` wrap,** the site T94g.1 used (`d5-composed-run.patch`), and not the projection's first call. The late admission (T94k.1's kernel member) runs after `openTurn` and before the first model step (the first draft :96), so only a set committed before the kernel's loop is there for the static-prefix check it runs (T94k.2's `sdk` binding; the first draft :221). The projection runs at the model step, after that admission, and a refusal thrown from it ends the run `failed/internal` (ADR-310 decision 4).
4. **The hand-over moves into the wrap.** A declared workspace's materialisation goes through the run's gate (`materializeHook`'s `gate()`, `record()`; `run-parts.ts:213–270`), which `handOver` builds at `opened` (`composed-run.ts:861–955`). `ledgerOf` calls `opened` only after the wrapped `createRun` resolves (`kernel/src/assembly.ts:64–79`). So the wrap hands over first, and `opened` then finds the writer handed.
5. **The set holder carries `BoundInstructions`' members and one method.** compose counts a call only on a function or method; a data member or a getter's value counts nothing (`intercept.ts:31–37`). T94g.1's patch read the set through getters, which the census would read `unexercised` (T94i's notes, § 11). One method, called through `instructionsFromAssembly`, keeps `DefinitionFillers.instructions` printed as `BoundInstructions` and `instructions`' binder truthful.
6. **The rebind runs in `buildRun`,** not the resumer's `finish`. `finish` runs after the takeover (`composed-run.ts:1095–1112`), while the filler and the context plane need the set before the kernel is built, and a `buildRun` refusal appends nothing (`composed-resume.ts:155–159`).
7. **Form A for the index, two stamped ids.** REQ-DX-330's text is the census (spec:4119), so it is stamped here as a part and closes at fixture. REQ-DX-110 is stamped as a part. The `## Requirement IDs` prose names neither id beyond the stamp line's two, so no third `reqindex` line arises (T94i's notes, § 11).
8. **REQ-KRN-224, REQ-PLAT-408 and the rest are bound, not stamped,** as T94i's drafter left REQ-KRN-224 (its choice 13).
9. **Three optional DEFERRALS notes** (6.13 to 6.15): D-T52-7, D-T53-3 and D-T54-4 call themselves "T94k's cut 1". The cut was the skills, MCP and trust draft's, since split into T94k.1 and T94k.2. They do not move. The coordinator may drop the three if it reads the phrase as unambiguous.

## 3. The six seams

### 3.1 Where the compile runs

- **A start.** `startComposedRun` and T94h's `launch` both reach `buildRun` through `startRun` (ADR-311 decision 5). The kernel creates the run through `ledgerOf`'s `createRun` over the composition's `admitting` wrap (`kernel/src/assembly.ts:55–82`; `composed-run.ts:1164–1182`). Inside the wrap, after the header (`calls.ledger.createRun`), `broker.admit` and `budget.open` (ADR-305 decision 9), come: the hand-over, a declared workspace's `ready()`, the compile, and `instruction.discovered` through the handed writer. A refusal returns `err`, and the kernel suspends the run `recording-degraded` before its loop (`kernel.ts:1062–1068`; ADR-305 decision 10). It is never "at `opened`", which is synchronous and swallows its fault (`kernel/src/assembly.ts:72–78`).
- **A resume.** `resumeComposedRun`, T94h's `runs/resume` and `runs/unpark` handlers and its sweep all reach `buildRun` with a `resumption` through `resumeRun` (`composed-resume.ts:56–163`; `composed-engine.ts:465–479`; ADR-311 decisions 12 and 13). `buildRun` calls `resumeInstructions` before the assembly. A refusal closes the broker and returns before any takeover (`composed-resume.ts:155–159`). The engine's handle exits `resume_refused` (`composed-engine.ts:232–234`), and the sweep counts it refused by its code (`composed-resume.ts:186–189`).
- **The patches,** for reference: `d5-composed-run.patch` compiled in the wrap after `budget.open` and appended the drafts, with no materialisation and no rebind.

### 3.2 The host files reader

- **The members:** `HostReaders.instructionFiles` and `CompositionHost.instructionFiles`, the names D-T94g.1-1 records and `d5-host.patch` used, over `instructions`' `nodeFiles` (`files.ts:61–72`) by default (`host.ts:177–188`).
- **The gate's sizing:** both interfaces are exported from `sdk/src/index.ts` (:79–85) and print whole, so each member sizes `signature-changed` (chain notes, T94d). With `ComposedRunSeams.fillers` removed and the census option, `sdk` takes one pre-1.0 major, 0.9.0 to 0.10.0, the coordinator's at START (T94j.1's contract, deliverable 9, states the same rule against 0.9.0).
- **Every test's injection:**
  - `world` (`test/live-support.ts:134–150`) injects `instructionFiles` as `nodeFiles` behind a guard that refuses any root whose resolved path (`files.ts:65`) lies outside the world's resolved temporary root;
  - `requestOf` makes the placement root under it, since `${w.root}/workspace` is absent at dc38632 unless materialised (`composed-support.ts:415–470`; no test makes it), and `nodeFiles` refuses an absent root;
  - `test/live-safety.test.ts`'s `READERS` gains `instructionFiles` (:150), so a host port built without it fails the scan (:182–189);
  - `tooling/test/sdk-composed-macos.test.mjs` builds its world through the same support and makes its root (:74–75);
  - the census's world, which imports only package entries, injects an in-memory `InstructionFiles` (now T94k.3's, § 11).
  So no test's reader reaches a file outside its temporary root.

### 3.3 The finding's form

- **The facts.**
  - `instruction.discovered`'s payload names only `stored` (`compile.ts:517–522`).
  - The store sends a group the blobs its payloads reference, each with its staged `children` (`ledger.ts:1053`; `content.ts:597–606`).
  - `children` reach staging only through `request` (`content.ts:427–430, :493, :528`); `capture` passes none (:499).
  - So the stored set commits, and the items it names do not. `renderContext` reads each bound item's path, scope base and body (`assemble.ts:334–368`), and `resumeInstructions` reads each scope base and body (`binding.ts:252–268`). Both meet `content_missing`.
- **(a), recommended:**
  - `ledger`'s `CaptureOptions.children` exposes the staging's existing children for a capture;
  - `instructions`' `ContentPort.capture` declares it, and the stored set's capture, already last (`compile.ts:499–507`), names every item ref;
  - `sdk` passes it through.
  The commit rule, REQ-RUN-219 and the records are unchanged. Gate: `ledger` 0.16.0 to 0.17.0 and `instructions` 0.2.2 to 0.3.0 (both `signature-changed`), with `sdk` the one ranged dependent of each (`sdk/package.json:43, :46`). `budget` and `effects` hold `ledger` as `workspace:*` dev edges.
- **(b), not taken:** `instruction.discovered@2` naming the refs inline.
  - `@1` is 59,062 B at its bounds (`registry.ts:318`), against the stores' 65,536 B record limit (`sqlite.ts:95`; `memory.ts:63`).
  - `loaded` holds up to 80 entries (`contracts/src/sources/instructions.ts:56–66`).
  - From the derived maxima, `instruction.revealed` (1,180 B: plan, set, id, version and one content ref) against `instruction.suppressed` (337 B: set, id, version, reason, required), a content ref is about 800 B. So one ref per entry is about 64 KB more than `@1`'s headroom of about 6.5 KB.
  - A new per-item kind changes X1r1's canonical registry, a spec artifact, the operator's.
- **(c), not taken:** an `sdk`-only form. Serving staged bytes from memory leaves a model-visible input outside the ledger (REQ-POS-204). Rebuilding refs from a request manifest's chunks puts content mechanism in `sdk` (REQ-DX-110), with the wrong media types.
- **The undeclared option, not taken:** passing `children` without declaring it on `ContentPort`. A port that ignores it commits nothing, silently.
- **The stop rule** names (b), (c) and any `contracts` need. T94g.1's run ledger reached the same two alternatives ("the stored set's capture naming its items as children, or a body member", Progress).

### 3.4 The workspace points

- **The order: materialise, then compile.**
  - The materialisation is lazy at dc38632: the kernel's hook and the placement handle both call the composition's memoised `ready` before the placement's first command (`composed-run.ts:558–562`; `kernel.ts:1151–1162`; ADR-301 decision 8). So a compile at the header sees an empty or absent root, since materialisation starts from an empty root (`sandbox/src/materialize.ts:292–300`).
  - Calling `ready()` in the wrap, after the hand-over, reads the tree the commands see, once.
  - **The costs:**
    - every declared-workspace run (T94i's eval subjects among them, ADR-313) opens its placement and materialises at the header;
    - its settle is a top-level effect, so the fold takes it (`context/src/transcript.ts`: `effects.effect.dispatched` folds a pending item unless another is pending; its settle replaces it with its content), and `requestParts` renders an unpaired `tool` chunk as the user's text (ADR-310 decisions 11 and 13). This is the not-taken alternative ADR-310 listed ("Materialising before the first request"), now taken for the instruction set's sake;
    - a refused materialisation (a floor-protected file: `AGENTS.md` at the root is in `PROTECTED_PATHS`, `authority/src/floor.ts:44–56`) now suspends the run at the header instead of failing it at its first command (`composed-materialize.test.ts:42–57`).
  - **What this shows about the finding's first point.** A declared workspace can never materialise a root `AGENTS.md`: the hook's scope excepts the floor's protected paths at the root (`run-parts.ts:229–237`; `floor.ts:180–181`). Only nested `AGENTS.md` files reach a declared workspace's tree, so the order matters for those.
  - **The form not taken:** reading the declared manifest's files (`file` entries' inline text, `local` entries' sources). It needs a view over `sandbox`'s walk with its exclusions and `select` (`workspace.ts:380`), as a `sandbox` export or as mechanism in `sdk`, and the bound set could differ from the materialised tree. It is the stop rule's alternative, the coordinator's.
- **The missing root.** `nodeFiles().root` refuses an absent path `root_ambiguous` (`files.ts:63–72`), and `compileInstructions` returns it (`compile.ts:282–285`). So a run whose root is absent at the compile is suspended `recording-degraded`, with the refusal on the kernel's record and no model call. A declared workspace's root exists once materialised (`materialize.ts`, the staging moved into place). Such a run cannot be resumed (`instruction_not_bound`, § 3.1), which is for REC.2 with D-T94e-1. The late admission runs inside the loop, so it never sees such a run.

### 3.5 What T94k.2 needs (ruling 3 for T94k, point 2; T94k.1 reads none of these forms)

- **The compile's `channels` and `versions`.** `CompileDeps.channels` and `InstructionSelection.versions` (`compile.ts:66, :88`) come from one input of T94k's compile site, empty at T94k. T94k.2 builds the catalogue in the same wrap, before the compile, and passes `catalogueChannel(catalogue)` with `SKILL_CATALOGUE_REQUEST` through it. The first draft (:143–146, as hashed) cites "T94g's instruction compile".
- **The committed set.** `instruction.discovered` is appended in the wrap before the kernel's loop, so the late admission after `openTurn` (T94k.1's member; the first draft :96) finds a committed set when it runs T94k.2's static-prefix binding. Those inputs (the first draft :221) read `RunContext.instructions` through the set holder's call.
- **The rebind.** `resumeInstructions`' fold, which the build holds, gives a skills resume the catalogue version `instruction.discovered` binds (the first draft :174).

### 3.6 The census's reach

- **The cells.** `compileShipped`'s four: the reference agent, A1, A3 and the conversation definition (`assembly.ts:154–168`).
- **The slots,** each a missing-binder mutant (`compose/src/census.ts:303–306`): the reference agent's seven (control, `context/assemble@1`, `context/compact@1`, `tools/provider@1`, `tools/output@1`, `instructions/source@1`, `verify/validator@1`; `coding.ts:97–159`); A1 lacks compact; A3 and the conversation definition lack the validator (`overlays.ts:26–40`; `conversation.ts:31–44`).
- **The `RunEnv` seams.** `RunEnv` has `sink`, `decide`, `budget`, `model`, `exec`, `spawn` and `effects` (`contracts/src/harness/seams.ts:50–59`). The composed env binds `sink` (rejecting), `decide`, `budget`, `model`, `effects` and `exec`, and no `spawn` (`composed-run.ts:1318–1325`). The kernel calls `budget`, `model`, `decide`, `effects` and `exec` (`kernel.ts:1097, :1391, :1798, :1877–1904`), and never `env.sink`. So the census binds the five the kernel calls, each with its mutant, and the ADR records `sink`'s reading.
  - **What reaches them through T94j.1:** `decide` is T94j's decide path (ADR-316 decision 1); `effects` is the run's gate, through which T94j's waits answer and stages B and C run (ADR-317 decision 2); `exec` is the command handle, whose dispatches T94j.1's per-dispatch wrapper credentials (ADR-318, `runsInPlacement` at `run-tools.ts:241`). T94j's waits (`KernelDeps.approvals`) and T94j.1's decider (the broker client's) are not `RunEnv` seams. Their modules and `createEgressDecider` are registered entries with production call sites.
- **The run count:** per cell, 1 run plus one per slot and per seam: 13, 12, 12 and 12, so 49 composed runs in one child under 60 s (`example-run.mjs:91`). Mutant runs end early, at the missing slot or seam; the base runs do not. This is the census's largest risk, and the stop rule holds it.
- **krn-224 after the conversion.** The gate runs `test/census.ts` in a fresh child over the built packages (`census.mjs:117–143`). It requires the result passed, every mutant failed and every registered entry with a call site (:184–195). The real-tree cases already derive the pending list (`composition-census.test.mjs:139–148`), so `sdk` leaves it when `census.ts` lands, and the conversion is the explicit real-tree case for `sdk`, in its own commit, as the kernel's (:129–137).
- **T94i's ADR.** ADR-314 decision 3 records the census as T94k's. It defines no missing-binder mutants; those are compose's `runCensus`, one per bound slot and seam.

## 4. The row-by-row binding table

Evidence at dc38632. "D" is the contract's deliverable.

| row | what it asks | the seam | evidence | here |
|---|---|---|---|---|
| D-T94g.1-1 | the compile through the host port's new reader | the `createRun` wrap; `HostReaders`, `CompositionHost` | `composed-run.ts:1164–1182`; `host.ts:44–59, :77–90`; `d5-*.patch` | D1 |
| D-T94g.1-1 | the `instructions` filler, `.fillers`' removal and its stand-in | `definitionComponents`' filler; `ComposedRunSeams` | `composed-run.ts:182–183, :746–757`; `assembly.ts:195–196`; `composed-support.ts:394–412` | D1 |
| D-T94g.1-1 | `instruction.discovered` before the first request, under the instance | the wrap's append | `compile.ts:517–522`; ADR-301 decision 4 | D1 |
| D-T94g.1-1 | `resumeInstructions` with `instruction_not_bound` | `buildRun`'s `resumption` | `binding.ts:221–277`; `composed-resume.ts:130–159` | D4 |
| D-T94g.1-1 | the census close for `instructions` | the filler's call | `compose/src/census.ts:116`; `intercept.ts:20–45` | D1, D6 |
| D-T94g.1-1 | the finding | `ledger`'s capture; `instructions`' stored set | `compile.ts:499–522`; `content.ts:81–86, :427–430, :528, :597–606`; `ledger.ts:1053–1078` | D2 |
| D-T94g.1-1 | point 1: a declared workspace bound | `ready()` in the wrap | `composed-run.ts:158, :558–562`; `run-parts.ts:213–270`; `kernel.ts:1151–1162` | D3 |
| D-T94g.1-1 | point 2: a missing root refused | the file port | `files.ts:63–72`; `compile.ts:282–285`; `kernel.ts:1062–1068` | D3 |
| D-T66-5 | the bound instruction set into the context tier | `RunContext.instructions` | `assemble.ts:86–91, :334–368`; `run-context.ts:113, :258–268` | D1 |
| D-T66-5 | its skills-index clause | — | D-T81-5 | T94k.2 |
| D-T21-1 | REQ-RUN-216 for `instructions` | the header's producers | ADR-301 decision 4; `coding.ts:143–151` | D1 |
| D-T78-4 | `resumeInstructions` on a resume | `buildRun` | its notes of 2026-12-01 | D4 |
| D-T94-3 | each cell's component list against its census | `CompiledPlan.components` | `assembly.ts:140–145`; ADR-296 decision 10 | D6 |
| D-T26-1 | REQ-PLAT-408's census of the reference agent | the census | its note of 2026-12-01 | D6 (fixture) |
| D-T94-1 | the census, its mutants, the list check, krn-224's conversion, REQ-DX-330 | `test/census.ts`; the gate | `census.mjs:101–209`; `composition-census.test.mjs:129–148` | D6, D7 |
| T94's D5 | the census over every shipped cell | the census path | ADR-296 decision 10; T94i's notes, choice 8 | D6 |
| ADR-310 Part 3, item 17 | the open point | — | ADR-310:78–82 | D2, D3, D5 |
| ADR-314 decision 3 | the census is T94k's | — | ADR-314:25 | D6, D7 |
| START seam 5 | what T94k.2 needs (ruling 3) | the compile site's input; the set holder | the first draft :92, :143–146, :174, :221 (as hashed) | D1, Notes |
| D-T67-3, D-T80-5, D-T81-4, D-T81-5, D-T82-4 | skills, MCP and trust | — | their notes of 2026-12-01 and 2026-12-02 | by ruling 3: T94k.1 for D-T82-4, D-T80-5 less its load facts and D-T67-3's kernel member; T94k.2 for D-T81-4, D-T81-5, D-T80-5's load facts and D-T67-3's `sdk` binding |
| D-T52-7, D-T53-3, D-T54-4 | "T94k's cut 1" | — | their notes of 2026-12-01 | T94n (unchanged) |

**The shipped cells, re-confirmed:** no skill, `tools-mcp`, trust, content-release or governance component in `CODING_COMPONENTS` (`coding.ts:97–159`), A1 (`overlays.ts:26–31`), A3 (:32–40) or the conversation definition (`conversation.ts:31–44`).

## 5. The size by file

Raw, formatted code with tests, at the band's middle. Sized against measured landings: T94j.1's 46 lines a composed case and about 150 of support; T94g.1's composed-context file, 553 lines for 13 cases; T94i's tests about 850 for its cases; the kernel's census, 443 lines for one cell over stand-ins.

| file or group | middle |
|---|---|
| `ledger` `src`: `CaptureOptions.children`, its check and staging | ~15 |
| `ledger` tests: commit with the parent, the uncaptured child, the unreferenced parent, the refused group | ~55 |
| `instructions` `src`: `ContentPort`'s option, the stored set's children | ~10 |
| `instructions` tests: the children named; the resume over a committing port | ~45 |
| `sdk` `src/defaults/host.ts`: the reader | ~15 |
| `sdk` `src/defaults/composed-run.ts`: the hand-over in the wrap, the materialisation, the compile and record, the set holder and the context plane's read, `.fillers`' removal | ~115 |
| `sdk` `src/defaults/composed-run.ts`: the rebind in `buildRun` | ~25 |
| `sdk` `src/defaults/`: the census option | ~45 |
| `sdk` export lists | ~5 |
| `sdk` tests: the composed instruction cases (four), the declared workspace, the missing root, the floor-protected change | ~280 |
| `sdk` tests: the rebind (two) | ~105 |
| `sdk` tests: the host and scan cases, the support's reader, root and stand-in removal, the bypass mutant, the moved producer assertions | ~110 |
| `sdk` `test/census.ts` | ~530 |
| `sdk` census tests | ~160 |
| `tooling/test/composition-census.test.mjs`: the conversion | ~20 |
| versions, ranges and the reexports test | ~30 |
| **total** | **~1,565** (about 1,350 to 1,950) |

By deliverable: D1 about 390, D2 about 125, D3 about 130, D4 about 130, D6 and D7 about 760, shared about 30.
- **Under the read budget** of about 1,750 at the middle, so no cut is taken before review.
- **At the overruns seen:** 14% over (T94j.1) gives about 1,785, 21% (T94i) about 1,895, and 45% (T94j, against a coordinator's figure) about 2,270. So the plan check may land near or over the budget.
- **The conditional cuts, in order, to T94o** (`sdk` and `tooling/test/` only):
  1. D3's order, about 90, leaving about 1,475;
  2. D4's refusal case, about 50, leaving about 1,425.
- **Not cuts:** D1, D2, D6 and D7. The census needs the compiled set; REQ-DX-330 closes with the census; T94k.2 builds on the compile site, the committed set and the rebind. T94k.2 may receive a cut only if it is a skills or static-prefix item (ruling 3 for T94k, point 2); neither of these is.
- **T94o's load,** for the coordinator: the docs page (about 400 to 450 by T94i's review 1), the closes (about 20), strong verification (T94j.1's notes, § 12.6), and these cuts if taken.

## 6. Points for the coordinator

1. **Versions at START:** `ledger` 0.17.0 and `instructions` 0.3.0, pre-1.0 majors for form (a); `sdk` 0.10.0 (`fillers` removed, `instructionFiles` added, the census option). `contracts` does not change.
2. **The order** (§ 3.4): materialise, then compile, in the wrap, with the hand-over moved there. Its costs are recorded: the materialisation at the header for a declared workspace, its settle in the first request as the user's text, and a refused materialisation suspending instead of failing. The alternative, reading the manifest through a `sandbox` view, is the coordinator's to rule if preferred.
3. **A missing root, or any refusal in the wrap,** suspends the run `recording-degraded`, and its resume is refused `instruction_not_bound`, so it stays suspended. This is for REC.2 with D-T94e-1; the late admission, inside the loop, never sees such a run.
4. **The census's cap** (§ 3.6): 49 composed runs in one 60 s child. If one cell's runs take more than about 15 s, the stop rule fires. The alternatives (raising `CHILD_TIMEOUT_MS`, or a census module per cell) are tooling changes outside this seam.
5. **The amendment notes:** fourteen contracts, one note each.
   - Six only re-point skills, MCP and trust, by item, to T94k.1 and T94k.2: T94d, T94e, T94h, T94i, T94j and T94j.1.
   - Six also move a cut-4 item's home to T94k: T94, T94b, T94f, T94g, T94g.1 and T95.
   - Two only move that home: T94c and T103.
6. **The DEFERRALS notes:** fifteen, three of them optional (choice 9).
7. **Frozen ADRs** name T94k for skills, MCP or trust: ADR-302:43 (the MCP bridge), ADR-305:46 (D-T82-4's `PlacementCredentials`), ADR-310:36 (the skills index), ADR-311:80 (T94k's producers) and ADR-318:65, :108 (the MCP placement). No note is drafted. T94k.1's and T94k.2's ADRs can record the letters.
8. **T94k.1's draft changed during this run** (§ 1).
9. **The OS temp directory** gained 19 `tmp.*` files at 2026-12-02T05:39:33–36Z, during this drafter's second validator run, but not from it. That run's `mktemp` shim captured 17 temp files in its own copy, as the baseline run did. The 19 files differ in sizes and times, and none names this draft. They were left untouched. More `tmp.*` files appeared there at about 06:31Z, while no validator of this drafter's ran; they too were left.

## 7. Host safety

- Nothing was written outside `docs/planning/work/BUILD/inserts/T94k/` and the scratch directory `…/scratchpad/T94k-draft/`, which is deleted at the end.
- The validator ran only on `git archive dc38632` copies under that scratch directory, each with TMPDIR, `--json` and a `mktemp` shim inside it.
- No `.env`, `local-only-docs/` or term list was opened. Nothing ran on the network, and no build, test or install ran.

## 8. The validator dry run, and the lengths

**The copies.** Each was a fresh `git archive dc38632` copy under the scratch directory, made with `mktemp -d`, with TMPDIR, `--json` and a `mktemp` shim first on PATH inside it. Each was deleted afterwards.
- **The baseline** (2026-12-02T03:32Z): exit 0, no violations, and 60 warnings, exactly the 60 lines of `accepted-warnings.txt`.
- **Each copy with the drafts** held:
  - this contract in `docs/tickets/`;
  - § 1's row directly after T94j.1's `95j` row;
  - § 2's line, its leading date and T95's note's reference filled with the clock's instant;
  - § 3's line in the day form, with base `dc38632`, `stevenvitali/heniochos-spec1-t94j-1` and `two`;
  - § 4's edit (`nextTicket` T95 to T94k, `updatedAt` the clock's instant);
  - notes 5.1 to 5.14 appended;
  - notes 6.1 to 6.15 at the end of each row's last cell.
- **Before ruling 3.** The first run gave a `clock` warning, because the drafted `updatedAt` was a placeholder instant later than the clock. Rebuilt with the clock's instant, runs at 2026-12-02T05:39Z and 05:48Z gave exit 0, no violations, and 62 warnings.
- **After ruling 3** (§ 9), a fresh copy with the revised drafts, run from 2026-12-02T06:39:48Z to 06:40:58Z: exit 0, no violations, and 62 warnings. They are the 60 accepted lines and this insert's two `reqindex` lines, byte-equal to ledger-lines § 7, in that order. No `nextTicket` warning, and no other. The shim held all 17 of the run's temp files in the copy, and no file reached the OS temp directory in its window.

- **After ruling 5** (§ 10), a fresh copy holding the revised contract, the chain row, the Plan extensions line, the PHASE LOG line, the CURRENT STATE edit, the sixteen contract notes and the ten row notes, run from 2026-12-02T07:23:46Z to 07:25:35Z: exit 0, no violations, and 61 warnings, the 60 accepted lines and this insert's one `reqindex` line for REQ-DX-110, byte-equal to ledger-lines § 7. No `nextTicket` warning, and no other. The shim held the run's 17 temp files in the copy, which was then deleted. Other processes were writing and removing `tmp.*` files in the OS temp directory throughout; none was this run's.

**Lengths after ruling 5:** the PHASE LOG line is 1,695 bytes as written and 1,720 filled; the row notes are 1,243 (D-T94g.1-1), 358 (D-T66-5), 404 (D-T94-3), 383 (D-T26-1), 1,339 (D-T94-1), 799 (D-T67-3), 613 (D-T80-5), 527 (D-T81-4), 592 (D-T81-5) and 549 (D-T82-4), none holding a `|`; the contract notes run from 439 to 2,345 bytes.

**Lengths** (`wc -c` on the line, without its newline), after ruling 3:
- the PHASE LOG line is 1,683 bytes as written, and 1,708 filled with `2026-12-02`, `dc38632`, `stevenvitali/heniochos-spec1-t94j-1` and `two`, under 2,048;
- the DEFERRALS notes are 970 (D-T94g.1-1), 777 (D-T66-5), 432 (D-T21-1), 535 (D-T78-4), 515 (D-T94-3), 458 (D-T26-1), 1,179 (D-T94-1), 799 (D-T67-3), 613 (D-T80-5), 527 (D-T81-4), 592 (D-T81-5), 549 (D-T82-4), 532 (D-T52-7), 711 (D-T53-3) and 532 (D-T54-4); none holds a `|`;
- the contract notes run from 708 (T103) to 2,013 bytes (T94g).

## 9. Ruling 3 for T94k, applied

The coordinator's ruling 3 for T94k (`_coordinator/2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e…417a86`, re-hashed and matched before reading, at about 2026-12-02T05:50Z) split T94k.1 again. T94k.1 is now trust and MCP: D-T80-5 less its load-facts clause, D-T82-4, and D-T67-3's kernel member (the late admission), in `095k_T94k.1__trust-and-mcp.md`. T94k.2 is skills and the static prefix: D-T81-5, D-T81-4's composed part, the `instructions` export, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, in `095k_T94k.2__skills-and-static-prefix.md` at row 95k after T94k.1's. What changed:
- **The contract:** the letter map lists both; the Goal and "Why this is an insert" name ruling 3; Load cites it; § Out of scope has an entry for each; the compile's `channels` input, the committed set and the rebind are T94k.2's needs (Notes, "For T94k.2"), and T94k.1 reads none of T94k's forms; D-T66-5's skills-index clause is T94k.2's; the missing root's suspension is a REC.2 reading, since the late admission runs inside the loop and never sees such a run.
- **The ledger lines:** the header names ruling 3. The chain row, the plan-extensions line and the PHASE LOG line name both inserts.
  - Notes 5.1, 5.2, 5.4 to 5.13 read "by item": skills and the static prefix T94k.2, trust and MCP T94k.1. Most of those lines name both, so each note gives the item list once, as point 2 allows. T94g's and T94g.1's notes add that their "T94k's cut 1" was the first draft's and stays T94n's. Notes 5.3 and 5.14 name only the instruction set and are unchanged.
  - DEFERRALS notes: D-T81-4 and D-T81-5 read T94k.2; D-T82-4 reads T94k.1; D-T67-3 and D-T80-5 name each part with its insert; D-T66-5 and D-T94-1 follow; D-T52-7, D-T53-3 and D-T54-4 read the first draft's cut as split.
  - § 8 now has notes for T94k.1, T94k.2, T94l, T94m and T94n, line by line, from the first draft as hashed.
- **The size and the cuts** are unchanged. Neither conditional cut is a skills or static-prefix item, so both still go to T94o.
- **The validator** ran once more after these changes (§ 8).

## 10. Revision under ruling 5 for T94k (review 1)

Revised from 2026-12-02T07:15Z, still reading at dc38632. The coordinator's ruling 5 for T94k (`_coordinator/2026-12-02-T94k-ruling-5.txt`, `7665b5f4…e5691`) and review 1 (`BUILD/inserts/T94k/review-1.md`, `77b0f934…0cba0`) matched before they were read, and so did this drafter's three files at the hashes the ruling gives (contract `ddf54062…52d41`, ledger lines `88d38a0d…22aa9b`, notes `bb47a92e…5dca8f`), copied to scratch before any edit. The ruling and the review cite a ruling 4 for T94k (its points 2, 3, 5 and 7), which was not among this drafter's inputs and was not read; where a replacement cites it in a contract line, the line cites review 1 and ruling 5 instead (below).

**What moved** (ruling 5, point 1). The census, krn-224's conversion, D1's bypass-mutant case, D-T94-3's census part, D-T26-1's fixture half, REQ-DX-330's stamp and close, and the census's ADR go to T94k.3 (`095k_T94k.3__sdk-census.md`, row 95k after T94k.2's, branch `stevenvitali/heniochos-spec1-t94k-3`, depending on T94 to T94k.2). Their text is § 11, moved byte for byte from the returned contract, then R9 and R16 applied. The contract keeps one moved-items table in its Goal, and each moved deliverable and AC keeps its number as one "Moved to T94k.3" line. It stamps REQ-DX-110 only.

**The order, with the `context` fold rule** (ruling 5, point 2).
- **The evidence.** At dc38632 the transcript fold gives an effect dispatched while another is pending no place, and its settle none (`context/src/transcript.ts:211–232`). `effects.effect.dispatched` and `effects.effect.settled` name no tool (`contracts/src/sources/effects.ts:168–190`); `effects.effect.intended` names it, under the same effect scope (:156–167), and `TRANSCRIPT`'s sources do not include it (`transcript.ts:102–113`). The materialisation's intent is `workspace.materialize` (`sandbox/src/materialize.ts:49`; `composed-stages.test.ts:67–71`).
- **The form drafted.** `TRANSCRIPT` takes `effects.effect.intended` among its sources and keeps that intent's effect ordinal, so the effect's dispatched record holds no place and its settle folds to nothing. This is a `context` change only: no `contracts` or `effects` change. `context` cannot import `sandbox`, so the tool id is a reserved string, held equal to `sandbox`'s export by an `sdk` test.
- **Against the stop clause.** Ruling 5's stop reads "if the effect's intent is not readable on the dispatched or settled record without a `contracts` or `effects` change". The intent is not on those two records; it is on `effects.effect.intended`, in the same run's lineage, under the same effect scope, and reading it needs no `contracts` or `effects` change. This drafter reads the clause as met by that lineage read and drafts the rule (point 2 below); read strictly, the stop fires at drafting and cut 1 is the fallback.
- **Its version.** With no exported type changed, `context` takes a patch and `kernel`'s and `sdk`'s `^0.7.0` hold. If the fold keeps the ordinals in a `TranscriptView` member, the gate sizes `signature-changed`, 0.8.0, with both ranges following. `TRANSCRIPT` prints as `Projection<TranscriptView>` (`context/api/index.api.json:1124–1127`), so its sources and `schemaVersion` values do not print.

**Each replacement of review 1:**

| R | where | done | why |
|---|---|---|---|
| R1 | contract, AC10 | applied as written | |
| R2 | contract, D3 | applied with ruling 5's string; the REC.2 clause deleted | ruling 5, point 2; the fold rule's bullet follows it |
| R3 | contract, Notes "Size" | modified | re-sized without the census, on review 1's prices: about 1,190 (ruling 5, point 1) |
| R4 | contract, D10 | modified | D-T94-1's bullet names the census items T94k.3's; D-T94e-1's sentence applied, citing review 1, finding 3, and ruling 5, point 3, for ruling 4's point 3; the D-T94-3 and D-T26-1 bullets moved with the census |
| R5 | contract, AC8 | modified | "D-T94g.1-1, D-T66-5, D-T21-1, D-T78-4, D-T94-1 and D-T94e-1": D-T94-3 and D-T26-1 moved with the census |
| L:R6 | PHASE LOG | modified | the same close list |
| L:R7 | PHASE LOG | modified | "ten rows": the eight ruling 5, point 4, counts, with D-T94-3's and D-T26-1's notes re-routing the census to T94k.3 (point 1) |
| L:R8 | ledger § 6 | applied | §§ 6.13 to 6.15 deleted; the intro cites review 1, finding 4, and ruling 5, point 3, for ruling 4's point 5 |
| R9 | § 11.1 | applied there | moved with the census |
| R10 | contract, D1 step 1 | applied as written | |
| R11 | contract, AC2 | applied as written | |
| R12 | contract, D8 | applied as written | also notes § 3.2 |
| R13 | contract, D8 | applied as written | |
| R14 | contract, AC6 | applied as written | |
| R15 | contract, D1 | applied as written | |
| R16 | § 11.1 | applied there | moved with the census |
| L:R17 | ledger § 8.2 | applied as written | also carried into § 8.1 for T94k.1's notes § 11, :503 (ruling 5, point 5) |
| L:R18 | ledger § 8.4 | modified | the census, and every "T94 to T94k" range and "T94k's close", read T94k.3, which T94l follows |
| L:R19 | ledger § 8.5 | modified | the census reads T94k.3's, from T94k.3 on |
| L:R20 | ledger § 8.6 | modified | the census reads T94k.3's; :142 applied as written |
| L:R21 | ledger § 8's source paragraph | applied as written | the two hashes are the review's; those files were not read |
| N:R22 | notes § 3.6 | applied | |

**Finding 5** (ruling 5, point 4): notes 6.3 to 6.6 as returned (D-T21-1, D-T78-4, D-T94-3, D-T26-1) and 6.2's first sentence are dropped. D-T94-3 and D-T26-1 take new notes, which re-route their census to T94k.3 rather than repeat a landed note.

**The records** (ruling 5, point 6): the letter map, the chain row, the Plan extensions line and the PHASE LOG line name T94k.3 after T94k.2. Sixteen contracts take notes: T94a and T100 join for the census, and T94c and T94h to T94j.1 add a census clause. Ledger-lines § 8 adds T94k.3 (§ 8.3), and its T94k.1 and T94k.2 notes say T94k.3 lands after each and covers it.

**The size by file and deliverable** (raw, on review 1's prices: source 1.75 to 2.2 times its plan, an `sdk` composed case about 46 lines, a part-suite case about 33):

| file or group | middle |
|---|---|
| `ledger` `src` and four suite cases | ~120 |
| `instructions` `src` and two suite cases | ~70 |
| `context` `src` (the fold rule) and three suite cases | ~105 |
| `sdk` `src/defaults/` (D1 220, D3 25, D4 45) | ~290 |
| `sdk` tests (D1 255; D2's dropped-`children` mutant 35; D3 170: the declared case, the no-materialisation mutant, the floor change, the missing root, AC10's edits; D4 100) | ~560 |
| versions, ranges, the scan and the export lists | ~45 |
| **total** | **~1,190** (about 1,050 to 1,400) |

By deliverable: D1 about 475, D2 about 225, D3 about 300 (the fold rule about 150 of it), D4 about 145, shared about 45. That is under the read budget of about 1,750 at the middle, so no cut is taken. At recent overruns (14% to 45%) it lands about 1,360 to 1,730. The conditional cuts, each to T94o, are: D3's order with its `sdk` case, about 140, leaving about 1,050, with the fold rule staying here, inert; then D4's refusal case, about 50, leaving about 1,000. T94k.3 is about 1,150 (§ 11.6).

**Points for the coordinator:**
1. **Versions at START:** `ledger` 0.17.0, `instructions` 0.3.0 and `sdk` 0.10.0, each a pre-1.0 major; `context` as the gate sizes the fold rule (a patch, or 0.8.0 with a `TranscriptView` member).
2. **The fold rule reads the intent from `effects.effect.intended`,** not from the dispatched or settled body, which name no tool. Neither a `contracts` nor an `effects` change is made. Ruling 5's stop wording is read as met by that lineage read; if the coordinator reads it strictly, the fallback is cut 1.
3. **The rule's key** is `sandbox`'s `workspace.materialize` tool id, as a reserved string in `context`, held equal by an `sdk` test.
4. **Ruling 4 for T94k** was not an input. R4's and R8's contract and ledger citations of it cite review 1 and ruling 5 instead; R21 keeps it as the review wrote.
5. **The file name** keeps `census` in its slug, as T94i kept `eval-path-and-census`. A rename before commit (for example `095k_T94k__instruction-set.md`) is the coordinator's: the chain row, the Plan extensions line, the contract's Run line, sixteen notes and the accepted-warning line name it.
6. **Ten DEFERRALS notes at insert** (eight, plus D-T94-3's and D-T26-1's re-routing to T94k.3). D-T94e-1 takes its note at T94k's close.
7. **T94k.3's risk** is the census's cap: 49 composed runs in one 60 s child (§ 3.6; R16).

**The dry run** is in § 8, its revision paragraph below.

## 11. For T94k.3: the `sdk` census

By the coordinator's ruling 5 for T94k, point 1, these go to T94k.3, a new insert at row 95k after T94k.2's (`095k_T94k.3__sdk-census.md`, branch `stevenvitali/heniochos-spec1-t94k-3`), which depends on T94 to T94k.2 and is drafted later, fresh, from this section. Its scope: T94k's deliverables 6 and 7 (the census and krn-224's conversion), deliverable 1's bypass-mutant case, D-T94-3's census part, D-T26-1's fixture half, and REQ-DX-330's close with its stamp and accepted-warning line. The census can follow T94k.1 and T94k.2, since no shipped cell gains a skill, MCP or trust component, and it covers every `RunEnv` seam through T94k.2. §§ 11.1 to 11.3 hold the returned contract's text (SHA256 `ddf54062…52d41`) byte for byte, then review 1's R9 and R16 applied to § 11.1; its drafter re-cites it at its own reading point and renumbers it.

### 11.1 The deliverables (T94k's 6 and 7, with R9 and R16)

6. **The `sdk` census** (REQ-DX-330; the coordinator's ruling 2 for T94i, point 3; T94's deliverable 5, its census half; D-T94-1; D-T94-3's census part; D-T26-1's fixture half). T94i's drafter's notes (choices 8 to 10 and 12) and its ledger lines (§ 8's note for T94k) are its base, re-read at dc38632.
   - **The module.** `packages/sdk/test/census.ts` exports `census`, in the gate's form (`census.mjs:1–14, :101–110`): its `composition`, its `registered` entries, and `run(compose)`, which runs compose's `runCensus` (`census.ts:301`) once per shipped cell and returns one merged result. It imports only package entries, since the gate's child loads the built packages.
   - **The cells.** `compileShipped`'s four, each with its own plan digest unchanged (ADR-296 decisions 4 and 5): the reference agent, A1, A3 and the conversation definition (`coding.ts:97–159`; `overlays.ts:26–40`; `conversation.ts:31–44`). No cell holds a skill, `tools-mcp`, trust, content-release or governance component, so this ticket's census covers every shipped component, and T94k.1 and T94k.2 add none.
   - **The census path of the start's code** (T94i's drafter's notes, choice 8). compose's census assembles each plan itself and hands `run` the assembly and the instrumented seams (`census.ts:234–298`). So the census drives the same exported start code `startComposedRun` uses, through one typed census option the ADR names, which takes compose's assembly in place of `buildRun`'s own and the instrumented seams as the kernel's env, each forwarding to the run's seam. It is never a census-only copy of `buildRun`. Compose assembles each run from the subject's components before it calls `run` (`compose/src/census.ts:250–273`), so the option first builds `buildRun`'s per-run fillers (the coding tools, the validator and the set holder, `composed-run.ts:698–753`) as those components, then takes compose's assembly; the kernel's env is the given seams with the run's own rejecting `sink`, never merged with `buildRun`'s env, so each removed seam's mutant fails. If the start's code cannot take them without restating `buildRun`, the stop rule fires.
   - **The seams.** The kernel calls `decide`, `budget`, `model`, `effects` and `exec` of its `RunEnv` (`kernel.ts:1097, :1391, :1798, :1877–1904`), and never `sink`, since it appends through its writer: the composed env's `sink` rejects every call (`composed-run.ts:1318–1325`). So the census binds those five, each receiving a call, with its missing-seam mutant failing. They carry the composed run's bindings through T94j.1: `decide` is T94j's decide path (ADR-316 decision 1); `exec` is the run's command handle, whose commands T94j.1's per-dispatch wrapper credentials (ADR-318); `effects` is the run's gate. The ADR records `sink`'s reading for REC.2.
   - **The run each cell drives,** over one fixture world per census run:
     - a tool call through the decide path and the built-ins, so `coding-tools`, `output`, `decide`, `effects` and `exec` are exercised, with T94j.1's `load`, `mint` and `revoke` on its dispatch;
     - a compaction on each cell with a `compact` instance, through a model capability record whose window the world sets (a seam input, never the plan, so no plan digest moves);
     - the test command on each cell with `tests-pass`;
     - the instruction set, with one `AGENTS.md` in the world's workspace, so the `instructions` row is exercised through its filler's call (deliverable 1) and `instruction.discovered` names its instance.
   - **The oracles,** one per kind (L7 §5.3), each reading the run's committed facts, as the ADR names them. `compact`'s reads `context.compaction.recorded` only, since `context.edit.recorded` carries `compact`'s instance by attribution (ADR-310 decision 8).
   - **The registered entries** (REQ-SCOPE-301), each with a production call site reachable from `src/index.ts` (`census.mjs:95–99`): ADR-296 decision 10's six; ADR-310's `contextFromAssembly` and `createStatePort`; `compileInstructions`, `resumeInstructions` and `instructionsFromAssembly`; and the part entries ADR-301 to ADR-318 bind on the run, `createEgressDecider` and T94j's and T94j.1's binding modules among them. The ADR lists them.
   - **The world and the caps** (T94i's drafter's notes, choice 9, as its review 1 left it). The census binds the start over the ledger's memory store with `ledger`'s sealing test keystore, a stand-in for the sidecar's ports, `sandbox`'s core over testkit's fakes, and the scripted exchanges, all in process. It spawns no sidecar, which the gate's child would orphan at its cap (`census.mjs:132–141`). The gate runs each census under `CHILD_TIMEOUT_MS`, 60 s (`example-run.mjs:91`), and each real-tree case runs the kernel's and `sdk`'s censuses in turn under 60 s (`composition-census.test.mjs:47`). Time one cell first, in the gate's child: each real-tree case (`composition-census.test.mjs:54, :130, :143`, and deliverable 7's) runs the kernel's census and all 49 runs within 60 s, so if one cell's 13 runs take more than about 6 s, the stop rule fires before the other cells are written. **The cap is a stop, never raised here.**
   - **The component list** (D-T94-3's census part). Each cell's `CompiledPlan.components` equals its census rows by instance id, kind and slot (ADR-296 decision 10).
   - **The tests** (`packages/sdk/test/`):
     - each cell's census passes, and every missing-binder mutant fails;
     - the `instructions` row is exercised through the filler's call, and deliverable 1's bypass mutant leaves it `unexercised`;
     - a permissive `compact` oracle passes a run that never compacts, so the oracle is what keeps the row non-vacuous;
     - each cell's component list equals its census rows;
     - no shipped cell holds a skill, `tools-mcp`, trust, content-release or governance kind.

   (REQ-DX-330, REQ-DX-110)
7. **krn-224's conversion** (BM-TEST-01; T94 ruling 2). With `test/census.ts` landed, the gate runs `sdk`'s census, and its real-tree cases read `sdk` passed (`composition-census.test.mjs:48–60, :139–148`, which derive the pending list). In its own commit, a real-tree case holds `sdk`'s census: it passes, every mutant fails and every registered entry has a call site, as the kernel's case does (:129–137). If a real-tree case passes its per-test bound, the worker stops with the timing: T60a's closed list is the coordinator's to extend. (REQ-DX-330)

### 11.2 Its AC, and the bypass-mutant case

- [ ] AC5 — The census (deliverables 6 and 7).
  - For each of the four shipped cells, the census passes, every missing-binder mutant over its slots and its five seams fails, and every registered entry has a production call site.
  - The `instructions` row is exercised through its filler's call, a permissive `compact` oracle passes a run that never compacts, and each cell's component list equals its census rows.
  - krn-224 reads `sdk` passed on the real tree, held by a case in its own commit, with no cap raised.

  (REQ-DX-330, REQ-DX-110) *(deterministic · layer: fixture-verified)*

From T94k's deliverable 1's tests, its fourth case:

     - with `.fillers`' stand-in restored as a mutant that bypasses the holder, the census's `instructions` row reads `unexercised` (deliverable 6).

### 11.3 Its ADR (AC9's second item, as T94k's contract held it)

  - **The `sdk` census.** It records: the cells; the census path; the five seams and `sink`'s reading; each kind's oracle; the registered entries; the world and its caps; the component-list check; krn-224's conversion; and REQ-DX-330's close with its LV-11 leg.

### 11.4 Its seam and its stop clauses

- **It adds:** the census, krn-224's conversion and the bypass-mutant case, with their tests and one ADR.
- **It changes only these:**
  - `sdk`'s `src/defaults/`: the census option (R9), reaching `test/census.ts`, which imports only package entries, through `startComposedRun` or one new export the ADR names, in ADR-296 decision 3's assembly class; `packages/sdk/test/census.ts` and its tests;
  - `tooling/test/composition-census.test.mjs`, deliverable 7's case;
  - `sdk`'s version, as the gate sizes it.
- **It changes none of these:** any part `src` outside `sdk`; `tooling/kits/` or `tooling/graph/`, `CHILD_TIMEOUT_MS` among them; any plan digest; T94k's set holder or fold rule.
- **Its stop clauses,** as T94k's contract held them, re-read at its own reading point:
  - **the filler:** the census cannot count a call on the `instructions` instance without a `compose` or `instructions` change, or the start reads the set elsewhere;
  - **the census path:** the start's code cannot take compose's assembly and instrumented seams without restating `buildRun`;
  - **the caps:** a census child passes `CHILD_TIMEOUT_MS`, or a real-tree case its per-test bound (R16: one cell's 13 runs over about 6 s stops before the other cells are written);
  - **the world:** a cell's census cannot pass without a sidecar child, or without changing its plan;
  - a T94 to T94k.2 name is missing, or behaves otherwise than its ADR states.
- **What it reads from T94k:** the set holder's one method, through which the context plane reads the set; the committed `instruction.discovered` under the `instructions` instance; and `context`'s fold rule, which adds no row. From T94k.1 and T94k.2: their registered entries and any `RunEnv` seam they bind.

### 11.5 Its records and its Load

- **Its id:** REQ-DX-330, stamped as a part (form A; the index keeps it at T94, `00_MANIFEST.md:816`) and closed at fixture, its LV-11 leg D-T94-3's (T106). If its drafter stamps the census option as REQ-DX-110's part too, it takes a second line. Its accepted-warning line, in `accepted-warnings.txt`'s format:

  ```
  ~ reqindex: ticket 095k_T94k.3__sdk-census.md stamps REQ-DX-330 but the manifest index assigns it to 'T94'
  ```
- **Its rows at close:** D-T94-3, its census part met at fixture, the LV-11 leg T106's, so no flip; D-T26-1, REQ-PLAT-408's census of the reference agent met at fixture, its LV-01 legs staying; D-T94-1, the census items met, T94o closing the row. Their insert notes re-routing the census to T94k.3 are T94k's (ledger-lines §§ 6.3 to 6.5).
- **Its Load,** from the returned contract's census lines, re-cited at its reading point:
  - the coordinator's ruling 2 for T94i (`2026-12-01-T94i-ruling-2.txt`, `c6c88de6…28c1aa`, point 3) and ruling 5 for T94k (`7665b5f4…e5691`, point 1); T94i's drafter's notes (`852f5da0…6432c8`, choices 8 to 10 and 12, § 11) and ledger lines (`faf59aea…55c3`, § 8), the census's first base; this section;
  - ADR-296 decision 10 (the call sites, the component list); ADR-313 and ADR-314 decision 3; ADR-316 decision 1, ADR-317 decisions 1, 2 and 6, ADR-318 (the seams' bindings through T94j.1); T94k's, T94k.1's and T94k.2's ADRs;
  - spec rows REQ-DX-330 (spec:4119), REQ-KRN-224 (spec:1307), REQ-ARCH-917 (spec:1210), REQ-PLAT-408 (spec:1409) and REQ-SCOPE-301 (spec:4795), bound and not stamped except REQ-DX-330;
  - `compose/src/census.ts` (`checkCensus` :109–153, `CensusSubject` :162–172, `censusRun` :234–298 with its assembly at :250–273, `runCensus` :301–316); `compose/src/intercept.ts:20–45`; `compose/src/assemble.ts:229, :400–404`;
  - `sdk/src/defaults/coding.ts` (`CODING_COMPONENTS` :97–159, `strategyComponent` :80–89), `overlays.ts:26–40`, `conversation.ts:31–44`, `assembly.ts` (`compileShipped` :154–168, `components` :140–145), `composed-run.ts:698–753` (the per-run fillers, R9) and :1318–1325 (the env);
  - the census gate: `tooling/kits/census.mjs` (:1–14, :95–99, :101–143, :145–209), `tooling/graph/example-run.mjs:91`, `tooling/test/composition-census.test.mjs` (:47, :48–60, :54, :129–137, :130, :139–148, :143), `packages/kernel/test/census.ts` (443 lines for one cell; `registered` :374–378);
  - `kernel/src/kernel.ts`, the `RunEnv` seams it calls (`budget` :1097, `model` :1391, `decide` :1798, `effects` :1877–1904, `exec` :1896–1897), never `env.sink`;
  - `sdk/test/live-support.ts:25`, which imports `vitest`, so `test/census.ts` builds its world whole; `egress/src/client.ts:238`, `EgressBrokerHandle`'s 25 members for the stand-in;
  - DEFERRALS D-T94-3, D-T26-1 and D-T94-1, with D-T26-4 and D-T90-1 (krn-224's LV-11 legs, T106) for the boundary; chain notes "Assembly and the census (T26)" and "Kernel composition closure (T90)";
  - this drafter's notes § 3.6 (the reach, the 49 runs) and § 2's choices 5 and 8.

### 11.6 Its size by file

Raw, on review 1's prices (the census world built whole, since `test/live-support.ts:25` imports `vitest`; a stand-in for `EgressBrokerHandle`'s 25 members):

| file or group | middle |
|---|---|
| `sdk` `test/census.ts`: the world (host, composition, sandbox fakes, the broker handle's stand-in) about 350, the four cells and their scripted exchanges about 180, oracles about 50, registered entries about 60, the merge and the export about 90 | ~730 |
| `sdk` census tests: five cases at about 40 | ~200 |
| `sdk` `src/defaults/`: the census option, building the per-run fillers as components (R9), the env from the given seams, its export | ~140 |
| `sdk` tests: deliverable 1's bypass-mutant case | ~46 |
| `tooling/test/composition-census.test.mjs`: the conversion's real-tree case | ~30 |
| `sdk` export lists | ~5 |
| **total** | **~1,150** (about 1,000 to 1,350) |

Review 1 priced the census at about 1,100, and about 1,150 with REQ-DX-330's close and the bypass-mutant case. That is under the read budget of about 1,750. At recent overruns it lands about 1,310 to 1,670.
