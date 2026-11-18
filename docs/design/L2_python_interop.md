# L2 — Python and cross-language interop

**Stream:** L · **Kind:** design  
**Researched:** 2026-11-01 (fresh recovery of the unaccepted 2026-10-27 draft)  
**Author:** L2 recovery native worker, GPT-6 Astra / xhigh, `synthesize-spec mode=run`  
**Ledger rows covered:** L2  
**Allocated REQ range:** REQ-PLAT-700 … REQ-PLAT-799  
**Pins:** `harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad` (`~/heniochos-audits/harbor-framework__harbor`); `UKGovernmentBEIS/inspect_ai@e3310b753cd270e2d2b84f2be4924575d454da70` (`~/heniochos-audits/UKGovernmentBEIS__inspect_ai`); `PrimeIntellect-ai/verifiers@c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba` (`~/heniochos-audits/PrimeIntellect-ai__verifiers`); `stanfordnlp/dspy@661b2f1a25218f3b44aa125384d11d5508316ecb` (`~/heniochos-audits/stanfordnlp__dspy`); `OpenHands/software-agent-sdk@0996c33916c2a977ea9fe38deee660ff0e1389f2` (`~/heniochos-audits/OpenHands__software-agent-sdk`). These existing source pins were independently read; none is an installed-package or release-parity claim. H2's accepted protocol profiles are adopted as design constraints, not a new standards audit.  
**Confidence overall:** medium — narrow primary boundaries are inspected; proposed Heniochos contracts, runtime conformance, supply admission and stop guarantees remain unexecuted.

## 1. Decision and scope

Keep Python outside the TypeScript process. The `interop` part has four public, independently adoptable contracts: inert format/profile conversion (§3), the bounded `heniochos/pybridge@1` supervisor (§4), Python environment admission/lifecycle (§5), and service/protocol clients (§6). A thin Python public client is an optional C2 generator target over the same server contract, not another executor. No embedding, Python N-API binding, arbitrary import/function RPC, pickle or cloudpickle ingestion is admitted.

This is an input to X3's Q-3 ADR and O5 ratification, not a ratification. E3 supplies the benchmark semantics; L1 supplies the accepted Node/native-helper boundary. Q-20/Q-21 require public seams and standalone adoption. Q-41 remains fail-closed. Q-48 requires captured content encrypted from its first persisted write, separate key custody and destruction/zeroization, with explicit plaintext export. L3/L4 govern dependency/distribution evidence; T3 governs accounting; L6 governs current authority, copies and erasure. I2's no-exec proposer floor and its accepted [canary/rollback qualification](../planning/reviews/2026-10-27_I2_acceptance_qualification.md) remain mandatory. K5 is accepted at this recovery dispatch; its §§5.3–5.5 loader/publication/snapshot/selected-copy contract was independently re-read as a binding input.

No interpreter/package/model installation, Python program, external service, paid request, Docker operation, external memory write or product implementation was performed. STOP-PAID remains. Protocol examples below are pseudo-interfaces and proposed profiles, never evidence of executable support. Existing source licence headings were read (Harbor Apache-2.0; other four MIT); no licence conclusion is made about a future selected wheel, build or native closure.

Historical work is preserved in the WIP log; the interruption contributes no work minutes. Fresh source ranges/digests are in `L2_artifacts/recovery-source-reads.jsonl`, accepted-input anchors/digests in `L2_artifacts/recovery-design-reads.json`. Read windows and bounded source scope are in `L2_artifacts/source-readout.md` and `docs/planning/work/L2/progress.md`. Each ecosystem received a sequential search/read pass and its readout was saved before the next; these are narrow boundary screens, not full nine-slice audits. Accepted-note derivations are labelled `derivation`, not prior-program evidence.

## 2. Findings

### F1 — Harbor's data, verifier placement and scorability are separate contracts

**Claim:** At the source pin, Harbor distinguishes failure cause from reward validity, can default to a shared verifier, checks stale-reward removal and prefers reward JSON over text.
**Status:** VERIFIED for inspected source; no release/runtime claim.
**Evidence class:** inspected-code
**Evidence:** `harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/config.py#L580-L607`; `harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/verifier_mode.py#L15-L31`; `harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trial/error_policy.py#L14-L48`; `harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trial/result.py#L117-L128`; `harbor-framework/harbor@96ff9c6db90c:src/harbor/verifier/verifier.py#L167-L193`; `harbor-framework/harbor@96ff9c6db90c:src/harbor/verifier/verifier.py#L295-L306`.
**Retrieved:** 2026-11-01T20:44:48Z.
**Counter-evidence:** Source compatibility alone does not establish the admitted release's behavior; E3 F2 records a release-age distinction. A valid reward does not make infrastructure-failed execution scorable.
**Implication for the spec:** Preserve E3 format import and scoring-run placement; never infer subject failure from a missing reward, silently inherit shared verification or execute a task merely by parsing it.
**Outline delta:** EXTENDS OL-124 with a precise data/execution boundary.

### F2 — inspect and verifiers require ecosystem-specific adapters

**Claim:** inspect tasks contain solver/scorer/callback code while logs are versioned data, and verifiers' Harbor integration imports Python task models and imposes its own environment/scoring restrictions.
**Status:** VERIFIED for inspected source; proxy capabilities below are its in-code documentation.
**Evidence class:** inspected-code
**Evidence:** `UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/_eval/task/task.py#L88-L125`; `UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/log/_log.py#L565-L575`; `UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/log/_log.py#L1322-L1345`; `UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/agent/_bridge/sandbox/bridge.py#L52-L91` (provider-shaped proxy and controls); `UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/util/_sandbox/environment.py#L203-L214` (argv). `PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L1-L15`, `PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L391-L418`, `PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L420-L448`, `PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L456-L474`, `PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L743-L755`.
**Retrieved:** 2026-11-01T20:44:50Z–2026-11-01T20:44:53Z.
**Counter-evidence:** inspect's HTTP proxy is useful existing interop; it is not a guarantee of Heniochos broker enforcement. verifiers' shared grading may widen network access; importing that default would violate the independently authorized scoring placement.
**Implication for the spec:** Import EvalLog v2 as data; execute task/rubric behavior only through a fixed admitted wrapper or authorized existing service. Preserve missing/error/retry/scoring state and document unsupported task/environment forms.
**Outline delta:** EXTENDS OL-124; rejects a generic JSON-RPC label as a substitute for semantic mapping.

### F3 — Flex's guest boundary does not confine host callables

**Claim:** DSPy Flex executes generated source in an interpreter but exposes host tools/predictors, and the optional LocalInterpreter explicitly permits host-callable work to outlive a guest timeout.
**Status:** VERIFIED for source; enforcement and exploit behavior unexecuted.
**Evidence class:** inspected-code
**Evidence:** `stanfordnlp/dspy@661b2f1a2521:dspy/predict/flex/flex.py#L19-L44`; `stanfordnlp/dspy@661b2f1a2521:dspy/predict/flex/bridge.py#L91-L104`; `stanfordnlp/dspy@661b2f1a2521:dspy/predict/flex/bridge.py#L130-L161`; `stanfordnlp/dspy@661b2f1a2521:dspy/primitives/local_interpreter.py#L47-L61`; `stanfordnlp/dspy@661b2f1a2521:dspy/primitives/local_interpreter.py#L187-L217`; `stanfordnlp/dspy@661b2f1a2521:dspy/primitives/local_interpreter.py#L265-L294`. GEPA's proposer/metric-cap interface: `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa.py#L399-L421`; development train/val roles: `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa.py#L545-L561`; generated source binding: `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L208-L239`; missing-score sentinel: `stanfordnlp/dspy@661b2f1a2521:dspy/teleprompt/gepa/gepa_utils.py#L301-L310`.
**Retrieved:** 2026-11-01T20:44:55Z.
**Counter-evidence:** Flex's default PythonInterpreter is described as Deno/Pyodide, not LocalInterpreter; this finding does not conflate them or claim the default guest is unsandboxed. Either interpreter still needs independent governance of the host-callable side. GEPA distinguishes some provider failures from candidate errors; the generic missing-score sentinel still cannot become a canonical score.
**Implication for the spec:** No wholesale stock `compile(student)`/Flex admission under I2's no-exec role. A fixed proposer may return inert documents and request mediated development/model work; generated execution needs a separately authorized lane and independent stop/effect receipts.
**Outline delta:** EXTENDS OL-124/OL-083; weakens a claim that serialization plus a guest interpreter suffices.

### F4 — OpenHands has a concrete service edge and a separate ACP-client role

**Claim:** The OpenHands SDK pin exposes conversation run/pause REST operations and optional socket authentication, while ACPAgent initializes ACP v1 as a client and auto-selects an offered permission option.
**Status:** VERIFIED for the cited paths only.
**Evidence class:** inspected-code
**Evidence:** `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_router.py#L360-L382`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/conversation_router.py#L408-L437`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/sockets.py#L106-L125`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-agent-server/openhands/agent_server/sockets.py#L134-L168`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L1606-L1623`; `OpenHands/software-agent-sdk@0996c33916c2:openhands-sdk/openhands/sdk/agent/acp_agent.py#L3093-L3104`.
**Retrieved:** 2026-11-01T20:44:57Z.
**Counter-evidence:** Other OpenHands packages may expose additional protocols; this read does not establish absence. A REST success means the server accepted an action, not that a remote process or effect stopped. Configuring authentication remains necessary.
**Implication for the spec:** Prefer a qualified authorized Agent Server HTTP/WebSocket profile or admitted local wrapper; do not infer ACP-agent support from ACPAgent's client role or inherit its auto-approval.
**Outline delta:** EXTENDS OL-124 with role-specific support.

### F5 — A wire contract must carry identity and uncertainty without granting authority

**Claim:** Language-neutral bytes can preserve exact semantics only when schemas, scope, profiles, operation/effect identities, usage dimensions and current authorization accompany them.
**Status:** VERIFIED as design derivation; conformance unexecuted.
**Evidence class:** derivation
**Evidence:** E3 §§4.5–5.5 fixes one request, JSONL events and one result, independent scoring and reported participant events; H2 §§3.2–5.3 separates wire/session/run/operation identities and version profiles; T3 §§3.2–3.5/4.5/5.2 separates charge facts, clocks and holds; L6 §§3.2/5.1/6.3 fences scope and disclosure. If two attempts share one implicit ID, a reconnect cannot distinguish repeated delivery from a new effect; if missing usage becomes zero, admission can release money without evidence. Hence these dimensions must survive every hop independently.
**Retrieved:** 2026-11-01T20:43:43Z–2026-11-01T20:45:53Z.
**Counter-evidence:** Stronger schemas add adapter work and cannot prove upstream semantics. Unknown or unsupported fidelity must remain representable rather than being filled in.
**Implication for the spec:** Adopt §§3–4 canonical envelopes, explicit mapping loss, unknown outcomes and no automatic replay.
**Outline delta:** EXTENDS OL-124 and supports OL-012's control-plane boundary.

### F6 — Python admission is an exact environment decision, not a package-name allowlist

**Claim:** An admitted Python environment must bind interpreter/ABI and the exact selected artifact, build and native closure under the existing supply policy.
**Status:** VERIFIED as design derivation; no environment admitted here.
**Evidence class:** derivation
**Evidence:** L3 F9/§4 requires every selected upload's age/hash, extras/build closure, exact exceptions and current rollback checks; L4 §4 requires per-target distributed rights/provenance/notice evidence. A version with an old sdist and a new wheel has two different upload histories, so a version-level timestamp cannot establish both. Interpreter ABI/native closure changes can alter executable bytes without changing top-level Python requirements.
**Retrieved:** 2026-11-01T20:43:43Z–2026-11-01T20:45:53Z.
**Counter-evidence:** Hash locks improve reproducibility but do not prove licence completeness, absence of malicious behavior, upload age or platform compatibility.
**Implication for the spec:** Reuse the L3/S6 evaluator with §5's Python manifest; no runtime pip or unchecked build fallback.
**Outline delta:** EXTENDS OL-124; weakens a cost-free interpretation of Python edges.

### F7 — Optimizer and learned-content gates remain outside the bridge

