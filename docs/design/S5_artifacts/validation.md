# S5 validation

Stamped: 2026-10-27T01:04:03Z (date -u at writing). This verifies documentation and proposed register integrity, not runtime prompt-injection resistance. No models, runtime suites, policy branches, sandbox effects or paid legs were executed. STOP-PAID remains active.

| Check | Command or method | Result |
|---|---|---|
| Exact citations | `node docs/planning/tools/check-citations.mjs docs/design/S5_injection_ifc.md --allow google-research/camel-prompt-injection@45b656a0aaf688626955b12823ec0bd6af9f7df7` | 18 unique citations; 0 failures |
| Register structure | `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/S5_injection_ifc.md S5` | 5 sources; 15 findings (8 superseding, 7 new); 3 open observations; 2 resource rows; exit0 |
| New landing ownership | `node docs/planning/tools/coordinator/landcheck.mjs docs/design/S5_injection_ifc.md S5` | 0 rows naming accepted units as new owners/landings |
| Owned-surface terms | `grep -rIlFif local-only-docs/confidentiality-terms.txt --exclude-dir=node_modules --exclude-dir=out --exclude-dir=.venv docs/design/S5_injection_ifc.md docs/design/S5_artifacts` | No output; grep exit1 means no matches; no spike tree exists |
| Whole-repository confidentiality | `bash docs/planning/tools/confidentiality-sweep.sh` | clean (50 terms; contents, paths, commit messages, refs) |
| Credential sweep | `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | 0 hits; checker prints names/counts only; no credential values read or printed by worker |
| Proposed-row preservation | Python CSV comparison to dispatch JSON | All8 original claim strings exactly equal; rationale/landing/evidence retain full previous prefixes; no accept disposition |
| Mirrors and requirements | Python regex/CSV/byte checks | Four CSV blocks exactly match artifact CSVs; 35 unique requirements SEC-700 through SEC-734; allocation ends799 |
| Structure and whitespace | Unique Markdown headings; line-rstrip equality; final newline; `git diff --check -- docs/design/S5_injection_ifc.md docs/design/S5_artifacts` | No duplicate headings or trailing whitespace; untracked files additionally checked by Python |
| Evidence maturity | Parse evaluation matrix and compare observation snapshot | 18 planned cases all unrun; dispatch obligation snapshot empty; 3 new obligations remain open |

Local scans do not establish policy completeness, statistical coverage, attack effectiveness or task utility. The source-only branch observations and published paper results remain distinct from engineered Heniochos contracts. Final record is returned for independent review; no shared state was edited and no self-acceptance was performed.
