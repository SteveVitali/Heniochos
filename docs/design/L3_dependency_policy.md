# L3 — Dependency, licence and supply-chain policy

**Stream:** L · **Kind:** design
**Researched:** 2026-10-26
**Author:** recovery worker `/root/l3_recovery`, Codex session `01a17961-0c3f-73d0-83f1-49e4d52fbde0`, GPT-6 Astra xhigh (Q-52/Q-53)
**Ledger rows covered:** L3
**Allocated REQ range:** REQ-PLAT-200 … REQ-PLAT-299
**Pins:** Exact repository and package identities are recorded in `L3_artifacts/source-pins.csv` and the source rows below; cloned repositories remain under `/Users/stevenvitali/heniochos-audits/`, with their HEADs unchanged. Package evidence and fixture digests are recorded in the measurement sheets.
**Confidence overall:** medium — primary licence texts and bounded local fixtures support admission choices; the distribution CI and release process are proposed and have not been implemented.

## 0. Scope and method

L3 owns three policy parts: licence classification (§3), dependency admission and updates (§4), and CI evidence evaluation with release inventory (§5). They govern what Heniochos builds and distributes, including development tools, bundled runtimes and helpers. They do not impose Heniochos's distribution allowlist on user-installed extensions or grant a right to use a third-party service. S6's verification evidence and pure evaluator are reused with a project-owned policy. No product code is written.

The interrupted worker's files were discovery leads only. This recovery re-read the brief, AGENTS.md and CONVENTIONS in full, then the bounded dispatch and accepted-note anchors; each source actually relied on is recorded in the WIP source-read log. Licence screening is not a nine-slice behaviour audit: loop, context, tools, persistence, orchestration and protocol internals are outside this licence pass. Shell and schema observations are disposable local fixtures, with no paid calls. Accepted notes are cited as prior-program contracts, not as new observations of their subjects. A read-only helper located licence texts; the worker re-read relied-on text.

Q-6's floor remains seven full days for every artifact in the resolution closure, with Q-47's reviewed security-fix exception. Q-35 permits copying OSI code subject to its obligations; this policy does not reinstate the rejected blanket copyleft-copying ban. Q-11's Apache-2.0 posture still needs final ratification. Q-34 independently excludes Helix as an integration dependency. Q-46 and U1 keep native and vendor dependencies in satellites. All rules below are proposed requirements until synthesis dispositions them.

## 1. Summary

- Automatically admit only reviewed MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause and ISC components whose actual distributed files satisfy the selected expression and whose notices are retained. Other OSI licences receive an artifact-specific compatibility and obligations review; unknown and non-OSI licences do not enter the open-source distribution by default.
- Treat SDK, service, executable and bundled subtree as different subjects. A permissive SDK does not relicense its server; a manifest label does not override an enterprise subtree. User-supplied proprietary participants remain optional external peers with typed absence and no redistribution.
- Commit exact direct pins, the complete lockfile, source/digest evidence, age metadata, licence decisions and provenance expectations. Resolve with pinned pnpm and `minimumReleaseAge: 10080`; independently evaluate every locked artifact so frozen installs cannot bypass the floor.
- Networked collectors feed the same pure evaluator used by S6. CI treats `consent` as a failure awaiting a signed human review; it never auto-approves its own exception. Release inventory covers npm, PyPI, Cargo, WASM, binaries, runtime archives and container layers, including target-specific optional dependencies.

## 2. Findings and evidence

<a id="f1"></a>

### F1 — Repository labels do not describe every distributed component

**Claim:** The primary licence texts permit several useful integrations but require artifact-level boundaries, including explicit exclusion of enterprise code and separate review of copyleft components.
**Status:** VERIFIED for the files in the following table; no whole-repository licence census is claimed.
**Evidence class:** inspected-code
**Evidence:** Exact 40-character pins, capture paths and URLs are in [source-pins.csv](L3_artifacts/source-pins.csv). The following are primary-text reads, not forge licence labels.

