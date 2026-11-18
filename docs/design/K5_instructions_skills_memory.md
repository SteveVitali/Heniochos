# K5 — Instructions, skills and memory

**Stream:** K · **Kind:** design
**Researched:** 2026-10-27
**Author:** K5 fresh native worker · GPT-6 Astra / xhigh
**Ledger rows covered:** K5
**Allocated REQ range:** REQ-KRN-700 … REQ-KRN-799
**Pins:** `agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379` (`~/heniochos-audits/agentskills__agentskills`); `agentsmd/agents.md@d001185d792eb6402a58e4cbef1c228b309ec25d` (GitHub contents API at this pin; no local clone); `openai/codex@c465563aa9626d99420062135b187d299f904f81` (`~/heniochos-audits/openai__codex`); `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (`~/heniochos-audits/earendil-works__pi`); `openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6` (`~/heniochos-audits/openai__openai-agents-js`); `langchain-ai/deepagents@ac8d8e942a46bbc8e1f078fcb6b8d6393534abe2` (`~/heniochos-audits/langchain-ai__deepagents`); `NousResearch/hermes-agent@7f84237298f1ebeaabaff7d115d62bef72108cbb` (`~/heniochos-audits/NousResearch__hermes-agent`); `letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3` (`~/heniochos-audits/letta-ai__letta-code`). Claude documentation is a dated, unversioned docs-only profile; Mem0 API v3, Zep docs v4 and current Letta Agent SDK docs are documentation profiles, not tested service implementations. No new code pin.
**Confidence overall:** medium — strong pinned format/loader evidence; all Heniochos interfaces and acceptance cases below are proposed design, with no product implementation or live memory/migration execution.

## 1. Decision and scope

Own four independently adoptable parts: **A instructions** (bounded path-scoped selection), **B skills** (validated directory inventory and progressive loading), **C memory** (versioned local documents plus bounded recall and acceptance), and **D migration** (data-only import plans). Working context remains the accepted context part's responsibility; durable event history and captured bytes remain the ledger/content stores' responsibility. The minimal memory part owns record semantics and its materialized index, not a second transcript, general vector database, enterprise search or model loop. Remote memory is optional C2 integration behind the same selection/disclosure contract.

The common rule is **identity is frozen; permission is current**. A digest pins bytes, never permission, truth or harmlessness. Repository text remains untrusted content; imported configuration cannot issue grants. A new learned version affects a newly compiled run, while revocation, expiry, redaction and erasure can immediately make an old version unusable. The instruction-boundary refinement in F8 is an explicit cross-note convergence proposal, not a claim that the accepted context note already says it.

Accepted input anchors independently read: A3 §5/OQ4; K1 §5.3; K2 §§3.3–3.4/3.9–3.12; R2 content classes/OQ5; S6 F10/§7.2–7.3; I1 F2/§4.3–4.5/§5.1; L6 §§5.1/6.2–6.5; T3 §§3.3–3.4/5.1; T1 row 31; H3 §3.3; P3 F5; P9 F1–F7/F13–F16. S5 §§3–4/5.1/6 was read after coordinator acceptance; its runtime, statistical and integration obligations remain open. Q-6/Q-47, Q-20/Q-21, Q-41/Q-48 and Q-52/Q-53 apply.

No package installation, runtime download, paid request, live external-memory call, Docker operation or product code occurred. `STOP-PAID` remains. The standards delta probe at 2026-10-27T01:40:26Z reports no Agent Skills or AGENTS.md change; the wider tool output contains vendor deltas, left to X5. Comparisons below describe the exact A2 pins, not those newer releases. Source-read and fetch logs are in `docs/planning/work/K5/progress.md`; durable validation evidence is in `K5_artifacts/validation.md`.

## 2. Findings

### F1 — A portable format and a reference validator are distinct contracts

**Claim:** Agent Skills has six frontmatter fields and progressive disclosure, but its reference implementation is more permissive than the prose in several cases and stricter about extra fields.
**Status:** VERIFIED for the pinned specification and code; not execution evidence.
**Evidence class:** specification; inspected-code
**Evidence:** `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L25-L32`, `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L58-L65`, `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L123-L145`, `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L147-L167`, `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L176-L198`, `agentskills/agentskills@69ef37e9424c:docs/specification.mdx#L216-L247`; `agentskills/agentskills@69ef37e9424c:skills-ref/src/skills_ref/validator.py#L25-L44`, `agentskills/agentskills@69ef37e9424c:skills-ref/src/skills_ref/validator.py#L45-L65`, `agentskills/agentskills@69ef37e9424c:skills-ref/src/skills_ref/validator.py#L87-L115`, `agentskills/agentskills@69ef37e9424c:skills-ref/src/skills_ref/validator.py#L118-L147`; `agentskills/agentskills@69ef37e9424c:skills-ref/src/skills_ref/parser.py#L12-L27`, `agentskills/agentskills@69ef37e9424c:skills-ref/src/skills_ref/parser.py#L42-L64`. Both Python files were read in full. §4.2 enumerates every discrepancy rather than inferring conformance from validator success.
**Retrieved:** pinned read window 2026-10-27T01:40:26Z–2026-10-27T01:44:00Z.
**Counter-evidence:** The prose's Unicode wording and ASCII examples do not establish one unambiguous normalization policy. Experimental tool approval is explicitly implementation-dependent.
**Implication for the spec:** Publish a per-field profile, preserve source bytes, reject ambiguous forms by named stricter choices, and never turn `allowed-tools` into permission.
**Outline delta:** CORRECTS OL-102's implied single validator; EXTENDS OL-053.

### F2 — AGENTS.md precedence does not standardize product discovery or authority

