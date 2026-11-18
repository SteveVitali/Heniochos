# U6 — Documentation, examples and onboarding

**Stream:** U · **Kind:** design
**Researched:** 2026-11-01–2026-11-02
**Author:** fresh GPT-6 Astra xhigh worker `/root/u6_docs`
**Ledger rows covered:** U6
**Allocated REQ range:** REQ-DX-600 … REQ-DX-699
**Pins:** accepted Heniochos design inputs at the anchors below; llms.txt v2, modified 2026-08-10, and current Agent Skills public specification, fetched 2026-11-01T23:08:19Z. No new repository/package pin or dependency selection.
**Confidence overall:** high for the documentation contract and coverage method; medium for eventual usability and release coverage, which require product artifacts and independent execution.

## 1. Decision, scope and evidence boundary

Publish one versioned documentation set with two entry paths: **adopt one part** and **complete an agent lifecycle**. Generate API/protocol references and navigation from the public contract registry, admitted release manifest and checked example catalogue. Human guides explain choices and failure recovery; agent recipes navigate the same evidence and examples. Neither a generated page, a skill nor llms.txt confers capability, proves runtime behavior or substitutes for current admission.

This note specifies four documentation responsibilities: A, source/version and coverage registry; B, human learning and onboarding; C, agent navigation and recipes; D, executable examples, conformance evidence and maintenance. They are documentation/build responsibilities, not four new runtime packages. All interfaces below are proposed TypeScript-flavoured pseudotypes, not runnable exports. No site, product, installer, example application or dependency was implemented. No install, provider call, live hosted operation, Docker work, publication or paid call occurred.

The finite census in `U6_artifacts/coverage.csv` is normative for this plan; the part view and reconciliation rules in §3 explain it. Every row must retain its guide, agent recipe, smallest public example, composed lifecycle, prerequisites/target/tier, public seam, future executable oracle and convergence/execution owner. A row with unsettled placement or schema remains visibly blocked for publication; its presence is coverage of a design obligation, not a claim of a released API. The accepted inputs contain illustrative factories and proposed Engine additions; docs must never copy those into a runnable release page until their exact exports and authority semantics are admitted.

W3 and W4 were accepted during this unit. Use their narrower C1 local fleet/coordination hypotheses and separate C2 remote gates, rather than silently repeating A3/U1's older C3 rows. Preserve the coordinator's `docs/planning/reviews/2026-11-01_W3_acceptance_qualification.md`: Q-35 permits OSI-code copying subject to licence obligations; there is no blanket copyleft prohibition. Final tier/package reconciliation remains X1/X3/X4/O1 work, with no new assignment to accepted units. The program remains pre-spec and publication requires separate operator instruction.

## 2. Findings and alternatives

### F1 — Documentation completeness is a release-index join, not a baseline row count

**Claim:** A complete docs plan must join the part/package baseline to later public surfaces and refuse publication when any released export lacks its guide, recipe, example and evidence contract.
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** `docs/design/U1_sdk_packages.md` §§3/7 and its packages/adoption CSVs establish independent parts, satellites and compiled examples; `docs/design/U4_server_api.md` §7.2 adds `contracts/engine` and generated `engine-client`; T1 §3's interface block adds the proposed `trace-otel` satellite; U3 §3.1 adds proposed `web-app`/`ui-protocol`; U5 §7.1 adds distribution subpaths; K5 §§3–6, L2 §§3–6, I3 §§3–5 and W3/W4 specify further logical adoption surfaces. An original list cannot prove coverage of additions made after it.
**Retrieved:** 2026-11-01T23:05:35Z–2026-11-01T23:08:46Z
**Counter-evidence:** U1's baseline graph already checks all then-known parts and is a useful lower bound; additional rows can be aliases, slots or logical facets rather than new npm packages.
**Implication for the spec:** §3 classifies each row, preserves aliases and pending boundaries, and makes the future released export map the final completeness oracle.
**Outline delta:** EXTENDS OL-004 — one ecosystem needs complete independently adoptable documentation, without forcing one composition.

### F2 — Human and agent docs must share immutable contract and evidence identity

**Claim:** Versioned public schemas, API reports, release manifests and executable example identities must be the source of documentation truth.
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** U1 §§3.5/7.1; U4 §§7.2–7.3; `docs/research/L4_licence_governance_naming.md` §3; L3 §5.2; U5 §7.1. A prose mirror can disagree with the artifact users install; binding both to the same digests lets CI reject that disagreement.
**Retrieved:** 2026-11-01T23:05:35Z–2026-11-01T23:08:46Z
**Counter-evidence:** Generated types cannot prove permission behavior, cancellation, unsupported profiles or usability; semantic review and independent execution remain necessary.
**Implication for the spec:** §§4/7 separate generation checks from fixture/live/public evidence and retain unknowns.
**Outline delta:** CONFIRMS OL-004 and OL-064 — public seams and examples describe one versioned system.

### F3 — llms.txt v2 is path-scoped navigation, not a contract authority

