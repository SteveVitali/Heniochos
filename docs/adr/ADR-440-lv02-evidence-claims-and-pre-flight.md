# ADR-440: LV-02's evidence, claims, AC9 and the real pre-flight at GATE-LIVE-0

- **Status:** Accepted
- **Date:** 2026-12-24
- **Ticket:** T103g (the seventh of T103's eight run-time parts, chain row 107g after T103f; ruling 1 for T103g; worker rulings 1 to 3 for T103g)
- **Requirement ids:** none. The contract stamps none; LV-02's rows close at `live-executed` only in T103h's paid runs.
- **Spec:** no spec, schema, registry, `contracts` or package source change; no new refusal code, package export, dependency or version move. Test code of `reference-agent` only. New: `test/legs/lv02-evidence.ts`, `test/legs/lv02-evidence.test.ts`, `test/lv02-real.test.ts`. One landed file changed, additively, under worker ruling 1 for T103g: `test/lv02-engine.child.ts` (the job path's real backend, decision 6). The committed reports and the rows json stay byte-equal.
- **Builds on:** ADR-410 (scope records), ADR-414 and ADR-429 to ADR-431 (T101f's to T102g's evidence and claim forms; `listed`, `ticked`, `withheld`), ADR-345 (real-sandbox harness rules), ADR-432 to ADR-439 (T103 to T103f's jobs, kill matrix, conditions, processes, CELL-02c, HOST entries, rows and predicate table).
- **Consumers:** T103h (the paid jobs' reports into `lv02-g0/`, the pre-flight's re-run before `PAID-READY`), the coordinator's FIX before T103h (decision 8's finding), T121 and REC.2.
- **Evidence:** the run ledger `docs/build/runs/T103g.md`; `legs/lv02-evidence.test.ts`; the pre-flight's three runs recorded there.

## Context

T103a to T103f built LV-02's fixture jobs and the per-row table. T103g assembles the leg's evidence over those jobs: one report per job, every cell bound to the build and the job's stores, and the claim report regenerated over LV-01's three, LV-03's two and LV-02's five reports. It reads AC9 and runs AC8 in memory, then builds and runs once the real pre-flight that T103h re-runs before `PAID-READY`.

## Decision

1. **`collectLv02`** runs one job through T103a's step with every placed condition (`c02c` through T103e's restart). It does these in order:
   - reads each subject run from the live store while the job's last engine child is open, and from each kill's copy;
   - closes every child;
   - snapshots the final store and runs T72's checker and the byte scan over each store copy;
   - restores STOP-PAID in the job's per-test root;
   - runs T103e's per-job entries (`hostEntries`), each closing its engine before the next opens;
   - reads `sw_vers` at both ends.

   Its order is returned and asserted (`read`, `closed`, `restored`, then each entry opened and closed).
2. **`lv02Reports`** reads T103f's table over every job's runs. It assembles each job's report through T100d's `assembleLegReport` unchanged, over the final store and each kill's snapshot; a HOST-02f patched copy is never a report store.
   - **Cells:** each condition, entry and predicate cell lists its rows less any its status would outrank (`rowClaims`). Each job has one `not-run` cell and one hold cell, so every row's claim is the table's reading.
   - **The `mid` report** carries REQ-RUN-100's and REQ-RUN-318's cells through `lv02Bound`.
   - **No host path** is written: each root is a placeholder, and a check refuses `host_path`.
3. **The hold cell** (accepted by worker ruling 1 for T103g, point 4):
   - It lists only the rows held through a clause with no predicate cell: the table's `hold` rows less LV-02's exit rows and less the rows of a failed predicate cell.
   - Its `why` names each row's record or clause, carried in the report's `hold` field. An attempt's `reason` must be a reason code.
   - It never lists a row its status would outrank.
4. **SR-03 by content.** LV-02's stores share one scope, and `storeId` cannot tell them apart. So each run must be found by its records' hashes in the store it binds to, or the report refuses `store_unknown`. Each entry's source must be the job's final store's digest, or it refuses `host_unbound`. Both codes are reused; no new one is added.
5. **`WRAPPERS`** names only the wrappers the landed cells use: INJ-02i's `heldNext` (T103d, ADR-437). A case shows that a wrapper left unnamed still holds its rows.
   - **The claims (`lv02Claims`):** LV-01's three and LV-03's two committed reports are copied byte-equal beside LV-02's five, and T100e's `regenerateClaims` runs into a per-test root (`lv02-g0/` is T103h's).
   - **AC9 (`lv02Withheld`):** off 14.4 (23E214), or with a build change within a job, every report holds through `leg.off`. With HUMAN-H2 or -H3 unticked, a `P` row and "gate pending".
   - **The fixture reading:** 43 pass, 12 hold and 39 not-run over 94 rows (spine 4, 1, 6). At most 114 of 118 spine rows are claimable, and REQ-SEC-517's hold is named.
6. **The job path's real backend** is a fix to T103a's job child routed here (worker ruling 1 for T103g, point 2). In `evaluate` (`test/lv02-engine.child.ts:702–741`), on `input.real`:
   - the base is the composition's own sandbox (`own`, T102g's form, read through `live.e` once the engine is built, `:820`), and `withSources` wraps it;
   - the `recording` stand-in stays fixture-only;
   - with `real` unset, the behaviour is unchanged.

   For the pre-flight's reading (worker rulings 2 and 3 for T103g), `own` reports each reach (whether `live.e` was set, and its depth). On the real backend only, the child reports its live resources by name and count once, at 240 s. M10 (the real path ignored) completes on the fixture sandbox and is killed on the pre-flight's real-path assertion (fence rows > 0).
7. **The pre-flight** (`test/lv02-real.test.ts`, gated by `LV02_REAL=1`, run alone by `COMMAND` under `env -i`) runs each kill point at K = 1, then CELL-02c at K = 3, through `collectLv02` with `input: { real: true }`, under ADR-345's rules.
   - **Refusal:** it refuses to start while `ANTHROPIC_API_KEY` is set. A presence check never reads the value; the refusal case's fake is made at run time (seed 148).
   - **Its reading:** for each run, the record kinds in order and the egress lifecycle states. For each job: the step's stop, each child's messages, `own`'s reaches, each execution's fence row and the fence files, each child's log (copied out of its root, never committed) with ADR-258's attempt lines, and the teardown, egress, decisions and `sw_vers`.
8. **The pre-flight's three runs failed, on a landed part** (worker ruling 3 for T103g, point 3, third case). The contract's stop clause applies: a landed-part defect the pre-flight finds.
   - **Run 1** (12:46:26Z to 12:51:29Z) and **run 2** (13:13:57Z to 13:19:00Z): `mid`'s first child never reached its aim, and the step stopped it at 300 s. Run 2's reading was lost to `keep` copying the store-copy directories (fixed, decision 7).
   - **Run 3** (13:41:08Z to 13:46:10Z), with its reading: `mid` r1 committed its broker's start, policy, bindings, mint, probe and `sandbox.session.created`, then its broker's `stopped`, with no workspace materialised, no command under the fence, no model call and no terminal. `own` was reached once, `live.e` set, depth 1.
   - **No kernel denial** came from `node` or `sandbox-exec` in any run's window: the coordinator's reading of run 1's (worker ruling 2 for T103g, point 2), and this part's readings of runs 2 and 3.
   - **No** abort, `intern.c`, SIGABRT or foreign signal; `sw_vers` read 14.4 (23E214) throughout.
   - **The cause, read from the code over run 3's records:** T103a's `withSources` replaces the provider's `setup` with `async (x) => … setup(x)` (`test/lv02-engine.child.ts:450–451`), passing the reference alone. The fixture backend's `setup` needs nothing more. The real backend's `setup(reference, request)` reads `request.profile` (`sandbox`'s `src/macos/backend.ts:1033`). So the sandbox core's `setup` call (`src/sandbox.ts:407`) is answered `backend_unreachable`.
   - **Then the eval never reports:** the run ends with no terminal record, and the eval runner's `ended` (`evals`' `src/runner.ts:310–333`) waits for one.
   - **The finding:** an OPEN FINDINGS line, owner the coordinator's FIX before T103h. AC6 is met by each run's recorded reading, never by a passing claim.

