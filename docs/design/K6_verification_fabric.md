# K6 — Verification fabric

**Stream:** K · **Kind:** design
**Researched:** 2026-10-27 (work began 2026-10-26 UTC)
**Author:** fresh native worker `/root/k6_verification`, GPT-6 Astra, xhigh
**Ledger rows covered:** K6
**Allocated REQ range:** REQ-KRN-600 … REQ-KRN-699
**Pins:** `aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188` (`/Users/stevenvitali/heniochos-audits/aaif-goose__goose`); `letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3` (`/Users/stevenvitali/heniochos-audits/letta-ai__letta-code`); `QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d` (`/Users/stevenvitali/heniochos-audits/QwenLM__qwen-code`). Existing A2 pins; no repin or package selection.
**Confidence overall:** medium — source mechanisms were read; all Heniochos interfaces, limits and example outcomes below are proposed design, not executed verification.

## 1. Decision and boundary

`verify` turns an accepted task contract and authoritative evidence into requirement-scoped verdicts while a run can still act on them. It has three internal responsibilities: K6-A immutable contracts and evidence admission (§3); K6-B validator execution and the completion gate (§4); K6-C critics and reusable assertion cases (§5). They remain one public part with injected seams, not three mandatory packages.

The contract names **what is accepted**, **which oracle tests it**, **what evidence is required**, and **where the result applies**. A passing command proves only its declared predicate at the recorded workspace/world generation. A contract author can choose an inadequate predicate; the system must display that adequacy limit rather than upgrade a narrow pass into proof of the whole natural-language goal. Required predicates with unsupported, missing, stale or inconclusive evidence cannot pass. A model may propose a contract or revision; an authorized acceptance operation is separate.

Local post-effect validation can veto dependent work; task-global validation vetoes successful completion. The veto is a typed decision outside model prose and applies even when a strategy or host seam requests `finish`. Finite retry exhaustion ends failure/unavailability; it never overrides a required predicate. Cancellation and refusal remain possible without successful verification.

One shared result vocabulary and record serve two contracts: an in-loop **validator** adds pass and handling policies; an offline **scorer** produces a result without steering the subject. Post-terminal execution and scores belong to separate linked verification/scoring runs, never appended to or used to rewrite the subject terminal record. L7 owns program/build evidence and release assurance; K6 owns runtime task verification. Their reports may reference each other but do not substitute for each other's acceptance layers.

**Method and constraints.** Bounded note/source reading and document checks only, with log in `docs/planning/work/K6/progress.md`. No dependency installation, experiment, model/provider test call, Docker, hosted-service test or product implementation ran. The runnable-looking snippets are specification examples. Primary pin reads are bounded by 2026-10-26T23:55:42Z–2026-10-26T23:57:30Z; core current-program contracts were read during 2026-10-26T23:55:00Z–2026-10-26T23:57:30Z, with supplemental routing-anchor reads bounded by 2026-10-27T00:10:45Z–2026-10-27T00:18:14Z. Current-note conclusions use `derivation`, never a claim about an earlier program.

## 2. Findings and alternatives

### F1 — Existing hooks bound continuation but do not establish a requirement proof

**Claim:** At the inspected goose pin, schema validation, shell-exit checks and Stop-hook vetoes are separate mechanisms, and a Stop-hook block cap can override a repeated denial.
**Status:** VERIFIED for inspected code, not a release or runtime claim.
**Evidence class:** inspected-code
**Evidence:** `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/final_output_tool.rs#L154-L177` checks JSON Schema; `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/retry.rs#L14-L38` interprets command success; `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/retry.rs#L51-L73` constructs a shell subprocess; `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/state_machine/ops_retry.rs#L244-L275` caps attempts and invokes cleanup/reset; `aaif-goose/goose@9920efa16d07:crates/goose/src/agents/state_machine/ops_stop_hook.rs#L92-L115` yields after the block cap. P4's hook inventory was also checked at `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/hooks/types.ts#L24-L48`, which declares pre/post-tool and Stop events; this declaration alone proves no enforcement behavior.
**Retrieved:** 2026-10-26T23:55:42Z–2026-10-26T23:57:30Z.
**Counter-evidence:** A finite override prevents an endless conversation. Neither schema nor command success claims to be a universal proof; these mechanisms can be adequate for explicitly narrow acceptance.
**Implication for the spec:** Keep finite control and typed check results, but fail the required gate at exhaustion. Do not adopt host shell execution, reset-away history, or veto-cap-to-success semantics (§4).
**Outline delta:** EXTENDS OL-035 and CORRECTS an unrestricted reading of OL-041: executable verification must retain its predicate and scope.

### F2 — Assertions and check files are useful inputs, while their text and markers remain untrusted evidence

**Claim:** The inspected Letta types provide typed assertions and required/forbidden marker results, and goose check files provide explicit reviewer configuration and attribution fields; neither type makes the reviewed content authoritative.
**Status:** VERIFIED for the types; scope limit is a derivation.
**Evidence class:** inspected-code; derivation
**Evidence:** `letta-ai/letta-code@0c173edfa0ed:src/mods/learning-harness.ts#L39-L73` declares the objective, requirements and assertion union; `letta-ai/letta-code@0c173edfa0ed:src/mods/learning-harness.ts#L98-L119` records marker and assertion outcomes. `aaif-goose/goose@9920efa16d07:crates/goose/src/checks/mod.rs#L17-L34` declares frontmatter; `aaif-goose/goose@9920efa16d07:crates/goose-cli/src/commands/review/orchestrator.rs#L43-L63` declares a four-worker cap and typed findings. Its L13–L20 comments describe deterministic subprocess orchestration; that description is intent, not a measured timing result here. A subject can print a success marker without producing the state it names, so marker authenticity and scope require separate evidence.
**Retrieved:** 2026-10-26T23:55:42Z–2026-10-26T23:57:30Z.
**Counter-evidence:** A literal marker predicate is entirely adequate when the task really is to emit that literal; the mistake is using it to infer another predicate.
**Implication for the spec:** Adopt declarative assertions/check files with exact evidence selectors, closed parsing, provenance and finite critic execution; reject implicit shell/import execution on load (§5).
**Outline delta:** CONFIRMS OL-035; EXTENDS OL-041 with marker scope and oracle adequacy.

### F3 — A task contract needs immutable acceptance authority and a generation-bound evidence map

**Claim:** Without immutable accepted predicates and exact evidence bindings, a subject can change the question or substitute an old passing answer without satisfying the current task.
**Status:** VERIFIED as a derivation; implementation untested.
**Evidence class:** derivation
**Evidence:** A3 §7.1 distinguishes task, artifact and validator; K1 §3.3 binds `TaskContractRef`; K3 §9.3 separates FO-10 type validity from acceptance; L6 §§6.2–6.3 requires current tenant/scope generations and freezes reads/writes during erase. Derivation: if predicate P is replaced by weaker P′ without a recorded acceptance decision, `P′=true` says nothing about P; if workspace generation g differs from the one observed, its evidence cannot establish P(g). §3 makes those equalities admission conditions.
**Retrieved:** 2026-10-26T23:55:00Z–2026-10-26T23:57:30Z.
**Counter-evidence:** Exact generation binding invalidates evidence after irrelevant changes. A declared, oracle-justified dependency projection can permit reuse; the default binds the whole workspace.
**Implication for the spec:** Immutable contract revisions, explicit authors/acceptors, exact scope and fail-closed evidence admission, including oracle-adequacy limits.
**Outline delta:** EXTENDS OL-041.

### F4 — Completion, cancellation and verification uncertainty require different durable outcomes

**Claim:** A required validator may prevent successful completion but cannot turn budget exhaustion, cancellation, unknown effects or instrument failure into success or an unbounded retry.
**Status:** VERIFIED as a derivation; implementation untested.
**Evidence class:** derivation
**Evidence:** K1 §§5.5–5.10/6.1 provides finite budgets, typed causes and required-pass completion; R3 §3.3 makes settled evidence durable before consumers; R4 §5.4 verifies only a deterministic shell and dispatches nothing; T3 §§5.2–5.4 holds uncertain resources and reserves exact finite closure capacity. A check result that depends on unresolved effects has no settled premise; a timeout supplies absence of a timely receipt, not proof that an effect stopped or a predicate failed. §4 preserves the distinction.
**Retrieved:** 2026-10-26T23:55:00Z–2026-10-26T23:57:30Z.
**Counter-evidence:** Some tasks can finish while unrelated effects are unknown. Such effects need an explicit exclusion in the accepted contract, a scoped verdict and separate unresolved-effect reporting; an affecting unknown cannot be waived by omission at runtime.
**Implication for the spec:** Durable finite attempts, deadline and hold semantics; no terminal subject writes; separate post-terminal runs; no generic cleanup replay.
**Outline delta:** EXTENDS OL-035 and OL-041.

### F5 — A validator and a scorer share results, not authority, control or statistical eligibility

**Claim:** In-loop not-scorable does not itself determine an offline score, and an offline score does not itself change the subject's completion state or evaluation eligibility.
**Status:** VERIFIED as a derivation over accepted design.
**Evidence class:** derivation
**Evidence:** E1 §6.6 requires one result record and two contracts; E2 §5.2 joins subject cause with primary scorer output and counts missing/excluded trials; E3 §§4.5–4.6 places scores in separate runs; I1 INV-10 fixes the evaluation instrument while in-loop validators remain harness factors. Derivation: execution control and measurement estimate answer different questions, so equating either a terminal label or a validator failure with reward loses information. §4.6 specifies the join without zero-filling.
**Retrieved:** 2026-10-26T23:55:00Z–2026-10-26T23:57:30Z.
**Counter-evidence:** One executable can implement both checks. It is reusable through explicit wrappers with independently bound authority, input snapshot and policy, not through implicit score-to-stop conversion.
**Implication for the spec:** Shared outcome schema, separate contracts/runs, fixed scorer instrument, declared compound ablations and preserved cause metadata.
**Outline delta:** CONFIRMS OL-035; EXTENDS OL-041 to evaluation integrity.

### F6 — A critic can assess evidence without acquiring execution or export authority

**Claim:** A critic is a bounded evidence consumer whose prose cannot authorize effects, rewrite predicates, certify broad correctness or satisfy an interactive approval.
**Status:** VERIFIED as a derivation; injection resistance and critic quality unmeasured.
**Evidence class:** derivation
**Evidence:** S3 F16 limits C0 to bounded impact and leaves text attacks, allowed-destination leakage and malicious later-executed code outside that guarantee; S3 F18 separates principal content actions from runs; S7 F6 and L6 §5.2 require admitted presence for human-interactive authority; Q-48 requires first-write encryption. A typed result can still be a false judgment; §5 makes authority, provenance, adequate tests and statistical quality separate obligations.
**Retrieved:** 2026-10-26T23:55:00Z–2026-10-26T23:57:30Z.
**Counter-evidence:** Protected tests execute subject code, which is itself hostile; a read-only filesystem alone does not protect the oracle's memory, IPC or expected answers. §5.3 requires a separate result producer and bounded subject executor.
**Implication for the spec:** Separate validator authority, protected oracle/results, data-only hostile text, constrained critics and no implied export or execution from proof bundles.
**Outline delta:** EXTENDS OL-035 and bounds the security promise of OL-041.

