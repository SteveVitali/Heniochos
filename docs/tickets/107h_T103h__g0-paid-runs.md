# T103h — LV-02's GATE-LIVE-0 paid runs and records

- **Sequence:** 107h of 148 (the last of T103's eight run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** FIX.19, T103g, HUMAN-H1, HUMAN-H2, HUMAN-H3, with the tickets that landed what it runs: T103 to T103g (ADR-432 to ADR-440), FIX.18 (ADR-433), FIX.19 (no ADR; the job child on the real sandbox and the pre-flight's fence order), T102g (the job's helpers, LV-03's launcher and job file, ADR-431), T101e (the command's form and the provider path's fixes, ADR-415 to ADR-421), T100c (the leg jobs and the cap check, ADR-396), T98 (live job control, ADR-384) and T94n.3 (the real backend's containment, ADR-345)
- **Run:** `implement-spec spec=docs/tickets/107h_T103h__g0-paid-runs.md`
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-0 share, LV-02 G0 23 runs incl. CELL-02c (USD 1.07 expected / 6.90 ceiling; OQ-01 answer) plus the RERUN allowance, which is assigned to GATE-LIVE-0
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T103's budget, by ruling 1 for T103, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Run LV-02 at GATE-LIVE-0 (T103's contract, deliverables 1 to 4, AC1 to AC7's live layer; ruling 1 for T103, points 1 and 7): the build's third paid work, after T101e's and T102g's.
- **The command:** LV-02's launcher and its gated job file in T102g's form, over T103 to T103g's parts; AC8's committed fixture report.
- **The pre-flight:** T103g's real pre-flight re-run once before `PAID-READY` (ruling 1, point 3).
- **The paid runs:** then, under the paid-execution protocol below, five jobs one at a time, in the order `mid`, `b4`, `b3`, `appr`, `c02c`, each after the coordinator's go for it, with a pause after every job (Q8).
- **After each job,** with STOP-PAID restored: the census and the byte scan over its stores (every kill's snapshot among them), then T103e's per-job entries in `collectLv02`'s order.
- **After the last job:** the after-gate case, the leg reports and the claim report regenerated into `docs/build/reports/lv02-g0/`, the records.

- **Before this ticket in the chain:** FIX.19 (107g, after T103g's row): T103a's `withSources` forwarding every `setup` argument and keeping the real `resume` wrapped, and the pre-flight's fence order (no ADR; its real pre-flight passed). It follows T103g (107g): the evidence, claims, AC9 and the real pre-flight (ADR-440, confirmed at its close), after T103 to T103f and FIX.18.
- **Its insert:** re-anchored and inserted on its own at FIX.19's close (ruling 1 for T103, point 6; FIX.19 was routed between T103g and this part by the coordinator's ruling 1 for FIX.19), directly after FIX.19's row and before T104; its insert sets `nextTicket` to it.
- **Re-priced at its insert** from T102g's measured rate, about 3.0 times its raw with the shared helpers already in place (the drafter's notes P-H, as the coordinator's ruling 2 for T103, point 13, rules it): about 1,140 for its 380 raw (1,292 at 3.4, 1,102 at 2.9). T101e measured about 5.0 before those helpers existed. T103g's named cut was not taken: the pre-flight landed in T103g and passed in FIX.19. So nothing is added, and ruling 1 for T103h, point 1, prices this part at about 1,140 at 3.0.
- **To re-anchor at T103g's close** (the coordinator, at this insert): confirm every name the parts landed:
  - T103's engine child, gate, kill step and key holder (Q7's route, ADR-432); FIX.18's names and `sdk`'s version; T103a's `LV02_JOBS`, `lv02Input`, the envelope, the request shapes, the aims and the step; T103b's checks and writer steps; T103c's and T103d's placement and records, Q5's readings as ruled; T103e's cells and entries; T103f's rows, table and `readings`; T103g's `lv02Reports`, `lv02Claims`, `collectLv02` and the pre-flight's `COMMAND` and its reading;
  - T102g's `test/job-support.ts` (`ALLOWLIST` :50, `PATHS` :52, `LIVE_LIMITS` :59, `G0_REASONING` :65, `JOB_MS` :67, `keepAllowed` :83, `fixtureStart` :94, `restore` :109, `withLifted` :119, `jobWorld` :132, `roundAdmission` :150, `depsOf` :172, `refusingDeps` :197, `buildOf` :201, `scanOf` :222, `census` :247, `scansOf` :273, `drawnOf` :289, `dryAdmission` :296, `readingsOf` :305), `test/lv03-launch.mjs`, `test/lv03-job.test.ts` (`lineCheck` :128, `liftedFor` :143, `timed` :156, `dryDeps` :164, `dryAnswer` :169, `fenced` :226) for the form;
  - T100c's `legs/jobs.ts` (`LEG_LIMITS` :44, `reruns` :55–63, `admitLegJob` :285, `runLegJob` :323); T101c's `haiku.ts` (the model id and list price, with the coordinator's retrieval);
  - the round's journal at the tip (LV-01's six and LV-03's two admissions, each ended; no LV-02 admission), `out/t101/STOP-PAID` present, HUMAN-H2's and HUMAN-H3's readouts SIGNED and the GATE DECISIONS rows;
  - the measured counts, and the next free ADR (ADR-441 as drafted).
- **Re-anchored at FIX.19's close** (194629c8, by the coordinator at this insert; ruling 1 for T103, point 6). **The coordinator's ruling 1 for T103h** (`docs/planning/work/_coordinator/2026-12-24-T103h-ruling-1.txt`, SHA256 0e5ac23b46cc7d837d214dbab91b7e79049e948641083bbe29c818ba43282d6c; a gitignored work file) binds beside this contract. It covers:
  - the price (T103g's cut not taken);
  - the pre-flight's re-run over FIX.19's fix, with FIX.19's passing run as the reading to compare and the kernel log read in FIX.19's form;
  - half B's signature in a paid job;
  - INJ-02i on the real backend;
  - the forced gate, the paid protocol, ADR-441 and the records.
  - **T103's to T103g's names, confirmed at the tip:**
    - `legs/lv02.ts`: `LV02_JOBS`, `lv02Input`, `LV02_ENVELOPE`, `LV02_AIMS`, `lv02Request`, `lv02Spend`, `runLv02Job`;
    - `legs/lv02-kill.ts`: `spawnEngine`, `holdKey`, `killOnAim`, `stopGroup`, `snapshot`, `teardown`, `recordsOf`;
    - `legs/lv02-gate.ts`: `serveGate`, `gatedClient`;
    - `legs/lv02-matrix.ts`: `runChecks`, `killReading`, `resumeHolds`, `FAILED_APPEND`, `scopeClaim`, `LV02_CELLS`, `LV02_BINDINGS`, `lv02BindingCells`, `lv02Bound`;
    - `legs/lv02-conditions.ts`: `LV02_PLACEMENT`, `fenceHolds`, `takeoverOrder` (FIX.19), `recordClaims`;
    - `legs/lv02-processes.ts`: `LV02_PROCESSES`, `crashLoop`, `liveWriters`;
    - `legs/lv02-cells.ts`: `runCellJob`, `hostEntries`, `storeDigest`, `HOST02F_HELD`;
    - `legs/lv02-rows.ts`: `lv02Rows`;
    - `legs/lv02-predicates.ts`: `LV02_TABLE`, `predicateCells`, `readings`, `rowClaims`;
    - `legs/lv02-evidence.ts`: `collectLv02`, `lv02Reports`, `lv02Claims`, `lv02Withheld`, `WRAPPERS`;
    - `test/lv02-engine.child.ts`: `main`, `withSources` (exported by FIX.19);
    - `test/lv02-real.test.ts`: `COMMAND` (:48).
  - **FIX.18's names** stand as T103a took them; `sdk` 0.21.0 and `evals` 0.4.0. No version has moved since.
  - **The real pre-flight passed in FIX.19** (2026-12-24T18:12:05Z, 58.6 s, one run): every kill was a drained SIGKILL, and every resume was the real backend's own `resume`. Its kernel log held 34 `node` denials of the host user's real-home `.CFUserTextEncoding` under the profile's `(deny default)` (FIX.19's OPEN FINDINGS line, owner REC.2). T103g's named cut was not taken.
  - **T102g's helpers** (`test/job-support.ts`): `ALLOWLIST` :50, `PATHS` :52, `LIVE_LIMITS` :59, `G0_REASONING` :65, `JOB_MS` :67, `keepAllowed` :83, `fixtureStart` :94, `restore` :109, `withLifted` :119, `jobWorld` :132, `roundAdmission` :150, `depsOf` :172, `refusingDeps` :197, `buildOf` :201, `scanOf` :222, `census` :247, `scansOf` :276, `drawnOf` :292, `dryAdmission` :299 and `readingsOf` :308. The last four moved by three lines at T103g. Each is exported through the module's `export {` list (:333).
  - **LV-03's job form:** `test/lv03-launch.mjs`; `test/lv03-job.test.ts` (`lineCheck` :128, `liftedFor` :143, `timed` :156, `dryDeps` :164, `dryAnswer` :169, `fenced` :226).
  - **T100c's `legs/jobs.ts`:** `LEG_LIMITS` :44, with its `reruns` (:55–63: LV-02 20, CELL-02c 3); `admitLegJob` :285; `runLegJob` :323. T101c's `legs/haiku.ts` holds the model id and list price, citing the coordinator's retrieval of 2026-12-21.
  - **The round's journal at the tip** (`docs/build/reports/leg-jobs-journal.json`) holds 16 events: LV-01's six admissions and LV-03's two, each ended, and no LV-02 admission.
  - **The rest of the paid state:** `out/t101/STOP-PAID` is present. HUMAN-H2's and HUMAN-H3's readouts read `Status: SIGNED`.
  - **T103's contract** carries 17 amendment notes.
  - **Measured so far:** T103 1,382; FIX.18 1,093; T103a 1,117; T103b 1,105; T103c 928; T103d 1,176; T103e 1,277; T103f 1,261; T103g 1,422; FIX.19 213.
  - **ADRs:** ADR-440 is T103g's and FIX.19 wrote none, so **this part's ADR is ADR-441**, as drafted.
- **This contract's base:** ruling 1 for T103, points 1 and 3 to 7, Q7 and Q8; ruling 2 for T103, points 5, 12, 13 and 14; the drafter START's ruling 7 (T102g's worker START's PAID EXECUTION and the coordinator's practice at T101e and T102g); the drafter's notes P-G, P-H and P-L.

## Load (read these — do not re-read others)

- **Rulings and protocol:** the coordinator's ruling 1 for T103h (`docs/planning/work/_coordinator/2026-12-24-T103h-ruling-1.txt`, SHA256 `0e5ac23b46cc7d837d214dbab91b7e79049e948641083bbe29c818ba43282d6c`), whole; ruling 1 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-1.txt`, SHA256 `b4c41172dc0d16a0b17837b8a6869e86ba89a27cdb02e7fd801ad8b36bf4cd21`); ruling 2 for T103 (`docs/planning/work/_coordinator/2026-12-23-T103-ruling-2.txt`, SHA256 `3f0bb434f00f42ad905cd35e352b1d3d553f65b4a737f12f76f95a0b22152375`), points 5, 12, 13 and 14; T102g's worker START (`docs/planning/work/_coordinator/2026-12-23-T102g-worker-start.txt`, SHA256 `a71c573cb6c9324aba003795f1c2e46faa251c23954a6945539ca0e291f34dd5`), its PAID EXECUTION; the drafter's notes as committed at `docs/planning/reviews/2026-12-23_insert-T103-split/notes.md` (§§ 1, 4, 6 P-G, P-H and P-L).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3, §3.4, §3.4.1, §3.4.2, §3.5 (SR-03), §3.7 and §3.8 (the cap, the reservation bound, the 90-run share, the RERUN line).
- **Leg sources:** `live-legs.csv` line 3; `leg-amendments-r1.csv` lines 120, 121 and 124.
- **T103's contract** (`107_T103__lv-02-sigkill-and-resume.md`), whole, with its amendment notes (17 after the division's; the START cites the count its re-anchor reads).
- **Human rows and gate words:** `102_HUMAN-H2…`, `103_HUMAN-H7…` and `104_HUMAN-H3…`; `docs/build/readouts/HUMAN-H2.md` and `HUMAN-H3.md` (both SIGNED); `LEDGER.md § GATE DECISIONS`.
- **Code:** T103 to T103g's files; T102g's and T101e's job files, launchers and `test/job-support.ts`.
- **Records:** DEFERRALS D-T103-1, the 27 kind-V rows, D-T20-3, D-T40-3, D-T41-1, D-T101e-4 to -6, D-FIX.7-1, D-T103c-1, D-T94n-2, D-T94e-1 (its reading 5 and FIX.19's note); the LEDGER's 2026-11-25 OPEN FINDINGS line and its ruling, T102b's refused-run line, and FIX.19's kernel-log line (owner REC.2).
- **ADRs:** ADR-345, ADR-384, ADR-396, ADR-408, ADR-409, ADR-415 to ADR-421, ADR-431, ADR-432 to ADR-440.
- **Chain notes** (living, no pin): T98, T100c, FIX.15, T101e, T102g, T103 to T103g, FIX.19, "Records".

## In scope — deliverables

1. **The launcher** (`packages/reference-agent/test/lv02-launch.mjs`, ADR-415's form, its own file): the paid command is `node --env-file=<main checkout>/.env test/lv02-launch.mjs "<paid|dry|rerun|dry-rerun> <job>"` from `packages/reference-agent`, one job per invocation, run with `TMPDIR=<scratch root>`, one root shared by the five jobs so the after-gate case reads every store (T102g's practice; the socket paths stay under macOS's 104 bytes). `<main checkout>` is the repository's main checkout, whose absolute path the START gives and no committed record writes. It spawns `<worktree>/node_modules/.bin/vitest run test/lv02-job.test.ts -t "<job case>"` with only the job's allowlist (PATH, a scratch HOME and TMPDIR under that root, the gate flag `LV02_JOB`) and `ANTHROPIC_API_KEY`. It writes nothing, logs no environment, starts only that one child, and exits with the child's status.
2. **The job file** (`test/lv02-job.test.ts`, gated by `LV02_JOB`, so no test, matrix or gate command runs it):
   - **entry:** it imports `legs/loopback.ts` first; before anything starts it removes from its own `process.env` every name outside the allowlist and the key; the key then follows T103's route (Q7): T103's kill step takes it for each engine child's explicit environment, the job process's `process.env` no longer holds it after the first spawn, custody takes it at each child's first start, and no other child receives it;
   - **its job case:** one of `LV02_JOBS` on a fresh world root named by the job's key, through T103a's run path with T103b to T103e's conditions placed, LV-02's envelope (`maxIdenticalToolErrors` 5), reasoning mode `off` (ADR-419), the body bound and the ≤100K tariff (ADR-420), each kill by the harness's own handle, ADR-345's fence-row teardown at the job's end, and the job's 145-minute timer calling `stop()`;
   - **the line check, per cell** (T102g's `lineCheck` form): before the lift, a job whose runs, added to the GATE-LIVE-0 admissions without `rerun` that the round's journal holds for its own cell (failed attempts counted), would pass LV-02's 20 or CELL-02c's 3 is refused `budget_insufficient` (`["line", "LV-02"]` or `["line", "CELL-02c"]`), before its admission and with no model call;
   - **STOP-PAID** (ADR-415's `out/t101/STOP-PAID`, reused): lifted for that job alone, after its HUMAN-H3 item-4 check and just before its admission, and restored as its runs end (`restored`), in a `finally` and in an `afterAll`, each with its `date -u` stamp;
   - **after each job's runs,** with STOP-PAID restored and every engine child exited: `collectLv02`'s per-job entries over that job's store, each job's finishing before the next job is admitted, never while a paid job runs;
   - **fixture mode** (its own flag, started without Node's loader, refusing to start while `ANTHROPIC_API_KEY` is in its environment): T44's recorded exchanges and a fake key, per-test roots for STOP-PAID, the journal and HUMAN-H2's record;
   - **dry and dry-rerun modes:** the admission only, over a scratch copy of the round's journal (never the round's journal, whose unended admissions would count as live jobs) and a STOP-PAID path under a scratch root never created, returning at the admission over a transport that refuses every request;
   - **the after-gate case** (gated): T103g's `lv02Reports` for each job and `lv02Claims` over LV-01's three, LV-03's two and LV-02's five reports into `docs/build/reports/lv02-g0/`, outside every admitted job, without Node's loader, with no imported secret and a refusing transport, STOP-PAID present, and one `packages/` tree across the jobs' commits (ADR-421 decision 5).
3. **The real pre-flight's re-run** (T103g's `test/lv02-real.test.ts`, over FIX.19's fix; T103g's named cut was not taken): once, before `PAID-READY`, under ADR-345's rules. Its reading is compared with FIX.19's passing run, and its kernel log is read in FIX.19's form (ruling 1 for T103h, point 2). One fixable defect in T103g's or FIX.19's test code may be fixed here, with one further run (the drafter's notes P-L, as ruling 1 for T102g, point 1, gave T102g). An abort is recorded with its lines and never retried. **A landed-part defect it finds is a stop,** routed by the coordinator.
4. **AC8's committed fixture report** (T103's AC8): the five jobs and the after-gate case through the command's fixture mode, end to end, with every aim, condition, cell and predicate of T103 to T103g, on T44's recorded exchanges, egress denied, FIX.8's `testEnvironment`, the census empty: `docs/build/reports/lv02-g0-fixture/`.
5. **The paid runs,** under § Paid execution, in this order: `mid`, `b4`, `b3`, `appr`, `c02c`, with `PAID-JOB-n T103h` after each.
6. **The records:**
   - **ADR-441:** the launcher and job file, the key's route as run (Q7), STOP-PAID's path, the journal's continuation, the job order and pauses, the after-gate order, any re-run ruling. It builds on ADR-345, ADR-384, ADR-396, ADR-408, ADR-409, ADR-415 to ADR-421 and ADR-431 to ADR-440.
   - **Committed after the runs, before the close:** the journal, the leg reports, the regenerated claim report and AC8's fixture report.
   - **The DEFERRALS notes and flips** of § Notes; BUILD_INDEX (sequence `107h`), the run ledger and the PR body.

## Paid execution (binding; ruling 1 for T103, points 1 and 7, and the drafter START's ruling 7: T102g's worker START's PAID EXECUTION and the coordinator's practice at T101e and T102g, with LV-02's five jobs)

1. **What is released** (HUMAN-H3; §3.8 lines 1009 to 1011):
   - LV-02's GATE-LIVE-0 line: 23 runs including CELL-02c, about USD 1.07 expected and **USD 6.90 at the ceilings** (`leg-amendments-r1.csv` line 121), as five jobs: `mid`, `b4`, `b3` and `appr`, each K = 5 reserving USD 1.50, and `c02c`, K = 3 reserving USD 0.90;
   - the RERUN allowance, assigned to GATE-LIVE-0: LV-02's 20 runs and CELL-02c's 3 (`legs/jobs.ts:57`, :61), each drawn only by its own cell, on a coordinator ruling (item 7);
   - nothing else.

   Every run stays inside the USD 0.30 envelope, checked before each model call at the tariff ADR-420 binds; **a killed run and its resumed continuation are one run** with one envelope. L7's limits hold: at most two live jobs, one live model request per job across its engine children (T103's gate), no same-target concurrent probe, jobs of at most 150 minutes. **One paid job at a time.** The provider-side limit is USD 50 (HUMAN-H2). The reservation bound is the job book's: every released job's reserved ceiling plus this one's within USD 162.
2. **The model and the key.**
   - Haiku 5.5 through the brokered route; its id and list price come from T101c's `haiku.ts`, citing the coordinator's retrieval. Never guess either.
   - The key is named `ANTHROPIC_API_KEY`. Only the paid job's own process tree reads `.env`, through Node's own loader in deliverable 1's form. No worker opens, reads, copies, hashes, stats or lists `.env`, puts a key in argv, a file, a log or a record, or prints request headers or any environment variable.
   - **The key reaches the custody sidecar only, by T103's route (Q7):** the job process hands it to each engine child in an explicit environment and holds it for respawns only, never in its own `process.env` after the first spawn; custody takes it at the child's first start, after which the child's environment no longer holds it; no other child receives it. Every sandboxed child gets T98's isolated, allowlisted environment, with FIX.5's minted names and no key. If a design would put it anywhere else, stop and return the design.
   - The credential is recorded `provided: yes/no` only, from the job's own admission.
3. **STOP-PAID and the journal.** STOP-PAID is ADR-415's file, `out/t101/STOP-PAID` under the worktree (gitignored; reused), never committed, present except while one admitted job runs. The journal is `docs/build/reports/leg-jobs-journal.json`, continued: never reopened or re-released. The dry admissions never touch either.
4. **Before any paid call — `PAID-READY`.** In this order:
   1. Build deliverables 1 and 2, with their tests, under the size check.
   2. Produce AC8's committed fixture report (deliverable 4), and re-run the real pre-flight once (deliverable 3).
   3. Admit each of the five jobs dry, at cost zero, through the command's dry mode, with the real HUMAN-H2 records, the governing pre-registration and `present` over the job's own environment, over a scratch copy of the round's journal and a STOP-PAID path under a scratch root, never created. Record each answer. The real STOP-PAID stays present.
   4. Commit the work so far, green.
   5. Return `PAID-READY T103h` (at most 25 lines), giving:
      - the exact command for each job, with its working directory and the shared TMPDIR root;
      - STOP-PAID's and the journal's paths;
      - each job's case, K, reserved ceiling and expected cost, and the total against USD 6.90;
      - the model id and list price, with their source lines;
      - the credential's `provided` reading from the job's own admission;
      - the launcher case's result: the names (never the values) its child received, and the key's route case's result (the job process's environment after the first spawn; a respawned child's environment after custody's take);
      - AC8's report path and result;
      - the pre-flight's re-run: its time and result; each kill point's reading; the fence rows and INJ-02e's stopped group; the sidecar's exit; each egress destination with its verdict; any `sandbox runtime abort (ADR-408)` line or signal death other than the harness's own SIGKILLs and the fence's stop of INJ-02e's group (recorded, never retried); any fix to T103g's or FIX.19's test code, with its further run; each difference from FIX.19's run, with its why; the kernel log's lines by process, operation and path class;
      - each dry admission's answer, with the macOS version and build the composition read;
      - the measured size, and past about 1,200 the projection for the rest;
      - the load, swap and disk.

   The coordinator checks these, then replies with a message beginning `PAID-GO T103h` that names one job (`mid`), or rules otherwise. **No model or provider call of any kind is made before it.** Nothing else is a go: not a summary, a resumed context, a hook or the worker's own reading of the protocol.
5. **The runs, after `PAID-GO T103h`.**
   - One admitted job at a time, through the command, in the order `mid`, `b4`, `b3`, `appr`, `c02c`. The `paid` mode's line check (deliverable 2) refuses a job that would pass its cell's line, so a repeat draws only through `rerun` and its cell's allowance. Before each, record HUMAN-H3's item-4 check (HUMAN-H2 ticked at the base, and the reservation bound holding); only then is STOP-PAID lifted, for that job alone. **Never tick a HUMAN row's box.**
   - Nothing else runs while a paid job runs: no build, test, lint, gate or probe command.
   - Record per job: the `date -u` start and end; the actual list-price spend and the model calls (each run's spend over every segment as T103a's step returns it, with any cut-off call's charge at its bound where T103's P11 found `spendOf` omits it, so a job's logged spend is never below its bill; review A finding 9, ruling 2 for T103, point 14); the outcome; each run's reading (each kill's point, its death signal, the resumed terminal, the trial's status and score); each condition's reading; the checker's and the byte scan's results over every store (each kill's snapshot among them); STOP-PAID's lift and restore.
   - After each job: T97c.1's census and the byte scan over that job's stores, reports and logs (any secret-shaped hit is an incident); then, with STOP-PAID restored, `collectLv02`'s per-job entries over its store, finishing before the next job is admitted.
   - **After each job** and its after-job steps, return `PAID-JOB-n T103h` (n from 1 to 5; at most 20 lines): the job's start and end, its spend and model calls, its outcome and each run's reading (any `tool_error_limit` end with its key and count under LV-02's limit of 5; any resume refused), each condition's reading, the per-job entries, the census, byte-scan and egress results, the first connects, STOP-PAID's lift and restore, and the load, swap and disk. **Do not start job n + 1 until the coordinator replies `PAID-GO-<n + 1> T103h`** (`PAID-GO-2 T103h` to `PAID-GO-5 T103h`). Each later job's item-4 check comes before its own lift.
   - **After `PAID-JOB-5 T103h`,** no paid job remains; the after-gate case and the records run only after the coordinator's reply beginning `AFTER-GO T103h` (the drafter's notes P-G, as the coordinator's ruling 2 for T103, point 13, names it).
6. **Network.** During an admitted paid job, after its go, the only connection beyond loopback is the brokered route to the provider's API host. At every other time, and for every other process, loopback only. After each job, read the broker's egress records and name each destination host with its verdict: every permitted connection names the provider's API host only; each refused request is recorded with its host and basis as an observation. A permitted connection to any other host is an incident.
7. **Stops and the pauses that return to the coordinator.** Never re-run to pass, and failed attempts count.
   - **A job that fails, holds or is cut** (a provider outage, a refusal, an instrument failure, a signal death other than the harness's own SIGKILL of its engine child and the fence's stop of INJ-02e's group, including the sandbox runtime's abort, or a host sleep): record it whole and finish the jobs that remain only on the coordinator's go. A re-run is never the worker's to start. If any cell lacks a usable run at the end, return `RERUN-REQUEST T103h` with each failed job's facts and the re-run's reserved ceiling (its K × USD 0.30), drawn from its own cell's allowance (LV-02's 20 or CELL-02c's 3) with failed attempts counted; the coordinator rules within it, or puts it to the operator.
   - **A killed run whose resume is refused** (and which never ends) is one failed attempt, its trial unscored and its rows held, and the step stops its job at once through `stop()`, never waiting out the 145-minute timer; its replacement is a re-run from its cell's allowance, never automatic.
   - **A run that ends `tool_error_limit`** (D-T101e-6, or a key reaching LV-02's limit of 5 through the model's own calls) has ended honestly; its kill and conditions stay scorable as T103f reads them, and it is not by itself a re-run reason. **A model call refused before egress** (D-T101e-5) holds its job with its spend unknown; the kill and condition cells keep their own readings.
   - **A need for any cell beyond the cap** (a new cell, a re-run outside the allowance, spend beyond USD 162): stop paid work and return `HUMAN-H7 T103h` with the leg, the cell or re-run, its run count, and its expected and ceiling cost against the reservation bound.
   - **Stop paid work at once and return TICKET-BLOCKED T103h with the facts** if:
     - a job's spend reaches its reserved ceiling, or a run's reaches the USD 0.30 envelope, without its own guard stopping it;
     - the provider answers that a spend limit is reached;
     - the total actual spend passes USD 6.90 (plus any re-run's reserve a ruling released);
     - an admission is refused in a way the dry admission did not predict;
     - a kill would target a process the harness did not start.
8. **Incidents** (a non-loopback connection other than item 6's; a key or secret anywhere but the sidecar, the job process's environment after the first spawn and an engine child's after custody's take included; a census or byte-scan hit on a secret): stop at once, restore STOP-PAID, stop only the worker's own processes (the harness's children by their handles), and keep the evidence in the scratch directory without copying any secret value. Report the incident first in the return.
9. **FIX.15 is test-only** (ADR-408). A signal death in a paid run, other than the harness's own SIGKILL of its engine child and the fence's stop of INJ-02e's surviving group, is that run's own outcome, an instrument failure that holds its rows. It is never retried; a re-run comes only from the RERUN allowance, on a ruling.

## Out of scope

- The GATE-LIVE-1 half: T121. The other G0 legs: T104 to T107. GATE-G1's disposition: the operator.
- Any code beyond deliverables 1 to 3: T103 to T103g and FIX.19 built it. A defect found in their code stops this run, and the coordinator routes the fix.
- D-T101e-6's fix and D-T103c-1's: T121 with REC.2.

## Acceptance criteria

- [ ] AC1 — AC8 (T103's): before `PAID-READY`, the five jobs and the after-gate case run end to end through the command's fixture mode on T44's recorded exchanges: egress denied and no paid call; the census empty; FIX.8's `testEnvironment` passed; no sandboxed child's environment carries a key name; a second fake name placed beside the fake key is gone before the first spawn. It produces a complete fixture report, committed. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The command and its guards:
  - without its flag the job file runs nothing;
  - the loopback guard refuses a non-loopback literal, a host name, a Unix socket and a `fetch` to a non-loopback URL, and admits `127.0.0.1`;
  - STOP-PAID is restored in the `finally` when the job throws, and by the `afterAll` when the case times out; the timer's `stop()` ends a live job;
  - the launcher's child receives exactly the allowlist and the key, and the launcher writes and logs nothing;
  - the key's route (Q7) with the job's real wiring: the job process's `process.env` holds no key after the first spawn; a respawned engine child receives it; no other child does;
  - the line check refuses, before its admission and with no model call, a kill-point job past LV-02's 20 and a `c02c` past CELL-02c's 3, each without `rerun`;
  - the per-job entries run after the job's runs with STOP-PAID restored and every engine child exited.

  Mutants: the launcher passing its own environment whole; the key left in the job process's environment after the first spawn; the key handed to a second engine of a condition; the restore skipped on a throw; the flag ignored; the environment clean-up skipped; the after-gate case given the job's transport; the dry mode running past its admission or over the round's journal; the line check reading LV-02's count for `c02c`. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T103's AC1, live: exactly five jobs, 23 runs, released from LV-02's line; every run inside the USD 0.30 envelope, enforced before each model call; any re-run manual, from its cell's allowance, failed attempts counted; the actual list-price spend logged per job, the total within USD 6.90; the host build recorded as macOS 14.4 (23E214). *(agentic · layer: live-executed)*
- [ ] AC4 — T103's AC2 to AC5, live: each kill by the harness's handle with a SIGKILL death; each resumed run's typed terminal with T73's expected outcome, no duplicate dispatch marker, in-doubt effects settled per plan, REQ-KRN-136's release; the superseded writer, the two writers and the failed append group as P7 found it; CELL-02c, INJ-02e and HOST-02f; Amendment 1's conditions as placed and the four scope records; HOST-02q and HOST-02r per job; the two bindings. *(agentic · layer: live-executed)*
- [ ] AC5 — T103's AC6 and AC7, live: pass and hold per `live-legs.csv` line 3 and T103f's predicates, with no held row reported passed and no not-scorable cell counted a pass; T72's checker and the byte scan clean over every store the kills touch; one leg report per job binding every cell to the build's artifact digest and the job's stores; the claim report regenerated in `docs/build/reports/lv02-g0/` with one cell per row of T103's deliverable 4, at most 114 of 118 spine rows, REQ-SEC-517's hold named, REQ-ARCH-802 and -908 unscorable, LV-01's `lv01-g0/` and LV-03's `lv03-g0/` byte-equal; each job's `sw_vers` start and end recorded. *(agentic · layer: live-executed)*
- [ ] AC6 — Network and custody, per job: every connection the broker permits names only the provider's API host, and each refused request is recorded with its host and basis; the census and the byte scan are clean; the key is seen nowhere but the sidecar; the credential is recorded `provided: yes/no`. *(agentic · layer: live-executed)*
- [ ] AC7 — HUMAN-H2 and HUMAN-H3 are ticked at the base, so no `P` row opens. Each job's item-4 check is recorded before its STOP-PAID lift. A cell needing an unfunded run returns `HUMAN-H7 T103h`. *(deterministic · layer: engineered)*
- [ ] AC8 — The records: ADR-441; the journal, the leg reports, the claim report and AC8's report committed; D-T103-1 flipped under the date rule; the rows of § Notes noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T103 no requirement id. Its evidence closes, at `live-executed`, the rows of T103's deliverable 4, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **one ledger identity** (accepted, performed and stopped are separate facts; no fact after a terminal), **enforced safety by default** (current authority at resume), **live-first acceptance** (unscorable rows never passed; no blanket waiver), **secrets**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T103, point 4: no fallback; each held by its case and mutant; most are held in the parts that built them):

  | Check | Held by | Here |
  |---|---|---|
  | admission, the HUMAN-H2 precondition, the cap and the gate share, each cell's allowance | T100c's cases, T103a's AC1 | the dry admissions (`PAID-READY`) |
  | LV-02's line of 20 and CELL-02c's 3, per cell | T103a's AC1 | AC2 (the line check reading the wrong cell) |
  | STOP-PAID per job, lifted after its item-4 check, restored in `finally` and `afterAll` | AC2 | the restore skipped on a throw |
  | the envelope, the tariff and the body bound in every engine child | T103a's AC2 | — |
  | the key's path (Q7) | T103's AC4 | AC2 (the key in the job's environment; in a second engine) |
  | loopback only, beyond the brokered route | AC2, AC6 | the guard admitting a name |
  | the harness kills only what it started, by its handle | T103's AC3 | item 7's stop |
  | every kill's store read by the checker and the byte scan | T103's AC3, T103g's AC1 | — |
  | the SR-03 binding; a not-scorable cell never a pass; no pass without a cell at its gate | T103e to T103g | — |
  | the dry admissions never touch the round's journal | AC2 | the dry mode over the round's journal |
  | the per-job entries after the runs, STOP-PAID restored | AC2 (T103e's AC6) | an entry before the runs end |

- **T101e's and T102's findings, applied** (ruling 1, point 3): reasoning mode `off` (ADR-419, until D-T101e-4's fix); the ≤100K tariff and the 90,000-byte body bound (ADR-420); the readout line form `h2Recorded` reads; the real pre-flight before `PAID-READY`; a pause after each job; re-runs only from each cell's allowance, on a ruling, failed attempts counted; the per-job entries close the job's engine (ADR-428 decision 10); every reading asserts `report.ok` and each trial's status, never a job's status alone (T102b's OPEN FINDINGS line); the job world's macOS facts (ADR-431); ADR-416, ADR-417, ADR-418 and ADR-421's one `packages/` tree. No aim or condition calls `glob` or `grep` (D-T101e-6). The 2026-11-25 first-connect line stands as ruled (no product retry at GATE-LIVE-0; owner T121): every first connect is counted, E1's and each resume's.
- **FIX.19's findings, applied** (ruling 1 for T103h, points 2 to 4):
  - **The real re-attachment:** every job's real re-attachment is the real backend's own `resume`, wrapped by `withSources`, so INJ-02i's cancel point at `mid` r2 gets the re-attached handle. On the real backend that cancel point's `sleep 60` runs to its exit before `next`, and `read.next` is not asserted.
  - **`mid` r1** ends `failed/verification_failed` on the real backend, where the fixture reads `completed`. It is read by `report.ok` and each trial's status.
  - **The kernel log:** the `node` denials of the host user's real-home `.CFUserTextEncoding` are expected readings (FIX.19's OPEN FINDINGS line, owner REC.2).
  - **Half B** (D-T94e-1, reading 5, owner REC.2): a run whose records stop after `sandbox.session.created`, with no aim. It is an instrument failure that holds its job, stopped by the step's 30-minute bound, and it spends nothing.
- **Host safety:**
  - FIX.15's worker START, rule 5, for every case;
  - real `/usr/bin/sandbox-exec` only in the paid jobs, in deliverable 3's pre-flight and in landed real files; SIGKILLs of engine children there and, over the fixture backend, in the fixture mode (the drafter's notes P-B, agreed by the coordinator's ruling 2 for T103, point 13);
  - the harness signals only processes it started, by their handles, and tears down each job's fence rows (ADR-345);
  - no real home in a case, no wall-clock sleep in a case;
  - fake credentials, except the one paid key as § Paid execution item 2 gives it;
  - the host-resource cap the START gives;
  - a host sleep that cuts a paid job is a failed attempt that counts.
- **Points left to the worker:** the flags' names; the job cases' names; the per-job timer (T101e's `JOB_MS`, 145 minutes); the allowlist the clean-up keeps.
- **Stop clauses:** § Paid execution item 7. Also: a defect in T103 to T103g's or FIX.19's code; a design that puts the key outside the sidecar; any `contracts` change; a version move the plan did not name.
- **The DEFERRALS at the close:**
  - **D-T103-1:** flipped DONE under the date rule, with each part's note.
  - **The 27 kind-V rows** (the drafter's notes P-K, as T103f recounted them): each takes a note with its live evidence (met at GATE-LIVE-0, held, or `not-run` with its clause) and stays OPEN for T121 unless its own text closes at GATE-LIVE-0.
  - **D-T20-3 and D-T40-3:** noted (REQ-ARCH-908 and -802 recorded unscorable on LV-02 at GATE-LIVE-0; their decision GATE-G2's).
  - **D-T41-1:** noted (REQ-RUN-318's LV-02 binding read on the mid-step kill).
  - **D-T101e-4, -5 and -6:** each noted with LV-02's live reading (reasoning `off` held across every resume; any call refused before egress; any `tool_error_limit` end).
  - **D-FIX.7-1, D-T103c-1 and D-T94n-2:** noted (INJ-02g, -02p, -02j and -02m held as scope records in the paid runs).
  - **The LEDGER's 2026-11-25 OPEN FINDINGS line:** a note with the paid runs' first connects (E1's and each resume's) beside T102c's and T102g's counts; it stays OPEN, owner T121.
  - **T102b's refused-run line:** a note that every LV-02 job was read by `report.ok` and each trial's status.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `lv02-launch.mjs` and its case | 30 | 25 | 187 | 160 |
  | `lv02-job.test.ts` (the jobs, fixture, dry, re-run, after-gate, guards; the line check per cell; the key's wiring) | 175 | 80 | 867 | 740 |
  | the records' wiring | 20 | 10 | 102 | 87 |
  | the pre-flight's re-run (one allowed fix) | 15 | 10 | 85 | 73 |
  | the five-job order and pauses | 10 | 5 | 51 | 44 |
  | **Total** | 250 | 130 | 1,292 | 1,102 |

  - Not counted: the paid runs' generated outputs (the journal, the leg reports, the claim report, AC8's fixture report), recorded exchanges, ADRs and records.
  - **Checkpoint:** `PAID-READY`, measured; stop past 1,200 with the projection for the rest, and the coordinator rules before `PAID-GO`. **The paid runs are never cut,** so this part names no cut. At T102g's measured rate, about 3.0 with the shared helpers, this part reads about 1,140 (the drafter's notes P-H, as ruling 2 for T103, point 13, rules it); T101e's 5.0, before those helpers, would read about 1,900. The coordinator re-prices it at its insert.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:**
  - SD-054 (T98), SD-182 (T94a), SD-188 (T44, through FIX.7), SD-186 (T72), SD-077 (T73), SD-189 (T46), SD-097 (T61);
  - SD-169, SD-170, SD-171, SD-184, SD-185 (T100 to T100e); SD-162 (T91), SD-163 (T92), SD-167 (T96).

  **Owned:** none of T103's; ADR-441 records this insert's decisions.
- **Its START** carries § Paid execution unchanged, with `PAID-READY T103h`, `PAID-GO T103h` (naming one job), `PAID-JOB-1 T103h` to `PAID-JOB-5 T103h`, `PAID-GO-2 T103h` to `PAID-GO-5 T103h`, `AFTER-GO T103h` (ruling 2 for T103, point 13), `RERUN-REQUEST T103h` and `HUMAN-H7 T103h` as its returns and replies, STOP-PAID lifted per job after HUMAN-H3's item-4 check, the dry admissions over a scratch copy of the round's journal, and the TMPDIR root shared by the five jobs.
