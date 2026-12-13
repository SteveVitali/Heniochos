# T99a — NFT-1's per-step driver on the composed world, and NFT-6's past-cap cases

- **Sequence:** 100b of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T99 (landed, close c738b996) and FIX.5 (landed, close 1ffdac80), with T99's own (T72, T95, T97, and their run-time inserts by T99's notes); T17, T20, T95a.1, T96c, T97a, T97b
- **Run:** `implement-spec spec=docs/tickets/100b_T99a__nft1-driver-and-caps.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 700 changed lines excl. generated/fixtures (the coordinator's drafter START for the T99 split; ADRs, records and committed measurement reports under `docs/build/reports/` not counted; read at up to 1.75 times its figure, about 1,225, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the first of T99's two run-time inserts, at chain row 100b, after FIX.5 (row 100a) and before T99b (row 100c, inserted at this ticket's close) and T100.
- **The coordinator's ruling 1 for T99** (points 1 and 8) kept T99's report, its judgement and check, and its NFT-2, NFT-5 and seeded-regression lines (ADR-387), and moved here:
  - deliverable 1's measurement: NFT-1's per-step driver over the reference agent's composed world on the named Mac, AC1's per-envelope runs;
  - deliverable 3's NFT-6 half: AC3's past-cap cases and their report lines, the missing past-cap case on the `runs/list`, `runs/events` and `runs/receipts` pages among them;
  - REQ-ARCH-909's and REQ-ARCH-911's PR stamps for those parts.
- **T99b** takes NFT-3 and NFT-4 (deliverable 2, AC2, REQ-ARCH-910). T99's report (`docs/build/reports/T99-nft-macos.json`) stays as committed, with these lines not-run `blocked`, each naming its insert (`measured-by-t99a`: NFT-1's two macOS lines and NFT-6's operations page; `measured-by-t99b`: NFT-3 and NFT-4).
- **The gap this ticket closes.** No NFT-1 figure exists on the product (X3 §9 cites only R2's ledger component), and three engine pages have no case past their cap.

**What this ticket does.**
- **The NFT-1 driver** (deliverable 1): a 200-step scripted coding run on the composed world, per-step non-model, non-tool wall time on T20's record, N ≥ 5 runs after a warm-up run, its record committed once from outside the suites.
- **The past-cap cases** (deliverable 2): each C0 cap the census finds without an exact past-cap case gets one, reading its registered refusal or recorded loss.
- **The report** (deliverable 3): a new dated NFT report through T99's `checkNftReport`, with NFT-1's macOS line and every NFT-6 line.
- **The records** (deliverable 4): ADR-389; D-T99-5 noted; D-T99a-1 opened.

**What follows.** T99b, inserted at this ticket's close, then T100.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, cited by path and SHA256):
  - **Ruling 1 for T99,** `docs/planning/work/_coordinator/2026-12-12-T99-ruling-1.txt`, SHA256 `56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0`: the cut (point 1), the not-run classes and the testkit-local ids (point 2), the rows (point 4), ADR-387's consumers (point 5), moved text is not a gap (point 8).
  - **T99's plan check,** `docs/planning/work/BUILD/returns/T99-plan-check-1.md`, SHA256 `175e5cb4da6cd0455cdd280775554fa9429a9a4b912d0a6597e224d05661b9a8`: NFT-1's design, the report form and the NFT-6 list (inputs, not rulings).
  - **The drafter START for the T99 split,** `docs/planning/work/_coordinator/2026-12-12-T99-split-drafter-start.txt`, SHA256 `372ef93d692e6c6b63ccc8384e80dd5e8eabff1054cdad0c44bcea8d2a21ed74`: its rulings 1 to 7.
  - **T99's worker START,** `docs/planning/work/_coordinator/2026-12-12-T99-worker-start.txt`, SHA256 `438fc332202529beb40a5a2f8e0aa3e9aba109245d69141570ff10d4f4b471b3`: rule 5 (host safety); the gate's forms.
  - **Ruling 1 for the T99 split,** `docs/planning/work/_coordinator/2026-12-12-T99-split-ruling-1.txt`, SHA256 `a29c338e0be9ee125f5878a7dfb833fd9a60051e489bd18d843757a3d64794ca`: review 1 accepted with C1 to C4; the one-shot output cap a reading (point 2); new measurements on Node 26 (point 3); NFT-1 one line per run (point 4); the re-anchors (point 8).
  - **The coordinator's rulings on this insert's reviews,** each named at the insert; the review record is `docs/planning/reviews/<DAY>_insert-T99a/`.
- **The records** (committed): T99's run ledger, PR body and report, and ADR-387; FIX.5's run ledger and ADR-388 (its minted environment); ADR-380 (T97a's NFT-5 form), ADR-381 (T97b's gated record under vitest); T72's NFT-2 record and its `packages/ledger/test/nft2.ts`.
- **The contracts** (committed): T99's (deliverables 1, 3 and 4, AC1, AC3, AC5 and its notes; the split is recorded in ADR-387 decision 1 and D-T99-5, and T99's contract has no amendment note for it); FIX.5's (the minted environment's scope).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin): [REQ-ARCH-909](../2_canonical_spec.md#req-req-arch-909) (:1205) and [REQ-ARCH-911](../2_canonical_spec.md#req-req-arch-911) (:1207), with their Appendix A rows (:5089, :5091); [§14.2](../2_canonical_spec.md#s14-2) (:4865–4874).
- **Design notes:** `docs/design/X3_*.md` §9 (:618–631, NFT-1 and NFT-6) and the row anchors (:1655, :1657).
- **Code** (cited at 1ffdac80, FIX.5's close; § Notes, "What this ticket builds on").
- **`DEFERRALS.md` rows** (each in full, with every dated note): D-T99-1, D-T99-3, D-T99-5; D-T72-2 (read only).
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, `§ Requirement-ID → ticket index` (REQ-ARCH-909, -911) and `§ Plan extensions` (this insert's line).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`; a living file, so it takes no pin): the sections for T17, T20 (timing), T72, T95a.1, T96c, T97a, T97b, T99, FIX.5 and "Records".

