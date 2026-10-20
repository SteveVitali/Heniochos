# spikes/<UNIT>-<slug> — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/<research|design>/<UNIT>_artifacts/spike-<slug>.md`.

- **Owning unit:** `<UNIT>` (`docs/<research|design>/<UNIT>_<slug>.md`)
- **Question:** <one sentence, copied from the sheet>
- **Budget:** <USD allocation from units.json, or "local only, $0">; paid legs need Q-24 `provided: yes`.
- **Credentials (names only):** e.g. `ANTHROPIC_API_KEY`. Loaded from the gitignored repo-root `.env`.

## Layout

```
spikes/<UNIT>-<slug>/
  README.md        this file
  package.json     "private": true, name "@spike/<unit>-<slug>", exact-pinned deps, no workspaces
  <lockfile>       committed (reproducibility)
  run.mjs          single entry point; reads secrets only from process.env; writes to out/
  inputs/          small fixed inputs (no secrets, no proprietary material)
  out/             raw outputs (gitignored by the repo .gitignore)
```

## Run

```sh
# from the repo root
cd spikes/<UNIT>-<slug> && npm ci --ignore-scripts && cd -
node --env-file=.env spikes/<UNIT>-<slug>/run.mjs --reps 5
```

## Rules

1. Secrets only via environment variables; never as CLI arguments, never logged, never in `out/`
   files that will be copied; child processes get an explicit env allowlist.
2. Hard caps in code: max tokens, max calls/turns, wall-clock timeout, cost meter abort.
3. Participants (hosted harnesses) authenticate with API keys from `.env` only, never with a
   personal subscription login (unmetered cost; may imply a plan).
4. Before copying anything from `out/` into `_artifacts/`, redact headers and run
   `node --env-file=.env docs/research/A2_artifacts/tools/secrets-sweep.mjs` (default scope: every
   file a commit could pick up). It prints file and variable names only.
5. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path. The
   coordinator decides at acceptance whether to commit the tree (with its lockfile; `out/`,
   `node_modules/` and `.venv/` are gitignored). Deleting the tree must lose nothing a note needs.
