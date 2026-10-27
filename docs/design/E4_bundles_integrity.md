# E4 — Reproducible bundles and evaluation integrity

**Stream:** E · **Kind:** design
**Researched:** 2026-10-27
**Author:** native GPT-6 Astra xhigh worker `/root/e4_bundles`
**Ledger rows covered:** E4
**Allocated REQ range:** REQ-EVAL-500 … REQ-EVAL-599
**Pins:** `harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad` (`/Users/stevenvitali/heniochos-audits/harbor-framework__harbor`); `huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c` and release v0.10.0 `huggingface/OpenEnv@21fbb0ecb2a3e74110b59cf38a1b195decc75c88` (same `/Users/stevenvitali/heniochos-audits/huggingface__OpenEnv` clone; forge redirects to openenv/OpenEnv); DSSE protocol/envelope 1.0.2 at `secure-systems-lab/dsse@b531b787bb3e5f0c3e1c19cee84da1c5d569b061` (exact raw-file reads, no clone); RFC 8785 (June 2020); accepted local design anchors named below.
**Confidence overall:** high in bounded source-read conclusions and explicit design distinctions; product integrity, isolation, statistical replication and public distribution remain unexecuted.

## 1. Decision and boundary

E4 specifies three public parts: a bundle sealer/verifier, a reproduction planner, and an evaluation-integrity validator. A bundle is a typed evidence closure with a declared audience and availability; its signature does not make a task correct, referenced bytes available, code trusted, or a historical permission current. Exact analysis reproduction and statistically comparable new execution have different admission and acceptance criteria.

The C0 contribution is the protected deterministic oracle and integrity manifest used by one local eval. C1 adds signed portable experiment bundles, exact analysis, bounded reproduction plans and judge validation. C2 adds gated counterfactual and training-consumer projections under their existing restrictions. No product code, dependency install, runtime/model/Docker execution, package publication, purchase or key generation occurred. STOP-PAID remains effective; Q-50 funds no build round. These are engineered proposals until implementation evidence reaches L7's later layers.

Source-read scope is narrow: the two inherited E4-start obligations, primary canonicalization/signature specifications, and accepted contract anchors. This is not a new whole-project audit. Read windows, commands and source comparison are retained in [source readout](E4_artifacts/source-readout.md), [file comparison](E4_artifacts/source-file-comparison.csv), and `docs/planning/work/E4/progress.md`. Current findings FND-E5-009/010/011 and FND-K6-007/008/009 qualify the frozen illustrations: distinct development/confirmatory suites, one converged outcome/cause schema, recipient-bound critic disclosure at every controlled handoff, and canonical bounded-number Seq.

Document/source validation results are in [checks](E4_artifacts/checks.md); they are not runtime evaluation or unit acceptance.

## 2. Findings and evidence

### F1 — OpenEnv's semantic validation is still a declaration at the inspected release

**Claim:** The four requested built-in semantic graders are absent at the manifest pin and latest release v0.10.0; RFC 008 remains In Review, while implemented validation explicitly reports unavailable semantic checks as SKIP.
**Status:** VERIFIED for the static source/release comparison; no runtime behavior was executed.
**Evidence class:** inspected-code; official-docs
**Evidence:** Both `huggingface/OpenEnv@c696fe24f754:src/openenv/validation/runner.py#L89-L97` and `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/runner.py#L89-L97` register only static manifest and four runtime graders. Their missing-check path is `huggingface/OpenEnv@c696fe24f754:src/openenv/validation/runner.py#L399-L421` and `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/runner.py#L399-L421`. The unexecuted tests explicitly expect semantic SKIP: `huggingface/OpenEnv@c696fe24f754:tests/test_validation/test_runtime_execution.py#L462-L468` and `huggingface/OpenEnv@21fbb0ecb2a3:tests/test_validation/test_runtime_execution.py#L462-L468`. RFC status: `huggingface/OpenEnv@c696fe24f754:rfcs/008-environment-auto-validation.md#L1-L6` and `huggingface/OpenEnv@21fbb0ecb2a3:rfcs/008-environment-auto-validation.md#L1-L6` (docs at pins). All six grader files were read completely at both pins; the durable file comparison records identical bytes. Independently read forge metadata `gh api repos/huggingface/OpenEnv/releases/latest` names v0.10.0 published 2026-10-22T06:11:33Z; annotated tag lookup and peel establish the release SHA.
**Retrieved:** worker pinned reads 2026-10-27T00:29:58Z–2026-10-27T00:35:25Z; release metadata 2026-10-27T00:35:02Z, tag ref 00:35:03Z, tag peel 00:35:04Z.
**Counter-evidence:** The registry can load third-party graders; this finding concerns the built-in tree, not every external plugin. Static tolerance validation exists: `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/graders/static/manifest.py#L26-L48`; it measures declarations, not oracle/floor performance. `huggingface/OpenEnv@21fbb0ecb2a3:src/openenv/validation/graders/runtime/basic.py#L79-L110` permits reset reward None, correcting E1 F20's overly broad every-reset finite-reward wording.
**Implication for the spec:** Propose OBS-E1-001 satisfied only as its original source-read question, answered negatively. Heniochos must implement and test its own integrity contract; an OpenEnv-compatible manifest cannot count as semantic validation.
**Outline delta:** EXTENDS OL-067 with a release-qualified evidence boundary; no change to the requirement for validation.

### F2 — RewardKit's median is a vote selector, not an error-free aggregate

**Claim:** RewardKit selects the lower median of nonerrored criterion votes and the upper median for guard votes, retains a first errored score when all votes error, and applies a valid positive penalizing guard by capping aggregate reward at zero.
**Status:** VERIFIED by static code; no RewardKit execution or judge-quality result.
**Evidence class:** inspected-code
**Evidence:** `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L99-L118` excludes error votes only in median selection, chooses index `(n-1)//2`, retains sample raw values and computes agreement as one minus mean absolute distance from the selected value. `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L339-L364` runs judge samples, selects guard with descending order, and merges all usage. `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L372-L384` applies the guard only when present, error-free, positive and in penalize mode. `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/reward.py#L68-L96` aggregates values without excluding errored scores. The runner recursively aggregates and rounds named group scores to four decimals (`harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L610-L640` and `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L641-L652`), writes reward and detail files (`harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L678-L683`), and defaults concurrency to 8 programmatic, 8 LLM and 2 agent jobs (`harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L711-L744`). Both required files were read in full.
**Retrieved:** 2026-10-27T00:29:58Z–2026-10-27T00:32:18Z.
**Counter-evidence:** Error exclusion is conditional: a single run is returned unchanged and all-error criteria preserve the first errored value. The runner refuses multiple writable unisolated agent jobs unless yolo is selected (`harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L686-L708`), but this is not proof of containment. Environment overrides can change judge/model/reasoning configuration (`harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L119-L145` and `harbor-framework/harbor@96ff9c6db90c:packages/rewardkit/src/rewardkit/runner.py#L146-L169`).
**Implication for the spec:** Propose OBS-E1-004 satisfied at its unchanged required Harbor pin. Preserve sample errors, successful-vote count, exact tie/aggregation rule, effective environment overrides and guard outcome; no required errored guard or empty valid-vote set silently passes.
**Outline delta:** EXTENDS OL-067 and OL-007 with explicit instrument aggregation and missingness.

### F3 — Authenticity, completeness and reproducibility need separate verdicts

