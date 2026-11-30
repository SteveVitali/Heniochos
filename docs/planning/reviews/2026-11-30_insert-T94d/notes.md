# T94d drafter notes

Drafted by the T94d insert drafter (Claude Code, claude-opus-5-5, xhigh), started 2026-11-29T21:26:43Z. A usage limit cut the run at about 21:37Z, before any output was written. The coordinator resumed it, and work restarted at 2026-11-29T22:22:56Z. Every code citation is at a671c8a, T94a's close, read with `git show`, `ls-tree` and `grep` from the main checkout. Nothing in the build worktree was read, and no git command ran there.

## 1. Inputs

Each input was re-hashed before it was read, and again after the pause. Every pinned hash equalled START's:
- the START file, `594cea77…5e3f`;
- T94's plan check, `f4858ada…10b4`, and its run-ledger plan, `f991536d…6160`;
- T94's rulings 1 and 2, `a9ba588a…91d0` and `38e8e59c…05bc`;
- T94c's rulings 0 and 1, `40fb80c1…63f8` and `a5ce26ee…d123`;
- T94c's draft, ledger lines and notes, `903d901e…c769`, `a15b0a61…08ab` and `15e315c5…71bd`;
- T94b's draft and ledger lines, `1f49040a…22d0` and `ba412fbd…1b6f`.

