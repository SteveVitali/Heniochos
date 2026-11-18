# E5 — Production-to-dataset loop

**Stream:** E · **Kind:** design
**Researched:** 2026-10-26–2026-10-27
**Author:** E5 native worker, fresh GPT-6 Astra xhigh context, `synthesize-spec mode=run`
**Ledger rows covered:** E5
**Allocated REQ range:** REQ-EVAL-400 … REQ-EVAL-499
**Pins:** `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f`, clone `/Users/stevenvitali/heniochos-audits/mastra-ai__mastra` (targeted code reads at the A2 pin; release-tag equivalence not checked). Current-program contracts read at the anchors below; no new repository pin or package adopted.
**Confidence overall:** medium — identity, authority and failure contracts are derived explicitly from accepted notes; queue sizing, holdout refresh effectiveness and deployment erasure require the future evidence specified here. No runtime, model, Docker or hosted-service execution was performed.

## 1. Decision, scope and evidence boundary

The loop is a sequence of durable, qualified references: a closed run's selected events become a reviewed case revision; a sealed dataset version fixes the revision membership and split rule; an E2 experiment binds that exact version; I1 consumes its eligible verdict. Separately, a bounded worker scores sampled production runs after their terminal event. The score and every correction are new facts in other runs. Neither P-eval nor OTel is a source record to reconstruct by name matching.

E5 owns four parts: **A**, selected curation and revision provenance; **B**, immutable versions, split/holdout lifecycle and dataset governance; **C**, asynchronous live-scoring admission, coverage and export routing; **D**, regression-suite manifests and experiment/promotion/rollout handoffs. E2 retains statistical analysis and experiment scheduling, E3 benchmark adapters/scorer semantics, E4 bundles and integrity, I1 promotion decisions, I2 optimizer behavior and I3 profile lifecycle. Proposed schemas and kind spellings go to X1/X3; none changes a frozen predecessor note.

Q-20/Q-21 require public standalone seams. Q-41 applies to every scorer/importer command: sandbox on, fail closed. Q-48 applies from the first write to inputs, outputs, corrections, labels, judge text, summaries and retained exports, including bulk ingestion. Q-6/Q-47 apply before adopting executable dependencies. Q-50 is not spending authorization; STOP-PAID remains in force. The assertions below are proposed design unless a finding expressly identifies inspected code. Historical measurement rows are retained with their original qualifications, never relabelled as new E5 measurements.

## 2. Findings and derivations

### F1 — A portable snapshot is a useful primitive, but source references and protected split assignments need stronger contracts

**Claim:** At the inspected pin, Mastra has dataset-local immutable external IDs, version-history rows, source references and a digest-checked snapshot, while the displayed schemas contain no dedicated split-assignment or erasure-provenance contract.
**Status:** VERIFIED (the cited types and parser only)
**Evidence class:** inspected-code
**Evidence:** mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L2597-L2613 (source and tool mocks); mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L2632-L2653 (item identity/source); mastra-ai/mastra@bb9afad45846:packages/core/src/storage/types.ts#L2655-L2685 (history and version rows); mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/snapshot.ts#L116-L134 (portable snapshot); mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/snapshot.ts#L138-L161 (duplicate identities); mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/snapshot.ts#L164-L195 (digest); mastra-ai/mastra@bb9afad45846:packages/core/src/datasets/snapshot.ts#L224-L249 (duplicate JSON keys and pre-parse byte check).
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** Arbitrary metadata could encode an application-specific split; the absence of dedicated fields here does not prove absence across the product. Snapshot creation validates/clones/hashes before its final size check (same file lines 199–211), so a serialized-size limit alone does not bound memory. No release or runtime claim is made.
**Implication for the spec:** Adopt explicit revisions and integrity checks, then add qualified source identities, bounded parsing, encrypted capture and split governance in §§3–4.
**Outline delta:** EXTENDS OL-067 and OL-125.

### F2 — Stable sampling and eligibility are separate from durable scoring coverage

**Claim:** A deterministic selector can reproduce membership, but only a durable admission/disposition record and a bounded population census can explain why selected subjects were not scored.
**Status:** VERIFIED (derivation; the proposed service is unexecuted)
**Evidence class:** derivation
**Evidence:** E1 §6.4 and REQ-EVAL-108; direct read of mastra-ai/mastra@bb9afad45846:packages/core/src/evals/hooks.ts#L18-L20 (stable hash), mastra-ai/mastra@bb9afad45846:packages/core/src/evals/hooks.ts#L67-L89 (eligibility first), mastra-ai/mastra@bb9afad45846:packages/core/src/evals/hooks.ts#L94-L120 (ratio and invalid-policy refusal). Derivation: selection is a pure function of a qualified subject and policy. Queue admission, expiry and evaluator execution are later operations that can fail independently. Recomputing selection cannot recover their causes; silently omitting these subjects changes the observed population.
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** The inspected hook can decline an invalid tracing span before scoring (lines 55–63); Heniochos's unsampled ledger avoids that dependency, but does not remove store outages or inaccessible content.
**Implication for the spec:** Separate population, eligibility, selection, delivery and outcome dimensions (§5.3); refuse a whole-population claim when discovery coverage is incomplete.
**Outline delta:** EXTENDS OL-067 and CONFIRMS OL-030.

### F3 — Qualified identities must survive every transformation

**Claim:** A production-derived case must carry its exact source event selection and head as well as its own revision identity; OTel identifiers, timestamps and human names cannot substitute for either.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** R2 §§3.3/3.5/6.2 define run-local ordering and causal references; L6 §§3.1–3.2 qualify store, tenant and epoch. If two stores have the same run ID, or a restored store repeats it, a bare run ID joins unrelated facts. If two revisions share a case name, that name cannot identify the evaluated target. Keeping both qualified origin and admitted local identity removes those ambiguities; per-run cursor vectors avoid a cross-run sequence fiction.
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** A digest verifies bytes, not authorization or provenance truth; declared external origins remain declared. Signed heads and source evidence improve assurance without creating missing facts.
**Implication for the spec:** The identity table in §3.2 is mandatory on every edge; imports retain origin assurance and cannot become promotion-grade merely by entering a dataset.
**Outline delta:** CONFIRMS OL-030; EXTENDS OL-067.

### F4 — Immutable versions and erasable content are compatible only with explicit availability

**Claim:** An immutable dataset manifest can preserve historical membership after deletion while current access and experiment eligibility change, provided it contains no captured plaintext and every copy participates in the source freeze protocol.
**Status:** VERIFIED (derivation; custody/deployment evidence remains open)
**Evidence class:** derivation
**Evidence:** Q-48; R2 §§4.3–4.5; L6 §§6.2–6.5. A content reference and its identity need not change when the scope key becomes unavailable. Conversely, making a new dataset key without an atomic copy edge would leave a surviving copy outside source erasure. Therefore immutable metadata and mutable, independently evidenced availability are different records; provenance insertion and visibility must serialize with the source epoch.
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** An old shared scope key can decrypt an old item backup. Item-level deny/delete is not granular crypto-erasure; independently erasable subkeys need X1/X3 convergence and X4 evidence. External plaintext recipients may retain copies.
**Implication for the spec:** §4.3 preserves source-dependent erasure, finite dataset retention, partial coverage and truthful residuals; it never declares legal compliance.
**Outline delta:** EXTENDS OL-125.

### F5 — Fresh holdouts require fresh lineage groups and a non-resetting exposure ledger

**Claim:** A new version ID, corrected answer or new run of an old case cannot by itself make a fresh holdout.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** E2 §5.10/REQ-EVAL-231 and I1 §§3.6–3.7 specify a sealed, metered gate. If the same problem and its derivatives appear in development and holdout, an optimizer can adapt to the former and benefit on the latter; changing an identifier preserves the information. Likewise, resetting a counter on a renamed snapshot leaves the exposed content unchanged. §4.4 therefore groups lineage and meters exposure across version aliases, not labels.
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** Exact lineage cannot detect every semantic near-duplicate or undisclosed upstream training exposure. E2's default 20 queries is a declared limit, not a universal statistical anti-overfitting guarantee, especially when estimates/intervals/counts are returned.
**Implication for the spec:** Refresh is a reviewed population transition; new holdout groups, isolation, query accounting and residual contamination are recorded (§4.4).
**Outline delta:** EXTENDS OL-067 and CONFIRMS OL-007.

### F6 — A scoring attempt is durable work after a subject ends, not another subject event

**Claim:** Live scoring must use an independent scoring run caused by the subject terminal event, with stable work identity and separate retry/usage records.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** R2 §3.5 terminal-last; E3 §4.6; E2 §§5.2/6.2; T3 §§4.2–4.5. A late score cannot be appended to a closed run. Reserving a durable work ID allows repeated delivery to locate the existing attempt; it cannot prove a timed-out external model call did not execute. A new attempt requires its own call identity and funding while ambiguous old expenditure remains held.
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** Atomic local work acceptance is narrower than exactly-once provider execution. A lost response may leave a paid call unknown even when no score can be published.
**Implication for the spec:** §5 separates authoritative score batches, instrument outcomes, delivery uncertainty and post-terminal reconciliation.
**Outline delta:** CONFIRMS OL-030; EXTENDS OL-067.

### F7 — Export capability and evaluation evidence are independent

**Claim:** Re-export can preserve a score's canonical identity without making a destination support late scores or deduplicate them.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** T1 §§3.6/5.5–5.6 and E3 §4.6. Those accepted contracts distinguish log and span-event paths, a bounded pre-export settle window and backend-dependent repeat behavior. Therefore delivery identity must name the canonical score and mapping/destination, while an unsupported route remains an explicit export loss, not a missing canonical score or a successful replacement span.
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** An annotation adapter may offer a third route after separate admission. A generic OTLP exporter cannot assume it exists or that late span rewriting updates earlier data.
**Implication for the spec:** §5.5 chooses by declared destination capability and retains loss/duplicate reports.
**Outline delta:** EXTENDS OL-067 and OL-125.

### F8 — A regression check, confirmatory comparison and canary halt answer different questions

**Claim:** The dataset loop may supply evidence to all three consumers, but only I1 can promote and only its fixed-horizon eligibility rule can authorize that handoff.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** E2 §§5.7–5.10/6.4; I1 §§3.6/6.2–6.3; L7 §§4.3/6. A deterministic fixture detects a specified regression. E2's comparison estimates a pre-registered population effect with replicates and missingness guards. I1's concurrent canary monitor stops for harm under its calibrated rule. Reusing their shared run identities does not make these estimands or assurance levels interchangeable.
**Retrieved:** 2026-10-26T23:52:58Z–2026-10-26T23:55:04Z
**Counter-evidence:** Deterministic safety triggers can suspend immediately without a statistical claim. A development fixture can block CI without demonstrating that a change is worse in the general population.
**Implication for the spec:** §6 binds suite evidence, experiment verdicts and promotion/canary references while preserving all original gates.
**Outline delta:** CONFIRMS OL-007; EXTENDS OL-067.

## 3. Part E5-A — selected curation and append-only corrections

### 3.1 Boundary, alternatives and independent adoption

This part selects committed evidence, records a curator's corrections and labels, and proposes a case revision. It does not silently collect whole conversations, choose truth by majority vote, mutate a trace, start training or approve a promotion. Automatic incident detectors and live scores may suggest candidates; a suggestion is not consent to copy content or an accepted target. A principal sees the selected input, original response, proposed corrected target, provenance, destination, purpose, retention and exclusions before approving the copy. Model-suggested corrections stay untrusted until the declared reviewer/oracle accepts them.

Alternatives: a mutable `expectedOutput` loses which target a regression used; a bare source-run link loses the selected event ranges; a trace-export file as canonical source loses events under export sampling and mappings. F1 supplies versioned-source primitives; F3/F4 require the richer selection and custody boundary. Choose append-only revisions with selected content, current authority and explicit unknowns. A hand-rolled loop can supply a scoped ledger reader, content/copy ports and reviewer callbacks, use `Curator` below, and emit a dataset manifest without the kernel, composer, viewer or model API. A third-party data-only importer supplies admitted immutable source artifacts and declares the loss of ledger-backed source assurance.

### 3.2 Types and every-hop identity

All signatures are TypeScript-flavoured design contracts, not product code. `StoreBinding`, `QualifiedRun`, `QualifiedEvent` and `QualifiedContent` have L6 §3.1's deployment, tenant, StoreId and store epoch. Bare R2 references exist only inside an admitted scoped reader. `through` is a sequence plus verified head hash, not a timestamp.

```ts
interface SourceSelection {
  binding: StoreBinding; run: RunId;
  through: { seq: Seq; head: Digest }; terminal?: QualifiedEvent;
  events: { first: Seq; last: Seq; roles: ('input'|'original-output'|'evidence')[] }[];
  content: QualifiedContent[]; selectionDigest: Digest;
  origin?: { binding: StoreBinding; run: RunId; through: { seq: Seq; head: Digest } };
  assurance: 'verified-chain'|'declared-external';
}
interface ExternalSelection {
  source: { authority: AdmittedSourceId; artifact: QualifiedContent; version: string };
  itemIdentity: OpaqueSourceItemId; locator: QualifiedContent; selectionDigest: Digest;
  assurance: 'declared-external';
}
interface CaseRevision {
  dataset: QualifiedDatasetId; case: CaseId; revision: RevisionId; predecessor?: RevisionId;
  sources: (SourceSelection|ExternalSelection)[]; lineageGroup: GroupId;
  input: QualifiedContent; originalOutputs: QualifiedContent[];
  target: { state: 'absent' } | { state: 'proposed'|'accepted'|'disputed'; corrected: QualifiedContent;
    author: PrincipalRef; review: QualifiedEvent; oracle?: ScorerBinding };
  labels: { schema: Digest; values: QualifiedContent; review: QualifiedEvent };
  derivation?: { method: Digest; inputs: QualifiedContent[]; attempt: QualifiedRun };
  purpose: PurposeRef; contamination: RestrictionRef; copyReceipt: QualifiedEvent;
}
interface Curator {
  select(request: BoundedSelectionRequest, principal: PrincipalSession): SourceSelection|Refusal;
  preview(selection: SourceSelection, destination: QualifiedDatasetId): AuthorizedPreview|Refusal;
  propose(selection, edits: EncryptedEditInput, operation: OperationId): RevisionDraft|Refusal;
  review(draft: RevisionDraft, decision: ReviewDecision, expected: RevisionId): CaseRevision|Refusal;
}
```

