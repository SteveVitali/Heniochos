# ADR-463: LV-10's HOST cells, admission seeds, INJ-10e's form, its scope records and its collector

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** T105f, chain row 109f, under rulings 1 and 2 for T105f.
- **Requirement ids:** none. The contract stamps none.
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts`, the catalogue, the dry run or any package source. There is no new refusal code, package export, dependency or version move. Only `reference-agent`'s test code changes, under `test/legs/`:
  - **New files:** `lv10-host.ts`, `lv10-seeds.ts`, `lv10-errors.ts`, `lv10-records.ts`, `lv10-collect.ts` and `lv10-host.test.ts`.
  - **LV-10's own files, changed additively:** `lv10.ts` (decision 5's hook, off by default) and `lv10-bin.ts` (a step names its store).
- **Builds on:** ADR-220 and ADR-461 (unpriced spend and the tariff), ADR-233, ADR-319 and ADR-322 (the instruction set and the static prefix), ADR-392 and ADR-393 (the injection seams and the driver), ADR-397 and ADR-398 (the evidence and SR-03's binding), ADR-410 (scope records), ADR-412 (the HOST form), ADR-426 (model-free admission steps), ADR-428, ADR-430 and ADR-450 (the entries' order and the collectors), ADR-453, ADR-454, ADR-458, ADR-459 and ADR-462 (LV-10's parts).
- **Consumers:** T105g (the rows), T105h (the evidence), T105i (the paid jobs), T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T105f.md`.

## Context

Some of LV-10's conditions need no paid model run. They read what the engine does with an answer no provider will give on request, or with a run it should refuse before it starts. The leg places them inside its existing jobs, over each job's store once the job's runs have ended.

INJ-10e is different: it needs a provider's real error, so its two calls must be made inside a paid job's admission. This part builds that step and reads it at fixture.

## Decision

1. **The entry form** (`entered`, `legs/lv10-host.ts`). Each entry is one run on a composition of its own, in T101c's HOST form: its own root, envelope, inputs and model client, and a transport that is in process and answers nothing.
   - The composition opens after the store's last record and closes before the next one opens.
   - An entry that sends a request, or leaves a reservation open, fails.
   - A store answers a repeated operation with its first run. An entry asked twice of one store therefore throws, and never reads the first run again.
2. **The HOST cells.** Each is claimed only where every call of its run names `@heniochos/model#scriptModelClient` as its adapter. Each binds to its job's build and store under the leg name `LV-01` (SR-03, unchanged). One that does not bind fails.

   | cell | job | what the run's records show |
   |---|---|---|
   | HOST-10h (REQ-KRN-301) | `token` | the raw stop `lv10_unlisted_stop` recorded and mapped `unknown`; the run ends `failed/internal`, `unknown_stop_reason` |
   | HOST-10r (REQ-KRN-114, REQ-POS-1003) | `cost` | `model.call.failed{transport}`, its tokens `estimated` at the bound, its cost `unpriced` (`usage_unknown`); the run ends `failed/budget_unpriced` |
   | HOST-10r's paired control | `cost` | the same answer with its usage restored: completed, priced at USD 0.000054, ended as its script ends it |
   | HOST-10v (REQ-POS-402, REQ-POS-202) | `step` | two attempts, each `timeout`; one recorded retry, then the policy gives up; the run ends `failed/model_error`, `timeout` |

   - **HOST-10r's claim is the run's end and its unpriced spend.** The backend cannot parse a chunk that carries no usage, so the call fails before any usage is read. No call on this backend completes without usage, and the cell does not say that one did.
   - **HOST-10v's deadline** is 200 ms. It is measured on the composition's clock from the call's dispatch and waited on the host's timer, and it starts only at the call's `start` event. The wrapper gives that `start` from a scripted client and then holds the stream, so nothing is forwarded.
   - **The timeout cap is shown as its own.** The retries stop after one, SD-129's limit for timeouts, while `default@1` still allows a third attempt. The run records its envelope's profile and no retry policy, so the allowance is read from the named profile.
3. **HOST-10v's run alone enforces no cost ceiling** (ruling 2 for T105f, point 3; the contract gives it no envelope). With `cost_usd` enforced, the guard ends the run `failed/budget_unpriced` at the first timeout, so the default policy reaches no retry. **REQ-POS-402 and REQ-POS-202 are therefore not shown under a cost ceiling.** REQ-POS-402's cap on a retry-after is INJ-10u's, and is held.
4. **The admission seeds** (`legs/lv10-seeds.ts`), none an eval subject. Each `AGENTS.md` is written straight into the placement's one root.
   - **The unpriced model** (`cost`; REQ-KRN-114, REQ-KRN-308, REQ-KRN-306, REQ-POS-1003). A snapshot of the leg's own names a model with no price record.
     - With no tariff bound, the run is refused `budget_unpriced` before any call. The record gives that reason and does not name `tariff_bound_missing`.
     - Under the leg's tariff, its one scripted call has an `unpriced` estimate and an `unpriced` cost record (`no_price_record`). The guard charges USD 0.000054 from the tariff, and the run ends as its script ends it.
   - **The static prefix** (`step`; REQ-KRN-509). A file of about 45,000 bytes against `steps: 1` and `input_tokens: 9_000`: refused `budget_insufficient`, no call. With `input_tokens` not enforced, the same run is admitted.
   - **The required instruction** (REQ-KRN-734), a deviation from AC4's and AC7's words by ruling 2 for T105f, point 1. A file over the per-file cap leaves a run of 11 records: it calls no model, binds no instruction set, and records **neither a reason nor an end**.
     - No public call ends it: `runs/cancel`, `runs/resume` and `runs/unpark` are each refused `instruction_not_bound`, and `runs/close` `not_keep_open`.
     - The code `required_over_budget` is the public `compileInstructions`' over the same root. The run recorded none.
     - It takes a store of its own, which nothing reopens. It is the one exception to "every run in a job's store has its terminal record", and a case asserts it as such.
     - **REQ-KRN-734 is not scorable on either half,** and is never a pass.
