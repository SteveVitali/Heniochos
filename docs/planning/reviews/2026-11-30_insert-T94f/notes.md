# T94f drafter notes

Drafted by the T94f insert drafter (Claude Code, claude-opus-5-5, xhigh), started 2026-11-30T05:01Z. Every code citation is at 99fd78f, T94c's insert commit, where every package is as T94b's close (0d25cef) left it. Each was read with `git show`, `ls-tree` and `grep` from the main checkout. Nothing in the build worktree was read, and no git command ran in it.

## 1. Inputs

Each input was re-hashed before it was read, and every hash equalled START's:
- the START file, `e1e11b1e…00b5`;
- T94's plan check, `f4858ada…10b4`, and its run-ledger plan, `f991536d…6160`;
- T94's ruling 1, `a9ba588a…91d0`;
- T94c's rulings 0 and 1, `40fb80c1…63f8` and `a5ce26ee…d123`;
- T94d's ruling 0, `95089638…e59a91`, and T94e's ruling 0, `86864443…0498`;
- T94c's ledger lines and notes, `6d01c665…a539` and `b435ec0f…046c`;
- T94d's draft and ledger lines, `273302bf…6f63` and `4fe6c395…255c`;
- T94e's draft and ledger lines, `ca077227…7303` and `b12ce96c…7eb7dc`;
- T94b's ledger lines, `cc60e9d9…e1dd` (§ 7).

The coordinator's note of 2026-11-30 named a further ruling, re-hashed equal and read: the coordinator's ruling 1 for T94c's worker, `docs/planning/work/_coordinator/2026-11-30-T94c-worker-ruling-1.txt`, `100ed17e…f6dc`. Both of T94c's cuts went to T94d, so the real decision point and D-T87a-6's real-authority clause are T94d's. This contract cites the point by the name T94d's ADR gives, and builds D-T55-6's `current` and the resumed point on it.

## 2. The estimate, and why the scope needs a cut

START's scope is items 1 to 6. Re-read row by row (§ 4), it binds three planes of the composed run:
1. the resume plane: the takeover, its gate and fence, the resumed run's authority, and the resume clauses the earlier inserts routed here;
2. the decision contexts, which T94j's decider needs;
3. the approval plane: the ask's record, the waits, stages A to C, the mediator's deps, policy authoring and approvals at resume.

Raw estimates, formatted code with tests:

| plane | rows and items | raw |
|---|---|---|
| the resumed run's authority | the reopen (form (a)) and its tests | ~140 |
| decision contexts | D-T56-5's rest, D-T55-6's `current` | ~120 |
| the takeover | D-T78-4, D-T63-3's revalidator, D-T62-4's mediator, D-T87a-6, D-T89-5, D-T48-3, D-T90a-2, producers, lease, checkpoint | ~650 |
| the gate and the sweep | D-T84-5's gate | ~105 |
| the routed resume clauses | D-T69-5, D-T36-6, D-T77a-1, D-T59-5, revision 2 | ~255 |
| the fence case | D-T61-4 on real `sandbox-exec` | ~170 |
| strong verification | D-T89a-4 | ~210 |
| **kept by the proposed cut** | | **~1,650** |
| the approval flows | D-T55-6's rest, D-T57-5, D-T58-5, D-T62-4's rest, D-T63-3's `resumeApprovals`, D-T65-5's input port, waits and timer | ~650 |
| **whole** | | **~2,300 (about 2,000 to 2,700)** |

Against a read budget of about 1,750, the whole does not fit. Recent tickets ran 17–90% over their plan checks, and T94b 55%.

## 3. Choices, and the findings that shape the contract

1. **A resumed run has no `RunAuthority` (point 1).**
   - `RunAuthority` is built only inside `admit` (`authority/src/admit.ts:560–569`), which records version 1 through `deps.header` (:519–527). The kernel calls its admission seam only on a fresh run's start (`kernel/src/kernel.ts:760–777`), and `resumeRun` (:2620–2752) never does.
   - Yet T94d's point needs `view` and `bound` (`point.ts:66–69`). So does the revalidator, without which `recover` refuses (`revalidate.ts:81`; `effects/src/gate.ts:1586–1590`). Stages B and C need `authority: () => RunAuthority` (`continuation.ts:119`).
   - `grants.ts:5–6` says the table "is rebuilt from its ledger records after a crash", and REQ-RUN-400 (spec:1620) rebuilds a run only from the ledger. No export does it.
   - Re-admission (form (b)) gives new grant ids, since each id is `deps.ids()` (`grants.ts:216`). It also cannot re-apply a mid-run revocation without a second record (`admit.ts:529–531`).
   - So the contract offers form (a), a narrow additive `authority` reopen export, as the recommendation, in the pattern of T94c's and T94d's narrow `kernel` allowances. Form (b) is the limited fallback. Neither is assumed.
2. **The resumer's `effects` factory is the resume's writer hand-over.**
   - On a fresh run, T94c's assembly learns the writer through `opened` (`kernel/src/assembly.ts:28–29, :45–56`). On a resume, `ledgerOf` is not in the path: the resumer's `acquire` returns the writer (`ledger.ts:1525–1620`), and the kernel's `ctl.open` (`kernel.ts:2731`) is internal.
   - The only composition seam handed the taken-over writer is `ResumerDeps.effects({ writer, reader, lease })` (`effects/src/resume.ts:116–121`). So every seam T94c to T94e late-bind to the writer is rebound there, and the contract says so.
3. **The producers on a takeover are the composition's to order.** `attribute` takes the first producer of the kind's owning part (`ledger.ts:592–601`). `acquire` takes its list from its caller, the resumer's `producers` (:1567; `resume.ts:114`). T94c's precedence change lives in `ledgerOf`, which wraps `createRun` only. So the resumed writer gets the header's instance-first order only if the composition passes it. The contract asks the ADR for the order's source, with the stop rule if a `kernel` change would be needed.
4. **The revalidator needs the run's mediator.**
   - `createRevalidator` requires `approvals: ResumeApprovals` (`revalidate.ts:72–81, :93–113`), which is the mediator's `resume` slice (`mediator.ts:113`). Under D-T62-4, the run's writer reaches stage A only through the mediator.
   - So the mediator's construction stays here even with cut 1, and its flows and optional deps go with the approval plane.
5. **The approval plane's seam is clean.**
   - With no `KernelDeps.approvals`, the kernel denies an asked call (`kernel.ts:1830–1843`). With no `requirements`, an ask records nothing (`point.ts:72–73`). An unattended context makes the point deny rather than ask (`decide.ts:214, :223, :317–318`). So a composed run without the approval flows fails closed.
   - `ResumeBinding.approvals` is optional, and without it the kernel takes the resumer's own count (`kernel.ts:2698`).
   - Hence cut 1.
6. **The resumed placement.**
   - `Sandbox.attach` resumes a placement by its recorded reference (`sandbox.ts:591–607`), and the macOS backend reads the stored placement (`backend.ts:869–887`). So the workspace root is the same, and the materialise hook's `prior` serves the committed fact (`materialize.ts:246–253`; the key does not depend on the session, :111–117). That is D-T48-3's resumed-run clause.
   - But `attach` hands out the reference's holder generation (`sandbox.ts:607`), and the backend refuses any other (`stale_fence`, `backend.ts:427–435`). So a resumed run's commands are registered under the previous holder's generation, while a second takeover's fence stop names the resumed holder's (`gate.ts:1110`). The contract has the ADR record it for REC.2, and raises it as point 5.
7. **A fresh run's holder generation must match the lease.** Recovery's stop names `{ holder: t.previous.instance, generation: t.previousFence }` (`gate.ts:1110`). T94d's draft says only that the fence is "a fresh run's first holder generation". So the contract asks the ADR to re-confirm that it is the lease holder's instance and the writer's fence, and lets `sdk` fix it if not.
8. **No composition runs the start-up sweep yet.** `createSweeper` has no caller outside `ledger` and `effects/test/wait-cases.ts`. D-T84-5's gate is the sweep's, and REQ-PLAT-315 (spec:4683) places the sweep at the engine's start. So the contract composes the sweep over the gate and the composed resume, and leaves running it at the engine's start to T94h.
9. **The checkpoint case lives in the kernel's test support** (`packages/kernel/test/resume-support.ts:186–208`), not in its package. The contract has it loaded as T90's census loads the kernel's test module (ADR-287).
10. **D-T78-4's message projection refold** is D-T66-5's binding of the context projection into the message projection (ADR-260 decision 9). So it is T94g's, noted on D-T78-4.
11. **D-T63-3's recovery operations** are served "behind the Engine's run-control methods", and the engine's methods are T94h's (D-T79-8; ADR-261). So point 3 proposes that clause for T94h, over this ticket's point, revalidator and current context.
12. **D-T79-8's approval methods** ("lists and answers approvals through the real mediator") need a pending approval, which needs the ask path. Under cut 1 that is T94k's, after T94h. Point 2's second clause asks the coordinator to place them.
13. **T94j's decider takes its context as a call with no effect** (`EgressDeciderDeps.context`, `egress/src/client.ts:81`), while the kernel's provider takes the run and the effect (`kernel/src/wiring.ts:109`). The contract names the provider as T94j's seam, and asks the ADR to state its form for that call.
14. **D-T65-5 goes to T94k whole.** T94d's ledger note keeps the input port, the approval waits and the timer together for T94f. Its how-to-verify needs the waits ("suspends an asked run with stage A's real wait and resumes it through the real revalidator"). So all three move with cut 1, and the row's T94 half lands in two inserts, T94d and T94k.

