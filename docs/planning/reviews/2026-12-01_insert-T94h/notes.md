# T94h drafter notes

Drafted by the T94h insert drafter (Claude Code, claude-opus-5-5, xhigh), started 2026-11-30T07:00:09Z. An API usage limit cut the run at about 07:10Z, and the coordinator resumed it. Every code citation is at 99fd78f, read with `git show`, `ls-tree` and `grep` from the main checkout. Nothing in the build worktree was read, and T94g's draft was not read.

## 1. Inputs

Each input was re-hashed before it was read, and every hash equalled START's:
- the START file, `fe454f5a…1890`;
- T94's plan check, `f4858ada…10b4`, and its run-ledger plan, `f991536d…6160`;
- T94's ruling 1, `a9ba588a…91d0`; T94c's rulings 0 and 1, `40fb80c1…63f8` and `a5ce26ee…3d123`; T94d's ruling 0, `95089638…9e59a91`; T94e's rulings 0 and 1, `86864443…0498` and `010f8b91…e6`; T94c's worker ruling 1, `100ed17e…f6dc`; T94f's rulings 0, 1 and 2, `7828c0a7…e5`, `c884ed05…b2b1` and `eeb23843…2d30d2a`;
- T94c's ledger lines and notes, `6d01c665…a539` and `b435ec0f…046c`; T94e's ledger lines, `b12ce96c…b7dc`; T94f's draft and ledger lines, `14c1fa1b…bfba` and `b6a15dc6…6042`.

## 2. Choices

1. **The scope cannot fit one ticket.** Re-read row by row (§ 3), the slice is about 3,100 changed lines raw (about 2,700 to 3,500): the nine rows of T94 ruling 1, D-T85-3's two clauses, and the items T94e's and T94f's rulings routed here. That is about 1.8 times the read budget, so I propose a cut taken at the insert (§ 4), and drafted the contract for the kept half.
2. **The seam is the engine's own plane.** The engine binds `content/export` with no configured destination, so the release and the provenance recorder are never reached (`kernel/src/content.ts:92–111`; REQ-POS-215). Governance, erasure, restore and the custody facts have no C0 engine method (`contracts/src/engine/registry.ts`, `ENGINE_METHODS`). So content release and data governance bind over what the engine leaves, and T94l can follow T94j.
3. **The engine's seams are bound at the engine role's start**, not taken as inputs. `EngineStart` brings the gate (`deployment/src/supervisor.ts:85–90`), and the store is ready by then (`sdk/src/defaults/roles.ts:280–285`). So `LiveCoreDeps.engine` (ADR-299 decision 1) stops being an input, which changes an `sdk` export ADR-299 names; the contract allows it explicitly (deliverables 1 and 11).
4. **D-T77-4's journal lives in `ledger`.** The store and its streams are `ledger`'s (`ledger.ts:232–251`), the kernel has no `ledger` edge, and an `sdk` index would be mechanism (REQ-DX-110). The header's operation is a `contracts` move whose form the gate sizes; ADR-256 decision 6 already records the in-place form as breaking (point 1).
5. **One live composed run per engine.** The sidecar serves one run's broker at a time (ADR-297 decision 3), and the gate's `admit` counts nothing (chain notes, T85a). So `launch` refuses a second live run, unless T94e's ADR states another rule.
6. **The definition digest.** `runs/start` refuses to answer unless `compose.plan.bound` names the stored definition's digest (`methods.ts:206–213, :260–268`), but compose writes `"sdk-built"` (`resolve.ts:468–470`). I left both forms to the worker's ADR, with a narrow `compose` allowance and a stop if a plan digest moves.
7. **The definitions store and the token checks** are C0 readings with evidence, each a point for the coordinator (points 2 and 3), not stops.
8. **The parked run's cancel.** `runs/cancel` refuses an undriven run (`methods.ts:217–222, :301–306`), and `c0Methods` takes one handler per method (`methods.ts:378–381`). So the composition routes by the host's `held`: a driven run through `runMethods`' cancel, an undriven one through T63's operations and T41's `cancel`. Attest, compensation and undo have no C0 engine method; the composition exposes them for T95.
9. **The resume handlers' kernel.** `resumeHandlers` takes one `kernel` (`runs.ts:54–69`), but each composed run has its own kernel, and T94f's gate and reopen are asynchronous while `Kernel.resume` returns a handle at once (`kernel.ts:388–392`). The worker's ADR states how a pre-takeover refusal is answered; a needed `kernel` change is a stop.
10. **Cite, don't copy.** Each later insert's names are cited as "the name its ADR gives"; T94c's from its committed contract.

