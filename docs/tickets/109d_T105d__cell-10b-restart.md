# T105d — CELL-10b: a restart during verify-retry, in T103's engine child

- **Sequence:** 109d of 148 (the fourth of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T105c, with the tickets that landed what it builds on: T105 to T105c (LV-10's jobs, envelopes, spend reading, cancels, guards and riders, ADR-453 to ADR-455 and ADR-459), T103 (the engine child, the request gate and the kill step, ADR-432), FIX.18 (the eval subject after a restart, ADR-433), T103a (LV-02's child-hosted job, the aims and the kill-and-resume step, ADR-434), T103b to T103h (their readings and forms, ADR-435 to ADR-441), FIX.20 (a verify hold no input answers, ADR-442), FIX.22 (the composed run's closing group, ADR-458), FIX.23 (ADR-456), T104c (the child job's `leg`, ADR-446), T100a (the never-passing variant, ADR-394), T87 and T87a (the completion gate's bounded rounds), T89 (verification integrity) and T101 (ADR-409)
- **Run:** `implement-spec spec=docs/tickets/109d_T105d__cell-10b-restart.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build CELL-10b's job (`c10b`, T100a's never-passing `ts-04-verify-retry` variant, K = 3, cell CELL-10b; `leg-corrections.csv` line 26; REQ-KRN-616, spine; REQ-KRN-617) in T103's engine child, by additive options only (ruling 1 for T105, point 1; the plan's § 5 item 5): a verify-retry case whose tests never pass, killed and resumed mid-retry, its attempts finite and not replenished by the restart.
- **How a kill enters:** a new aim, `retry`, armed after the first failed verification round's record and fired at the next client `start`: ADR-434's mid-step point, before the transport, so the cut-off call is never sent and never billed. T103's kill step kills the child by its handle.
- **How it resumes:** T103a's step, unchanged: the next engine child is built with the job's eval bound at its construction (FIX.18), its start-up sweep resumes the subject on its case's inputs, and the job's eval scores the replayed trial once.
- **No model, provider or non-loopback call.** Every case is fixture-verified over T44's recorded exchanges with egress denied, the census empty; a fixture case kills only an engine child it started, by its handle, over the fixture backend.

- **Before this ticket in the chain:** T105c (109c), the cost and token riders (confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T105c's close, directly after T105c's row and before the production-run fix; its insert sets `nextTicket` to it.
- **Re-priced at its insert** (ruling 1 for T105d, point 2): the reviewed 390 raw stand, about 1,326 at 3.4 and about 842 at T105c's measured 2.16. The table's last column is re-read at that rate.
- **Re-anchored at efc07e6b** (T105c's close; ruling 1 for T105d, `docs/planning/work/_coordinator/2026-12-31-T105d-ruling-1.txt`, SHA256 `76258d571966ed59b834376674d52c554e73a5b8a576e351845132c706736b5e`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **The kill step** (`legs/lv02-kill.ts`): `EngineInput` with its `aim` union (`mid`, `b3`, `b4`, `appr`, `held`), `EngineJob` (whose `leg`, `envelope`, `reasoning`, `reattach` and `clock` have landed), `spawnEngine`, `killOnAim`, `snapshot`, `teardown`.
  - **The engine child** (`test/lv02-engine.child.ts`): `aimed` (its `mid` and `held` wrappers over the client), the job mode `evaluate`, which reads `CASE_SET` for the files, `withSources` with its re-attach, the injection hook that arms `aimAt`'s run alone, `watchAsk`'s watch on the store's commits.
  - **LV-02's job** (`legs/lv02.ts`): `Lv02Key`, `Lv02Job.leg` (LV-02 only), `lv02Input`, `LV02_AIMS`, `runLv02Job` (its aim read from `LV02_AIMS[j.id]`; `Lv02Deps.child` and `.input` merge into each child's job and input), `lv02Trials`.
  - **LV-10's job** (`legs/lv10.ts`): `c10b`, on `NEVER_PASSING` at K = 3 in cell CELL-10b with form `engine-child`; `runLv10Job` refuses it `not_admitted`. P9 is confirmed (ADR-453): the variant is in `SEEDED_MATERIAL`, not in `CASE_SET`, and the manifest's verifier refuses it `not_found`.
  - **T103b's readings** (ADR-435): the run checks and the release reading (`killReading`, `runChecks`, `markers`, `released` in `legs/lv02-matrix.ts`); a re-attached placement lets a resumed subject run to its own end.
  - **T105a's conservation check** (`legs/lv10-conserved.ts`), run over each subject run; T105's `lv10Journal`.
  - **FIX.22** (ADR-458): a run's terminal group settles and resolves what it leaves open. **FIX.20** (ADR-442): a verify step that holds with no input ends the trial `failed/verification_unavailable`.
  - **The numbers:** ADR-460 is this part's; T105c measured 908 lines, 2.16 times its raw.
- **This contract's base:** ruling 1 for T105d; ruling 1 for T105, points 1, 3 and 6; the split's notes, §§ 1, 3, 4 and 6 (item 7).

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105d (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); the split's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 4, 6), whose ADR numbers are lower than landed.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-10's row), §3.4.1 (the six freed runs) and §3.8 (the line that pays CELL-10b); the rows REQ-KRN-616, REQ-KRN-617 and REQ-KRN-136 with their Appendix A hooks (by script).
- **Leg sources:** `leg-corrections.csv` line 26; `leg-amendments-r1.csv` lines 120 and 122.
- **T105's contract,** with its amendment notes, whose notes of 2026-12-14 (CELL-10b's variant), 2026-12-15 (FIX.8's test environment) and 2026-12-22 (T101e's fixes) bind this part; T103a's committed contract and T103b's.
- **Code:** the re-anchor's list.
- **Records:** DEFERRALS D-T105-1, D-T87a-4, D-T89-1 and D-T77a-2 (REQ-KRN-136's LV-02 half, for the form).
- **ADRs:** ADR-394, ADR-400, ADR-409, ADR-419, ADR-420, ADR-432, ADR-433, ADR-434, ADR-435 to ADR-442, ADR-446, ADR-453, ADR-454, ADR-456 and ADR-458.
- **Chain notes** (living, no pin): T87a, T89, T100a, T103, FIX.18, T103a to T103h, FIX.20, T104c, T105 to T105c, FIX.22 and FIX.23.

## In scope — deliverables

1. **The `retry` aim** (additive, in `legs/lv02-kill.ts` and `test/lv02-engine.child.ts`): `EngineInput.aim` gains `retry`. It is armed once the aimed run's first failed verification round is recorded (read by the child from the store's commit notifications, T103a's approval aim's form), and it fires at the run's next client `start` event, after `model.call.requested` and its reservation, before the transport (ADR-434's mid-step point), reporting one line through the child and holding. With the aim unset, T103's, T103a's and the later parts' children are unchanged.
2. **The variant in the child** (P9): `EngineJob` gains an optional variant member (the worker names it) that the child resolves from `SEEDED_MATERIAL["CELL-10b"]` in place of `CASE_SET` at each of three reads, each an additive option off by default: the subject's files (`test/lv02-engine.child.ts:422`); the eval request, since `lv01Eval` builds its manifest and one-case dataset from `CASE_SET`, refusing a case outside it `not_found`, and the manifest's verifier refuses one too (`legs/lv01.ts:464–480`; `legs/manifest.ts:133–138`), so the request is built over `caseManifest` of a fixture holding the variant (an additive `lv01Eval` option, or the child's own request in its form; the governing record still admits the job, `legs/jobs.ts:292`, and the ADR records the variant's dataset version beside the record's); and the fixture backend, which holds `CASE_SET`'s tests and answers every `/usr/bin/env` command with a passing receipt and reward (`legs/lv01-fixture-support.ts:72–76`, :97–105), so the variant's placements hold its tests and its test command answers a failing receipt, its verifier `passed` 0, through a child-side wrapper in `withSources`' form (`test/lv02-engine.child.ts:385–403`): without it the first round passes at fixture and the `retry` aim never arms; its envelope is `default@1` with the job's USD 0.30 and `maxIdenticalToolErrors` 5; reasoning `off` and the body bound in every child, start and resume (T103a's deliverable 5).
3. **`runLv02Job` with a leg, a cell and an aim** (additive): the job's leg and its aim are parameters (LV-10 and `retry`), defaulting to T103a's (LV-02 and `LV02_AIMS[j.id]`, `legs/lv02.ts:296`, which has no `c10b` entry, as `Lv02Job` types its `id` `Lv02Key` and its `leg` LV-02, :67–71); its cell is the landed `Lv01Job.cell` (`Lv01Job.cell`; `legs/lv02.ts:304`), so `c10b` draws CELL-10b's 3 (`LEG_LIMITS.reruns`, `legs/jobs.ts:44–64`), failed attempts counted, and its plan's cell is CELL-10b; `lv02Input` takes the leg (`LEG` stays the default). `admitLegJob` checks the governing record, not the case (`legs/jobs.ts:285–322`), so the variant admits with no new record.
4. **CELL-10b's job** (`c10b` in `LV10_JOBS`, K = 3): for each replicate, the trial runs in engine child n until its `retry` aim reports; T103's kill step kills child n by its handle and checks the kill's snapshot; child n + 1, in resume mode with the job's eval bound, resumes it by its own start-up sweep, and the eval scores the replayed trial once (T103a's step, unchanged). Each resumed run is read by T103b's run checks (A1): one typed terminal, no duplicate dispatch marker, REQ-KRN-136's one `budget.reservation.released` for the cut-off call at its bound before the next call (A2).
5. **The attempts' readings** (REQ-KRN-616, REQ-KRN-617): the verification rounds recorded before the kill and after the resume, read from the ledger: the resumed run continues the count, never restarts it; the total stays within the gate's bound (D-T87a-4; D-T89-1); exhaustion ends `failed` with the verification outcome, never success. **At fixture** each child re-attaches the recorded placement (`EngineJob.reattach`, T103b; ADR-435 decision 4), so the resumed subject runs its remaining rounds and ends `failed/verification_failed`, the same end a live run reads (T105i). Without the re-attach it would end `failed/verification_unavailable` and show no round after the restart; the case states which it reads (ruling 1 for T105d, point 4).
6. **The spend:** `lv02Spend` unchanged: priced cost records plus the cut-off call's charge from its own `budget.reservation.released` (ruling 1 for T103a, point 3; ADR-434 decision 9), so the job's logged spend is never below its bill.
7. **The fixture job** (`legs/lv10-c10b.test.ts`): `c10b` at K = 3 end to end over T44's recorded exchanges, egress denied, the census empty, admitted at cost zero over the fixture journal in T105's form; each trial read by `report.ok` and its status, each subject's terminal kind and reason asserted by name. This is AC8's fixture mode for this cell.
8. **The ADR** (ADR-460): the `retry` aim and its point, the variant member, `runLv02Job`'s leg and aim (its cell the landed `Lv01Job.cell`), the attempts' readings, the fixture's re-attach. It builds on ADR-394, ADR-432 to ADR-435, ADR-437, ADR-442, ADR-446, ADR-453 and ADR-458.

## Refusal codes (no new code; ruling 1 for T105, point 3)

The line check and a re-run past CELL-10b's allowance reuse `budget_insufficient` (`["HUMAN-H7", "rerun"]`); every other refusal is a registered code. If one needs a new code, stop.

## Out of scope

- The engine child, the gate and the kill step themselves: T103 and its parts. CELL-10b's live runs: T105i. A real kill case: T105h's pre-flight (`c10b` at K = 1), unless the coordinator adds one here (then this part runs the forced matrix).
- Every other LV-10 condition: its part.

## Acceptance criteria

- [ ] AC1 — The `retry` aim lands after the first failed round's record, at the next `start`, before the transport. Mutants: the aim armed before any round (it fires on the first call, and the round assertion fails); the aim after `model.call.completed`. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The variant and the cell: `c10b`'s child runs `ts-04-verify-retry-never-passing`'s files and tests; its plan's cell is CELL-10b; a re-run draws CELL-10b's 3, and one past it is refused. Mutants: the variant member ignored (the child runs `ts-04-verify-retry`, and the case fails); the cell ignored (`c10b` draws LV-10's allowance). With the new members unset, T103's, T103a's and the later parts' fixture jobs are unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The restart: each replicate killed once at `retry` by its handle, resumed in the next child, its trial scored once; T103b's run checks pass on each resumed run; at least one round is recorded after the restart, the count continues across it, the total is the bound exactly, and the subject ends `failed/verification_failed`. Mutants: the rounds read back as restarted (the count assertion fails); the resuming child built without the job's eval bound; the score read from the job's status alone. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The spend: priced records plus the cut-off call's charge at its bound. Mutant: the charge dropped. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The ADR; D-T105-1 takes its close note (met in part); D-T87a-4 and D-T89-1 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (a killed run and its continuation are one run; the cut-off call charged at its bound), **enforced safety by default** (current authority at resume), **live-first acceptance** (an unscored trial is never a pass; a designed fixture reading never a pass), **library of parts** (public imports only), **secrets** (fake credentials only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the kill lands mid-retry, before the transport | AC1 | the aim before any round |
  | the variant and CELL-10b's allowance | AC2 | the variant or the cell ignored |
  | attempts not replenished by the restart | AC3 | rounds read as restarted |
  | a resumed trial scored, read by `report.ok` and its status | AC3 | the job's status read alone |
  | the spend never below the bill | AC4 | the charge dropped |

- **T101e's to T104's findings, applied:** reasoning `off` across a resume; the ≤100K tariff and the body bound in every child; the cut-off call's charge (ruling 1 for T103a, point 3); every reading asserts `report.ok` and each trial's status; no aim calls `glob` or `grep`; a closing record (`by: run_close`; FIX.22) is never read as a resolution.
- **Host safety:** FIX.15's worker START, rule 5, for every case: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. A fixture case kills only an engine child it started, by its handle, over the fixture backend.
- **Points left to the worker:** the variant member's name; how the child reads the first failed round; the module split.
- **Stop clauses:** the variant cannot reach the child by an additive member (P9's reading otherwise: a finding, the coordinator rules); an additive option beyond deliverables 1 to 3; a package change or a private import; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.16 |
  |---|---:|---:|---:|---:|
  | the `retry` aim | 50 | 30 | 272 | 173 |
  | the variant in the child, its eval and its fixture backend | 70 | 30 | 340 | 216 |
  | `runLv02Job`'s leg and aim | 30 | 20 | 170 | 108 |
  | the attempts' readings and the spend | 50 | 30 | 272 | 173 |
  | the fixture job | 30 | 50 | 272 | 173 |
  | **Total** | 230 | 160 | 1,326 | 842 |

  - **Checkpoint:** after one killed-and-resumed replicate green, measured; stop past 950 (priced about 840 at 3.4 to that point). **No named cut:** it is the smallest part (the plan's § 5 item 5).
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced, with typecheck and lint forced; **forced** if the coordinator adds a real kill case here.
- **Re-anchored** (ruling 1 for T105, point 6): A1, A2, A5, A6, A7 and A21 of the split's notes § 4, read as T103b to T104h landed them; the re-anchor block names each.
- **Shared decisions consumed:** SD-169, SD-170, SD-171 (T100), SD-188 (T44, through FIX.7), SD-077 (T73). **Owned:** none; the ADR records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
