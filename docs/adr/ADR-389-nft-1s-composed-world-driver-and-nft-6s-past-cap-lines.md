# ADR-389: NFT-1's driver on the composed world, and NFT-6's past-cap cases and lines

- **Status:** Accepted
- **Date:** 2026-12-12
- **Ticket:** T99a
- **Requirement ids:** REQ-ARCH-909 (spec :1205), stamped for NFT-1's measurement (decisions 1 to 4); REQ-ARCH-911 (:1207), stamped for NFT-6's cases and lines (decisions 5 to 7). Both stay indexed to T99. NFT-2's line and NFT-5's stay T99's (ADR-387); NFT-3 and NFT-4 are T99b's.
- **Spec:** X3 §9's NFT-1 and NFT-6 rows (:625, :630), as §14.2's targets give them through T99's `NFT_TARGETS`. No spec change, no package source, version or export change. Consumes ADR-387 (T99's report, `judgeNft` and `checkNftReport`), ADR-388 (FIX.5), ADR-380 (T97a's report form) and ADR-381 (T97b's gated case).
- **Consumers:**
  - T99b: the 200-step memory figure for NFT-4's line (decision 4), and the moved-items row D-T99-5, which it flips;
  - T100: the latest dated report per line, T99a's for NFT-1 and NFT-6;
  - T101: nothing from this record (LV-01 observes REQ-ARCH-910, T99b's);
  - T102 (D-T99-3, LV-03): NFT-6's lines, beside T99's NFT-5 line;
  - T106 (D-T99-1, LV-11): the driver, run alone by its `COMMAND`, and the builder;
  - T121: both measured parts, at GATE-LIVE-1;
  - REC.2: D-T99a-1's readings (decision 7).
- **Evidence:** `packages/reference-agent/test/nft1.test.ts` (the driver, its short-run case and its committed-record case), `packages/reference-agent/test/nft-lines.ts` and `nft-lines.test.ts` (the builder and its checks), the four past-cap cases, the record `docs/build/reports/T99a-nft1-macos.json` and the report `docs/build/reports/T99a-nft-macos.json`; the mutants M1 to M3, K1, K2, L1, L2, A1, A2, E1, E2 and B1 to B4, run and never committed (the run ledger and the PR body name each kill).

## Context

T99 landed NFT-1 and NFT-6's operations page as not-run `measured-by-t99a` (ADR-387), and the coordinator's ruling 1 for T99 moved NFT-1's measurement and NFT-6's past-cap half here, after FIX.5. NFT-1 is the per-step overhead of a composed run: the product's own time between model answers, less model and tool time. NFT-6 asks that every bounded queue or page refuses or records loss at its cap. Three things shape the record:

- T99's `judgeNft` judges one timing condition, and `checkNftReport` takes several lines on one target and is met only when all are;
- the composed world is the only place where the reference agent's whole run turns on one SQLite store, and it loads its sibling helpers only under vitest's resolver;
- `default@1` caps a run at 100 steps and 150 model calls, so a 200-step run needs raised ceilings through a test-tree path.

## Decision

1. **The workload.** One scripted coding run of 200 model steps on `composedWorld`: 199 answers each naming one `shell` call in argv form (`/bin/sh -c "echo <n>"`), whose exit the fixture exec answers as data, then a final text. The world is opened `check: true` on the host clock (`{ now: () => Date.now() }`), and its `output.definitions` gives the coding definition with `plan.bindings.envelope` `{ profile: "default@1", set: { budget: { steps: 256, model_calls: 256 } } }` beside the shipped conversation definition and `schemas`. The driver reads the store's settings before the run and the run's recorded settings after it, and fails unless they read `wal`, `FULL` and `fullfsync`; the record keeps them with the store's `durability` and its mode, `sqlite-wal-full-fullfsync`. A run that ends early (any terminal before the 200th answer, a compaction request the script does not hold) fails the driver; the script is never padded.
2. **The marks.** `composedWorld` gains one additive option, `marks(mark)`, called with `request` and `answered` around each scripted model answer and `exec` and `executed` around each fixture exec. With no `marks` the world is as landed. A step's sample is the time from answer k's `answered` to request k+1's `request`, less the `exec` to `executed` intervals inside it: 199 samples a run. The run's head (start to the first request) and tail (the last answer to the terminal record) are recorded apart, outside the statistic. RSS is read at each mark, before the timestamp for an opening mark and after it for a closing one, so no read lies inside a sample.
3. **The design.** One warm-up run, then N = 5 measured runs, each on a fresh world in the same vitest worker, sequential. The record is T20's (`timingRecord`, basis `monotonic-real`): one condition a measured run, `nft1.run-1` to `nft1.run-5`, each with its run's 199 samples; the warm-up run's 199 steps are `nft1.run-1`'s warm-ups (iterations 1 to 199, then its samples 200 to 398), and runs 2 to 5 keep `warmups: []`. `workload.parameters` is `{ steps: 200, runs: 5, warmupRuns: 1 }`; the collection is `isolated` in the committed record and `parallel-suite` in the short run. No store read is made while a run moves: the driver waits on its answer count, reads the store only after 30 s with no mark (to fail an early end), and after the last answer reads the run's records by pages of 1,024 with `after` until its terminal one. Beside the statistic it records each run's events and commit groups against R2's 2,412 and 887, the store's settings, and each run's RSS peak and steady (the median of the second half of its marks).
4. **Its run.** `runNft1(o)` is exported. The case "writes the committed record" runs only when `T99A_NFT1_OUT` names an absolute path, and writes `{ recordedAt, load, swap, store, record, events, groups, rss }` with load from `os.loadavg()` and swap from `/usr/sbin/sysctl -n vm.swapusage`, and no verdict. `COMMAND` runs it alone on the toolchain's Node 26 with `--testTimeout=1800000`: a 200-step run took about 150 s in the probe, so six runs pass the suites' 120 s bound (ADR-197). The bound is the command's only; every suite case keeps 120 s, and suite runs show the case skipped. The 200-step memory figure T99b's NFT-4 line takes is this record's `rss`: the vitest worker's resident set at the step marks, which holds the test runner, runs the fixture backend and transport and can miss a peak between marks, so it is not an upper bound on a kernel process.
5. **The past-cap cases.** Each overflows its cap five times, each by a different amount, reads the exact registered outcome, and holds a control at the cap; no package source changes:
   - the engine pages (`kernel/test/c0-runs.test.ts`): `runs/list`, `runs/events` and `runs/receipts` at `limit` 1,025, 1,026, 1,100, 2,048 and 65,536 answer `engine/invalid_params`, refusal `invalid_params` at `["params"]`, with no page; 1,024 answers a page;
   - the ledger group (`ledger/test/content.test.ts`), on the memory and SQLite stores: 65 to 69 drafts are refused `envelope_invalid` at index 64, `detail.code` `group_over_limit`, and the store's count is unchanged; 64 commits;
   - the release chunks (`authority/test/release.test.ts`): past the decision's 4, rounds of 1 to 5 further chunks are each refused `limit_exceeded` and zero-filled, and the 4 admitted chunks are delivered intact;
   - the broker batch (`egress/test/broker.test.ts`): under vitest's fake timers for `setTimeout` and `clearTimeout` only, 33 to 37 observations arrive as a group of 32 at the bound and one of the rest at the broker's `flush` op, with sequence numbers 1 to n and no `egress.journal.gap`; 32 is one group. The loss path is S3's `broker/journal-gap-recorded`, cited.
6. **NFT-6's lines, in T99's line form outside `judgeNft`.** `judgeNft` judges only a timing condition, so `nft-lines.ts` writes each NFT-6 line itself (ADR-387's revisit trigger, "a check this record does not have"): a C0 target `max`, its limit the cap, platform `any`; `part` the cap's package; `samples` the case's overflows and `warmups` 0; `observed` the largest count the part accepted, as the case asserts it; its verdict from one function, `nft6Verdict`, `met` only when `observed` is within the limit and `held` otherwise, which `checkNftReport` re-checks. A cap whose case overflows at least five times is measured: the three run pages, the ledger group, the release chunks, the broker batch, and the headless output's delta share (4), whose landed case (`headless-output.test.ts:121`) drops six deltas past the share, each counted. Every other C0 queue or page in the contract's list is not-run, its source the landed case or S4 stage it relies on: `skipped` (`under-five-overflows`) with a case, `blocked` (`needs-real-backend`) without one (the interactive pipe). T99's `operations-page` target is not-run `skipped` (`no-c0-operations-list`). NFT-6's claim is therefore not-run, never met on a partial census. NFT-1's two macOS lines become ten, one per measured run and target, cells `nft-1.<target>.darwin-arm64.run-<n>`, each `judgeNft` over that run's condition; the builder refuses fewer than five runs (`nft1_runs_insufficient`) and a record whose warm-up run is counted as measured (`nft1_warmup_counted`), and writes nothing unless `checkNftReport` accepts the report.
7. **The readings for D-T99a-1** (REC.2 rules each): the start-up sweep's discarded truncation report; the interactive pipe's back-pressure with no case; the stream's unrecorded heartbeat drop; landed cases at a configured cap with one overflow, and X3's queue age not recorded at C0; the one-shot output's 8 MiB cut marked only by its length; the operations page with no C0 surface; `approvals/list` unpaged; and the measured NFT-6 lines as case-backed records outside `judgeNft`.

## Consequences

- NFT-1 has a measured record on the named Mac (Apple M3 Pro, macOS 23.4.0, Node 26.13.0; recorded 2026-12-12T23:22:36Z, 911 s, on AC power, with no sleep in the window). Every one of the ten lines is held: X3's medians across the five runs are p50 666.8 ms [650.6–670.8] and p99 1,809.9 ms [1,780.7–1,870.1], against 5 ms and 20 ms. The per-step overhead grows with the run, from about 0.1 s at the first steps to about 1.8 s at the last, so the p99 is the run's tail. Each run records 4,614 events in 4,407 commit groups, against R2's 2,412 and 887: nearly every record commits alone. Both are findings for the coordinator, not for this record to explain.
- The 200-step memory figure T99b takes is the warm-up run's: peak 1,707 MiB, steady 1,108 MiB. The measured runs' peaks rise from 2,289 MiB to 3,077 MiB, so the worker's resident set grows across the runs it holds (the worlds' cleanups run at the case's teardown; the cause is not measured here), and only the warm-up run's figure is one world's. Read inside this decision's envelope (decision 4), NFT-4's 200-step line is held against 300 MiB.
- The record runs the fixture backend and the scripted transport: the real backend's per-exec cost is NFT-5's, so NFT-1 measures the kernel, ledger and composition between answers, not a model or a box.
- The past-cap cases pin each cap's exact outcome, so a looser outcome or a removed guard fails them where a `!ok` reading would pass.
- NFT-6's measured lines carry a count that a case asserts, not a timing sample; their verdict lives in one function with its own case and mutant. A `judgeNft` that judged counts would replace it.
- The headless delta share is a seventh measured line beyond the contract's six, because its landed case overflows six times; it is a point for the coordinator.
- The committed-record command takes 30 minutes at most, not the suite bound; T106's LV-11 run reruns it over the built packages.

## Alternatives considered

- **Plain node, T97a's own form.** It cannot load `composed-world.ts`' `.js` sibling imports; rebuilding the world from package entries is about 300 raw lines more.
- **One pooled condition for the five runs.** `judgeNft` would judge pooled samples, which X3 §9 does not; one condition a run keeps each run's line.
- **Reading the store to wait for the run.** A probe that read the whole run on each idle turn spent most of its time in those reads and held about 2.7 GB by run 2; waiting on the marks keeps reads out of the run.
- **The suite bound for the committed run.** Six 200-step runs do not fit 120 s; splitting the record across cases would break one worker's sequence.
- **A not-run line for the delta share.** Its case overflows six times, so the contract's rule makes it measured; leaving it not-run would understate the census.

## Revisit trigger

Reopen if any of these happens:
- `judgeNft` or `checkNftReport` gains a count judgement, so NFT-6's lines can be judged there;
- REC.2 rules on D-T99a-1;
- the composed world gains a real backend or a production transport, so the record's envelope changes;
- X3 §9's statistic, envelope or N changes, or §14.2's NFT-1 or NFT-6 targets do;
- a C0 part gains an operations list, or a cap in the list gains or loses a case.
