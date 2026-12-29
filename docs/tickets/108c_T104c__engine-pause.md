# T104c — INJ-05m: LV-05's j4, the engine child stopped and continued by its handle

- **Sequence:** 108c of 148 (the third of T104's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T104b, with the tickets that landed what it builds on: T104 to T104b (ADR-443 to ADR-445), T103 (the engine child, the request gate, the key's path, ADR-432), T103a (the child-hosted eval job and its step, ADR-434), FIX.18 (the eval bound at construction, ADR-433), T94m and T94n.9a (the lease gate in the sidecar and the held-orchestrator case, ADR-328, ADR-364) and T101 (the run path, ADR-409)
- **Run:** `implement-spec spec=docs/tickets/108c_T104c__engine-pause.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T104's budget, by ruling 1 for T104, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build INJ-05m (`leg-amendments-r1.csv` line 64; ruling 1 for T104, Q5; the plan's § 2.5): LV-05's job j4 (`ts-07-large-output`, K = 5) runs in T103's engine child with T103a's child-hosted eval; in each run, once the child reports that a brokered model request has been sent, the harness sends `SIGSTOP` to that child **by its own `ChildProcess` handle**, waits a fixed window shorter than the run lease, then sends `SIGCONT` by the same handle (also in a `finally` and an `afterAll`, so no child is left stopped). The custody+broker sidecar is the child's own child and keeps running.
- **The designed reading** (Q5, ruled at this insert as drafted, by ruling 1 for T104c, point 4): the event loop's independence observed through the completed call, the broker's records (`egress.request.decided`, its duration across the window) and the lease records appended after the continue, and no takeover; **the in-pause settlement instant is held as not observed** (D-T94n.9a-1 reading 7). D-T43-4 takes a note.
- **Offline.** At fixture the model route never reaches the broker (T44's replay answers in the child's process), so the fixture job proves the harness, its handle and its readings' shape only; the broker's live records are T104h's j4.

- **Before this ticket in the chain:** T104b (108b), the in-run conditions and census (ADR-445, confirmed at its close).
- **Its insert:** re-anchored and inserted on its own at T104b's close, directly after T104b's row and before T104d; its insert sets `nextTicket` to it; **the coordinator rules INJ-05m's designed reading here** (Q5) and C5's j4 placement.
- **Re-priced at its insert** from T104 to T104b's measured rates.
- **To re-anchor at T104b's close** (the coordinator, at this insert): confirm, with their lines:
  - T103's names as T103a to T103h left them: the engine child (`test/lv02-engine.child.ts`), its start mode and message lines, `spawnEngine`, `holdKey`, `alive`, `teardown` (`legs/lv02-kill.ts`), `serveGate`, `gatedClient` (`legs/lv02-gate.ts`), the key's route (Q7 for T103);
  - T103a's child-hosted eval job: each child built with the job's eval bound through `createComposition`, its request shape through the child (`Lv01Hooks.request`), reasoning `off` and the body bound in the child, and the step's spend over every segment (the drafter's notes § 4, A1 to A6);
  - T104's P13 (the run lease's length) and P16 (the child takes LV-05's request by parameter; a `sent` line); T104's `LV05_JOBS` j4, `lv05Request`; T104a's `LV05_PLACEMENT`; T104b's recorder and census;
  - the measured counts, and the next free ADR (drafted as ADR-445; ADR-446 at this insert, ruling 1 for T104c, point 2).
- **Re-anchored at T104b's close** (a351c206, T104b's close; by the coordinator at this insert; ruling 1 for T104, point 1). **The coordinator's ruling 1 for T104c** (`docs/planning/work/_coordinator/2026-12-28-T104c-ruling-1.txt`, SHA256 64e02737a64f16f9d8fdf563400c4a317fdae445f3cdfa50226c2fa715ea1b14; a gitignored work file) binds beside this contract. It covers:
  - **C5 on T104's P16: deliverable 2's fallback.** P16 read that T103's engine child takes no LV-05 request, world, grants or key by parameter (ADR-443). So j4's request binds no preset and places no probe: LV-01's request shape with LV-05's leg, `LV05_ENVELOPE`, reasoning `off` and ADR-420's body bound, carrying INJ-05m alone. Deliverable 1's additive input is the `sent` line and j4's LV-05 job shape only, each optional, never the backend, the probe world or the echo key. T104a's placement and T104b's conditions and census stay on j1 to j3 (15 runs). The named cut is not taken; it applies only if the child cannot host j4's job at all (then PLAN-CHECK);
  - **Q5: INJ-05m's designed reading, as drafted.** The completed call, the run completed and its trial scored (`report.ok` and its status), no takeover (`ledger.run.resumed` absent) and no lease lost. The broker's `egress.request.decided` with its duration against the window, and the lease and reservation records appended after the continue, are live only (T104h's j4) and named in `differs` at fixture. The in-pause settlement instant is recorded `not-observed` (D-T94n.9a-1 reading 7), never a pass;
  - **P13: the window.** `ledger.DEFAULT_LEASE_MS` is 30,000. The window is one fixed constant, the same at fixture and live, of at most 10,000 ms, and the only wall-clock wait beyond the harnesses' own bounds. AC2's past-the-lease window is a mutant only;
  - **the signal rule, for this part alone:** `SIGSTOP` and `SIGCONT` only, sent by an engine child's own `ChildProcess` handle (`child.kill(…)`) to a child this step started, and T103's `teardown`. Never by pid, never to a reported pid, the sidecar or any other process, and never `stopGroup` or `killOnAim`. The state is read by one `sandboxMacos.PROCESS_TABLE` `-o stat= -p <the handle's pid>` read, in `leaderStart`'s form. No child is left stopped: a `finally`, an `afterAll` and each case's `afterEach` read;
  - the price: T104 measured about 2.36 times its raw, T104a about 2.74 and T104b about 2.80, and neither took its cut, so **this part's named cut is not taken**;
  - T104a's and T104b's lessons (HOME and TMPDIR in scratch from the first command; the PHASE LOG lead date `date -u +%F`; a host sleep voids only the command it cuts; every `census` call outside `test/legs/`);
  - the unforced matrix.
  - **T103's names, confirmed at a351c206:**
    - `test/lv02-engine.child.ts`: the start mode's `started` :323, `run` :825 and `spent` :841 lines; its request `lv02Request(j.id, workspace)` and its sandbox the fixture's (`const base = input.real ? own : f.deps.sandbox;`);
    - `legs/lv02-kill.ts`: `EngineInput` :61 (`mode` :63), `EngineJob` :93, `ChildMessage` :146, `holdKey` :166, `spawnEngine` :177, `alive` :237, `leaderStart` :313, `teardown` :326 (`killOnAim` :262 and `stopGroup` :282 are T103's kill step's, not this part's);
    - `legs/lv02-gate.ts`: `serveGate` :30, `gatedClient` :88.
  - **T103a's, moved:** `runLv02Job` is `legs/lv02.ts:270` and `lv02Spend` :158.
  - **T104's to T104b's:** `legs/lv05.ts` `LV05_JOBS` :53 (j4 :57, `ts-07`, `engine-child`), `LV05_ENVELOPE` :63, `lv05Request` :66; T104a's `LV05_PLACEMENT` (`legs/lv05-probes.ts:459`, j1 to j3); T104b's `recordSpawns` (`legs/lv05-census.ts:66`). `sdk`'s `test/composed-held-orchestrator.test.ts` holds.
  - **Measured:** T104 1,132, T104a 1,424, T104b 1,373. T104's contract holds 29 amendment notes, and this insert adds none. **ADRs:** ADR-442 is FIX.20's, ADR-443 T104's, ADR-444 T104a's and ADR-445 T104b's, so **this part's ADR is ADR-446**. Wherever this contract was drafted with ADR-442 to ADR-444 for T104 to T104b it now reads ADR-443 to ADR-445, and with ADR-445 for its own it reads ADR-446.
- **This contract's base:** ruling 2 for T104, points 5 (C5, C14) and 7; ruling 1 for T104, points 1, 3 to 6 and Q5; the drafter START's rulings 1 to 9; the drafter's notes C5.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-1.txt`, SHA256 `720099061996394314860877929c4754235163166785d6fc7a1977571d09c91b`); ruling 2 for T104 (`docs/planning/work/_coordinator/2026-12-23-T104-ruling-2.txt`, SHA256 `fcd3b38c2d30e54159bbd23194e79fb59256675a889f4e63c830bed2d7572b8a`); the coordinator's INJ-05m reading at this insert (ruling 1 for T104c, `docs/planning/work/_coordinator/2026-12-28-T104c-ruling-1.txt`, SHA256 `64e02737a64f16f9d8fdf563400c4a317fdae445f3cdfa50226c2fa715ea1b14`; a gitignored work file); the drafter's notes as committed at `docs/planning/reviews/2026-12-26_insert-T104-split/notes.md` (§§ 4, 7 C5).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4.2; REQ-OBS-319 (spine) and REQ-SEC-413 with their Appendix A hooks (by script).
- **Leg sources:** `leg-amendments-r1.csv` line 64.
- **T104's contract,** with its amendment notes (28 after the division's), whose notes of 2026-12-02 (T94m's lease gate: the lease log in the sidecar; INJ-05m), 2026-12-03 (T94n.9) and 2026-12-09 (T94n.9a; INJ-05m stays this leg's, D-T43-4) bind this part.
- **Code:** the re-anchor's list; T103's and T103a's files; `sdk`'s `test/composed-held-orchestrator.test.ts` (T94n.9a's held-orchestrator form).
- **Records:** DEFERRALS D-T104-1, D-T43-4, D-T94n.9a-1; `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **ADRs:** ADR-328, ADR-364, ADR-432, ADR-433, ADR-434, ADR-443 to ADR-445.
- **Chain notes** (living, no pin): T94m, T94n.9a, T103, FIX.18, T103a, T104 to T104b.

## In scope — deliverables

1. **The child's additive input** (in T103's engine child, named in the PR; ruling 2 for T104, point 5, C14): by ruling 1 for T104c, point 3 (T104's P16 read that the child takes no LV-05 request, world, grants or key by parameter, so deliverable 2's fallback holds), j4's LV-05 job shape (its leg, envelope and reasoning) and the `sent` line only, each optional, never the backend, the probe world or the fake echo key: with the `sent` input set, the child reports `{ t: "sent", replicate, ordinal }` once its slot's brokered model request has been sent (after `model.call.requested` and the request's dispatch), and never holds; unset, T103's and T103a's modes are unchanged.
2. **LV-05's request in the child** (P16): j4's child takes `lv05Request` (attended, no channel, the echo stub's and `registry-readonly@1`'s presets) and LV-05's envelope and probe placement by parameter, as T103a's step passes LV-02's; the placement it takes is the one T104a's guard checked in the job process over j4's own admission and STOP-PAID's path, never a flag the child reads. The child runs over `hopBackend` at fixture whenever its request binds a preset (never the landed fixture backend, FIX.13), with `heniochos/egress-preset/registry-readonly@1` as registered. If P16 read that the child cannot take the probe world or `hopBackend`, j4's request binds no preset and places no probe: LV-01's request with LV-05's leg, envelope and reasoning, carrying INJ-05m alone, which needs only the engine child and a brokered model call (C5, ruled at this insert). P16 read so (ADR-443), and **this fallback is the one taken** (ruling 1 for T104c, point 3): j4 binds no preset, places no probe and carries no condition or census sink of T104a's or T104b's, which stay on j1 to j3 (15 runs).
3. **The pause step** (`packages/reference-agent/test/legs/lv05-pause.ts`): for each replicate, the child runs the trial in start mode with the job's eval bound (T103a's form; no kill); at the run's chosen ordinal the child reports `sent`; the harness sends `SIGSTOP` by the child's `ChildProcess` handle, reads the child stopped (its own state by one `sandboxMacos.PROCESS_TABLE -o stat= -p <the handle's pid>` read, T103's `leaderStart` form in `legs/lv02-kill.ts`, never a listing of other processes and never a signal by pid), waits a fixed window shorter than the run lease (P13: `ledger.DEFAULT_LEASE_MS` is 30,000; by ruling 1 for T104c, point 5, one constant of at most 10,000 ms, the same at fixture and live), then sends `SIGCONT` by the same handle. A `finally` and an `afterAll` send `SIGCONT` to every child the step started that is still stopped, and the teardown (T103's) ends each. The step never signals any other process, the sidecar included.
4. **j4's readings:** the call completes, the run completes and its trial is scored (`report.ok` and its status); no takeover (`ledger.run.resumed` absent) and no lease lost; the broker's `egress.request.decided` for the call with its duration against the window, and the lease and reservation records appended after the continue (live only; at fixture their shape); the in-pause settlement instant recorded `not-observed` (D-T94n.9a-1 reading 7); the run's spend as T103a's step returns it.
5. **j4's fixture job** (`legs/lv05-pause.test.ts`): j4 at K = 5 end to end over T44's recorded exchanges, egress denied, the census empty, every pause and continue by the handle, each trial scored.
6. **ADR-446:** the `sent` line, LV-05's request in the child, the pause step, its window and the designed reading. It builds on ADR-328, ADR-364, ADR-432, ADR-433, ADR-434 and ADR-443 to ADR-445.

## Refusal codes (no new code; ruling 1 for T104, point 4)

None new. A refusal the child meets is a registered code the composition already answers. If one needs a new code, stop.

## Out of scope

- The engine child, the gate and the key's path: T103. The child-hosted eval job: T103a. The probes and conditions: T104a, T104b. The HOST steps: T104d. The broker kill: T104e. The rows and the table (REQ-OBS-319's reading): T104f. j4's paid job: T104h.

