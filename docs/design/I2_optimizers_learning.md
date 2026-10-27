# I2 — Optimizer plug-ins and learning loops

**Stream:** I · **Kind:** design  
**Researched:** 2026-10-27  
**Author:** I2 fresh native worker, GPT-6 Astra / xhigh, `synthesize-spec mode=run`  
**Ledger rows covered:** I2  
**Allocated REQ range:** REQ-IMP-200 … REQ-IMP-299  
**Pins:** `stanfordnlp/dspy@661b2f1a25218f3b44aa125384d11d5508316ecb` (existing P10 pin; clone `~/heniochos-audits/stanfordnlp__dspy`); `NousResearch/hermes-agent@7f84237298f1ebeaabaff7d115d62bef72108cbb` (clone `~/heniochos-audits/NousResearch__hermes-agent`); `letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3` (clone `~/heniochos-audits/letta-ai__letta-code`). `aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188` (clone `~/heniochos-audits/aaif-goose__goose`). Additional bounded docs screens and pins are recorded in §6 and sources below. No release/runtime compatibility is inferred from these source pins.  
**Confidence overall:** medium — exact source interfaces and accepted contract boundaries were read; all proposed Heniochos behavior below is design, not implemented or executed evidence.

## 1. Decision and scope

Integrate optimizers as bounded **proposers**. A proposer emits immutable candidate documents, screening specifications and provenance into I1 `Improve.propose`; it cannot mutate a live skill/memory store, edit native configuration, move a channel, issue standing decisions, promote, roll back or retire. The controller role in I1 §4.2 has model calls and **no exec capability**. Launching an already-admitted implementation is a host operation; it does not grant that implementation an optimizer-requested shell, interpreter, tool, child-launch or callback escape hatch.

This note owns three independently adoptable contracts: A, proposer execution and translation (§3); B, proposal evidence and acceptance-side validation (§4); C, evaluation admission and claim accounting (§5). I1 owns progression and decisions; E2 owns trials and statistics; E4 owns sealed evidence/integrity; E5 owns data/split/exposure governance; T3 owns funding and usage. These are dependencies through public interfaces, not mandatory adoption of the kernel (Q-20/Q-21).

K5 is an unaccepted concurrent draft and L2 is future at dispatch. Neither is relied on as a settled contract. Prompt/skill/memory binding and Python transport remain explicit release gates (§8). E4, E5 and S5 are accepted. Q-41, Q-48 and I1's invariant floor remain binding: enforced sandbox; first-write encryption with separate custody, destruction/zeroization and explicit plaintext export; no instruction, skill, memory or successful experiment becomes authority. Q-6/Q-47 constrain later package adoption; no package was installed here. No paid or local optimizer experiment, external memory write, Docker work or product implementation occurred. The STOP-PAID veto remains in place.

## 2. Findings and derivations

### F1 — DSPy exposes useful proposer seams, but its validation data is search data

**Claim:** At the pin, DSPy GEPA accepts separate instruction/code proposers and a metric-call cap; `compile(student, trainset, valset)` uses validation scores for candidate selection, so those scores cannot be Heniochos's independent S4 holdout evidence.
**Status:** VERIFIED for the inspected interface; the independence conclusion is a derivation.
**Evidence class:** inspected-code; derivation
**Evidence:** `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa.py#L399-L421` (metric, proposer, budget, threads); `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa.py#L545-L561` (train/validation roles and fallback); `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa.py#L96-L125` (lineages, validation scores, counts, best selection); `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L51-L67` (code-proposer signature), `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L147-L170` and `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L198-L205` (call sites). These are a narrow interface read, not a GEPA algorithm audit or release claim.
**Retrieved:** 2026-10-27T01:53:56Z (pinned raw files fetched); local reread bounded by the source log.
**Counter-evidence:** A separate `valset` exists and may improve search discipline; nevertheless it feeds selection. The source does not claim that `max_metric_calls` bounds every reflection, target, judge or provider call. Heniochos must measure those separately.
**Implication for the spec:** Map train and val to declared development subroles; retain parent indexes and exact candidate contents; use T3 admission outside optimizer hints; submit selected immutable candidates to I1.
**Outline delta:** EXTENDS OL-045, OL-068, OL-124 — optimizer interoperability needs an independent selection boundary, not a renamed validation set.

### F2 — Existing learning loops supply candidate mechanisms, not Heniochos promotion evidence

**Claim:** Hermes provides a restricted review fork and mutation records, while Letta provides reflection integration and a mod candidate-copy path; adapting them requires intercepting candidates before native store writes or integration.
**Status:** VERIFIED for the cited narrow paths.
**Evidence class:** inspected-code
**Evidence:** `NousResearch/hermes-agent@7f84237298f1:agent/background_review.py#L1088-L1114` (dispatch whitelist), `NousResearch/hermes-agent@7f84237298f1:agent/background_review.py#L1147-L1176` (review launch), `NousResearch/hermes-agent@7f84237298f1:tools/skill_ledger.py#L298-L323` (before/after/evidence; append failure does not stop mutation); `NousResearch/hermes-agent@7f84237298f1:hermes_cli/config_defaults.py#L1513-L1534` (curator inactivity/archive/consolidation controls); `letta-ai/letta-code@0c173edfa0ed:src/agent/memory-worktree.ts#L215-L245` (finalize status and transcript consumption), `letta-ai/letta-code@0c173edfa0ed:src/agent/memory-worktree.ts#L597-L623` (merge/conflict path); `letta-ai/letta-code@0c173edfa0ed:src/mods/learning-harness.ts#L39-L73`, `letta-ai/letta-code@0c173edfa0ed:src/mods/learning-harness.ts#L135-L162`, `letta-ai/letta-code@0c173edfa0ed:src/mods/learning-harness.ts#L2340-L2376` (assertions/options/early perfect stop/copy). `letta-ai/letta-code@0c173edfa0ed:src/tools/impl/external-coding-agent.ts#L55-L75`, `letta-ai/letta-code@0c173edfa0ed:src/tools/impl/external-coding-agent.ts#L98-L116` and `letta-ai/letta-code@0c173edfa0ed:src/tools/impl/external-coding-agent.ts#L234-L270` expose run options, effectful dependencies and command construction for the meta-harness seam (additional read window 2026-10-27T02:17:11Z–2026-10-27T02:17:19Z). P9 §5 is the accepted comparative synthesis; its full-project absence claim is not re-audited here.
**Retrieved:** 2026-10-27T01:51:35Z–2026-10-27T02:08:45Z (pinned-read window; WIP log).
**Counter-evidence:** Letta's copied mod must pass its report; Hermes can restrict tools and keep snapshots. These are valuable safeguards, but a mutation log, inactivity count or sibling winner does not establish a concurrent-incumbent holdout effect. Native write callbacks remain effectful.
**Implication for the spec:** Preserve provenance and candidate generation; replace write/merge/copy actions with proposal-data outputs. Curator archive or consolidation suggestions are `removal` or content-change proposals through I1, not automatic retirement based on inactivity.
**Outline delta:** CONFIRMS OL-045 — I2 supplies the proposer side of the accepted gap without claiming new efficacy measurements.

### F3 — Launch authority is distinct from the authority of the optimizer role

**Claim:** An admitted host can start a fixed proposer implementation without granting its controller permission to execute emitted source, run shell commands or move channels.
**Status:** VERIFIED as a design derivation; runtime enforcement unexecuted.
**Evidence class:** derivation
**Evidence:** I1 §§4.2/4.3/4.7 and §5.1: optimizer candidate documents, controller without exec, separate package route and non-relaxable invariants. If arbitrary Python callbacks or emitted Flex source can execute using the controller's host grants, the same role can acquire effects that I1 excludes. Therefore admission must cover the fixed implementation closure and enforce a narrow capability boundary independently of its callback code; unsupported execution requests refuse. DSPy's `build_program` rebinds Flex code (`stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L208-L239`), showing why directly invoking the stock path is not equivalent to inert proposal translation.
**Retrieved:** 2026-10-27T01:51:35Z–2026-10-27T02:08:45Z.
**Counter-evidence:** Python necessarily executes implementation code, and source-defined student evaluation may need an interpreter. That is not permission for a model to request arbitrary execution. Full Flex/meta-harness execution remains outside the no-exec optimizer role and needs the separately authorized lane in §3.3.
**Implication for the spec:** Refuse undeclared effect callbacks, dynamic source execution and hidden network/model clients; do not advertise drop-in full DSPy/Flex support before L2/X3 admission conformance.
**Outline delta:** EXTENDS OL-124 and OL-045 — Python integration must preserve the role boundary.

### F4 — Matched search cost needs a conserved study account and complete evidence coverage

**Claim:** Comparing candidate deployment costs alone cannot support an optimizer-efficiency claim when search, judges, failed proposals, retries, descendants or parallel exposure are omitted.
**Status:** VERIFIED as a design derivation.
**Evidence class:** derivation
**Evidence:** T3 §§3.2–3.4/4.1–4.3/5.1/7 define separate observed/estimated/enforced/billing facts, charge identities, once-only funding transfers, bounded reservations and price snapshots. E2 §§4.3–4.5 binds concurrent controls, cache order and reruns. Algebra: study usage is the union of disjoint charge identities across search, subjects, scoring and infrastructure; counting a transferred reservation again double charges, while omitting a failed attempt understates resource use. A cost difference with missing coverage has no exact matched-cost interpretation.
**Retrieved:** 2026-10-27T01:51:35Z–2026-10-27T02:08:45Z.
**Counter-evidence:** A deployment-only estimand is useful if explicitly labeled and evaluated under matched trial envelopes. It does not measure amortized optimizer return; independently capped budgets also do not imply equal realized spend.
**Implication for the spec:** Bind a finite study root, preserve purpose and charge coverage, publish deployment and all-in search economics separately, and keep unknown exposure held rather than entering zero.
**Outline delta:** EXTENDS OL-068 — predeclare the economic estimand and budget axis.

### F5 — Renaming a lineage or holdout does not restore independent evidence

**Claim:** Candidate and dataset lineage accounting must survive aliases, revisions, merge candidates and holdout refresh, with one query charged per candidate-versus-incumbent metric family.
**Status:** VERIFIED as a design derivation; adaptive generalization is not proved.
**Evidence class:** derivation
**Evidence:** I1 §3.7; E5 §4.4 and §6.3; E4 §3.4. A parent score can influence every descendant candidate; moving that descendant to a new identifier cannot remove the information it received. Similarly, split-seed rotation on previously exposed groups leaves their information available. E5 requires fresh unexposed groups and non-resetting counters, while I1 requires current-incumbent S4 evidence and a development-to-holdout gap check.
**Retrieved:** 2026-10-27T01:51:35Z–2026-10-27T02:08:45Z.
**Counter-evidence:** Aggregate-only feedback limits disclosure but is still adaptive information. The default twenty queries is a governed cap, not a theorem guaranteeing valid arbitrary adaptive search. E5 explicitly preserves that limitation.
**Implication for the spec:** Register adaptive-use policy, bounded queries and candidate ancestry; refuse repeated favorable peeking; retain original OBS-I1-003 open with gap estimates and queries per promotion as its required evidence.
**Outline delta:** EXTENDS OL-045/OL-068 — independence and query spending are first-class constraints.

