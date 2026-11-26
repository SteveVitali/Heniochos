# T82b — The context kit's S3 in parallel shards

- **Sequence:** 83b of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T82a
- **Run:** `implement-spec spec=docs/tickets/083b_T82b__context-kit-s3-shards.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 650 changed lines excl. generated/fixtures (the ADR and records not counted, as in T82a's budget; read at up to 1.75 times its figure, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

Make the `context` conformance kit's slow stage, S3, run its owner scenarios across several child processes, in both places the kit runs, so that its wall time on this machine falls by about 2× (addendum 16), never below its largest single case. Every case is kept, every verdict is unchanged, and the report is the same. The two places are:
- the package suite: `packages/context/test/kit.test.ts`, in-process through testkit's `runStandalone`;
- CI-11a's child for krn-221: `runKit` in `tooling/kits/standalone.mjs`, one child per kit (ADR-255, ADR-266).

The operator asked for this ticket. Addendum 15, item 22, received 2026-11-26T15:42:39.130Z, answered "Raise to 600 s, then speed it up (Recommended)". The option read: "One separate test commit in T82, with an ADR, raises that one test's bound from 300 s to 600 s, and the whole gate reruns, about 1.5 to 2 hours. I also schedule a small tooling ticket, after T82a, that runs the context kit's slow stage across several child processes, so its time stops growing with load." Addendum 16, item 23, received 2026-11-26T19:52:28.030Z, answered "Shards only, about 2× (Recommended)", which corrects addendum 15's "so its time stops growing with load". The option read: "Run the kit's slow stage as parallel shards, with every case and case id unchanged and the merged report equal to today's. It stops if the measured gain is under its threshold. Budget about 650 lines. Bounds stay as they are." By T82's ruling 3, T82 made the raise in its own test commit (ADR-271, 3394adf).

**What it can and cannot buy.** Parallel children divide the critical path; they do not make the time independent of load. Under fair scheduling a kit split into k shards gets about k times the CPU share. Its time still grows with load, divided by at most k, and never falls below its largest single case. The case ids stay as they are. So the summarising grid case, `state-pres.grid summarize-oldest/summarise`, sets the floor, and the measured records put it at roughly 40–50% of the kit. The expected gain is about 2× with 2 or 3 shards, and more shards buy nothing. The ADR says this plainly (deliverable 6).

This ticket was inserted at run time after T82a. Re-confirm each point below at build time.
- **The failure record.** The same unchanged kit has blocked three tickets' gates.
  - **T79**, gate run 2 (`runs/T79.md`, "Matrix run 1" and "The rerun"): state.test.ts's grid case timed out at 134,929 and 138,616 ms against 120 s, at load 32 to 43. On v26, the kit's child passed its 180 s cap, and one `runKit` alone then ran 191,084 ms at load about 40.
  - **T81**, gates 1 and 2 (`runs/T81.md`; ADR-266, ADR-267): the kit's child passed its 180 s cap twice, named the second time as "code ETIMEDOUT, signal SIGTERM, status none, 180018 ms of a 180000 ms cap". The grid case passed 120 s at 123,554 ms. After gate 3 the child took 203,298 and 203,713 ms, run one after the other at load 70.17 → 62.22 → 56.48, firing ADR-267's 200 s trigger.
  - **T82**, gate runs 3 and 4 (`returns/T82-blocked-2.md`): `kit.test.ts`'s one case passed its 300,000 ms bound twice. It timed out on v26 at load about 55, and took 343,692 ms on v24 at load 55 to 60.
- **What is slow** (re-confirm by deliverable 0; the figures are T76a's).
  - S3's owner scenarios are almost all of the kit. T76a's probe (`runs/T76a.md`, "The kit's cases with the stub grid", one vitest process, load 40.1 → 37.9) measured the kit's cases at 35,083 ms, of which the eviction grid was 9,109 and the other cases 25,974. The summarising grid then added 36,509 ms, so it was about 51% of the cases.
  - That grid is 2 triggers × 4 stubs × 3 crash points × 5 repetitions: 120 battery runs over 24 cells. The eviction grid is 30 runs.
  - By phase (the same record): the battery's `runOnce` took 27,996 ms, of which `assemble` was 12,429. `evaluate` took 7,757 ms.
  - T76a's own cases came after that probe (`summariser.ts`, five cases with about 15 further battery runs, including the `before-nudge` battery's 10). In the matrices since, state.test.ts's lone grid case took 38–48% of `kit.test.ts`'s time in the same run: T81 gate 4 109,268 of 238,184 ms (v24) and 114,275 of 262,799 (v26); gate 3 7,268 of 17,354 and 24,942 of 65,551; T79 gate 3 40,191 of 83,998 (v26). One reading is an outlier: 50,170 of 210,811 (v24).
- **Where the measurement is thin.**
  - No per-case profile of the kit exists after T76a's cases landed.
  - No record gives S2's, S4's or the obligatory S3 cases' share.
  - Every timing is one run at a 1-minute load sampled at its start and end.
  - Load predicts the time poorly. The same `runKit` took 203.3 s at load 70 → 62 after T81's gate 3, and 25.3 s at load 113 → 111 after gate 4, about 85 minutes later (`runs/T81.md`). The host has 6 performance and 6 efficiency cores (ADR-155).

  So the worker measures first, and compares in alternating pairs (deliverable 0, AC6).

## Load (read these — do not re-read others)

- **The operator's answer and the rulings.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - the operator decisions file, `docs/planning/work/_coordinator/2026-11-20-operator-decisions.txt`, SHA256 `149bfa860b2698d04de3a03956be8f4041cad71178cca3d57f674eb9b7363750`: addendum 15, item 22, and addendum 16, item 23;
  - the coordinator's ruling 0 for T82b, `docs/planning/work/_coordinator/2026-11-26-T82b-ruling-0.txt`, SHA256 `839d7e90172ddc86f5f05fcbc7238b242cd2c0466bf126ca1d98a9e5200cb10b`: points 1 (about 2×), 2 (at most 3 shard children of one kit at once), 7 (the order and commit point) and 8 (the seam with T82c);
  - the coordinator's ruling 3 for T82, `docs/planning/work/_coordinator/2026-11-26-T82-ruling-3.txt`, SHA256 `d5b8e068a71e3b20fc48c829a2f444e6d3251fde35a078111ebbc968c5e4a7ab`: the 600 s raise, which this ticket leaves in place;
  - T82's second block, `docs/planning/work/BUILD/returns/T82-blocked-2.md`, SHA256 `8684fbeecacd155a48d3812b97eae3efd7b2b4cd339ed6d58ee7d698e2b00090`.
- **Records:**
  - ADR-101, T19's runner. Read its decision "How a CI-side verdict enters a report", the precedent for deliverable 2.
  - ADR-155, T37a's split, and its consequence "Children that tests spawn are outside the bound".
  - ADR-197 and ADR-214 (krn-221's closed-list entry).
  - ADR-254 (the stub grid, and its REC.2 performance note).
  - ADR-255 (the kit child's cap). Its rejected alternative reads: "Splitting the kit's S3 across children (option 2). It is tooling work for its own insert."
  - ADR-263, ADR-266 and ADR-267.
  - T82's ADRs: ADR-270 (its own) and ADR-271 (ruling 3's raise), both landed (b281eab, 3394adf).
  - The run ledgers `docs/build/runs/T76.md`, `T76a.md`, `T79.md`, `T81.md`, and `T82.md` at T82's close.
  - The gitignored chain notes, sections "Conformance kits" (T19), "`testkit` version", "Load-independent tests (T34a)" with its bounded-parallelism item (T37a), "Whole-tree bounds (T60a)", and the T76, T76a, T79 and T81 sections.
- **Code** (at 3afea01, and matching at 2ac506f, where T82 has moved `kit.test.ts`'s bound to 600,000 at :52. T82a leaves krn-221 on the first member's kit (standalone.mjs:414), and T82c, after this ticket, runs every member kit of a part. Re-confirm each anchor as they leave it):
  - **testkit**, the runner:
    - `packages/testkit/src/kit.ts`: `Scenario` (:67–71), `StandaloneKit` (:103–130), `RunOptions` (:136–150), `scenario` (:214–226);
    - `contractStage` (:229–388): the owner scenarios with quarantine (:316–353), and the namespace and envelope scan over every fixture the stage made (:366–387);
    - `runStandalone` (:478–620), with S3 at :536–548.
  - **testkit**, around the runner:
    - `src/conformance.ts`: `KIT_VERSION` (:44), held equal to the package version, `foldStage` (:200) and `summarise` (:224);
    - `src/index.ts` (:157–194);
    - `api/policy.json`'s `asyncExports`;
    - `test/conformance.test.ts`, the runner's tests;
    - `README.md` `## Conformance kits` (:157–241), and `test/docs.test.ts`, which pins the headings' order.
  - **The context kit:**
    - `packages/context/test/kit.ts` (:105–131) and `kit.test.ts` (:15–53);
    - `state-pres.ts`: `runOnce` (:350), `evaluate` (:632), `runBattery` (:669), `STATE_PRES_GRID` (:741), `gridCases` (:746), the shared `blockTrace` memo (:790–792) and `STATE_PRES_CASES` (:805), with the grid cases at :973;
    - `summariser.ts`: `summarise.the-stub-cells-apply-nudge-and-resume` (:300);
    - `state.test.ts`: `LONG_CASES` (:52–55) and its per-case loop (:56–79);
    - `compaction.test.ts:91`;
    - `no-network.ts`, and `surface.test.ts`, which holds it.
  - **The CI side:**
    - `tooling/kits/standalone.mjs`: `KIT_BODY` (:245–261), `runKit` (:270–323), `failedEntry` (:326), `kitOutcome` (:377–400) and `conformanceKitsCheck` (:402–453);
    - `tooling/graph/example-run.mjs`: the prelude (:82–88), `CHILD_TIMEOUT_MS` and `KIT_CHILD_TIMEOUT_MS` (:91–93), `runInChild` (:104–163) and `causeText` (:184–185);
    - `tooling/kits/parser-admission.mjs:41`, another `runKit` caller;
    - `tooling/test/standalone.test.mjs`: the ADR-263 and ADR-266 cases (:101–191), and "the kit child's cap (ADR-255)" (:424–484).
  - **The bound:**
    - `tooling/bin/turbo.mjs`: `chooseBound` (:62–71) and `TEST_TIMEOUT_MS` (:93);
    - `tooling/test/test-bound.test.mjs`;
    - `tooling/test/whole-tree.mjs` (:1–12, and krn-221's entry at :182–190);
    - `turbo.json`: `//#test:tooling`'s inputs include `packages/*/test/kit.ts` but no other module under `test/` beyond fixtures and release gates.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin), for the boundary only: [REQ-KRN-221](../2_canonical_spec.md#req-req-krn-221), [REQ-KRN-222](../2_canonical_spec.md#req-req-krn-222) and [REQ-KRN-227](../2_canonical_spec.md#req-req-krn-227) (§4.2, T19's), and [REQ-KRN-539](../2_canonical_spec.md#req-req-krn-539) (§9.1, T76's).
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T37a and T60a.
- **The style guide:** `docs/contributing/style.md` (AC8).

## In scope — deliverables

0. **Measure first.** Do this at the plan stage, before any code, on the tree as T82a leaves it, on each Node line (v24.22.2 and v26.13.0), with each run's start and end 1-minute loads and free disk:
   - **The profile.** In one process, time each S3 owner scenario by id, the obligatory S3 cases together, S2, and S4. Use a temporary probe, deleted before any commit, as T76a's was.
   - **The baseline.** Run the context kit through `runKit` twice, and `kit.test.ts` alone twice.
   - **The projection.** From the profile, give each case's share of the kit's time. Then project the critical path for 2 and 3 shards: assign longest first, with the summarising grid case alone in its shard, and add the main child's share (S2, the obligatory cases, the cases in no shard, and S4).

   The run ledger records all of it. **Stop:** if, on either line, the best projected critical path of 2 or 3 shards, with each child's start-up included (measured directly: the median of three children that import the transpiled kit and run no stage, timed in the baseline's window), is above two-thirds of the unsharded time, a gain under 1.5×, return CHECKPOINT-READY T82b with the profile before writing code.
