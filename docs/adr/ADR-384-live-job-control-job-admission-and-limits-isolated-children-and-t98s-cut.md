# ADR-384: Live-job control: job admission and limits, isolated children, the round's job list, and T98's cut (SD-054; REQ-PLAT-413, REQ-PLAT-414, REQ-PLAT-415)

- **Status:** Accepted
- **Date:** 2026-12-12
- **Ticket:** T98
- **Requirement ids:** REQ-PLAT-414 (spec :1415; L7:808) and REQ-PLAT-415 (:1416; L7:809), each at fixture layer; REQ-PLAT-413 (:1414; L7:807) at the job list's slice (AC4). Each is live-executed on its leg, owed by D-T98-1 to D-T98-3. REQ-KRN-223 (K7:1323) is not stamped here: ruling 1 for T98 moves it to T98a.
- **Spec:** §3.8 (the round-1 budget: the USD 162 cap, release per gate, the synthetic-fixture rule before GATE-LIVE-0); §4.4 (the `testkit` part and its C0 slice); L7 §4.1 (synthetic credentials preferred) and L7 §6.1 (the `JobPlan`, `admitJob` and `runJob` sketch), re-confirmed at build time.
- **Builds on:** ADR-055 (SD-176: the spawn-environment contract and `PlacementCredentials`); ADR-095 (SD-043: the evidence vocabulary, `RedactedCommand`); ADR-215 (SD-095: the macOS spawn environment, whose value checks and order the children follow); ADR-297 (SD-182: the custody and broker sidecar, which T100 binds `JobBroker` to). The codes are the parts' own (decision 3).
- **Consumers:**
  - T98a (chain row 99a): deliverable 3 (S-HR1, S-HR2 and their runner), AC3 and REQ-KRN-223, with its LV-09 leg row and INJ-09a; S-HR1 is already named on `ROUND_ONE_JOBS` as the standalone witness;
  - T100: the leg harness admits and runs every leg through `admitJob` and `runJob`, and binds `JobBroker` to T94a's sidecar;
  - T101 to T107 (GATE-LIVE-0) and T115 to T121 (GATE-LIVE-1): each leg's paid steps, under its HUMAN-row release, as one of `ROUND_ONE_JOBS`.
- **Evidence:** `packages/testkit/test/jobs.test.ts` (27 cases), `test/children.test.ts` (9 cases, a real `process.execPath` child) and `test/docs.test.ts`'s T98 block (3 cases); mutants M1 to M14 and C1 to C7, each killed by its named cases (the run ledger's test matrix).

## Context

Spec §3.8 caps round 1's paid spend at USD 162, released per gate by the operator, and requires every provider fixture before GATE-LIVE-0 to be synthetic. L7 §6.1 sketches the control every paid job goes through: explicit authorization, named credentials recorded by presence only, a priced worst case reserved against the cap, hard limits, and an unknown cost held rather than counted as zero. L7 §6.1 also gives a child an allowlist (PATH, an isolated HOME, TMPDIR, LANG) rather than a scrubbed copy of the parent's environment.

These landed facts shape the design:
- `contracts` has exact money (`Money`, `addMoney`, `compareMoney`, `multiplyDecimal`) and the spawn-environment contract (`SpawnEnvironment`, `SpawnEnvironmentRecord`, `PlacementCredentials`), with `findCredentials`, `credentialFingerprint` and `matchFingerprint`.
- `sandbox`'s macOS backend (ADR-215) builds a child's environment from an allowlist and the placement's credentials, checks each value by fingerprint and then by pattern, and refuses a name in both. `testkit` may depend only on `contracts`, so it cannot import that code.
- Every code a job needs is already spelled by some part. A new code would be a new vocabulary entry.
- The plan check sized the whole contract at about 2,550 lines at × 3.4, past the round's per-ticket bound of about 1,925.

## Decision

1. **The cut and its accounting (ruling 1 for T98, points 1, 7 and 10).** T98 keeps deliverables 1, 2, 4 and 5, AC1, AC2, AC4 and AC6, and AC5's rows for REQ-PLAT-413, -414 and -415. Deliverable 3, AC3 and REQ-KRN-223 move to the run-time insert T98a. They are recorded as moved, never as missed.

   | item | owner | row |
   |---|---|---|
   | D1: `JobPlan`, `admitJob`, `runJob`, the job book (AC1) | T98 | met here |
   | D2: isolated children (AC2) | T98 | met here |
   | D4: `ROUND_ONE_JOBS`, naming S-HR1 and the reference agent's run (AC4) | T98 | met here |
   | D5: the `testkit` docs page's live-job section | T98 | met here |
   | AC5: REQ-PLAT-413 on LV-01, with its standalone-witness clause on LV-09 | T101, T121; T118 (1b) | D-T98-1 |
   | AC5: REQ-PLAT-414 on LV-10 | T105, T121 | D-T98-2 |
   | AC5: REQ-PLAT-415 on LV-05 | T104, T121 | D-T98-3 |
   | D3: S-HR1, S-HR2 and their runner (AC3) | T98a (99a) | D-T98-4 |
   | REQ-KRN-223's stamp and its LV-09 leg row with INJ-09a | T98a | D-T98-4 |
   | S-HR2's fixture-verified layer | T98a | D-T98-4 |

