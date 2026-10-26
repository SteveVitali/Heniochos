# U5 — Plugin, package and skill distribution

**Stream:** U · **Kind:** design
**Researched:** 2026-10-26
**Author:** native worker `/root/u5_distribution`, GPT-6 Astra Extra High (Q-52/Q-53)
**Ledger rows covered:** U5
**Allocated REQ range:** REQ-DX-500 … REQ-DX-599
**Pins:** `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (clone `~/heniochos-audits/earendil-works__pi`); `openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51` (clone `~/heniochos-audits/openclaw__openclaw`); current documentation refresh `agentclientprotocol/registry@1a52bbd4fc455f139879adfb24b16e887dcdf11a` and `modelcontextprotocol/registry@3ba097b05c41437aaaaccd2c65b8054eb56e68e5` (raw pinned files in WIP, no shared checkout moved); TUF specification 1.0.37, dated 2026-10-08; current Claude Code marketplace documentation (closed product, docs-only). No package artifact was downloaded or admitted.
**Confidence overall:** medium — primary distribution documentation and accepted contracts support this proposed design; there is no installer, exact released artifact, independent protocol peer, browser or team-repository execution evidence.

## 1. Decision and boundary

Distribute independently versioned TypeScript parts as compiled ESM npm packages with declarations and explicit public subpaths, following U1. Distribute nonexecuting skills, prompts, profiles and harness definitions as content-addressed files/trees, optionally inside the same npm or git delivery envelope. C1 adds a local distribution library and explicit install/update review over S6; C2 adds composite plugins and an optional team catalogue/mirror. A Heniochos-hosted public registry is a decided spec-1 non-goal (P12 F18), not an open product decision. Existing npm/git hosting and static catalogue files suffice; no account or name reservation is implied.

`distribution` owns discovery, immutable source resolution, bounded staging, complete closure manifests and transport/recovery bookkeeping. S6 owns admission/evaluation and placement; S7 consent; L6 current principal/tenant/store/session authority; K7 definitions/plans; U1 package graph/semver; L3 project dependency policy; L4 project licensing, naming and release-signing governance. L4 is an active, unaccepted draft at this readout: no choice in it is treated as a ratified input. Its signing seam is consumed through the accepted L3 manifest contract, with exact identity/rotation governance still converged by X3/O1.

This unit applies synthesize-spec run mode under the one-coordinator rule. It performs targeted distribution-document screens, not fresh vertical runtime audits. Loop, context, tool execution, persistence, observability and orchestration implementation slices are not re-audited; their accepted owners' contracts are inputs. No product code, install, dependency download, hosted probe, paid call, Docker action, publishing or workflow change was performed. Source-read stamps and paths are in `docs/planning/work/U5/progress.md`; durable incoming rows are in `U5_artifacts/incoming-findings.csv` and `incoming-observation-obligations.csv`. Source hashes/read scopes and final structural/citation/CSV/landing/hygiene checks are recorded in `U5_artifacts/source-reads.csv`, `structural-validation.json` and `validation.md`.

## 2. Findings and evidence

<a id="f1"></a>
### F1 — A portable package envelope does not establish portable execution trust

**Claim:** Pi's documented npm/git/local resource bundles and OpenClaw's documented in-process plugin boundary support reusing distribution envelopes while keeping Heniochos admission and placement independent.
**Status:** VERIFIED (documentation at accepted pins; design implication is a derivation)
**Evidence class:** official-docs
**Evidence:** `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L3-L21`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L29-L40`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L76-L92`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L123-L127` (bundle resources, sources, dependencies and name/path identity); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/how-pi-works.md#L41-L49` (in-process extensions); `openclaw/openclaw@0f46faecf63c:SECURITY.md#L267-L273` (trusted plugins); `openclaw/openclaw@0f46faecf63c:docs/gateway/embedding.md#L10-L13` (process/protocol embedding). P3 F13/F27/F33 read as context.
**Retrieved:** 2026-10-26T23:15:21Z–2026-10-26T23:18:15Z
**Counter-evidence:** Pi documents pinned versions/refs and project review, so it is not an absence of all controls. These are documentary claims at the pins, not U5 runtime measurements.
**Implication for the spec:** Reuse npm/git/file transport; resolve content and every dependency separately; do not inherit foreign trust, command execution or hot-reload behavior (§§3–5).
**Outline delta:** CONFIRMS OL-004 — one ecosystem can contain separately adoptable parts.

<a id="f2"></a>
### F2 — Marketplace metadata can be useful without executing its source instructions