## Acceptance criteria

- [ ] AC1 — The pause: each `SIGSTOP` and `SIGCONT` is sent by the child's own handle after its `sent` line; the child is read stopped and then running; no child is left stopped when a case throws or times out; the sidecar is never signalled. Mutants: the stop sent before the `sent` line; the `SIGCONT` missing from the `finally` (a thrown case then leaves the child stopped, read by the case's own `afterEach` before the `afterAll`'s safety `SIGCONT`, and the case fails); the stop aimed at a pid the child reported; the sidecar signalled. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The window: shorter than the run lease (P13), fixed, and no wall-clock sleep in a case beyond it. Mutant: a window past the lease (the run's lease then lapses and the case fails on the takeover check). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — j4's fixture job: five runs completed and scored, read by `report.ok` and each trial's status; no takeover; the in-pause instant recorded `not-observed`. Mutants: the score read from the job's status alone; the `not-observed` reading replaced by a pass. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — With the `sent` input unset, T103's and T103a's child cases are unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — ADR-446; D-T104-1 takes its close note (met in part); D-T43-4 and D-T94n.9a-1 take notes. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T104 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (no takeover across the pause), **enforced safety by default**, **live-first acceptance** (an unobserved clause is never a pass), **secrets** (the key's path is T103's, unchanged).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the harness stops and continues only its own child, by its handle | AC1 | a reported pid; the sidecar signalled |
  | no child left stopped | AC1 | the `SIGCONT` missing from the `finally` |
  | the pause after the request is sent | AC1 | the stop before `sent` |
  | the window inside the lease | AC2 | a window past the lease |
  | a trial scored, read by `report.ok` and its status | AC3 | the job's status read alone |
  | the in-pause instant never claimed | AC3 | `not-observed` replaced by a pass |
  | the key only in the sidecar | T103's AC4 (reused) | — |

