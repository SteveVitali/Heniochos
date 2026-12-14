# FIX.6 — The flow context's fan-in

- **Spec:** `docs/tickets/100d_FIX.6__flow-context-fan-in.md` (SHA256 `34922996…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-6`, base `stevenvitali/heniochos-spec1-t99b` at `66916b66` (FIX.6's insert, on T99b's close `9d50783d`). PR stacked (opened by the coordinator at landing).
- **Run:** two worker contexts. The first (2026-12-13) was cut by the weekly usage limit at 01:41Z, after `sdk`'s whole suite passed, with nothing committed. The second took over at 2026-12-14T17:00:22Z under the coordinator's START 2 (`_coordinator/2026-12-14-FIX.6-worker-2-start.txt`), reviewed the inherited work against the contract, and re-ran every gate, the base run and the mutants in its own windows. Each context ran claude-code/claude-opus-5-5/xhigh.
- **Rulings in the run:** worker ruling 1 for FIX.6 (`_coordinator/2026-12-14-FIX.6-worker-ruling-1.txt`, SHA256 de0b3575…): gate run 1's v24 krn-221 `kit-run-threw` for the unchanged context kit is not FIX.6's, one whole-gate rerun under addendum 9, and an OPEN FINDINGS line; worker ruling 2 for FIX.6 (`_coordinator/2026-12-14-FIX.6-worker-ruling-2.txt`, SHA256 8a7ec75f…): AC9's record, measured on battery power, stands without a rerun, the deviation stated.
- **Commits:**
  - the change (`fix(sdk): each flow context fact joins only the segment facts its chain has not (FIX.6, ADR-391)`, `99c6fe62`): `sdk`'s `src/defaults/run-flow.ts` and `src/defaults/composed-resume.ts`, `README.md`, `package.json` (0.17.6) with its package report; `test/composed-flow-fanin.test.ts` (new), `test/flow-support.ts`, `test/composed-flow.test.ts`, `test/approval-support.ts` and `test/composed-context.test.ts`; the record `docs/build/reports/FIX.6-nft1-macos.json`; ADR-391 and the ADR index;
  - then the close (`docs(build): close FIX.6`): the run ledger, this body, DEFERRALS, BUILD_INDEX and LEDGER.
- **ADR:** ADR-391 records the fan-in (the joined set `chained`, "already joined" exactly, the request with nothing new, the composition kept, a refusal marking nothing, one set per flow); why every label is unchanged, superseding ADR-326 decision 6's "dropping none" for a context record's `inputs` only; the resume's re-join and the forwarded `flow`, superseding ADR-326 decision 7's "does not forward the test probe" for the test probe only; the consumers; the evidence run's figures beside T99a's; the forms not taken; the leak's reading; and D-FIX.6-1's ten readings.
- **Requirement ids:**
  - **REQ-SEC-704** (spec :2310), stamped as a part, fixture-verified (AC1 to AC6): a composed run's whole model context propagates its label through the prior retained state, so each context's label is the full join of every segment and summary so far, across redaction, compaction and a resume (ADR-391 decisions 1 to 3). It stays indexed to T70; its LV-06 leg stays D-T70-6 (T116).
  - **REQ-ARCH-909** (spec :1205), stamped as a part, fixture-verified (AC9): NFT-1's measurement after the fix, on T99a's driver run alone by its `COMMAND`, a dated record with N = 5 runs after a warm-up run; NFT-1 stays held (ADR-391 decision 5). It stays indexed to T99; its LV-11 leg stays D-T99-1 (T106).
  - **Bound, not stamped:** REQ-SEC-702 (:2308), REQ-SEC-703 (:2309) and REQ-SEC-705 (:2311), T70's (authenticated facts, the join, the indicator: each unchanged and read by the label; D-T70-2 holds their LV-01 legs); REQ-DX-110 (:4472), `sdk` assembly code adding no mechanism.

## Summary

Every composed model request's `flow.context.bound` re-joined all of the request's segment facts, composing them past 32 through `retained-state` derivations (ADR-326 decision 6, "dropping none"), so the run stream grew with the square of the run: the fan-in half of the LEDGER's 2026-12-13 NFT-1 growth finding. FIX.6 closes it in `sdk` only (ruling 1 on the finding, option A).

- **The fan-in** (`run-flow.ts`). The run flow keeps one set, `chained`, of the segment facts a committed context joined, by identity. After the segment loop a request takes `prior` once; its new facts are its distinct segment facts not in the set, in segment order; with none it names its first fact again, since a context record's `inputs` holds at least one. The composition past `FLOW_LIMITS.inputs` stays, over the new facts with `prior` counted. The set gains the new facts only once the context commits, so a refused segment, derivation or context marks nothing. A resumed run's flow starts with the set empty, and the rebind is unchanged, so its first request re-joins once.
- **`CoveredRequest`** gains `prior` (internal). The module doc and `requests()`'s doc say what a context names.
- **The forwarded `flow`** (`composed-resume.ts`, one line): `resumedBuild` forwards `options.flow` to `buildRun`, so a resumed run's test probe is told its flow. The engine's `buildOf` never passes `flow`, so only a test reaches it.
- **Unchanged:** every label (the join is idempotent and `prior` always joined); every record kind and schema; no group merges and no `flow.label.bound`, model-output derivation or `flow.context.bound` is dropped; the fence, lease, budget, flow, secret-use and request checks; the rebind; every package but `sdk`.
- **The README:** the "Flow facts and secret use" bullet gains one sentence, and its evidence row names the new file.

## Deviations

One: AC9's evidence run ran on battery power (98% to 93%, low power mode off, no sleep or wake in its window) against the contract's "on AC power"; worker ruling 2 let the record stand without a rerun, since the counts are power-independent and the fit stop's figures are far inside their bounds, and the absolute timings are readings, never a gate. Otherwise every deliverable is built as the contract gives it; the named cut (AC3 with `redactFirst`'s move) was not taken. The points the contract left to the worker are in ADR-391 (decision 9): the set `chained`, beside `latest`; the case file's helpers `world`, `shell`, `talking`, `utf8`, `idOf`, `fresh` and `inputsOf`, with AC5's `rows` and `tally`; its worlds `fanin-growth`, `fanin-redacted`, `fanin-resumed` and `fanin-direct`, runs 81 to 84; AC1's `talk-1` (`xxxx`) and AC3's three programs (`xxxx`, `yyyy`, `zzzz`); AC4's placed `CHECK` call; AC5's probe refusing `label_unsealed`.