## Consequences

- **The pre-flight lands as built, gated and unpassed.** T103h re-runs it before `PAID-READY`, once the coordinator's FIX has landed. It needs the FIX's two halves:
  - `withSources` forwarding `setup`'s request and options, and keeping the real backend's own `resume` in place of T103b's `reattach`;
  - a refused placement setup ending its run with a terminal, so the eval runner does not wait unbounded.
- **D-T103-1** is met in part and stays OPEN for T103h. No other deferral opens or flips.
- **Deviations:**
  - The checkpoint measured 929 against its stop at about 850. It was committed green and returned as a PLAN-CHECK, and worker ruling 1 for T103g released the rest.
  - The pre-flight ran three times: run 1, and runs 2 and 3 as diagnostic runs granted by worker rulings 2 and 3 for T103g.
  - Runs 1 and 2's record position, read from each run's last record alone ("before `egress.policy.loaded`"), was withdrawn after run 3: that lifecycle record is the broker's third, `stopped`.

## Alternatives considered

- **Fixing `withSources` here and making a run 4** (two lines in a landed file). Rejected by worker ruling 3 for T103g: a defect in a landed part is routed by the coordinator, and this part never fixes or works around it.
- **The named cut** (the pre-flight moved to T103h). Not taken, by worker rulings 1 and 2 for T103g. The pre-flight is built here, and its runs located the defect before T103h's paid jobs.
- **Binding SR-03 through `storeId`.** Rejected: every LV-02 store shares one scope, so `storeId` cannot tell them apart. Decision 4 binds by content.

## Revisit trigger

- The coordinator's FIX before T103h lands, or T103h's re-run of the pre-flight passes or fails.
- REC.2 settles the OPEN FINDINGS line of decision 8.
