# spikes/E3-harbor-trials — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/E3_artifacts/spike-harbor-trials.md`.

- **Owning unit:** `E3` (`docs/design/E3_benchmark_interop.md`)
- **Question:** What does running three Harbor tasks through a Heniochos-shaped TypeScript runner (no Harbor, no kernel) reveal, with a minimal TypeScript agent, a hosted participant (Claude Code CLI) and the mini-swe-agent control arm, all behind one egress broker and one verifier contract?
- **Budget:** E3 allocation 40 USD (units.json); paid legs need Q-24 `provided: yes` (Anthropic: yes). Every paid batch is pre-flighted in the sheet §3.
- **Credentials (names only):** `ANTHROPIC_API_KEY`, loaded by `node --env-file=.env` into the `broker` subcommand only, which writes it to the broker container's stdin. No other process, container, argv, environment or file receives it. Participants hold a per-trial session token that the broker maps to a ceiling and swaps for the key.

## Layout

```
spikes/E3-harbor-trials/
  README.md          this file
  package.json       "private": true, exact pin smol-toml@1.9.1 (TOML parser), not a workspace member
  package-lock.json  lockfile (sha256 a04a277240c3e199f6351ae87ebd7e329681bd17d25e9d886e97caa682ab9ae2); passed the term sweep, so it stays here
  run.mjs            single entry point: prepare | broker | probe | trial | validate | cleanup
  lib/importer.mjs   Harbor task directory -> case record (content digest, scale supplied at import, canary flag)
  lib/broker.mjs     egress broker (runs in its own container): token swap, path allowlist, pre-call cost gate, metering
  lib/verify.mjs     Harbor reward-file verifier contract: shared-live, snapshot and separate modes
  lib/mini-agent.mjs minimal native participant (one bash tool, Anthropic Messages via the broker)
  lib/claude-leg.mjs hosted participant: Claude Code 2.1.301 linux-arm64 binary, bind-mounted read-only into the task container
  lib/msa-leg.mjs    mini-swe-agent 2.4.6 control arm hosted as a Python subprocess (JSON in, JSON out)
  lib/ledger.mjs     ledger-shaped JSONL streams (subject run and scoring run)
  lib/export.mjs     ATIF v1.8 trajectories and a draft rollout record with refused token-level projections
  inputs/msa_driver.py   mini-swe-agent host driver (shipped DefaultAgent, mini.yaml and DockerEnvironment)
  inputs/validate_atif.py validates ATIF with Harbor 0.24.0's reference model; converts mini-swe-agent trajectories with Harbor's converter
  out/               raw outputs (gitignored): tasks/, trials/<id>/, broker/egress.jsonl, summary.jsonl, state.json
  .venv/             uv venv (gitignored): mini-swe-agent==2.4.6, harbor==0.24.0, resolved with --exclude-newer 2026-10-19T00:00:00Z
```

Task contents are **not** committed: the Terminal-Bench 2 tasks carry a benchmark canary that asks that the data never enter training corpora. `prepare` fetches them at a pinned commit (blob SHA checked per file) into `out/tasks/`.

## Run

```sh
# from the repo root
cd spikes/E3-harbor-trials && npm ci --ignore-scripts && cd -
uv venv --python /opt/homebrew/bin/python3.13 spikes/E3-harbor-trials/.venv
uv pip install --python spikes/E3-harbor-trials/.venv/bin/python --exclude-newer 2026-10-19T00:00:00Z mini-swe-agent==2.4.6 harbor==0.24.0
node spikes/E3-harbor-trials/run.mjs prepare
node --env-file=.env spikes/E3-harbor-trials/run.mjs broker --batch-cap 12      # foreground; leave running
node spikes/E3-harbor-trials/run.mjs probe
node spikes/E3-harbor-trials/run.mjs trial --task regex-log --arm oracle --reps 3 --concurrency 3
node spikes/E3-harbor-trials/run.mjs trial --task regex-log --arm mini --reps 3 --cap 0.40
node spikes/E3-harbor-trials/run.mjs validate
node spikes/E3-harbor-trials/run.mjs cleanup     # removes every container, network and image this spike created (by label or recorded tag)
```

## Rules

1. Secrets only via the broker's stdin; never as CLI arguments, never logged, never in `out/`; participants and the docker CLI get explicit environment allowlists.
2. Hard caps: per-trial cost ceiling enforced by the broker's pre-call gate, a batch ceiling in the broker, 30 turns or steps per participant, a 600 s wall clock per agent phase and the task's verifier timeout (at most 900 s).
3. Participants authenticate with a placeholder session token only, never with a subscription login; each Claude Code run has its own HOME and `CLAUDE_CONFIG_DIR` inside the task container; mini-swe-agent runs with HOME and `MSWEA_GLOBAL_CONFIG_DIR` under `out/trials/<id>/home`.
4. Docker objects carry the label `heniochos.spike=e3` or the `e3spike` name prefix; `cleanup` removes only those, plus the two base images this spike pulled (recorded in `out/state.json`). It never prunes and never touches other images (the broker runs on the host's existing `node:24-bookworm-slim`, which is used read-only and left in place).
5. Deleting this tree loses nothing a note depends on.
