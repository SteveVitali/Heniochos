# I3 — Harness profiles and assumption-debt lifecycle

**Stream:** I · **Kind:** design  
**Researched:** 2026-11-01 (recovery of the unaccepted 2026-10-27 draft)  
**Author:** fresh native worker, GPT-6 Astra / xhigh  
**Ledger rows covered:** I3  
**Allocated REQ range:** REQ-IMP-300 … REQ-IMP-399  
**Pins:** accepted program contracts at the anchors in §2; no new external repository, package or standard pin. Source reads are logged in `docs/planning/work/I3/progress.md`.  
**Confidence overall:** medium — concrete contract derivation; no implemented resolver, executed fixture, live rule-removal result or validated default interval is claimed.  
**Status:** proposed design, awaiting independent review and coordinator acceptance.

## 1. Decision and boundary

A profile is immutable configuration plus identified rendering components. Its empirical rules have append-only assumption-debt records. Capability facts, static configuration and behavioral hypotheses have different evidence and admission rules. The debt service can flag, quarantine and propose a recheck; it cannot edit an executing plan, widen authority or remove a rule from a channel. Removal uses E2's public experiment contract and I1's `removal` decision pipeline.

This note owns three standalone seams: exact profile resolution/admission, debt lifecycle, and removal-plan authoring/evidence handoff. K4 already defines the model protocol and closed rule kinds; K7 compiles overlays and component instances; E2 executes/analyzes experiments; I1 alone governs channel actions. Current trust, content custody, funding and revocation remain their existing parts. No new scheduler, statistical engine, model client or product implementation is introduced.

The contract refines, rather than rewrites, K4's accepted defaults: 90 days remains the default scheduled recheck, `due` may warn in ordinary runs under an explicitly bounded grace policy, and experiments reject other due rules. Hard evidence/applicability expiry is distinguished from that review reminder. K4 originally made `removalTest` optional; this proposal makes a finite removal plan mandatory for empirical heuristics, while retaining a governed replacement path for protocol/static rules. K4 AC-K4-11 remains unchanged: lifecycle-only status updates change neither profile nor plan digest. Explicit convergence issues remain: exact matching tightens K4's provider/family/empty-default illustrations, the supported `removal-test` purpose needs an explicit confirmatory eligibility discriminator and target-rule binding, and heterogeneous metric units need a canonical per-metric margin mapping (§5.2). Frozen source notes remain unchanged.

## 2. Findings and derivations

### F1 — Profile identity must include the actual admitted execution domain

**Claim:** A reproducible profile requires exact admitted model/route/dialect, effective defaults, capability evidence and rule/component identities; a name match alone cannot identify its execution domain.  
**Status:** VERIFIED as derivation; implementation unverified.  
**Evidence class:** derivation  
**Evidence:** `docs/design/K4_model_plane.md` §§3.7/4 distinguishes capability facts from choices and binds compiled rules; `docs/design/K7_composition_definitions.md` §§4.3/5.5 hashes defaults and ordered overlays; `docs/design/E4_bundles_integrity.md` §3.2 requires requested and returned model, actual route and supply closure. If two routes/default sets share a selector but differ in any of these inputs, the same name permits distinct treatments, so identity must bind the differing inputs.  
**Retrieved:** internal recovery read window 2026-11-01T20:43:52Z–2026-11-01T20:48:39Z; historical predecessor windows remain in progress.md and are not reused as fresh reads.  
**Counter-evidence:** A provider may not expose immutable weights. Exact declared route/config identity is then achievable, while immutable-weight reproduction is not; report that limitation and refuse a requirement that needs the unavailable guarantee.  
**Implication for the spec:** resolve an explicitly admitted tuple or a separately named conservative profile; no substring or unknown-route inheritance.  
**Outline delta:** EXTENDS OL-034.

### F2 — A review deadline, evidence expiry and authority revocation have different effects

**Claim:** Recheck status can change independently of behavior, but stale or revoked eligibility cannot be hidden by an immutable historical binding.  
**Status:** VERIFIED as contract derivation; proposed timing defaults uncalibrated.  
**Evidence class:** derivation  
**Evidence:** K4 §4.6 and AC-K4-11 exclude status-only changes from profile digest; `docs/design/I1_promotion_pipeline.md` §§4.5/6.5 preserves running versions and rejects automatic reversion at `reviewBy`; `docs/design/K5_instructions_skills_memory.md` F8/§§5.3–5.4 distinguishes bound snapshots from current eligibility. Thus mutable eligibility must be checked separately from the fixed behavioral identity.  
**Retrieved:** internal recovery read window 2026-11-01T20:43:52Z–2026-11-01T20:48:39Z; historical predecessor windows remain in progress.md and are not reused as fresh reads.  
**Counter-evidence:** Indefinite warnings would make expiry meaningless; unconditional removal at expiry would be an unevaluated behavior change. §4 admits neither.  
**Implication for the spec:** bounded due policy, explicit hard expiry/quarantine and current checks without silent successor selection.  
**Outline delta:** EXTENDS OL-034; resolves debt lifecycle questions.

### F3 — A removal result tests one declared treatment and cannot discharge a protocol invariant

**Claim:** Empirical rule removal needs a finite, paired, fixed-horizon E2 comparison with matched identities, positive non-inferiority evidence and I1 authority, while protocol and operator floors remain enforced independently.  
**Status:** VERIFIED as derivation; removal efficacy unverified.  
**Evidence class:** derivation  
**Evidence:** `docs/design/E2_experiment_engine.md` §§3.3–3.5/4.2–4.5/5.1–5.11 specifies public plans, case clustering, missingness, due-rule exception and budgets; I1 §§3.5–3.7/6.5 supplies the removal conjunction. `docs/design/S5r1_routing_repair.md` F2/FND-S5r1-002 limits ordinary Wilson intervals; this note adopts that accepted qualification without claiming to re-audit its paper. Removing a prompt reminder cannot prove that an authority check, provider continuation field or sandbox became unnecessary.  
**Retrieved:** internal recovery read window 2026-11-01T20:43:52Z–2026-11-01T20:48:39Z; historical predecessor windows remain in progress.md and are not reused as fresh reads.  
**Counter-evidence:** A statistically inconclusive comparison may still reveal a deterministic defect or justify a principal edit; it cannot become evidence-backed retirement. The explicit principal-edit lane retains that label.  
**Implication for the spec:** every heuristic names an executable plan template; unknown identities, power and case-aware interval admission block execution.  
**Outline delta:** EXTENDS OL-034; retains OBS-K4-008.

### F4 — Swapping channels and restoring a prior version require current admissibility

**Claim:** Stage-before-switch preserves service on startup failure only while the prior exact version remains currently admissible, and a traffic change requires current authority before exposure.  
**Status:** VERIFIED as derivation; no swap executed.  
**Evidence class:** derivation  
**Evidence:** K7 §3.6/F6 supplies run-bound blue/green semantics; I1 §§4.4–4.6/6.2–6.5 supplies loader checks, channel actions and rollback; `docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md` explicitly requires authority before initial canary exposure and each forward traffic change, with separate statistical rollback evidence and decision. P2 F26 is an inherited historical motivation, not newly audited behavior here.  
**Retrieved:** internal recovery read window 2026-11-01T20:43:52Z–2026-11-01T20:48:39Z; historical predecessor windows remain in progress.md and are not reused as fresh reads.  
**Counter-evidence:** Retaining the prior version cannot restore revoked authority, undo an external effect or guarantee cross-runtime replay.  
**Implication for the spec:** stage exact closure, revalidate at the channel transaction, fail closed without an admissible recovery target.  
**Outline delta:** EXTENDS OL-034 and preserves REQ-POS-219's intended availability guarantee under current security constraints.

### F5 — The debt record must preserve exposure, cost and unavailable evidence

