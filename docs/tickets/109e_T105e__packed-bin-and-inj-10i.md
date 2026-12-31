# T105e — The packed `bin` over the production composition, INJ-10i and the typed exits

- **Sequence:** 109e of 148 (the fifth of T105's nine run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** FIX.24 (the production run's members, ADR-461), with the tickets that landed what it builds on: T105 to T105d (LV-10's jobs, envelopes, spend reading, cancels, guards, riders and CELL-10b, ADR-453 to ADR-460), FIX.22 (the closing group, ADR-458), T96 (the exit table, ADR-375), T96b (the live controls: SIGINT, SIGTERM, a broken pipe, `--wait-ms`, the resume by `run wait`, ADR-377), T100 (the A5 `headless()` seam, ADR-393), T100e (the shipped headless entry and the packed `bin`'s static check, ADR-399), FIX.11 and FIX.11a (the installation record, the production configuration, `productionRun` and the `bin`'s start, ADR-403, ADR-404) and T101 (ADR-409)
- **Run:** `implement-spec spec=docs/tickets/109e_T105e__packed-bin-and-inj-10i.md`
- **Gate status:** none
- **Live stage:** offline-only (gated, unpaid real-backend cases: the production composition places its runs on real `sandbox-exec`)
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Run the packed `bin` over the production composition, as a child process the harness signals by its own handle, and build INJ-10i and the typed exits on it (ruling 1 for T105, points 1 and 3, Q7; the plan's § 5 item 6; the contract's notes of 2026-12-10, 2026-12-15 and 2026-12-22):
- **The start:** FIX.11a's configured installation under a scratch `HOME`: `trust/reference-agent.json` (with FIX.24's four members: reasoning `off`, the body bound, the price table and the envelope) and FIX.11's installation record, written at run time, never committed. This is D-T96b-3's remaining evidence (the 2026-12-15 notes), beside D-T96b-1's.
- **The cancel job's `bin` steps** (`notes.md` C4): `r1` SIGINT during the first call (exit 130); `r2` an expired `--wait-ms` while the run is live (exit 7), resumed by `run wait` on a new process; `r3` a closed stdout reader (exit 141), resumed the same way. SIGTERM (exit 143) runs on the packed `bin` in this part's gated cases and in T105h's pre-flight. Every `bin` run is a `conversation` run, since the shipped entry gives a coding start no test command (ruling 1 for T105e, point 2). The `bin` runs are INJ-10i's and D-T96b-3's evidence on the production start, not scored eval subjects (Q7).
- **The typed exits:** `exitCodeOf` over every in-process run's terminal facts in every LV-10 job (REQ-DX-319, REQ-DX-537; D-T96-3, "in each LV-10 job").
- **No model, provider or non-loopback call.** The `bin`'s first call stays on the host (T105's P7).
- **The `bin`'s cases are gated real cases.** `productionRun` binds no sandbox, so the composition's own sandbox places each run (ADR-404 decision 4): real `/usr/bin/sandbox-exec` on this host. Each `bin` case is gated (`LV10_BIN_REAL=1`), run by its exported `COMMAND` under `env -i`, refusing to start while `ANTHROPIC_API_KEY` is set, with the fixture model kept on the host by P7's form, once under ADR-345's rules (one further run on a defect in its own test code; an abort recorded, never retried). The in-process cases (`exitOf`, the A5 fallback) stay in the matrix.