**Claim:** A bridge cannot convert proposal data, a process launch, an accepted snapshot or a transport credential into promotion, current content authority or permission to execute generated code.
**Status:** VERIFIED as design derivation; no runtime proof.
**Evidence class:** derivation
**Evidence:** I2 §§3.1–3.5 and its accepted canary/rollback qualification; K5 §§5.3–5.5; L6 §6.3. Admission of a fixed implementation determines what code may start; it does not authorize a later arbitrary source string. A frozen snapshot determines historical selection but current revocation can narrow its use. Publication needs K5's all-or-unreachable transaction, not a child-written pointer. Canary/rollback are separate principal actions, never bridge output verbs.
**Retrieved:** 2026-11-01T20:43:43Z–2026-11-01T20:45:53Z.
**Counter-evidence:** A separately authorized authoring/evaluation lane can legitimately run code and return evidence; keeping that lane distinct may prevent drop-in compatibility with arbitrary Python students.
**Implication for the spec:** Preserve no-exec refusal, immutable proposals and current loader/disclosure checks in every local or remote profile.
**Outline delta:** EXTENDS OL-124 and keeps OL-025's hypotheses subject to later evidence.

## 3. Part A — inert formats and semantic profiles

### 3.1 Responsibility, alternatives and public interface

This part converts admitted serializations, never loads Python objects or runs a task. E3 remains owner of dataset/case/score semantics, K7 of definitions and I2 of proposal meanings. Alternatives are embedding upstream Python parsers in core (violates the selected boundary), copying an entire ecosystem runtime (large divergent implementation), or narrow TypeScript codecs with independent upstream-reference fixtures (chosen). Passing arbitrary JSON through without a profile is rejected: it hides failure and loss rather than solving them (F1–F5).

```ts
interface InteropProfile {
  id: ProfileId; version: string; schemaDigest: Digest; adapterDigest: Digest;
  upstream: { sourcePin: string; artifact?: AdmittedArtifactRef; wire?: string };
  roles: Role[]; supportedOperations: OperationKind[]; limits: DataLimits;
  mapping: MappingManifestRef; unsupported: FeatureCode[];
}
interface MappingReceipt {
  profile: ProfileId; source: QualifiedArtifactRef; destination: QualifiedArtifactRef;
  sourceFormat: string; destinationFormat: string; exactFields: FieldPath[];
  losses: { path: FieldPath; reason: ReasonCode; disposition: 'refused'|'explicit-projection' }[];
  provenance: CopyReceiptRef; coverage: Coverage; operationId: OperationId;
}
interface DataInterop {
  inspect(bytes: BoundedBytes, profile: InteropProfile): ShapeReport | Refusal;
  import(input: AuthorizedArtifactStream, profile: InteropProfile,
         ports: ContentAndValidationPorts): MappingReceipt | Refusal;
  export(selection: ImmutableSelectionRef, profile: InteropProfile,
         disclosure: CurrentDisclosureRef): MappingReceipt | Refusal;
}
```

Standalone use: a benchmark team uses the codec with its own authorized artifact reader/writer, schema validator and event sink. A caller parsing public fixture bytes needs no Engine, Python install, model or persistent ledger. Publication/export of private content requires the same public custody/disclosure/copy ports as a full deployment; absence refuses that operation.

### 3.2 Supported-boundary matrix at the inspected pins

“Supported design boundary” here identifies the intended contract; none of these new adapters is implemented or publicly conformant.

| Ecosystem | TypeScript data boundary | Python or service boundary | Semantics and explicit exclusions |
|---|---|---|---|
| Harbor / Terminal-Bench | E3 task/config, reward and ATIF profiles with pinned schemas; data import does not build/start an environment | Admitted reference validator or benchmark driver via §4 only when needed; no Python required for E3's native runner | Preserve verifier mode, phase network grants, environment digest/platform, reward keys and cause/scorability. Missing/invalid reward and infrastructure/unknown subject cause are not score zero. Separate scoring run targets subject terminal. Version-specific features cannot be inferred from the source pin alone (F1). |
| inspect_ai | EvalLog v2 and declared dataset formats; task definitions remain identified references | Fixed admitted `inspect` task wrapper; participant may use its provider-shaped sandbox bridge under independently admitted route/profile | Preserve sample/eval error, retries, limits and score coverage. Arbitrary solver/scorer/setup/cleanup callbacks are executable closure, not JSON data. Imported scoring is reported unless mediation is independently demonstrated. No assumption that its proxy exposes generic RPC or that its ACP package was verified (F2). |
| DSPy / GEPA | Bounded component-string candidates, development feedback and lineage documents; source strings stay inert evidence | C2 fixed no-exec proposer wrapper only after OBS-I2-001 conformance; model/development calls use separate scoped ports | train/val both development; metric cap is not total cost. Missing-score sentinel stays an algorithm-only value beside canonical not-scorable cause. Stock arbitrary student/Flex evaluation and pickled modules refused under no-exec role (F3/F7). |
| verifiers | Explicit task/trace/reward projections where a mapping profile covers each field | Admitted taskset/evaluation driver; no generic verifiers HTTP service inferred from this source read | Harbor-import profile's single-step/image constraints retained. No silently ignored Dockerfile, widened verifier network or missing reward converted to failure. General RL/training/checkpoint integration outside this profile (F2). |
| OpenHands SDK | Qualified event/artifact projections only with schema and coverage; no reconstruction of a Python Conversation object | Authorized pinned Agent Server REST/WebSocket profile (§6), or fixed SDK wrapper in §4 | REST acceptance, pause/interrupt and observed stop distinct. Server/auth/role declared; ACPAgent is a client, not proof of ACP-agent exposure. Native approvals/defaults do not transfer authority (F4). |

ATIF and other E3 formats remain E3-owned contracts, not new source audits here. A compatibility record names the actual upstream installed artifact and fixture corpus before a released-version claim; source pins are research identity only.

### 3.3 Records, states, failures, authority and resources

The producer is a selected foreign artifact; consumers are E3 importers/scorers, I2 proposal translators, K7 definition validation and authorized exports. Proposed `interop.mapping.completed/refused` events record qualified refs, profile/schema/adapter identities, loss/coverage and copy receipts, without plaintext. Foreign event identity and original raw content are retained under encrypted refs; mapped events do not masquerade as native independently observed effects.

```mermaid
stateDiagram-v2
  [*] --> Selected
  Selected --> Refused: scope schema size or executable payload
  Selected --> Validated: bounded inert parse
  Validated --> Refused: required semantics unrepresentable
  Validated --> Staged: authorized encrypted conversion
  Staged --> Published: copy lineage and visibility commit
  Staged --> Quarantined: changed generation or failed commit
  Published --> Suppressed: current revocation or erasure
```

Reject malformed UTF-8/JSON, duplicate keys, unexpected executable tags/object constructors, path traversal/symlink escapes in archives, uncontrolled external references and unknown required versions. Never invoke import hooks, evaluators, pickle/cloudpickle, Python YAML constructors or a URI fetched from data. An optional field may be preserved opaquely as bounded untrusted data only when the profile says so; unknown authority or execution fields refuse. ZIP/JSONL input additionally bounds entry count, compressed/expanded bytes and nesting; no unlimited decompression. A lossy export is either explicitly labelled an analysis projection with a manifest or refused for execution; it cannot claim round-trip equivalence.

All private input/output, parse diagnostics, candidate source and failed samples are captured content under Q-48. Convert into staged encrypted artifacts; K5 publication/visibility/copy rules apply where a definition or learned artifact is published. Import never accepts source-provided principal/tenant/grants as local authority. Revocation before publication leaves unreachable quarantine; a retry uses the same operation/input digest and current checks. Resources scale with bounded bytes and records; proposed interactive defaults are 256 KiB JSON, depth 32 and 10,000 collection entries; bulk artifacts use explicit finite byte/record limits and streaming pages, not a higher implicit default. These are policy defaults to calibrate, not measured throughput.

**Acceptance/tier/theses.** Engineered: profiles and refusals above; fixture-verified: independent reference-format corpus plus mutated missing rewards, cause mismatch, duplicate keys, unsafe archive, numeric overflow, schema mismatch and revoked publication; live-executed: admitted upstream validators/importers at exact installed artifacts, with cause and scoring round trips; public: publish per-field loss and compatibility matrices plus standalone example. None of those later layers ran here. C0 round1 contains only codecs needed by E3's native verifier/eval core; optional ecosystem profiles C1 round2, optimizer/OAS profiles C2 round3. Supports T1/T6/T7/T9; T8 remains conditional on actual interoperability; weakens T10 if optional codecs become core dependencies.

## 4. Part B — bounded Python process supervisor

### 4.1 Responsibility, alternatives and standalone contract

The supervisor binds an admitted program/environment to a sandbox placement, a finite operation and independently enforced ports. It never interprets an arbitrary module/function name from a request. E3 §5.3 remains **one request on stdin, JSONL events and one result on stdout, a subprocess per run**. A persistent arbitrary Python worker, in-process embedding or generalized JSON-RPC function server is rejected: each creates unneeded object/state/retry authority. Reusing a read-only admitted environment is allowed; pooling live interpreter state between runs is outside this profile.

```ts
interface PyBridgeSpec { // refinement of E3's v1 contract, not implemented code
  schema: 'heniochos/pybridge@1'; minor: 0; profile: InteropProfileRef;
  program: { entry: AdmittedEntryRef; args: readonly LiteralArg[]; implementation: Digest };
  environment: PythonEnvironmentRef; placement: AdmittedPlacementRef;
  envAllow: readonly ApprovedEnvironmentName[]; ports: PortBindingManifestRef;
  timeouts: { startMs: UInt; runMs: UInt; stopGraceMs: UInt; drainMs: UInt };
  limits: BridgeLimits; policy: CurrentPolicyBinding; accounting: FundingBinding;
}
interface BridgeRequest {
  schema: 'heniochos/pybridge@1'; minor: 0; profile: ProfileId;
  operation: QualifiedOperation; requestDigest: Digest; attempt: AttemptRef;
  run: QualifiedRunRef; parent?: QualifiedRunRef; plan: Digest;
  environment: Digest; generation: UInt; deadline: Instant;
  input: Json; // bounded profile schema; content handled under authorized capture
  ports: readonly OpaquePortName[]; // no credentials, code, functions or bearer URLs
}
interface BridgeFrame {
  schema: 'heniochos/pybridge@1'; minor: 0; profile: ProfileId;
  operationId: OperationId; attemptId: AttemptId; generation: UInt;
  sequence: SafeUInt; kind: 'ready' | 'event' | 'result';
  at: { wall?: Instant; monotonic?: UInt; clockDomain: ClockDomainId };
  body: ReadyBody | ProfileEvent | ProfileResult;
}
interface PyBridge {
  admit(spec: PyBridgeSpec, request: BridgeRequest, now: CurrentContext): Admission | Refusal;
  start(admission: Admission, ports: BridgeHostPorts): PyBridgeHandle | Refusal;
  inspect(operation: QualifiedOperation, authority: CurrentContext): BridgeReceipt | NotVisible;
}
interface PyBridgeHandle {
  events: AsyncIterable<ValidatedReportedEvent>;
  result: Promise<BridgeReceipt>; // wire result plus independently observed lifecycle
  cancel(reason: CancellationReason, authority: CurrentContext): StopRequestReceipt;
}
interface BridgeHostPorts {
  supervisor: SandboxProcessPort; journal: DurableOperationPort;
  content: EncryptedContentPort; authority: CurrentAuthorityPort;
  broker: IndependentBrokerPort; accounting: AccountingJournalPort;
}
```

These ports are public contracts; no private `Engine` import or native kernel is required. A foreign TypeScript loop supplies an admitted sandbox supervisor, durable receipt/journal, custody, broker and accounting ports; it starts one fixture driver and consumes events. If it cannot provide durable duplicate protection or independent effect/stop mediation it may use an explicitly labelled offline data-only fixture profile, not claim governed execution.

`entry` resolves once against the admitted read-only installation, never `python -c <wire code>`, arbitrary `importlib`, module URL or callable path. The program manifest fixes argv structure; parameters are validated literals or scoped artifact handles, never shell interpolation. Working directory, HOME, XDG/tool config, caches and temporary paths are isolated within the run placement. Python's isolated-mode flags may add defense in depth; they are not sandbox proof. The environment cannot see the operator's home, `.env`, provider credentials or package-manager config. Imports of the **fixed reviewed implementation** are allowed as code execution already admitted by the host; requests cannot add imports or widen the installed closure.

