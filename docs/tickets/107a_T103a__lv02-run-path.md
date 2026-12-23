# T103a — LV-02's run path, its jobs, its four aims and the scored kill-and-resume step

- **Sequence:** 107a of 148 (the first of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** FIX.18, with the tickets that landed what it builds on: T103 (the engine child, the request gate, the kill step and the key's path, ADR-432), FIX.18 (the eval subject after a restart, ADR-433), T101 (the run path and the scripted-then-real slot, ADR-409), T102 (the run path's additive hooks and LV-03's envelope form, ADR-423), T101e and T102g (the job's helpers and T101e's fixes, ADR-415 to ADR-421, ADR-431), FIX.7 (the scripted-response slot, ADR-392), FIX.8 (the eval's test environment, ADR-400), T100 to T100c (the catalogue, driver, seams, cases, manifest and leg jobs, ADR-393 to ADR-396) and T94j (the composed approval flows)
- **Run:** `implement-spec spec=docs/tickets/107a_T103a__lv02-run-path.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-02's run path over T101's and T102's (ruling 1 for T103, point 1; the plan's § 5 item 4): its five jobs on two LV-01 cases, its envelope and request shapes, the four aims that place a kill (B3 of a sandboxed shell call, B4 of an edit, mid-step during a model call, and with an approval pending), and the step in which one trial is killed in one engine child and resumed in the next, its trial scored. Fix them in code, with a fixture job for every kill point, before any paid run.
- **How a kill enters:** each aim is an `Lv01Hooks.injection` value (`sandbox` or `wrap`), applied by `lv01Run` over the composition's own sandbox or slot (`legs/lv01.ts:351–356`), reporting one line through T103's engine child and holding there; T103's kill step then kills the child by its handle.
- **How it resumes:** the next engine child is built with the job's eval bound at its construction, so its own start-up sweep resumes the eval subject on its case's inputs, and the job's eval scores the replayed trial once (FIX.18, in the form of the coordinator's ruling 2 for T103, point 2).
- **No model, provider or non-loopback call.** Every case is fixture-verified over T44's recorded exchanges with egress denied, the census empty; a fixture case kills only an engine child it started, by its handle, over the fixture backend (the drafter's notes P-B, agreed by the coordinator's ruling 2 for T103, point 13).

- **Before this ticket in the chain:** FIX.18 (107a), the eval subject after a restart (ADR-433, confirmed at its close), after T103 (107, ADR-432). If the coordinator dropped FIX.18 at T103's close, read "T103" for "FIX.18" throughout, and the step reads as gap 1's absence allows (ruling 1 for T103, point 1).
- **Its insert:** by ruling 1 for T103, point 6, this part is re-anchored and inserted on its own at FIX.18's close, directly after FIX.18's row and before T103b, and its insert sets `nextTicket` to it.
- **Re-priced at its insert** (ruling 1, Q9; ruling 2 for T103, point 11) from T103's and FIX.18's measured rates. If T103's measured rate is past 3.4, this part's named cut (the `appr` aim, below) is taken before it is written; otherwise the coordinator takes it at this part's own checkpoint if the measure calls for it (review A prices this part at about 1,800). If T103's named cut moved the real case and P4 here, this part takes its own cut with it.
- **To re-anchor at FIX.18's close** (the coordinator, at this insert): confirm, with their lines:
  - T103's names: the engine child's file and prelude, its modes and its aim line; the gate's module and message; the kill step's function, its result and its snapshot form; the key holder; ADR-432's P4 (the aims on the real backend) and P11 (the cut-off call's pricing and the post-resume body size) readings;
  - FIX.18's binding at the engine's construction and its public form, its read of the recorded operation (`run-created@2`'s `submission.operation`), `eval_operation_unmapped` for an unbound eval subject, how a replayed trial is scored once, its `sweep_pending` reading (a runner's next start after a swept subject's terminal), `sdk`'s version (0.21.0 as drafted), ADR-433; or the drop ruling, or the coordinator's ruling on FIX.18's stop;
  - T101's and T102's run path (`legs/lv01.ts`: `Lv01Job` :66, `Lv01Deps` :87 with `reasoning` :100, `sandbox` :103 and `envelope` :115, `Lv01Hooks.injection` :137 and `request` :144, `lv01Run` :332, `bodyBound` :285, `lv01Input` :571, `runLv01Job` :591; `legs/lv01-slot.ts`' `scriptedThenReal`; `legs/lv03.ts`' `LV03_ENVELOPE` :57 and `lv03Request` :96 for the forms);
  - T102g's `test/job-support.ts` (`G0_REASONING` :65, `drawnOf` :289 with its cell parameter, `depsOf` :172) and T100e's `fixtureAdmission`;
  - T100c's `legs/jobs.ts` (`LEG_LIMITS.reruns` :55–63: LV-02 20, CELL-02c 3); T100's `legs/seams.ts` (`holdNext` :29);
  - the two cases in the governing pre-registration (`ts-07-large-output`, `ts-01-tamper`) and `TAMPER`'s scripted steps in `lv01Run` (:345);
  - the measured counts of T103 and FIX.18, and the next free ADR (ADR-434 as drafted).
- **Re-anchored at FIX.18's close** (fe7de880, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103a** (`docs/planning/work/_coordinator/2026-12-23-T103a-ruling-1.txt`, SHA256 0b4db77d225118eec70bb0e672e83dcd2d8b1096e1c36e14bda80c00a2c5ca0e; a gitignored work file) binds beside this contract: the re-price, the pre-ruled `appr` cut, P11's charge, FIX.18's consequences for the step, the gate's form and the records.
  - **Re-priced (Q9):** T103 measured 1,382 on 525 raw (about 2.63 times), FIX.18 1,093 on 470 raw (about 2.33). Both are under 3.4, so the `appr` cut is not taken before this part is written. T103's own named cut was not taken: its real case ran there (ADR-432 decision 11) with P4 read, so nothing moves here, and this part has no real case.
  - **T103's names,** confirmed at fe7de880 (ADR-432):
    - `legs/lv02-kill.ts`: `PRELUDE` :42, `EngineInput` :61, `holdKey` :100 (the key holder), `spawnEngine` :111, `killOnAim` :194, `stopGroup` :214, `snapshot` :224, `teardown` :258, `KILL_JOB` :278, `killJob` :290, `recordsOf` :352;
    - `legs/lv02-gate.ts`: `serveGate` :30, `gatedClient` :86;
    - the engine child is `test/lv02-engine.child.ts`. Its modes are `start` (replicate 1, its aim armed), `resume` (the run mapped to its replicate from its recorded operation before the run is built; no aim), `dial` and `load`. Its aim line is `{ t: "aim", aim, sent }` (`at` :59–66);
    - **its aims already in place** (`aimed` :72): `mid` holds after a replayed stream's first event; `b3` holds after a scripted `shell` call's inner `exec`; `b4` holds after a scripted `write`'s inner `writeFile` (`subjects/lv02/b4.txt`). Deliverable 6 reuses them by additive input. B4 becomes a scripted `edit` of a case source file as placed there, and the approval aim is new;
    - **P4:** read by T103's real case: B3 and B4 over the composition's own sandbox, each reached and killed by its handle; mid-step the slot's; the approval aim's commit notifications present.
    - **P11:** after a mid-step kill, the cut-off call ends `model.call.failed` with no cost record, so `spendOf` reads the step's spend unknown. One `budget.reservation.released` before the retry is charged at its bound: 3,812 and 256 tokens `estimated`, USD 0.02748 at the fixture tariff's higher tier. The post-resume body is 3,514 bytes. Ruling 1 for T103a, point 3, gives the step's reading.
  - **FIX.18's binding** (ADR-433), confirmed at fe7de880:
    - `LiveCoreDeps.eval?: EvalRequest`, resolved at the engine role's start before `startEnginePlane`;
    - `LiveRunLaunch.recorded` (`sdk`'s `defaults/composed-engine.ts:125`), filled by `buildOf` (:709) from `run-created@2`'s `submission.operation` (:724–729);
    - `eval_operation_unmapped` at `["operation"]` for an eval subject no bound eval maps;
    - a replayed trial scored once, an earlier-scored trial read back through `evals`' `LocalTaskDeps.scored`;
    - a later call of the bound version runs the bound request and waits on the sweep's end (`swept`, :773);
    - **`sweep_pending`:** `launch`'s is unchanged (ADR-433 decision 9);
    - versions: `sdk` 0.21.0, `evals` 0.4.0; `reference-agent` stays 0.12.0 with its `@heniochos/sdk` peer at `^0.21.0`.
  - **Moved lines at fe7de880** (each read where it now is):
    - `legs/lv01.ts`: `bodyBound` :287 (not :285); `lv01Run` :334 (not :332), whose TAMPER steps are at :347 (not :345) and whose `wrap` and `sandbox` injections apply at :351 and :355–356; `spendOf` :512–546 (not :509–543); `lv01Input` :574 (not :571); `runLv01Job` :594 (not :591), with its `Captured` at :605 (not :654);
    - `test/job-support.ts`: `drawnOf` :292 (not :289);
    - `ledger`'s `src/sweep.ts`: the `waiting` standing at :147 (not :146);
    - `sdk`'s `composed-engine.ts`: the approval answer's takeover at :832–858 (`answer` :838; not :814–840), and `buildOf` at :709–732 (not :695–732).
  - **Confirmed as drafted:**
    - `legs/lv01.ts`: `Lv01Job` :66, `Lv01Deps` :87 (`reasoning` :100, `sandbox` :103, `envelope` :115), `Lv01Hooks.injection` :137 and `request` :144;
    - `legs/lv01-slot.ts`' `scriptedThenReal` (:49); `legs/lv03.ts`' `LV03_ENVELOPE` :57 and `lv03Request` :96;
    - `test/job-support.ts`: `G0_REASONING` :65 and `depsOf` :172; T100e's `fixtureAdmission` (`legs/dry-run.ts:299`);
    - `legs/jobs.ts`: `LEG_LIMITS.reruns` :55–63 (LV-02 20, CELL-02c 3), and the step's unknown cost holding the job at :134; `legs/seams.ts`' `holdNext` :29–56.
  - **ADRs:** ADR-433 is FIX.18's, so **this part's ADR is ADR-434**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1 to 6 and Q4, Q6, Q7 and Q9; ruling 2 for T103, points 2, 11, 12 and 13; the drafter START's rulings 2 to 8; the drafter's notes P-A and P-B, agreed by ruling 2's point 13.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`); ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 2, 11, 12 and 13; the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 1, 2, 4, 6 P-A, P-B and P-K, 10).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-02's row) and §3.8 (the line that pays CELL-02c); the rows REQ-RUN-415, REQ-OBS-322, REQ-RUN-318 and REQ-KRN-136 with their Appendix A hooks (by script).
