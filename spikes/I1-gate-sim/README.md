# spikes/I1-gate-sim — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet `docs/design/I1_artifacts/spike-gate-sim.md`.

- **Owning unit:** `I1` (`docs/design/I1_promotion_pipeline.md`)
- **Question:** Under declared assumptions about paired, replicated agent trials, how often do five promotion gates (naive mean delta, single-sample keep, dev-split confirmation, holdout confirmation with K = 3, holdout confirmation with K = 1) promote a candidate that is no better, harmful or overfit to the development cases, and how often do they miss a real improvement?
- **Budget:** local only, $0. No network access, no model calls.
- **Credentials (names only):** none.

## Layout

```
spikes/I1-gate-sim/
  README.md          this file
  package.json       "private": true, name "@spike/i1-gate-sim", no dependencies, no workspaces
  run.mjs            single entry point; data-generating model, gates, sign-flip test; writes raw output to out/
  inputs/params.json every assumption used
  out/               raw outputs (gitignored)
```

No lockfile: the spike has no dependencies.

## Run

```sh
# from the repo root
node spikes/I1-gate-sim/run.mjs --reps 2000
node spikes/I1-gate-sim/run.mjs --reps 2000 --seed 4242
```

## Rules

1. No secrets are read; the spike makes no network call.
2. Every number in `inputs/params.json` is a declared assumption, not a measurement of an agent.
3. Deleting this tree loses nothing the note depends on: results are copied into the sheet.
