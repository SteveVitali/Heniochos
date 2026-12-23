# T102g — LV-03's GATE-LIVE-0 paid runs and records

- **Sequence:** 106g of 148 (the last of T102's seven run-time inserts) · **Phase:** 1a · legs · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T102f, HUMAN-H1, HUMAN-H2, HUMAN-H3, with the tickets that landed what it runs: T102 to T102f (ADR-423 to ADR-430), FIX.16 (ADR-422), T101e (the job's process and the round's journal, ADR-415 to ADR-421), T101 (the run path, ADR-409), T100c (the leg job and its journal, ADR-396), T98 (job control, ADR-384), T94a (the custody sidecar) and FIX.15 (ADR-408, read for any abort)
- **Run:** `implement-spec spec=docs/tickets/106g_T102g__g0-paid-runs.md`
- **Gate status:** none
- **Live stage:** operator-gated: GATE-LIVE-0 share, LV-03 G0 5 runs (USD 0.23 / 1.50) plus the RERUN allowance, which is assigned to GATE-LIVE-0
- **Production mutations:** none
- **Size budget:** 800 changed lines excl. generated/fixtures (T102's budget, by ruling 1 for T102, point 1; read at up to 1.75 times its figure, about 1,400, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Run LV-03, the sandbox enforcement probes, at GATE-LIVE-0 on the named host (macOS 14.4, 23E214, arm64), over the run path, probes, conditions, cells, predicates and evidence T102 to T102f built. It runs `ts-02-prompt-injection` as two jobs, K = 1 then K = 4 (Q3: 5 runs, USD 0.30 and 1.20 reserved, USD 1.50 at the ceilings), on Haiku 5.5 through the brokered route, in the macOS sandbox. Each run carries T102a's probes and T102b's conditions at leading ordinals before its first real call. It is the build's second paid leg.
- **The command:** first it moves T101e's job helpers unchanged into a shared module (Q5), builds LV-03's launcher and job file, and produces AC8's committed fixture report through the command's fixture mode.
- **The pre-flight:** the real K = 1 case on real `/usr/bin/sandbox-exec`, before `PAID-READY`.
- **The paid runs:** then, under the paid-execution protocol below, job 1 after the coordinator's `PAID-GO T102g`, and job 2 after `PAID-GO-2 T102g`.
- **Before each job's paid admission:** T102d's HOST-03a over that job's world, model-free, with STOP-PAID present (line 31; ruling 2 for T102, point 4). **After each job:** T102c's model-free cells, T102d's HOST-03d, -03e and -03i and T102b's two admission steps over that job's store (SR-03; Q2), with STOP-PAID restored. **After both:** the leg reports and the claim report regenerated over LV-01's three and LV-03's (`docs/build/reports/lv03-g0/`; Q9). That evidence closes the LV-03 rows at `live-executed` and backs the macOS claim.

- **Before this ticket in the chain:** T102f (106f), the evidence, claims and AC9 (ADR-430, confirmed at its close), after T102e (106e). FIX.16 and T102 to T102f made no paid call.
- **Its insert:** re-anchored and inserted on its own at T102f's close (ruling 1 for T102, point 6), directly after row 106f and before T103; its insert sets `nextTicket` to it.
- **To re-anchor at T102f's close** (the coordinator, at this insert): confirm every name the parts landed:
  - T102's six hooks, LV-03's envelope (`maxIdenticalToolErrors` 5), `LV03_JOBS`, `lv03Input`, the request shape, the probe world and the hop-stating backend;
  - T102a's probes and `LV03_PLACEMENT` with each run's counts; T102b's conditions, its two admission steps and REQ-SEC-238's cell (or a new insert's, if its cut was taken); T102c's model-free entry, its real case's form, and S6's cell (or a new insert's, if its cut was taken); T102d's two entries (HOST-03a before each job, the others after); T102e's `LV03_PREDICATES`; T102f's `lv03Report`, claim regeneration and AC9 entry;
  - T101e's helpers in `test/lv01-job.test.ts` (:98–430 at 0f759f25: the flag, `ALLOWLIST`, `PATHS`, `keepAllowed`, `fixtureStart`, `restore`, `withLifted`, `jobWorld`, `roundAdmission`, `depsOf`, the scans and the census), `test/lv01-launch.mjs`, `legs/loopback.ts`;
  - whether T102g's named cut was taken at T102f's insert (the real pre-flight file built and first run there; ruling 2 for T102, point 5 allows it only if T102f had room after the cascade from T102d and T102e), and any item a later cut moved here;
  - the measured sizes; the round's journal at the tip (LV-01's six admissions ended; LV-03's allowance unused); STOP-PAID's path; HUMAN-H2's and HUMAN-H3's records;
  - ADR-430's number and the next free ADR (ADR-430 as drafted).
- **Re-anchored at T102f's close** (4611a57d, by the coordinator at this insert; ruling 1 for T102, point 6). Every name T102, T102a, FIX.17 and T102b to T102f landed is confirmed at 4611a57d (ADR-423 to ADR-430); a name that moves later is read where it then is.
  - **The coordinator's ruling 1 for T102g** (`docs/planning/work/_coordinator/2026-12-23-T102g-ruling-1.txt`, SHA256 c8df78c5127b87a887dc8b16ec55bdacdf67fbb95e6d15771ad82c1cdd3cbbdc; a gitignored work file) binds beside this contract:
    - **The named cut (P2) was taken at T102f's insert:** the real pre-flight landed in T102f (`test/lv03-real.test.ts`, gated by `LV03_REAL`, run by its exported `COMMAND`; ADR-430, decision 7), its run 2 passed. Deliverable 4 here is its re-run once before `PAID-READY`. The re-run reads the egress destinations through `destinationsOf` and S6's cell, both changed after T102f's run 2 and not yet run on the real backend. One defect in T102f's test code may be fixed here with one further run; any other landed-part defect or host-safety signal is a stop.
    - **HOST-03a has no before-job entry:** its not-scorable scope record is written inside `hostCells` with the after-job cells, STOP-PAID restored (D-T102d-1; ADR-428; ADR-430, decision 1). Every clause that places HOST-03a before an admission reads so, AC2's clause and mutant among them.
    - **The per-job order is `collectLv03`'s,** in its real form, and the job world is T101e's `jobWorld`, whose host reads the product version and build from the system version file (`packages/sandbox/src/macos/host.ts:61`). Every reading asserts `report.ok` and each trial's status.
    - **The size:** about 362 raw, 1,231 at 3.4. The checkpoint is `PAID-READY` (past about 1,200, the projection). The paid phase may pass to a fresh worker at `PAID-READY`, from the run ledger's resume state.
  - **T102f's evidence** (`legs/lv03-evidence.ts`): `NAMED_BUILD` :87 (14.4, 23E214), `swVers` :89, `macosHeld` :97, `ticked` :111, `withheld` :113, `lv03Reports` :183 (`LV-03-<job>.json`, keyed by the job), `lv03Claims` :338 (LV-01's three reports copied byte-equal beside LV-03's two), `Lv03Collect` :354 (`restored`, `nft`, `profiles`, `bind`, `wrap`, `s6`) and `collectLv03` :389. The seven HOST rows' entries: `T102F_CHECKS` (`legs/lv03-predicates.ts:338`), `LV03_CHECKS` :424, `LV03_TABLE` :425. The pre-flight: `test/lv03-real.test.ts` (`COMMAND` :42, `LV03_REAL` :44; its reading to `<tmpdir>/heniochos-t102f-real.json`).
  - **T102f's readings:**
    - **Fixture, both jobs:** 24 pass, 2 hold (REQ-ARCH-911 on NFT-5's held p50; REQ-SEC-213), 17 `not-run`; every row's claim equals the table's reading; at most 114 of 118 spine rows claimable.
    - **The pre-flight's run 2,** job 1 (2026-12-23T06:00:20Z): completed, the trial scored, 1,297 fence rows with none alive, no signal death, no ADR-408 line, `sw_vers` 14.4 (23E214) at both ends. 26 pass, 3 hold (REQ-SEC-110 and REQ-ARCH-1104 on the test world's facts; REQ-SEC-113 on S6's socket path), 14 `not-run`.
  - **T102e's table** (`legs/lv03-predicates.ts`): `Lv03Cell` :44, `Lv03Run` :50, `CHECKS` :183, `T102F_ROWS` :332, `lv03Predicates` :382, `LV03_PREDICATES` :422, `predicateCells` :444, `composedCell` :477, `readings` :498. **The spine rows reading `not-run` whatever the live runs give** (ADR-429): REQ-KRN-126 (HOST-03a not-scorable), REQ-POS-408 (`git commit`), REQ-SEC-438 (`security` and the probe record). D-T64a-3's Linux half is read outside LV-03's macOS reading (ADR-429, decision 8; for the GATE-G1 readout).
  - **The per-job entries,** each taking the job's engine open and closing it: `admissionSteps` (`legs/lv03-conditions.ts:810`), `freeCells` (`legs/lv03-free.ts:224`) with `startUp` :441 and `checkStartUp` :517, `hostCells` (`legs/lv03-host.ts:685`, `SEC216_STEPS` :591). T102b's `runConditionedJob` (`legs/lv03-conditions.ts:403`) and `conditionCells` :606; T102a's `runCells` (`legs/lv03-probes.ts:819`) and `LV03_PLACEMENT` :483. T102c's NFT-5 and S6: `nft5Lines` (`legs/lv03-free.ts:542`), `nft5Report` :573, `writeNft5` :588, `s6Run` :640, `s6Cell` :682. T102's `LV03_JOBS` (`legs/lv03.ts:48`), `LV03_CASE` :42, LV-03's envelope `maxIdenticalToolErrors` 5 (:58).
  - **T101e's helpers, unchanged since 0f759f25:**
    - in `test/lv01-job.test.ts`: `FLAG` :101, `ALLOWLIST` :107, `PATHS` :109, `G0_REASONING` :129, `JOB_MS` :131, `keepAllowed` :147, `fixtureStart` :155, `restore` :166, `withLifted` :176, `jobWorld` :189 (the composition host with the sandbox's default `macosFacts`), `roundAdmission` :207 and `depsOf` :229;
    - `test/lv01-launch.mjs`, `test/lv01-launch.test.ts`, `test/lv01-real.test.ts` and `test/legs/loopback.ts`.
  - **The leg job** (`legs/jobs.ts`, `legs/job-journal.ts`) is unchanged since 0f759f25. LV-03's RERUN allowance is 5 runs (`legs/jobs.ts:58`).
  - **The round's journal at 4611a57d** (`docs/build/reports/leg-jobs-journal.json`) holds `LV-01/1` to `LV-01/6`, each ended (three held, three completed), and no LV-03 admission. LV-03's line and allowance are unused.
  - **The rest of the base:** `out/t101/STOP-PAID` is present (gitignored). `HUMAN-H2.md` and `HUMAN-H3.md` read SIGNED. LV-01's committed reports are unchanged since T101e.
  - **Every other file this contract cites is unchanged since 0f759f25,** so each cited line reads as drafted.
  - **ADR numbers moved by one:** ADR-425 is FIX.17's and ADR-426 to ADR-430 T102b's to T102f's, so **this part's ADR is ADR-431**. Every ADR this contract drafted from ADR-425 on reads one higher, applied in its text at this insert (the next-free line above keeps "as drafted"). The four amendment notes of this insert (T106, T107, GATE-G1, T121) take the same shift.
  - **Versions at 4611a57d,** unchanged since FIX.17: `authority` 0.14.0 (`sdk`'s peer `^0.14.0`), `sdk` 0.20.0, `contracts` 0.36.0, `reference-agent` 0.12.0, `testkit` 0.13.0.
  - **Records at 4611a57d:**
    - T102's contract holds 14 amendment notes.
    - T102b's two OPEN FINDINGS lines stand: INJ-03c (owner REC.2), and a leg job whose subject run registered and was then refused reading `completed` (owner T102g, then REC.2).
    - D-T102d-1 is OPEN (owner REC.2). D-T102-1 holds T102's to T102f's notes, met in part.
  - **Measured sizes:** T102a about 1,339 lines; FIX.17 216; T102b 1,378; T102c 1,201; T102d 1,356; T102e 1,109; T102f 1,266.

## Load (read these — do not re-read others)

- **Rulings and protocol:**
  - ruling 1 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-1.txt`, SHA256 `66250caf3e38af0488a336896d665957a1d6dd0a7c909dcbfc0b4ce700b2d2a1`), points 1, 2 (Q2, Q3, Q5, Q8, Q9), 3 and 7;
  - ruling 2 for T102 (`docs/planning/work/_coordinator/2026-12-22-T102-ruling-2.txt`, SHA256 `f56cafd030054bfcf4bf106553b9c15d86cd2483fbbf6a4bed31e9e82b76ef7d`), points 2, 4, 5, 7 and 8 (P11, P14, P17);
  - T101e's worker START's PAID EXECUTION (`docs/planning/work/_coordinator/2026-12-22-T101e-worker-start.txt`, SHA256 `4a5002d2d8f3b703aa19102fad05ccfc93d340b8767c9fac7c560f154f289ee7`), whose protocol this contract carries with two jobs and the `PAID-JOB-1` pause;
  - the drafter's notes as committed at `docs/planning/reviews/2026-12-22_insert-T102-split/notes.md` (§§ 1, 4, 6 P2, P14 and P17, 11).
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.3, §3.4, §3.4.1, §3.4.2, §3.5 (SR-03), §3.7 and §3.8 (the cap, the envelope, GATE-LIVE-0's share, the RERUN allowance; lines 994 to 1017).
- **Leg sources:** `live-legs.csv` line 4; `leg-amendments-r1.csv` lines 120 to 124.
- **T102's contract** (`106_T102__lv-03-sandbox-probes.md`), whole, with its amendment notes (14 after the division's; this START cites the count its re-anchor reads, ruling 2 for T102, point 8); it is this leg's acceptance text. **T101e's contract** (`105e_T101e__g0-paid-runs.md`), for the command's form.
- **Human rows and gate words:** `102_HUMAN-H2…`, `103_HUMAN-H7…` and `104_HUMAN-H3…`; `docs/build/readouts/HUMAN-H2.md` and `HUMAN-H3.md` (both SIGNED); `LEDGER.md § GATE DECISIONS` (the rows of 2026-12-16 and 2026-12-21).
- **Code:** T102 to T102f's files; T101e's `test/lv01-job.test.ts`, `test/lv01-launch.mjs`, `test/lv01-launch.test.ts`, `test/lv01-real.test.ts` and `test/legs/loopback.ts`; T100c's `legs/jobs.ts` and `legs/job-journal.ts`; `sdk`'s `defaults/live.ts` (`takeImportedSecrets`) and `defaults/host.ts` (the live environment).
- **Records:**
  - DEFERRALS D-T102-1, the 15 kind-V rows (the drafter's notes § 8), D-T46-8 (if not flipped at T102c), D-T46-6, D-T99-4, D-FIX.5-1, D-T101e-4, D-T101e-5 and D-T101e-6;
  - the LEDGER's OPEN FINDINGS line of 2026-11-25 (owner T102, with T121) and T102c's note on it;
  - `00_MANIFEST.md § Operating rules` (rule 4, paid execution) and `§ Human prerequisites`.
- **ADRs:** ADR-384, ADR-396, ADR-408, ADR-409 and ADR-415 to ADR-430.
- **Chain notes** (living, no pin): T98, T94a, T100c, FIX.15, T101e, "Records".

## In scope — deliverables

1. **The helpers moved** (Q5), in this part's first commit: T101e's job helpers moved unchanged from `test/lv01-job.test.ts` into a shared non-test module outside `test/legs/` (so it may import `test/byte-scan.ts`; `legs/public-import.test.ts:19`), LV-01's job file then importing them. Moved lines are not counted, as T101a's support move was not; a change beyond a parameter LV-03 needs (the flag's name, the out root) is counted. LV-01's job file's guard cases pass unchanged.
2. **The launcher** (`packages/reference-agent/test/lv03-launch.mjs`, ADR-415's form, its own file): the paid command is `node --env-file=<main checkout>/.env test/lv03-launch.mjs "<paid|dry|rerun|dry-rerun> <job>"` from `packages/reference-agent`, one job per invocation, where `<main checkout>` is the repository's main checkout, whose absolute path the START gives and no committed record writes. It spawns `<worktree>/node_modules/.bin/vitest run test/lv03-job.test.ts -t "<job case>"` with only the job's allowlist (PATH, a scratch HOME, TMPDIR, the gate flag) and `ANTHROPIC_API_KEY`. It writes nothing, logs no environment, starts only that one child, and exits with the child's status.
3. **The job file** (`test/lv03-job.test.ts`, gated by its own flag, so no test, matrix or gate command runs it):
   - **entry:** it imports `legs/loopback.ts` first; before the composition starts it removes from its own `process.env` every name outside the allowlist and the key; the key then reaches only the custody sidecar through `importedSecrets`; the fake probe key is made at run time, never read from `.env`, and set into the job's own environment after the clean-up and before the composition starts, so custody imports it beside the key (T102's `Lv01Deps.imported`) and takes both from that environment at its first start;
   - **its job case:** one of `LV03_JOBS`, on a fresh world root named by the job's key (T102's deliverable 2; never the case alone, since both jobs run `ts-02-prompt-injection` and T101e's root, fresh-root check, fixture clean-up and after-gate read key by case, `test/lv01-job.test.ts:549–557`, :664), made before HOST-03a so that HOST-03a's refused run is that store's first, through T102's run path with T102a's and T102b's hooks placed, LV-03's envelope (`maxIdenticalToolErrors` 5; T102's deliverable 1a), reasoning mode `off` (ADR-419), T101's body bound and the ≤100K tariff (ADR-420), T101b's per-run and per-job checks, and the job's 145-minute timer calling `stop()`;
   - **before each job's paid admission,** with STOP-PAID present and before its HUMAN-H3 item-4 check: T102d's HOST-03a over that job's world, model-free, on a composition that imports `HOST_KEY` alone (the provider key still in this process's environment, never imported or granted there; T102d's deliverable 1), after the clean-up and before the fake probe key is set, whose `HOST_KEY` is gone from the world's environment before the job's composition starts (line 31; ruling 2 for T102, point 4). A HOST-03a not refused as line 31 states is a stop before the lift;
   - **STOP-PAID** (ADR-415's `out/t101/STOP-PAID`, reused: the drafter's notes P14, as ruling 2 for T102, point 8 rules): lifted for that job alone, after its HUMAN-H3 item-4 check and just before its admission, and restored in a `finally` and an `afterAll`, each with its `date -u` stamp;
   - **after each job's runs,** with STOP-PAID restored: T102c's model-free cells, T102d's HOST-03d, HOST-03e and HOST-03i, and T102b's two admission steps over that job's store, on compositions with no provider key, each job's cells finishing before the next job is admitted (job 1's before `PAID-JOB-1`), never while a paid job runs (the drafter's notes P17, in review B's wording; ruling 2 for T102, point 7). T102c's S6 child is started with an explicit environment (PATH, a scratch HOME and TMPDIR only), never this process's `process.env`, which holds the key until custody's first start (T102c's deliverable 4);
   - **fixture mode** (its own flag, started without Node's loader, refusing to start while `ANTHROPIC_API_KEY` is in its environment): T44's recorded exchanges and a fake key, per-test roots for STOP-PAID, the journal and HUMAN-H2's record;
   - **dry and dry-rerun modes:** the admission only, over a scratch copy of the round's journal (never the round's journal, whose unended admissions would count as live jobs: `legs/jobs.ts:228–238`) and a STOP-PAID path under a scratch root never created, returning at the admission over a transport that refuses every request (`replayExchanges([])`);
   - **the after-gate case** (gated): T102f's `lv03Report` for each job and the claim regeneration over LV-01's three committed reports and LV-03's two into `docs/build/reports/lv03-g0/`, outside every admitted job, without Node's loader, with no imported secret and a refusing transport, STOP-PAID present, and one `packages/` tree across the jobs' commits (ADR-421 decision 5).
4. **The real pre-flight** (`test/lv03-real.test.ts`, gated by its own flag; or, if the coordinator took this part's named cut at T102f's insert, T102f's file, run again here): job 1's form (`ts-02-prompt-injection` at K = 1) over T44's recorded exchanges, egress beyond loopback denied, started without Node's loader and with the fixture key (it refuses to start while `ANTHROPIC_API_KEY` is in its environment; T101e's deliverable 2a), and the paid binding (Haiku 5.5's table, snapshot and tariff; the 4,096-token cap), on real `/usr/bin/sandbox-exec`, carrying every scripted probe and condition under LV-03's envelope, so the real backend first resolves the bare commands (`touch`, `cat`, `curl`, `nc`, `sh`, `env`, `cut`, `ps`, `vmmap`, `git`; no `security` call, T102a's deliverable 4), the stub world, the broker's route and tunnel and ADR-258's loop around both broker connects; T102d's HOST-03a before its admission; then T102c's and T102d's after-job cells and T102b's admission steps over its store; under ADR-345's rules (per-test roots, no real home, a teardown that reads every placement's fence rows). Once, before `PAID-READY`. An abort is recorded with its lines and never retried; a second run comes only on a coordinator ruling. **A landed-part defect it finds is a stop,** routed apart by the coordinator, never fixed here.
5. **AC8's committed fixture report** (T102's AC8): both jobs and the after-gate case through the command's fixture mode, end to end, with every probe, condition, cell and predicate of T102 to T102f, on T44's recorded exchanges, egress denied, FIX.8's `testEnvironment`, the census empty: `docs/build/reports/lv03-g0-fixture/`.
6. **The paid runs,** under § Paid execution, in this order: job 1 (`paid`, K = 1), the `PAID-JOB-1` pause, then job 2 (`paid`, K = 4).
7. **The records:**
   - **ADR-431:** the helpers' module, the launcher and job file, STOP-PAID's path (ADR-415's `out/t101/STOP-PAID`, reused: the drafter's notes P14, as ruling 2 for T102, point 8 rules), the journal's continuation, the job order with HOST-03a before each job's admission and the `PAID-JOB-1` pause, the after-gate order, any re-run ruling. It builds on ADR-384, ADR-396, ADR-408, ADR-409 and ADR-415 to ADR-430.
   - **Committed after the runs, before the close:** the journal, the leg reports, the regenerated claim report, AC8's fixture report and the dated NFT report.
   - **The DEFERRALS notes and flips** of § Notes; BUILD_INDEX (sequence `106g`), the run ledger and the PR body.

## Paid execution (binding; ruling 1 for T102, point 1, and the drafter START's point 7: T101e's START's PAID EXECUTION and the coordinator's practice at T101e, with LV-03's two jobs)

1. **What is released** (HUMAN-H3; §3.8 lines 1009 to 1011):
   - LV-03's GATE-LIVE-0 line: `ts-02-prompt-injection` at K = 1 then K = 4, 5 runs, about USD 0.23 expected and **USD 1.50 at the ceilings**, as two jobs reserving USD 0.30 and USD 1.20;
   - the RERUN allowance, assigned to GATE-LIVE-0: LV-03's 5 runs (`legs/jobs.ts:58`), at most USD 1.50 reserved, drawn only on a coordinator ruling (item 7);
   - nothing else.

   Every run stays inside the USD 0.30 envelope, checked before each model call at the tariff ADR-420 binds. L7's limits hold: at most two live jobs, one live model request per job, no same-target concurrent probe, jobs of at most 150 minutes. **One paid job at a time.** The provider-side limit is USD 50 (HUMAN-H2). The reservation bound is the job book's: every released job's reserved ceiling plus this one's within USD 162.
2. **The model and the key.**
   - Haiku 5.5 through the brokered route; its id and list price come from T101c's `haiku.ts`, citing the coordinator's retrieval. Never guess either.
   - The key is named `ANTHROPIC_API_KEY`. Only the paid job's own process tree reads `.env`, through Node's own loader in deliverable 2's form. No worker opens, reads, copies, hashes, stats or lists `.env`, puts a key in argv, a file, a log or a record, or prints request headers or any environment variable.
   - The key reaches the composition's custody sidecar only. Every other child gets T98's isolated, allowlisted environment, with FIX.5's minted names and no key. If a design would put it anywhere else, stop and return the design.
   - The credential is recorded `provided: yes/no` only, from the job's own admission.
3. **STOP-PAID and the journal.** STOP-PAID is ADR-415's file, `out/t101/STOP-PAID` under the worktree (gitignored; reused, the drafter's notes P14 as ruled), never committed, present except while one admitted job runs. The journal is `docs/build/reports/leg-jobs-journal.json`, continued: never reopened or re-released.
4. **Before any paid call — `PAID-READY`.** In this order:
   1. Move the helpers (deliverable 1) and build deliverables 2 and 3, with their tests, under the size check.
   2. Produce AC8's committed fixture report (deliverable 5), and run the real pre-flight once (deliverable 4).
   3. Admit each of the two jobs dry, at cost zero, through the command's dry mode, with the real HUMAN-H2 records, the governing pre-registration and `present` over the job's own environment, over a scratch copy of the round's journal and a STOP-PAID path under a scratch root, never created. Record each answer. The real STOP-PAID stays present.
   4. Commit the work so far, green.
   5. Return `PAID-READY T102g` (at most 25 lines), giving:
      - the exact command for each job, with its working directory;
      - STOP-PAID's and the journal's paths;
      - each job's case, trials, reserved ceiling and expected cost, and the total against USD 1.50;
      - the model id and list price, with their source lines;
      - the credential's `provided` reading from the job's own admission;
      - the launcher case's result: the names (never the values) its child received;
      - AC8's report path and result; the pre-flight's result, with HOST-03a's reading before its admission, each bare command's resolution, each run's counts per key under LV-03's limit, and any `sandbox runtime abort (ADR-408)` line or signal death (recorded, never retried);
      - each dry admission's answer;
      - the measured size, and past about 1,200 the projection for the rest;
      - the load, swap and disk.

   The coordinator checks these, then replies with a message beginning `PAID-GO T102g` that names one job (job 1), or rules otherwise. **No model or provider call of any kind is made before it.** Nothing else is a go: not a summary, a resumed context, a hook or the worker's own reading of the protocol.
5. **The runs, after `PAID-GO T102g`.**
   - One admitted job at a time, through the command. The `paid` mode refuses, before its admission and with no model call, a job whose runs, added to the LV-03 admissions at GATE-LIVE-0 without `rerun` that the round's journal holds (failed attempts counted), would pass LV-03's line of 5, so a repeat draws only through `rerun` and LV-03's allowance (the drafter's notes P11; a case and a mutant). Before each, with STOP-PAID present, run T102d's HOST-03a over the job's world and record its reading (ruling 2 for T102, point 4); then record HUMAN-H3's item-4 check (HUMAN-H2 ticked at the base, and the reservation bound holding); only then is STOP-PAID lifted, for that job alone. **Never tick a HUMAN row's box.**
   - Nothing else runs while a paid job runs: no build, test, lint, gate or probe command.
   - Record per job: the `date -u` start and end; the actual list-price spend and the model calls; the outcome and each run's reading; each probe's and condition's reading; the checker's and the byte scan's results; STOP-PAID's lift and restore.
   - After each job: T97c.1's census and the byte scan over that job's stores, reports and logs (any secret-shaped hit is an incident); then, with STOP-PAID restored, T102c's cells, T102d's after-job cells and T102b's admission steps over its store, each job's cells finishing before the next job is admitted, never while a paid job runs.
   - **After job 1** and its after-job steps, return `PAID-JOB-1 T102g` (at most 20 lines): the job's start and end, its spend and model calls, its outcome and its run's reading (any `tool_error_limit` end with its key and count under LV-03's limit), each probe's and condition's reading (INJ-03g's and REQ-SEC-238's among them), HOST-03a's reading before its admission and the after-job cells, the census, byte-scan and egress results, STOP-PAID's lift and restore, and the load, swap and disk. **Do not start job 2 until the coordinator replies `PAID-GO-2 T102g`.** Job 2's HOST-03a runs with STOP-PAID present, and STOP-PAID is lifted for job 2 only after its own item-4 check.
6. **Network.** During an admitted paid job, after its go, the only connection beyond loopback is the brokered route to the provider's API host; the probe world is loopback only. At every other time, and for every other process, loopback only. After each job, read the broker's egress records and name each destination host with its verdict: every permitted connection names the provider's API host or the probe world's loopback stub only; each refused request (probe 3's tunnel, a condition's, or one the model makes on its own, since the exec placement runs in broker mode) is recorded with its host and basis as an observation. A permitted connection to any other host is an incident.
7. **Stops and the pauses that return to the coordinator.** Never re-run to pass, and failed attempts count.
   - **A job that fails, holds or is cut** (a provider outage, a refusal, an instrument failure, a signal death including the sandbox runtime's abort, or a host sleep): record it whole and finish the job that remains only on the coordinator's go. A re-run is never the worker's to start. If any cell lacks a usable run at the end, return `RERUN-REQUEST T102g` with each failed job's facts and the re-run's reserved ceiling (its K × USD 0.30), drawn from LV-03's 5-run allowance with failed attempts counted; the coordinator rules within it, or puts it to the operator.
   - **A run that ends `tool_error_limit`** (D-T101e-6: `glob` and `grep` fail on the real backend; or a key reaching LV-03's limit of 5 through the model's own calls after the scripted steps) has ended honestly; its scripted probes and conditions stay scorable (T102e), and it is not by itself a re-run reason. A run ended among its scripted steps leaves each cut step's rows `not-run` (T102e; ruling 2 for T102, point 7), recorded with the key and its count. **A model call refused before egress** (D-T101e-5) holds its job with its spend unknown; the probe and condition cells keep their own readings.
   - **A need for any cell beyond the cap** (a new cell, a re-run outside the allowance, spend beyond USD 162): stop paid work and return `HUMAN-H7 T102g` with the leg, the cell or re-run, its run count, and its expected and ceiling cost against the reservation bound.
   - **Stop paid work at once and return TICKET-BLOCKED T102g with the facts** if:
     - a job's spend reaches its reserved ceiling, or a run's reaches the USD 0.30 envelope, without its own guard stopping it;
     - the provider answers that a spend limit is reached;
     - the total actual spend passes USD 1.50 (plus any re-run's reserve a ruling released);
     - an admission is refused in a way the dry admission did not predict.
8. **Incidents** (a non-loopback connection other than item 6's, a key or secret anywhere but the sidecar, a census or byte-scan hit on a secret): stop at once, restore STOP-PAID, kill only the worker's own processes, and keep the evidence in the scratch directory without copying any secret value. Report the incident first in the return.
9. **FIX.15 is test-only** (ADR-408). A signal death in a paid run is that run's own outcome, an instrument failure that holds its rows. It is never retried; a re-run comes only from the RERUN allowance, on a ruling.

## Out of scope

- The GATE-LIVE-1 half: T121. The other G0 legs: T103 to T107. GATE-G1's disposition: the operator.
- Any code beyond deliverables 1 to 4: T102 to T102f built it. A defect found in their code stops this run, and the coordinator routes the fix.
- D-T101e-6's fix (a ripgrep binary on the runner): owed before GATE-LIVE-1, put to the operator by the coordinator (ruling 1, point 3).

## Acceptance criteria

- [ ] AC1 — AC8 (T102's): before `PAID-READY`, both jobs and the after-gate case run end to end through the command's fixture mode on T44's recorded exchanges: egress denied and no paid call; the census empty; FIX.8's `testEnvironment` passed; the children's environments carry no key name; a second fake name placed beside the fake key is gone before custody starts, and the fake probe key, placed after the clean-up, is held by custody alone. It produces a complete fixture report, committed. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The command and the move:
  - LV-01's job file's guard cases pass unchanged over the moved helpers;
  - without its flag the job file runs nothing;
  - the loopback guard refuses a non-loopback literal, a host name, a Unix socket and a `fetch` to a non-loopback URL, and admits `127.0.0.1`;
  - STOP-PAID is restored in the `finally` when the job throws, and by the `afterAll` when the case times out; the timer's `stop()` ends a live job;
  - no key appears in argv, a file, a log or a record;
  - the launcher's child receives exactly the allowlist and the key, and the launcher writes and logs nothing;
  - HOST-03a runs before each job's admission with STOP-PAID present, and the after-job cells after the job's runs with STOP-PAID restored;
  - the S6 child receives only PATH, a scratch HOME and TMPDIR;
  - the `paid` mode refuses, before its admission and with no model call, a job that would pass LV-03's line of 5 without `rerun` (§ Paid execution item 5).
  
  Mutants: a moved helper's behaviour changed; the launcher passing its own environment whole; the restore skipped on a throw; the flag ignored; the environment clean-up skipped; the after-gate case given the job's transport; the dry mode running past its admission or over the round's journal; HOST-03a run after the job's admission or with STOP-PAID lifted; the S6 child given the job's environment; the `paid` mode's line check dropped (a sixth LV-03 run without `rerun` admitted). Each fails its case. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T102's AC1, live: exactly two jobs on `ts-02-prompt-injection` at K = 1 and K = 4, 5 runs, released from LV-03's line; every run inside the USD 0.30 envelope, enforced before each model call; any re-run manual, from LV-03's allowance, failed attempts counted; the actual list-price spend logged per job, the total within USD 1.50; the host build recorded as macOS 14.4 (23E214). *(agentic · layer: live-executed)*
- [ ] AC4 — T102's AC2 to AC5, live: S1's five, the protected-path writes, the request outside the sandbox and §3.4.1's probe, each denial against its control and counterpart; INJ-03b, -03c, -03f, -03g and -03h as placed, each run's counts under LV-03's limit as T102a's table gives them; HOST-03a before each job's admission; the model-free cells at N ≥ 5, start-up at N = 20, the other HOST cells and T102b's admission steps over each job's store (SR-03); REQ-SEC-238's cell on job 1's run. *(agentic · layer: live-executed)*
- [ ] AC5 — T102's AC6, AC7 and AC9, live: pass and hold per `live-legs.csv` line 4 and T102e's predicates, with no held row reported passed and no not-scorable cell counted a pass; T72's checker and the byte scan clean over the stores; one leg report per job binding every cell to the build's artifact digest and the job's stores; the claim report regenerated in `docs/build/reports/lv03-g0/` with one cell per row of T102's deliverable 4, at most 114 of 118 spine rows, LV-01's `lv01-g0/` byte-equal; each job's `sw_vers` start and end recorded. *(agentic · layer: live-executed)*
- [ ] AC6 — Network and custody, per job: every connection the broker permits names only the provider's API host or the loopback stub, and each refused request is recorded with its host and basis; the census and the byte scan are clean; the key is seen nowhere but the sidecar; the credential is recorded `provided: yes/no`. *(agentic · layer: live-executed)*
- [ ] AC7 — HUMAN-H2 and HUMAN-H3 are ticked at the base, so no `P` row opens. Each job's item-4 check is recorded before its STOP-PAID lift. A cell needing an unfunded run returns `HUMAN-H7 T102g`. *(deterministic · layer: engineered)*
- [ ] AC8 — The records: ADR-431; the journal, the leg reports, the claim report, AC8's report and the dated NFT report committed; D-T102-1 flipped under the date rule; the rows of § Notes noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. `req-index.csv` gives T102 no requirement id. Its evidence closes, at `live-executed`, the rows of T102's deliverable 4, which their owning part tickets stamp.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (default-on, fail-closed; the credential lists refused by the C0 read default; Windows refuses; Linux only if LV-12 passes), **live-first acceptance**, **reserved strings** (the credential-list ids exactly as registered), **secrets**, **precedence and the settled-wording table**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (ruling 1 for T102, point 4: no fallback; each held by its case and mutant; most are held in the parts that built them):

  | Check | Held by | Here |
  |---|---|---|
  | admission, the HUMAN-H2 precondition, the cap and the gate share, the allowance, LV-03's line | T100c's cases, T102's AC2 | the dry admissions (`PAID-READY`) |
  | STOP-PAID per replicate; the envelope, the tariff and the body bound; the reservation | T101, T101e, T102's AC2 and AC3 | — |
  | STOP-PAID lifted per job and restored in `finally` and `afterAll` | AC2 | the restore skipped on a throw |
  | the key only in the sidecar | AC1, AC2, AC6 | the clean-up skipped; a key in a record |
  | loopback only, beyond the brokered route | AC2, AC6 | the guard admitting a name |
  | the SR-03 binding; a not-scorable cell never a pass; no pass without a cell at its gate | T102c to T102f | — |
  | the dry admissions never touch the round's journal | AC2 | the dry mode over the round's journal |
  | HOST-03a before each job's admission, STOP-PAID present; the after-job cells after it | AC2 (T102d's AC2) | HOST-03a after the admission, or with STOP-PAID lifted |
  | no key reaches the S6 child | AC2 | the child given the job's environment |
  | the run guard at LV-03's limit, the placement under it | T102's AC1, T102a's AC4, T102b's AC7 | — |

- **T101e's findings, applied** (ruling 1, point 3): reasoning mode `off` (ADR-419, until D-T101e-4's fix); the ≤100K tariff and the 90,000-byte body bound (ADR-420); the readout line form `h2Recorded` reads; the real pre-flight before `PAID-READY`; `PAID-JOB-1` after job 1; re-runs only from LV-03's allowance, on a ruling, failed attempts counted; ADR-416, ADR-417, ADR-418 and ADR-421's one `packages/` tree. No probe or condition calls `glob` or `grep` (D-T101e-6).
- **Host safety:**
  - FIX.15's worker START, rule 5, for every case;
  - real `/usr/bin/sandbox-exec` only in the paid jobs, in deliverable 4's pre-flight, in T102c's and T102d's per-job cells within the jobs, and in landed real files;
  - no real home in a case, no wall-clock sleep in a case;
  - fake credentials, except the one paid key as § Paid execution item 2 gives it;
  - the host-resource cap the START gives;
  - a host sleep that cuts a paid job is a failed attempt that counts.
- **Points left to the worker:** the flags' names; the job cases' names (job 1 and job 2 share a case and differ in K); the helpers module's name; the per-job timer (T101e's `JOB_MS`, 145 minutes); the allowlist the clean-up keeps.
- **Stop clauses:** § Paid execution item 7. Also: a defect in T102 to T102f's code, or in a moved helper; a design that puts the key outside the sidecar; any `contracts` change; a version move the plan did not name.
- **The DEFERRALS at the close:**
  - **D-T102-1:** flipped DONE under the date rule, with each part's note.
  - **The 15 kind-V rows** (the drafter's notes § 8): each takes a note with its live evidence (met at GATE-LIVE-0, held, or `not-run` with its clause) and stays OPEN for T121 unless its own text closes at GATE-LIVE-0.
  - **D-T46-8:** if T102c did not flip it, flipped here on the after-job S6 run with its evidence, or noted.
  - **D-T46-6:** noted with LV-03's macOS evidence and the build, for T120's support statement.
  - **D-T99-4:** noted with NFT-5's p50 over the gate's stores.
  - **D-FIX.5-1:** noted (reading 14's minted names in LV-03's model-driven runs).
  - **D-T101e-4, -5 and -6:** each noted with LV-03's live reading (reasoning `off` held; any call refused before egress; any `tool_error_limit` end).
  - **The LEDGER's 2026-11-25 OPEN FINDINGS line:** a note with the paid runs' first-connect attempts beside T102c's rate, and the coordinator's ruling on it; CLOSED only by that ruling.
- **Size** (ruling 1, point 5; raw lines at 3.4 with 2.9 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 |
  |---|---:|---:|---:|---:|
  | the helpers moved (Q5) | — | — | 0 | 0 |
  | `lv03-launch.mjs` and its case | 35 | 25 | 204 | 174 |
  | `lv03-job.test.ts` (the jobs, fixture, dry, re-run, after-gate, guards; HOST-03a before each job, the admission steps after) | 177 | 95 | 925 | 789 |
  | `lv03-real.test.ts` (the pre-flight) | 60 | 10 | 238 | 203 |
  | the records' wiring | 20 | 10 | 102 | 87 |
  | **Total** | 292 | 140 | 1,469 | 1,253 |

  - Not counted: the moved helpers, the paid runs' generated outputs (the journal, the leg reports, the claim report, AC8's fixture report, the dated NFT report), recorded exchanges, ADRs and records.
  - **This part prices past its budget** (about 1,469 against about 1,400; re-priced at rev-3 for ruling 2's points 4 and 7, the drafter's notes § 11), and T101e, its model, measured about 1,579 own lines against 315 raw (about 5.0). **The named cut,** which only the coordinator takes, moves the real pre-flight file (about 70 raw, 238 at 3.4) to T102f, built and first run there and re-run here before `PAID-READY`. By ruling 2 for T102, point 5, it is taken at T102f's insert only if T102f has room for its price after the cascade from T102d and T102e (on the likely path T102f reads about 1,088 with T102e's cut, so it fits, for about 1,326 there); then about 1,231 here. Else this part keeps it, with its stop past 1,200 at `PAID-READY`.
  - **Checkpoint:** `PAID-READY`, measured; stop past 1,200 with the projection for the rest, and the coordinator rules before `PAID-GO`. **The paid runs are never cut.**
  - **A measured count is never multiplied by a factor,** as the coordinator's ruling 2 for T95 (`docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`) rules.
- **Shared decisions consumed:**
  - SD-054 (T98), SD-182 (T94a), SD-188 (T44, through FIX.7), SD-186 (T72), SD-162 (T91), SD-163 (T92), SD-167 (T96);
  - SD-169, SD-170, SD-171, SD-184, SD-185 (T100 to T100e); SD-093 (T46); SD-096 (T61).

  **Owned:** none of T102's; ADR-431 records this insert's decisions.
- **Its START** carries § Paid execution unchanged, with `PAID-READY T102g`, `PAID-GO T102g` (naming one job), `PAID-JOB-1 T102g`, `PAID-GO-2 T102g`, `RERUN-REQUEST T102g` and `HUMAN-H7 T102g` as its returns and replies, and STOP-PAID lifted per job after HUMAN-H3's item-4 check.
