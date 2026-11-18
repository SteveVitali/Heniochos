# Spike measurement sheet — L1 / runtime-toolchain

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `L1` / `runtime-toolchain` |
| Question answered (one sentence) | On one macOS arm64 host, how do Node v26.12.0, Node v24.22.0, Bun 1.4.3 and Deno 2.9.7 (plus the host's Node v25.2.1 as a reference) compare on start-up, SQLite, child-process spawn and PTY, single-binary packaging, the cost of an exec-boundary native helper (Rust vs Go), and a two-package pnpm + Turborepo + Vitest vs Bun workspaces + `bun test` trial? |
| Claim type | performance (start-up, SQLite, spawn, packaging, helper overhead, toolchain timings) and mechanism (SQLite and PTY availability, packaging works or not, release-age floor enforced or not). Local timing, replicated (N ≥ 5 per condition), so not `provisional`; single host, so `engineered` acceptance layer only. |
| Spike code | `spikes/L1-runtime-toolchain/` at commit: uncommitted WIP. The tables were produced by `run.mjs` sha256 `3734339c6d11435bce673fbf7eb518e2273d1f23693fa8b20344575814e03ede` (see §10 on the toolchain-section edits made after the main run). Current `run.mjs` sha256 `ab7a372bfb5ff63f8ae925aa9e6290b930a6725353fe98be726ebdf0a357afa8`: the recovery worker changed only where the toolchain trial's generated lockfiles live (`out/toolchain-locks/` instead of `inputs/toolchain-ws/`; §10). |
| Author / session | L1 worker (fresh context, `synthesize-spec mode=run`); verified and completed by an L1 recovery worker (fresh context) after the first worker stopped on a usage-quota error |
| Started / finished | `2026-10-21T21:59:24Z` / `2026-10-21T22:19:27Z` (main run 22:11:09Z–22:17:52Z; toolchain run 22:19:05Z–22:19:27Z); recovery verification `2026-10-22T01:58:25Z`–`2026-10-22T02:04:28Z` |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 (`sw_vers`, `uname -m`) |
| CPU / RAM | Apple M3 Pro, 12 cores (`hw.ncpu`), 38654705664 bytes (36 GiB) |
| Runtime versions | Node v26.12.0 (official archive, V8 14.6.202.34-node.39, bundled SQLite 3.54.0); Node v24.22.0 (official archive, V8 13.6.233.17-node.57, SQLite 3.53.4); Node v25.2.1 (host, Homebrew build at `/opt/homebrew/Cellar/node/25.2.1/bin/node`, V8 14.1.146.11-node.14; SQLite 3.53.4 per `node:sqlite`'s `sqlite_version()`, while `process.versions.sqlite` reports 3.51.1, because this build links Homebrew's `libsqlite3.dylib` dynamically (`otool -L`); reference only, not an official archive; the v25 line reached end of life on 2026-06-01 per the Node release schedule); Bun 1.4.3 (revision `c6da4a4d3010e5553438c60f6bd76d981976867c`; `bun:sqlite` and `node:sqlite` report the macOS system SQLite 3.43.2); Deno 2.9.7 (stable, aarch64-apple-darwin; V8 15.0.245.2-rusty; TypeScript 6.0.3; `node:sqlite` reports SQLite 3.53.2). Harness: host Node v25.2.1. Host tools: cargo/rustc 1.94.0 (2026-01-15 / 2026-03-02), go 1.27.3 darwin/arm64, pnpm 10.32.1, `/usr/bin/codesign`. |
| Runtime archives (downloaded by L1 to `~/heniochos-audits/_tools/L1/`, checksum-verified before use) | `https://nodejs.org/dist/v26.12.0/node-v26.12.0-darwin-arm64.tar.gz` sha256 `2a154d4a5458930e0a2d6a1ecf64eddf5a2b3e1c13636b609c2ecb042e8c4553` = `SHASUMS256.txt` (published 2026-10-14); `https://nodejs.org/dist/v24.22.0/node-v24.22.0-darwin-arm64.tar.gz` sha256 `6a9724d9b50a5f22b4816cded441b5a8d9ddae546191a5e5b7efa5a5e2ee26d5` = `SHASUMS256.txt` (published 2026-10-14); `https://github.com/oven-sh/bun/releases/download/bun-v1.4.3/bun-darwin-aarch64.zip` sha256 `80afd4c069b46a6fa8f3ec520bebc750a7843e4a8d5b9583d29ad436c00a3403` = release `SHASUMS256.txt` and the GitHub asset digest (published 2026-10-10); `https://github.com/denoland/deno/releases/download/v2.9.7/deno-aarch64-apple-darwin.zip` sha256 `5cd46d6268f6f78f5d88bdc7159d20bd44cdaa4b3303474839f87ec6fe7ae25c` and `.../denort-aarch64-apple-darwin.zip` sha256 `b0a08debcba347f9bf2391ac0e12f99f27c7a375ad561baeccb35f01369acda4` = release `.sha256sum` files (published 2026-09-17). Release-age floor (Q-6, 7 days): every archive is ≥ 7 days old at the run (Node v26.12.0 and v24.22.0 exactly 7 days); younger releases v24.22.1 (2026-10-20) and Deno v2.9.8 (2026-10-21) were deliberately not used. |
| Dependency versions | `spikes/L1-runtime-toolchain/package-lock.json` sha256 `63696fc826cb7e85693475fc4773e4bfca9b4e07e9c125d0987f8aca15ea6377`: `node-pty@1.1.0` (`dist.shasum` 161936d45a47751c2e3b694c365e73017417a887, published 2025-12-22, MIT), `node-addon-api@7.1.1` (1aba6693b0f255258a049d621329329322aad558), `postject@1.0.0-alpha.6` (9d022332272e2cfce8dea4cfce1ee6dd1b2ee135, published 2023-05-19), `commander@9.5.0` (bc08d1eb5cedf7ccb797a96199d41c7bc3e60d30). Installed with `npm install --before=2026-10-14T00:00:00Z --ignore-scripts --save-exact`. Toolchain trial: generated `pnpm-lock.yaml` sha256 `b5d5a9abc17375e43747a2f873aa4c864be17a461350cbdc75d985774a43f47e`, now kept in the gitignored `out/toolchain-locks/` (it was generated into `inputs/toolchain-ws/` during the run and moved by the recovery worker because a base64 integrity string tripped the confidentiality sweep; §10); its 67 packages with versions, platforms and sha512 digests in hex are in `L1_artifacts/toolchain-lock-packages.csv` ( direct `vitest@5.0.4` shasum bffa8d58f1d5cbeadc66d92a111a64603f2b44a6, published 2026-10-12; `turbo@2.11.8` shasum 18455bd73c47984955587271330185725824e0d0, published 2026-10-13; platform binary `@turbo/darwin-arm64@2.11.8` shasum 7bae024979b244084fd2fbac7728752985cc173e; transitive set includes `vite@8.3.4`, `rolldown@1.2.14`, `lightningcss@1.33.0`, `chai@6.3.0`), resolved by pnpm under `minimumReleaseAge: 10080`; 33 of the 67 entries are platform-specific native packages (`os`/`cpu`-restricted) (`@rolldown/binding-*`, `lightningcss-*`, `@turbo/*`, `fsevents`); generated `bun.lock` sha256 `83c39fd39e09f98aaab86907af161ce9df51a5d88542ad9c797189a99fb8ce2d` (workspace packages only, no registry packages; also moved to `out/toolchain-locks/`). Rust helper: `inputs/helper-rs/Cargo.lock` sha256 `56a1b93c38970b002bf1ffb64c0b2cfb9d3733f372d57e3dfd1f70936150de97` (no dependencies). Go helper: standard library only. |
| Remote services | none (npm registry and GitHub release downloads only, for archives and packages) |
| Credentials used | none (`.env` not loaded; no credential names apply) |
| Network conditions | home broadband; no VPN or proxy configured by L1; network used only for downloads and the two online package resolutions |
| Host load | `uptime` load averages (1/5/15 min) recorded around each section: start-up 7.70/26.33/76.63 → 6.67/25.19/75.34; SQLite → 9.42/24.43/73.62; spawn → 8.91/24.07/73.20; packaging 6.96/12.35/51.73 → 6.29/11.75/50.37; helper → 6.91/11.79/50.16; toolchain 4.16/9.97/46.44 → 3.78/9.41/45.18. The host was running the operator's applications and was recovering from earlier heavy load (15-minute average above 45 throughout). |

## 3. Budget pre-flight

n/a (local only, $0). No paid calls, no accounts, no credentials.

## 4. Commands

```sh
# from the repo root; runtimes come from the verified archives under ~/heniochos-audits/_tools/L1 (override with L1_TOOLS)
cd spikes/L1-runtime-toolchain && npm ci --ignore-scripts && cd -
node spikes/L1-runtime-toolchain/run.mjs --reps 20 --sqlite-reps 5          # env, startup, sqlite, spawn, pty, package, helper
node spikes/L1-runtime-toolchain/run.mjs --only toolchain --reps 20          # toolchain trial (N = max(5, reps/4) = 5)
```

What `run.mjs` executes per section (every child under a `spawnSync` timeout: 60 s default, 30 s for PTY probes, 120–180 s for spawn and SQLite benches, 300–600 s for builds and installs; environment allow-list `PATH=/usr/bin:/bin:/usr/sbin:/sbin`, `HOME`, `TMPDIR`, `LANG=C`, `NO_COLOR=1`, `DO_NOT_TRACK=1`, `DENO_NO_UPDATE_CHECK=1`, `DENO_NO_PROMPT=1`, plus per-section cache variables):
- **startup**: `<runtime> inputs/hello.mjs` (warm), the same script copied with a random trailing comment to a fresh directory with fresh `DENO_DIR` / `BUN_RUNTIME_TRANSPILER_CACHE_PATH` per run (cold-cache), `inputs/hello.ts` (warm, TypeScript), `inputs/imports.mjs` (warm, imports `node:fs`, `node:crypto`, `node:child_process` and the runtime's SQLite and runs one in-memory query); Deno runs `deno run [--allow-read --allow-write] <file>`. Knob: `NODE_COMPILE_CACHE` on Node 26 for `imports.mjs`. 3 warm-ups per condition discarded, then 20 rounds, round-robin over all conditions.
- **sqlite**: `<runtime> inputs/sqlite-bench.mjs --binding node|bun --dir <fresh dir> --sync NORMAL|FULL` (2,000 single-row autocommit inserts; 50,000 rows in 100 transactions of 500; replay of 10 runs by `run_id ORDER BY seq`; 5,000 random point lookups by `seq`; one `GROUP BY kind` projection; WAL journal). Availability probe per arm first. 1 warm-up rep discarded, then 5 reps per arm and `synchronous` value, round-robin.
- **spawn**: `<runtime> inputs/spawn-bench.mjs --k 100 --api node-async|node-sync|bun|deno` (100 sequential spawns of `/usr/bin/true` timed in-process; Deno with `--allow-run --allow-env`). 1 warm-up rep discarded, 5 reps per arm.
- **pty**: `<runtime> inputs/pty-probe.mjs --method node-pty|script|bun-terminal` (child runs `[ -t 0 ] && [ -t 1 ]` and `stty size`; Deno with `-A`). First with `node-pty`'s prebuilt `spawn-helper` at the mode `npm install --ignore-scripts` left (0644), then with `chmod 755` (restored afterwards). 1 warm-up discarded, 5 reps per arm.
- **package**: Node 26 `node --build-sea <cfg>` + `codesign --sign - --force` (with and without `useCodeCache`); Node 24 `node --experimental-sea-config <cfg>`, copy of the `node` binary, `codesign --remove-signature`, `postject <bin> NODE_SEA_BLOB <blob> --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2 --macho-segment-name NODE_SEA`, `codesign --sign -`; Bun `bun build --compile [--bytecode] inputs/cli.cjs --outfile <bin>`; Deno `DENORT_BIN=<verified denort> deno compile --output <bin> inputs/cli.cjs`. Then `codesign --verify`, a correctness run (`--name l1` must print `"rows":100`), and start-up timing of each binary and of the plain runtimes running `cli.cjs`: 3 warm-ups discarded, 20 rounds.
- **helper**: `cargo build --release --offline` (std only, LTO, strip) and `go build -trimpath -ldflags='-s -w'` (`CGO_ENABLED=0`, `GOTOOLCHAIN=local`); then `/usr/bin/true` direct vs `helper -- /usr/bin/true` for each: 3 warm-ups discarded, 20 rounds.
- **toolchain**: copies `inputs/toolchain-ws/` to `out/ws/pnpm` and `out/ws/bun` (each with its own root manifest and without the other tool's files; since the recovery edit, each arm's generated lockfile is taken from, and on first resolution written to, `out/toolchain-locks/`), populates the stores online (`pnpm install --store-dir … --cache-dir … --ignore-scripts`; `bun install --ignore-scripts`), runs the floor check (`pnpm add -D -w turbo@2.11.10`, `bun add -d turbo@2.11.10`; expected refusal), then times: `pnpm install --offline --frozen-lockfile` and `bun install --frozen-lockfile` from a clean `node_modules`, `pnpm exec vitest run --globals` (Node 26 on PATH), `pnpm exec turbo run test --force`, `pnpm exec turbo run test` (cache hit) and `bun test`. 1 warm-up discarded, 5 reps each.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Trivial script | `spikes/L1-runtime-toolchain/inputs/hello.mjs` | 551f0f13abec3ea43223ea16a32245df2bfa9643ddb5af7373c658d3115794ce | prints `ok` |
| Trivial TS script | `inputs/hello.ts` | d43668366a0cabbb1d3f17bb7a8dfc932f114401bc45c6633e676afe827cb97c | erasable types only |
| CLI-like imports | `inputs/imports.mjs` | 16713d81a54966f4fbe1f7ab213d9ab408cde467da241d99fda6ef1db7c4fde0 | fs, crypto, child_process, SQLite |
| SQLite bench | `inputs/sqlite-bench.mjs` | 98c2688d1c8abe4de687cbdc6c3c19e58248b38654c5d6b52ef0402ee80a6a6d | ledger-shaped append table |
| Spawn bench | `inputs/spawn-bench.mjs` | dbe0812f6ba8db7a9d822412b209bcaf7b4b0820d264d8e5ce3005e52c0c46c1 | `/usr/bin/true` × 100 |
| PTY probe | `inputs/pty-probe.mjs` | 19b3f8404ce494cd0fe2dd2da88cfe34ce9a5d580d2cc0ec4c2ac9fa081b1a30 | three methods |
| Packaging CLI | `inputs/cli.cjs` | 9d55e27c9ee6f9b61482a9ebb3f8aefa8e556e44bb83fd5f52242e0b0a086d01 | CommonJS for Node 24 SEA |
| Rust helper | `inputs/helper-rs/src/main.rs`, `Cargo.toml` | 1678dd2409635f13bc4dfa8d07946f3ff6b23fa67f507c2151b965cd72fbe096, 46d6cb0f87781cfc217e8bf6ab94d3a09bd9ae3545b37c00f68e9d62242931b2 | parse `--`, exec |
| Go helper | `inputs/helper-go/main.go`, `go.mod` | 98fc0f12f79478d7b8e90a966eebc5d33a43d06d6e3b67ea5fcf8e8c2f1446b8, 3e797b3d2a0fb0c8530a759056f616f0d2eeec042538e96d1f15a86a8d947fcf | parse `--`, exec |
| Toolchain workspace | `inputs/toolchain-ws/` (root manifests `package.pnpm.json` 716d451c…f96b, `package.bun.json` 5e6eeef0…6cc6; `pnpm-workspace.yaml` eced4337…2e39 with `minimumReleaseAge: 10080`; `bunfig.toml` 1fea6959…dbc with `minimumReleaseAge = 604800`; `turbo.json` 3d609bbb…42c; packages `@ws/a`, `@ws/b`; 51 tests in two files using globals). Hand-written files only; the generated lockfiles are under `out/toolchain-locks/` (gitignored) | full digests: `bunfig.toml` 1fea6959b3f87e6063f6db1978cd5fee4a695dbc4889ea2df631f163deae6bdc, `package.bun.json` 5e6eeef0f5d583aa77106604786d8dbd23264951c43a5a6c4268314efc16cdc6, `package.pnpm.json` 716d451c57b9bda53d5d047f3802a3923b4a0f87a15a8fc45775dcf67910f96b, `pnpm-workspace.yaml` eced4337f72a40ec2b3940b9251548d6d8c0ea32e63e1acdd0878241fafc2e39, `turbo.json` 3d609bbb2543896c20cf1ea82794b31d8088b282b95dd7925c55e2662197c42c | no secrets, no proprietary material |

## 6. Raw results

Per-repetition rows (with warm-ups flagged) are in the raw JSONL files below; the tables in §7 summarise them. Outcome counts: every measured repetition passed its output check except the PTY failures listed in §7.4, which are failures (the probe ran and reported no TTY or errored), not `not-scorable`.

| Raw file (gitignored `out/`) | sha256 | Size, lines |
|---|---|---|
| `out/env.json` | (environment record; content reproduced in §2) | — |
| `out/startup-raw.jsonl` | 1f48890e42f0ad26762361c314af281642f62c187d6c1abc432169bce3854e95 | 74324 B, 483 lines (63 warm-ups + 420 measured) |
| `out/sqlite-raw.jsonl` | 29cf11456b5ecf11445416b37f8489a0cb3d083c23e8d0fe1afe269e1907e937 | 37362 B, 72 lines |
| `out/spawn-raw.jsonl` | 48a276601ab7d5f8a2a0a60158fcbc559743ece6260b5efc2b9a32a952f5f523 | 13488 B, 72 lines |
| `out/pty-raw.jsonl` | e2ee12879bd38fc6fa73795723a84519feece5d32c53d20c9cc2f66c9a891ed0 | 22003 B, 96 lines |
| `out/package-raw.jsonl` | b86b4df48fb87fc09951e6a1c7fa2fccca3aab7b12eabbbfd3943033009276e6 | 52345 B, 230 lines |
| `out/helper-raw.jsonl` | 9bf7d09b02e2b9ca8a9012bd1efe81b1e8bc4a4d946850ec0ec442dbd4d57890 | 9242 B, 69 lines |
| `out/toolchain-raw.jsonl` | 8c1115d6c405426ec813c47b93b8a5a195a747d8317c16bae53779e20c7e04f9 | 14782 B, 40 lines (includes the setup and floor-check rows) |
| `out/startup-summary.json` | e87d94dd175aef2905193a44a177da1431f83c0d0a3e2e70a6de921e85fa9f8f | — |
| `out/sqlite-summary.json` | abeefa89f78f8b19ed3bc07624d038550756168b9b49967cdeae3534fa369d8a | — |
| `out/spawn-summary.json` | dcd9e840934c629fb2cdd4fd18c789846b6c8bdb3eecd80601667ce80b7cd743 | — |
| `out/pty-summary.json` | 6eeef3adff8bf05ace52fbd213f5b3ebdf5691e19a413421f2c49309c0a64b33 | — |
| `out/package-summary.json` | 441e36f31a32db4cdc490ebbea2843a54d03403bfd844c6317bdbfef7db85e06 | — |
| `out/helper-summary.json` | 6dd7117dad354f87ce5ff5c90082edc4fa88eda3dcaf7c1a5cdf59f87565aae4 | — |
| `out/toolchain-summary.json` | 5ec20d02d23ad4a2a55ec7319c8d7d4e57b9b493820e03098f2bada77374be77 | — |

## 7. Repetitions and variance

All times in milliseconds of wall-clock per process (spawned by the harness) unless stated. Statistics: N measured, mean, median, sample sd, min, max, IQR (q1–q3), 95 % CI of the mean (t-based). Not-scorable count is 0 everywhere.

### 7.1 Start-up (N = 20 per condition, 3 warm-ups discarded per condition = 63 discarded in total)

| Condition | N | Mean | Median | Std dev | Min | Max | IQR | 95 % CI |
|---|---|---|---|---|---|---|---|---|
| node26 warm hello.mjs | 20 | 23.180 | 22.837 | 1.461 | 21.342 | 27.549 | 22.077–24.079 | 22.497–23.864 |
| node26 cold-cache hello.mjs | 20 | 22.564 | 22.395 | 1.280 | 20.847 | 25.500 | 21.561–23.173 | 21.965–23.163 |
| node26 warm hello.ts | 20 | 42.081 | 41.225 | 4.644 | 37.779 | 59.963 | 39.960–42.256 | 39.908–44.255 |
| node26 warm imports.mjs | 20 | 25.734 | 25.682 | 1.261 | 24.087 | 28.480 | 24.640–26.434 | 25.144–26.325 |
| node26 warm imports.mjs + NODE_COMPILE_CACHE | 20 | 26.879 | 25.606 | 3.596 | 24.204 | 40.507 | 24.938–27.093 | 25.196–28.562 |
| node24 warm hello.mjs | 20 | 21.771 | 21.563 | 0.964 | 20.330 | 24.126 | 21.022–22.245 | 21.320–22.222 |
| node24 cold-cache hello.mjs | 20 | 21.674 | 21.613 | 0.927 | 20.404 | 23.704 | 20.805–22.038 | 21.241–22.108 |
| node24 warm hello.ts | 20 | 38.966 | 39.395 | 2.532 | 33.571 | 43.262 | 38.049–40.784 | 37.781–40.151 |
| node24 warm imports.mjs | 20 | 25.464 | 25.357 | 0.966 | 24.353 | 27.865 | 24.630–25.950 | 25.012–25.916 |
| node25host warm hello.mjs | 20 | 48.053 | 46.710 | 5.536 | 44.352 | 70.123 | 45.842–47.359 | 45.462–50.644 |
| node25host cold-cache hello.mjs | 20 | 46.172 | 45.843 | 1.428 | 44.269 | 50.010 | 45.321–46.534 | 45.504–46.840 |
| node25host warm hello.ts | 20 | 74.215 | 73.809 | 5.404 | 66.871 | 85.731 | 70.004–76.974 | 71.686–76.745 |
| node25host warm imports.mjs | 20 | 54.693 | 54.248 | 2.237 | 51.942 | 62.088 | 53.228–55.425 | 53.646–55.740 |
| bun warm hello.mjs | 20 | 6.168 | 4.947 | 3.159 | 4.604 | 15.653 | 4.888–5.311 | 4.690–7.647 |
| bun cold-cache hello.mjs | 20 | 4.441 | 4.253 | 0.428 | 3.965 | 5.499 | 4.177–4.604 | 4.241–4.641 |
| bun warm hello.ts | 20 | 4.455 | 4.357 | 0.290 | 4.080 | 5.017 | 4.216–4.721 | 4.320–4.591 |
| bun warm imports.mjs | 20 | 9.567 | 9.398 | 0.557 | 8.931 | 11.265 | 9.153–9.947 | 9.306–9.828 |
| deno warm hello.mjs | 20 | 8.195 | 7.639 | 1.182 | 7.353 | 11.606 | 7.497–8.510 | 7.642–8.748 |
| deno cold-cache hello.mjs | 20 | 9.817 | 9.111 | 3.172 | 8.217 | 22.692 | 8.496–9.602 | 8.332–11.302 |
| deno warm hello.ts | 20 | 8.000 | 7.716 | 1.705 | 6.983 | 15.069 | 7.378–7.895 | 7.202–8.798 |
| deno warm imports.mjs | 20 | 19.477 | 19.305 | 1.113 | 18.303 | 22.608 | 18.530–20.140 | 18.956–19.998 |

stderr of one extra run per condition: empty everywhere except `node25host warm imports.mjs` (`ExperimentalWarning: SQLite is an experimental feature`); Node v24.22.0 and v26.12.0 print no warning for `node:sqlite` or for type stripping.

### 7.2 SQLite (N = 5 per arm and `synchronous` value, 1 warm-up rep discarded per arm and value = 12 discarded)

Availability: `node:sqlite` works without flags on Node 26 (SQLite 3.54.0), Node 24 (3.53.4) and Node 25 host (3.53.4, with an ExperimentalWarning); Bun's `bun:sqlite` and `node:sqlite` both work and both report the macOS system SQLite 3.43.2; Deno's `node:sqlite` works (3.53.2) with `--allow-read --allow-write`.

Cells: median (min–max, sd).

| Arm | synchronous | N | single-commit rows/s | batched rows/s | replay rows/s | lookups/s | projection ms |
|---|---|---|---|---|---|---|---|
| node26/node:sqlite | NORMAL | 5 | 67263 (61679–71430, sd 4402) | 431699 (374573–445573, sd 28893) | 1084203 (650688–1164656, sd 210413) | 512586 (438580–542397, sd 42563) | 13.653 (13.263–14.964, sd 0.652) |
| node24/node:sqlite | NORMAL | 5 | 69184 (65072–71585, sd 2578) | 456010 (437287–472102, sd 14452) | 1126976 (998338–1211379, sd 80954) | 497055 (467164–538515, sd 32119) | 14.056 (13.205–15.131, sd 0.779) |
| node25host/node:sqlite | NORMAL | 5 | 67948 (59018–69740, sd 4292) | 379949 (305481–403418, sd 39184) | 1066191 (628201–1095116, sd 197813) | 477350 (372457–498480, sd 51724) | 15.822 (14.147–24.696, sd 4.368) |
| bun/bun:sqlite | NORMAL | 5 | 32006 (31513–33228, sd 834) | 350440 (323597–358099, sd 13192) | 1318529 (1039387–1387226, sd 151712) | 305930 (152269–334751, sd 72397) | 13.224 (11.832–19.551, sd 3.030) |
| bun/node:sqlite | NORMAL | 5 | 32359 (31165–37620, sd 2529) | 352511 (345412–366120, sd 7819) | 1294258 (1164293–1333070, sd 69555) | 301881 (201099–313707, sd 47258) | 12.235 (11.899–12.806, sd 0.390) |
| deno/node:sqlite | NORMAL | 5 | 63744 (60260–66812, sd 2443) | 352657 (323494–361303, sd 15136) | 957925 (724179–990661, sd 113865) | 366598 (198451–447562, sd 98474) | 20.647 (19.024–26.439, sd 2.963) |
| node26/node:sqlite | FULL | 5 | 23858 (22534–24463, sd 788) | 412979 (406359–417719, sd 4517) | 1032241 (703067–1122802, sd 163835) | 460361 (307613–477964, sd 70999) | 15.047 (13.964–20.939, sd 3.002) |
| node24/node:sqlite | FULL | 5 | 24303 (21978–25766, sd 1415) | 431597 (418155–434701, sd 7022) | 999747 (768226–1109465, sd 158316) | 485282 (400948–511308, sd 48480) | 14.162 (13.700–15.059, sd 0.635) |
| node25host/node:sqlite | FULL | 5 | 21131 (16763–24979, sd 3221) | 370001 (258187–372848, sd 50197) | 871305 (755252–989484, sd 91962) | 435812 (411914–464297, sd 18952) | 14.861 (14.779–15.504, sd 0.345) |
| bun/bun:sqlite | FULL | 5 | 11932 (11430–12294, sd 365) | 272048 (249553–280735, sd 11858) | 1173334 (971141–1209159, sd 107120) | 281494 (163992–306066, sd 57372) | 13.738 (12.953–13.863, sd 0.455) |
| bun/node:sqlite | FULL | 5 | 11904 (10706–12408, sd 632) | 275782 (258101–280414, sd 10756) | 1023098 (969390–1192960, sd 103950) | 280650 (271553–289060, sd 6491) | 13.099 (12.513–13.661, sd 0.440) |
| deno/node:sqlite | FULL | 5 | 23340 (20825–24205, sd 1371) | 330019 (273741–337423, sd 26031) | 884096 (722665–928490, sd 79834) | 370357 (167524–395849, sd 96193) | 20.251 (19.311–24.678, sd 2.195) |

### 7.3 Child-process spawn (`/usr/bin/true`; 100 spawns per rep; N = 5 reps, 1 warm-up rep discarded per arm = 12 discarded)

Cells: per-rep median latency, then median across reps (min–max, sd); per-rep p95, median across reps (min–max).

| Arm | N reps | Failures | per-rep median ms | per-rep p95 ms |
|---|---|---|---|---|
| node26/node-async | 5 | 0 | 0.524 (0.517–0.583, sd 0.028) | 0.632 (0.610–0.773) |
| node26/node-sync | 5 | 0 | 0.526 (0.520–0.582, sd 0.025) | 0.630 (0.607–0.777) |
| node24/node-async | 5 | 0 | 0.533 (0.514–0.566, sd 0.021) | 0.642 (0.608–2.150) |
| node24/node-sync | 5 | 0 | 0.536 (0.521–0.561, sd 0.015) | 0.633 (0.602–0.831) |
| node25host/node-async | 5 | 0 | 0.525 (0.523–0.553, sd 0.013) | 0.688 (0.621–0.734) |
| node25host/node-sync | 5 | 0 | 0.526 (0.522–0.560, sd 0.016) | 0.649 (0.619–0.925) |
| bun/node-async | 5 | 0 | 0.518 (0.509–0.655, sd 0.062) | 0.628 (0.604–1.661) |
| bun/node-sync | 5 | 0 | 0.521 (0.507–0.540, sd 0.014) | 0.620 (0.568–1.128) |
| bun/Bun.spawn | 5 | 0 | 0.502 (0.496–0.515, sd 0.007) | 0.598 (0.567–0.640) |
| deno/node-async | 5 | 0 | 0.535 (0.518–0.580, sd 0.023) | 0.667 (0.628–0.715) |
| deno/node-sync | 5 | 0 | 0.539 (0.524–0.634, sd 0.046) | 0.708 (0.633–0.812) |
| deno/Deno.Command | 5 | 0 | 0.531 (0.519–0.578, sd 0.024) | 0.633 (0.625–0.856) |

### 7.4 PTY (N = 5 per arm, 1 warm-up discarded per arm = 16 discarded; time = in-process ms from spawn to child exit)

| Arm | Condition | OK reps | Failures | Child saw TTY | Size seen | Median ms (min–max) | Error |
|---|---|---|---|---|---|---|---|
| node26 / node-pty 1.1.0 | spawn-helper 0644 as installed | 0 | 5 | — | — | — | `posix_spawnp failed.` |
| node24 / node-pty | spawn-helper 0644 | 0 | 5 | — | — | — | `posix_spawnp failed.` |
| node25host / node-pty | spawn-helper 0644 | 0 | 5 | — | — | — | `posix_spawnp failed.` |
| bun / node-pty | spawn-helper 0644 | 0 | 5 | — | — | — | `posix_spawnp failed.` |
| deno / node-pty | spawn-helper 0644 | 0 | 5 | — | — | — | `posix_spawnp failed.` (the addon itself loaded) |
| node26 / node-pty | spawn-helper chmod 755 | 5 | 0 | yes | 30 100 | 29.061 (28.087–29.779) | |
| node24 / node-pty | spawn-helper chmod 755 | 5 | 0 | yes | 30 100 | 29.410 (29.257–30.201) | |
| node25host / node-pty | spawn-helper chmod 755 | 5 | 0 | yes | 30 100 | 30.456 (29.765–30.713) | |
| bun / node-pty | spawn-helper chmod 755 | 0 | 5 | — | — | — | warm-up exited 0 but the probe captured no child output (TTY `unknown`, no size); every measured rep hung until the 30 s timeout |
| deno / node-pty | spawn-helper chmod 755 | 0 | 5 | — | — | — | `TTY initialization failed: uv_tty_init returned UNKNOWN`, then hung until the 30 s timeout |
| bun / `Bun.spawn({ terminal })` | built in | 5 | 0 | yes | 30 100 | 36.431 (36.035–40.382) | |
| node26 / `/usr/bin/script -q /dev/null` | no native addon | 5 | 0 | yes | 0 0 (no window size) | 6.238 (5.784–6.306) | |
| node24 / script | | 5 | 0 | yes | 0 0 | 6.387 (6.122–6.787) | |
| node25host / script | | 5 | 0 | yes | 0 0 | 6.649 (6.020–6.901) | |
| bun / script | | 5 | 0 | yes | 0 0 | 5.502 (5.105–5.658) | |
| deno / script | | 5 | 0 | yes | 0 0 | 7.836 (7.697–8.378) | |

### 7.5 Single-binary packaging (builds once each; start-up N = 20, 3 warm-ups discarded per condition = 30 discarded)

| Build | Works (`"rows":100`) | Size bytes (MiB) | Build ms | `codesign --verify` | SQLite inside |
|---|---|---|---|---|---|
| Node 26 `--build-sea` + ad-hoc sign | yes | 146543952 (139.8) | 3054 (build-sea 2732, codesign 322) | valid | 3.54.0 |
| Node 26 `--build-sea`, `useCodeCache: true` | yes | 146543968 (139.8) | 2634 | valid | 3.54.0 |
| Node 24 blob + postject + ad-hoc sign | yes | 122279120 (116.6) | 4844 (postject 4594) | valid | 3.53.4 |
| Bun `build --compile` | yes | 70862450 (67.6) | 153 | valid | 3.43.2 (system) |
| Bun `build --compile --bytecode` | yes | 71605490 (68.3) | 162 | valid | 3.43.2 (system) |
| Deno `compile` (verified `denort`) | yes | 135493522 (129.2) | 886 | valid | 3.53.2 |

| Condition | N | Mean | Median | Std dev | Min | Max | IQR | 95 % CI |
|---|---|---|---|---|---|---|---|---|
| node26-sea binary | 20 | 26.127 | 25.984 | 0.795 | 24.929 | 27.438 | 25.779–26.598 | 25.755–26.499 |
| node26-sea-codecache binary | 20 | 25.915 | 25.898 | 0.790 | 24.592 | 27.428 | 25.389–26.557 | 25.545–26.284 |
| node24-sea-postject binary | 20 | 25.468 | 25.108 | 1.371 | 23.894 | 28.761 | 24.571–25.656 | 24.826–26.110 |
| bun-compile binary | 20 | 10.216 | 10.088 | 0.789 | 9.545 | 13.405 | 9.910–10.237 | 9.847–10.585 |
| bun-compile-bytecode binary | 20 | 7.685 | 7.617 | 0.337 | 7.141 | 8.200 | 7.400–7.974 | 7.527–7.843 |
| deno-compile binary | 20 | 20.709 | 20.584 | 0.530 | 20.018 | 22.360 | 20.373–21.009 | 20.461–20.957 |
| node26 plain cli.cjs | 20 | 26.410 | 26.232 | 1.187 | 24.715 | 28.556 | 25.400–27.143 | 25.854–26.965 |
| node24 plain cli.cjs | 20 | 25.576 | 25.609 | 0.877 | 24.363 | 27.554 | 24.892–25.913 | 25.165–25.986 |
| bun plain cli.cjs | 20 | 9.294 | 9.303 | 0.332 | 8.658 | 9.919 | 9.057–9.558 | 9.139–9.450 |
| deno plain cli.cjs | 20 | 19.014 | 18.851 | 0.905 | 18.242 | 22.413 | 18.417–19.180 | 18.590–19.437 |

### 7.6 Native-helper exec boundary (N = 20, 3 warm-ups discarded per condition = 9 discarded)

Helper builds: Rust (std only, release, LTO, stripped) 319712 bytes; Go (std only, `-s -w`, `CGO_ENABLED=0`) 1674402 bytes.

| Condition | N | Mean | Median | Std dev | Min | Max | IQR | 95 % CI |
|---|---|---|---|---|---|---|---|---|
| direct `/usr/bin/true` | 20 | 0.551 | 0.529 | 0.054 | 0.507 | 0.720 | 0.517–0.563 | 0.525–0.576 |
| via Rust helper | 20 | 1.348 | 1.297 | 0.119 | 1.225 | 1.692 | 1.269–1.408 | 1.293–1.404 |
| via Go helper | 20 | 1.757 | 1.736 | 0.124 | 1.635 | 2.095 | 1.671–1.812 | 1.699–1.815 |

### 7.7 Toolchain trial (N = 5 per condition, 1 warm-up discarded per condition = 6 discarded)

Setup (single runs): `pnpm install` populating the store 3227 ms ("+ turbo 2.11.8 (2.11.10 is available) + vitest 5.0.4 (5.0.5 is available)"); `bun install` 24 ms (workspace links only). Floor check: `pnpm add -D -w turbo@2.11.10` exit 1 (pnpm names `minimumReleaseAgeExclude` as the override); `bun add -d turbo@2.11.10` exit 1 (`blocked by minimum-release-age: 604800 seconds`).

| Condition | N | Mean | Median | Std dev | Min | Max | IQR | 95 % CI |
|---|---|---|---|---|---|---|---|---|
| pnpm install --offline --frozen-lockfile (clean node_modules) | 5 | 245.969 | 246.108 | 2.414 | 243.525 | 248.622 | 243.535–248.054 | 242.972–248.965 |
| bun install --frozen-lockfile (clean node_modules) | 5 | 5.179 | 5.263 | 0.280 | 4.875 | 5.557 | 4.929–5.270 | 4.831–5.526 |
| vitest run --globals (pnpm exec, Node 26) | 5 | 882.709 | 880.932 | 28.821 | 848.405 | 925.918 | 867.961–890.331 | 846.929–918.489 |
| turbo run test --force (Vitest per package) | 5 | 1421.944 | 1419.245 | 24.429 | 1400.328 | 1460.299 | 1401.829–1428.019 | 1391.616–1452.272 |
| turbo run test (cache hit) | 5 | 165.518 | 160.472 | 10.608 | 157.253 | 181.974 | 157.599–170.294 | 152.349–178.687 |
| bun test (same 51 tests) | 5 | 6.447 | 6.398 | 0.166 | 6.279 | 6.650 | 6.315–6.591 | 6.241–6.652 |

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| Runtime cache state (fresh script path and content, fresh `DENO_DIR` / Bun transpiler cache) for a trivial script | warm vs cold-cache | **no** for Node 26, Node 24, Node 25 and Bun (medians within 0.7 ms, CIs overlap): *inert* at this script size. **yes, small** for Deno (+1.5 ms median, 7.6 → 9.1) | §7.1 |
| `NODE_COMPILE_CACHE` (Node 26, `imports.mjs`) | unset vs set | **no** (median 25.68 vs 25.61): *inert* for this script | §7.1 |
| `.ts` instead of `.mjs` (type stripping) | hello.mjs vs hello.ts | **yes** on Node: +18.4 ms median on Node 26 (22.8 → 41.2), +17.8 ms on Node 24; **no** on Bun (4.9 → 4.4) and Deno (7.6 → 7.7) | §7.1 |
| SQLite `synchronous` in WAL mode | NORMAL vs FULL | **yes** for single-row commits (about 2.8× slower under FULL on every runtime); small for batched writes (−4 % to −22 %); none for reads | §7.2 |
| SQLite binding inside Bun | `bun:sqlite` vs `node:sqlite` | **no** (same system library; write-path medians within 2 %; read-path medians up to 13 % apart — FULL replay, NORMAL projection — with overlapping min–max ranges) | §7.2 |
| Spawn API within a runtime | `node:child_process` async vs sync vs `Bun.spawn` vs `Deno.Command` | **no** at the 0.1 ms level (all medians 0.50–0.54 ms) | §7.3 |
| Runtime, for spawn latency | five runtimes | **no** (0.50–0.54 ms; the cost is the OS's `posix_spawn` + exec of `/usr/bin/true`) | §7.3 |
| node-pty `spawn-helper` mode | 0644 (as installed with `--ignore-scripts`) vs 0755 | **yes**: 0/5 → 5/5 on Node; no change on Bun or Deno (fail either way) | §7.4 |
| Node SEA `useCodeCache` | false vs true | **no** (median 25.98 vs 25.90): *inert* for this CLI | §7.5 |
| Bun `--bytecode` | off vs on | **yes**: −2.5 ms median (10.09 → 7.62), +0.7 MiB | §7.5 |

## 9. Cost per paid batch

| Batch | Provider / model | Calls | Input tok | Cached-read tok | Output tok | Provider-reported cost | Computed cost | measure_kind | Pricing source + retrieved |
|---|---|---|---|---|---|---|---|---|---|
| none | n/a (local only) | 0 | 0 | 0 | 0 | n/a | n/a | actual: 0 (local) | n/a |

Spike cost: `0 (local)`. No paid batch exists, so no inference cost row is attributable to the spike; the session's own model inference is not measured (resource-log row in the note).

## 10. Limitations and threats to validity

- **One host, one OS.** macOS 14.4 on an M3 Pro only. Linux and Windows numbers are not measured; every Linux and Windows statement in the note is from official docs. macOS-specific effects matter: Bun links the system SQLite on macOS (3.43.2), which explains its lower commit throughput here and will not hold on Linux, where Bun bundles its own SQLite per its docs (not measured).
- **Host load.** The operator's applications were running and the 15-minute load average stayed above 45 (1-minute 3.8–9.4). Round-robin ordering spreads drift across conditions, but absolute numbers are likely pessimistic and tails (max, p95) are inflated; comparisons within a section are more reliable than absolute values.
- **"Cold" is cache-cold, not OS-cold.** The OS page cache cannot be dropped without `sudo` (`purge`), so the cold-cache condition removes runtime-level caches only. First launch after download (Gatekeeper and code-signature assessment) was not timed.
- **Small workloads.** A trivial script, a 100-row in-memory CLI, a 52,000-row SQLite table and 51 unit tests. Large module graphs, long-running servers, memory, GC and throughput under concurrency were not measured. Bun's start-up advantage may shrink or grow for real dependency graphs.
- **SQLite durability semantics.** WAL with `synchronous` NORMAL/FULL as the runtime's library is built; macOS `fsync` without `F_FULLFSYNC` (`PRAGMA fullfsync` not set) does not flush the drive cache, so FULL here is not power-loss-proof. Bun's `db_bytes` reads 4096 because Apple's SQLite keeps a persistent WAL (documented by Bun), so file sizes are not comparable.
- **Toolchain trial is not apples to apples.** The pnpm arm installs Vitest, Vite, Rolldown and Turborepo (67 lockfile entries); the Bun arm installs nothing from the registry. The numbers measure "what each toolchain needs", not package-manager speed on the same tree. Vitest's ~0.9 s is dominated by its start-up, not by the 51 tests.
- **PTY.** `node-pty` failures under Bun and Deno are recorded as observed with this version (1.1.0) and probe; neither runtime's issue tracker was searched. Windows ConPTY paths were not exercised. **Cause of the 0644 mode (recovery check, 2026-10-22T02:10:33Z):** the published tarball itself stores `prebuilds/darwin-arm64/spawn-helper` and `prebuilds/darwin-x64/spawn-helper` as `-rw-r--r--` (`tar -tvzf` of `https://registry.npmjs.org/node-pty/-/node-pty-1.1.0.tgz`, sha1 `161936d45a47751c2e3b694c365e73017417a887` = `dist.shasum`), and neither of its install scripts (`scripts/prebuild.js`, which only checks that the prebuild directory exists, and `scripts/post-install.js`, which cleans `build/Release`) changes the mode. So "as installed with `--ignore-scripts`" in §4 and §7.4 describes the install used, not the cause: by reading the scripts, a scripted install on macOS would leave the same mode (inferred, not run). There are no Linux prebuilds in the tarball (darwin and win32 only), so on Linux `node-pty` needs its install script and a native build (`node-gyp rebuild`); not run.
- **Packaging.** Binaries were ad-hoc signed only; notarization, Developer ID signing and Windows `signtool` were not tested. Cross-compilation was not tested.
- **Edits after the main run.** `run.mjs` was edited after the main run in the toolchain section only (per-arm root manifests, cross-arm file removal, cache dir, floor check, `--globals`); the first toolchain run was discarded because Bun had migrated the pnpm lockfile it found in its copy. The other sections' code is unchanged, so the final `run.mjs` reproduces every table here.
- **Host Node v25.2.1** is a Homebrew build (dynamically linked against Homebrew libraries), not an official archive, and its line is end-of-life; its slower start-up (≈ 47 ms vs ≈ 22 ms) reflects that build, not the v25 line in general.
- **Recovery verification and corrections (2026-10-22, L1 recovery worker).** The first worker stopped after the runs and before the note. A fresh-context recovery worker recomputed every table in §7 from the raw JSONL independently of `run.mjs`'s summaries (`docs/planning/work/L1/verify-sheet.mjs`: same quantile and t-interval definitions; 81 rows and cells checked; 0 mismatches in N, mean, median, sd, min, max, IQR, CI, SQLite versions, build sizes, warm-up and failure counts) and confirmed the raw-file sha256 values and line counts in §6. Corrections made: (1) two truncated summary-file digests in §6 were wrong (`startup-summary.json` and `pty-summary.json`); §6 now gives all seven in full; (2) the §7.4 wording for Bun with `node-pty` at mode 0755 was sharpened to what the raw warm-up row shows (exit 0, no child output captured); (3) §2 now records why the host Node's two SQLite version strings differ; (4) the PTY bullet above now records that the `spawn-helper` mode comes from the published tarball, not from `--ignore-scripts`; (5) the §8 binding-knob row said "medians within 2 %", which holds for the write paths only; it now gives the read-path spread. No measured value changed.
- **Lockfile relocation after the run.** The toolchain trial's generated `pnpm-lock.yaml` and `bun.lock` had been written into `inputs/toolchain-ws/`; a base64 `integrity` string in `pnpm-lock.yaml` coincidentally matched the repository's confidentiality sweep. The recovery worker moved both files unchanged (same sha256) to the gitignored `out/toolchain-locks/` and edited `run.mjs` so the trial reads and writes generated lockfiles there (filter in the workspace copy, lockfile seeding per arm, digests in the summary). The measured tree is recorded in hex in `L1_artifacts/toolchain-lock-packages.csv`. The edited script was checked with `node --check` and by one scratch execution of the toolchain leg in a throwaway copy under `~/heniochos-audits/_tools/L1/` (2026-10-22T02:01:45Z–02:02:06Z, frozen lockfiles from `out/toolchain-locks/`, both lockfile digests unchanged, both floor checks refused `turbo@2.11.10` again; output discarded, log kept at `docs/planning/work/L1/scratch-toolchain-check.log`). Its timings are not used in any table. A reproduction from a fresh checkout re-resolves the trial's tree, so it may pick newer versions that have cleared the 7-day floor; compare against the CSV.
- **Spike README.** The spike tree had no `README.md` when the first worker stopped; the recovery worker added one from the A2 template.

## 11. Result and scope

- **Shows (performance, `engineered`, this host):** Bun starts a trivial script in ≈ 5 ms, Deno in ≈ 8 ms, Node 24/26 in ≈ 22–23 ms; with TypeScript, Node adds ≈ 18 ms for type stripping while Bun and Deno add nothing measurable. Node's bundled SQLite gives the highest single-commit and point-lookup throughput (≈ 67–69 k commits/s NORMAL, ≈ 24 k FULL); Bun on macOS is about half that because it uses the system SQLite; Deno sits close to Node on commits. Spawn latency is runtime-independent (≈ 0.5 ms). PTY: only `Bun.spawn({ terminal })` works out of the box; `node-pty` 1.1.0 works on Node only after fixing its prebuilt helper's mode and fails under Bun and Deno. Every packager produced a working signed binary embedding SQLite: Bun 68 MiB / 10 ms (7.6 ms with bytecode), Deno 129 MiB / 21 ms, Node SEA 117–140 MiB / 25–26 ms (start-up equal to plain Node). An exec-boundary helper costs ≈ 0.8 ms (Rust) or ≈ 1.2 ms (Go) per spawn. Both pnpm and Bun enforce a 7-day release-age floor across the tree.
- **Does not show:** Linux or Windows behaviour; behaviour at realistic application size; memory; long-run stability; ecosystem compatibility beyond the packages exercised.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | run before return; result in the note's closing checks |
| `bash docs/planning/tools/confidentiality-sweep.sh` | first flagged one coincidental match inside a base64 `integrity` string of the generated `pnpm-lock.yaml` under `inputs/`; clean after the lockfiles moved to `out/toolchain-locks/` (2026-10-22T02:03Z). `package-lock.json` (4 sha512 `integrity` entries) and every hand-written spike file were checked against the term list (file names only) and do not match. |
| Raw captures redacted (Authorization, x-api-key, api-key, cookie headers; env dumps) | n/a (no HTTP captures; children get an allow-listed environment; `env.json` records versions and hashes, not environment variables) |
| Spike tree imports nothing from outside `spikes/L1-runtime-toolchain/` except declared deps | yes (runtimes are executed from `~/heniochos-audits/_tools/L1/`, not imported) |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
L1,other_usd,0,USD,actual,"L1 spike runtime-toolchain: local only (macOS host); official runtime archives, npm packages and host toolchains; no paid calls or services; cost 0 local",2026-10-21T22:19:27Z
```

The unit's `elapsed_minutes` and `inference_usd` rows are in the note's *Proposed register entries*.
