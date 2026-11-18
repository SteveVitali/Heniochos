# L1 — TS runtime and toolchain spike

**Stream:** L · **Kind:** research
**Researched:** 2026-10-21 (spike runs, doc reads) and 2026-10-22 (recovery: sheet verification, sweep fix, writing)
**Author:** L1 worker (fresh context, `synthesize-spec mode=run`), which ran the spike and stopped on a platform usage-quota error before writing; completed by an L1 recovery worker (fresh context, same mode)
**Ledger rows covered:** L1
**Allocated REQ range:** REQ-PLAT-100 … REQ-PLAT-199
**Pins:**
- `nodejs/node` — A2 PIN-066 (`version-pin`, release tag `v26.12.0`; manifest row records main HEAD `678c5551b2614d0a5c6cedce5cd9784c62502184` with the release beside it). Tag `v26.12.0` resolves to commit `26e72d85a611e222e3f06025de8a3c496923bacd` (`gh api repos/nodejs/node/git/tags/ddb6a6be44cf79531c7f3bd61b3453eedf4ed421`, 2026-10-21T22:11:37Z). The v24 LTS line is measured at tag `v24.22.0`, commit `f14cd3aa7bf9ca8df2cc5b8bb14beb0f335b1d93` (not in the manifest; proposed as SRC-L1-002). No clone: L1 builds nothing from source and cites docs at the tag by URL.
- `oven-sh/bun` — A2 PIN-067 (`version-pin`, tag `bun-v1.4.3`; manifest HEAD `4a5e6eb04adc56e1896458a07e5e6dcfdc9f331a`). Tag `bun-v1.4.3` is commit `c6da4a4d3010e5553438c60f6bd76d981976867c` (`gh api repos/oven-sh/bun/git/ref/tags/bun-v1.4.3`, 2026-10-21T22:00:45Z), which is also the `Bun.revision` the downloaded binary reports. No clone; docs and `LICENSE.md` read at the tag through `raw.githubusercontent.com`.
- `denoland/deno` — A2 PIN-068 (`version-pin`, tag `v2.9.7`; manifest HEAD `5f2241642635008739292d5afca75217de0c469f`). Tag `v2.9.7` is commit `0c071246a412575e07423263404a5d13e7ed6aa2` (`gh api repos/denoland/deno/git/ref/tags/v2.9.7`, 2026-10-21T22:11:31Z). No clone.
- Runtime archives (official release assets, each verified against the published checksum before use; unpacked under `~/heniochos-audits/_tools/L1/`, outside the repo):
  - `node-v26.12.0-darwin-arm64.tar.gz` sha256 `2a154d4a5458930e0a2d6a1ecf64eddf5a2b3e1c13636b609c2ecb042e8c4553` (nodejs.org `SHASUMS256.txt`; published 2026-10-14, 7 days before the run).
  - `node-v24.22.0-darwin-arm64.tar.gz` sha256 `6a9724d9b50a5f22b4816cded441b5a8d9ddae546191a5e5b7efa5a5e2ee26d5` (published 2026-10-14; v24.22.1 of 2026-10-20 was inside the 7-day window and not used).
  - `bun-darwin-aarch64.zip` (bun-v1.4.3) sha256 `80afd4c069b46a6fa8f3ec520bebc750a7843e4a8d5b9583d29ad436c00a3403` (release `SHASUMS256.txt`; published 2026-10-10).
  - `deno-aarch64-apple-darwin.zip` (v2.9.7) sha256 `5cd46d6268f6f78f5d88bdc7159d20bd44cdaa4b3303474839f87ec6fe7ae25c` and `denort-aarch64-apple-darwin.zip` sha256 `b0a08debcba347f9bf2391ac0e12f99f27c7a375ad561baeccb35f01369acda4` (release `.sha256sum` files; published 2026-09-17; v2.9.8 of 2026-10-21 was inside the window).
- Host tools used as found (pre-installed, not downloaded or verified by L1): Node v25.2.1 (Homebrew build, on PATH), pnpm 10.32.1 (Homebrew), cargo/rustc 1.94.0, go 1.27.3, `/usr/bin/codesign`.
- Packages (spike only, exact pins, installed with `npm install --before=2026-10-14T00:00:00Z --ignore-scripts`, which enforces the 7-day floor on the whole tree): `node-pty@1.1.0` (`dist.shasum` 161936d45a47751c2e3b694c365e73017417a887, published 2025-12-22; the recovery worker re-downloaded the tarball and matched this sha1 at 2026-10-22T02:10:33Z), `node-addon-api@7.1.1` (1aba6693b0f255258a049d621329329322aad558), `postject@1.0.0-alpha.6` (9d022332272e2cfce8dea4cfce1ee6dd1b2ee135), `commander@9.5.0` (bc08d1eb5cedf7ccb797a96199d41c7bc3e60d30). Toolchain-trial packages: `turbo@2.11.8` (18455bd73c47984955587271330185725824e0d0), `vitest@5.0.4` (bffa8d58f1d5cbeadc66d92a111a64603f2b44a6) and 65 transitive entries, all listed with sha512 in hex in `docs/research/L1_artifacts/toolchain-lock-packages.csv` (§6).
- Web pages and docs at tags (single-point Retrieved stamps in each finding; copies under `docs/planning/work/L1/pages/`, line numbers below refer to those copies): the pages in the proposed sources rows SRC-L1-010 onward. The recovery worker re-fetched all 24 pages read from `raw.githubusercontent.com` (docs and licence files at the Node, Bun and Deno tags, and the `nodejs/Release` schedule) at 2026-10-22T02:07:04Z and found every saved copy byte-identical (sha256) to its URL.

**Confidence overall:** medium — every runtime number is a local measurement on one macOS arm64 host under the operator's normal load (N = 20 for start-up and packaged binaries, N = 5 for SQLite, spawn, PTY and the toolchain trial), independently recomputed from the raw files by the recovery worker; every platform claim beyond macOS (Windows, Linux) rests on official docs only; the toolchain comparison is a two-package trial; and the ownership verdict rests on the vendor's own announcement.

## 0. Scope and method

- **Unit.** L1 answers four questions: how the Node release lines, Bun and Deno compare on start-up, SQLite, child processes and PTY, single-binary packaging, Windows support and ecosystem compatibility; which monorepo, build and test toolchain fits; which language and process boundary a native helper should use (building on S1 §12); and what ownership and licence risk Bun carries after its reported acquisition. It ends with an ADR-ready recommendation (§9) and the Q-3 and T9 marks (§10).
- **Runtimes.** Node v26.12.0 (Current, LTS from 2026-10-28), Node v24.22.0 (LTS), the host's Node v25.2.1 (Homebrew build, kept as a reference), Bun 1.4.3 and Deno 2.9.7, all on macOS 14.4 (23E214), Apple M3 Pro, 12 cores, 36 GiB.
- **Spike.** `spikes/L1-runtime-toolchain/` (throwaway, $0, local only, no Docker). One entry point, `run.mjs`, run by the host Node, spawns every measured command under a timeout with an explicit environment allow-list and never reads `.env`. Results are in the sheet, `docs/research/L1_artifacts/spike-runtime-toolchain.md`; this note cites the sheet by section (for example "sheet §7.2"). To reproduce: the spike's `README.md`.
- **Recovery.** The first worker finished every measurement (main run 2026-10-21T22:11:09Z–22:17:52Z; toolchain run 22:19:05Z–22:19:27Z) and the sheet, then stopped. The recovery worker did not re-run any measured leg. It recomputed every table in sheet §7 from the raw JSONL with an independent script (`docs/planning/work/L1/verify-sheet.mjs`; 81 rows and cells, 0 mismatches), corrected two truncated digests and three wordings in the sheet (sheet §10), moved the toolchain trial's generated lockfiles out of the committable tree (one base64 integrity string had tripped the confidentiality sweep) and changed `run.mjs` to write them under the gitignored `out/`, validated that change with one discarded scratch run of the toolchain leg outside the repo, added the missing spike `README.md`, and wrote this note.
- **Evidence classes.** Performance and behaviour on this host are `measured-spike`. Windows support, ecosystem compatibility and anything about Linux are `official-docs` from the runtimes' own documentation at the pinned tag or on their sites, stated as such. Ownership claims are the vendor's own announcement (`vendor-claim`) checked against the licence file at the tag (`official-docs`). Recommendations are `derivation`.
- **Statistics.** Medians are quoted with N; sheet §7 gives mean, sd, min, max, IQR and a t-based 95 % CI per condition. Warm-ups were discarded and counted (63 start-up, 12 SQLite, 12 spawn, 16 PTY, 30 packaging, 9 helper, 6 toolchain). Not-scorable count is 0 everywhere; PTY failures are failures, not missing data.
- **Minutes.** Heartbeats in `docs/planning/work/L1/progress.md`; one `elapsed_minutes` resource-log row at the end counts both workers' windows.

## 1. Answers in brief

1. **Runtimes (§2–§5).** On one macOS arm64 host, Bun starts fastest (4.9 ms for a trivial script, 9.4 ms with a CLI-like import set), Deno next (7.6 / 19.3 ms), Node 24/26 last (21.6–22.8 / 25.4–25.7 ms), and Node pays about 18 ms more to run `.ts` directly (F2, F7, F12). `node:sqlite` runs unflagged on Node 24.22 and 26.12 (release candidate) and, unchanged, on Bun and Deno; Node's bundled SQLite gave the best commit and lookup throughput (67–69 k autocommits/s), while Bun on macOS uses Apple's SQLite 3.43.2 at about half that (F3, F8, F12). Spawning costs about 0.5 ms everywhere (F14). Only Bun has a built-in PTY; `node-pty` 1.1.0's macOS prebuild is broken as published and the addon fails under Bun and Deno (F4, F9, F12). All four packagers produced working signed binaries embedding SQLite: Bun 68 MiB / 10 ms, Deno 129 MiB / 21 ms, Node SEA 117–140 MiB / 25–26 ms (F5, F10, F13). Windows is supported by all three per their docs (Node x64 Tier 1), not measured (F6, F11, F13). Node v26 becomes LTS on 2026-10-28; v24 is in Maintenance until 2028-04-30 (F1).
2. **Toolchain (§6).** pnpm workspaces + Turborepo + Vitest on Node, with the 7-day floor committed in `pnpm-workspace.yaml`. Bun's loop was far faster on the trial (install 5 ms vs 246 ms; tests 6 ms vs 881 ms), but `bun test` tests Bun, not the Node runtime Heniochos ships (F15, F17). Both pnpm and Bun enforced the floor across the tree and refused `turbo@2.11.10`; neither does so by default in the versions used (F16).
3. **Native helpers (§7).** Rust, std-first, digest-pinned, invoked through an exec boundary that self-restricts and then `execve`s the target, failing closed with a typed reason; PTY allocation joins enforcement as a helper job; no N-API addon for either. A Rust exec wrapper adds about 0.8 ms and 312 KiB per command, Go about 1.2 ms and 1.6 MiB; Zig not evaluated (F18, F19).
4. **Bun ownership and licence (§8).** Bun's own post (2025-12-02) says Anthropic acquired Bun and that Bun stays MIT with the same team (vendor claim; F20). `LICENSE.md` at `bun-v1.4.3` confirms MIT for Bun's code but shows every Bun binary statically links LGPL-2 JavaScriptCore/WebKit and LGPL-2.1 tinycc, so a Bun-compiled distributable carries LGPL obligations (F21). Neither changes the recommendation; ownership adds a neutrality consideration because Anthropic's Claude Agent SDK is one of the two first-class hosted participants (F22).
5. **Recommendation (§9).** ADR-L1-1: Node LTS as the reference runtime with a portable `node:`-only core, Bun and Deno as C1 conformance targets, compiled JS + `.d.ts` packages, `node:sqlite` for the local store, pnpm + Turborepo + Vitest, Rust exec-boundary helpers, optional Node SEA for a single-file CLI. The runtime-support contract and a floor exemption for runtime security releases go to the operator (Open questions 1 and 2).
6. **Q-3 and T9 (§10).** Q-3 confirmed with revision (TypeScript on Node for every part; ADR-approved Rust helpers for enforcement and PTY; Python at interop edges per L2). T9 **weakened**, unchanged from S1 (F23).

## 2. Node.js (v26.12.0 Current, LTS from 2026-10-28; v24.22.0 LTS; host v25.2.1 as reference)

### F1 — Node v26 becomes the active LTS line on 2026-10-28 and v24 is already in Maintenance; the 7-day floor held back two security releases at the run

**Claim:** Per the Node Release schedule, v26 enters Active LTS on 2026-10-28 (maintenance 2027-10-20, end of life 2029-04-30), v24 entered Maintenance on 2026-10-20 (end of life 2028-04-30) and the host's v25 line reached end of life on 2026-06-01; from v27 every line passes an Alpha phase and becomes LTS; the newest releases at the run, v24.22.1 (2026-10-20) and v26.12.1 (2026-10-21), are flagged `security: true` and were inside the Q-6 7-day window, so the spike used v24.22.0 and v26.12.0 (both 2026-10-14).
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://raw.githubusercontent.com/nodejs/Release/main/schedule.json` (saved copy L134–L158: `v24` maintenance 2026-10-20, end 2028-04-30; `v25` end 2026-06-01; `v26` lts 2026-10-28, end 2029-04-30; `v27` alpha 2026-10-28); `https://raw.githubusercontent.com/nodejs/Release/main/README.md` (L5–L13 schedule tables, whose status column still shows 24.x as "Active LTS"; L23–L33 the new Alpha phase and "every release line is promoted to LTS" from Node 27); `https://nodejs.org/dist/index.json` (entries v26.12.1 2026-10-21 and v24.22.1 2026-10-20 with `"security": true`; v26.12.0 and v24.22.0 2026-10-14).
**Retrieved:** 2026-10-21T22:10:44Z (schedule.json), 2026-10-21T22:10:51Z (README), 2026-10-21T22:00:01Z (dist index)
**Counter-evidence:** the README says "Dates are subject to change" (L15); its status column lags the JSON dates for v24.
**Implication for the spec:** the supported-runtime contract should name LTS lines, not versions: v26 as the reference line from its LTS date, v24 as the floor until its end of life. The Q-6 floor as written (7 days for everything) delays runtime security fixes by up to a week; whether security releases of the runtime are exempt is an operator question (Open question 2).
**Outline delta:** EXTENDS OL-012 — the "single implementation language" runs on a dated runtime contract, not "Node" in general.

