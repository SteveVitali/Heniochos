# Spike measurement sheet — U4 / live-delivery

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `U4` / `live-delivery` |
| Question answered (one sentence) | What is the cross-process live-delivery latency (Postgres `LISTEN/NOTIFY` wake-up plus a per-run cursor read; SQLite `PRAGMA data_version` polling by a second local process), p50 and p99, from the writer's acknowledged commit to the moment a second process holds the committed rows (OBS-R2-003)? |
| Claim type | performance (N = 5 replicates per condition after one discarded warm-up; one host) and mechanism (per-run cursors deliver every committed event exactly once and in order under four concurrent writers) |
| Spike code | `spikes/U4-live-delivery/` at commit `uncommitted WIP` (file sha256 in §5) |
| Author / session | U4 worker (fresh context; Claude Opus 5.5 (1M) at XHigh, Q-38) |
| Started / finished | `2026-10-26T02:09:24Z` (tree written) / `2026-10-26T02:22:30Z` (container and volume removed, summaries written) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214), Darwin 23.4.0, arm64 (`sw_vers`, `uname -a`) |
| CPU / RAM | Apple M3 Pro, 12 cores, 38,654,705,664 bytes (`sysctl -n machdep.cpu.brand_string hw.ncpu hw.memsize`) |
| Runtime versions | Node `v26.12.0` (bundled SQLite 3.54.0) and Node `v24.22.0` (SQLite 3.53.4), darwin-arm64 tarballs from `~/heniochos-audits/_tools/L1/` (sha256 `2a154d4a5458930e0a2d6a1ecf64eddf5a2b3e1c13636b609c2ecb042e8c4553` and `6a9724d9b50a5f22b4816cded441b5a8d9ddae546191a5e5b7efa5a5e2ee26d5`, each equal to its line in the nodejs.org `SHASUMS256` copy beside it); Docker Engine 29.1.3 (Docker Desktop); PostgreSQL 16.4 (`PostgreSQL 16.4 on aarch64-unknown-linux-musl, compiled by gcc (Alpine 13.2.1_git20240309) 13.2.1 20240309, 64-bit`) from the pre-existing image `postgres:16.4-alpine` (id `5660c2cbfea5`), run with `synchronous_commit=on`, `fsync=on`, `max_connections=50` |
| Dependency versions | `spikes/U4-live-delivery/package-lock.json` sha256 `481c968bf2a644f093e167e9f2a2092132c5e8ce2b1e9f244204806dc37b1893`; `pg@8.23.1` (`dist.shasum` `e4848051a04aa2f968fd5671d075f89e5e7918b9`, published 2026-09-30) and its 13 transitive packages (pg-cloudflare 1.4.1, pg-connection-string 2.14.1, pg-int8 1.0.1, pg-pool 3.14.0, pg-protocol 1.16.1, pg-types 2.2.0, pgpass 1.0.5, postgres-array 2.0.0, postgres-bytea 1.0.1, postgres-date 1.0.7, postgres-interval 1.2.0, split2 4.2.0, xtend 4.0.2), installed with `npm install --before=2026-10-19T00:00:00Z --ignore-scripts` so every package is past the 7-day floor (Q-6, Q-47); `pg` sets `TCP_NODELAY` on its socket (`node_modules/pg/lib/connection.js` line 44) |
| Remote services | none; Postgres on `127.0.0.1:55433` inside the local Docker Desktop VM |
| Credentials used | none (trust authentication on a loopback-only port; `provided: n/a`) |
| Network conditions | loopback only; every Postgres round trip crosses Docker Desktop's host-to-VM port forward |

## 3. Budget pre-flight

n/a (local only, $0).

## 4. Commands