- **Before this ticket in the chain:** FIX.24 (109e).
- **Its insert:** re-anchored and inserted on its own at FIX.24's close, directly after its row and before T105f; its insert sets `nextTicket` to it.
- **Re-priced at its insert** (ruling 1 for T105e, point 9): the reviewed 490 raw stand, about 1,666 at 3.4 and about 1,186 at T105d's measured 2.42. The table's last column is re-read at that rate.
- **Re-anchored at 0f9d228f** (FIX.24's close; ruling 1 for T105e, `docs/planning/work/_coordinator/2026-12-31-T105e-ruling-1.txt`, SHA256 `01c890b12efc1065d465e0d51b8b7b177f81ccb1bf48c38409a5cd5f2554d010`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **The entry** (`src/headless-entry.ts`): `runHeadlessProcess` builds its `HeadlessIO` with the two signals, the broken pipe and `kernel.hostTimer`, and with no `task`; `startOf` reads the operator's document when no configuration is handed in code (`configuredStart`, `src/production.ts`).
  - **The production run** (`productionRun`): FIX.24's members `runs.reasoning`, `runs.maxRequestBytes`, `runs.prices` and `runs.envelope`, the last bound with the table's digest into both shipped definitions (`src/engine.ts`; ADR-461). No sandbox and no verification is bound.
  - **The exits:** `EXIT_TABLE` (`src/headless-exit.ts:25`) and `exitCodeOf` (:154); the drain bound of 10,000 ms (`src/headless-dispatch.ts`; ADR-377).
  - **The start-up sweep:** `launch` answers `sweep_pending` until it ends, and its refusals are told to nobody (T105d's OPEN FINDINGS line).
  - **The child's landed form** (`test/headless-bin.test.ts`): `child` with `bin` and `configured`, `contained` (:151), the denial's record on stderr (`test/fixtures/headless-denial.mjs:59–73`). T105's P7 (`test/lv10-prechecks.test.ts:315`) reads the `bin`'s line 11 and the sidecar's empty environment.
  - **The cancel job:** `LV10_JOBS`' `cancel`, form `bin-then-in-process` (`legs/lv10.ts:58`), which `runLv10Job` refuses `not_admitted`; `LV10_PLACEMENT` (`legs/lv10-cancel.ts:44`) keeps r1 to r3 for this part; r4 `mid-stream` and r5 `mid-tool` are T105a's, the eval's trials 1 and 2 (ruling 2 for T105, point 6), whose mapping you read from `runLv10Job`'s step order as landed; `lv10Spend` (`legs/lv10-spend.ts`).
  - **The A5 seam** (`legs/seams.ts:137`) and the HOST form that reopens a store with no engine of the job's (`legs/lv01-host-job.ts:412`).
  - **FIX.22** (ADR-458): a run's terminal group settles and lists what it leaves open.
  - **The numbers:** ADR-462 is this part's; FIX.24 measured 1,131 lines, about 4.9 times its raw, most of it schema and cases; the second rate here is T105d's, 2.42.
- **This contract's base:** ruling 1 for T105e; ruling 1 for T105, points 1, 3, 5 and Q2, Q7; ruling 2 for T105, points 1, 4, 5 (C4, C11, C15) and 6; the split's notes §§ 1, 3, 7 (C3, C4, C11, C15) and 12.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105e (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), points 1, 4, 5 and 6; the split's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§§ 1, 3, 7), whose ADR numbers are lower than landed.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4 (LV-10's row) and §3.4.2; the rows REQ-DX-319, REQ-DX-320, REQ-DX-537 and REQ-DX-128 with their Appendix A hooks (by script); U2's exit table as REQ-DX-319 cites it.
- **Leg sources:** `live-legs.csv` line 11; `leg-amendments-r1.csv` line 92.
- **T105's contract,** with its amendment notes, whose notes of 2026-12-10 (T96b's dispatcher), 2026-12-15 (T100e's entry; FIX.11 and FIX.11a) and 2026-12-22 (ADR-409's `bin`-path rows) bind this part; FIX.11a's contract; FIX.24's.
- **Code:** the re-anchor's list.
- **Records:** DEFERRALS D-T105-1, D-T96-3, D-T96b-1, D-T96b-3 and D-T101e-4.
- **ADRs:** ADR-375, ADR-377, ADR-393, ADR-399, ADR-403, ADR-404, ADR-409, ADR-453, ADR-454, ADR-458 and ADR-461.
- **Chain notes** (living, no pin): T96, T96a, T96b, T100, T100e, FIX.11, FIX.11a, FIX.19, FIX.22, T105 to T105d, FIX.24.

## In scope — deliverables

