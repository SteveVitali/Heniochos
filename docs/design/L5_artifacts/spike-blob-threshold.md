# Spike measurement sheet — L5 / blob-threshold

## 1. Identity

Unit L5; author session 01a17961-2c57-7ab1-9432-51199d4c559c. Question: which bytea/object threshold meets the server append target, and what do upload-before-commit and orphan collection cost? Claim types: mechanism and fixture-specific performance. Throwaway code: `spikes/L5-blob-threshold/`, uncommitted WIP. Started 2026-10-26T18:08:42Z; finished 2026-10-26T18:10:21Z; cleanup 2026-10-26T18:10:22Z. Sheet written 2026-10-26T18:23:40Z.

## 2. Environment

Host macOS 14.4 arm64, Apple M3 Pro, 38654705664 bytes RAM; client Node v25.2.1 (existing host runtime, not the supported release choice); Docker 29.1.3. S3 fixture Node v24.22.0; guest Linux e61fe3dce890 6.12.54-linuxkit #1 SMP Tue Nov  4 21:21:47 UTC 2025 aarch64 GNU/Linux. Loopback Docker port forwarding; no remote storage service or model. At preflight 28693108 KiB available, above 8 GiB. PostgreSQL settings: {"fsync": "on", "full_page_writes": "on", "server_version": "16.4", "synchronous_commit": "on", "wal_compression": "off", "wal_sync_method": "fdatasync"}.

Pre-existing images (retained):
- `postgres:16.4-alpine` image ID `sha256:5660c2cbfea50c7a9127d17dc4e48543eedd3d7a41a595a2dfa572471e37e64c`.
- `node:24-bookworm-slim` image ID `sha256:a5f4366e834695d5f363b920c104953a535d3a9864d1bdf74566a0ebe01daee5`.

Exact installed direct dependencies: `pg@8.16.3`, registry sha1 `160741d0b44fdf64680e45374b06d632e86c99fd` (released 2025-06-27); `s3rver@3.7.1`, registry sha1 `aa4ef573969f944d4fdfb0ddf28ccd7e980f9673` (released 2021-10-03). Dependency resolution used `--before=2026-10-19T00:00:00Z`; install scripts disabled. Full exact transitive versions in the lockfile. Lock sha256: `038d81582f3f38054b8c540b8a5cda43c662f4d45a75c3d86f0f5288a3d28fac`. No credentials used: PostgreSQL trust authentication and unsigned S3 fixture endpoints, both localhost-only; not an auth test. No .env values were read by the fixture.

## 3. Budget pre-flight

n/a (local only, $0 external spend). STOP-PAID remained in force. 20-minute hard process cap; 20-second HTTP timeout; 60-second child timeout. No model/token calls. Child subprocess environment is an explicit Docker/OS-path allowlist.

## 4. Commands

From repository root:
```sh
docker version --format '{{.Server.Version}}'
df -k .
docker pull minio/minio:RELEASE.2025-04-22T22-12-26Z
docker pull quay.io/minio/minio:RELEASE.2025-04-22T22-12-26Z
npm install --prefix spikes/L5-blob-threshold --ignore-scripts --before=2026-10-19T00:00:00Z --no-audit --no-fund
npm install --prefix spikes/L5-blob-threshold s3rver@3.7.1 --save-exact --ignore-scripts --before=2026-10-19T00:00:00Z --no-audit --no-fund
node spikes/L5-blob-threshold/run.mjs
```

Both image pulls failed before creating an image: Docker Hub access denied; quay.io manifest request HTTP 401. The fallback used only existing images. `run.mjs` creates two containers with label heniochos.unit=L5, ephemeral localhost ports, no host sockets or credentials, a read-only spike mount for the Node fixture, and its own database volume. It removes only its captured container IDs with `docker rm -f -v <exact-id>` in finally. No image was removed, no prune ran.

## 5. Inputs and timing boundary

