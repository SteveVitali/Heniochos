# U3 validation record

Recorded 2026-10-26T23:04:23Z; content freeze2026-10-26T23:03:07Z. These are documentation/source/routing checks, not product runtime tests or acceptance. Allocation baseline5c29e1f; no shared-state edit, commit, push, dependency install, browser execution or paid leg. All inherited observation gates remain open.

The durable structural checker is `structure-audit.py` in this directory; it compares exact inherited rows against allocation commit5c29e1f and checks the dispatched ID sets. It was separately run after the WIP equivalent and produced the same zero-error output.

## citations

Command: `node docs/planning/tools/check-citations.mjs docs/design/U3_web_app.md --allow a2ui-project/a2ui@77c975ac6b5344df276822d6fc5175d9bd1f5dc4`

Exit 0.

```text
OK	ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json#L531-L557	
OK	ag-ui-protocol/ag-ui@195215c274fe:docs/spec/1.0/basic/versioning.mdx#L75-L110	
OK	ag-ui-protocol/ag-ui@195215c274fe:docs/spec/1.0/basic/processing.mdx#L10-L21	
OK	ag-ui-protocol/ag-ui@195215c274fe:docs/spec/1.0/basic/processing.mdx#L63-L100	
OK	ag-ui-protocol/ag-ui@195215c274fe:sdks/typescript/packages/core/package.json#L1-L8	
OK	ag-ui-protocol/ag-ui@195215c274fe:sdks/typescript/packages/core/src/generated/schemas.ts#L748-L761	
OK	ag-ui-protocol/ag-ui@195215c274fe:sdks/typescript/packages/core/src/generated/schemas.ts#L799-L824	
OK	ag-ui-protocol/ag-ui@195215c274fe:sdks/typescript/packages/core/src/generated/schemas.ts#L851-L867	
OK	ag-ui-protocol/ag-ui@195215c274fe:docs/spec/1.0/basic/versioning.mdx#L22-L50	
OK	ag-ui-protocol/ag-ui@195215c274fe:docs/spec/1.0/basic/versioning.mdx#L112-L118	
OK	ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json#L559-L586	
OK	ag-ui-protocol/ag-ui@195215c274fe:spec/1.0/schema.json#L908-L932	
OK	ag-ui-protocol/ag-ui@195215c274fe:docs/spec/1.0/basic/patterns/interrupt-resume.mdx#L8-L40	
OK	ag-ui-protocol/ag-ui@195215c274fe:docs/spec/1.0/basic/patterns/interrupt-resume.mdx#L42-L79	
OK	mastra-ai/mastra@bb9afad45846:packages/playground-ui/package.json#L149-L160	
OK	mastra-ai/mastra@bb9afad45846:packages/playground-ui/package.json#L216-L225	
OK	mastra-ai/mastra@bb9afad45846:packages/playground-ui/package.json#L260-L272	
check-citations: 17 unique citation(s), 0 failure(s)
```

## csv

Command: `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/U3_web_app.md U3`

Exit 0.

```text
sources.csv: 13 rows; superseding 0 []; new 13
findings.csv: 10 rows; superseding 0 []; new 10
findings.csv: 31 rows; superseding 31 [FND-P5-012 FND-P12-018 FND-K3-024 FND-S3-001 FND-S3-006 FND-S3-015 FND-R3-016 FND-U4-001 FND-U4-006 FND-U4-012 FND-U2-001 FND-U2-002 FND-U2-005 FND-U2-006 FND-U2-007 FND-U2-009 FND-T2-001 FND-T2-002 FND-T2-003 FND-T2-004 FND-T2-005 FND-T2-006 FND-T2-008 FND-S7-006 FND-S7-010 FND-L7-009 FND-H2-008 FND-T3-001 FND-T3-008 FND-L6-006 FND-L6-012]; new 0
observation-obligations.csv: 12 rows; superseding 12 [OBS-K3-003 OBS-K3-004 OBS-S3-001 OBS-S3-003 OBS-U4-001 OBS-U4-002 OBS-U2-002 OBS-U2-003 OBS-U2-004 OBS-T2-001 OBS-T2-002 OBS-S7-002]; new 0
resource-log.csv: 3 rows; superseding 0 []; new 3
```

## landings

Command: `node docs/planning/tools/coordinator/landcheck.mjs docs/design/U3_web_app.md U3`

Exit 0.

```text
landcheck: 0 row(s) name done units (references in parentheses can be fine; landings that assign work must not)
```

## structure

Command: `python3 docs/design/U3_artifacts/structure-audit.py`

Exit 0.

```text
Structure: 43 unique headings; 38 requirements400–437; 13 screen rows; 9 ASCII wireframes; 4 Mermaid transitions
Routing: 10 new findings; 31/31 exact inherited claims/prefixes; 12/12 open observations with exact original question/evidence/readout/blocks
Errors: 0
```

## confidentiality

Command: `bash docs/planning/tools/confidentiality-sweep.sh`

Exit 0.

```text
clean (50 terms; contents, paths, commit messages, refs)
```

## secrets

Command: `node --env-file=.env docs/planning/tools/secrets-sweep.mjs`

Exit 0.

```text
secrets-sweep: 527 file(s), 4 env value(s) checked, 0 hit(s)
```

## terms

Command: `grep -rinf local-only-docs/confidentiality-terms.txt docs/design/U3_web_app.md docs/design/U3_artifacts --exclude-dir=node_modules --exclude-dir=out --exclude-dir=.venv`

Exit 1 means no matches (expected)

```text
(no output)
```

## Limits

Citation tooling validates17 pinned clone references; pinned raw A2UI URLs were fetched/read separately and recorded in source-read-log.md. New current A2UI pin is a three-path refresh only. No live conformance, assistive behavior, resource benchmark, actual presence or custody/recipient deployment claim follows. Paid legs cost0USD; host model inference unmetered, unknown. Resource elapsed30.55minutes measures first heartbeat through content freeze; validation followed immediately.

