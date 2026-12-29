# ADR-447: LV-05's HOST steps over each job's store: the HOST form, each step's reading, Q7's form and the install-summary cell

- **Status:** Accepted
- **Date:** 2026-12-29
- **Ticket:** T104d (chain row 108d; ruling 1 for T104d, `docs/planning/work/_coordinator/2026-12-29-T104d-ruling-1.txt`)
- **Requirement ids:** none (the contract stamps none; the rows and the table are T104f's).
- **Spec:** no spec, schema, registry or `contracts` change, no package source change, no new refusal code or dependency, and no version moved. Test code of `reference-agent` only: two new files, no landed file changed. It builds on ADR-397 (`bindHostCell`), ADR-406 (FIX.13: a grant's typed refusal at admission), ADR-412 (the store reopened in the HOST form), ADR-426 (the admission-step form), ADR-428 (T102d's HOST form and `publicCheck`) and ADR-443 to ADR-446 (LV-05's jobs, pre-checks, probes, conditions and pause). It amends none of them.
- **Consumers:** T104e (HOST-05c, the broker kill and HOST-05h), T104f (the rows and the table from these cells), T104g (`collectLv05`, which orders the per-job entries) and T104h (the live per-job runs of these steps); REC.2 (D-T104d-1, and the NOTE on the 2026-12-22T16:58:29Z line).
- **Evidence:** `packages/reference-agent/test/legs/lv05-host.test.ts` (10 cases: AC5 1, AC1 1, AC2 3, AC3 4, AC4 1); ten mutants named in the run ledger and the PR body, never committed.

## Context

LV-05's HOST steps read, per job, refusals a composed run gives before anything runs: a credential in a plan, a `secret.use` with no destination or with one the enforcer cannot hold, a secret in a test command's environment, a plaintext upstream, and what the install summary shows. Ruling 1 for T104 (point 1, Q7, Q10) puts them over each job's own world and store in T102d's HOST form, after the job's runs and with STOP-PAID restored. T104's pre-checks read the codes they answer at fixture (ADR-443 decision 7): P7 `credential_value`; P8 `ledger.run.refused` `definition_invalid`; P9 the stall; P10 `secret_in_environment` through `Lv01Request.verification`'s environment; P15 `credential brokered`, and `code-host-readonly` `refused feature_unavailable`. Every case is offline. Starts run over T102's hop-stating fixture backend (`lv05Fixture`), or over the landed all-or-nothing backend for REQ-SEC-416's grant, with `replayExchanges([])` as the composition's transport, egress denied and a fake key (seed 184).

## Decision

1. **The HOST form** (`lv05HostSteps`, `test/legs/lv05-host.ts:653`). The per-job entry checks four things in order:
   - it refuses `job_unfinished` without the job's engine, store, admission or id;
   - it refuses `forbidden` without STOP-PAID present, or when `HOST_KEY` is the job's key;
   - it binds a first cell before anything closes, so a gate run reading another store refuses `host_unbound` with nothing started;
   - it closes the job's engine at its last record (`later(...all)`), then reads HOST-05f over the closed store.

   It then opens one composition in T102d's form (`hostComposition`, `hostOps`, `started`, reused unchanged), its clock an hour after the job's last record. That composition has `HOST_KEY` alone imported and granted at the model route, the user layer's opaque `exec` for `/usr/bin/touch`, the host root `<evalRoot>/host-t104d/<job>` made first, and a fetch counter over `replayExchanges([])`. Every started step runs on it. The entry closes it before it returns, so the next entry's engine opens only after it (ADR-428 decision 10). `opened` records `close job`, `open host`, `close host`. Each cell, `lv05/<step>/<job>`, binds through `bindHostCell` to the gate run reading `LV-01` with the job's artifact and the store read from the composition. A cell that cannot bind is `failed`. `starts` counts each step's `runs/start` calls (`begin` :735), and `records` keeps each started step's records. The exec placement is `hostRun`'s, `{ id, workspace }`, so no start carries an egress preset.
2. **The step table** (`LV05_STEPS` :104). Each step has an id, the rows its reading serves, the rows it never passes (`unclaimed`), a form (`check`, `start`, `scope` or `not-run`), its typed code and, for an admission refusal, the record's `by`, `reason` and `cause`. A `check` or `start` cell reads `observed` with no finding. A `scope` or `not-run` cell reads `not-scorable` and is never a pass. Any cell with a finding reads `failed`. The table's order is the cells' order.
3. **Each step's reading, beside the public check on the same inputs:**

   | Step | Form | Reading at fixture | Public entry and code |
   |---|---|---|---|
   | HOST-05f | check | `compose.toPlan` over a participant whose plain `note` holds the fake value: `credential_value`, nothing written (scan counts before and after equal). The job's store holds 1 plan artifact, 7 plan digests and 1 `compose.*` event, none holding the value and none credential-shaped; `bindings.secrets` is empty, so only names could appear. A scratch copy (`plantedCopy` :239, under the test's temp root) with the value in its plan artifact, the `compose.plan.bound` plan-digest field and that event's body is found 1/1/1 | `compose.toPlan` `credential_value` (P7) |
   | HOST-05g | start | definition layer `secret.use{name: HOST_KEY}` with no destination: `ledger.run.refused` (kernel, `definition_invalid`, `policy`) after `ledger.run.created`, `compose.plan.bound` and `kernel.strategy.bound`; no `ledger.run.started` precedes it, and no model call, effect, sandbox or egress record follows | `publicCheck` `scope_invalid` ("the member destination is missing") |
   | HOST-05j, first | scope | never started (decision 4) | `egress.compileBindings` `unenforceable_bound` at `["grants", 0, "destination"]` |
   | HOST-05j, second | check | `ROUTED`'s HTTP rule (`https://lv05.invalid`, GET) passes `checkPolicy`, and with the placement reaching `lv05.invalid:443` by tunnel only it reads one issue; the same rule reached by route reads none | `egress.checkEnforceability` `unenforceable_bound` |
   | REQ-SEC-416, destination grant | start | T102d's network-grant step (`STEPS`' `REQ-POS-811/network-grant`) on the landed fixture backend (`brokerHop: "none"`): `ledger.run.refused` (sandbox, `enforcement_unavailable`, `infrastructure`), nothing run (`refusedCell`) | `publicCheck` over that backend's record, `unenforceable_bound` |
   | REQ-SEC-416, all-or-nothing preset | scope | `registry-readonly@1` against `BROKER_ENFORCEMENT` with the setter that record implies (`all-or-nothing`): one issue | `egress.checkEnforceability` `unenforceable_bound` |
   | REQ-SEC-409, bound secret | start | the test command's environment (`Lv01Request.verification`, P10) holds `LV05_ALLOWED` = the bound secret's value: the exec refused `secret_in_environment` before any spawn, the run ending `ledger.run.failed`; none of its 42 records holds the value, and 3 hold the key's name (the scan's control) | the spawn guard's typed code (`environment.ts:48–56`, :136) |
   | REQ-SEC-409, credential pattern | start | the same with a credential-shaped value: `credential_pattern_in_environment`, same scan | as above |
   | REQ-SEC-409, `process-env` | not-run | the reason in the cell: verify's test command sets `exposures: []` (`test-command.ts:296`), so P10's input cannot present the grant, and a `process-env` grant is refused at the broker's compile after the header (the stall path of the 2026-12-22T16:58:29Z line) | `egress.compileBindings` `feature_unavailable` |
   | Plaintext upstream | check | a sealed preset's `http://lv05.invalid` route, `loopback-plain`, credential slot `x-api-key`; its loopback form (`http://127.0.0.1:9`) admitted | `egress.checkPolicy` `policy_invalid` at `["routes", 0, "upstream", "tls"]` |
   | REQ-DX-332, install summary | check | decision 5 | `code-host-readonly` `refused feature_unavailable` |

   REQ-KRN-213 is an exit row (`EXIT_ROWS`): HOST-05f never passes it, and no cell's rows hold an exit row. REQ-SEC-403 is HOST-05g's row. REQ-SEC-442 and REQ-SEC-416's HTTP-rule clause are HOST-05j's second's. REQ-SEC-416 is the destination grant's. REQ-SEC-409 is its two started arms'. REQ-SEC-407's plaintext clause is the plaintext step's, and REQ-DX-332 is the install summary's. The rows and the table are T104f's.
