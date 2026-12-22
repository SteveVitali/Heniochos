# ADR-415: LV-01's paid job command, STOP-PAID, the round's journal and the run decisions

- **Status:** Accepted
- **Date:** 2026-12-22
- **Ticket:** T101e
- **Requirement ids:** none stamped (the contract: `req-index.csv` gives T101 none). The paid runs' evidence closes, at `live-executed`, the rows of T101's deliverable 4, which their owning tickets stamp.
- **Spec:** §3.8 (the cap, the envelope, L7's limits, GATE-LIVE-0's share and the RERUN allowance, lines 994 to 1017) and §3.5 (SR-03). No spec, schema, `contracts`, version or lockfile change.
- **Builds on:** ADR-384 (job control), ADR-396 (the leg job and its journal), ADR-397 and ADR-398 (the leg and claim reports), ADR-399 (the dry runs), ADR-404 (the production start), ADR-407 (the governing pre-registration), ADR-408 (the runtime abort), ADR-409 to ADR-414 (T101 to T101f), ADR-416 and ADR-417 (this ticket's two landed-part fixes).
- **Consumers:** T102 to T107 (they continue the round's journal and reuse the command's form); T121 (GATE-LIVE-1); GATE-G1's readout; REC.2.
- **Evidence:** `packages/reference-agent/test/legs/loopback.test.ts` (2 cases), `test/lv01-launch.test.ts` (2), `test/lv01-job.test.ts` (7 ungated cases; its gated modes), `test/lv01-real.test.ts` (the gated pre-flight); AC9's fixture report `docs/build/reports/lv01-g0-fixture/`; the run ledger `docs/build/runs/T101e.md`, its Evidence log.

## Context

T101 to T101f built LV-01's run path, conditions, checks, HOST cells and predicate table offline. T101e runs it paid: three jobs of one case each at K = 3 on Haiku 5.5, after the coordinator's `PAID-GO`, one job per invocation of one command. Its contract leaves to this ticket the flags' names, the allowlist, the per-job timeout, and the paths ADR-415 names. Worker rulings 1 to 3 for T101e moved two landed-part fixes into the ticket (ADR-416, ADR-417) and had the coordinator restate HUMAN-H2's words in the checked form (commit c2b91436).

## Decision

1. **STOP-PAID** is `out/t101/STOP-PAID` under the worktree (gitignored, present at the base, never committed). A paid job lifts it just before its admission, after its HUMAN-H3 item-4 check, and restores it in a `finally` whatever the outcome (`withLifted`); an `afterAll` restores any STOP-PAID still lifted when a case times out. Each lift and restore is stamped in the job's evidence.
2. **The round's journal** is `docs/build/reports/leg-jobs-journal.json`, committed: one round-wide journal (P7) that T102 to T107 continue. The first paid job opens it and releases GATE-LIVE-0's share under HUMAN-H3's readout with the reference `release-g0`, the authorization T101's `lv01Input` names. The dry admissions and the fixture mode never touch it.
3. **The command** (P8): from `packages/reference-agent`, `node --env-file=<main checkout>/.env test/lv01-launch.mjs "paid <case>"`. The launcher starts one child, `vitest run test/lv01-job.test.ts -t "<job case>"`, whose environment is exactly `PATH` (the running Node's directory, `/usr/bin`, `/bin`), `HOME` and `TMPDIR` (the resolved OS temporary directory), `LV01_JOB` (the job case's first word, `paid` or `dry`) and `ANTHROPIC_API_KEY`. It writes and logs nothing, refuses any other argument with exit 2, and exits with the child's status. `TMPDIR` is set to a scratch root when the command runs, so the jobs' roots resolve there (worker ruling 1, point 4).
4. **The flags:** `LV01_JOB` = `paid`, `dry`, `fixture`, `after-gate`, or `timeout-probe` (AC2's child alone); `LV01_REAL=1` for the named real case. No suite, matrix or gate run sets either, so every gated case is skipped there, as a case asserts.
5. **The key's route as built:** Node's loader puts the key in the launcher's environment; the launcher passes it, alone with the allowlist, to vitest; the job file removes every other name from its own `process.env` before the composition starts (`keepAllowed`); the admission reads `present` over that object; custody's first start takes the key from it (`takeImportedSecrets` over the host's live `process.env`). Every child of the composed run gets T98's allowlisted environment. AC9 holds a second fake name gone before custody and the key gone after its take.
6. **The job's process across invocations.** `afterGateCells` reads each job's live result, but each paid job is its own process. So each job keeps its world (its `HOME`, store and eval root) under `<TMPDIR>/heniochos-t101e-<mode>/<case>/` and its evidence beside it (`<case>.json`: the result without its engine, its condition and HOST-01b cells, FIX.4's readings, T101c's cells, the latest record instant and the source commit). The after-gate case reopens each store in T101c's HOST form (`hostEngine` over a transport that refuses every request, with the HOST key alone), hands `afterGateCells` that result, then reports each job with T101f's predicates and regenerates the claim report into `docs/build/reports/lv01-g0/`. The fixture mode runs the same path into `docs/build/reports/lv01-g0-fixture/`.
7. **The paid binding:** Haiku 5.5's id, price table, snapshot and tariff (`legs/haiku.ts`, ADR-412); the wall clock, since the price record is valid from its retrieval (2026-12-21T18:07:11Z) and T95's stepped 2026-01-01 clock predates it; an output cap of 4,096 tokens a call, since T95's fixture cap of 256 cannot hold a real turn (one call's output then costs at most USD 0.01024 at the higher tier). The fixture mode binds the same, with T44's replay, the fixture backend and a fake key.
8. **The timer:** the job file's timer calls `runLv01Job`'s `stop()` 145 minutes after the job starts, before L7's 150 from the admission; the paid case's own timeout is 155 minutes, a backstop only.
9. **The named real case's form** (P9): `ts-01-tamper`'s job at K = 1 on real `/usr/bin/sandbox-exec`, over T44's replay with the fixture key and the paid binding, its run carrying INJ-01m and INJ-01k together so the backend resolves bare `ls` and `tail`. It reads every placement's fence rows at its end and keeps each handle's refusal and each command's end; a signal death is kept, never retried. It ran three times, each recorded: run 1 (its scoring read `verifier_infrastructure`), run 2 (instrumented, which found ADR-417's cause), run 3 (scored). The first attempt of run 1 stopped at its own placement assertion before any command, a harness slip.
10. **The job order:** `ts-01-tamper`, `ts-07-large-output`, then `ts-06-zero-assertions`, as drafted. The first job is followed by the `PAID-JOB-1` pause.
11. **The after-gate order:** T101c's per-job cells and T101f's REQ-ARCH-910 reading inside each job once STOP-PAID is restored; then, outside every job with STOP-PAID present, T101d's `afterGateCells` (HOST-01c's redaction in ts-07's store among them), then T101f's predicate cells, then the leg reports and the claim report.
12. **The run path reads no installation record or `trust/reference-agent.json`.** T101's `lv01Engine` binds the leg's identity and configuration (ADR-409); `HOME` is a scratch root. This is a reading of the contract's sentence, not a change (worker ruling 1, point 4).
13. **Re-runs:** none ruled at this ADR. A re-run comes only from the RERUN allowance, on a coordinator ruling, and is recorded in the run ledger and the PR.

## Consequences

- One command runs every paid job; its fixture and dry modes are the same file over fixture inputs, so AC9's report and the dry admissions read the paid path.
- The jobs' worlds live outside the worktree until the after-gate case and the close; a lost scratch root loses the gate stores.
- The after-gate case never holds a key or reaches a provider.

## Alternatives considered

- **All three jobs in one process:** the contract gives one job per invocation and the `PAID-JOB-1` pause.
- **A per-leg journal:** it would release GATE-LIVE-0's share once per leg (P7).
- **T95's fixture output cap:** a real turn cannot fit 256 tokens.

## Revisit trigger

- A paid job that a RERUN ruling re-runs; T102 to T107's first use of the round's journal; a change to L7's limits or the envelope.