## 3. The row-by-row binding table

Each row was re-read in full at 99fd78f (`DEFERRALS.md` line in brackets). "Home" is under the proposed cut.

| row | what it asks (short) | the seam | evidence at 99fd78f | home |
|---|---|---|---|---|
| D-T77-4 [389] | receipts journal over the store's facts; the submission's operation on its header (`contracts` move); store-wide lookup; real authority and committer; notes: `wake`, `hold`, the sweep's `bound`, handlers-only resume, ADR-261 decision 4's class mapping | `EngineDeps.receipts`, `commit`, `authority`; `RunHeader`/`ledger.run.created`; `resumeHandlers`' deps | `engine.ts:67–74, :157–165, :273–280`; `engine/seams.ts:83–91`; `bodies.ts:104–126`; `run.ts:444–469, :550–569`; `loop.ts:192–206`; `ledger.ts:232–251, :284–297`; ADR-256 d5–d6; stand-in `engine-support.ts:62–73` | T94h (d1, d4, d9) |
| D-T79-8 [404] | `launch` over compose and the kernel with the definition digest; durable definitions; runs listing; `runHost` as `hold`; `wake`; each run's mediator with `eligible`; `owner`, `read`; `release`; export config; frames to the client | `RunMethodDeps`; `approvalMethods`; `contentMethods`; `createStreams`; `resumeHandlers` | `methods.ts:73–87, :159–170, :206–213, :260–268`; `resolve.ts:468–470`; `definitions.ts:1–6, :59`; `approvals.ts:40–66`; `content.ts:92–111`; `streams.ts:42–60`; `ledger.ts:247–248, :275–297` | T94h (engine clauses); T94l (`release`, export config); T94j (answer case) |
| D-T79-6 [402] | `credentialed(authority)` over T31's `authorize`; `credential` to approval and content methods; `drop` on close or eviction; byte scan | `EngineDeps.authority`; methods' `credential` | `methods.ts:60–66, :172–196`; `identity.ts:105–120` (no session close); `approvals.ts:64–65`; `content.ts:104–105` | T94h (wrapper, `drop`, listing); T94j (answer credential) |
| D-T85-3 [438] | left OPEN for T94h: `launch` asks the gate's `admit`; token checks through `verify` | `DeploymentGate.admit`, `verify` | `supervisor.ts:109–119`; `engine/seams.ts:45–50`; ADR-299 d5; REQ-SEC-436 and REQ-DX-241 C1 (spec:2420, :4180); chain notes T50 (no C0 MAC consumer) | T94h (d2, d5; point 3) |
| D-T63-3 [313] | (here) `createRecoveryOperations` behind the engine's run control: cancel to the resumer's cancel, unpark to its unpark, attest to the gate's resolution, compensation and undo to `begin` | the engine's `runs/cancel`, `runs/unpark`; T94f's builder | `operations.ts:1–21, :56–63, :106–121, :139`; `effects/src/resume.ts:242–262`; `methods.ts:217–222, :301–306, :378–381`; `ENGINE_METHODS` (no attest, compensate, undo) | T94h (d6); T94j (`resumeApprovals`); T94f (revalidator) |
| D-T65-5 [326] | (here) the kernel's `InputPort`: content writer into the erasure scope, the scope's request key as `RequestCommitter` | `KernelDeps.inputs` | `control.ts:47–50`; `kernel.ts:352–353, :2487–2490, :2579–2587`; `ledger.ts:196–197`; `budget/src/meter.ts:131–143` | T94h (d6); T94j (waits, timer); T94d (stop signal, output check) |
| D-T84-5 [433] | the gate under T78a's `runs/resume` and `runs/unpark`; `GovernanceDeps.authorize` for `data.policy`; `RestorePorts` | `resumeHandlers`' kernel; `GovernanceDeps` | `runs.ts:54–69`; `retention.ts:146–154, :361–380`; `governance.ts:154–196` | T94h (gate under the handlers, over T94f's gate); T94l (restore ports, `authorize`); T94f (gate) |
| D-T79-7 [403] | `contentMethods`' `provenance` to `data.copy.published` on the system stream | `ContentMethodDeps.provenance` | `content.ts:81–91, :108–109`; `governance.ts:266–281` (only `copy` and `exportRuns`); `bodies.ts:598–624`; one-writer rule (chain notes, T83) | T94l |
| D-T70-8 [355] | `createFlowFacts`; segments to bound facts per request; `createContentRelease`; disclosure budgets before `open`; `checkSecretUse` on the decider's path (to T94j by T94e ruling 1); rebinding after a restart | flow facts in the model step; the release; budget's gate | `flow.ts:100–105, :293`; `release.ts:123–140, :295`; `secret.ts:20–40, :60`; `budget/src/lease.ts:447–461` | T94l (whole, point 4) |
| D-T71-6 [362] | `createGovernance` with `keystore`, `erasureBody`, `stop`, `release`; every in-store copy through `Governance.copy` | `GovernanceDeps` | `governance.ts:176–196, :377`; `keystore.ts:205–230` (`erasureAppliedBody`) | T94l |
| D-T83-3 [427] | the erase coordinator's `authorize`, `compute`, `destinations`, `governance` | `EraseCoordinatorDeps` | `erase.ts:89–120, :215`; no C0 engine method | T94l |
| D-T50-4 [250] | the five `keystore.*` bodies registered and appended on the custody stream | a `contracts` source per kind, `kind-fields.json`, a recorder | registry rows `versions: "unknown"`; `keystore.ts:127–192`; ADR-189 Consequences | T94l |
| T94f § 8 | the engine's resume handlers call T94f's resume; the sweep at the engine's start is T94f's | `resumeHandlers`; `createSweeper` | `runs.ts:54–69, :97–111`; `kernel.ts:388–392`; `sweep.ts:49–57` | T94h (d9) |
| T94e note | D-T70-8's decider-path clause to T94j | the egress decider | T94e ledger lines § 6.3 | T94l (ruling 0 for T94h, point 7) |

## 4. The cut (proposed)

**Two halves, at the engine's seam, taken at the insert.** T94l follows T94j because its dependencies point backward: it binds over T94h's identity, credential, run host and content methods, and, with point 4, inside T94j's egress decider.

| slice | holds | raw centre |
|---|---|---|
| **T94h (95h)** | the engine's seams and drain; `launch` with `admit`; the definitions reading; durable receipts; the credential, `drop` and the token-check reading; the input port and the recovery operations; the approval methods (empty listing) and the content read; the listing, wake-up and streams; the resume handlers and the sweep | ~1,530 (1,300–1,900) |
| **T94l (95l), new** | `content/export`'s release and provenance (D-T79-7, D-T79-8's release and export clauses), D-T70-8 (with the decider clause under point 4), D-T71-6, D-T83-3, D-T84-5's restore ports and `authorize`, D-T50-4 | ~1,520, or ~1,600 with the decider clause |