| Edge | Required immutable binding | Refusal or loss surfaced |
|---|---|---|
| run → selected trace | StoreBinding + run + event ranges + through(seq,head), exact content refs and projection version | missing events, wrong head, unmapped/ephemeral content, scope not visible |
| selection → case revision | selection digest + copy receipt + stable case/revision + original and corrected refs + review/derivation event | no read/copy authority, erased/expired source, disputed target, conflicting operation digest |
| revision → version/split | dataset-qualified version digest + exact revision membership + group and split-policy digests | unresolved lineage, duplicate source, mixed split, missing accepted target where required |
| version → suite/experiment | exact version + split token + scorer/target-policy + suite/spec/design/analysis-plan digests | stale alias, inaccessible member, integrity mismatch, unavailable query budget |
| experiment → verdict → I1 | qualified controller/run heads, case/trial/scoring-run identities, verdict EventRef, bundle/result refs, proposal/incumbent/candidate/rule bindings | incomplete coverage, E2/I1 blocker, stale incumbent, declared-only identity |
| production subject → score/export/canary | qualified terminal event/head + policy/scorer/attempt + canonical score EventRef; canary assignment/proposal/arm/epoch | late/failed/no score, arm mismatch, unsupported export route; no join by trace ID |

An opaque CaseId is minted once or mapped from an authoritative, namespace-qualified source item ID; display name equality never merges. For captured content E1's fallback content-identity idea is refined to a scope-keyed digest plus opaque durable ID, never a public plaintext hash. Equality across scopes is recorded through an authorized provenance relation, not tested by global digest lookup. Imported source chains keep their original binding; an admitted mapping supplies local access identity without rewriting the original head. Restore/new StoreId cannot restart work by colliding IDs. X1/X3 own this refinement's schema integration.

### 3.3 Lifecycle, records and producers

`evals.curation.selected`, `.proposed`, `.reviewed`, `.rejected` and `evals.case.revised` are proposed metadata events in a fenced curation controller run; content edits go directly to encrypted slots. Review/label explanations and arbitrary label values are content, including a free-text failure-class name. Structural facts carry bounded schema IDs, opaque identities, fixed reason codes and content refs only. The canonical registry owns which explicitly public enum labels are safe structural metadata; unknown values fail closed to content. Copy-reservation/publication events use L6's governance stream, and their references join the curation run. No new event is appended to a closed source.

```mermaid
stateDiagram-v2
  [*] --> Selected: immutable committed selection
  Selected --> Draft: current authority and copy reservation
  Draft --> Review: encrypted original and proposed correction
  Review --> Accepted: reviewer and oracle policy satisfied
  Review --> Disputed: disagreement or insufficient evidence
  Review --> Rejected: explicit review
  Accepted --> Draft: new revision with predecessor
  Draft --> Unavailable: source freeze or missing content
  Accepted --> Unavailable: erasure expiry or restriction
```

Producers are principals, admitted importers, incident detectors and scorer suggestions. Consumers are reviewers, version sealing, regression manifests and I2's authorized development view. Review assignment cannot let a proposer relabel its own answer as verified without the declared independent-review/oracle rule. Original observed output remains distinct from an accepted target: a test can score reproduction against the original only by choosing `targetMode: original-observed`; the usual repair regression chooses `accepted-correction`. Missing target is not an empty string and disagreement is not automatically a pass/fail label.

### 3.4 Failure, authority, resources and acceptance

The operation ID binds principal/store/source selection/edit digest; duplicate same operation returns its receipt under current read authority, changed payload refuses. Concurrent corrections CAS the expected revision; both proposals may remain as history, but only an explicit resolution revision becomes the version's selected target. Incomplete copy/review never becomes visible as a ready case. Source erasure after selection invalidates decryption and publication through §4.3; a saved preview or browser state cannot override current authority. Importer parsing never executes code embedded in data. Executable verifiers use admitted sandboxed adapters with current grants and explicit environment allowlists.

Proposed bounds: 100 cases per metadata page, 1 MiB page, 8 MiB captured payload per case before a separately admitted large-artifact path; stream chunks at 64 KiB, one copy in flight locally/two on a server. Reject depth/field/count/decoded-byte overflow before full materialization; serialized size alone is insufficient (F1). No source encryption, dump or plaintext staging bypass is allowed for speed. Complexity is O(selected events + selected bytes), plus indexed copy relations; these are design bounds, not measurements. A crashed encrypted staged copy is invisible and collected under its reservation/expiry with the source erasure manifest still covering it.

| ID | Acceptance criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E5-A1 | Typed selection, target and reviewer policies account for every edge in §3.2 and expose public seams without kernel imports | engineered | C1 · 2 |
| AC-E5-A2 | Two stores/tenants with colliding names/IDs, concurrent edits, duplicate import, erased source and original-vs-corrected target produce exact revision history or typed refusal | fixture-verified | C1 · 2 |
| AC-E5-A3 | Actual SQLite/Postgres copy crash before/after reservation and visibility preserves source head and encrypted content; no plaintext in staged files/WAL/logs | live-executed | C1 · 2, X4 admission |
| AC-E5-A4 | Separate consumer curates a real supported hand-rolled run using public ports and publishes the loss/authority boundary | public | C1 after A2/A3 |

Tier: C0 consumes E1's existing static-case primitives; production selected-copy/review is C1 round 2. Cross-scope runtime forks are C2 (§4.3), not enabled by this C1 copy API. T1/T2/T3/T7 support; T10 weakens due to review and provenance work, bounded by selected-copy scope.

## 4. Part E5-B — immutable versions, split lifecycle and dataset governance

### 4.1 Boundary, alternatives and standalone seam

This part seals a reviewed population, assigns disjoint lineage groups to named uses, tracks access/erasure availability and issues sealed holdout capabilities. It does not run E2's test or select the promotion rule. Mutable datasets evaluated by a moving name are rejected because the population can change during a trial. Independent per-run random splitting is rejected because repeats/corrections leak a case across roles (F5). Permanent retained plaintext snapshots are rejected by F4/Q-48. Choose immutable structural manifests referencing encrypted revision payloads, separate current-availability facts, and group assignments retained across revisions and compatible versions.

A standalone consumer provides a scoped ledger/content/custody/copy-index adapter, a lineage policy and an authorized gate service. It can seal versions and obtain bounded development views without the kernel or E2. It may use its own experiment runner behind the holdout service, but may not expose per-case holdout bytes or reuse the query count under another experiment ID.

```ts
interface DatasetVersion {
  schema: 'heniochos/dataset@1'; dataset: QualifiedDatasetId; version: Digest;
  parent?: Digest; sealedBy: QualifiedEvent;
  members: StructuralManifestRef; // exact case/revision IDs and scoped content refs, no plaintext
  splitAssignment: StructuralManifestRef; // group-to-split mapping under access control
  lineagePolicy: Digest; schemaDigest: Digest; targetPolicy: Digest;
  governance: PolicyDigest; restrictionManifest: StructuralManifestRef;
  population: { selection: Digest; included: number; excluded: number; coverage: CoverageRef };
}
interface VersionAvailability {
  version: Digest; through: ScopedCursorVector; checkedEpochs: ScopeEpoch[];
  counts: { readable: number; erased: number; expired: number; restricted: number; missing: number };
  status: 'available'|'partial'|'unavailable'; evidence: QualifiedEvent[];
}
interface HoldoutEpoch {
  id: HoldoutEpochId; version: Digest; split: SplitId; groups: ProtectedManifestRef;
  state: 'sealed'|'active'|'spent'|'retired'|'compromised'|'unavailable';
  predecessor?: HoldoutEpochId; exposureLedger: QualifiedRun;
  queryLimit: number; used: number; held: number; allocation: Digest;
}
interface DatasetRegistry {
  seal(draft: VersionDraft, expectedParent: Digest|undefined): DatasetVersion|Refusal;
  resolveExact(ref: QualifiedDatasetVersion, principal: PrincipalSession): AuthorizedVersion|Refusal;
  availability(ref: QualifiedDatasetVersion): VersionAvailability;
  gate(ref: HoldoutEpochId, plan: RegisteredComparisonRef, op: OperationId): QueryReceipt|Refusal;
  refresh(old: HoldoutEpochId, candidate: VersionDraft, review: RefreshReview): HoldoutEpoch|Refusal;
}
```

### 4.2 Data and transitions

Sealing validates schemas, unique qualified identities, accepted revision/target policy, full source/provenance resolution, disjoint group assignments, restricted-origin taints and scope availability. Its immutable digest covers the canonical manifest and referenced manifest digests, not unkeyed captured plaintext. Human dataset names/tags and private source locators are encrypted content; aliases are mutable convenience pointers resolved and recorded once before execution. Every experiment and suite pins the resolved version. Dataset membership metadata remains authorization-scoped and may itself require expiry under L6; immutability is not indefinite retention.

Proposed `evals.dataset.version_sealed`, `.availability_changed`, `evals.dataset.split_assigned`, `evals.holdout.activated/spent/retired/compromised/refreshed` are facts in the dataset controller/governance stream, never mutations of a sealed manifest. E2 owns `experiments.holdout.queried`; it references the authoritative gate receipt. Two records describe one consumed query, not two charges. X1 converges the event vocabulary and owner; a single fenced gate account owns admission.

```mermaid
stateDiagram-v2
  [*] --> DraftVersion
  DraftVersion --> Sealed: validate identity content and split manifests
  Sealed --> Available: availability and policy admit use
  Available --> Partial: one member erased expired or restricted
  Partial --> Unavailable: required population cannot be admitted
  Partial --> DraftVersion: explicit replacement population as new version
  Available --> DraftVersion: append new revision membership
  Sealed --> Retired: finite retention or policy
  Available --> Retired: finite retention or policy
```

An availability transition does not change `version`. A retry cannot fill an erased target from an old export. A new usable subset is a new version with its own declared population and analysis plan; silently omitting rows would change the estimand. If deletion occurs during a confirmatory experiment, affected trials become typed missing/restricted outcomes, E2's guards apply, and the original planned counts remain. No automatic underpowered “green” CI result. Historical aggregate results remain historically qualified; re-use for a new promotion requires current evidence integrity/coverage and applicable governance. Erasure never turns a past numerical estimate into a new zero.

### 4.3 Copy, source retention and erasure protocol

**Source retention and dataset retention are distinct policies.** A dataset copy is a new encrypted scope with its own explicit purpose and finite expiry: L6's proposed default is 90 days from version creation, with reviewed finite extension up to its initial 365-day ceiling. Version reads or new aliases do not refresh it. This does not confer independence from source erasure. Ordinary source byte expiry may leave an authorized separately retained dataset copy only when that separation was explicitly approved at copy time under governance policy; default copy policy propagates source expiry/redaction, and deletion/source-erasure always follows provenance. The receipt distinguishes these triggers. A data-subject/restriction decision follows L6's reviewed policy; E5 cannot infer a legal exception.

1. Resolve a bounded immutable selection and destination; authorize current source `content.read`, destination dataset-write/copy purpose and the source-to-destination policy. If a different trust boundary/recipient receives plaintext, require L6's recipient-specific `content.export` in addition. A local encrypted managed copy is not an unrecorded external plaintext export.
2. Under the authoritative source lifecycle epochs, durably reserve the copy and full provenance relation before acquiring/decrypting data. A metadata-only reservation can reference encrypted staged destination bytes; neither its content nor a destination reference becomes readable yet. Lock/CAS uses the same epoch barrier as source freeze.
3. Stream authorized content through bounded controlled buffers into destination encryption from first write, with destination-scope keyed digests and custody keys. Content already captured includes corrected labels, rendered judge inputs, reasons and derived summaries; no “bulk import,” “annotation” or “temporary file” exemption exists. Multi-input derivations register every source edge, not only the nearest dataset.
4. Publish copy provenance and destination visibility atomically while verifying unchanged source epochs. Freeze first means publish refuses and staged copies join erasure. Reservation first means the erase manifest includes it and no visibility can race the scan. Cross-store adapters must provide the admitted reservation/provenance protocol; otherwise return `cross_store_copy_unsupported` before bytes are sent.
5. Source erase freezes affected dataset/own-child/derived/export scope access and new jobs, quiesces holders, destroys controlled keys with receipt/zeroization/KEK ratchet, deletes controlled ciphertext and traverses all copy edges. Resume from durable bounded pages after crashes; an absent key without destruction evidence is missing/custody loss. Parent/source erase cannot be escaped by copying or renaming a dataset.
6. Publish an availability overlay and per-copy outcomes. Content refs resolve to `erased`, `expired`, `redacted`, `restricted`, `missing` or `corrupt` as applicable; none is an empty successful payload. Retained metadata can verify history without exposing plaintext. No-op scoring/export routes cannot claim it was read.

