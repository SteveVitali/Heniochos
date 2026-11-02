# X1r5 finite source-domain repair packet

Start with `../X1r5_identifier_domain_conformance.md`. Exact frozen v4 remains authoritative at `../X1r4_artifacts/approval-contract.md`; `precedence.json` binds the unchanged canonical body, ten event overlays, two refusal values and MR26r4. These are design-data checks, not product or runtime evidence.

- `scalar-domain-inventory.md`, `source-read-index.json`: actual retained aliases/encodings, source ranges/hashes/read windows and explicit source/bookkeeping boundaries.
- `fixture-constructor-expansion.json`: 147 explicit constructors, 14 fixed UUIDv7 values and 18 synthetic captured payloads. Raw constructor inputs join payload records exactly; actual payload bytes use the disclosed expansion.
- `expanded-witnesses.json`: all 47 complete concrete graphs (17 positive, 30 negative); no new cases. `all-graph-projection.jsonl` and `positive-graph-projection.jsonl` are lossless DAG reading views.
- `source-body-projections.json`: 80 complete positive source projections (15 requested bodies and 65 SourceGrant occurrences).
- `negative-derivations.json`: corrected positive baselines, exact hashes and 226 expanded mutations. `witness-change-map.json`: 47 exact predecessor maps with 54,302 changed paths. Historical raw-notation mutations remain separate.
- `effect-key-recomputation.json`: three exact R3 idempotency-key derivations. `finite-check-report.json`, `scalar-domain-checks.json` and `expansion-check-report.json`: bounded predicates, complete scalar traversal including arrays, independent constructor expansion and explicit limits.
- Six `post-*-findings` / `post-parent-observations` CSV/JSON pairs: coordinator-only latest copies (345/78/5/3/3/3), never ordinary proposals. `changed-row-index.*` and `affected-qualifications.json` bind 21 append-only changes and 416 identical rows.
- `coverage-map.json`: actual finite positive/negative coverage, historical versus current predicate sets, uninstantiated branches and all 37 unexecuted crash expectations.
- `ancestor-baseline.json`, `ancestor-manifests/`, `preservation-report.json`: 433 frozen ancestor paths and five verbatim manifests. `package-check-report.json` checks copy/CSV/landing/source/link/input invariants; `hygiene-report.json` records citation/confidentiality/pattern checks. Final `freeze-check-report.json` rechecks preservation and all final peer targets.
- `sources.csv`, `findings.csv`, `observation-obligations.csv`, `resource-log.csv`: ordinary X1r5-owned proposals exactly mirrored in the primary; three open findings, no new observation or REQ.
- `docs/planning/work/X1r5/`: own independent dependency-free repair/check scripts, dispatch, UTC heartbeats, native runtime verification, exact peer prompts/targets and verbatim reports. No ancestor script executed.

`final-manifest.json` freezes the primary, every artifact and every own WIP file except itself. No writes or frozen-script execution follows freeze. Peer review is not acceptance; the coordinator performs the fresh nine-group review before any qualified predecessor acceptance or merge. Generated-schema, authentication, journal, concurrency, crash, backend, target and public gates remain open.
