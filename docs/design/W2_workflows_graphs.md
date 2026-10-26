# W2 — Workflows, graphs and deterministic envelopes

**Stream:** W · **Kind:** design
**Researched:** 2026-10-26
**Author:** GPT-6 Astra / W2 fresh context (xhigh)
**Ledger rows covered:** W2
**Allocated REQ range:** REQ-ORC-200 … REQ-ORC-299
**Pins:** google/adk-js@df491a96e70c33061aa7aa715ced4f884efa89bb (PIN-037; clone `/Users/stevenvitali/heniochos-audits/google__adk-js`).
**Confidence overall:** medium — a proposed design grounded in accepted contracts and static public code reads; no implementation or live execution is claimed.

## 1. Decision and boundary

A workflow is a typed, versioned graph whose deterministic driver runs on the same ledger, effects, authority, budgets and child-run machinery as an agent. A node needing separate authority, budget or a participant is a W1 child run; pure branch/join/loop transitions are graph state. The kernel remains optional. Code-first builders compile to the same inert document as declarative definitions. No product code is introduced by this note.

The design has three owned facets of the existing `workflows` part: W2-A graph definitions and compilation; W2-B deterministic graph execution and recovery; W2-C bidirectional invocation and durable human steps. Sections below give each facet its standalone contract, lifecycle and acceptance. Event names and pseudo-signatures are proposals for convergence, not implemented APIs.

## 2. Findings and alternatives

### F1 — ADK TS has event-based rehydration but lacks the chronological parallel replay barrier at PIN-037

