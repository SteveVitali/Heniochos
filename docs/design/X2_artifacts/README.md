# X2_artifacts — scenario-walk support files (unfrozen candidate)

- `scenario-identities.json` — 64 deterministic lowercase UUIDv7 sample values for RunId/StoreId/OperationId aliases used in the walks; illustrative only.
- `source-read-index.json` — this context's reads (path, lines, `date -u` stamp, SHA-256) and local measurements; the abandoned attempt's historical log is included separately as navigation only.
- `routed-inventory.csv` — all 35 routed findings and OBS-S7-004 with X2 action, anchor and remaining live owners.
- `preservation-report.json` — exact-prefix, verbatim-claim, disposition/status and current-register checks for every superseding proposal.
- `sources.csv`, `findings.csv`, `observation-obligations.csv`, `resource-log.csv` — byte-exact mirrors of the note's proposed register CSV blocks.
- `final-manifest.json` — produced only at freeze (phase 2).

Generators (WIP, re-runnable): `docs/planning/work/X2/recovery-build-proposals.py`, `recovery-build-index.py`, `recovery-cite-check.py`, `recovery-read-source.py`. Nothing here is executed evidence.