5. **INJ-10e** (`legs/lv10-errors.ts`; REQ-KRN-302). Two calls: an unknown model id, bound by a test-only snapshot entry that keeps the leg's own price retrieval and is never billed, and a fake route key made at run time.
   - **Where they run.** `lv10Deps` takes a closing step, off by default, that runs in the job's last step once the eval has settled. For `token`, that step reads the five runs, closes the job's engine, and then makes the two calls one after the other. Each has its own engine, store and pacer, and each engine is closed before the step returns. The job's `ended` record follows.
   - **What may send.** `admitInj10e` refuses `forbidden` unless the job's admission is open. Only the `paid` form takes a live transport, and only with STOP-PAID lifted, the route's key and the host's own world given, and no replay. The `fixture` and `dry` forms refuse a live transport. No paid form was run here.
   - **A call that throws** reads as failed with no charge, so its job is held. Each call's engine is closed whatever the call read.
   - **The readings at fixture.** T44's 404 `not_found_error` reads `not_found`, and its 401 `authentication_error` reads `auth`. Where the status and the provider's type differ, the type decides: a 404 with `authentication_error` reads `auth`. Each run ends `failed/budget_unpriced`.
   - **What the reservation must cover.** Each call is charged at its bound, which only `lv10Spend`'s named read takes. **At fixture that was USD 0.027594 for each call as built.** The probe behind ruling 2's point 6 read USD 0.027558 and USD 0.027510. The bound counts each byte of the request as a token (`model/src/pricing.ts:448`), and the request names the run's root and its secret, so the charge moves with the length of both: USD 0.000006 a byte at the fixture tariff. T105i checks its own figure before its PAID-GO.
   - **The fake route key** is in the run's environment alone. A case finds it in no store, record or reading.
6. **The scope records** (`legs/lv10-records.ts`). INJ-10f, -10g, -10s, -10t and -10u have no composed seam (D-FIX.7-1), and the driver refuses each `seam_missing`. CELL-10a and CELL-10c are funded at GATE-LIVE-1 only.
   - The driver does not refuse those two: the catalogue lists them as runnable. Their record keeps them out of this gate.
   - REQ-KRN-117, -104, -120, REQ-POS-201, -302, REQ-OBS-308 and -314 hold. REQ-KRN-301 reads on HOST-10h and REQ-POS-402 on HOST-10v. REQ-KRN-119 and REQ-RUN-309 are not claimed at this gate.
   - REQ-KRN-734's optional half is recorded as not observed: a composed run marks every instruction root required.
7. **`collectLv10`** (`legs/lv10-collect.ts`) runs one job and its entries in one order, and returns that order.

   | job | order |
   |---|---|
   | `token` | its runs read, its engine closed, INJ-10e's two calls, `ended`, STOP-PAID restored, HOST-10h |
   | `step` | `ended`, read, closed, restored, HOST-10v, the static-prefix seed, the required-instruction seed |
   | `cost` | `ended`, read, closed, restored, the unpriced seed, HOST-10r |
   | `guards`, `wall` | `ended`, read, closed, restored |
   | `cancel` | its three first steps, `ended`, read, closed, restored |
   | `c10b` | `ended`, read in its engine children's store, closed, restored |

   - `ended` is taken from the journal's own record as it is written.
   - A case reads each job's order but `guards`', which takes `wall`'s path.
   - Without STOP-PAID restored, it refuses `forbidden` and runs no entry.
   - After each entry, every run in the job's store has its terminal record, and no earlier run has gained one.
   - Each store of its own is returned by name with its copy: INJ-10e's two, the required seed's, the `bin` steps' and `c10b`'s kills'.
   - The `cancel` job's replicates 4 and 5 carry their eval's trials 1 and 2 (ADR-462 decision 8). Replicates 1 to 3 have none.

## Consequences

- **D-T105-1 is met in part.** The thirteen other rows the ledger lines name take notes, and none flips.
- **An `AGENTS.md` over 65,536 bytes in a workspace root is enough to leave a run that never ends.** That is an OPEN FINDINGS line, owned by the coordinator for a fix row before T121, then REC.2. REQ-KRN-734 is a spine row.
- **A first-chunk timeout under a cost ceiling ends the run** before the retry decision. It joins the LEDGER's line of 2026-12-25T23:35:09Z. T105i's live trials can meet it, and such a trial holds its job.
- **If the last trial's own spend is unknown, INJ-10e does not run.** The job is held for that trial, and REQ-KRN-302 has no cell.
- **Not shown here:** anything live, INJ-10e's paid form included; a packed `bin`; any row's claim, which is T105g's.

## Alternatives considered

- **Suspending and then cancelling the required-instruction run,** as the contract has it. Not possible: the run records no suspension, and the cancel is refused.
- **Reading that refusal from an uncomposed run** (`startComposedRun`). Not taken: the leg reads what an operator can reach (ruling 2, point 1).
- **INJ-10e as two further trials,** or after the job returns. Not taken: the first changes the job's K, and the second makes a provider call outside an admitted job.

## Revisit trigger

- The composed run records a refused compile: score REQ-KRN-734's required half, and move the seed into its job's store.
- The guard no longer ends a run at an unpriced first attempt: run HOST-10v under the job's ceiling.
- REC.2 lands a forwarding or rewriting hop: run the five `seam-finding` conditions.
