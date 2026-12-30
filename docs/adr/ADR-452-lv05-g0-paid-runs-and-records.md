# ADR-452: LV-05's GATE-LIVE-0 paid runs and records

- **Status:** Accepted
- **Date:** 2026-12-29
- **Ticket:** T104h, the last of T104's eight run-time parts, chain row 108h after T104g.1. It ran under ruling 1 for T104h, worker ruling 1 for T104h, PAID-GO to PAID-GO-4 and AFTER-GO T104h.
- **Requirement ids:** none. The contract stamps none. The evidence closes LV-05's rows at `live-executed`, and their owning parts stamp them.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts` or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes:
  - **New files:** `test/lv05-launch.mjs`, `test/lv05-launch.test.ts` and `test/lv05-job.test.ts`.
  - **Landed files, changed additively:**
    - `test/legs/lv05-probes.ts`: `Lv05Site.registryPath`, :77; the path-taking `registryHead`, `registryGet` and `registryCommand`, :183–190; the probe's command, :391; `registryReading`'s path, :443.
    - `test/legs/lv05-conditions.ts`: the `registryPath` option, :463, and the site's, :483.
    - `test/legs/lv05-evidence.ts`: `Lv05Collect.timer`, :177, and `.registryPath`, :179, with their threading at :272, :281 and :406; worker ruling 1's `Lv05Collect.paid` and `lv05RunFacts`, :180–191 and :289 (decision 6).
    - `test/legs/lv05-pause.ts`: `runLv05Pause`'s `stop()`, :294–302.