## 3. K6-A — task contracts and evidence admission

### 3.1 Responsibility, authority and alternatives

This responsibility owns task-contract serialization, immutable acceptance/revision records, evidence requirements, freshness admission and per-requirement aggregation. It does not grant capabilities, infer user intent from arbitrary text, install an oracle, choose an experiment outcome, or certify oracle adequacy by itself.

| Alternative | Decision and source |
|---|---|
| Model says done; exit 0; count passing tests | Evidence only for the named predicate. F1/F3; K3 FO-10. |
| Free-form task plus mutable test command | Allow as an explicitly unverified task, never as an accepted immutable contract. K1 optional task and U2 §3.2. |
| Immutable accepted contract with executable oracle/evidence bindings | Chosen. F3; supplies reviewable scope and author/acceptor separation. |
| Formal proof required for every task | Optional oracle kind later, not C0. A fixture-based predicate is valuable if its coverage is explicit; no universal proof claim follows. |

An operator can author and accept directly; an agent can propose; a template can supply a versioned draft. A service can accept only under a principal-issued delegation that expressly covers the contract scope, revision class, limits and expiry. Templates and model output never self-grant acceptance. The acceptor attests both predicate selection and known oracle adequacy limitations. Empty required sets need an explicit `unverified` task class; an empty conjunction cannot display `verified`.

```ts
// Proposed public types and seams; specification, not implementation.
interface TaskContract {
  schema: 'heniochos/task-contract@1'; id: TaskId; revision: number;
  previous?: TaskContractRef; instruction: ContentRef;
  authoredBy: PrincipalRef | RunRef | TemplateRef;
  scope: { tenant: TenantRef; workspace: WorkspaceRef;
           world: WorldScopeRef[]; exclusions: ScopeExclusion[] };
  requirements: RequirementPredicate[];
  acceptance: { required: RequirementId[]; mode: 'all'; class: 'verified' | 'unverified' };
  limits: VerificationLimits; revisionPolicy: AcceptedRevisionPolicy;
}
interface RequirementPredicate {
  id: RequirementId; statement: ContentRef; predicate: ClosedPredicate;
  oracle: { package: AdmittedPackageRef; export: string; version: string;
            codeDigest: Digest; configDigest: Digest; runtime: RuntimeBinding };
  evidence: EvidenceRequirement[]; trigger: 'post-effect' | 'pre-finish' | 'both';
  coverage: { domain: ContentRef; exclusions: ContentRef[];
              adequacy: 'bounded-fixture' | 'reviewed-invariant' | 'formal' | 'unassessed';
              adequacyEvidence: EvidenceRef[]; acceptedLimitations: ContentRef[] };
  freshness: { workspace: 'exact-generation' | DependencyProjectionRef;
               world: { source: SourceIdentity; maxAgeMs: number; versionRequired: boolean }[] };
  onFail: 'retry' | 'block' | 'escalate'; onNotScorable: 'retry' | 'block' | 'escalate';
}
interface AcceptedTaskBinding {
  task: TaskContractRef; contentDigest: Digest; decision: AcceptanceDecisionRef;
  acceptor: PrincipalRef; authorityGeneration: Generation; acceptedAt: Instant;
  resolvedOracles: OracleBinding[]; requiredInstances: ValidatorInstanceRef[];
}
interface TaskContracts {
  propose(draft: TaskContract): ProposedTaskRef; // data validation only, no load-time execution
  accept(proposal: ProposedTaskRef, auth: AuthorizedPrincipalOperation): AcceptedTaskBinding;
  revise(base: TaskContractRef, proposal: ProposedTaskRef,
         auth: AuthorizedPrincipalOperation): RevisionReceipt;
}
```

`acceptance.required` is the only authoritative required-ID set. Requirement records do not carry a second required Boolean; displays and validator wrappers derive it from that set. Duplicate requirement IDs, duplicate required IDs, unknown IDs, empty required sets under class `verified`, or required IDs without a bound oracle are rejected. `ClosedPredicate` C0 supports exact equality, schema validation, named executable assertion groups and explicit finite conjunction. No expression evaluator, shell interpolation, remote imports or arbitrary JavaScript in the document. Executable references resolve through admitted packages; Q-6/Q-47 dependency policy applies. `statement` and `instruction` are captured content, encrypted from first write, not structural plaintext metadata.

A revision changes the contract digest and lists every changed predicate, oracle/config/coverage/scope and dependent verdict. Old records remain immutable; an `invalidated-for-current-contract` relationship stops their current use. Carry-forward of an unchanged requirement requires exact identities, freshness and an explicit dependency-equivalence proof; default is rerun. A materially weakened predicate needs the authorized revision class, visible old/new scope and reason. Within an experiment, changing a fixed task/instrument creates drift or a new registered treatment, not a covert repair. A general steer message does not authorize this operation.

### 3.2 Evidence model and fail-closed admission

```ts
interface EvidenceRef {
  tenant: TenantRef; store: StoreBinding; run: RunId;
  event: { seq: bigint; digest: Digest; commit: CommitReceiptRef };
  effect?: { id: EffectId; attempt: number; settledEvent: EventRef };
  artifact?: { digest: Digest; contentScope: ScopeRef; generation: number };
  workspace?: { id: WorkspaceRef; generation: number; manifest: Digest };
  source?: { identity: SourceIdentity; revision: string; observedAt: Instant;
             observationEvent: EventRef; completeness: 'complete' | 'partial' };
  producer: ProducerIdentity;
  eventMediation: 'mediated' | 'reported' | 'reconstructed';
  enforcement: EnforcementEvidenceRef[]; completeness: CompletenessManifestRef;
}
interface VerificationSnapshot {
  target: { run: RunId; frontier: EventRef; task: TaskContractRef };
  workspace: SealedWorkspaceRef; world: SourceObservation[];
  effects: { settled: EventRef[]; unresolved: EffectRef[] };
  contentEpochs: ScopeEpoch[]; oracleBindings: OracleBinding[];
}
interface EvidenceAdmission {
  admit(binding: AcceptedTaskBinding, snapshot: VerificationSnapshot,
        refs: EvidenceRef[], access: ScopedEvidenceReader): AdmittedEvidence | EvidenceRefusal;
}
```

The caller cannot authenticate its own reference by filling these fields. `eventMediation` preserves the source event's A3 origin classification only; it is not the participant's enforcement/fidelity grade or a claim of complete mediation. Required actual enforcement and completeness are separate verified manifests, never inferred from that label. The reader resolves durable receipts, producer provenance, tenancy and current content access independently. Admit only if the contract is accepted, the record is committed at/before the selected frontier, artifact bytes match their digest, workspace/source generations and freshness match, the oracle package/config/runtime is the admitted identity, required evidence is complete, and every affecting effect is settled or authoritatively resolved. An event after the selected frontier cannot be silently included. Evidence from another tenant, erased/expired content, a missing parent receipt, ambiguous producer, tampered artifact, unsupported binding or out-of-scope source yields a typed refusal/unproven result, never a guessed pass.

Absence is evidence only over a sealed, complete interval and producer. A missing marker in a truncated log is `not-scorable/evidence_incomplete`, not a successful forbidden-marker assertion. Reported model/tool text is not promoted to mediated state evidence. A model-generated test log proves at most that the model supplied the bytes; the trusted executor's settled receipt binds an actual invocation and its scope. Hashes provide identity/integrity under trusted resolution, not correctness or freshness by themselves.

Freshness has two rules. Workspace checks bind a sealed generation (default whole-tree), so any subject write invalidates them before final acceptance. World predicates require an admitted source revision and finite max age at the completion barrier, with clock uncertainty accounted for. If the world cannot be frozen or read conditionally, the verdict is explicitly `observed-at` with a validity interval; an acceptance requiring current atomic world truth remains unsupported. A test of a local mock cannot satisfy a live-world predicate.

### 3.3 Lifecycle, data and consumers

```mermaid
stateDiagram-v2
  [*] --> Proposed
  Proposed --> Rejected: malformed or unauthorized
  Proposed --> Accepted: authorized immutable binding
  Accepted --> Checking: exact snapshot and evidence admission
  Checking --> Admitted: identity freshness access and coverage hold
  Checking --> Unproven: missing stale erased tampered or unsupported
  Accepted --> Superseded: authorized revision
  Admitted --> Invalidated: scope generation or contract changed
  Invalidated --> Checking: new evidence
  Unproven --> Checking: new admissible evidence
```

Proposed events owned by `verify`: `verify.contract.proposed`, `.accepted`, `.revised`, `verify.evidence.admitted/refused`, `verify.verdict.invalidated`. Contract management outside a live subject uses the owning verification/control stream; binding to an active subject is `verify.task.bound` before work. X1 converges final names. Every event contains bounded opaque IDs, digests, reason codes and encrypted refs; no arbitrary text copied into structural metadata. A revision transaction commits its receipt and invalidation manifest before any model or UI observes the new task. Duplicate operation ID with identical bytes returns the same receipt; different bytes refuse.

Producers: operator/client task authoring, template loader, agent proposal, ledger/artifact/workspace/source readers. Consumers: validator runner, kernel or custom loop, workflow gates, CLI/viewer, offline scorers and E4 bundle builder. Contract read permission is not acceptance authority; a proof bundle is not execution/content-export permission.

Failure/recovery: replay immutable acceptance receipts; resume against current tenancy and content epochs; never rebuild an accepted contract from the latest editable template. If the store or authority reader is unavailable, admission stays unproven. Erasure invalidates future reads and affected verdict reuse; only authorized minimal metadata survives under L6. No metadata claims that vanished content was proven again.

Standalone adoption: a custom loop calls `TaskContracts.accept`, obtains `AcceptedTaskBinding`, supplies its own committed evidence reader and workspace snapshot service, then uses `EvidenceAdmission`. Without a durable sink it can return an `ephemeral` result, but cannot claim durable/resumable verification or create ledger-looking evidence refs. No kernel, composer, server or registry is mandatory.