## 4. The row-by-row binding table

Each row is re-read at 99fd78f. "Slice" is the proposed cut's.

| row | what it asks (short) | the seam | evidence at 99fd78f | slice |
|---|---|---|---|---|
| D-T78-4 | `ResumeBinding` over T41's resumer, recovery, usage and approvals; the plane's executor on `Permit.effects`; the checkpoint case; the projection's refold; a fresh run's lease after a recorded stop | `KernelDeps.resume` (`kernel.ts:358–359`); `ResumeBinding` (`resume.ts:72–86`); `ResumerDeps` (`effects/src/resume.ts:111–129`) | `kernel-resume.test.mjs:75–144` (T93b's stand-ins), :175 (the lease released by hand); `kernel.ts:2620–2752`, :2675–2680; `resume-support.ts:186–208` | T94f; approvals T94k; refold T94g (D-T66-5); executor T94d |
| D-T84-5 (gate) | the generation gate as the sweep's gate and before every resume | `ResumeGate.check`; `SweeperDeps.gate` | `retention.ts:377, :404`; `sweep.ts:49–57, :81`; no composer of `createSweeper` | T94f; `authorize` and `RestorePorts` T94h |
| D-T55-6 | `facts`, `requirements`, `current`; the point as the gate's `decide` with `drafts`; `guard` as the sandbox's authorizations; the ask's record | `DecisionPointDeps` (`point.ts:65–76`) | the row's 2026-11-18 and 2026-11-19 notes; T94c's worker ruling 1 | T94d (three bindings); T94f (`current`); T94k (`requirements`, the record, `approved` in B and C) |
| D-T56-5 | the selection; `hitl` to `longHitl`; `mediationContext`; `residualsOf` | `AuthorityDeps.hitl` (`admit.ts:107–108`); `DecisionInputs.context` (`wiring.ts:107–111`) | `presets.ts:348–399, :424, :479`; `waits.ts:365`; the selection in T94c (its ruling 1, point 2) | T94f (the rest) |
| D-T57-5 | stage A per run, the turn's `awaiting_decision`, the answer path, the engine's approvals API | `KernelDeps.approvals` (`kernel.ts:355`); `ApprovalWaits` (`control.ts:54–61`); `ApprovalStageDeps` (`stage.ts:115–131`) | the row's notes (T62, T63, T64a, T65) | T94k (cut 1); the engine API T94h (D-T79-8) |
| D-T58-5 | stages B and C; scope journal; dispatch with the ticket; `approved`; `hook(command)`; `standingTtlMs` | `ContinuationDeps` (`continuation.ts:110–128`); `scopeJournal` (`ledger/src/journal.ts:20`) | the row and its notes | T94k (cut 1) |
| D-T62-4 | the writer only to the mediator; `approver` to B and C; `issuance`; `identity`, `proposed`, `channel`, `uncertainty`, `enforcement`, `wake`; authoring | `ApprovalMediatorDeps` (`mediator.ts:72–87`); `PolicyAuthoringDeps` (`authoring.ts:51–65`) | the row and its notes | T94f (construction, `identity`, `proposed`, `channel`); T94k (the rest) |
| D-T63-3 | the revalidator per run as `EffectGateDeps.revalidator`; `resumeApprovals`; `repeatFence`; `unknownPolicy` into `onUnknown`; the recovery operations behind the engine | `RevalidatorDeps` (`revalidate.ts:72–81`); `gate.ts:156, :175`; `decide.ts:59, :355` | `operations.ts:106–114, :132–139` | T94f (revalidator, `repeatFence`, `onUnknown`); T94k (`resumeApprovals`); T94h (operations; point 3) |
| D-T65-5 | `InputPort`, `ApprovalWaits`, `OutputCheck`, `Timer`, the stop signal | `KernelDeps.inputs`, `approvals`, `output`, `timer` (`kernel.ts:351–355`) | `control.ts:29–66` | T94d (output, stop); T94k (input, waits, timer) |
| D-T48-3 (resume) | a resumed run serves the fact or recovers, never re-proposing under the key | `KernelDeps.materialize` over `MaterializeDeps.prior` | `materialize.ts:86–88, :111–117, :230–262`; `sandbox.ts:591–607`; `backend.ts:869–887` | T94f |
| D-T87a-6 (takeover) | `KERNEL_PRODUCERS` on a resumed run's takeover, with the writer | `ResumerDeps.producers` and `effects` | `kernel.ts:230–239`; `ledger.ts:1567`; `kernel/src/assembly.ts:36–58` | T94f |
| D-T89-5 (takeover) | a takeover's gate continues the record's counts | the resumed run's completion factory with `history` | the row's 2026-11-27 notes; ADR-285 | T94f |
| D-T90a-2 (resume) | `ResumeBinding.probes` from each placement's admission | `ResumeBinding.probes` (`resume.ts:80–85`) | `kernel.ts:2724–2729`; ADR-288 | T94f |
| D-T61-4 (read-back) | the fence's record read back by T39's `recover` on a real store | `EffectGateDeps.fence` (`gate.ts:173`) | `gate.ts:1098–1136`; `backend.ts:903`; `macos/fence.ts:1–19`; T94b's ledger lines § 7 | T94f (plan-check cut 3: T94k) |
| D-T89a-4 (T94 half) | `protection` from the two admissions; `capture` in the erasure scope with `custody` | `TestCommandDeps.protection`, `capture` (`test-command.ts:145–157`) | `protect.ts:30–45`; `verify-protected.test.mjs:1–13`; T94d's ledger lines § 8 | T94f (plan-check cut 2: T94k) |
| D-T69-5 (re-executed edit) | a re-executed edit reads the marker's pair and reports `alreadyApplied` | `RecoveryActions.execute` (`contracts/src/run/effects.ts:127–144`) | `tools/src/files.ts:7–8, :180`; T94d ruling 0, point 1 | T94f |
| D-T36-6 (takeover) | the stream's history read for a takeover | `LedgerJournalDeps.history` (`budget/src/journal.ts:203`) | T94e's ledger lines § 8 | T94f |
| D-T77a-1 (resume) | `ResumeBinding.usage` over `model`'s usage artifact | `ResumeBinding.usage` (`resume.ts:76–77`) | `resume.ts:96–138`; `model/src/records.ts:246–267` | T94f |
| D-T59-5 (restart) | the broker restarted on resume with `appended`, the gap recorded | the per-run connection (T94e's ADR) | `egress/src/client.ts:166–174, :305–312`; T94e's ledger lines § 8 | T94f |
| revision 2 on resume | whether a takeover states `secrets.bindings.bound` revision 2 again | the restart's `bind` | T94e's ledger lines § 8 | T94f |
| the resumed authority (new) | the resumed run's `RunAuthority` from its records | an `authority` export (form (a)) or `createAuthority` (form (b)) | § 3, item 1 | T94f (point 1) |
| T94c's producers on a takeover | the instance producers carried | `ResumerDeps.producers` | § 3, item 3 | T94f |
| the tools producer (T94d) | `{ part: "tools" }` carried on a takeover | `ResumerDeps.producers` | T94d's ledger lines § 8 | T94f |

## 5. The size by file (T94f, with cut 1 taken)

| file or area | raw |
|---|---|
| `authority`: the reopen export (form (a)), and its tests | ~70 + 70 |
| `sdk` `src/defaults/`: the resume function and the resumer's binding | ~150 |
| `sdk`: rebinding the late-bound seams at the gate factory | ~50 |
| `sdk`: the recovery action table | ~40 |
| `sdk`: the resumed placement | ~30 |
| `sdk`: the decision contexts, `hitl` and the residual | ~50 |
| `sdk`: the gate and the sweep | ~35 |
| `sdk`: the routed clauses (history ~20, usage ~15, the broker's restart ~25) | ~60 |
| `sdk`: the lease rule | ~10 |
| `sdk`: strong verification (the oracle's placement, `protection`, `capture`) | ~50 |
| `sdk`: re-exports | ~5 |
| `sdk` tests: <br>the resume over SQLite (evict, crash, complete, producers, code mismatch) ~150; <br>re-dispatch, revocation and the unfenced repeat ~70; <br>the served workspace ~40; probes ~25; the checkpoint case ~30; the lease ~20; <br>the contexts ~70; the gate and the sweep ~70; <br>the re-executed edit ~45; the journal's history ~35; usage ~40; the restart and gap ~55; revision 2 ~20; <br>the reopened authority through the composition ~30 | ~700 |
| `tooling/test/`: the fence case on real `sandbox-exec` | ~170 |
| `tooling/test/`: strong verification on real `sandbox-exec` (T89a's case was 406 + 217 lines with its harness; this one reuses T94d's harness) | ~160 |
| **total** | **~1,650 (about 1,400 to 1,950)** |

Cut 1, the approval flows, is about 650: `sdk` about 250 (the ask's record ~15, the waits ~40, the input port and timer ~30, stage A ~15, stages B and C ~70, the mediator's other deps ~20, authoring ~35, approvals at resume ~15) and tests about 400.

The plan-check cuts, in order: deliverable 7 (about 210 of the above, with its `sdk` share) and deliverable 6 (about 170), each to T94k. With both taken, T94f is about 1,270.

## 6. Points for the coordinator

1. **The resumed run's authority** (§ 3, item 1). Form (a): one narrow additive `authority` export that reopens a run's `RunAuthority` from its committed records and appends nothing, red first, sized by the gate, recorded against ADR-133 and ADR-186. Form (b): re-admission with the header seam answering the committed record, which holds only for a run with no later grant change and with its grant ids replayed. The drafter recommends (a). Without a ruling the worker stops (deliverable 11).
2. **Cut 1, at the insert:** deliverable 8, the approval flows (about 650), to a new insert T94k at row 95k, after T94j, with no re-lettering. T94f keeps about 1,650.
   - Its second clause: D-T79-8's approval methods and D-T79-6's credential on them need a pending approval. Either T94h shows them over an empty listing and T94k adds the answer case, or they move to T94k whole.
   - T94j's decider's `ask` case then also waits for T94k (ledger-lines § 8).
   - If the cut is not taken, deliverable 8 stays, and the whole is about 2,300 against about 1,750.
3. **D-T63-3's recovery operations to T94h,** which serves the engine's run-control methods (D-T79-8; ADR-261), over T94f's point, revalidator and current context.
4. **D-T78-4's message projection refold to T94g** (D-T66-5's binding; ADR-260 decision 9). It is already T94g's by D-T66-5, so this is a note only.
5. **The resumed commands' holder generation** (§ 3, item 6). It is a `sandbox` behaviour, not a binding this ticket can change. A second takeover of a resumed run may find no group under the generation it names. The contract has the ADR record it for REC.2, in the kind-D row deliverable 12 opens. The coordinator may prefer a kind-H row with an owner, since it bears on LV-02's two-writer injections (T103).
6. **The plan-check cuts' order:** deliverable 7 first, then deliverable 6, both to T94k.
7. **T96's note** (ledger-lines § 5.2). T96 names T94 only as "the `sdk` composition", but its AC5 and AC4 rest on this ticket's contexts and resume, so the drafter added a note. The coordinator may drop it.

## 7. Amendment notes

The grep was of every contract from row 96 on, at 99fd78f, for `T94`. It finds T95, T96, T97, T98, T99, T100, T103, T104 and T111. Each was read at its mentions:
- **T95:** deliverable 3's resume and unpark flows over T41's Resumer run over the composed resume. Note 5.1.
- **T96:** AC5's unattended approvals denied and AC4's resumable run resuming through the CLI. Note 5.2 (point 7).
- **T100:** D-T89a-4's T100 half, the fixture's protected entries (START). Note 5.3.
- **T103:** the LV-02 legs over the composed resume. Its note of 2026-11-29 already says the fence read-back "is T94f's ... by its own note". Note 5.4.
- **T97, T98, T99, T104 and T111** name nothing in this scope: S1 probes and the broker kit, the job manifest, the benchmarks, the broker route, and the re-export check.

Earlier contracts:
- **T94** names "T94f (resume and approvals, with D-T89a-4)" in its 2026-11-30 note. Under cut 1 it takes note 5.5.
- **T94c** names T94f for the input port, approvals and timer and D-T55-6's approval clauses. Under cut 1 it takes note 5.6.
- **T94d's contract** keeps D-T65-5's input port, approval waits and timer for T94f. Under cut 1 it takes note 5.7.
- **T94a, T94b and T94e** name T94f only for clauses this ticket keeps.

## 8. The validator dry run and the lengths

**The run.** It finished by 2026-11-30T05:53:07Z, with `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --json <inside>`. `TMPDIR` pointed inside the scratch copy, under my scratch directory, and the copy was deleted afterwards.

**The copy** is a `git archive 99fd78f` copy (row 95c is committed there), plus:
- stub rows 95d and 95e: T94d's and T94e's drafts as their files (hashes in § 1), with each one's ledger-lines block 1 chain row;
- this contract and its chain row, after them;
- this ledger's § 2 line, with its placeholders filled;
- § 3's PHASE LOG line, filled in the day form;
- § 4's CURRENT STATE edit.

**The result:** no violations, and 55 warnings. Those are the 51 lines of `accepted-warnings.txt`, plus four:
- `~ reqindex: ticket 095f_T94f__composed-run-resume-and-takeover.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, this insert's (ledger-lines § 7);
- the same warning for T94d's and T94e's stub files, theirs;
- `~ ledger: LEDGER nextTicket 'T94f' is not the lowest chain row that has not landed ('T94c'; …)`. This is an artefact of running at 99fd78f, where T94c to T94e have not landed. At T94e's close it does not fire, and it needs no accepted-warning line.

**The grammar.** `095f` was accepted with rows 95c, 95d and 95e present, and no filename or sequence violation was reported.

**An earlier run** on the first drafts gave the same set, plus one `clock` warning from a hand-set `updatedAt` later than the clock. The final run set `updatedAt` from `date -u`, and that warning is gone.

**The lengths,** by `wc -c` without the newline:
- the PHASE LOG line is 1,686 bytes as written, and 1,709 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94e` and `two`. Both are under 2,048;
- the `## Plan extensions` line is 3,388 bytes as written. T94c's and T94e's lines are of the same order, and no limit applies;
- D-T94-1's note (§ 6.1) is 1,083 bytes as written.

## 9. Revision 1 (the coordinator's rulings 0 and 1 for T94f)

Started 2026-11-30T06:35:21Z, still reading at 99fd78f. Sections 1 to 8 above are the first draft's record. Where this section corrects them, this section stands.

### 9.1 Inputs

Each was re-hashed before it was read, and each equalled the coordinator's message:
- ruling 0, `7828c0a7…39e5`;
- review 1, `6b965ac6…7e2f`;
- ruling 1, `c884ed05…02b1`.

### 9.2 What was applied

- **Ruling 0, point 1, with ruling 1, point 2: the strict reading of REQ-RUN-400.** Review 1's finding 1 text, which re-resolved policy inputs, was not taken (ruling 1, point 2). Deliverable 1 now records the grant set in an additive `authority.grants.bound` revision, and reopens from the ledger alone. Reading the code turned up six things beyond the ruling:
  - **The bound record holds digests only** (`boundBody`, `authority/src/admit.ts:263–305`; `grantsBoundBodyOf`, `contracts/src/sources/approval.ts:538–563`). Review 1 is right on this, and § 3, item 1 above was wrong to say form (a) could reopen from today's record.
  - **The view needs more than grants and forbids.** It also needs the bound floor (`BoundFloor`, `floor.ts:102–112`), whose protected roots come from the host's configuration, `unmatched`, and the operator layer. So the contract names those as members the record carries.
  - **The content form is blocked at the header.** The header group captures only the run's task (`ledger/src/header.ts:89–130`; `RunContent`, `contracts/src/run/content.ts:57–59`). So a content reference in the record needs a `ledger` change, plus an interface member on `RunContent`, which the gate sizes `signature-changed`, major.
  - **The inline form needs a bound.** It needs a C0 cap, so the derived bound fits `maxRecordBytes` 65,536 (`memory.ts:63`; `sqlite.ts:95`), as `secrets.bindings.bound`'s cap does (`kind-fields.json:89`). Today's v4 body already derives `maxBodyBytes` of about 6.8 × 10^15 (`generated/registry.ts:21`), bounded by counts only.
  - **The set's paths need structural positions** in T56a's form (`kind-fields.json:10`; ADR-207), or a real store refuses the header.
  - **The additive form keeps the v4@1 constant.** It is printed as a literal in `authority/api/index.api.json:11` and `contracts/api/authority.api.json:121`. So the revision is named by a new export, as T94d's and T94e's revisions are.
  - **Where the version check sits.** The pre-revision refusal comes before any takeover, beside deliverable 4's gate. The resumer's own `schema_version_unsupported` (`effects/src/resume.ts:557–562`) fires only on an event its decoder cannot read, and an @1 record decodes.
- **Ruling 0, points 2 and 3.** Every T94k is now T94j, apart from ruling 0's fallback. Deliverable 8 is a "Moved out" list.
  - D-T79-8's and D-T79-6's methods are split: T94h binds them over an empty listing, and T94j adds the answer case.
  - Both halves are in ledger-lines § 8, and each row has a dated note (§§ 6.8 and 6.9).
- **Ruling 0, point 4.** D-T63-3's recovery operations go to T94h, through the builder (§ 6.6).
- **Ruling 0, point 5.** D-T78-4's refold is a note for T94g's drafter only.
- **Ruling 0, point 6, with finding 2.** The taker's holder generation is in deliverable 3, with `sandbox`'s macOS `resume` change, its red-first tests in `sandbox`'s suite and `sdk`'s, the seam list, AC3 and AC13. It is dropped from the kind-D readings.
  - § 3, item 6 above was wrong that the generation is only a REC.2 reading. It was also wrong that re-placing is possible, since a new provider id moves the materialise key (`materialize.ts:111–117`).
- **Ruling 0, point 7, with finding 11.** The T96 note is dropped. T96 names T94 for no item in this scope.
- **Finding 3.** The mediator and the revalidator are built for every run by one builder (deliverable 2). The revalidator is a fresh run's gate's `revalidator` too (`gate.ts:1318–1348`).
- **Finding 4.** A fresh run's holder generation is read through `RunLedger.open()` (`ledger.ts:1722–1737`). It is given alike to the handle, `CodingToolsConfig.fence` and `TestCommandDeps.fence`.
- **Finding 5.** The rebind list gains:
  - the sandbox core's `authorizations` (`sandbox.ts:439–447`);
  - the materialise hook's `gate` and `context`;
  - the part sink, as the composition's on a resume (`wiring.ts:113–120`).

  The producers come from the one `sdk` function the start uses, so T94g's `{ part: "trust" }` carries over. The T94g note is corrected.
- **Finding 6.** `probe` and `compensation` are absent at C0, so recovery surfaces those effects. D-T63-3's compensation routing is marked for REC.2. D-T78-4's executor clause is named as T94d's.
- **Finding 7.** The lease is released only after a committed `ledger.run.suspended`, read from the run's head (`kernel.ts:2412–2428`).
- **Finding 8.** Each DEFERRALS note is its own block with no `|` character. The dry run pasted each into its row (§ 9.6).
- **Finding 9.** "T94f's point" now reads "T94d's decision point (over T94f's reopened authority on a resumed run)".
- **Ruling 1, point 3.** D-T65-5's input port goes to T94h. Its approval waits and timer go to T94j, and the timer keeps the host's default meanwhile (`kernel.ts:718`). D-T65-5 has a dated note (§ 6.7).
- **Ruling 1, point 4.** The contract is re-sized (§ 9.4), and both plan-check cuts are proposed now.
- **Ruling 1, point 5.** Ledger-lines § 8 is updated for T94g, T94h, T94i and T94j.

**Nothing in the rulings or the review was left unapplied.** Finding 1's text and finding 10's alternative were not taken, by ruling 1, points 2 and 3.

### 9.3 The binding table's changed slices

| row | slice now |
|---|---|
| D-T55-6 | T94d (three bindings); T94f (`current`); T94j (`requirements`, the record, `approved` in B and C) |
| D-T57-5, D-T58-5 | T94j, whole |
| D-T62-4 | T94f (the construction, for every run); T94j (the rest and authoring) |
| D-T63-3 | T94f (the revalidator for every run, `repeatFence`, `onUnknown`); T94j (`resumeApprovals`); T94h (the recovery operations); REC.2 (compensation routing) |
| D-T65-5 | T94d (output, stop); T94h (input port); T94j (waits, timer) |
| D-T79-8, D-T79-6 | T94h (methods and credential over an empty listing); T94j (the answer case) |
| D-T61-4 (read-back) | T94f (through the taken-over writer, over the real store); T94j (real `sandbox-exec`, if cut 2) |
| D-T89a-4 (T94 half) | T94j, if cut 1 |
| the resumed authority | T94f: the `contracts` revision, `admit`'s record, the reopen |
| the holder generation | T94f: `sandbox`'s macOS `resume`, and the `sdk` attach at the taker's generation |

### 9.4 The size by file, re-sized

| file or area | raw |
|---|---|
| `contracts`: the revision's source and its export ~45; `kind-fields.json` ~5; a bound test ~20 | ~70 |
| `authority`: `admit`'s record ~25; the reopen ~90; their tests ~100 | ~215 |
| `sandbox`: the macOS `resume` ~15, and its tests ~45 | ~60 |
| `sdk` `src/defaults/`: the resume function and binding ~140; rebinding ~55; action table ~35; the resumed placement at the taker's generation ~40; a fresh run's generation ~10; contexts ~45; the builder ~30; the gate and the sweep ~30; routed clauses ~55; the lease rule ~15; the pre-revision refusal ~10; re-exports ~5 | ~470 |
| `sdk` `src/defaults/`: strong verification (cut 1) | ~50 |
| `sdk` tests: the resume ~120; re-dispatch ~60; the workspace ~35; probes ~20; the checkpoint case ~30; the lease ~20; the taker's generation ~30; the read-back ~20; contexts ~70; the builder ~25; the gate and the sweep ~60; the reopen through the composition ~50; routed clauses ~170 | ~710 |
| `tooling/test/`: the fence case with its second takeover (cut 2) | ~230 |
| `tooling/test/`: strong verification (cut 1) | ~160 |
| **total with every deliverable** | **~1,965 (about 1,700 to 2,300)** |
| after cut 1 (−210) | ~1,755, at the budget, no headroom |
| **after cuts 1 and 2 (−440)** | **~1,525 (about 1,300 to 1,800)** |

Review 1's figure was about 1,890 with its re-resolution form. The ledger-only form adds the `contracts` revision and the bound (about 70) and `admit`'s record (about 25), and drops the re-resolution (about 60). The remaining difference is the itemised `sdk` tests.

**T94j's figure:**
- about 1,270 firm, with the D-T79-8 and D-T79-6 answer case;
- about 1,480 with cut 1;
- about 1,710 with both cuts;
- about 1,880 if T94e's two conditional cuts (about 170) also go to it, which is ruling 0's T94k fallback.

### 9.5 Points for the coordinator

1. **The cuts now.** The drafter proposes both plan-check cuts, at the insert, to T94j. After cut 1 alone, T94f sits at about 1,755, the read budget, against a history of 17–90% overruns. The cost is T94j at about 1,710 firm. The alternative is cut 1 now and cut 2 at the plan check, which leaves T94f at about 1,755 and T94j at about 1,480.
2. **The record's bound is the revision's real risk.** The inline form needs a C0 cap under which the derived bound fits one store record. The reference definitions' bound sets were not measured at drafting.
   - Those sets are `coding@1`'s grants (`presets.ts:58–`), the credential lists, the floor's protected roots, and the operator and user layers.
   - The content form needs a `ledger` change and a `RunContent` member sized major.
   - If no cap fits the reference agent's set, only a breaking form holds, and the worker's stop puts it to the operator (ruling 1, point 2).
3. **Every composed run's header moves to the revision.** So T94c's to T94e's tests that hold the @1 body move with it, which AC10 allows. `authority`'s `currentRevision` (`kinds.ts:96`) reads a non-current revision as not current. At C0 a run recorded at @1 is refused at resume, so no folded @1 record reaches current authority. The ADR records this.
4. **The registration order.** The revision registers after T94e's revision 2 of `secrets.bindings.bound`, and T94d's spill revision before it. `contracts` then moves three patches of 0.35 in T94d, T94e and T94f. The worker re-confirms `schemaSources`' order at T94e's close.

### 9.6 The validator dry run and the lengths

**The run.** It finished by 2026-11-30T06:45:42Z, with `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --json <inside>`. `TMPDIR` pointed inside a fresh `mktemp -d` copy under my scratch directory, and the copy was deleted afterwards.

**The copy** is `git archive 99fd78f`, plus:
- stub rows 95d and 95e: T94d's and T94e's drafts (hashes in § 1), with their block 1 chain rows;
- this revised contract and its chain row;
- the `## Plan extensions` line and the PHASE LOG line, each filled;
- the CURRENT STATE edit, with `updatedAt` from `date -u`;
- every DEFERRALS note of ledger-lines § 6 (6.1 to 6.11), pasted into its row with its placeholders filled. That paste is finding 8's check.

**The result:** no violations, and 55 warnings. Those are the 51 lines of `accepted-warnings.txt`, plus:
- this insert's `reqindex` line, as ledger-lines § 7 gives it;
- the same line for T94d's and T94e's stubs, which are theirs;
- `nextTicket 'T94f'` against `'T94c'`, an artefact of 99fd78f, where T94c has not landed.

No note split a DEFERRALS cell.

**The lengths,** by `wc -c` without the newline:
- the PHASE LOG line is 1,843 bytes as written, and 1,866 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94e` and `two`, under 2,048;
- the `## Plan extensions` line is 3,769 bytes as written;
- D-T94-1's note (§ 6.1) is about 1,700 bytes filled, and the other notes 388 to 927.

## 10. Revision 2 (the coordinator's ruling 2 for T94f)

Written by 2026-11-30T06:50:44Z, still reading at 99fd78f. The ruling, `docs/planning/work/_coordinator/2026-11-30-T94f-ruling-2.txt`, SHA256 `eeb23843…2d2a`, was re-hashed equal and read in full.

### 10.1 What was applied

- **Point 1: cut 1 is taken at the insert.** Strong verification (D-T89a-4's T94 half, about 210) moves to T94j.
  - Deliverable 7 and AC7 now read "Moved to T94j". Deliverable 8's T94j list names D-T89a-4. The Load list, the spec rows (REQ-KRN-628, -629), the bound-not-stamped ids and the ADR's items no longer carry it.
  - D-T89a-4 takes a dated note at the insert (ledger-lines § 6.10).
  - T94j's § 8 note gives D-T89a-4 firmly, with its evidence (`test-command.ts:154–156`, `protect.ts:42–45`, `verify-protected.test.mjs:1–13`), and the fence case as conditional.
  - T100's fixture note follows D-T89a-4 to T94j. The draft note is gone from this insert's § 5, and § 8 tells T94j's drafter to write it.
- **Point 1: cut 2 stays here.** The fence case on real `sandbox-exec`, with its second takeover (about 230), is deliverable 6. It is the first plan-check cut, to T94j.
  - If the plan check takes it, only its real-backend case, with both takeovers, and AC6 move. The `sandbox` change, its tests for the taker's generation, and the `sdk` suite's generation and read-back cases stay here (review 1, finding 12).
  - The T94e contract note and D-T61-4's insert note are dropped. If the cut is taken later, the coordinator writes those then.
- **Point 2: the record's bound.**
  - Deliverable 1 opens with the measurement. The reference agent's bound grant set, as encoded (its grants, the credential lists, the floor's protected roots and the operator layer), is measured red first, in its own commit, before the form is chosen.
  - The inline form is taken only if its body under a C0 cap fits one 65,536-byte store record with headroom.
  - The stop rule and AC1 say so. If the set does not fit, the worker stops and the coordinator rules, putting a breaking form to the operator.
- **Point 3: the header's move to @2.** Deliverable 1 now says so. T94c's to T94e's tests that hold @1 move with it, under AC10. The ADR records that `currentRevision` (`kinds.ts:96`) reads @1 as not current, and that a pre-revision run is refused at resume.
- **Point 4: the registration order.** Deliverable 1 says the revision's place after T94e's revision 2 is re-confirmed at T94e's close.

**Nothing in ruling 2 was left unapplied.**

### 10.2 The size by file, re-stated

| file or area | raw |
|---|---|
| `contracts`: the revision's source and its export ~45; `kind-fields.json` ~5; the measuring and bound tests ~20 | ~70 |
| `authority`: `admit`'s record ~25; the reopen ~90; their tests ~100 | ~215 |
| `sandbox`: the macOS `resume` ~15, and its tests ~45 | ~60 |
| `sdk` `src/defaults/` (§ 9.4's items, less strong verification) | ~470 |
| `sdk` tests (§ 9.4's items) | ~710 |
| `tooling/test/`: the fence case with its second takeover (the plan-check cut) | ~230 |
| **total** | **~1,755 (about 1,500 to 2,050)** |
| after the plan-check cut, if taken | ~1,525 |

**T94j's figure:**
- about 1,480 firm, with the D-T79-8 and D-T79-6 answer case and D-T89a-4;
- about 1,710 with the fence case too;
- about 1,880 with T94e's two conditional cuts as well, which is ruling 0's T94k fallback.

### 10.3 The validator dry run and the lengths

**The run.** It finished by 2026-11-30T06:57:35Z, as in § 9.6, on a fresh `mktemp -d` copy of `git archive 99fd78f` under my scratch directory, deleted afterwards. The copy held:
- stub rows 95d and 95e;
- this contract, byte-equal to the final file;
- its chain row and the filled plan, PHASE LOG and CURRENT STATE lines;
- ledger-lines §§ 6.1 to 6.10, each pasted into its DEFERRALS row's note-bearing cell.

**The result:** no violations, and 55 warnings: the 51 accepted lines, plus this insert's `reqindex` line (ledger-lines § 7), T94d's and T94e's stub `reqindex` lines, and the `nextTicket 'T94f'` against `'T94c'` artefact of 99fd78f. No note split a cell.

**The lengths,** by `wc -c` without the newline:
- the PHASE LOG line is 1,804 bytes as written, and 1,827 filled, under 2,048;
- the `## Plan extensions` line is 3,812 bytes as written;
- D-T94-1's note is about 1,750 filled, and the other notes 388 to 927.

## 11. Revision 3 (the coordinator's ruling 3 for T94f, at c533fba)

Written from 2026-11-30T21:42Z, reading at c533fba (T94e's close), with `git show c533fba:<path>` and `git diff 99fd78f c533fba`.

### 11.1 Inputs

Each was re-hashed equal before it was read:
- ruling 3, `5e23eec8…0cedc`;
- T94e's worker ruling 1, `95935dd4…4ce6`;
- T94e's review 2, `146e8857…6364`; T94d's review 2, `7247f4c7…c2a8`; T94g's review 1, `e96962c4…7b0b`;
- T94h's ledger lines, `934a59ea…a442`;
- ruling 0 for T94h `8729dbf5…7e8a`, for T94i `2c2f92db…27da`, and for T94m `6b660430…16e2f`; and ruling 1 for T94l, `c9e0e9f3…d315`.

At c533fba I read:
- ADR-300 to ADR-305;
- `docs/build/runs/T94c.md`, `T94d.md` and `T94e.md`;
- T94d's and T94e's committed contracts, and T94c's notes;
- DEFERRALS, with every scope row's change since 99fd78f;
- the landed `sdk` modules (`composed-run.ts`, `run-*.ts`) and `sdk/test/composed-support.ts`.

Versions at c533fba: `contracts` 0.35.2, `effects` 0.5.3, `egress` 0.4.0, `sdk` 0.4.0, `kernel` 0.9.0, `sandbox` 0.7.0, `authority` 0.8.1, `ledger` 0.16.0, `budget` 0.4.0, `verify` 0.4.1, `model` 0.5.0, `tools` 0.4.1.

**A host-safety slip, reported.** At about 2026-11-30T21:39Z, one of my commands redirected a `git show` to `/tmp/null` instead of `/dev/null`. That created `/tmp/null`, 113,651 bytes of `packages/kernel/src/kernel.ts`'s text at c533fba, with no secret. I removed it at once; the next command confirmed it gone. It broke START's rule that nothing is written to `/tmp`. No other file was written outside my three files and my scratch directory.

### 11.2 What was applied, by point

- **Point 1: the reading point.** Every code citation was re-confirmed at c533fba (§ 11.3). Every "by the name T94c's, T94d's or T94e's ADR gives" is replaced by the landed name and its ADR decision:
  - `startComposedRun`, `planStore`, `placementHandle`, `producersOf` with `ledgerOf`'s precedence, `runAdmission`, `runRecorder` and `materializeHook` (ADR-301);
  - `composedToolPlane`, `runCodingTools`, `runCalls`, and the `ComposedRunSeams.decisions` and `validationContext` stand-ins (ADR-302);
  - `runDecisions` and `sdk-composed-macos.test.mjs` (ADR-303);
  - `settleWithSpill` and the order (ADR-304);
  - `accountingSink`'s `start`, `runBudget`, `connectRunBroker`, `RunBroker.handle` and `.client`, and the `createRun` wrap (ADR-305).

  The names that differ from what the draft assumed are points for the coordinator (§ 11.5).
- **Point 2: the writer's hand-over.** This is deliverable 3's new "writer's hand-over".
  - **Where it runs:** in the composition's resumer port, on T41's `resumed` answer, whose `ResumeOutcome` carries `writer`, `lease`, `gate` and `views` (`effects/src/resume.ts:223–237`). The kernel awaits the port before its loop (`kernel.ts:2652–2656`), so no `kernel` change is needed.
  - **What it rebinds:** each of `opened`'s seams and the `createRun` wrap's broker reconnection with `appended`, the repeated `load`, `bind` and `mint`, the route, the lazy handle and client, the client's `append` and `content`, and the account.
  - **The resume's path to `RunAuthority`:** `runAdmission`'s `authority()` and `authorized()` answer the reopened authority, with no header promise.
  - **The tests:** the minted base on the first model call, and the early-read throw.
- **Point 3: the journal's takeover.** Each item has a deliverable, an AC and a test:
  - the history and the sink's `start` (deliverable 5, AC5);
  - `ResumeBinding.usage` (deliverable 5, AC5);
  - D-T36-6's history (deliverable 5);
  - the broker's restart (deliverables 3 and 5, AC3 and AC5).

  The D-T36-6, D-T77a-1 and D-T59-5 rows at c533fba each name T94f for exactly these: D-T36-6 "The takeover's history is T94f's", D-T77a-1 "`ResumeBinding.usage` is T94f's", and D-T59-5 "The restart on resume with `appended` … stays T94f's".
- **Point 4: what else T94e left.** Each is in scope with a test:
  - D-T61-4's fence record: deliverable 3's read-back over the real store, and deliverable 6 on the real backend;
  - D-T69-5's re-executed edit and the durable spill handle: deliverable 5, whose test spills, resumes and spills again (`out:1`, then `out:2`);
  - the resume projections: deliverable 3's port passes `TRANSCRIPT` and `HANDLE_TABLE` as `ResumeOptions.projections`. The kernel's `ResumeRequest` has no such member (`kernel/src/resume.ts:38–43`), so the port adds them.
- **Also left here, found at c533fba:** **D-T94c-1** (owner T94f; T94d's contract :96 and :241). Its held attempt and clock and history mutants on a taken-over composed run are in deliverable 3 and AC3. And **ADR-301 decision 2's durable plan store**, which is a point (§ 11.5).
- **Point 5: the landed facts.**
  - **(a) Model calls.** The resume cases make model calls only through T94e's scripted exchanges under the run's route base (`composed-support.ts:61, :276–284`; ADR-305 decision 12), never across the broker, so none needs T94m's lease gate.
  - **(b) A refusal after the header.** A run suspended this way has its header and grant set but no broker record and no route. Its resume repeats the admission steps at the hand-over with `appended` 0. If the same refusal recurs, the hand-over refuses: the lease is released and the run stays open, its takeover recorded. This is recorded as a point, not designed around (§ 11.5, point 5).
- **Point 6: the routing.** The contract and the ledger lines carry the letter map:
  - the closes at T94n (contract Goal, deliverable 12, Out of scope and the requirement-index paragraph; ledger lines § 6.1);
  - the trust producer at T94k;
  - D-T84-5's restore ports at T94l;
  - T94j's fallback as T94n, not T94k;
  - the lease gate at T94m, and the decider, `mint` and `revoke` at T94j;
  - "T94d's revision" corrected: T94d's is `effects.effect.dispatched` revision 2, and the spill revision is T94e's `effects.effect.settled` revision 2;
  - T94e's moved items on restart as T94n's.
- **Point 7: the plan-check cut goes to T94n,** in the contract, ledger lines §§ 2, 3, 5.2, 5.3, 6.1 and 6.11, and the T94n note.
- **Point 8: the size** is in § 11.6.
- **Ledger lines.** Now drafted at c533fba, with the base and chain tip filled in.
  - T94d's committed contract already routes everything correctly (:241), so its note is dropped.
  - D-T65-5's and D-T55-6's notes now cite T94d's landed notes beside the rulings.
  - D-T79-8's and D-T79-6's notes name T94l's clauses (ruling 0 for T94h).
  - The § 8 notes cover T94g to T94n.

**Nothing in ruling 3 was left unapplied.** It asked for points, not designs, on the landed differences, and those are in § 11.5.

### 11.3 Citations that moved, 99fd78f to c533fba

- **`kernel/src/kernel.ts`** (+1 after :87, +2 after :348):
  - `KERNEL_PRODUCERS` :230–239 → :231–240; `REQUIRED_SEAMS` :241 → :242;
  - `decisions` :335 → :336; `timer` :351 → :354; `inputs` :353 → :356; `approvals` :355 → :358; `resume` :358–359 → :362;
  - the timer's default :718 → :721; admission :760–777 → :763–780; `guardOf` :1068–1074 → :1071–1077; the boundary lease :1290–1298 → :1294–1301;
  - `awaited` :1830–1843 → :1833–1846; `reenter` :2176–2215 → :2179–2218; `close` :2406–2430 → :2409–2433;
  - `send` and `cancel` :2487–2490, :2581–2587 → :2490–2493, :2584–2590;
  - `resumeRun` :2620–2752 → :2623–2755: the resumer :2649–2653 → :2652–2656, the lease :2669–2680 → :2672–2683, the unknown refusal :2682 → :2685, the approvals :2698 → :2701, the pending wait :2711 → :2714, the probes :2724–2729 → :2727–2732, `ctl.open` :2731 → :2734.
- **`kernel/src/assembly.ts`:** `ledgerOf` :36–58 → :36–65, with its precedence at :46–53.
- **`effects/src/gate.ts`** (+7 after :81, +1 after :815, +4 after :862):
  - `onUnknown` :156 → :163; `EffectGateDeps` :164–180 → :169–187;
  - the fence's stop :1098–1136 → :1110–1148, `previous` :1110 → :1122, the read-back :1127–1135 → :1139–1147, `stop_evidence_unrecorded` :1133 → :1145;
  - a new attempt's revalidator :1318–1348 → :1330–1360; compensation :1390 → :1402;
  - `recover` :1562 → :1574, `revalidator_missing` :1586–1590 → :1598–1602, the takeover check :1594 → :1606.
- **`sandbox/src/sandbox.ts`** (+2 after :143, +4 after :503): `Sandbox` :150–168 → :152–170; `fence` :162 → :164; `lazyHandle` :367 → :369, its `resume` :391 → :393; the guard :439–447 → :441–449; `attach` :591–607 → :597–613.
- **`sandbox/src/materialize.ts`:** `MaterializeDeps` :73–89 → :75–91; `materializationKey` :111–117 → :113–119; `rematerialize` :230–235 → :253–258; the served fact :246–253 → :269–276.
- **`egress/src/client.ts`:** `EgressDeciderDeps` :79–88 → :82–91, `context` :81 → :84; the decider's ask :131–133 → :134–136; `appended` :167 → :170; `restarts` :174 → :221; the gap :305–312 → :351–361.
- **`contracts/src/schemas.ts`:** `schemaSources` :204–224 → :215–279.
- **`tooling/registry/kind-fields.json`:** `secrets.bindings.bound` :89 → :91.
- **Unchanged and re-confirmed:** `macos/backend.ts` (:427–435, :499–504, :557–562, :869–887 and :903; only :106's version line moved), `kernel/src/resume.ts`, `kernel/src/wiring.ts`, `effects/src/resume.ts`, every `ledger`, `authority`, `budget`, `verify`, `tools` and `model` citation, `kind-fields.json:10`, `registry.ts:21`, and the tooling harnesses.
- **New citations** (the landed `sdk` and harness lines) are in the contract's § Load.

### 11.4 The validator dry run and the lengths

**The run.** One run, in the foreground, finished by 2026-11-30T21:53:13Z, with 11 GiB free.
- **The copy.** A fresh `mktemp -d` copy of `git archive c533fba` under my scratch directory, deleted afterwards, with `TMPDIR` and `--json` inside it. No stub rows were needed, since rows 95c to 95e are committed there. Into it went:
  - this contract;
  - its chain row after row 95e;
  - the filled `## Plan extensions` line after T94e's;
  - the filled PHASE LOG line after T94e's `done` line;
  - the CURRENT STATE edit, with `updatedAt` from `date -u`;
  - ledger-lines §§ 6.1 to 6.11, each pasted into its DEFERRALS row's note-bearing cell.
- **The result:** no violations, and 54 warnings: the 53 lines of `accepted-warnings.txt`, plus this insert's `reqindex` line exactly as ledger-lines § 7 gives it. There is no `nextTicket` warning, and no note split a cell.

**The lengths,** by `wc -c` without the newline:
- the PHASE LOG line is 1,822 bytes as written, and 1,823 filled with a day date and `three`, under 2,048;
- D-T94-1's note (§ 6.1) is 1,962 bytes filled, and the other notes 384 to 927.

### 11.5 Points for the coordinator

1. **The cut now** (§ 11.6).
2. **The fresh run's generation is a caller input.** `ComposedRunRequest.placement.fence` (`composed-run.ts:99–101`; the tests' constant `{ holder: "holder-t94c", generation: 1 }`, `composed-support.ts:57`) names no lease holder.
   - Recovery's stop names the lease's holder and the writer's fence (`gate.ts:1122`), and the registry filters on both (`macos/fence.ts:183–189`). So today no takeover's stop reaches a composed run's commands.
   - Deliverable 3 resolves the run's generation from the ledger, and the run's command handle stamps it on every request.
   - Removing the request member sizes `sdk` `signature-changed`; keeping it ignored leaves a dead input. The drafter recommends removing it in the same pre-1.0 `sdk` move deliverable 2 makes.
3. **The plan store.** ADR-301 decision 2 names a durable plan store "which a resume reads" as T94f's. The resume recompiles and re-binds the definition in its own process, so it reads none. The drafter recommends recording that reading rather than adding a store. A store would be about 60 lines.
4. **The hand-over's seam.** It is the composition's resumer port, which the kernel awaits (`kernel.ts:2652–2656`), so there is no `kernel` change. The only other awaited hook after the takeover with the writer is `ResumeBinding.approvals` (`kernel.ts:2701`), which is T94j's.
5. **A run suspended by a refusal after its header** (ADR-305 decision 10; D-T94e-1, reading 5).
   - Its resume repeats the admission steps at the hand-over.
   - If the refusal recurs, the hand-over refuses: the lease is released, and the run stays open with its takeover recorded. A further resume does the same.
   - Whether it should end instead is REC.2's, beside D-T94e-1. A terminal needs the kernel, as ADR-305's Consequences say.
6. **T94n's load** (§ 11.6).

### 11.6 The size by file, at c533fba

| file or area | raw |
|---|---|
| `contracts`: the revision's source and its export ~45; `kind-fields.json` ~5; the measuring and bound tests ~20 | ~70 |
| `authority`: `admit`'s record ~25; the reopen ~90; their tests ~100 | ~215 |
| `sandbox`: the macOS `resume` ~15, and its tests ~45 | ~60 |
| `sdk` `src/defaults/`: the resume function, the port and its projections ~170; the builder out of `startOver` ~70; the hand-over ~95; the action table ~35; the placement and the run's generation ~60; the contexts and replaced seams ~50; the builder ~30; the gate and the sweep ~30; the resume clauses ~45; the lease rule ~15; the pre-revision refusal ~10 | ~610 |
| `sdk` tests: the resume ~120; the hand-over ~40; re-dispatch ~60; the workspace ~35; probes ~20; checkpoint ~30; lease ~20; generation ~40; read-back ~20; D-T94c-1 ~70; contexts ~70; builder ~25; gate and sweep ~60; reopen ~50; the resume clauses with the spill refold ~200 | ~860 |
| `tooling/test/`: the fence case with its second takeover (the cut proposed now) | ~230 |
| **total with everything** | **~2,045 (about 1,750 to 2,450)** |
| **after the cut proposed now** | **~1,815 (about 1,550 to 2,150), about 4% over** |
| after the leaf plan-check cut (D-T94c-1 and the re-executed edit, ~115) | ~1,700 |

**What ruling 3 added** to § 10.2's 1,755:
- the hand-over: about 95 `sdk` and 40 tests;
- the port and the projections: about 30 and 30;
- the builder's refactor: about 70;
- the run's generation in the handle: about 20 net and 10 net;
- D-T94c-1: about 70;
- the spill refold: about 15.

That is about 380 in all, less about 90 already counted. Then 230 leaves with the cut.

**T94n's load,** derived from the rulings I read:
- about 950 firm (ruling 0 for T94m);
- plus T94e's moved items: worker ruling 1 for T94e, about 210, and ruling 3 for T94e, about 170 by T94e's drafter's figures. That makes about 1,330;
- about 1,560 with the fence case, and about 1,675 with the leaf cut too.

T94j stays about 1,480 firm (ruling 2).

## 12. Revision 4 (the coordinator's ruling 4 for T94f, at c533fba)

Written from 2026-11-30T22:00:37Z, reading at c533fba through `git show` and `git grep` only.

### 12.1 Inputs

Each was re-hashed equal before it was read or edited:
- ruling 4, `afa8da4c…a6ba`;
- my three files, at the hashes ruling 4 names (contract `b1980fa3…e7db`, ledger lines `01726ff2…9b48`, notes `0388b980…dd72`). The saved return, `drafter-return-4.md`, hashed `34bc90f6…3ca3`, as ruling 4 gives it;
- `accepted-warnings.txt`, `86b2bf45…6b70`, 53 lines, read only to compare the dry run's warnings.

At c533fba I read:
- T94e's contract, deliverables 8 and 9 with AC8 and AC9, for the "Moved to T94n" form;
- every reader of `ComposedRunRequest.placement.fence`: `sdk`'s `src/index.ts`, `composed-run.ts` :91–114, :318–330, :362–376, :406–420 and :490–503, `run-parts.ts:100–128` and `run-tools.ts:150–176`;
- the tests and the harness: `composed-support.ts` (:57, :181–184, :226–233, :354, :386–396, :586–614), `composed-tools.test.ts:84–110`, `composed-admission.test.ts:285–297`, `program.ts:150–156` and `sdk-composed-macos.test.mjs:1–31`. I also grepped `packages/sdk/README.md` for `fence`, with no hit;
- the code check at resume:
  - `kernel.ts` :728–746, :2606–2616 and :2640–2672;
  - `kernel/src/assembly.ts:70–80`;
  - `effects/src/resume.ts` :314–322, :380–396, :540–575 and :576–630;
  - `tooling/test/kernel-resume.test.mjs:170–206`;
- ADR-305 decision 10, and D-T94e-1's row;
- `tooling/test/kind-fields.test.mjs:308–332`, and the opening lines of `sandbox/test/macos/fence.test.ts` and `support.ts`;
- the fence mentions in T94b's, T94c's and T94d's contracts.

### 12.2 What was applied, by point

1. **Point 1: the fence case to T94n now, and the worker's plan-check cut.**
   - **The contract's text.** Deliverable 6 and AC6 now read "Moved to T94n", with their text kept, in the form of T94e's deliverables 8 and 9.
   - **`sandbox`'s tests** of the taker's generation stay in deliverable 3, citing ruling 2, point 1.
   - **The contract's other sections:**
     - deliverable 8 lists the move and the conditional plan-check cut;
     - deliverable 11 no longer adds deliverable 6;
     - deliverable 10 states that this ticket has no `tooling/test/` case on the real backend;
     - in deliverable 12, D-T61-4 moves from the flip list to the noted rows, naming T94n;
     - Out of scope, the letter map, the consumers in Notes, AC8 and AC12 (the ADR names T94n) all follow;
     - AC13 drops the real-backend case times.
   - **The plan-check cut** is named in Notes, "Size": the leaf cases D-T94c-1 and D-T69-5's re-executed edit, about 115, to T94n. Deliverable 12 states that each row's note then names T94n.
   - **The ledger lines:**
     - every conditional form is gone (§§ 2, 3, 5.2, 6.1 and 6.11, and the header);
     - the `<cut ruling>` and `<cut SHA256>` placeholders now carry ruling 4's path and SHA256;
     - § 8's T94n note names ruling 4, the contract's kept text and the coordinator's carry into T94n's review round 2.
2. **Point 2: `ComposedRunRequest.placement.fence` removed.** Deliverable 3 names every landed case it touches:
   - **In `src`,** the member (`composed-run.ts:99–101`) is public only through `ComposedRunRequest` (`index.ts:66`). Its four readers are `placementHandle` (:323, `run-parts.ts:102–124`), the validator's early binding (:372), `runCodingTools` (:411–414, `run-tools.ts:157–175`) and the test command at `opened` (:499). None of those readers is exported.
   - **In the tests,** only `requestOf`'s placement (`composed-support.ts:392`) changes. Every composed test and `runScripted` build their requests through it, and T94d's real-backend harness imports `runScripted`, so the harness takes no edit. The constant at :57 stays for the two direct `codingTools` fixtures.

   The seam list sizes the removal at about 5 `src` and 5 test lines, with `sdk` going from 0.4.0 to 0.5.0. AC3, AC12, AC13, ledger lines §§ 1 to 3, and T94c's note (§ 5.4) record it.
3. **Point 3: the plan check.** A landed check already refuses a changed plan before the takeover, so the contract cites it instead of adding one:
   - **The check:**
     - the kernel's code identity carries `def.plan.planDigest` (`kernel.ts:739–744`), and every resumer request carries that identity (:2652);
     - T41's admit step reads the recorded digest from `compose.plan.bound` (`effects/src/resume.ts:319–320`), and `checkCode` compares the two (:384–393);
     - on a mismatch it refuses `resume_code_mismatch` (:564–569), and returns before `acquire` unless `onRefusal` is `close` (:617–623). The kernel never passes `onRefusal`;
     - T93b's case holds it over the real store, with the head unchanged (`kernel-resume.test.mjs:187–202`).
   - **The condition** the composition then meets: it builds the resumed kernel over the recompiled binding, and its port passes the request on with no `onRefusal`.
   - **What the contract adds around it:**
     - the composed test now asserts the head unchanged and no lease taken;
     - a mutant that passes `onRefusal: "close"` fails the test;
     - a stop case covers the digest not reaching the check;
     - the ADR records the reading against ADR-301 decision 2, and the REC.2 row takes it.
   - **The assembly's check.** The ruling's note that the kernel makes no resume check holds for the assembly's own check (`assembly.ts:76`). The check at resume is T41's, which the kernel's request feeds.
4. **Point 4: the hand-over's seam.** It is stated in deliverable 3's resumer paragraph and in AC12's planned decisions, with `kernel.ts:2652–2656`, under the `kernel` stop rule.
5. **Point 5: a run suspended after its header.**
   - **The reading.** Deliverable 3's "A refused hand-over" now states the accepted reading:
     - the resume repeats ADR-305 decision 9's steps at the hand-over;
     - if one refuses again, the port releases the lease and answers the kernel with that refusal, so the kernel's exit is `resume_refused`;
     - the run stays open, with its takeover recorded.
   - **The test** uses ADR-305 decision 10's refusal, a grant that binds no route (`secret_unbound`). It is listed with its mutant, a refused hand-over that keeps the lease.
   - **The record.** The REC.2 row names D-T94e-1's reading 5 beside this one, and AC3 and AC12 carry the reading. D-T94e-1 itself takes no note: I read "beside" as a reading in T94f's REC.2 row that names it (§ 12.6).
6. **Point 6: the disclosure.**
   - This revision wrote only my three files, plus `fill.py` and the validator copy under `scratchpad/T94f-draft/`.
   - Every redirect target was a path inside that copy, written out and checked before the command ran.
   - Nothing was written to `/tmp` or to the scratchpad root.
7. **Point 7: the size** is in § 12.5.
8. **Point 8:** this section.

**Two corrections found while applying the ruling:**
- **`schema_version_unsupported`** is at `effects/src/resume.ts:558–563`, not :557–562. Line 557 is `history_unavailable`. § Load now cites both refusals at :558–569.
- **`kind-fields.test.mjs`'s case for `authority.grants.bound`** (:310–332) checks the structural positions against the v4@1 body only. With deliverable 6 gone, deliverable 11's list now allows that case to take the revision. It is the only `tooling/test/` change left, about 10 lines, and AC10 says so.

### 12.3 Citations added at c533fba

- **`kernel.ts`:** the code identity (:739–744), `declined` and its `resume_refused` exit (:2612–2615), and the resumer request carrying `code` (:2652).
- **`effects/src/resume.ts`:**
  - `ResumeOptions.onRefusal` (:151);
  - the recorded plan digest (:319–320);
  - `checkCode` (:384–393);
  - the two refusals (:558–569);
  - the return before the takeover (:617–623).
- **`kernel/src/assembly.ts:76`**, and `kernel-resume.test.mjs:187–202`.
- **`sdk`:**
  - `src/index.ts:66`;
  - `composed-run.ts` :372, :411–414 and :499;
  - `composed-support.ts` :181–184, :226–233, :354, :392 and :586–611;
  - `composed-tools.test.ts:89, :107`.
- **The sandbox and tooling tests:** `kind-fields.test.mjs:310–332`, and `sandbox/test/macos/support.ts` with `fence.test.ts`, as the pattern for `sandbox`'s new cases.

### 12.4 The validator dry run and the lengths

**The run.** One run, in the foreground, finished at 2026-11-30T22:09:24Z.
- **Free disk:** 8.36 GiB before the copy, and 8.08 GiB with it.
- **The copy.** A fresh `mktemp -d "<scratch>/T94f-draft/X.XXXXXX"` copy of `git archive c533fba` (about 275 MB), built as in § 11.4 by `fill.py`, with `TMPDIR` and `--json` inside it. It was deleted after.
- **Disk after.** Free space read 5.75 GiB just after the deletion, so it is still falling from elsewhere. Nothing of mine remains but `fill.py`, which goes with the scratch directory.
- **The result:** no violations, and 54 warnings: the 53 accepted lines, plus T94f's `reqindex` line exactly as ledger-lines § 7 gives it. The diff against the sorted accepted list was that one line.
- **After the run,** I added one § Load bullet to the contract, citing `kind-fields.test.mjs:310–332`. It touches no structure the validator reads, and with free disk below 8 GiB, I did not run the validator again.

**The lengths,** by byte count without the newline:
- the PHASE LOG line is 1,879 bytes as written, and 1,880 filled with a day date and `three`, under 2,048;
- D-T94-1's note (§ 6.1) is 1,953 bytes filled, D-T61-4's (§ 6.11) 603, and the others 384 to 927;
- no note holds a `|`.

### 12.5 The size by file, after ruling 4

| file or area | raw |
|---|---|
| `contracts`: the revision's source and its export ~45; `kind-fields.json` ~5; the measuring and bound tests ~20 | ~70 |
| `authority`: `admit`'s record ~25; the reopen ~90; their tests ~100 | ~215 |
| `sandbox`: the macOS `resume` ~15, and its tests ~45 | ~60 |
| `sdk` `src/defaults/`: § 11.6's ~610, plus the request's fence removed ~5 (point 2) | ~615 |
| `sdk` tests: § 11.6's ~860, plus `requestOf`'s placement ~5 (point 2), the changed definition's head, lease and `onRefusal` mutant ~10 (point 3), and the recurring refusal at the hand-over ~35 (point 5) | ~910 |
| `tooling/test/`: `kind-fields.test.mjs`'s case for the revision, if it needs one ~10 (the fence case, ~230, went to T94n) | ~10 |
| **total** | **~1,880 (about 1,600 to 2,150), about 7% over the read budget of ~1,750** |
| after the worker's plan-check cut (D-T94c-1 ~70 and the re-executed edit ~45) | ~1,765, about 1% over |

Ruling 4 expected about 1,815 after the cut. Points 2, 3 and 5 add about 55 to that, and the `kind-fields` allowance about 10.

**T94n's load:**
- about 1,560 with the fence case, firm by ruling 4;
- about 1,675 if the leaf cases follow.

### 12.6 Points for the coordinator

1. **D-T94e-1.** I recorded point 5's reading in T94f's REC.2 row, naming D-T94e-1's reading 5, and gave D-T94e-1 itself no note. If you want a dated note on D-T94e-1 at T94f's close, deliverable 12 gains one noted row. The PHASE LOG's "seventeen rows" would then read "eighteen rows".
2. **The size** is about 1,880, still about 7% over the read budget even after ruling 4's cut. With the leaf cut it is about 1,765. The worker's plan check rules on it.