### F2 — Node starts a trivial script in about 22–23 ms; running `.ts` directly costs about 18 ms more, and Node's compile caches are inert at this size

**Claim:** On this host Node v26.12.0 and v24.22.0 start `hello.mjs` in a median of 22.8 and 21.6 ms (N = 20 each) and a CLI-like script that imports `node:fs`, `node:crypto`, `node:child_process` and `node:sqlite` in 25.7 and 25.4 ms; the same trivial script as `.ts` takes 41.2 and 39.4 ms, because of built-in type stripping (stable since v24.12.0/v25.2.0, erasable syntax only, `tsconfig.json` ignored); a cache-cold script path, `NODE_COMPILE_CACHE` and the SEA `useCodeCache` option change nothing measurable here; the Homebrew v25.2.1 build is about twice as slow (46.7 ms).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.1 (start-up table: node26 warm `hello.mjs` 22.837, cold-cache 22.395, `hello.ts` 41.225, `imports.mjs` 25.682, with `NODE_COMPILE_CACHE` 25.606; node24 21.563 / 21.613 / 39.395 / 25.357; node25host 46.710) and sheet §8 (knob rows); `https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/typescript.md` (saved copy L3–L30: type stripping enabled by default, stable in v25.2.0/v24.12.0, `--experimental-transform-types` removed in v26.0.0, "Stability: 2 - Stable"; L66–L90: erasable syntax only, no type checking, `tsconfig.json` ignored, needs WebAssembly).
**Retrieved:** 2026-10-21T22:11:09Z (measurement start); 2026-10-21T22:03:26Z (typescript.md)
**Counter-evidence:** the host's 15-minute load average stayed above 45 during the run (sheet §2), so absolute values are pessimistic; a real application's module graph was not measured and could change the ranking of the caches.
**Implication for the spec:** published Heniochos packages ship compiled JavaScript with `.d.ts` files and never rely on type stripping at run time (REQ-PLAT-103); per-command JavaScript wrappers (for example a hook or helper written in TS) cost about 22 ms of start-up on Node, which matters only for per-command paths.
**Outline delta:** EXTENDS OL-012 — TypeScript is the source language; JavaScript is the shipped artefact.

### F3 — `node:sqlite` works without a flag or warning on Node 24.22 and 26.12, bundles a recent SQLite, and gave the highest commit throughput measured