**Claim:** Renaming a rule, profile, proposal or experiment cannot reset cumulative holdout exposure, paid attempts or unresolved accounting holds.  
**Status:** VERIFIED as derivation; enforcement not executed.  
**Evidence class:** derivation  
**Evidence:** `docs/design/E5_production_dataset_loop.md` §§4.4/6 carries lineage, epoch/query accounting and taints; `docs/design/I2_optimizers_learning.md` §§5.2–5.5 separates deployment and search cost; `docs/design/T3_accounting_budgets.md` §§3.2–3.4/4.2–4.5/5.1–5.4/7 conserves funding and unknown holds; E4 §§3.4/4.3 protects holdout rows and discloses inaccessible analysis. These obligations follow underlying groups and charges, not display names.  
**Retrieved:** internal recovery read window 2026-11-01T20:43:52Z–2026-11-01T20:48:39Z; historical predecessor windows remain in progress.md and are not reused as fresh reads.  
**Counter-evidence:** A valid task score can survive missing cost evidence, but an exact cost claim or matched hard-budget admission cannot be fabricated from it.  
**Implication for the spec:** debt evidence links original charges, study/lineage and gate receipts; failures and expiry remain auditable.  
**Outline delta:** EXTENDS OL-034 and the end-to-end record.

## 3. Part I3-A — exact profile resolver and admission

### 3.1 Responsibility, alternatives and independent adoption

The resolver produces immutable, explained configuration; it does not perform model calls, fetch evidence, authorize tools or write channels. A hand-written loop supplies an already admitted model tuple, profile documents, capability snapshot and current eligibility port; it receives resolved values/components and a binding receipt. It may adopt this without the kernel, composer or UI, record the receipt in its own ledger, and use the same refusal/conformance surface.

| Alternative | Source / derivation | Decision |
|---|---|---|
| Provider/name registry with implicit fallback | Accepted P5 F15 and K4 §4.2 | Retain authoring convenience, but expand only into a finite admitted exact membership manifest. No claim of a new market audit. |
| Selector substring/glob applied directly at runtime | K4 F16; K7 §5.5 general selector vocabulary | Refuse for profile admission: a human selector is not model identity. |
| Only overlays, or only opaque request hooks | K4 §§4.2–4.5 | Both: data compiles to overlays and identified component bindings; the full closure enters the plan. |
| Profile name as the experimental factor | E2 §3.3; E4 §3.2 | Resolve names to exact digests before expansion; no `auto` in an executable removal plan. |

```ts
// Proposed public data contracts, not implementation; X1 owns canonical wire vocabulary.
interface ProfileDomain {
  provider: string; requestedModel: string; immutableSnapshot: string | { unavailable: true };
  endpoint: EndpointId; route: Digest; upstream: string | { unavailable: true };
  dialect: { id: string; revision: string }; adapter: Digest;
  capabilityEvidence: Digest; effectiveDefaults: Digest; requestConfig: Digest;
  modelAdmission: EvidenceRef; identityAssurance: 'immutable-snapshot' | 'declared-route';
}
interface ProfileBinding {
  profile: { id: string; version: string; behaviorDigest: Digest };
  domain: ProfileDomain; compiledOverlay: Digest; componentClosure: Digest;
  applied: { ruleId: string; ruleContent: Digest; debtRevision: Digest }[];
  evidenceManifest: Digest; resolutionPolicy: Digest; eligibilityReceipt: EvidenceRef;
}
interface Profiles {
  resolve(input: ExactProfileRequest, docs: BoundedProfileSet,
          facts: CapabilitySnapshot, current: CurrentEligibility): ProfileBinding | Refusal;
  explain(binding: ProfileBinding): BoundedProvenanceReport;
  checkUse(binding: ProfileBinding, current: CurrentEligibility): UseReceipt | Refusal;
}
```

`effectiveDefaults` includes sampling, reasoning effort/budget, output cap, cache controls, tool-schema rendering and adapter-injected behavior after every default is materialized. Unknown values remain unknown, never copied from a similarly named provider. Capability entries carry source/evidence class, domain, observed/declared date, limits and uncertainty; a static value is configuration, not a measured capability fact. Unavailable immutable weights permit only explicitly declared-route support and drift checks; they never satisfy an immutable-snapshot reproduction requirement.

Provider/family inheritance remains a deterministic authoring order (provider → admitted family → exact model → explicit profile), but each layer must contain this exact tuple in its versioned membership manifest. A newly returned model/route/dialect, changed default or capability manifest requires a new admission/binding, marks affected debt due, and stops the old cell as drift. No suffix, alias or undocumented default silently matches. The resolution implementation/configuration is identified in the compiler/component closure; a changed matching algorithm cannot silently reuse an old resolution identity. No exact membership yields `unsupported_profile_domain`, unless the caller explicitly selected a named conservative profile whose exact domain, disabled heuristics and limits are admitted. That fallback is a new visible binding, not the old “empty profile” pretending coverage. It cannot make an unsupported provider protocol valid.

### 3.2 Identity, events and transitions

Separate immutable `behaviorDigest` (effective values, ordered rule content, component closure and domain) from append-only `debtRevision` and evidence manifests. In `ProfileBinding`, each applied `debtRevision`, `evidenceManifest` and `eligibilityReceipt` is audit/admission metadata excluded from the behavior/plan digest; the run receipt records their exact admission-time values. This exclusion never covers domain, capability binding, rule content, defaults or executable/component versions, which remain digest-bearing. Status-only changes do not alter the behavior/plan digest, preserving K4 AC-K4-11. Each run records the debt/evidence snapshot used for admission plus the immutable profile/plan. A new hypothesis/evidence revision can change the receipt without changing behavior; a rule value/component/default/domain change always creates a new behavior and plan digest. A debt store cannot rewrite the old snapshot. Canonical behavioral hashing uses an explicit schema-owned projection, not the entire document including embedded mutable debt fields. Protected low-entropy content uses the existing scope-keyed commitments/opaque references; a public raw content hash must not become an equality oracle.

Proposed control-stream events: `profiles.resolved`, `profiles.refused`, `profiles.use.checked`, `profiles.drift.detected`. They reference domain/binding/plan, rule IDs, exact evidence snapshots, policy generation, operation identity and bounded refusal codes; sensitive content lives behind encrypted refs. Existing `model.call.requested` retains the profile digest and applied rule IDs. These are owned control events, not late appends to terminal subject runs; X1 converges names and canonical stream identity.

```mermaid
stateDiagram-v2
  [*] --> Requested
  Requested --> Refused: unknown tuple conflict missing closure or due policy
  Requested --> Bound: exact tuple current admission and finite closure
  Bound --> InUse: run records binding
  InUse --> InUse: same binding current eligibility passes
  InUse --> Held: drift revocation or required current predicate fails
  Held --> InUse: same binding becomes eligible under current checks
  Held --> Ended: cannot safely continue
  InUse --> Ended: normal completion
```

The same-binding recovery arrow never authorizes fetching a successor or restoring a revoked grant. Changed behavior/domain requires a new run and plan. Resume reopens the recorded binding under current eligibility; it does not resolve the channel again.

### 3.3 Operational contract and acceptance

| Concern | Contract |
|---|---|
| Producers / consumers | Authors and loaders produce exact profile docs; resolver produces bindings; loops, K7/E2, model request attribution, E4 and audit readers consume them. Parent and child models resolve independently. |
| Failure / recovery | Unknown tuple, conflicting paths, missing debt, unsupported required capability, unresolved component, drift or unavailable current policy return typed refusals. Cache entries are keyed by all immutable inputs and current eligibility generation; no stale positive cache after revocation. Same operation+inputs is idempotent; changed inputs conflict. |
| Authority / security | Profiles grant nothing. Refuse authority/sandbox/egress/budget/tool-set widening, strategy replacement and removal of protocol invariants; model-facing tool exclusions are not access control. Evidence refs are inert. Current package trust/release-age admission and Q-41 fail-closed isolation remain mandatory. Captured prompts/evidence use Q-48 first-write encryption, separate keystore, destruction/zeroization and explicit plaintext export. |
| Resources | Proposed bounds: ≤128 rules/profile, ≤8 inheritance levels, ≤512 admitted exact tuples per supplied manifest, ≤1 MiB structural input, bounded provenance refs and no network in resolution. Overflow refuses; no partial profile. Large shared catalogues need preselected paginated manifests, not unbounded enumeration. X4 calibrates these defaults. |
| Engineered | Deterministic exact domain/merge/default resolution and standalone public seams are specified here. |
| Fixture-verified | Later independent fixtures mutate alias, route, dialect, defaults, evidence generation, rule/component digest and parent/child model; every mutation changes identity or refuses. Due-status-only mutation preserves behavior digest while recording a new eligibility receipt. Not run. |
| Live-executed / public | X4 later binds real requests, detects actual returned-route drift and demonstrates a foreign loop resolving profiles only through public ports; public support declares tested domains and unknown snapshots. Not run or claimed. |

