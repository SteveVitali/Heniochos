# spikes/R4-snapshot-cadence — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/R4_artifacts/spike-snapshot-cadence.md`.

- **Owning unit:** `R4` (`docs/design/R4_recovery_fork_replay.md`)
- **Question:** For long runs, which P-replay snapshot cadence keeps resume time under a stated target (50 ms at the median, 100 ms at the maximum) while keeping projection storage linear in run length, comparing full replay against snapshot cadences K in {10, 50, 1000} steps on fixture runs of 500, 2,000 and 4,000 steps (OBS-R1-004)?
- **Budget:** local only, $0. No network, no paid calls, no Docker.
- **Credentials (names only):** none.

## Layout

```
spikes/R4-snapshot-cadence/
  README.md          this file
  package.json       "private": true, name "@spike/r4-snapshot-cadence", no dependencies (node: built-ins only), not a workspace member
  run.mjs            single entry point: builds the three runs, writes snapshots per policy, measures resume in fresh child processes
  resume.mjs         one resume in a fresh process (spawned by run.mjs with an explicit environment allowlist)
  lib/canon.mjs      PRNG, canonical JSON, SHA-256
  lib/workload.mjs   deterministic synthetic coding run (R2 F11 event mix)
  lib/fold.mjs       the P-replay fold in two snapshot shapes (bounded, full) and the chain link
  lib/store.mjs      node:sqlite store (R2's normalized event row plus a snapshot projection table)
  inputs/workload.json  sizes, lengths, cadences, shapes, target, repetitions
  out/               raw outputs and the SQLite files (gitignored)
```

No lockfile: the spike has no dependencies.

## Run

```sh
# from the repo root; Node v26.12.0 from L1's verified install (any Node >= 24 with node:sqlite works)
~/heniochos-audits/_tools/L1/node-v26.12.0-darwin-arm64/bin/node --no-warnings spikes/R4-snapshot-cadence/run.mjs
# options: --reps 7 --warmups 2 --steps 500,2000,4000
```

## Rules

1. No secrets are used; child processes get an explicit environment allowlist (PATH, HOME).
2. The workload is deterministic (seeded); every repetition reads the same stored run.
3. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path. The
   coordinator decides at acceptance whether to commit the tree (`out/` and `node_modules/` are
   gitignored). Deleting the tree must lose nothing a note needs.
