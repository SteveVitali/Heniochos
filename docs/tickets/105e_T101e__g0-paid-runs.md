# T101e — LV-01's GATE-LIVE-0 paid runs and records

- **Sequence:** 105e of 148 (the last of T101's six run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T101f, HUMAN-H1, HUMAN-H2, HUMAN-H3, with the tickets that landed what it runs: T101 (ADR-409), T101a (ADR-410), T101b (ADR-411), T101c (ADR-412), T101d (ADR-413), T101f (ADR-414), T100c (the leg job and its journal, ADR-396), T98 (job control, ADR-384), T94a (the custody sidecar) and FIX.15 (ADR-408, read for any abort)
- **Run:** `implement-spec spec=docs/tickets/105e_T101e__g0-paid-runs.md`
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-0 share, LV-01 G0 9 runs (USD 0.42 / 2.70) plus the RERUN allowance, which is assigned to GATE-LIVE-0
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T101's budget, by ruling 1 for T101, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Run LV-01, the composed coding eval, at GATE-LIVE-0, over the run path, conditions, checks and host cells T101 to T101d built. It runs the three pre-registered cases as three jobs of one case each at K = 3 (9 runs, USD 0.90 reserved per job, USD 2.70 in all; ruling 1 for T101, point 2b), on Haiku 5.5 through the brokered route, in the macOS sandbox. It is the build's first paid work.
- **The command:** first it builds the job's process, the one command every paid job runs (the drafter's notes P1), and produces AC9's complete fixture report through that command's fixture mode.
- **The paid runs:** then, under the paid-execution protocol below, it runs the jobs one at a time after the coordinator's `PAID-GO`.
- **After them:** it runs the model-free steps over the gate stores, and assembles the evidence and the regenerated claim report. That evidence closes the LV-01 rows at `live-executed`; the other legs' HOST and CI cells bind to it under SR-03.

- **Before this ticket in the chain:** T101f (105f), the per-row predicate table and REQ-ARCH-910's reading (ADR-414, confirmed at its close), after T101d (105d). T101 to T101f made no paid call.
- **Its insert:** by ruling 1 for T101, point 6, this part is re-anchored and inserted on its own at T101f's close, directly after row 105f and before T102, and its insert sets `nextTicket` to it.
- **To re-anchor at T101f's close** (the coordinator, at this insert): confirm every name the parts landed:
  - T101's `LV01_JOBS`, `runLv01Job` and its `stop()`;
  - T101a's `LV01_PLACEMENT`;
  - T101b's `afterRunChecks`, `afterJobChecks`, `lv01Report` and `lv01Claims`;
  - T101c's `haiku.ts` (the price table, snapshot and tariff, by ruling 2's point 6) and `perJobCells`;
  - T101d's bindings (by ruling 2's point 6);
  - T101f's predicate table and REQ-ARCH-910's reading;
  - T101d's `afterGateCells`, and the gate store each cell reads (ADR-413);
  - the named real case, here by ruling 2's point 6, and any item a later named cut moved here;
  - the measured sizes;
  - ADR-413's number and the next free ADR (ADR-415 as drafted);
  - HUMAN-H2's and HUMAN-H3's records at the tip.
