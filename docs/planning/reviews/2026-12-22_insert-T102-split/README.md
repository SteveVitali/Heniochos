# The T102 division: fresh-context review record

Recorded 2026-12-22T11:59:04Z by the coordinator, at FIX.16's insert, before FIX.16's worker starts.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The division

T102 (chain row 106, LV-03, the sandbox probes at GATE-LIVE-0, the second paid leg) was divided before any paid call by the coordinator's ruling 1 for T102. A fix comes first, then T102 in its reduced form (`T102-scope.md` § 1) and seven run-time inserts, with the paid runs last:

| row | part | its contract |
|---|---|---|
| 105g | FIX.16: the eval subject's seeded entries | `105g_FIX.16__eval-subject-seeded-entries.md` |
| 106 | T102: LV-03's run path, its jobs and the probe world (reduced scope) | `106_T102__lv-03-sandbox-probes.md` |
| 106a | T102a: the sandbox probes in the model-driven runs | `106a_T102a__in-run-probes.md` |
| 106b | T102b: the authority conditions and REQ-SEC-238's cell | `106b_T102b__authority-conditions.md` |
| 106c | T102c: the model-free cells, start-up, NFT-5 and S6 | `106c_T102c__model-free-cells.md` |
| 106d | T102d: the HOST cells | `106d_T102d__host-cells.md` |
| 106e | T102e: the 43-row list and the predicate table | `106e_T102e__rows-and-predicates.md` |
| 106f | T102f: the evidence, the claims and AC9 | `106f_T102f__evidence-and-claims.md` |
| 106g | T102g: the paid GATE-LIVE-0 runs and the records | `106g_T102g__g0-paid-runs.md` |

Each later contract is committed at its part's insert, from the coordinator's frozen rev-4, with a re-anchor block written at its predecessor's close. The ADR numbers are as the drafts give them (ADR-422 onward); each insert confirms its own against the next free one. Later parts cite this directory and add nothing to it but dated addenda.

## How it came to be

1. **The plan.** A planning-only worker priced T102 at about 9,707 lines at 3.4 times against about 1,400, proposed the division and raised eleven questions (`plan-check.md`, `plan.md`). No code, commit, model, provider or network call was made. Ruling 1 for T102 (`ruling-1.txt`) divided it and ruled the questions; the first (an eval subject could not receive a seeded file) became FIX.16.
2. **The draft.** A fresh drafter wrote FIX.16, T102's reduced scope and the seven parts at 0f759f25 (`drafter-return-1.md`).
3. **Review round 1, in two halves:** review A (`review-1A.md`: FIX.16, T102's scope, T102a, T102b, T102g) and review B (`review-1B.md`: T102c to T102f) each returned REVISE. Ruling 2 (`ruling-2.txt`) accepted both, applied their 73 replacements by script, and ruled the drafter's points. Among them: LV-03's run guard raised to 5 identical tool errors for its model-driven runs alone (FIX.1's precedent), six additive hooks in T101's `legs/lv01.ts`, and HOST-03a before each job.
4. **The revision.** A fresh reviser wrote rev-3 (`reviser-return-1.md`), with the amendment notes T101e's insert owed T103 to T107, GATE-G1 and T121 (`T101e-owed-notes.md`).
5. **Review round 2:** one fresh reviewer read rev-3 whole (`review-2.md`) and returned REVISE, with one blocking finding (each LV-03 job keyed apart, since both run one case). Ruling 3 (`ruling-3.txt`) accepted it, applied its 11 replacements by script, and froze rev-4 as final. `notes.md` and `T102-scope.md` are rev-4's.

## Host paths

Each copy here has its host paths shortened: `<repository>`, `<worktree>`, `<scratchpad>`, `<agent-skills>`, `<claude-home>` and `<homebrew>` stand for the operator's local checkout, the build worktree, the coordinator's session scratchpad, the skills checkout, the harness's home and the package manager's prefix. Paths under `docs/planning/work/` are the repository's gitignored work files.
