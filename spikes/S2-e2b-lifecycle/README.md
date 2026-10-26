# spikes/S2-e2b-lifecycle — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/S2_artifacts/spike-e2b-lifecycle.md`.

- **Owning unit:** `S2` (`docs/design/S2_remote_sandbox_manifest.md`)
- **Question:** On one remote backend's free tier (E2B), does the provider lifecycle create → exec → snapshot or pause → restore → teardown work as the provider interface assumes, which compute-fencing and write-log primitives does it offer a takeover (OBS-R3-002), what does its own egress control enforce, and can a remote placement reach a host-side broker over the harness's own control channel with no inbound connectivity?
- **Budget:** S2 allocation USD 15 (Q-17); this leg's pre-flight worst case USD 2.25 (`budget-status.mjs --plan S2=2.25` exit 0); E2B Hobby free-tier credit counted at list price (Q-26). Paid legs need Q-24 `provided: yes` (E2B: yes).
- **Credentials (names only):** `E2B_API_KEY`, loaded from the gitignored repo-root `.env`, used only by the SDK in the host process. **The sandbox receives no credentials.**
- **Dependencies:** `e2b@2.56.0` (exact pin; published 2026-10-13, at least 7 days before the run; `dist.shasum` `da1de84bd1d0d6d32ba2dafcc955d856e2e1d737`); transitive packages resolved with `--before=2026-10-19T00:00:00Z`. Lockfile `package-lock.json` sha256 `5b24484d48bff67a4b890a45e15f8d3b1f42a22a60e9181cd15df1b64c32e7d0` (the confidentiality term grep over it printed nothing).

## Layout

```
spikes/S2-e2b-lifecycle/
  README.md          this file
  package.json       "private": true, exact-pinned e2b, not a workspace member
  package-lock.json  kept for reproducibility
  run.mjs            single entry point: caps, cost meter, probes, mock host broker, verified teardown
  analyze.mjs        summarises out/results-*.json for the sheet
  inputs/relay.py    in-sandbox loopback relay carried over the command's stdin/stdout (no credentials)
  out/               raw outputs (gitignored): results-<run>.json, spend.json
```

## Run

```sh
# from the repo root
cd spikes/S2-e2b-lifecycle && npm ci --ignore-scripts && cd -
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --dry                 # no sandbox; checks list access
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --reps 3 --tier-probe
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --egress-only --reps 3
node spikes/S2-e2b-lifecycle/analyze.mjs
```

## Rules

1. Secrets only via environment variables; never as CLI arguments, never logged, never in `out/`; nothing secret is sent into any sandbox (its `envs` carry only non-secret tags).
2. Hard caps in code: at most 20 sandboxes per invocation, a 180 s E2B timeout per sandbox (E2B kills it even if this process dies), a 120 s resume margin, a 15 min wall clock, a cost meter that refuses a create whose reservation would exceed USD 0.75 per invocation, and a cumulative guard at USD 2.25 (`out/spend.json`).
3. Teardown in `finally`: kill every sandbox carrying this run's metadata, re-list to verify none remains, delete every snapshot created.
4. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path.