### 4.2 Framing, version, bounds and flow control

| Contract | Proposed exact v1 profile |
|---|---|
| Input framing | One UTF-8 JSON object followed by LF; host then closes stdin. No BOM, blank frames, duplicate keys, NaN/Infinity, raw control bytes or extra object. Embedded newlines are escaped JSON. `input` is validated against the profile before launch and by the receiver. |
| Output framing | One UTF-8 JSON object per LF. First frame is `ready`, then zero or more `event`, then exactly one `result`, then EOF. Sequence starts at 0 and increments by 1; all identity/version/profile fields must match the admitted request. No JSON-RPC callbacks on stdout. `ready` reports implementation/environment/schema digests and supported profile, not self-issued trust. |
| Negotiation | Host selects an installed profile before launch. Only exact major 1/minor 0 with a matching schema/profile digest is admitted initially. No overlap gives `unsupported_protocol` before effects. Future minor support needs an explicit compatibility table; no package-semver inference, silent downgrade or optional-field assumption. This adds bounded framing to E3 without adding requests, sessions or retries. |
| Limits | Proposed default request 256 KiB; each output frame 256 KiB; result 256 KiB; UTF-8 nesting 32; collection entries 10,000; total stdout 16 MiB and 10,000 frames per invocation. The admitted profile may lower these; larger values need explicit finite policy/config identity. Large content uses preauthorized artifact/stream ports, never an oversized line or an arbitrary path/URL to fetch. |
| Stdout integrity | A log banner, wrong version/profile, invalid JSON/schema, sequence gap, stale generation, second result, frame after result or invalid identity causes `protocol_violation`. EOF in a partial line is `truncated_frame`; cap breach is `frame_too_large` or `output_limit`. Do not salvage a plausible result from a corrupt stream. Preserve a bounded encrypted diagnostic and valid-prefix coverage. |
| Stderr | Separate pipe, continuously drained independently of stdout. Default retained tail 64 KiB, total received cap 1 MiB; record discarded-byte count, never merge diagnostics into protocol. Cap breach stops the invocation as output-limit rather than consuming unlimited I/O. Tail is encrypted captured content; public errors contain allowlisted class/code only, never a raw traceback. |
| Backpressure | At most 32 decoded frames and 1 MiB uncommitted stdout buffered. Pause reads at the bounded queue watermark; OS/sandbox pipe bytes are separately included in the declared exposure. Event validation and encrypted journal acceptance precede consumer acknowledgement. On queue stall for 5 seconds stop with `consumer_stalled`; this is a proposed policy value, not a measured bound. No event dropping that fabricates complete coverage. |
| Time | Default startup-to-ready 30 seconds; a required explicit finite absolute run deadline includes startup and every wait. A progress event never renews it. Proposed stop grace 5 seconds, forced-stop observation deadline 5 more seconds, drain 2 seconds; expiry yields unknown/held state if proof is absent. Host monotonic timer enforces local intervals; persisted deadline/restart clock uncertainty follows T3. |

These numeric defaults require fixture and target-host calibration. They do not promise OS scheduling latency or bound an unknown external provider. No payload field may expand an enclosing byte/token/time/cost/concurrency limit.

E3's `events {kind,at,body}` and result/crash concepts survive as the profile payload and the typed host receipt; the extra envelope binds them to this operation. A third-party script that prints arbitrary ordinary logs to stdout must be wrapped by a fixed admitted driver that redirects them to bounded stderr before using this protocol. Such a wrapper is part of the executable closure, not an undocumented launch shim.

### 4.3 State, ledger identities and effects

```mermaid
stateDiagram-v2
  [*] --> Admission
  Admission --> Refused: invalid closure authority budget or profile
  Admission --> Reserved: durable operation and funding
  Reserved --> Starting: fenced sandbox dispatch
  Starting --> Running: validated ready
  Starting --> Stopping: timeout or protocol failure
  Running --> ResultSeen: valid single result
  Running --> Stopping: cancel deadline revoke or malformed output
  ResultSeen --> Stopping: drain and stop all controlled work
  Stopping --> Closed: observed stop and reconciled disposition
  Stopping --> Held: descendant effect or cost unknown
  Held --> Closed: later independent reconciliation
  Held --> Held: uncertainty retained
```

There are separate fields for deployment/tenant/store/run, canonical ledger sequence/EventRef, parent/experiment/cell/trial/scorer, bridge operation and request digest, attempt, supervisor generation, process/placement identity, source frame sequence, producer/profile/schema/implementation/environment identities, broker hop/route and original charge. Foreign request/session/task/event IDs are scoped mappings, never local grant or funding identities. Each hop retains its sender/receiver and source cursor; source timestamps and host receive/commit timestamps carry distinct clock domains. No cross-process subtraction of monotonic clocks and no ordering by wall clock.

Proposed event family: `interop.bridge.admitted`, `.started`, `.ready`, `.frame.accepted`, `.result.received`, `.stop.requested`, `.stop.observed`, `.failed`, `.reconciliation.held/settled`. Use existing hosting/effect/accounting facts where they already express the same operation; X1 decides canonical spellings and avoids duplicate counting. Source events are `reported` even if parsing is exact. A receipt binds the wire result to independently observed exit status, descendants, valid-prefix coverage, source-effect outcomes and accounting holds. Child-reported “done” cannot mint host stop proof.

Before external dispatch the journal fixes the operation/request digest and charge/funding identities. Same scoped operation plus identical input returns current receipt under current authority, without spawning again; same operation with different digest refuses `operation_conflict`. Receipt retention must outlive the admitted retry horizon; after dedupe data expires return `receipt_expired`, never assume a fresh operation. A start failure known to precede dispatch can release proved unused funding; a crash between intended dispatch and observation leaves `dispatch_unknown`. Process death, a final result or local EOF alone does not establish absence of descendants, model requests or remote effects.

T3 `UsageRecord` and `CostRecord` cross the boundary unchanged in meaning: bounded integer strings for counts, exact decimal coefficient/scale and currency, field-level known/missing/unknown and measured/reported/derived/estimated evidence, call/turn/session/resource scope, epoch/accumulation/coverage, purpose including retry/compaction/judge/tool, inclusive cache/reasoning partitions and original charge identity. Provider, broker and participant observations of one attempt corroborate rather than add. Served evidence keeps original charge and requires no-new-call proof before reporting zero new model spend; local CPU/storage still counts. Missing usage holds the conservative reservation. Later receipts go to T3's fenced accounting/recovery stream referencing the closed run; no events append after its terminal. If that public stream is unavailable, refuse claimed settlement and retain the hold.

### 4.4 Cancellation, recovery and scoring

On cancellation/revocation/deadline: durably fence new dispatch, revoke broker/port capability generations, stop dequeueing new work, request supervised stop of the process **and its entire admitted placement/descendant set**, then observe stop and revoke all remaining channels. Guest child PIDs alone are not the complete set; a process can launch descendants or leave remote work. The placement/backend contract must establish containment and stop coverage or execution admission refuses. After grace expiry, use the admitted backend's force-stop mechanism; no unsupported kill-tree improvisation. Caller gets a durable accepted/refused/unknown receipt promptly; waiting is bounded but truth is not changed by a timer.

A result followed by nonzero exit, extra frames, unresolved descendant work or a missing stop receipt remains inconsistent/held evidence. Do not report a clean execution solely because its JSON says success. An infrastructure crash does not become an agent failure score. Recover by querying durable receipts and broker/placement state under the same operation/generation; attach to a still-valid invocation only if the backend has a proved fence and source-cursor contract. Otherwise stop/reconcile and require an explicitly authorized **new attempt**; never auto-rerun a Python program from a checkpoint or disconnected stdout. A snapshot is inert data with profile/schema/closure identity, not a pickled VM or proof of deterministic replay.

Scoring follows E3 §§4.5–4.9: subject terminal remains final; a separate scoring run references it and uses the scorer's own placement, budget, identity and current authority. A closed subject with no score is eligible for a new scoring attempt only from an admissible sealed artifact/snapshot; absent evidence gives not-scorable infrastructure. Preserve raw outcome, canonical cause and scorability separately: subject failure may be a valid low score; provider/placement/instrument failure or unknown cause is missing analysis data. A reward cannot override the mediated cause. Re-scoring never resumes a completed subject or replays its effects.

### 4.5 Fixed proposer profile and content authority

The C2 `heniochos/proposer@1` profile embeds I2 proposal data in this transport; it does not change stdin into a callback bus. Development reads, model requests and screening requests travel through separately admitted, independently metered broker ports whose capability is bound to the run, exact route/action/scope/generation/deadline. Bootstrap conveys opaque port names in the JSON; actual short-lived authentication is delivered only through a protected supervisor/broker binding outside captured payloads and command arguments. The wrapper receives no real provider key and cannot choose an arbitrary endpoint, import, tool name, filesystem path or host callable. Independent ports expose only I2's declared operations: bounded development data, mediated models, screening requests, candidate documents and aggregate feedback. No exec, child launch, live-memory/channel writer or promotion method exists.

The host launches a fixed reviewed implementation under separate host authority. Its algorithm may execute its admitted implementation code but cannot load emitted source or invoke arbitrary student callbacks. In particular, stock GEPA `build_program`/Flex forward and arbitrary `LocalInterpreter` host tools are **not supported** in this role. Separately authorized agent authoring/evaluator code must run in its own admitted lane with independent capability/accounting; its evidence is linked to the optimizer lineage and enters I1 normally. Until independent adversarial callback, shutdown, effect and model-mediation evidence satisfies OBS-I2-001, **data/proposal interoperability is the supported boundary** and execution returns `unsupported_execution_lane`. This design alone does not discharge that observation.

Requests, proposals, reflection examples, stderr, checkpoints and results are captured content encrypted from first persistence; no plaintext temp/log/spill is allowed. In-memory transport can carry authorized plaintext to the controlled interpreter, but its selected source/copy manifest and lifecycle must be tracked. Cross-boundary service/model export needs L6 recipient/purpose/selection/route binding and explicit recorded plaintext opt-in; current read/export checks occur before decrypt, enqueue and each bounded handoff. Freeze/erasure fences new work, purges controlled plaintext, waits for observed compute/key-holder quiescence, then uses separate-keystore destruction/zeroization and copy outcomes. Sending cancellation is not erasure; an unknown remote copy remains residual. K5 snapshots freeze selected versions/plan identity; current revocation can suppress use, never silently replace them with newer versions. Python candidate output cannot publish an accepted pointer.

I2's canary/rollback qualification remains outside this profile: current principal/standing authority before initial canary and every forward move; separately authorized statistical rollback against still-admitted target; deterministic safety suspension distinct; optimizer never writes channels. No generic “apply candidate” bridge operation can bypass this.

### 4.6 Producers, resources and acceptance

Producers: admitted wrapper, supervisor, broker and custody/accounting ports. Consumers: foreign loops, E3 runners, I2 proposal readers, authorized inspection and accounting/scoring projections. The supervisor validates and serializes bounded frames; CPU, RSS, process/descriptor count, plaintext memory, I/O, journal/content bytes, broker requests, model tokens/cost, active time and closure capacity are separately limited. No numerical startup/throughput/RSS result is claimed. L1's process microbenchmarks cannot predict Python dependency startup, and E3's control-arm timings are environment-specific prior measurements, not this wrapper's SLO.

| Layer | Required evidence; current status |
|---|---|
| engineered | §§4.1–4.5 finite profile, public ports, operation identity, effect/stop distinction and no-exec refusal; designed here. |
| fixture-verified | Independent driver/peer tests every malformed/partial/oversized frame, UTF-8 split, stdout noise, stderr flood, backpressure, duplicate/conflicting operation, stale generation, crash windows, forged ready/result and resource cap; separate oracle observes no escaped effect. Not run. |
| live-executed | Exact admitted Python closure on each supported OS/placement; real descendant/host-callback/process death, broker revoke, pending provider usage and score-after-terminal paths with independent receipts. No provider call authorized here. |
| public | Standalone foreign loop uses only public ports; publish supported roles, exact artifacts, enforcement coverage, measured limits and unproved replay/remote stop restrictions. Not claimed. |

