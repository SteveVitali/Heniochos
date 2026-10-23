# spikes/E2-power-sim — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet `docs/design/E2_artifacts/spike-power-sim.md`.

- **Owning unit:** `E2` (`docs/design/E2_experiment_engine.md`)
- **Question:** Under declared assumptions about paired, replicated agent trials, which tests keep their error rate, how much power does the experiment engine's analysis have, and what does the S-d compaction comparison across three models cost at list prices?
- **Budget:** local only, $0. No network access, no model calls.
- **Credentials (names only):** none.

## Layout

```
spikes/E2-power-sim/
  README.md          this file
  package.json       "private": true, name "@spike/e2-power-sim", no dependencies, no workspaces
  run.mjs            single entry point; writes raw output to out/
  lib/stats.mjs      PRNG, sign-flip and trial-label permutation tests, Holm, four-outcome verdict
  lib/dgm.mjs        data-generating model (case difficulty, case-by-arm interaction, missingness)
  lib/cost.mjs       per-trial token and cost model of a compaction-forcing coding trial
  inputs/params.json every assumption and list price used
  out/               raw outputs (gitignored)
```

No lockfile: the spike has no dependencies.

## Run

```sh
# from the repo root; Node 22 or later; about three minutes on the host recorded in the sheet
node spikes/E2-power-sim/run.mjs --part all        # or typeI | power | exact | family | peek | missing | cost | obligations
```

## Rules

1. No secrets are read or needed; the spike makes no network call.
2. Every random stream is seeded from `inputs/params.json`; a re-run reproduces the numbers exactly.
3. Results are cited from the measurement sheet, never from this code.
