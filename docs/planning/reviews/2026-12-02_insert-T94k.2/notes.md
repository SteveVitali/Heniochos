# T94k.2 — drafter's notes

The T94k.2 insert drafter (Claude Code, claude-opus-5-5, xhigh), from 2026-12-02T09:20:22Z, reading at 15ba663 (T94k's close, PR #133). This is a scoped decompose-spec mode=extend, Phase 3 only.

## 1. Inputs, re-hashed before reading

- **The START,** `_coordinator/2026-12-02-T94k.2-drafter-start.txt`, SHA256 `e538f6b3cd621c8d63455d044644b4b0ef985e213e35017a032944b375fbf72f`, matched before I read it.
- **Every work file the START names** matched at 2026-12-02T09:20:22Z, before I read any:
  - T94k.1's drafts: `notes.md` `6557219b…980a`, the contract `a700a6b8…3770`, `ledger-lines.md` `55b38ed6…7a64927`, `review-1.md` `559790b7…cbe813cde4d50a`;
  - the rulings: T94g ruling 0 `fef3839a…964`, T94k rulings 0 `50958313…250`, 1 `76ce14ab…ba8e`, 2 `16e673ac…9434` and 3 `2822158e…7a86`, T94k.1 rulings 4 `be3ff033…160a`, 5 `d6944da9…7f847` and 6 `b5c2eef5…91f4`;
  - for seams only: T94l `1f5d62b0…f518`, T94m `d794ef01…441f`, T94n `f8eecd54…4fea`;
  - the chain notes `dd1b46ba…de6`, and the accepted-warnings list `4b86291e…e792` (61 lines).
- **One input changed during the run.** At the dry run's comparison (2026-12-02T09:47Z) the accepted-warnings list had 62 lines, SHA256 `87ec8f7081de743799bc0d698baf5456fa2e48507ce38dd09562701a7d1c501e`. Its first 61 lines still hash to `4b86291e…e792`; the added line 62 is T94k.1's `reqindex` line. I compared against the 61 pinned lines (§ 8).
- **Read at 15ba663,** one file at a time through `git show`, `ls-tree` and `grep`:
  - ADR-319 in full; T94k's committed contract in full; T94k's review record (`README.md`, and `notes.md` by grep);
  - ADR-233, ADR-234, ADR-265, ADR-305, ADR-310, ADR-311, ADR-316 and ADR-318, where they bear;
  - the DEFERRALS rows D-T81-5, D-T81-4, D-T80-5, D-T67-3, D-T82-4, D-T94-1 and D-T66-5 in full, and every row naming T94k.2 (D-T26-1, D-T94-3 and D-T94g.1-1, for the boundary);
  - the manifest's invariants, operating rules, chain rows 95 to 96, requirement index (by grep) and Plan extensions; the LEDGER's CURRENT STATE and PHASE LOG; the run ledgers T94k and T94j.1;
  - the code § 4 cites, and the spec rows the contract binds.
- **Not read:** the build worktree, `.env`, `local-only-docs/` and the term list. No git command ran in the build worktree.

## 2. My choices, and the points for the coordinator

1. **The skeleton.** I adapted § 11 into eight deliverables:
   - § 11.1's deliverable 3 became deliverables 1 (skills) and 2 (the `instructions` export), so the export is sized and gated apart;
   - § 11.1's deliverable 4 became deliverable 3 (D-T81-4's record), and its deliverable 6 became deliverable 4 (the static prefix);
   - § 11.8's cut 6 became deliverable 5, which also holds the later-surface builder that deliverable 1's skill tools need;
   - host safety, the seam and the records are 6 to 8.
2. **Four corrections to § 11's design, each from code at 15ba663** (§ 3 gives the evidence):
   - **The session is resolved, not read back** (seam 2). § 11.1 had `authSessions` check a `PrincipalAuthSession` carried in the input's content. `LocalIdentity.authorize` authenticates only the object it opened, so that copy never verifies. The contract resolves the named session id to the credential the engine holds (`credentialed`) and authorizes that.
   - **A later surface needs a `refresh_prefix` edit** (seam 6). The composed run's layout has `toolAppend: false`, so § 11.8's surface record alone would end the next request `tool_change_unrecorded`. Each later surface commits with `context`'s `toolSetChange` edit, and a mutant without it fails.
   - **The skills resume runs after the takeover** (seam 1's resume). § 11.1 placed the rebuild beside `rebindRunSet`, before the assembly. `load` captures each entry's executable summary, and the rebind's port refuses every capture, so that would refuse every resumed skill. The rebuild runs after the takeover; the candidate is the resumer port's `finish`.
   - **`skill.script` declares `sandboxed-exec`** (seam 3). § 11.1 had neither skill tool declare it. REQ-SEC-321 says scripts run "only as `sandboxed-exec` effects", `ScriptIntent.placement` names it, and SD-139 fixes the stop kind from it. So each script call takes T94j.1's per-dispatch `load`, `mint` and `revoke`, as every built-in command does.
3. **Points for the coordinator:**
   1. **`sdk`'s version.** The skill selection (on `ComposedRunRequest` and the engine's run inputs) and the test-only static budgets (on `ComposedRunSeams`) are members of exported types, each `signature-changed`: a pre-1.0 major over T94k.1's `sdk` version (0.12.0 if T94k.1 lands 0.11.0). It needs approval for START, as ruling 6 for T94k.1, point 2, gave T94k.1's. `instructions` moves 0.3.0 to 0.3.1 (`export-added`), which `sdk`'s `^0.3.0` holds.
   2. **`skill.script`'s placement** (choice 2, fourth bullet). If you prefer § 11.1's form, deliverable 1's placement bullet and one assertion of its script case change, and the contract must then say where the script runs and its stop kind.
   3. **The mount** is the riskiest seam: a read-only view of exactly the verified bytes at an absolute path, with any placing effect outside the script call (`materializeWorkspace` is itself an effect, `materialize.ts:1–17`). A checkpoint before deliverable 1's script case, in T94j.1's form, would catch a stop early. It is also the size's main uncertainty.
   4. **The refresh clause's notes.** T94k.1's insert narrows "D-T82-4 whole" on thirteen contracts and three rows but names no home for the refresh clause. My 5.2 to 5.4 and 6.1 name it. If you would rather T94k.1's own 5.1 and 5.3 name it at T94k.1's insert (its drafter offered that, notes § 15.9, point 1), mine drop as repeats.
   5. **T94l's base.** T94k.1's ledger lines § 8 say T94l's "T94k" naming the insert before it reads T94k.2. With T94k.3 between, it reads T94k.3; my § 8 note for T94l says so.
   6. **A census interplay for T94k.3.** The static-prefix step reads the set through the holder's `current()`, which compose counts, so a fresh run takes one more counted call. My § 8 note for T94k.3 says so.
   7. **The refused skill's input** is staged keyed content that no record references until REC.2's record exists, so the store keeps no copy. D-T81-4's "byte scan finds the bytes only behind their keyed reference" then holds trivially; the ADR marks it for REC.2.

## 3. The seven seams, at 15ba663

### 3.1 Where the catalogue is built and joins the compile (seam 1)

- **The form.** In `instructionSet` (`composed-run.ts:1218–1255`), after the hand-over (:1219–1228) and a declared workspace's materialisation (:1229–1240), and before `compileRunSet` (:1241–1249). `skills.catalogue` and `skills.index` run there over the handed writer's content port. `compileRunSet` takes `RunSetChannels`: `versions: [SKILL_CATALOGUE_REQUEST]` (`skills.ts:69–72`) and `channels: catalogueChannel(catalogue)` (:233–247).
- **Why there.** Skills come from installed directories, not the workspace, so the catalogue needs only the hand-over's writer for its captures (`skills.ts:342–354`). The compile resolves versions at compile time only (`compile.ts:85–88`), so the catalogue must exist before it.
- **The records.** Inside the wrap the kernel's part sink refuses `header_order` (ADR-319 decision 6), so the catalogue's and index's `trust.load.*` drafts go through the handed writer `w`, as `compileRunSet`'s `tryAppend` does (`run-instructions.ts:115`).
- **A refusal.** A refusal of the whole catalogue is the wrap's refusal, so the run is suspended `recording-degraded` with no model call (ADR-319 decision 2). A run that names no selection builds nothing, so T94k's and T94k.1's landed cases hold.
- **What it touches:** `composed-run.ts` (`instructionSet`, `buildRun`'s loader) and the new `skills.ts`. **The gate:** no `instructions` or `context` change; `sdk` only.
- **The resume.** A resume calls neither `opened` nor `createRun` (ADR-319 decision 9). The bound version is in the rebind's fold (`run-instructions.ts:31–32`, `:136`; `binding.ts:195–199`). But `skills.resume` → `build` → `load` captures each entry's executable summary (`skills.ts:501–507`) and fails without a capture. The rebind's port refuses every capture (`run-instructions.ts:137–143`), and before the takeover a resume has no writer (`composed-run.ts:1089–1110`: the writer is handed in the resumer's `effects` factory). So the rebuild runs after the takeover. The candidate is `finish` (`composed-run.ts:1119–1137`), whose refusal releases the lease and answers typed with the takeover recorded, as the broker's does there. The skills catalogue is no plan filler, so nothing before the assembly needs it.

### 3.2 The invocation's principal (seam 2)

