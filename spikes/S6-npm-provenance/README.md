# spikes/S6-npm-provenance — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/S6_artifacts/spike-npm-provenance.md`.

- **Owning unit:** `S6` (`docs/design/S6_supply_chain_trust.md`)
- **Question:** For a sample of Heniochos candidate dependencies and one MCP stdio server package, how many locked packages carry verifiable npm registry signatures and provenance attestations, what does verification cost, and does `npm audit signatures` detect a change to an installed file?
- **Budget:** local only, $0 (registry reads over the public npm registry; no account, no credential).
- **Credentials (names only):** none.

## Layout

```
spikes/S6-npm-provenance/
  README.md          this file
  package.json       "private": true, exact-pinned deps (each at least 7 days old at 2026-10-26)
  .npmrc             ignore-scripts=true, min-release-age=7
  package-lock.json  committed (reproducibility); sha256 76df1777a20f2d23d3c192d319047cb22ae385dda1673f930374220d2b0a1035
  run.mjs            single entry point; writes to out/
  inputs/            (empty)
  out/               raw outputs (gitignored)
```

## Run

```sh
# from the repo root
cd spikes/S6-npm-provenance && npm ci --ignore-scripts && node run.mjs --reps 5 && cd -
```

No package code is executed: installation runs with scripts disabled, and `run.mjs` only calls
`npm audit signatures`, `npm view` and reads files. The tamper probe appends one newline to
`node_modules/yaml/README.md` inside this tree and restores it from a backup.

## Rules

1. No secrets are read; child processes get `PATH` and `HOME` only.
2. Deleting this tree loses nothing the note depends on.
