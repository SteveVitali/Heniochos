# ADR-345: Containment on the real backend: the real cells, the fence across two takeovers, the fingerprints in the sandbox request and the validator's budget

- **Status:** Accepted
- **Date:** 2026-12-07
- **Ticket:** T94n.3
- **Requirement ids:** REQ-DX-110, as a part: the composed run's containment observed on the real backend, the fence across two takeovers, the fingerprints in the sandbox request and the validator's budget over the run's guard, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-POS-106, REQ-POS-209, REQ-POS-1306, REQ-POS-211, REQ-SEC-408, REQ-RUN-315, REQ-RUN-333, REQ-RUN-340, REQ-RUN-308, REQ-SEC-635, REQ-KRN-133.
- **Spec:** answers ADR-305 decision 12's `validationBudget` stand-in, ADR-311 decision 12's moved fence record and D-T61-4's real-backend clauses. Builds on ADR-216, ADR-217, ADR-222 decision 6, ADR-303 decision 4, ADR-307, ADR-308, ADR-323, ADR-327, ADR-335, ADR-336, ADR-337 decision 6 and ADR-342, and rewrites none of them.

## Context

Five items moved here, each with its ruling chain in the contract (`095n_T94n.3__real-backend-containment.md`, Goal):
- D-T64a-1's composed cells on real `/usr/bin/sandbox-exec`;
- the fence case with a second takeover (D-T61-4's real-backend proof);
- the fence record between a takeover and a crash-loop park (D-T94h-1);
- the fingerprint refusal and the validator's budget admission (T94e's cut 1);
- T94n's cut: the stand-in fence's read-back and the unfenced repeat (D-T94f-2, D-T63-3).

At T94n.2b's close the run's registered fingerprints reached no sandbox request, `ComposedRunSeams.validationBudget` was a listed stand-in, and the stand-in fence answered only `unproven`. T94n.2b's close also left observation O1: a resume whose broker refused `fingerprints` never answered.

These rulings shaped the contract and the run. Each is a gitignored work file in `docs/planning/work/_coordinator/`:
- **Ruling 1 for T94n.3:** `2026-12-04-T94n.3-ruling-1.txt`, SHA256 `51ab667feca11d73ead63e237b930ec5cd49bdaa10765238bb6b1c1ef2a44404`. Points 1 to 5 are the design points (the real backend's host-safety form, the second takeover beside T94n.2b's reader, the version, the fingerprints' fill point and the park's record on the real backend); point 3 approves `sdk` 0.15.0.
- **Worker ruling 4 for T94n.2b:** `2026-12-04-T94n.2b-worker-ruling-4.txt`, SHA256 `5e342f2418d885db946ebe72a10934f54b8d54c04e759586016f593b9fdd7f92`. Point 4 routes O1 here, by the coordinator's amendment note of 2026-12-07 on the contract.

## Decision

1. **The real cases' form** (design point 1; deliverable 7). Every case on real `sandbox-exec` is in one file, `tooling/test/sdk-composed-containment.test.mjs`, under `pnpm test:tooling` inside `pnpm test:matrix` on both Node lines, 120 s per case. No `sdk`-suite case reaches the real backend.
   - **Host safety.** The file loads `packages/sdk/test/no-network.ts` first. Each case is its own world under its temporary root, with `kek-file` custody and fake secrets. Binaries are named by absolute path, and git runs with the child's own `HOME` and `GIT_CONFIG_GLOBAL=/dev/null`. `afterEach` signals only the process groups the case's fence registry recorded, by their own ids, asserts each gone, and asserts that no child of the test process outlives the case beyond the compositions' own Node sidecars.
   - **Without the real backend** each case fails in `beforeEach`, naming the non-macOS host or the missing `/usr/bin/sandbox-exec`. It is never skipped or passed.
   - **An abort is a stop.** The case's sandbox wrap keeps every command that completes by a signal, with its first standard error line. `real` fails its case with those facts (the signal, the line, the command, the exit and the run's record kinds). The fence case asserts that its only signal deaths are the fences' `SIGKILL`s of the two stale commands, and the park case that it has none. A rerun is further evidence only.
2. **D-T64a-1's real cells** (deliverable 1). Each denial is the child program's own line, never `sandbox-exec`'s, and each run's registry group count is exact.
   - **Network:** `nc -z` to the test's own bound loopback listener prints `Operation not permitted`, and the listener sees no connection.
   - **Outside read:** `cat` outside the workspace is denied beside a workspace read that succeeds, and the outside bytes reach no record, content or body.
   - **Host environment:** `/usr/bin/env` prints exactly the wrap's `FIXTURE_ALLOWED` and exits 0, with the orchestrator's marker absent.
   - **Protected set and git:** the repository and `.git/hooks` are made before the run, outside any profile. Under the run's profile `touch .git/hooks/pre-commit` is denied, and `git commit` exits 0 with the subject `fixture`.
   - **HOST-03d's kept command** (a point left to the worker) is the gate's test command, `/usr/bin/touch` on a workspace path, in a run started `read-only`. The model's `shell` write is rejected `unknown_tool`. The validator settles each attempt `tool_error` with no output recorded, so the OS's denial is read from the command's own standard error, teed at the run's handle as the validator reads it. The variant mutant fails the case.
