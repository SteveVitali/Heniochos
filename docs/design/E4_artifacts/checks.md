# E4 document and source checks

Check completion stamp: **2026-10-27T01:03:10Z**. This records bounded document/source checks, not runtime evaluation or unit acceptance. Final source semantics remain subject to independent coordinator spot-check.

| Command / check | Result |
|---|---|
| `python3 docs/design/E4_artifacts/compare-sources.py` | 18 rows, 9 exact file pairs identical; LF output; measured per file at 2026-10-27T00:56:31Z |
| `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=gc.auto GIT_CONFIG_VALUE_0=0 node docs/planning/tools/check-citations.mjs docs/design/E4_bundles_integrity.md docs/design/E4_artifacts/source-readout.md --allow huggingface/OpenEnv@21fbb0ecb2a3e74110b59cf38a1b195decc75c88` | 23 unique code citations, 0 failures; gc disabled for exact-file reads |
| `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/E4_bundles_integrity.md E4` | 9 sources; 17 findings (10 superseding, 7 new); 5 observations (3 superseding, 2 new); 3 resource rows; exit 0 |
| `node docs/planning/tools/coordinator/landcheck.mjs docs/design/E4_bundles_integrity.md E4` | 0 new rows name done owners; exit 0 |
| `grep -rilf local-only-docs/confidentiality-terms.txt docs/design/E4_bundles_integrity.md docs/design/E4_artifacts --exclude-dir=node_modules --exclude-dir=out --exclude-dir=.venv` | no output; exit 1 means no matches; no E4 spike tree exists |
| `bash docs/planning/tools/confidentiality-sweep.sh` | clean: 50 terms; contents, paths, commit messages, refs; exit 0 |
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | 587 committable files checked, 0 hits; no values inspected or printed |
| Exact dispatch-field assertions over JSON/CSV | All 10 incoming claims are byte-for-byte preserved; original rationale/landing/evidence retained as prefixes. All 3 original observation questions/owners/readouts/required evidence/blocks unchanged; only 2 static reads satisfied, original live gate open. |
| Note/CSV correspondence | Four CSV fragments exactly match their artifact files; RFC-compatible parsing used; LF-only bytes. |
| Requirement/heading/fence checks | Exactly 36 unique emitted REQs, contiguous REQ-EVAL-500–535 within allocation; no duplicate headings; paired fenced blocks. |
| `git diff --no-index --check /dev/null <each E4 primary/artifact file>` | No output/whitespace errors across all eight then-existing files; Git difference-only exit 1 is normal. Final checks artifact is checked separately. |

The document assertion initially treated difference-only Git exit 1 as a failure despite empty diagnostics; this local checking mistake was corrected and the complete assertion rerun passed. It was not a document whitespace defect or an upstream/runtime test failure.

No product tests, hosted model calls, integration execution, Docker activity or installed upstream code ran. STOP-PAID was retained. The native inference resource value remains unmeasured.
