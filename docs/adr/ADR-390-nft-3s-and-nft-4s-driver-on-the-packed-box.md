# ADR-390: NFT-3's and NFT-4's driver on the packed box, and their lines

- **Status:** Accepted
- **Date:** 2026-12-13
- **Ticket:** T99b
- **Requirement ids:** REQ-ARCH-910 (spec :1206), stamped for NFT-3's and NFT-4's measurement on the named Mac. It stays indexed to T99; LV-01 (T101, T121) observes the row (D-T99-2).
- **Spec:** X3 §9's NFT-3 and NFT-4 rows (:627–628), as §14.2's targets give them through T99's `NFT_TARGETS`. No spec change, no package source, version or export change. Consumes ADR-387 (T99's report, `judgeNft` and `checkNftReport`, and its revisit trigger), ADR-388 (FIX.5), ADR-389 (T99a's builder and decision 4's figure), ADR-373 (T95c's packed box) and ADR-381 (T97b's gated case).
- **Consumers:**
  - T100: the latest dated report per line, T99b's for NFT-3 and NFT-4;
  - T101: LV-01's composed run observes REQ-ARCH-910 and is the 200-step line's leg (D-T99-2);
  - T106 (LV-11): the driver, run alone by its `COMMAND`, and the builder's `--insert T99b`;
  - T121: the measured part, at GATE-LIVE-1;
  - REC.2: D-T99b-1's two readings (decisions 4 and 5).
- **Evidence:** `packages/reference-agent/test/packed-box.ts` (the box), `packed.test.ts` (its cases over it), `test/fixtures/cold-start.mjs` (the start), `test/nft34.test.ts` (the driver, its short-run case, its committed-record case and its shape case), `test/nft-lines.ts` and `nft-lines.test.ts` (the builder's T99b lines and their checks), the record `docs/build/reports/T99b-nft34-macos.json` and the report `docs/build/reports/T99b-nft-macos.json`; the mutants O1, P1, W1, R1, S1, X1 and H1, run and never committed (the run ledger and the PR body name each kill).

## Context

T99 left NFT-3's and NFT-4's five macOS lines not-run `measured-by-t99b` (ADR-387), and the coordinator's ruling 1 for T99 moved their measurement here, after T99a. NFT-3 is cold start to Engine ready on the C0 composition from the packed artifacts, with the ledger opened and the keystore unlocked; NFT-4 is resident memory per role. Four things shape the record:

- the supervisor emits no event when a role or the composition reads ready, and the engine's `health()` exists only once its start has answered;
- the C0 roles live in two processes: the store and the engine in the kernel process, custody (with the broker) in T94a's sidecar;
- T99's `judgeNft` judges only a timing condition, and NFT-4's targets are in MiB;
- the ticket is offline-only, under rule 5 of T99's worker START: no network, no real sandbox execution, no privileged command.

## Decision

1. **The shared box.** `packed.test.ts`' packing moves unchanged to `packed-box.ts`: `env(home)`, `NODE` (`--import ./denial.mjs`), `PACKED`, `manifestOf`, a realpath'd box under the temp root (`newBox`), the pack and `/usr/bin/tar` extraction under `COPYFILE_DISABLE=1`, the realpath links and the fixture copy (`fill`), and `alive`. `packed.test.ts` imports them, with its cases and titles unchanged.
2. **The start and its ready.** `fixtures/cold-start.mjs` is `first-run.mjs`' C0 local profile (custody `kek-file`, store `sqlite`, engine `embedded`) run as a fresh `node` from the box under T95c's denial. It captures the composition through `createReferenceEngine`'s `createComposition` binding, wrapping `createLiveCoreComposition` unchanged, and reads `status()` on each `setImmediate` turn, never a timer: each role's first `ready` and the composition's `ready` are `performance.now()` instants from the process's time origin. NFT-3's sample is the composition's ready instant. The fixture reports whether the ledger's and the keystore's files existed before its start, the durability mode, its own memory, the sidecar's pid and the denial's records in one JSON line, then holds until the test writes one line to its stdin, and drains and exits; it is never signalled.
3. **The driver.** `runNft34(o)` is exported: 3 warm-up starts, then N = 20, sequential, each a fresh process on one state root that the first warm-up start creates. The samples are T20's (`timingRecord`, basis `monotonic-real`), condition `nft3.warm`, `isolated` in the committed record and `parallel-suite` in the short run. Beside the record: each role's instant and the test's spawn-to-line time (`ready`), and per start the kernel process's RSS at ready, after 256 idle event-loop turns (steady) and its `maxRSS` high-water mark (peak), with the custody child's RSS by `/bin/ps -o rss=` while the fixture holds, its `ppid` the fixture's pid (`memory`, in bytes). The case "writes the committed record" runs only when `T99B_NFT34_OUT` names an absolute path, writes `{ recordedAt, load, swap, record, ready, memory }` with no verdict, and runs alone by `COMMAND` on the toolchain's Node 26 with `--testTimeout=1800000` (ADR-389 decision 4's form; every suite case keeps 120 s).
4. **NFT-3's lines.** Two a target. The warm line (`….darwin-arm64.warm`) is `judgeNft` over `nft3.warm`, qualified with its envelope. The cold-cache line (`….darwin-arm64.cold-cache`) is not-run `blocked`, reason `cold-cache-needs-privileged-purge`: a cold file cache needs a privileged purge or a reboot, which the host-safety rules forbid. The warm line is its compensating control, and D-T99b-1 carries it to REC.2.
5. **NFT-4's lines, in T99's line form outside `judgeNft`.** Under ADR-387's revisit trigger ("T99a or T99b needs a target or a check this record does not have"), as T99a writes NFT-6's (ADR-389 decision 6), `nft4Line` writes each measured line: `samples` and `warmups` the starts kept and discarded; `observed` in MiB by nearest rank, as T99's statistic: `engine-rss-idle` the p50 of the kernel process's steady RSS, `custody-rss` the largest custody RSS. The verdict comes from one function, `nft4Verdict`: `met` only when `observed` is within the limit, `held` otherwise, which `checkNftReport` re-checks. Each line's qualification names its phase: idle after the start, with no run. The 200-step line (`engine-rss-run`) is not-run `blocked`, reason `200-step-run-needs-model-and-sandbox`, by `judgeNft`'s not-run form, its source T99a's record. Its qualification quotes T99a's warm-up run (`rss.warmup.peak` 1,789,444,096 bytes, 1,707 MiB; steady 1,108 MiB) in ADR-389 decision 4's words and never judges it against 300 MiB. ADR-389's Consequences read that figure held against 300 MiB; this record does not, since one world's worker figure is neither X3's N ≥ 5 runs nor the kernel process. The measured runs' peaks (2,289 to 3,077 MiB) are not one world's and are not used. D-T99b-1 carries the line, with LV-01's composed run (D-T99-2) as its leg.
6. **The report.** `nft-lines.ts --insert T99b` builds `docs/build/reports/T99b-nft-macos.json` with `t99bReport`: T99a's committed report, its five `measured-by-t99b` lines replaced by the lines above, every other line kept as T99a committed it, written only once `checkNftReport` accepts it. `t99aReport`, T99a's report and T99a's checks are unchanged; the command refuses any insert but `T99a` and `T99b`.

