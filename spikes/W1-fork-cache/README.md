# spikes/W1-fork-cache — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/W1_artifacts/spike-fork-cache.md`.

- **Owning unit:** `W1` (`docs/design/W1_subagents.md`)
- **Question:** Do fork subagents (whose first request reuses the parent's exact prefix) get provider prompt-cache reads, and what is the first-call cost delta against fresh subagents of the same plan, on one explicit-cache provider (Anthropic) and one implicit-cache provider (OpenAI)? (OBS-P4-002)
- **Budget:** coordinator-approved reserve draw of at most USD 1.00 (Q-17); this leg's worst case is recorded in the sheet's pre-flight. Paid legs need Q-24 `provided: yes`.
- **Credentials (names only):** `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`. Loaded from the gitignored repo-root `.env`; `launch.mjs` passes only the one the provider needs to `run.mjs` (explicit allowlist).

## Layout

```
spikes/W1-fork-cache/
  README.md        this file
  package.json     "private": true, name "@spike/w1-fork-cache", no dependencies (no lockfile needed)
  make-inputs.mjs  deterministic generator of the fictional inputs
  launch.mjs       starts run.mjs with an explicit environment allowlist
  run.mjs          single measurement entry point; secrets only from process.env; writes to out/
  summarize.mjs    per-arm statistics from out/*/results.json (no network)
  inputs/          small fixed fictional inputs (no secrets, no proprietary material)
  out/             raw outputs (gitignored)
```

## Run

```sh
# from the repo root
node spikes/W1-fork-cache/make-inputs.mjs                                     # regenerates inputs/ (deterministic)
node spikes/W1-fork-cache/launch.mjs --provider anthropic --dry-run           # prefix-identity check only, no call
node docs/planning/tools/budget-status.mjs --plan W1=0.05                     # pre-flight (must exit 0)
node --env-file=.env spikes/W1-fork-cache/launch.mjs --provider anthropic --n 5 --neg 2 --max-calls 13 --cap-usd 0.016354
node --env-file=.env spikes/W1-fork-cache/launch.mjs --provider openai --n 5 --neg 2 --max-calls 13 --cap-usd 0.0078312
```

The paid run refuses to start if `docs/planning/work/W1/STOP-PAID` exists (operator veto).

## Rules

1. Secrets only via environment variables; never as CLI arguments, never logged, never in `out/`
   files; the child process gets an explicit env allowlist (`launch.mjs`).
2. Hard caps in code: max tokens (16 Anthropic, 256 OpenAI), max calls, wall-clock timeout, cost meter abort.
3. Raw outputs hold no headers (only status, provider request id, usage, latency).
4. Before copying anything from `out/` into `_artifacts/`, run
   `node --env-file=.env docs/planning/tools/secrets-sweep.mjs`.
5. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path. The
   coordinator decides at acceptance whether to commit the tree. Deleting the tree loses nothing a note needs.
