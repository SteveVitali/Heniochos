# U5 validation

Written 2026-10-26T23:42:20Z. This validates the design packet, not an installer, release, runtime, protocol peer or browser.

| Check | Result |
|---|---|
| Pinned citation resolver | 7 unique original-pin citations, 0 failures; git automatic GC disabled through GIT_CONFIG_COUNT; no checkout moved |
| Current Registry URL citations | 11 unique pinned SHA/path/range citations resolved against the actual fetched raw files; bounded ranges; 9 source file hashes/read scopes in source-reads.csv |
| Proposed CSV blocks | 9 sources; 19 findings (13 superseding, 6 new); 9 observations (6 superseding, 3 new); 3 resource rows; all parse |
| New landing audit | 0 rows name accepted units as new landing/owner |
| Structure and allocation | 49 unique headings; all required closing sections once; 43 unique requirement bullets REQ-DX-500–542 |
| Inherited evidence | All 13 original finding claims exact; all 6 original observation questions/evidence/readouts/blocks exact and open; latest entire history prefixes preserved including FND-L7-009 |
| Own-path term grep | No output, grep exit1 (no match) |
| Full confidentiality sweep | clean (50 terms; contents, paths, commit messages, refs) |
| Secrets sweep | 555 files and4 environment values checked;0hits; no values printed |

Primary SHA-256 at these checks: `81d58435de6102221c38e8322fe5fec29d285f9d48c2b0bf92b98a60f45d6b18`.

Commands executed:

```sh
GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=gc.auto GIT_CONFIG_VALUE_0=0 node docs/planning/tools/check-citations.mjs docs/design/U5_distribution.md --allow agentclientprotocol/registry@1a52bbd4fc455f139879adfb24b16e887dcdf11a --allow modelcontextprotocol/registry@3ba097b05c41437aaaaccd2c65b8054eb56e68e5
node docs/planning/tools/coordinator/csvcheck.mjs docs/design/U5_distribution.md U5
node docs/planning/tools/coordinator/landcheck.mjs docs/design/U5_distribution.md U5
python3 docs/planning/work/U5/verify-note.py
grep -rilFf local-only-docs/confidentiality-terms.txt docs/design/U5_distribution.md docs/design/U5_artifacts
bash docs/planning/tools/confidentiality-sweep.sh
node --env-file=.env docs/planning/tools/secrets-sweep.mjs
```

The manual source reads are logged in docs/planning/work/U5/progress.md. Current Registry documents were fetched by exact raw URL without dependency downloads or live protocol calls; check-citations covers existing shared clones, while the additional structural verifier covers these raw URL citations. No full newer repository audit, actual Registry validation workflow, package install or TUF implementation result is implied. A guessed marketplace URL/versioned TUF URL was inaccessible via web, and a later optional direct markdown fetch returned403; neither supplied evidence. The successfully read official marketplace HTML and TUF displayed revision1.0.37 are the cited sources.

Parent review qualifications applied before checks: evidence classes use current-program derivation; authenticated-channel loss clears controlled content/drafts; non-yielding in-process callbacks require observed outer-host stop; TUF permits expired intermediate roots during valid continuity and checks final expiry; timestamp/snapshot key rotation invalidates their cached metadata. L4 remains an unaccepted integration input at this readout.

No shared state, other worker path, product code or Git commit was written. No package install, dependency download, paid call, Docker/system change, account, publishing or workflow action occurred. Paid calls USD0; session inference cost unmeasured. All observation gates remain open. This is a worker return for independent review, not acceptance.

Return-boundary recheck 2026-10-26T23:44:34Z: structural/source/history checks still pass against current shared rows; own-path term grep remains clean; secrets sweep including this report checked 556 files and 4 environment values with 0 hits. Primary content/hash unchanged.