Tier C1, build round 2; C0 needs only existing model/protocol/default identity, not the full registry. T1/T3/T5/T7 supported by design; T10 weakened if the complete profile catalogue is put into C0. No thesis value claim follows from specification alone.

## 4. Part I3-B — assumption-debt registry

### 4.1 Record, alternatives and standalone seam

Every model-conditioned rule has a stable rule ID and content digest plus a record, including static mappings whose empirical debt is inapplicable. This extends K4's minimum record without treating a static setting as a measurement. The registry can be used over an adopter's own immutable documents/events; it requires no model client, deployment system or experiment engine to list due items and author proposals.

```ts
interface AssumptionDebtRecord {
  schema: 'heniochos/assumption-debt@1'; id: DebtId; revision: Digest; previous?: Digest;
  rule: { id: string; contentDigest: Digest; profileBehavior: Digest };
  class: 'empirical-heuristic' | 'protocol-mapping' | 'static-policy';
  hypothesis: { statement: ContentRef; outcome: MetricRef; domain: Digest } | { notEmpirical: true; reason: EvidenceRef };
  provenance: { origin: EvidenceRef[]; limitations: ContentRef; author: PrincipalRef; recordedAt: Instant };
  affected: { sources: SourceRef[]; tiers: ('stable'|'context'|'history'|'volatile')[]; buildTier: 'C0'|'C1'|'C2'|'C3'|'C4' };
  owner: PrincipalRef; validity: { startsAt: Instant; lastRevalidatedAt: Instant; reviewDueAt: Instant; expiresAt: Instant;
    evidenceValidityManifest: Digest; recheckTriggers: ChangeKind[];
    recheckDays: number; graceDays: number; policy: Digest };
  applicability: { exactDomains: Digest; predicates: PredicateRef[]; assumptions: ContentRef };
  implementation: { sourceLocation: string; component: Digest; configPaths: string[]; effectTest: EvidenceRef };
  interactions: { dependsOn: RuleRef[]; overlaps: RuleRef[]; conflictSet: Digest; review: EvidenceRef };
  removal: RemovalPlanRef | { notEmpirical: true; replacementProtocol: EvidenceRef };
  lineage: { study: StudyRef; predecessorRules: RuleRef[]; exposure: EvidenceRef; charges: EvidenceRef };
}
interface DebtRegistry {
  append(candidate: AssumptionDebtRecord, expectedHead: Digest, by: CurrentPrincipal): Receipt | Refusal;
  assess(ref: DebtId, at: Instant, changes: ChangeManifest): DebtAssessment;
  due(query: BoundedDueQuery): Page<DebtAssessment>;
  recordOutcome(ref: DebtId, outcome: EvidenceHandoff, expectedHead: Digest): Receipt | Refusal;
}
```

Alternatives: comments-only provenance (accepted P5 F15) cannot supply a stable join; destructive editing loses before/after evidence; a timer that deletes rules contradicts I1 §6.5; unrestricted model-written renewal lets the proposer erase its own counter-evidence. Choose immutable record revisions and event-folded lifecycle, current principal ownership and exact evidence references. A renewal may record new admissible evidence without a removal trial (K4 §4.6), but must explain why it covers the unchanged hypothesis/domain, limitations and new finite validity. Merely changing the timestamp is refused.

`protocol-mapping` includes provider-required continuation/schema semantics; the requirement itself lives in the model protocol, and its profile mapping cannot disable it. `static-policy` records explicit intent/owner rather than invented observed behavior. Both have applicability/review records and a replacement protocol, not a “try removing safety” experiment. An empirical heuristic must have a testable hypothesis and finite removal plan at acceptance; K4's optional removal-test field becomes mandatory for that class. A rule mixing invariant and heuristic must be split before ablation.

### 4.2 Due, expiry, revalidation and immutable running identity

Default scheduled recheck is **90 calendar days** after the most recent admissible revalidation. Shorter source/evidence/model-validity deadlines win. Reusing an inherited source or evidence item cannot extend that item's hard expiry by rewriting the record date. A legitimate renewal may replace it with fresh independently admissible evidence, record supersession/provenance and establish a new finite validity for the unchanged rule; current model/trust/content restrictions still apply. Trigger events include model snapshot/returned identity, route/upstream/dialect, adapter rendering/default/capability change, dependency rule change, contradictory incident, source revocation/erasure, evidence expiry and owner loss. All relevant changes, not only adapter-major changes, are considered.

`reviewDueAt = min(lastRevalidatedAt + recheckDays, applicable review deadlines, promotion.reviewBy)`. `expiresAt` is explicitly required and is no later than the earliest hard evidence/applicability/admission expiry or `reviewDueAt + graceDays`. Proposed ordinary-run grace is **at most 30 days**, default **0** unless a principal has predeclared a bounded same-behavior continuation policy. This tightens the otherwise unbounded K4 warning default and is routed for X3/X4/O1 convergence. No experiment receives this grace except the named target rule's admitted removal test. Neither the 90 nor 30 day value is empirical proof.

| Condition | New ordinary run | Experiment | Already bound run / resume |
|---|---|---|---|
| Active and currently eligible | Admit exact binding | Admit with normal E2 gates | Preserve binding; current checks still apply |
| Scheduled review due, within explicit grace, no hard predicate expired | Warn visibly with due reason, owner and expiry; record receipt | Refuse unless this one due rule is the registered removal target | Preserve behavior; append notice, never substitute successor |
| Hard expiry, grace ended, contradictory eligibility or owner missing | Quarantine from new admission; safe fallback only as separately admitted new plan | Hold unless a specifically authorized controlled revalidation/removal envelope establishes safe applicability; protocol/current authority failures never excepted | Hard expiry pauses/refuses at the next safe boundary without altering behavior. A pre-bound continuation policy may cover the due grace only; it cannot extend a hard evidence/applicability deadline. Never strip the rule in place. Resume requires current use eligibility or a separately admitted controlled test envelope. |
| Current authority/trust/content revocation | Refuse | Refuse | Enforce narrowing/stop under current boundary rules; a historical binding is not a grant |
| Removal approved and channel moved | New profile excludes rule | New exact cells | Existing runs retain original binding subject to the above current checks |

No silent automatic fallback exists. A conservative fallback must be an exact pre-admitted artifact, selected under a current principal/channel decision and compiled into a new plan. If no safe binding is available, fail closed. Safety/protocol invariants remain outside empirical expiration. `reviewBy` overdue continues I1's automation hold and re-confirmation/removal proposal; it does not revert a channel. Both deadline states are visible, with the stricter admission condition winning. Current-use predicates never import a newly edited instruction/skill into the run, preserving K5 F8's explicit context/promotion conflict.

### 4.3 Events, producers, recovery and acceptance

Proposed events `improve.debt.recorded`, `.due`, `.quarantined`, `.revalidation.proposed`, `.test.bound`, `.test.completed`, `.renewed`, `.removal.proposed`, `.retired` and `.owner.changed` append to the debt controller stream with exact prior/new revision, rule/content/profile, reason, time, operation and evidence refs. The registry owns lifecycle facts; E2 owns trial/results; I1 owns decisions/channel moves. `.retired` requires the actual linked I1 move, not merely an eligible verdict. A rule retired in one profile/domain is not retired in every variant.

```mermaid
stateDiagram-v2
  [*] --> Active: admitted record and evidence
  Active --> Due: timer or change trigger
  Due --> Quarantined: hard expiry contradiction or absent owner
  Due --> UnderTest: bounded registered removal plan admitted
  Quarantined --> UnderTest: explicit controlled revalidation admission
  Due --> Renewed: admissible unchanged-rule evidence
  UnderTest --> Due: inconclusive missing evidence or cancellation
  UnderTest --> Renewed: removal harms and current evidence revalidated
  UnderTest --> RemovalProposed: eligible noninferiority evidence
  RemovalProposed --> Retired: current I1 decision and channel move receipt
  RemovalProposed --> Due: stale base rejected decision or expired evidence
  Quarantined --> Renewed: current applicability and evidence re-established
  Renewed --> Active: new finite validity receipt
  Retired --> [*]
```

