# `docs/`: map of the documentation tree

Each entry has a **mode** that governs how it may change. Editing a generated or frozen file by hand falsifies the record. Only *living* docs are edited in place.

| Mode | Meaning | How it changes |
|---|---|---|
| generated | derived by a script | regenerate; never hand-edit |
| frozen | written once | immutable; corrections by dated addendum |
| append-only | rows/entries are added | never removed or rewritten |
| living | edited in place until frozen | direct edits by the coordinator |
| historical | a record of what happened | corrected by a new entry, not an edit |

| Entry | Mode | What it is |
|---|---|---|
| `brief.md` | frozen | Paraphrased founding brief (Q-16) |
| `0_landscape_and_scope.md` | living → frozen at O1 | Landscape survey and scope clarification (v0.2) |
| `1_meta_plan.md` | living | The research & design program: method, streams, waves, gates, readiness |
| `research-ledger.md` | living → frozen at O6 | Execution status, `CURRENT STATE`, §Q decisions index, change log (append-only) |
| `OUTLINE_TRACE.md` | living → frozen at O6 | Obligations → units → spec anchors |
| `research/CONVENTIONS.md` | living (coordinator) | Note, finding, citation and spike formats |
| `research/`, `design/` notes | frozen once accepted | One note per unit (`<UNIT>_<slug>.md` + `<UNIT>_artifacts/`) |
| `planning/units.json` | living (coordinator) | Work contracts: dependencies, decisions, questions, deliverables, acceptance |
| `planning/WORK_UNITS.md` | generated | `node docs/planning/tools/plan.mjs render` |
| `planning/DECISIONS.md` | append-only | Operator rulings and interpretations |
| `planning/RESUME.md` | living | Coordinator/worker runbook |
| `planning/registers/*.csv` | append-only | Sources, findings, dispatch, requirements, resources, observations, exclusions |
| `planning/briefs/` | generated | Persisted worker briefs (`plan.mjs brief <ID>`) |
| `planning/reviews/`, `planning/READINESS_REPORT.md` | frozen once accepted | O2 reviews; O4 readiness audit; the Q-33 completeness check of P1–P6; the round-1 decomposition review record (`2026-11-12_decomposition/`) |
| `planning/work/` | gitignored | Worker WIP |
| `2_canonical_spec.md` | living → canonical at O5 | The terminal deliverable (created by O1) |
| `decomposition-prompt.md` | frozen | Hand-off to `decompose-spec` (created by O6) |
| `adr/` | append-only | Build decision records; `adr/README.md` is **generated** (`build-memory adr-index`) |
| `tickets/` | historical | The build's ticket contracts and `00_MANIFEST.md` (what was owed); `DEFERRALS.md` is append-only |
| `build/` | historical | The build record: `LEDGER.md`, run ledgers, PR bodies, `BUILD_INDEX.md`, readouts; `logs/` is gitignored |
| `contributing/style.md` | living | The code style guide: the lint and format tools, the exceptions and config-change rules, layout, functions, naming, types, errors, comments and tests (T65a, ADR-226) |

Not versioned: `../local-only-docs/` (gitignored reference corpus; read for context only; never cited for the proprietary prior project).
