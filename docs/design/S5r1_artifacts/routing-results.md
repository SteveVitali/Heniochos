# S5r1 routing replay result

Measured: 2026-10-27T01:32:35Z

**Result:** PASS. 3082 assertions; all 8 frozen original files unchanged. Original review retained: **8 PASS / 0 PARTIAL / 1 FAIL**, group9 only.

## Reproduce and scope

`node docs/design/S5r1_artifacts/check-routing.mjs --check-current`

The checker reads fixed program documents and CSV snapshots, performs only in-memory overlays, and writes nothing. It does not read environment variables, credentials or secret files, spawn processes, contact a network, install anything, or execute a defense/model/statistical experiment. The shell captured stdout in routing-results.json; that output is the durable evidence. After coordinator application changes the current register, omit --check-current to replay the preserved pre-return snapshot. The flag verifies the eight snapshot rows match current last rows and that the seven original new findings are not yet merged.

The actual rows.mjs body is executed in a restricted VM with in-memory register loaders. Its exact last-row, open/defer-prefix and token-boundary matching is compared with the explicit predicate for every ledger unit at all three stages. Observation loads are empty because this check concerns finding routing; the original three observation proposal rows are separately asserted open. No observation is satisfied.

## Complete inheritance checks

| Finding | Prior | Original proposal | Corrected final | Exact identity/unit/severity/claim | Prior history retained | Full submitted history retained |
|---|---|---|---|---|---|---|
| FND-S3-010 | open | adapt | open | PASS | PASS | PASS |
| FND-S3-011 | open | adapt | open | PASS | PASS | PASS |
| FND-S3-012 | defer | adapt | defer | PASS | PASS | PASS |
| FND-S3-016 | open | defer | defer | PASS | PASS | PASS |
| FND-S6-004 | open | adapt | open | PASS | PASS | PASS |
| FND-W1-008 | open | adapt | open | PASS | PASS | PASS |
| FND-S2-002 | open | defer | defer | PASS | PASS | PASS |
| FND-I1-008 | open | adapt | open | PASS | PASS | PASS |

All rationale/landing/evidence fields retain their complete prior strings as prefixes. Each of the six corrections retains the complete original submitted fields as prefixes, appending only repair text. The other two original defer rows are identical after overlay. Original note findings CSV and its artifact are identical.

## Every unresolved downstream landing

| Finding | Expected after repair |
|---|---|
| FND-S3-010 | X3, X4 |
| FND-S3-011 | X1, X3, X4 |
| FND-S3-012 | X3, X4 |
| FND-S3-016 | X2, X3, X4 |
| FND-S6-004 | K5, X1, X3, X4 |
| FND-W1-008 | X3, X4 |
| FND-S2-002 | X1, X3, X4 |
| FND-I1-008 | X1, X3, X4 |
| FND-S5-001 | O1, X1, X3, X4 |
| FND-S5-002 | O1, X3 |
| FND-S5-003 | O1, X3, X4 |
| FND-S5-004 | X1, X3, X4 |
| FND-S5-005 | X3, X4 |
| FND-S5-006 | O1, X1, X3, X4 |
| FND-S5-007 | X1, X3, X4 |

## Before and after visibility

Only the eight inherited and seven original new findings are shown; unrelated current findings are outside this replay. S5 and S5r1 are the under-review source and repair units, not downstream owners. Accepted-unit historical tokens remain preserved and are still matched by the helper; all-unit selection is retained in routing-results.json. The helper has no accepted-status filter, and this repair does not invent one.

### Current pre-return register snapshot

| Downstream unit | Visible findings |
|---|---|
| K5 | FND-S6-004 |
| X1 | FND-I1-008, FND-S2-002 |
| X2 | FND-S3-016 |
| X3 | FND-I1-008, FND-S2-002 |
| X4 | FND-I1-008, FND-S2-002 |
| O1 | none |

### After all original proposals

| Downstream unit | Visible findings |
|---|---|
| K5 | none |
| X1 | FND-S2-002, FND-S5-001, FND-S5-004, FND-S5-006, FND-S5-007 |
| X2 | FND-S3-016 |
| X3 | FND-S2-002, FND-S3-016, FND-S5-001, FND-S5-002, FND-S5-003, FND-S5-004, FND-S5-005, FND-S5-006, FND-S5-007 |
| X4 | FND-S2-002, FND-S3-016, FND-S5-001, FND-S5-003, FND-S5-004, FND-S5-005, FND-S5-006, FND-S5-007 |
| O1 | FND-S5-001, FND-S5-002, FND-S5-003, FND-S5-006 |

### After original proposals followed by six corrections

| Downstream unit | Visible findings |
|---|---|
| K5 | FND-S6-004 |
| X1 | FND-I1-008, FND-S2-002, FND-S3-011, FND-S5-001, FND-S5-004, FND-S5-006, FND-S5-007, FND-S6-004 |
| X2 | FND-S3-016 |
| X3 | FND-I1-008, FND-S2-002, FND-S3-010, FND-S3-011, FND-S3-012, FND-S3-016, FND-S5-001, FND-S5-002, FND-S5-003, FND-S5-004, FND-S5-005, FND-S5-006, FND-S5-007, FND-S6-004, FND-W1-008 |
| X4 | FND-I1-008, FND-S2-002, FND-S3-010, FND-S3-011, FND-S3-012, FND-S3-016, FND-S5-001, FND-S5-003, FND-S5-004, FND-S5-005, FND-S5-006, FND-S5-007, FND-S6-004, FND-W1-008 |
| O1 | FND-S5-001, FND-S5-002, FND-S5-003, FND-S5-006 |

## Input fingerprints

| Input | SHA-256 at measurement |
|---|---|
| `docs/planning/registers/findings.csv` | `26c5b022f72005f91406e57d1ff5730879ba175dd38b00ed3aed9b395468ffc3` |
| `docs/planning/registers/observation-obligations.csv` | `30d190421979011a52ba18e935e48e3e1677eca70027baee28c2ac03a0246489` |
| `docs/planning/tools/coordinator/rows.mjs` | `693ab85cf630d70b30ef4e41ac63fc124457e3ba29f9d5bac305accab7eadb56` |
| `docs/planning/tools/coordinator/csv.mjs` | `a778f5d53a6b339c138bd6858d948d072644e0366f43c94c9800638a50facc13` |

The frozen-original manifest supplies the primary and all seven original artifact fingerprints. This document check is local-measurement / fixture-verified routing evidence only; the proposed defense contracts remain engineered and unexecuted. Parent acceptance and actual post-merge dispatch verification belong to the coordinator after fresh independent review.
