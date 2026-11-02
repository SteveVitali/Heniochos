# U6r2 validation — source-only return

Recorded: 2026-11-02T01:49:31Z from `date -u +%FT%TZ` at the measurement. Fresh independent semantic review is pending. These checks neither accept the unit nor execute any proposed product example.

| Check actually run | Result |
|---|---|
| `python3 docs/design/U6r2_artifacts/check-repair.py` | PASS at2026-11-02T01:49:31Z;32ancestor hashes,69source hashes,128original/190first-repair/199current rows,9added/7changed/183unchanged,40parts,0newpackages,37cases/284responsibility mappings,12preserved observations open. Full JSON in coverage-check.json. |
| `node docs/planning/tools/check-citations.mjs docs/design/U6r2_public_case_coverage.md` | 0 unique repository citations,0failures. The note derives from accepted local design contracts; exact bodies/scopes and hashes are in actual-source-reads.csv. This tool does not validate local prose semantics. |
| `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/U6r2_public_case_coverage.md U6r2` |4sources,2new findings,0observations,3resource rows;0supersessions; exit0. |
| `node docs/planning/tools/coordinator/landcheck.mjs docs/design/U6r2_public_case_coverage.md U6r2` |0row assignments to done units; exit0. |
| `rg -i -l -f local-only-docs/confidentiality-terms.txt docs/design/U6r2_public_case_coverage.md docs/design/U6r2_artifacts` |No output (exit1 means no matches); only path output enabled if a hit had occurred. Earlier own Python case-insensitive scan also had0hits. |
| `bash docs/planning/tools/confidentiality-sweep.sh` |clean (50terms;contents,paths,commit messages,refs). |
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` |739files,4env values checked,0hits on the first pass; values were never printed. |

The exact four proposed CSV blocks are byte-equal after text newline normalization to their artifact mirrors; all ancestor files are verified by raw SHA-256 bytes. Recipe identities and the8historical observation rows are copied byte-for-byte from U6r1; the4original observation proposals are copied byte-for-byte from U6. These files are preservation artifacts, not new superseding proposals. Both original finding sets remain unmerged; this unit proposes only FND-U6r2-001/002, open at X1/X3/X4/O1.

The final return manifest hashes the primary and every sibling artifact other than itself. `check-repair.py` verifies it when present, prints only and never mutates it. The final post-manifest result and final hygiene pass are also retained in the worker WIP log. The timestamped manifest is the authoritative frozen return identity.

Limits: no external implementation reread, runtime fixture, compiler/import check, model/provider/browser call, installation, paid leg, Docker or user study. C0 context operation semantics do not prove a C0 public binding exists. Browser selector/action schemas and other named convergence gates stay unresolved and typed unsupported. No requirement or observation was satisfied. Native worker inference cost is unmeasured; paid service calls0. No worker commit/push/shared-state write.

Final pre-freeze validation at 2026-11-02T01:51:11Z: read-only checker PASS again at2026-11-02T01:50:25Z; citation0failures, CSV4/2/0/3 and landing0; own rg no output; full confidentiality clean50terms; secrets741files/4env values/0hits. No concurrent-worker finding was reported. The §8 acceptance order is explicitly U6r2, then qualified U6r1, then qualified U6, with original-before-qualification within each ancestor.
