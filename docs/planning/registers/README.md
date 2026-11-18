# Planning registers

Support registers for the research ledger. They do not duplicate unit status: `docs/research-ledger.md` owns status, `docs/planning/units.json` owns contracts, and `docs/planning/DECISIONS.md` owns operator rulings. **Only the coordinator writes these files.** Workers return proposed rows in their note's `## Proposed register entries` section.

Format: UTF-8 CSV with one header row, standard quoting, stable IDs and actual UTC timestamps (`date -u +%FT%TZ`). A blank cell means unknown or not applicable, never zero or passed. Never record secrets or personal contact details. Correct a row by appending a superseding row with a note; do not silently rewrite.

| File | One row per | Key columns |
|---|---|---|
| `sources.csv` | source/version actually read | `source_id` (`SRC-<UNIT>-nnn`), `url_or_path`, `pin_or_version` (repo@sha, spec revision, doc date), `evidence_class` (CONVENTIONS §2), `limitations` |
| `findings.csv` | actionable review finding or cross-note conflict | `severity` blocker/major/minor/note (O2 records its blocker-level review findings as `critical`, a synonym of blocker; older rows also carry info/high/medium) · `disposition` open/accept/adapt/rebut/defer · `landing` (corrected anchor or deferred home) |
| `dispatch.csv` | unit dispatch (and recovery) | `agent_id`, `started_at`, `last_heartbeat`, `outcome` dispatched/accepted/recovered/abandoned, `work_path`, `req_family`, `req_first`, `req_last` (non-overlapping per family between units; a recovery row reuses its unit's allocation; checked by `plan.mjs check`) |
| `requirement-map.csv` | proposed or adopted requirement | `req_id`, `unit_id`, `outline_ids`, `decision_ids`, `note_anchor`, `spec_anchor`, `tier`, `acceptance_layer`, `disposition` proposed/adopted/revised/merged-into:<id>/deferred/rejected |
| `resource-log.csv` | paid batch or measured cost | `category` inference_usd/sandbox_usd/other_usd/elapsed_minutes · `measure_kind` actual/estimate/not-measured. Cumulative spend is checked against Q-17 before each paid leg |
| `observation-obligations.csv` | claim that needs waiting, access or operator action | `owner`, `earliest_readout`, `required_evidence`, `blocks`, `landing`, `status` open/satisfied/carried/moot (`moot`: closed by the coordinator with no evidence claimed, because the spec no longer contains what the obligation would check; the landing names the ruling and the anchor) |
| `scope-exclusions.csv` | operator-authorized unit exclusion | must match a `scope-exclusion: <ID>` line beside the ruling in DECISIONS.md (meta-plan §9.5). None authorized |
