# FIX.25 — `run wait` reads past a driver stop until the start-up sweep has ended

- **Sequence:** 109g (a contingent fix, confirmed by T105e's probe) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T105f, with the tickets that landed what it changes or builds on: T96a (the headless client's run path and `run wait`, ADR-376), T96b (the live controls and the resume through the CLI, ADR-377), FIX.18 (the engine plane's `swept`, ADR-433), T95a and T95b (the reference engine's surface), FIX.11a and FIX.24 (the production start and its members, ADR-404, ADR-461) and T105e (the packed `bin`'s harness and the reading, ADR-462)
- **Run:** `implement-spec spec=docs/tickets/109g_FIX.25__run-wait-reads-past-a-driver-stop.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.25 is a contingent fix at chain row 109g, directly after T105f and before T105g, so before LV-10's pre-flight (T105h) and its paid jobs (T105i). **T105e's probe confirmed the gap** (ADR-462; ruling 2 for T105e, points 1 to 3), and that ruling moved T105e's two resume cases here. **Ruling 1 for FIX.25 binds beside this contract** and governs where the two differ.

**What it fixes.** A drained run is meant to be resumed by the next invocation: `run wait <run>` opens an engine over the same store, whose start-up sweep resumes the run (ADR-377 decision 9; REQ-DX-320). The composed engine does not await that sweep (`sdk/src/defaults/composed-engine.ts:783–806`), and the client stops at a suspended head at once (`src/headless.ts:325–328`). So `run wait` reads the run's suspended head before the sweep's `ledger.run.resumed`, exits 7, and closes the engine, whose drain ends the sweep. ADR-376 decision 7 states that stop. T96b's cases pass because each starts its wait only after the resumed run has reached its model request, which no operator's process can do.
- **On the packed `bin`** (T105e, one start and one `run wait`): the wait exited 7 at once with `observed: suspended`, appended nothing, asked no model and started no sandbox.
- **At fixture** (T105e): a wait sent at once exited 7 five times in a row; the same run, its next engine left alone, was resumed by the sweep and completed.

**The fix:** `run wait`, and a `run` whose start is replayed, read on past a suspension that a driver stop left, until the engine's start-up sweep has ended. Then it reads the run once more and stops where the records stand.
- It adds no mutation: `run wait` stays an observation, and the sweep, with its own gate, lease and order, stays the only thing that resumes a run.
- A run the sweep does not resume still exits 7, once the sweep has ended.
- A parked run and a run that waits on an approval or another wait stop the read as today.

- **Before this ticket in the chain:** T105f (109f), confirmed at its close.
- **Its insert:** at T105f's close, directly after row `109f` and before T106's row; T105g's row then follows it. Its insert sets `nextTicket` to it. T105g is inserted at this fix's close.
- **Re-anchored at be9af0fe** (T105f's close; ruling 1 for FIX.25, `docs/planning/work/_coordinator/2026-12-31-FIX.25-ruling-1.txt`, SHA256 `7ba22cd283ec87dcb6685e4ffd45e1fe9b411d493218d3bdd4fca0591be3af48`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **The client** (`src/headless.ts`): `isAnswered` (:280), `observe` (:292), `followed` (:343) and `waited` (:461). No package source has changed since d9bf023d, where § Load's lines were read.
  - **T105e's harness** (`legs/lv10-bin.ts`): `installed`, `bin`, `controlled`, `spendAt`, `seamStep`, `binStep`, `outsideSteps` and `trialConditions`; its denial is `test/fixtures/lv10-bin-denial.mjs`, and its gated cases `test/lv10-bin-real.test.ts`.
  - **T105f's collector** (`legs/lv10-collect.ts`) reads the `cancel` job's steps as T105e left them: where a step now ends at its run's terminal, its case changes with it, named in the PR.
  - **The numbers:** ADR-464 is this part's; T105f measured 1,721 lines, 3.74 times its raw, the second rate here.
- **This contract's base:** ruling 1 for FIX.25; ruling 2 for T105e; ADR-462.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for FIX.25 (the re-anchor block names it); rulings 1 to 3 for T105e (`docs/planning/work/_coordinator/2026-12-31-T105e-ruling-1.txt`, SHA256 `01c890b12efc1065d465e0d51b8b7b177f81ccb1bf48c38409a5cd5f2554d010`; `docs/planning/work/_coordinator/2026-12-31-T105e-ruling-2.txt`, SHA256 `3cdb3511b7ab04d0f3c7ee60947dd9c9ec11ee608eeaf7783b2d7bf3b0a7c503`; `docs/planning/work/_coordinator/2026-12-31-T105e-ruling-3.txt`, SHA256 `e455a257c601c3dbd57aed0cde217666a610e0051d52a007b65bda25a7103edc`).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): the rows REQ-DX-319, REQ-DX-320 and REQ-PLAT-315 with their Appendix A hooks (by script).
- **Contracts:** T105e's (`109e_T105e__packed-bin-and-inj-10i.md`), its deliverables 2 to 5 and AC3.
- **ADRs:** ADR-376 (decision 7), ADR-377 (decisions 5, 7 and 9), ADR-404, ADR-433, ADR-461 and ADR-462.
- **Code** (`reference-agent` unless named): `src/headless.ts` (`isAnswered` :279–286, `observe` :292–337, `followed` :343–366, `waited` :461–478), `src/engine.ts` (`ReferenceEngine` :147–161, the frozen engine :590–620); `sdk`'s `src/defaults/roles.ts` (`LiveEngine` :86–95, :447–453), `live.ts` (`swept` :211–256) and `composed-engine.ts` (:165–166, :783–806, :1168–1185); `ledger`'s `src/sweep.ts` (read only); `contracts`' `DRIVER_STOPS` (`src/run/vocabulary.ts:193`, read only); `test/headless.test.ts`, `test/headless-dispatch.test.ts`, `test/headless-support.ts`, `test/legs/lv01-conditions.ts` (:294), and T105e's modules.
- **Chain notes** (living, no pin): T96a, T96b, FIX.18, FIX.24, T105e.

## In scope — deliverables

1. **The sweep's end, made public.** `LiveEngine` (`sdk/src/defaults/roles.ts:86–95`, built at :447–453) gains one read, a promise that settles once that engine's start-up sweep has ended, however it ended (the plane's `swept`). `ReferenceEngine` gains the same read over the `LiveEngine` its connections use. It never rejects, carries no report, and is settled where there is nothing to sweep. The worker names it.
2. **The read past a driver stop** (`src/headless.ts`), for `run wait`, and for a `run` whose replayed start observes a drained run (its receipt is answered before the handler, `kernel/src/engine.ts:198–217`):
   - **When:** the head is `suspended` and its suspension names a `driverStop`. The wait stops there only if the sweep had ended before the read that found that head began: the end is sampled before each read, never after it, since the page's writing and the approvals' denial come between. The rule reads the suspension's own body, never a list of the client's own.
   - **What:** the observation goes on, as it does while the run is live, until a new record, `d`'s first stop, or the sweep's end. Once it has gone on past a driver stop, it reads the committed records once more after the sweep's end and stops where they stand, a head that reads `running` included (7): a resume can commit `ledger.run.resumed` and exit recording nothing (`kernel/src/kernel.ts:3069–3103`), and nobody then drives the run. One exception: where the client's own denial was accepted, that answer's takeover drives the run, and a `running` head is read on as a live run's. An observation that met no such head before the sweep ended is as landed: a settled sweep never ends it.
   - **What does not change:** a fresh `run`'s observation (its start is refused until the sweep has ended), `run inspect`, a parked head, a suspension with no `driverStop`, the approvals' denial, a signal's cancel and its drain bound, a broken pipe, and `--wait-ms`, whose expiry during this read exits 7 as it does on a live run. The exit table is unchanged.
   - **No second read of the same head:** the wait on the sweep's end is one promise, with no timer and no poll, and a frame still awaited when it settles is kept for the next wait.
3. **The cancel job's steps 2 and 3** (T105e's form): each gains its resume, `run wait` on a new process with a bounded `--wait-ms`, over the same scratch home, observed to the run's terminal record. In the matrix they run in process through the A5 `headless()` seam, as T105e's steps do; the seam gains the `run wait` command line, its held client holds the first call only, and the resumed call has a scripted answer. The spend is read once, after the resume. What a step reads before its resume is unchanged. The job's spend then covers the resumed run's calls too, by `lv10Spend` as landed: a call the drain cut at its `cut` part, the resumed run's by their priced records. On the packed `bin`, step 3's first process sent no call (its reader is closed before the first record, so the host's stop comes before the first turn; ruling 3 for T105e, point 1), so its resume makes the run's first call.
4. **Two gated real cases** (`test/lv10-bin-real.test.ts`, beside T105e's four): the packed `bin`, its first call held, stopped by `--wait-ms` in one and by the closed reader in the other; then `run wait` on a new `bin` process with P7's answering form, started at once, to `completed` and exit 0. A real resume's fence reads the process table (`sandbox/src/macos/spawn.ts:20`), so the denial passes `/bin/ps` by its exact path and records it, only under a query member of its own that the resuming process alone is given, never by the answering form: `test/legs/lv10-bin.test.ts` (T105e's) holds it refused under `?exchange=`. The denial's header comment is corrected with it: it names a `form` query that the code never reads (`exchange` alone selects the answering form).
5. **The ADR** (ADR-464): the read past a driver stop and its bound (the sweep's end, which is no time bound: the sweep may first drive other runs to their exits, one held on an approval among them, so only `--wait-ms` or a signal bounds the wait in time); why the client sends no `runs/resume` (an observing command gains no mutation and no `run.control` authority; the sweep already owns the order, the lease and the gate) and why no harness hold stands in for it; the public read; the packed `bin`'s reading. It amends ADR-376 decision 7 by its last sentence, ADR-377 decision 7 ("Reading on") and its consequence, by a driver stop's suspension read before the sweep has ended, and ADR-377 decision 9 by the cases that no longer need the resumed run to be under way.
6. **The versions:** `sdk` 0.21.2 → 0.22.0 and `reference-agent` 0.13.0 → 0.14.0, as `pnpm api` and `pnpm semver` size them, with `reference-agent`'s peer range on `sdk` moved to `^0.22.0`; the target manifest's version and digest recomputed after the method reproduces the landed digest (FIX.11a's form). The worker names each move.

## Refusal codes (no new code)

None is added or changed.

## Out of scope

- Any change to the sweep, the kernel, the resume or the drain. The start-up sweep's refusal is told to nobody (an OPEN FINDINGS line, REC.2's): a wait on such a run exits 7 at the sweep's end, and says no more than that.
- A CLI form that resumes a run by name, or one that unparks it.
- A run whose driver died without a recorded stop. Its wait reads on as a live run's does today.
- The `bin`'s `coding` start (OPEN FINDINGS); every `bin` run here is a `conversation` run.
- LV-10's pre-flight and paid runs: T105h and T105i.

## Acceptance criteria

- [ ] AC1 — `run wait` started at once on a new engine over a drained run's store observes `ledger.run.resumed` and the terminal record, and exits 0, with no `runs/resume` sent; so does the drained run's own `run` sent again with its operation id. The case never waits for the resumed run first. Mutants: the read past dropped (exit 7 at the suspension); the client sending `runs/resume` (a mutation in the recorded calls). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — A drained run that the sweep does not resume exits 7 once the sweep has ended, nothing appended by the wait; the sweep's end is held by the case, and the wait has not settled before it. So does a run whose resume committed `ledger.run.resumed` and exited recording nothing (`running`, 7). Mutants: the sweep's end not awaited; the end read only at a suspended head, so the second run's wait never ends (a counted number of event-loop turns, then an assertion that it settled). *(deterministic · layer: fixture-verified)*
- [ ] AC3 — While the sweep is held: a parked head and a suspension with no `driverStop` exit as today, at once; `--wait-ms` expires with exit 7, and nothing is cancelled; SIGINT sends one `runs/cancel`, which the engine may refuse while the sweep holds its one slot. Mutant: the rule widened to every suspension. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The records written at the sweep's end are read: a run whose terminal record and the sweep's end come together exits by its terminal, never 7; and so where both come after the page that ended at the suspension was read and before the stop test (stdout held past the client's queue, or the denial's answer held). Mutants: the last read dropped; the sweep's end sampled after the read. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The cancel job's steps 2 and 3 end at each run's terminal record, and the job's spend covers both parts of each run. Mutants: the resume skipped (the run stays suspended); the resumed call left out of the spend; step 3's zero first part read as unknown (a run whose stdout is closed before its first record, T105e's zero-cost case, then resumed). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — On the packed `bin`: a run left by `--wait-ms` and one left by a closed reader are each resumed by `run wait` to `completed`, exit 0, with no network attempt beyond the host's answer. *(deterministic · layer: engineered; two gated real cases on the host-answered model, never claimed live)*
- [ ] AC7 — The ADR written; the version moves and the target digest named; D-T96b-1 and D-T105-1 noted; T105e's OPEN FINDINGS line closed by its own rule. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. REQ-DX-320's C0 slice is stamped at T96b; its live evidence is LV-10's (D-T96b-1).

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (an observing command gains no authority), **live-first acceptance** (never a false success: a run not resumed still exits 7), **one ledger identity** (the exit follows the committed records), **library of parts** (public imports only), **secrets** (a fake key at fixture).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | a wait started at once reads the resumed run to its end | AC1 | the read past dropped |
  | an observing command sends no mutation | AC1 | the client sending `runs/resume` |
  | a run not resumed still exits 7, bounded by the sweep | AC2 | the sweep's end not awaited |
  | only a driver stop is read past | AC3 | the rule widened |
  | the last records are read before the stop | AC4 | the last read dropped |
  | a head read before the sweep's end is never the stop | AC4 | the end sampled after the read |
  | an undriven `running` head ends the wait | AC2 | the end read only at a suspended head |
  | the resumed calls are in the job's spend | AC5 | the resumed call left out |

- **Host safety:** T105e's rules stand (its START and rulings): real `sandbox-exec` only in the two gated cases, each run once by an exported command of their own, which selects these two and none of T105e's four, with `env -i`, a scratch `HOME` and a fake key, refusing to start while `ANTHROPIC_API_KEY` is set; every `run wait` bounded; no signal but to the case's own child by its handle; no network beyond loopback.
- **Points left to the worker:** the public read's name; the cases' files.
- **Stop clauses:**
  - the fix needs a change to the sweep, the kernel, the resume, the drain or `contracts`;
  - a landed case changes its result (T96a's and T96b's, `test/legs/lv01-conditions.ts`'s wait among them). One support change is allowed: `fixtureRun`'s engine (`test/headless-support.ts:206–214`) gains the new read, settled by default, with frames that can stay open and records a case can reveal. Under it `test/headless-approvals.test.ts:225–255` and `test/headless-output.test.ts:172–254, 300–317` keep their results, the driver stop at :245 still `suspended`, 7;
  - `run wait` would have to send a mutation;
  - a resumed `bin` run needs a child process other than `sandbox-exec`, the sidecar and `/bin/ps`.
- **Size** (raw lines at 3.4 with T105f's measured 3.74 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 3.74 |
  |---|---:|---:|---:|---:|
  | the public read, `sdk` and `reference-agent` | 12 | 13 | 85 | 94 |
  | the read past a driver stop | 38 | 104 | 483 | 531 |
  | the cancel job's two resumes and their spend | 25 | 25 | 170 | 187 |
  | the two gated real cases | 10 | 30 | 136 | 150 |
  | the versions | 5 | 5 | 34 | 37 |
  | **Total** | 90 | 177 | 908 | 999 |

  - **Checkpoint:** after the read past a driver stop with AC1's to AC4's cases green, measured; stop past 700 (priced about 568 at 3.4 to that point). No cut: T105h's pre-flight needs the whole of it.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (a FIX ticket), with typecheck and lint forced.
- **For T105h and T105i:** the live job's steps 2 and 3 start their `run wait` as soon as the first process has exited, with no hold and a bounded `--wait-ms`.
- **Shared decisions consumed:** SD-167 (T96), SD-169 to SD-171 (T100). **Owned:** none; the ADR records this fix's decisions.
- **Paid execution:** none.
