# T95a.1: the drafter's notes

Drafted 2026-12-09T23:35:38Z under the DRAFTER START for T95a.1 (`docs/planning/work/_coordinator/2026-12-09-T95a.1-drafter-start.txt`, SHA256 `1f0fa2c20fe356afd7d31ba427bb584e46bf64336e4cf013f34131fec06841b1`), by the earlier STARTs' rules. Read at 31d3160d (`packages/reference-agent/**`) and 39d8cfc3 (everything else); every work input was hashed before reading and matched its START value.

## 1. What this insert is

- **The unit.** T95a's second part: the composed world, and the resume and unpark flows run over it (T95a's AC3 and deliverable 2's composed-world part), with REQ-DX-302 stamped whole and its LV-02 leg row, opened at close as D-T95a.1-1. Ruling 1 for T95a (`6e8b29e2…382c`) moved these after T95a's checkpoint 1 measured 1,130 against its stop at about 1,074.
- **Where it sits.** Chain row 96a, after T95a's row; T94o and T94o.1 sharing `95o` are the precedent. It is inserted at T95a's close, on `stevenvitali/heniochos-spec1-t95a`; its worker's branch is `stevenvitali/heniochos-spec1-t95a-1`.
- **The files.** `096a_T95a.1__composed-world-and-resume-flows.md` (the contract), `ledger-lines.md` (the committed insert's lines, in T95a's form), and these notes.

## 2. The reasoning, by item

1. **AC3 word for word.** The START keeps T95a's AC3 cases and mutants as T95a gave them. The contract quotes AC3 whole as its AC1 and adds two sentences after it: the parking through `sdk`'s exports only, in ADR-371's form, and the fork refusal over a real run. T95a's "(deliverable 2)" inside the quote is mapped in the AC's preface to this ticket's deliverables 1 and 2. So is "five restarts" in form (b), where each restart is a takeover.
2. **The parking as a stop rule** (deliverable 1). The two forms are the plan check's (item 5) and ADR-370's. The worker prototypes first, before AC1's other cases. If neither form parks the run through `sdk`'s exports only, it returns TICKET-BLOCKED with the evidence and the smallest change, leaving the prototype uncommitted for the ruling. That is the T95 lesson's form for a stop that needs another package. § 5 gives the reachability reading the START asked for.
3. **The retry's head** (deliverable 2, AC2). This is a finding of the draft, not of the plan check:
   - **The runner.** T95a's `resumeOf` runner reads `runs/get` for the head on each call (`src/flows.ts:80–85` at 31d3160d).
   - **The engine's match.** The engine keys a retry on the operation and the request commitment over every param but `operationId`, so `expectedHead` is in it (`kernel/src/engine.ts:387–388`). A retry with another request is answered `operation_conflict`, before any mutation (`:210–227`).
   - **The consequence.** After the first unpark commits `ledger.run.unparked`, and the run continues, the head has moved. So a second call of the flow with the same `operationId` sends another head and is refused `operation_conflict`, never answered `replayed: true` as AC3 requires.
   - **The evidence from `sdk`.** `sdk`'s own case resends the same `params` object, `expectedHead` included, and gets `replayed: true` (`engine-resume.test.ts:123–132`).
   - **The rule.** U2:334 retries an uncertain mutation only with its original operation id.
   - **The drafted change.** The smallest one: an optional `expectedHead` on the resume and unpark requests (`FlowRequests`, `src/flows.ts:35–48`, exported from `src/index.ts`), sent in place of the `runs/get` read. It is priced at about 15 lines, recorded in ADR-371 as amending ADR-370's dispatch, and `reference-agent` moves as `pnpm api` and `pnpm semver` size it.
   - **An alternative not chosen.** Two concurrent calls of the flow would both read the same head and meet the engine's one-operation-at-a-time rule (`kernel/src/engine.ts:389–392`). That replays the second, but it tests the engine's serialisation, not a retry. Coordinator point 1.
