# L3 local measurement — shell-parser

**Measured:** 2026-10-26T18:11:48Z · **Sheet written:** 2026-10-26T18:16:54Z
**Host:** macOS 14.4, Darwin 23.4.0, arm64. **Runtime:** Node v25.2.1. No Linux or Windows run. This is a disposable design fixture, not product code.
**Budget:** local-only USD 0; STOP-PAID respected; no account, provider, Docker or credential used. Network use was public package/source download only. No list-price inference use.

**Exact command:** `node spikes/L3-shell-parser/run.mjs`. The runner reads its fixed JSON input and writes ignored `out/result.json`; it executes none of the shell corpus. Packages were fetched from public registry metadata, verified against `dist.shasum`, and unpacked without install scripts. The schema runner launches four child Node processes with an explicit environment allowlist (`PATH` only), 15-second timeout, and one path uses `--disallow-code-generation-from-strings`.
**Raw evidence preserved:** `shell-parser-results.json`, sha256 `d6dd2a2736dad19a495af0776c8c07d34e8df493c9ee2a9a8925660582388e0a`; expected corpus `shell-parser-cases.json`; runner sha256 `c7856918be5e25b136703535e749813ff9d49713739f51cafc098205a8056e3e`. Evidence remains after deletion of the spike.

## Inputs, pins and licences

| Package | Version | Publication | Unpacked bytes | dist.shasum | Licence text read |
|---|---|---|---:|---|---|
| unbash | 6.0.0 | 2026-10-16T10:00:19.455Z | 360313 | `026d16923e4195d0050ea6f97977e7f9c67319a5` | ISC; primary package licence |
| web-tree-sitter | 0.27.1 | 2026-10-08T17:49:13.235Z | 4687401 | `a3ee99cba502fa3a9a6b29d14d9964ceb4e98666` | MIT; primary package licence |
| tree-sitter-bash | 0.25.1 | 2025-12-02T17:04:10.031Z | 20282555 | `78499ecf8930db57bfe46581f948387ed78a0470` | MIT; primary package licence |
| shell-quote | 1.12.0 | 2026-10-02T14:58:24.476Z | 26348 | `e98fdfd2e921d8a58ae2820f4fc0f75c39f09675` | MIT; primary package licence |

The original npm lockfile remains unchanged in `docs/planning/work/L3/spike-shell-parser-package-lock.json`, sha256 `c46e5a08df632850d332ad6e48066ade7f4689e0809d69cf8c509bd7abef4184`; it is not duplicated in the tracked spike because an integrity string trips the term sweep. It includes screened `sh-syntax@0.7.0` (MIT) and build-support packages; the measured runtime pair does not import them. `tree-sitter-bash` carries native and source files, but this runner loads only its supplied WASM grammar.

## Results and repetitions

36 hand-labelled cases cover sequences, Boolean lists, pipelines, quoting, substitutions, ordinary and `/dev/null` redirections, heredocs, wrappers, syntax errors, globs, and expansions. Results contain every expected/actual decomposition and explicit interpreter/wrapper names. The prefix check requires every decomposed command to match; `git status && rm -rf scratch` fails the simulated allow set. Opaque scripts are never treated as empty commands.

| Adapter | Correct corpus outcomes | Five measured ms/parse values | Median ms/parse | Range ms/parse |
|---|---:|---|---:|---|
| unbash | 36/36 | 0.004387, 0.004605, 0.003971, 0.003805, 0.003922 | 0.003971 | 0.003805–0.004605 |
| tree-sitter-wasm | 36/36 | 0.013585, 0.013670, 0.012812, 0.012382, 0.011395 | 0.012812 | 0.011395–0.013670 |

Each measured sample is 100 complete corpus passes (3,600 parses); N=5, after one additional 3,600-parse warm-up discarded per adapter. Timings include grammar parsing, conservative AST checks and literal extraction; tree allocations are deleted after each call. No cold-start or peak-memory claim is made. The raw result contains a single initialization observation, which is not a benchmark.

**Knob-effect check:** safe literal → exact argv; substitutions, globbing, control flow or malformed syntax → opaque; ordinary redirect → opaque, `/dev/null` redirect → decomposed. Adding a second disallowed command changes the all-members grant decision. In an exploratory run the tree adapter incorrectly flattened a brace-expansion child; recursive node validation fixed it before this recorded measurement. This was an adapter bug, not evidence that tree-sitter misparsed the input.

**Decision:** propose `unbash@6.0.0` behind an injected parser seam: it passes this bounded corpus with no runtime dependencies and lower package mass; its newer grammar requires L7 differential/fuzz coverage before a security release. Tree-sitter WASM remains an alternative, with a separate grammar/runtime and decode guard. Neither parser proves executable safety; the sandbox and authority policy remain mandatory.

**Limits:** small hand-labelled corpus; no exhaustive Bash conformance, malicious-parser memory test, shell-version matrix, long inputs, or differential fuzzing. Literal-forbid extraction and the entire S3 decision engine were not implemented here; L7 owns those fixture extensions. No shell corpus is executed.

## Hygiene and retention

No provider keys, environment dump, captured user content or proprietary material are present. The corpus is synthetic. Dependency tarballs and unpacked packages remain ignored WIP; scripts contain no product imports. Final term, confidentiality, secrets and citation checks are recorded in the note and progress log. Resource accounting: paid spike spend = USD 0; inference accounting for the design session is not measured.
