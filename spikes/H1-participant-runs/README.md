# spikes/H1-participant-runs — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/H1_artifacts/spike-participant-runs.md`.

- **Owning unit:** `H1` (`docs/design/H1_participant_abi.md`)
- **Question:** Driving Claude Code (through the Claude Agent SDK and through the `claude-agent-acp` ACP wrapper) and Codex (through `codex app-server`, and through the `codex-acp` wrapper) headless inside a sandbox on a toy task: what does each produce as ledger-event candidates, does a host deny actually block, what usage and cost does each report, how fast does an interrupt land, how far does a turn-boundary budget overshoot, and which terminal states appear?
- **Budget:** H1 allocation 25 USD (units.json); paid legs need Q-24 `provided: yes` (Anthropic and OpenAI: yes). Every batch is pre-flighted in the sheet §3.
- **Credentials (names only):** `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, loaded by `node --env-file=.env` into the **host** process only. Participants receive a placeholder key and a base URL pointing at the host egress proxy (`lib/egress.mjs`), which injects the real key.

## Layout

```
spikes/H1-participant-runs/
  README.md          this file
  package.json       "private": true, exact-pinned deps, not a workspace member
  package-lock.json  kept for reproducibility (resolved with npm --before=<7-day floor>)
  run.mjs            single entry point (--leg claude|acp|acp2|codex --cond … --reps N --model … --batch-cap-usd …)
  analyze.mjs        summarises out/summary.jsonl into the sheet's §6.2 table
  lib/common.mjs     prices, redacting writer, run-directory setup, sandbox launcher argv, post-run verification
  lib/egress.mjs     host egress proxy: strips participant credentials, injects the real key, allowlists model paths, meters usage per call, optional pre-call gate
  lib/claude.mjs     Claude Agent SDK leg (participant binary confined through pathToClaudeCodeExecutable)
  lib/acp.mjs        generic ACP v1 client leg (claude-agent-acp; codex-acp)
  lib/acp2.mjs       raw JSON-RPC ACP v2 (draft) client leg
  lib/codex.mjs      Codex app-server leg (JSON-RPC over stdio)
  inputs/            ll-exec.c (Landlock launcher), probe.mjs (isolation probes), task.txt, toy-repo/, hostile and restrictive settings fixtures
  out/               raw outputs (gitignored): summary.jsonl, runs/<run>/{events,egress}.jsonl, bin/ll-exec
```

## Run

```sh
# from the repo root
cd spikes/H1-participant-runs && npm ci --ignore-scripts && cd -
node --env-file=.env spikes/H1-participant-runs/run.mjs --leg claude --model claude-haiku-5-5 --cond base --reps 3 --batch-cap-usd 0.18
node spikes/H1-participant-runs/analyze.mjs
```

`node_modules/` was removed after the H1 runs (vendor binaries); `npm ci --ignore-scripts` restores the exact tree from the lockfile.

The launcher needs root (to drop to uid 1000 with `setpriv`), `gcc` (built on first use) and a kernel with Landlock (ABI ≥ 4 for the TCP rule, ≥ 6 for scope). It exits 97 and never runs the participant unconfined if Landlock cannot be applied.

## Rules

1. Secrets only via the host's environment; never as CLI arguments, never logged (the writer in `lib/common.mjs` replaces any configured key value before a line reaches `out/`), never passed to a participant.
2. Hard caps: per-run budget (SDK `maxBudgetUsd`, ACP `_meta`, or the egress gate for Codex), `maxTurns` 25, a 240 s wall-clock kill, and a batch meter that stops a batch at its cap.
3. Participants authenticate with API keys only (here: a placeholder plus host-side injection), never with a subscription login; each run has its own HOME and config directory under `out/runs/<run>/`.
4. Before copying anything from `out/` into `_artifacts/`, run `node --env-file=.env docs/planning/tools/secrets-sweep.mjs`.
5. Deleting this tree loses nothing a note depends on.