C1 round2 process bridge; C2 round3 proposer execution only after its stronger gate. C0 core has no Python dependency. Supports T1/T2/T4/T6/T7 as design; T9 control-plane fit supported but enforcement/native and Python closure limits remain; T10 weakens if an unrestricted interpreter or second executor is added.

## 5. Part C — Python environment admission and lifecycle

### 5.1 Responsibility, alternatives and standalone interface

This part collects Python-specific identity for the **existing** L3/S6 supply evaluator and mounts an admitted environment; it does not introduce another trust policy. L4 distribution/rights evidence is distinct from runtime capability admission. A `requirements.txt` with version pins is insufficient; a wheel-only hash lock omits interpreter/native/build facts; runtime `pip install` hides network and executable steps. Choose a prebuilt immutable per-target closure, assembled only in an independently authorized quarantined build lane with exact reviewed steps.

```ts
interface PythonEnvironmentManifest {
  schema: 'heniochos/python-environment@1'; id: Digest;
  interpreter: { implementation: string; version: string; artifact: ArtifactIdentity;
    buildDigest: Digest; abi: string; target: { os: string; arch: string; libc?: string }; flags: string[] };
  distributions: { normalizedName: string; version: string; filename: string;
    kind: 'wheel'|'sdist'; sha256: Digest; size: UInt; source: RegistryIdentity;
    uploadedAt: Instant; timestampEvidence: Digest; wheelTags?: string[];
    extras: string[]; markers: MarkerResolutionRef; installedTree: Digest;
    dependencies: DependencyEdge[]; buildInputs: ArtifactIdentity[];
    nativeClosure: ArtifactIdentity[]; licences: LicenceEvidenceRef[] }[];
  resolver: ToolIdentity; lock: Digest; absoluteCutoff: Instant;
  build: { commands: ReviewedCommandRef[]; backend: ArtifactIdentity[];
    sourceInputs: ArtifactIdentity[]; isolation: AdmittedPlacementRef; receipt: BuildReceiptRef };
  inventory: InventoryRef; provenance: EvidenceBundleRef; admission: DependencyAdmissionRef;
  targetTests: ConformanceEvidenceRef[]; createdAt: Instant;
}
interface PythonEnvironments {
  evaluate(manifest: PythonEnvironmentManifest, evidence: VerificationEvidence,
           policy: DistributionAndRuntimePolicy, fixedNow: Instant): Admission | Refusal;
  bind(admission: Admission, current: CurrentPolicyBinding): ReadOnlyEnvironmentRef | Refusal;
  planUpdate(old: Digest, candidate: Digest): EnvironmentDiff;
  revoke(subject: Digest, decision: CurrentOperatorDecision): RevocationReceipt;
}
```

A standalone adopter supplies its own metadata/evidence collectors and immutable artifact cache, invokes the public evaluator and mounts the result read-only. No Engine/kernel, global Python or user site-packages are required. `evaluate` cannot download or execute; approved collection/build tools do those separately. Reference interpreter versions are selected later from admitted artifacts per target; this design does not pick an untested Python minor or assert that all five ecosystems share one environment.

### 5.2 Exact admission policy

Bind interpreter implementation/full version/build/ABI, OS/architecture/libc, wheel tags and selection markers, exact transport hashes and installed-tree hashes. Every selected wheel **or** sdist has its own authenticated upload timestamp, even within one project/version. Include extras, all direct/transitive/optional selected branches, PEP build backend and build-time dependencies, native extensions/shared libraries, interpreter runtime/stdlib distribution and relevant helper/WASM runtimes. A Flex interpreter's Deno/Pyodide closure, if later selected, would enter the same review; its presence is not authorized here. Model weights, datasets and environment images remain separate referenced admissions and licences, never covered by a Python lock implicitly.

Compare each selected third-party artifact's authenticated publication time with fixed evaluation time: at least **604800 seconds**. Missing/future/contradictory time rejects. A late wheel cannot borrow an older sdist's date; an sdist build cannot evade the floor by making a new local wheel. Exact first-party build outputs trace to admitted inputs under L3 rather than acquiring an invented publication date. Preserve raw timestamp/provenance metadata digests, fixed cutoff, resolver version and policy digest. Q-47 exceptions are exact digest/version/target reviews of advisory, release notes, integrity and unchanged provenance expectations, with bounded validity; no package-wide exclusion or automatic security-label bypass.

Retain actual licence/notice files, raw SPDX expressions, reviewed conclusions/conditions and per-target native redistribution evidence. Missing/unknown rights, changed source/owner/builder, invalid integrity/signature, absent required provenance/absence waiver, stale mandatory feed or unreviewed build script holds admission. The source-repository licence heading read in this unit is insufficient. Disable all install/build scripts by default; a necessary sdist/native build names exact commands, reviewed backend/inputs and finite network/filesystem budget in a sandbox without provider, release or user credentials. No runtime pip, automatic network resolver, fallback sdist compilation, dynamic optional-extra installation, `PYTHONPATH` injection or user startup/config import. An import failure means `environment_incomplete`, not permission to install.

### 5.3 Lifecycle, records and recovery

```mermaid
stateDiagram-v2
  [*] --> Candidate
  Candidate --> Quarantined: hash age provenance rights or target gap
  Candidate --> Admitted: existing evaluator and reviews pass
  Admitted --> Bound: current revocation checked and read-only mount
  Bound --> Retired: no new binding by policy
  Admitted --> Revoked: exact incident decision
  Bound --> Revoked: current enforcement decision fences work
  Retired --> Candidate: separately reviewed update or rollback
  Revoked --> Candidate: new unrevoked replacement
```

Collectors/builders produce immutable candidate/evidence bundles; policy reviewers produce admissions; supervisor and service deployment profiles consume them; release tooling consumes notices/inventory. Proposed bridge bindings reference existing `supply_chain.*` events plus `interop.environment.bound` with target, closure/admission/profile digests and current generation. Credentials and private filesystem locations are not metadata. Runtime input/output stays Q-48 content; public dependency inventory can remain public when it contains no captured content.

An update creates a **new** closure; compare interpreter/ABI/artifact hashes/upload times, extras/markers, dependency/native/build edges, licence/provenance, capability changes, protocol/profile and target tests. It cannot mutate an active environment in place. New operations bind the newly approved closure explicitly; existing runs retain their immutable plan/environment identity subject to current revocation. A security revoke fences new dispatch and stops affected running placements under the operator's incident policy; it cannot prove remote effects undone. Rollback selects a retained **unrevoked** closure that passes current policy, feeds and authority; never lower the age floor or revive an old grant. Failed updates leave the existing permitted closure available; no fallback to an unknown global interpreter.

Cache identity is by exact bytes/target and reviewer evidence, not a mutable package name. Corruption quarantines the environment; rebuild from admitted inputs and compare tree identity. Eviction waits until bound uses and required evidence retention complete. Offline use may bind an explicitly allowed prior snapshot with visible stale/unknown freshness, consistent with L4; it is not a claim of fresh online admission. Runtime need not phone home solely because an artifact exists, but known local revocation always applies.

Resources include artifact bytes, extracted bytes, disk/closure count, build CPU/memory/process/network and target matrix; no Python runtime or whole optimizer stack is a transitive C0 core dependency. Proposed default execution uses one closure per adapter profile, cached read-only; exact finite disk and build caps come from the admitted manifest, not unmeasured universal numbers.

**Acceptance/tier/theses.** Engineered: manifest/evaluator/bind contracts; fixture-verified: old sdist plus young selected wheel, unknown/future upload, extra/build/native omission, wrong ABI/hash, source substitution, unsafe extraction, undeclared script, expired exception, revoked rollback and mutable-env race; live-executed: empty-cache build/install of the exact interpreter/closure on every claimed target, immutable mount/import smoke and actual update/revoke/rollback with no external credential exposure; public: publish supported targets and evidence/notice manifests with the bridge. All execution layers remain open. C0 round1 supply policy reused; Python environment adapter C1 round2; optimizer/native interpreter closure C2 subject to its gate. Supports T2/T5/T7; T9 and T10 remain weakened by unavoidable native/build/distribution work.

## 6. Part D — service adapters, protocols and optional Python client

### 6.1 Responsibility, alternatives and public interfaces

This part binds a semantic profile to an existing public service or agent protocol. It does not turn every Python ecosystem into JSON-RPC. H2/U4 remain owners of the public control methods and protocol semantics; L6 owns authentication/disclosure. E3's inspect proxy and F4's OpenHands service have their own HTTP shapes; ACP/MCP/A2A are used only where a peer implements the relevant role/revision. Alternatives are direct private Engine imports (reject under Q-21), opaque generic RPC (cannot express fidelity/authority), and a second Python executor (duplicates governance). Choose public clients and explicit semantic mapping.

```ts
interface RemoteInteropBinding {
  profile: InteropProfileRef; role: 'client'|'server'; transport: TransportProfile;
  peer: AdmittedServiceIdentity; endpoint: ExactOriginAndRoute;
  versions: { preferred: string; accepted: string[]; detectedBy: VersionEvidence };
  auth: BrokerCredentialRef; delegation: CurrentDelegationRef;
  sourceSelection?: SelectedCopyManifestRef; limits: FiniteTransportLimits;
}
interface ServiceInterop {
  connect(binding: RemoteInteropBinding, ports: PublicClientPorts): PeerHandle | Refusal;
  call(peer: PeerHandle, operation: QualifiedOperation, input: ValidatedProfileInput): Receipt;
  reconcile(peer: PeerHandle, operation: QualifiedOperation): Receipt | Unknown;
  detach(peer: PeerHandle): DetachReceipt; // never claims task cancellation
}
interface GeneratedClientContract {
  publicSchema: Digest; operations: PublicOperationManifestRef;
  transportProfiles: ProfileId[]; generator: ToolIdentity; runtimeConformance: EvidenceRef[];
}
```

Standalone use: a Python lab or TypeScript loop supplies its own authenticated HTTP transport and public contract client, submits a finite evaluation/run request, watches authorized events and retrieves its receipt. It need not install the kernel or reproduce run state. A Python client can be generated later from the same versioned schema/operation manifests, with a small handwritten transport/auth layer if required; it may author data definitions, submit requests and read outcomes, not reimplement execution, authority, accounting or promotion.

### 6.2 Exact protocol/profile choices

These choices derive from accepted H2 §§3–5 and L6 §4.3. They are **not new primary standards or SDK conformance claims**.

| Surface | Preferred/accepted/detected version and refusal | Role, identity and semantic limits |
|---|---|---|
| `heniochos/pybridge@1` | §4 exact major1/minor0 and schema/profile digest; first ready echo, mismatch before effects | One local request/run with independently supervised stop; not JSON-RPC and no reconnect replay. |
| MCP | Prefer `2026-07-28` modern request-scoped profile; explicit legacy `2025-11-25`, `2025-06-18`, `2025-03-26`; `2024-11-05` stdio flag only; refuse `2024-10-07`. Modern stdio discovery may select legacy initialization only on the admitted pre-effect detection path; modern HTTP errors never silently downgrade. | Client/server role separate; legacy initialized session and modern discovery semantics distinct. Only actual authorized capabilities advertised; no invented modern legacy features. OAuth resource-server validation and broker-client duties separate; no provider token passthrough. Actual wire selection recorded, not SDK constant alone. |
| ACP | Stable wire v1 default; draft v2 alpha.9 profile explicitly gated. Highest mutually supported permitted revision under H2; no overlap `-32022`, malformed version `-32602`. | Session/request/turn/run/operation IDs distinct. v1 prompt response differs from v2 durable insertion acknowledgement; `session/cancel` is a notification, not request/response. Turn interruption, terminal cancellation and detach differ. Resume/replay/fork only exact H2 profile and proved Engine seam; no private fallback. |
| A2A | Wire `1.0` profile pinned by H2 to spec v1.0.1; patch tag is not wire version. Default rejects missing-version legacy0.3 and explicit0.3 with prescribed VersionNotSupported; validate major.minor rather than major only. | Default discovery disabled; per-peer current identity/task/context mappings. Streaming/push unsupported unless independently implemented/admitted; restricted inbound Qwen-style profiles do not gain them by sharing a version string. Cards are advertisements, not authority. |
| OpenHands Agent Server | Exact SDK/server artifact plus schema/route/auth profile; no inferred semver wire compatibility. Absent/mismatched schema/profile is `unsupported_peer`. | Authenticated REST/WebSocket mapping of conversation run/pause/events; no unauthenticated configured server allowed. No credentials in URLs; choose admitted supported protected auth path, protect first-message secrets from logging. An accepted run/pause response is not stop proof. ACP client support cannot be cast to ACP server support. |
| inspect sandbox proxy | Exact inspect artifact/config plus each admitted provider dialect endpoint; no generic JSON-RPC negotiation | Provider-shaped model routing/aliases/header controls are configuration identity. Broker/model/route and all retries accounted; reported scoring remains reported. Unknown/unbounded hidden model routing refuses required hard-budget profile. |