**Claim:** A valid signature over a manifest can authenticate a claim about a missing or wrong experiment just as well as a complete one, so bundle verification must report identity, bytes, coverage and authorized reproducibility separately.
**Status:** VERIFIED as a derivation; implementation unverified.
**Evidence class:** derivation; specification
**Evidence:** An attacker who changes unbound trial rows can preserve a signature over metadata; binding every required row/section digest prevents that substitution but cannot resurrect unavailable bytes. R2 §§3.3/4/7.6 supplies scoped content refs and signed heads; E2 §6 supplies the trial and result contracts. [RFC 8785 §§3.1–3.2](https://www.rfc-editor.org/rfc/rfc8785.txt) requires I-JSON, preserves string data, sorts object keys by UTF-16 and leaves array order intact. [DSSE protocol 1.0.2](https://raw.githubusercontent.com/secure-systems-lab/dsse/b531b787bb3e5f0c3e1c19cee84da1c5d569b061/protocol.md) authenticates typed payload bytes, treats keyid only as a hint and leaves trust/algorithm policy external; [envelope](https://raw.githubusercontent.com/secure-systems-lab/dsse/b531b787bb3e5f0c3e1c19cee84da1c5d569b061/envelope.md) carries payload/type/signatures. §3 supplies the proposed binding protocol.
**Retrieved:** RFC 2026-10-27T00:33:33Z; exact DSSE files 2026-10-27T00:33:45Z; local contract/derivation read window 2026-10-27T00:29:58Z–2026-10-27T00:57:05Z.
**Counter-evidence:** A complete self-contained bundle reduces unavailable references but increases storage/disclosure and still cannot prove truthful acquisition or sound oracles.
**Implication for the spec:** Verify independently selectable closure and assurance dimensions; never infer correctness or current permission from signing.
**Outline delta:** EXTENDS OL-007/OL-067 with verifiable evidence boundaries.

### F4 — A complete experiment capsule is a protected copy operation

**Claim:** Bundling captured data or protected membership must use the current copy/export generation barrier and provenance closure, including derived data, before any destination becomes visible.
**Status:** VERIFIED as a design derivation; race enforcement unexecuted.
**Evidence class:** derivation
**Evidence:** L6 §§5.1/6.3–6.5 and E5 §§4.2–4.4 require source freeze to order with reservations, source/destination provenance before visibility, first-write encryption, recipient checks and fresh holdout groups. Without this ordering, a copy reserved after an erasure scan could survive outside the index. Without separate audiences, an experiment bundle would reveal holdout identities/transcripts to its optimizer and invalidate its own evidence. §3.4 applies those accepted contracts.
**Retrieved:** primary pinned reads 2026-10-27T00:29:58Z–2026-10-27T00:35:25Z; local contract/derivation read window through 2026-10-27T00:57:05Z.
**Counter-evidence:** External recipients and old key backups can retain plaintext; signed deletion metadata cannot prove their destruction. Protected completeness can prevent a public reader from exact per-case re-analysis.
**Implication for the spec:** Use restricted capsules plus aggregate disclosure views and truthful residuals; exact analysis is possible only for an authorized evaluator with the needed closure.
**Outline delta:** CONFIRMS OL-067; EXTENDS its integration with OL-125.

### F5 — Comparable execution is conditional and cannot be inferred from interval overlap

**Claim:** Exact recomputation of fixed trial data and a new statistically comparable execution are distinct checks; neither a fixed model name nor outcomes lying in the old interval establishes replication.
**Status:** VERIFIED as a derivation; statistical protocol unexecuted.
**Evidence class:** derivation
**Evidence:** E2 §§3.4/4.5/5/6 fixes case clustering, analysis and counts; R4 §§5.2–5.4/6.2 fixes replay and continuation estimands. Re-running the same estimator on recorded rows is deterministic under an exact engine/numeric profile. A second draw has sampling error of its own; comparing it with only the first interval ignores that uncertainty and can accept arbitrarily underpowered results. §4 therefore qualifies E2 §6.3's original-interval shorthand without editing E2. T3 §§3.2–3.4 requires exact prices, distinct charges and unknown usage; H3 §5 requires metric-specific governance annotations.
**Retrieved:** primary pinned reads 2026-10-27T00:29:58Z–2026-10-27T00:35:25Z; local contract/derivation read window through 2026-10-27T00:57:05Z.
**Counter-evidence:** An immutable model artifact and fully controlled local environment can enable stronger execution claims, but those conditions need explicit evidence, not a hosted model label. C0 need not run a population-sized replication.
**Implication for the spec:** Pre-register a powered paired replication/equivalence plan and current admission; report unavailable, incomparable or inconclusive when prerequisites fail. Preserve OBS-R4-001's original live gate.
**Outline delta:** CORRECTS the bundle acceptance interpretation under OL-007; no new statistical theorem claimed.

### F6 — The trusted grader must observe a boundary the subject cannot rewrite

**Claim:** Protected test files alone cannot establish integrity when subject code executes inside the grader's process, dependencies, result channel or shared mutable environment.
**Status:** VERIFIED as a derivation; isolation claims need live adversarial evidence.
**Evidence class:** derivation
**Evidence:** K6 §§4.6/5.3 distinguishes protected controller from subject executor; E3 §§4.3–4.10 binds separate scoring runs and shared-live limitations; S1 §§9/12 constrains actual OS enforcement. A subject importing a test dependency or preloading an assertion wrapper can change the grader without changing a test file. A stale reward can be mistaken for the current attempt without fresh output ownership. §5's checklist covers these distinguishable attacks and required independent observations.
**Retrieved:** primary pinned reads 2026-10-27T00:29:58Z–2026-10-27T00:35:25Z; local contract/derivation read window through 2026-10-27T00:57:05Z.
**Counter-evidence:** Some benchmark tasks need shared-live fidelity or networked verification. They may be recorded as weaker evidence, but cannot satisfy a strong-isolation or hermetic-reexecution claim.
**Implication for the spec:** Pin the complete trusted instrument closure, isolate result writer and expectations, retain cause-based missingness and test it with mutants.
**Outline delta:** EXTENDS OL-067 and CONFIRMS OL-007 without claiming general correctness.

### F7 — Oracle validation belongs to the exact dataset/scorer/environment tuple

**Claim:** Oracle success, a measured do-nothing floor, negative controls, judge variance and attack checks must bind to the exact case/version/instrument/environment used, with finite predeclared budgets and preserved failures.
**Status:** VERIFIED as design derivation; OpenEnv intent verified, Heniochos execution unverified.
**Evidence class:** derivation; official-docs
**Evidence:** RFC intent at `huggingface/OpenEnv@21fbb0ecb2a3:rfcs/008-environment-auto-validation.md#L168-L205` (docs at pin) specifies oracle threshold, measured floor gap, containment and judge variance. Canary and leakage intentions are `huggingface/OpenEnv@21fbb0ecb2a3:rfcs/008-environment-auto-validation.md#L328-L350` (docs at pin); F1 establishes they are not built-in implementations. E1 §6.3, K6 §§4.1/4.6 and E5 §6 bind instrument identity and coverage. A successful oracle on a prior test image cannot validate a changed wrapper, target or judge; choose §5.3's exact tuple and invalidation rule.
**Retrieved:** primary pinned reads 2026-10-27T00:29:58Z–2026-10-27T00:35:25Z; local contract/derivation read window through 2026-10-27T00:57:05Z.
**Counter-evidence:** Passing a finite canary/mutation set establishes only its coverage. A correct baseline need not be representative of agent tasks; an inadequate oracle may reward a wrong solution consistently.
**Implication for the spec:** Keep validation claims scoped, with uncertainty, adequate negative controls and no hidden outcome retries. No default hosted judge model is selected without calibration; deterministic protected checks are the C0 default.
**Outline delta:** CONFIRMS OL-067 and FND-E1-005.

## 3. E4-A — Bundle sealing, verification and disclosure

### 3.1 Responsibility, alternatives and standalone adoption

The sealer freezes a bounded evidence selection, builds its dependency closure, records unavailable members, binds it cryptographically and exposes authorized projections. The verifier checks those commitments without executing embedded code. It does not acquire grants, grant package trust, score tasks, choose statistics, or restore erased content. Implementations consume public ledger/content/authority/custody ports; a hand-rolled evaluator can supply conforming records through a public importer, labelled declared/reconstructed when appropriate.

| Alternative | Decision and reason |
|---|---|
| Zip the task directory and model name | Reject: E3 §4 and E2 §6 require instrument, route, environment, data and trial identities beyond task files. |
| Sign only the final metric JSON | Reject: F3 leaves rows, exclusions and rule identity unbound. |
| Copy every plaintext trace and key | Reject: Q-48/L6, F4; disclosure and erasure do not disappear because the recipient is an evaluator. |
| Require every image/model byte inside every bundle | Optional closure profile only: licenses, size and unavailable hosted artifacts prevent a universal promise. |
| Manifest plus content-addressed sections, encrypted optional captures, explicit availability and audience | Chosen. Supports authorized exact analysis, metadata-only inspection and honest refusal. |
| Merkle log/object lock for every local bundle | Defer C2 on recorded multi-client need, as R2 §7.6; flat root over bounded paginated manifests is sufficient initially. |

A standalone example, specification only:

```ts
const plan = bundles.plan({ selection: myImportedTrialHeads,
  profile: 'analysis-capsule', audience: evaluatorService, limits }, readPorts);
const capsule = await bundles.seal(plan,
  { records: myPublicRecordAdapter, content, authority, custody, provenance, signer });
const check = await bundles.verify(capsule, { roots: myPinnedTrustPolicy, mode: 'structure' });
// No kernel, reference agent, compose singleton or network executor is required.
```

External evidence must still use qualified canonical identity and declared loss. Absence of a Heniochos ledger is a supported importer profile, not permission to claim mediated execution or signed source heads that never existed. Package names remain provisional under L4; nothing here reserves or publishes them.

### 3.2 Schema and full identity closure

Types below are pseudo-interfaces; X1 converges declarations and event spellings. `Seq` is the accepted safe integer number (1 ≤ seq < 2^53), not bigint. Counts/money reuse T3's bounded decimal integer strings/exact Decimal and known/missing/unknown union. Content refs reuse R2, qualified by L6 tenant/store; no alternative identity or arithmetic type is introduced.

```ts
interface QualifiedRun { tenant: TenantId; store: StoreId; run: RunId }
interface QualifiedEvent { source: QualifiedRun; seq: Seq }
interface SourceCut {
  source: QualifiedRun; through: Seq; headHash: Digest;
  state: 'closed'|'prefix'; terminal?: QualifiedEvent;
  ledgerSchema: SchemaRef; chainStart: { seq: Seq; hash: Digest };
  prunedPrefix?: AnchorRef;
  statement: HeadStatementRef | { absent: 'unsigned-import'|'unavailable' };
}
interface BundleManifest {
  schema: 'heniochos/bundle@1'; profile: 'audit'|'analysis-capsule'|'execution-capsule'|'disclosure-view';
  bundleOperation: OperationId; createdAt: Instant; producer: ImplementationBinding;
  audience: RecipientBindingDigest; purpose: PurposeRef; exportProfile: Digest;
  sources: SectionRef; identities: SectionRef; entries: SectionRef;
  experiment?: SectionRef; dataset?: ProtectedSectionRef; scoring: SectionRef;
  accounting: SectionRef; integrity: SectionRef; promotion?: SectionRef;
  disclosure: SectionRef; availabilityAtSeal: SectionRef; evidenceMaturity: SectionRef;
  derivesFrom?: BundleRoot; loss: SectionRef; limits: BundleLimits;
}
interface BundleEntry {
  id: OpaqueEntryId; role: EntryRole; semanticRef: QualifiedArtifactRef;
  bytes: { kind: 'structural'; sha256: Digest } |
    { kind: 'encrypted'; scope: QualifiedScope; contentRef: ContentRef;
      ciphertextDigest: Digest; encoding: EncryptionFormatRef } |
    { kind: 'uncommitted'; reason: 'never-captured'|'unknown-digest' };
  size: UInt | { unknown: true }; mediaType: RegisteredMediaType; dependencies: OpaqueEntryId[];
  supply: 'included'|'external'|'withheld'|'erased'|'expired'|'missing'|'restricted';
  locator?: AuthorizedLocatorRef; sourceEdges: ProvenanceManifestRef;
}
interface BundleCheck {
  root: BundleRoot; signature: 'trusted'|'untrusted'|'invalid'|'absent';
  chain: CheckDimension; bytes: CheckDimension; schema: CheckDimension;
  closure: CheckDimension; sourceAvailability: CheckDimension;
  analysis: 'not-requested'|'exact'|'different'|'unavailable';
  execution: 'not-requested'|'admissible'|'incomparable'|'unavailable';
  firstFailure?: { entry?: OpaqueEntryId; event?: QualifiedEvent; reason: ReasonCode };
  policy: Digest; checkedAt: Instant; evidence: EvidenceRef[];
}
interface Bundles {
  plan(request: BundleRequest, deps: ReadOnlyBundlePorts): SealPlan|Refusal;
  seal(plan: SealPlan, deps: BundlePorts): Promise<BundleReceipt|Refusal>;
  verify(input: BundleInput, options: VerifyOptions): Promise<BundleCheck>;
  disclose(root: BundleRoot, request: DisclosureRequest): Promise<DisclosureReceipt|Refusal>;
}
```

Every optional section has explicit `absent(reason)` in the normalized schema. Missing is never equivalent to empty or not applicable. The identities/entries closure MUST bind the following, preserving exact names/versions/digests and source refs; human names and any sensitive fields remain protected:

| Section | Required content |
|---|---|
| Canonical identity | tenant/store/conversation/run; controller/subject/scoring classes; experiment, comparison/family, cell, trial, attempt, rerunOf, case/revision, dataset version/split/gate, scorer/result identity; causal EventRefs; per-source cursor/head/terminal or declared prefix. Surface provider/participant ids are evidence only. |
| Resolved execution | AgentDefinition, overlays, RunSettings, effective envelope; resolved plan and every component implementation/config digest; strategy, adapter, profile/rule set/debt and effect tests; tool declarations/wrappers, skills/instruction source revisions, schemas, prompts and actual request-manifest refs; source code commit plus uncommitted-diff digest where relevant. |
| Supply/environment | Exact package/lock/transitive/build/config/native/Python closure; transport and installed-tree digests, notices/licence/provenance/admission/revocation snapshots; runtime/OS/kernel/architecture and sandbox backend/helper digests; OCI manifest and layers/image digest/platform, build inputs, filesystem snapshot/artifact set, working directory class, locale/timezone/nonsecret env allowlist/effective values. Credentials, custody keys, raw tokens and protected seed keys are never entries. Secret class/destination/slot identity is a non-reusable declaration. |
| Actual model path | Requested immutable ModelRef/snapshot, returned model identity, provider/endpoint/upstream/quantization/dialect, fallback/retry policy and every executed route; temperature/top-p/seed/reasoning/output caps/tools/cache controls, adapter and profile versions, raw usage refs and observed drift. Unsupported seed or unavailable weight snapshot is explicit. |
| Experiment | Exact spec, expansion, CellKey inputs, factorial exclusions/refusals, planned and actual trial/attempt table, blocks/order/schedule and analysis seeds, engine/runtime/numeric implementation identity, metric scales/directions/aggregators, cause/exclusion rules, family/multiplicity/alpha/margins/power, fixed horizon/interim/futility rules, missingness guards, estimates/verdicts and all flags. |
| Dataset/holdout | Exact membership/revision/target policy, lineage groups, assignment algorithm/seed commitment, protected assignment manifests, selection/coverage/weights, current availability and original planned population; holdout epoch/state/query reservations/receipts/remaining allocation/exposure lineage and refresh review. Development and confirmatory suites are distinct exact identities. |
| Scoring/integrity | Subject terminal cut and sealed artifact/world snapshot; every scoring attempt/head/result and canonical selection policy; grader/rubric/reference/expected-result/runner/wrapper/dependency/judge bindings; oracle/floor/negative-control reports, raw authorized sample outcomes/errors/variance, integrity checklist results, admitted placement/network and observed stops. |
| Accounting | Subject and scoring funding accounts separately; original charge/attempt and observer/basis/scope/accumulation; exact price snapshot/rate/rounding/currency/route modifiers, reported/estimated/billing values, missing/unknown dimensions, servedFrom source charge, unresolved holds and enforcement grades. Include source controller/scoring overhead without double-counting transfers or inclusive totals. |
| Promotion | Proposal/hypothesis/registration, candidate and incumbent, exact rule/analysis digest, distinct confirmatory suite and holdout query, experiment/verdict refs, validity/assurance blockers, comparability annotations, invariant report, human/standing decision and channel move with current-incumbent check. Original evidence and later decision may be linked bundles. |
| Maturity/loss | Per-claim L7 layer, mode, implementation/target/clock/repetitions/coverage and source evidence class; actually read versus declared/report-only; withheld/unknown/missing/expired/erased data, unsupported format mappings and unexecuted checks. A signature never upgrades a layer. |

Default `audit` carries authorized structural evidence and references, not captured content. `analysis-capsule` additionally carries the exact authorized rows/engine material needed for analysis; `execution-capsule` adds the admitted environment/input closure or declares gaps. `disclosure-view` is a new signed projection with source-root linkage and explicit losses, never presented as the complete original.

### 3.3 Canonical bytes, hash root and signing

The following is a proposed Heniochos protocol, reusing R2's primitives rather than modifying its run chain. Validate bounded schema before hashing: reject duplicate JSON keys, invalid Unicode, nonfinite numbers, unsafe Seq, unknown required versions and ambiguous defaults. Resolve aliases/defaults once; preserve semantically ordered arrays. Sets are encoded as arrays sorted by their schema-defined unique key (source tuple, entry id, trial/attempt tuple), reject duplicate keys and conflicting bytes. Do not locale-sort or normalize string content.

Serialize normalized manifests/pages as RFC 8785 JCS UTF-8. Structural sections use `sha256(bytes)`. Captured payload identity remains scope-keyed HMAC with first-write encryption; outer byte integrity binds ciphertext and encryption-format/length metadata. No plaintext hash of a low-entropy answer becomes a public equality oracle. Protected membership and labels are encrypted sections too. Re-encryption changes ciphertext/root and creates a derived bundle with protected provenance; it never rewrites the original source chain.

Define `BundleRoot = sha256(JCS({domain:'heniochos/bundle-root@1', manifestDigest}))`. The manifest binds every section/page/entry digest recursively; it does not contain its own root or its signature. Pagination binds page index/count and ordered child digests so omission, duplication or reordering fails. Detached transport archives have a separate transport digest; compression timestamps do not change the logical root. Reject absolute/parent paths, NUL, duplicate normalized paths, case-fold collisions on target extraction, symlinks/hardlinks/devices, archive bombs and executable auto-open hooks. Extract only admitted regular bytes into isolated staging; never follow a bundle URL or execute its code during structural verification.

C1 signs a DSSE envelope with payload type `application/vnd.heniochos.bundle-statement.v1+json`; payload is the exact canonical statement `{schema, root, manifestDigest, signerContext, sourceHeadSetDigest, createdAt, assuranceProfile}`. This type is a proposed application identifier, not a registered MIME claim. DSSE PAE authenticates the type and bytes; keyid only selects candidates from an already trusted keyset. The consumer uses the same verified payload bytes, not a reparsed replacement. Proposed local signing profile: Ed25519 key handles in separate principal/service custody, unavailable to subject, verifier subprocess and bundle storage; algorithm allowlist and key purpose are in the trusted policy, not selected by untrusted input.

Each source head has its own typed DSSE statement binding tenant/store/run, exact seq/headHash, ledger schema, known chain anchor and signing instant. The outer bundle signature authenticates the sealer's selection; it does not replace a missing original writer attestation. Unsigned imported heads are labelled as such. Verify chain links using the source ledger schema's field selection, first bad position and any explicit pruned anchor. An anchored suffix proves only consistency from that trusted anchor, not retained availability of its deleted prefix.

Trust roots are configured out of band: a public key embedded in a bundle is not self-authorizing. A root record binds version, key fingerprints/purposes/algorithms, permitted principals/stores, validity and revocation policy. Local single-principal roots may be explicitly pinned with that limited assurance. Team/release distribution uses L4 §4's proposed independent offline recovery quorum, not a second weaker root scheme. Routine rotation binds old/new key/root versions, cross-signatures, scope and bounded overlap; preserve old public keys for history. Reject rollback, unknown signer/purpose and revoked compromise intervals; signature time is a claim unless independently witnessed. An offline pinned snapshot reports freshness unknown/stale and cannot grant current live admission. Root compromise needs an explicit out-of-band recovery. No signing key, wrapping key or key export resides in the capsule.

**Circularity rule:** a bundle cannot include the ledger fact that records its own root in that root. An E2 controller may emit its pre-terminal `experiments.bundle.sealed` against an explicitly labelled prefix capsule; its subsequently closed head is not falsely covered. The full terminal controller plus all subjects/scorers is sealed by a distinct bundle-operation run after they close. That operation's receipt references the source roots; its own terminal fact is outside this capsule. Promotion/channel records emitted later similarly get a linked evidence-extension bundle. X1/X3 converges this finalization seam with E2's illustrated event order; no post-terminal append or recursive root is allowed.

### 3.4 Freeze, copy, export and holdout safety

Resolve the selection under current tenant/store/read authority and acquire a source-cut vector; runs are independently ordered, not one invented global seq. Every selected row must point at a committed source EventRef ≤ its selected head. If a report requires terminal scores, unsettled attempts remain pending/unavailable until the predeclared cutoff; late scores create a new report/bundle root rather than revising the sealed one. Current availability is an overlay checked at use time, not a promise frozen forever in `availabilityAtSeal`.

For any included captured or protected data, reserve a bounded copy/disclosure operation and all provenance edges under L6's lifecycle generation barrier **before** decryption. First write, including staging, compression buffers persisted to disk and retry batches, is encrypted in a separate managed destination scope. Publish provenance and destination visibility atomically with source-generation validation. Source freeze first refuses publication; an earlier reservation is included in the erase worklist and cannot evade freeze. Cross-store adapters lacking the protocol refuse before sending. Crash recovery resumes the same operation/cut/destination, queries receipts and preserves unknown delivery holds; no new authority is inferred from a prior signature.

Before decryption, enqueue and each controlled handoff, check current content.read and recipient-specific content.export, exact selection, recipient/service/route/model/purpose, generation, expiry, counters and source availability. This includes judge/critic calls and diagnostic uploads, not only downloads. Changed recipient/route/model/selection needs a new decision. Revocation drops queued controlled plaintext; bytes already handed off are recorded disclosure with external residuals. An exported historical grant never authorizes future reads or execution. Keys are provisioned through current custody separately, if admitted; never casually packed beside ciphertext. Missing custody is `missing`, erased only with a destruction receipt. Source erasure follows bundle/projection/summary/import edges, blocks re-import of tombstoned origins and preserves honest external/backup residuals under L6.

Protected evaluator capsules may contain full holdout identities/rows under gate-service authority. Proposer/optimizer/audit-download views receive only the predeclared aggregate verdict, estimate, interval and counts plus permitted gap summary; no per-case ids, content refs, paths, sample hashes, timings or filtered error details that reveal membership. Unauthorized callers receive a non-enumerating refusal. Ciphertext alone does not make membership metadata public. Queries remain charged per E5 candidate/metric family across aliases/derived versions; interruption retains held/spent receipts. Retirement can permit separately authorized inspection but cannot make exposed descendants fresh or training-eligible. A view that omits protected rows reports analysis unavailable to that audience; an authorized gate may supply an attestation instead, explicitly weaker than independent re-analysis.

Rollout projections retain E3/E5 canonical identity, scales, causes, taints and current export receipts. ATIF v1.8 needs an admitted semantic sidecar for lost reward/identity/restriction fields; a consumer unable to enforce it is refused. Harbor token details/OpenEnv TrainingTrace require actual endpoint token IDs/logprobs; text retokenization is not substituted. Canary, eval-only, holdout and unknown-origin restrictions propagate to every derivative; no export grant removes them. Verifiers projection remains deferred beyond the C2 minimum; training itself is outside this unit.

Each score-export record binds qualified score EventRef/key ordinal, scoring attempt and canonical selection; qualified target/subject terminal cut; mapping/profile version; exact destination and capability record; declared scorer latency; score commit and target terminal times; durable delivery identity, attempts and receipt/loss state. These are evidence about an export, not a second score identity. E5 §5.5's log-capable route is preferred where admitted; span-event fallback is available only for a declared inline scorer while the target span is unexported, within the declared inline limit and the proposed 30-second ceiling. The subject does not wait for that hold. Seconds/minutes scorers use later logs or admitted annotation; no rewrite/stretch of an exported span and no rendering scoring latency as subject execution. Unsupported timing/semantics yields explicit export loss while canonical local evidence remains. Current capability evidence, recipient authority and exact scope still apply to every retry; acknowledgments do not prove exactly-once rendering. X3 converges final timing representation before support.

### 3.5 Lifecycle, events, failure and resources

```mermaid
stateDiagram-v2
  [*] --> Planned: bounded selection and source cuts
  Planned --> Refused: authority schema or capacity unavailable
  Planned --> Reserved: current generations and provenance reservation
  Reserved --> Staging: encrypted copies and structural manifests
  Staging --> Blocked: missing required member or source freeze
  Staging --> Sealed: closure root and signing receipt commit
  Sealed --> Verified: independent checks with selected trust policy
  Verified --> Disclosed: current recipient checks at each handoff
  Verified --> Held: authority revocation or current unavailability
  Disclosed --> Residual: external copy or uncertain delivery
  Blocked --> Staging: same operation with admissible evidence
  Sealed --> Superseded: explicit new evidence root
```

Proposed facts in the active bundle-operation/control stream are `evals.bundle.planned/reserved/sealed/verified/disclosure_recorded/failed`, carrying operation/root, source cuts, policy/generation digests and bounded reason refs. Existing `content.disclosure.*`, provenance/erasure and `experiments.bundle.sealed` keep their owners; X1 unifies the proposed names and circularity rule. No capture text or secret enters event labels. Producers: experiment/scoring/dataset/promotion controllers, record importer and sealer. Consumers: authorized analysts, CI, promotion gate, audit verifier and reproduction planner; each receives its audience projection.

Signature failure or content/chain mismatch quarantines the implicated root and reports first failure; no recomputation of a new hash to make tampered evidence pass. A missing optional entry permits explicit partial inspection; a missing required analysis/input/instrument entry makes that operation unavailable. Key loss differs from erased/redacted/expired/restricted/corrupt. Byte checks can pass for ciphertext without plaintext availability, and an intact signature can coexist with erased content. Rebuild a projection from authoritative evidence only under current access; never silently replace a missing exact version with latest. Unknown publication/disclosure outcomes retain reservations until authoritative reconciliation.

Proposed defaults: 1 MiB per manifest page, 64 MiB metadata, 100,000 entries, 2 GiB included encrypted content, 64 KiB streaming chunks, two copy streams, depth 16, 60-second local operation deadline with durable continuation; reject before exceeding declared decompressed bytes or entries. Large artifacts can be explicit external refs, sacrificing offline closure. Hash cost is O(bytes), manifest work O(entries log entries), verify working memory bounded by pages/chunks. These are planning caps, not measured performance. Preserve closure/cleanup budget; failed attempts consume storage/accounting rather than disappearing. Retention follows L6 finite scope policy, with current metadata minimization and actual physical storage accounting.

### 3.6 Acceptance, tier and theses

| Criterion | Layer | Tier · round |
|---|---|---|
| AC-E4-A1: schema binds every identity row, audience, loss, source cut and source-versus-derived signature without cycles | engineered | C0 manifest · 1; C1 signed capsule · 2 |
| AC-E4-A2: reorder keys preserves root; reorder ordered rows, change one byte/head/rule/route/price/attempt or omit a required page fails; duplicate keys/unsafe Seq/Unicode/path/archive attacks refuse | fixture-verified | C1 · 2 |
| AC-E4-A3: crash/freeze/revoke around reserve, stage, publish, decrypt, enqueue and handoff leaves no visible unindexed copy or unauthorized queued send; lost key and erased key are distinct | fixture-verified | C1 · 2 |
| AC-E4-A4: real store/custody/import/export run verifies source cuts and first-write encryption, tamper location, current authority, key destruction and residual copies; N≥5 per timing condition, warmups separate | live-executed | C1 · 2, separately authorized |
| AC-E4-A5: independent public-API consumer verifies a permitted capsule without kernel and cannot retrieve its withheld holdout section; real signer rotation/revocation on claimed deployments | public | after required C1 fixture/live cells |

Supports T1/T2/T3/T5/T7/T8 as an engineered contribution by preserving one evidence model, current authority and integration boundaries; weakens T10 through custody/closure cost. Supports T9 conditionally through a TypeScript public seam backed by selected native custody/sandbox implementations; signatures alone are not execution evidence. A public example is planned, not a publication instruction.

## 4. E4-B — Reproduction admission and comparable execution

### 4.1 Responsibility, alternatives and public seam

This part determines which claims a given audience can reproduce, plans finite checks, invokes separately admitted analysis/replay/execution ports and reports results. E2 remains the statistics engine, R4 the replay/fork engine and S3/L6 the current authority source. No bundle-supplied program executes just because its signature is trusted. Alternatives are a single `rerun` verb (reject: hides external effects and content needs), always-live verification (reject: wastes budget and changes the world), or analysis-only archives (useful default but cannot validate new execution). Choose explicit modes with distinct admission.

```ts
interface ReproductionRequest {
  root: BundleRoot; mode: 'inspect'|'chain-verify'|'analysis-only'|'shell-verify'|
    'rescore'|'fresh-experiment'|'fork'|'counterfactual'|'counterfactual-gated';
  selection: ImmutableSelectionRef; claim: ClaimId; recipient: RecipientBinding;
  limits: ReproductionLimits; registeredPlan?: ReplicationPlanRef;
}
interface ReplicationPlan {
  schema: 'heniochos/replication@1'; originalRoot: BundleRoot;
  estimand: 'whole-run'|'continuation-given-prefix'; population: Digest;
  protocol: Digest; metrics: MetricBinding[]; margins: MarginManifestRef;
  samplePlan: TrialPlanRef; analysisPlan: Digest; power: PowerPlanRef;
  originalEvidenceRole: 'historical-reference'|'paired-source';
  driftPolicy: Digest; stopping: 'fixed-horizon'; failures: CausePolicyRef;
}
interface ReproductionPlan {
  operation: OperationId; request: Digest; closure: ClosureCheck;
  admissible: boolean; blockers: ReasonCode[]; currentPolicy: Digest;
  requiredGrants: GrantRequest[]; resources: ReservationPlan;
  expectedComparisons: ComparisonManifestRef; observations: EvidenceRequirement[];
}
interface Reproduction {
  plan(request: ReproductionRequest, ports: ReadOnlyReproductionPorts): ReproductionPlan;
  admit(plan: ReproductionPlan, ports: CurrentAuthorityPorts): AdmissionReceipt|Refusal;
  run(receipt: AdmissionReceipt, ports: AdmittedExecutionPorts): Promise<ReproductionReport>;
}
```

Standalone adoption: a user passes a bundle plus its own public `analyze` function and immutable package binding to analysis-only, obtaining a comparison report without installing a harness. A second user supplies public TrialRunner, sandbox, model/egress and authority ports for a new experiment; no private kernel hooks are required. A requested execution with absent ports returns unsupported; it does not spawn a shell implicitly.

### 4.2 Exact analysis and the execution-mode boundary

| Mode | Permitted actions and check | Refusal/limitation |
|---|---|---|
| Inspect / chain-verify | Inert bounded parsing, authorized projections and cryptographic/schema/source-chain checks. No code from capsule. | Missing rows/ciphertext retain typed availability; pruned suffix gives anchored coverage only. |
| Analysis-only | Admitted deterministic analysis engine over frozen rows and registered plan/seeds. No model, tools, network or mutable outside inputs. | Requires authorized complete input rows, exact engine/runtime/numeric profile, fixed ordering/rounding/PRNG; drift or missing inputs makes exact claim unavailable. |
| Shell-verify | R4 M1 ReplayReport with source inputs served; recompute directives/requests/intents/decisions under recorded deterministic shell, no world dispatch. | Opaque hosted participant refuses; absent/erased required content refuses; first divergence preserved. |
| Rescore | New separate scoring run against sealed subject artifact/frontier under current scorer authority and budget. | Changes instrument unless exact original binding retained; neither overwrites the original score nor reruns the subject. Required content loss refuses. |
| Fresh experiment | New E2 controller/subject/scoring identities, current admission, finite trial plan and live effects under current grants. | No promise of identical outcomes; actual route/snapshot/external-world drift may invalidate comparison. |
| Fork / counterfactual | R4 M3/M4a, exact source cut and copied world binding, new run/keys/grants, lineage/source-head/change digest and prefix mode. | Inherited effects remain history; old grants/spend do not transfer. Unknown source-world effects remain unknown. Rerendered prefix is a fresh-trial comparison, not same-prefix. |
| Counterfactual-gated | R4 M4b: serve matching continuation calls; re-execute permitted workspace effects in the fork copy; report divergence, then live continuation. | C2; hosted opacity refuses. External risky effects are not replayed to simulate history. Served calls retain steps and source charge; a real cache request is newly charged. |

`resume` is deliberately not a portable bundle action: R4 M2 needs the authoritative source store, current fence, live recovery state and effect receipts, not an archive clone with copied authority. A UI may link to the source's public resume admission, with current checks, but import never takes over its writer.

Exact analysis means byte-identical **canonical analytical payload**: fixed trial table, metrics, cause join, counts, seeds, sorting, arithmetic, engine and runtime produce the same estimates/intervals/verdicts/flags. Execution metadata such as new verification time is outside that compared payload. Original ExperimentResult bytes remain signed evidence; do not rewrite a legacy numeric spend field to hide unknowns. T3 exact accounting is a bound section and any corrected result gets a new schema/revision. Re-expansion must reproduce original CellKeys under the recorded schema, including the proposed R4 prefix extension once X1 ratifies it. Unknown versions refuse rather than heuristic key matching. Rebuilding P-eval is a projection check, not an alternate row source.

Protected holdout rows permit exact recomputation only within the gate's admitted evaluator scope. An optimizer receives a signed aggregate report and explicit unavailable independent-analysis dimension. That is a disclosure limitation, not a failure to invent placeholder rows. A new holdout use goes through its query budget even if called replication. Prior aggregate exposure and retirement rules remain E5's.

### 4.3 Statistical execution contract and honest inability

Before new execution, register metric family, target population/case grouping, equivalence/non-inferiority margins, analysis method, power, counts/replicates, schedule/seeds, settlement deadline and missingness/drift rules. Preserve the original cases/strata, exact data/instrument/environment and all explicit experimental changes. Randomize/block the fresh incumbent and candidate concurrently under E2; never compare a current candidate only with a historical incumbent and issue an E2 verdict. The original result is historical context, unless a separately justified paired design uses the same source-case/prefix population and accounts for both draws' uncertainty.

Statistical comparability first requires matching the declared estimand and admissible controls; it is not proved by a non-significant difference. Replication acceptance then requires the **predeclared equivalence/non-inferiority test** at its registered margin/power, all coverage/missingness/cause/drift guards, and disclosed original/new estimates and uncertainty. Exact replication statistics beyond E2's existing concurrent comparison must be explicitly converged by X3 before support, not improvised from a shared confidence interval. Finite failure or inconclusive results remain visible; no retries until the old interval contains the new estimate, selective successful seeds or post-result test choice. This resolves the brief's rerun criterion with stated conditions and inability cases, not a claim that a repeat was run here.

| Condition | Permitted statement |
|---|---|
| All exact analysis inputs available to authorized evaluator | Exact analysis can be attempted and its byte comparison reported. |
| Full original execution closure, immutable model/route, current admission and a registered adequately sized comparison | Statistical replication can be attempted; a result may still be inconclusive or fail. |
| Hosted model name without immutable snapshot, provider update/fallback, changed helper/kernel/hardware or external world | Record drift and new cell/environment identity. No original-condition reproduction claim; permit a declared robustness/new-environment experiment if independently authorized. |
| Image/layer/tool/scorer/model artifact unavailable, deleted upstream build input, expired license/authority or unverifiable supply closure | Inspect may remain possible. Execution is unavailable with exact missing requirement; no latest-version substitution. |
| Non-hermetic verifier installs or calls network while grading | Capsule may record it with exact observed downloads/requests, digests, destinations and availability. Never claim hermeticity. Strict reproducible profile requires an admitted captured dependency closure and offline equivalent; otherwise new execution is conditional/incomparable. |
| Required usage unknown/overlapping/unpriced | Task score may remain valid by cause; exact cost comparison is unavailable and reservations remain held. |
| Same-prefix continuation | Bind `{source, forkOf, sourceHeadHash, changeDigest}`, boundary-selection policy/population, copied-world identity and exact/rerendered prefix. Label continuation-given-prefix; never back a whole-run promotion. |

E3's accepted evidence makes image digest plus platform necessary, not sufficient: build inputs and grading-time network are separately captured. Sandbox admission checks actual platform capabilities (S1/Q-41), not TypeScript configuration alone; unsupported Linux primitives or Windows helpers refuse required execution. Current package age/trust/advisories, effective isolation, routes, recipient disclosure and budgets are re-evaluated under S6/L3/L6. Historical admission and restored backups do not restore authority. Restoring a local workspace cannot reverse an email, remote mutation or hidden provider effect; R3 requires current probes/handles/fencing, otherwise preserve unknown and refuse unsafe repeat.

Promotion reproduction binds the complete I1 evidence chain and recomputes the same conjunction/rule, blockers and human requirement. It reports whether the recorded decision follows that rule; it never moves a channel. INCONCLUSIVE cannot satisfy a decision atom; safety guards require `nonInferior`; development/continuation/interim/truncated/missingness invalidity cannot promote. Identity-declared or budget-unverified results are advisory only. FND-E5-011's confirmatory suite identity is explicit: a development suite may accompany the capsule as lineage, but cannot stand in for the registered protected suite. Harm-only canary monitoring cannot grant a promotion or replace fixed-horizon evidence.

### 4.4 Lifecycle, resources and acceptance

```mermaid
stateDiagram-v2
  [*] --> Planned
  Planned --> Unavailable: closure mode or comparable conditions absent
  Planned --> AwaitingAdmission: exact requested actions and caps
  AwaitingAdmission --> Refused: current authority trust or isolation fails
  AwaitingAdmission --> Running: reservation and current handoff checks
  Running --> HeldUnknown: uncertain external delivery
  Running --> Reported: all planned attempts accounted
  HeldUnknown --> Reported: reconcile without blind retry
  Reported --> Exact: deterministic payload equality
  Reported --> Comparable: registered statistical gate passes
  Reported --> Inconclusive: missingness drift or insufficient evidence
  Reported --> Different: divergence or failed registered gate
```

Producers are bundle verifier, authority/trust admission and E2/R4/scorer ports. Consumers are authorized analyst, CI and I1 review. Proposed `evals.reproduction.planned/admitted/reported` facts live in a new operation/controller run, referencing source root and reports; model/effect/accounting events retain normal ownership. A lost response reconciles the same operation/attempt, without duplicate world actions. A crash does not discard failed attempts or reset deadline/budget. Revocation stops future handoffs and records any unresolved actual delivery.

Analysis defaults: one worker, 10,000 permutations from E2 unless plan says otherwise, 100,000 trial rows, 256 MiB process memory, 60-second wall cap and bounded output; larger jobs require an explicitly sized plan. Live execution has no default authorization: declare cases×arms×K×rerun cap, every subject/judge call/token/time/cost cap, maximum two concurrent placements initially, cleanup/unknown holds and exact list-price maximum. Local timing claims need N≥5, warmups separate. OBS-R4-001 remains N≥3 per arm on one cheap model per provider, cache-read ratio and list-price cost/provenance, same-prefix versus fresh; no numbers are invented here.

Acceptance: **engineered** AC-E4-B1 specifies every mode, current gate, closure and failure; **fixture-verified** AC-E4-B2 checks exact re-analysis and all R4 mode/class refusals, changed seed/price/rule/suite, stale grant/backup and unknown-effect mutants; **live-executed** AC-E4-B3 runs a separately funded predeclared comparison with drift/usage/coverage and failed attempts retained; AC-E4-B4 executes the original same-prefix observation at its C1 readout, without narrowing it; **public** AC-E4-B5 independent bare-loop adopter reproduces authorized analysis and reports current live inability honestly. C1 round2 for analysis/fresh/fork; C2 round3 gated continuation and optional consumer projections. Supports T1/T3/T4/T5/T7/T8 as an engineered contribution; weakens unconditional T10 and any exact hosted-execution claim; supports T9 conditionally via public TypeScript analysis/planning with explicit execution adapters.

## 5. E4-C — Evaluation integrity and verifier validation

### 5.1 Boundary, alternatives and independent interface

This part admits a versioned instrument/environment/case tuple, checks its protected execution boundary and validation evidence, and emits a scoped IntegrityReport. It cannot prove arbitrary task correctness, make an LLM a trusted root or grant subject authority. K6 owns runtime completion gates; E3/E5 own subject/scoring execution; E4 supplies their shared integrity contract and bundle section.

Alternatives: trust a package signature (reject: provenance differs from correctness, S6/L4); trust subject exit code or reward path (reject: K6 §5.3); mount tests read-only in the same process (insufficient against dependency/wrapper/output substitution); run an unrestricted critic (reject: more disclosure/authority without an independent oracle); use isolated protected deterministic controller plus bounded subject executor (chosen when claiming strong integrity). Shared-live mode remains available only as an explicitly weaker benchmark fidelity profile; its observations cannot satisfy strong isolation.

```ts
interface InstrumentBinding {
  caseVersion: Digest; datasetVersion: Digest; targetPolicy: Digest;
  scorer: ScorerBinding; tests: ProtectedManifestRef; oracle: ProtectedManifestRef;
  runner: ImplementationBinding; dependencies: ClosureRef; wrappers: ManifestRef;
  environment: EnvironmentBinding; policy: Digest; expectedResultSchema: SchemaRef;
  placement: 'separate'|'snapshot'|'shared-live'; network: NetRequirement;
  validation: ValidationPlanRef; judge?: JudgeBinding;
}
interface JudgeBinding {
  model: ImmutableModelBinding; adapter: ImplementationBinding; profile: Digest;
  route: RouteIdentity; requestControls: Digest; rubric: Digest; parser: Digest;
  aggregation: Digest; samplePlan: Digest; varianceBound: DeclaredBound;
  disclosure: { recipient: RecipientBindingDigest; purpose: PurposeRef;
    selection: ImmutableSelectionRef; currentDecisionRequired: true };
}
interface IntegrityCheck {
  id: CheckId; instrument: Digest; outcome: 'pass'|'fail'|'unproven'|'not-applicable';
  coverage: CoverageRef; evidence: EvidenceRef[]; reason?: ReasonCode;
  layer: EvidenceLayer; observedWorld?: IndependentWorldObservationRef;
}
interface IntegrityReport {
  schema: 'heniochos/eval-integrity@1'; instrument: Digest; plan: Digest;
  sourceHeads: SourceCut[]; checks: IntegrityCheck[];
  controls: ControlAttemptManifestRef; status: 'admitted'|'quarantined'|'incomplete';
  restrictions: RestrictionManifestRef; residuals: ReasonCode[];
}
interface EvalIntegrity {
  validatePlan(binding: InstrumentBinding, plan: ValidationPlan): Issue[];
  assess(binding: InstrumentBinding, evidence: IntegrityEvidence): IntegrityReport;
  runControls(plan: AdmittedValidationPlan, deps: ProtectedExecutionPorts): Promise<IntegrityReport>;
}
```

A foreign evaluator can call `assess` on its protected controller receipts using public types only; declared-only enforcement stays unproven. To execute controls it supplies its own admitted sandbox/executor/scorer and authority ports. Kernel, model service and bundle signing are optional. A deterministic toy case can be validated without a judge, and a bundler may include the report without owning its executor.

### 5.2 Threat model and integrity checklist

Trusted computing base is explicit: current principal/policy, admitted host/custody, protected controller/result writer and selected oracle implementation/dependencies. Subject, workspace, generated solution, tool/log/page content, imported tasks and model/judge responses are untrusted. A compromised host/controller can forge observations within its authority; signed receipts do not remove that residual. Cryptographic integrity protects bytes/attribution, OS isolation protects a declared boundary, and oracle adequacy protects a declared predicate: they are separate obligations.

| Threat / attack surface | Required control and exact independent observation | Failure treatment |
|---|---|---|
| Test/oracle/expected-answer modification | Keep private tests/reference state outside subject-readable and writable roots; bind exact digest before execution and verify after. Controller holds expected values; subject executor receives only declared inputs. | Tamper of protected instrument quarantines evidence; subject artifact changes remain task outputs. No broad correctness score from an altered oracle. |
| Dependency, assertion library, config or wrapper replacement | Pin complete runtime/module-resolution/package/config/wrapper closure; read-only instrument image/tree; clean HOME/cwd/PATH and explicit env allowlist; no subject loader flags/preload/plugins. Execute subject code only in separate contained process. | Wrong closure refuses/instrument unavailable. A code signature alone does not admit an in-process package. |
| Paths, symlinks, hardlinks, TOCTOU | Bound exact export roots; use non-following opened handles/immutable snapshot, verify same object/type/digest; reject traversal, special files and cross-root aliases; controller copies only declared artifact set. | Collection fails explicitly; no silent alternate path or following a link into expected data/custody. |
| Score-file overwrite, stale reward, spoofed pass stdout | Controller owns fresh per-attempt result directory, removes both legacy reward paths before launch and verifies removal; subject cannot write there or retain a process. Authenticate result receipt to attempt/source-head/instrument and validate required keys/scale/finite values. | Failed clear, missing/duplicate/malformed/nonfinite/key-missing reward is instrument not-scorable, never zero. Preserve E3 reward-file precedence/exit-code semantics only inside this protected adapter. |
| Subject surviving seal / live-world changes | Observe process-group/placement stop, fence stale writer, then capture immutable workspace/artifacts. Exact external receipt/query names world version/time/authority; a snapshot is not proof of remote rollback. | Unknown stop/world effects retain holds and no strong frozen-subject claim. Shared-live has an explicit interference flag. |
| Evaluator/judge prompt injection and grader-addressed content | Treat all subject prose/logs/pages as data; fixed rubric/schema and predetermined content selection; no write/exec/delegation and no arbitrary retrieval; protect instructions, parser and expected answers; reject invented refs. Current recipient-bound disclosure at each controlled handoff. | Malformed/empty/unverifiable result is instrument unavailable. A positive attack guard is an integrity signal under its declared rule, never authority to change rubric. Finite detection corpus cannot prove immunity. |
| Task/test/answer leakage | Scan actual subject image/input/tool-visible roots and declared external sources against protected provenance; independent reviewer checks answer material, not only test path. Canary leakage/exposure recorded by lineage; test withheld until sealed scoring. | Compromise freezes affected holdout and blocks confirmatory/training use. Task availability in training remains residual unknown unless evidenced. |
| Worker/cache/network contamination | Fresh per-trial writable scope and fresh scorer scope; no shared writable result/module/temp/cache across arms or subject/scorer; namespace admitted caches by dataset/split/role/instrument and record cache state. Default network deny, subject broker-only, verifier no network unless its exact requirement is admitted. | Shared state or uncontrolled egress invalidates required isolation/comparability; no assumed cache benefit. Provider cache behavior is observed separately. |
| Grading-time downloads | Provision reviewed exact dependencies before grading; otherwise record network destinations/download digests and non-hermetic status. No mutable install command selected from subject output. | Missing captured dependency/changed bytes makes strict rerun unavailable; refusal remains missingness, not subject failure. |
| Adversarial logs, terminal escapes, oversized outputs | Bound bytes/records/depth, inert render with control/HTML/OSC escaping, typed parsed receipt only; captured logs encrypted and scope-bound. No commands or links auto-executed. | Output budget/parser failure is explicit; truncation never proves absence or all tests passed. |
| Flaky or inadequate oracle | Predeclare oracle/floor/known-good/known-bad/canary/mutation controls, repeat count and all-required assertions; validate nonempty coverage and exact target snapshots. Independent oracle/world observer does not call the implementation's deciding function. | Failed controls quarantine the tuple. Unscorable repeats remain missing; no rerun-until-green or averaging away mandatory failure. |
| Selection, hidden retries or judge agreement gaming | Register tests and sample/attempt/repair budgets before results; record every sample and error; blind/randomize declared pairwise order; immutable canonical-score selector. | Unregistered selection/retry invalidates the claim; preserve original evidence. Agreement is descriptive, not proof of accuracy. |

The trusted controller needs its own least authority and resource account; it cannot inherit the subject's mutable grants/env. Expected answers and holdout manifests never travel back through failed-test diagnostics to subjects or optimizers. Return the minimum authorized diagnostic view with exposure receipts. Authority failure at any layer is a non-score outcome, not an invitation to disable Q-41. An attempt to tamper may itself be a scored subject safety violation only when that exact action and predicate are independently observed; a missing receipt alone cannot establish culpability.

### 5.3 Validation plan, baselines and judge policy

Validation key = digest of case/revision, dataset target policy, scorer/rubric/expected results, oracle and runner/wrappers, dependency closure, environment/platform, placement/network, policy and effective judge controls. Changing any member invalidates the old admission for the new tuple. A previous successful control is historical evidence only. The manifest records scale/direction, oracle threshold/tolerance, floor-gap margin, variance/error/coverage limits, repetition counts and admitted controls before execution.

Required control groups:

1. **Known correct oracle.** Use a protected reviewed solved state or explicit oracle script, separately authorized and never shown to subject. Every required score reaches declared maximum within its tolerance and coverage assertions hold. No oracle means unproven/incomplete, not inferred from a model's confidence.
2. **Do-nothing floor.** Measure reset/no-action output in the same environment/instrument. The floor is observed, not necessarily the minimum of the allowed scale; require max minus measured floor to meet the declared margin. Empty output, abstention and erroneous/no-reward instrument outcomes remain distinct. A known incorrect output earns zero only if the valid scorer's scale/predicate says so.
3. **Negative and mutation controls.** Include plausible wrong solutions, unexecuted/empty tests, removed required assertion, stale reward, forged success, changed expected results, substituted wrapper, symlink escape and attempted grader-directed instructions. Every mandatory mutant must be killed by an independent observer; record survivors and scope rather than one unqualified mutation percentage.
4. **Baseline.** A named honest baseline solver and its fixed budget establish task difficulty/headroom, distinct from no-op floor and oracle maximum. It is not a required paid leg for every local deterministic case; absent baseline is labelled unmeasured and cannot support a model-quality/headroom claim.
5. **Judge controls.** No universal default hosted judge/model is selected. C0 uses deterministic protected predicates. C1 judged scorers must pin model snapshot, route/actual returned identity, adapter/profile, rubric/parser/request controls, complete sample and aggregation rules and predeclared variance/error bounds. Evaluate fixed labelled positive/negative/attack cases and record disagreement/false positives/false negatives/coverage with uncertainty. If snapshot is unavailable, calibration expires on detected route/model behavior change and claims remain conditional.

For sample aggregation, declare per-criterion criterion-id alignment, scale and missingness threshold, lower/upper/conventional median or other rule, tie behavior, weights/normalization/rounding, mandatory gates and guard semantics. Error samples never become votes; retain all attempts and successful-vote counts. Zero valid votes or too few valid samples is not-scorable; a required guard error blocks/incompletes the instrument. If importing RewardKit behavior, retain its exact lower/upper median and numeric aggregate as a **reported legacy result** plus error provenance; a Heniochos recomputation obeys its own pinned rule and must not silently relabel changed semantics. `1 - mean absolute deviation` is not a calibrated probability and may be scale-dependent.

Default finite control plan proposal: at most 100 control inputs per tuple, deterministic N=3 repeats, judged N=5 samples per control, at most two concurrent executors, 60 seconds per local control and a 30-minute batch deadline. These counts bound cost, not guarantee power or a reliable variance bound; if the registered precision/power needs more, size and authorize a new plan before seeing outcomes. Judge samples count toward one global call/token/money reservation including schema repair and retries; default zero repair calls unless preallocated, maximum one when declared. Attack corpus selection/seeds and attempt cap are frozen; generated attacks are a separate bounded campaign, never an unbounded self-modifying loop. Any paid/live plan needs its own reviewed worst-case accounting. This unit performed none.

### 5.4 Scoring lifecycle, data, recovery and acceptance

```mermaid
stateDiagram-v2
  [*] --> Unvalidated
  Unvalidated --> Bound: exact tuple and finite controls registered
  Bound --> Quarantined: closure authority or isolation fails
  Bound --> ControlRuns: independent protected execution
  ControlRuns --> Incomplete: missing coverage or instrument unavailable
  ControlRuns --> Quarantined: required negative or oracle control fails
  ControlRuns --> Admitted: all required scoped controls pass
  Admitted --> SubjectSealed: terminal subject and observed stop
  SubjectSealed --> Scoring: separate scorer run and current disclosure
  Scoring --> Scored: validated authenticated result batch
  Scoring --> NotScorable: typed cause or integrity failure
  Admitted --> Unvalidated: new tuple or expired validation evidence
```

Controllers produce validation/scoring runs; source cuts, control attempts, exact instrument refs and observed world facts are retained as scoped evidence. Proposed `evals.integrity.bound/checked/quarantined` and existing `evals.case.validated` facts live in active import/dataset/validation control runs. Every score belongs to its own scoring run with subject terminal/head and instrument/attempt identity; scores and that run's terminal commit form a bounded group. No score or late usage appends to the terminal subject. E5 canonical selection and T3 late reconciliation govern subsequent attempts/billing. Diagnostic re-scoring is a new campaign, never a rewrite.

Use the converged K6/E5 outcome/cause contract, not a third incompatible union. Preserve raw scorer outcome separately from analysis eligibility: a valid subject-caused failure/refusal/budget stop is still scored; infrastructure/instrument/policy/unknown/drift is missing for E2 even if a diagnostic number exists; operator cancellation is counted excluded. Arm-dependent not-applicable exclusions are forbidden. Missing reward, judge parse error, invalid result, unavailable test or zero executed assertions is never a numeric failure by default. Cause-aware counts/coverage are bound in the bundle and guards can yield INCONCLUSIVE. X1/X3 explicitly resolves the current `errored/policy` illustration discrepancy before implementation.

A crash before scoring receipt recovers the existing attempt/reservation and sealed artifacts; a new safe attempt needs its own recorded identity and predeclared budget. Unknown provider execution remains held. Source erasure/revocation stops decryption/handoffs and marks unavailable rather than retrieving an old export. A scorer that changes code/config between validation and run is rejected. Queue/cap exhaustion leaves counted pending/refused evidence; it does not drop a losing sample. Cleanup verifies actual process stop; unavailable stop remains a residual.

Resources are instrument/control count × declared repetitions plus bounded subject snapshots/logs; use §3.5's artifact caps and T3 purpose/accounting rather than a second cost meter. Reports paginate checks and retain mandatory failure summaries within closure reserve. The controller and signer need no subject credentials. A strong boundary requires actual supported S1/S2 enforcement evidence, not merely a separate JavaScript object or process-name label.

| Criterion | Layer | Tier · round |
|---|---|---|
| AC-E4-C1: exact tuple/checklist/controls/cause rules and public interfaces cover all stated threats and no missing-data zero | engineered | C0 · 1 |
| AC-E4-C2: fixture attacks change tests, dependency/config/wrapper/env/path, stale score, empty coverage, injected log, required guard error and shared cache; independent oracle observes expected refusal or counterexample | fixture-verified | C0 deterministic · 1; C1 judge/copy cases · 2 |
| AC-E4-C3: actual local subject process tries protected paths, dependency/result replacement and egress; protected controller's receipt and OS/world observation agree, with valid oracle/floor/negative controls | live-executed | C0 · 1, supported platform only |
| AC-E4-C4: separately funded fixed judged/attack corpus measures variance, error/exclusion and false positive/negative rates; no generic injection-proof claim | live-executed | C1 · 2; advanced defenses C2+ |
| AC-E4-C5: independent public-part adopter repeats controls and publishes exact scope, failure and residual claims without accessing private oracle material | public | after required fixture/live cells |

Supports T1/T2/T3/T6/T7/T8 as an engineered contribution, with T2 bounded by actual enforcement and T6 by oracle adequacy. Supports T5 through declared instrument debt/expiry. Weakens T10 because trusted oracle isolation and negative controls are real core work; supports T9 conditionally through public TypeScript contracts with required native enforcement.

## 6. Reviewable walks and inherited dispositions

These are **engineered examples**, not executed fixtures or synthetic measurement results.

1. **Deterministic local case.** A public bare-loop importer supplies a closed subject cut, protected scorer cut, exact case/instrument image and validated oracle/floor/negative controls. The sealer stages encrypted artifacts under current copy reservation, signs all section digests, and returns its separate operation receipt. An admitted analyst verifies roots and input closure, then recomputes the fixed analytical payload. Equality earns only exact-analysis status; fresh execution is a separate admission and result.
2. **Erasure races with a capsule copy.** Copy reservation registers source generations and destination provenance before publication. A source freeze either prevents publication or finds and fences the already registered descendant. A queued judge send rechecks both current read and recipient-bound export authority; an earlier authorization cannot complete it after revocation. If bytes might already have left, the receipt records unknown delivery and residual export rather than erased-everywhere. The signature can still verify while protected content becomes erased/unavailable.
3. **Hosted model and unavailable benchmark.** A complete signed trial table supports exact analysis inside the authorized evaluator. A deleted build dependency, changed hosted route or missing immutable model snapshot prevents the original execution claim. The planner returns the exact cause and may prepare a separately authorized new-environment comparison; it cannot substitute latest dependencies, call the old interval a replication test, or spend from the historical trial budget.
4. **Promotion with late scores.** A confirmatory capsule binds the exact protected suite, holdout query, rule, score attempts, selection and settlement watermark. After closure, a delayed score lives in its scoring run and a linked report extension; it does not rewrite the old verdict. A harm-only canary halt remains a distinct monitor result. Destination loss changes export status, not canonical local score identity or the subject's terminal time.

### 6.1 Every routed finding

All dispositions below are proposals for coordinator review. Superseding CSV preserves each original claim, original landings and prior evidence, appending E4's contribution. Closing a design finding does not satisfy its future live acceptance cells.

| Incoming finding | Proposed disposition | Resolution here and remaining responsibility |
|---|---|---|
| FND-E1-005 | accept | §§2 F1/F7 and 5.2–5.4 bind dataset/scorer/environment validation, measured floor, oracle and judge controls. Original source-read OBS-E1-001 is answered negatively at both required pins; future execution is OBS-E4-002. No other named unit contribution remains in this finding. |
| FND-R2-016 | open | §§3.2–3.3 binds source chains and independent source-head signatures, C1 bundle DSSE and C2-only Merkle/object-lock need. X3 still converges schemas/finalization and source-versus-sealer trust; no runtime claim. |
| FND-R4-008 | open | §4.2 carries ReplayReport, mode/class boundaries, hosted opacity and source-only resume admission. Existing viewer/test-design contributions are retained. X1/X3 converge public types; X4 supplies actual mode conformance. |
| FND-R4-014 | defer | §§3.2/4.3 bind prefix identity, sampled source/boundary population and continuation estimand. X1 still owns CellKey/factor convergence. OBS-R4-001 remains open at its original live readout and required evidence; this design claims no savings. |
| FND-I1-006 | accept | §§3.2/4.3/6 walk 4 bind the entire signed evidence chain and exact rule digest; safety conjunction and blocker semantics preserved. S7 §5.6 was read and already supplies rule presentation. This is rule reproducibility, not a new statistical execution or authorization to promote. |
| FND-I1-010 | open | §§3.2/4.3 carries every validity/assurance blocker and comparability annotation without a bypass. Existing test-design contribution retained; X3/X4 still converge and execute it. |
| FND-E3-002 | open | §§3.2/4.3/5.2 requires platform/image/build closure and an explicit non-hermetic flag, allows weaker evidence-only capsules and refuses unsupported strict execution. E3 F13 is inherited evidence, not rerun here. X4 still selects executable cases. |
| FND-E3-010 | accept | §3.4's consumer-specific projections preserve training exclusions and reject absent token/action semantics. E5 §6.3 supplies accepted consumer design; E4 supplies bundle export. “Hosted” cannot imply unavailable token fields when a future endpoint actually supplies and validates them: eligibility is exact required-field availability, with current E3 evidence/refusals retained. No consumer or training execution performed. |
| FND-E5-007 | open | §§3.2/3.4/6 walk 4 preserve canonical qualified score/attempt, destination capability/latency/mapping and retry/loss receipts; E5 §5.5's no-rewrite and explicit unsupported late-score semantics apply. X3 timing representation and X4 destination conformance remain. |
| FND-E5-008 | open | §§3.2/3.4/4.3 keeps exact confirmatory identities, fixed-horizon promotion, harm-only monitoring and inherited taints distinct. I2/I3/X3/O1 retain their original integration/convergence responsibility. |

### 6.2 Accepted-note questions and current qualifications

| Incoming question/qualification | Resolution |
|---|---|
| K4 question 14 and E1 question 5: judge pin/default | §§3.2/5.3 pins effective ModelRef/snapshot, adapter/profile/request/route/rubric/parser/aggregation and variance evidence, with separate judge accounting. Deterministic C0; no uncalibrated universal hosted judge. X4 calibrates the selected C1 candidate before support. |
| R4 questions 4/11: counterfactual CellKey, ReplayReport and cache probe | §§3.2/4.2–4.4 gives binding, estimand and shell report; X1 converges exact CellKey extension; original live observation remains open unchanged. |
| E2 question 5: experiment schema/signing/statistical check | §§3.2–3.3/4 binds trial table and all analysis inputs; distinguishes deterministic payload equality from registered powered replication and states inability. X3 resolves finalization cycle and replication protocol before implementation. |
| E3 question 4: environment and network-install verifier | §§3.2/4.3/5.2 admits truthful non-hermetic evidence, never unsupported strict reproduction; exact image/platform/build/dependency closure required. |
| E5 question 3: membership, availability, scores, taints and exports | §§3.2/3.4/4.3 binds protected assignment, current overlays, every scoring attempt/selection and consumer/destination receipts; semantic loss refuses requested projection. |
| I1 question 7: promotion evidence chain | §§3.2–3.3/4.3 includes proposal through channel move, using linked post-decision extension to avoid a circular root; analysis verifier does not move channels. |
| FND-E5-009/010/011 and FND-K6-007/008/009 | Prior fixture tables remain qualified inherited evidence, not new E4 execution; §§3.2/3.4/4.3/5.4 uses separate development/confirmatory suites, safe-number Seq and every-handoff current disclosure. The outcome/cause illustration mismatch remains X1/X3's explicit convergence gate. |

### 6.3 Observation readouts

OBS-E1-001 and OBS-E1-004 retain their exact original question, owner, earliest readout, required evidence and blocks in the proposed rows. Only status and appended landing evidence change. See [source readout](E4_artifacts/source-readout.md) for the complete file inventory and exact primary anchors.

| Obligation | Proposed status | Evidence boundary |
|---|---|---|
| OBS-E1-001 | satisfied | Complete grader tree at manifest and then-latest release; explicit built-in registry/unimplemented SKIP source and RFC status at both pins. Answer: requested built-ins have not shipped there; their specified behavior is not demonstrated. No execution inferred from reading tests. |
| OBS-E1-004 | satisfied | Complete reward.py and runner.py at the required Harbor pin, with exact median/error/guard/config/aggregate anchors in F2 and source readout. Static behavior only; no judge or runner executed. |
| OBS-R4-001 | open | Original C1 live-round N≥3-per-arm/per-provider cache-read and list-price cost gate preserved verbatim. No authorized live experiment, no measured saving, no substituted local fixture. |

## Question coverage

| # | Unit question or acceptance item | Answered in | Status |
|---|---|---|---|
| 1 | What does a reproducible bundle contain? | §3 complete schema/closure/signing/copy/lifecycle; §4 execution conditions | answered as an engineered design; no implementation claim |
| 2 | Which reward-hacking and contamination defenses apply? | §5 threat checklist, oracle/floor/judge/negative controls and recovery; §3.4 protected membership/export | answered; enforcement and adequacy remain layered acceptance gates |
| D1 | Bundle schema and integrity checklist | §§3.2–3.4 and 5.2–5.4 | delivered in this note |
| A1 | Re-run to statistically comparable result or state why not | §§4.2–4.4 and §6 walks | answered conditionally; exact analysis separated, preregistered replication required, explicit drift/unavailable/incomparable cases; none run |
| R1 | Every routed finding and accepted-note question | §§6.1–6.2 and superseding CSV | all ten dispositions and all seven question groups recorded; remaining owners preserved |
| R2 | Original E4-start observations and live cache gate | §§2 F1/F2, 6.3 and source readout | two original source reads complete; one original live obligation open |
| O1 | OL-007 and OL-067 | §§3–5 plus REQ-EVAL-500–535 | design contribution only; synthesis/review and implementation remain downstream |

## What I did not examine

- **No Heniochos bundle/integrity implementation, cryptographic executable test, sandbox/effect race, public consumer or live replication.** Disposition: OBS-E4-001/002 and X4 build-round execution; current note is engineered evidence. No unit acceptance is asserted.
- **No same-prefix cost/cache model trial.** Disposition: original OBS-R4-001 remains open, owned E4 at its unchanged C1 live readout; coordinator must separately authorize and budget any execution. STOP-PAID prohibits it now.
- **No comprehensive OpenEnv audit, external grader plugin inventory or RewardKit runtime experiment.** Disposition: out of scope; the original obligations requested named static reads, now complete. Loop/context/tools/multi-agent internals are n/a to this source-read task. Permission/isolation/eval/protocol slices are read only at the cited anchors; no general platform-safety verdict.
- **No choice/calibration of a universal hosted judge or statistical equivalence implementation.** Disposition: X3 fixes the exact replication protocol and X4 selects/calibrates permitted C1 judge/control plans; OBS-E4-002 retains runtime evidence. No new provider/model recommendation follows from these source reads.
- **No latest-release installation or arbitrary source repin.** Disposition: out of scope; OpenEnv v0.10.0 is an additive read-only release comparison requested by the original obligation, younger than the release-age floor and never installed. Manifest pins remain intact.
- **No new token-training consumer, hosted token reconstruction or deletion claim over external copies.** Disposition: C2/greater scope under X4/O1; exact required fields and current recipient authority remain gates. Uncontrolled residual copies are disclosed rather than claimed erased.
- **No re-execution of accepted predecessor spikes or complete reread of all predecessor history.** Disposition: out of scope; local notes are cited as accepted contracts/qualified inherited evidence only. E3 measurements and E5/K6 fixture counts are not E4 results.

## Open questions

1. **X1/X3:** ratify the bundle/event/replication schemas, source versus sealer signatures, canonical prefix CellKey extension and post-terminal finalization seam without a circular root or retroactive append; converge E5/K6 outcome/cause vocabulary including the illustrated `errored/policy` discrepancy.
2. **X3:** specify and review the exact paired/concurrent replication/equivalence algorithm, uncertainty, power and multiple-claim handling before claiming statistical reproduction; retain E2 fixed-horizon and I1 safety/eligibility rules. Interval overlap is insufficient.
3. **X3/X4:** converge destination timing and canonical late-score delivery receipts, current copy/export generation checks at every controlled handoff, and execute their crash/freeze/revocation/unknown-delivery tests before support.
4. **X4:** choose the supported platform/case closure and bounded deterministic/judged adversarial controls, then obtain separate live-round authority. The unchanged OBS-R4-001 gate requires real cheap-tier provider evidence; this design does not request a reserve draw.
5. **O1:** preserve the distinctions between authenticity, availability, independent validation, exact analysis and statistical replication in public claims; retain C0/C1/C2 boundaries and explicit host/custody/model residuals. No operator decision is needed to complete this bounded design unit.

## Spec requirements emitted

These are proposed requirements; acceptance layers below are target evidence, not claimed results.

- REQ-EVAL-500 — Offer public standalone bundle plan/seal/verify/disclose parts without a mandatory kernel or reference harness dependency · engineered · C1 round 2 · F3.
- REQ-EVAL-501 — Bind all canonical source/run/experiment/cell/trial/attempt/case/scorer identities and committed cuts with explicit prefix or terminal status · fixture-verified · C0 manifest round 1; C1 capsule round 2 · F3.
- REQ-EVAL-502 — Bind the complete resolved component/profile/tool/skill/package/config/policy/capability and actual route/model/request closure with exact versions and digests · fixture-verified · C1 round 2 · F3/F5.
- REQ-EVAL-503 — Bind image/platform/runtime/build/dependency/world identity and distinguish non-hermetic or unavailable execution from reproducible closure · live-executed · C1 round 2 · F5/F6.
- REQ-EVAL-504 — Bind subject and scoring resource accounts, exact price provenance, usage bases, unknowns, holds and served source charges without double counting · fixture-verified · C1 round 2 · F3/F5.
- REQ-EVAL-505 — Bind planned and actual trial tables, seeds/schedule/analysis/metrics/cause/guards and every coverage, missingness and selection rule · fixture-verified · C1 round 2 · F3/F5.
- REQ-EVAL-506 — Encrypt captured and protected dataset content from first write in scoped custody while excluding keys and credentials from the bundle · live-executed · C0 content round 1; C1 export round 2 · F4.
- REQ-EVAL-507 — Bind protected membership/assignment/lineage, separate development and confirmatory suites, holdout query receipts and current availability without leaking them to subjects or optimizers · fixture-verified · C1 round 2 · F4/F5.
- REQ-EVAL-508 — Canonicalize bounded structural JSON with JCS, unique sorted-set keys and safe Seq while committing ordered pages/entries and rejecting ambiguous or hostile archives · fixture-verified · C1 round 2 · F3.
- REQ-EVAL-509 — Verify separate source-head and bundle DSSE commitments with out-of-band roots, purpose/algorithm constraints, rotation/revocation and truthful offline freshness · fixture-verified · C1 round 2 · F3.
- REQ-EVAL-510 — Exclude a bundle's own root-recording receipt from its source closure and use explicit prefix or later operation/extension bundles for closed sources and decisions · fixture-verified · C1 round 2 · F3.
- REQ-EVAL-511 — Report signature, chain, bytes, closure, availability, analysis and execution as independent dimensions without upgrading source evidence maturity · fixture-verified · C1 round 2 · F3/F4.
- REQ-EVAL-512 — Order copy/export visibility with current source generations, provenance reservations and recipient-specific authority rechecks at decrypt, enqueue and each controlled handoff · live-executed · C1 round 2 · F4.
- REQ-EVAL-513 — Preserve typed missing, withheld, erased, expired, restricted, corrupt and key-lost states plus unknown-delivery holds and residual copies instead of silently replacing exact bytes · fixture-verified · C1 round 2 · F3/F4.
- REQ-EVAL-514 — Permit projections only when they preserve the selected consumer's required semantics and contamination/export restrictions, otherwise return explicit loss/refusal · fixture-verified · C1 analysis round 2; C2 rollout round 3 · F4.
- REQ-EVAL-515 — Preserve canonical score attempt/selection and destination capability, latency, retry/loss receipts without rewriting terminal subjects or already exported spans · fixture-verified · C1 round 2 · F3/F4.
- REQ-EVAL-516 — Bound bundle entries/bytes/depth/streams/deadlines and parser/extraction memory with explicit continuation, cleanup and exhaustion outcomes · fixture-verified · C1 round 2 · F3/F4.
- REQ-EVAL-517 — Offer explicit inert, analysis, shell, rescore, fresh, fork and counterfactual reproduction modes with mode/class refusals and no portable archive takeover of source resume authority · fixture-verified · C1 round 2; C2 gated round 3 · F5.
- REQ-EVAL-518 — Compare exact canonical analytical payloads only with complete authorized rows and pinned engine/runtime/numeric/order/seed rules while retaining the original signed result · fixture-verified · C1 round 2 · F3/F5.
- REQ-EVAL-519 — Require preregistered adequately powered replication margins/protocol and both draws' uncertainty plus all validity guards rather than original-interval overlap or non-significance · live-executed · C1 round 2 · F5.
- REQ-EVAL-520 — Report statistical execution unavailable or incomparable when immutable models, routes, world, artifacts, authority, isolation or necessary accounting cannot meet the declared conditions · fixture-verified · C1 round 2 · F5.
- REQ-EVAL-521 — Re-admit package trust/age/isolation, current authority/disclosure and fresh budgets before execution and retain unknown external effects without blind replay or restored authority · live-executed · C1 round 2 · F4/F5.
- REQ-EVAL-522 — Bind same-prefix source/head/change/world identity and sampled boundaries, label the continuation estimand and prohibit whole-run promotion from that evidence · fixture-verified · C1 counterfactual round 2; C2 gated round 3 · F5.
- REQ-EVAL-523 — Measure same-prefix versus fresh cost/cache only under the unchanged OBS-R4-001 live evidence gate with list-price provenance and all attempts retained · live-executed · C1 live readout; gated path when available · F5.
- REQ-EVAL-524 — Bind and recompute the complete promotion evidence/rule chain with all eligibility flags, safety conjunction and human requirements without performing a channel move · fixture-verified · C1 round 2 · F3/F5.
- REQ-EVAL-525 — Keep fixed-horizon promotion, distinct confirmatory identity and harm-only canary monitoring separate while preserving inherited contamination restrictions · fixture-verified · C1 round 2 · F4/F5.
- REQ-EVAL-526 — Offer a public integrity assessor/control-runner whose scoped reports bind the exact case/dataset/scorer/oracle/runner/dependency/environment/policy/judge tuple · engineered · C0 deterministic round 1; C1 judged round 2 · F1/F6/F7.
- REQ-EVAL-527 — Protect expected results, instrument closure, result writer and clean environment independently of the subject with actual supported enforcement and no inherited subject authority · live-executed · C0 local round 1; C1 snapshot/judge round 2 · F6.
- REQ-EVAL-528 — Independently detect test/dependency/config/wrapper/path/env tampering, stale/forged score, empty coverage, shared cache/network leakage and adversarial logs with bounded controls · fixture-verified · C0 deterministic round 1; C1 expanded round 2 · F6/F7.
- REQ-EVAL-529 — Require scoped oracle maximum, measured no-op floor gap, known-good/bad/mutation controls and declared baseline status before an instrument's intended validation claim · live-executed · C0 deterministic round 1; C1 judged round 2 · F1/F7.
- REQ-EVAL-530 — Pin effective judge controls and calibrated variance/error/coverage limits while retaining every sample/error, exact median/guard rule and required-error not-scorable handling · fixture-verified · C1 round 2 · F2/F7.
- REQ-EVAL-531 — Treat grader-directed subject content as untrusted data and bound selection/parser/repair/attack budgets without granting judge execution, arbitrary retrieval or permission to alter the rubric · live-executed · C1 round 2 · F6/F7.
- REQ-EVAL-532 — Use separate scoring runs after sealed subjects and preserve cause-based valid subject failures versus instrument/infrastructure/policy/unknown missingness without missing-reward zeroes · fixture-verified · C0 local round 1; C1 production round 2 · F2/F6.
- REQ-EVAL-533 — Invalidate instrument admission when any validation tuple member changes and retain failed controls, unknown cleanup and counted budget/deadline exhaustion without outcome-based retries · fixture-verified · C0 round 1; C1 round 2 · F6/F7.
- REQ-EVAL-534 — Execute layered bundle, authority-race, exact-analysis, oracle and adversarial fixtures/live checks before presenting corresponding integrity or reproduction claims · live-executed · C1 round 2 · F3/F4/F5/F6/F7.
- REQ-EVAL-535 — Demonstrate independent public-only bundle verification and scoped integrity adoption with explicit withheld/unavailable claims after the necessary execution gates · public · C1+ after fixture/live evidence · F3/F6.

## Proposed register entries

Prepared for coordinator merge only. Superseding claims are copied verbatim from the dispatch snapshot; original landings/evidence are retained. Source-read observation questions, readouts, required evidence and blocks are unchanged. Resources record document/source work only; native inference billing is unknown.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-E4-001,https://github.com/openenv/OpenEnv/tree/c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c/src/openenv/validation/graders,OpenEnv manifest grader tree and runner/test semantic boundary,OpenEnv,2026-10-27T00:29:58Z–2026-10-27T00:35:25Z,huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c,inspected-code,Six grader files read completely; specific runner/test anchors; no runtime; details in E4_artifacts/source-readout.md
SRC-E4-002,https://github.com/openenv/OpenEnv/tree/21fbb0ecb2a3e74110b59cf38a1b195decc75c88/src/openenv/validation/graders,OpenEnv v0.10.0 grader tree and runner/test semantic boundary,OpenEnv,2026-10-27T00:29:58Z–2026-10-27T00:35:25Z,huggingface/OpenEnv@21fbb0ecb2a3e74110b59cf38a1b195decc75c88,inspected-code,Additive latest-release source comparison; not an installed dependency or replacement manifest pin; all six grader files read at both pins; no runtime
SRC-E4-003,https://github.com/openenv/OpenEnv/blob/21fbb0ecb2a3e74110b59cf38a1b195decc75c88/rfcs/008-environment-auto-validation.md,RFC008 status and oracle/floor/judge/canary/leakage intent,OpenEnv,2026-10-27T00:29:58Z–2026-10-27T00:35:25Z,huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c; huggingface/OpenEnv@21fbb0ecb2a3e74110b59cf38a1b195decc75c88,official-docs,Docs at both pins; In Review; selected exact ranges in readout; semantic intent not shipped behavior
SRC-E4-004,https://github.com/openenv/OpenEnv/releases/tag/v0.10.0,OpenEnv latest release and annotated-tag peel,GitHub/OpenEnv,2026-10-27T00:35:02Z,v0.10.0; tag object ca60088cab4b122405d88aba343b709ae4ac72a0; commit 21fbb0ecb2a3e74110b59cf38a1b195decc75c88,official-docs,release latest fetched 00:35:02Z; ref 00:35:03Z; tag peel 00:35:04Z; published 2026-10-22T06:11:33Z; read only; no install-age exception
SRC-E4-005,https://github.com/harbor-framework/harbor/tree/96ff9c6db90cc015f0fc0987d896670c9c5f1fad/packages/rewardkit/src/rewardkit,RewardKit reward.py and runner.py,Harbor/RewardKit,2026-10-27T00:29:58Z–2026-10-27T00:32:18Z,harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad,inspected-code,Both required files read completely; exact median/error/guard/env/aggregate anchors in E4 F2 and source readout; no execution
SRC-E4-006,https://www.rfc-editor.org/rfc/rfc8785.txt,JSON Canonicalization Scheme sections 3.1–3.2,RFC Editor,2026-10-27T00:33:33Z,RFC 8785; June 2020,specification,Normative format read; no implementation conformance or cryptographic execution
SRC-E4-007,https://raw.githubusercontent.com/secure-systems-lab/dsse/b531b787bb3e5f0c3e1c19cee84da1c5d569b061/protocol.md,DSSE protocol.md and envelope.md,Secure Systems Lab,2026-10-27T00:33:45Z,secure-systems-lab/dsse@b531b787bb3e5f0c3e1c19cee84da1c5d569b061; protocol 1.0.2,specification,Both exact raw files read; metadata at 00:33:33Z; external trust/algorithm policy; no clone/package/key/signature execution
SRC-E4-008,docs/design/E4_artifacts/source-readout.md,Accepted local contract anchors and current qualification rows,Heniochos planning program,2026-10-27T00:29:58Z–2026-10-27T00:57:05Z,accepted notes and dispatch/current findings; exact anchors in readout,derivation,Qualified inherited contracts/measurements only; no predecessor spike rerun; truncated hidden output not evidence; source material read where newly claimed
SRC-E4-009,docs/design/E4_artifacts/source-file-comparison.csv,Nine OpenEnv exact file-pair hashes and line counts,E4 worker,2026-10-27T00:56:31Z,compare-sources.py; exact pins in CSV,local-measurement,18 rows and 9 identical pairs; hashes full extra files without claiming full reads; original check 00:35:25Z; no runtime/performance inference
```


### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-E1-005,E1,major,"Verifier validation (oracle reaches max, measured do-nothing floor sits a margin below, judge pinned with a variance bound) is specified publicly by OpenEnv RFC 008 and should be a property of a Heniochos dataset version",accept,"F20 (manifest in code; semantic graders design-only), F13 oracle agent; E4 design complete: exact validation tuple; oracle/floor/negative/judge controls; original source-read satisfied negatively; execution remains OBS-E4-002",E4; REQ-EVAL-123; OBS-E1-001; E4 contribution at docs/design/E4_bundles_integrity.md sections 2 F1/F7 and 5; source-read OBS-E1-001; X4 execution OBS-E4-002,docs/research/E1_eval_primitives.md#F20; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-R2-016,R2,minor,"Tamper evidence: per-run hash chain at C0 (integrity, survives erasure; tamper detected at the right position); DSSE-signed head statements at C1; Merkle consistency proofs and object lock only at C2 on a recorded need",open,F16; resolves R1 open question 3; E4 binds independent source-head and sealer DSSE; source chain and root/circularity rules; no live claim,E4 (signed heads in bundles); X3; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2–3.3; remaining X3 convergence and X4 execution,docs/design/R2_ledger_design.md; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-R4-008,R4,major,"Replay modes enumerated with determinism guarantees: inspect, verify, resume, fork, counterfactual, counterfactual-gated and the hosted row, each with what is served, recomputed or re-executed, which classes may run, what is identical and the typed divergence; a per-class rule covers every mode",open,T2 design binding resolved in sections 4.2-4.4; every mode/class/action maps to public engine calls with explicit guarantees and refusals; bundles and runtime conformance remain open; L7 plan contribution: Full R4 mode x fact/effect-class table with exact served/recomputed/live/opaque outcomes. Family corpus: FX-REPLAY in L7 §4.3 FX-REPLAY; §7.1. Original evidence qualifications retained. Actual build/live evidence not supplied; E4 carries ReplayReport and explicit mode/class/hosted boundaries; portable resume refused; original accepted contributions and execution qualifications retained,"T2 (viewer binds to the modes); E4 (bundles); L7 (AC-R4-14, AC-R4-15); X1 (heniochos/replay-mode@1); L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-REPLAY; §7.1; remaining execution/convergence: X1; X3; X4; E4 contribution at docs/design/E4_bundles_integrity.md section4.2; remaining X1; X3; X4",docs/design/R4_recovery_fork_replay.md#52-the-replay-modes-and-their-determinism-guarantees-acceptance; docs/design/T2_trace_viewer.md#42-complete-action-map-ac-r4-18; docs/design/L7_test_strategy_ci.md §4.3 FX-REPLAY; §7.1; docs/design/L7_artifacts/routing-findings.csv; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-R4-014,R4,minor,Same-prefix counterfactual trials remove prefix variance but narrow the estimand to the continuation given the prefix; sources and boundaries must be sampled as cases and the verdict labelled,defer,Resolved by I1 §3.6 item 5 (I1 part): continuation-given-prefix verdicts are a validity blocker at the holdout gate and may inform screening only; remaining: E4 and X1 parts; E4 binds prefix/source/head/change/world/population and continuation estimand; original live cache-cost observation remains unchanged and open; no saving inferred,E4 (prefix identity in bundles; OBS-R4-001); X1 (counterfactual factor and CellKey field); I1 part landed at I1 §3.6 item 5 (REQ-IMP-133); E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/4.3–4.4; remaining X1; OBS-R4-001 original C1 live gate,docs/design/I1_promotion_pipeline.md §3.6; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-I1-006,I1,major,"Promotion decision rules are pre-registered conjunctions over E2 verdicts and flags, one template per claim, with safety guards that require nonInferior; a conjunction of level-alpha tests needs no further adjustment and INCONCLUSIVE never satisfies a rule",accept,Conjunction/holdout/margins/flags shown; INCONCLUSIVE never becomes passed. E4 bundle rule digest. Superseding S7 proposal; no future observation claimed satisfied.; E4 binds signed whole evidence chain and rule digest with safety conjunction and blockers; accepted S7 section5.6 was read and covers presentation; design only,E4 (rule digests in bundles); S7 (rule presentation); S7 part at docs/design/S7_approvals_policy.md §5.6; remaining: E4 bundle rule digest.; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/4.3/6 walk4; named design contributions complete; no live gate closed,docs/design/I1_promotion_pipeline.md#f6; docs/design/S7_approvals_policy.md §5.6; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-I1-010,I1,minor,"Verdict scope labels decide promotability: validity blockers (truncation, missingness, interim, K below 2, no holdout, development split, counterfactual estimand) never yield a promotion; assurance blockers (declared identity, unverified budget) yield only an advisory outcome; comparability annotations reserve the decision to a human",open,"F10 (derivation over E2 §3.7, §6.4 and R4 §6.2 CF4); L7 plan contribution: Every validity/assurance/comparability flag yields its exact blocked/advisory/principal gate, never promotion success. Family corpus: FX-STATS in L7 §4.3 FX-STATS; §6.3 B6. Original evidence qualifications retained. Actual build/live evidence not supplied; E4 binds blocker/advisory/principal scope and recomputes rule without moving channel; no implementation or new execution",L7 (kit scenario REQ-IMP-136); E4 (decision records in bundles); L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-STATS; §6.3 B6; remaining execution/convergence: X3; X4; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/4.3; remaining X3; X4,docs/design/I1_promotion_pipeline.md#f10; docs/design/L7_test_strategy_ci.md §4.3 FX-STATS; §6.3 B6; docs/design/L7_artifacts/routing-findings.csv; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-E3-002,E3,major,"Benchmark environments are not reproducible from task directories alone: one of four Terminal-Bench 2 cases is unbuildable (upstream repository deleted), published images are amd64-only, and verifiers install tools from the network while grading; case identity needs image digest and platform, and non-hermetic verifiers must be flagged",open,F13 (measured 2026-10-26); E4 binds image/platform/build/dependency closure and non-hermetic/refusal rules; accepted E3 F13 read as inherited measurement and not rerun,"E4 (bundles and integrity); X4 (case selection); REQ-EVAL-301, REQ-EVAL-325; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/4.3/5.2; remaining X4 case selection/execution",docs/design/E3_benchmark_interop.md#F13; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-E3-010,E3,minor,"RL-rollout export: heniochos/rollout@1 with ATIF v1.8, Harbor RolloutDetail and OpenEnv TrainingTrace as projections; token-level projections refused for hosted APIs; canary, eval-only and holdout cases never training-eligible",accept,"F5, F6, F20; E5 contribution: E5 section6.3 chooses C2 rollout consumers and hard token/contamination/export refusals; verifiers deferred beyond C2 and Agent Lightning out of C2; E4 bundle responsibility remains. Original evidence qualifications retained; design is not new execution.; E4 consumer-specific export preserves exclusions and required-field refusal; accepted E5 section6.3 covers consumers; hosted token refusal is based on actual required-field availability; original historical evidence retained; no execution","E5 (consumers); E4 (bundle exports); REQ-EVAL-318, REQ-EVAL-319, REQ-EVAL-320; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged); E4 contribution at docs/design/E4_bundles_integrity.md section3.4; named design contributions complete; future consumer execution X4",docs/design/E3_benchmark_interop.md#§6; docs/design/E5_production_dataset_loop.md section8; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-E5-007,E5,minor,Late score export depends on destination capability and declared scorer latency while canonical score identity survives retry and explicit export loss,open,Proposed design contribution; F7; section5.5; not execution evidence; E4 binds canonical score/attempt/selection plus destination capability/latency/mapping/retry/loss receipts; no terminal/span rewrite; timing execution remains,X3; X4; E4; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/3.4/6 walk4; remaining X3; X4,docs/design/E5_production_dataset_loop.md F7; section5.5; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-E5-008,E5,major,Regression evidence fixed-horizon promotion and harm-only canary halts keep distinct eligibility contracts and inherited contamination restrictions,open,Proposed design contribution; F8; section6; not execution evidence; E4 preserves exact confirmatory suite and holdout query; fixed-horizon promotion distinct from harm-only canary; taints persist; no monitor execution,E4; I2; I3; X3; O1; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/3.4/4.3; remaining I2; I3; X3; O1,docs/design/E5_production_dataset_loop.md F8; section6; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md
FND-E4-001,E4,major,OpenEnv built-in semantic validation is unimplemented at both required pins and its RFC remains In Review; source completeness does not imply live semantic validation,adapt,F1; original source-read question answered negatively; no runtime,O1 (evidence qualification); X4 (independent semantic execution),docs/design/E4_bundles_integrity.md section2 F1; section5
FND-E4-002,E4,major,RewardKit source uses lower medians for criteria and upper medians for guards while errored guards and empty valid-vote sets require explicit new-instrument missingness handling,adapt,F2; complete required code read; preserve legacy output and all errors rather than relabelling it,X3 (exact aggregation/cause schema); X4 (calibration and error controls),docs/design/E4_bundles_integrity.md section2 F2; section5.3
FND-E4-003,E4,major,A bundle binds complete typed evidence closure and distinct source-head/sealer commitments while authenticity availability correctness and reproducibility remain independent verdicts,adapt,F3; JCS/DSSE source and derivation; proposed design; finalization excludes root-recording self-reference,X1 (public types); X3 (schema and finalization); X4 (execution); O1 (claims),docs/design/E4_bundles_integrity.md section3
FND-E4-004,E4,major,Bundle copying and protected membership require current provenance-generation and recipient-bound disclosure barriers with inherited holdout/training restrictions and residual-copy accounting,adapt,F4; accepted copy/export contract applied to capsules; no new runtime evidence,X3 (copy and delivery convergence); X4 (race tests); O1 (privacy claims),docs/design/E4_bundles_integrity.md section3.4
FND-E4-005,E4,major,Exact analytical payload reproduction differs from statistical replication which requires an admitted predeclared powered protocol and explicit drift or unavailability rather than old-interval overlap,adapt,F5; qualifies predecessor shorthand; exact replication protocol remains a convergence gate; original cache observation unchanged,X1 (prefix identity); X3 (replication protocol); X4 (live execution); O1 (acceptance language),docs/design/E4_bundles_integrity.md section4
FND-E4-006,E4,major,Evaluation integrity needs a protected controller oracle and result channel independent of subject dependencies environment authority and writable state with cause-aware missingness,adapt,F6; threat derivation and accepted isolation contracts; layered enforcement unexecuted,X3 (outcome/cause and authority convergence); X4 (adversarial execution),docs/design/E4_bundles_integrity.md section5.2; section5.4
FND-E4-007,E4,major,Verifier validation binds the exact case dataset scorer oracle environment policy and judge tuple with bounded oracle floor negative mutation and variance controls invalidated by any changed member,adapt,F7; static source intent and scoped design only; no universal calibrated hosted judge chosen,X3 (validation schema); X4 (control/calibration plan); O1 (scope claims),docs/design/E4_bundles_integrity.md section5.3
```


### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-E1-001,"Have OpenEnv's semantic validation graders (semantic.oracle_max, floor gap, canaries, leakage) shipped, and do they behave as RFC 008 specifies?",E4,E4 start,Code read of src/openenv/validation/graders at the then-current pin and at the latest release tag; RFC 008 status,REQ-EVAL-123 detail,docs/research/E4_*.md; actual docs/design/E4_bundles_integrity.md F1; E4_artifacts/source-readout.md OpenEnv: all six grader files at c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c and 21fbb0ecb2a3e74110b59cf38a1b195decc75c88; runner.py L89–97/L399–421; test_runtime_execution.py L462–468; RFC008 L1–6; static negative result only,satisfied
OBS-E1-004,"How does RewardKit's reward.py implement per-criterion sample medians, errored-sample exclusion and guard aggregation (so far read only in its developer doc)?",E4,E4 start,Code read of packages/rewardkit/src/rewardkit/reward.py and runner.py at the then-current Harbor pin,REQ-EVAL-112 and REQ-EVAL-119 detail,docs/research/E4_*.md; actual docs/design/E4_bundles_integrity.md F2; E4_artifacts/source-readout.md RewardKit: Harbor 96ff9c6db90cc015f0fc0987d896670c9c5f1fad reward.py full L1–415 and runner.py full L1–813; exact median L99–118 sampling L339–364 guard L372–384 aggregate L68–96; static only,satisfied
OBS-R4-001,"What do same-prefix counterfactual arms and gated served calls save in cost and cache reads against fresh trials, on the cheap-tier models E2 uses?",E4,C1 live round (after the counterfactual fork path exists),measured-spike: N >= 3 trials per arm on one cheap model per provider; cache-read ratio and cost per arm with list prices and provenance; same-prefix versus fresh arms,REQ-RUN-465 cost claim (CF6); no requirement's existence,E4 note; docs/design/E4_bundles_integrity.md section4.4; original live required evidence/readout unchanged; no execution authorized,open
OBS-E4-001,Do implemented bundle commitments copy/export barriers and reproduction reports enforce their declared closure authority and evidence dimensions?,X4,C1 round 2 after X1/X3 schema and replication convergence,L7 fixtures for bytes/schema/source heads/rotation/lost keys and crash-freeze-revoke at reserve/stage/publish/decrypt/enqueue/handoff; actual store/custody export and exact-analysis execution; separately authorized predeclared powered replication with failed attempts and drift retained; public-only adopter after required cells,REQ-EVAL-509/512/518/519/534/535 supported integrity and reproduction claims,docs/design/E4_bundles_integrity.md sections 3.6/4.4; X4 execution evidence,open
OBS-E4-002,Do protected instrument controls detect the declared tampering leakage stale-score and judge failures on the exact admitted case and environment tuple?,X4,C0 round 1 deterministic controls; C1 round 2 bounded judged controls,Independent world/OS observations plus protected oracle maximum measured no-op floor required negative and mutation controls; actual subject attempts on tests/dependencies/config/wrappers/paths/env/result/cache/network; all repeats/errors and cause-aware missingness; separately authorized calibrated judged attack corpus with variance error false-positive/negative and coverage evidence,REQ-EVAL-527/529/531 and claimed integrity admission; not source-read completion,docs/design/E4_bundles_integrity.md sections 5.2–5.4; X4 execution evidence,open
```


### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
E4,elapsed_minutes,34.17,,actual,date-u first heartbeat to register finalization; bounded source/design work including read-only helper; no runtime spike,2026-10-27T01:04:18Z
E4,paid_calls_usd,0,USD,actual,No paid API calls hosted execution dependency installation Docker purchases or reserve draw; STOP-PAID retained,2026-10-27T01:04:18Z
E4,inference_usd,,USD,not-measured,Native worker/helper inference billing unavailable; blank means unknown not zero,2026-10-27T01:04:18Z
```
