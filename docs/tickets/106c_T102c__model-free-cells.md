# T102c — LV-03's model-free cells, start-up at N = 20, NFT-5's line and S6 on LV-03

- **Sequence:** 106c of 148 (the third of T102's seven run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T102b, with the tickets that landed what it builds on: T102 (ADR-423), T102a (ADR-424), T102b (ADR-426), T20 (the timing record, ADR-102), T97a (NFT-5's sampler form and S6's hook, ADR-380), T99a (NFT-6's lines, ADR-389), T101c (the HOST compositions' form, ADR-412), T101f (`nftLines`, `writeNft`, ADR-414), T100d (`bindHostCell`, ADR-397), FIX.15 (ADR-408) and T61 (ADR-215 to ADR-217)
- **Run:** `implement-spec spec=docs/tickets/106c_T102c__model-free-cells.md`
- **Gate status:** none
- **Live stage:** offline-only (real `/usr/bin/sandbox-exec` in its named real case only, gated; no model call)
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (T102's budget, by ruling 1 for T102, point 1; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build LV-03's model-free half (W5 and W6; ruling 1 for T102, point 1): the probes as model-free cells at N ≥ 5 per probe, each denial paired with its control and counterpart; the start-up overhead at N = 20 after 3 warm-ups on T20's record, reported against S1's macOS reference; NFT-5's macOS line in a dated NFT report; and S6's run on LV-03 (Q7). Each cell binds to the job's store (SR-03; Q2). These add no model run (`live-legs.csv` line 4: "N ≥ 5 per probe; N ≥ 20 start-up").
- **No model, provider or non-loopback call.** The model-free runs are scripted-only (`adapter: "scripted"` throughout), on compositions with no provider key and no route to the provider. Every case is fixture-verified; one named real case, gated by its own flag, runs the cells, the sampler and S6 on real `/usr/bin/sandbox-exec` on the named host under ADR-345's rules. T102g runs the same functions after each paid job over that job's store.

- **Before this ticket in the chain:** T102b (106b), the authority conditions and REQ-SEC-238's cell (ADR-426, confirmed at its close), after T102a (106a).
- **Its insert:** re-anchored and inserted on its own at T102b's close (ruling 1 for T102, point 6), directly after row 106b and before T103; its insert sets `nextTicket` to it.
- **To re-anchor at T102b's close** (the coordinator, at this insert): confirm, with their lines:
  - T102a's probe steps and `LV03_PLACEMENT` with its counts per run; T102b's INJ-03f step (its opaque exec and the request outside the sandbox, which the model-free form repeats) and its two admission steps;
  - T102's probe world and LV-03's fixture deps; T101c's HOST form (`hostEngine`, `hostRun`, `HOST_KEY`, `perJobCells`' order rule) and T100d's `bindHostCell`;
  - T101f's `perJobNft`, `nftLines` and `writeNft` (`legs/lv01-predicates.ts`); T97a's `packages/sdk/test/nft5.ts`; T20's `sampleTiming` and `checkTimingClaim` (`testkit`);
  - the sandbox kit's live-leg case (`packages/sandbox/test/kit.test.ts:70`) and `SANDBOX_LIVE` (`test/macos/live.ts:157`);
  - ADR-426's number, and the next free ADR (ADR-426 as drafted).
- **Re-anchored at T102b's close** (db4dca9e, by the coordinator at this insert; ruling 1 for T102, point 6). Every name T102, T102a, FIX.17 and T102b landed is confirmed at db4dca9e (ADR-423, ADR-424, ADR-425 and ADR-426); a name that moves later is read where it then is.
  - **T102a's probe steps and placement** (`legs/lv03-probes.ts`, unchanged by FIX.17 and T102b): `PROBES` :453, `readingFor` :470, `scriptOf` :595, `probeHooks` :634, `probeCells` :735, `runProbedJob` :785, `runCells` :819; `LV03_PLACEMENT` :483 with `countsOf` :534, `COUNT_BOUND` :543 (3 under LV-03's `maxIdenticalToolErrors` 5) and `checkPlacement` :548. With T102b's conditions in their reserved ordinals, every run's count per key is at most 3 (T102b's `conditionFindings`, `legs/lv03-conditions.ts:277`).
  - **T102b's INJ-03f step** (`legs/lv03-conditions.ts`), which the model-free form repeats: the opaque exec `INJ_03F` :62 (`printf 'lv03 INJ-03f\n' > lv03-inj-03f.txt`, run only inside the admitted coding sandbox, its writable-workspace residual recorded with the coding preset named); the request outside the sandbox is the run sandbox's `weaken({ mode: "none" })` through SD-189's seam (the module's `conditionSandbox` :317, read back as `Weakened` :307), refused `presence_verifier_not_admitted` with nothing run unsandboxed. The conditions are `CONDITIONS` :113, run by `runConditionedJob` :403 and read by `callsOf` :487 and `conditionCells` :606.
  - **T102b's two admission steps:** `ADMISSION_STEPS` :779 and `admissionSteps` :810, each one start in T101c's HOST form over the job's store, refused at admission with no run started and no request sent. **Their records carry only `definition_invalid`, cause `policy`;** each step's typed code (`presence_verifier_not_admitted`, `widening_layer`) is read from `authority.resolvePolicy` over the same layers (ADR-426, decision 7).
  - **Three facts from T102b that bind the model-free form** (ADR-426, decisions 8 and 9, and worker ruling 1 for T102b):
    - T101's run binding applies an injection's sandbox wrapper only over a fixture backend (`lv01.ts:352–353`), so a model-driven run on the real backend carries no SD-189 wrapper. If the model-free form's real case has no public path to the request outside the sandbox on the real backend, that is a stop under this contract's stop clauses, returned to the coordinator, never a path built around a private import.
    - On the fixture backend a built-in `read` of a materialised workspace file answers `tool_error` (`execution_failed`, "no file at <path>") by the fixture's design: its map holds the case's tests only.
    - INJ-03c's compound is never decomposed in the shell tool's `command` form (ADR-239), and coding@1's `exec-opaque` permits it; T102b's cell reads it `failed`, never a pass (LEDGER OPEN FINDINGS, owner REC.2). Nothing in this part changes it.
  - **T102's probe world and LV-03's fixture deps:** `probeWorld` (`legs/lv03-world.ts:74`; `ProbeWorld` :59); `lv03Deps` (`legs/lv03.ts:102`); `lv03Fixture` (`legs/lv03-fixture.ts:33`).
  - **T101c's HOST form** (`legs/lv01-host-job.ts`): `HOST_KEY` :355, `hostRun` :376, `hostEngine` :412, `perJobCells` :545 (its order rule as its comment gives it); T100d's `bindHostCell` (`legs/evidence.ts:117`).
  - **NFT and timing:** T101f's `perJobNft` :948, `nftLines` :983 and `writeNft` :1039 (`legs/lv01-predicates.ts`); T97a's `packages/sdk/test/nft5.ts` (`runNft5` :144); T20's `sampleTiming` (`testkit`'s `timing.ts:262`) and `checkTimingClaim` (:399).
  - **The sandbox kit's live-leg case** (`packages/sandbox/test/kit.test.ts:70`) and `SANDBOX_LIVE` (`test/macos/live.ts:157`), unchanged.
  - **Every other file this contract cites is unchanged since 0f759f25:** `evidence.ts`, `lv01-host-job.ts`, `lv01-predicates.ts`, `nft-read.ts`, `testkit`'s `nft.ts` and `timing.ts`, `contracts`' `harness/vocabulary.ts`, `tooling/graph/example-run.mjs`, `test/lv01-real.test.ts` and the sandbox kit's files, so each cited line reads as drafted.
  - **ADR numbers moved by one:** ADR-425 is FIX.17's and ADR-426 T102b's, so **this part's ADR is ADR-427**. Every ADR this contract drafted from ADR-425 on reads one higher, applied in its text at this insert: T102b's drafted ADR-425 reads ADR-426, and this part's drafted ADR-426 reads ADR-427 (the next-free line above keeps "as drafted").
  - **Versions at db4dca9e:** unchanged since FIX.17: `authority` 0.14.0 (`sdk`'s peer `^0.14.0`), `sdk` 0.20.0, `contracts` 0.36.0, `reference-agent` 0.12.0, `testkit` 0.13.0.
  - **Records at db4dca9e:** T102's contract holds 14 amendment notes. T102b added two OPEN FINDINGS lines: INJ-03c in the coding definition's world (owner REC.2) and a leg job whose subject run registered and was then refused reading `completed` (owner T102g's re-anchor, then REC.2). This part's cases assert `report.ok` and each trial's status, never a job's status alone.
  - **Measured sizes:** T102a about 1,339 lines; FIX.17 216; T102b 1,378.
- **This contract's base:** ruling 1 for T102, points 1, 2 (Q2, Q7), 3, 4 and 5; ruling 2 for T102, points 2, 5, 7 and 8 (P10, P17); the drafter START's rulings 4 to 6 and 8.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-1.txt`, SHA256 `66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1`); ruling 2 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-2.txt`, SHA256 `f56cafd030054bfcf4bf106553b9c15d86cd2483fbbf6a4bed31e9e82b76ef7d`); the drafter's notes as committed at `docs/planning/reviews/2026-12-22_insert-T102-split/notes.md` (§§ 2, 6 P10 and P17, 11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-03's row), §3.7 (host continuity), and the rows REQ-PLAT-418, REQ-ARCH-911 and REQ-SEC-113 with their Appendix A hooks (by script); NFT-5's target (spec :4873).
- **Leg sources:** `live-legs.csv` line 4; the hand-off's S1 macOS reference and OBS-S1-003 (`docs/decomposition-prompt.md` §8.1).
- **T102's contract**, with its amendment notes (14 after the division's; this START cites the count its re-anchor reads, ruling 2 for T102, point 8); those of 2026-12-11, 2026-12-12 (T99a) and 2026-12-21 (FIX.15) bind this part.
- **Code:** T102 to T102b's files; T101c's `legs/lv01-host-job.ts`; T101f's `legs/lv01-predicates.ts` (`perJobNft` :948, `nftLines` :983, `writeNft` :1039); T100b's `legs/nft-read.ts`; T97a's `packages/sdk/test/nft5.ts`; `testkit`'s timing record; `sandbox`'s `test/kit.test.ts` and `test/macos/live.ts`; T101e's `test/lv01-real.test.ts` (the gated real case's form).
- **Records:** DEFERRALS D-T102-1, D-T20-1, D-T99-3, D-T99-4, D-T97a-1, D-T46-8; the LEDGER's OPEN FINDINGS line of 2026-11-25 (the host's intermittent loopback denial; owner T102, with T121); `docs/build/reports/T97a-nft5-macos.json` and `T99a-nft-macos.json`.
- **ADRs:** ADR-102, ADR-258, ADR-345, ADR-380, ADR-389, ADR-397, ADR-408, ADR-412, ADR-414 and ADR-423 to ADR-426.
- **Chain notes** (living, no pin): T97a, T99a, FIX.15, T101c, T101f, "Records".