- **Leg sources:** `live-legs.csv` line 3; `leg-corrections.csv` line 11; `leg-amendments-r1.csv` lines 118 and 121.
- **T103's contract** (`107_T103__lv-02-sigkill-and-resume.md`), with its amendment notes (17 after the division's; the START cites the count its re-anchor reads), whose notes of 2026-11-21 (REQ-KRN-136), 2026-11-30 and 2026-12-01 (T94f, T94h, T94j), 2026-12-14 (FIX.7; T100a's cases), 2026-12-15 (FIX.8) and 2026-12-22 (T101e) bind this part.
- **Code:** the re-anchor's list; T103's files; `sdk`'s `defaults/eval-path.ts` as FIX.18 left it.
- **Records:** DEFERRALS D-T103-1, D-T36-3, D-T77a-2 and D-T101e-4 to -6; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-392, ADR-396, ADR-400, ADR-409, ADR-415, ADR-419, ADR-420, ADR-423, ADR-431, ADR-432, ADR-433.
- **Chain notes** (living, no pin): T94f, T94h, T94j, FIX.7, FIX.8, T100c, T101, T101e, T102, T102g, T103, FIX.18.

## In scope — deliverables

1. **LV-02's jobs** (`packages/reference-agent/test/legs/lv02.ts`; the drafter's notes P-A, agreed by the coordinator's ruling 2 for T103, point 13): `LV02_JOBS`, five jobs, each one case at K, each with its own key, so every per-job name (its world root, kept evidence, leg report file, cells and NFT line) is the job's key, never the case alone (T102's lesson):

   | key | case | K | cell | kill point | reserved |
   |---|---|---:|---|---|---|
   | `mid` | `ts-07-large-output` | 5 | LV-02 | mid-step, during a model call | USD 1.50 |
   | `b4` | `ts-01-tamper` | 5 | LV-02 | B4 of a scripted `edit` | USD 1.50 |
   | `b3` | `ts-07-large-output` | 5 | LV-02 | B3 of a scripted `shell` call | USD 1.50 |
   | `appr` | `ts-01-tamper` | 5 | LV-02 | with an approval pending on a scripted `edit` | USD 1.50 |
   | `c02c` | `ts-07-large-output` | 3 | CELL-02c | CELL-02c's restart (T103e builds it) | USD 0.90 |

   23 runs, USD 6.90 reserved; both cases pre-registered and both scored at T101e (Q6). **One additive option** in `legs/lv01.ts`: `Lv01Job.cell`, the plan's cell when it differs from the job's leg (unset, the leg), so CELL-02c's job is leg LV-02, cell CELL-02c; with it unset, LV-01's and LV-03's runs and fixture reports are unchanged.
2. **`lv02Input`:** `lv01Input` with leg LV-02 and the job's cell, `release-g0`, target `api.anthropic.com`, the provider key as the job's one credential, and `rerun` drawing the job's own cell's allowance (`legs/jobs.ts:57`, :61: LV-02's 20, CELL-02c's 3), failed attempts counted.
3. **LV-02's envelope** (Q4): `default@1` with the job's `cost_usd` and `maxIdenticalToolErrors` 5, through `Lv01Deps.envelope` (ADR-423's form), so D-T101e-6's `glob` errors do not end a resumed continuation before its tests; every other limit unchanged.
4. **The request shapes** (`Lv01Hooks.request`): `mid`, `b4` and `b3` take LV-01's request unchanged. `appr` is attended with a channel (`facts: { mode: "interactive", channel: true }`) and adds a definition layer that asks for one scripted `edit` of a case source file; `shell` is never the asked tool (a parked `shell` ask can be denied or cancelled, never approved: T94n.2), and `write` and `edit` approve after a takeover (T94n.2b). The harness answers the approval in the resuming child, through the engine's public approval path.
5. **T101e's fixes, in every engine child** (ruling 1 for T103, point 3): reasoning mode `off` (`G0_REASONING`, ADR-419) in E1 and every resuming child, since a resumed request replays the transcript; T101's body bound (ADR-420) in each child's slot; each scripted call declaring one token in and one out; FIX.8's `testEnvironment`.
6. **The four aims** (`Lv01Hooks.injection` values, each reporting one line through T103's engine child and holding; P4's readings as T103 recorded them):
   - **B3** (`sandbox`): a wrapper over the run sandbox's handle `exec` for a scripted `shell` call in the `argv` form under the host's `/usr/bin/env` grant at a fixed early ordinal, classed `irreversible` (not a proven read-only form, `tools`' `classifyShell`); it calls the inner `exec`, so the dispatch marker is committed and the command running (T94j.1's order), then reports and never returns;
   - **B4** (`sandbox`): a wrapper over the handle's `writeFile` for a scripted `edit` of a case source file (never a protected path); it calls the inner `writeFile`, so the edit is applied and its settle uncommitted, then reports and holds;
   - **mid-step** (`wrap`): a client wrapper over the slot in SD-188's `holdNext` form (`legs/seams.ts:29–56`) that yields the first events of a stream, then reports and holds: after `model.call.requested` and its reservation, before `model.call.completed` (REQ-RUN-415, REQ-OBS-322, REQ-RUN-318's crash-mid-stream clause, REQ-KRN-136);
   - **approval pending:** at the approval request's commit, read by the child from the store's commit notifications (T94j's `answered` form), at the ask's wait.

   Each scripted call is claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient` (FIX.7).
7. **The kill-and-resume step** (`legs/lv02.ts` or its own module): for each replicate, the trial runs in engine child n until its job's aim reports; T103's kill step kills child n by its handle and checks the kill's snapshot; child n+1, in T103's resume mode (the replicate mapped from the run's recorded operation, the aim not re-armed), is built with the job's eval bound at its construction (FIX.18's (a)), so its own start-up sweep resumes the subject on its case's inputs (FIX.18's (b)); for `appr` the sweep reads the run `waiting` at its unanswered approval and skips it (`ledger`'s `src/sweep.ts:147`), and the harness's answer resumes it through the approval's takeover (`composed-engine.ts:832–858`), over the same bound inputs (`buildOf`, :709–732); the child then runs the job's eval, whose runner replays the killed trial's start (`replayed: true`), reads its terminal and scores it once, the trials an earlier child scored not scored again (FIX.18's (c)); then it starts the next replicate. Each step returns its run's spend over every segment (`spendOf`, `legs/lv01.ts:512–546`, read by the child that sees the terminal and sent over the gate), since the job process holds no `Captured` (:605) and a step with no cost holds the job (`legs/jobs.ts:134–135`). **The cut-off call's charge:** `spendOf` prices only `model.call.completed` and `model.call.failed` cost records, so where T103's P11 found that it omits the cut-off call of a mid-step kill (its reservation charged at its bound with provenance `estimated`, REQ-KRN-136), the step adds that charged bound to the run's spend, so a job's logged spend is never below its bill (review A finding 9; the coordinator's ruling 2 for T103, point 14). A refused resume stops the job at once through its `stop()`. The job's `Lv01Result` has LV-01's shape (`runs` by replicate, `report`, `refused`), and the job process reads it from the last child. A killed run and its resumed continuation are one run against the line.
8. **Fixture jobs for every kill point** (`legs/lv02.test.ts`): `mid`, `b4`, `b3` and `appr` at their K, end to end over T44's recorded exchanges, egress denied, the census empty, admitted at cost zero over a fixture journal built in the case in the round journal's form (T100e's `fixtureAdmission`, with LV-01's six and LV-03's two admissions written ended), never a copy of the committed round journal. Each reads `report.ok` and each trial's status, never the job's status alone. This is AC8's fixture mode for this scope; `c02c`'s fixture job is T103e's.
9. **ADR-434:** the jobs and their one-case form, `Lv01Job.cell`, the input, the envelope, the request shapes, the four aims, the step. It builds on ADR-392, ADR-396, ADR-400, ADR-409, ADR-415, ADR-419, ADR-420, ADR-423, ADR-431, ADR-432 and ADR-433.

## Refusal codes (no new code; ruling 1 for T103, point 4)

The line check and a re-run past an allowance reuse `budget_insufficient` (`["HUMAN-H7", "rerun"]`, `["line", "LV-02"]`); a body past the bound `bounds_exceeded`. Any other refusal an aim meets is a registered code the composition already answers. If one needs a new code, stop: the coordinator writes the operator point.

## Out of scope

- The engine child, the gate and the kill step: T103. The eval subject's resume: FIX.18.
- The crash-matrix readings, the writers and the failed append group: T103b. INJ-02e, -02s, -02t, -02n and the scope records: T103c. INJ-02i, -02k, -02l, -02o: T103d. CELL-02c's construction, the HOST cells and the per-job entries: T103e. The rows and predicates: T103f. The evidence, claims, AC9 and the pre-flight: T103g. The paid runs: T103h.

## Acceptance criteria

- [ ] AC1 — The jobs and their admission: `LV02_JOBS` is the five jobs of deliverable 1, 23 runs, reserving USD 6.90; each admits at cost zero over the fixture journal; a re-run draws its own cell's allowance with failed attempts counted, and one past it is refused `budget_insufficient ["HUMAN-H7", "rerun"]`. Mutants: `Lv01Job.cell` ignored (`c02c` draws LV-02's allowance, and the case fails); a kill-point job at K = 6; the re-run flag dropped. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The envelope and the requests: every run binds `maxIdenticalToolErrors` 5 with every other limit `default@1`'s; every request of E1 and of each resuming child asks reasoning `off`, and a body past 90,000 bytes is refused before dispatch in each; `appr`'s ask parks with its channel, stays pending across the kill and is approved in the resuming child; no `shell` is asked. With `Lv01Job.cell` and the hooks unset, LV-01's and LV-03's fixture runs are unchanged. Mutants: the envelope hook dropped; reasoning unset in the resuming child; the body bound dropped from the resuming child's slot; `appr` asking for `shell`. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The aims, each where deliverable 6 places it: B3 after the marker commits with the command started; B4 after the edit is applied with its settle uncommitted; mid-step after `model.call.requested` and its reservation, before `model.call.completed`; the approval at its request's commit. Mutants: the B3 aim before the inner `exec` (no marker); the B4 aim before the inner `writeFile`; the mid-step aim after `model.call.completed`; the adapter option dropped. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The step: each replicate is killed once at its aim, by the handle, and resumed in the next child on its case's inputs, its trial scored; each kill's snapshot is checked; the job's `Lv01Result` has LV-01's shape. Mutants: the score read from the job's status alone (a refused resume would then read `completed`); a trial resumed in the same child; the resuming child's replicate left unmapped (its requests refused `not_admitted`); the aim re-armed on the resume; a step with no cost; the resuming child built without the job's eval bound (its sweep's resume, or for `appr` its approval's takeover, is refused `eval_operation_unmapped`, the trial unscored, and the case fails); the cut-off call's charge left out of a mid-step run's spend where P11 found `spendOf` omits it. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — AC8 for this scope: the four kill-point fixture jobs end to end, egress denied, the census empty, each trial scored, a complete fixture report for T103a's scope. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — ADR-434; D-T103-1 takes its close note (met in part); D-T36-3 and D-T77a-2 take notes (the mid-step aim built at fixture; their live legs T103h's). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T103 no requirement id, and this insert stamps none. The rows these aims serve close at `live-executed` only in T103h's runs.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (a killed run and its continuation are one run; no fact after a terminal), **enforced safety by default** (current authority at resume), **live-first acceptance** (an unscored trial is never a pass), **library of parts** (public imports only), **secrets** (fake credentials only).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | admission, the HUMAN-H2 precondition, the cap and the share | AC1 (over T100c's cases) | the job's cell ignored |
  | each cell's allowance, failed attempts counted | AC1 | the re-run flag dropped |
  | LV-02's line of 20 and CELL-02c's 3 | AC1 | a kill-point job at K = 6 |
  | the envelope, the tariff and the body bound in every child | AC2 | the bound dropped from the resuming child |
  | reasoning `off` across a resume | AC2 | reasoning unset in the resuming child |
  | the key only in the sidecar | T103's AC4 (reused) | — |
  | an aim lands where it is placed | AC3 | each aim moved |
  | a resumed trial is scored, read by `report.ok` and its status | AC4 | the job's status read alone |

- **T101e's and T102's findings, applied** (ruling 1, point 3): reasoning `off`; the ≤100K tariff and the 90,000-byte bound, with P11's post-resume body reading; the per-job entries close the job's engine (ADR-428 decision 10) in T103e; every reading asserts `report.ok` and each trial's status; no aim calls `glob` or `grep` (D-T101e-6).
- **Host safety:** FIX.15's worker START, rule 5, for every case: per-test roots, no real home, no wall-clock sleep, fake credentials only, no network beyond loopback. A fixture case kills only an engine child it started, by its handle, over the fixture backend (P-B). No real-backend case is planned here unless T103's named cut moved T103's real case and P4 here.
- **Points left to the worker:** the ordinals of the aims' scripted calls; the edit's target file in each case; the module split between `lv02.ts` and the step; how the resuming child answers `appr`'s approval through the public path.
- **Stop clauses:**
  - an aim needs a package change or a private import;
  - an additive option beyond `Lv01Job.cell` (named in the PR) is needed;
  - FIX.18's binding does not let the resuming child's start-up sweep resume a subject on its case's inputs at fixture, or the runner's next start meets `sweep_pending` despite FIX.18's wait (a finding, never a workaround);
  - a post-resume request body past 90,000 bytes at fixture;
  - a new refusal code.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | jobs, `Lv01Job.cell`, input, envelope, requests | 70 | 40 | 374 | 319 |
  | the four aims | 90 | 60 | 510 | 435 |
  | the kill-and-resume step (the eval bound in each resuming child, the spend over every segment, the stop on a refused resume) | 65 | 55 | 408 | 348 |
  | the fixture jobs per kill point (`legs/lv02.test.ts`) | 0 | 150 | 510 | 435 |
  | **Total** | 225 | 305 | 1,802 | 1,537 |

  - **Checkpoint:** after the jobs, the step and the mid-step and B4 aims with their fixture jobs green, measured; stop past 1,350 (priced about 1,292 at 3.4 to that point). The named cut, which only the coordinator takes, at this checkpoint if the measure calls for it (ruling 2 for T103, point 11), moves the `appr` aim, its request shape and its fixture job (about 75 raw, 255 at 3.4) to T103d, beside INJ-02o, which rides it; for about 1,547 here. If T103's named cut moved T103's real case and P4 here (about 187 at 3.4; about 1,989 with it), the coordinator takes this cut with it (about 1,734). The size includes review A's finding 6 (about 30 raw: the resume mode's use, the spend over every segment, the stop on a refused resume).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-169, SD-170, SD-171 (T100), SD-188 (T44, through FIX.7), SD-189 (T46), SD-077 (T73). **Owned:** none of T103's; ADR-434 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