2. **Admission and the book (`packages/testkit/src/jobs.ts`).**
   - `createJobBook({ cap })` holds the round's cap. `release(gate, amount, reference)` gives a gate its share once, under the operator's release reference, and refuses a release that would take the releases past the cap.
   - `admitJob(plan, { book, present, stopPaid })` checks, in order:
     1. the plan's shape;
     2. that the job is one of `ROUND_ONE_JOBS` at one of its gates (`not_admitted`).
   - It then records each named credential as `{ name, provided: "yes" | "no" }`, read through `present(name)`, which never sees a value. A model-free job (LV-08, LV-11) is admitted with no reservation.
   - A paid job is then checked, in order:
     1. STOP-PAID (`forbidden`);
     2. the plan's `authorization` against the gate's release reference (`unauthorized`);
     3. the route credential among the named ones (`secret_unbound`);
     4. every named credential present (`secret_unavailable`);
     5. a priced worst case under the call, trial and job limits (`budget_unpriced`);
     6. that worst case against what the gate's release still holds (`budget_insufficient`, path `["aggregate", gate]`).
   - The worst case is each call's bounds priced by the `JobPrice` (USD per million tokens, with a tier past a prompt size, as §3.8's rates), times trials and calls. A missing rate is unpriced, never zero. It is reserved as the attempt's entry, `<id>/<attempt>`.
   - A job's claim on its gate is its reservation while it runs or is held, and what it spent once it ends unheld.