`inputs/conditions.json` sha256 `67819d15b7b20ca1d120c25dd0a7a22f00c8e7752d15bd1506d499c9a0ec2770`: sizes 64 KiB, 256 KiB, 1 MiB, 4 MiB; one discarded warmup per cell; five measured repetitions of 100 groups per cell; 12 metadata events and a fenced head update per group. Arm order alternates by repetition. Each blob is synthetic repeated byte data encrypted with AES-256-GCM, a per-cell random in-memory key and fresh IV. Stored size is plaintext size + 28 bytes. The keys are zero-filled after each cell. Encryption happens before the timing window; random ciphertext defeats TOAST compression. No captured user content.

Bytea time covers BEGIN, fenced UPDATE, blob INSERT, 12-event INSERT, COMMIT through pg. Object time covers unsigned HTTP PUT then the same SQL group with a physical object reference. SQL time excludes PUT; total includes it. Readback verifies the first blob in each cell byte-for-byte (48/48). Cleanup/truncation occurs between cells, not within measured timing. This resembles R2 commit-group structure but is not its full workload or event/hash encoder. The production reservation transaction, content HMAC, signing, TLS and concurrency are absent, so this fixture cannot certify that protocol.

## 6. Raw results

All 48 rows (8 warmup, 40 measured) are preserved in `blob-repetitions.csv`, sha256 `1ab76d8e0331769ad905ebcfab3cf7aabaf6ae383f2babf77d36e6f3f2d632cf`. Full sanitized result: `blob-results.json`, sha256 `caf4655f7ff506e60bb6cfcdbe15ca6f58d9c321fb3911940000f7c7664c0ad2` (31965 bytes); identical to the original ignored `out/results.json`. The table below shows each measured repetition total p99, in ms.

| Bytes | Arm | Rep 1 | Rep 2 | Rep 3 | Rep 4 | Rep 5 |
|---|---|---|---|---|---|---|
| 65536 | bytea | 7.691 | 58.247 | 21.455 | 6.441 | 4.240 |
| 65536 | object | 9.623 | 18.563 | 8.870 | 16.135 | 8.197 |
| 262144 | bytea | 46.532 | 10.841 | 21.804 | 10.253 | 10.167 |
| 262144 | object | 23.145 | 20.397 | 10.983 | 10.423 | 11.074 |
| 1048576 | bytea | 36.571 | 32.137 | 24.139 | 25.727 | 20.732 |
| 1048576 | object | 54.717 | 43.058 | 31.849 | 28.518 | 19.182 |
| 4194304 | bytea | 398.090 | 82.417 | 104.333 | 76.510 | 118.771 |
| 4194304 | object | 171.716 | 59.889 | 54.448 | 73.875 | 59.190 |

GC raw results (one injected failed transaction after PUT plus 20 synthetic expired uploads per rep; two protected objects: a recent reservation and a committed live reference):

| Rep | Listed | Deleted | Protected | Total scan/check/delete ms |
|---|---|---|---|---|
| 1 | 23 | 21 | 2 | 87.007 |
| 2 | 23 | 21 | 2 | 58.748 |
| 3 | 23 | 21 | 2 | 67.368 |
| 4 | 23 | 21 | 2 | 68.612 |
| 5 | 23 | 21 | 2 | 60.332 |

Each rollback left no SQL reference (5/5); GC deleted 105 eligible objects and preserved all ten protected objects. The clock was injected via expired/future registry deadlines, so this tests selection without waiting one real grace interval. The fixture holds a SQL row lock while deleting; it does not test the production two-phase collection claim, a concurrent writer, or a crash during DELETE.

## 7. Repetitions and variance

| Bytes | Arm | N | Median total p50 | Mean total p99 | Median total p99 | SD p99 | Min p99 | Max p99 | Median SQL p99 | Not-scorable |
|---|---|---|---|---|---|---|---|---|---|---|
| 65536 | bytea | 5 | 2.920 | 19.615 | 7.691 | 22.627 | 4.240 | 58.247 | 7.690 | 0 |
| 65536 | object | 5 | 3.883 | 12.278 | 9.623 | 4.736 | 8.197 | 18.563 | 5.490 | 0 |
| 262144 | bytea | 5 | 4.569 | 19.919 | 10.841 | 15.674 | 10.167 | 46.532 | 10.839 | 0 |
| 262144 | object | 5 | 5.161 | 15.204 | 11.074 | 6.078 | 10.423 | 23.145 | 7.118 | 0 |
| 1048576 | bytea | 5 | 12.584 | 27.861 | 25.727 | 6.391 | 20.732 | 36.571 | 25.726 | 0 |
| 1048576 | object | 5 | 11.594 | 35.465 | 31.849 | 13.736 | 19.182 | 54.717 | 10.583 | 0 |
| 4194304 | bytea | 5 | 43.365 | 156.024 | 104.333 | 136.378 | 76.510 | 398.090 | 104.331 | 0 |
| 4194304 | object | 5 | 36.371 | 83.824 | 59.889 | 49.665 | 54.448 | 171.716 | 12.270 | 0 |