- **Why not a neighbour.** T94i holds the census, S0 and the docs page, and T94j is about 1,480 firm. Neither can take a half of about 1,500.
- **Why not three.** A three-way cut (the engine; receipts with content and flow; governance) puts each slice well under the budget, but adds an insert cycle, and the engine without its receipts would bind a stand-in journal. The two-way cut keeps each half at or under the budget, with one plan-check cut ready on each side.
- **The plan-check cuts.** T94h's first is deliverable 4, the durable receipts, about 370. T94l's first is D-T50-4's custody facts, about 380. Either or both go to T94m at row 95m after T94l, only if a plan check needs it; if taken, the closes move to T94m.
- **What it costs:**
  - REQ-DX-110's and D-T94-1's closes move from T94j to T94l (point 5), and the uncommitted drafts of T94d to T94g that say T94j closes them take the change in place;
  - D-T70-8's decider clause moves from T94j to T94l (point 4), so T94j drops by about 60 (ruling 0 for T94h, point 7);
  - T94's, T94b's and T94c's committed contracts take notes (ledger lines § 5.1 to § 5.3), and D-T70-8, D-T79-8 and D-T84-5 take row notes (§ 6.2 to § 6.4).

## 5. The size by file (T94h's kept scope)

| file or area | raw |
|---|---|
| `contracts`: the header's operation (form (b)), its export and `kind-fields.json`; tests | ~55 + 15 |
| `ledger`: the receipt journal and the header's record; tests on memory and SQLite | ~125 + 110 |
| `kernel`: the operation into the header, if the form needs it; test | ~10 + 20 |
| `compose`: the definition digest, if that form is taken; test | ~10 + 20 |
| `sdk` `src/defaults/`: seams and `LiveCoreDeps.engine` ~85, `launch` ~60, definitions ~25, listing, wake-up and host ~45, drain ~25, streams ~25, credential close ~20, approvals ~35, content read ~30, recovery operations and `runs/cancel` ~60, input port ~25, handlers and sweep ~60, re-exports ~10 | ~505 |
| `sdk` tests: engine and `launch` ~110, receipts ~70, listing, streams and wake-up ~60, credential and byte scan ~50, approvals ~40, content read ~40, operations ~80, input port ~60, handlers and sweep ~110, drain ~30, scan ~10 | ~660 |
| **total** | **~1,530 (about 1,300 to 1,900)** |