3. **The codes (ruling 1, point 2).** Each is reused with its registered meaning, from the part that spells it, and listed in `JOB_REFUSALS`:
   - `invalid_params` (sandbox): a malformed plan, release or child request;
   - `not_admitted` (trust): a job outside the list or its gates, or an admission run twice;
   - `unauthorized` (compute's seam): no release carries the plan's authorization;
   - `secret_unbound` and `secret_unavailable` (egress): the route credential is unnamed, or a named one is absent;
   - `budget_unpriced` and `budget_insufficient` (run.refusal-reason@1): no priced worst case or no limit; a worst case past the release, or a release past the cap;
   - `forbidden` (engine): **STOP-PAID**, with the path `["STOP-PAID"]`;
   - `budget_exhausted` (the run outcome): a limit stop, with the path `["limits", <limit>]`;
   - `reservation_held` (the budget meter): the unknown-cost hold, which keeps the reservation and is never counted as zero;
   - `secret_in_environment`, `credential_pattern_in_environment` and `env_name_conflict` (T10, T61): the children's value and name checks;
   - `credential_in_argv` (sandbox): a child's argument holds a credential.

   A code outside this table is a stop of the ticket, not a new code.

4. **The run (`runJob(admission, { book, stopPaid, step })`).**
   - It runs the trials one step at a time, and an admission runs once.
   - Before every paid step it reads STOP-PAID through the injected source, so with the file present no further paid step starts. It then checks the step's worst case against each of `JOB_LIMITS`, in order, and stops on the first it would pass, typed `budget_exhausted`:
     - call: the call limit;
     - trial: the trial limit less the trial's spend;
     - job: the job limit less the job's spend;
     - aggregate: the gate's release less every other job's claim and this job's spend.
   - After a step, a call whose actual cost passes the call limit stops the job.
   - A step's usage that the price table cannot settle holds the job (`reservation_held`, path `["trial", t, "call", c]`): a count left out, an unpriced tier, or a step that throws. Its reservation stays claimed until `JobBook.reconcile(ref, cost)` records the cost.
   - There is no retry and no fallback. `JobRecord` holds the outcome, the exact spend, the step count and the reason.

5. **STOP-PAID's source (ruling 1, point 3).** `stopPaid` is a function the caller supplies. `testkit` reads, writes and creates no STOP-PAID file of its own. In the cases it is a file under the case's own temporary root.

6. **The children's environment (`packages/testkit/src/children.ts`; ruling 1, point 6).** `openJobChildren(plan, { environment, home, broker })` follows SD-176's contract and T61's order, without importing `sandbox`:
   - **The allowlist.** It is `plan.childEnvNames` read from the environment object the caller passes, plus HOME (the job's own directory) and TMPDIR under it.
     - A HOME equal to the environment's HOME is refused, as is HOME or TMPDIR among the names (`invalid_params`).
     - A named credential among the names is refused (`secret_in_environment`).
   - **The credentials.** The plan's named credentials are taken out of that object before any child starts, and fingerprinted under a key made for the job. They are handed by name to the injected `JobBroker`, whose `PlacementCredentials.env` is merged after the allowlist. A name in both is refused (`env_name_conflict`).
   - **The value checks.** Every value is checked first against the held fingerprints (`secret_in_environment`), then against `findCredentials` (`credential_pattern_in_environment`). A refusal names the variable, never the value.
   - **A child's start.** `start(executable, args)` refuses a credential in the executable or an argument (`credential_in_argv`, path `["args", i]`), and a named credential set back in the job's environment. It spawns with the explicit environment, the job's HOME as its working directory, `stdio` `["ignore", "pipe", "pipe"]` and no shell.
   - **The record.** `JobChild` returns the streams and a `RedactedCommand`: names, `cwdClass: "job-home"`, the exit code and an output digest. `SpawnEnvironmentRecord` holds the names only.
   - **The cases' broker** is a stand-in on the case's own loopback listener. Binding `JobBroker` to T94a's sidecar is T100's.

7. **The round's job list (`ROUND_ONE_JOBS`; AC4).** It is frozen and enumerable.
   - It lists LV-01 to LV-13 with their gates from `live-legs.csv` and whether each spends money: LV-08 and LV-11 are model-free, and LV-12 spends runner time.
   - It lists the live core's four parts (`model`, `sandbox`, `ledger`, `evals`) and names the two witnesses, S-HR1 standalone and `reference-agent` composed.
   - LV-14 is optional and outside round-1 exit, so it is not listed. A job outside the list, or at a gate it does not run at, is refused `not_admitted`.

8. **The docs form (ruling 1, point 5).** It is T97's egress form, with no `data:` URL import.
   - The README's "Live-job control (T98)" section shows `test/live-job.ts` as it is, and names each new export, the codes and STOP-PAID.
   - The docs test checks the fenced block byte-equal to that file. It checks that the file imports only `@heniochos/testkit`, `contracts` types and Node built-ins, and imports it by the literal specifier `./live-job.js`.
   - The test runs it with a step that drives the bare loop over `createLoopFixture`. The fake model meters nothing, so the job is held.
   - The T18 to T20 sections and their checks are unchanged.

9. **The package (ruling 1, point 4).** `testkit` 0.10.0 → 0.11.0, with `KIT_VERSION`. `pnpm semver` sizes it as `testkit`'s breaking change (`KIT_VERSION`'s signature) and sizes no other package. `runJob` and `openJobChildren` join `api/policy.json`'s `asyncExports`. No range moves.

## Consequences

- AC1, AC2 and AC4 are fixture-verified: every price, plan and step is synthetic, and no case reaches a provider or reads a real credential. Each check has a mutant its cases kill.
- **A leg's paid steps now have one entry point** (`admitJob`, then `runJob`). Each still waits on its own HUMAN-row release. The live closures are D-T98-1 to D-T98-3, closed only by the leg tickets' evidence.
- **The book is in memory.** It holds one process's reservations. Persisting it across a leg's processes, and binding it to the operator's release records, is T100's harness.
- **`stopPaid` and `present` are injected.** The guarantee holds only if the caller's source is the real STOP-PAID file and the real environment's presence. T100 binds both.
- **The children's environment holds only placeholders and routes for credentials.** A key reaches a child only as the broker's placeholder, and the stand-in shows the path, not T94a's sidecar.
- **The argument check is whole-value for held credentials and pattern-based for the rest,** as T61's. A held credential of no known pattern, embedded inside a longer argument, is not caught.
- On macOS, CoreFoundation adds `__CF_USER_TEXT_ENCODING` to every child it starts. It holds no secret, and the names check excludes it by name.

## Alternatives considered

- **Importing `sandbox`'s `buildEnvironment`.** Rejected: `testkit` depends only on `contracts`, and the graph does not change. The checks are rebuilt here from `contracts`' functions, in T61's order.
- **New codes for STOP-PAID, a limit stop or a hold.** Rejected by ruling 1: each condition already has a registered code, and the path names which one.
- **Counting an unknown cost as the worst case and moving on.** Rejected: L7 §6.1 and REQ-PLAT-414 hold the job until reconciliation. A guess, high or low, would let the next step start on an unreconciled figure.
- **A `data:` URL import of the README's block in the docs test.** Rejected by ruling 1: a computed import is a REQ-DX-104 non-literal import.
- **Building S-HR1 and S-HR2 here.** Not taken: the plan check's size passed about 1,925, and ruling 1 moved them to T98a.

## Revisit trigger

T100 binds `JobBroker`, `stopPaid` and `present`, or persists the book. T98a lands S-HR1 and S-HR2. A leg needs a limit or a code this table lacks. Spec §3.8's cap or rates change. The graph lets `testkit` depend on `sandbox`.
