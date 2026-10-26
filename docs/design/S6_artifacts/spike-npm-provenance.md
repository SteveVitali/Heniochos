# Spike measurement sheet — S6 / npm-provenance

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `S6` / `npm-provenance` |
| Question answered (one sentence) | For a sample of Heniochos candidate dependencies and one MCP stdio server package, how many locked packages carry verifiable npm registry signatures and provenance attestations, what does verification cost, and does `npm audit signatures` detect a change to an installed file? |
| Claim type | mechanism (coverage, tamper probe); performance (timings, N = 5, one host, provisional) |
| Spike code | `spikes/S6-npm-provenance/` at commit: uncommitted WIP |
| Author / session | S6 worker (Opus 5.5 XHigh, Q-38) |
| Started / finished | `2026-10-26T02:14:13Z` / `2026-10-26T02:15:46Z` |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 |
| CPU / RAM | Apple M3 Pro / 38,654,705,664 bytes |
| Runtime versions | Node v25.2.1 (an end-of-life line; spike tooling only, not the Q-46 reference runtime), npm 11.21.0 |
| Dependency versions | `spikes/S6-npm-provenance/package-lock.json` sha256 `76df1777a20f2d23d3c192d319047cb22ae385dda1673f930374220d2b0a1035`. Top-level packages and `dist.shasum`: `@modelcontextprotocol/client@2.3.1` 3220735690d1f1609f77dfff8b969714c1da9dc7; `@modelcontextprotocol/server-filesystem@1.0.0` af4d1b4851ffe0c394c6e1ac5135f2b4c3318508; `@modelcontextprotocol/ext-tasks@0.2.2` cd0af32a65236a99c437953d88ec9f437f5a29b7; `typebox@1.4.2` 9c4ac1372ef8d21d345c6bd42d4ca22ba8d91940; `yaml@2.9.1` c16233fb31944e705cfefaff38795587f57588ce; `@cedar-policy/cedar-wasm@4.13.0` ad216e17a4a23888ff7912784b26c5018000206d; `quickjs-emscripten@0.32.0` cd115a3a77ef66cae1ef91f72949766fffec58b8; `@anthropic-ai/sandbox-runtime@0.0.80` 690915b769e9869fb105d7cca9741b47435e0358; `zod@4.6.7` e806cf64a7f4e37635ce9f2f52c04c3766f75e5b. 122 packages locked in total. |
| Remote services | public npm registry `registry.npmjs.org` (packuments, keys, attestations); no account |
| Credentials used | none |
| Network conditions | home broadband; no VPN; no proxy |

## 3. Budget pre-flight

n/a (local only, $0).

## 4. Commands

```sh
# from the repo root
cd spikes/S6-npm-provenance
npm install --ignore-scripts --no-audit --no-fund     # .npmrc: ignore-scripts=true, min-release-age=7; 02:14:24Z, 3 s, 122 packages
node run.mjs --reps 5                                  # 02:15:03Z – 02:15:46Z
```

Version choice: for each top-level package, `npm view <pkg> time --json` at 2026-10-26T02:13:55Z, taking the newest non-prerelease version published before 2026-10-19T00:00:00Z (the 7-day floor). Newer versions existed for five of them (for example `@modelcontextprotocol/server-filesystem@2.0.1`, published 2026-10-25T00:05:17Z, and `@cedar-policy/cedar-wasm@4.14.0`, 2026-10-19T15:06:42Z).

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Package sample | `spikes/S6-npm-provenance/package.json` | not recorded (file is in the tree) | candidate dependencies named in S3, K3, U1 and S1, plus one MCP stdio server package |

## 6. Raw results

### 6.1 `npm audit signatures` (one warm-up discarded, five measured)

| Rep | Wall-clock (ms) | Exit | Audited | Verified registry signatures | Verified attestations |
|---|---|---|---|---|---|
| warm-up | 1213.5 | 0 | — | — | — |
| 1 | 878.3 | 0 | 122 | 122 | 19 |
| 2 | 862.1 | 0 | 122 | 122 | 19 |
| 3 | 915.4 | 0 | 122 | 122 | 19 |
| 4 | 883.7 | 0 | 122 | 122 | 19 |
| 5 | 845.4 | 0 | 122 | 122 | 19 |

`npm audit signatures --json`: `{ "invalid": [], "missing": [] }`.

### 6.2 Top-level packument fields (`npm view <pkg>@<v> dist --json`)

| Package | `dist.signatures` entries | Provenance attestation (`dist.attestations`, predicate) |
|---|---|---|
| `@modelcontextprotocol/client@2.3.1` | 2 | yes, `https://slsa.dev/provenance/v1` |
| `@modelcontextprotocol/server-filesystem@1.0.0` | 2 | yes, SLSA provenance v1 |
| `@modelcontextprotocol/ext-tasks@0.2.2` | 2 | yes, SLSA provenance v1 |
| `typebox@1.4.2` | 2 | yes, SLSA provenance v1 |
| `yaml@2.9.1` | 2 | **no** |
| `@cedar-policy/cedar-wasm@4.13.0` | 1 | yes, SLSA provenance v1 |
| `quickjs-emscripten@0.32.0` | 1 | **no** |
| `@anthropic-ai/sandbox-runtime@0.0.80` | 2 | yes, SLSA provenance v1 |
| `zod@4.6.7` | 1 | yes, SLSA provenance v1 |