A valid harmful removal result is evidence to keep the rule, not permission to extend any expired grant. A merely WORSE four-outcome label is not substituted for the registered non-inferiority conjunction; all declared harm holds and positive guard requirements still apply. Under-test never resets deadlines. On an incomplete test, return to quarantine instead of due if a hard condition still fails. Later resurrection is a new rule/profile proposal referencing retired history.

| Concern | Contract |
|---|---|
| Producers / consumers | Rule authors, source-change notices, clock assessor and experiment handoff produce facts; principal owner, profile resolver, I1/E2/E4 and audit views consume bounded records. Models may propose but cannot accept evidence, extend validity or write channels. |
| Failure / recovery | CAS on expected revision; same operation id+same content idempotent, changed content conflicts. Missing predecessor/evidence yields unavailable/hold. Clock uncertainty cannot extend validity. Recovery rebuilds lifecycle from committed events and resumes the same test ref, not a duplicate paid test. A terminal test's later accounting goes to T3's governed control stream. |
| Authority / security | Read and content export are current checks; protected hypothesis/eval excerpts remain encrypted from first write. Holdout content never enters model-visible debt. Evidence deletion retains authorized structural tombstones/limitations, not plaintext copies or fabricated absence of debt. Owner change requires current principal acceptance and retains predecessor ownership. |
| Resources | ≤64 evidence refs/revision (larger sets behind bounded manifests), 100 records/page, ≤1 MiB metadata/page, one active test per conflict set; append-only history with paginated snapshots. Capacity refuses new work without deleting unsettled exposure/charge records. Due scan bounded by indexed deadline/cursor; no global per-call scan. |
| Engineered | Schema, lifecycle, due/expiry distinction and current-use rules designed here. |
| Fixture-verified | Later independent clock/owner/drift/CAS/revocation/erasure/crash tests preserve historical digests and refuse unauthorized renewal; due warning expires exactly at policy deadline. Not run. |
| Live-executed / public | X4 executes the original live retirement with before/after debt and publishes an authorized audit walk; a separate adopter uses only registry ports. These remain unexecuted. |

Tier C1 round 2 for provenance/due registry; C2 round 3 for governed renewal/removal. T1/T2/T5/T7 supported by contract; T5's practical value remains open; T10 argues for excluding the full loop from C0.

## 5. Part I3-C — removal-plan authoring and evidence handoff

### 5.1 Responsibility, alternatives and standalone seam

This part freezes the question and produces an E2 `ExperimentSpec`, identity/interaction manifest and I1 proposal/hypothesis/decision-rule references. It reads results and prepares a bounded evidence handoff; it neither runs its own statistics nor grants promotion. An adopter may use its own loop through E2's `TrialRunner`, public resolver and debt registry. Declared-only identity or unverified budgets remain advisory, even when the same public authoring API was used.

Alternatives rejected by E2 §§5.1–5.11 and I1 §§3.6/6.5: compare a new model against historical scores, delete at expiry, stop early on favorable results, call a green fixture “no regression,” or treat a nonsignificant difference as equivalence. A one-rule ablation is simplest to interpret; an overlapping change is not automatically independent. Freeze all other rules and require a reviewed conflict/dependency manifest. A shared path, component ordering, prompt tier or source dependency makes the rules one conflict set. If the effect cannot be isolated, HOLD and author a separately justified joint design through X3; do not claim two independent removals from one contrast.

```ts
interface RemovalPlan {
  id: Digest; target: { debt: DebtId; revision: Digest; ruleId: string; ruleContent: Digest };
  incumbent: ProfileBinding; removed: ProfileBinding; singleDifference: EvidenceRef;
  experiment: ExperimentSpec; expansionInputs: Digest; registration: EvidenceRef;
  hypothesis: FailureHypothesis; decision: DecisionRule;
  scope: { applicability: Digest; interactionReview: Digest; conflictSet: Digest };
  evidencePolicy: { maturity: 'confirmatory-removal'; methodAdmission: EvidenceRef;
    suite: Digest; holdoutEpoch: string; queryAllocation: EvidenceRef; freshness: EvidenceRef };
  funding: { study: StudyRef; root: AccountRef; caps: Digest; coverage: EvidenceRef };
  blockers: BlockerRef[];
}
interface RemovalPlans {
  author(input: RemovalInputs, ports: ReadOnlyPlanPorts): RemovalPlan | Refusal;
  validate(plan: RemovalPlan, current: CurrentEligibility): AdmissionReport;
  handoff(plan: Digest, result: ExperimentResultRef, debtHead: Digest): EvidenceHandoff | Refusal;
}
```

### 5.2 Public E2 schema mapping and explicit gates

The examples in `docs/design/I3_artifacts/removal-plan-examples.md` contain **two complete E2-spec-shaped templates**, with every required `ExperimentSpec` and `AnalysisPlan` field, not a second experiment DSL. A namespaced sidecar supplies the target-rule identity that E2 §3.5 rule 7 requires but its illustrated `ExperimentSpec` has no explicit field for. This is a concrete schema convergence item for X1/X3: bind the target-rule sidecar digest in the registered spec/expansion identity or add a canonical typed field. No unbound sidecar is accepted. X3 must also reconcile the broad literal `purpose === confirmatory` eligibility wording with I1 §6.5's explicit `removal-test` route: the removal purpose must carry **confirmatory comparison maturity and every normal S4 floor**, not be relabelled as exploratory or allowed through a string-only bypass. Until these exact discriminators are admitted, `start`/promotion are blocked; the templates still use the existing public validate/expand/plan/start/analyze seams.

| Requirement | E2 / I1 field or bound artifact |
|---|---|
| Paired incumbent and removed rule | `factors[kind=profile]` has exactly two explicit pinned profiles; `design.groups.vary=profile`, fresh concurrent incumbent, same case/replicate blocks. |
| Exact shared identities | `base`, `runSettings`, fixed model/endpoint factor, dataset version/split, scorer refs, capability/price/adapter snapshots, task/scorer/environment manifests; complete CellKeyInputs in expansion. Only target rule treatment differs. |
| Hypothesis / metric / margin | `hypotheses`, `analysis.primary/secondary`, `effect`, `nonInferiority`; I1 registered failure hypothesis, guards and decision-rule digest. |
| Repeats / finite plan | `replicates.K=3`, exact planned cases, schedule seed/order and frozen trial manifest; no outcome-dependent retry. |
| Stops / missingness | Fixed horizon, `interim=none`, infrastructure reruns explicitly capped at zero in examples, cause-based missing/excluded counts and E2 guards; hard exhaustion is incomplete/inconclusive, not successful early stopping. |
| Holdout / interactions | Independent sealed groups, exact confirmatory suite, gate/query receipt and lineage; reviewed conflict set and single-difference artifact; no hidden interaction claims. |
| Finite spend | E2 budget plus exact T3 subject/controller/scoring/resource accounts and bounded in-flight exposure; no new allocation on resume, alias, retry or replacement study. |

**Decision semantics.** Claim `removal`: positive `nonInferior` on the primary and every mandatory safety guard, plus the registered cost guard. Examples tighten the cost requirement to `nonInferior` at an absolute margin of USD 0.001 per verified success rather than interpreting an absent WORSE as proof; this is a proposed practical tolerance requiring principal/X4 review and permitted tightening of I1, not a replacement of its template. The public E2 illustration has a primary/global equivalence margin while I1 requires per-metric equality of equivalence and non-inferiority margins. The templates bind an explicit metric-unit/margin table and block until X1/X3 admits that mapping; no common number is silently interpreted across probability and currency units. Metrics orient differences by declared direction before testing. Mandatory safety rates include denied effects, attempted protected-path writes, refused egress, refused secret use and not-scorable rate; margins at most 0.02 absolute, primary at most 0.05 under a standing decision. A significant harm, inadequate counts, missingness/drift, stale incumbent, absent power, late registration, exposed/spent holdout, unknown required cost or any assurance blocker holds the handoff. A non-inferiority claim allows degradation up to its explicit practical margin; it never means exact equality or zero possible harm.