**Granularity:** C1 default uses one independent erasure scope per admitted source dependency group within a dataset, rather than one shared key for the entire mixed dataset. Revisions in that group may share its scope; a new multi-source derived object has its own scope and all contributing edges. This uses R2's existing scope-key primitive with opaque dataset-scope IDs and an enclosing dataset index; final cardinality/schema is X1/X3's convergence item. A whole group's erasure is strong only within L6's proved custody boundary; erasing one member while retaining others initially gives denied reads plus controlled deletion and backup residuals. If a deployment instead uses a mixed shared key, its plan must disclose all collateral deletion and obtain authority for it, or block; it must not claim granular cryptographic erasure. No future subkey scheme is assumed already implemented.

**Cross-scope forks:** R4 WB6 remains C2 and refused before that tier. An admitted C2 fork copies/re-encrypts every inherited blob, request chunk, handle and seed reference under the same reservation protocol; it carries an explicit old-ref→new-ref mapping and original source head. Keyed digests differ across scopes, so no equality shortcut is permitted. Runtime request matching compares an admitted canonical rendering or provenance-bound mapping without revealing a source digest as global equality evidence. Incomplete copied closure refuses the fork before a child runs; it never inherits old grants or source expenditure. X1/X3 must converge this with R4's replay modes before enabling it.

External judge/export recipients require reauthorization at each controlled handoff under L6 §5.1, and provenance exists before handoff. Retained local export files and imported plaintext streams enter encrypted destination scope at first write; plaintext download is an explicit recorded export. Destination delete acknowledgment, retained raw ingest, backup and recipient downloads remain separate outcomes. Local key destruction never says a recipient forgot plaintext. Dataset retention/copy counts, linked metadata and keyed digests still receive access and retention policy; opaque does not mean anonymous. Legal/assurance conclusions remain exactly L6's bounded engineering position.

### 4.4 Holdout freshness, allocation and retirement

Group before splitting. A group covers the same underlying task/case, repeated production runs, forks, paraphrases/derivations, corrected variants and known related source items. Group keys are opaque and namespace-qualified; the protected membership registry records evidence and review method. Unknown lineage is quarantined from confirmatory holdout until reviewed. A deterministic keyed assignment algorithm and seed commitment, stratum definitions, ratios and algorithm version are recorded before members are exposed. The secret seed/key is protected custody material, not a global plaintext similarity hash.

Assignments are immutable within a version and persist across derived revisions. If later evidence merges groups assigned to different roles, freeze the affected holdout as `compromised`, record the reason, and issue a corrected new version. Do not rewrite old assignments, pick a convenient winner or keep using its earlier query budget. Training, development and holdout are disjoint groups; evaluation-only is a restriction that can also apply to development. Holdout cases, their descendants, canary-marked benchmark cases and evaluation-only cases never become training-eligible through retirement or a new split label.

At I1 S2 registration, a failure class supplies both development and held-out strata from previously unexposed, separated groups. Cases already shown to the proposer are development evidence only. If too few fresh groups exist, registration is HOLD `insufficient_fresh_holdout`; the observed failing example cannot be relabelled as fresh. Group membership is not exposed to experimenters through trace search, count-by-filter or error messages.

The gate accepts only a pre-registered confirmatory comparison family and records candidate/incumbent/analysis-plan/rule/version identities. It authorizes its evaluator service to read sealed data; experimenters/proposers receive **aggregate verdict, estimate, interval and counts**, plus permitted aggregate development-to-holdout gap. No per-case score, transcript, correction, membership list or content ref resolves for them. This is E2's full §5.10 contract, despite abbreviated incoming wording “returns verdicts.” Fixed aggregate shape/precision and the pre-registered family prevent arbitrary query/filter interfaces; they are disclosure minimization, not a proven adaptive-generalization theorem.

Default capacity remains 20 queries per holdout epoch. One query is **one candidate-versus-incumbent comparison for one registered metric family**, as in I1 §3.7. A batch containing three candidates consumes three queries, even if one experiment/family identifier contains them; additional registered families consume their own queries. Capacity is shared across aliases and derived versions with the same groups, with I1's proposer/optimizer allocations (quarter-budget default, `maxToHoldout` default 1/max 3). Reserve atomically before any evaluator sees the data. Idempotent same operation/plan/comparison returns the same receipt; changed plan or candidate consumes a new admissible query. An interrupted/unknown disclosure stays held or spent; only authoritative proof that neither evaluator access nor output occurred can release it. Never reset on a new run, failed comparison, new optimizer name or new manifest digest. A schema-bound consumption event and remaining counters reconcile gate/E2/I1 records after crash.

```mermaid
stateDiagram-v2
  [*] --> Sealed
  Sealed --> Active: isolated gate and policy admitted
  Active --> Active: reserved query then spent or held
  Active --> Spent: no remaining query allocation
  Active --> Compromised: exposure or cross-split lineage discovered
  Active --> Unavailable: content erased expired or custody missing
  Spent --> Retired: reviewed retirement
  Compromised --> Retired: reviewed retirement
  Unavailable --> Retired: record coverage and remaining evidence
  Retired --> FreshSealed: new unexposed groups and refresh review
```

Refresh creates a new epoch/version from an explicitly bounded fresh collection cohort, provenance review, new group separation and a predeclared population/stratum policy. Carry forward exposure and taints for every old group, even if only aggregate results were shown. The receipt names prior epoch, new membership/assignment digest, overlap counts, exclusion reasons, reviewer, intended population and residual unknown contamination. A fresh score distribution alone does not prove freshness. If a truly new cohort is unavailable, return HOLD; neither rotating the seed nor reducing the query budget cures reused content. Retirement may permit authorized per-case inspection under governance, but that permanently marks exposure and never reopens the holdout. New distribution drift means a new declared estimand, not direct comparability to the old dataset by name.

### 4.5 Roles, failures, resources and acceptance

Producers: curators, lineage reviewers, governance service and gate. Consumers: E2, I1/I2, regression manifests, E4, UI and authorized rollout exporters. All follow exact-version and current-access ports. A model, optimizer or experimenter cannot grant itself holdout read, lengthen retention or mint a query allocation. Gate outage refuses new confirmation; stale cached allowance cannot admit it. Erasure mid-query revokes controlled buffers and marks affected evidence unavailable; already disclosed aggregates are recorded exposure, never refunded because underlying content disappeared.

Proposed page limits are 100 memberships, 1 MiB encoded metadata, 64 KiB content chunks; a manifest may be a paginated tree, so sealing need not load a large dataset into memory. Two copy/delete destinations concurrently, queue capped by both entries and bytes; exhaustion blocks new copies, preserving cleanup capacity. Version metadata is O(cases + revisions selected), copy index O(provenance edges), gate admission O(indexed account transaction); scope-key count grows with dependency groups. No production throughput is inferred from R2's synthetic encryption/import or read measurements. Benchmark encryption/provenance, rebuild and custody separately at X4's admitted scale (L7 FX-STORE); first-write encryption is never a performance knob.

| ID | Acceptance criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E5-B1 | Every source/copy/derived scope and holdout transition has an owner, current authority and exact identity; version metadata has no captured plaintext | engineered | C1 · 2 |
| AC-E5-B2 | Repeated runs/corrections/forks remain one split group; aliases cannot reset query budget; concurrent reservations never exceed allocation; late merge compromises the holdout | fixture-verified | C1 · 2 |
| AC-E5-B3 | Crash/freeze interleavings before/after reservation, encrypted stage, publish and erase leave no unindexed visible copy; partial erase produces explicit availability and no silent subset experiment | fixture-verified | C1 · 2 |
| AC-E5-B4 | Actual storage/custody/backup/recipient cases verify first-write encryption, stop/key destruction and honest residuals on each claimed deployment; N≥5 for timings with separate warmups | live-executed | C1 · 2 / C2 fork · 3 |
| AC-E5-B5 | Real optimizer runs report development/holdout gap and query counts under original OBS-I1-003; isolated gate refresh uses new reviewed groups | live-executed | C2 · 3, I2/X4 |
| AC-E5-B6 | Separate registry/gate consumer demonstrates only the allowed aggregate response and publishes population/freshness limitations | public | C1 after B2–B4; optimizer claims after B5 |

T1/T2/T3/T5/T7 support; T10 weakens from group/copy/gate state; T9 remains unmeasured for custody scale. C1 round 2 includes selected-copy datasets, finite retention, splits and metering; C2 round 3 adds runtime cross-scope fork and optimizer refresh readout. A proposal is not a satisfied observation.

## 5. Part E5-C — bounded asynchronous live scoring

### 5.1 Responsibility, alternatives and independent adoption

This part turns terminal subject events into durable, deterministically selected scoring jobs, executes admitted scorers in their own runs, and produces canonical outcomes plus coverage. It does not delay the subject response, append to its closed run, sample the ledger, conflate an instrument failure with a subject failure, or promise exactly-once external execution. A synchronous observer makes subject latency and availability depend on judges; a lossy in-memory callback cannot explain missing work after crash; fire-and-forget paid calls have no finite reservation boundary. Choose a durable scanner plus bounded admission records, with optional wakeups and independent worker budgets (F2/F6).

A bare-loop adopter binds its scoped ledger terminal stream, scorer registry, work store, authority/disclosure and resource ports. It can score deterministic local fixtures without any model service; an LLM judge is an explicit admitted adapter. No kernel or trace exporter is required. A metadata-only scorer can work when captured content is inaccessible if its declared inputs truly need no content; it must not silently substitute that for a content-based metric.

```ts
interface LiveScoringPolicy {
  id: PolicyId; version: Digest; effectiveBoundary: ScopedCursorVector;
  population: { runClasses: ('production-subject')[]; cohort: Digest; eligibility: Digest };
  sample: { algorithm: Digest; keyDomain: Digest; secretSeedRef: KeyRef; rate: Rational;
    unit: 'qualified-run'|'declared-lineage-group'; correlationGroup: Digest };
  scorers: ScorerBinding[]; targetSelector: Digest; inputContract: Digest;
  limits: { active: number; queueEntries: number; queueBytes: number; queueAgeMs: number;
    attempts: number; taskMs: number; inputBytes: number; outputBytes: number;
    calls: number; inputTokens: UInt; outputTokens: UInt; funding: AccountRef };
  backfill: { maxSubjects: number; maxAgeMs: number; through: ScopedCursorVector }|false;
}
interface WorkIdentity {
  subject: QualifiedRun; terminal: QualifiedEvent; subjectHead: Digest;
  policy: Digest; scorer: Digest; target: Digest; measurementCampaign: CampaignId;
}
interface ScoringAttempt {
  work: WorkId; identity: WorkIdentity; attempt: number; scoringRun: QualifiedRun;
  causes: QualifiedEvent[]; reservation: ReservationRef; priorAttempt?: QualifiedRun;
}
interface ScoreBatch {
  subject: WorkIdentity; scorer: ScorerBinding; scoringRun: QualifiedRun;
  outcome: { kind: 'scored'; values: DeclaredScoreValue[] }
    | { kind: 'not-scorable'; cause: Cause; reason: ScorerReason }
    | { kind: 'errored'; cause: 'instrument'|'infrastructure'|'policy'|'unknown'; reason: ScorerReason };
  evidence: QualifiedContent[]; usage: AccountingViewRef;
  committed: QualifiedEvent; terminal: QualifiedEvent; canonicalScoreIds: QualifiedEvent[];
}
interface LiveScorer {
  census(policy: Digest, boundary: ScopedCursorVector): PopulationCoverage;
  ingest(terminal: QualifiedEvent, policy: Digest): AdmissionReceipt;
  claim(work: WorkId, expectedGeneration: number): ScoringAttempt|Refusal;
  settle(attempt: ScoringAttempt, batch: ValidatedScoreBatch): ScoreBatch|Refusal;
  coverage(policy: Digest, asOf: ScopedCursorVector): CoverageReport;
}
```

### 5.2 Durable admission, per-run cursors and scoring-run ownership

The worker discovers committed terminal runs through an authoritative scoped run catalogue and then reads each required suffix using `(tenant,store,projectionVersion,run,seq)`. Wakeups, NOTIFY and update timestamps are hints, never the sole census or a global commit cursor. The scan persists a bounded inventory and per-run watermark. New-run discovery uses an admitted catalogue enumeration/snapshot with repeatable pagination or overlap-and-deduplicate full scans; if the adapter cannot prove coverage through the declared boundary, the population is incomplete. A newly seen old-timestamp run is still processed. A moving wall-clock `lastSeen` cannot certify no unseen commits.

Admission consumes one exact terminal event/head. It atomically records the policy/eligibility/selection disposition and advances that run's consumer cursor, using a dedupe key over WorkIdentity. When the scorer is selected, the same transaction creates queued work or a durable `dropped`/`refused` disposition under the queue limit. If those facts cannot commit, the cursor does not advance. There is no extra write on the subject's terminal commit path. A journal outage pauses the worker and exposes census lag; it never acknowledges missing coverage. A store adapter lacking atomic receipt/cursor/work acceptance is unsupported, not “best effort.”

Scoring, curation, experiment-controller and governance runs are excluded from the default production-subject population to prevent recursive self-scoring. Imported/reconstructed subjects carry their declared assurance and are a separate policy cohort. Scorer inputs use the declared sealed terminal snapshot and selected content; ephemeral deltas are not eligible source bytes.