A2A0.3 shim: **do not ship by default**. This resolves the L2 choice requested by P4 consistently with H2; keep the original routed finding active for X3/X4. A future explicit C2 per-peer compatibility profile must enumerate task/status/artifact/auth/version losses and pass independent peer fixtures/live evidence before enabling or advertising. No claim of Gemini support follows from JSON fields or Python package installation. Qwen's accepted lessons transfer as versioned capabilities, typed envelope and epoch-qualified cursor with `store_changed`, `history_unavailable`, `replay_budget_exceeded`, `projection_rebuilt`; X1/X3 own final vocabulary. An expired/foreign cursor forces typed resync, never silently starts a new task or replays an effect.

### 6.3 OAS import/export and Python-client scope

Resolve K7 open question5 as a **C2 candidate, after exact subset conformance**, not a native format choice. Based on K7 F3/§5, the OAS profile may map agent descriptions, tool descriptors, MCP toolbox declarations and LLM configuration into inert K7 documents. It must keep source/profile/version and a per-field map, leave secrets as unresolved symbolic bindings, and require explicit destination/credential/policy bindings from an authorized principal. It does not import Python executable objects. An incoming document cannot grant authority or install code.

Export of a plan requiring Heniochos-specific identity, invariant seams, ordering, budget/authority or unsupported constructs refuses `unrepresentable_construct` for executable export, with exact field paths; an explicitly authorized analysis-only projection may omit them only with a loss manifest and no runnable-equivalence claim. Do not reify omitted guarantees as vendor metadata and claim they survived. Round-trip testing must include refusal mutants and invariant preservation, not only text/schema equality. The historical OAS publication status in K7 is not refreshed here; selecting its SDK/package later requires fresh exact release/admission evidence. X4 sizes the candidate; X3 admits mapping semantics; O1 keeps public claims gated.

Thin Python client: optional C2/round3 after C1 public methods stabilize, not a prerequisite for PyBridge or data import. Generate types/validators from the same versioned public schema where possible; independently test runtime JSON encoding, exact integers/decimals, null/missing/unknown, timestamp precision, duplicate IDs, error enums, auth refresh, cancellation notifications and stream reconnect. Type annotations or identical generated schema hashes cannot establish runtime serialization/transport conformance. No Python defaults may widen budgets, retries, grants, export selection or enabled methods. No hidden local executor, pickle checkpoint, global daemon, pip bootstrap or provider fallback. Client installation itself uses §5/L3 policy if distributed by this project.

### 6.4 Lifecycle, recovery, security, resources and acceptance

```mermaid
stateDiagram-v2
  [*] --> ProfileSelected
  ProfileSelected --> Refused: version role auth or enforcement mismatch
  ProfileSelected --> Connected: current identity and profile verified
  Connected --> InFlight: durable operation and disclosure reservation
  InFlight --> Reconciled: authoritative receipt and coverage
  InFlight --> Unknown: transport loss or timeout
  Unknown --> Reconciled: same identity receipt lookup
  Unknown --> Held: peer cannot establish outcome
  Connected --> Detached: transport ends
  InFlight --> Detached: attach state retained separately
  Connected --> Revoked: current authority changes
  Detached --> Connected: fresh auth and bounded explicit resync
```

Producers are authenticated peers/public server receipts and local request manifests; consumers are public clients, E3/I2 adapters and authorized ledger/accounting projections. Proposed `interop.peer.bound`, `.request.intended`, `.receipt.observed`, `.resync.required`, `.disclosure.held` facts carry actual version/role/schema/profile, exact route/peer, qualified foreign mapping, operation/request digest, current authority generation, copy/charge receipts and coverage. Content remains encrypted artifacts; no duplicate plaintext transcript cache. Trace context is untrusted correlation only, not principal or grant.

Bind TLS/origin/issuer/audience/resource and current delegated scope independently of language. Localhost or process ancestry is not a grant. Use broker-held credentials by reference; no arbitrary redirects, ambient credential discovery, URL-selected identity or unbounded schema fetch. Remote service code/environment admission is separate from authentication. If operator cannot establish required containment/model mediation/finite cost, allow only an explicitly declared data-observation profile or refuse execution; a remote HTTP API is not automatically a sandbox. Current read/export and selected-copy checks precede every handoff; uncertain delivery consumes/holds disclosure budget until reconciled. Remote retention/delete/compute-stop unknowns are residuals under L6, not inferred from HTTP200 or closed socket.

On disconnect, preserve operation ID/request digest and inspect its receipt under fresh current auth. A peer that lacks durable idempotency/outcome lookup cannot support automatic mutation retry. Safe bounded reads may retry within the original deadline; a new mutation attempt requires explicit policy/authority and a new attempt identity, with prior uncertainty retained. Stream cursor replay is data replay only, scoped to identity/epoch/profile; no claim of effect replay. Refuse cross-tenant/session handle reuse and malformed/oversized frames before dispatch. Use H2's profile-specific caps: e.g. MCP256KiB request/64KiB result, 30s request, two concurrent calls and20calls/minute by default; ACP256KiB inbound/1MiB buffer/30s no-progress, one active prompt per session; A2A inherits transport caps and finite task envelope. These remain proposed uncalibrated defaults and cannot loosen the enclosing server/account bound. HTTP responses, headers, decompression and WebSocket frames each have explicit finite caps; heartbeat messages do not extend task deadlines.

**Acceptance.** Engineered: explicit mappings/version/auth/no-retry/refusal profiles; fixture-verified: independently implemented peer/codec, version and role mismatches, cross-scope IDs, notification handling, exact numerics, stream/cursor/duplicate mutation/unknown stop, auth change and revoked send races; live-executed: exact admitted peers and artifact closures over actual authenticated transports with finite authorized calls and independent receipts; public: per-profile tested matrix and standalone TS/Python client examples. No layer above engineered is claimed here. OBS-K4-003 retains its exact fixture recording **plus live cheapest-tier** requirement for Gemini thought signatures/usage/stops through the AI SDK Google provider; this static protocol design supplies neither. No credentials or paid legs are authorized.

Tier/build: C1 round2 existing public-client/service profiles needed by chosen adapters; A2A/OAS/Python client C2 round3 conditional; no extra C0 executor. Supports T1/T4/T7/T8 only structurally pending conformance; T2 depends on independent authority/enforcement; weakens T10 if optional clients become prerequisites; T9 does not become fully supported merely because clients are generated.

## 7. Q-3 verdict input, scope and thesis qualification

### F8 — Q-3 survives as a control-plane posture, with bounded Python edges

**Claim:** The inspected interfaces support retaining TypeScript as Heniochos's implementation language with Python only at explicit data/process/service edges, while T9 remains weakened for enforcement, terminal allocation and cross-runtime closure obligations.
**Status:** PARTIALLY VERIFIED — primary boundaries and accepted designs support the recommendation; no new bridge execution or compatibility measurement.
**Evidence class:** derivation
**Evidence:** F1–F4 establish distinct serializable, executable and service surfaces; F5–F7 show why exchanging bytes cannot substitute for independent authority, accounting, custody and closure. Accepted L1 §§9–10 and its FULL addendum delimit runtime/native and durability claims; accepted E3 §§4.5–5.6 supplies independently scored benchmark execution and the one-program boundary. If Python is needed only to execute a foreign program, invoking that admitted program over the same public effect boundary does not require embedding its runtime in the TypeScript caller. Conversely, refusing embedding does not remove Python's environment, native or stop obligations.
**Retrieved:** 2026-11-01T20:43:43Z–2026-11-01T20:45:53Z (accepted-input reads); pinned source stamps in F1–F4.
**Counter-evidence:** A future required ecosystem may expose only in-process Python objects or unmediated callbacks; the five narrow source screens prove neither universal compatibility nor performance. Such a case is unsupported until a separate architecture decision and enforcement evidence exist, not a reason to quietly load Python into core.
**Implication for the spec:** X3 should record the ADR candidate below; X4 scopes the live matrix and O5 retains ratification authority.
**Outline delta:** CONFIRMS OL-012/OL-083 as a qualified recommendation; preserves OL-025 hypothesis status; CORRECTS an unqualified reading of OL-121; EXTENDS OL-124.

**Proposed ADR wording, not ratification:** “TypeScript on the accepted Node LTS reference contract implements the public parts and optional kernel. Native enforcement/PTY helpers remain separate, ADR-approved processes. Python interoperability uses inert formats parsed in TypeScript, fixed admitted sandboxed Python programs over versioned public contracts, or authenticated admitted services whose execution has an independently qualified placement. No Python runtime is embedded in the TypeScript core. Arbitrary optimizer student/Flex execution is excluded from the no-exec controller; unsupported fidelity, authority, resource or stop guarantees refuse.”

Refresh this candidate when a required format cannot be represented without loss, a selected upstream removes its public boundary, a peer changes protocol role/version, a selected Python/interpreter/native artifact changes, or independent fixtures/live evidence contradict containment, stop, accounting or serialization. A newly selected release must pass the current L3/L4 policy; these source pins are not release admissions. A future embedding exception requires an explicit architecture decision before implementation, not a bridge option.

T9's overall verdict is **weakened, not refuted**, matching L1: control-plane viability is supported by the existing accepted evidence; native enforcement and Python ecosystem dependencies remain. T1/T2/T4/T6/T7 are supported as design obligations, not new demonstrated results. T8 remains unproved for these adapters. T10 is weakened if optional Python/client/optimizer stacks enter the small core, so C0 has only necessary inert codecs and no Python runtime dependency.

## 8. Routed findings, observation obligations and predecessor questions

All original claims, qualifications and other-unit landings are retained in the proposed append-only rows below. A completed L2 design contribution does not close an unfinished co-owner or observation. References to accepted notes in inherited cells are historical landings, not new assignments.

| Routed row | L2 disposition and resolution anchor | Remaining routing / evidence |
|---|---|---|
| FND-P4-007 | **defer**; §6.2 chooses wire 1.0 and default refusal of 0.3; an explicit C2 shim needs its own loss/auth/version profile. | X3 final protocol contract; X4 independent peer matrix. Preserve H2's completed part. |
| FND-P4r1-007 | **defer**; §§4.3/6.2/6.4 preserve qualified IDs, versioned capabilities, epoch cursors, four resync reasons and restricted inbound features. | X1 canonical envelopes; X3 semantics; X4 execution. Preserve U4/R2/H2 landings and historical bwrap/Landlock qualification. |
| FND-K7-003 | **open**; §6.3 answers the adapter question: C2 candidate only, data-only subset, explicit binding and fail-closed executable export on semantic loss. | X4 tier/size; X3 subset conformance; O1 supported claim. No native-format adoption or refreshed SDK publication claim. |
| FND-E3-008 | **open**; §§3–5 refine E3's one request/events/one result and per-run placement without embedding, pooling or automatic retry; §7 supplies Q-3 wording. | X3 ADR and protocol join; X4 bridge conformance; preserve L3 completed policy. |
| FND-L3-003 | **open**; §5 applies 604800 seconds to every selected artifact and exact reviewed exceptions, including retained locks. | Existing X1/X3/X4 convergence/execution and X5 refresh; OBS-L3-004 unchanged. |
| FND-L3-009 | **open**; §5 binds selected upload/hash, interpreter/ABI, extras/transitives/build/native closure and licences/provenance. | Existing X1/X3/X4 target and late-wheel evidence; X5 refresh. No environment was installed/admitted. |
| FND-I2-001 | **open**; §§4.1/4.5 distinguish admitted fixed implementation launch from controller-requested execution; full Flex/student/callback paths refuse. | X1 roles/actions; X3 lane/conformance; X4 OBS-I2-001; O1 scope. Canary and rollback qualification remains separate current authority. |
| OBS-K4-003 | **open, re-owned for remaining work**; §§4.3/6.4 preserve thought-signature/usage/stop fidelity and missing-data semantics but supply no recording or live result. | X4 C1 plan with X3 contract convergence; **required evidence remains verbatim: fixture recording plus a live leg at the cheapest tier**. No credentials, account or paid leg authorized. |