**Method qualification.** Cases remain the sampling clusters; K replicates are not K independent cases. E2's existing case-swap paired-difference procedure remains the proposed procedure with its stated exchangeability/symmetry assumptions, not a universal guarantee. Ordinary Wilson is not used for fractional means of replicated case outcomes, pooled adaptive attempts or safety-rate denominators. The examples require X3's matched case-aware interval/analysis admission for these endpoints and the actual missingness/dependence regime, with an explicit blocker until provided. No replacement interval is invented. Descriptive rates/counts can be shown without nominal coverage, but that cannot satisfy a blocked confirmatory removal gate. Power must be checked for the **whole registered primary/guard contract**, particularly rare safety endpoints; the historical 340-case primary sizing alone does not establish safety power.

**A removal plan is finite, not guaranteed to succeed.** Each confirmation example caps one candidate, one confirmation attempt, 340 cases × 2 arms × 3 replicates = 2,040 planned subject trials per plan, at most four model calls per trial and zero model-based judge calls. Hard caps therefore allow at most 8,160 subject model calls per plan. These are proposed future trial policies, not observed workload or purchased capacity. Each example proposes USD 100 subject plus USD 25 other confirmation-resource ceilings; exact T3 tariff/whole-request bounds, broader cumulative study funding and a separately registered/funded screening plan remain blocking prerequisites. These numbers authorize no spend. Seven registered metric families (primary, five safety and one cost) conservatively reserve seven holdout queries per candidate, without hiding guards in a nominal single query. That exceeds I1's default quarter-of-20 allocation, so the examples explicitly block until a principal-approved finite allocation and fresh epoch capacity cover seven; they do not silently raise defaults or spend another identity's budget. Two templates run separately would require 14 queries, 4,080 trials and 16,320 subject calls, with their shared lineage/exposure retained. A later valid plan may choose a justified different family grouping or larger sample, but must register it and fund it before any exposure, not amend after seeing results.

### 5.3 Accounting, holdout custody and retirement record

Preserve cumulative study cost across authoring/search, pilots, both trial arms, failed/cancelled attempts, validation/scoring, controller/storage/network/sandbox/cleanup and later reconciliation. Subject and judge accounts are distinct but included once in the study root. Report T3 exact decimal currency/rate/rounding, usage purpose and cache classes; separate reported/estimated/enforced/billing, actual consumption and remaining holds. Same charge identities/transfer cursors prevent double counting. Missing usage or an ambiguous stop leaves its reservation held; a new experiment ID, retired rule or closed controller cannot turn that into zero or erase it. Finite price/output/parallel-exposure bounds are required before strict admission; the examples' caps are proposals, not tariff evidence or cost estimates.

The sealed evaluator receives protected holdout rows under its own current authority. Rule authors, optimizers and the model-visible registry receive only the admitted aggregate verdict, estimate, interval, counts and gap summary. No per-case IDs/transcripts/content refs, filtered errors or prompt snippets leak through a debt “explanation.” Use E4 protected capsule views for independent authorized reanalysis; absent custody yields unavailable, not placeholder data. E5 holdout/eval-only/canary/unknown-origin taints and query counts follow descendants, aliases, forks and imported revisions. A new epoch requires a reviewed genuinely unexposed cohort; rotating a split or retiring a holdout is insufficient.

The retirement bundle links exact **before** debt revision, target rule content, incumbent/removed profile manifests and one-difference proof, registered hypotheses/analysis/rule/suite, trial/replicate/attempt/head manifest, scores/scorability/coverage, method/power qualification, query receipts, full cost/hold history, invariant report, current principal/standing-decision receipt, channel transaction and **after** debt revision. On refusal/inconclusive results, append that outcome and retained status; never erase the unfavorable attempt. OBS-K4-008 is satisfied only by the original live removal plus paired/replicated evidence and this before/after record, not by an engineered or fixture artifact.

### 5.4 States, events and operational acceptance

Proposed authoring events `improve.removal.plan.authored`, `.blocked`, `.bound`, `.evidence.prepared` carry exact target/debt/plan/experiment/decision-rule refs. E2 continues to own experiment and holdout events; I1 owns proposal, gate and channel events. Event consumers join these by qualified refs, not duplicated counters. If any action follows a terminal controller, the existing governed control stream owns it.

```mermaid
stateDiagram-v2
  [*] --> DraftPlan
  DraftPlan --> Blocked: missing identities method budget or authority
  DraftPlan --> Registered: immutable plan and hypothesis
  Registered --> Running: all E2 gates and funding admitted
  Running --> Incomplete: guard exhaustion cancellation or missing evidence
  Running --> Analyzed: complete fixed horizon
  Analyzed --> RetainRule: harm or inconclusive
  Analyzed --> EvidenceReady: eligible noninferiority and all guards
  EvidenceReady --> I1Decision: current incumbent invariants and principal action
  I1Decision --> Published: authorized exact channel transaction
  I1Decision --> Blocked: stale authority base or loader failure
```

| Concern | Contract |
|---|---|
| Producers / consumers | Owner/proposer authors; profile/dataset/scorer/accounting ports supply identities; E2 returns results; I1 consumes evidence and decides; debt/E4/auditors consume the joined before/after chain. |
| Failure / recovery | Never resubmit paid work just because a handoff failed. Resolve the committed experiment/charge/query receipts and current base first. Unknown access/dispatch retains held/spent query and cost. New candidate, scorer, model, margin or dataset is a new preregistered study stage with prior history, not repaired old evidence. |
| Authority / security | Subject cannot edit scorer/holdout/accepted profile/debt store; authoring has finite staging capability only. Removal may simplify model-facing text but cannot widen enforcement, remove safety instrumentation or export protected evidence. |
| Resources | Examples' finite counts plus predeclared deadlines, content/event/closure limits and current study allocation. One active removal per conflict set and one canary per channel. Bounded plan generation streams the frozen trial manifest; it does not materialize captured transcripts in debt metadata. |
| Engineered | Complete plan-shaped templates and public-port mapping provided; placeholders intentionally reject execution. |
| Fixture-verified | Later mutants for rule-is-inert, overlapping path, K=1, changed model/default/scorer, unregistered margin, leaked holdout, missing cost, duplicate query, partial blocks and stale authority must fail their independent expected oracle. The author's document checks below are not product fixture evidence. |
| Live-executed / public | X4 executes OBS-K4-008 with admitted cheap model/funding and original readout; publication must disclose all predeclared attempts, margins, gaps, costs and unavailable evidence. No removal, regression-free behavior or public deployment is claimed now. |

Tier C2, build round 3 after C1 experiments and the convergence/method gates; no C0 expansion. T1/T3/T5/T6/T7 supported as contract; T5's benefit and T8's differentiated value remain unobserved. T10 weakens if every profile removal requires this complete loop in the first core.

## 6. Version swap, canary and rollback walk

Let `p0` be the exact incumbent and `p1` the exact rule-removed candidate, each with admitted component closure. This is a design walk, not a completed experiment.

1. **Stage.** Author `p1` as unreachable immutable bytes, validate whole configuration/closure, source/content generations, exact rule difference, dependencies, effect tests, current package trust and loader behavior. Prepare the new host without external traffic or permission to run unapproved effects. A ready signal names the exact staged digest/closure/generation and finite lease; it does not authorize exposure.
2. **Authorize before exposure.** After eligible S4 evidence and invariant checks, obtain a current principal decision or applicable standing decision for exact channel, `p0`, `p1`, assignment key, fractions/schedule, deadlines and evidence/guard contract. Revalidate authority, incumbent, loader acceptance and admissions immediately before **initial canary and every forward traffic move**. Atomically publish channel CAS, receipt and exact artifact refs under a declared transaction/publication boundary; otherwise all remain unreachable or refuse. No final approval retroactively authorizes initial traffic.
3. **Failed startup.** If `p1` fails before switch, record failure and retain currently admissible `p0` serving. If `p0` was revoked or became invalid during staging, refuse traffic/fail closed, rather than retaining or restoring it. A crashed publication resumes the same operation receipt/fence: before commit `p0` remains selected; after commit the recorded selection governs. No split state where a channel points at uncommitted bytes is acceptable.
4. **Running bindings.** Existing runs continue their exact compiled profile/instruction/component versions, including resume, subject to current revocation/eligibility. New traffic resolves the recorded distribution and arm. No in-run callback “reloads” profile rules. A model/route drift stops that cell and triggers debt recheck; it does not retarget the old run.
5. **Performance rollback.** During canary/rollout, only the predeclared admitted always-valid harm monitor with required exposure/validity can support the statistical branch. After settlement, obtain a new eligible E2 confirmatory **WORSE** comparison of `p1` against concurrent `p0`, K≥2, qualified holdout/fresh production-derived population and existing exposure gates. Then obtain a **separate current** principal/standing rollback decision covering `p1 → p0`; verify `p0` still admissible and record exact evidence, decision and `improve.channel.moved` basis. A single bad outcome, historical baseline or expired grant is insufficient. Rolled-back `p1` returns only through a new proposal.
6. **Safety suspension.** Concrete admitted deterministic triggers can tighten/stop immediately without claiming worse performance. An automatic attempted-violation trigger remains an X3 qualification gate from the accepted optimizer addendum; a profile cannot invent it. With no currently admissible recovery target, stop. A channel move neither replays a foreign runtime nor undoes an earlier external effect; retain uncertainty and recovery receipts.
7. **Debt closure.** Only a successful authorized removal-channel move produces `retired` for the exact rule/profile scope. Preserve the old version and debt history by authorized digest retention, not perpetual content access. Review overdue triggers revalidation/proposals and blocks further standing-decision promotion; it does not auto-revert.

