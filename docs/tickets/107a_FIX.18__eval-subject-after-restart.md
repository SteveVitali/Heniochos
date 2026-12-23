# FIX.18 — The eval subject after an engine restart

- **Sequence:** 107a of 148 (fix 18) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T103, with the tickets that landed what it changes: T94i (the composed eval path, ADR-313), T94h (the engine over the real store and its start-up sweep, ADR-311), T94f (the composed resume, ADR-307), T94n.7 (the run's recorded submission and the receipt journal, ADR-357), FIX.8 (the eval's test environment, ADR-400), FIX.12 (the holder's start time, ADR-405), FIX.16 (the eval subject's seeded entries, ADR-422), FIX.17 (the verifier's placement without a network, ADR-425) and T103 (the engine child and the kill step, ADR-432)
- **Run:** `implement-spec spec=docs/tickets/107a_FIX.18__eval-subject-after-restart.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.18 is a fix at chain row 107a, directly after T103 and before T103a, so before every LV-02 part that resumes an eval subject and before its paid runs (T103h).

**What it fixes.** An eval's subject run killed with its engine cannot be resumed with its case's inputs or scored after a restart, so no LV-02 composed cell is a scored eval (`live-legs.csv` line 3's evidence rule: "acceptance layer live-executed only for composed cells (real model + sandbox + ledger + scored eval)"):
- the eval path answers a launch only while an eval runs (`sdk`'s `defaults/eval-path.ts`, `ask` :474–506: `running` unset returns nothing), and maps a resume by `byRun`, which lives in the process's memory (:480–482); a SIGKILL of the engine kills the eval runner with it;
- an engine's start-up sweep begins at the engine role's start (`composed-engine.ts:744–756`), before any eval can register: `eval` needs the started engine (`eval-path.ts:510–515`) and registers only inside its walk (:589). So E2's sweep asks for the killed subject's inputs and gets `inputsOf`'s fallback, `LiveRuns.run`'s inputs (`composed-engine.ts:642–644`), the host's and not the case's: no case workspace, forbid layer, subject root or verification (ADR-313, "a resumed eval subject", `docs/adr/ADR-313-the-composed-eval-path.md:46`; D-T94i-1 reading (6)). Its resume on them is refused before mutation, `unsupported_requirement` at `["mcp","servers"]`, since the placements compiled from the host's inputs differ from the egress the start bound, so the subject stays `ledger.run.suspended` (T103's P1, ADR-432);
- a replayed trial's start is answered from the run's header (ADR-357: `replayed: true`, the recorded run, no `launch`), so `ask` never sees it; the scorer's seams read `now.subjects` (:576–579), which only `ask` fills at a launch with an operation, so the trial is never scored (`trial_unknown`); and a later engine's runner would score an earlier trial again in a new scoring run (`evals`' `scoring.ts:163`, from `runner.ts:341`'s empty `scoring`).

**The fix**, in `sdk`, with one optional seam in `evals` for (c)'s single score (the coordinator's ruling 3 for T103, point 2), in the form the coordinator's ruling 2 for T103 sets (point 2: the eval's case mapping is bound before the engine role starts, so the engine's start-up sweep itself resumes a suspended eval subject on its case's inputs):
- (a) a public way to bind an eval's mapping (operation to case, root and inputs) at the engine's construction, before its start begins the sweep, read from the run's recorded operation (`run-created@2`'s `submission.operation`, ADR-357);
- (b) the sweep resumes a subject whose eval is bound, on that eval's case inputs, with no other initiator;
- (c) the replayed trial (`replayed: true`, ADR-357) is entered in `subjects` and scored once its run ends, and a trial an earlier engine already scored is not scored again, so its report counts it once;
- (d) a subject whose eval is not bound is refused `eval_operation_unmapped` (the code `sdk` already raises, `eval-path.ts:490–494`), typed, with nothing appended; a plain run (an operation not of the eval form) never meets the refusal.

Nothing else changes: a run whose start recorded no eval operation resumes on `LiveRuns.run`'s inputs as before; a launch inside the eval's life maps as before; the scorer, its placement (FIX.17) and the subject's seeded entries (FIX.16) are as they were.

**How it was found and routed.** T103's planner read the gap from the code (`docs/planning/work/BUILD/returns/T103-planner-return-1.md`, SHA256 3de3b434336fda758364215dc4da607772d896091cb5ecb257af1ba30dcbbc85; its plan `docs/planning/work/_coordinator/2026-12-23-T103-plan.md`, SHA256 e08348128d5cc4ea0ad38ab3789aa2b8aaa2dd0a5307a29ad1fd2537d5bc6456, § 2). The coordinator's ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21), Q1, routes it here, rejecting plain unscored engine runs, which would change the evidence class (the operator's). Its ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375), point 2, sets the form above, on both round-1 reviews' shared finding. **T103's P1 confirms the gap by a case; without that confirmation this contract is not inserted**, and the coordinator drops it by a ruling at T103's close.

- **Before this ticket in the chain:** T103 (107), the engine child, the request gate, the kill step and P1 to P12 (ADR-432, confirmed at its close).
- **Its insert:** at T103's close, directly after row `107` (T103's) and before T103a's row `107a`; its insert sets `nextTicket` to it. T103a is inserted at this fix's close.
- **What its insert reads from T103's P1** (each recorded in ADR-432; the coordinator writes them into the re-anchor block). The form is ruling 2's; the eight readings confirm the facts it rests on:
  1. the confirming case: a composed eval subject killed in E1 and swept by E2 takes `LiveRuns.run`'s inputs, and its resume on them is refused `unsupported_requirement` at `["mcp","servers"]`, nothing appended, the subject left suspended (T103's P1, as worker ruling 1 for T103, point 1, reads it). This fix reverses that case into its regression, named in the PR: the bound sweep's resume proceeds on the case's inputs and its trial is scored once;
  2. the trial is never scored (`trial_unknown`), the scorer's seams reading only `now.subjects`;
  3. the run's start record and field carrying the operation id (`run-created@2`'s `submission.operation`, ADR-357 decision 1), which (a) reads from the store alone;
  4. how a replayed trial's start resolves in E2: by ADR-357 (`ledger`'s receipt journal over the store, `composed-engine.ts:12–14`, :972) to the recorded run, `replayed: true`, with no `launch` and so no `ask`, the run still suspended; (c) enters it;
  5. who resumes the subject at `40141b5e`: no one (the runner only waits on its terminal, `evals`' `runner.ts:302–326`; ADR-313:50); (b) makes the bound sweep the one initiator;
  6. whether a later engine scores an earlier trial again in a new scoring run (`evals`' `scoring.ts:163`); (c) answers it;
  7. the sweep's order: E2's start-up sweep begins at the engine role's start, before any eval can register (`eval-path.ts:510–515`; `composed-engine.ts:744–756`; ADR-313's "the eval does not wait for the start-up sweep"), which is why (a) binds at the engine's construction;
  8. the code (d) reuses: `eval_operation_unmapped` (`eval-path.ts:490–494`); `subject_not_started` is `evals`' (`runner.ts:277–287`), not `sdk`'s.

  A reading that contradicts a premise of (a) to (d), or a ninth reading, is a stop before the insert: the coordinator re-drafts or rules.
- **To re-anchor at its insert** (the coordinator): confirm at the tip it is dispatched on:
  - `sdk`'s `defaults/eval-path.ts`: `OPERATION` :63, `EvalRequest` :66, `EvalPathInputs` :84, `Running` :112–120, `evalPath` :311 (`running` :312, `busy` :313), `fieldsOf` :344, `subjectInputs` :436 (FIX.16's merge), `manifestOf`, `forbidLayer`, `ask` :474–506, `run` :510–528, `walk` (the registration at `running = now` :589, the trials bound :592–605, the seams :576–586);
  - `defaults/composed-engine.ts`: `EvalRunInputs` :165, `EnginePlaneInputs.evals` :178–179, `headerOf` :193, `inputsOf` :642–644, `resumed` and `taking` :646–677, `cancelled` :679–693, `buildOf` :695–732, the sweeper :734–756, `launch`'s `sweep_pending` :771–773 and its submission :794–800, the receipt journal :972;
  - `defaults/live.ts`: `LiveCoreDeps` :83–104, `createLiveCoreComposition` :165, the eval path's construction :190–200, the engine port and `startEnginePlane`'s inputs :218–233; `defaults/composed-resume.ts`' `composedSweeper` :326–358 (a refused resume skipped, :341–345);
  - `evals`' `runner.ts` (each trial's start, `start` :269, its operation `<trial>.<attempt>` :271, its `subject_not_started` refusals :277–287, `ended` :302–326, `trial` :329–347 with its empty `scoring` :341) and `scoring.ts:163`, at `40141b5e`;
  - `sdk`'s landed resume cases that end an engine at a group without a close (`test/composed-resume-ledger.test.ts`, its `crashedAt`), `test/recovery-support.ts:212–242`, `test/eval-support.ts`, `test/eval-path.test.ts`, `test/eval-operator.test.ts`;
  - T103's P1 case (its file and name, from T103's close);
  - `sdk` 0.20.0 and `reference-agent`'s peer `^0.20.0` at `40141b5e`, and the next free ADR (ADR-433 as drafted).
- **Re-anchored at T103's close** (ef84e957, by the coordinator at this insert; ruling 1 for T103, point 6). Every `sdk` and `evals` line this contract cites is unchanged since 40141b5e: T103 changed only `reference-agent`'s tests. So each reads as drafted at ef84e957.
  - **The coordinator's ruling 1 for FIX.18** (`docs/planning/work/_coordinator/2026-12-23-FIX.18-ruling-1.txt`, SHA256 bd7f2fcb40f3012b52900d623fca2306db4d7ea80cfdf08139da8e93a670d0a4; a gitignored work file) binds beside this contract:
    - **T103's P1 confirmed gap 1 in its refused form** (ADR-432; worker ruling 1 for T103). E2's start-up sweep alone asks for the killed eval subject's inputs and gets `LiveRuns.run`'s. Its resume on them is refused before mutation, `unsupported_requirement` at `["mcp","servers"]`, because the placements compiled from the host's inputs differ from the egress the start bound. So the subject stays `ledger.run.suspended` and its trial is never scored (`trial_unknown`).
    - **P1's other readings, as drafted:** the header carries `submission.operation.id` = `<trial>.1`; a replayed start has no launch; only the sweep asks; `eval_operation_unmapped` is at `eval-path.ts:490–494`.
    - **AC2 shows the reversal:** the bound sweep's resume compiles from the case's inputs, matching the start's egress, so it proceeds, and the trial is scored once. With no eval bound, (d)'s `eval_operation_unmapped` answers where `unsupported_requirement` does today.
    - **The form** is rulings 2 and 3 for T103's: `sdk`, with one optional `LocalTaskDeps` member in `evals`. The versions move as ruling 1 for FIX.18, point 3, gives them.
    - **The price:** about 470 raw, 1,598 at 3.4. T103 measured about 2.6 times its raw.
  - **T103's P1 case:** `packages/reference-agent/test/lv02-prechecks.test.ts:67`, "P1: a restarted engine's sweep asks the host's inputs for a killed eval subject, and its resume is refused". This fix reverses it into its regression, named in the PR. It is the one landed case whose result changes.
  - **T103's names,** confirmed at ef84e957 (ADR-432), for this fix's cases if they kill an engine in T103's form:
    - `legs/lv02-kill.ts`: `PRELUDE` :42, `spawnEngine` :111, `killOnAim` :194, `snapshot` :224, `teardown` :258;
    - `legs/lv02-gate.ts`: `serveGate` :30;
    - the engine child is `test/lv02-engine.child.ts`.

    This fix's own cases may instead end an engine in `sdk`'s landed form (`test/composed-resume-ledger.test.ts`' `crashedAt`; `test/recovery-support.ts:212–242`).
  - **Versions at ef84e957:** `sdk` 0.20.0, `evals` 0.3.0 (`sdk`'s range on it `^0.3.0`), `reference-agent`'s peer on `sdk` `^0.20.0`, `contracts` 0.36.0, `authority` 0.14.0.
  - **ADR numbers:** ADR-432 is T103's, so **this fix's ADR is ADR-433**, as drafted.
  - **Records at ef84e957:**
    - D-T103-1 is OPEN (kind H) and D-T94i-1 is OPEN.
    - The LEDGER's OPEN FINDINGS line on LV-03's teardown (owner REC.2) stands. This insert opens the restart's line (owner FIX.18).

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (above), Q1 and points 1, 4 and 5; ruling 2 for T103 (above), point 2; T103's re-anchor block and ADR-432's P1 readings.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-02's row and its evidence rule) and the rows REQ-PLAT-315, REQ-POS-405 and REQ-RUN-400 with their Appendix A hooks (by script), cited and not stamped.
- **Leg sources:** `live-legs.csv` line 3; `leg-corrections.csv` line 11 (CELL-02c); `leg-amendments-r1.csv` line 19 (INJ-02i).
- **ADRs:** ADR-313 (the composed eval path: the registration, the mapping, the four members, "a resumed eval subject", the one live run and the sweep), ADR-311 (the sweep), ADR-307, ADR-312 and ADR-357 (the receipt journal; `runs/start`'s rebuilt from the run's header; `run-created@2`'s `submission`), ADR-340 decision 11 (the versions' form), ADR-400, ADR-405, ADR-422, ADR-425, ADR-432.
- **Code:** the re-anchor's list above.
- **Records:** DEFERRALS D-T94i-1 (reading 6) and D-T103-1; the LEDGER's OPEN FINDINGS line this insert opens.
- **Chain notes** (living, no pin): T94i, T94h, T94n.7, FIX.12, FIX.16, FIX.17, T103, "Records".

## In scope — deliverables

1. **(a) The eval's binding at the engine's construction** (`defaults/eval-path.ts`, `defaults/live.ts`, `defaults/composed-engine.ts`). A public, additive way to bind an eval's mapping when the composition is constructed, before its `start` begins the engine role and so the sweep: an optional member of the composition's construction inputs (`LiveCoreDeps`, `live.ts:83–104`) or a composition call made before `start`, the worker's choice, sized by `pnpm api`. It takes the eval's request (`EvalRequest`: its configuration, dataset version and store, and each case's verifier) and binds each trial of that version (`trialId` over its experiment, cell, case and replicates, ADR-313's mapping) to its case, its subject root `<layout root>/evals/subjects/<operation id>` and its inputs (ADR-313's four members: the placement's workspace and the run's workspace at the subject root, the admission's writable root, the host's layers plus the forbid layer, the coding task's verification). The case data that needs the started store (`fieldsOf`, `eval-path.ts:595`, over the store's scope) is resolved at the engine role's start, after the store role's and before the sweeper begins (`live.ts:216–233`; `composed-engine.ts:744–756`).
   - **The resume's operation** is read from the run's recorded operation, `run-created@2`'s `submission.operation` (ADR-357 decision 1), through the store's reader in `buildOf` (:695–700), since `ask` is synchronous (:165), and reaches `ask` on the launch (a `LiveRunLaunch` member `pnpm api` sizes); never from the process's memory.
   - **A resume maps over the existing root,** never a fresh workspace, and its entry is kept in `byRun` for any later resume in the engine's life. An operation of the eval form that names no trial of the bound version is refused `eval_operation_unmapped`, as a launch's is.
2. **(b) The sweep resumes a bound eval's subject.** The start-up sweep's resume (`resumed` through `taking` and `buildOf`, :646–677, :744–750) asks the eval path, which answers the bound subject's inputs, so the sweep itself resumes a suspended eval subject on its case's inputs. REQ-PLAT-315's sweep, REQ-POS-405's boot sweep, CELL-02c (corrections line 11) and INJ-02i (line 19: "each boot sweep resuming the run") are met that way, with no other initiator: the eval, once it runs, resumes nothing itself and reads the subject's terminal as the runner does (`runner.ts:302–326`). A `runs/resume`, an unpark, a cancel or an approval's takeover of a bound subject is answered over the same inputs. **A later `eval` call of the bound version** keeps the bound mapping in force from its first statement, so no resume meets an empty mapping while its walk reads its cases (`eval-path.ts:589–605`), and waits for the start-up sweep's end before its runner's first start, so no start of it meets `sweep_pending` (`composed-engine.ts:751–756`, :771–773), which would reach the runner as `subject_not_started` and end the whole eval with no report (`evals`' `runner.ts:276–283`; `eval-path.ts:520–523`; ADR-313:47).
3. **(c) The replayed trial, scored once.** When the eval's runner replays a trial whose subject started before the restart (ADR-357: `replayed: true`, the recorded run, no `launch`, so no `ask`), the eval path enters that trial in `subjects` with its bound case and root, so the scorer's seams find it (:576–579) and its run is scored once it ends. A trial an earlier engine already scored is not scored again: its report counts it once, and the store holds one scoring run for each trial attempt. **The seam** (ruling 3 for T103, point 2): `evals`' `LocalTaskDeps` gains one optional member that `trial` asks before `scoring.attempt` (`runner.ts:346–347`); `sdk` answers it with the scoring run its scope already holds for that subject terminal and trial (its header's cause and correlate, `scoring.ts:209–221`), whose score is read back as :348–354 reads a new one. With the member absent, `evals` behaves as before.
4. **(d) An unbound eval subject is refused.** A resume, an unpark or a cancel of a run whose recorded operation is of the eval form `trial-<32 hex>.<attempt>` (`OPERATION`, :63), with no eval bound that maps it, is refused `eval_operation_unmapped` (`eval-path.ts:490–494`), typed, appending nothing: the sweep skips it (`composedSweeper`'s `refused`, `composed-resume.ts:341–345`), and it stays suspended at its last record. A plain run (an operation not of the eval form, or none recorded) never meets the refusal and resumes on `LiveRuns.run`'s inputs as before. ADR-433 records that the suspended subject of an eval no later engine binds is so refused its resume, unpark and cancel alike, a reading for REC.2 beside D-T94i-1.
5. **The versions and records.**
   - **`sdk`'s minor and `reference-agent`'s peer** (ruling 1 for T103, points 1 and 4), in ADR-340 decision 11's form: `pnpm api` and `pnpm semver` size the change; `sdk` moves 0.20.0 → 0.21.0 and `reference-agent`'s peer range on it `^0.20.0` → `^0.21.0`. If the gate sizes no move, the worker returns that reading before the close and the coordinator rules.
   - **`evals`' minor and `sdk`'s range on it** (ruling 3 for T103, point 2), in the same form: `evals` moves 0.3.0 → 0.4.0 and `sdk`'s range on it `^0.3.0` → `^0.4.0`, as the gate sizes them; a move the gate does not size is returned before the close.
   - **T103's P1 case**, which shows gap 1, has its expectation reversed into this fix's regression, named in the PR.
   - **ADR-433:** the binding and its public form, the read of the recorded operation, the sweep as the one initiator, the replayed trial's entry and its single score, the refusal and its code, and the order with the sweep and with `launch`'s `sweep_pending`; it builds on ADR-307, ADR-311, ADR-312, ADR-313, ADR-357, ADR-405, ADR-422 and ADR-425.
   - **The LEDGER's OPEN FINDINGS line** opened at this insert (owner FIX.18) is CLOSED at the close with ADR-433. D-T94i-1 takes a note (reading 6 answered for a bound eval; the row stays OPEN for its other readings).

## Refusal codes (no new code)

(d) and an unmapped operation of the eval form reuse `eval_operation_unmapped`, which `sdk` already raises (`eval-path.ts:490–494`). If the fix needs a code `sdk` does not raise, stop: the coordinator writes the operator point with the smallest `contracts` change.

## Out of scope

- Every LV-02 part: T103a onward. The kill harness and the engine child: T103.
- An eval of another version, a second eval on one engine (ADR-313's other REC.2 reading) and a subject that exits suspended with no terminal: unchanged, REC.2's.
- Any change to the scorer, the verifier's placement (FIX.17), the seeded entries (FIX.16), the sweep's order or its `bound`, `evals`' runner beyond (c)'s one optional seam, or a package other than `sdk` and that seam in `evals`.

## Acceptance criteria

- [ ] AC1 — (a) The binding and the mapping: over one SQLite store, an eval's subject run is started by engine 1, which then ends at a group without a close (its lease released, as `test/recovery-support.ts:212–242`'s crash leaves it, so engine 2's sweep reads it actionable; a lapsed lease reads `unproven` and is skipped, `ledger`'s `src/sweep.ts:131`). Engine 2 is constructed with the eval of the same version bound, and the subject's resume takes the case's inputs (its workspace at the subject's root, its forbid layer, its verification), never `LiveRuns.run`'s, with no fresh workspace made, the operation read from the run's `submission`. Mutants: the mapping read from memory only (the restart loses it, and the case fails); a fresh workspace made on the resume (the killed run's files are gone); an operation of another version mapped; the binding made after `start` (the sweep has already met the subject, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — (b) The sweep as the one initiator: engine 2's start-up sweep itself resumes the bound subject on its case's inputs before any eval runs, and the subject is resumed exactly once (no second resume by the eval or the runner). Mutants: the sweep's resume answered by `LiveRuns.run` (the host's inputs); the eval resuming the subject itself (a second resume, and the case fails); the later `eval` call's walk replacing the bound mapping with an empty one (a sweep resume held until that walk begins is refused `eval_operation_unmapped`, and the case fails); the wait dropped (the swept subject's exit held past its terminal, the runner's next start is refused `sweep_pending` and the eval ends `subject_not_started`, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — (c) The replayed trial: the eval's runner on engine 2 replays the trial's start (`replayed: true`), the trial is entered in `subjects` and scored once its run ends; on an engine 3, a trial engine 2 already scored is not scored again (one scoring run per trial attempt in the store) and the report counts each trial once, `report.ok` and each trial's status read. Mutants: the replayed trial not entered (the scorer answers `trial_unknown`); an earlier-scored trial scored again (a second scoring run, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — (d) The refusal: with no eval bound, engine 2's start-up sweep and a `runs/resume`, an unpark and a cancel of the subject are each refused `eval_operation_unmapped` and append nothing (the store's head unmoved), the subject staying suspended; a plain run is resumed on `LiveRuns.run`'s inputs as before. Mutants: the refusal dropped (the sweep resumes with the host's inputs); the refusal appending a record; a plain run refused. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Unchanged behaviour: `sdk`'s landed eval and resume cases (`test/eval-path.test.ts`, `test/eval-operator.test.ts`, `test/composed-resume-ledger.test.ts`), `evals`' landed cases and `reference-agent`'s LV-01 and LV-03 fixture jobs and T103's landed cases, its P1 case aside, pass unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The records: `sdk`'s and `evals`' versions, `sdk`'s range on `evals` and `reference-agent`'s peer as deliverable 5 gives them; T103's P1 case reversed and named; ADR-433; the OPEN FINDINGS line CLOSED; D-T94i-1 noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The LV-02 rows this fix serves close at `live-executed` only in LV-02's cells; it stamps no row and adds no `reqindex` line.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (a refusal appends nothing; no fact after a terminal; one scoring run per trial attempt, unless the named cut is taken), **enforced safety by default** (the subject's forbid layer and placement are the case's at resume, never the host's), **live-first acceptance** (an unscored trial is never a pass), **library of parts** (public imports only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; a case and a mutant for each of (a) to (d)):

  | Check | Case | Mutant killed |
  |---|---|---|
  | (a) a restarted subject resumes on its case's inputs, from the recorded operation | AC1 | the mapping from memory only |
  | (a) its workspace is the killed run's, never fresh | AC1 | a fresh workspace on resume |
  | (a) only the bound eval's version maps | AC1 | another version's operation mapped |
  | (a) the binding precedes the sweep | AC1 | the binding made after `start` |
  | (b) the sweep is the one initiator, on the case's inputs | AC2 | the host's inputs; a second resume by the eval |
  | (b) a later `eval` call keeps the binding and starts after the sweep | AC2 | the mapping replaced; the wait dropped |
  | (c) a replayed trial is scored once its run ends | AC3 | the trial not entered |
  | (c) an earlier-scored trial is not scored again | AC3 | a second scoring run |
  | (d) an unbound eval subject is refused, nothing appended | AC4 | the refusal dropped; the refusal appending |
  | (d) a plain run resumes as before | AC4, AC5 | a plain run refused |

- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. No real-backend case is planned.
- **Points left to the worker:**
  - the case file's name; the binding's public form (a `LiveCoreDeps` member or a call before `start`), recorded in ADR-433;
  - how the recorded operation reaches `ask` (P1's reading 3: `run-created@2`'s `submission.operation`, ADR-357 decision 1; `ask` is synchronous, `composed-engine.ts:165`, so the read is `buildOf`'s, :695–700, reaching `ask` on the launch, a `LiveRunLaunch` member `pnpm api` sizes; T94n.7's ruling 6, as ADR-357 records it, gave `LiveRunLaunch` no member, so the PR and ADR-433 name the one added);
  - how (c)'s first clause is met inside `sdk` (the scorer's seams, `eval-path.ts:576–586`, find the replayed trial's bound case and root). **(c)'s second clause is not met inside `sdk`:** the runner scores every trial it walks, the trial's `scoring` always empty (`evals`' `runner.ts:339–347`); `attempt` always opens a new scoring run through `open` (`scoring.ts:145–231`), whose only answers are a new run or a refusal that ends the eval (`scoring_run_refused`); and `contracts`' `LedgerReader` lists no runs (`run/seams.ts:64–77`), so `evals` cannot find an earlier score itself. Its smallest form is an `evals` change: an optional `LocalTaskDeps` seam that `trial` asks before `scoring.attempt` (:346–347), answered by `sdk` with the scoring run its scope already holds for that subject terminal and trial (its header's cause and correlate, `scoring.ts:209–221`), whose score is read back as :348–354 reads a new one; about 100 raw across the two packages (about 340 at 3.4), `evals`' version as the gate sizes it with `sdk`'s `^0.3.0` range. The coordinator's ruling 3 for T103, point 2, releases that form (deliverable 3's seam), so (c) is met in full; the named cut is taken only past the checkpoint's stop or the gate's;
  - how a later `eval` call keeps the binding it was constructed with and waits for the sweep's end (deliverable 2; the plane's sweep promise, reached inside `sdk`), recorded in ADR-433;
- **Stop clauses:**
  - **The form needs a `contracts` change or a new package** (ruling 2 for T103, point 2): stop with `PLAN-CHECK FIX.18` and the evidence. The coordinator then puts the operator points: hold REQ-PLAT-315 (spine) and REQ-POS-405's boot-sweep clause at GATE-LIVE-0 (113 of 118 spine rows), or run CELL-02c and INJ-02i unscored (a change of evidence class).
  - **The form needs a change outside `sdk`** in a landed package beyond (c)'s one optional seam in `evals` (ruling 3 for T103, point 2, released that seam): the same `PLAN-CHECK FIX.18`, which the coordinator rules.
  - the fix needs a new code;
  - P1's readings show a second defect behind the restart (for example, a replayed trial's start opening a new run beside the recorded one) that this contract does not name;
  - a landed case changes its result, other than T103's P1 case, which shows gap 1 and whose expectation this fix reverses into its regression, named in the PR;
  - the version reading of deliverable 5 differs from the ruling's minor (returned before the close).
- **Size** (raw lines at 3.4 with 2.9 beside it; ruling 2 for T103, point 2, about 340 raw; about 370 with deliverable 2's order with a later `eval` call; about 470 with (c)'s `evals` seam, ruling 3 for T103, point 2):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | (a) the binding at construction and the mapping by the recorded operation / its cases | 60 | 70 | 442 | 377 |
  | (b) the sweep's resume of a bound subject and a later `eval` call's order / its cases | 30 | 65 | 323 | 276 |
  | (c) the replayed trial's entry and its single score, with `evals`' seam and `sdk`'s answer / its cases | 80 | 100 | 612 | 522 |
  | (d) the unbound subject's refusal / its cases | 15 | 35 | 170 | 145 |
  | the versions, records and T103's P1 case reversed | 5 | 10 | 51 | 44 |
  | **Total** | 190 | 280 | 1,598 | 1,363 |

  - **Checkpoint:** after (a) and (b) with AC1's and AC2's cases green, measured; stop past 820 (priced about 765 at 3.4 to that point).
  - **The named cut,** which only the coordinator takes, and only past the checkpoint's stop or the gate's (ruling 3 for T103, point 2), moves (c)'s second clause with `evals`' seam (a trial an earlier engine scored not scored again; about 135 raw, 459 at 3.4) to a kind-D row for REC.2, each earlier trial then scored again by every later engine's eval (in T103a's step up to K − 1 more scoring runs a trial, 10 in each K = 5 kill job and 40 in all, model-free, each naming attempt 1 again, `scoring.ts:163`) and each report still counting the trial once, for about 1,139 here. It narrows ruling 2 for T103's point 2 (c), so the coordinator rules it then; (a), (b) and (d) are never cut, since without them no boot sweep resumes a scored subject, or an unbound subject resumes on the host's inputs.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **For T103a to T103h:** every LV-02 engine child that resumes an eval subject is built with its job's eval bound (a), so its start-up sweep resumes the killed subject on its case's inputs (b), and the job's eval scores the replayed trial once (c); a process with no eval bound is refused `eval_operation_unmapped` for an eval subject (d). Each reading asserts `report.ok` and each trial's status, never a job's status alone (T102b's OPEN FINDINGS line). A trial whose resume is refused is an unscored trial, held.
- **Shared decisions consumed:** SD-161 and SD-162 (T91), SD-163 (T92), through T94i; SD-169 to SD-171 (T100). **Owned:** none; ADR-433 records this fix's decisions.
- **Paid execution:** none.
