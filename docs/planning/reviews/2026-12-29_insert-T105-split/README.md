# The T105 division: fresh-context review record

Recorded 2026-12-29T22:59:19Z by the coordinator, in the records commit before T105's worker starts.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The division

T105 (chain row 109, LV-10, budget ceilings and cancels at GATE-LIVE-0, the fifth paid leg) was divided before any paid call by the coordinator's ruling 1 for T105. T105 keeps its reduced form (`T105-scope.md` § 1); nine run-time inserts and two contingent fixes follow, with the paid runs last:

| row | part | its contract |
|---|---|---|
| 109 | T105: the pre-checks P1 to P10, LV-10's seven jobs, the envelopes, the ceilings at fixture and the spend reading (reduced scope) | `109_T105__lv-10-budget-ceilings-and-cancels.md` |
| 109a | T105a: the cancels, INJ-10o, -10p and -10q, the reservations' conservation | at its insert |
| 109b | T105b: the guard job and INJ-10k, -10l, -10m and -10n | at its insert |
| 109c | the lease-exit fix (contingent on P1 and the operator's choice) | at its insert, if inserted |
| 109c | T105c: INJ-10d, -10j, -10w and the budget warning | at its insert |
| 109d | T105d: CELL-10b in T103's engine child | at its insert |
| 109e | the production-run fix (contingent on P2) | at its insert, if inserted |
| 109e | T105e: the packed `bin` and INJ-10i | at its insert |
| 109f | T105f: the HOST cells, the admission seeds, INJ-10e at fixture and the scope records | at its insert |
| 109g | T105g: the rows and per-row predicates | at its insert |
| 109h | T105h: the evidence, the claims and the real pre-flight | at its insert |
| 109i | T105i: the paid GATE-LIVE-0 runs and the records | at its insert |

Each later contract is committed at its part's insert, from the coordinator's frozen rev-4, with a re-anchor block written at its predecessor's close. The drafts number their ADRs from ADR-451; T104g.1 and T104h took ADR-451 and ADR-452 before T105, so each part's ADR is two later than drafted (T105's is ADR-453), and each insert confirms its own against the next free one. The two contingent fixes take the next free FIX number (FIX.21 at this writing) only when a coordinator ruling inserts them. Later parts cite this directory and add nothing to it but dated addenda.

## How it came to be

1. **The plan.** A planning-only worker, run ahead of the chain under the operator's adoption of 2026-12-23, priced T105 at about 14,720 lines at 3.4 times against about 1,750, proposed the division and raised its questions (`plan-check.md`, `plan.md`). No code, commit, model, provider or network call was made. Ruling 1 for T105 (`ruling-1.txt`) divided it into ten parts with two contingent fixes and ruled the questions Q1 to Q7.
2. **The draft.** A fresh drafter wrote T105's reduced scope, the nine parts and the two fixes at 11f59a87 (`drafter-return-1.md`).
3. **Review round 1, in two halves.** Review A (`review-1A.md`: T105's scope, T105a, T105b, the lease-exit fix, T105c, T105i) and review B (`review-1B.md`: T105d, the production-run fix, T105e to T105h) each returned REVISE. Ruling 2 (`ruling-2.txt`) applied their replacements by script, extended Q6's spend rule to a call cut in process, and ruled the cross-part findings.
4. **The revision.** A fresh reviser wrote rev-3 (`reviser-return-1.md`).
5. **Review round 2.** One fresh reviewer read rev-3 whole (`review-2.md`) and returned REVISE, with five blocking and seven advisory findings. Ruling 3 (`ruling-3.txt`) applied its 53 replacements by script and froze rev-4 as final. `notes.md` and `T105-scope.md` are rev-4's.
6. **The re-anchor at T104h's close.** A read-only checker read every name and line the drafts cite against the code at 9c1ec461 (`reanchor.md`); the coordinator's ruling for T105's start (`ruling-4.txt`) records what moved and how T105's START carries it.

## Host paths

Each copy here has its host paths shortened. The placeholders stand for:
- `<repository>`: the operator's local checkout;
- `<worktree>`: the build worktree;
- `<scratchpad>`: the coordinator's session scratchpads;
- `<agent-skills>`: the skills checkout;
- `<claude-home>`: the harness's home.

Paths under `docs/planning/work/` are the repository's gitignored work files.