## In scope — deliverables

1. **The NFT-1 driver** (T99's deliverable 1, measurement; REQ-ARCH-909), `packages/reference-agent/test/nft1.test.ts`, in T97b's gated form (ADR-381), since the composed world loads its siblings only under vitest's resolver.
   - **The workload.** One scripted coding run of 200 model steps on `composedWorld` (`test/composed-world.ts:349`): 199 answers each naming one tool call that the fixture exec answers (`answer`, :151; `createFakeExec`, :297), then a final text. The store is the world's SQLite store, durable (WAL, `synchronous=FULL`, `fullfsync=ON`; `packages/ledger/src/sqlite.ts:6`, :105); the driver reads its recorded settings before measuring and fails on any other.
   - **The ceilings.** `default@1` caps `steps` at 100 and `model_calls` at 150 (`packages/budget/src/profiles.ts:27–28`). The run takes a test definition through the world's `output.definitions` (T96c) whose ceilings admit 200 steps. Its run settings name `default@1` with `set` overrides for `steps` and `model_calls` (`packages/contracts/src/sources/compose.ts:214–217`; `packages/sdk/src/defaults/coding.ts:48–52`, :206), and the world's `output` gives `schemas` beside `definitions` (`composed-world.ts:261–264`). The world is opened `check: true` (`composed-world.ts:240`, :286, :381; `CHECK`, :41), so verify's test command exists, and each tool call is `shell` in `packages/reference-agent/test/diff-view.test.ts:28`'s argv form (`/bin/sh -c …`), whose exit the fixture exec answers as data (`packages/tools/src/shell.ts:7`). The world runs on the host clock through its `clock` option (`composed-world.ts:253–254`, :427), `{ now: () => Date.now() }`, as the product does: on the default stepped clock (`test/support.ts:78–81`, :184; a second a read) the run's `turn_wall_ms` (30 minutes, about 1,800 reads) passes before step 200 (`packages/budget/src/profiles.ts:33`; `packages/budget/src/guard.ts:533–552`). Each world is drained by a deadline read from that clock, never `LATER`. The script answers every request: a compaction request (the definition's `compact` component, `packages/sdk/src/defaults/coding.ts:110–120`) or any other it does not hold ends the run, which the driver fails on, never padding the script. If no test-tree path raises the ceilings, stop and return (§ Notes, "Settled at the re-anchor").
   - **The marks.** `composedWorld` gains one additive option, `marks`, whose callback the transport (:392–397) and the fixture exec call before and after each answer, with T20's `monotonicClock`; with none, the world is as landed (about 12 lines, as T97a's `real` gained additive options).
   - **The sample.** A step's overhead is the wall time from model answer k's end to request k+1's start, less the fixture exec's intervals inside it: 199 samples per run. The run's head and tail are recorded apart, outside the statistic.
   - **The design.** One warm-up run, discarded and counted, then N = 5 measured runs, each on a fresh world in the same worker, sequential. The record is T20's (`sampleTiming`'s form, `timingRecord`, basis `monotonic-real`), laid out as T99's `judgeNft` reads NFT-1 (T99's as built at c738b996: `judgeNft` judges one condition's samples, `packages/testkit/src/nft.ts:182`). The record holds one condition per measured run, `nft1.run-1` to `nft1.run-5`, each with its run's 199 samples; the warm-up run's 199 steps are `nft1.run-1`'s warm-ups (iterations 1 to 199, phase `warmup`, then its samples 200 to 398), and runs 2 to 5 keep `warmups: []` with samples 1 to 199, the form T20's `TimingCondition` takes (`packages/testkit/src/timing.ts:212–215`) and `checkTimingClaim` accepts (warm-ups first, numbered without a gap, at least 5 samples: :367–391); so run 1's lines give 199 warm-ups and the others 0, each of runs 2 to 5 qualified as following the warm-up run in the same worker, and the warm-up run is counted once; every condition takes one `collection`, `isolated` in the committed record and `parallel-suite` in the short run (`timing.ts:472–478`); `workload.parameters` is `{ steps: 200, runs: 5, warmupRuns: 1 }`. Each run is its own line for each of NFT-1's two targets, ten lines in all, judged by `judgeNft` unchanged and qualified with its run. X3 §9's statistic (:625) is each run's p50 and p99, then their median [min–max] across the 5 runs; NFT-1's claim is met only when every run's line is met (ADR-387, decision 4), so a met claim implies X3's medians meet, and the run ledger and PR body give X3's medians [min–max] beside the lines. No line is judged on pooled samples. `checkNftReport` takes more than one line on one target: it checks each line and its own cell (`packages/testkit/src/nft.ts:435–460`), counts no lines per target, and its claims hold on any held line and are met only when all are (:239–257).
   - **What it records beside the statistic.** Each run's events and commit groups, read by paging with `after` (one page holds at most 1024), against R2's 2,412 and 887; the store's settings; `process.memoryUsage().rss` at each mark, as each run's peak and steady (the median of its second half), for T99b's NFT-4 line (§ Notes, "The 200-step memory figure").
   - **The record's run.** `runNft1(o)` is exported. One case, `it.runIf(T99A_NFT1_OUT)`, named "writes the committed record", writes `docs/build/reports/T99a-nft1-macos.json` as `{ recordedAt, load: { start, end }, swap: { start, end }, store, record, events, groups, rss }` when the variable names an absolute path, with load from `os.loadavg()` and swap from `/usr/sbin/sysctl -n vm.swapusage`, and no verdict. `COMMAND` holds the one line that runs it alone, on the toolchain's Node 26 line (X3 §9's envelope; `timingHost().node` records it); suite runs show it skipped.
2. **The past-cap cases** (T99's deliverable 3, NFT-6 half; REQ-ARCH-911). Each overflows its cap 5 times, each time by a different amount, and reads the exact registered outcome; a looser outcome fails. No package `src` changes.
   - **The engine pages,** in `packages/kernel/test/c0-runs.test.ts`, beside its page cases (:138, :346): `runs/list`, `runs/events` and `runs/receipts` (`packages/contracts/src/sources/engine.ts:130`, :189, :193, :213) with `limit` 1025 and four larger values each answer `engine/invalid_params`, refusal `invalid_params` (`packages/kernel/src/engine.ts:356–362`), and no page is answered; `limit` 1024 answers a page, the control.
   - **The ledger group,** in `packages/ledger/test/content.test.ts`, on the memory and SQLite stores: a group of 65 to 69 drafts is refused `envelope_invalid`, `detail.code` `group_over_limit` (`packages/ledger/src/ledger.ts:685–692`; `maxEventsPerGroup` 64, `memory.ts:60`, `sqlite.ts:95`), and the store holds no event of it; 64 commits, the control. The ledger kit's S4 limit (`packages/ledger/test/kit.ts:761–770`) reads only `!ok`, so it is not relied on.
   - **The release queue,** in `packages/authority/test/release.test.ts`: past a decision's admitted chunk count (`packages/authority/src/release.ts:49–54`, :222–224, :436–447), each further chunk is refused `limit_exceeded`, zero-filled, and the admitted chunks are delivered intact; the landed case (:161) covers the byte limit and the oversized chunk only.
   - **The broker batch,** in `packages/egress/test/broker.test.ts`: under vitest's fake timers for `setTimeout` and `clearTimeout` only, so the 100 ms timer (`packages/egress/src/broker.ts:328`) never fires inside the case, 33 to 37 observations and then the broker's `flush` op (:1039–1041) arrive as one frame of 32 and one of the rest (:75–78, :316–330), with contiguous sequence numbers and no `egress.journal.gap`; nothing is dropped. On real timers the grouping follows the host's load and the tail waits 100 ms; if fake timers cannot drive the case's requests, stop and return. The loss path is S3's landed `broker/journal-gap-recorded` (`packages/egress/test/broker-cases.ts:665`), cited.
3. **The report** (T99's deliverables 3 and 4, these lines; REQ-ARCH-909, REQ-ARCH-911), `docs/build/reports/T99a-nft-macos.json`, built by `packages/reference-agent/test/nft-lines.ts` (`node test/nft-lines.ts --insert T99a --out <absolute path>`; package entries only, T72's form).
   - **Its lines.** It reads T99's committed report (`docs/build/reports/T99-nft-macos.json`) and this insert's record, replaces the three lines not-run `measured-by-t99a`, keeps every other line as T99 committed it (NFT-3 and NFT-4's `measured-by-t99b` among them), writes the report through T99's `nftReport` with this insert's instant, and runs `checkNftReport`; a refusal fails the script and writes nothing. NFT-1's two macOS lines become ten, one per measured run and target (cells `nft-1.<target>.darwin-arm64.run-<n>`), each from `judgeNft` over that run's condition. The Linux NFT-1 lines stay not-run `unavailable` (LV-12).
   - **NFT-6's lines** (§ Notes, "The NFT-6 list"). `judgeNft` judges only a timing record's condition (`packages/testkit/src/nft.ts:182–225`), so the builder writes each NFT-6 line in T99's `NftLine` form itself: a C0 target `max`, unit `count`, platform `any`, its limit the cap (ADR-387 decision 5 admits a well-formed target outside the list; `nft.ts:319–337`); `part` the cap's package, `samples` the case's overflows (5), `warmups` 0, `observed` the largest count the part accepted over the control at the cap and the 5 overflows, as the case asserts it (the cap while the guard holds, more once it is removed), its verdict from one builder function, `met` only when `observed` is within the limit and `held` otherwise, as `checkNftReport` re-checks (:389–395), and the qualification naming the case and its exact outcome. A measured line needs at least 5 overflows (`TIMING_MIN_SAMPLES`; :382–388): deliverable 2's cases give six, one per run page (limit 1024), the ledger group (64), the release chunk count (the case's decision's `limits.chunks`) and the broker batch (32). Every other C0 queue or page in § Notes' list has a line too, in `judgeNft`'s not-run form, its source the landed case or S4 stage it relies on: `skipped` (`under-five-overflows`) where its case overflows fewer than 5 times, `blocked` (`needs-real-backend`) where none exists (the interactive pipe); a per-item bound has none. T99's `operations-page` target (C0, 100 per page; ADR-387 decision 2) is X1 §5.1's OperationsPort list, the first of the three §5.1 items X3 §9's NFT-6 row opens with (X3:630), whose surface `operations.*` the spec's method inventory places at C1 (`docs/2_canonical_spec.md:2968`); no C0 part lists operations or recovery candidates at 1ffdac80, and the engine's run pages (REQ-DX-202) are not it, so `nft-6.operations-page.any` is not-run `skipped` (`no-c0-operations-list`), qualified with that reading, D-T99a-1's. NFT-6's claim is therefore not-run, never met on a partial census. A C1 or C2 cap stays the not-run line T99 committed.
   - **Its checks,** `packages/reference-agent/test/nft-lines.test.ts`: each table entry's case title occurs in its cited file; a report built from a short-run record passes `checkNftReport`; a record of fewer than 5 measured runs, or one whose warm-up run is counted as measured, is refused; an NFT-6 entry whose observed count passes its cap is written held.
   - T99's report script (`packages/testkit/test/nft-report.ts:25–26`, :118) reads only T72's and T97a's committed records by path and takes no input beyond `--out` (ADR-387 decision 10), so this ticket keeps its own builder in its own test tree.
4. **The records.**
   - **ADR-389** records: the driver's workload, sample and ceilings; the marks option; why vitest and not plain node; the past-cap cases and each cited stage; the NFT-6 readings for D-T99a-1; NFT-6's measured lines in T99's line form outside `judgeNft`, under ADR-387's revisit trigger, with their verdict in one builder function; the 200-step memory figure handed to T99b. Its consumers are T99b, T100, T101, T102, T106, T121 and REC.2.
   - **D-T99-5** takes this ticket's close note: its items met in part, T99b's pending. **D-T99-1** and **D-T99-3** take notes naming the driver's `COMMAND`, the report and the cases, for T106 and T102.
   - **D-T99a-1,** one kind-D row (REC.2): the NFT-6 readings the coordinator rules at the insert. No `D-T99a-` id exists at 1ffdac80.

## Out of scope

- **T99's:** the report form, `judgeNft`, `checkNftReport`, the seeded regression, NFT-2 and NFT-5 (ADR-387). This ticket reads them and changes none.
- **T99b's:** NFT-3 and NFT-4's lines, including the 200-step memory line this ticket's record feeds.
- **FIX.5's:** the broker route. The world binds no egress rule, so its placement's environment is `{}` as before (ADR-388; `egress` 0.6.2; FIX.5 left `broker.ts` unchanged).
- **T100's:** the leg harness and claim report. **The live legs:** LV-01 (T101, T121), LV-03 (T102, T121), LV-11 (T106, T121). **LV-12:** the Linux lines. **C1 and C2:** the operations list, `reconcileStart`'s page, NotificationSink, SSE replay, the trace export queue, the viewer page and the fleet pump.
- **Every package's `src`, every version, `package-graph.csv`, `contracts`, the schema registry, a dependency or the lockfile:** unchanged.

## Acceptance criteria

- [ ] AC1 — The NFT-1 driver (deliverable 1): a short run (N = 5 runs of 20 steps, one warm-up run) yields a record that `checkTimingClaim` admits, with 5 measured runs, the warm-up run's steps in phase `warmup`, the store's settings `wal`/`FULL`/`fullfsync`, and no step whose marks overlap; the committed record holds 5 measured runs of 199 samples after one warm-up run, and its shape case reads it. No case asserts a figure or sleeps. Each check's mutant fails its own case (§ Notes, "The checks"). (REQ-ARCH-909) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The past-cap cases (deliverable 2): each reads its exact registered outcome 5 times past its cap, and its control at the cap; each mutant that removes the guard or answers another outcome fails it on its exact outcome, which a reading of `!ok` alone would pass. (REQ-ARCH-911) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The report (deliverable 3): `docs/build/reports/T99a-nft-macos.json` passes `checkNftReport`; NFT-1's ten macOS lines read met or held as `judgeNft` judges each run's condition, and the claim is met only when all ten are, never passed on a miss; every C0 queue or page in § Notes' NFT-6 list has a line naming its case or the S4 stage it relies on (T99's AC3: the report lists each): measured where its case overflows at least 5 times, met only when its observed count is within its cap and held otherwise, else not-run `skipped` (`under-five-overflows`) or, with no case, `blocked` (`needs-real-backend`); `nft-6.operations-page.any` is not-run `skipped` (`no-c0-operations-list`); NFT-6's claim is never met while any of its C0 lines is not-run or held; no line reads `measured-by-t99a`; T99's report is unchanged. (REQ-ARCH-909, REQ-ARCH-911) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The boundary and host safety:
  - **Changes:** only these paths change: `packages/reference-agent/test/{nft1.test.ts, composed-world.ts, nft-lines.ts, nft-lines.test.ts}`, `packages/kernel/test/c0-runs.test.ts`, `packages/ledger/test/content.test.ts`, `packages/authority/test/release.test.ts`, `packages/egress/test/broker.test.ts`, the two reports and the records.
  - **Host safety:** rule 5 of T99's worker START holds: no network beyond a case's own loopback; no real `/usr/bin/sandbox-exec` (the composed world's backend is the fixture's, `composed-world.ts:33`, :297); no real terminal; per-test roots under `/private/var`; signals only to a child the case started; no wall-clock sleep; fake credentials only (`KEY`, :40). *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The records: REQ-ARCH-909 and REQ-ARCH-911 stamped in the PR; ADR-389; D-T99-5, D-T99-1 and D-T99-3 noted under the date rule; D-T99a-1 opened. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record rewrite.

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-909, REQ-ARCH-911

They stay indexed to T99 in `00_MANIFEST.md § Requirement-ID → ticket index` (form A); this ticket stamps them for its parts.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (fixture-verified here; the rows' legs are D-T99-1 and D-T99-3), **one ledger identity**, **secrets** (fake credentials only), **no public performance claim** (T99's statement holds).

## Operating clauses

From `00_MANIFEST.md § Operating rules`: the clock (BM-CLOCK-01), CI (BM-CI-01), status layers (BM-STATUS-01), tests (BM-TEST-01), harness (BM-HARNESS-01), records (BM-HIST-01) and reporting (BM-DIGEST-01); the project rules 1 (sweeps), 2 (no push), 5 (no install) and 6 (harness). The run ledger's `Harness:` line reads `claude-code/claude-opus-5-5/xhigh`.

## Notes

- **Measurements are records, not gates** (the drafter START, ruling 3). A case asserts a record's form, its sample size, its warm-ups and the verdict logic, never a figure. The committed record runs once, alone, from `COMMAND`, with load and swap beside it, in T97a's report form (ADR-380) under T97b's gated case (ADR-381). Plain node, T97a's own form, cannot load `composed-world.ts`' `.js` sibling imports; rebuilding the world from package entries is about 300 raw more.
- **No real backend.** The composed world runs the fixture backend (`createFakeProbe`, `createFakeExec`) and starts no process, so NFT-1 runs no `sandbox-exec` and the watched SIGABRT finding does not bear on it. The record's qualification says the real backend's per-exec cost is NFT-5's.
- **The checks** (no fallback; a mutant counts as killed only when its case fails on its own assertion):

  | Check | Case | Mutant killed |
  |---|---|---|
  | Warm-ups apart | the short run's warm-up run in phase `warmup` | the driver counting the warm-up run as measured: the short-run case fails on its run count |
  | Model and tool time excluded | no sample spans a mark pair | a sample taken from request start to request start: the overlap check fails |
  | N ≥ 5 | the builder refuses 4 measured runs | the builder's count check removed: the refusal case fails |
  | Miss holds | the builder over a record built in the case, whose runs' samples exceed NFT-1's limits, writes every line held; over the committed record, what `judgeNft` judges | a builder writing `met` without `judgeNft`: the built-record case fails on the verdict |
  | NFT-6 miss holds | an NFT-6 entry built in the case whose observed count passes its cap is written held, and one at its cap met | the builder writing `met` without comparing `observed` to the limit: the built-entry case fails on its verdict |
  | Store | the settings read | `sdk/src/defaults/roles.ts:403` mutated to open the store `durability: "process"` with `deployment: { processDurability: true }` (`ledger/src/sqlite.ts:105–108`), so it opens: the settings check fails |
  | Exact outcome per cap | each past-cap case | the cap guard removed, or its outcome changed to another refusal (which a `!ok` reading passes): each case fails on its exact outcome |
  | Table and cases agree | the title check | a case renamed: the title check fails |

- **The NFT-6 list** (C0; cited at 1ffdac80):

  | Cap | Outcome past it | Relies on |
  |---|---|---|
  | kernel stream queue 256 (`kernel/src/streams.ts:36`, :103–112) | `slow`, then `evicted` with `resumeFrom`; a heartbeat past the cap is dropped unrecorded (:104–107), D-T99a-1's reading | `kernel/test/c0-runs.test.ts:254` (INJ-01r, at `queue: 6`) |
  | steering `maxQueued`, default 16 (`kernel/src/kernel.ts:2901–2905`; `sdk/src/defaults/debt.ts:52`) | `bounds_exceeded` | `kernel/test/control.test.ts:940` |
  | `runs/list`, `runs/events`, `runs/receipts` limit 1024 | `engine/invalid_params` | deliverable 2's case |
  | receipt horizon 1024 (`kernel/src/engine.ts:58`, :200–207) | `outcome-unknown`, `receipt_expired` | `kernel/test/engine.test.ts:259` |
  | live-run slot (`sdk/src/defaults/composed-engine.ts:213`, :237) | `run_limit_reached` | `sdk/test/composed-engine.test.ts:133` |
  | broker batch 32 | flush at the cap; loss recorded `egress.journal.gap` (`egress/src/client.ts:576–589` and the gap draft at :611–628, moved by FIX.5, text unchanged) | deliverable 2's case; S3 `broker-cases.ts:665` |
  | ledger group 64 | `envelope_invalid`, `group_over_limit` | deliverable 2's case |
  | release chunks per decision | `limit_exceeded`, zero-filled | deliverable 2's case; `authority/test/release.test.ts:161` (bytes) |
  | closure frontier and residual pages (`contracts/src/run/rules.ts:120–126`, :147–155, :236–245) | `closure_frontier_over_cap`, `closure_residual_over_limit` | `contracts/test/closure.test.ts:142` |
  | start-up sweep `gcBatch` 256 (`composed-engine.ts:752–756`; `ledger/src/sweep.ts:64–73`, :201–230) | `truncated`, `bound_reached`; the rest stay actionable | `ledger/test/sweep.test.ts:207` |
  | skill catalogue caps | `bounds_exceeded:<at>` | the instructions kit's S4 (`instructions/test/kit.ts:130–155`) |
  | headless output: records 16, deltas 4, attachments 64 (`reference-agent/src/headless-output.ts:39–50`) | records wait (back-pressure); deltas dropped and counted; cache bounded | `reference-agent/test/headless-output.test.ts:99`, :121, :142 |
  | sandbox interactive pipe 1 MiB (`sandbox/src/macos/spawn.ts:26`, :173–200) | pull back-pressure | no case; D-T99a-1's reading |
  | presentation buffer 4 MiB per export (`reference-agent/src/presentation.ts:21`, :51–63) | the buffer zero-filled and dropped whole; the gate answers `presentation/bound-exceeded` (`reference-agent/src/headless-gate.ts:31`) | `reference-agent/test/headless-gate.test.ts:371` (at a configured limit) |
  | sandbox one-shot output 8 MiB per stream (`sandbox/src/macos/spawn.ts:21–22`, :137–158) | the rest dropped; the kept stream's length, exactly 8 MiB, is its only mark (no truncation field in `SandboxedOutcome`, :42–50) | no case; D-T99a-1's reading (ruling 1 for the T99 split, point 2): a per-item bound, not a queue or page, whose cut only its length marks; REC.2 rules whether the exec completion gains a truncation field |

  A cap that neither refuses nor records loss past its bound is a landed-part finding: commit green and return TICKET-BLOCKED T99a with the evidence, never a workaround. A landed case cited at a configured cap with one overflow (INJ-01r at 6, steering at 1, the receipt horizon at 2, the presentation buffer) keeps its count, and X3's queue age is not recorded at C0: both are D-T99a-1's readings. Per-item size bounds (`ledger/src/waits.ts:58`, the MCP frame, the input and test-command output limits) and the file tools' listing caps, which state what they cut (`tools/src/files.ts:29`, :348), are not queues or pages. `approvals/list` has no page bound at all (`contracts/src/sources/engine.ts:217–220`; `kernel/src/approvals.ts:106–118`): no cap, so no line, and a D-T99a-1 reading.
- **The 200-step memory figure.** The driver's RSS is the vitest worker's, read at the step marks: it holds the test runner but runs the fixture backend and transport, not the production adapter, and misses a peak between marks, so it is not an upper bound on the kernel process. T99b builds NFT-4's 200-step line from it, quoted only inside this envelope (`met` only under 300 MiB; otherwise held).
- **Settled at the re-anchor** (at 1ffdac80):
  - `judgeNft` judges one condition (`nft.ts:182`): one condition per run, the warm-up layout as deliverable 1 gives it;
  - `checkNftReport` takes several lines on one target (`nft.ts:435–460`), so no stop;
  - `nft-report.ts` takes no inputs, so `nft-lines.ts` stays;
  - the report path `docs/build/reports/T99-nft-macos.json` and the reasons `measured-by-t99a` (three lines) and `measured-by-t99b`;
  - D-T99-5's text as T99 opened it (2026-12-12T20:46:17Z);
  - testkit 0.12.0, consumed: this ticket changes no testkit path, so no version moves;
  - FIX.5: `{}` for a placement with no egress rule, `egress` 0.6.2, `broker.ts` unchanged (not in the diff 697a65ea..1ffdac80);
  - the ceilings route (T96c's `output.definitions` with `set` overrides): its anchors hold at 1ffdac80; the stop stays for the worker if it fails.
- **Points for the coordinator** (T99 as built): NFT-6's measured lines are written in T99's line form, not by `judgeNft`, which judges only timing conditions, so ADR-389 records it under ADR-387's revisit trigger ("a check this record does not have") and the verdict stays in one builder function; T99's `operations-page` target has no C0 surface, so its line is not-run; a cap whose case overflows fewer than 5 times is a not-run line, so the report lists each cap (T99's AC3).
- **What this ticket builds on** (at 1ffdac80, unchanged since 697a65ea outside `packages/egress/src/client.ts`): `packages/reference-agent/test/composed-world.ts:33`, :39–40, :59, :151, :235–262, :297, :349–447, :474; `packages/testkit/src/timing.ts:200–460`; `packages/sdk/test/broker-overhead.test.ts:36`, :156, :184, :195; `packages/ledger/test/nft2.ts`; the NFT-6 table's anchors.
- **What it takes from T99** (as built at c738b996): `NFT_TARGETS`, `NftTarget`, `NftLine`, `NftVerdict`, `NftReport`, `NFT_STATEMENT`, `judgeNft`, `nftReport`, `checkNftReport` (`packages/testkit/src/nft.ts`), testkit 0.12.0, and the committed `docs/build/reports/T99-nft-macos.json`. **From FIX.5** (as built at 1ffdac80): `egress` 0.6.2, with `{}` for a placement with no egress rule (ADR-388).
- **Size** (700 read at up to 1.75 times, about 1,225; re-priced at the re-anchor with review 1's additions and C1). Raw lines, source and cases apart:

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 | Chosen rate |
  |---|---|---|---|---|---|
  | `nft1.test.ts` and the marks option (the host clock, the ceilings and settings reads; ten run lines) | 130 | 45 | 595 | 508 | 385 (2.2, T97b's gated record) |
  | `nft-lines.ts` and its checks (ten NFT-1 lines; a line for every C0 cap, measured or not-run; the NFT-6 verdict and its case) | 65 | 25 | 306 | 261 | 279 (3.1, T99's report and its check) |
  | four past-cap cases (the broker's fake timers) | 0 | 95 | 323 | 276 | 238 (2.5, the top of case-heavy work) |
  | **All** | 195 | 165 | **1,224** | **1,044** | **902** |

  The measured rates: T99 3.1 overall; FIX.5 1.6 and FIX.4 1.5 (`src` fixes, which do not fit); case-heavy work 2.0 to 2.5; T97b 2.2. T97a's real-backend cases do not fit: this ticket runs no real backend. No fitting rate passes about 1,225; 3.4 comes nearest, at 1,224.
- **The checkpoint** (test-bound). Measure after `nft1.test.ts`, the marks option and AC1's short-run cases are green, with their mutants killed; about 595 are expected there at 3.4 (385 at 2.2). Past about 596 measured lines there (1,225 less the rest's 629 at 3.4), stop and return to the coordinator. The named cut is the four past-cap cases with their lines (about 95 raw), to a further insert; only the coordinator takes it.
- **A measured count is never multiplied by a factor.** The factors price raw estimates only (the coordinator's ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Shared decisions:** none owned. Consumed: ADR-387 (T99), ADR-388 (FIX.5), ADR-380, ADR-381.
- **Paid execution:** none; this ticket is `offline-only`.