**Claim:** `node:sqlite` is "Stability: 1.2 - Release candidate" in both v24.22.0 and v26.12.0 docs (release candidate since v25.7.0), runs without a flag or warning on both (only the host's v25.2.1 prints an ExperimentalWarning), bundles SQLite 3.53.4 (v24) and 3.54.0 (v26), and on a ledger-shaped append table in WAL mode reached a median of 67,263–69,184 single-row autocommits/s under `synchronous=NORMAL` and 23,858–24,303/s under `FULL`, 431,699–456,010 batched rows/s and 497,055–512,586 point lookups/s (N = 5 per arm and setting).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.2 (availability line and table rows node26/node24 NORMAL and FULL); sheet §7.1 note on stderr (no warning on v24.22.0 or v26.12.0); `https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/sqlite.md` (saved copy L1–L18: added v22.5.0, unflagged in v23.4.0/v22.13.0, "SQLite is now a release candidate" in v25.7.0, "Stability: 1.2 - Release candidate."); `https://raw.githubusercontent.com/nodejs/node/v24.22.0/doc/api/sqlite.md` (L18: same stability).
**Retrieved:** 2026-10-21T22:11:23Z (SQLite section start); 2026-10-21T22:03:26Z–22:03:27Z (docs)
**Counter-evidence:** release candidate is not stable: the API can still change before Stability 2; `synchronous=FULL` on macOS without `PRAGMA fullfsync` does not flush the drive cache (sheet §10), so the FULL numbers are not a power-loss guarantee; 52,000 rows is small next to a long-lived ledger.
**Implication for the spec:** the local ledger store (R2) can use `node:sqlite` with no third-party native dependency; the ledger records the SQLite library version and durability pragmas it opened with (REQ-PLAT-102); R2 owns the ledger-scale append test (OBS-R1-001) and should re-check the API's stability at each LTS promotion (OBS-L1-003).
**Outline delta:** EXTENDS OL-012 — the systems-layer store needs no native code beyond the runtime.

### F4 — Node spawns a child in about 0.52 ms but has no built-in PTY, and `node-pty` 1.1.0's macOS prebuild does not work as published

**Claim:** 100 sequential spawns of `/usr/bin/true` take a per-spawn median of 0.524–0.536 ms on Node 24, 25 and 26 with either the async or sync API (N = 5 reps each); `node:child_process` documents no pseudo-terminal option; `node-pty@1.1.0` failed every rep on every Node version with `posix_spawnp failed.` because its published tarball stores the darwin `spawn-helper` as mode 0644 and neither install script changes it; after `chmod 755` it gave the child a TTY with the requested 30 × 100 size in 29.1–30.5 ms (5/5 on each Node); its tarball has prebuilds for darwin and win32 only, so Linux needs a native build at install time.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.3 (node26/node24/node25host async and sync rows); sheet §7.4 (node-pty rows at 0644 and at 0755) and sheet §10 (PTY bullet: `tar -tvzf` of the tarball, sha1 = `dist.shasum`, both `spawn-helper` entries `-rw-r--r--`; `scripts/prebuild.js` only checks the prebuild directory exists and `scripts/post-install.js` cleans `build/Release`); `https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/child_process.md` (searched for "pty", "pseudo" and "terminal": only controlling-terminal remarks at L120, L950 and L1752, no PTY option; the spawn option list was read by S1 at F25).
**Retrieved:** 2026-10-21T22:11:47Z (spawn), 2026-10-21T22:11:52Z (PTY); tarball check 2026-10-22T02:10:33Z
**Counter-evidence:** the macOS `script(1)` route gives a TTY with no native addon on every runtime in about 6 ms, but reports no window size (sheet §7.4) and was tried only with macOS's `script`; node-pty's behaviour with a scripted install was inferred from reading its two scripts, not run.
**Implication for the spec:** a PTY on Node needs native code either way; taking it from a third-party addon with a broken macOS prebuild and no Linux prebuild conflicts with a no-install-scripts, curated-dependency posture (Q-6). PTY allocation belongs in the Heniochos native helper (F19) or behind an optional adapter (REQ-PLAT-110).
**Outline delta:** EXTENDS OL-124 — PTY allocation joins sandbox enforcement as a place where TypeScript on Node needs native code.

### F5 — Node's single-executable path works and starts as fast as plain Node, but it is "Active development" and needs one bundled script

**Claim:** Node v26.12.0's built-in `--build-sea` (added v25.5.0) plus an ad-hoc `codesign` produced a working 146,543,952-byte (139.8 MiB) binary in about 3.1 s that embeds SQLite 3.54.0 and starts in a median of 25.98 ms (N = 20) against 26.23 ms for plain `node cli.cjs`; v24.22.0 needs the older blob + `postject` + re-sign workflow (116.6 MiB, 25.11 ms); the feature is "Stability: 1.1 - Active development", takes one bundled main script, is CI-tested on Windows, macOS arm64 and Linux except Alpine and s390x, and cannot load native addons directly from its asset VFS (itself "Early development", added v26.9.0).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.5 (build table rows Node 26 and Node 24; start-up table node26-sea 25.984, node26-sea-codecache 25.898, node24-sea-postject 25.108, node26 plain 26.232, node24 plain 25.609); `https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/single-executable-applications.md` (saved copy L1–L21: `--build-sea` added in v25.5.0, "Stability: 1.1 - Active development"; L102–L139: configuration and the cross-platform code-cache caveat; L183–L186: VFS added v26.9.0, "Stability: 1.0 - Early development"; L309: native addons cannot be loaded directly from the VFS; L683–L760: the postject workflow; L762–L774: platform support).
**Retrieved:** 2026-10-21T22:17:43Z (packaging start-up rows); 2026-10-21T22:03:26Z (SEA docs)
**Counter-evidence:** binaries were ad-hoc signed only; notarization, Developer ID and Windows `signtool` were not tested (sheet §10); a SEA embeds a full Node binary, so the Node 26 SEA was the largest artefact in this trial (139.8 MiB, against 129.2 MiB for Deno and 67.6 MiB for Bun).
**Implication for the spec:** if L5 decides Heniochos ships a single-file CLI, Node SEA from the same LTS line keeps one runtime and one SQLite build across library and binary (REQ-PLAT-111); it is a packaging option for the reference agent, not for library parts, and its stability level makes it a C1 rather than C0 commitment.
**Outline delta:** EXTENDS OL-063 — independently packaged parts ship as npm packages; a single binary is an optional extra artefact.

### F6 — Node supports Windows x64 at Tier 1, and its licence is MIT with bundled third-party notices

**Claim:** Node v26.12.0's platform list puts Windows x64 (Windows 10 / Server 2016 and later) and macOS arm64 at Tier 1 (test failures block releases), Windows arm64 and macOS x64 (until early 2028) at Tier 2, and Linux x64 and arm64 (glibc ≥ 2.28) at Tier 1; Node's `LICENSE` at the tag is MIT for Node itself followed by the licences of bundled dependencies (for example ICU, OpenSSL, V8, libuv, undici, npm), consistent with the forge reporting `NOASSERTION` for the repository.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://raw.githubusercontent.com/nodejs/node/v26.12.0/BUILDING.md` (saved copy L79–L87 tier definitions, L107 "run Node.js on supported platforms only (Tier 1 or 2)", L115–L127 platform table); `https://raw.githubusercontent.com/nodejs/node/v26.12.0/LICENSE` (L1–L22 MIT grant; dependency sections such as ICU at L371, libuv L938, OpenSSL L1505, V8 L1709); A2 manifest `docs/research/A2_artifacts/repo-pins.csv` PIN-066 (`licence_reported` NOASSERTION).
**Retrieved:** 2026-10-21T22:20:18Z (BUILDING.md), 2026-10-21T22:11:37Z (LICENSE)
**Counter-evidence:** none found in the files read; Windows behaviour of anything in this note was not measured (no Windows host).
**Implication for the spec:** Node gives Heniochos a Tier 1 Windows runtime for the orchestration layer even though Windows sandbox enforcement is a lower tier at C0 (Q-42); L3 records Node's bundled-dependency licences once for any artefact that embeds the Node binary (SEA).
**Outline delta:** CONFIRMS OL-012 — no licence obstacle to Node as the implementation runtime.

## 3. Bun (1.4.3)

### F7 — Bun starts fastest on every script tested, runs `.ts` at no measurable extra cost, and its compiled binaries start in 7.6–10 ms

**Claim:** On this host Bun 1.4.3 starts `hello.mjs` in a median of 4.95 ms (4.25 ms cache-cold), `hello.ts` in 4.36 ms and the CLI-like `imports.mjs` in 9.40 ms (N = 20 each), against 21.6–25.7 ms for Node 24/26; a `bun build --compile` binary of the packaging CLI starts in 10.09 ms and 7.62 ms with `--bytecode` (N = 20), against 25.1–26.0 ms for Node SEA and 20.58 ms for `deno compile`.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.1 (bun rows: warm 4.947, cold-cache 4.253, `hello.ts` 4.357, `imports.mjs` 9.398); sheet §7.5 start-up table (bun-compile 10.088, bun-compile-bytecode 7.617, bun plain `cli.cjs` 9.303) and sheet §8 (`--bytecode` knob: −2.5 ms, +0.7 MiB).
**Retrieved:** 2026-10-21T22:11:09Z (start-up), 2026-10-21T22:17:43Z (packaging)
**Counter-evidence:** Bun's warm `hello.mjs` row has the widest spread of the Bun rows (sd 3.16 ms, max 15.65 ms) under host load; the advantage was measured on tiny scripts and may shrink or grow on a real module graph (sheet §10).
**Implication for the spec:** Bun's start-up lead (about 17 ms per process) matters only on per-process paths (CLI launch, per-command wrappers); it does not dominate an agent turn that waits on a model for seconds. It is a reason to keep core parts runnable on Bun (REQ-PLAT-104), not a reason to make Bun the reference runtime.
**Outline delta:** none (measurement input to the ADR in §9).

### F8 — On macOS Bun uses Apple's system SQLite, which halves single-commit throughput against Node's bundled SQLite and keeps WAL files after close

**Claim:** Both `bun:sqlite` and Bun's `node:sqlite` report SQLite 3.43.2 on this host because, per Bun's docs, Bun uses the system-provided SQLite on macOS (built by Apple with persistent WAL and without extension support) and statically links its own SQLite on Linux and Windows; on the same ledger-shaped workload Bun reached a median of 32,006–32,359 single-row autocommits/s under `NORMAL` and 11,904–11,932/s under `FULL`, about half of Node 24/26, and 280,650–305,930 point lookups/s against 460,361–512,586 on Node, while replay reads were fastest on Bun (1,294,258–1,318,529 rows/s under `NORMAL`); the two Bun bindings performed alike (write-path medians within 2 %; read-path medians up to 13 % apart with overlapping ranges).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.2 (availability line; rows bun/bun:sqlite and bun/node:sqlite under NORMAL and FULL); sheet §8 (binding knob inert); `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/sqlite.mdx` (saved copy L226–L227: macOS uses the system SQLite with persistent WAL, Linux and Windows statically link Bun's own build; L634–L646: Apple's build does not support extensions, `Database.setCustomSQLite()`); `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/nodejs-compat.mdx` (L174–L176: `node:sqlite` fully implemented, on macOS Bun uses the system `libsqlite3.dylib`).
**Retrieved:** 2026-10-21T22:11:23Z (SQLite section); 2026-10-21T22:04:00Z (sqlite.mdx), 2026-10-21T22:04:10Z (nodejs-compat.mdx)
**Counter-evidence:** the gap is a macOS packaging choice, not a property of Bun's driver; on Linux and Windows Bun bundles its own SQLite (docs; not measured), and `setCustomSQLite()` can point Bun at a vanilla build on macOS.
**Implication for the spec:** a Bun-hosted ledger would run on different SQLite builds per OS (system 3.43.2 on macOS, bundled elsewhere) with different WAL file behaviour; the ledger must record the library version it opened (REQ-PLAT-102), and R2 should not assume one SQLite build across runtimes.
**Outline delta:** none (input to R2 and the ADR).

### F9 — Bun has a built-in PTY that worked out of the box and is documented on Windows through ConPTY; `node-pty` does not work under Bun

**Claim:** `Bun.spawn({ terminal })` gave the child a TTY with the requested 30 × 100 size in every rep (median 36.4 ms, N = 5), and Bun's docs state that `Bun.Terminal` uses `openpty()` on Linux and macOS and ConPTY on Windows, with Windows-specific differences (no termios, re-encoded output, slow `close()` before Windows 11 24H2, no mouse tracking on Windows 10); `node-pty` 1.1.0 failed under Bun at both helper modes (with the helper executable, every measured rep hung until the 30 s timeout); spawning is as fast as anywhere (`Bun.spawn` 0.502 ms, `node:child_process` 0.518–0.521 ms).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.4 (rows bun / `Bun.spawn({ terminal })`, bun / node-pty at 0644 and 0755); sheet §7.3 (bun rows); `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/child-process.mdx` (saved copy L344–L375: `terminal` option; L443–L451: openpty / ConPTY and the Windows differences).
**Retrieved:** 2026-10-21T22:11:52Z (PTY section); 2026-10-21T22:04:01Z (child-process.mdx)
**Counter-evidence:** Windows behaviour is documented, not measured; Bun's issue tracker was not searched for the `node-pty` hang.
**Implication for the spec:** Bun is the only runtime here with a PTY that needs no third-party native code; Heniochos cannot use it in core parts without making them Bun-only (REQ-PLAT-101), so it is an optional runtime-specific adapter at most, and the portable route is the native helper (F19).
**Outline delta:** EXTENDS OL-124 (PTY as a native-interop point).

### F10 — `bun build --compile` produced the smallest working binary, cross-compiles to eight targets including Windows, and embeds SQLite

**Claim:** `bun build --compile` built the packaging CLI in about 0.15 s into a working 70,862,450-byte (67.6 MiB) binary (71,605,490 bytes with `--bytecode`) that passed `codesign --verify` with no separate signing step and printed the system SQLite 3.43.2; Bun documents cross-compilation to Linux x64/arm64 (glibc and musl), Windows x64/arm64 and macOS x64/arm64, `bun:sqlite` and embedded databases inside executables, embedding of `.node` addons, and Developer ID signing with JIT entitlements.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.5 (build rows Bun `build --compile` and `--bytecode`); `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/bundler/executables.mdx` (saved copy L44–L46 cross-compile, L185–L198 supported targets, L270–L277 bytecode, L685–L687 SQLite with `--compile`, L886–L891 embedding N-API addons, L1132–L1141 macOS code signing with an entitlements file for JIT).
**Retrieved:** 2026-10-21T22:17:43Z (packaging); 2026-10-21T22:03:59Z (executables.mdx)
**Counter-evidence:** cross-compiled and Windows binaries were not built or run (sheet §10); a compiled Bun binary embeds the Bun runtime and therefore its statically linked LGPL components (F21).
**Implication for the spec:** Bun gives the smallest single-file CLI, but shipping it means shipping Bun's licence obligations and a different JavaScript engine from the reference runtime; L5 weighs this only if it chooses Bun-compiled distribution (§9 alternatives).
**Outline delta:** none (input to L5).

### F11 — Bun's own compatibility page marks several Node APIs that Heniochos would lean on as partial

**Claim:** Bun 1.4.3's Node.js compatibility page marks `node:child_process` partial (IPC limits, no passing a child's stdout as another child's stdio), `node:async_hooks` partial (`AsyncLocalStorage` works, `createHook` and execution ids are stubs, no context propagation into `Worker` or `MessagePort` events), `node:diagnostics_channel` partial (missing the `http.server.*`, `net`, `child_process` and `worker_threads` built-in channels), `node:inspector` and `node:test` partial, and `node:crypto` partial because it is backed by BoringSSL; it says Node-API is implemented "from scratch, so most existing Node-API extensions work"; Bun requires Windows 10 version 1809 or later.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/nodejs-compat.mdx` (saved copy L30–L32 diagnostics_channel, L98–L100 async_hooks, L102–L104 child_process, L110–L112 crypto, L166–L168 inspector, L178–L180 node:test); `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/node-api.mdx` (L5); `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/installation.mdx` (L8 macOS, Linux and Windows; L37 Windows 10 version 1809 or later).
**Retrieved:** 2026-10-21T22:04:10Z (nodejs-compat.mdx, installation.mdx), 2026-10-21T22:04:11Z (node-api.mdx)
**Counter-evidence:** the page is the vendor's own and may lag fixes; L1 did not test any of these gaps directly beyond `node-pty`, which failed (F9).
**Implication for the spec:** OpenTelemetry-style context propagation and diagnostics channels (T1, trace) and IPC between processes are exactly the partial areas; core parts that rely on them must be tested on Bun before Bun is called supported (REQ-PLAT-104).
**Outline delta:** none (input to the ADR).

## 4. Deno (2.9.7)

### F12 — Deno sits between Bun and Node on start-up, runs `node:sqlite` close to Node on commits, and fails with `node-pty`

**Claim:** On this host Deno 2.9.7 starts `hello.mjs` in a median of 7.64 ms (9.11 ms cache-cold, the only runtime where a fresh `DENO_DIR` cost something), `hello.ts` in 7.72 ms and `imports.mjs` in 19.31 ms (N = 20); its `node:sqlite` (SQLite 3.53.2, needs `--allow-read --allow-write`) reached 63,744 single-row autocommits/s under `NORMAL` and 23,340/s under `FULL` (close to Node), with batched writes (352,657 rows/s) and point lookups (366,598/s) between Bun and Node, and the slowest replay (957,925 rows/s) and projection (20.6 ms) of the runtimes (N = 5); it spawns in 0.531–0.539 ms with `Deno.Command` or `node:child_process` (with `--allow-run --allow-env`); `node-pty` loaded but failed (`posix_spawnp failed.` at 0644, then `TTY initialization failed: uv_tty_init returned UNKNOWN` and a hang to the 30 s timeout at 0755); a Deno-specific PTY API was not looked for (What I did not examine).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.1 (deno rows 7.639, 9.111, 7.716, 19.305); sheet §7.2 (availability line; deno/node:sqlite rows); sheet §7.3 (deno rows); sheet §7.4 (deno node-pty rows and `script` row 7.836 ms); sheet §8 (cache-state knob: "yes, small" for Deno only).
**Retrieved:** 2026-10-21T22:11:09Z (start-up), 2026-10-21T22:11:23Z (SQLite), 2026-10-21T22:11:47Z (spawn), 2026-10-21T22:11:52Z (PTY)
**Counter-evidence:** Deno's permission flags were set per script by the harness; a Deno-native SQLite or PTY module was not tried, so the read-path numbers are for Deno's Node-compatibility `node:sqlite` only.
**Implication for the spec:** the same `node:sqlite` code ran unchanged on Node, Bun and Deno (sheet §7.2), so the ledger store can be runtime-portable through the `node:` API alone (REQ-PLAT-101, REQ-PLAT-102); Deno is a viable secondary target, not a reason to change the reference.
**Outline delta:** none (input to the ADR).

### F13 — `deno compile` works and cross-compiles to all six targets, but fetches its base runtime from the network unless pinned; Deno documents broad but partial Node compatibility

**Claim:** `deno compile` against the checksum-verified `denort` (via `DENORT_BIN`) built a working 135,493,522-byte (129.2 MiB) binary in about 0.9 s that embeds SQLite 3.53.2 and starts in a median of 20.58 ms (N = 20); Deno's docs say it cross-compiles to Windows, macOS and Linux on x64 and arm64 from any host (Windows on ARM since 2.9.3), that the first compile per version and target downloads `denort-<target>.zip` from `dl.deno.land` unless `DENORT_BIN` points at a local build, that permission flags are fixed at compile time, that "over 75% of Node's own test suite passes" as of Deno 2.8, that Node-API addons need a local `node_modules` and `--allow-ffi`, and that Deno runs on Windows 10 version 1709 and later; Deno's `LICENSE.md` at the tag is MIT.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.5 (Deno build row; deno-compile start-up 20.584); `https://docs.deno.com/runtime/reference/cli/compile/` (saved copy L221–L224 permission flags at compile time, L292–L323 cross compilation and targets, L325–L337 `denort` download and `DENORT_BIN`); `https://docs.deno.com/runtime/fundamentals/node/` (L248–L283 compatibility table and the 75 % statement; L394–L398 reported `process.version` v26.3.0, Node-API 10); `https://docs.deno.com/runtime/getting_started/installation/` (L209–L210 macOS, Linux, Windows on x64 and arm64; L256 Windows 10 version 1709); `https://raw.githubusercontent.com/denoland/deno/v2.9.7/LICENSE.md` (L1–L3 MIT).
**Retrieved:** 2026-10-21T22:17:43Z (packaging); 2026-10-21T22:04:33Z (compile page), 2026-10-21T22:20:27Z (Node page), 2026-10-21T22:20:42Z (installation page), 2026-10-21T22:11:37Z (LICENSE.md)
**Counter-evidence:** the docs.deno.com pages are unversioned website docs, not docs at the tag; the 75 % figure is the vendor's own and refers to Deno 2.8.
**Implication for the spec:** if Deno is ever used for packaging, the base runtime must be pinned and digest-verified like any other binary (the default download path bypasses the Q-6 floor); for libraries, Deno support means testing the `node:`-only core on Deno, not adopting Deno APIs.
**Outline delta:** none (input to the ADR and L3).

## 5. Comparison

Medians on one macOS 14.4 arm64 host (sheet §7; N = 20 for start-up and binaries, N = 5 otherwise). Windows, ecosystem and licence cells are from official docs and licence files, not measured.

| Dimension | Node v26.12.0 | Node v24.22.0 | Bun 1.4.3 | Deno 2.9.7 |
|---|---|---|---|---|
| Start-up: `hello.mjs` / `hello.ts` / `imports.mjs` (ms) | 22.8 / 41.2 / 25.7 (F2) | 21.6 / 39.4 / 25.4 (F2) | 4.9 / 4.4 / 9.4 (F7) | 7.6 / 7.7 / 19.3 (F12) |
| SQLite binding and library | `node:sqlite` (RC 1.2), bundled 3.54.0 (F3) | `node:sqlite` (RC 1.2), bundled 3.53.4 (F3) | `bun:sqlite` and `node:sqlite`; macOS system 3.43.2, bundled on Linux/Windows per docs (F8) | `node:sqlite`, 3.53.2, needs `--allow-read --allow-write` (F12) |
| SQLite single-commit rows/s, NORMAL / FULL | 67,263 / 23,858 | 69,184 / 24,303 | 32,006 / 11,932 (`bun:sqlite`) | 63,744 / 23,340 |
| SQLite point lookups/s, NORMAL | 512,586 | 497,055 | 305,930 | 366,598 |
| Child process: spawn median per process (ms) | 0.524 | 0.533 | 0.502 (`Bun.spawn`) | 0.531 (`Deno.Command`) |
| PTY | none built in; `node-pty` 1.1.0 fails as published, 29 ms after `chmod` (F4) | same (F4) | built in (`Bun.spawn({ terminal })`, 36 ms; ConPTY on Windows per docs); `node-pty` fails (F9) | none tried natively; `node-pty` fails (F12) |
| Single binary: size / start-up / status | 139.8 MiB / 26.0 ms / SEA "1.1 Active development", `--build-sea` (F5) | 116.6 MiB / 25.1 ms / blob + `postject` (F5) | 67.6 MiB / 10.1 ms (7.6 with `--bytecode`); 8 cross targets (F10) | 129.2 MiB / 20.6 ms; 6 cross targets; base runtime downloaded unless pinned (F13) |
| Windows (docs) | x64 Tier 1 (Windows 10 / Server 2016+), arm64 Tier 2 (F6) | tiers read for v26.12.0 only; line in Maintenance until 2028-04-30 (F1) | Windows 10 1809+; `Bun.Terminal` via ConPTY with caveats (F9, F11) | Windows 10 1709+, x64 and arm64 (F13) |
| Ecosystem (docs) | reference implementation of the `node:` APIs | reference | own Node-API; several `node:` modules partial (F11) | "over 75%" of Node's test suite (2.8); Node-API needs local `node_modules` and `--allow-ffi` (F13) |
| Licence / ownership | MIT plus bundled third-party licences; forge `NOASSERTION` (F6); governance not examined | same | Bun's code MIT; binary statically links LGPL-2 JavaScriptCore/WebKit and LGPL-2.1 tinycc; acquired by Anthropic per Bun's 2025-12-02 announcement (F20, F21) | MIT (F13); ownership not examined |
| Release lines | Current; LTS from 2026-10-28 to 2029-04-30 (F1) | Maintenance since 2026-10-20; EOL 2028-04-30 (F1) | single release line, no LTS policy examined | not examined |

The host's Node v25.2.1 (Homebrew build, end-of-life line) is a reference only: 46.7 ms start-up, the same `node:sqlite` throughput class as Node 24/26, and an ExperimentalWarning for `node:sqlite` (sheet §7.1, §7.2).

### F14 — Spawning a child process costs about half a millisecond on every runtime and API, so process management does not separate the runtimes

**Claim:** Across Node 24, 25 and 26, Bun and Deno, and across `node:child_process` async and sync, `Bun.spawn` and `Deno.Command`, the median per-spawn latency of `/usr/bin/true` lay between 0.502 and 0.539 ms (N = 5 reps of 100 spawns per arm, 0 failures), and an exec-boundary helper adds a further 0.77 ms (Rust) or 1.21 ms (Go) per command (F18).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.3 (all 12 arms); sheet §8 (spawn API and runtime rows: inert at the 0.1 ms level); sheet §7.6.
**Retrieved:** 2026-10-21T22:11:47Z
**Counter-evidence:** the child was `/usr/bin/true`; process-tree management, signal delivery, Windows `CreateProcess` costs and large-output piping were not measured.
**Implication for the spec:** the runtime choice can rest on SQLite consistency, PTY, packaging, ecosystem and ownership; spawn overhead (about 0.5 ms, plus about 0.8 ms for a Rust wrapper and about 10 ms for macOS Seatbelt per S1 F22) is negligible next to model latency and need not be budgeted.
**Outline delta:** none.

## 6. Monorepo, build and test toolchain

The trial drove one two-package workspace (`@ws/a`, `@ws/b`, 51 tests in two files) two ways: pnpm 10.32.1 workspaces + Turborepo 2.11.8 + Vitest 5.0.4 on Node 26, and Bun 1.4.3 workspaces + `bun test` (sheet §4, §7.7). The measured pnpm tree (67 packages, sha512 in hex) is in `docs/research/L1_artifacts/toolchain-lock-packages.csv`.

### F15 — Bun's toolchain is two orders of magnitude faster on this trial, because it installs nothing and tests in-process; Turborepo's cache recovers most of the pnpm arm's test time

**Claim:** On the two-package trial (N = 5 each, 1 warm-up discarded), an offline frozen `pnpm install` into a clean tree took a median of 246.1 ms against 5.3 ms for `bun install --frozen-lockfile`; `vitest run` took 880.9 ms against 6.4 ms for `bun test` on the same 51 tests; `turbo run test --force` (Vitest per package) took 1,419.2 ms and a Turborepo cache hit 160.5 ms; the pnpm arm resolves 67 registry packages, 33 of them `os`/`cpu`-specific native packages (`@rolldown/binding-*`, `lightningcss-*`, `@turbo/*`, `fsevents`), while the Bun arm needs no registry package at all.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.7 (setup line and timing table: 246.108, 5.263, 880.932, 1419.245, 160.472, 6.398); sheet §2 (dependency versions: 67 integrity entries, 33 platform-specific); `docs/research/L1_artifacts/toolchain-lock-packages.csv` (67 rows; `os`/`cpu` columns).
**Retrieved:** 2026-10-21T22:19:09Z (toolchain run)
**Counter-evidence:** the comparison is "what each toolchain needs", not package-manager speed on the same tree (sheet §10); Vitest's time is mostly its own start-up, so the gap narrows on a real suite; a discarded scratch run after the recovery edit gave the same order of magnitude for every condition (sheet §10; numbers not used).
**Implication for the spec:** Bun is the faster developer loop; that speed is not free of trade-offs (F17). The pnpm arm's native dev-dependencies are part of the supply chain L3 governs even though none ships to users.
**Outline delta:** none (input to the toolchain recommendation).

### F16 — Both pnpm and Bun enforce the Q-6 7-day release-age floor across the whole tree; both had to be configured to do so, and both refused `turbo@2.11.10`

**Claim:** With `minimumReleaseAge: 10080` (minutes) in `pnpm-workspace.yaml` and `install.minimumReleaseAge = 604800` (seconds) in `bunfig.toml`, `pnpm add -D -w turbo@2.11.10` and `bun add -d turbo@2.11.10` both exited 1 at 2026-10-21T22:19Z (`turbo@2.11.10` was published 2026-10-20T20:35:57Z), pnpm naming `minimumReleaseAgeExclude` as the override and Bun printing "blocked by minimum-release-age: 604800 seconds"; the online pnpm resolution chose `turbo 2.11.8 (2.11.10 is available)` and `vitest 5.0.4 (5.0.5 is available)`, `vitest@5.0.5` being then 6 days old; per their docs the floor applies to transitive dependencies in both tools, Bun's default is disabled (`null`) and pnpm's default is 0 before v11 (1440 minutes from v11), so the host's pnpm 10 enforces nothing unless configured; both offer a per-package exclude list.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.7 (setup and floor-check line); `spikes/L1-runtime-toolchain/out/toolchain-raw.jsonl` setup rows (status 1 for both floor checks, verified by the recovery worker's `verify-sheet.mjs` output); npm registry metadata `https://registry.npmjs.org/turbo` and `https://registry.npmjs.org/vitest` (`time` entries: turbo 2.11.8 2026-10-13T18:09:37Z, 2.11.10 2026-10-20T20:35:57Z; vitest 5.0.4 2026-10-12T09:47:02Z, 5.0.5 2026-10-15T14:29:01Z); `https://pnpm.io/settings/dependency-resolution` (saved copy L339–L358: `minimumReleaseAge`, minutes, default 1440 since v11 and 0 before, applies to all dependencies including transitive; L361–L370: `minimumReleaseAgeExclude`); `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/bunfig.mdx` (L754–L757: seconds, default `null`) and `.../docs/pm/cli/install.mdx` (L280–L310: filters direct and transitive dependencies, stability check, exclude list).
**Retrieved:** 2026-10-21T22:19:09Z (floor checks); 2026-10-22T02:15:01Z (registry metadata); 2026-10-21T22:19:35Z (pnpm page); 2026-10-21T22:04:11Z (Bun pages)
**Counter-evidence:** a discarded scratch re-run at 2026-10-22T02:01Z refused `turbo@2.11.10` again in both tools, with a differently worded Bun message (sheet §10); Bun's docs say versions without a `time` field pass the check, and both floors act only at resolution time, so an existing lockfile is not re-checked.
**Implication for the spec:** the floor must be written into the committed workspace configuration (it is not a default in pnpm 10 or Bun) and a lockfile change must be resolved under it (REQ-PLAT-105); exceptions go through the named exclude list that L3 reviews.
**Outline delta:** CONFIRMS Q-6 hypothesis — a 7-day floor is enforceable for the whole dependency tree with stock tooling.

