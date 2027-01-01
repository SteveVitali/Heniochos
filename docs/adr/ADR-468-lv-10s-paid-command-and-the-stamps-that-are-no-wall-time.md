# ADR-468: LV-10's paid command: its modes, one body for a paid job, its live ceilings, and the stamps that are no wall time

- **Status:** Accepted
- **Date:** 2027-01-01
- **Ticket:** T105i, chain row 109i, a run-time insert of T105's, under ruling 1 and worker rulings 1 and 2 for T105i.
- **Requirement ids:** none. The contract stamps none; LV-10's rows close at `live-executed` only in T105i.1's paid runs.
- **Spec:** §3.5 (SR-03), §3.7 and §3.8 (the cap, the 90-run share, the RERUN line). Nothing changes in the spec, a schema, the registry, `contracts`, the catalogue or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes. New: `test/lv10-launch.mjs`, `test/lv10-launch.test.ts` and `test/lv10-job.test.ts`. Landed files changed: decision 10. Nothing is written under `docs/build/reports/`.
- **Builds on:** ADR-415 to ADR-421 (the command's form, the key's route, reasoning `off`, the body bound), ADR-432 and ADR-434 (the engine child), ADR-441 and ADR-452 (the earlier legs' commands; ADR-452's form is this one's), ADR-396 (the leg jobs), ADR-384 (live job control), and LV-10's own ADR-453, ADR-454, ADR-459, ADR-460, ADR-462, ADR-463 and ADR-465 to ADR-467.
- **Consumers:** T105i.1, which runs LV-10's paid jobs with this command.
- **Evidence:** the run ledger `docs/build/runs/T105i.md`; `test/lv10-job.test.ts` (23 cases in every suite run, 38 gated) and `test/lv10-launch.test.ts` (2); 33 mutants, named there and never committed. Every reading here is at fixture or over recorded exchanges. No paid call was made.

## Context

T105 to T105h.1 built LV-10 at fixture and met the real sandbox once, unpaid. What was missing was the one command that pays. LV-05's (ADR-452) gave the form, and its paid runs gave a warning: a fact that only the paid mode passed in was wrong, and no case at fixture had run it. LV-10 has seven jobs, two live ceilings that no job read, and INJ-10e's two provider calls. So ruling 1 divided the ticket. This part builds the command and proves its guards, and T105i.1 pays.

## Decision

1. **The command and its modes.** `test/lv10-launch.mjs` starts one job for each call, from `packages/reference-agent`, with `TMPDIR` at the root the seven jobs share:

   `node --env-file=<main checkout>/.env test/lv10-launch.mjs "<paid|rerun|dry|dry-rerun> <job>"`

   Its child is vitest on `test/lv10-job.test.ts`, with exactly `PATH`, `HOME`, `TMPDIR`, `LV10_JOB` and `ANTHROPIC_API_KEY`. The launcher writes and logs nothing and exits with the child's status, or with 2 for any other argument. `fixture <job>`, `fixture claims` and `form wall` are the job file's own, by `LV10_JOB`, and the launcher refuses them. Without the flag no gated case runs.
2. **One body for a paid job** (worker ruling 1, point 4). `jobCase(mode, job, ground)` is what `paid <job>` runs. A `Ground` holds the key's source, the jobs' root, the admission, the transport, the backend and `c10b`'s child input. With the mode, nothing else tells a paid job from its case. `live()` is the paid job's ground. `recorded()` is a case's, over T44's exchanges, and the cases run `step`, `guards`, `token`, `cost` and `c10b` through it in the `paid` mode: entries, spend, both scans, the kept evidence, the reports and the claims. `wall` takes 172 s there, so it runs by `form wall`, once in development, and no suite runs it.
3. **What a live job takes.** ADR-467's decision 3 lists what the real form needs beyond the fixture's. It leaves out the job's clock, which its pre-flight never gave. A live job takes the wall clock, since Haiku 5.5's price record is valid only from its retrieval. The rest is in the run ledger's table, job by job.
4. **The key's routes.**
   - **In process,** the job's environment gives it to the custody sidecar, which takes it as the engine starts.
   - **`token`** keeps one copy, for INJ-10e's unknown-model call alone.
   - **`c10b`** takes it out of the job's environment before anything starts, for its engine child alone.
   - Each hand-out is counted. Before any of this, every name outside the allowlist and the key is removed, and `fixture` refuses to start while the key's name is set.
5. **What is refused before a lift.**
   - **The line check,** against the job's own cell: LV-10's 30 runs or CELL-10b's 3, failed attempts counted, `budget_insufficient` at `["line", <cell>]`. A `rerun` passes it, and draws on the cell's RERUN allowance at its admission.
   - **`paid cancel` and `rerun cancel`,** `not_admitted` at `["job", "cancel"]`, before the job's root is made or its admission opened. The packed `bin` has no live form yet.
   - **HUMAN-H3's item-4 check,** where HUMAN-H2 or HUMAN-H3 is not signed, or the reservation passes what GATE-LIVE-0 has left.

   STOP-PAID is then lifted for that job alone. It is back before the entries start, in a `finally` on a throw, and in an `afterAll` on a timeout.
6. **The live ceilings.** `lv10Deps` takes its caller's envelope where one is given (`legs/lv10.ts:122`). `paid` and `rerun` give `token` 108,500 `total_tokens` and `cost` USD 0.0309; `fixture` and every landed case keep `LV10_ENVELOPES`. A dry mode starts no run, so it reads no envelope. Over recorded exchanges each of `token`'s runs serves one call and its broker refuses the next at zero, and so do `cost` r3 to r5. At the fixture's 7,000 tokens the same live `token` job sends nothing.
7. **The network reading is this file's own cell, told its mode from its first line.** In `paid` and `rerun` every permit must name `api.anthropic.com`; in every other mode, loopback. With no permit at all the cell is `not-run`, never `observed`. The five paid forms read `not-run`, since a recorded answer never leaves on a permit. `observed` is shown over records made for its case, so T105i.1's first paid job is the first to read it over a real one.
8. **The entries keep their stepped clock** (`legs/lv10-collect.ts:244`; worker ruling 1, point 1). An entry's run is known for its own by a first record more than an hour past the store's last, so on a live job's wall clock every entry threw "the store already holds this operation". The entries now take the job's deps without its clock. Their records are dated about one to three hours ahead of the host, in a paid job's store too. The job's summary marks them `stepped`, and no reading of a spend or a predicate uses them.
9. **Which cells read `fake` in a live report** (`legs/lv10-evidence.ts`; worker rulings 1 and 2). A cell's `timeBasis` was `wall-real` for every cell of a live report. It is now `fake` where its stamps are no wall time: an entry's cells, which step from the store's last record, and the cells of the run that carries INJ-10q (`wall` r2), which holds the host's `Date` (ADR-459 decision 9). Every other cell reads `wall-real`, INJ-10e's two among them, since they run on the job's own clock.
10. **The landed files changed,** each in `packages/reference-agent/test/`:

    | file and line | change |
    |---|---|
    | `legs/lv10.ts:86`, `:122` | the comment on the live ceilings; a caller's envelope is taken |
    | `legs/lv10-collect.ts:87`, `:206`, `:279` | `Lv10Collect.timer`, called with the live handle in process and for the child, as `collectLv05` does |
    | `legs/lv10-collect.ts:244` | the entries' deps without the job's clock |
    | `legs/lv10-evidence.ts:219`, `:282`, `:288`, `:427` | the time basis (decision 9) |
    | `lv10-evidence.test.ts` | one case, over `wall`'s evidence read as a live report |
    | `lv10-preflight.ts:135` | `conditioned` exported. `costed` stays private: only `conditioned` calls it |
    | `job-support.ts:344` to the exports, `lv05-job.test.ts` | seven helpers moved unchanged, by name: `liftedFor`, `freshRoot`, `timed`, `dryDeps`, `LOG_CONTROL`, `storesUnder`, `logsOf` |
11. **The timer reaches both forms.** After 145 minutes it calls `stop()` on the job's own handle. `c10b` waits up to ten minutes on each line of its child, so its timer fires that much earlier. Both forms are stopped by it in a case, `c10b`'s children gone.
12. **`wall`'s held `Date` is put back before its next run.** INJ-10q holds it from r2's first request. The job file puts it back as each run starts, before the restore of STOP-PAID, and as the job ends. In `form wall` r1 and r3 to r5 ran on the host's own.
13. **A paid job's evidence is kept first** (worker ruling 2, point 3). It is written as `collectLv10` returns it, before its store is copied for the entries, and again with that copy before any reading. The source SHA is read before the job. So nothing between a job's spend and its evidence can lose it. A throw inside the job leaves a summary, and nothing is retried.

## What these cases do not show

- **The real backend under this command.** T105h.1's pre-flight ran on it with another composition. T105i.1 runs this body there, over recorded exchanges, before `PAID-READY`.
- **A real permit,** and INJ-10e's two answers from the provider itself.
- **The spend at real token counts.** The recorded exchanges carry small ones.

## Consequences

- **T105i.1** gives `bin` a live form in `formOf`'s `step` (`conditioned("cancel", …)`) and the key's route beside `jobStart`'s, then drops `withheld`. Its after-gate case calls `claimed(jobsRoot("paid"), …)`, which takes the reports and the claims from what the jobs kept.
- **A recorded form's kept evidence says `paid`,** as its mode is. It stays in a per-test root, or in `form wall`'s own, and never in `lv10-paid`, which the after-gate reads.
- **LV-02's five committed live reports carry the same label on stepped stamps** (twelve HOST cells). They stand as they are; the LEDGER's OPEN FINDINGS names them.
- The new cases add about a minute and a half to `reference-agent`'s tests on each Node line.
- D-T105-1 is met in part and stays OPEN for T105i.1.

## Alternatives considered

- **Loosening `entered`'s check,** so entries could run on the wall clock. Rejected by worker ruling 1: it is what tells an entry's run from the job's.
- **A case over a copy of the paid path,** or over its helpers alone. Rejected by worker ruling 1: LV-05's paid-facts defect passed such cases.
- **Stopping `c10b` through its `ms` and `now`.** Rejected by worker ruling 1: the job's own timer would still be untested.
- **Naming `wall` r2's held stamps here and leaving its label.** Rejected by worker ruling 2: these reports are committed for good.
- **A network cell that passes with no permit.** Rejected: a job that reached nothing would read as one that reached the provider alone.

## Revisit trigger

- T105i.1's run on the real backend, or a paid job, reads an end, a cell or a row otherwise than `AT_FORM` or the table gives.
- The packed `bin` takes a live form, so `withheld` goes.
- A job of LV-10's listens on a Unix socket, so the 104-byte limit binds.
