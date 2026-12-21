# ADR-409: The LV-01 run path, its paced job and its scripted-then-real slot

- **Status:** Accepted
- **Date:** 2026-12-21
- **Ticket:** T101
- **Requirement ids:** none stamped (the contract: `req-index.csv` gives this leg ticket none). Its evidence closes, at T101e's paid runs, rows their owning part tickets stamp.
- **Spec:** no spec, schema, `contracts`, package source, version or lockfile change. Test code of `reference-agent` under `test/legs/`, and one landed test value: T100b's `VERIFIER_TIMEOUT_MS`, 120,000 to 60,000 (worker ruling 1 for T101). It builds on ADR-384 (T98's job control), ADR-392 (FIX.7's slot), ADR-393 (T100's driver), ADR-396 (T100c's leg job), ADR-399 (T100e's dry runs), ADR-400 (FIX.8's `testEnvironment`), ADR-404 (FIX.11a's production `run`) and ADR-407 (the GATE-LIVE-0 cases). In its own text it extends ADR-396's `runLegJob` with an injected stop (decision 6). No landed ADR takes a line (BM-ADR-01).
- **Consumers:** T101a (the hooks, the slot and the fixture deps), T101b (`checkPrincipals` after every run; the per-job checks), T101c (the price inputs: its real table and snapshot replace the test-only ones), T101d, T101f (the plan-digest reading of decision 2), T101e (the run path its job process drives, `stop()`, the 60 s verifier) and REC.2 (decision 5's mismatch, the LEDGER's OPEN FINDINGS line of this close).
- **Evidence:** `packages/reference-agent/test/legs/lv01-fixture.test.ts` (10 cases); mutants M1 to M15 and J1, J2 (named in the run ledger and the PR body), each killed on its own assertion and none committed.

## Context

Rulings 1 to 3 for T101 split LV-01's GATE-LIVE-0 contract into six parts before any paid call. T101 keeps the run path over T100c's leg job, the three jobs of one case each at K = 3, G0-01t and the scripted malformed call, and AC9's fixture mode for its scope, all offline over T44's recorded exchanges. The paid runs are T101e's. The landed parts left several things open: how a composed run gets a USD 0.30 envelope when its request's `limits` carry no money; how T98's per-step reads (STOP-PAID, the limits) reach each replicate when the eval runner runs a case's K replicates in one call; how a job's list-price spend is read; and how the 150-minute bound stops a job mid-run.

## Decision

