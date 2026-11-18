# X5 artifacts (recovery, 2026-11-04)

These files support `docs/research/X5_risks_landscape_delta.md`. The X5 recovery worker regenerated all of them from fresh reads on 2026-11-04, and updated them in Phase 2 after the internal peer (note §15). `source-read-index.csv` and `final-manifest.json` are written at freeze. The earlier, unaccepted attempt's versions were replaced, and its archived bytes stay under `docs/planning/work/_coordinator/X5-paused-20261103T005226Z/`.

| File | What it holds | Produced by |
|---|---|---|
| `delta-check-manifest.tsv` | `delta-check.mjs` over the A2 manifest (87 rows), 2026-11-04T06:03:52Z–06:06:22Z | `docs/planning/tools/delta-check.mjs` |
| `delta-check-standards.tsv` | The same with `--standards` (87 rows plus 19 probes), 06:03:54Z–06:06:28Z | same |
| `delta-check-register-pins.tsv` | 93 register-only or superseding pins from the current `sources.csv` (`--status register-pin`), 06:06:23Z–06:08:44Z. Licence and release values have no baseline | same, with `PINS_CSV` from `recovery/tools/regpins.mjs` |
| `delta-dispositions.csv` | All 199 delta rows (172 no impact, 4 addenda via O1, 23 new finding), each with the verbatim tool output (`delta_verbatim`), exactly one disposition, a reason and its finding or obligation | `recovery/tools/gen.mjs` |
| `release-age-advisories.tsv` | Q-6/Q-47 refresh for 29 packages: latest, publish instant, floor-clear instant, newest eligible version in the latest major, and advisories (run 06:13:58Z–06:14:20Z) | `recovery/tools/agecheck.mjs` |
| `routed-dispositions.csv` | One row per routed input (415 findings, 34 obligations): prior and proposed disposition, X5 mode (including the Phase-2 hand-review class), duty keys, deltas used, anchor, and the live owners named in the row | `recovery/tools/gen.mjs` (with `recovery/row-review-external.json`; per-row review in `recovery/row-review.csv`) |
| `discovered-projects-x5.csv` | OL-062 register: 79 P12 rows re-dispositioned with forge metadata, plus 2 added | `recovery/tools/registers.mjs` |
| `load-bearing-claims-x5.csv` | OL-075: all 57 load-bearing claims with X5 disposition (4 re-verified, 25 partly, 24 unchanged with owner, 4 context), evidence and verification owner | `recovery/tools/registers.mjs` |
| `risk-register.csv` | 18 program and product risks with likelihood, impact, reasons, mitigation, owner, trigger and residual | hand-written (note §6 is generated from it) |
| `forge-reads.csv` | Index of every network and local-command read in this context (FR-001…FR-199): method, API path or URL with ref, single-point stamp, SHA256 of the saved bytes, capture path, capture status (ok, capture-error, overwritten) and notes (FR-072 is marked overwritten and uncited) | `recovery/tools/forgeidx.mjs` over the read log |

`docs/planning/work/` holds the paths under `recovery/` and the raw captures. It is gitignored, so `forge-reads.csv` carries the SHA256 of every capture, and a citation can be checked even when the capture itself is not committed. Forge reads at a ref are not clone-resolved citations.
