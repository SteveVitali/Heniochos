# Spike measurement sheet — R2 / ledger-store-bench

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `R2` / `ledger-store-bench` |
| Question answered (one sentence) | What append and read throughput and latency (p50, p99) and what bytes per event does the proposed run ledger show on embedded SQLite (`node:sqlite`), Postgres 16 and a file arm for a realistic 200-step coding run with content offload; what do envelope layout, commit grouping, encryption, hash chaining, request-body chunking, durability setting, directive events and concurrency each cost; and do the fence, dense positions, intent uniqueness, chain, directive replay check and crypto-erasure work? |
| Claim type | performance (N = 5 per condition, warm-up discarded) and mechanism (one check run per SQL store) |
| Spike code | `spikes/R2-ledger-store-bench/` at "uncommitted WIP" (the coordinator decides at acceptance); file sha256 values in §5 |
| Author / session | R2 worker (wave 3, fresh context) |
| Started / finished | 2026-10-22T21:04:29Z / 2026-10-22T21:33:44Z (the full run; the smoke runs at 21:01:36Z and 21:02:13Z are not part of the results) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | Linux 6.18.44-fc-v140 x86_64 (Firecracker microVM, cloud VM, running as root in a container); not the macOS host L1 measured on |
| CPU / RAM | 4 vCPU, Intel(R) Xeon(R) Processor @ 2.80GHz (`os.cpus()`; `nproc` = 4); 16,872,808,448 bytes RAM (`free -b`); ext4 on `/dev/vda` (virtio), mounted `rw,relatime,discard` |
| Disk flush calibration | `pg_test_fsync -s 2` (2026-10-22T20:48:10Z): fdatasync 3,143.805 ops/s, 318 µs/op for one 8 kB write; open_datasync 303 µs; non-synced 8 kB write 0 µs. A flush reaches the guest's virtio device; whether the host makes it durable is not observable from inside the VM |
| Runtime versions | Node v26.12.0 (SQLite 3.54.0), v24.22.0 (SQLite 3.53.4), v22.22.0 (SQLite 3.50.4, prints an ExperimentalWarning for `node:sqlite`); orchestrator and all conditions except the two runtime knobs on v26.12.0 |
| Dependency versions | `pg@8.23.1` (dist.shasum e4848051a04aa2f968fd5671d075f89e5e7918b9) and 13 transitive packages; `package-lock.json` sha256 `e0b40849ca134357457bdd1c196094c27ac6386284ead20167c2b8f7737c537e`; installed with `npm install --before=2026-10-15T00:00:00Z --ignore-scripts` (7-day floor) |
| Remote services | none; PostgreSQL 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1) as a throwaway cluster at `/var/lib/postgresql/R2-spike`, `listen_addresses = '127.0.0.1'`, port 55432, trust authentication (reachable from 127.0.0.1 only), default settings otherwise (`fsync=on`, `synchronous_commit=on`, `wal_sync_method=fdatasync`, `shared_buffers=128MB`, `full_page_writes=on`, `wal_level=replica`) |
| Credentials used | none (no `.env` value is read by this spike) |
| Network conditions | loopback only |

## 3. Budget pre-flight

n/a (local only, $0; no paid call, no account, no purchase).

## 4. Commands

```sh
# from the repo root, 2026-10-22, as root on the VM
mkdir -p ~/heniochos-audits/_tools/R2 && cd ~/heniochos-audits/_tools/R2/dl
curl -O https://nodejs.org/dist/v26.12.0/node-v26.12.0-linux-x64.tar.xz   # and SHASUMS256.txt; sha256 -c OK; same for v24.22.0
bash spikes/R2-ledger-store-bench/pg-up.sh
(cd spikes/R2-ledger-store-bench && npm install --before=2026-10-15T00:00:00Z --ignore-scripts --no-audit --no-fund)
~/heniochos-audits/_tools/R2/node-v26.12.0-linux-x64/bin/node spikes/R2-ledger-store-bench/run.mjs --reps 5 > spikes/R2-ledger-store-bench/out/run.log
~/heniochos-audits/_tools/R2/node-v26.12.0-linux-x64/bin/node spikes/R2-ledger-store-bench/summarize.mjs
bash spikes/R2-ledger-store-bench/pg-down.sh --delete
```

Each condition runs one discarded warm-up (rep 0) and five replicates, each in a fresh process on a fresh store (SQLite file or Postgres schema under `~/heniochos-audits/_tools/R2/data`). A replicate: (1) timed write of one 200-step run, one `append` per commit group, latency measured from encode start to commit return; (2) untimed bulk load of nine more runs (two for the full-body knob) in 200-group transactions; (3) reads on the timed run: five replays (read + decode + fold), 200 tail reads of the last 20 events, 2,000 point reads, up to 500 content reads (fetch, decrypt, keyed-digest check), 20 request-body rebuilds from manifests, one chain verification; (4) a P-search rebuild over every run in the store with an idempotent upsert; (5) store sizes (SQLite `dbstat` after `wal_checkpoint(TRUNCATE)`; Postgres `pg_total_relation_size`). Concurrent conditions start four writer processes at the same instant against one store and report aggregate wall time and every commit latency. The mechanism checks run once per SQL store on a 20-step run.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Workload parameters | `spikes/R2-ledger-store-bench/inputs/workload.json` | `7384427fdbd83c8620e7dcfe56b6a19f4cc5d15b467c25e742c9ace68a71a3fa` | seed 20261022; 200 steps; sizes below |
| Conditions | `spikes/R2-ledger-store-bench/inputs/conditions.json` | `1e4c9b5ea8238cbb1cac8e38b2a894a801ec99df4d20e279730ea9a1d68939a2` | 29 conditions |
| Code | `run.mjs` e8188072…cb80; `bench.mjs` e6897365…1b71; `lib/canon.mjs` 02fe1637…b9; `lib/workload.mjs` abf32fab…ad39; `lib/encode.mjs` e6cbd552…84; `lib/store-sqlite.mjs` 8676443d…09; `lib/store-pg.mjs` 791f1b58…90; `lib/store-jsonl.mjs` 45ac7832…6b (full digests in `out/raw.jsonl`'s env line, identical to the files); `summarize.mjs` 89122c325cc3b3e2438ca94738f50926a5fe7cd467c8f079f5d8a1b87a3e0085 (the env line records a placeholder's digest: the summarizer was written after the run started and reads only `raw.jsonl`) | | no secrets, no proprietary material |

