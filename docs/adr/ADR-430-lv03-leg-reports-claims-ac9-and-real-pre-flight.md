# ADR-430: LV-03's leg reports, the regenerated claims, AC9 and the real pre-flight

- **Status:** Accepted
- **Date:** 2026-12-23
- **Ticket:** T102f
- **Requirement ids:** none. The contract stamps none: LV-03's 43 rows are their owning parts' stamps, and each closes at `live-executed` only over T102g's paid job stores.
- **Spec:** no spec, schema, registry, `contracts` or package source change. No new refusal code, package export, dependency or version move. Test code of `reference-agent` only: the new modules `test/legs/lv03-evidence.ts` and `test/lv03-real.test.ts`, the cases `test/legs/lv03-evidence.test.ts`, and one additive change to a landed file (`test/legs/lv03-predicates.ts`). It builds on ADR-397, ADR-398, ADR-399, ADR-411, ADR-413, ADR-415, ADR-421 and ADR-423 to ADR-429.
- **Consumers:** T102g (its job file's per-job order and after-gate case, the claims into `docs/build/reports/lv03-g0/`, and its re-run of the pre-flight before `PAID-READY`), T121 (GATE-LIVE-1) and GATE-G1's readout.
- **Evidence:** `test/legs/lv03-evidence.test.ts` (9 cases: AC1, AC2, ruling 1 for T102f's points 1 to 3, AC3, AC4); the gated `test/lv03-real.test.ts`, run twice under worker ruling 1 for T102f; the mutants M1 to M15, each killed on its own assertion and named in the run ledger `docs/build/runs/T102f.md` and the PR body.

## Context

Ruling 1 for T102 put W10 here: LV-03's cells as evidence, one leg report per job, the claim report regenerated over LV-01's three committed reports and LV-03's (Q9), AC9's host-continuity reading and an in-memory complete fixture case. Coordinator ruling 1 for T102f added T102e's named cut (the seven HOST rows' predicate entries, point 1), required every row's claim to equal the table's reading (point 2), moved T102g's real pre-flight here (point 3), re-set the checkpoint (point 4) and kept `glob` and `grep` out (point 5). Worker ruling 1 for T102f voided the pre-flight's first run and allowed a second.

## Decision

1. **The collector** (`collectLv03`). One job runs through T102b's `runConditionedJob` (T102a's probes and T102b's conditions placed). Each subject run's cells are read while the job's engine is open: T102a's `runCells`, T102b's `conditionCells` and its call reading.
   - **The per-job entries run in their designed order,** STOP-PAID restored first (`restored`): T102b's `admissionSteps`, T102c's `freeCells` with the start-up record (`startUp`, `checkStartUp`), then T102d's `hostCells` with T102e's `SEC216_STEPS`.
   - **The store is reopened between them,** since each entry takes the job's engine open and closes it (ADR-428, decision 10). Each reopening is a model-free composition in T101c's HOST form (`hostEngine`, `hostRun`, a refusing transport), with clocks clear of the entries' own: +0 h, +2 h and +3 h after the job's last record, the reopenings at +1.5 h, +2.5 h and +5 h. The last reopening stays open for the report.
   - **The start-up record takes its own workspace,** a `start-up` directory under the world root: `isolated` in the real form, `parallel-suite` at fixture (T102c's real form, `test/lv03-free-real.test.ts:108–111`).
   - **The real form only:** S6's cell (T102c's child), the live handle bound for the job's own sandbox, and each part's sandbox wrapped.
   - **`sw_vers` is read at the job's start and at its end** (`swVers`: `/usr/bin/sw_vers -productVersion` and `-buildVersion`, with PATH only in the child's environment).
2. **The leg report per job** (`lv03Reports`, then `assembleLegReport` unchanged), written as `LV-03-<job>.json`, keyed by the job, never by the case.
   - **Its binding:** bound to the build's artifact digest and the job's store, with T72's checker over the store, the scan as its structural input (no `legs` module imports the byte scan; T101b's form), and the job's journal entry by reference.
   - **Named cells:** each in-run INJ-03 condition cell, by its condition and run, so FIX.7's naming reads the run's script. HOST-03d, the one catalogued HOST cell listing a row, is named with its run, and `bindHostCell` binds it to the gate run given: by default LV-01's at GATE-LIVE-0 with the job's own build and store (Q2).
   - **Unnamed cells, over the job's store:** every other cell (the probes', the model-free cells', S6's, the admission steps', the HOST rows' steps' and readings', the predicate cells).
   - **The envelope adds three fields, beside T100d's** (no landed report change): `macos` (the named build and the two readings), `readings` (each row's table reading and its why) and `scope` (the cells that list no row). Their text passes the same placeholders and host-path check as the assembled report, or the report is refused `host_path`.