1. **The configured installation** (`packages/reference-agent/test/legs/lv10-bin.ts`; the worker names it): a scratch `HOME` per `bin` run's world, holding `trust/reference-agent.json` written at run time from the job's inputs (its `runs.limits`, `workspace`, `admission` (`unattended`, no channel), `capabilities` and `tariff` from T101c's `haiku.ts`, and FIX.24's members: reasoning `off`, the 90,000-byte bound, T101c's table and the `cancel` job's envelope, the last two reaching the run through the conversation definition `createReferenceEngine` builds (ADR-461): USD 0.30 and `maxIdenticalToolErrors` 5, T105's `LV10_ENVELOPES`, D-T101e-6) and FIX.11's installation record, both owner-only, never in a committed file. The configured model endpoint is the leg's (`HAIKU_5_5`).
2. **The `bin` as a child** (FIX.11a's `test/headless-bin.test.ts` form over the packed `bin`): spawned by the harness with an explicit environment (the allowlist; a fake key in every case here), its handle kept; signalled only by that handle; its stdout read line by line; a bounded wait on every read (no wall-clock sleep in a case). Its first model call stays on the host by P7's form, held until the signal or the expired wait; a resuming `bin` process (`run wait`) starts with P7's answering form (T44's recorded exchange served on the host by the same route), since a held call would leave the resumed run without a terminal record. Neither form leaves the host, and P7's form lets the composition start `/usr/bin/sandbox-exec` (T96b's `headless-denial.mjs` refuses every child process but the target manifest's helpers, `test/fixtures/headless-denial.mjs:59–73`). Every `bin` case asserts the `bin`'s own network record (FIX.11a's `contained` form, `test/headless-bin.test.ts:151–157`: no attempt beyond loopback) and the sidecar's from the run's own `egress.request.decided` records (nothing forwarded beyond loopback), since no preload reaches the sidecar (forked with an empty environment and no `execArgv`, `sdk/src/defaults/sidecar.ts:87–89`) and the broker's upstream connect is its own (`egress/src/broker.ts:398–406`); P7's forms act on the `bin`'s model transport (the host `fetch` it binds, `bin/heniochos-cli.mjs:11`), before any request reaches the broker.
3. **The controls** (T96b's facts: a signal before the run's first turn reads `failed`, `cancel_reason_uncaptured`, so each signal waits for stdout's `model.call.requested`):
   - **SIGINT** (`cancel` r1): exit 130; the run's terminal `cancelled` from its own record (REQ-DX-320's cancellation), within the 10 s drain bound;
   - **SIGTERM** (this part's gated cases and T105h's pre-flight): exit 143, the same reading;
   - **`--wait-ms`** (`cancel` r2; INJ-10i): expiring while the run is live, a nonterminal result, exit 7, no cancel (resumable suspension); then `run wait <run>` on a new `bin` process, whose start-up sweep resumes the run, observed to its terminal record;
   - **a closed stdout reader** (`cancel` r3; INJ-10i): the reader closed before the first record; `heniochos-cli: stdout/detached` on stderr, no result, exit 141 (detach), the drain leaving a resumable suspension; then `run wait` resumes it, as r2.
4. **The typed exits** (`exitOf`; REQ-DX-319, REQ-DX-537): `exitCodeOf` (`src/headless-exit.ts:154`) over each in-process run's terminal facts in every LV-10 job, recorded per run beside the run's terminal, an incomplete or unknown result nonzero; the `bin` runs' real exit codes beside them.
5. **The cancel job's form** (Q7): five steps of one leg job: steps 1 to 3 the `bin` processes (each paced by the job, one `bin` process at a time with its resume, STOP-PAID read before each), not eval subjects; steps 4 and 5 T105a's in-process eval subjects. In the matrix, in memory and in the command's fixture mode, steps 1 to 3 run their controls through T100's A5 `headless()` seam in process over the leg's slot (`legs/seams.ts:137`), since the packed `bin` places its runs on real `sandbox-exec` (C15); the packed `bin`'s steps run only in this part's gated cases, T105h's pre-flight and T105i's paid job, and each report names the form per cell. Each `bin` run's spend is read by T105's `lv10Spend` over a model-free composition reopened on that run's scratch home in T101c's HOST form (`legs/lv01-host-job.ts:412`), since `lv02Spend`'s form reads an engine's store and content (`legs/lv02.ts:167`) and the job process holds no `bin` engine, so the job's spend covers every run. It reads in the spend rule's order (ruling 2 for T105, points 1 and 6): `r1`'s SIGINT cuts the run's first call in process, so that call is charged its `budget.usage.consumed` bound (output `estimated`, `cost_usd` `unpriced`, the meter's reserved money bound), an estimated part of the job's spend, never unknown, and the job does not hold on it; `r2`'s and `r3`'s calls left open by the exiting process are charged by the resume's `budget.reservation.released` at their bound when `run wait` resumes them; every other call by its priced record.
6. **The `bin`-path observations** ADR-409 names for this production start (REQ-DX-315, REQ-DX-317, REQ-DX-318, REQ-DX-301, REQ-DX-311, LV-01's rows run in process at T101e): each read on the `bin` runs and recorded in the ADR and the leg report as an observation for T121 and REC.2, never an LV-10 claim.
7. **The readings** (`legs/lv10-bin.test.ts` for the in-process cases; `test/lv10-bin-real.test.ts`, gated, for the packed `bin`'s): each control on the packed `bin` over the production composition under a scratch `HOME` on real `sandbox-exec`, egress to loopback only by P7's form, the census empty; the resumes; the typed exits over T105 to T105d's fixture jobs in the matrix.
8. **The ADR** (ADR-462): the configured installation's form, the child and its handle, the controls and their timing, the resumes and the definition they run, `exitOf`, the cancel job's form, the observations, and P7's form. It builds on ADR-375, ADR-377, ADR-393, ADR-399, ADR-403, ADR-404, ADR-409, ADR-453, ADR-458 and ADR-461.

## Refusal codes (no new code; ruling 1 for T105, point 3)

Each exit is a row of T96's table; each refusal a registered code. If one needs a new code, stop.

## Out of scope

- The `bin` file and its static check: unchanged (FIX.24 corrected its header comment). The production run's members: FIX.24. A test command for the `bin`'s coding start: never here (OPEN FINDINGS).
- The in-process cancels: T105a. The paid `bin` runs: T105i. CELL-10c and the GATE-LIVE-1 half: T121.

## Acceptance criteria

- [ ] AC1 — The configured installation: the packed `bin` starts over the production composition from the scratch document and record, and refuses as T100e's with neither. Mutant: the document written world-readable (the start refuses `config_invalid` at `["config","mode"]`, as FIX.11a reads it). *(deterministic · layer: engineered; a gated real case on the fixture model, never claimed live)*
- [ ] AC2 — SIGINT and SIGTERM by the child's handle after `model.call.requested`: exits 130 and 143, the run `cancelled` from its own record within the drain bound. Mutants: the signal sent before `model.call.requested` (the run reads `failed`, `cancel_reason_uncaptured`, and the case fails); a signal sent to any process but the child's handle (refused by the harness's own check). *(deterministic · layer: engineered; a gated real case on the fixture model, never claimed live)*
- [ ] AC3 — INJ-10i: `--wait-ms` exits 7 with no cancel, and a closed reader exits 141 with the detach line; each run then resumed by `run wait` to its terminal record. Mutants: the resume skipped (the run stays suspended, and the case fails); `--wait-ms` given as a request member (refused by T96's schema). *(deterministic · layer: engineered; a gated real case on the fixture model, never claimed live)*
- [ ] AC4 — The typed exits: every in-process run of T105 to T105d's fixture jobs mapped by `exitCodeOf`, an incomplete or unknown result nonzero. Mutant: a `failed` terminal mapped 0. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The cancel job's form: five steps, the three `bin` steps outside the eval and the two in-process trials scored as the eval's trials 1 and 2; the job's spend covers every run in the spend rule's order, `r1`'s cut call at its `budget.usage.consumed` bound, estimated, never unknown. Mutants: a `bin` step counted as an eval trial (the eval's K assertion fails); `r1`'s cut call read as unknown (the job holds before `r2`, and the case fails). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The ADR; D-T105-1 takes its close note (met in part); D-T96-3 and D-T96b-1 take notes; D-T96b-3 takes its met-in-part note (gated real cases). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (the production composition's default-on sandbox and broker; no wrapper or sandbox the leg adds), **secrets** (the document and record under a scratch home only; a fake key at fixture), **live-first acceptance** (never a false success: an unknown result nonzero), **library of parts** (the packed `bin`, public entries only), **one ledger identity**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the harness signals only its own child, by its handle | AC2 | a signal to another process |
  | a signal after the run's first call reads `cancelled` | AC2 | the signal before `model.call.requested` |
  | a resumable suspension is resumed by `run wait` | AC3 | the resume skipped |
  | never a false success | AC4 | a `failed` terminal mapped 0 |
  | the `bin` runs are not eval trials | AC5 | a `bin` step counted as a trial |
  | a `bin` run cut by a signal never holds the job | AC5 | `r1`'s cut call read as unknown |
  | the `bin` and its sidecar attempt nothing beyond loopback | AC2, AC3 | a `fetch` to a TEST-NET literal added in the `bin` child, its signal already aborted (T103's `dial` form: recorded, nothing sent, and the case fails); a store copy with one `egress.request.decided` forwarded beyond loopback (refused by the check) |

- **T101e's to T104's findings, applied:** reasoning `off` on the production path through FIX.24 (D-T101e-4); the ≤100K tariff with the body bound; the readout line form; every reading asserts each run's terminal kind and reason; no step calls `glob` or `grep`.
- **Host safety:**
  - FIX.15's worker START, rule 5, for every case: per-test roots, a scratch `HOME` per `bin` world, no real home, no wall-clock sleep (bounded reads), fake credentials only, no network beyond loopback (P7's form);
  - the harness signals only the `bin` child it spawned, by its own handle, and kills nothing else; a stray child at a case's end is a failure, never killed by name; after each gated case T103's `teardown` (ADR-345; `legs/lv02-kill.ts:343`) runs over the scratch home's fence rows, stopping only a group that registry recorded and its start time confirms, recording any other;
  - real `/usr/bin/sandbox-exec` only in the gated `bin` cases (the production composition's own sandbox), run by their `COMMAND` under `env -i`, never with a key, under ADR-345's rules; P7's fallback (a refusing transport) runs the same way.
- **Points left to the worker:** the files' names; the drain and read bounds within T96b's; P7's form as read.
- **Stop clauses:**
  - the `bin` file's calls or T100e's static check would change;
  - a control needs a package change (FIX.24's members were the only production change);
  - a stray process the harness did not start is found, or a signal would reach one;
  - a new refusal code.
- **Size** (raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.42 |
  |---|---:|---:|---:|---:|
  | the configured installation and the child (P7's holding and answering forms, the network record and its check) | 90 | 50 | 476 | 339 |
  | SIGINT and SIGTERM | 40 | 40 | 272 | 194 |
  | `--wait-ms`, the closed reader and their resumes | 50 | 50 | 340 | 242 |
  | `exitOf` over every job's runs | 30 | 20 | 170 | 121 |
  | the cancel job's form, its spend in the rule's order and the observations | 70 | 35 | 357 | 254 |
  | the teardown after each gated case | 5 | 10 | 51 | 36 |
  | **Total** | 285 | 205 | 1,666 | 1,186 |

  - **Checkpoint:** after the configured installation and the signal exits green, measured; stop past 1,050 (priced about 950 at 3.4 to that point, with the shared support). The named cut, which only the coordinator takes, moves the two resume cases (`run wait` after `--wait-ms` and after the closed reader; about 50 raw, 170 at 3.4) to T105h if T105h's own cut is taken without T105g's (about 1,598; 1,734 with T105f's), else to T105i (about 1,462 without T105h's cut). **With T105g's and T105h's cuts taken** (this part's with them, with or without T105f's), they go to T105i, never T105h: T105i then reads about 1,590 at its own re-price of about 3.0 (1,802 at 3.4), and if the measured rate T105i would be re-priced at is past about 3.3, this cut is left untaken (ruling 2 for T105, point 5, C11; `notes.md` § 5 and § 12). Taken, it leaves about 1,496 here.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (real-sandbox work: the gated `bin` cases), with typecheck and lint forced (the drafter's notes C15).
- **Shared decisions consumed:** SD-167 (T96), SD-169 to SD-171 (T100). **Owned:** none; the ADR records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