**Claim:** Claude Code documents separate catalogues and source variants, including exact git SHAs and command-produced directories; Heniochos can adopt catalogue discovery while rejecting executable fetch sources.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs
**Evidence:** [marketplaces](https://code.claude.com/docs/en/plugin-marketplaces), source-choice section; [marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference), source fields, reserved-name rules and command-source section. The reference documents full 40-character SHAs, script-free npm unpacking, command sources executed on install/update/session, and name-confusion checks.
**Retrieved:** 2026-10-26T23:18:15Z
**Counter-evidence:** SHA pinning is optional in the documented source format; checking names does not inspect code. This read does not establish current process sandbox behavior, which remains S6 F11's qualified prior evidence.
**Implication for the spec:** Data-only catalogue with mandatory resolved identities, no command source, explicit updates and reserved-name checks that never confer safety (§3).
**Outline delta:** EXTENDS OL-004 with a bounded catalogue seam.

<a id="f3"></a>
### F3 — Current MCP Registry metadata remains publisher evidence, not code admission

**Claim:** The current MCP Registry documentation still distinguishes namespace authentication from package/remote execution trust.
**Status:** VERIFIED (pinned current documentation; no service probe)
**Evidence class:** official-docs
**Evidence:** [about at 3ba097b05c41437aaaaccd2c65b8054eb56e68e5](https://github.com/modelcontextprotocol/registry/blob/3ba097b05c41437aaaaccd2c65b8054eb56e68e5/docs/modelcontextprotocol-io/about.mdx#L64-L83); [package types](https://github.com/modelcontextprotocol/registry/blob/3ba097b05c41437aaaaccd2c65b8054eb56e68e5/docs/modelcontextprotocol-io/package-types.mdx#L251-L261); [remote ownership](https://github.com/modelcontextprotocol/registry/blob/3ba097b05c41437aaaaccd2c65b8054eb56e68e5/docs/modelcontextprotocol-io/remote-servers.mdx#L32-L41); [immutable metadata](https://github.com/modelcontextprotocol/registry/blob/3ba097b05c41437aaaaccd2c65b8054eb56e68e5/docs/modelcontextprotocol-io/faq.mdx#L19-L39). Names authenticate namespaces; MCPB hashes and remote URL control are not verified there; scanning is delegated. About §§relationship also recommends downstream discovery and distinguishes private registries.
**Retrieved:** files fetched 2026-10-26T23:17:15Z–2026-10-26T23:17:16Z; line reads through 2026-10-26T23:18:15Z.
**Counter-evidence:** Package ownership markers and immutable version metadata are useful evidence. They still do not bind all executed bytes or prove protocol behavior. This is a targeted refresh over S6's earlier e47b29ec6091a4b05969d9f755a024529ee2b5b3, not a whole-tree re-audit.
**Implication for the spec:** Import only allowlisted data fields, independently resolve artifacts or endpoint identity, and keep all unsupported source kinds inert (§3.3).
**Outline delta:** CONFIRMS OL-008 and OL-004.

<a id="f4"></a>
### F4 — Current ACP Registry eligibility is distinct from protocol conformance

**Claim:** Current ACP Registry rules still require actual supported agent/terminal authentication and exact distribution checks independent of an ACP handshake.
**Status:** VERIFIED (pinned documentation/schema; not implementation or listing execution)
**Evidence class:** official-docs, specification
**Evidence:** [README](https://github.com/agentclientprotocol/registry/blob/1a52bbd4fc455f139879adfb24b16e887dcdf11a/README.md#L5-L39), [authentication](https://github.com/agentclientprotocol/registry/blob/1a52bbd4fc455f139879adfb24b16e887dcdf11a/AUTHENTICATION.md#L7-L18), [terminal replacements](https://github.com/agentclientprotocol/registry/blob/1a52bbd4fc455f139879adfb24b16e887dcdf11a/AUTHENTICATION.md#L73-L78), [distribution validation](https://github.com/agentclientprotocol/registry/blob/1a52bbd4fc455f139879adfb24b16e887dcdf11a/CONTRIBUTING.md#L189-L225), [availability/icon/auth checks](https://github.com/agentclientprotocol/registry/blob/1a52bbd4fc455f139879adfb24b16e887dcdf11a/CONTRIBUTING.md#L227-L258), [schema](https://github.com/agentclientprotocol/registry/blob/1a52bbd4fc455f139879adfb24b16e887dcdf11a/agent.schema.json#L136-L169), [package distribution fields](https://github.com/agentclientprotocol/registry/blob/1a52bbd4fc455f139879adfb24b16e887dcdf11a/agent.schema.json#L171-L195). Entire four files read. The schema makes binary checksum optional; contribution rules add exact version/no-latest checks, availability and icon checks. Registry index versions update hourly; preview distributions are unverified.
**Retrieved:** 2026-10-26T23:17:15Z (fetch); read completed by 2026-10-26T23:18:15Z.
**Counter-evidence:** Local/editor launches need no listing. Documentation validation is not actual peer authentication. This refresh supersedes the a14e6a6509c9243aa5bd61d0bcfe86897522f497 screen for current policy only.
**Implication for the spec:** Exact released-artifact/auth/independent-peer matrix (§7) precedes eligibility/publication; mandatory local digest and floor controls remain stronger than registry schema minima.
**Outline delta:** EXTENDS OL-004 and qualifies editor distribution.

<a id="f5"></a>
### F5 — TUF secures an update repository, not an arbitrary plugin or its authority

**Claim:** TUF's explicit root bootstrap and metadata continuity checks are useful for an optional team mirror, while package meaning and execution admission remain application responsibilities.
**Status:** VERIFIED (specification; no implementation tested)
**Evidence class:** specification
**Evidence:** [TUF specification 1.0.37](https://theupdateframework.github.io/specification/latest/), §§1.4–1.5, 5.1–5.7, read in full for the client workflow. Trusted initial roots, sequential threshold-signed root rotation, expiry/version checks and authenticated target bytes address update attacks; target contents are opaque.
**Retrieved:** 2026-10-26T23:18:35Z
**Counter-evidence:** A trusted repository can distribute harmful software. TUF does not define package formats, solve initial trust bootstrap or admit arbitrary third-party registries. No TS TUF client dependency was selected.
**Implication for the spec:** Optional C2 team repository uses a separately admitted TUF binding and a Heniochos profile over closed manifests (§6); no C0 hosted registry.
**Outline delta:** CONFIRMS OL-004 without expanding spec-1 hosting scope.

<a id="f6"></a>
### F6 — Transport, executable closure, admission and run plan need distinct identities

**Claim:** The accepted contracts require a distribution result to bind exact delivered bytes and target-specific execution closures without making the catalogue, trust receipt or mutable alias part of live authority.
**Status:** VERIFIED as a derivation
**Evidence class:** derivation
**Evidence:** K7 §§4.3/5.4; U1 §§3.3/3.7/5.10/6.3; S6 §§3–8; L3 §§4–5, all read. Derivation: an archive digest cannot detect a substituted installed helper; a tree digest without dependency edges cannot identify an optional peer; an admission id describes a decision rather than behavior; a mutable alias cannot identify a running plan. Therefore each needs its own binding.
**Retrieved:** 2026-10-26T23:15:21Z–2026-10-26T23:18:15Z
**Counter-evidence:** Recording more identities costs storage and review. Deduplication by digest can share immutable bytes without sharing authority.
**Implication for the spec:** §§3.2/4.2/5.2 provide closure records, shared evaluator and next-run activation.
**Outline delta:** EXTENDS OL-004; supports Q-20.

<a id="f7"></a>
### F7 — Imports and historical receipts cannot authorize installation or execution

**Claim:** Team sharing can move evidence and artifacts but must produce a new locally authorized binding before any admission or placement is relied on.
**Status:** VERIFIED as a derivation
**Evidence class:** derivation
**Evidence:** S6 §§3.3–3.12/3.15; L6 §§3.1/3.2/4.2/4.3; S7 §5.2; U3 §4 and accepted FND-U3-012/013. A receipt valid in tenant A/store A says nothing about the current principal in tenant B; copying its bytes cannot create a grant. Historical same-id S6 records remain evidence while local bindings check current authority.
**Retrieved:** 2026-10-26T23:15:21Z–2026-10-26T23:23:17Z
**Counter-evidence:** A machine operator can pre-admit exact artifacts for unattended use. That is a local scoped principal decision with current checks, not automatic trust of a foreign receipt.
**Implication for the spec:** Public Engine operations and reauthorization (§4.3), separate team-envelope/local-binding schema (§6.2).
**Outline delta:** CONFIRMS OL-004 with portable artifacts and nonportable authority.

<a id="f8"></a>
### F8 — Distribution design cannot close exact-artifact observation gates

**Claim:** A manifest schema, source screen or catalogue listing cannot establish that the actual released closure starts, preserves auth/receipts or passes browser and independent-peer tests.
**Status:** VERIFIED as a derivation
**Evidence class:** derivation
**Evidence:** U2 §§5.2/6.3/8; H2 §§3.2/3.7; U3 §§4/7/8.2 and FND-U3-011/012/013; L6 §4.3; L3 §5.3; the six complete current inherited observation rows in `U5_artifacts/incoming-observation-obligations.csv`. Different packaged bytes, omitted optional dependencies or replacement auth argv can change behavior despite identical source schemas.
**Retrieved:** 2026-10-26T23:15:21Z–2026-10-26T23:18:15Z
**Counter-evidence:** Static checks remove avoidable errors and can be engineered now. They remain a weaker acceptance layer than running the released artifact.
**Implication for the spec:** §7 finite execution cells and §8 preserve every original gate; X4 executes later under separate authorization.
**Outline delta:** CONFIRMS OL-004 and Q-19 staged acceptance.

## 3. Part U5-A — data catalogue and immutable resolution

### 3.1 Responsibility, alternatives and standalone adoption

A catalogue describes available things; it never installs, imports, evaluates configuration or grants trust. Choose versioned JSON documents over a database service for C1. npm metadata and exact git/file sources are delivery mechanisms (F1); marketplace-style catalogues supply organization (F2); an MCP Registry-compatible downstream feed is an optional discovery adapter (F3). A hosted global registry adds operating and moderation scope prohibited by the decided non-goal. Names, ratings, popularity, signatures and an “official” label are separate claims, never shorthand for safe code.

A hand-rolled tool host can use `distribution/catalogue` with a file reader, bounded fetch port and its own schema registry; it obtains inert entries and immutable resolution plans without a kernel, Engine, server or ledger. Pure decoding/canonicalization depends on `contracts`; optional collectors are injected. `distribution` retains U1's C1 implementation edge to `trust` for its installer subpath; pure catalogue import performs no trust-store or network side effects. This does not add a universal package manager.

### 3.2 Proposed schema and identities

These are TypeScript-flavoured schema contracts, not product code. Digests use U1's `sha256:<hex>` or registry `sha512:<hex>` form and `contracts` canonical JSON. The catalogue and plugin schema are owned here; existing definitions/profile/skill semantics are not forked.

```ts
type Target = { os: string; arch: string; libc?: string; nodeAbi?: string; runtime: ToolIdentity };
type AssetKind = 'package' | 'skill' | 'prompt' | 'profile' | 'definition' | 'plugin' | 'mcp';
type SourceIntent =
  | { type: 'npm'; registry: HTTPSOrigin; name: string; selector: string }
  | { type: 'git'; repository: HTTPSURL; ref: string; subdir?: RelativePath }
  | { type: 'archive'; url: HTTPSURL; expectedDigest: Digest }
  | { type: 'local'; path: LocalPath; expectedTree?: Digest }
  | { type: 'mcp-http'; origin: HTTPSOrigin; tlsServerName: string; issuer?: HTTPSURL; path: string }
  | { type: 'pypi' | 'oci' | 'mcpb'; coordinates: Json }; // inert until a supported source profile exists
interface Catalogue {
  schema: 'heniochos/catalogue@1'; id: Digest; // H(canonical document excluding id and detached signatures)
  publisher: { displayName: string; namespace: string; claimEvidence: Digest[] };
  sequence: number; issuedAt: Instant; expiresAt?: Instant;
  entries: CatalogueEntry[]; signatures?: DetachedSignatureRef[];
}
interface CatalogueEntry {
  name: string; kind: AssetKind; description: string; versionLabel?: string;
  source: SourceIntent; manifestDigest?: Digest; // unresolved listings are explicitly marked candidate
  compatibility: { contractsMajor: number; documentVersions: string[]; targets: TargetSelector[] };
  notices?: Digest; sourceEvidence: Digest[]; // no arbitrary HTML, environment values or commands
}
interface ArtifactIdentity {
  source: SourceRef; coordinates: Json; // exact version or full commit after resolution
  transportDigest?: Digest; treeDigest?: Digest; binaryDigest?: Digest;
  publication?: { at: Instant; evidence: Digest; basis: 'registry' | 'authenticated-release' | 'first-availability' };
  target?: Target; byteLength: number; metadataDigest: Digest;
}
interface ClosureManifest {
  schema: 'heniochos/artifact-closure@1'; digest: Digest;
  roots: Digest[]; artifacts: ArtifactIdentity[];
  edges: Array<{ from: Digest; to: Digest; role: 'runtime' | 'peer' | 'optional' | 'build' | 'native' | 'script' | 'data'; target?: Target }>;
  target: Target; selectedExtras: string[]; omittedAlternatives: Array<{ identity: Json; reason: string }>;
  installSteps: Array<{ argv: string[]; executable: Digest; inputs: Digest[]; outputs: Digest[]; profileRequest: Digest }>;
  resolver: ToolIdentity; lockDigest: Digest; rootIntentDigest: Digest;
  capabilitySummaryDigest: Digest; runtimeSbom: Digest; buildSbom: Digest;
  notices: Digest[]; sourceMaterials: Digest[]; provenance: Digest[];
}
readCatalogue(bytes, schemaPolicy): Result<Catalogue, DistributionIssue[]>; // pure, no source fetch
resolveIntent(intent, {target, sourcePolicy, bounds, signal}): Promise<ResolvedCandidate>;
// ResolvedCandidate = exact source closure + evidence refs + catalogue digest/entry locator, never an admission.
```

`id`/`digest` excludes only its own field and detached signatures; signatures bind the resulting canonical bytes. For a directory the safe tree manifest sorts normalized relative paths and includes type, executable bit, file length/digest and permitted internal link targets. Duplicate/case-fold-colliding paths, parent/absolute/drive paths, device files, external links, hardlink escapes and unsupported encodings reject. Tree digests include all files, including documentation, hidden files and bundled unclaimed payloads; `node_modules`, binaries and vendored archives are not silently excluded. Secret-bearing user directories cannot be snapshotted wholesale. A local snapshot records the selected root and file-set diff, excludes no discovered executable merely by suffix, and refuses credential-pattern material pending an explicit safe selection. Catalogue display text is inert and sanitized; compatibility is claimed until checked against the selected actual target.

Human `namespace/name` is source-qualified; two catalogues with the same display namespace never merge by name alone. Use a bounded ASCII lower-case canonical name grammar, reject controls/bidi/confusable reserved variants and prototype-property keys; retain exact original provenance in protected metadata. Reserve first-party namespace handles under the release-root policy, not by a self-written owner field. A public name check prevents confusion; it proves neither naming clearance nor source safety (L4 owns naming research). Catalogue signatures authenticate a catalogue publisher independently of the artifact's publisher/build provenance.

### 3.3 Source-type and provenance matrix

“Admitted” below means the proposed source profile may feed S6, **not** that any artifact has been admitted by this research. Every new third-party executable artifact requires authenticated age evidence; a git author/committer date, tag label, local file mtime, mirror copy time or catalogue issuance is insufficient. A locally built first-party output traces to the admitted source/build closure under L3; this is not a general development bypass. Pure data is identified/validated and treated as untrusted input, with no code admission or executable age waiver hidden in it.

| Source | Spec tier / exact resolution | Required closure and evidence | Refusal or limitation |
|---|---|---|---|
| npm | C0 first-party release delivery; C1 third-party resolver | permitted registry/name/exact version; registry integrity, safe tree and exact selected transitive/peer/optional closure; published time per artifact; signatures where offered; available provenance against expectations | no `npx @latest` or resolution at run start; missing peer is typed construction refusal; optional dependency is not optional verification when selected |
| git | C1 snapshot delivery | allowlisted HTTPS repository, full 40-hex commit, subdirectory and full tree; submodules/LFS/external build inputs individually pinned with source/bytes/age/provenance or refused; authenticated release/first-availability record | ref is resolved before review; disable hooks/filters/credential helpers and automatic recursive fetch; never invoke git package `prepare`; unknown age blocks new code admission |
| tarball/zip/raw binary | C1 for third-party, C0 signed first-party archive when target gate passes | explicit HTTPS source, mandatory digest/size, safe extraction, embedded/external closure, publisher/build evidence and authenticated publication time | reject unknown checksums, path escapes, expansion overruns, executables whose dependency/native closure cannot be enumerated; no floating bootstrap |
| local | C0 operator-supplied first-party packed inputs/data; C1 third-party snapshot | copy reviewed selected tree into owned staging, hash before/after and fail if source races; declared closure and authenticated origin/age; local build provenance names all inputs | no live symlink/PATH dependency or trust-by-directory; undated third-party code remains blocked, not age zero; explicit rebuild yields a new digest |
| remote MCP | C1 endpoint admission descriptor, no installed server code | configured id + exact origin/TLS server name/OAuth issuer; authenticated broker profile; requested path and negotiated revision recorded separately; list digest and mappings S6/K3 | no remote code digest/age/safety claim; origin/issuer change is a new subject; local launcher/client dependencies still obey closure/age gates; no remote probe authorized here |
| PyPI | C2 optional resolver, deferred until exact profile passes X3/X4 | exact selected wheels/sdists for Python/OS/ABI, each upload time/hash; interpreter and isolated environment; build-system/runtime/native dependency closure, provenance availability and absence policy | version release time cannot substitute for a later wheel's age; `pip`/`uvx` dynamic resolution at launch refused; no new Python channel merely for ACP listing |
| OCI | C2 optional resolver, deferred until target profile passes X3/X4 | immutable index digest + selected platform manifest/config/layer digests, base/native closure, provenance/age evidence and target inventory | tag alone is insufficient; image presence is not a sandbox or host-runtime admission; no Docker test performed |
| MCPB | C2 optional adapter, deferred pending format/installer audit | transport SHA-256 independently recomputed, complete nested runtime/native/script manifest, platform binding and authenticated age/provenance | Registry hash claim is not validation (F3); do not unpack or execute an unsupported bundle; possible future projection into the native bundle schema, not transparent acceptance |
| command / executable config | excluded at every tier as a source | none | shell source, dynamic JS config, install-time plugin hooks and unbounded remote resolver callbacks refuse before evaluation; separately admitted build commands belong to installer steps, never discovery |

Signatures, provenance, licence evidence, vulnerability information and malware evidence remain different `VerificationEvidence.kind` values. A missing provenance statement is `absent`; a failed verification is `fail`; a timeout is `unavailable`; aged evidence is `stale`. None becomes a pass because the package has a popular namespace. User extensions use operator policy; Heniochos's distributed closure uses L3's stricter distribution policy. PyPI/OCI/MCPB provenance formats are not declared interoperable until independently verified collectors exist; verified package signatures in another ecosystem cannot be relabelled npm registry signatures.

### 3.4 State, events, failure, resources and acceptance

```mermaid
stateDiagram-v2
  [*] --> Candidate: bounded inert catalogue parse
  Candidate --> Resolved: permitted source and exact closure
  Candidate --> Refused: unknown schema/source or name confusion
  Resolved --> Stale: source/policy/target changed before review
  Stale --> Candidate: explicit refresh
  Resolved --> Staging: principal operation in part B
  Refused --> [*]
```

Producers are catalogue maintainers, registry adapters and a principal's selected source; consumers are standalone loaders, S6 installer, bundle planner and reference public surfaces. `distribution.catalogue.read`, `.resolution.completed` and `.resolution.refused` carry source/candidate/catalogue/closure digests, target, evidence references, bounds and typed codes in the principal/system stream; discovery emits no run event and no `trust.admission.recorded`. Private source URLs, local paths or descriptions may be protected content; use references encrypted from first write rather than putting secrets into the audit record.

Proposed bounds: 2 MiB catalogue, 1,000 entries/page, depth 32, four concurrent metadata fetches, three redirects only within explicit destination policy, 30-second request timeout and a 120-second resolve deadline. These are defaults to test, not measured latency. Fetchers reject credentials in URLs, unapproved schemes/internal destinations and redirect credential forwarding. A source outage offers cached inert metadata marked stale or an explicit retry; it does not switch registries. Duplicate source/digest contradictions refuse. An unknown schema version yields `distribution/schema_unsupported`, with no approximate loader.

| Layer | Catalogue/resolver acceptance |
|---|---|
| engineered | AC-A1: finite JSON schema and exact source matrix, safe tree grammar, compatibility and evidence states; parse performs no I/O/evaluation. |
| fixture-verified | AC-A2: changed tags/ranges, duplicate names/digests, path/case/symlink/ZIP attacks, malicious configuration, secret-valued sources, source outage and unsupported formats all produce typed outcomes before code runs. |
| live-executed | AC-A3: resolve actual eligible npm/git/archive sources and independently compare every selected digest/age/closure; no live result supplied here. |
| public | AC-A4: publish inert examples, scope/age limitations and supported-source table with exact-version conformance evidence; listing carries no safety badge. |

Tier/round: C0 content/release identities only; C1 catalogue/resolver in round 2; foreign ecosystem adapters C2 or later when admitted. T2/T3/T7 **supports**; T8 **supports conditionally** on actual adapters; T10 **supports** a bounded local first version and **weakens** if every ecosystem is demanded at once.

## 4. Part U5-B — staged installer, updates and public controls

### 4.1 Responsibility, alternatives and standalone adoption

This part materializes a resolved closure and orchestrates S6's existing resolve→pin→verify→consent→admit flow; it does not implement another admission database, evaluator or runtime loader. Direct package-manager install, evaluating a foreign manifest, and automatic update are rejected because each can change executable inputs before review (F2/F6). An audited resolver may collect metadata, but installation into the final store is a bounded, script-disabled operation over the selected exact closure. The standalone caller supplies a `Trust` binding, content store, principal-action/receipt port, optional audit sink and sandboxed build executor; it needs no kernel, UI, global registry or Engine server. Reference CLI/web clients use the Engine methods in §4.3, never directly imported privileged installer methods.

### 4.2 Proposed data model and library seam

```ts
interface InstallPlan {
  schema: 'heniochos/install-plan@1'; id: Digest;
  closure: Digest; target: Target; catalogue?: Digest;
  action: 'install' | 'update' | 'restore-bytes' | 'remove';
  previous?: { closure: Digest; admission: AdmissionId };
  policyDigest: Digest; evidenceBundle: Digest; evidenceValidUntil: Instant;
  expectationsDigest?: Digest; capabilitySummary: Digest; diff: Digest;
  scope: AdmissionScope; publicationAges: Digest; // includes independent Q-47 exact-artifact reviews
  disk: { compressedMax: number; extractedMax: number; filesMax: number };
}
interface Distribution {
  stage(plan: InstallPlan, actor: AuthorizedPrincipalPort, signal): Promise<StagedClosure | DistributionIssue>;
  preview(staged: StagedClosure, actor: AuthorizedPrincipalPort): Promise<AdmissionProposal | DistributionIssue>;
  commit(proposal: AdmissionProposal, decision: PrincipalDecision, operation: OperationIdentity): Promise<OperationReceipt>;
  planUpdate(installed: QualifiedInstallation, intent: SourceIntent, actor): Promise<InstallPlan | DistributionIssue>;
  recover(operation: OperationIdentity, actor): Promise<OperationView | DistributionIssue>;
  planRemoval(installed: QualifiedInstallation, actor): Promise<RemovalPlan | DistributionIssue>;
}
interface InstallationBinding {
  installation: LocalId; store: StoreBinding; machine: MachineId; principal: PrincipalRef;
  closure: Digest; target: Target; admissions: AdmissionId[];
  state: 'staged' | 'usable' | 'superseded' | 'revoked' | 'quarantined' | 'missing';
  committedOperation: OperationId; installedTree: Digest;
}
```

Qualified installation IDs and receipts use L6's current store/tenant/principal checks. The binding is local and mutable through append-only status events; immutable closure and S6 admission content are not rewritten. `trust` still owns its record and transaction with `trust.admission.recorded`; distribution attaches only committed record references. The event/installation index becomes usable only after that transaction is visible. A crash between trust commit and the distribution projection is reconciled by operation identity, not a second admission. Publication metadata, expected policy and source roots are supplied from trusted policy; a package cannot select a weaker policy or fake its own evaluation result.

All selected artifacts receive the same S6 pure `evaluate(VerificationEvidence[], TrustPolicy)`. Evidence collection is networked and bounded; evaluation is offline and deterministic with explicit evaluation instant and collector versions (L3 §5.2). Apply the seven-day floor as at least 604800 seconds to each third-party selected runtime/build/dev/config/native/optional/peer artifact before executing it. Missing, future or conflicting publish time refuses. Q-47 permits only a recorded human-interactive review of the exact security-fix artifact, independent advisory naming the fix, release notes, integrity/signature evidence and unchanged provenance expectations. The waiver ends when the ordinary floor is reached; it never covers a new digest. A changed capability summary still requires fresh consent; a provenance downgrade is a separate human-interactive decision and cannot use the age exception to bypass unchanged expectations.

A build/install script is never silently enabled by package-manager configuration. If needed, show each exact executable, argv, input closure, sandbox profile request and output manifest in a separately admitted `sandboxed-exec` step; it gets no signing credentials, user environment, ambient PATH helper or write access to trust/store policy. The output tree and provenance are checked before the parent proposal is eligible. A new output/extra dependency invalidates the plan, not extends consent. Heniochos's own published packages remain free of lifecycle install hooks (U1 P9). Every executed hook/skill script still needs runtime effect authorization after admission; component hosts follow S6's `(artifactDigest, compiledProfileDigest)` trust domain, with grouping only by an explicit machine-scope record.

### 4.3 Public Engine controls and concrete examples

The following proposed methods join the single public Engine operation registry in X1/X3, with generated in-process/wire forms and stable refusal schemas. Each mutation requires a qualified authenticated principal, an operation id and a request digest. A run token, model/tool context, imported receipt, catalogue signature or self-reported `PrincipalSession` cannot invoke any principal mutation. Missing public support disables the corresponding UI/control; there is no private backend fallback.

```ts
// P = principal action; R = currently authorized read; no run-capability alias.
distribution.catalogues.list/get(query): CatalogueView;                         // R
 distribution.resolve({intent, target, operationId}): ControlOutcome<PlanRef>;  // P: bounded fetch/staging proposal
 distribution.install({plan, previewDigest, expectedGeneration, operationId}): ControlOutcome<InstallationRef>; // P
 distribution.update({installation, plan, previewDigest, expectedGeneration, operationId}): ControlOutcome<InstallationRef>; // P
 distribution.remove({removalPlan, previewDigest, operationId}): ControlOutcome<RemovalView>; // P
 distribution.installations.list/get(query): InstallationView;                 // R
 trust.admissions.list/get(query): AdmissionView;                              // R
 trust.revoke/quarantine({admission, expectedStatus, reason, operationId}): ControlOutcome<StatusView>; // P
 operations.get/list(query): AuthorizedOperationView;                          // R, current scope
```

`resolve` does not create an admission. `install`/`update` atomically bind the exact reviewed proposal to the S6 principal decision after current principal/session/tenant/store/machine/scope/policy/expiry checks. `expectedGeneration` is server-issued, not proof supplied by the caller. Third-party in-process admission is **machine-operator only** and names in-memory key exposure; tenant administration or a definition-scope receipt cannot substitute (S6 §3.9, REQ-SEC-339 resolves the narrower rule). User/definition/workspace admissions can cover allowed out-of-process members only. The current decision, not catalogue ownership, determines eligibility. Receiving an accepted operation receipt establishes durable acceptance; installation completion and successful future load remain separate facts.

Concrete public examples (proposed flows, not executable CLI syntax or measurements):

| Task | Public sequence and visible result |
|---|---|
| Adopt one ledger or sandbox part | Read signed release manifest → independently verify exact package/helper target and admitted closure → install with scripts disabled → import only that part's public entry point in a bare application → run its standalone conformance kit. No reference agent/server is required; the actual release gate is §7. |
| Add a data-only skill/profile | Resolve file/tree → show source/digest and data-only classification → save/select immutable digest through public document/asset operations → next run records digest. A skill body is untrusted input; any script/reference enters normal code/effect gates. |
| Install an extension interactively | `distribution.resolve` → public review containing all executables, closure/age/provenance and requested authority → `distribution.install` → receipt → committed installation/admission status. Deny is initial action; full bounded diff is accessible as plain text. |
| Update in headless CI | Read a preauthorized exact plan; emit U2 JSONL `receipt` and eventual typed `result`; unresolved consent yields definite refusal or pending external mediation, never stdin onboarding. Accepted receipt followed by lost completion produces exit 8/unknown, or 7/pending when actually observed nonterminal; EOF is incomplete. Reconcile same operation id. |
| Revoke a plugin during a run | `trust.revoke` with current principal and preview → historical receipt then current status/affected-run progress. No “all effects undone” result: in-flight external effects can remain unknown. |
| Recover after client loss | Keep only bounded content-free operation identity; reauthenticate, authorize `operations.get/list`, reconcile original request; not-found without server fencing is still uncertain. Never create a new operation id automatically. |

The public review discloses source, exact digest and target, member/executable set, dependency changes, age/exception, signature/provenance/feed/license statuses, requested placement/scope/authority, credential/keystore residuals and whether any section is incomplete. A digest/change to any reviewed consequence invalidates the preview. On authenticated-channel loss—even absent `auth_changed`—or scope/generation change, disable controls, close subscriptions, abort content requests, invalidate previews/presence and clear controlled plaintext/drafts/queued generations. Retain only permitted bounded content-free recovery identity, then separately authorize refreshed content and receipts (accepted FND-U3-012). This is clearing controlled application state, not a heap zeroization claim. Plain/rich/web/headless share the same consequences; a notification never submits consent.

### 4.4 Finite lifecycle, failure and recovery

```mermaid
stateDiagram-v2
  [*] --> Resolved
  Resolved --> Staging: principal asks for exact closure
  Staging --> Rejected: digest/age/source/script/evidence failure
  Staging --> Verified: all bytes and target closure complete
  Verified --> Review: S6 evaluate returns eligible proposal
  Review --> Rejected: declined/expired/changed binding
  Review --> Committing: current scoped principal decision
  Committing --> Unknown: response or process lost
  Unknown --> Committing: same-id authoritative reconciliation
  Committing --> Usable: trust commit and installation projection
  Usable --> UpdatePending: explicit new proposal
  UpdatePending --> Resolved: new immutable plan
  Usable --> Missing: files deleted
  Missing --> Staging: restore identical bytes under current checks
  Usable --> Revoked: current principal/policy/expiry
  Usable --> Quarantined: tamper or malware
  Usable --> Superseded: committed replacement, next runs select it
  Usable --> Removed: no live references and explicit removal plan
  Rejected --> [*]
  Superseded --> [*]
  Revoked --> [*]
  Quarantined --> [*]
  Removed --> [*]
```

A running plan remains immutable. A routine update does not rewrite loaded code or revoke its old run binding; the old artifact remains available for the fixed plan. New runs select the new admitted binding. Security revocation is different: future loads refuse; live in-process runs terminate at the next step boundary; out-of-process hosts stop through the sandbox kill path and unconfirmed effects remain `unknown`; malicious skill-body revocation ends the run because loaded context cannot be recalled. A non-yielding in-process callback may never reach that boundary: current mediated effects and new loads deny immediately, but timely termination requires an observed outer-host/watchdog stop where the deployment claims it. Shared in-process code has no per-plugin containment. Until termination/effect settlement is observed, unknown effects and accounting holds remain. No fallback to a new version, weaker placement or old grant is automatic. X1/X3 must reconcile `superseded` admission status with already-bound old plans: no new run may select the superseded default, but a routine update alone is not a revocation of existing plan authority. Resumption checks current revocation/policy and retained pinned code; failure holds/refuses instead of hot-swapping.

| Failure | Required behavior |
|---|---|
| Partial download, process crash or cancelled staging | isolated temporary state cannot become usable; retry only matching content chunks with rehash; cleanup is idempotent and does not erase audit facts |
| Capacity/expansion limit | refuse before filesystem exhaustion; preserve the previous installation; stage budgets are reserved, no silent cap increase |
| Missing/invalid signature where offered; wrong tree; changed source/builder | typed refusal/quarantine; absent required evidence is never success; provenance downgrade demands separate human-interactive review |
| Malware feed outage at new admission/update | S6 default fail-closed; explicit per-scope advisory policy records unavailable evidence. Project release policy remains L3 fail-closed. |
| Stale feed for already-admitted code | S6's default max age 24h: recorded/displayed stale, unattended may proceed unless `staleFeed:'refuse'`; a known hit still revokes. This does not relax catalogue/TUF expiry for new updates. |
| Proposal ages out or current policy/auth changes | re-collect/re-evaluate/review against fresh binding; old consent is not copied |
| Store loss/restore | restore exact bytes may reuse an otherwise active local admission only after current checks; restored foreign/old authority never becomes current; re-enrollment/new store identity follows L6 |
| Remove/uninstall while referenced | removal plan lists dependents, running bindings and retained audit/forensic bytes; block destructive removal or revoke/stop explicitly first; never delete shared bytes still referenced by another admitted closure |
| Rollback | explicit new plan selects exact retained artifact and passes current policy/feed/compatibility; S6 `trust/rollback` remains authoritative and this unit creates no lower-version exception; if the retained record is not eligible, the rollback refuses; revoked artifacts stay blocked |
| Library/CLI/client exception | bounded typed error, no raw SDK/command/env dump; transport ambiguity stays unknown and effects/holds survive |

Producers are explicit principal operations, evidence collectors and S6 decisions; consumers are K7/K3/K5 loaders, public surfaces and audit readers. Distribution events are `distribution.stage.started/completed/failed`, `.installation.bound`, `.update.proposed`, `.removal.completed` and `.operation.reconciled`; bodies contain operation/request/closure/target/status/evidence references and typed cause. Trust alone emits admission/status truth; K7 emits plan binding, S6 load verification. Audit references never carry bearer tokens or capture plaintext; private manifests/previews enter encrypted captured-content storage from first write under Q-48.

Proposed defaults are one active stage per installation, two concurrent artifact transfers, 512 MiB compressed/2 GiB extracted/100,000 files per closure, 10-minute total stage deadline, and explicit per-script CPU/wall/memory/egress quotas. Larger legitimate runtime closures require an explicitly reviewed plan and preflight free-space reservation. These are resource ceilings to measure, not performance promises. Persist only completely authenticated blobs in the reusable cache; incomplete blobs remain untrusted staging. Current revocation checks have bounded requests and fail closed when authority cannot be established; digest caches do not cache authority.

### 4.5 Acceptance and tier

| Layer | Installer/control acceptance |
|---|---|
| engineered | AC-B1: one S6 evaluator, versioned plan/receipt/status schemas, public Engine methods, exact source and complete closure; no privileged run path. |
| fixture-verified | AC-B2: every selected dependency/optional/native/script age and digest, Q-47 vs downgrade separation, empty-cache scripts disabled, reauth/receipt-loss/same-id-different-payload/tenant collision, interrupted staging and current revoke. AC-B3: update leaves an existing plan fixed; revoked host stops and unknown effects persist; missing artifacts restore without changed bytes or resurrected authority. |
| live-executed | AC-B4: actual signed target installed from empty cache, actual new extension admitted, explicit update/rollback/restore and revocation on each claimed supported platform; Mac/Linux sandbox enforcement and independent peers under §7. |
| public | AC-B5: distributable manifest, exact install/update/revoke/recovery examples, nonzero incomplete headless results and tested support matrix. Publish only after the operator separately authorizes publication. |

C0 round 1 uses operator-supplied exact records, script prohibition and verified released first-party/core targets; the interactive installer/full public trust flow is C1 round 2, not a new C0 service. T1/T2/T3/T5/T6/T7 **supports**; T9 **supports conditionally** on native-target evidence; T10 **weakens** through mandatory closure/receipt work, bounded by the smaller C0 path.

## 5. Part U5-C — composite plugins and migration envelopes

### 5.1 Responsibility, alternatives and standalone adoption

A plugin is an immutable manifest grouping typed members. It is not a new process trust class or an implicit shared address space. Reusing a single npm directory without a manifest hides non-package scripts/data; trusting one publisher signature for the whole plugin erases per-member placement; importing a foreign marketplace's execution semantics widens scope. Choose a data-only composition envelope with member records and an exact closure, delivered through the same supported sources (F1/F2/F6). An adopter can call `distribution/bundles` over local bytes and injected member schemas, then pass the resulting S6 proposals to its own trusted loader. It need not use the Heniochos kernel or hosted registry. Bundle validation is pure; installer/review capabilities remain injected.

### 5.2 Proposed schema and closure rules

```ts
interface PluginBundle {
  schema: 'heniochos/plugin-bundle@1'; id: Digest;
  name: string; version: SemVer; publisherClaim: string;
  bundleTree: Digest; closure: Digest; targets: TargetSelector[];
  members: Array<{
    key: string; kind: 'package' | 'mcp-stdio' | 'mcp-http' | 'skill' | 'prompt' | 'profile' | 'definition' | 'hook' | 'lsp';
    artifact: Digest; manifest: Digest; optional: boolean;
    requires: string[]; provides: string[]; // typed identifiers, no dynamic import/glob
    placementRequest?: Placement; authorityRequests: GrantRequest[];
  }>;
  selectedMembers: string[]; // exact selection contributes to derived activation manifest
  executableSurfaces: ExecutableSurface[]; compatibility: CompatibilityManifest;
  dataReferences: Array<{ from: Digest; to: Digest; kind: string }>;
  notices: Digest[]; sourceMaterials: Digest[];
}
interface BundleActivation {
  bundle: Digest; selection: Digest; closure: Digest;
  memberAdmissions: Array<{ member: string; admission: AdmissionId }>;
  dataMembers: Array<{ member: string; digest: Digest; loaderSchema: string }>;
  compositeAdmission?: AdmissionId; // S6 members[] links, not an authority token
  scope: LocalAdmissionBindingRef;
}
validateBundle(bytes, availableSchemas): Result<PluginBundle, BundleIssue[]>;
planBundle(bundle, selection, target, installed): Result<BundlePlan, BundleIssue[]>;
previewMigration(source: ForeignBundleSnapshot, profile: ImportProfile): MigrationReport;
```

Bundle id hashes its canonical manifest excluding its id/signatures; `bundleTree` hashes delivered files excluding only the separately stored manifest/signature envelope to avoid recursive self-hashing. The manifest records the exact excluded envelope paths; no other unclaimed file is omitted. Every member retains its own artifact/installed-tree/endpoint identity and kind-specific verification. The envelope's closure includes unclaimed executable payloads as well as declared members; an unclassified executable causes an incomplete-summary refusal. A member may reference another only through a typed edge that resolves to its exact digest; outside-package references must be in the closure and separately admitted. Cycles in dependency/activation order, duplicate keys, hidden downloads, dynamic discovery or incompatible contract/protocol majors refuse.

Selection is explicit: required members and their dependency closure are atomic. Optional members are absent until chosen; choosing one creates a new activation-manifest digest and consent summary. No silent partial plugin success. A failed selected member leaves the whole activation unusable, while previously installed independent packages remain unchanged. The capability summary is a complete union with member attribution and exact scripts/hooks/argv/native helper identities. A bundle cannot request more on a member's behalf than that member requested. Data-only members remain nonexecuting, content-addressed and untrusted; profiles/definitions resolve only installed/admitted code and cannot trigger installation.

Each code member gets its own S6 admission; a C2 composite `members[]` record binds the selection. Sharing publisher identity never merges process trust domains. Shared host grouping needs a separate machine-operator group record naming exact member digests and compiled profile. Revoking a composite cascades to records admitted through that composite; independently admitted copies/records are not silently revoked merely because their bytes were deduplicated. A revoked member makes every dependent bundle activation unusable; existing affected runs follow §4.4, retaining uncertain effects. The reverse dependency index is scoped and reconstructed from immutable manifests after restore; missing/inconsistent index refuses a completeness claim.

### 5.3 Migration and source/composite closure matrix

Migration reads foreign metadata as data, emits a report and creates a new Heniochos candidate. It never runs the foreign installer, copies trust receipts as authority, rewrites a running plan or claims format parity from similar filenames. Conversion tooling is separately admitted first-party code; a plugin cannot ship a migration callback that executes during discovery. Reports bind source digest, import-profile version, exact generated output digest, preserved fields, unsupported fields, dropped behavior and human review. Unknown critical fields refuse; optional unsupported presentation fields can be omitted only in the explicit report. Schema upcasters are versioned under U1; automatic lossful downgrade is prohibited.

| Source/composition | Preserved as inert content | Executable/closure handling | Outcome and tier |
|---|---|---|---|
| Pi npm/git package | complete skill trees/prompts and declared resource metadata | TS extensions are executable package members; dependencies/host peers are enumerated; wildcard discovery expanded to an exact file list; local live paths snapshotted | C1 individual data/package candidates; C2 composite import only with admitted importer; no event/API compatibility claim |
| Claude/Codex-style plugin catalogue | names, descriptions, immutable source provenance, declarative file references | hooks, commands, MCP/LSP launchers and binaries become typed executable members; command-valued sources refuse; foreign auth/permission policies are never translated into grants | C2 import-profile candidate; schema-by-schema audit needed before claiming either format supported; no closed implementation inspection |
| Agent Skills directory | `SKILL.md` plus all supporting files/tree digest | executable scripts and referenced helpers enter closure and sandbox effects; `allowed-tools` remains a request | C0 identified data; C1 script/member admission; missing executable provenance/age blocks execution |
| Heniochos definition/profile/prompt | exact document and source bytes plus canonical document identity where applicable | explicit references to installed admitted components; no executable tags, eval or install on load; binding secret names only | C0 plan/content identity; C1 documents/resolver; next-run selection only |
| stdio MCP member | exact descriptor and configured id | package/native runtime/helper closure + spawned binary digest; no ambient `npx` resolution; revision/auth/transport profile from accepted K3/H2/L6 | C1, fixture/live gates independent of catalogue |
| remote MCP member | endpoint descriptor and provenance of claim | no server-code closure invented; origin/TLS/issuer and tool-list mapping bound; client/launcher closure local | C1 with broker/current authority; endpoint change re-enters admission |
| run-authored code or learned definition | source/input/base-version and authoring-run provenance | code is a new built package candidate with admitted inputs; I1 evaluation is not admission; only a separate eligible principal decision can admit it; data-only changes are new immutable definitions | C2 candidate automation; never loaded into its authoring run or hot-reloaded; S6 §8 remains authoritative |
| hosting satellite / third-party harness | exact adapter/participant config and capability-record provenance | optional proprietary peer separately supplied and admitted by user; no bundling merely to make a plugin self-contained; participant-side extensions remain H3 fidelity observations | C1; no claim to admit opaque participant internals |
| optional Cordis/Koishi bridge | possible future manifest/capability projection | no automatic `!!js` evaluation, ambient registry install or in-process foreign plugin admission; process boundary/protocol and full peer closure require proof | C2+ candidate, not shipped in spec 1 by default; X3 may assess demand/fit, O1 records optional boundary |
| nested plugin / PyPI / OCI / MCPB | source/target claims as inert candidates | flatten selected dependency closure with cycle/size caps; no nested admission escape; source-specific profile must exist (§3.3) | C2+ only; unsupported selected member refuses whole activation |

The Cordis question is answered by a bounded **defer of an optional adapter**, not an unresolved C0 prerequisite. The accepted K7 data/code boundary alone is insufficient to promise a general foreign plugin adapter. Public compatibility names require a read source-format revision plus exact artifact fixtures; this unit does not claim foreign-format import implementations exist.

### 5.4 State, producers, failure, resources and acceptance

```mermaid
stateDiagram-v2
  [*] --> Parsed
  Parsed --> Refused: unknown member/edge/schema or unbounded closure
  Parsed --> Planned: exact selected member closure
  Planned --> Review: every member verified with complete summary
  Review --> Refused: member failed or review rejected
  Review --> Bound: composite and local binding committed
  Bound --> UpdatePending: any member/selection/definition change
  UpdatePending --> Planned: new digest and fresh review
  Bound --> Unusable: member or composite revoked
  Bound --> Removed: explicit dependency-aware removal
  Unusable --> Planned: reviewed replacement, never old trust import
```

Producers are authors/importers and principal selection; consumers are S6, the installer, K7/K5 and current public projections. `distribution.bundle.validated`, `.migration.proposed`, `.bundle.bound` and `.bundle.invalidated` contain source/output/selection/closure/member-digest refs, compatibility report and typed cause. S6 emits each member/composite admission event; no duplicated grant state. A failure before all required member records commit leaves no usable activation; the transaction's operation id makes retries idempotent. A material member/selection change is full S6 re-consent, even if the bundle version label is unchanged. A corrupted file is quarantined and cannot be repaired by changing the manifest in place.

Proposed limits: 128 selected direct members, dependency depth 32, 4,096 closure artifacts and the install byte/file caps; deterministic traversal refuses cycles/overflow. These limits bound verification/preview work and are not evidence of acceptable latency. A paid/custom remote build is outside this mechanism unless separately budgeted/admitted. Q-48 applies if imported private definitions contain captured content; no key/credential is embedded in a shared bundle.

| Layer | Composite/migration acceptance |
|---|---|
| engineered | AC-C1: one bundle/activation schema, explicit member selection and complete edge/surface manifests; pure importer report and standalone planner. |
| fixture-verified | AC-C2: omitted hook/helper/native peer, malicious relative path, hidden child bundle, changed optional selection, incompatible schema, foreign receipt, secret field, cyclic member graph and failed member all refuse without partial activation. Independent/shared admission and cascade-revocation cases remain distinguishable. |
| live-executed | AC-C3: exact plugin containing skill+hook+stdio server+definition runs in separate appropriate trust domains, explicit update leaves active plans fixed, and revocation preserves unknown-effect state; actual migration compared to authored expected report. |
| public | AC-C4: publish supported import-profile versions, loss/refusal examples, dependency and sandbox disclosures and exact target reports; no general foreign plugin compatibility claim. |

C2, build round 3 or later; C0/C1 individual data/package paths do not require composites. T2/T3/T5/T7 **supports**; T4 **supports with opaque hosting qualification**; T8 **weakens** seamless-compatibility claims; T10 **supports** deferring composite tooling from the small core.

## 6. Part U5-D — optional team catalogue, mirror and evidence sharing

### 6.1 Responsibility, alternatives and standalone adoption

No registry is required for v1. C2 optionally serves immutable catalogue snapshots and blobs from an operator-managed static repository or existing object service. This is a team deployment component, not a Heniochos-hosted public marketplace, search business, rating system or account service. Plain signed files are adequate for manual offline handoff but do not by themselves establish fresh update state. An optional TUF transport binding is selected for team update metadata (F5); it does not replace S6 or validate arbitrary upstream registries. U1 allows a `distribution-tuf` satellite only if an admitted third-party runtime dependency is needed; pure local manifest support stays a subpath.

A team with its own storage/authentication can adopt this mirror adapter and publication-manifest validator without the kernel or server composition. It supplies byte storage, an authenticated principal port, pinned repository trust roots and a TUF client binding. Project release signing remains L4's seam; team repository keys and admission-signing keys have separately named purposes. No repository or key is created by this note.

### 6.2 Proposed sharing schema and public seams

```ts
interface MirrorSnapshot {
  schema: 'heniochos/team-catalogue@1'; repositoryId: string; sequence: number;
  catalogue: Digest; closureManifests: Digest[]; targets: Array<{ path: RelativePath; digest: Digest; length: number }>;
  policyDigest: Digest; issuedAt: Instant; expiresAt: Instant;
}
interface SharedAdmissionEnvelope {
  schema: 'heniochos/shared-admission@1'; id: Digest;
  source: { deployment: DeploymentId; tenant: TenantId; machine: MachineId; store: StoreId; storeEpoch: number };
  signer: { principal: PrincipalRef; keyId: string; generation: number; purpose: 'admission-evidence' };
  originalAdmission: AdmissionId; originalScope: AdmissionScope;
  subject: Digest; closure: Digest; evidenceBundle: Digest; policyDigest: Digest;
  capabilitySummary: Digest; expectations: Digest; issuedAt: Instant; expiresAt: Instant;
  signature: DetachedSignatureRef;
}
interface LocalAdmissionBinding {
  evidenceEnvelope?: Digest; admission: AdmissionId;
  deployment: DeploymentId; tenant: TenantId; machine: MachineId; store: StoreId; storeEpoch: number;
  principal: PrincipalRef; policyDigest: Digest; decision: QualifiedEvent;
  scope: AdmissionScope; expiresAt?: Instant; authorizationGeneration: GenerationTuple;
}
verifyMirror(snapshot, rootBinding, cachedMetadata, bounds): Result<VerifiedTargets, DistributionIssue[]>;
importAdmissionEvidence(envelope, localContext): Result<UntrustedAdmissionCandidate, DistributionIssue[]>;
// Neither function admits code or produces a runtime grant.
// Public P operations, only after current scoped operator/principal checks:
distribution.sources.configure({plan, previewDigest, operationId}): ControlOutcome<SourceBindingRef>;
distribution.evidence.import({envelopeRef, operationId}): ControlOutcome<CandidateRef>;
distribution.mirror.plan({catalogue, closures, destination, operationId}): ControlOutcome<MirrorPlanRef>;
```

A foreign S6 id and signature preserve historical evidence; `LocalAdmissionBinding` is a separate local authorization link, not an alteration of S6's content-addressed record. Import verifies signer purpose, origin, evidence and expiry, labels every claim as foreign, then re-collects current evidence and re-evaluates under local source/extension policy. Only a current locally authorized principal decision can create the appropriate local S6 admission/binding; same names, same signer, identical digest or a shared tenant label do not auto-map principals, machine authority or stores. Trust roots cannot be learned from the same untrusted catalogue they authorize. Cross-store restoration/import retains source lineage and gets L6's new local store identity; old approval/session/generation proofs do not revive.

### 6.3 Repository profile, failure and security obligations

The proposed **Heniochos team repository profile** uses TUF 1.0.37 through a separately admitted implementation. Bootstrap pins an operator-verified initial root outside the repository; key rotation verifies each next root against both old and new thresholds and persists monotonically. Expired intermediate roots may establish continuity; check the final trusted root against the fixed update-start time. Rotation of timestamp/snapshot keys clears their old trusted metadata as specified before refresh; final expiry/freeze still refuses. Snapshot/target metadata must bind the exact catalogue and all closure manifests and target bytes; rollback, mixed snapshots or extraneous dependency edges reject. Those application edges are checked by Heniochos, not inferred from TUF. Expired/missing update metadata prevents new resolution/update; it never becomes a silent cache hit. (F5.)

The team-specific choices below are proposed policy, not claims that generic TUF provides them:

- Keep immutable repository snapshots and scoped highest-seen metadata versions outside workspace control. Restoring a cache cannot reset that checkpoint; loss/rollback of the checkpoint requires operator recovery before updates resume. Root replacement without continuity is an explicit local recovery decision, never a network fallback.
- A mirror is an explicit source binding in policy. Copy only previously resolved exact blobs, rehash at copy and delivery, and preserve original registry/publisher/provenance/age evidence separately from mirror identity. Repackaged bytes require a new artifact/provenance record. A mirror cannot manufacture an earlier release date or replace a missing upstream artifact by name. No fallback from a permitted mirror to another host without a reviewed source-binding change.
- Catalogue sequence and expiry are independently checked even without TUF. Reject a lower known sequence, same sequence/different bytes, target length/hash mismatch, unknown delegation or extra file/edge. Targets include every selected optional/native/build/helper artifact, not just top-level bundle archives.
- Missing root, unverifiable signature, expired metadata, unavailable current signer-revocation state or uncertain clock refuses new updates/imported admissions. Offline cached bytes may restore an already active **local** admission only after all current local authority/status/load checks. They do not prove that upstream has no newer release or that remote revocation is current. If a decision depends on current team authority that cannot be established, it refuses. S6's separate stale-malware-feed behavior for previously admitted artifacts remains §4.4.
- Separate read access from publication. Publication to a configured team service is an explicit scoped operator action with destination/byte manifest and operation receipt, never a model tool. A store may share public immutable blob bytes; private catalogue membership, manifests, status, evidence and lookup results stay tenant/store qualified. Private content copied or exported follows L6 disclosure/custody and Q-48 first-write encryption; signing metadata does not waive disclosure consent.
- Expire shared admission envelopes, preserve key purpose and generation, and re-check current local binding at load. Key compromise revokes the affected signer-purpose trust and requires policy/governance recovery; do not accept a replacement key merely because the source serves it. Withdrawal/takedown is discovery status; a separately authenticated security revocation is an admission event, and removal of a listing does not erase past evidence.

### 6.4 State, events, resources and acceptance

```mermaid
stateDiagram-v2
  [*] --> Unconfigured
  Unconfigured --> RootBound: local operator bootstrap
  RootBound --> Refreshing: explicit metadata check
  Refreshing --> Held: stale/rollback/signature/closure failure
  Refreshing --> SnapshotVerified: continuity and exact targets
  SnapshotVerified --> CandidateImported: inert catalogue/evidence
  CandidateImported --> LocalReview: re-evaluate current local policy
  LocalReview --> LocallyAdmitted: local scoped decision
  Held --> Refreshing: reviewed recovery
  RootBound --> Unconfigured: explicit source disable
  LocallyAdmitted --> Revoked: current trust/policy event
```

Repository maintainers produce snapshots; an operator binds roots; mirror clients produce verification/evidence candidates; S6 and local principals produce admissions. Loaders consume local bindings only. `distribution.source.bound/disabled`, `.mirror.verified/refused`, `.evidence.imported` and `.root.changed` carry source/root/policy/envelope/snapshot refs and typed outcomes, never private keys. A crash during refresh retains the last verified snapshot and monotonic checkpoints; newly staged metadata is not usable until verified. A source outage cannot widen allowed hosts. Revocation affects runtimes through S6, not by deleting shared blobs behind running processes.

Proposed bounds: 1 MiB per metadata file, 64 sequential root updates per attempt, 128 delegation visits, 10,000 targets per snapshot, four fetches concurrently and 120 seconds/refresh; oversize repositories use explicitly reviewed paged snapshots, not unbounded traversal. Retain at least current and previous verified metadata plus high-water marks for the supported lifetime; audit/closure references outlive cache eviction. Time/storage costs are unmeasured. No TUF SDK or hosting dependency is selected, downloaded or licensed by implication.

| Layer | Team-sharing acceptance |
|---|---|
| engineered | AC-D1: separate catalogue, root, release, foreign evidence and local admission schemas; source/profile APIs and purpose-bound keys. |
| fixture-verified | AC-D2: rollback/freeze/mix-and-match/extra dependency, invalid or skipped root rotation, expired offline cache, compromised signer, mirror byte substitution, copied foreign receipt and two-tenant/store collision all refuse appropriately; no root/bootstrap or authority inferred from imported bytes. |
| live-executed | AC-D3: actual independently deployed team mirror/client rotation/recovery and scoped import with independently verified bytes; optional TUF binding meets its declared profile, including interrupted persistence. |
| public | AC-D4: publish interoperability profile, supported key/recovery/expiry/offline behavior and limitations; no claim that repository metadata certifies code safety or arbitrary registry validity. |

C2, round 3+; no registry service in C0/C1. T1/T2/T5/T7 **supports**; T8 **supports conditionally** on interoperable imports; T10 **supports** a static optional deployment and **weakens** if treated as a mandatory service.

## 7. Exact release, public examples and finite acceptance cells

### 7.1 Release closure and package surface

Preserve U1 independent semver, public stable entry points, `contracts` peer-major unification, no core dependency on compositions, optional vendor SDK peers in satellites and an exact tested `sdk` train. `distribution/catalogue`, `/installer`, `/bundles` and `/mirror` are proposed subpath boundaries inside the U1 package, not four mandatory packages. A separate TUF satellite exists only if it isolates an actual admitted dependency. Package schema/record majors and wire revisions remain independent of npm package versions. Document migration preserves one-year retirement and typed unsupported-version refusals; public API removal follows the accepted dated policy. No new namespace has been reserved.

Every released target must carry L3's signed `heniochos/release-manifest@1`: source commit, builder/provenance, policy/evidence bundle; name/version/OS/arch/libc/runtime/ABI; transport size/digest and installed-tree digest; runtime and build SBOMs; notices/licence/source-material references; helper/protocol identities. The output inventory covers JS, types, generated schemas, browser assets/workers/WASM, native libraries/binaries, bundled runtime/base layers, copied source, optional dependencies, exact provided peers and transitive runtime/build/dev/config closure. A per-target import/launch map accounts for conditional exports, dynamic imports, browser chunks/workers, FFI/native loads and every executable entry point; an unenumerable import path or first-use download blocks that target. An SBOM generated only from package.json is insufficient. An omitted target alternative is explicit; every **shipped** supported alternative is separately verified, not excused because this Mac did not select it. Peer compatibility ranges remain documentation; exact tested peer versions/closures are release evidence. Missing optional peers produce the accepted typed constructor refusal and do not trigger a downloader.

L4 supplies the governance/trusted release-identity profile; until its proposal is accepted, U5 promises no particular signing workflow, key ownership or license choice. First-party classification requires validated current release trust plus exact signed membership; package scope/name or a manifest shipped beside substituted bytes is insufficient. Project redistribution licences/notices and user-extension licence policy stay distinct. A signature does not discharge notice obligations, provenance expectation checks, vulnerability/malware checks or sandboxing. No release artifact exists yet and no public release quality is claimed.

### 7.2 Finite manifest for X4 execution

Each cell names a concrete input/output oracle and original readout gate. X4 must populate actual exact versions, target inventory, bounds and independent actor/peer identities before executing; no provider, install, browser stress or publication is authorized by this table. Live cells use the exact signed/distributed artifact and an empty isolated cache/config/home, no personal subscription credentials. N≥5 applies to performance/repeated-drop measurements; functional negative fixtures enumerate cases, not arbitrary statistical counts. No paid leg runs without a separately approved finite budget.

| Cell | Actual required evidence / oracle | Layer and gate; disposition now |
|---|---|---|
| DIST-CORE | Core npm JS/types/export map + signed helper per supported C0 Mac/Linux target; full runtime/build/native/optional closure and notices; script-free empty-cache installation; helper digest before launch; bare ledger/sandbox/model/eval adoption with no kernel; one rejected missing/wrong target | fixture→live, C0 round 1 before core claims; **unrun**, OBS-U5-001 |
| DIST-SOURCE | npm, exact git and archive fixtures: every selected artifact older than 604800 seconds or exact valid Q-47 review; missing timestamp/signature/provenance-required data; changed builder/downgrade; duplicate different bytes; malicious script/prepare/optional peer/native helper and expansion/path attack; same evaluator same verdict | fixture→live, C1 before installer claim; **unrun**, OBS-U5-001 |
| DIST-RECOVERY | Crash before/after trust commit/index/receipt; same-id different body, lost response/not-found without fence, removed store, restored old key, revoke between review and commit, update while old plan runs, non-yielding in-process callback, observed host kill and unknown effect/accounting hold | fixture→live, C0 invariants/C1 installer; **unrun**, OBS-U5-001 + OBS-L6-001 |
| DIST-HEADLESS | Released plain/headless CLI stdout remains valid U2 JSONL; accepted receipt distinguished from completion; EOF/partial line/EPIPE/signal, pending approval and lost operation all non-success; no stdin onboarding, plaintext only after explicit authorized export | fixture→live, C0 CLI gate; **unrun**; supports inherited FND-U2-002, X4 control family |
| DIST-HOST | Published `contracts/compose` messages + `compose/host` entry point, component-host revision/cancel/resource-limit refusal, generic `tools-mcp-serve` optional adapter and injected vendor SDK peers; exact import/export graph and same domain/no accidental cross-package host | fixture→live, C1 round 2; **unrun**; inherited FND-K3-024 and X4 benchmarks remain independent |
| DIST-ACP | Exact `agent.json`/version/package or archive, license URL, required icon, target availability/digest; real broker-backed terminal authentication including replacement args/env; independent v1 peer and available pinned v2 peer; permission/cancel/replay/error, restart/logout/current session tests | live, **original OBS-U2-003 C1 round 2 before Registry listing**; remains open |
| DIST-AUTH | Two tenants/stores with colliding public installation/admission/catalogue/receipt ids; run token denied every principal namespace; rotated/restored credentials, issuer/origin change, current revoke and immutable scoped receipt lookup on actual store/native/browser/ACP/MCP paths | fixture→live, **original OBS-L6-001 C0 local/C1 team-public gates**; remains open |
| DIST-WEB | Exact static web JS/CSS/font/worker/renderer and server closure, no dev server/source-TS runner; actual supported browser profiles; authenticated loss with no eviction clears controlled drafts/plaintext and rejects late chunks; structured hosted-rule evidence/caveat codes and per-metric consequences survive projection/round trip | fixture→live, original U3/X4 browser/auth/renderer gates; **unrun**; FND-U3-006/009/012/013 retained |
| DIST-RECONNECT | Released client/server assets under cookie/Origin bindings, N≥5 forced drops on each Chromium/Firefox/WebKit engine; deduplicated committed-event application, no missing events, fresh cursors/current authority | **original OBS-U4-002 first C1 browser fixture**, open; wire redelivery is not a new exactly-once transport claim |
| DIST-PERF | Exact package/closure sizes as independent variables; original tool intake10/50/200 and QuickJS Node cells, Linux native Postgres WS/SSE1/10/100 subscriber cells with N≥5 and recorded environment | original OBS-K3-003/004/OBS-U4-001 readouts/blocks unchanged, **unrun**; packaging does not establish runtime overhead |
| DIST-COMPOSITE | Complete mixed skill/hook/MCP/definition bundle; optional selection diff; two independently admitted members; cascade versus independent record revocation; same byte store and separate host domains; foreign importer loss/refusal report | fixture→live, C2 before bundle/import claims; **unrun**, OBS-U5-002 |
| DIST-TEAM | Two independent mirror/client deployments; root bootstrap/rotation/expiry, rollback/freeze/mix-match/extra dependency/cache restore; signature-purpose confusion, foreign receipt and cross-tenant import; no network authority fallback | fixture→live, C2 before team mirror/admission-sharing claims; **unrun**, OBS-U5-003 |
| DIST-FOREIGN | For each future PyPI/OCI/MCPB profile: exact runtime/platform artifacts and late uploads, all native/build closure, empty-cache install, admitted converter/client, independent provenance verification and no first-use fetch | fixture→live, C2+ before that profile is advertised; **unrun**, OBS-U5-002 |
| DIST-PUBLIC | Regenerate examples from exact train; public import-only standalone examples and accessible install/update/revoke/recover tasks; signed manifest/notices/source fulfilment, exact registry policy re-read; independently validate package/URL availability only under authorized release work | public, after relevant live gates; publishing and Registry submission require separate operator instruction |

ACP output uses H2/L6's accepted v1 default; explicit draft-v2 alpha.9 profile remains gated and revision-specific methods include v1 `authenticate`, v2 `auth/login` and `auth/logout` when `authMethods` is nonempty. Never infer protocol revision from SDK/package major. The registry source schema's package field can be optional-version and checksum optional, but Heniochos's released distribution requires exact versions/digests. Current documented terminal auth replaces argv/env; the setup launcher must preserve its reviewed sandbox/config/environment envelope explicitly, authenticate the local principal through public broker/pairing and return to standard ACP mode. No no-op method, compulsory new subscription or fake login is introduced to satisfy a listing rule. Auth-free local launch remains separately documented and carries no Registry eligibility claim.

Registry index auto-updates cannot retarget an installed immutable closure. If a foreign editor's installer cannot preserve the reviewed dependency/helper envelope, that launch path is **not yet admitted** even if Registry CI accepts the metadata. Prefer the exact npm artifact where its real empty-cache installer passes; otherwise use a target archive only after U2 §8's inherited packaging/helper gate is implemented and verified. Do not claim that pinning the top-level npm version pins every transitive range or native optional artifact. Each claimed editor launch needs its actual installer behavior checked, independently of transport conformance. Re-read current Registry rules immediately before separately authorized publication; preview presence is no verification.

### 7.3 Per-part thesis and scope accounting

These are design effects, not live validation of the theses. No thesis is refuted by a distribution document.

| Part | Supports | Weakens / qualification |
|---|---|---|
| U5-A catalogue | T1 identified evidence refs; T2 inert resolution; T3 exact factors; T4 identified hosted adapter candidates; T5 explicit profile/version debt; T6 bounded checks; T7 standalone resolver; T8 source adapters; T9 TS data contracts; T10 no service requirement | T8 remains conditional on actual external formats; T10 grows if optional ecosystems become mandatory |
| U5-B installer | T1 committed receipts; T2 current admission/effect boundary; T3 fixed running plans; T4 exact participant/peer envelope; T5 freshness/expiry; T6 fail-closed artifact checks; T7 injected standalone ports; T8 repeatable installs; T9 portable core/explicit native targets | T9 requires actual helper evidence; T10 mandatory recovery and closure cost; no installer benchmark |
| U5-C bundle | T1 attributed member events; T2 per-member trust; T3 selected closure identity; T4 opaque hosting qualification; T5 migration loss/debt; T6 complete manifests; T7 standalone planner; T9 data-first schema; T10 deferred composites | T8 seamless foreign-plugin compatibility is weakened; no new importer fidelity assumed |
| U5-D team | T1 preserved evidence lineage; T2 local authority despite sharing; T3 immutable target snapshots; T4 identified shared hosting inputs; T5 root/expiry debt; T6 update checks; T7 optional adapter; T8 shared ecosystem metadata; T9 TS-facing injected verifier; T10 optional service | T8/T9 conditional on admitted implementations; T10 mandatory team operation would enlarge core |

OL-004 is discharged as a single open-source repository/ecosystem with public independently adoptable parts, one distribution contract and optional compositions, not one runtime monolith or one hosted registry. OL-128 asset/non-goal requirements remain intact: prompts, profiles, skills and definitions are content-addressed; media stays by reference; accessible public examples carry receipt/authority distinctions; no voice/channel/public-registry product is added.

## 8. Routed findings, observations and accepted questions

### 8.1 Every incoming finding

Each superseding CSV row retains the original `claim_or_contract` verbatim and all prior rationale/landing/evidence prefixes. “Accept” below is a proposed design disposition for coordinator review, not self-acceptance. Historical accepted owners are preserved as history, not assigned fresh work.

| Finding | U5 resolution | Proposed disposition / remaining owner |
|---|---|---|
| FND-P12-018 | §1 public-registry non-goal; §§3/5 immutable assets; §4.3 accessible/headless flows; §7 public examples/media refs | defer: X1 schemas and X4 actual surfaces remain |
| FND-K3-024 | §§5.3/7.1/7.2 retain `contracts/compose`, `compose/host`, versioned protocol and `tools-mcp-serve` satellite; no capability/purpose schema regression | defer: X1/X3 contracts, X4 component-host/intake/isolate execution |
| FND-S6-006 | F3 current pinned primary read; §3.3 source matrix and no namespace-to-admission shortcut | defer: X5 ongoing Registry schema refresh; exact artifact evidence X4 |
| FND-S6-009 | F5 and §6 optional C2 TUF team mirror; §4 protects local staged/update state; roots/cache/extra edges explicit | accept scoped design: S6 accepted and U5 question answered; new execution gate OBS-U5-003 stays open |
| FND-S6-011 | F2 and §3 exact data catalogue, source/name checks, no executable fetch; §4 explicit update | accept scoped design: S6 accepted and U5 catalogue answer complete; no runtime certification |
| FND-U2-002 | §4.3 concrete headless receipt/unknown/nonterminal example and §7 DIST-HEADLESS | defer: X1/X3 public receipts, X4 crash/loss/exact CLI execution |
| FND-U2-006 | §7 DIST-ACP preserves negotiated v1/v2 lifecycle, durable approval and actual auth; installer does not implement a second protocol | defer: X1/X3 protocol convergence, X4 independent peers |
| FND-U2-007 | F4 current Registry rules; §7 exact release closure and auth/installer/independent-peer gates | defer: X1/X3 identity/launch contract, X4 evidence; listing separately authorized |
| FND-L7-009 | §7 finite manifests; §8.2 all six inherited questions/evidence/readouts/blocks/history unchanged and open | defer: X4 execution/scheduling; X1/X3 convergence; X5 refresh; parallel L4 contribution preserved |
| FND-H2-010 | F4, §§4.3/7 exact release validation, honest auth and independent conformance | defer: X1/X3 vocabulary/launch, X4 execution, O1 synthesis |
| FND-L6-005 | §7 revision-specific methods, real broker pairing, exact release/current-authority checks | defer: X1/X3 methods and profile, X4 peers |
| FND-U3-006 | §7 DIST-WEB inventories exact static frontend/runtime/renderer/import closure; React architecture is no version/performance admission | defer: X1/X3 selected closure, X4 browser/renderer evidence |
| FND-U3-009 | §§7/8.2 maintain actual browser/accessibility/auth/performance/paid gates; exact examples remain proposed | defer: X4 finite execution; X1/X3 public contracts |

Accepted U3 qualification FND-U3-011 limits the evidence layer; FND-U3-012 explicitly governs authenticated-channel-loss clearing in §4.3/DIST-WEB; FND-U3-013 preserves structured governance rule evidence, caveat codes and per-metric consequences in the released public examples/projections (DIST-WEB). These qualify U5's packaged surfaces without assigning work back to U3.

### 8.2 Every inherited observation stays open

The complete original rows are preserved in `U5_artifacts/incoming-observation-obligations.csv`. Proposed superseding rows leave `question`, `earliest_readout`, `required_evidence` and `blocks` byte-for-byte unchanged, retain all prior landing history and append this scoped contribution. U5's completed design role moves to history; X4 owns actual exact-artifact execution/scheduling with X1/X3 contract convergence. Re-owning satisfies nothing.

| Observation | Original gate retained | U5 contribution / unresolved evidence |
|---|---|---|
| OBS-K3-003 | C1 isolate implementation; REQ-KRN-442 defaults/C2 backend decision | §7 DIST-PERF names exact package/closure as fixture input; Node QuickJS/V8 comparison and N≥5 startup/roundtrip/CPU/memory remain unrun |
| OBS-K3-004 | build round 1; AC-K3-5/T10 budget | same DIST-PERF input closure; 10/50/200-tool intake/surface compilation N≥5 remains unrun |
| OBS-U4-001 | first C1 Linux native Postgres benchmark; REQ-DX-237 | §7 released client/server manifest and original WS/SSE1/10/100 cells; no latency/fan-out claim |
| OBS-U4-002 | first C1 browser fixture; REQ-DX-222 | §7 DIST-RECONNECT exact bundles/current authority; forced drops each browser remain unrun; repeated wire events must be deduplicated at committed application |
| OBS-U2-003 | C1 round 2 before Registry listing | F4 current source screen and DIST-ACP exact manifest/auth/launch plan only; independent v1/available pinned v2 peers, auth and actual artifact launch unrun; publication separately authorized |
| OBS-L6-001 | C0 before local identity/restore; C1 before team/public auth | DIST-AUTH/RECOVERY require scoped installs/imports/receipts and restored old authority denial; actual SQLite/Postgres/browser/native/ACP/MCP paths and independent peers unrun |

No browser, assistive, latency, hosted paid, identity, receipt or source-installer observation inherited indirectly through these findings is satisfied. Original accepted notes' remaining gates retain their original statuses even when their ids are not directly routed to U5.

### 8.3 Seven accepted-question groups

| Origin / question | Answer and boundary |
|---|---|
| P2 open question6: Cordis/Koishi adapter | §5.3: optional C2+ candidate; no default spec-1 adapter; typed process-boundary and complete source/import audit required. X3 future feasibility, O1 records optionality; no operator decision now. |
| S6 open question2: sources/catalogue/team TUF/composites/shared records/non-npm | §§3–6 give complete schemas/source matrix/closed lifecycle; team TUF C2 optional; foreign receipts inert; PyPI/OCI/MCPB profiles deferred with explicit evidence gates. |
| H2 open question3: exact-artifact peers/current Registry | F4/§7 DIST-ACP and OBS-U2-003 remain X4 execution with X5 release-time refresh; no paid authorization inferred. |
| U2 open question8: honest auth/manifest/independent peers | §7 uses real broker-backed terminal pairing as accepted candidate, exact argv/env and distribution gate; no invented/no-op method or auth-free eligibility claim. X1/X3 final registry/method schemas, X4 actual peers. |
| U3 open question4: exact distributions/examples | §4.3 public-only examples and §7 exact frontend/headless/reconnect/projection matrices; actual browser/accessibility/renderer tests remain X4. |
| L6 open question4: optional OAuth AS and modern/legacy peers | U5 selects no AS implementation. §7 preserves accepted broker/client/resource-server distinctions and methods; X3 selects admitted binding, X4 validates exact artifact/peer behavior. |
| L7 open question4: later finite execution manifests | §7 supplies bounded DIST cells with original readouts; §8.2 all inherited evidence stays open. Broader B6/long-context/multi-day plans remain X4 scope; this unit claims no scheduling/funding. |

## Question coverage

| # | Unit question or required deliverable | Answered in | Status |
|---|---|---|---|
| 1 | How are parts/plugins/skills/harness definitions distributed? | §§1/3–7: npm parts, identified data, exact git/archive/local sources, C2 composite schema and optional team mirror | answered as design; actual installer/release gates explicitly unrun |
| 2 | Is a registry needed in v1? | §§1/6: no hosted public registry; existing hosts/static files, optional team catalogue/mirror C2 | answered within decided non-goal |
| D1 | Distribution model and tiering | per-part boundaries/interfaces/standalone examples/events/state/failure/resources/acceptance/tier; §7 package/release matrix | answered |
| A1 | Consistent with S6 trust | §§3.3/4/5.2/6.2: same evaluator and evidence; no portable authority; exact admission/scope/age/updates/revocation | answered as design; current authority/stop evidence remains gated |
| R1 | Every routed finding, obligation and accepted-question group | §§8.1/8.2/8.3 and exact CSV/artifact rows | answered: 13 findings, 6 still-open obligations, 7 groups |
| OL-004 | One repository/ecosystem with independently adoptable parts | §7.3 plus every standalone seam | answered; no monolith or registry service required |

## What I did not examine

- No real package installation, dependency closure download, registry publication, account/name reservation, system software, Docker, provider or hosted service probe; **observation obligations OBS-U5-001/002/003 and inherited rows**, execution X4 under later finite authorization.
- No full newer-tree MCP/ACP Registry implementation audit; only current named documentation/schema files were fetched/read. No actual Registry API availability or validation workflow was run; **deferred to X5 refresh and X4 released-distribution validation**. No claim that every newer commit is harmless.
- No general Codex/Claude foreign importer or Cordis bridge implementation/format-completeness proof; catalogue precedent is current Claude docs-only and pi/OpenClaw pinned documentation. **Deferred to X3 optional adapter selection, X4 exact fixtures, OBS-U5-002**. Closed-source internals were not read.
- No chosen PyPI/OCI/MCPB/TUF client dependency or archive/peer/runtime execution; **deferred to X3 admission and X4 OBS-U5-002/003**. Runtime safety is not inferred from their metadata.
- No new licence conclusion, trademark clearance, project signing key or governance ratification; **L4 active draft owns research, O1/X3 converge accepted policy**. U5 consumes L3's already accepted manifest contract only.
- No browser/assistive/person-presence/renderer/latency, source installer performance or non-yielding host-stop measurement; **X4 original gates stay open**; design resource bounds are hypotheses.
- No product code, decomposition or implementation. **Out of scope by repository pre-spec status**; pseudo-signatures specify public seams only.

## Open questions

1. **X1/X3:** converge distribution/trust public Engine operations, scoped local binding, durable receipt listing/fencing/horizon and exact schema placement with the accepted one-evaluator contract; no reference surface may ship a private fallback. Resolve routine supersession versus existing immutable run/resume bindings without allowing revoked code or inventing an S6 rollback exception.
2. **X3/O1:** integrate the final accepted L4 signing/trusted identity/rotation/revocation policy and L3 release manifest, including first-party builds versus third-party artifact age, and keep project licence policy separate from user extensions. L4's current draft is not adopted here.
3. **X4 with X5:** populate exact artifacts/targets/current Registry revisions/independent peers and execute §7 at original gates under authorized finite resource plans; publish only on a separate operator instruction. STOP-PAID remains active.
4. **X3/X4:** admit optional TUF and PyPI/OCI/MCPB/importer profiles only after their source/closure/provenance/installer/rollback fixtures pass; leave unsupported formats inert. Cordis/Koishi remains a future C2+ candidate, not a mandatory build dependency.

No new operator decision is required to complete this bounded unit; the hosted public registry decision is already in force. These are downstream convergence/execution questions, not permission to run or publish now.

## Spec requirements emitted

All are proposed requirements for synthesis, within the allocated range. “Fixture-verified” names the required acceptance layer, not evidence produced in this unit.

- REQ-DX-500 — Distribute public parts as U1 independently versioned ESM/type packages and exact tested trains with kernel-free adoption examples. · public · C0/C1 · F1/F6
- REQ-DX-501 — Keep a Heniochos-hosted public registry outside spec 1 and make a team catalogue/mirror optional at C2. · engineered · C0/C2 · F5/F6
- REQ-DX-502 — Parse versioned bounded catalogues as inert data without fetching, importing, evaluating configuration or executing commands. · fixture-verified · C1 · F2/F6
- REQ-DX-503 — Qualify names by source and reject reserved/confusable/unsafe names without treating names or namespace authentication as code safety. · fixture-verified · C1 · F2/F3
- REQ-DX-504 — Resolve every mutable coordinate to exact source/artifact/target/closure identities before consent and forbid resolution at run launch. · fixture-verified · C1 · F3/F6
- REQ-DX-505 — Hash delivered bytes, safe installed trees and selected executable dependency closures separately, preserving complete edge and target inventories. · fixture-verified · C0/C1 · F6
- REQ-DX-506 — Refuse unsupported source types, executable fetch/configuration, unapproved source substitution and remote fallback. · fixture-verified · C1 · F2/F3/F6
- REQ-DX-507 — Bound fetch/parse/extraction and reject path/link/case/device/expansion hazards before bytes become usable. · fixture-verified · C1 · F6
- REQ-DX-508 — Identify prompts/skills/profiles/definitions by immutable content and keep data-only loading separate from script/code admission and runtime effects. · fixture-verified · C0/C1 · F6
- REQ-DX-509 — Collect supply-chain evidence separately from the single S6 pure evaluator and apply distinct distribution versus extension policies. · fixture-verified · C1 · F6
- REQ-DX-510 — Apply seven full days of authenticated release age to each selected third-party artifact including build/config/native/optional/peer closure, rejecting unknown or contradictory dates. · fixture-verified · C0/C1 · F6
- REQ-DX-511 — Limit Q-47 exceptions to exact reviewed security-fix artifacts with independent advisory, release notes, integrity/signature checks and unchanged provenance expectations. · fixture-verified · C0/C1 · F6
- REQ-DX-512 — Require separate human-interactive provenance-downgrade review and fresh capability consent regardless of an age exception. · fixture-verified · C1 · F6
- REQ-DX-513 — Disable lifecycle scripts and admit any necessary build/install command separately with exact inputs/outputs and sandboxed finite authority. · fixture-verified · C0/C1 · F2/F6
- REQ-DX-514 — Give every selected script/hook/helper/native/peer/member an explicit closure and placement while granting no effect authority through admission. · fixture-verified · C1/C2 · F6
- REQ-DX-515 — Keep staging and immutable verified storage separate and expose an installation only after the S6 decision and local projection are durably reconciled. · fixture-verified · C1 · F6/F7
- REQ-DX-516 — Expose install/update/remove/trust controls solely through typed public Engine methods with principal scope, immutable preview/request binding, operation identity and separate committed receipt/outcome. · fixture-verified · C1 · F7/F8
- REQ-DX-517 — Reauthorize installation, receipt, content and trust actions under current principal/tenant/store/machine/policy/expiry generations and deny ordinary run tokens in every principal namespace. · fixture-verified · C0/C1 · F7
- REQ-DX-518 — Clear controlled plaintext/drafts/queued generations and invalidate consequential controls on authenticated-channel loss or scope/auth change before reauthorized recovery. · fixture-verified · C1 · F7/F8
- REQ-DX-519 — Preserve uncertain operation identity and reconcile the same request without auto-resend/new-id retry or treating an unfenced not-found as proof of absence. · fixture-verified · C1 · F7/F8
- REQ-DX-520 — Present exact executable/closure/source/age/provenance/placement/requested-authority consequences in accessible complete review, with missing evidence and unknown outcomes explicit. · public · C1 · F6/F7
- REQ-DX-521 — Keep updates explicit and future-run only, preserve old running plan identities and pinned artifacts, and refuse revoked code rather than substituting another version. · fixture-verified · C0/C1 · F6
- REQ-DX-522 — Deny current mediated use after revocation, observe required host termination, and preserve unknown effects/accounting holds without claiming per-plugin in-process containment. · live-executed · C1 · F6/F8
- REQ-DX-523 — Restore only exact verified bytes under current local authority and refuse stale restored trust, missing current evidence or an ineligible rollback. · fixture-verified · C1 · F6/F7
- REQ-DX-524 — Preserve S6's distinct new-admission feed outage and already-admitted stale-feed rules without using them to relax update-metadata expiry or project release policy. · fixture-verified · C1 · F6
- REQ-DX-525 — Represent plugins as immutable typed member/edge/selection manifests with complete surfaces, per-member admissions and explicit dependency-aware activation. · fixture-verified · C2 · F1/F6
- REQ-DX-526 — Require new selection/closure identity and re-consent on any composite member or member-set change, with no silent partial activation. · fixture-verified · C2 · F6
- REQ-DX-527 — Keep bundle members in separate S6 trust domains unless a machine operator explicitly groups exact members and profiles. · fixture-verified · C2 · F6/F7
- REQ-DX-528 — Cascade composite revocation through dependent bindings while preserving independent admissions and historical lineage. · fixture-verified · C2 · F6/F7
- REQ-DX-529 — Import foreign bundles only through admitted pure conversion profiles with exact input/output, preserved/dropped/unsupported field reports and no copied execution authority. · fixture-verified · C2 · F1/F2/F7
- REQ-DX-530 — Keep PyPI/OCI/MCPB and optional Cordis/foreign plugin profiles unavailable until their complete target/runtime/build/native/provenance and importer evidence passes. · live-executed · C2+ · F3/F6/F8
- REQ-DX-531 — Treat remote MCP catalogue entries as endpoint claims bound to configured origin/TLS/issuer and current broker/protocol/list identity rather than invented server-code verification. · fixture-verified · C1 · F3/F7
- REQ-DX-532 — Bind every public release target to signed manifest membership, actual transport/tree bytes, build/runtime SBOMs, notices/source materials, provenance, helpers and exact selected peers. · public · C0/C1 · F6/F8
- REQ-DX-533 — Validate actual empty-cache installer behavior and every advertised OS/arch/runtime/native/optional target before claiming distribution support. · live-executed · C0/C1 · F6/F8
- REQ-DX-534 — Validate the exact released ACP artifact against current Registry schema/auth/distribution rules and independent negotiated peers before eligibility or editor-support claims. · live-executed · C1 · F4/F8
- REQ-DX-535 — Use real revision-specific broker-backed authentication and preserve reviewed setup argv/env when Registry terminal auth replaces defaults. · live-executed · C1 · F4/F7/F8
- REQ-DX-536 — Keep Registry index updates and preview listings from changing local pins or substituting for admission, conformance or authorized publication. · fixture-verified · C1 · F3/F4
- REQ-DX-537 — Preserve headless nonzero incomplete/unknown results and structured hosted governance evidence/caveat codes/per-metric consequences in released examples and projections. · public · C0/C1 · F8
- REQ-DX-538 — Rehash every explicit mirror copy and preserve original source/age/provenance without fallback, repackaging ambiguity or authority from catalogue signatures. · fixture-verified · C2 · F5/F6/F7
- REQ-DX-539 — Bind optional team update repositories to operator-bootstrapped roots, authenticated continuity/expiry/version/target checks and a closed application dependency graph. · fixture-verified · C2 · F5/F6
- REQ-DX-540 — Fail closed on expired/missing update metadata or unavailable required current authority while distinguishing permitted already-admitted local cached use. · fixture-verified · C2 · F5/F7
- REQ-DX-541 — Import operator/team-signed admissions only as scoped foreign evidence and create new local authorized bindings under current identity/policy/expiry and signer-purpose rules. · fixture-verified · C2 · F7
- REQ-DX-542 — Preserve original observation questions/evidence/readout gates and require actual source/installer/browser/peer/identity/team evidence before raising acceptance maturity. · engineered · C0–C2 · F8

## Proposed register entries

CSV rows below are proposals for coordinator append only; no shared register was edited. Exact CSV copies are in `U5_artifacts/`. Current prefixes were refreshed at 2026-10-26T23:40:19Z.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-U5-001,https://github.com/earendil-works/pi/tree/22dc6c26f3c530e11b8cc40443ecdce2b3c84116,Pi package and extension documentation at original accepted pin,earendil-works,2026-10-26T23:15:21Z–2026-10-26T23:17:57Z,earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116,official-docs,Targeted packages.md and how-pi-works.md reads; no runtime or install; source details in F1
SRC-U5-002,https://github.com/openclaw/openclaw/tree/0f46faecf63c927841e84177f09527f27ced5f51,OpenClaw plugin trust and embedding documentation at accepted pin,OpenClaw,2026-10-26T23:15:21Z–2026-10-26T23:17:57Z,openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51,official-docs,SECURITY.md267–273 and embedding.md10–13; no runtime or installation
SRC-U5-003,https://code.claude.com/docs/en/plugins/marketplace-reference,Claude Code marketplace sources and reserved names,Anthropic,2026-10-26T23:18:15Z,current documentation at fetch,official-docs,Closed product docs-only; full SHA/command/npm/source and name rules; no internal behavior audit
SRC-U5-004,https://github.com/agentclientprotocol/registry/tree/1a52bbd4fc455f139879adfb24b16e887dcdf11a,Current ACP Registry README authentication contribution and manifest schema,Agent Client Protocol,2026-10-26T23:17:15Z,agentclientprotocol/registry@1a52bbd4fc455f139879adfb24b16e887dcdf11a,official-docs,Targeted current policy refresh supersedes a14e6a6509c9243aa5bd61d0bcfe86897522f497 screen for distribution rules; four whole files read; no runtime/workflow/Registry probe or package downloaded
SRC-U5-005,https://github.com/modelcontextprotocol/registry/tree/3ba097b05c41437aaaaccd2c65b8054eb56e68e5,Current MCP Registry about authentication package types remote and FAQ documentation,Model Context Protocol,2026-10-26T23:17:15Z,modelcontextprotocol/registry@3ba097b05c41437aaaaccd2c65b8054eb56e68e5,official-docs,Targeted current distribution documentation refresh over e47b29ec6091a4b05969d9f755a024529ee2b5b3; package/remote/FAQ fetched23:17:16Z; actual read ranges in progress; not a whole-tree re-audit
SRC-U5-006,https://theupdateframework.github.io/specification/latest/,TUF specification non-goals attack model and complete client workflow,The Update Framework,2026-10-26T23:18:35Z,1.0.37; last modified2026-10-08,specification,Read sections1.4–1.5 and5.1–5.7; mutable URL identified by displayed revision; no TUF implementation selected or run
SRC-U5-007,docs/design/U5_distribution.md,U5 derivations over bounded accepted contracts and decisions,Heniochos program,2026-10-26T23:15:21Z–2026-10-26T23:23:17Z,accepted anchors named in F6–F8; current register qualifications,derivation,Current program contracts only; no proprietary attribution; L4 read as unaccepted coordination context
SRC-U5-008,https://api.github.com/repos/agentclientprotocol/registry/commits/HEAD,ACP Registry HEAD metadata for required current-policy read,GitHub,2026-10-26T23:17:02Z,agentclientprotocol/registry@1a52bbd4fc455f139879adfb24b16e887dcdf11a,official-docs,Metadata only; no protocol/runtime claim
SRC-U5-009,https://api.github.com/repos/modelcontextprotocol/registry/commits/HEAD,MCP Registry HEAD metadata for current-policy read,GitHub,2026-10-26T23:17:03Z,modelcontextprotocol/registry@3ba097b05c41437aaaaccd2c65b8054eb56e68e5,official-docs,Metadata only; no package or server claim
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P12-018,P12,minor,"OL-128: add accessibility of surfaces, an outbound notification sink for approvals and run state, and content-addressed prompts, skills, profiles and definitions; voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry are non-goals for spec 1; media by reference",defer,"Accessible plain/rich flows, bounded content-free sink; no channel product expansion. U3/U5/H2 remaining surfaces and public seams. Superseding S7 proposal; no future observation claimed satisfied.; H2 2026-10-26T21:31:42Z: Media references and accessible presence preserved; no new editor/public registry; design contribution only, remaining named responsibilities retained; U3 scoped design: §§3.2/4.2/6: accessible tasks, metadata notification sinks, immutable documents and media refs; named non-goals retained; U5 examples; X1 schemas; X4 live cells; U5 scoped design 2026-10-26T23:40:19Z: §§1/3/4.3/5/7.3 immutable assets, accessible public examples and the public-registry non-goal. Design is not execution; original evidence qualifications retained.","U2; U3; U5; S7; K4; R2; REQ-POS-1404 to REQ-POS-1407; U4 part landed at U4 §3.3, §3.6; S6 part landed at S6 §3.3, §5.2, §5.3 (REQ-SEC-302, REQ-SEC-321); U2 part at docs/design/U2_reference_agent_cli.md §§4/6/7; S7 part at docs/design/S7_approvals_policy.md §5.2/5.5; remaining: U3/U5/H2 remaining surfaces and public seams.; H2 part at docs/design/H2_being_hosted.md §§3.3/3.5/3.7; remaining: U3; U5; X1; X4; U3 part at docs/design/U3_web_app.md §8.1 and cited anchors; remaining: U5 examples; X1 schemas; X4 live cells; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1 public schemas; X4 actual accessible surfaces",docs/design/U4_server_api.md#f19; docs/design/S6_supply_chain_trust.md §10; docs/design/U2_reference_agent_cli.md §9; docs/design/S7_approvals_policy.md §5.2/5.5; docs/design/H2_being_hosted.md §§3.3/3.5/3.7; docs/design/U3_web_app.md §8.1; docs/design/U5_distribution.md §§3–8
FND-K3-024,K3,note,"K3 open questions addressed to units already closed when K3 returned: open question 4 (a tool usage purpose in the closed usage-purpose set, addressed to the loop and model-plane units with T3), open question 6 (capability-record fields tools.deferral, tools.freeform, tools.providerTools and a per-call strict echo, addressed to the model-plane unit) and open question 10 (the heniochos/component-host@1 protocol and a generic stdio adapter, addressed to the composition unit with U1)",defer,"Partly resolved by U1: capability fields and per-call strict echo (item 6) and component-host@1 with the stdio adapter (item 10) landed; remaining: item 4 (superseding row proposed by U1); L7 plan contribution: Vary closed usage purposes, tools.deferral/freeform/providerTools and strict echo; component-host version/cancel tests. Family corpus: FX-CONTROL in L7 §4.3 FX-CONTROL; §5.1; §7.2. Original evidence qualifications retained. Actual build/live evidence not supplied; T3 contribution: Tool purpose added; unrelated capability/component-host duties retained (§3.2; §9). Original evidence qualifications retained.; U3 scoped design: §3.4 preserves tool usage purpose; capability/fidelity unknown shown at Participants; browser neither compiles tools nor implements component host; X1 contracts; U5 packaging; X4 benchmark evidence; U5 scoped design 2026-10-26T23:40:19Z: §§5.3/7.1/7.2 exact component-host and generic stdio adapter packaging; no new purpose/capability schema. Design is not execution; original evidence qualifications retained.",T3 (tool usage purpose); L7 (fixtures); U1 part landed at U1 §5.8 and §5.10; L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; remaining execution/convergence: X1; H2; U5; U3; X4; T3 design at docs/design/T3_accounting_budgets.md §3.2; §9; remaining: X1; U5; U3; X4; U3 part at docs/design/U3_web_app.md §8.1 and cited anchors; remaining: X1 contracts; U5 packaging; X4 benchmark evidence; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1/X3 contract convergence; X4 component-host/intake/isolate evidence,"docs/design/U1_sdk_packages.md §5.8, §5.10; docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; docs/design/L7_artifacts/routing-findings.csv; docs/design/T3_accounting_budgets.md §3.2; §9; docs/design/U3_web_app.md §8.1; docs/design/U5_distribution.md §§3–8"
FND-S6-006,S6,minor,"The MCP Registry (preview) authenticates namespaces, not code: npm and PyPI entries pin versions, MCPB hashes are not validated by the registry, remote URLs are not verified and scanning is delegated; registry names are claimed-publisher evidence, never admission identity",defer,F6 (modelcontextprotocol/registry docs at new pin e47b29ec6091; goose AGENTS.md); U5 scoped design 2026-10-26T23:40:19Z: F3 and §3.3 current pinned namespace/package/remote-source distinction; no admission from Registry names. Design is not execution; original evidence qualifications retained.,"S6 (REQ-SEC-319, REQ-SEC-330); U5 (discovery sources); X5 (registry schema tracking); U5 part at docs/design/U5_distribution.md §§3–8; remaining: X5 Registry schema refresh; X4 exact source artifacts",docs/design/S6_supply_chain_trust.md#f6; docs/design/U5_distribution.md §§3–8
FND-S6-009,S6,minor,"TUF's attack list (rollback, freeze, mix-and-match, extraneous dependencies) applies to Heniochos's local admission store and update flow; a TUF repository is U5's question for a team registry at C2",accept,"F9 (TUF specification 1.0.37); U5 scoped design 2026-10-26T23:40:19Z: F5 and §6 answer optional C2 team TUF scope, root continuity/expiry/cache and application closure; design scope resolved. Design is not execution; original evidence qualifications retained.","S6 (REQ-SEC-317, REQ-SEC-320); U5; U5 part at docs/design/U5_distribution.md §§3–8; remaining: U5 scoped design resolved at docs/design/U5_distribution.md §6; X4 OBS-U5-003 execution remains open",docs/design/S6_supply_chain_trust.md#f9; docs/design/U5_distribution.md §§3–8
FND-S6-011,S6,minor,"Claude Code's marketplace model separates catalogs from sha-pinned plugin sources and refuses look-alike official names, but runs plugin processes unsandboxed and auto-updates; Heniochos keeps catalogs with digest pins and reserved-name checks, offers no command source and no background update",accept,"F11 (Claude Code marketplace and security docs; docs-only); U5 scoped design 2026-10-26T23:40:19Z: F2 and §§3/4 exact inert catalogue, no executable fetch source or automatic update; existing historical source qualification retained. Design is not execution; original evidence qualifications retained.","S6 (REQ-SEC-308, REQ-SEC-312, REQ-SEC-313); U5 (catalog formats); U5 part at docs/design/U5_distribution.md §§3–8; remaining: U5 scoped catalogue design resolved at docs/design/U5_distribution.md §§3/4; X4 exact installer evidence remains open",docs/design/S6_supply_chain_trust.md#f11; docs/design/U5_distribution.md §§3–8
FND-U2-002,U2,major,Headless output separates committed receipts from terminal outcomes and preserves incomplete or uncertain execution as nonzero typed results,defer,"F2; §5 versioned machine contract and exit mapping; live cells unexecuted; L7 plan contribution: JSONL framing/typed exits, receipt vs terminal, EOF incomplete and uncertain nonzero outcomes. Family corpus: FX-CONTROL in L7 §4.3 FX-CONTROL; §5.1; §7.2. Original evidence qualifications retained. Actual build/live evidence not supplied; U3 scoped design: §4.1 receipt versus outcome/unknown drawer; browser never turns transport loss into success; X1/X3 receipts; U5 headless examples; X4 crash/loss; U5 scoped design 2026-10-26T23:40:19Z: §4.3 headless example and §7 DIST-HEADLESS preserve receipt/terminal/unknown/nonzero distinctions. Design is not execution; original evidence qualifications retained.",X3; L7; REQ-DX-317 to REQ-DX-321; L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; remaining execution/convergence: X1; H2; U5; U3; X4; U3 part at docs/design/U3_web_app.md §8.1 and cited anchors; remaining: X1/X3 receipts; U5 headless examples; X4 crash/loss; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1/X3 receipts and recovery; X4 actual CLI crash/loss,docs/design/U2_reference_agent_cli.md; docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; docs/design/L7_artifacts/routing-findings.csv; docs/design/U3_web_app.md §8.1; docs/design/U5_distribution.md §§3–8
FND-U2-006,U2,major,ACP agent translation preserves durable engine approvals and negotiated v1 versus draft-v2 lifecycle without inventing success or authority,defer,"Eligible ACP options map durable approvals; cancelled differs from deny; no fabricated success/presence. H2/X3 protocol/lifecycle mapping; X4 fixture execution. Superseding S7 proposal; no future observation claimed satisfied.; L7 plan contribution: Independent v1 and available pinned v2 ACP peers; permission cancelled vs denied, durable binding and no invented presence. Family corpus: FX-CONTROL in L7 §4.3 FX-CONTROL; §5.1; §7.2. Original evidence qualifications retained. Actual build/live evidence not supplied; Coordinator combined acceptance 2026-10-26T21:15:19Z: approval-policy and verification-design contributions both preserved; original co-owner and live evidence responsibilities remain open.; H2 2026-10-26T21:31:42Z: Turn-only cancel and v2 close conflict corrected; full conformance gated; design contribution only, remaining named responsibilities retained; U3 scoped design: §§4.2/5.2 use shared durable authority and adapter-status distinction; AG-UI is not ACP conformance evidence; X1/X3 ACP convergence; X4 independent peers; U5 scoped design 2026-10-26T23:40:19Z: §7 DIST-ACP preserves negotiated lifecycle/approval/auth and full independent-peer gates. Design is not execution; original evidence qualifications retained.",H2; S7; X3; L7; REQ-DX-322 to REQ-DX-324; S7 part at docs/design/S7_approvals_policy.md §5.2; remaining: H2/X3 protocol/lifecycle mapping; X4 fixture execution.; L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; remaining execution/convergence: X1; H2; U5; U3; X4; H2 part at docs/design/H2_being_hosted.md F2; §§3.2–3.5; remaining: X1; X3; X4; U3 part at docs/design/U3_web_app.md §8.1 and cited anchors; remaining: X1/X3 ACP convergence; X4 independent peers; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1/X3 protocol convergence; X4 independent peers,docs/design/U2_reference_agent_cli.md; docs/design/S7_approvals_policy.md §5.2; docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; docs/design/L7_artifacts/routing-findings.csv; docs/design/H2_being_hosted.md F2; §§3.2–3.5; docs/design/U3_web_app.md §8.1; docs/design/U5_distribution.md §§3–8
FND-U2-007,U2,minor,Current ACP Registry listing requires honest user authentication and exact distribution validation beyond ACP protocol conformance,defer,"F8; pinned registry contract; auth-free local launch cannot claim registry eligibility; L7 plan contribution: Exact released Registry manifest/auth/distribution validation and independent launch; publication B7 separately authorized. Family corpus: FX-CONTROL in L7 §4.3 FX-CONTROL; §5.1; §7.2. Original evidence qualifications retained. Actual build/live evidence not supplied; H2 2026-10-26T21:31:42Z: Honest broker auth and exact release/Registry gates; design contribution only, remaining named responsibilities retained; L6 contribution: Real ACP authentication and exact Registry artifact gate retained with accepted v2 method correction (F5; §4.3). Original evidence qualifications retained; design is not execution.; U3 scoped design: §4.2 preserves conditional issuer qualification; browser cannot imply Registry authentication/distribution admission; U5 exact released artifact; X1/X3 identity; X4 peer checks; U5 scoped design 2026-10-26T23:40:19Z: F4 and §7 current Registry exact manifest/auth/distribution and installer/peer gates; no listing performed. Design is not execution; original evidence qualifications retained.",H2; U5; L7; REQ-DX-325; L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; remaining execution/convergence: X1; H2; U5; U3; X4; H2 part at docs/design/H2_being_hosted.md F10; §3.7; remaining: U5; L6; X1; X4; L6 design at docs/design/L6_identity_auth.md F5; §4.3; remaining: U5 released artifact checks; X1/X3; X4 peers; U3 part at docs/design/U3_web_app.md §8.1 and cited anchors; remaining: U5 exact released artifact; X1/X3 identity; X4 peer checks; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1/X3 identity and launch profiles; X4 released artifact and peer checks,docs/design/U2_reference_agent_cli.md; docs/design/L7_test_strategy_ci.md §4.3 FX-CONTROL; §5.1; §7.2; docs/design/L7_artifacts/routing-findings.csv; docs/design/H2_being_hosted.md F10; §3.7; docs/design/L6_identity_auth.md F5; §4.3; docs/design/U3_web_app.md §8.1; docs/design/U5_distribution.md §§3–8
FND-L7-009,L7,note,Closing verification design does not close its observation backlog; execution owners move to downstream units while all original questions evidence readout gates and history remain,defer,"Independent review item5:62 inherited owner strings named L7. Coordinator appends explicit X4 execution/scheduling and applicable still-open part/contract roles, preserves all prior owner text in landing history and satisfies no observation; shared approval-policy contributions are combined; T3 contribution: All original observation evidence/gates/history retained; no closed worker reassignment (§6; §11). Original evidence qualifications retained.; L6 contribution: All seven inherited observations remain open with original question/evidence/readout/blocks unchanged; latest accounting landings retained (§7.2; acceptance AC-A–D). Original evidence qualifications retained; design is not execution.; H3 contribution: All10 inherited observations remain open with unchanged evidence/gates/history; finite H3 families supplied; X1/X3/X4 remain. Original evidence qualifications retained; design is not execution.; U3 scoped design: §8.2 preserves all12 original questions/evidence/readout/blocks and open status; this design supplies surface tasks; X4 execution/scheduling; X1/X3 contracts; U5 exact artifact; U5 scoped design 2026-10-26T23:40:19Z: §§7/8.2 finite distribution manifests; all six inherited questions/evidence/readouts/blocks/history unchanged and open; no actual artifact or browser test. Design is not execution; original evidence qualifications retained.","X4 finite execution manifests and build acceptance; H2/H3/T3/L4/U3/U5/L6/X5 scoped contributions; X1/X3 contracts; S1r1 runner only under coordinator scope and Q44; T3 design at docs/design/T3_accounting_budgets.md §6; §11; remaining: X4 execution; X1/X3; scoped open owners; L6 design at docs/design/L6_identity_auth.md §7.2; acceptance AC-A–D; remaining: X4 execution/scheduling; X1/X3 contracts; U3/U5 applicable surfaces; H3 design at docs/design/H3_participant_governance.md §§6/7; remaining: X1/X3 contract convergence; X4 scoped execution; U3 part at docs/design/U3_web_app.md §8.1 and cited anchors; remaining: X4 execution/scheduling; X1/X3 contracts; U5 exact artifact; Coordinator combined participant/web contributions 2026-10-26T23:12:45Z: both scoped designs retained; remaining execution/scheduling X4, contracts X1/X3, applicable distribution U5 and refresh X5; prior owners preserved as history; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X4 execution/scheduling; X1/X3 convergence; X5 refresh; all prior scoped contributions preserved",docs/design/L7_artifacts/routing-obligations.csv; docs/design/L7_test_strategy_ci.md section9; coordinator ownership qualification 2026-10-26T21:15:19Z; docs/design/T3_accounting_budgets.md §6; §11; docs/design/L6_identity_auth.md §7.2; acceptance AC-A–D; docs/design/H3_participant_governance.md §§6/7; docs/design/U3_web_app.md §8.1; docs/design/U5_distribution.md §§3–8
FND-H2-010,H2,minor,Registry eligibility requires honest auth and exact released distribution checks independently of ACP conformance,defer,Proposed H2 design/correction; runtime and synthesis gates remain explicit; L6 contribution: Broker-backed ACP auth and exact released-distribution Registry eligibility separated from protocol conformance (F5; §4.3). Original evidence qualifications retained; design is not execution.; U5 scoped design 2026-10-26T23:40:19Z: F4 and §7 honest broker auth and exact released distribution independent of ACP conformance. Design is not execution; original evidence qualifications retained.,U5; L6; X1; X4; O1; L6 design at docs/design/L6_identity_auth.md F5; §4.3; remaining: U5 release gate; X1/X3; X4 execution; O1 synthesis; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1/X3 schemas and launch; X4 execution; O1 synthesis,docs/design/H2_being_hosted.md F10; §3.7; docs/design/L6_identity_auth.md F5; §4.3; docs/design/U5_distribution.md §§3–8
FND-L6-005,L6,minor,ACP authentication follows revision-specific methods and Registry eligibility additionally requires honest auth and exact artifact validation,defer,F5 and owned design specify the contract; downstream convergence and actual evidence remain; no implementation or legal certification claimed; U5 scoped design 2026-10-26T23:40:19Z: §7 real revision-specific authentication and exact artifact/Registry validation plan. Design is not execution; original evidence qualifications retained.,X1 protocol vocabulary; X4 independent peers; U5 release validation; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1/X3 protocol and current authority; X4 independent peers,docs/design/L6_identity_auth.md F5; §§3–7; docs/design/U5_distribution.md §§3–8
FND-U3-006,U3,minor,A static React TypeScript web composition is a conditional public-client architecture choice rather than a dependency version or performance conclusion,defer,Manifest precedent and official docs support architecture only; exact closure separately gated; U5 scoped design 2026-10-26T23:40:19Z: §7 DIST-WEB binds actual static JS/CSS/worker/renderer/server closure and optional targets; no React-version/performance admission. Design is not execution; original evidence qualifications retained.,X1/X3 composition and closure; X4 browser evidence; U5 distribution; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X1/X3 final composition/closure; X4 browser and renderer evidence,docs/design/U3_web_app.md F6; §§3.1/3.5; docs/design/U5_distribution.md §§3–8
FND-U3-009,U3,minor,Static wireframes and acceptance matrices do not close inherited accessibility browser performance authority or paid observation obligations,defer,Every inherited question evidence readout and block is preserved open with downstream execution ownership; U5 scoped design 2026-10-26T23:40:19Z: §§7/8.2 exact distribution task matrix preserves every inherited evidence gate; no browser/accessibility/performance/paid result. Design is not execution; original evidence qualifications retained.,X4 finite execution plans; X1/X3 contracts; U5 exact artifacts; U5 part at docs/design/U5_distribution.md §§3–8; remaining: X4 finite execution; X1/X3 public contracts,docs/design/U3_web_app.md F9; §§6/8.2; docs/design/U5_distribution.md §§3–8
FND-U5-001,U5,major,"Exact target-specific transport, installed tree and full runtime/build/native/optional/peer closure identities must precede any distribution admission",defer,F6; §§3.2/4.2/7.1; no actual installer or closure downloaded,X1/X3 distribution schemas and convergence; X4 exact artifact fixtures,docs/design/U5_distribution.md
FND-U5-002,U5,major,Imported catalogue signatures and team admission receipts are foreign evidence and never portable current execution authority,defer,F7; §§4.3/6.2; local scoped binding and current authority required,X1/X3 local binding and principal methods; X4 cross-scope and restoration fixtures,docs/design/U5_distribution.md
FND-U5-003,U5,minor,Optional C2 team TUF repositories secure update metadata while application dependency closure and S6 execution admission remain separate,defer,F5; §6; no TUF implementation selected or run,X3 optional binding admission; X4 team repository fixtures,docs/design/U5_distribution.md
FND-U5-004,U5,minor,Current ACP Registry documentation at 1a52bbd4fc455f139879adfb24b16e887dcdf11a preserves real auth and exact-distribution gates independent of conformance,defer,F4; §7; targeted current docs/schema refresh and no live Registry call,X5 release-time Registry refresh; X1/X3 profile convergence; X4 exact artifact and independent peers,docs/design/U5_distribution.md
FND-U5-005,U5,minor,Current MCP Registry documentation at 3ba097b05c41437aaaaccd2c65b8054eb56e68e5 does not turn namespace authentication into artifact or remote-code verification,defer,F3; §3.3; targeted documentation refresh only,X5 Registry schema tracking; X3 optional source profiles; X4 source verification,docs/design/U5_distribution.md
FND-U5-006,U5,note,All inherited distribution-related observations remain open and actual source installer browser identity and peer claims require exact released-artifact evidence,defer,F8; §§7/8.2; 13 incoming findings and 6 complete obligations preserved,X4 finite execution/scheduling; X1/X3 contracts; O1 synthesis,docs/design/U5_distribution.md
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K3-003,"What start-up, per-call and compute overhead does the QuickJS-WASM isolate add per code-mode cell on Node LTS, and is a V8 backend needed?",X4 (execution and scheduling); X1/X3 (contract convergence),C1 (isolate implementation),"Local measurement N>=5 per condition: worker start, stub round trip, CPU-bound script, memory peak; against a direct tool call",REQ-KRN-442 defaults; the C2 V8-backend decision,"L7; L7 verification design §4.3 FX-CONTROL; §5.1; §7.2 (FX-CONTROL); execution/convergence X1; H2; U5; U3; X4; original evidence remains outstanding; Coordinator closure routing 2026-10-26T21:15:19Z: verification design accepted; prior owner L7 with K3 retained as history, with remaining roles in owner column. No required evidence or original readout gate changed; no observation satisfied.; prior owner preserved: X4 (execution and scheduling); H2, U3, U5 (scoped part/readout coordination); X1 (contract convergence); U3 scoped contribution at docs/design/U3_web_app.md §8.2: §3.5 bounds client work; no QuickJS/V8 measurement or backend inference; original evidence/readout/blocks unchanged; execution remains open; U5 scoped design at docs/design/U5_distribution.md §§7/8.2: finite DIST cells supply exact artifact/target inputs only; original question/evidence/readout/blocks unchanged and status open; prior owner preserved: X4 (execution and scheduling); X1/X3 (contract convergence); remaining execution X4 and convergence X1/X3",open
OBS-K3-004,"What does intake (validate, repair, strict) and surface compilation cost per call and per step for 10, 50 and 200 tools?",X4 (execution and scheduling); X1/X3 (contract convergence),Build round 1,Microbenchmark N>=5 on recorded proposals and registries,AC-K3-5 budget; T10 size claims,"L7; L7 verification design §4.3 FX-CONTROL; §5.1; §7.2 (FX-CONTROL); execution/convergence X1; H2; U5; U3; X4; original evidence remains outstanding; Coordinator closure routing 2026-10-26T21:15:19Z: verification design accepted; prior owner L7 with K3 retained as history, with remaining roles in owner column. No required evidence or original readout gate changed; no observation satisfied.; prior owner preserved: X4 (execution and scheduling); H2, U3, U5 (scoped part/readout coordination); X1 (contract convergence); U3 scoped contribution at docs/design/U3_web_app.md §8.2: §3.2 displays capability/coverage; tool intake and compilation benchmarks remain independent; original evidence/readout/blocks unchanged; execution remains open; U5 scoped design at docs/design/U5_distribution.md §§7/8.2: finite DIST cells supply exact artifact/target inputs only; original question/evidence/readout/blocks unchanged and status open; prior owner preserved: X4 (execution and scheduling); X1/X3 (contract convergence); remaining execution X4 and convergence X1/X3",open
OBS-U4-001,"What is the end-to-end commit-to-client latency and fan-out cost over WebSocket and SSE with 1, 10 and 100 subscribers per run on a native Linux Postgres server tier, and does it meet REQ-DX-237?",X4 (execution and scheduling); X1/X3 (contract convergence),L7 benchmark (first C1 round),"measured benchmark, N >= 5 per condition, Linux host, native Postgres",REQ-DX-237 at C1,"L7 note; L7 verification design §4.3 FX-CONTROL; §5.1; §7.2 (FX-CONTROL); execution/convergence X1; H2; U5; U3; X4; original evidence remains outstanding; Coordinator closure routing 2026-10-26T21:15:19Z: verification design accepted; prior owner L7 retained as history, with remaining roles in owner column. No required evidence or original readout gate changed; no observation satisfied.; prior owner preserved: X4 (execution and scheduling); H2, U3, U5 (scoped part/readout coordination); X1 (contract convergence); U3 scoped contribution at docs/design/U3_web_app.md §8.2: §5.1 selects HTTP+SSE without performance claim; Linux/Postgres WS-versus-SSE benchmark unrun; original evidence/readout/blocks unchanged; execution remains open; U5 scoped design at docs/design/U5_distribution.md §§7/8.2: finite DIST cells supply exact artifact/target inputs only; original question/evidence/readout/blocks unchanged and status open; prior owner preserved: X4 (execution and scheduling); X1/X3 (contract convergence); remaining execution X4 and convergence X1/X3",open
OBS-U4-002,"Does browser reconnect (EventSource Last-Event-ID and WebSocket resubscribe, under a cookie session and an Origin allowlist) deliver every committed event exactly once on current Chromium, Firefox and WebKit?",X4 (execution and scheduling); X1/X3 (contract convergence),L7 browser fixture (first C1 round),"fixture run in headless browsers, N >= 5 forced drops per engine",REQ-DX-222 at C1,"L7 note; L7 verification design §4.3 FX-CONTROL; §5.1; §7.2 (FX-CONTROL); execution/convergence X1; H2; U5; U3; X4; original evidence remains outstanding; Coordinator closure routing 2026-10-26T21:15:19Z: verification design accepted; prior owner L7 retained as history, with remaining roles in owner column. No required evidence or original readout gate changed; no observation satisfied.; prior owner preserved: X4 (execution and scheduling); H2, U3, U5 (scoped part/readout coordination); X1 (contract convergence); U3 scoped contribution at docs/design/U3_web_app.md §8.2: §§5.1/6.2 forced-drop task and deduplicated committed-application oracle; no browser execution; original evidence/readout/blocks unchanged; execution remains open; U5 scoped design at docs/design/U5_distribution.md §§7/8.2: finite DIST cells supply exact artifact/target inputs only; original question/evidence/readout/blocks unchanged and status open; prior owner preserved: X4 (execution and scheduling); X1/X3 (contract convergence); remaining execution X4 and convergence X1/X3",open
OBS-U2-003,Does the exact ACP agent artifact interoperate with independent negotiated peers and satisfy the pinned Registry authentication/distribution contract?,X4 (execution and scheduling including exact released artifacts); X1/X3 (contract convergence),C1 build round 2 before Registry listing,Independent v1 peer and available pinned v2 peer; permission/cancel/replay/error fixtures; released artifact launch; schema/auth/distribution validation without secret capture; separately authorized publication only,REQ-DX-322 to REQ-DX-325 live/public claims,"docs/design/U2_reference_agent_cli.md §6; ACP and distribution acceptance; L7 verification design §4.3 FX-CONTROL; §5.1; §7.2 (FX-CONTROL); execution/convergence X1; H2; U5; U3; X4; original evidence remains outstanding; Coordinator closure routing 2026-10-26T21:15:19Z: verification design accepted; prior owner H2 with U5 and L7 retained as history, with remaining roles in owner column. No required evidence or original readout gate changed; no observation satisfied.; H2 2026-10-26T21:31:42Z: docs/design/H2_being_hosted.md §§3.5/3.7; Adapter design is not exact-artifact independent-peer or Registry execution evidence; prior owner preserved: X4 with U5 and U3; X1 and X3 contract convergence; U3 scoped contribution at docs/design/U3_web_app.md §8.2: §4.2 preserves auth qualification; no exact ACP artifact/peer launch or listing; original evidence/readout/blocks unchanged; execution remains open; U5 scoped design at docs/design/U5_distribution.md §§7/8.2: finite DIST cells supply exact artifact/target inputs only; original question/evidence/readout/blocks unchanged and status open; prior owner preserved: X4 (execution and scheduling); X1/X3 (contract convergence); U5 (released artifact and distribution); remaining execution X4 and convergence X1/X3",open
OBS-L6-001,Does the actual identity and tenancy implementation reject cross-scope public lookup and restored authority across enrollment rotation and public protocols?,X4 (execution and scheduling including exact released artifacts); X1/X3 (contract convergence),C0 before local identity/restore claim; C1 before team/public auth claim,AC-A/B actual SQLite/Postgres and browser/native/ACP/MCP paths; two tenants and stores with colliding IDs; cursors manifests receipts reverse trace; ordinary run token denial every principal namespace; pairing/refresh races; current revoke; restored old keys/tokens/approvals rejected; exact revisions and independent peers,Public local/team identity and tenant isolation claims at the claimed boundary,X1 schema; X3 custody/auth binding; X4 finite manifest and actual evidence; U5 artifact validation; U5 scoped design at docs/design/U5_distribution.md §§7/8.2: finite DIST cells supply exact artifact/target inputs only; original question/evidence/readout/blocks unchanged and status open; prior owner preserved: X4 with X1/X3; U5 for exact released artifact checks; remaining execution X4 and convergence X1/X3,open
OBS-U5-001,Does the actual released target closure install from an empty cache and preserve exact bytes current authority fixed running plans and recoverable receipts?,X4 (execution and scheduling); X1/X3 (contract and dependency convergence),C0 before core distribution claims; C1 before installer/update claims,DIST-CORE/SOURCE/RECOVERY/HEADLESS/HOST and AC-A/B; complete signed output inventory and runtime/build/native/optional/peer closure; each target empty-cache script-disabled install; age/provenance/Q47 negatives; crash/revoke/restore/current identity and receipt unknown cases; observed non-yielding host-stop behavior,REQ-DX-500 and REQ-DX-504 to REQ-DX-524; REQ-DX-532/533/537 public claims,docs/design/U5_distribution.md §§3–7; X4 finite execution manifest,open
OBS-U5-002,Do actual composite and optional foreign-source/importer profiles preserve every selected member closure trust boundary and migration loss report?,X4 (execution and scheduling); X1/X3 (contract and dependency convergence),C2 before composite or foreign-source/import claims,DIST-COMPOSITE/FOREIGN and AC-C; exact mixed bundle with scripts/native/peer/data/MCP members; missing/changed member and source age/provenance negatives; foreign receipt denial; per-member trust domains; independent vs cascading revocation; exact migration report and unsupported-field refusal,REQ-DX-525 to REQ-DX-531 public claims,docs/design/U5_distribution.md §§3–7; X4 finite execution manifest,open
OBS-U5-003,Does an actual optional team mirror and admission-evidence import survive TUF metadata attacks key rotation cache restore and cross-scope attempts without granting foreign authority?,X4 (execution and scheduling); X1/X3 (contract and dependency convergence),C2 before team mirror or shared-admission claims,DIST-TEAM and AC-D on independent client/repository deployments; bootstrap and intermediate/final root expiry rules; key rotation invalidation; rollback/freeze/mix-match/extra-edge/tampered bytes; unavailable current authority and offline cache; two tenants/stores with colliding ids; separate local principal decisions,REQ-DX-538 to REQ-DX-541 public claims,docs/design/U5_distribution.md §§3–7; X4 finite execution manifest,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
U5,elapsed_minutes,24.97,,actual,date-u first heartbeat to register finalization; read-only sources and design; no spike,2026-10-26T23:40:19Z
U5,paid_calls_usd,0,USD,actual,"No paid provider/API call, purchase, installation or hosted probe; STOP-PAID retained",2026-10-26T23:40:19Z
U5,inference_usd,,USD,not-measured,Codex worker session inference not metered by unit; unknown not zero,2026-10-26T23:40:19Z
```