### F17 — Tests must run on the runtime Heniochos ships, so the toolchain should be pnpm + Turborepo + Vitest on Node, with Bun as an additional test target rather than the build system

**Claim:** `bun test` runs tests inside the Bun runtime (JavaScriptCore and Bun's own Node-API and `node:` implementations, F11), so a Bun-only toolchain would test Heniochos on a different engine, SQLite build (F8) and set of `node:` behaviours from the Node reference runtime (§9); pnpm workspaces + Vitest on Node test what ships, Turborepo adds a dependency-aware task graph and a cache (160 ms cache hit against 1.42 s, F15), and pnpm enforced the release-age floor as well as Bun did (F16); Bun workspaces + `bun test` remain the better choice only for a Bun-first product.
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/test/index.mdx` (saved copy L3 and L8: "Jest-compatible test runner", "Tests run in the Bun runtime"; L18: "not everything is implemented"); F8, F11, F15, F16; the trial's Vitest runs used Node 26 (sheet §4, toolchain bullet).
**Retrieved:** 2026-10-21T22:04:02Z (test docs)
**Counter-evidence:** Bun's install and test loop was 47× and 138× faster here (F15); a Bun-based toolchain could still run the suite on Node through a separate job, at the cost of two test runners; Turborepo, Vitest and their docs were not read (only exercised), and alternatives such as Nx or plain `pnpm -r` were not trialled.
**Implication for the spec:** REQ-PLAT-106: the monorepo uses pnpm workspaces with the floor configured, Turborepo for task orchestration and caching, Vitest as the test runner on the reference Node LTS lines; a conformance job runs the core parts' tests on Bun and Deno at C1 (REQ-PLAT-104). L7 owns the test strategy and may replace Turborepo with `pnpm -r` if caching proves unnecessary.
**Outline delta:** EXTENDS OL-063 — one repository, pnpm workspaces, each part an independently published package.

## 7. Native helpers: language and process boundary

S1 settled *whether* Heniochos needs native code: macOS needs no Heniochos-shipped helper (TypeScript generates SBPL and execs `/usr/bin/sandbox-exec`); Linux needs `bwrap` plus a small seccomp/Landlock loader; Windows needs a helper plus an elevated install or MXC (S1 §12, F25 and F26; erratum `FND-S1-013` sharpens the bypass analysis, including that a bundled binary's digest check must not be skippable by an environment override). L1 adds which language and which boundary, and one more native need found here: PTY allocation on Node (F4).

### F18 — A std-only Rust exec wrapper costs about 0.8 ms and 312 KiB; the same wrapper in Go costs about 1.2 ms and 1.6 MiB

**Claim:** A minimal helper that parses `-- cmd args…` and execs the target (the shape a Linux helper takes before it adds self-restriction) built as 319,712 bytes in Rust (std only, release, LTO, stripped, `panic = "abort"`) and 1,674,402 bytes in Go (std only, `-s -w`, `CGO_ENABLED=0`); running `/usr/bin/true` through it took a median of 1.297 ms (Rust) and 1.736 ms (Go) against 0.529 ms direct (N = 20 each, 3 warm-ups discarded), so the Rust wrapper adds about 0.77 ms per command and the Go wrapper about 1.21 ms; Zig was not measured (no toolchain on the host).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §7.6 (helper sizes; table rows direct 0.529, Rust 1.297, Go 1.736, with 95 % CIs 0.525–0.576, 1.293–1.404, 1.699–1.815); sheet §5 (helper inputs and digests); `spikes/L1-runtime-toolchain/inputs/helper-rs/` and `inputs/helper-go/` (how to reproduce).
**Retrieved:** 2026-10-21T22:17:52Z
**Counter-evidence:** the helper applies no restriction yet, so the real Linux helper's cost (Landlock rules, seccomp filter install, `bwrap` namespaces) is not in these numbers; S1r1 measures Linux enforcement overhead on a real kernel; macOS only.
**Implication for the spec:** helper overhead is below a millisecond in Rust and does not need budgeting (F14); size matters for a helper bundled per target and digest-pinned, which favours Rust.
**Outline delta:** EXTENDS OL-124 with measured cost of the exec boundary.

### F19 — Recommendation: Rust helpers behind an exec boundary that self-restricts and then execs the target; no in-process native addon for enforcement or PTY

**Claim:** Heniochos's native helpers should be small, std-first Rust executables that the TypeScript orchestrator execs per command with an argv contract and an inherited policy file descriptor; the helper validates the policy, applies the OS restrictions to itself (Linux: inside `bwrap`, Landlock and seccomp; Windows: token, job object), optionally allocates the PTY, and `execve`s the target so that no helper process remains; any failure exits with a reserved status and a typed reason so the orchestrator refuses the command (fail closed, Q-41); long-lived native components (the egress proxy) are separate sidecars over a socket with a versioned protocol; an N-API addon is not used for either enforcement or PTY.
**Status:** PARTIALLY VERIFIED
**Evidence class:** derivation
**Evidence:** (1) self-restriction: Landlock and seccomp are applied by the process to itself and Node cannot run code in a child between fork and exec, so an in-process addon would confine the orchestrator, not the command (S1 F25, F17, F18); (2) language: Rust is what the audited TypeScript sandboxes already use for their Windows helpers (srt's `srt-win.exe` and Codex, S1 F6 and F26), and it gave the smaller binary and lower overhead here (F18), without a garbage-collected runtime inside a process whose only job is to restrict itself and exec; (3) addon fragility: `node-pty` 1.1.0 failed as published on macOS, has no Linux prebuild, and failed under Bun and Deno (F4, F9, F12), and Deno loads Node-API addons only with a local `node_modules` and `--allow-ffi` (F13), whereas an executable is runtime-neutral; (4) cost: one extra exec is about 0.8 ms (F18); (5) the out-of-process egress proxy shape is S1's (S1 §13, `egress` row; S1 F24 shows why it must not sit on the orchestrator's event loop).
**Retrieved:** 2026-10-21T22:17:52Z (helper measurement); S1 anchors as accepted (S1 note §12–§13)
**Counter-evidence:** the Linux and Windows helpers were not built or measured here (S1r1 owns the Linux readout, OBS-S1-002 the Windows one); srt's Linux seccomp loader is static C, not Rust (S1 F6), and integrating it would mean a C helper; Zig was not evaluated; a PTY in the helper means Heniochos maintains ConPTY code on Windows.
**Implication for the spec:** REQ-PLAT-107 (Rust, std-first, digest-pinned, reproducibly built per target), REQ-PLAT-108 (exec boundary, fail closed), REQ-PLAT-109 (versioned helper protocol and refusal of unknown digests, no environment override of the digest), REQ-PLAT-110 (PTY through the helper or an optional adapter). Integrating a third-party helper (srt's `apply-seccomp`) instead of writing one stays open for S3/S4 (S1 open question 5); the boundary contract here applies either way.
**Outline delta:** CONFIRMS OL-124 and EXTENDS it — native helpers are exec-boundary executables in Rust, and PTY allocation is one of their jobs.

## 8. Bun ownership and licence

### F20 — Bun's own announcement (2025-12-02) states that Anthropic acquired Bun, that Bun stays open source and MIT-licensed with the same team, and that Bun is the infrastructure for Claude Code and the Claude Agent SDK

**Claim:** The post "Bun is joining Anthropic" by Jarred Sumner, dated December 2, 2025, on bun.com says "Bun has been acquired by Anthropic", lists as unchanged that Bun "stays open-source & MIT-licensed", is "extremely actively maintained" by "the same team" and "built in public on GitHub", says "Claude Code ships as a Bun executable to millions of users. If Bun breaks, Claude Code breaks.", describes Anthropic's investment in Bun "as the infrastructure powering Claude Code, Claude Agent SDK, and future AI coding products", and answers the roadmap question with closer work with the Claude Code team, likened to Chrome and V8 "but with more independence".
**Status:** VERIFIED
**Evidence class:** vendor-claim
**Evidence:** `https://bun.com/blog/bun-joins-anthropic` (saved copy L11–L18 title, date and TLDR; L20–L29 "What doesn't change" and the Claude Code sentence; L208–L226 "Bun joins Anthropic" and the unchanged core promise; L236–L253 FAQ: MIT yes, built in public yes, same team yes, roadmap answer).
**Retrieved:** 2026-10-21T22:00:44Z
**Counter-evidence:** none found, but only the acquired party's post was read: no Anthropic-side announcement, filing or governance document was fetched, so the acquisition's terms and any future licensing commitments rest on this post alone.
**Implication for the spec:** the landscape's ownership statement is confirmed at the level of the vendor's announcement; ownership is an input to positioning and risk (F22), not to licence compliance.
**Outline delta:** CONFIRMS landscape §1 finding 6 ("Anthropic acquired Bun in 2025-12; Bun stays MIT-licensed"), with the qualification in F21.

### F21 — At `bun-v1.4.3`, Bun's own code is MIT, but every Bun binary statically links LGPL-2 JavaScriptCore/WebKit and LGPL-2.1 tinycc, so a distributed Bun-compiled executable carries LGPL obligations

**Claim:** `LICENSE.md` at tag `bun-v1.4.3` begins "Bun itself is MIT-licensed.", then states that Bun statically links JavaScriptCore and WebKit, "which is LGPL-2 licensed", quotes the LGPL-2 relinking condition ("you must also provide your application in an object (not necessarily source) format, so that a user has the opportunity to modify the library and relink the application"), gives the steps to relink Bun against a patched WebKit, and lists further statically linked libraries including `tinycc` (LGPL v2.1) and `zstd` (dual BSD or GPLv2); this mixed file is consistent with the forge reporting `NOASSERTION` for `oven-sh/bun` in the A2 manifest.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** `https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/LICENSE.md` (saved copy L1 MIT statement; L5–L15 JavaScriptCore/WebKit LGPL-2, the quoted condition and relink steps; L19–L50 linked-libraries table, `zstd` at L32 and `tinycc` at L34); `docs/research/A2_artifacts/repo-pins.csv` PIN-067 (`licence_reported` NOASSERTION); tag commit `c6da4a4d3010e5553438c60f6bd76d981976867c` equals the measured binary's `Bun.revision` (Pins).
**Retrieved:** 2026-10-21T22:00:44Z (re-fetched byte-identical 2026-10-22T02:07:04Z)
**Counter-evidence:** a `bun build --compile` executable embeds the Bun runtime (F10), so the obligation travels with it; whether Heniochos's JavaScript inside such an executable counts as "your application" for the relinking condition is a legal reading L1 does not make.
**Implication for the spec:** depending on Bun as an npm-installed dev tool or optional runtime creates no distribution obligation for Heniochos; shipping a Bun-compiled binary would, and L3 (licence allowlist) and L4 (Heniochos licence, Q-11 Apache-2.0 hypothesis) must rule on it before any such artefact (Open question 3). The same review applies to the third-party licences inside a Node SEA (F6).
**Outline delta:** CORRECTS landscape §1 finding 6 in scope — "Bun stays MIT" is true of Bun's own code, not of the binary Bun ships.

### F22 — Verdict: Bun's ownership and licence do not change the runtime recommendation; they add a neutrality consideration and an LGPL obligation for compiled distribution

**Claim:** The recommendation of Node as the reference runtime (§9) rests on SQLite consistency (F3, F8), portable native interop (F4, F9, F19), the `node:` reference behaviour (F11) and testing on the shipped runtime (F17), none of which depends on who owns Bun; the ownership adds two considerations: Heniochos hosts Anthropic's Claude Agent SDK as one of its two first-class participant adapters, next to OpenAI's Codex app-server (Q-21 G1-4), and frames hosting as "governed hosting with declared fidelity" (G1-2), so making a runtime owned by one hosted-participant vendor the platform's reference would concentrate a strategic dependency, though Bun's MIT licence for its own code keeps a fork possible; and a Bun-compiled distribution would carry LGPL-2/2.1 obligations (F21).
**Status:** PARTIALLY VERIFIED
**Evidence class:** derivation
**Evidence:** F3, F8, F11, F17, F19, F20, F21; `docs/planning/DECISIONS.md` Q-21 G1 ruling (G1-2 conjunction framing with "governed hosting with declared fidelity"; G1-4 two first-class adapters, Codex app-server and Claude Agent SDK).
**Retrieved:** 2026-10-21T22:00:44Z (announcement and licence); DECISIONS.md read in the window 2026-10-22T02:04:28Z–02:07:04Z (heartbeats)
**Counter-evidence:** the announcement promises continued independence and MIT licensing (F20); Bun is technically the strongest runtime on start-up, PTY and binary size here (F7, F9, F10), and hosted participants built on Bun run as black-box executables whatever Heniochos's own runtime is; the neutrality argument is a judgement about positioning, which is why the runtime-support contract is offered to the operator (Open question 1).
**Implication for the spec:** keep Bun as a supported secondary runtime for adopters (C1 conformance, REQ-PLAT-104), never as a required one; re-check ownership and licence on the event triggers in CONVENTIONS §10 (a relicence or acquisition change) through OBS-L1-004.
**Outline delta:** EXTENDS landscape §1 finding 6 — ownership is a positioning risk, not a licence risk, for Heniochos as a library.

## 9. Recommendation (ADR-ready)

**ADR-L1-1 (proposed) — Runtime contract, monorepo toolchain and native-helper boundary**

- **Status.** Proposed by L1 for synthesis and X4. The runtime-support contract (decision 1–3) is offered to the operator as Open question 1 because it touches positioning (F22); the rest follows from evidence under Q-3 ("decided by evidence", OL-012).
- **Context.** Heniochos is TypeScript-first (Q-3), a library of independently packaged parts in one repository (OL-063) for TypeScript teams that adopt parts with or without the kernel (Q-21 G1-1), with a default-on, fail-closed sandbox (Q-41), Windows as a lower tier at C0 (Q-42), a SQLite-class local ledger store (R1 F18, and R1 F21's counter-evidence that one SQLite file can hold log and projection at desktop scale; R2 decides the schema) and a curated dependency policy with a 7-day release-age floor (Q-6). S1 showed that enforcement needs native helpers on Linux and Windows (S1 F26).
- **Decision.**
  1. **Reference runtime: Node.js LTS.** Develop, test and support Heniochos on the Node LTS lines that are not end-of-life: v26 is the reference line from its LTS date (2026-10-28; EOL 2029-04-30) and v24 the floor until its EOL (2028-04-30) (F1). Minimum patch levels are set by L3 under the release-age floor.
  2. **Portable core.** Core parts use only `node:` built-ins, web-standard globals and curated npm packages; no `Bun.*` or `Deno.*` API in a core part. Runtime-specific accelerations (for example Bun's built-in PTY) live in optional adapter packages (F9, F11, F12).
  3. **Secondary runtimes.** Bun (≥ 1.4) and Deno (≥ 2.9) are conformance targets for the core parts at C1, with a published compatibility matrix; they are not required to run any Heniochos component (F7–F13, F22).
  4. **Artefacts.** Source is TypeScript; packages publish compiled JavaScript with `.d.ts`; nothing relies on runtime type stripping (F2).
  5. **Local store.** The local ledger store uses `node:sqlite`, which ran unchanged on all three runtimes; the ledger records the SQLite library version and durability pragmas at open (F3, F8, F12).
  6. **Toolchain.** pnpm workspaces with `minimumReleaseAge: 10080` committed in `pnpm-workspace.yaml`, Turborepo for the task graph and cache, Vitest on Node for tests; a Bun/Deno conformance job at C1 (F15–F17).
  7. **Native helpers.** Small, std-first Rust executables, digest-pinned and reproducibly built per target, invoked through an exec boundary (argv contract plus an inherited policy descriptor; self-restrict, then `execve` the target; reserved exit status and typed reason on failure; versioned protocol; no environment override of the digest); PTY allocation through the helper or an optional adapter; long-lived native components as separate sidecars over a socket (F18, F19; S1 F25, F26).
  8. **Single binary (optional).** If L5 wants a single-file CLI for the reference agent, use Node SEA (`--build-sea`) from the same LTS line, signed per platform; treat it as C1 while the feature is "Active development" (F5).
- **Alternatives considered.**

| Alternative | For | Against | Disposition |
|---|---|---|---|
| A. Bun as the reference runtime and toolchain | 2.7–4.6× faster start-up (F7), built-in PTY (F9), smallest binary and cross-compiles (F10), 47–138× faster install and test loop (F15) | macOS uses Apple's SQLite 3.43.2 at half the commit throughput and with persistent WAL (F8); several `node:` modules partial (F11); `node-pty` fails (F9); tests would run on a different engine from Node adopters' (F17); owned by a hosted-participant vendor (F20, F22); compiled binaries carry LGPL obligations (F21) | Rejected as reference; kept as C1 secondary target |
| B. Deno as the reference runtime | fast start-up (F12), cross-compiles to six targets from any host (F13), MIT | Node compatibility "over 75%" of Node's suite, Node-API addons need a local `node_modules` and `--allow-ffi` (F13); slowest SQLite replay and projection here (F12); the persona is npm/Node TypeScript teams | Rejected as reference; kept as C1 secondary target |
| C. Equal support for Node, Bun and Deno at C0 | widest adopter reach | triples the C0 live-verification matrix (every C0 requirement is live-verified, Q-19 as restated in Q-42) against a C0 that already holds about 17 parts (Q-21 G1-3); Bun and Deno gaps above | Rejected for C0; conformance at C1 |
| D. Node only, no secondary runtimes | smallest test matrix | Bun users are a visible part of the TypeScript agent ecosystem (Claude Code ships as a Bun executable, F20); the portable core costs little (F12) | Rejected |
| E. Bun package manager and test runner, Node runtime | fast installs | two runtimes in the dev loop; `bun test` tests Bun, not Node (F17) | Not adopted; L7 may revisit for installs only |
| F. Go or Zig helpers; N-API addon boundary | Go is easier to write; addons avoid an exec | Go: 5× larger, +0.44 ms more per command (F18); Zig not evaluated; addons confine the wrong process and are fragile across runtimes and install policies (F19) | Rejected (Zig: refresh condition) |

- **Consequences.**
  - *Positive.* One engine and one bundled SQLite across library, tests and optional binary; core parts stay usable from Bun and Deno; the 7-day floor is enforced by configuration, not discipline; native code is confined to small, auditable, runtime-neutral executables.
  - *Negative.* About 16–18 ms more start-up per Node process than Bun on these scripts (F2, F7), relevant to CLI launch and any per-command JavaScript; Heniochos maintains Rust helpers per OS, including PTY code (ConPTY on Windows); `node:sqlite` is a release candidate, so an API change before Stability 2 is possible (F3); a C1 conformance job for two extra runtimes; the dev toolchain itself pulls 33 platform-specific native packages (F15) under L3's review.
- **Refresh conditions.** Revisit when any of these occurs: (a) a new Node LTS line or v24's end of life (yearly in October; F1); (b) `node:sqlite` or Node SEA reaches Stability 2 or changes API (OBS-L1-003); (c) Bun bundles its own SQLite on macOS by default, or its compatibility page marks `child_process`, `async_hooks` and `diagnostics_channel` fully implemented; (d) a change in Bun's ownership, licence or governance, or an Anthropic-side statement that departs from the 2025-12-02 post (OBS-L1-004); (e) Linux or Windows measurements contradict the macOS ranking (OBS-L1-001, OBS-L1-002); (f) a Zig, C or third-party helper offers a clearly smaller or already-audited enforcer (S3/S4); (g) pnpm, Bun or Turborepo change how the release-age floor is enforced.

## 10. Q-3 and thesis T9

### F23 — Q-3 is confirmed with S1's revision and two additions; T9 stays weakened, not refuted

**Claim:** Q-3 ("TS-first; native helpers allowed by ADR; Python only at interop edges") holds: every part's logic, including the local ledger store (`node:sqlite`, no native dependency, F3), process management (F14) and optional single-binary packaging (F5), can be TypeScript on Node; native code is needed for sandbox enforcement on Linux and Windows (S1 F26) and, on Node, for PTY allocation (F4), and both fit one ADR (§9, decision 7); thesis T9 ("TS-first is viable for systems layers") is marked **weakened**, unchanged from S1: TS-first is viable for the control plane and the local store, not for enforcement or terminal allocation, and even the TypeScript toolchain's fast paths are native binaries (F15).
**Status:** PARTIALLY VERIFIED
**Evidence class:** derivation
**Evidence:** F3, F4, F5, F14, F15, F18, F19; S1 §12 (F25, F26 and the per-OS table); `docs/planning/DECISIONS.md` Q-1 to Q-15 table (Q-3 text).
**Retrieved:** measurement and doc stamps as in the cited findings; DECISIONS.md read in the window 2026-10-22T02:04:28Z–02:07:04Z (heartbeats)
**Counter-evidence:** Bun's built-in PTY (F9) shows a runtime can remove the PTY's native-code need for its users, which would strengthen T9 on Bun; Linux and Windows were not measured; "Python only at interop edges" was not examined here (L2).
**Implication for the spec:** Q-3 confirmed with revision, stated as: "TypeScript on the Node LTS runtime for every part; native code only as ADR-approved, exec-boundary Rust helpers for OS enforcement and PTY allocation; Python at interop edges (L2)". O5 ratifies the wording; X3 records T9 as weakened with S1 and L1 as evidence.
**Outline delta:** CORRECTS OL-083 (Q-3 confirmed with revision) and OL-121 (T9 weakened; agrees with S1 F26); CONFIRMS OL-012 (single implementation language: TypeScript, with a runtime contract) and OL-124.

## 11. Steal / avoid / integrate

| A3 part | Steal | Avoid | Integrate | Source findings |
|---|---|---|---|---|
| `ledger` | One `node:` SQLite API across runtimes; record library version and pragmas at open | Assuming one SQLite build per platform under Bun (macOS system library) | `node:sqlite` (bundled in Node) | F3, F8, F12 |
| `sandbox` | Exec-wrapper helper that self-restricts, then `execve`s; reserved exit status for typed refusal | In-process N-API enforcement; helpers with a garbage-collected runtime when size and start-up matter | Rust helpers per OS, digest-pinned (S1's integrate column for `bwrap` and srt's pieces stands) | F18, F19 |
| `tools` (shell, interactive programs) | PTY allocation in the helper (openpty / ConPTY), runtime-neutral | `node-pty` as a hard dependency (broken macOS prebuild, no Linux prebuild, fails on Bun and Deno) | Bun's `Bun.Terminal` only as an optional adapter | F4, F9, F12 |
| `trust` / `distribution` | 7-day floor in committed workspace config; checksum-verified runtime archives; lockfile digests recorded in hex | Base64 integrity strings in committable paths of this repo (they tripped the sweep); unpinned base-runtime downloads (`deno compile` default) | pnpm `minimumReleaseAge` + exclude list reviewed by L3 | F13, F16 |
| `testkit` / L7 | Tests run on the shipped runtime; Turborepo cache for repeat runs | `bun test` as the only runner for a Node-reference product | Vitest; Bun/Deno conformance job at C1 | F15, F17 |
| `reference-agent` / L5 | Single-file CLI from the same Node LTS (`--build-sea`) | Shipping a Bun-compiled binary before L3/L4 rule on LGPL obligations | Node SEA, signed per platform | F5, F10, F21 |
| `sdk` / U1 | Publish compiled JS + `.d.ts`; no runtime-specific globals in core | Runtime type stripping on hot paths (+18 ms on Node) | — | F2, F11 |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Node release lines (v26 Current, v24 LTS, host v25), Bun and Deno on start-up, SQLite bindings, child processes and PTY, single-binary packaging, Windows support, ecosystem compatibility | §2–§5 (F1–F14) and the comparison table | answered — every performance cell measured on macOS arm64 (N ≥ 5); Windows support, Linux behaviour and ecosystem compatibility from official docs only (OBS-L1-001, OBS-L1-002) |
| 2 | Monorepo, build and test toolchain: pnpm + Turborepo vs Bun workspaces; Vitest vs `bun test` | §6 (F15–F17), §9 decision 6 | answered — two-package trial; Turborepo and Vitest exercised, their docs not read; type-check/build tooling not trialled |
| 3 | If native helpers are needed (S1): language (Rust/Go/Zig) and process boundary | §7 (F18–F19), §9 decision 7 | answered for Rust vs Go (measured) and the boundary (derivation on S1); Zig not evaluated (no toolchain on host); Linux and Windows helpers not built (S1r1, OBS-S1-002) |
| 4 | Bun ownership and licence risk; verify the acquisition and MIT claim against the announcement and the LICENSE at a pin; does it change the recommendation? | §8 (F20–F22) | answered — announcement and `LICENSE.md` at `bun-v1.4.3` read; MIT confirmed for Bun's own code, LGPL components found in the binary; recommendation unchanged; no Anthropic-side source read |
| A | Acceptance: measurements reproducible via a committed spike script | §0; sheet §4, §10; `spikes/L1-runtime-toolchain/README.md` | met, pending the coordinator's commit of the spike tree (recommended: commit `README.md`, `package.json`, `package-lock.json`, `run.mjs`, `inputs/`; `out/` and `node_modules/` stay ignored) |
| B | Acceptance: Q-3 implications stated | §10 (F23) | met |

Outline obligations: OL-012 (F1, F2, F3, F6, F23: TypeScript on a Node LTS runtime contract), OL-025 (Q-3 tested: F23), OL-063 (F5, F17: one repository, pnpm workspaces, packages published independently; single binary optional), OL-083 (F23: Q-3 confirmed with revision), OL-121 (F23: T9 weakened), OL-124 (F4, F18, F19: native helpers in Rust behind an exec boundary, PTY included; Python interop deferred to L2).

## What I did not examine

1. **Linux runs of every leg** (start-up, SQLite with Bun's bundled SQLite, spawn, PTY with a source-built `node-pty`, packaging, helper). Observation obligation OBS-L1-001 (owner L7; the coordinator may instead fold a subset into S1r1's runner if its contract allows).
2. **Windows runs of every leg** (Node SEA with `signtool`, Bun compile, `Bun.Terminal` over ConPTY, Deno compile, helper on Windows). Observation obligation OBS-L1-002, read out with OBS-S1-002 when a Windows 11 24H2+ machine is available.
3. **OS-cold start-up** (page cache dropped, Gatekeeper first-launch assessment). Out of scope: needs `sudo purge`, and the first-launch cost is one-off per install.
4. **Memory, garbage collection, long-running throughput and concurrency** for any runtime. Deferred to R2 (ledger append latency under load, OBS-R1-001) and L5 (deployment topologies).
5. **Start-up at realistic module-graph size** (a Heniochos-sized package set). Deferred to U1 and L7 once packages exist; refresh condition (a)/(e) in §9.
6. **Zig as a helper language.** Not evaluated (no Zig toolchain on the host). Out of scope for now; refresh condition (f) in §9 and S3 if a Zig enforcer is proposed.
7. **The real Linux helper's cost** (Landlock rules, seccomp install, `bwrap` namespaces). Deferred to S1r1.
8. **Deno-native SQLite and PTY modules, and Deno's permission model.** Out of scope: Deno is not proposed as the reference runtime and the core uses `node:` APIs (F12, F13).
9. **Bun's and Deno's issue trackers** for the `node-pty` hangs. Out of scope: `node-pty` is not recommended as a dependency (F4, F19).
10. **Turborepo and Vitest documentation, licences and governance.** Only exercised; the npm registry metadata read at 2026-10-22T02:15:01Z reports `MIT` for `turbo@2.11.8` and `vitest@5.0.4` (registry field, not a licence-file read). Deferred to L3 (licence allowlist).
11. **Alternatives to Turborepo and pnpm** (Nx, Moon, plain `pnpm -r`, npm or Yarn workspaces, `bun run --filter`). Deferred to L7.
12. **TypeScript type-checking and build tooling** (`tsc`, bundlers, declaration emit). Deferred to U1 and L7.
13. **Governance of Node and Deno** (foundation or company stewardship, release processes beyond the schedule). Out of scope beyond licence files; L4 if governance enters the risk register.
14. **An Anthropic-side confirmation of the Bun acquisition** (press release, filing). Observation obligation OBS-L1-004 (X5, event-driven).
15. **Notarization, Developer ID signing, Windows `signtool`, cross-compiled binaries.** Deferred to L5.
16. **Node's permission model** as defence-in-depth for the orchestrator. Read only the v26.12.0 page's introduction (`https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/permissions.md`, saved copy L8–L23, retrieved 2026-10-21T22:03:27Z: "does not protect against malicious code"); deferred to S3, consistent with S1 F25's counter-evidence.
17. **Python interop** ("Python only at interop edges"). Deferred to L2.
18. **What Node v24.22.1 and v26.12.1 fixed.** Only their `security: true` flags were read. Deferred to L3 with Open question 2.
19. **Ledger-scale SQLite behaviour** (millions of rows, WAL checkpointing, `PRAGMA fullfsync` on macOS). Deferred to R2 (OBS-R1-001).
20. **The pnpm settings page** `https://pnpm.io/settings` beyond its index and the dependency-resolution page; pnpm's build-script defaults (`allowBuilds`, `strictDepBuilds`) were seen only as index entries. Deferred to L3.

## Open questions

1. **Runtime-support contract (operator; proposed §Q row, id to be assigned).** Which runtimes does Heniochos support, and at which tier? Options as proposed: (a) Node LTS as the reference runtime (v26 from 2026-10-28, v24 until 2028-04-30), with a portable core and Bun/Deno conformance at C1 (ADR-L1-1, §9); (b) equal support for Node, Bun and Deno at C0; (c) Node only; (d) Bun as the reference runtime. Evidence: F1–F14, F17, F22. Blocks REQ-PLAT-100, REQ-PLAT-101 and REQ-PLAT-104.
2. **Release-age floor and runtime security releases (operator; proposed §Q row).** Q-6's 7-day floor, applied as written, held back Node v24.22.1 and v26.12.1, both flagged as security releases, at the run (F1). Should security releases of the runtime (and of dependencies with a published advisory) be exempt? Options as proposed: (a) no exemption: 7 days for everything; (b) exemption for releases flagged as security fixes, after a recorded review; (c) a shorter floor for security releases. L3 owns the detailed policy once the direction is set. Blocks REQ-PLAT-105 and REQ-PLAT-112 wording.
3. **LGPL obligations of a Bun-compiled distributable.** Does shipping a `bun build --compile` binary that statically links LGPL-2 JavaScriptCore/WebKit and LGPL-2.1 tinycc meet Heniochos's licence policy (F21)? Resolver: L3 and L4 (not an operator decision now; only relevant if L5 considers Bun-compiled artefacts).
4. **Who runs this spike's Linux legs** (OBS-L1-001): L7 in its CI design, or a scoped extension of S1r1's runner. Resolver: coordinator.
5. **Rust-only helpers or integrate srt's C `apply-seccomp`** (S1 open question 5). The exec-boundary contract (REQ-PLAT-108, REQ-PLAT-109) applies either way. Resolver: S3/S4.
6. **Is interactive PTY support C0 or C1** for the reference coding agent's shell tool? Resolver: K3 (tool system), with U2.

## Spec requirements emitted

Proposed until synthesis dispositions them; tier hypotheses are inputs to X4.

- REQ-PLAT-100 — Heniochos supports the Node.js LTS lines that are not end-of-life, with the newest LTS line as the reference runtime (v26 from 2026-10-28; v24 as the floor until 2028-04-30), and CI runs every part's tests on each supported line · fixture-verified → live-executed · C0 · F1, F2 (subject to Open question 1)
- REQ-PLAT-101 — Core parts use only `node:` built-ins, web-standard globals and curated npm packages; no `Bun.*` or `Deno.*` API appears in a core part, and runtime-specific features live in optional adapter packages, enforced by a CI check · fixture-verified · C0 · F9, F11, F12
- REQ-PLAT-102 — The local ledger store uses `node:sqlite` and records the SQLite library version (`sqlite_version()`) and the journal and `synchronous` settings it opened with in the run's metadata · fixture-verified · C0 · F3, F8, F12
- REQ-PLAT-103 — Every published package ships compiled JavaScript with `.d.ts` declarations and runs without runtime TypeScript type stripping · fixture-verified · C0 · F2
- REQ-PLAT-104 — A conformance job runs the core parts' tests on Bun (≥ 1.4) and Deno (≥ 2.9) and publishes a per-part compatibility matrix; neither runtime is required by any Heniochos component · fixture-verified · C1 · F7–F13, F22 (subject to Open question 1)
- REQ-PLAT-105 — The repository's committed workspace configuration sets a release-age floor of at least 7 days for the whole dependency tree (pnpm `minimumReleaseAge: 10080`); lockfile changes are resolved under it; exceptions only through a named exclude list reviewed under L3's policy; CI fails if the setting is absent · fixture-verified · C0 · F16 (exception wording subject to Open question 2)
- REQ-PLAT-106 — The monorepo uses pnpm workspaces, Turborepo for task orchestration and caching, and Vitest running on the reference Node LTS lines as the test runner · engineered · C0 · F15, F17
- REQ-PLAT-107 — Heniochos-built native helpers are small Rust executables (standard library first), built reproducibly per target, with each binary's digest recorded as provenance · engineered → fixture-verified · C0 for the Linux helper (alongside S1's C0 Linux backend requirement, measured by S1r1), C1 for Windows (Q-42) · F18, F19
- REQ-PLAT-108 — The orchestrator invokes a native helper only through an exec boundary: argv plus an inherited policy descriptor; the helper validates the policy, restricts itself, then `execve`s the target; on any failure it exits with a reserved status and a typed reason and the orchestrator refuses the command (fail closed) · fixture-verified → live-executed · C0 · F19 (S1 F25; Q-41)
- REQ-PLAT-109 — The helper protocol is versioned; before first use the orchestrator verifies the helper's digest and protocol version and refuses on mismatch; no environment variable or repository setting can override the helper's path or digest · fixture-verified · C0 · F19 (FND-S1-013)
- REQ-PLAT-110 — Interactive commands get a PTY from the native helper (openpty / ConPTY) or from an optional runtime adapter, never from a mandatory third-party PTY addon; when no PTY can be allocated the command is refused or run on pipes, and the choice is recorded on the run · fixture-verified · C1 · F4, F9 (tier subject to Open question 6)
- REQ-PLAT-111 — An optional single-file CLI is built with Node SEA (`--build-sea`) from the same Node LTS line and signed per platform; no Bun-compiled distributable ships until L3 and L4 rule on its LGPL obligations · engineered · C1 · F5, F10, F21
- REQ-PLAT-112 — Runtime archives and toolchain binaries used in CI and releases come from official release assets, are verified against the published checksums before use, and respect the release-age floor (with any exception from Open question 2 recorded) · fixture-verified · C0 · F1, F13

## Proposed register entries

Sources (pins and digests in hex; runtime archives as `name@version`):

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-L1-001,https://nodejs.org/dist/v26.12.0/node-v26.12.0-darwin-arm64.tar.gz,Node.js v26.12.0 macOS arm64 release archive (spike runtime),Node.js project,2026-10-21T22:01:26Z,node@v26.12.0 (nodejs/node@26e72d85a611e222e3f06025de8a3c496923bacd); archive sha256 2a154d4a5458930e0a2d6a1ecf64eddf5a2b3e1c13636b609c2ecb042e8c4553 = SHASUMS256.txt,measured-spike,"Version pin for A2 PIN-066 (tag v26.12.0); published 2026-10-14, exactly 7 days old at the run; run, not built from source"
SRC-L1-002,https://nodejs.org/dist/v24.22.0/node-v24.22.0-darwin-arm64.tar.gz,Node.js v24.22.0 macOS arm64 release archive (spike runtime; v24 LTS line),Node.js project,2026-10-21T22:01:26Z,node@v24.22.0 (nodejs/node@f14cd3aa7bf9ca8df2cc5b8bb14beb0f335b1d93); archive sha256 6a9724d9b50a5f22b4816cded441b5a8d9ddae546191a5e5b7efa5a5e2ee26d5 = SHASUMS256.txt,measured-spike,"Second Node line measured; not in the A2 manifest (PIN-066 covers v26); v24.22.1 (security) was inside the 7-day window and not used"
SRC-L1-003,https://github.com/oven-sh/bun/releases/download/bun-v1.4.3/bun-darwin-aarch64.zip,Bun 1.4.3 macOS arm64 release archive (spike runtime),Oven (oven-sh/bun),2026-10-21T22:01:26Z,bun@1.4.3 (oven-sh/bun@c6da4a4d3010e5553438c60f6bd76d981976867c = Bun.revision); archive sha256 80afd4c069b46a6fa8f3ec520bebc750a7843e4a8d5b9583d29ad436c00a3403 = release SHASUMS256.txt and GitHub asset digest,measured-spike,"Version pin for A2 PIN-067 (tag bun-v1.4.3); published 2026-10-10; run, not built"
SRC-L1-004,https://github.com/denoland/deno/releases/download/v2.9.7/deno-aarch64-apple-darwin.zip,Deno 2.9.7 macOS arm64 release archive (spike runtime),Deno project (denoland/deno),2026-10-21T22:01:26Z,deno@2.9.7 (denoland/deno@0c071246a412575e07423263404a5d13e7ed6aa2); archive sha256 5cd46d6268f6f78f5d88bdc7159d20bd44cdaa4b3303474839f87ec6fe7ae25c = release .sha256sum,measured-spike,"Version pin for A2 PIN-068 (tag v2.9.7); published 2026-09-17; v2.9.8 was inside the 7-day window"
SRC-L1-005,https://github.com/denoland/deno/releases/download/v2.9.7/denort-aarch64-apple-darwin.zip,denort 2.9.7 macOS arm64 base runtime for deno compile,Deno project (denoland/deno),2026-10-21T22:01:26Z,denort@2.9.7; archive sha256 b0a08debcba347f9bf2391ac0e12f99f27c7a375ad561baeccb35f01369acda4 = release .sha256sum,measured-spike,Used through DENORT_BIN so deno compile downloaded nothing
SRC-L1-006,npm:node-pty@1.1.0,node-pty package artifact (spike dependency),Microsoft (npm),2026-10-22T02:10:33Z,node-pty@1.1.0 shasum 161936d45a47751c2e3b694c365e73017417a887,measured-spike,"Published 2025-12-22; run, and tarball listing plus scripts/prebuild.js and scripts/post-install.js read; darwin spawn-helper stored 0644; prebuilds darwin and win32 only"
SRC-L1-007,npm:postject@1.0.0-alpha.6,postject package (Node 24 SEA injection; spike dependency),Node.js project (npm),2026-10-21T22:07:11Z,postject@1.0.0-alpha.6 shasum 9d022332272e2cfce8dea4cfce1ee6dd1b2ee135; transitive commander@9.5.0 shasum bc08d1eb5cedf7ccb797a96199d41c7bc3e60d30; node-pty dependency node-addon-api@7.1.1 shasum 1aba6693b0f255258a049d621329329322aad558,measured-spike,"Run, not read"
SRC-L1-008,docs/research/L1_artifacts/toolchain-lock-packages.csv,Toolchain trial package set (pnpm arm): 67 packages with sha512 in hex,Heniochos L1,2026-10-21T22:19:09Z,turbo@2.11.8 shasum 18455bd73c47984955587271330185725824e0d0; vitest@5.0.4 shasum bffa8d58f1d5cbeadc66d92a111a64603f2b44a6; full set in the CSV (generated pnpm-lock.yaml sha256 b5d5a9abc17375e43747a2f873aa4c864be17a461350cbdc75d985774a43f47e kept in gitignored out/),measured-spike,"Resolved under minimumReleaseAge 10080; run, not read; lockfile kept out of the committable tree because a base64 integrity string tripped the confidentiality sweep"
SRC-L1-009,docs/research/L1_artifacts/spike-runtime-toolchain.md,L1 spike measurement sheet (runtime-toolchain),Heniochos L1,2026-10-21T22:19:27Z,"spikes/L1-runtime-toolchain uncommitted WIP (tables from run.mjs sha256 3734339c6d11435bce673fbf7eb518e2273d1f23693fa8b20344575814e03ede; current run.mjs sha256 ab7a372bfb5ff63f8ae925aa9e6290b930a6725353fe98be726ebdf0a357afa8 after the lockfile-path edit)",measured-spike,"macOS 14.4 arm64 host only, under operator load; Linux and Windows not measured; tables independently recomputed from raw files by the recovery worker (0 mismatches)"
SRC-L1-010,https://bun.com/blog/bun-joins-anthropic,Bun is joining Anthropic,Bun (Jarred Sumner),2026-10-21T22:00:44Z,post dated 2025-12-02 (copy: docs/planning/work/L1/pages/bun-joins-anthropic.md),vendor-claim,Acquired party's own announcement; no Anthropic-side source read
SRC-L1-011,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/LICENSE.md,Bun LICENSE.md at bun-v1.4.3,Oven (oven-sh/bun),2026-10-21T22:00:44Z,tag bun-v1.4.3 (oven-sh/bun@c6da4a4d3010e5553438c60f6bd76d981976867c),official-docs,Licence file at the tag; re-fetched byte-identical 2026-10-22T02:07:04Z; legal effect of LGPL relinking for compiled apps not assessed
SRC-L1-012,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/bundler/executables.mdx,Bun docs: Single-file executable (at tag),Oven (oven-sh/bun),2026-10-21T22:03:59Z,tag bun-v1.4.3,official-docs,Cross-compiled and Windows binaries not built
SRC-L1-013,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/sqlite.mdx,Bun docs: SQLite (at tag),Oven (oven-sh/bun),2026-10-21T22:04:00Z,tag bun-v1.4.3,official-docs,Linux and Windows bundled-SQLite statements not measured
SRC-L1-014,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/child-process.mdx,Bun docs: Spawn incl. Terminal (PTY) (at tag),Oven (oven-sh/bun),2026-10-21T22:04:01Z,tag bun-v1.4.3,official-docs,ConPTY behaviour on Windows documented not measured
SRC-L1-015,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/nodejs-compat.mdx,Bun docs: Node.js compatibility and Node-API pages (at tag),Oven (oven-sh/bun),2026-10-21T22:04:10Z,tag bun-v1.4.3 (also docs/runtime/node-api.mdx retrieved 2026-10-21T22:04:11Z),official-docs,Vendor's own compatibility status; gaps not tested individually
SRC-L1-016,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/installation.mdx,Bun docs: Installation (at tag),Oven (oven-sh/bun),2026-10-21T22:04:10Z,tag bun-v1.4.3,official-docs,Windows requirement read; not run on Windows
SRC-L1-017,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/test/index.mdx,Bun docs: Test runner (at tag),Oven (oven-sh/bun),2026-10-21T22:04:02Z,tag bun-v1.4.3,official-docs,Lines 1-30 read for runtime and Jest-compatibility statements
SRC-L1-018,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/docs/runtime/bunfig.mdx,Bun docs: bunfig.toml and bun install minimum release age (at tag),Oven (oven-sh/bun),2026-10-21T22:04:11Z,tag bun-v1.4.3 (also docs/pm/cli/install.mdx at the same stamp),official-docs,Floor behaviour also measured (sheet §7.7)
SRC-L1-019,https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/single-executable-applications.md,Node.js docs: Single executable applications (v26.12.0),Node.js project,2026-10-21T22:03:26Z,tag v26.12.0 (also v24.22.0 page retrieved 2026-10-21T22:03:27Z),official-docs,Notarization and signtool steps not run
SRC-L1-020,https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/sqlite.md,Node.js docs: SQLite (v26.12.0),Node.js project,2026-10-21T22:03:26Z,tag v26.12.0 (also v24.22.0 page retrieved 2026-10-21T22:03:27Z),official-docs,Header and stability lines read; API reference not reviewed in full
SRC-L1-021,https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/typescript.md,Node.js docs: Modules: TypeScript (v26.12.0),Node.js project,2026-10-21T22:03:26Z,tag v26.12.0,official-docs,Type-stripping section read
SRC-L1-022,https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/child_process.md,Node.js docs: Child process (v26.12.0),Node.js project,2026-10-21T22:03:26Z,tag v26.12.0,official-docs,Searched for PTY support (none); spawn options read by S1 (F25)
SRC-L1-023,https://raw.githubusercontent.com/nodejs/node/v26.12.0/BUILDING.md,Node.js BUILDING.md: platform tiers (v26.12.0),Node.js project,2026-10-21T22:20:18Z,tag v26.12.0,official-docs,Platform list and tier definitions read
SRC-L1-024,https://raw.githubusercontent.com/nodejs/node/v26.12.0/LICENSE,Node.js LICENSE (v26.12.0),Node.js project,2026-10-21T22:11:37Z,tag v26.12.0,official-docs,MIT grant and dependency section headings read; individual third-party licences not reviewed
SRC-L1-025,https://raw.githubusercontent.com/nodejs/node/v26.12.0/doc/api/permissions.md,Node.js docs: Permissions (v26.12.0),Node.js project,2026-10-21T22:03:27Z,tag v26.12.0,official-docs,Introduction only (L8-L23); deferred to S3
SRC-L1-026,https://raw.githubusercontent.com/nodejs/Release/main/schedule.json,Node.js release schedule (JSON and README),Node.js Release Working Group,2026-10-21T22:10:44Z,nodejs/Release main at retrieval (README retrieved 2026-10-21T22:10:51Z); re-fetched byte-identical 2026-10-22T02:07:04Z,official-docs,"Dates subject to change; README status column lags the JSON for v24"
SRC-L1-027,https://nodejs.org/dist/index.json,Node.js release index,Node.js project,2026-10-21T22:00:01Z,undated index (copy: docs/planning/work/L1/pages/node-dist-index.json),official-docs,Release dates and security flags read for v24.22.x and v26.12.x
SRC-L1-028,https://raw.githubusercontent.com/denoland/deno/v2.9.7/LICENSE.md,Deno LICENSE.md at v2.9.7,Deno project (denoland/deno),2026-10-21T22:11:37Z,tag v2.9.7 (denoland/deno@0c071246a412575e07423263404a5d13e7ed6aa2),official-docs,MIT text only; third-party notices not reviewed
SRC-L1-029,https://docs.deno.com/runtime/reference/cli/compile/,Deno docs: deno compile,Deno project,2026-10-21T22:04:33Z,undated website page (copy: docs/planning/work/L1/pages/deno-docs-cli-compile.md),official-docs,Website docs not at the tag
SRC-L1-030,https://docs.deno.com/runtime/fundamentals/node/,Deno docs: Node and npm compatibility,Deno project,2026-10-21T22:20:27Z,undated website page (copy: docs/planning/work/L1/pages/deno-docs-fundamentals-node.md),official-docs,Compatibility percentage is the vendor's own and refers to Deno 2.8
SRC-L1-031,https://docs.deno.com/runtime/getting_started/installation/,Deno docs: Installation,Deno project,2026-10-21T22:20:42Z,undated website page (copy: docs/planning/work/L1/pages/deno-docs-installation.md),official-docs,Platform and Windows-version statements only
SRC-L1-032,https://pnpm.io/settings/dependency-resolution,pnpm docs: Dependency resolution settings (minimumReleaseAge),pnpm,2026-10-21T22:19:35Z,undated website page (copy: docs/planning/work/L1/pages/pnpm-settings-dependency-resolution.md),official-docs,minimumReleaseAge and exclude sections read; host pnpm is 10.32.1 (default 0)
SRC-L1-033,https://registry.npmjs.org/turbo,npm registry metadata for turbo and vitest (publish times; licence field),npm registry,2026-10-22T02:15:01Z,turbo 2.11.8 and 2.11.10; vitest 5.0.4 and 5.0.5 (also https://registry.npmjs.org/vitest),official-docs,Registry time and license fields only; packages' own docs and licence files not read
```

Findings (F1–F23; 20 VERIFIED, 3 PARTIALLY VERIFIED):

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-L1-001,L1,major,"Node v26 becomes active LTS on 2026-10-28 (EOL 2029-04-30) and v24 is in Maintenance until 2028-04-30; the Q-6 7-day floor held back two Node security releases (v24.22.1, v26.12.1) at the run",open,Supported-runtime contract should name LTS lines; floor exemption for runtime security releases needs an operator ruling (F1),U1; L3 (REQ-PLAT-100; REQ-PLAT-112); proposed §Q (Open questions 1-2),docs/research/L1_ts_runtime_toolchain.md#F1
FND-L1-002,L1,minor,"Node starts a trivial script in about 22-23 ms; running .ts directly adds about 18 ms (type stripping, stable since v24.12/v25.2); compile caches inert at this size",open,Ship compiled JS plus .d.ts; per-process JS wrappers cost about 22 ms on Node (F2),U1 (REQ-PLAT-103),docs/research/L1_ts_runtime_toolchain.md#F2
FND-L1-003,L1,major,"node:sqlite runs unflagged and without warning on Node 24.22 and 26.12 (Stability 1.2 release candidate), bundles SQLite 3.53.4/3.54.0 and gave the best commit throughput measured (67-69k autocommits/s NORMAL; about 24k FULL)",open,The local ledger store needs no third-party native dependency; release-candidate status needs a re-check per LTS (F3),R2 (REQ-PLAT-102); OBS-L1-003,docs/research/L1_ts_runtime_toolchain.md#F3
FND-L1-004,L1,major,"Node has no built-in PTY; node-pty 1.1.0's macOS prebuild fails as published (spawn-helper stored 0644, not fixed by its install scripts) and the tarball has no Linux prebuild; it works on Node after chmod (29-30 ms)",open,PTY on Node needs native code; a third-party addon conflicts with a curated no-install-scripts posture; put PTY in the helper (F4),K3; S3 (REQ-PLAT-110),docs/research/L1_ts_runtime_toolchain.md#F4
FND-L1-005,L1,minor,"Node SEA via --build-sea (v25.5+) produced a working 139.8 MiB signed binary that starts as fast as plain Node (26.0 vs 26.2 ms); Node 24 needs postject (116.6 MiB); SEA is Stability 1.1 Active development",open,Optional single-file CLI path that keeps one runtime and SQLite build; C1 while not stable (F5),L5; U2 (REQ-PLAT-111),docs/research/L1_ts_runtime_toolchain.md#F5
FND-L1-006,L1,info,"Node v26.12.0 lists Windows x64 and macOS arm64 at Tier 1 and Windows arm64 at Tier 2; Node is MIT with bundled third-party licences (forge NOASSERTION)",open,No licence obstacle to Node; L3 reviews bundled licences for any SEA artefact (F6),L3; L5,docs/research/L1_ts_runtime_toolchain.md#F6
FND-L1-007,L1,minor,"Bun starts fastest: 4.9 ms trivial, 4.4 ms .ts, 9.4 ms imports; compiled binary 10.1 ms (7.6 ms with --bytecode)",open,Start-up lead matters only on per-process paths; reason to keep core runnable on Bun (F7),U1 (REQ-PLAT-104),docs/research/L1_ts_runtime_toolchain.md#F7
FND-L1-008,L1,major,"On macOS Bun's bun:sqlite and node:sqlite use Apple's system SQLite 3.43.2 (persistent WAL, no extensions), giving about half Node's single-commit throughput; Linux and Windows bundle Bun's own SQLite per docs (not measured)",open,A Bun-hosted ledger would vary its SQLite build by OS; record library version at open (F8),R2 (REQ-PLAT-102); OBS-L1-001,docs/research/L1_ts_runtime_toolchain.md#F8
FND-L1-009,L1,minor,"Bun.spawn({ terminal }) gave a TTY with size in 36 ms out of the box and is documented on Windows via ConPTY (with caveats); node-pty hangs under Bun",open,Only built-in PTY among the runtimes; usable only as an optional adapter in a portable core (F9),K3 (REQ-PLAT-110),docs/research/L1_ts_runtime_toolchain.md#F9
FND-L1-010,L1,minor,"bun build --compile produced the smallest working binary (67.6 MiB, 0.15 s build), cross-compiles to eight targets including Windows, embeds bun:sqlite and .node addons",open,Smallest single-file CLI but ships Bun's engine and LGPL components (F10; F21),L5 (REQ-PLAT-111),docs/research/L1_ts_runtime_toolchain.md#F10
FND-L1-011,L1,minor,"Bun 1.4.3's own compatibility page marks node:child_process, async_hooks (createHook stubs), diagnostics_channel (missing built-in channels), inspector, node:test and crypto (BoringSSL) partial; Node-API reimplemented; Windows 10 1809+",open,Context propagation and IPC are the partial areas; test before calling Bun supported (F11),T1; U1 (REQ-PLAT-104),docs/research/L1_ts_runtime_toolchain.md#F11
FND-L1-012,L1,minor,"Deno 2.9.7 starts in 7.6 ms (19.3 ms imports); its node:sqlite (3.53.2) is close to Node on commits but slowest on reads; node-pty fails; the same node:sqlite code ran unchanged on Node, Bun and Deno",open,The ledger store can be runtime-portable through node: APIs alone (F12),R2; U1 (REQ-PLAT-101; REQ-PLAT-102),docs/research/L1_ts_runtime_toolchain.md#F12
FND-L1-013,L1,minor,"deno compile built a working 129.2 MiB binary (20.6 ms start-up) and cross-compiles to six targets, but downloads its base runtime from dl.deno.land unless DENORT_BIN is set; Deno claims over 75% of Node's test suite (2.8); Node-API needs local node_modules and --allow-ffi",open,Any Deno packaging must pin and verify denort; Deno support means testing the node:-only core (F13),L3; L5 (REQ-PLAT-112),docs/research/L1_ts_runtime_toolchain.md#F13
FND-L1-014,L1,info,"Spawn latency is runtime- and API-independent (0.50-0.54 ms per spawn across Node 24/25/26, Bun and Deno)",open,Process management does not separate the runtimes; no budgeting needed (F14),budget; K1,docs/research/L1_ts_runtime_toolchain.md#F14
FND-L1-015,L1,minor,"Toolchain trial: Bun install 5.3 ms vs pnpm offline frozen install 246 ms; bun test 6.4 ms vs Vitest 881 ms; Turborepo cache hit 160 ms vs 1.42 s forced; pnpm arm resolves 67 packages, 33 platform-specific native",open,Bun is the faster dev loop; the pnpm arm's native dev-dependencies enter L3's supply-chain scope (F15),L7; L3 (REQ-PLAT-106),docs/research/L1_ts_runtime_toolchain.md#F15
FND-L1-016,L1,major,"pnpm (minimumReleaseAge 10080) and Bun (minimumReleaseAge 604800) both enforce the 7-day floor across the tree and refused turbo@2.11.10; neither enforces it by default in the versions used (pnpm 10 default 0; Bun default null)",open,Floor must be committed configuration with a reviewed exclude list (F16),L3 (REQ-PLAT-105); confirms Q-6 hypothesis,docs/research/L1_ts_runtime_toolchain.md#F16
FND-L1-017,L1,major,"Toolchain recommendation: pnpm workspaces + Turborepo + Vitest on Node, because bun test runs tests in the Bun runtime rather than the Node runtime Heniochos ships; Bun and Deno as an extra conformance job",open,Tests must run on the shipped runtime (F17),L7; U1 (REQ-PLAT-106; REQ-PLAT-104),docs/research/L1_ts_runtime_toolchain.md#F17
FND-L1-018,L1,minor,"A std-only exec wrapper adds about 0.77 ms per command and is 312 KiB in Rust, versus about 1.21 ms and 1.6 MiB in Go; Zig not measured",open,Helper overhead is negligible; size and overhead favour Rust (F18),S3; S1r1 (REQ-PLAT-107),docs/research/L1_ts_runtime_toolchain.md#F18
FND-L1-019,L1,major,"Native helpers: std-first Rust executables behind an exec boundary (argv plus policy descriptor; self-restrict then execve; reserved exit status and typed refusal; versioned protocol; digest not overridable); PTY in the helper; no N-API addon for enforcement or PTY",open,Self-applied kernel restrictions would confine the orchestrator; addons proved fragile across runtimes and install policies (F19; S1 F25-F26),S3; S4; K3 (REQ-PLAT-107; REQ-PLAT-108; REQ-PLAT-109; REQ-PLAT-110),docs/research/L1_ts_runtime_toolchain.md#F19
FND-L1-020,L1,minor,"Bun's own announcement (2025-12-02) states Anthropic acquired Bun, that Bun stays open source and MIT with the same team, and that it powers Claude Code and the Claude Agent SDK",open,Confirms landscape §1 finding 6 at vendor-claim level; no Anthropic-side source read (F20),X5; OBS-L1-004,docs/research/L1_ts_runtime_toolchain.md#F20
FND-L1-021,L1,major,"Bun LICENSE.md at bun-v1.4.3: Bun's own code is MIT, but Bun statically links LGPL-2 JavaScriptCore/WebKit and LGPL-2.1 tinycc (zstd dual BSD/GPLv2), so a distributed Bun-compiled executable carries LGPL obligations; corrects the landscape's unqualified 'Bun stays MIT'",open,Licence boundary read per CONVENTIONS §8.6 for a NOASSERTION repo (F21),L3; L4; landscape §1 finding 6 addendum (REQ-PLAT-111),docs/research/L1_ts_runtime_toolchain.md#F21
FND-L1-022,L1,minor,"Bun's ownership and licence do not change the Node-reference recommendation; they add a neutrality consideration (Anthropic's Claude Agent SDK is a first-class hosted participant, Q-21 G1-4) and LGPL obligations for compiled distribution",open,"Runtime choice rests on SQLite consistency, portability, reference behaviour and testing on the shipped runtime (F22)",Proposed §Q (Open question 1); X5 risk register,docs/research/L1_ts_runtime_toolchain.md#F22
FND-L1-023,L1,major,"Q-3 confirmed with revision (TypeScript on the Node LTS runtime for every part; ADR-approved Rust exec-boundary helpers for OS enforcement and PTY; Python at interop edges per L2); thesis T9 weakened, unchanged from S1",open,Control plane and local store are TS-viable; enforcement and PTY need native code (F23),OUTLINE_TRACE OL-012; OL-025; OL-083; OL-121; OL-124; X3; O5,docs/research/L1_ts_runtime_toolchain.md#F23
```

Observation obligations:

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-L1-001,"Do the macOS rankings hold on Linux: start-up, node:sqlite and bun:sqlite throughput (Bun's bundled SQLite), spawn, PTY (Bun.Terminal; node-pty built from source), Node SEA, bun compile, deno compile and the Rust/Go helper overhead?",L7 (or a scoped S1r1 extension; coordinator decides),When L7 sets up CI or S1r1's runner is available,"Re-run spikes/L1-runtime-toolchain legs (Linux port of run.mjs) on a native Linux host at N >= 5 per condition; sheet addendum",live-executed acceptance of REQ-PLAT-100 and REQ-PLAT-102 on Linux,L1 sheet addendum,open
OBS-L1-002,"On Windows 11 24H2+: does Node SEA (with signtool), Bun compile, Bun.Terminal over ConPTY and a Rust helper behave as documented, and at what start-up and spawn cost?",S3 with L5,When a Windows 11 24H2+ machine is available (with OBS-S1-002),Windows run of the spike legs at N >= 5 per condition; sheet addendum,live-executed acceptance of REQ-PLAT-110 and REQ-PLAT-111 on Windows; REQ-SEC-111,L1 sheet addendum,open
OBS-L1-003,"Has node:sqlite (and Node SEA) reached Stability 2 on an LTS line, and did any API change since v26.12.0 affect the ledger store or the single-binary path?",R2,At each Node LTS promotion (next 2027-10-20),Node docs at the new LTS tag (sqlite.md and single-executable-applications.md stability lines and changes),REQ-PLAT-102; REQ-PLAT-111,R2 note or L1 addendum,open
OBS-L1-004,"Has Bun's ownership, licence or governance changed since the 2025-12-02 announcement (Anthropic-side statement, relicensing, LICENSE.md change at a new tag)?",X5,X5 refresh; event-driven per CONVENTIONS §10 (acquisition or relicence),Anthropic-side source and LICENSE.md at the newest Bun tag compared with bun-v1.4.3,REQ-PLAT-104 secondary-runtime status,X5 risk register,open
```

Resource log (both L1 worker windows):

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
L1,elapsed_minutes,50,,actual,"Both L1 worker windows: first worker 2026-10-21T21:59:24Z-~22:23Z (about 24 min; runs, sheet and skeleton; stopped on a usage-quota error) + recovery worker (about 27 min) 2026-10-22T01:58:25Z-2026-10-22T02:25:18Z (heartbeats in docs/planning/work/L1/progress.md); includes the 7-minute main spike run and the toolchain runs",2026-10-22T02:25:18Z
L1,inference_usd,,USD,not-measured,"Model usage of both L1 worker contexts is not metered in this session; blank is unknown, never zero",2026-10-22T02:25:18Z
L1,other_usd,0,USD,actual,"L1 spike runtime-toolchain: local only (macOS host); official runtime archives, npm packages and host toolchains; no paid calls or services; cost 0 local",2026-10-21T22:19:27Z
```

## Addendum 2026-10-26 — Reading the macOS FULL measurements

Recorded 2026-10-26T18:47:50Z by the coordinator. F3 and the original measurement sheet remain unchanged. F3 already states that its macOS FULL arm did not enable `fullfsync`; its throughput is therefore not a measured power-loss-durable commit rate and cannot establish the durable append target. The accepted ledger note, `docs/design/R2_ledger_design.md` F3/F21 and REQ-RUN-205, requires WAL/FULL plus macOS `fullfsync=ON` for the host-durable profile; the deployment note, `docs/design/L5_deployment_topologies.md` §4.1, adds effective-setting readback. Their requirements are design and prior-program evidence, not a new measurement. The macOS cost and target remain open under OBS-R2-002 and L7. This discharges only the coordinator annotation in FND-R2-003.
