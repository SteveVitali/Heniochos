# T99 split, draft 1 — notes

Drafted at 697a65ea under the drafter START (`2026-12-12-T99-split-drafter-start.txt`, SHA256 372ef93d…1ed74) and ruling 1 for T99 (SHA256 56091413…7410e0). Harness: claude-code/claude-opus-5-5/xhigh.

## 1. Choices

1. **NFT-1 runs under vitest, in T97b's gated form (ADR-381), not as a plain-node script.** `composed-world.ts` imports its `.js` siblings, which plain node cannot resolve from the test tree; rebuilding the world from package entries is about 300 raw more. The committed record is still written once, alone, by `COMMAND`, with load and swap beside it (T97a's report form, ADR-380). **A departure from the START's "T97a's NFT-5 form" (a plain-node script): a point for the coordinator.**
2. **NFT-1 runs no real `sandbox-exec`.** The composed world uses the fixture backend (`createFakeProbe`, `createFakeExec`; `composed-world.ts:33`, :297), and NFT-1 excludes tool time. The watched SIGABRT finding does not bear on it. The START expected a real-backend run here; it is a point for the review.
3. **The sample** is the gap from model answer k's end to request k+1's start, less the fixture exec's intervals: 199 per run, through an additive `marks` option on `composedWorld` (about 12 lines, as T97a's `real` gained options).
4. **The 200-step ceiling.** `default@1` caps steps at 100 and model calls at 150 (`packages/budget/src/profiles.ts:27–28`). The draft raises them by a test definition through T96c's `output.definitions`, and makes a missing route a stop.
5. **The NFT-4 200-step line reads T99a's record** (the vitest worker's RSS, an upper bound) and is T99b's line. A 200-step run in the packed box needs a model endpoint and real sandboxed tools. **A proposed move of data, not of the line: a point.**
6. **NFT-3's cold-cache condition is not-run `unavailable`** (a privileged purge is forbidden), with D-T99b-1 (kind D, REC.2). **A point.**
7. **NFT-6:** each new past-cap case overflows 5 times (X3's "saturation fixtures, N ≥ 5"); a cited landed case keeps its own count, and the line says so. Load runs and queue age are C1.
8. **One report builder,** `packages/reference-agent/test/nft-lines.ts`, unless T99's `nft-report.ts` takes inputs (re-anchor).
9. **T99b shares T95c's packing** (`packed-box.ts`) rather than copying it.
10. **Rows:** D-T99a-1 (kind D, REC.2: the sweep and pipe readings) and D-T99b-1 (kind D, REC.2: the cold cache). No row is opened for the Linux lines: LV-12 owns them (START, point 7).

## 2. Moved items

| Item | Source | Insert |
|---|---|---|
| NFT-1's per-step driver on the composed world, macOS | T99 deliverable 1 (measurement); ruling 1 point 1 | T99a |
| AC1's per-envelope runs (N ≥ 5, warm-ups discarded) | T99 AC1; ruling 1 point 8 | T99a |
| NFT-1's Linux line, not-run `unavailable` | ruling 1 point 2 | stays in T99's report; T99a carries it |
| NFT-6's past-cap cases, incl. `runs/list`, `runs/events`, `runs/receipts` | T99 deliverable 3; AC3; ruling 1 points 1 and 8; plan check | T99a |
| NFT-6's report lines with the S4 stage each relies on | T99 deliverable 3, AC3 | T99a |
| REQ-ARCH-909 and REQ-ARCH-911 stamps (those parts) | T99's stamps | T99a |
| NFT-3 cold start per role, packed box | T99 deliverable 2; AC2; ruling 1 point 1 | T99b |
| NFT-4 resident memory per role | T99 deliverable 2; AC2 | T99b |
| NFT-4 200-step figure | plan check ("taken on T99a's run, or not-run") | data T99a, line T99b |
| AC2's statement that no claim follows | T99 AC2 | stays T99's (its report statement) |
| REQ-ARCH-910 stamp | T99's stamps | T99b |
| Report form, `checkNftReport`, NFT-2, NFT-5, seeded regression, AC4, AC5, ADR-387, D-T99-1 to -5 | ruling 1 points 1, 3, 4, 8 | stay T99's |

## 3. NFT-6 (C0 caps; cited at 697a65ea)

| Cap | Overflow outcome | Relies on, or case to add |
|---|---|---|
| kernel stream queue 256 (`packages/kernel/src/streams.ts:36`, :103–112) | `slow`, then `evicted` with `resumeFrom` | landed `packages/kernel/test/c0-runs.test.ts:254` (INJ-01r) |
| steering `maxQueued` 16 (`packages/kernel/src/kernel.ts:2901–2905`; `packages/sdk/src/defaults/debt.ts:52`) | `bounds_exceeded` | landed `packages/kernel/test/control.test.ts:940` |
| `runs/list`, `runs/events`, `runs/receipts` limit 1024 (`packages/contracts/src/sources/engine.ts:130`, :189, :193, :213; `packages/kernel/src/methods.ts:347–364`) | `engine/invalid_params` (`packages/kernel/src/engine.ts:356–362`) | **add:** `packages/kernel/test/c0-runs.test.ts`, beside :138, :346 |
| receipt horizon 1024 (`packages/kernel/src/engine.ts:58`, :200–207) | `outcome-unknown`, `receipt_expired` | landed `packages/kernel/test/engine.test.ts:259` (not in the plan check) |
| live-run slot (`packages/sdk/src/defaults/composed-engine.ts:213`, :237) | `run_limit_reached` | landed `packages/sdk/test/composed-engine.test.ts:133` (the plan check says :142) |
| broker batch 32 (`packages/egress/src/broker.ts:75–78`, :319–328) | flush at the cap; loss recorded `egress.journal.gap` (`packages/egress/src/client.ts:530–565`) | **add:** 33–37 observations, `packages/egress/test/broker.test.ts`; S3 `packages/egress/test/broker-cases.ts:665` cited for the loss |
| ledger group 64 (`packages/ledger/src/ledger.ts:685–692`; `memory.ts:60`; `sqlite.ts:95`) | `envelope_invalid`, `group_over_limit` | **add:** `packages/ledger/test/content.test.ts`; S4 `packages/ledger/test/kit.ts:761–770` reads only `!ok`, looser |
| release chunks per decision (`packages/authority/src/release.ts:49–54`, :222–224, :436–447) | `limit_exceeded`, zero-filled | **add:** `packages/authority/test/release.test.ts`; landed :161 covers bytes only |
| closure frontier and residual pages (`packages/contracts/src/run/rules.ts:120–126`, :147–155, :236–245) | typed closure refusals | landed `packages/contracts/test/closure.test.ts:142` |
| start-up sweep `gcBatch` 256 (`composed-engine.ts:752–756`; `packages/ledger/src/sweep.ts:64–73`, :201–230) | `truncated`, `bound_reached`; rest actionable | landed `packages/ledger/test/sweep.test.ts:207`; reading (D-T99a-1) |
| skill catalogue caps | `bounds_exceeded:<at>` | the instructions kit's S4 (`packages/instructions/test/kit.ts:130–155`) |
| headless output, records 16, deltas 4, attachments 64 (`packages/reference-agent/src/headless-output.ts:39–50`) | back-pressure; deltas dropped and counted; cache bounded | landed `packages/reference-agent/test/headless-output.test.ts:99`, :121, :142 (not in the plan check) |
| sandbox interactive pipe 1 MiB (`packages/sandbox/src/macos/spawn.ts:26`, :173–200) | pull back-pressure | no case; reading (D-T99a-1); a real-backend case if ruled a queue |
| client read pages (`packages/reference-agent/src/headless.ts:79`; `conversation-view.ts:22`) | page by `after` | not caps an input exceeds; no line |
| operations list, `reconcileStart`, NotificationSink, SSE replay, export queue, viewer page, fleet pump | C1/C2 | not-run lines, as T99 commits them |

Not queues: serial promise chains (ledger, budget journal, supervisor, custody recorder) and input schema bounds. The kit S4 stage (`packages/testkit/src/kit.ts:94–99`, :650–676) checks `fires` true below and false at the boundary; whether it reads the exact refusal is each kit's predicate.

## 4. Needs at the re-anchor

- **T99a from T99:** `judgeNft`'s NFT-1 layout (draft assumes T72's pooled form); `nftReport`/`checkNftReport`; whether `nft-report.ts` takes inputs; the report path and the `blocked` reasons naming T99a; testkit 0.12.0; D-T99-1, -3, -5 as opened.
- **T99a from FIX.5:** `{}` env for a placement with no network (the composed world's default), `egress` 0.6.2, ADR-388; no change to `composed-world.ts`.
- **T99b from T99:** `NftTarget`'s memory unit; `judgeNft` on a non-timing sample set; D-T99-2, -5.
- **T99b from T99a:** `nft-lines.ts`' options; the record's `rss` field; ADR-389; `packed.test.ts` untouched.
- **T99b from FIX.5:** its `egress` in the pack list only.

## 5. Size at the point-2 prices

| Insert | File | Source raw | Cases raw | ×3.4 | ×2.9 |
|---|---|---|---|---|---|
| T99a | `nft1.test.ts` + `composed-world.ts` marks | 120 | 40 | 544 | 464 |
| T99a | `nft-lines.ts` + `nft-lines.test.ts` | 45 | 20 | 221 | 189 |
| T99a | kernel, ledger, authority, egress cases | 0 | 90 | 306 | 261 |
| **T99a** | | 165 | 150 | **1,071** | **914** |
| T99b | `packed-box.ts` (moved) | 55 | 0 | 187 | 160 |
| T99b | `fixtures/cold-start.mjs` | 60 | 0 | 204 | 174 |
| T99b | `nft34.test.ts` NFT-3 | 45 | 25 | 238 | 203 |
| T99b | `nft34.test.ts` NFT-4 | 25 | 20 | 153 | 131 |
| T99b | `nft-lines.ts` NFT-3/4 lines | 20 | 10 | 102 | 87 |
| **T99b** | | 205 | 55 | **884** | **755** |

Budget 700, read at up to about 1,225. Measured rates: T97a 2.0, T97b 2.2, T97c 3.5, T97c.1 2.5, T98 2.8, T98a 3.7, FIX.4 1.5. **Checkpoints:** T99a after the driver and AC1 (about 544 expected; stop past about 698; cut: the four past-cap cases); T99b after the box, fixture and NFT-3 (about 629 expected; stop past about 970; cut: NFT-4's custody-child line). A measured count is never multiplied by a factor.

## 6. Contracts naming T99 (at 697a65ea)

| Contract | Mention | Note for the split |
|---|---|---|
| `100_T99__nft-benchmarks.md` | itself | no amendment: the moves are in its PR, ADR-387 and D-T99-5 |
| `101_T100__leg-harness-g0-case-pre-registration.md` | (via reports) | yes, T99a and T99b |
| `105_T101__lv-01-composed-coding-eval-g0.md` | Depends on T99 | yes, T99b (REQ-ARCH-910) |
| `106_T102__lv-03-sandbox-probes.md` | REQ-ARCH-911 via D-T99-3 | yes, T99a (NFT-6) |
| `110_T106__lv-11-local-runner-pipeline.md` | Out of scope (T99); AC6 | yes, T99a and T99b |
| `129_T121__gate-live-1-exit-run-and.md` | D-T99-1 to -3 | yes, T99a and T99b |
| `095b_T94b…`, `096c_T95c…`, `098_T97…`, `098a_T97a…`, `099a_T98a…`, `099a_FIX.4…` | historical (next ticket or a later consumer) | no |
| `00_MANIFEST.md`, `DEFERRALS.md` | index and rows | the rows and lines above |

## 7. Points for the coordinator

1. NFT-1 under vitest's gated case instead of a plain-node script (choice 1).
2. No real `sandbox-exec` in NFT-1 or NFT-3/4 (choice 2; T99b's start only reads `macosFacts`/`checkHelper`).
3. The 200-step ceilings (choice 4): the `output.definitions` route, else a stop.
4. NFT-4's 200-step line as an upper bound from T99a's worker RSS (choice 5).
5. NFT-3's cold cache not-run `unavailable` with D-T99b-1 (choice 6).
6. Back-pressure as a bound (headless records, sandbox pipe) and the sweep's dropped truncation report: readings for D-T99a-1, or cases.
7. The broker batch flushes at its cap: a case shows no drop, S3 shows the loss record.
8. Additions to the plan check's list: the receipt horizon and the headless output bounds (cited); corrections: the ledger group (S4 looser, case added), the release chunk count (case added), the live-run slot's line (:133, not :142).
9. X3's N ≥ 5 for NFT-6: new cases overflow 5 times; cited landed cases keep their counts.
10. Linux lines: no row opened (LV-12's).

## 8. Validator

Ran once in tree mode on a 697a65ea archive copy with both rows after row `100`, both contracts, the Plan extensions and PHASE LOG lines, T99b's CURRENT STATE edit and the amendment notes (DEFERRALS notes not placed: D-T99-5 opens at T99's close). Result in the return message.

## T99a re-anchor at FIX.5's close (revision START 1 for T99a)

Read at 1ffdac80 (T99 landed at c738b996, FIX.5 at 1ffdac80). The diff 697a65ea..1ffdac80 touches, among T99a's cited or touched paths, only `packages/egress/src/client.ts` (FIX.5; the journal-gap anchors move :530–565 → :576–611, text unchanged) and the new testkit `src/nft.ts`, `test/nft-report.ts`, `test/nft.test.ts` and `docs/build/reports/T99-nft-macos.json` (T99). `packages/egress/src/broker.ts` is not in the diff. Versions: testkit 0.12.0 and egress 0.6.2, both consumed, neither moved by T99a. ADR-389 is free (the last is ADR-388).

Changes, by file and line (rev-2 lines), each marked:

| File:line | Change | Kind |
|---|---|---|
| contract :5 | Depends on: T99 landed (c738b996), FIX.5 landed (1ffdac80) | record |
| contract :19 | the not-run reasons `measured-by-t99a` (three lines) and `measured-by-t99b` named | name |
| contract :37–38 | ruling 1 for the T99 split with its SHA256; the review record path `<DAY>_insert-T99a/` | record |
| contract :43 | code cited at 1ffdac80 | anchor |
| contract :52 | the ceilings stop points to "Settled at the re-anchor" | record |
| contract :55 | the warm-up layout settled: the warm-up run is `nft1.run-1`'s warm-ups, runs 2–5 `warmups: []` (`timing.ts:212–215`, :367–391) | ruling application (C1, point 4) |
| contract :55 | `checkNftReport` takes several lines on one target (`nft.ts:435–460`, claims :239–257): the conditional stop removed | ruling application (point 4) |
| contract :64 | the builder replaces the three `measured-by-t99a` lines; NFT-1's two lines become ten, cells per run | ruling application (C1) |
| contract :65 | NFT-6 lines written in T99's `NftLine` form, not by `judgeNft` (which judges timing conditions only, `nft.ts:182–225`) | substantive (forced by T99 as built) |
| contract :65 | a line only for a cap with ≥ 5 overflows (`nft.ts:382–387`); other C0 caps listed in ADR-389, the run ledger and PR | substantive (forced by T99 as built) |
| contract :65 | T99's `operations-page` (C0, 100) read on the run pages: three lines, observed 1024, held | substantive (forced by T99's target) |
| contract :67 | `nft-report.ts` takes no inputs (:25–26, :118; ADR-387 decision 10): the builder stays | record |
| contract :71 | no `D-T99a-` id at 1ffdac80 | anchor |
| contract :77 | FIX.5's `{}` for no egress rule, `egress` 0.6.2, `broker.ts` unchanged | record |
| contract :85 | AC3: ten NFT-1 lines, claim met only when all are; NFT-6 lines for ≥ 5 overflows and `operations-page`; others listed; no `measured-by-t99a` left | ruling application (C1) and substantive (forced, as :65) |
| contract :122 | NFT-6 list cited at 1ffdac80 | anchor |
| contract :131 | `client.ts:576–611` | anchor |
| contract :144–156 | "Open at the re-anchor" replaced by "Settled at the re-anchor" and "Points for the coordinator"; builds-on at 1ffdac80 | record |
| contract :158 | what it takes from T99 and FIX.5, as built | name |
| contract :160–166 | size re-priced (345 raw: 1,173 / 1,001 / 856); checkpoint 595 expected, stop past 647; cut the past-cap cases (95 raw) | record |
| ledger :3–6 | known values filled; `<DAY>`, `<when>` placeholders; the rows and their dates; BUILD_INDEX seq 100b | record |
| ledger :16 | Plan extensions: ruling 1 for the split, review path, re-anchor at 1ffdac80, ten NFT-1 lines, new size, next T100 | record |
| ledger :22 | PHASE LOG: base 1ffdac8, the split's ruling, one line per run on Node 26, new size, 1 round, chainTip | record |
| ledger :32 | CURRENT STATE: T100 → T99a | record |
| ledger :38 | T100's note: NFT-1's lines per run | ruling application (C1) |
| ledger :59 | D-T99-5's insert note: `<when>`, the split's ruling | record |
| ledger :64–66 | close notes `<when>`; D-T99-1 ten lines | record |
| ledger :71 | D-T99a-1 opened `<when>` | record |
| ledger :83 | the re-anchor note, done | record |

Counts: 23 record, anchor or name changes; 5 ruling applications; 3 substantive changes (contract :65 and AC3 :85), all forced by T99 as built:
1. NFT-6's lines are built in T99's line form, because `judgeNft` judges only a timing record's condition.
2. Only caps with at least 5 overflows become lines, because `checkNftReport` refuses a measured line under 5 samples. The rest are listed in ADR-389.
3. T99's C0 `operations-page` target at 100 is read on the engine's 1024-item run pages, so its three lines are held.

Point 3's alternative, if no C0 surface is X3's operations list: a not-run line, class `skipped`, with a reason the coordinator names.

## T99b re-anchor at T99a's close (revision START 1 for T99b)

Read at 5108afc2 (T99 landed at c738b996, FIX.5 at 1ffdac80, T99a at 5108afc2). The diff 697a65ea..5108afc2 touches none of the paths T99b cites: `packed.test.ts` and its fixtures, `denial.mjs`, `first-run.mjs`, `engine.ts`, the supervisor, `sidecar.ts`, `host.ts`, `backend.ts`, `timing.ts` and `evidence.ts` are unchanged. It adds what T99b builds on: T99's `nft.ts`, and T99a's `nft-lines.ts`, `nft-lines.test.ts` and its two reports. Versions: testkit 0.12.0 and egress 0.6.2 are consumed, and T99b moves neither. ADR-390 is free (the last is ADR-389).

Changes, by file and line (rev-4 lines), each marked:

| File:line | Change | Kind |
|---|---|---|
| contract :5 | Depends on: T99a landed (5108afc2); T99 (c738b996) and FIX.5 (1ffdac80) landed | record |
| contract :16 | the 200-step figure is the warm-up run's (ADR-389 decision 4) | record |
| contract :29 | rulings 1 and 2 for the split with SHA256s; the review record `<DAY>_insert-T99b/` | record |
| contract :30 | ADR-389's decisions 4 and 6, T99a's run ledger | record |
| contract :31 | T99's contract has no split amendment note (review 2's replacement 8) | ruling application |
| contract :34–35 | code cited at 5108afc2; D-T99a-1 read only | anchor |
| contract :49 | the cold-cache pointer to "Settled at the re-anchor" | record |
| contract :52 | `nft-lines.ts` extended in place with `--insert T99b` and `t99bReport` (:169–200, :208); T99a's report and checks unchanged | record (settles the builder) |
| contract :53 | NFT-3: two lines a target, warm (`judgeNft`) and cold-cache (not-run) | name |
| contract :54 | NFT-4's lines in T99's `NftLine` form from one function, outside `judgeNft` (`nft.ts:182–225`), as ADR-389 decision 6 and ruling 2 point 4 accept for NFT-6 | substantive (forced by T99 as built) |
| contract :55 | the 200-step line: the warm-up run's peak, 1,707 MiB, held, in ADR-389 decision 4's words; `samples` the warm-up run's 199 steps (`nft.ts:382–388` refuses fewer than 5) | record (START item 2) and substantive (the samples count) |
| contract :58 | ADR-390 records NFT-4's lines outside `judgeNft` under ADR-387's revisit trigger | ruling application (ruling 2 point 4's condition) |
| contract :60 | no `D-T99b-` id at 5108afc2 | anchor |
| contract :73 | AC3: no `measured-by-t99b` line; the 200-step line held | substantive (forced, as :54–55) |
| contract :106 | the NFT-4 miss case compares `observed` to the limit, met at the limit (review 2's replacement 4, in T99b's form) | ruling application |
| contract :109–121 | the 200-step note in ADR-389's words; "Settled at the re-anchor"; points for the coordinator; builds-on at 5108afc2 | record |
| contract :123 | what it takes from T99, T99a and FIX.5, as built | name |
| contract :125–133 | re-priced: 320 raw, 1,088 / 930 / 853; checkpoint 663 expected, stop past 800; cut NFT-4's custody-child line | record |
| ledger :3–6 | the known values filled; `<DAY>`, `<when>` and `<sha>` placeholders; the rows with their dates; BUILD_INDEX seq 100c | record |
| ledger :16 | Plan extensions: the split's rulings, review path, re-anchor at 5108afc2, the builder, NFT-4's form, the 200-step line, the size, next T100, the last insert | record |
| ledger :22 | PHASE LOG: base 5108afc, the split's rulings, the 200-step line, the builder, the size, 1 round, chainTip | record |
| ledger :32 | CURRENT STATE: T100 → T99b | record |
| ledger :56–59 | D-T99-5's insert note in the last cell (review 2's finding 4), `<when>`, the split's rulings | ruling application |
| ledger :64–65 | the flip and the D-T99-2 note in the precedent's form, "Change commit <sha> …" (review 2's finding 5) | ruling application |
| ledger :70 | D-T99b-1's evidence fixture-verified, then engineered (review 2's replacement 27, in T99b's form) | ruling application |
| ledger :81 | the re-anchor note, done | record |

Counts: 20 record, anchor or name changes; 6 ruling applications; 3 substantive changes, all forced by T99 as built:
1. NFT-4's lines are written in T99's line form outside `judgeNft`, which judges only timing conditions. This follows ruling 2's conditions for NFT-6: one verdict function, a built-entry case with its mutant, and ADR-390 under ADR-387's trigger.
2. The 200-step line counts the warm-up run's 199 steps as its samples, because `checkNftReport` refuses a measured line under 5.
3. AC3 adds no `measured-by-t99b` line and the 200-step line held.