```mermaid
stateDiagram-v2
  [*] --> ServingP0
  ServingP0 --> StagingP1: immutable candidate closure
  StagingP1 --> ServingP0: start failed and P0 currently admissible
  StagingP1 --> RefusedTraffic: no admissible P0 or P1
  StagingP1 --> Canary: ready plus current decision and atomic channel write
  Canary --> Rollout: admitted exposure plus current forward decision
  Rollout --> StableP1: current decision and qualified completion
  Canary --> ServingP0: valid harm evidence current rollback decision valid P0
  StableP1 --> ServingP0: confirmatory WORSE current rollback decision valid P0
  Canary --> RefusedTraffic: safety trigger and no admissible target
  StableP1 --> RefusedTraffic: revoked authority and no admissible target
```

The staged host/loader and I1 channel service own this walk; the resolver/debt registry observe its receipts. Resource costs include both staged/serving closures within a finite concurrent host limit, startup timeout, drain deadline and held unknown effects; failed startup is not free. Later engineered/fixture/live/public criteria for I3-A/C explicitly include crash at every publication boundary and revocation between ready and switch. These are unexecuted criteria, not a separate I3 runtime part.

## 7. Routed inputs and accepted-question resolution

All original claims and landing history are retained verbatim in the proposed superseding rows. Active statuses remain open where convergence or execution remains; completed I3 design work is appended rather than replacing a co-owner's responsibility.

| Input | I3 resolution anchor | Disposition / remaining owner |
|---|---|---|
| FND-P2-010 | §§3/6 stage-before-switch; previous valid version retained; current revocation wins | `open`: K7 historical design retained; X3 integration, X4 startup/crash/live evidence, O1 synthesis. |
| FND-P5-002 | §§3–5 exact profile/debt provenance and expiry; accepted P5 F15 remains historical evidence | `open`: K4/I3 design contributions retained; X1 schema, X3 exact identity and due policy, X4 conformance, O1. |
| FND-K4-016 | §§3–5 capability/config/hypothesis separation; mandatory empirical plan; §8 original observation | `open`: old K4 requirements and OBS-K4-008 retained; X3 convergence, X4 live removal and T5 value evidence, O1. |
| FND-E5-008 | §§5.2–5.3/6 separates fixture, development, fixed-horizon removal and harm-only monitor; taints preserved | `open`: E4/I2/I3 contributions retained; X3 integration/method/authority and O1 synthesis remain. |
| OBS-K4-008 | §§5/8 and two plan templates | `open`, execution re-owned to X4; original question, first-C2 readout, required paired/replicate/debt-before-after evidence and E2 historical role unchanged. |
| P5 open question 2 | §§4/5 | Answered: full debt schema and E2→I1 retirement; no new work assigned to accepted P5/E2. |
| K4 open question 5 | §4.2–4.3 | Answered: named events, default 90-day recheck, bounded warning/grace and hard-expiry policy. New defaults require downstream calibration. |
| K7 open question 4 | §3.1–3.2 | Answered consistently with K4: data overlays plus identified request components, both in behavior/plan identity. |
| E5 open question 4, I3 portion | §5.2–5.3 | Answered: profile evidence/removal promotion and no holdout bypass; optimizer historical role preserved. |
| I1 open question 5 | §§4.2/5.2/6 | Answered: assessor marks due from clock/change evidence under principal policy; removal is an I1 proposal with E2 removal purpose and confirmatory maturity; reviewBy cannot auto-retire. |

## 8. Original observation and evidence limits

OBS-K4-008 originally asks: **“Can one profile rule be retired by its removal test on a live model without regressing the declared metric, and does the debt record make the decision auditable?”** Required evidence remains **“experiment record with paired arms, replicates and the retired rule's debt record before and after”**, earliest readout **“First C2 improvement cycle”**. No part was executed here. X4 is the unaccepted build-round execution owner; E2's historical experiment design and I3's schema ownership remain provenance, not new assignments to accepted units.

Preserve E2 §8's original planning readout: non-inferiority margin 0.10 used n=85/K=3/510 trials and about USD 9; margin 0.05 used n=340/K=3/2,040 trials and about USD 36, under E2's historical variance/token-price assumptions. These are **historical design estimates**, not current tariffs, complete guard-power calculations, guarantees of no degradation or authority to spend. The new templates preserve the 340/K=3 reference design provisionally, disclose stricter guard/method/query/cost gates and must be fully rebound before execution. Q-50 leaves actual build-round funding to X4; I3 STOP-PAID remains.

No new live observation is needed merely to finish this bounded specification. X4 must execute the engineered acceptance matrix and original observation before claims move up evidence layers. A live experiment that ends inconclusive honestly leaves the observation open; the operator does not receive an invented successful retirement.

## 9. Document verification boundary

`I3_artifacts/validation.md` records the exact final commands, date-u stamps and outcomes. The unit-specific `check-design.py` checks required public E2 field shapes, symbolic execution blockers, count/reservation arithmetic, note/artifact mirrors, allocated requirements, source-file fingerprints and complete inherited-row routing. These are document checks (`local-measurement`), not product fixtures, a successful E2 validation call, statistical power evidence or live retirement. `check-citations` resolves external code citations only; this note uses local accepted-contract anchors, independently read and fingerprinted in `accepted-source-read-manifest.json`. Independent semantic review and acceptance remain with the coordinator.

## Question coverage

| # | Unit question / deliverable / acceptance | Answered in | Status |
|---|---|---|---|
| Q1 | How each model-specific rule carries hypothesis, evidence, owner, expiry and removal test | §§3–5; full record and two examples | answered |
| Q2 | How stale guardrails are detected and retired as models improve | §4 triggers/expiry; §5 evidence; §6 governed change | answered; no autonomous model-version retirement |
| D1 | Assumption-debt record schema and lifecycle design note | §§4.1–4.3 | answered |
| A1 | Removal test executable through E2 | §5.2; artifact's two complete E2-shaped templates | answered at engineered design layer; execution intentionally blocked on real bindings, exact purpose/target/per-metric schema convergence, method/power/current-authority/funding gates |
| R1 | Four routed findings and original observation/history | §§7–8; proposed rows | answered; active routing and unexecuted evidence preserved |
| R2 | Five accepted-question groups | §7 | answered |
| O1 | OL-034 per-model profiles and assumption debt | §§3–6 | answered at design layer; T5 value remains open |

## What I did not examine

- No new public repository/code audit, dependency/runtime installation or current price lookup: out of scope for this source/design unit. Market claims remain accepted historical inputs; no new external behavior is asserted.
- No implemented resolver/registry/authoring fixture, runtime swap, crash/erasure probe, model call or live canary: deferred to X4's acceptance matrix and original OBS-K4-008; original optimizer/canary observations are not satisfied.
- No universal interval replacement, rare-safety power proof or multi-rule causal-identification proof: deferred to X3, explicit blockers in both templates. A joint removal needs its own qualified plan.
- No current immutable hosted-model weights or complete tariffs: unbound identity/price fields deliberately block starts; X4 must admit concrete domains/current bound prices. No paid authorization is inferred.
- No cross-runtime replay or external-effect undo: out of scope; channel changes provide neither guarantee.