**Claim:** The portable convention gives nearest-file precedence and user-prompt priority, while pinned Codex and pi implement different discovery and loading policies.
**Status:** VERIFIED at cited pins, not a cross-product conformance run.
**Evidence class:** specification; inspected-code
**Evidence:** [AGENTS.md FAQ at the pin](https://github.com/agentsmd/agents.md/blob/d001185d792eb6402a58e4cbef1c228b309ec25d/components/FAQSection.tsx#L13-L25) and [nesting guidance](https://github.com/agentsmd/agents.md/blob/d001185d792eb6402a58e4cbef1c228b309ec25d/components/HowToUseSection.tsx#L34-L39), fetched through the contents API; `openai/codex@c465563aa962:codex-rs/core/src/agents_md.rs#L1-L18`, `openai/codex@c465563aa962:codex-rs/core/src/agents_md.rs#L58-L85`, `openai/codex@c465563aa962:codex-rs/core/src/agents_md.rs#L145-L178`, `openai/codex@c465563aa962:codex-rs/core/src/agents_md.rs#L242-L278`; `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/resource-loader.ts#L184-L203`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/resource-loader.ts#L230-L269`.
**Retrieved:** API files 2026-10-27T01:43:34Z; code window 2026-10-27T01:40:26Z–2026-10-27T01:44:00Z.
**Counter-evidence:** The convention does not define a machine-checkable conflict language, root algorithm, read/shell applicability or symlink policy. Codex's root-to-cwd discovery is not nearest-to-every-edited-file enforcement. At this pin it skips project instructions for an untrusted project and truncates to a byte budget with a warning; pi scans ancestors to the filesystem root after its global source and chooses one filename per directory.
**Implication for the spec:** Scope every selected block to concrete operations and targets; keep precedence a guidance ordering, separate from host authority.
**Outline delta:** EXTENDS OL-102/OL-127.

### F3 — Vendor skill and configuration profiles are deliberately non-portable

**Claim:** Familiar filenames hide different parsing, discovery, activation and effect semantics, so imports need explicit source profiles and loss reports.
**Status:** VERIFIED for inspected code; PARTIALLY VERIFIED for Claude docs-only behavior.
**Evidence class:** inspected-code; official-docs
**Evidence:** `openai/codex@c465563aa962:codex-rs/skills/src/parser.rs#L43-L65`, `openai/codex@c465563aa962:codex-rs/skills/src/parser.rs#L66-L85` (name fallback, scalar repair, whitespace normalization, description required); `openai/codex@c465563aa962:codex-rs/ext/skills/src/loader/discovery.rs#L65-L98` (bounded mode-specific traversal); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/skills.ts#L160-L170`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/skills.ts#L304-L341`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/skills.ts#L426-L459` (warning validation, first-name winner, realpath dedup, user before project). [Claude skills](https://code.claude.com/docs/en/skills), “Frontmatter reference”; [settings](https://code.claude.com/docs/en/settings), “Settings precedence”; [memory](https://code.claude.com/docs/en/memory), “Path-specific rules” and “AGENTS.md”; [subagents](https://code.claude.com/docs/en/sub-agents), “Frontmatter reference”; [hooks](https://code.claude.com/docs/en/hooks), lifecycle and event table. These document optional skill fields, effectful hooks and vendor-specific rules; none were executed.
**Retrieved:** code window 2026-10-27T01:40:26Z–2026-10-27T01:44:00Z; Claude skills/settings/subagents refreshed 2026-10-27T02:16:24Z; memory/hooks refreshed 2026-10-27T02:06:23Z.
**Counter-evidence:** Claude docs change independently of the public SDK pin; no exact installed Claude build was tested. They are a dated source profile, not a compatibility promise for all releases. Complete foreign behavioral equivalence is not available from syntax conversion.
**Implication for the spec:** §6 imports reviewable proposals; a version mismatch or unsupported field is visible, and effect-bearing components remain inert.
**Outline delta:** CONFIRMS OL-127; qualifies “zero friction” as low-friction migration with disclosed semantics.

### F4 — Acceptance belongs at the version store, not in an agent-editable hook

**Claim:** A learned memory, prompt or skill must be validated against an authoritative previous version and current principal rules at acceptance and activation; an author cannot promote itself.
**Status:** VERIFIED as a derivation; implementation unexecuted.
**Evidence class:** derivation; inspected-code
**Evidence:** I1 §4.4–4.5/INV-5–INV-9 gives the accepted channel and principal-edit lanes. A client check can be bypassed by another writer, so only the accepting component can establish the invariant for every version. `letta-ai/letta-code@0c173edfa0ed:src/memory-frontmatter.ts#L1-L17` explicitly leaves ref/deletion/policy operations to callers, and `letta-ai/letta-code@0c173edfa0ed:src/memory-frontmatter.ts#L55-L66` checks protection against previous content. `NousResearch/hermes-agent@7f84237298f1:tools/memory_tool.py#L180-L215` stages unattended destructive memory changes; `NousResearch/hermes-agent@7f84237298f1:tools/memory_tool_store.py#L221-L253` preserves a frozen prompt snapshot and warns rather than truncating oversize memories. These are mechanism alternatives, not safety proofs for Heniochos. I1 F2's accepted server readout remains historical evidence; this note makes no new claim about the closed service.
**Retrieved:** pinned/internal read window 2026-10-27T01:39:19Z–2026-10-27T01:51:02Z.
**Counter-evidence:** Append-only candidates can still poison later context. Content validity, helpfulness and current permission are separate; principal edits do not imply experimental improvement.
**Implication for the spec:** Revalidate exact bytes and protected fields against trusted base, fence channel CAS, keep separate candidate and active stores and carry all provenance through promotion.
**Outline delta:** EXTENDS OL-045/OL-102.

### F5 — Memory retention includes every derivative and current read boundary

**Claim:** A memory's historical identity can survive while current use is suppressed, but erasure must traverse copies, summaries, indexes and controlled caches rather than only deleting the source row.
**Status:** VERIFIED as a derivation from accepted contracts; execution unverified.
**Evidence class:** derivation
**Evidence:** L6 §§5.1/6.2–6.5 mandates selected-copy reservations, current authority, freeze/quiesce/custody destruction, derivative provenance and truthful backup residuals; S5 §4 retains conservative labels through summaries, caches and promotion. A retrievable derivative of forbidden content is another read path; omitting it defeats the original restriction. Therefore every retrieval checks both the pinned version and current generations, while history retains only authorized evidence and typed erasure receipts. No legal erasure conclusion is inferred.
**Retrieved:** internal read window 2026-10-27T01:39:19Z–2026-10-27T01:51:02Z.
**Counter-evidence:** Deleting a local key cannot recall provider plaintext or a copied backup key; per-item deletion under a shared scope key is not backup-wide crypto-erasure (L6 §6.5).
**Implication for the spec:** Include derived-content graph edges before visibility, independently erasable scopes or explicit collateral/residual declarations, and no stale-cache fallback.
**Outline delta:** EXTENDS OL-045/OL-107.

### F6 — Token allocation and hard admission are different measurements

**Claim:** Source/tier estimates can expose prompt growth, but only a supported bound on the complete rendered request can enforce a hard input limit.
**Status:** VERIFIED as a derivation; no new token or latency experiment.
**Evidence class:** derivation
**Evidence:** K2 §3.11 proposes 6,000 instruction / 1,000 skill-index tokens inside its 8,000 context tier; T3 §3.3 retains wrapper/residual counts and §5.1 distinguishes advisory estimates from exact/conservative admission bounds. Tokenization may cross segment boundaries and adapters add content, so sums of independent per-file estimates cannot be asserted to equal provider usage. §7 preserves actual rendered attribution and refuses mandatory content loss.
**Retrieved:** internal read window 2026-10-27T01:39:19Z–2026-10-27T01:44:00Z.
**Counter-evidence:** Progressive disclosure can reduce bytes assembled for an unused skill but may add tool turns; neither latency nor net cost improvement follows without matched trials.
**Implication for the spec:** Account bytes, estimated tokens, count method/domain and residual separately; report exclusions and refuse over-budget required instructions.
**Outline delta:** CONFIRMS OL-117.

### F7 — Own the minimal memory semantics and integrate remote services only by selected-copy adapters

**Claim:** Local immutable documents plus bounded optional recall satisfy the core need without making a remote memory service part of authority or requiring enterprise retrieval.
**Status:** VERIFIED as a design derivation; external features PARTIALLY VERIFIED (docs-only).
**Evidence class:** derivation; official-docs
**Evidence:** [Letta Agent SDK memory](https://docs.letta.com/agent-sdk/memory) documents an agent-owned git memory repository and committed/pushed changes; [Mem0 search API v3](https://docs.mem0.ai/api-reference/memory/search-memories) documents entity filters, ranked results and default exclusion of expired records; [Zep v4 agent memory](https://help.getzep.com/v4/agent-memory-solution) documents user graphs, threads and `thread.get_context`, and says memory does not authorize actions; [Zep v4 retention](https://help.getzep.com/v4/context-retention) says context has no default timed expiry and identifies graph derivatives. None establishes this program's current-authority or deletion boundary. §5.1 compares these alternatives with the accepted ledger/content seams.
**Retrieved:** all four memory documentation anchors re-read in the web fetch beginning 2026-10-27T02:05:45Z; the fetch/read log records this dated profile.
**Counter-evidence:** A minimal store supplies no semantic recall quality claim, entity graph, learned ranking or vendor operational scale. A remote adapter can be useful; it is not a requirement for ordinary runs.
**Implication for the spec:** C1 local document/recall contract; C2 optional exact service adapters with finite selected copies and residual outcomes.
**Outline delta:** CONFIRMS OL-107; EXTENDS OL-127.

### F8 — Hot instruction replacement conflicts with immutable learned-artifact identities

**Claim:** New instruction discoveries may reveal a pre-pinned inventory item, but newly edited or promoted guidance cannot silently replace a run's bound prompt version.
**Status:** VERIFIED as a cross-contract derivation; convergence proposed.
**Evidence class:** derivation
**Evidence:** K2 §3.3 T3 permits appended mid-run instruction changes and epoch refresh; I1 §4.5/INV-9 freezes prompt/skill/memory versions in the plan through resume. Both cannot mean arbitrary new learned guidance becomes active in the same run. §3.3 separates pre-pinned lazy revelation, pending-next-run edits and narrowing current-authority suppression. X1/X3 must converge the explicit distinction; no accepted note is rewritten.
**Retrieved:** internal read window 2026-10-27T01:39:19Z–2026-10-27T01:51:02Z.
**Counter-evidence:** Capturing a bounded inventory at compile costs work and can refuse very large repositories. Dynamic exploratory roots require a new run/plan rather than unlimited discovery.
**Implication for the spec:** Bind the inventory manifest in source configuration, append revelation/notice events, never hot-swap channel versions and never freeze a revoked permission.
**Outline delta:** EXTENDS OL-102/OL-117.

### F9 — The routed JS memory and Python skills reads show real policy differences

**Claim:** Agents JS separates memory reading/generation and can lazily materialize skill trees, whereas Deep Agents Python tolerates some invalid skill metadata and truncates oversize descriptions.
**Status:** VERIFIED at code pins; no shipped-release or runtime assertion.
**Evidence class:** inspected-code; official-docs (docs at pin)
**Evidence:** `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/memory.ts#L31-L68`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/memory.ts#L94-L115`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/memory.ts#L116-L138`; `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/skills.ts#L72-L98`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/skills.ts#L101-L138`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/skills.ts#L287-L307`; `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents/memory.mdx#L23-L54` (docs: summary injection, live update and two-phase generation). `langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/middleware/skills.py#L402-L439`, `langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/middleware/skills.py#L443-L459`, `langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/middleware/skills.py#L504-L533` (name violation warns; description is cut), `langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/middleware/skills.py#L535-L558` (compatibility cut; allowed tools retained).
**Retrieved:** pinned read window 2026-10-27T01:40:26Z–2026-10-27T02:05:19Z.
**Counter-evidence:** A mounted file and a model prompt are not digest admission, acceptance-side governance or evidence that all effect paths are mediated. These narrow source reads do not reopen the entire vendor audits or discharge unrelated gaps.
**Implication for the spec:** Adopt explicit read/generate separation and lazy resource materialization, refuse malformed portable skills, and record deliberate import transformations.
**Outline delta:** EXTENDS OL-102; discharges the K5-specific Q-33 read gaps.

## 3. Part A — ordered instructions and path-scoped rules

### 3.1 Responsibility, alternatives and standalone adoption

`instructions` produces an ordered, digest-bound `InstructionSet` and applicability receipts for concrete actions. It does not interpret prose into authority, execute commands, mutate a repository or own the model role hierarchy. The native profile accepts explicit principal source bindings plus root/nested `AGENTS.md`; it does not silently load every vendor filename. `codex-c465563aa962`, `pi-22dc6c26f3c5` and `claude-docs-20261027` are separate import profiles (§6), never aliases for native semantics.

Alternatives: nearest file only omits applicable ancestor context; concatenating the whole repository wastes context and mixes scopes; cwd-only discovery (F2) misses a distant edited target; model-inferred scope cannot guarantee that the right files were considered. Choose bounded root-to-target ancestry with a machine-resolved scope for each action. A hand-written loop supplies `FileSnapshot`, `ContentPort`, current-read authorization and an event sink, calls `compile` then `forAction`, and passes returned blocks to its own prompt builder. It need not import the kernel, a server, skills or memory; absent event sink yields returned receipts the adopter must durably commit before use.

### 3.2 Interfaces, data and deterministic scope

```ts
interface InstructionSource {
  id: OpaqueSourceId; version: VersionRef; path: ProtectedPathRef;
  root: RootBinding; scope: { base: RelativePath; targets: GlobSet;
    actions: readonly ('read'|'write'|'delete'|'rename'|'execute')[] };
  profile: SourceProfileRef; content: LabeledContentRef; bytes: number;
  required: boolean; precedence: { sourceRank: number; depth: number; ordinal: number };
  truncation: { state: 'none'|'excluded'; reason?: ReasonCode; originalBytes: number };
}
interface InstructionSet {
  schema: 'instructions@1'; manifest: VersionRef; items: readonly InstructionSource[];
  skillsIndex?: VersionRef; sourceBindings: readonly ChannelResolution[];
}
interface Instructions {
  compile(input: SourceSelection, fs: FileSnapshot, auth: CurrentRead): InstructionSet | Refusal;
  forAction(set: InstructionSet, action: ResolvedAction, current: CurrentRead):
    { ordered: readonly InstructionSource[]; applicability: ApplicabilityReceipt } | Refusal;
  reveal(set: InstructionSet, item: OpaqueSourceId, current: CurrentRead): ContentDelivery | Refusal;
}
```

`VersionRef` distinguishes public artifact digest from scope-keyed content commitment; protected paths, instruction text, private source names and matching details are content, encrypted on first capture. A source's logical ID survives supersession; a version never changes bytes. Source metadata, selected profile and snapshot/inventory digest enter its K7 component configuration and the compiled plan. Current authority/admission generations are checked separately, not embedded as everlasting permission.

Resolution order is deterministic: (1) explicit authenticated principal guidance outside repository source selection retains instruction priority; (2) within repository guidance, root ancestors before descendants; (3) same-depth path rules in explicit profile order then normalized relative-path byte order; (4) duplicate physical file plus content digest is rendered once with every provenance alias retained. A deeper rule wins a *guidance* conflict only for targets within its scope. Within equal scope/order, contradictory machine-readable rules refuse `instruction_conflict`; natural-language contradictions are retained with source labels and reported for resolution, not declared mechanically solved. No repository ordering can override the host floor, grants, budget, sandbox or current principal direction.

An action declares actual targets before use: a write/delete uses that path; rename checks source and destination separately; a multi-file action takes a deduplicated union with per-target provenance; a read selects read rules. Execute uses its resolved cwd and declared target set. An opaque shell action cannot claim complete path-rule coverage: either it operates in an explicitly bounded scope whose applicable union fits, or a policy requiring coverage refuses `instruction_scope_unknown`. Merely changing cwd does not erase rules that govern another target. A filename mentioned in prose is not a target declaration.

Root identity is an explicit workspace binding, independent of a repository-controlled marker. Multiple roots have distinct IDs; no traversal above an admitted root, into a nested repository/submodule or another worktree unless explicitly selected. Resolve paths through the filesystem port, reject traversal, devices/FIFOs, network paths and normalization/case aliases that produce ambiguity before probing them. Relative rule patterns use a versioned finite glob grammar (`*`, `**`, `?`, bounded brace expansion); malformed/unsupported patterns refuse, never broaden to all paths. A symlink may be followed only to a separately selected contained root, with source alias, resolved target and snapshot digest all recorded; reject cycles and escapes. Stat/read identity must bind to the same immutable snapshot or an equivalent race-resistant handle check; a mismatch returns `source_changed` and never uses a path checked before a swap. Byte caps apply before allocation; path and alias caps apply before traversal.

### 3.3 Lifecycle, events and recovery

At compile, freeze a bounded manifest of instruction candidates and scope metadata across the selected roots; capture required bytes into encrypted storage and make later byte availability explicit. Lazy reveal changes what the model has *seen*, not which version the plan resolved. Append `instruction.discovered`, `instruction.selected`, `instruction.revealed`, `instruction.change_observed`, `instruction.suppressed` and `instruction.refused` receipts on the existing envelope, with run/source/version/manifest, action target-selection digest, reason and current generation. Content-bearing fields use protected refs. K2 renders revelation as `context.message.appended{purpose:'instruction_discovered'}` and may rebuild the context tier at a recorded epoch boundary from the same pinned manifest.

An edited file or moved channel yields a pending-next-run version and a change notice, not new active guidance. Explicit principal desire to adopt it starts a new compiled run; no in-run branch is invented. Revocation/erasure is different: remove eligibility before the next assembly/send, suppress derived chunks, and record K2's content-state epoch edit; an indispensable source causes `required_instruction_unavailable`. Resume reuses recorded authorized bytes, never silently rereads mutable disk. Missing non-erased bytes are a defect/refusal; changed code or roots require recompilation. This narrows K2's mid-run refresh proposal under I1; FND-K5-008 keeps the convergence open.

```mermaid
stateDiagram-v2
  [*] --> Inventoried: finite selected root snapshot
  Inventoried --> Bound: validation and plan commitment
  Bound --> Revealed: applicable action and current read check
  Revealed --> Revealed: recorded lazy revelation from same manifest
  Bound --> PendingNextRun: new file version observed
  Revealed --> PendingNextRun: new file version observed
  Bound --> Suppressed: revoke expire erase
  Revealed --> Suppressed: revoke expire erase
  Suppressed --> Refused: required source cannot be used
  PendingNextRun --> Bound: new run compiles a new manifest
```

### 3.4 Operational contract

Producers: principal-selected source bindings, repository snapshot and migration output. Consumers: context assembler, effect-intent builder, audit projection and comparison manifests. `instructions` has read-only scoped filesystem access and cannot execute what it reads. Digest admission never upgrades text integrity; S5 labels and current source generations survive every transformation. Unattended missing-required inputs refuse; missing optional sources are visible exclusions. Resume and content suppression are serialized with L6 generations.

Resources: proposed C0 profile caps 64 instruction files, depth 32, 64 KiB UTF-8 per file, 1 MiB inventory metadata, 1,024 path patterns and 6,000 total instruction tokens; byte and token caps both apply. Required source overflow refuses; optional whole-source exclusions require a compiled selection rule and receipt. No partial required-file truncation. These are uncalibrated finite bounds, not measured speed claims. Enumerating candidate files is O(selected bounded entries); per-action matching depends on bounded source/pattern count.

Acceptance: **engineered** A-E requires exact scopes/order/refusal taxonomy and pinned source config; **fixture-verified** A-F requires multi-root/rename/conflict/symlink-swap/case ambiguity, opaque shell, UTF-8/cap, required omission, resume/revocation and mid-run edit cases with deliberately broken matchers rejected; **live-executed** A-L requires one coding run showing correct nested guidance before a real sandboxed edit and current-source suppression, without claiming universal instruction following; **public** A-P requires the standalone example and named compatibility matrix. Only engineered design is supplied here. **Tier/round:** C0/round 1 native AGENTS; C1/round 2 vendor rule import. **Theses:** supports T1/T2/T5/T7/T9; weakens T10 because root/snapshot correctness adds machinery; no new support/refutation of T3/T4/T6/T8 from this part alone.

## 4. Part B — skills, format conformance and progressive loading

### 4.1 Responsibility, alternatives and standalone adoption

`skills` validates and inventories a selected set of directories, publishes their metadata, and returns labeled body/resource deliveries by exact version. It never runs a script as part of parsing, discovery, activation or dependency inspection. Script execution is a separate admitted effect through existing tools/sandbox/authority; skill activation has no principal-action capability. The tree digest covers paths, file types, bytes and executable surface summary, not only `SKILL.md`.

F1's portable format is the interchange baseline. A raw directory loader is convenient but cannot guarantee later bytes match discovery. An all-at-start body loader avoids another read but forfeits progressive disclosure and predictable prompt size. Vendor parsers (F3/F9) are migration inputs, not interchangeable validators. Choose an immutable catalog snapshot plus on-demand bodies/resources. A foreign loop supplies a content-addressed directory reader, trust/admission lookup and event sink, lists metadata, then calls `activate` and passes the returned labeled body to its own assembler. It may supply its own script executor only if that executor satisfies the declared sandbox/effect contract; no kernel or memory store is required.

### 4.2 Field-by-field Agent Skills conformance

Normative source: pinned `docs/specification.mdx` read in full (F1). **Profile `heniochos-skills@1` is a deliberately stricter subset, not full acceptance of every directory the reference parser accepts.** A portable-shape error and a stricter-profile refusal have separate codes. Original bytes and every migration edit remain reviewable. No dependency on the Python validator or inferred success from it is proposed.

| Field / surface | Portable requirement at pin | Reference implementation actually read | Heniochos validation and exact departure |
|---|---|---|---|
| Directory / `SKILL.md` | Directory contains uppercase `SKILL.md`; arbitrary other files permitted | `parser.py` 12–27 also accepts lowercase `skill.md`, uppercase first | Require exactly one unambiguous uppercase entry. Lowercase can be a proposed rename; case-colliding entries refuse. Extension filenames cannot authorize execution. |
| YAML envelope | YAML frontmatter then Markdown; no full grammar of delimiter boundaries specified | `parser.py` 42–64 checks starts-with `---`, splits the first two occurrences, requires a mapping | Strict UTF-8; delimiter must be a standalone line; bounded scalar/map parser; duplicate keys, aliases, executable tags, merge keys and unsupported types refuse. These ambiguity/complexity restrictions are Heniochos choices; no silent YAML repair. |
| `name` — required | 1–64 characters, lowercase alphanumeric/hyphens; no edge/double hyphen; parent directory equality. Prose says Unicode but gives `a-z`/`0-9` examples | Validator strips then NFKC-normalizes, compares to lowercase, uses Unicode `isalnum()` or `-`, normalizes directory for equality | Native publishing restricts to ASCII `[a-z0-9]+(-[a-z0-9]+)*`, exact directory equality and ≤64 characters. **Explicit stricter naming deviation:** Unicode names valid under the reference may be refused as `unsupported_name_profile`, not called invalid Agent Skills. No automatic transliteration/normalization; a rename creates a new version with a migration mapping. |
| `description` — required | String, nonempty, 1–1024 characters; should say what/when | Validator rejects nonstring/whitespace-only and >1024; parser property's path strips text | Require a string with nonwhitespace content and at most 1024 Unicode scalar values; preserve exact value for model display and original bytes. No truncation or fallback to body. Index must fit its finite budget. |
| `license` — optional | License name or bundled-file reference; short recommended, not necessarily SPDX | `validate_metadata` does not validate its type/content | Require string ≤1024 scalar values (extra cap); a file reference is resolved as contained data and checked for existence. Preserve license text; licence admissibility remains the accepted supply-chain policy. A filename or metadata value is not a license grant verified by this parser. |
| `compatibility` — optional | If present, 1–500 characters; describes environment requirements | `_validate_compatibility` checks string and maximum but permits empty string | Enforce 1–500 plus nonwhitespace; no environment installation or grant inferred. Incompatible declared requirement produces a typed activation refusal. Additional executable prerequisites need separate admission. |
| `metadata` — optional | String-key/string-value map; namespace keys to avoid collisions recommended | Parser coerces entries to strings when it sees a map; validator does not validate nested types/map shape | Require flat string→string map, no coercion; proposed limits 64 keys, 128 chars/key, 2048 chars/value and 16 KiB total. Preserve unknown keys inert. `version` is author metadata, never content identity. |
| `allowed-tools` — optional, experimental | Space-separated string of “pre-approved” tools; product support may vary | Validator allows the key but does not type-check or parse it | Require string ≤4096 chars; retain exact vendor tokens plus parsed requests only under a named grammar. Unknown selectors are unresolved, never wildcards. **Semantic deviation:** requests only; current authority must independently decide each effect. Neither preload nor invocation grants anything. |
| Unknown top-level keys | Six fields documented; extension-field treatment not explicitly elaborated | Validator rejects every extra top-level key | Portable loader rejects; vendor importer preserves them in an encrypted migration attachment and maps supported values into a separate Heniochos binding. It does not smuggle vendor fields into portable `metadata` as executable behavior. |
| Body | Markdown has no imposed content format; whole file/body loads on activation | Parser strips surrounding body whitespace; validator does not validate behavior | Preserve the exact selected body bytes, with untrusted provenance. Native activation emits full body plus separately recorded metadata; hard configured cap refusal instead of partial required content. No shell interpolation, template evaluation or external URL fetch on load. |
| Progressive disclosure | Name/description startup; body when active; resources on demand. About 100 metadata tokens and <5000 body tokens are guidance, not universal counts; under 500 lines advised | Metadata validator does not test disclosure or token cost | Every available selected catalog item's full metadata fits the run index. Body loads only on activation; referenced bytes only on explicit bounded read. Caps/count methods are §7; 500 lines is a lint recommendation, not a format error. |
| Triggers | Description recommends task keywords; no universal slash-command or classifier protocol | Reference parser implements no trigger engine | Explicit qualified invocation wins selection; optional model-proposed activation may use descriptions under a compiled policy. Ambiguous names refuse; record who selected, reason and version. A mention inside untrusted retrieved text is not an authenticated user invocation. No fuzzy keyword auto-execution. |
| `scripts/` | Optional executable code; languages implementation-dependent | Parser does not inspect scripts or execute them | Every executable surface is included in S6 directory admission. Loading the body runs none. A later script call names tree/path/digest, exact runtime/argv and finite grants/budgets; fail closed if unsupported. Dependencies obey release floor/review exception. |
| `references/`, `assets/`, extra files | Optional arbitrary resources; relative paths from skill root; shallow references recommended | Parser does not validate containment or reference graph | Resolve against immutable skill root; reject `..`, absolute/network paths, symlink escape, case ambiguity and cycles; finite reference count/depth/bytes. External links remain text until a separate authorized fetch. Resource read labels inherit skill and resource provenance. Arbitrary extra files are retained but inert. |
| Version/digest/signature | No standard fields for these; metadata may carry a version label | Validator supplies none | Store them in the admission/catalog envelope, never pretend they are portable fields. A signature attests origin under a selected verifier, not behavioral safety. |

`license`/`allowed-tools` type checks and nested metadata validation are not established by the reference validator. Empty compatibility, lowercase filename, malformed delimiter placement, Unicode normalization collisions and unsupported YAML types therefore have distinct planned corpus cases. The corpus must report **spec text**, **reference static prediction**, **Heniochos expected result** and **executed result** separately; this note supplies only the first three as design.

### 4.3 Interfaces, data and activation lifecycle

```ts
interface SkillVersion {
  id: QualifiedSkillId; tree: VersionRef; format: 'agentskills-69ef37e9424c';
  validationProfile: ProfileRef; manifest: DirectoryManifestRef;
  name: string; description: string; metadata: Readonly<Record<string,string>>;
  requestedTools: readonly UnresolvedToolRequest[]; executableSummary: SummaryRef;
  origin: LabeledProvenanceRef; scope: ScopeRef; validity: Validity;
}
interface SkillCatalog { version: VersionRef; entries: readonly SkillVersion[]; index: LabeledContentRef }
interface Skills {
  catalog(selection: SkillSelection, current: CurrentRead): SkillCatalog | Refusal;
  activate(catalog: SkillCatalog, id: QualifiedSkillId, by: Invocation,
    current: CurrentRead): SkillActivation | Refusal;
  readResource(active: ActivationRef, path: RelativePath, cap: ByteCap,
    current: CurrentRead): ContentDelivery | Refusal;
  scriptRequest(active: ActivationRef, script: RelativePath, args: readonly string[]):
    EffectIntent | Refusal; // never executes or issues a grant
}
```

A qualified ID includes source namespace and logical name; collisions require an explicit compiled mapping. Native behavior does not silently inherit pi's first-winner or a vendor's override order. Catalog additions/removals/description changes appear at the next run only; revocation narrows availability immediately. A user invocation may select a known-but-hidden skill only if it belongs to the run's pinned catalog and the compiled trigger policy permits it. A named missing/invalid skill yields an explicit unavailable result; no similarly named substitute.

`skill.catalog.bound`, `skill.activated`, `skill.resource.read`, `skill.script.proposed` and `skill.suppressed/refused` carry catalog/tree/activation/run/source identities, operation/call IDs, resource path refs, byte/token counts, label/current-generation refs and typed reason. Body/resource bytes enter K2 history as an actual tool result or `context.message.appended{purpose:'skill_loaded'}`; never fabricate a tool result without a corresponding call. Script facts link to the ordinary effect/tool event sequence, preserving exactly one effect identity. Repeated activation can return the prior delivery reference and a visible already-loaded receipt; it does not append duplicate full instructions without a reason.

```mermaid
stateDiagram-v2
  [*] --> Discovered
  Discovered --> Rejected: format profile or containment fails
  Discovered --> CatalogBound: exact bytes and finite index validated
  CatalogBound --> ActiveText: explicit selection and current read pass
  ActiveText --> ResourceRead: bounded contained read
  ActiveText --> EffectProposed: script requested
  EffectProposed --> EffectAdmitted: trust plus authority plus sandbox plus budget
  EffectProposed --> Refused: any required gate fails
  CatalogBound --> Suppressed: revoke expire erase
  ActiveText --> Suppressed: revoke expire erase
```

### 4.4 Failure, resources and acceptance

Producers: admitted package catalogs, selected directories, principal edits and I1-approved candidates. Consumers: model/context, tool executor and audit/eval. A script-containing skill without required admission is excluded from the active catalog (read-only review remains a principal inspection); a text-only directory still carries a digest and U provenance. No automatic install, dynamic import or hook registration. A modified byte invalidates the version; malformed metadata does not degrade to unrestricted plain instructions. Unavailable current admission refuses script effects even if text was previously seen. No revocation claims erase what a model/provider already received; new disclosures stop and residuals remain.

Proposed limits: 128 discovered candidate directories, 64 selected catalog entries, 1,000 index tokens, 5,000 body tokens/activation, 256 files and 8 MiB/tree, 64 KiB/text resource read, reference depth 4 and 32 reads/run, all subordinate to total envelope limits. Exact body size may exceed the spec's recommendation only through a new finite admitted profile. Metadata budget overflow refuses catalog compilation or requires explicit reduced selection; it never trims descriptions. Resources can stream in bounded pages when their semantics permit, with omissions visible; mandatory whole content cannot be silently paged away. Tree hashing/verification scales with bounded tree bytes; no timing or benefit measured.

Acceptance: **engineered** B-E is the per-field table and separate code-effect path; **fixture-verified** B-F is the malformed/Unicode/reference disagreement corpus plus namespace collision, containment, tree swap, index freeze, metadata-only startup, full activation, revoked script, fabricated principal trigger and no-install tests; **live-executed** B-L loads one text skill and one separately admitted harmless script in a sandbox, recording exact request bytes and denials; **public** B-P publishes compatibility profile, parser corpus and foreign-loop example. None executed here. **Tier/round:** C0/round 1 portable text/catalog and mediated script seam; C1/round 2 migration bindings and learned skill channels; C2 advanced distribution. **Theses:** supports T1/T2/T5/T7/T9; weakens T8's integration-as-moat claim where per-vendor adapters add upkeep, and T10's small-core feasibility if that breadth enters the first round; no new empirical claim for T3/T4/T6.

## 5. Part C — memory documents, acceptance and bounded recall

### 5.1 Hierarchy, ownership and alternatives

| Layer | Owner and identity | When seen | Mutations / boundary |
|---|---|---|---|
| Working | Existing context part: transcript spans, state manifest, current request | Required task context; no extra memory database | Append/compaction/epoch semantics stay there; not promoted into durable fact merely by summarization. |
| Episodic / session search | Memory recall port over authorized ledger/content projections, source run/event/span refs and snapshot cursor | Optional explicit search returning selected excerpts and source receipts | Raw history is evidence, not instructions; cross-conversation recall needs a principal-selected scope/copy decision and current eligibility. |
| Procedural / skills | Part B immutable skill trees and catalog snapshot | Metadata then selected body/resources | Part C's acceptance/channel port handles candidate versions; Part B validates/loads. No agent writes the active catalog. |
| Durable project memory | Minimal local `MemoryStore`: immutable document versions, stable record IDs and store snapshot manifest | Optional compact index; selected full records retrieved on demand | Principal edits or I1 promotions select a new snapshot for a later run; no background auto-promotion. |

Choose local content-addressed document versions, a small encrypted manifest and an optional ephemeral search projection. The ledger owns transition evidence; the existing content store owns encrypted bytes; the memory part owns record/snapshot semantics and query selection. Do not put mutable “truth” into the append-only ledger or duplicate transcripts into another plaintext store. A durable project fact is an attributed assertion with validity, not guaranteed truth.

Alternatives read: Hermes offers frozen small-file memory and session recall (accepted P9 F5–F7, primary F4 here); Letta offers git-backed memory (F4/F7); Agents JS offers read/generate capabilities and progressive summaries (F9); Mem0 v3 offers filtered ranked records, and Zep v4 offers temporal graph context (F7). File/gitrepo shape is portable but needs authoritative CAS/protection outside agent-writable files. A graph service offers broader retrieval but adds remote plaintext, retention, hidden synthesis and current-source identity uncertainty. Own the minimal record/eligibility contract; do not select any remote provider as a core dependency or claim comparative recall quality without experiments.

Standalone adoption: a team using its own model loop supplies `ContentPort`, immutable event reader, authorization/generation checks and an event sink. It creates one bounded project store, stages candidates, accepts a principal edit, binds a snapshot into its run config and recalls records as labeled data. It can omit search and retrieve exact IDs; no kernel, vector DB, remote account, scheduler or improvement pipeline is required for principal-authored versions.

### 5.2 Record model and interfaces

```ts
interface MemoryRecordVersion {
  record: QualifiedRecordId; version: VersionRef; kind: 'assertion'|'episode'|'procedure';
  store: QualifiedStoreId; scope: ScopeRef; body: LabeledContentRef;
  author: PrincipalRef | AuthorRunRef; origin: LabeledProvenanceRef;
  sources: readonly SourceVersionRef[]; copies: readonly CopyEdgeRef[];
  validity: { from: Instant; expiresAt: Instant; sourceEpochs: readonly ScopeEpoch[];
    observedAt?: Instant; conditions?: PredicateRef; confidence?: 'asserted'|'corroborated'|'unknown' };
  supersedes: readonly VersionRef[]; protection: ProtectedBasePolicyRef;
  acceptance: { basis: 'principal-edit'|'promotion'; receipt: DecisionRef; proposal?: ProposalRef };
}
interface MemorySnapshot {
  store: QualifiedStoreId; version: VersionRef; entries: readonly MemoryRecordVersion[];
  index: LabeledContentRef; createdAt: Instant; selection: ImmutableSelectionRef;
}
interface MemoryPort {
  propose(change: CandidateChange, by: AuthorRunRef): CandidateReceipt | Refusal;
  validate(candidate: VersionRef, base: VersionRef, current: CurrentAuthority): ValidationReceipt | Refusal;
  accept(change: AcceptedChange, by: PrincipalAction): NewSnapshot | Refusal;
  resolve(binding: StoreBinding, current: CurrentRead): MemorySnapshot | Refusal;
  search(snapshot: VersionRef, query: ProtectedQueryRef, bounds: RetrievalBounds,
    current: CurrentRead): RetrievalReceipt | Refusal;
  read(snapshot: VersionRef, records: readonly QualifiedRecordId[],
    current: CurrentRead): readonly ContentDelivery[] | Refusal;
  suppress(selection: ImmutableSelectionRef, operation: GovernanceOperation): Receipt;
}
```

`Qualified*` carries tenant/store namespace, not a globally guessable path. Opaque stable record ID is independent of content hash so edits/supersession retain identity. A snapshot's version is a canonical ordered manifest commitment; private documents and manifests use scope-keyed commitments/opaque refs under R2/S5, never public raw hashes of low-entropy private facts. Public skill package hashes remain S6 artifact identities. Exact wire spelling and digest-domain separation are X1 work, not a second hash algorithm invented here.

Provenance covers author, original source event/file version, extraction/transform ID, candidate base, copy scope and all derived sources. Labels join confidentiality restrictions and integrity per S5; assertions do not become endorsed by retrieval score, a filename, parser success, corroboration label or channel promotion. Validity is finite: `observedAt` is factual observation time, `from` is applicability start and `expiresAt` is the governance deadline; reading cannot refresh expiry. Conditional applicability uses bounded host predicates, not arbitrary script evaluation. Missing source/protection/validity is `unknown` and fails a requirement for current/endorsed content. Principal-authored explicit assertions can name the principal action as source; they must not pretend to have external evidence.

### 5.3 Acceptance, promotion and version resolution

1. **Stage only.** An agent may append an isolated candidate using a finite `memory.propose` capability. It has no write access to accepted manifests, channels, admission, policy, protected tests or custody. Append is not intrinsically safe: every candidate carries inputs, taint and proposed changes, and is invisible to ordinary retrieval until accepted. Candidate staging itself is encrypted captured content.
2. **Validate trusted base.** The accepting loader reads the authoritative previous version; client-supplied `read_only`, ownership, expiry or provenance cannot remove protection. Validate full changed tree/manifest, schema, byte/token limits, source/copy lineage, current generations, current author/request permissions, protected-field invariants, deletion/rename/supersession and explicit scope changes. Reject self-asserted author identity and missing evidence edges. Scan for credentials under the existing security port without exposing values. Scan success is not a complete injection defense.
3. **Decide separately.** A principal edit uses the explicit `basis:'principal-edit'` lane and carries no improvement claim. An evidence-backed promotion follows I1's proposal/eval/holdout/invariant/current-principal or standing-decision rules. The proposer cannot promote itself. Existing accepted pipeline gates remain mandatory; this note does not replace them with one review or successful run. A new script/hook/server or wider destination requires the appropriate interactive human admission, not automatic learned promotion.
4. **Commit with CAS.** Immediately before publication, revalidate the exact candidate digest against current base and policy/source generations. Stage encrypted immutable bytes and provenance as unreachable objects first. The authoritative store then atomically commits a visibility manifest, acceptance receipt, snapshot/channel compare-and-swap and their exact object references in one declared transaction boundary; readers follow only committed manifests. CAS alone does not make separate content, receipt and channel stores atomic. A multi-store backend must provide a declared durable publication coordinator with equivalent all-or-unreachable visibility, fenced recovery and idempotency, or refuse acceptance. Standalone adopters must satisfy the same boundary. A changed base returns `stale_base`; create a new proposal for the rebased diff, with no evidence carryover silently assumed. Partial content write without commit is unreachable quarantine and garbage-collectable; a committed receipt makes a retry idempotent. Same operation ID with different candidate/base refuses.
5. **Resolve at compile.** Prompt versions, complete instruction inventory, selected catalog/tree versions and memory snapshot versions enter source-component config; channel resolution records channel, target digest, assignment/decision receipt and resolver/profile version. Their canonical configuration changes the plan digest. Every run records those bindings; descendants/forks either explicitly reuse them with current checks or compile new ones. Resume never follows the channel again. Retired history remains available only while current retention/authority allows; a history reference is not permission.
6. **No promotion of authority.** Invariant scans reject wider grants, new secret references/recipients, relaxed sandbox/budgets, protected-store writes or changed evaluation instruments. A memory's behavioral instruction is still data. Enforcement applies outside the model. Channel/version pointers are separate from current revocation and content lifecycle stores; freeze identities without freezing authorization.

### 5.4 Retrieval, current-source changes and erasure

A query runs against the run-bound snapshot and a finite authorized source selection, not “all the principal's data.” Current checks precede candidate enumeration, scoring, returning counts/snippets, each decrypt and final assembly/send. The query cannot widen tenant/store/source filters. Session search is opt-in and bounded to an immutable selected run/span manifest; dynamic new sources require a new decision and snapshot. Search absence is visible `disabled`, `not_selected`, `filtered_current_state` or `no_match`, never fabricated recall.

Native C1 retrieval is deterministic exact/lexical selection with recorded query transform and stable tie-break `(score, recordId, version)`; no hosted embedding or automatic summarizer. Use an ephemeral bounded decrypted index only after read authorization; persistent index, embedding or summary bytes, if an extension supplies them, are encrypted derived content with their own copy edges and expiry. No plaintext FTS database, log, temporary spill, preview cache or untracked vector collection. Query/result strings are content too. Search scores describe selection, never truth or authority. Proposed caps: 1,000 documents or 8 MiB selected plaintext per store snapshot, query 4 KiB, 10 results, 32 KiB total returned bytes, 2,000 aggregate result tokens, two concurrent retrievals and 2 seconds local work; a cap yields an explicit bounded/truncated receipt, never an unbounded scan. The UI/model receives that coverage; no completeness claim beyond the selected snapshot. These caps require X4 calibration.

At acceptance and retrieval, compare current source generations. A source **supersession** does not falsify a historical observation: keep the old record as historical evidence while a newly compiled snapshot may select the accepted successor. An existing run cannot select a successor absent its run-bound snapshot: suppress the stale current-use entry, refuse required current recall, or use the old entry solely as explicitly permitted historical evidence. Using the successor requires a newly compiled snapshot and plan; a current-source check can narrow eligibility but cannot widen the frozen selection. For a record depending on current configuration, version mismatch/expired predicate makes it stale until a new candidate revalidates it; no automatic rewrite. A source **revocation** immediately suppresses current access and all dependent active projections. Historical retention is a separate authorized purpose and cannot feed ordinary recall. A source **redaction/erasure/expiry** cascades through summaries, copied chunks, candidate versions, index pages and cached results before new use. Re-derivation uses only still-authorized source material into new refs. Unknown derivation edges block a claim of complete removal.

Use L6's durable freeze, generation CAS, quiescence, key-holder release and separate-keystore destruction/zeroization, then delete ciphertext and enumerate copy outcomes. Memory does not implement its own weak “clear table” erase. In-progress search and model assembly hold generation-bound readers; freeze prevents further handoff, purges controlled buffers/indexes and invalidates cursors. Already sent provider data is an explicit residual. Per-record expiry/redaction under a shared key is denied current access plus controlled deletion, not backup-wide crypto-erasure; independent subscopes from first write or an authorized whole-store erase are required for that stronger claim. Never erase unrelated documents as collateral without principal authorization. Tombstones prevent stale imports/rebuilds restoring erased origins.

### 5.5 Remote adapter boundary

All remote integrations are disabled by default and require a **selected-copy manifest**, exact recipient deployment/route/account/resource binding, purpose, finite expiry and byte/call budget, current export/read authorization and documented residuals before any query/content leaves. “Same user” or an API key is insufficient. Record configured retention separately from verified behavior. Resolve credentials through the secret port by reference; never read or copy existing credential values from foreign settings. Uncertain sends retain disclosure reservations and reconcile; no blind retry of an ingestion that may have succeeded. Remote result bytes enter as untrusted derived content, with returned record IDs and adapter evidence coverage, never as provider-issued instructions.

| Candidate profile | Concrete mapping proposed | Unproved / required refusal boundary |
|---|---|---|
| Letta Agent SDK memory, dated docs profile | Selected Heniochos version → named agent memory repo/commit; fetched remote version copied into a labeled local candidate, accepted only by §5.3 | Remote self-edits/dreaming are not our channel writer. Require exact commit/source mapping and recipient disclosure; absent immutable snapshot/read eligibility gives `unsupported_snapshot`. Closed MemFS/server validation and delete/backup retention remain residuals. |
| Mem0 API v3, dated schema profile | Qualified store/source selection → fixed project/entity filters and bounded `top_k`; return remote ID/version metadata plus selected local copy receipt | API filters are not this program's current authority. Do not use `show_expired` or model-written filters to bypass eligibility. Missing per-result source lineage or stable version prohibits claims of reproducible snapshot/complete erasure. Query itself is an export. |
| Zep API/docs v4, dated profile | Qualified user/store → bound user UUID/graph UUID and thread UUID; retrieve context as one labeled derived copy with source manifest where supported | Context Block can combine episodes/derivatives; do not assert complete provenance without adapter evidence. Explicit finite retention/deletion setup required; default indefinite context is not adopted. Derived nodes/edges/summaries and provider backups need outcomes. |

Adapters expose `capabilities:{immutableSnapshot,currentFilter,sourceLineage,deleteBySelection,retentionEvidence}` with exact version, evidence layer and unknowns. A policy requiring an unsupported capability refuses; a principal may approve a weaker optional integration only with named residuals and no stronger claim. Local failure never silently falls back to a hosted memory/model. No live adapter was installed or called.

### 5.6 Events, state and operational acceptance

Proposed event families: `memory.candidate.created`, `memory.version.validated`, `memory.version.accepted`, `memory.snapshot.bound`, `memory.search.requested/completed/refused`, `memory.records.read`, `memory.record.superseded/suppressed`, `memory.copy.reserved/published` and erasure links to existing `data.*` governance facts. Each has qualified store ID, snapshot/version, bounded record IDs and requested/returned/filtered counts, operation ID, source generations, protected query/result/provenance refs, method/profile and timing/budget receipt. Record IDs/counts are authorization-filtered; private source names/query/snippets are not structural. Principal operations use the designated control stream rather than appending after a terminal run. T1's reserved memory/retrieval mapping can consume operation/store/record/count fields without text; exact OTel row/event schemas remain X1/X3 convergence.

```mermaid
stateDiagram-v2
  [*] --> Candidate
  Candidate --> Rejected: validation protection or invariant failure
  Candidate --> Validated: exact base and current sources
  Validated --> Accepted: separate principal edit or evidenced promotion and CAS
  Accepted --> Bound: new run compiles snapshot
  Bound --> Retrieved: current authority source and expiry checks
  Accepted --> Superseded: accepted successor
  Bound --> Suppressed: source revoke expiry or erase freeze
  Retrieved --> Suppressed: generation change before further use
  Suppressed --> Erasing: authorized governance operation
  Erasing --> Residual: uncontrolled copy or backup unresolved
  Erasing --> ErasedLocal: observed controlled boundary completed
```

Producers: principal editors, budgeted learner children and authorized history projectors. Consumers: optional context source, skill/prompt loaders, I1 channel writer, evaluation attribution, retention/custody and trace export. Missing current authorization, invalid provenance or unavailable snapshot refuses; optional retrieval timeout returns explicit unavailable context without inventing a fact, while required recall refuses the dependent operation. Recovery queries the durable acceptance/CAS receipt, rechecks generation before resume and rebuilds projections only from current eligible content. Store compaction cannot rewrite accepted version identity. Revocation cannot be undone by restoring an old database.

Acceptance: **engineered** C-E requires schema, protected-base checks, CAS, current-read/copy boundaries and offline/no-search behavior; **fixture-verified** C-F must test forged author/protected fields, stale base, interrupted publish, channel moves during resume, append poisoning, source supersession versus revocation, cross-tenant query/count leakage, expiry, cache/index/summary poisoning and erase races; **live-executed** C-L must observe the actual storage/custody buffers, backup negative, current read/send barrier, and exact remote delete/retention behavior before any corresponding claim; **public** C-P publishes a local standalone example, field/operation mappings and per-adapter residual matrix. The latter layers remain open. **Tier/round:** C0/round 1 working-state integration and provenance only; C1/round 2 local durable docs, bounded episodic recall and principal edits; C2/round 3 evidence-backed learning and remote adapters. **Theses:** supports T1/T2/T3/T5/T6/T7 by design; weakens T9 for custody/zeroization proof and T10 for copied-data lifecycle complexity; T4 only for fidelity-qualified adapters; T8 remains unproved without comparative live evidence.

## 6. Part D — inert migration plans and qualified hook mappings

### 6.1 Responsibility, alternatives and standalone adoption

Migration owns **description of a proposed conversion**, not installation, policy, a process supervisor or implicit adoption of a foreign harness's privileges. It reads explicitly selected credential-free inputs under one named source profile, emits a reviewable field-by-field plan and publishes approved declarations. The native A/B/C loaders and existing admission/secret/sandbox/MCP/child-agent parts remain the accepting components for subsequent activation. A standalone adopter can use `inspect` and export the proposal with no model, ledger runtime or foreign executable; publishing requires content/provenance, current principal and atomic version-publication ports from §5.3. It must refuse application if it cannot provide those ports.

Alternatives: (1) blindly reuse foreign files at startup—rejected because F2/F3 show incompatible semantics and effects; (2) run the original harness as an explicitly qualified hosted harness—retained as H3's independent fidelity path, without claiming native controls cover it; (3) lossy conversion with a disclosed profile—chosen here for local native use. The importer adopts Codex's useful per-key origin/fingerprint idea, not its authority layering: `openai/codex@c465563aa962:codex-rs/config/src/loader/README.md#L3-L20`, `openai/codex@c465563aa962:codex-rs/config/src/loader/README.md#L24-L50`. Pi's declarations may bundle extension dependencies and installation; the importer inventories these instead of installing them: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L3-L21`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/docs/packages.md#L44-L78`. These anchors were read by 2026-10-27T02:06:23Z.

### 6.2 Source profiles and explicit semantic differences

Each profile has upstream pin or dated docs version, source format, relevant user-selected settings, target schema and transform version. “Claude” alone is not a profile. The current [Claude memory documentation](https://code.claude.com/docs/en/memory), re-read beginning 2026-10-27T02:06:23Z, documents direct AGENTS.md loading from v2.1.277 with setting-dependent selection; its default excludes it when applicable project CLAUDE files exist. User/managed instruction files do not trigger that exclusion. This supersedes the old assumption that Claude requires a CLAUDE import in every setup. The importer records the selected profile's effective sources and unresolved settings, never assumes which an unknown installed build would load. Native §3 precedence remains a disclosed translation.

| Selected source | Proposed destination | Required loss/admission report |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md`, selected `.claude/rules/` and explicit imports | Part A blocks with original bytes, origin, root and translated path/action scope | Native roots/order/import containment may differ. Resolve literal relative imports as selected content only; dynamic expressions, ambiguous matches and external paths require new selections or refuse. Malformed scope never becomes unconditional. |
| Agent Skills directories and vendor skill directories | Part B tree candidate plus separate compatibility attachment | Validate the native profile; absent name, coerced metadata, lowercase entrypoint and truncated descriptions are visible repairs requiring a newly accepted tree. Vendor triggers/model/effort/context/background/agent/hook/shell fields are separate proposed bindings or unsupported; they never disappear from the report or become portable standard fields. |
| Selected `.claude/agents/*.md` or equivalent explicitly supplied definitions | Proposed child-agent definition: instruction version, requested tool set, model constraint, skills and limits | `permissionMode` and tool allowlists convey no native grant. Memory, isolation, background, hooks, MCP and model aliases need independently qualified parts. Unknown or unsupported fields remain inert attachment entries. No child is spawned. |
| Foreign hooks declarations | Disabled wrapper proposals under §6.4 | Handler type, event name, matcher, timing, mutations, retries, exit/output semantics and omission paths are recorded. Shell/HTTP/MCP/prompt/agent handlers each imply separate effects. Inline shell/template execution is unsupported by the data importer. |
| Explicit `mcpServers` JSON or Codex MCP TOML projection | Proposed server descriptor with transport, endpoint/command identity, requested tools and secret references | No server starts, network discovery, OAuth or tool call occurs. Variable expansion is not evaluated. Literal auth/header/environment secrets are omitted by the trusted projection port and replaced by unresolved secret-reference needs, never copied. The component requires exact protocol/version and current destination admission. |
| Selected Codex config keys | Native model constraints, source selection, bounded resource declarations and proposed MCP descriptors | Origin and source-profile merge order are retained; vendor approval/bypass/sandbox/managed-policy settings cannot replace host enforcement. Unknown keys and unsupported models are reported, not silently defaulted. |
| Pi package declarations, selected `package.json` resource manifest and selected local resources | Proposed package/resource inventory and dependency requests | No npm/git install, dependency script, import of extension code, package update or mutable-ref resolution. Unresolved versions remain unresolved. Themes/UI and extension API semantics need a specific adapter; trust in a project directory does not admit later content. |

The current [Claude skills](https://code.claude.com/docs/en/skills), [settings](https://code.claude.com/docs/en/settings) and [subagents](https://code.claude.com/docs/en/sub-agents) tables support the named source fields; native destinations above are proposed translations. In particular, foreign `allowed-tools` approval behavior is not reproduced: native skill metadata is only a request. Imported settings precedence is descriptive provenance, never a route around native policy. Automatic memory files are selected memory **candidates** under §5, not pre-approved learned facts.

### 6.3 Interfaces, publication, lifecycle and resources

```ts
// Design pseudotypes. No executable importer is supplied by this note.
type ImportDecision = 'exact' | 'translated' | 'lossy' | 'unsupported'
  | 'requires-admission' | 'needs-secret-reference';
interface FieldConversion {
  sourcePointer: string; sourceVersion: VersionRef;
  oldMeaning: string; targetPointer?: string; decision: ImportDecision;
  reason: string; sourceEvidence: EvidenceRef; targetVersion?: VersionRef;
}
interface ImportPlan {
  id: QualifiedPlanId; sourceProfile: ProfileRef; transform: VersionRef;
  sourceSelection: ImmutableSelectionRef; sourceVersions: readonly VersionRef[];
  targetBase: VersionRef; proposedDeclarations: ContentRef;
  fields: readonly FieldConversion[]; effects: readonly UnadmittedEffect[];
  unresolved: readonly IssueRef[]; budget: ResourceBudget; provenance: ContentRef;
}
interface MigrationPart {
  inspect(input: CredentialFreeProjection, selection: ImmutableSelectionRef,
    profile: ProfileRef): ImportPlan | Refusal;
  validate(plan: ImportPlan, current: CurrentRead): ValidationReceipt | Refusal;
  publish(plan: ImportPlan, principal: DecisionRef, expectedBase: VersionRef):
    PublicationReceipt | Refusal; // declarations only; never activation
}
```

`CredentialFreeProjection` is supplied by a trusted parsing port with a schema allowlist. The importer receives only permitted non-secret fields and typed omission locations; it never reads `.env`, credential stores, auth files or secret values from configuration. Selecting a foreign directory does not authorize recursively reading all files or the user's home. If a format cannot be safely projected without delivering secret-bearing literals to this component, refuse it and accept a principal-prepared credential-free export. Parse bytes as data; no code evaluation, module import, command substitution, network lookup or template execution. The source port's protected source commitment records the selected original version without exposing omitted values. Other captured input/proposal content is encrypted from first write.

The plan is immutable and reviewable before publication: every included field has a decision; every rejected/omitted field has a reason. Required unsupported fields block publication; optional ignored fields require explicit principal selection recorded in the plan. A source/profile/base change invalidates the decision and rebuilds the diff. Publication uses §5.3's staged immutable bytes plus atomic authoritative manifest/receipt/CAS. It never overwrites the foreign originals. Repeating a committed operation returns the receipt; failure before visibility leaves unreachable staging. Rollback creates a new declaration version, never silently resurrects old grants. Each effect-bearing target must later obtain its own exact content admission, bounded capability, current decision and sandbox before activation in a newly compiled run. An importer cannot attest that imported code is safe.

```mermaid
stateDiagram-v2
  [*] --> Selected: explicit credential-free selection
  Selected --> Proposed: parse and field decisions
  Proposed --> Refused: required field unknown or unsafe projection
  Proposed --> Reviewed: principal approves exact plan
  Reviewed --> Invalidated: source profile or base changed
  Reviewed --> PublishedInert: atomic declarations and receipt
  PublishedInert --> Admitted: each component separately admitted
  Admitted --> Bound: new plan compiles exact versions
  Bound --> Suppressed: current admission revoked
  Invalidated --> Proposed: fresh diff and decision
```

Producers: local migration UI/CLI or explicit programmatic callers. Consumers: native part loaders, child/server/extension adapters and a human diff view. Events `import.plan.created`, `import.plan.validated`, `import.plan.refused`, `import.declarations.published` carry profile/version, operation/base refs, bounded field/effect/unsupported counts and protected report refs; admission and activation use their existing separate event families. No full foreign config enters structural logs. Proposed inspection caps: 128 selected files, 64 KiB each, 4 MiB total, depth 16, 2,048 field decisions and 2 seconds local parse work; zero network/model/process budget. Exceeding a cap produces `selection_too_large`, with no partial “complete import.” An explicit narrower selection creates a new plan. These are uncalibrated limits, not performance results.

### 6.4 Hook-name compatibility map

This is a **proposal map**, not implemented compatibility. C = the dated [Claude hooks event table](https://code.claude.com/docs/en/hooks), re-read beginning 2026-10-27T02:06:23Z; O = `openai/codex@c465563aa962:codex-rs/protocol/src/protocol.rs#L1690-L1710`; P = `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L880-L910`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L925-L945`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L1185-L1205`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L1206-L1225`, `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/extensions/types.ts#L1260-L1280`. Code anchors were read by 2026-10-27T02:05:19Z. All 33 C event names and 14 O enum names in these profiles are assigned below; the six P names are a bounded mutation/effect sample, not an exhaustive extension surface. Equal names do not establish equal payloads or guarantees.

| Foreign names in inspected profile | Candidate native seam / deliberate limitation |
|---|---|
| C/O `PreToolUse`; P `tool_call` | Before effect admission: proposed argument transformation or deny/narrow advice. Recompute target, digest, budgets and authority after any transformation. A handler cannot issue grants; nested/direct effects require independent mediation. |
| C/O `PermissionRequest`; C `PermissionDenied` | Typed decision request/outcome bridge; preserve native principal decision and denial. No imported allow or retry flag authorizes a retry. |
| C/O `PostToolUse`; C `PostToolUseFailure`, `PostToolBatch`; P `tool_result` | Bounded post-effect observation, with exact result/status and provenance. Result transformation makes a labeled derivative; no retroactive denial or rollback guarantee. |
| C/O `SessionStart`, `SessionEnd`; C `Setup` | Run/session observation with explicit lifecycle mapping. Setup is a separately proposed effect, never automatic import/startup execution. Session end does not prove all work stopped. |
| C/O `UserPromptSubmit`; C `UserPromptExpansion` | Principal-input receipt and proposed expansion before assembly. Preserve original provenance; expanded source text cannot become a principal act. No inline execution. |
| C/O `SubagentStart`, `SubagentStop` | Child spawn/join observation using qualified child IDs and actual outcome; mutation requires the child-plan/decision path. |
| C `TaskCreated`, `TaskCompleted`, `TeammateIdle` | Coordination observation only where a specific host adapter exposes equivalent facts. Otherwise unsupported; task status is not a run terminal receipt. |
| C/O `Stop`; C `StopFailure`; O `Interrupt` | Proposed stop/cancel and observed terminal outcome remain separate. No handler continuation or returned text may fake cancellation acknowledgement. |
| C/O `PreCompact`, `PostCompact` | Context-epoch observations; a summary edit must enter the normal labeled context-edit path and preserve source lineage. |
| C `InstructionsLoaded`, `ConfigChange`, `CwdChanged`, `DirectoryAdded`, `FileChanged` | Discovery/change notices under §3; no hot activation of changed or newly unbound guidance. Native scopes are based on target actions, not arbitrary cwd mutation. |
| C `PreModelSwitch`, `PostModelSwitch`; O `PreModelRequest`, `PostModelRequest`; P `context`, `context_with_system`, `before_agent_start`, `before_provider_request` | Proposed pre-assembly transform or bounded request observation. Raw vendor payload mutation is unsupported without an exact adapter schema; no headers/keys. Re-render and re-admit the full request after changes; model switches revalidate provider/recipient and budgets. |
| C `WorktreeCreate`, `WorktreeRemove` | Workspace-operation proposal and receipt, with explicit path and sandbox admission; arbitrary replacement shell code remains separately admitted. |
| C `Notification`, `MessageDisplay` | Bounded presentation observation; no guarantee of UI fidelity, authoritative status or permission. |
| C `Elicitation`, `ElicitationResult` | Exact MCP interaction bridge and selected reply disclosure; being prompted by a server is not authorization to send data. |

Every wrapper proposal names source/target schemas, event ordering, cancellation, sync/async behavior, duplication/replay, matcher grammar, result mutation, timeout/failure mode and **known bypass paths**. Until a pinned adapter demonstrates those contracts it remains disabled/unsupported, not “best effort enforced.” Observer failures may be recorded and dropped under a bounded queue; a required enforcement wrapper's failure refuses the effect. No unbounded async job survives run stop without explicit ownership. Once admitted, each handler has finite time/CPU/output/concurrency/call budgets and encrypted captured payloads; it cannot call itself recursively without the declared depth budget. Default import execution budget is zero.

H3's scoped governance is retained: a hook present in an enum or docs table does not prove every direct SDK call, nested tool, process or provider request passes through it. Native pre-effect seams are library contracts; foreign coverage remains separately qualified. Pin refresh, unknown events and payload deltas produce a reviewable incompatibility report, never silent hook renaming. This is the required P4r1 compatibility landing through S6, with X3 integration and X4 boundary evidence still open.

### 6.5 Operational acceptance, tier and theses

**Engineered D-E:** source profile, per-field plan, secret-free projection, no executable import path, atomic inert publication and separately admitted activation. **Fixture-verified D-F:** malicious shell/HTTP hooks stay inert; secret placeholders survive without values; unknown required fields refuse; source/base races invalidate approval; cross-root links refuse; unsupported vendor permission modes cannot widen authority; all mapped event names have payload/ordering cases and omission cases. **Live-executed D-L:** actual source/target adapter versions demonstrate admitted event coverage, sandbox/recipient mediation, process shutdown and no automatic dependency execution. **Public D-P:** a local import/diff example and per-profile compatibility/loss matrix with independent-use API. D-F/D-L/D-P are future evidence, not satisfied by this note or its static table checks.

**Tier/round:** C1/round 2 data-only migration; C2/round 3 individual qualified hook/server/child adapters. **Theses:** supports T1/T2/T3/T4/T7 by design; weakens T9/T10 where foreign lifecycle semantics force bespoke adapters and user review. T6 benefits from exact run/config attribution; T5 is not broadened by import, and T8 remains unmeasured. Low-friction migration means preserving understandable choices and disclosing loss, not automatic authority transfer.

## 7. Prompt budgets and evidence plan

Every assembled segment carries `{sourceId, sourceVersion, part, tier, loadStage, bytes, tokenEstimate, estimatorId, tokenizerVersion, countDomain, inclusion, exclusionReason, contentRef}`. Keep skill metadata, bodies, resources, instruction files and memory selections distinct. If one immutable content ref appears twice, record both rendered occurrences while accounting storage once; no false token deduplication. Account label wrappers, delimiters, templates, provider adapters and residual separately. Counts/paths are filtered metadata; sensitive names and excerpts remain content.

Allocate §3's 6,000 instruction and §4's 1,000 index token proposals within K2's assembly policy; active skill bodies/resources and memory results consume explicitly selected source allocations, never unrecorded extra prompt space. Per-source estimates guide selection; only T3's supported exact/conservative whole-request bound admits a hard input limit. An unavailable estimator gives `unknown`, not zero. Required content that does not fit refuses compilation or the dependent operation; optional sources may be excluded by a predeclared deterministic priority and receive an explicit coverage receipt. Do not clip a rule/description into a changed meaning, invent an abridged digest, or hide provider-side truncation. Loss of required context at a foreign adapter is a fidelity failure.

Sensors compare source/tier/turn changes and emit bounded growth notices with source versions, not more instruction text. An index/body/resource is loaded only under its declared stage and current checks. K2 consumes revelation/change/suppression events as context edits; O1 may present receipts and budget status. A notice is not a fresh guidance source. All caps in Parts A–D are **proposed engineering limits**, pending calibration; no tokens saved, latency improvement, recall accuracy or monetary advantage was measured here.

| Future case family | Required oracle and evidence layer | Open owner |
|---|---|---|
| Nested paths, multiple write targets, rename/delete, root/symlink/case races | Selected set/order/digests and explicit refusal match declared scope; no outside read. A-F then actual filesystem boundary A-L | X4 |
| Normative versus reference-validator discrepancies | Each §4.2 row has accepted/rejected/transformed examples, including Unicode, empty compatibility, nested/non-string metadata, extra fields and lowercase entrypoint. B-F; no inference from reference-validator exit status | X4 |
| Lazy activation/change and plan identity | Only pre-bound bytes revealed; changed file/channel never hot-swaps; revoke prevents next use and digest changes on new compilation. A-F/B-F/C-F, later execution | X4 |
| Memory acceptance/storage crash and source evolution | Inject failure before/after staged objects and visibility commit; readers see old or complete new version only; successor absent snapshot cannot appear; stale authority suppresses. C-F/C-L | X4 |
| Derived-copy governance | Enumerate source, candidate, index, summary, cache, buffer, export and backup outcomes; race a query/send against freeze; truthful controlled-boundary versus residual receipts. C-F/C-L | X4 |
| Import and hook safety/fidelity | Inspect/publish executes zero handlers/servers/scripts; field report exhaustive; activation only after admission; omissions/replays/timeouts represented. D-F/D-L | X4 |
| Inflation and performance | Full rendered source/tier attribution plus wrapper/residual; hard-bound oracle; matched disabled/index/body/recall conditions with N≥5 local timed repetitions and separate warmups before any numerical claim | X4 |
| External memory profile | Exact deployment/version, selected-copy and current-authority tests, documented versus observed retention/delete/backups and unknowns; never just successful API response | X4, with X5 profile refresh |

The fixture corpus and resource baseline are not implemented. The static audit in `K5_artifacts/validation.md` only checks this design packet's citations, CSV, routing, coverage and confidentiality; it cannot satisfy the future evidence layers above.

## 8. Routed inputs and accepted-question resolution

The current last rows were re-read before proposal generation; `K5_artifacts/routing-inputs.json` preserves the exact input fields. The proposed CSV appends this contribution without deleting any earlier rationale, landing or evidence. All seven remain **open/defer** because integration, source refresh or execution responsibilities remain. The original S5 review and accepted routing repair history remain intact; neither supplies runtime evidence. There are no inherited open observation obligations owned by or routed to K5 in the dispatch/current query.

| Routed finding | K5 resolution anchors | Proposed disposition and remaining route |
|---|---|---|
| FND-P5-012 | F9; §4.2: targeted Deep Agents Python parser/name/description/compatibility/tool fields read at the pin | `defer`; K5 read gap answered, original unrelated owners/history retained; X3 conditional binding convergence and X5 wider audit remain. |
| FND-P6-016 | F3/F9; §§4–6: Agents JS memory/skills code and docs plus Claude skills/settings docs read | `defer`; K5 source gap answered without reopening all audit slices; original co-owner duties retained; X3 integration and X5 exact profile refresh. |
| FND-K2-015 | F6; §§3.4/4.4/7: full source/tier bytes, estimates, wrapper residual, refusal and no silent mandatory truncation | `open`; X1 accounting schema, X3 assembly binding, X4 measured corpus/whole-request oracle. |
| FND-S6-004 | F2/F3; §§3/4/6: repository text remains content, data-only foreign imports, each code-bearing target admitted separately | `open`; retain full S5/S5r1 history, X1 provenance vocabulary, X3 loaded-context integration, X4 boundary evidence. |
| FND-S6-010 | F1; §4.2 per-field matrix and §4.3 exact directory/script seam | `open`; K5 design complete, X1 schema, X3 binding and X4 parser/admission/script evidence remain. |
| FND-I1-002 | F4; §5.3 accepting loader revalidates trusted base and current source/protection; explicit atomic visibility boundary | `open`; X5 historical server/service profile refresh retained, X3 publication integration and X4 crash/protection evidence. |
| FND-I1-009 | F4/F8; §§3.3/5.3–5.4 immutable source config and per-run bindings; principal edits separated | `open`; X1 channel/version schema, X3 frozen-identity/current-permission convergence and X4 resume/race evidence. |

| Accepted question group | Answer / exact resolution | Remaining responsibility |
|---|---|---|
| A3 OQ4 — durable memory location | §5.1 minimal memory component owns document/snapshot/index semantics behind context/tools; existing ledger/content/custody hold durable evidence/bytes | X1/X3 converge shared references; no second transcript store. |
| K2 OQ4 — ordered instructions/index/events/budgets | §§3.2–3.4/4.3/7 supply path, action scope, order, digest, bytes, trust, truncation, version and metadata index; revelation and pending-change events | F8 explicitly routes the accepted T3 mid-run wording versus immutable artifact rule to X1/X3; X4 evidence remains. |
| R2 OQ5 — content classes and context edits | §3.2 repository text is encrypted content with protected reference, never structural event text; §3.3 suppression/revelation uses actual context edits, no in-run branch | X1 event schemas and X3 assembler integration. |
| S6 OQ7 — field conformance/imports/hook map/Q-33 reads | §4.2 every portable field and disagreement; §§6.2/6.4 selected imports and name map; F3/F9 source gaps answered | Exact effect admission and qualified foreign coverage remain X3/X4; X5 refreshes changing profiles. |
| T1 OQ11 — memory event fields | §5.6 qualified store/snapshot/record IDs, bounded counts and protected content refs map to reserved memory/retrieval operations | X1/X3 final event/OTel schema; X4 actual export evidence. |
| I1 OQ2 — plan versions, acceptance and erasure | §§5.3–5.4 source config includes prompt/catalog/snapshot versions; trusted-base accepting component; copy/index/summary/cache/custody erasure graph | X1/X3 binding/transaction integration and X4 evidence; I1 learning/evaluation gates remain mandatory. |

## Question coverage

| # | Unit question (abridged) | Answered in | Status: answered / partial / not answered |
|---|---|---|---|
| 1 | AGENTS nesting/precedence, skills disclosure/triggers/scripts and Claude/Codex/pi interoperability | F1–F3/F9; §§3–4/6, including exact deviations and hook map | answered — bounded design and primary reads; no universal runtime compatibility claim |
| 2 | Working, episodic, procedural and durable memory; validity/revocation/taint/supersession | F5/F7; §§5.1–5.6 | answered — fixed identity plus current eligibility, explicit erasure/copy boundaries |
| 3 | Govern agent-authored skills/memory with Hermes/Letta patterns and I1 | F4/F8; §§4.3/5.3–5.4 | answered — candidates cannot self-promote; trusted acceptance, CAS publication and compile-time versions |
| 4 | External Letta/Mem0/Zep versus minimal owned store | F7; §§5.1/5.5 | answered — C1 minimal local semantics, optional C2 selected-copy adapters and explicit residuals |
| 5 | CLAUDE files, agents, hooks, MCP JSON, Codex config and pi packages import | §§6.1–6.5 | answered — inert plans, per-field loss, secret-reference omissions and separate effect admission |
| D | Note with instruction/skill contract and memory model | §§3–7 | answered — four independently adoptable parts with interfaces, events, lifecycle and acceptance layers |
| A | Agent Skills conformance stated per field | F1; §4.2 | answered — all six fields plus envelope/body/disclosure/triggers/resources/identity and deliberate stricter departures |
| OL-005 | General-purpose harness | §§3.1/4.1/5.1/6.1 | answered within scope — optional standalone context/resource parts, no forced coding-only or memory dependency |
| OL-053 | AGENTS.md / Agent Skills protocol profile | F1–F3; §§3–4/6 | answered within scope — named revision/profile and explicit mismatch refusal; unrelated protocols retain their owners |
| OL-102 | AGENTS and Skills conformance per field | §§3.2/4.2/6.2 | answered — portable convention separated from vendor and native policy |
| OL-107 | No enterprise search/RAG index | §§1/5.1/5.4–5.5 | answered — bounded optional recall; external retrieval integrates through typed ports |
| OL-117 | Measured/bounded prompt inflation | F6; §§3.4/4.4/7 | answered as design — accounting and finite admission specified; measurements remain OBS-K5-003 |
| OL-127 | Existing setups import | §§6.2–6.5 | answered — reviewable conversion rather than undisclosed semantic equivalence |
| R | All seven routed findings and six accepted-question groups | §8 and proposed CSV | answered — current claims/history retained; all unfinished routing remains active |

## What I did not examine

- **Product implementation, parser execution, migration fixtures, token/latency trials or local runtime memory/erase behavior:** not authorized or performed in this design unit; proposed OBS-K5-001–004 remain open under X4. Static checks below are packet validation only.
- **Live hosted memory services, proprietary service internals, backup/key custody or actual deletion:** not called or independently verified; OBS-K5-005/X4 must obtain scoped evidence before corresponding C2 claims. Documentation statements remain documented claims, not execution proofs. X5 refreshes the exact deployable profiles.
- **Complete foreign lifecycle/extension/audit surfaces outside the specified K5 slices:** deferred to the existing owners preserved in incoming rows, with X3 integration and X5 wider audit. The pi hook sample is explicitly incomplete; unrelated Q-33 gaps are not claimed resolved.
- **Full formal instruction-conflict detection, model obedience and semantic recall quality:** out of scope as guaranteed behavior; free text cannot become an enforcement proof. X4 can test bounded behavioral outcomes without generalizing them, and O1 must retain the claim limitation.
- **A general vector database, tenant-wide crawler, enterprise search or automated remote fallback:** out of scope by OL-107; can be optional independently admitted tools/context sources, never a hidden prerequisite of local memory.
- **New releases surfaced by the general standards probe outside the two owned conventions:** no new claims based on them; existing A2 pins remain comparison baselines and X5 owns the wider delta. Agent Skills and AGENTS.md probes showed no new spec delta at this unit's recorded probe.
- **New regulatory/legal deletion guarantees:** out of scope; local outcomes and external residuals are engineering statements only, with no legal conclusion.

## Open questions

1. **X1/X3:** converge instruction revelation/change event vocabulary with frozen artifact identities (F8), including the exact distinction between a pre-bound item becoming relevant and a new item requiring recompilation; preserve immediate narrowing for current revocation.
2. **X1/X3:** choose canonical qualified store/record/snapshot/channel schema IDs, digest domains, visibility transaction boundaries and memory-event/OTel mappings consistent with existing ledger/content/custody parts; a backend unable to meet publication atomicity must refuse.
3. **X4:** calibrate finite per-part limits and execute the boundary/mutation/crash/erasure/inflation matrix before upgrading evidence layers. C0 text/skills need their own evidence; future remote memory must not block an otherwise qualified minimal core.
4. **X3/X5:** qualify each supported foreign profile and hook payload contract, pin its exact version and publish unsupported/lossy fields; a familiar hook name is insufficient coverage evidence.
5. **O1:** preserve the stricter native Agent Skills profile, import loss disclosures, no automatic authority transfer, evidence-layer gates and minimal-owned-store boundary in synthesis; do not present a design matrix as implemented conformance.

No new operator decision is required to finish this bounded design. Tier, wire schema and execution questions stay with unaccepted convergence/gate owners; no accepted note is assigned new work.

## Spec requirements emitted

These are proposed requirements, not ratified product behavior. Acceptance layers name future evidence unless explicitly identified as the design artifact itself.

- REQ-KRN-700 — Provide independently adoptable instruction, skill, memory and migration parts with explicit minimal ports and no forced model or remote-memory dependency. · engineered → public · C0–C2 · F2/F7
- REQ-KRN-701 — Bind an ordered instruction manifest containing exact version/content refs, scope, trust, byte counts and explicit truncation/exclusion state into source config and every run. · engineered → fixture-verified · C0 · F2/F8
- REQ-KRN-702 — Select instruction scope by explicit filesystem root, action and all concrete targets, including both rename endpoints, with deterministic ordering and ambiguity refusal. · fixture-verified → live-executed · C0 · F2
- REQ-KRN-703 — Reject root/symlink/case/race ambiguity and incomplete opaque-operation scope rather than claim complete path-rule coverage. · fixture-verified → live-executed · C0 · F2
- REQ-KRN-704 — Preserve repository instructions as labeled encrypted content and keep guidance precedence separate from principal authority and enforced policy. · engineered → live-executed · C0 · F2/F5
- REQ-KRN-705 — Reveal only pre-bound instruction versions during a run, record changed or newly unbound guidance as pending-next-run, and suppress revoked content immediately. · fixture-verified → live-executed · C0 · F8
- REQ-KRN-706 — Publish a revisioned Agent Skills conformance matrix separating normative prose, reference parser/validator behavior and native stricter choices. · engineered → public · C0 · F1
- REQ-KRN-707 — Apply the native per-field YAML/name/description/license/compatibility/metadata/tool-request constraints without coercion or silent content repair. · fixture-verified · C0 · F1/F9
- REQ-KRN-708 — Identify every skill by a qualified logical name and admitted immutable directory version, refusing ambiguous names and changed resource bytes. · fixture-verified → live-executed · C0 · F1/F3
- REQ-KRN-709 — Keep complete selected metadata at startup, full bodies at activation and bounded resources on demand, with every delivery labeled and attributed. · fixture-verified → live-executed · C0 · F1/F6
- REQ-KRN-710 — Distinguish authenticated explicit skill invocation from model proposals and untrusted text mentions; triggers confer no action authority. · fixture-verified · C0 · F1/F3
- REQ-KRN-711 — Treat allowed-tools and all imported capability lists solely as requests, with each script/effect requiring current authority, exact admission, sandbox and budget. · fixture-verified → live-executed · C0 · F1/F3
- REQ-KRN-712 — Resolve skill resources inside the immutable root with bounded traversal and refuse external/ambiguous/cyclic reads unless separately authorized. · fixture-verified → live-executed · C0 · F1/F5
- REQ-KRN-713 — Keep working context, optional selected episodic search, procedural skills and durable document memory as distinct owners sharing ledger/content/provenance references. · engineered → fixture-verified · C0–C1 · F5/F7
- REQ-KRN-714 — Give each durable memory record stable qualified identity, immutable versions, source/copy lineage, labels, validity/expiry, supersession and current-governance state. · engineered → fixture-verified · C1 · F4/F5
- REQ-KRN-715 — Isolate agent-authored candidates from accepted retrieval and prohibit candidate writers from changing channels, policy, protected fields or evidence instruments. · fixture-verified → live-executed · C1 · F4
- REQ-KRN-716 — Validate exact candidate bytes against authoritative base, current permissions/generations and protection/provenance at the accepting loader. · fixture-verified → live-executed · C1 · F4
- REQ-KRN-717 — Stage immutable encrypted objects then atomically commit authoritative visibility manifest, receipt and expected-base channel/snapshot CAS, or refuse unsupported publication semantics. · fixture-verified → live-executed · C1 · F4
- REQ-KRN-718 — Separate principal edits without improvement claims from evidence-backed promotion governed by the accepted learning pipeline. · fixture-verified · C1–C2 · F4
- REQ-KRN-719 — Resolve every loaded prompt, skill catalog and memory snapshot version at compile, include it in source config/plan identity and record it on each run without channel re-resolution on resume. · fixture-verified → live-executed · C0–C1 · F4/F8
- REQ-KRN-720 — Search only the run-bound authorized snapshot and current eligible sources, rechecking before enumeration, counts, decrypt, delivery and final send without selecting an unbound successor. · fixture-verified → live-executed · C1 · F5/F8
- REQ-KRN-721 — Distinguish historical retention from current applicability and make supersession, expiry, source revocation and erasure narrow eligibility without silently rewriting history. · fixture-verified → live-executed · C1 · F5
- REQ-KRN-722 — Encrypt memory and derivatives from first write and track candidates, summaries, indexes, caches, buffers, exports and backups through existing freeze/custody/erase governance. · fixture-verified → live-executed · C1 · F5
- REQ-KRN-723 — State controlled erasure outcomes and external/backup residuals explicitly, prohibiting per-item deletion under a shared key from claiming backup-wide cryptographic erasure. · live-executed → public · C1–C2 · F5
- REQ-KRN-724 — Make recall optional and finite, with deterministic local selection, explicit disabled/filtered/unavailable outcomes and no hidden model, plaintext index or remote fallback. · fixture-verified → live-executed · C1 · F7
- REQ-KRN-725 — Gate every external-memory query or copy by exact source selection, recipient/account/deployment, current disclosure authority, finite retention/budgets and declared capability evidence. · fixture-verified → live-executed · C2 · F5/F7
- REQ-KRN-726 — Refuse reproducibility, lineage, current-filter or deletion guarantees absent evidence from the exact memory adapter, retaining uncertainty and idempotent reconciliation. · live-executed → public · C2 · F7
- REQ-KRN-727 — Emit memory operations with qualified store/snapshot/record IDs and bounded counts while keeping private source/query/result bytes in protected content references. · fixture-verified → live-executed · C1 · F5/F7
- REQ-KRN-728 — Inspect foreign configuration only through explicitly selected credential-free projections under a named pinned or dated source profile. · fixture-verified · C1 · F3
- REQ-KRN-729 — Produce an immutable per-field import diff preserving exact, translated, lossy, unsupported, admission and unresolved-secret-reference decisions. · engineered → fixture-verified · C1 · F3
- REQ-KRN-730 — Publish imported declarations inertly without evaluating scripts/templates, installing packages, starting servers/children/hooks or copying credential values. · fixture-verified → live-executed · C1 · F3
- REQ-KRN-731 — Require separate exact admission and a newly compiled plan before activating every imported effect-bearing component, invalidating review when source/profile/base changes. · fixture-verified → live-executed · C1–C2 · F3/F4
- REQ-KRN-732 — Publish an exact-profile hook-name/payload/ordering compatibility map with known omissions, no authority from handler replies and fail-closed required enforcement wrappers. · engineered → live-executed → public · C1–C2 · F3
- REQ-KRN-733 — Account prompt bytes and tokens by source/version/tier/load stage with count method and wrapper/residuals, admitting hard limits only from supported full-request bounds. · fixture-verified → live-executed · C0 · F6
- REQ-KRN-734 — Refuse over-budget required context and expose deterministic optional exclusions instead of silently truncating instructions, descriptions or memory coverage. · fixture-verified → live-executed · C0–C1 · F1/F6
- REQ-KRN-735 — Retain compile-time artifact identity while rechecking current permissions and source generations at every disclosure/effect boundary, including resumed and derived content. · fixture-verified → live-executed · C0–C2 · F4/F5/F8
- REQ-KRN-736 — Qualify conformance, erasure, hook coverage, token savings, recall quality and latency claims by their actual evidence layer, with public standalone examples and residual matrices. · public · C0–C2 · F1/F3/F5/F6/F7

## Proposed register entries

The coordinator alone may apply these rows. New findings remain open/deferred for convergence/evidence; inherited rows preserve their original claim and all prior history. Source rows are dated primary reads, not new runtime dependency admissions. No inherited observation is claimed satisfied.

sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-K5-001,https://github.com/agentskills/agentskills/tree/69ef37e9424c0a7ea9dd2293b559e43ec8176379,Agent Skills specification and reference validator/parser,agentskills,2026-10-27T01:44:00Z,agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379,specification,All three files read in full; reference code separately inspected; no validator executed; stricter native deviations explicit.
SRC-K5-002,https://github.com/agentsmd/agents.md/tree/d001185d792eb6402a58e4cbef1c228b309ec25d,AGENTS.md FAQ and nesting guidance,agentsmd,2026-10-27T01:43:34Z,agentsmd/agents.md@d001185d792eb6402a58e4cbef1c228b309ec25d,specification,Exact-pin contents API reads of FAQSection.tsx and HowToUseSection.tsx; no clone; convention does not define complete loader or authority semantics.
SRC-K5-003,https://code.claude.com/docs/en/skills,Claude Code skills frontmatter,Anthropic,2026-10-27T02:16:24Z,dated-docs-2026-10-27,official-docs,Docs-only unversioned HTML; no installed build or runtime validation; named profile required.
SRC-K5-004,https://code.claude.com/docs/en/settings,Claude Code settings precedence,Anthropic,2026-10-27T02:16:24Z,dated-docs-2026-10-27,official-docs,Docs-only scope and precedence anchors; no credential/configuration values read.
SRC-K5-005,https://code.claude.com/docs/en/memory,Claude Code instructions rules and AGENTS.md,Anthropic,2026-10-27T02:06:23Z,dated-docs-2026-10-27,official-docs,AGENTS support and settings-dependent semantics documented from v2.1.277; no installed version claimed; native mapping differs.
SRC-K5-006,https://code.claude.com/docs/en/hooks,Claude Code hook lifecycle and event names,Anthropic,2026-10-27T02:06:23Z,dated-docs-2026-10-27,official-docs,33 event names mapped as proposals; table is not effect-path coverage or executed compatibility.
SRC-K5-007,https://code.claude.com/docs/en/sub-agents,Claude Code subagent frontmatter,Anthropic,2026-10-27T02:16:24Z,dated-docs-2026-10-27,official-docs,Selected definition fields only; no agent spawned and no imported permission mode adopted.
SRC-K5-008,https://docs.letta.com/agent-sdk/memory,Letta Agent SDK memory,Letta,2026-10-27T02:05:45Z,dated-docs-2026-10-27,official-docs,Memory repository and commit semantics documented only; no live service or closed validation claim.
SRC-K5-009,https://docs.mem0.ai/api-reference/memory/search-memories,Mem0 memory search,Mem0,2026-10-27T02:05:45Z,API-v3; dated-docs-2026-10-27,official-docs,Entity filters ranking and expiry docs; no current-authority snapshot or erasure guarantee inferred; no API calls.
SRC-K5-010,https://help.getzep.com/v4/agent-memory-solution,Zep agent memory,Zep,2026-10-27T02:05:45Z,docs-v4; dated-docs-2026-10-27,official-docs,User graph thread and context interface docs; memory not authority; no live query.
SRC-K5-011,https://help.getzep.com/v4/context-retention,Zep context retention,Zep,2026-10-27T02:05:45Z,docs-v4; dated-docs-2026-10-27,official-docs,Documented indefinite default and derived/internal copies; actual deletion and custody not observed.
SRC-K5-012,https://github.com/openai/openai-agents-js/tree/9687b544c8c873080e6ff7e7d294c0b353cd9ab6,Agents JS sandbox memory and skills capabilities,OpenAI,2026-10-27T02:05:19Z,openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6,inspected-code,Targeted capability source and docs-at-pin; bounded K5 slice; no build or hosted generation run.
SRC-K5-013,https://github.com/langchain-ai/deepagents/tree/ac8d8e942a46bbc8e1f078fcb6b8d6393534abe2,Deep Agents Python skills metadata loader,LangChain,2026-10-27T01:44:00Z,langchain-ai/deepagents@ac8d8e942a46bbc8e1f078fcb6b8d6393534abe2,inspected-code,Targeted middleware lines402-590; no whole-project audit or execution.
SRC-K5-014,https://github.com/openai/codex/tree/c465563aa9626d99420062135b187d299f904f81,Codex instruction skills config and hook source profiles,OpenAI,2026-10-27T02:06:23Z,openai/codex@c465563aa9626d99420062135b187d299f904f81,inspected-code,Pinned instruction/parser/discovery code and config docs; hook enum names alone do not establish runtime coverage.
SRC-K5-015,https://github.com/earendil-works/pi/tree/22dc6c26f3c530e11b8cc40443ecdce2b3c84116,Pi instruction skills package and extension source profiles,earendil-works,2026-10-27T02:05:19Z,earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116,inspected-code,Targeted loaders and six extension hook names; package docs read; no install or exhaustive hook audit.
SRC-K5-016,https://github.com/NousResearch/hermes-agent/tree/7f84237298f1ebeaabaff7d115d62bef72108cbb,Hermes memory staging and snapshot behavior,NousResearch,2026-10-27T01:51:02Z,NousResearch/hermes-agent@7f84237298f1ebeaabaff7d115d62bef72108cbb,inspected-code,Targeted memory tool and store anchors only; no claim of complete bypass resistance.
SRC-K5-017,https://github.com/letta-ai/letta-code/tree/0c173edfa0eda7305c19d344517787066aedaed3,Letta Code trusted-base memory protection helper,Letta,2026-10-27T01:51:02Z,letta-ai/letta-code@0c173edfa0eda7305c19d344517787066aedaed3,inspected-code,memory-frontmatter.ts read; helper leaves caller obligations; not closed MemFS/server proof.
```

findings.csv — new K5 rows

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-K5-001,K5,minor,Agent Skills normative prose and its reference parser/validator differ; native conformance must state each field and every deliberately stricter policy,open,F1; section4.2 records all six fields plus envelope and loading surfaces; static source evidence only,X1 profile/schema vocabulary; X3 integration; X4 conformance corpus; O1 public profile,docs/design/K5_instructions_skills_memory.md F1; sections3-8
FND-K5-002,K5,major,Instruction selection must bind ordered source versions to concrete roots actions and targets without granting authority to repository text,open,F2; section3 scope and refusal contract plus bounded pinned inventory,X1 instruction schemas; X3 scope/assembly integration; X4 filesystem boundary evidence,docs/design/K5_instructions_skills_memory.md F2; sections3-8
FND-K5-003,K5,major,Foreign instructions skills settings agents servers and hooks import as inert field-level proposals until separately admitted,open,F3; section6 source profiles and name map disclose loss and prohibit automatic effects or credential-value import,X3 adapter and import binding; X4 inertness and hook coverage evidence; X5 source-profile refresh,docs/design/K5_instructions_skills_memory.md F3; sections3-8
FND-K5-004,K5,major,Learned artifacts require trusted-base current-authority validation and atomic acceptance visibility at the accepting component; candidate authors cannot promote themselves,open,F4; section5.3 stages unreachable objects then transactionally publishes manifest receipt and CAS; principal edits remain separate,X1 version/channel schemas; X3 publication boundary; X4 crash and protection evidence,docs/design/K5_instructions_skills_memory.md F4; sections3-8
FND-K5-005,K5,major,Memory identity remains historical while current eligibility and erasure cover sources and every derived index summary cache candidate and export,open,F5; sections5.3-5.6 distinguish supersession revocation and erasure with selected-copy custody residuals,X1 lineage/event schema; X3 current-read and erasure integration; X4 lifecycle evidence,docs/design/K5_instructions_skills_memory.md F5; sections3-8
FND-K5-006,K5,minor,Source-tier prompt estimates require wrapper residual accounting and cannot substitute for supported complete-request hard bounds,open,F6; section7 states finite budgets and refusal without claiming measured savings or latency,X1 accounting schema; X3 assembly binding; X4 inflation and calibration evidence,docs/design/K5_instructions_skills_memory.md F6; sections3-8
FND-K5-007,K5,minor,Own minimal local immutable memory semantics and bounded optional recall; remote services remain explicit selected-copy adapters with capability and retention residuals,open,F7; sections5.1/5.5 specify owned versus integrated scope using dated primary docs,X3 local/remote boundaries; X4 adapter evidence; X5 exact service-profile refresh; O1 scope,docs/design/K5_instructions_skills_memory.md F7; sections3-8
FND-K5-008,K5,major,Mid-run instruction discovery may reveal pre-bound bytes but new edited or promoted guidance cannot replace frozen plan versions; current revocation still suppresses use,open,F8; explicit convergence between accepted context mid-run update wording and accepted promotion invariant; no prior note silently rewritten,X1 event/version vocabulary; X3 instruction and promotion convergence; X4 change/resume evidence,docs/design/K5_instructions_skills_memory.md F8; sections3-8
FND-K5-009,K5,note,K5-specific Q-33 reads of Agents JS memory/skills Claude skills/settings and Deep Agents Python skills are complete without closing unrelated audit or execution duties,defer,F9 and F3; source excerpts actually read at pins or dated official documentation; original rows stay active,X3 integration of identified differences; X5 wider audit and profile refresh; X4 runtime evidence,docs/design/K5_instructions_skills_memory.md F9; sections3-8
```

findings.csv — history-preserving superseding rows

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P5-012,P5,note,"Q-33 completeness check (fresh read-only reviewer): Pydantic AI Harness 1 slice complete and 8 with gaps, Deep Agents JS 3 and 6, MAF Harness 3 and 6; no positioning gap; the Python/JS parity table meets the brief",defer,"MAF Python obligation answered; Deep Agents HITL wiring read; external LangChain internals unexamined. X3 conditional HITL binding read; other original owners retain unrelated gaps. Superseding S7 proposal; no future observation claimed satisfied.; H2 2026-10-26T21:31:42Z: Locked A2A read complete; broader hosting/AG-UI unread; design contribution only, remaining named responsibilities retained; U3 scoped design: §§1/3.2/4.2/5.2: canonical controls and durable HITL binding; no claim to fill unrelated harness audit gaps; X3 conditional binding convergence; X5 wider audit; K5 proposal 2026-10-27T02:19:09Z: F9 and section4.2 complete the routed Deep Agents Python skills metadata read; no unrelated audit or runtime duty claimed complete.","K1, K2, K3, R1, R3, S1, S7, T1, E1, H2, P10 per docs/planning/reviews/Q33_completeness_check.md; U4 part landed at U4 §9; S6 part landed at S6 F10; E3 part landed at E3 F21; K5 (Deep Agents Python skills, routed by S6); S7 part at docs/design/S7_approvals_policy.md F1/F12; §4.2/4.5; remaining: X3 conditional HITL binding read; other original owners retain unrelated gaps.; H2 part at docs/design/H2_being_hosted.md F7; §6; remaining: X3; U3; X5; U3 part at docs/design/U3_web_app.md §8.1 and cited anchors; remaining: X3 conditional binding convergence; X5 wider audit; K5 design at docs/design/K5_instructions_skills_memory.md sections2/4.2; remaining: X3 conditional binding convergence; X5 wider audit; all unrelated original routes retained",docs/design/U4_server_api.md §9; docs/design/S6_supply_chain_trust.md §10; docs/design/E3_benchmark_interop.md#F21; docs/design/S7_approvals_policy.md F1/F12; §4.2/4.5; docs/design/H2_being_hosted.md F7; §6; docs/design/U3_web_app.md §8.1; docs/design/K5_instructions_skills_memory.md sections2-8; docs/design/K5_artifacts/routing-inputs.json
FND-P6-016,P6,note,"Q-33 completeness check (fresh read-only reviewer): Agents JS 4 slices complete and 5 with gaps, Codex 3 and 6, Claude Agent SDK 5 and 4 (docs-only); no positioning gap; two not previously routed (Codex StateDbHandle state database to R1; Agents JS eval entry point to E1)",defer,"Partly resolved by W1 F2 (Codex child policy inheritance read at the pin) and by S2 F16: the Agents JS hosted sandbox clients read at the pin (network policy plumbed only for E2B and Vercel, native snapshots with a tar fallback, Cloudflare refuses cross-process resume, Daytona state carries an apiKey field); remaining: the other units' design-stage gaps; K5 proposal 2026-10-27T02:19:09Z: F3/F9 complete the routed Agents JS memory/skills and Claude skills/settings source reads; docs-only and pin limitations retained.","S1, H1, K2, K3, K5, R1, T1, E1 per docs/planning/reviews/Q33_completeness_check.md; S2 part landed at S2 F16; S6 part landed at S6 F1, F2, F11; K5 (Agents JS memory and skills capabilities; Claude Code skills and settings pages, routed by S6); W1 part landed at W1 F2 and §9.14; K5 design at docs/design/K5_instructions_skills_memory.md sections2/4-6; remaining: X3 integration; X5 exact-profile refresh; unrelated original routes retained",docs/design/W1_subagents.md#f2; docs/design/S2_remote_sandbox_manifest.md#f16; docs/design/K5_instructions_skills_memory.md sections2-8; docs/design/K5_artifacts/routing-inputs.json
FND-K2-015,K2,minor,"Prompt inflation is measurable only with per-tier and per-source token accounting; static budgets, silent truncation and adapter injection are the growth paths",open,AssemblyRecord counts by tier and source; static budgets with typed refusal; static-prefix admission check; T3 contribution: Tier/source allocation records estimates and unattributed residual without false billing partitions (§3.3; §5.1). Original evidence qualifications retained.; K5 proposal 2026-10-27T02:19:09Z: F6 and section7 specify source/tier counts with wrapper residual and whole-request admission; limits uncalibrated and no benefit measured.,"K2 §3.11; REQ-KRN-508, REQ-KRN-509, REQ-KRN-512; OL-117; K5, T3; T3 design at docs/design/T3_accounting_budgets.md §3.3; §5.1; remaining: X1/X3; X4 context fixture; K5 design at docs/design/K5_instructions_skills_memory.md section7; remaining: X1 accounting schema; X3 assembly binding; X4 context and measurement evidence",docs/design/K2_context_compaction.md#F15; docs/design/T3_accounting_budgets.md §3.3; §5.1; docs/design/K5_instructions_skills_memory.md sections2-8; docs/design/K5_artifacts/routing-inputs.json
FND-S6-004,S6,major,"pi project trust is a directory-keyed boolean that gates loading of repository resources, not actions, and later content inherits it; Heniochos has no widening trust switch, admits repository code-bearing resources per content digest and treats repository instructions as untrusted input",open,"F4 (pi security.md, project-trust.ts, trust-manager.ts at pin; P4r1 F8; H1 F3); S5 proposal 2026-10-27T01:04:03Z: Sections3/4/6 preserve repository instruction provenance and separate digest-bound code admission from text trust and principal authority. Prior history and co-owner responsibilities retained; no runtime obligation satisfied.; S5r1 routing repair 2026-10-27T01:23:50Z: Restore pre-return open so unfinished co-owner work remains dispatchable after the original proposal; full submitted history retained; no runtime observation satisfied.; K5 proposal 2026-10-27T02:19:09Z: Sections3/4/6 keep repository text untrusted and imported effects inert until separate digest admission; full S5 and S5r1 history retained; no execution obligation satisfied.",S6 (REQ-SEC-325 to REQ-SEC-328); S5 (instructions as untrusted input); K5 (foreign config imports); S5 design at docs/design/S5_injection_ifc.md sections3-8; remaining: X1 provenance vocabulary; X3 loaded-context integration; X4 boundary evidence; S5r1 repair record at docs/design/S5r1_routing_repair.md section3; unresolved downstream routes retained exactly; K5 design at docs/design/K5_instructions_skills_memory.md sections3/4/6; remaining: X1 provenance vocabulary; X3 loaded-context and import integration; X4 boundary evidence,docs/design/S6_supply_chain_trust.md#f4; docs/design/S5_injection_ifc.md sections3-8; docs/design/S5_artifacts/evidence-scope.md; docs/design/S5r1_routing_repair.md sections2-4; docs/design/S5r1_artifacts/routing-results.md; docs/design/K5_instructions_skills_memory.md sections2-8; docs/design/K5_artifacts/routing-inputs.json
FND-S6-010,S6,minor,"Agent Skills define no version, digest or signature and allow executable scripts; Deep Agents JS, MAF and Pydantic AI Harness loaders verify nothing; Heniochos admits skills as content-addressed directories, loads bodies as untrusted text and runs scripts only as sandboxed effects",open,F10 (agentskills spec at pin; deepagentsjs loader; MAF _skills.py; pydantic-ai harness skills docs; pi security.md); K5 proposal 2026-10-27T02:19:09Z: F1 and section4.2 distinguish normative fields from reference-validator/parser gaps and explicit stricter native policy; tree identity and script effects are separate.,"S6 (REQ-SEC-321, REQ-SEC-322); K5 (skill semantics, per-field conformance); K5 design at docs/design/K5_instructions_skills_memory.md section4; remaining: X1 catalog schema; X3 binding; X4 parser admission and script evidence",docs/design/S6_supply_chain_trust.md#f10; docs/design/K5_instructions_skills_memory.md sections2-8; docs/design/K5_artifacts/routing-inputs.json
FND-I1-002,I1,minor,OBS-P9-002 readout: the open Letta server code does not re-validate MemFS pushes (the retired V1 proxy syncs read_only and values from the pushed HEAD through a lenient parser); validation sits in a client hook and a closed memfs service; /dream is Letta Cloud-only; Heniochos validates where versions are accepted,open,F2 (inspected code at letta-ai/letta@56ba9c255526 and letta-code PIN-029; docs at letta-ai/letta@8816d3a85168); K5 proposal 2026-10-27T02:19:09Z: F4 and section5.3 place trusted-base/current-source validation at the accepting loader with staged immutable objects and atomic authoritative visibility; no new server validation claim.,"K5 (loaders as the accepting components, REQ-POS-1106); X5 (letta-ai/letta at HEAD is a landing page; P9 discovery lead stale); K5 design at docs/design/K5_instructions_skills_memory.md section5.3; remaining: X3 publication integration; X4 crash/protection evidence; X5 server/service profile refresh retained",docs/design/I1_promotion_pipeline.md#f2; docs/design/K5_instructions_skills_memory.md sections2-8; docs/design/K5_artifacts/routing-inputs.json
FND-I1-009,I1,major,Promotable artefacts are content-addressed documents and admitted package versions selected by channel pointers resolved at compile and recorded on every run; principal edits are a separately labelled lane with no evidence claim,open,"F9 (derivation over K7 §4.3, REQ-KRN-218, F6; P9 F13, F30; S6 §8.2); K5 proposal 2026-10-27T02:19:09Z: F4/F8 and sections3.3/5.3-5.4 bind prompt/catalog/snapshot versions into source config and each run; no resume re-resolution or unbound successor; principal-edit lane retained.",K5 (learned-artefact versions inside the plan digest); X1 (channel@1 and record schema ids); K5 design at docs/design/K5_instructions_skills_memory.md sections3.3/5.3-5.4; remaining: X1 channel and version schema; X3 frozen-identity convergence; X4 resume/race evidence,docs/design/I1_promotion_pipeline.md#f9; docs/design/K5_instructions_skills_memory.md sections2-8; docs/design/K5_artifacts/routing-inputs.json
```

observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K5-001,Do instruction and skill loaders satisfy exact path scope version freeze per-field conformance and current admission under real filesystem and model boundaries?,X4,Before C0 loader live/public claims,Malformed/spec-reference disagreement corpus; nested multi-target rename symlink/case/race fixtures with mutants; bound-version change/resume/revoke cases; one actual sandboxed edit and separately admitted harmless script with request evidence,C0 loader live/public conformance,X4; docs/design/K5_instructions_skills_memory.md sections3-4/7,open
OBS-K5-002,Does local memory acceptance and retrieval preserve atomic visibility trusted protection current source eligibility and derived-copy erasure across crashes and races?,X4,Before C1 memory live/public claims,Stage/commit crash injections; old-or-complete visibility oracle; forged protection and stale-base negatives; unbound successor negative; cross-tenant query/count and source revocation cases; observed custody/buffer/cache/index/summary/backup outcomes,C1 memory live/public acceptance and erasure claims,X4; docs/design/K5_instructions_skills_memory.md sections5/7,open
OBS-K5-003,Are the proposed prompt and resource limits calibrated and do accounting and any inflation/latency claims hold for complete rendered requests?,X4,Before numerical budget/performance claims or C0 hard-bound claim,Source/tier/version attribution plus wrapper residual; supported full-request hard-bound oracle and broken-estimator negatives; matched conditions with N>=5 timed local repetitions and separate warmups; unknown versus measured cost preserved,Numerical savings latency and calibrated-cap claims,X4; docs/design/K5_instructions_skills_memory.md section7,open
OBS-K5-004,Do exact foreign profile importers remain inert and do admitted hook adapters cover only the declared lifecycle and effect paths?,X4,Before C1 migration or C2 foreign-hook live/public claims,Per-field supported/lossy/unsupported cases; zero handler/server/install effects during import; no credential values delivered to importer; stale source/base invalidation; exact payload order replay cancellation timeout and bypass fixtures plus live boundary evidence,Migration safety and foreign-hook governance claims,X4; docs/design/K5_instructions_skills_memory.md section6,open
OBS-K5-005,Can each optional external-memory deployment demonstrate the selected-copy snapshot current-authority retention and deletion capabilities it advertises?,X4,Before the corresponding C2 adapter guarantee,Exact service/deployment/profile version; query/export recipient evidence; immutable snapshot and lineage coverage; current read/send tests; delete/backup/custody outcomes and unresolved residuals; no guarantee inferred from vendor API success,C2 remote memory live/public guarantee,X4; X5 profile refresh; docs/design/K5_instructions_skills_memory.md section5.5,open
```

resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K5,paid_api_usd,0,USD,actual,No paid experiment or external-memory API call; STOP-PAID retained; native worker inference excluded,2026-10-27T02:19:09Z
K5,inference_usd,,USD,not-measured,Native Astra worker usage is not a measured paid experiment; billing unavailable,2026-10-27T02:19:09Z
K5,elapsed_minutes,43.98,,actual,Worker wall clock from first heartbeat 2026-10-27T01:39:30Z through final accounting 2026-10-27T02:23:29Z; bounded static design/source work; no runtime experiment,2026-10-27T02:23:29Z
```
