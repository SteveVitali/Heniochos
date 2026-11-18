# X3 artifacts

Supporting files for [`../X3_architecture_and_g2_readout.md`](../X3_architecture_and_g2_readout.md). All are engineered-layer design or local-measurement outputs; none is runtime evidence.

| File | Content | Produced by |
|---|---|---|
| `routed-dispositions.csv` | One row per routed input (484 findings, 97 observations): prior status, X3 anchor, proposed status, remaining owners or new owner, row-specific ruling | `node docs/planning/work/X3/gen/build.mjs <stamp>` |
| `preservation-report.json` | Verbatim-claim, exact-prefix (against at-dispatch JSON and current register last rows), disposition/status and owner-token checks for every superseding proposal | same generator |
| `source-read-index.json` | Every local source cited, with read ranges, first-read stamp and SHA-256 | `node docs/planning/work/X3/gen/assemble.mjs <stamp>` |
| `sources.csv`, `findings.csv`, `observation-obligations.csv`, `resource-log.csv` | New X3 register rows only (the note's CSV blocks also carry the 484 + 97 superseding proposals) | same assembler |

The disposition maps the generator reads are worker-authored WIP files: `docs/planning/work/X3/gen/disp-g01.json` … `disp-g10.json` and `obs-map.json`. The reading log is `docs/planning/work/X3/source-read-log.md`.