### F6 — Fixture success, development utility and eligible promotion are different assertions

**Claim:** Deterministic contract fixtures, stochastic development comparisons, confirmatory holdout verdicts and harm-only canary stops must remain separately identified evidence classes and consumer permissions.
**Status:** VERIFIED as a design derivation.
**Evidence class:** derivation
**Evidence:** E1 §6.1/6.3/6.6 separates scoring, instrument failure and validation; E4 §§4.2/4.3/5.2 separates analysis, fresh execution, integrity and oracle validity; E5 §6.2/6.3 separates fixtures, fixed-horizon promotion and monitoring; S5 §§4.1–4.2/7.1–7.3 requires untrusted provenance and independent effect evidence. A source read establishes a mechanism; a fixture exercises a bounded contract; neither supplies independent task-distribution trials. Likewise a critic saying an effect occurred is not a receipt from the effect boundary.
**Retrieved:** 2026-10-27T01:51:35Z–2026-10-27T02:08:45Z.
**Counter-evidence:** Mandatory deterministic safety failures can suspend immediately under I1; they need no favorable statistical verdict. This containment action cannot establish general effectiveness or authorize promotion.
**Implication for the spec:** Keep raw effect receipts, oracle validation and canonical outcomes separate; a mutable candidate cannot change the scorer, holdout, decision rule or oracle against which it is judged.
**Outline delta:** CONFIRMS OL-007 and EXTENDS OL-045/OL-068.

## 3. Part I2-A — bounded proposer executor and adapters

### 3.1 Responsibility, alternatives and standalone contract

This part runs a **fixed, admitted algorithm** with bounded development access and mediated model calls. It records all candidate attempts and returns documents; it neither evaluates arbitrary emitted code nor owns evaluation instruments. Alternatives: direct native self-modification (reject, F2/F3), reimplement every optimizer (reject as unnecessary coupling, F1), or treat externally reported winners as promoted (reject, F4–F6). Choose a narrow public protocol that can translate existing proposal hooks and decline unsupported behavior.

TypeScript-flavoured pseudo-signatures, not implementation:

```ts
interface ProposerImplementation {
  id: string; implDigest: Digest; closure: AdmittedClosureRef;
  protocol: 'heniochos/proposer@1'; config: Digest;
  supportedKinds: DataCandidateKind[]; capabilities: ProposerCapabilities;
}
interface SearchRegistration {
  id: Digest; principal: PrincipalRef; controller: RunRef;
  implementation: ProposerImplementation; target: ChannelRef; base: ArtefactRef;
  sourcePlan: Digest; development: DevelopmentViewRef;
  adaptivePolicy: Digest; candidateSelectionRule: Digest;
  allocation: StudyFundingRef; limits: SearchLimits;
  seeds: SeedManifestRef; holdoutAllocation: HoldoutAllocationRef;
}
interface SearchLimits {
  maxCandidates: UInt; maxProposalAttempts: UInt; maxModelCalls: UInt;
  maxDevelopmentQueries: UInt; maxParallelRequests: UInt;
  maxCandidateBytes: UInt; maxEvidenceBytes: UInt; deadline: Instant;
  budget: BudgetConfigRef; maxToHoldout: 1 | 2 | 3;
}
interface ProposerPorts {
  development: BoundedDevelopmentReader; // current recipient/purpose authority; no holdout reader
  model: MediatedModelClient;             // exact route/model + finite request admission
  screening: ScreeningRequestWriter;      // emits E2 data; external trusted scheduler decides
  candidates: CandidateDocumentWriter;    // scoped append-only store, no live pointers
  feedback: GateDecisionReader;           // predeclared aggregate shape only
}
interface ProposerExecutor {
  admit(registration: SearchRegistration, current: AdmissionContext): Admission | Refusal;
  start(admitted: Admission, ports: ProposerPorts): SearchHandle | Refusal;
  resume(id: SearchId, fence: Generation): SearchHandle | Refusal;
  cancel(id: SearchId, by: CancellationAuthority): ClosureReceipt;
}
interface ProposerStep { // resumable opaque state is inert, schema-bounded data, never pickle
  sequence: UInt; prior: Digest; candidates: CandidateDraftRef[];
  requests: ScreeningSpecRef[]; checkpoint: EncryptedArtifactRef;
  consumedDevelopment: ExposureReceiptRef[]; charges: AccountingCursorRef[];
}
```

No `exec`, arbitrary function deserialization, generic tools, shell, live-store writer, channel writer or `Improve.promote` appears in these ports. `screening` queues a request; a host evaluator runs an admitted plan under separate authority/account. The optimizer cannot supply a callback that the evaluator invokes in its privileged process. A private Python callback with broader access violates this contract even if it uses the same method names.

Standalone adoption: an existing team supplies its own durable journal, content/custody store, budget meter and evaluator queue; it implements these public ports and sends the resulting I1 proposal to the standalone gate. No Heniochos agent/kernel, scheduler product or native memory store is required. A volatile/mock executor is fixture-only. If imported identities or budget enforcement are declared rather than verified, I1's advisory-only assurance blockers remain visible.

### 3.2 Concrete source-to-proposal mappings

| Source seam actually read | Adapter mapping | Boundary and refusal |
|---|---|---|
| DSPy `instruction_proposer(candidate, reflective_dataset, components_to_update) → dict[str,str]`; `GEPA(metric, max_metric_calls, reflection_lm, instruction_proposer, code_proposer, num_threads)`; `compile(student, trainset, valset)` (F1) | Freeze component map and base plan; each changed instruction becomes a content-addressed prompt/overlay candidate with input, component-path and parent lineage. Reflective examples come only from the registered development view. The metric callback requests trusted E2 development scoring and returns bounded score/feedback with cause/coverage sidecar. Both trainset and valset are development roles. | The metric-call hint does not replace independent model/judge/call/token/time accounting. Stock `compile` may evaluate arbitrary student/Flex code; it is **not** admitted wholesale by this mapping. Use a fixed admitted wrapper/evaluator boundary, or refuse `unsupported_execution_lane`. |
| DSPy `CodeProposalFn(candidate, reflective_dataset, components_to_update, task_descriptions, context_blurbs) → dict[str,str]` (F1/F3) | Preserve generated source as inert encrypted evidence with language, content/tree digest and source restrictions. A data-only translation may propose an expressible declarative definition; changing semantics requires a new digest and tests. | Code strings never become prompt text that silently enables execution. The optimizer role cannot call `build_program`, a code interpreter or new tools on them. Full Flex execution/package adoption uses §3.3 and remains gated. |
| Hermes `_run_review_fork` with `_review_tool_whitelist`, and `append_entry(action, skill, before, after, actor, evidence)` (F2) | Supply an authorized immutable transcript snapshot; turn would-be memory/skill mutations into draft operations against a pinned store/tree. Preserve before/after and author run. Usage/staleness signals can nominate a removal/consolidation hypothesis. | Do not run native review against a production home/store or rely on its optional mutation ledger as the gate. If side effects cannot be intercepted independently, import a previously exported candidate as untrusted data only. Curator age/use counts do not authorize retirement. |
| Letta `ReflectionMemoryWorktreeFinalizeResult`, transcript-consumption predicate; `RunModLearningOptions` and `ModLearningSpec` (F2) | Export worktree head/tree, base and reviewed-input digest as candidate evidence; keep conflicts/dirty/uncommitted outcomes distinct. Map declared mod assertions to a **proposed screening spec**, validated by the trusted evaluator owner. | Do not invoke automatic merge/recompile, `promoteToPath`, `commandRunner`, unconstrained `env` or emitted mod loader. A source-code mod is not an optimizer document kind. Agent-authored worktrees retain I1 `proposer.class: agent`, full authoring-enforcement evidence and separate package route where relevant. |
| Letta meta-harness `ExternalCodingAgentRunOptions` and `buildExternalCodingAgentCommand(options) → {executable,args,stdin?}`; effectful `runProcess`/`runCodexTurn` dependencies (F2). General meta-harness selection loop becomes plan/overlay/profile/budget documents | Each target run has an immutable resolved plan/implementation/model/profile/environment and funding receipt. Controller owns selection state; evaluator owns trials. All candidates enter I1 irrespective of whether proposed by model reflection, search or a human. | No hosted process launch capability is handed to the optimizer. Map prompt/model/session/workspace selections to a declared participant plan; refuse inherited process/env/secret-resolution callbacks. Hosted evaluations are requests to the existing admitted hosting/evaluation composition, with declared fidelity. No shell callback, direct native configuration edit or hidden child spend. |

DSPy's failure-score convenience is not a canonical outcome mapper: `_make_evaluation_batch` substitutes `failure_score` for missing raw scores (`stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L301-L310`). The sidecar retains subject/instrument/infrastructure/policy causes, all attempted cases and retries; a missing metric cannot be silently imported as subject failure. Development algorithm compatibility may use a documented sentinel to continue search, but E2 evidence retains the original missing outcome and cannot promote on the sentinel.

### 3.3 Executable proposals and missing-contract gates