OBS-I2-001 and OBS-L3-004 were independently read as joined gates; their question, readout, evidence, blocks and open status are unchanged in the proposed superseding rows, with only the L2 design contribution appended. Re-owning an observation is not satisfaction. The new general bridge/format and optional-client execution gaps are OBS-L2-001/002; they do not replace any inherited obligation.

| Accepted predecessor question | Answer / boundary |
|---|---|
| P4 open question 6 (0.3 shim or v1 peers) | §6.2: require the default 1.0 profile; no automatic 0.3 shim. A separately qualified C2 per-peer profile is optional. |
| K7 open question 5 (OAS C2 candidate) | §6.3: yes as a bounded candidate; no native-format substitution or lossy runnable-equivalence claim. X4 sizes it. |
| E3 open question 3 (bridge package) | §§4–5 adopt the public `heniochos/pybridge@1` pattern with finite framing, exact environment and isolated ambient configuration. |
| I2 open question 1 (public Python boundary/no-exec) | §4.5 specifies the fixed closure/independent-port contract and required refusal. Demonstration is still open under OBS-I2-001; no-exec execution support is not claimed. |
| L3 open question 4 (per-file policy) | §5 applies it to every selected artifact and closure; models/datasets/images remain independent. Its L5/X5 portions remain their existing scope. |

## Question coverage

| # | Unit question or contract item (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Which Python ecosystems and boundaries: Harbor, inspect, DSPy/GEPA, verifiers, OpenHands? | F1–F4; §3.2; §§4–6 | answered at design/source layer; runtime compatibility is explicitly gated |
| Q2 | Thin Python client later; what makes ACP/MCP/JSON-RPC a language bridge? | §§6.1–6.4 | answered: optional C2 public client; exact semantic/profile/role contracts, no generic JSON-RPC invention |
| D1 | Design note with interop boundary and Q-3 verdict input | §§1/3–7 | answered; O5 ratifies, X3 owns ADR |
| A1 | No Python core runtime without explicit ADR | §§1/4.1/7; REQ-PLAT-700 | answered; no product code or embedded runtime |
| OL-012 | Single implementation language decided by evidence | §7, F8 | answered with existing Node/TS and ADR helper boundary |
| OL-025 / OL-083 | Test Q-3 hypothesis without self-ratification | §7, F8 | answered; recommendation and refresh triggers only |
| OL-121 | T9 supported/weakened/refuted | §7 | answered: weakened overall, not refuted |
| OL-124 | Python ecosystems and native helpers | §§3.2/4/5/7 | answered at design layer; selected closure/host proofs remain observations |
| Depth / routing | Four public parts; evidence/layers, safety, resources, all inherited rows | §§3–6/8; artifacts and CSV below | answered; later fixture/live/public gates remain explicit |

## What I did not examine

| Not examined or executed | Disposition |
|---|---|
| Full nine-slice audits of any of the five ecosystems; unrelated agents, compaction, persistence, RL algorithms or plugin loaders | Out of scope: these are narrow source boundary screens. No inherited whole-project audit credit. X3/X4 must qualify any additional selected behavior before claiming support. |
| Installed interpreter/wheel/sdist/native closure, release parity, build scripts, per-target runtime behavior and current registry metadata | OBS-L3-004 and OBS-L2-001; source repository licence headings are insufficient. Selection/install requires separate authorized work. |
| Independent codec corpus, process/framing/backpressure/crash/duplicate/descendant-stop/erasure and remote-service tests | OBS-L2-001, with original supply/optimizer/identity gates retained; no runtime experiment authorized here. |
| Full Flex/Deno/Pyodide execution, arbitrary Python student/callback containment, optimizer effectiveness or statistical promotion | OBS-I2-001 for the executable boundary; optimizer effectiveness and method qualification remain X3/X4 under existing accepted optimizer/canary contracts. Data-only support until proved. |
| New standards re-pin, MCP/ACP/A2A independent peer runs, OAS primary re-audit or SDK publication refresh | Adopt accepted H2/K7 design constraints only; X3/X4 for selected peer/subset conformance, X5 for applicable refresh. OBS-L2-002 for optional client/OAS semantics. |
| OpenHands app/Canvas, uninspected server lifecycle internals, inspect ACP support or a generic verifiers service | Out of scope and no support claim. X3/X4 qualify exact chosen routes and stop semantics if needed; existing role/source pins do not imply them. |
| Gemini provider fixture/live data or credentials | OBS-K4-003 remains open with its exact original evidence; STOP-PAID and Q-49 posture remain. No account/credential request is made by this design. |
| Performance/RSS/startup, cross-platform benchmarks, adversarial security experiments, legal sufficiency or provider deletion/backup behavior | X4 execution with finite manifests and existing custody/licence/erasure obligations; unknowns remain visible. No measurements or legal assurance inferred. |

## Open questions

1. **X1 with X3:** finalize the public schema for bridge operation/attempt/generation/hop mappings, reported-event projection, data-loss receipts and the post-terminal accounting/recovery stream; select canonical names without duplicating native charges/events (§§3.3/4.3/6.4).
2. **X3 with X4:** which exact fixed Python implementation and independently mediated port/placement closure satisfies OBS-I2-001, including host-callable stop? Until proved, only data/proposal interchange is supported (§4.5); no broadened optimizer capability is proposed.
3. **X4:** choose the finite C1 matrix of interpreter/artifacts/platforms and the first ecosystem profiles for OBS-L2-001, preserving supply/authority/erasure gates and unknown stop holds. Include OBS-K4-003 only after an independently authorized credential/budget plan; its fixture plus live evidence is unchanged.
4. **X4 with X3, then O1:** size optional C2 OAS subset, thin Python client and any explicit legacy-A2A profile; require independent runtime conformance and scope public claims to the passing matrix (§6; OBS-L2-002).
5. **X3, then O5/operator:** incorporate §7's Q-3 wording in the architecture/ratification packet. No new operator ruling is required to finish this bounded design; a future embedding exception or paid experiment would be a separately presented decision.

## Spec requirements emitted

These requirements are proposed within L2's allocation; acceptance labels name required evidence, not a claim it has already passed.

- REQ-PLAT-700 — Keep Python outside the TypeScript core and admit a Python edge only as an inert codec, fixed sandboxed subprocess or qualified authenticated service; any embedding needs an explicit architecture decision · engineered · C0 floor / C1 adapters · F8.
- REQ-PLAT-701 — Publish independently adoptable codec, supervisor, environment and service contracts using public ports with no private Engine imports · public · C1 · F5/F8.
- REQ-PLAT-702 — Bind each mapping to an exact version/schema/profile, source and destination identity, qualified provenance, per-field losses and coverage, refusing unrepresentable executable semantics · fixture-verified · C0 necessary codecs / C1 profiles · F1/F2/F5.
- REQ-PLAT-703 — Reject executable deserialization, arbitrary import/function requests, pickle/cloudpickle, unsafe archives and uncontrolled references at data boundaries · fixture-verified · C0 floor / C1 profiles · F2/F3/F7.
- REQ-PLAT-704 — Preserve ecosystem cause, reward validity, score coverage and retry distinctions without turning missing/infrastructure/unknown outcomes into zero or subject failure · fixture-verified · C1 · F1/F2/F3.
- REQ-PLAT-705 — Preserve a subject's terminal event and perform each post-terminal score or re-score in a separate authorized scoring run referencing sealed admissible evidence · live-executed · C1 · F5.
- REQ-PLAT-706 — Refine `heniochos/pybridge@1` as one bounded UTF-8 JSON request followed by closed stdin and ordered JSONL ready/events/one result/EOF under an exact schema/profile · fixture-verified · C1 · F5.
- REQ-PLAT-707 — Validate every frame's identity/version/sequence and finite bytes/depth/count, refusing corrupt/truncated/oversized streams without salvaging a success result · fixture-verified · C1 · F5.
- REQ-PLAT-708 — Drain protocol stdout and bounded diagnostic stderr separately with finite total/buffer/stall limits and encrypted retained diagnostics · fixture-verified · C1 · F5/F7.
- REQ-PLAT-709 — Bind absolute deadlines and explicit startup/stop/drain limits to the operation without progress/reconnect/retry extending them · live-executed · C1 · F5.
- REQ-PLAT-710 — Launch only an exact admitted entry/argv/environment under fail-closed sandboxing with read-only closure, isolated HOME/config/cache and explicit environment allowlist · live-executed · C1 · F6/F8.
- REQ-PLAT-711 — Keep provider credentials in the independent broker and bind every model/effect port to current principal/run/action/route/generation/deadline and finite funding · live-executed · C1 · F3/F5/F7.
- REQ-PLAT-712 — Reserve operation and charge identities durably before dispatch, return authorized same-input receipts, reject conflicts and refuse uncertain/expired mutation replay · fixture-verified · C1 · F5.
- REQ-PLAT-713 — Distinguish requested stop, observed process-and-descendant stop, remote effect outcome and accounting settlement, retaining uncertainty holds until independent reconciliation · live-executed · C1 · F3/F5.
- REQ-PLAT-714 — Preserve qualified run/event/attempt/hop/foreign identities, clock domains and source/receive/commit times without treating correlation as authority · fixture-verified · C1 · F5.
- REQ-PLAT-715 — Preserve exact integer/decimal usage, missing/unknown dimensions, original/served charge provenance, overlap and evidence basis without duplicate accounting · fixture-verified · C1 · F5.
- REQ-PLAT-716 — Encrypt captured bridge content from first persistence and enforce separate custody, current disclosure/copy barriers and observed quiescence before destruction/zeroization · live-executed · C0 custody floor / C1 bridge · F7.
- REQ-PLAT-717 — Bind Python environment identity to interpreter build/platform ABI and each selected artifact/hash/upload, extras/transitive/build/native closure and per-target licence/provenance evidence · fixture-verified · C1 · F6.
- REQ-PLAT-718 — Apply the seven-full-day floor to every selected Python distribution artifact at a fixed evaluation instant and admit only exact reviewed Q-47 exceptions · fixture-verified · C1 · F6.
- REQ-PLAT-719 — Forbid runtime network installation, unchecked build scripts and ambient Python configuration; an incomplete closure is a typed refusal · live-executed · C1 · F6.
- REQ-PLAT-720 — Update by immutable new closure and allow rollback only to a retained unrevoked closure passing current policy, preserving active bindings subject to revocation · live-executed · C1 · F6/F7.
- REQ-PLAT-721 — Treat admitted fixed optimizer launch as host authority without granting the controller exec, arbitrary callbacks, live-store/channel writes or promotion · fixture-verified · C2 · F3/F7.
- REQ-PLAT-722 — Refuse full Flex/student/generated-code execution under the no-exec role and keep data/proposal interoperability until the separate authorized lane and OBS-I2-001 pass · live-executed · C2 conditional · F3/F7.
- REQ-PLAT-723 — Bind learned content to frozen snapshots and current eligibility, with receiving-side loader checks and atomic all-or-unreachable publication; a bridge cannot move channels · fixture-verified · C1 learned-content floor / C2 optimizer · F7.
- REQ-PLAT-724 — Declare every remote adapter's actual role, wire/profile/artifact, peer identity, authentication, limits and semantic losses, refusing unsupported negotiation or enforcement · fixture-verified · C1 / C2 optional peers · F4/F5.
- REQ-PLAT-725 — Reauthenticate reconnects, scope foreign handles/cursors and reconcile the same operation before any mutation retry without inferring remote stop from transport closure · live-executed · C1 · F4/F5.
- REQ-PLAT-726 — Default to the accepted A2A wire 1.0 profile and reject implicit 0.3 compatibility; any shim requires an explicit admitted loss/auth/version matrix · fixture-verified · C2 · F5.
- REQ-PLAT-727 — Keep OAS import/export a data-only C2 candidate with symbolic secret bindings and explicit refusal of unsupported executable semantics · fixture-verified · C2 · F5/F7.
- REQ-PLAT-728 — Generate any later thin Python client from the same public contract without a second executor and prove runtime serialization/auth/cancel/reconnect conformance independently of schema equality · public · C2 · F5/F8.
- REQ-PLAT-729 — Publish compatibility only for exact admitted artifacts and independently passing fixture/live/public matrices, preserving OBS-K4-003's fixture plus cheapest-tier live gate · public · C1 / C2 by profile · F1–F8.