```sh
# from the repo root
df -h ~                                    # 28 GiB free (>= 8 GiB required before starting Postgres)
(cd spikes/U4-live-delivery && npm install --before=2026-10-19T00:00:00Z --ignore-scripts --no-audit --no-fund)
bash spikes/U4-live-delivery/pg-up.sh      # container u4-spike-pg, volume u4-spike-pgdata, 127.0.0.1:55433
N26=~/heniochos-audits/_tools/L1/node-v26.12.0-darwin-arm64/bin/node
N24=~/heniochos-audits/_tools/L1/node-v24.22.0-darwin-arm64/bin/node
$N26 spikes/U4-live-delivery/run.mjs --reps 1 --warmup 0 --groups 20 --tag smoke     # smoke run, discarded
$N26 spikes/U4-live-delivery/run.mjs --reps 5 --warmup 1 --groups 200 --tag v26.12.0  # 2026-10-26T02:11:07Z–02:17:13Z
$N24 spikes/U4-live-delivery/run.mjs --reps 5 --warmup 1 --groups 200 --tag v24.22.0 --only sqlite-poll-1ms,sqlite-poll-5ms,pg-notify,pg-notify-4w   # 02:17:52Z–02:21:16Z
node spikes/U4-live-delivery/summarize.mjs v26.12.0
node spikes/U4-live-delivery/summarize.mjs v24.22.0
bash spikes/U4-live-delivery/pg-down.sh    # removes u4-spike-pg and u4-spike-pgdata only
```

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Workload | generated in `proc.mjs`: per commit group, three events (`ledger.step.opened`, `budget.reservation.made`, `model.call.requested`) of about 300 bytes of JSON metadata each, appended in one transaction under a compare-and-set on `(run, fence, head)` as in R2 §3.6; 200 groups per writer per replicate | n/a (generated) | no secrets, no proprietary material |
| Pacing | `paced`: 10 ms + U(0, 50) ms between groups (deterministic mulberry32 seed per replicate), so the writer's phase is spread across every poll period tested; `burst`: back-to-back | — | the smoke run used 20 + U(0, 10) ms and showed beating against a 25 ms poll, so the jitter was widened before the measured runs |
| Conditions | `sqlite-inproc` (writer and subscriber in one process: read after the commit returns); `sqlite-poll-1ms`, `-5ms`, `-25ms` (second process polls `PRAGMA data_version` on its own connection, then reads `events` after its per-run cursor); `sqlite-watch+50ms` (`fs.watch` on the `-wal` file plus a 50 ms safety poll); `sqlite-poll-5ms-burst`; `pg-notify` (writer issues `pg_notify('ledger_u4', '<run>:<lastSeq>')` inside the append transaction; a second process holds a `LISTEN` connection and, on each notification, reads `events WHERE run_key = $1 AND seq > $cursor` on a second connection); `pg-notify-burst`; `pg-notify-4w` (four writer processes on four runs, one consumer with per-run cursors) | — | SQLite opened with `journal_mode=WAL`, `synchronous=FULL`, `fullfsync=ON` (macOS), as REQ-RUN-205 requires |
| Spike files | `run.mjs` `d98678df2ce106afc71a860af252cc3bb38ce7e20456c418cb71981fe18f647e`; `proc.mjs` `0923f9b2f10e951a92a8c61259888c0e24ba5defb57ed11589e972f340c93ec6`; `summarize.mjs` `f55f57c2c8446b14457b3a3af4d42fbdff7a944ff55f0e7930c3b5fe10f9aea6`; `pg-up.sh` `31a75cf3abd3b0a7febfc39d3dbc98b42cf34501a4395ab2b2e85685211765b4`; `pg-down.sh` `ec1bb97e5ad8d27175bbd2f8ce3c14866d38aec782703c59ef07bbd84b5bb52a`; `package.json` `6c913561011c982060dbea94ae18d9aba1f98e2fb89e9998113b1b401c44764f` | | |