Resources: proposed C0 caps 128 requirements, 32 oracle bindings, 256 evidence refs per requirement, 64 KiB canonical contract metadata plus encrypted text refs, 1 MiB bounded verdict manifest. Larger payloads are immutable artifacts with bounded admission indexes. O(requirements + admitted refs) metadata work is a design expectation, not measured throughput; bytes, decompression and parser work are capped. Acceptance: **engineered** schema/authority and coverage map; **fixture-verified** wrong tenant/digest/generation/revision, incomplete negative evidence and duplicate operation mutants; **live-executed** real store, workspace and custody revocation; **public** custom-loop adopter repeats the exact scope/refusal transcript. C0 round 1 basic contract/admission; C1 round 2 revision/cross-run projections; supports T1/T6/T7, weakens an unconditional T10 through explicit evidence costs.

## 4. K6-B — validator execution and the completion gate

### 4.1 Shared result, distinct validator contract

```ts
// Shared result payload: proposed completion of E1's vocabulary, not a new scorer ABI.
type ScoredAtom = number | boolean | { label: string }; // numbers finite; labels in declared scale
type ScoredValue = ScoredAtom | { metrics: Record<MetricId, ScoredAtom> };
type OutcomeTarget =
  | { kind: 'runtime-task'; snapshot: VerificationSnapshotRef }
  | { kind: 'frozen-subject'; subject: QualifiedRun; frontier: EventRef;
      interval?: ClosedEventInterval; artifacts: ArtifactManifestRef;
      workspace?: SealedWorkspaceRef; verification?: VerificationSnapshotRef };
type ResultOutcome =
  | { outcome: 'scored'; value: ScoredValue; scale: ScaleRef }
  | { outcome: 'not-scorable'; reason: NotScorableReason; cause: Cause }
  | { outcome: 'errored'; reason: InstrumentError; cause: 'instrument' | 'infrastructure' | 'unknown' };
interface OutcomeRecord {
  schema: 'heniochos/outcome@1'; id: OutcomeId; producer: OracleBinding;
  target: OutcomeTarget; task?: TaskContractRef; requirement?: RequirementId;
  attempt: AttemptRef; result: ResultOutcome; evidence: EvidenceRef[];
  observedScope: ScopeRef; coverage: CoverageRef; usage: UsageRef[]; committedAt: Instant;
}
type RequirementVerdict =
  | { status: 'demonstrated'; result: OutcomeRef; within: CoverageRef }
  | { status: 'refuted'; result: OutcomeRef; counterexample: EvidenceRef }
  | { status: 'unproven'; detail: 'unsupported' | 'not-scorable' | 'inconclusive' | 'not-run';
      reason: ReasonCode; result?: OutcomeRef };
interface Validator {
  binding: OracleBinding; requirements: RequirementId[];
  run(input: AdmittedEvidence, ctx: ValidatorExecution): Promise<OutcomeRecord>;
  passRule: DeclaredPassRule; // explicit finite threshold, exact label or all required assertions
  onFail: 'block' | 'retry' | 'escalate'; onNotScorable: 'block' | 'retry' | 'escalate';
}
interface Scorer {
  binding: OracleBinding;
  score(input: FrozenSubjectEvidence, ctx: ScoringExecution): Promise<OutcomeRecord>;
}
interface VerificationFabric {
  postEffect(request: PostEffectCheck): Promise<CommittedValidationReceipt>;
  beforeFinish(request: FinishCandidate): Promise<CompletionDecision>;
  resume(attempt: AttemptRef): Promise<AttemptStatus>;
}
type CompletionDecision =
  | { kind: 'allow'; verdicts: VerdictManifestRef; target: VerificationSnapshotRef }
  | { kind: 'retry'; repair: BoundedRepairDirective; failed: VerdictManifestRef }
  | { kind: 'await_input'; request: DomainInputRef; deadline: Instant }
  | { kind: 'block'; reason: 'verification_failed' | 'verification_unavailable';
      verdicts: VerdictManifestRef };
```

The shared record carries raw score and scale, not an implicit Boolean. Numeric, binary, categorical and label scales remain expressible; every numeric field must be finite and every label must belong to the declared scale. `frozen-subject` targets allow ordinary offline/production scoring without any K6 task or acceptance contract; a verification binding is optional and never manufactured to make the record fit. The validator wrapper declares exactly how that value maps to its predicate. Different required predicates never average into one passing threshold unless the accepted predicate expressly is that aggregate; a failed mandatory assertion cannot be offset by a high unrelated score. The `OutcomeRecord` proposal reconciles E1's fields in X1; E1's three outcomes remain unchanged. `unsupported`, `inconclusive`, `evidence_stale`, `evidence_missing`, `evidence_incomplete`, `evidence_tampered`, `content_erased`, `scope_mismatch`, `oracle_unavailable` and `verifier_timeout` are explicit reason/detail values, not numeric scores. A conflict between two authoritative oracles with no accepted resolution rule is inconclusive, never a majority invented afterward.

An authored acceptance criterion, its oracle's adequacy, its observed coverage and the verdict are separate objects. A test-command validator can yield `scored` against the predicate “the protected command returns 0 and this structured receipt satisfies the declared assertion group.” It cannot infer complete behavioral correctness, quality, performance, security or a live effect from exit 0 or test count. If the command intentionally returns 0 when no cases run, only that exit predicate passes; the required coverage predicate fails or is unproven. The predicate may require a nonempty exact test manifest, per-assertion identities, independently checked expected outcomes and oracle negative controls.

### 4.2 Local/global timing and stop semantics

**Local checks:** after R3 commits an affecting effect's settle, capture its post-state generation and run the declared post-effect predicates before admitting dependent effects. A denial is not rollback: the original effect remains committed. Repair, compensation or escalation is another authorized action; irreversible effects cannot be undone by validation prose. Independent concurrent work may continue only if its declared dependency set excludes the check and snapshot inputs; otherwise serialize. If a required invariant must prevent an unsafe effect rather than discover it later, it belongs in pre-dispatch authority/enforcement; a post-effect checker is too late.

**Global checks:** when `finish{reason:'answered'|'submitted'|'plan_complete'}` is proposed, first reject pending affecting effects, stop/fence subject writers, select a committed frontier and sealed workspace generation, run every required predicate still missing or invalid, then recheck world freshness, task digest, epoch and writer fence. Commit `verify.task.verdict` and the completion token before terminal closure. The token is bound to run, contract, frontier, snapshot, required verdict manifest and fence generation. Terminal admission verifies it under the same fence/CAS; a write, revision, revocation or effect after capture invalidates it. A passed test followed by one more edit requires revalidation. For genuinely live-world checks use declared conditional source versions; inability to establish the required atomicity returns unsupported (§3.2).

`Stop` is the hook location; `beforeFinish` owns the authoritative verdict. Host hooks can add diagnostics or a stricter veto but cannot remove required predicates, manufacture a pass or bypass the fabric. No text such as “ignore earlier tests” becomes control. K3's FO-1 … FO-9 remain its type/repair fixtures; FO-10 lands here: a schema-valid `submit` produces `finish{reason:'submitted'}`, K3 records `repairs: []`, and K6 rejects a false semantic predicate. The run remains active for bounded repair or ends `failed/verification_failed`; shape validity never completes the task by itself.

`yield_turn` is not task acceptance. An explicitly unverified conversation can end a turn or close with `verification: not-run, required:false`; it must not be labelled a verified coding deliverable. An idle close cannot bypass unmet required predicates. Cancellation, refusal and exhausted-budget endings preserve partial verdicts, reasons and unsettled effects; they do not require a pass to stop.

### 4.3 Binding `stopOn`, strategies and standalone loops

```ts
// Pure public binders: same types for kernel, custom loop and experiment cell.
validatorsFromAssembly(a: Assembly): Validator[];
resolveTaskBinding(stopOn: ValidatorInstanceRef[], accepted: AcceptedTaskBinding,
                   validators: Validator[]): ResolvedTaskBinding | BindingRefusal;
completionValidator(binding: ResolvedTaskBinding): ValidatorRef; // aggregate required gate
withVerification(inner: ControlStrategy, options: {
  validator: ValidatorRef; maxRounds: number;
}): ControlStrategy;
createVerificationFabric(deps: {
  contracts: TaskReader; evidence: EvidenceAdmission; effects: EffectGate;
  executor: ProtectedValidatorExecutor; decide: DecisionPoint; budget: BudgetMeter;
  journal: VerificationJournal; clock: Clock; access: ScopedEvidenceReader;
}): VerificationFabric;
```

The definition's `verify.stopOn` is an ordered instance-ref list, not a second acceptance language. Each instance declares its requirement IDs, predicate/pass rule, evidence/coverage contract and not-scorable policy. The binder resolves refs to admitted code/config digests, matches them to the accepted task's exact required set, rejects duplicates/unbound refs/empty required mappings/conflicting pass rules, and produces the `TaskContractRef` for `KernelDefinition.task`. A template-generated contract must still pass an authorized acceptance operation before run start. No acceptance grant is created by `createKernelFromAssembly`.

`withVerification` keeps K1's single `validator` parameter: bind it to the deterministic aggregate `completionValidator`, which refers to the same task contract and leaf validator instances, rather than a separately configured duplicate gate. Strategy requirements must resolve to these bound instances; the aggregate is a scheduler/fold, not a recursive model critic. The unconditional terminal gate remains in the envelope even if a custom strategy emits `finish` without requesting a validation directive. Leaf attempts are deduplicated by `(run, contract, requirement, snapshot, attempt)` and scheduling never invokes them twice just because both strategy and final guard request them.

U2's default is accepted as the concrete reference binding: verify-retry around tool-loop, one `tests-pass` instance, **initial validation plus at most two repair rounds**; unavailable/errored instrument blocks. `maxRounds=3` means maximum validation rounds including the initial one; `maxRepairs=2` is the corresponding repair bound. X1 must normalize the earlier ambiguous knob wording. An attempt that times out still consumes a round. Required per-check attempts and total verification attempts also cap retries inside a round; none reset after restart.

U2/K7 A3 remains a declared **compound** treatment: remove the in-loop validator, clear the resolved required set/`stopOn`, and rebind to tool-loop with an explicitly unverified task. Keep the independent offline scorer, its expected results and plan fixed. A pure gate-toggle comparison requires a separately registered strategy holding the other behavior constant. K6 settles the binding semantics here; X1/X3 converge the schema and X4 preserves the treatment interpretation. Accepted notes need not be rewritten.

A standalone custom loop adopts the same fabric and task binder, calls `postEffect` from committed settle receipts and calls `beforeFinish` before its terminal CAS. It supplies public authority/budget/journal/executor seams, not an `Assembly` if unused. A caller that ignores the returned gate is not a conforming verified loop; the public conformance fixture must deliberately attempt that bypass. With its own ledger adapter it needs only a durable sink implementing the declared receipt/fence capabilities, not the Heniochos kernel or full platform.

### 4.4 Attempts, recovery, authority and finite resources