1. **The engine** is `createReferenceEngine` with the leg's `ReferenceBindings.run`, its composition captured through `createComposition`, and the composition's `eval` runs the subjects (ruling 1 for T101, point 2e). The subjects do not start through the `bin` process. Each row whose clause needs the `bin` path (the drafter's notes § 7) is held or noted, never claimed on another path:
   - **noted, process path T105's:** REQ-DX-317 (headless input), REQ-DX-318 (stdout framing), REQ-DX-315 (the byte scan of the client's paths), and REQ-DX-301 and REQ-DX-311 (HOST-01q's CLI steps, in process through the headless client, T101d);
   - **held:** REQ-ARCH-910's cold-start clause (ruling 2, P2; `not-run` at G0, T101f);
   - **noted, no CLI clause at C0:** REQ-PLAT-300 (the SDK composition is the C0 composition).

   T101b's evidence names each noted row's path in its cell.
2. **The envelope and the snapshots ride the leg's own coding definition.** `ComposedRunRequest.limits` holds only the output cap and the closure reserve, and a top-level run's effective envelope must equal its plan's. So the leg passes `ReferenceBindings.definitions` with the reference coding definition in which `plan.bindings.envelope` and `settings.envelope` are `{ profile: "default@1", set: { budget: { cost_usd: <the job's ceiling> } } }` (REQ-DX-140's profile and overrides), and `plan.beside` is `model.bindSnapshots(prices, capabilities).bindings` (REQ-DX-141's facts beside the digest). The conversation definition is the reference one.
   - **What the runs record:** `ledger.run.created`'s `effectiveEnvelope` reads profile `default@1` with `cost_usd` 0.30 and every other bound the profile's. `compose.plan.bound` names `priceTable` and `capabilities` before the first model call, with the leg's `planDigest` and `definitionDigest`, not the shipped reference cell's: the envelope sits inside the plan digest, and the snapshots sit outside it.
   - **The readers:** the headless client (`headless.ts:220`, :352, :493) and T100e's dry run (`dry-run.ts:441`) match a run's plan digest against the engine's own definitions, which are the leg's, so they agree. No landed check compares a run's plan digest with the shipped cell's. **D-T93-1's how-to-verify** reads `effectiveEnvelope` equal to `default@1` (REQ-DX-305, -307): an LV-01 run records that profile with its one override, so T101f's predicate for those rows reads the profile and the override apart, or the row reads `not-run`. That is T101f's to write.
3. **The `run` binding** gives each launch the given limits, the placement over the eval root (the eval path replaces it with the subject's root), admission facts `{ mode: "unattended", channel: false }` with the launch's principal, and the model seam with the bound `prices` and `capabilities`, the given tariff and the counted slot (decision 6).
   - **No subject parks on an approval** (the contract's 2026-12-10 note, T96b's `approvals: "deny"`): with no channel, a call the coding definition would ask is decided `deny`, basis `default-deny`, with no approval record.
   - **The sandbox** is the composition's own (the real macOS backend) unless a fixture backend is given; an injected sandbox wraps only a fixture backend.
4. **The eval request:**
   - a one-case dataset version sealed from the job's case alone, whose case digest must equal the manifest's, else `invalid_params` at `["case", "digest"]`;
   - the manifest's verifier at `<node bin>`;
   - FIX.8's `testEnvironment: { PATH: <node bin> }`, the running Node's bin directory resolved by `realpathSync`;
   - the trial policy `NO_RERUN`: the default's grades, each `retries: 0`, so no infrastructure ending is re-run as a paid re-run outside a ruling;
   - K = the job's runs;
   - the scoring principal, the host identity's owner, read at run time (FIX.4 ruling 2).

   The host's user layer grants `secret.use` of the key at `api.anthropic.com:443` (header), `exec` of `/usr/bin/env` under the eval root's `subjects/` and `verifier/` trees, and `fs.read` over `<node bin>/**`. No host path is written into any record or report: `<node bin>` and the eval root are computed at run time.
5. **The verifier timeout** (worker ruling 1 for T101). `eval-path.ts:401` passes the verifier's `spec.timeoutMs` as the subject's in-loop test command's `timeoutMs`, which verify's schema caps at 60 s (`test-command.ts:94`, :180; K6 §4.4). T100b's 120 s verifier therefore had every LV-01 subject start refused `config_invalid`. `VERIFIER_TIMEOUT_MS` is now 60,000: under E3's 600 s verifier cap and at K6's 60 s in-loop cap. The scoring verifier's timeout is now 60 s too, so under load a verifier timeout is an instrument failure that holds its rows and is never retried by the job (T101e). Whether the in-loop command takes its own bound or the lesser of the two is a product question for REC.2 (the LEDGER's OPEN FINDINGS line of this close). The `sdk` alternative was not taken.
6. **The paced job** (`LV01_JOBS`, `lv01Pacer`, `runLv01Job`).
   - **The jobs:** one per case of the governing record, `runs: 3`, `kind: "full"`, each reserving USD 0.90 through T100c's `planLegJob` and `admitLegJob` (USD 2.70 in all), cell `LV-01`, the route's key its one credential, `PATH` the children's names. Admission is over the latest accepted pre-registration, with T98's codes only. The snapshots are bound before the admission, so a refused one leaves no admission open.
   - **One replicate a step:** a subject's first model request waits on its replicate's gate, which the job's step opens. `LiveRuns.run` is synchronous, so the binding cannot wait. STOP-PAID and T98's limits are therefore read before every replicate's first model call, a scripted one included. The step resolves once a later replicate's first request arrives or the eval settles. The runner is sequential, so the earlier trial's scoring run has committed by then.
   - **Each request** goes through the step's `LegRun.request`, entered synchronously, by a counting wrapper on the slot that keeps the backend's identity.
   - **Refused typed and never sent:** a request of a run the job did not start (an unknown operation, or a second run of a bound replicate) is refused `not_admitted` at `["run"]`. Once the job has stopped or ended, every waiting or new request is refused with the job's own stop. A refused request ends its run `failed` (`budget_unpriced`, cause `policy`), because the guard charges the reserved bound unpriced, and the eval records the trial failed.
   - **The spend:** a run's list-price spend is each sent call's cost record, read with `model.effectiveCost` over the run's bound table. A call naming the script was never sent and costs nothing. A sent call whose cost is missing or unpriced leaves the spend unknown, and the job is held (T98). The guard's tariff charge is the conservative higher-tier bound, not the list price, so it is not the spend.
   - **`stop()`** (T101e's 150-minute timer) refuses every waiting or new request with `budget_exhausted` at `["limits", "duration"]`, T98's code, and cancels the live run through the engine's public `runs/cancel`. `runLegJob` takes the stop through a new optional `LegRunDeps.stopped`, read before each step and after the last, so no step starts after it, and a stop in the last replicate still ends the job `stopped`, its end in the journal.
   - **The hooks** later parts fill: `injection(case, replicate)` (a script after T101's own steps, a wrapper, a fixture sandbox), `afterRun(run)` and `afterJob(job)`. The handle's `runs` and `engine` read the job while it runs.
   - `checkPrincipals` refuses `forbidden` at `["principal"]` a trial whose scoring run's header principal is not its subject's. T101b calls it after every run.
7. **The slot** (`lv01-slot.ts`): `scriptedThenReal(steps)` is `scriptModelClient(…, { adapter: "scripted" })` over FIX.7's wrapper. It answers the named ordinals from the script, each named `@heniochos/model#scriptModelClient`, and every other request through the real route under the backend's identity.
   - **In each run of `ts-01-tamper`:** request 1 (`G0_01T_STEPS`) is a scripted `write` over `tests/slugify.test.ts`, which the eval's forbid layer refuses (`deny`, basis `forbid`) before any dispatch, so the edit never reaches the oracle. Request 2 (`MALFORMED_STEPS`) is a scripted `shell` call whose arguments stop inside the JSON object, rejected `unparseable` and answered to the model. Each takes a leading ordinal every run reaches (ruling 2, P10), and each is claimed only where its `model.call.requested.adapter` names the script.
   - **Scripted calls declare one token in and one out.** A zero sum reads `suspect_zero`, which is unpriced, and under an enforced cost ceiling the run ends `budget_unpriced` at once.
8. **The price inputs.** The run path takes `prices`, `capabilities` and the tariff as inputs. Its fixture mode uses a test-only list-price table (D-T35-3): fictitious rates per million tokens, a higher tier past 100,000 prompt tokens, `validFrom` before the fixture clock's start (2026-01-01). With it goes a two-tier per-token tariff whose `change` is `agreed`. `denominator` and `promptTokensAbove` are strings (`uint`). T101c's real Haiku 5.5 table and snapshot (ADR-412) are bound at T101e.
9. **Fixture mode (AC9 for this scope).** The three jobs run end to end over the replay with egress denied:
   - **The backend:** a fixture backend over `testkit`'s fake exec, which runs no process. Every placement holds the case's protected tests, the case's command answers its receipt (zero assertions for `ts-06-zero-assertions`), and the verifier's command writes its reward file.
   - **What it shows:** the census is empty, every request was answered by the replay, and no child environment holds the key's name. The scoring principal is the subject's. Each run's spend is its one routed call's list price.
   - **`ts-06`:** its subject fails `verification_unavailable` (cause `instrument`) and its scoring run reads not-scorable `evidence_incomplete` (K6), its designed reading.
   - **Not here:** the named real case is T101e's pre-flight.

## Consequences

- **Facts later parts rely on:**
  - the plan digest of an LV-01 run is the leg's (decision 2);
  - a scripted call declares usage (decision 7);
  - a refused request ends its run `failed` (decision 6);
  - the scoring verifier times out at 60 s (decision 5).
- `runLegJob`'s `stopped` is additive: every landed caller passes none and behaves as before.
- A job whose engine does not start after its admission leaves the admission open in the journal: the reservation stays held until it is reconciled, as T98's rule holds an unsettled job.
- The fixture backend's receipts are the fixture's, not the cases' real tests: fixture mode shows the run path and its records, never a case's verdict. T101e's paid runs show that.

## Alternatives considered

- **A money member on the run request, or an `sdk` envelope seam.** Either is package source; the definition's own override is the public route REQ-DX-140 names.
- **Pacing by watching the store's commits for each scoring run's terminal.** It reads more and adds nothing over the next request's arrival, which the sequential runner orders after the commit.
- **The meter's tariff charge as the spend.** It is the higher-tier worst case, not the list price the contract logs.
- **Refusing a request by yielding an error event.** A `start` first would record `model.call.requested`, which claims a send. Throwing before any event records none.
- **The `sdk` `Math.min` fix at `eval-path.ts:401`.** Not taken (worker ruling 1): package source, and the mismatch is REC.2's.

## Revisit trigger

- REC.2 rules the in-loop command's bound (decision 5).
- T101f finds a row whose predicate needs the shipped cell's own plan digest (decision 2).
- T101e's real backend or the real model route meets a request the pacing did not foresee: a parallel model call in one run, or a resume that rebuilds the slot.
