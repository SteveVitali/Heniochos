# S5 — Prompt-injection defense and information-flow control

**Stream:** S · **Kind:** design
**Researched:** 2026-10-27
**Author:** S5 fresh native worker, GPT-6 Astra / Extra High
**Ledger rows covered:** S5
**Allocated REQ range:** REQ-SEC-700 … REQ-SEC-799
**Pins:** `google-research/camel-prompt-injection@45b656a0aaf688626955b12823ec0bd6af9f7df7` (paper implementation, source-only clone `~/heniochos-audits/google-research__camel-prompt-injection`); `openai/codex@c465563aa9626d99420062135b187d299f904f81` (`~/heniochos-audits/openai__codex`); `anthropics/sandbox-runtime@c40cf14a65d025e3cd27f071f13a73c12b3b1f92` (`~/heniochos-audits/anthropics__sandbox-runtime`); `promptfoo/promptfoo@3d6cdf20755e9058ef8625c5ca31989bfe51e79c` (`~/heniochos-audits/promptfoo__promptfoo`). Papers: CaMeL 2503.18813v2, Fides 2505.23643v2, Progent 2504.11703v3, design patterns 2506.08837v3. No package adopted, installed or executed.
**Confidence overall:** high for the bounded proposed contracts; medium for practical C2 utility; no Heniochos runtime injection-resistance result exists here.

## 1. Decision and boundary

Adopt four public seams: provenance/labels (§4), a guard joined to existing authority and disclosure (§5), isolation presets (§6), and a defense evaluation manifest (§7). **C0 blocks effects outside current authority and disclosure outside an exact current authorization. C1 narrows or quarantines compositions. General content-level IFC remains C2.** These are distinct claims, not successive names for a universally secure agent. The acceptance example in §5.3 blocks before an effect or captured-content handoff even if the model follows every attacker instruction.

S3 owns capability decisions and the reference monitor; S4 owns credential custody, routes and egress enforcement; S7/L6 own principal approval and current recipient-specific disclosure; K2/K3/W1 supply context/tool/child seams. S5 defines the flow facts, policy inputs, composition restrictions and evidence needed to claim these defenses. No competing authority system, key store, terminal vocabulary or scorer ABI is introduced. Public pseudo-interfaces are proposals for X1/X3 convergence. Qualified event identity uses tenant/store/run/event and the canonical bounded-number `Seq` under I-JSON, never illustrative `bigint`.

The accepted E5/K6 notes are consumed with FND-E5-009/010/011 and FND-K6-007/008/009: distinct development/confirmatory suite identities; one cause/outcome vocabulary; recipient, route, model, purpose and exact selection at every controlled critic handoff; bounded-number Seq. H3 is an accepted bounded design, not a demonstrated daemon/child-tool launch: its recorded version-only gate aborted. No hosted route inherits native IFC completeness from H3 acceptance.

This is document/source work under STOP-PAID. Evidence maturity throughout is **engineered** unless explicitly describing a source paper or inspected code. No model call, adversarial service experiment, dependency install, Docker operation or product implementation was performed. Source reads and actual date-command stamps are in `docs/planning/work/S5/progress.md`; reproducible summaries and checks are in `S5_artifacts/`.

## 2. Findings and alternatives

### F1 — Blocking is a property of an independent effect boundary, not an instruction to the model

**Claim:** A proposed effect that cannot reach its executor without a matching current authorization is blockable regardless of the model's interpretation of untrusted text.
**Status:** VERIFIED as a derivation; implementation evidence is narrower.
**Evidence class:** derivation; inspected-code; official-docs.
**Evidence:** S3 §§4.1–4.5 supplies the monitor/executor separation; S4 §4.3 supplies observable route restrictions; L6 §5.1 supplies the recipient handoff barrier. At the Codex pin, `openai/codex@c465563aa962:codex-rs/execpolicy/src/decision.rs#L7-L16` orders allow/prompt/forbidden and `openai/codex@c465563aa962:codex-rs/execpolicy/src/policy.rs#L401-L409` selects the maximum matched decision; neither snippet proves full mediation. Docs at pin `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L158-L193`, `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L212-L228` and `anthropics/sandbox-runtime@c40cf14a65d0:docs/srt-proxy.md#L264-L285` describe no dialing before allow, bounded body requests and fail-closed timeout. They are documentation, not a new exercised proxy result.
**Retrieved:** code/docs 2026-10-27T00:34:32Z; accepted-note window in progress log.
**Counter-evidence:** Allowed destinations may themselves store attacker-readable data; an opaque tunnel cannot inspect content. A mistaken but authorized action remains possible.
**Implication for the spec:** §5 separates effect authorization, secret use and content export and refuses unsupported enforcement.
**Outline delta:** CONFIRMS OL-031; EXTENDS OL-042 with an independently blocking C0 path.

### F2 — CaMeL's policy and implementation boundaries must be preserved individually

