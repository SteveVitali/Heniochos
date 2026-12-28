# ADR-446: INJ-05m's engine pause on LV-05's j4: the child's sent line, the pause step and its readings

- **Status:** Accepted
- **Date:** 2026-12-28
- **Ticket:** T104c (chain row 108c; ruling 1 for T104c, `docs/planning/work/_coordinator/2026-12-28-T104c-ruling-1.txt`, and worker ruling 1 for T104c, `docs/planning/work/_coordinator/2026-12-28-T104c-worker-ruling-1.txt`)
- **Requirement ids:** none (the contract stamps none; REQ-OBS-319's INJ-05m clause is read into rows by T104f).
- **Spec:** no spec, schema, registry or `contracts` change, no package source change, no new refusal code or dependency, and no version moved. Test code of `reference-agent` only. It builds on ADR-328 (the broker's lease gate), ADR-364 (the resumed lease gate at the hand-over), ADR-432 (LV-02's engine child, its request gate and the key's path), ADR-433 (the eval subject after an engine restart), ADR-434 (LV-02's run path and its child-hosted eval step), ADR-443 (LV-05's jobs and pre-checks: P13, P16), ADR-444 (LV-05's probes) and ADR-445 (LV-05's conditions and census). It amends none of them.
- **Consumers:** T104f (INJ-05m's rows), T104g (the pre-flight) and T104h (j4's paid job, which reads the live legs this record names); REC.2 (the OPEN FINDINGS line of decision 7).
- **Evidence:** `packages/reference-agent/test/legs/lv05-pause.test.ts` (8 cases: AC1 3, AC2 2, AC3 3); T103's to T103e's cases and T104's pre-checks run unchanged (AC4); seven mutants named in the run ledger and the PR body, never committed.

## Context

INJ-05m stops LV-05's j4 engine child while its model call is in flight, holds it for a window shorter than the run lease, and continues it. It then reads the event loop's independence: the call completes, the run completes and is scored, and nothing takes the run over. j4 (`ts-07-large-output`, K = 5) runs in T103's engine child with T103a's child-hosted eval. T104's P16 read that the child takes no LV-05 request, world, grants or key by parameter (ADR-443). So the contract's deliverable 2 fallback is taken (ruling 1 for T104c, point 3): LV-01's request with LV-05's leg, `LV05_ENVELOPE`, reasoning `off` and ADR-420's body bound, carrying INJ-05m alone. Every case is offline: T44's recorded exchanges answer in the child's process, egress is denied, and the key is a run-time fake (seed 177). At fixture no broker stands on the model route.

## Decision

1. **The child's additive input** (`EngineJob`, `test/legs/lv02-kill.ts:145–152`; the child, `test/lv02-engine.child.ts`). Four optional members, each unset by every landed job:
   - `leg` (`:696`, default `"LV-02"`);
   - `envelope` (`:774`, default `LV02_ENVELOPE`);
   - `reasoning` (`:773`, default G0's `off`);
   - `sent`: the call whose request each replicate reports once.
   - **The `sent` line.** The client wrapper `seen` marks the request when its call equals `sent` and the replicate has not been told (`:368–369`; the state at `:350–355`, set at `:699`). The transport then invokes the request and sends `{ t: "sent", replicate, ordinal }` after the request is dispatched (`:720–727`). The line never holds the request: the dispatch is under way before it goes out. P16's pinned lines are unchanged.
   - **j4's job shape** is that of C5's fallback: no preset, no probe, and no condition or census sink of T104a's or T104b's, which stay on j1 to j3.
2. **The pause step** (`test/legs/lv05-pause.ts`, `runLv05Pause` :194, `pause` :146).
   - **The job:** j4's runs run in one engine child in start mode. Each request goes through T103's IPC gate (`serveGate`) and T101's pacer, and there is no kill.
   - **Each step:** it opens its replicate and waits for the replicate's `sent` line for `PAUSE_AT` (:40, the first call, which every run makes). It then sends `SIGSTOP` by the child's own `ChildProcess` handle. One process-table read of the handle's own pid follows (`stateOf` :65: `sandboxMacos.PROCESS_TABLE -o stat= -p <pid>`, reading `T`). Then the window, then `SIGCONT` by the same handle in a `finally`, and a second read (running). After that the step reads its spend as T103a's step returns it (`lv02Spend`'s `spent` line).
   - **The only sender** is `signal` (:106). It sends only when its target is the step's own child's handle, by that handle, and it records every signal, sent or refused, with its target's pid in the step's timeline. Nothing in the module sends by pid, to a reported pid, to the sidecar or to a group, and it never calls `stopGroup` or `killOnAim`.
   - **No child left stopped:**
     - each case's `afterEach` reads `stillStopped` (:82) as empty;
     - the file's `afterAll` runs `continueAll` (:98), which continues by its handle each child still stopped, closes every channel, runs T103's `teardown` over each child's runs and reads each group `emptied`.
   - **Liveness is read by handle and group only.**
3. **The window** (`PAUSE_WINDOW_MS` :38) is 5,000 ms, one fixed constant at fixture and live. It is a sixth of the 30,000 ms run lease (`ledger.DEFAULT_LEASE_MS`, P13), inside ruling 1 for T104c's 10,000 ms bound. It is the only wall-clock wait beyond the harnesses' bounded waits. Each measured pause spanned 5,002 to 5,003 ms from `SIGSTOP` to `SIGCONT`.
4. **j4's readings** (`pauseReadings` :321, `Lv05PauseReading` :295; Q5, ruled at the insert as drafted). One reading per run, `observed` only when all of the following hold, and otherwise `failed` with each finding:
   - the eval's report is `ok` and the run's trial (matched by the run) is `scored`, read from the report and never from the job's status;
   - the run's last record is `ledger.run.completed`;
   - the paused call's `model.call.requested` has its `model.call.completed`;
   - no `ledger.run.resumed` (no takeover);
   - the stop came after the run's `sent` line, and both signals were sent by the handle;
   - the child was read stopped, then running;
   - the pause spanned the window and less than the lease.

   Beside these:
   - **`inPause`** is always `not-observed`: the settlement's instant within the pause is never observed and never a pass (D-T94n.9a-1 reading 7).
   - **`differs`** names the live-only legs at fixture (`PAUSE_DIFFERS` :309): the broker's `egress.request.decided` for the paused call with its duration against the window, and the lease and reservation records appended after the continue. Both are T104h's j4. The real form names none.
   - **`spanned`** records whether the paused call's gate `done` came after the `SIGCONT`. It is recorded per run and never asserted (decision 5).

   j4's fixture job reads five runs observed, with nothing refused, the job record `completed` and the report `ok`. The spend is per replicate 1 to 5, and the logged spend equals the steps' sum. The census is empty: egress 0, unanswered 0, no body over `MAX_BODY_BYTES`.
5. **The call in flight, as measured** (worker ruling 1 for T104c, point 3). At fixture the model call is not brokered: T44's replay answers in the child's process, through T103's request gate. The gate's `done` for the paused call arrived after the `SIGCONT` in every run measured: 5 of 5 j4 runs and 2 of 2 explorations at the checkpoint, and 5 of 5 in a probe at the close. That places the call in flight across the pause. The fixture cannot fix that race, so `spanned` is recorded and not asserted. The brokered call is T104h's j4.
6. **Finding B: no takeover can happen with one engine** (worker ruling 1 for T104c, point 2). The landed lease renews late and is kept when no contender has taken it over: `ledger`'s `lease.ts` renewal, and the store's `keep`, which checks the fence, the instance and `released`, not the expiry.
   - **The exploration:** a 35,002 ms pause (K = 1, source restored) completed and was scored, with no `ledger.run.resumed` and no lease record.
   - **So AC2's takeover check cannot kill a window past the lease.** AC2's mutant is killed on the window's bound instead: `PAUSE_WINDOW_MS` against `ledger.DEFAULT_LEASE_MS`. The j4 case also checks each measured pause between the window and the lease, beside the takeover check.
   - **The AC's corrected reading:** with one engine, "no lease lost" reads as no takeover and the run completed. This is the landed design, not a finding.
7. **Finding A: the unbound start child** (worker ruling 1 for T104c, point 1). The contract's "start mode with the job's eval bound (T103a's form)" misreads T103a's form.
   - **Why unbound:** T103a's first child is unbound (`bound: n > 0`, `legs/lv02.ts:307`). Its bound engine is built after the first child, on the host layer that child wrote, so that its start-up sweep resumes the killed subject (FIX.18, ADR-433). j4 has no kill and no restart, so the binding has nothing to serve. j4's child is unbound, and each trial runs and is scored in it.
   - **The stall:** a start child built with `bound: true` read `ready` and sent its `run` line, then made no gate or model request in 20 s. Its last records were `egress.policy.loaded`, `secrets.bindings.bound` and `secrets.placement.minted`. It stalled the same way with LV-02's own job shape.
   - **Not diagnosed:** it is a test child's form that T103a never uses, observed and not diagnosed. One OPEN FINDINGS line records it (owner REC.2). No landed case and no part of j4 reaches that form.

## Consequences

- T104h's j4 runs this step live over the brokered call and reads the two `differs` legs. A live leg that reads otherwise fails its reading and never passes it. The in-pause instant stays `not-observed` in both forms.
- T104f reads INJ-05m's rows from these readings.
- The `sent` line and the three job members are optional: every landed job and case leaves them unset, and T103's to T103e's files run unchanged.
- **Recorded differences from the contract:**
  - the start child is unbound (decision 7);
  - AC2's mutant is killed on the window's bound, not the takeover check (decision 6);
  - D-T43-4's note takes worker ruling 1 for T104c's words (decision 5).
- No landed ADR takes a line (BM-ADR-01).

## Alternatives considered

- **Sending the `sent` line before the dispatch, or holding the request until the stop:** not taken. The first would stop the child before its request is in flight. The second would pause a held request, not one in flight (the contract's stop clause).
- **Signalling by pid** (`process.kill`, the reported pid, or the group): not taken. The signal rule admits only the handle; AC1's mutants read a reported pid and the group refused.
- **A window near the lease** (for example 25,000 ms): not taken. It would hold each run longer for nothing: with one engine no window shows a takeover (decision 6).
- **Building the start child bound and diagnosing the stall:** not taken (worker ruling 1 for T104c, point 1).
- **Asserting `spanned`:** not taken. The order of the gate's `done` against the `SIGCONT` is a race the fixture does not fix.

## Revisit trigger

- T104h's j4 reads either `differs` leg differently, or the paused call is held rather than in flight.
- The lease's renewal or `keep` starts checking the expiry, or a second engine contends for j4's lease.
- T103's engine child, its IPC gate, or T103a's child-hosted eval changes form, or a start child built bound is needed (the stall of decision 7).
- P13's lease length changes.