GC N=5, mean 68.413 ms, median 67.368 ms, SD 11.243, range 58.748–87.007. Each per-rep p99 is nearest-rank over 100 groups; the aggregate table summarizes those five p99 estimates, not a pooled p99. 800 warmup groups discarded; 4000 measured groups. No failed/not-scorable measured cell.

## 8. Knob-effect check

| Knob | Values | Observable effect |
|---|---|---|
| Blob size | 64 KiB through 4 MiB | Yes: total cost rises materially |
| Placement | bytea / object | Yes: moves most payload work out of SQL; at 4 MiB median total p99 falls from 104.333 to 59.889 ms, still above target |
| Recent/live marker | expired unreferenced / recent / referenced | Yes: 105 eligible deleted, ten protected |
| Durability | Postgres on; object no fsync path | Not varied; cannot compare durable backends |

## 9. Cost per paid batch

n/a: no paid batch, provider API, cloud compute or model. External spend $0 actual by construction. Local elapsed run time 99 seconds plus setup/debugging; no dollar valuation inferred for local CPU.

## 10. Limitations and threats to validity

- S3rver is a development tool, not a production backend. Artifact read: `npm:s3rver@3.7.1:lib/stores/filesystem.js#L277-L314` has no fsync and resolves the streamed-input finish before proving a durable target file. Metadata writing is separate. No power-loss atomicity or PUT durability established.
- Unsigned calls, no TLS/credentials, localhost Docker VM and host client Node v25; no WAN, multiple disks, replicas, native Linux client or concurrent workload. Existing host load and VM scheduling explain possible variance but were not isolated.
- One connection and fresh tables per cell; no long-run WAL/index growth, object listing pagination, multipart uploads, disk-full, latency injection, process kill during PUT/COMMIT or race with collector.
- N=5 is adequate only for a bounded local timing claim; 100 samples per p99 is coarse, and one 64 KiB bytea replicate had p99 58.247 ms. No p50<=2 ms server target established either.
- Failed MinIO registry accesses are not evidence that the product or its image does not exist; only this environment could not retrieve it. No other backend was installed.

## 11. Result and scope

**No tested threshold establishes REQ-RUN-249.** At 1 MiB median total p99 is 25.727 ms bytea and 31.849 ms object; at 64 KiB medians pass 10 ms but ranges do not. SQL-only object timings must not be substituted for total append cost. Keep R2's 1 MiB proposal unconfirmed. OBS-R2-004 stays open and is proposed to L7 for a durable backend plus full reservation/race/crash workload. The mechanism fixture is fixture-verified; it is not live-executed Heniochos or production storage conformance.

## 12. Hygiene

No secrets or real content used. No HTTP header/body logs, environment dumps, provider calls, new accounts or system installations. The spike imports only its declared dependencies and node built-ins. Owned containers removed by exact ID:
- `9de55d90f0e952368be34b1ed65f0ed7f050248675107f1987cb6fd006d2b757` removed: true.
- `e61fe3dce89031ef35ecf1e8b2c759b00fc5e0f5c7b7d0ea16e5e6fbac94ed2c` removed: true.

Full-repository sweeps and unit-scoped term scan are recorded in `docs/planning/work/L5/validation.txt` after final note generation. No generated token-like blob data is committed.

## 13. Proposed resource accounting

Resource rows are proposed once, in the primary note, to avoid duplicate coordinator merges. External paid spend: 0 USD actual. This sheet contains all durable evidence; deleting the spike does not remove the result.