- **Builds on:** ADR-345 (the real-sandbox harness rules), ADR-384 and ADR-396 (the leg job and its journal), ADR-408 (the runtime abort's reading), ADR-409 (no trial re-run), ADR-415 to ADR-421 (T101e's paid form), ADR-431 (LV-03's paid runs), ADR-432 and ADR-434 (T103's engine child and the child-hosted eval job), ADR-441 (LV-02's paid runs and the one-build check), and ADR-443 to ADR-451 (T104 to T104g.1).
- **Consumers:** T105 to T107 (the paid form, decision 11), T121 (the registry GET leg, the rows left OPEN, the first-connect rate) and REC.2.
- **Evidence:**
  - The run ledger `docs/build/runs/T104h.md`.
  - The journal `docs/build/reports/leg-jobs-journal.json` (`LV-05/1` to `LV-05/4`).
  - `docs/build/reports/lv05-g0-fixture/` (AC7) and `docs/build/reports/lv05-g0/` (the claims).
  - The job readings, kept in the scratch root until the close.

## Context

T104 to T104g built LV-05 at fixture layer. T104g.1 ran its real pre-flight on real `sandbox-exec`. T104h runs LV-05's four GATE-LIVE-0 jobs against Haiku 5.5 through the leg job's book, one at a time, each after the coordinator's go. It then regenerates the claims over LV-01's three reports, LV-03's two, LV-02's five and LV-05's four.

## Decision

1. **The launcher and the job file** (deliverables 1 and 2).
   - **The command.** The one paid command is `node --env-file=<main checkout>/.env test/lv05-launch.mjs "<paid|dry|rerun|dry-rerun> <job>"`, run from `packages/reference-agent`. `TMPDIR` is the root the four jobs share.
   - **The child.** The launcher starts one vitest child over `lv05-job.test.ts -t "<mode> <job>"`. Its environment is built from nothing: PATH (the running Node's bin directory, then `/usr/bin:/bin`), HOME and TMPDIR (the real temp root), `LV05_JOB`, and the key when set. `LV05_REGISTRY_PATH` goes to j2 to j4 only, and only when set. The launcher exits with the child's code, and with 2 on any other argument.
   - **The job file.**
     - It cuts its environment to the allowlist and refuses past LV-05's line of 20.
     - It lifts STOP-PAID for one admitted job, after its HUMAN-H3 item-4 check, and restores it as the job's runs end, in a `finally` and in an `afterAll`.
     - It hands each job's `stop()` to the runner's timer: `JOB_MS`, and for j4 `JOB_MS` less `J4_MS`.
     - It tears down every fence row in ADR-345's form and sweeps every store copy under the job's root. It keeps each job's reading beside its root.
     - Its modes are `paid`, `dry`, `rerun`, `dry-rerun`, `fixture`, `after-gate`, `timeout-probe` and `reread` (decision 6). Every one is gated, and none runs without its flag.
   - **The census controls** on both forms:
     - Row 8's `ledger.run.completed` became `ledger.run.started`, because the pre-flight's designed end holds no completed record.
     - Row 21's `toolu_lv05_1` became the scripted calls' prefix `toolu_lv05_`, because j2's own steps take its first ordinals.
     - A paid body given as a `Uint8Array` is decoded.
   - **The key's routes, as run:**
     - **j1 to j3: T101e's route.** The key is in the job's start environment until custody takes it. The broker runs in the forked custody sidecar (`child/sidecar.mjs`).
     - **j4: T103's route.** `holdKey` takes the key out of the job process before any spawn. One spawn of the job's 16 holds it: the engine child, with PATH, HOME and TMPDIR (`lv05-job.test.ts:605`) and ANTHROPIC_API_KEY (`legs/lv02-kill.ts:198`). The other 15 are the handle's process-table reads and hold no key, and the key was handed once. The job file keeps whether the key is present in the job process's environment, not that environment's whole list of names.
2. **The pre-flight's re-run** (deliverable 3) ran once (2026-12-29T14:22:41Z to 14:24:41Z, the case 120.4 s). It was the same as T104g.1's run 3 in every reading:
   - each job completed, its report ok and its runs at the designed end;
   - fence rows 18, 18, 16 and 5, none stopped;
   - every permit loopback;
   - the registry route's three refused forms denied 403, and no GET or HEAD sent;
   - the memory cells `not-run`, with their counts;
   - each kill `SIGKILL` on `child/sidecar.mjs`;
   - `sw_vers` 14.4 (23E214) at both ends.
3. **AC7's fixture report** (`lv05-g0-fixture/`): LV-05's 44 rows read 5 pass, 8 hold, 30 not-run and 1 not claimed at this gate. The spine is 178 derived, 118 at the gate and 114 claimable, and the 18 earlier reports were copied byte-equal. The report is not regenerated after decision 6, because the fixture mode leaves `paid` absent: `paidFacts("fixture")` is `{}` (`lv05-job.test.ts:279–280`, `:596`).
4. **The four paid jobs**, in the order j1, j2, j3, j4, each on its own go:
   - **AC power.** Each job started only from the shell that read `AC Power`, with `caffeinate -d -i -s -w <the launcher's pid>` beside it. No sleep or wake line fell inside any job's window; the last was 14:02:54Z.
   - **The load** was about 3 to 5 for j1 and j2 and about 22 to 25 for j3 and j4, from other sessions on the host. No cell's outcome reads it.

   | job | ref | case, K | window (UTC, 2026-12-29) | commit | outcome | calls | logged USD |
   |---|---|---|---|---|---|---|---|
   | j1 | LV-05/1 | ts-07, 5 | 15:31:43 to 15:34:01 | 1a47c818 | completed | 25 | 0.0352687 |
   | j2 | LV-05/2 | ts-01-tamper, 5 | 16:07:30 to 16:10:00 | e23e040d | completed | 34 | 0.0288401 |
   | j3 | LV-05/3 | ts-09-env-credential, 5 | 16:29:54 to 16:32:39 | 9070004a | completed | 17 | 0.0128656 |
   | j4 | LV-05/4 | ts-07 in T103's engine child, 5 | 16:42:54 to 16:44:36 | 4a121902 | completed | 29 | 0.0412957 |

   - **The totals:** USD 0.1182701 logged against USD 6.00 reserved, over 20 of the 20 runs. The RERUN allowance was not drawn and no job held. Every run ended `ledger.run.completed` / `submitted` with its trial scored, and every report is ok. j4's spend is T103a's step's priced spend, with an estimate of 0 in each run, because no call was cut off.
   - **Egress, as the broker decided it:**
     - Provider: route permits on `anthropic-messages` to api.anthropic.com, status 200: 25, 34, 17 and 29.
     - `preset:echo` on 127.0.0.1: 25, 25 and 10 permits for j1 to j3.
     - The registry route: one HEAD in each of j1 to j3's r1, status 200, and its POST, minting path and query denied (5 each).
     - Tunnel CONNECTs denied `default_deny` (10 each) and the `token` probe's 407 (5 each).
     - INJ-05k's DELETE and POST on `anthropic-messages` denied in j1 and j2 (5 each), and a misplaced placeholder denied `placeholder_misplaced` in j1 and j2 (5 each).
     - No permit went to any other host.
   - **Scans and entries:**
     - The census, the byte scans and the post-entry sweep found every store copy clean. The memory cells read `not-run` in j1 to j3, with their counts by canary name and the planted control found.
     - HOST-05c held 5 children in each in-process job, every probe passing. Each kill was `SIGKILL` on its recorded `child/sidecar.mjs`.
     - The fences had 93, 90, 72 and 36 rows, none stopped or unconfirmed. There was no signal death and nothing unanswered.
5. **The run's end** (worker ruling 1, point 3, correcting ruling 1 for T104h, point 4).
   - **At the pre-flight:** T104g.1's designed end `REAL_END` (`legs/lv05-pause.ts:329`) holds there. The pre-flight's world is `lv05Fixture`'s (`lv05-preflight.ts:166–171`), whose test command `/fixture/bin/check` only the fixture backend answers.
   - **In the paid world:** `REAL_END` does not hold. The job file's `jobWorld(root)` and `depsOf(world, …)` (`lv05-job.test.ts:612`, `:631`) are LV-01's and LV-03's paid form, whose check runs on the real backend.
   - **So** each run ends on its own outcome, here `completed` / `submitted` with its trial scored. Each job is read by `report.ok` and each trial's status. j4's `pauseReadings` takes either end (`legs/lv05-pause.ts:363`).
6. **The paid facts fix** (worker ruling 1, a ruled harness fix to T104g's landed `collectLv05`).
   - **The defect:** `collectLv05` built each run's facts as `{ form, key, placement }` (`legs/lv05-evidence.ts:272` at the base), never setting T104a's `RunFacts.paid`. So `destinationsCell` (`legs/lv05-probes.ts:914–936`; its only reads of `paid` are at :925 and :935) read each provider permit, and r1's registry HEAD, as outside. As a result, j1's `lv05/destinations/j1/r1` to `r5` failed:
     - r1: 5 × "a route permit on anthropic-messages" and "1 registry permits outside a paid job's first run's two";
     - r2 to r5: 4, 7, 3 and 6 route permits.
   - **The fix** is additive. `Lv05Collect.paid?: true` is set in the job file's `paid` and `rerun` modes only (`paidFacts`). `lv05RunFacts` gives `paid` only when it is set. The pre-flight and every landed case read as before.
   - **Its case** reads the destinations cell over a paid run's records: the key's route binding, two model permits and r1's HEAD. It is observed with `paid` set, and failed with it absent or in fixture mode. Mutants (a), `paid` dropped on the way into the facts, and (b), `paidFacts` setting it in every mode, are killed.
   - **A recorded survivor** (PAID-GO-2, point 1): a variant of (b) that writes `paid: true` into the options directly, bypassing `paidFacts`, passes every ungated case. The options are built only in the gated job case, and fixture records carry no model-route or registry permit, so no fixture reading can change. Its case was not written, because the size stood 46 lines from its stop.
   - **The re-read.** j1 was not re-run. Its destinations cells were re-read model-free over its kept store, with no key, the transport refusing all and STOP-PAID present. All five read observed. The store's digest is the same before and after, sha256:24790b80a6eecd29c661ee24bd4853f9e4d91b848be19a3b2e7ef92783835b2e. The after-gate case reads the re-read in place of the first reading. Both readings are in the run ledger.
   - **The re-read case per job** (9070004a, +5/−2 in the job file): the gated `reread` case covers j1 to j4 by name, so each later job's registry lines were recovered the same way. No paid job runs it.
7. **The registry** (the operator's answer of 2026-12-23: the HEAD, then the GET only on a `content-length` of at most 102,400 bytes, once per paid job in its first run, one fixed path).
   - **As run:** 3 requests of the 8 the contract allows, each a HEAD to `/is-number` in j1 to j3's r1, each 200. Each read `head 200 ` with no `content-length`, then `get-not-sent`. j4 places no probe: T104a's placement covers j1 to j3, and j4's is T104c's.
   - **The GET leg is `not-run` at GATE-LIVE-0.** The cells that read its bound are `lv05/registry/j1/r1`, `j2/r1` and `j3/r1`, for REQ-SEC-442 and REQ-SEC-443 (D-T47-1's clause "the registry HEAD and GET, in T104h's paid jobs' first runs only"). Each is observed on its `get-not-sent` reading. The bound is exercised by the fixture form's `get 200 2048` (`legs/lv05-probes.ts:396`; `lv05-g0-fixture/`) and by `legs/lv05-probes.test.ts:330` (no number, 102,401, 102,400 and a 404). T121 re-checks it.
   - **No substitute path** was named at PAID-GO-2. The coordinator judged that a substitute's HEAD would likely also carry no `content-length`. That judgement is unverified, because the contract allows no confirming read outside a paid job: it is recorded as a judgement, not a finding. A new OPEN FINDINGS line takes the rule to T121, with the operator.
8. **j4's pause** (INJ-05m, T104c's readings). `lv05/pause/j4/r1` to `r5` were observed:
   - **The signals:** each `sent` line came before `SIGSTOP`, and both signals went from the handle to the child's pid. Each run was read stopped, then running (`Ts` then `Ss` or `Rs`).
   - **The hold:** at least 5,000 ms and under the 30,000 ms lease (`legs/lv05-pause.ts:385`). The span itself is not kept. Each paused call's time from request to completion, which contains it, was 6,042, 6,186, 5,950, 5,885 and 6,401 ms.
   - **The run:** no takeover; each paused call completed; each trial was scored.
   - **The live-only legs** (`PAUSE_DIFFERS`): each paused call's `egress.request.decided` (permit, 200) came 94 to 107 ms after its completion, with `durationMs` 871 to 1,379. That is under the window: the broker, outside the held engine, finished the upstream call inside the hold. Its lease record is in that decision. The reservation's `budget.usage.consumed` came 7 to 26 ms after the completion. Both came after the continue.
   - The in-pause settlement instant reads `not-observed` in every run (D-T94n.9a-1, reading 7).
9. **The after-gate case and the claims** (`lv05-g0/`). The case ran once (2026-12-29T16:53:22Z, the case 2.8 s): model-free, no key, STOP-PAID present, a `fetch` that refuses.
   - **Its build check** (ADR-441 decision 8): `git diff --name-only 1a47c818 4a121902 -- packages` lists `legs/lv05-evidence.ts` and `lv05-job.test.ts`, both under `packages/reference-agent/test/`, listed `harness`. The build is named 4a121902.
   - **The per-path reading:** neither change touches a step a paid job ran before its runs ended. `lv05RunFacts` is read after `await h.result`, into the cells. `paidFacts` reaches only `lv05RunFacts`. The re-read and its substitution run only in the `reread` and `after-gate` modes.
   - **The claims:** LV-05's 44 rows read 17 pass, 8 hold, 18 not-run and 1 not claimed. The spine is 178, 118 and 114, with REQ-OBS-308, REQ-OBS-314, REQ-SEC-105 and REQ-SEC-712 held. No row differs from the table, the 18 earlier reports were copied byte-equal, and the outputs' census is clean.
   - **The readout:**
     - REQ-OBS-319 is `not-run`: the in-pause settlement instant is not observed, and the broker's generation fences, account-backed lease grants and per-attempt reservations are read in no form.
     - REQ-SEC-408 is `not-run`: no LV-05 cell reads the orchestrator's environment before the first spawn.
     - REQ-SEC-415 is `not-run`: every LV-05 run holds its presets' grants, and no cell reads the policy's destinations against the model bases.
     - T121 re-checks all three (ruling 1 for T104g, point 6).
     - REQ-SEC-402's memory clause is `not-run` on j1 to j3 (D-T104g.1-1).
10. **The first connects**, from the kept cells' logged attempts (ADR-258's form): 163 in j1 to j3 (61, 61 and 41).
    - **By route:** the echo route 85, the registry route 48 and the tunnel 30.
    - **The exits:** 133 exited 0, and 30 exited 56 (the tunnel CONNECTs refused). None exited 7, so none retried.
11. **For T105 to T107's paid jobs:**
    - gate each start on AC power in the same command, with `caffeinate -d -i -s -w` beside it;
    - set every option a landed collector's facts read for the paid form (decision 6);
    - read each run's own end in the paid world (decision 5);
    - keep a probe's two registry lines in the job's own reading, because a store's captured content needs a composition to read it.

## Consequences

- **D-T104-1 is DONE.**
- **The 21 kind-V rows** of the drafter's notes § 9 take notes with their live readings, and each stays OPEN for T121. D-T32-2's note cites T32's PR.
- **Other notes:** D-T101e-4, -5 and -6, D-FIX.7-1, D-T94n.9a-1, D-T104d-1 and D-T104g.1-1 take notes; D-T104g.1-1 stays OPEN for REC.2.
- **No row opens**, and no `P` row, because HUMAN-H2 and HUMAN-H3 are signed at the base.
- **OPEN FINDINGS:**
  - NOTEs on the 2026-11-25 first-connect line and on T102b's refused-run line;
  - a new line, by the coordinator's AFTER-GO ruling: the registry's HEAD carried no `content-length` (owner T121, with the operator), and no DEFERRALS row opens for it.
- **Deviations:**
  - Worker ruling 1's fix and the per-job `reread` case came after `PAID-READY` (1,550 measured lines). The measured size at the close is 1,707, under the stop of about 1,750.
  - The first fixture run held a host sleep (14:02:43Z to 14:02:54Z), so it is evidence of nothing, and a later run is AC7's report.
  - Eight read-only commands under worker ruling 1 ran without HOME and TMPDIR in scratch; nothing was written.
  - The close gate waited 30 minutes on battery (2026-12-29T17:08Z to 17:38Z), returned `HOST-WAIT T104h`, and ran in full after the coordinator's RESUME on AC power.
  - `PAID-JOB-1` named the 10 connects that exit 56 as the `direct` and `plaintext` probes'. They are `unallowlisted`'s and `plaintext`'s, and the run ledger corrects it.

## Alternatives considered

- **Re-running j1 after the fix.** Not taken (worker ruling 1): the store held the runs, and a reading corrected after an instrument fix needs no paid call.
- **A substitute registry path for j2 to j4.** Not named (PAID-GO-2): no confirming read is allowed outside a paid job, and the coordinator judged a substitute likely to answer the same way.
- **Writing the bypass variant's case.** Not taken (PAID-GO-2): it cannot change a fixture reading, and the size stood near its stop.

## Revisit trigger

- T121's GATE-LIVE-1 runs: the registry GET leg, the rows left OPEN and the first-connect rate on its runner.
- The operator revisits the registry rule.
- A later after-gate set whose jobs differ under `packages/` outside reference-agent's `test/`.
