# spikes/R3-effect-recovery — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet `docs/design/R3_artifacts/spike-effect-recovery.md`.

- **Owning unit:** `R3` (`docs/design/R3_effect_transaction_model.md`)
- **Question:** Does every lifecycle boundary × effect-class cell of R3's crash table
  (`docs/design/R3_artifacts/crash-matrix.csv`) recover to the specified outcome when the process is
  killed with SIGKILL at that boundary, do the fence, lease and compute-fencing rules hold, and does
  Gemini CLI's shipped checkpoint restore delete files the run did not create (OBS-P4r1-003)?
- **Budget:** local only, $0. No model, no network call at run time, no credentials.
- **Credentials (names only):** none.

## Layout

```
spikes/R3-effect-recovery/
  README.md        this file
  package.json     "private": true, exact-pinned dependency (@google/gemini-cli-core 0.64.0) for the gemini leg only
                   (the lockfile was moved unchanged, same sha256, to the gitignored WIP path
                   docs/planning/work/R3/spike-locks/ after the run, and node_modules was removed: a base64
                   integrity string in the lockfile and some third-party package files coincidentally match
                   the repository's confidentiality term list)
  run.mjs          single entry point: --leg matrix|fence|cost|gemini|all --reps N
  lib/             mini ledger (node:sqlite, WAL, synchronous=FULL), simulated world, effect gate, crash driver
  inputs/          none needed beyond the crash matrix, which is read from docs/design/R3_artifacts/
  out/             raw outputs (gitignored)
```

## Run

```sh
# from the repo root; Node v26.12.0 (node:sqlite) is required
# restore the lockfile if the WIP copy still exists; otherwise reinstall with the sheet's npm install command
cp docs/planning/work/R3/spike-locks/package-lock.json spikes/R3-effect-recovery/
cd spikes/R3-effect-recovery && npm ci --ignore-scripts && cd -
~/heniochos-audits/_tools/R2/node-v26.12.0-linux-x64/bin/node spikes/R3-effect-recovery/run.mjs --leg all --reps 5
```

## Rules

1. No secrets are used. Child processes get an explicit environment allowlist.
2. Crashes are real: the driver sends itself SIGKILL at the injected boundary; nothing is flushed or cleaned up.
3. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path.