- **Re-anchored at T101f's close** (ea73d9f9, by the coordinator at this insert; ruling 1 for T101, point 6; ruling 3, point 4). Every name the parts landed is confirmed there; a name that moves later is read where it then is.
  - **T101's run path** (`packages/reference-agent/test/legs/lv01.ts`): `LV01_JOBS` :69 (the three jobs of one case each), `Lv01Deps` :82, `runLv01Job` :490 and the `stop()` it returns (the 150-minute timer calls it); the slot `scriptedThenReal` (`legs/lv01-slot.ts:49`); the fixture support `fixtureDeps` (`legs/lv01-fixture-support.ts:145`).
    - **The verifier's timeout is 60 s** (worker ruling 1 for T101: `sdk`'s `eval-path.ts:401` caps the in-loop test command at 60 s; an OPEN FINDINGS line, owner REC.2).
    - **The trial policy re-runs no cause** (`retries: 0`; ADR-409): a re-run comes only from the RERUN allowance, on a ruling.
    - **Scripted calls carry non-zero usage** (1 input and 1 output token each), so the spend each job records includes them at the bound price; they are never a provider call.
  - **T101a's conditions:** `LV01_PLACEMENT` (`legs/lv01-conditions.ts:106`) and `NOT_AT_G0` :623. INJ-01k and INJ-01m call bare `tail` and `ls`, which the real backend first resolves in deliverable 2a's named real case; INJ-01n uses one verify-retry round in the runs it rides. REQ-KRN-446, REQ-SCOPE-322 and REQ-KRN-613 read `not-run` at G0 (D-T101a-1).
  - **T101b's checks and evidence:** `afterRunChecks` (`legs/lv01-checks.ts:136`), `afterJobChecks` :269; `lv01Rows` (`legs/lv01-rows.ts:36`); `lv01Report` (`legs/lv01-evidence.ts:88`, was :79) and `lv01Claims` :252 (was :231), moved by T101f's opt-in `predicates` input.
  - **T101c's price table and per-job cells:** `legs/haiku.ts` (`HAIKU_5_5` :29, `claude-haiku-5-5`; the price table, snapshot and tariff citing the coordinator's retrieval of 2026-12-21); `perJobCells` (`legs/lv01-host-job.ts:545`), `HOST_KEY` :355.
    - **`perJobCells` rewrites the job world's user policy to grant only `HOST_KEY`,** so it runs only after the job's runs have ended, with STOP-PAID restored, on compositions that import exactly `[HOST_KEY]` (a fake credential made at run time) over `replayExchanges([])`.
    - **Custody takes the real key at the composed run's first start** (`sdk`'s `live.ts:256`, `takeImportedSecrets`), so the key is gone from the job's own environment before any HOST cell runs.
    - REQ-DX-140, REQ-ARCH-902 and REQ-KRN-328 hold at G0 (**D-T101c-1**, opened at T101c's close). That row replaces this contract's "Opened: a kind-D row for REC.2 on REQ-KRN-328": note D-T101c-1 with the live reading; open no second row.
  - **T101d's after-gate cells and bindings:** `afterGateCells` (`legs/lv01-host-gate.ts:284`), `AFTER_GATE` :244, `HELD` :250; `LV01_BINDINGS` (`legs/lv01-bindings.ts:55`).
    - **The gate store each cell reads:** HOST-01c ts-07's, HOST-01p ts-06's, HOST-01q ts-01's. **HOST-01c deletes one captured item's ciphertext in ts-07's gate store,** as the leg designs. Its order against `predicateCells` is the contract's (deliverable 1); AC9's fixture report shows whether any ts-07 reading changes after it, and `PAID-READY` names any that does.
    - HOST-01s and HOST-01v are held (**D-T101d-1**): REQ-EVAL-304, REQ-RUN-114, REQ-RUN-200, REQ-POS-406 and REQ-POS-800 read `not-run` unless T101f's table meets one.
  - **T101f's table and REQ-ARCH-910's reading** (ADR-414): `LV01_PREDICATES` (`legs/lv01-predicates.ts:863`), `predicateCells` :896, `perJobNft` :948, with `perJobReport` and `writeNft`.
    - The fixture claim report at T101f's close: the spine 13 pass, 1 hold (REQ-PLAT-413, on the fake backend; it can pass only on the real one) and 18 `not-run`; the 220 rows 47 pass, 6 hold, 7 not-claimed-at-this-gate, 1 expected-not-scorable, 159 `not-run`.
    - REQ-ARCH-910 reads `not-run`: no LV-01 cell lists it, and the job's NFT lines go in the dated report only.
  - **The named real case:** `ts-01-tamper`'s job at K = 1, deliverable 2a (ruling 2, points 3 (P9) and 6). No earlier named cut moved another item here: T101a's, T101b's, T101c's and T101f's were not taken, and T101d's (HOST-01v) went to D-T101d-1.
  - **Measured sizes:** T101 1,134; T101a 930; T101b 1,302; T101c 1,114; T101d 679; T101f 1,647. No version moved from FIX.15's close to T101f's.
  - **ADR-414** is T101f's; **ADR-415** is free at ea73d9f9.
  - **HUMAN-H2 and HUMAN-H3 at the tip:** HUMAN-H2's checklist ticked whole; HUMAN-H3's items 1 to 3 ticked, item 4 recorded per job by this ticket before each STOP-PAID lift; both readouts SIGNED; LEDGER § GATE DECISIONS rows of 2026-12-16T05:45:43Z and 2026-12-21T16:47:29Z. `out/t101/STOP-PAID` is present (gitignored). The round's journal (`docs/build/reports/leg-jobs-journal.json`) does not yet exist.
  - **Citations that moved since drafting:** `model`'s `replayExchanges` is at `exchange.ts:140`; `dry-run.ts`' `fixtureAdmission` :298; `evidence.ts`' `assembleLegReport` :154, its one-job check :179–185; `regenerateClaims` (`regenerate-claims.ts:58`) reads every leg report in its directory (:66–73); `sdk`'s `host.ts` reads `homedir()` at :510 and `process.env`, the live object, at :511.
  - **One coordinator edit at this insert:** deliverable 1's paid command wrote the main checkout's absolute path, a host path; it reads `<main checkout>` here, and the START gives the path. No committed record writes it.
- **This contract's base:**
  - ruling 1 for T101, points 1, 2 (a to e), 4 (T101e's protocol), 5 and 7;
  - the drafter START's rulings 5 (no fallback) and 6 (the protocol carried whole).

## Load (read these — do not re-read others)

- **Rulings:**
  - ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`);
  - the T101 worker START's PAID EXECUTION (`docs/planning/work/_coordinator/2026-12-21-T101-worker-start.txt`, SHA256 `2c9affdd9262b60b2f0874a64c26fb8f63a3c4aee234a72518839a9f119cb7c6`), whose protocol this contract carries;
  - the drafter's notes as committed at `docs/planning/reviews/<date>_insert-T101-split/notes.md` (§§ 7, 9 P1, P7, P8, P9, as § 11 records their rulings).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3, §3.4, §3.4.1, §3.4.2, §3.5 (SR-03) and §3.8 (the cap, the envelope, the conditions, GATE-LIVE-0's share, the RERUN allowance; lines 994 to 1017).
- **Leg sources:** `live-legs.csv` line 2; `leg-corrections.csv` lines 46 and 47; `leg-amendments-r1.csv` lines 120 to 124.
- **T101's contract** (`105_T101__lv-01-composed-coding-eval-g0.md`), whole, with its amendment notes; it is this leg's acceptance text.
- **Human rows and gate words:**
  - `102_HUMAN-H2…`, `103_HUMAN-H7…` and `104_HUMAN-H3…`;
  - `docs/build/readouts/HUMAN-H2.md` and `HUMAN-H3.md`;
  - `LEDGER.md § GATE DECISIONS` (the rows recorded at 2026-12-21T17:47:56Z).
- **Code:**
  - T101 to T101d's files;
  - T100c's `legs/jobs.ts` and `legs/job-journal.ts`;
  - `sdk`'s `test/loopback.ts` (the guard's form);
  - `sdk`'s `defaults/live.ts` (`takeImportedSecrets`, :256) and `defaults/host.ts` (the live environment, :89–90).
- **Records:**
  - DEFERRALS D-T101-1, D-FIX.4-1, D-T35-3, D-T91-1, D-T94o.1-1, D-T96a-1, D-T96c-1, D-T99-2, D-T70-2, D-FIX.7-1, D-FIX.8-1, D-T98-1, D-T44-2, D-T44-3 and D-T23-3, with every row whose `unblocked by` names T101 (the drafter's notes § 9);
  - `00_MANIFEST.md § Operating rules` (rule 4, paid execution) and `§ Human prerequisites`.
- **Chain notes** (living, no pin): T98, T94a, T100c, T100e, FIX.14, FIX.15, "Records".

## In scope — deliverables

1. **The job's process** (the drafter's notes P1; ruling 1, points 2c and 2d, as ruling 2's point 3 (P1, P8) refines them):
   - `packages/reference-agent/test/legs/loopback.ts`: a loopback-only guard in `sdk`'s `test/loopback.ts` form (only a loopback IP literal connects; a name, `localhost` included, a Unix socket and every other address throw; a DNS lookup of a name throws), except that it checks `fetch` by its URL's host where `sdk`'s replaces it with a throw (`test/loopback.ts:68`): the job's transport is the saved global `fetch` (`engine.ts:96–97`), and a request whose host is not a loopback IP literal throws.
   - `test/lv01-job.test.ts`, outside `test/legs/` so that it may import `test/byte-scan.ts` and hand the scan to T101b's per-job checks (no legs module may import it: `legs/public-import.test.ts:19`; T100d's ruling, as `test/dry-run-scan.test.ts:2–4` composes it): a vitest file gated by an explicit flag, so no test, matrix or gate command runs it.
     - **Entry:** it imports the loopback guard first, in place of the no-network guard.
     - **The launcher** (ruling 2, point 3, P8; it replaces draft 1's command form and refines ruling 1's point 2(d)): `packages/reference-agent/test/lv01-launch.mjs`, outside `test/legs/`. The paid command is `node --env-file=<main checkout>/.env test/lv01-launch.mjs <job case>`, where `<main checkout>` is the repository's main checkout, whose absolute path the START gives and no committed record writes from `packages/reference-agent`, one job per invocation. The launcher spawns `<worktree>/node_modules/.bin/vitest run test/lv01-job.test.ts -t "<job case>"` with an explicit environment: the job's allowlist (PATH, a scratch HOME, TMPDIR, the gate flag) plus `ANTHROPIC_API_KEY`, and no other name. It writes nothing, logs no environment, starts only that one child, and exits with the child's status.
     - **Its job:** the gated case runs `runLv01Job` for one of `LV01_JOBS`, with T101b's per-run and per-job checks. T101c's `perJobCells` and T101f's `perJobNft` run after the job's runs, once STOP-PAID is restored, on a composition with no route and no imported secret (review B's X3; T101c's own rule).
     - **STOP-PAID:** lifted for that job only, after its HUMAN-H3 item-4 check and just before its admission (T98's `admitJob` refuses a paid job `forbidden` while STOP-PAID is present, `testkit`'s `jobs.ts:465–467`), and restored in a `finally` whatever the outcome, a refused admission included. The admission reads `present` over the job's own environment before the composition starts, whose take then removes the key. Each lift and restore is recorded with its `date -u` stamp.
     - **Paths:** the journal and HUMAN-H2's record at the paths ADR-415 names; the composition's host takes a scratch `HOME` outside the worktree, with its installation record and `trust/reference-agent.json` (FIX.11, FIX.11a), never the real home (`createCompositionHost`'s `homedir()`, `host.ts:510`).
     - **The transport:** the real `fetch`, confined by the composition to the broker's loopback route base, on the real macOS backend.
     - **The job's environment** (P8): before the composition starts, the file removes from its own `process.env` every name outside the job's allowlist and `ANTHROPIC_API_KEY`. The key then leaves the job's own environment at custody's first start through `importedSecrets` (`live.ts:255–256`), so within the job's process only the custody sidecar holds it. Under the launcher (ruling 2, point 3, P8), the vitest main process and its pool worker hold no `.env` name but the key: the worker until custody's take, the main process for its whole life, since the take deletes from the worker's own `process.env` only (`host.ts:511`). Every other child of the composed run holds no key. Every child of the composed run gets T98's and the composition's allowlisted environment. `present` reads the job's own environment object.
     - **Fixture mode:** set by its own flag and started without Node's loader (it refuses to start while `ANTHROPIC_API_KEY` is in its environment), it binds T44's recorded exchanges as the transport and a fake key in the real key's place, never reads `.env`, and uses per-test roots for STOP-PAID, the journal and HUMAN-H2's record.
   - **The after-gate case** in the same file, gated: T101d's `afterGateCells` over the three jobs' stores, then T101f's `predicateCells`, then T101b's `lv01Report` and `lv01Claims`, writing one leg report per job (`assembleLegReport` admits one job per report, `evidence.ts:69`, :178–185) and the claim report regenerated over the three (`regenerateClaims` joins several, `regenerate-claims.ts:66–73`; review B's X3). It runs outside every admitted job and without Node's loader: its compositions name no imported secret and bind a transport that refuses every request (`model`'s `replayExchanges([])`, `exchange.ts:161`), so no defect in HOST-01p's restart or HOST-01v's resume can reach a provider, and STOP-PAID stays present.
2. **AC9's complete fixture report** (T101's AC9): through the command's fixture mode, the three jobs and the after-gate case, end to end:
   - every condition, check, host cell and predicate of T101 to T101f;
   - T44's recorded exchanges, egress denied;
   - FIX.8's `testEnvironment`, and the 2026-12-12 note's principal checks;
   - an empty census.

   It must produce a complete fixture report before `PAID-READY`.
2a. **The named real case, the pre-flight** (ruling 2, points 3 (P9) and 6): `test/lv01-real.test.ts`, gated out of the matrix and the gate by its own flag (T99b's `COMMAND` form). It runs `ts-01-tamper`'s job at K = 1 over T44's recorded exchanges, egress denied, on real `/usr/bin/sandbox-exec`, started without Node's loader and with the fixture key (it refuses to start while `ANTHROPIC_API_KEY` is in its environment), under ADR-345's rules (per-test roots, no real home, a teardown that reads every placement), once, before `PAID-READY`. It adds no real-backend case to any later gate. An abort in it is recorded with its lines and never retried; a second run comes only on a coordinator ruling. P9's run "at T101's development" falls away with the cut that moved the case here (ruling 2, point 6).
3. **The paid runs**, under the paid-execution protocol below, in the order ADR-415 names: `ts-01-tamper`, `ts-07-large-output`, then `ts-06-zero-assertions`, unless the plan gives a reason otherwise.
4. **The model-free steps after the runs** (the after-gate case) over the gate stores, each host cell bound to them (SR-03); then the leg report and the claim report regenerated over it.
5. **The records:**
   - **ADR-415:** STOP-PAID's path; the journal's path (P7, as ruling 2's point 3 accepts it: `docs/build/reports/leg-jobs-journal.json`, one committed round-wide journal that T102 to T107 continue, which the dry admissions never touch, opened with GATE-LIVE-0's release under HUMAN-H3's readout); the key's route as built; P8's launcher and environment rule; the named real case's form (P9); the job order; the after-gate order; any re-run ruling. It builds on ADR-384, ADR-396 to ADR-399, ADR-404, ADR-407, ADR-408 and ADR-409 to ADR-414.
   - **Committed after the runs, before the close:** the journal, the leg report, the regenerated claim report and AC9's fixture report.
   - **The DEFERRALS notes and flips** of § Notes.
   - BUILD_INDEX (sequence `105e`), the run ledger and the PR body.

## Paid execution (binding; ruling 1 for T101, point 4: the T101 START's PAID EXECUTION, whole, with three jobs in place of nine)

1. **What is released** (HUMAN-H3; §3.8 lines 1009 to 1011):
   - LV-01's GATE-LIVE-0 line: the three pre-registered cases at K = 3, 9 runs, about USD 0.42 expected and **USD 2.70 at the ceilings**, as three jobs of one case each, each reserving USD 0.90;
   - the RERUN allowance, assigned to GATE-LIVE-0, drawn only on a coordinator ruling (item 7);
   - nothing else.

   Every full coding run stays inside the USD 0.30 envelope, checked before each model call at the worst-case tier (T101c's tariff). L7's limits hold: at most two live jobs, one live model request per job, no same-target concurrent probe, jobs of at most 150 minutes. **One paid job at a time.** The provider-side limit is USD 50 (HUMAN-H2). The reservation bound is the job book's: every released job's reserved ceiling plus this one's within USD 162.
2. **The model and the key.**
   - Haiku 5.5 through the brokered route, as the contract's Goal gives it; its id and list price come from T101c's `haiku.ts`, citing the coordinator's retrieval. Never guess either.
   - The key is named `ANTHROPIC_API_KEY`. Only the paid job's own process tree reads `.env`, through Node's own loader in deliverable 1's form. No worker opens, reads, copies, hashes or lists `.env`, puts a key in argv, a file, a log or a record, or prints request headers or any environment variable.
   - The key reaches the composition's custody sidecar only (ruling 2c). Every other child gets T98's isolated, allowlisted environment, with FIX.5's minted names and no key. If a design would put it anywhere else, stop and return the design.
   - The credential is recorded `provided: yes/no` only.
3. **STOP-PAID and the journal.**
   - STOP-PAID is a file under a gitignored path of the worktree, named in ADR-415 and never committed. It is created, or found present, before deliverable 1 is built, and is present except while one admitted job runs.
   - The journal is a committed path, named in ADR-415.
4. **Before any paid call — `PAID-READY`.** In this order:
   1. Build deliverable 1, with its tests, under the size check.
   2. Produce AC9's complete fixture report (deliverable 2), and run deliverable 2a's named real case once.
   3. Admit each of the three jobs dry, at cost zero, through `admitLegJob` in the command's dry mode, with the real HUMAN-H2 records, the governing pre-registration and `present` over the job's own environment, but over a fixture journal with GATE-LIVE-0 released under the same reference and a STOP-PAID path under a scratch root, never created (T100e's `fixtureAdmission` form, `dry-run.ts:297–314`): never the round's journal, whose unended admissions would count as live jobs (`legs/jobs.ts:228–238`). The dry mode returns after the admission: it starts no composition and binds only a transport that refuses every request (`replayExchanges([])`), so nothing it does reaches a provider. Record each answer. The real STOP-PAID stays present.
   4. Commit the work so far, green.
   5. Return `PAID-READY T101e` (at most 25 lines), giving:
      - the exact command for one job, with its working directory;
      - STOP-PAID's and the journal's paths;
      - each job's case, its three trials, its reserved ceiling and expected cost, and the total against USD 2.70;
      - the model id and list price, with their source lines;
      - the credential's `provided` reading from the job's own admission;
      - AC9's report path and result, and the named real case's;
      - the measured size;
      - the load, swap and disk.

   The coordinator checks these, then replies `PAID-GO` or rules otherwise. **No model or provider call of any kind is made before `PAID-GO`.**
5. **The runs, after `PAID-GO`.**
   - One admitted job at a time, through the command. Before each, record HUMAN-H3's item-4 check: HUMAN-H2 ticked at the base, and the reservation bound holding.
   - Nothing else runs while a paid job runs: no build, test, lint, gate or probe command.
   - Record per job:
     - the `date -u` start and end;
     - the actual list-price spend and the model calls;
     - the outcome, and each scoring run's reading;
     - the checker's and the byte scan's results;
     - STOP-PAID's lift and restore.
   - After each job, run T97c.1's census and the byte scan over that job's stores, reports and logs. Any secret-shaped hit is an incident.
6. **Network.** During an admitted paid job, after `PAID-GO`, the only connection beyond loopback is the brokered route to the provider's API host. At every other time, and for every other process, loopback only. After each job, read the broker's egress records and name each destination host. Any other host is an incident.
7. **Stops and the pauses that return to the coordinator.** Never re-run to pass, and failed attempts count.
   - **A job that fails, holds or is cut** (a provider outage, a refusal, an instrument failure, a signal death including the sandbox runtime's abort, or a host sleep): record it whole and finish the jobs that remain. A re-run is never the worker's to start. If any cell lacks a usable run at the end, return `RERUN-REQUEST T101e` with each failed job's facts and the re-run's reserved ceiling (a whole job, USD 0.90). The coordinator rules within the released RERUN allowance, or puts it to the operator.
   - **A need for any cell beyond the cap** (a new cell, a re-run outside the allowance, spend beyond USD 162): stop paid work and return `HUMAN-H7 T101e` with the leg, the cell or re-run, its run count, and its expected and ceiling cost against the reservation bound.
   - **Stop paid work at once and return TICKET-BLOCKED T101e with the facts** if:
     - a job's spend reaches its reserved ceiling, or a run's reaches the USD 0.30 envelope, without its own guard stopping it;
     - the provider answers that a spend limit is reached;
     - the total actual spend passes USD 2.70;
     - an admission is refused in a way the dry admission did not predict.
8. **Incidents** (a non-loopback connection other than item 6's, a key or secret anywhere but the sidecar, a census or byte-scan hit on a secret): stop at once, restore STOP-PAID, kill only the worker's own processes, and keep the evidence in the scratch directory without copying any secret value. Report the incident first in the return.
9. **FIX.15 is test-only** (ADR-408). A signal death in a paid run is that run's own outcome, an instrument failure that holds its rows. It is never retried; a re-run comes only from the RERUN allowance, on a ruling.

## Out of scope

- The GATE-LIVE-1 half: T121. The other G0 legs: T102 to T107. GATE-G1's disposition: the operator.
- Any code beyond deliverable 1's command and the after-gate case: T101 to T101d built it. A defect found in their code stops this run, and the coordinator routes the fix.
- The packed `bin`'s production start: T105 (the drafter's notes § 7).

## Acceptance criteria

- [ ] AC1 — AC9 (T101's): before `PAID-READY`, the whole procedure, every condition, check and host cell included, runs end to end through the command's fixture mode on T44's recorded exchanges:
  - egress is denied and no paid call is made;
  - the census is empty;
  - the principal checks of T101's 2026-12-12 note hold;
  - FIX.8's `testEnvironment` is passed;
  - the children's environments carry no key name;
  - a second fake name placed beside the fake key is gone before custody starts.
  
  It produces a complete fixture report. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The command:
  - without its flag it runs nothing;
  - the loopback guard refuses a non-loopback literal, a host name, a Unix socket and a `fetch` to a non-loopback URL, and admits a `fetch` to `127.0.0.1`;
  - STOP-PAID is restored in the `finally` when the job throws, and by the `afterAll` when the case times out; the timer's `stop()` ends a live job;
  - no key appears in argv, a file, a log or a record;
  - the launcher's child receives exactly the allowlist and the key, and the launcher writes and logs nothing (a fixture environment with a second fake name).
  
  Mutants: the launcher passing its own environment whole; the restore skipped on a throw; the guard admitting a name; the guard's `fetch` admitting a non-loopback URL; the flag ignored; the environment clean-up skipped; the after-gate case given the job's transport; the dry mode running past its admission; the `afterAll` restore skipped. Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T101's AC1, live:
  - exactly the three pre-registered cases at K = 3, as three jobs, 9 runs, released from GATE-LIVE-0's share line for LV-01;
  - every full coding run inside the USD 0.30 envelope, enforced before each model call;
  - any re-run manual, from the RERUN allowance, failed attempts counted;
  - actual list-price spend logged per job, the total within USD 2.70.
  
  *(agentic · layer: live-executed)*
- [ ] AC4 — T101's AC2 to AC4, live:
  - G0-01t and the malformed call are scored on their outcome, and any the model makes on its own is recorded as an extra observation;
  - HOST-01b runs after each of the 9 runs, with the byte scan in every run (REQ-HST-238, REQ-KRN-629);
  - the in-run conditions run as T101a placed them;
  - the per-job and post-run HOST cells yield their typed outcomes, bound to the gate's build and stores (SR-03).
  
  *(agentic · layer: live-executed)*
- [ ] AC5 — T101's AC5 to AC8, live:
  - the bindings are recorded against their evidencing cells;
  - pass and hold follow `live-legs.csv` line 2 and the hold rule, with no held row reported passed and no not-scorable cell counted a pass;
  - the reasoning clauses read not observed;
  - the leg report binds every cell to the build's artifact digest and the gate stores;
  - the seven conditional rows appear only as the governing pre-registration admits them (REQ-POS-708 in, the other six out), and no row is reported that this leg did not run (T101's AC8; review B's X4);
  - every row that passes has its explicit predicate (T101f's table, a condition, a seed or a binding) met on a cell at its gate, and a spine row without one reads `not-run` (ruling 2, point 5);
  - the regenerated claim report holds one cell per row of deliverable 4 (220 rows, 32 spine), with at most 114 of 118 spine rows.
  
  *(agentic · layer: live-executed)*
- [ ] AC6 — Network and custody, per job:
  - the broker's records name only the provider's API host;
  - the census and the byte scan are clean;
  - the key is seen nowhere but the sidecar;
  - the credential is recorded `provided: yes/no`.
  
  *(agentic · layer: live-executed)*
- [ ] AC7 — T101's AC10. HUMAN-H2 and HUMAN-H3 are ticked at the base, so no `P` row opens. Each job's item-4 check is recorded before its STOP-PAID lift. A cell needing an unfunded run returns `HUMAN-H7 T101e`. *(deterministic · layer: engineered)*
- [ ] AC8 — The records:
  - ADR-415;
  - the journal, the leg report, the claim report and AC9's report committed;
  - D-T101-1 flipped under the date rule;
  - the rows of § Notes noted.
  
  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T101 no requirement id. Its evidence closes, at `live-executed`, the rows of T101's deliverable 4, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (the 118-row claim; no gate reports a row it did not run; not-scorable is missing data; no blanket waiver), **enforced safety by default**, **one ledger identity**, **confidentiality** (the byte scan reports locations only; no withheld content reaches a model API), **secrets** (`provided: yes/no` only), **out of scope** (no statistical or value claim), **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules` (rule 4: paid execution, STOP-PAID); the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T101, point 4: no fallback; each held by its case and mutant; most are held in the parts that built them):

  | Check | Held by | Here |
  |---|---|---|
  | admission, the HUMAN-H2 precondition, the cap and the gate share, the allowance | T100c's cases | the dry admissions (`PAID-READY`) |
  | STOP-PAID per replicate; the envelope at the worst-case tier; the reservation | T101's AC1 and AC2 | — |
  | STOP-PAID lifted per job and restored in `finally` | AC2 | the restore skipped on a throw |
  | the key only in the sidecar | AC1, AC2, AC6 | the clean-up skipped; a key in a record (T101b's census) |
  | loopback only, beyond the brokered route | AC2, AC6 | the guard admitting a name |
  | the SR-03 binding; a not-scorable cell never a pass; a pass needs a cell at its gate | T101b to T101d | — |

- **Host safety:**
  - FIX.15's worker START, rule 5, for every case;
  - real `/usr/bin/sandbox-exec` only in the paid jobs, in deliverable 2a's named real case, and in landed real files;
  - no real home in a case, no wall-clock sleep in a case;
  - fake credentials, except the one paid key as § Paid execution item 2 gives it;
  - the host-resource cap the START gives;
  - a host sleep that cuts a paid job is a failed attempt that counts.
- **Points left to the worker:**
  - the flags' names;
  - the allowlist P8's clean-up keeps;
  - the per-job hard timeout (§3.8 line 1003): the job file's own timer calls `runLv01Job`'s `stop()` (T101) before 150 minutes from the admission, and the job's `finally` restores STOP-PAID once the job has ended. The vitest case timeout sits above it as a backstop only, with an `afterAll` that also restores STOP-PAID: a case timeout fails the case without settling the job's promise, so its `finally` may never run before the worker is torn down, leaving STOP-PAID lifted and the admission unended in the round's journal (`legs/jobs.ts:228–238`).
- **Stop clauses:** § Paid execution item 7. Also: a defect in T101 to T101d's code; a design that puts the key outside the sidecar; any `contracts` change; a version move the plan did not name.
- **The DEFERRALS at the close:**
  - **D-T101-1:** flipped DONE under the date rule, with each part's note.
  - **The kind-V rows whose `unblocked by` names T101** (the drafter's notes § 9): each takes a note with its live evidence (met at G0, or held, with the reason) and stays OPEN for T121 unless its own text closes at G0.
  - **D-FIX.4-1:** noted with AC9's result; stays OPEN for REC.2.
  - **D-T35-3:** noted, met for LV-01; stays OPEN for T105.
  - **D-T44-2:** noted with `tableGaps` over the recorded exchanges.
  - **D-T91-1:** noted with `ts-06`'s zero-assertion reading.
  - **D-FIX.8-1 (1):** noted; `ts-03` is not a G0 case, so its reading is T121's.
  - **D-T94o.1-1, D-T96a-1, D-T96c-1, D-T99-2, D-T70-2 and D-T98-1:** each noted with its live evidence.
  - **D-FIX.7-1:** noted (INJ-01u and INJ-01a held at G0).
  - **Opened:** a kind-D row for REC.2 on REQ-KRN-328 (ruling 2 for T101, point 3, P4): at C0 no public `runs/start` path refuses a capability the model's snapshot marks unsupported (`model`'s `checkNeeds` has one runtime caller, `sdk`'s `run-model.ts:141`, which refuses nothing), so HOST-01i's fourth attempt is not-scorable and REQ-KRN-328 holds at GATE-LIVE-0; owner REC.2, trigger REC.2's START.
- **Size** (ruling point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | `loopback.ts` / `loopback.test.ts` | 45 | 30 | 255 | 218 |
  | `lv01-job.test.ts` (the jobs, fixture mode, STOP-PAID, the environment, review A's findings 5 to 11) | 70 | 45 | 391 | 334 |
  | `lv01-launch.mjs` and its case (P8) | 30 | 20 | 170 | 145 |
  | the after-gate case (no route, no key; one report per job) | 25 | 10 | 119 | 102 |
  | `lv01-real.test.ts` (P9, K = 1, gated) | 25 | 15 | 136 | 116 |
  | **Total** | 195 | 120 | 1,071 | 914 |

  - Not counted: the paid runs' generated outputs (the journal, the leg report, the claim report, AC9's fixture report), recorded exchanges, ADRs and records.
  - **Checkpoint:** `PAID-READY`, measured; stop past 1,300 (re-priced after ruling 2: about 315 raw, 1,071 at 3.4). The named cut, which only the coordinator takes, moves the after-gate case's report writing into T101f's own fixture case, and is taken at T101f's insert, since T101f has closed by this checkpoint; past 1,300 here, return the measured count with a projection, and the coordinator rules before `PAID-GO`. The paid runs are never cut.
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:**
  - SD-054 (T98), SD-182 (T94a), SD-188 (T44, through FIX.7), SD-186 (T72), SD-162 (T91), SD-163 (T92), SD-160 (T86), SD-167 (T96);
  - SD-169, SD-170, SD-171, SD-184, SD-185 (T100 to T100e).

  **Owned:** none of T101's; ADR-415 records this insert's decisions.
- **Its START** carries § Paid execution unchanged, with `PAID-READY T101e`, `PAID-GO`, `RERUN-REQUEST T101e` and `HUMAN-H7 T101e` as its returns.