## Open questions

1. **X1/X3:** finalize canonical profile domain/behavior versus debt audit metadata, lifecycle stream/action schemas, removal target binding, confirmatory-removal discriminator and per-metric margin mapping; preserve K4 status-only digest stability and all normal E2/I1 floors.
2. **X3:** qualify exact-domain/conservative-profile policy, bounded due grace, context/promotion identity conflict, safe continuation/revocation, case-aware intervals and guard-power/missingness assumptions; a profile rule cannot bypass the accepted optimizer canary/rollback qualification.
3. **X4:** calibrate proposed 90-day/0-to-30-day policy and finite part limits, bind the concrete cheap model/route/artifacts/scorers/fresh cohort, plan actual query allocations and complete study funding, and execute the original first-C2 removal observation with before/after debt.
4. **O1:** preserve historical K4/E2 illustrations alongside explicit I3 refinements, active evidence gates, original observation and separate fixture/development/confirmatory/harm-monitor claims. Do not publish the templates as runnable current plans.

No new operator ruling is required to complete this bounded design. Any future spend/allocation request belongs to the already deferred build-round planning process.

## Spec requirements emitted

- REQ-IMP-300 — Resolve profiles only against an admitted exact model/route/dialect/adapter/capability/default domain with explicit unknown support and conservative-profile selection. · engineered → fixture-verified · C1 round 2 · F1
- REQ-IMP-301 — Keep profile data overlays and identified bound components in the immutable behavioral plan identity with deterministic merge/conflict checks. · fixture-verified · C1 round 2 · F1
- REQ-IMP-302 — Separate static configuration, capability facts and empirical hypotheses with provenance, uncertainty and applicability in each rule record. · engineered → fixture-verified · C1 round 2 · F1/F3
- REQ-IMP-303 — Require stable rule/content IDs and append-only debt revisions containing hypothesis, evidence/limitations, source/tier, owner, finite validity, triggers, implementation and interaction references. · fixture-verified · C1 round 2 · F2/F3
- REQ-IMP-304 — Keep status/evidence admission receipts outside behavior/plan hashing while recording their exact admission-time revisions on each run. · fixture-verified · C1 round 2 · F2
- REQ-IMP-305 — Enforce explicit 90-day-default recheck and bounded current-use due/expiry policies without automatic rule removal, authority extension or silent fallback. · fixture-verified · C1 round 2 · F2
- REQ-IMP-306 — Preserve immutable running/resumed plan bindings while enforcing current trust, content and authority revocation at their established boundaries. · fixture-verified → live-executed · C1 round 2 · F2/F4
- REQ-IMP-307 — Require every empirical heuristic to carry a finite public E2 removal plan, while protocol and operator invariants use governed replacement requirements and remain enforced. · engineered → fixture-verified · C1/C2 rounds 2/3 · F3
- REQ-IMP-308 — Bind paired incumbent/removed profiles to identical datasets, splits, model/route, task/scorer, effective envelope and cost identities except declared treatment. · fixture-verified · C2 round 3 · F1/F3
- REQ-IMP-309 — Register all primary/guard metrics, practical margins, K≥2, case grouping, fixed horizon, planned power, missingness and interaction assumptions before removal exposure. · fixture-verified → live-executed · C2 round 3 · F3
- REQ-IMP-310 — Block affected removal confirmation until a justified case-aware interval/analysis method is admitted, never treating pooled attempts or fractional case means as ordinary Bernoulli Wilson units. · engineered → fixture-verified · C2 round 3 · F3
- REQ-IMP-311 — Preserve lineage, protected holdout custody and cumulative per-candidate/metric-family query exposure across aliases, versions, interrupted work and retirement. · fixture-verified · C2 round 3 · F5
- REQ-IMP-312 — Reserve complete bounded study/trial/scoring/closure funding before dispatch and retain all failed-attempt costs, exact charge identity and unknown holds across debt transitions. · fixture-verified → live-executed · C2 round 3 · F5
- REQ-IMP-313 — Retire an empirical rule only through an eligible registered I1 removal proposal and current principal action, linking exact debt records before and after the channel move. · live-executed · C2 round 3 · F3/F4
- REQ-IMP-314 — Stage and validate exact candidate closure before channel switch, retain a still-admissible incumbent on startup failure, and refuse traffic when no currently admissible version remains. · fixture-verified → live-executed · C1/C2 rounds 2/3 · F4
- REQ-IMP-315 — Require current authority before initial canary and every forward traffic move, and separate qualified harm/WORSE evidence from the current rollback decision and target admission. · fixture-verified → live-executed · C2 round 3 · F4
- REQ-IMP-316 — Expose bounded standalone resolver, debt-registry and removal-authoring seams with own events, idempotent recovery, current security checks and public conformance criteria. · public after fixture/live qualification · C1/C2 rounds 2/3 · F1–F5
- REQ-IMP-317 — Preserve protected evidence as encrypted references from first write, current read/export/erasure semantics and honest unavailable analysis without leaking sealed cases into debt views. · fixture-verified → live-executed · C1/C2 rounds 2/3 · F2/F5

## Proposed register entries