## Consequences

- NFT-3 and NFT-4 have a measured record on the named Mac (Apple M3 Pro, macOS 23.4.0, Node 26.13.0; recorded 2026-12-13T00:40:37Z, 16 s, on AC power, with no sleep in the window). Warm cold-start p50 502.2 ms and p99 519.7 ms, against 300 ms and 600 ms: p50 held, p99 met, so NFT-3's claim on darwin-arm64 is held. Custody and the store read ready on one turn at about 330 ms, and the engine about 170 ms later.
- The kernel process's steady RSS is 155.3 MiB at p50 against 150 (held); the custody child's largest is 96.2 MiB against 80 (held). NFT-4's claim on darwin-arm64 is held. Both are findings for the coordinator, not for this record to explain.
- The figures are a warm file cache's on an existing state root: a first start on an empty root, and the cold cache, are not measured.
- The custody child is read once per start by `/bin/ps` while idle, so its line is a current resident set, not a high-water mark; its peak over a run is LV-01's.
- NFT-4's measured lines carry a resident set, not a timing sample; their verdict lives in one function with its own case and mutant. A `judgeNft` that judged memory would replace it.

## Alternatives considered

- **A timer poll of `status()`.** It adds the timer's granularity to every sample; a `setImmediate` turn reads the flip in the turn it happens.
- **The engine's `health()` as the ready instant.** It exists only once the start has answered, after the supervisor reads ready, so it measures the answer, not the readiness.
- **A fresh state root per start.** It measures creation, not "ledger opened, keystore unlocked" (X3 §9); the first warm-up start creates the root and is discarded.
- **Reading custody's memory from the fixture.** The fixture's own `memoryUsage` is the kernel process's; a separate `/bin/ps` read, whose parent is checked, keeps each role in its own process.
- **Taking T99a's figure as a held line.** `checkNftReport` refuses a measured line under 5 samples, and one world's worker figure is not the kernel process; the line stays not-run.
- **Signalling the fixture after its line.** A kill skips the drain and leaves the sidecar to its IPC loss; the stdin hand-off lets it close.

## Revisit trigger

Reopen if any of these happens:
- `judgeNft` or `checkNftReport` gains a memory judgement, so NFT-4's lines can be judged there;
- REC.2 rules on D-T99b-1;
- the supervisor or the composition gains a ready event, so the poll can go;
- the C0 roles' processes change (custody leaves the sidecar, or the store or the engine leaves the kernel process);
- X3 §9's statistic, envelope or N changes, or §14.2's NFT-3 or NFT-4 targets do.