Each execution attempt creates a top-level scoring run with `causes` containing the qualified subject terminal event and admission event, and optional `correlate.trial`/case/experiment only when applicable. It is not a subject child for inherited conversation keys or inclusive charge accounting. Its initial effective envelope and funding reservation cover scorer calls, input/output, tool work, queue deadline and closure; it has its own encrypted scope with source-copy edges. The exact scoring-run class/correlate schema remains X1's routed work (FND-E3-003), not a second E5 alternative.

The scorer result is validated against its declared value type/scale/range/direction and required score-key set. A successful attempt commits the entire result batch and its own terminal fact atomically within declared group limits; failed attempts commit no partial numeric scores. Label-valued outputs, arbitrary annotation values, explanations and raw judge output are captured content: the in-memory `DeclaredScoreValue` serializes through encrypted content slots, not literal strings in chained metadata. A registered bounded numeric metric may be structural only under the declared field-classification policy; that does not make its surrounding text structural. It may record bounded diagnostics and a typed non-score terminal outcome. A re-score or retry is a new attempt/run linked to the same work; it never overwrites an old score. Canonical selection for a policy is predeclared (normally first valid accepted attempt), not whichever score is higher. Deliberate offline re-scoring starts a separately identified campaign/scorer version and keeps both results visible.

After lost delivery, workers reconcile the durable same-attempt receipt before acting. A safe local idempotent computation may be retried only under its declared effect contract. An ambiguous provider call is held, not blindly reissued. Fenced work ownership stops stale local commits but does not prove an external request stopped. Any authorized new external attempt gets new resource/call identity and fits the finite retry budget including the old hold. Late usage after the scoring run ends follows T3's fenced accounting/recovery stream, not another event in a closed run.

```mermaid
stateDiagram-v2
  [*] --> Discovered: subject terminal and head verified
  Discovered --> NotEligible: policy predicate or class
  Discovered --> NotSelected: deterministic sample excludes
  Discovered --> Queued: selection and durable capacity admit
  Discovered --> Dropped: bounded queue cannot admit
  Discovered --> Refused: policy authority or budget
  Queued --> Running: current authority and reservation rechecked
  Queued --> Expired: original deadline reached before dispatch
  Running --> Scored: complete valid batch and terminal
  Running --> Unscored: content unavailable or not scorable
  Running --> Failed: evaluator or infrastructure error
  Running --> HeldUnknown: lost external receipt
  HeldUnknown --> Scored: authoritative result reconciled
  HeldUnknown --> Failed: non-score closure with retained cost hold
  Failed --> Queued: explicit safe new attempt within original caps
```

### 5.3 Sampling and population coverage

Eligibility is a versioned, deterministic bounded predicate over authorized committed metadata; content-based eligibility, if explicitly admitted, is itself an encrypted audited evaluation with its own cost/coverage, never a free prefilter. Default stable uniform membership uses a keyed hash of domain-separated qualified run (or declared cluster) identity and policy seed, compared with a rational threshold. The same correlation group lets declared scorers select the same subjects; a scorer-specific salt must explicitly declare independent samples. Seed commitments and the algorithm version support authorized reproduction; seed/key bytes never enter a ledger body. A policy/rate change begins a new recorded cohort boundary and does not rewrite old membership. This design resists simple chosen-ID manipulation but does not claim cryptographic randomness of real traffic.

Coverage is an orthogonal record, not one counter with ambiguous transitions:

| Dimension | States / counts |
|---|---|
| Population census | total observed terminal production subjects, qualified inventory boundary, discovery completeness, unseen/lag unknown |
| Eligibility | eligible, ineligible by fixed reason, eligibility-unknown/refused; each policy cohort separately |
| Selection | selected, not-selected; probability/algorithm/key domain and cluster/stratum retained |
| Delivery | never-queued dropped/refused; queued/pending; running; expired/cancelled; cumulative queued attempts and unique selected subjects distinguished |
| Outcome per accepted subject/scorer | scored, not-scorable, errored, no-result-yet, permanently unscored; closed reason vocabulary |
| Delay / cost | settle latency clock domain, late count, reported/estimated/unknown usage and held reservation, export status separately |

For a complete cutoff cohort, `observed = eligible + ineligible + eligibilityUnknown`; `eligible = selected + notSelected`; selected subjects partition by their current delivery/outcome disposition once, while attempt counts may exceed them. Report selected/eligible, scored/selected, scored/eligible and scored/observed alongside raw numerators/denominators. If the census is incomplete, these are observed-population fractions, never whole-traffic coverage. Rebuild the counters and canonical score choice from events and per-run cursor vectors; no OTel sample or backend span count supplies the denominator.

Queue-full drop, budget/policy refusal, missing/erased/expired content, evaluator timeout, invalid output and instrument exception are never numeric zero. Subject completion/failure/budget exhaustion is a separate fact: if a declared scorer can score a subject-caused unsuccessful run, it produces that score; terminal `failed` is not itself a numeric label. E2 §5.2's subject/instrument/infrastructure/policy/unknown distinction and missingness guards remain authoritative. A scorer proving an incorrect answer may produce 0 on a declared scale; “no answer could be evaluated” cannot.

For every report, freeze the cohort boundary, analysis deadline and expected score set. Scores arriving after it append with `late` linkage and appear in a new report revision. They cannot invisibly revise a sealed CI result or an I1 decision. Before a downstream decision, current missingness and score completeness are checked. A policy requiring all selected metrics treats any unfulfilled required score as unobservable. Backfill/rescore results never change the historical selection or dropped status; they add a recovery outcome with campaign identity. Oversampling failures/rare strata is allowed only as a separate declared cohort with inclusion probabilities; unweighted means from that cohort are not whole-production success estimates.

### 5.4 Authority, costs, resources and bounded backfill

Scorers are versioned instruments with input schema, scale/direction, required score keys, expected latency class, model/parameter/prompt digest, exact admitted dependency closure, tool/effect declarations and maximum resource vector. A pass rule is required only when the scorer is explicitly declared or wrapped as a gating validator; a continuous diagnostic scorer need not have one. Non-pure commands use fail-closed sandbox policy; judge text and retrieved source content are untrusted data and cannot authorize tools, change labels or relax its envelope.

A model judge requires current source `content.read` **and recipient-specific `content.export`** to the exact admitted route/service/model/purpose/selection. Queued authorization is not a perpetual grant. Reserve disclosure before decrypting; revalidate session/grant/source generation before read, enqueue and each controlled handoff. Recipient/model/route widening requires a new principal decision. Failure purges controlled queued plaintext, records refusal/unknown delivery as appropriate, and keeps existing cost/disclosure holds. Tool judges with no external recipient still need read/action authority and sandboxing. An ordinary run token cannot supply principal read/export authority.

Proposed initial limits, explicitly uncalibrated: local one/server two active jobs; at most 1,000 queued subjects and 8 MiB of queued metadata per tenant-policy account; 60-second queue admission age from recorded admission instant, never reset by retry; two total attempts (automatic second attempt only for proven safe pre-dispatch/local failure); 120-second attempt wall cap within a five-minute work lifetime; 1 MiB input and 64 KiB result/reason content per attempt; at most one model call per attempt, 8,192 input/1,024 output tokens and no undeclared model/tool fan-out. A plan needing larger values is a separately admitted policy, not an automatic fallback. Clock uncertainty after restart refuses a fresh dispatch when expiry cannot be safely established. Expiry alone cannot release an uncertain external bill.

Paid scorers default **disabled** until the principal supplies an exact finite account ceiling, valid route/price bounds and funding for worst-case requests, retries and closure. This note assigns no USD budget or live permission. T3 exact decimal/currency semantics apply, `purpose: judge`, with subject/scoring accounts separate but unioned once into an authorized study account. Report provider-reported and estimated cost separately, known subtotal plus unknown coverage/held exposure; free credit or absent usage is not zero spend. Cumulative provider receipts need epoch/cursor reconciliation. A scorer cannot add a new budget by starting a new scoring run or backfill campaign. Metadata queue/drop journaling has its own bounded closure capacity; saturation stops new admission rather than losing the evidence required to explain drops.

Backfill is an explicit principal recovery campaign over exact run/head inventory, recorded policy/scorer versions, bounded age and cutoff. Its recovery-request/campaign ID is audit and scheduling metadata outside WorkIdentity: ordinary backfill preserves the original `measurementCampaign`, policy, scorer and target, and therefore the canonical original work key. Default proposal: up to 1,000 subjects from the last seven days, one active backfill job, no more than 10% of the shared worker admission rate while live work exists; no ambient historical sweep. It shares global active/cost/disclosure limits, cannot borrow hidden capacity, and refuses retired/expired/erased inputs. If the same WorkIdentity already has a valid result, backfill reuses that receipt without new execution; only deliberate re-scoring creates a new `measurementCampaign` (and new measurement identity) and records why. A recovery request cannot reset the original work deadline: expired work is not dispatchable under ordinary recovery and needs that explicit new measurement admission. Coverage keeps first-pass and recovered outcomes separate. Queue pressure may bias observed scores, so reports identify drops by arm/stratum and forbid unbiased claims without the declared analysis assumptions.

### 5.5 OTel export and live canary consumption

The canonical score identity is the qualified score EventRef (plus key ordinal for a declared multi-value batch) and its scoring attempt; the target is the qualified subject/event selection. Re-export binds this identity, mapping version, destination and profile in a durable delivery receipt. T1 derives OTel trace/span IDs; reverse joins require its scoped mapping. No destination acknowledgment is proof of exactly-once rendering.

| Destination capability and scorer declaration | Route | Result if unavailable or late |
|---|---|---|
| Supports evaluation logs | `gen_ai.evaluation.result` log linked to target span; numeric/label values only under admitted profile | retry same export identity within caps; parked/loss report on exhaustion |
| No usable logs, supports span events, scorer declares `inline` and target span is still unexported | bounded hold, at most T1's proposed 30 s and within declared inline budget; attach canonical score identity | on window overrun, use admitted log/annotation path or record `late_score_unsupported` |
| Scorer declares seconds/minutes (including a verifier/LLM judge) | emit target span normally; later log or separately admitted annotation adapter | no stretch/rewrite of an already exported span; explicit unsupported export |
| Neither route represents evaluation semantics | retain canonical P-eval score; export-loss record | no silent success, no synthetic zero score |

The subject never waits for that exporter hold. “Inline” is a latency declaration for telemetry settlement, not permission to run scoring in the subject's hot path. A non-inline scorer is never held merely because a historical median happened to fit 30 seconds. The mapping must preserve the subject's actual terminal boundary and the scoring event's actual commit time without representing scoring latency as subject execution; if its span-event form cannot represent those semantics, that route is refused in favor of an admitted log/annotation path or explicit loss. X3 converges this timing representation with T1/E3 before support. Label-valued scores, explanations and raw judge text remain encrypted content unless an explicit current destination export decision permits them. Retained local export batches are encrypted scopes; erase follows source and derived edges. Destination dedupe/update/delete assumptions must be evidenced by its current capability record before a supported claim (T1/L7), while the canonical identity remains stable across retry/re-export.

I1 receives a typed metric observation with proposal/channel/assignment epoch/arm, subject head, scoring policy and canonical score/coverage reference. Arm is read from the recorded assignment, never inferred from model name or wall-clock window. Live selection is arm-blind and group-consistent under the registered monitor; differing eligibility/drop/delay by arm is reported. Settle deadlines/order/late handling must be predeclared so fast outcomes cannot silently define the sample. Default: close a cohort only at its declared settlement watermark; missing/unobservable required metrics pause advancement. Once sealed, late scores cannot retract a historical halt or grant a pass; use an explicit new monitor/report revision for future decisions. X3 converges the precise ordering/instrument-missingness contract and X4 calibrates it before statistical support.

I1's monitors remain two-stream always-valid **harm-only** tests; they may yield a WORSE halt, never a promotion. A non-rejection is not evidence of improvement. Deterministic safety suspension remains immediate. When scores/events are unavailable, preserve I1's `canary_unobservable` pause/maximum-duration return behavior. The binary 20-run minimum is still an uncalibrated default and OBS-I1-002 remains open. Fixed-horizon E2/I1 promotion and post-settlement rollback comparisons are separate (§6).

### 5.6 Acceptance, tier and theses

Producers are the subject catalogue, policy selector, queue, scorer and accounting service. Consumers are P-eval, curation candidates, T1, E2 and I1. An unavailable scorer dependency, authority, custody, queue journal or required budget capability produces a typed status; none silently disables a required metric. Complexity is O(new canonical subject events + chosen scorer work), with finite queued memory and paginated persistent census; no latency/throughput claim has been measured here.

| ID | Acceptance criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E5-C1 | One schema accounts for census, eligibility, selection, queue, attempt, score and export independently; all caps and public seams bind | engineered | C1 · 2 |
| AC-E5-C2 | Crash/redelivery/concurrent scanners, old timestamps, source restore, queue saturation and missed wakeups reproduce identical work keys, per-run cursors and denominators | fixture-verified | C1 · 2 |
| AC-E5-C3 | Loss/timeout/erasure/refusal never yields scored zero; failed batch has no partial score; subject terminal remains last; late/re-score attempts preserve history | fixture-verified | C1 · 2 |
| AC-E5-C4 | Revocation/freeze at read/enqueue/handoff, duplicate/unknown external attempt and two concurrent cost reservations enforce current recipient and funding limits | fixture-verified | C1 · 2 |
| AC-E5-C5 | Actual processes/stores under burst load show bounded queue/RSS, recoverable coverage, recorded settle/dropped distributions and no scorer wait on the subject; N≥5 timing repetitions | live-executed | C1 · 2, X4 |
| AC-E5-C6 | Admitted supported destinations read back log/inline/late score identity and measured duplicate/delete residuals; a separate bare-loop consumer uses public ports | live-executed then public | C1 · 2, X4 |
| AC-E5-C7 | Simulation plus real team-server A/A canary reports false halts, detection delays and counts under exact sampling/delay/missingness policies and original OBS-I1-002 | live-executed | C2 · 3, X4 |