The no-exec role can emit source **as evidence**, not make a `package` candidate under `proposer.class: optimizer` (I1's closed list omits package). A principal may separately authorize an agent authoring/build lane, whose new run takes that source as untrusted input, verifies the full closure under S6, and submits its own correctly typed I1 proposal with the original optimizer lineage linked. This is a new authority decision and funding allocation, never an implicit cast of an optimizer into an agent. No such lane is authorized or executed in this research unit.

A host's fixed Python implementation must have a declared environment/closure, no ambient credentials, no hidden filesystem/network escape, bounded protocol frames, and independent model/budget/effect mediation. Merely putting `python` in a sandbox does not prove that emitted code cannot reach its ports. L2 must define the bridge and demonstrate the separation, cancellation, replay/idempotency and fail-closed enforcement; X3 must reconcile this against I1 before full Flex or arbitrary Python student support is claimed. Until then support is **data/proposal interoperability**, and execution admission refuses unsupported paths. K5's loader must bind learned artifact closures into compiled plan identity, treat text as untrusted and recheck current revocation; draft details are not assumed.

### 3.4 State, producers, failure, authority and resources

```mermaid
stateDiagram-v2
  [*] --> Registered
  Registered --> Refused: closure or limits or role unsupported
  Registered --> Admitted: current admission and funding
  Admitted --> Searching: fixed implementation launched by host
  Searching --> Searching: bounded development query or proposal attempt
  Searching --> Checkpointed: durable candidate and accounting cursor
  Checkpointed --> Searching: same fence and registration
  Searching --> Submitted: immutable documents sent to I1
  Searching --> Stopped: cap cancellation revocation or outage
  Stopped --> Closed: reconcile receipts and retained unknown holds
  Submitted --> Closed: search ends without channel authority
```

Principals register implementations and finite allocations; development services produce authorized views; model brokers produce usage; adapters produce candidate attempts; I1 consumes validated proposals. Each accepted attempt emits proposed `optimizer.search.registered`, `optimizer.attempt.recorded`, `optimizer.development.exposed`, `optimizer.candidate.sealed`, `optimizer.checkpoint.recorded`, `optimizer.search.stopped` or `optimizer.search.closed` facts with qualified EventRefs. These are proposed shared-schema additions for X1, not implemented event families.

Crash recovery uses the same operation identity, fence, candidate digest and exposure receipt; no ambiguous model call is retried as though free. An invalid candidate remains a recorded failed attempt. Missing content, changed implementation, stale base, revoked access or exhausted budget stops new dispatch. Unknown external completion retains its T3 hold and R3-style recovery requirement; a checkpoint is not evidence of provider-side rollback. Inputs are marked consumed only after I1 promoted or rejected the proposal, per I1 §4.7; HOLD/stale does not consume them. Reusing them remains development exposure, never fresh holdout.

Current content.read/export is checked before decrypt, enqueue and every model/critic handoff; route/model/recipient changes need new authority. Q-48 covers proposals, summaries, checkpoints and failures from first persisted write. Captured input restrictions propagate through all descendants under S5/E5; promotion does not endorse or declassify them. Accepted pointers freeze at run compile and remain stable on resume, while current revocation/erasure may refuse use; retention for historical identity is not permission to execute revoked code.

Resource envelope includes candidate bytes/count, dependency nodes, journal/closure bytes, development queries, model calls/tokens, external request slots, deadlines and fixed-implementation compute. Numeric defaults beyond I1's existing query limits are workload policy, not unmeasured promises. T3 counts additive work, gauges and deadlines by their own algebra; optimizer-generated options cannot enlarge any enclosing allocation.

### 3.5 Acceptance, tier and theses

| Layer | Required evidence; status in this note |
|---|---|
| engineered | Public data-only protocol, closed capability list, source mappings, finite limits and typed refusals above; designed here. |
| fixture-verified | Later tests inject an exec callback, native store mutation, malformed frame, escaped path, stale fence and revoked content; independent receipts must show refusal with no forbidden effect. Crash/retry must preserve one attempt/charge/exposure identity. **Not run.** |
| live-executed | Later admitted Python/DSPy and text-learning adapters operate only through public ports, with all broker/child/scorer usage reconciled; full Flex additionally needs the separately authorized lane. **Not run.** |
| public | Publish bounded adapter conformance, exact supported versions, declaration gaps and standalone example after those tests. **Not claimed.** |

Tier hypothesis: C2 proposer interface/text adapters in the C2 build round; full Flex/package and arbitrary meta-harness code remain conditional, not automatic C2 commitments. T1/T2/T7 support structurally; T4 supports only declared hosting requests; T9 weakens until Python/native isolation is demonstrated; T10 weakens if these optional parts are pulled into C0.

## 4. Part I2-B — proposal evidence and acceptance-side validation

### 4.1 Responsibility, alternatives and standalone interface

This part seals a proposed change and proves what it claims to reference. It does not trust a proposer-supplied `passed` flag or assign promotion eligibility. Alternatives are a free-form patch plus reported score (insufficient identity/coverage, F1/F4), importing a compiled or pickled optimizer object (executable authority risk, F3), and a versioned document/evidence closure (chosen, I1/E4). The validator is deterministic over admitted schemas, immutable artifacts and explicit current-policy inputs. It never runs candidate code while parsing.

```ts
interface CandidateEvidence {
  schema: 'heniochos/optimizer-evidence@1'; id: Digest;
  candidate: ArtefactRef; body: EncryptedArtifactRef; tree?: ArtifactTreeRef;
  base: ArtefactRef; target: ChannelRef; proposer: ProposerRef;
  search: Digest; attempt: AttemptRef; parents: CandidateId[];
  origin: { authorRun: RunRef; sourcePlan: Digest; inputsManifest: Digest;
            sourceHeads: QualifiedSourceCut[]; transformations: TransformReceiptRef[] };
  closure: { implementation: Digest; config: Digest; schemas: Digest[];
             sourceData: DatasetVersionRef; splitPolicy: Digest; developmentRoles: Digest[];
             judge: ScorerClosureRef; profile: Digest; modelRoutes: Digest;
             prices: Digest; analysis: Digest; selectionRule: Digest;
             environment: Digest; dependencies: ClosureManifestRef };
  security: { labels: FlowLabelRef; custody: ScopeRef; exposure: ExposureManifestRef;
              availability: AvailabilityRef; authoringEnforcement: EnforcementRef };
  searchEvidence: { allAttempts: AttemptManifestRef; accounting: AccountingCutRef;
                    screeningResults: ExperimentResultRef[]; missing: MissingEvidence[] };
  proposal: ChangeProposalInput; // original I1 shape; no alternate promote method
}
interface ProposalEvidenceValidator {
  validate(input: CandidateEvidence, deps: ReadOnlyValidationDeps): ValidationReport;
  seal(input: CandidateEvidence, expected: SourceGenerations): EvidenceReceipt | Refusal;
  toI1(receipt: EvidenceReceipt): ChangeProposalInput | Refusal;
}
interface ValidationReport {
  inputDigest: Digest; policyDigest: Digest; loaderVersions: Digest[];
  checks: CheckResult[]; outcome: 'ready-for-I1' | 'incomplete' | 'refused';
  blockers: ('malformed'|'digest_mismatch'|'missing_closure'|'base_changed'|
    'unsupported_kind'|'executable_payload'|'instrument_mutation'|'coverage_gap'|
    'expired_authority'|'content_unavailable'|'scope_widening'|'lineage_unknown')[];
}
```

Standalone adoption: use the validator over an exported prompt/skill tree and a team's existing experiment receipts. Its public read-only loaders and content store establish exact closure; it returns an I1 input, not an admitted runtime object. A caller without identified execution, complete budget evidence or independent oracle evidence receives `incomplete` or a limited advisory artifact; no hidden kernel database or private compiler callback is necessary.

### 4.2 Acceptance-side rules and immutable records

1. **Byte and type closure.** Recompute canonical document, body and tree digests; validate schema version, size/depth/count limits, component keys, declared kind and loader expectations. Reject traversal, links outside the declared immutable tree, special files and conflicting aliases. Identity is `(qualified origin, digest, schema)`, not an optimizer label or mutable file path. Never trust the author's asserted diff; the receiving side computes it against the resolved base.
2. **All changed inputs.** Bind source plan, candidate configuration, implementation/dependency/runtime closure, requested/actual model route, profile/rules, dataset/revision/group assignments, development roles, scorer/judge/rubric/reference/oracle versions, price snapshot and analysis/selection policy. `absent(reason)` is explicit, not silently current/latest. Candidate text and skill resources are content-addressed; executable references have independent admission identities. E4's full evidence manifest governs sealing rather than an I2 shorthand omitting scorer or environment dependencies.
3. **Instrument immutability.** Candidate changes to tasks, protected expected answers, graders, decision rules, holdout assignment or budgets that relax the invariant floor refuse. A proposer may suggest a new research instrument as data to its principal; that cannot retroactively repair the candidate's evidence or enter the same fixed confirmatory comparison.
4. **Ancestry and inputs.** A candidate has stable identity plus all parents, including recombinations, source snapshots, trial feedback and imported summaries. Alias or recomputation with identical bytes cannot erase exposure. All attempt IDs survive even if no valid candidate was produced; missing output and refused drafts still consume their actual search resources. The identity of an external source is not proof its claimed outcomes are true.
5. **Security closure.** Imported instructions/skills/memory and reflective examples remain untrusted. S5 restrictions join through every derivation; a schema pass cannot endorse prose. Cross-scope promotion is a content export needing principal authority. Current content/custody generation checks and erasure edges cover intermediate caches and checkpoints, not just the final candidate. Separate store/custody and first-write encryption are mandatory.
6. **Current receiving-side checks.** Validate at submission and again at the I1 acceptance/channel boundary with current loader, admission and revocation state. A former valid signature cannot authorize revoked content or code. Base movement yields stale candidate, never implicit rebase; a new base or semantic translation creates a new proposal/analysis registration and spends any newly exposed holdout query.
7. **No side-effectful validation.** Check documents as data. Unrecognized executable payload or a package-kind optimizer proposal refuses with the route described in §3.3; no dynamic import, native `apply`, merge, interpreter evaluation or callback occurs as a parse/validation side effect. Principal-edit records remain separately labeled `basis: principal-edit`, with no evaluated-promotion claim.

Records contain qualified EventRefs and protected content handles, not raw transcripts or secrets. Proposed events: `optimizer.evidence.validated`, `optimizer.evidence.sealed`, `optimizer.proposal.submitted` and `optimizer.proposal.refused`; each includes operation id, source generations, input/policy digest, bounded result and links to I1's canonical proposal event. Do not create a second canonical promotion record.

### 4.3 State, failure, resources and acceptance

```mermaid
stateDiagram-v2
  [*] --> Received
  Received --> Refused: malformed forbidden or executable
  Received --> Incomplete: missing evidence or availability
  Received --> Validated: deterministic closure checks
  Validated --> Sealed: atomic generation check and encrypted publication
  Validated --> Refused: source revoked or changed
  Sealed --> Submitted: I1 propose receipt
  Submitted --> Stale: base or current admission changed
  Stale --> Received: new proposal and registration
```

Adapters produce evidence; content/custody and dataset services supply availability and restrictions; trusted loaders/validator compute reports; I1 consumes submitted inputs; E4 exports authorized sealed views. Duplicate same operation+digest returns the receipt, while changed bytes conflict. Publication and provenance edges serialize with source freeze; interrupted writes stay invisible or recover under the same operation. A missing dependency never selects a newer one. Invalid/missing evidence remains readable only under its current source restrictions.

Validation is bounded by manifest bytes, node count and total tree size; large content is referenced/chunked, not copied into each event. It reserves journal, encrypted-content and closure capacity before publication. CPU and storage expectations are linear scans/hashes of the admitted closure plus schema validation, a design sizing argument, not measured latency. Collection and parsing cannot consume unbounded diagnostic output. No fixture or performance measurement occurred here.

| Layer | Acceptance criterion; current status |
|---|---|
| engineered | Complete immutable evidence schema, deterministic accepting-side checks and standalone conversion to I1; designed. |
| fixture-verified | Later mutate each binding, parent, linked file, scorer, generation and kind; independent expected outcomes must match typed refusal. Duplicate delivery must not duplicate proposal or query. Encrypted staging/erasure tests must include checkpoint copies. Not run. |
| live-executed | A real imported learned artifact passes current loader/trust checks, resolves only for a new run and refuses after revocation; a malformed/executable import has zero unintended effect. Not run. |
| public | Publish the supported schemas/loss manifest and raw authorized conformance receipts, without protected content or holdout membership. Not claimed. |

Tier: C2 evidence adapter and learned-artifact intake, using existing C0/C1 custody/ledger primitives. T1/T2/T5/T6/T7 support structurally; T9 is conditional on actual importer/loader conformance. K5/L2/X1/X3 gates remain open (§8).

## 5. Part I2-C — evaluation admission and matched-budget skepticism

### 5.1 Responsibility, alternatives and independent interface

This part registers what search may learn, allocates study resources and submits evaluation requests that E2/I1 can independently admit. It does not implement a replacement statistical engine, oracle, dataset splitter or promotion gate. Reject the optimizer's highest validation score as confirmation (F1), historical benchmark numbers as the incumbent (E2 §5.1), and “same model budget” without complete accounting (F4). Choose predeclared matched controls, fixed confirmatory plans and bounded aggregate feedback under E5's exposure ledger.

```ts
interface OptimizationStudy {
  id: Digest; purpose: 'development' | 'optimizer-comparison';
  targetPopulation: Digest; taskLineagePolicy: Digest;
  sourceCandidate: ArtefactRef; searchArms: SearchArmSpec[];
  adaptiveUse: { developmentReuse: Digest; feedbackSchema: Digest;
                 maxCandidates: UInt; selectionRule: Digest;
                 holdoutFamilies: Digest[]; maxToHoldout: 1 | 2 | 3 };
  controls: { concurrentIncumbent: ArtefactRef; heldTaskModelHarness: Digest;
              allowedFactors: Digest; scheduleAndCachePolicy: Digest };
  funding: StudyFundingRef; prices: Digest; analysis: AnalysisPlanRef;
  outcomeScope: 'candidate-deployment' | 'optimizer-all-in';
}
interface EvaluationAdmission {
  screen(request: RegisteredDevelopmentRequest): ScreeningReceipt | Refusal;
  nominate(input: { candidate: CandidateEvidenceRef; selectionReceipt: Digest;
                    hypothesis: FailureHypothesis; exposure: ExposureManifestRef }):
    I1SubmissionReceipt | Refusal;
  feedback(query: AuthorizedAggregateQueryRef): GateDecision | Refusal;
  reconcile(study: Digest, cuts: AccountingAndExposureCuts): StudyCoverageReport;
}
interface StudyCoverageReport {
  sourceCuts: QualifiedSourceCut[]; attempted: UInt; candidateLineages: Digest;
  development: DevelopmentSummaryRef; holdout: AuthorizedAggregateSummaryRef;
  funding: { subject: AccountRef[]; judge: AccountRef[]; search: AccountRef[];
             studyRoot: AccountRef; complete: boolean; missing: MissingEvidence[] };
  conclusions: { deployment: EvidenceEligibility; optimizer: EvidenceEligibility };
}
```

Standalone adoption: a team can run its existing proposer and evaluator under these public registration/funding/exposure interfaces and pass E2 result references to I1's pure gate. When its external process cannot attest identities, full usage or isolation, the result stays externally reported/advisory with the I1 assurance blockers; a nicer imported chart cannot upgrade it. Eligibility is recomputed from evidence, never copied from the optimizer's JSON.

### 5.2 Two comparisons, predeclared before search or confirmation

**Candidate deployment:** compare one frozen candidate with the **concurrent incumbent**, same task population, paired case blocks, model/provider/profile/harness/environment/effective envelope except the declared candidate factor. A model or harness change is an explicit experimental factor and changes the claim; it is not attributed solely to prompt optimization. E2 randomization and cache-state recording apply, including known hosted fidelity limits. Deployment success/cost excludes search only when the result explicitly says so.

**Optimizer effectiveness:** compare optimizer strategies at equal predeclared search allocations and the same source candidate, development population/access policy, model/harness options, selection opportunities and confirmation allocation. Include an unchanged-incumbent arm and an appropriate no-optimizer/simple-search or no-skill control. Publish **all** registered budget/optimizer/task cells, failures and seeds, not the budget where an optimizer looks best. Candidate siblings are correlated search output; they do not replace independent optimizer campaigns or E2 case-level units. The general optimizer-effectiveness claim needs an accepted hierarchical/campaign design and X3 analysis admission; the candidate's own S4 test alone does not establish it.

Predeclare target estimand, metric direction, guards/MDE/margins, task/lineage groups, search seeds, maximum candidates and failed proposal attempts, permitted development feedback, query allocation, finalist selection, reuse policy, fixed confirmation horizon and exhaustion behavior. Changing any of these after feedback creates a newly labeled exploratory study or a fresh independently admitted plan; it cannot repair the old confirmatory claim. Model seed support is recorded, never assumed.

E2's fixed-horizon K≥2 and planned power≥0.8 floors, declared Holm family, missingness/drift guards and concurrent incumbent remain necessary. A single favorable run, marker pass, code fixture or best sibling cannot promote. S5r1 F2 qualifies ordinary Wilson: adaptive attempts and fractional within-case means are not IID Bernoulli trials. X3 must admit a justified case-aware interval method for affected rates before nominal coverage claims; this note neither chooses a universal replacement nor alters E2's existing paired-difference procedure.

### 5.3 Exact T3 cost, coverage and funding obligations

The total all-in economic view is the union of original charge identities for **search/reflection + development target evaluations + confirmation subjects + verifier/judge work + failed/retried/cancelled attempts + controller/host/storage/network/cleanup costs**. Preserve separate deployment cost, search cost, confirmation cost and declared amortization horizon. A claimed break-even deployment count is an assumption-based calculation with uncertainty and all included/excluded categories, never an observed universal gain.

| Concern | Required T3 evidence and admission |
|---|---|
| Parent and descendant work | Finite study-root account; reserve before dispatch, then transfer the same reservation to each controller/trial/scoring run. Each charge has one effective funding owner. Inclusive parent totals union descendants once; do not sum them again. Judges have separate subject-independent ceilings within the same all-in study root. |
| Search calls and failures | Reflection, proposal repair, reranking, target trials, verification, retries, provider failures and tool-internal models each retain attempt/call identity and purpose. `max_metric_calls`, generations or accepted-candidate count alone is insufficient. Failed pre-dispatch drafts have diagnostic counts; actual invoked calls still charge even when no candidate or score survives. |
| Tokens and caching | Preserve inclusive input, disjoint cache read/write/TTL classes, output including reasoning and iteration inclusion. Missing is not zero. A served response has source-charge provenance and proof of no new billable model call; fresh cache-service/local costs remain separate. Preflight cannot assume warm caches for a hard ceiling. |
| Prices and observed spend | Exact T3 decimal/currency/rounding; immutable request-wide tier, route/upstream, modifiers and tariff-bound identity. Reported, estimated, billing and enforced amounts remain distinct with missing/unknown coverage. Free credit does not make list-price consumption zero. Unpriced/unsupported strict enforcement refuses. |
| Parallel exposure | Independent permits and full in-flight funding across all descendants. T3 §5.3 uses the sum of unreserved finite worst-case exposures; fully reserved leases are not added again. Unbounded estimator/stop/tariff exposure cannot satisfy a strict matched-budget claim. Timeout/grace is not proof a subprocess/provider stopped. |
| Completion and correction | Canonical cursor/CAS accounting; unknown components retain holds, even after controller terminal. Late evidence/corrections link original charge and cannot resurrect an exhausted run or mint call-count credits. Closure reserve covers failed/cancelled operations and cannot fund more search. |
| Economic comparability | Publish source coverage and actual realized spend alongside admitted ceilings; equal maximum budget does not imply equal consumed cost. Every arm's baseline and final evaluation accounting appears in the all-in study, including unsuccessful campaigns and shared costs with an explicit allocation rule. |

No monetary numeric estimate is offered: model routes, workload, token bounds, parallel exposure and accepted implementation are not instantiated. This is a source/design unit with no paid calls. Research-session inference cost is unmeasured, not zero.

### 5.4 Development access, holdout reuse and freshness

A development capability binds exact dataset/revision, disjoint lineage groups, permitted fields and feedback, consumer identity/digest, recipient/model route, count/byte limits, purpose, expiry and content generations. Use bounded views and opaque group handles, not arbitrary queries across all run traces. The optimizer may inspect authorized development failures, but E5 evaluation-only/holdout/canary/unknown-origin taints and source export restrictions survive transformations. Development access is not blanket training permission, and training/fine-tuning remains out of scope.

Keep a candidate DAG and exposure ledger at the qualified principal/study/dataset-epoch level; record aliases, revisions, imported ancestors and multi-parent recombinations. Exact hashes prove byte identity only; semantic task lineage review catches paraphrases, corrections, forks and source overlap. Unknown lineage is quarantined from confirmation rather than declared disjoint. Family identifiers are registered to their actual candidate/incumbent/metric-family inputs, not freely minted by a plugin.

The E5 gate reserves before any evaluator access: one candidate-versus-incumbent comparison for one registered metric family is one query. Multiple candidates cost multiple queries even inside one batch. Keep I1's default `maxToHoldout=1`, maximum 3, quarter-budget proposer/optimizer allocation and default 20 queries per epoch as **existing proposed policy defaults**, not a new statistical guarantee. Reusing groups through a new plugin name, run, dataset alias, revision or split seed does not reset capacity or exposure. Same operation/plan is idempotent; changed candidate/analysis is a new admissible query. Unknown/interrupted disclosure stays held/spent unless authoritative proof establishes no evaluator access or output.

The proposer receives only I1's aggregate gate decision and permitted E2 estimates, intervals, counts and development-gap summary, in a fixed precision/shape. No per-case reward, task identifier, content ref, membership count-by-filter, sample hash, trace, path or failure detail leaks back through logs, callbacks, exceptions, exports or shared caches. Authoritative raw evidence can remain sealed to the evaluator under E4; independent reanalysis is unavailable to a proposer lacking that scope, and an attestation is labeled as such.

Refresh requires a separately reviewed, bounded cohort of **new unexposed lineage groups**, a new assignment/version/epoch, population/stratum and overlap review, carried-forward taints and all previous query history. Insufficient fresh groups returns HOLD; a better score distribution or retirement alone cannot restore freshness. Retired holdout inspection is separately authorized and forever exposure-marking, not a source of future fresh confirmation or training eligibility.

### 5.5 Admission, transitions, failures, authority and acceptance

I1 receives exact candidate/base/registration/rule/analysis/experiment refs. Eligible S4 evidence must meet every I1 §3.6 validity and assurance floor: confirmatory declared family, K≥2, adequate power, registered-before-start exact plans/rule, identified matched cells, verified budget, no truncation/missingness/drift/interim/knob-effect block, fresh unspent holdout, no holdout-gap block and current incumbent. A continuation-given-prefix result cannot justify a whole-run channel move. Hosted comparability annotations may require a principal; neither an optimizer nor a standing decision bypasses that condition.

Regression fixtures admit bounded contracts only. Development outcomes guide search only. Fixed-horizon S4 evidence can support an I1 decision. Canary monitoring can support harm-only halt/suspension under its own rule; it cannot stop early for favorable promotion. Rollback/retirement and standing decisions remain I1 principal actions. A candidate cannot lower evidence, safety or spending floors to achieve eligibility.

```mermaid
stateDiagram-v2
  [*] --> StudyRegistered
  StudyRegistered --> Development: finite allocation and admitted view
  Development --> Development: bounded adaptive search
  Development --> FrozenCandidate: declared selection rule
  FrozenCandidate --> I1Screening: proposal and hypothesis registered
  I1Screening --> Held: stale base insufficient evidence or unsafe closure
  I1Screening --> QueryReserved: independent confirmation admitted
  QueryReserved --> QuerySpent: evaluator access or result disclosure
  QueryReserved --> Held: unknown access retains reservation
  QuerySpent --> Ineligible: any validity assurance or gap blocker
  QuerySpent --> EligibleEvidence: all fixed-horizon conditions satisfied
  EligibleEvidence --> I1PrincipalDecision: evidence only
  Held --> Development: new permitted search without reset
```

Development stores and brokers produce evidence; the trusted evaluator and exposure service admit queries and seal outcomes; the pure admission report is consumed by I1, not a channel writer. Proposed events `optimizer.study.registered`, `optimizer.selection.recorded`, `optimizer.evaluation.requested`, `optimizer.coverage.recorded` link existing E2/I1/T3 events. Holdout consumption remains E5/E2 canonical evidence rather than a second optimizer-owned counter. Crash or timeout preserves query/charge holds; unavailable raw evidence produces incomplete coverage, never a favorable substitute. Refusal diagnostics have bounded non-enumerating shape.

| Layer | Acceptance criterion; status |
|---|---|
| engineered | Separate economic/causal estimands, finite resource and adaptive-use plan, lineage/query accounting and exact I1 eligibility handoff; designed. |
| fixture-verified | Later mutant fixtures reset alias counters, omit failed calls, double-count transferred charges, leak per-case errors, change scorer/model/base, replay a query receipt or attempt early success. Independent expected balances, exposures and gate decisions must reject each invalid claim. Not run. |
| live-executed | Real admitted optimizers produce development and S4 estimates, gap flags and exact query counts per promotion under concurrent controls and full accounting. Original OBS-I1-003 required evidence remains unmet. Not run. |
| public | Publish complete registered cells, failures, budget/coverage limits and permitted aggregate results; no selected favorable budgets or undeclared external claims. Not claimed. |

Tier: C2 optimizer/evaluation admission in the C2 build round after E2/E4/E5/I1/T3 integration; full optimizer-method effectiveness and imported executable lanes require X3/X4-approved plans. T1/T3/T6/T7/T8 support as a designed mechanism; T5 supports keeping profile-rule removal evidence distinct; T9/T10 weaken on unresolved Python enforcement and total scope. No measured competitive advantage is claimed.

## 6. Bounded research-row screen and discovery dispositions

### F7 — The four research-row names resolve to different kinds of systems

**Claim:** The identified Prime Agent and DGM projects describe self-modification mechanisms, while the identified OpenHarness and AIOS projects describe general harness/platform infrastructure; none receives an efficacy or enforcement endorsement from this docs-only screen.
**Status:** PARTIALLY VERIFIED — exact repositories and the cited documentation were read; runtime behavior and broad coverage were not audited.
**Evidence class:** official-docs; vendor-claim; derivation
**Evidence:** The pinned primary README URLs in the table below, fetched directly; reported self-improvement is a vendor claim, and the dispositions are this note's design judgment. The landscape §2 research row explicitly names HKUDS OpenHarness; other names are resolved here to the specific primary projects below, not to every similarly named project.
**Retrieved:** 2026-10-27T02:01:01Z (README reads); 2026-10-27T02:01:15Z (license reads).
**Counter-evidence:** A README is not an exhaustive optimizer API or safety audit. OpenHarness/AIOS may contain unexamined learning mechanisms; this screen establishes no global absence. Prime's current Python description also makes an older TypeScript-product assumption unsafe.
**Implication for the spec:** Record explicit project identity and bounded stance; optional mechanisms must implement §§3–5 and cannot bypass I1.
**Outline delta:** EXTENDS OL-061 — disposes the four I2 research-row items, while other coverage owners retain their work.

| Exact project pin and source read | Bounded stance and reason | Scope and licence limitation |
|---|---|---|
| `PrimeIntellect-ai/prime-agent@c4c238ca025e382d96fb5f37e6328ca77fb82ef3`; [README](https://raw.githubusercontent.com/PrimeIntellect-ai/prime-agent/c4c238ca025e382d96fb5f37e6328ca77fb82ef3/README.md), lines 36–39/59–67/117–124 | **Compete** as a coding/research harness; **integrate the refinement mechanism** as candidate generation. It documents `/refine`, supplemental durable state, immutable base prompts and snapshots; those safeguards are not an E2 matched-budget verdict. | Python/REPL and executable skills are described, not admitted here. [LICENSE](https://raw.githubusercontent.com/PrimeIntellect-ai/prime-agent/c4c238ca025e382d96fb5f37e6328ca77fb82ef3/LICENSE) read: MIT. No runtime/source audit. |
| `HKUDS/OpenHarness@9b2efd795c6aa09f88b0c257d269a9e518da6ae7`; [README](https://raw.githubusercontent.com/HKUDS/OpenHarness/9b2efd795c6aa09f88b0c257d269a9e518da6ae7/README.md), lines 14–16/446–461/852–854 | **Compete** as general harness infrastructure; **ignore as a dedicated I2 optimizer dependency** on this evidence. It describes tools, skills, memory and coordination plus the ohmo application. | This identifies HKUDS's project, not unrelated projects sharing the name. README reports MIT; full licence/dependency closure unexamined. No claim that optimizer code is absent. |
| `jennyzzt/dgm@a565fd2d1dca504ef5104a7cc0f3bdc4ab9b4fd2`; [README](https://raw.githubusercontent.com/jennyzzt/dgm/a565fd2d1dca504ef5104a7cc0f3bdc4ab9b4fd2/README.md), lines 1–14/86–92 | **Integrate the search mechanism conceptually**, not its live self-modification. It describes modifying coding-agent source and validating changes on benchmarks. Candidate code stays inert until the separately authorized §3.3 lane; an archive/search winner is not I1 promotion. | Darwin Gödel Machine is the resolved identity. README reports Apache-2.0 and warns of executing generated code. Its algorithm, evaluation logs, reported gains and package closure were not audited here. |
| `agiresearch/AIOS@292d98f78c835499df18cdb6de6325bba1895862`; [README](https://raw.githubusercontent.com/agiresearch/AIOS/292d98f78c835499df18cdb6de6325bba1895862/README.md), lines 12–26 | **Compete** at the platform/kernel layer; **ignore as an I2 optimizer dependency**. The source describes resource management and a separate Cerebrum SDK, not a proposer interface in the examined section. | AIOS here is agiresearch's kernel. Its pinned [LICENSE](https://raw.githubusercontent.com/agiresearch/AIOS/292d98f78c835499df18cdb6de6325bba1895862/LICENSE) was a blank line; no OSI licence verified by this screen, so copying is not supported. SDK and runtime unexamined. |

The four pins are source identities for a new bounded screen; no shared clone was moved, no broad audit is claimed and no package/runtime was adopted. Alternative projects under these generic names remain outside this identity resolution; X5/O4 can revisit if the originating catalogue intended a different repository.

### F8 — A relevant optimizer skill's reporting choices illustrate the economic boundary

**Claim:** Agent Lightning's documented optimization study uses distinct search and final-evaluation costs and permits target-model changes, so its plots cannot be imported as a matched Heniochos optimizer gain.
**Status:** VERIFIED as documentation wording; performance is UNVERIFIED here.
**Evidence class:** vendor-claim; derivation
**Evidence:** [Agent Lightning skill README at `05c7fe133175653e48c990546a3509e52dc56512`](https://raw.githubusercontent.com/microsoft/agent-lightning/05c7fe133175653e48c990546a3509e52dc56512/skills/README.md), lines 3/19–23/45–47/57–59. Its search cap counts optimizer and target calls but excludes final holdout evaluation; its total-cost plot includes that evaluation but excludes original-agent evaluation. It permits model/reasoning changes and selects favorable budgets for some displays. No raw study was rerun or fully audited.
**Retrieved:** 2026-10-27T02:01:01Z.
**Counter-evidence:** The documentation does disclose these choices and distinguishes optimization from deployment cost. That transparency is useful; its externally reported outcomes remain claims for their own protocol.
**Implication for the spec:** Integrate the proposer methodology selectively; §§5.2–5.3 require complete registered cells, explicit factors and all-in costs. The [core README](https://raw.githubusercontent.com/microsoft/agent-lightning/05c7fe133175653e48c990546a3509e52dc56512/README.md), lines 46–52, describes training/gateway/rollout components (read 2026-10-27T02:01:15Z); model training remains outside scope under OL-104. No trainer dependency is proposed.
**Outline delta:** EXTENDS OL-068 and CONFIRMS OL-104.

### F9 — The Letta discovery pin does not establish active server internals

**Claim:** The old P9 `letta-ai/letta` discovery lead's README directs current source to `letta-ai/letta-code` and identifies its archive branch as retired V1 server source, so that lead does not verify active server-side MemFS or dreaming behavior.
**Status:** VERIFIED as documentation scope; active server behavior UNVERIFIED.
**Evidence class:** official-docs; derivation
**Evidence:** [Letta README at `8816d3a8516893bfdc0fa14bfb1235226012e295`](https://raw.githubusercontent.com/letta-ai/letta/8816d3a8516893bfdc0fa14bfb1235226012e295/README.md), lines 3–5/36–38, reread after the read-only source screen. P9 §9 recorded this as a discovery lead, not a server code audit.
**Retrieved:** 2026-10-27T02:01:01Z.
**Counter-evidence:** Historical tags/archives may contain useful server evidence, but none was read here and they do not establish today's deployment behavior.
**Implication for the spec:** Retain a source-identity qualification for X5/O1; do not infer that the native server enforces Heniochos's proposal gates. Existing server observations are not satisfied.
**Outline delta:** CORRECTS the source-discovery interpretation under OL-061 without rewriting the accepted P9 note.

P9's Hermes curator lead is covered by F2/§3.2: archive/consolidation become removal/content proposals. Its Agent Lightning lead is F8. NVIDIA SkillEvaluator and the agentic-context-engine library are not needed to establish these contracts; their detailed interfaces remain a future X5 discovery decision, with no dependency/support claim. Honcho/OpenShell are outside this optimizer unit's memory-provider/sandbox boundary. Goose's typed recipe fields were reread at `aaif-goose/goose@9920efa16d07:crates/goose/src/recipe/mod.rs#L43-L66` and `aaif-goose/goose@9920efa16d07:crates/goose/src/recipe/mod.rs#L67-L87`: they are a useful **declarative candidate** analogue, not evidence of an optimizer. P9's accepted §5 retains the broader goose assessment; it was not re-audited.

## 7. Worked candidate flow and refusal branches

This is a **design walk**, not an execution or synthetic measurement. Consider an admitted instruction-only DSPy-style proposer changing prompt digest `p0` to `p1` for a governed coding channel; both remain data. All symbol names below stand for qualified, immutable identities.

1. A principal registers search `s`, implementation/config/closure, base plan `b`, finite T3 study account, development version `d`, adaptive policy and finalist rule. Both DSPy training/validation inputs are authorized subviews of `d`; the held-out epoch `h` is inaccessible. The host starts the fixed proposer with no exec or channel-writing ports.
2. Search produces drafts `c1`, `c2` and one invalid attempt. Every model call, repair, screening subject and scorer links to its funding reservation and charge; the invalid attempt remains in the denominator. The receiving side seals each valid candidate's bytes, parents, source plan/data/profile/judge/price/analysis closure and input restrictions. A Flex code string is retained as inert evidence and refused for this instruction-only route.
3. `c2` is selected by the registered development rule. `Improve.propose` records I1 S0 against current `p0`; the loader and static invariant precheck validate `p1`. S1 records the failure hypothesis/claim, rule, both analysis plans and confirmation power/budget before the first **I1 screening trial**. Prior optimizer exploration is separately labeled and cannot be relabeled as registered S3 evidence. For claim `improve`, S2 is explicitly skipped; a `fix` would need fresh-group strata and reproduced counterexamples.
4. I1 S3 launches its matched concurrent incumbent/candidate development experiment with K≥2, declared envelope, scorer and budgets. Candidate selection or power failure stops/holds. Search feedback cannot change S3's registered rule retrospectively. Only an S3-passing finalist within `maxToHoldout` can request S4.
5. The gate atomically reserves one `c2` versus `p0` query for its registered metric family in epoch `h`, debiting the same allocation across aliases. S4 runs the registered fixed-horizon E2 comparison with a concurrent `p0` arm, independent scorer/oracle, exact binding and complete accounting. Expected answers and per-case artifacts stay in the protected evaluator capsule; the optimizer receives only the permitted aggregate decision.
6. If S4 is favorable **but** has `holdout_gap`, stale base, missingness, drift, incomplete budget or another blocker, I1 holds/rejects and the used query remains spent. No candidate or optimizer rename recovers it. The recorded development estimate, holdout estimate, flag and query receipt would contribute to OBS-I1-003 only after real permitted runs exist.
7. If every S4 gate passes, S5 independently checks all invariants on the exact `p1` and trial evidence. S6 canary exposure, where applicable, has harm-only monitoring and no positive peeking; no concurrent traffic uses I1's recorded skip rule. S7 requires a current principal/covered standing decision and its existing rollout process. The optimizer merely receives the decision. New runs compile `p1`; existing runs retain their resolved digest subject to current revocation enforcement. Later rollback/retirement is a separate I1 action; the proposer never performs it.

If the channel moves after selection, rebase/re-screen under a new exact proposal and registration; if source content is erased, refuse its use and retain non-content provenance/availability records; if delivery or process stop is unknown, retain funding/query holds and reconcile evidence. None of these paths reruns until favorable or writes the native store directly.

## 8. Routed findings, observations and convergence gates

| Routed row | I2 contribution and resolution anchor | Proposed disposition; remaining work |
|---|---|---|
| FND-P9-001 | F2/F3; §§3–5/7 route every learning proposal into I1 with incumbent/holdout evidence | **accept** at design acceptance: I1 and E2 are already accepted and their named parts cover the pipeline/statistics. This closes the design finding only, not OBS-I1-003. |
| FND-P12-015 | F7/§6 supplies exact identities and bounded stances for all four research-row items | **open**: A1 coverage history retained; O4/X5 still own overall coverage and the separate landscape-only harness gap. No broad unread audit asserted. |
| FND-I1-001 | F2/§§3.2/5/7 retain the independent incumbent and I1 gate | **open**: X2's S-k scenario remains. |
| FND-I1-007 | F3/§§3.1/3.3/4.2/5.5 preserve principal actions and no-exec role | **open**: X1's final action/store vocabulary remains; S7's completed contribution is retained. |
| FND-E5-005 | F5/§5.4 carries fresh cohorts, grouped lineage and non-resetting query reservations | **open**: X2 scenario, X3 transaction/analysis integration and X4 execution remain. |
| FND-E5-008 | F6/§§5.5/7 distinguish fixtures, S4 and harm-only canary with inherited taints | **open**: I3 profile-rule policy, X3 integration and O1 synthesis remain; E4's completed contribution retained. |
| OBS-I1-003 | §5.5 defines the consumer/readout, but no real optimizer experiment exists | **open**, proposed execution owner X4; retain original question, earliest readout, required evidence and blocking requirements verbatim. Re-owning does not satisfy it. |

Missing contracts are release gates, not implicit permission: **K5** must finish accepted loader/configuration/learned-artifact semantics; **L2** must specify the Python bridge and no-exec implementation/evaluator isolation; **X1** must unify event/type/action spellings; **X3** must verify receiving-side closure, accounting/exposure atomicity, protected feedback and statistical methods; **X4** must fund and execute the exact conformance/live plans; **I3** owns profile-rule improvement/removal evidence. If one of these units is already accepted when this note is merged, the coordinator routes that remaining duty to X1/X3/X4/O1 rather than reopening a frozen note by assignment.

## 9. Theses and build-round consequences

| Thesis | Assessment | Evidence boundary |
|---|---|---|
| T1 one ledger | supports | Search, candidates, funding, exposure and I1 decisions use linked canonical records; no execution evidence. |
| T2 enforced safety | supports | No-exec proposer role, protected instruments, scoped untrusted inputs and current revocation; conformance open. |
| T3 harness as factor | supports | Exact held factors and separate optimizer-method/deployment claims; gains unmeasured. |
| T4 hosted participants | supports conditionally | Evaluation requests use existing declared-fidelity hosting; no hidden launch authority. |
| T5 profiles/debt | supports | Profiles have immutable identities; removal is a separate I1/I3 claim. |
| T6 verification runtime | supports | Independent oracle/integrity evidence, cause-aware scoring and distinct fixtures/confirmation. |
| T7 parts | supports | Each of A/B/C has a public standalone interface and adoption story. |
| T8 integration moat | supports structurally | Shared provenance/accounting/exposure connects search to governed adoption; competitive/live advantage is unverified. |
| T9 TS-first systems | weakens | Contract orchestration is TS-shaped, but Python and executable candidate isolation remains an unexecuted L2/X3 seam. |
| T10 small live core | weakens if expanded | Keep optimizer adapters at C2, executable/package route conditional and generally C3 under I1; no new C0 optimizer core. |

## Question coverage

| # | Unit question or acceptance item | Answered in | Status |
|---|---|---|---|
| Q1 | How do GEPA/DSPy Flex, Hermes/Letta and meta-harness loops plug in? | F1–F3; §3.2 exact mappings; §3.3 refused/authorized lanes; §7 flow | answered as source-qualified design; full Flex/Python execution remains gated, not claimed supported |
| Q2 | What does matched-budget skepticism demand? | F4–F6/F8; §5 | answered; optimizer gain and gap remain unmeasured |
| D | Proposer interface and evaluation obligations | §§3–5, each standalone | answered |
| A | All optimizer outputs enter I1; no direct promotion | §§1/3/4.2/5.5/7 | answered; code candidates do not silently widen optimizer kinds/authority |
| O | OL-007/045/061/068/124 | Findings, §6/§8 | answered within this unit; framework/runtime screen limits and other coverage owners preserved |
| R | Six routed findings and original observation | §8; proposed CSV | answered; five findings and observation remain actively routed |
| G | Per-part boundary, interfaces, states, producers, failure, authority, resources, layers/tier/theses | §§3/4/5 and §9 | answered; no fixture/live/public acceptance asserted |

## What I did not examine

- Full GEPA algorithm, upstream GEPA package, DSPy interpreter and every callback/transport path: **deferred to L2/X3** before execution support. Narrow inspected interfaces are not full compatibility evidence.
- K5's concurrent draft as an accepted contract, or L2 runtime implementation: **missing-contract gates to K5/L2 and X3**, §8. A brief incidental draft state-diagram read is not relied on.
- Full Prime Agent/OpenHarness/DGM/AIOS code, release parity, dependency closure, benchmark raw runs or alternative repositories sharing those names: **bounded docs screen only; X5/O4 coverage review**. No broad audit or external gain accepted.
- Agent Lightning raw experiment logs/statistical methods and training runtime: **X4 may plan a separately authorized matched optimizer study**; training/fine-tuning itself **out of scope** (OL-104).
- Active Letta server behavior, historical archive and hosted dreaming: **X5 identity/evidence follow-up**, F9; no existing observation closed.
- Full goose behavior, SkillEvaluator and agentic-context-engine APIs: **X5 future discovery decision**, no dependency or optimizer compatibility claim. Honcho/OpenShell internals: **out of scope** for optimizer contracts.
- Any installed package, Python bridge run, real optimizer call, external memory API write, Docker workload, raw effect fixture, latency/cost benchmark or live promotion: **not authorized or executed**. Execution duties are proposed X3/X4 observations; STOP-PAID remains effective.
- Universal adaptive-generalization theorem or a new case-aware interval method: **X3 method admission**. Existing query caps and aggregate restrictions are governance limits, not proof of indefinite holdout reuse.

## Open questions

1. **L2/X3:** what exact public Python protocol, fixed implementation closure and independent effect/model mediation can satisfy §3's no-exec role, including shutdown proof and a refusal for arbitrary Flex/student execution? Until demonstrated, data-only interoperability is the supported design boundary.
2. **K5/X1/X3:** converge accepting-loader validation, prompt/skill/memory snapshot closure and current revocation at compilation/use without mutable native-store authority. K5 was unaccepted at dispatch; any follow-up after its acceptance belongs to X1/X3.
3. **X3/X4:** admit the campaign/case-aware analysis and matched all-in budget plan before making an optimizer-effectiveness claim; candidate deployment evidence alone does not settle it.
4. **X4:** execute the original OBS-I1-003 after first authorized C2 optimizer runs, preserving per-S4 development/holdout estimates, gap flags and queries per promotion, including failed/held candidates. No new paid authorization is requested by this design.
5. **X5/O4/O1:** confirm catalogue identity coverage and preserve F9's Letta discovery qualification; remaining landscape harness coverage is outside I2. No operator decision blocks this source/design note.

## Spec requirements emitted

All are proposed until synthesis; acceptance layers below are **required future evidence**, not claims that tests ran.

- REQ-IMP-200 — Every optimizer output that could affect future governed runs enters the existing I1 proposal path and never directly writes live configuration or channel state. · fixture-verified · C2 · F2/F3
- REQ-IMP-201 — Optimizer controllers retain I1's no-exec role; host launch of a fixed admitted implementation cannot expose arbitrary command, interpreter, tool or callback execution. · fixture-verified · C2 · F3
- REQ-IMP-202 — Expose independent public proposer, evidence-validator and evaluation-admission contracts with standalone adapters and explicit unsupported-capability refusals. · fixture-verified · C2 · F3/F6
- REQ-IMP-203 — Bind every search to exact implementation/configuration/source-plan/data/profile/model/judge/price/analysis identities, finite limits and registered adaptive-use/selection policy. · fixture-verified · C2 · F1/F4/F5
- REQ-IMP-204 — Translate DSPy training and validation data only into declared development roles and preserve candidate parents, all attempts and metric-versus-model-call distinctions. · fixture-verified · C2 · F1
- REQ-IMP-205 — Treat Flex or other generated source as inert evidence unless a separately authorized authoring/build/evaluation lane produces a correctly typed I1 candidate with admitted executable closure. · fixture-verified · C2 data; C3 executable lane · F3
- REQ-IMP-206 — Hermes/Letta/curator-style mutations, merges, consolidation and removals become proposals, with native write/integration callbacks unavailable. · fixture-verified · C2 · F2
- REQ-IMP-207 — Seal candidates with immutable content/tree digests, all parents, qualified source cuts, restrictions and complete artifact/instrument/dependency closure. · fixture-verified · C2 · F3/F5/F6
- REQ-IMP-208 — Receiving-side validation independently recomputes closure and diffs, rejects malformed/executable/instrument-widening data without executing it, and repeats current checks at I1 acceptance. · fixture-verified · C2 · F3/F6
- REQ-IMP-209 — Learned content remains untrusted, first-write encrypted and subject to inherited recipient/export/erasure restrictions through intermediate checkpoints and promotion. · fixture-verified · C2 · F6
- REQ-IMP-210 — Accepted learned pointers freeze in run-plan identity at compile while current revocation or erasure can refuse subsequent use without loading a silent replacement. · fixture-verified · C2 · F3/F6
- REQ-IMP-211 — Register separate candidate-deployment and optimizer-effectiveness estimands, allowed factors, concurrent incumbent controls and complete budget cells before outcomes are selected. · fixture-verified · C2 · F4/F8
- REQ-IMP-212 — Fund search, descendants, subjects and judges under conserved finite T3 accounts, with reserve-before-dispatch, once-only transfers, canonical charge coverage and unresolved holds. · fixture-verified · C2 · F4
- REQ-IMP-213 — All-in optimizer claims include failed attempts, retries, verification/judging, cache behavior, parallel exposure and baseline/final evaluation costs, with exact price identities and explicit unknown coverage. · live-executed · C2 · F4/F8
- REQ-IMP-214 — Independently enforce model/call/token/time/slot/content/journal bounds rather than trusting optimizer iteration or metric-call hints. · fixture-verified · C2 · F1/F4
- REQ-IMP-215 — Bound development access by exact version, fields, lineage, consumer, purpose, recipient, byte/query limits and current content generations; it grants no training or holdout access. · fixture-verified · C2 · F5/F6
- REQ-IMP-216 — Preserve candidate DAG and dataset-group exposure across aliases, revisions, recombinations and optimizer identities; unknown lineage blocks confirmatory admission. · fixture-verified · C2 · F5
- REQ-IMP-217 — Reserve and reconcile holdout queries per candidate-versus-incumbent metric family across shared epochs before evaluator access, retaining spent/unknown usage through interruption. · fixture-verified · C2 · F5
- REQ-IMP-218 — Return only predeclared aggregate gate feedback to proposers and prohibit per-case content/membership leakage through diagnostics, callbacks, caches or exports. · fixture-verified · C2 · F5/F6
- REQ-IMP-219 — Refresh confirmation only with reviewed new unexposed lineage groups and carried-forward restrictions/history; retirement or split renaming never restores freshness. · fixture-verified · C2 · F5
- REQ-IMP-220 — Candidate confirmation preserves all existing I1/E2 fixed-horizon, matched-cell, replicate, power, holdout-gap, current-incumbent, integrity and assurance gates. · fixture-verified · C2 · F5/F6
- REQ-IMP-221 — Keep deterministic fixtures, development scores, confirmatory promotion evidence and harm-only canary evidence distinct, with no positive peeking or single/sibling-only promotion. · fixture-verified · C2 · F2/F6
- REQ-IMP-222 — Real optimizer readouts report per-S4 development/holdout estimates, gap flags and exact queries per promotion without satisfying the observation through design or re-ownership. · live-executed · C2 · F5
- REQ-IMP-223 — Publish optimizer claims only with registered populations/factors/cells, source and accounting coverage, accepted dependence-aware analysis and explicit external-claim/unsupported-runtime qualifications. · public · C2 · F4/F6/F7/F8

## Proposed register entries

The following CSV blocks and matching files in `I2_artifacts/` are proposals for the coordinator only. Inherited claims and previous rationale/landing/evidence prefixes are preserved. Completion of this note is not acceptance or observation satisfaction.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-I2-001,~/heniochos-audits/stanfordnlp__dspy,DSPy GEPA proposer compiler and adapter interfaces,Stanford NLP,2026-10-27T01:53:56Z,stanfordnlp/dspy@661b2f1a25218f3b44aa125384d11d5508316ecb,inspected-code,Adds narrow code scope to existing SRC-P10-024 pin; static only; gepa.py and gepa_utils.py ranges in note; no interpreter runtime algorithm or release-parity audit
SRC-I2-002,~/heniochos-audits/NousResearch__hermes-agent,Hermes review whitelist mutation ledger and curator configuration,Nous Research,2026-10-27T01:51:35Z–2026-10-27T02:08:45Z,NousResearch/hermes-agent@7f84237298f1ebeaabaff7d115d62bef72108cbb,inspected-code,Narrow reread of accepted P9 anchors; no runtime or full-loop absence claim
SRC-I2-003,~/heniochos-audits/letta-ai__letta-code,Letta reflection mod-learning and meta-harness command interfaces,Letta,2026-10-27T01:51:35Z–2026-10-27T02:17:19Z,letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3,inspected-code,Static narrow interface and mutation boundary read including external-coding-agent run options dependencies and command builder; no hosted-server verification or runtime
SRC-I2-004,~/heniochos-audits/aaif-goose__goose,Goose recipe document fields,goose,2026-10-27T01:51:35Z–2026-10-27T02:08:45Z,aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188,inspected-code,Only recipe/mod.rs lines43–87; declarative analogue not optimizer audit
SRC-I2-005,docs/design/I1_promotion_pipeline.md; docs/design/E2_experiment_engine.md; docs/design/T3_accounting_budgets.md,Accepted promotion statistics and accounting contracts,Heniochos,2026-10-27T01:51:35Z–2026-10-27T02:08:45Z,accepted design anchors in I2 sections2–5,derivation,Current design derivations; not observed product behavior; no upstream experiment rerun
SRC-I2-006,docs/design/E4_bundles_integrity.md; docs/design/E5_production_dataset_loop.md; docs/design/S5_injection_ifc.md; docs/design/S5r1_routing_repair.md; docs/research/E1_eval_primitives.md,Accepted integrity dataset provenance and score semantics,Heniochos,2026-10-27T01:51:35Z–2026-10-27T02:08:45Z,accepted anchors in I2 sections2/4/5,derivation,Source-qualified contract reuse; no new oracle validation or adaptive coverage measurement
SRC-I2-007,https://raw.githubusercontent.com/PrimeIntellect-ai/prime-agent/c4c238ca025e382d96fb5f37e6328ca77fb82ef3/README.md,prime bounded primary documentation screen,PrimeIntellect-ai,2026-10-27T02:01:01Z,PrimeIntellect-ai/prime-agent@c4c238ca025e382d96fb5f37e6328ca77fb82ef3,official-docs,Exact ranges in web-read-manifest.json; docs-only; no runtime or broad audit; identity and stance limits in I2 section6
SRC-I2-008,https://raw.githubusercontent.com/HKUDS/OpenHarness/9b2efd795c6aa09f88b0c257d269a9e518da6ae7/README.md,openharness bounded primary documentation screen,HKUDS,2026-10-27T02:01:01Z,HKUDS/OpenHarness@9b2efd795c6aa09f88b0c257d269a9e518da6ae7,official-docs,Exact ranges in web-read-manifest.json; docs-only; no runtime or broad audit; identity and stance limits in I2 section6
SRC-I2-009,https://raw.githubusercontent.com/jennyzzt/dgm/a565fd2d1dca504ef5104a7cc0f3bdc4ab9b4fd2/README.md,dgm bounded primary documentation screen,jennyzzt,2026-10-27T02:01:01Z,jennyzzt/dgm@a565fd2d1dca504ef5104a7cc0f3bdc4ab9b4fd2,official-docs,Exact ranges in web-read-manifest.json; docs-only; no runtime or broad audit; identity and stance limits in I2 section6
SRC-I2-010,https://raw.githubusercontent.com/agiresearch/AIOS/292d98f78c835499df18cdb6de6325bba1895862/README.md,aios bounded primary documentation screen,agiresearch,2026-10-27T02:01:01Z,agiresearch/AIOS@292d98f78c835499df18cdb6de6325bba1895862,official-docs,Exact ranges in web-read-manifest.json; docs-only; no runtime or broad audit; identity and stance limits in I2 section6
SRC-I2-011,https://raw.githubusercontent.com/microsoft/agent-lightning/05c7fe133175653e48c990546a3509e52dc56512/skills/README.md,lightning bounded primary documentation screen,microsoft,2026-10-27T02:01:01Z,microsoft/agent-lightning@05c7fe133175653e48c990546a3509e52dc56512,vendor-claim,Exact ranges in web-read-manifest.json; docs-only; no runtime or broad audit; identity and stance limits in I2 section6
SRC-I2-012,https://raw.githubusercontent.com/letta-ai/letta/8816d3a8516893bfdc0fa14bfb1235226012e295/README.md,letta-lead bounded primary documentation screen,letta-ai,2026-10-27T02:01:01Z,letta-ai/letta@8816d3a8516893bfdc0fa14bfb1235226012e295,official-docs,Exact ranges in web-read-manifest.json; docs-only; no runtime or broad audit; identity and stance limits in I2 section6
SRC-I2-013,https://raw.githubusercontent.com/PrimeIntellect-ai/prime-agent/c4c238ca025e382d96fb5f37e6328ca77fb82ef3/LICENSE,Prime Agent licence at screen pin,Prime Intellect,2026-10-27T02:01:15Z,PrimeIntellect-ai/prime-agent@c4c238ca025e382d96fb5f37e6328ca77fb82ef3,official-docs,MIT file read; no dependency or copying adoption
SRC-I2-014,https://raw.githubusercontent.com/agiresearch/AIOS/292d98f78c835499df18cdb6de6325bba1895862/LICENSE,AIOS blank licence file at screen pin,agiresearch,2026-10-27T02:01:15Z,agiresearch/AIOS@292d98f78c835499df18cdb6de6325bba1895862,official-docs,Blank line only; no OSI licence verified; copying unsupported
SRC-I2-015,https://raw.githubusercontent.com/microsoft/agent-lightning/05c7fe133175653e48c990546a3509e52dc56512/README.md,Agent Lightning training gateway rollout overview,Microsoft,2026-10-27T02:01:15Z,microsoft/agent-lightning@05c7fe133175653e48c990546a3509e52dc56512,official-docs,Only lines46–52; training outside scope; skill-method screen separate
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P9-001,P9,major,"OL-045 gap confirmed: Hermes and Letta Code ship unattended self-modification of prompt, memory and skills governed by provenance, attenuation and reversibility but never gated on measured outcomes; Heniochos's improve must add an experiments verdict against the incumbent",accept,Resolved by I1 §3.3-§3.6 (I1 part): promotion requires an eligible E2 holdout verdict against a concurrent incumbent under a pre-registered conjunction rule; E2 part landed (E2 §5.1 and §6.4); remaining: the I2 optimizer side; I2 contribution complete at sections3–5/7: exact proposer mappings and I1-only outputs. Other named owners I1/E2 accepted and cover their parts; closes design finding only; original optimizer observation remains open.,I1 part landed at I1 §3.3-§3.6; E2 part landed at E2 §5.1 and §6.4; I2 (optimizer plug-ins submit proposals through I1 §4.7); I2 design at docs/design/I2_optimizers_learning.md sections3–5/7; all named design contributions covered,docs/design/I1_promotion_pipeline.md §3.6; docs/design/I2_optimizers_learning.md section8
FND-P12-015,P12,info,"OL-060 and OL-061 discharged: every brief-named harness and framework has an owning note and a verdict; uncovered items are the landscape-only harness row (Aider and Mistral Vibe pins unused) and the research row (Prime Agent, OpenHarness, DGM, AIOS)",open,Local comparison of the A1 coverage file against P12 §7; I2 section6 resolves exact research-row project identities and bounded stances; no broad audit or runtime evidence; O4/X5 overall coverage and separate landscape harness gap remain.,A1 coverage; O4; X5; I2; I2 contribution at docs/design/I2_optimizers_learning.md section6; remaining O4/X5 coverage,docs/research/P12_positioning_and_g1_readout.md F15; docs/design/I2_optimizers_learning.md section8
FND-I1-001,I1,major,"Shipped learning loops change what future runs load without outcome evidence against the incumbent, and Letta's /mods learn compares single runs against sibling candidates; Heniochos promotion requires an eligible E2 holdout verdict against a concurrent incumbent",open,"F1 (P9 F4, F14, F17, F29; Letta dreaming documentation); I2 sections3/5/7 route learning documents into current-incumbent holdout gates; X2 S-k remains unexecuted.",I2 (learning loops propose through I1 §4.7); X2 (scenario S-k); I2 contribution at docs/design/I2_optimizers_learning.md sections3/5/7; remaining X2 scenario S-k,docs/design/I1_promotion_pipeline.md#f1; docs/design/I2_optimizers_learning.md section8
FND-I1-007,I1,major,"Humans, agent runs and optimizer runs may propose under identical gates; no proposer promotes its own change, because promotion, rollback, retirement and standing decisions are principal actions no run holds",open,Proposer never self-promotes; principal actions separate and standing use bounded. X1 improve actions; I2 optimizer proposals. Superseding S7 proposal; no future observation claimed satisfied.; I2 sections3–5 preserve no-exec optimizer role and principal control actions; X1 final action/store vocabulary remains.,X1 (improve.* principal actions; state.write store proposals); I2 (optimizer proposals); S7 (approvals); S7 part at docs/design/S7_approvals_policy.md §5.6; remaining: X1 improve actions; I2 optimizer proposals.; I2 contribution at docs/design/I2_optimizers_learning.md sections3–5; remaining X1 vocabulary,docs/design/I1_promotion_pipeline.md#f7; docs/design/S7_approvals_policy.md §5.6; docs/design/I2_optimizers_learning.md section8
FND-E5-005,E5,major,Holdout refresh needs new unexposed lineage groups and non-resetting candidate-versus-incumbent family query accounting across aliases and revisions,open,Proposed design contribution; F5; section4.4; not execution evidence; I2 section5.4 preserves grouped exposure non-resetting query reservations and reviewed fresh cohorts; X2/X3/X4 duties remain.,I2; X2; X3; X4; I2 contribution at docs/design/I2_optimizers_learning.md section5.4; remaining X2 scenario X3 integration X4 execution,docs/design/E5_production_dataset_loop.md F5; section4.4; docs/design/I2_optimizers_learning.md section8
FND-E5-008,E5,major,Regression evidence fixed-horizon promotion and harm-only canary halts keep distinct eligibility contracts and inherited contamination restrictions,open,Proposed design contribution; F8; section6; not execution evidence; E4 preserves exact confirmatory suite and holdout query; fixed-horizon promotion distinct from harm-only canary; taints persist; no monitor execution; I2 sections5.5/7 retain separate fixture development S4 and harm-only monitoring eligibility with inherited taints; I3/X3/O1 remain.,E4; I2; I3; X3; O1; E4 contribution at docs/design/E4_bundles_integrity.md sections 3.2/3.4/4.3; remaining I2; I3; X3; O1; I2 contribution at docs/design/I2_optimizers_learning.md sections5.5/7; remaining I3 profile policy X3 integration O1 synthesis,docs/design/E5_production_dataset_loop.md F8; section6; docs/design/E4_bundles_integrity.md section6.1; docs/design/E4_artifacts/source-readout.md; docs/design/I2_optimizers_learning.md section8
FND-I2-001,I2,major,Host launch of an admitted optimizer implementation grants no exec capability to its controller; full Flex or generated-code execution needs a separately authorized lane and never bypasses I1,open,F3; sections3.1–3.3 distinguish implementation launch from requested effects and retain missing Python conformance gate,L2 Python bridge; X1 role/action vocabulary; X3 no-exec and executable-lane conformance; O1 supported scope,docs/design/I2_optimizers_learning.md F3; sections3/4
FND-I2-002,I2,major,Optimizer effectiveness requires matched registered campaigns with complete T3 search and evaluation accounting plus non-resetting grouped holdout exposure; a selected development winner or external chart is not eligible evidence,open,F4/F5/F8; sections5.2–5.5; hierarchical campaign analysis and live evidence remain unexecuted,X2 optimizer-overfit scenario; X3 analysis/accounting/exposure integration; X4 matched campaign evidence; O1 claim limits,docs/design/I2_optimizers_learning.md sections5/7
FND-I2-003,I2,minor,The Letta discovery-pin README directs active source to letta-code and identifies the archive as retired V1 server; it does not verify active server-side MemFS or dreaming behavior,open,F9; docs-only qualification; no historical branch or hosted server examined and no existing observation satisfied,X5 discovery identity and source scope; O1 evidence qualifications,docs/design/I2_optimizers_learning.md F9; SRC-I2-012
FND-I2-004,I2,info,Prime Agent OpenHarness DGM and AIOS have explicit exact-project bounded screen stances without a broad runtime audit or imported efficacy claim,accept,F7; section6 resolves the I2 research-row contribution only; overall coverage remains FND-P12-015 open,docs/design/I2_optimizers_learning.md section6,docs/design/I2_optimizers_learning.md F7; SRC-I2-007 through SRC-I2-010
FND-I2-005,I2,major,Proposal evidence validation and learned-artifact loading require immutable complete closures current content generations and no executing parse callbacks; imported content stays untrusted through promotion,open,F3/F6; sections4/8; K5 unaccepted at dispatch and exact loaders/closure enforcement remain convergence gates,K5 accepted loader contract; X1 schema/events; X3 receiving-side closure and current revocation; X4 independent effect fixtures,docs/design/I2_optimizers_learning.md sections4/8
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-I1-003,"How large is the development-to-holdout gap for candidates that real optimizers send to the holdout, and how many holdout queries does one promotion consume?",X4,After the first optimizer runs (C2),holdout_gap flags and development versus holdout estimates per S4 comparison; query counts per promotion,REQ-IMP-108; REQ-IMP-130,I2; E5; E5 design sections4.4/5.5/9 supplies identity coverage and refresh contracts; original required evidence and earliest readout unchanged; no observation satisfied; I2 design at docs/design/I2_optimizers_learning.md section5.5; X4 execution re-owned only; original question readout required evidence and blocks preserved; no permitted optimizer run exists,open
OBS-I2-001,Can an admitted proposer implementation and its Python bridge preserve the no-exec role and immutable data-only output contract under adversarial callbacks crashes and revocation?,X3 with X4,Before C2 execution support or any full Flex claim,Independent raw effect and broker receipts for exec/store-write/leak attempts; exact implementation and transport closure; idempotent attempt/charge/query replay; observed stop and revocation behavior,REQ-IMP-201; REQ-IMP-205; REQ-IMP-208,X3 bridge and boundary conformance; X4 required fixture/live evidence,open
OBS-I2-002,Do admitted optimizer methods improve the predeclared target distribution under matched all-in study budgets and independent confirmation across repeated campaigns?,X4,After X3 admits campaign analysis and the first authorized C2 optimizer comparison,Complete preregistered task/model/harness/budget cells and independent campaign repetitions; concurrent incumbent and no-optimizer controls; exact T3 charge coverage; E2/I1 eligibility and inherited exposure; no selective budget display,REQ-IMP-211; REQ-IMP-213; REQ-IMP-223,X3 campaign-method admission; X4 optimizer comparison evidence; O1 claim scope,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
I2,elapsed_minutes,24.0,,estimate,Worker from first heartbeat 2026-10-27T01:51:35Z to register preparation; static reading and design; no installation or execution; final verification follows,2026-10-27T02:15:35Z
I2,inference_usd,,USD,not-measured,Native worker and read-only source fanout; no session meter available; no paid model/API experiment calls made,2026-10-27T02:15:35Z
```
