# The T103 division: fresh-context review record

Recorded 2026-12-23T11:29:04Z by the coordinator, in the records commit before T103's worker starts.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The division

T103 (chain row 107, LV-02, SIGKILL and resume at GATE-LIVE-0, the third paid leg) was divided before any paid call by the coordinator's ruling 1 for T103. T103 keeps its reduced form (`T103-scope.md` § 1); a fix and eight run-time inserts follow, with the paid runs last:

| row | part | its contract |
|---|---|---|
| 107 | T103: the pre-checks, the engine child, the request gate, the kill step and the key's path (reduced scope) | `107_T103__lv-02-sigkill-and-resume.md` |
| 107a | FIX.18: the eval subject after an engine restart (only if T103's P1 confirms it) | `107a_FIX.18__eval-subject-after-restart.md` |
| 107a | T103a: LV-02's run path, jobs and aims | `107a_T103a__lv02-run-path.md` |
| 107b | T103b: the kill-matrix readings and the writers | `107b_T103b__kill-matrix-readings.md` |
| 107c | T103c: the B3 and B4 conditions | `107c_T103c__b3-b4-conditions.md` |
| 107d | T103d: the multi-process conditions | `107d_T103d__multi-process-conditions.md` |
| 107e | T103e: CELL-02c and the HOST cells | `107e_T103e__cell-02c-and-host-cells.md` |
| 107f | T103f: the rows and predicates | `107f_T103f__rows-and-predicates.md` |
| 107g | T103g: the evidence, the claims and the real pre-flight | `107g_T103g__evidence-and-pre-flight.md` |
| 107h | T103h: the paid GATE-LIVE-0 runs and the records | `107h_T103h__g0-paid-runs.md` |

Each later contract is committed at its part's insert, from the coordinator's frozen rev-4, with a re-anchor block written at its predecessor's close. The ADR numbers are as the drafts give them (ADR-432 onward); each insert confirms its own against the next free one. Later parts cite this directory and add nothing to it but dated addenda.

## How it came to be

1. **The plan.** A planning-only worker priced T103 at about 13,566 lines at 3.4 times against about 1,750, proposed the division and raised nine questions (`plan-check.md`, `plan.md`). No code, commit, model, provider or network call was made. Ruling 1 for T103 (`ruling-1.txt`) divided it and ruled the questions. The first, that a killed eval subject cannot be resumed on its case's inputs or scored after an engine restart, became FIX.18. INJ-02j and INJ-02m became not-scorable scope records at GATE-LIVE-0.
2. **The draft.** A fresh drafter wrote T103's reduced scope, FIX.18 and the eight parts at 40141b5e (`drafter-return-1.md`).
3. **Review round 1, in two halves.** Review A (`review-1A.md`: T103's scope, FIX.18, T103a, T103b, T103h) and review B (`review-1B.md`: T103c to T103g) each returned REVISE.
   - **Their shared finding:** FIX.18's refusal, as drafted, answered every start-up sweep before any eval could register.
   - **Ruling 2** (`ruling-2.txt`) applied their 77 replacements by script and ruled the drafter's points. FIX.18 now binds the eval's mapping at the engine's construction, so the start-up sweep itself resumes a killed eval subject on its case's inputs.
4. **The revision.** A fresh reviser wrote rev-3 (`reviser-return-1.md`).
5. **Review round 2.** One fresh reviewer read rev-3 whole (`review-2.md`) and returned REVISE, with three blocking findings: (c)'s single score needs a seam in `evals`; a later eval call races the sweep; and one key-path condition lacked its mutant.
   - **Ruling 3** (`ruling-3.txt`) applied its 31 replacements by script and released the `evals` seam. FIX.18 adds one optional member in `evals` beside its `sdk` change. Ruling 3 froze rev-4 as final.
   - `notes.md` and `T103-scope.md` are rev-4's.

## Host paths

Each copy here has its host paths shortened. The placeholders stand for:
- `<repository>`: the operator's local checkout;
- `<worktree>`: the build worktree;
- `<scratchpad>`: the coordinator's session scratchpads;
- `<agent-skills>`: the skills checkout;
- `<claude-home>`: the harness's home.

Paths under `docs/planning/work/` are the repository's gitignored work files.
