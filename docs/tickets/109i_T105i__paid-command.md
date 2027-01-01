# T105i — LV-10's paid command

- **Sequence:** 109i of 148 (T105i, after T105h.1: a run-time insert of T105's by the coordinator's ruling 1 for T105, divided from the paid runs by ruling 1 for T105i, point 1) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T105h.1, with the tickets that landed what it runs: T105 to T105h.1 (ADR-453, ADR-454, ADR-459, ADR-460, ADR-462, ADR-463, ADR-465, ADR-466 and ADR-467), FIX.21 to FIX.25 (ADR-456 to ADR-458, ADR-461, ADR-464), T104h (LV-05's launcher and job file, ADR-452), T103h (LV-02's, ADR-441), T103 and T103a (the engine child, ADR-432, ADR-434), T102g (the job's helpers, LV-03's launcher and job file, ADR-431), T101e (the command's form, ADR-415 to ADR-421), T100c (the leg jobs, ADR-396) and T98 (live job control, ADR-384)
- **Run:** `implement-spec spec=docs/tickets/109i_T105i__paid-command.md`
- **Gate status:** none
- **Live stage:** offline-only. It builds the command that T105i.1's paid jobs run, and makes no paid call
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Build the one command that LV-10's paid jobs run from, and prove its guards at fixture: the reviewed T105i's deliverables 1 and 2, with AC2 and AC1's jobs (ruling 1 for T105i, point 1). The paid runs are T105i.1's, so none of their lines stands under this part's size.
- **No paid call.** The paid mode is built and its guards are tested, and nothing here starts it: STOP-PAID stays in place, and the round's journal is never written.
- **Its product** is a command that T105i.1 runs: `paid <job>`, `rerun <job>`, `dry <job>`, `dry-rerun <job>` and `fixture <job>`.
- **Two gaps the reviewed text left** (ruling 1 for T105i, points 3 and 4). No job reads the `token` and `cost` jobs' live ceilings: this part binds them. The packed `bin` has no live form (`legs/lv10-bin.ts` gives it a fake key, and holds its model call or answers it from a recording): T105i.1 builds one, and until then `paid cancel` is refused.

- **Before this ticket in the chain:** T105h.1 (109h.1), LV-10's real pre-flight (ADR-467).
- **After it:** T105i.1 (109i.1), inserted at this part's close: the packed `bin`'s live form, the `after-gate` and `reread` modes, AC8's committed fixture report, the pre-flight's re-run, `PAID-READY`, seven paid jobs and the records.
- **Re-anchored at 4aa34566** (T105h.1's close; ruling 1 for T105i, `docs/planning/work/_coordinator/2026-12-31-T105i-ruling-1.txt`, SHA256 `ce31d33b36a4a7cc8b98ef2186fcea3aeef9154acbb5def4a5185ef7e9fc4d8e`; a gitignored work file). It binds beside this contract, and where the two differ, it governs:
  - **T105h.1's names:** `PREFLIGHT_JOBS` (`lv10-preflight.ts:77`), `Clock` (:87), `paidFindings` (:99), `costed` (:111) and `conditioned` (:135; both private: export them rather than write them again), `preflightJob` (:187), `ENDS` (:305), `readingOf` (:404), `storeScan` (:478), `KEYS` (:502), `preflight` (:512), `problems` (:575); the held clock `CLOCK` (`lv10-real.test.ts:40`)
  - **The form:** T104h's `test/lv05-launch.mjs`, `test/lv05-launch.test.ts` and `test/lv05-job.test.ts`: `jobStart` (`lv05-job.test.ts:183`), `lineCheck` (:208), `liftedFor` (:223), `freshRoot` (:236), `timed` (:253), `dryDeps` (:261), `dryAnswer` (:266), `itemFour` (:306), `storesUnder` (:396), `logsOf` (:404), `sweep` (:419), `jobCase` (:540), `dryCase` (:973).
  - **The job's helpers:** `ALLOWLIST` (`job-support.ts:50`), `PATHS` (:52), `LIVE_LIMITS` (:59), `JOB_MS` (:67), `keepAllowed` (:83), `fixtureStart` (:94), `restore` (:109), `withLifted` (:119), `refusingDeps` (:197); `copyScan` (`copy-scan.ts:19`).
  - **The jobs:** `LV10_JOBS` (`legs/lv10.ts:54`), `lv10Input` (:64), `LV10_LIVE_CEILINGS` (:89), `LV10_ENVELOPES` (:100), `lv10Deps` (:118), `runLv10Job` (:143); `collectLv10` (`legs/lv10-collect.ts:139`), `Lv10Collect` (:72); `runC10b` (`legs/lv10-c10b.ts:164`); `binStep` (`legs/lv10-bin.ts:467`), `seamStep` (:452); `INJ10E` (`legs/lv10-errors.ts:37`), `Inj10eForm` (:45), `admitInj10e` (:56); `toBroker` (`legs/lv10-riders.ts:94`), `withRiders` (:138).
  - **The evidence:** `withEntries` (`legs/lv10-evidence.ts:141`), `lv10Reports` (:229), `lv10Claims` (:493).
  - **The leg jobs:** `LEG_LIMITS` (`legs/jobs.ts:44`), `planLegJob` (:157), `admitLegJob` (:285); `HAIKU_5_5` (`legs/haiku.ts:29`), `HAIKU_TARIFF` (:91); `holdKey` (`legs/lv02-kill.ts:183`).
  - **The numbers:** ADR-468 is this part's; T105i.1 takes the next.
- **This contract's base:** ruling 1 for T105i; ruling 1 for T105, points 1 to 7; ruling 2 for T105, points 1, 2 and 4; the reviewed T105i contract's deliverables 1 and 2 and its AC1 and AC2; ADR-415 to ADR-421, ADR-441 and ADR-452.

## Load (read these — do not re-read others)

- **Rulings:** ruling 1 for T105i (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`); ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.4, §3.4.1, §3.5 (SR-03), §3.7 and §3.8 (the cap, the reservation bound, the 90-run share, the RERUN line).
- **Leg sources:** `live-legs.csv` line 11; `leg-amendments-r1.csv` lines 120, 122 and 124.
- **T105's contract** (`109_T105__lv-10-budget-ceilings-and-cancels.md`), its deliverables 1 to 4 and AC8, with its amendment notes.
- **Human rows:** `docs/build/readouts/HUMAN-H2.md` and `HUMAN-H3.md` (both SIGNED); `LEDGER.md § GATE DECISIONS`. Read them; never tick one.
- **Code:** the re-anchor block's list.
- **Records:** DEFERRALS D-T105-1, D-T101e-4 to -6, D-FIX.7-1 and D-T96b-3.
- **ADRs:** ADR-384, ADR-396, ADR-408, ADR-409, ADR-415 to ADR-421, ADR-431, ADR-432, ADR-434, ADR-441, ADR-452, ADR-453 to ADR-466 and ADR-467.
- **Chain notes** (living, no pin): T98, T100c, FIX.15, T101e, T102g, T103, T103a, T103h, T104h, T105 to T105h.1, "Records".

## In scope — deliverables

1. **The launcher** (`packages/reference-agent/test/lv10-launch.mjs`, ADR-415's form, its own file): `node --env-file=<main checkout>/.env test/lv10-launch.mjs "<paid|dry|rerun|dry-rerun> <job>"` from `packages/reference-agent`, one job per invocation, under one TMPDIR root the seven jobs share (each job's longest socket path under macOS's 104 bytes). It spawns the worktree's vitest on `test/lv10-job.test.ts` with only the job's allowlist (PATH, HOME, TMPDIR and the gate flag `LV10_JOB`) and `ANTHROPIC_API_KEY`. It writes nothing, logs no environment, starts that one child alone, and exits with its status.
2. **The job file** (`packages/reference-agent/test/lv10-job.test.ts`, gated by `LV10_JOB`, so no test, matrix or gate command runs a job):
   - **entry:** it imports `legs/loopback.ts` first, and removes from its own `process.env` every name outside the allowlist and the key before anything starts;
   - **the key's routes:** in process, to the custody sidecar (T101e's); for `token`, the same, the job holding one copy for INJ-10e's unknown-model call alone (`Inj10eForm.routeKey`); for `c10b`, through the engine child (T103's), the job process holding the key for that child alone. No held key is in the job's own `process.env` after the hold. `cancel`'s `bin` route is T105i.1's: here `paid cancel` and `rerun cancel` are refused `not_admitted` at `["job", "cancel"]`, before any lift;
   - **a job case:** one of `LV10_JOBS` on a fresh root named by the job's key, through `collectLv10` and `withEntries`, every condition, cell and entry of T105a to T105h placed, reasoning `off` (ADR-419), the body bound and the ≤100K tariff (ADR-420), and a 145-minute timer that calls `stop()`;
   - **INJ-10e's two calls,** in the `token` job alone: after its five trials, inside the same lift and admission, before its `ended` record. The invalid credential is a fake key made at run time. In every mode but `paid` and `rerun` they are the recorded replays;
   - **the line check,** per cell, before the lift: a job whose runs, added to the round's GATE-LIVE-0 admissions for its cell without `rerun` (failed attempts counted), would pass LV-10's 30 or CELL-10b's 3 is refused `budget_insufficient` at `["line", "LV-10"]` or `["line", "CELL-10b"]`, before its admission and with no model call;
   - **STOP-PAID** (`out/t101/STOP-PAID`): lifted for that job alone, after its HUMAN-H3 item-4 check and just before its admission; restored as its runs (and, for `token`, INJ-10e's calls) end, in a `finally` and in an `afterAll`, each with its stamp;
   - **after the runs,** with STOP-PAID restored and every engine and `bin` child exited: the census and the byte scan over every store copy, report and log; `collectLv10`'s per-job entries; then both scans again;
   - **the spend,** by T105's rule in its order of reads (ruling 2 for T105, point 1): a priced record; a resume's released reservation at its bound; a cut call's `budget.usage.consumed` bound, `estimated` and named apart; a broker refusal that forwarded nothing, at zero with its deny record; else unknown, and the job holds. Never below the bill;
   - **the network reading,** a cell of the job file's own, since no LV-10 module has one: every egress decision with its destination, verdict and status. In `paid` and `rerun` each permit names `api.anthropic.com` alone; in every other mode, loopback alone. The mode reaches the reading from the first line written, never by default (T104h's paid-facts defect);
   - **the live ceilings:** in `paid`, `rerun`, `dry` and `dry-rerun`, `token` and `cost` run under `LV10_LIVE_CEILINGS` (`legs/lv10.ts:89`), by `Lv01Deps.envelope`, which `lv10Deps` takes where it is given (ruling 1 for T105i, point 3); every landed case and `fixture` keep `LV10_ENVELOPES`. At fixture's 7,000 tokens a live first call, which reserves about 102,350, would never be sent;
   - **the modes:** `fixture <job>` (no loader, refusing to start while `ANTHROPIC_API_KEY` is set; per-test roots for STOP-PAID, the journal and HUMAN-H2's record; `cancel` r1 to r3 through T100's A5 seam in process); `dry` and `dry-rerun` (the admission alone, over a scratch copy of the round's journal and a STOP-PAID path never created, over a transport that refuses every request). Each job leaves its kept evidence and summary beside its root, in the form the after-gate case reads (T104h's `Kept`).
3. **The ADR** (ADR-468): the command and its modes, the key's routes, the line check, the live ceilings, the network reading, and the division from T105i.1.

## Refusal codes (no new code)

`budget_insufficient` for the line check; `not_admitted` for `cancel`'s paid modes here; `KEY_REFUSAL` for fixture mode with a key set. None is added.

## Out of scope

- Any paid, provider or non-loopback call, and any write to the round's journal or to `out/t101/STOP-PAID`: T105i.1.
- The packed `bin`'s live form, the `after-gate` and `reread` modes, both committed reports, the pre-flight's re-run, `PAID-READY`, the paid jobs and the DEFERRALS flips: T105i.1.
- Any change to T105 to T105h.1's code beyond the live ceilings' option. A defect found there is a stop, which the coordinator routes.
- The GATE-LIVE-1 half: T121.

## Acceptance criteria

- [ ] AC1 — AC8's jobs (T105's): the seven jobs run end to end through fixture mode on T44's recorded exchanges: egress denied and no paid call; the census empty; FIX.8's `testEnvironment` passed; no sandboxed child's environment carries a key name; a second fake name placed beside the fake key gone before the first spawn. `lv10Reports` and `lv10Claims` over their kept evidence, in a scratch root, read as T105h's (21 pass, 26 `not-run`, 12 hold of 59). Nothing under `docs/build/reports/` is written. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The command and its guards:
  - without its flag the job file runs nothing;
  - the loopback guard refuses a non-loopback literal, a host name, a Unix socket and a `fetch` to a non-loopback URL, and admits `127.0.0.1`;
  - STOP-PAID is restored in the `finally` when the job throws, and by the `afterAll` when the case times out; the timer's `stop()` ends a live job;
  - the launcher's child receives exactly the allowlist and the key, and the launcher writes and logs nothing;
  - the key's routes with the job's real wiring: the job process's `process.env` holds no key after `token`'s or `c10b`'s hold; `c10b`'s child receives it, and no other child does; `paid cancel` is refused before any lift;
  - the live ceilings: a live-form `token` and `cost` job each serve a first call at Haiku 5.5's reservation and refuse a later one; under the fixture ceilings the same `token` job sends none;
  - the line check refuses, before its admission and with no model call, a job past its cell's line without `rerun`;
  - INJ-10e's live calls are reachable in `paid` and `rerun` alone;
  - the entries run with STOP-PAID restored and every engine child exited, and the census and byte scan run again after them;
  - the network reading: observed over a provider permit in `paid`, failed over the same record in every other mode, and failed over any other host in `paid`;
  - the seven jobs admitted dry over a scratch copy of the round's journal, the journal and STOP-PAID untouched.

  Mutants: the launcher passing its own environment whole; the key left in the job's environment after a child's spawn; the restore skipped on a throw; the flag ignored; the environment clean-up skipped; the fixture ceilings given to a live job; the dry mode running past its admission or over the round's journal; INJ-10e's calls live in a fixture or dry mode; `c10b` checked against LV-10's line; the scans after the entries skipped; the network reading told `paid` in every mode, or in none. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The ADR; D-T105-1 takes its close note (met in part). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T105 no requirement id, and this insert stamps none.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance**, **one ledger identity** (an unknown cost is typed, never zero), **enforced safety by default**, **secrets**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Reuse first.** LV-05's job file measured about 1,700 lines with its cases, for four jobs. What it exports, and `test/job-support.ts`, are taken by import where a test file's own cases do not come with them. A helper worth moving out of `lv05-job.test.ts` into a module is named in the plan, with its lines, before it is moved.
- **Host safety:**
  - FIX.15's worker START, rule 5, for every case;
  - no real `/usr/bin/sandbox-exec` and no packed `bin` in a case of this part: the fixture form alone;
  - no signal but the landed producers' own, each to a process its case started;
  - fake credentials only, each made at run time; `.env` is never read here, by the launcher's own case included.
- **Points left to the worker:** the helper names; the job cases' names; the reading's extra fields.
- **Stop clauses:** a landed part's defect; a design that puts the key anywhere but the sidecar or a child's explicit environment; any package source, `contracts` or tooling change; a new refusal code; a mode that would need the provider to be tested.
- **Size** (ruling 1 for T105i, point 6): about 1,250 lines, read from LV-05's files as landed: its launcher 62 and its case 129; its job file 1,458, less about 450 this part does not carry (the after-gate and `reread` cases, the registry, the memory census, the pause's child).
  - Stop past about 1,600 measured under `packages/`, with the projection.
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (the paid command is built here), with typecheck and lint forced.
- **Shared decisions consumed:** SD-054, SD-167, SD-169 to SD-171, SD-182, SD-184 to SD-186, SD-188. **Owned:** none; the ADR records this insert's decisions.
- **Paid execution:** none. Nothing here lifts STOP-PAID.
