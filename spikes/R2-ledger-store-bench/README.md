# spikes/R2-ledger-store-bench — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/R2_artifacts/spike-ledger-store-bench.md`.

- **Owning unit:** `R2` (`docs/design/R2_ledger_design.md`)
- **Question:** What append and read throughput and latency (p50, p99) and what bytes per event does the
  proposed run ledger show on embedded SQLite (`node:sqlite`), Postgres 16 and a file arm, for a realistic
  200-step coding run with content offload, and what do the envelope layout, commit grouping, encryption,
  hash chaining, request-body chunking, durability setting, directive events and concurrency each cost?
  Do the fence, dense positions, intent uniqueness, chain, directive replay check and crypto-erasure work?
- **Budget:** local only, $0. No paid calls; no network service beyond 127.0.0.1.
- **Credentials (names only):** none.

## Layout

```
spikes/R2-ledger-store-bench/
  README.md          this file
  package.json       "private": true, exact-pinned pg@8.23.1, no workspaces
  package-lock.json  committed (installed with npm install --before=2026-10-15T00:00:00Z)
  run.mjs            entry point: all conditions, 1 warm-up + N replicates, fresh process and store each
  bench.mjs          one condition x one replicate (or one concurrent writer, or the mechanism checks)
  summarize.mjs      out/raw.jsonl -> out/summary.json + out/summary.md
  pg-up.sh, pg-down.sh   throwaway Postgres 16 cluster outside the repo, 127.0.0.1:55432
  lib/               workload generator, encoder (envelopes, content, chain), three store adapters
  inputs/            workload.json (sizes), conditions.json (29 conditions)
  out/               raw outputs (gitignored)
```

## Run

```sh
# from the repo root; runtimes and data live outside the repo (defaults below)
export R2_TOOLS=~/heniochos-audits/_tools/R2          # node-v26.12.0-linux-x64/, node-v24.22.0-linux-x64/, data/
bash spikes/R2-ledger-store-bench/pg-up.sh            # needs the postgresql-16 binaries and root (runs initdb as postgres)
(cd spikes/R2-ledger-store-bench && npm ci --ignore-scripts)
$R2_TOOLS/node-v26.12.0-linux-x64/bin/node spikes/R2-ledger-store-bench/run.mjs --reps 5
$R2_TOOLS/node-v26.12.0-linux-x64/bin/node spikes/R2-ledger-store-bench/summarize.mjs
bash spikes/R2-ledger-store-bench/pg-down.sh --delete
```

## Rules

1. No secrets are used; child processes get an explicit environment allowlist (PATH, HOME, R2_PG_PORT).
2. The workload is deterministic (seeded); every condition writes the same logical run.
3. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path. The
   coordinator decides at acceptance whether to commit the tree (with its lockfile; `out/` and
   `node_modules/` are gitignored). Deleting the tree must lose nothing a note needs.
