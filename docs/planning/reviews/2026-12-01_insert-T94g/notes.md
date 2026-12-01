# T94g drafter notes

The T94g insert drafter (Claude Code, claude-opus-5-5, xhigh) wrote these at 2026-11-30T07:00:52Z, reading the repository at 99fd78f, revised them at 2026-11-30T09:18:13Z under the coordinator's rulings 0 and 1 for T94g and review 1 (§ 10), again at 2026-11-30T09:36:05Z under ruling 2 (§ 11), and at 2026-12-01T04:10:11Z under ruling 3, reading at T94f's close, e07b6a6 (§ 13).

## 1. Inputs

Every input START names was re-hashed before it was read, and each matched:
- the T94 split's plan check (`f4858ada…0b4`) and run-ledger plan (`f991536d…160`);
- the rulings: T94 ruling 1 (`a9ba588a…1d0`); T94c rulings 0 (`40fb80c1…8f8`) and 1 (`a5ce26ee…123`); T94d ruling 0 (`95089638…9a91`); T94e rulings 0 (`86864443…0498`) and 1 (`010f8b91…3be6`); T94c's worker ruling 1 (`100ed17e…f6dc`); T94f rulings 0 (`7828c0a7…39e5`) and 1 (`c884ed05…02b1`);
- T94c's `ledger-lines.md` (`6d01c665…a539`) and `notes.md` (`b435ec0f…046c`);
- T94d's contract draft (`273302bf…6f63`) and `ledger-lines.md` (`4fe6c395…855c`);
- T94e's `ledger-lines.md` (`b12ce96c…eb7dc`);
- T94f's `review-1.md` (`6b965ac6…7e2f`), finding 5. T94f's draft files were not read.

For the revisions: ruling 0 for T94g (`fef3839a…b964`), review 1 (`e96962c4…7b0b`), ruling 1 for T94g (`7a07f713…2df8`), ruling 2 for T94d (cited then as `3ef8d613…8b91`; the file now hashes `2c94101b…7d3c`, which ruling 3, point 7, found stale, and which these files now cite) and ruling 2 for T94g (`a2e46b2d…9893`). For revision 3: ruling 3 for T94g (`8d992cd5…0b64`), ruling 0 for T94o (`47f88f1d…59c3`), ruling 0 for T94h (`8729dbf5…7e8a`), ruling 6 for T94d's worker (`e9c51cb4…9c1f`) and worker rulings 1 to 3 for T94f (`75e6f3f4…bef`, `8f71614e…eda`, `a7181e06…2e2f`), each re-hashed, with every earlier file re-hashed equal. The repository was read at e07b6a6 through the main checkout's object store (`git show`, and a `git archive` copy in the scratch directory, deleted after); the build worktree was not touched.

Everything in the repository was read at 99fd78f with `git show`, `ls-tree` or `grep`. That covered T94's and T94c's contracts, ADR-296 and ADR-299, the manifest's sections, DEFERRALS (D-T94-1 to -4, D-T94a-1, D-T94b-1, D-T21-1 and every row in scope), the spec rows, and the packages START lists. The chain notes were read from T85 on, with the sections for T52, T53, T54, T66, T67, T75, T75a, T76, T76a, T80, T81, T81a, T82 and T82a. T94c's committed contract hashes `0bda9452…8114` as `git show` gives it. T94c's landing at 1eb1297 is cited from ruling 2 for T94d only; nothing was read at 1eb1297.

## 2. Choices

1. **The kernel cannot host the context plane at 99fd78f.** This is the finding the size turns on. The rows read as bindings, and T94's plan check sized them at about 130 lines each. But:
   - `KernelDeps.project` is synchronous (`kernel.ts:285–289, :331`), called at :1388. The assembler is async and reads content (`assemble.ts:832`).
   - The `compact` transition (`table.ts:84`) has no branch in the drive loop, so it falls to `${d.kind}_unbound` (`kernel.ts:2328`).
   - Row 8 ends the run on an overflow, from an error (`kernel.ts:1567–1569`) or a `context_window_exceeded` stop (:1520–1523), before `decideRetry` is ever asked. REQ-KRN-519 (spec:2638) says "the kernel retries the step up to `overflowAttempts`".
   - Nothing runs before a `model_step`. REQ-KRN-520 makes threshold compaction "driver-applied before each `model_step`".
   - The kernel has no `context` peer (`kernel/package.json`), though graph row 33 lists `context` among its deps. ADR-251:59 sends "driving the chain from the kernel's step" to "T94's composed run". ADR-254's context says the summariser's reservation, call and charge are "the composition's", and `compact.ts:441` says "a summariser call the composition makes". The kernel is a composition-kind part (`package-graph.csv:33`), and `sdk` adds no mechanism (REQ-DX-110).

   Ruling 0 for T94g (point 2) took form (b): the kernel drives the injected chain at K1's points through its allowed `context` edge.