4. **Q7's form, as P9 read it** (ruling 1 for T104d, point 5). P9 read the stall: the binding refused `secret_unbound` at the model placement's broker after the header, the run's own `runs/cancel` refused `instruction_not_bound`, and a reopened engine appended nothing. So HOST-05j's first attempt is never started, here or in T104h. Its cell is a scope record: `egress.compileBindings` over `HOST_KEY` bound by header to `lv05.invalid:443`, with the placement's policy (`TUNNEL`, a sealed preset that reaches the destination by tunnel only), reads `unenforceable_bound` ("the placement reaches this destination only by tunnel, where the broker cannot inject"). `SCOPE_05J` cites P9's case (`test/lv05-prechecks.test.ts:262`), never re-run or copied, and D-T104d-1. REQ-SEC-407's tunnel-only clause is in the cell's `unclaimed` and is not claimed at GATE-LIVE-0. The contract's `runs/cancel` end does not apply. AC2's first mutant is a `runs/start` made for the step: the step's start count then reads 1, and the case fails. That mutant's start uses HOST-05g's admission-refused layers, so the tunnel-only binding is never started even under the mutant, and no run stalls.
5. **The install-summary cell** (`install332` :590). `installSummary` reads the job's runs through the HOST composition's session over the job's store, with `code-host-readonly` and `TUNNEL` asked, and `installLines` renders it. The issue check is `install-summary.test.ts`' local `installIssues` form, re-written as `installIssues` (:565) and not imported from a test file. It checks that each run's probes are as many as its `sandbox.probe.recorded`, that a refusal is shown only if it is recorded, that a `direct` credential mode is named by the operator layer, and that no tunnel is read-only. At fixture the run shows `credential brokered` with 2 probes and 1 egress row. The model-provider preset's route `methods POST/GET enforced`, `code-host-readonly` reads `refused feature_unavailable`, and the tunnel preset reads `tunnel lv05.invalid:443, methods none not enforced`. AC4's mutant reads the credential from the configuration (`direct`, `HOST_KEY`), and the check then answers `direct unnamed`. The hosted-writes clause is a later slice.
6. **No new refusal code, no package change:** every step reads a code its package already answers. `HOST_KEY`'s grant, the hop and landed backends and `publicCheck` are T102d's. The no-start checks go through `egress`' and `compose`' public entries.