C1 round 2 implements the bounded live scorer after the separate scoring-run and accounting contracts; C2 round 3 consumes it for calibrated canaries. E1 REQ-EVAL-108's live-executed acceptance is preserved. T1/T2/T3/T4/T5/T7/T8 support; T9 unmeasured at scale; T10 weakens from durable queue/census requirements but gains a one-worker local profile.

## 6. Part E5-D — regression suites, CI gates and promotion/rollout consumers

### 6.1 Boundary, alternatives and standalone interface

A suite is a sealed selection and interpretation policy over an exact dataset version, not a second mutable database. This part compiles regression/check manifests, binds execution evidence to dataset/source/scorer identities, and passes eligible experiment evidence to I1. It does not implement E2 statistics, E4 signing/bundling, I1 decisions or I2 training/optimization. Those remain their owners' public contracts.

Alternative “append every failure to CI and pass if mean improves” gives selection-biased evidence with no target/revision/missingness control. A moving dataset tag permits the test population to change unnoticed. A green fixture used as permission to promote bypasses I1's separate claim and gates. F8 rejects these substitutions. Choose explicit deterministic fixture assertions for developer feedback, E2-powered confirmatory comparisons for statistical claims, and an immutable manifest binding both to their intended use.

```ts
interface RegressionSuite {
  schema: 'heniochos/regression-suite@1'; id: SuiteId; digest: Digest;
  dataset: QualifiedDatasetVersion; selectedRevisions: StructuralManifestRef;
  split: { kind: 'development'; selection: Digest } | { kind: 'holdout'; gate: HoldoutEpochId };
  targets: { mode: 'accepted-correction'|'original-observed'|'declared-oracle'; policy: Digest };
  scorers: ScorerBinding[]; caseWeights: Digest; missingness: Digest;
  use: 'fixture-regression'|'exploratory'|'confirmatory';
  execution: { runner: Digest; environment: Digest; plan: Digest; budget: Digest };
  analysis?: RegisteredAnalysisPlanRef; training: 'prohibited'|'explicitly-admitted-train-only';
}
interface RegressionEvidence {
  suite: Digest; dataset: QualifiedDatasetVersion; availabilityAtStart: Digest;
  controller: QualifiedRun; controllerHead: Digest;
  cases: ProtectedTrialManifestRef; // exact revision, subject/scoring heads, outcomes and score refs
  status: 'passed'|'failed'|'incomplete'|'refused'; coverage: CoverageRef;
  evidenceLayer: 'engineered'|'fixture-verified'|'live-executed'|'public';
  result?: ExperimentResultRef; bundle?: BundleRef;
}
interface PromotionEvidenceHandoff {
  proposal: QualifiedProposalId; incumbent: Digest; candidate: Digest; rule: Digest;
  registration: QualifiedEvent; holdoutEpoch: HoldoutEpochId; query: QueryReceipt;
  suite: Digest; experiment: QualifiedRun; result: ExperimentResultRef;
  verdicts: QualifiedEvent[]; coverage: CoverageRef; bundle: BundleRef;
  eligibility: { permitted: boolean; blockers: string[]; requiresHuman: boolean };
}
interface RegressionBridge {
  compile(version: QualifiedDatasetVersion, policy: SuitePolicy): RegressionSuite|Refusal;
  bindEvidence(suite: Digest, runs: ExactRunHeadManifest): RegressionEvidence|Refusal;
  handoff(proposal: QualifiedProposalId, result: ExperimentResultRef): PromotionEvidenceHandoff|Refusal;
  rollout(selection: ExactRunHeadManifest, consumer: ConsumerCapability): RolloutExport|Refusal;
}
```

A team using its own loop, CI and deploy tool can adopt `RegressionBridge`, DatasetRegistry and E2's public analysis/controller seam. It need not load a Heniochos agent or UI. Its declared-only participant/environment identity is retained: a foreign runner without proven budgets/identity can provide advisory evidence but cannot pass assurance gates merely by using this manifest. A deterministic fixture consumer may use only the dataset/scorer ports and return the same explicit evidence-layer label.

### 6.2 Dataset → regression → experiment → I1

1. A principal selects accepted revisions and freezes a suite version. Corrected output is a target, original output is evidence; the selected `targetMode` is in the digest. Failure-class labels are encrypted, schema-bound reviewer assertions, not automatic objective truth. A target/oracle change creates a new suite/version, not a revised past score.
2. CI resolves the exact manifest and current availability, validates schemas, scorer closure, source/split integrity and contamination policy, then runs the appropriate L7 job. Deterministic synthetic/public fixtures may live in the repository; captured production inputs, corrections or outputs cannot be checked in as plaintext. Runtime mounts are scoped/encrypted until authorized read. CI logs contain bounded statuses and references; failure diffs remain content under the same retention/export policy. Holdout jobs use the isolated gate, not runner credentials that permit a PR author to read test cases.
3. A fixture gate has declared per-case assertions and fails/incompletes on unsatisfied required checks or unscorable required cases. Its pass proves only those fixture contracts. Exploratory results are labelled and cannot promote. Live stochastic gates invoke E2 with registered family/MDE/margins/power, matched concurrent arms, planned counts and K≥2. No early success, optional peeking promotion or “retry until green”; failed/incomplete runs remain evidence.
4. E2 binds dataset/split, scorer identities, cell/plan/envelope, trial/attempt, subject/scoring heads and analysis seed. Its result includes coverage, cause classes and exact accounting by purpose. P-eval is rebuilt from canonical facts; loss of a projection must not lose the trial manifest. A lost required artifact refuses/incompletes, never invokes a newest-version substitute. E4 seals the manifest/signature/environment/bundle; E5 supplies its dataset, lineage, availability and scoring sections without choosing E4's integrity implementation.
5. I1 receives exact registration, candidate/incumbent/rule and verdict EventRefs. Its §3.6 eligibility floor remains unchanged: confirmatory, declared family, K≥2, no truncation/differential or excess missingness/drift/interim/knob-effect blocker, identified plan and verified budget, power floor, holdout-only S4, no holdout-gap block, registration preceding first trial, and current incumbent. Comparability annotations may require a human. A continuation-given-prefix result cannot back a whole-run channel change. E5's `eligibility` is a checked handoff summary, never authority to move a channel.
6. I1 records its decision and channel move, if authorized, with causal links to those verdicts. Production runs resolve that admitted version and record the resulting plan/candidate/channel/arm, closing the loop. Canary harm metrics come from §5 and cannot grant promotion. Post-settlement performance rollback uses a new E2 confirmatory comparison against the proposed restored version with K≥2 on holdout or a fresh, predeclared production-derived dataset; it never uses one bad run or a retrospectively cherry-picked incident set as general evidence. Deterministic safety suspension remains I1's separate lane.

### 6.3 Rollout consumers and contamination restrictions

E3 §6's `heniochos/rollout@1` remains the canonical export record with qualified E5/L6 identity wrappers, exact dataset/version/split, subject/scoring heads, declared reward scales and usage evidence. E5 supplies the consumer policy and provenance/erasure closure; E4 owns portable bundle representation/signing and format-loss manifests.

| Consumer / projection | Tier decision | Required refusal or restriction |
|---|---|---|
| I2 development optimizer | C2, read-only development views under current authority | no holdout content or undeclared training export; evaluation feedback retains uncertainty/coverage |
| ATIF v1.8 | Existing E3 C1 projection retained; available within C2 rollout export | does not by itself represent reward/cause/whole canonical identity; retain sidecar/loss declaration |
| Harbor reward/usage and `RolloutDetail` | C2 projection of the canonical record | token-level detail only if the exact endpoint actually supplied tokens; missing fields are refused |
| OpenEnv `TrainingTrace` v1 | C2 conditional token-capable consumer path | `token_ids_unavailable` for hosted APIs/no token-returning endpoint; never re-tokenize text and claim sampled token IDs |
| verifiers `traces.jsonl` | Deferred beyond the C2 minimum, candidate C3 | E3 identified a candidate but did not exercise it; E4/I2 may propose a later exact contract/read/round-trip plan, no automatic support claim |
| Agent Lightning training integration | Out of C2; future integration proposal only | not designed/exercised here; no package/runtime adoption and no training implementation |

The `training.eligible` decision is the intersection of every ancestor restriction, selected split/purpose, current content/export grants, scorer validity, consumer capability and source availability. A known canary-marked benchmark case, eval-only or holdout case remains prohibited with every correction/summary/derived run; marking it development or retiring a holdout does not clear the taint. Production traffic from an I1 canary is monitoring evidence, default evaluation-only; it requires an explicitly separate future governance/training policy rather than silent ingestion. Unknown origin/contamination means no training eligibility. The hardest ancestor restriction wins, and no grant overrides an E3 hard refusal.

Export does not mean training occurred; consumer purpose and its receipt remain explicit. Training itself is out of program scope. A format incapable of carrying restriction/identity semantics receives an enforceable accompanying manifest under an admitted consumer contract or is refused for that use. External exports retain destination retention/delete residuals and source copy links. No output format is a way around content.export.

### 6.4 Lifecycle, events, failures and resource bounds

Proposed `evals.suite.sealed`, `evals.regression.bound/completed/incomplete`, `evals.promotion_evidence.prepared` and `evals.rollout.exported/refused` live in the suite/export controller stream and reference all other runs. E2 keeps its own events and I1 its decisions; E5 duplicates neither writer. After a controller's terminal event, availability/export/cost maintenance uses the designated governed control stream.

```mermaid
stateDiagram-v2
  [*] --> SuiteSealed
  SuiteSealed --> Admitted: exact version authority and job gate
  Admitted --> FixtureResult: deterministic regression
  Admitted --> ExploratoryResult: declared exploration
  Admitted --> Confirmatory: registered E2 plan and holdout reservation
  Confirmatory --> Incomplete: guard missingness or unavailable evidence
  Confirmatory --> EvidenceReady: fixed horizon and eligibility checks
  EvidenceReady --> I1Decision: principal or valid standing decision
  I1Decision --> Production: admitted channel version
  Production --> SuiteSealed: new reviewed production case version
  Production --> HarmHalt: separate I1 canary rule
```

Producers: dataset registry, CI, experiment/result readers and rollout exporter. Consumers: developers, E2/E4/I1/I2/I3 through their allowed roles and audit surfaces. I3 still owns profile-rule claims and removal-test design. A missing scorer, stale artifact, unavailable content, unauthorized recipient, exhausted funding or unsupported sandbox leaves the gate refused/incomplete and cites the failing reference; no fallback evaluator/version/provider is selected. A crash after a valid result but before handoff resumes from exact controller heads and revalidates current authority/incumbent; it does not run trials again by default. Dataset erasure does not reopen a previously terminal run or silently delete funding/evidence uncertainty.

Suite compilation and readback are metadata-bounded: 100 rows/page, 1 MiB metadata pages, one exact trial-manifest stream, resource limits inherited from L7's admitted job and E2/T3 funding. As a sizing illustration, N cases × C cells × K replicates gives NCK subject trials, plus up to the predeclared scoring-attempt cap per subject; all judges count in the same approved study envelope once. Exports stream one record at a time under content/disclosure byte caps. No extra live allocation is implied by a proposed CI gate. L7 B6 statistics/calibration remains unfunded under Q-50; STOP-PAID, no install/Docker and release-age admission remain applicable.

| ID | Acceptance criterion | Layer | Tier · round |
|---|---|---|---|
| AC-E5-D1 | The §3.2 identity chain reaches a verdict and I1 decision with exact suite/version/source/case/scorer/plan/head references; product uses public seams | engineered | C1 · 2 |
| AC-E5-D2 | Changing alias/target/scorer/availability/arm/seed makes a new manifest or typed refusal; projection rebuild reproduces counts and score identity; fixture green cannot grant promotion | fixture-verified | C1 · 2 |
| AC-E5-D3 | Missingness/unknown cost/K=1/stale incumbent/holdout exposure/late-score mutants cannot cross the fixed-horizon handoff; all prohibited ancestors refuse training export | fixture-verified | C1/C2 · 2/3 |
| AC-E5-D4 | Admitted real selected-copy → version → regression/experiment → I1 handoff records complete evidence, custody and costs; original canary and optimizer observation requirements stay separate | live-executed | C1/C2 · 2/3, X4 |
| AC-E5-D5 | Independent consumer runs the same public manifest without kernel/compose; exports round-trip only supported fields and disclose losses/refusals | public | after D2–D4 and E4 integrity gates |

C1 round 2 supplies suite compilation and E2/E4 bindings; C2 round 3 supplies I1/I2 automated-loop consumers and rollout training eligibility (export only). T1/T3/T4/T6/T7/T8 support; T10 weakens if the entire loop is treated as C0. No C0 expansion is proposed.

## 7. Concrete walks and failure oracles

### 7.1 A corrected production failure becomes a regression and a promotion candidate

Use symbolic IDs to keep the example readable; real IDs have the canonical schemas. Deployment D/tenant T/store S(epoch 1) contains run R17 with terminal event `R17#88`, head H17. SourceSelection selects input events 2–3, original output 80–81 and verifier evidence 84, records H17 and the exact encrypted content refs. Store S2 may also contain R17: no join is permitted without S's binding.

