# ADR-371: The reference agent's composed world, its parking form, and the retry's head (REQ-DX-302)

- **Status:** Accepted
- **Date:** 2026-12-10
- **Ticket:** T95a.1
- **Requirement ids:** REQ-DX-302 (spec :4099; Appendix A :5272), its C0 slice, stamped whole at this ticket. Its declarations landed at T95a (ADR-370); resume and unpark run here over a parked composed run in INJ-02i's order. Its LV-02 leg is D-T95a.1-1.
- **Spec:** §12.1's REQ-DX-302 (U2:724); U2 §3.3 (:183–204), §3.5's state diagram (:229–247) and the retry rule (:334); Amendment 1's INJ-02i (`leg-amendments-r1.csv` line 19). Amends ADR-370 decision 6 (the dispatch's resume and unpark). Cites, never amends: ADR-161 (the Resumer's progress facts, count, park and unpark), ADR-261 (`runs/resume` and `runs/unpark`), ADR-307 (the composed run's resume and takeover), ADR-311 (the composed engine's handlers, the one live run, a crash-loop park answered `success`), ADR-339 (the parked cancel behind `runs/cancel`), ADR-367 and ADR-369 (the package and its two peers).
- **Consumers:**
  - T95b: the composed world, for its fixture runs and its diff view's recorded effects; the fixture backend, whose probe a test sets for the install summary;
  - T95c: the same backend's probe, for its preflight;
  - T96: a resumable run, resumed through T95a's declared operation, and the retry's head (decision 6);
  - T103 and T121: INJ-02i's resume and unpark through the CLI (D-T95a.1-1);
  - REC.2: decision 9.

## Context

T95a's worker stopped at its checkpoint before building a composed world. The coordinator's ruling 1 for T95a (`docs/planning/work/_coordinator/2026-12-09-T95a-ruling-1.txt`, SHA256 6e8b29e218b9ec6935df6c614c2b0232ccbd7799c1e677c993217455e777382c) closed T95a as built and moved here the composed world, and the resume and unpark flows run over it (T95a's AC3).

Until now no reference-agent test drove a run: T95's `bindings` refuse every model request and throw on every launch. So nothing showed resume and unpark through the reference agent over a run the Resumer had parked. The parking form was unprototyped, and was a stop rule: a graceful drain while a model request is held writes `ledger.step.closed` and `ledger.turn.closed`, both progress facts, so that drain never parks a run.

T95a's runner reads the run's head from `runs/get` on each call, and the engine matches a retry on the whole request commitment, `expectedHead` included (`kernel/src/engine.ts:387–388`, `:210–227`). A later repeat of an unpark through that runner names the head its own records moved, so it is refused `operation_conflict` and is never `replayed: true`.

## Decision

1. **The composed world** (`packages/reference-agent/test/composed-world.ts`) is T95's real composition (`reference`, captured by T95a's `captured`) over T95's `world`, with three bindings of the test's own:
   - **the scripted model transport** as `fetch`: it answers the model route's requests from the test's script (`model.replayExchanges` behind the route base's rewrite; `answer(text)` builds a text answer), and holds the next request when the test arms it, until the test releases it or the request is aborted, as a fetch is;
   - **the `run` binding:** each launch's `LiveRunInputs`. The request has the kernel limits, the placement over the world's workspace, the admission facts with the launch's principal, and a verified task: the coding definition's plan carries a validator, so `buildRun` refuses a request without verify's test command, `config_invalid` at `["fillers","validator"]`. The task's test command is never run in these flows. The seams are stand-ins with a fake tariff and the model's capability record, and the fixture backend is the run's `sandbox`;
   - **the user policy:** a `secret.use` grant of the imported fake key `FIXTURE_PROVIDER_KEY` at `api.anthropic.com:443`, as a header, with `importedSecrets` naming it in the reference config. Every start takes an imported secret out of the host's environment (`takeImportedSecrets`), so each restart sets it again, as a new process is given it. Without that, a restart's resume is refused `secret_unavailable` before its takeover.

   The run starts through the Session's `runs/start` by the stored definition's tag, `coding`, so its plan binding names the definition the engine's resume reads.

   `test/support.ts`'s `started` and `test/flow-support.ts`'s `captured` take an optional config, for `importedSecrets`. Records are read back through the owner's Session (`runs/events`); the test appends no record.
2. **The fake exec and probe: the `testkit` dev edge,** with the lockfile rule. `reference-agent`'s `devDependencies` gain `@heniochos/testkit` (`workspace:*`), the dev edge T8's `edgeRules` admits (`tooling/graph/isolation.mjs:91–92`).
   - **The lockfile:** `pnpm install --offline` moved `pnpm-lock.yaml` by the one importer entry (`version: link:../testkit`, 3 lines). The locked `packages` key set is unchanged: 179 keys before and after, identical.
   - **`lock-times.json`:** only its `lockfileSha256` is refreshed, to the new file's hash, as T95's precedent did. The recorder reads the network, so it is not run.
   - **The fixture backend** is `sdk`'s `sandbox.createSandbox` over a provider whose probe and exec are `testkit`'s `createFakeProbe({ level: "full" })` and `createFakeExec`. The custody targets are probed `unreachable`, the platform is darwin, and `sandboxMacos.spawnGuard` is over the run's fingerprints. It runs no process. Its compute fence answers `unproven`, and waits first at a hold point the test may arm.
   - **The alternative form** (a hand-built exec and probe over `sdk`'s `sandbox` export) was not needed.
3. **The parking form: (a), INJ-02i's restart form, held in the fixture backend's compute fence.** `parkedRun` proceeds in this order:
   - **The first stop:** start the run, hold its first model request at the transport, and drain the engine (`close(deadline)`). That stop writes progress facts, so it is the run's first stop, never one of the five.
   - **Restarts one to four:** each arms the fence hold, then starts the reference engine again over the same world, whose store persists under its home. Its start-up sweep resumes the run through the `run` binding. The effect gate's recovery calls the run sandbox's `fence.stop` after the takeover's `ledger.run.resumed` and before the crash-loop guard, since each takeover names a previous holder. The test then drains the engine while the resume waits there. The drain enters `draining` and calls the host-shutdown stop on each driven run in one synchronous step, so once the composition's state has left `ready` the stop is on the run. Only then is the fence released, and the run suspends before any step opens, writing only `ledger.run.suspended`.
   - **The fifth restart** holds nothing, and its guard reads five `ledger.run.resumed` records since the last progress fact and appends `ledger.run.parked`.
   - **The sixth start:** the engine whose takeover parked the run is drained once the park is recorded. A parked exit appends nothing; its handle holds the one live run's slot until it exits, and no Session read shows that. A sixth start, whose sweep skips the parked run, serves the cases.

   Only the engine's own sweep takes the run over. The test builds no Resumer, gate, kernel or engine, and imports no `sdk` internal and no part; `testkit`'s fakes are the one exception. Form (b) was not tried.

   **The evidence** (`test/resume.test.ts`'s first case, re-run at every development run and in the gate):
   - each of the five stops' drains reports `completed: true, suspended: 1`;
   - after the first `ledger.run.suspended` there are five `ledger.run.resumed`, no progress fact (`ledger.step.closed`, `ledger.turn.closed`, `ledger.input.received`, `effects.effect.settled`), and the tail `ledger.run.resumed`, `ledger.run.parked`;
   - no `ledger.run.failed`.
4. **Resume and unpark over the world, T95a's AC3 word for word,** in `test/resume.test.ts`, in INJ-02i's order:
   - **An unpark by an observe-only principal** is refused before mutation, appending nothing. The principal is the owner's auth session opened with the ceiling `["run.observe"]` and its engine connection. The flow answers `engine/forbidden`, and the Session's own call answers it with `class: "refused-before-mutation"`: the router refuses before dispatch.
   - **A resume of the parked run** answers the Resumer's `parked`, with nothing appended. The mutant (a resume flow that unparks on `parked`), over its own parked world, appends `ledger.run.unparked` and fails the case.
   - **The unpark through the reference agent** answers `success`, with exactly one `ledger.run.unparked` carrying `op-unpark`. The run continues to its next model request, held at the transport. The repeat with the first head is `replayed: true`. The fresh-`operationId` mutant's repeat is not, and appends nothing.
   - **The cancel** goes through the Session's `runs/cancel` directly, since the close, cancel and detach entry is T110's and registers no operation at C0. It lands on the driven run while its request is held, and the run ends `ledger.run.cancelled`: a record after the unpark's and distinct from it, which stays the one `ledger.run.unparked`. No `ledger.run.failed` is written.
   - **A resume of the closed run** answers `closed`, with its records unchanged. It is made over a restart, since the cancelled run's handle also holds the slot until it exits.
5. **The fork refusal over a real run.** While the unparked run is driven, a fork through the reference agent is refused `engine/feature_unavailable` before any call. The recording Session's trace is empty, `runs/list` names the one run, and the run's records are unchanged. T95a's fallback mutant fails the check: its trace is `["runs/start"]`, a start the one-live-run rule refuses, so it appends nothing.
6. **ADR-370 decision 6, amended: the retry's head.**
   - `FlowRequests`' resume and unpark take an optional `expectedHead`, sent in place of the `runs/get` read. Absent, the runner reads the head as before. So a caller that retries names the first attempt's head on both attempts, and the engine answers the repeat `replayed: true`. U2 retries an uncertain mutation only with its original operation id (U2:334), so the retry resends the original request.
   - A repeat that names no head reads the moved head and is answered `refused-before-mutation`, `operation_conflict`, appending nothing. Its record count is taken while the run's next model request is held at the transport.
   - **The mutant** (a runner that ignores a given `expectedHead` and reads `runs/get`) fails AC1's repeat. It is shown in the case as a request without the head, and as a source mutant of `resumeOf`, which fails at the repeat's `replayed`.
7. **The scripted transport's answer** has its own case: a run's first model call ends `model.call.completed` on the script's answer. With an empty script it ends `model.call.failed`, and the case fails.
8. **Versions and the boundary.**
   - `reference-agent` moves from 0.2.0 to 0.3.0: `pnpm semver` sizes the changed `FlowRequests` signature major, and in 0.x the minor is the breaking position. No other package moves.
   - The manifest keeps its two peers and their dev links (ADR-369), and adds the one `testkit` dev edge (decision 2).
   - No `src` module is added, so T95's scan and its pins are unchanged.
   - The composition census is unchanged: `reference-agent` stays pending at krn-224, with no `test/census.ts`.
9. **For REC.2.** No row is opened. The readings:
   - **The live run's slot is invisible.** A run's slot is freed only at its handle's exit, after its park or terminal record, and no Session read shows when. A resume sent at once after a park or a cancel may be refused `run_limit_reached`, and a client retries it.
   - **Each start takes the imported secrets.** A restart is given them again by its host, as a new process is.

## Consequences

- A later reference-agent test drives a real run through the Session over the composed world: a scripted answer, a held request, a held resume, and the restarts over one store.
- A retry through the reference agent is the same operation only if it resends its first attempt's head. T96's CLI keeps the head of an uncertain mutation for its retry.
- Each restart is a real composition with its sidecar child: the parked world takes six starts, so each case built on it costs seconds, and more under load.
- The fixture backend fences nothing: its `unproven` is the fixture's answer, never a claim about a real backend.

## Alternatives considered

- **Form (b), five `resumeComposedRun` takeovers.** Not needed, since (a) parked the run. By the contract's reading it also has two blocks: a first stop the restarted engine's sweep does not undo, and a takeover meeting the sweep's own held lease (`ledger/src/ledger.ts:1576–1589`).
- **Holding the next model request on each restart.** Rejected: a drain while a request is held closes the step and the turn, both progress facts (T95a's plan check, item 5), so the run never parks.
- **Holding the placement's `create` or `resume`, or the probe.** Rejected, by the contract's reading: a placement opens at a step's first command (`sandbox/src/sandbox.ts:369–414`), and the probe runs at admission or before the takeover.
- **A hand-built exec and probe over `sdk`'s `sandbox` export.** Rejected for size: `testkit`'s fakes are the ones `sdk`'s own fixture uses, behind a dev edge the graph gate admits, with the lockfile moved by one link only.
- **Waiting for the parked or cancelled run's slot by polling a resume.** Rejected: each attempt is a mutation call of its own. A restart is the slot's deterministic release, and INJ-02i's own boundary.
- **Reading the head in the runner on a retry with a stored first answer.** Rejected: the runner keeps no state between calls, and the caller owns the operation's identity, as it owns its `operationId`.

## Revisit trigger

Reopen this decision when:
- the composed engine exposes a run's slot or handle state through the Session;
- the Resumer's count, its progress facts or the effect gate's fence order change;
- `testkit`'s fakes or `sdk`'s `sandbox` export change shape;
- a C1 or C2 slice adds `runs/fork`, idle activation or a wire binding for resume and unpark;
- REC.2 rules on decision 9.