### 6.3 Release age

119 distinct `name@version` entries checked against `npm view <name> time`; 0 younger than 7 days at the run.

### 6.4 Load-time tree digest (sha256 over each top-level package directory, excluding nested `node_modules`)

Sizes: 2,917 files and 41,018,797 bytes over the nine directories (largest `@cedar-policy/cedar-wasm`, 21 files, 13,070,753 bytes).

| Rep | All nine directories (ms) |
|---|---|
| 1–5 | min 63.6, median 69.4, max 317.6 (the first measured repetition; the warm-up digested only the first directory) |

### 6.5 Tamper probe

| Step | Result |
|---|---|
| File changed | `node_modules/yaml/README.md`, one newline appended (not executed by anything) |
| Tree digest before / after | `sha256:db2e274e…c8fb064` / `sha256:0229bbf7…a25df76` (changed) |
| `npm audit signatures` after the change | exit 0; 122 verified registry signatures; 19 verified attestations (change **not detected**) |
| Restored digest | `sha256:db2e274e…c8fb064` (equal to before) |

Raw output: `spikes/S6-npm-provenance/out/result.json` sha256 `af038fb6ffe0ef0dfe28da44c351d97b47a42bd952121f78e445275c72f046a4` (6,809 bytes); `out/audit-signatures-rep1.txt`, `out/audit-signatures-after-tamper.txt`, `out/audit-signatures.json`.

## 7. Repetitions and variance

| Condition | N | Mean | Median | Std dev | Min | Max | Not-scorable |
|---|---|---|---|---|---|---|---|
| `npm audit signatures`, 122 packages (ms) | 5 | 877.0 | 878.3 | 26.2 | 845.4 | 915.4 | 0 |
| Tree digest, nine directories (ms) | 5 | 117.6 | 69.4 | 111.8 | 63.6 | 317.6 | 0 |

Warm-up runs discarded: one for each condition (the digest warm-up covered one directory only, which is why repetition 1 is slow).

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| `min-release-age` in `.npmrc` | 7 | not tested against a violating version (every chosen version was already older than 7 days); recorded as untested, not as inert | §6.3 |

## 9. Cost per paid batch

n/a (no paid call).

## 10. Limitations and threats to validity

- One host, one network, one run of five repetitions; the timings are provisional and include registry round trips (the signature check fetches keys and attestation bundles).
- The sample is small and chosen, not random: 9 top-level packages and their 113 transitive packages. Provenance coverage of 19 of 122 (about 16 %) describes this sample, not npm at large. npm's own documentation example shows 74 of 1,267.
- `npm audit signatures` was run on Node v25.2.1 with npm 11.21.0; the npm docs advise a current npm for attestation verification.
- The tamper probe changed a documentation file. A change to an executable file would be equally invisible to `npm audit signatures`, because the command verifies the registry's signature over the locked `name@version:integrity` (npm docs), not the installed files; this was inferred from the docs and the probe, not tested on an executable file.
- Whether `min-release-age` is enforced by this npm version was not shown (no violating candidate).

## 11. Result and scope

- **Shown (mechanism, measured):** every locked package in the sample carried a verifiable registry signature, while provenance attestations covered 7 of 9 top-level packages and 19 of 122 locked packages. Registry signatures alone therefore cannot be the admission bar for "who built this", and provenance cannot be mandatory for every transitive package without excluding common dependencies (`yaml`, `quickjs-emscripten`).
- **Shown (mechanism, measured):** `npm audit signatures` does not detect a change to an installed file; a load-time tree digest does, at about 70 ms (median) for 41 MB across nine packages on this host.
- **Not shown:** behaviour against a compromised registry, a revoked key, or a tampered attestation; Sigstore bundle details; pnpm's equivalent behaviour.
- Acceptance layer: `measured-spike` evidence for a design choice; nothing here is live-executed product behaviour.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | 0 hits (300 files, run at the unit's close) |
| Raw captures redacted | n/a (no credentials, no headers captured) |
| Spike tree imports nothing from outside `spikes/S6-npm-provenance/` except declared deps | yes (`run.mjs` imports `node:` built-ins only) |
| Confidentiality term grep over the spike tree | clean excluding `node_modules/` and `out/` (2026-10-26T02:16Z); a later grep including the gitignored `node_modules/` found one chance match inside a minified third-party file (`quickjs-emscripten/dist/index.global.js`), so `node_modules/` was deleted after the measurements (`npm ci --ignore-scripts` restores it); the tree is clean with `out/` included |

## 13. Proposed resource-log rows

No paid batch, so no `inference_usd` row. The spike's wall-clock (about 3 minutes from `package.json` to the last measurement, plus writing this sheet) is included in the unit's single `elapsed_minutes` row in the note.