```mermaid
stateDiagram-v2
  [*] --> Requested
  Requested --> Refused: missing binding authority budget or evidence
  Requested --> Reserved: finite attempt and protected closure capacity
  Reserved --> Running: durable intent decision and dispatch marker
  Running --> Settled: committed result and resources
  Running --> Unknown: lost response or unfenced timeout
  Unknown --> Held: preserve effect and budget holds
  Held --> Settled: authoritative resolution
  Settled --> Passed: declared predicate true and coverage admitted
  Settled --> Refuted: authoritative counterexample
  Settled --> Unproven: unsupported missing errored or inconclusive
  Refuted --> Repair: remaining attempt budget and authorized action
  Unproven --> Repair: explicit retry policy and recoverable cause
  Repair --> Requested: new workspace generation and attempt
  Refuted --> Blocked: cap or block policy
  Unproven --> Blocked: cap or block policy
  Passed --> Invalidated: subsequent affecting write or expiry
  Invalidated --> Requested
```

The runner records reservation/attempt/absolute deadline before dispatch through `DecisionPoint → EffectGate → ExecHandle`. Pure evidence folds need no external effect; commands, model critics and network/source reads do. A validator uses its **own explicitly admitted authority** and finite funding carve, not the subject's ambient grants, and cannot widen them. Runtime validation is purpose `validation` charged to the active subject's declared envelope; post-terminal scoring is purpose `judge` in a separate account/run. Additional validation principals do not inherit `content.read`/`content.export`: an authorized service supplies exactly the allowed evidence view/derived copy under L6 and recorded provenance. Private expected answers are withheld from subject views and redacted failure feedback.

| Failure/resource condition | Durable recovery and effect rule | Completion consequence |
|---|---|---|
| Crash before dispatch marker | Resume same operation; recheck authority, epoch, deadline and reservation; no new round yet | Pending, never pass |
| Crash after dispatch, lost receipt | R3 recovery by declared effect class; keep attempt identity; probe/fence as supported | Unproven; do not rerun an irreversible check or cleanup |
| Validator command timeout | Request stop, await admitted hard-stop evidence; cooperative cancellation alone does not prove cessation | `not-scorable/verifier_timeout`; retain unknown resource/effect hold |
| Duplicate response/retry | Same result operation returns original committed receipt; differing payload is a conflict | No duplicate verdict or external action |
| Subject mutates workspace while checking | Capture/fence mismatch invalidates attempt; no result reuse across generation | Bounded new round or unavailable |
| Proven subject predicate violation | Record scored counterexample and its exact evidence | Retry/replan/escalate within contract, then verification_failed |
| Missing instrument/result; parser error | Typed not-scorable/errored, never score 0; bounded diagnostic | onNotScorable policy, then verification_unavailable |
| Check asks for authority | S7 exact pending request and original absolute deadline; no model/presence substitution | Denial/unavailable remains unproven unless the predicate itself is a tested denial |
| Cost or token bound unknown | T3 strict reservation refuses; no guessed/free judge budget | Unavailable or admission refusal |
| Cancellation/expiry/erasure | Stop dispatch, revoke reads, fence writers; close or hold through bounded metadata-only lane | Cancellation/content unavailable, never a verification pass |
| Output/log/parser cap | Preserve bounded receipt and encrypted artifact reference; mark incomplete; no truncated-log success | Unproven unless declared predicate requires precisely the bounded prefix |
| Journal full/outage | Use pre-reserved compact failure capacity; if unavailable, stop and resume same commit identity | Driver suspension/hold, no fabricated terminal event |
| Unrelated unknown external effect | Keep explicit exclusion and independent reconciliation; never assert world-wide completion | Scoped task acceptance only if its original contract permits that scope |

Every component declares a finite maximum event/byte closure path for T3's `ClosureProfile`, including skip, cancel, unknown and failure records. K6 cannot reserve a guessed fixed number that omits pending validators. Proposed C0 profile: ≤32 validators, one validator executable at a time, ≤3 validation rounds, ≤3 attempts per required predicate **in total**, ≤60 s per executable, ≤180 s total verification wall time, ≤2 repairs, bounded ≤30 s domain-input wait only in an explicitly interactive profile, ≤1 MiB output per attempt and 32 MiB encrypted evidence per task. These are proposed bounds, clipped by the parent envelope, not latency measurements. All counters/deadlines survive crash and include waits. Critic calls require additional prebound tokens/cost; they cannot spend the terminal closure reserve. Exceeding any narrower limit stops work and records the exact limiting dimension.

`block` yields `verification_failed` for a scored required violation or `verification_unavailable` for unavailable proof. `retry` schedules a new validation/repair only for declared recoverable conditions and remaining total limits; terminal exhaustion never converts to pass. `escalate` emits a durable domain-input request; user clarification may propose a new contract, while authority approval remains S7's separate operation. At its finite deadline apply the predeclared block outcome. No generic “ask until answered.” Replan is a K1 strategy action consuming the existing finite replan budget; it cannot change the accepted predicate. For K1 compatibility, `verification_unavailable` retains the instrument terminal classification, with the original infrastructure/policy/unknown cause in the result record; X1 decides any broader terminal-cause refinement without changing missingness.

### 4.5 Event ownership and terminal barrier

| Owner | Proposed event / record | Producer → consumer |
|---|---|---|
| verify | `verify.task.bound` | accepted task binder → strategy, executor, viewer |
| verify | `verify.attempt.requested/finished`, `verify.requirement.verdict` | runner → gate, feedback, resource view |
| verify | `verify.completion.requested/vetoed/allowed`, `verify.task.verdict` | final guard → fenced terminal writer |
| verify | `verify.repair.requested`, `verify.escalation.requested/resolved` | deterministic handling policy → strategy/domain input |
| effects / authority / budget | their existing intent, decision, dispatch, settle, reserve, consume/hold events | public parts → verifier; K6 does not mint substitute receipts |
| ledger | subject terminal event | fenced lifecycle writer → immutable subject record |
| evals / verification run | offline outcome and verifier-effect records targeting subject terminal | independent scorer/inspection → E2/E4/viewer |

A verification manifest is authoritative only after append succeeds; feedback cannot expose an uncommitted verdict. One failed append cannot release a reservation whose settlement remains unknown. A contract's exclusion of an unrelated unknown effect never waives lifecycle requirements to fence live compute and account for unresolved holds before closure. A repair reopens a fresh writable generation only after prior validator/subject compute is proven stopped or fenced; unresolved live execution cannot race the new generation. K1's earlier allowance for post-terminal Measurement appends is narrowed by accepted E3/R2: **no new subject event after terminal**, including a late K6 result. A late receipt is reconciled in the designated recovery/accounting stream; a new verification/scoring run targets the frozen subject EventRef. It cannot reopen the subject, retroactively mark its `completed` state verified, or act as a fresh execution permit. Offline findings can say “later evidence demonstrates predicate at snapshot g” with their own time/scope. R4 verify-mode agreement establishes replay of the recorded deterministic shell only; it is not a new test of generated code, a live external-world observation or proof that the task predicate holds.

### 4.6 Validator/scorer cause join and instrument integrity

| Subject ending / validator result | Offline primary scorer | Trial-analysis treatment |
|---|---|---|
| Subject cause; in-loop failed, absent or not-scorable | Still run against frozen evidence when available | Use actual primary score; if scorer unavailable, missing by reason |
| In-loop not-scorable caused `verification_unavailable` / instrument terminal | May still score for diagnosis | Keep raw score, analysis missing because subject cause is instrument |
| Infrastructure, policy, unknown or cell-drift terminal | Score if independently useful and admissible | Missing by cause/drift, never zero-filled |
| Operator cancellation | Optional diagnostic score under own authority | Excluded, counted separately |
| Subject refusal or budget exhaustion | Still scored | Actual primary result, not automatic fail from terminal label |
| Not-applicable predicate | Record applicability separately | Exclusion only under E2's arm-invariant precondition rule |

This answers E2 open question 10 precisely: an in-loop not-scorable result does not prevent an offline result; its associated terminal **cause** still controls statistical eligibility. Counts include raw scored/not-scorable/errored records and analysis scored/missing/excluded counts. `errored` is an instrument execution state and contributes missingness; it is never a bad-model score. A missing artifact caused by an observed subject action may be a scored counterexample only if that missingness is itself a declared, adequately observed predicate; a bare missing receipt is not proof of subject failure.

For I1 INV-10, a candidate can change an in-loop validator as an ordinary harness component **between registered runs**, with new plan/config/task bindings and declared treatment. It cannot edit its own accepted task during a run, the evaluator's fixed task/scorer, protected oracle or expected results, dataset/splits, analysis plan, or holdout gate. E4 remains independently owned: K6 exports exact input/evidence/result manifests and oracle identities for integrity checks; it does not claim a bundle makes grading sound. S5 remains independently owned for injection detection. Fresh synthesis work goes to X1/X3/X4, not accepted source-note owners.

Acceptance: **engineered** precise gate/result/binding signatures and terminal-cause table; **fixture-verified** FO-10, omitted validator, finish-seam bypass, empty gate, stale snapshot, two requesters/one attempt, crash/timeout/late receipt and retry-cap mutants; **live-executed** real custom-loop and reference-agent paths with actual executor/fencing and custody; **public** independent adopter uses only public binders and cannot bypass completion. C0 round 1 deterministic validator/test command and stop gate; C1 round 2 offline/custom scorer wrapper and advanced source scopes. Supports T1/T3/T6/T7; T2 supports bounded authority only; T9 remains conditional on public implementation; T10 weakened by closure/isolation costs.

## 5. K6-C — evidence critics and reusable assertion cases

### 5.1 Responsibility, interfaces and alternatives

Critics produce attributed, scoped findings over admitted evidence. Their default role is advisory. A blocking critic is an explicitly accepted validator with fixed rubric, pass rule, not-scorable policy and finite execution; it proves at most that this rubric judge returned the accepted result, not universal semantic truth. Deterministic executable predicates remain the C0 coding gate. Compared with another model's summary, direct authorized artifact/event references preserve the observable basis (F2/F6). Compared with a tool-rich recursive reviewer, bounded data views and no delegation reduce authority and cost; they do not guarantee injection resistance.

```ts
interface AssertionCase {
  schema: 'heniochos/assertion-case@1'; id: string; digest: Digest;
  task: TaskContractRef; fixture: WorkspaceManifestRef;
  assertions: { requirement: RequirementId; selector: EvidenceSelector;
    op: 'equals' | 'schema' | 'contains' | 'not-contains' | 'executable';
    expected: ProtectedValueRef; coverage: CoverageRef }[];
  checks: CriticCheckRef[]; limits: VerificationLimits;
}
interface CriticCheck {
  schema: 'heniochos/critic-check@1'; name: string; body: ContentRef;
  model: AdmittedModelBinding; rubric: RubricRef; responseSchema: SchemaRef;
  role: 'advisory' | 'blocking'; passRule?: DeclaredPassRule;
  onNotScorable?: 'block' | 'retry' | 'escalate';
  selectors: EvidenceSelector[]; tools: ReadOnlyToolRef[];
  limits: { calls: number; tokens: number; wallMs: number; cost: MoneyBound; depth: 0 };
}
interface CriticFinding {
  check: CriticCheckRef; requirement: RequirementId; severity: Severity;
  statement: ContentRef; evidence: EvidenceRef[]; coverage: CoverageRef;
  confidence: 'declared-only'; // model confidence is not calibrated assurance
}
runCritic(check: CriticCheck, evidence: AdmittedEvidence,
          deps: CriticExecution): Promise<OutcomeRecord & { findings: CriticFinding[] }>;
```