| Subject | Primary text at the recorded pin | Distribution decision |
|---|---|---|
| Helix | `helixml/helix@3757f381499f:LICENSE.md#L1-L8`, `helixml/helix@3757f381499f:LICENSE.md#L47-L50`, `helixml/helix@3757f381499f:LICENSE.md#L61-L66`; `helixml/helix@3757f381499f:for-mac/LICENSE#L1-L29`: subscription restrictions and separate desktop terms | Excluded as a dependency independently by Q-34. No copying; positioning only. |
| Typesense | `typesense/typesense@a9d9b6905893:LICENSE.txt#L195-L228`, `typesense/typesense@a9d9b6905893:LICENSE.txt#L235-L250`: GPL-3.0 source/distribution conditions; `typesense/typesense@a9d9b6905893:README.md#L342-L352` distinguishes daemon and clients | External server integration allowed as an architectural choice; bundling or copying requires a GPL obligations review. Client artifact needs its own review. |
| Zed | `zed-industries/zed@5adae449a366:README.md#L30-L34`; `zed-industries/zed@5adae449a366:crates/agent/Cargo.toml#L1-L6` GPL-3.0-or-later; `zed-industries/zed@5adae449a366:crates/gpui/Cargo.toml#L1-L9` Apache-2.0; both root licence texts read | No repository-wide permissive classification. File/crate-specific OSI copying may be proposed under Q-35; linking and distribution terms reviewed first. |
| Oracle Agent Spec | `oracle/agent-spec@592a94a46cf5:README.md#L126-L129`; `oracle/agent-spec@592a94a46cf5:LICENSE-APACHE.txt#L67-L96`, `oracle/agent-spec@592a94a46cf5:LICENSE-APACHE.txt#L97-L122` and `oracle/agent-spec@592a94a46cf5:LICENSE-UPL.txt#L3-L29`; `oracle/agent-spec@592a94a46cf5:tsagentspec/package.json#L1-L9` labels UPL-1.0, `oracle/agent-spec@592a94a46cf5:pyagentspec/setup.py#L56-L60` labels the dual choice | Record the selected branch for the actual files. Do not call the published TS package Apache merely because the root offers a choice; UPL admission needs explicit review. |
| AG-UI | `ag-ui-protocol/ag-ui@195215c274fe:LICENSE#L1-L21`; `ag-ui-protocol/ag-ui@195215c274fe:sdks/typescript/packages/core/LICENSE#L1-L21` and `ag-ui-protocol/ag-ui@195215c274fe:sdks/typescript/packages/core/package.json#L1-L8` MIT; `ag-ui-protocol/ag-ui@195215c274fe:integrations/agent-spec/python/pyproject.toml#L1-L5` dual Apache/UPL | MIT core candidate; integration dependencies separately scoped. |
| verifiers | `PrimeIntellect-ai/verifiers@c5fd0582ed76:LICENSE#L1-L21`; `PrimeIntellect-ai/verifiers@c5fd0582ed76:pyproject.toml#L5-L14` MIT | Optional Python bridge candidate; environment packages, models and datasets are separate subjects. |
| OpenEnv | `huggingface/OpenEnv@c696fe24f754:LICENSE#L1-L28` BSD-3-Clause; `huggingface/OpenEnv@c696fe24f754:envs/carla_env/server/carla_agents/LICENSE#L1-L25` MIT | Bridge candidate; the repository grant does not establish every simulator, dataset or container layer's rights. |
| LiteLLM | [root licence](https://raw.githubusercontent.com/BerriAI/litellm/dddbaa803d6e9fcc862ea7a5412f771cb1ae040e/LICENSE) L1–25 excludes enterprise; [enterprise terms](https://raw.githubusercontent.com/BerriAI/litellm/dddbaa803d6e9fcc862ea7a5412f771cb1ae040e/enterprise/LICENSE.md) L1–37 restrict production; [pyproject](https://raw.githubusercontent.com/BerriAI/litellm/dddbaa803d6e9fcc862ea7a5412f771cb1ae040e/pyproject.toml) L54–55,79–84 includes `litellm-enterprise==0.1.79` in the proxy extra | MIT core is not permission to ship the proxy extra's enterprise closure. External gateway only unless an exact OSS-only closure is separately reviewed. |
| Portkey gateway | [LICENSE](https://raw.githubusercontent.com/Portkey-AI/gateway/669825cbe89ee51569918b8f78a9db486fd69dd4/LICENSE) L1–21 MIT; package L16–23 includes that file | Public source candidate; hosted terms and future ownership changes remain separate. |
| Bifrost | [LICENSE](https://raw.githubusercontent.com/maximhq/bifrost/b1f966a587a2f4ec0941bd668399674615df3203/LICENSE) L1–5,66–121 Apache-2.0; README L60–73 markets enterprise capabilities without establishing their grant | Public source candidate; no assumption that enterprise products share this grant. |

**Retrieved:** pinned reads 2026-10-26T18:12:44Z–2026-10-26T18:16:55Z; individual captures in the source manifest.
**Counter-evidence:** Several components are permissive and can be admitted; the policy therefore separates automatic classification from an OSI exception rather than excluding a whole ecosystem. These reads do not prove the complete transitive or binary closure.
**Implication for the spec:** §3 evaluates the shipped files and selected extras, not a repository badge. It records the choice for `OR`, satisfies all applicable `AND` terms and blocks unknown scope.
**Outline delta:** EXTENDS landscape licence boundaries with exact artifact decisions; preserves Q-35.

<a id="f2"></a>

### F2 — Adapter SDK licences and service licences are different evidence

**Claim:** The read Temporal and Restate native-source licences are MIT; DBOS's SDK is MIT with an optional enterprise peer, while its Conductor service remains separately proprietary.
**Status:** PARTIALLY VERIFIED — source licence identity verified; reproducible binary provenance and complete native dependency licence closure remain open.
**Evidence class:** inspected-code / official-docs / prior-program
**Evidence:** [native-licence-evidence.md](L3_artifacts/native-licence-evidence.md) records the exact source association and checks. `@temporalio/core-bridge@1.24.0` contains `sdk-core/LICENSE.txt` identical to the MIT text at `temporalio/sdk-rust@db635f0f21b0168a01f993e0f1b6c0f1983ec2bc`; the `sdk-typescript` v1.24.0 tag's gitlink selects it. `restate-sdk-shared-core@8.1.0` LICENSE L1–21 is MIT; its Cargo manifest L12–35 and binding dependency are read. `npm:@dbos-inc/dbos-sdk@5.3.0:package.json#L106-L119` separates ordinary dependencies from the optional `@dbos-inc/dbos-enterprise` peer. [DBOS Conductor terms](https://www.dbos.dev/conductor-license), updated December 2025, distinguish development/testing from production licensing and redistribution. R6 §3 supplies the accepted server/SDK matrix; the Restate BSL Additional Use Grant and Inngest SSPL section 13 remain L4's legal interpretation task.
**Retrieved:** pinned reads 2026-10-26T18:14:33Z–2026-10-26T18:25:54Z; crate metadata 2026-10-26T18:25:54Z; Conductor page 2026-10-26T18:05:09Z.
**Counter-evidence:** A matching source licence does not prove the `.node` or WASM binary was built from that source, and an optional peer still creates an integration path. No assertion of an entirely MIT native closure is made.
**Implication for the spec:** SDK-only adapters are conditional satellites. Do not redistribute Conductor, BSL or SSPL servers by default; a missing proprietary peer produces a typed unavailable feature. Document external server deployment with the actual licence link and scope, without asserting unrestricted team hosting.
**Outline delta:** EXTENDS R6's dependency boundary and answers OBS-R6-003 at its required licence-read level.

<a id="f3"></a>

### F3 — Release-age settings need an independent artifact check

**Claim:** Package-manager controls can enforce the floor during resolution, but version-sensitive defaults, missing metadata, lock behavior and special dependency classes make a complete independent check necessary.
**Status:** VERIFIED as documented controls; independent Heniochos check is proposed, not executed.
**Evidence class:** official-docs / prior-program / derivation
**Evidence:** [pnpm dependency resolution settings](https://pnpm.io/settings/dependency-resolution) specify age in minutes across transitive dependencies, exact-version exclusions, missing-time behavior, lockfile trust controls and the `configDependencies` exception for version-plus-integrity pins. Current documentation describes rechecking loaded locks with `trustLockfile: false`; this must not be flattened into the older L1 fixture's version behavior. [Build settings](https://pnpm.io/settings/build) distinguish dependency scripts from `.pnpmfile.mjs`; ignoring scripts alone does not disable that hook. [npm config](https://docs.npmjs.com/cli/v12/using-npm/config/) describes `min-release-age`, `before` precedence and exclusion patterns; npm 12 behavior was not locally measured. L1 F16 is the prior-program observation that explicit pnpm 10 and Bun settings rejected a young transitive candidate.
**Retrieved:** pnpm/npm fetch 2026-10-26T18:05:09Z; refreshed 2026-10-26T18:26:42Z. L1 pinned-note read 2026-10-26T18:03:00Z–2026-10-26T18:06:49Z.
**Counter-evidence:** Current pnpm explicitly supports checking loaded locks. That reduces one bypass, but cannot establish licence, native-binary or cross-ecosystem closure by itself. A documented npm feature is not an observed conformance result.
**Implication for the spec:** Require pinned pnpm for Heniochos-managed extension installs, and `minimumReleaseAge: 10080` plus independent full-lock evaluation for Heniochos builds. Library consumers may use npm; alternate managed installers require an equivalent conformance suite.
**Outline delta:** CONFIRMS Q-6; EXTENDS L1's resolver result to frozen locks and non-npm artifacts.

<a id="f4"></a>

### F4 — Provenance is useful only with fixed expectations

**Claim:** Provenance links an artifact to a source and build identity, while admission still needs explicit source, workflow and builder expectations and a separate safety review.
**Status:** VERIFIED as documentation; Heniochos defaults are a design derivation.
**Evidence class:** official-docs / specification / prior-program
**Evidence:** [npm provenance limitations](https://docs.npmjs.com/generating-provenance-statements/) distinguish source/build transparency from safety. [SLSA v1.2 artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts) requires verified provenance and comparison against expected builder, source and build parameters. S6 F7/F18/§7.4 provides the accepted `VerificationEvidence`, `TrustPolicy`, `evaluate` seam and `floor-exception` shape.
**Retrieved:** web fetch 2026-10-26T18:17:33Z; S6 read 2026-10-26T18:03:00Z–2026-10-26T18:06:49Z.
**Counter-evidence:** The accepted S6 sample found missing provenance for useful packages. Therefore absence is an explicit exact-artifact waiver, not proof of maliciousness and not an implicit pass.
**Implication for the spec:** Direct dependencies require verified provenance against recorded expectations or an approved version/digest-bound absence waiver. Verify transitive provenance when present and reject downgrade/identity changes without human re-consent. Registry signatures, age and vulnerability review remain separate checks.
**Outline delta:** CONFIRMS S6's trust distinction and EXTENDS it to the project-owned distribution policy.

<a id="f5"></a>

### F5 — Direct TypeBox checking avoids code generation at the selected pin

**Claim:** TypeBox 1.3.37's direct schema checker handled the bounded malicious-looking JSON corpus without invoking Function, while Compile's non-accelerated fallback still built source and probed Function once.
**Status:** VERIFIED for this fixture and inspected paths, not a universal security proof.
**Evidence class:** measured-spike / inspected-code
**Evidence:** [schema sheet](L3_artifacts/spike-schema-validator.md), exact package digest and raw results. `npm:typebox@1.3.37:build/schema/check.mjs#L6-L13` directly calls the engine; `build/schema/build.mjs` L11–39,97–104 builds and optionally evaluates generated code; `build/system/environment/evaluate.mjs` contains the environment probe and Function evaluation. `build/schema/engine/_refine.mjs`, `format.mjs` and `_regexp.mjs` show remaining callback and regex surfaces. Six schemas × four modes all produced expected good/bad outcomes; direct mode and direct mode under Node's code-generation prohibition each made zero Function calls and generated zero code characters. N=5 timing samples per schema/mode, warmups discarded.
**Retrieved:** measurement 2026-10-26T18:09:21Z; package code reads 2026-10-26T18:06:49Z–2026-10-26T18:16:55Z.
**Counter-evidence:** Direct checking still interprets regexes and extension callbacks. Six crafted schemas do not prove complete injection resistance or bounded execution.
**Implication for the spec:** Untrusted input is bounded plain JSON, rejects executable extensions such as `~refine`, uses only local refs and a frozen trusted format registry, and calls direct `Check` in a terminable worker. Never route it through Compile, Build or Code. TypeBox remains behind U1's replaceable schema seam.
**Outline delta:** EXTENDS U1's untrusted-schema rule; satisfies the bounded comparison in OBS-U1-002.

<a id="f6"></a>

### F6 — A small parser corpus supports unbash as a conditional candidate

**Claim:** Conservative adapters over unbash 6.0.0 and tree-sitter-bash 0.25.1 both classified all 36 labelled cases correctly, with unbash requiring fewer distributed bytes and no runtime dependencies.
**Status:** VERIFIED for the recorded corpus; security-engine completeness unverified.
**Evidence class:** measured-spike / inspected-code
**Evidence:** [shell sheet](L3_artifacts/spike-shell-parser.md), raw outcomes and N=5 timing samples. unbash ISC text, tree-sitter and web-tree-sitter MIT texts, and shell-quote MIT text were read in the published artifacts. Median adapter parse times were 0.003971 ms and 0.012812 ms on the single host. Ordinary redirects, expansions and malformed syntax become opaque; permitted literal lists retain every command. A recursive tree guard fixed an exploratory adapter error with brace expansion before the final run.
**Retrieved:** measurement 2026-10-26T18:11:48Z; primary licence reads 2026-10-26T18:06:49Z–2026-10-26T18:25:40Z.
**Counter-evidence:** No exhaustive Bash conformance, adversarial resource campaign or complete forbid extraction was run. Timings are provisional microbenchmarks; shell corpus was never executed.
**Implication for the spec:** Choose unbash behind an injected parser interface for the next fixture; full policy/fuzz coverage gates production admission. A parser error, limit or unsupported node yields opacity, never an empty list or an allow. Wrappers/interpreters still need explicit grants, and forbids must inspect the applicable literal structure through opacity.
**Outline delta:** CONFIRMS S3's decomposition contract; supplies OBS-S3-002's bounded parser comparison and an X3 ADR candidate.

<a id="f7"></a>

### F7 — Package-specific terms and release timestamps change admission

**Claim:** Primary package checks found materially different terms from a generic permissive label and one candidate that had not reached the floor.
**Status:** VERIFIED for the 18 recorded package identities; complete transitive admission remains conditional.
**Evidence class:** inspected-code / local-measurement
**Evidence:** [package-evidence.json](L3_artifacts/package-evidence.json) contains public registry URLs, individual fetch stamps, publication times, shasum/SHA-256, sizes and dependency declarations. YAML 2.9.1's LICENSE is ISC. MCP client 2.3.1's LICENSE L1–6 explains Apache-2.0 new contributions, retained original MIT contributions and separately licensed documentation; keep both applicable code notices and review documentation independently. Cedar WASM 4.13.0's tarball lacks a LICENSE file, although its recorded source [Apache licence](https://raw.githubusercontent.com/cedar-policy/cedar/324d3c09fc94ab91464ec340eb81e4b167deb6f5/LICENSE) supplies the source grant. `dependency-cruiser@18.7.0`, published 2026-10-19T19:55:19.067Z, was less than seven days old at inspection.
**Retrieved:** package fetches 2026-10-26T18:07:11Z and 2026-10-26T18:07:12Z (individual timestamps in artifact); licence reads through 2026-10-26T18:16:55Z.
**Counter-evidence:** Metadata alone does not prove licence coverage; Cedar's missing packed notice can be remediated only after confirming binary/source correspondence and all bundled licences. Inspection of a young package is not permission to execute it.
**Implication for the spec:** dependency-cruiser is quarantined, never installed or executed here, and becomes age-eligible at **2026-10-26T19:55:19.067Z** only after refreshed metadata/digest checks; no Q-47 exception is invoked. §6 gives conditional package choices rather than declaring a fully admitted production lock.
**Outline delta:** EXTENDS U1's dependency candidates with artifact-specific decisions.

<a id="f8"></a>

### F8 — Bundled runtime licences extend beyond their own MIT grant

**Claim:** Bun and Node distributions contain separately licensed components, so executable packaging requires a target-specific bundled inventory.
**Status:** VERIFIED for the inspected sections; a complete runtime-distribution audit is pending.
**Evidence class:** inspected-code / prior-program
**Evidence:** [Bun v1.4.3 LICENSE](https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/LICENSE.md) L1–52: own MIT, statically linked JavaScriptCore/WebKit LGPL-2, tinycc LGPL-2.1, zstd alternative terms and relinking guidance. [Node v26.12.0 LICENSE](https://raw.githubusercontent.com/nodejs/node/v26.12.0/LICENSE) L1–23,49–58,371–398,938–963: own MIT and bundled notices including Unicode and libuv. L1 F13 describes Deno's separately fetched compile runtime; L5 owns package-format decisions.
**Retrieved:** primary fetch 2026-10-26T18:14:33Z; read through 2026-10-26T18:16:55Z.
**Counter-evidence:** A developer's use of a tool is distinct from distributing its compiled runtime. The read sections do not establish every component of a Node SEA or Bun executable.
**Implication for the spec:** Default release packaging must not bundle an unreviewed runtime. Bun compiled artifacts wait for L4's LGPL compliance decision, not a blanket copyleft prohibition; Deno base archives need exact URL/digest/age evidence and offline reuse. L5 retains its packaging responsibility.
**Outline delta:** CONFIRMS L1's correction to the unqualified Bun MIT claim; EXTENDS the release bill of materials.

<a id="f9"></a>

### F9 — Python release age belongs to the selected wheel or source artifact

**Claim:** The PyBridge policy must check each distribution file, including late-uploaded wheels, rather than treating a version's earliest release timestamp as sufficient.
**Status:** VERIFIED as resolver documentation; bridge enforcement is proposed.
**Evidence class:** official-docs / derivation / prior-program
**Evidence:** [uv settings](https://docs.astral.sh/uv/reference/settings/) describe `exclude-newer` by distribution upload time and absolute RFC3339 timestamps or durations, plus package exceptions. E3 §5.3–5.6 defines the accepted `heniochos/pybridge@1` isolated venv, exact lock and ambient-config redirection.
**Retrieved:** web fetch 2026-10-26T18:17:33Z; E3 read 2026-10-26T18:03:00Z–2026-10-26T18:06:49Z.
**Counter-evidence:** An older source release may have a newly uploaded platform wheel. No new uv execution was performed here.
**Implication for the spec:** Pin wheel/source hashes per target, include extras and build dependencies, use an absolute cutoff, and fail closed on missing upload times. Container, simulator, dataset and model licences remain independently scoped.
**Outline delta:** EXTENDS E3's bridge with cross-ecosystem release-floor enforcement.

<a id="f10"></a>

### F10 — One pure evaluator can serve two owners without conflating policies

**Claim:** Reusing S6's evidence engine with distinct project and operator policies gives reproducible decisions while preserving the operator's extension freedom.
**Status:** UNVERIFIED implementation; specified derivation.
**Evidence class:** derivation / prior-program
**Evidence:** S6 §7.4's `VerificationEvidence`, `TrustPolicy`, pure `evaluate` and §3.4 signed first-party manifest. If network I/O, current time or mutable package-manager config is consulted inside the evaluator, identical evidence can yield different outcomes; therefore collectors supply authenticated bytes and an explicit evaluation instant. The distribution policy can then reject licences without making the same rejection mandatory for user-owned extensions.
**Retrieved:** derivation recorded 2026-10-26T18:25:40Z; predecessor reads logged above.
**Counter-evidence:** Evidence can become stale or a trusted signer can be compromised. Determinism is not freshness; refresh/revocation checks and explicit policy epochs are necessary.
**Implication for the spec:** §5 defines a versioned evidence bundle, independently pinned policy, shared evaluator, manifest and release gate, with no CI consent side effect.
**Outline delta:** CONFIRMS S6's architecture and EXTENDS it to release evidence and helper artifacts.

## 3. Owned part A — Licence classification and distribution scope

### 3.1 Responsibility, alternatives and boundary

This part decides whether a precisely identified component may enter a particular Heniochos artifact. It does not interpret a remote user's rights for them, nor decide whether a service is safe or useful. Scope is one of `runtime`, `optional-satellite`, `build-only`, `external-peer`, `test-fixture` or `copied-source`. An optional dependency that is shipped still belongs to the distribution; calling it optional is not an exemption. Build tools can execute in CI and enter the build inventory even when their bytes are absent from the runtime inventory. A library with no external dependencies still needs its own file-level notice check.

Alternatives: a repository badge alone misses F1's subtrees and extras; an unrestricted OSI list without compatibility review cannot establish the obligations of a particular combined distribution; a blanket ban on copyleft copying contradicts Q-35. The chosen policy automatically accepts **reviewed** MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause and ISC expressions when scope and notice obligations are satisfied. Other OSI licences, including GPL/LGPL/UPL, require an explicit artifact-specific review; they are not categorically forbidden. BSL, SSPL, ELv2, modified grants, proprietary terms and unknown grants do not enter the open-source distribution by default. Exceptions to that default require L4's documented distribution decision and a compatible artifact boundary; no implication that a private service contract grants redistribution.

For `A OR B`, record the selected applicable branch and evidence that the files offer it. For `A AND B`, satisfy both. For custom terms or conflicting file headers, stop automatic admission. A review may exclude a subtree only when the actual packed file list, imports, selected extras and built output demonstrate exclusion. Mastra's `ee` and `@mastra/connect`, Inkeep, Dify, Onyx enterprise code and undisclosed Botpress ADK artifacts remain protocol-only external integrations under the accepted P1/P10 boundaries; the project copies none of their restricted code. A protocol adapter's own permissive code does not relicense its target service.

### 3.2 Interface, standalone adoption and records

```ts
type DistributionScope = 'runtime' | 'optional-satellite' | 'build-only'
  | 'external-peer' | 'test-fixture' | 'copied-source';
interface LicenceSubject {
  identity: { name: string; version: string; digest: Digest; target?: string };
  scope: DistributionScope; fileSetDigest: Digest;
  declaredExpression?: string; observedTerms: LicenceTextRef[];
  selectedExpression?: string; bundledSubjects: Digest[];
}
interface LicenceDecision {
  subject: Digest; policyDigest: Digest; verdict: 'allow' | 'review' | 'deny';
  obligations: Array<'notice' | 'attribution' | 'modifications' | 'source' | 'relink' | 'other'>;
  evidenceRefs: Digest[]; reviewer?: ReviewRef; artifactScope: string;
}
declare function classifyLicence(s: LicenceSubject, policy: LicencePolicy): LicenceDecision;
```

These are proposed policy-facing types over S6 evidence, not a second trust evaluator. A hand-rolled build system can supply a tarball inventory and primary licence texts, call the classifier, and feed its `licence` evidence to S6 `evaluate` without a Heniochos kernel, database or network client. Producers are the package/file scanner and human reviewer; consumers are maintainers, CI, release builders and downstream notice consumers. A source-copy ledger records upstream repo/full commit/path, selected grant, retained notices, local changes and destination files. It carries no proprietary provenance.

Records are immutable by subject digest and policy digest. Events are `supply_chain.licence.classified`, `supply_chain.review.recorded` and `supply_chain.licence.invalidated`, with subject/evidence references and reason codes. They belong to the release/build audit stream; they are not fabricated runtime run events. When an actual run admits an extension, S6's existing `trust.admission.recorded` remains authoritative. Evidence text is public structural material; a confidential review attachment follows Q-48 captured-content encryption from its first write, with only a reference in the event.

```mermaid
stateDiagram-v2
  [*] --> Unclassified
  Unclassified --> Classified: exact files and primary texts
  Classified --> Allowed: compatible terms and obligations met
  Classified --> Review: unknown or nondefault terms
  Review --> Allowed: scoped human decision
  Review --> Denied: no compatible distribution
  Allowed --> Unclassified: bytes or scope or terms change
  Denied --> Unclassified: replace artifact
```

### 3.3 Enforcement, failure and recovery

| Rule | Enforcement mechanism | Failure and recovery |
|---|---|---|
| Scope covers actual shipped bytes | Packed-file and final-bundle inventory diff against `fileSetDigest`; inspect vendored headers, submodules, extras and bundled binaries | Unknown file or omitted subtree blocks release; regenerate inventory and review |
| Primary grant overrides badge | Licence-text digest and reviewed expression required; scanner suggestions cannot self-approve | Missing, contradictory or custom terms yield `licence/review_required` |
| Notice/source/relink obligations travel with artifacts | Per-target obligation checklist plus archive extraction test; NOTICE and source/relink materials linked by digest in manifest | Missing material blocks that target; add compliant materials or choose another packaging approach |
| OSI source copying is attributable and reviewable | Source-copy ledger plus changed-file review | Untracked copied files cannot release; reconstruct upstream provenance or replace independently |
| External proprietary peer is not silently redistributed | Pack/import graph checks, optional-peer absence test, no postinstall downloader or automatic licence acceptance | Typed `dependency/unavailable`; operator installs under their own terms |
| Build-only does not mean exempt from security review | Separate build inventory admitted before code execution | Unknown build step remains quarantined; replace or sandbox an explicitly reviewed step |

Authority: classification never grants runtime capability or legal rights beyond the primary terms. Human decisions are identity-bound, scoped and invalidated by byte/scope changes. Runtime code cannot edit the policy or reviewer record. Resources are linear in file inventory plus licence-text storage; human exception review is the dominant unmeasured cost. Deduplicate texts by digest but retain per-artifact attribution. No automated licence scanner is claimed infallible.

**Acceptance:** engineered — schema and reason codes, full-file scope rules and copying ledger exist; fixture-verified — mixed MIT/enterprise archive, `OR`/`AND`, missing notice, GPL review, omitted optional target and prohibited peer each produce the expected gate; live-executed — build/extract one real release per supported target and inspect its notices/source materials; public — publish the inventory and required materials beside the artifact. Only the primary-text screen in F1/F2/F7/F8 is completed here; release acceptance is future work.

**Tier/build round:** C0 build infrastructure before the first public/live core release; optional satellite obligations arrive in their own C1–C3 rounds. **Theses:** T2 supports (known executable boundary); T7 supports (independent classifier); T9 weakens an all-TS interpretation because native closures need separate review; T10 supports a small core by keeping exceptions out of its default closure. No thesis is refuted by licence evidence.

## 4. Owned part B — Admission, pinning and updates

### 4.1 Responsibility and alternatives

This part turns an intended dependency into an exact, reviewable candidate closure and manages its replacement. It cannot prove a package safe. Floating ranges alone are rejected for direct build inputs; relying only on a frozen lock misses runtime archives, Git sources, selected Python wheels and build helpers; “latest after seven days” misses ownership and protocol changes. The selected approach uses exact direct pins, a complete committed lock and a digest-bound admission record. Published compatibility ranges may describe supported optional peers, but the tested release closure remains exact and separately recorded. Core packages preserve U1's `node:`-only boundary; foreign SDKs, parsers and engines live in explicit satellites or injected backends, never silently entering authority or ledger core.

All selected direct/transitive/runtime/build/dev/optional/config dependencies are included. OS/CPU/libc alternatives are enumerated across supported release targets, not just the developer's machine. Git refs resolve once to full commits; a commit's author date is not a publish time. Undated Git snapshots need an authenticated first-availability record or remain blocked. Runtime archives, helper executables, WASM and container layers are digest-pinned with supply-chain evidence; internally built first-party outputs trace to admitted source/build inputs, rather than waiting seven days after every local build. If a source artifact or third-party base is young, repacking it does not reset or waive the floor.

### 4.2 Interface and admission record

```ts
interface CandidateClosure {
  lockDigest: Digest; targets: Target[]; artifacts: ArtifactIdentity[];
  dependencyEdges: Edge[]; selectedExtras: string[]; resolver: ToolIdentity;
}
interface DependencyAdmission {
  closureDigest: Digest; policyDigest: Digest; evaluatedAt: Instant;
  expectations: ProvenanceExpectations; evidenceRefs: Digest[];
  reviewRefs: ReviewRef[]; supersedes?: Digest; decision: 'admit' | 'consent' | 'reject';
}
interface SecurityFloorReview { // serialized into S6 kind: 'floor-exception'
  subject: Digest; version: string; humanInteractiveReview: ReviewRef;
  independentAdvisory: URL; releaseNotes: URL;
  integrityEvidence: Digest; registrySignatureEvidence: Digest;
  unchangedProvenanceExpectations: Digest; provenanceEvidence: Digest;
  capabilitySummaryDigest: Digest; expiresAt: Instant;
}
declare function resolveCandidate(input: DependencyIntent, cutoff: Instant): Promise<CandidateClosure>;
declare function planUpdate(old: DependencyAdmission, next: CandidateClosure): ReviewDiff;
```

An external library maintainer can resolve a lockfile with its own collector and invoke the shared evaluator using this distribution policy. No platform deployment is needed. Package registries and source hosts produce metadata/artifacts, collectors produce evidence, maintainers produce review records, and CI/release builders consume immutable admissions. Update PRs contain changed identities, dependency edges, terms, provenance expectations, executable steps, capabilities, target mass and protocol/API changes. Events are `supply_chain.candidate.resolved`, `supply_chain.admission.recorded`, `supply_chain.update.proposed`, `supply_chain.admission.revoked`; refs make changes auditable without storing credentials or arbitrary package error bodies.

```mermaid
stateDiagram-v2
  [*] --> Resolved
  Resolved --> Quarantined: missing evidence or age below floor
  Resolved --> Review: complete evidence and diff
  Quarantined --> Resolved: refresh or replace
  Review --> Admitted: evaluate admits after scoped review
  Review --> Quarantined: reject or unresolved consent
  Admitted --> Review: new version or expectation change
  Admitted --> Revoked: malware or invalid evidence
  Revoked --> Resolved: known safe replacement
```

### 4.3 Rules and mechanisms

| Rule | Enforcer and exact decision |
|---|---|
| Seven full days | Compare explicit evaluation instant against each artifact's authenticated publish/upload instant: at least 604800 seconds. Missing, future or contradictory timestamps reject; no rounded calendar-day test. Store raw metadata digest and checked instant. |
| Resolver defense | Pinned reviewed pnpm, `minimumReleaseAge: 10080`, frozen lock, scripts disabled, isolated HOME/config and explicit environment allowlist. Enable strict age/missing-time and lock recheck controls where the pinned version supports them; independent evaluator is authoritative for every closure entry, including config dependencies. No wildcard or package-wide age exclusions. |
| Lock integrity | Reject dirty lock after resolution/build; fetch by integrity into content-addressed quarantine, verify bytes before extraction and installed-tree digest after it. Detect alternate registry/source substitution, symlink/path escape and duplicate identity/different digest. |
| Security exception | Q-47 record above names an independent advisory with the fixed version, release notes, passed integrity/signature checks and unchanged provenance expectations. Human-interactive reviewer approves exact version/digest only, expiring when the normal floor is reached; an expiry never admits unrelated updates. Changed capability summary requires re-consent; changed provenance expectations cannot use this exception. |
| Provenance | Direct dependencies require verified expected provenance or a signed, exact-version/digest absence waiver explaining review and replacement plan. Preserve source repository, workflow, builder identity and relevant build parameters. Verify available transitive provenance; absent transitive provenance is explicit evidence, not a fabricated pass. A provenance downgrade is human-interactive. |
| Signatures and feeds | Apply S6's registry-signature requirement where offered, including npm; invalid/missing required signature rejects. Malware hit rejects. Release/admission requires a feed snapshot no older than 24h; outage is fail-closed. Known exploitable high/critical vulnerability in the selected scope blocks release unless a signed, bounded reachability/mitigation decision establishes why the artifact may ship; mere severity dismissal is insufficient. |
| Executable installation | No lifecycle install hooks in published Heniochos packages. Dependency build/install steps are off by default; admit exact commands separately into a sandbox with bounded filesystem/network and no release credentials. Deny unreviewed pnpm hooks, config packages and remote side-effect caches. |
| Dependency ownership | Weekly update proposals, monthly direct-dependency health review; advisory/malware/maintainer transfer, licence change, new runtime/native payload, provider docs/SDK mismatch, protocol or major change trigger immediate re-review. Automations propose; they do not merge or grant exceptions. |
| Rollback | Retain prior admitted artifacts and evidence. Roll back only to an unrevoked version passing current policy/feed checks; never solve an outage by silently lowering the floor or switching source. Existing extension runs keep their compiled admission snapshot under S6's rules. |
| Python and other ecosystems | `heniochos/pybridge@1` uses an isolated exact venv and absolute cutoff; hash each selected wheel/sdist and build dependency, with each upload's age. Cargo features and build scripts, OCI layers and runtime archives enter the same closure/evidence model. No ambient user config or unpinned extras. |
| Spike exclusion | Workspace/build import-graph and packed-file checks forbid references into `spikes/`; spikes are never workspaces or release dependencies. Deleting spikes must leave durable measurement evidence intact. |

Q-47 is permission to review a security release, not a blanket automatic runtime exception. Missing required evidence or no suitable fixed version results in quarantine or a postponed release. Feed/advisory collectors have retry/time/byte limits and redacted error summaries; old evidence remains immutable. Policy updates cannot be made by an untrusted dependency's own install script. Release secrets become available only after the dependency/build stage has completed, in a separate signing job.

**Resources:** closure traversal and hashing scale with artifact bytes; caches are keyed by digest and collector version, with separate freshness for revocation feeds. The initial gates add human review for provenance absence and unusual licences; that cost is unmeasured. Avoid installing a whole provider aggregator to obtain one provider. A standalone adoption with a precollected evidence bundle has no network cost.

**Acceptance:** engineered — exact lock/evidence/review schemas and fail-closed reason codes; fixture-verified — young direct/transitive/optional/build/config dependency, missing time, late Python wheel, wrong digest, tampered lock, malicious install hook, wildcard exception, changed builder and expired exception all fail as specified; live-executed — one real update and one safe rollback across every release target with an empty cache; public — publish reviewed dependency/notice/provenance changes with releases. F5/F6 verify narrow candidates only; no production resolver conformance is claimed here.

**Tier/build round:** C0 before the round-1 live core; C1 satellite expansion reuses the gate. **Theses:** T2 supports; T5 supports through expiry and assumptions; T7 supports independent policy use; T9 supports portable-core boundaries but weakens a zero-native interpretation; T10 weakens schedule simplicity because evidence is mandatory, while supporting a smaller initial closure.

## 5. Owned part C — CI evaluation, inventory and release identity

### 5.1 Responsibility and alternatives

This part checks that an artifact being released is the artifact reviewed. A package-manager audit command alone cannot cover source copying, runtime archives, proprietary optional peers or helper binaries. A second independently invented extension verifier would drift from S6. Adopt S6's exact `VerificationEvidence`, `TrustPolicy` and pure `evaluate` as the single engine; add versioned input adapters and the project distribution policy. L4 owns signing governance, trusted release identities and versioning; this section specifies the content and verification contract L4 signs, without creating keys or accounts.

### 5.2 Data model, interfaces and standalone use

```ts
interface DistributionEvidenceBundle {
  schema: 'heniochos/distribution-evidence@1'; closure: CandidateClosure;
  policyDigest: Digest; evaluatedAt: Instant; evidence: VerificationEvidence[];
  expectationsDigest: Digest; reviews: ReviewRef[]; collectorVersions: ToolIdentity[];
}
interface ReleaseManifest {
  schema: 'heniochos/release-manifest@1'; release: string; sourceCommit: string;
  createdAt: Instant; policyDigest: Digest; evidenceBundleDigest: Digest;
  builderIdentity: string; provenanceRef: Digest;
  artifacts: Array<{ name: string; version: string; target: string;
    transportDigest: Digest; installedTreeDigest: Digest; byteLength: number;
    sbomDigest: Digest; noticesDigest: Digest; sourceMaterialsDigest?: Digest;
    helperProtocol?: string }>;
}
declare function collectDistributionEvidence(c: CandidateClosure, limits: CollectorLimits): Promise<DistributionEvidenceBundle>;
declare function evaluateDistribution(b: DistributionEvidenceBundle, p: TrustPolicy): Evaluation;
// The wrapper validates bundle schema/completeness and delegates to S6 evaluate; it does not replace it.
declare function verifyRelease(bytes: Uint8Array, signedManifest: Signed<ReleaseManifest>, roots: ReleaseTrustRoots): ReleaseIdentity;
```

The evaluator reads no clock, network or environment: the wrapper materializes age/freshness results from the bundle's explicit instant and authenticated metadata, validates cross-record identity and calls `evaluate(evidence, policy)`. CI verifies the trusted policy digest separately; a package cannot select its own weaker policy. Evidence includes raw-source digests, collector versions and errors classified as absent/stale/unavailable, never suppressed. Deterministic sorted encoding and schema versions make a rerun explainable. Unknown critical schema fields reject rather than downgrade.

A standalone release pipeline can provide its own registry collector, run this evaluator offline, emit the manifest and sign it with its existing release mechanism. It need not use the run ledger. Heniochos's own CLI/admission consumer then verifies signed manifest membership rather than trusting an npm scope, filename or `firstParty` self-label. Producers are source/registry collectors, build/pack stages, SBOM tools and L4's signer; consumers are CI, artifact mirrors, operators and S6 admission/load. Build audit events record `supply_chain.evaluation.completed`, `supply_chain.release.inventory_recorded`, `supply_chain.release.signed`, `supply_chain.release.quarantined` with hashes and typed causes; no signing key or bearer token enters an event.

```mermaid
stateDiagram-v2
  [*] --> Collected
  Collected --> Evaluated: offline schema and policy check
  Evaluated --> Held: reject or consent or stale evidence
  Held --> Collected: reviewed correction and refresh
  Evaluated --> Built: admit and frozen inputs
  Built --> Inventoried: extract actual outputs
  Inventoried --> Held: mismatch or missing obligations
  Inventoried --> Signed: exact inventory and approval
  Signed --> Published: release workflow authorization
  Signed --> Quarantined: revocation or changed bytes
  Published --> Quarantined: advisory or signature failure
```

### 5.3 CI stages and release manifest rules

1. **Before executing dependency code:** validate protected configuration and exact toolchain identity; resolve/collect in a bounded credential-free quarantine; evaluate complete closure, floor, licences, signatures, provenance and feeds. A bot may produce a proposed review, but `consent` causes nonzero CI with reason/evidence references. An independent human-signed decision is required to clear it.
2. **Build with frozen admitted inputs:** network disabled except separately admitted fetch steps; scripts receive minimal authority and limits. Re-evaluate any newly discovered dependency. Disable unreviewed hooks and side-effect caches. Product/core graph checks enforce U1 boundaries and exclude spikes. Runtime must not fetch missing native helpers on first use.
3. **Inventory actual output:** extract npm tarballs, executable bundles and OCI images for each supported target; compare to admitted source/build inputs. Record a runtime SBOM and a separate build SBOM, including native/Cargo/WASM closures, base/runtime archives, copied source, optional artifacts and licence obligations. SBOM is an index of evidence, not proof by itself. Proposed interchange is SPDX 2.3 JSON initially; L4 can select another versioned format with equivalent fields and conformance fixtures.
4. **Seal and sign:** manifest binds every artifact's transport digest, safe installed-tree digest, size/target/version, SBOM, NOTICE/source materials, source commit, build provenance, policy and evidence bundle. Signing is detached or enveloped over canonical manifest bytes under L4's trusted identity policy; manifest never includes itself in a recursive artifact digest. A release manifest signature plus membership is necessary for S6 `firstParty: true`; it does not exempt dependencies from policy.
5. **Verify at delivery/use:** verify signature/trust identity, revocation/expiry policy, transport bytes before extraction and installed tree before execution. Store the verified record outside user workspace control. A helper/relay uses an exact signed manifest target and protocol version; both uploaded remote bytes and local bytes must match before launch. Never execute a floating `curl | shell` bootstrap, silently substitute system PATH executables, or auto-download a missing helper. Typed mismatch/unavailable/unsupported-target errors offer a reviewed reinstall.

S2's accepted relay result motivates a digest-pinned first-party executable, but does not select its implementation. X3 owns relay protocol/version negotiation; L7 owns throughput/long-session and tamper fixtures. The same inventory covers `rg`, PTY helpers, Deno compile base runtimes and native durable-engine bridges. S4's broker remains the MCP OAuth client; a library upgrade must not move credential ownership into untrusted orchestrator code. Provider documentation changes against the pinned SDK trigger compatibility tests, not automatic upgrades or assumed feature flags.

Failure/recovery: evidence outage blocks a new release; a previously captured bundle can reproduce an old decision but cannot impersonate a current freshness check. A changed artifact digest invalidates its admission and manifest membership. Key compromise quarantines signatures per L4's revocation rules and requires a newly authorized release; old trust is never silently replaced with a downloaded key. Artifact rollback preserves audit history. Policy changes produce a new policy digest and rerun, not edited historical decisions.

Authority/security: collectors are read-only network clients with explicit hosts, time/byte bounds and decompression/path limits; evaluators have no I/O; builders cannot sign; signing jobs cannot mutate build inputs. Supply-chain records contain public metadata and references; confidential material follows Q-48's first-write encryption and separate keystore. A first-party digest is identity evidence, not a sandbox exemption. Release distribution and user-extension policies remain separate inputs to one engine.

**Resources:** hash/inventory cost is proportional to compressed and extracted bytes; store compressed authenticated evidence once per digest, retaining immutable release evidence for the release's supported life. Bound collector concurrency and archive expansion; target-matrix storage may dominate native adapters (the screened core-bridge tarball expands to roughly 152 MB). No release-CI latency or SBOM completeness was measured.

**Acceptance:** engineered — one evaluator imports the S6 contract and rejects incomplete/unknown bundles; fixture-verified — offline repeatability, wrong policy/subject digest, self-declared first party, omitted native payload, tampered SBOM/NOTICE, invalid signature, expired feed and relay mismatch all fail; live-executed — independently download, verify, extract and launch the same signed helper in local and remote fixtures and rebuild one release target from frozen inputs; public — distribute signed manifest, inventory, notices and verification instructions. The manifest/CI is a design deliverable, not implemented infrastructure.

**Tier/build round:** minimal manifest and npm/helper inventory at C0 round 1; expanded satellite/OCI/Python inventories in the owning C1–C3 rounds, never after those artifacts ship. **Theses:** T1 supports shared evidence references without conflating build and run streams; T2 supports verify-before-execute; T6 supports evidence-gated release; T7 supports a standalone evaluator; T9 weakens a pure-TS deployment assumption; T10 supports a small first release with measurable gates.

## 6. Candidate decisions and predecessor open questions

These are design selections, not statements that a production lock has passed §4–§5. The package manifest in [package-evidence.json](L3_artifacts/package-evidence.json) is the exact direct-candidate census with versions, times, digests, sizes and dependency declarations. Its primary grants were read; full transitive/native/build closure must pass before execution in a release pipeline. The bounded fixtures already executed only the eligible shell/schema pins under the isolated spike contract.

| Candidate or boundary | Decision and reason | Remaining gate / owner |
|---|---|---|
| `typebox@1.3.37` | Select the exact MIT pin behind U1's internal schema seam. Untrusted schemas use direct `typebox/schema.Check`, never Compile fallback; no TypeBox public types. F5 distinguishes behavior by mode. | L7 timeout/fuzz/format/refinement fixtures, OBS-L3-002; X1 resolves package placement without breaching core boundaries. |
| `yaml@2.9.1` | Select ISC parser for `documents`; no runtime dependencies in its published manifest. Parse inert data with schema/size/depth limits, no custom executable tags or arbitrary constructors. | L7 alias-expansion/size and unsafe-tag fixtures; same provenance review as other direct dependencies. |
| `unbash@6.0.0` | Select ISC parser as the next shell-parser ADR candidate: no runtime dependencies, 360313 unpacked bytes, 36/36 bounded outcomes. Keep the injected parser seam; do not add it directly to dependency-free authority. | X1 package graph and X3 ADR; L7 OBS-L3-001 before production security claims. |
| tree-sitter-bash / web-tree-sitter | Alternative measured at 0.25.1/0.27.1, both MIT; substantially larger source/runtime payload. No adoption solely because it is older or has a mature name. `shell-quote@1.12.0` was a fixture literal decoder, not a selected production dependency. `sh-syntax@0.7.0` MIT text was screened, not measured. | Revisit if differential corpus shows an unbash limitation; retained raw comparison. |
| `@modelcontextprotocol/client@2.3.1` | Select 2.x exact candidate, retaining Apache/MIT code notices. Explicitly negotiate 2026-07-28 per accepted K3 F13; do not infer it from legacy default constants. | X3 ADR; S7/L7 prove broker-owned OAuth injection, canonical resource/issuer binding and no ambient SDK credential store before release. |
| `@modelcontextprotocol/ext-tasks@0.2.2` | Apache-2.0 text read. **Own the durable Tasks poller** over the accepted task state/cancellation contract; use this package as protocol-reference/codec candidate only. Do not import another scheduler or substitute its retry semantics for durable effects. | X3 records own-versus-adopt ADR; L7 conformance covers revision negotiation, reconnect, cancellation and replay. Package internals not behavior-audited. |
| `quickjs-emscripten@0.32.0` | Select the direct wrapper as the C1 isolate backend candidate, behind `CodeIsolate`, rather than coupling durability to `pi-codemode`'s host. Wrapper MIT text read; core and four `@jitl` WASM dependencies need their own evidence. K3's accepted suspend/replay/capability contract remains mandatory. | X3 ADR; L7 existing isolate overhead obligation plus OBS-L3-003 native/WASM closure. No unmeasured claim about pi-codemode's implementation or performance. |
| `cedar-wasm@4.13.0` | Conditional C1 engine candidate; keep the own C0 policy engine. Source Apache-2.0 read; tarball's missing LICENSE and ~13 MB payload are explicit gates, not waived by registry label. | X3 engine ADR; L7 exact binary/source relation and distributed notices. No production admission until repaired and verified. |
| AI SDK provider packages | Retain K4's exact provider-specific selections and thin kit; avoid the pi-ai fan-out/foreign OAuth identity paths. Seven-day lag is intentional. Near-daily patch cadence does not grant exceptions. | Weekly update diff; immediate advisory, major/protocol or ownership re-review; L7 provider conformance. |
| OTel | Keep `trace` projection independent of OTel; place exporter in `trace-otel`. Retain the accepted 2.x baseline (2.12.0 / 0.223.0) for initial implementation. The 3.0.0 / 0.300.0 release on October 20 is still inside the floor on this readout; major migration requires explicit ADR and conformance after exact timestamps clear. | X1 package graph; X3 major ADR; no floor exception for a deprecation alone. |
| Development tools | Select MIT `@microsoft/api-extractor@7.59.4`, `@changesets/cli@3.0.3`, `publint@0.3.25`, `@arethetypeswrong/cli@0.18.5` as eligible direct candidates for API reports, release changes and package/type checks. | Full development closure under §4, with no lifecycle hooks by default. |
| `dependency-cruiser@18.7.0` | **Quarantine, inspection only.** Eligible no earlier than 2026-10-26T19:55:19.067Z. It was neither installed nor executed. | Refresh registry/digest/evidence at admission; otherwise select an independently reviewed older eligible version. No implicit rolling wait or exception. |
| Temporal / Restate / DBOS | SDK-only satellites allowed in principle; no native core dependency. Native source grants read (F2). Exclude DBOS enterprise peer. Restate crate 8.1.0 remains inspection-only until 2026-10-27T17:55:53.384924Z. | L7 native/WASM complete closure and no-enterprise fixture; L4 BSL/SSPL deployment readings; L5 topology independently retained. |
| `rg`, PTY and relay executables | Bundle only exact signed first-party builds or reviewed third-party artifact digests with target, source, age and notices. Missing helper yields typed unavailable; no PATH substitution. No current `rg` binary is admitted by this note. | X3 relay/helper ADR; L7 target/tamper fixtures and full licence closure. |
| srt-proxy | Preserve S4's inspect-backend candidate; no new approval of an unexamined package or native closure here. Its process may not receive broader authority merely because it is a broker helper. | X3 backend ADR and L7 exact-package admission before use. |
| Vendor SDKs / proprietary Claude Agent SDK | Optional external peer and explicit participant adapter only, subject to actual vendor terms, sandbox and credentials policy. No bundled vendor executable, automatic download, licence acceptance, subscription impersonation or new account. | L7 missing-peer and pack-content fixtures; L4 terms review for any proposed redistribution. |
| PyBridge / benchmark environments | Apply §4 to exact Python distributions, extras, build tools and per-target wheels. Verifiers/OpenEnv source grants do not cover every environment, asset or model. | L2 implements the accepted `heniochos/pybridge@1`; X3 Q-3 wording; L7 per-file-age fixtures. |

No operator decision is needed to apply these policies: Q-47 already answered the runtime-security-release question; Q-35 already answered the copying direction. L4 still decides distribution compliance and signing governance, while X3 selects architecture ADRs. The present note does not reopen accepted architectural ownership.

## 7. Routed findings and observation readouts

Every dispatch finding is addressed below. “Accept” is a **proposed register disposition**, not unit acceptance or a claim that product CI exists. Original landing strings are retained in the CSV, even for satisfied predecessor portions. Open rows retain all pending co-owners. P12 §7.2 was read to confirm the P10 positioning disposition; S3/K3/U1/K4/S6 accepted contracts cover their own portions of the rows marked accept.

| Routed finding | Proposed disposition | L3 resolution anchor | Still open |
|---|---|---|---|
| FND-P1-006 | accept | §3.1, §3.3: artifact boundary, no restricted copying, protocol-only integration | None in this routed licence question |
| FND-P10-006 | accept | §3.1; P12 §7.2 retains ignore/positioning/protocol stances | None in this routed licence question |
| FND-L1-006 | open | F8, §5.3: runtime bundled inventory required | L5 packaging; full target licence inventory before shipping |
| FND-L1-013 | open | §4.1, §5.3: exact Deno base runtime digest/age | L5 packaging and runtime choice |
| FND-L1-015 | open | §4.3: dev and platform-native closure included | L7 toolchain/target tests |
| FND-L1-016 | accept | F3, §4.3: explicit floor plus independent lock evaluator; Q-47 shape fixed | Implementation is L7 acceptance work, not a missing policy decision |
| FND-L1-021 | open | F8, §3.3: no unreviewed Bun distributable, OSI exceptions remain possible | L4 LGPL obligations; coordinator landscape addendum |
| FND-K4-012 | accept | §6: exact provider packages, cadence and ownership/protocol triggers | K4's ADR already accepted; implementation conformance remains scheduled |
| FND-K3-013 | open | F7, §6: exact client 2.3.1 and explicit modern negotiation | X5 A2 correction; X3 records dependency ADR |
| FND-S3-004 | accept | F6, §6: conditional parser choice and required fail-closed semantics; OBS-S3-002 evidence supplied | Further implementation hardening is OBS-L3-001, not claimed done |
| FND-S3-009 | open | F7, §6: conditional Cedar C1, own C0 preserved | X3 engine ADR; binary notice/source gate |
| FND-U1-003 | accept | F5/F7, §6: TypeBox exact pin and direct untrusted path | Full validator hardening is OBS-L3-002 |
| FND-T1-019 | open | §6: trace/trace-otel split, 2.x baseline, deliberate future major | X1 package graph and X3 major ADR |
| FND-S6-007 | accept | F4, §4.3: fixed provenance expectations and human downgrade review | None in this policy question |
| FND-S6-018 | accept | §4.2–§4.3: identical Q-47 evidence shape, exact scope and expiry | None in this policy question |
| FND-S6-020 | open | F10, §5: same evaluator, project policy, manifest content | L4 signing governance and manifest trust roots |
| FND-S4-006 | open | §5.3, §6: client library selection preserves broker OAuth authority | S7 hand-off, L7 authentication fixtures |
| FND-S2-004 | open | §5.3: signed target/digest/protocol manifest and verify-before-execute | X3 protocol ADR, L7 long-session/throughput fixtures |
| FND-S2-011 | open | §4.3, §5.3: docs/SDK mismatch triggers re-review and compatibility tests | X5 landscape/provider refresh |
| FND-R6-001 | open | F2, §3/§6 and native sheet: SDK-only conditional admission | L4 BSL/SSPL interpretation; X3 G2 readout |
| FND-R6-007 | open | F2, §6: exclude optional enterprise peer and require absence fixture | L5 DBOS topology |
| FND-R6-010 | accept | F2/native sheet: exact SDK Rust licence now read, satellite constraint retained | Full binary closure remains OBS-L3-003 |
| FND-E3-008 | open | F9, §4.3, §6: per-distribution PyPI policy | L2 bridge package, X3 Q-3 wording |

| Obligation | Proposed status | Evidence and limits |
|---|---|---|
| OBS-S3-002 | satisfied | Two-parser comparison, labelled 36-case corpus, N=5, primary licences, sizes and exact digests in shell sheet. Full forbid-engine implementation and fuzzing remain OBS-L3-001. |
| OBS-U1-002 | satisfied | Compiler/fallback/direct source paths read; crafted property/pattern schemas run under JIT, non-JIT, direct and no-dynamic-code modes. Six cases per mode; direct path meets the bounded no-generation test. Wider resource/security validation remains OBS-L3-002. |
| OBS-R6-003 | satisfied | Exact Temporal source/git's release association, verified Restate crate licence/checksum, Conductor primary terms and published DBOS dependency/optional-peer list. No blanket binary admission; OBS-L3-003 retains full closure/provenance gates, and young Restate remains quarantined. |

## Question coverage

| # | Unit question or acceptance item (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Core versus optional licence allowlist; BSL/SSPL/ELv2/proprietary CLIs | §3, §6, F1/F2/F8 | answered; per-artifact OSI review preserves Q-35 |
| Q2 | Seven days, locks, provenance/SBOM and updates in CI | §4–§5, F3/F4/F9/F10 | answered as design; CI implementation explicitly future |
| Q3 | Primary licences for all ten named landscape subjects | F1 and source-pins.csv | answered at requested licence-screen depth |
| D1 | Policy note ready to become CI checks | §3–§5 contracts, state machines, rules and acceptance | answered |
| A1 | Every rule names an enforcement mechanism | §3.3, §4.3, §5.3, §6 admission gates | answered |
| A2 | Three owned parts have full meta-plan §8 depth | §3–§5 | answered; engineered/fixture/live/public distinguished |
| A3 | All 23 routed findings and 3 obligations | §7 and superseding CSV | answered; 9 accept, 14 open; 3 bounded obligations satisfied |
| A4 | Parser, validator, native-licence evidence | F2/F5/F6 and three evidence sheets | answered; narrow fixture scope and remaining work explicit |
| A5 | U1/K3/S3 dependency choices, broker/MCP, provider churn, OTel, helpers, PyBridge | §6, §4.3, §5.3 | answered as conditional design selections and owned follow-ups |
| A6 | S6(a–f): common engine, provenance, scoped licences, exception, manifest, installer | §4.2–§5.3 | answered; require pnpm for managed extension installs; L4 owns manifest signing |
| A7 | OL-025 / OL-086 hypotheses | §4.3 and §6 | answered: retain Q-6 with Q-47, Q-3/Q-11/Q-35 boundaries; final hypothesis ratification belongs to X3/O1 |

## What I did not examine

- A complete transitive licence/provenance audit for any proposed production lock, all Temporal Cargo dependencies, QuickJS WASM dependencies, Cedar binaries and every bundled runtime licence: **observation obligation OBS-L3-003, L7**, before the corresponding artifact ships. Candidate selection is not full admission.
- BSL Additional Use Grant and SSPL section 13's application to a particular team-hosted product, Bun relinking/source compliance, proprietary redistribution agreements and key-governance policy: primary terms were read where stated; **deferred to L4** for scoped distribution decisions. No legal entitlement inferred from a protocol adapter.
- Full shell conformance, literal-forbid extraction, adversarial input memory/time behavior and supported-OS matrix: **OBS-L3-001, L7**. No shell command from the fixture executed.
- Complete JSON Schema conformance, adversarial regex recursion, untrusted callback rejection, worker memory/termination and malicious YAML aliases: **OBS-L3-002, L7**. Six crafted cases do not prove general safety.
- A new npm 12 or uv release-floor execution, full lockfile tamper matrix, production SBOM generation/signing, first-party load verification and remote relay tamper test: **OBS-L3-004, L7**, with signing governance in L4. pnpm is required for managed installs until alternatives pass.
- pi-codemode/QuickJS internals and performance, ext-tasks scheduler internals, srt-proxy and `rg` current binary closure: **deferred to X3 ADRs and L7 admission fixtures**; existing isolate performance obligation remains open. No new behavior claims about these packages.
- Current service terms for hosted gateways, proprietary SDKs, model weights, datasets or benchmark containers: **out of scope of the named primary licence screen**; any selected artifact/service must undergo the same scoped review before adoption, owned by L4/L2 as applicable.
- Nine vertical behavioral audit slices for the ten licence subjects: **out of scope**; this unit screens licences and exact package evidence, not loop/context/tools/persistence/orchestration implementations. Accepted audits retain their behavioral findings.
- Paid calls, Docker or public release execution: **out of scope of this recovery authorization**; STOP-PAID was obeyed. Future live release acceptance belongs to the authorized implementation plan, not a request for spending here.

## Open questions

1. **X1/X3:** Ratify parser satellite placement, direct QuickJS backend, owned Tasks poller, conditional Cedar C1, MCP modern negotiation and the initial OTel 2.x exporter ADRs. Preserve dependency-free core and broker credential ownership.
2. **L4:** Ratify distribution licence exceptions and notice/source/relink materials, precise BSL/SSPL deployment guidance, release-manifest signing identities/rotation/revocation and public SBOM interchange version. Proposed manifest content is §5.2; no new operator ruling is needed now.
3. **L7:** Implement the four new bounded fixture/closure obligations below before the corresponding release gates are claimed satisfied. Existing precursor fixtures and design choices are evidence inputs, not substitutes.
4. **L2:** Apply per-file Python age/hash/extras/build rules to `heniochos/pybridge@1`; keep datasets, models and environment images independently scoped. **L5:** finish the separate runtime packaging and DBOS topology portions. **X5:** retain the MCP evidence correction and provider/gateway ownership refresh.
5. **S7:** Present the exact evidence/summary diff for MCP OAuth hand-off and provenance downgrade; unattended CI cannot grant that consent. No proposed §Q row: the existing operator directions suffice for this design.

## Spec requirements emitted

- REQ-PLAT-200 — Classify licences against the exact distributed file set and scope, never a repository badge alone. · engineered · C0 · F1
- REQ-PLAT-201 — Automatically allow only reviewed MIT/Apache-2.0/BSD-2-Clause/BSD-3-Clause/ISC obligations; other OSI terms require scoped review without a blanket copying ban. · engineered · C0 · F1
- REQ-PLAT-202 — Record applicable SPDX branch choices and satisfy every combined obligation; unknown or contradictory terms block automatic admission. · fixture-verified · C0 · F1
- REQ-PLAT-203 — Bind notices, attribution and any source/relink materials to each shipped artifact and verify them after extraction. · live-executed · C0 · F1/F8
- REQ-PLAT-204 — Track copied OSI source by upstream commit/path, selected grant, notices, modifications and destination. · engineered · C0 · F1
- REQ-PLAT-205 — Keep proprietary external peers unbundled, with no automatic download/terms acceptance and typed unavailable behavior. · fixture-verified · C1 · F2
- REQ-PLAT-206 — Record exact direct pins and complete target-specific runtime/build/dev/optional/config closure identities and digests. · fixture-verified · C0 · F3
- REQ-PLAT-207 — Enforce 604800 seconds against each artifact's authenticated publication/upload time, failing closed on missing/future/conflicting evidence. · fixture-verified · C0 · F3/F9
- REQ-PLAT-208 — Use pinned pnpm with an explicit 10080-minute floor and independently evaluate frozen lock contents before dependency execution and release. · fixture-verified · C0 · F3
- REQ-PLAT-209 — Require pnpm for Heniochos-managed extension installations until another installer passes equivalent full-closure conformance. · engineered · C0 · F3
- REQ-PLAT-210 — Bind Q-47 exceptions to exact version/digest, independent advisory, release notes, human review and passed checks against unchanged provenance expectations. · fixture-verified · C0 · F4
- REQ-PLAT-211 — Require verified expected provenance or a reviewed exact-artifact absence waiver for direct dependencies and human re-consent for downgrade. · fixture-verified · C0 · F4
- REQ-PLAT-212 — Verify registry signatures where required, reject malware and gate releases on fresh feeds plus scoped vulnerability review. · fixture-verified · C0 · F4
- REQ-PLAT-213 — Disable dependency lifecycle execution by default, separately admit bounded sandboxed build steps, and prohibit published Heniochos install hooks. · fixture-verified · C0 · F3
- REQ-PLAT-214 — Isolate package-manager configuration and reject unreviewed hooks, configuration dependencies and build caches. · fixture-verified · C0 · F3
- REQ-PLAT-215 — Propose updates weekly and re-review immediately on security, ownership, licence, native-payload or protocol/API changes. · engineered · C0 · F3/F7
- REQ-PLAT-216 — Permit rollback only to retained unrevoked artifacts that pass current policy, without silently lowering the floor or changing source. · fixture-verified · C0 · F4
- REQ-PLAT-217 — Pin Python wheels/sdists, extras and build dependencies by target/hash and per-file age under isolated PyBridge configuration. · fixture-verified · C1 · F9
- REQ-PLAT-218 — Reuse S6 VerificationEvidence/TrustPolicy/evaluate with separate distribution and user-extension policies. · engineered · C0 · F10
- REQ-PLAT-219 — Separate bounded network collectors from deterministic offline evaluation over explicit time, immutable evidence and a trusted policy digest. · fixture-verified · C0 · F10
- REQ-PLAT-220 — Treat CI consent, stale required evidence and unknown critical bundle schema as release-blocking outcomes. · fixture-verified · C0 · F10
- REQ-PLAT-221 — Inventory actual target artifacts into separate runtime/build SBOMs covering native, WASM, Cargo, runtime archives, copied source and image layers. · live-executed · C0 · F2/F8/F10
- REQ-PLAT-222 — Sign a release manifest binding artifact/tree digests, target, source, build provenance, SBOM, notices and policy/evidence identities. · live-executed · C0 · F10
- REQ-PLAT-223 — Assign first-party identity only after trusted manifest-signature verification and exact artifact membership. · fixture-verified · C0 · F10
- REQ-PLAT-224 — Verify helper and remote-relay bytes, target and protocol before execution; reject PATH substitution and floating bootstrap downloads. · live-executed · C0 · F8/F10
- REQ-PLAT-225 — Keep native/vendor/engine dependencies in explicit satellites and require complete closure evidence before releasing them. · live-executed · C1 · F2/F8
- REQ-PLAT-226 — Use direct non-generating schema checking for bounded untrusted JSON and prohibit executable extensions and mutable user callbacks. · fixture-verified · C0 · F5
- REQ-PLAT-227 — Bound untrusted schema/YAML work with size/depth limits and terminable workers, local refs and trusted registries. · fixture-verified · C0 · F5
- REQ-PLAT-228 — Make shell decomposition fail opaque on unsupported/error/limit cases and require every literal command plus explicit wrapper/interpreter grants. · fixture-verified · C0 · F6
- REQ-PLAT-229 — Require differential/adversarial parser fixtures and forbid-through-opacity tests before production parser admission. · fixture-verified · C0 · F6
- REQ-PLAT-230 — Keep the OTel exporter in its own satellite and require an explicit age-eligible major migration decision. · engineered · C1 · F7/F10
- REQ-PLAT-231 — Preserve broker-owned MCP OAuth and explicit protocol negotiation across client-library upgrades. · fixture-verified · C0 · F7/F10
- REQ-PLAT-232 — Exclude spikes from workspace, build and packed product graphs while retaining their measurement evidence independently. · fixture-verified · C0 · F10
- REQ-PLAT-233 — Persist supply-chain decisions as immutable audit references, encrypting confidential captured attachments from first write under a separate keystore. · fixture-verified · C0 · F10
- REQ-PLAT-234 — Publish release verification instructions, signed inventory and licence materials with public artifacts. · public · C0 · F10

## Proposed register entries

The following fragments are proposed only. Superseding rows copy the original claim text and preserve every other owner's landing; the coordinator merges combined packaging rows after both workers return. Resource costs cover local spikes/public metadata only; this session's model-inference cost is not measured.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-L3-001,https://raw.githubusercontent.com/helixml/helix/3757f381499f083464fe7c24fd436fe780300e9a/LICENSE.md; https://raw.githubusercontent.com/helixml/helix/3757f381499f083464fe7c24fd436fe780300e9a/for-mac/LICENSE,helixml/helix primary licence boundary,helixml/helix,2026-10-26T18:12:44Z,helixml/helix@3757f381499f083464fe7c24fd436fe780300e9a,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-002,https://raw.githubusercontent.com/typesense/typesense/a9d9b6905893110acd2186d94d07ea98878e55d5/LICENSE.txt; https://raw.githubusercontent.com/typesense/typesense/a9d9b6905893110acd2186d94d07ea98878e55d5/README.md,typesense/typesense primary licence boundary,typesense/typesense,2026-10-26T18:12:44Z,typesense/typesense@a9d9b6905893110acd2186d94d07ea98878e55d5,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-003,https://raw.githubusercontent.com/zed-industries/zed/5adae449a366fd8f8f87d983287d95eab37e9488/README.md; https://raw.githubusercontent.com/zed-industries/zed/5adae449a366fd8f8f87d983287d95eab37e9488/crates/agent/Cargo.toml; https://raw.githubusercontent.com/zed-industries/zed/5adae449a366fd8f8f87d983287d95eab37e9488/crates/gpui/Cargo.toml; https://raw.githubusercontent.com/zed-industries/zed/5adae449a366fd8f8f87d983287d95eab37e9488/LICENSE-GPL; https://raw.githubusercontent.com/zed-industries/zed/5adae449a366fd8f8f87d983287d95eab37e9488/LICENSE-APACHE,zed-industries/zed primary licence boundary,zed-industries/zed,2026-10-26T18:12:44Z,zed-industries/zed@5adae449a366fd8f8f87d983287d95eab37e9488,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-004,https://raw.githubusercontent.com/oracle/agent-spec/592a94a46cf5d90066bf5aea318a18cb112cc84f/README.md; https://raw.githubusercontent.com/oracle/agent-spec/592a94a46cf5d90066bf5aea318a18cb112cc84f/LICENSE-APACHE.txt; https://raw.githubusercontent.com/oracle/agent-spec/592a94a46cf5d90066bf5aea318a18cb112cc84f/LICENSE-UPL.txt; https://raw.githubusercontent.com/oracle/agent-spec/592a94a46cf5d90066bf5aea318a18cb112cc84f/tsagentspec/package.json; https://raw.githubusercontent.com/oracle/agent-spec/592a94a46cf5d90066bf5aea318a18cb112cc84f/pyagentspec/setup.py,oracle/agent-spec primary licence boundary,oracle/agent-spec,2026-10-26T18:12:44Z,oracle/agent-spec@592a94a46cf5d90066bf5aea318a18cb112cc84f,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-005,https://raw.githubusercontent.com/ag-ui-protocol/ag-ui/195215c274fe3940a3e2ea737ee635561e37e6e2/LICENSE; https://raw.githubusercontent.com/ag-ui-protocol/ag-ui/195215c274fe3940a3e2ea737ee635561e37e6e2/sdks/typescript/packages/core/LICENSE; https://raw.githubusercontent.com/ag-ui-protocol/ag-ui/195215c274fe3940a3e2ea737ee635561e37e6e2/sdks/typescript/packages/core/package.json; https://raw.githubusercontent.com/ag-ui-protocol/ag-ui/195215c274fe3940a3e2ea737ee635561e37e6e2/integrations/agent-spec/python/pyproject.toml,ag-ui-protocol/ag-ui primary licence boundary,ag-ui-protocol/ag-ui,2026-10-26T18:12:45Z,ag-ui-protocol/ag-ui@195215c274fe3940a3e2ea737ee635561e37e6e2,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-006,https://raw.githubusercontent.com/PrimeIntellect-ai/verifiers/c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba/LICENSE; https://raw.githubusercontent.com/PrimeIntellect-ai/verifiers/c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba/pyproject.toml,PrimeIntellect-ai/verifiers primary licence boundary,PrimeIntellect-ai/verifiers,2026-10-26T18:12:45Z,PrimeIntellect-ai/verifiers@c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-007,https://raw.githubusercontent.com/huggingface/OpenEnv/c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c/LICENSE; https://raw.githubusercontent.com/huggingface/OpenEnv/c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c/pyproject.toml; https://raw.githubusercontent.com/huggingface/OpenEnv/c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c/envs/carla_env/server/carla_agents/LICENSE,huggingface/OpenEnv primary licence boundary,huggingface/OpenEnv,2026-10-26T18:12:45Z,huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-008,https://raw.githubusercontent.com/BerriAI/litellm/dddbaa803d6e9fcc862ea7a5412f771cb1ae040e/LICENSE; https://raw.githubusercontent.com/BerriAI/litellm/dddbaa803d6e9fcc862ea7a5412f771cb1ae040e/enterprise/LICENSE.md; https://raw.githubusercontent.com/BerriAI/litellm/dddbaa803d6e9fcc862ea7a5412f771cb1ae040e/pyproject.toml; https://raw.githubusercontent.com/BerriAI/litellm/dddbaa803d6e9fcc862ea7a5412f771cb1ae040e/enterprise/pyproject.toml,BerriAI/litellm primary licence boundary,BerriAI/litellm,2026-10-26T18:12:45Z,BerriAI/litellm@dddbaa803d6e9fcc862ea7a5412f771cb1ae040e,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-009,https://raw.githubusercontent.com/Portkey-AI/gateway/669825cbe89ee51569918b8f78a9db486fd69dd4/LICENSE; https://raw.githubusercontent.com/Portkey-AI/gateway/669825cbe89ee51569918b8f78a9db486fd69dd4/package.json,Portkey-AI/gateway primary licence boundary,Portkey-AI/gateway,2026-10-26T18:12:45Z,Portkey-AI/gateway@669825cbe89ee51569918b8f78a9db486fd69dd4,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-010,https://raw.githubusercontent.com/maximhq/bifrost/b1f966a587a2f4ec0941bd668399674615df3203/LICENSE; https://raw.githubusercontent.com/maximhq/bifrost/b1f966a587a2f4ec0941bd668399674615df3203/README.md,maximhq/bifrost primary licence boundary,maximhq/bifrost,2026-10-26T18:12:46Z,maximhq/bifrost@b1f966a587a2f4ec0941bd668399674615df3203,inspected-code,Licence screen only; exact paths in source-pins.csv; no full behavioural or transitive audit; raw HTTPS for three newly captured gateway pins
SRC-L3-011,https://github.com/temporalio/sdk-typescript/tree/1fd1c81a0383f5f5c7923dd735472c7d1ffdc867,temporalio/sdk-typescript .gitmodules and packages/core-bridge/sdk-core gitlink,temporalio/sdk-typescript,2026-10-26T18:14:33Z,temporalio/sdk-typescript@1fd1c81a0383f5f5c7923dd735472c7d1ffdc867,inspected-code,Exact source licence/release association only; binary build provenance and full closure not established
SRC-L3-012,https://raw.githubusercontent.com/temporalio/sdk-rust/db635f0f21b0168a01f993e0f1b6c0f1983ec2bc/LICENSE.txt,temporalio/sdk-rust LICENSE.txt,temporalio/sdk-rust,2026-10-26T18:14:33Z,temporalio/sdk-rust@db635f0f21b0168a01f993e0f1b6c0f1983ec2bc,inspected-code,Exact source licence/release association only; binary build provenance and full closure not established
SRC-L3-013,https://raw.githubusercontent.com/cedar-policy/cedar/324d3c09fc94ab91464ec340eb81e4b167deb6f5/LICENSE,cedar-policy/cedar LICENSE,cedar-policy/cedar,2026-10-26T18:14:33Z,cedar-policy/cedar@324d3c09fc94ab91464ec340eb81e4b167deb6f5,inspected-code,Exact source licence/release association only; binary build provenance and full closure not established
SRC-L3-014,https://crates.io/api/v1/crates/restate-sdk-shared-core/8.1.0,Restate shared-core exact crate and checksum,crates.io / Restate,2026-10-26T18:25:54Z,restate-sdk-shared-core@8.1.0 sha256:508098a994e131960dfa3ba4306a50605fdc1cc281875dfef28926c5b88c3b9b,inspected-code,MIT text and checksum verified; inspection only until 2026-10-27T17:55:53.384924Z; no binary provenance inference
SRC-L3-015,https://registry.npmjs.org/typebox/-/typebox-1.3.37.tgz,typebox published artifact,typebox,2026-10-26T18:07:11Z,typebox@1.3.37 dist.shasum:7006dc1bb4113c93d51d85689bf9054139c3033f,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-016,https://registry.npmjs.org/yaml/-/yaml-2.9.1.tgz,yaml published artifact,yaml,2026-10-26T18:07:11Z,yaml@2.9.1 dist.shasum:c16233fb31944e705cfefaff38795587f57588ce,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-017,https://registry.npmjs.org/@cedar-policy/cedar-wasm/-/cedar-wasm-4.13.0.tgz,@cedar-policy/cedar-wasm published artifact,@cedar-policy/cedar-wasm,2026-10-26T18:07:11Z,@cedar-policy/cedar-wasm@4.13.0 dist.shasum:ad216e17a4a23888ff7912784b26c5018000206d,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-018,https://registry.npmjs.org/quickjs-emscripten/-/quickjs-emscripten-0.32.0.tgz,quickjs-emscripten published artifact,quickjs-emscripten,2026-10-26T18:07:11Z,quickjs-emscripten@0.32.0 dist.shasum:cd115a3a77ef66cae1ef91f72949766fffec58b8,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-019,https://registry.npmjs.org/@modelcontextprotocol/client/-/client-2.3.1.tgz,@modelcontextprotocol/client published artifact,@modelcontextprotocol/client,2026-10-26T18:07:11Z,@modelcontextprotocol/client@2.3.1 dist.shasum:3220735690d1f1609f77dfff8b969714c1da9dc7,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-020,https://registry.npmjs.org/@modelcontextprotocol/ext-tasks/-/ext-tasks-0.2.2.tgz,@modelcontextprotocol/ext-tasks published artifact,@modelcontextprotocol/ext-tasks,2026-10-26T18:07:11Z,@modelcontextprotocol/ext-tasks@0.2.2 dist.shasum:cd0af32a65236a99c437953d88ec9f437f5a29b7,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-021,https://registry.npmjs.org/@dbos-inc/dbos-sdk/-/dbos-sdk-5.3.0.tgz,@dbos-inc/dbos-sdk published artifact,@dbos-inc/dbos-sdk,2026-10-26T18:07:11Z,@dbos-inc/dbos-sdk@5.3.0 dist.shasum:b4635c33885bd044d8c7001cffdcc6029a247b07,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-022,https://registry.npmjs.org/@temporalio/core-bridge/-/core-bridge-1.24.0.tgz,@temporalio/core-bridge published artifact,@temporalio/core-bridge,2026-10-26T18:07:11Z,@temporalio/core-bridge@1.24.0 dist.shasum:c5373ad16a9573e46f4271e29d7573c59e4b06c6,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-023,https://registry.npmjs.org/unbash/-/unbash-6.0.0.tgz,unbash published artifact,unbash,2026-10-26T18:07:11Z,unbash@6.0.0 dist.shasum:026d16923e4195d0050ea6f97977e7f9c67319a5,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-024,https://registry.npmjs.org/web-tree-sitter/-/web-tree-sitter-0.27.1.tgz,web-tree-sitter published artifact,web-tree-sitter,2026-10-26T18:07:11Z,web-tree-sitter@0.27.1 dist.shasum:a3ee99cba502fa3a9a6b29d14d9964ceb4e98666,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-025,https://registry.npmjs.org/tree-sitter-bash/-/tree-sitter-bash-0.25.1.tgz,tree-sitter-bash published artifact,tree-sitter-bash,2026-10-26T18:07:11Z,tree-sitter-bash@0.25.1 dist.shasum:78499ecf8930db57bfe46581f948387ed78a0470,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-026,https://registry.npmjs.org/sh-syntax/-/sh-syntax-0.7.0.tgz,sh-syntax published artifact,sh-syntax,2026-10-26T18:07:11Z,sh-syntax@0.7.0 dist.shasum:63b36044f335029fc8909fd0461fc104b22e29c5,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-027,https://registry.npmjs.org/shell-quote/-/shell-quote-1.12.0.tgz,shell-quote published artifact,shell-quote,2026-10-26T18:07:11Z,shell-quote@1.12.0 dist.shasum:e98fdfd2e921d8a58ae2820f4fc0f75c39f09675,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-028,https://registry.npmjs.org/@microsoft/api-extractor/-/api-extractor-7.59.4.tgz,@microsoft/api-extractor published artifact,@microsoft/api-extractor,2026-10-26T18:07:12Z,@microsoft/api-extractor@7.59.4 dist.shasum:29c404a852509f4bd2d77eaac9e0c23fc208d6e7,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-029,https://registry.npmjs.org/@changesets/cli/-/cli-3.0.3.tgz,@changesets/cli published artifact,@changesets/cli,2026-10-26T18:07:12Z,@changesets/cli@3.0.3 dist.shasum:dead15a7fc320a9e32ae732c066a775b4c535e5b,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-030,https://registry.npmjs.org/publint/-/publint-0.3.25.tgz,publint published artifact,publint,2026-10-26T18:07:11Z,publint@0.3.25 dist.shasum:5142cbe2864d2bf798e26fed13012406cf34e590,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-031,https://registry.npmjs.org/@arethetypeswrong/cli/-/cli-0.18.5.tgz,@arethetypeswrong/cli published artifact,@arethetypeswrong/cli,2026-10-26T18:07:11Z,@arethetypeswrong/cli@0.18.5 dist.shasum:f3b373203886c8cf773b24e20c4dc7ad4d020a2f,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed
SRC-L3-032,https://registry.npmjs.org/dependency-cruiser/-/dependency-cruiser-18.7.0.tgz,dependency-cruiser published artifact,dependency-cruiser,2026-10-26T18:07:12Z,dependency-cruiser@18.7.0 dist.shasum:a5975c374b8b2ef405127790cbd077e2c562d965,inspected-code,Exact package metadata and primary licence text screen; complete transitive admission not claimed; inspection-only quarantine until 2026-10-26T19:55:19.067Z; never installed/executed
SRC-L3-033,https://pnpm.io/settings/dependency-resolution,pnpm dependency resolution,pnpm,2026-10-26T18:26:42Z,current docs; version-sensitive settings,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-034,https://pnpm.io/settings/build,pnpm build settings,pnpm,2026-10-26T18:26:42Z,current docs; no full pnpm execution here,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-035,https://docs.npmjs.com/cli/v12/using-npm/config/,npm configuration,npm,2026-10-26T18:26:42Z,npm CLI v12 documentation; not locally tested,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-036,https://docs.npmjs.com/generating-provenance-statements/,npm provenance limits,npm,2026-10-26T18:17:33Z,current documentation,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-037,https://slsa.dev/spec/v1.2/verifying-artifacts,SLSA artifact verification,SLSA,2026-10-26T18:17:33Z,SLSA v1.2,specification,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-038,https://docs.astral.sh/uv/reference/settings/,uv artifact upload cutoff,uv,2026-10-26T18:17:33Z,current documentation; not locally tested,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-039,https://www.dbos.dev/conductor-license,DBOS Conductor Software License,DBOS,2026-10-26T18:05:09Z,December 2025 terms,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-040,https://raw.githubusercontent.com/oven-sh/bun/bun-v1.4.3/LICENSE.md,Bun runtime licence sections,Bun,2026-10-26T18:14:33Z,bun-v1.4.3,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-041,https://raw.githubusercontent.com/nodejs/node/v26.12.0/LICENSE,Node runtime licence sections,Node,2026-10-26T18:14:33Z,v26.12.0,official-docs,Read sections identified in F2/F3/F4/F8/F9; no complete runtime licence audit or resolver conformance claim
SRC-L3-042,docs/design/L3_artifacts/spike-shell-parser.md,Bounded shell parser comparison,Heniochos L3,2026-10-26T18:11:48Z,unbash6.0.0 / tree-sitter-bash0.25.1 / web-tree-sitter0.27.1,measured-spike,36 synthetic cases; N=5; Node25.2.1/macOS14.4 arm64 only; not full security-engine conformance
SRC-L3-043,docs/design/L3_artifacts/spike-schema-validator.md,Untrusted schema paths,Heniochos L3,2026-10-26T18:09:21Z,typebox1.3.37,measured-spike,Six schemas in four modes; N=5 each; no full regex/resource campaign
SRC-L3-044,docs/design/L3_dependency_policy.md#3-owned-part-a--licence-classification-and-distribution-scope,Distribution policy derivation,Heniochos L3,2026-10-26T18:40:39Z,L3 design,derivation,Proposed contracts and gates; no production CI implementation
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P1-006,P1,minor,Mastra @mastra/core (Apache-2.0 manifest) ships ee/ subpaths; 12 publishable Mastra packages lack a license field; @mastra/connect carries ELv2 code,accept,"Licence boundary is per directory; copy nothing (F1, M10); L3 §3.1/3.3 resolves distribution boundary; protocol-only integration and no restricted copying","L3 allowlist; REQ-POS-100, REQ-POS-101",docs/research/P1_artifacts/licence-boundary-map.md; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-P10-006,P10,major,Licence boundaries: Inkeep ELv2 plus no-Agent-Builder terms; Dify modified Apache (no multi-tenant); Onyx ee/ Enterprise License; Botpress ADK no source or licence,accept,"These are positioning-only; never dependencies; nothing copied (§4.6, §4.8, §4.10, §4.9); L3 §3.1 and accepted positioning §7.2 cover both licence and positioning portions",L3 dependency policy; P12,docs/research/P10_orchestration_platform_screen.md#46-inkeep-agents; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-L1-006,L1,info,Node v26.12.0 lists Windows x64 and macOS arm64 at Tier 1 and Windows arm64 at Tier 2; Node is MIT with bundled third-party licences (forge NOASSERTION),open,No licence obstacle to Node; L3 reviews bundled licences for any SEA artefact (F6); L3 F8/§5 requires complete bundled runtime inventory; L5 packaging portion remains open,L3; L5,docs/research/L1_ts_runtime_toolchain.md#F6; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-L1-013,L1,minor,"deno compile built a working 129.2 MiB binary (20.6 ms start-up) and cross-compiles to six targets, but downloads its base runtime from dl.deno.land unless DENORT_BIN is set; Deno claims over 75% of Node's test suite (2.8); Node-API needs local node_modules and --allow-ffi",open,Any Deno packaging must pin and verify denort; Deno support means testing the node:-only core (F13); L3 §4/5 pins and verifies Deno base runtime; L5 packaging remains open,L3; L5 (REQ-PLAT-112),docs/research/L1_ts_runtime_toolchain.md#F13; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-L1-015,L1,minor,"Toolchain trial: Bun install 5.3 ms vs pnpm offline frozen install 246 ms; bun test 6.4 ms vs Vitest 881 ms; Turborepo cache hit 160 ms vs 1.42 s forced; pnpm arm resolves 67 packages, 33 platform-specific native",open,Bun is the faster dev loop; the pnpm arm's native dev-dependencies enter L3's supply-chain scope (F15); L3 §4 includes build/dev/native target closures; L7 toolchain fixtures remain open,L7; L3 (REQ-PLAT-106),docs/research/L1_ts_runtime_toolchain.md#F15; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-L1-016,L1,major,pnpm (minimumReleaseAge 10080) and Bun (minimumReleaseAge 604800) both enforce the 7-day floor across the tree and refused turbo@2.11.10; neither enforces it by default in the versions used (pnpm 10 default 0; Bun default null),accept,Floor must be committed configuration with a reviewed exclude list (F16); L3 F3/§4 explicit floor plus independent lock evaluation and exact Q-47 exception shape,L3 (REQ-PLAT-105); confirms Q-6 hypothesis,docs/research/L1_ts_runtime_toolchain.md#F16; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-L1-021,L1,major,"Bun LICENSE.md at bun-v1.4.3: Bun's own code is MIT, but Bun statically links LGPL-2 JavaScriptCore/WebKit and LGPL-2.1 tinycc (zstd dual BSD/GPLv2), so a distributed Bun-compiled executable carries LGPL obligations; corrects the landscape's unqualified 'Bun stays MIT'",open,Licence boundary read per CONVENTIONS §8.6 for a NOASSERTION repo (F21); L3 F8/§3 requires artifact-specific LGPL obligations; L4 and landscape correction remain open,L3; L4; landscape §1 finding 6 addendum (REQ-PLAT-111),docs/research/L1_ts_runtime_toolchain.md#F21; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-K4-012,K4,major,Maintenance and dependencies: AI SDK provider packages have small dependency sets and Apache-2.0 but release near-daily with a spec major every 5-7 months; pi-ai's SDK fan-out breached the 7-day floor at install and it ships OAuth flows presenting another product's client identity,accept,Adopt AI SDK provider packages with exact pins and a kit; never load OAuth or impersonation paths; L3 §6 preserves accepted provider choices with exact pins and update/review triggers,"K4 ADR §7; REQ-KRN-313, REQ-KRN-315, REQ-KRN-316; L3",docs/design/K4_model_plane.md#F12; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-K3-013,K3,major,"No v1 @modelcontextprotocol/sdk release negotiates 2026-07-28; @modelcontextprotocol/client 2.0.0 and 2.3.1 do, opt-in (default legacy), with SUPPORTED_PROTOCOL_VERSIONS deliberately legacy-only; corrects the A2 MCP row's SDK signal; consumers' negotiation recorded",open,F13 (published package constants; agents-js; openclaw; goose; hermes; pydantic-ai and MAF locks; pi; @ai-sdk/mcp); L3 §6 selects client2.3.1 candidate; X5 correction and X3 ADR remain open,K3 (adopt client 2.x); X5 (A2 row correction); L3 (dependency) (REQ-KRN-433),docs/design/K3_tools_aci.md#f13; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S3-004,S3,major,Shell commands are matched only after decomposition into word-only commands joined by safe operators; prefix grants must match every command; opaque scripts match only opaque grants; forbids see through opacity; interpreters need explicit grants,accept,F4 (codex bash.rs and rule.rs at pin; P8 F44 Zed; P4 F7 opencode; K3 AC-K3-15); L3 F6/§6 supplies bounded parser choice and OBS-S3-002 evidence; accepted authority/tool contracts preserved; production hardening OBS-L3-001,"S3; L3 (parser; OBS-S3-002); K3 (commands field) (REQ-SEC-213, REQ-SEC-214)",docs/design/S3_authority_capabilities.md#f4; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S3-009,S3,minor,"C0 policy is a small own engine with Cedar's decision semantics over closed scope forms; Cedar's WebAssembly build (Apache-2.0, about 13 MB) is the C1 engine candidate; Progent's monotone rule governs mid-run grant changes; LLM-generated policies only as narrowing proposals",open,"F9 (Cedar sections 2.4, 3.5; Progent sections 4.1-4.2; npm metadata; codex execpolicy; P8 F4); L3 §6 conditionally selects Cedar4.13.0; X3 ADR and missing binary notice/source gate remain open","S3; L3 then X3 (engine ADR) (REQ-SEC-207, REQ-SEC-208, REQ-SEC-222)",docs/design/S3_authority_capabilities.md#f9; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-U1-003,U1,major,"TypeBox 1.x builds JSON Schema values with no runtime dependencies and validates plain JSON Schema to 2020-12, but released 32 versions in 81 days and does not implement Standard Schema; zod 4 implements Standard JSON Schema as a converter",accept,VERIFIED (published packages and registry metadata): TypeBox is the one internal schema source and never appears in public types; exact pin and cadence for L3; L3 F5/§6 exact TypeBox1.3.37 and direct non-generating path selected; full hardening OBS-L3-002,U1 §4.3 C2; REQ-DX-122; L3 (admission),docs/design/U1_sdk_packages.md#F3; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-T1-019,T1,info,OTel JS published 3.0.0 / 0.300.0 on 2026-10-20 (inside the 7-day floor) and deprecated sdk-trace-base for sdk-trace; the export adapter must pin its major deliberately,open,F19 (local-measurement); L3 §6 retains 2.x exporter baseline and split; X1 package graph and X3 future-major ADR remain open,"U1, L3 (open question 6); X1 (package graph); X3 (major ADR)",docs/design/T1_otel_mapping.md#f19; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S6-007,S6,major,"Registry signatures prove what the registry published and provenance proves where code was built, neither proves safety, and provenance is useful only against expectations; Heniochos fixes provenance expectations at first admission and treats a downgrade as human-interactive re-consent",accept,F7 (npm registry-signature and provenance docs; SLSA v1.2 verifying artifacts; Sigstore overview); L3 F4/§4 carries fixed provenance expectations and human downgrade re-consent,S6 (REQ-SEC-305 to REQ-SEC-307); L3 (same evidence for own dependencies),docs/design/S6_supply_chain_trust.md#f7; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S6-018,S6,minor,"Q-47 for extensions: the 7-day floor applies to every artifact in an extension's closure; a security release may skip it only after a human-interactive review with an independent advisory, release notes and checks against unchanged provenance expectations, and never without re-consent on a summary change",accept,"F18 (derivation over Q-6, Q-47, L1 F1, F16); L3 §4.2/4.3 same floor-exception evidence shape; exact digest scope and expiry","S6 (REQ-SEC-323, REQ-SEC-324); L3 (same exception shape for dependencies)",docs/design/S6_supply_chain_trust.md#f18; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S6-020,S6,minor,"One verification engine serves L3's checks of Heniochos's own dependencies and S6's admissions: networked evidence collection separate from a pure evaluator over evidence and policy; L3 owns the distribution policy, operators the extension policy",open,F20 (derivation over L1 F16 and REQ-PLAT-105/107/109/112; Q-6; Q-35); L3 §5 adopts shared evaluator and manifest content; L4 signing governance remains open,"S6 (REQ-SEC-340, REQ-SEC-341); L3 (policy, CI check); L4 (release manifest signing)",docs/design/S6_supply_chain_trust.md#f20; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S4-006,S4,major,"MCP 2026-07-28 makes the client an OAuth 2.1 client with PKCE S256 (refuse without code_challenge_methods_supported), RFC 8707 resource, issuer identity and RFC 9207 iss checks and issuer-keyed credentials; since the MCP client runs in the orchestrator, the broker must be the OAuth client and inject on a route bound to canonical resource and issuer",open,"F8 (specification at the A2 pin), F9 (derivation); L3 §5/6 preserves broker-owned OAuth with selected library; S7 and L7 portions remain open",S7 (OAuth hand-off as principal.ask); L3 (MCP client library); L7 (REQ-SEC-425 to REQ-SEC-428),docs/design/S4_credentials_egress.md#f8; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S2-004,S2,major,A remote placement under provider deny-all reached a host-side broker through a relay carried over the harness's own command channel (36/36; 90.7 ms median); this is the default remote egress transport and needs a versioned multiplexed protocol and a digest-pinned relay executable,open,"F7, F21; L3 §5 requires signed digest/target/protocol relay identity; X3 and L7 portions remain open",X3 (relay protocol and implementation ADR); L3 (relay packaging and digest pin); L7 (throughput and long-session fixtures),docs/design/S2_remote_sandbox_manifest.md#f7; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-S2-011,S2,note,"E2B documentation runs ahead of the pinned SDK (dnsServers documented, absent from e2b@2.56.0) and the pricing page's default size (4 GiB) differs from the measured base sandbox (512 MiB); adapters read sizes from the provider and re-check documented options against the pinned SDK",open,"F1, F5; L3 §4/5 adds provider-doc/SDK mismatch re-review trigger; X5 remains open",L3 (dependency re-check triggers for provider SDKs); X5,docs/design/S2_remote_sandbox_manifest.md#f1; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-R6-001,R6,major,"Licence matrix at the pins: Temporal server and SDK MIT; DBOS library MIT but Conductor (HA recovery, retention, dashboard) proprietary; Restate server BSL 1.1 (SDK MIT); Inngest server SSPL 1.0 with a 3-year Apache-2.0 grant (SDK Apache-2.0); Vercel Workflow Apache-2.0 (hosted World closed); Cloudflare Workflows hosted and closed (Agents SDK MIT)",open,"F1, F5, F8, F12, F16, F20 (licence files read at the pins); F23 (derivation); L3 F2/§6 licence texts read and SDK-only boundary specified; L4 and X3 remain open","L3 (dependency admission, OBS-R6-003); L4 (BSL grant and SSPL section 13 readings); X3 (G2 readout)",docs/research/R6_durable_engine_adapters.md#31-licence-and-embedding; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-R6-007,R6,minor,"DBOS without Conductor recovers only the restarting executor's own pending workflows; Conductor (proprietary, licence key) supplies cross-executor recovery and retention; Conductor receives inputs and outputs unless metadata-only mode (paid)",open,"F5, F6 (code and docs at the pin); L3 F2/§6 excludes optional enterprise peer and requires absence fixture; L5 topology remains open",L3 (exclude @dbos-inc/dbos-enterprise); L5 (DBOS topology beside the server tier),docs/research/R6_durable_engine_adapters.md#22-dbos-transact; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-R6-010,R6,minor,"The Temporal TypeScript worker loads a native Neon addon built from the temporalio/sdk-rust submodule, whose licence was not read; it can live only in a satellite (Q-46 binds core parts)",accept,"F1, F2; L3 F2 native sheet reads exact MIT sdk-rust licence; exact sdk-rust source licence identity resolved; full native binary admission remains OBS-L3-003",L3 (admission; OBS-R6-003),docs/research/R6_durable_engine_adapters.md#21-temporal; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-E3-008,E3,major,"Python interop edge pattern for benchmarks: formats parsed in TypeScript, Python programs as sandboxed subprocesses behind heniochos/pybridge@1, services over HTTP; no in-process Python; Q-3 confirmed with this sharpening",open,"F11, F12, F18, F20 (derivation and spike); L3 F9/§4 defines per-file PyPI policy; L2 bridge and X3 wording remain open","L2 (bridge package); L3 (PyPI policy); X3 (Q-3 ADR wording); REQ-EVAL-313, REQ-EVAL-314",docs/design/E3_benchmark_interop.md#§5; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts
FND-L3-001,L3,major,Artifact-level licence review must distinguish enterprise extras and bundled terms; LiteLLM proxy extra includes litellm-enterprise while the core grant is MIT,open,F1; primary texts at exact pins,L4 (distribution review); X5 (boundary refresh),docs/design/L3_dependency_policy.md#f1
FND-L3-002,L3,major,Native source licence identity does not prove native binary provenance or complete transitive licence closure; DBOS enterprise remains excluded,open,F2/native evidence sheet; OBS-R6-003 licence read complete,L7 (OBS-L3-003); L4 (distribution terms),docs/design/L3_dependency_policy.md#f2
FND-L3-003,L3,major,Seven-day age applies to every artifact including frozen locks and selected Python files; unknown timestamps reject; Q-47 exceptions bind exact evidence,open,F3/F9 and §4 rules,L7 (OBS-L3-004); L2 (PyBridge policy),docs/design/L3_dependency_policy.md#f3
FND-L3-004,L3,major,Direct dependencies need expected provenance or an exact-artifact absence waiver; downgrade is human-interactive and never implied by a floor exception,open,F4; §4.2-4.3,L7 (CI conformance); S7 (review presentation),docs/design/L3_dependency_policy.md#f4
FND-L3-005,L3,major,TypeBox1.3.37 direct Check avoids Function and generated source for the crafted fixture while Compile fallback does not; untrusted schemas use direct bounded plain-JSON validation,open,F5; six schemas across four modes,L7 (OBS-L3-002); X1 (schema seam placement),docs/design/L3_dependency_policy.md#f5
FND-L3-006,L3,major,unbash6.0.0 and tree-sitter WASM both pass the bounded 36-case decomposition corpus; choose injected unbash candidate with fail-opaque semantics and further security fixtures,open,F6; N=5 comparison and licences,X3 (parser ADR); X1 (satellite placement); L7 (OBS-L3-001),docs/design/L3_dependency_policy.md#f6
FND-L3-007,L3,minor,Candidate admission remains exact and conditional: YAML is ISC; MCP client retains Apache/MIT code terms; Cedar tarball lacks its source licence text; dependency-cruiser remains quarantined until its exact floor time,open,F7; package and primary-text evidence,L7 (package closure checks); X3 (dependency ADRs),docs/design/L3_dependency_policy.md#f7
FND-L3-008,L3,major,Bundled runtimes and helpers need per-target licence materials and digest-pinned inventories; developer tool use does not establish binary redistribution compliance,open,F8; Node/Bun primary licence sections,L4 (licence compliance); L5 (packaging); L7 (inventory fixtures),docs/design/L3_dependency_policy.md#f8
FND-L3-009,L3,minor,PyBridge dependency decisions apply to each selected wheel or sdist upload and include extras and build dependencies,open,F9; uv documentation and accepted bridge contract,L2 (bridge); L7 (late-wheel fixture),docs/design/L3_dependency_policy.md#f9
FND-L3-010,L3,major,One pure S6 evaluator with project-owned policy gates CI; signed release manifests bind exact artifacts and evidence while user-extension licence policy remains independent,open,F10; §3-5 derivation,L4 (release signing); L7 (OBS-L3-004); X3 (architecture),docs/design/L3_dependency_policy.md#f10
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-S3-002,"Which shell parser (tree-sitter-bash through WebAssembly or a pure-TS grammar) decomposes a fixture corpus (plain sequences, substitutions, redirections, heredocs, interpreter wrappers, adversarial quoting) exactly as REQ-SEC-213 requires, at what parse cost and package size, under the Q-6 dependency policy?",L3 with L7,L3 start,Parser comparison over the corpus with expected decompositions; parse time N >= 5; licence and unpacked size with digests,REQ-SEC-213 and REQ-SEC-214 implementation; ADR candidate (X3),L3 note; docs/design/L3_artifacts/spike-shell-parser.md (36 cases per parser; N=5; exact licence/size/digests; full production engine/fuzz work in OBS-L3-001),satisfied
OBS-U1-002,"Can TypeBox (at the admitted pin) validate a schema from an untrusted source without generating code, and does a crafted schema reach any code-generation path; if not, which validator serves untrusted schemas?",L3 (with an L7 fixture),At L3's dependency review,Read of the pinned TypeBox compiler's code-generation and fallback paths; a fixture with crafted schemas (property names and patterns containing code-like text) run in the JIT and non-JIT paths,REQ-DX-125; AC-U1-B7,L3 note or an L7 fixture sheet; docs/design/L3_artifacts/spike-schema-validator.md (Compiler and fallback paths read; crafted JIT/non-JIT/direct/no-codegen fixtures; broader bounds in OBS-L3-002),satisfied
OBS-R6-003,"Do the licences inside the adapters' dependencies admit them: temporalio/sdk-rust at the submodule commit built into the published @temporalio/core-bridge, the restate-sdk-shared-core 8.1.0 crate, and the DBOS Conductor Software License (confirming the MIT DBOS SDK does not pull it in)?",L3,L3 start,Licence files at the exact commits or crate versions; the licence text at https://www.dbos.dev/conductor-license; the published package's dependency list,AC-R6-9; admission of engine-temporal and engine-restate dependencies,L3; L4; docs/design/L3_artifacts/native-licence-evidence.md (Exact native source licence/crate checksum and DBOS terms/dependencies; full binary closure in OBS-L3-003; Restate young crate remains inspection-only),satisfied
OBS-L3-001,Does the selected shell adapter preserve opacity and forbid semantics under malformed and adversarial Bash input across supported runtimes?,L7,Before parser production admission,Differential/fuzz corpus; every-member grant and literal-forbid-through-opacity tests; size/time/memory limits; wrapper/interpreter cases; supported-OS runs,REQ-PLAT-228/229; parser security release gate,L7; X3 parser ADR,open
OBS-L3-002,Do untrusted schema and YAML paths reject executable extensions and remain bounded without code generation?,L7,Before schema/documents production admission,Compiler spies; plain-JSON and refinement/format rejection; randomized schemas; regex/recursion/alias limits; worker termination and supported-platform cases,REQ-PLAT-226/227; schema security release gate,L7,open
OBS-L3-003,"Do selected native/WASM/runtime closures have complete licence obligations and verified source-to-binary provenance, with proprietary peers absent?",L7 with L4,Before each corresponding satellite/runtime release,Per-target full dependency/features/extras inventory; primary licences and notices/source materials; attestation or reproducible-build evidence; DBOS enterprise absence fixture; age recheck of Restate and Cedar notice repair,REQ-PLAT-203/221/225; native satellite release admission,L7; L4 distribution review,open
OBS-L3-004,Does the shared evaluator and signed manifest enforce the distribution policy for all closures and delivery paths?,L7 with L4,Before first release and any alternate installer support,Young/missing-time direct/transitive/optional/build/config/late-wheel fixtures; unchanged provenance and exact exception tests; offline determinism; real pack/SBOM/signature/relay tamper cases; empty-cache target matrix; pnpm required until alternative conformance,REQ-PLAT-206 to REQ-PLAT-224; release acceptance,L7; L4 release signing,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
L3,spike_spend,0,USD,observed,Local synthetic fixtures and public source/package reads only; STOP-PAID,2026-10-26T18:40:39Z
L3,elapsed_minutes,37.65,minutes,observed,Recovery first-read heartbeat to register synthesis; excludes interrupted prior attempt,2026-10-26T18:40:39Z
L3,inference_cost,not measured,USD,not measured,Native design and read-only helper context; no paid spike inference calls,2026-10-26T18:40:39Z
```
