# U6r1 validation and limits

Actual local validation on 2026-11-02. No product examples, native skills, installs, Docker, hosted calls, live clocks or public publication were executed.

| Command | Actual result | Meaning |
|---|---|---|
| `python3 docs/design/U6r1_artifacts/check-repair.py` | PASS; timestamp/raw JSON in coverage-check.json | 190 rows;62 added;9 changed;119 unchanged;40 logical parts;0 packages inferred;69 source snapshots;247 responsibility mappings;all13 original files byte-identical. Structure only. |
| `node docs/planning/tools/check-citations.mjs docs/design/U6r1_coverage_repair.md` | 0 unique repository citations;0 failures | This source-only addendum cites accepted design anchors and one direct specification page; resolution checker cannot validate semantic coverage. |
| `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/U6r1_coverage_repair.md U6r1` | 4 new sources;3 new findings;0 observation rows;3 resource rows;0 superseding rows | Parent proposals deliberately not treated as merged. |
| `node docs/planning/tools/coordinator/landcheck.mjs docs/design/U6r1_coverage_repair.md U6r1` | 0 rows naming done units | New repair work remains at X1/X3/X4/O1. |
| `rg -l -i -f local-only-docs/confidentiality-terms.txt docs/design/U6r1_coverage_repair.md docs/design/U6r1_artifacts docs/planning/work/U6r1` (excluding node_modules/out/.venv) | no output;exit1 | Expected no-match result; locations-only scan. |
| `bash docs/planning/tools/confidentiality-sweep.sh` | clean (50 terms; contents,paths,commit messages,refs) | Whole-repository sweep; no concurrent-worker finding. |
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | 0 hits | Names/counts only; values never printed. |

The read-only checker reconstructs each original field delta, verifies all route hashes and planned parent/name identities, confirms coverage-check references and justified non-public dispositions, checks source snapshot bytes and exact preserved last observation rows, and verifies the whole frozen original file set. It does not infer semantic completeness from those tests. No fixture/live/public observation changes status.

The builders are confined to docs/planning/work/U6r1 and write only this unit's artifacts. Re-running a builder changes measurement timestamps; do not run it against a frozen return without a new explicit repair. The published checker itself only reads and prints JSON. Return-manifest.json hashes the primary and every sibling artifact except itself; WIP is not release evidence. Parent-hash equality is independently recomputed on every checker run.

Inference usage is unmeasured in the worker proposal. Coordinator runtime accounting owns helper UUID01a199c2-9ef6-71f2-af2e-81075741d445 once; no duplicate measured cost is proposed. Paid calls0. Independent acceptance review remains pending; no worker self-acceptance.

Final validation capture written at 2026-11-02T01:23:03Z: final confidentiality clean; final secrets sweep714files/4env values/0hits; final own term scan no output. Coverage checker raw measurement is2026-11-02T01:22:07Z. No independent acceptance verdict has been recorded by this worker.