4. **The cancel through the Session.** T95a's map gives the close, cancel and detach entry to T110 with no operations (`src/call-map.ts:146–152`), and `RUNNERS` has no cancel runner (`src/flows.ts:93–100`). So AC3's cancel can only be the Session's `runs/cancel`, as T95a's deliverable 2 already said ("The run's cancel is the cancel flow's `runs/cancel`").
5. **The fork refusal over a real run.** T95a's AC1 refused fork over the fixture engine. Here the run is real, so the case also reads `runs/list` and the run's record count, and the recording Session's trace stays empty (`requestFlow` refuses a capability flow before any call, `src/flows.ts:136–169`).
6. **The fake exec and probe.** These are ruling 1 for the T95 split, point 3's two forms, word for word, with ADR-371 in place of the ADR that ruling named (ADR-369 there, re-anchored to ADR-370 in T95a's contract). T95a took no `testkit` edge (ruling 1 for T95a, point 2), so the choice is open here.
7. **REQ-DX-302 whole.** T95a's PR stamped it partial (ruling 1 for T95a, point 2). Its C0 slice is complete only with AC3, so this ticket stamps it whole. Its reqindex warning falls on this file, beside T95a's existing line 111 for the same id.
8. **The host-safety, versioning and measured-count rules** are copied word for word from T95a's contract (deliverable 3, AC4 and the checkpoint) and review 2:
   - the `HOME` rule;
   - `./no-network.js` first;
   - no real `sandbox-exec`;
   - the scan pins, each new module directly in `src/`;
   - the measured count never multiplied.

   The AC4 quotation keeps T95a's `:66` and `:69`, and a sentence after it gives the pins' lines at 31d3160d (`:66–72`, `:75–81`).