## Proposed register entries

Append-only proposals for the coordinator. Original routed claims and prior history are preserved verbatim; only L2's contribution and remaining open owners are appended. No source row confers installed-package, release or full-audit credit. Validation evidence is in `L2_artifacts/validation.md`.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-L2-001,/Users/stevenvitali/heniochos-audits/harbor-framework__harbor,L2 exact-pin boundary reread: harbor-framework/harbor,harbor-framework/harbor,2026-11-01T20:44:48Z,harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad,inspected-code,Fresh recovery read of listed ranges only; source file hashes and actual read stamps in docs/design/L2_artifacts/recovery-source-reads.jsonl; no full audit or installed artifact/release parity; source licence heading only
SRC-L2-002,/Users/stevenvitali/heniochos-audits/UKGovernmentBEIS__inspect_ai,L2 exact-pin boundary reread: UKGovernmentBEIS/inspect_ai,UKGovernmentBEIS/inspect_ai,2026-11-01T20:44:50Z,UKGovernmentBEIS/inspect_ai@e3310b753cd270e2d2b84f2be4924575d454da70,inspected-code,Fresh recovery read of listed ranges only; source file hashes and actual read stamps in docs/design/L2_artifacts/recovery-source-reads.jsonl; no full audit or installed artifact/release parity; source licence heading only
SRC-L2-003,/Users/stevenvitali/heniochos-audits/PrimeIntellect-ai__verifiers,L2 exact-pin boundary reread: PrimeIntellect-ai/verifiers,PrimeIntellect-ai/verifiers,2026-11-01T20:44:53Z,PrimeIntellect-ai/verifiers@c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba,inspected-code,Fresh recovery read of listed ranges only; source file hashes and actual read stamps in docs/design/L2_artifacts/recovery-source-reads.jsonl; no full audit or installed artifact/release parity; source licence heading only
SRC-L2-004,/Users/stevenvitali/heniochos-audits/stanfordnlp__dspy,L2 exact-pin boundary reread: stanfordnlp/dspy,stanfordnlp/dspy,2026-11-01T20:44:55Z,stanfordnlp/dspy@661b2f1a25218f3b44aa125384d11d5508316ecb,inspected-code,Fresh recovery read of listed ranges only; source file hashes and actual read stamps in docs/design/L2_artifacts/recovery-source-reads.jsonl; no full audit or installed artifact/release parity; source licence heading only
SRC-L2-005,/Users/stevenvitali/heniochos-audits/OpenHands__software-agent-sdk,L2 exact-pin boundary reread: OpenHands/software-agent-sdk,OpenHands/software-agent-sdk,2026-11-01T20:44:57Z,OpenHands/software-agent-sdk@0996c33916c2a977ea9fe38deee660ff0e1389f2,inspected-code,Fresh recovery read of listed ranges only; source file hashes and actual read stamps in docs/design/L2_artifacts/recovery-source-reads.jsonl; no full audit or installed artifact/release parity; source licence heading only
SRC-L2-006,docs/1_meta_plan.md,L2 accepted-input derivation: §8,Heniochos program,2026-11-01T20:45:53Z,sha256:c227653629e89715a7f6c7cc15bf0159ccc1b26c5bad301b25789c32de6a0056,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-007,docs/planning/DECISIONS.md,L2 accepted-input derivation: Q-3/Q-6/Q-19/Q-20/Q-21; Q-41–49; Q-52/Q-53,Heniochos program,2026-11-01T20:45:53Z,sha256:d109d6d0707f097397fb181ddb61d8f869e00ed90a39a8663022876d517134b5,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-008,docs/design/E3_benchmark_interop.md,L2 accepted-input derivation: F1/F2; §§4.5–5.6,Heniochos program,2026-11-01T20:45:53Z,sha256:a368250f40d39a98c09d071be21daa883a56bdb99638c6bc61bd2fa769b7fee3,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-009,docs/research/L1_ts_runtime_toolchain.md,L2 accepted-input derivation: §§9–10; 2026-10-26 FULL addendum,Heniochos program,2026-11-01T20:45:53Z,sha256:dd74f125beba7d84357379a0e014db41880ce08a7a6c30b629ae30c165b8bb68,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-010,docs/design/L3_dependency_policy.md,L2 accepted-input derivation: F9/F10; §4,Heniochos program,2026-11-01T20:45:53Z,sha256:0d5ba83b0409e6e45c246b52f3a4e66c707146e5a6cedca3e0902374e56a2d1b,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-011,docs/research/L4_licence_governance_naming.md,L2 accepted-input derivation: §4,Heniochos program,2026-11-01T20:45:53Z,sha256:6769651382fcd3341dec61dabe3245ee75c6914e4e5664a1c32b3aaf729deafe,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-012,docs/design/I2_optimizers_learning.md,L2 accepted-input derivation: §1; F1; §§3.1–4.3,Heniochos program,2026-11-01T20:45:53Z,sha256:a6e4a87c197c723566f551b857bf8cb354a5fc5860ceb6f5e0beb8cddeaf77c3,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-013,docs/planning/reviews/2026-10-27_I2_acceptance_qualification.md,L2 accepted-input derivation: full,Heniochos program,2026-11-01T20:45:53Z,sha256:a7b040ebc7e939654f643c91a479571cb79074bca2981a2e75ba770393ccbea9,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-014,docs/design/K5_instructions_skills_memory.md,L2 accepted-input derivation: §§5.3–5.6 (binding §§5.3–5.5 fully read),Heniochos program,2026-11-01T20:45:53Z,sha256:2564fcf9a7b804bb504fd0fc9180c0defca78fabebd04b1ed5b0718c14d9b124,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-015,docs/design/T3_accounting_budgets.md,L2 accepted-input derivation: §§3.2–3.5; §§4.5–5.3,Heniochos program,2026-11-01T20:45:53Z,sha256:bbddc23c610639441f145312799a9302636491b68e1fe2d8f1f9085153e13128,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-016,docs/design/L6_identity_auth.md,L2 accepted-input derivation: §3.2; §4.3; §5.1; §§6.3–6.5,Heniochos program,2026-11-01T20:45:53Z,sha256:a49352398f9702142af3a5fd9250b873fabd8f7046701a0b3c0131f35b1f58a6,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-017,docs/design/H2_being_hosted.md,L2 accepted-input derivation: §§3.2–3.5; §§4.1–4.2; §§5.1–5.3,Heniochos program,2026-11-01T20:45:53Z,sha256:53ca63703d514c34f39d55c63abbe8255e1a02d918a599e3460ec71a062b00f3,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
SRC-L2-018,docs/design/K7_composition_definitions.md,L2 accepted-input derivation: F3; §§5.1–5.2; §5.4,Heniochos program,2026-11-01T20:45:53Z,sha256:9775e277371fc917a263708840be53ab2aa0ede14e04199b363a96476d814b13,derivation,Fresh bounded anchor reread 2026-11-01T20:43:43Z to 2026-11-01T20:45:53Z; design/operator constraints only; inherited runtime results not rerun or expanded
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P4-007,P4,minor,Gemini CLI A2A client and server are on the 0.3 line while the A2A pin is v1.0.1; interop must shim and record versions,defer,"F26; H2 2026-10-26T21:31:42Z: Default refuse0.3; future shim must enumerate losses; design contribution only, remaining named responsibilities retained; L2 recovery 2026-11-01T20:49:20Z: Default 0.3 refusal and optional explicit C2 shim; no Gemini conformance claimed; design contribution only; unfinished routing retained",L2; H2 (REQ-POS-420); H2 part at docs/design/H2_being_hosted.md F7; §5.1; remaining: X3; X4; L2 part at docs/design/L2_python_interop.md §6.2; remaining X3 protocol convergence; X4 peer fixtures/live,docs/research/P4_opencode_kilo_qwen_gemini.md#F26; docs/design/H2_being_hosted.md F7; §5.1; docs/design/L2_python_interop.md §6.2
FND-P4r1-007,P4r1,minor,"Qwen daemon event contract (versioned capabilities, typed envelope, epoch cursors, four resync reasons) and A2A v1.0 inbound (per-caller hashed grants; no streaming/push) read; OBS-P4-004 discharged except bwrap/Landlock argv",defer,"U4 part resolved by U4 §5.3 and §8.1 (F5): versioned envelope, feature tags, a store-id cursor in the epoch's role, typed resync reasons with frame positions and id-less control frames adopted; the A2A inbound part stays with H2 and L2; H2 2026-10-26T21:31:42Z: Typed cursors/resync and restricted inbound capabilities retained; design contribution only, remaining named responsibilities retained; L2 recovery 2026-11-01T20:49:20Z: Typed envelopes qualified IDs epoch cursors and four resync reasons preserved; no streaming/push inferred; design contribution only; unfinished routing retained","U4 part landed at U4 §5.3, §8.1; R2; H2; L2 (REQ-POS-718; REQ-POS-719); H2 part at docs/design/H2_being_hosted.md §§3.4/5.2; remaining: X1; X3; X4; L2 part at docs/design/L2_python_interop.md §§4.3/6.2/6.4; remaining X1 schema; X3 profile; X4 conformance",docs/research/P4r1_gemini_kilo_completion.md#F19; docs/design/U4_server_api.md §5.3; docs/design/H2_being_hosted.md §§3.4/5.2; docs/design/L2_python_interop.md §§4.3/6.2/6.4
FND-K7-003,K7,minor,"Open Agent Spec 26.3.1 is a data-only component language with references, disaggregated secrets and a one-year deprecation cycle, but has no content identity, slots, ordering, budgets, authority references or knob-effect rule; Heniochos adopts four ideas and not the format",open,VERIFIED (specification at PIN-090; TS SDK README as docs at pin): the TypeScript SDK is unpublished and covers a subset; L2 recovery 2026-11-01T20:49:20Z: C2 subset adapter candidate retained; inert input and explicit executable-export refusal on loss; no refreshed SDK claim; design contribution only; unfinished routing retained,K7 §5; X4 and L2 (import/export adapter as a C2 candidate; open question 5); REQ-KRN-208; REQ-KRN-213; REQ-KRN-214; L2 part at docs/design/L2_python_interop.md §6.3; remaining X4 tier/size; X3 subset conformance; O1 scope,docs/design/K7_composition_definitions.md#F3; docs/design/L2_python_interop.md §6.3
FND-E3-008,E3,major,"Python interop edge pattern for benchmarks: formats parsed in TypeScript, Python programs as sandboxed subprocesses behind heniochos/pybridge@1, services over HTTP; no in-process Python; Q-3 confirmed with this sharpening",open,"F11, F12, F18, F20 (derivation and spike); L3 F9/§4 defines per-file PyPI policy; L2 bridge and X3 wording remain open; L2 recovery 2026-11-01T20:49:20Z: One request JSONL events one result and per-run admitted sandboxed closure refined; no pooling embedding or automatic retry; qualified Q-3 input; design contribution only; unfinished routing retained","L2 (bridge package); L3 (PyPI policy); X3 (Q-3 ADR wording); REQ-EVAL-313, REQ-EVAL-314; L2 part at docs/design/L2_python_interop.md §§3–5/7; remaining X3 ADR and protocol convergence; X4 conformance",docs/design/E3_benchmark_interop.md#§5; docs/design/L3_dependency_policy.md#7-routed-findings-and-observation-readouts; docs/design/L2_python_interop.md §§3–5/7
FND-L3-003,L3,major,Seven-day age applies to every artifact including frozen locks and selected Python files; unknown timestamps reject; Q-47 exceptions bind exact evidence,open,F3/F9 and §4 rules; L7 plan contribution: Direct/transitive/optional/config/build/late-wheel young or missing times reject; exact Q47 exception with unchanged provenance. Family corpus: FX-SUPPLY in L7 §4.3 FX-SUPPLY; §5.1; §6.1. Original evidence qualifications retained. Actual build/live evidence not supplied; L4 proposed 2026-10-26T23:38:16Z: §4; every-artifact floor and OBS-L3-004 unchanged; no legal clearance or fixture/live/public satisfaction inferred; L2 recovery 2026-11-01T20:49:20Z: Every-artifact 604800-second floor and exact Q-47 evidence applied to Python interpreter/artifacts/build/native closure; OBS-L3-004 remains open; design contribution only; unfinished routing retained,L7 (OBS-L3-004); L2 (PyBridge policy); L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-SUPPLY; §5.1; §6.1; remaining execution/convergence: L4; X1; X4; L4 scoped policy at docs/research/L4_licence_governance_naming.md §4; every-artifact floor and OBS-L3-004 unchanged; remaining convergence/execution: X1; X3; X4; applicable refresh X5; L2 part at docs/design/L2_python_interop.md §5; remaining X1/X3 convergence; X4 execution; X5 applicable refresh,docs/design/L3_dependency_policy.md#f3; docs/design/L7_test_strategy_ci.md §4.3 FX-SUPPLY; §5.1; §6.1; docs/design/L7_artifacts/routing-findings.csv; docs/research/L4_licence_governance_naming.md §4; every-artifact floor and OBS-L3-004 unchanged; docs/design/L2_python_interop.md §5
FND-L3-009,L3,minor,PyBridge dependency decisions apply to each selected wheel or sdist upload and include extras and build dependencies,open,F9; uv documentation and accepted bridge contract; L7 plan contribution: Selected wheel/sdist upload timestamp plus features/extras/build closure in empty-cache target matrix. Family corpus: FX-SUPPLY in L7 §4.3 FX-SUPPLY; §5.1; §6.1. Original evidence qualifications retained. Actual build/live evidence not supplied; L4 proposed 2026-10-26T23:38:16Z: §4; per-upload wheel/sdist extras/build closure unchanged; no legal clearance or fixture/live/public satisfaction inferred; L2 recovery 2026-11-01T20:49:20Z: Each selected wheel/sdist upload hash and timestamp bound with extras/transitives/build/native/interpreter ABI and rights/provenance; no install or observation; design contribution only; unfinished routing retained,L2 (bridge); L7 (late-wheel fixture); L7 design at docs/design/L7_test_strategy_ci.md §4.3 FX-SUPPLY; §5.1; §6.1; remaining execution/convergence: L4; X1; X4; L4 scoped policy at docs/research/L4_licence_governance_naming.md §4; per-upload wheel/sdist extras/build closure unchanged; remaining convergence/execution: X1; X3; X4; applicable refresh X5; L2 part at docs/design/L2_python_interop.md §5; remaining X1/X3 convergence; X4 late-wheel and empty-cache targets; X5 applicable refresh,docs/design/L3_dependency_policy.md#f9; docs/design/L7_test_strategy_ci.md §4.3 FX-SUPPLY; §5.1; §6.1; docs/design/L7_artifacts/routing-findings.csv; docs/research/L4_licence_governance_naming.md §4; per-upload wheel/sdist extras/build closure unchanged; docs/design/L2_python_interop.md §5
FND-I2-001,I2,major,Host launch of an admitted optimizer implementation grants no exec capability to its controller; full Flex or generated-code execution needs a separately authorized lane and never bypasses I1,open,F3; sections3.1–3.3 distinguish implementation launch from requested effects and retain missing Python conformance gate; L2 recovery 2026-11-01T20:49:20Z: Fixed implementation launch distinguished from no-exec controller; arbitrary Flex/student/host callbacks refused; OBS-I2-001 and separate canary/rollback qualification unchanged; design contribution only; unfinished routing retained,L2 Python bridge; X1 role/action vocabulary; X3 no-exec and executable-lane conformance; O1 supported scope; L2 part at docs/design/L2_python_interop.md §§4.1/4.5; remaining X1 role/action vocabulary; X3 lane conformance; X4 evidence; O1 scope,docs/design/I2_optimizers_learning.md F3; sections3/4; docs/design/L2_python_interop.md §§4.1/4.5
FND-L2-001,L2,major,Python stays outside the TypeScript core through inert codecs fixed sandboxed programs or qualified services; Q-3 is an ADR input and T9 remains weakened,open,F8; §§1/7; REQ-PLAT-700/701; source boundaries inspected but new bridge execution unproved,X3 Q-3 ADR; X4 finite live matrix; O1 qualified scope,docs/design/L2_python_interop.md F8
FND-L2-002,L2,major,Interop preserves ecosystem-specific cause scorability independent post-terminal scoring and explicit semantic loss instead of generic RPC equivalence,open,F1/F2/F5; §§3.2–3.3/4.4; REQ-PLAT-702–705,X1 event and outcome schema; X3 mapping convergence; X4 reference and mutant corpus,docs/design/L2_python_interop.md F1/F2/F5
FND-L2-003,L2,major,PyBridge v1 binds one request events one result to finite framing exact identities independent stop accounting holds and no unproved replay,open,F3/F5; §§4.1–4.4; REQ-PLAT-706–715; proposed defaults need calibration,X1 receipt/accounting schema; X3 public supervisor contract; X4 process/crash conformance,docs/design/L2_python_interop.md F3/F5
FND-L2-004,L2,major,Python admission identifies every selected upload and complete interpreter ABI extras build native and rights closure with immutable update revoke and rollback,open,F6; §5; REQ-PLAT-717–720; original supply observation unchanged,X1 manifest convergence; X3 admission binding; X4 selected-target evidence,docs/design/L2_python_interop.md F6
FND-L2-005,L2,major,Admitted optimizer implementation launch does not authorize arbitrary Flex student callbacks code execution promotion or canary and rollback writes,open,F3/F7; §4.5; REQ-PLAT-721/722; data-only support until OBS-I2-001 passes,X1 role/action schema; X3 no-exec and separate lane conformance; X4 independent evidence; O1 scope,docs/design/L2_python_interop.md F3/F7
FND-L2-006,L2,major,Service adapters bind actual roles wire profiles current authority qualified handles and durable outcome receipts without inferring stop from disconnect,open,F4/F5; §6; REQ-PLAT-724–726; exact peer execution remains open,X1 foreign identity schema; X3 transport profiles; X4 independent peers,docs/design/L2_python_interop.md F4/F5
FND-L2-007,L2,major,Bridge content remains encrypted from first persistence with current selected-copy checks frozen snapshot eligibility and all-or-unreachable publication,open,F7; §§3.3/4.5/6.4; REQ-PLAT-716/723; no erasure or publication execution,X1 custody/copy/loader schema; X3 atomic publication and current eligibility; X4 race and quiescence evidence,docs/design/L2_python_interop.md F7
FND-L2-008,L2,minor,OAS subset adapter and thin Python client are optional C2 public-contract projections requiring runtime conformance without a second executor,open,F5/F7/F8; §6.3; REQ-PLAT-727–729; type or schema equality is insufficient,X3 subset/client semantics; X4 tier and independent runtime corpus; O1 compatibility claims,docs/design/L2_python_interop.md F5/F7/F8
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K4-003,"Does the Gemini dialect (thought signatures, usage fields, stop reasons) map into the closed vocabularies without loss through the AI SDK Google provider?",X4 (C1 plan) with X3 (dialect and contract convergence),C1 planning,fixture recording plus a live leg at the cheapest tier,Gemini dialect support (C1),"K4 note §3.8; re-owned at K2 acceptance 2026-10-22 from ""K4 follow-up"" to ""X4 (C1 plan) with L2"", because no K4 follow-up unit exists; L2 2026-11-01T20:49:20Z: prior owner X4 (C1 plan) with L2 retained as history; design contribution §§4.3/6.4/8 in docs/design/L2_python_interop.md; no fixture recording or live leg performed; original question readout evidence and blocks unchanged; re-owning is not satisfaction; no credentials or paid leg authorized",open
OBS-I2-001,Can an admitted proposer implementation and its Python bridge preserve the no-exec role and immutable data-only output contract under adversarial callbacks crashes and revocation?,X3 with X4,Before C2 execution support or any full Flex claim,Independent raw effect and broker receipts for exec/store-write/leak attempts; exact implementation and transport closure; idempotent attempt/charge/query replay; observed stop and revocation behavior,REQ-IMP-201; REQ-IMP-205; REQ-IMP-208,X3 bridge and boundary conformance; X4 required fixture/live evidence; L2 2026-11-01T20:49:20Z: docs/design/L2_python_interop.md §4.5 specifies fixed closure independent ports and refusal; design only; all original evidence and gates remain; no runtime observation,open
OBS-L3-004,Does the shared evaluator and signed manifest enforce the distribution policy for all closures and delivery paths?,X4 (execution and scheduling); X1 (contract convergence),Before first release and any alternate installer support,Young/missing-time direct/transitive/optional/build/config/late-wheel fixtures; unchanged provenance and exact exception tests; offline determinism; real pack/SBOM/signature/relay tamper cases; empty-cache target matrix; pnpm required until alternative conformance,REQ-PLAT-206 to REQ-PLAT-224; release acceptance,"L7; L4 release signing; L7 verification design §4.3 FX-SUPPLY; §5.1; §6.1 (FX-SUPPLY); execution/convergence L4; X1; X4; original evidence remains outstanding; Coordinator closure routing 2026-10-26T21:15:19Z: verification design accepted; prior owner L7 with L4 retained as history, with remaining roles in owner column. No required evidence or original readout gate changed; no observation satisfied.; docs/research/L4_licence_governance_naming.md §7.2 and §§2-4 preserve full evidence/readout/blocks; no satisfaction from research; Prior owner and proposed routing retained as history: X4 (execution and scheduling); L4 (scoped part/readout coordination); X1 (contract convergence); L4 scoped legal/release policy proposed in this note; remaining X4 execution and scheduling; X1 contract convergence; Coordinator 2026-10-26T23:50:59Z: licence/release policy contribution accepted; no closed-unit work assignment; original execution evidence and gates remain open; L2 2026-11-01T20:49:20Z: docs/design/L2_python_interop.md §5 applies Python exact-upload and complete closure policy; no installation/admission or fixture/live evidence; all original evidence and gates remain",open
OBS-L2-001,Do the exact selected codec Python-process and service profiles preserve bounded semantics current authority custody stop and accounting under faults?,X3 with X4,Before C1 bridge or ecosystem compatibility claim,Independent reference-format and mutant fixtures; exact admitted interpreter and artifact closures per target; real malformed/oversized/backpressured streams and stderr flood; duplicate/crash/revoke races; independent process descendant effect broker usage and post-terminal scoring receipts; first-write encryption and copy/quiescence checks; no unknown outcome converted to success,REQ-PLAT-701 to REQ-PLAT-720; REQ-PLAT-723 to REQ-PLAT-725; REQ-PLAT-729,X3 public bridge and semantic profiles; X4 finite execution matrix; docs/design/L2_python_interop.md §§3–6; supplements original supply optimizer identity and custody gates,open
OBS-L2-002,Can optional OAS subset legacy-A2A and thin Python client profiles preserve semantics without silent loss or a second executor?,X3 with X4,Before each selected C2 profile is advertised,Independent runtime codec and peer fixtures for exact numbers missing values auth cancel duplicate/reconnect behavior; unsupported-construct export refusal; field-loss and symbolic-binding checks; exact admitted artifacts and actual authenticated transport runs for any enabled peer/client; publication matrix with declared residuals,REQ-PLAT-726 to REQ-PLAT-729; optional C2 compatibility claims,X3 exact profile semantics; X4 tier/size and independent evidence; O1 public scope; docs/design/L2_python_interop.md §6.3; does not replace the inherited Gemini observation,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
L2,paid_api_usd,0,USD,actual,No paid experiment or hosted service call; STOP-PAID retained; native inference excluded,2026-11-01T20:51:08Z
L2,inference_usd,,USD,not-measured,Fresh recovery worker inference billing unavailable; interrupted predecessor separately logged by coordinator; not a zero-cost claim,2026-11-01T20:51:08Z
L2,elapsed_minutes,25.97,,estimate,Active source/design windows only: predecessor first to last persisted heartbeat 18.55 min; recovery first heartbeat to final validation preparation 7.42 min; interruption excluded; final validation follows,2026-11-01T20:51:08Z
```