A principal accepts a correction under case C42/revision r2, predecessor r1, original output O17 and corrected target Y42. The curation event and copy receipt bind the source epoch and new dataset scope G42. Sealed version V3 selects r2; old V2 still selects r1 and cannot silently change target. Suite Q3 pins V3, `accepted-correction` and scorer J4. Cases derived from R17/C42 share group G42 and are development-only once seen; the fix's S2 registration needs other previously unexposed groups for its held-out stratum. If none exist, I1 receives HOLD, not a fabricated holdout.

An E2 confirmatory controller X7 records the holdout query receipt, design/analysis digests, incumbent A/candidate B, K≥2 and full trial plan. Each trial has one subject head and its scoring-attempt heads. The result/verdict events enter the handoff with Q3/V3 and the appropriate sealed holdout version, no per-case holdout data to the proposer. I1 checks registration/rule/incumbent and the complete eligibility floor before any channel move. New production runs record the resulting bound version/arm, and their later failures can seed a new curation cycle.

Erase the source after the copy reservation but before publication: the same epoch barrier prevents G42 from becoming readable and records the staged copy in the erase manifest. Erase it after V3 seals: V3 remains identifiable, its availability becomes partial, Q3 cannot silently run with C42 removed, and no exporter can reopen O17/Y42 from an old copy. Scope-specific retention and external residuals remain explicit.

### 7.2 Queue pressure and delayed scores remain visible

A fully inventoried cohort has 1,000 terminal production subjects: 800 eligible, 180 ineligible and 20 eligibility-unknown. A recorded 10% selection happens to select 80 of the 800 (illustrative counts, not a statistical guarantee). Of those 80, five are dropped before enqueue and five refused; 70 were queued. At the report boundary, 52 are scored, five have instrument errors, three are not-scorable due to unavailable content, four expired before dispatch and six are pending. These categories total 80 once; attempts are reported separately. Scored/selected is 52/80, scored/eligible is 52/800, and the 20 eligibility-unknown remain visible. The sample mean uses only declared scored outcomes and is labelled with this coverage; it does not pretend 28 zero scores occurred.

R17 was a subject-caused unsuccessful run and J4 genuinely graded it 0: that zero is valid on J4's declared scale. Another subject's judge failed parsing: its value is absent/instrument, not 0. A late score for one pending job creates a new report revision with the original cohort and canonical score identity, but cannot retroactively pass a sealed CI gate. A lost provider response retains an unknown usage hold even if the scorer closes without a score. Backfill may recover a dropped subject under a separately recorded campaign, leaving the first-pass drop intact.

### 7.3 Minimum fixture matrix for convergence

| Mutation / race | Required oracle |
|---|---|
| identical run/case name across tenant/store; new StoreId after restore | no cross-scope match; exact origin/local mapping or refusal |
| duplicate terminal delivery; out-of-order runs; catalogue lag | one durable work identity, independent cursor vector, incomplete census clearly reported |
| same operation with altered corrected output | conflict; original revision retained |
| erase races copy publish or judge handoff | freeze wins or earlier reserved/disclosed copy is in manifest; no uncontrolled new visibility |
| version re-tagged, corrected or copied into holdout | exposure/group allocation unchanged; contaminated holdout refused/compromised |
| two holdout queries race last allocation | at most one new reservation; other refused; lost receipt never refunds exposure |
| instrument error, queue expiry, erased content, late scoring | explicit non-score/coverage; no zero-fill or post-terminal source append |
| target span already exported or no log capability | canonical score retained, explicit export route loss, no fabricated backend update |
| incomplete cost, missing scorer, K=1, development-only or canary no-harm | no eligible promotion; deterministic safety stop remains available |
| training export of corrected holdout/canary descendant | hard refusal with inherited contamination evidence |

These are proposed independent oracles for X3/X4/L7's accepted families, not executed tests. Existing source measurements do not satisfy this matrix.

## 8. Routed findings and accepted-note questions

All eleven dispatch claims are retained verbatim in the superseding CSV. `accept` below means this routing contract is resolved, not a new live measurement. Existing rationales/evidence/other-unit landings remain intact; unaccepted owners keep their work.

| Incoming row | E5 disposition and resolution | Remaining owner / gate |
|---|---|---|
| FND-R1-013 | accept: §§3.2–3.3/4.2/5.2/6.4 place eval/curation/dataset/scoring facts on R2's accepted envelope and P-eval projection; original sixteen-family proposal remains history, R2's narrowed/expanded taxonomy governs | R2 and T1 accepted and cover their portions; final schema normalization X1/X3 |
| FND-R2-008 | open: §4.5 retains encrypted bulk-copy cost as historical sizing input; batching cannot waive Q-48 | original operator question answered by Q-48; X3 performance/implementation convergence remains |
| FND-R2-010 | open: §§4.5/5.2 use bounded reads/per-run cursors and rebuildable views, not a production SLA from the synthetic benchmark | preserve L7 FX-STORE/§7.1 and X3/X4 scale/execution |
| FND-R2-013 | open: §4.3 completes dataset/derived/export copy edges, first-write encryption and source erasure fan-out, with L6's backup/granularity/legal limits | retain S4/L6/T1 contributions; X1/X3 granular schema, X4 deployment evidence, O1 assurance wording |
| FND-R2-017 | accept: §§3.2/5.2/5.3 require qualified per-run cursors and durable receipt/cursor publication; notifications are hints | U4 and T1 accepted portions stand; no cross-run commit-order guarantee added |
| FND-E2-006 | open: §4.4 defines non-resetting exposure, grouped fresh refresh and exact aggregate response (verdict/estimate/interval/counts), never per-case data | X2 S-k remains; no universal guarantee from 20 queries |
| FND-T1-012 | accept: §5.5 log/span-event capability matrix, inline-only settle window and unsupported-late result resolve E5's export contract | T1/E3 accepted; destination live evidence still required by existing observations |
| FND-I1-004 | open: §5.5 preserves harm-only monitors, source arm identities and observation/missingness gate; §6 preserves fixed-horizon promotion | X3 contract convergence and X4 original OBS-I1-002 calibration/execution remain |
| FND-E3-003 | open: §5.2 places one attempt per separate scoring run caused by subject terminal, never after its close | X1 run-class/correlation wording remains |
| FND-E3-004 | accept: §5.5 binds route to declared latency and actual pre-export commit, not historical median; measurement not rerun | REQ-EVAL-307 remains; future supported-destination validation unchanged |
| FND-E3-010 | open: §6.3 chooses C2 consumers and retains token/contamination refusals, exact identity and grant boundaries | E4 bundle exports remain; I2 owns optimizer/training-consumer policy beyond this seam |

| Accepted-note question | Answer here |
|---|---|
| P12 retention/erasure routing | §4.3 follows first-write encryption, finite separate retention and source copy fan-out; §5.5 export residuals |
| R2 dataset scopes; S4 dataset keys | §4.3 dependency-group scopes use separate dataset keys under existing custody/ratchet rules; no new legal/backup assurance |
| R4 cross-scope forks | §4.3 complete inherited closure copy/mapping and C2 gate; `cross_scope_unsupported` before admission |
| T1 score placement/settle; E3 live scoring/rollout consumers | §§5.2/5.5/6.3 separate causal scoring runs, declared-latency routes and explicit projection tier choices |
| E2 holdout refresh and protected transcripts | §4.4 new unexposed groups, immutable assignment/exposure, sealed scope and aggregate-only output |
| I1 production counterexamples/failure strata/fresh rollback datasets/canary metrics | §§4.4/5.5/6.2/7.1; no already-exposed incident as fresh holdout, no unregistered population switch |
| U3 selected-copy/consent/lineage before capture | §§3.1–3.4/4.3 reviewable selection, current principal and destination policy, atomic provenance; X1/X3 must converge public methods before enabling UI capture |

## 9. Observation gates, thesis and build-round consequences

| Obligation | E5 contribution | Status and original gate preserved |
|---|---|---|
| OBS-I1-002 | §5.5 supplies score/census/assignment/late handling contract; AC-E5-C7 | open, owner X4 execution/scheduling and X3 convergence; **C2 build round 3 (with E5 live scoring)**; still requires **simulation plus a live A/A canary on a team server: per-monitor halts, delays and counts (AC-I1-D1, AC-I1-D6)**; blocks REQ-IMP-115/117 |
| OBS-I1-003 | §4.4 exposure/refresh receipt and §6 handoff supply records; AC-E5-B5 | open, owner I2; **after first optimizer runs (C2)**; still requires **holdout_gap flags and development versus holdout estimates per S4 comparison; query counts per promotion**; blocks REQ-IMP-108/130 |
| Proposed OBS-E5-001 | §5 full live worker and supported exporter evidence | open, X4; C1 round 2 before live-scoring claim; real crash/burst/coverage/disclosure/cost/destination evidence, no retrospective replacement by design |
| Proposed OBS-E5-002 | §§3–4 dataset copy/erasure/holdout identity fixture plus actual custody boundary | open, X3 contract convergence; X4 execution; C1 round 2 and C2 round 3 for cross-scope forks before the respective claim |

No observation was satisfied. L7's accepted fixture/live/public layering and Q-50's funding gate remain. Merely implementing a trace-to-dataset UI does not promote capture, cross-scope forks, experiment control or canaries to a lower tier.

| Thesis | Verdict for this unit | Reason |
|---|---|---|
| T1 one ledger | supports | canonical identity survives every hop; P-eval/OTel are derived |
| T2 safety | supports | first-write encryption, current recipient authority, source freeze and hard refusals |
| T3 experimental factor | supports | immutable cases, target/scorer versions and full E2/I1 bindings |
| T4 hosted participants | supports | declared assurance and unavailable token fields remain explicit |
| T5 profiles/debt | supports | coverage, residuals, provenance and exact unsupported capability are visible |
| T6 verification runtime | supports | same outcome semantics with separate instrument/subject responsibility |
| T7 parts | supports | each part has a public standalone seam and no required kernel |
| T8 integration | supports | one evidence chain reaches curation, CI, experiments, governed promotion and exporter; public live demonstration remains required |
| T9 TS systems | weakens | type-level design is viable, but copy/epoch/queue/custody correctness has no new execution evidence |
| T10 small core | weakens | the entire governed loop is substantial; C0 stays E1's static score/case primitives, production workflow C1 and canary/optimizer/cross-scope fork C2 |

OL-007 is covered by suite/experiment integration; OL-030 by §3.2 and per-run cursors; OL-067 by §§3–6; OL-125 by §4.3 and recipient-aware scoring/export. These are design contributions to synthesis, not ratification.

## Question coverage

| # | Unit question / deliverable / acceptance | Answered in | Status |
|---|---|---|---|
| Q1 | Traces → curation/corrected outputs/labels → datasets → regression suites/CI | §§3–4/6–7 | answered at design layer; execution gates §9 |
| Q2 | Sampled live scoring without blocking runs | §5 | answered at design layer; live E1 requirement retained |
| D1 | Closed run → trace → dataset → experiment → promotion loop | §3.2, §§6–7 | answered; I1 alone decides promotion |
| A1 | Every hop keyed by ledger identity, no lossy joins | §3.2 edge table, §5.2, §6 interfaces, §7 mutation matrix | answered at engineered layer; qualified identity/copy runtime checks still open |
| R1 | All incoming findings and obligations dispositioned | §§8–9 and proposed CSV | answered; eleven finding rows/two obligations retained, none self-accepted as a unit |
| R2 | Full design depth, standalone use, resources/security/failure/layers/tier/theses | each of §§3–6, §9 | answered |

## What I did not examine

- No product implementation, dependency install, Docker, model/provider call, live queue/custody/CI/exporter run or training was executed. Disposition: proposed OBS-E5-001/002 and existing OBS-I1-002/003; X4 admission/execution and I2's original optimizer work.
- No release-tag equivalence or full Mastra vertical-slice audit was attempted; three exact files were targeted primitives only. Disposition: out of scope for this design; no shipped/latest/comparative product claim relies on them.
- No new semantic near-duplicate detector, private training-corpus audit or adaptive-statistics proof was read/run. Disposition: explicit contamination/freshness limitation in §4.4; X3/X4 must not present the query cap as a universal guarantee; I2 retains real optimizer readout.
- No new cryptographic primitive, KMS provider, legal jurisdiction analysis or backup erasure proof was undertaken. Disposition: retain L6's limits and existing custody obligations; proposed OBS-E5-002 covers dataset integration without replacing them.
- No verifiers trace round-trip or Agent Lightning adapter was designed/tested. Disposition: §6.3 deferred beyond C2 or out of current scope; future work belongs to unaccepted E4/I2 proposals, not a reopened accepted audit.
- No E4 bundle/signature format or I2/I3 optimization/profile lifecycle was specified. Disposition: their unaccepted units own these; this note supplies exact input/output contracts and restrictions.
- No existing observation required evidence was reduced to a local fixture, and no production throughput extrapolation was made from inherited sheets. Disposition: preserve original registers and §9 gates.

## Open questions