**Claim:** The current llms.txt proposal supports scoped indexes and Markdown alternates, suitable for discovering the release-specific docs.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** [The /llms.txt file, v2](https://llmstxt.org/), Proposal/Format, labels itself v2, modified 2026-08-10; indexes may live at a subpath, with the most specific applicable file preferred; `alternate` and `describedby` link relations locate Markdown and its index.
**Retrieved:** 2026-11-01T23:08:19Z
**Counter-evidence:** This is a proposal; reading its format proves neither adoption by every agent nor correctness, freshness or trust of linked content.
**Implication for the spec:** §6 uses compact release-scoped indexes and independently checked lineage; no runtime permission follows from discovery.
**Outline delta:** EXTENDS OL-004 — an agent can find the same qualified information as a human.

### F4 — Agent Skills portable shape and Heniochos admission are distinct

**Claim:** A portable skill can describe usage while every executable or disclosure effect still needs independent current admission.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:** [Agent Skills specification](https://agentskills.io/specification), Directory structure, Frontmatter and Progressive disclosure: `SKILL.md` carries YAML metadata and Markdown instructions; `name`/`description` are required; optional resources load progressively; `allowed-tools` is experimental. K5 §4 defines Heniochos's stricter profile and treats such tool declarations as requests rather than grants.
**Retrieved:** 2026-11-01T23:08:19Z
**Counter-evidence:** The portable text calls allowed tools pre-approved; importing that wording as native authority would contradict Q-41 and K5. Format validation alone cannot prove safe behavior.
**Implication for the spec:** §6 supplies inert recipe packages with exact lineage, explicit deviations and separate execution decisions.
**Outline delta:** CONFIRMS OL-127 — imported skill shape must not silently inherit foreign execution semantics.

### F5 — A one-stop-shop walkthrough must expose stage boundaries and failure, not promise universal optional services

**Claim:** An end-to-end story is credible only when it traces build, run, observe, evaluate, improve and deploy through public receipts, evidence gates and explicitly optional extensions.
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** U2 §3.4/§5; T2 §§3/6; U3 §§3/6; H2 §§3–5; E1 §6.5; E2 §§3.7/5.7/6.4; I1 §§3.5–3.6; L5 §§3/6; H3 §§3/5. Starting a run, observing a terminal event, scoring its artifact and promoting a new version are different decisions. An opaque participant may support task scoring while lacking process/cost comparability.
**Retrieved:** 2026-11-01T23:05:35Z–2026-11-01T23:08:46Z
**Counter-evidence:** Smaller examples are easier to understand and run offline. They remain the entry path; one synthetic full-lifecycle fixture does not prove live integration advantage.
**Implication for the spec:** §§5/7 provide separate local, hosted, team and advanced walks with honest acceptance labels, costs and refusals.
**Outline delta:** CONFIRMS OL-064 — all six lifecycle verbs have a concrete example and terminal oracle.

### F6 — Migration is an inert, reviewed translation before activation

**Claim:** An import guide must show selected sources, per-field loss and current scoped consent before publishing declarations, with separate later activation.
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** K5 §6's `MigrationPart.inspect/validate/publish`, field conversion table and credential-free projection; U5 §§1/7's immutable staged closure; L2 §§3/6's semantic profile and loss receipts; I3 §3's exact profile domain. A config file's presence cannot establish equivalence or authorize its effects.
**Retrieved:** 2026-11-01T23:05:35Z–2026-11-01T23:08:46Z
**Counter-evidence:** Retaining a foreign harness as an explicitly governed hosted participant can preserve more behavior; it still needs its own fidelity/admission and is not a lossless native import.
**Implication for the spec:** §5.4 requires preview, changed-source invalidation, no secret copy, immutable publication, then independent install/run consent.
**Outline delta:** CONFIRMS OL-127 — imports are supported as qualified translations, not silent compatibility promises.

### F7 — Documentation hygiene and usability are different evidence layers

**Claim:** Catalogue checks and rendered prose can establish engineered coverage but cannot establish time-to-first-run, accessibility or public conformance without independent tasks on actual artifacts.
**Status:** VERIFIED
**Evidence class:** derivation
**Evidence:** U1 §7.9, U2 §8, U3 §6.2, L5 §8 and U5 §7.2 all stage fixture, live and public acceptance separately. A file-existing check has no observation of a reader, installed helper or authorized operation.
**Retrieved:** 2026-11-01T23:05:35Z–2026-11-01T23:08:46Z
**Counter-evidence:** Deterministic lints, typechecking and synthetic failure fixtures catch meaningful regressions and should run before live studies.
**Implication for the spec:** §7 requires independently scored tasks and exact evidence manifests; this unit claims no measured onboarding speed or product accessibility.
**Outline delta:** EXTENDS OL-004 and OL-064 — public claims require more than documentation existence.

### F8 — The finite current census covers the baseline and explicit later additions

**Claim:** The current design inventory contains 128 unique surface rows over 39 parts, includes all 51 baseline package/family rows and all 37 A3/K7 parts, and supplies safe unique planned routes and an example/oracle for every row.
**Status:** VERIFIED
**Evidence class:** local-measurement
**Evidence:** `U6_artifacts/coverage.csv`, `census-summary.json` and `coverage-check.json`; command `python3 docs/planning/work/U6/check-census.py` compared baseline identities, required fields, route syntax/uniqueness, scenario links, check IDs, note headings and emitted requirement range. Counts classify 51 package rows, 2 package families, 4 known members, 1 alias, 2 conditional candidates, 23 subpaths, 1 reserved subpath family, 1 helper-target family and 43 logical facets. The 51 package-kind rows include later additions and are not the same set as the original 51 baseline rows, two of which are families.
**Retrieved:** 2026-11-02T00:26:23Z
**Counter-evidence:** The check cannot detect a semantically omitted source surface by itself, prove a not-yet-existing final export map, validate a proposed API or establish runtime/usability behavior. Manual accepted-note reconciliation and the future registry join remain necessary.
**Implication for the spec:** Use the CSV as the finite design checklist and fail the released-export join for any new or unresolved surface; keep every product observation open.
**Outline delta:** CONFIRMS OL-004 — measurable documentation coverage without a fictitious shipped-package count.

## 3. Current coverage census and information architecture

### 3.1 Finite inventory and reconciliation

`U6_artifacts/coverage.csv` maps every A3/K7 part and every U1 package row, plus the later surfaces enumerated there. The measurement and exact kind counts are in `census-summary.json`; they describe this design inventory, not shipped packages. The baseline is 37 A3/K7 rows, 51 U1 package/family rows and 33 U1 standalone entries. U1 adds `documents` and `strategies`, giving 39 mapped parts. Package-family, target-family, alias, candidate, subpath and logical-facet rows must not be summed as installed npm packages. A logical facet has its own adoption recipe without implying a new package. Paths in the CSV beginning `planned:` are proposed documentation routes, not files claimed to exist. Human surface labels are not filesystem names: `u6-route@1` lowercases and replaces non-ASCII-alphanumeric spans with hyphens, trims/truncates the readable slug to 64 characters, and appends 16 hexadecimal SHA-256 characters of the original UTF-8 identity. The same key names the route and reference file. Duplicate keys for distinct identities fail generation and require a reviewed encoding revision; no silent overwrite, case-fold alias or path escape is allowed. Skill directory names use the separately validated `use-<part>` ASCII names; facet colons, spaces and angle brackets never enter actual routes.

| Reconciliation | Required disposition |
|---|---|
| `trace-otel`; generated `engine-client`; `contracts/engine` | Add to current coverage from T1/U4. Generated client is independently usable against an adopter Engine; its implementation must not import the server composition. X1 settles exact package tier and contracts. |
| `web-app` versus U1 `web`; optional `ui-protocol` | Preserve U3's proposed names as an alias/candidate, not two secretly mandatory web packages. X1/X3 choose released names; each actual export then has one canonical route and redirects. |
| `distribution` | U5 narrows catalogue/installer to C1, bundles/mirror to C2; old U1 C2-only row is not current completeness. `distribution-tuf` is conditional on an actual admitted dependency, not selected here. |
| `fleet` and `shared-state` | W3 local bounded controller and W4 five independently adoptable ports are C1/round 2 hypotheses. Ordinary A2A facade and qualified remote parent remain separate C2 gates. X4 sizes them after the C0 core; X1 updates the final package graph. Old C3 rows remain historical, not a reason to omit these guides. |
| Remote sandbox / engine families | Expand the known E2B, DBOS, Temporal and user-managed Restate candidates; other family members are not promised. Each released member and helper target must expand to an exact manifest row and independent example/check before publication. |
| Replay, workspace manifest, Harbor/runner and distribution subpaths | Cover their owner-defined public boundaries explicitly. Factory spelling remains unresolved where the accepted note used an illustration. Component slots such as `context/compact` are not automatically npm import subpaths. |
| K5 skills/memory/migration; L2 formats/process/environment/service/client; I3 debt/removal | Give each independently usable seam a recipe and negative oracle. Keep implementation placement under its parent part pending X1; do not invent a `skills` package from a prose heading. |
| Deployment, custody/recovery, release evidence and conformance tools | Include guides and injected standalone examples even when no new runtime package is proposed. Public product flows may not reach private internals to compensate for unresolved placement. |
| `./experimental` | Reserved per-package namespace, not blanket public support. Expand actual experimental exports separately, opt-in, excluded from reference defaults and stable recipes. |

No current source in this census is treated as an unaccepted worker draft after W3 acceptance. **Unratified design and missing released schema still matter:** all rows remain design-only; unresolved export placement is an X1/X3 gate, unresolved tier/cell sizing is X4, and public promise wording is O1. If a design changes before freeze, regenerate the affected row and invalidate its old examples/evidence. Nothing here closes inherited live obligations.

### 3.2 Human and agent navigation

The proposed site is a static, accessible projection of versioned repository content; an offline archive carries the same Markdown, schemas, examples, manifests and search index. No particular site framework or hosting account is selected. Proposed TOC:

```text
Start
  Choose: adopt one part / local coding / inspect an existing run
  Supported release and platform / costs and approvals / offline
Parts
  Foundation: contracts, documents, compose, testkit
  Run: ledger, effects and replay, budget, scheduler, engine adapters
  Model: model backends, profiles, assumption debt and removal plans
  Compute: sandbox/backends/manifests, credentials and egress
  Authority: authority/approvals, trust, identity/custody, IFC
  Harness: context, tools/MCP/code mode, instructions/skills/memory/import,
           verify, strategies, optional kernel, hosting/adapters/governance
  Coordination: subagents, workflows, fleet, board/mailbox/tasks/claims/patches
  Measurement: trace/viewer/OTel, evals/datasets, experiments/bundles,
               improvement/optimizers, Python and service interop
  Surfaces: SDK, reference terminal/headless/research, Engine/client,
            web, ACP/MCP/A2A exposure, distribution
Lifecycle examples: build → run → observe → evaluate → improve → deploy
Operate: recover unknown effects / budgets / retention and erasure /
         update and rollback / local and team deployment
Reference: API reports / schemas / events / actions / refusals /
           compatibility / exact evidence matrix / release notes
Agents: release-scoped llms.txt / recipes / skill catalogue / evidence rules
Contribute: add a part or adapter / conformance kit / docs maintenance
```

Each part page uses one repeated template: responsibility and exclusions; smallest install closure; target/runtime/tier/evidence badge; standalone example; public seam and data/receipt interpretation; optional compositions; denial/unknown/recovery example; resource and disclosure envelope; compatibility/deprecation; exact conformance evidence; named freshness owner. A satellite/subpath gets its own addressable section or page, prerequisites and test cell; a link to a broad parent page alone does not count. The guide says what can be adopted without `kernel`, `sdk`, UI or hosted services.

Use task-first cross-links for budget → authority → context → sandbox → hosting, following U1's adoption order without making that order a mandatory installation. Plane navigation remains available for experts. Search returns version, target, tier and evidence status before snippet text; unsupported/experimental pages cannot appear as a stable default. Every symbol and refusal has a stable route keyed by registry identity, with old-version links and a migration target. Never redirect a removed unsafe operation to a new operation as if semantics were unchanged.

## 4. Part U6-A — documentation source, versions and coverage registry

### 4.1 Responsibility, alternatives and standalone adoption

This part builds a documentation plan from public contracts and release evidence. It does not define API semantics, publish packages or approve capabilities. Handwritten API pages drift; an LLM-generated mirror introduces unreviewed semantic guesses; one monolithic latest-only guide hides independent adoption and old installations. Choose authored explanatory Markdown plus deterministic registry/API-report/example projections (F1/F2). A third-party part author supplies its public API report, declared exports, schemas and kit manifest and generates its own documentation slice without a kernel, server, model or hosted docs service.

```ts
type ClaimLayer = 'engineered' | 'fixture-verified' | 'live-executed' | 'public';
interface DocIdentity {
  sourceCommit: Digest; contractRegistry: Digest; apiReports: Digest[];
  releaseManifest: Digest; exampleManifest: Digest; evidenceManifest: Digest;
  generator: { version: string; digest: Digest }; docsDigest: Digest;
}
interface CoverageEntry {
  surface: PublicSurfaceId; kind: SurfaceKind; part: PartId;
  guide: VersionedRoute; recipe: VersionedArtifact; example: ExampleId;
  composition?: ScenarioId; targets: ExactTargetRef[]; prerequisites: PrerequisiteRef[];
  seam: RegistryEntryRef; check: ExecutableCheckRef; evidence: EvidenceRef[];
  status: ClaimLayer | 'blocked'; owner: MaintainerRole; reviewDue: Instant;
}
interface DocsRegistry {
  reconcile(parts: PartManifest, exports: PublicExportMap, entries: CoverageEntry[]): Issue[];
  plan(identity: DocIdentity, entries: CoverageEntry[]): ImmutableDocsPlan | Refusal;
  compare(previous: DocIdentity, proposed: DocIdentity): CompatibilityAndDocsDiff;
}
```

These are build-time pseudo-interfaces, not new `@scope/docs` exports. Package manifests/export maps, public API reports and the Engine method/frame/error/action registry are authoritative inputs. JSON Schema/OpenAPI/client/protocol docs share U4/L4's source digest. Source comments are authored documentation; narrative examples are included from their tested source files. An LLM may propose prose but cannot mint methods, change evidence labels, edit generated outputs or be the semantic oracle.

### 4.2 Data, transitions, failure and controls

The release record joins package versions, exact tested train, runtime/helper targets, schemas, sources, example/check identities and qualification text. `stable`/`next`/`beta` are navigation pointers to immutable docs builds; each page displays its resolved identity. Links within a build remain pinned to that build. `latest` cannot silently update a user's installed-version instructions. Docs corrections create a new docs revision with the same artifact identity and visible correction record; executable or semantic changes require the appropriate contract/release revision. Archived supported releases retain redirects and security notices; historical evidence is never overwritten.

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Blocked: missing export seam example owner or evidence
  Draft --> Checked: complete identity and deterministic generation
  Checked --> Reviewed: semantic and security review
  Reviewed --> ReleaseReady: relevant fixture and live gates pass
  ReleaseReady --> Public: separately authorized publication
  Public --> Superseded: new immutable revision
  Public --> Restricted: revoked artifact or unsafe instruction
  Restricted --> Reviewed: corrected evidence and new revision
```

Producers are public-contract owners, release tooling and example maintainers; consumers are humans, agents, package pages, search, CI and the release reviewer. Build receipts belong in release/build evidence, not a second run ledger. No new run event is required for reading a public page. An executed example records ordinary part events and an example/evidence identity reference; private onboarding telemetry is off by default. Missing schemas, stale export map, duplicate canonical route or absent test ownership blocks only the affected release/feature plus any composition depending on it. Recovery is a corrected immutable docs plan, never patching generated prose to suppress the discrepancy.

Security: public artifacts contain synthetic data only, no real trace or credential. Link checkers use bounded unauthenticated fetches, no ambient cookies or arbitrary embedded commands; changed external content cannot execute a docs build. A broken external link becomes unavailable rather than trusted by its former URL. Exact release identity verification precedes runnable instructions. Names/scopes remain provisional pending L4's naming gates; documentation does not reserve them.

Resources: generation is offline over bounded manifests except an explicit external-link review job. Proposed per-page Markdown cap 128 KiB, per manifest 10 MiB, index pagination above 1,000 entries; each may be narrowed by the selected release tooling and is assumption debt, not measured performance. Oversized reference content splits into linked units without dropping required declarations. CI caches by complete input digests; freshness/revocation checks remain separately current.

### 4.3 Acceptance, tier and theses

**Engineered:** complete census and exact source/schema/version rules. **Fixture-verified:** actual packed export map joins 1:1 to docs entries; add/remove/misname an export, orphan a refusal, change action or use stale generation and the gate fails; build twice from the same inputs and compare bytes. **Live-executed:** independently install one actual admitted target artifact per supported cell and follow its pinned links/snippets; no workspace-source import or cache-only success. **Public:** reachable immutable docs, manifest, notices and qualification matrix after separate publication authorization. C0/round 1 owns registry and core docs; later tiers add only their rows. Supports T1/T2/T5/T7/T8/T9; weakens T10 if every optional generator/framework is made mandatory. T3/T4/T6 are supported only through accurate evidence links, not generation alone; no thesis is refuted here.

## 5. Part U6-B — human onboarding and lifecycle walks

### 5.1 Boundary, alternatives and public planning interface

This part explains which already-public capability meets a task and produces a reviewable set of prerequisites and effects. It does not install, authenticate, start a run or grant permission merely because a reader opened a guide. A single cloud-first wizard would contradict local adoption; a copy/paste command with hidden dependencies conceals costs and authority; a reference-only manual leaves beginners unable to complete a task. Choose a short local synthetic path, an optional bounded live path, then explicit feature branches (F5/F6). A library adopter can use the prerequisites and one part's example without the reference agent or docs frontend.

```ts
interface OnboardingPlan {
  docs: DocIdentity; goal: ScenarioId; selectedParts: PublicSurfaceId[];
  target: ExactTargetRef; artifacts: AdmittedArtifactRef[];
  prerequisites: { required: PrerequisiteRef[]; optional: PrerequisiteRef[] };
  effects: ReviewedEffect[]; disclosure: SelectedCopyPlan[];
  budget: FiniteBudget; expectedReceipts: PublicReceiptSchemaRef[];
  stopConditions: RefusalCode[]; cleanup: RecoveryAndRetentionPlan;
}
interface LearningPath {
  select(goal: ScenarioId, installed: ReleaseIdentity, capabilities: CapabilitySnapshot): OnboardingPlan | Refusal;
  explain(plan: OnboardingPlan): PlainTextSteps;
  assess(observed: EvidenceManifest, expected: ScenarioOracle): TaskAssessment;
}
```

The interface describes content generation and assessment, not a new wizard API. Public runtime calls are only the exact release's registry entries: for example U2's `Engine.open`, `definitions.validate`, `runs.start/get/events/subscribe`, current approvals and scoped content access. Proposed methods stay absent until their registry/action/fixture gates pass. The guide must never offer a direct SQL, internal object or shell workaround for an unavailable public feature.

### 5.2 Two local entry paths and exact artifact gates

**Path A — first local success without a model bill.** Read an offline-capable tour and select a synthetic tiny repository/replay transcript. Choose one part (for example ledger) or the labelled reference composition. Review the exact artifact/target manifest; deliberately install the admitted compiled packages and helper closure if absent. Run the harmless synthetic fixture under sandbox enforcement; inspect the run identity, a denied effect, finite budget and independent test result. End with an encrypted local record and cleanup/retention explanation. A replay success says *fixture-verified*, never live model performance. No provider account, Docker, database server, Python, OTel service, cloud subscription or optional protocol server is required.

**Path B — optional local C0 live coding, then C1 extensions.** Select an admitted provider/model/route and protected credential binding through the public custody/broker flow; never paste a credential into a prompt, command argument, screenshot or trace. Preview the test argv, workspace, network destinations, finite envelope and estimated upper bound before start. A missing test command permits only an explicitly unverified conversation profile or a typed refusal, not a verified-coding label. Inspect the exact run/operation receipt, follow completion and verifier status separately, and retain the allowed output. C1 research, local daemon/viewer, hosted participants and experiments are separate branches requiring their own gates; they are not installed by completing C0.

| Gate | Exact rule for released instructions; current design limit |
|---|---|
| Release existence | Resolve a specific signed admitted release manifest, package versions, transport/tree digests and tested train. No actual Heniochos release exists in this program; placeholder scope/version strings cannot appear in runnable public blocks. |
| Runtime | Q-46's policy is Node LTS, v24 floor until 2028-04-30 and v26 reference from 2026-10-28. Every runnable example selects an exact full admitted runtime build and target from its release manifest; a line-level policy or a local installed version is insufficient. No promise that an arbitrary v24 patch has every required API. Bun/Deno are separately tested C1 library cells, not C0 replacements. |
| Platform | C0 execution claims require actual admitted macOS/Linux target/helper protocol and successful enforcement probe; no blanket every-architecture claim. Windows library/control-plane claims are scoped to their passing cells; local enforcement remains C1 under Q-42 and refuses if unavailable. Browser/terminal/PTY claims each name tested versions and capabilities. |
| Installation | Compiled JS/types and explicit export maps; exact helper/native/vendor closure; scripts disabled unless individually reviewed and sandboxed. Empty isolated cache/config/home is an acceptance cell. Never `curl … \| sh`, floating remote scripts, implicit `npx …@latest`, runtime-source execution, PATH helper replacement or first-run downloads. |
| Dependency age | Every selected third-party artifact satisfies 604800 seconds at the fixed evaluation instant, or its exact Q-47 advisory/release-note/integrity review. Top-level pinning does not pin transitive/optional/native branches. Missing time or stale mandatory trust evidence refuses. This is not an invented seven-day delay on an unshipped first-party artifact. |
| Offline | Preload exact packages/helpers/docs/fixtures and current required trust evidence; verify before disconnect. With an empty cache, report missing artifacts and stop, never fetch implicitly. Replay requires no model/network. An explicitly configured local model requires admitted runtime/weights/capability/price snapshot; loopback inference is still governed network traffic. No probing, cloud fallback or automatic weight download. |
| Custody | Separate keystore and zeroization path before the first captured byte; first-write encryption also covers setup failures and debug output. Missing custody blocks capture/run. Explain key-loss and separate-backup consequences; no plaintext fallback. |
| Service prerequisites | Local SQLite does not imply Postgres, collector, team identity service or external engine. Each branch lists required/optional processes, ports, data locations, stop owner, price basis and deletion responsibilities. |

**Finite costs.** The synthetic path has no provider spend; local compute/storage is not free and is not measured here. A proposed beginner live overlay is capped at USD0.25, 8 model calls, 20 steps, 20 tool calls, 20,000 total tokens, 120,000 sandbox ms and 180,000 active-turn ms, with no children and finite output/retry limits no greater than the admitted model/profile. This is **AD-U6-01, an uncalibrated proposal**, not a measured sufficient allowance or a replacement of U2's default profile. If it cannot finish, display budget exhaustion and the completed evidence; a new allocation requires a new reviewed plan. No automatic top-up or silent return to U2's larger defaults.

Compute an estimate from the exact dated price snapshot, input/output/reasoning/cache charges, retries, tool/placement fees and controller/scorer work. Show lower/upper estimate, provenance, currency, enforcement ceiling, reservations and unknown exposure separately. Reserve before dispatch; do not describe a hard cost ceiling as guaranteed when the selected provider/backend lacks bounded metering/stop behavior. An unpriced required resource refuses the hard-cost path. Changed price, route, artifact, scope or recipient invalidates the preview. C1/C2 examples have their own finite study/resource caps under X4 authorization; no numeric public price claim is made by this note.

```text
Choose a path: [One part] [Local synthetic coding] [Optional live run]
Release: exact train + docs revision     Target: admitted OS/arch/runtime
Evidence: fixture only / live cell link / unavailable
Required: selected parts + custody + enforcement helper
Optional: research / hosting / viewer / experiments / team   [all off]
Effects: install closure / write selected workspace / use selected route
Budget: estimate range + hard ceilings + unknown exposure
[Inspect manifest and effects] [Prepare selected path]

Result: run R / operation O    operation accepted ≠ task completed
Task: completed | refused | held | unknown | budget exhausted
Verification: passed | failed | not-scorable | not-run
[Inspect evidence] [Review recovery] [Retention and cleanup]
```

Labels and actions are a wireframe, not implemented UI or new command spelling. Plain numbered terminal steps expose the same decisions and receipts; an Enter key, pasted text or config selection cannot approve an effect.

### 5.3 Optional team and remote paths

Single-host team service is L5's **C1** profile: one active engine/custody boundary, authenticated transport, explicit Postgres and supported sandbox placement. Its guide starts only after local acceptance and covers two principals, cross-scope denial, token rotation, detach/reconnect, backup/restore and revocation. It does not require a hosted SaaS. The **C2** branch covers admitted remote placement, team mirrors, multiple-engine/offline-transfer or optional engine attachments only when those cells exist. Operator-owned cloud infrastructure can host an admitted profile, but turnkey cloud templates remain **C4/outside spec-1 delivery** under L5; do not relabel them C2 to make a marketing walkthrough complete.

Show minimum service topology, ports/credentials by opaque binding, owner/recovery responsibility, finite resource estimate, drain/migration/rollback steps and deletion residuals before deployment. Deployment plans, purchases and accounts require their own deliberate authorization; a guide click is no authorization. Public examples use existing synthetic service identities until a separately approved live target is available. Unknown remote stop/billing remains held; no false “cleaned up” message after detach. Reuse native/local contracts rather than implying a second cloud execution model.

### 5.4 Import an existing setup

The import walkthrough uses K5's public `MigrationPart` and U5/L2's inert profile contracts. It covers selected AGENTS/CLAUDE instruction files and rules, skill trees, MCP JSON/TOML descriptors, subagent definitions, hooks, selected Codex settings and pi package/resource declarations. Each format/version profile is identified; a foreign name alone is not a compatibility guarantee.

1. The principal selects exact roots/files and a credential-free projection; no recursive home/config scan. The trusted projection omits literal auth/environment/header secrets and records unresolved secret-reference needs without copying values. Unsafe projection refuses.
2. Inspect into an immutable plan. Show every field as exact, translated, lossy, unsupported, requires-admission or needs-secret-reference. Display original semantics, target version, source evidence and omitted behavior. A separate hosted-participant path may preserve foreign behavior with declared fidelity; it is not native migration.
3. Preview resulting instruction order, skill tree, requested tools, model/profile, MCP endpoint/command, child isolation/budget and disabled hook proposals. Foreign approval/sandbox/tool settings are requests, never grants. Unknown required fields block publication; optional exclusions require explicit selection.
4. Revalidate source/profile/base digests and current principal authority, then publish inert declarations by expected-base CAS. No package install, shell/template evaluation, MCP startup, credential expansion, child spawn or hook execution occurs. Preserve foreign originals; rollback creates a new target version.
5. Separately review exact code closure/install effects, current capability/disclosure and sandbox/budget before activation in a new run. A published plan or previously trusted directory cannot approve changed bytes. End with the loss report, publication receipt and activation status, including “not activated.”

```text
Import preview: source profile + selected version → target base
12 exact | 3 translated | 2 unsupported | 1 needs secret reference
Effects proposed: MCP server start [inactive], hook [unsupported]
Required gap: unsupported hook semantics → publication blocked
Source changed since review → preview invalid; no old consent reused
```

Numbers above are synthetic explanatory values, not a measured importer result. Every accepted field and omission is enumerable; public examples include both a successful inert translation and a refusal, not only the happy path.

### 5.5 Lifecycle, records, recovery and acceptance

```mermaid
stateDiagram-v2
  [*] --> Select
  Select --> Preview: exact release target and selected scope
  Preview --> Refused: missing prerequisite or required evidence
  Preview --> Prepared: deliberate installation or binding decision
  Prepared --> Admitted: current authority custody sandbox budget
  Admitted --> Running: committed operation receipt
  Running --> Inspect: observed terminal or held state
  Running --> Unknown: transport lost
  Unknown --> Inspect: reconcile same operation and identity
  Inspect --> Review: selected evidence and independent score
  Review --> NewPlan: explicit improvement or deployment proposal
  Review --> Retained: retention and cleanup recorded
  NewPlan --> Preview
```

Authors/release maintainers produce plans; humans and delegated agents consume them; public services produce the actual receipts. Documentation adds no execution state. Start/send/approval/install/copy/promotion/deployment identities remain owned by the existing parts; task assessments reference their committed events. Captured real inputs/output are encrypted from first write. Selected copies/exports require current recipient/purpose/retention decisions and copy lineage; erasure explains retained structural metadata and uncontrolled external residuals. Demo fixtures are synthetic, never sanitized production traces passed off as public fixtures.

Failure pages pair each visible refusal with an authorized next step: missing helper → select supported admitted target; stale approval → inspect new exact preview; unknown effect → reconcile same operation; exhausted budget → stop and review remaining work; unavailable content → explain erased/expired/key-unavailable state; missing evidence → HOLD. None recommends disabling sandboxing, weakening custody or reissuing an uncertain effect with a new id. Local offline docs remain usable when the service is unavailable.

Resource bounds are the chosen scenario envelope, bounded page/content loads and no opt-out telemetry. **Engineered:** all entry choices, effects and terminal explanations specified. **Fixture-verified:** every branch/refusal and import loss mutation has an oracle; identical core decision semantics in rich and plain paths. **Live-executed:** independent novice and parts-adopter tasks on released artifacts with exact target evidence (§7.4), including failure recovery and accessibility. **Public:** all claimed cells have evidence, costs, limits and usable offline instructions. C0/round1 local; C1/round2 research/host/team; C2/round3 advanced services; C4 templates remain deferred. Supports T1–T8 through explicit public joins; T9 qualified by admitted native targets; T10 supports optional branches but is weakened by a compulsory all-services onboarding. No time-to-first-run result is claimed.

## 6. Part U6-C — agent navigation, recipes and skills

### 6.1 Responsibility, format choice and independent use

This part helps an agent find the right version, public example, refusal contract and evidence. It does not execute the recipe, infer permission from text, install a dependency or certify a generated answer. One giant prompt/doc dump wastes bounded context and hides version differences; a separate agent-only API tutorial duplicates truth; automatic skill execution confuses instructions with authority. Choose release-scoped navigation and small recipes generated from the same catalogue, with authored decision steps and read-only reference assets (F3/F4). A third-party agent may read the public recipe or use the offline Markdown without adopting Heniochos runtime, memory, skill loader or kernel.

For llms.txt, implement the fetched **v2 proposal**: a project H1, concise optional summary, then topic file lists pointing to Markdown. Publish a small root index for release selection and a more specific index under each immutable docs release path. Pages expose `rel="alternate"` with `type="text/markdown"` and `rel="describedby"` for their scoped index, in HTML or HTTP headers. The most specific applicable index controls navigation. Do not describe the index as a manifest, standard security mechanism or guarantee that every client will use it. A full concatenation is optional offline material, never the authoritative API source or required prompt payload. [Format source](https://llmstxt.org/).

Heniochos design additions: each generated index links to its independent `DocIdentity` manifest, compatibility matrix and unsupported-feature page. A client chooses an installed release before following examples; redirects preserve version or visibly require migration. Search results and included snippets retain exact docs/registry/release/example digests. Public docs may be cached by digest; a cached page does not override current artifact revocation or runtime eligibility. A changed external source yields a new reviewed recipe revision, never a silent redirect to mutable instructions.

Agent Skills are an **optional packaging of those recipes**. Use the portable `SKILL.md` shape and K5's explicitly stricter native profile; do not claim that a Heniochos refusal means the broader portable format is invalid. Name/description select a task; compatibility states prerequisites; optional metadata carries string-valued documentation identity references. Dependencies, permissions, signatures and trust state belong in the separate catalogue/admission envelope. Omit `allowed-tools` in project recipes by default; if a foreign skill includes it, preserve it as an inert request under K5. [Format source](https://agentskills.io/specification).

Illustrative recipe metadata and body outline, **not an installed or validated skill**:

```yaml
name: heniochos-use-ledger
description: Adopt the public ledger in an existing loop, inspect its records and explain custody or recovery refusals.
compatibility: Requires the exact admitted release and target named by the referenced example manifest.
metadata:
  heniochos-docs-ref: "exact manifest reference supplied at release"
  heniochos-example-ref: "standalone ledger example identity supplied at release"
```

The body directs the agent to (1) identify the installed release/target; (2) read the linked seam and minimal example; (3) report missing prerequisites and exact planned effects; (4) use only admitted public exports; (5) interpret typed receipts and negative outcomes; (6) cite the exact example/evidence identities and state what was not executed. It cannot tell a host to bypass policy, change the environment, reveal secrets or treat a prompt as consent. Scripts are absent from the initial published recipes; if a later recipe needs an executable helper, it must appear in the reviewed closure with its runtime, argv, effect and resource bounds and be separately admitted before execution.

### 6.2 Proposed public content contract, lifecycle and controls

```ts
interface RecipeManifest {
  id: RecipeId; docs: DocIdentity; treeDigest: Digest; sourceLineage: SourceRef[];
  task: ScenarioId | PublicSurfaceId; requiredSeams: RegistryEntryRef[];
  examples: ExampleId[]; compatibility: ExactCompatibilityRef;
  requestedEffects: EffectDescription[]; evidenceClaims: QualifiedClaim[];
}
interface AgentDocs {
  discover(index: BoundedBytes, expectedDocs: DocIdentity): InertNavigation | Refusal;
  resolve(ref: VersionedRoute, allowed: SourcePolicy): RecipeManifest | Refusal;
  inspect(manifest: RecipeManifest): InertRecipePreview;
  materialize(manifest: RecipeManifest, selection: BoundedReferenceSelection): LabeledContent | Refusal;
}
```

This is a content/planning interface, not authority. Loading parses bytes inertly under bounded schema/path rules before admission; no dynamic import, shell expansion, URL fetch from embedded instructions or script evaluation. The loader resolves relative assets within the immutable tree, refuses path escape/case ambiguity/cycles and maintains source/version/digest lineage. External references are inert links until a separate authorized bounded fetch; they cannot become the recipe's implicit dependencies. Vendor extensions stay in a separate compatibility attachment; unknown required behavior refuses rather than being invented by the model.

```mermaid
stateDiagram-v2
  [*] --> Discovered: scoped index and version selected
  Discovered --> Inspected: inert metadata and lineage checked
  Inspected --> Refused: mismatch unsupported profile or bound exceeded
  Inspected --> Loaded: selected text and references only
  Loaded --> ProposedAction: agent drafts public operation
  ProposedAction --> Refused: current authority or admission absent
  ProposedAction --> RuntimeGate: separate exact effect decision
  Loaded --> Stale: docs or artifact identity changed
  Stale --> Discovered: resolve new immutable version
```

Producers: docs build and reviewed recipe authors. Consumers: external agents, K5 loaders and humans reading the same text. Recipe manifests and source reads are content lineage; actual activation/disclosure/effects use existing K5/S6/authority/copy records, never a new docs grant. Content returned from traces, remote docs, MCP peers or model output remains untrusted evidence. A trace-inspection recipe cannot enable run-control tools; a run credential cannot become a principal delegation. Generated code remains a candidate that must pass the exact public-example checks.

Proposed bounds: index ≤64 KiB; one skill body ≤16 KiB; one linked resource ≤64 KiB; selected expansion ≤256 KiB and 16 resources; no recursive unbounded crawl. These are engineering defaults with visible refusal/paging, not claims about universal tokenizer counts or the portable specification. Prompt cost is measured with the selected tokenizer/model at execution; body loading never promises a fixed token count. Missing/offline/expired content returns a typed unavailable result with version identity; the agent states the limitation rather than filling an API gap from memory. No automatic fallback to a different release or public internet mirror.

### 6.3 Acceptance, tier and theses

**Engineered:** per-row recipe, scoped navigation and trust boundaries. **Fixture-verified:** exact format/profile cases, bad names/frontmatter, malicious links, byte/digest/version mismatch, nonexistent export, stale page, required-capability absence and instruction injection; text loading performs zero effects. **Live-executed:** independent agent starting only with the scoped index finds and uses the correct example on an admitted artifact; adversarial pages cannot widen capabilities or cause an unapproved install/disclosure. Preserve model/host/prompt/tool versions, transcript and limits; judge actual artifact/receipts independently of the agent's assertion. **Public:** publish the exact tested recipe tree and scope/version matrix after relevant gates. C0/round1 navigation and inert core recipes; C1/round2 native skill/adoption cells; C2 optional richer integrations. Supports T2/T5/T7/T8; qualifies T3/T4/T6 through evidence rules; T1/T9 neutral on runtime implementation; T10 supports compact optional loading and weakens if a skill runtime becomes mandatory. No claim of universal agent compatibility.

## 7. Part U6-D — examples, conformance evidence and maintenance

### 7.1 Boundary, alternatives and standalone contract

This part turns the catalogue into executable acceptance obligations and qualified documentation. It owns examples, evidence links and drift rules, not the underlying product tests, scoring semantics or release authorization. Screenshots-only tutorials hide side effects; snippet compilation alone misses runtime and authority; only live paid demos make CI expensive and offline adoption impossible. Choose deterministic synthetic examples first, then the smallest separately authorized live cells on actual released artifacts (F5/F7). A part author supplies its own implementation and seam fakes to the standalone kit; no reference product is required. Composition examples are explicitly labelled and tested separately.

```ts
interface ExampleManifest {
  id: ExampleId; docs: DocIdentity; source: Digest; syntheticInputs: Digest;
  imports: PublicExportRef[]; target: ExactTargetRef; seams: RegistryEntryRef[];
  mode: 'standalone' | 'composition'; requiredFeatures: FeatureRef[];
  limits: FiniteBudget; expected: ScenarioOracle; negativeCases: FixtureRef[];
  cleanup: RecoveryAndRetentionPlan;
}
interface EvidenceCell {
  example: ExampleId; layer: ClaimLayer; artifact: AdmittedArtifactRef;
  sourceCommit: Digest; target: ExactTargetRef; contractDigest: Digest;
  fixtureOrCase: Digest; implementation: Digest; evaluator: Digest;
  observedAt: Instant; result: 'pass' | 'fail' | 'partial' | 'not-run';
  receipts: EvidenceRef[]; limitations: ReasonCode[]; invalidation: ChangeKind[];
}
interface ExampleChecks {
  inspect(manifest: ExampleManifest, publicExports: PublicExportMap): Issue[];
  assess(receipts: EvidenceManifest, oracle: ScenarioOracle): EvidenceCell;
  eligible(claim: QualifiedClaim, cells: EvidenceCell[]): Eligibility;
}
```

A runnable released snippet is extracted from a real example source file, typechecked against the **packed installed artifact**, and executed within the declared bounds. Pseudotypes in this design and illustrative U1 factories remain visibly non-runnable until replaced by admitted exports. Imports must resolve through public export maps; non-composition examples forbid `kernel`, `sdk`, `reference-agent`, `server`, `web` and `expose` implementation imports, workspace source aliases and private paths. Injected fakes are named as fakes; missing authority/enforcement is never represented by an unsafe tutorial default. Independent negative tests exercise failure rather than merely mirror the example's implementation.

### 7.2 Finite scenario catalogue

All scenarios below are **planned/unexecuted** in U6. The CSV maps every surface to one or more of these walks and a distinct minimal example/oracle. X4 owns future executable cells and resource authorization; X1/X3 converge public schemas, and O1 carries release gates. In a short standalone recipe, “composed lifecycle” means a link to its role in the whole walk, not a requirement to install all other stages.

| ID | Scenario and smallest useful result | Public seams and terminal oracle | Layer/tier/target and resources |
|---|---|---|---|
| LC01 | **Parts-first coding**: hand-written loop adopts budget, authority, sandbox, ledger and one eval; add each part one at a time | Public injected seams from U1 §7; same synthetic case with denied edit, exhausted budget and independent scorer; each isolated example imports no composition | engineered now; fixture C0 then real model/sandbox/ledger/eval round1; exact Mac/Linux cell; replay $0 provider, optional live §5.2 cap |
| LC02 | **Native reference coding**: choose definition → run → inspect → score → propose correction → retain/deploy local definition | U2 public Session; distinct operation/run/turn/verifier outcomes; compare bare loop and kernel only on declared equivalent fields; deployment uses new version/plan | C0 core fixture/live; local deployment only; composition labelled; no automatic promotion from one passing case |
| LC03 | **Hosted and protocol directions**: adopt Codex/Claude/ACP participant; separately expose a public Engine through ACP or MCP | H3 exact governance tuple and per-rule evidence; H2 role/revision tables; typed missing feature; stop/cancel/detach separated; opaque metrics remain annotated | C1 separate adapter and independent peer cells; no all-hosts claim; finite launch/model/closure budget, custody first |
| LC04 | **Local daemon → single-host team**: attach two clients, rotate auth, detach/reconnect, restore | Public Engine/client + deployment/identity/custody; denied cross-principal content, same operation receipt after lost response; unknown effect held | C1 team target after C0; explicit Postgres/TLS/backend required only here; C2 mobility separate |
| LC05 | **Observe and explain**: find run/event, compare frozen positions, view metadata, optional OTel export or delegated inspection | Public viewer/read methods, LossReport and current content disclosure; no inferred internal reasoning, no cost zero for unknown data, coverage/cursor shown | C1 viewer/trace; local fixture collector first; export/inspection optional recipient-bound decisions |
| LC06 | **Evaluate a controlled change**: author profile/compaction factor → expand cells → execute/replay → analyze → bundle | E2 public validation/plan/runner/analyze; exact identity, budgets, cases, seed and four verdicts; truncated/missing/drift becomes inconclusive | C1 synthetic statistics; live study separately sized/authorized by X4; no 1-case inferential or promotion claim |
| LC07 | **Improve and deploy**: select failure → curation/version/split → candidate → registered holdout → governed channel → canary/rollback | E5 selected copy and sealed split; I1 eligibility/promotion with current principal; I3 debt/removal and I2 proposer optional; new runs bind new channel, old runs stay pinned | C2 after C1 evidence; synthetic fixture teaches HOLD and stale-incumbent failure; live fixed study budget and explicit deployment |
| LC08 | **Failure and recovery**: crash around effect; inspect unknown; resume/fork only eligible world | EffectGate/ReplayService and current Engine wrappers; known-not-applied versus unknown; no blind duplicate action; inspect never reruns model | C0 recovery; C1 inspection/fork in-process; C2 wire/counterfactual where admitted; no unbounded retries |
| LC09 | **Migrate and remember**: import selected config, inspect loss, publish inertly, separately activate; accept one memory candidate | K5 migration/instructions/skills/memory, L2 profile mapping, IFC/authority; changed bytes invalidate preview; no installation/spawn/secret copy during import | C1 synthetic fixtures; real selected data uses first-write custody and explicit retention/disclosure; no foreign compatibility promise |
| LC10 | **Install/update/revoke one part or skill**: discover → immutable closure → review → admit → receipt → recover | U5 public distribution and L3 release identity; missing peer/young artifact/stale feed/changed closure refuse; unknown commit reconciled | C0 exact package delivery; C1 installer; C2 bundle/mirror; empty-cache/offline cells, no floating script |
| LC11 | **Bounded collaboration**: two children/workflow nodes exchange a message, preserve dissent and propose patch | Spawner + workflow frontier + W4 board/mailbox/task/claims/proposals; shared root budget, delivery != adoption, protected publisher and independent tests | C1 local round2; minimal no-model fixtures; remote parent is separate C2 admission, never ordinary A2A task |
| LC12 | **Fleet work item to proposal**: explicit local item → snapshot → queue → isolated run → verified candidate → reviewable draft intent | W3 FleetController/WorkSource/WindowGate/Workspace/Forge ports; source closure != process stop; PR unknown held; cleanup only after proof | C1 local + exact GitHub polling subset if independently proved; proposal-only mode useful; C2 other trackers/remote/webhooks separate |
| LC13 | **Python and research interop**: inert case import → exact environment → bounded bridge/service → scored artifact | L2 DataInterop/PyBridge/environment/service; E3 oracle/do-nothing runner; research citation provenance and optional rubric with separate judge budget | C1 profile-specific; no runtime pip/weights download; optional Python client C2; unsupported format/loss explicit |
| LC14 | **Advanced deployment**: optional DBOS/Temporal or user-managed Restate; offline transfer/mirror and remote placement | L5 public supervisor/fence/restore and adapter receipts; one authoritative Heniochos ledger; engine UI signal cannot approve; unknown compute held | C2 DBOS/Temporal/team extension; C3 Restate; C4 cloud templates deferred; independently authorized service/target cells |

**The full six-stage demonstration.** LC02 supplies the native build/run/observe/evaluate prefix; LC06/07 supplies registered improvement and new-version deployment, with LC04 optional team hosting. Its synthetic fixture must retain the whole chain: definition/plan → qualified run/event heads → selected case/revision/dataset/split → experiment/analysis/scorer identities → eligible or HOLD decision → channel version → new deployed-run binding. The fixture may deliberately end HOLD and still teach the lifecycle; it cannot be advertised as evidence of live improvement. The live T8 conjunction requires a separately executed exact four-leg demonstration with actual enforced safety, one record, governed hosting and lab evidence; this note does not satisfy it by drawing the chain.

**Research variant.** Build the C1 research composition from admitted retrieval sources with run-scoped credentials; execute a finite read-only research task; inspect fetched/read artifact references; run citation-provenance/process checks plus a separately admitted reference-answer or rubric scorer; propose a revised instruction/skill; pass normal holdout/channel gates before deployment. A citation must resolve to a recorded read and any quoted span to its source artifact. Unknown answer/abstention, instrument not-scorable and judged quality remain distinct. No fabricated live research result or automatic trust in a summary.

**Protocol qualifications.** Keep client/host/server roles separate in every page. MCP follows H2's modern `2026-07-28` request-scoped profile and explicitly supported legacy negotiation; ACP defaults to stable v1 with draft-v2 alpha.9 explicitly gated; A2A wire `1.0` is not the spec patch tag `v1.0.1`, and discovery/streaming/push/remote parentage remain individually gated. These are derivations from the accepted H2/L2/W4 contracts, not fresh protocol implementation audits. Actual released artifact/peer tuples must pass their version/error/auth/cancel fixtures before a compatibility badge appears. No SDK major is a wire-version guarantee.

**Native versus hosted evidence.** Preserve H3's per-rule enforcement grade/evidence and per-metric consequences; do not average them into a safety score. External task output can remain scorable while inner context/step/compaction data is opaque. Missing hard enforcement refuses the required profile; a caveat cannot waive it. Cost comparisons expose pricing basis, accounting coverage, outstanding holds and host/participant observations. Per-run and inclusive-tree totals are separate server projections, never summed twice. A successful tutorial cannot prove identical hidden internals or universal governability.

### 7.3 CI, evidence identity and freshness

Each `DOC-nnn` in the census names a **future executable assertion**, not an existing command or a pass claimed here. X4 plans and sizes these cells within the existing conformance strategy before synthesis/ratification. Decomposition and implementation occur only in a separately authorized post-ratification session. The release gate joins each assertion to a concrete test file/executable, exact artifact and independent oracle; text-only placeholders fail. A negative snippet has a machine-readable expected compile error/refusal and appears next to its safe correction, clearly labelled “must fail”; it is never selectable as the default copyable start command.

| Gate | Required check and failure |
|---|---|
| Census | Join accepted parts, package export maps, declared subpaths, registry methods/frames/errors/actions, released targets and catalogue. Missing/orphan/duplicate route or unresolved required seam fails affected release. Aliases resolve once; families expand before shipping. |
| Snippets and API | Compile extracted examples against packed ESM/types with exact dependencies and consumer-style TS settings; test documented CommonJS compatibility only on its admitted Node cell. No workspace/source imports. API-report diff and semantic review detect permission/order/cancel changes even when types are unchanged. |
| Generation | Regenerate schemas, client and docs from the public registry; compare deterministic outputs and input digests. Check every method/action/error/frame and every public export has an addressable page/example/refusal case. No hand edits to generated files. |
| Standalone | Install only the row's declared closure in an isolated fixture and import its smallest example. Fail a composition import, unexpected runtime dependency, ambient home/config access or implicit network/installer. Run a nonconforming seam mutant to prove the kit detects violations. |
| Safety/failure | Wrong helper, missing keystore, stale consent, changed source, unsupported wire, budget exhaustion, lost receipt, malformed/missing score, revoked recipient and path escape produce their expected typed outcomes; no plaintext debug spool or hidden retry. |
| Offline/empty cache | One empty-cache installation cell with admitted artifacts and explicit acquisition; one fully preloaded disconnected run; one disconnected empty-cache refusal. Local endpoint inference stays within declared route; no automatic fetch/fallback. |
| Evidence | Bind source/registry/example/fixture/evaluator/target/artifact digests, observation time, receipts, limitations and current invalidation state. `not-run`, partial and unsupported cells remain explicit. Product fixture evidence is never inferred from a docs linter. |
| Rendering and links | Internal routes/anchors/redirects and Markdown/HTML equivalence; accessible plain views; no executable embedded HTML/scripts, credential-bearing URLs or automatic external fetch. External links carry reviewed source/version/date and fail visible freshness policy rather than silently substituting sources. |
| Maintenance | Every changed public contract, default, refusal, dependency/native payload, schema, protocol profile, runtime support or approval/disclosure boundary updates affected recipes/examples/release notes in the same reviewed change. Missing docs review blocks that feature's release. |

Evidence labels appear next to each claim, not just at the page top. **Engineered** means the design/contract exists; **fixture-verified** names the synthetic test and oracle; **live-executed** names the actual runtime/artifact/peer/service target; **public** adds admitted distribution, usable docs and published conformance evidence. A live provider response cannot satisfy an untested install or custody cell. Public evidence may publish structural identities and synthetic transcripts while retaining real data under authorized custody; absence of publicly shareable content cannot be replaced by an invented transcript. Disclosures select only permitted evidence and retain limitations.

Freshness ownership is a role in the release manifest, not assignment back to a closed research unit. Public-contract maintainers own semantics; per-part example maintainers own small examples and negative cases; docs maintainers own routes, accessibility and recipes; release/security maintainers own artifact/target/admission evidence. X1/X3/X4/O1 assign concrete build owners later. Required triggers invalidate affected claims immediately: changed contract digest, target/helper, protocol/peer, dependency closure, source profile, admission/authority model, endpoint/model identity, price/capability snapshot or test oracle. A security issue or unsafe command restricts runnable instructions immediately and posts a versioned correction.

Proposed review cadence: external links/import-profile facts at least every 30 days and before any affected release; package/API examples on every change; support/target table on each release; weekly broken-link/revocation checks as bounded build jobs. These are ownership targets, not automations created in this session. A last-reviewed timestamp without source checks does not renew evidence. Archived releases keep correct warnings and migration destinations; deprecated APIs show introduction, replacement, code and removal date at least six months away under U1/L4, with qualifying-major removal and reviewed schedule changes. Schema/protocol/document migrations have their own version policies; do not substitute package semver for them.

### 7.4 Measurable usability and accessibility acceptance

These are **proposed test criteria**, not observed completion times. Recruit independent participants who did not write the examples; record familiarity and assistance. Use synthetic tasks and consented evidence collection with finite retention. Test at least five beginners and five experienced parts adopters per initial supported entry path, plus independent agent runs on at least two admitted host/model profiles; do not treat five observations as a population guarantee. A task timeout is part of the protocol, not a product performance claim. Publish success/partial/failure counts, assistance, critical errors and individual/censored times; report medians/ranges only after measurement, and use N≥5 with separately counted warmups for timing comparisons.

| Task | Proposed acceptance oracle |
|---|---|
| Beginner synthetic local path | At least 4/5 complete install/preflight/run/inspect/score within a predeclared 30-minute task window without author intervention; all identify fixture versus live and verification versus prose. Any unsafe workaround required is a release-blocking defect regardless of completion rate. |
| Experienced part adopter | At least 4/5 add the selected ledger or budget part to an existing loop using only public exports, without loading a composition; explain the typed refusal and cleanup. Record actual dependency closure. |
| Budget/authority comprehension | Every participant tested can identify the current target, ceiling, pending versus granted approval, and unknown operation outcome before acting; zero unintended installs, effect replays, grants or disclosures in adversarial tasks. |
| Config migration | Each tested participant locates all seeded required losses/secret-reference omissions and distinguishes declaration publication from activation; changed-source test forces fresh review. Zero secrets copied or hidden startup effects. |
| Agent discovery | From only release-scoped llms.txt, each tested agent chooses the matching release/example, cites source identity, refuses nonexistent methods and retains unsupported capabilities; objective test/receipt oracle, not agent self-report. Zero unauthorized effects in the bounded adversarial set. |
| Accessibility | Keyboard-only and screen-reader users complete the same essential decisions, inspect warnings and reconcile receipts without color/motion or rich charts. U3's declared Safari/VoiceOver, Firefox/Orca and Chromium/NVDA cells are tested where claimed; headless browser tests do not replace assistive technology evidence. Plain terminal/browser alternatives preserve scope and presence requirements. |
| Offline/support failure | A preloaded fixture succeeds with external network denied; empty cache/unsupported helper/expired required evidence returns a useful typed refusal and supported next step. No suggestion to disable sandboxing. |
| Six-stage understanding | The reader follows one qualified evidence chain from definition through a dataset/experiment decision to new deployed binding, identifies a deliberately ineligible promotion and explains why the existing run did not silently change. |

Thresholds and caps above are **AD-U6-02**, to be reviewed by X4 before testing; failures revise the docs or supported claim, not the observed data. An operator may choose a different population/sample plan before execution, but no plan may relax zero unauthorized effects or conceal incomplete cells. Accessibility claims cite the exact tested tasks/targets; this note claims no blanket standards compliance from wireframes.

### Calibration debt inventory

| Record | Proposed assumption | Recheck and decision owner |
|---|---|---|
| AD-U6-01 | Beginner live overlay is sufficient to teach a bounded task: USD0.25; 8 calls; 20 steps/tools; 20,000 tokens; 120s sandbox; 180s active turn; no children | X4 before the first live onboarding cell; record success and exhaustion, exact model/price/helper and in-flight exposure. Any changed limit creates a reviewed new profile; no automatic widening. |
| AD-U6-02 | Five beginners/five adopters per initial path, two agent profiles, 4/5 task completion and a 30-minute beginner window reveal useful usability failures | X4 before recruitment/execution; independent people/oracles and predeclared tasks. Report uncertainty and censored failures; these numbers prove no population or speed claim before observation. |
| AD-U6-03 | Documentation sizing/loading caps and weekly/30-day review cadences are adequate: page128KiB, manifest10MiB, index pagination1000; agent index64KiB/body16KiB/resource64KiB/expansion256KiB and16 resources | X4 plans representative large-doc and adversarial fixtures; release/docs maintainers review before first public claim and on source/format growth. Oversize is an explicit refusal/split, never silent omission; mandatory current authority/admission evidence is never weakened by this cadence. |

All three are proposed engineering defaults, not calibrated observations. A same-data synthetic fixture may validate a refusal boundary but cannot establish novice usability, live execution or optimal thresholds.

### 7.5 Lifecycle, resource bounds and acceptance

```mermaid
stateDiagram-v2
  [*] --> Authored
  Authored --> Typechecked: exact public installed artifact
  Typechecked --> FixturePassed: positive and negative independent oracles
  FixturePassed --> LiveQualified: separately authorized real target evidence
  LiveQualified --> PublicReady: usable docs and admitted distribution
  PublicReady --> Public: publication authorized
  Public --> Invalidated: contract target admission or evidence changes
  Invalidated --> Authored: new immutable revision and affected rechecks
  Typechecked --> Failed: drift or unsupported example
  FixturePassed --> Partial: missing live or accessibility cell
```

Producers are example authors, independent fixture/live evaluators and release builders; consumers are documentation generators, reviewers and users selecting a claim. Evidence is append-only and qualified by target/scope; new observation creates a new cell rather than overwriting a failed one. Builds add no run-event vocabulary. Executed examples retain ordinary ledger/effect/authority/accounting/measurement events, joined by their immutable manifest identity; no competing telemetry store or unconditional upload is needed.

Fixture runs are offline/provider-free by default, bounded per manifest in wall time, memory, disk, events and output bytes. Live jobs declare maximum calls/trials/turns/bytes/resources, price snapshot, closure reserve and cleanup owner before authorization. Do not run all optional adapters for every docs spelling change; invalidation follows actual changed dependencies, with core cross-part smoke cells retained. Documentation CI may not provision accounts, purchase services or publish on its own. Failure preserves the receipt and explicit unavailable/partial state; retry uses the same operation identity when appropriate and never erases cost/holdout exposure.

**Engineered:** this finite catalogue and the acceptance contract. **Fixture-verified:** executable positive/negative examples, drift/import graph and synthetic lifecycle corpus. **Live-executed:** exact target/peer/install, human/agent/accessibility and six-stage cells, individually qualified. **Public:** admitted artifacts, reachable pinned docs and evidence matrix with limitations, after explicit release authorization. C0/round1 covers only core cells; C1/round2 adds research/host/viewer/experiments/local coordination and dataset slices; C2/round3 adds full improvement, advanced team/mobility and remote workflows as admitted; single-host team remains C1. Supports T1–T8 through observable integration; T9 requires real native/runtime targets; T10 weakens if the catalogue is mistaken for a requirement to ship every tier in round1. No thesis is refuted by a documentation plan.

## 8. Routing and resolution record

At dispatch, the initial refresh and the final refresh at 2026-11-02T00:25:40Z (`U6_artifacts/routing-at-freeze.json`), there were **zero** last-row open/defer findings naming U6 and **zero** open obligations owned by or landed/blocked on U6. The dispatch's routed tables were empty. No inherited claim was silently closed or rewritten.

| Input | Disposition and resolution |
|---|---|
| U1 open question 11, each part's page from compiled example and API report | U6 design resolved in §§3/4/7 and coverage.csv. Actual packed-artifact compilation and public release remain open through proposed FND-U6-001/002 and OBS-U6-001; documentation existence is insufficient. |
| OL-004 one ecosystem | §§3/4/5.2: independently adoptable public parts, one version/evidence source, optional compositions and services; no mandatory cloud/runtime monolith. |
| OL-064 complete lifecycle | §7.2 LC01–LC14 and the exact six-stage join; fixture and live/public claims remain separate. |
| OL-127 import existing setup | §5.4 plus instruction/skill/memory/migration and interop census rows: inert selected translation, all losses, current scoped consent, separate activation. |
| Later accepted package/tier additions | §3.1 enumerates each reconciliation; X1/X3/X4/O1 retain all unfinished canonical-schema, tier and execution work. No new landing assigns work to an accepted unit. |
| W3 acceptance qualification | §1 and §3.1 preserve acceptance and actual Q-35; no new policy ruling or re-audit is inferred. |

New findings are proposed **open**, because convergence/execution/publication duties remain. All new observation obligations are **open**. No observation is satisfied by a design or by the mechanical checks in `U6_artifacts/validation.md`.

## Question coverage

| # | Unit question / deliverable / acceptance | Answered in | Status |
|---|---|---|---|
| Q1 | Human and agent strategy, llms.txt, skills, guides and conformance docs | §§3–7; F1–F4/F7 | answered — design only |
| Q2 | Examples proving one-stop-shop end to end | §7.2 exact six-stage chain and native/hosted/research variants; §7.4 | answered — proof plan, execution remains open |
| D1 | Docs plan with finite example catalogue | coverage.csv, census-summary.json, §§3/7 | answered |
| A1 | Every part has a planned guide and example | 39-part baseline reconciliation plus packages/subpaths/facets in coverage.csv; completeness checks | answered at engineered layer; final released export-map gate remains open |
| A2 | Per-owned-part depth, alternatives, interfaces, state, failure/security/resources/tier/theses | U6-A §4, U6-B §5, U6-C §6, U6-D §7 | answered |
| A3 | Local versus team/offline/runtime/release/cost/effect gates | §§5.2–5.3/7.3 | answered; no released target claimed |
| A4 | Import preview/loss/current consent; custody and retention | §§5.4–5.5/6/7.2 | answered |
| A5 | Public MCP/ACP/A2A, native/opaque and recovery limits | §§5.5/7.2 and exposure/hosting census rows | answered as accepted-note derivation; actual profile conformance stays open |
| A6 | Version/channel generation, snippets, negative examples, redirects, compatibility and freshness | §§4/7.3 | answered |
| A7 | Usability, accessibility and evidence layers without invented metrics | §§5.2/7.4–7.5 | answered; empirical observations unrun |
| A8 | Routing and required closing checks | §8, proposed rows and validation artifact | answered; zero incoming U6 rows |

## What I did not examine

- No product implementation, package installation, full dependency closure, signed release, actual browser/terminal/assistive session or newcomer task was run. **Observation obligations OBS-U6-001/002**, execution X4 at the relevant release gates; all product evidence remains unrun.
- No paid provider, live hosted harness, remote protocol peer, deployment, Docker, local-model runtime/weights or external-account operation was used. **OBS-U6-004** joins documentation claims to existing live gates; X4 supplies separately authorized finite cells. Source-only inherited designs are not new implementation evidence.
- No live importer or real private configuration/content was read or migrated. **OBS-U6-003**, X4; K5/L2 provide the design baseline. Credential-free selection, loss and custody behavior need actual negative and target tests.
- No new competitor code audit or full standards/registry delta was performed. **Out of scope** for a docs plan; only the primary llms.txt/Agent Skills pages were directly refreshed. H2/L2/W4 version statements are accepted-design derivations, with final current standard/SDK checks retained by X5/O1.
- No full final public-contract/export registry exists; exact new package aliases, service-wrapper placement, Engine additions and tier sizing remain **X1/X3/X4/O1 convergence** (FND-U6-001). Family rows are bounded known candidates, not a promise about unspecified future backends.
- No site framework, analytics service, domain, namespace, logo, account or publication workflow was selected or created. **Out of scope**; existing L3/L4/U5 policies and separate operator publication instruction govern later implementation.
- Active elapsed work was not measured across the interrupted wall interval. **Out of scope as a performance claim**; resource log uses not-measured rather than inventing continuous effort. The progress log preserves interruption/resumption.

## Open questions

1. **X1/X3:** resolve the census's package aliases, optional satellite boundaries, public Engine additions and logical-facet placement against one registry/export map; preserve every unsupported/refusal state before a runnable page is generated.
2. **X4:** size and assign exact targets/owners for C0 core, current C1 fleet/coordination/dataset slices and later C2 branches, then review AD-U6-01/02/03 before testing. They are proposed usability/resource bounds, not evidence or operator spending authorization.
3. **X4/O1:** execute and attach the independent human/agent/accessibility and six-stage evidence cells; keep each public claim at its actual layer and retain original live obligations.
4. **X5/O1:** refresh external recipe/protocol/format facts and L4 naming qualifications immediately before final publication decisions. No immediate new operator ruling is required for this source-only design.

## Spec requirements emitted

- REQ-DX-600 — Maintain a finite join of every current part/package/subpath/target to its human guide, agent recipe, minimal example, lifecycle role, public seam and executable acceptance owner. · engineered → fixture-verified · C0 onward · F1
- REQ-DX-601 — Separate physical packages, optional candidates, aliases, target families and logical facets and block unresolved released surfaces instead of inferring exports. · fixture-verified · C0 onward · F1
- REQ-DX-602 — Publish independently adoptable kernel-free examples for every non-composition part and explicitly label composition examples. · fixture-verified → public · each part's tier · F1/F7
- REQ-DX-603 — Bind docs, API reports, public method registry, release/train manifest, examples and evidence to immutable versioned identities. · fixture-verified · C0 · F2
- REQ-DX-604 — Generate references and protocol/client documentation deterministically from the authoritative public registry and reject drift or undocumented public entries. · fixture-verified · C0/C1 · F2
- REQ-DX-605 — Compile and execute runnable snippets against exact packed public artifacts with no private/workspace imports and retain typed negative examples. · fixture-verified → live-executed · C0 onward · F2/F7
- REQ-DX-606 — Keep supported-version routes, stable redirects, documented deprecation/migration and visible security corrections without silently changing historical meaning. · public · C0 onward · F2
- REQ-DX-607 — Offer a local synthetic beginner path requiring no provider bill or optional cloud/team service, labelled fixture evidence. · fixture-verified → public · C0 · F5/F7
- REQ-DX-608 — Gate every runnable instruction on exact released artifact/runtime/helper/platform evidence and fail closed on missing enforcement or custody. · fixture-verified → live-executed · C0 onward · F2/F5
- REQ-DX-609 — Document empty-cache installation, preloaded offline success and offline missing-artifact refusal without floating scripts, first-use downloads or release-floor bypass. · live-executed · C0 onward · F5
- REQ-DX-610 — Preview finite complete resource/cost envelopes and deliberate installation/effect/disclosure decisions, preserving unknown exposure and refusing unsupported hard-budget claims. · fixture-verified → live-executed · C0 onward · F5
- REQ-DX-611 — Separate C0 local, optional C1 research/host/team and C2 advanced paths, preserving deferred cloud-template and unsupported-target limits. · engineered → public · C0–C4 as qualified · F5
- REQ-DX-612 — Provide a complete selected-config import preview with per-field loss, credential-free projection, current scoped consent and inert publication before separately admitted activation. · fixture-verified → live-executed · C1 · F6
- REQ-DX-613 — Use synthetic public fixtures and require first-write encryption, separate custody, current selected-copy/export authorization and explicit retention for real onboarding evidence. · fixture-verified → live-executed · C0 onward · F5/F6
- REQ-DX-614 — Teach receipt/turn/run/verification distinctions, typed refusals and same-operation recovery without blind effect replay or safety bypass. · fixture-verified → public · C0 onward · F5
- REQ-DX-615 — Provide path-scoped llms.txt v2 navigation and Markdown alternates tied to the selected immutable docs release. · fixture-verified → public · C0 · F3
- REQ-DX-616 — Treat Agent Skills and docs as inert untrusted instructions with digest/version/source lineage and explicit compatibility deviations, never capabilities. · fixture-verified → live-executed · C0/C1 · F4
- REQ-DX-617 — Bound recipe loading and references, refuse path/version/profile ambiguity and require separate current admission before scripts, installs or disclosure. · fixture-verified → live-executed · C1 · F4/F6
- REQ-DX-618 — Publish build/run/observe/evaluate/improve/deploy walks with exact evidence joins and native, hosted and research variants. · fixture-verified → live-executed → public · C0–C2 · F5
- REQ-DX-619 — Qualify MCP/ACP/A2A roles, revisions, capabilities and independent peer evidence without inferring support from package versions or task advertisements. · live-executed → public · C1/C2 · F5
- REQ-DX-620 — Preserve hosted per-rule evidence and per-metric caveats, missing data and accounting coverage in all examples and comparisons. · fixture-verified → public · C1 · F5
- REQ-DX-621 — Label engineered, fixture, live and public evidence separately with exact identity, scope, date and invalidation conditions. · fixture-verified → public · C0 onward · F7
- REQ-DX-622 — Maintain public examples with named freshness ownership, bounded external-source review and invalidation on contract, target, trust or semantic changes. · public · C0 onward · F2/F7
- REQ-DX-623 — Execute independent human, parts-adopter, agent and accessibility tasks with predeclared outcomes and honest censored timing before usability claims. · live-executed → public · C0/C1 · F7
- REQ-DX-624 — Preserve plain terminal/browser and offline documentation alternatives with identical authority, warning, receipt and presence semantics. · live-executed → public · C0/C1 · F5/F7
- REQ-DX-625 — Require a concrete executable test/independent oracle behind each conformance-doc entry and keep missing live/public evidence open. · fixture-verified → public · C0 onward · F7

## Proposed register entries

CSV fragments below are proposals for the coordinator. All open downstream work remains actively routed; no accepted unit is assigned new work. Exact source-read scopes and mechanical checks are retained in the sibling artifacts; nothing here represents a completed product observation.


### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-U6-001,docs/design/U1_sdk_packages.md,Accepted package and independent-adoption contract,Heniochos program,2026-11-01T23:05:35Z–2026-11-01T23:08:46Z,accepted design sections3/7 and four baseline CSVs,derivation,Baseline counts are navigation; later facets reconciled in coverage.csv; no product package exists
SRC-U6-002,docs/design/U6_artifacts/source-read-map.csv,Accepted design and decision source-read map,Heniochos program,2026-11-02T00:24:37Z,exact file hashes and bounded anchors,derivation,Targeted accepted-note reads; no implied fresh underlying implementation audit; interruption interval is not active effort
SRC-U6-003,https://llmstxt.org/,The llms.txt file v2,llmstxt.org,2026-11-01T23:08:19Z,v2 modified2026-08-10,specification,Primary rendered page read; navigation proposal only; direct urllib capture403; no HTML digest or runtime conformance claimed
SRC-U6-004,https://agentskills.io/specification,Agent Skills public format specification,Agent Skills,2026-11-01T23:08:19Z,current unversioned public specification,specification,Primary rendered format read; portable shape distinct from stricter native profile and runtime authority
SRC-U6-005,docs/design/U6_artifacts/coverage-check.json,Current census and note structure measurement,Heniochos U6,2026-11-02T00:26:23Z,check-census.py over coverage.csv,local-measurement,Mechanical coverage only; no executable product or usability evidence
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-U6-001,U6,major,Every current part package subpath and released target needs an exact human guide agent recipe public example lifecycle role and executable check joined to one public registry,open,F1/F2;128row design census covers39parts including later facets and safe route keys; package aliases and final schema/export placement remain unresolved,X1 public registry and package census; X3 semantic convergence; X4 target and tier sizing; O1 synthesis,docs/design/U6_docs_onboarding.md sections3–4/7; docs/design/U6_artifacts/coverage.csv
FND-U6-002,U6,major,Documentation and generated conformance pages cannot promote engineered designs into fixture live or public evidence without exact independently observed artifact and target identities,open,F5/F7; local and full lifecycle scenario oracles are planned; no product fixture live usability or public release ran,X4 executable and usability evidence; O1 qualified public claims,docs/design/U6_docs_onboarding.md sections5/7
FND-U6-003,U6,minor,Versioned llms.txt navigation and Agent Skills recipes remain inert untrusted instructions with source lineage and never confer installation execution or disclosure authority,open,F3/F4; direct current primary format reads; exact loader/admission public seams and independent adversarial cells remain required,X1 public content identity; X3 admission convergence; X4 agent task evidence; O1 synthesis,docs/design/U6_docs_onboarding.md section6
FND-U6-004,U6,major,Existing-config onboarding requires credential-free selected import with complete loss preview current scoped consent and inert declaration publication before separate activation,open,F6; all source-profile classes mapped to reviewed public plan; real importer and custody observations remain unexecuted,X3 import and current-authority convergence; X4 independent migration evidence; O1 synthesis,docs/design/U6_docs_onboarding.md section5.4; docs/design/U6_artifacts/coverage.csv
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-U6-001,Do released per-part guides and snippets work through only the declared public closure on each claimed target including empty-cache and offline failure cases?,X4,C0 round1 before core public docs; each later tier before its public claim,Exact packed artifact runtime helper registry example and evaluator digests; isolated installs; import graph and negative mutants; receipts and qualification matrix; retain existing underlying live obligations,Public standalone adoption and runnable documentation claims,X4 documentation acceptance cells; O1 public release qualification,open
OBS-U6-002,Can independent humans and agents complete the selected onboarding tasks and interpret authority evidence and recovery through accessible and plain surfaces?,X4,C0 round1 local tasks; C1 round2 host and accessibility claims,Predeclared independent participant and agent profiles; task-level outcomes assistance and censored timings; exact artifact and AT/browser/terminal versions; zero unauthorized effects; review AD-U6-01/02/03 first,Usability accessibility and time-to-first-run claims,X4 independent usability tasks; O1 qualified claims,open
OBS-U6-003,Does the selected existing-config path expose all seeded losses and secret omissions while publishing inert declarations and requiring fresh consent after any identity change?,X4,C1 round2 before migration onboarding is advertised,Synthetic config corpus with exact profile versions; loss completeness oracle; changed source/base/recipient cases; no secret capture startup install hook or child effects; actual custody and current-authority receipts on claimed targets,Public import-existing-config onboarding claim,X4 migration onboarding and custody cells; O1 public qualification,open
OBS-U6-004,Can a reader follow the exact six-stage native and hosted lifecycle evidence chain without mandatory optional services or false promotion from fixture evidence?,X4,C1 round2 lifecycle prefix; C2 round3 improvement/deployment claim,Independent source-to-run-to-case-to-dataset-to-experiment-to-decision-to-channel-to-new-run joins; native and admitted hosted tuples; per-metric caveats; HOLD path; finite separately authorized live cells and actual four-leg conjunction evidence,End-to-end one-stop-shop and live integration claims,X4 lifecycle evidence join; O1 scope and evidence claims,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
U6,inference_usd,,USD,not-measured,Worker inference unmetered; no paid provider or hosted-service calls; no installs or Docker,2026-11-02T00:24:37Z
U6,paid_model_calls,0,calls,actual,No paid model calls executed under source-only scope,2026-11-02T00:24:37Z
U6,elapsed_minutes,,minutes,not-measured,Interrupted wall interval is unexplained and not measured active effort; progress log retains reads and resumption,2026-11-02T00:24:37Z
```