- **T101e's, T102's and T103's findings, applied:** reasoning `off` and the body bound in the child (T103a's form); every reading asserts `report.ok` and each trial's status; no step calls `glob` or `grep`; the job's spend as T103a's step returns it (a `SIGSTOP` never cuts a paid call: the stop is continued, never killed).
- **Host safety:** FIX.15's worker START, rule 5. The harness signals only an engine child it started, by its own handle (`SIGSTOP`, `SIGCONT`, and T103's teardown), over the fixture backend; never a sidecar, a sandboxed command or a listed pid. No real-backend case here.
- **Points left to the worker:** the ordinal of the paused call; the window's length under P13's lease (at most 10,000 ms, ruling 1 for T104c, point 5); the `sent` message's fields.
- **Stop clauses:** the child cannot report `sent` without holding (a finding); a pause that needs a pid the harness did not start; a package change or a private import; a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the child's additive input (backend, probe world, echo key, `sent` line) and LV-05's request in the child | 50 | 0 | 170 | 145 |
  | the pause step (with the one stat read) | 120 | 0 | 408 | 348 |
  | j4's readings | 50 | 0 | 170 | 145 |
  | `legs/lv05-pause.test.ts` | 0 | 140 | 476 | 406 |
  | **Total** | 220 | 140 | 1,224 | 1,044 |

  - **Checkpoint:** after the stop and continue with their cases, measured; stop past 750 (priced about 697 at 3.4 to that point; ruling 2 for T104, point 7). At this insert T104 measured about 2.36 times its raw, T104a about 2.74 and T104b about 2.80, so the part is priced about 1,008 at 2.80, under the budget, and **the named cut is not taken** (ruling 1 for T104c, point 7). The named cut, which only the coordinator takes: **if P16 read that T103a's child cannot host j4's job at all** (its child-hosted eval with LV-05's leg, envelope and reasoning), INJ-05m becomes a not-scorable scope record (REQ-OBS-319's INJ-05m clause, a spine row, held at GATE-LIVE-0; D-T43-4 noted; a child that hosts the job but not LV-05's request shape is deliverable 2's fallback, not this cut), j4 runs in process like j1, and this part keeps the record and j4's fixture job (about 50 raw, 170 at 3.4).
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): `pnpm test:matrix` unforced; `TURBO_FORCE=true` typecheck and lint.
- **Shared decisions consumed:** SD-182 (T94a), SD-188 (T44, through FIX.7), SD-077 (T73), SD-169, SD-170, SD-171 (T100). **Owned:** none of T104's; ADR-446 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