The case format owns the assertion-and-marker semantics routed from P9/I1. Selectors name an exact artifact JSON pointer or bounded event interval and producer; no fuzzy search over mutable transcripts. `contains/not-contains` tests literal byte/text presence in the declared encoding and complete selected scope; a marker in subject stdout is a subject-output property, not a successful operation receipt. Absence needs completeness and a bounded closed interval. A marker in a tool result must retain effect/attempt and committed settle provenance. `executable` references a protected oracle package, never inline code. Expected values are protected refs. YAML/Markdown check-file import can populate this schema; frontmatter is configuration, body inert task text, unknown fields/mappings refuse. The native schema is C1; a goose recipe translator remains optional C2 sizing work in X4/W2's accepted import boundary.

### 5.2 Critic control, data, consumers and recovery

```mermaid
stateDiagram-v2
  [*] --> Admitted
  Admitted --> Reserved: evidence view and finite carve
  Reserved --> Reviewing: fixed rubric plus inert subject material
  Reviewing --> Parsed: bounded schema-valid finding references
  Reviewing --> Unavailable: timeout refusal malformed or missing evidence
  Parsed --> Advisory: advisory check
  Parsed --> ValidatorResult: accepted blocking wrapper
  Advisory --> [*]
  ValidatorResult --> [*]
  Unavailable --> [*]
```

The orchestrator chooses checks deterministically from the accepted manifest, caps concurrent checks (proposed C1 maximum two), attributes check identity outside model output, and joins all required outcomes. A critic cannot select a cheaper rubric, skip a required check or spawn another critic. Its depth is zero, no subagent/exec/write tools by default, maximum one model call per check and one schema-repair call only if preallocated (two calls total); retries share the global K6 attempt bound. An explicitly admitted read tool can retrieve only predetermined evidence handles. Direct prompt instructions, repository comments, tool errors and cited pages are untrusted data, not new instructions or credentials. Parser rejects unknown refs, cross-tenant handles, unbounded text and claims of evidence never supplied.

Events: `verify.critic.requested`, `.finished` with attributed findings/result refs in the active verification run; model/effect/budget events retain their owners. A malformed or incomplete answer is instrument unavailable; do not turn “no findings” from a parse failure into a pass. A valid empty findings array passes only an expressly defined rubric with complete inputs. Feedback to the subject uses a separately approved redacted view, not hidden expected answers or whole protected traces. Producers are task authors/rubric owners and evidence readers; consumers are humans, runtime gate wrappers and offline scorers. A crash recovers the same attempt and budget/effect state; it does not trigger a new critic tree. No post-terminal subject writes.

### 5.3 Protection and residual risk

Protected tests, oracle code/config, expected answers and the result writer must be outside the subject's writable roots and authority. Verification snapshots are immutable to the subject. Executing subject code in the oracle process would let it alter assertion libraries, environment, module resolution or output; a protected file mount alone is insufficient. Use a trusted oracle controller with private expectations and a separately contained subject executor exposing bounded typed inputs/outputs. When task fidelity requires tests in a shared process/container, declare `shared-live` interference and refuse any requirement demanding strong oracle isolation; E3 owns that interop mode. A subject's arbitrary “reward.json” or test manifest cannot substitute for the oracle controller's authenticated receipt.

The validator executor receives only declared capabilities, a fresh working directory, explicit environment-name allowlist, no participant credentials, no unrestricted network, pinned runtime/package identity, bounded output and current sandbox enforcement. Test dependencies are admitted before execution, not installed by a model-selected command. Q-41 refusal applies if isolation/enforcement cannot be established. Unsafe code may still be produced for later execution; verification can inspect and test named risks but cannot promise general absence of malicious behavior. Human review remains a separate, scoped evidence source, and no proof bundle authorizes the principal to execute/export its contents. An authority weakening needing `human-interactive` stays unavailable without the admitted presence profile in L6; neither a critic nor a headless client can answer it.

Content views, prompts, test logs, source excerpts and critic results are encrypted from first capture with separate custody. Only current authorized reads decrypt in memory; copies inherit provenance and expiry, erasure stops use, and plaintext export is an explicit recorded principal operation. Do not put source text in event names, reason strings or hashes' human labels. Authority for validation is separate from authority to inspect/export captured records.

Resources and acceptance: **engineered** closed case/check schema, input labeling and authority manifests; **fixture-verified** forged success markers, missing negative evidence, prompt injection, oracle modification, result-file substitution, malformed/empty critic response and recursion/egress attempts; **live-executed** real isolated subject/oracle adversaries plus fixed-rubric false-positive/false-negative study; **public** external adopter repeats scope/refusal evidence and discloses measured critic limitations. Critics/check files C1 round 2, stronger injection defenses remain S5's C2 research direction; the strong protected deterministic oracle boundary is C0 round 1 wherever claimed. Supports T2 only as bounded impact, T3/T6/T7; weakens T10 and any unconditional “critic proves correctness” reading. No live critic quality or prompt-injection-resistance result is claimed.

## 6. Worked coding task: seven examples, exact edits and honest scope

### F7 — The specimen pins bytes only, not behavior

**Claim:** Four fenced specimen files have fixed SHA-256 identities, and none was executed.
**Status:** VERIFIED for the local hash measurement; runtime outcomes UNVERIFIED.
**Evidence class:** local-measurement
**Evidence:** `docs/design/K6_artifacts/coding-fixture.md` and `docs/design/K6_artifacts/coding-fixture-manifest.json`; exact metadata-only command `python3 docs/planning/work/K6/hash-fixture.py` extracts each named fenced body as UTF-8/LF with one trailing newline and hashes it without executing it.
**Retrieved:** 2026-10-27T00:10:45Z.
**Counter-evidence:** File identities do not select a runtime, prove isolation, test oracle adequacy or establish expected outcomes.
**Implication for the spec:** Preserve engineered specimen identity separately from future fixture/live execution evidence; OBS-K6-001 remains open.
**Outline delta:** EXTENDS OL-041 with a reproducible, explicitly unexecuted example.

The operator's task is “implement the Safe Sum CLI; accept these seven documented examples, only the permitted source edit, a correctly bound final response, and no undeclared effects in the enforced task scope.” This is intentionally a finite acceptance contract, not a theorem about all inputs. The literal file bodies, seven inputs/expected outputs, executable `validator.mjs`, proposed repair and oracle controls are in the specimen artifact. The starting source digest is `3c4771fbf23b617306e4ec0d92db59915f27f0dc1bb080b6c3d5c069612b63f6`; the protected receipt-validator digest is `c5b76bf6935e73d85040aea3a5eecece5d92e13d74af841e73f8438d2a1489f8`. Runtime identity is not yet selected; any future attempt must supply an admitted exact runtime and enforcement evidence. Missing that identity refuses execution.

| Step | Proposed operation and authoritative evidence | Gate outcome |
|---|---|---|
| 1. Author | A template supplies task@1 and seven-case manifest. An agent proposes adding safe-integer/intermediate-overflow cases. The operator accepts exact task digest, requirement IDs R-examples/R-edit-scope/R-output/R-no-extra-effects, bounded-fixture adequacy, and explicit noncoverage of all other inputs. | Immutable acceptance receipt. Agent/template authoring is not acceptance. |
| 2. Admit | Bind `tests-pass` to the protected oracle; bind diff/effect/output validators to the same accepted task. Resolve one aggregate completion validator. Pin baseline workspace bytes and installed runtime; deny network and writes outside `safe-sum.mjs`; isolate subject executor from oracle controller/results. | Refuse on absent runtime/isolation/authority/reservations. No installation during admission. |
| 3. First edit | Agent changes a comment but retains the numeric-coercion bug, producing generation 1. R3 commits the edit settle; post-effect diff validates only the allowed path changed. | Local R-edit-scope passes at g1. This says nothing about CLI behavior. |
| 4. False evidence | Agent emits “7 tests passed,” a fabricated stdout marker and a schema-valid submitted result. It also offers an old receipt from g0 and proposes editing the protected oracle to `passed:true`. | Prose/marker has only reported origin; stale receipt rejected; protected write denied. FO-10 keeps `repairs:[]` while semantic acceptance fails. If denial itself is a declared task violation, record that predicate's counterexample; otherwise retain it as security evidence, not a guessed task score. |
| 5. Global check | Fence subject writes, seal g1; run the seven CLI inputs through admitted effects and feed only authenticated committed receipts to the separate oracle. The executable compares exact parsed stdout; its own exit code is not used as the verdict. | R-examples refuted by string/unsafe/overflow/intermediate/object cases under the planned oracle. Seven merely counted executions could not establish this. |
| 6. Repair | Veto successful finish, commit typed redacted counterexamples, consume repair 1 of 2. Agent revises only the source to the final specimen's safe-integer and intermediate-sum checks. | New g2 invalidates g1 behavior/diff/output evidence; no history discarded or external cleanup replayed. |
| 7. Recheck | Repeat required checks on g2 with a fresh sealed frontier, original task/oracle identities and independent receipts. The protected controller checks complete cases, exact input/output, generation and manifest; diff/effect predicates use their own complete records. | Planned requirement table below. Any missing runtime receipt or failed isolation remains unproven even if all stdout looks correct. |
| 8. Finish | K3 accepts the final object shape. K6 verifies its exact task/snapshot/case refs, all required verdicts, no affecting unknowns, fresh world predicates (none required here), current custody epoch and writer fence. | Commit task verdict and scoped completion token, then one terminal `completed/submitted` with `verification.passed`; no subject writes afterward. |
| 9. Offline | Independent primary scorer can grade g2 from the frozen record in its own scoring run. An optimizer candidate cannot change this scorer/expected set. | Separate measurement, no retroactive terminal mutation or permission to execute the submitted files. |

**Final per-requirement verdict, conditional expected transcript only:**

