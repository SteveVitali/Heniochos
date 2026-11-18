# Spike measurement sheet — R4 / snapshot-cadence

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `R4` / `snapshot-cadence` |
| Question answered (one sentence) | For long runs, which P-replay snapshot cadence keeps resume time under a stated target (≤ 50 ms at the median and ≤ 100 ms at the maximum, anchored on R2 REQ-RUN-249's 50 ms replay target for a 200-step run) while keeping projection storage linear in run length, comparing full replay against snapshot cadences K ∈ {10, 50, 1000} steps on fixture runs of 500, 2,000 and 4,000 steps (OBS-R1-004)? |
| Claim type | performance (local, provisional: one host, one fixture family) and mechanism (snapshot validation and fallback) |
| Spike code | `spikes/R4-snapshot-cadence/` at commit `uncommitted WIP` (file sha256 values in §5) |
| Author / session | R4 worker (wave 3, `synthesize-spec mode=run`) |
| Started / finished | `2026-10-26T04:02:42Z` / `2026-10-26T04:07:07Z` (measured run 2026-10-26T04:05:55Z–04:06:43Z) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 (`sw_vers`; `uname -a`: Darwin 23.4.0, `RELEASE_ARM64_T6030`) |
| CPU / RAM | Apple M3 Pro, 12 cores, 38,654,705,664 bytes (36 GiB) (`sysctl -n machdep.cpu.brand_string hw.memsize hw.ncpu`) |
| Runtime versions | Node `v26.12.0` (L1's verified install under `~/heniochos-audits/_tools/L1/node-v26.12.0-darwin-arm64/`), bundling SQLite `3.54.0` (`process.versions.sqlite`) |
| Dependency versions | none (node: built-ins only: `node:sqlite`, `node:crypto`, `node:fs`, `node:child_process`, `node:perf_hooks`); no lockfile |
| Remote services | none |
| Credentials used | none |
| Network conditions | not used |

## 3. Budget pre-flight

n/a (local only, $0).

## 4. Commands

```sh
# from the repo root
~/heniochos-audits/_tools/L1/node-v26.12.0-darwin-arm64/bin/node --no-warnings spikes/R4-snapshot-cadence/run.mjs
# defaults from inputs/workload.json: steps 500,2000,4000; 2 warm-ups + 7 measured repetitions per cell
```

Procedure (run.mjs):
1. For each length n, generate a deterministic synthetic run and append it to a fresh `node:sqlite` store (WAL; `synchronous=OFF` for the build, because append latency is R2's measurement, R2 F4, and resume reads are unaffected by the setting), one transaction per commit group with a compare-and-set on `(fence, head)` and a per-event chain link `sha256(prev ‖ record ‖ body)` (R2 §7.6).
2. While appending, fold the run into two P-replay state shapes and, at the end of every K-th step (after the step's tool settles), write a snapshot row for every (shape, K) policy: `(seq, format, fold_impl digest, anchor_hash = chain hash at seq, state digest, bytes, state JSON)`. Record the expected state digest at the two crash positions.
3. For each cell, spawn a fresh Node process (explicit environment allowlist: `PATH`, `HOME`) that opens the store read-only, selects the newest snapshot at or before the crash position whose format, fold-implementation digest, anchor hash (one point read of the event row) and state digest all check, reads the suffix, verifies every chain link from the anchor, folds it, and compares the resulting state digest with the expected one. `totalMs` covers open, snapshot selection and parse, suffix read, chain verification and fold; process start-up is excluded.
4. Two crash positions per cell: **worst** = the end of step n − 1 (with K dividing n, the suffix is K − 1 steps, the largest possible), **end** = the end of step n.
5. Two mechanism-check policies on the 500-step run: `check-anchor` (the newest bounded K = 10 snapshot carries a wrong anchor hash) and `check-impl` (every snapshot carries another fold-implementation digest).

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Workload parameters | `spikes/R4-snapshot-cadence/inputs/workload.json` | `4507785dca3e3ced62df61d0c92ef19ae9a9d3978c8d65831b22e5692c9d379e` | seed 20261026; tool calls per step {0: 0.05, 1: 0.75, 2: 0.15, 3: 0.05} (mean 1.2, as R2's workload); output mix as R2's; spill above 16 KiB; compaction at 480,000 bytes of context |
| Entry point | `spikes/R4-snapshot-cadence/run.mjs` | `37ffba96f36b6aa9f25d18c992639ad8314c153256fdb84fa9c69fb216357d9f` | |
| Resume child | `spikes/R4-snapshot-cadence/resume.mjs` | `74c7c659af15dbee990027ca1bc7b92e03c9c4bceb1a925e0e6c397a36205d8a` | |
| Fold | `spikes/R4-snapshot-cadence/lib/fold.mjs` | `e5f6ea6393e9e3bb08dc6ee0ed68d7f5735ab21f3b0b70671bb54f0c1396bed8` | this digest is also the fold-implementation id the snapshots record |
| Workload generator | `spikes/R4-snapshot-cadence/lib/workload.mjs` | `031bfad1aef72e524aad5a50fa6d75628dc742ecdf8e1c5f4f53380056948421` | |
| Store | `spikes/R4-snapshot-cadence/lib/store.mjs` | `d7701de3fdf6059cfd11093690b642a78f481ad0af5bd251b1a6e5b5514798ef` | |
| Canonical JSON and PRNG | `spikes/R4-snapshot-cadence/lib/canon.mjs` | `843be15b8c50f2d233ef6e9a62c31f0764525faa5d504d3808f3527b5f1f045a` | |

**Fixture shape.** Each step writes the six model-step events of K1 §7.1 and R2 §3.5 (`ledger.step.opened` with its directive, `budget.reservation.made`, `model.call.requested`, `model.call.completed`, `budget.usage.consumed`, `ledger.step.closed`) and, per tool call, R3's five (`effects.effect.intended`, `authority.decision.recorded`, `effects.effect.dispatched` (its own commit for `irreversible` `shell`), `sandbox.exec.completed`, `effects.effect.settled` with a K2 `out:<n>` spill binding above 16 KiB), plus `context.compaction.recorded` with a `hist:<n>` binding when the context passes the threshold. Content is by reference only (keyed-digest-shaped refs), which is R2's D7 rule; resume reads metadata only. Resulting runs: 500 steps → 5,979 events (593 effects); 2,000 → 24,292 (2,451); 4,000 → 47,835 (4,754), just under R2 REQ-RUN-248's 50,000-event stop. Logical event-row bytes (body + hash + correlation id + nine fixed columns): 2.47 MB, 10.03 MB, 19.78 MB (about 413 bytes per event, against R2 F6's 384 bytes per event on Linux).

**State shapes.** `bounded` = what resume needs: run status, plan and strategy identity, counters (budget dimensions, guards, last-progress position), open effects, the pending model call, the handle table and high-water marks, the epoch, the current epoch's transcript items and the last request's chunk count. `full` = `bounded` plus every settled effect and every transcript item of every epoch (a snapshot of everything, the full-checkpoint shape R1 F9 measured as quadratic).

## 6. Raw results

Raw output: `spikes/R4-snapshot-cadence/out/raw-2026-10-26T04:05:55Z.jsonl`, sha256 `ec94b1467c111b2fbeeb802a9b98245e5c4ab72f61237795aeaf3f065fc61337`, 418 lines (1 environment line, 3 build lines, 414 resume lines: 92 warm-ups and 322 measured). Summary: `out/summary-2026-10-26T04:05:55Z.json`, sha256 `7e6d0319500dcfa6403693b6abbd9c8e04195749440e0ac40bc97c3e41a7c1e8`. Every one of the 414 resumes ended with `chainOk: true` and `digestOk: true` (the resumed state equals the state folded from position 1).

### 6.1 Resume time, `totalMs` (N = 7 measured per cell after 2 discarded warm-ups)

Median (max). "Suffix" is the number of events folded after the snapshot.

| Run length (events) | Policy | Worst position: median (max) ms | Suffix events | End position: median (max) ms | Snapshot used (bytes) at worst |
|---|---|---|---|---|---|
| 500 steps (5,979) | full replay | 32.50 (73.63) | 5,971 | 32.55 (52.03) | none |
| | bounded K = 10 | 2.28 (2.66) | 104 | 0.66 (0.97) | 18,761 |
| | bounded K = 50 | 5.25 (5.34) | 590 | 0.70 (0.71) | 25,329 |
| | bounded K = 1000 | 32.27 (164.05) | 5,971 | 32.67 (35.47) | none (no snapshot below step 1,000) |
| | full K = 10 | 3.02 (3.19) | 104 | 1.66 (1.90) | 266,808 |
| | full K = 50 | 6.05 (6.79) | 590 | 1.75 (1.85) | 245,480 |
| | full K = 1000 | 34.98 (47.16) | 5,971 | 32.90 (33.29) | none |
| 2,000 steps (24,292) | full replay | 115.91 (120.15) | 24,284 | 112.90 (133.78) | none |
| | bounded K = 10 | 2.56 (2.76) | 109 | 1.13 (1.35) | 36,832 |
| | bounded K = 50 | 5.52 (5.70) | 590 | 1.18 (1.52) | 42,073 |
| | bounded K = 1000 | 61.66 (88.17) | 12,129 | 1.39 (2.43) | 27,012 |
| | full K = 10 | 6.46 (7.94) | 109 | 4.47 (4.94) | 1,109,027 |
| | full K = 50 | 9.29 (14.96) | 590 | 4.37 (4.71) | 1,087,655 |
| | full K = 1000 | 62.86 (72.38) | 12,129 | 4.52 (13.53) | 557,840 |
| 4,000 steps (47,835) | full replay | 216.54 (248.42) | 47,827 | 215.18 (271.38) | none |
| | bounded K = 10 | 2.54 (3.08) | 105 | 1.25 (1.44) | 74,597 |
| | bounded K = 50 | 6.62 (6.96) | 605 | 1.80 (2.02) | 63,005 |
| | bounded K = 1000 | 61.48 (75.54) | 11,844 | 1.63 (2.07) | 60,953 |
| | full K = 10 | 10.05 (10.64) | 105 | 8.60 (8.79) | 2,172,520 |
| | full K = 50 | 15.60 (16.82) | 605 | 9.62 (23.73) | 2,148,619 |
| | full K = 1000 | 66.52 (79.41) | 11,844 | 9.78 (11.58) | 1,640,466 |

Snapshot selection and parse (`snapshotMs`, median at the worst position): bounded 0.19–1.32 ms; full 1.17 ms (500 steps), 3.06–4.27 ms (2,000), 8.22–9.83 ms (4,000). Store open: median 0.49 ms over all measured resumes. Peak resident set of the resume process: full replay 75.8 MB (500 steps) to 86.8 MB (4,000); bounded K = 50 61.6–65.5 MB; full K = 50 65.5–110.0 MB.

### 6.2 Mechanism checks (500-step run, N = 7 each)

| Policy | Position | Rejected snapshots | Snapshot used | Suffix events | Median ms | State digest equals full fold |
|---|---|---|---|---|---|---|
| `check-anchor` (newest anchor hash wrong) | worst | 1 | seq 5,737 (the previous one) | 234 | 3.11 | yes, 7/7 |
| `check-anchor` | end | 1 | seq 5,737 | 240 | 3.08 | yes, 7/7 |
| `check-impl` (another fold implementation) | worst | 49 (all) | none: full replay | 5,971 | 32.69 | yes, 7/7 |
| `check-impl` | end | 49 (all) | none: full replay | 5,977 | 32.57 | yes, 7/7 |

### 6.3 Snapshot storage per run (bytes of snapshot state)

| Run length | Policy | Snapshots | Keep all | Keep latest 2 | Largest | Keep all ÷ event bytes |
|---|---|---|---|---|---|---|
| 500 | bounded K = 10 / 50 / 1000 | 50 / 10 / 0 | 729,211 / 167,187 / 0 | 40,187 / 46,755 / 0 | 26,701 | 0.30 / 0.07 / 0 |
| 500 | full K = 10 / 50 / 1000 | 50 / 10 / 0 | 6,973,614 / 1,503,840 / 0 | 538,647 / 517,319 / 0 | 271,839 | 2.83 / 0.61 / 0 |
| 2,000 | bounded K = 10 / 50 / 1000 | 200 / 40 / 2 | 5,069,262 / 1,032,115 / 66,650 | 76,470 / 81,711 / 66,650 | 45,145 | 0.51 / 0.10 / 0.01 |
| 2,000 | full K = 10 / 50 / 1000 | 200 / 40 / 2 | 112,275,620 / 22,902,037 / 1,672,277 | 2,223,464 / 2,202,092 / 1,672,277 | 1,114,437 | 11.2 / 2.28 / 0.17 |
| 4,000 | bounded K = 10 / 50 / 1000 | 400 / 80 / 4 | 15,429,316 / 3,056,219 / 181,924 | 132,814 / 121,222 / 119,170 | 76,892 | 0.78 / 0.15 / 0.01 |
| 4,000 | full K = 10 / 50 / 1000 | 400 / 80 / 4 | 435,890,509 / 88,046,171 / 5,440,678 | 4,348,694 / 4,324,793 / 3,816,640 | 2,176,174 | 22.0 / 4.45 / 0.28 |

SQLite file sizes after the build (events plus every policy's snapshots side by side, so not separable per policy): 13.7 MB, 154.1 MB, 570.2 MB.

### 6.4 Snapshot write cost (serialise, digest and insert; CPU only, `synchronous=OFF`)

| Run length | Shape | K = 10: median per snapshot (amortised per step) | K = 50 | K = 1000 |
|---|---|---|---|---|
| 500 | bounded | 0.083 ms (0.011 ms) | 0.127 ms (0.003 ms) | — |
| 500 | full | 0.384 ms (0.059 ms) | 0.480 ms (0.013 ms) | — |
| 2,000 | bounded | 0.150 ms (0.022 ms) | 0.192 ms (0.004 ms) | 0.314 ms (0.0003 ms) |
| 2,000 | full | 2.074 ms (0.225 ms) | 2.115 ms (0.050 ms) | 2.986 ms (0.003 ms) |
| 4,000 | bounded | 0.323 ms (0.040 ms) | 0.319 ms (0.008 ms) | 0.430 ms (0.0005 ms) |
| 4,000 | full | 4.810 ms (0.528 ms) | 5.020 ms (0.114 ms) | 7.959 ms (0.008 ms) |

## 7. Repetitions and variance

| Condition (worst position) | N | Mean | Median | Std dev | Min | Max | IQR | Not-scorable |
|---|---|---|---|---|---|---|---|---|
| 500 full replay | 7 | 38.86 | 32.50 | 15.43 | 31.66 | 73.63 | 32.42–34.69 | 0 |
| 2,000 full replay | 7 | 115.64 | 115.91 | 3.44 | 112.07 | 120.15 | 112.39–118.29 | 0 |
| 4,000 full replay | 7 | 224.68 | 216.54 | 13.32 | 212.76 | 248.42 | 215.58–231.94 | 0 |
| 4,000 bounded K = 10 | 7 | 2.64 | 2.54 | 0.22 | 2.44 | 3.08 | 2.52–2.68 | 0 |
| 4,000 bounded K = 50 | 7 | 6.58 | 6.62 | 0.29 | 6.20 | 6.96 | 6.36–6.79 | 0 |
| 4,000 bounded K = 1000 | 7 | 64.03 | 61.48 | 6.70 | 58.72 | 75.54 | 59.59–66.64 | 0 |
| 4,000 full K = 50 | 7 | 15.28 | 15.60 | 1.03 | 13.88 | 16.82 | 14.50–15.84 | 0 |

- Local timing: N = 7 per cell (≥ 5), with 2 warm-ups per cell discarded and counted (92 in all).
- Two single outliers (500-step full replay max 73.63 ms; 500-step bounded K = 1000 max 164.05 ms, which is also a full replay) sit far above their cells' third quartiles (34.69 and 37.05 ms); they are host scheduling noise in a fresh process and are reported, not removed.
- Full replay scales at about 4.5 µs per event (32.5 ms / 5,971; 216.5 ms / 47,827), so it crosses the 50 ms median target at roughly 11,000 events (about 900 steps of this mix).

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| Cadence K | 10, 50, 1000 | yes: worst-case suffix ≈ 12 × (K − 1) events; resume 2.5 / 5.5–6.6 / 61–62 ms at 2,000–4,000 steps | §6.1 |
| Cadence K = 1000 on a 500-step run | — | **inert** (no snapshot is ever taken below step 1,000; identical to full replay) | §6.1 rows "bounded K = 1000", 500 steps |
| State shape | bounded, full | yes: snapshot parse grows with run length for `full` (8–10 ms at 4,000 steps), not for `bounded`; storage differs by 20–30× | §6.1, §6.3 |
| Crash position | worst, end | yes for K ≤ n (suffix K − 1 steps versus 0); none for full replay | §6.1 |
| Run length | 500, 2,000, 4,000 | yes: full replay linear in events; snapshot policies nearly flat for `bounded` | §6.1 |

## 9. Cost per paid batch

n/a (local only; no paid calls). Inference cost of the session is `not measured`.

## 10. Limitations and threats to validity

- **One host, warm page cache.** macOS on an M3 Pro with the store file in the OS page cache (the build had just written it). A cold read after a reboot, a slower disk or a Linux VM will be slower; the ratios between policies (suffix length dominates) should hold. Not measured on Linux, Windows or Postgres.
- **Synthetic fold.** The fold is a compact stand-in for K1's `KernelState`, R3's effect table and K2's handle table and transcript view; a real kernel fold (strategy `reduce`, K2's state manifest, guard counters) costs more per event. Resume time is proportional to the suffix, so a heavier fold scales every row by the same factor; the cadence choice is robust to a factor of about 7 before K = 50 leaves the 50 ms target.
- **Metadata only.** No content is read; a real resume also reads the last request's manifest (one content read, about 39 µs on Linux per R2 F10) and folds K2's lineage for a fork.
- **Build durability.** Snapshots were written with `synchronous=OFF`; a durable snapshot commit would add one `fsync` per snapshot (R2 F4: about 0.6 ms per commit on Linux; more on macOS with `fullfsync`, R2 F21). Snapshots are disposable projections, so they need not be `fsync`ed.
- **Run shape.** One turn, a coding mix at 1.2 tool calls per step, compaction every few dozen steps. Runs with many turns, idle periods, subagents or hosted participants were not generated.
- **Fixed positions.** Two crash positions per cell (worst and end), not a distribution of random crash points; the worst position bounds the suffix.
- **State shape choice.** The `bounded` shape omits settled effects and earlier epochs because resume does not consult them (R3 §6.2 acts on open and unresolved effects; K2 resume needs the current epoch and the handle table). A design that needs them in memory would pay the `full` shape's costs.

## 11. Result and scope

- **Performance (provisional, fixture-verified):** full replay meets the 50 ms median target only up to about 11,000 events (about 900 steps); at 2,000 and 4,000 steps it takes 116 and 217 ms. K = 1000 leaves a worst case of about 61 ms at the median (88 ms maximum), above the target. K = 50 keeps the worst case at 5.3–6.6 ms median and at most 7.0 ms (bounded shape) at every length up to the R2 event budget; K = 10 at 2.3–2.6 ms but with five times the snapshot writes.
- **Storage:** with the bounded shape and **keep the latest two snapshots**, snapshot storage per run is 40–133 KB, 1.6–1.9 % of event bytes at 500 steps and 0.6–0.7 % at 4,000, and grows only with the handle table (linear). Keeping every snapshot is superlinear for both shapes (bounded K = 10: 0.73 → 5.07 → 15.43 MB; full K = 10: 7.0 → 112 → 436 MB, 22 × the event bytes at 4,000 steps), which is LangGraph's quadratic-checkpoint result (R1 F9) reproduced.
- **Mechanism (fixture-verified):** a snapshot with a wrong anchor hash is rejected and the previous one used; snapshots written by another fold implementation are all rejected and the resume falls back to full replay; in every case the resumed state equals the full fold (414 of 414).
- **Does not show:** behaviour on a real kernel, Postgres, cold caches, power loss, or a run with subagents, forks or hosted participants.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | run before return; result recorded in the note's closing checks |
| Raw captures redacted | n/a (no network, no headers, no credentials) |
| Spike tree imports nothing from outside `spikes/R4-snapshot-cadence/` except node: built-ins | yes |

## 13. Proposed resource-log rows

These spike rows are already included in the unit-level rows of the note's "Proposed register entries" (the spike's 5 minutes are inside the unit's elapsed minutes); merge the note's rows only.

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R4,inference_usd,,USD,not-measured,"R4 spike is local and model-free; no paid calls; host inference not metered; blank is unknown never zero",2026-10-26T04:07:07Z
R4,elapsed_minutes,5,,actual,"spike wall clock from tree creation 2026-10-26T04:02:42Z to sheet figures 2026-10-26T04:07:07Z (build and measured run 48 s)",2026-10-26T04:07:07Z
```