- **The evidence.**
  - `LocalIdentity.authorize` → `authenticated` admits only `opened.has(c)`, a `WeakSet` of the session objects `openAuthSession` returned (`authority/src/identity.ts:220`, `:222–240`, `:315`, `:337–369`). Its own doc says "a client-built copy does not" authenticate (:10–12).
  - So a `PrincipalAuthSession` read back from the input's captured JSON never authorizes.
  - The engine's `credentialed` keeps each authorized session's credential by session id, in memory only, and serves it through `CredentialedAuthority.credential(principal)` (`kernel/src/methods.ts:60–66`, `:172–196`).
  - The engine builds it over its guarded identity, whose closed-session check runs first (`composed-engine.ts:279–296`; ADR-311 decision 8).
  - An admitted input records the authenticated sender as `ledger.input.received.principal` (`contracts/src/sources/loop.ts:193–206`; `kernel.ts:2697–2710`).
- **The form.** The typed invocation names the session by id only. `authSessions.verify` resolves it to the held credential and authorizes it through the guarded identity, for a principal call from the closed registry (`identity.ts:93–96`). It verifies only when the session's subject is the input record's `principal` and the run's principal. So no session record enters run content, a forged or closed session fails, and principal A cannot invoke under B's session.
- **What it touches:** `skills.ts` (the check), `composed-engine.ts` (the lookup into the unexported `BuildOptions`, as ADR-311 decision 5 routes the committer) and `run-context.ts` (the pre-request hook). `InputPort` (`control.ts:46–50`) gains nothing. **The gate:** no `kernel`, `authority` or engine change; `BuildOptions` is unexported, so it prints nothing.
- **Fail-closed:** a run started outside the engine has no lookup, so nothing activates.

### 3.3 The scripts' effect and resources as tool results (seam 3)

- **One effect.**
  - The decide path begins each call's effect at the gate's ordinal (ADR-316 decision 1; `run-tools.ts:695–712`). The plane's adapter dispatches the marker, mints for a `sandboxed-exec` definition, and settles (`run-tools.ts:372–555`).
  - `scriptEffect` calls `run.gate.run(proposal, context, attempt)` (`scripts.ts:259–264`), and `EffectGate.run` is "`begin`, `dispatch`, the executor and `settle`" (`contracts/src/run/effects.ts:206–220`). So a `ScriptRun.gate` that is the run's gate begins a second effect.
  - The adapter's `run` calls `attempt` once with the call's own permit (`attempt` reads only `permit.signal`, `scripts.ts:189`) and answers `EffectView` `dispatched` with the outcome (`EffectView.state` includes `dispatched`, `contracts/src/generated/types.ts:8544–8549`). The plane settles once.
  - The mutant swaps in the run's gate's `run`: two intents, so the case fails.
- **The exact-call check.** `proposalOf` (`run-tools.ts:332–349`) gives `requirements: effect.requirements` from intake's `requirementsFor` (`requirements.ts:101–110`), `spec` from the definition's class, idempotency and boundary, and `timeoutMs` from intake's clamp (`intake.ts:327–348`). So the definition's spec is `SKILL_SCRIPT_SPEC` (`scripts.ts:50–54`), its timeout maximum at least `SCRIPT_TIMEOUT_MS` (:56), and `requires(args)` deliverable 2's export.
- **The placement.** REQ-SEC-321 (spec:2729): "its scripts run only as `sandboxed-exec` effects decided per call". `ScriptIntent.placement` is `sandboxed-exec` (`scripts.ts:66–69`), and SD-139 makes the stop kind follow the declared placement (`tools/src/stop.ts:26–41`).
  - Declaring it makes `runsInPlacement` true (`run-tools.ts:240–242`), so the dispatch loads, mints and revokes the `exec` placement's credentials around the command, as for `shell` and every built-in but `submit` (ADR-318 decision 5).
  - A built-in command whose decided requirement is `network: "none"` already gets the same minted routes, so a script adds no exposure a built-in lacks.
- **The resource read** answers its delivery as the call's tool result (K5:245), and `in-process` is true of it (it reads the verified tree through the files port, `skills.ts:742–746`).
- **The mount.** `intentOf` joins `run.mount` and the file's path into the argv and the `cwd` (`scripts.ts:147–157`). So the mount must hold the bytes the call's recheck verified, read-only to the run's commands. A writable copy in the workspace would let the model's shell change the script between recheck and run.
  - `materializeWorkspace` is itself one gated effect (`materialize.ts:1–17`, `:259–275`), so any placing effect must come before the first script call, never inside it.
  - A placement's profile comes from its grants and workspace roots (`authority/src/compile.ts:43–55`), so a read-only view outside the workspace may need a grant or profile form; the stop clause covers it.
- **What it touches:** `skills.ts`, `run-tools.ts` (routing, proposal, permit). **The gate:** `sdk` only.

### 3.4 The `instructions` export (seam 4)

- **The gap.** `intentOf` is module-private (`scripts.ts:126–170`), and `index.ts:93–102` exports the scripts' constants and types but no builder.
- **The form.** One additive export, which `intentOf` calls. It normalises the path as `relative()` and `resource()` do (`skills.ts:294–318`), so `requires(args)` equals `intentOf`'s requirement for every well-formed call, and a mismatch fails closed `script_invalid` (`scripts.ts:250–258`).
- **Red first** in `instructions`' suite, one case with and without arguments.
- **The gate.** `export-added` is minor-sized; in 0.x a patch-number bump is minor-sized (`tooling/api/semver.mjs:10–18`, `:37–58`), so `instructions` goes 0.3.0 to 0.3.1. Its one ranged dependent, `sdk`, holds `^0.3.0` (`sdk/package.json:43`; the only other `@heniochos/instructions` dependency is its own package).

### 3.5 The static prefix in T94k.1's member, and the notice (seam 5)

- **The admission.** `admitContext` (`budgets.ts:61–98`) needs `input.surfaces[0]`, a recorded surface with its event (:68–71). So the first surface must be recorded before it, in the late admission, after T94k.1's servers connect. At 15ba663 `surfaced` records it at the first request (`run-context.ts:205–225`); T94k.1's contract keeps that (its deliverable 5, "Until it lands"), so moving it is this ticket's.
  - **The context.** The set is committed in the wrap before `openTurn` (ADR-319 decision 2) and is read through the holder's `current()` (`composed-run.ts:1032`). The index is deliverable 1's.
  - **The check and its refusal.** The helper is `instructions`' `checkStaticPrefix` (`budget.ts:256–287`; index `:62`), with the ceilings from `envelope.budget` (`composed-run.ts:1022–1023`). The refusal reaches the run through T94k.1's member, as `budget_insufficient`.
- **The notice.** `budgetNotice` is a pure `NoticeProvider` (`assemble.ts:97–104`; `budgets.ts:123–138`), and `budget.limit.warned` is no `TRANSCRIPT` source (ADR-234, "Alternatives considered"). So its reader projects from the lineage `inputOf` already reads (`run-context.ts:241–275`), the last warning before the step, which the guard commits at `RUN_WARN_FRACTION` (`run-budget.ts:54–55`, `:209–220`).
- **What it touches:** the new `static-prefix.ts`, `run-context.ts` (config, first surface) and one step in T94k.1's member in `run-admission.ts`. **The gate:** `sdk` only; no `context` or `kernel` change.

### 3.6 The MCP refresh and the changed-surface record (seam 6)

- **The record.** `recordSurface(last, next)` drafts `list_changed` when the registry changed, and nothing when the digest is the last one (`tools/src/surface.ts:374–395`). `lastSurface` reads the last body (:398–403).
- **The edit.** The composed run's `LAYOUT` is `toolAppend: false` (`run-context.ts:74`). `toolPlan` refuses `tool_change_unrecorded` when a surface follows the stable tier's bound one with no `refresh_prefix` of the stable tier since the prior request (`assemble.ts:376–416`). That refusal ends the run `failed/internal` from the projection (ADR-310 decision 4). `context` already exports the drafter, `toolSetChange(view, surface, layout)` (`requests.ts:224–245`; index :116), unused in `sdk` and `kernel` at 15ba663 (grep). So the record and the edit commit before the request, at the pre-request point.
- **The refresh.** `McpConnection.stale()` and `refresh()` (`tools-mcp/src/client.ts:118–134`, `:487–498`), `true` when the listing changed. The summaries are appended to a per-connection array when a tool's description changes (:213–233), never rewritten.
- **The summaries' record.** `context.message.appended` takes a `_`-prefixed purpose (`contracts/src/sources/context.ts:77–88`), `messageDraft` is exported (`context/src/index.ts:72`), and `TRANSCRIPT` folds every such message as a context item (`transcript.ts:277–295`). No `contracts` change is needed; the ADR names the purpose.
- **Appended once.** The pre-request point reads the summaries already on the stream.
- **What it touches:** `run-context.ts` and T94k.1's `mcp.ts`. **The gate:** `sdk` only.

### 3.7 The two unplaced skills notes (seam 7)

- **T94c's :353,** "T94g: context, instructions, skills, MCP and trust", has eight notes at 15ba663 (:540–554), and the word "skill" appears in the contract only at :353 (`grep -n skill`), so none routes skills. Its note of 2026-12-02 at :554 routes the census and the `instructions` filler. T94k.1's 5.2 places trust and MCP. My 5.1 places skills, the static prefix and MCP list changes.
- **T95's :102** ("the skills, MCP and trust bindings T94k's") is placed by T94k's insert note at :112, by item, to T94k.2 for skills and the static prefix. Only the refresh clause is new, so T95 takes 5.2 only.

