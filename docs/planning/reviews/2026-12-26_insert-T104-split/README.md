# The T104 division: fresh-context review record

Recorded 2026-12-26T16:50:48Z by the coordinator, in the records commit before T104's worker starts.

**Mode:** frozen once committed. Corrections are dated addenda at the end.

## The division

T104 (chain row 108, LV-05, the broker-only model route at GATE-LIVE-0, the fourth paid leg) was divided before any paid call by the coordinator's ruling 1 for T104. T104 keeps its reduced form (`T104-scope.md` § 1); eight run-time inserts follow, with the paid runs last:

| row | part | its contract |
|---|---|---|
| 108 | T104: the pre-checks P1 to P16, LV-05's jobs, the world and INJ-05l's `.env` (reduced scope) | `108_T104__lv-05-broker-only-model-route.md` |
| 108a | T104a: the leg's own probes | at its insert |
| 108b | T104b: the in-run conditions and the census | at its insert |
| 108c | T104c: INJ-05m in T103's engine child | at its insert |
| 108d | T104d: the HOST steps | at its insert |
| 108e | T104e: HOST-05c, the broker kill and HOST-05h | at its insert |
| 108f | T104f: the rows and per-row predicates | at its insert |
| 108g | T104g: the evidence, the claims and the real pre-flight | at its insert |
| 108h | T104h: the paid GATE-LIVE-0 runs and the records | at its insert |

Each later contract is committed at its part's insert, from the coordinator's frozen rev-4, with a re-anchor block written at its predecessor's close. The drafts number their ADRs from ADR-442; FIX.20 took ADR-442 before T104, so each part's ADR is one later than drafted (T104's is ADR-443), and each insert confirms its own against the next free one. The drafts' two hypothetical fixes (one on P9's reading, one on P5's), which they called FIX.19 and FIX.20, take the next free FIX number only if a ruling at T104's close brings them in. Later parts cite this directory and add nothing to it but dated addenda.

## How it came to be

1. **The plan.** A planning-only worker, run ahead of the chain under the operator's adoption of 2026-12-23, priced T104 at about 12,750 lines at 3.4 times against about 1,750, proposed the division and raised its questions (`plan-check.md`, `plan.md`). No code, commit, model, provider or network call was made. Ruling 1 for T104 (`ruling-1.txt`) divided it into nine parts and ruled the questions. The operator's answer of 2026-12-23 (a gitignored work file, SHA256 61d0b18047cae019d34310c953e6c9f32fc036474f160d414658ce6417d72364) allowed the registry HEAD and GET inside LV-05's paid jobs only.
2. **The draft.** A fresh drafter wrote T104's reduced scope and the eight parts at d1878650 (`drafter-return-1.md`).
3. **Review round 1, in two halves.** Review A (`review-1A.md`: T104's scope, T104a, T104b, T104c, T104h) and review B (`review-1B.md`: T104d to T104g) each returned REVISE.
   - **Review A's operator points** narrowed the registry calls: once per paid job, in its first run, the HEAD first and the GET only on a bounded `content-length`, and no confirming read outside a paid job.
   - **Ruling 2** (`ruling-2.txt`) applied their 89 replacements by script and ruled the drafter's points and the cross-part findings.
4. **The revision.** A fresh reviser wrote rev-3 (`reviser-return-1.md`).
5. **Review round 2.** One fresh reviewer read rev-3 whole (`review-2.md`) and returned REVISE, with six blocking and three advisory findings.
   - **Ruling 3** (`ruling-3.txt`) applied its 45 replacements by script and froze rev-4 as final. A substitute registry path is used only after the operator's own answer approving that one path.
   - `notes.md` and `T104-scope.md` are rev-4's.
6. **The re-anchor at FIX.20's close.** A read-only checker read every name and line the drafts cite against the code at 3fecec28 (`reanchor.md`); the coordinator's ruling for T104's start (`ruling-4.txt`) records what moved and how T104's START carries it.

## Host paths

Each copy here has its host paths shortened. The placeholders stand for:
- `<repository>`: the operator's local checkout;
- `<worktree>`: the build worktree;
- `<scratchpad>`: the coordinator's session scratchpads;
- `<agent-skills>`: the skills checkout;
- `<claude-home>`: the harness's home.

Paths under `docs/planning/work/` are the repository's gitignored work files.
