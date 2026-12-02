# T94k — The composed run's instruction set: the compile through the host port's files reader, the bound files committed with the stored set, a declared workspace materialised first, and the rebind on a resume

- **Sequence:** 95k of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1
- **Run:** `implement-spec spec=docs/tickets/095k_T94k__instruction-set.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the thirteenth of T94's run-time inserts. These have landed:

| insert | what it holds | ADRs |
|---|---|---|
| T94 | the surface | ADR-296 |
| T94a | the custody+broker sidecar and the policy-file reader | ADR-297, ADR-298 |
| T94b | `LiveCoreComposition`, its start order and the host port | ADR-299 |
| T94c | the composed coding run's start | ADR-300, ADR-301 |
| T94d | the tools plane, the model ports and the decision point | ADR-302, ADR-303 |
| T94e | spend and secrets at admission | ADR-304, ADR-305 |
| T94f | resume and takeover | ADR-306 to ADR-308 |
| T94g and T94g.1 | the context plane | ADR-309, ADR-310 |
| T94h | the engine over the real store | ADR-311, ADR-312 |
| T94i | the eval path and `sdk`'s S0 stage | ADR-313 to ADR-315 |
| T94j and T94j.1 | the approval flows, and the broker's run-time gates | ADR-316 to ADR-318 |

**The letter map after this ticket** (the coordinator's ruling 2 for T94k, point 3, as its rulings 3 and 5 amend it):
- **T94k.1** (95k, after this one): trust and MCP: the admission journal and trust's bindings (D-T80-5, less its load-facts clause), the MCP placement (D-T82-4), and the kernel's late admission (D-T67-3's kernel member);
- **T94k.2** (95k, after T94k.1): skills and the static prefix: the skills loader, its catalogue and scripts (D-T81-5), D-T81-4's composed part, the `instructions` export, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice;
- **T94k.3** (95k, after T94k.2): the `sdk` census, krn-224's conversion and REQ-DX-330's close (the coordinator's ruling 5 for T94k, point 1);
- T94l: content release and data governance;
- T94m: the lease gate and the custody facts;
- T94n: the shared overflow, split at its own revision;
- T94o: `sdk` and `tooling/test/` only, the split's last insert, with the docs page, the closes and strong verification.

**How this scope came here.** T94k was drafted as skills, MCP and trust. Three items then joined it:
- T94g.1's cut 4 and its finding (the coordinator's worker ruling 2 for T94g.1, point 2);
- the `sdk` census, with its krn-224 conversion, D-T94-3's census part and the missing-binder mutants (the coordinator's ruling 2 for T94i, point 3);
- REQ-DX-330's close.

Together that was about 2,900 raw against a read budget of about 1,750. So the coordinator's ruling 2 for T94k split it: the instruction set comes first, because the skills catalogue joins its compile, the static-prefix admission reads it once it is committed, and every shipped cell's census needs it. This contract is that first half, drafted fresh. The skills, MCP and trust draft became T94k.1, and the coordinator's ruling 3 for T94k split it again: T94k.1 is trust and MCP, and T94k.2 skills and the static prefix. Review round 1 then re-priced this contract at about 2,200 raw, so the coordinator's ruling 5 for T94k moved the census, with krn-224's conversion and REQ-DX-330's close, to a new insert after T94k.2, T94k.3. No shipped cell gains a skill, MCP or trust component, so the census can follow both and cover every `RunEnv` seam through T94k.2.

**What moved to T94k.3** (`095k_T94k.3__sdk-census.md`, the coordinator's ruling 5 for T94k, point 1). Each item keeps its number here as one "Moved to T94k.3" line:

| here | what it is |
|---|---|
| deliverable 1, its bypass-mutant case | the census's `instructions` row with `.fillers`' stand-in restored |
| deliverable 6, with AC5 | the `sdk` census over every shipped cell, its missing-binder mutants, its oracles, registered entries and world, and each cell's component list against its rows (D-T94-3's census part; D-T26-1's fixture half) |
| deliverable 7 | krn-224's conversion |
| AC9's second ADR | the `sdk` census |
| REQ-DX-330 | its stamp, its close at fixture and its accepted-warning line |

**This ticket:**
- compiles each composed run's instruction set through the host port's new files reader, in the run's `createRun` wrap after the header, and commits `instruction.discovered` before the kernel's loop, under the `instructions` instance's producer (T94g.1's deliverable 5; D-T66-5's bound instruction set; REQ-RUN-216's composed binding for `instructions`);
- closes T94g.1's finding: each bound file's path, scope base, body and label is committed with the stored set, through one `ledger` capture option and one `instructions` change, so the first request after a bound `AGENTS.md` renders it (deliverable 2);
- materialises a declared workspace before that compile, with one `context` fold rule that gives the materialisation's effect no place in the transcript, and refuses a missing workspace root before any model call (the finding's two further points);
- removes `ComposedRunSeams.fillers` and its stand-in, with the filler the run's set holder (T94g.1's deliverable 8, its `fillers` half);
- rebinds the set on a resume through `resumeInstructions`, refusing `instruction_not_bound` before any takeover.

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` and test code (REQ-DX-110). The three mechanisms this ticket adds outside `sdk` live in the parts that own them: the capture option in `ledger` and the stored set's children in `instructions` (deliverable 2), and the fold rule in `context` (deliverable 3).

**The reading point.** This ticket is inserted at run time after T94j.1. Its code citations are at dc38632, T94j.1's close (PR #132, base `stevenvitali/heniochos-spec1-t94j`), where `sdk` is 0.9.0, `ledger` 0.16.0, `instructions` 0.2.2, `contracts` 0.35.3, `compose` 0.4.1, `kernel` 0.10.0 and `context` 0.7.0. `sdk` is the one ranged dependent of `ledger` (`^0.16.0`) and of `instructions` (`^0.2.0`) (`sdk/package.json:43, :46`); `kernel` and `sdk` hold `context` at `^0.7.0`. Every T94 to T94j.1 name is cited from its landed ADR. The worker re-confirms every file, symbol, line and name against the tree T94j.1's close leaves.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/_coordinator/` unless named otherwise, cited by path and SHA256:
  - the coordinator's ruling 2 for T94k, `2026-12-02-T94k-ruling-2.txt`, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`: the split, the seam and the order, the letter map, the records;
  - the coordinator's ruling 3 for T94k, `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`: T94k.1 is trust and MCP, and T94k.2 skills and the static prefix;
  - the coordinator's ruling 4 for T94k, `2026-12-02-T94k-ruling-4.txt`, SHA256 `a8864125b2d5c9f734dc1623a586eb4b5d76e7848acf42e0af37ba0e37164104`: form (a), with `ledger` 0.17.0, `instructions` 0.3.0 and `sdk` 0.10.0 approved for START (point 1), a refusal in the wrap with D-T94e-1's note (point 3), the census's cap (point 4, now T94k.3's), the amendment notes (point 5) and no notes on frozen ADRs (point 6); and its ruling 5, `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`: the census to T94k.3, the order with its `context` fold rule, D-T94e-1's note, and review 1 applied; with review 1, `docs/planning/work/BUILD/inserts/T94k/review-1.md`, SHA256 `77b0f934952c08e133e3a2e7ff5858cd613f95114a0df0dbb8149fd377d0cba0`;
  - the coordinator's worker rulings 1 and 2 for T94g.1, `2026-12-01-T94g.1-worker-ruling-1.txt` (SHA256 `a0d3d091c124d5f913a5421619067ee696340038ad8e5c33f844a962b3cacf1c`, point 2: cut 4 and what it carries) and `2026-12-01-T94g.1-worker-ruling-2.txt` (SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`, points 1, 2 and 5: the finding, cut 4's items, D-T94g.1-1);
  - T94g.1's plan check and return, `docs/planning/work/BUILD/returns/T94g.1-plan-check.md` (SHA256 `1d27eeaf7d85d8437b0adbdd001c0c5a792b62ffe8615a4281f3241abccbb6d8`, D5's size) and `T94g.1.md` (SHA256 `7b6de4b64bae36f6c045c11d282d577f293b2c64acc2f0641cb35adde28fcda5`);
  - T94g.1's two reference patches, `docs/planning/work/BUILD/inserts/T94k/from-T94g.1/d5-host.patch` (SHA256 `9c19cd174e9f27ecd2417b4859649768d04f35c9850e41d67fc656b695cd745b`) and `d5-composed-run.patch` (SHA256 `594fe874d7c4e5d4981a03cfcb124c4ac5e18ba7755e13e6c7caf3b9a19a8a40`), against T94g.1's tree: reference only, never a design to restate;
  - the coordinator's rulings 0 for T94o, T94m and T94n, `2026-11-30-T94o-ruling-0.txt` (SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3`), `2026-11-30-T94m-ruling-0.txt` (SHA256 `6b6604302a80c6d2292e8313822b4fc41b7cbd824b3405ff2d2d41c76b516e2f`) and `2026-11-30-T94n-ruling-0.txt` (SHA256 `f5784b3f3ebf27813416cc004b600c99982357194ac1bf5cd041d026a9a99f14`): the letters after this one;
  - the START for this ticket.