## Consequences

- T104h runs these steps live per job. HOST-05j's first attempt stays a scope record there. REQ-SEC-416's preset clause stays a scope reading beside the 2026-12-16 preset line (owner REC.2), and REQ-KRN-213 stays T104f's exit-row reading.
- T104f reads the rows and the table from these cells, and T104g's `collectLv05` orders the per-job entries.
- D-T104d-1 opens for REC.2: the admission check whose absence P9 read (the P9 fix, about 150 raw) is not ruled in at GATE-LIVE-0.
- **Recorded differences from the contract:**
  - HOST-05j's first attempt has no `runs/cancel` end, because it is never started (decision 4);
  - HOST-05g's public code is `scope_invalid`, beside the run's `definition_invalid` record (decision 3);
  - the `process-env` arm is `not-run` with its reason (decision 3).
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **Starting HOST-05j's first attempt and ending it by `runs/cancel`:** not taken (ruling 1 for T104d, point 5). P9 read the cancel refused and a reopened engine appending nothing.
- **Reading HOST-05j's first attempt through `publicCheck`'s authority admission:** not taken. Authority's admission does not refuse the tunnel-only binding (the gap D-T104d-1 names), so the typed issue comes from `egress.compileBindings`, a public entry with no start.
- **Starting a preset over the landed fixture backend for REQ-SEC-416's preset clause:** not taken (a stop clause). Authority admits it and the placement's sandbox refuses it after the header (the 2026-12-16 line).
- **Running the `process-env` arm through a run's grants:** not taken. That grant is refused after the header, the stall path.
- **Importing `installIssues` from `install-summary.test.ts`:** not taken. That file is never imported, and the contract re-writes its form.

## Revisit trigger

- An `sdk` admission check refuses the tunnel-only binding `unenforceable_bound` before the header (REC.2's D-T104d-1). HOST-05j's first attempt is then started and scored.
- `authority`'s network check reads presets on an all-or-nothing backend (the 2026-12-16 line), or verify's test command takes exposures.
- T102d's HOST form, `hostRun`'s placement, the install summary's rows or the stored plan artifact's form changes.