**Claim:** At PIN-037 ADK TS reconstructs per-node runs and interrupt responses, fast-forwards completed nodes without rerunning their bodies, and can resume a waiting node by response value, while parallel completion remains race-ordered and the chronological parallel/dynamic replay barrier is explicitly deferred.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** google/adk-js@df491a96e70c:core/src/workflow/utils/rehydration_utils.ts#L7-L14 explicitly names the Phase 5b continuation; google/adk-js@df491a96e70c:core/src/workflow/utils/rehydration_utils.ts#L269-L290 describes positional static-node activation recovery; google/adk-js@df491a96e70c:core/src/workflow/utils/rehydration_utils.ts#L426-L458 implements the cached result. google/adk-js@df491a96e70c:core/src/workflow/workflow.ts#L223-L250 reconstructs current-run events; google/adk-js@df491a96e70c:core/src/workflow/workflow.ts#L319-L346 adopts `Promise.race` completions; google/adk-js@df491a96e70c:core/src/workflow/workflow.ts#L441-L458 and google/adk-js@df491a96e70c:core/src/workflow/workflow.ts#L459-L481 fast-forward results and support `rerunOnResume=false`. google/adk-js@df491a96e70c:core/src/workflow/node_runner.ts#L95-L101 and google/adk-js@df491a96e70c:core/src/workflow/node_runner.ts#L416-L438 say failed-attempt streamed events cannot be retracted; google/adk-js@df491a96e70c:core/src/workflow/node_runner.ts#L480-L508 and google/adk-js@df491a96e70c:core/src/workflow/node_runner.ts#L509-L524 push events without a durable-store acknowledgement at that layer; google/adk-js@df491a96e70c:core/src/workflow/node_runner.ts#L625-L649 records original input for a waiting parent.
**Retrieved:** 2026-10-26T19:37:58Z–2026-10-26T19:38:28Z (bounded by WIP heartbeats).
**Counter-evidence:** Rehydration is substantially implemented; the old “later phases” class comment is not proof of absent replay. Conversely, node-runner event emission is not proof of a durable checkpoint transaction; session-store crash safety and the full dynamic scheduler were not audited. Cooperative cancellation without a node timeout drains a non-cooperating node (google/adk-js@df491a96e70c:core/src/workflow/node_runner.ts#L538-L553), so abort is not proof of stopped work.
**Implication for the spec:** Persist activation identity and ordered result adoption explicitly; never recover graph progress by rerunning an effectful node body. This discharges OBS-P10-002 as a code-read question with a negative answer to complete deterministic parallel replay, not a claim that all ADK resume is absent.
**Outline delta:** EXTENDS OL-111 — deterministic admission and adoption need a journal boundary in addition to a graph and cached outputs.

### F2 — Fixed frontiers and ordered adoption separate concurrency from graph control

**Claim:** For a fixed graph plan, deterministic frontier membership plus a fixed adoption order makes the next graph transition a function of committed typed results rather than worker completion timing.
**Status:** VERIFIED
**Scope:** Derivation only; implementation unverified.
**Evidence class:** derivation
**Evidence:** Let state S and the committed boundary inputs I determine ordered frontier A = plan(S,I). Persist A before dispatch. Each slot contributes exactly one typed result R[a], after its effect/child outcome is durable. Adopt the vector `[R[a] for a in A]`, then compute S′ = reduce(S,A,R) with a pure reducer. Permuting physical arrivals does not change this vector. The induction starts at the bound graph and repeats per superstep. Recorded timeout, cancellation and human-input facts are explicit inputs, so this proves replay determinism for a given history, not identical independently executed worlds. Accepted comparison inputs: `docs/research/P10_orchestration_platform_screen.md` F1–F3, F11–F13, F15–F18; `docs/research/P7_ts_durable_runtimes.md` F2–F4, F26–F28; fresh counterexample F1 here.
**Retrieved:** 2026-10-26T19:37:42Z–2026-10-26T19:42:09Z (accepted-note read window); derivation written with this note
**Counter-evidence:** A barrier delays a fast branch behind a slow branch. Timeouts or concurrent world changes can change live results; deterministic ordering does not isolate shared external state. The design therefore bounds frontiers, offers explicitly recorded race selection only as a later mode, and refuses conflicting child write scopes by default.
**Implication for the spec:** Default to bounded bulk-synchronous frontiers, deterministic slot order and explicit result adoption; distinguish live nondeterminism from replay divergence.
**Outline delta:** CONFIRMS OL-111 and EXTENDS OL-010 — stochastic children are bounded innermost work, while scheduling and acceptance are pure functions of recorded facts.

### F3 — Workflow durability must be inherited from effects and immutable run identity

**Claim:** A node-level retry cannot safely recover a node that may already have performed an external action; recovery must address its recorded effect or child identity before graph execution continues.
**Status:** VERIFIED
**Scope:** Derivation only.
**Evidence class:** derivation
**Evidence:** A crash after a world change and before recording a node output is indistinguishable at node level from a crash before the change. Re-running the whole node can duplicate the former; treating it as complete can lose the latter. R3's intent/dispatch/settle and class-specific evidence distinguish what can be recovered, while W1's pre-minted child identity makes spawning probeable. Accepted contracts read: `docs/design/R3_effect_transaction_model.md` §§3.3–3.4, 4.2–4.5, 5.3–5.7, 6.1–6.4; `docs/design/R2_ledger_design.md` §3.3/3.5; `docs/design/R4_recovery_fork_replay.md` §§3.4, 4.3–4.6, 5.2–5.3 and 6.1. Accepted comparison: `docs/research/P1_mastra_voltagent.md` F9/F10/F25 and the completion/persistence corrections in `docs/research/P1r1_mastra_evented_persistence.md` F7/F8 and §5.
**Retrieved:** 2026-10-26T19:37:42Z–2026-10-26T19:42:09Z
**Counter-evidence:** A pure node can be recomputed safely, and R3 permits some in-doubt effects to be re-executed under their original identity. The restriction is against using node replay as a substitute for that classification. A missing disposable projection snapshot does not mean an authoritative journal commit failed.
**Implication for the spec:** Fail closed on journal-write failure; replay completed nodes from the ledger; use R3 for uncertainty; keep time travel in fresh R4 forks with explicit graph-version checks.
**Outline delta:** EXTENDS OL-055 delivery semantics and OL-111; no exactly-once external execution claim.

### F4 — One participant and one spawner suffice for both invocation directions

**Claim:** A workflow can implement the public `Participant` contract and use W1's `Spawner` for every child participant, so workflow→agent and agent→workflow need no second lineage or budget system.
**Status:** VERIFIED
**Scope:** Design derivation only; integration unverified.
**Evidence class:** derivation
**Evidence:** `docs/design/K1_loop_control_envelope.md` §§3–6 separates a deterministic driver from a participant and puts authority/budget-separated tasks in child runs; `docs/design/W1_subagents.md` §§3.3–3.4, 4.3–4.4, 6 and OQ11 supplies a generic `ChildStarter` and result contract. Substituting a workflow driver for an agent driver leaves child creation, grant derivation, carve, receipt and termination types unchanged. `docs/design/U1_sdk_packages.md` §3.3 requires injected seams; `docs/design/U2_reference_agent_cli.md` §§3.3–3.4 requires public client methods. Concrete substitutions and two event traces are in §5.2–§5.3.
**Retrieved:** 2026-10-26T19:37:42Z–2026-10-26T19:42:09Z
**Counter-evidence:** The existing contracts need typed workflow bindings and graph/input-control schemas; merely naming `Participant` would hide this work. Hosted children remain at their declared fidelity, and do not acquire deterministic internals through a deterministic parent.
**Implication for the spec:** Add public workflow schemas/seams, preserve W1 lineage and carved authority, and keep clients on the public engine registry.
**Outline delta:** CONFIRMS OL-010 and the library-of-parts boundary in OL-055.

### F5 — Inert definitions can describe control without evaluating an expression language

**Claim:** Structural sequence, branch, finite loop and map/join nodes can express deterministic workflows as data when every executable predicate/transform is an identified component and every dynamic result is schema-checked before a bounded expansion is committed.
**Status:** VERIFIED
**Scope:** Derivation only; schema implementation unverified.
**Evidence class:** derivation
**Evidence:** `docs/design/K7_composition_definitions.md` §§5.1–5.5 owns the inert envelope and explicitly delegates the WorkflowDefinition body to W2; Q-21 G1-6 makes the document canonical. A graph needs named vertices, typed ports, bounded control regions and references, not executable strings. Defining a finite interpretation for these structures yields §3. Code builders construct the same structure; a closure that cannot be represented fails export. Accepted prior-art inputs: P10 F15/F18 and P9 F22–F26 in the notes cited under F2/F7.
**Retrieved:** 2026-10-26T19:37:42Z–2026-10-26T19:42:09Z
**Counter-evidence:** TypeScript's type system cannot prove arbitrary runtime JSON Schema assignability or callback purity. Compilation uses a conservative compatibility relation and runtime validation; executable components remain trusted code requiring admission and an execution boundary.
**Implication for the spec:** No YAML expressions, implicit imports, arbitrary dynamic edges or hidden callbacks; keyed dynamic collections are data, and new behavior requires a new admitted component identity.
**Outline delta:** CONFIRMS OL-111; narrows code-first convenience to the canonical-document rule.

### F6 — An advance slice need not equal one graph node or superstep

**Claim:** R6's existing driver-mode result union can carry workflow execution if the workflow driver returns only at a committed safe boundary, with the durable frontier retained on the ledger across slices.
**Status:** VERIFIED
**Scope:** Derivation only; engine execution unverified.
**Evidence class:** derivation
**Evidence:** `docs/research/R6_durable_engine_adapters.md` §§5.1–5.4/5.7–5.8 and OQ8: `RunDriver.step` returns wait/continue/terminal/dispatch; the engine only sees identifiers, positions and typed codes. `docs/design/R5_scheduling_triggers.md` §§3.1–3.4/4.1–4.3 (accepted at ed5f6cc) supplies pending conditions and wake routing. A graph frontier is folded state, so a slice can record part of it and continue without changing membership/adoption. No graph content needs to cross the engine boundary.
**Retrieved:** 2026-10-26T19:37:42Z–2026-10-26T19:42:09Z
**Counter-evidence:** `RunState` does not yet explicitly carry the workflow fold; R6's `RunDriver.step` returns a bare `wait` and relies on runtime inspection to build `AdvanceResult`. Long-running direct tools cannot be abandoned merely because `sliceMs` expires. These require the explicit adapter binding and return conditions in §4.8, not a blind claim of plug compatibility.
**Implication for the spec:** Reuse the union and identifiers-only payload, extend the typed driver binding/fold and pending-condition conformance, and refuse a binding that lacks those capabilities.
**Outline delta:** EXTENDS OL-111 across optional durable engines without a second record.

### F7 — Recipe concepts are useful without promising foreign runtime compatibility

**Claim:** Heniochos should use goose-inspired typed parameters, result contracts, bounded verification and check fan-out natively, while any goose recipe import is a strict, inert translation with explicit losses rather than execution of the foreign format.
**Status:** VERIFIED
**Scope:** Design derivation only; importer unimplemented.
**Evidence class:** derivation
**Evidence:** `docs/research/P9_learning_loop_harnesses.md` F22–F26 and OQ2: recipes carry extension configuration, shell retry/cleanup commands, sub-recipes and result schemas; checks and final schema validation have distinct roles. `docs/design/K7_composition_definitions.md` §5.4 forbids executable definitions and installation during load. A translator cannot preserve arbitrary foreign extension and retry behavior without either importing that runtime or violating these constraints. It can instead produce a typed native draft plus refused/lossy fields for explicit review.
**Retrieved:** 2026-10-26T19:37:42Z–2026-10-26T19:42:09Z
**Counter-evidence:** A translator adds maintenance and could imply compatibility users do not have. Therefore native concepts are C1; the optional importer is C2 and rejects unsupported fields by default, with no silent dropping and no import-on-run.
**Implication for the spec:** Answer P9 OQ2 with native schema adoption now, bounded opt-in translation later (§3.7), and keep verification ownership with K6.
**Outline delta:** EXTENDS OL-055 and OL-111 with explicit acceptance and retry contracts.

### 2.1 Comparative choices (inherited audits, not fresh re-audits)

| Alternative | Read basis | Decision |
|---|---|---|
| Bulk-synchronous typed graph with step boundary | P10 F1/F11 (LangGraph/MAF); ADK F1 here | Adopt explicit frontiers; R2/R3 own durability. |
| Event-triggered graph adopting fastest completion immediately | ADK `Promise.race` read, F1 | Reject as the default; physical arrival can be recorded while deterministic adoption waits. |
| General imperative replay program | P7 F2/F26 (named journal steps versus draw-order matching) | Do not embed a second VM/compiler. Code-first builder compiles data; identified pure components provide custom control. |
| Re-execute node to reach human interrupt | P10 F3 versus F13; ADK `rerunOnResume=false` read | Prefer explicit continuation identity and typed response port; effects never run again to reach a wait. |
| Snapshot replaces the run / time travel overwrites it | P1 F9/F25 with P1r1 F7/F8 corrections | Snapshots are rebuildable projections; changed continuation is a fresh R4 run. |
| Generic mutable shared workflow instance | P10 F16 | Refuse; each invocation gets its own run, projection, children and carve. |
| Declarative schema plus authoring SDK | P10 F15/F18 (MAF/Flows); K7 §5 | Adopt inert document; no PowerFx, Python execution or expression evaluation. |
| Existing engine as mandatory runtime | R6 §5 | Reject core dependency; optional driver adapter at C2. |

## 3. W2-A — typed definitions and compilation

### 3.1 Responsibility, boundary and standalone use

This facet owns `WorkflowDefinition.spec`, graph validation, port compatibility, stable graph identity, graph-specific knob declarations and a TypeScript builder whose result is that document. K7 still owns parsing, references, overlays, component manifests, provenance and `ResolvedPlan`; U1 owns package/export rules. No visual builder is proposed. Workflows ship in `@scope/workflows`; type/schema exports live in `contracts/coordination` and `contracts/compose`. Execution seams are injected, never implementation imports of kernel, server or vendor engines.

A team can adopt only graph types plus `compileWorkflow` to validate and inspect a workflow for its own runner. Compilation neither opens a ledger nor reads a credential, evaluates a user function, starts a participant, resolves a network URL or installs a dependency. An adopter wanting execution injects the seams in §4.1 and may use its own child participant. A pure graph still states that no effects/children are allowed when those seams are absent; the first executable node is refused, not run unmediated.

### 3.2 Public pseudo-interfaces and data model

```ts
// Specification signatures only. K7 DefinitionDocument envelope is unchanged.
type WorkflowDocument<I, O> = DefinitionDocument<'WorkflowDefinition', WorkflowSpec<I, O>>
interface WorkflowSpec<I, O> {
  input: SchemaRef<I>; output: SchemaRef<O>; entry: NodeId
  run: RunSettingsSpec | Ref<'run-settings'>
  nodes: WorkflowNode[]; edges: PortEdge[]
  children: { name: string; definition: Ref<'definition'> }[]
  limits: { maxActivations: number; maxSupersteps: number; maxFrontier: number;
    maxConcurrent: number; maxPendingInputs: number; maxStateBytes: number;
    maxResultBytes: number; maxEvidenceRefs: number }
  adoption: 'barrier_ordered' // C1; the recorded-race extension is C2
  result: { from: PortRef; requiredValidators: ComponentRef[] }
}
type WorkflowNode =
  | { id: NodeId; kind: 'transform'; use: ComponentRef; in: SchemaRef; out: SchemaRef }
  | { id: NodeId; kind: 'participant'; child: string; input: PortBinding;
      result: SchemaRef; carve: BudgetVector; context: 'fresh' | ContextViewRef }
  | { id: NodeId; kind: 'effect'; call: ToolBinding; input: PortBinding; result: SchemaRef }
  | { id: NodeId; kind: 'branch'; select: ComponentRef; cases: Record<Tag, NodeId>; otherwise: NodeId }
  | { id: NodeId; kind: 'loop'; body: RegionRef; maxIterations: number;
      continueWhen: ComponentRef; carry: SchemaRef; exhausted: NodeId }
  | { id: NodeId; kind: 'map'; body: RegionRef; items: PortRef; key: ComponentRef;
      maxItems: number; join: 'all'; result: SchemaRef }
  | { id: NodeId; kind: 'join'; members: RegionRef; reduce: ComponentRef; result: SchemaRef }
  | { id: NodeId; kind: 'input'; request: InputSpec; response: SchemaRef; next: NodeId; onExpiry: NodeId }
  | { id: NodeId; kind: 'timer'; duration: Duration; next: NodeId }
  | { id: NodeId; kind: 'finish'; value: PortRef }
interface PortEdge { from: PortRef; to: PortRef; schema: SchemaRef }
interface WorkflowPlan { document: Digest; plan: Digest; graph: Digest; graphSchema: 'heniochos/workflow@1';
  foldImpl: Digest; orderedNodes: NodeId[]; requirements: WorkflowRequirements }
compileWorkflow(doc: WorkflowDocument, registry: ComponentRegistry): WorkflowPlan | CompileIssues
workflowBuilder<I, O>(schemas: { input: SchemaRef<I>; output: SchemaRef<O> }): WorkflowBuilder<I, O>
WorkflowBuilder.toDefinition(): WorkflowDocument | UnrepresentableConstructs
WorkflowBuilder.toPlan(): WorkflowPlan // K7 unidentified plans remain explicitly identified:false
```

`ComponentRef` means an admitted K7 component identity with implementation digest, declared schema and resource bounds, not arbitrary code text. `PortBinding` is data projection by a statically checked field path, literal, parameter or artifact reference; no evaluated expression. The same builder input and resolved registry produce the same canonical plan; author annotations/layout are excluded under K7 rules. Runtime predicates return a closed tag, not a free-text command. The compiler knows graph structure; it does not pretend to prove the semantic correctness of arbitrary predicates.

Workflow definitions extend the generic child-definition resolution in W1 to accept `WorkflowDefinition` as a native participant as well as native/hosted agent definitions. This is a proposed public resolver/schema extension, explicitly routed to X1/X3; no private downcast. `participantClass` remains `native | hosted`; the workflow driver is `native`, with a recorded workflow binding instead of `kernel.strategy.bound`.

### 3.3 Static validation and graph identity

1. IDs are unique, bounded structural identifiers; every port/node/reference resolves. A declared entry and reachable terminal exist. Dead nodes are diagnostics requiring explicit removal/acknowledgement before identified measurement. Unknown control kinds or schemas refuse.
2. Connections must have identical schema digests or pass the compiler's **declared conservative compatibility subset** (exact primitive/object shapes with required fields and enum inclusion). Anything undecidable refuses unless an explicit transform/validator component bridges it. Runtime inputs/results are always validated again; TypeScript generics alone cannot admit a wire value.
3. Ordinary edges form an acyclic region. Cycles are represented only by the structured `loop` node with finite `maxIterations`, typed carry and an exhausted path; entry/exit across a region boundary must use declared ports. Branches handle all declared tags plus an otherwise/error path. Branch-skipped paths produce explicit skip facts so joins cannot wait forever.
4. A map evaluates and captures a finite item collection once, validates unique stable keys, and commits its member manifest before starting any child. Source reorder changes the manifest only in a new activation; it never remaps an in-flight item. The manifest contains ordered slots, key digests and encrypted item refs. A map over unbounded input refuses. C1 joins are `all`, with every selected member accounted for; quorum/race is not silently equivalent.
5. `graphDigest` covers schemas, topology, region bounds, predicates/reducers, child references, input filters, result/verification policy and ordering policy. The enclosing K7 plan covers resolved code, authority, budgets and bindings. Names/semver labels cannot replace digests. A change in any execution-relevant field creates a different plan.
6. A node cannot mutate its graph, add a destination, import a module, change its grants or raise a limit. A model-generated plan is only typed data consumed by an already bounded map/branch. A proposed topology change is a new document that goes through validation and a fresh run/re-plan fork.
7. K7 overlays address nodes by ID, not array index; patches apply before compile/admission, with repository layers tighten-only. No live overlay mutates an active run. Every configurable graph limit and ordering option declares a reader and effect test; unused configuration is `dormant`, never claimed as a measured factor.

### 3.4 Code-first execution and deterministic trust boundary

The builder itself is trusted application authoring code and may compute a document before submission, but document loading has no evaluation step. Identified predicates/transforms/reducers implement a pure seam `evaluate(inputRef, recordedContext) → typed value | typed fault`, with no clock, network, environment, file access, random API or ambient model call. Their input schemas, implementation digests and operation/allocation limits are recorded in the plan. The driver commits their decision/output before a successor uses it.

Purity is a contract verified by replay, not an OS security guarantee for trusted code loaded in-process. Untrusted components are refused for in-process placement and use the admitted component host/sandbox; its mediated I/O becomes an effect node or child run. The host cannot grant an executable predicate ambient authority just because the graph calls it “pure.” A callback needing I/O must be modeled as an effect/participant node, then a pure reducer consumes its typed recorded result. Inline closures may be used only in K7's explicitly unidentified SDK-only mode; export names every unrepresentable closure, and identified replay/experiments refuse until the code gets an admitted implementation identity.

### 3.5 Lifecycle, failures, authority, resources and roles

```mermaid
stateDiagram-v2
  [*] --> Parsed: K7 safe parser
  Parsed --> Checked: schemas and graph checks
  Checked --> Resolved: admitted references and overlays
  Resolved --> Compiled: canonical digests
  Compiled --> Bound: public participant admission
  Parsed --> Refused: invalid data
  Checked --> Refused: type or topology error
  Resolved --> Refused: missing or unadmitted component
  Compiled --> Refused: authority or finite-budget requirement unmet
  Bound --> [*]: graph binding committed
```

Producers are authors, SDK builders and explicitly authorized definition-authoring tools; consumers are the workflow driver, public definition APIs, replay checker and experiment planner. The definition is a request for authority, never a grant. Credential names are bindings; values stay with S4. Invalid graphs yield structured issues before run effects; component resolution never silently substitutes a newer version. Missing content or keys produce typed refusals.

Compile cost is O(V+E) for graph checks plus schema/reference checks and bounded expansion validation; no model calls. Proposed profile limits (uncalibrated, named `workflow@1`, not universal constants): 128 declared nodes, 1,024 edges, 32 items per map, 32-member frontier, four concurrent workers, 1,000 activations, 1,000 supersteps, 1 MiB folded control state, 1 MiB per result, eight direct evidence refs per result (larger sets use a bounded manifest ref), 64 pending input requests. Combined nested ready sets must also fit the frontier cap; map cardinality is not permission to exceed it. A compile limit is separate from runtime budget; each must fire in fixtures and X4 must size them. Captured documents containing prompts/data are encrypted through R2 before persistence; the graph projection stores digests/references and structural IDs, not embedded prompt text.

### 3.6 Acceptance, tier and theses

| ID | Criterion | Layer | Tier / round |
|---|---|---|---|
| AC-W2-A1 | Canonical document schema and builder round-trip the same graph/plan digest; syntax, port, bound and region-invalid examples refuse before I/O. | engineered → fixture-verified | C1 / round 2 |
| AC-W2-A2 | A custom pure graph compiles and runs through injected seams with no kernel/server/provider implementation import; removing all optional seams preserves pure mode and refuses executable nodes. | fixture-verified | C1 / round 2 |
| AC-W2-A3 | All graph knobs have two-value effect tests, including fires tests for limits; an inline closure refuses identified export and an unknown schema refuses safely. | fixture-verified | C1 / round 2 |
| AC-W2-A4 | Publish schema, API report, semantic version/refusal rules, adoption examples and S0–S4 standalone kit using only public exports. | public | C1 / round 2 |

This facet supports T7 and T3 (same identified graph can be adopted and varied), supports T5 through versioned profile debt, and weakens T10 if broad expression/dynamic DSL support enters the early round; the chosen finite grammar bounds that scope. Live claims depend on the combined traces in §6, not compilation alone.

### 3.7 P9 recipe import decision and mapping

C1 mirrors useful concepts in the native document; C2 may expose `importRecipe(bytes, {sourceVersion, bindings}) → {document, issues, sourceDigest, mappings}` as an optional offline translator. It performs no installation, fetch, secret resolution, file-parameter read or execution. Unsupported semantics are hard issues; an explicit reviewed translation produces a new native identity, not a compatibility label.

| Recipe concept (P9 F22–F26) | Native translation / refusal |
|---|---|
| Typed parameters and exact template use | K7 parameter schema; validate supplied values without reading a file value automatically. File inputs require explicit artifact intake under authority. |
| Instructions/prompt and model settings | Agent child definition plus declared bindings; import cannot enable a provider or inject a credential. |
| Response JSON Schema / final-output tool | Result schema and W1 child contract, validated in child and at join; shape validation alone is not semantic acceptance. |
| Sub-recipes | Named child-definition references resolved from explicitly supplied local documents; cycles need declared finite loop/depth. Missing/dependent extensions refuse. |
| Retry shell checks / cleanup | K6 validator references executed as normal decided sandbox effects; no host shell at import. Whole-run reset does not silently translate into replay; failed iterations remain recorded and a new bounded repair activation gets a fresh carve. Cleanup needs its own declared effect/compensation contract. |
| Review check files | Input artifact + scoped child definition, finite map and typed findings array; deterministic attribution and all-results join. K6/E1 own validator/scorer semantics and accuracy evidence. |
| Extension installation, schedule creation, unknown settings | Refuse or emit an explicit unresolved mapping issue; never import them as an executable side effect. Scheduling stays R5 authority. |

No foreign graph importer is required for C1. A hosted/imported foreign runtime must retain its declared fidelity; it cannot claim Heniochos graph recovery from a translated label alone.

## 4. W2-B — deterministic execution on the run ledger

### 4.1 Responsibility, public seams and standalone adoption

The driver owns graph admission, frontier planning, activation records, ordered adoption and graph exits. It consumes the accepted ledger writer/reader/lease, effect gate, decision point, execution guard, Spawner, component executor and wait planner. It does not own storage, leases, retries of external effects, model calls, approval authority or timers. Pure control executes locally; a stochastic task is an explicitly bounded participant child, not a model call hidden inside the scheduler.

```ts
// Public contracts; signatures are proposed, not product implementation.
interface WorkflowParts {
  ledger: Ledger; reader: LedgerReader
  journalLimits: { maxAtomicEvents: number; maxAtomicMetadataBytes: number;
    maxCapturedBytesPerAppend: number } // declared public storage capability, not guessed
  effects?: (writer: RunWriter, lease: RunLease) => EffectGate
  guard?: ExecutionGuard; decide?: DecisionPoint; spawner?: Spawner
  components: PureWorkflowComponents; waits?: WaitPlanner
  resolveChild: ChildResolver; toolDispatch?: MediatedToolDispatcher
}
interface PureWorkflowComponents {
  evaluate(ref: ComponentRef, input: ArtifactRef, ctx: RecordedWorkflowContext):
    Promise<TypedValue | ComponentFault> // pure contract; isolation/CPU cap enforced by host
}
createWorkflow(plan: WorkflowPlan, parts: WorkflowParts): Participant
createWorkflowDriver(plan: WorkflowPlan, parts: WorkflowParts): WorkflowDriver
interface WorkflowDriver extends RunDriver {
  inspect(run: RunId, at?: Seq): Promise<WorkflowView | WorkflowRefusal>
  // inherited step(run, gate, {until, signal}) advances only under its injected current lease
}
interface WorkflowFold {
  binding: { graph: Digest; plan: Digest; schema: string; foldImpl: Digest }
  nextActivation: number; superstep: number; activeStep?: number
  frontier?: Frontier; pending: ActivationState[]; loops: LoopCursor[]
  joins: JoinCursor[]; waits: EventRef[]; children: ChildLink[]
  inputCursor: Seq; guard: BudgetView; terminal?: TerminalOutcome
}
interface ActivationState {
  ordinal: number; node: NodeId; regionPath: RegionOrdinal[]; iterationPath: number[]
  itemSlot?: number; inputRef: ArtifactRef; inputDigest: ContentDigest
  state: 'planned' | 'running' | 'waiting' | 'observed' | 'adopted' | 'skipped'
  effect?: EffectOrdinal; child?: RunId; result?: NodeResult; attemptEvidence: EventRef[]
}
type NodeResult =
  | { kind: 'ok'; value: ArtifactRef; schema: Digest; provenance: EventRef[] }
  | { kind: 'failed'; reason: WorkflowReason; cause: Cause; evidence: EventRef[] }
  | { kind: 'refused'; reason: string; evidence: EventRef[] }
  | { kind: 'cancelled'; evidence: EventRef[] }
  | { kind: 'unknown'; effects: EventRef[]; evidence: EventRef[] }
  | { kind: 'skipped'; cause: EventRef; reason: 'branch' | 'cancelled_before_dispatch' |
      'failed_before_dispatch' | 'admission_refused' }
```

A hand-rolled application opens its own run, injects its own authority/meter/child starter and calls `WorkflowDriver.step` at committed boundaries. It gains graph semantics without the kernel, model SDK or native scheduler. A graph with effects requires a durable gate and authority seam; a graph with participants requires a guarded Spawner. An adopter omitting enforcement may run pure control only or an explicitly reported foreign participant outside the governed composition; it cannot claim enforced workflow safety. `WorkflowRequirements` at compile/admission names each required seam, event schema and executor placement; missing seams refuse before dispatch.

### 4.2 Identity, ordering and one superstep

**Identity.** A graph run is a normal R2 run. The header group remains `ledger.run.created`, `compose.plan.bound`, optional inherited grant/child bindings, `workflows.graph.bound`, `ledger.run.started`. The graph binding adds no new participant class. It carries `graphDigest`, `graphSchema`, fold implementation identity and the effective graph limits. Every graph superstep opens one ordinary `ledger.step.opened` with a graph-control directive, then records `workflows.superstep.opened`. Node activations use run-local activation ordinals and the enclosing `scope.step`; they do not create a competing ledger position or overload model-call ordinals. Child runs have their own ordinary steps. This explicit fold extension is routed to X1/X3.

**Activation key.** The immutable logical key is `(runId, activationOrdinal)`; the planned payload fixes `(graphDigest, nodeId, regionPath, iterationPath, itemSlot, inputDigest)`. Attempts are separate evidence, never part of the key. The next ordinal is assigned from the committed fold. Map keys are captured content with scope-keyed digests, never raw user keys in event metadata. Node names are bounded structural IDs; labels, requests, source strings and error details use encrypted content slots.

**Frontier algorithm (default `barrier_ordered`).**

1. Fold committed state under the current run fence. Apply accepted inputs/cancel/deadline facts at this boundary in ledger order. Validate all referenced schemas and content availability. Compute the full finite ready set from this state; no child completion changes membership once the frontier opens.
2. Sort by canonical region path, iteration path, map slot, compiled node rank and activation ordinal. Allocate slots/ordinals, resolve inputs by reference, freeze branch membership and record the frontier manifest. Empty frontier is either explicit completion, durable wait, or `failed/_workflow_dead_end`; never an infinite poll.
3. Admit the frontier against remaining graph/K1 ceilings and the bounded journal/closure contract below. Persist planned activations and the graph step open before any external action. Reserve each slot's finite operation budget in stable order **before starting any member**, including every child carve and direct-effect allowance, and keep all other reservations unavailable to a faster member. A child reservation is later transferred into its W1 spawn exactly once; a direct-effect slot consumes its reservation through the existing guard/gate, not a child transfer. Insufficient budget/capacity is a typed admission result; C1 requires the complete frontier to be admissible. It records explicit skips for any already planned slots and releases unused reservations before closing the step; it never waits for work it did not dispatch.
4. Dispatch at most `maxConcurrent`, taking queued slots in that same order. Each external effect passes `DecisionPoint → EffectGate → mediated executor`; each participant passes the one Spawner. The parent has one writer/lease; parallel completions queue to that writer. Do not give each worker the parent's writer. Within a multi-wave frontier, cancellation and authority are rechecked before each wave's dispatch markers.
5. Record durable results as they arrive: effects settle in physical completion order, children finish in their own streams, and the parent appends their result references under its fence. These arrivals can be observed as facts, but no successor reads a node's value and no reducer mutates shared graph state yet. Uncommitted deltas are progress only. Repeated arrivals with the same identity and digest are no-ops; different terminal payload for an already recorded activation is a typed conflict and stops driving for diagnosis.
6. Once each member has one terminal node result or explicit skip, validate results and reduce in frozen slot order. Atomically commit node adoption, selected branch tags, loop decisions, join output references, guard progress and `workflows.superstep.closed` plus `ledger.step.closed`, within the pre-admitted event/byte limits below. The next frontier is computed only from this committed state. A partial commit is impossible; ambiguous append acknowledgement is resolved by R2 `commitId`, not a new append.
7. Reuse existing terminal kinds. Required result/validators must pass before `completed/submitted` or `completed/plan_complete`. Failures, refusals, cancellations, unknown effects and exhausted budgets remain typed and distinct. A graph-specific reason uses `_workflow_*` until X1 registers a shared vocabulary. Exactly one final lifecycle event follows settlement/cancellation accounting; a lost driver does not create a terminal outcome. A typed unknown effect receipt preserves business uncertainty but is not proof that live child/attempt compute has stopped: unresolved live compute keeps the run held under the existing R3/W1 stop and lifetime rules.

**Undispatched slots and fail-fast.** A frozen frontier may need several execution waves. On cancellation, failure policy, authority refusal or admission failure, the parent records a terminal `workflows.node.skipped` for **every planned but undispatched slot**, including all later waves, with the stopping fact, stable activation ID and one of the typed reasons above. No child or effect dispatch is fabricated. The fold marks the slot accounted-for immediately; final ordered adoption references that skip. Each unused pre-reservation is released once through the meter, with a durable receipt. A prepared effect intent without a dispatch marker uses R3's undispatched/abandoned disposition. A marker or child header already present instead follows R3/W1 reconciliation and keeps its carve held until final or unknown accounting; cancellation alone cannot release it. The barrier counts these explicit skips alongside terminal results and never awaits a notification from a child that was never created. A skip whose release acknowledgement is ambiguous retains a pending accounting ref; recovery reconciles that same release before reclaiming capacity or completing final accounting. Branch exclusion does not recursively materialize an unbounded syntactic subtree: only planned slots need individual records, and the unexpanded region gets its bounded branch decision.

**Pre-reservation seam (proposed X1/X3/T3 convergence).** Add optional `SpawnRequest.preReservation?: BudgetReservationRef` to the public W1 request and a meter operation to reserve the frontier's carves under the parent's current fence. The ref is bound to parent run, activation, intended definition/input digests, carve and spawn intent. W1 atomically/idempotently transfers that reservation to its pre-minted child ID instead of allocating a second carve; same-ID recovery returns the same receipt, different binding refuses. The meter remains the one budget authority. A partial reservation-acquisition failure releases the acquired unused reservations before closing admission, with ambiguous release receipts held/reconciled. No released capacity becomes available twice. This is an explicit addition, not a claim that accepted W1 already has it. A host lacking the transfer capability refuses plans requiring parallel frontiers; a caller may explicitly compile and identify a serial plan with `maxFrontier=maxConcurrent=1`. There is no silent serial fallback or unreserved parallel dispatch.

**Bounded journal and closure capacity.** The durable workflow binding requires the storage adapter's public atomic event, metadata-byte and captured-content limits; unknown limits refuse binding. The compiler/admitter bounds frontier cardinality and event multiplicities, structural ID/ref lengths, evidence lists and region transitions. Before dispatch, it checks worst-case serialized metadata for planning, every member's normal/failure/skip accounting and the atomic adoption/close group, against both adapter batch limits and the run's remaining event/byte budget. It reserves a minimum closure allowance for each pending member and the step/run endings; direct-effect accounting also covers its admitted finite R3 attempts, and child reservations include their own closure needs. Counters, observation diagnostics and normal work cannot consume that allowance. A graph/binding unable to supply such a finite worst-case bound is refused before dispatch. Oversized expansion or a group that cannot fit yields `_workflow_frontier_too_large` before that frontier starts; there is no assumption of unbounded atomic appends or automatic map paging that changes membership.

Captured inputs/results/manifests are separately stored as bounded encrypted artifacts, with only bounded refs/digests in the atomic group; evidence sets are capped or use a manifest ref. Exact serialized groups are checked before append. If a child/effect has **already produced** a result that exceeds the graph port, join or append-content limit, its original durable source result/receipt remains authoritative. The driver records `failed/_workflow_result_too_large` using bounded source EventRefs and no oversized inline value; it neither discards that source nor re-executes the producer. A reducer that produces an oversized aggregate likewise takes a typed failure using the existing member refs. If the success adoption group unexpectedly exceeds its pre-admitted bound, a bounded failure adoption group, already covered by reserved closure capacity, accounts for every slot and closes the frontier without dispatching successors. This is a conformance fault plus typed failure, not an endlessly retried oversize append. The adapter's genuine unavailability or ambiguous commit still requires R2 recovery; reserved capacity promises fit, not availability. Unbounded external result capture is already prohibited by the mediated producer's output cap; partial captures/usage and uncertainty remain its durable receipt rather than a fabricated full result.

The guarantee is **deterministic graph transitions given the recorded boundary inputs and result vector**. It is not deterministic scheduling by the operating system or equal live effects under arbitrary timing. Ordinary early-success/race joins are excluded from C1. A C2 explicit `first_recorded_valid` mode may select by the first eligible committed result event and record that winner before cancelling others; it promises replay of the recorded race, not completion-order invariance. Its selection mode is part of the graph digest and experiment factor.

### 4.3 Branches, loops, fan-out and acceptance

- A branch's selector consumes schema-validated typed data and emits one enumerated tag. The tag, input digest and selector digest are recorded before any selected node starts. Non-selected paths get `skipped` with that cause; a join uses the planned selected membership, not “every syntactic branch.” An invalid tag takes the typed error path.
- A loop is a structured region. `iteration=0` and each carry value are committed; the predicate is evaluated after the prior body results are adopted, and its outcome is committed. Re-entry increments the durable iteration/activation counts, so resume cannot reset a bound. The next repair iteration is new work with new child/effect identities and a carve from remaining budget. It never reissues prior effects merely to recalculate the loop predicate.
- A map first commits the bounded ordered member manifest. Its item slot is stable across execution waves, concurrency and resume. Partial dispatch resumes the missing slots, retaining existing child/effect identities. A map nested in a loop uses both ordinal paths. Item count, nesting depth, activation count, concurrency and result bytes all have independent finite caps.
- `join(all)` produces a typed vector including failures and unknowns. Default acceptance requires all required members `ok`, all required validators passed, and no unaccepted unknown-effect receipt. A graph may explicitly branch on `unknown` to human reconciliation or terminal failure; it may not reinterpret it as success. Optional members must have a declared failure/skip mapping visible in the output schema. Validator `not-scorable` is not failure-as-zero or pass; K6's declared block/retry/escalate policy applies.
- No implicit shared mutable graph object is accessible to nodes. Multiple contributions require an explicit deterministic reducer, with input order fixed even if the reducer is noncommutative. Workspace write overlap still obeys W1's default refusal; a graph barrier does not make concurrent writes safe.
- Control/predicate/adoption counts consume the graph activation/superstep limits and `steps` budget according to the recorded profile; child model/effect spend is inclusive parent usage through W1, never separately double-counted by map/join. Pure replay inspection costs no live model/effect spend; a new live recomputation or retry is budgeted under its own declared operation.

### 4.4 Data and event inventory

All rows are proposals for the kind registry. They are durable with at least replay/audit retention as specified; captured values live only in content slots encrypted from first write. The parent stream's `seq` orders its facts. Cross-run child causality is `causes: [EventRef]`, not a global timestamp order.

| Kind / existing family | Essential metadata or content refs | Commit rule / consumer |
|---|---|---|
| `workflows.graph.bound` | graph/schema/plan/fold digests, profile/limits, driver kind | header before started; replay, trace, eval |
| `workflows.superstep.opened` | superstep ordinal, ordered member activation IDs, manifest ref/digest, policy | with `ledger.step.opened` before dispatch; driver |
| `workflows.node.planned` | activation key, node/region/iteration/item slot, input ref/schema, intent binding | before any child/effect; recovery |
| `workflows.node.observed` | activation, typed result ref/schema, child-terminal or settle EventRefs, completeness | after durable source result; driver, viewer; not successor input yet |
| `workflows.node.adopted` / `.skipped` | activation, observed or stopping/branch reference, typed skip reason, result digest, canonical slot | skip before abandonment/release; adoption references it in barrier group; deterministic reducers, eval |
| `workflows.branch.selected` / `workflows.loop.advanced` / `workflows.map.expanded` | selector/predicate digest, typed tag/count/path; carry/member refs | before dependent work; fold and explanations |
| `workflows.superstep.closed` | ordered adoption digest, next control state digest, unresolved references | atomic with adoptions and step close; resume/verify |
| `workflows.input.requested` / `.answered` / `.expired` / `.cancelled` | request binding, schema/response ref, principal/control receipt, absolute deadline | §5.4; never authority approval events |
| Existing `effects.*`, `authority.*`, `budget.*`, `subagents.*` | original identities and bodies; graph activation association in workflow event | owning part semantics unchanged |
| Existing `scheduler.wait.*` / `scheduler.timer.*` | authoritative binding, deadline, reason | R5 wait projection; events optional where owner fact derives same wait |
| Existing `ledger.*`, R4 fork/replay facts | normal lifecycle, fence, terminal, fork source and seed | sole run identity and control receipt |

A per-activation association is event metadata, not an added writer or database. `P-workflow` is a rebuildable projection that carries the R2 per-run cursor, head/hash and lag. It may drop large result bodies but must retain typed unknown/erased/expired placeholders. Snapshots include only bounded active frontier/loop/join/wait/child state and references, with R4 format/fold identity/anchor validation. Completed history stays in the ledger, not an ever-growing in-memory result dictionary.

### 4.5 State transitions

```mermaid
stateDiagram-v2
  [*] --> Bound: header committed
  Bound --> Planning
  Planning --> Frontier: ordered manifest committed
  Frontier --> Executing: admitted slots dispatched
  Executing --> Waiting: durable child/input/timer condition
  Waiting --> Executing: authenticated or recorded ready fact
  Executing --> Collecting: individual durable results arrive
  Collecting --> Collecting: more results or explicit skips
  Collecting --> Adopting: every frozen slot accounted for
  Adopting --> Planning: atomic barrier commit
  Planning --> Completed: result and required validators passed
  Planning --> Failed: dead end or typed invalid control
  Frontier --> BudgetEnded: admission exhausted
  Executing --> Cancelling: cancellation or failure policy
  Cancelling --> Failed: all receipts reconciled
  Cancelling --> Cancelled: principal cancellation
  Executing --> Suspended: driver/store/fence loss
  Collecting --> Suspended: append or lease failure
  Adopting --> Suspended: barrier append failure
  Waiting --> Suspended: safe resource release
  Suspended --> Planning: R4 recovery and fold
  Completed --> [*]
  Failed --> [*]
  Cancelled --> [*]
  BudgetEnded --> [*]
```

`Suspended → Planning` first restores any open frontier; it does not replace it or assign new activation IDs. `Waiting` is a projection of pending conditions, not a new terminal outcome. A child/human wait can coexist with results already observed in the frontier.

### 4.6 Failure and recovery matrix

R4 takes over root-first, rechecks pinned plan/schema/custody, fences old compute and invokes R3 recovery before the graph driver. An elapsed attempt deadline is an inspection trigger, **not proof of stopped external work** (accepted R5 §3.5). If real stop/fencing or target evidence is missing, hold/probe/surface unknown; never infer absence from elapsed time. Effects retain their recorded class, key, args digest and attempt history.

| Durable boundary / failure | Recovery / visibility |
|---|---|
| Before graph/frontier planning commit | Recompute pure planning from the previous committed fold. No dispatch was allowed, so no child/effect exists for these slots. |
| Commit succeeded but reply lost | Retry append with the same `commitId` or read it; never allocate new activation or spawn IDs on timeout. |
| Planned node, no effect marker or child header | Use recorded intent/slot. Revalidate authority and remaining reservation; R3/W1 dispatch the existing identity, not a new node retry. |
| Spawn marker, child header uncertain | W1's read-your-writes existence probe for its pre-minted child ID; attach if present. Recovery creates the same missing child only under W1/R3 rules. |
| External effect applied, settle missing | R3 class recovery: permitted re-execution uses same key/precondition; irreversible doubt requires evidence or remains `unknown`. Node body is not rerun. |
| Child/effect finished, parent observation missing | Read source terminal/settle and append one observation under the parent fence, with causal reference and cursor dedupe. No child rerun or effect redispatch. |
| Some frontier results observed, others running/waiting | Retain all observed results and original members. Resume/re-attach only unfinished work; do not feed partial values to successors. |
| Stream emitted partial output and then failed/crashed | Deltas never satisfy a port or validator. Completed model facts are served; incomplete child model streams use K1/R4 retry/continue policy and retain usage/attempt history. Unknown provider-side effects remain unknown at their declared fidelity. |
| Journal write fails during an effect outcome, node observation or barrier | Stop driving (`ledger_unavailable`/`superseded`); publish no uncommitted authoritative result, start no successor. Gate settles may be in doubt on recovery. Sibling work is stopped or retained under its own bounded child leases, then re-attached; cancellation alone is not proof of undo. |
| Disposable projection snapshot fails | Keep committed journal authoritative; record operational diagnostic outside captured content and rebuild later. No weakened journal durability mode. |
| Child fails or parent cancels while siblings run | Record stopping fact; request bottom-up cancellation of dispatched children; skip every planned undispatched slot in later waves and release only its unused reservation once. Await typed terminal/unknown receipts solely for actually dispatched members, then adopt the accounted-for vector in slot order. Physical cancellation timing remains a recorded live input; no rollback claim. |
| Reducer/predicate throws or result violates schema | `failed/_workflow_component_fault` or `_workflow_result_invalid`; deterministic error path, no automatic effectful rerun. A pure recompute may verify the fault but cannot erase it. |
| Budget or atomic journal capacity insufficient before dispatch | Refuse the frontier before any member starts; account for any already planned slots with skips and unused-reservation release receipts. Preflight/reserve worst-case bounded closure capacity (§4.2); normal work cannot consume it. Existing dispatched carves stay held until reconciled. |
| Result/aggregate exceeds limit after producer settled | Preserve producer receipt/result by bounded refs; record `_workflow_result_too_large` or bounded adoption failure, account for all frozen slots and close using reserved capacity. No producer rerun, oversized inline copy or permanently open barrier. |
| Content erased, unavailable or expired | Typed refusal/placeholder; never re-call an agent to reconstruct a historical value. Active erasure follows S4's `scope_in_use` rule. |

Retries belong to the responsible layer: K1 for an incomplete model call, R3 for an in-doubt effect, W1 for recovering a spawn, R4 for driver crashes. A graph repair loop is a new explicit activation after a settled failure and does not reset any upstream count. Automatic compensation is R3's saga, decided separately, child-first and opt-in. A graph cannot roll the world back by discarding its state.

### 4.7 Changed graphs, replay and time travel

Pinned resume compares the bound full plan, graph/schema and fold identities. A changed plan returns `resume_code_mismatch`; unknown graph schema returns `schema_version_unsupported`; the source remains suspended/readable unless the caller explicitly chooses R4's close-on-refusal policy. Reordering nodes, changing a key function, altering output schema, bounds or adoption policy cannot silently rename already planned activations.

Replay-checked resume is the accepted R4 opt-in: verify the complete recorded prefix with no world/model calls, compare graph frontiers, activation keys, input/result digests, branches, joins and guard decisions, then record the report with resume. Prefix compatibility proves only the past; new admission also rechecks future reachable requirements, authority and finite bounds. A compatible report is not an authority upgrade.

An incompatible change uses **R4 re-plan fork**, not in-place migration of recorded events. The C1 path forks at an existing legal quiescent boundary: a graph superstep's `ledger.step.opened` as the **first event of its commit group**, with no in-flight effect/child, model request or pending approval in the prefix. Existing terminal/idle boundaries also work. Inner node observation/adoption events are not new legal R4 fork points. Nonquiescent graph forks refuse at C1; the more permissive R4 detached view remains available for inspection, but W2 does not execute a partially mapped active frontier.

A re-plan transformation maps only typed carry/input artifact references at the boundary to the new graph input schema, records old/new digests and the transformation identity, and validates them before starting the new continuation. It runs as an admitted pure component; no implicit data migration, granted authority, pending request or live child crosses. The new run gets fresh effects/child IDs and authority under R4; inherited outcomes stay history and their world changes stay real. Workspace binding is explicit (`as-is` acknowledgement versus copy/snapshot as supported), never a hidden reset. A workflow migration that cannot express a safe input mapping refuses, leaving the source intact.

### 4.8 Engine driver and scheduler mapping (answers R6 OQ8)

Use the **same R6 driver-mode union** with a workflow implementation of `RunDriver`. A slice can contain pure planning, an admitted wave and durable observations, or just reconciliation. It is not necessarily one graph node or one whole superstep. The fold retains the active frontier until its barrier closes.

Required public protocol clarification for X1/X3: `RunState` becomes a discriminated driver binding (`kernel | workflow | custom`) with a typed workflow fold; the runtime dispatches to the bound driver's registered implementation. Its pending-view provider exposes wait refs and earliest deadline from the accepted owner facts. `RunDriver.step` keeps its union, while `DurableRuntime.advance` constructs its existing `wait {head, until, signal}` by reading that view. `child`, `input`, `approval` and `any` already cover workflow waits; a timer uses `until`. No graph name, prompt, input/output `ArtifactRef` or exception text enters the engine payload.

Safe slice return conditions:

- `continue`: all writes are committed; pure continuation is available; no unfenced in-process effect is left behind. Slice deadline requests a yield, never fabricates a timeout/settle for work still running.
- `wait`: the wait is durable. A long child continues under its own recorded run/placement/lease, or suspended shared-process children are resumed root-first later. A direct tool may cross the slice only through an R3 accepted durable handle; otherwise the current step retains its lease until the tool settles/stops, or the binding refuses that tool's timeout against the engine's execution cap.
- `dispatch` (R6 effects mode, C3): only the committed permitted effect wave is returned. `dispatchWave` uses the same parent lease and gate; engine-native parallel workers may not each append to the parent run. A graph's activation IDs are looked up from the ledger, never smuggled as executable engine instructions.
- `terminal/refused/held`: existing meanings. Engine retries reenter recovery and the existing frontier; they do not start a graph from the beginning. Engine reset is not workflow time travel.

R5's waker and optional engine adapters share pending facts. Native waking skips an active engine binding; an adapter receives only `{runId, after}` hints after facts commit, with reconciliation for lost notifications. A child completion uses its terminal EventRef as cause and the durable operation mapping R5 specifies; duplicate wake never creates a fresh activation. Clean slice handoff must not count as a crash-loop failure (R6 OQ1, now R5/X3 convergence), but a wake is not progress by itself. Scheduled roots/goals retain R5 aggregate accounts; a workflow child's inclusive usage is not charged twice.

### 4.9 Roles, security, resources and acceptance

The driver produces graph facts; ledger/effects/Spawner own their existing facts; trace/eval/viewer/recovery consume the same stream. Graph admission checks finite bounds and requirements, then S3 decides every effect with current grants. Child authority is attenuated and revocation cascades; an approved graph or human response is not an approval of every effect. Sandboxing stays on/fail-closed under Q-41. Credentials stay at S4 brokers; graph state, errors, result vectors, request text and snapshots contain refs, never plaintext captured content. Explicit plaintext export is a separately authorized recorded action under Q-48.

Resource expectation: O(V+E) compile; O(frontier + active regions + waits + live children) bounded fold; each activation adds plan/observe/adopt records, each frontier adds open/close plus ordinary ledger step events. Nodes store payloads once through artifact refs; joins store a manifest, not duplicated child transcripts. Head-of-line latency is at most the slowest admitted member plus durable barrier cost, subject to its finite timeout/unknown policy; no numerical latency promise is measured here. Large histories use R4 snapshots and event caps, not pruning of active inputs. Proposed limits in §3.5 remain assumption debt.

| ID | Criterion | Layer | Tier / round |
|---|---|---|---|
| AC-W2-B1 | Frozen two/three-member frontiers in every completion permutation produce the same ordered adoption and next frontier for the same typed result vector; observed arrival order remains visible. | fixture-verified | C1 / round 2 |
| AC-W2-B2 | Crash at every row of §4.6 and every adoption commit boundary retains IDs/results; zero redispatch of settled effects, no visible uncommitted result, no duplicate child; irreversible doubt stays unknown. | fixture-verified | C1 / round 2 |
| AC-W2-B3 | Nested map/loop and failure/cancel before each wave account for every frozen slot; undispatched slots skip/release once and do not hang the barrier. Duplicate/reordered child notifications and reservation-transfer retries neither double-charge nor reopen an activation. | fixture-verified | C1 / round 2 |
| AC-W2-B4 | Changed plan refuses pinned resume; compatible prefix verify has no external calls; re-plan forks leave source bytes unchanged and new effects use fresh keys. | fixture-verified | C1 / round 2 |
| AC-W2-B5 | Kill a workflow driver with one real local sandbox effect settled and one child pending; recover under a new fence, retain receipts and finish through only public seams. | live-executed | C1 / round 2; not run here |
| AC-W2-B6 | An engine adapter advances the same fixture with multiple slices, waits, duplicate wakes and an engine retry; payload scanner finds only closed identifier schemas; no parent-writer overlap. | fixture-verified → live-executed | C2 / round 3; effects mode C3 later |
| AC-W2-B7 | Ship graph projection schemas, failure matrix and public replay/adoption conformance kit. | public | C1 / round 2 |
| AC-W2-B8 | Small adapter batch/event/byte limits refuse oversized frontiers before effects; post-dispatch oversized child/join outputs preserve original receipts and close through bounded failure records. Exhaust normal capacity and prove reserved closure remains; ambiguous closure/reservation acknowledgements recover by the same identity. | fixture-verified | C1 / round 2 |

This facet supports T1/T2/T3/T6/T7 by contract, supports T9 as a TS design without a new VM but with runtime evidence outstanding, and weakens T10 if engine adapters or race joins are pulled into the first workflow round. It adds no C0 workflow runtime: C0's in-run verification/state strategy boundaries remain K1's; graph execution is C1.

## 5. W2-C — participant invocation, human steps and public control

### 5.1 Responsibility, interfaces and standalone use

This facet binds graphs to the public participant/child lifecycle and provides typed human-input control. It does not create a second agent kernel, child runtime, approval service or message bus. The workflow run is itself a native `Participant`; its leaf agent can be the native kernel, an admitted hosted participant or a team's own participant. W1's generic Spawner handles both directions and any nested workflow.

```ts
// Library seam: authenticated control is injected; callers never receive a writer/lease.
interface WorkflowControl {
  inputs(run: RunId): AsyncIterable<InputRequestView>
  answer(i: { runId: RunId; request: EventRef; bindingDigest: Digest;
    response: ContentInput; operationId: OperationId }): Promise<ControlOutcome<InputReceipt>>
}
interface InputSpec {
  prompt: ArtifactRef | Templatable; purpose: 'data' | 'choice' | 'clarification'
  response: SchemaRef; deadlineMs: number; route: PrincipalRouteRef
  onExpiry: 'fail' | 'branch'; maxAnswers: 1
}
interface InputRequestView {
  request: EventRef; activation: number; schema: Digest; bindingDigest: Digest
  prompt: ArtifactRef; deadline: Instant; status: 'pending' | 'answered' | 'expired' | 'cancelled'
}
// Proposed additions to the SAME public Engine method registry; generated in-process/wire forms.
workflows.inputs.list({runId, cursor?}): InputRequestPage | EngineRefusal
workflows.inputs.answer({runId, request, bindingDigest, responseRef, operationId}): ControlOutcome<InputReceipt>
// Existing public methods used: definitions.validate/put/get; runs.start/get/events/subscribe;
// runs.cancel/send/resume/fork (recovery methods/tier per accepted U2 proposals);
// approvals.list/answer for AUTHORITY asks; content.read for authorized content.
```

A team using its own UI adopts `WorkflowControl` and public schemas without reference-agent or server implementations. In-process library callers provide an authenticated principal/control dispatcher; remote clients go through the engine's registered method/operation mechanism. `ControlOutcome` preserves accepted/refused/unknown and idempotent retry. A receipt unknown to the caller is reconciled by the same operation ID; it is not permission to submit a new response. Input-control wire methods are C1 with the server's ordinary method registry; fork wire support remains C2 as U2/R4 specify. These are public schema proposals for X1/X3/S7, not claims of already implemented methods.

An unavailable method/driver kind returns a typed unsupported-feature result; neither CLI nor viewer reaches into the Spawner or ledger writer as a fallback. Read-only inspection never acquires a driver. Authority `approvals.answer` remains distinct from `workflows.inputs.answer`, and a generic `runs.send` message never silently resolves either kind of request.

### 5.2 Concrete workflow → agent trace

**Task:** a document-review workflow runs two bounded agents (“accuracy” and “clarity”), joins their typed findings, asks a human for a revision choice, then runs a decided validator before completion. All input text is captured content. W, A and C are readable aliases for freshly minted RunIds, not the actual ID format. Labels below stand for committed EventRefs resolved from append receipts.

**Public call map.** Client calls `definitions.validate/put` with the native workflow and child definitions, then `runs.start({definition: workflowDigest, operationId})`. The registered workflow participant driver calls public `Spawner.spawn` for the two `participant` nodes. `ChildStarter` calls public `Participant.start` on each resolved kernel participant. The driver obtains each `ChildHandle.result`, validates it and adopts in slot order. Client observes `runs.subscribe`, reads previews through `content.read`, answers `workflows.inputs.answer`, and answers any validator-effect ask through `approvals.answer`. No client-only hook supplies authority or edits graph state.

| Group / stream | Concrete durable facts and relationships |
|---|---|
| W:G1 | Atomic root header: `ledger.run.created`, `compose.plan.bound{workflow plan}`, required authority binding, `workflows.graph.bound{graph, workflow@1 limits}`, `ledger.run.started`. No `kernel.strategy.bound` for W. |
| W:G2 | `ledger.step.opened{s1, graph-control}`, `workflows.superstep.opened{members:[a1 accuracy, a2 clarity]}`, two `node.planned` facts with input/result schemas and finite carves. Ordering fixed as accuracy then clarity. |
| W:G2b | Stable-slot frontier pre-reservations for accuracy and clarity commit under the parent meter before either starts; each binds its activation, input/definition and carve. Failure here closes planned slots as skips and releases acquired unused reservations. |
| W:G3 | For accuracy spawn effect W/e1: `effects.effect.intended{tool:heniochos.subagents.spawn, definition:accuracy, activation:a1}` + `authority.decision.recorded{permit}`. Same for clarity W/e2; no child starts before permits and markers. |
| W:G4 | W1 atomic pre-start group for A: derived grants `w.grantA`, single transfer of its pre-reservation into child reservation `w.carveA`, `subagents.child.spawned` labelled `w.spawnA`, `effects.effect.dispatched{e1, attempt:1, childRunId:A}`. Analogous group for C; all reservations respect the frontier plan. |
| A:G1 / C:G1 | Ordinary child headers: `parent:W`, `root:W`, `depth:1`, `causes:[w.spawnA]` or `[w.spawnC]`, own `compose.plan.bound`, grants bound to `w.grantA/C`, `subagents.child.bound{carve}`, `kernel.strategy.bound`, started. W/e1 or W/e2 then records `effects.effect.accepted{handle:A/C}`. |
| C:Gend first | C records its model completion, usage, required typed findings result and terminal outcome at `c.done`. Parent imports `subagents.child.finished{C, causes:[c.done]}`, inclusive usage through its committed cursor, then `workflows.node.observed{a2, resultRef}`. It does **not** run the join. |
| A:Gend second | A analogously records `a.done`; parent records finished/usage and `node.observed{a1}`. A failure would remain a typed failed result; a success-looking summary cannot replace the terminal outcome/schema. |
| W:Gbarrier | In canonical order a1 then a2: W1 joins and spawn-effect settles, remaining reservations released after final accounting, `workflows.node.adopted`, deterministic findings manifest, `workflows.superstep.closed`, `ledger.step.closed{s1}`. Source-terminal causal refs remain available for traces/evals. |
| W:Ghuman | Next graph step commits `workflows.input.requested{activation:a3, responseSchema:RevisionChoice, bindingDigest, deadline, promptRef}`; R5 derives an input wait. Driver may release resources at the safe boundary. No agent is asked to poll the human. |
| W:Ganswer | Eligible principal answers the exact request through public control; atomic `ledger.input.received`/`workflows.input.answered` plus receipt. The input node observes that recorded response; adoption advances to the bounded revision/validator region. No prior node restarts. |
| W:Gverify/end | Validator tool uses its ordinary authority/effect pipeline; passed required verdict plus validated output permit completion. Before terminal, outstanding children/effects/usage are reconciled. `ledger.run.completed{reason:submitted, verification:passed, resultRef}` ends W. |

The parent's result vector is identical if C and A finish in the opposite order, given the same results and boundary inputs. The arrival portion of its ledger differs honestly. Each child retains its own model/tool events for scoring. A restart after C's result but before A's completion reattaches A and serves C's stored result; it neither spawns C again nor recomputes C's model calls.

### 5.3 Concrete agent → workflow trace

**Task:** a coding agent requests a declared “check-change” workflow that runs a deterministic sandbox validator, a bounded review agent, then a typed result join. The top-level agent P has a finite remaining budget B; its child workflow W receives B₁ ≤ B; the nested reviewer R receives B₂ ≤ B₁'s remainder. The task names are definition handles, never free-form import paths.

**Public call map.** `runs.start` starts P's kernel participant. Its public K3 tool definition exposes the declared workflow through the existing W1 canonical `heniochos.subagents.spawn` entry (a surface alias may be `run_workflow`). K3 validates the fixed definition enum and input schema; the tool calls `Spawner.spawn({definition:check-changeDigest, mode:fresh, delivery:await, carve:B₁}, {effect:existingTicket})`. Reusing that ticket is W1's existing tool/directive convergence; there is exactly one spawn effect, not a wrapper effect plus an unseen second spawn. The resolved `ChildStarter` calls `Participant.start` on `createWorkflow(...)`. W uses the same public Spawner for R, and returns a standard `ChildResult` to P.

| Group / stream | Concrete durable facts and recovery meaning |
|---|---|
| P:Gmodel | Ordinary model-call completion proposes `run_workflow(check-change, typed inputs)`; request/result/usage are recorded. Tool presentation maps to the canonical spawn ID in the plan. The model does not select arbitrary graph code, grants, carve expansion or placement. |
| P:Gspawn | `effects.effect.intended{P/e7, tool:heniochos.subagents.spawn, argsDigest}`, decision, derived grant and carve reservation, `subagents.child.spawned{child:W}` labelled `p.spawnW`, dispatch marker with pre-minted W. Any ask uses the exact authoritative input digest. |
| W:G1 | Header: `parent:P`, `root:P`, `depth:1`, `causes:[p.spawnW]`; own workflow plan/envelope; grant derivation from P; `subagents.child.bound{B₁}`, graph binding and started. P/e7 accepts the durable W handle. |
| W:Gcheck | Graph step/activation opened; validator effect W/e1 follows `DecisionPoint → EffectGate → sandbox`, with a separate at-most-once dispatch marker if its class requires one. Its output is recorded and validated, then adopted; no hidden shell call occurs in the graph selector. |
| W:Greview | W/e2 spawns R through ordinary W1 records, grant derivation and carve B₂. R header has `parent:W`, `root:P`, `depth:2`, own agent plan and kernel strategy. R's outcomes/results stay in R's run. |
| W:Gjoin/end | W records R's terminal causal ref and inclusive usage once, adopts it with the validator result, requires declared verification, closes the step, then records its terminal outcome and result schema. Unresolved external effects remain in the result receipt; default acceptance fails/asks rather than treating them as a pass. |
| P:Gresult | The existing W1 spawn completion records `subagents.child.finished/joined{W}`, final accounting/release and P/e7 settle; K3 renders the bounded typed `ChildResult` to P as untrusted tool output. Its schema is checked again at join. P's strategy then decides its next directive; W's failure does not automatically masquerade as P success. |

If P crashes after W completes but before tool-result delivery, R4 resumes P first, R3 recovers P/e7 by W's durable handle, and W1 delivers the recorded result once. W and R do not run again. Recursive agent↔workflow calls consume the same finite W1 depth/spawn carves; changing participant kind cannot evade them. Background delivery remains a child with W1 lifetime/attendance rules; a workflow cannot outlive its parent by calling itself “independent.” A root workflow started by an authorized principal/schedule is separate root work; long-lived ownership belongs to R5/W3, not a detached child.

### 5.4 Human input versus effect approval

An **input node** asks for typed domain data or a choice. An **approval wait** is the existing S3/R3 pending effect, with a permit/deny decision. Neither is an arbitrary resumable callback. Both keep original authoritative request content encrypted and reference it by digest.

Input binding is `Digest(JCS({runId, graphDigest, activation, responseSchema, requestContentDigest, deadline, principalRoute}))`. `requestContentDigest` is already scope-keyed; plaintext request/response text never enters this digest envelope or structural logs. The answer names the request EventRef, digest and operation ID. A permission-checked answer is validated against the exact schema, then committed under the current control/writer path before the input node may adopt it. The first valid committed answer wins. Duplicates with the same operation ID return the original receipt; wrong binding, changed schema, unauthorized principal, competing later answer, cancellation and stale request return typed refusals. A malformed value does not consume the one valid-answer slot; abuse is bounded by the control service's input caps.

Answer versus deadline is serialized against the pending request. At or after the authoritative deadline, a new positive answer loses to expiry; sender timestamps cannot backdate it. A previously committed answer remains a recorded fact. The expiry node takes its declared typed path. No safe default implies consent. No fork inherits a pending answer channel or a prior approval as fresh authority. Missing routes/custody on resume follow accepted R5/S3 invalidation/refusal semantics; a scheduler or notification recipient cannot silently act as the human.

Effect approval keeps S3's `approvalId + bindingDigest(effect ordinal, argsDigest, requirementDigest)`, offered class/scope and fresh pre-dispatch revalidation. It is answered only through `approvals.answer`. `workflows.inputs.answer` never mints a grant, and an approved plan/revision choice cannot override revocation or expiry. A workflow UI may show the two kinds together with explicit labels, but it must preserve the different public methods and eligible principals.

R5 registers/derives waits from these facts, owns wake liveness and absolute expiry. W2 owns the continuation: a recorded request resolves to one activation response port. The ordinary K1 timeout profile remains ordinary. Days-long human steps require a separately bound reviewed long-wait profile, with all K1 graph-step/no-progress/run clocks explicit as in accepted R5 §4.3; suspension does not reset spent tokens or iteration counts. Timer nodes commit their original due instant once and later consume a recorded elapsed fact; no wall-clock read is hidden in a branch predicate. If every process is off, the status is overdue until the next eligible driver processes it, not fictionally expired by a past running process.

### 5.5 Lifecycle, security, resources and consumers

```mermaid
stateDiagram-v2
  [*] --> Requested: request and binding committed
  Requested --> Answered: eligible valid answer commits before deadline
  Requested --> Expired: deadline wins
  Requested --> Cancelled: run or parent cancelled
  Answered --> Adopted: response port validated and barrier commits
  Expired --> Adopted: typed expiry branch
  Answered --> Answered: same operation receipt replay
  Requested --> Requested: invalid or unauthorized answer refused
  Cancelled --> [*]
  Adopted --> [*]
```

Invocation producers are graph nodes, agent tool calls and principal root starts; consumers are generic participants, W1 lineage/usage projections, trace/eval and the public client. Human-input producers are eligible principals; the continuation consumes only committed schema-valid data. Child output stays untrusted; no implicit state, prompt, workspace or authority merge occurs. Secrets do not enter graph inputs or child context; explicit content selection and S4 grants control access.

Failure behavior is the shared §4.6 matrix plus W1's spawn probe and S3's approval revalidation. A parked parent is not automatically unparked by a child result; terminal parents accept no late appends. Notification loss affects latency only because source facts and stable operation identities persist. Follow-up input cannot fabricate a completed child or resolve an unrelated request.

Resources are bounded by W1 carve/concurrency/depth limits plus the graph limits. Input waits retain only references and pending-state metadata and require no model, open Promise, sandbox process or retained credential bytes. Each request adds one request and one winning resolution event plus input/receipt and eventual adoption; rejected-control auditing is bounded by its service policy. Long waits consume clocks according to the explicitly recorded R5/K1 policy, not an undocumented “free waiting” rule. No paid inference was run for these examples.

| ID | Criterion | Layer | Tier / round |
|---|---|---|---|
| AC-W2-C1 | Workflow→agent and agent→workflow examples use only exported participant, Spawner, effects and engine methods; lineage and nested carve are mechanically checkable from both streams. | engineered → fixture-verified | C1 / round 2 |
| AC-W2-C2 | Every trace crash point before/after spawn header, child terminal and join preserves one child/one result; nested usage is charged once; denial/refusal/cancel/unknown are distinct. | fixture-verified | C1 / round 2 |
| AC-W2-C3 | Human input and effect approval survive restart; wrong digest, wrong principal, duplicate/competing/late responses, changed graph and missing route cannot bypass binding or replay earlier effects. | fixture-verified | C1 / round 2 |
| AC-W2-C4 | Both directions run with a real model and local fail-closed sandbox, including one durable human wait/restart, finite carve exhaustion and recorded result validation, using public client methods. | live-executed | C1 / round 2; not run here |
| AC-W2-C5 | Publish both examples, input/approval distinction, supported control schemas and unknown-receipt recovery; clients with a missing feature refuse without private hooks. | public | C1 / round 2 |

This facet supports T1/T2/T4/T6/T7 structurally, weakens T4 if callers confuse a governed hosted boundary with deterministic child internals, and leaves the T8 integration claim contingent on the live examples. No assertion of live four-leg validation is made.

## 6. Acceptance ladder and cross-cutting coverage

This is an **engineered proposal only**. No W2 implementation, fixtures, model calls or engine adapter execution occurred. The current evidence is static inspected ADK code, read accepted contracts and explicit derivations. The future tests above are obligations, not measured results.

The fixture corpus must cover: all six result kinds; all five R3 effect classes at every node/barrier crash window; nested 2×2 map/loop identity; every permutation of a three-member completion vector; branch skip, duplicate key and corrupt result; parent/child fence loss; irreversible result loss; cooperative cancellation with no stop proof; budget admission and closure capacity; content erasure; wrong schema/fold/graph identity; no route for a pending approval; same-ID ambiguous answer receipt; and graph driver engine slices. Fakes can establish ordering and fault boundaries, but the live layer must exercise a real store, process kill, sandbox, human route and model participant in both invocation directions.

S0–S4 standalone coverage follows K7: public types/schema, bare host fixture, own lifecycle/teardown, public example/docs and replacement seams. The package import graph must exclude kernel/server/vendor runtimes. Documentation is generated from schema versions and checked against actual event kinds. A workflow graph knob or label with no runtime effect fails conformance, and observations with unknown usage remain unknown.

| Thesis | W2 verdict | Reason and limit |
|---|---|---|
| T1 one logical ledger | supports | Graph, child and effect facts share per-run identity and causal refs; projections are derived. |
| T2 enforced safety | supports | Same authority/effect/sandbox gates; a graph cannot grant authority or infer stop. Enforcement remains to be exercised live. |
| T3 harness factor | supports | Identified graph, ordering policy, bounds and child bindings are recorded factors; output timing is not hidden. |
| T4 hosted participants | supports / weakens equivalence | Hosted children fit the seam; their internal replay fidelity remains declared, not upgraded by wrapping. |
| T5 profiles/debt | supports | Graph/default/long-wait limits are named, recorded and explicitly uncalibrated. |
| T6 verification runtime | supports | Required typed validators gate completion; schema validity does not equal truth. K6 semantics remain open. |
| T7 parts library | supports | Compile-only and injected-driver adoption; no kernel dependency. |
| T8 integration | supports conditionally | Two public traces are concrete; live interoperability remains OBS-W2-002. |
| T9 TS viability | supports as design | No additional workflow VM is required; performance/isolation evidence remains pending. |
| T10 small live core | weakens if broadened | Graph complexity is substantial; C1 finite grammar and later importer/engine/race scope keep C0 unchanged. |

## 7. Routed findings and question resolutions

Superseding findings preserve their original claim text and other landings. “Accept” below is proposed for coordinator acceptance, not self-acceptance of W2. Open obligations stay open unless their specified evidence was actually obtained.

| Routed row / question | Disposition and resolution anchor | Other responsibilities retained |
|---|---|---|
| FND-P1r1-003 | Proposed accept: §4.7 uses fresh R4 re-plan/time-travel identity and immutable source history; no snapshot overwrite. | R1 is accepted; its §5/REQ-RUN-104/105 establishes versioned immutable events; accepted R2 §3.5 and R4 §4 make the fresh-fork contract concrete. Original landing retained. |
| FND-P9-005 | Remains open: §§3.3/3.7 and §4.3 settle W2's typed parameters, result schema, bounded verification/check fan-out and no whole-node effect replay. | K7 accepted schema ownership retained; K6 is unaccepted and still owns verification fabric; E1's existing role retained. Do not claim the shared row closed by W2 alone. |
| FND-P10-001 | Proposed accept: §§3–4 define typed static graphs and bounded dynamic map/loop expansion with ledger boundaries. | W2-only landing; imperative SDK authoring compiles data, not an ambient nondeterministic runner. |
| FND-P10-002 | Remains open: §5.4 supplies explicit id/digest-bound input continuations and uses accepted R3/S3 approval state; no re-execution to reach a wait. | S7 remains unaccepted and owns approval presentation/route policy; R3 accepted effect boundary retained. |
| FND-P10-010 | Proposed accept: §4.6 stops on authoritative journal failure but tolerates lost disposable snapshots; §4.7 provides pinned refusal, replay-checked compatibility and explicit fresh-run migration. | R1 accepted durable intent/immutable event requirements retained, concretized by accepted R2/R4; no degraded durability claim. |
| OBS-P10-002 | Proposed **satisfied** as its required at-start code read: F1 gives exact pinned findings. Static rehydration exists; complete chronological parallel replay barrier does not at this pin. | Session-store crash consistency/full dynamic execution remain unverified; OBS-W2-001 carries required Heniochos validation rather than treating the code read as a live test. |
| W1 OQ11 | Yes: every participant node and nested workflow invokes the same Spawner (§5.2–§5.3); pure control nodes do not need a child. | X1/X3 own the generic workflow definition resolver/schema addition; no work assigned back to accepted W1. |
| R6 OQ8 | Same driver-mode union, with typed workflow fold/binding and safe slice/wait semantics (§4.8). | X1/X3 reconcile the explicit public protocol additions and adapter capability conformance; no content in engine payloads. |
| P9 OQ2 | Native schema concepts at C1; optional strict inert translation at C2 (§3.7), no runtime recipe compatibility promise. | K6 owns verification semantics; X4 sizes later importer; no backward assignment to P9. |
| A4 OQ4 (goose deterministic loop lesson) | K1's accepted reducer/envelope and P9 F26 check fan-out inform F2/§4.3; deterministic scheduling/adoption is derived explicitly here. | No new goose state-machine audit is claimed; old question is resolved for W2 design, not by uninspected code attribution. |
| R5 wait/goal/account integration | §§4.8/5.4 preserve absolute wait identity, accepted stop-proof limits, no autonomous unpark and aggregate-account inclusive usage. | R5 accepted; X1/X3/T3 retain its vocabulary/account/clock convergence, including target-acceptance inbox TTL from coordinator FND-R5-007. |

## Question coverage

| # | Unit question or required item (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Which typed workflow model fits, including suspend/resume, branches/loops and human steps, informed by LangGraph, Mastra, ADK, MAF and Flows? | F1–F3, §2.1, §§3–5; inherited audit provenance explicit | answered — bounded typed regions, fixed frontiers, explicit continuations and immutable recovery |
| 2 | One ledger/effect model and deterministic outer control with stochastic innermost work? | F2–F4, §§4.1–4.9, §§5.2–5.3 | answered — normal runs/steps, fixed activation order, decided effects and bounded participant children |
| 3 | Declarative versus code-first with K7? | F5, §§3.1–3.7 | answered — canonical inert document; builder compiles it; identified pure components and explicit unidentified-mode limits |
| 4 | Deliver design note and kernel-loop interaction | §§1, 3–6 | answered — three facets of one workflows part; kernel optional; existing participant and driver boundaries |
| 5 | Acceptance: workflow invokes agent and agent invokes workflow with clean ledger representation | §§5.2–5.3, AC-W2-C1–C5 | answered at design layer — concrete public calls and causal traces; fixture/live execution explicitly deferred |
| 6 | At-start OBS-P10-002 code read | F1; WIP read window; proposed superseding obligation | answered — rehydration present; chronological parallel barrier incomplete at PIN-037; no session-store or live claim |
| 7 | Every node/superstep/fan-out identity, concurrent adoption, partial output, write failure and resume | §§4.2–4.7; AC-W2-B1–B8 | answered — frozen slot manifest, ordered atomic adoption, bounded closure and preserved uncertain receipts |
| 8 | Graph-version changes, no replay of performed external effects and safe migration | F3, §§4.6–4.7 | answered — class recovery, pinned/refused or verified prefix, fresh quiescent R4 fork |
| 9 | Engine-driver reuse and accepted wait/account boundaries | F6, §§4.8/5.4; R6 OQ8 and R5 row in §7 | answered — same result union, explicit binding/fold/pending extensions, safe return conditions and no content payload |
| 10 | Public standalone interfaces, lifecycle, authority, resources, tier, build round and layered acceptance for every facet | §§3.1–3.6, §§4.1–4.9, §§5.1–5.5, §6 | answered — engineered proposal; later conformance/live/public obligations named |
| 11 | Every routed finding and accepted-note question, including W1 OQ11 and P9 OQ2 | §7 and proposed CSV blocks | answered — three accepts proposed, two shared rows remain open, code-read obligation satisfied |
| 12 | OL-010 / OL-055 / OL-111 and theses | F2–F7, §§4–6 | answered — child orchestration, public adoption, inert knobs, delivery/acceptance and explicit deterministic derivation; no private precedent cited |
| 13 | Fail-fast for later waves and bounded atomic adoption including post-dispatch oversize | §4.2/4.6, AC-W2-B3/B8, REQ-ORC-235–237 | answered — skips/releases for undispatched slots, preflight/reserved closure, source-preserving failure closure |

## What I did not examine

- **No W2 implementation or fixture/live execution.** This is a pre-spec design unit; no products, paid calls, installs, model/runtime downloads or Docker were used. Ordering/crash/reservation/closure evidence is an observation obligation, OBS-W2-001 to L7; real public integration is OBS-W2-002 to X4. Future paid execution requires separate authorization.
- **ADK session-store durability, full dynamic scheduler and newer revisions.** The at-start read is limited to the exact F1 files/lines at PIN-037; it establishes partial rehydration and absent chronological barrier, not crash durability or present-day releases. Disposition: broader third-party reassessment is out of scope here and a discovery lead for X5; W2's own stronger design remains subject to OBS-W2-001, without relying on unverified ADK completeness. Other code-audit vertical slices (context, permissions/sandbox, tooling, telemetry and remote protocols) are n/a for this focused obligation.
- **Fresh re-audit of the other comparator runtimes.** Their relevant accepted audit anchors were read and labeled inherited evidence. No new claim about their latest shipped behavior is made. Disposition: out of scope; substantive updates belong to the later X5 refresh, while no W2 contract depends on a claimed fresh version.
- **General foreign workflow compatibility, dynamic executable DSLs, arbitrary race/quorum joins and visual authoring.** Disposition: excluded from C1. The optional strict recipe translator and recorded-race mode are later X4 sizing choices; an arbitrary workflow VM or importer is not implicitly authorized by this design.
- **Measured limits, throughput and fairness under mixed workloads.** Proposed limits are uncalibrated profile debt; no timing claims or fabricated zero inference cost. Disposition: X4 sizes limits and build gates; T3 converges reservation/closure accounting, with OBS-W2-001 testing the safety contract.
- **Implementation of public registry/schema convergence, server authentication and UI routes.** Disposition: explicit X1/X3/S7 open questions below. This note specifies public boundaries and refusal cases without private-client escape hatches; accepted upstream notes are not assigned new work.
- **K6's detailed verifier engine and scorer semantics.** Disposition: K6 retains its unaccepted ownership and FND-P9-005 stays open. W2 only schedules bounded declared verification and consumes typed verdicts; schema validity alone is not correctness.

## Open questions

1. **X1/X3: public workflow integration.** Converge the definition/resolver union, workflow driver binding/fold, event/reason schemas, projection/pending provider and public input-control methods in §§3–5; preserve R6's existing identifiers-only union and U2's public method registry. FND-W2-001 records the gap rather than assigning it back to accepted upstream owners.
2. **X1/X3/T3: reservation and closure contract.** Ratify the optional public pre-reservation transfer, declared journal limits and protected closure allowance in §4.2; define the exact compact schemas so worst-case bounds are calculable and AC-W2-B3/B8 can falsify them. No parallel binding may claim this guarantee without the capability. FND-W2-002.
3. **S7 with X1/X3: typed input and authority presentation.** Implement the eligible principal/route and answer-receipt presentation for §5.4, preserving expiry at authoritative acceptance and the input/approval distinction. The existing shared FND-P10-002 remains open; no new operator decision is requested.
4. **K6 and X4: verification/import scope.** K6 settles required validator and `not-scorable` policies; X4 sizes the optional C2 recipe translator and records its unsupported mappings. Native schema concepts are already decided here; import compatibility is not a prerequisite for C1. FND-P9-005 remains open.
5. **L7 and X4: acceptance and profile calibration.** L7 owns the fault/permutation/conformance corpus and X4 the live public examples, calibrated limits and C1 round-2/C2 round-3 placement. OBS-W2-001/002 must remain open until their actual readouts. No §Q ruling or paid leg is proposed now.

## Spec requirements emitted

All entries are proposed until synthesis; the layer is the required acceptance layer, not a claim of achieved implementation evidence.

- REQ-ORC-200 — A workflow MUST be an optional native participant with a deterministic graph driver using the normal run ledger, effect gate, authority, guard and child-run contracts. · engineered · C1 · F3/F4
- REQ-ORC-201 — Declarative and code-first workflow authoring MUST compile to the same canonical inert K7 document and identified graph plan, with explicit refusal of unrepresentable export. · fixture-verified · C1 · F5
- REQ-ORC-202 — Graph compilation MUST reject unresolved IDs/ports, incompatible schemas, unknown kinds and undeclared cycles before runtime effects, using a declared conservative schema relation and runtime revalidation. · fixture-verified · C1 · F5
- REQ-ORC-203 — Graph identity MUST bind execution-relevant topology, schemas, component identities, child references, bounds, acceptance and ordering policies. · fixture-verified · C1 · F3/F5
- REQ-ORC-204 — Branches MUST record a closed selected tag and bounded skip facts before dependent work, and joins MUST use selected membership rather than every syntactic path. · fixture-verified · C1 · F2/F5
- REQ-ORC-205 — Loops MUST use structured regions, committed carry and iteration identities, finite bounds and a typed exhausted path that resume cannot reset. · fixture-verified · C1 · F2/F5
- REQ-ORC-206 — Maps MUST freeze a finite ordered member manifest with unique scoped key digests and stable item slots before dispatch, refusing expansion beyond any effective bound. · fixture-verified · C1 · F2/F5
- REQ-ORC-207 — Identified control components MUST have admitted identities, typed inputs/results and bounded pure execution with no ambient clock, randomness, I/O or model calls; untrusted code requires its admitted isolated placement. · fixture-verified · C1 · F2/F5
- REQ-ORC-208 — Every graph MUST record finite profile and run ceilings with tested readers, and overlays MUST resolve before start without widening effective authority or limits. · fixture-verified · C1 · F5
- REQ-ORC-209 — Compile-only and injected-driver adoption MUST work through public exports without importing kernel, server or vendor-runtime implementations, refusing a missing required capability. · public · C1 · F4/F5
- REQ-ORC-210 — Every graph superstep MUST use a normal ledger step and every planned node a stable run-local activation identity whose attempts and child/effect identities remain distinct. · fixture-verified · C1 · F1/F2/F3
- REQ-ORC-211 — Default execution MUST persist a frozen canonically ordered frontier before dispatch and prevent result arrival timing from changing its membership or logical adoption order. · fixture-verified · C1 · F1/F2
- REQ-ORC-212 — Each parent run MUST keep one fenced writer and serialize parallel child/effect observations through it, never granting frontier workers competing parent writers. · fixture-verified · C1 · F2/F3
- REQ-ORC-213 — Successors MUST consume only schema-valid adopted results after an atomic bounded barrier group, while partial streams remain nonauthoritative progress and completed sources are served by reference. · fixture-verified · C1 · F1/F2/F3
- REQ-ORC-214 — Journal failure or ambiguous commit MUST stop new driving and recover via the same commit/activation identities without exposing uncommitted outcomes; disposable snapshot failure MUST NOT weaken journal semantics. · fixture-verified · C1 · F3
- REQ-ORC-215 — Graph recovery MUST reconcile effects by their recorded R3 class and children by their pre-minted W1 identity before continuing, never replaying an effectful node body merely to recompute graph state. · fixture-verified · C1 · F1/F3
- REQ-ORC-216 — An elapsed timeout or cooperative cancellation MUST NOT prove external work stopped or release an uncertain effect/child reservation without the accepted stop, target or terminal accounting evidence. · fixture-verified · C1 · F1/F3/F6
- REQ-ORC-217 — Completion MUST require the declared typed result and required verification verdicts, preserving failed, refused, cancelled, unknown, skipped and not-scorable meanings without implicit rollback or whole-node retry. · fixture-verified · C1 · F2/F3/F7
- REQ-ORC-218 — Pinned resume MUST refuse mismatched graph/plan/schema/fold identities, and replay-checked compatibility MUST verify the complete recorded prefix without world or model calls. · fixture-verified · C1 · F3
- REQ-ORC-219 — Incompatible graph migration or time travel MUST use a fresh R4 re-plan fork from an existing legal quiescent boundary with explicit typed input mapping, fresh authority/effect IDs and immutable source history. · fixture-verified · C1 · F3
- REQ-ORC-220 — Optional durable engines MUST use the existing R6 driver result union with an explicit workflow binding/fold/pending capability and safe slice returns, carrying only allowed identifiers and typed codes. · live-executed · C2 · F6
- REQ-ORC-221 — Workflow waits MUST derive from the shared durable owner facts and preserve R5 wake routing, deadline identity, parked-state rules and aggregate-account accounting. · fixture-verified · C1 · F6
- REQ-ORC-222 — Every participant node and nested workflow MUST start through the public W1 Spawner with ordinary lineage, attenuated grants, placement, finite carved budget and child-result validation. · fixture-verified · C1 · F4
- REQ-ORC-223 — An agent invoking a workflow through a spawn tool MUST reuse its existing canonical spawn effect ticket and produce one child identity and one accounted result, without a hidden second wrapper effect. · fixture-verified · C1 · F4
- REQ-ORC-224 — Graph models MUST appear only inside explicitly bounded participant tasks; their data MAY select declared branches or map inputs but MUST NOT mutate topology, grants, placement or effective caps. · fixture-verified · C1 · F2/F4/F5
- REQ-ORC-225 — Child outputs MUST remain untrusted typed data with explicit content selection and no implicit context, workspace or authority merge, while nested usage is charged inclusively once. · fixture-verified · C1 · F4
- REQ-ORC-226 — Human input nodes MUST persist an activation-bound request/schema/digest/route/deadline and consume one authorized schema-valid committed response without re-executing prior node bodies. · fixture-verified · C1 · F1/F3/F4
- REQ-ORC-227 — Public answer control MUST preserve accepted/refused/unknown receipts and same-operation idempotency while rejecting wrong bindings, principals, stale requests and competing later answers. · fixture-verified · C1 · F3/F4
- REQ-ORC-228 — Input answers MUST remain separate from S3 effect approvals and MUST NOT mint authority, bypass pre-dispatch revalidation, imply consent or survive a fork as fresh approval. · fixture-verified · C1 · F3/F4
- REQ-ORC-229 — Timer and long-wait behavior MUST use committed absolute deadlines and an explicit reviewed clock profile rather than hidden clock reads, silent timeout suspension or reset budget counters. · fixture-verified · C1 · F6
- REQ-ORC-230 — Graph inputs, outputs, request text, manifests and snapshots MUST use Q-48 first-write encryption and separate custody, preserving typed missing/erased results and authorized export semantics. · fixture-verified · C1 · F3/F5
- REQ-ORC-231 — Workflow public control schemas and unsupported-feature refusals MUST be generated through the ordinary method registry so clients never need private ledger, driver or Spawner hooks. · public · C1 · F4
- REQ-ORC-232 — Native workflow schemas MUST support typed recipe-like parameters, result validation and bounded verification/check fan-out, while any later importer refuses unsupported foreign semantics and performs no execution or installation. · fixture-verified · C1 native / C2 translator · F5/F7
- REQ-ORC-233 — The workflow conformance kit MUST exercise permutation determinism, crash/recovery, all result/effect kinds, authority/input binding, resource caps and engine-slice behavior through public replaceable seams. · fixture-verified · C1 core / C2 engine · F1–F6
- REQ-ORC-234 — Both public invocation directions MUST be demonstrated with a real model, durable store, fail-closed sandbox, restart and typed human wait before claiming live integration or publishing those claims. · live-executed → public · C1 · F4/F6
- REQ-ORC-235 — Cancellation, failure or refusal MUST terminal-account every planned undispatched slot, including later waves, with a typed skip and idempotent unused-reservation release so all-members barriers cannot wait on nonexistent children. · fixture-verified · C1 · F2/F3
- REQ-ORC-236 — Parallel frontier admission MUST pre-reserve stable-slot carves and transfer each into its bound W1 spawn once through a public meter/Spawner capability, refusing unsupported parallel plans rather than double-reserving or racing for unreserved budget. · fixture-verified · C1 · F2/F4
- REQ-ORC-237 — Before dispatch the binding MUST prove atomic journal event/byte limits and reserve bounded closure capacity, preserving already-produced source receipts and closing with typed bounded failure if a later result or adoption exceeds the success limits. · fixture-verified · C1 · F2/F3

## Proposed register entries

These fragments are proposals for coordinator merge only. Superseding rows retain original claim/landing ownership; the shared verification and human-interaction rows remain open. No new row assigns work to an accepted unit. The sole fresh primary source is the pinned ADK read; accepted-note inputs are enumerated at their read anchors above and in the WIP log.

sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-W2-001,https://github.com/google/adk-js/tree/df491a96e70c33061aa7aa715ced4f884efa89bb/core/src/workflow,ADK TypeScript workflow node runner and rehydration code at PIN-037,Google,2026-10-26T19:38:28Z,google/adk-js@df491a96e70c33061aa7aa715ced4f884efa89bb,inspected-code,At-start local code read 19:37:58Z–19:38:28Z; node_runner and rehydration utilities in full plus workflow scheduler anchors; static rehydration present and chronological parallel barrier deferred; no session-store crash/runtime or shipped-release claim
```

findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P1r1-003,P1r1,minor,Mastra restart and time travel rebuild from the snapshot under the same runId; time travel overwrites step results in place; no fork or lineage,accept,W2 §4.7 adopts immutable fresh R4 re-plan forks; accepted R1 §5 and REQ-RUN-104/105 cover immutable versioned ledger; original landings retained,"R1 ledger, W2 workflows; REQ-POS-902, REQ-POS-107",docs/research/P1r1_mastra_evented_persistence.md#F7; docs/design/W2_workflows_graphs.md#47-changed-graphs-replay-and-time-travel
FND-P9-005,P9,major,"goose recipes, final-output schema tool, retry checks and goose review check files are reusable declarative workflow and verification primitives for compose, workflows and verify",open,W2 §§3.3/3.7/4.3 settles native typed recipe concepts and optional strict import; K6 remains unaccepted with verification semantics; accepted K7 and E1 roles retained,K6; K7; W2; E1 (REQ-POS-1109 to REQ-POS-1112),docs/research/P9_learning_loop_harnesses.md#f22--a-goose-recipe-is-a-declarative-run-specification-with-typed-parameters-whose-template-variables-must-match-exactly; docs/design/W2_workflows_graphs.md#37-p9-recipe-import-decision-and-mapping
FND-P10-001,P10,major,"LangGraph, MAF Workflows and ADK 2.0 independently converge on graph/superstep workflow runtimes with step-boundary records; each also ships imperative dynamic workflows",accept,W2 §§3–4 defines finite typed graphs with frozen supersteps and bounded dynamic regions; ADK F1 qualifies inherited replay completeness,W2 design; REQ-POS-1200,docs/research/P10_orchestration_platform_screen.md#F1; docs/design/W2_workflows_graphs.md#42-identity-ordering-and-one-superstep
FND-P10-002,P10,major,LangGraph interrupt() re-executes the whole node on resume; MAF delivers typed id-keyed responses to a handler without re-execution,open,W2 §5.4 uses typed id/digest-bound continuations with no body replay; accepted R3 effect contract retained; S7 route and presentation responsibility still open,S7/R3/W2 design; REQ-POS-1202,docs/research/P10_orchestration_platform_screen.md#F3; docs/design/W2_workflows_graphs.md#54-human-input-versus-effect-approval
FND-P10-010,P10,minor,MAF Workflows logs and continues when a checkpoint write fails; restore refuses any changed graph signature,accept,Accepted R1 immutable durable-intent requirements plus W2 §4.6 fail-closed authoritative journal and disposable snapshot distinction; §4.7 explicit verified resume or fresh-run migration; no degraded journal mode,"R1/W2 design; REQ-POS-1200, REQ-POS-1205",docs/research/P10_orchestration_platform_screen.md#F11; docs/design/W2_workflows_graphs.md#46-failure-and-recovery-matrix
FND-W2-001,W2,major,Public workflow definition resolution driver binding and pending folds plus typed input-control schemas are required for the same participant and engine contracts to cover graph runs,open,W2 F4/F6 and §§3.2/4.8/5.1 specify additions without private hooks; accepted upstream contracts are inputs not new work assignments,X1; X3; S7; REQ-ORC-200–234,docs/design/W2_workflows_graphs.md#48-engine-driver-and-scheduler-mapping-answers-r6-oq8
FND-W2-002,W2,major,Frozen-frontier safety requires public once-only pre-reservation transfer declared atomic journal limits and protected bounded closure capacity including undispatched skips and post-dispatch oversize failures,open,W2 §4.2 makes the missing meter and storage capabilities explicit and refuses unsupported parallel bindings; AC-W2-B3/B8 must falsify leakage or nontermination,X1; X3; T3; REQ-ORC-235–237,docs/design/W2_workflows_graphs.md#42-identity-ordering-and-one-superstep
FND-W2-003,W2,major,Ordered graph replay and bidirectional public invocation remain engineered contracts until fault conformance and real model sandbox store and human-wait executions establish them,open,ADK negative completeness evidence does not validate the proposed implementation; finite C1 core and calibrated profile need explicit build/readout gates,L7; X4; OBS-W2-001; OBS-W2-002; REQ-ORC-233–234,docs/design/W2_workflows_graphs.md#6-acceptance-ladder-and-cross-cutting-coverage
```

observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P10-002,Has ADK TS completed graph-workflow replay and checkpointing (the 'Phase 5' work) with a deterministic ordering barrier for parallel nodes?,W2,When W2 starts,Code read of core/src/workflow/node_runner.ts and rehydration utils at PIN-037 or a superseding pin,F22; REQ-POS-1205,docs/design/W2_workflows_graphs.md#f1--adk-ts-has-event-based-rehydration-but-lacks-the-chronological-parallel-replay-barrier-at-pin-037,satisfied
OBS-W2-001,Does the public graph runtime preserve fixed-frontier replay identities and safely settle effects skips reservations and oversized results at every bounded crash and adoption boundary?,L7,C1 round 2 workflow conformance; C2 round 3 adapter extension,AC-W2-A1–A3/B1–B4/B8/C1–C3 fixture corpus; all 3-member completion permutations and five effect classes; crashes around reservation transfer and barrier commits; later-wave cancellation; small event/byte caps and oversized producer/join output; no duplicate effects or abandoned barriers; B6 engine extension when available,FND-W2-002; FND-W2-003; REQ-ORC-233/235–237,docs/design/W2_workflows_graphs.md#6-acceptance-ladder-and-cross-cutting-coverage,open
OBS-W2-002,Do both public invocation directions work with real model sandbox and durable human continuation while retaining lineage authority accounting and immutable recovery?,X4,C1 round 2 integration readout before live/public claims,AC-W2-B5/C4/C5 public examples and captured ledger traces for workflow→agent and agent→workflow; real store process kill and fence takeover; local fail-closed sandbox; real model participant; human wait/restart; carve exhaustion and uncertain receipt; measured limits and disclosed costs under separate execution authorization,FND-W2-003; REQ-ORC-234,docs/design/W2_workflows_graphs.md#52-concrete-workflow--agent-trace; docs/design/W2_workflows_graphs.md#53-concrete-agent--workflow-trace,open
```

resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
W2,elapsed_minutes,30.57,,actual,First-read heartbeat 2026-10-26T19:37:42Z through final submission preparation and initial required checks; local elapsed not CPU time; WIP records read and validation windows,2026-10-26T20:08:16Z
W2,spike_spend,0,USD,actual,No spike paid provider hosted service model or runtime execution; STOP-PAID honored; static reads and design only,2026-10-26T20:08:16Z
W2,inference_usd,,USD,not-measured,Native GPT-6 Astra xhigh session inference not metered; no paid API legs; blank is unknown never zero,2026-10-26T20:08:16Z
```