9. **The date rule.** D-T95-1 holds 2026-12-09 (its notes of 16:37:20Z and 17:44:44Z, and T95a's close note, which ruling 1 for T95a stamps in full), so an insert on 2026-12-09 stamps in full. `ledger-lines.md`'s placeholder list says so.

## 3. The price

- **The plan check's estimate of the rest:**
  - the composed world, about 200 to 260;
  - `test/resume.test.ts`, about 150;
  - the `testkit` edge, about 10.

  That is about 360 to 420 raw, or about 790 to 925 at 2.2 times (ruling 1 for T95a, point 1).
- **The draft's prices:** the world at the top of its range (260), the edge 10, the resume test 150, and the retry's head about 15. That is about 435 at the earlier prices, about 957 at 2.2 times and about 1,218 at 2.8 times.
- **The evidence for 2.8 times.** T95a's D1 measured 851 against 305 priced in T95a's contract (part 1, the call map), about 2.79 times (plan check, item 2; ruling 1 for T95a, point 1(b)). T95 landed at 1.53 times over the whole and 2.02 on its most test-heavy deliverable (chain notes, T95).
- **The checkpoint** comes after the world parks a run: parts 1 and 2, about 270, 594 and 756. The stop-past figure is 2,012 × 594 / 957 ≈ 1,249, the same at 2.8 times (756 / 1,218), since the ratio does not depend on the factor.
- **The budget** is T95's, 1,150 read at up to 1.75 times (about 2,012), as each of T95's inserts takes. At 2.8 times the ticket is about 794 under it.

## 4. The renumbering and the move, for T95b's and T95c's revision (`final/` not edited)

ADR-371 is now T95a.1's, so T95b takes ADR-372 and T95c ADR-373, at every occurrence, not only the lines listed below: also T95b's contract :72, :75, :133 and ledger lines :22, :28, :45, :55, :98–100; T95c's contract :68, :80, :100, :138, with T95b's ADR-371 at :16 and :37 (to read ADR-370 to ADR-372, T95a's, T95a.1's and T95b's), and T95c's ledger lines :22, :28, :47, :57, :63, :89, :102, with T95b's at :94. T95c's D-T95-1 flip (its ledger lines :94) adds T95a.1 (ADR-371) with its items, and D-T95a.1-1 in place of D-T95a-2 among the legs. T95a.1 is also the row T95b follows at T95b's ledger lines :19, :42 and :70, and the fixture backend's owner at T95c's contract :73. The composed world, which T95b's and T95c's drafts call T95a's, is now T95a.1's. T95b is inserted at T95a.1's close, not T95a's. The lines in `BUILD/inserts/T95-split/final/` that change:

- **T95b's contract** (`T95b/096b_T95b__session-diff-and-install-views.md`):
  - ADR-371 → ADR-372: :24, :96, :134, :151;
  - "T95a's composed world" → T95a.1's: :88, :91;
  - `Depends on` adds T95a.1: :5;
  - the code anchors are at 71e86025 and need re-anchoring at T95a.1's close: :43, :49, :132.
- **T95b's ledger lines** (`T95b/ledger-lines.md`):
  - ADR-371 → ADR-372: :86, :92, :145;
  - "inserted at T95a's close" → T95a.1's close: :3, :6, :33, :40, with `chainTip` at T95a.1's close, the t95a-1 branch;
  - "after T95a" → after T95a.1: :28, :45, :55;
  - the composed world's fixture backend → T95a.1's: :118.
- **T95c's contract** (`T95c/096c_T95c__packaging-and-release-admission.md`):
  - ADR-372 → ADR-373: :24, :102, :139, :156;
  - `Depends on` adds T95a.1: :5;
  - "From T95a: the composed world's fixture backend" → T95a.1: :136;
  - the contracts it loads add T95a.1's: :37.
- **T95c's ledger lines** (`T95c/ledger-lines.md`): ADR-372 → ADR-373: :94, :132.
- **T95a's ledger lines § 7** (`T95a/ledger-lines.md:134`) named T95b's ADR as ADR-371. This insert's § 7 for T96's drafter corrects that to ADR-372.
- **The split's notes** (`final/notes.md`) may name ADR-371 and ADR-372 for T95b and T95c. They are a record of the split and stay as written; the revisions cite this section.

T95b's and T95c's consumer lists should also name T95a.1's ADR-371 where they build on the composed world.

## 5. The parking forms' reachability at 39d8cfc3 (the START's check)

**Form (a), INJ-02i's restart form with each restart's resume hand-over held: reachable in every step but the hold.**
- **Public or test-owned:**
  - **The restart.** `close(deadline)` and a second `reference` over the same world are T95's support (`test/support.ts:190–218`), with the store under the world's home (`test/entry.test.ts:61`).
  - **The sweep.** It is the engine's own, at the engine role's start (`composed-engine.ts:688–709`). Its resume goes through `resumed` → `taking` → `buildOf` → `inputsOf`, which calls the test's own `LiveRuns.run` (`:602`, `:605`, `:610`, `:649`), so the resume's sandbox and seams are the test's `LiveRunInputs`.
- **Unproven: the hold point.** It must be a test-owned async call that the resume makes after its takeover writes `ledger.run.resumed` and before its first step.
  - **Not the model request.** A drain while the next model request is held writes `ledger.step.closed` and `ledger.turn.closed`, both progress facts (`effects/src/resume.ts:71–75`; plan check, item 5).
  - **The candidate** is the fixture backend's compute `fence` (`sdk`'s fixture has it, `composed-support.ts:308–336`). Recovery calls `fence.stop` on every takeover that names a previous holder, with the recorded placements or none, after `ledger.run.resumed` and before the guard (`effects/src/gate.ts:1135–1159`, `:1675–1678`; `ledger/src/ledger.ts:1583–1603`; `sandbox/src/sandbox.ts:622–628`; `composed-run.ts:1495`). The placement's `create` and `resume` run at a step's first command (`sandbox/src/sandbox.ts:369–414`), and the probe at admission or before the takeover, so neither is a hold point (corrected at review 1).
  - **What it needs.** The first stop must leave no effect that recovery settles with a definite outcome, which is itself a progress fact (`effects/src/resume.ts:363–368`); no recorded placement is needed.
  - **Not read at this pass.** What a close does to a resume held in the fence, and the lease it leaves for the next restart.
- **The fifth resume parks:** the guard reads five `ledger.run.resumed` records since the last progress fact (`effects/src/resume.ts:333`, `:451`, `:653–682`). So the fifth restart needs no hold.

**Form (b), five `resumeComposedRun` takeovers in `sdk`'s test form: the call is reachable, but the run's first standing is not, through the exports alone.**
- **Public:**
  - `resumeComposedRun` and its request and deps types (`sdk/src/index.ts:64–68`, `:72`).
  - Each dep, through the `createComposition` wrapper (`test/support.ts:195–199`): the composition's `store`, `model`, `sandbox`, `keystore` and `egress`; `LiveCoreDeps`' `host`, `runs.authority` and `runs.identity`, as `createReferenceEngine` passes them (`src/engine.ts:255–273` at 31d3160d); and the test's own seams.
  - `sdk`'s own cases: five takeovers end `parked` (`engine-resume.test.ts:144`), and four takeovers plus the engine's resume park at the fifth (`:116`).
- **Unproven: the run's standing before the first takeover.** It must be suspended, held by no engine, with its plan binding naming the stored definition.
  - **How `sdk` gets it.** Its form starts the run through the internal `startRun` with `definitionDigest` and stops the handle at once (`engine-resume.test.ts:34–46`).
  - **Through the exports.** `startComposedRun` passes no `definitionDigest` (`composed-run.ts:495–501`; `:366`, `:1242`), so the engine's later resume of that run is refused `definition_unavailable`. A run started through the Session is driven by the engine at once. There is no public suspend method: the registry's methods are listed in `contracts/src/engine/registry.ts`, and none suspends a run.
  - **After a restart.** The restarted engine's sweep resumes the actionable run at once (`composed-engine.ts:688–709`).
  - **So** form (b) needs a first stop that the sweep does not undo: form (a)'s hold, or another the prototype finds.

**The likely smallest change, if neither parks** (for the coordinator, not drafted into the contract as a move). `startComposedRun` could take `BuildOptions`' `definitionDigest` (`composed-run.ts:366`, `:495–501`). That makes `sdk`'s own form reachable from the exports: a start with the stored digest, an at-once `handle.stop("evicted")`, then five takeovers. The change is in `sdk`, so it is a stop and a ruling (coordinator point 2).

## 6. The PHASE LOG line's byte count

1,430 bytes as written, and 1,451 filled (`<date>` as the UTC date, `<base>` 7 characters, `<rounds>` one digit, `<chainTip>` `stevenvitali/heniochos-spec1-t95a`), under 2,048.

## 7. The validator

Run once, in tree mode, over a fresh `git archive` of 39d8cfc3 under the scratch directory, with `TMPDIR` and a `mktemp` shim there and `--json` into scratch. The placed lines were: this contract in `docs/tickets/`; § 1's chain row after T95a's; § 2's Plan extensions line at the section's end; § 3's `nextTicket` (T95a.1), `updatedAt` and PHASE LOG line; § 4's two `> Amended` notes; and § 5.1's D-T95-1 note. The placeholders were filled with the clock's 2026-12-09T23:40:03Z, `<base>` `31d3160` (a stand-in for T95a's close), two rounds and the t95a chain tip.

- **Result:** no violations, 113 warnings. 111 are the accepted lines, all still present.
- **Two are new:**
  - `~ reqindex: ticket 096a_T95a.1__composed-world-and-resume-flows.md stamps REQ-DX-302 but the manifest index assigns it to 'T95'`: expected, and § 6 of the ledger lines adds it to the accepted list.
  - `~ ledger: LEDGER nextTicket 'T95a.1' is not the lowest chain row that has not landed ('T95a'; …)`: it arises only because T95a's close lines are absent at 39d8cfc3. At T95a's close, T95a has landed, and T95a.1 is the lowest unlanded row.

## 8. Points for the coordinator

1. **The retry's head** (§ 2 item 3). AC3's repeat cannot be answered `replayed: true` through T95a's runner as built. The contract drafts the smallest `src/flows.ts` change: an optional `expectedHead`, AC2 and about 15 lines, with a `reference-agent` version move sized by the gate. If you prefer no `src` change here, strike AC2 and deliverable 2's "The retry's head", and the repeat becomes a stop at the worker.
2. **The parking's smallest change** (§ 5). If neither form parks through the exports, the likely fix is `sdk`'s `startComposedRun` taking `definitionDigest`. The contract names it only as the kind of evidence to return.
3. **INJ-02i's "the next sweep skips it"** is in the live condition's expectations (leg-amendments-r1.csv line 19), not in T95a's AC3, so the contract does not add it. Form (a) would show it at no cost on a sixth restart. Say if you want it as a case.
4. **The renumbering** (§ 4). T95b → ADR-372, T95c → ADR-373, T95b inserted at T95a.1's close; `final/` is not edited.
5. **T96's note** names ADR-371 for the retry's head. If point 1 is struck, drop that clause from § 4.2 of the ledger lines.
