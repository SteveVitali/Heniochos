# T78a — drafter's notes

Everything here was read at 98b73ea (T77a's close) with `git -C /Users/stevenvitali/Heniochos-heniochos-spec1 show 98b73ea:<path>`, `ls-tree` or `grep`. The spec read is SHA256 `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`, the manifest's Identity pin. Line numbers are at that commit.

## 1. Placement and the validator

- **The id and the file.** The id is `T78a` and the file is `079a_T78a__resume-unpark-methods-and-store-kill.md`. Both match the validator's grammar (`check-build-memory.sh` lines 379–380): `ID_RE` takes `T78a` as `[A-Z]+[0-9]*[A-Z]*[a-z]?`, and the slug is `[a-z0-9-]+`. The id is unique, and `Depends on: T78` points backward. The sequence key is `079` for both files, and the depends check (lines 500–530) refuses only a dependency with a greater sequence.
- **A dry run.** I rebuilt `docs/build`, `docs/tickets`, `docs/adr` and the spec at 98b73ea in my scratch directory, and ran the validator in tree mode on two trees:
  - **The baseline.** `--now 2026-11-25T11:45:00Z` gave 0 violations and 17 warnings. These are exactly the 17 lines of `accepted-warnings.txt`.
  - **With every draft applied.** I used stand-in stamps for `<date>`. The drafts were the contract, the chain row after row 79, the Plan extensions line, the T78 and T79 notes and the PHASE LOG line. `--now 2026-11-25T12:00:00Z` gave 0 violations and 21 warnings. The only new lines are the four `reqindex` warnings in § 2.

  The scratch tree is deleted.

## 2. The requirement-index form: form A

- **The ids and their current owners.** All four are indexed to T78 (`00_MANIFEST.md` lines 492, 1317, 2045 and 2098). REQ-POS-206 is indexed with role `a-ac`, and the other three with `impl`.
- **The proposal.** Form A, as T64a and T76a used. The index stays as it is. T78a's `## Requirement IDs` section lists the four ids. T78's contract stays as it is, apart from its appended note. The four `reqindex` warnings fall on T78a's file.
- **Why not re-own them in the index:**
  - The index is generated from the frozen `req-index.csv` (manifest line 480; T77a's rows came from `extensions.json`).
  - The validator refuses an id indexed twice (line 1200). So REQ-KRN-131 and REQ-ARCH-101, which both tickets stamp as parts, cannot have two owners.
  - Moving REQ-POS-206 and REQ-POS-405 alone would put two warnings on T78's own file instead. Its `## Requirement IDs` section still lists them, and that file is only appended to.
- **Which id AC1's tooling clause serves.** It is REQ-ARCH-101. The evidence:
  - T78's AC1 cites REQ-KRN-131, REQ-POS-706 and REQ-ARCH-101.
  - The only clause of AC1 about durable state is the restart clause with the static check. Deliverable 1's matching clause, "Harness-plane parts keeping no durable state …", is the REQ-ARCH-101 clause.
  - REQ-ARCH-101's row (spec line 1153) says "Harness-plane parts keep no durable state of their own", and §9's opening says the same (line 2590).
  - T78 keeps the restart clause and stamps the row as a part. T78a takes the static check.
- **The warning lines.** They are in `accepted-warnings.txt`'s format, in the order the validator prints them (`sort -u`, line 1215). They are also in `ledger-lines.md` § 6:

```
~ reqindex: ticket 079a_T78a__resume-unpark-methods-and-store-kill.md stamps REQ-ARCH-101 but the manifest index assigns it to 'T78'
~ reqindex: ticket 079a_T78a__resume-unpark-methods-and-store-kill.md stamps REQ-KRN-131 but the manifest index assigns it to 'T78'
~ reqindex: ticket 079a_T78a__resume-unpark-methods-and-store-kill.md stamps REQ-POS-206 but the manifest index assigns it to 'T78'
~ reqindex: ticket 079a_T78a__resume-unpark-methods-and-store-kill.md stamps REQ-POS-405 but the manifest index assigns it to 'T78'
```

- **The `reqcov` check.** Every requirement id the contract cites is in the spec: REQ-ARCH-101, REQ-DX-204, REQ-KRN-131, REQ-POS-206, REQ-POS-405 and REQ-RUN-406. Its `## Requirement IDs` section holds only the four ids.

## 3. Later contracts, DEFERRALS and markers

- **Needs a note: T79** (`080_T79__engine-c0-methods.md`).
  - It depends on T78 (line 5), loads "T78 (resume and unpark)" (line 26), and puts "`runs.resume` and `runs.unpark`: T78" out of scope (line 41).
  - ADR-256's Consequences make T79 the ticket that binds the C0 handlers into `createEngine`'s `methods`.
  - The drafted note adds the dependency, redirects both citations, and has T79's handler set include T78a's two handlers unchanged. This follows T76a's precedent ("T84, which names T76 as the source of the summariser, now also depends on T76a").
- **Checked, and no note needed:**
  - **T83.** Lines 5, 25 and 40 cite T78 for "the kernel's driver stops and resume", which T78 keeps.
  - **T84.** Line 39 cites "the kernel's resume path: T78", which T78 keeps.
  - **T90.** Line 40 is an ownership pointer, "durability and the engine: T51, T64, T65, T77, T78, T79". T90 depends on T79, which comes after T78a, and T78's note redirects a reader. An optional one-line note is the coordinator's choice; I did not draft one.
  - **T95.** Line 41 names T79, not T78, for "the Engine methods themselves", and T79's note redirects. Its AC3 relies on T41's unpark repeat and park refusal, which do not move.
  - **T103.** It names INJ-02i and REQ-POS-405 among its conditions and rows (lines 26 and 28), but no source ticket.
  - **T94, T101, T121, GATE-G1, GATE-G2, every HUMAN row and the tail** (CAP.1–3, GATE-ACCEPT, REC.1–3, DOC.1–4). None mentions T78, `runs.resume`, `runs.unpark`, REQ-POS-206 or REQ-POS-405 (`git grep` at 98b73ea).
- **DEFERRALS.**
  - **Rows that name T78.** Eight rows do: D-T43-9, D-T46-7, D-T57-5, D-T58-5, D-T62-4, D-T63-3, D-T67-3 and D-T77a-1. Each names T78's kernel resume, or the fold or reconciliation at resume, which T78 keeps. So none needs a coordinator note for this split. D-T43-9's note is T78's under its ruling.
  - **Other rows.** None names the engine methods, REQ-POS-206 or REQ-POS-405. D-T41-2 already carries INJ-02i for T41's rows, and D-T24-2 and D-T25-1 are unchanged.
  - **D-T77-4** gets a dated note from T78a's worker at close (contract AC6), not from the coordinator now (§ 6, point c).

## 4. The budget: 400, read at up to 1.75 times

- **The plan check's figure** is about 350 raw: AC6 180 (80 source, 100 tests), AC5 100 (tests), and the tooling check about 70.
- **What the contract adds,** up to about 100 more that the plan check may not have counted:
  - AC2's INJ-02i sequence through the engine, about 40;
  - the declared-code and `not_parked` cases with the refusal mapping, about 30;
  - the check's seeded violations, about 20;
  - AC3's settings read and second writer, about 10.
- **The totals.** About 350 to 450 raw, or about 490 to 630 with the 40% margin. That is against 400 read at 1.75 times (700), and the proceed line, 1.2 times the read figure (840).
- **Precedent.**
  - T75a: 720–800 raw against 750.
  - T77a: 725 against 800.
  - T76a: 920–1,060 against 850, whose read figure equalled the margin estimate's top.
  - Recent tickets landed over their read figures: T75a about 1,818 against 1,312, T77 about 2,707 against 2,170, and T77a about 1,600 against 1,400. A budget at the top of the raw estimate leaves the 1.75 reading room for that.

## 5. Findings that shaped the contract

- **The registry already declares both methods.** They are at `registry.ts:191–206`, with action `run.control`, errors `engine/not_found` and `engine/conflict`, and `rpc-only` routes (ADR-256 decision 11). Their params and the `mutation()` result are at `sources/engine.ts:190–197`. So T78a binds handlers through `EngineDeps.methods` (`engine.ts:67–74`) and changes no registry, artifact or transcript.
- **A handler's refusal becomes `refused-before-mutation`.** It carries the handler's `Refusal` (`engine.ts:229–282`), whose `code` pattern admits every `RESUME_REFUSALS` value and `not_parked`. A typed refusal needs no schema change.
- **Two bodies cannot carry a method's input.**
  - `ledger.run.resumed@1` (`bodies.ts:130–143`) has no member for an operation id.
  - `ledger.run.unparked@1` (`run.ts:555–561`) is `{ by, operation }`, with no reason.

  REQ-DX-204 says the engine records `operationId` on the event the operation produces. The contract keeps the seam: the ADR says where each is kept at C0 and marks it for REC.2, and D-T77-4 gets a note. This follows ADR-256 decision 6, which routed the run submission's header field to T94 rather than move `contracts`.
- **T41's unpark** returns a recorded repeat with `repeated: true` and appends nothing. It refuses a run that is not parked with `not_parked` (`effects/src/resume.ts:907–913`).
- **The kernel cannot import `effects`.** Its graph row's deps are `contracts;budget;context;tools`. So the handler tests use T78's resumer stand-in, and the real resumer and the engine first meet at T94 (chain notes, T41).
- **`runs/cancel` is T79's** (T79 deliverable 5, REQ-DX-202's set). So AC2 closes the run by what T78 leaves, and the ADR says which.
- **The fault hook is `SqliteStoreDeps.fault`** (`sqlite.ts:102–107`). It is called before each blob and record (:743, :776) inside the group's `BEGIN IMMEDIATE` (:686). ADR-116's "Fsync per batch" bullet says the row itself is T78's, which is now T78a's re-confirmation.
- **The Harness rows are clean today.** No `Harness` row of `package-graph.csv` lists a store package. Of the landed Harness packages (context, tools, instructions and kernel), only `instructions/src/files.ts:8–11` imports `node:fs`, for reads. That makes it the check's boundary case, so the contract has the ADR state how `open` is treated.

## 6. Points the coordinator must decide

- **a. Deliverable 4's last clause.** "The store's append durability, partial-write truncation and one exclusive writer per run asserted against T24" is not named in ruling 1's lists. I read it as AC5's deliverable (REQ-POS-206), so it moves with AC5. Both T78's note and the contract say so.
- **b. REQ-POS-405's park clause.** T78's AC2, which T78 keeps, evidences it, but T78a stamps the row. The contract has T78a's PR record it as met at fixture layer by T78's AC2, and T78's note says the same.
- **c. The operation and the reason.** A resume's `operationId` and an unpark's `reason` have no member on `ledger.run.resumed@1` or `ledger.run.unparked@1`. The contract keeps them out of every body: the ADR places them for REC.2, and D-T77-4 gets a dated note. If you want REQ-DX-204's "recorded on the event" met at C0 for `runs/resume`, that is a `contracts` change outside this insert.
- **d. The legs of the split rows.** REQ-KRN-131's and REQ-ARCH-101's LV-02 legs stay on T78's leg-closure row, with a dated note from T78a, and are not duplicated in a T78a row. T78's worker is already running and told not to edit its contract. If its START does not already say this, relay it: its leg row must name those two rows.
- **e. Optional notes on T90 and T95.** I judged them not needed (§ 3) and did not draft them.

## Revision 1 (2026-11-25T12:07:19Z)

These changes answer review 1 (`review-1.md`, SHA256 `1dd09734beb9987af8414c6d218c48144115c537a14ba072827ae0ea539225f8`) and ruling 0 for T78a (`2026-11-25-T78a-ruling-0.txt`, SHA256 `550f487804ae4123713325c53e764c7abefcc128265db8bc26276d3eb7eaac12`). The coordinator accepted all twelve findings. I re-checked each advisory's evidence at 98b73ea, and every one holds, so each is applied as worded.

1. **[blocking] Applied as worded.** AC6's D-T77-4 bullet now adds both values to T94's `contracts` move, as ruling 0 c says. For consistency I also extended the Plan extensions line's D-T77-4 clause (ledger-lines § 2) with "that adds both to T94's `contracts` move (T78a ruling 0, point c)".
2. **[blocking] Applied as worded.** Notes' REQ-POS-405 entry maps its five parts to landed evidence read from the tree T78 leaves, and deliverable 6's PR clause adds ", and its other parts as Notes maps them". REQ-POS-405's row (spec:3067) does name five parts.
3. **[blocking] Applied as worded.** "deliverable 4's last clause, " is now in deliverable 6's list, in the Plan extensions line and in the PHASE LOG line. The PHASE LOG line is 1,609 bytes as drafted, and 1,620 with stand-in stamps and review text in the dry run. Both are at most 2 KiB.
4. **[advisory] Applied as worded.** The evidence holds. `adoption-graph.test.mjs:126–130` seeds `hosting-codex` on `ledger-postgres`, and :131–148 seeds every non-composition row on `ledger`, which includes the twelve Harness rows other than `kernel`. Both cases assert exact lists with `toEqual`.
5. **[advisory] Applied as worded**, in deliverable 4 and AC4. The calls are kernel `wiring.ts:246`, a wrapper's `writeFile` that calls `inner.writeFile` at :247, and tools `files.ts:199` (`ctx.exec.writeFile`). I also added both files to § Load's code list.
6. **[advisory] Applied as worded.** ADR-214 is in § Load's ADRs, and the list rule is in deliverable 4. `whole-tree.mjs` holds the rule at :1–5, the list at :21 and the AdoptionGraph tree case at :209–216, and `TEST_TIMEOUT_MS` is 120,000 (`tooling/bin/turbo.mjs:93`). I added the file to § Load's code list.
7. **[advisory] Applied as worded** to AC7's mapping. The evidence holds: `resume.ts:651–695` appends `ledger.run.parked` from the guard, after the takeover's `ledger.run.resumed`. For consistency, deliverable 1's receipts bullet says the same thing.
8. **[advisory] Applied as worded** to deliverable 1. `engine.ts:249–255` returns a handler's refusal as a result, and `coded` (:111–112) is used only at :298 (reads) and :346 (authority). For consistency, AC7's mapping line now reads "the refusal codes `not_found` and `conflict` (deliverable 1)", in place of "the registry's declared codes".
9. **[advisory] Applied as worded.** D-T63-3 is in § Load's boundary rows, and AC7 has the one-path item. The evidence holds: `DEFERRALS.md:313` has T94 serve `createRecoveryOperations` behind the Engine's run-control methods, unpark to the resumer's `unpark`. `authority/src/operations.ts` documents it at :16 and maps `unpark` to `runs.unpark` at :62. I added that file to § Load's code list.
10. **[advisory] Applied as worded**, after AC2's progress-fact sentence. The source is `leg-amendments-r1.csv:19` ("no hidden effect retry").
11. **[advisory] Applied as worded**: two hints under the stdout hint. The fault hook is `(point: number) => void` (`sqlite.ts:104`). `localHost`'s probe is at :154–160, and `multiprocess.test.ts:283–286` awaits `holder.exited` before `acquire`.
12. **[advisory] Applied as worded**, in § Load and Notes' anchors. At 98b73ea, U2:189 is the comment line, :190 is `runs.resume` and :191 is `runs.unpark`.

**Also corrected:** this file's § 3 pointed to "§ 5, point c"; it is § 6, point c.

**Dry run, repeated.** I rebuilt `docs/build`, `docs/tickets`, `docs/adr` and the spec at 98b73ea in my scratch directory, and ran the validator with `--now 2026-11-25T12:30:00Z`.
- The baseline gave 0 violations and 17 warnings.
- With the revised contract, chain row, Plan extensions line, T78 and T79 notes and PHASE LOG line applied, it gave 0 violations and 21 warnings.
- The four new lines are byte-identical to ledger-lines § 6, in the same order.

The scratch directory is deleted.

## Revision 2 (2026-11-25T12:31:09Z)

These changes answer review 2 (`review-2.md`, SHA256 `fa59d34de38877d4c35e5f5ecafc4005cef9c6f90979fef91b1fa89d86ac8fda`), which was run against T78's landed tip. The fixed commit is now 4c97c94, T78's close. I read it only with `git show`, `ls-tree` and `grep` at 4c97c94.

Between 98b73ea and 4c97c94, of the files the contract cites, only `packages/kernel/src/kernel.ts`, `packages/kernel/src/wiring.ts` and `DEFERRALS.md` changed (blob ids compared with `ls-tree`). The coordinator accepted all nine findings, and every advisory's evidence holds at 4c97c94.

1. **[blocking] Applied as worded**, in deliverable 1's typed-refusals bullet, an AC1 bullet and AC7's mapping. The evidence holds:
   - `kernel.ts:2338–2351` refuses after the first replay, before the resumer.
   - `kernel.ts:2387–2414` refuses `unresolved_effects`, a refold error and `run_unknown` after the takeover.
   - `run_unknown` arises in both places.

   For consistency, AC7's `run_unknown` line now reads "from the kernel's first replay".
2. **[blocking] Applied as worded, in the coordinator's form.** Deliverable 1's receipts have the answer-point sentence, and I added "The engine never waits for the run's exit", citing `kernel.ts:333–350` and `engine.ts:388–398`. AC1 has the held-response bullet. AC7 has when each handler answers, how it waits and who holds the handle.
3. **[blocking] Applied.** Deliverable 2 now says `ResumePort` has no `cancel` and closes the run by the kernel's own close or `KernelRunHandle.cancel` (`kernel.ts:347`, :2462). The second place the reviewer named, AC7's "how AC2's run is closed" item, never had the old phrase, so I wrote both means into it.
   - The evidence holds: `packages/kernel/src/resume.ts:63–70` is `{ resume, unpark }`.
   - `cancel` is at :2462 in `handleOf`, inherited through `KernelRunHandle extends RunHandle` at :347.
4. **[blocking] Applied.**
   - (a) § Load's kernel.ts line now cites `KernelExit` :333–344, `Kernel.resume`, `unpark` and `replay` :355–359 and :2493–2501, and `resumeRun` :2325, with the refusal ranges and `KernelRunHandle`. I also added `src/resume.ts:63–70` (`ResumePort`) and `engine.ts:388–398` (the lock).
   - (b) "T78's ADR" is now ADR-260 decision 2 at every site, and ADR-260 is in § Load's ADRs. The stand-in is `standInResumer` (`resume-support.ts:28–32`), and T78's leg row is D-T78-1. I also added D-T78-4 (T94 binds the kernel's resume seam, and names T78a's wrap) to the boundary rows.
   - (c) `wiring.ts:257–258` in both places.
   - (d) Notes' REQ-POS-405 entry cites `pr/T78.md:39–59` and `runs/T78.md:129–149`, with the boot-sweep and counter sentence.
   - (e) Rulings 2 and 3 for T78 and ruling 0 for T78a are in § Load, each with its full SHA256. Deliverable 6 and AC7 now cite "rulings 1 and 2 for T78", with ruling 2's file and SHA256.
   - (f) The opening now says "at 4c97c94, T78's close", and § Load's code heading and Notes' anchors were re-pinned. Also, since T78 has closed, I put the contract's statements about T78 in the past tense ("exported", "stamped", "did not", "landed"), and dropped "against the tree T78 leaves".
5. **[blocking] Applied.** The PHASE LOG line ends "chainTip → stevenvitali/heniochos-spec1-t78 (unchanged) · next → T78a". ledger-lines § 3a gives the CURRENT STATE change, `nextTicket: T78a` and `updatedAt: <date>`, with every other key unchanged (LEDGER.md:19 and :37 at 4c97c94).
   - **I also changed the line's base from 98b73ea to 4c97c94.** The contract's lines are now at 4c97c94. T77a's insert line, written when T77 had landed, used T77's close as its base (5650226, "docs(build): close T77"). If the coordinator prefers T78's base (98b73ea), that is a one-token change and the size is the same.
6. **[advisory] Applied as worded**, and the whole T78 note is now in the past tense. It cites rulings 1 and 2 with both files and SHA256s. It names `Kernel.resume`, `Kernel.unpark` and `Kernel.replay` and `resume_refused { code: "closed" }` (ADR-260 decision 2). It writes "D-T78-1 keeps …". The Plan extensions line reads "(ADR-260 decision 2)" and "(T78 ruling 1, 2026-11-25, as ruling 2 clarifies)". T78's PR body (pr/T78.md, "Requirement ids") confirms the two part stamps the note describes.
7. **[advisory] Applied.**
   - The evidence holds. `writer.child.mjs:47–51` passes `host: localHost()` in `lease` mode, and `write` mode (:69–72) passes none.
   - The settings come from `sqlite.ts:118–126`, written into `runs` at :753–772.
   - `durabilityOf` is at :170–184, and `settings()` at :131.
   - The hint is added. Deliverable 3 and AC3 now say the settings are the child's, from the run's first group. I took the optional assertion: AC3 also checks `durabilityOf(…).durableCommit` on the reopened store's `settings()`.
8. **[advisory] Applied as worded** in deliverable 4. At 4c97c94 `packages/` has `context`, `tools`, `instructions` and `kernel` among the 13 `Harness` rows, and no other.
9. **[advisory] Applied: the estimate is re-stated.** It is about 430 to 530 raw, or about 600 to 740 with the margin. That is against 400 read at 1.75 times (700), and under the proceed line of about 840, so it does not pass it. The budget is unchanged at 400.

**Dry run, repeated.**
- **The copy.** I rebuilt `docs/build`, `docs/tickets`, `docs/adr` and the spec at 4c97c94 in my scratch directory, one file at a time with `git show 4c97c94:<path>`, with TMPDIR and `--json` inside the copy. That is the same content `git archive` would give, and it stays within the read rule.
- **The baseline.** `--now 2026-11-25T13:00:00Z` gave 0 violations and 17 warnings.
- **With every draft applied.** I applied the contract, the chain row, the Plan extensions line, the T78 and T79 notes, the CURRENT STATE change and the PHASE LOG line. The run gave 0 violations and 21 warnings, and no `nextTicket` warning.
- **The new lines.** They are exactly the four reqindex lines, byte-identical to ledger-lines § 6 and in the same order.
- **The PHASE LOG line** is 1,580 bytes as drafted, and 1,591 with the stand-in stamps.
- The scratch directory is deleted.

## Revision 3 (2026-11-25T12:53:40Z)

These changes answer review 3 (`review-3.md`, SHA256 `a45666fa2977e439a21c31ded69de223dc76992d6ae2a3f42b402ed5e995f937`; I ran `shasum -a 256` on the saved file). The fixed commit is 4c97c94, and I re-checked each finding's evidence there.

1. **[blocking] Applied as worded.** Deliverable 1's last receipts bullet now says a committed `ledger.run.resumed` alone does not settle a resume's receipt, and the ADR states the point that does. AC1 has the park-receipt case. AC7 now says "how a resume's answer tells a new park from a continued run". The evidence holds: `effects/src/resume.ts:624–631` takes the takeover (`acquire`) before the recovery whose guard appends `ledger.run.parked`, and the stand-in does the same.
2. **[advisory] Applied as worded** to AC7's mapping. The evidence holds:
   - `kernel.ts:2365–2366` maps the resumer's repeat to `unparked { repeated: true }`;
   - the stand-in returns it at `resume-support.ts:78–81`;
   - `engine.ts:273–280` returns `receipt_unrecorded` when the journal fails, so a retry reaches the handler with no receipt.
3. **[advisory] Applied as worded** in deliverable 1's typed-refusals bullet. `kernel.ts:2349` is the first replay's `run_unknown`.
4. **[advisory] Applied as worded** to Notes' size bullet. The reviewer's overrun check holds: T78 landed at about 1,855 against about 1,430 estimated (`pr/T78.md:171–178`). The budget stays 400.
5. **[advisory; the coordinator's]** I added ledger-lines § 5a: a dated coordinator note to append at the end of `docs/build/runs/T78.md`, with the literal `<date>` in the form `date -u +%FT%TZ`. The evidence holds:
   - `runs/T78.md:45` lists REQ-POS-206 and REQ-POS-405 as "(stamped)";
   - `runs/T78.md:234` lists the stamped ids, and :233 the moved items;
   - `pr/T78.md:33–35` is the PR's requirement list.
- **T90:40's pointer** has no note, as before (§ 3).

**Dry run, repeated, with history mode.**
- **The copy.** I rebuilt `docs/build`, `docs/tickets`, `docs/adr` and the spec at 4c97c94 in my scratch directory with `git show 4c97c94:<path>`, and committed that copy as the base of a new scratch git repository. That repository is not the worktree, and its hooks were disabled.
- **The baseline.** Tree mode with `--now 2026-11-25T13:30:00Z` gave 0 violations and 17 warnings, both before and after the scratch `git init`.
- **The drafts.** I applied the whole insert with stand-in stamps: the contract, the chain row, the Plan extensions line, the CURRENT STATE change, the PHASE LOG line, the T78 and T79 notes, and the runs/T78.md note. Then I staged it.
- **Tree mode** gave 0 violations and 21 warnings, and no `nextTicket` warning. The four new lines are byte-identical to ledger-lines § 6, in order.
- **History mode** (`check-build-memory.sh <copy> --staged`) gave 0 violations and 0 warnings: "4 record date(s), 360 changed protected line(s) judged". The appended runs/T78.md note and every other protected change pass.
- **The PHASE LOG line** is 1,580 bytes as drafted, and 1,591 with stamps.
- The scratch directory and repository are deleted.

## Revision 4 (2026-11-25T13:12:13Z)

These changes answer review 4 (`review-4.md`, SHA256 `d6dae15b48774afeeee9ed5f688271592867ce46fe736b30584130bfc4219b92`). They follow the coordinator's direction that the contract states required outcomes and leaves the mechanism to the worker's ADR. The fixed commit is 4c97c94, and every fact below was re-checked there.

1. **Deliverable 1.**
   - **Removed:** the old "Typed refusals" text ("the handler tells it apart by the run's head having moved past `expectedHead`") and the answer-point example ("the first record committed after the takeover's group or the exit"). The old receipt bullets are folded into the classes.
   - **"The outcome classes"** gives each kernel exit or refusal one class, and the answer never depends on when the handler reads. The classes are:
     - success with a continued run, whose receipt names `ledger.run.resumed`;
     - success with a new park, whose receipt names `ledger.run.parked`;
     - an unpark, whose receipt names `ledger.run.unparked`;
     - `refused-before-mutation`, for `held`, `not_parked`, `closed`, the first replay's refusals, and `run_unknown` as `not_found` (with a stale `expectedHead`'s `conflict`);
     - a refusal or resumer error after the takeover, never `refused-before-mutation`, whose answer names the takeover;
     - a `suspended` exit;
     - a kernel `unparked { repeated: true }` exit.
   - **"The constraints"** says the handler answers once its class is settled, never waiting for the run's exit. The ADR states the mechanism, who holds the handle, and why it holds on T41's real procedure as well as the stand-in, and marks the mapping for re-confirmation on T94.
   - **One addition of mine:** a stale `expectedHead`'s `conflict` is in the `refused-before-mutation` class, since the unchanged "Before any mutation" bullet already places it there.
2. **Notes.** A new "Facts the class mechanism must survive" bullet holds review 4's evidence as facts, not a design. Each was re-checked at 4c97c94:
   - the gate records `sandbox.fence.applied` between the takeover and the guard's park: `effects/src/gate.ts:1613–1617` fences compute before `request.guard`, and `sandbox/src/macos/fence.ts:13–15` records it;
   - `held` comes from `acquire`'s refusal (`effects/src/resume.ts:590–592`) while another holder drives;
   - `run_unknown` and a divergence arise on both sides (`kernel.ts:2346–2349`, :2407, :2414);
   - the `suspended` exits are at `kernel.ts:2340`, :2359 and :2411;
   - `events(after)` reads committed events only (`kernel.ts:2470–2471`; `contracts/src/run/seams.ts:67–75`);
   - a resumer error after its takeover returns through `kernel.ts:2361–2363` from `effects/src/resume.ts:694–705`;
   - the mapping's re-confirmation is on T94.
3. **The ACs.** AC1 keeps its cases and gains the `held` case. AC7's mapping is now one line per class, `suspended` included. AC7's mechanism line now asks for the mechanism, the new-park reading, the handle's holder, and why it holds on the real procedure.
4. **Finding 5.** ledger-lines § 5a now reads "those on line 234".
- **The size moves a little.** It is now about 450 to 550 raw (about 20 more, for the `held` and `suspended` cases), or about 630 to 770 with the margin. That is against 400 read at 1.75 times (700), and under the proceed line of about 840. The budget is unchanged.
- **Everything else is unchanged.**

**Dry run, repeated.** I rebuilt `docs/build`, `docs/tickets`, `docs/adr` and the spec at 4c97c94 with `git show 4c97c94:<path>`, committed them as the base of a scratch git repository (hooks off), then applied and staged the whole insert with stand-in stamps.
- **Tree mode:** the baseline gave 0 violations and 17 warnings; the insert gave 0 violations and 21 warnings, and no `nextTicket` warning. The four new lines are byte-identical to ledger-lines § 6, in order.
- **History mode** (`--staged`): 0 violations and 0 warnings, with 4 record dates and 374 changed protected lines judged.
- **The PHASE LOG line** is 1,580 bytes as drafted, and 1,591 stamped.
- The scratch copy and repository are deleted.