1. **The partition.**
   - `packages/context/test/kit.ts` declares its S3 shards: a list of shards, each a list of owner scenario ids. They are written as literals in that file, a `test:tooling` input (`turbo.json`), and chosen from deliverable 0's profile.
   - The summarising grid case is alone in its shard. A scenario in no shard runs in the main run, with S2, the obligatory S3 cases and S4.
   - The count follows from the projection. It is at most 3 (ruling 0, point 2), and the ADR gives it and why.
2. **The runner** (T19's, in `packages/testkit/src/kit.ts`), additive. The worker chooses the names; `shards` and `runShard` are suggestions.
   - **The declaration.** `StandaloneKit` gains an optional shard declaration.
   - **A shard run.** A new function runs one declared shard's owner scenarios alone, exactly as S3 runs them:
     - each on a fresh fixture;
     - each scenario's events checked for namespace and envelope.

     It returns a JSON-serializable result. It is async, so it joins `api/policy.json`'s `asyncExports` (REQ-DX-129).
   - **Results run elsewhere.** `RunOptions` gains the shard results, as S0 and S1 already arrive in `options.stages` (ADR-101). With them, S3 takes each declared shard's scenarios from its result, in the kit's own scenario order, and runs the rest itself. Only owner scenarios shard. The obligatory cases, fixtures and mutants, and S2, S4 and S6, stay in the main run.
   - **The rules.**
     - Without the option, `runStandalone` runs every scenario in-process. For a kit with no declaration or a valid one, its report is unchanged from today's, and every existing testkit test passes unchanged.
     - A declaration that names an id outside the kit's scenarios, or one id twice, fails S3 by a named assertion.
     - When a declared shard's result is not supplied, each of its scenarios is not-run `blocked`, with a reason code in T1's grammar. It never counts as a pass (ADR-101's rule for S0 and S1; REQ-KRN-227).
     - A supplied result that does not match the declaration fails S3 by a named assertion, never a pass. That covers a result for a shard the declaration does not hold, two results for one shard, another kit's result (two member kits of one part share `part`), and ids that differ. A declared shard with no result is the not-run case above.
     - A shard run returns, per scenario in kit order, its own assertion before any quarantine, and its namespace and envelope findings. The run that takes the results applies the kit's dated records at its own instant through the one path (kit.ts:316–353), and places each scenario's findings at its fixture's position (kit.ts:366–387), exactly as in-process.
     - **The merged report equals the unsharded one** in every member but `at` and `runtime`. That covers every stage record, every detail (name, outcome, not-run class, reason, `quarantined`, and order, the namespace and envelope assertions included), every knob record, `quarantines` and `summary`. Two cases are defined instead: a shard run that throws outside a scenario returns that fact, and the merge gives S3 `s3.contract kit-case-threw` alone, as in-process (kit.ts:545–547); and where S2's codes come from more than one child, their order is deliverable 3's.
   - **The version.** testkit moves to 0.10.0, a minor-position bump in 0.x, and `KIT_VERSION` with it. The literal alone sizes every testkit bump as breaking (T19's chain note), and new optional members on an exported interface size so too, as `tools` 0.2.0's did (chain notes, T68). Every testkit edge is `workspace:*`, so no range moves. `pnpm api` regenerates the report. Every report's `kitVersion` then reads 0.10.0; the ADR says so, and the equality in addendum 16 is with the unsharded run on the same testkit.
3. **CI-11a's child** (`tooling/kits/standalone.mjs`, `tooling/graph/example-run.mjs`).
   - **The run.** For a kit that declares shards, `runKit` transpiles the kit once. It runs each shard in its own child, concurrently, and then the main child, which takes the shards' results as input, as S0 and S1 are taken. It returns one report. A kit with no declaration runs in one child, as today, with its result unchanged. `runKit` keeps no per-part state. Each call runs one kit file's declared shards and its main child under that kit's own deadline and cap of 3, so T82c can run each member kit of a part through it, one kit after another, each possibly sharded. T82c's drafter reads this contract.
   - **The concurrency.** At most 3 children run at once, and never more than w or the declared shards. When the smallest of 3, w and the declared shards is 1, `runKit` runs the kit in one child, unsharded, as today.
     - w is T37a's per-task vitest worker count: the caller's `VITEST_MAX_WORKERS` when it is a positive integer, otherwise `chooseBound`'s derivation for the host (`tooling/bin/turbo.mjs`). That is 3 on this 12-CPU host.
     - T37a's split stays unchanged, and so do `--concurrency`, `VITEST_MAX_WORKERS`, `HENIOCHOS_TEST_BOUND`, `turbo.json` and every `test` script.
     - The ADR amends ADR-155's list (ADR-155 is not edited) and records that its trigger 'a ticket takes ownership of the children that tests spawn' fires for these children only.
   - **One deadline.** The whole kit run, shards and main child together, takes at most `KIT_CHILD_TIMEOUT_MS` (300,000 ms, unchanged) from the first child's start. Each child runs under what is left. No kit's run gets more time than a one-child run has today.
   - **The count.** The parent takes the shard count from the kit's own declaration: from the literal in `test/kit.ts`, read with the TypeScript parser tooling already uses, or from a short child. The worker chooses and records which. A miscount cannot pass, because a shard with no result is not-run (deliverable 2), so krn-221 cannot read the kit as passed.
   - **S2's probe covers every child.** A forbidden module, or ambient async context, loaded only in a shard child fails S2, as it would in one child today. Its `s2.module-load` details are the union of every child's codes, each once, in the main child's order and then each shard's in declaration order.
   - **A crash.** A child that prints no report, or that reports its own failure (`kit-run-threw`), fails the kit's run as one child's does today: `kit-run-crashed`, or that child's reason. It is never a not-run and never a pass.
     - When a shard child fails, the main child is not started, and the shards still running are ended.
     - The crash's cause carries ADR-266's fields: code, signal, status, ms and cap. It goes in the part's details and in krn-221's message, and never carries the child's output. Only for a kit that declares shards does the cause gain `child` (`main` or `shard <n>`). `causeText` is unchanged. The cause is the first failed child's, and its `cap` is that child's own timeout. Children the parent then ends are not named as crashed.
     - The finding record keeps its shape: `REQ-KRN-221`, the reason and the kit's path.
   - **A failed case** in a shard is in the merged report, so `kitOutcome` names it (ADR-263) unchanged.
   - **The callers.** `conformanceKitsCheck`, `parser-admission.mjs:41` and the tests follow `runKit`'s new form if it becomes async. ADR-255's call-site guard (`standalone.test.mjs`, "the kit child's cap") holds every kit child, main and shard, to the kit cap's deadline, and examples and censuses to `CHILD_TIMEOUT_MS`.
   - **The comparison switch.** A test-only parameter runs a declaring kit unsharded for the comparisons in AC4 and AC6. No caller passes it, and the guard holds that, as it holds `cap`. The guard's production list gains `tooling/kits/parser-admission.mjs`.
   - **Cleanup.** No temporary directory or child outlives the run, on any path, timeouts included.
4. **The package suite.** `kit.test.ts`'s one case becomes a main case plus one test file per declared shard, beside it in `test/`. Vitest's own forked pool, bounded by `VITEST_MAX_WORKERS`, then runs them as separate processes. These tests spawn no child of their own.
   - **The main case** runs, through `runStandalone`: S2, the obligatory S3 cases, the scenarios in no shard, and S4. The shard scenarios are left to their files. The worker chooses the form and records it, for example a copy of the kit whose scenarios are the main run's, with no declaration.
   - **Each shard file** runs its shard through deliverable 2's function. It asserts each of its scenarios passed, by id, with no namespace or envelope finding.
   - **The assertions.** Every assertion the case makes today is made across the files:
     - S2 to S4's details passed;
     - every scenario id, both grid ids, the four refusals and the teardown passed;
     - the three knobs passed, and S6 is not-run;
     - each report is valid, and each shard result matches its declaration, and the main report's summary passed.
   - **Each S3 scenario runs exactly once** through the runner across these files.
   - **A partition test** holds the files to the declaration: one file per shard, covering exactly the declared ids.
   - **Form.** Each new file imports `./no-network.js` first (`surface.test.ts`).
   - **The bounds.** Each case carries the bound of the case it splits from: 600,000 ms by T82's ruling 3, in that commit's comment form. No guard holds context's package bounds (ADR-271).
   - **The harness.** The package's `test` script stays `vitest run`, and no vitest config is added (ADR-155).
5. **Docs.**
   - testkit's README documents the declaration, the shard function and the option, inside `## Conformance kits`, under no new heading: `test/docs.test.ts` pins the headings' order, and DOC.3 reads it.
   - context's README kit line (:44) says that S3 runs in shards, and where.
6. **Records.** One ADR, the next free number after T82a's (expected ADR-273). It records:
   - the operator's two answers (addenda 15 and 16) and their option texts verbatim, the receipt times, and the decisions file's path and SHA256;
   - T82's ruling 3 and ADR-271 as the trigger;
   - deliverable 0's profile and projection, and AC6's times;
   - the partition and its basis;
   - the runner's shard form, which amends ADR-101: a verdict that enters S3 as S0 and S1 enter;
   - the CI form, which amends ADR-255 (one deadline over several children) and ADR-266 (the cause names its child), with the concurrency bound and how it relates to ADR-155;
   - the ceiling and the plain statement of "What it can and cannot buy" (Goal);
   - the alternatives (Notes);
   - a revisit trigger: the kit's critical path above two-thirds of its unsharded time at any measured load, or a new case that outweighs the summarising grid case.

   The run ledger and the PR also draft these for the coordinator:
   - a dated note on D-T76-2, whose compensating control names `packages/context/test/kit.test.ts` alone;
   - one chain-note line;
   - a ledger line that records the times, for the coordinator's and the operator's decision on restoring the 300 s bound (ADR-271) and the kit cap (ADR-267). This ticket restores neither.

## Out of scope

Each item is a limit with a stop rule. Where a limit would have to give, the worker stops, changes nothing further, and returns CHECKPOINT-READY T82b with the facts.
- **Bounds.** None moves:
  - `KIT_CHILD_TIMEOUT_MS` (300,000), `CHILD_TIMEOUT_MS` (60,000), `KRN_221_TIMEOUT_MS` (900,000), `WHOLE_TREE_TIMEOUT_MS` (600,000) and `TEST_TIMEOUT_MS` (120,000);
  - the kit case's 600,000 (ADR-271), and the pairing and grid cases' 300,000 (ADR-267);
  - every other bound.

  Stop if the work would need one moved. Restoring a bound is the coordinator's and the operator's later decision.
- **Cases.** None is removed, skipped, sampled, made cheaper or split. That rules out fewer repetitions, stubs, triggers, crash points, cells, variants or histories, and any changed case id; the summarising grid case stays one case. Stop if the partition needs any of these, or if a scenario's verdict differs between its shard and the in-process run.
- **context and contracts.** No change to `context`'s `src` behaviour, any body, schema or kind table, or `contracts`. In `packages/context/test/`, only `kit.ts`'s declaration and the kit's test files change. Stop if more is needed, for example a case that passes only when another runs first in its process.
- **Dependencies.** No new third-party dependency, devDependency or lockfile change: no `tsx`, and no pool or process library. No new graph edge: testkit stays on `contracts` only (T8's rules). Stop if one is needed.
- **T37a's bound.** No change to the wrapper's derivation, `--concurrency`, `VITEST_MAX_WORKERS`, `HENIOCHOS_TEST_BOUND`, `turbo.json`, any `test` script or any vitest config. Never more concurrent kit children than 3 or w, and no child spawned by a package test. Stop if the design needs any of these.
- **Shapes.** Unchanged: the `ConformanceReport`'s shape and `schemaVersion`, the case ids, krn-221's finding records and its details' members (beside the additive child name in a crash cause, deliverable 3), and LV-11's check-result record. Stop if the merged report cannot be made equal to the unsharded one beyond those two cases.
- **Other kits and checks.** Only `context` declares shards. The mechanism is generic, but no other kit's file changes. krn-221 still runs its kits one after another (the member kits of one part included), and running different kits at once is not this ticket.
- **Machine load** from other processes (no ticket owns it). ADR-254's REC.2 performance note (`assemble` serializes twice and re-scans history) stays REC.2's.
- **The operator's runner and hosted CI** (T106, T120): no change. The runner's w is its host's own.

## Acceptance criteria

- [ ] AC1 — Deliverable 0's profile, baseline and projection are recorded in the run ledger, each with its loads, on both Node lines, before any code. The probe is deleted. On each line, the best projected 2- or 3-shard critical path, start-up included, is at or below two-thirds of the unsharded time, or the worker has returned CHECKPOINT-READY T82b. *(deterministic · layer: engineered)*
- [ ] AC2 — The partition (deliverable 1). A test fails on each of these:
  - an id outside the kit's scenarios;
  - one id in two shards;
  - an empty shard;
  - the summarising grid case sharing its shard.

  The ADR gives the count and each shard's measured share. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The runner (deliverable 2), in testkit's tests.
  - **Equality.** A fixture kit with at least two shards has a passing scenario, a failing one, one that throws, one with no assertion, a quarantined failure with its dated record, a failure whose record is refused at the merging run's instant (an expired one), so `<id> quarantine` precedes it, and one whose fixture holds an event outside the namespace. Its merged report deep-equals its unsharded report in every member but `at` and `runtime`.
  - **The refusals.** A missing shard result makes its ids not-run `blocked`, and the summary is not passed. A mismatched result (another kit's result with the same `part` among them) and a bad declaration each fail S3 by name.
  - **No change without the option.** Every existing testkit test passes unchanged.
  - **The version.** testkit is 0.10.0, with `KIT_VERSION` equal, and the shard function is listed in `asyncExports`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — CI-11a's child (deliverable 3), in `tooling/test/`, each case at or below `TEST_TIMEOUT_MS` and off ADR-214's list. A fixture kit with shards, through `runKit`:
  - gives the report its unsharded run gives, but for `at` and `runtime`;
  - names a failing shard case in the part's details and in the krn-221 message (ADR-263);
  - names a shard child that exits 3, and one past an injected short cap, by child and by ADR-266's fields, as `kit-run-crashed`, with no output text and the main child not started;
  - fails S2 on a forbidden module loaded only in a shard child;
  - never runs more children at once than 3, w or the declared shards.

  A kit with no declaration runs in one child, with its result unchanged. ADR-255's guard holds every kit child to the kit cap's deadline, and examples and censuses to `CHILD_TIMEOUT_MS`. No bound constant changes. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The package suite (deliverable 4). Every one of today's assertions on the kit is made, and each S3 scenario runs once through the runner across the kit's test files. The partition test fails on a shard with no file, and on a file whose ids differ from the declaration. Each case carries 600,000 ms. The `test` script is `vitest run`, with no vitest config added. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The times after, on the final tree, on each Node line, with each run's start and end loads. The run ledger and the PR body record:
  - at least three pairs of the real context kit through `runKit` on each line, unsharded (the comparison switch) and sharded, alternating which form runs first, each run with its start and end loads, with each pair's reports equal but for `at` and `runtime`, and each child's time;
  - the kit's test files run alone before and after, each file's time, and the same in the gate's matrix;
  - krn-221's time;
  - the peak count of kit children and of node processes seen at once, with the loads.

  ADR-255's and ADR-267's revisit triggers are recorded if they fire. ADR-271's ("or the speed-up ticket landing") fires by definition when this ticket lands, and is recorded with the times line (deliverable 6). Nothing stops on a trigger. **Stop:** if, on either line, the median of the sharded-to-unsharded ratios is above 0.75, return CHECKPOINT-READY T82b with the pairs, before the gate. *(deterministic · layer: engineered)*
- [ ] AC7 — The ADR (deliverable 6) records each item that deliverable lists. The run ledger drafts the D-T76-2 note, the chain-note line and the times line for the coordinator. *(agentic · layer: engineered)*
- [ ] AC8 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with krn-221 reading `context` as passed;
  - `pnpm api` drift and semver (testkit's move as sized);
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. This is a run-time insert, and no requirement id is indexed to it. It changes how the kit runs, not what it covers (Notes, "Related ids").

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **live-first acceptance**: a not-run stays a not-run, a crash stays a failure, and no load failure is accepted by rerunning;
- **library of parts**: testkit stays a library on `contracts` alone, and the kit loads only public entry points (S1);
- the **public-API conventions** (T2): testkit's new export, its API report and its async declaration;
- the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (deliverable 6), with no shared-decision id. Its consumers are T106 and T121 (CI-11a on the runner) and any later kit that declares shards.
- **Related ids, not stamped.** CI-11a's kit run is REQ-KRN-221 (T19's), and STATE-PRES-1 at the context kit's S3 is REQ-KRN-539 (T76's). Both keep every case, under the same ids, in the one S3 stage, so this ticket adds nothing either row needs. Stamping either as a part would claim work the change does not do, and would add a reqindex warning. The ADR names them as related, not stamped, as ADR-155 did.
- **Shared decisions consumed:** SD-048 (T19), and SD-045 and SD-047 (R9's child runner). Re-confirm them.
- **Why this form** (the ADR's alternatives):
  - **A merge in tooling, with testkit unchanged.** Shard children would run a stripped kit and tooling would splice details. That copies the runner's S3 rules (quarantine, event order, folds) outside the runner, and a stripped kit fails `s3.refusal` with `refusal-case-missing`. Rejected: one merge path, in the runner, tested once.
  - **A pool child or grandchildren, with `runKit` kept synchronous.** Children outlive a killed parent unless each handles signals, and S2's probe would have to gather loads across a process tree. Not preferred.
  - **Splitting the summarising grid case** into per-stub or per-trigger cases. It changes case ids and D-T76-2's closing check, and the operator chose shards only (addendum 16).
  - **Raising bounds again, or a cheaper battery.** The first is ADR-267 and ADR-271's road. The second was ruled out at T76a (ADR-255).
- **Why both places.**
  - The package suite's gain comes from vitest's existing bounded pool, so it adds no process.
  - CI-11a's gain needs concurrent children. They sit outside T37a's bound as every `runInChild` child does (ADR-155), and this ticket caps them at 3 of one kit's children at once, and never more than w.
  - CPU work is unchanged beyond each extra child's start-up. The peak rises from one kit process to at most 3, for about half as long, and the worker records it with the loads (ruling 0, point 2).
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, as T82 and T82a leave them;
  - T82a's ADR number (T82b's is the next free one after it), and `kit.test.ts:52`'s 600,000 with ADR-271's comment;
  - krn-221's loop at standalone.mjs:414, which T82c changes after this ticket;
  - testkit's version, still 0.9.0 at 2ac506f.
- **Hints from earlier gates** (not requirements):
  - The child's input travels inside the `-e` argument (example-run.mjs:129–137), under the OS's argument limit. Pass the shard children's probe verdicts to the main child, not their module lists.
  - The prelude's `say` writes with a callback and then exits (:87). An async parent reads each child's stdout to its close.
  - A not-run reason code needs a class, and a kit assertion's reason is a reason code (`REASON_CODE`; chain notes, T17).
  - `blockTrace`'s memo (state-pres.ts:790–792) is per process. Cases that share it in different shards each compute it once, and the result is deterministic.
  - Vitest's per-test timer starts when a test starts, so a shard file queued behind other files is not timed for its wait.
  - A tooling case over 120 s needs ADR-214's list. Keep these cases on fixture kits, well under it.
  - testkit's `docs.test.ts` pins its headings (:71–72). Add text inside `## Conformance kits`.
  - Name binaries by absolute path, and never use `npx` or a package-manager exec (chain notes, T69). A final gate wants about 12 GiB free (chain notes, T61).
