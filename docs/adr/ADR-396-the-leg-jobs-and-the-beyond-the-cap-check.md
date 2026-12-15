# ADR-396: The leg jobs, the beyond-the-cap check, the durable job book and the broker binding

- **Status:** Accepted
- **Date:** 2026-12-15
- **Ticket:** T100c
- **Requirement ids:** none stamped (`req-index.csv` gives T100 none). Cited only: REQ-ARCH-1208 (the run ceiling), REQ-ARCH-1305 and REQ-ARCH-1300 (LV-08's cells), REQ-PLAT-413 (round 1's live legs as jobs).
- **Spec:** no spec, schema or `contracts` change. §3.8 (the cap, GATE-LIVE-0's 90 run-equivalents, the re-run allowance, HUMAN-H7), §3.3 (:900, LV-08's model-free cells at GATE-LIVE-0), X4r1's `leg-corrections.csv` lines 46–47 (L7 §6.2), `leg-amendments-r1.csv` lines 120–124, X4's `round1-spend.csv` RERUN line, X4r1's `gate-scope-summary.txt`. Builds on ADR-384 (T98's job control), meeting its revisit trigger "persists the book" without amending it; ADR-297 (T94a's sidecar), ADR-388 (FIX.5's minted names) and ADR-395 (T100b's record), refining none.
- **Consumers:** T100d (a leg report's job evidence reads the journal), T100e (the dry runs, LV-08's at GATE-LIVE-0 among them), every paid leg ticket (its job runs through `admitLegJob` and `runLegJob`, its STOP-PAID file and journal at the paths it names), HUMAN-H2 (its record is the paid precondition), HUMAN-H7 (this check is its trigger).
- **Evidence:** `packages/reference-agent/test/legs/jobs.test.ts` (AC1 and AC3, 8 cases), `admission.test.ts` (AC2, deliverable 3 and AC5's file, 5 cases), `broker.test.ts` (AC4, 2 cases), `packages/testkit/test/journal.test.ts` (AC5 and AC6, 3 cases); the 24 mutants named in the run ledger and the PR body, never committed.

## Context

T98 landed job control (ADR-384): a job's plan, its admission against a book with per-gate release, STOP-PAID as the caller's predicate, and `runJob`'s fixed count of trials and calls. Its book lived in memory, its broker seam (`JobBroker`) was unbound, and LV-08 was listed at GATE-LIVE-1 only. Ruling 1 for T100 split the leg jobs out, without a new refusal code. Ruling 2 (point 12) moved LV-08 to both gates, as spec §3.3 places its model-free cells. A leg job must hold L7's four limits, the run ceilings, the reservation against the USD 162 cap, HUMAN-H2's precondition, the GATE-LIVE-0 pre-registration and HUMAN-H7's three instances, each refused at its own path.

## Decision

1. **A leg step is one whole coding run.** `runJob`'s loop is a fixed count of trials × calls, and a run's model calls vary, so `planLegJob` plans one trial per run with one call. The run's own meter reports its list-price cost, and the book meters it in nano-USD: price USD 0.001 per million input units and 0 for output, `callBounds.inputTokens` the ceiling in nano-USD, and call, trial and job limits the ceiling, the ceiling and the ceiling × runs. So a run reserves exactly its ceiling, USD 0.30 for a full coding run and USD 0.90 for LV-06's long case, and the ceiling is handed to each run for its budget guard. A cost finer than a nano-USD, or none, holds the job (`reservation_held`).
2. **The refusals, each a `JOB_REFUSALS` code.** The leg's checks run before T98's `admitJob`, in this order:
   - L7's limits, `budget_exhausted` at `["limits", "duration" | "live-jobs" | "same-target-probe"]`. `budget_exhausted`'s text names T98's call, trial, job and aggregate limits; this ticket uses it for L7's four as the contract rules;
   - HUMAN-H2, `unauthorized` at `["HUMAN-H2"]`;
   - the pre-registration, `not_admitted` at `["pre-registration"]`, or the record's own `invalid_params` refusal;
   - HUMAN-H7, `budget_insufficient` at `["HUMAN-H7", "new-cell" | "rerun" | "cap"]`.

   T98's refusals follow unchanged: the list (`not_admitted ["plan", "id"]`), STOP-PAID (`forbidden ["STOP-PAID"]`) and the gate's released share (`budget_insufficient ["aggregate", gate]`). `runLegJob` refuses a second concurrent model request (`["limits", "model-requests"]`) and starts no run past 150 minutes on the injected clock (`["limits", "duration"]`). Either stops the job, and its record reads `stopped` with that reason. A job outside the round's list skips the leg's checks, so T98 refuses it.
3. **L7's limits apply to paid jobs** (`leg-corrections.csv:46`, "every paid leg"). A live job is a paid admission in the journal with no end yet, so the count survives a process. A performance probe is refused beside a live paid job on its target, and a paid job beside a live probe there. The 150 minutes are checked on every job's plan.
4. **HUMAN-H2's record** is its readout's `Status: SIGNED` with an `Operator decision (verbatim …): "<words>"` line, and a `GATE DECISIONS` row whose ticket cell is `HUMAN-H2` carrying those words. Neither exists at this ticket's base, so a real paid job is refused.
5. **The latest-record rule.** A GATE-LIVE-0 job, paid or model-free, reads the records it is given. By default these are `RECORD` and every committed `docs/build/reports/T100b-g0-preregistration-*.json`. An unreadable file is skipped. The job is admitted over the accepted record with the latest stamp, and its admission event records that record's stamp and cases. While none is accepted, the latest record's refusal stands, or `not_admitted` when none was read. A swap's file name follows the pattern unless the coordinator rules otherwise.
6. **HUMAN-H7's instances, for paid jobs.**
   - **The funded cells** are a leg's own at its listed gates, plus X4r1's cells read by script from `gate-scope-summary.txt`. CELL-02c and CELL-10b are at both gates; the others are at GATE-LIVE-1 only.
   - **A re-run** is explicit (`rerun`), since re-runs are manual. It draws run-equivalents from its cell's allowance at its gate: at GATE-LIVE-0, the RERUN line's spine legs (LV-01 9, LV-02 20, LV-03 5, LV-05 20, LV-10 30, summing to its 84, a case checks) and X4r1's one re-run of CELL-02c and CELL-10b (3 each); none elsewhere. Every admitted re-run's runs count, whatever its outcome, so a failed attempt consumes the allowance.
   - **The cap:** the other gates' releases, plus this gate's release less what it still holds, plus the reservation. Past USD 162 it is refused. Within the cap but past the gate's release, T98's aggregate refusal stands.

   GATE-LIVE-0's share is released first, as the journal's `release` refuses GATE-LIVE-1's before it (`invalid_params` at `["release", gate]`).
7. **The durable book** (`testkit` 0.12.0 → 0.13.0, with `KIT_VERSION`). `JobBook.journal()` returns a frozen `JobJournal`: each gate's release and each attempt's entry, in order. `createJobBook({ cap, journal })` replays it through `release` and refuses `invalid_params` at its place:
   - `["journal"]` without both lists;
   - `["journal", "releases", i]` for a release `release` refuses or a gate other than the two;
   - `["journal", "entries", i]` for an entry that is not its job's next attempt, is under no release, is not in USD, or is held but not ended.

   `JobJournal` is exported by name beside `JobBook` (worker ruling 1 for T100c, point 3). `contracts` is unchanged.
8. **The journal file** (`legs/job-journal.ts`). `openLegJournal(path, cap)` holds one JSON file at the path the leg ticket names: `reference-agent.leg-job-journal`, schema version 1, the cap, the book's journal and the leg events (admitted, ended, refused; names and presence only). Each change rewrites the file whole through a temporary file and a rename. Opening refuses `invalid_params` at `["journal"]` for:
   - another file kind or cap;
   - an event that does not follow from those before it;
   - a paid admission with no book entry.

   `reconcile` writes too. A model-free job, which has no book entry, takes its attempt number from the journal.
9. **The broker binding (A3).** `legBroker` is `testkit`'s `JobBroker` over T94a's public surface: `sdk.startCustodySidecar({ imported })` by default, then `egress.connectBroker` on the leg's listener, `egress.compileBindings`, `bind`, `load` and `mint`. A refusal on the way is thrown as `RefusedError`, and `openLegChildren` returns it. `openJobChildren` merges the minted names after the allowlist and records them as `credentialNames`. `openLegChildren` refuses a plan whose `childEnvNames` names a minted name (`env_name_conflict` at `["plan", "childEnvNames", name]`), even where the environment holds no value for `testkit`'s own merge to refuse (`["environment", name]`).

   The cases use an in-process stand-in sidecar: keystore's `holdImportedSecrets` holds the credential, and egress's `serveBroker` serves it over a channel pair on a Unix socket. So no process is spawned and no TCP port is opened, and FIX.5 mints no `HTTPS_PROXY` there. The merge is the same for every minted name.
10. **LV-08** is listed at `[G0, G1]`, model-free, and its doc comment names spec §3.3's placement. T98's list is corrected; ADR-384 is otherwise unchanged.

## Consequences

- A real paid job stays refused until HUMAN-H2 is recorded, and every GATE-LIVE-0 job until a committed record is accepted. T100b's is.
- Each leg ticket names its STOP-PAID and journal paths. It owes its own live evidence (D-T98-1, D-T98-2, D-T98-3 stay open).
- A swap record changes which record new GATE-LIVE-0 admissions name, never an admitted job's.
- The re-run allowance is a table of run counts per cell. A change to X4's or X4r1's spend changes it, and the RERUN case fails until it matches.

## Alternatives considered

- **Per-call steps:** not possible. `runJob`'s count is fixed before a run whose calls vary.
- **Live jobs counted from the book:** not taken. The book holds no model-free job and no probe, and the journal's events already hold both.
- **A new refusal code for L7 or HUMAN-H7:** refused by ruling 1 for T100. It would be a `contracts` change, which is the operator's.
- **A loopback listener in the broker cases:** not taken. It opens a TCP port, and the START allows no network. FIX.5's own cases cover `HTTPS_PROXY`.
- **Implicit re-runs** (any second attempt of a cell): not taken. A re-run is a manual decision (`leg-corrections.csv:47`), so the plan states it.

## Revisit trigger

A new code enters `JOB_REFUSALS`. X4's or X4r1's spend, or L7's limits, change. HUMAN-H2's readout changes form. The coordinator rules a swap record's file name. A leg needs the loopback listener's `HTTPS_PROXY` in its children.
