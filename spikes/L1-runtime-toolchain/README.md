# spikes/L1-runtime-toolchain — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/research/L1_artifacts/spike-runtime-toolchain.md`.

- **Owning unit:** `L1` (`docs/research/L1_ts_runtime_toolchain.md`)
- **Question:** On one macOS arm64 host, how do Node v26.12.0, Node v24.22.0, Bun 1.4.3 and Deno 2.9.7 (plus the host's Node v25.2.1 as a reference) compare on start-up, SQLite, child-process spawn and PTY, single-binary packaging, the cost of an exec-boundary native helper (Rust vs Go), and a two-package pnpm + Turborepo + Vitest vs Bun workspaces + `bun test` trial?
- **Budget:** local only, $0. No paid legs.
- **Credentials (names only):** none. `run.mjs` never reads `.env`; every child gets an explicit environment allowlist.

## Layout

```
spikes/L1-runtime-toolchain/
  README.md          this file
  package.json       "private": true, name "@spike/l1-runtime-toolchain", exact-pinned deps, no workspaces
  package-lock.json  committed (reproducibility); checked clean against the repository sweeps
  run.mjs            single entry point; writes to out/
  inputs/            small hand-written inputs only (scripts, Rust and Go helper sources, toolchain workspace)
  out/               raw outputs, caches, built binaries and generated lockfiles (gitignored)
```

Generated lockfiles of the toolchain trial (`pnpm-lock.yaml`, `bun.lock`) are written to and read
from `out/toolchain-locks/`, never `inputs/`: pnpm's base64 `integrity` strings can trip the
repository's text sweeps. A fresh checkout therefore re-resolves the trial's tree on its first run,
under the 7-day release-age floor configured in `inputs/toolchain-ws/pnpm-workspace.yaml` and
`bunfig.toml`. The tree that was measured is listed (name, version, platform, sha512 in hex) in
`docs/research/L1_artifacts/toolchain-lock-packages.csv`; compare a re-resolved lockfile against it.
`inputs/helper-rs/Cargo.lock` has no dependencies and no digests.

## Prerequisites

- Official runtime archives unpacked under `~/heniochos-audits/_tools/L1/` (override with `L1_TOOLS`),
  verified against the published checksums listed in the sheet §2: Node v26.12.0 and v24.22.0
  (darwin-arm64), Bun 1.4.3 (darwin-aarch64), Deno 2.9.7 and `denort` 2.9.7 (aarch64-apple-darwin).
- Host tools: a Node to run the harness (the measured run used v25.2.1), pnpm 10.32.1 at
  `/opt/homebrew/bin/pnpm` (override with `L1_PNPM`), cargo/rustc, go, `/usr/bin/codesign`.
- macOS arm64. Linux and Windows are not supported by this script.

## Run

```sh
# from the repo root
cd spikes/L1-runtime-toolchain && npm ci --ignore-scripts && cd -
node spikes/L1-runtime-toolchain/run.mjs --reps 20 --sqlite-reps 5   # env, startup, sqlite, spawn, pty, package, helper
node spikes/L1-runtime-toolchain/run.mjs --only toolchain --reps 20  # toolchain trial (N = 5); network for the first resolve and the floor check
```

Raw rows are appended to `out/<section>-raw.jsonl`; delete `out/` (or the section's files) before
a fresh run. The PTY section temporarily makes `node-pty`'s prebuilt `spawn-helper` executable and
restores its mode afterwards.

## Rules

1. No secrets: none are needed; never pass any as CLI arguments or write them to `out/`.
2. Every child runs under a `spawnSync` timeout (30 s to 600 s by section).
3. Before copying anything from `out/` into `_artifacts/`, run
   `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` and
   `bash docs/planning/tools/confidentiality-sweep.sh`.
4. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path. The
   coordinator decides at acceptance whether to commit the tree (with `package-lock.json`; `out/`
   and `node_modules/` are gitignored). Deleting the tree must lose nothing a note needs.