## 4. The row-by-row binding table

| row | what it asks | the seam | evidence at 15ba663 | here |
|---|---|---|---|---|
| D-T81-5 | `yaml` to `documents-yaml` | the loader's seam | `skills.ts:92`; ADR-298 | D1 |
| D-T81-5 | `authSessions` to the engine's authentication | resolve and authorize | `identity.ts:220–240`; `methods.ts:60–66, :172–196`; `composed-engine.ts:279–296` | D1 |
| D-T81-5 | `admissions` to `admissionReader` | T94k.1's reader | T94k.1 deliverable 2 | D1 |
| D-T81-5 | `resolver` to the installed-skill directory | T94k.1's resolver | T94k.1 deliverable 2 | D1 |
| D-T81-5 | `content` to the run's store | the handed writer's port | `run-instructions.ts:103–106`; `skills.ts:342–354` | D1 |
| D-T81-5 | `catalogueChannel` to `compileInstructions` | `RunSetChannels` in the wrap | `run-instructions.ts:34–44`; `composed-run.ts:1218–1255`; ADR-319 d3 | D1 |
| D-T81-5 | the index to the assembler's `skills` | `RunContext.skills` | `assemble.ts:86–91`; `run-context.ts:258–269` | D1 |
| D-T81-5 | each delivery as `skill_loaded` with its load facts | the body as a message; a resource as a tool result (REC.2) | `context.ts:75–99`; `edits.ts:111–116`; `transcript.ts:277–295` | D1 |
| D-T81-5 | `ScriptRun`: gate, context, exec, budget, proposer, mount | the call's own; no second effect | `scripts.ts:83–94, :218–271`; `run-tools.ts:332–349, :372–598`; `effects.ts:206–220` | D1, D2 |
| D-T81-4 | the refused skill's input and refusal, and an activation, durably | keyed input; the record to REC.2's row | `skills.ts:106–112, :492–499`; `registry.ts:319, :500–505`; ADR-265 | D1, D3 |
| D-T80-5 | `trust.load.*` in the loading run's groups | the wrap's group; a call's settle group | `skills.ts:742–756, :797–803, :831–833`; ADR-319 d6 | D1 |
| D-T80-5 | `offersInstall` on each compiled surface | each later surface (the first is T94k.1's) | `trust.ts:367–372` | D5 |
| D-T67-3 | `admitContext` with `checkStaticPrefix` and the envelope's ceilings | one step in T94k.1's late admission | `budgets.ts:61–98`; `budget.ts:256–287`; `composed-run.ts:1022–1023` | D4 |
| D-T67-3 | the static budgets in the assembler's config | a test-only seam | `assemble.ts:111–126`; `run-context.ts:171–177`; `composed-run.ts:190–191` | D4 |
| D-T67-3 | `BudgetWarnings` over the last `budget.limit.warned` | a projection of the lineage | `budgets.ts:100–138`; `run-budget.ts:54–55, :209–220` | D4 |
| D-T82-4 | `refresh()` and the surface before each request, summaries appended | the pre-request point; `recordSurface` with `toolSetChange` | `client.ts:118–134, :213–233, :487–498`; `surface.ts:374–403`; `requests.ts:224–245`; `assemble.ts:376–416` | D5 |
| D-T66-5 | the skills index | `RunContext.skills` | as D-T81-5's index | D1 |
| D-T94-1 | this ticket's items and their evidence | a dated note at close, no flip | the row's notes of 2026-12-02 | D8 |
| ruling 1 for T94k, point 2 | the `instructions` export | additive, red first, `export-added` | `scripts.ts:126–170`; `index.ts:93–102`; `semver.mjs:10–18, :37–58` | D2 |
| ruling 0 for T94k, point 4 | scripts and resource reads as model tool calls | one tool source at the first activation | `skills.ts:716–719, :790–792` | D1 |

## 5. What changed from § 11

- **§ 11's header and § 11.1:** adapted, not copied. Each design point is cited at 15ba663, with § 2's four corrections. The resume's rebind became the fold's read plus a rebuild after the takeover.
- **§ 11.3, the seam with T94k.1:** kept, plus the first-surface install check moving with the first surface's record, and the plane's routing beside T94k.1's MCP executor.
- **§ 11.4, the stop clauses:** kept, plus five: the session lookup without an engine change, the call's routing without a `tools` change, the mount, the resume's rebuild point, and the `refresh_prefix` edit without a `context` change. "T94k's census" reads T94k.3's.
- **§ 11.5, the records:** kept, plus D-T66-5's skills-index note at close, and D-T81-4's flip once its record clause has a successor.
- **§ 11.6, the open points:** T94k's forms are landed (ADR-319, read in full); T94c's :353 is placed (5.1); T95's :102 was placed by T94k's insert.
- **§ 11.2, the size:** re-priced (§ 6).

## 6. The size, by file and deliverable

At the band's middle, on review 2's prices: an `sdk` case about 46, a part-suite case about 33 (as T94k priced its own), and source about 1.75 times its plan.

| file | plan | middle | deliverable | vs § 11.2 |
|---|---|---|---|---|
| `instructions/src/` export | 20 | 35 | 2 | = |
| `instructions/test/` (1 case) | | 33 | 2 | 46 → 33, a part-suite price |
| `sdk/.../composed-run.ts` | 42 | 74 | 1 | 25 → 42: the catalogue and index in the wrap, and the rebuild in `finish` |
| `sdk/.../skills.ts` (new) | 320 | 560 | 1 | = |
| `sdk/.../run-tools.ts` | 15 | 26 | 1 | new: a skill call's routing, proposal and permit |
| `sdk/.../composed-engine.ts` | 10 | 18 | 1 | new: the session lookup |
| `sdk/.../static-prefix.ts` (new, with its calls) | 65 | 114 | 4 | = |
| `sdk/.../run-context.ts` | 30 | 53 | 1 (14), 5 (39) | 15 → 30: the invocation hook, and the edit and install check per later surface |
| `sdk/.../mcp.ts` | 25 | 44 | 5 | = |
| `sdk/test/` skills (7 cases) | | 322 | 1 | = |
| `sdk/test/` static prefix and notice (3 cases) | | 138 | 4 | = |
| `sdk/test/` list change (1 case) | | 46 | 5 | = |
| shared | 12 | 20 | 6 | new |
| **total** | 539 | **about 1,485** | | § 11.2: about 1,375 |

- **By deliverable:** 1, about 1,015; 2, about 70; 3, about 0; 4, about 250; 5, about 130; 6, about 20.
- **The band:** about 980 (source 1.14 times, cases 30, the part case 28) to about 1,860 (source 2.2 times, cases 58, the part case 40). That is also the landing range.
- **No cut before review:** the middle is under about 1,750. The high end is over, so two conditional plan-check cuts are named, in order, each `sdk`-only, to T94o: the budget notice (about 80), then MCP list changes' refresh and summaries (about 100). Neither is a skills item. The later-surface builder stays, since the skill tools need it.
- **Not priced:** a mount that needs its own placing effect at the first activation would add source. The contract's checkpoint point covers it (§ 2, point 3.3).

## 7. The amendment grep

- **Contracts naming T94k.2 at 15ba663** (`git grep -c 'T94k\.2'`): T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1, T94k, T95 and T100.
  - T94a, T94c and T100 name T94k.2 only as "after T94k.2" for T94k.3, and T94k names it in its letter map, Out of scope and Notes. The other twelve route skills and the static prefix to T94k.2 by item.
  - None names MCP list changes as T94k.2's. So 5.2 goes on T94, T94b, T94d, T94e, T94f, T94h, T94i, T94j, T94j.1 and T95; 5.3 on T94g and T94g.1, at their refresh lines (T94g :318, :468; T94g.1 :223, :335); 5.4 on T94k (:31–33, :232–233).
- **T94c :353** takes 5.1 (§ 3.7).
- **DEFERRALS rows naming T94k.2:** D-T26-1, D-T66-5, D-T67-3, D-T80-5, D-T81-4, D-T81-5, D-T94-1, D-T94-3 and D-T94g.1-1. Each routing stays true. D-T82-4 names T94k.1 only, and D-T80-5 gives T94k.1 "its other bindings" (with `offersInstall` on each surface). So 6.1 (D-T82-4), 6.2 (D-T80-5, the later surfaces) and 6.3 (D-T94-1, the insertion with cut 6).
- **The later drafts,** each line naming T94k or T94k.1 for a skills, static-prefix or MCP-list item, where the name must change:
  - T94l :16, "T94k bound skills, MCP and trust"; :279, "skills, MCP and trust (T94k)";
  - T94m :16, "skills, MCP and trust" (in its T94d-to-T94l list); :236, "skills, MCP and trust (T94k)"; :242 and :378, "T94k's D-T67-3 `sdk` binding" (conditional, now T94k.2's firm scope);
  - T94n :16, "skills, MCP and trust" (in its T94d-to-T94m list); :228, "skills, MCP and trust, with the `kernel` admission member (T94k)"; :150, "T94k's D-T67-3 `sdk` binding … if T94k's plan check takes it" (now T94k.2's firm scope); :49 cites ruling 0 for T94k's point 3 for that item's history, which can stay;
  - none names T94k.1 for a skills, static-prefix or MCP-list item.

## 8. The validator dry run

- **When:** 2026-12-02T09:44:59Z to 09:47:07Z, with 36 GiB free. One run, in the foreground, exit 0.
- **The copy** (`X.rMhLOz`) was a fresh `git archive 15ba663` under my scratch directory, with `TMPDIR` and `--json` inside it and a `mktemp` shim first on its `PATH`. A scratch script (`tools/apply.py`, run as `python3 -I -B`) placed into it:
  - a stub T94k.1 contract (`095k_T94k.1__stub.md`, stamping no id) and its row (`| 95k | 095k_T94k.1__stub.md | … | stub | — |`), directly after T94k's row;
  - this contract and its row after the stub's;
  - the Plan extensions and PHASE LOG lines, filled (`<date>` 2026-12-02, or 2026-12-02T09:00:00Z for the stamp; `<base>` `abc1234`; `<chainTip>` `stevenvitali/heniochos-spec1-t94k-1`; `<rounds>` two);
  - CURRENT STATE: `nextTicket` T95 to T94k.2, `updatedAt` 2026-12-02T09:00:00Z;
  - notes 5.1 to 5.4 on their fourteen contracts, and 6.1 to 6.3 at the end of their rows' status cells.
- **Result:** 0 violations, 63 warnings; the JSON report agrees (`build-memory-check/2`, violations 0, warnings 63).
- **Against the 61 accepted lines** (§ 1), every one was printed, plus exactly two:
  - `~ reqindex: ticket 095k_T94k.2__skills-and-static-prefix.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, this ticket's form A line, as ledger lines § 7 gives it;
  - `~ ledger: LEDGER nextTicket 'T94k.2' is not the lowest chain row that has not landed ('T94k.1'; …)`, the stub's line, which T94k.1's real close removes.
- **Cleanup.** The shim kept the validator's 17 temp files inside the copy's `TMPDIR`. The copy was deleted at 2026-12-02T09:47:34Z, and my scratch directory after these notes were written.

## 9. Lengths

`wc -c`, without the newline:
- **the PHASE LOG line:** 1,711 bytes as written and 1,736 filled (limit 2,048);
- **the chain row:** 1,466 (T94k.1's is 1,243 and T94k's 933);
- **the Plan extensions line:** 4,082 as written;
- **notes 5.1 to 5.4, as written:** 1,259, 939, 1,108 and 963;
- **DEFERRALS notes 6.1 to 6.3, as written:** 774, 700 and 742, none holding a `|`;
- **the contract:** 68,239 bytes, 418 lines.

## 10. Writes

I wrote only in `docs/planning/work/BUILD/inserts/T94k.2/` (these three files) and in my scratch directory `scratchpad/T94k.2-draft/`: the copy, `tools/apply.py`, and the PHASE LOG line's two measurement files. Nothing was written to the scratchpad root, `/tmp` or elsewhere in `/private/tmp`. The harness saved two oversized read outputs (T94k.1's contract and T94k's contract) to the session's `tool-results` folder.

## 11. Revision 1, at c728943 (the coordinator's ruling 1 for T94k.2)

### 11.1 Inputs

- **Ruling 1 for T94k.2,** `_coordinator/2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`, and **review 1,** `BUILD/inserts/T94k.2/review-1.md`, SHA256 `a021bc4fd0d32d5d68259797e7ea6d27c99c6968284831390b330255fa4ef75b`, both matched at 2026-12-02T10:14:48Z, before I read them.
- **Ruling 0 for T94k.2,** `_coordinator/2026-12-02-T94k.2-ruling-0.txt`, SHA256 `970eacb73320bf72bb617582b20fb689537b31bd9fee6bf2134055d4738bd353`, matched before I read it.
- **At c728943** (T94k.1's insert, on 15ba663):
  - T94k.1's committed contract, SHA256 `7c4e64adb3bbd88292b2b3c771467bed15b92564509def48b0b31d4671889255`, read in full from c728943. The work copy in `inserts/T94k.1/` now has the same hash;
  - T94k.1's committed notes, `docs/planning/reviews/2026-12-02_insert-T94k.1/notes.md`, SHA256 `c99eec61884b1a0abda181dfed85915488d0049331c170fd175cdfe4296b90ee`, hashed only;
  - `git diff --stat 15ba663 c728943`: 24 files, all under `docs/`, so every code line § 3 cites stands;
  - T94k.1's committed notes on the contracts and on D-T80-5, D-T82-4 and D-T94-1;
  - the mount's evidence (§ 11.3) and the review's anchors I cite: `contracts/src/engine/registry.ts:129–135`, `kernel.ts:2804–2809`, `budget/src/guard.ts:663–668`, `egress/src/broker.ts:5–10`, `tools/src/intake.ts:305–310`, `requirements.ts:138–141`.
- My files stood as returned: the contract `a643f40e…47cf`, the ledger lines `94b3a1e6…5021` and the notes `d7d170d5…6f01`.

### 11.2 The replacements

| id | outcome | why |
|---|---|---|
| R1 | moved, as written, to § 13 | scripts are cut (ruling 1, point 3); point 1 applies only if scripts stay |
| R2 | moved to § 13 | the same |
| R3 | moved to § 13 | the same |
| R4 | moved to § 13 | the script case and its mutants go with the cut; the contract's case 3 now shows `skill.script` absent |
| R5 | moved to § 13 | AC1's script clause goes with the cut |
| R6 | moved to § 13 | the Notes bullet it replaced is gone |
| R7 | moved to § 13 | the contract's invariant now reads that no skill script runs until the script insert |
| R8 | applied as written | deliverable 1, the session |
| R9 | applied as written | Notes, points left to the worker |
| R10 | superseded | the mount is settled now: no form holds, and R10's evidence, extended with a second placement's, is the contract's "No script runs" bullet and § 13 |
| R11 | applied | the resume; `kernel.ts:2805–2809` is cited as :2804–2809, the `try` with the awaited port |
| R12 | applied as written | the resume case |
| R13 | modified | its mint-exclusion clause is dropped (ruling 1, point 5), and so is "with its plane proposal and dispatch permit", which only a script call needs; both go to § 13 |
| R14 | applied as written | deliverable 1, the tool source |
| R15 | applied as written | deliverable 4 |
| R16 | applied as written | deliverable 4 |
| R17 | moved to § 14 | the notice goes to T94o (ruling 1, points 6 and 7) |
| R18 | applied as written | deliverable 5 |
| R19 | applied as written | deliverable 5 |
| R20 | applied as written | § Load |
| L:R1 | applied | 5.3 |
| L:R2 | applied | 6.3's heading as given, its block dropped |
| L:R3 | applied, then extended | D-T81-5 and D-T67-3 also take notes at insert, for ruling 1's two cuts (6.4, 6.5) |
| L:R4 | modified | ruling 1, point 6: it reads that no script runs before the script insert, whose design mints nothing |
| L:R5 | modified | the same |
| L:R6 | applied as written | § 8's T94n bullet |

### 11.3 The mount: the forms weighed, and the cut

A script's argv and `cwd` are `run.mount` joined with its path (`scripts.ts:147–157`). Ruling 1, point 3, asks for a form that places the admitted tree read-only to every command, gives exactly the admitted bytes at each call, runs no effect inside a script call, widens nothing a run's commands may read, and stays inside `sdk`. At c728943 the `exec` profile reads its workspace roots and its `fs.read` grants, and writes its workspace roots and its `fs.write` grants, less the protected roots and the floor's paths (`authority/src/compile.ts:135–179`). The renderer adds the run's temp to both (`sandbox/src/macos/profile.ts:193–194`), and the system read paths (:147, :214).

| form | read-only to commands | exact bytes | no effect in the call | widens no read | inside `sdk` | holds |
|---|---|---|---|---|---|---|
| a copy in a workspace root or the run's temp | no: both are in `write.allow` (`compile.ts:165–168`; `profile.ts:194`) | not after a write | yes, if placed at activation | yes | yes | no |
| a copy under `.heniochos/**` | yes: the floor denies `fs.write` there (`floor.ts:1–5`, `:43–46`; `compile.ts:169–174`) | yes | yes | yes | no: the placing write is denied too, since a materialisation holds every staged path to its decided write scope (`materialize.ts:62`, `:200–215`) and the floor's forbid binds every decision | no |
| the installed root read in place | yes | yes, rechecked | yes | no: it needs an `fs.read` grant over the installed root (`compile.ts:152–156`), which `sdk` would author | no | no |
| a second placement, rendered `read-only-workspace`, its root the materialised tree | yes | yes, with a digest check at each call | yes | yes | not shown: the variant is chosen per backend from the run's mode (`run-sandbox.ts:83–86`), and a run admits through one sandbox core (`composed-run.ts:553`), so this needs a second core per run, with its own fence, takeover, probe and records, none of which ADR-299 to ADR-319 give | not shown |
| an `authority` read-only placement root | yes | yes | yes | yes | no | outside the seam |
| the script through stdin, not a path | — | — | — | — | no: `intentOf` fixes the mount-joined path in the argv (`scripts.ts:147`) | no |

So no form holds inside `sdk`, and ruling 1, point 3, cuts script execution now. The receiving insert takes the `authority` change; § 13 gives its design. The second-placement form is recorded there as the alternative to weigh, since it may be `sdk`-only but needs a second sandbox core.

### 11.4 What else changed

- **The contract:**
  - the reading point is c728943, and T94k.1's forms are cited as its committed contract gives them;
  - the Goal has the moved-items table, in T94j.1's form, and the letter map names the script insert;
  - deliverable 1's resource read: the tool source holds only the resource read. I added one point review 1 did not raise: its effect spec and requirement. A non-`pure` tool needs a requirement (`requirements.ts:138–141`), and an `fs.read` over the installed root would deny or ask every read, since no C0 grant holds it. The candidate is a `pure`, requirement-free read of the admitted, digest-verified bytes, with a stop clause;
  - deliverable 4 loses the notice; deliverable 8's rows follow the cuts (D-T81-5 and D-T67-3 stay OPEN);
  - the ids: REQ-KRN-711 and REQ-SEC-321's script clause go with the script insert, and REQ-KRN-511 with T94o;
  - one ADR, not "one or two".
- **The ledger lines:** the chain row, the Plan extensions line and the PHASE LOG line name both cuts. 5.1 to 5.4 also name the two cuts, since T94k's routing gives T94k.2 D-T81-5 whole and the budget notice. 6.4 and 6.5 are new; 6.3 is dropped. § 8 has the script insert and T94o's cut.

### 11.5 The size

Re-priced on review 1's figures (its finding 11: about 1,800 at the middle, skills about 1,330), then less the two cuts. By file, it is the contract's Notes table.

| deliverable | middle |
|---|---|
| 1, skills less script execution | about 915 |
| 2, the export | about 70 |
| 3, the record | about 0 |
| 4, the static prefix | about 190 |
| 5, later surfaces and list changes | about 145 |
| 6, shared | about 20 |
| **total** | **about 1,340** |

- **The band** is about 890 to 1,680, which is also the landing range. Its high end is under about 1,750, so the resumed catalogue's rebuild stays (ruling 1, point 7), and no conditional cut is named.
- **What the cuts freed** from review 1's 1,800:
  - the budget notice, about 90 with R17's two-dimension mutant;
  - script execution, about 355, less about 10 for the absence assertion. It holds `skill.script`'s definition and executor and `ScriptRun` with its adapter, about 160; the plane's proposal and permit routing, about 10; the mint exclusion, about 20; the mount's form, about 15; and the script case with R4's broker, mint and mount checks and its share of the multi-check margin, about 150.
- **Check:** 1,800 less 90 and 345 is about 1,365, and the by-file sum is about 1,340. The difference is my part-suite price (33 against 46) and rounding.

### 11.6 Points for the coordinator, and stops

1. **The mount: no form holds inside `sdk`** (§ 11.3), so script execution is cut to the script insert, with § 13 its design. Its candidate `authority` change is a read-only placement root. It goes to the operator if the form widens what a run's commands may read. Its size is about 475 at the middle: about 355 in `sdk` and about 120 in `authority`.
2. **The export stays here** (deliverable 2), though its consumer is the script insert's `skill.script`. Ruling 1, point 3, does not list it among the cut's items, and keeping it leaves the script insert `sdk` and `authority` only. Moving it saves about 70.
3. **The resource read's effect spec** is a point review 1 did not raise (§ 11.4). It has a stop clause, and it may need your ruling at the worker's plan check if `pure` is refused.
4. **The notes.** 5.1 to 5.4 now also name the two cuts, on the fourteen contracts that route D-T81-5 and the budget notice to T94k.2. 6.4 (D-T81-5) and 6.5 (D-T67-3) are new. D-T94-1 takes no insert note (L:R2); T94k.2's close note names the cuts.
5. **T117's LV-07 skill leg** ("one admitted skill with a sandboxed script") waits on the script insert. T117's skeleton names no insert, so I drafted no note.

No stop.

## 12. The re-grep at c728943

- **Contracts:** T94k.1's insert added one note each to T94, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1, T94k, T95 and T117 (`git diff --stat 15ba663 c728943`). Its narrowing notes say "D-T82-4 less its refresh clause" and name no home. Its T94c note (:556) places trust and MCP, and its T117 note is the `secret.use` one. So 5.1 to 5.4 stay, each extended with the two cuts.
- **Rows:**
  - D-T82-4's note narrows and names no home, so 6.1 stays.
  - D-T80-5's names `offersInstall` on the first surface only, so 6.2 stays.
  - D-T94-1's names the refresh clause T94k.2's, so 6.3 drops (L:R2).
  - D-T81-5 and D-T67-3 take no T94k.1 note. Their T94k notes give T94k.2 the whole of what ruling 1 now cuts, so 6.4 and 6.5 are added.

## 13. For the script insert: a skill script's execution

This section is the receiving insert's starting point (ruling 1 for T94k.2, point 3), in T94j.1's form. The coordinator carries it into that insert's drafter START. Its text is T94k.2's returned contract's script design, with review 1's R1 to R7 applied as written and R10's evidence, extended by § 11.3. Deliverable numbers are T94k.2's.
- **The insert:** routed by the coordinator with T94n's split, beside the `authority` work owed for LV-04 (`mint_without_ask`), before T117's LV-07 legs. It depends on T94k.2, whose loader, activation, skill tool source and later join it builds on.
- **Its scope:** D-T81-5's script clause (each script call's `ScriptRun`; the script run once as a decided `skill.script` effect in the sandboxed placement, charged to the run's budget); REQ-SEC-321's script clause, bound; REQ-KRN-711, bound; the `instructions` requirement export (below, moved by ruling 2 for T94k.2, point 2); and the `authority` change the mount needs.

**The `instructions` requirement export,** T94k.2's deliverable 2 as its return 2 held it (contract `364e085e…1aee`), byte for byte (ruling 2 for T94k.2, point 2). In it, "deliverable 2" and "this ticket" are T94k.2's; both are the script insert's now.

2. **The `instructions` requirement export** (the coordinator's ruling 1 for T94k, point 2; T94k's review 1, finding 2).
   - **The gap.** The plane takes a call's requirements from the definition's `authority.requires(args)` before the kernel decides (`tools/src/requirements.ts:101–110`; `intake.ts:320`, `:348`). `scriptEffect` refuses a proposal whose requirements are not `[intent.requirement]` or whose timeout differs (`scripts.ts:244–258`). That requirement is built only by the module-private `intentOf` (:126–170), and `index.ts:93–102` exports no builder.
   - **The form.** One narrow additive `instructions` export builds the requirement from the script call's arguments and the run's mount: the argv with the mount-joined path, the `cwd` and `network: "none"`. `intentOf` builds its requirement through it, so the two cannot drift, and it normalises the path as `intentOf`'s file lookup does, so `requires(args)` equals `intentOf`'s requirement for every well-formed call; any mismatch fails closed `script_invalid`. Restating `intentOf` in `sdk` is not taken. Its consumer is the script insert's `skill.script` definition; nothing in this ticket calls it.
   - **The size.** The gate sizes it `export-added`, a minor-sized change, which in 0.x is a patch-number bump (`tooling/api/semver.mjs:10–18`, `:37–58`): `instructions` 0.3.1, whose one ranged dependent, `sdk`, holds `^0.3.0`. The worker re-confirms the version at its base.
   - **The test,** in `instructions`' own suite, red first: the export's requirement equals the one `scriptEffect` checks, for a call with arguments and one without.
   - If the export cannot be additive, the worker stops before writing code around it.

   (REQ-DX-110)
**The design** (cite, don't copy, at its own reading point):
- **`skill.script` joins T94k.2's skill tool source** at the first activation (`SKILL_SCRIPT_TOOL`, `scripts.ts:48`), its definition data in `sdk` over `instructions`' exports, its `requires(args)` the `instructions` export above.
- **Its placement.** `skill.script` declares `sandboxed-exec`, as REQ-SEC-321 words it (spec:2729) and its intent names (`scripts.ts:66–77`), with `SKILL_SCRIPT_SPEC` (:50–54) as its effect spec and a timeout maximum of exactly `SCRIPT_TIMEOUT_MS` (:56), to which intake clamps the asked timeout (`intake.ts:327–348`). The executor passes that clamped timeout as the `ScriptRequest`'s, so a longer ask runs at the maximum rather than failing `scriptEffect`'s check (`scripts.ts:247`). (R2)
- **A script call mints nothing** (review 1, finding 1). (R1)
  - Its one requirement holds `network: "none"` (`scripts.ts:155`), which neither the decision point (`authority/src/scopes.ts:678`) nor the sandbox enforces per command: the `exec` profile is the placement's, and a networked one admits the broker's port to every command (`authority/src/compile.ts:180–190`; `sandbox/src/macos/profile.ts:181–218`).
  - T94j.1's `mint` would put the placement's route token and placeholders on admitted third-party code's request (`run-tools.ts:275–291`, `:497–516`; ADR-318 decision 5). So `seams`' credential condition (`run-tools.ts:585–586`) also excludes a `SKILL_SCRIPT_TOOL` definition: its dispatch loads, mints and revokes nothing, and its command's request carries no `credentials`.
  - `runsInPlacement` is unchanged. A condition on the requirement's network is not taken: every `shell` requirement declares `network: "none"` too (`tools/src/shell.ts:79`), and T94j.1's mint for it stays.
  - The ADR marks for REC.2 that a script still reaches the broker's port, which answers 407 without a token (`egress/src/broker.ts:7–9`), and that built-in `shell` also declares `network: "none"` yet is minted, as ADR-318 landed it (ruling 1 for T94k.2, point 1).
  - So its dispatch loads, mints and revokes nothing, since its requirement declares no network. (R6)
- **One effect.** A call's intent and decision are the decide path's (ADR-316 decision 1), its marker and settle the plane's adapter's (`run-tools.ts:372–555`). The plane routes a script call to the source's executor with its plane proposal and dispatch permit (R13's dropped clause).
- **Each script call's `ScriptRun`** (`scripts.ts:83–94`) is the call's own:
  - `gate`: an adapter whose `run` calls `attempt` once with the call's own dispatch permit and answers its outcome as the call's view (`dispatched`). It begins, dispatches and settles nothing, so the plane's adapter settles the call's one effect;
  - `context`: the call's decision context (`runContext`, `run-approvals.ts:70`; ADR-307 decision 6);
  - `exec`: the permit's handle as the plane observes it (`run-tools.ts:557–575`), with no credentials minted (above), which stamps the call's latest authorization (ADR-316 decision 6) (R3);
  - `budget`: a `ScriptBudget` over the run's guard (`runBudget`, `run-budget.ts:176`; ADR-305 decision 5); the ADR names what it admits;
  - `propose`: the plane's proposal for the call (`proposalOf`, `run-tools.ts:332–349`), which passes `scriptEffect`'s exact-call check (`scripts.ts:244–258`);
  - `mount`: below;
  - `fence`: the placement's holder generation, read from the ledger (ADR-307 decision 9).
- **The mount.** An absolute path where the placement shows the admitted tree, read-only to every command and holding exactly the bytes the call's recheck verified. Any effect that places the tree is its own, decided before the first script call, never inside it. No form inside `sdk` holds (§ 11.3; R10's evidence). The candidates to weigh:
  - **an `authority` read-only placement root.** `PlacementInput` (`compile.ts:43–49`) gains read-only roots, compiled into `read.allow` and never `write.allow` (`:152–179`). The tree is materialised there through T48's manifest (`materialize.ts:259–275`) as its own decided effect at the skill's first activation. At each call, the tree at the mount is hashed against the admitted digest through the files port (`treeDigest`), since `script` rechecks the installed root, not the mount (`skills.ts:797–801`). It goes to the operator if it widens what a run's commands may read;
  - **a second placement rendered `read-only-workspace`** over the materialised tree, possibly `sdk`-only, but needing a second sandbox core per run with its own fence, takeover, probe and records (`run-sandbox.ts:83–86`; `composed-run.ts:553`).
- **The tests** (R4, R5):
  - the skill's script runs once as a decided `skill.script` effect in the sandboxed placement, charged to the run's budget, with one intent, one settle and its load facts under `trust`;
  - a mutant whose adapter calls the run's gate's `run` begins a second effect and fails; a denied script runs nothing;
  - under a networked `exec` profile with the fixture backend's broker hop (T94j.1's `broker-support`), the script's dispatch records no `egress.policy.loaded`, `secrets.placement.minted` or `secrets.placement.revoked` under its gate ordinal. Its stand-in interpreter's request carries no `credentials`, and its dial of the broker's listener is answered 407, while a `shell` call in the same run still loads, mints and revokes; a mutant that mints for the script fails;
  - the run's compiled `exec` profile reads the mount and writes none of it, a mutant mounting it under a workspace root failing, and the tree at the mount hashes to the admitted tree's digest at the call;
  - **its AC clause:** one decided `skill.script` effect in the sandbox, charged to the budget, with its load facts and no credential minted for it; the second-effect and mint mutants fail; a denied script runs nothing; the mount read-only with the admitted bytes, and its mutant.
- **Its invariant** (R7): a script runs only as one decided `sandboxed-exec` effect, over the exact requirement the part checks, with no second effect and no credential minted for it.
- **Its seam:**
  - in `sdk`, `skill.script` on the skill tool source, its executor and `ScriptRun`, the plane's routing with the proposal and permit, and `seams`' credential condition;
  - in `authority`, the read-only root, sized by the gate;
  - in `instructions`, the one additive requirement export, as the moved text above states;
  - none of `kernel`, `contracts` or `tools`.
- **Its stop clauses:**
  - the mount needs a `sandbox` change or more than the read-only root;
  - its form widens what a run's commands may read (then the operator);
  - the mint exclusion cannot be keyed to the tool inside `sdk`;
  - a second effect is needed inside a script call.
- **Its records:**
  - D-T81-5 flips DONE under the date rule with its script clause met, or takes its met-not-flipped note;
  - REQ-SEC-321's and REQ-KRN-711's script bindings are named in its PR;
  - its ADR records the mount's form and the REC.2 readings above.
- **Its size,** at review 1's prices: about 355 in `sdk` (its executor and `ScriptRun`, about 160; the routing, about 10; the mint exclusion, about 20; the mount's `sdk` side, about 15; the script case with its checks and mutants, about 150), and about 120 in `authority` (a plan of about 30 for the root, about 53 at the middle; two `authority` cases at 33), and about 70 in `instructions` (the export, about 35, and its red-first case, 33; ruling 2 for T94k.2, point 2). About 545 in all.
- **Its checkpoint:** before the script case, as ruling 0 for T94k.2, point 3, set it for T94k.2's worker.

## 14. For T94o: the budget notice

T94k.2's cut 1 (ruling 1 for T94k.2, point 7), `sdk`-only, with review 1's R17 applied. T94o's drafter cites it at its own reading point.
- **The notice.** `budgetNotice` (`context/src/budgets.ts:123–138`) joins `runContextPlane`'s config `notices` (`run-context.ts:175`). Its `BudgetWarnings` reader (`budgets.ts:110–111`) is a projection of the run's last committed `budget.limit.warned` before the step, read from the lineage the pre-request point already folds (`run-context.ts:241–275`), since the warning is no `TRANSCRIPT` source (ADR-234). The run's guard commits it at `RUN_WARN_FRACTION` (`run-budget.ts:54–55`, `:209–220`; ADR-305 decision 5; D-T67-3's note of 2026-11-21): `event` is that record's reference, and `dimension`, `consumed` and `remaining` are read by name.
- **The test** (R17): after `budget.limit.warned` records for two dimensions (the guard warns once per dimension a run, `budget/src/guard.ts:663–668`), the next request carries the last one's notice line, keyed by its dimension and event; a mutant that reads the first warning fails.
- **Its AC clause:** the notice follows a recorded `budget.limit.warned` for the last of two dimensions, and its mutant fails.
- **Its records:** D-T67-3 flips DONE under the date rule with the notice met, T94k.1's member and T94k.2's admission having landed, or takes its met-not-flipped note. REQ-KRN-511 (T67's) is named as a binding.
- **Its size:** about 90 (source plan about 20, about 35 at the middle; one `sdk` case at 46 with its two-dimension mutant, about 55).
- **Its seam:** `runContextPlane`'s config, inside `sdk`; no `context` or `budget` change. If the reader needs a `budget` change, its stop rule fires.

## 15. Writes, revision 1

I wrote only in `docs/planning/work/BUILD/inserts/T94k.2/` (the three files) and in `scratchpad/T94k.2-draft/`: a copy of T94k.1's committed contract read from c728943, the copy for the dry run, `tools/apply.py`, and the measurement files. Nothing was written to the scratchpad root, `/tmp` or elsewhere in `/private/tmp`. The scratch directory was deleted after these notes were written.

## 16. The validator dry run, revision 1

- **When:** 2026-12-02T10:26:39Z to 10:28:24Z, with 33 GiB free. One run, in the foreground, exit 0.
- **The copy** (`X.fHAB86`) was a fresh `git archive c728943` under my scratch directory, with no stub, `TMPDIR` and `--json` inside it, and a `mktemp` shim first on its `PATH`. A scratch script (`tools/apply.py`, run as `python3 -I -B`) placed into it:
  - this contract, and its row directly after T94k.1's committed `95k` row;
  - the Plan extensions and PHASE LOG lines, filled (`<date>` 2026-12-02, or 2026-12-02T10:00:00Z for the stamp; `<base>` `abc1234`; `<chainTip>` `stevenvitali/heniochos-spec1-t94k-1`; `<rounds>` two);
  - CURRENT STATE: `nextTicket` T94k.1 to T94k.2, `updatedAt` 2026-12-02T10:00:00Z;
  - notes 5.1 to 5.4 on their fourteen contracts, and 6.1, 6.2, 6.4 and 6.5 at the end of their rows' status cells (6.3 is not applied).
- **Result:** 0 violations, 64 warnings; the JSON report agrees (`build-memory-check/2`, violations 0, warnings 64).
- **Against the 62 accepted lines** (SHA256 `87ec8f7081de743799bc0d698baf5456fa2e48507ce38dd09562701a7d1c501e`), every one was printed, plus exactly two:
  - `~ reqindex: ticket 095k_T94k.2__skills-and-static-prefix.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, ledger lines § 7's line;
  - `~ ledger: LEDGER nextTicket 'T94k.2' is not the lowest chain row that has not landed ('T94k.1'; …)`, which T94k.1's unlanded row causes and its close removes.
- **Cleanup.** The shim kept the validator's 17 temp files inside the copy's `TMPDIR`. The copy was deleted at 2026-12-02T10:28:31Z.

## 17. Lengths, revision 1

`wc -c`, without the newline:
- **the PHASE LOG line:** 1,830 bytes as written and 1,855 filled (limit 2,048);
- **the chain row:** 1,581;
- **the Plan extensions line:** 4,859 as written;
- **notes 5.1 to 5.4, as written:** 1,378, 1,169, 1,147 and 1,143;
- **DEFERRALS notes 6.1, 6.2, 6.4 and 6.5, as written:** 774, 700, 764 and 534, none holding a `|`;
- **the contract:** 71,951 bytes, 422 lines.

## 18. Revision 2, at c728943 (the coordinator's ruling 2 for T94k.2)

### 18.1 Inputs

**Ruling 2 for T94k.2,** `_coordinator/2026-12-02-T94k.2-ruling-2.txt`, SHA256 `97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802`, matched at 2026-12-02T10:29:51Z, before I read it. My files stood as return 2 gave them: `364e085e…1aee`, `e9d91377…5ccd` and `dd8a6f00…3162`. I also read at c728943, for the read's conditions:
- `instructions/src/files.ts`, `segments` (:43–51) and `nodeFiles`' `O_NOFOLLOW` (:60, :113);
- `instructions/src/trust.ts`, `treeDigest`'s link refusal (:94–97, :126) and `verifyLoad`'s `digest_mismatch` (:308–351).

### 18.2 What changed

- **Point 2, the export.**
  - Deliverable 2's text (1,729 bytes, from "2. **The `instructions` requirement export**" to the line before deliverable 3) moved byte for byte into § 13, by a scratch script. Its block there opens with one line naming its source.
  - In the contract it is one line, "Moved to the script insert", with a moved-items row, and AC2 likewise.
  - The Goal says the ticket changes no part but `sdk`. The seam, versions, stop rule, AC7, AC9, AC11, the invariants and the size drop `instructions`, and § Load cites only what deliverables 1 and 4 read.
  - § 13 gains the export's scope, seam and size (about 545 in all: `sdk` about 355, `authority` about 120, `instructions` about 70).
- **Point 3, the resource read.** It is `pure` and requirement-free under its three conditions, each in deliverable 1 with its anchors, its case and the ADR's reading against REQ-SEC-321's body clause:
  - **confined** to the activated skill's installed tree, through the guarded files reader, by a path in the tree's own file list (`skills.ts:305–318`, `:514–518`);
  - **digest-checked** through the recheck at every read (`skills.ts:401–419`; `trust.ts:308–351`);
  - **path-safe:** `..`, absolute or URL paths refused `path_escape` (`skills.ts:293–303`; `files.ts:43–51`), and links refused (`trust.ts:94–97`, `:126`; `files.ts:60`, `:113`).

  The three cases fail under one mutant executor that reads the named path through the files port instead of `read`. The stop clause names any condition that needs a requirement or a change outside `sdk`.
- **Point 4, T117.** Ledger lines 5.5 drafts its note, and § 8's T117 bullet points to it. 5.1, 5.4 and 6.4 name the export with the script's execution.
- **The records.** The chain row, the Plan extensions line and the PHASE LOG line say `sdk` only, the export moved, the read's conditions, the new size, the conditional cut and T117's note.

### 18.3 The size

| deliverable | middle |
|---|---|
| 1, skills less script execution, with the read's three conditions | about 1,095 |
| 3, the record | about 0 |
| 4, the static prefix | about 190 |
| 5, later surfaces and list changes | about 145 |
| 6, shared | about 15 |
| **total** | **about 1,450** |

- **The arithmetic:** revision 1's 1,340, less the export (about 70) and 5 of shared, plus about 185 for the read's three cases and their mutant bullet, priced as four bullets at 46.
- **The band** is about 950 to 1,820, which is also the landing range: source plan 443 at 1.14 or 2.2 times, plus 15 shared; 13 `sdk` cases at 30 or 58; the multi-check margin at 40 or 75.
- **The cut.** The middle is under about 1,750, and the high end is over. So, by ruling 1 for T94k.2, point 7's form, one conditional plan-check cut is named: the resumed catalogue's rebuild (about 130), to T94n beside T94k.1's cut 4. Until it lands, a resume naming a skill selection is refused typed before the writer's hand-over. No cut is taken before review.

### 18.4 Points for the coordinator, and stops

1. **This ticket changes no part but `sdk`.** The script insert is now about 545 (`sdk` 355, `authority` 120, `instructions` 70).
2. **The read's three cases share one mutant:** an executor that reads the path through the files port instead of `read` fails each. The conditions themselves live in `instructions`' `read`, unchanged here. So the `sdk` side the cases guard is that the executor goes through `read` with the activation, over the guarded reader.
3. **One conditional cut** (§ 18.3), since the high end is about 1,820.
4. **5.5 (T117)** is placed after T94k.1's `secret.use` note at the end of T117's contract.

No stop.

## 19. The validator dry run, revision 2

- **When:** 2026-12-02T10:35:28Z to 10:37:35Z, with 34 GiB free. One run, in the foreground, exit 0.
- **The copy** (`X.aPiT8Z`) was a fresh `git archive c728943` under my scratch directory, with no stub, `TMPDIR` and `--json` inside it, and a `mktemp` shim first on its `PATH`. `tools/apply.py` (run as `python3 -I -B`) placed:
  - this contract, and its row after T94k.1's;
  - the filled Plan extensions and PHASE LOG lines;
  - `nextTicket` T94k.1 to T94k.2 and `updatedAt` 2026-12-02T10:00:00Z;
  - notes 5.1 to 5.5 on their fifteen contracts, T117's among them;
  - 6.1, 6.2, 6.4 and 6.5 at the end of their rows' status cells.
- **Result:** 0 violations, 64 warnings, and the JSON report agrees. Against the 62 accepted lines (SHA256 `87ec8f70…501e`), every one was printed, plus exactly two:
  - my `reqindex` line for REQ-DX-110;
  - `~ ledger: LEDGER nextTicket 'T94k.2' is not the lowest chain row that has not landed ('T94k.1'; …)`.
- **Cleanup.** The validator's 17 temp files stayed in the copy's `TMPDIR`. The copy was deleted at 2026-12-02T10:37:42Z, and the scratch directory after these notes were written.

## 20. Lengths, revision 2

`wc -c`, without the newline:
- **the PHASE LOG line:** 1,874 bytes as written and 1,899 filled (limit 2,048);
- **the chain row:** 1,644;
- **the Plan extensions line:** 5,078 as written;
- **notes 5.1 to 5.5, as written:** 1,509, 1,169, 1,147, 1,301 and 1,364;
- **DEFERRALS notes 6.1, 6.2, 6.4 and 6.5, as written:** 774, 700, 987 and 534, none holding a `|`;
- **the contract:** 73,506 bytes, 424 lines.

## 21. Revision 3, at 3470521 (the coordinator's ruling 3 for T94k.2): the pre-review revision at T94k.1's close

### 21.1 Inputs

- **Ruling 3 for T94k.2,** `_coordinator/2026-12-02-T94k.2-ruling-3.txt`, SHA256 `0a46d257700adb827f2e0c99c9d41e9dd7b3ba575b2ba3c6156eabecd6f761a3`, and the chain notes, SHA256 `8b7199c1c95a9e5ff9ce13a50e52990a331dda36564c2787bd1d5c643a05a505`, each matched at 2026-12-02T11:36:41Z, before I read it.
- My files stood as return 3 gave them: `767a0780…016d`, `ddb4bfd4…fefc` and `d5a75dba…54fd`.
- **Read at 3470521:**
  - ADR-320 and ADR-321, in full;
  - `git diff --stat 15ba663 3470521`, and the diffs of `composed-run.ts`, `host.ts`, `run-admission.ts`, `run-tools.ts`, `composed-resume.ts` and `run-takeover.ts`;
  - `run-trust.ts` in full, and `run-mcp.ts`'s `RunMcp`, `mcpPlacements` and `runMcp` regions;
  - `kernel.ts`' and `wiring.ts`' new regions;
  - T94k.1's close notes on DEFERRALS (`git diff c728943 3470521 -- docs/tickets`), and the LEDGER's CURRENT STATE.
- **The chain notes' T94k.1 section** (lines 2501–2549 of the hashed file), read after the dry run. It agrees with each landed fact cited here:
  - `sdk` binds the late member only with a server, and "T94k.2 binds it on every run";
  - the skill sources and MCP list changes "must extend the plane after the first surface, which `extend` does not yet do";
  - a read-only or plan run's tool set is fixed before the member;
  - "only a `path` input resolves at C0", the root of § 21.3's resolver seam.

### 21.2 The lines re-cited

Every other file the contract cites is unchanged from 15ba663 (`git diff --stat 15ba663 3470521` lists only the files below under `packages/`).

| file | cite | at c728943 (= 15ba663) | at 3470521 |
|---|---|---|---|
| `sdk/src/defaults/composed-run.ts` | `ComposedRunRequest` | :150–171 | :159–184 (with `trust` and `mcp`, :180–183) |
| | `ComposedRunSeams`; `summariser` | :176–192; :190–191 | :189–205; :203–204 |
| | `ComposedRunDeps` | :193–210 | :206–223 |
| | `buildRun` | :409–417 | :430–438 |
| | `extra` | :436–445 | :461–468, with `{ part: "trust" }` at :465 |
| | the records' route | :515–521 | :559–566 |
| | the run's one sandbox request | :553 | :600 |
| | the set holder and the rebind | :726–736 | :773–794, with T94k.1's resume check at :777–791 |
| | the registry; the filler | :777; :780 | :835; :838 |
| | the plane | :996–1019 | :1103–1128 |
| | the envelope's ceilings | :1022–1023 | :1131–1132 |
| | `runContextPlane`; `surface`; `instructions` | :1024–1032; :1031; :1032 | :1133–1141; :1140; :1141 |
| | the resume binding; `effects`; `finish` | :1081–1137; :1089–1110; :1119–1137 | :1190–1256; :1198–1219; :1228–1256 (optional servers at :1245–1254) |
| | the `createRun` wrap; `instructionSet` | :1186–1207; :1208–1255 | :1305–1329; :1330–1377 |
| | the hand-over; the materialisation; `compileRunSet`; the generation | :1219–1228; :1229–1240; :1241–1249; :1248 | :1341–1350; :1351–1362; :1363–1371; :1370 |
| | new: `runTrust`'s call; `late` bound with servers only; `lateAdmission`; `closingBefore` | — | :524–534; :598; :1074–1085; :1548–1563 (used at :1322–1327) |
| `sdk/src/defaults/run-tools.ts` | the built-ins' executor | :595 | :629–645 (the MCP executor beside it) |
| | `composedToolPlane`'s compile | :307–320 | :359–365, through `surfaceOf` :328–357 |
| | `seams`; `execute` | :576–598; :622–652 | :620–648; :683–713 |
| | new: `extend` | — | :653–661 |
| `sdk/src/defaults/host.ts` | `instructionFiles` | :62–63, :95–96 | :69, :102, :297 |
| | new: `extensions`, `installedExtensions` | — | :104, :298; :196–219 |
| `kernel/src/kernel.ts` | a `principal-input@1` record | :708–723 | :720–735 |
| | an input's admission | :2640–2710 | :2676–2749 |
| | the mode's tool set | :1149 | :1163 |
| | the resume port | :2804–2809 | :2843–2848 |
| | new: the late member's call | — | :2380–2431 |
| `kernel/src/wiring.ts` | new: `LateAdmissionAnswer`, `KernelAdmission.late?` | — | :149–166 |
| `sdk/src/defaults/run-mcp.ts`, `run-trust.ts` | new | — | `RunMcp` :100–107, `runMcp` :139–261; `runTrust` :51–100, `extensionsRoot` :48 |

**§ 13's design** cites `run-tools.ts` at 15ba663. Its drafter re-cites it at its own reading point. At 3470521 those lines are:

| cite | at 15ba663 | at 3470521 |
|---|---|---|
| `runsInPlacement` | :240–242 | :251–253 |
| `credentialed` | :275–291 | :288–304 |
| the mint after the marker | :497–516 | :541–560 |
| `proposalOf` | :332–349 | :376–393 |
| the adapter | :372–555 | :416–599 |
| `observed` | :557–575 | :601–619 |
| `seams`' credential condition | :585–586 | :629–630 |

§ 13 is not edited: its export block is byte for byte.

### 21.3 T94k.1's landed forms, and what they changed here

- **The late member** is `KernelAdmission.late?(run)` with `LateAdmissionAnswer` (ADR-320 decisions 1 to 3), and its `sdk` side is `lateAdmission`. `runAdmission`'s `late` is bound only when the run configures an MCP server (`composed-run.ts:598`; ADR-320, Consequences). R16 binds it on every run, so deliverable 4 now names that change against ADR-321, and AC10 names any landed case it moves.
- **Trust:** `runTrust` and its reader `trust.value` are the loader's `admissions`.
- **The resolver.** This is a seam the earlier revisions did not see. `CompositionHost.extensions(root)` resolves only a `path` input (`host.ts:196–219`; ADR-321 decision 4). `createSkills`' `load` resolves a selected skill by its tree digest (`skills.ts:437–441`), so with the landed resolver every load would refuse `feature_unavailable`.
  - **The form:** the selection names each skill by its installed path. `buildRun` resolves and digests each path, and the loader's `resolver` maps a selected digest back to that root, refusing any other digest as the landed resolver refuses. All of it is `sdk`.
  - **Its cost:** a stop clause, the ADR line, and about 25 more (§ 21.5).
- **The install check** is `offersInstall` in `surfaceOf`, on every compile (ADR-321 decision 5). A later surface compiled through `extend` is checked there, the named tool left off and the run proceeding. Deliverable 5 says so: R19's clause about a later refusal no longer arises. Its case gains one assertion.
- **`extend`** adds sources and recompiles (ADR-321 decision 12). A refreshed MCP listing must replace its server's source (`mcp:<id>`, `client.ts:485`), and the registry refuses a duplicate id. So the later join replaces a source by its provider, inside `sdk`, which deliverables 5 and 7 and the stop rule state.
- **MCP:** `run-mcp.ts`, with `RunMcp.connection(server)`, gives the refresh its connections. The size table's `mcp.ts` row reads `run-mcp.ts`.
- **The revoke** (`closingBefore`) and the fail-closed resume (`composed-run.ts:777–791`) are cited where the catalogue's rebuild sits beside them.
- **The two REC.2 points** (ruling 3, point 2), now in deliverable 1:
  - **The start's settle reaches the first request as user text.** No skill step is an effect outside a model call, so skills add no unpaired chunk, and the static prefix measures the stable and context tiers only.
  - **A read-only or plan run's tool set is fixed before the member.** The skill tools join later still, so such a run never has them.
- **The versions:** `sdk` 0.11.0 to 0.12.0, approved (ruling 0, point 1); `kernel` 0.11.0 is untouched.
- **ADR-322** is named in deliverable 8 and AC9.

### 21.4 The records

- **The chain row** sits after T94k.1's committed `95k` row. It names the digest resolver and the member on every run.
- **`<base>` and `<chainTip>`** are filled with 3470521 and `stevenvitali/heniochos-spec1-t94k-1` everywhere in the ledger lines.
- **The PHASE LOG line** reads about 1,475, and its Deferrals list drops D-T82-4.
- **The CURRENT STATE edit** is unchanged: T95 to T94k.2. At 3470521 `nextTicket` is T95 and `lastCompleted` T94k.1.
- **Dropped as a repeat:** 6.1 (D-T82-4). T94k.1's close note says the row "Stays OPEN for its refresh clause …, T94k.2's by cut 6", which is 6.1's routing.
- **Kept, and why:**
  - 6.2 (D-T80-5): T94k.1's close met `offersInstall` on the first surface only. It now names `surfaceOf` as the check.
  - 6.4 (D-T81-5): no T94k.1 note touches the row.
  - 6.5 (D-T67-3): T94k.1's close gives T94k.2 the notice, which ruling 1 for T94k.2 moved to T94o.
  - 5.1 to 5.5: T94k.1's close noted no contract.
- **6.3 stays not applied.**

### 21.5 The size

| deliverable | middle |
|---|---|
| 1, skills, with the digest resolver (about 25 more in `skills.ts`: plan 236 to 251, middle 413 to 439) | about 1,120 |
| 3, the record | about 0 |
| 4, the static prefix | about 190 |
| 5, later surfaces | about 145 |
| 6, shared | about 15 |
| **total** | **about 1,475** |

- **The band** is about 970 to 1,850, which is also the landing range.
- **No other re-cite moves it.** The member on every run and the source replacement fall inside deliverable 4's and the later join's plan figures.
- **The conditional cut stands:** the resumed catalogue's rebuild, about 130, to T94n.

### 21.6 Points for the coordinator, and stops

1. **The resolver** (§ 21.3) is the one new seam from T94k.1's landed code. It is `sdk`-only, with a stop clause. The selection now names skills by installed path.
2. **The member on every run** changes ADR-321's binding (only with servers). Every fresh composed run then has a late step. A landed T94k.1 case asserting otherwise is listed in AC10.
3. **6.1 is dropped as a repeat** of T94k.1's close note on D-T82-4.

No stop.

## 22. The validator dry run, revision 3

- **When:** 2026-12-02T11:45:21Z to 11:46:54Z, with 36 GiB free. One run, in the foreground, exit 0.
- **The copy** (`X.qQRbrW`) was a fresh `git archive 3470521` under my scratch directory, with no stub, `TMPDIR` and `--json` inside it, and a `mktemp` shim first on its `PATH`. `tools/apply.py` (run as `python3 -I -B`) placed:
  - this contract, and its row after T94k.1's committed `95k` row;
  - the Plan extensions line, with `<date>` 2026-12-02T11:30:00Z, and the PHASE LOG line;
  - `nextTicket` T95 to T94k.2 and `updatedAt` 2026-12-02T11:30:00Z;
  - notes 5.1 to 5.5 on their fifteen contracts;
  - 6.2, 6.4 and 6.5 at the end of their rows' status cells (6.1 is dropped and 6.3 is not applied).
- **Result:** 0 violations, 63 warnings, and the JSON report agrees. Against the 62 accepted lines (SHA256 `87ec8f70…501e`), every one was printed, plus exactly one: `~ reqindex: ticket 095k_T94k.2__skills-and-static-prefix.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`. There was no `nextTicket` warning.
- **Cleanup.** The validator's 17 temp files stayed in the copy's `TMPDIR`. The copy was deleted at 2026-12-02T11:47:00Z, and the scratch directory after these notes were written.

## 23. Lengths, revision 3

`wc -c`, without the newline:
- **the PHASE LOG line:** 1,891 bytes as written and 1,890 filled, `<date>` and `<rounds>` its only placeholders (limit 2,048);
- **the chain row:** 1,728;
- **the Plan extensions line:** 5,162 as written;
- **notes 5.1 to 5.5, as written:** 1,509, 1,169, 1,147, 1,301 and 1,364;
- **DEFERRALS notes 6.2, 6.4 and 6.5, as written:** 766, 987 and 534, none holding a `|`;
- **the contract:** 80,112 bytes, 440 lines.
