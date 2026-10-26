# T2 validation record

Written: 2026-10-26T20:09:08Z, obtained with `date -u +%FT%TZ` at the write.

Scope: design note, proposed register rows and source inventory. This records document checks only. No viewer implementation, browser/runtime session, accessibility test, model/provider call, hosted account access, Docker invocation or package/runtime download occurred. Native Codex inference billing is unavailable and is not reported as zero.

| Check | Result |
|---|---|
| `node docs/planning/tools/check-citations.mjs docs/design/T2_trace_viewer.md` | 0 unique code citations, 0 failures. This checker does not validate web claims or prove source reads; individual read windows and page fetch stamps are recorded in the note and source-read map. No new code/repository pin requires `--allow`. |
| `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/T2_trace_viewer.md T2` | Valid headers/blocks: 23 sources; 9 findings (3 superseding, 6 new); 4 obligations (1 superseding, 3 new); 3 resource rows. |
| `node docs/planning/tools/coordinator/landcheck.mjs docs/design/T2_trace_viewer.md T2` | 0 rows naming done units as new landings. |
| `python3 docs/planning/work/T2/check-note.py` | Passed: unique headings, required closing sections in order, 27 contiguous allocated REQs (200–226), balanced fences and consistent Markdown table widths. Three routed claims and prior landings copied exactly; existing revocation obligation question/owner/readout/evidence/blocks/status unchanged; approval-rate obligation not superseded; 13 inherited source hashes unchanged. |
| `node docs/planning/tools/plan.mjs check` | 81 units, 81 ledger rows, 53 Q rows, 115 OL ids, spike allocation 91 USD; 0 violations, 0 warnings. Read-only check; no shared-state edits. |
| Own-path case-insensitive term search | Empty output, exit 1 (no matches), over the note and artifacts, excluding node_modules/out/.venv. |
| `bash docs/planning/tools/confidentiality-sweep.sh` | Clean: 50 terms; contents, paths, commit messages and refs. |
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | 0 hits; output reports only counts/names. |

The own-path search used `rg -i -l -f local-only-docs/confidentiality-terms.txt docs/design/T2_trace_viewer.md docs/design/T2_artifacts --glob '!node_modules/**' --glob '!out/**' --glob '!.venv/**'`. No spike tree was created. WIP is ignored; the full committable-surface sweep still covers the note/artifacts. The final handoff pass reruns CSV/structure and both hygiene sweeps after this record and the elapsed-time row are written; its completion is logged in `docs/planning/work/T2/progress.md`.

Corrections made before handoff: repaired one Markdown table separator; made current authorization apply to restored operation receipts and their content after `auth_changed`; explicitly masked stale metadata whose continued visibility has not been established; kept the fork option default (`refuse`) compatible with the separately described explicit detach choice. Recovery options remain advisory, and a workflow graph remains a projection without a new control surface.

Limits: all engineered/fixture/live/public acceptance tables in the note are proposed future gates. The note does not satisfy OBS-U2-004 or OBS-S3-003, claim current MCP enforcement or accessibility, or settle unaccepted public-schema/accounting/delegated-disclosure contracts. No register merge, acceptance, commit or push was performed by this worker.