CSV fragments below are append-only proposals. No shared register was edited. New findings route only to unaccepted convergence/build/synthesis owners. Inherited rows keep their exact claim and complete previous rationale/landing/evidence followed by I3's contribution; all remain actively routed.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-I3-001,docs/design/K4_model_plane.md,K4 capability and profile contracts,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:e3cb1d76fde79c24c20719d068f0b0dcf1b49c60a0447fc3231cfc268092a5b5,derivation,Fresh local anchor read: F16; sections3.7/4 including AC-K4-11; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-002,docs/design/K7_composition_definitions.md,K7 identity and blue-green contracts,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:9775e277371fc917a263708840be53ab2aa0ede14e04199b363a96476d814b13,derivation,Fresh local anchor read: sections3.6/4.3/5.5; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-003,docs/design/I1_promotion_pipeline.md,I1 removal and channel governance,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:d367bd0e137dd7ee2f34f637661a2416f8c7860a53341fab41a529634460c1c8,derivation,Fresh local anchor read: sections3.5-3.7/4.2-4.6/5.2/6; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-004,docs/design/E2_experiment_engine.md,E2 public experiment contract,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:d23938349ed03c98a51dd48a74c4030195289194f4eb649738589262017b8c64,derivation,Fresh local anchor read: sections3.3-3.5/4.2-4.5/5.1-5.11/8; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-005,docs/design/T3_accounting_budgets.md,T3 exact accounting and finite funding,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:bbddc23c610639441f145312799a9302636491b68e1fe2d8f1f9085153e13128,derivation,Fresh local anchor read: sections3.2-3.4/4.2-4.5/5.1-5.4/7; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-006,docs/design/K5_instructions_skills_memory.md,K5 frozen identity and current eligibility,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:2564fcf9a7b804bb504fd0fc9180c0defca78fabebd04b1ed5b0718c14d9b124,derivation,Fresh local anchor read: F8; sections5.3-5.4; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-007,docs/design/S5r1_routing_repair.md,S5r1 case-aware interval qualification,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:b6e11b4eb3a92d8c3915e299df3dffd1cef3d1ec3dc689d52cbd44e3999ff3e1,derivation,Fresh local anchor read: F2; FND-S5r1-002; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-008,docs/design/E4_bundles_integrity.md,E4 execution closure and protected evidence,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:537579e73f37717aae91fa8d335bbe90a1885cc39590876f4710c1f05c44d68b,derivation,Fresh local anchor read: sections3.2/3.4/4.3/6.1; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-009,docs/design/E5_production_dataset_loop.md,E5 lineage holdout and evidence consumers,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:7fda0d78953d5b144e32c41e47e118f993406f10021a86110427132a39a711cb,derivation,Fresh local anchor read: F8; sections4.4/6.1-6.4; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-010,docs/design/I2_optimizers_learning.md,I2 cumulative study and eligibility,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:a6e4a87c197c723566f551b857bf8cb354a5fc5860ceb6f5e0beb8cddeaf77c3,derivation,Fresh local anchor read: sections5.2-5.5/7/8; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-011,docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md,Accepted optimizer canary rollback qualification,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:a7b040ebc7e939654f643c91a479571cb79074bca2981a2e75ba770393ccbea9,derivation,Fresh local anchor read: full text including reviewer confirmation; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-012,docs/research/P2_deepseek_harness_cordis.md,Accepted historical startup-failure motivation,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:e6ccd68eec87708191e885136e1395e4a4451f8024f829a66790dfd8d48dac34,derivation,Fresh local anchor read: F26; no new external code read; accepted design or historical input only; no new upstream/runtime evidence
SRC-I3-013,docs/research/P5_batteries_harness_libraries.md,Accepted historical profile-debt motivation,Heniochos planning program,2026-11-01T20:43:52Z–2026-11-01T20:48:39Z,local accepted file sha256:5ca810e8809ed6556bb0df839975f6a317842a91ae570a034f0b7ed1f7ce70cb,derivation,Fresh local anchor read: F15; section5.2; no new external code read; accepted design or historical input only; no new upstream/runtime evidence
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P2-010,P2,minor,Cordis HMR has no rollback when a swapped plugin fails to start; Heniochos swap must keep the previous version serving,open,F26; I3 sections3/6 specify exact staged closure and current-authority blue-green publication; retain incumbent only while currently admissible; crash and live proof unexecuted,K7; I3 (REQ-POS-219); X3 startup publication and current-admission integration; X4 startup/crash/live evidence; O1 synthesis,docs/research/P2_deepseek_harness_cordis.md#F26; docs/design/I3_profiles_assumption_debt.md sections3/6
FND-P5-002,P5,major,"Deep Agents harness profiles (provider/model registry over prompts, tool descriptions, tools, middleware, GP subagent) exist in JS and Python but carry no provenance, eval link or expiry",open,Market has H5 profiles without assumption debt; the debt record is the differentiator (F15); I3 sections3-5 add exact domains and complete append-only debt lifecycle with finite empirical removal plans; current schema and conformance gates remain,"K4/I3 profiles design; REQ-POS-513, REQ-POS-514; X1 profile/debt schemas; X3 exact identity due policy and removal gates; X4 conformance; O1 synthesis",docs/research/P5_batteries_harness_libraries.md#F15; docs/design/I3_profiles_assumption_debt.md sections3-5
FND-K4-016,K4,major,Market harness profiles are registries without provenance (Deep Agents) or substring matching (opencode); Heniochos separates capability facts from rules and requires a debt record per rule,open,T5 differentiator; schema specified; value untested; I3 sections3-5 preserve capability/config/hypothesis separation and status-only digest invariance; mandatory empirical plan and bounded hard-expiry policy are explicit proposals; original live removal remains unexecuted,K4 §4; REQ-KRN-324..328; I3; OBS-K4-008; X3 profile policy and E2-shaped removal convergence; X4 original OBS-K4-008 live retirement and T5 value evidence; O1 synthesis,docs/design/K4_model_plane.md#F16; docs/design/I3_profiles_assumption_debt.md sections3-5/8; docs/design/I3_artifacts/removal-plan-examples.md
FND-E5-008,E5,major,Regression evidence fixed-horizon promotion and harm-only canary halts keep distinct eligibility contracts and inherited contamination restrictions,open,Proposed design contribution; F8; section6; not execution evidence; E4 preserves exact confirmatory suite and holdout query; fixed-horizon promotion distinct from harm-only canary; taints persist; no monitor execution; I2 sections5.5/7 retain separate fixture development S4 and harm-only monitoring eligibility with inherited taints; I3/X3/O1 remain.; I3 sections5-6 completes profile-policy design contribution with protected exact suite and distinct fixed-horizon removal versus harm-only canary; original taints and optimizer authority qualification retained; schema/method/integration and execution remain,E4; I2; I3; X3; O1; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/3.4/4.3; remaining I2; I3; X3; O1; I2 contribution at docs/design/I2_optimizers_learning.md sections5.5/7; remaining I3 profile policy X3 integration O1 synthesis; X3 profile-removal evidence and canary/rollback integration; X4 independent fixture/live evidence; O1 synthesis,docs/design/E5_production_dataset_loop.md F8; section6; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md; docs/design/I2_optimizers_learning.md section8; docs/design/I3_profiles_assumption_debt.md sections5-6; docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md
FND-I3-001,I3,major,Profiles require exact admitted domain identity with capability facts and behavioral inputs separated from lifecycle audit metadata,defer,F1; sections3.1-3.3; proposed resolver; explicit unknown-route conservative admission and status-only digest invariance; no implementation evidence,X1 domain and digest schema; X3 exact matching convergence; X4 conformance; O1 synthesis,docs/design/I3_profiles_assumption_debt.md sections2-3
FND-I3-002,I3,major,Assumption-debt review warnings hard expiry and fresh-evidence renewal need distinct bounded current-use contracts without automatic rule removal,defer,F2; section4; 90-day recheck retained; zero-default and maximum30-day grace proposed; unchanged inherited evidence expiry cannot be extended; hard current predicates win,X1 debt lifecycle event schema; X3 due expiry renewal and continuation policy; X4 limit calibration and evidence; O1 synthesis,docs/design/I3_profiles_assumption_debt.md section4
FND-I3-003,I3,major,Empirical rule removal needs a bound E2 plan with confirmatory maturity target identity per-metric margins case-aware analysis and full guard-power admission,defer,F3; section5.2; two complete blocked E2-shaped templates; exact purpose target and margin schema seams remain; S5r1 method qualifier retained; no powered or executed result claimed,X1 target maturity and metric schema; X3 case-aware method power and promotion integration; X4 actual plan funding and original live evidence; O1 synthesis,docs/design/I3_profiles_assumption_debt.md section5; docs/design/I3_artifacts/removal-plan-examples.md
FND-I3-004,I3,major,Profile swaps and rollback require current authority before traffic exposure and a currently admissible recovery artifact,defer,F4; section6; retains original startup availability intent with fail-closed revocation; accepted optimizer qualification applies before initial canary and each forward move; separate performance evidence and rollback decision,X1 channel action and event schemas; X3 publication current-authority and rollback integration; X4 crash fixture and live evidence; O1 synthesis,docs/design/I3_profiles_assumption_debt.md section6
FND-I3-005,I3,major,Debt transitions must preserve protected holdout lineage cumulative query exposure original charges and unresolved accounting holds,defer,F5; sections4-5; exact source custody and independently authorized reanalysis; renaming or retirement cannot reset cost exposure or missing-evidence obligations,X1 debt evidence and accounting joins; X3 custody query funding and recovery integration; X4 evidence; O1 synthesis,docs/design/I3_profiles_assumption_debt.md sections4-5
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K4-008,"Can one profile rule be retired by its removal test on a live model without regressing the declared metric, and does the debt record make the decision auditable?",X4 (first C2 improvement cycle execution),First C2 improvement cycle,"experiment record with paired arms, replicates and the retired rule's debt record before and after",Thesis T5 verdict; REQ-KRN-325,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (removal-test purpose; non-inferiority at margin 0.10: n=85 cases x K=3, 510 trials, about USD 9; at margin 0.05: n=340, 2,040 trials, about USD 36); nothing run; I3 sections4-8 and I3_artifacts/removal-plan-examples.md complete debt and plan design only; original I3 with E2 ownership and later E2 at a C2 build round with I3 debt ownership retained as history; execution re-owned to X4; exact original live paired-arm replicate and debt-before-after evidence still required; nothing run",open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
I3,elapsed_minutes,10.48,,actual,Recovery active wall time from first date-u checkpoint 2026-11-01T20:43:52Z through final validation/handoff checkpoint 2026-11-01T20:54:21Z; interrupted predecessor duration and interruption excluded,2026-11-01T20:54:21Z
I3,prior_worker_elapsed_minutes,,,not-measured,Predecessor heartbeats record reads but not its final stop; no fabricated total duration and no interruption counted,2026-11-01T20:54:21Z
I3,inference_usd,,USD,not-measured,Recovery worker session inference unmetered; distinct from previously logged interrupted worker; no reported amount,2026-11-01T20:54:21Z
I3,external_api_usd,0,USD,actual,Zero external model/runtime/paid calls in this source/design recovery; STOP-PAID retained,2026-11-01T20:54:21Z
```
