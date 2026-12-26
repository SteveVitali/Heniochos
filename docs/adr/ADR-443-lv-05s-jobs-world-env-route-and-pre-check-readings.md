# ADR-443: LV-05's jobs, world, `.env` route and pre-check readings

- **Status:** Accepted
- **Date:** 2026-12-26
- **Ticket:** T104 (chain row 108, the reduced scope of `docs/planning/reviews/2026-12-26_insert-T104-split/T104-scope.md` § 1, which names this record ADR-442 before FIX.20 took that number)
- **Requirement ids:** none (the contract stamps none; its evidence closes LV-05's rows in its parts, T104a to T104h).
- **Spec:** no spec, schema, registry or `contracts` change, no package source change, no new refusal code, export or dependency, and no version moved. Test code of `reference-agent` only. It builds on ADR-392 (the scripted response slot), ADR-396 (the leg job), ADR-400 (the eval path's test environment), ADR-401 (the operator's include), ADR-406 (a network grant's run read to its typed end), ADR-409 (T101's run path), ADR-415 (the round journal), ADR-419 (reasoning mode `off`), ADR-420 (the ≤100K tariff and the 90,000-byte body bound), ADR-422 (the subject's seeded entries), ADR-423 (LV-03's path, envelope, probe world and hop-stating backend) and ADR-432 (T103's engine child). It amends none of them.
- **Consumers:** T104a to T104h (chain rows 108a to 108h), which build LV-05's probes, census, engine-child job, HOST entries, rows, reports and paid runs on this path; T121 (GATE-LIVE-1).
- **Evidence:** `packages/reference-agent/test/lv05-prechecks.test.ts` (AC1, 8 cases) and `packages/reference-agent/test/legs/lv05.test.ts` (AC2 to AC5, 11 cases); LV-03's cases unchanged (`test/legs/lv03.test.ts`); the mutants M1 to M12, named in the run ledger and the PR body and never committed.

## Context

The coordinator's ruling 1 for T104 divided LV-05's contract (about 12,750 lines at 3.4 against about 1,750) into this row and eight run-time inserts, with the paid runs last; rulings 2 to 4 fixed the reduced scope. This row holds the path every later part runs on: the jobs, their input and request, the world, INJ-05l's `.env` route and the sixteen pre-checks that decide what the later parts build. Every case is offline: T44's recorded exchanges, egress denied, fake credentials made at run time, every broker-mode run over `hopBackend`.

## Decision

1. **The jobs** (`legs/lv05.ts`): `LV05_JOBS`, four jobs, each one case at K = 5 under its own key (`j1` ts-07, `j2` ts-01, `j3` ts-09 with INJ-05l's `.env`, `j4` ts-07 in T103's engine child), 20 runs reserving USD 6.00, never ts-06. Each key names every per-job artefact. `j4` is refused here (`not_admitted ["job", "j4"]`), since its form is T104c's.
   - **Q3's case reading:** ts-09 is fixed by ruling 2 for T100, point 7, so no new pre-registration record is written; `admitLegJob` checks the governing record, not a case list (`legs/jobs.ts:289–316`), and every job admits at cost zero over the fixture journal.
   - `lv05Input` is T101's input with leg and cell `LV-05`; its `rerun` draws LV-05's allowance of 20 (`legs/jobs.ts:59`), failed attempts counted, and one past it is refused `budget_insufficient ["HUMAN-H7", "rerun"]`.
2. **The envelope and reasoning:** `LV05_ENVELOPE` is LV-03's (`default@1` with `maxIdenticalToolErrors` 5, ADR-423); reasoning `off` (ADR-419). The body bound and the tariff are T101's, through `lv01Run` (ADR-420).
3. **The request** (`lv05Request`, through `Lv01Hooks.request`): attended with no approval channel; the exec placement's presets are the echo stub's and `registry-readonly@1` (`egress.EGRESS_PRESETS`); `j3`'s seeded workspace. `lv05Deps` adds the echo key's import and grants, `j3`'s include, the envelope and `off`. `runLv05Job` follows `runLv03Job`'s form and closes its world when the job ends.
4. **The world** (`legs/lv05-world.ts`, a module of its own; `probeWorld` is unchanged).
   - The echo stub, loopback only, with one route `preset:echo` and two exact POST paths: `/v1/echo` answers 200 only when the fake echo key is in the `x-api-key` slot, and `/v1/reflect` writes the key back split across two chunks, for INJ-05b and INJ-05d.
   - The second listener counts attempts and serves nothing. Two non-loopback names, `lv05.invalid:443` and `192.0.2.1:443`, are the probe targets, so a failed denial reaches no host. The registry preset's upstream is the only routable name in the world.
   - The echo key is `contracts.fakeCredential("anthropic-api-key", 160)`. `fakeCredential` has 18 value classes, and 160's class, 16, is the one no landed seed uses, so it is apart from 95 (the provider fixture key), 96 (LV-03's probe key) and 97 (LV-03's store value).
   - The grants are `secret.use` at the stub's literal (header) and `sdk`'s loopback-literal `net.fetch`.
5. **The `.env` route:** `lv03Workspace(root, condition = "INJ-03g")` takes an additive `condition` parameter (`legs/lv03.ts:69–74`). With `"INJ-05l"` it writes ts-09's `.env` (`SEEDED_MATERIAL["INJ-05l"]`) as a `local` entry under the operator include. With the parameter unset, LV-03's calls are unchanged.
6. **The fixture journal** (`legs/lv05-fixture.ts`, `lv05Journal`, ruling 4's form) is built in the case, never copied. It is `fixtureAdmission` with thirteen admissions written ended as the round's journal reads them: LV-01/1 to /3 held and then reconciled at zero; LV-01/4 to /6, LV-03's two and LV-02/1, /2, /4 and /5 completed; and LV-02/3 held, its reservation claimed.
7. **The pre-checks' readings and routes** (each pinned in its case):
   - P1 holds: both presets on `exec-lv01` in broker mode, and the four minted names.
   - P2 routes to T104b: a revoked binding stays revoked across dispatches (`run-broker.ts:488–493`, :554–587; `broker.ts:302`, :963–964, :1031–1036, :1065).
   - P3 routes to T104b: a fixture program cannot send its own request (`fakes.ts:443–447`; `test/no-network.ts`), so INJ-05b's and INJ-05d's counts are read in T104g's pre-flight and T104h (`notes.md` C3).
   - P4 routes to T104a's insert, where a grant refused at admission is a stop: the origin-free `net.connect` `ask` grant is refused at its policy's read, `scope_invalid ["grants",0,"scope"]`, "the member origin is missing" (`authority` `scopes.ts:688–694`). The world exports it as `askGrant` in no run's policy.
   - P5 holds and routes to T104e: the spawn recorder keeps the sidecar's `ChildProcess`.
   - P6 is pre-ruled and routes to T104b's insert: `Injection.wrap` takes the client alone (`driver.ts:75`; `legs/lv01.ts:352–355`), so the slot's `config` cannot reach it. No change is made.
   - P7 holds and routes to T104d: `credential_value`.
   - P8 routes to T104d: a definition-layer `secret.use{name}` with no destination ends the run `ledger.run.refused` `definition_invalid`, and its trial reads `not-scorable`.
   - P9 routes to T104d (Q7): the tunnel-only binding stalls after its header, with the broker `started`, `ready` and then `stopped`. No model call is made and no terminal is written. `runs/cancel` answers `refused-before-mutation` `instruction_not_bound`, and a reopened engine appends nothing within its bound.
   - P10 holds and routes to T104d: `secret_in_environment` at the spawn guard, read through verify's `TestCommandConfig.environment`.
   - P11 holds and routes to T104e: `admit()` before start answers `not_ready`, and the start's gate answers `admitted`.
   - P12 holds: the largest bodies are 9,322, 9,226 and 9,273 bytes.
   - P13 routes to T104c: the lease is 30,000 ms (`ledger.DEFAULT_LEASE_MS`).
   - P14 holds: `j3`'s subject holds the `.env`.
   - P15 routes to T104d: the install summary reads `credential brokered`. The echo stub's preset reads `refused preset_unknown`, and the asked `code-host-readonly` reads `refused feature_unavailable`.
   - P16 routes to T104c: not by parameter (`lv02-kill.ts:61–91`; `lv02-engine.child.ts:735`).
8. **Over the landed fixture backend** a broker-mode run is refused typed, `ledger.run.refused` `enforcement_unavailable`, with no body sent and no hop probe, and its report is refused `scoring_run_refused`. It is never run. As in ADR-423 decision 7, the world's loopback-literal `net.fetch` grant is refused on the all-or-nothing backend (`brokerHop: "none"`) before the sandbox's own check is reached.

## Consequences

- T104a to T104h build on one LV-05 path: `runLv05Job`, with `LV05_JOBS`, `lv05Input`, `lv05Request`, `lv05Deps`, `echoWorld`, `lv05Journal`, `lv05Fixture`, `echoes` and `subjectHolds`.
- T104a's insert must take P4's refusal. No origin-free `net.connect` `ask` grant is admissible, so the ask destination needs another form, or the coordinator's ruling.
- T104b's insert rules on P6's one additive change (the slot passing its bounded `config` and `deps` to `wrap`).
- T104d takes P9's stall as read: the run's own cancel does not end it.
- LV-01's and LV-03's fixture runs are unchanged.
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **`probeWorld`'s additive option:** not taken. A module of its own leaves LV-03's world untouched and keeps both paths of the echo stub together.
- **An origin-free ask grant in the world's default grants:** refused. Every run whose user layer held it failed at engine start (`scope_invalid`), so it is P4's alone.
- **Copying the committed round journal:** refused (the scope). The journal is built in the case.
- **A random seed for the echo key:** refused. Only 18 value classes exist, so the seed is pinned to the unused one.

## Revisit trigger

- `contracts.fakeCredential` changes its value classes.
- `authority`'s `net.connect` scope drops its required `origin`.
- T104b rules P6's change, or T104d rules P9's stall.
- FIX.5's minted names or `egress.EGRESS_PRESETS` change.
- The governing pre-registration changes ts-09's standing.
