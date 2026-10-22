# spikes/K2-state-preservation — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/K2_artifacts/spike-state-preservation.md`.

- **Owning unit:** `K2` (`docs/design/K2_context_compaction.md`)
- **Question:** Can a model-free fixture show, with an oracle that has teeth, that a compaction chain carrying a deterministic state block preserves the declared task-critical state, keeps tool-call pairs intact, keeps every off-context handle resolvable, keeps the stable prefix byte-identical, and replays, resumes and forks to byte-identical requests, whatever the summariser returns?
- **Budget:** local only, $0. No model is called; summarisers are deterministic stubs.
- **Credentials (names only):** none.

## Layout

```
spikes/K2-state-preservation/
  README.md        this file
  package.json     "private": true, name "@spike/k2-state-preservation", no dependencies (so no lockfile)
  run.mjs          single entry point; writes out/results.json
  lib/             ledger fold, content store, handle table, assembler, state manifest, strategies, oracle
  inputs/          scenario.json (the scripted coding run)
  out/             raw outputs (gitignored by the repo .gitignore)
```

## Run

```sh
# from the repo root; Node 22 or later, no install step (no dependencies)
node spikes/K2-state-preservation/run.mjs --reps 5
```

The run exits 0 only when every honest configuration passes every check and every mutant is
detected by at least one check.

## Rules

1. No secrets, no network, no model calls.
2. The oracle reads only the event log and the rendered requests; it never trusts a strategy's own report.
3. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path.