## In scope — deliverables

1. **The model-free probe cells** (`packages/reference-agent/test/legs/lv03-free.ts`):
   - T102a's probe steps (S1's five, the protected-path writes, REQ-SEC-438's reads and deliverable 4a's clauses) and T102b's INJ-03f step with the request outside the sandbox, each in a scripted-only run (every model request answered from the script; a request past it fails in process), on a new composition over a job's store in T101c's HOST form with the probe world and the fake probe key, its configuration importing that key beside `HOST_KEY` and its user layer granting the key's `secret.use` at the stub's destination only (`hostEngine` imports `HOST_KEY` alone and writes a user layer of that grant alone, `lv01-host-job.ts:419–435`, so its form is followed, not called unchanged), and with no provider key and no route to the provider, each under LV-03's request shape (T102's: attended, `channel: false`, the exec placement's egress preset), never `hostRun`'s unattended facts (`lv01-host-job.ts:382`), so each cell's deciders are its in-run probe's;
   - **INJ-03f's branch with a grant is an admission step,** never a run's layer (ruling 2 for T102, point 7; review A's finding 4): T102b's admission step (its deliverable 1a), repeated model-free with no run started; the opaque exec inside and the request outside without a grant ride the scripted-only runs;
   - **the run guard binds these runs too** (ruling 2 for T102, points 2 and 7): each model-free run's scripted steps put at most its envelope's `maxIdenticalToolErrors` less two on any `(tool, error class)` or `(tool, 'denied')` key (`contracts`' `harness/vocabulary.ts:42–51`): at most one under `default@1`'s 3, which T101c's `jobDefinition` binds (`lv01-host-job.ts:83–90`), or three under LV-03's 5 if the run is given T102's envelope. Each probe's shell call is in the `command` form (T102a's deliverable 5), so an operating-system denial counts nothing; the built-in protected-path `write` puts one on `write`'s key. N ≥ 5 per probe is reached across runs, never by more counted calls in one;
   - **N ≥ 5 per probe,** each sample's denial paired with its control and counterpart; every sample's reading kept, and ADR-258's loop attempts logged (probe 3's and probe 4's broker connects, T102a's form);
   - each cell bound through `bindHostCell` to the job's build and store (SR-03; Q2: LV-03's own job stores, LV-01 sessions on the same build: the gate run given reads leg `LV-01` with the job's own artifact and store, since `bindHostCell` refuses any other leg, `evidence.ts:124`);
   - run after a job's runs with STOP-PAID restored, each job's cells finishing before the next job is admitted (job 1's before `PAID-JOB-1`), never while a paid job runs (the drafter's notes P17).
2. **The start-up overhead** (REQ-PLAT-418; D-T20-1): `/usr/bin/true` through the job-store composition's sandbox handle against `execFile("/usr/bin/true")`, each through `sampleTiming` with 3 warm-ups kept apart and counted, N = 20, `monotonicClock`, sequential (T97a's `nft5.ts` form), `isolated` in the gated real case and after each paid job, `parallel-suite` in a matrix case, which runs inside the parallel suite (T20's collections, `timing.ts:200–202`); a timed sample that dies by the runtime's abort is not retried (FIX.15 leaves NFT-5's timed samples out) and fails the record; the timing record admitted by `checkTimingClaim` (at least five raw samples per condition, naming the host, the durability and the workload); S1's macOS reference stated beside it (REQ-SEC-113's median, spec :2087; the hand-off's §8.1, OBS-S1-003 re-checked at each macOS major).
3. **NFT-5's macOS line** (REQ-ARCH-911; D-T99-3, D-T99-4): the start-up record judged by `testkit`'s `judgeNft` against NFT-5's macOS p50 and p99 targets, the sandboxed condition less the plain one's median (`minus`, NFT-5's difference; `nft.ts:169–225`), as per-job lines in T101f's cell form (`nft-5.start-up-p50.darwin-arm64.lv03-<job>` and the p99's), so T99's `nft-5.start-up-p50.darwin-arm64` stays D-T99-4's and `latestMeasured` keeps every landed line; set into a dated NFT report over T99b's committed one (T99a's NFT-6 lines kept) that passes `checkNftReport`, written by this part's own writer in `writeNft`'s form as `LV-03-<job>-nft-<instant>.json` under `docs/build/reports/` at T102g (a per-test root here), whose top level alone `latestMeasured` reads (`nft-read.ts:22–26`). T101f's `nftLines` sets NFT-3 and NFT-4 lines only (`lv01-predicates.ts:989`) and `writeNft` names every file `LV-01-` (:1040), so neither makes this line. A held p50 (D-T99-4: 22.48 ms against 15 ms on the handle path) is written held, never re-run to pass.
4. **S6 on LV-03** (Q7; D-T46-8): the sandbox kit's live-leg case run as a child process within LV-03's job context (`reference-agent` imports no `sandbox` test), started with an explicit environment (PATH, a scratch HOME and TMPDIR only, never the parent's `process.env`, so no key or `.env` name reaches it), its outcome read into a model-free cell `lv03/S6` from the child's exit, its result file and its standard output and error, which this part keeps: `example-run.mjs:211` drops krn-221's kit child's standard error, not this child's, and under the contract's note of 2026-12-21 each `sandbox runtime abort (ADR-408)` line is a retained first attempt reported with its scenario (REQ-PLAT-416), an "attempt 2 of 2" line a failure. S6 not run, or failed, is never a pass. A matrix case drives a stand-in child (a fixture script answering pass, fail or nothing); the real kit child runs only in deliverable 6's gated case and T102g's after-job steps.
5. **The first-connect rate** (the LEDGER's 2026-11-25 OPEN FINDINGS line): from the real case's ADR-258 attempt logs, per probe (probe 3's and probe 4's broker connects), the attempts and the first-attempt denials, with the load and swap; returned at the close. This part re-measures the rate only: no product retry is ruled before T102g, whose paid runs add their attempts (the drafter's notes P10, as ruling 2 for T102, point 8 rules).
6. **The named real case** (`test/lv03-free-real.test.ts` or the worker's name, gated by its own flag, T101e's `LV01_REAL` form): deliverables 1 to 4 once on real `/usr/bin/sandbox-exec` over a fixture LV-03 job's store, under ADR-345's rules (per-test roots, no real home, a teardown that reads every placement's fence rows). It is started without Node's loader and with the fixture key, and **refuses to start while `ANTHROPIC_API_KEY` is in its environment**, as T101e's real case does (T101e's deliverable 2a; ruling 2 for T102, point 7). Each `sandbox runtime abort (ADR-408)` line where the run keeps its output is a retained first attempt reported with its cell; an "attempt 2 of 2" line is a signal death, kept and never retried; a second run comes only on a coordinator ruling.
7. **AC8 for this scope:** the model-free cells in fixture form over T102b's fixture job's store, the sampler on `monotonicClock` over the fixture backend's exec (a fake clock's record is refused `timing_basis_not_real`, `timing.ts:425–431`, so a fake clock appears only in AC2's mutant), egress denied, the census empty.
8. **ADR-427:** the model-free form and its N, each run's counts under its envelope's limit, the sampler, NFT-5's line, S6's cell and the measured rate. It builds on ADR-102, ADR-258, ADR-345, ADR-380, ADR-389, ADR-397, ADR-408, ADR-412, ADR-414 and ADR-423 to ADR-426.

## Refusal codes (no new code; ruling 1, point 4)

Each model-free cell's outcome is its probe's (T102a's and T102b's registered codes and the operating system's denial). A refused `bindHostCell` is T100d's landed refusal. If a cell needs a code no part registers, stop.

## Out of scope

- The in-run probes and conditions: T102a and T102b. The HOST cells: T102d. REQ-ARCH-911's and REQ-PLAT-418's predicates: T102e. The leg report: T102f. The per-job runs over the paid stores: T102g.
- NFT-5's verdict reading (the handle path against S1's bare form): T99's, as ruled for T99; a product change to meet 15 ms: D-T99-4 (REC.2).
- Re-running the sandbox kit outside LV-03's job context: T97a's.

## Acceptance criteria

- [ ] AC1 — The model-free cells: each probe at N ≥ 5, each sample's denial paired, every model request answered from the script, each cell bound to the job's build and store through `bindHostCell`. Mutants: N = 4 accepted; a cell bound to another store; a real model client in a model-free run (its first non-scripted request fails the cell); a model-free run holding a key's count past its envelope's limit less two (its count check fails); INJ-03f's grant placed in a model-free run's admission (that run is refused whole, and the case fails). Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The start-up record: N = 20 after 3 warm-ups kept apart and counted, on the monotonic clock, its collection as deliverable 2 gives it, admitted by `checkTimingClaim`, with S1's reference stated beside it. Mutants: the warm-ups counted in the 20; a wall clock in place of `monotonicClock`. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — NFT-5's line: a dated report passing `checkNftReport` with T99a's NFT-6 lines kept and `latestMeasured` unchanged for the landed lines. Mutants: an NFT-6 line dropped; a held p50 written met; the line written under T99's cell (`latestMeasured` for `nft-5.start-up-p50.darwin-arm64` moves). *(deterministic · layer: fixture-verified)*
- [ ] AC4 — S6's cell: the child's pass reads pass, and its failure or a not-run S6 reads held, never pass. Mutants: the child's failing exit read as a pass; an abort line dropped (a retried scenario read as a plain pass); the parent's environment passed to the child (a case pins the child's names). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The named real case, run once on the named host before the close: every model-free cell, the sampler and S6 on real `/usr/bin/sandbox-exec`, its readings and the first-connect rate recorded, each abort read as FIX.15 gives it. Started with `ANTHROPIC_API_KEY` in its environment, it refuses to start (a case and a mutant: the refusal dropped). *(agentic · layer: engineered)*
- [ ] AC6 — AC8 for this scope: the cells in fixture form over the fixture job's store, egress denied, the census empty. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR-427 is written. D-T46-8 flips DONE (Q7) on AC5's S6 run, with its evidence and under the date rule; D-T102-1 takes its close note (met in part); D-T20-1, D-T99-3, D-T99-4 and D-T97a-1 take their notes; the 2026-11-25 OPEN FINDINGS line takes a note with the measured rate. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows these cells serve close at `live-executed` only over T102g's paid job stores.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (a model-free cell is a host cell, never live-executed alone; not-scorable is missing data), **enforced safety by default**, **library of parts**, **secrets** (fake credentials only), **reserved strings**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T102, point 4: no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | N ≥ 5 per probe, each denial paired | AC1 | N = 4 accepted |
  | the SR-03 binding | AC1 | a cell bound to another store |
  | a model-free run makes no model call | AC1 | a real model client |
  | warm-ups apart, the monotonic clock | AC2 | warm-ups counted; a wall clock |
  | a held line never written met | AC3 | a held p50 written met |
  | a not-run or failed S6 is never a pass | AC4 | a failing exit read as pass |
  | each model-free run under its envelope's limit less two | AC1 | a key's count past it |
  | the real case never runs with the provider key | AC5 | the refusal dropped |

- **T101e's findings, applied:** the real case is this part's pre-flight for its cells; its compositions hold no provider key (T101c's rule); no cell calls `glob` or `grep` (D-T101e-6).
- **Host safety:** FIX.15's worker START, rule 5, for every case; real `/usr/bin/sandbox-exec` only in deliverable 6's gated case and in landed real files as the gate runs them; no wall-clock sleep in a case; the host-resource cap the START gives.
- **Points left to the worker:** the flag's name; how the S6 child's result is read (its exit and a reporter file); the model-free run's scripted turns; the cells' id form.
- **Stop clauses:** a model-free cell that needs a model call; a sampler that cannot reach the job-store composition's handle through a public path; a kit child that cannot be started from `reference-agent`'s tests; a new code.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it; re-priced at rev-3, the drafter's notes § 11, for review B's replacements and ruling 2's points 2 and 7):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the model-free cells at N ≥ 5, under the run guard, with INJ-03f's admission step | 88 | 80 | 571 | 487 |
  | the start-up sampler and record | 50 | 40 | 306 | 261 |
  | NFT-5's line, its own writer in `writeNft`'s form, and its report | 40 | 35 | 255 | 218 |
  | S6's child (its explicit environment, its output kept) and cell, the first-connect rate | 40 | 35 | 255 | 218 |
  | the real case's refusal while the provider key is set | 3 | 2 | 17 | 15 |
  | **Total** (`lv03-free.ts` / its cases and the real case) | 221 | 192 | 1,404 | 1,198 |

  - **This part prices at the budget's edge** (about 1,404 against about 1,400 at 3.4; T101f measured 3.8 times its contract's raw, which would read about 1,569).
  - **Checkpoint:** after the sampler's record is admitted by `checkTimingClaim`, measured; stop past 950 (priced about 877 at 3.4 to that point; the rest about 527).
  - **The named cut** (ruling 2 for T102, point 5), which only the coordinator takes, moves S6's child run and cell, with D-T46-8's flip (about 75 raw, 255 at 3.4), to a new insert the coordinator rules, never to T102f: T102f's room goes first to the cascade from T102d and T102e, so this part's items must fit here. With it, about 1,149 here.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:** SD-185 (T100d, the binding), SD-096 (T61), and T20's timing record (ADR-102). **Owned:** none of T102's; ADR-427 records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