Inputs START gave no hash for, hashed when read: the operator decisions record `0672cee0…584a` (equal to the hash T94c's contract cites; only addendum 19, item 27 was read), T94b's notes `205cafd3…3daf`, the chain notes `517490df…dffcc`, and the accepted-warnings list `61007211…59af1`.

The scratch copies of `DEFERRALS.md`, the manifest, the LEDGER, T94a's contract, `kernel.ts`, `coding-run.mjs` and `kernel-run.mjs`, made before the pause, were re-hashed after it against `git show a671c8a:<path>`, and each was equal.

**The reading point.** `git diff --stat 7671cd4 a671c8a` changes only `sdk`, `keystore` and docs (T94a's landing). So T94c's code lines at 7671cd4 hold at a671c8a for every other package.

**The second resume (2026-11-29T23:04:29Z).** A usage limit cut the run again while it waited on its validator runs; both had finished, and their reports were read (§ 10). The coordinator reported T94b's insert committed at e8b5a63, on a671c8a, with round 2's fixes. `git diff --stat a671c8a e8b5a63` changes no package: T94b's contract, its reviews, the manifest's row 95b and its `## Plan extensions` line, the LEDGER, and T94b's notes on T95 to T100 and T103. T94b's committed contract (`git show e8b5a63:…`, SHA256 `315cb4e7…885b`) equals the work file, which round 2 overwrote, and replaces the draft `1f49040a…22d0` I first read. § 12 records what changed here.

## 2. My choices

- **Slug:** `tools-plane-and-model-ports`. File `095d_T94d__tools-plane-and-model-ports.md`, sequence 95d, phase `1a · measurement+surfaces` (T94's), depending on T94, T94a, T94b and T94c.
- **Budget:** 1,000 changed lines, read at up to 1.75 (about 1,750). My figures give about 1,655 raw with deliverable 7, about 1,445 without it (§ 7).
- **The requirement index:** form A, as T94a to T94c use it. REQ-DX-110 stays at T94, and T94d lists it as a part, so there is one warning (ledger-lines § 7).
- **Two ADRs:** the settle's spill binding, which is a `contracts` and `effects` decision with its own semver verdicts, and the composed run's tools plane and model ports.
- **Written for:** the spill revision here, additive form first, with a stop on a breaking `contracts` form (§ 4, Q2); the request body by a narrow `kernel` member, with a stop if ruled otherwise (§ 4, Q3); D-T89a-4 kept as deliverable 7 and named as the first cut, proposed now (§ 6); D-T65-5's stop-signal clause moved in (§ 6).
- **The conditional items** are deliverable 8, each cited from its source and named conditional, as START asks.

## 3. What the row set binds

START's rows are D-T68-5, D-T69-5, D-T69-6, D-T90b-5, D-T44-8, D-T64a-1's rest, D-T90a-2's command-path clause and D-T89a-4. T94c's § 8 note adds the stand-ins this ticket replaces: the tools plane, the output check, the tool registry, the model client's `content` and `identify`, and the call recorder. T94b's § 7 note adds D-T44-8 and its conditional AC6 replay run.

Two neighbouring clauses fall inside these seams:
- **D-T65-5's `OutputCheck` clause** is the same binding as D-T68-5's (T94c's draft: "The output check is T94d's, with D-T68-5").
- **D-T65-5's stop-signal clause** ("passes `ToolPlane.execute`'s stop signal to the effect gate's dispatch") is the same adapter as D-T90b-5's. I propose moving it in from T94f (§ 6).

## 4. The five questions

### Q1. The tools plane in the composed run

**The rule.** T94c's stand-ins are replaced by production assembly in `sdk`'s `src/defaults/`, each over a part's public exports:
- `ToolPlane` (`kernel/src/wiring.ts:99–106`) over `tools`' `intake`, `dispatch`, `codingTools`' executor and an adapter to the run's effect gate (`permit.effects`), as T90b's harness does (`tooling/test/coding-run.mjs:288–393`), less the MCP stub (T94g's, D-T82-4);
- `KernelDeps.output` as `createOutputCheck`, which already has the kernel's shape (`tools/src/output.ts:1–8, :24–37, :73`);
- `KernelDeps.registry` as `toolsFromAssembly(assembly).registry` (`tools/src/assembly.ts`), which the mode filter and the call deadline read (`kernel.ts:1123, :1659–1663`);
- the built-ins' executor over `permit.exec`, stamping the permit's authorization (`tools/src/coding.ts:104–105`, `:404`);
- `{ part: "tools" }` among the producers, for `tools.call.rejected` (`coding-run.mjs:565`).

**The permit's handle into the real sandbox** (D-T90a-2) is the handle T94c's admission makes. T94d's executor runs on `permit.exec` only, and its composed cells run it on real `sandbox-exec`.

**Evidence the harness is the right model:** ADR-296 decision 4 says the host builds `codingTools` over the placement, "its `source` fills the slot, and its `executor` serves" the tools plane. `DefinitionFillers.tools` is a `CodingTools` (`sdk/src/defaults/assembly.ts:76–80`), and T94b's committed contract routes that filler here with D-T69-5, since it is bound to a run (e8b5a63, :159). So T94d builds it per run, before the run's assembly and so before its header commits. Its spill seam must therefore be late-bound to the writer `opened` hands over (`kernel/src/assembly.ts:28–29`), like T94c's command handle.

### Q2. D-T69-5's spill binding

**Does it need a body revision now?** Yes, before T101, and REC.2 is too late for it.
- `context`'s one binding site for a tool's output is `effects.effect.settled`'s `spill` (`context/src/handles.ts:103–109`). Without a record there, `HANDLE_TABLE` folds nothing, `nextHandle` re-issues the same ordinal, and two spills in a run would print the same handle for two blobs (`handles.ts:139–169`).
- `heniochos/effect-settled@1` has no `spill` member (`contracts/src/sources/effects.ts:181–189`), and `EffectGate.settle(effect, outcome, options?)` takes no binding (`contracts/src/run/effects.ts:195–199`). `tools`' `dispatch` already hands the bindings to its effects seam's `settle` (`tools/src/dispatch.ts:83–98, :238–241`).
- D-T69-1, the LV-01 legs of REQ-KRN-421 and REQ-KRN-422 at GATE-LIVE-0 (T101, row 105), requires "output over the budget is stored once and shown as head, tail and one handle line, its binding committed with the call's settle and its `out:<n>` lineage-monotonic". REC.2 is row 145.

So the row's "REC.2 reconciles the body revision if one is needed" reads as REC.2 reconciling the spec text of a revision the build has made, not as REC.2 making it.

**The form.** Any change to `EffectGate`'s printed signature sizes `signature-changed`, major (`tooling/api/semver.mjs:175–181`), as T90a's additive value on `StrategyDeclaration` did. An added export sizes minor (`:188–191`). So the contract asks the worker to try an additive `contracts` form first: the settled body's revision 2, in T66's form, as T94a's revision 2 of `secrets.bindings.bound` was additive, and a new seam export the gate implements, with `effects` breaking-sized alone. If only a breaking `contracts` form holds, the worker stops: T90a's, T93b's and T94c's breaking moves each had an operator's answer.

**The split of the row's clauses:**
- T94d: `execute` over `codingTools`' `run` with `permit.exec` and the authorization; `SpillSeam` over the content writer, `bindHandles` and `readHandle`; the binding on the settle; `prepare`'s pair as the dispatch marker's precondition.
- T94f: "a re-executed edit reads the marker's recorded pair and reports `alreadyApplied`". Re-execution is recovery's, under the resume binding (D-T78-4).
- T94g: "a later request prints it only after that commit". Printing is the assembler's, through `checkPrinted` (`handles.ts:236`), with D-T66-5.

**Its fallback home** is T94g, with the later-request clause, still before T101. Then T94d's `bind` refuses typed, so no handle is ever printed unrecorded.

### Q3. D-T44-8, the model client's per-run ports

**The rule.** Each run's `env.model` is `createModelClient` over T94b's model route, with:
- `content` composed from the run's content writer (`request`, `capture`; `ledger/src/content.ts:88–107`) and the store's reader (`content`; `ledger/src/ledger.ts:240–241`), as `CallContent` asks (`contracts/src/model/seams.ts:54–70`);
- `identify` naming the committed `model.call.requested` record, and the guard's reservation as the charge and enforcement records (`model/src/client.ts:80–90`).

The replay-fetch check uses T94b's route on `replayExchanges`: no request reaches the fetch before the record commits (`kernel.ts:1364–1373`; `client.ts:571–580`, the `start` before `gate.release()`).

**Three findings:**
1. **`identify` is synchronous** (`client.ts:95`) and is called only when the terminal is built (`client.ts:397–429`), after the kernel committed the request record. The kernel commits that record itself (`kernel.ts:1368–1372`), so the composition never sees its receipt. ADR-167's revisit trigger names this case ("T51 or T94 cannot supply `identify` before a terminal", :46). The contract asks the ADR to state how, with a stop if it needs a `kernel`, `model` or `budget` change.
2. **Its charge and enforcement records were routed to T64** by the coordinator's ruling of 2026-11-16 (the row's T51 note; ADR-193:20). ADR-220, T64's, does not name them, and the row has no T64 note. T94c's stand-in list routes `identify` to T94d. So T94d takes `identify` whole (point 5).
3. **The request body.** `model.call.requested@1`'s `request` is a required content reference (`contracts/src/sources/bodies.ts:263`), and `requestedDraft` requires `requestRef`, "the request body as sent, captured through the content store" (`model/src/records.ts:159–161`). The kernel asks every call for `digest` only (`kernel.ts:1424`), so `start` carries no `ref` (`client.ts:560–577`), and no honest reference exists. The model test suite falls back to a fixture reference (`model/test/support.ts:114`).
   - The forms are: (a) a narrow `kernel` member naming the run's request-body capture, data the composition passes, so the composed run asks `digest+artifact` and `start.request.ref` is the stored body's manifest (K4 §3.3, "request bodies by policy"); (b) an `sdk` wrapper over the client that rewrites the kernel's option, which is `sdk` mechanism (§12.6); (c) leaving the kernel at `digest`, with no honest `request` reference until T94g's request-body manifest (D-T66-5).
   - I recommend (a), as T94c's ruling 0, point 3, ruled a narrow `kernel` change. The contract is written for (a), with a stop if ruled otherwise (point 2).

**The call recorder** is `model`'s `requestedDraft`, `completedDraft` and `failedDraft`, whose terminal records carry structural artifacts the composition stores before returning the draft (`records.ts:63–72`), since `CallRecorder.ended` returns a draft only (`kernel.ts:288–296`). It stays at revision 1. Revision 2, with the stored assembly, is D-T66-5's (T94g; `bodies.ts:550–551`).

### Q4. D-T64a-1's rest

**The cells** are T64a's deliverable 3 table's composed column (T64a's contract at a671c8a, :78–86), less the two cells marked D-T46-7 (T94c's) and the user-file widening cell (T94a's, the row's 2026-11-29 note):

| cell | where | why there |
|---|---|---|
| network denied; a read outside the workspace and allow-list denied; host environment absent | real `sandbox-exec` | "the kernel's command under the compiled profile on the real backend" |
| a workspace or project layer cannot widen (T64 AC8) | `sdk`'s suite | refused at admission (`authority`'s `widening_layer` over `RunAdmission.layers`, `admit.ts:110–122`) or by T46's `resolveSettings` (`sandbox/src/layers.ts:75`), before any command |
| sandbox configuration cannot re-enable a policy-denied tool | `sdk`'s suite | the decision point denies before the sandbox; it needs T94c's real point (deliverable 5), or this ticket's under T94c's second cut |
| the protected set denied and `git commit` succeeding | real `sandbox-exec` | "authority's compiled profile rendered and enforced by the real backend in one run" |
| the read-only or plan mode's variant pick, with HOST-03d's joint observation | real `sandbox-exec` | the variant is T94b's; ADR-222 decision 6 says the observation must see the tool set's refusal, or a kept tool's write denied by the profile |

The row's how-to-verify asks a composed run "with a scripted model", which is T94b's recorded-exchange route.

### Q5. D-T89a-4's protection seam

**The rule.** For a test command declaring `oracleFiles`, `TestCommandDeps.protection` answers the two admissions' view: each placement's id, admitted profile and probe, and the backend's capability record (`verify/src/test-command.ts:145–157`; `verify/src/protect.ts:35–45`). `capture` is keyed in the run's erasure scope, with `custody` declared (`test-command.ts:117–118`).

**The finding.** The oracle's placement must be distinct from the subject's, and be the test command's own handle (chain notes, T89a; `protect.ts`). T94c binds the validator to "the permit's command handle", the subject's. So strong verification needs a second placement in the run's admission, an `exec` placement with the workspace writable and an `fs.write` forbid over the protected entries, as `tooling/test/verify-protected.test.mjs:1–13` compiles both under one grant set. The contract asks the ADR to state how, and stops if it changes T94c's admission or T94b's builder beyond adding a placement input.

**The shipped definitions declare no protected entries.** T100's fixture declares them (the row's T100 half), so the tests use a test configuration over a fixture case.

## 5. The row-by-row binding table

As first drafted; § 13 gives the rows the revision changes.

Each row is re-read at a671c8a.

| row | what it asks (short) | the seam | evidence at a671c8a | here |
|---|---|---|---|---|
| D-T68-5 | `OutputCheck` to `createOutputCheck`; `propose` over `intake`; `execute` over the executor's mapping; `tools.call.rejected` via `rejectedDraft`; repairs and model id on the stored preview; nested parent ordinal | `KernelDeps.tools`, `output`, `registry` | `wiring.ts:63–106`; `kernel.ts:333, :341, :357, :951–957`; `output.ts:24–37, :73`; `intake.ts:96–109`; `dispatch.ts:69–118`; `sources/effects.ts:123, :162`; `coding-run.mjs:288–393` | all |
| D-T69-5 | `execute` over `codingTools`' `run` with `permit.exec`; `SpillSeam` to the content writer and `bindHandles`/`readHandle`; spill on the settle (a revision); `prepare`'s pair as the precondition | `definitionComponents`' `tools` filler, which T94b's committed contract routes here (e8b5a63, :159); the plane's effects adapter; the settle | `sdk/src/defaults/assembly.ts:76–80`; `coding.ts:59–106`; `spill.ts:25–32`; `handles.ts:103–176, :375`; `sources/effects.ts:181–189`; `run/effects.ts:195–199`; `dispatch.ts:83–98`; `coding-run.mjs:92–93, :322` | first-run clauses and the revision (Q2); re-executed edit T94f; later request T94g |
| D-T69-6 | the kernel's timeout outcome through `timeoutOutcome`, or REC.2's ruling | the adapter's settle | the row's 2026-11-27 note; `kernel.ts:1659–1663, :1761–1778`; `stop.ts:54` | the composed reading recorded; OPEN for REC.2 and INJ-10l |
| D-T90b-5 | settle a kernel-stopped call with the kernel's applied stop | the adapter's settle | `coding-run.mjs:314–333`; ADR-289 d3; `tooling/test/tools-acceptance.test.mjs:52–61` | all |
| D-T44-8 | `identify` with charge, run and enforcement; `content` from the writer and reader; replay-fetch and `digest+artifact` checks; `credentialMode` | `ModelClientDeps`; `CallRecorder` | `client.ts:80–98, :311–319, :397–429, :492–496, :559–580`; `seams.ts:54–81`; `records.ts:146–287`; `bodies.ts:246–267`; `kernel.ts:288–296, :1364–1426`; ADR-167 :24, :32, :46 | all, with the request body by ruling (Q3) |
| D-T64a-1 | the composed cells not marked D-T46-7; the workspace-or-project layer; HOST-03d | admission, decision and the plane on the real backend | T64a's contract :78–86; ADR-222 d6; the row's 2026-11-29 note | the rest (Q4) |
| D-T90a-2 | `verify-retry` around `tool-loop` runs its commands through the permit's handle into the sandbox, at start and on resume | the permit's `exec` | the row; ADR-288; T94's 2026-11-27 note | the start's tool calls; the admission clause T94c's; `ResumeBinding.probes` T94f's |
| D-T89a-4 | `protection` from the two admissions; `capture` in the erasure scope with `custody` | `TestCommandDeps.protection`, `capture` | `test-command.ts:96–157`; `protect.ts:25–47`; `verify-protected.test.mjs:1–13` | the T94 half, as the proposed first cut (§ 6); T100's half unchanged |
| D-T65-5 | `InputPort`, `ApprovalWaits`, `OutputCheck`, `Timer`, the stop signal to the gate's dispatch | the kernel's loop-control seams | the row; `kernel.ts:1761`; `coding-run.mjs:382` | `OutputCheck` (T94c's routing) and the stop signal (proposed move); the rest T94f |
| T94b AC6 (conditional) | the replay run: the request at the broker route base, `credentialMode` `brokered` | the model route | T94b's draft, AC6; ledger-lines § 7 | if T94b's first cut is taken |
| T94c cut 1 (conditional) | the real-`sandbox-exec` case, with D-T61-4's imported-secret clause | the admission on the real backend | T94c's draft, deliverable 4's last test, deliverable 8, AC4, AC8; Notes "Size" | if taken |
| T94c cut 2 (conditional) | the decision point, with D-T87a-6's real-authority clause | `env.decide`, the gate's `decide`, the guard | T94c's draft, deliverable 5, AC5 | if taken |

## 6. Row moves proposed

Both were ruled as proposed (ruling 0 for T94d, points 3 and 4; § 13).

1. **D-T89a-4 out, to T94f, at the insert** (the first cut). Its seam is the weakest in this scope: it touches neither the tools plane nor the model ports. It binds the validator's seams over T94c's admission. T94f holds the verification takeover clauses (D-T87a-6, D-T89-5; T94c ledger-lines § 8) and already builds a real-`sandbox-exec` case in T89a's pattern for D-T61-4's fence record (T94b ledger-lines § 7). T94e, the nearer neighbour, holds spend and secrets, with no verification seam.
2. **D-T65-5's stop-signal clause in, from T94f.** The kernel passes `coop.signal` to `execute` (`kernel.ts:1761`), and the plane's adapter is the only place that can pass it to `dispatch`, which the harness withholds (`coding-run.mjs:382`). D-T90b-5's settle reads the same stop. T94c's note for T94f says "D-T65-5 without its output check", so the move needs a ruling.

## 7. The size by file

As first drafted; § 13 gives the revised table.

Raw, formatted code with tests, before any conditional item:

| file or area | raw |
|---|---|
| `sdk` `src/defaults/`: the plane ~190, the output check ~30, the built-ins and spill seam ~50, the stop ~25, the model ports and recorder ~150, the protection seam ~60, the re-exports ~10 | ~515 |
| `contracts`: the settled revision and the seam | ~30 |
| `effects`: the gate's settle with the bindings | ~40 |
| `kernel`: the request-body capture member | ~10 |
| `tooling/registry/kind-fields.json` | ~10 |
| `effects`' and `kernel`'s tests | ~70 |
| `sdk` tests: the plane ~140, the output check ~60, the built-ins and spill ~70, the stop ~80, the model ports ~130, the `sdk`-suite cells ~70, the scan ~10 | ~560 |
| `tooling/test/`, real `sandbox-exec`: D-T64a-1's real cells ~200, the command path ~30, the harness's growth ~50, strong verification ~150 | ~430 |
| **total** | **~1,665, about 1,400 to 1,900** |

The contract's per-deliverable figures sum to about 1,655, the same within rounding.

**Cross-checks:**
- The cut's estimate for this scope was about 1,050 (T94c's notes § 3). It counted D-T68-5 about 200, D-T69-5 about 150 "more with its body revision", D-T69-6 and D-T90b-5 about 80, D-T44-8 about 110, D-T64a-1's cells about 250 and D-T89a-4 about 150. It had no `identify` finding, no request-body finding, no output-check tests and no spill revision.
- T94a landed about 2,230 against its drafter's 1,540 (+45%). T93a landed about 1,369 against its plan check's 1,090.
- T89a's single real-sandbox scenario took 406 + 217 lines, so 430 for three real-backend cell groups over T94b's and T94c's harnesses is not generous.

**With the cuts and the conditional items:**

| case | raw centre |
|---|---|
| this contract as written | ~1,655 |
| less the first cut (D-T89a-4 to T94f) | ~1,445 |
| plus T94b's AC6 | ~1,505 |
| plus T94c's first cut (beyond the harness growth counted) | ~1,765 |
| plus T94c's second cut | ~1,875 |
| less the second cut (the spill revision to T94g) | ~1,685 |

So with the first cut, the base fits with about 17% headroom. With either of T94c's cuts it needs the second cut too.

## 8. Points for the coordinator

All six were ruled by the coordinator's ruling 0 for T94d (§ 13).

1. **The spill revision (Q2).** It is needed before T101 (D-T69-1), so REC.2 cannot take it. I recommend it here, additive form first, with a stop on a breaking `contracts` form. That form would need the operator's answer, as T90a's, T93b's and T94c's had. The fallback home is T94g. *Evidence:* `handles.ts:103–109`; `sources/effects.ts:181–189`; `run/effects.ts:195–199`; `dispatch.ts:83–98`; D-T69-1's how-to-verify; `semver.mjs:175–191`.
2. **The request body (Q3).** I recommend a narrow `kernel` member for the run's request-body capture, so the composed run asks `digest+artifact`. Otherwise `model.call.requested@1`'s required `request` has no honest reference on a composed run. *Evidence:* `kernel.ts:1424`; `bodies.ts:263`; `records.ts:159–161`; `client.ts:559–580`; `model/test/support.ts:114`.
3. **The first cut, D-T89a-4 to T94f, at the insert** (§ 6, § 7). Ledger-lines § 6 drafts D-T94-1's note for it.
4. **D-T65-5's stop-signal clause into T94d** (§ 6).
5. **`identify` whole.** Its charge and enforcement were routed to T64, which did not land them (Q3, finding 2).
6. **Which conditional items were taken**, for deliverable 8 and the `<taken>` placeholder.

## 9. Amendment notes

The grep was of every contract from row 96 on, at a671c8a, for `T94`. It finds T95 (10), T96 (3), T97 (4), T98 (5), T99 (2), T100 (3), T103 (1), T104 (4) and T111 (1). Each was read at its mentions, and T95, T97, T98 and T100 were grepped for tool, model, replay, oracle and protected terms:
- **T95** names T94 (SD-164) as the source of the composition its flows run over, and T94c's note for T95 promises T94d's own note for "the tools plane and the model client's per-run ports". Note 5.1.
- **T100** names T94 (SD-164, SD-182) as the source of the composition its legs run over. Its deliverable 2 fixture holds "protected tests" (D-T89a-4's T100 half), and its AC6 dry runs point "the model route at the replay". Note 5.2.
- **T96 and T99** name only `sdk`'s surface and `LiveCoreComposition`. No note.
- **T97**'s S1 and broker probes, **T98**'s job manifest (its deliverable 4 names the live core's parts, not their per-run ports), **T103**'s resume (T93b's note only) and **T104**'s SD-182 are not T94d's. **T111** names T94's re-export check. No note.
- **T101 and T102** do not name T94, so they take no note, though D-T69-1 (T101) and HOST-03d (T102) read this ticket's evidence.

## 10. The validator dry run

Each run used `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --json <inside>` in tree mode, on a fresh `mktemp -d` copy under my scratch directory, with `TMPDIR` inside it. Every copy was deleted afterwards. A script in my scratch directory, outside each copy, applied the drafts. It filled the placeholders with sample values, the act stamp being a past `date -u` instant.
- **The baseline,** a `git archive a671c8a` copy, unchanged (22:3xZ): no violations and 49 warnings, exactly the 49 lines of `accepted-warnings.txt`.
- **The drafts at a671c8a**, run three times as the files changed (from 22:40Z, 22:41Z and 23:07:18Z). The copy was the archive plus:
  - stub row 95b, T94b's contract and its ledger lines' row, with its `## Plan extensions` line;
  - stub row 95c, T94c's draft and its row, with its line;
  - this contract and its row 95d, after 95c;
  - ledger-lines § 2's line, § 3's PHASE LOG line in day form, and § 4's CURRENT STATE edit;
  - § 5's two notes, appended to T95's and T100's contracts.
- **The drafts at e8b5a63** (23:07:18Z), after T94b's insert: the archive with its committed row 95b, contract and line, plus the same 95c stub and drafts.
- **The result, every run:** no violations and 53 warnings, the 49 at baseline plus four:
  - `~ reqindex: ticket 095d_T94d__tools-plane-and-model-ports.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (ledger-lines § 7);
  - the same line for T94b's and T94c's files, theirs;
  - `~ ledger: LEDGER nextTicket 'T94d' is not the lowest chain row that has not landed ('T94b'; …)`. This is an artefact of copies where T94b and T94c have not landed. It does not fire at T94c's close and needs no accepted-warning line.
- **The grammar:** `095d` was accepted with rows 95b and 95c present, stub or committed, and no filename or sequence violation was reported.
- **The last runs** were on the files as returned (the contract `17d3ecb3…`, the ledger lines `5ef258a5…`).
- **The PHASE LOG line:** 1,549 bytes as written. Filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94c`, "three" rounds and all three conditional items named as taken, it is 1,621 bytes. Both are under 2,048.

## 11. Process notes

- No network, build, test or install was run. No subagent was used. Nothing was committed.
- Python ran only as `python3 -I -B`, from a script in my scratch directory outside each archive copy.
- No redirect target used `..`. Nothing was written to the scratchpad root or to `/tmp`.

## 12. The e8b5a63 update (T94b's committed contract)

Read at e8b5a63, by `git show`, in place of the draft. What touches T94d:
- **The `tools` filler** (deliverable 1's per-run seams paragraph, :159): `definitionComponents`' three host-held fillers are each bound to a run, so T94b supplies none. `validator` is T94c's (D-T87a-6), `tools`, `codingTools` over the placement, T94d's (D-T69-5), and `instructions` T94g's (D-T66-5). Applied: the contract's Goal and deliverable 3 now build that filler per run, with T94c's stand-in named, its late-bound members listed, and the citation at `assembly.ts:76–80`; the Load section cites T94b's committed lines; Out of scope names the other two fillers' owners; the chain row and the `## Plan extensions` line name the filler.
- **The broker's in-child `leases` and `estimate`** (:158; ADR-297 decision 9): a metered model route fails closed `budget_unavailable` until T94e binds them. Applied: deliverable 5's tests keep the broker client's per-run deps as T94c's listed stand-ins for T94e.
- **AC6** (:371–377) and its first cut (:525) are as I read them, so deliverable 8 now cites the committed lines.
- **T94b's ledger lines' § 7 note for T94d** is unchanged (D-T44-8 and the AC6 cut).
- **The amendment notes.** At e8b5a63, T95's and T100's contracts end with T94b's notes. T94d's go after those and after T94c's (ledger-lines § 5).

Nothing else in my scope changed: the per-run seam list still names the model client's `identify` and `content` as T94d's (:155), and D-T64a-1's composed cells as T94d's (:156, :304, :401).

## 13. Revision 1 (the coordinator's rulings 0 and 1 for T94d)

Revised from 2026-11-29T23:34:38Z, reading at e8b5a63. Every input was re-hashed equal before it was read:
- ruling 1, `docs/planning/work/_coordinator/2026-11-29-T94d-ruling-1.txt`, `eae248ef…bae8`;
- ruling 0, `2026-11-29-T94d-ruling-0.txt`, `95089638…9a91`;
- review 1, `docs/planning/work/BUILD/inserts/T94d/review-1.md`, `5302e780…f99c`;
- the coordinator's ruling 2 for T94b's worker, `2026-11-29-T94b-worker-ruling-2.txt`, `22931d16…7646`, read for the new fact the coordinator gave;
- my three files as returned, `17d3ecb3…58f6`, `5ef258a5…ed0a` and `9e61f288…0699`, unchanged since.

**Ruling 0, applied.**
- Point 1: the spill revision is firm in deliverable 3, additive first, with the stop for the operator and T94g as the fallback.
- Point 2: the `kernel` capture member is firm and narrow in deliverables 5 and 10, with "no other `kernel` change".
- Point 3: deliverable 7 and AC7 read "moved to T94f". D-T89a-4 is a boundary row, REQ-KRN-628 is gone from the ids, and ledger-lines § 6 is the coordinator's unconditional note. The full item, with its evidence, is in ledger-lines § 8's T94f note.
- Point 4: D-T65-5's stop-signal clause is T94d's, in the Goal, deliverable 4, the records and § 6's note.
- Point 5: `identify` is taken whole. D-T44-8's note and the ADR record that the T64-routed records never landed.
- Point 6: `<taken>` names T94c's cuts only, filled at the insert commit.

**Review 1's twelve findings, applied.**
1. Deliverable 4 takes the review's text: the signal goes to the effect gate's `dispatch`, never into the command, and the ADR marks the settle-against-grace race for REC.2. The tests and mutants take the review's text, and the stop rule gains its case. **One citation corrected:** the effect gate's `dispatch` is `contracts/src/run/effects.ts:178–182` and `effects/src/gate.ts:802`. The review's `gate.ts:710` falls inside `wave`, read at e8b5a63. The contract cites the former, and the review's `dispatch.ts:231, :252` and `wiring.ts:236–240` hold as cited.
2. D-T89a-4 is removed throughout, as point 3 above. The T100 note (ledger-lines § 5.2) drops it; T94f's insert notes T100.
3. Every ruled point is unconditional: L27, L85, L205, L20, L138, L124, L151, L156 and L217 take the review's text, the routed-on D-T44-8 alternative is gone, the Notes' points read "Ruled", and ruling 0 is cited in Load and in the move.
4. The `## Plan extensions` line takes the review's spill sentence, which can be committed before any gate runs, and the sentence on what T94d changes outside `sdk`. `<stop ruling>` and `<request-body ruling>` are filled from ruling 0.
5. The revision cites T66's form (`sources/bodies.ts:544–556`) and registration after every other source (`schemas.ts:204–264`; ADR-184:19; ADR-210:28), and the peer ranges stay `^0.35.0`. The T94a revision-2 citation is gone (ADR-297 decision 11). T94e's note gains the registration order.
6. Deliverable 8 and AC8 drop T94b's cut. The size paragraph takes the review's figures, including "with both of T94c's cuts the spill cut is also needed". D-T64a-1's record gains the cut-to-T94e note.
7. `identify` gains the refused-before-`start` case and how the composition learns the committed refs without an `sdk` ledger wrapper. The observation test names "charge"; the records and the ADR take point 5's reading.
8. The capture member is "an object in `KernelDeps`, never `config`" (ADR-193:15), so no plan digest moves.
9. The sandbox settings-layer half is dropped (`sandbox.ts:303`; T64a's contract :82). The policy-denied cell's permissive setting enters where the ADR names, or the stop rule fires. AC6 follows.
10. The `tools` filler's config gains the output knob and `submit` from `validation.finalOutput`, with the fence a fresh run's first holder generation.
11. The operator-decisions file is cited by addendum 19, item 27, not by hash. T94b's broker-deps line is `:157`.
12. The PHASE LOG line's deferrals clause names D-T94-1's coordinator note and D-T65-5's stop signal. § 6 names D-T65-5's output-check clause. AC4 adds that the model's view agrees with the ledger.

**The new fact (T94b worker ruling 2).** Deliverable 5 says the run's requests reach the broker's route base over the URL join and the dispatch gate's path check T94b's ADR records. Load and Out of scope name them as T94b's. T94d still changes no `model` or `model-aisdk` `src`.

**The collisions with T94c's draft** are the coordinator's (ruling 1, point 2). I did not edit T94c's files.

**Points I could not apply:** none.

**The binding table, as revised** (the rows § 5 gave otherwise):

| row | here, now |
|---|---|
| D-T89a-4 | moved to T94f (ruling 0, point 3); a boundary row |
| D-T65-5 | its `OutputCheck` and stop-signal clauses (ruling 0, point 4); the stop signal to the effect gate's `dispatch` (`run/effects.ts:178–182`), never the command; the rest T94f's |
| D-T44-8 | whole, with `identify`'s charge and enforcement (ruling 0, point 5) and the request body by the `kernel` member (point 2) |
| D-T64a-1 | the workspace-or-project cell is the repository policy layer only (`admit.ts:110–122`; T64a's contract :82) |
| T94b AC6 | not taken: T94b's plan check took none of its cuts (T94b worker ruling 2, point 5) |

**The size by file, as revised:**

| file or area | raw |
|---|---|
| `sdk` `src/defaults/`: the plane ~190, the output check ~30, the built-ins and spill seam ~50, the stop ~25, the model ports and recorder ~150, the re-exports ~10 | ~455 |
| `contracts`: the settled revision and the seam | ~30 |
| `effects`: the gate's settle with the bindings | ~40 |
| `kernel`: the request-body capture member | ~10 |
| `tooling/registry/kind-fields.json` | ~10 |
| `effects`' and `kernel`'s tests | ~70 |
| `sdk` tests: the plane ~140, the output check ~60, the built-ins and spill ~70, the stop ~80, the model ports ~130, the `sdk`-suite cells ~70, the scan ~10 | ~560 |
| `tooling/test/`, real `sandbox-exec`: D-T64a-1's real cells ~200, the command path ~30, the harness's growth ~50 | ~280 |
| **total** | **~1,455, about 1,230 to 1,660** |

The contract's per-deliverable figures sum to about 1,445; the difference is the re-exports. The refused-before-`start` case (finding 7) and the dropped settings-layer half (finding 9) roughly cancel.

| case | raw centre |
|---|---|
| this contract, as revised | ~1,445 |
| plus T94c's first cut (beyond the harness growth counted) | ~1,705 |
| plus T94c's second cut alone | ~1,555 |
| plus both | ~1,815 |
| plus both, less the spill cut to T94g | ~1,625 |

**The PHASE LOG line:** 1,737 bytes as written. Filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94c`, "three" rounds and both of T94c's cuts named as taken, it is 1,783 bytes. Both are under 2,048.

**The validator dry run** (§ 14).

## 14. The validator dry run, revision 1

It ran from 2026-11-29T23:41:10Z, in tree mode, on two fresh `git archive e8b5a63` copies under my scratch directory, each with its own `TMPDIR` and `--json` inside it. Both copies were deleted afterwards. A new script, outside each copy, applied the drafts.
- **The baseline copy,** unchanged, had no violations and 50 warnings, equal to the 50 lines `accepted-warnings.txt` now holds (T94b's line among them).
- **The drafts' copy** had:
  - stub row 95c (T94c's draft and its ledger lines' row and `## Plan extensions` line), after the committed row 95b;
  - this contract and its row 95d, after 95c;
  - ledger-lines § 2's line, § 3's PHASE LOG line in day form, and § 4's CURRENT STATE edit;
  - § 5's two notes, appended to T95's and T100's contracts;
  - § 6's coordinator note, appended to D-T94-1's status cell.
- **The result:** no violations, and 53 warnings, the baseline's 50 plus three, each expected:
  - `~ reqindex: ticket 095d_T94d__tools-plane-and-model-ports.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (ledger-lines § 7);
  - `~ reqindex: ticket 095c_T94c__composed-run-start-and-admission.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (the stub's, T94c's own);
  - `~ ledger: LEDGER nextTicket 'T94d' is not the lowest chain row that has not landed ('T94b'; …)`. This is an artefact of T94b and T94c being unlanded in the copy, and it does not fire at T94c's close.
- **The grammar:** `095d` was accepted with the committed row 95b and the stub row 95c present.
- The run was on the files as returned: the contract `273302bf…` and the ledger lines `4fe6c395…`.

## 15. Revision 2 (the coordinator's ruling 2 for T94d, and its amendment)

Revised from 2026-11-30T09:21:50Z, reading at 1eb1297, T94c's close (PR #123), through `git show` only. Every input was re-hashed equal before it was read:
- ruling 2, `docs/planning/work/_coordinator/2026-11-30-T94d-ruling-2.txt`, `2c94101b…7d3c`;
- T94c's worker rulings 1 and 2, `100ed17e…f6dc` and `3597fed3…02c1`;
- T94c's review 2, `docs/planning/work/BUILD/inserts/T94c/review-2.md`, `446ef086…b935`;
- T94f's rulings 0 to 2, `7828c0a7…39e5`, `c884ed05…02b1` and `eeb23843…0d2a`;
- T94g's ruling 0, `fef3839a…b964`, and its review 1, `docs/planning/work/BUILD/inserts/T94g/review-1.md`, `e96962c4…7b0b`;
- T94e's ruling 0, `86864443…0498`, which ruling 2 cites for the broker split;
- the amendment's T94g ruling 2, `a2e46b2d…9893`, read at 2026-11-30T09:31:06Z;
- my three files as revision 1 returned them, `273302bf…6f63`, `4fe6c395…255c` and `e68aa268…`, unchanged since.

T94c's committed contract at 1eb1297 hashes `0bda9452…` by `git show`. ADR-299, ADR-300 and ADR-301, `docs/build/runs/T94c.md` and `DEFERRALS.md` were read at 1eb1297.

**The points, applied.**
1. **The reading point** is 1eb1297, and the versions are stated (contracts 0.35.0, sandbox 0.6.0, sdk 0.2.0, compose 0.4.1, kernel 0.8.1). Every "the name T94c's ADR gives" is now the landed name, and every T94b name ADR-299's:
   - `startComposedRun`, `ComposedRunRequest` and `ComposedRunSeams` (decision 1), `placementHandle` (3), the rejected producer-reordering wrapper (4), `runAdmission` (5), the stand-in decide port `ComposedRunSeams.decide` and the deferring guard (6), `runRecorder` with `sandbox.probe.recorded` and `sandbox.session.created` (7), `materializeHook` (8), `SandboxHandle.open` (9), and decision 12's stand-in list and the `sdk` suite's stand-in for `sandbox(request)`;
   - `model(request)` over `buildModelRoute` and `ModelRouteRequest` (ADR-299 decision 11), `sandbox(request)` (10), the per-run seams (12), the URL join and path check (13), and `tooling/test/sdk-macos.test.mjs`.
2. **T94c's two cuts** are deliverable 8, firm, cited from T94c's committed contract by line (deliverable 4's last test :220, deliverable 5 :223–231, deliverable 8 :282–285, AC4's second clause :385, AC5 :388–393, AC8 :406). `<taken>` is gone: both are in the text. D-T61-4, D-T55-6 and D-T87a-6 take notes at close (deliverable 11), and the second ADR records the cuts.
3. **The spill cut is taken,** to T94e by the amendment (T94g's ruling 2, point 1), not T94g. Deliverable 3 keeps the built-ins, the precondition and the spill seam with `bind` refusing typed; AC3's second clause is that refusal, and the stored-and-bound case moves with the revision. § 8 carries the revision to T94e firmly, with its evidence and its registration after T94e's own revision. The later request stays T94g's.
4. **The collisions:**
   - L173: the sidecar's in-child `leases` and `estimate` and the broker's run-time gates are T94j's, the admission deps T94e's (deliverable 5's last paragraph; Load's boundary rows);
   - L178: `sdk`'s suite takes ADR-301 decision 12's form, a test-local `SandboxProvider` under the real core (deliverable 6);
   - L237: the leg row and the close are T94k's (deliverable 11; Requirement IDs);
   - L243: D-T59-5 is split, T94e's admission deps and T94j's run-time gates (Out of scope);
   - L155: deliverable 5 now says ADR-301 decision 4 rejects only a producer-reordering wrapper, and any wrap `identify` needs is assembly code the ADR classes. § 8's T94e note asks T94e's ADR to reconcile its `createRun` wrap with `identify`.
5. **The letters** are T94f to T94k throughout: the MCP stub and placement read T94k's (D-T82-4 whole), the closes T94k's, D-T89a-4 T94j's (deliverable 7), D-T65-5's input port T94h's and its waits and timer T94j's, D-T55-6's `current` T94f's and its approval clauses T94j's.
6. **The capture member stays,** and T94g's ADR states whether the composed path still asks for it (deliverable 5; § 8's T94g note).
7. **The records:** § 5.3's note on T94c's committed contract names the two cuts and the leg row and close at T94k (covering its :328 and :468). D-T94-1's note (§ 6) names the cuts, D-T65-5, D-T89a-4 at T94j, the spill revision at T94e, and T94k. The PHASE LOG and `## Plan extensions` lines state T94c's landing (1eb1297, PR #123, about 2,627) and T94b's (0d25cef, PR #122, about 2,720).
8. **The size** is restated below and in the contract's Notes.
9. This section.

**Citations that moved** (e8b5a63 to 1eb1297):
- `model/src/client.ts`, four lines added at :216 by T94b's gate fix: `createModelClient` :311–319 → :315–323; `identify`'s call :397–429 → :401–433; the refusal before `start` :466–479 → :470–483; `content_missing` :492–496 → :496–500; the stored body :559–579 → :563–583; the dispatch gate's check is now :216–224;
- `sandbox/src/sandbox.ts`, two lines added at :141 (`SandboxHandle.open`, :145): the admission's settings layers :303 → :305;
- `contracts/src/schemas.ts`: `schemaSources` :204–264 → :211–272 (now in § 8's T94e note);
- T94c's contract: cited at 1eb1297 by line, in place of "its committed contract";
- new: `sdk/src/defaults/composed-run.ts`, `model-route.ts`, `run-parts.ts`, `run-admission.ts` and `run-records.ts`, each by line.

Unchanged at 1eb1297, re-confirmed: `kernel/src/wiring.ts`, `kernel.ts` and `assembly.ts`'s `AssemblyDeps` (:22–30); `tools`, `effects`, `context`, `ledger`, `authority` and `verify` sources; `contracts/src/run/effects.ts`, `sources/effects.ts` and `sources/bodies.ts`; T94b's and T64a's contracts; `coding-run.mjs`, `kernel-run.mjs` and `tools-acceptance.test.mjs`; `sdk/src/defaults/assembly.ts:76–80`.

**Names that differ from what the draft assumed** (points for the coordinator; the contract does not redesign around them, it names the smallest change):
1. **`output` and `registry` are not passed.** ADR-301 decision 12 lists "the tools plane, the output check and the registry" as T94d's stand-ins. But `ComposedRunSeams` picks only `guard`, `project`, `calls`, `tools`, `decisions`, `bound` and `tariff` from `AssemblyDeps` (`composed-run.ts:90–93`), and the kernel's deps get neither `output` nor `registry` (:388–413). So a declared final output is refused at start (`kernel.ts:951–957`), and a moded run keeps no tool (ADR-222 decision 2). The contract adds both in `startComposedRun`.
2. **No run mode.** `ComposedRunRequest` (:68–89) has no read-only or plan mode, and the kernel's definition gets none (:388–394; `kernel.ts:253–254`). So HOST-03d's read-only run cannot start through `startComposedRun`. The contract adds the mode to the request.
3. **The plan-check cut's destination.** Ruling 2 names T94e for deliverable 6's real cells (about 230). With the spill revision, T94e is about 1,655, so it would reach about 1,885. T94j is the other home: its D-T89a-4 case already runs over T94d's harness.

All three are in the contract's Notes, and the seam list allows the first two as `startComposedRun` changes.

**Points I could not apply:** none.

**The size, as revised:**

| deliverable | `src` | tests | raw |
|---|---|---|---|
| 1, the tools plane, with `registry` passed | ~195 | ~140 | ~335 |
| 2, the output check, with `output` passed | ~35 | ~60 | ~95 |
| 3, the built-ins, `bind` refusing | ~50 | ~50 | ~100 |
| 4, the applied stop and the stop signal | ~25 | ~80 | ~105 |
| 5, the model ports, the recorder, the `kernel` member | ~160 | ~160 | ~320 |
| 6, the composed cells, with the run's mode | ~15 | ~70 + ~280 in `tooling/test/` | ~365 |
| 8, T94c's two cuts: the real case (beyond the harness counted in 6) and the decision point | ~40 | ~340 | ~380 |
| 9, the scan's additions | — | ~10 | ~10 |
| **total** | | | **~1,710, about 1,450 to 1,970** |

The ruling's figure was about 1,625. This is about 85 more: deliverable 3's remaining tests (about 50), and the two `startComposedRun` additions (about 35). With the plan-check cut, about 1,480.

### 15a. The coordinator's amendments 1 to 3 to ruling 2

Applied from 2026-11-30T09:31Z, and after the resume at 10:42:35Z. Each ruling they cite was re-hashed equal before it was read:
- T94g's ruling 2, `a2e46b2d…9893` (point 1, the spill revision to T94e);
- T94h's ruling 0, `8729dbf5…7e8a` (point 1, T94l: content release and data governance);
- T94i's ruling 0, `2c2f92db…27da` (point 1, T94m: the docs page, the split's last insert, the closes and the shared overflow);
- T94j's ruling 0, `b3de83d9…db83` (point 1, the lease gate to T94m), read for the broker split.

**Amendment 1, the spill to T94e.** Deliverable 3's revision, its composed case and AC3's stored-and-bound clause are T94e's. The revision registers after T94e's own revision 2 of `secrets.bindings.bound`. Here `bind` refuses typed until T94e lands, right after T94d and before T101. § 8 gives T94e the revision firmly, with its evidence, form, registration and tests. T94g keeps only D-T69-5's later request, over the binding T94e's revision commits. D-T69-5's note names all three owners: T94e, T94f and T94g.

**Amendments 2 and 3, the closes to T94m.** REQ-DX-110's LV-01 leg row and close, and D-T94-1's close, read "the split's last insert, T94m". That covers the contract's deliverable 11, Out of scope and requirement-id paragraph, the `## Plan extensions` line, § 5.3's note on T94c's contract and § 6's note on D-T94-1.
- The `packages/sdk/README.md` line reads T94m's.
- § 5.3 covers only the cuts and the closes; T94i's insert carries the docs page's notes.

**The letters, as the coordinator's resume message gives them,** are in the Goal, Out of scope and § 8:
- T94h: the engine over the real store, with D-T65-5's input port;
- T94i: the `eval` field, S0 and the census;
- T94j: the broker's decider, `mint` and `revoke`, and the approval flows, with D-T89a-4;
- T94k: skills, MCP and trust, with the MCP stub and placement;
- T94l: content release and data governance;
- T94m: the docs page, the lease gate (the sidecar's in-child `leases` and `estimate`, with `renew` and `interrupt`), the closes and the overflow.

So deliverable 5's broker stand-ins now name T94e's admission deps, T94j's decider, `mint` and `revoke`, and T94m's lease gate. § 8 gains a note for T94m's drafter.

**The plan-check cut's destination** (the contract's Notes, point 3). Ruling 2 names T94e, which with the spill revision would reach about 1,885. T94j (about 1,485 by its ruling 0, so about 1,715) and T94m, the shared overflow insert, are named as the other homes, for the coordinator.

**The size** is unchanged by the amendments, at about 1,710 (§ 15's table). The spill revision had already left this ticket under ruling 2.

## 16. The validator dry run, revision 2

It ran in the foreground from 2026-11-30T10:44:08Z, in tree mode, on a fresh `git archive 1eb1297` copy under my scratch directory, with its own `TMPDIR` and `--json` inside it. No stub rows were needed, because T94c has landed. A script outside the copy applied every block:
- row 95d after row 95c;
- § 2's line;
- § 3's PHASE LOG line in day form, and § 4's CURRENT STATE edit;
- § 5's three notes, on T95's, T100's and T94c's contracts;
- § 6's note, in D-T94-1's status cell;
- the contract.

**The baseline** (`git archive 1eb1297`, unchanged, run at 09:33Z) has no violations and 51 warnings, equal to the 51 lines of `accepted-warnings.txt`.

**The drafts' copy:** no violations, and 52 warnings, the baseline's 51 plus one, ledger-lines § 7's line exactly:

`~ reqindex: ticket 095d_T94d__tools-plane-and-model-ports.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`

There is no `nextTicket` warning, since T94c has landed. `095d` was accepted after row 95c. The run was on the files as returned: the contract `321c5fd9…` and the ledger lines `8be3f281…`.

**A flake, recorded.** An earlier pair of runs (09:33Z), the drafts' copy beside the baseline in parallel, reported one violation: "ticket file DEFERRALS.md does not match the filename grammar". `DEFERRALS.md` is always a companion (`check-build-memory.sh:435`). The check is `printf … | grep -qxF` (`:438`). Under `pipefail`, `grep -q` can exit before `printf` finishes, and the pipeline then reads as failed. The same edit, run alone in the foreground, gives no violation. So it is a race in the validator under concurrent load, not a fault in the drafts. The drafts' only change to that file is § 6's note at the end of D-T94-1's status cell. A re-run started in the background at 09:39Z never ran; the coordinator stopped the wait. Every run since is in the foreground, one at a time.

**The PHASE LOG line:** 1,818 bytes as written. Filled with a day date and "three" rounds (its only placeholders), it is 1,819 bytes. Both are under 2,048.

All copies were deleted afterwards.