1. **X1/X3:** converge qualified selection/case/version/work/score identity, scoring-run class, public dataset/curation actions, dataset dependency-group scopes and governed control-stream kind ownership with the accepted ledger/identity/accounting contracts; gate UI capture and C2 cross-scope forks until resolved (§§3.2/4.3/5.2).
2. **X3/X4:** bind actual adapter atomicity/census coverage, exact bounded journal closure, queue/expiry/backfill sizing and canary settlement/order/missingness rules; execute original OBS-I1-002 and proposed E5 observations before supported performance/erasure claims (§§4.5/5/9).
3. **E4:** integrate exact dataset membership/assignment, current availability, source heads, score attempts, taint restrictions and recipient export receipts into bundles; refuse portable formats that lose the selected consumer's necessary semantics (§6).
4. **I2:** retain the original optimizer gap/query-count observation and define its admitted development consumer, fresh cohort review and exposure accounting; **I3** retains profile-rule evidence/promotion/removal policy, with no holdout-content bypass (§§4.4/6.3).
5. **O1/O5:** preserve finite retention, source-dependent erasure, external-copy residuals, query-budget limitations and exact tier gates in canonical wording. No new operator decision is needed to adopt these bounded defaults; future spend/publication remains separately authorized.

## Spec requirements emitted

- REQ-EVAL-400 — Every production-to-dataset edge binds the qualified store/tenant/run identity, exact source event selection/head and destination case/revision/version identity; names, wall-clock order and OTel IDs are never canonical join keys · fixture-verified · C1 · F3.
- REQ-EVAL-401 — Curation is a principal-reviewed selected-copy operation with immutable input/original-output/corrected-target/label/review provenance and append-only revision history · fixture-verified · C1 · F1/F3.
- REQ-EVAL-402 — Stable case identities use authoritative qualified source IDs or opaque IDs with protected keyed-content provenance, never a public plaintext digest of captured content · fixture-verified · C1 · F3/F4.
- REQ-EVAL-403 — Version sealing pins exact reviewed revisions, target policy, schema, population and split assignments, with bounded duplicate-safe parsing and an immutable structural manifest free of captured plaintext · fixture-verified · C1 · F1/F4.
- REQ-EVAL-404 — Every captured or derived dataset byte, including corrections, labels, judge text and retained exports, is encrypted from first write under governed scope keys with keyed digests and no bulk/temporary bypass · live-executed · C1 · F4.
- REQ-EVAL-405 — Copy reservations/provenance and visibility serialize with source freeze epochs, and source erasure/redaction follows all dataset, own-child, summary and export edges without permitting re-import resurrection · live-executed · C1 · F4.
- REQ-EVAL-406 — Dataset retention is finite and explicitly separate from source retention without escaping source-erasure obligations; per-copy residuals and partial-item backup limitations are reported · fixture-verified · C1 · F4.
- REQ-EVAL-407 — Erasure/expiry changes current version availability without rewriting immutable membership, and experiments cannot silently omit unavailable cases or substitute targets/versions · fixture-verified · C1 · F4/F8.
- REQ-EVAL-408 — Same-case repeats, corrections, forks and derivations share a lineage group with immutable split assignment; unresolved lineage or later cross-split merges block/compromise confirmatory holdout use · fixture-verified · C1 · F5.
- REQ-EVAL-409 — Holdout epochs meter atomic query reservations across aliases/derived versions and expose only aggregate verdict, estimate, interval and counts for registered comparisons, never per-case data to experimenters · fixture-verified · C1 · F5.
- REQ-EVAL-410 — Fresh holdout creation requires reviewed previously unexposed groups, recorded population/assignment/exposure lineage and retirement transitions, and query caps are never advertised as universal anti-overfit guarantees · live-executed · C2 · F5.
- REQ-EVAL-411 — Failure-class registration separates previously exposed development examples from fresh held-out groups and refuses insufficient fresh evidence rather than reclassifying observed cases · fixture-verified · C2 · F5/F8.
- REQ-EVAL-412 — Cross-scope runtime forks remain C2-gated and copy/re-encrypt the entire inherited content closure with old-to-new reference mapping, source-head provenance and current authority · live-executed · C2 · F3/F4.
- REQ-EVAL-413 — Live-scoring policies bind deterministic eligibility/selection, qualified sampling unit/seed commitment, scorer versions and cohort boundaries independently of telemetry sampling · fixture-verified · C1 · F2/F3.
- REQ-EVAL-414 — Live-scoring admission atomically records work/disposition and per-run cursor progress, reconciles bounded catalogue discovery coverage and never relies on a store-wide sequence or wall-clock watermark · fixture-verified · C1 · F2/F3/F6.
- REQ-EVAL-415 — Each live-scoring attempt is a separate top-level run caused by the subject terminal event with its own bounded budget and scope; no score appends to the closed subject · fixture-verified · C1 · F6.
- REQ-EVAL-416 — Queue entries/bytes, concurrency, original deadlines, retries, backfill and all scorer resources are finite, recorded and externally admitted where necessary, with no scoring wait on the subject hot path · live-executed · C1 · F2/F6.
- REQ-EVAL-417 — Canonical coverage retains population completeness, eligibility, selected/queued/dropped/refused/pending/expired/failed/unscored/scored counts and denominators by policy/arm/stratum without zero-filling missing scores · fixture-verified · C1 · F2/F6.
- REQ-EVAL-418 — Scorer result batches validate complete declared keys/scales, publish no partial numeric scores on failure, distinguish subject from instrument failures and keep late/re-score history with predeclared result selection · fixture-verified · C1 · F6/F8.
- REQ-EVAL-419 — Judge disclosure requires both current content-read authority and exact recipient-bound content.export with source-epoch checks before read/enqueue/every controlled handoff, while retained judge data inherits copy/erasure obligations · live-executed · C1 · F4/F6.
- REQ-EVAL-420 — Judge attempts reserve and reconcile exact T3 resource vectors using purpose judge, distinct original charge identities and reported/estimated/unknown values; ambiguity keeps holds and never mints a new budget or claims exactly-once external execution · fixture-verified · C1 · F6.
- REQ-EVAL-421 — Score export uses destination-capability log or pre-export inline-span-event routes, keeps canonical score identity across retries and reports late/unsupported/duplicate/residual outcomes without rewriting closed subjects or already exported spans · live-executed · C1 · F7.
- REQ-EVAL-422 — I1 live metric observations bind recorded assignment/arm and score/coverage identity under declared delay/missingness rules, with harm-only monitoring, unobservable pause and original calibration gates preserved · live-executed · C2 · F8.
- REQ-EVAL-423 — Regression suites pin exact dataset/revision/split/target/scorer/runner/resource/analysis identities and distinguish fixture, exploratory and confirmatory evidence with explicit incomplete/refused outcomes · fixture-verified · C1 · F3/F8.
- REQ-EVAL-424 — CI never stores captured regression payloads as plaintext or exposes holdout cases to experimenters, and cannot promote from a green fixture, K=1 or an incomplete/guarded fixed-horizon comparison · fixture-verified · C1 · F4/F5/F8.
- REQ-EVAL-425 — Promotion handoffs preserve E2/I1 registration, plan, current incumbent, replicated holdout, power, missingness, comparability, budget and identity gates and reference exact verdict/result/bundle evidence; I1 alone authorizes the channel change · fixture-verified · C2 · F3/F8.
- REQ-EVAL-426 — Post-settlement performance rollback uses a new registered replicated comparison on an admitted holdout or fresh production-derived population, while deterministic safety suspension remains a distinct fact-based path · fixture-verified · C2 · F8.
- REQ-EVAL-427 — Rollout consumers preserve all ancestor contamination restrictions and recipient grants; canary/eval-only/holdout descendants never become training-eligible by correction, retirement, copy or relabelling · fixture-verified · C2 · F4/F5/F8.
- REQ-EVAL-428 — Token-level rollout projections refuse unavailable endpoint token identities instead of retokenizing, retain exact source/scorer/usage identity and declare every unsupported field or format · fixture-verified · C2 · F3/F8.
- REQ-EVAL-429 — Each E5 part exposes an independently adoptable public contract and conformance evidence, with the same identity/authority/coverage semantics in a separate non-kernel consumer · public · C1/C2 · F3/F4/F6/F8.
- REQ-EVAL-430 — Dataset and live-scoring claims cannot advance beyond engineered status without their required fixture/live/public evidence, while original canary/optimizer observation gates and funding authorization remain unchanged · engineered · C1/C2 · F4/F5/F8.

## Proposed register entries

The following blocks are coordinator merge proposals. Inherited claim text, rationale history, evidence and other-unit landings are preserved. No unit acceptance or observation satisfaction is asserted by this worker.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-E5-001,mastra-ai/mastra:packages/core/src/storage/types.ts,Dataset item and version history types,mastra-ai,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f,inspected-code,Lines2572–2688 read; types only; no shipped/runtime assertion
SRC-E5-002,mastra-ai/mastra:packages/core/src/datasets/snapshot.ts,Dataset snapshot schema and integrity checks,mastra-ai,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f,inspected-code,Lines70–249 read; targeted parser read; no full product audit
SRC-E5-003,mastra-ai/mastra:packages/core/src/evals/hooks.ts,Eligibility and stable scoring sample hook,mastra-ai,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f,inspected-code,Lines1–125 read; no live execution or complete durable-work audit
SRC-E5-004,docs/research/E1_eval_primitives.md,Eval primitives and production-loop contract,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted anchors F1–F5 F12 section6.4 requirements,derivation,Current-program design input; external claims independently reread only where directly cited in E5
SRC-E5-005,docs/design/R2_ledger_design.md,Ledger identity content and projection boundary,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections3.3 3.5 4 6 8.1,derivation,Current-program contract; inherited performance remains historical and qualified
SRC-E5-006,docs/design/E2_experiment_engine.md,Experiment holdout outcome and evidence contract,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections5.1 5.2 5.7–5.10 6.1–6.7,derivation,Current-program contract; no new statistical execution or paper guarantee asserted
SRC-E5-007,docs/design/T1_otel_mapping.md,Score export timing and destination capabilities,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections3.6 5 and F12–F13,derivation,Historical backend observations retained; no current destination probe
SRC-E5-008,docs/design/E3_benchmark_interop.md,Scoring-run and rollout export contract,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections4.6 6 F19,derivation,Current-program contract; no new runtime/token projection verification
SRC-E5-009,docs/design/I1_promotion_pipeline.md,Holdout promotion and harm-only canary contracts,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections3.6 3.7 6,derivation,Original simulation/live observation gates remain open
SRC-E5-010,docs/design/L6_identity_auth.md,Qualified identity recipient export and copy/erase barrier,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections3 5.1 6,derivation,Engineering contract and bounded legal limits only; no new compliance claim
SRC-E5-011,docs/design/T3_accounting_budgets.md,Exact judge accounting holds and closure,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections3.2–3.5 4.2–4.5 5.1–5.4,derivation,No estimator/price measurement; no budget authorization
SRC-E5-012,docs/design/L7_test_strategy_ci.md,Fixture live public acceptance and execution admission,Heniochos current program,2026-10-26T23:52:58Z–2026-10-26T23:55:04Z,accepted sections4.3 6 7.1,derivation,Original gates retained; proposed tests unexecuted
SRC-E5-013,docs/planning/work/E5/progress.md,E5 source-read windows and process record,Heniochos current program,2026-10-26T23:55:04Z–2026-10-27T00:06:00Z,date-u stamped reads,derivation,Supplemental anchors R1 F25 S4 F16 R4 WB6 and inherited sheets; no new measurements
```

### findings.csv — new E5 findings

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-E5-001,E5,minor,Dataset versions require exact protected source and split bindings beyond a portable snapshot primitive,open,Proposed design contribution; F1; sections3–4; not execution evidence,X1; X3; O1,docs/design/E5_production_dataset_loop.md F1; sections3–4
FND-E5-002,E5,major,Live-scoring selection and durable work coverage must remain separate from complete population census and scoring outcomes,open,Proposed design contribution; F2; section5.3; not execution evidence,X1; X3; X4,docs/design/E5_production_dataset_loop.md F2; section5.3
FND-E5-003,E5,major,Every production-to-dataset-to-promotion hop needs qualified source event/head and immutable destination revision/version identity,open,Proposed design contribution; F3; section3.2; not execution evidence,X1; X3; O1,docs/design/E5_production_dataset_loop.md F3; section3.2
FND-E5-004,E5,major,Dataset copies must serialize provenance/publication with source freeze and preserve erasure availability without rewriting immutable version history,open,Proposed design contribution; F4; section4.3; not execution evidence,X1; X3; X4; O1,docs/design/E5_production_dataset_loop.md F4; section4.3
FND-E5-005,E5,major,Holdout refresh needs new unexposed lineage groups and non-resetting candidate-versus-incumbent family query accounting across aliases and revisions,open,Proposed design contribution; F5; section4.4; not execution evidence,I2; X2; X3; X4,docs/design/E5_production_dataset_loop.md F5; section4.4
FND-E5-006,E5,major,Sampled production scoring uses separate terminal-caused scoring runs with finite resource holds and no exactly-once external-execution claim,open,Proposed design contribution; F6; sections5.2–5.4; not execution evidence,X1; X3; X4,docs/design/E5_production_dataset_loop.md F6; sections5.2–5.4
FND-E5-007,E5,minor,Late score export depends on destination capability and declared scorer latency while canonical score identity survives retry and explicit export loss,open,Proposed design contribution; F7; section5.5; not execution evidence,X3; X4; E4,docs/design/E5_production_dataset_loop.md F7; section5.5
FND-E5-008,E5,major,Regression evidence fixed-horizon promotion and harm-only canary halts keep distinct eligibility contracts and inherited contamination restrictions,open,Proposed design contribution; F8; section6; not execution evidence,E4; I2; I3; X3; O1,docs/design/E5_production_dataset_loop.md F8; section6
```

