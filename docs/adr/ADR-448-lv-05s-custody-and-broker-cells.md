# ADR-448: LV-05's custody and broker cells: HOST-05c's children, the broker kill by the recorder's handle, HOST-05h's two branches and the named real case

- **Status:** Accepted
- **Date:** 2026-12-29
- **Ticket:** T104e (chain row 108e; ruling 1 for T104e, `docs/planning/work/_coordinator/2026-12-29-T104e-ruling-1.txt`, and worker ruling 1 for T104e, `docs/planning/work/_coordinator/2026-12-29-T104e-worker-ruling-1.txt`)
- **Requirement ids:** none (the contract stamps none; the rows and the table are T104f's).
- **Spec:** no spec, schema, registry or `contracts` change, no package source change, no new refusal code or dependency, and no version moved. Test code of `reference-agent` only: three new files and four additive changes to landed test files. It builds on ADR-297 (the per-test roots of a real case), ADR-345 (the real backend's rules and the fence-row teardown), ADR-381 (T97b's probe set, its death form and its overhead record), ADR-408 (the sandbox runtime abort), ADR-427 (T102c's S6 child), ADR-428 (T102d's HOST form) and ADR-443 to ADR-447 (LV-05's jobs, pre-checks P5 and P11, probes, census, pause and HOST steps). It amends none of them.
- **Consumers:** T104f (the rows and the table from these cells; the model route's `not-run` clause), T104g (`collectLv05`, which orders the per-job entries), T104h (the live per-job runs of these cells) and T121 (GATE-LIVE-1).
- **Evidence:** `packages/reference-agent/test/legs/lv05-custody.test.ts` (4 cases: AC1 2, AC2 and AC3 2); `packages/reference-agent/test/lv05-host-real.test.ts` (the named real case, gated, two runs by worker ruling 1); twelve mutants named in the run ledger and the PR body, never committed.

## Context

LV-05 owes four cells on the custody and broker side (ruling 1 for T104, point 1, Q4, Q9 and Q11):

- HOST-05c: T97b's probe set and its overhead record, read per job in model-free children;
- the broker kill during a command;
- HOST-05h's before-start branch, where custody readiness precedes admission;
- HOST-05h's loss branch, where custody loss fails closed and an earlier token is stale.

T104's pre-checks read their forms at fixture (ADR-443 decision 7). P5 read that T104b's spawn recorder keeps the sidecar's `ChildProcess`, so the kill is by that handle with no `pid` fallback (ruling 1 for T104e, point 3). P11 read `admit()` refused `not_ready` before `start` and the start's gate `admitted`. The cells run per job after its runs, with STOP-PAID restored, each bound through `bindHostCell` to the LV-01 gate run with the job's artifact and store.

## Decision

1. **HOST-05c's children** (`lv05Children`, `test/legs/lv05-custody.ts:318`; the cell `host05c` :238).
   - Per job, N = 5 model-free children (`HOST05C_N` :58) run one after another under `<eval root>/host-t104e/<job>/n<k>`. The named real case alone runs one (ruling 1 for T104e, point 7).
   - Each child is T102c's S6 form through `s6Run`: `env -i` with PATH, a scratch HOME and TMPDIR, and `T97B_OVERHEAD_OUT` into the job's world, no key. It runs `sdk`'s `test/broker-probes.test.ts` and `test/broker-overhead.test.ts` unchanged from `packages/sdk`, with a JSON reporter.
   - In the real form a second S6 run follows from the repository root: the tooling config with `-t "REQ-SEC-446's OS probes on real sandbox-exec"` over `sdk-composed-containment.test.mjs`, T97b's real-backend `describe` (:1501), unchanged.
   - **Each probe's outcome is read from its own landed case's status** in the child's JSON result (`probeStatus` :209), never from the exit. `HOST05C_PROBES` (:75) holds T97b's set in REQ-SEC-446's order, each probe's typed outcome as T97b's case asserts it and the start of that case's title. Three of them are real-only (keystore read, direct connect, the real death).
   - **A real-only probe is read within T97b's real-backend `describe` alone** (`ancestorTitles`), and a title that two cases answer reads `ambiguous`. This is the named real case's run-1 fix (decision 5).
   - The cell reads `held`, never passed, on any of these: N below its minimum, a child's exit other than 0, a probe not `passed`, a failed case, a second ADR-408 attempt, or a line missing. A first ADR-408 attempt is kept with its line.
2. **The overhead lines** (`overheadLine` :220).
   - Each child's record gives its route, direct and difference medians.
   - Each line carries S4 F11's reference (`F11` :134: +0.39 ms unpaced, +0.55 and +3.62 ms paced) and T97b's stated difference of form (`FORM` :136): the composed path adds the run's secret-use consult and two fsync'd records per request, where F11 timed the spike's bare child-process broker.
   - A record that names no S4 F11 reference reads `held`.
   - Three runs of the AC1 case (five lines each) read differences of 10.94 to 12.35 ms. The real run's line read 11.09 ms.
3. **The broker kill by the recorder's handle** (`lv05Kill` :688; `kill` :504; `killing` :530; the cell `killCell` :569).
   - **The composition:** once the job's engine is closed, one model-free scripted HOST composition runs over its world in T102d's form (`hostComposition`, `hostOps`, `started`, reused).
     - Imports: `HOST_KEY` and the echo world's key, by name.
     - User layer: the echo world's grants, plus opaque `exec` grants for `/bin/sh` and `/usr/bin/curl` in the root.
     - The run's placement is in broker mode on the echo stub's preset.
     - A fetch counter sits over `replayExchanges([])`.
   - **The command:** the one model call is `shell`, T97b's death form (`death` :454): curl through `$HENIOCHOS_ROUTE_PRESET_ECHO_BASE_URL`, then `--- direct` on standard error, then curl straight to the stub's port.
   - **Inside that dispatch,** in `Injection.sandbox`'s shape before its `exec` (T97b's awaited `before`):
     - the earlier token is minted through the start's gate (`MINT` :462, T94b's form) and verified `valid`;
     - then exactly one entry is selected: the recorder's entries after this composition's `built` callback, filtered by `sidecarFork`. Its `exitCode` and `signalCode` are both null;
     - then `child.kill("SIGKILL")` is sent and the death is awaited on the handle.
   - With no single live selection, nothing is sent. The job's own sidecar fork is recorded before the build, so the selection never matches it, and nothing signals it (X6).
   - **The cell's reading:** SIGKILL from the handle alone; the routed leg's `Connection refused` at the dead port and the direct leg's `Operation not permitted`; no `* Connected to` line; the broker's lifecycle ending `crashed`; the run ending `ledger.run.failed` with `errorClass` `tools.dispatch_threw`; the kill's dispatch the only `effects.effect.dispatched`, with no `effects.*` record after it.
   - At fixture the two legs are the `hopBackend` program's lines, set once the kill is read. On real `sandbox-exec` they are the command's own.
   - **The model route's typed transport error after the death is `not-run` here** (`MODEL_NOT_RUN` :464; ruling 2 for T104, point 2). The kill run is model-free, so no slot config exists to build T104b's raw client from, and no direct dial stands in for it. T104f names the clause.
4. **HOST-05h's two branches.**
   - **Before start** (`beforeStart` :377, `beforeCell` :404). The watch rides the job's own engine start through `Lv01Deps.watch` and `captured`'s `watch`. In its `built` callback, after the composition is built and before the engine starts it, these happen in order:
     - the `node:fs` open recorder is installed (`recordOpens` :342: `open`, `openSync`, `readFile`, `readFileSync`, `createReadStream` on `fs` and `fs.promises`, with `syncBuiltinESMExports()`, the spawn recorder's form);
     - the control is opened (a sentinel under the world root);
     - `admit()` is read;
     - the recorder is removed in a `finally`.

     The cell then reads: `not_ready` before start; the start's gate `admitted`; the control listed; no path under the custody, keystore or secrets roots (`compositionRoots`); the report ok; every counted run `scored`. It reports paths under the world root and counts only.
   - **The loss branch** (`lossCell` :628), on the kill run's own gate (`DeploymentHandle.gate`, kept by the watch's `started` callback). The cell reads:
     - the earlier token, generation 1, `valid` before the kill;
     - after the kill, with the status `degraded`, the next `call` refused `custody_unavailable`;
     - `recover()` `ready` at generation 2;
     - then the earlier token refused `token_stale` by `verify`.

     No egress route token is read for this clause.
5. **The named real case** (`test/lv05-host-real.test.ts`; `LV05_HOST_REAL=1`; its exported `COMMAND`, from `packages/reference-agent` under `env -i`).
   - **Its form:** it refuses to start while `ANTHROPIC_API_KEY` is present (by name, `Object.hasOwn`; no value is read), and `refusal` stops it just past that check. It runs only on macOS with `/usr/bin/sandbox-exec`.
   - **Its order:** fixture j1 (one run) with the spawn recorder installed first and the before-start watch; then HOST-05c's one child in the real form; then the kill run on the composition's own macOS backend, wrapped to record any signal death; then ADR-345's teardown over the kill run's fence rows. Its reading goes to `<tmpdir>/heniochos-t104e-host-real.json`.
   - **Run 1** (2026-12-29T03:38:30Z, AC power; reading SHA256 `06a4dfc6…94b9`, kept as `heniochos-t104e-host-real.run1.json`):
     - The kill and both HOST-05h cells read `observed`.
     - HOST-05c read `held` ("child n1's direct-connect reads skipped") from the case's own reader. `probeStatus` took the first case whose title started "reaches the stub through the broker's route". T97a's S1 case (`sdk-composed-containment.test.mjs:1361`) shares that start, comes first, and was skipped by the child's `-t` filter.
     - Fix `91faa5f2` gives decision 1's reading: within T97b's `describe` alone, a longer prefix, `ambiguous` on two matches. M11 (run 1's lookup) and M12 are killed on the synthetic cases.
   - **Run 2, the last by worker ruling 1** (2026-12-29T03:50:16Z, AC power, 91faa5f2's tree; reading SHA256 `417c91fd…88fc`):
     - every cell read `observed`, and all 17 probes `passed`;
     - each real-only probe was read from its one case in T97b's `describe` (:1502, :1538, :1578);
     - the overhead line read 11.093 ms against F11;
     - the kill: SIGKILL by the handle, broker `crashed`, the run failed `tools.dispatch_threw`;
     - HOST-05h: `not_ready` then `admitted`, and `custody_unavailable` then `token_stale`;
     - 0 sent, 1 fence row, no group alive, no signal death, and no ADR-408 abort line.

     AC4 reads run 2.
6. **The additive changes to landed test files**, each an optional parameter or member whose default leaves the landed cases unchanged:
   - `test/flow-support.ts:91` `CompositionWatch` and `captured`'s fourth parameter `watch` (:102, :108–114): `built` sees the composition `create` made, and `started` sees what its `start` returned. With no `started`, the composition is returned as built.
   - `test/legs/lv01.ts:119` `Lv01Deps.watch` (the observer member, P11), passed by `lv01Engine` (:461).
   - `test/legs/lv03-host.ts:251` `HostMore` and `hostComposition`'s seventh parameter `more` (:268): further user-layer grants (:272), imports (:281) and the watch (:288). The default user layer is written byte for byte as before.
   - `test/legs/lv03-free.ts:637` `S6At` and `s6Run`'s third parameter `at` (:645): the child's working directory (:651) and further allowlisted names (:646). `s6Env`'s three names are spread last, so they cannot be overridden.
7. **The per-job entries and the engine.** `lv05Children` reads the job's store and leaves the job's engine open, since it opens no composition over the job's world. `lv05Kill` closes it, as T104d's entry does (ADR-428 decision 10). A composition already closed answers a second drain `not_started` (`deployment` `supervisor.ts:477–478`) and its store `unavailable` (`sdk` `defaults/live.ts:290–293`, :303), so each entry refuses `job_unfinished` once the engine is closed. The order of the entries is T104g's.

## Consequences

- T104f reads the rows and the table from these cells, with the model route's clause `not-run`. T104g orders the per-job entries: `lv05Children` before any entry that closes the job's engine. T104h runs them live per job, and the kill run there meets the paid custody sidecar only through the selection's mark (X6).
- D-T104-1 is met in part. D-T59-4, D-T85-2 and D-T97b-1 each take a note with no flip. No row opens.
- **Recorded differences from the contract:**
  - The contract reads the kill's run as failing "from that same dispatch (`tools.dispatch_threw`)", in `tools.call.*` terms. In the landed records the dispatch is `effects.effect.dispatched`, and `tools.dispatch_threw` is the failed run's `errorClass` (its `reason` `internal`). The cell reads both forms that way (worker ruling 1 for T104e, point 3). It is never a contract edit.
  - The named real case ran twice: run 1 held from the case's own reader, and run 2 is the last, by worker ruling 1 (decision 5).
  - The real case's key refusal reads the name's presence alone (`Object.hasOwn`), where T102d's form compares the value with `undefined`.
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **Killing by `pid` (`process.kill(child.pid)`) or by a listed or logged pid:** not taken. P5 held, so the kill is by the recorder's own handle (ruling 1 for T104e, points 3 and 4). M4 aims at the same selected fork by its number and is caught by `child.killed` reading false.
- **Selecting every recorded sidecar fork:** not taken. The job's own sidecar, recorded before the kill run's build, would match too. M7 selects two and sends nothing.
- **Reading a probe's outcome from the child's exit, or a real-only probe from the first title match:** not taken. M2 and M11 show how each misreads.
- **Covering the whole engine start with the file-open recorder:** not taken. The attempt is `admit()` before start with custody not started (deliverable 3). The start legitimately starts custody, and its opens happen in the sidecar's own process. The control open inside the window makes a late or wrong recorder fail (M9).
- **A third real run, or rerunning a failed child:** not taken. A failed child is its held reading (Q11), and worker ruling 1 makes run 2 the last.

## Revisit trigger

- T104b's recorder no longer keeps the sidecar's `ChildProcess`, or the sidecar stops being a `fork` of `child/sidecar.mjs`.
- T97b's probe set, its case titles, its real-backend `describe` or its overhead record's form changes, or a landed case begins to share a real-only probe's title start inside that `describe`.
- `DeploymentGate`'s `call`, `verify` or `recover` answer differently, or the composition starts custody before `start`.
- T104g's order needs `lv05Children` after an entry that closes the job's engine.