**Workload (derived from the accepted notes; values marked *assumption* are R2's).** Event kinds, order and commit groups follow K1 §7.1 and R2 §3.5: a run header of four events, then per model step `[step.opened{directive}, budget.reservation.made, model.call.requested]` and `[model.call.completed, budget.usage.consumed, step.closed]`, and per tool call `[effects.effect.intended{directive}, authority.decision.recorded, effects.effect.dispatched]` and `[sandbox.exec.completed, effects.effect.settled]`. Model-call bodies carry K4 §8's fields (request digest and reference, estimate, profile, adapter identity; usage record with per-field provenance; cost record). Sizes: system prompt plus tool declarations 28,000 bytes (*assumption*); task input 1,500 (*assumption*); assistant text 150–1,500 bytes plus 80–2,500 per tool call's arguments (*assumption*); tool calls per step 0/1/2/3 with probabilities 0.05/0.75/0.15/0.05, mean 1.2 (*assumption*); tool output 200–3,000 bytes with probability 0.7, 3,000–16,384 with 0.2, 16,384–65,536 with 0.1, capped at 64 KiB as Codex caps persisted output (R1 F19); reasoning on 60 % of steps with 200–1,200 bytes of text and 960–7,000 bytes of continuation data (K4 F11 measured 1–7 KB); compaction when the context passes 480,000 bytes, to a 24,000-byte summary (*assumption*). The resulting run has 2,412 events, 887 commit groups, 240 tool calls and 4 compactions, and the same logical content in every condition (seeded).

**Conditions.** `R2` = the proposed design: normalized row, all captured content by keyed reference with AES-256-GCM, per-event hash chain, chunked request bodies, one commit per commit group, `synchronous=FULL` (SQLite) or `synchronous_commit=on` (Postgres). Each `R2-*` row changes one factor: `envfull` (R1 §5.3 envelope stored as JSON per event), `envmin` (run id, seq, kind, time, payload), `nochain`, `noenc` (content separated but plaintext with plain sha256), `fullbody` (whole request body stored per call), `perevent` (one commit per event), `directive` (a `kernel.directive.issued` event per directive), `normal` / `syncoff` (relaxed durability), `conc4` (four concurrent writers), `node24` / `node22` (runtime line). `B-full` and `B-min` are R1 §5.3 baselines: content inline under a 16 KiB cap and plain sha256 artifacts above it, no chain, no encryption, full or minimal envelope. File arm: `jsonl-R2-pack` (R2's rows as JSON lines plus an append-only blob pack per run, `fdatasync` per group), `jsonl-R2-files` (one content-addressed file per blob with file and directory `fsync`), `jsonl-B-min`.

## 6. Raw results

One row per replicate (warm-ups shown and marked; they are excluded from every aggregate). Concurrent rows (`*-conc4`) report the aggregate wall time of four writers and the pooled commit latencies. Raw output files stay in the gitignored `spikes/R2-ledger-store-bench/out/` and, as a copy, in the gitignored WIP path `docs/planning/work/R2/raw/`:

| File | sha256 | Size |
|---|---|---|
| `out/raw.jsonl` (1 env line, 2 check lines, 174 bench lines, 1 end line) | `4f800e9576db0f383de9fe9d4946432edaa0f1f6b9a42e98ce86db255d556bdd` | 178 lines |
| `out/run.log` | `8e4b90c9d026c7b3b2ecb3bf227ef58b786f99bcdc389bc28d34cd63bc2b13b3` | |
| `out/summary.md` | `ed6e86f3edd48c463d5f79f1889320e3946042968fcc3807a10b25eb76c179ff` | |
| `out/summary.json` | `30230e8fe3dd385e35acbf6dff80d4278c8c06d14a6f4aa77ae77bc71eeb38e5` | |
| `out/sheet-tables.md` | `132e8d941d9d5e4fe16f7fd723dfdc29d48f5fa611fc379fefe976f4a2bd5cc7` | |

### per-replicate write path

| condition | rep | events | commits | write ms (or wall ms) | groups/s | commit p50 µs | commit p99 µs | replay p50 µs | loadavg (1 min) |
|---|---|---|---|---|---|---|---|---|---|
| sqlite-R2 | 0 (warm-up, discarded) | 2412 | 887 | 665.3 | 1333 | 645.2 | 3345.32 | 22629.84 | 0.78 |
| sqlite-R2 | 1 | 2412 | 887 | 732.6 | 1211 | 661.39 | 3484.16 | 22369.48 | 0.97 |
| sqlite-R2 | 2 | 2412 | 887 | 701.6 | 1264 | 674.66 | 3875 | 14611.46 | 0.97 |
| sqlite-R2 | 3 | 2412 | 887 | 620.5 | 1429 | 591.15 | 3110.16 | 12469.19 | 0.98 |
| sqlite-R2 | 4 | 2412 | 887 | 673.4 | 1317 | 629.28 | 3970.11 | 16818.39 | 1.30 |
| sqlite-R2 | 5 | 2412 | 887 | 656.7 | 1351 | 595.66 | 3884.67 | 13621.21 | 1.57 |
| sqlite-R2-envfull | 0 (warm-up, discarded) | 2412 | 887 | 735.9 | 1205 | 688 | 4405.73 | 21974.55 | 1.48 |
| sqlite-R2-envfull | 1 | 2412 | 887 | 700.8 | 1266 | 678.79 | 4369.82 | 21694.51 | 1.45 |
| sqlite-R2-envfull | 2 | 2412 | 887 | 716.7 | 1238 | 702.95 | 4112.8 | 24418.7 | 1.46 |
| sqlite-R2-envfull | 3 | 2412 | 887 | 731.7 | 1212 | 683.78 | 4331.97 | 22940.24 | 1.42 |
| sqlite-R2-envfull | 4 | 2412 | 887 | 684.1 | 1297 | 650.78 | 3770.57 | 22455.51 | 1.35 |
| sqlite-R2-envfull | 5 | 2412 | 887 | 667.7 | 1328 | 633.66 | 3825.06 | 20680.03 | 1.33 |
| sqlite-R2-envmin | 0 (warm-up, discarded) | 2412 | 887 | 660 | 1344 | 629.71 | 3444.16 | 10293.14 | 1.20 |
| sqlite-R2-envmin | 1 | 2412 | 887 | 624.7 | 1420 | 604.23 | 3305.51 | 9650.54 | 1.18 |
| sqlite-R2-envmin | 2 | 2412 | 887 | 596.2 | 1488 | 585.28 | 3012.71 | 10099.64 | 1.31 |
| sqlite-R2-envmin | 3 | 2412 | 887 | 601.4 | 1475 | 562.53 | 3563.63 | 10449.21 | 1.29 |
| sqlite-R2-envmin | 4 | 2412 | 887 | 611.8 | 1450 | 577.74 | 3355.99 | 10152.15 | 1.24 |
| sqlite-R2-envmin | 5 | 2412 | 887 | 589.9 | 1504 | 588.15 | 3182.41 | 17075.3 | 1.30 |
| sqlite-R2-nochain | 0 (warm-up, discarded) | 2412 | 887 | 609.8 | 1454 | 592.32 | 3670.44 | 11333.09 | 1.28 |
| sqlite-R2-nochain | 1 | 2412 | 887 | 584 | 1519 | 546.76 | 3405.01 | 10858.67 | 1.23 |
| sqlite-R2-nochain | 2 | 2412 | 887 | 632.2 | 1403 | 566.3 | 3221.76 | 11460.57 | 1.38 |
| sqlite-R2-nochain | 3 | 2412 | 887 | 548.5 | 1617 | 532.5 | 3325.84 | 14042.31 | 1.32 |
| sqlite-R2-nochain | 4 | 2412 | 887 | 535.3 | 1657 | 523.69 | 3222.44 | 11099.26 | 1.29 |
| sqlite-R2-nochain | 5 | 2412 | 887 | 570.9 | 1554 | 560.15 | 2825.3 | 19184.11 | 1.32 |
| sqlite-R2-noenc | 0 (warm-up, discarded) | 2412 | 887 | 629.6 | 1409 | 625.56 | 3147.28 | 16689.43 | 1.30 |
| sqlite-R2-noenc | 1 | 2412 | 887 | 625.4 | 1418 | 598.83 | 3080.79 | 15164.77 | 1.27 |
| sqlite-R2-noenc | 2 | 2412 | 887 | 536.4 | 1654 | 507.07 | 3020.07 | 13880.11 | 1.27 |
| sqlite-R2-noenc | 3 | 2412 | 887 | 565.3 | 1569 | 557.71 | 2700.01 | 13434.64 | 1.25 |
| sqlite-R2-noenc | 4 | 2412 | 887 | 521.1 | 1702 | 522.84 | 2294.28 | 19239.78 | 1.31 |
| sqlite-R2-noenc | 5 | 2412 | 887 | 633.2 | 1401 | 617.34 | 2717.26 | 18503.84 | 1.26 |
| sqlite-R2-fullbody | 0 (warm-up, discarded) | 2412 | 887 | 1257.2 | 706 | 745.29 | 12056.29 | 34219.21 | 1.26 |
| sqlite-R2-fullbody | 1 | 2412 | 887 | 1480.7 | 599 | 725.98 | 19221.12 | 41276.21 | 1.24 |
| sqlite-R2-fullbody | 2 | 2412 | 887 | 1278.1 | 694 | 687.77 | 12042.08 | 49439.27 | 1.30 |
| sqlite-R2-fullbody | 3 | 2412 | 887 | 1165.6 | 761 | 674.22 | 11624.9 | 24771.17 | 1.28 |
| sqlite-R2-fullbody | 4 | 2412 | 887 | 1214.7 | 730 | 725.19 | 11303.03 | 28763.54 | 1.34 |
| sqlite-R2-fullbody | 5 | 2412 | 887 | 1293 | 686 | 724.11 | 13818.03 | 15853.9 | 1.31 |
| sqlite-R2-perevent | 0 (warm-up, discarded) | 2412 | 2412 | 1067.7 | 2259 | 357.63 | 1456.65 | 13419.54 | 1.26 |
| sqlite-R2-perevent | 1 | 2412 | 2412 | 1175.2 | 2052 | 400.8 | 1750.89 | 12645.49 | 1.24 |
| sqlite-R2-perevent | 2 | 2412 | 2412 | 1232 | 1958 | 428.6 | 1978.92 | 12276.84 | 1.20 |
| sqlite-R2-perevent | 3 | 2412 | 2412 | 1051 | 2295 | 372.96 | 1643.53 | 15925.61 | 1.25 |
| sqlite-R2-perevent | 4 | 2412 | 2412 | 1173.7 | 2055 | 368.46 | 2530.67 | 24864.28 | 1.23 |
| sqlite-R2-perevent | 5 | 2412 | 2412 | 1125.1 | 2144 | 378.84 | 2006.08 | 15351.69 | 1.19 |
| sqlite-R2-directive | 0 (warm-up, discarded) | 2857 | 887 | 718.7 | 1234 | 691.68 | 3937.84 | 15010.83 | 1.18 |
| sqlite-R2-directive | 1 | 2857 | 887 | 632.9 | 1402 | 599.27 | 3465.83 | 24576.46 | 1.15 |
| sqlite-R2-directive | 2 | 2857 | 887 | 716.7 | 1238 | 693.21 | 3811.57 | 14796.69 | 1.13 |
| sqlite-R2-directive | 3 | 2857 | 887 | 689.3 | 1287 | 679.45 | 3003.55 | 18302.35 | 1.12 |
| sqlite-R2-directive | 4 | 2857 | 887 | 760.6 | 1166 | 704.07 | 3664.26 | 22234.1 | 1.10 |
| sqlite-R2-directive | 5 | 2857 | 887 | 668.6 | 1327 | 650.26 | 3114.65 | 15330.05 | 1.08 |
| sqlite-R2-normal | 0 (warm-up, discarded) | 2412 | 887 | 325.6 | 2724 | 225.1 | 2050.04 | 15382.14 | 1.16 |
| sqlite-R2-normal | 1 | 2412 | 887 | 340.2 | 2607 | 226.56 | 2686.09 | 13104.45 | 1.53 |
| sqlite-R2-normal | 2 | 2412 | 887 | 315.2 | 2814 | 216.94 | 2174.73 | 12064.16 | 1.49 |
| sqlite-R2-normal | 3 | 2412 | 887 | 363.7 | 2439 | 249.93 | 2408.22 | 13438.8 | 1.33 |
| sqlite-R2-normal | 4 | 2412 | 887 | 340.8 | 2603 | 226.83 | 4022.97 | 12840.93 | 1.31 |
| sqlite-R2-normal | 5 | 2412 | 887 | 324.2 | 2736 | 222.84 | 2125.61 | 15117.17 | 1.28 |
| sqlite-R2-conc4 | 0 (warm-up, discarded) | 9617 | 3535 | 2605.1 | 1357 | 641.08 | 35305.31 | n/a | 1.34 |
| sqlite-R2-conc4 | 1 | 9617 | 3535 | 2665.4 | 1326 | 683.62 | 54366.25 | n/a | 1.31 |
| sqlite-R2-conc4 | 2 | 9617 | 3535 | 2956.8 | 1196 | 771.62 | 55840.91 | n/a | 1.29 |
| sqlite-R2-conc4 | 3 | 9617 | 3535 | 2785.4 | 1269 | 693.36 | 54943.71 | n/a | 1.29 |
| sqlite-R2-conc4 | 4 | 9617 | 3535 | 2794.5 | 1265 | 704.49 | 56585.58 | n/a | 1.26 |
| sqlite-R2-conc4 | 5 | 9617 | 3535 | 2602.2 | 1358 | 648.78 | 34859.66 | n/a | 1.24 |
| sqlite-B-full | 0 (warm-up, discarded) | 2412 | 887 | 511.7 | 1733 | 467.55 | 2958.4 | 39292.88 | 1.22 |
| sqlite-B-full | 1 | 2412 | 887 | 593.4 | 1495 | 522.02 | 4606.46 | 36561.79 | 1.37 |
| sqlite-B-full | 2 | 2412 | 887 | 548.2 | 1618 | 492.27 | 3319.65 | 28878.97 | 1.34 |
| sqlite-B-full | 3 | 2412 | 887 | 649.7 | 1365 | 578.22 | 4167.99 | 30612.17 | 1.31 |
| sqlite-B-full | 4 | 2412 | 887 | 645.6 | 1374 | 577.75 | 4305.39 | 31465.59 | 1.26 |
| sqlite-B-full | 5 | 2412 | 887 | 672.4 | 1319 | 589.23 | 3153.46 | 25999.31 | 1.24 |
| sqlite-B-min | 0 (warm-up, discarded) | 2412 | 887 | 440.7 | 2013 | 393.37 | 2297.54 | 12298.48 | 1.24 |
| sqlite-B-min | 1 | 2412 | 887 | 491.9 | 1803 | 437.46 | 2638.99 | 22717.61 | 1.22 |
| sqlite-B-min | 2 | 2412 | 887 | 444.9 | 1994 | 406.78 | 2172.74 | 21744.99 | 1.20 |
| sqlite-B-min | 3 | 2412 | 887 | 481.2 | 1843 | 455.66 | 2256 | 21119.53 | 1.27 |
| sqlite-B-min | 4 | 2412 | 887 | 450.4 | 1969 | 420.56 | 2141.2 | 14192.54 | 1.25 |
| sqlite-B-min | 5 | 2412 | 887 | 458.9 | 1933 | 420.83 | 2140.42 | 12462.96 | 1.22 |
| sqlite-R2-node24 | 0 (warm-up, discarded) | 2412 | 887 | 657.8 | 1348 | 645.11 | 3124.14 | 20918.55 | 1.19 |
| sqlite-R2-node24 | 1 | 2412 | 887 | 783.2 | 1133 | 737.2 | 4066.54 | 23197.67 | 1.17 |
| sqlite-R2-node24 | 2 | 2412 | 887 | 617.2 | 1437 | 612.62 | 2685.51 | 12658.36 | 1.15 |
| sqlite-R2-node24 | 3 | 2412 | 887 | 683.8 | 1297 | 675.2 | 3130.43 | 11605.72 | 1.12 |
| sqlite-R2-node24 | 4 | 2412 | 887 | 646.3 | 1373 | 631.99 | 3323.26 | 13391.17 | 1.11 |
| sqlite-R2-node24 | 5 | 2412 | 887 | 679 | 1306 | 668.23 | 3515.37 | 16173.15 | 1.10 |
| sqlite-R2-node22 | 0 (warm-up, discarded) | 2412 | 887 | 641.7 | 1382 | 631.72 | 3798.94 | 17905.78 | 1.08 |
| sqlite-R2-node22 | 1 | 2412 | 887 | 646 | 1373 | 631.02 | 3260.64 | 15781.12 | 1.15 |
| sqlite-R2-node22 | 2 | 2412 | 887 | 645.5 | 1374 | 636.16 | 3445.27 | 20647.46 | 1.21 |
| sqlite-R2-node22 | 3 | 2412 | 887 | 687 | 1291 | 672.87 | 3319.46 | 15732.87 | 1.19 |
| sqlite-R2-node22 | 4 | 2412 | 887 | 680 | 1304 | 669.13 | 3247.27 | 16480.07 | 1.31 |
| sqlite-R2-node22 | 5 | 2412 | 887 | 666.7 | 1330 | 648.76 | 3388.41 | 19124.73 | 1.26 |
| pg-R2 | 0 (warm-up, discarded) | 2412 | 887 | 1696.9 | 523 | 1719.89 | 5920.55 | 18536.34 | 1.54 |
| pg-R2 | 1 | 2412 | 887 | 1398.2 | 634 | 1390 | 4125.28 | 22722.88 | 1.72 |
| pg-R2 | 2 | 2412 | 887 | 1392.9 | 637 | 1437.53 | 3407.81 | 20476.04 | 1.56 |
| pg-R2 | 3 | 2412 | 887 | 1395.2 | 636 | 1406.86 | 4770.44 | 18154.03 | 1.43 |
| pg-R2 | 4 | 2412 | 887 | 1438.1 | 617 | 1463.47 | 4061.75 | 20656.18 | 1.34 |
| pg-R2 | 5 | 2412 | 887 | 1453.8 | 610 | 1454.1 | 4090.62 | 20004.86 | 1.58 |
| pg-R2-envfull | 0 (warm-up, discarded) | 2412 | 887 | 1461.7 | 607 | 1517.77 | 4292.26 | 31114.12 | 1.45 |
| pg-R2-envfull | 1 | 2412 | 887 | 1436.8 | 617 | 1466.19 | 5085.38 | 37650 | 1.43 |
| pg-R2-envfull | 2 | 2412 | 887 | 1480.4 | 599 | 1515.2 | 3982.9 | 26939.24 | 1.40 |
| pg-R2-envfull | 3 | 2412 | 887 | 1706 | 520 | 1705.54 | 6281.28 | 26307.96 | 1.31 |
| pg-R2-envfull | 4 | 2412 | 887 | 1570.2 | 565 | 1576.29 | 4803.25 | 22553.14 | 1.24 |
| pg-R2-envfull | 5 | 2412 | 887 | 1619.6 | 548 | 1640.77 | 5205.42 | 28025.4 | 1.19 |
| pg-R2-envmin | 0 (warm-up, discarded) | 2412 | 887 | 1510.3 | 587 | 1573.2 | 4402.46 | 17827.27 | 1.23 |
| pg-R2-envmin | 1 | 2412 | 887 | 1335.2 | 664 | 1298.45 | 4220.32 | 14947.7 | 1.60 |
| pg-R2-envmin | 2 | 2412 | 887 | 1744.8 | 508 | 1654.61 | 5847.92 | 13386.5 | 1.62 |
| pg-R2-envmin | 3 | 2412 | 887 | 1383.1 | 641 | 1403.06 | 4467.86 | 13468.8 | 1.71 |
| pg-R2-envmin | 4 | 2412 | 887 | 1692.9 | 524 | 1690.14 | 5423.75 | 11973.52 | 1.56 |
| pg-R2-envmin | 5 | 2412 | 887 | 1615.1 | 549 | 1635.74 | 5051 | 16691.14 | 1.50 |
| pg-R2-nochain | 0 (warm-up, discarded) | 2412 | 887 | 1492.3 | 594 | 1529.87 | 5079.35 | 18674.29 | 1.55 |
| pg-R2-nochain | 1 | 2412 | 887 | 1122.4 | 790 | 1140.31 | 3368.72 | 20214.74 | 1.46 |
| pg-R2-nochain | 2 | 2412 | 887 | 1291.5 | 687 | 1332.67 | 3225.02 | 30239.01 | 2.04 |
| pg-R2-nochain | 3 | 2412 | 887 | 1509.1 | 588 | 1489.16 | 5137.63 | 17099.58 | 2.13 |
| pg-R2-nochain | 4 | 2412 | 887 | 1383 | 641 | 1408.23 | 3733.98 | 24594.81 | 1.95 |
| pg-R2-nochain | 5 | 2412 | 887 | 1232.8 | 720 | 1244.94 | 3505.73 | 17372.98 | 1.82 |
| pg-R2-noenc | 0 (warm-up, discarded) | 2412 | 887 | 1405.6 | 631 | 1378.54 | 5184.37 | 20837.15 | 1.62 |
| pg-R2-noenc | 1 | 2412 | 887 | 1451.6 | 611 | 1416.73 | 5608.12 | 18672.93 | 1.55 |
| pg-R2-noenc | 2 | 2412 | 887 | 1363.8 | 650 | 1366.27 | 4401.07 | 18621.72 | 1.54 |
| pg-R2-noenc | 3 | 2412 | 887 | 1681.6 | 527 | 1703.37 | 4617.32 | 16270.85 | 1.42 |
| pg-R2-noenc | 4 | 2412 | 887 | 1507.3 | 588 | 1565.4 | 4109.86 | 21847.03 | 1.36 |
| pg-R2-noenc | 5 | 2412 | 887 | 1298.1 | 683 | 1304.47 | 3700.39 | 19607.17 | 1.38 |
| pg-R2-fullbody | 0 (warm-up, discarded) | 2412 | 887 | 2248 | 395 | 1786.08 | 9318.69 | 21134.96 | 1.40 |
| pg-R2-fullbody | 1 | 2412 | 887 | 2444.7 | 363 | 1888.35 | 11393.35 | 18831.65 | 1.37 |
| pg-R2-fullbody | 2 | 2412 | 887 | 2094.5 | 423 | 1654.62 | 9774.43 | 20389.13 | 1.50 |
| pg-R2-fullbody | 3 | 2412 | 887 | 2225.7 | 399 | 1771.99 | 9320.28 | 18591.35 | 1.46 |
| pg-R2-fullbody | 4 | 2412 | 887 | 2238.6 | 396 | 1762.71 | 10452.41 | 24387.92 | 1.39 |
| pg-R2-fullbody | 5 | 2412 | 887 | 2209.7 | 401 | 1743.57 | 8867.03 | 20188.22 | 1.36 |
| pg-R2-perevent | 0 (warm-up, discarded) | 2412 | 2412 | 2799.9 | 861 | 1004.99 | 3273.24 | 17850.09 | 1.53 |
| pg-R2-perevent | 1 | 2412 | 2412 | 2975.1 | 811 | 1015.67 | 4156.11 | 20199.16 | 1.46 |
| pg-R2-perevent | 2 | 2412 | 2412 | 3126.1 | 772 | 1160.4 | 3547.82 | 21352.13 | 1.33 |
| pg-R2-perevent | 3 | 2412 | 2412 | 3358.4 | 718 | 1228.07 | 3907.3 | 33286.41 | 1.31 |
| pg-R2-perevent | 4 | 2412 | 2412 | 3075.9 | 784 | 1073.64 | 4175.34 | 17270.14 | 1.28 |
| pg-R2-perevent | 5 | 2412 | 2412 | 2646.4 | 911 | 980.21 | 2593.42 | 22035.18 | 1.60 |
| pg-R2-directive | 0 (warm-up, discarded) | 2857 | 887 | 1466.9 | 605 | 1497.89 | 4840.53 | 23875.68 | 1.47 |
| pg-R2-directive | 1 | 2857 | 887 | 1493.3 | 594 | 1506.29 | 4984.32 | 24889.18 | 1.64 |
| pg-R2-directive | 2 | 2857 | 887 | 1505.7 | 589 | 1539.84 | 4270.82 | 29256.71 | 1.50 |
| pg-R2-directive | 3 | 2857 | 887 | 1520.4 | 583 | 1545.95 | 4994.39 | 24019.91 | 1.38 |
| pg-R2-directive | 4 | 2857 | 887 | 1377.9 | 644 | 1395.79 | 3625.6 | 28283.11 | 1.29 |
| pg-R2-directive | 5 | 2857 | 887 | 1459.1 | 608 | 1478.26 | 4028.89 | 28700.56 | 1.25 |
| pg-R2-syncoff | 0 (warm-up, discarded) | 2412 | 887 | 1171.4 | 757 | 1188.46 | 3626.09 | 22574.28 | 1.19 |
| pg-R2-syncoff | 1 | 2412 | 887 | 942.7 | 941 | 937.57 | 2880.2 | 18096.32 | 1.53 |
| pg-R2-syncoff | 2 | 2412 | 887 | 1067 | 831 | 1063.08 | 3518.92 | 27377.44 | 1.78 |
| pg-R2-syncoff | 3 | 2412 | 887 | 1072.3 | 827 | 1075.25 | 3450.79 | 22866.69 | 1.68 |
| pg-R2-syncoff | 4 | 2412 | 887 | 1140.3 | 778 | 1125.63 | 3529.27 | 21920.68 | 1.66 |
| pg-R2-syncoff | 5 | 2412 | 887 | 1107.8 | 801 | 1133.71 | 3549.93 | 19540.72 | 1.51 |
| pg-R2-conc4 | 0 (warm-up, discarded) | 9617 | 3535 | 1769.7 | 1998 | 1602.31 | 7160.67 | n/a | 1.87 |
| pg-R2-conc4 | 1 | 9617 | 3535 | 1879.8 | 1881 | 1735.31 | 7709.13 | n/a | 1.87 |
| pg-R2-conc4 | 2 | 9617 | 3535 | 2037.2 | 1735 | 1848.48 | 7818.49 | n/a | 2.28 |
| pg-R2-conc4 | 3 | 9617 | 3535 | 1780.7 | 1985 | 1671.92 | 6888.51 | n/a | 2.28 |
| pg-R2-conc4 | 4 | 9617 | 3535 | 1942.9 | 1819 | 1688.93 | 7391.14 | n/a | 2.10 |
| pg-R2-conc4 | 5 | 9617 | 3535 | 1853.7 | 1907 | 1616.92 | 7924.14 | n/a | 2.49 |
| pg-B-full | 0 (warm-up, discarded) | 2412 | 887 | 1499.3 | 592 | 1529.25 | 4245.2 | 43652.89 | 2.26 |
| pg-B-full | 1 | 2412 | 887 | 1618.7 | 548 | 1639.42 | 6194.58 | 38566.65 | 2.44 |
| pg-B-full | 2 | 2412 | 887 | 1536.9 | 577 | 1529.48 | 4590.15 | 39243.91 | 2.46 |
| pg-B-full | 3 | 2412 | 887 | 1334.5 | 665 | 1317.26 | 4631.5 | 35917.56 | 2.23 |
| pg-B-full | 4 | 2412 | 887 | 1321.5 | 671 | 1336.28 | 3550.61 | 30556.05 | 2.36 |
| pg-B-full | 5 | 2412 | 887 | 1416.7 | 626 | 1411.9 | 4153.79 | 32471.09 | 2.15 |
| pg-B-min | 0 (warm-up, discarded) | 2412 | 887 | 1358.7 | 653 | 1330 | 4548.63 | 24881.44 | 1.97 |
| pg-B-min | 1 | 2412 | 887 | 1217.5 | 729 | 1187.74 | 4093.31 | 15881.88 | 1.82 |
| pg-B-min | 2 | 2412 | 887 | 1269.2 | 699 | 1220.07 | 3727.1 | 21763.36 | 1.72 |
| pg-B-min | 3 | 2412 | 887 | 1342.8 | 661 | 1344.37 | 3844.38 | 24457.1 | 1.61 |
| pg-B-min | 4 | 2412 | 887 | 1117.5 | 794 | 1094.75 | 3409.07 | 23523.08 | 1.52 |
| pg-B-min | 5 | 2412 | 887 | 1505.7 | 589 | 1470.87 | 4684 | 24256.12 | 1.36 |
| jsonl-R2-pack | 0 (warm-up, discarded) | 2412 | 887 | 1035.4 | 857 | 1065.32 | 3448.45 | 23920.93 | 1.25 |
| jsonl-R2-pack | 1 | 2412 | 887 | 1008 | 880 | 991.61 | 4340.25 | 25120.81 | 1.26 |
| jsonl-R2-pack | 2 | 2412 | 887 | 940.1 | 944 | 969.1 | 2672.18 | 23791.08 | 1.21 |
| jsonl-R2-pack | 3 | 2412 | 887 | 911 | 974 | 939.6 | 2635.45 | 31639.63 | 1.15 |
| jsonl-R2-pack | 4 | 2412 | 887 | 981 | 904 | 992.37 | 3192.48 | 21766.88 | 1.11 |
| jsonl-R2-pack | 5 | 2412 | 887 | 976.4 | 908 | 996.69 | 2790.21 | 19429.99 | 1.09 |
| jsonl-R2-files | 0 (warm-up, discarded) | 2412 | 887 | 1375.1 | 645 | 1408.25 | 3740.85 | 20451.06 | 1.12 |
| jsonl-R2-files | 1 | 2412 | 887 | 1548.1 | 573 | 1582.14 | 4113.43 | 28906.37 | 1.15 |
| jsonl-R2-files | 2 | 2412 | 887 | 1466.2 | 605 | 1496.33 | 4119.07 | 28756.58 | 1.11 |
| jsonl-R2-files | 3 | 2412 | 887 | 1546.3 | 574 | 1588.43 | 3713.58 | 32342.13 | 1.08 |
| jsonl-R2-files | 4 | 2412 | 887 | 1549.8 | 572 | 1593.1 | 4238.8 | 25026.89 | 1.05 |
| jsonl-R2-files | 5 | 2412 | 887 | 1463.9 | 606 | 1508.8 | 3664.34 | 29717.22 | 1.16 |
| jsonl-B-min | 0 (warm-up, discarded) | 2412 | 887 | 584.6 | 1517 | 504.91 | 2294.04 | 22827.9 | 1.13 |
| jsonl-B-min | 1 | 2412 | 887 | 596.4 | 1487 | 531.3 | 2146.62 | 17265.57 | 1.35 |
| jsonl-B-min | 2 | 2412 | 887 | 595.9 | 1489 | 516.58 | 2206.87 | 16311.2 | 1.40 |
| jsonl-B-min | 3 | 2412 | 887 | 530.8 | 1671 | 474.71 | 1831.95 | 31143.3 | 1.41 |
| jsonl-B-min | 4 | 2412 | 887 | 645.4 | 1374 | 555.49 | 2309.53 | 16782.3 | 1.43 |
| jsonl-B-min | 5 | 2412 | 887 | 592.8 | 1496 | 516.94 | 2577.97 | 40687.32 | 1.36 |

## 7. Repetitions and variance

Every condition: N = 5 replicates after one discarded warm-up (29 warm-ups discarded in all); not-scorable count 0 everywhere; no errors. Tables give the median across replicates with [min–max] of the per-replicate values; the last table gives mean, sd and IQR for the three write-path headline metrics. Within a replicate, commit-group percentiles are over the run's 887 groups (2,412 for `perevent`; 3,535 pooled for `conc4`). Postgres replicates spread about ±15 % at the median, so Postgres differences smaller than that are treated as noise; the CPU-only encode column is the cleaner signal for cost differences there.

### Write path (one 200-step run per replicate; median [min–max] over N replicates)

| condition | N | node | events | commits | commits/s | events/s | commit p50 µs | commit p99 µs | encode p50 µs | row bytes/event |
|---|---|---|---|---|---|---|---|---|---|---|
| sqlite-R2 | 5 | v26.12.0 | 2412 | 887 | 1,317 [1,211–1,429] | 3,582 [3,292–3,887] | 629 [591–675] | 3,875 [3,110–3,970] | 198.5 [194.7–242.2] | 404.6 [404.6–404.6] |
| sqlite-R2-envfull | 5 | v26.12.0 | 2412 | 887 | 1,266 [1,212–1,328] | 3,442 [3,296–3,612] | 679 [634–703] | 4,113 [3,771–4,370] | 240.3 [213.9–252.6] | 1,332.3 [1,332.3–1,332.3] |
| sqlite-R2-envmin | 5 | v26.12.0 | 2412 | 887 | 1,475 [1,420–1,504] | 4,010 [3,861–4,089] | 585 [563–604] | 3,306 [3,013–3,564] | 178.1 [176.6–192.2] | 331.9 [331.9–331.9] |
| sqlite-R2-nochain | 5 | v26.12.0 | 2412 | 887 | 1,554 [1,403–1,657] | 4,225 [3,815–4,506] | 547 [524–566] | 3,222 [2,825–3,405] | 143.4 [127.8–155.8] | 372.6 [372.6–372.6] |
| sqlite-R2-noenc | 5 | v26.12.0 | 2412 | 887 | 1,569 [1,401–1,702] | 4,267 [3,809–4,628] | 558 [507–617] | 2,717 [2,294–3,081] | 157.5 [147.6–176] | 402.5 [402.5–402.5] |
| sqlite-R2-fullbody | 5 | v26.12.0 | 2412 | 887 | 694 [599–761] | 1,887 [1,629–2,069] | 724 [674–726] | 12,042 [11,303–19,221] | 238.3 [225.2–249] | 401.4 [401.4–401.4] |
| sqlite-R2-perevent | 5 | v26.12.0 | 2412 | 2412 | 2,055 [1,958–2,295] | 2,055 [1,958–2,295] | 379 [368–429] | 1,979 [1,644–2,531] | 83.6 [82.7–86.1] | 427.4 [427.4–427.4] |
| sqlite-R2-directive | 5 | v26.12.0 | 2857 | 887 | 1,287 [1,166–1,402] | 4,144 [3,756–4,514] | 679 [599–704] | 3,466 [3,004–3,812] | 232.4 [196–248.7] | 363.7 [363.7–363.7] |
| sqlite-R2-normal | 5 | v26.12.0 | 2412 | 887 | 2,607 [2,439–2,814] | 7,090 [6,631–7,653] | 227 [217–250] | 2,408 [2,126–4,023] | 151.5 [141.6–168.2] | 404.6 [404.6–404.6] |
| sqlite-R2-conc4 | 5 | v26.12.0 | 9617 | 3535 | 1,269 [1,196–1,358] | 3,453 [3,252–3,696] | 693 [649–772] | 54,944 [34,860–56,586] | n/a | n/a |
| sqlite-B-full | 5 | v26.12.0 | 2412 | 887 | 1,374 [1,319–1,618] | 3,736 [3,587–4,400] | 578 [492–589] | 4,168 [3,153–4,606] | 137.7 [129.6–167.4] | 2,057.1 [2,057.1–2,057.1] |
| sqlite-B-min | 5 | v26.12.0 | 2412 | 887 | 1,933 [1,803–1,994] | 5,256 [4,903–5,421] | 421 [407–456] | 2,173 [2,140–2,639] | 70.5 [69.8–76.2] | 1,056.8 [1,056.8–1,056.8] |
| sqlite-R2-node24 | 5 | v24.22.0 | 2412 | 887 | 1,306 [1,133–1,437] | 3,552 [3,080–3,908] | 668 [613–737] | 3,323 [2,686–4,067] | 213.8 [197.4–235.8] | 404.6 [404.6–404.6] |
| sqlite-R2-node22 | 5 | v22.22.0 | 2412 | 887 | 1,330 [1,291–1,374] | 3,618 [3,511–3,736] | 649 [631–673] | 3,319 [3,247–3,445] | 219.7 [212.5–250.2] | 404.6 [404.6–404.6] |
| pg-R2 | 5 | v26.12.0 | 2412 | 887 | 634 [610–637] | 1,725 [1,659–1,732] | 1,438 [1,390–1,463] | 4,091 [3,408–4,770] | 229.3 [222.2–235.8] | 404.6 [404.6–404.6] |
| pg-R2-envfull | 5 | v26.12.0 | 2412 | 887 | 565 [520–617] | 1,536 [1,414–1,679] | 1,576 [1,466–1,706] | 5,085 [3,983–6,281] | 293.1 [276.7–321.9] | 1,332.3 [1,332.3–1,332.3] |
| pg-R2-envmin | 5 | v26.12.0 | 2412 | 887 | 549 [508–664] | 1,493 [1,382–1,807] | 1,636 [1,298–1,690] | 5,051 [4,220–5,848] | 241.0 [198.1–261.4] | 331.9 [331.9–331.9] |
| pg-R2-nochain | 5 | v26.12.0 | 2412 | 887 | 687 [588–790] | 1,868 [1,598–2,149] | 1,333 [1,140–1,489] | 3,506 [3,225–5,138] | 158.6 [139.9–189.6] | 372.6 [372.6–372.6] |
| pg-R2-noenc | 5 | v26.12.0 | 2412 | 887 | 611 [527–683] | 1,662 [1,434–1,858] | 1,417 [1,304–1,703] | 4,401 [3,700–5,608] | 173.9 [168.1–204.8] | 402.5 [402.5–402.5] |
| pg-R2-fullbody | 5 | v26.12.0 | 2412 | 887 | 399 [363–423] | 1,084 [987–1,152] | 1,763 [1,655–1,888] | 9,774 [8,867–11,393] | 295.9 [282.4–311.4] | 401.4 [401.4–401.4] |
| pg-R2-perevent | 5 | v26.12.0 | 2412 | 2412 | 784 [718–911] | 784 [718–911] | 1,074 [980–1,228] | 3,907 [2,593–4,175] | 97.0 [91.7–105.7] | 427.4 [427.4–427.4] |
| pg-R2-directive | 5 | v26.12.0 | 2857 | 887 | 594 [583–644] | 1,913 [1,879–2,073] | 1,506 [1,396–1,546] | 4,271 [3,626–4,994] | 245.2 [223.2–265] | 363.7 [363.7–363.7] |
| pg-R2-syncoff | 5 | v26.12.0 | 2412 | 887 | 827 [778–941] | 2,249 [2,115–2,559] | 1,075 [938–1,134] | 3,519 [2,880–3,550] | 218.8 [200.1–235.8] | 404.6 [404.6–404.6] |
| pg-R2-conc4 | 5 | v26.12.0 | 9617 | 3535 | 1,881 [1,735–1,985] | 5,116 [4,721–5,401] | 1,689 [1,617–1,848] | 7,709 [6,889–7,924] | n/a | n/a |
| pg-B-full | 5 | v26.12.0 | 2412 | 887 | 626 [548–671] | 1,702 [1,490–1,825] | 1,412 [1,317–1,639] | 4,590 [3,551–6,195] | 171.0 [152.2–187.9] | 2,057.1 [2,057.1–2,057.1] |
| pg-B-min | 5 | v26.12.0 | 2412 | 887 | 699 [589–794] | 1,900 [1,602–2,158] | 1,220 [1,095–1,471] | 3,844 [3,409–4,684] | 94.2 [82.5–100.9] | 1,056.8 [1,056.8–1,056.8] |
| jsonl-R2-pack | 5 | v26.12.0 | 2412 | 887 | 908 [880–974] | 2,470 [2,393–2,648] | 992 [940–997] | 2,790 [2,635–4,340] | 211.5 [194.5–241.9] | 404.6 [404.6–404.6] |
| jsonl-R2-files | 5 | v26.12.0 | 2412 | 887 | 574 [572–606] | 1,560 [1,556–1,648] | 1,582 [1,496–1,593] | 4,113 [3,664–4,239] | 245.7 [225.3–253.6] | 404.6 [404.6–404.6] |
| jsonl-B-min | 5 | v26.12.0 | 2412 | 887 | 1,489 [1,374–1,671] | 4,048 [3,737–4,544] | 517 [475–555] | 2,207 [1,832–2,578] | 78.0 [75.1–85.6] | 1,056.8 [1,056.8–1,056.8] |

### Storage (per replicate store: 1 timed run + bulk runs)

| condition | events in store | event bytes on disk / event | blob bytes on disk / run | blob bytes plain / run (sent) | blobs sent / run | bulk events/s |
|---|---|---|---|---|---|---|
| sqlite-R2 | 24000 | 383.5 [383.5–383.5] | 4,759,552 [4,758,733–4,761,190] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,636 [3,183–3,844] |
| sqlite-R2-envfull | 24000 | 1,533.6 [1,533.6–1,533.6] | 4,759,552 [4,758,733–4,762,419] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,336 [3,161–3,419] |
| sqlite-R2-envmin | 24000 | 463.5 [463.5–463.5] | 4,759,962 [4,759,142–4,761,190] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,693 [3,413–3,722] |
| sqlite-R2-nochain | 24000 | 362.3 [362.3–362.3] | 4,761,190 [4,759,142–4,762,010] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,667 [3,505–3,737] |
| sqlite-R2-noenc | 24000 | 382.1 [382.1–382.1] | 4,631,757 [4,631,757–4,631,757] | 3,651,324 [3,651,324–3,651,324] | 1,007 [1,007–1,007] | 5,614 [5,239–5,949] |
| sqlite-R2-fullbody | 7198 | 381.8 [381.8–381.8] | 51,601,408 [51,600,043–51,606,869] | 49,545,700 [49,545,700–49,545,700] | 1,006 [1,006–1,006] | 1,945 [1,898–2,190] |
| sqlite-R2-perevent | 24000 | 425.0 [425–425] | 4,759,552 [4,759,142–4,760,371] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,263 [3,196–3,569] |
| sqlite-R2-directive | 28427 | 354.0 [354–354] | 4,759,962 [4,759,142–4,761,190] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,641 [3,594–4,060] |
| sqlite-R2-normal | 24000 | 383.5 [383.5–383.5] | 4,759,962 [4,759,142–4,760,371] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,499 [3,223–3,683] |
| sqlite-R2-conc4 | 9617 | n/a | n/a | n/a | n/a | n/a |
| sqlite-B-full | 24000 | 2,682.5 [2,682.5–2,682.5] | 3,540,582 [3,540,582–3,540,582] | 2,837,438 [2,837,438–2,837,438] | 635 [635–635] | 5,207 [4,659–5,773] |
| sqlite-B-min | 24000 | 1,393.5 [1,393.5–1,393.5] | 3,540,582 [3,540,582–3,540,582] | 2,837,438 [2,837,438–2,837,438] | 635 [635–635] | 6,413 [5,819–6,692] |
| sqlite-R2-node24 | 24000 | 383.5 [383.5–383.5] | 4,759,962 [4,758,733–4,762,829] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,119 [2,974–3,428] |
| sqlite-R2-node22 | 24000 | 383.5 [383.5–383.5] | 4,759,962 [4,759,142–4,761,600] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 3,134 [2,937–3,429] |
| pg-R2 | 24000 | 439.0 [439–439.3] | 4,584,243 [4,581,786–4,585,062] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 1,823 [1,790–1,945] |
| pg-R2-envfull | 24000 | 1,491.6 [1,491.6–1,492] | 4,589,978 [4,585,062–4,593,254] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 1,780 [1,653–1,839] |
| pg-R2-envmin | 24000 | 485.4 [485.4–485.7] | 4,586,701 [4,582,605–4,590,797] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 1,847 [1,718–1,892] |
| pg-R2-nochain | 24000 | 406.2 [406.2–406.5] | 4,582,605 [4,581,786–4,587,520] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 2,011 [1,927–2,050] |
| pg-R2-noenc | 24000 | 436.2 [436.2–436.2] | 4,462,182 [4,462,182–4,462,182] | 3,651,324 [3,651,324–3,651,324] | 1,007 [1,007–1,007] | 2,237 [2,171–2,435] |
| pg-R2-fullbody | 7198 | 442.7 [442.7–442.7] | 53,226,155 [53,217,963–53,234,347] | 49,545,700 [49,545,700–49,545,700] | 1,006 [1,006–1,006] | 1,980 [1,805–2,046] |
| pg-R2-perevent | 24000 | 464.9 [464.9–465.6] | 4,587,520 [4,583,424–4,587,520] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 1,396 [1,276–1,481] |
| pg-R2-directive | 28427 | 396.0 [396–396.2] | 4,583,424 [4,577,690–4,586,701] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 2,172 [2,052–2,196] |
| pg-R2-syncoff | 24000 | 439.0 [439–439.3] | 4,588,339 [4,585,062–4,589,978] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 1,903 [1,865–1,926] |
| pg-R2-conc4 | 9617 | n/a | n/a | n/a | n/a | n/a |
| pg-B-full | 24000 | 2,327.9 [2,327.6–2,328.2] | 3,438,182 [3,438,182–3,438,182] | 2,837,438 [2,837,438–2,837,438] | 635 [635–635] | 2,300 [2,279–2,478] |
| pg-B-min | 24000 | 1,374.2 [1,374.2–1,375.2] | 3,438,182 [3,438,182–3,440,640] | 2,837,438 [2,837,438–2,837,438] | 635 [635–635] | 2,556 [2,495–2,773] |
| jsonl-R2-pack | 24000 | 573.2 [573.2–573.2] | 4,034,037 [4,034,037–4,034,037] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 1,928 [1,794–1,956] |
| jsonl-R2-files | 24000 | 573.2 [573.2–573.2] | 3,879,992 [3,879,992–3,879,992] | 3,700,884 [3,700,884–3,700,884] | 1,007 [1,007–1,007] | 1,402 [1,306–1,499] |
| jsonl-B-min | 24000 | 1,198.8 [1,198.8–1,198.8] | 3,060,183 [3,060,183–3,060,183] | 2,837,438 [2,837,438–2,837,438] | 635 [635–635] | 3,389 [3,367–3,567] |

### Read path

| condition | replay p50 µs (run of ~2,400 events, decode + fold) | replay events/s | tail p50 / p99 µs | lookup p50 / p99 µs | blob read p50 / p99 µs | request rebuild p50 µs | chain verify ms | projection rebuild ms (events) |
|---|---|---|---|---|---|---|---|---|
| sqlite-R2 | 14,611 [12,469–22,369] | 165,076 [107,825–193,437] | 78 [69–135] / 200 [136–1,064] | 6.5 [6–6.6] / 39.9 [31.2–54] | 38.9 [35.1–43.6] / 279.2 [239.8–294.5] | 1,920 [1,768–2,470] | 67.23 [58.82–93.34] | 149.5 [130.9–209.3] (24000) |
| sqlite-R2-envfull | 22,456 [20,680–24,419] | 107,412 [98,777–116,634] | 46 [43–76] / 201 [115–419] | 5.9 [5.7–9.4] / 36.2 [32.8–49.9] | 38.2 [35.5–54.6] / 250.9 [227.7–351.2] | 1,860 [1,763–2,253] | 56.05 [41.38–77.73] | 216.4 [212.1–244.9] (24000) |
| sqlite-R2-envmin | 10,152 [9,651–17,075] | 237,585 [141,257–249,934] | 45 [41–58] / 156 [102–868] | 5.5 [5.3–5.8] / 34.8 [31.7–41.9] | 38.2 [34.3–46.2] / 261.8 [237.8–352.8] | 1,759 [1,742–2,155] | 34.96 [30.6–66.42] | 130.7 [99.7–143.7] (24000) |
| sqlite-R2-nochain | 11,461 [10,859–19,184] | 210,461 [125,729–222,127] | 66 [59–87] / 448 [141–560] | 5.2 [5.1–6.5] / 31.3 [30.3–45.6] | 40.9 [38.2–62.4] / 301.7 [257.6–308.9] | 2,063 [1,698–2,358] | n/a | 135.3 [121.5–177.9] (24000) |
| sqlite-R2-noenc | 15,165 [13,435–19,240] | 159,053 [125,365–179,536] | 80 [67–153] / 259 [221–357] | 6.0 [5.8–10] / 43.7 [30.4–58.8] | 22.0 [12.3–40.9] / 534.4 [106.8–885] | 750 [598–2,263] | 57.59 [54.45–85.61] | 141.5 [123.3–149.5] (24000) |
| sqlite-R2-fullbody | 28,764 [15,854–49,439] | 83,856 [48,787–152,139] | 133 [71–294] / 268 [142–628] | 6.2 [6–7.1] / 42.2 [35.4–54.4] | 60.2 [54.1–68.1] / 2,340.9 [1,854.3–8,808.9] | n/a | 63.86 [59.59–99.66] | 42.5 [39.1–56.1] (7198) |
| sqlite-R2-perevent | 15,352 [12,277–24,864] | 157,116 [97,007–196,467] | 71 [69–81] / 184 [150–343] | 6.2 [5.9–6.8] / 40.8 [34.3–52.3] | 39.1 [35.9–39.9] / 281.3 [229–399.6] | 1,847 [1,738–2,192] | 78.51 [72.15–82.71] | 156.7 [134.8–210.1] (24000) |
| sqlite-R2-directive | 18,302 [14,797–24,576] | 156,100 [116,249–193,084] | 83 [67–127] / 177 [149–227] | 6.3 [5.8–6.8] / 39.8 [32.3–44.4] | 39.7 [36.3–60.1] / 400.6 [237.8–457.2] | 1,908 [1,615–3,139] | 98.09 [78.36–120.12] | 169.5 [152–212.4] (28427) |
| sqlite-R2-normal | 13,104 [12,064–15,117] | 184,060 [159,554–199,931] | 78 [69–88] / 277 [149–1,027] | 6.1 [6–7.2] / 34.6 [32.7–45.2] | 40.8 [37.3–55.2] / 277.5 [269.2–368.7] | 1,877 [1,850–2,630] | 72.02 [70.24–98.09] | 164.8 [148.3–194.9] (24000) |
| sqlite-B-full | 30,612 [25,999–36,562] | 78,792 [65,971–92,772] | 63 [55–92] / 204 [137–225] | 7.7 [6–10.3] / 57.0 [41.1–61.3] | 519.7 [62.4–711.2] / 1,307.9 [428.7–4,934.1] | 6,444 [1,268–9,123] | n/a | 276.7 [250–339.1] (24000) |
| sqlite-B-min | 21,120 [12,463–22,718] | 114,207 [106,173–193,533] | 49 [36–73] / 145 [85–323] | 5.4 [5–7.5] / 48.0 [34.9–64.1] | 519.8 [58.1–638.1] / 939.0 [372.7–4,571.9] | 1,032 [919–1,487] | n/a | 147.1 [125.3–197.6] (24000) |
| sqlite-R2-node24 | 13,391 [11,606–23,198] | 180,119 [103,976–207,829] | 52 [51–93] / 145 [108–233] | 7.5 [7–7.7] / 45.5 [35.2–114.4] | 35.7 [33.2–79.7] / 260.0 [201.8–275.6] | 3,044 [1,969–3,924] | 64.99 [55.08–99.17] | 171.1 [145.9–355.7] (24000) |
| sqlite-R2-node22 | 16,480 [15,733–20,647] | 146,359 [116,818–153,310] | 62 [61–65] / 154 [125–268] | 8.9 [8.7–15] / 38.9 [35.6–61.4] | 39.8 [37.7–47.6] / 280.1 [232.5–364.4] | 2,480 [1,818–3,111] | 83.82 [68.52–107.56] | 178.3 [147.4–198.8] (24000) |
| pg-R2 | 20,476 [18,154–22,723] | 117,796 [106,149–132,863] | 285 [249–389] / 668 [506–925] | 132.4 [122.5–142.5] / 389.1 [322.9–406.2] | 216.6 [186.2–258.5] / 712.0 [621.6–990.2] | 10,648 [9,855–11,739] | 48.55 [41.44–69.84] | 172.8 [170.3–211.7] (24000) |
| pg-R2-envfull | 26,939 [22,553–37,650] | 89,535 [64,064–106,947] | 225 [194–289] / 1,389 [1,090–3,226] | 138.3 [117–147.7] / 357.7 [314.6–417.9] | 213.3 [195.8–282] / 792.4 [650–1,176.7] | 10,217 [9,160–14,515] | 40.39 [35.25–47.07] | 249.2 [232.3–303.3] (24000) |
| pg-R2-envmin | 13,469 [11,974–16,691] | 179,081 [144,508–201,445] | 238 [204–287] / 606 [469–1,242] | 150.2 [120.7–212.6] / 409.6 [369.2–469.6] | 233.3 [207.8–379.9] / 1,067.4 [795.9–1,167] | 9,136 [8,805–13,208] | 28.01 [23.45–37.74] | 137.8 [126.1–266] (24000) |
| pg-R2-nochain | 20,215 [17,100–30,239] | 119,319 [79,765–141,056] | 393 [242–438] / 686 [519–1,269] | 140.0 [111.5–154.4] / 350.1 [282.5–537.4] | 199.2 [173–237.7] / 815.9 [629.7–2,710.7] | 9,947 [8,494–10,376] | n/a | 159.7 [143.3–178.8] (24000) |
| pg-R2-noenc | 18,673 [16,271–21,847] | 129,171 [110,404–148,241] | 267 [221–420] / 860 [429–2,965] | 123.7 [116.2–154.4] / 396.5 [300.2–415.3] | 126.6 [124.4–196.6] / 798.9 [649.9–1,099.3] | 6,388 [6,046–8,776] | 49.03 [47.98–66.52] | 199.9 [162–252.4] (24000) |
| pg-R2-fullbody | 20,188 [18,591–24,388] | 119,476 [98,901–129,738] | 291 [249–384] / 627 [533–3,074] | 143.5 [130.9–188.4] / 438.9 [334.8–492.6] | 285.8 [281.3–313.2] / 5,506.7 [4,716.1–9,721.7] | n/a | 43.97 [42.68–85.86] | 57.8 [54.4–173.9] (7198) |
| pg-R2-perevent | 21,352 [17,270–33,286] | 112,963 [72,462–139,663] | 325 [268–414] / 714 [669–2,285] | 134.8 [119.1–163.1] / 414.5 [375.5–467.9] | 204.8 [176.8–250.7] / 831.9 [558.1–1,708.8] | 9,268 [8,079–10,884] | 52.25 [42.22–83.42] | 187.0 [156.5–200] (24000) |
| pg-R2-directive | 28,283 [24,020–29,257] | 101,014 [97,653–118,943] | 329 [261–373] / 1,065 [692–2,917] | 151.1 [142.9–174.5] / 380.0 [318.6–510] | 201.4 [190.8–218.8] / 792.3 [603.8–975.5] | 10,391 [9,354–12,036] | 56.57 [54.98–71.32] | 215.1 [194.5–228.8] (28427) |
| pg-R2-syncoff | 21,921 [18,096–27,377] | 110,033 [88,102–133,287] | 274 [241–353] / 603 [498–1,069] | 137.6 [128.4–153.3] / 434.3 [294.8–501.3] | 220.1 [205.7–255.7] / 756.5 [640.1–816.2] | 9,401 [8,571–10,807] | 47.00 [44.5–54.12] | 179.0 [172.5–211.3] (24000) |
| pg-B-full | 35,918 [30,556–39,244] | 67,154 [61,462–78,937] | 236 [223–310] / 1,108 [494–2,976] | 143.5 [135.6–166] / 359.4 [291.9–499.7] | 314.2 [259.9–456.9] / 5,863.1 [2,473.7–8,407.7] | 10,408 [9,570–14,168] | n/a | 349.7 [318.3–410.6] (24000) |
| pg-B-min | 23,523 [15,882–24,457] | 102,538 [98,622–151,871] | 248 [218–314] / 2,321 [561–3,489] | 126.8 [116.3–169.5] / 378.1 [273.8–457.6] | 400.1 [346.8–498.8] / 2,842.8 [1,992.9–6,314.7] | 11,842 [11,344–14,137] | n/a | 152.3 [143.4–248.5] (24000) |
| jsonl-R2-pack | 23,791 [19,430–31,640] | 101,383 [76,234–124,138] | 15,266 [14,499–15,438] / 35,917 [30,993–47,671] | 6.1 [6–7.6] / 40.7 [36.2–50.3] | 37.3 [36.3–59.4] / 235.9 [222.1–384.5] | 1,979 [1,689–2,996] | n/a | 205.4 [188.9–213] (24000) |
| jsonl-R2-files | 28,906 [25,027–32,342] | 83,442 [74,578–96,376] | 14,532 [14,162–16,433] / 35,890 [34,925–38,640] | 6.1 [6–6.2] / 39.5 [37–42] | 39.5 [39.3–40.4] / 244.0 [221.2–362.2] | 1,768 [1,639–2,123] | n/a | 195.7 [192.9–257.4] (24000) |
| jsonl-B-min | 17,266 [16,311–40,687] | 139,700 [59,281–147,874] | 8,964 [8,333–9,549] / 33,843 [27,148–38,510] | 2.9 [2.8–3.2] / 29.2 [24–33.1] | 20.2 [18.4–23.2] / 586.2 [570.5–4,550.1] | 857 [815–913] | n/a | 185.3 [156.6–217.5] (24000) |

### Write volume per model step and per tool call (OBS-K1-003; row bytes as stored, envelope + metadata body)

| condition | kernel events/step | kernel bytes/step | budget events/step | budget bytes/step | tool events/call | tool bytes/call | directive events (bytes) | all events | all row bytes |
|---|---|---|---|---|---|---|---|---|---|
| sqlite-R2 | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| sqlite-R2-envfull | 4 | 6157 | 2 | 2366 | 5 | 6225 | 0 | 2412 | 3213422 |
| sqlite-R2-envmin | 4 | 2293 | 2 | 482 | 5 | 1008 | 0 | 2412 | 800598 |
| sqlite-R2-nochain | 4 | 2449 | 2 | 518 | 5 | 1255 | 0 | 2412 | 898686 |
| sqlite-R2-noenc | 4 | 2564 | 2 | 582 | 5 | 1405 | 0 | 2412 | 970840 |
| sqlite-R2-fullbody | 4 | 2539 | 2 | 582 | 5 | 1415 | 0 | 2412 | 968270 |
| sqlite-R2-perevent | 4 | 2649 | 2 | 654 | 5 | 1523 | 0 | 2412 | 1030770 |
| sqlite-R2-directive | 4 | 2489 | 2 | 582 | 5 | 1326 | 445 (102471 B; 200 model_step + 240 dispatch + 4 compact + 1 finish) | 2857 | 1039076 |
| sqlite-R2-normal | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| sqlite-B-full | 4 | 10475 | 2 | 2302 | 5 | 9929 | 0 | 2412 | 4961709 |
| sqlite-B-min | 4 | 6611 | 2 | 418 | 5 | 4712 | 0 | 2412 | 2548885 |
| sqlite-R2-node24 | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| sqlite-R2-node22 | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| pg-R2 | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| pg-R2-envfull | 4 | 6157 | 2 | 2366 | 5 | 6225 | 0 | 2412 | 3213422 |
| pg-R2-envmin | 4 | 2293 | 2 | 482 | 5 | 1008 | 0 | 2412 | 800598 |
| pg-R2-nochain | 4 | 2449 | 2 | 518 | 5 | 1255 | 0 | 2412 | 898686 |
| pg-R2-noenc | 4 | 2564 | 2 | 582 | 5 | 1405 | 0 | 2412 | 970840 |
| pg-R2-fullbody | 4 | 2539 | 2 | 582 | 5 | 1415 | 0 | 2412 | 968270 |
| pg-R2-perevent | 4 | 2649 | 2 | 654 | 5 | 1523 | 0 | 2412 | 1030770 |
| pg-R2-directive | 4 | 2489 | 2 | 582 | 5 | 1326 | 445 (102471 B; 200 model_step + 240 dispatch + 4 compact + 1 finish) | 2857 | 1039076 |
| pg-R2-syncoff | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| pg-B-full | 4 | 10475 | 2 | 2302 | 5 | 9929 | 0 | 2412 | 4961709 |
| pg-B-min | 4 | 6611 | 2 | 418 | 5 | 4712 | 0 | 2412 | 2548885 |
| jsonl-R2-pack | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| jsonl-R2-files | 4 | 2577 | 2 | 582 | 5 | 1415 | 0 | 2412 | 975870 |
| jsonl-B-min | 4 | 6611 | 2 | 418 | 5 | 4712 | 0 | 2412 | 2548885 |

### variance

| condition | metric | N | mean | median | sd | min | max | IQR | not-scorable |
|---|---|---|---|---|---|---|---|---|---|
| sqlite-R2 | commit p50 µs | 5 | 630.4 | 629.3 | 37.6 | 591.2 | 674.7 | 595.7–661.4 | 0 |
| sqlite-R2 | commit p99 µs | 5 | 3,664.8 | 3,875 | 362.6 | 3,110.2 | 3,970.1 | 3,484.2–3,884.7 | 0 |
| sqlite-R2 | groups/s | 5 | 1,314.4 | 1,317 | 83.2 | 1,211 | 1,429 | 1,264–1,351 | 0 |
| sqlite-R2-envfull | commit p50 µs | 5 | 670 | 678.8 | 27.6 | 633.7 | 703 | 650.8–683.8 | 0 |
| sqlite-R2-envfull | commit p99 µs | 5 | 4,082 | 4,112.8 | 278.1 | 3,770.6 | 4,369.8 | 3,825.1–4,332 | 0 |
| sqlite-R2-envfull | groups/s | 5 | 1,268.2 | 1,266 | 46 | 1,212 | 1,328 | 1,238–1,297 | 0 |
| sqlite-R2-envmin | commit p50 µs | 5 | 583.6 | 585.3 | 15.2 | 562.5 | 604.2 | 577.7–588.2 | 0 |
| sqlite-R2-envmin | commit p99 µs | 5 | 3,284.1 | 3,305.5 | 204.8 | 3,012.7 | 3,563.6 | 3,182.4–3,356 | 0 |
| sqlite-R2-envmin | groups/s | 5 | 1,467.4 | 1,475 | 33.1 | 1,420 | 1,504 | 1,450–1,488 | 0 |
| sqlite-R2-nochain | commit p50 µs | 5 | 545.9 | 546.8 | 18 | 523.7 | 566.3 | 532.5–560.2 | 0 |
| sqlite-R2-nochain | commit p99 µs | 5 | 3,200.1 | 3,222.4 | 223.2 | 2,825.3 | 3,405 | 3,221.8–3,325.8 | 0 |
| sqlite-R2-nochain | groups/s | 5 | 1,550 | 1,554 | 98.1 | 1,403 | 1,657 | 1,519–1,617 | 0 |
| sqlite-R2-noenc | commit p50 µs | 5 | 560.8 | 557.7 | 47.4 | 507.1 | 617.3 | 522.8–598.8 | 0 |
| sqlite-R2-noenc | commit p99 µs | 5 | 2,762.5 | 2,717.3 | 313.4 | 2,294.3 | 3,080.8 | 2,700–3,020.1 | 0 |
| sqlite-R2-noenc | groups/s | 5 | 1,548.8 | 1,569 | 135.9 | 1,401 | 1,702 | 1,418–1,654 | 0 |
| sqlite-R2-fullbody | commit p50 µs | 5 | 707.5 | 724.1 | 24.6 | 674.2 | 726 | 687.8–725.2 | 0 |
| sqlite-R2-fullbody | commit p99 µs | 5 | 13,601.8 | 12,042.1 | 3,288.2 | 11,303 | 19,221.1 | 11,624.9–13,818 | 0 |
| sqlite-R2-fullbody | groups/s | 5 | 694 | 694 | 61 | 599 | 761 | 686–730 | 0 |
| sqlite-R2-perevent | commit p50 µs | 5 | 389.9 | 378.8 | 24.9 | 368.5 | 428.6 | 373–400.8 | 0 |
| sqlite-R2-perevent | commit p99 µs | 5 | 1,982 | 1,978.9 | 342.6 | 1,643.5 | 2,530.7 | 1,750.9–2,006.1 | 0 |
| sqlite-R2-perevent | groups/s | 5 | 2,100.8 | 2,055 | 126.9 | 1,958 | 2,295 | 2,052–2,144 | 0 |
| sqlite-R2-directive | commit p50 µs | 5 | 665.3 | 679.5 | 42 | 599.3 | 704.1 | 650.3–693.2 | 0 |
| sqlite-R2-directive | commit p99 µs | 5 | 3,412 | 3,465.8 | 346.9 | 3,003.6 | 3,811.6 | 3,114.7–3,664.3 | 0 |
| sqlite-R2-directive | groups/s | 5 | 1,284 | 1,287 | 89.2 | 1,166 | 1,402 | 1,238–1,327 | 0 |
| sqlite-R2-normal | commit p50 µs | 5 | 228.6 | 226.6 | 12.6 | 216.9 | 249.9 | 222.8–226.8 | 0 |
| sqlite-R2-normal | commit p99 µs | 5 | 2,683.5 | 2,408.2 | 781 | 2,125.6 | 4,023 | 2,174.7–2,686.1 | 0 |
| sqlite-R2-normal | groups/s | 5 | 2,639.8 | 2,607 | 143.5 | 2,439 | 2,814 | 2,603–2,736 | 0 |
| sqlite-R2-conc4 | commit p50 µs | 5 | 700.4 | 693.4 | 45 | 648.8 | 771.6 | 683.6–704.5 | 0 |
| sqlite-R2-conc4 | commit p99 µs | 5 | 51,319.2 | 54,943.7 | 9,240.1 | 34,859.7 | 56,585.6 | 54,366.3–55,840.9 | 0 |
| sqlite-R2-conc4 | groups/s | 5 | 1,282.8 | 1,269 | 62.4 | 1,196 | 1,358 | 1,265–1,326 | 0 |
| sqlite-B-full | commit p50 µs | 5 | 551.9 | 577.8 | 42.4 | 492.3 | 589.2 | 522–578.2 | 0 |
| sqlite-B-full | commit p99 µs | 5 | 3,910.6 | 4,168 | 638.1 | 3,153.5 | 4,606.5 | 3,319.7–4,305.4 | 0 |
| sqlite-B-full | groups/s | 5 | 1,434.2 | 1,374 | 121.6 | 1,319 | 1,618 | 1,365–1,495 | 0 |
| sqlite-B-min | commit p50 µs | 5 | 428.3 | 420.8 | 18.8 | 406.8 | 455.7 | 420.6–437.5 | 0 |
| sqlite-B-min | commit p99 µs | 5 | 2,269.9 | 2,172.7 | 211.7 | 2,140.4 | 2,639 | 2,141.2–2,256 | 0 |
| sqlite-B-min | groups/s | 5 | 1,908.4 | 1,933 | 82.1 | 1,803 | 1,994 | 1,843–1,969 | 0 |
| sqlite-R2-node24 | commit p50 µs | 5 | 665 | 668.2 | 47.9 | 612.6 | 737.2 | 632–675.2 | 0 |
| sqlite-R2-node24 | commit p99 µs | 5 | 3,344.2 | 3,323.3 | 507.7 | 2,685.5 | 4,066.5 | 3,130.4–3,515.4 | 0 |
| sqlite-R2-node24 | groups/s | 5 | 1,309.2 | 1,306 | 113.6 | 1,133 | 1,437 | 1,297–1,373 | 0 |
| sqlite-R2-node22 | commit p50 µs | 5 | 651.6 | 648.8 | 18.9 | 631 | 672.9 | 636.2–669.1 | 0 |
| sqlite-R2-node22 | commit p99 µs | 5 | 3,332.2 | 3,319.5 | 84.3 | 3,247.3 | 3,445.3 | 3,260.6–3,388.4 | 0 |
| sqlite-R2-node22 | groups/s | 5 | 1,334.4 | 1,330 | 38.4 | 1,291 | 1,374 | 1,304–1,373 | 0 |
| pg-R2 | commit p50 µs | 5 | 1,430.4 | 1,437.5 | 31.2 | 1,390 | 1,463.5 | 1,406.9–1,454.1 | 0 |
| pg-R2 | commit p99 µs | 5 | 4,091.2 | 4,090.6 | 482.3 | 3,407.8 | 4,770.4 | 4,061.8–4,125.3 | 0 |
| pg-R2 | groups/s | 5 | 626.8 | 634 | 12.4 | 610 | 637 | 617–636 | 0 |
| pg-R2-envfull | commit p50 µs | 5 | 1,580.8 | 1,576.3 | 95.7 | 1,466.2 | 1,705.5 | 1,515.2–1,640.8 | 0 |
| pg-R2-envfull | commit p99 µs | 5 | 5,071.6 | 5,085.4 | 827.5 | 3,982.9 | 6,281.3 | 4,803.3–5,205.4 | 0 |
| pg-R2-envfull | groups/s | 5 | 569.8 | 565 | 38.9 | 520 | 617 | 548–599 | 0 |
| pg-R2-envmin | commit p50 µs | 5 | 1,536.4 | 1,635.7 | 174.6 | 1,298.5 | 1,690.1 | 1,403.1–1,654.6 | 0 |
| pg-R2-envmin | commit p99 µs | 5 | 5,002.2 | 5,051 | 669.4 | 4,220.3 | 5,847.9 | 4,467.9–5,423.8 | 0 |
| pg-R2-envmin | groups/s | 5 | 577.2 | 549 | 70.7 | 508 | 664 | 524–641 | 0 |
| pg-R2-nochain | commit p50 µs | 5 | 1,323.1 | 1,332.7 | 136.4 | 1,140.3 | 1,489.2 | 1,244.9–1,408.2 | 0 |
| pg-R2-nochain | commit p99 µs | 5 | 3,794.2 | 3,505.7 | 774.1 | 3,225 | 5,137.6 | 3,368.7–3,734 | 0 |
| pg-R2-nochain | groups/s | 5 | 685.2 | 687 | 76.8 | 588 | 790 | 641–720 | 0 |
| pg-R2-noenc | commit p50 µs | 5 | 1,471.2 | 1,416.7 | 161.7 | 1,304.5 | 1,703.4 | 1,366.3–1,565.4 | 0 |
| pg-R2-noenc | commit p99 µs | 5 | 4,487.4 | 4,401.1 | 714.5 | 3,700.4 | 5,608.1 | 4,109.9–4,617.3 | 0 |
| pg-R2-noenc | groups/s | 5 | 611.8 | 611 | 59.8 | 527 | 683 | 588–650 | 0 |
| pg-R2-fullbody | commit p50 µs | 5 | 1,764.2 | 1,762.7 | 83.5 | 1,654.6 | 1,888.4 | 1,743.6–1,772 | 0 |
| pg-R2-fullbody | commit p99 µs | 5 | 9,961.5 | 9,774.4 | 991.9 | 8,867 | 11,393.4 | 9,320.3–10,452.4 | 0 |
| pg-R2-fullbody | groups/s | 5 | 396.4 | 399 | 21.5 | 363 | 423 | 396–401 | 0 |
| pg-R2-perevent | commit p50 µs | 5 | 1,091.6 | 1,073.6 | 102.3 | 980.2 | 1,228.1 | 1,015.7–1,160.4 | 0 |
| pg-R2-perevent | commit p99 µs | 5 | 3,676 | 3,907.3 | 656.1 | 2,593.4 | 4,175.3 | 3,547.8–4,156.1 | 0 |
| pg-R2-perevent | groups/s | 5 | 799.2 | 784 | 71.1 | 718 | 911 | 772–811 | 0 |
| pg-R2-directive | commit p50 µs | 5 | 1,493.2 | 1,506.3 | 60.9 | 1,395.8 | 1,546 | 1,478.3–1,539.8 | 0 |
| pg-R2-directive | commit p99 µs | 5 | 4,380.8 | 4,270.8 | 601.5 | 3,625.6 | 4,994.4 | 4,028.9–4,984.3 | 0 |
| pg-R2-directive | groups/s | 5 | 603.6 | 594 | 24.4 | 583 | 644 | 589–608 | 0 |
| pg-R2-syncoff | commit p50 µs | 5 | 1,067 | 1,075.3 | 78.6 | 937.6 | 1,133.7 | 1,063.1–1,125.6 | 0 |
| pg-R2-syncoff | commit p99 µs | 5 | 3,385.8 | 3,518.9 | 285.1 | 2,880.2 | 3,549.9 | 3,450.8–3,529.3 | 0 |
| pg-R2-syncoff | groups/s | 5 | 835.6 | 827 | 62.7 | 778 | 941 | 801–831 | 0 |
| pg-R2-conc4 | commit p50 µs | 5 | 1,712.3 | 1,688.9 | 87.1 | 1,616.9 | 1,848.5 | 1,671.9–1,735.3 | 0 |
| pg-R2-conc4 | commit p99 µs | 5 | 7,546.3 | 7,709.1 | 418.4 | 6,888.5 | 7,924.1 | 7,391.1–7,818.5 | 0 |
| pg-R2-conc4 | groups/s | 5 | 1,865.4 | 1,881 | 94.1 | 1,735 | 1,985 | 1,819–1,907 | 0 |
| pg-B-full | commit p50 µs | 5 | 1,446.9 | 1,411.9 | 136.2 | 1,317.3 | 1,639.4 | 1,336.3–1,529.5 | 0 |
| pg-B-full | commit p99 µs | 5 | 4,624.1 | 4,590.2 | 979.9 | 3,550.6 | 6,194.6 | 4,153.8–4,631.5 | 0 |
| pg-B-full | groups/s | 5 | 617.4 | 626 | 54 | 548 | 671 | 577–665 | 0 |
| pg-B-min | commit p50 µs | 5 | 1,263.6 | 1,220.1 | 146.3 | 1,094.8 | 1,470.9 | 1,187.7–1,344.4 | 0 |
| pg-B-min | commit p99 µs | 5 | 3,951.6 | 3,844.4 | 477.7 | 3,409.1 | 4,684 | 3,727.1–4,093.3 | 0 |
| pg-B-min | groups/s | 5 | 694.4 | 699 | 76.4 | 589 | 794 | 661–729 | 0 |
| jsonl-R2-pack | commit p50 µs | 5 | 977.9 | 991.6 | 24 | 939.6 | 996.7 | 969.1–992.4 | 0 |
| jsonl-R2-pack | commit p99 µs | 5 | 3,126.1 | 2,790.2 | 713.8 | 2,635.5 | 4,340.3 | 2,672.2–3,192.5 | 0 |
| jsonl-R2-pack | groups/s | 5 | 922 | 908 | 37 | 880 | 974 | 904–944 | 0 |
| jsonl-R2-files | commit p50 µs | 5 | 1,553.8 | 1,582.1 | 47.1 | 1,496.3 | 1,593.1 | 1,508.8–1,588.4 | 0 |
| jsonl-R2-files | commit p99 µs | 5 | 3,969.8 | 4,113.4 | 261.8 | 3,664.3 | 4,238.8 | 3,713.6–4,119.1 | 0 |
| jsonl-R2-files | groups/s | 5 | 586 | 574 | 17.8 | 572 | 606 | 573–605 | 0 |
| jsonl-B-min | commit p50 µs | 5 | 519 | 516.9 | 29.4 | 474.7 | 555.5 | 516.6–531.3 | 0 |
| jsonl-B-min | commit p99 µs | 5 | 2,214.6 | 2,206.9 | 270.3 | 1,832 | 2,578 | 2,146.6–2,309.5 | 0 |
| jsonl-B-min | groups/s | 5 | 1,503.4 | 1,489 | 106.5 | 1,374 | 1,671 | 1,487–1,496 | 0 |

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| Envelope layout | norm / full JSON / minimal | yes: bytes per event and replay time; commit latency within the spread | `*-R2`, `*-R2-envfull`, `*-R2-envmin` |
| Content placement and encryption | separate + AES-GCM + keyed digest / separate plaintext / inline under 16 KiB | yes: encode time, bulk throughput, content-read time, store size | `*-R2`, `*-R2-noenc`, `*-B-*` |
| Hash chain | on / off | yes: encode time, 32 B per event; commit latency small (SQLite), within the spread (Postgres) | `*-R2`, `*-R2-nochain` |
| Request-body storage | chunked / full body | yes, large: content bytes about 11×, commit p99 about 3× | `*-R2-fullbody` |
| Commit granularity | group / per event | yes: run write time 1.7× (SQLite) and 2.2× (Postgres) | `*-R2-perevent` |
| Directive events | in payload / separate kind | yes in counts (+445 events, +6.5 % bytes); latency within the spread | `*-R2-directive` |
| Durability | SQLite FULL / NORMAL; Postgres synchronous_commit on / off | yes: SQLite 2.8× at the median; Postgres 1.3× in throughput | `sqlite-R2-normal`, `pg-R2-syncoff` |
| Writers | 1 / 4 | SQLite: no throughput gain, p99 ×14; Postgres: 3.0× throughput | `*-R2-conc4` |
| Node line | 26.12.0 / 24.22.0 / 22.22.0 | **inert** on the write path (overlapping ranges) | `sqlite-R2`, `-node24`, `-node22` |
| File arm blobs | pack / one file per blob | yes: 908 vs 574 groups/s | `jsonl-R2-*` |

### Durability settings per arm

- sqlite-R2: `{"engine":"sqlite","sqlite_version":"3.54.0","journal_mode":"wal","synchronous":2,"page_size":4096,"wal_autocheckpoint":1000,"busy_timeout":20000}`
- sqlite-R2-normal: `{"engine":"sqlite","sqlite_version":"3.54.0","journal_mode":"wal","synchronous":1,"page_size":4096,"wal_autocheckpoint":1000,"busy_timeout":20000}`
- sqlite-R2-node24: `{"engine":"sqlite","sqlite_version":"3.53.4","journal_mode":"wal","synchronous":2,"page_size":4096,"wal_autocheckpoint":1000,"busy_timeout":20000}`
- sqlite-R2-node22: `{"engine":"sqlite","sqlite_version":"3.50.4","journal_mode":"wal","synchronous":2,"page_size":4096,"wal_autocheckpoint":1000,"busy_timeout":20000}`
- pg-R2: `{"engine":"postgres","server_version":"16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)","fsync":"on","synchronous_commit":"on","wal_sync_method":"fdatasync","full_page_writes":"on","wal_level":"replica","shared_buffers":"128MB","commit_delay":"0","wal_compression":"off","default_toast_compression":"pglz"}`
- pg-R2-syncoff: `{"engine":"postgres","server_version":"16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)","fsync":"on","synchronous_commit":"off","wal_sync_method":"fdatasync","full_page_writes":"on","wal_level":"replica","shared_buffers":"128MB","commit_delay":"0","wal_compression":"off","default_toast_compression":"pglz"}`
- jsonl-R2-pack: `{"engine":"jsonl","sync":"fdatasync per commit group (events file and blob pack); files mode: fsync file + rename + fsync dir","blobs":"pack"}`
- jsonl-R2-files: `{"engine":"jsonl","sync":"fdatasync per commit group (events file and blob pack); files mode: fsync file + rename + fsync dir","blobs":"files"}`

## 9. Cost per paid batch

n/a: no paid batch. Local only; cost 0.

## 10. Limitations and threats to validity

- One Linux Firecracker VM (4 vCPU) with a virtio disk whose `fdatasync` takes about 0.32 ms; whether the host persists a flush is not observable, and no power-loss test was run. macOS, where durability needs `fullfsync` (note F21), and Windows were not measured.
- The workload is synthetic and seeded, shaped by K1, K4 and K7 and by R2's own size assumptions (marked in §5); one turn per run; no hosted-participant, subagent or multi-turn traffic.
- Stores held 24,000 events (7,198 for the full-body knob); ledger-scale effects (checkpoint stalls, autovacuum, index growth) are untested.
- Postgres ran on loopback with default settings and five round trips per append; a remote server, tuning, pipelining or a single-statement append would change its figures in both directions.
- The file arm's reads re-read whole files (no index), and its point lookups used an in-memory cache, so its read figures are not representative of an indexed file store.
- The chain verifier hashes every stored column; a production verifier must select the field set of the run's spec version (note §7.5).
- Content is pseudo-random text, so Postgres TOAST compression of plaintext (pglz) is not representative of real text or code.
- Node 22 printed an ExperimentalWarning for `node:sqlite`; the warm-up and replicates ran normally.

## 11. Result and scope

- **Performance (provisional for any host but this VM):** see note findings F4–F10 and F11 for volumes.
- **Mechanism (fixture-verified level, spike code):** both SQL stores passed every check:

### Mechanism checks

- sqlite-R2 (v26.12.0): `{"dense_after_failed_append":{"injected_failure":true,"gapless":true,"n":116},"intent_unique":{"refused":true,"error":"ERR_SQLITE_ERROR","rows_unchanged":true},"fence":{"old_writer":"Superseded","rows_unchanged_on_refusal":true,"new_writer_appended":true,"gapless":true},"chain":{"verifies":true,"after_tamper":false,"first_bad_seq":7},"directive_replay":{"recorded":41,"expected":41,"all_match":true,"mutation_detected_at":5},"erasure":{"before":"ok","after":{"erased":94},"erase_us":718.6,"metadata_fold_ok":true,"chain_prefix_verifies":true}}`
- pg-R2 (v26.12.0): `{"dense_after_failed_append":{"injected_failure":true,"gapless":true,"n":116},"intent_unique":{"refused":true,"error":"23505","rows_unchanged":true},"fence":{"old_writer":"Superseded","rows_unchanged_on_refusal":true,"new_writer_appended":true,"gapless":true},"chain":{"verifies":true,"after_tamper":false,"first_bad_seq":7},"directive_replay":{"recorded":41,"expected":41,"all_match":true,"mutation_detected_at":5},"erasure":{"before":"ok","after":{"erased":94},"erase_us":2795.8,"metadata_fold_ok":true,"chain_prefix_verifies":true}}`

- The first check run (2026-10-22T21:01:36Z, before the full run) found a defect: `erasure.after {erased: 93, missing: 1}`, caused by a producer-side deduplication cache that trusted a digest from a refused group (note F12). The fix (digests trusted only after commit) is in the measured code.
- **Not shown:** durability under power loss; behaviour at ledger scale; cross-process live delivery; the object-store and analytical tiers; macOS and Windows.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` over the note, this sheet and the spike tree | 0 hits: 18 files (note, sheet, spike tree without `node_modules/` and `out/`), 4 env values checked; default scope 213 files, 0 hits |
| Raw captures redacted | n/a (no credentials, headers or environment dumps are captured; child processes get PATH, HOME and R2_PG_PORT only) |
| Spike tree imports nothing from outside `spikes/R2-ledger-store-bench/` except declared dependencies and `node:` modules | yes |
| Term grep (`grep -rinf local-only-docs/confidentiality-terms.txt`) over the sheet, note, spike tree (including `package-lock.json`) and `out/` | no match (grep exit 1); the full-surface `confidentiality-sweep.sh` printed `clean` |
| Throwaway services stopped | Postgres cluster stopped and its data directory deleted with `pg-down.sh --delete` at the end of the run; bench stores (6.4 GB) under `~/heniochos-audits/_tools/R2/data` deleted |

## 13. Proposed resource-log rows

Carried in the note's *Proposed register entries* (elapsed minutes, inference not metered, spike cost 0).
