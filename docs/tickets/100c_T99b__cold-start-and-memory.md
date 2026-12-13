# T99b — NFT-3 and NFT-4: cold start and resident memory per role on the packed box

- **Sequence:** 100c of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T99a (landed, close 5108afc2), with T99 (landed, close c738b996) and FIX.5 (landed, close 1ffdac80) and their own (by their notes); T20, T85, T94a, T94b, T95c
- **Run:** `implement-spec spec=docs/tickets/100c_T99b__cold-start-and-memory.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 700 changed lines excl. generated/fixtures (the coordinator's drafter START for the T99 split; ADRs, records and committed measurement reports under `docs/build/reports/` not counted; read at up to 1.75 times its figure, about 1,225, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the second and last of T99's two run-time inserts, at chain row 100c, after T99a and before T100.
- **The coordinator's ruling 1 for T99** (points 1 and 8) moved T99's deliverable 2 here: NFT-3 and NFT-4, cold start and resident memory per role on the C0 composition built from the packed artifacts; AC2 entirely; REQ-ARCH-910's PR stamp.
- **T99 keeps** the report, its judgement and check, and its NFT-2, NFT-5 and seeded-regression lines (ADR-387); **T99a** has NFT-1 and NFT-6 (ADR-389). T99a's committed record carries the 200-step worker RSS figure NFT-4's run line quotes, not-run: the warm-up run's (ADR-389 decision 4).
- **The gap this ticket closes.** No NFT-3 or NFT-4 figure exists (X3 §9: "module graph, SQLite open and keystore unlock not measured"; "No measurement exists").

**What this ticket does.**
- **The packed box, shared** (deliverable 1): T95c's packing moves to one support module that its own test and this one import.
- **The start fixture** (deliverable 2): one fresh offline process per sample, reporting its ready instants and its own memory, holding until the test has read the custody child's.
- **The driver** (deliverable 3): N ≥ 20 starts after ≥ 3 warm-ups on T20's record for NFT-3, the per-role memory samples for NFT-4, committed once from outside the suites.
- **The report and records** (deliverables 4 and 5): a new dated report through T99's `checkNftReport`; ADR-390; D-T99-5 flipped; D-T99b-1 opened.

**What follows.** T100. Nothing moves past this ticket.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, cited by path and SHA256): ruling 1 for T99 (`docs/planning/work/_coordinator/2026-12-12-T99-ruling-1.txt`, SHA256 `56091413991247fceb438983b6c54f5af4f8461174ccd42dbc1bc70fba7410e0`); T99's plan check (`docs/planning/work/BUILD/returns/T99-plan-check-1.md`, SHA256 `175e5cb4da6cd0455cdd280775554fa9429a9a4b912d0a6597e224d05661b9a8`: NFT-3/4's roles and measures, inputs, not rulings); the drafter START for the T99 split (`docs/planning/work/_coordinator/2026-12-12-T99-split-drafter-start.txt`, SHA256 `372ef93d692e6c6b63ccc8384e80dd5e8eabff1054cdad0c44bcea8d2a21ed74`); T99's worker START (`docs/planning/work/_coordinator/2026-12-12-T99-worker-start.txt`, SHA256 `438fc332202529beb40a5a2f8e0aa3e9aba109245d69141570ff10d4f4b471b3`, rule 5); ruling 1 for the T99 split (`docs/planning/work/_coordinator/2026-12-12-T99-split-ruling-1.txt`, SHA256 `a29c338e0be9ee125f5878a7dfb833fd9a60051e489bd18d843757a3d64794ca`): review 1 accepted, new measurements on Node 26 (point 3), the re-anchors (point 8); ruling 2 for the T99 split (`docs/planning/work/_coordinator/2026-12-12-T99a-ruling-2.txt`, SHA256 `ee8c61b0c814fefcc3da763653a65ecdba7c32b02087851270292155cf80b698`): review 2's record forms, and NFT-6's measured lines outside `judgeNft` under conditions (point 4); the coordinator's rulings on this insert's reviews, each named at the insert, recorded in `docs/planning/reviews/<DAY>_insert-T99b/`.
- **The records** (committed): ADR-387 (T99), ADR-388 (FIX.5), ADR-389 (T99a; decisions 4 and 6) with its record `docs/build/reports/T99a-nft1-macos.json`, its report `docs/build/reports/T99a-nft-macos.json` and its run ledger `docs/build/runs/T99a.md`; ADR-373 (T95c's packed box); T94b's ADR (the start order); ADR-381 (the gated record).
- **The contracts** (committed): T99's (deliverable 2, AC2 and its notes of 2026-11-29 and 2026-12-10; the split is recorded in ADR-387 decision 1 and D-T99-5, and T99's contract has no amendment note for it); T99a's.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`): [REQ-ARCH-910](../2_canonical_spec.md#req-req-arch-910) (:1206) with its Appendix A row (:5090); [§14.2](../2_canonical_spec.md#s14-2) (:4871–4872).
- **Design notes:** `docs/design/X3_*.md` §9 (:627–628, NFT-3 and NFT-4) and the row anchor (:1656).
- **Code** (cited at 5108afc2, T99a's close; § Notes, "What this ticket builds on").
- **`DEFERRALS.md` rows** (each in full, with every dated note): D-T99-2, D-T99-5; D-T99a-1 (read only).
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, `§ Requirement-ID → ticket index` (REQ-ARCH-910) and `§ Plan extensions` (this insert's line).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`; no pin): the sections for T20, T85, T94a, T94b, T95c, T99, FIX.5, T99a and "Records".

## In scope — deliverables

1. **The packed box, shared** (no behaviour change), `packages/reference-agent/test/packed-box.ts`: `packed.test.ts`' packing (pnpm pack of its packages, `/usr/bin/tar` extraction under `COPYFILE_DISABLE=1`, the realpath links, the fresh `env(home)` and `NODE`'s `--import ./denial.mjs`) moves here as exported functions, and `packed.test.ts` imports them. Its cases and titles are unchanged, and it passes as before.
2. **The start fixture,** `packages/reference-agent/test/fixtures/cold-start.mjs`, in `first-run.mjs`' form (the C0 local profile: custody `kek-file`, store `sqlite`, engine `embedded`), run as a fresh `node` from the box under T95c's `denial.mjs` (every network and process call blocked and recorded, except the sidecar fork):
   - **Ready.** It starts the engine with `createReferenceEngine` and reads `performance.now()` (ms from `performance.timeOrigin`) when the engine first reads ready, and each role's first `ready` in `status().roles` (custody, store, engine; T94b's order through T85's supervisor), read on each event-loop turn by `setImmediate`, never a timer, from the composition the fixture captures through `createReferenceEngine`'s `createComposition` binding (`packages/reference-agent/src/engine.ts:301`) wrapping `createLiveCoreComposition` unchanged: the supervisor emits no event (`packages/deployment/src/supervisor.ts:306–343`), and `health()` exists only once the start has answered.
   - **Its own memory.** `process.memoryUsage().rss` at ready and after the engine has idled a fixed, recorded number of event-loop turns (steady, not a timed idle), and `process.resourceUsage().maxRSS` (its high-water mark, in KiB) at the hand-off as its peak.
   - **The custody child.** The sidecar's pid from the denial's record (the fork entry's `child.pid`), and the denial's process list, which must hold only that fork.
   - **The hand-off.** It prints one JSON line and holds until the test writes one line to its stdin, then drains and exits; it is never signalled.
3. **The driver** (T99's deliverable 2; REQ-ARCH-910), `packages/reference-agent/test/nft34.test.ts`, in T97b's gated form (ADR-381):
   - **NFT-3, warm.** At least 3 warm-up starts discarded and counted, then N = 20 starts, sequential, each a fresh process on one state root per condition, created by the first warm-up start, so each measured start opens the existing ledger and unlocks the existing keystore (X3 §9, :627: "ledger opened, keystore unlocked"); each sample is the fixture's own `performance.now()` at the engine's ready, entered as a T20 iteration (basis `monotonic-real`; the test's spawn-to-line time goes in the report beside the record, never in it), condition `nft3.warm`, with each role's ready instant beside it.
   - **NFT-3, cold cache.** Not measured: a cold cache needs a privileged purge, which rule 5 forbids. Its line is not-run `blocked` (a missing authority, not a missing resource; `packages/testkit/src/evidence.ts:38`), reason `cold-cache-needs-privileged-purge`, and D-T99b-1 carries it (§ Notes, "Settled at the re-anchor").
   - **NFT-4, per role.** For each sample, the kernel process's peak and steady RSS from the fixture's own report, and the custody child's by `/bin/ps -o rss= -p <pid>` run by the test while the fixture holds, with `/bin/ps -o ppid= -p <pid>` equal to the fixture's own pid. Sandboxed workload processes are excluded: none starts.
   - **The record's run.** `runNft34(o)` is exported. One case, `it.runIf(T99B_NFT34_OUT)`, named "writes the committed record", writes `docs/build/reports/T99b-nft34-macos.json` as `{ recordedAt, load: { start, end }, swap: { start, end }, record, ready, memory }` (`ready`: per start, each role's instant and the test's spawn-to-line ms; `memory`: per start, the kernel process's RSS at ready, steady and peak and the custody child's, in bytes, `/bin/ps`'s KiB times 1,024), load and swap read as T99a reads them, with no verdict. `COMMAND` runs it alone, on the toolchain's Node 26 line, as T99a's does.
4. **The report** (T99's deliverable 4, these lines; REQ-ARCH-910), `docs/build/reports/T99b-nft-macos.json`, by T99a's `packages/reference-agent/test/nft-lines.ts`, extended in place: its command takes `--insert T99b` beside `T99a` (it refuses any other, :208), and a `t99bReport` reads T99a's committed report (`docs/build/reports/T99a-nft-macos.json`) and this insert's record, replaces the five lines not-run `measured-by-t99b`, keeps every other line as T99a committed it, and writes through T99's `nftReport` only once `checkNftReport` accepts it, in `t99aReport`'s form (:169–200). `t99aReport`, T99a's report and T99a's checks are unchanged.
   - **NFT-3** (`cold-start-p50`, `cold-start-p99`): two lines a target, the warm one judged by `judgeNft` over `nft3.warm` (cell `…darwin-arm64.warm`), qualified with its envelope (a fresh `node` per start on an existing state root, T95c's denial loaded by `--import`, `status()` read on each `setImmediate` turn) and the cold-cache one not-run (`…darwin-arm64.cold-cache`).
   - **NFT-4** (`engine-rss-idle` p50 150 MiB, `engine-rss-run` max 300 MiB, `custody-rss` max 80 MiB). `judgeNft` judges only a timing condition (`packages/testkit/src/nft.ts:182–225`), so the builder writes each measured NFT-4 line in T99's `NftLine` form from one function, as T99a writes NFT-6's (ADR-389 decision 6; ruling 2 for the T99 split, point 4): `samples` and `warmups` the starts kept and discarded, `observed` the statistic in MiB (the p50 of the kernel process's steady RSS; the largest custody RSS), by nearest rank as T99's statistic (`nft.ts:147–154`, not exported), the verdict met only when `observed` is within the limit and held otherwise, which `checkNftReport` re-checks (:389–395). Each line's qualification names its phase: the kernel process and the custody child at idle after the start, with no run (the sidecar holds custody and the broker, `packages/sdk/src/defaults/sidecar.ts:1–8`; its peak over a run is LV-01's, D-T99-2). The run ledger and PR body give each role's peak and steady RSS as median [min–max] (X3 §9, :628).
   - **The 200-step line** (`engine-rss-run`) is not-run `blocked`, reason `200-step-run-needs-model-and-sandbox` (a 200-step run of the packed kernel process needs a model endpoint and real sandboxed tools, which rule 5 and this ticket's offline-only stage forbid), by `judgeNft`'s not-run form, and D-T99b-1 carries it. Its qualification quotes T99a's record's warm-up run (`rss.warmup.peak`, 1,789,444,096 bytes, 1,707 MiB; steady 1,108 MiB), never judged against 300 MiB: the worker's RSS was read at every mark (`request`, `answered`, `exec`, `executed`; `nft1.test.ts:149–156`) of one world, so it gives no sample count for X3's N ≥ 5 runs (:628) or T99's AC2, and in ADR-389 decision 4's words it is "the vitest worker's resident set at the step marks, which holds the test runner, runs the fixture backend and transport and can miss a peak between marks, so it is not an upper bound on a kernel process", one world's figure; the measured runs' peaks (2,289 to 3,077 MiB) are not one world's and are not used.
   - The Linux lines stay not-run `unavailable` (LV-12). The statement that no public performance claim follows from any figure stays T99's.
5. **The records.**
   - **ADR-390** records: the shared box; the fixture's ready and hand-off; the roles' processes (store and engine in the kernel process; custody in the sidecar); the cold-cache line; the 200-step line not-run, T99a's figure quoted in its envelope (ADR-389's Consequences read it held; this ticket does not); NFT-4's lines in T99's line form outside `judgeNft`, under ADR-387's revisit trigger ("a check this record does not have"), with their verdict in one builder function. Its consumers are T100, T101, T106, T121 and REC.2.
   - **D-T99-5** is flipped DONE under the date rule, with the close's full `%FT%TZ` stamp if its date is already in the row. **D-T99-2** takes a note naming the driver's `COMMAND` and the report.
   - **D-T99b-1,** one kind-D row (REC.2): NFT-3's cold-cache condition, unmeasured, with the warm line as its compensating control; and NFT-4's 200-step line, not-run, with LV-01's composed run (D-T99-2) as its leg. No `D-T99b-` id exists at 5108afc2.

## Out of scope

- **T99's and T99a's:** the report form and check, NFT-1, NFT-2, NFT-5 and NFT-6. **FIX.5's:** the broker route (the box's start mints no route).
- **T100's:** the leg harness. **The live legs:** LV-01 (T101, T121) for REQ-ARCH-910; LV-11 (T106, T121). **LV-12:** the Linux lines. **C1:** the server tier's roles.
- **A 200-step run in the box:** it needs a model and real sandboxed tools; the line reads T99a's record instead (§ Notes).
- **Every package's `src`, every version, `package-graph.csv`, `contracts`, the schema registry, a dependency or the lockfile:** unchanged.

## Acceptance criteria

- [ ] AC1 — The shared box (deliverable 1): `packed.test.ts` passes unchanged in its cases and titles over `packed-box.ts`. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The start and its record (deliverables 2 and 3): a short run (3 warm-ups, N = 5) yields a record that `checkTimingClaim` admits, with the warm-ups apart, each role's ready instant at or before the engine's, the kernel process's RSS from its own report and the custody child's from a pid whose parent is the fixture; the denial records no network attempt and no process but the sidecar fork; the committed record holds N = 20 after at least 3 warm-ups, and its shape case reads it. No case asserts a figure or sleeps. Each check's mutant fails its own case (§ Notes, "The checks"). (REQ-ARCH-910) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The report (deliverable 4): `docs/build/reports/T99b-nft-macos.json` passes `checkNftReport`; every NFT-3 and NFT-4 line is met, held or not-run with T17's class and a reason, never passed on a miss; no line reads `measured-by-t99b`; each measured NFT-4 line is met only within its limit and held otherwise, by the one verdict function; the 200-step line is not-run as deliverable 4 gives it; T99's and T99a's reports are unchanged. (REQ-ARCH-910) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The boundary and host safety:
  - **Changes:** only `packages/reference-agent/test/{packed-box.ts, packed.test.ts, nft34.test.ts, fixtures/cold-start.mjs}`, `nft-lines.ts` and its test (the NFT-3/4 lines), the two reports and the records change.
  - **Host safety:** rule 5 of T99's worker START holds: the box starts offline, with no network at all and no real credential (the kek-file key is the case's own); no real `/usr/bin/sandbox-exec` (the start probes only `macosFacts` and `checkHelper`, `packages/sandbox/src/macos/host.ts:41`, :61; a real execution is a stop); no real terminal; roots under `/private/var`; no signal but a bound's `SIGKILL` to a fixture that has not exited by it, or to its sidecar still alive once the fixture has exited, either of which fails the case (`packed.test.ts:148–149` and :152–156's form); the fixture exits on its stdin line; no wall-clock sleep. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The records: REQ-ARCH-910 stamped in the PR; ADR-390; D-T99-5 flipped and D-T99-2 noted under the date rule; D-T99b-1 opened. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record rewrite.

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-910

It stays indexed to T99 in `00_MANIFEST.md § Requirement-ID → ticket index` (form A); this ticket stamps it for its part.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **live-first acceptance** (fixture-verified here; the row's leg is D-T99-2), **secrets** (no real credential), **enforced safety by default** (the start runs under the denial), **no public performance claim**.

## Operating clauses

From `00_MANIFEST.md § Operating rules`: the clock (BM-CLOCK-01), CI (BM-CI-01), status layers (BM-STATUS-01), tests (BM-TEST-01), harness (BM-HARNESS-01), records (BM-HIST-01) and reporting (BM-DIGEST-01); the project rules 1 (sweeps), 2 (no push), 5 (no install) and 6 (harness). The run ledger's `Harness:` line reads `claude-code/claude-opus-5-5/xhigh`.

## Notes

- **Measurements are records, not gates** (the drafter START, ruling 3), as in T99a: shape, sample size, warm-ups and verdict logic only; the record runs once, alone, with load and swap beside it.
- **The checks** (no fallback; a mutant counts as killed only when its case fails on its own assertion):

  | Check | Case | Mutant killed |
  |---|---|---|
  | Offline | the denial's attempts empty, the process list only the sidecar fork | a fixture that calls `fetch` and ignores the denial: the attempts check fails |
  | Each role from its own process | the custody child's parent is the fixture | `/bin/ps` reading the fixture's own pid: the parent check fails |
  | Warm-ups apart | the short run's warm-ups in phase `warmup` | warm-ups counted as samples: the count check fails |
  | Ready per role | each role's instant at or before the engine's | the engine's instant taken before `status()` reads ready: the order check fails |
  | Warm starts | the fixture reports whether the ledger's and custody's files under `deployment.defaultLayout` (as `packed.test.ts:163–169`) existed before its start: absent at the first warm-up start, present at every later one | a fresh home per start: the existing-state check fails |
  | No sleep, no signal | the fixture exits on its stdin line | a driver that kills the fixture after reading its line, in place of the stdin line: the exit-code check fails |
  | Miss holds | the builder over memory samples built in the case past each role's limit writes the lines held, and at each limit met | a builder writing `met` without comparing `observed` to the limit: the built-sample case fails on the verdict |

- **The roles' processes.** Store and engine run in the kernel process; custody in T94a's sidecar (`packages/sdk/src/defaults/sidecar.ts:26–27`, :87). NFT-4's kernel line is the kernel process; its custody line the sidecar. The per-role ready instants are NFT-3's per-role figures; memory per role follows the processes.
- **The 200-step line** is T99a's warm-up run's worker RSS (ADR-389 decision 4 and its Consequences: peak 1,707 MiB, steady 1,108 MiB), quoted only inside that envelope (X3 §9), in the not-run line's qualification, and never judged against 300 MiB. A run of 200 steps in the box needs a model endpoint and real sandboxed tools, outside this ticket.
- **Settled at the re-anchor** (at 5108afc2):
  - **The builder:** `nft-lines.ts --insert T99b`, extended in place beside `t99aReport` (deliverable 4); its checks gain T99b's cases in `nft-lines.test.ts`; T99a's report stays as committed.
  - **NFT-4's unit:** T99's `NftTarget` carries `MiB` (`nft.ts:40–52`, :119–121), but `judgeNft` judges only timing conditions, so the memory lines are written in T99's line form (deliverable 4; a point for the coordinator).
  - **The 200-step line:** not-run `blocked`, the warm-up run's figure quoted in ADR-389 decision 4's words (deliverable 4).
  - **The record's form,** as T99a's: `COMMAND` alone on Node 26 with its own bound (ADR-389 decision 4: `--testTimeout=1800000` for that command only; every suite case keeps 120 s); the run ledger gives pmset's last Sleep/Wake/DarkWake lines before and after, AC power, load and swap (`docs/build/runs/T99a.md:59`).
  - **The cold-cache reading:** not-run `blocked` with D-T99b-1, as review 1 gave it.
  - **D-T99-5:** T99a's close noted it met in part (2026-12-12T23:44:36Z); T99b's close flips it under the date rule.
  - **ADR-390** is free (the last is ADR-389); testkit stays 0.12.0 and `egress` 0.6.2, both unmoved; every path this ticket cites is unchanged since 697a65ea (the diff 697a65ea..5108afc2).
- **Points for the coordinator** (T99 and T99a as built): NFT-4's measured lines are written in T99's line form outside `judgeNft`, as ruling 2 for the split accepted for NFT-6, under the same conditions; the 200-step line is not-run, since one world's worker figure is neither X3's N ≥ 5 runs nor the kernel process, and `checkNftReport` refuses a measured line under 5 samples (`nft.ts:382–388`).
- **What this ticket builds on** (at 5108afc2, unchanged since 697a65ea): `packages/reference-agent/test/packed.test.ts` (the pack, extract, links, `NODE`, `firstRun`, `beforeAll`), `test/fixtures/first-run.mjs`, `test/fixtures/denial.mjs:1–13`, :63–80; `packages/deployment/src/supervisor.ts:153`, :222–355; `packages/reference-agent/src/engine.ts:105`, :240; `packages/sandbox/src/macos/host.ts:41`, :61; `packages/sandbox/src/macos/backend.ts:417–422`; `packages/testkit/src/timing.ts:200–460`.
- **What it takes from T99 and T99a** (as built at c738b996 and 5108afc2): T99's `NFT_TARGETS`, `NftTarget`, `NftLine`, `judgeNft`, `nftReport` and `checkNftReport` (`packages/testkit/src/nft.ts`); T99a's `nft-lines.ts` (`t99aReport`, `SOURCES`, the `--insert` check), `nft-lines.test.ts`, its record's `rss` field (`{ unit: "bytes", warmup, runs }`) and its report. **From FIX.5:** nothing beyond its landed `egress` 0.6.2 in the pack.
- **Size** (700 read at up to 1.75 times, about 1,225; re-priced at the re-anchor with review 1's additions and the builder's NFT-3/4 lines). Raw lines, source and cases apart:

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 | Chosen rate |
  |---|---|---|---|---|---|
  | `packed-box.ts` (moved from `packed.test.ts`) | 55 | 0 | 187 | 160 | 110 (2.0: a move counts its deletions) |
  | `cold-start.mjs` (with the `createComposition` capture) | 65 | 0 | 221 | 189 | 143 (2.2, T99a's driver) |
  | `nft34.test.ts`, NFT-3 | 50 | 25 | 255 | 218 | 165 (2.2, T99a's driver) |
  | `nft34.test.ts`, NFT-4 (the `/bin/ps` reads) | 25 | 20 | 153 | 131 | 99 (2.2) |
  | `nft-lines.ts` and its test, the NFT-3/4 lines (`t99bReport`, the NFT-4 line function, the 200-step line) | 55 | 25 | 272 | 232 | 336 (4.2, T99a's builder) |
  | **All** | 250 | 70 | **1,088** | **930** | **853** |

  The measured rates: T99a 2.6 overall (936 changed lines against about 360 raw): its driver about 2.2 (`nft1.test.ts` 349 and `composed-world.ts` 37 against 175 raw), its builder about 4.2 (`nft-lines.ts` 214 and `nft-lines.test.ts` 163 against 90 raw) and its cases about 1.8; T99 3.1; T97b 2.2; case-heavy work 2.0 to 2.5. No fitting rate passes about 1,225; 3.4 overall gives 1,088.
- **The checkpoint** (test-bound). Measure after `packed-box.ts`, `cold-start.mjs` and NFT-3's driver with its cases are green and AC1 holds; about 663 are expected there at 3.4 (418 at the chosen rates). Past about 800 measured lines there (1,225 less the rest's 425 at 3.4), stop and return. The named cut is NFT-4's custody-child line (the `/bin/ps` reads and their check, about 45 raw), to a further insert; only the coordinator takes it.
- **A measured count is never multiplied by a factor.** The factors price raw estimates only (the coordinator's ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Shared decisions:** none owned. Consumed: ADR-387, ADR-388, ADR-389, ADR-373, ADR-381.
- **Paid execution:** none; this ticket is `offline-only`.