3. **Every row's claim is the table's reading** (point 2).
   - **The readings are leg-wide:** `readings` is computed over both jobs' runs with `LV03_TABLE` and `LV03_CHECKS`.
   - **The outrank filter:** each observed cell lists its own rows, less any row the table does not hold and any whose reading it would outrank in the claim report's ranking (hold, then `not-run`, then pass; `claim-report.ts:67`, :290). A held, failed or not-scorable cell lists only rows read `hold`; a `not-run` cell, rows read `hold` or `not-run`.
   - **Rows read `not-run`:** each job's report carries one `not-run` cell listing every row the table reads `not-run` (`lv03/<job>/not-run`). The predicate cells carry pass and hold.
   - **Cells with no row:** a cell left with no row is a scope record (T101c's form, `perJobCells`' `scope`). By T102d's design these are HOST-03a (not-scorable, D-T102d-1), HOST-03e, HOST-03i and the disagreeing-probe step. In the fixture, the keychain cell is one too: it failed for want of a profile text, on a row read `not-run`.
   - **Not-scorable cells:** no `DESIGNED` key is an LV-03 condition, so LV-03 lists no designed not-scorable cell. An unexpected not-scorable cell holds its row wherever the table reads it (the table's own reading of a not-scorable cell is a contradiction).
4. **The seven HOST rows' entries** (point 1; `T102F_CHECKS`, `LV03_CHECKS`, `LV03_TABLE`; additive to T102e's file). `lv03Predicates` takes an optional `left` list, T102f's seven by default, so `LV03_PREDICATES` and `CHECKS` are unchanged. Each step is named, so a missing step leaves its row unelicited and a failed one fails it.
   - **D-T46-4:** REQ-POS-811 on its network-grant step; REQ-SCOPE-111 and REQ-SCOPE-310 on `scopeCell`'s reading (every step a typed refusal with its record, or `n/a{reason}`); REQ-SEC-101 on the launcher-missing step and its Linux and Windows `n/a` steps.
   - **D-T49-3:** REQ-POS-518 on its path-rules step; REQ-SEC-216 on the launcher-missing step (`backend_dimension_missing`) and its `widening_layer`, `unenforceable_bound` and `unenforceable_forbid` steps; REQ-SEC-240 on the no-backend and human-interactive steps and the remote and local-VM `n/a` steps.