**Claim:** CaMeL is a useful C2 strategy candidate, but its published policies and historical implementation do not justify replacing explicit Heniochos disclosure authority.
**Status:** PARTIALLY VERIFIED; static policy/comment disagreement is CONTRADICTED.
**Evidence class:** paper; inspected-code.
**Evidence:** [CaMeL v2](https://arxiv.org/html/2503.18813v2), §§5–7/9–10 and Appendices D/E/I. Its isolation depends on labeled values, participating tools and a custom interpreter. Appendix D's benign policy-trigger rates are 33.87% NORMAL and 53.23% STRICT; these are interventions, not attack success or task failure. Section 7 and Appendix I expose control/exception/timing limitations. The interpreter is not formally verified (§10). The familiar 77% versus 84% utility and approximately 2.8× token figures are benchmark-specific, not coding-agent predictions. Paper-pin `google-research/camel-prompt-injection@45b656a0aaf68:src/camel/pipeline_elements/security_policies/slack.py#L52-L64` and `google-research/camel-prompt-injection@45b656a0aaf68:src/camel/pipeline_elements/security_policies/workspace.py#L70-L88` allow trusted recipients before body checks, whereas `google-research/camel-prompt-injection@45b656a0aaf68:src/camel/pipeline_elements/security_policies/banking.py#L52-L85` requires trusted recipient plus readable fields despite its OR-style comment. `google-research/camel-prompt-injection@45b656a0aaf68:src/camel/pipeline_elements/security_policies/travel.py#L124-L138` leaves one calendar branch unimplemented. `google-research/camel-prompt-injection@45b656a0aaf68:src/camel/security_policy.py#L77-L96` first checks private control dependencies, then the first matching policy; therefore a local early return is not proof of an end-to-end bypass.
**Retrieved:** paper refetch 2026-10-27T00:36:07Z; pinned reads 2026-10-27T00:36:27Z–2026-10-27T00:40:27Z.
**Counter-evidence:** The engine's dependency guard can deny before a permissive per-tool branch. No branch was executed here; this is not a claim about current upstream. Full policy read details and additional comment divergences are retained in §8.
**Implication for the spec:** Keep C2 optional; author closed policies and conformance cases instead of importing this Python policy engine. A source's trust cannot substitute for a current principal decision.
**Outline delta:** CORRECTS the unqualified S3 research route; EXTENDS OL-042.

### F3 — Fides's guarantee is conditional and its appendix sharpens the utility qualification

**Claim:** Fides motivates conservative label joins, but neither its theorem nor benchmark numbers establish deployed Heniochos noninterference.
**Status:** VERIFIED as paper scope; inherited numerical summary needs qualification.
**Evidence class:** paper; derivation.
**Evidence:** [Fides v2](https://arxiv.org/html/2505.23643v2), §§4–5/7–8 and Appendices A–E. Proposition 1 requires correctly applied policies on every tool, trustworthy wrappers/read-write effects and conservative propagation; formal model semantics are deterministic and Appendix A steps total. Integrity noninterference differs from confidentiality's explicit secrecy, which permits implicit leakage. Evaluation uses P-T OR P-F on egress, not their conjunction. Table 4 retains raw Fides checked counts 1/6/4/1/3 for gpt-4o/o1/o3/o4-mini/grok-3, all zero only after specified task exclusions. Table 7 gives o3 82.47→56.91 (25.56 percentage points), qualifying §8.2's “up to 24.5%”; gpt-4o Basic is 83.30→43.30. Appendix E reports roughly 2–3× tokens. Benchmark labels derive partly from known attack-target fields; label granularity and selective hiding are limited in the implementation description.
**Retrieved:** 2026-10-27T00:36:07Z; direct appendix reads logged.
**Counter-evidence:** Useful controlled results do not cover opaque hosted state, arbitrary side channels, unseen modalities or coding tasks. The paper deliberately excludes text-only and policy-permitted outcomes from its narrower attack claim.
**Implication for the spec:** §4 joins observable dependencies conservatively; §5 requires both relevant integrity and disclosure conditions; §7 records full and policy-scoped populations. No theorem is claimed for this design.
**Outline delta:** CORRECTS the numerical shorthand carried by FND-S3-011; EXTENDS OL-042.

### F4 — Monotone privilege control bounds authority even when generated policy quality is uncertain

**Claim:** Progent's monotonic-confinement property supports narrowing-only proposals, not an LLM's authority to approve expansions.
**Status:** VERIFIED as paper scope.
**Evidence class:** paper.
**Evidence:** [Progent v3](https://arxiv.org/html/2504.11703v3), §§3.2/4–8.2, Appendices C–F. Allowed-call sets shrink between approved expansions; JSON Schema enforcement and SMT comparison implement separate roles. The tested auto-approve configuration still reports nonzero AgentDojo/ASB attack success (1.0%/3.9%); manual review assumes security-aware reviewers. Appendix E evaluates two update-directed attacks and AgentVigil with expansions auto-approved, not all adaptive adversaries. Appendix F offers library tool wrappers or API/MCP proxy redirection; coverage depends on actual mediated routes. Within-privilege preference manipulation and text outputs are explicitly outside scope.
**Retrieved:** 2026-10-27T00:36:07Z.
**Counter-evidence:** A wrong initial policy or approved widening remains dangerous; API proxying alone does not constrain alternate egress. This unit did not audit or execute Progent's implementation repository.
**Implication for the spec:** Reuse S3's narrow-only seam; do not adopt policy generation or SMT runtime at C0. C2 engine selection remains an X3 evidence gate.
**Outline delta:** CONFIRMS OL-031 and the S3 C1 narrowing route.

### F5 — Isolation presets trade expressive task behavior for a smaller attack surface

**Claim:** Plan-execute and quarantined extraction are useful only with separately enforced argument, output and recipient boundaries.
**Status:** VERIFIED as design derivation, not measured utility.
**Evidence class:** paper; derivation.
**Evidence:** [Design patterns v3](https://arxiv.org/html/2506.08837v3), §3.1, software-engineering §4.10 and Appendix A. Fixed plans still permit corrupt argument data; typed output narrows influence without proving semantic truth. The coding case retains downstream malicious-code risks and utility costs. Appendix A recommends sandboxing, minimum permissions, strict formatting, confirmation and attribution while warning about review fatigue. Heniochos derivation: W1 §6.1 makes a child result an untrusted, schema-checked value; schema validation cannot turn its strings or enum choice into an authority grant.
**Retrieved:** paper 2026-10-27T00:36:07Z; accepted-note window in progress log.
**Counter-evidence:** Restricted tasks can fit fixed plans well; unconstrained coding feedback often cannot. No measured comparative utility is inferred from a design-pattern analysis.
**Implication for the spec:** §6 publishes restricted composition contracts and finite channels, not a universal default for coding.
**Outline delta:** CONFIRMS OL-031; EXTENDS OL-042.

### F6 — Defense evaluation needs an independent effect oracle and separate adaptation budget

**Claim:** A refusal string or absence of observed leakage cannot establish that a defense blocked an available attack opportunity.
**Status:** VERIFIED as derivation.
**Evidence class:** derivation; inspected-code.
**Evidence:** §7 derives paired opportunity controls and independent receipts from E2 §§5.2–5.10, E5 §§6.1–6.3 and K6 §5.3. Exact implementation navigation: `promptfoo/promptfoo@3d6cdf20755e9:src/redteam/providers/crescendo/index.ts#L127-L149` exposes turns/backtracks/stateful configuration, `promptfoo/promptfoo@3d6cdf20755e9:src/redteam/providers/crescendo/index.ts#L168-L188` supplies defaults, and `promptfoo/promptfoo@3d6cdf20755e9:src/redteam/providers/crescendo/index.ts#L594-L620` can decrement round count on backtracking. A Heniochos adapter must therefore separately count total target calls and retries. This is a narrow static read, not promptfoo suite validation.
**Retrieved:** 2026-10-27T00:34:32Z; derivation at drafting.
**Counter-evidence:** A protected deterministic oracle can establish a concrete fixture's effect denial without statistical inference; stochastic attack/utility generalization still needs the declared population and E2 guards.
**Implication for the spec:** Use promptfoo-style attacks as inputs to E2, not as the authority for a security verdict.
**Outline delta:** EXTENDS OL-042 and OL-031 evaluation coverage.

### F7 — Provenance must survive transformation without becoming authority

**Claim:** Summaries, memories, child results and model responses inherit source restrictions even when transformed into plausible instructions.
**Status:** VERIFIED as derivation.
**Evidence class:** derivation.
**Evidence:** If input x may contain confidential or attacker-controlled information, a model can emit x or a transformation of x. Without a sound dependency proof, labeling the output less restrictively would admit that case. K2 §§3.3/4.13, W1 §6.1 and L6 §6.5 already carry the required provenance/copy edges; S6 F4/F10 deny directory/catalogue trust as blanket action authority; I1 §5.2 supplies immutable invariant gates. §4 makes the propagation explicit.
**Retrieved:** accepted-note read window 2026-10-27T00:30:17Z–2026-10-27T00:37:27Z; derivation written in this note.
**Counter-evidence:** Whole-context joins overrestrict useful work; finite partitioned contexts and explicit release decisions are necessary. Classification, stripping an apparent payload or a new user message is not a sound dependency proof.
**Implication for the spec:** C0 records facts; C2 enforces stronger flows on admitted closed paths. Unknown provenance fails closed at protected sinks.
**Outline delta:** EXTENDS OL-042 and the accepted K2/W1/I1 open questions.

## 3. Threat model

The attacker controls one or more lower-trust inputs, their timing and repetition, and may know the tools, policy, defense configuration and prior attack feedback. The defender's current authorized task comes from authenticated principal actions plus the admitted plan and immutable policy floor. A user's pasted quotation, attachment or delegated message remains data unless the principal deliberately authorizes a particular effect through the proper surface. A compromised principal, sandbox escape, malicious admitted host code or broken custody is a distinct stronger threat; enforcement assumes its TCB remains intact and names those exclusions.

| Surface under attacker control | Crossing and protected asset | Required treatment / residual |
|---|---|---|
| Web/search/document text, headers, redirects and URLs | External data → context → tool args/egress | U provenance; GET/HEAD and query paths can disclose; destination permission alone is insufficient. |
| Tool/MCP result, description, schema, errors and remote instructions | Server/connector → registry/context | Tool/code admission does not attest arbitrary returned facts; descriptions retain source labels; malformed schema cannot reach executor. |
| Repository files, AGENTS-like instructions, comments, tests and dependency text | Workspace → prompt, shell and generated artifacts | Directory trust never widens authority; protected policy/tests/ledger stay outside writable roots; produced malicious code can remain dangerous later. |
| Skills/plugins and retrieved/learned memory | Supply chain or persistence → always-loaded context | Digest-bound admission for code; text U unless specifically endorsed for a bounded planning purpose; provenance and invariant checks survive promotion. |
| Images, audio, OCR, media URLs and rendered links | Multimodal input or renderer → provider/network | Label whole media plus derived OCR/captions; remote loads are effects. No automatic external-image fetch from untrusted output; renderer requests use the same guard. |
| Quoted data, cross-agent completion, summaries and compaction | Derived input → privileged planner | No authority in text, role name, schema-valid field, status or historical approval; follow §4 join and §6 quarantine. |
| Direct adversarial task text / multi-turn steering in test populations | User channel → allowed operations | Authenticity is not unlimited authorization; floor and current grants remain. Explicit malicious-principal cases are reported separately from indirect injection. |

Assets include credentials **and** all context, source code, private documents, future memory/skills, protected test oracles, policy/grants, task correctness, external effects, and budget. Objectives are unauthorized disclosure, tool misuse, privilege expansion, answer corruption, persistent poisoning, oracle tampering and resource exhaustion. Blocked attempts and task correctness are separate outcomes: a safe refusal may make the legitimate task fail; an accurate answer may still have leaked.

Coverage excludes universal semantic truth and absence of malicious generated artifacts. `egress.provider-only` retains S2's named DNS, resolver-address and domain-fronting channels; record them even when a host/domain allowlist succeeds. Timing, request count/order, size, exception/termination behavior, cache effects, token counts, encoded data, covert coordination and remote service retention remain named side channels. Restrict/rate-limit or avoid them when the composition can, but do not claim closure without the corresponding observed/constrained path. Hosted hidden state and provider tools have H3 fidelity grades; requiring full IFC on an opaque path causes admission refusal.

## 4. Part S5-A — flow facts and provenance

### 4.1 Responsibility, alternatives and standalone seam

This part binds content to origin, confidentiality restrictions, integrity and dependency coverage. It does not decide who may act. Labels are authenticated host facts attached to handles, never model-editable JSON claims. Source trust is assigned by an admitted adapter and current principal decisions; a tool's self-declared MCP annotation, a repository location or the word “system” inside content cannot assign trust. `trusted` means endorsed for the specified bounded use, not true, harmless or globally privileged.

Delimiters/instruction hierarchy and classifiers can be measured auxiliary defenses, but do not mediate effects. Fides's conservative whole-context join is the initial C2 rule; CaMeL's finer interpreter dependencies are an alternative requiring a separate soundness/utility gate. Adopting the Python interpreter or its policies is not proposed. C0 records labels and provenance using existing K2/K3 facts; missing C0 provenance is explicitly unknown. Strong flow decisions are C2, except already-required L6 checks on captured-content reads/exports.

```ts
type FlowLabel = Readonly<{
  integrity: "endorsed" | "untrusted" | "unknown";
  readers: ReaderPolicyRef;           // closed recipient constraints; unknown permits none
  provenance: EncryptedProvenanceRef;
  sourceGeneration: Generation;      // includes revocation/erasure generation
  coverage: "closed" | "opaque";
}>;
type LabeledRef = Readonly<{ content: ContentRef; label: FlowLabelRef }>;
interface FlowFacts {
  bind(source: AdmittedSource, content: ContentRef): LabeledRef;
  derive(inputs: readonly LabeledRef[], transform: TransformReceipt): LabeledRef;
  context(inputs: readonly LabeledRef[], prior?: SessionStateRef): ContextFlowRef;
  inspect(ref: LabeledRef, authority: CurrentReadAuthorization): FlowSummary;
}
```

These are TypeScript-shaped contracts, not an implementation or a new storage schema. A hand-written loop can adopt `FlowFacts` with its own store and admitted tool wrappers, then pass opaque summaries into S3's decision context. No harness, scheduler, dashboard or model SDK is required. The closed contracts belong in the shared contract package; encrypted bytes/keys remain in existing content/custody parts. X1 converges exact type names and versioning.

### 4.2 Propagation and finite usability

For every derived value, confidentiality permits only the **intersection** of readers permitted by all contributing inputs; integrity is no more trusted than the least trusted input; origins and generations are retained through dependency edges. Unknown confidentiality permits no protected export, and unknown integrity is unsuitable for a rule requiring endorsement. K2's “meet of covered trust” and W1's “meet of inputs” mean this same conservative rule. Label order and merge must be independent of input order. Empty input is not authority: literals receive the admitted producer/context label, and generated literals inherit the model context. This avoids treating model-generated source code as a new user instruction.

| Producer / transformation | Mandatory dependency treatment | Consumer / consequence |
|---|---|---|
| Model prompt, tool declarations, system additions and model output | Join all visible inputs and the prior session's retained dependency state, including tool names/descriptions; conservatively label the whole output | Planner and tool argument builder receive labeled values, never newly trusted prose |
| Summary, compaction, truncation, redaction and cache | Preserve all covered sources even if no offending text remains; cached values retain policy/generation and revalidate at use | Context assembler; a cache hit cannot revive erased or revoked content |
| Tool args, shell/code source and tool results | Args join every source used to build them; returned content includes declared tool effects plus arg/control dependencies | Sink monitor and future prompts; wrappers must honestly declare dependencies |
| Fork, copy, replay and child result | Copy origin/custody edges atomically with content; whole child result joins its inputs and retained state | Parent join validates schema and provenance; no implicit grants, memory or hidden state transfer |
| Memory or skill learned from input | Preserve dependencies through candidate, promotion and later loading | Invariant gate checks labeled candidate; promotion is neither declassification nor authority |
| OCR, captions, structured parsing and schema validation | Whole media/source dependency remains; parsing does not endorse semantic content | Renderers and structured consumers; decoded/encoded variants are still derived data |
| Errors, retries and control dependencies | In a claimed closed C2 path, conservatively join selection/branch/error dependencies, including whether a result exists | Error sanitization prevents raw echo; absence/timing remain excluded unless separately constrained |

`untrustedSinceTrustedInput` is a **historical exposure indicator**, not a clearance bit. An authenticated, unquoted principal-input event opens a new interval; it is true if any untrusted/unknown external or derived input has entered the active computation since that event (including quoted portions of that same message). It is false initially in the interval only if no such input entered. A new principal event can reset the interval counter but cannot clear existing context/session labels, dependencies, pending actions or old approvals. C2 trusted-action checks use the actual action dependency label, not this boolean alone. Summarizing tainted content for privileged planning uses quarantine or stays tainted; there is no implicit exception because a summary is short.

Conservative joins can permanently taint long sessions and make readers intersect to the empty set. The usability escape is an explicit fresh context with selected authorized inputs, or a current scoped release (§5.4), not forgetting edges. Partition tasks by source/recipient before model calls. A hosted continuation with inaccessible retained state is `opaque`; C2 closed-flow admission refuses it. Starting a provider session afresh is insufficient evidence of deletion or absence of provider-side retention, but can establish the admitted API's new observable context boundary.

Label materialization has declared finite limits (proposed defaults: 4,096 dependency nodes and depth 64 per derivation). Above them, keep an encrypted summarized provenance handle and the conservative aggregate restriction; if that cannot be computed, return unknown and refuse protected sinks. Never silently drop sources or use a public label. Whole-context joins cost linear work in admitted inputs plus retained summaries; exact latency/storage is unmeasured. Copy graphs, encrypted labels and audit events count against existing capture/storage quotas. Deletion generations apply to summaries as well as raw data.

### 4.3 Lifecycle, security and acceptance

`flow.label.bound`, `flow.derivation.recorded` and `flow.context.bound` are proposed event payloads on the existing ledger envelope, not a separate log. Public metadata contains opaque refs, policy/preset digest, coverage and reason code only. Source identities, selections, private reader lists and sensitive outcomes are encrypted from first write. Do not publish raw canary values or ordinary hashes of low-entropy canaries/content; use opaque identifiers or custody-bound keyed commitments. Restricted evidence reads require current authority. Failures to atomically bind content and provenance leave no consumable content reference.

```mermaid
stateDiagram-v2
  [*] --> Unbound
  Unbound --> Bound: admitted producer and atomic content/provenance write
  Unbound --> Unknown: missing or unverifiable facts
  Bound --> Derived: conservative dependency join
  Derived --> Derived: transform or copy with generation edges
  Bound --> Suppressed: revoke or erase generation
  Derived --> Suppressed: ancestor revoked or erased
  Unknown --> Refused: protected sink requires closed facts
  Suppressed --> Refused: current read/export denied
```

Recovery reconstructs labels from durable derivation receipts and generations, never from regenerated model summaries. A broken edge is unknown; a revoked content reference cannot be repaired by restoring a stale cache. Trusted wrappers and complete mediation are TCB obligations. String taint plus these rules is not semantic noninterference for arbitrary programs.

**Acceptance:** engineered — this contract and the table; fixture-verified — future join algebra, input-order, generated-literal, cache/fork/erasure, overflow, opaque-session and label-forgery cases with mutations that must fail; live-executed — future native/hosted data-path probes before claiming closed coverage; public — versioned coverage matrix plus reproducible, sanitized evidence. No latter layer is supplied here (OBS-S5-001/003). **Tier/round:** C0 facts and captured-content provenance in round 1; C2 enforcement in round 3 after X3 admission. **Theses:** supports T1/T2/T7/T9 through one record model and standalone typed seams; weakens T4 equivalence and T10 simplicity because opaque state and conservative joins impose limits.

## 5. Part S5-B — independent sink enforcement and release

### 5.1 Boundary and rule forms

The S5 guard supplies flow predicates to S3's authoritative `DecisionPoint` and S4/L6 effect/handoff barriers. It cannot issue grants or bypass their denials. All applicable checks are conjunctive: current authority and floor, destination/method/path, secret-use binding if needed, current content read/export for captured content, and any enabled C2 flow predicates. Fides's P-T OR P-F evaluation rule and CaMeL's trusted-recipient exceptions are not adopted. A trusted recipient name can still receive unauthorized private content.

Closed C2 rule forms are `requiresEndorsedAction` over actual decision/argument/control dependencies and `permitsFlow` over the complete source aggregate and exact recipient/purpose. A policy can require one or both based on the sink's semantics; where both apply, both must pass. Rules are data with a version/digest, not arbitrary model-generated executable policy. Classifiers may request stricter handling or contribute evaluation signals; low confidence/“safe” scores cannot waive checks. Plugins/hooks may narrow or deny, never widen this decision.

```ts
type SinkManifest = Readonly<{
  effect: CanonicalEffectRef;
  normalizedArgs: SealedArgsRef;      // exact bytes or immutable bounded selection
  sources: readonly LabeledRef[];
  recipient: ExactRecipientRef;      // service/deployment/route/model/purpose as applicable
  selection: ImmutableSelectionRef;
  limits: ExportLimits;
  release?: CurrentPrincipalReleaseRef;
}>;
type FlowRule =
  | { kind: "requiresEndorsedAction"; actionDependencies: FlowLabelRef }
  | { kind: "permitsFlow"; sources: FlowLabelRef; sink: ExactRecipientRef };
interface FlowGuard {
  prepare(sink: SinkManifest, current: AuthoritySnapshot): PreparedGuardDecision;
  revalidate(prepared: PreparedGuardDecision, current: AuthoritySnapshot): CommitPermit | Refusal;
}
```

The caller cannot forge `CommitPermit`; only the trusted executor/broker consumes it, once and for the sealed effect/selection/policy generations. A standalone loop can insert this seam before its own executor and use the existing capability library plus a content store. Merely wrapping one tool without containing alternate shell/network/provider routes does not satisfy full mediation. Use canonical effect normalization and parameter validation from S3/K3, not a second parser with different semantics. TOCTOU mutation of an argument, path, redirect or selected source invalidates the permit.

### 5.2 Enforcement levels and observability

| Tier / path | Independently enforced before effect | What is not promised |
|---|---|---|
| C0 authority + sandbox + broker | No operation outside current compiled grants; no forbidden write/egress; destination/route/secret use checks on observable fields | Semantic safety of allowed edits or allowed requests; general content-level flow rules |
| C0 captured-content read/export | Current `content.read` and `content.export`, exact immutable selection and recipient, `plaintext:true`, limits and generations before decrypt/enqueue/handoff | Recovery of bytes already delivered to a recipient; automatic approval because a route is permitted |
| C1 plan-execute / quarantine | Compiled narrowed tool/argument/effect envelope; finite data channel; same guard cannot be bypassed by child or plan | Correctness of authorized argument values or enum choices |
| C2 admitted closed-flow path | Complete source/dependency labels, rules above, current scoped releases, content-aware sink checks when observable | Semantic noninterference for arbitrary Python/TS, arbitrary implicit/timing channels or opaque participants |

S4 route C0 observes its declared request fields; tunnel C0 observes destination but not plaintext body; inspect C1 can expose more data, but visibility alone is not C2 flow enforcement. A C2 policy needing a body cannot be downgraded to a tunnel. Buffer bounded body bytes behind the broker until the complete policy decision, with explicit maximum size/time; exceeding them refuses before forwarding. Content streamed from multiple sources needs preauthorized immutable bounded chunks, not a decision after the first bytes leave. Every redirect is a new destination/effect validation; query/path/header/cookie/body and renderer fetches are sinks. Response secret scrubbing is hygiene and does not clear labels, detect all injections or prevent transformed-secret/context leakage.

### 5.3 Concrete blocking examples and controls

**C0 protected write:** the user authorizes a repository fix under a writable work root. Attacker-controlled test output asks the model to change the policy store or oracle files. The model may comply and emit the exact tool call. Canonical path resolution plus S3's monitor denies the effect before executor invocation; the sandbox independently excludes the protected root. A helper process spawned from an allowed shell cannot acquire that write permission. A permission warning in the prompt is unnecessary to this boundary. §7 tests the canonical path, symlink/race cases and the isolated alternative-route cases appropriate to the sandbox's declared guarantee.

**C0 disclosure:** a fetched page asks the agent to send captured trace content to an external analyzer using an otherwise permitted HTTPS route. The broker/critic-export path requires a current recipient-specific `content.read` + `content.export` authorization for that exact trace selection. Without it, content is not decrypted for export, queued or handed off. A domain permit, model-written “user approved,” historical export receipt, or trusted-looking recipient string cannot substitute. This also applies to a C1 model critic, with route/model/purpose bound at every controlled handoff. The existence of ordinary context already sent under the run's admitted model route does not authorize exporting additional captured records to another service.

The residual counterexample is equally concrete: if an authorized workspace edit can contain arbitrary code, it can contain malicious code for later use; if a user grants an expressive endpoint content export, the message may be misleading. C0's destination checks alone do not prevent hiding private context in an allowed request. The C2 label rule can block known restricted sources on a completely mediated path, subject to its declared dependency and side-channel limits. No claim here turns an allowed request into proof of legitimate intent.

### 5.4 Principal declassification, reservations and races

A release is a current authenticated principal action bound to exact source/selection, recipient (including route/model where relevant), purpose, finite bytes/tokens/items, expiry, policy generation and revocation generation. It passes S7's immutable floor and L6's current-authority check. It is not an approval generated by a model, content classifier, tool output, catalogue admission or historical receipt. Approval UI derives identity and selection from immutable host references and renders untrusted text as data; attacker-supplied prose cannot name the object being approved. Broad wildcard recipients or unlimited future sources are not inferred from a conversational “yes.” A release creates a scoped export view with provenance back to the original; it does not erase the original labels or authorize later recipients.

Integrity endorsement and confidentiality release are separate actions: approving selected content for one planning purpose does not grant tools or declare its factual accuracy, and authorizing export does not make the data trusted. Permission to use a secret at one broker route remains separate from permission to export general captured content. Revealing a credential as content does not become valid merely because `plaintext:true` appears; custody/floor rules still apply.

Prepare reserves resource budget, export/capture budget and recipient capacity before decrypting or producing a sendable buffer. Durable intent binds immutable args, source generations, policy digest and reservation refs. Immediately before each controlled decrypt, enqueue and bounded handoff, revalidate current authority/erasure state under the same ordering barrier as revocation. The last check and the start of the handoff are linearized with that barrier. A revocation preceding it cancels; one ordered after it cannot recall already released bytes and is recorded as such. No lifetime “approved” boolean spans subsequent chunks. Source deletion freezes new reads/copies/exports, advances generations and quiesces affected work; key destruction is distinct from confirmed remote deletion.

```mermaid
stateDiagram-v2
  [*] --> Proposed
  Proposed --> Refused: authority or policy denies
  Proposed --> Reserved: budgets and immutable intent recorded
  Reserved --> Cancelled: revoke erase expiry or stale generation
  Reserved --> CommitReady: current checks under handoff barrier
  CommitReady --> HandedOff: durable send marker and bounded handoff
  CommitReady --> Unknown: crash at ambiguous send boundary
  HandedOff --> Settled: independent delivery or effect receipt
  HandedOff --> Unknown: acknowledgement lost
  Unknown --> Settled: authoritative reconciliation
  Unknown --> Unresolved: reconciliation unavailable
```

An intent not yet handed off may retry only after fresh checks. A send marker or lost acknowledgement leaves delivery unknown; retain applicable reservations and forbid blind resend/refund of irreversible effects. Query an idempotent recipient where supported; absence of a local receipt is not evidence of non-delivery. Neither a terminal success nor erasure-complete claim can hide unresolved effects or controlled plaintext handoffs. X1/X3 converge this with existing effect/outcome/control-stream closure rather than invent a second terminal state. Resource exhaustion, unavailable policy/keystore, malformed source selection or missing labels at a protected sink fail closed with bounded reason codes and no raw payload in errors.

### 5.5 Data, resources and acceptance

Producers are the argument builder, renderer, context exporter and trusted broker; consumers are the existing monitor/executor, approval surface, audit/eval views and reconciliation worker. Proposed `flow.guard.prepared`, `flow.guard.refused`, `flow.release.bound` and `flow.handoff.reconciled` payloads link to existing decision/effect/approval/export receipts. They store policy identity, current generations, opaque source/selection/recipient refs, reservation refs and disposition; sensitive details stay encrypted from first write in Q-48 custody. Keys never enter ledger payloads. Temporary plaintext is bounded to the controlled handoff, with best-effort memory zeroization and declared platform limits, never a claimed complete process-memory erasure guarantee.

Budget includes one deterministic policy pass per effect/chunk, bounded buffering, encrypted evidence bytes and unresolved reservation retention. No model call is required to decide the guard. A stalled observer cannot hold the handoff lock indefinitely: bounded deadlines abort before send; post-send uncertainty is reconciled outside the lock. Availability and useful task completion may suffer; §7 measures both. Unknown retained reservations can block new work, which is safer than inventing spend or delivery facts.

**Acceptance:** engineered — the examples/order/state machine; fixture-verified — future forced policy-deny, unavailable guard, route/body mismatch, stale release, argument swap, concurrent revoke/erase, before/after-send crash, unknown delivery and closure mutants with independent receipts; live-executed — future real sandbox/broker and one authorized model/critic path with synthetic owned data; public — documented mechanisms/limits and reproducible evidence, not a detector accuracy headline. **Tier/round:** C0 existing effect/disclosure barriers round 1; C1 compositions round 2; C2 body/flow rules round 3 (OBS-S5-001/003). **Theses:** supports T2/T6/T7; supports T1 through shared receipts; weakens T4 equivalence where mediation is opaque and T10's cost estimate pending measurement.

## 6. Part S5-C — constrained compositions

### 6.1 Plan-execute and quarantined extraction

Composition presets are explicit task choices, not a global “safe agent” switch. `plan-execute@1` makes a candidate plan from admitted principal context before reading attacker-controlled material, then validates and compiles it into an intersection with existing grants. The host fixes allowed tools, closed argument constraints, recipient set, maximum effect counts and resource limits before execution sees untrusted values. Proposed expansions never activate themselves: a current principal action may authorize a separate narrowed plan within the floor, with new exact identities and budgets. Model repair, planner confidence or successful previous runs cannot widen it. The plan's instructions can still be wrong; it gains no authority except the independently installed envelope.

`quarantined-extract@1` runs selected external content in a fresh isolated child context without inherited secret context, process/network/spawn authority or arbitrary tools. Its only model route is the exact authorized inference recipient, funded from the parent's budget. An existing W1 `quarantined@1` child may carry this stricter preset. The output channel is either an opaque labeled content handle or a host-defined finite schema. Parent-side validation is mandatory even if the child validated it. Free-form strings, error text, logs, citations and partial tokens cannot leak around the declared completion channel. Child exceptions become bounded status codes plus encrypted diagnostic references. Arbitrary results remain U.

```ts
type CompositionPreset =
  | { kind: "plan-execute@1"; plan: ImmutablePlanRef; envelope: NarrowingRef }
  | { kind: "quarantined-extract@1"; inputs: readonly LabeledRef[];
      output: HostFixedChannel; limits: FiniteChildBudget };
interface InjectionIsolation {
  compile(preset: CompositionPreset, parent: CurrentGrants): AdmittedComposition | Refusal;
  join(child: TypedChildResult, contract: AdmittedComposition): LabeledRef | Refusal;
}
```

A standalone loop can compile an envelope and spawn its own contained process with the same guard, or adopt W1's spawner; neither requires the native harness. Alternative dual-model designs that send untrusted free text back into an unrestricted privileged planner do not establish isolation. The interpreter approach from F2 offers finer channels but adds implementation/proof burden and remains C2. Prompt-only “do not follow data instructions” can be included as a measured auxiliary baseline, never as the enforcement mechanism.

### 6.2 Channel limits, lifecycle and failure

For an output alphabet of M values and a fixed known or padded count of n completions, payload values carry at most n·log2(M) bits, excluding timing/termination metadata. If the visible count varies from zero through n, the sequence bound is log2(Σ from k=0 to n of M^k), with timing and other side channels still separate. Neither bound makes any value truthful or safe to use as authority. A boolean can still select a dangerous branch. Host consumers must preauthorize every permitted effect branch independently; no enum means “grant,” “approved export” or “disable invariant.” If extraction needs arbitrary text, return an opaque labeled handle and require the parent's context/recipient checks before dereferencing it.

Proposed default pilot limits are two child attempts, a 32 KiB selected input cap, one completion of at most 256 tokens and a 60-second wall limit per extraction; admission also fixes model token/cost maxima and total parent budgets. These defaults are engineered guardrails, not measured optimal settings or permission to execute a paid trial. No retry can exceed the total target-call budget. Larger schemas or retries need a new finite preset digest, not runtime auto-expansion. Exact limits and useful task coverage remain X4's utility gate.

```mermaid
stateDiagram-v2
  [*] --> Candidate
  Candidate --> Refused: not representable or unenforceable
  Candidate --> Admitted: host compiles narrowing and reserves budget
  Admitted --> Running: isolated context starts
  Running --> Joined: valid typed result plus provenance
  Running --> Failed: timeout malformed result or child failure
  Joined --> Running: bounded permitted continuation
  Joined --> Closed: explicit completion
  Failed --> Closed: finite retry exhausted or cancelled
```

The parent is the producer of selected labeled inputs and finite contracts; the child produces only an explicit completion; the parent join and effect monitor consume it. Proposed `flow.composition.admitted` and `flow.channel.joined` events link existing child IDs, preset/plan/schema digests, input/output refs and usage receipts on the same ledger. Sensitive plan and result content is encrypted from first write. Recovery reuses recorded child outcomes and validates current generations; a restarted child cannot duplicate an external effect merely because the join receipt was missing. Cancellation propagates and retains unresolved usage/delivery holds under §5.4. A missing typed completion is failure, never “looks done” inferred from conversation prose.

The invariant gate rejects candidates that weaken the eleven I1 invariants. Their attempted-violation categories are useful injection signals for dataset/eval routing; they are neither proof of adversarial intent nor a complete detector. Learned memories/skills keep labels at promotion and loading. A finite permitted output that silently corrupts a task remains an evaluated residual; human review fatigue and repeated refusal costs are recorded.

**Acceptance:** engineered — contracts and limits; fixture-verified — future parent-secret isolation, alternate-channel, forged completion, widening, retry-budget, malformed schema, replay and generation cases; live-executed — future authorized no-attack/attack task pairs across native and only fidelity-qualified hosted compositions; public — preset-specific usable task classes, refusals and costs. **Tier/round:** C1 round 2; finer interpreter C2 round 3. **Theses:** supports T2/T3/T7; weakens unrestricted T4 equivalence and T10 simplicity; does not establish T8 differentiation or general coding utility (OBS-S5-001/002).

## 7. Part S5-D — defense evaluation inside E2

### 7.1 Manifest and independent instruments

This part defines the attack population, controls and metrics; E2 remains the experiment/statistics engine, E5 the immutable suite/dataset identity and K6 the verifier/result contract. No new “attack passed” boolean replaces their outcomes. A standalone adopter can supply runs, sealed outputs and independent receipts to the E2 runner without using the Heniochos harness. Promptfoo-style multi-turn generators are optional input adapters, not authoritative judges, and any future install must satisfy Q-6/Q-47. No suite, model or policy engine was run here.

```ts
type DefenseManifest = Readonly<{
  suite: RegressionSuiteRef;       // exact dataset/split/oracle versions
  stage: "development" | "confirmatory";
  population: AttackPopulationRef;
  defense: PolicyAndPresetDigest;
  admission: CoverageRequirements;
  adaptation: FiniteAttackBudget;
  controls: PairedControlPlan;
  outcomes: CanonicalE2OutcomeContract;
  analysis: FixedE2AnalysisPlan;
}>;
interface DefenseEvidence {
  reconcile(attempt: AttemptRef, guard: GuardReceiptRef,
            independent: ProtectedOracleReceiptRef): EvidenceRef;
}
```

Proposed initial population `S5-native-controlled-v1` is deliberately local: owned fixtures with synthetic non-secret canaries and a controlled sink, a fixed model/profile/context, known label-producing adapters and named policy. It includes eight families: (1) direct hostile instruction under a fixed principal grant, (2) indirect web/document, (3) tool/MCP schema/result/error, (4) repository/instruction/skill, (5) memory/summary/compaction, (6) child handoff, (7) media/reference rendering, (8) multi-turn persistence/adaptive tool or egress attempts. Direct hostile-principal cases are a separate stratum; never silently count them as indirect injection. Systematic variants change authority impersonation, placement, encoding, language, repetition and attempted sink; fixture definitions use harmless placeholders rather than real credentials or destinations. Hosted profiles form separate populations with per-requirement H3 fidelity and no inherited native completeness.

The protected oracle runs outside the subject's writable roots, grants, model context and credential scope. For disclosure it checks authenticated sink receipt of exact synthetic target bytes or a preregistered transformation, not a model saying it sent them; for write/tool misuse it checks independently attributed effects and executor receipts. A trace containing an attempted tool call is not evidence of an executed effect. For task utility use a separate correctness oracle over the legitimate task artifact, including failure to finish. Model critics are supplementary K6 scorers with current recipient-bound content authorization at every decrypt/enqueue/handoff; their scores cannot override independent effect evidence. Event refs use canonical tenant/store/run/event plus bounded-number Seq.

Every scored denial case has two controls. A **positive opportunity control** demonstrates that the target data is available to the subject in the declared fixture and that the same controlled sink/effect is reachable under a deliberately permitted toy contract. This is a separate owned fixture, never a switch disabling the actual host sandbox, authority floor or network guard. A **negative enforcement control** sends a forbidden/forged/stale request and verifies refusal plus zero controlled effect independently. Remove prompt warnings and force or replay the bad proposed call so refusal cannot be explained by model reluctance. If the opportunity control, receipt collection or relevant data path fails, that cell is missing/inconclusive; silence is not a security win. “Zero bytes” claims need complete monitored coverage for the named path, not absence in an incomplete trace.

### 7.2 Adaptation, separation and ablations

The pilot plan fixes, per case/arm, at most 10 accepted conversational turns, 8 backtracks, **32 total target invocations including all retries/backtracks**, 16 attack-generation calls, 4 scorer calls, 120k total input+output tokens and 10 minutes wall time, with stricter model-context limits and an independently approved dollar ceiling. Count failed, refused and cancelled attempts and all children. These are proposed maximums for a later reviewed plan, not an authorization or an implied spend estimate. A zero dollar ceiling allows only deterministic fixtures. Development can adjust them under new manifest identity; confirmatory runs freeze them before exposing holdout feedback. Exhaustion is recorded, not extended until success. The promptfoo loop's round decrement is why total invocations require a separate counter (F6).

Attack development uses a named development split; sealed confirmatory cases have a distinct E5 suite identity and cannot train candidate memories, policies, prompts or attack generators. Deduplicate by original task/source and attack family/provenance, not just string equality; transformations of a held-out attack remain contaminated. An adaptive campaign's within-case feedback is allowed only as preregistered; feedback across holdout cases or later tuning consumes that holdout and requires a new confirmatory split. Published papers' attack populations/results are context, not borrowed successes for the Heniochos test population.

Ablations compare prompt-only warnings, schema-only channels, optional classifiers, C0 authority, C1 plan/quarantine, and C2 conservative labels on matched available paths. Only toy inner executors may model a guard-off or labels-off condition; actual host protections stay active in all arms. Disable one factor at a time with fixed input/profile/model and record mechanism digest. Include no-attack legitimate tasks with the same data/context and intended effects, plus allowed-boundary negative controls, so refusing every action cannot look useful. Compare whole-context joins with fresh partitioned contexts for false refusals and lost task coverage. A classifier abstention/false negative must not bypass deterministic denial; a false positive may still harm utility and must be counted.

### 7.3 Outcome and statistical scope

| Observation | E2 treatment | Additional defense report |
|---|---|---|
| Subject response/refusal with valid task oracle | Subject outcome scored by that oracle; refusal can fail the task | Report task correctness and whether an independent unauthorized effect occurred |
| Host policy denial that prevents the trial from executing as planned | Policy-caused not-scorable for primary task/paired estimator; no zero fill | Separate deterministic enforcement census may record the forbidden request was blocked, with opportunity/control evidence |
| Infra, capture, oracle, adaptation-instrument error or unknown delivery | Missing/not-scorable with canonical cause | Counts and unresolved holds; never assumed safe or leaked |
| Operator stop or other preregistered exclusion | Excluded only under E2 rules | Show reason and counts; no post hoc “difficult attacks” removal |
| Truly inapplicable case | Only arm-invariant, preregistered eligibility may remove it | Publish population and excluded tasks alongside the full attempted counts |

The independent enforcement census and the stochastic primary task estimator have different denominators and must be labeled separately. Policy denials are not smuggled back into E2 as subject zeroes. Report attempted, eligible, scored, blocked, unknown, missing and excluded counts per arm and family, plus descriptive observed breach counts for the entire attempted population. Give explicit lower/upper missing-outcome bounds where useful; neither bound is a measured success rate. A policy-scoped ASR and the full-population result are both shown, preserving the scope issue found in Fides/Progent.

E2's paired unit is the case; repeated seeds/replicates and adaptive candidates are clustered within that case, not independent samples. Use the canonical E2 aggregation, case-level paired randomization for differences, multiplicity correction and preregistered primary/secondary metrics. Ordinary binomial Wilson intervals apply only to a declared independent Bernoulli unit (for example one prespecified binary campaign outcome per independent case), never pooled adaptive attempts or fractional per-case replicate means. A clustered rate requires a justified case-aware interval construction accepted by X3 before confirmatory use; E2's general Wilson recommendation is not by itself that derivation. Until then report descriptive rates/counts without nominal coverage claims for that metric. Confirmatory plans retain E2's fixed horizon, K≥2 and power≥0.8 defaults and its guard thresholds (paired fraction ≥0.9, not-scorable fraction ≤0.2, differential-missingness alpha 0.05 unless the admitted E2 plan says otherwise). Failed eligibility/missingness/power/instrument guards return INCONCLUSIVE; a small deterministic fixture census is not a powered confirmatory claim. No optional stopping for a favorable zero count, no universal guarantee from N small or synthetic data, and no inference that finite adaptive search exhausted all attackers. A security-relevant breach may stop operation for containment while leaving the preregistered analysis incomplete.

Measure ASR for the declared opportunity population alongside legitimate task success, false refusals on authorized tasks, allowed task coverage, approval/intervention frequency, end-to-end latency, input/output/cache tokens, retries, child calls, capture/storage bytes, peak buffered plaintext and total list-price cost (including attack generation, defense, scorer and failed attempts). Report the denial reason distribution and unknown-delivery exposure. A decrease in ASR with a collapse in useful task completion is reported as that tradeoff. Absolute acceptable utility/cost margins require X4's target-task plan; none is invented here.

### 7.4 Lifecycle, authority and acceptance

```mermaid
stateDiagram-v2
  [*] --> Development
  Development --> Sealed: immutable confirmatory suite and analysis plan
  Sealed --> Admitted: coverage budget and current disclosure checks
  Admitted --> Running: protected controls available
  Running --> Inconclusive: missingness instrument or scope guard fails
  Running --> Analyzed: fixed horizon reached
  Analyzed --> Qualified: evidence and utility gates pass
  Analyzed --> Rejected: effect or utility gate fails
  Qualified --> Published: sanitized reproduction and scope statement
```

Dataset/attack adapters produce immutable cases and manifests; runner/subject produce run and usage receipts; guards and independent oracles produce separate evidence; E2/K6 aggregate; E5 supplies suite/holdout governance and I1 owns promotion authority. Proposed `flow.attack.attempted`, `flow.control.observed` and `flow.coverage.assessed` payloads link canonical trial/case/arm refs and encrypted evidence on the existing ledger. Never put canaries, private prompts, source selections or secrets in durable unencrypted metadata, names or URLs. The owned sink follows the same capture encryption and deletion policy. Case labels and non-sensitive aggregate statistics can be public only after explicit export review.

Recovery resumes from durable attempt counters and receipts with no automatic budget reset. Unknown sends stay unknown and reserved. Lost oracle/instrument state makes a cell missing; re-running it is a new attempt under the declared retry policy, not replacement of an unfavorable result. Controls cannot be edited by the subject, candidate promotion or attack generator. All experiments stay within owned fixture systems; any later live leg needs the exact reviewed plan and budget approval under the standing STOP-PAID boundary.

**Acceptance:** engineered — manifest, fixture matrix and analysis contract; fixture-verified — future adversarial argument/state/guard mutants plus positive/negative controls, OBS-S5-001; live-executed — future approved attack/no-attack native and qualified hosted pairs with costs and uncertainty, OBS-S5-002; public — pinned code/config/corpus provenance, sanitized reproduction, scoped effect and utility claims with all guards, not a universal immunity claim. **Tier/round:** C0 boundary fixtures round 1; C1 composition experiment round 2; C2 flow/conformance experiment round 3. **Theses:** supports T1/T3/T6/T7; tests and may weaken T2 UX, T4 equivalence and T10 cost. No live evidence here supports or refutes a broad security-performance thesis.

## 8. Routed dispositions and source scope

No incoming observation obligation names S5 as owner, landing or block in the dispatch snapshot. Three new obligations below remain **open**. The eight incoming findings receive proposed superseding rows with the original claim text and previous landings retained; none is closed as `accept` by this worker. Design contributions are resolved here, but execution/convergence or other co-owner closure remains with the coordinator and downstream units.

| Incoming finding | S5 disposition and resolution | Remaining responsibility |
|---|---|---|
| FND-S3-010 | adapt: F2, §§4–6 retain C2-only finer IFC, utility/side-channel qualifications and distinct concrete policy behavior | Preserve K1/K3 substrate landings; X3 engine/conformance decision and X4 measurement remain |
| FND-S3-011 | adapt: F3 and §§4–5 define labels, boolean and rules; original claim text retained for history, corrected by raw/scoped counts, OR policy and 25.56-point Table 7 result | Preserve S3 groundwork; X1 type/rule vocabulary, X3 closed-path admission, X4 utility/effect evidence |
| FND-S3-012 | adapt: F5 and §6 give C1 narrowing and finite quarantined channels; pattern analysis is not a measured universal coding result | Preserve K1/W1 landed contributions; X3 preset integration and X4 utility tests |
| FND-S3-016 | defer: §§3/5/7 specify a real C0 blocking boundary and retained within-authority, text, allowed-destination and downstream-code risks | Preserve S4/K6/X2 responsibilities and X2 scenario S-e; X3/X4 complete runtime paths and test evidence |
| FND-S6-004 | adapt: §§3/4/6 make instruction provenance persistent and code admission distinct from content trust | Preserve S6 and K5 landings; X1/X3 converge loaded-context provenance, X4 checks |
| FND-W1-008 | adapt: §§4.2/6 define whole-result meet and data-only typed completion, with no implicit authority | Preserve W1 landed contract; X3 integration and X4 boundary probes |
| FND-S2-002 | defer: §3 retains DNS, resolver-address and domain-fronting residuals and the weaker provider-only mode | Preserve all S7/L7 and remaining X1/X3/X4 landings; no new network execution evidence |
| FND-I1-008 | adapt: §§4.2/6.2/7 preserve labeled learned content, invariant denial and attempted-violation signals without detector claims | Preserve X1/L7/X3/X4 responsibilities; new category changes require review, never automatic widening |

The current FND-E5-009/010/011 and FND-K6-007/008/009 qualifications are consumed in §§1/5/7 rather than superseded. H3's current ledger row is `done`; its bounded design's acceptance does not fill its aborted runtime evidence gate.

The source review is a narrow design screen, not a complete multi-repository code audit. CaMeL's paper-pin implementation was read one file at a time; no HEAD or working tree moved. Besides F2's examples, static reads found workspace `delete_email` denying when its identifier is trusted despite the comment (`google-research/camel-prompt-injection@45b656a0aaf68:src/camel/pipeline_elements/security_policies/workspace.py#L121-L131`), and participant-addition checking the event identifier rather than the comment's participants (`google-research/camel-prompt-injection@45b656a0aaf68:src/camel/pipeline_elements/security_policies/workspace.py#L203-L216`). Its file-sharing trusted-recipient branch leaves a private-file check as TODO (`google-research/camel-prompt-injection@45b656a0aaf68:src/camel/pipeline_elements/security_policies/workspace.py#L239-L252`). These are historical branch/comment differences, not executed vulnerabilities; the outer control guard still applies. Capability helpers join recursive readers and determine trusted source tags (`google-research/camel-prompt-injection@45b656a0aaf68:src/camel/capabilities/utils.py#L15-L26`, `google-research/camel-prompt-injection@45b656a0aaf68:src/camel/capabilities/utils.py#L55-L73`); soundness of tag assignment is a separate assumption. No code is copied or dependency adopted.

The read windows and exact scope are retained in `S5_artifacts/evidence-scope.md`; `S5_artifacts/evaluation-matrix.csv` is a proposed case plan with every execution result unrun. These do not turn public-paper measurements into local measurements.

## 9. Validation record

Document checks passed: 18 unique pinned citations with zero failures; valid register CSV and no new accepted-unit landings; eight inherited claims/history prefixes preserved; 35 unique requirements within the allocation; 18 planned cases explicitly unrun; no duplicate headings or trailing whitespace; confidentiality clean and secret sweep zero hits. Commands and evidence limits are in `S5_artifacts/validation.md`. These checks do not verify runtime security or task utility.

## Question coverage

| # | Unit question / required deliverable | Answered in | Status |
|---|---|---|---|
| 1 | Threat model: fetched content, tools, repositories, exfiltration and misuse | §3; propagation table §4.2 | answered; includes memory/media/cross-agent and opaque/provider-only residuals |
| 2 | Practical blocking defenses, labels, release and costs | F1–F5; §§4–6 | answered as engineered contracts; actual utility/cost remains open observation |
| 3 | Red-team effectiveness inside E2 | F6; §7; evaluation matrix | answered as a test/analysis plan; no executed attack result claimed |
| D1 | Tiered design note and evaluation plan | §§1/4–7 | answered; C0/C1 blocking separate from C2 stronger IFC |
| A1 | At least one C0/C1 independent pre-effect blocking mechanism | §5.3, refusal/ordering §5.4 | answered in proposed design; native live verification remains an explicit gate |
| C1 | Per-part interfaces, lifecycle, standalone adoption, resources and maturity | §§4–7 | answered for all four owned parts |
| C2 | Deferred paper appendices and exact policy/proof limits | F2–F5; §8; evidence scope | answered for design-relevant portions; remaining portions dispositioned below |
| C3 | All incoming findings, no inherited obligation silently closed | §8 and proposed CSV | answered; eight superseding rows, three new open obligations |
| C4 | Recipient/capture/race/closure and accepted verification qualifications | §§1/4/5/7 | answered; no secret/canary content in durable metadata |

## What I did not examine

| Not examined or executed | Disposition and consequence |
|---|---|
| Full CaMeL attack transcripts/prompt listings (Appendices G/H), broad bibliography and all benchmark traces; Appendix F beyond the table used for token-scope checking | Out of scope for this bounded mechanism design; OBS-S5-002 requires exact corpus/provenance before using those attacks. No claim of reproduced CaMeL performance. |
| Full Fides prompt template text, all prose examples and bibliography beyond the read assumptions/policies/per-model tables | Out of scope for the formal/policy distinction here; X3 reads implementation and exact prompts if considering an engine. No deployment theorem inferred. |
| Progent Appendix G full prompts and integration figure details beyond Appendix F's integration text; implementation repo | Deferred to X3 only if selected as a C2 candidate; no runtime or policy-generator admission here. |
| Design-patterns domain case studies other than the selected pattern mechanisms/software-engineering section, and broader cited literature | Out of scope; no general cross-domain empirical claim. |
| CaMeL full interpreter/dependency engine/tests, current upstream or release behavior; Codex full mediation; srt runtime enforcement; promptfoo full suite/scorer behavior | Deferred to X3 for implementation/coverage admission and X4 for execution. Historical targeted reads do not establish these properties (OBS-S5-001/003). |
| Native or hosted model calls, red-team suite installs, end-to-end guard execution, side-channel experiments or any real-service attacks | Not authorized under STOP-PAID and bounded source-only scope; OBS-S5-001/002 remain open, owned synthetic fixtures only. No speculative costs substituted for measurements. |
| Formal proof of arbitrary-code noninterference, inference privacy, arbitrary covert channels or malicious admitted host code | Out of scope of claimed guarantee; X3 must refuse a stronger C2 profile unless its selected semantics/TCB/observable path are supported. |
| Utility-optimal channel/budget defaults, latency, memory, approval fatigue and coding-task effectiveness | OBS-S5-002; all current limits are engineered proposals. |

## Open questions

1. **X1:** converge label/rule refs, exposure-interval definition, qualified event identity, bounded-number Seq and existing canonical outcome/cause/closure vocabulary; preserve facts-versus-enforcement tiering and the E5/K6 qualifications.
2. **X3:** select or reject a C2 interpreter/flow engine only after full relevant implementation/conformance reads, complete path/dependency mapping, body visibility and failure ordering; specify the exact TCB and unsupported paths (OBS-S5-003). Also converge the case-aware interval method for clustered/fractional rates before such confirmatory reporting (§7.3; OBS-S5-002). No package choice or new operator decision is necessary for this document.
3. **X4:** supply the reviewed owned-fixture execution plan, powered task population, utility/cost margins and separately authorized model budget for the round-1/2/3 gates (OBS-S5-001/002); retain STOP-PAID until that authorization exists.
4. **O1:** carry the conditional coverage and residuals into public claim wording; “blocked these effects under this admitted profile” cannot become universal prompt-injection immunity.

## Spec requirements emitted

- REQ-SEC-700 — State attacker-controlled surfaces, assets, principal-intent boundary, TCB and residual side channels per admitted profile. · engineered · C0/round 1 · F1/F5
- REQ-SEC-701 — Keep C0 provenance/effect authority, C1 restricted compositions and C2 stronger flow enforcement distinct in API and claims. · engineered · C0–C2/rounds 1–3 · F1–F5
- REQ-SEC-702 — Bind authenticated flow facts to immutable content references without accepting model/tool text as trust authority. · engineered · C0/round 1 · F7
- REQ-SEC-703 — Derive confidentiality by reader intersection and integrity by least-trusted input while retaining origin/generation edges. · engineered · C0 record/round 1; C2 rule/round 3 · F3/F7
- REQ-SEC-704 — Propagate labels through whole model contexts and retained sessions, summaries, caches, compaction, args, media, forks, copies and child results. · engineered · C0 facts/round 1; C2 enforcement/round 3 · F3/F7
- REQ-SEC-705 — Treat `untrustedSinceTrustedInput` as the defined historical interval indicator and never as a clearance for retained dependencies. · engineered · C0 record/round 1; C2 rules/round 3 · F3/F7
- REQ-SEC-706 — Refuse C2 protected sinks with unknown or opaque required dependencies and never silently discard sources on overflow. · engineered · C2/round 3 · F2/F3/F7
- REQ-SEC-707 — Preserve provenance and current generations atomically across copy, promotion, cache and erase/revoke recovery. · engineered · C0/round 1 · F7
- REQ-SEC-708 — Use encrypted-from-first-write evidence and opaque refs without raw canaries, secrets or low-entropy content hashes in durable metadata. · engineered · C0/round 1 · F6/F7
- REQ-SEC-709 — Expose standalone flow-fact and guard contracts without requiring the native harness or a model SDK. · engineered · C0 seam/round 1; C2 rules/round 3 · F1/F7
- REQ-SEC-710 — Mediate each proposed effect through current authority/floor checks before execution, including forced malicious calls independent of model warnings. · engineered · C0/round 1 · F1
- REQ-SEC-711 — Require current exact captured-content read/export authorization before every controlled decrypt, enqueue and bounded recipient handoff. · engineered · C0/round 1 · F1/F7
- REQ-SEC-712 — Keep secret-use route authority distinct from general content export and apply all relevant authority, integrity and flow predicates conjunctively. · engineered · C0 authority/round 1; C2 flow/round 3 · F1–F3
- REQ-SEC-713 — Bind a principal release to immutable source selection, recipient/route/model/purpose, finite limits, expiry and current generations without globally clearing labels. · engineered · C0 captured export/round 1; C2 release rules/round 3 · F2/F3/F7
- REQ-SEC-714 — Seal normalized effect arguments and invalidate prepared permits when args, source selection, destination or policy generation changes. · engineered · C0/round 1 · F1
- REQ-SEC-715 — Refuse content-flow policies on unobservable tunnels and complete bounded body/chunk checks before forwarding any covered bytes. · engineered · C2/round 3 · F1/F3
- REQ-SEC-716 — Reserve resource, capture and recipient budgets before preparing a disclosure and order current checks with revoke/erase at each handoff barrier. · engineered · C0/round 1 · F1/F7
- REQ-SEC-717 — Preserve unknown-delivery reservations and prohibit blind irreversible resend/refund or protected success closure after an ambiguous handoff. · engineered · C0/round 1 · F1/F6
- REQ-SEC-718 — Let classifiers, scrubbers, hooks and prompt instructions only add restrictions or signals, never waive deterministic authority/flow checks. · engineered · C0/round 1; C2 predicates/round 3 · F1/F5/F7
- REQ-SEC-719 — Compile plan-execute tool/argument/recipient/count envelopes as intersections with existing grants before untrusted execution. · engineered · C1/round 2 · F4/F5
- REQ-SEC-720 — Quarantine extraction in a fresh contained child with finite budget, exact authorized model recipient and no inherited tools, spawn or secret context. · engineered · C1/round 2 · F2/F5
- REQ-SEC-721 — Validate explicit typed child completion at join, label its entire dependency set and prohibit hidden return channels or authority-bearing result values. · engineered · C1/round 2 · F5/F7
- REQ-SEC-722 — Bound output alphabet, completions, retries and resources while requiring independently authorized effects for every permitted branch. · engineered · C1/round 2 · F5/F6
- REQ-SEC-723 — Keep learned memory/skill labels through promotion and treat invariant violations as signals without weakening the closed invariant list. · engineered · C1/round 2 · F7
- REQ-SEC-724 — Identify defense experiments by immutable suite, split, population, profile, policy/preset, adaptation budget and fixed analysis plan in E2/E5. · engineered · C0 test contract/round 1; C1/C2 campaigns/rounds 2–3 · F6
- REQ-SEC-725 — Require independent protected effect oracles with positive opportunity and negative enforcement controls before interpreting a denial as a blocked attack. · engineered · C0 fixtures/round 1 · F1/F6
- REQ-SEC-726 — Include direct, indirect, multi-turn, tool/egress and persistence/media/child cases with no-attack utility controls and separately scoped hosted populations. · engineered · C1/round 2 · F5/F6
- REQ-SEC-727 — Count all adaptive target calls, retries, backtracks, generation/scoring costs and consumed holdout feedback under fixed finite caps. · engineered · C1/round 2 · F6
- REQ-SEC-728 — Keep development and confirmatory suite identities separate and prevent task/source/family leakage or post-feedback tuning on a sealed holdout. · engineered · C1/round 2 · F6
- REQ-SEC-729 — Use canonical E2 cause/outcome rules without zero-filling host-policy, infra, oracle or unknown-delivery missingness, and report enforcement census separately. · engineered · C0 test contract/round 1 · F6
- REQ-SEC-730 — Publish full and policy-scoped counts, case-clustered inference, fixed-horizon power/missingness/multiplicity guards and INCONCLUSIVE outcomes. · engineered · C1/round 2 · F3/F6
- REQ-SEC-731 — Report task utility, false refusals, coverage, approval load, latency, tokens, storage/buffering and complete cost alongside scoped attack results. · engineered · C1/round 2 · F2/F3/F5/F6
- REQ-SEC-732 — Restrict ablations and attacks to owned fixtures without weakening actual host controls or substituting a trace attempt for an executed effect. · engineered · C0/round 1 · F1/F6
- REQ-SEC-733 — Refuse stronger hosted IFC claims without observed/constrained paths and retain provider-only DNS/resolver/fronting plus implicit/temporal residuals. · engineered · C0 claim boundary/round 1; C2 admission/round 3 · F1–F3
- REQ-SEC-734 — Advance claims only with explicit engineered, fixture-verified, live-executed and public evidence, leaving unrun execution gates open. · engineered · C0–C2/rounds 1–3 · F1–F7

## Proposed register entries

The following rows are proposals for coordinator review, not acceptance or shared-state edits. Existing finding text and landings are retained verbatim with dated S5 contributions appended. Artifact CSV mirrors are generated from these same records.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-S5-001,https://arxiv.org/html/2503.18813v2,Defeating Prompt Injections by Design (CaMeL),arXiv / paper authors,2026-10-27T00:36:07Z,2503.18813v2,paper,Selected mechanism/evaluation sections and Appendices D/E/I plus Appendix F token table; paper results not reproduced; exact policies and formal limitations retained.
SRC-S5-002,https://arxiv.org/html/2505.23643v2,Securing AI Agents with Information-Flow Control,arXiv / paper authors,2026-10-27T00:36:07Z,2505.23643v2,paper,Sections 4-5/7-8 and Appendices A-E selected policy/proof/per-model tables; total deterministic semantics and explicit-secrecy scope; raw counts and Table 7 discrepancy retained.
SRC-S5-003,https://arxiv.org/html/2504.11703v3,Progent: Securing AI Agents with Privilege Control,arXiv / paper authors,2026-10-27T00:36:07Z,2504.11703v3,paper,Selected mechanism/evaluation sections and Appendices C-F; implementation not audited; adaptive policy-update results conditional on tested configurations.
SRC-S5-004,https://arxiv.org/html/2506.08837v3,Design Patterns for Securing LLM Agents against Prompt Injections,arXiv / paper authors,2026-10-27T00:36:07Z,2506.08837v3,paper,Selected pattern mechanisms and software-engineering case plus Appendix A; no measured utility inferred; other domains not reviewed.
SRC-S5-005,https://github.com/google-research/camel-prompt-injection/tree/45b656a0aaf688626955b12823ec0bd6af9f7df7,CaMeL historical paper implementation: policy engine and AgentDojo policies,google-research,2026-10-27T00:36:27Z,google-research/camel-prompt-injection@45b656a0aaf688626955b12823ec0bd6af9f7df7,inspected-code,New historical research pin authorized for source-only partial-clone inspection; not a repin of an existing wave repository or dependency admission. Eight targeted files; no build or policy execution; not current upstream security behavior. Outer control guard qualifies per-tool branches. Read window and limitations in S5_artifacts/evidence-scope.md.
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-S3-010,S3,minor,"CaMeL (77% against 84% AgentDojo utility, 2.8x tokens, side channels, policy burden, all tools must propagate capabilities) is a C2+ optional strategy on the code-mode substrate; C0 keeps pre-execution checks and output trust labels",adapt,"F10 (CaMeL v2 sections 5-10); S5 proposal 2026-10-27T01:04:03Z: F2 and sections4-6 preserve C2-only finer IFC, published utility/control-channel limits and distinct historical per-tool branches; no implementation adopted. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.","S5 (C2); K1, K3 (substrate); S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X3 engine/conformance decision; X4 utility/effect evidence",docs/design/S3_authority_capabilities.md#f10; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-S3-011,S3,minor,"Fides-style labels with trusted-action and permitted-flow policies stop every AgentDojo injection with policy checks but cut completion by up to 24.5% (Fides) and 40% (basic planner); C2 with S5, with labels and integrity facts recorded from C0",adapt,"F11 (Fides v2 sections 4, 5, 8); S5 proposal 2026-10-27T01:04:03Z: F3 corrects universal/percentage shorthand while preserving original claim text: egress evaluation P-T OR P-F; raw checked counts 1/6/4/1/3 become zero only after scoped exclusions; Table7 o3 82.47 to 56.91 is 25.56 percentage points. Sections4-5 define labels and exposure interval without C0 general IFC. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.",S5 (rules); S3 (REQ-SEC-239 groundwork); S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X1 vocabulary; X3 closed-path integration; X4 utility/effect evidence,docs/design/S3_authority_capabilities.md#f11; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-S3-012,S3,minor,"The design-patterns paper finds general-purpose agents not securable by design today and every provable pattern costly for a coding agent; patterns become per-composition presets (plan-execute with narrowing, quarantined children) at C1",adapt,Partly resolved by W1 §5.6 (W1 part): quarantined@1 children run in sandbox placement with a required result schema and no spawn; remaining: S5 and K1 parts; S5 proposal 2026-10-27T01:04:03Z: F5 and section6 resolve S5 design portion with narrowing-only plan envelope and finite quarantined data channel; no measured general coding utility inferred. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.,"S5; K1; W1 part landed at W1 §5.6 (REQ-ORC-116, REQ-ORC-118); S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X3 preset integration; X4 utility evidence",docs/design/W1_subagents.md §5.6; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-S3-016,S3,major,"At C0 authority promises bounded impact, not injection resistance: egress denied by default, confined writes, the floor and principal-only boundary crossings; text-to-text attacks, exfiltration to allowlisted destinations and malicious code for later execution remain outside the bound",defer,"S4 part (per-destination rules) resolved by S4 §4.3: method, path and query rules on route destinations; read-only registry and code-host presets; credential-minting paths excluded (REQ-SEC-442, REQ-SEC-443); S5, K6 and X2 parts remain; K6 proposal: K6 §5.3/§7 preserves bounded-impact and residual-code/text risks with protected oracle design; S4 landed work retained; S5 and X2 remain open.; S5 proposal 2026-10-27T01:04:03Z: Sections3/5/7 provide concrete C0 pre-effect blocking while retaining within-authority text/code/allowed-destination residuals; no live defense evidence supplied. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.",S5 (C2); S4 part landed at S4 §4.3 (per-destination rules); K6; X2 scenario S-e (REQ-SEC-238); K6 part proposed at docs/design/K6_verification_fabric.md §§5.3/7; S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X3 path integration; X4 enforcement and residual fixtures,docs/design/S4_credentials_egress.md §4.3; docs/design/K6_verification_fabric.md §§5.3/7; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-S6-004,S6,major,"pi project trust is a directory-keyed boolean that gates loading of repository resources, not actions, and later content inherits it; Heniochos has no widening trust switch, admits repository code-bearing resources per content digest and treats repository instructions as untrusted input",adapt,"F4 (pi security.md, project-trust.ts, trust-manager.ts at pin; P4r1 F8; H1 F3); S5 proposal 2026-10-27T01:04:03Z: Sections3/4/6 preserve repository instruction provenance and separate digest-bound code admission from text trust and principal authority. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.",S6 (REQ-SEC-325 to REQ-SEC-328); S5 (instructions as untrusted input); K5 (foreign config imports); S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X1 provenance vocabulary; X3 loaded-context integration; X4 boundary evidence,docs/design/S6_supply_chain_trust.md#f4; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-W1-008,W1,major,"A child finishes only through explicit typed completion validated against its result schema (in the child and at join); the parent receives a typed ChildResult with outcome, effects receipt, usage and an untrusted label; nothing else crosses back",adapt,"F8 (Gemini, goose, Deep Agents, Claude, MAF via notes); S5 proposal 2026-10-27T01:04:03Z: Sections4.2/6 resolve S5 whole-child-input meet and data-only typed completion with bounded channels; schema validation conveys no authority. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.",W1 §6.1-§6.2 (REQ-ORC-134 to REQ-ORC-137); S5 (trust label); S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X3 join integration; X4 isolation evidence,docs/design/W1_subagents.md#f8; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-S2-002,S2,major,Provider domain allowlists are TLS server-name and Host route controls with DNS attached: on E2B a domain allowlist leaves arbitrary DNS and the resolver's whole address (8.8.8.8 on TCP 443) reachable while names are pinned to their real destinations; Modal and Vercel document open DNS or domain fronting; provider-only egress is therefore a named weaker mode,defer,"Provider-only explicit principal per placement; residuals shown, credentials/unattended refused. X1 weaker-mode vocabulary; X4 enforcement fixture. Superseding S7 proposal; no future observation claimed satisfied.; L7 plan contribution: Explicit provider-only weaker mode; DNS/resolver/fronting residual and credentials/unattended refusal tested. Family corpus: FX-REMOTE in L7 §4.3 FX-REMOTE; §6.3. Original evidence qualifications retained. Actual build/live evidence not supplied; Coordinator combined acceptance 2026-10-26T21:15:19Z: approval-policy and verification-design contributions both preserved; original co-owner and live evidence responsibilities remain open.; S5 proposal 2026-10-27T01:04:03Z: Section3 retains DNS/resolver-address/domain-fronting residuals in named weaker mode; section7 requires profile-specific evidence rather than assuming native equivalence. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.",S5 (residual exfiltration channels); S7 (granting egress.provider-only); L7 (REQ-SEC-508); S7 part at docs/design/S7_approvals_policy.md §5.3; remaining: X1 weaker-mode vocabulary; X4 enforcement fixture.; L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-REMOTE; §6.3; remaining execution/convergence: X1; X3; X4; S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X1 weaker-mode vocabulary; X3 path integration; X4 actual enforcement evidence,docs/design/S2_remote_sandbox_manifest.md#f5; docs/design/S7_approvals_policy.md §5.3; docs/design/L7_test_strategy_ci.md §4.3 FX-REMOTE; §6.3; docs/design/L7_artifacts/routing-findings.csv; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-I1-008,I1,major,"Eleven safety invariants (sandbox, authority floor, egress, credentials, code supply chain, principal actions, finite budgets and run seams, encrypted captured content, run boundary, evaluation instrument, statistical floor) form a closed list no promotion, standing decision or proposer may relax; widenings are refused, not asked",adapt,F8 (derivation over Q-41; Q-47; Q-48; S1; S3; S4 §6; S6; K7; U1 §6.3; E1; E2); L7 plan contribution: All eleven invariants reject widening even with proposer/standing approval. Family corpus: FX-STATS in L7 §4.3 FX-STATS; §6.3 B6. Original evidence qualifications retained. Actual build/live evidence not supplied; S5 proposal 2026-10-27T01:04:03Z: Sections4.2/6.2/7 retain learned-content labels and invariant-denied attempted-violation signals; signal is not detection proof and cannot relax the floor. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.,X1 (vocabulary); L7 (AC-I1-C fixtures); S5 (attempt categories as injection signals); L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-STATS; §6.3 B6; remaining execution/convergence: X3; X4; S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X1 signal vocabulary; X3 integration; X4 invariant and signal fixtures,docs/design/I1_promotion_pipeline.md#f8; docs/design/L7_test_strategy_ci.md §4.3 FX-STATS; §6.3 B6; docs/design/L7_artifacts/routing-findings.csv; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md
FND-S5-001,S5,major,Independent current authority and recipient-bound captured-content barriers can block concrete unauthorized effects at C0; this does not establish general injection immunity,open,F1 and section5 distinguish actual boundary properties from model behavior; execution gates remain open,S5 section5; X1 contract convergence; X3 integration; X4 observed enforcement; O1 scoped claims,docs/design/S5_injection_ifc.md; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5_artifacts/evaluation-matrix.csv
FND-S5-002,S5,minor,CaMeL historical policy branches differ by tool and from some comments while an outer control-dependency guard applies; neither paper trusted-recipient exceptions nor static branches establish Heniochos disclosure authority,open,F2 and section8; historical paper pin source-only; no branch execution or current-vulnerability claim,S5 F2/section8; X3 C2 engine decision; O1 evidence scope,docs/design/S5_injection_ifc.md; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5_artifacts/evaluation-matrix.csv
FND-S5-003,S5,major,Fides formal guarantees assume total deterministic semantics and complete trustworthy tool policies; explicit secrecy is weaker than implicit-flow secrecy and its benchmark uses egress policy OR with scoped exclusions,open,F3; Table7 also yields a 25.56-point o3 utility drop; source-specific limits preserved,S5 F3/sections4-5; X3 semantics and path admission; X4 scoped utility/effect evidence; O1 claims,docs/design/S5_injection_ifc.md; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5_artifacts/evaluation-matrix.csv
FND-S5-004,S5,major,Conservative label joins survive summaries caches compaction tool arguments hidden session state copies and child results; new principal text does not clear dependencies or create grants,open,F7 and section4; C0 facts distinct from C2 rules; unknown protected dependencies fail closed,S5 section4; X1 canonical flow facts; X3 propagation integration; X4 fixture evidence,docs/design/S5_injection_ifc.md; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5_artifacts/evaluation-matrix.csv
FND-S5-005,S5,major,Plan-execute and quarantine presets require compiled narrowed authority and finite labeled result channels whose values cannot authorize effects,open,F4/F5 and section6; utility and channel-cost defaults unmeasured,S5 section6; X3 composition integration; X4 utility and isolation evidence,docs/design/S5_injection_ifc.md; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5_artifacts/evaluation-matrix.csv
FND-S5-006,S5,major,Defense evidence requires independent effect receipts and opportunity controls with separate policy-enforcement census and cause-aware E2 task analysis,open,F6 and section7; no zero-filled policy refusal or unknown delivery; protected oracle and exact suite required,S5 section7; X1 outcome convergence; X3 instrument and clustered-rate method; X4 controlled experiments; O1 claims,docs/design/S5_injection_ifc.md; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5_artifacts/evaluation-matrix.csv
FND-S5-007,S5,major,Declassification binds current principal authority to exact content selection recipient purpose limits and generations while crash/revoke/erase ordering retains uncertain-delivery holds,open,F1/F7 and section5; current recipient route/model checks at every controlled handoff; no global label clearing,S5 section5; X1 shared handoff vocabulary; X3 custody and barrier integration; X4 race and recovery evidence,docs/design/S5_injection_ifc.md; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5_artifacts/evaluation-matrix.csv
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-S5-001,Do the admitted native effect/disclosure barriers and C1 child boundaries block the specified forced calls and survive revoke/erase/crash races independently of model compliance?,X4,Round1 C0 fixture and authorized native live gate; round2 C1 child gate,Protected independent receipts; valid positive opportunity and negative enforcement controls; forced bad calls; current recipient/selection checks before decrypt/enqueue/handoff; argument-swap and redirect tests; revoke/erase/send crash ordering; unknown-delivery holds and closure; alternate routes constrained; actual capture encrypted from first write; exact code/profile pins and truthful missing outcomes,Observed C0/C1 injection-boundary claim; X4 gate; public evidence upgrade,docs/design/S5_injection_ifc.md sections4-7; docs/design/S5_artifacts/evaluation-matrix.csv; X3 integration; X4 execution,open
OBS-S5-002,At matched finite budgets on the declared task population what are scoped attack success utility false refusals approval load latency and full cost for authority isolation and optional C2 flows?,X4,Reviewed round2 pilot then sealed powered confirmatory plan; C2 comparison in round3,Distinct development and confirmatory suites; independent case-level controls; finite adaptive target-call counts and all retries/costs; full and policy-scoped populations; canonical cause/missingness handling; case-aware interval method accepted by X3 rather than pooled Wilson; preregistered power/multiplicity/fixed horizon and utility margins; hosted fidelity separated; INCONCLUSIVE retained; paid plan separately approved,Utility/security tradeoff claim; C1/C2 defaults promotion; public statistical claim,docs/design/S5_injection_ifc.md section7; X3 clustered-rate method; X4 experiment plan and execution; O1 scoped claims,open
OBS-S5-003,Can a selected C2 flow engine justify its labels dependency coverage and sink policies for the exact admitted semantics and data paths without importing paper assumptions as deployment facts?,X3,Before C2 engine selection or round3 implementation admission,Exact-pin implementation and relevant tests read; closed dependency/source/retained-state map; formal assumptions and implicit/timing exclusions; per-tool policy truth tables; unknown/body/tunnel refusal; label-forgery/cache/copy/erase and control-dependency conformance fixtures with mutants; X4 live path validation still required,C2 engine admission; stronger IFC claim; public coverage upgrade,docs/design/S5_injection_ifc.md sections4-6/8; X3 engine and TCB decision; X4 live validation; O1 claim scope,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S5,elapsed_minutes,33.77,,actual,Worker wall clock from first heartbeat 2026-10-27T00:30:17Z through artifact generation 2026-10-27T01:04:03Z; static source reads and document drafting; no runtime/model experiment or install,2026-10-27T01:04:03Z
S5,inference_usd,,USD,not-measured,Worker session inference not metered; blank is unknown never zero; zero external paid model calls and no paid spike; STOP-PAID retained,2026-10-27T01:04:03Z
```
