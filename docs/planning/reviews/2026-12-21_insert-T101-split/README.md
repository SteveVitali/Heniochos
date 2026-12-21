# The T101 split: fresh-context review record

Recorded 2026-12-21T19:47:59Z by the coordinator, at T101's first insert, before T101's worker starts.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The split

T101 (chain row 105, LV-01, the composed coding eval at GATE-LIVE-0, the build's first paid leg) was split before any paid call by the coordinator's ruling 1 for T101. T101 keeps the run path, G0-01t and the scripted malformed call, and AC9's fixture mode for its scope (`T101-scope.md` § 1). Six run-time inserts follow, each re-anchored and inserted at its predecessor's close:

| row | part | its contract |
|---|---|---|
| 105a | T101a: the in-run conditions INJ-01k, -01l, -01m, -01n, -01o and -01r | `105a_T101a__in-run-conditions.md` |
| 105b | T101b: the per-run and per-job checks, the row-list generator, the evidence and the claims | `105b_T101b__checks-and-evidence.md` |
| 105c | T101c: the Haiku 5.5 price table and capability snapshot, and the per-job HOST cells | `105c_T101c__per-job-host-cells.md` |
| 105d | T101d: the post-run HOST cells over the gate stores, and the bindings | `105d_T101d__post-run-host-cells.md` |
| 105f | T101f: the per-row predicate table and REQ-ARCH-910's reading | `105f_T101f__row-predicates.md` |
| 105e | T101e: the job's process, AC9's complete report, and the three paid GATE-LIVE-0 jobs | `105e_T101e__g0-paid-runs.md` |

The contracts are committed at each part's insert, from the coordinator's frozen rev-4. The ADR numbers are as the drafts give them; each insert confirms its own against the next free one. Later parts cite this directory and add nothing to it but dated addenda.

## How it came to be

1. **T101's plan check** (`plan-check.md`) priced the contract at about 6,020 lines at 3.4 times against about 1,750, and raised five points. No model, provider or network call was made. Ruling 1 for T101 (`ruling-1.txt`) split it and ruled the five points, citing the coordinator's retrieval of Anthropic's official pricing and models pages for Haiku 5.5's id and list price.
2. **The draft.** A fresh drafter wrote T101's reduced scope and five parts at aecbf544 (`drafter-return-1.md`).
3. **Review round 1, in two halves:** review A (`review-1A.md`; T101's scope, T101a, T101e) and review B (`review-1B.md`; T101b to T101d) each returned REVISE. Ruling 2 (`ruling-2.txt`) accepted both, applied their replacements by script, ruled the drafter's ten points, added the per-row predicate rule, and sent the draft back.
4. **The revision.** The drafter wrote rev-3 (`drafter-return-2.md`), adding a sixth part, T101f.
5. **Review round 2, in two halves:** reviews 2A (`review-2A.md`) and 2B (`review-2B.md`) each returned REVISE. Ruling 3 (`ruling-3.txt`) accepted both, applied their replacements by script with the coordinator's cross-part fixes, and froze rev-4 as final. `notes.md` and `T101-scope.md` are rev-4's.

## Host paths

Each copy here has its host paths shortened: `<repository>`, `<worktree>`, `<scratchpad>` and `<agent-skills>` stand for the operator's local checkout, the build worktree, the coordinator's session scratchpad and the skills checkout. Paths under `docs/planning/work/` are the repository's gitignored work files.
