# X1 validation record

Written 2026-11-02T03:08:47Z; final frozen identity is final-manifest.json.

All checks exit0. No installed product, fixture, live provider/sandbox or public peer was executed.

| Check | Exact command | Stamp | Result |
|---|---|---|---|
| preservation | `python3 docs/design/X1_artifacts/preservation-check.py` | 2026-11-02T03:07:48Z | 34 PASS /0 FAIL |
| citations | `node docs/planning/tools/check-citations.mjs docs/design/X1_ontology_convergence.md` | 2026-11-02T03:08:00Z | 0 external code citations;0 FAIL; internal derivations |
| csv | `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/X1_ontology_convergence.md X1` | 2026-11-02T03:08:00Z | exact headers;341 superseding findings;78 superseding observations; new owned rows valid |
| land | `node docs/planning/tools/coordinator/landcheck.mjs docs/design/X1_ontology_convergence.md X1` | 2026-11-02T03:08:00Z | 0 new rows assign work to accepted units |
| terms | `python3 docs/planning/work/X1/check-owned-terms.py` | 2026-11-02T03:08:00Z | no output over owned primary/artifacts |
| confidentiality | `bash docs/planning/tools/confidentiality-sweep.sh` | 2026-11-02T03:08:00Z | clean contents paths history and refs |
| secrets | `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | 2026-11-02T03:08:00Z | 0 hits; values never output |
| whitespace | `git diff --check -- docs/design/X1_ontology_convergence.md docs/design/X1_artifacts` | 2026-11-02T02:56:40Z | exit0; new untracked paths are outside ordinary diff coverage |

The citation checker inherits GIT_CONFIG_COUNT=1 / GIT_CONFIG_KEY_0=gc.auto / GIT_CONFIG_VALUE_0=0; any git lookup is a single pinned file, never a tree-wide non-HEAD scan. It found no external code citations to resolve in this internal-derivation note. This mechanical result does not certify source support.

The owned term check invokes rg -l -i with the nonempty/noncomment local term-list patterns on stdin; it prints only matching file paths. Full-surface and secrets scripts are the repository scripts required by dispatch. Raw stdout/stderr and exact commands are retained in validation-results.json without credential values.

Reproduce the preservation census from repository root with `python3 docs/design/X1_artifacts/preservation-check.py`. It consumes the committed dispatch-inputs.json snapshot and rereads the frozen accepted source table lines and original199/37/284 coverage rows; deleting WIP does not lose this evidence. It rewrites preservation-check.json, requiring a refreshed manifest for a new review checkpoint.

No inherited finding claim or observation question/evidence/readout/block is rewritten. Only FND-A3-001 is proposed terminal and OBS-A3-001 source-only satisfied. All340 other routed findings remain active, and77 other observations remain open. All72 primary source hashes match dispatch. Seven controlling qualification/failure reports have separately recorded identities.

Counts:341 findings;78 observations;47 complete question groups;41 repeated names;32 individualized rulings;32 proposed REQ-ARCH-200–231;314 slice rows (294 originals+20 completion overlays);40 logical parts;199 public surface rows;37 public cases;284 responsibility mappings;444 individual event spellings;193 closed domain/value entries;36 migration/exclusion rows.

The frozen report is proposed engineered convergence. Q-22 architecture choices and X3/X4/X5/O1/O4 integration, observation, refresh and synthesis gates remain explicit. Resource accounting:0 paid experimental USD and0 paid model calls; native worker and one read-only helper inference each not-measured.

Focused pre-acceptance correction: explicit aggregate/unattributed usage and account-fee variants preserve source observations without invented attempts/charges or extra unreconciled deltas; source epoch may be unknown. See checkpoint-history.md. Earlier internal manifest retained unchanged, never accepted.