**Metric.** Latency of a commit group = (consumer's `process.hrtime.bigint()` immediately after its cursor read returned the group's last event) − (writer's `process.hrtime.bigint()` immediately after `COMMIT` returned). `wake` = consumer's detection instant (notification handler entry, or the `data_version` change observed) − writer's acknowledgement; `read` = delivery − detection; `notify` = notification arrival − writer's acknowledgement. Percentiles are nearest-rank. **Clock check:** before each run the orchestrator exchanged 200 ping-pongs with a child; every child stamp fell inside the parent's send/receive bracket (200/200 in both runs), so `hrtime` is one host-wide monotonic clock across these processes.

## 6. Raw results

### Node v26.12.0 (all nine conditions)

Node v26.12.0, SQLite 3.54.0, darwin/arm64; started 2026-10-26T02:11:07.520Z

Clock check: 200/200 child stamps inside the parent's send/receive bracket; max |offset| 414 µs; RTT p50 19.8 µs

Postgres round-trip baseline (SELECT 1, host to container): n 500, p50 246 µs, p99 912 µs, max 1797 µs

| condition | measured reps | warm-ups | groups/rep | p50 µs (pooled) | p99 µs (pooled) | max µs | per-rep p50 range | per-rep p99 range | wake p50 / p99 µs | read p50 / p99 µs | notify p50 / p99 µs | missing / dup / out-of-order | negatives | consumer CPU % of a core (median) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sqlite-inproc | 5 | 1 | 200 | 48.7 | 188 | 1794 | 45.0–58.2 | 139–252 | 3.8 / 20.5 | 44.5 / 158 | — | 0 / 0 / 0 | 0 | n/a |
| sqlite-poll-1ms | 5 | 1 | 200 | 677 | 1362 | 5591 | 636–736 | 1308–1537 | 616 / 1298 | 49.5 / 178 | — | 0 / 0 / 0 | 0 | 1.4 |
| sqlite-poll-5ms | 5 | 1 | 200 | 3082 | 6309 | 8757 | 2810–3159 | 6141–6353 | 3031 / 6190 | 53.8 / 207 | — | 0 / 0 / 0 | 0 | 1.2 |
| sqlite-poll-25ms | 5 | 1 | 200 | 13966 | 26705 | 29181 | 12084–15442 | 26090–26951 | 13229 / 26152 | 57.4 / 312 | — | 0 / 0 / 0 | 0 | 0.6 |
| sqlite-watch+50ms | 5 | 1 | 200 | 21270 | 49642 | 52132 | 18274–23841 | 48288–50252 | 21242 / 49540 | 53.9 / 218 | — | 0 / 0 / 0 | 0 | 0.6 |
| sqlite-poll-5ms-burst | 5 | 1 | 200 | 3125 | 6326 | 7237 | 2811–3206 | 6204–6586 | 2971 / 6232 | 42.4 / 230 | — | 0 / 0 / 0 | 0 | 2.0 |
| pg-notify | 5 | 1 | 200 | 817 | 4526 | 30177 | 794–841 | 2201–9688 | 47.0 / 241 | 769 / 2929 | 32.5 / 228 | 0 / 0 / 0 | 1 | 1.1 |
| pg-notify-burst | 5 | 1 | 200 | 348 | 2224 | 6588 | 313–487 | 1424–2809 | 18.1 / 104 | 319 / 1656 | 14.0 / 94.7 | 0 / 0 / 0 | 0 | 5.4 |
| pg-notify-4w | 5 | 1 | 800 | 545 | 2745 | 33975 | 481–602 | 1770–3464 | 36.2 / 988 | 489 / 2358 | 21.2 / 237 | 0 / 0 / 0 | 0 | 1.9 |

| condition | mean poll period ms (median over reps) | wake sources (poll / watch) | notifications per group | cursor reads per group |
|---|---|---|---|---|
| sqlite-inproc | — | — | — | — |
| sqlite-poll-1ms | 1.26 | 1000 / 0 | — | — |
| sqlite-poll-5ms | 6.08 | 1000 / 0 | — | — |
| sqlite-poll-25ms | 26.72 | 943 / 0 | — | — |
| sqlite-watch+50ms | 18.93 | 676 / 324 | — | — |
| sqlite-poll-5ms-burst | 6.12 | 474 / 0 | — | — |
| pg-notify | — | — | 1.000 | 1.000 |
| pg-notify-burst | — | — | 1.000 | 1.000 |
| pg-notify-4w | — | — | 1.000 | 1.000 |

## Per replicate (latency µs: p50 / p99 / max)

| condition | rep | warm-up | p50 | p99 | max | events delivered / expected |
|---|---|---|---|---|---|---|
| sqlite-inproc | 0 | yes (discarded) | 47.3 | 106 | 216 | 600 / 600 |
| sqlite-inproc | 1 | no | 45.0 | 164 | 528 | 600 / 600 |
| sqlite-inproc | 2 | no | 50.7 | 166 | 1794 | 600 / 600 |
| sqlite-inproc | 3 | no | 47.0 | 139 | 153 | 600 / 600 |
| sqlite-inproc | 4 | no | 58.2 | 252 | 919 | 600 / 600 |
| sqlite-inproc | 5 | no | 48.6 | 181 | 265 | 600 / 600 |
| sqlite-poll-1ms | 0 | yes (discarded) | 724 | 1808 | 2964 | 600 / 600 |
| sqlite-poll-1ms | 1 | no | 683 | 1403 | 1786 | 600 / 600 |
| sqlite-poll-1ms | 2 | no | 736 | 1537 | 1609 | 600 / 600 |
| sqlite-poll-1ms | 3 | no | 642 | 1400 | 5591 | 600 / 600 |
| sqlite-poll-1ms | 4 | no | 676 | 1335 | 1387 | 600 / 600 |
| sqlite-poll-1ms | 5 | no | 636 | 1308 | 1323 | 600 / 600 |
| sqlite-poll-5ms | 0 | yes (discarded) | 3226 | 6315 | 6848 | 600 / 600 |
| sqlite-poll-5ms | 1 | no | 3080 | 6195 | 6214 | 600 / 600 |
| sqlite-poll-5ms | 2 | no | 3032 | 6141 | 6274 | 600 / 600 |
| sqlite-poll-5ms | 3 | no | 2810 | 6345 | 6639 | 600 / 600 |
| sqlite-poll-5ms | 4 | no | 3150 | 6353 | 8757 | 600 / 600 |
| sqlite-poll-5ms | 5 | no | 3159 | 6309 | 6782 | 600 / 600 |
| sqlite-poll-25ms | 0 | yes (discarded) | 13217 | 26643 | 27042 | 600 / 600 |
| sqlite-poll-25ms | 1 | no | 12084 | 26205 | 27060 | 600 / 600 |
| sqlite-poll-25ms | 2 | no | 13320 | 26090 | 27165 | 600 / 600 |
| sqlite-poll-25ms | 3 | no | 13232 | 26224 | 26705 | 600 / 600 |
| sqlite-poll-25ms | 4 | no | 15442 | 26836 | 27114 | 600 / 600 |
| sqlite-poll-25ms | 5 | no | 14757 | 26951 | 29181 | 600 / 600 |
| sqlite-watch+50ms | 0 | yes (discarded) | 22043 | 48312 | 51271 | 600 / 600 |
| sqlite-watch+50ms | 1 | no | 21486 | 49266 | 51517 | 600 / 600 |
| sqlite-watch+50ms | 2 | no | 18274 | 48288 | 49652 | 600 / 600 |
| sqlite-watch+50ms | 3 | no | 21308 | 49593 | 51963 | 600 / 600 |
| sqlite-watch+50ms | 4 | no | 19344 | 50252 | 52132 | 600 / 600 |
| sqlite-watch+50ms | 5 | no | 23841 | 49642 | 50930 | 600 / 600 |
| sqlite-poll-5ms-burst | 0 | yes (discarded) | 3077 | 6196 | 8040 | 600 / 600 |
| sqlite-poll-5ms-burst | 1 | no | 3206 | 6229 | 6326 | 600 / 600 |
| sqlite-poll-5ms-burst | 2 | no | 2811 | 6204 | 6367 | 600 / 600 |
| sqlite-poll-5ms-burst | 3 | no | 3078 | 6586 | 7237 | 600 / 600 |
| sqlite-poll-5ms-burst | 4 | no | 3187 | 6367 | 6528 | 600 / 600 |
| sqlite-poll-5ms-burst | 5 | no | 2897 | 6285 | 6494 | 600 / 600 |
| pg-notify | 0 | yes (discarded) | 816 | 2971 | 4748 | 600 / 600 |
| pg-notify | 1 | no | 841 | 9688 | 30177 | 600 / 600 |
| pg-notify | 2 | no | 794 | 2201 | 7492 | 600 / 600 |
| pg-notify | 3 | no | 811 | 3223 | 7658 | 600 / 600 |
| pg-notify | 4 | no | 833 | 2781 | 3450 | 600 / 600 |
| pg-notify | 5 | no | 810 | 5095 | 22164 | 600 / 600 |
| pg-notify-burst | 0 | yes (discarded) | 1083 | 7077 | 15321 | 600 / 600 |
| pg-notify-burst | 1 | no | 487 | 2809 | 6588 | 600 / 600 |
| pg-notify-burst | 2 | no | 364 | 1652 | 2520 | 600 / 600 |
| pg-notify-burst | 3 | no | 323 | 1424 | 2830 | 600 / 600 |
| pg-notify-burst | 4 | no | 313 | 1636 | 3681 | 600 / 600 |
| pg-notify-burst | 5 | no | 335 | 1765 | 2943 | 600 / 600 |
| pg-notify-4w | 0 | yes (discarded) | 492 | 3284 | 13109 | 2400 / 2400 |
| pg-notify-4w | 1 | no | 481 | 3464 | 33975 | 2400 / 2400 |
| pg-notify-4w | 2 | no | 602 | 2779 | 8758 | 2400 / 2400 |
| pg-notify-4w | 3 | no | 563 | 2230 | 3490 | 2400 / 2400 |
| pg-notify-4w | 4 | no | 561 | 1770 | 10550 | 2400 / 2400 |
| pg-notify-4w | 5 | no | 535 | 3230 | 9558 | 2400 / 2400 |

### Node v24.22.0 (floor; four conditions)

Node v24.22.0, SQLite 3.53.4, darwin/arm64; started 2026-10-26T02:17:53.086Z

Clock check: 200/200 child stamps inside the parent's send/receive bracket; max |offset| 435 µs; RTT p50 16.5 µs

Postgres round-trip baseline (SELECT 1, host to container): n 500, p50 241 µs, p99 1203 µs, max 1600 µs

| condition | measured reps | warm-ups | groups/rep | p50 µs (pooled) | p99 µs (pooled) | max µs | per-rep p50 range | per-rep p99 range | wake p50 / p99 µs | read p50 / p99 µs | notify p50 / p99 µs | missing / dup / out-of-order | negatives | consumer CPU % of a core (median) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sqlite-poll-1ms | 5 | 1 | 200 | 658 | 1301 | 4154 | 617–705 | 1275–1417 | 638 / 1256 | 20.7 / 95.7 | — | 0 / 0 / 0 | 0 | 1.4 |
| sqlite-poll-5ms | 5 | 1 | 200 | 3037 | 6225 | 6868 | 2640–3271 | 6108–6280 | 3100 / 6135 | 22.6 / 81.7 | — | 0 / 0 / 0 | 0 | 0.9 |
| pg-notify | 5 | 1 | 200 | 773 | 2579 | 6422 | 754–793 | 2082–2851 | 42.7 / 141 | 739 / 2509 | 31.8 / 108 | 0 / 0 / 0 | 0 | 0.9 |
| pg-notify-4w | 5 | 1 | 800 | 563 | 2950 | 9569 | 540–587 | 2735–3283 | 34.5 / 1003 | 489 / 2130 | 20.2 / 185 | 0 / 0 / 0 | 0 | 1.8 |

| condition | mean poll period ms (median over reps) | wake sources (poll / watch) | notifications per group | cursor reads per group |
|---|---|---|---|---|
| sqlite-poll-1ms | 1.26 | 1000 / 0 | — | — |
| sqlite-poll-5ms | 6.07 | 1000 / 0 | — | — |
| pg-notify | — | — | 1.000 | 1.000 |
| pg-notify-4w | — | — | 1.000 | 1.000 |

## Per replicate (latency µs: p50 / p99 / max)

| condition | rep | warm-up | p50 | p99 | max | events delivered / expected |
|---|---|---|---|---|---|---|
| sqlite-poll-1ms | 0 | yes (discarded) | 670 | 1324 | 1938 | 600 / 600 |
| sqlite-poll-1ms | 1 | no | 617 | 1417 | 4154 | 600 / 600 |
| sqlite-poll-1ms | 2 | no | 642 | 1290 | 1305 | 600 / 600 |
| sqlite-poll-1ms | 3 | no | 705 | 1295 | 1822 | 600 / 600 |
| sqlite-poll-1ms | 4 | no | 664 | 1306 | 1442 | 600 / 600 |
| sqlite-poll-1ms | 5 | no | 659 | 1275 | 1308 | 600 / 600 |
| sqlite-poll-5ms | 0 | yes (discarded) | 3024 | 6218 | 6291 | 600 / 600 |
| sqlite-poll-5ms | 1 | no | 3067 | 6280 | 6313 | 600 / 600 |
| sqlite-poll-5ms | 2 | no | 2640 | 6240 | 6868 | 600 / 600 |
| sqlite-poll-5ms | 3 | no | 3123 | 6108 | 6279 | 600 / 600 |
| sqlite-poll-5ms | 4 | no | 3149 | 6154 | 6298 | 600 / 600 |
| sqlite-poll-5ms | 5 | no | 3271 | 6152 | 6274 | 600 / 600 |
| pg-notify | 0 | yes (discarded) | 748 | 2425 | 3852 | 600 / 600 |
| pg-notify | 1 | no | 755 | 2811 | 4181 | 600 / 600 |
| pg-notify | 2 | no | 782 | 2336 | 3350 | 600 / 600 |
| pg-notify | 3 | no | 793 | 2579 | 3695 | 600 / 600 |
| pg-notify | 4 | no | 754 | 2082 | 3330 | 600 / 600 |
| pg-notify | 5 | no | 779 | 2851 | 6422 | 600 / 600 |
| pg-notify-4w | 0 | yes (discarded) | 602 | 2468 | 8713 | 2400 / 2400 |
| pg-notify-4w | 1 | no | 565 | 3172 | 6194 | 2400 / 2400 |
| pg-notify-4w | 2 | no | 587 | 3283 | 8258 | 2400 / 2400 |
| pg-notify-4w | 3 | no | 550 | 2735 | 6653 | 2400 / 2400 |
| pg-notify-4w | 4 | no | 540 | 3086 | 5199 | 2400 / 2400 |
| pg-notify-4w | 5 | no | 566 | 2828 | 9569 | 2400 / 2400 |

Raw output files (gitignored, in `spikes/U4-live-delivery/out/`): `raw-v26.12.0.jsonl` sha256 `13c9e285654b1f4c7740c4b5843eae876efd667fad30391d9366ee482e1385d1` (6,900,911 bytes, 58 lines); `raw-v24.22.0.jsonl` sha256 `46e7d30b8b69c2f4b9ae166802bd6bedfe0954e8e73232ca0034d8f41d4c8972` (4,121,865 bytes, 28 lines); `summary-v26.12.0.json` `164ccf0749faa866677ce0b2dc56ff1239b48e8f819777138db7d3d7d7087732`; `summary-v24.22.0.json` `885ea0816ae87c8a233e55914f882869c416fa397ec83590cd9d9447611d91da`.

## 7. Repetitions and variance

Node v26.12.0; statistics over the five measured replicates' own p50 and p99 (µs). Warm-ups: one per condition, discarded and counted (its p50/p99 in the last column).

| Condition | N (reps × groups) | Mean of rep p50 | SD of rep p50 | Mean of rep p99 | SD of rep p99 | Pooled p50 / p99 | Min rep p50 – max rep p99 | Not-scorable | Warm-up p50 / p99 |
|---|---|---|---|---|---|---|---|---|---|
| sqlite-inproc | 5 × 200 | 50 | 5 | 180 | 43 | 49 / 188 | 45 – 252 | 0 | 47 / 106 |
| sqlite-poll-1ms | 5 × 200 | 675 | 40 | 1,396 | 89 | 677 / 1,362 | 636 – 1,537 | 0 | 724 / 1,808 |
| sqlite-poll-5ms | 5 × 200 | 3,046 | 142 | 6,269 | 95 | 3,082 / 6,309 | 2,810 – 6,353 | 0 | 3,226 / 6,315 |
| sqlite-poll-25ms | 5 × 200 | 13,767 | 1,333 | 26,461 | 400 | 13,966 / 26,705 | 12,084 – 26,951 | 0 | 13,217 / 26,643 |
| sqlite-watch+50ms | 5 × 200 | 20,851 | 2,149 | 49,408 | 720 | 21,270 / 49,642 | 18,274 – 50,252 | 0 | 22,043 / 48,312 |
| sqlite-poll-5ms-burst | 5 × 200 | 3,036 | 176 | 6,334 | 154 | 3,125 / 6,326 | 2,811 – 6,586 | 0 | 3,077 / 6,196 |
| pg-notify | 5 × 200 | 818 | 19 | 4,597 | 3,045 | 817 / 4,526 | 794 – 9,688 | 0 | 816 / 2,971 |
| pg-notify-burst | 5 × 200 | 365 | 71 | 1,857 | 546 | 348 / 2,224 | 313 – 2,809 | 0 | 1,083 / 7,077 |
| pg-notify-4w | 5 × 800 | 548 | 44 | 2,695 | 699 | 545 / 2,745 | 481 – 3,464 | 0 | 492 / 3,284 |

Correctness (mechanism): across all measured replicates of both runs, every committed event was delivered exactly once and in per-run order (0 missing, 0 duplicate, 0 out of order; 1 negative latency in `pg-notify` v26, i.e. one group whose rows reached the consumer before the writer saw its own acknowledgement).

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| SQLite poll interval | 1, 5, 25 ms (effective 1.26, 6.08, 26.72 ms) | yes: pooled p50 0.68, 3.1, 14.0 ms (≈ half the effective period plus a ~50 µs read); consumer CPU 1.4, 1.2, 0.6 % of one core | `sqlite-poll-*` |
| Wake-up source (SQLite) | poll vs `fs.watch` on `-wal` + 50 ms poll | `fs.watch` is close to inert: 324 of 1,000 changes found by the watch, p50 21.3 ms | `sqlite-watch+50ms` |
| Writer pacing (Postgres) | paced vs back-to-back | yes: p50 0.82 → 0.35 ms; the cursor read is slower when the system is idle between groups (read p50 769 vs 319 µs) | `pg-notify`, `pg-notify-burst` |
| Writer pacing (SQLite, 5 ms poll) | paced vs back-to-back | no change in latency (p50 3.08 vs 3.13 ms); burst coalesced about two groups per detected change (474 changes for 1,000 groups) | `sqlite-poll-5ms`, `-burst` |
| Concurrent writers (Postgres) | 1 vs 4 | p50 0.82 → 0.55 ms, p99 4.5 → 2.7 ms (busier system); 4,000 groups across four runs delivered exactly once in order | `pg-notify`, `pg-notify-4w` |
| Runtime | Node v26.12.0 vs v24.22.0 | small: `pg-notify` p50 817 vs 773 µs, p99 4,526 vs 2,579 µs; `sqlite-poll-1ms` p50 677 vs 658 µs; within run-to-run spread of the p99 | both runs |

## 9. Cost per paid batch

n/a (no paid calls).

## 10. Limitations and threats to validity

- **One host.** All figures are from one macOS laptop in normal use (other applications and containers running); Linux was not measured.
- **Docker Desktop.** Postgres runs in Docker Desktop's VM: every client round trip crosses a port forward (`SELECT 1` baseline p50 246 µs, p99 912 µs in the v26 run; p50 241 µs, p99 1,203 µs in the v24 run), so the cursor read, which dominates Postgres delivery latency, is slower than on a native Linux server. The notification itself arrived a median 33 µs after the writer's acknowledgement.
- **Durability on the Docker side.** `fsync=on` and `synchronous_commit=on` inside the VM; whether the VM's flush reaches the Mac's stable storage is not observable (same caveat as R2 F21).
- **Tails.** `pg-notify` replicate p99 ranged 2.2–9.7 ms and its pooled maximum was 30 ms; the tail is consistent with idle wake-up and VM scheduling, not separated here.
- **Scale.** One consumer; one or four writers; 200 groups per writer. Tens of subscribers per run, fan-out from one consumer to many client connections, and millions of rows were not measured (OBS-U4-001).
- **Timer granularity.** Node timers set the effective poll period (1.26 ms for a requested 1 ms).
- **Synthetic payloads.** Bodies are 300-byte metadata strings; captured content (by reference in R2's design) was not written, so blob writes and encryption are excluded.

## 11. Result and scope

- **Shows (performance, provisional for production sizing, sufficient for OBS-R2-003):** cross-process live delivery is sub-millisecond at p50 on both tiers when the wake-up is a Postgres notification or a 1 ms `data_version` poll, and a few milliseconds at p99 (Postgres 2.6–4.5 ms pooled; SQLite 1.3–1.4 ms at 1 ms polling). Polling latency is half the effective period, linear in the interval, at about 1 % of a core.
- **Shows (mechanism, fixture-verified on this host):** `NOTIFY` inside the append transaction plus a per-run cursor read delivered every committed event once and in order, including with four concurrent writers; no notification was folded (distinct payloads).
- **Does not show:** Linux or Windows behaviour, native Postgres, many subscribers, or end-to-end latency to a remote client over WebSocket or SSE.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | `secrets-sweep: 300 file(s), 4 env value(s) checked, 0 hit(s)` at 2026-10-26T02:37:28Z |
| Raw captures redacted | n/a (no headers, credentials or environment captured; children ran with an empty environment) |
| Spike tree imports nothing from outside `spikes/U4-live-delivery/` except declared deps | yes (`pg`, `node:` built-ins) |
| Docker objects | created exactly one container (`u4-spike-pg`) and one volume (`u4-spike-pgdata`), both removed by `pg-down.sh` at 2026-10-26T02:22Z; the image `postgres:16.4-alpine` pre-existed and was not removed. A `docker ps -a` / `docker volume ls` diff against the pre-spike inventory shows two containers (`testcontainers-ryuk-…`, `frosty_lederberg` from `postgis/postgis:18-3.6`) and one anonymous volume created at 2026-10-26T02:22:04–05Z by another process on the host; they were not created by this spike and were left untouched |
| Lockfile and term grep | `grep -inf local-only-docs/confidentiality-terms.txt spikes/U4-live-delivery/package-lock.json` → 0 hits, so the lockfile stays in the tree |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
U4,elapsed_minutes,13,,actual,"spike wall-clock from tree written (02:09:24Z) to teardown (02:22:30Z), including the smoke run and both measured runs",2026-10-26T02:24:14Z
```