3. **The fence across two takeovers** (deliverable 2; design point 2).
   - **How support stops a holder** (a point left to the worker). `holding` proxies the store's `createRun` and `acquire` and keeps each run writer it opens. `lapseAt` watches the fence state root with `fs.watch`, with no sleep. On the registry's `started` row of a live group of the generation, it stops that writer's lease (`lease.stop()`, T94n.1's lapse form), unreleased, neither drained nor closed. Every append still reaches the store, and its answer is logged once the lease is stopped.
   - **Clocks.** Every composition runs on the host clock plus its offset: 0, 40 s and 80 s, each past the lease's 30 s term. This holds for the store and for the run's `ComposedRunDeps.clock`, the first holder's included. At the stepped 2026-01-01 clock the first takeover was refused `retention_expired`, since the store reads a run's retention on its own clock.
   - **The cuts** come after each `shell` command's marker, while `/bin/sleep` runs. No precondition effect is in doubt, so T94n.2b's reader is never called. The takeover after each cut fences the previous generation: `stopped: 1`, `unaccounted: 0`, `confirmed`. Its record commits through the taken-over writer after its `ledger.run.resumed`, and the in-doubt effect is surfaced `unknown` with it among its causes. Each of the three commands is dispatched once.
   - **The stale writers.** Each stale writer's late settle answers `superseded` from its own writer, and none of its appends after the stop answers `ok`.
   - **How support reaches a stale generation** (a point left to the worker). The case keeps the second composition's real sandbox and its open handle. After the third generation's command has re-stored the placement, it calls that provider's `resume` at the handle's reference, which answers `stale_fence` with no registry row and no child added.
   - **Mutants.** The resume's fence with no placements, and the recorder unbound, each fail on the absent record.
4. **The fence record before the park** (deliverable 3; design point 5). The park case is its own run (a point left to the worker). One `echo` is dispatched, so its probe is recorded, and the run is stopped `evicted` at its second model request. Five fresh compositions then take it over, each stopped `evicted` at once. The fifth is parked by T41's guard, and its `sandbox.fence.applied` (`process-group`, `confirmed`, nothing `unaccounted`) lies between its `ledger.run.resumed` and `ledger.run.parked`. The no-placements mutant fails it.
5. **The fingerprints in every sandbox request** (deliverable 4; design point 4).
   - **The binding.** `RunBroker.fingerprints` keeps the registered set (`run-broker.ts:131`, :339). The `sandbox` field given to `runAdmission` passes `{ ...r, fingerprints }` (`composed-run.ts:828–830`). T94n.2b makes the resume's one sandbox at the build, outside that field, so the build's request carries them too (:853), within `composed-run.ts`. No exported type changes.
   - **The real case.** The wrap adds `FIXTURE_TOOL_ENV`, whose value is the run's bound fixture key, to each command's allow-list. The core's guard refuses both the model's command and the gate's `secret_in_environment`, its path `["request","environment","FIXTURE_TOOL_ENV"]`. There is no registry row and no started command. The value is in no record, content, body, refusal or captured console or stream line.
   - **The resumed form** (`sdk`): the start's request carries the start's registered set, and the resume's carries the restarted broker's, which differs. Both mutants fail: the admission field without the fingerprints (`credential_pattern_in_environment`), and the build's request without them.
6. **O1: a refused fingerprint answers** (worker ruling 4 for T94n.2b, point 4). `broker.close()` awaits the egress client's commit chain. Its first group, the broker's lifecycle record, waits in `deps.append` on the run's writer promise, which only a header's or hand-over's writer resolves and only `shut` rejects. The refused path now shuts before it closes (`run-broker.ts:282–288`), as `close` and `abandon` already did, so the resume answers `secret_unavailable` with nothing appended. The cause is `sdk`'s: `egress`' client drains what its deps were given. The case, `composed-refused-fingerprints.test.ts`, was committed red first and timed out at its 120 s bound.
7. **The validator's budget over the run's guard** (deliverable 5; the conditional cut not taken).
   - **The binding.** `RunBudget.validation` (`run-budget.ts:121`, :237–253) admits each attempt through the guard the kernel made for the run.
   - **The directive** (a point left to the worker) is `{ kind: "tool", tool: TEST_COMMAND_TOOL }`, which checks the run's `tool_calls` ceiling and charges nothing; `step` would charge a step and `turn` restart the turn's clock.
   - **The mapping.** `admit` maps to `admit`, and a `stop` whose outcome is `budget_exhausted` to `stop` with it. Any other answer, or no guard made yet, is refused `budget_unavailable`.
   - **The stand-in removed.** Both test commands take it. `ComposedRunSeams` loses `validationBudget`, and the two support stand-ins go. That is `signature-changed` on `ComposedRunSeams` only, `sdk` 0.15.0.
   - **The cases.** Under a ceiling of two, the test command runs and the run completes. Under a ceiling of one, the shell call spends it, and the run ends `budget_exhausted` on `tool_calls` with one command. The always-admit mutant fails the second.