- **What T94 to T94j.1 landed** (re-confirm each by name):
  - **ADR-296:** decision 3 (the export classes) and decision 4's three host-held fillers;
  - **ADR-299:** decision 6 (`createCompositionHost`, `sdk`'s one module that reads the host) and decision 12 (the `instructions` filler);
  - **ADR-301:** decision 4 (the instance producers), decision 8 (the materialise hook) and decision 12 (the listed stand-ins);
  - **ADR-305:** decisions 9 and 10 (the order at admission inside the `createRun` wrap, and a refusal after the header);
  - **ADR-307:** decisions 1, 3, 4 and 5 (`buildRun` shared by the start and the resume, the resumer's port, `headerProducers`, the hand-over);
  - **ADR-310:** decisions 1, 2, 7, 8, 11 and 13 (the fold's places and an unpaired `tool` chunk rendered as the user's text), and Part 3, item 17 (the finding and its two further points);
  - **ADR-311:** decisions 5, 12 and 13 (`launch`, the resume handlers, the start-up sweep);
  - **ADR-313** (the eval path's declared workspaces).
- **The committed contracts:** `095g_T94g__context-plane-and-instructions.md` (deliverables 5 and 6, with its notes) and `095g_T94g.1__context-plane-composition.md` (deliverables 5 and 8, AC5 and AC8, its § Notes "Size"); `095j_T94j.1__broker-run-time-gates.md` for this contract's form.
- **The run ledgers:** `docs/build/runs/T94g.1.md` (the checkpoint and the stop-rule item), `T94i.md`, `T94j.md` and `T94j.1.md` (their sizes).
- **The chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`): "The instruction manifest (T53)", "Context events, handles and P-transcript (T52)", "Context assembler (T66)", "Assembly budgets, needs and notices (T67)", and the T94 to T94j.1 sections, with each one's "Landed facts the later inserts must read".
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (spec:4472), this ticket's;
  - for the bindings, each owned by its landed ticket: [REQ-RUN-216](../2_canonical_spec.md#req-req-run-216) (spec:1501), [REQ-RUN-219](../2_canonical_spec.md#req-req-run-219) (spec:1503), [REQ-POS-204](../2_canonical_spec.md#req-req-pos-204) (spec:3037), [REQ-KRN-501](../2_canonical_spec.md#req-req-krn-501) (spec:2621), [REQ-KRN-701](../2_canonical_spec.md#req-req-krn-701), [REQ-KRN-705](../2_canonical_spec.md#req-req-krn-705) and [REQ-KRN-719](../2_canonical_spec.md#req-req-krn-719) (spec:2706, :2710, :2719), [REQ-SEC-328](../2_canonical_spec.md#req-req-sec-328) (spec:2732).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T94a to T94j.1.
- **The style guide:** `docs/contributing/style.md` (AC11).
- **Code** (at dc38632; re-confirm against the tree the worker starts from):
  - **`instructions`** (unchanged since T81a): `src/compile.ts`, `ContentPort` (:73–80), `CompileDeps` with `channels` (:85–90), `InstructionSelection` with `versions`, `workspace` and `generation` (:63–72), `BoundInstructions` (:102–108), `compileInstructions` (:248), a root resolved through the file port (:278–292), `captureAll` (:227–245), the stored set captured last (:499–507) and the `instruction.discovered` draft naming only `stored` (:517–522); `src/binding.ts`, `revealInstruction` (:49), `foldInstructions` (:200), `resumeInstructions`, which reads the stored set, each item's scope base and body, and refuses `instruction_not_bound` with no `instruction.discovered` (:221–277, :235–236); `src/files.ts`, `InstructionFiles` (:24–38) and `nodeFiles`, which refuses an absent root `root_ambiguous` (:61–72); `src/assembly.ts`, `instructionsFromAssembly`; `src/index.ts`, its exports (:45, :67–81, :127–130, :176).
  - **`ledger`**: `src/content.ts`, `CaptureOptions` (:81–86), `RunContentWriter` (:88–107), `stage` with its `children` (:384–404), `store1`'s internal `children` (:427–430, :493), `request`, the one caller that passes them (:528), `capture` (:499) and `blobs`, which sends each staged blob's children with it (:597–606); `src/ledger.ts`, a group's referenced digests (:1053) and the refusal of a reference no commit holds (:1056–1078); `src/sqlite.ts:95` and `src/memory.ts:63`, `maxRecordBytes` 65,536.
  - **`contracts`**: `src/sources/instructions.ts`, `InstructionDiscoveredBodySchema` (:52–70); `src/generated/registry.ts:318`, `instruction.discovered`'s `maxBodyBytes` 59,062; `tooling/registry/kind-fields.json:52`.
  - **`context`**: `src/assemble.ts`, `RunContext` (:86–91) and `renderContext`, which reads each bound item's path, scope base and body (:334–368); `src/transcript.ts`, `TRANSCRIPT`'s sources, without `effects.effect.intended` (:102–113), a pending effect's place (:130–134), and the fold that gives an effect dispatched while another is pending no place and its settle none (:211–232); `package.json`, 0.7.0.
  - **`contracts`' effect bodies**: `src/sources/effects.ts`, `effects.effect.intended` naming the tool (:156–167), and `effects.effect.dispatched` and `effects.effect.settled`, which do not (:168–190).
  - **`sandbox`**: `src/materialize.ts`, `MATERIALIZE_TOOL` (:49), an empty root (:292–300) and the `WorkspaceMaterializedBody` with every entry's digest (:222–231).
  - **`compose`**: `src/intercept.ts`, a call counted only on a function or method (:20–45), for the set holder's method.
  - **`sdk`** (`packages/sdk/`, at dc38632):
    - `src/defaults/composed-run.ts`: `ComposedRunRequest` with `placement` and the declared `workspace` (:148–169, :156, :158); `ComposedRunSeams.fillers` (:182–183); `Resumption` (:228–245); `buildRun` (:409) with its `resumption` argument; the memoised materialisation `ready` (:558–562); the workspace root's check (:714–721); the assembly with `definitionComponents`' fillers (:746–757); the context plane (:1001–1028), whose `instructions` input is not passed; `handOver` (:861–950) and `opened` (:952–955); the resume binding with its `effects` factory and `finish` (:1057–1120); the `createRun` wrap (:1164–1182); the kernel's deps (:1264–1306); `hooks.materialize` (:1308–1317); the run's env (:1318–1325);
    - `src/defaults/run-context.ts`: `RunContextInputs.instructions` (:113) and its read into `RunContext` (:258–268);
    - `src/defaults/host.ts`: `HostReaders` (:44–59), `CompositionHost` (:77–90), `createCompositionHost` (:177–263);
    - `src/defaults/assembly.ts`: `DefinitionFillers` (:84–88), `compileDefinition` and `compileShipped` (:102–168), `fillerOf`'s `instructions` case (:195–196);
    - `src/defaults/coding.ts`: the `instructions` component (:143–151); `src/defaults/eval-path.ts:308`, an eval subject's declared workspace;
    - `src/defaults/run-parts.ts`: `materializeHook` (:213–270); `composed-resume.ts`: `resumeRun`, whose `buildRun` refusal closes the broker and returns (:130–159), and `composedSweeper` (:170–200);
    - `src/index.ts`: the `HostReaders`, `CompositionHost` and `DefinitionFillers` exports (:55, :79–85);
    - `test/composed-support.ts`: `seamsFor`'s `fillers` stand-in (:394–412), `requestOf` with its root `${w.root}/workspace` (:415–470), `materialized` (:758–782); `test/live-support.ts`: `world` (:134–150); `test/live-safety.test.ts`: `TESTS` and `READERS` (:143–150) and its mutant (:182–189); `test/composed-materialize.test.ts`, the floor-protected `AGENTS.md` case (:42–57); `test/composed-stages.test.ts:63–96`, the materialisation's place among the intents; `test/program.ts:152` and `test/digests.test.ts:164`, which build `DefinitionFillers` with a plain `BoundInstructions`.
  - **The kernel:** `kernel/src/kernel.ts`, `createRun` through the ledger seam, a throw from it suspending `ledger_unavailable` (:1059–1061) and a refused wrap suspending `recording-degraded` (:1062–1068), and the memoised materialisation (:1151–1162); `kernel/src/assembly.ts`, `ledgerOf` calling `opened` once the wrapped `createRun` resolves, swallowing its fault (:55–82).
  - **`model`:** `src/exchange.ts:166`, a recorded exchange checks a body only by its `bodyDigest`, which no `sdk` exchange sets.
- **`DEFERRALS.md` rows** (each in full, at dc38632):
  - this ticket's: D-T94g.1-1 (cut 4 and its finding); D-T66-5 (its bound instruction set); D-T21-1 (REQ-RUN-216 for `instructions`); D-T78-4 (`resumeInstructions` on a resume); D-T94e-1 (a refusal after the header suspends; its reading (5)); D-T94-1;
  - for the boundary only: D-T94-3 and D-T26-1 (the census, T94k.3's); D-T67-3 and D-T80-5 (each split between T94k.1 and T94k.2), D-T81-4 and D-T81-5 (T94k.2's) and D-T82-4 (T94k.1's); D-T52-7, D-T53-3 and D-T54-4 (T94n's); D-T94d-1 (a leg case's workspace holds no floor-protected file); D-T94f-2 (T94n's re-attach).
- **Earlier tickets:** T53 (ADR-198, ADR-199); T52 (ADR-196, the P-transcript); T90 (ADR-287, the binders); T21 and T33 (the content store, ADR-142 to ADR-145).

## In scope — deliverables

1. **The instruction set at a start** (T94g.1's deliverable 5, which states it as T94g's deliverable 5; D-T66-5's bound instruction set; ADR-299 decision 12; REQ-RUN-216's composed binding for `instructions`).
   - **The host files reader** (T94g.1's deliverable 8; D-T94g.1-1). `HostReaders` and `CompositionHost` each gain one member, `instructionFiles`, as D-T94g.1-1 names them: `instructions`' `nodeFiles` in production, injectable, read only when called (ADR-299 decision 6). T94b's source scan still holds: `sdk` imports `nodeFiles` from `instructions` and no file-system module.
   - **Where the compile runs, for a start.** `startComposedRun` and T94h's `launch` both reach `buildRun` through `startRun`, and the kernel creates the run through `ledgerOf`'s `createRun` over the composition's wrap (`kernel/src/assembly.ts:55–82`; `composed-run.ts:1164–1182`). The compile runs in that wrap, after the header, the broker's admission and the account (ADR-305 decision 9), never "at `opened`", which is synchronous and swallows its fault (`assembly.ts:72–78`). In order:
     1. **the hand-over.** The wrap calls the run's own `opened` with the header's writer, so the run's gate, recorder and contexts exist there (ADR-307 decision 5). `ledgerOf`'s later call finds the writer handed and does nothing. The ADR states the guard. A throw from the hand-over is caught in the wrap and returned as its refusal, since a throw from `createRun` suspends the run `ledger_unavailable` and settles the header as uncommitted (`kernel.ts:1059–1061`). Only step 2 needs the hand-over (`run-parts.ts:220–228`); the compile needs only the header's writer, so if deliverable 3's order is cut, the hand-over stays at `opened`;
     2. **a declared workspace's materialisation** (deliverable 3);
     3. **the compile.** `compileInstructions` (`compile.ts:248`) over the placement's workspace roots (`request.placement.workspace`), the selection's `workspace` and `generation` as the ADR names them (`compile.ts:63–72`; REQ-SEC-328), with `files` from `host.instructionFiles()` and `content` over the handed writer's content writer and the store's reader. The selection's `versions` and the deps' `channels` come from one input of the compile site that is empty here. The ADR names it, since T94k.2's skills catalogue joins the compile there (`catalogueChannel`, `SKILL_CATALOGUE_REQUEST`; Notes, "For T94k.2");
     4. **the record.** The compile's `instruction.discovered` draft is appended through the handed writer, under the producer T94c's header names for the `instructions` instance (ADR-301 decision 4), before the kernel's loop and so before any model request. The run's set holder (below) takes the bound set.

     A refusal at any step returns from the wrap, so the kernel suspends the run `recording-degraded` before its loop, and no model call is made (`kernel.ts:1062–1068`; ADR-305 decision 10; D-T94e-1's reading). The ADR states the order and each step's refusal.
   - **The filler is the run's set holder** (ADR-296 decision 4, ADR-301 decision 12; the census's call site, which T94k.3's census counts). `buildRun` builds the `instructions` filler `definitionComponents` takes: an object that carries `BoundInstructions`' members over the compiled set once the compile has bound it, and one method through which the run reads the set. The context plane's `instructions` input (`run-context.ts:113`) reads the set by calling that method on the assembly's filler, as `instructionsFromAssembly` returns it, so compose counts the call (`intercept.ts:20–45`). `DefinitionFillers` is unchanged, since the landed `test/program.ts:152` and `digests.test.ts:164` build the filler as a plain `BoundInstructions`; the run reads the method through an `sdk`-local type. The ADR names the method and records the filler's form against ADR-296 decision 4 ("the instruction set, which the host compiles before assembly"). If a call on the `instructions` instance cannot be counted without a `compose` or `instructions` change, the stop rule fires.
   - **`ComposedRunSeams.fillers` is removed** (T94g.1's deliverable 8, its `fillers` half), with its stand-in in `test/composed-support.ts` (:394–412). T94c's to T94j.1's tests that pass it drop it, and nothing else in them changes.
   - **The tests,** on the composed run over SQLite with T94e's scripted exchanges, each test's `instructionFiles` injected (deliverable 8):
     - `instruction.discovered` commits before the first `model.call.requested`, under the `instructions` instance's producer, and the first request's context tier holds the bound `AGENTS.md` files once, in K5's order, read back from the store (REQ-KRN-501; this is the case that ended `content_missing` at T94g.1);
     - a change to a bound file after the start does not reach the run's later requests;
     - with no instruction file under the root, the set is empty, `instruction.discovered` still commits, and the run proceeds;
     - Moved to T94k.3: the bypass-mutant case (the census's `instructions` row with `.fillers`' stand-in restored).

   (REQ-DX-110)
2. **The finding: the bound files committed with the stored set** (the coordinator's worker ruling 2 for T94g.1, points 1 and 2.6; ADR-310 Part 3, item 17; D-T94g.1-1).
   - **The gap at dc38632.** `instruction.discovered` references only the stored set (`compile.ts:517–522`). Each bound file's path, scope base, body and label, and the shared targets, are captured as keyed content (`compile.ts:356–410`), and the stored set's JSON names them, but no appended payload does. The store sends a group the blobs its payloads reference, with each staged blob's `children` (`ledger.ts:1053`; `content.ts:597–606`). `children` reach `stage` only from `request` (`content.ts:427–430, :528`). So the store never commits them, and the first request's context tier reads `content_missing` (`assemble.ts:334–368`), as does `resumeInstructions` (`binding.ts:252–268`).
   - **The form, (a), accepted by the coordinator's ruling 4 for T94k, point 1: one `ledger` capture option, and the stored set's children in `instructions`.**
     - **`ledger`:** `CaptureOptions` (`content.ts:81–86`) gains one optional member, `children`: refs this writer captured, staged or already committed, that commit with the first append referencing this capture, as a request manifest's chunks do (`content.ts:528, :597–606`). A child this writer neither staged nor committed is refused with a typed code the ADR names, never dropped. No `ledger` reader, record or commit rule changes (REQ-RUN-219 holds: a child is sent with its parent, or was confirmed).
     - **`instructions`:** `ContentPort.capture` (`compile.ts:73–80`) declares the same option. `compileInstructions` captures the stored set last, as it does (`compile.ts:499–507`), naming every ref the set holds as its children: each item's path, scope base, body and label, and the targets. Nothing else in the compile, its records or `resumeInstructions` changes.
     - **`sdk`:** the compile's content port passes the option to the handed writer's `content.capture`.
     - **The gate's sizing.** A member on an exported interface sizes `signature-changed` (chain notes, T94d), so `ledger` 0.17.0 and `instructions` 0.3.0, two pre-1.0 majors, which the coordinator's ruling 4 for T94k, point 1, approves for START. `sdk`, the one ranged dependent of each, moves to `^0.17.0` and `^0.3.0`. `budget` and `effects` hold `ledger` as a `workspace:*` dev edge, so no other range moves. `contracts` does not change.
     - **The tests,** red first at the tree the worker starts from:
       - in `ledger`'s suite, over the memory and SQLite stores: a capture with children commits each with the first append that references the parent, and a later reader reads each; a child the writer never captured is refused; an unreferenced parent commits neither; a refused group discards both (REQ-RUN-219);
       - in `instructions`' suite: the stored set's capture names every item ref as a child; over a content port that commits only referenced blobs and their children, `resumeInstructions` reads back each item's scope base and body after `instruction.discovered` commits;
       - deliverable 1's first case on the composed run.
   - **The forms not taken,** each recorded in the ADR with its evidence:
     - **(b) an additive `contracts` revision,** `instruction.discovered@2`, naming each item's refs in its body. `@1`'s `maxBodyBytes` is 59,062 (`registry.ts:318`), under the stores' 65,536-byte record limit (`sqlite.ts:95`; `memory.ts:63`), and `loaded` holds up to 80 entries (`instructions.ts:56–66`). From the registry's derived maxima (`instruction.revealed` 1,180 B and `instruction.suppressed` 337 B, the first adding one plan digest and one content ref), a content ref is about 800 B at the schema's bounds, so even one ref per entry does not fit one record. A new per-item kind changes X1's canonical registry, a spec artifact, the operator's;
     - **(c) an `sdk`-only form,** serving the staged bytes from memory or rebuilding refs from a request manifest. Either leaves a model-visible input outside the ledger (REQ-POS-204), or puts content mechanism in `sdk` (REQ-DX-110);
     - **an undeclared option,** passing `children` through `ContentPort.capture` without declaring it. A port that ignores it would commit nothing and fail later `content_missing`.
   - **The stop rule.** If the option cannot commit the children through the existing staging, or `instructions` needs more than the declared option and the stored set's children, or any form needs a `contracts` change, the worker stops and returns. An additive `contracts` revision and a pre-1.0 major of another part are the coordinator's; a breaking `contracts` move is the operator's.

   (REQ-DX-110)
3. **The workspace points** (the finding's two further points; D-T94g.1-1; ADR-310 Part 3, item 17).
   - **The order: materialise, then compile.** At dc38632 a declared workspace (`ComposedRunRequest.workspace`, `composed-run.ts:158`) is materialised into the placement's root at the first command (`ready`, :558–562; ADR-301 decision 8), after any compile at the header, so its instruction files would not be bound. Here the wrap calls `ready()` after the hand-over and before the compile, when a workspace is declared (`eval-path.ts:308` declares one for every eval subject). It is the same memoised materialisation the kernel's hook and the placement handle call (`kernel.ts:1151–1162`), so neither runs it again. The compile then reads the tree the run's commands see, through one walk, and the bound set cannot differ from it.
     - A run with no declared workspace is unchanged: its placement root is compiled as it stands, and its materialisation stays at the first command.
     - **What moves, for the ADR (amends ADR-301 decision 8, and takes ADR-310's not-taken "materialising before the first request" for the instruction set's sake):**
       - a declared workspace's placement opens and materialises at the header, so a run that never commands still materialises;
       - its settle is a top-level effect, so without this ticket's rule the fold would take it, and the first request of every declared-workspace run, T94i's eval subjects' among them (`eval-path.ts:308`), would carry the `WorkspaceMaterializedBody`, every entry's digest (`sandbox/src/materialize.ts:222–231`), as the user's text (ADR-310 decisions 11 and 13). This ticket's `context` fold rule gives that effect no place, so its settle never reaches a request. No recorded exchange checks a body (`model/src/exchange.ts:166`), so no fixture, plan digest or fixture-layer eval result moves. The order reaches nested files only: a root `AGENTS.md` is floor-protected (`authority/src/floor.ts:43–48`);
       - a materialisation refused (a floor-protected file, D-T94d-1; `composed-materialize.test.ts:42–57`) now suspends the run at the header, with no model call, rather than failing it at the first command. That case moves under AC10.
     - **The `context` fold rule** (the coordinator's ruling 5 for T94k, point 2; ADR-196 as ADR-310 decisions 11 and 13 amend it). At dc38632 the fold gives an effect dispatched while another is pending no place, and its settle none (`transcript.ts:211–232`), and the materialisation always runs nested inside a command's dispatch, so its settle never reaches a request. This ticket adds one rule beside that one, in `context`, the part that owns the fold: an effect whose intent is the workspace materialisation leaves no place, nested or not: its settle removes any place its dispatch took, and folds to nothing.
       - **How the fold knows the effect.** `effects.effect.dispatched` names no tool (`contracts/src/sources/effects.ts:168–180`), but `effects.effect.settled` does: each outcome names the effect's own tool (`effects.ts:67–90, :181–190`; `calls.ts:78`), the gate refuses a settle naming another (`effects/src/gate.ts:841–844`), the materialisation's names `workspace.materialize` (`sandbox/src/materialize.ts:245`), and `context`'s own suite folds one (`context/test/answers.test.ts:181–192`). So the rule reads only a record `TRANSCRIPT` already folds (`transcript.ts:102–113`): a settle whose `outcome.tool` is `workspace.materialize` removes the place its effect's dispatch took, if any, and adds nothing. It needs no new source and no `TranscriptView` member, which keeping an ordinal from `effects.effect.intended` would, since a reducer reads only its event and its row (`contracts/src/run/projection.ts:17–18`). A top-level materialisation's place lasts only until its settle, and nothing folds the run meanwhile: the wrap awaits the settle before the compile, and a run stopped before it has no `instruction.discovered`, so its resume is refused `instruction_not_bound` (deliverable 4). `context` cannot import `sandbox`, so the ADR records the tool id as `sandbox`'s reserved string (`MATERIALIZE_TOOL`, `materialize.ts:49`), and an `sdk` test holds the two equal. No `contracts` or `effects` change is made. The id is not a fold input from `sdk`: `TRANSCRIPT` is one frozen projection (`transcript.ts:381–394`) that the resumer is handed (`composed-run.ts:1094`) and `inspect` folds as given (`effects/src/replay.ts:276–278, :399`), and `context` folds the lineage itself in its oracles and its prefix check (`oracle.ts:158, :175, :229–230, :265`; `requests.ts:193`). An input would have to reach each of those folds, or they would hold an item no request held, and each signature it changed would size `signature-changed`, 0.8.0.
       - **What it moves.** Nothing at dc38632, where that effect is always nested. Every other effect folds as before, and every existing `context` case passes unchanged. The ADR states whether `TRANSCRIPT`'s `schemaVersion` moves.
       - **Its version.** `context` is 0.7.0. The gate sizes the move: the rule changes no exported type, so it is a patch, 0.7.1, and `kernel`'s and `sdk`'s `^0.7.0` hold. A `TranscriptView` member would size `signature-changed`, 0.8.0, and fire the stop rule.
     - **The form not taken:** compiling a declared workspace's files read through its manifest instead (`file` entries' inline text, `local` entries' sources). It needs a view over `sandbox`'s walk, with its exclusions and `select` (`sandbox/src/workspace.ts:380`), as a `sandbox` export or as mechanism in `sdk`, and it reads the files twice. If the materialisation cannot move into the wrap without changing an undeclared workspace's landed behaviour, the stop rule fires, and that form is the coordinator's to rule.
   - **A missing workspace root.** The file port resolves each root to an existing directory and refuses an absent one `root_ambiguous` (`files.ts:63–72`), and `compileInstructions` returns it (`compile.ts:282–285`). So a run whose placement root is absent at the compile (an undeclared workspace, or one whose materialisation made nothing) is suspended `recording-degraded` at the header with that refusal, and no model call. A declared workspace's root exists once materialised. The ADR records the refusal and the suspension, for REC.2 with D-T94e-1: such a run cannot be resumed (deliverable 4), and ending it `refused` instead is a REC.2 reading.
   - **The tests:**
     - a declared workspace holding a nested `AGENTS.md` is materialised before `instruction.discovered`, which binds that file, and the first request's context tier renders it; the first request carries no materialisation, and a mutant without the fold rule fails the case;
     - in `context`'s suite, red first: a top-level effect whose settle names `workspace.materialize` leaves no item, its dispatch's place removed; a nested one, and any other tool's top-level effect, fold as before;
     - with no declared workspace and no placement root, the run is suspended with `root_ambiguous` on the record, and no `model.call.requested` is appended;
     - the floor-protected case, under AC10: suspended at the header, no command and nothing written at the protected path.

   (REQ-DX-110)
4. **The rebind on a resume** (T94g.1's cut 1 left it for T94j, and worker ruling 2 for T94g.1, point 2.4, sends it here with the instruction set; T94g's deliverable 6, its instruction-set clause; D-T78-4's note of 2026-12-01).
   - **Where it runs.** A resume calls neither `opened` nor `createRun` (ADR-307 decision 5). `resumeRun` and T94h's handlers and sweep all reach `buildRun` with a `resumption` (`composed-resume.ts:130–159`; ADR-311 decisions 12 and 13). So, given a `resumption`, `buildRun` calls `resumeInstructions(reader, run, { content, roots })` (`binding.ts:221`) before the assembly, its content port the store's reader and its roots the placement's, as the ADR names them. The set holder takes the rebound set, and nothing is compiled or read from the host.
   - **Why not the resumer port's `finish`.** `finish` runs after the takeover (`composed-run.ts:1095–1112`), and the assembly's filler and the context plane need the set before the kernel is built. A refusal in `buildRun` closes the broker and returns before any takeover (`composed-resume.ts:155–159`), so it appends nothing and the head is unchanged.
   - **The answer to `instruction_not_bound`** (a lineage with no `instruction.discovered`: a run suspended at the header before its compile committed). The resume is refused `instruction_not_bound`, with nothing appended. T94h's handler answers a `resumeRun` refusal as the handle's `resume_refused` exit (`composed-engine.ts:232–234, :465–479`; ADR-311 decision 12), and the sweep counts it refused by its code (`composed-resume.ts:186–189`). `required_instruction_unavailable` and `digest_mismatch` (`binding.ts:238–248`) are answered the same way. For REC.2: such a run stays suspended at its last record.
   - **The tests,** through `resumeComposedRun`:
     - a run killed after its first step is resumed with no second `instruction.discovered`, and its next request's context tier holds the bound file from the stored set; a bound file changed before the resume is not in it;
     - a run suspended at the header before its compile is refused `instruction_not_bound` at resume, with its head unchanged.

   (REQ-DX-110)
5. **The finding's records.** ADR-310 Part 3, item 17, is an open point for this ticket: this ticket's first ADR closes it, citing ADR-310, and D-T94g.1-1's cut-4 clause is met here (deliverable 10).
6. Moved to T94k.3: the `sdk` census (the coordinator's ruling 5 for T94k, point 1).
7. Moved to T94k.3: krn-224's conversion (the coordinator's ruling 5 for T94k, point 1).
8. **Host safety** (START's rules; T94g.1's deliverable 9).
   - **No network and no model call.** The model route is T94e's scripted exchanges under each run's route base, with fake credentials only (`fakeCredential`, T3's convention). Every test file, and every child a test forks that dials, loads a no-network or loopback-only guard first, `sdk`'s where it has one.
   - **No real home, environment, policy, instruction or workspace files.** Every root, home, workspace, instruction file and store is under a per-test temporary root, removed after. No test passes Node's own environment object.
   - **The files reader in tests.** `world` (`test/live-support.ts:134–150`) injects `instructionFiles` as `instructions`' `nodeFiles` behind a guard that refuses any root whose resolved path (`files.ts:65`) lies outside the world's resolved temporary root, and `requestOf` makes the placement root under it. The scan's `READERS` gains `instructionFiles` (`live-safety.test.ts:150`), so a host port built without it fails, and no test's reader reaches a file outside its temporary root.
   - **Children.** A child, the custody sidecar among them, is killed only by the test that started it.
   - **No real `sandbox-exec`.** Every command runs under the test support's provider over testkit's fakes.
   - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's changes, and its `homedir()` mutant still fails it.
   - **The validator.** Every `check-build-memory.sh` run takes `--json` into the worker's scratch directory, with TMPDIR and a `mktemp` PATH shim there.
9. **The seam, and the stop rule.**
   - **This ticket adds:** deliverables 1 to 5, their tests and one ADR (AC9).
   - **It changes only these:**
     - in `ledger`, `CaptureOptions.children` and its staging, its tests, its API report and its version (deliverable 2);
     - in `instructions`, `ContentPort.capture`'s declared option and the stored set's children, its tests, its API report and its version (deliverable 2);
     - in `context`, the transcript fold's one rule for the materialisation's settle, its tests, its API report and its version (deliverable 3);
     - `sdk`'s `src/defaults/` and its tests: the host files reader, the compile in the `createRun` wrap with the hand-over and the materialisation ahead of it, the set holder and the context plane's read through it, `.fillers`' removal and the rebind in `buildRun`; the earlier inserts' assembly code only where a binding needs it;
     - `sdk`'s ranges on `ledger`, `instructions` and `context`, `kernel`'s on `context`, and `pnpm-lock.yaml`'s regenerated importers, as the gate's verdict moves them.
   - **`sdk`'s version** moves from 0.9.0 as the gate sizes it. `ComposedRunSeams` loses `fillers`, and `HostReaders` and `CompositionHost` gain `instructionFiles`, each `signature-changed` (all three are exported from `src/index.ts`, :63–85): a pre-1.0 major, 0.10.0, which the coordinator's ruling 4 for T94k, point 1, approves for START.
   - **It changes none of these:**
     - any `src` under `contracts`, `compose`, `kernel`, `effects`, `authority`, `budget`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `tools-mcp`, `verify`, `deployment`, `sandbox`, `strategies`, `evals`, `documents-yaml` or `testkit`, any of `ledger`'s and `instructions`' beyond deliverable 2, and any of `context`'s beyond deliverable 3's rule;
     - any export, value or test assertion ADR-296 to ADR-318 name, beyond adding this ticket's exports in T94's form and the exceptions AC10 lists;
     - T93's or T93a's data, or any plan digest;
     - `package-graph.csv` or anything under `tooling/`;
     - `packages/sdk/test/census.ts` (T94k.3's), `sdk/child/sidecar.mjs` (T94m's) and `packages/sdk/README.md` (T94o's).
   - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. A breaking `contracts` form is the operator's. The likely cases, each with the alternative the ADR would weigh:
     - **the finding** (deliverable 2): the option cannot commit the children through the existing staging, or `instructions` needs more than the declared option and the stored set's children, or any form needs `contracts`. The alternatives are (b) and (c), which deliverable 2 records as not taken;
     - **the order** (deliverable 3): the materialisation cannot move into the wrap without changing an undeclared workspace's landed behaviour, or the hand-over cannot run in the wrap. The alternative is compiling a declared workspace's files read through its manifest, a `sandbox` export, the coordinator's to rule;
     - **the fold rule** (deliverable 3; the coordinator's ruling 5 for T94k, point 2): the materialisation's tool cannot be read on its settled record without a `contracts` or `effects` change, the rule needs a `TranscriptView` member, or it would move any assertion at dc38632. The fallback is the first conditional cut: deliverable 3's order to T94o, with its interim as drafted (Notes, "Size");
     - **the filler** (deliverable 1): a call on the `instructions` instance cannot be counted without a `compose` or `instructions` change, or the start reads the set elsewhere;
     - a T94 to T94j.1 name is missing, or behaves otherwise than its ADR states.
10. **Records.**
    - One ADR, the next free number after T94j.1's ADR-318, re-confirmed at the worker's run (AC9).
    - **The deferral rows** (AC8), each a dated note, no row deleted:
      - D-T94g.1-1: cut 4, less its census close for `instructions` (T94k.3's, with REQ-DX-330's), and its finding met here, with its two further points; its other cuts as their notes leave them;
      - D-T66-5: its bound instruction set met here; flipped DONE under the date rule only if its other clauses are met (revision 2's recorder clauses are T94n's, by cut 2), otherwise a met-not-flipped note; its skills-index clause is D-T81-5's, at T94k.2;
      - D-T21-1: REQ-RUN-216's composed binding met for `instructions`; the LV-01 leg unchanged;
      - D-T78-4: `resumeInstructions` on a resume met here; T94n flips the row (its note of 2026-12-02);
      - D-T94-1: T94g.1's cut 4 met here; the census, its mutants, the component-list check, krn-224's conversion and REQ-DX-330's close are T94k.3's; T94o closes the row. D-T94e-1 (the coordinator's ruling 4 for T94k, point 3, as its ruling 5, point 3, applies it): a refusal in the wrap (a missing root, a refused materialisation or compile) suspends the run `recording-degraded`, and its resume is refused `instruction_not_bound`, so it stays suspended at its last record, for REC.2; the row stays OPEN.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by T94o, which closes REQ-DX-110.
    - **The move.** The run ledger and the PR body record each moved item with the rulings' paths and SHA256s (§ Load): cut 4 and its finding from T94g.1, the split from T94k's first draft, and the census on to T94k.3.

## Out of scope

- **Everything T94 to T94j.1 hold,** as the Goal's table lists them: the context plane's projection, chain and earlier steps in the body (T94g, T94g.1); the engine, `launch`, the handlers and the sweep (T94h); the eval path and S0 (T94i); the approval flows (T94j); the broker's run-time gates (T94j.1).
- **T94k.1 (95k, after this one):** trust and MCP: D-T80-5, less its load-facts clause; D-T82-4 whole; and D-T67-3's kernel member, the late admission. It reads none of this ticket's forms.
- **T94k.2 (95k, after T94k.1):** skills and the static prefix: D-T81-5, D-T81-4's composed part, the `instructions` export, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice. Its skills catalogue joins this ticket's compile through its `channels` and `versions` input; its static-prefix admission reads this ticket's committed set (Notes, "For T94k.2").
- **T94k.3 (95k, after T94k.2):** the `sdk` census over every shipped cell and every `RunEnv` seam through T94k.2, its missing-binder mutants, the component-list check (D-T94-3's census part), D-T26-1's fixture half, krn-224's conversion, the bypass-mutant case of deliverable 1, and REQ-DX-330's close (the coordinator's ruling 5 for T94k, point 1). It counts the set holder's call.
- **T94l (95l):** content release and data governance.
- **T94m (95m):** the lease gate and the custody facts.
- **T94n (95n), the shared overflow:** D-T52-7, D-T54-4 and D-T53-3 (the skills, MCP and trust draft's cut 1); revision 2 with its recorder clauses (D-T66-5's, by T94g.1's cut 2); D-T94f-2's and D-T94j-1's cases.
- **T94o (95o), the split's last insert:** the `sdk` docs page, strong verification, and the closes of REQ-DX-110 (with its LV-01 leg row) and D-T94-1; and this ticket's plan-check cuts if taken (Notes, "Size").
- **Earlier parts:** the instruction manifest (T53), the P-transcript (T52), the content store (T21, T33).
- **The live closures:** LV-07's instruction legs (T117, D-T53-1).

## Acceptance criteria

- [ ] AC1 — The instruction set at a start (deliverable 1).
  - `instruction.discovered` commits in the `createRun` wrap before the first `model.call.requested`, under the `instructions` instance's producer, and the first request's context tier holds the bound files once, in K5's order, read back from the store.
  - A later file change does not reach the run, and an empty set proceeds.
  - `ComposedRunSeams.fillers` and its stand-in are gone, the filler is the run's set holder, and the context plane reads the set through its call.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The finding (deliverable 2). Red first in `ledger`'s and `instructions`' suites: a capture's children commit with the first append referencing it, a child never captured is refused, and the stored set names every item ref as a child. On the composed run, each bound file's path, scope base, body and label read back from the store. Each package moves as the gate sizes it, `ledger` and `instructions` each a pre-1.0 major that the coordinator's ruling 4 for T94k, point 1, approves for START, with `sdk`'s ranges following. A mutant whose `sdk` content port drops `children` fails deliverable 1's first case `content_missing`. The ADR records forms (b) and (c) with their evidence. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The workspace points (deliverable 3). A declared workspace is materialised before the compile, and its nested `AGENTS.md` is bound and rendered. Its first request carries no materialisation, by `context`'s fold rule, red first in `context`'s suite, and the mutant without the rule fails; `context` moves as the gate sizes it. A run whose placement root is absent is suspended at the header with `root_ambiguous` on the record and no model call. An undeclared workspace's materialisation stays at its first command. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The rebind (deliverable 4). Through `resumeComposedRun`, a resumed run appends no second `instruction.discovered`, and its next request holds the bound file from the stored set, never a file changed since. A run with no `instruction.discovered` is refused `instruction_not_bound` with its head unchanged. (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Moved to T94k.3: the census (the coordinator's ruling 5 for T94k, point 1).
- [ ] AC6 — Host safety (deliverable 8).
  - The scan holds over this ticket's changes, and its mutant fails. Every host port in the scanned tests injects `instructionFiles`, and a port built without it fails the scan.
  - Every root is temporary, every dialling child loads its guard, no test's reader reaches a file outside its temporary root, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The seam (deliverable 9).
  - A `git diff` against T94j.1's close shows changes only where deliverable 9 allows them.
  - Each new `sdk` export is under `src/defaults/` and classed for T94's no-mechanism check, and plat-410 reads no `sdk`, `ledger`, `instructions` or `context` finding.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The records (deliverable 10).
  - D-T94g.1-1, D-T66-5, D-T21-1, D-T78-4, D-T94-1 and D-T94e-1 each take a dated note naming what is met here and the rest's ticket, and a row flips only under the date rule with every clause met.
  - The PR and the run ledger record each move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC9 — One ADR, the next free number after ADR-318, re-confirmed at the worker's run: **the composed run's instruction set.** It records: the files reader and its injection; the compile's site, its order after the hand-over and the materialisation, and each refusal's suspension; the compile's `channels` and `versions` input, empty here; the set holder and the census's call site, against ADR-296 decision 4; deliverable 2's form, with forms (b) and (c); the order's costs, amending ADR-301 decision 8 and taking ADR-310's not-taken alternative; the `context` fold rule, its reserved tool id and its version, against ADR-310 decisions 11 and 13; the missing root's refusal; the rebind's site and its answers; each version's verdict. It closes ADR-310 Part 3, item 17. AC9's second ADR, the census's, moved to T94k.3.

  It notes that its items land here by the rulings § Load names, and marks each point where the spec, K2 or K5 is silent for REC.2. *(agentic · layer: engineered)*
- [ ] AC10 — The landed tests. T93's, T93a's and T94's to T94j.1's tests pass unchanged, with these exceptions, each named in the PR:
  - the export lists they hold;
  - the `fillers` stand-in each composed test drops (deliverable 1), and `instructionFiles` added to `live-safety.test.ts`'s `READERS` (:150) with its six-reader wording (:142, :182) and to `live-fields.test.ts`'s trap host (:156–163) (deliverable 8);
  - T94c's producer case, for the `instruction.*` kinds now under the `instructions` instance;
  - `composed-materialize.test.ts`'s floor-protected case, which now suspends at the header (deliverable 3);
  - under deliverable 3's order, `composed-stages.test.ts:67–71`, whose intents now open with `workspace.materialize` (its asked call keeps ordinal 3, :72–96), and the comments on the materialisation's place in it (:5–6, :63–64), in `composed-dispatch.test.ts` (:9–10, :98–99) and in `composed-admission.test.ts` (:332); no other assertion moves.

  *(deterministic · layer: fixture-verified)*
- [ ] AC11 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk`, `ledger`, `instructions` or `context` finding and krn-224 reading `sdk` pending (T94k.3 converts it);
  - `pnpm api` drift and semver: `ledger`, `instructions`, `context` and `sdk`, as the gate sizes them, each dependent range following;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit, with `--json` into scratch.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS"). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed run's instruction set, as `sdk` assembly code adding no mechanism. T94o closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part:
  - the compile, its file reads, the stored set and its children, and the rebind in `instructions`;
  - the capture option and its commit in `ledger`;
  - the transcript fold and its rule for the materialisation's effect in `context`;
- **enforced safety by default**: instruction text never at rest in plaintext; repository instructions untrusted whatever the workspace decision; no model call for a run whose instruction set is not committed;
- **one ledger identity**: every bound file a committed ledger fact, so each request rebuilds from the ledger alone (REQ-POS-204), and a resume reads its set from the store alone;
- **secrets**: fake credentials only; no value logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01 or LV-07 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, schema ids and `sandbox`'s `workspace.materialize` tool id exactly as `sandbox` exports it (`MATERIALIZE_TOOL`);
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one (AC9). Its consumers are:
  - T94k.2, whose skills catalogue joins the compile and whose static-prefix admission reads the committed set; T94l, whose flow facts read the bound items' labels; T94k.3, whose census counts the set holder's call; T94n, whose byte scan (D-T53-3) now has committed instruction content to scan; T94o, whose docs page describes it;
  - T95, whose reference agent runs over the compile, and T100, whose cases' workspaces are declared;
  - T103 and T117, which run their legs over the rebind and the set;
  - REC.2, for the readings marked in them.
- **Shared decisions consumed:** SD-145 (the binders); SD-062 to SD-064 (the content store); SD-134 (the instruction records); SD-164 (T94, T94b).
- **Kit:** `sdk`'s kit plan is S0 and the census (`testkit/src/conformance.ts:101`). S0 is T94i's (ADR-314); the census is T94k.3's, so krn-224 still reads `sdk` pending at this ticket's close.
- **The requirement index** (form A, as T94a to T94j.1 use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 and REQ-DX-330 at T94 (:689, :816). This ticket lists REQ-DX-110, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list. REQ-DX-330 is T94k.3's.
- **The ids this ticket binds but does not stamp.** Each is owned by a landed ticket, and its legs are that ticket's rows: REQ-RUN-216 and REQ-RUN-219 (T21); REQ-KRN-701, REQ-KRN-705 and REQ-KRN-719 (T53); REQ-KRN-501 (T66); REQ-POS-204; REQ-SEC-328. This ticket makes their composed bindings, so its PR names each one.
- **For T94k.2** (the coordinator's ruling 3 for T94k, point 2; T94k.1 reads none of these forms):
  - **the compile's `channels` and `versions` input** (deliverable 1, step 3): the catalogue is built before the compile, in the same wrap, and `catalogueChannel(catalogue)` with `SKILL_CATALOGUE_REQUEST` enters through that input, so `instruction.discovered` binds the catalogue's version;
  - **the committed set:** the set holder's set, its `instruction.discovered` appended in the wrap before the kernel's loop, so a late admission after `openTurn` reads a committed set; `RunContext.instructions` reads it through the filler's call;
  - **the rebind:** `resumeInstructions`' fold is held by the build, so a skills resume reads the bound catalogue version from it;
  - **a missing root or a refused compile** suspends the run (deliverable 3). The late admission, T94k.1's kernel member, runs after the loop starts, so it never sees such a run; ending it `refused` instead is for REC.2.
- **For T94k.3** (the coordinator's ruling 5 for T94k, point 1). Its deliverables, AC, ADR, seam, stop clauses, records and size are in this drafter's notes ("For T94k.3: the `sdk` census"), which the coordinator carries into T94k.3's START. From this ticket it reads the set holder's one counted call and the committed set; this ticket's fold rule moves no census row.
- **Points left to the worker, each recorded in the ADRs:**
  - the files reader's guard in `world`;
  - the hand-over's guard, and each step's refusal path;
  - the compile site's input for `channels` and `versions`, and the selection's `workspace` and `generation`;
  - the set holder's method and its name;
  - the capture option's refusal code for a child never captured;
  - the rebind's roots, and where the fold is held;
  - whether `TRANSCRIPT`'s `schemaVersion` moves.
- **Anchors to re-confirm at build time:** the code lines in § Load, at dc38632, against the tree the worker starts from, with `ledger`'s, `instructions`' and `sdk`'s versions; every T94 to T94j.1 name against its ADR: `startRun`, `buildRun`, the `createRun` wrap, `handOver`, `opened`, `ready`, `materializeHook`, `runContextPlane`, `definitionComponents`, `resumeRun`, `composedSweeper`, `TRANSCRIPT`; the spec lines in § Load.
- **Hints from earlier gates** (not requirements):
  - The `d5-*.patch` files compiled the set in the wrap and read it through getters; getters count no call (`intercept.ts:31–37`), which T94k.3's census needs.
  - An empty set worked at T94g.1; only a bound file met the finding (`docs/build/runs/T94g.1.md`, Progress).
  - A member on an exported interface sizes `signature-changed`, even an optional one (chain notes, T94d).
  - A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - If three tooling cases go red together, check `id -un` first (chain notes, T94h).
- **Size.** Sized at dc38632 on review 1's prices (the coordinator's ruling 5 for T94k, point 1): source at 1.75 to 2.2 times its plan, as T94j's and T94j.1's landed; an `sdk` composed case about 46 lines; a part-suite case about 33. Raw, formatted code with tests:
  - **deliverable 1,** the set at a start: about 475 (review 1's 525, less the bypass-mutant case, about 50, which moved to T94k.3);
  - **deliverable 2,** the finding: about 225 (`ledger` `src` and its four cases with the dropped-`children` mutant; `instructions` `src` and its two cases);
  - **deliverable 3,** the workspace points: about 300 (review 1's 150 for the order, its cases and the missing root; the `context` fold rule about 150: `src` 25, three `context` suite cases about 80, the `sdk` case's no-materialisation assertion and its mutant about 45);
  - **deliverable 4,** the rebind: about 145;
  - **shared:** about 45 (versions and ranges, `context`'s among them, the scan, the export lists).

  **About 1,190 (about 1,050 to 1,400),** under the read budget of about 1,750 at the middle, so no cut is taken before review. At the overruns recent landings show (T94j.1 14%, T94i 21%, T94j 45% over a figure), it lands about 1,360 to 1,730.
  - **The conditional plan-check cuts, in order,** each to T94o, `sdk` and `tooling/test/` only:
    1. **deliverable 3's order** (the materialisation ahead of the compile, the hand-over's move with it, its declared case with the fold rule's `sdk` assertion, and the floor-protected case's change), about 140, leaving about 1,050. The `context` fold rule and its suite cases stay here, inert until the order lands, since T94o changes no part `src`. Without the order, a declared workspace's instruction files are not bound until T94o, D-T94g.1-1's first further point stays open, the hand-over stays at `opened`, and a declared workspace's root must exist at the header, as T94i's eval subjects' does (ADR-313). The missing root's refusal and its case stay here;
    2. **deliverable 4's refusal case** (`instruction_not_bound` with the head unchanged) and its ADR answer, about 50, leaving about 1,000. The rebind and its resumed case stay here, since T94k.2's skills resume reads them.
  - **Not cuts:** deliverables 1, 2 and 4's rebind. T94k.2 builds on the compile, the committed set and the rebind, and T94k.3 on the set holder.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750), and the coordinator accepted its eight-way cut (T94 ruling 1).
  - T94g.1's worker built deliverable 5 after its checkpoint and met the finding, so worker ruling 2 for T94g.1 took cut 4 to T94k. Ruling 2 for T94i moved the census to T94k too, since no cell's census can pass without the compiled set.
  - With those, T94k's first draft (skills, MCP and trust) reached about 2,900 raw, so the coordinator's ruling 2 for T94k split it: this ticket keeps the instruction set and the census, and T94k.1 the rest. T94k.1's drafter re-sized that rest at about 2,010 raw, so the coordinator's ruling 3 for T94k split it again, into T94k.1 (trust and MCP) and T94k.2 (skills and the static prefix).
  - Review round 1 re-priced this contract at about 2,200 raw (about 1,950 to 2,550), so the coordinator's ruling 5 for T94k moved the census, about 1,150 with its bypass-mutant case, to T94k.3, after T94k.2.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the letter map and § Out of scope give T94k.1 D-T82-4 (:31) or D-T82-4 whole (:232), and T94k.2 skills and the static prefix (:32, :233), T94k.2 (`095k_T94k.2__skills-and-static-prefix.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k.1) also takes MCP list changes, D-T82-4's refresh clause with the install check on each later surface, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what they give T94k.2, a skill script's execution, with the `instructions` export, goes to a later insert with an `authority` change, and the budget notice to T94o (95o), by the coordinator's rulings 1 and 2 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`, points 3 and 7; `2026-12-02-T94k.2-ruling-2.txt`, SHA256 `97b19fd1d199c68b401f7747320140f407c616bf43d8bf6b526e88036c013802`, point 2). T94k.2's skills resume reads the rebind's fold (Notes, "For T94k.2") and rebuilds the catalogue after the resume's takeover, since a skill's load captures content and the rebind's port refuses every capture. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, a gitignored work file, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`), point 5, where the notes above give T94l the flow facts that read the bound items' labels (:326), read T94l.1, the run-time insert at chain row 95l after T94l (`095l_T94l.1__flow-facts-and-secret-use.md`). Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.