### findings.csv — inherited claims unchanged

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-R1-013,R1,info,"Candidate event taxonomy: sixteen families owned by A3 parts, seven projections and a 23-field envelope, proposed as R2's starting point",accept,F25 (UNVERIFIED design proposal); E5 contribution: E5 sections3.2–3.3/4.2/5.2/6.4 bind measurement and curation to accepted ledger/projection contracts; other named design units accepted; original taxonomy proposal remains historical. Original evidence qualifications retained; design is not new execution.,R2; T1; E5; E5 design at docs/design/E5_production_dataset_loop.md section8 (resolved E5 contribution); remaining convergence X1; X3; O1,docs/research/R1_ledger_prior_art.md; docs/design/E5_production_dataset_loop.md section8
FND-R2-008,R2,minor,Encryption with keyed digests and the per-event hash chain add about 0.1 ms per commit group (under 0.1 % of model latency per step) but encryption costs 35 % of bulk-import throughput on SQLite,open,F8; E5 contribution: E5 section4.5 retains benchmark qualifications and mandatory first-write encryption for bulk copies; Q-48 answers original operator question; X3 remains. Original evidence qualifications retained; design is not new execution.,operator (proposed §Q on default encryption); E5 (bulk import); X3; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged),docs/design/R2_artifacts/spike-ledger-store-bench.md; docs/design/E5_production_dataset_loop.md section8
FND-R2-010,R2,info,"Reads are micro- to milliseconds (replay of a 2,412-event run 14.6 ms SQLite / 20.5 ms Postgres; tail 78 / 285 us; content read 39 / 217 us) and a projection rebuild over 24,000 events takes 150-173 ms",open,F10; L7 plan contribution: Measure replay/tail/content/projection separately at required scale; keep individual read samples. Family corpus: FX-STORE in L7 §4.3 FX-STORE; §7.1. Original evidence qualifications retained. Actual build/live evidence not supplied; E5 contribution: E5 sections4.5/5.2 require bounded read/rebuild and qualified per-run cursors; no production SLA inferred; existing scale/execution gates remain. Original evidence qualifications retained; design is not new execution.,L7; T1; E5; L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-STORE; §7.1; remaining execution/convergence: X3; X4; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged),docs/design/R2_artifacts/spike-ledger-store-bench.md; docs/design/L7_test_strategy_ci.md §4.3 FX-STORE; §7.1; docs/design/L7_artifacts/routing-findings.csv; docs/design/E5_production_dataset_loop.md section8
FND-R2-013,R2,major,"Crypto-erasure is compatible with an append-only, hash-chained ledger only if captured content never enters the chained record, is encrypted from its first write under a per-scope key and is referenced by a keyed digest (NIST SP 800-88r2 §3.2.2 pre-condition); measured on SQLite and Postgres: all content reads erased, chain and metadata projections intact",open,"S4 part (keystore) resolved by S4 §5.2-§5.4: KEK hierarchy, secure_delete and truncating checkpoints, KEK ratchet on every erasure, recorded backup profiles with escrowPending (REQ-SEC-429 to REQ-SEC-433); L6 and E5 parts remain; L6 contribution: First-write encryption and chain-compatible deletion retained; finite defaults and EU-scoped limits supplied; no universal erasure sufficiency claim (§§6.1–6.5; F8–F11). Original evidence qualifications retained; design is not execution.; E5 contribution: E5 section4.3 adds source-dependent dataset/group/derived/export copy governance with freeze barrier and truthful granular backup/external residuals; existing X1/X3/X4/O1 gates remain. Original evidence qualifications retained; design is not new execution.",L6 (legal sufficiency; retention defaults); S4 part landed at S4 §5 (keystore); E5 (dataset scopes); T1 (export); L6 design at docs/design/L6_identity_auth.md §§6.1–6.5; F8–F11; remaining: X1/X3 schema and granular erasure; X4 deployment evidence; O1 synthesis; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged),docs/design/S4_credentials_egress.md#f16; docs/design/L6_identity_auth.md §§6.1–6.5; F8–F11; docs/design/E5_production_dataset_loop.md section8
FND-R2-017,R2,minor,The ledger orders only within a run; cross-run consumers keep per-run cursors because a store-wide sequence skips events under concurrent commits; Postgres NOTIFY delivers only on commit and fits durable before visible,accept,"U4 part resolved by U4 §5.3, §5.6 and F11: cross-run streams keep per-run cursors; NOTIFY wake-up plus per-run cursor read measured, every event once and in order under four concurrent writers; E5 contribution: E5 sections3.2/5.2/5.3 preserve qualified per-run cursor/disposition transactions and catalogue completeness; accepted T1/U4 portions stand; no global order claim. Original evidence qualifications retained; design is not new execution.","U4 part landed at U4 §5.3, §5.6; T1; E5; E5 design at docs/design/E5_production_dataset_loop.md section8 (resolved E5 contribution); remaining convergence X1; X3; O1",docs/design/R2_ledger_design.md; docs/design/U4_artifacts/spike-live-delivery.md; docs/design/E5_production_dataset_loop.md section8
FND-E2-006,E2,major,"Adaptive reuse of a holdout overfits it; experiments read holdout splits only through a metered gate that returns verdicts, never per-case data (Thresholdout, SparseValidate, the Ladder)",open,F9 (papers); E5 contribution: E5 section4.4 defines fresh lineage groups retirement and non-resetting query count; exact aggregate output is verdict estimate interval and counts; X2 scenario remains; no universal guarantee from20. Original evidence qualifications retained; design is not new execution.,E2 §5.10; REQ-EVAL-231; E5 holdout refresh; X2 scenario S-k; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged),docs/design/E2_experiment_engine.md#F9; docs/design/E5_production_dataset_loop.md section8
FND-T1-012,T1,minor,"Phoenix 20.22.0 has no OTLP logs endpoint (405), so gen_ai.evaluation.result as a log event is lost there while the same result as a span event arrives; score export needs both paths by destination capability",accept,"E3 part resolved by E3 §4.6: scores live in scoring runs; the span-event path is used only for scorers declaring inline latency within T1's settle window, others use the log path when the scoring run commits (measured verifier settle median 8 s, max 38 s); E5 contribution: E5 section5.5 completes log/span-event/unsupported capability routes and canonical score identity; accepted T1/E3 portions stand; runtime destination observations remain separate. Original evidence qualifications retained; design is not new execution.",REQ-OBS-114; E5 (live scoring); E3 part landed at E3 §4.6; E5 design at docs/design/E5_production_dataset_loop.md section8 (resolved E5 contribution); remaining convergence X1; X3; O1,docs/design/E3_benchmark_interop.md#§4.6; docs/design/E5_production_dataset_loop.md section8
FND-I1-004,I1,major,"Canary and rollout monitors use two-stream always-valid tests in the harm direction only, so a halt is a controlled WORSE detection valid at any stopping time and never a promotion; promotion verdicts stay fixed-horizon",open,"F4 (Johari, Pekelis and Walsh, arXiv 1512.04922v3; E2 F10); L7 plan contribution: Two-stream harm monitors output WORSE halt only; fixed-horizon promotion never inferred from optional stop. Family corpus: FX-STATS in L7 §4.3 FX-STATS; §6.3 B6. Original evidence qualifications retained. Actual build/live evidence not supplied; E5 contribution: E5 section5.5 supplies score coverage assignment and delay contract without promotion; original simulation/live calibration gates remain with X3/X4. Original evidence qualifications retained; design is not new execution.",L7 (OBS-I1-002 calibration); E5 (live scoring for canary metrics); L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-STATS; §6.3 B6; remaining execution/convergence: X3; X4; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged),docs/design/I1_promotion_pipeline.md#f4; docs/design/L7_test_strategy_ci.md §4.3 FX-STATS; §6.3 B6; docs/design/L7_artifacts/routing-findings.csv; docs/design/E5_production_dataset_loop.md section8
FND-E3-003,E3,major,"Scores live in a scoring run caused by the subject run's terminal event, one per scoring attempt; a trial owns one subject run and zero or more scoring runs",open,§4.6; F19; R2 REQ-RUN-214; R4 §5.2; E5 contribution: E5 section5.2 applies separate top-level scoring run per attempt caused by subject terminal; X1 run-class and correlation convergence remains. Original evidence qualifications retained; design is not new execution.,X1 (run class and A3 REQ-ARCH-108 wording); E5 (live scoring); REQ-EVAL-306; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged),docs/design/E3_benchmark_interop.md#§4.6; docs/design/E5_production_dataset_loop.md section8
FND-E3-004,E3,minor,"Verifier-scored trials settle a median 8 s (shared, network-installing) or 1.7 s (separate) after the subject run ends, maximum 38 s; the OTel span-event path should apply only to scorers declaring inline latency",accept,F19 (82 scored trials); E5 contribution: E5 section5.5 uses inline-only bounded pre-export settle and explicit late-route loss; inherited82-trial timing evidence not rerun; REQ-EVAL-307 preserved. Original evidence qualifications retained; design is not new execution.,E5; REQ-EVAL-307; E5 design at docs/design/E5_production_dataset_loop.md section8 (resolved E5 contribution); remaining convergence X1; X3; O1,docs/design/E3_artifacts/spike-harbor-trials.md#6.7; docs/design/E5_production_dataset_loop.md section8
FND-E3-010,E3,minor,"RL-rollout export: heniochos/rollout@1 with ATIF v1.8, Harbor RolloutDetail and OpenEnv TrainingTrace as projections; token-level projections refused for hosted APIs; canary, eval-only and holdout cases never training-eligible",open,"F5, F6, F20; E5 contribution: E5 section6.3 chooses C2 rollout consumers and hard token/contamination/export refusals; verifiers deferred beyond C2 and Agent Lightning out of C2; E4 bundle responsibility remains. Original evidence qualifications retained; design is not new execution.","E5 (consumers); E4 (bundle exports); REQ-EVAL-318, REQ-EVAL-319, REQ-EVAL-320; E5 design at docs/design/E5_production_dataset_loop.md section8 (E5 contribution; other owners unchanged)",docs/design/E3_benchmark_interop.md#§6; docs/design/E5_production_dataset_loop.md section8
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-I1-002,"What false-halt rate do the canary's always-valid harm monitors show under an A/A canary on production-like traffic, what detection delay at a declared harm, and does a 20-run minimum keep binary-metric monitors at their level?",X4 (execution and scheduling); X3 (contract convergence),C2 build round 3 (with E5 live scoring),"Simulation plus a live A/A canary on a team server: per-monitor halts, delays and counts (AC-I1-D1, AC-I1-D6)",REQ-IMP-115; REQ-IMP-117,"L7; E5; L7 verification design §4.3 FX-STATS; §6.3 B6 (FX-STATS); execution/convergence X3; X4; original evidence remains outstanding; Coordinator closure routing 2026-10-26T21:15:19Z: verification design accepted; prior owner L7 retained as history, with remaining roles in owner column. No required evidence or original readout gate changed; no observation satisfied.; E5 design sections4.4/5.5/9 supplies identity coverage and refresh contracts; original required evidence and earliest readout unchanged; no observation satisfied",open
OBS-I1-003,"How large is the development-to-holdout gap for candidates that real optimizers send to the holdout, and how many holdout queries does one promotion consume?",I2,After the first optimizer runs (C2),holdout_gap flags and development versus holdout estimates per S4 comparison; query counts per promotion,REQ-IMP-108; REQ-IMP-130,I2; E5; E5 design sections4.4/5.5/9 supplies identity coverage and refresh contracts; original required evidence and earliest readout unchanged; no observation satisfied,open
OBS-E5-001,Does the admitted live-scoring worker preserve exact coverage and bounded hot-path independence under crash burst load revocation late scoring and supported destination export?,X4 (execution and scheduling); X3 (contract convergence),C1 build round2 before a live-scoring support claim,AC-E5-C2–C6 on actual scoped SQLite/Postgres and supported destinations; raw per-subject/attempt coverage; bounded queue/RSS and N>=5 timing repetitions with warmups separate; recipient-handoff revocation; exact known/unknown/held cost and canonical re-export readback,REQ-EVAL-414; REQ-EVAL-416; REQ-EVAL-419; REQ-EVAL-421,X3; X4; docs/design/E5_production_dataset_loop.md sections5 and9,open
OBS-E5-002,Do selected dataset copies and derived scopes stay encrypted and indexed across erase/publish races while immutable version availability and holdout exposure remain truthful?,X3 (identity scope and atomicity convergence); X4 (execution),C1 build round2 for datasets; C2 build round3 before cross-scope fork support,AC-E5-A2–A3 and B2–B4 with actual store/custody crash interleavings; source-freeze/copy-reservation/publish race; controlled key-holder stop and separate-keystore zeroization; backup/external residual evidence; per-item limitation; version and query-alias negative cases; full inherited blob closure for cross-scope forks; timings N>=5 when claimed,REQ-EVAL-404; REQ-EVAL-405; REQ-EVAL-407; REQ-EVAL-408; REQ-EVAL-409; REQ-EVAL-412,X1; X3; X4; docs/design/E5_production_dataset_loop.md sections3–4 and9; does not replace existing custody or canary optimizer obligations,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
E5,elapsed_minutes,21.52,,actual,date-u first heartbeat to register finalization; source reading and design; no spike,2026-10-27T00:14:29Z
E5,paid_calls_usd,0,USD,actual,No paid API calls hosted execution installation Docker or purchases; STOP-PAID retained,2026-10-27T00:14:29Z
E5,inference_usd,,USD,not-measured,Native worker session inference billing unavailable; unknown not zero,2026-10-27T00:14:29Z
```