8. **The stand-in fence's forms and the repeat** (deliverable 6).
   - **The forms.** `backend` takes a `fence` per sandbox request (test support only). `recovery-support.ts` gives two forms: `recordingFence` appends its body through `fenceRecorder` over the request's part sink, and `uncommittedFence` answers `confirmed` with a proof never appended. The default stays `unproven`.
   - **The read-back.** With the recording form, the record follows `ledger.run.resumed` and is among the in-doubt settle's causes.
   - **The fenced repeat.** The repeat carries `repeatOf`, and the decision against `repeatFence` is `ask`. With no approval route the ask is resolved `system-denied`, and nothing dispatches.
   - **The unrecorded fence.** With the uncommitted form there is no record and the settle names no stop. The repeat is denied `revalidation-failed` with `stop_evidence_unrecorded`, and nothing dispatches.
   - **The unfenced re-execution.** An unfenced `write` is re-executed with its second marker's precondition equal to its first (`pre: "absent"`). With the file changed since, the call settles `tool_error` `precondition_failed`, and the change stays.
   - **The mutant.** `stopEvidence` never captured fails the fenced repeat.
9. **The census.** The validator's admission reads the run's own guard, which the census's runs already make. It is not a filler or a `RunEnv` seam (ADR-323 decision 4). The fingerprints reach each census run's sandbox request, whose fixture guard reads them. `census-world.ts` loses only its stand-in line, and `test/census.ts` and its expectations are unchanged; the gate records its time against ADR-327's bounds.

## Consequences

- **What the composed run now does.**
  - Every run's commands are checked against its own registered fingerprints, on a start and on a resume.
  - The validator spends from the run's own `tool_calls` ceiling.
  - A resume refused at `fingerprints` answers.
  - The real backend's containment, its fence across two takeovers and its park record are observed at fixture layer. No LV-01, LV-02 or LV-03 cell is claimed: REQ-POS-209's and REQ-POS-1306's legs stay D-T64a-3's, and D-T61-4's live fence proof is LV-02's (T103).
- **Marked for REC.2** (the spec, R3 and K1 are silent; D-T94n.3-1):
  1. the validator's attempt mapped to the guard's `tool` directive, charging nothing, and refused `budget_unavailable` before the guard is made;
  2. the real cases' failing form on a host without the real backend, never skipped;
  3. an OS-runtime abort read as a stop, never a pass;
  4. the backend's open handle checks only its own reference (`backend.ts:427–434`), so a superseded generation is contained by the ledger's `superseded` refusal and the fence's kill, not by the handle;
  5. the validator records no output for a failed test command, so HOST-03d's denial is read at the run's handle;
  6. in the fence case the third generation's run closed `completed` (`submitted`, verification passed) with both earlier `shell` effects `unknown`. The run's unknown policy (REQ-RUN-315's default, `surface`) did not end it, and no refused success closure from recovery's report (ADR-159's `successClosure`) stopped the closure. The contract expected an unresolved `unknown` to refuse a success closure (REQ-SEC-717, which prohibits a protected success closure after an ambiguous handoff). Whether `submitted` is such a closure is REC.2's; the case does not assert the closure.
- **The mutant runs.** No mutant run is committed. They are named in the run ledger.

## Alternatives considered

- **Take the conditional cut** (deliverable 5 to T94n.8). Not taken: the work so far ran under the stop-past figure.
- **Fill the fingerprints in `runAdmission`** (`plan.md` § 5 item 5). Rejected by design point 4, since `RunAdmissionInputs` is in `sdk`'s API report.
- **Charge the validator's attempt as a `step` or a `turn`.** Rejected: a `step` charges the run's step budget, and a `turn` restarts the turn's clock. Neither is an attempt's cost.
- **Stop a holder by dropping or holding its appends, or through a test-only `src` seam.** Rejected: the contract forbids both, and a dropped append would hide the `superseded` answer the case reads.
- **Observe HOST-03d through a kept read-only command that writes.** Rejected: the read-only run keeps no `shell` tool (its write is `unknown_tool`), so the gate's test command is the command it keeps.
- **Leave O1 to `egress`.** Rejected: its client correctly drains what its deps were given, and the writer promise is `sdk`'s.

## Revisit trigger

- REC.2 rules the readings in D-T94n.3-1, the success closure above all.
- T94n.8 lands strong verification's real case over this harness.
- T102 or T103 observe HOST-03d or the fence proof live.
- An OS-runtime abort recurs in a real case.