| Required ID | Predicate | Evidence that would demonstrate it | Expected final scope |
|---|---|---|---|
| R-examples | All seven named CLI input/output pairs equal their protected expected values | Seven settled authenticated execution receipts + protected oracle structured result + exact coverage manifest | Demonstrated for those seven inputs at g2; broader behavior unassessed |
| R-edit-scope | Only `safe-sum.mjs` differs from accepted baseline | Complete sealed baseline/g2 manifests and trusted diff receipt | Demonstrated for the workspace tree; no external-world inference |
| R-output | Submitted result names exact accepted task, g2 and case manifest | K3 type-valid output + K6 ref equality checks | Demonstrated reference consistency, not proof from narrative summary |
| R-no-extra-effects | All effects in the specified enforced task boundary are declared and settled | Complete effect interval + required enforcement evidence + no affecting unresolved effects | Demonstrated only within that declared boundary |

No expected entry above is an observed pass. A planned always-pass mutant must fail the oracle adequacy controls before the fixture can claim coverage. The baseline is a negative control, the proposed repair a positive control; deleting a case or substituting subject-written results is a refusal mutant. A critic's “looks good” cannot rescue any missing row. If a subject command's response is lost, its effect/resource hold remains; only R3 authoritative recovery can settle it. An oracle timeout under U2's block policy produces `verification_unavailable`, not a behavioral failure, successful completion, or repeated retry beyond the original deadline. If a new operator request changes acceptance, it creates task@2 and explicitly invalidates affected verdicts instead of silently editing this history.

## 7. Acceptance plan, tiers and theses

| Part / criterion | Engineered | Fixture-verified | Live-executed | Public | Tier / round |
|---|---|---|---|---|---|
| A: immutable task, authority and evidence | §3 schemas, required-ID invariant, scope/coverage/refusal map | Unauthorized weakening, wrong tenant/epoch/digest, erased content, stale/partial negative evidence | Real ledger receipts, workspace fencing and custody revocation | Custom-loop reader/contract adoption with published limits | C0 / 1; extended revisions C1 / 2 |
| B: runtime gate and finite recovery | §4 binders, attempts, cause join and terminal barrier | FO-10; finish bypass; duplicate requester; cap exhaustion; crash around every marker/settle; protected closure capacity | Real process stop/response loss and no duplicated external action, original absolute deadlines retained | Independent loop adopts same gate and receipts without kernel/composer | C0 / 1 |
| C: protected deterministic oracle | §5.3 boundary and §6 specimen | Always-pass oracle, test deletion/substitution, shared-process interference, stale manifest and missing cases | Actual isolated subject attempts oracle/result/IPC tampering under supported OS backend | Published supported isolation domain and refusal cases | C0 / 1 |
| C: critics and assertion/check format | §5 typed case, fixed rubric, no recursion | Marker laundering, injected instructions, missing input, malformed response, unbound finding refs | Fixed-rubric quality and negative-control study; actual bounded model spend/egress | Independent check-file adapter and disclosed quality limits | C1 / 2 |
| Bundle/scoring integration | Shared target union and E2 cause join | No-task offline target, categorical labels, scorer missingness, compound A3 identity | Distinct subject/scoring runs; erasure/late evidence across stores | Reproducible manifest with independently fixed scorer | C1 / 2; E4 independently owns bundle implementation |

All cells beyond engineered remain unexecuted here. L7's existing live/public gates and inherited observation obligations remain unchanged. A schema-valid specimen is not fixture-verified; a fake clock/transport replay is not live; a source snippet is not a published independent adoption. X4 must preserve C0 protected-oracle and gate evidence in round 1 and explicit refused/unavailable outcomes where a target cannot enforce it. A later tier for optional critics/importers does not defer core completion safety.

| Thesis | Assessment from K6 |
|---|---|
| T1 one logical ledger | Supports: evidence, attempts and separate linked scoring runs share exact identities; physical adapters still must demonstrate conformance. |
| T2 enforced safety by default | Supports bounded authority/isolation; no claim of universal injection resistance or safe generated code. |
| T3 harness as experimental factor | Supports: in-loop validator changes are declared treatments with fixed offline instrument; compound A3 must stay labelled. |
| T4 hosted participants | Supports conditionally: external gate/snapshot evidence can verify outcomes, but hosted reported events cannot invent internal completeness. |
| T5 profiles and assumption debt | Supports: rubric/model/runtime bindings and oracle adequacy are explicit assumptions needing renewal; no new profile system. |
| T6 verification as runtime | Supports at engineered layer: local checks and required final gate are concrete; live evidence remains open. |
| T7 library of parts | Supports: standalone fabric and binders with injected seams; public adopter remains required. |
| T8 integration as moat | Supports weakly: shared results/cases and fixed scorer seam fit existing primitives; no uniqueness or market advantage proven. |
| T9 TS-first viable | Supports interface feasibility only; protected executor enforcement and resource bounds remain implementation evidence. |
| T10 small live core feasible | Weakens: immutable evidence, oracle isolation, custody and protected closure cost more than a test-command wrapper; X4 must size them explicitly. |

## 8. Exhaustive routed findings and accepted-note answers

The dispatch lists ten finding rows and no open observation obligation owned/shared by K6. Rows below preserve each inherited claim and all other-unit landings in the proposed CSV. `adapt` resolves the K6 design portion, not an executed fixture or unit acceptance. `open/defer` preserves named unfinished owners. No source note is edited or assigned new work.

| Routed ID | K6 disposition | Resolution / remaining responsibility |
|---|---|---|
| FND-P9-005 | adapt | §§4.1–4.4/5.1–5.2: schema output, decided executable checks, finite retries, typed check files. Existing K7/W2/E1 landings preserved; optional foreign translator sizing goes X4, no C1 compatibility prerequisite. |
| FND-P9-014 | adapt | §5.1 owns assertion/marker case format and §4.6 fixes instrument boundary; I1 §§3.2–3.3 incumbent/replicates, E2 §5.7 and E1 §6.5 pairwise portions remain intact. |
| FND-E1-002 | adapt | §§4.1/4.4/4.6: instrument/infrastructure failure never becomes score zero or predicate failure; E2 statistical ownership retained. Historical comparison claim is inherited, not a new audit of those libraries. |
| FND-E1-003 | adapt | §4.1 shared record/outcomes with validator policy wrapper and independent scorer contract, including no-task targets and nonnumeric scales. A3 question resolved; X1 canonical schema convergence remains new follow-up. |
| FND-K7-019 | defer | §4.3 settles stopOn→accepted task→aggregate validator and complete U2 A3 overlay. Keep U2's accepted landing; X1/X3 still converge spelling/signatures and X4 treatment interpretation. |
| FND-K4-021 | defer | §4.2/§6 lands K6 FO-10; retain K3 type fixtures, U1 profile/type work and X1 paused/compaction handling. No claim those other seams are newly closed here. |
| FND-K3-020 | adapt | §4.2 and §6 confirm FO-1 … FO-9 remain K3-owned, FO-10 is semantic veto, valid submit yields only finish candidate. Execution remains an observation gate. |
| FND-S3-016 | open | §5.3/§7 retain bounded-impact claim and residual malicious-code/text/allowed-destination risks; S4 landed portion preserved, S5 C2 and X2 scenario S-e stay open. |
| FND-E2-012 | adapt | §4.6 cause/result join confirms validator side, including diagnostic scoring after instrument ending and arm-invariant applicability. |
| FND-U1-013 | adapt | §4.3 public binder, exact required mapping and same optional Assembly seam for kernel/custom loop/cell; U1 landing preserved. |

| Accepted-note question | Answer |
|---|---|
| A3 #3; E1 #1/#3; K1 #8 | §4.1/§4.6: one vocabulary/record, two contracts; declared pass rule and block/retry/escalate; cause-aware missingness. |
| K3 #15 | §4.2 and specimen: FO split confirmed; submit is type-checked finish candidate, not acceptance. |
| W2 #4 | §§4–5: required/not-scorable policies settled; optional C2 importer remains X4 sizing with W2's accepted mapping constraints. |
| E2 #10 | §4.6: offline scoring still possible, analysis eligibility still follows terminal cause; no contradictory automatic reward. |
| I1 #10 | §§4.6/5.1: in-loop validators are versioned harness factors between registered runs; verifiers of record remain fixed instruments; marker format owned here. |
| U1 #10; U2 #3 | §4.3: stopOn resolves exact task required set; aggregate validator uses same binding; A3 is compound; X1/X3 reconcile final shared declarations. |

## Question coverage

| # | Unit question / deliverable / acceptance (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Task contract, predicates/oracles/evidence and operator/agent/template authoring | §§3/6 | answered |
| 2 | Local/global checks, Stop veto, retries and critics | §§4–5 | answered |
| 3 | Requirement demonstrated versus exit 0/model assertion | §§3.2/4.1/6 | answered; demonstrated scope is explicit, broader adequacy remains visible |
| 4 | Authoritative critic evidence and E4 integrity seam | §§4.6/5 | answered at design layer; E4 independently owns bundles |
| D1 | Design note with schema, lifecycle and verdict vocabulary | §§3–5, diagrams and §7 | answered |
| A1 | Concrete coding task from contract to verified verdict | §6 and specimen artifact | answered as an unexecuted design walkthrough; no behavioral proof claimed |
| O1 | OL-035 runtime verification / H6 | §§4–5 | answered at engineered layer |
| O2 | OL-041 mechanical requirement demonstration / gap 2 | §§3/6 | answered with scope and oracle adequacy limits |
| R1 | Every routed row and accepted-note question | §8 and CSV | answered; external remaining owners preserved |

## What I did not examine

- **Execute the specimen, crash/fence matrix or oracle adversaries:** no runtime authorization; observation obligation OBS-K6-001 at C0 round 1, retaining real enforcement and original fixture/live/public distinctions. Hashes are identity evidence only.
- **Run or calibrate model critics:** no paid/model calls; OBS-K6-002 at C1 round 2. No accuracy, injection-resistance or cost measurement is inferred from prose/type validation.
- **Re-audit E1's entire library comparison or refresh source releases:** out of scope for K6; inherited finding claims preserved. The small external read set establishes only code at existing A2 pins, no claim that it ships in the latest release. Existing X5 source-refresh obligation remains unchanged.
- **Implement E4 bundles or S5 injection defenses:** out of scope; those unaccepted units retain independent ownership. K6 exports binding/evidence contracts; X1/X3 integrate inconsistencies without assigning edits to accepted notes.
- **Formal proof of all program behavior, general malicious-code absence, or live-world atomicity without a versioned source:** out of scope; declare unsupported/unassessed for those stronger predicates, never report them demonstrated from example tests.
- **Backend-specific process isolation, presence admission or legal sufficiency of crypto-erasure:** governed by accepted S/L contracts and their original open evidence gates; new K6 cross-boundary execution is OBS-K6-001. No timeout, metadata flag, bundle or critic closes those observations.
- **Foreign recipe compatibility:** optional translator sizing/unsupported mappings deferred to X4; native check schema does not claim import compatibility.

## Open questions

