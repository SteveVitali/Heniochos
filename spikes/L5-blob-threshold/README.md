# L5 blob threshold — THROWAWAY

Not product code; no other tree may import or build this code. Delete this directory without loss of evidence: durable results are in `docs/design/L5_artifacts/spike-blob-threshold.md`, `blob-results.json` and `blob-repetitions.csv`.

- Owner: L5 deployment topologies.
- Question: bytea/object commit latency and upload-before-commit orphan collection.
- Budget: local only, $0; STOP-PAID in force.
- Credentials: none. Test Postgres trust auth and unsigned S3 fixture, localhost-published containers only.
- Existing images required: Postgres 16.4 Alpine and Node 24 Bookworm slim, exact image IDs recorded in the sheet. No pull occurs in the runner.
- Packages: exact direct versions in package.json; locked transitives, install scripts disabled; all were selected before 2026-10-19.

From repository root:

```sh
npm ci --prefix spikes/L5-blob-threshold --ignore-scripts --no-audit --no-fund
node spikes/L5-blob-threshold/run.mjs
```

The runner checks at least 8 GiB free, starts exactly two containers, records only their IDs, gives children an explicit environment allowlist, and removes only those IDs plus their own anonymous volumes in finally. Never prune; never remove pre-existing images. The 20-minute watchdog performs the same cleanup. Interrupted external termination may require an operator to inspect the captured IDs in ignored out/results.json before removing only those objects.

Inputs are fixed synthetic plaintext sizes encrypted before timing with ephemeral in-memory keys; no real run content. One warmup and five repetitions of 100 twelve-event groups per cell. SQL and total append timing are distinct. Five rollback/orphan probes use synthetic grace deadlines. S3rver is an development fixture without a demonstrated durable PUT, and is never a recommended production store. The result does not establish a production threshold or REQ-RUN-249.