Two notes on the forms:
- **AC4 runs over `approvalWorld`,** the landed resume case's world, as its contract names `startAsking` and `resumeAsking`. Its start makes one `shell` call to `CHECK` before the asked call, since a resumed `any` run with no recorded probe fails closed `enforcement_unavailable` (ADR-288 decision 5).
- **AC1's print** gives each step's commit groups, summed inputs and flow-record payload bytes in one line, never asserted.

## The landed assertions this change touches

The files that read the changed path or count flow records (notes.md § 4.2) passed unchanged in both gate runs' completed lines, but for AC6's lines:
- **changed, as AC6 gives it:** `composed-flow.test.ts`' flow-cover case: its segment check (the old :126) now reads "each segment's fact is among its context's inputs, or a segment of an earlier covered request", with its comment, and the case calls `fullJoin` after the prior chain;
- **in `sdk`, unchanged:** the rest of `composed-flow.test.ts`, the flow-table case's `[32, 8]` and its digest checks included (its 40 facts are new to the run); `composed-rebind.test.ts`; `composed-scan.test.ts`; `composed-model.test.ts`; `composed-recorded-request.test.ts`; `composed-request-check.test.ts` with `request-check-support.ts`; `composed-secret-use.test.ts`; `run-egress.test.ts`; `composed-context.test.ts` (its edit case, with `redactFirst` now imported from `flow-support.ts`); and every other `sdk` case (147 files, 560 passed, 1 skipped);
- **the kits:** the composition census (`sdk`'s `test/census.ts`, no entry added), krn-221's member kits (unchanged; gate run 1's v24 `kit-run-threw` is § Verification's), T97c.1's secret census (`tooling/test/secret-census-run.test.mjs`), `tooling/test/sdk-composed-containment.test.mjs` (25/25) and `tooling/test/sdk-composed-macos.test.mjs` (3/3);
- **in `reference-agent`:** `nft1.test.ts`' short-run case and its held-record case (T99a's path, unchanged), and every other case (215 passed, 2 skipped). No `reference-agent` file changes.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | "names only new facts over 41 requests: no retained-state derivation, the groups and inputs a step flat, every label the full join (AC1)" (`composed-flow-fanin.test.ts:60`): no `retained-state` derivation (:75); each context's `inputs` exactly its new facts (:77); groups and summed inputs over steps 31 to 40 at most those over 2 to 11 (:89, :90); `fullJoin` (:91). Printed: groups 17 at step 1 then 15; summed inputs 3 a step; bytes 4,777 then 4,778. At 66916b66: :75 (68 derivations), :77, :89 (18 > 15), :90 (93 > 32) fail; groups 15 rising to 18, inputs 12 rising to 93, bytes 10,499 rising to 64,257 |
| AC2 | fixture-verified | `fullJoin(flow)` (`test/flow-support.ts`), both ways (the request's own segments with its `prior`'s label; the flat join from request 0's `prior`), each `isDeepStrictEqual` to the context's label; called in AC1, AC3, AC4, AC5 and AC6; every call passes at 66916b66 and after; M2 fails it in AC5 |
| AC3 | fixture-verified | "names a redacted output's re-rendered chunk as new and no fact of an earlier request, its old fact joined through the prior (AC3)" (:97): the re-rendered chunk's fact new and among the inputs; no fact of an earlier request named (fails at the base: 9); the old fact not a segment and in the flat join; `fullJoin` (:134) |
| AC4 | fixture-verified | "re-joins a resumed run's segment facts once, over the rebound prior, and only new ones after (AC4)" (:137), over `approvalWorld`: the first request's `prior` the rebind's last context by its sealed label's digest (:164–168); it names all 13 distinct segment facts (:171); the second names none of the first's (:173; fails at the base, 12); `fullJoin` from the rebound prior (:174) |
| AC5 | fixture-verified | "names a request's first fact again when nothing is new, and marks nothing for a request refused at its context (AC5)" (:177): request 92 names [A0] with 91's context as `prior` (:251, :252); no context with no input (:254); request 93 refused at its context: B's two roots commit and no context does (:256, `[2, 0]`), and it is not covered (:257); request 94's `prior` 92's context, naming B's two facts (:259, :260); request 96 names [C0] (:263); `[32, 8]` for 95 alone (:267); `fullJoin` (:236). At the base: :251 ([0,1,2]), :260 (5), :263 ([5,6]), :267 ([32,8,32,8]) fail |
| AC6 | fixture-verified | `composed-flow.test.ts`' flow-cover case: the segment check reads the chain, its comment says so, `fullJoin` after the prior chain; its other assertions unchanged; 8/8 at the base and after |
| AC7 | fixture-verified | M1 to M7 below, each building, each failing its named cases, each restored byte-exact, none committed |
| AC8 | fixture-verified | the files above unchanged; the gate (§ Verification, run 2 green whole); fake credentials only; § Host safety; size § Size |
| AC9 | fixture-verified | met, with the battery deviation (worker ruling 2): `docs/build/reports/FIX.6-nft1-macos.json` (§ Verification, the evidence run), measured on battery power (low power mode off, no sleep), against AC9's "on AC power"; the counts are power-independent, the timings are not; the fit stop not fired |
| AC10 | engineered | ADR-391 |
| AC11 | engineered | the LEDGER's CLOSED line for the fan-in half and its OPEN FINDINGS line on `kit-run-threw` (worker ruling 1); notes, no flip, on D-T99-1, D-T70-2 and D-T70-6; D-FIX.6-1 opened; all in the close commit |
| universal | engineered | the gate green (run 2); each new behaviour with a test that fails without it (M1 to M7); REQ-SEC-704 and REQ-ARCH-909 stamped; ADR-391; BUILD_INDEX row `100d`; LEDGER advanced; dates from the clock; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only |

## Mutants

Each by `mutate.py` on `run-flow.ts` (M5 on the rebind's seeding), `tsc` exit 0 before its run, run on the three case files with hard and soft assertions, restored byte-exact (`cmp`), never committed (2026-12-14T17:09:03Z to 17:10:13Z):

| mutant | diff | failing cases (hard; soft adds) |
|---|---|---|
| M1, "dropping none" restored | `const fresh = inputs;` | AC1 :75 (soft :77, :89 18 > 15, :90 93 > 32); AC3 :129; AC4 :173; AC5 :251 (soft :260, :263, :267) |
| M2, `prior` dropped | `facts.context(joined, body, {})` | AC4 :165 (no `prior`); AC5's `fullJoin` :236, missing calls 91 (both ways) and 92 to 96 (flat): 91, 92 and 94 as the contract names, 93 because without its prior its context's label holds one provenance and seals under the flag, and 95 and 96, which hold no model turn either; the landed prior chain `composed-flow.test.ts:159` |
| M3, marked before the context commits | the `chained.add` loop before `facts.context` | AC5 :260 only (request 94 names A's first fact, not B's two) |
| M4, empty `inputs` when nothing is new | `let joined = fresh;` | AC5 :251 (request 92 names none; soft :254, :263) |
| M5, the rebind's seeded facts marked | `chained.add(made.value)` after `seeded.set` | AC4 :171 (the first resumed request names 2 of its 13 facts) |
| M6, the composition removed | the loop's bound `> Infinity` | the flow-table case, `composed-flow.test.ts:202`, its request refused `bounds_exceeded` (read by one confined rerun printing the assertion whole, restored) |
| M7, only direct inputs marked | `for (const f of joined)` | AC5 :263 (request 96 names two derivations; soft :267, `[32, 8, 32, 8]`) |

## Host safety

Every new or changed case runs the fixture backend over the composed world with `no-network.js` first, loopback only, per-test temporary roots under the system temp directory, no real home and fake credentials; none uses real `/usr/bin/sandbox-exec`, a TTY or a wall-clock sleep. AC4 follows the landed resume case's form over `approvalWorld`, as its contract names `startAsking` and `resumeAsking`. The evidence run is T99a's driver as committed (fixture backend, scripted transport). `HOME` for every test, mutant and evidence run was a scratch root outside the worktree. No incident.

## Deferrals

- **Opened (kind D, REC.2):** D-FIX.6-1, ADR-391's readings (1) to (10).
- **Noted, no flip** (the ledger lines' § 5.2 forms): D-T99-1, D-T70-2 and D-T70-6.
- **Closed:** none. The fan-in half of the LEDGER's 2026-12-13 NFT-1 growth finding closes by its CLOSED line; the rest stays REC.2's through D-FIX.6-1. Worker ruling 1's OPEN FINDINGS line records krn-221's causeless `kit-run-threw` (owner: REC.2 routes it).

## Versions

`sdk` 0.17.5 → 0.17.6, a patch: `api/package.api.json` moved only its version line, `api/index.api.json` did not move, and `pnpm semver` read no change. `reference-agent`'s peer `^0.17.0` holds it (ADR-340 decision 11), so no range moved, nor its `workspace:*` dev edge. No other package moved, and `pnpm-lock.yaml` is unchanged.

## Verification

The final gate ran twice on the same tree (`git diff -- packages` SHA256 d377db5c…, the new case file dbb8f94e…), each command through one helper that read the free disk first and recorded the time, load, free disk, swap, `pmset -g batt`'s first line and pmset's last three Sleep, Wake or DarkWake lines before and after. No disk wait and no interruption. pmset's last three lines never moved across either run (the latest a Wake at 16:47:23Z), so the host did not sleep in any window.

**Gate run 1** (kept as evidence; worker ruling 1):

| command | window | result | load (1 min) start, end; swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 17:17:27Z to 17:18:59Z | 50/50, 84 s | 9.93, 21.06; 3,699 to 3,627 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 17:19:14Z to 17:32:28Z | exit 1: v24.22.2 fail (49 of 51, `//#test:tooling` 740 of 741), v26.13.0 pass (51/51, tooling 741) | 17.80 (peak about 28), 11.29; 3,627 to 3,850 MB |

The v24 failure: `standalone.test.mjs > testkit's own kit through its own runner (AC9) and CI-11a over the tree > krn-221.conformance-kits: …`, 185,990 ms, `AssertionError: expected [ { rule: 'REQ-KRN-221', …(4) } ] to deeply equal []`, its one finding `{ code: "kit-run-threw", path: "packages/context/test/kit.ts" }`, with no case named: the kit child's bare `catch` (`tooling/kits/standalone.mjs:271`, `:282`) hides the cause. `context`'s closure is `contracts` and `testkit`, which FIX.6 does not change; `context`'s own suite passed on the same line (130/130), and no `context` build overlapped the tooling task. turbo then stopped `sdk`'s still-running suite (31 of 147 files reported, none failing). It was not a timeout by its named cause, so the worker returned TICKET-BLOCKED; worker ruling 1 accepted it as not FIX.6's and ordered one whole-gate rerun under addendum 9.

**Gate run 2** (2026-12-14, evidence of its own window; a 15 s sampler logged the load and swap; power AC until LV-11's end, battery after, recorded and gone on):

| command | window | result | load (1 min) start, end; swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 17:36:40Z to 17:37:14Z | 50/50, 31.6 s | — |
| `TURBO_FORCE=true pnpm test:matrix` | 17:37:24Z to 17:49:47Z | 51/51 on v24.22.2 (6 m 34.3 s) and v26.13.0 (5 m 47.2 s): tooling 741, `sdk` 560 (1 skipped), `reference-agent` 215 (2 skipped), `ledger` 218, `context` 130 on each | 9.55 (peak 37.43 at 17:40:06Z), 11.72; 3,818 of 5,120 to 5,059 of 6,144 MB |
| `pnpm lv11` (CONF_TERMS by path, floor 50) | 17:50:16Z to 18:00:30Z | exit 1: 59/66 pass, 6 not run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221), red only on scope-104 `corpus-not-supplied`; scope-107, plat-100, plat-410 and krn-224 pass | 9.08, 10.65; 5,051 to 4,507 MB |
| `pnpm format:check` | 18:00:53Z to 18:01:10Z | clean | battery |
| `TURBO_FORCE=true pnpm lint` | 18:01:19Z to 18:02:20Z | 51/51 | 9.92, 18.30 |
| `pnpm api` | 18:02Z | 85 reports; only `sdk`'s `package.api.json` version line moved | — |
| `pnpm semver` | 18:02Z | `pass (0 change(s) against HEAD)` | — |
| `pnpm registry:check`, `pnpm schemas:check` | 18:02Z | no drift | — |

`pnpm-lock.yaml` is unmoved. No signal death and no `SIGABRT` or `intern.c` line on either run.

The watched times in gate run 2 (v24, then v26):
- **`sdk`'s suite:** 271.4 and 247.0 s (147 files; against T99b's 185.0 and 182.8 s at loads 4.7 to 8.0). `composed-flow-fanin.test.ts` 20.4 and 21.0 s, its slowest case AC1 at 15.0 and 14.9 s (AC3 1.7 and 1.5, AC4 2.3 and 2.7, AC5 1.4 and 1.9 s); `composed-flow.test.ts` 9.8 and 7.7 s (the flow-cover case 1.6 and 1.5 s); `composed-context.test.ts` 23.0 and 26.4 s (slowest 2.3 and 3.4 s); the files calling `resumeAsking`: `composed-resume-approvals.test.ts` 2.5 and 1.9 s, `composed-instructions.test.ts` 6.7 and 6.3 s; `composed-secret-use.test.ts`' first case 1.9 and 2.4 s, passing (its 2 s bound is on each answer); `composed-tools.test.ts` 28.4 and 33.6 s; `composed-skills-direct.test.ts` 3.7 and 1.9 s.
- **`sdk-composed-containment.test.mjs`:** 25/25, 71.9 and 74.5 s; the :932 case 2.34 and 2.43 s; the fence across two takeovers 4.47 and 4.83 s; T97b's death case 1.38 and 2.56 s.
- **krn-221:** 115.4 and 108.3 s (600 s trigger); in gate run 1, 186.0 s (failed) and 114.4 s.
- **The context kit's shard tests:** 13.3, 10.4 and 9.4 s; 9.5, 6.2 and 5.2 s.
- **The composition census:** 10/10, 61.3 and 42.0 s, no entry added; its real-tree cases 17.1, 12.8 and 11.4 s; 11.4, 8.9 and 8.3 s.
- **T97c.1's census:** 2/2, 7.0 and 5.7 s.
- **`ledger`'s `append.test.ts:94`:** 11.0 and 9.4 s. **`reference-agent`:** 85.2 and 81.1 s.
- **The tooling suite:** 741/741, 311.5 and 274.2 s; the package-reading checks: adoption-graph 42.5 and 39.5 s, package-rules 4.0 and 4.4 s, contracts-peers 49 and 64 ms, reference-agent-graph 3.1 and 3.2 s, engine-surfaces 184 and 298 ms, glossary 733 and 936 ms, licence 10.4 and 7.4 s, front-door 138 and 109 ms, api-report 54.6 and 36.9 s.

No ADR-267 or ADR-271 trigger fired.

**The evidence run (AC9)**, after gate run 2 and a forced build (`TURBO_FORCE=true pnpm build`, 25/25), alone, from `packages/reference-agent`, `HOME` in scratch: T99a's `COMMAND` with only `T99A_NFT1_OUT` changed, to `$PWD/../../docs/build/reports/FIX.6-nft1-macos.json`, on Node 26.13.0 from the toolchain path, 2026-12-14T18:04:22Z to 18:12:18Z (474 s), exit 0, 1 passed and 2 skipped. Before: load 8.71 / 14.04 / 16.35, 22 GiB free, swap 4,483 of 6,144 MB; after: load 10.16 / 11.30 / 13.73, 24 GiB, swap 4,467 MB. **Power: battery** before and after (98% to 93%; `lowpowermode 0`), against AC9's "on AC power"; pmset's last three lines unchanged, so no sleep or wake in the window. A wait for AC power (18:15:47Z to 18:24:29Z) did not see it return, and worker ruling 2 let the record stand: measured on battery power (low power mode off, no sleep); the counts are power-independent, the timings are not. The record, as the driver wrote it: SHA256 0301436d6ef6b944d5f3467232f5e3e1afee4bfbf2b89a53c9885c6c2803fbc3, 149,050 bytes; the case asserts it passes `checkTimingClaim`.

Beside T99a's record, by one one-off command reading both and writing nothing (`python3 -I -B fit.py T99a-nft1-macos.json FIX.6-nft1-macos.json`; per step k = 1 to 199, the median of the six runs' samples, least squares):

| figure | FIX.6 | T99a |
|---|---|---|
| per-step fit | 81.46 + 2.339k + 0.0034k² ms, RMS 27.2 ms | 82.55 + 2.625k + 0.0306k² ms, RMS 8.4 ms (the diagnosis's 85 + 2.60k + 0.0308k²) |
| a linear fit's RMS | 29.0 ms | 90.6 ms |
| median step at k = 1, 51, 101, 151, 199 | 100.5, 211.5, 372.6, 508.2, 603.4 ms | 103.8, 297.1, 671.8, 1,164.7, 1,810.9 ms |
| records and commit groups a run | 3,226 in 3,019 (16.13 and 15.10 a step) | 4,614 in 4,407 (23.07 and 22.04) |
| p50 (median across the five runs, nearest rank) | 379.0 ms (323.7 to 433.8) | 666.8 ms (650.6 to 670.8) |
| p99 | 892.2 ms (708.3 to 1,911.0) | 1,809.9 ms (1,780.7 to 1,870.1) |
| warm-up run's resident set, peak and steady | 894 and 555 MiB | 1,707 and 1,108 MiB |
| host | load 8.8 at the start, battery | load 2.9, AC power |

The fit stop does not fire: the k² term is below about 0.0154 (half T99a's), and 3,226 records a run are below 4,614. NFT-1 stays held (5 and 20 ms). The stream bytes are in neither record; AC1's printed flow-record bytes a step stand for them: 4,777 then 4,778 after, 10,499 rising to 64,257 at the base.

**Development runs** (2026-12-14, before the gate, my windows): the base run (66916b66's `run-flow.ts` with only `CoveredRequest.prior` exposed, the final cases with soft assertions) 4 failed, 8 passed, every `fullJoin` passing, as the AC table gives; the fix 25/25 over the three case files; the mutants above; `tsc` and eslint on the changed files; `pnpm lint:glossary`; tooling `api-report`, `licence` and `glossary`.

## Size

Hand-written lines, added plus removed by `git diff --numstat` against `66916b66`, never multiplied:

| deliverable | files | lines |
|---|---|---|
| 1, the fan-in, its docs and the version | `run-flow.ts` 37, `README.md` 4, `package.json` 2 | 43 |
| 3, the forwarded `flow` | `composed-resume.ts` 1 | 1 |
| 2, the cases | `composed-flow-fanin.test.ts` 269 (new), `flow-support.ts` 59 (`fullJoin` and its imports, and `redactFirst` moved in), `composed-context.test.ts` 35 (`redactFirst` moved out, its imports), `composed-flow.test.ts` 10 (AC6), `approval-support.ts` 9 (`resumeAsking`'s `build`) | 382 |
| **in all** | | **426** |

The checkpoint (the source, `fullJoin`, the new file's header, helpers and AC1, AC6 and the version) read about 183, under the stop at about 493, so the work went on. The whole is 426 against the 600 budget, read at up to about 1,050 (the `redactFirst` move, about 30 lines each way, counted both ways; once, about 396). The contract priced 254 raw plus 9; the measured whole is about 1.6 times that. Besides these: the package report (2 lines), ADR-391, its index row and the record.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` comment or `@ts-expect-error` was added, and no style configuration was touched.

## Known limits

- **NFT-1 stays held:** its macOS targets are 5 and 20 ms; the per-step rest grows about linearly (D-FIX.6-1 readings (1) to (4)).
- **A context's record no longer cites every segment behind it;** LV-01 and LV-06 read its label or follow `prior` (D-T70-2, D-T70-6).
- **A resumed run's first request re-joins all of its segment facts once** (reading (6)), and a request with nothing new names its first fact again (reading (7)).
- **krn-221's kit child hides a thrown cause:** worker ruling 1's OPEN FINDINGS line, REC.2's to route.
- **The engine's `approvalsOf` and `fencesOf`** keep one entry per run, by design (reading (5)).
- **No LV cell is claimed:** T101, T106, T116 and T121 own the live legs.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