Against a read budget of about 1,750, the headroom is about 13%. Recent tickets ran 17–90% over their plan checks, and T94b about 55%.

The whole slice before the cut, for the record: T94h's kept scope about 1,530, plus T94l's items (content export ~270, flow facts ~390, the decider clause ~80, governance ~100, the erase coordinator ~250, T84's ports ~130, the custody facts ~380), about 3,130 in all. T94 ruling 1's figure for the slice was about 1,300, by the plan check's 130 lines a row; the routed items since add about six.

## 6. Points for the coordinator

1. **D-T77-4's header form** (deliverable 4). ADR-256 decision 6 records the in-place member on `RunSpec`, `RunHeader` and `ledger.run.created@1` as breaking. The additive revision `run-created@2` still has to carry the operation into `createRun`, whose callers pass a `RunHeader` (`kernel/src/assembly.ts:36–58`; `ledger.ts:284–290`). If only a breaking form holds, the operator's answer is needed, and asking before START saves a stop, as addendum 19 did for T94c.
2. **The definitions store** (deliverable 3). No part has a durable one, `definitions/*` is C1, and no definition kind is stated. The C0 reading re-stores the shipped definitions at each engine start. The alternative, a durable store, needs a home and a kind.
3. **The token checks** (deliverable 5). No C0 engine call presents a token: session tokens are C1 (REQ-DX-241, REQ-SEC-436), and the MAC masters have no C0 consumer (D-T50-3). Accept the reading, so D-T85-3 closes at T94h, or route its `verify` clause to a C1 row.
4. **D-T70-8's decider-path clause** to T94l with the flow facts it checks (`authority/src/secret.ts:20–40`), if the cut is taken.
5. **The closes** of REQ-DX-110 and D-T94-1 to T94l, the split's last insert under the cut.
6. **The cut itself** (§ 4), and the T94m fallback (row 95m) for the two plan-check cuts.

## 7. The requirement index, the validator dry run and the lengths

**Form A.** The index keeps REQ-DX-110 at T94 (`00_MANIFEST.md` index row `| REQ-DX-110 | T94 | impl |`). T94h lists only REQ-DX-110 in `## Requirement IDs`, so its one warning is:

```
~ reqindex: ticket 095h_T94h__engine-over-the-real-store.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'
```

The ids it binds are named only in its Notes, because the validator reads every id in that section.

The dry run's results and the lengths follow in § 8.

## 8. The validator dry run, and the lengths

Run with `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh <copy> --json <copy>/tmp/<name>.json`, `TMPDIR` pointed inside each copy. Each copy is a `git archive 99fd78f` extract in a `mktemp -d` directory under my scratch directory, deleted afterwards.
- **The baseline** (the archive unchanged): no violations and 51 warnings.
- **The copy with the drafts** is the same archive plus:
  - stub rows 95d to 95g, each a file (T94c's committed contract with its id, sequence and file name changed) and a chain row, standing in for T94d's to T94g's inserts;
  - this contract (`095h_T94h__engine-over-the-real-store.md`) and its chain row (ledger lines § 1) after row 95g;
  - the `## Plan extensions` line (§ 2), filled with a clock time, `two` rounds and the day in the review path;
  - the PHASE LOG line (§ 3), filled with the day, base `99fd78f` and chain tip `stevenvitali/heniochos-spec1-t94b`;
  - the CURRENT STATE edit (§ 4): `nextTicket: T94h` and `updatedAt` at the clock.
- **The result:** no violations, and 57 warnings: the baseline's 51 plus six new.
  - `~ reqindex: ticket 095h_T94h__engine-over-the-real-store.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, this insert's (ledger lines § 7);
  - four of the same form for the stubs 95d to 95g, which are those inserts' own lines;
  - `~ ledger: LEDGER nextTicket 'T94h' is not the lowest chain row that has not landed ('T94c'; …)`, an artefact of running at 99fd78f, where T94c to T94g have not landed. At T94g's close it does not fire, and it needs no accepted-warning line.
- **The grammar.** `095h` was accepted with rows 95c to 95g present, and no filename or sequence violation was reported.
- **Two runs.** The second ran on the contract as returned, after a citation fix (`approval.ts:161–178` for stage A's resolution).

**The lengths** (`wc -c` on the line, without its newline):
- the PHASE LOG line: 1,504 bytes as written, and 1,527 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94g` and `two`. Both are under 2,048;
- the row notes of ledger lines § 6, none holding a `|`: D-T94-1 981 bytes, D-T70-8 440, D-T79-8 367 and D-T84-5 305, as written.

## 9. Revision 1 (the coordinator's rulings 0 and 1 for T94h, with review 1)

Revised from 2026-11-30T09:58:27Z to 2026-11-30T10:05:03Z, still reading at 99fd78f. Each input was re-hashed before it was read, and each equalled the coordinator's message: ruling 0 `8729dbf5…7e8a`, review 1 `e9743298…116b`, ruling 1 `27f569b9…8356835`. Sections 2 to 8 above record the first draft, with the letters swapped as ruling 0 directs (the T94m fallback first, then T94k to T94l and 95k to 95l). This section records what changed.

**Ruling 0.**
- Point 1: the cut is taken, to T94l at row 95l after T94k. T94k is now skills, MCP and trust (ruling 0 for T94g), and the contract says so in Goal, Load and Out of scope.
- Point 2: the closes of REQ-DX-110, with its LV-01 leg row, and D-T94-1 are "the split's last insert, T94l".
- Point 3: the plan-check fallback is T94m at row 95m after T94l, named only if a plan check needs it; if taken, the closes move to T94m.
- Point 4: the header's operation takes the additive form first; the in-place (breaking) form stops the worker before code, for the operator. The semver evidence for both forms is in deliverable 4.
- Point 5: the definitions store's C0 reading is accepted (deliverable 3, AC3).
- Point 6: D-T85-3's `verify` clause goes to a new kind-H row T94h opens at its close; D-T85-3 closes for its C0 clauses.
- Point 7: D-T70-8's decider-path clause is T94l's; ledger lines § 6.2 is its row note, and § 8 tells T94j's drafter (about −60).

**Ruling 1.**
- Point 2: the additive form is an optional member on `ledger`'s `CreateRunOptions`, `createRun`'s fifth argument, which the composition's `KernelDeps.ledger` passes on, with `run-created@2` a new `contracts` export registered last (a patch of 0.35) and `kind-fields.json` at `[1, 2]`. The `kernel` allowance is dropped, and the seam list names `contracts`, the registry and `ledger` with their semver. The registration order is after the additive revisions that land first, re-confirmed by the worker.
- Point 3: the `verify` row's owner is round 2's decomposition, its trigger round 2's extend (decompose-spec mode=extend), since the index lists REQ-DX-241 and REQ-SEC-436 as `deferred(round-2)` (`00_MANIFEST.md:761, :2714`). The token checks are out of the REC.2 row.
- Point 4: ledger lines § 8, "The other drafts' lines", names each line the coordinator carries into T94e's and T94f's drafts.
- Point 5: the size is re-stated per file below; deliverable 4 is the conditional plan-check cut in finding 11's form.

**Review 1's findings,** each applied with the review's text where it gave it:
1. `record` checks only the records that name the operation, and holds `runs/cancel`'s and `runs/resume`'s receipts (deliverable 4).
2. A receipt is rebuilt only where its record holds the engine's commitment; `runs/start`'s header records it, `call.request` reaches `launch` with no `kernel` change, and `runs/send` and `runs/unpark` are out of `load`. AC4 and the stop rule follow.
3. The sweep's `bound` answers no run at C0 (deliverable 9), with a mutant that answers this engine's runs.
4. The closed-session check before the identity (deliverable 5).
5. One live composed run across every driver, at most the lesser of `limits.activeRuns` and the one broker, held by the composition's own listing `RunHost` (deliverables 1 and 2).
6. The parked run's cancel reason, captured before the takeover, with its stop case (deliverable 6).
7. The request key released once at the engine role's start and held (deliverable 1).
8. Additive `LiveEngine` members for the client's auth session, close and frames (deliverables 8 and 11).
9. D-T79-6's credential on the release to T94l, with ledger lines § 6.5 and deliverable 12's note.
10. T94g is "context and instructions"; T94k's producers are carried by `launch` and the handlers; § 8 tells T94k's drafter the closes are T94l's.
11. The fallback binds an in-memory `ReceiptJournal` under `src/defaults/`, named as T94m's seam, exempt from the no-stand-in clause, with D-T77-4 left OPEN.
12. The gate's refusal comes back through the exit's `resume_refused` (deliverable 9).
13. The content owner from an index of erasure scope to principal (deliverable 7).

Finding 14, the order check, holds, and the contract cites it.

**The disclosure** (ruling 1, point 6). Review round 1's reviewer reported that its first command wrote a copy of `kernel.ts` at 99fd78f to the scratchpad root as `.k`, and deleted it at once; it is gone. This drafter wrote nothing outside its three files and its scratch directory.

**The size by file, re-stated:**

| file or area | raw |
|---|---|
| `contracts`: `run-created@2`, its export and `kind-fields.json`; tests | ~50 + 15 |
| `ledger`: the `CreateRunOptions` member and `createRun`'s record ~25, the receipt journal ~100; tests on memory and SQLite ~110 | ~235 |
| `compose`: the definition digest, if that form is taken; test | ~10 + 20 |
| `sdk` `src/defaults/` | ~560 |
| `sdk` tests | ~680 |
| **total** | **~1,570 (about 1,350 to 1,950)** |

That is about 11% under the read budget: about −30 for the dropped `kernel` change, and about +70 for findings 2, 4, 5 and 13. Deliverable 4, about 370, stays the conditional plan-check cut, to T94m.

**The validator dry run.** It was run on a fresh `git archive 99fd78f` copy in a `mktemp -d` directory under this drafter's scratch directory, with `TMPDIR` and `--json` inside it, and that directory was deleted afterwards. The copy holds stub rows 95d to 95g, this contract and its chain row, the filled `## Plan extensions` and PHASE LOG lines, and the CURRENT STATE edit, as § 8 describes. The result was no violations and 57 warnings, the same set as the first draft's. Against the baseline's 51, the six new warnings are this insert's reqindex line, the four stubs' reqindex lines, and `nextTicket 'T94h' … ('T94c')`, which comes from the unlanded rows.

**The lengths:**
- the PHASE LOG line: 1,672 bytes as written, and 1,695 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94g` and `two`;
- the row notes of ledger lines § 6, none holding a `|`: D-T94-1 1,303 bytes, D-T70-8 581, D-T79-8 460, D-T84-5 398 and D-T79-6 187.

**Points not applied:** none.

## 10. Revision 2 (the coordinator's ruling 2 for T94h, at e134308)

Revised from 2026-12-01T11:49:13Z, reading at e134308, T94g.1's close (PR #128), with `git show e134308:<path>`, one file at a time. Sections 2 to 9 above record the earlier drafts; this section records what changed, and it governs where they differ.

**Inputs, re-hashed before reading, each equal:** ruling 2 `c7704007…3d`; ruling 0 for T94o `47f88f1d…59c3`; worker ruling 2 for T94g.1 `e53e38b4…a97c`; ruling 1 for T94l `c9e0e9f3…6315`; and this drafter's four files as ruling 2 lists them (`db027412…e3a6`, `934a59ea…b442`, `84909b0f…db14`, `c13ee383…30fe`).

**What was read at e134308:** ADR-301 to ADR-310 in full; the run ledgers `docs/build/runs/T94c.md` to `T94g.1.md`, which address T94h only through their ADRs; the chain notes' sections T94c to T94g.1, which name `composedSweeper` as T94h's to run and the call-ordinal rule; `DEFERRALS.md`'s rows in scope with every dated note; the manifest's chain rows, `§ Plan extensions` and index rows; LEDGER's CURRENT STATE; and the code below.

**Re-confirmation.** A `git diff --stat 99fd78f e134308` over every cited file shows these unchanged, so their cited lines stand: `kernel`'s `engine.ts`, `methods.ts`, `approvals.ts`, `content.ts`, `streams.ts`, `runs.ts`, `definitions.ts` and `control.ts`; all of `ledger/src`; `deployment/src`; `authority`'s `identity.ts`, `operations.ts` and `secret.ts`; `effects/src/resume.ts`; `compose/src/resolve.ts`; `keystore/src/keystore.ts`; `sdk`'s `live.ts` and `roles.ts`; `contracts`' `engine/`, `sources/run.ts`, `bodies.ts` and `loop.ts`. Re-measured where they moved: `kernel.ts` (`KernelDeps.ledger` :342, `inputs` :371–372, `compaction` :387, the handle and entry points :408–418, `createRun` :1051–1057, `send` :2644–2647, the input's commitment :2648 and :2675, its first admission :2681–2690, `cancel` :2735–2744); `assembly.ts` (`ledgerOf` :55–82); `sources/compose.ts:232`; `schemas.ts:281–284`. `sources/approval.ts:161–178` and `kind-fields.json:71` are unchanged in place. New citations from the landed inserts: `startComposedRun` and `buildRun` (`composed-run.ts:245, :350`), the admission `createRun` wrap (:900–912), `runCalls`' wrap (`run-model.ts:115, :156–157`), `runAdmission` (`run-admission.ts:89`), `runContext` and `runApprovals` (`run-approvals.ts:54, :109`), `resumeComposedRun` with its gate (`composed-resume.ts:43–47, :54–58`) and `composedSweeper` (:144–176).

**The resume function's form, confirmed in the code.** `resumeComposedRun` is asynchronous and returns `Result<ComposedRun, …>`; it asks the gate and reopens the authority before any kernel call, and returns a refusal there typed, appending nothing (ADR-307 decision 1). `Kernel.resume` and `unpark` return a handle at once (`kernel.ts:416–418`). So deliverable 9's handler `kernel` is an adapter that returns a handle at once and makes a gate or reopen refusal that handle's exit, `resume_refused`, which `resumeHandlers` answers before any takeover (`runs.ts:150–153`). `composedSweeper` binds no `bound`, which deliverable 9's reading now cites.

**The letter map (point 2), applied:** T94l keeps content release and data governance without D-T50-4, which is T94m's, firm; the closes of REQ-DX-110 and D-T94-1 are T94o's, whatever T94h's plan check takes; REQ-DX-330 closes at T94k; T94j is the decider, `mint` and `revoke`, the reflection revocation, the approval flows and the egress ask; deliverable 4's conditional cut goes to T94m and the second conditional cut to T94n.

**Routing re-checked against the map.** Each T94l item is content release or data governance. D-T70-8's decider-path clause and D-T79-6's credential on the release are T94l's by landed notes (the coordinator's on D-T70-8 and on D-T79-6, 2026-11-30). D-T50-4 moves to T94m. **No routing is unsettled.**

**T94g.1's notes for this draft (point 3), applied:** every "T94 to T94g" range ends at T94g.1; T94g is named for the kernel's context plane and T94g.1 for the composition's; ADR-310 joins the landed ADRs beside ADR-309; the tests run over T94c's to T94g.1's bindings; "Depends on" adds T94g.1.

**The landed facts (point 4),** each stated where the draft touches it:
- ADR-301: `startComposedRun`, `runAdmission`'s `identity`, the stand-in (deliverables 1 and 2);
- ADR-302 and ADR-303: `runCalls`' wrap (deliverable 4), `runDecisions` (deliverable 6), D-T94d-2's reading 8 (Load);
- ADR-304 and ADR-305: the revisions' order (deliverable 4), the meter's conversation-scope key, against which the engine's key is store-scoped (deliverable 1), a refusal after the header suspending (deliverable 2), one run at a time (deliverable 2), `budget_unavailable` before T94m (deliverable 1's tests);
- ADR-306 to ADR-308: `resumeComposedRun`, `runContext`, `runApprovals`, `composedSweeper`, the recompiled plan (deliverables 3, 6, 7 and 9), and `recovery_unsupported` until T94n (deliverable 6);
- ADR-309: call ordinals (deliverable 1), `KernelDeps.compaction` and `ToolPlane.rejected` (Load);
- ADR-310: the versions, the records a composed run writes, no `instruction.discovered` before T94k, a denied call unanswered until T94j, D-T94g.1-1 (Load; deliverables 5, 7 and 8).
- D-T63-3's and D-T65-5's rows were read in full with every note; deliverable 12's notes now name only the clauses met here, and four proposed row notes are dropped because landed notes already say them (ledger lines § 6).

**D-T77-4's form, re-sized (point 5).** The optional `CreateRunOptions` member sizes `ledger` `signature-changed`, the pre-1.0 major 0.16.0 to 0.17.0, approved by ruling 2. `sdk`'s peer range `^0.16.0` (`package.json:46`) is the only range on `ledger` to follow, range-only; `budget` and `effects` take it as a `workspace:*` dev edge. `run-created@2` stays an additive `contracts` export, registered after `grantsBoundRevisionSources` (`schemas.ts:281–284`), a patch of `contracts` 0.35.3. The composition's admission `createRun` wrap adds the option, and the wraps inside it forward every argument.

**The size at e134308:**

| file or area | raw |
|---|---|
| `contracts`: `run-created@2`, its export and `kind-fields.json`; tests | ~50 + 15 |
| `ledger`: the `CreateRunOptions` member and `createRun`'s record ~25, the receipt journal ~100; tests ~110 | ~235 |
| `sdk`'s `ledger` peer range | 1 |
| `compose`: the definition digest, if that form is taken; test | ~10 + 20 |
| `sdk` `src/defaults/` | ~580 |
| `sdk` tests | ~690 |
| **total** | **~1,600 (about 1,350 to 1,950)** |

Against recent landings of 20 to 90% over their plan checks, the first conditional cut is deliverable 4, the durable receipt (about 370), to T94m. The centre sits at the about-1,600 threshold, so a second conditional cut is named: deliverable 6's recovery operations behind `runs/cancel` (about 150), to T94n, the shared overflow. The input port stays.

**The ADRs** start at ADR-311.

**The validator dry run.** A fresh `git archive e134308` copy, in a `mktemp -d` directory under this drafter's scratch directory, with `TMPDIR` and `--json` inside it, and deleted afterwards. The drafts applied: this contract; its chain row directly after T94g.1's row (line 194) and before row 96; the `## Plan extensions` line after T94g.1's, filled with a clock time, `two` rounds and the day in the review path; the PHASE LOG line after T94g.1's `done` line, filled with the day, base `e134308` and chain tip `stevenvitali/heniochos-spec1-t94g-1`; and the CURRENT STATE edit (`nextTicket: T94h` and `updatedAt` at the clock). The result was no violations and 57 warnings. Normalized and compared, 56 are exactly the coordinator's accepted lines (`BUILD/tools/accepted-warnings.txt`), with none absent, and the 57th is this insert's reqindex line. No `nextTicket` warning fired, and no other warning appeared.

**The lengths:**
- the PHASE LOG line: 1,638 bytes as written, and 1,663 filled with the day, `e134308`, `stevenvitali/heniochos-spec1-t94g-1` and `two`;
- D-T94-1's note, the one row note left: 1,499 bytes, holding no `|`.