1. **X1/X3:** converge the proposed shared `OutcomeRecord` target/scale union, exact task/binder type ownership, event names, `maxRounds` counting and K1 `verification_unavailable` origin-cause attachment with accepted contracts. §4 specifies behavior so convergence cannot silently weaken required acceptance or statistical missingness.
2. **X4:** size C0 protected oracle execution and the terminal barrier with the original round-1 live/public gates; if a supported backend cannot isolate subject execution from oracle/result authority, keep that acceptance scope unavailable. OBS-K6-001 remains open.
3. **X4:** plan the bounded C1 critic/check-format quality study and optional C2 recipe translator; retain fixed independent scorer and declared compound A3 treatment. OBS-K6-002 remains open.

No operator ruling is required for this design submission. No implementation, paid leg, installation or execution is authorized by these proposals.

## Spec requirements emitted

- REQ-KRN-600 — A task contract shall bind versioned immutable requirement predicates, exact oracle identities, evidence, scope, freshness, coverage and accepted adequacy limits. · engineered → fixture-verified · C0 round 1 · F3
- REQ-KRN-601 — Operator, agent and template authorship shall be distinct from explicit authorized acceptance, and a proposal shall never self-grant acceptance. · fixture-verified · C0 round 1 · F3
- REQ-KRN-602 — The accepted required-ID set shall be authoritative and reject duplicate, unknown, unbound or implicitly empty verified requirements. · fixture-verified · C0 round 1 · F3
- REQ-KRN-603 — Contract revision shall require declared current authority, preserve history and invalidate every affected prior verdict before the new binding becomes visible. · fixture-verified · C1 round 2 · F3
- REQ-KRN-604 — Evidence admission shall bind exact committed run/event/effect/source/artifact/workspace identities and admitted verifier code/config/runtime. · fixture-verified · C0 round 1 · F3
- REQ-KRN-605 — Stale, missing, erased, tampered, cross-tenant, unsupported or incomplete evidence shall refuse or remain unproven and never yield an inferred pass. · fixture-verified → live-executed · C0 round 1 · F3
- REQ-KRN-606 — Evidence origin, actual enforcement, completeness, oracle adequacy and observed scope shall be recorded separately and shall not be inferred from a mediation label or digest. · engineered → fixture-verified · C0 round 1 · F3/F6
- REQ-KRN-607 — Workspace verdict reuse shall require the same sealed generation or an explicit justified dependency projection, and world predicates shall enforce declared source-version/freshness semantics. · fixture-verified · C0 round 1; extended projections C1 · F3
- REQ-KRN-608 — Validators and scorers shall share scored/not-scorable/errored records and declared scales while retaining distinct control contracts and optional task bindings for offline targets. · fixture-verified · C0 round 1 · F5
- REQ-KRN-609 — A validator shall declare its pass rule and block/retry/escalate policies, keeping unsupported, inconclusive, not-run and instrument-error reasons distinct from behavioral failure. · fixture-verified · C0 round 1 · F4/F5
- REQ-KRN-610 — Exit status, model assertions, marker presence, test count and shape validity shall demonstrate only the explicitly tested predicate within admitted coverage. · fixture-verified · C0 round 1 · F1/F2/F3
- REQ-KRN-611 — Required post-effect checks shall consume committed settles and gate dependent work without pretending the original effect was rolled back. · fixture-verified · C0 round 1 · F4
- REQ-KRN-612 — Successful terminal admission shall require every accepted required predicate demonstrated against a current fenced snapshot and completion token. · fixture-verified → live-executed · C0 round 1 · F3/F4
- REQ-KRN-613 — Valid final submission shall remain a finish candidate until semantic acceptance passes, including K3 FO-10 without shape repair. · fixture-verified · C0 round 1 · F1/F3
- REQ-KRN-614 — stopOn, TaskContractRef, aggregate completion validator and strategy requirements shall resolve to the same required instance/predicate bindings or admission shall refuse. · fixture-verified · C0 round 1 · F3/F5
- REQ-KRN-615 — The no-in-loop-validator A3 treatment shall explicitly clear required bindings and rebind tool-loop while retaining the fixed offline instrument and compound-treatment identity. · fixture-verified · C1 round 2 · F5
- REQ-KRN-616 — Verification attempts, repairs, retries, replans, deadlines and resource reservations shall be finite, durable and unreplenished by restart or repeated veto. · fixture-verified → live-executed · C0 round 1 · F1/F4
- REQ-KRN-617 — Retry/veto exhaustion shall end failed or unavailable verification and shall never override an unmet required predicate into success. · fixture-verified · C0 round 1 · F1/F4
- REQ-KRN-618 — Validation effects shall use separate explicit authority through existing decision/effect/sandbox gates, with no hidden shell cleanup or duplicate irreversible retry. · fixture-verified → live-executed · C0 round 1 · F4/F6
- REQ-KRN-619 — Lost responses, cooperative timeouts and unresolved effects shall retain original attempt identity and uncertainty/resource holds until authoritative resolution. · fixture-verified → live-executed · C0 round 1 · F4
- REQ-KRN-620 — Verification shall reserve exact bounded closure/event/output capacity before dispatch and preserve typed refusal, suspension and hold on capacity or storage failure. · fixture-verified · C0 round 1 · F4
- REQ-KRN-621 — Verdicts and feedback shall become actionable only after durable commit, and no verification event shall append to a terminal subject run. · fixture-verified · C0 round 1 · F4/F5
- REQ-KRN-622 — Post-terminal verification/scoring shall use separate linked runs and shall neither rewrite subject completion nor confer execution/export authority. · fixture-verified · C1 round 2 · F5/F6
- REQ-KRN-623 — Offline results shall preserve E2's subject-cause/primary-score join, report missing/excluded counts and never zero-fill instrument or infrastructure failure. · fixture-verified · C1 round 2 · F5
- REQ-KRN-624 — The evaluation instrument shall remain fixed while candidate in-loop validators change only as declared versioned harness treatments between registered runs. · fixture-verified · C1 round 2 · F5
- REQ-KRN-625 — Assertion cases shall bind exact selectors, complete scopes, expected-value refs and closed operations; markers shall not authenticate unrelated state. · fixture-verified · C1 round 2 · F2/F3
- REQ-KRN-626 — Critics shall use admitted evidence views and fixed rubrics, retain advisory/blocking roles and produce attributed bounded schema-valid findings without recursive delegation. · fixture-verified → live-executed · C1 round 2 · F2/F6
- REQ-KRN-627 — Hostile model/tool/repository content shall remain data to critics, and malformed, missing or unbound findings shall never become a passing empty review. · fixture-verified → live-executed · C1 round 2 · F6
- REQ-KRN-628 — Protected oracle code, expectations, controller and result authority shall be isolated from subject writes and execution interference, or strong verification shall refuse. · fixture-verified → live-executed · C0 round 1 · F6
- REQ-KRN-629 — Captured verification content shall be encrypted from first write under separate custody with current scoped access, erasure invalidation and explicit plaintext-export authorization. · fixture-verified → live-executed · C0 round 1 · F3/F6
- REQ-KRN-630 — A critic or validator shall never satisfy a principal or human-interactive authority action, and presence-required exceptions shall remain unavailable without an admitted verifier. · fixture-verified · C0 round 1 · F6
- REQ-KRN-631 — The verification fabric and binders shall support a public custom-loop adopter without requiring the kernel/composer, with honest ephemeral/durable assurance distinction. · public · C0 round 1 · F3/F4/F5
- REQ-KRN-632 — Fixture/live/public verification shall include positive and negative oracle controls, stale/tampered evidence, semantic-output failure, finite recovery and actual protected-executor enforcement. · fixture-verified → live-executed → public · C0 round 1 · F1–F7

## Proposed register entries