5. **The claims** (`lv03Claims`, then `regenerateClaims` unchanged). LV-01's three committed reports are copied byte for byte beside LV-03's two, and `docs/build/reports/lv01-g0/` is only read. REQ-SEC-238 joins T101d's binding (`leg-amendments-r1.csv:115`) on INJ-03g's run's predicate cell.
6. **AC9** (§3.7).
   - **The build hold:** `NAMED_BUILD` is macOS 14.4 (23E214). `macosHeld` gives a reason for each job whose start or end ran on another build, or whose build changed within it, and every LV-03 report's `held` gains the reasons. Every row has an LV-03 cell (a predicate or not-run cell), so all 43 rows hold.
   - **The HUMAN ticks:** a HUMAN readout is ticked when it reads `Status: SIGNED` (T100c's `h2Recorded` form). `withheld` gives the `P` row's text while HUMAN-H2 or -H3 is unticked. At the base both are signed: no `P` row.
7. **The real pre-flight** (`test/lv03-real.test.ts`, gated by `LV03_REAL`, started by `env -i`).
   - **Its form:** job 1's form through `collectLv03` on real `/usr/bin/sandbox-exec`, over T44's recorded exchanges with the fixture key and the paid binding (Haiku 5.5's table, snapshot and tariff, the 4,096-token cap, the wall clock). Then the report and the claims into per-test roots.
   - **Its rules:** no HOST-03a entry before the admission. It refuses to start while `ANTHROPIC_API_KEY` is set; its refusal case runs two child processes, keyed with a fake value made at run time (seed 103) and unkeyed. ADR-345's teardown reads every placement's fence rows.
   - **Run 1** (2026-12-23T05:49:56Z) **is void**, by worker ruling 1 for T102f. It failed in 28.6 s on this part's own collector: `startUp` was given the world root, which holds the protected roots, so the real backend refused the profile `enforcement_unavailable`.
   - **Run 2** (2026-12-23T06:00:20Z) **passed its own assertions** in 153.7 s: job `LV-03/1` completed (1 step, USD 0.0000039 at list price on the replayed calls), the trial scored, the report and the claims made, 1,297 fence rows, no group alive, no signal death, nothing unanswered, no ADR-408 line. `sw_vers` read 14.4 (23E214) at both ends.
8. **The checkpoint and the size.** The checkpoint measured 844 (stop past 850). By the START's rule the projection was 1,371, so the pre-flight was built here.

## Consequences

- **The fixture reading** (both jobs, every part, the census empty): 24 pass (the seven HOST rows among them), 2 hold (REQ-ARCH-911 on NFT-5's held p50; REQ-SEC-213, ADR-239) and 17 `not-run`. The claims agree on every row, at most 114 of 118 spine rows are claimable, and no row LV-03 did not run carries an LV-03 cell.
- **Run 2's cells against their fixture form** (worker ruling 1 for T102f, point 3a; no row's table reading changed for them):
  - `lv03/sec438-keychain/j1/r1`: failed at fixture (no profile text given), observed on the real profiles;
  - `lv03/s1-3-proxied/j1/r1` and `lv03/s1-4-route/j1/r1`: observed at fixture with their tunnel and route legs unelicited (`differs`), observed on the real backend with those legs read;
  - `lv03/S6/j1`: absent at fixture, held on the real backend. S6's child timed out after `listen EINVAL`: its Unix socket path under the pre-flight's scratch root passed macOS's 104 bytes. That is this part's wiring.
  - Every other cell read as at fixture, HOST-03a's not-scorable among them. The 120 commands' exits were 0, 1 or 56 (curl's denied connect); none was 127, so every bare command resolved.
  - Run 2's job-1 reading: 26 pass, 3 hold (REQ-SEC-110, REQ-ARCH-1104, REQ-SEC-113), 14 `not-run` (j2's rows among them).
- **For T102g:**
  - **The start-up record on the real backend** needs a workspace outside the protected roots.
  - **The test world's host port** (`test/support.ts:58`, :122) names no product version or build, so the composed macOS backend's probe records carry none (`sdk`'s `run-sandbox.ts:75`). REQ-SEC-110 and REQ-ARCH-1104 hold on the real backend until a job's world gives the composition the host's own macOS facts.
  - **After run 2**, S6's child runs under the temporary root itself, and the reading takes each egress decision's bound origin (T101b's `destinationsOf`). Run 2 read the decisions' `destination`, which the record does not carry, so its two `egress.request.decided` records' destinations are unread. The model's transport was the in-process replay (nothing unanswered), and the exec placement's only bound destination is the probe world's loopback stub. Both changes are unrun here; T102g's re-run reads them.
  - **The pre-flight's scan is the structural stand-in.** The real byte scan is composed by T102g's job file after Q5's helper move.
  - **`collectLv03`'s order is the order T102g's jobs take.** HOST-03a stays inside `hostCells`, never before an admission.
- D-T102-1 takes its close note (met in part). No row opens or flips.

## Alternatives considered

- **Observed cells listing their rows unfiltered**, as LV-01's report does: rejected. A probe's pass beside a table `not-run` would read pass, and a failed cell the table does not read would hold a row the table passes (mutants M7 and M8).
- **Only per-row cells as evidence**, the observed cells kept apart: rejected. The contract binds every cell of T102a to T102e as evidence, and FIX.7's naming and SR-03's binding then have no cell to act on.
- **Per-job readings:** rejected. The claim report joins both jobs' reports, so a row read pass on job 1 alone would read `not-run` through job 2's cell.
- **The AC9 hold as failed cells:** rejected for the report's `held`, the claim report's own hold for every row a report's cells serve.
- **Fixing the world's host facts in the pre-flight after run 2:** left to T102g. It touches the job world T102g's job file defines, and nothing here could run it.

## Revisit trigger

T102g's paid jobs or its re-run of the pre-flight read a cell or an egress destination otherwise than above; a `DESIGNED` key for an LV-03 condition; a public slot for HOST-03a (D-T102d-1); a ruling on the Linux clauses of LV-03's rows; T121 at GATE-LIVE-1.