2. **Revision 2 is built in `model`.** `requestedDraft` writes revision 1 only (`records.ts:43–60, :170`). T66's harness builds revision 2 by hand, "playing the composition" (`context/test/harness.ts:1–4`). T94c's and T94d's ADRs reject `sdk` wrappers over another part's records, so the contract asks for one additive `model` export, with a stop on a breaking form. Ruling 0, point 3, accepted it.
3. **Revision 2's `request` is the assembler's chunk manifest.** `readRequest` refuses a record whose manifest's chunk count differs from the stored assembly's segment count (`requests.ts:84–130`). The client's `digest+artifact` capture stores the dialect body as one segment (`client.ts:565–575`). ADR-232 says "the request-body chunks are the assembler's chunks", and its revisit trigger names this exact conflict. Ruling 0, point 4, keeps T94d's capture member, and the ADR states whether the composed path still asks for it.
4. **The instruction set is compiled at `opened`.** ADR-296 decision 4 has it "compiled before assembly". But `compileInstructions` captures through `CompileDeps.content` (`compile.ts:73–90`), and a capture needs the run's writer (`ledger.ts:196–197`), which exists only after the header commits (`kernel.ts:1028`). The only header-time content is the task (`contracts/src/run/content.ts:57–59`). So the set is compiled once `opened` hands over the writer, before the first request. Review 1's finding 10 kept the filler a value at assembly, with the run's set reaching `RunContext.instructions` from that compile.
5. **The `context`-kind attribution.** The ledger gives a draft the first header producer whose part owns its kind (`ledger.ts:592–601`). `KERNEL_PRODUCERS` has no part-only `context` producer (`kernel.ts:231–240`). So `context.edit.recorded` from `prepareHistory` carries `compact`'s instance id, though the silent `assemble` produced it. On A1, with no `compact` instance, the edit would be refused (review 1, finding 8), so the contract has the start function add a part-only `{ part: "context" }` there, or stop.
6. **D-T82-4's credentials (START item 5).** This ticket calls no T94e handle at an MCP server's start. T94e's handle is the model placement's, minted at admission (T94e's ledger lines § 6.2). An MCP server's `PlacementCredentials` (`tools-mcp/src/client.ts:74`) is a tool placement's `secret.use` routes, which only `mint` at that placement's dispatch returns, and that is T94j's (ruling 1 for T94e, point 2). Ruling 0 for T94g, point 5, sends the clause back to D-T82-4 in T94k, after T94j's `mint`.
7. **The spill revision went on to T94e** (ruling 2 for T94d, point 3; ruling 1 for T94g, point 2; ruling 2 for T94g, point 1). Its anchors are re-read at 99fd78f: `contracts/src/sources/effects.ts:181–189`, `contracts/src/run/effects.ts:178, :195`, `tools/src/dispatch.ts:93, :241`, `context/src/handles.ts:104, :118`, `contracts/src/schemas.ts:204`, `effects/src/drafts.ts:26` and `tooling/registry/kind-fields.json:41`. They are carried, with the form and the registration order, in ledger-lines § 8's note for T94e's drafter. D-T69-5's later request stays here (§ 11).
8. **Requirement-index form A,** as T94a to T94f use it. Only REQ-DX-110 is listed. The ids bound but owned elsewhere are in Notes only, because the validator reads every id in the `## Requirement IDs` section.

## 3. The row-by-row binding table

Each row was re-read at 99fd78f and re-confirmed at e07b6a6, with the lines given as they read there. "Home" is as ruled, in ruling 0 for T94o's letters.

| row | what it asks (short) | the seam | evidence at 99fd78f | home |
|---|---|---|---|---|
| D-T66-5 | `assemble` in the model step over the recorded surfaces, plan text, instruction set, skills index, host facts and `DialectLayout`; the chunks through the request-body manifest; revision 2 through `model`'s recorder; `checkPrefixStability` finds nothing | `KernelDeps.project`, awaited; the call recorder; a `model` builder | `kernel.ts:331, :1388` (synchronous); `assemble.ts:832`; `records.ts:43–60, :170` (revision 1 only); `bodies.ts:550–555`; `requests.ts:84–130, :183`; `client.ts:565–575`; ADR-232 | T94g (the skills index D-T81-5's, at T94k) |
| D-T75-3 | `createCompactionChain` in the model step: the implicit directive, K2 §4.3's groups, `onOverflow` on row 8 with retries and `kernel.retry.scheduled{context_overflow}`, `Finished.end` as the outcome; the observation, the fallback window, `dormantKnobs`, the state port; and the summariser's half (its note of 2026-11-20) | the kernel's model step, through an injected `KernelDeps` member with its observation builder, summariser request assembler and state check | `table.ts:72, :84`; `kernel.ts:1520–1523, :1567–1569, :2328`; `compact.ts:71–83, :441, :489–522, :622`; `package-graph.csv:33`; ADR-251:59; ADR-254 decision 11 | T94g |
| D-T76-3 | `createStatePort` as `ChainDeps.state`; `checkStateInvariant` before a main request after an applied compaction; a record failing `checkCompactionBindings` refused at append; `production: true` (met by T94) | the chain's deps; the kernel's step | `block.ts:193, :245–250`; `compact.ts:1179`; T94's note of 2026-11-28 | T94g |
| D-T69-5, the settle | the spill binding on the settle | `contracts` and `effects` | the anchors in § 2.7; ruling 0 for T94d, point 1; ruling 2 for T94d, point 3 | T94e, landed (ADR-304 decisions 6 to 8) |
| D-T69-5, the later request | a later request prints the handle only after its commit | `checkPrinted` in the projection | `handles.ts:236`; only `oracle.ts` calls it (`context/src/oracle.ts:176–231`) | T94g |
| D-T78-4, the refold | the message projection's history refolded from the transcript after a resume | the projection over the ledger's transcript; the resumer's views; `resumeInstructions` | ADR-260 decision 9; `effects/src/resume.ts:155, :795–810`; `transcript.ts:361`; `instructions/src/binding.ts:221–240`; ruling 0 for T94f, point 5 | T94g (or T94j, by the conditional plan-check cut, ruling 2 for T94g, point 2) |
| REQ-RUN-216 (D-T21-1) | the composed binding for `compact` and `instructions` | T94c's header producers and this ticket's records | `ledger.ts:25, :592–601`; `kernel.ts:231–240`; `overlays.ts:26–31`; T94c's deliverable 3 | T94g |
| the `instructions` filler | the run's set, with file reads through the host port | `compileInstructions` over the host port's reader at `opened`, into `RunContext.instructions` | `sdk/src/defaults/assembly.ts:84–88, :195–196`; `composed-run.ts:159–160` (ADR-301's stand-in); `compile.ts:62–71, :248`; `files.ts:61`; `ledger.ts:196–197`; `kernel.ts:1025`; ADR-299 decisions 6 and 12 | T94g |
| D-T53-3 | the byte scan over SQLite with the real keystore, after the set is compiled, revealed and committed | instruction content through the run's content store | `compile.ts:73–80, :248`; `binding.ts:49`; `ledger/src/content.ts:88–107`; ADR-299 decision 2; T72's byte scan (SD-186) | T94n, as T94k's cut 1 (ruling 0 for T94o) |
| D-T54-4 | a downgraded call's warning readable from the run's records (the derived reading, accepted on 2026-11-16) | the recorded surface and the call's `strict` | `tools/src/surface.ts:374, :452`; `records.ts:146–168`; the row's note | T94n, as T94k's cut 1 (ruling 0 for T94o) |
| D-T67-3 | `admitContext` in admission with `checkStaticPrefix`, its refusal in the kernel's admission order; the static budgets; `budgetNotice` over `budget.limit.warned` | the admission order; the assembler's `budgets` and notices | `budgets.ts:61, :123`; `assemble.ts:116–128`; `wiring.ts:121–133` (no budget cause); `kernel.ts:924–996`; `AssemblyInput.surfaces` needs a recorded surface | T94k |
| D-T52-7 | `inspect`'s `TRANSCRIPT` and `HANDLE_TABLE` | `InspectDeps.projections` | `effects/src/replay.ts:270–281`; `transcript.ts:318`; `handles.ts:128` | T94n, as T94k's cut 1 (ruling 0 for T94o) |
| D-T80-5 | the journal's writer context and the runs' `{ part: "trust" }`; the resolver; `trust.load.*` in the run's groups; `admissionReader` to `tools-mcp`; `offersInstall`; `checkAdmissionStore`; `reconcileAdmissions`; `binding.trust` | the start function's producers; the trust journal | `ledger/src/journal.ts:20`; `instructions/src/admission.ts:317, :364, :435`; `compose/src/resolve.ts:578`; `kernel.ts:231–240` (no `trust`); T94f's review 1, finding 5 | T94k |
| D-T81-4 | a refused skill's and an activation's durable record | a record the registry admits, or REC.2's owner ruling | `skills.ts:107–112`; ADR-265; no `skills` graph part; `instruction.refused` unstated (chain notes, T53) | T94k, or REC.2 |
| D-T81-5 | `createSkills`' deps; `catalogueChannel`; the index to the assembler; `skill_loaded` deliveries; `ScriptRun` | the skills deps over the engine, input, decision and tools seams | `skills.ts:89–96, :233, :321`; needs T94h's authentication and input, T94f's decision context and T94d's registry | T94k |
| D-T82-4 | `McpPlacement`, with `PlacementCredentials`; `admissions`; `content`; `record`; the cache; the clock; the run's refusal; `refresh()` and the surface before each request; `tool.version`; `execute` | the placement over `SandboxHandle.interactive`; T94g's pre-request point; T94j's `mint` | `tools-mcp/src/client.ts:67–77, :97–112, :131, :557–581`; its notes of 2026-11-26 and 2026-11-27 | T94k, whole (ruling 0, point 5) |

## 4. The size by file, as revised at e07b6a6

Raw estimates, formatted code with tests, before any margin (ruling 3 for T94g, point 9).

| file or area | lines |
|---|---|
| `kernel/src`: the member and its plumbing ~60, the awaited projection ~10, the implicit directive ~70, the summariser's call over the extracted model-call path (`kernel.ts:1363–1619`) ~120, `compact` ~15, row 8's retry by error and stop with its end ~55, INV-K2-1 and -2 ~25 | ~355 |
| `kernel/test` | ~300 |
| `model/src` and its tests: revision 2's builder | ~25 + 35 |
| `contracts`: revision 2's `adapter.kind` pattern, and its test | ~5 + 20 |
| `sdk/src/defaults/`: the projection ~170, the recorder ~25, the chain and port ~60 with the observation builder ~50, the summariser request assembler ~25 and the state check ~15, the instruction set ~55 with the host reader and A1's producer ~10, the resume's `resumeInstructions` branch ~20 | ~430 |
| `sdk` tests: the projection with the later request ~130, revision 2 ~60, the chain and port ~150, the instructions and producers ~115, the resume through `resumeComposedRun` ~80, removing the `project` and `fillers` stand-ins from `test/composed-support.ts` and `ComposedRunSeams` ~30, the scan ~10 | ~575 |
| **total** | **~1,745 (about 1,500 to 2,000)** |

By deliverable: 1 about 655; 2 about 300; 3 about 170; 4 about 300; 5 about 180; 6 about 100; the stand-ins' removal about 30; 9 about 10. Deliverables 7 (T94n) and 8 (T94e) moved.

- **Deliverable 6 shrank,** from about 140 to about 100. T94f landed the resumer's views (`composed-run.ts:821–845`) and the shared `buildRun` (ADR-307 decisions 1 and 3), so the projection and member carry over with no resume-side code. What is left is the `resumeInstructions` branch on `buildRun`'s `resumption` and the tests through `resumeComposedRun`.
- **Two items grew it:** `adapter.kind` (about 25, ruling 3, point 4) and the removal of ADR-301's two stand-ins with their test support (about 30).
- **Against the plan check.** T94's plan check put this slice at about 1,300. That did not count the `kernel` change (about 655 with tests), the tests on a real store, the summariser's half, the revision-2 builder or `adapter.kind`.

## 5. The cuts

- **Taken by ruling 0 (point 1):** skills, MCP and trust (D-T80-5, D-T81-4, D-T81-5, D-T82-4 whole), with D-T67-3 and D-T52-7, to T94k.
- **Taken by ruling 1 (point 6):** cut 1, deliverable 7 (D-T54-4 and D-T53-3), to T94k. The summariser's half is not a cut: it would split `kernel` mechanism across two inserts.
- **Re-lettered by ruling 0 for T94o:** D-T52-7, D-T54-4 and D-T53-3 left T94k as its cut 1, to T94n. The docs page and the closes are T94o's.
- **Taken by ruling 2 (point 1):** cut 2, the spill revision, to T94e, which landed it.
- **This ticket now** is about 1,745, at the read budget's edge. Two conditional plan-check cuts are ready, neither touching the `kernel` change:
  - **first** (ruling 2, point 2): deliverable 6 (about 100), to T94j, beside D-T78-4's `resumeApprovals`, so D-T78-4 closes there. This ticket is then about 1,645;
  - **second,** proposed here: deliverable 3 (revision 2's builder, `adapter.kind` and the recorder, about 170), to T94n, the shared overflow (ruling 0 for T94o; ruling 3, point 6), before T101. Requests stay revision 1 with the client's stored body until it lands. This ticket is then about 1,475.
- **T94k,** less its cut 1 (about 240) and the closes: about 1,400 (about 1,200 to 1,650). That is D-T80-5's eight bindings about 340, D-T81-5 with `ScriptRun` in the sandbox about 420, D-T81-4 about 80, D-T82-4 whole with its credentials and a composed stdio case about 360, and D-T67-3 about 200. Its D-T67-3 likely needs a narrow `kernel` touch, which its drafter weighs and the coordinator rules on. Its plan-check cuts go to T94n.

## 6. Amendment notes

The grep was of every contract from row 96 on, at 99fd78f and again at e07b6a6, for `T94`. It finds T95, T96, T97, T98, T99, T100, T103, T104 and T111.
- **T95, T100 and T103** name a T94 insert as the source of the composition this ticket binds, and take ledger-lines 5.1 to 5.3. T95's note now sends D-T52-7 to T94n.
- **T96, T97, T98, T99 and T104** name only the surface, `LiveCoreComposition`, the sidecar or the reader. No note.
- **T111** names T94's re-export check. No note.
- **T94's, T94a's and T94b's** committed contracts name T94g for skills, MCP and trust, or T94n for the closes (their notes of 2026-11-30 at e07b6a6). They take 5.4 to 5.6, in ruling 0 for T94o's letters, with the closes at T94o.
- **T94c's** committed contract took its note at T94d's insert commit (ruling 1 for T94g, point 5). T94d's to T94f's contracts landed with their own routing, so no 5.8 to 5.10 is drafted.

## 7. Notes routed to later inserts

These are in ledger-lines § 8:
- **T94k:** its rows, size, seams and blockers, its `kernel` touch for D-T67-3, and T95's note.
- **T94n:** T94k's cut 1 firmly, D-T69-5's other clauses, T94g's second conditional cut, and T95's and T100's notes.
- **T94o:** the closes and the docs page's context-plane section.
- **T94i:** the census's call sites and records, and the `context`-kind attribution reading.
- **T94j:** it closes nothing, the credential clause leaves, its fallback is T94n, and T94g's first conditional cut.
- **T94h:** what waits on its engine.

## 8. Points for the coordinator

Rulings 0 to 3 for T94g answered every point this draft raised. What remains is left to later steps:
1. **The conditional plan-check cuts:** deliverable 6 to T94j, then deliverable 3 to T94n.
2. **T94k's D-T67-3 `kernel` touch,** which T94k's drafter weighs from the code, and the coordinator rules on.
3. **Two citation differences from ruling 3:**
   - its point 3 cites ADR-305 decision 12 for the broker's fail-closed `budget_unavailable`, which is in decision 14 at e07b6a6 (decision 12 is the removed seam members);
   - its point 5 cites ADR-304 decisions 4 and 5 for the handle table's fold over settled@2, which are decisions 6 to 8 at e07b6a6 (4 and 5 are the custody report).

   The contract cites the decisions as they read.

## 9. The validator dry run (the first draft)

Run between 2026-11-30T07:02Z and 07:20Z, with `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --json <inside>`. `TMPDIR` pointed inside a `mktemp -d` copy under the scratch directory, and the copy was deleted afterwards.
- **The baseline** is a `git archive 99fd78f` copy, unchanged. It gave no violations and 51 warnings, the 51 lines of `accepted-warnings.txt`.
- **The copy with the drafts** had stub rows 95d to 95f, the contract and its row, § 2's line filled, § 3's line in the day form, § 4's edit, and, on a second run, § 6's notes pasted.
- **The result,** on both runs: no violations, and 56 warnings, the baseline's 51 plus five: three stubs' `reqindex` lines, this insert's (§ 7), and `nextTicket 'T94g' is not the lowest … ('T94c')`, an artefact of running at 99fd78f.

## 10. Revision 1 (rulings 0 and 1 for T94g, and review 1)

**Ruling 0:**
- **Point 1, the cut:** written as taken. The [cut] framing and the not-ruled parentheticals are gone. T94k is "new by ruling 0, point 1" in § Out of scope, and the closes are T94k's in the Requirement IDs section, deliverable 11 and the notes.
- **Point 2, the `kernel` change:** form (b), with "only as `package-graph.csv` already allows; if the CSV must change, the worker stops", and the CSV in the stop rule and the forbidden list.
- **Point 3, the `model` export:** listed in deliverable 10's seam list.
- **Point 4, the capture member:** deliverable 3 takes review 1's L161 text, and AC12 records it.
- **Point 5, D-T82-4 whole:** in § Out of scope, Notes question 3, § 6.2 (its second form only) and § 8 for T94j and T94k.
- **Point 6, the resumer's views:** deliverable 6 takes review 1's L210 text. § 8 carries it into T94f's review round 2.
- **Point 7, the size:** re-sized in § 4, superseded by ruling 1, point 6.

**Ruling 1:**
- **Point 2, the spill revision:** now deliverable 8, firm, with its seam items in deliverable 10, AC8 and AC13. The conditional framing and `<spill>` are gone.
- **Point 3, the drafts:** § 8 carries review 1's finding-4 text and its line list. No 5.8 to 5.10 is drafted.
- **Point 4, the fallback letter:** § 8 for T94j takes finding 5's text, with T94l.
- **Point 5, T94c's note:** 5.7 is dropped, § 2's list drops T94c, and § 3 counts six.
- **Point 6, the size:** cut 1 taken (deliverable 7 to T94k, AC7 "moved"), and the summariser half kept. The re-size is in § 4, cut 2 is proposed in § 5, and T94k is re-estimated.

**Review 1's findings:**
1. Deliverable 1 gains "What the member carries", in the review's text, and the stop rule gains its case.
2. Deliverable 6 and AC6 gain `resumeInstructions`, in the review's text.
3. Deliverable 10 allows each dependent's peer range on `kernel`, `model`, `contracts` or `effects`, and the lockfile's regenerated ranges, as the gate moves them. It no longer forbids `sdk`'s dependencies.
4. § 8 carries the drafts' routing.
5. § 8 for T94j: the fallback is not T94k.
6. Every listed line is applied:
   - `<ruling-0>` filled with the path and SHA256;
   - Load's ruling-0 summary lists points 1 to 7;
   - the capture member and resumer text;
   - "proposed" read as "new" or "took";
   - the § 8 edits and the `of 2026-11-30` dates.
7. Applied as ruling 1, point 5 directs.
8. Deliverable 5 gains A1's attribution, its test and its stop case.
9. Deliverable 4's summariser role takes the review's text (no shipped plan binds one; REC.2), and deliverable 1 takes the `allowedTools` sentence.
10. Deliverable 5's filler bullet takes the review's text.
11. AC10's exception list gains T94d's composed call-recorder cases.
12. The records:
    - § 6.4 is D-T94-3's note;
    - D-T66-5's flip names its skills-index clause as D-T81-5's at T94k;
    - § 8 for T94k gains the notes it owes, D-T67-3's `AssemblerConfig.budgets`, the `skill_loaded` attribution and the MCP server in T94d's registry;
    - deliverable 1 cites the `context_window_exceeded` stop (`kernel.ts:1517–1520`);
    - `revealInstruction` (`binding.ts:49`) is named for D-T53-3, in T94k's note and Notes question 4;
    - the selection's `workspace` and `generation` (`compile.ts:62–71`) are in deliverable 5 and the ADR points.
13. Applied as ruling 1, point 6 directs (§ 4, § 5).

**Points not applied:** none. Ruling 0's T94k figures (1,450 firm, 1,730 with both cuts) are superseded by § 5's re-estimate, at ruling 1's request.

**The validator dry run (revision).** It ran at about 2026-11-30T09:30Z on a fresh `git archive 99fd78f` copy under the scratch directory, with `TMPDIR` inside it, deleted afterwards. The copy held:
- stub rows 95d to 95f;
- the revised contract and its row;
- § 2 to § 4, filled;
- notes 5.1 to 5.6, pasted into their six contracts;
- § 6's ten notes, pasted into their rows: D-T94-1, D-T82-4, D-T80-5, D-T81-4, D-T81-5, D-T67-3, D-T52-7, D-T54-4, D-T53-3 and D-T94-3.

It gave exit 0, no violations, and 56 warnings: the baseline's 51, the three stubs' `reqindex` lines, this insert's `reqindex` line (ledger-lines § 7), and `nextTicket 'T94g' is not the lowest … ('T94c')`, an artefact of running at 99fd78f. The PHASE LOG line is 1,776 bytes as written, and 1,799 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94f` and `two`, under 2,048. D-T94-1's note (§ 6.1) is 976 bytes. No § 6 note contains a `|`.

## 11. Revision 2 (ruling 2 for T94g)

Ruling 2 (`docs/planning/work/_coordinator/2026-11-30-T94g-ruling-2.txt`, SHA256 `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`) was re-hashed equal and applied in full.

- **Point 1, cut 2:** deliverable 8 and AC8 read "Moved to T94e". The title, Goal, Load, deliverable 10's seam and stop lists, deliverable 11, the cross-cutting invariants, AC12, AC13 and the Notes no longer hold the spill revision as this ticket's.
  - D-T69-5's later-request clause stays in deliverable 2, reading the binding T94e's revision commits.
  - Load adds T94e's contract and ADR for the settle seam, and keeps the spill's code anchors as boundary only.
  - D-T69-5 takes the coordinator's split note at this insert's commit (ledger-lines § 6.5), and D-T94-1's note names T94e for the settle clause (§ 6.1).
  - ledger-lines § 8 carries the revision to T94e's drafter firmly: the gap at 99fd78f, the additive form with its stop, the registration order after T94e's own revision 2, the tests and the records.
- **Point 2, the conditional plan-check cut:** deliverable 6 to T94j, in the contract's Size note and in § 8's note for T94j's drafter.
- **Point 3, T94k's figure:** about 1,660 with cut 1 (1,450–1,900), with the breakdown, D-T67-3's `kernel` touch for its drafter to weigh, and T94l as the next letter.
- **Point 4, T94c's landing:** PR #123, close 1eb1297 (ADR-300, ADR-301), in the contract's Goal, the Load, § 2's line, the placeholders and § 8's lead. The contract still reads at 99fd78f.
- **Point 5, the size:** re-stated in § 4 and § 5. This ticket is about 1,730 (about 1,500 to 2,000), or about 1,590 with the conditional cut.
- **Smaller edits it entailed:**
  - REQ-KRN-421 and -422 and SD-139 leave the bound-ids and shared-decisions lists, and REQ-KRN-546 joins the Load;
  - ADR-184, ADR-210 and the additive-source hint leave this contract for T94e's note;
  - the PHASE LOG line counts D-T69-5 among the rows the coordinator notes at insert.
- **Points not applied:** none.

**The validator dry run (revision 2).** It ran on a fresh `git archive 99fd78f` copy under the scratch directory, with `TMPDIR` inside it, deleted afterwards. The copy held:
- stub rows 95d to 95f;
- the revised contract and its row;
- § 2 to § 4, filled;
- notes 5.1 to 5.6, pasted;
- § 6's eleven notes, pasted into their rows: D-T94-1, D-T82-4, D-T80-5, D-T81-4, D-T81-5, D-T67-3, D-T52-7, D-T54-4, D-T53-3, D-T94-3 and D-T69-5.

**The first run** gave 57 warnings, one of them a `clock` warning. It was my own artefact: the copy's `updatedAt` was written ahead of the clock. The revision's header stamp had also been written ahead of the clock. Both were replaced with `date -u` (2026-11-30T09:36:05Z).

**The re-run** gave exit 0, no violations, and 56 warnings:
- the baseline's 51;
- the three stubs' `reqindex` lines;
- this insert's `reqindex` line (ledger-lines § 7);
- `nextTicket 'T94g' is not the lowest … ('T94c')`, an artefact of running at 99fd78f.

**The measurements.** The PHASE LOG line is 1,780 bytes as written, and 1,803 filled, under 2,048. D-T94-1's note (§ 6.1) is 1,204 bytes. No § 6 note contains a `|`.

## 12. The coordinator's amendment (the closes to T94l)

Applied at 2026-11-30T09:40:30Z. T94h's drafter found its slice about 3,100 lines, so the coordinator's ruling 0 for T94h (`docs/planning/work/_coordinator/2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`, re-hashed equal) moved content release and data governance to a new T94l, at row 95l after T94k.

**What moved:**
- REQ-DX-110's close, with its LV-01 leg row, and D-T94-1's close now belong to "the split's last insert, T94l". They moved in every place: the contract's Goal, Load, deliverable 11, § Out of scope (a new T94l entry), the Requirement IDs section and the record of ruling 0; ledger-lines § 2, § 3, notes 5.4 to 5.6, § 6.1 and § 8.
- T94k stays skills, MCP and trust (with D-T67-3 and D-T52-7, and ruling 1's D-T54-4 and D-T53-3), and closes nothing. Its overflow letter is T94m: "If T94k cannot fit, the coordinator names T94m."
- The letter map in ledger-lines § 8's lead gains T94l (95l), content release and data governance, the split's last insert.

**Three consequences outside the listed edits:**
- **T94k's figure** drops by the closes' about 20 lines, to about 1,640 (about 1,430 to 1,880).
- **T94h's letter-map mention** in the contract's § Out of scope and § 8's heading now gives content release and data governance to T94l.
- **T94j's fallback letter.** The § 8 note no longer names T94l, which is now taken: the coordinator names a later letter, and the closes move again.

Nothing else changed.

**The validator dry run (amendment).** It ran on a fresh `git archive 99fd78f` copy under the scratch directory, with `TMPDIR` inside it and `updatedAt` from the clock (2026-11-30T09:40:51Z). The copy was deleted afterwards. It held:
- stub rows 95d to 95f;
- the contract and its row;
- § 2 to § 4, filled;
- notes 5.1 to 5.6;
- § 6's eleven notes, pasted.

It gave exit 0, no violations, and 56 warnings, the same set as before: the baseline's 51, three stubs' `reqindex` lines, this insert's accepted line, and the `nextTicket` artefact of running at 99fd78f. The PHASE LOG line is 1,802 bytes as written, and 1,825 filled, under 2,048. D-T94-1's note is 1,388 bytes. No § 6 note contains a `|`.

## 13. Revision 3 (ruling 3 for T94g)

Ruling 3 (`docs/planning/work/_coordinator/2026-12-01-T94g-ruling-3.txt`, SHA256 `8d992cd59e0bb2a8e04ea2caa320e06456b333f562f9b9cab3652b6ad7180b64`) was re-hashed equal and applied in full.

- **Point 1, the reading point.** Every cited file, symbol and line is re-confirmed at e07b6a6.
  - `context`, `ledger`, `instructions`, `tools`, `model` and `effects/src/resume.ts` are unchanged since 0d25cef.
  - The `kernel` anchors moved by one to three lines, after T94d's capture member (`kernel.ts:350–351`).
  - `kernel/src/assembly.ts` gained `headerProducers` (:42).
  - `sdk`'s anchors are now `composed-run.ts`, `composed-resume.ts`, `run-model.ts`, `run-tools.ts`, `run-budget.ts` and `run-approvals.ts`.
  - The versions are as the ruling gives them.
  - The ADRs are ADR-309 and ADR-310.
- **Point 2, T94f's resume.**
  - Deliverables 1 and 2 build the member and the projection inside `buildRun`, in place of `project: seams.project` (`composed-run.ts:889`).
  - A1's `{ part: "context" }` goes in `extra` (:369–374), which `headerProducers` orders on the header and the takeover alike.
  - Deliverable 6 is restated: the views are already passed (:821–845), so this ticket adds a projection only if its ADR finds one needed. `resumeInstructions` runs on `buildRun`'s `resumption` argument (`composed-resume.ts:116`), with no member added.
  - The stop condition on T94f's resume function is dropped.
  - The seam list names `composed-resume.ts` and `run-takeover.ts` only where deliverable 6 needs them.
- **Point 3, T94e's facts:**
  - the tests' model calls go through T94e's scripted exchanges under each run's route base (`test/composed-support.ts`), since a broker request fails closed `budget_unavailable` until T94m (ADR-305 decision 14);
  - a refusal after the header suspends the run (decision 10);
  - the route's handle is lazy (decision 11);
  - T94k's `ScriptRun` takes `runContext` (ADR-307 decision 6), never a removed member.
- **Point 4, `adapter.kind`:** deliverable 3 widens revision 2's own `adapter.kind` pattern in `contracts`, never `componentKind`.
  - The edit is in place, since no landed producer writes revision 2 and `context`'s `readRequest` keys on `@2`.
  - It is sized by the gate, and stops if the gate sizes it `signature-changed`.
  - Its test is in `contracts`' suite, and it has an ADR-310 line. The seam list, AC3 and AC13 follow.
- **Point 5, D-T69-5:** no flip at T94g. Deliverable 11, AC11 and ledger-lines § 6.5 name the later-request clause met here, and the re-executed edit and the refold case as T94n's.
- **Point 6, the letter map:**
  - every letter follows ruling 0 for T94o, with § Out of scope rewritten as its map;
  - the closes and the leg row are T94o's wherever they were T94l's, and the docs page is T94o's wherever it was T94i's;
  - T94i review 1, finding 7: ledger-lines § 8's old lines are rewritten, with no close or docs page at T94l or T94i;
  - D-T54-4 and D-T53-3, with D-T52-7, are T94n's;
  - the first conditional plan-check cut still goes to T94j, and the second to T94n.
- **Point 7, the stale hash:** ruling 2 for T94d is cited as `2c94101b71cfdad1433582a8e25fdcd31f5f07a967da2f5fe227d2131eb27d3c`, the hash I computed. Every other cited file was re-hashed, and the landed contracts T94c to T94f are cited by their `git show` hashes at e07b6a6.
- **Point 8, T94f's records:**
  - worker ruling 1's `headerProducers` is cited;
  - worker ruling 2's `positions.mjs` rule is a hint;
  - worker ruling 3's refold case is T94n's;
  - T94f's § Gap table and § Correction hold nothing else on the context plane;
  - D-T78-4's T94f note leaves the refold here.
- **Point 9, the size:** about 1,745 (§ 4), at the read budget's edge. The conditional cuts are deliverable 6 to T94j, then deliverable 3 to T94n (§ 5).
- **Points not applied:** none. Two citation numbers in the ruling differ from the ADRs at e07b6a6 (§ 8, point 3). The contract cites the ADRs as they read.

**The validator dry run (revision 3).** It ran on a fresh `git archive e07b6a6` copy in the scratch directory, with `TMPDIR` inside it. The copy needed no stub rows, since rows 95d to 95f are committed there. It held:
- the contract, and its row after 95f;
- § 2's line, filled;
- § 3's PHASE LOG line, in the day form;
- § 4's edit (`nextTicket` T95 to T94g, `updatedAt` from the clock, 2026-12-01T04:19:21Z);
- notes 5.1 to 5.6, pasted into their six contracts;
- § 6's eleven notes, pasted into their rows.

It gave exit 0, no violations, and 55 warnings: exactly the 54 lines of `accepted-warnings.txt`, plus this insert's `reqindex` line (ledger-lines § 7). There is no `nextTicket` warning at this reading point, since T94g is the lowest chain row not landed.

**The run took about an hour,** at load averages near 42 from other sessions. A baseline run of the unchanged copy, started beside it, was stopped at 41 minutes to halve the load. The drafted run is compared with the accepted list directly. Both copies were deleted afterwards.

**The measurements.** The PHASE LOG line is 1,778 bytes as written, and 1,801 filled with a day date, `e07b6a6`, `stevenvitali/heniochos-spec1-t94f` and `two`, under 2,048. D-T94-1's note (§ 6.1) is 1,454 bytes. No § 6 note contains a `|`.