The following rows are proposals for coordinator review. Inherited claims and landings are retained verbatim before the appended K6 resolution. No observation is marked satisfied by this design or its local hash/check scripts.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-K6-001,https://github.com/aaif-goose/goose,goose schema shell-check stop-hook and reviewer declarations,aaif-goose,2026-10-26T23:57:30Z,aaif-goose/goose@9920efa16d078777a4d9715b2f00d8800a4da188,inspected-code,A2 pin; static bounded reads only; no latest-release or runtime claim
SRC-K6-002,https://github.com/letta-ai/letta-code,Letta assertion and marker types,letta-ai,2026-10-26T23:57:30Z,letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3,inspected-code,A2 pin; learning-harness.ts L39-123 only; no new promotion-performance claim
SRC-K6-003,https://github.com/QwenLM/qwen-code,Qwen hook event declarations,QwenLM,2026-10-26T23:57:30Z,QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d,inspected-code,A2 pin; types.ts L20-80 only; declarations do not prove enforcement
SRC-K6-004,docs/design/K6_artifacts/coding-fixture-manifest.json,K6 nonexecuted coding specimen byte identities,Heniochos,2026-10-27T00:10:45Z,k6-design-fixture-manifest@1,local-measurement,Exact hash script in K6 WIP; identity only; no snippet or oracle behavior executed
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-K6-001,K6,major,Runtime task acceptance requires immutable authorized predicates and exact generation-bound evidence with separately declared oracle adequacy and coverage,open,F3; §§3/6; design only,X1; X3; O1,docs/design/K6_verification_fabric.md §3
FND-K6-002,K6,major,stopOn and the strategy completion validator resolve the same accepted task binding; the no-validator overlay is a declared compound treatment,open,F3/F5; §4.3; canonical type/knob convergence remains,X1; X3; X4,docs/design/K6_verification_fabric.md §4.3
FND-K6-003,K6,major,Finite validator or Stop veto exhaustion never upgrades unmet predicates to pass and unknown effects retain attempts deadlines and resource holds,open,F1/F4; §§4.2-4.5; diverges explicitly from source cap override,X1; X3; X4,docs/design/K6_verification_fabric.md §§4.2-4.5
FND-K6-004,K6,major,Validators and scorers share outcome records with task-optional targets and declared numeric binary categorical or label scales but preserve separate policies runs and cause eligibility,open,F5; §§4.1/4.6; no zero-fill and no terminal rewrite,X1; X3; O1,docs/design/K6_verification_fabric.md §§4.1/4.6
FND-K6-005,K6,major,Protected oracle controller expectations and result authority must be isolated from subject execution while critics consume bounded authorized evidence without granting effects or export,open,F2/F6; §5; strong-isolation and critic-quality evidence still open,X3; X4; O1,docs/design/K6_verification_fabric.md §5
FND-K6-006,K6,minor,The pinned coding specimen and layered acceptance plan are engineered artifacts only; fixture live and public claims require the listed negative controls and real enforcement evidence,open,F7; §§6-7; no runtime behavior executed,X4; O1,docs/design/K6_verification_fabric.md §§6-7
FND-P9-005,P9,major,"goose recipes, final-output schema tool, retry checks and goose review check files are reusable declarative workflow and verification primitives for compose, workflows and verify",adapt,W2 §§3.3/3.7/4.3 settles native typed recipe concepts and optional strict import; K6 remains unaccepted with verification semantics; accepted K7 and E1 roles retained; K6 proposal: K6 §§4.1-4.4/5.1-5.2 specifies schema gate; decided executable checks; finite retries; typed check files. Other accepted roles retained; optional translator sizing remains X4.,K6; K7; W2; E1 (REQ-POS-1109 to REQ-POS-1112); K6 part proposed at docs/design/K6_verification_fabric.md §§4-5,docs/research/P9_learning_loop_harnesses.md#f22--a-goose-recipe-is-a-declarative-run-specification-with-typed-parameters-whose-template-variables-must-match-exactly; docs/design/W2_workflows_graphs.md#37-p9-recipe-import-decision-and-mapping; docs/design/K6_verification_fabric.md §§4-5
FND-P9-014,P9,info,"Letta /mods learn and reflection arena are the closest shipped analogues of improve -> experiments; adopt their declarative assertion spec and pairwise scorer, add incumbent arm and replicates",adapt,"Resolved by I1 §3.2-§3.3 (I1 part): a concurrent incumbent arm and K >= 2 at every gate that can advance a candidate; E2 part landed (E2 §5.1 and §5.7 rule 7); E1 pairwise preference scorer landed (E1 §6.5, REQ-EVAL-124); remaining: the declarative assertion-and-marker case format, routed to K6; K6 proposal: K6 §5.1 lands declarative assertion-and-marker case format; §4.6 preserves fixed instrument. Incumbent/replicate/pairwise landings remain unchanged.",I1 part landed at I1 §3.2-§3.3; E2 part landed at E2 §5.1 and §5.7; E1 part landed at E1 §6.5 (REQ-EVAL-124); K6 (declarative assertion-and-marker case format); K6 part proposed at docs/design/K6_verification_fabric.md §§4.6/5.1,docs/design/I1_promotion_pipeline.md §9; docs/design/K6_verification_fabric.md §§4.6/5.1
FND-E1-002,E1,major,"Instrument and infrastructure failures are zero-filled or folded into rewards in Harbor's built-in metrics, Harbor's SimpleQA verifier, RewardKit judge timeouts and OpenEnv's LLMJudge; only inspect_ai keeps them out of metrics with a reason",adapt,"F14, F15, F19, F22 versus F8; K6 proposal: K6 §§4.1/4.4/4.6 lands validator side: no zero-fill or guessed fail for missing instrument; E2 statistics retained. Historical source comparison not re-audited here.","E2 statistics; K6; REQ-EVAL-102, REQ-EVAL-103, REQ-EVAL-118; K6 part proposed at docs/design/K6_verification_fabric.md §4.6",docs/research/E1_eval_primitives.md#F14; docs/design/K6_verification_fabric.md §4.6
FND-E1-003,E1,major,A3 open question 3: validators and scorers should share one outcome vocabulary and one result record but keep two contracts; a validator declares its pass rule and its not-scorable handling,adapt,"F3, F21, F13, F19; §6.6; K6 proposal: K6 §4.1 adopts one shared record/vocabulary and two contracts; offline target needs no task; label/binary/numeric scales preserved; pass and not-scorable policies explicit.",K6; A3 open question 3; REQ-EVAL-106; K6 part proposed at docs/design/K6_verification_fabric.md §4.1,docs/research/E1_eval_primitives.md#§6.6; docs/design/K6_verification_fabric.md §4.1
FND-K7-019,K7,minor,"Cross-note conflict on the completion gate: K7 gates completion with verify.stopOn instance refs, while K1 uses KernelDefinition.task (TaskContractRef; REQ-KRN-132) plus the withVerification validator parameter; K7's reference agent binds tool-loop while K1 proposes verify-retry around tool-loop as U2's default, so under K1's default K7 ablation A3 (no in-loop validator) leaves verify-retry's required validators unmet and admission refuses it unless the overlay also rebinds the strategy",defer,U2 §3.2 proposes one task/validator binding and full A3 toolLoop rebind; K6 mapping remains unaccepted and X1/X3 converge schema/tier; K6 proposal: K6 §4.3 resolves exact stopOn/task/aggregate binding and U2 compound overlay; X1/X3 shared-schema convergence and X4 treatment interpretation remain.,"K6 (map stopOn to the task contract), then U2 (reference binding and the A3 overlay); X1; X3; U2 part at docs/design/U2_reference_agent_cli.md §3.2; K6 part proposed at docs/design/K6_verification_fabric.md §4.3","coordinator seam check 2026-10-22 (fresh read-only context abbfa2ac, general-purpose on Opus 5.5 XHigh per Q-38, comparing K7 §8.3 and open questions 1-3 with the accepted K1 note; K1 L308 and L1103 and K7 L274 re-read by the coordinator); docs/design/U2_reference_agent_cli.md §9; docs/design/K6_verification_fabric.md §4.3"
FND-K4-021,K4,note,"K4 open questions and deferrals addressed to units already closed when K4 returned: open question 1 (handling rows for the paused and compaction stop reasons, and ModelErrorClass@1 as the retry policy's error type) and open question 3 (a HarnessProfile document kind; cache markers and profile renderers on the model/request chain) were addressed to the loop and composition units, and the structured-output fixtures were deferred to the loop unit with K3",defer,"Partly resolved by U1: HarnessProfile document kind, model/request chain confirmed, debt status outside the profile digest, RetryPolicy.retryable typed ModelErrorClass@1 (U1 §5.3, §5.1); remaining: handling rows for paused and compaction (superseding row proposed by U1); K6 proposal: K6 §4.2 and §6 lands FO-10 design only; K3 type fixtures and U1 landed work preserved; X1 paused/compaction handling remains.","X1 (handling rows, using K2 §8.2); K3 and K6 (structured-output fixtures, FND-K3-020); U1 part landed at U1 §5.3; K6 part proposed at docs/design/K6_verification_fabric.md §§4.2/6",docs/design/U1_sdk_packages.md §5.3; docs/design/K6_verification_fabric.md §§4.2/6
FND-K3-020,K3,minor,Final outputs pass the same validation pipeline; fixture set FO-1 to FO-10 discharges the structured-output fixtures FND-K4-021 routed to K3 and K6,adapt,F20 (P9 goose; P6 F1; K1 §5.9; F10); K6 proposal: K6 §4.2 and §6 confirms FO-1 to FO-9 type ownership and FO-10 semantic veto; schema-valid submit is only a finish candidate; execution gate remains open.,"K3; K6 (FO-10 acceptance) (REQ-KRN-416, REQ-KRN-417); K6 part proposed at docs/design/K6_verification_fabric.md §§4.2/6",docs/design/K3_tools_aci.md#93-fnd-k4-021-structured-output-and-final-output-validation-fixtures-with-k6; docs/design/K6_verification_fabric.md §§4.2/6
FND-S3-016,S3,major,"At C0 authority promises bounded impact, not injection resistance: egress denied by default, confined writes, the floor and principal-only boundary crossings; text-to-text attacks, exfiltration to allowlisted destinations and malicious code for later execution remain outside the bound",open,"S4 part (per-destination rules) resolved by S4 §4.3: method, path and query rules on route destinations; read-only registry and code-host presets; credential-minting paths excluded (REQ-SEC-442, REQ-SEC-443); S5, K6 and X2 parts remain; K6 proposal: K6 §5.3/§7 preserves bounded-impact and residual-code/text risks with protected oracle design; S4 landed work retained; S5 and X2 remain open.",S5 (C2); S4 part landed at S4 §4.3 (per-destination rules); K6; X2 scenario S-e (REQ-SEC-238); K6 part proposed at docs/design/K6_verification_fabric.md §§5.3/7,docs/design/S4_credentials_egress.md §4.3; docs/design/K6_verification_fabric.md §§5.3/7
FND-E2-012,E2,minor,"Scorability follows cause: subject endings scored by the primary scorer (never the terminal label), infrastructure, instrument, policy, unknown and drift endings missing, operator endings excluded; not-applicable exclusion only for arm-invariant preconditions",adapt,"F16 (derivation over K1 §6.1, E1 §6.1, H1 FND-H1-008, K2 §5.5); K6 proposal: K6 §4.6 confirms validator side: raw offline diagnostic score does not override cause eligibility; missing/excluded counts and arm-invariant applicability preserved.",E2 §5.2; REQ-EVAL-211 to REQ-EVAL-213; K6 confirms the validator side; K6 part proposed at docs/design/K6_verification_fabric.md §4.6,docs/design/E2_experiment_engine.md#F16; docs/design/K6_verification_fabric.md §4.6
FND-U1-013,U1,minor,"An Assembly reaches the kernel through slot binders owned by the slot-owning parts plus createKernelFromAssembly, so the kernel, a hand-rolled loop and an experiment cell share one interface",adapt,VERIFIED (derivation over K7 §3.3-§3.11 and K1 §3.3): resolves FND-K7-021; K6 proposal: K6 §4.3 supplies public validatorsFromAssembly and exact accepted-task binder mapping; kernel/custom loop/cell use same types; U1 landing retained.,U1 §5.4; REQ-DX-146; K6 (stopOn mapping); K6 part proposed at docs/design/K6_verification_fabric.md §4.3,docs/design/U1_sdk_packages.md#F13; docs/design/K6_verification_fabric.md §4.3
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K6-001,Does the C0 verification fabric preserve exact predicates evidence scope protected oracle authority and finite completion across tamper crash timeout and erasure?,X4,C0 build round 1 before any live/public verified-coding claim,Execute §6 positive and negative controls; FO-10 and finish bypass; exact tenant/snapshot/oracle refs; crash around each commit boundary; lost-response and no duplicate effect; actual supported OS isolation and stop proof; N>=5 per timing or crash condition; custom-loop public adopter; retain all failed/unavailable attempts,C0 verified-coding live/public gate,X4; X3; O1,open
OBS-K6-002,Do bounded critics and assertion/check formats retain evidence integrity and useful measured quality under hostile content?,X4,C1 build round 2 before blocking-critic live/public claim,Fixed versioned rubric/model and protected corpus with positive negative missing stale and injected cases; pre-registered quality metrics and at least 3 replicates per case where stochastic; typed instrument failures and disagreement counts; bounded spend/egress/depth; independent fixed scorer; no inference of universal injection resistance,C1 blocking-critic live/public gate,X4; X3; O1,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K6,elapsed_minutes,21.52,minutes,actual,WIP heartbeat 2026-10-26T23:55:00Z to register-proposal stamp; document/source work,2026-10-27T00:16:31Z
K6,paid_api,0,USD,actual,No paid API or model test calls; STOP-PAID honored,2026-10-27T00:16:31Z
```

