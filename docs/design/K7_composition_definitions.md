# K7 — Component contracts, composition and harness definitions (library of parts)

**Stream:** K · **Kind:** design
**Researched:** 2026-10-22
**Author:** K7 worker (fresh context, `synthesize-spec mode=run`, wave 3)
**Ledger rows covered:** K7
**Allocated REQ range:** REQ-KRN-200 … REQ-KRN-299
**Pins:**
- `oracle/agent-spec@592a94a46cf5d90066bf5aea318a18cb112cc84f` (A2 PIN-090, `spec-pin`, tag `agent-spec-26.3.1`; clone `~/heniochos-audits/oracle__agent-spec`, created in this session with `bash docs/planning/tools/clone-pins.sh --repo oracle/agent-spec`, which verified the pin). Licence files at the pin: `LICENSE-APACHE.txt` and `LICENSE-UPL.txt`; the `tsagentspec/package.json` licence field is `UPL-1.0`. Delta at 2026-10-22T02:39:05Z: 11 commits ahead of the pin, no new release.
- `cordiverse/cordis@df4431eb43086bd1f8263a0e8c03e9b7c5233b68` (A2 PIN-004) and `deepseek-ai/deepseek-harness@687f282e8625c6b8d11ff58211a90524be2e4317` (A2 PIN-003): forge metadata only, for the OBS-P2-001 readout (F10). Cordis was compared to its default-branch HEAD `01b396240ce47cf2779c40af9bc445bb748fe112` through `gh api repos/cordiverse/cordis/compare/…`; no clone was fetched, moved or read beyond what the compare returned.
- Accepted notes read at their anchors (not whole histories): A3 (§3, §5, §7, `A3_artifacts/parts.csv`, REQ-ARCH list), P2 (F1, F11–F15, F22–F29, §3.3, §4, REQ-POS-200…223), P3 (F2, F12, F13, F19–F21, F33, F35, §4, REQ-POS-300…329), P5 (§1, F1–F4, F14, F15, F24, F27, §5, REQ-POS-500…522), P6 (F5, F8, F22, F32), P7 (F20, F33), P8 (F1–F3, F10, REQ-POS-1000…1014), P9 (F16, F22, F29, F30, REQ-POS-1100…1110), P10 (F15, F18, F21, F23, F24, §7.2, REQ-POS-1206, -1214), P11 (F3, F9, F22, REQ-POS-1300…1311), P12 (F1–F6, §4, §9, F17, F18, REQ-POS-1400…1407), R1 (§5), S1 (REQ-SEC-100…113), E1 (REQ-EVAL-100…124), L1 (REQ-PLAT-100…112 and finding titles), A4 (F5 only). The last row per finding id in `docs/planning/registers/findings.csv` was checked for every note cited; errata applied are named where used.
- Web: `https://docs.langflow.org/concepts-flows` (page version 1.12.x), fetched 2026-10-22T02:39:53Z; two web searches for OBS-P10-004 (F11).
- Standards: no protocol revision is relied on. Open Agent Spec is pinned above; ACP, MCP and OTel revisions stay with their owning units.

**Confidence overall:** medium. The composition model, identity scheme, definition format and conformance test are derived from verified wave-1 findings and one specification read at its pin. Nothing was built or run, and standalone adoption itself is unmeasured: the conformance test this note specifies is the instrument that will measure it.

---

## 0. Scope and method

**Unit.** K7 owns the A3 `compose` part and, with U1, the composition model of the library of parts (DECISIONS Q-20, "K7 and U1 own the composition model and package graph"). Q-21 G1-6 adds that "K7 owns the schema" of the declarative agent and workflow definitions. The brief asks four questions: how parts compose, what the definition format and the config-versus-code boundary are, how components are identified and versioned and where they run, and what standalone-adoption test every part must pass. Its acceptance asks that the composition model express the reference agent and at least two ablation variants, and that every A3 part get a standalone contract owner.

**Parts owned (design depth per meta-plan §8).** K7 designs four things, each with the full CONVENTIONS §3 body:
- the **composition model** (§3);
- the **component identity and versioning scheme**, with in-process and out-of-process placement (§4);
- the **declarative definition format** and the config-versus-code boundary, with the reference agent and three ablation variants written in it and the knob-effect rule (§5);
- the **standalone-adoption conformance test** and the composition census (§6).

§7 gives the per-part ownership table for all 37 A3 parts. §8 records the cross-cutting authority obligations, tiering, theses and the assumptions K7 makes about K1.

**Method.** Desk design over accepted notes, at their cited anchors, plus a read of the Open Agent Spec 26.3.1 language specification at its pin (K7 is the pin's owner unit; A2 resolved the pin but did not read it). Two observation obligations owned by K7 were read out: OBS-P2-001 (Cordis and DSH deltas; F10) and OBS-P10-004 (two-way visual and code sync; F11). No spike, no build, no paid call. No subagents were used. Read windows are taken from the heartbeats in `docs/planning/work/K7/progress.md`: notes 2026-10-22T02:33:47Z–02:39:37Z; Open Agent Spec 02:36:57Z–02:37:34Z.

**Concurrency with K1.** K1 (loop, control strategies, execution envelope) is being designed at the same time and was not read. Where the composition model touches the loop, this note states an assumption (§8.3) and raises it as an open question for K1.

**Vocabulary.** A3 §7 terms are used as defined: *part*, *composition*, *component* ("a versioned unit of harness behaviour that fills a declared slot … the unit of ablation for thesis T3"), *agent definition*, *participant*, *capability* in the authority sense only. Following A3 §7.2, Pydantic's "capability" is called a *component* here, and a hosted participant's advertised features are a *feature declaration* or *capability record* only where quoting P8.

**Confidentiality.** No proprietary prior-project material was used. A4 F5 is cited as an accepted public note for the routing of FND-A4-001, and the composition-census rule it motivates also rests on a written derivation (F9).

## 1. Summary

1. **How parts compose (brief Q1).** A combination, in three layers (F1, §3). *Parts* compose by plain **seam injection**: each subsystem is a library whose constructor takes `contracts` seam objects, so a hand-rolled loop needs no composer, container or kernel. *Harness behaviour* composes as **components filling typed slots** (strategy, chain, provider, decision, observer) with **declared ordering** in the Pydantic style, so a component's placement rules travel with it and it can be removed or swapped as an experimental factor. *Wiring* is a **declarative definition compiled into a frozen, content-addressed plan**. Cordis's semantics (revertible registration, dependency-ordered creation, typed cycle refusal) are re-specified, not depended on; pi-style extensions survive only as the non-blocking *observer* slot kind; factory-ordered middleware is rejected. Budgets, checkpointing, the decision point and the ledger sink are bound seams, never slots (F5). Swaps happen only at run boundaries (F6). Component parts depend on `contracts`, not on `compose` (F2).
2. **Definition format and the config-versus-code boundary (brief Q2).** Versioned documents (`apiVersion`, `kind`, `metadata`, `spec`) in YAML or JSON: `AgentDefinition`, `HostedParticipantDefinition`, `RunSettings`, `Overlay`, `Bindings`, and the `WorkflowDefinition` envelope (§5.3). The boundary is six rules (§5.4): a definition selects and configures installed, identified code and never contains code; nothing is evaluated on load (no tags, aliases, expressions; only references, bindings, exact-checked parameters and closed selectors); referenced executables run as sandboxed, decided effects; definitions request authority and never grant it; new behaviour is a new package version admitted by `trust`; code-first construction compiles to the same document or refuses per construct, and only identified code reaches measurement. Ideas taken from Open Agent Spec, read at its pin for the first time (F3): data-only documents, references by id, disaggregated secret and environment bindings, a dated deprecation cycle.
3. **Identity, versioning and placement (brief Q3).** Component instance ids are content-derived from kind, implementation digest, slot (with contract major), canonical configuration and ordinal; the **plan digest** over the canonical resolved plan is the identity of a harness factor level, recorded on every run before the first model call (F7, §4.3). Plans with an anonymous closure run but are `identified: false` and cannot be experimental factors. Placement follows trust (F8, §4.4): `in-process` only for first-party or `trust`-admitted code at an exact digest; `component-host` processes under the sandbox for everything else; referenced executables as `sandboxed-exec` effects; hosted participants wholly inside the sandbox.
4. **Standalone-adoption test (brief Q4).** A per-part kit (F13, §6): S0 static dependency isolation, S1 public API only, S2 adoption by a shared ≈100-line bare loop, S3 owner scenarios (fail-closed configuration, switchable embedded policies, namespaced events, revertible registration), S4 knob effects and limits, S5 a foreign loop (C1), S6 a live leg. Flagship scenario **S-HR1**: a hand-rolled loop adopts only `ledger`, `sandbox` and `evals`, live, with no kernel or composer loaded. A **composition census** proves every part bound in a shipped composition is actually called (F14).
5. **Acceptance items.** The reference coding agent, three ablations (no compaction, edit-strategy knob, no in-loop validator) and a hosted participant variant are written in the format, sharing one `RunSettings` so budgets match by construction (§5.8; F12 confirms the builder hypothesis, OL-093). All 37 A3 parts have one standalone contract owner (§7, F15); the standalone-required set is Q-20's seven parts plus `budget`, `authority` and `hosting`; three owners are provisional because their evidence sits in research units.
6. **Knobs (OL-114).** Every configurable field is a declared knob with an observable and an effect test; inert knobs block publication and dormant ones block experiments (F9, §5.6).
7. **Obligations read out.** OBS-P2-001: Cordis is at v4.0.0-rc.12 and the P2 findings K7 relies on hold by compare (F10). OBS-P10-004: no confirmed OSI two-way visual/code sync; four unverified leads move to a narrower obligation (F11).
8. **Tiers.** C0: seam pattern, slot types, plan digests, placement rules, knob tests for C0 components, kits for C0 standalone parts, S-HR1 live, census. C1: documents, overlays, component hosts, round-trip, authoring skill, foreign-loop stage (§8.2).
9. **Output.** Findings F1–F15; REQ-KRN-200 … REQ-KRN-233; no operator ruling needed; twelve open questions for other units, three of them for K1.

---

## 2. Evidence: how incumbents compose, and what a definition document must be

### 2.1 The four mechanisms named in the brief, against K7's two criteria

The brief's two criteria are **standalone adoption** (a hand-rolled harness adopts one part without the kernel or a composer; OL-036, Q-20) and **swap-for-measurement** (one unit of harness behaviour can be removed or replaced, and the change is identifiable as an experimental factor; OL-032, thesis T3).

| Mechanism (exemplar) | Unit and who orders it | Standalone adoption | Swap-for-measurement | Authority | Source |
|---|---|---|---|---|---|
| Plugins (Cordis, DeepSeek Harness) | Plugin fiber in a shared `Context`; services by nominal key; reactive restart of dependents; ordered YAML patch layers | **Fails as a substrate**: every part needs a `Context` to run | Good in-process swap semantics (revertible registration, dependents restart), but HMR does not roll back failed starts, and string keys are untyped | Proxy checks bypassable by `ctx.get`; not a sandbox by the paper's own account | P2 F1, F22–F29, §3.3 |
| Extensions (pi) | In-process TypeScript module subscribing to about 35 events, registering tools, providers and MCP servers | Neutral: pi's *loop* seams are injectable (P3 F2), but extensions assume the pi host | Weak: no unit identity beyond the module; the most visible products forked over missing host decision seams | Full host authority; unsigned npm/git packages | P3 F2, F13, F19, F35 |
| Capabilities (Pydantic AI Harness) | One primitive bundling instructions, settings, tools, hooks and a workspace; **declared** ordering (`position`, `wraps`, `wrapped_by`, `requires`) with a stable topological sort; id-merge; YAML/JSON specs | Good: complete agents are plain lists a user rebuilds by hand | Good: "come apart the way they went together"; ordering travels with the part | No authority model in the primitive; the shipped Coder runs unrestricted commands | P5 F1, F2, F9, §5.1 |
| Middleware (MAF Harness, Deep Agents) | Ordered middleware and context providers, **order hard-coded in a factory**; replacement by name | Partial: the result is an ordinary agent, but a hand-built agent must copy the factory's order | Partial: replacement by name works; removing a part means editing the factory or an exclusion list | MAF defaults to approvals; Deep Agents refuses path rules beside an unpoliced shell | P5 F14, F23 (via REQ-POS-518), F27, §5.1 observation 1 |

### F1 — No single incumbent mechanism meets both criteria; parts compose by seam injection, harness behaviour by slotted components with declared ordering, and wiring by data compiled to an identified plan

**Claim:** Plugins-as-substrate fail standalone adoption, in-process extensions carry ambient authority and no unit identity, and factory-ordered middleware does not travel with its parts, while declared-ordering components (Pydantic) meet both criteria for harness behaviour but not for the subsystems (ledger, sandbox, authority) that must work with no composer at all; so Heniochos should use three layers: plain seam injection between parts, typed slots filled by components with declared ordering inside a native participant, and declarative definitions compiled into a content-addressed plan.
**Status:** VERIFIED (as a derivation over verified findings; the combination itself is unbuilt)
**Evidence class:** derivation
**Evidence:**
1. *Parts must not need a composer.* Cordis makes "every part a Context plugin, against H7" and "steal the model, not the dependency" (`docs/research/P2_deepseek_harness_cordis.md` §1 item 2, §3.3, F29). Production harnesses import libraries and harness SDKs but no loop-owning framework (`docs/research/P11_eleven_system_study.md` F3; `docs/design/A3_ontology_seed.md` F10). OpenClaw's embedding seam became its protocol after pi's library seams proved insufficient (`docs/research/P3_pi_openclaw.md` F33, F35).
2. *Harness behaviour needs identified, reorderable units.* Pydantic's capabilities declare their own ordering and complete agents are lists (`docs/research/P5_batteries_harness_libraries.md` F1); "a part is only adoptable without the kernel if its placement rules travel with it" (P5 §5.1 observation 1). Deep Agents and MAF keep the order in a factory (P5 F14, F27). P5 F14 is read with the FND-P5-010 erratum: the true tail of the Deep Agents stack is the unsupported-content middleware, which strengthens the point that factory order is implicit.
3. *Observation and decision are different seams.* OpenAI Agents JS hooks observe and cannot alter control flow, while guardrails decide (`docs/research/P6_vendor_harness_sdks.md` F8). OpenClaw's fork added only *decision points* (batch admission, turn completion, deferred hydration, post-outcome observation) that pi's seams lacked (P3 F19, F35 item 3).
4. *Extensions are full authority.* pi extensions "execute inside that process" from unsigned packages (P3 F13); DSH plugins are in-process host code, and its `node:vm` runner "is not a security boundary" (P2 F15); Cordis declared dependencies are not grants (P2 F24).
**Retrieved:** 2026-10-22T02:33:47Z–2026-10-22T02:39:37Z (note reads)
**Counter-evidence:** (a) DeepSeek Harness ships a whole product as Cordis plugins across 351 packages, so an all-plugin design is buildable (P2 F29 counter-evidence). (b) Pydantic's single primitive is simpler to explain than three layers (P5 §5.1: "one component type with typed slots is easiest to explain and to adopt piecemeal"). The three layers below keep one *component* type for behaviour; the other two layers are plain constructor injection and a document, neither of which is a new runtime.
**Implication for the spec:** §3 specifies the three-layer model. Swap-for-measurement happens at the component layer and is identified at the plan layer (§4); standalone adoption is guaranteed at the seam layer and tested by §6.
**Outline delta:** EXTENDS OL-024 and OL-036 (the composition mechanism is fixed); EXTENDS OL-032 (the unit of the harness factor is the component, identified by the plan digest).

### F2 — Component-providing parts should depend on `contracts` only, not on `compose`

**Claim:** A3's part map makes `context`, `tools`, `instructions`, `verify`, `profiles` and `improve` depend on `compose`, which would make a hand-rolled harness that adopts, say, `context` also adopt the composer; the component manifest and slot types should therefore live in `contracts` (types only) and the loader, validator and composer in `compose`.
**Status:** UNVERIFIED (a design proposal; package boundaries are U1's to settle)
**Evidence class:** derivation
**Evidence:** `docs/design/A3_artifacts/parts.csv` rows `context`, `tools`, `instructions`, `verify` (`contracts;compose`), `profiles` (`contracts;model;compose`) and `improve` (`contracts;experiments;profiles;compose`). A3 REQ-ARCH-113 keeps `contracts` to "types, schemas and seam interfaces only, with no I/O". The argument: a manifest is a type and some data; reading it needs no composer, so a part that only *exports* components needs only the types. P5 §5.1 observation 1 (placement rules must travel with the part) is satisfied by the manifest, not by the composer.
**Retrieved:** 2026-10-22T02:34:13Z (parts.csv read)
**Counter-evidence:** Moving manifest types into `contracts` grows it, against A3 open question 8 ("How small can `contracts` stay before it becomes a god-package"). The added surface is a handful of types (§3.3); U1 may instead place them in a tiny `compose-types` package.
**Implication for the spec:** REQ-KRN-204. U1 updates the package graph; X1 re-syncs `parts.csv`.
**Outline delta:** CORRECTS A3 `parts.csv` `depends_on` for six parts; answers A3 open question 8 for K7's types.

### F3 — Open Agent Spec 26.3.1 is a data-only component language with references, disaggregated secrets and a deprecation policy, but it has no content-addressed identity, no slot or ordering semantics and no knob-effect rule

**Claim:** At its pin, Open Agent Spec defines every element as a `Component` with `id`, `type`, `name`, `description` and free `metadata` (for GUI layout), links reused components by `{"$component_ref": id}`, forbids executable code in serialized specs, versions configurations by a top-level `agentspec_version` with a one-year deprecation cycle, records plugin name and version for provenance, lets sensitive fields and environment-specific values be *disaggregated* into separately supplied components, and ships an unpublished TypeScript SDK that round-trips a curated 61-config fixture set.
**Status:** VERIFIED
**Evidence class:** specification (language spec at the pin); official-docs (TypeScript SDK README at the pin)
**Evidence:**
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L19-L22`: "serialized specifications are not supposed to contain executable code"; safe YAML loading recommended.
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L25-L51`: base `Component` (`id`, `type`, `name`, `description`, `metadata`); metadata carries GUI position, size and notes "even after an export-import process".
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L60-L76`: `$component_ref`; a reused subcomponent must be a reference; duplicate ids make the configuration invalid.
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L405-L430`: `Agent` = system prompt, LLM config, tools, toolboxes, human-in-the-loop flag, transforms.
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L474-L513`: `SpecializedAgent` extends a base agent with additional instructions and tools.
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L2419-L2425`: `agentspec_version` (latest assumed when missing); `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L2450-L2465`: YEAR.QUARTER.PATCH; any version "could contain breaking changes".
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L2481-L2492`: one-year deprecation cycle.
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L2864-L2885`: plugins carry `component_type`, plugin name and version "to help track and understand the provenance"; a plugin subtype keeps its parent's attributes unmodified.
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L2937-L2967`: disaggregated components and values, supplied at deserialization, "otherwise the deserialization should fail"; type-compatible matching.
- `oracle/agent-spec@592a94a46cf5:docs/pyagentspec/source/agentspec/language_spec_26_3_1.rst#L3028-L3040`: sensitive fields excluded from exports by default and represented as references; inline values still loadable.
- `oracle/agent-spec@592a94a46cf5:tsagentspec/README.md#L17-L23` (docs at pin): 61 round-tripping configs as the CI contract; "This package is not published to npm"; `oracle/agent-spec@592a94a46cf5:tsagentspec/package.json#L1-L5`: `UPL-1.0`, version 0.1.0.
**Retrieved:** 2026-10-22T02:36:57Z–2026-10-22T02:37:34Z
**Counter-evidence:** The spec's ids are author-chosen strings, versions describe the *language*, not the component, and the `Agent` model (system prompt, tools, transforms) has no notion of an ordered interceptor chain, a compaction strategy slot, a validator in the stop path, a budget or an authority policy. Interop value is real (the repository guide says runtime adapters "may target WayFlow, LangGraph, AutoGen, OpenAI Agents" and should "fail explicitly when a target cannot represent a construct"; `oracle/agent-spec@592a94a46cf5:AGENTS.md#L29-L33`, docs at pin), but the TypeScript SDK is unpublished and covers a subset.
**Implication for the spec:** Heniochos adopts four ideas, re-specified in its own format (§5): data-only documents, references by id within a document, disaggregated bindings for secrets and environment values, and a dated deprecation cycle. It does not adopt Open Agent Spec as its native format, because the format cannot express slots, ordering, budgets, authority references or plan identity. An Open Agent Spec import and export adapter for the subset that maps (agent, tools, MCP toolboxes, LLM config) is a C2 integration candidate (open question 5).
**Outline delta:** EXTENDS OL-106 (a cross-vendor declarative agent language exists; Heniochos's format is a superset in kind, not a dialect).

### F4 — Declarative definitions are converging across frameworks, and the hazard is executable configuration, so Heniochos definitions must be data that selects installed, identified code

**Claim:** Five frameworks pair code with a versioned declarative document that needs no builder, two harnesses use declarative run or agent files with typed parameters and per-sub-agent participant choice, the costliest visual/code sync exists only where code is the source, and the one documented composition-time code-execution path (Cordis `!!js`) shows that "declarative" must mean "no evaluation on load".
**Status:** VERIFIED (components as cited; the synthesis is a derivation)
**Evidence class:** derivation
**Evidence:**
- goose recipes: format `version`, typed `parameters` with exact template-variable checking, `response` schema, `sub_recipes`, `retry` (`docs/research/P9_learning_loop_harnesses.md` F22).
- Omnigent agent YAML selects a harness per agent and per sub-agent (`docs/research/P8_meta_harnesses.md` F2).
- CrewAI `crewai.flow/v1`, engine-independent and taught to agents through an authoring skill; Haystack YAML round-trip with connection-type validation; MAF YAML workflows with PowerFx on the same runtime; ADK Agent Config, whose builder rejects "YAML keys that can execute code" (`docs/research/P10_orchestration_platform_screen.md` F18, F21, F15, F23).
- Inkeep's two-way sync needs a canonical store, code generation and an AST merge (P10 F24); P10 §7.2 rewords the builder non-goal so the document is the source of truth.
- Pydantic capability specs in YAML/JSON (P5 F2).
- Cordis evaluates YAML `!!js` with `new Function` and `eval`, so "any layer that can write a patch file can therefore execute code at composition time" (P2 F14); F3 above: Open Agent Spec forbids executable code in specs.
- Learned changes are safe only as "a declarative, validated artifact loaded at the next run boundary" (P9 F30).
**Retrieved:** 2026-10-22T02:34:34Z–2026-10-22T02:37:34Z
**Counter-evidence:** Declarative artifacts can still carry executable content by reference (skill `scripts/`, recipe `retry.checks`; P9 F30 counter-evidence), and PowerFx shows that "small expression languages" grow. Heniochos therefore pairs "data only" with a rule for referenced executables (they run as sandboxed effects) and allows no expression language beyond parameter substitution and closed selectors (§5.4).
**Implication for the spec:** §5 defines the format and the boundary: a definition selects and configures code that is installed and admitted, by identity; it never contains code that the loader runs.
**Outline delta:** CONFIRMS OL-106 and Q-13 as ruled at G1 (Q-21 G1-6); EXTENDS REQ-POS-214 and REQ-POS-1206 with the selection rule.

---

## 3. Part K7-A: the composition model

### 3.1 Responsibility and boundary

The composition model says how Heniochos parts and components are put together, at three layers:

| Layer | What composes | Mechanism | Who needs it |
|---|---|---|---|
| **L1 Parts** | Subsystems (`ledger`, `effects`, `budget`, `sandbox`, `authority`, `model`, `hosting`, `evals`, …) | **Seam injection**: each part is a plain library whose constructor takes the `contracts` seam objects it needs (A3 §5.2) and its own typed configuration. No registry, container, context object or global lookup. | Everyone, including a hand-rolled loop with no other Heniochos code |
| **L2 Components** | Units of harness behaviour inside a native participant (context strategies, tool groups and argument stages, instruction sources, validators, interceptors, host decisions, observers) | **Typed slots**: each slot has a versioned key, a kind and a cardinality; components declare which slot they fill, their ordering constraints and their knobs (§3.3) | The `kernel` (K1) and anyone assembling a native participant |
| **L3 Wiring** | A whole participant: which components in which slots, which seams bound, which defaults | **Declarative definition** compiled to a frozen, content-addressed **resolved plan** (§4, §5) | Experiments, the reference agent, research composition, later editors |

`compose` (A3 Foundation) owns L2's composer and L3's loader, validator and compiler. It does **not** own: the seam interfaces (`contracts`, shared with U1 and R2), any slot's semantics (each slot's owning unit; §3.4), the loop (K1), authority decisions (S3), trust admission (S6), the event envelope (R2) or package boundaries (U1).

### 3.2 Alternatives considered

| Option | Verdict | Reason (sources) |
|---|---|---|
| A. Cordis-style plugin runtime as the substrate for every part | Rejected | Every part would need a `Context`; access checks bypassable; weaker ordering and swap guarantees than R3 needs; rc-stage dependency (P2 F24–F29; F10 below). Its semantics are kept, re-specified (§3.6). |
| B. pi-style in-process extensions with an event bus | Rejected as the composition model; kept as the *observer* slot kind | Full host authority, unsigned packages, no unit identity (P3 F13); downstream products forked over missing decision seams (P3 F19, F35). |
| C. One Pydantic-style primitive for everything, subsystems included | Rejected for L1, adopted for L2 | A capability bundles a workspace with behaviour (P5 F1, F4), which couples the Compute seam to harness behaviour; subsystems such as the ledger must work with no composer (A3 F10). For behaviour the declared-ordering model is the strongest precedent (P5 F1, §5.1). |
| D. Factory-ordered middleware stacks (MAF, Deep Agents) | Rejected | Order lives in the factory, so a hand-built agent must copy it (P5 §5.1 observation 1, F14, F27). |
| E. A general dependency-injection container | Rejected | Adds a runtime every part must adopt, the same objection as A; no source in the wave-1 corpus uses one for agent parts (derivation). |
| **F. Three layers: seam injection, typed slots with declared ordering, data compiled to an identified plan** | **Chosen** | F1. |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// ---- L1: parts take seams by injection (contracts; A3 §5.2). The pattern every part follows. ----
// No part reads a global registry, environment variable or ambient context to find a collaborator.
declare function createBudgetMeter(cfg: BudgetConfig, deps: { sink?: EventSink }): BudgetMeter
declare function createDecisionPoint(cfg: PolicyRef | PolicyDoc, deps: { sink?: EventSink; approvals?: ApprovalChannel }): DecisionPoint
declare function createLocalSandbox(cfg: SandboxConfig, deps: { decide?: DecisionPoint; sink?: EventSink }): Promise<ExecHandle>
// Without `decide`, the sandbox enforces its configured policy and refuses every request for a weaker mode,
// because nothing can grant it (Q-41); with `decide`, weaker modes are named capabilities decided per request.
// A part whose required configuration or seam is missing refuses at construction with a typed reason
// (P12 F3: "parts fail closed when configuration is missing"); it never substitutes a permissive default.
type Refusal = { kind: 'refused'; code: string; reason: string; path?: string[] }

// ---- L2: components in typed slots (types live in contracts, F2) ----
interface SlotKey<C> { readonly ns: PartId; readonly name: string; readonly major: number; readonly __contract?: C } // package-scoped, versioned; never a bare string (P2 F28)
type SlotKind =
  | 'strategy'      // exactly one filler (e.g. context assembly)
  | 'chain'         // ordered interceptors that wrap a call (e.g. model request, tool-argument stages)
  | 'provider'      // unordered set contributing items (e.g. tool groups, instruction sources)
  | 'decision'      // exactly one filler returning a typed decision, with a shipped default (host decision seams)
  | 'observer'      // read-only subscribers; cannot alter control flow, cannot block (P6 F8)
interface SlotContract<C> {
  key: SlotKey<C>; kind: SlotKind
  cardinality: { min: 0 | 1; max: 1 | 'many' }
  default?: ComponentRef         // decision slots ship a default; strategies may
  removable: boolean             // false for slots whose emptiness would break the run (validator enforces)
  owner: UnitId                  // the unit that owns the slot's semantics (§3.4)
}
interface Ordering {             // declared on the component, not in a factory (P5 F1, REQ-POS-500)
  position?: 'outermost' | 'innermost'
  wraps?: ComponentKind[]; wrappedBy?: ComponentKind[]; requires?: ComponentKind[]
}
interface KnobSpec<T = unknown> { // every configurable field is a declared knob (§5.6, OL-114)
  name: string; schema: JsonSchema; default: T
  effect: EffectDescriptor        // the observable it changes: event kinds/fields, model-visible bytes, or exec arguments
  effectTest: TestId              // a test in the part's conformance kit that flips the knob and observes the change
}
interface ComponentManifest {
  kind: ComponentKind             // `<package>#<export>`, e.g. '@scope/context#compaction.summarizeOldest'
  version: SemVer                 // package version
  fills: SlotKey<unknown>[]       // usually one
  ordering?: Ordering
  knobs: KnobSpec[]
  needs: SeamName[]               // seams the component calls (e.g. 'model' for a summariser); bound by the composer
  emits: EventKind[]              // ledger kinds it may append, all inside its part's namespace (REQ-ARCH-121)
  placement: Placement            // §4.4
  silent?: { reason: string }     // declared when it legitimately emits nothing (used by the census, §6.5)
}
interface Component<C> { manifest: ComponentManifest; create(cfg: unknown, deps: Partial<RunSeams>): C } // pure factory, no I/O at create

// ---- L3: compose (loader, validator, compiler, composer) ----
interface Compose {
  load(doc: Bytes | DefinitionSource, opts?: LoadOptions): Result<DefinitionDocument, Issue[]>          // safe parse only (§5)
  validate(doc: DefinitionDocument, reg: ComponentRegistry, layers?: Overlay[]): Issue[]               // pure function, no I/O beyond the registry
  compile(doc: DefinitionDocument, reg: ComponentRegistry, layers?: Overlay[]): Result<ResolvedPlan, Issue[]>
  assemble(plan: ResolvedPlan, seams: RunSeams): Result<Assembly, Refusal>                             // instantiates components, injects seams
  explain(plan: ResolvedPlan): Explanation                                                             // per key: value, owning layer, default or set
}
interface ComponentRegistry {    // built by the host from installed, trust-admitted packages; never from a definition
  resolve(kind: ComponentKind, range: SemVerRange): Result<RegisteredComponent, Issue>
}
interface Assembly {
  readonly planDigest: Digest
  slot<C>(key: SlotKey<C>): C | C[]            // what the kernel (or a hand-rolled loop) calls
  chain<I, O>(key: SlotKey<(i: I) => Promise<O>>): (i: I) => Promise<O>  // pre-composed interceptor chain
  stop(): Promise<void>                         // sequential LIFO teardown (§3.6)
}
interface Issue { code: string; message: string; path: (string | number)[]; source?: { file: string; line: number; column: number }; stage: Stage }
type Stage = 'parse' | 'schema' | 'resolve' | 'static' | 'compile' | 'bind'
```

**Standalone-adoption story.**
- *A hand-rolled loop needs no `compose`.* It constructs parts directly (L1) and may call component factories directly (`component.create(cfg, deps)`), because manifests are plain data in `contracts` (F2).
- *`compose` alone.* A team that wants only declared ordering uses `compile` plus `assemble(...).chain(key)` to get a correctly ordered interceptor chain for its own loop, without the kernel. A team that only lints definitions runs `validate` in CI.
- *The kernel is one consumer.* K1's kernel receives an `Assembly` (or constructs components directly from code); nothing in `compose` calls into a loop it does not own (A3 F10).

### 3.4 Initial slot catalogue (owners decide semantics; K7 fixes the shape)

| Slot | Kind | Cardinality | Owner unit | Example fillers (illustrative; owners choose) | Removable |
|---|---|---|---|---|---|
| `kernel/control.strategy` | strategy | 1 | K1 (assumption, §8.3) | single-loop tool use; plan-then-execute | no (a default exists) |
| `kernel/decision.*` (request preparation, turn finish, tool-batch admission, turn-completion override, deferred-tool hydration) | decision | 1 each, default shipped | K1 (P3 REQ-POS-300, -326) | shipped defaults; host overrides | replaceable, not removable |
| `model/request` | chain | 0..n | K4 (with K1) | cache-breakpoint marking; profile rendering hooks | yes |
| `context/assemble` | strategy | 1 | K2 | stable-before-volatile assembly (P2 REQ-POS-205) | no |
| `context/compact` | chain (ordered strategy list, REQ-POS-506) | 0..n | K2 | tool-result clearing; summarise oldest balanced span | yes (the ablation in §5.8) |
| `tools/provider` | provider | 0..n | K3 | built-in coding tools; an MCP toolbox | yes |
| `tools/args` | chain | 0..n | K3 | repair → validate → strict (REQ-POS-507) | stages yes; strict rejection is a K3 decision |
| `tools/output` | strategy | 1 | K3 | spill-to-handle above a threshold | no |
| `instructions/source` | provider (ordered by layer) | 0..n | K5 | AGENTS.md loader; Agent Skills (C1) | yes |
| `verify/validator` | provider | 0..n | K6 | test-command validator (C0) | yes (ablation in §5.8) |
| `observe/*` | observer | 0..n | any | progress renderer; live metrics | yes |

**Not slots.** The run seams (`EventSink`, `DecisionPoint`, `BudgetMeter` and the execution envelope, `EffectGate`, `ExecHandle`, `ModelClient`) are *bound*, not composed. No definition, overlay or component can remove, wrap or reorder them (F5).

### F5 — Invariants that a missing composition row would silently drop must be bound seams, not slots

**Claim:** In an all-component harness, durability and budgets become composition properties that disappear when a row is removed, and a wrapper placed before a budget check can answer a step without counting it, so the execution envelope's budgets, checkpoint-before-side-effect, the authority decision point and the ledger sink must sit outside the slot system, where no definition can remove, wrap or reorder them.
**Status:** VERIFIED (as a derivation over verified findings)
**Evidence class:** derivation
**Evidence:** DSH's checkpoint-before-side-effect is a removable policy plugin: "Removing that row removes the guarantee" (`docs/research/P2_deepseek_harness_cordis.md` F11); P2 F1's implication: invariants "become composition properties that a missing row silently drops". Pydantic checks the step budget "before any wrapper can answer" so that "a cached answer still counts" (`docs/research/P5_batteries_harness_libraries.md` F3). P2 REQ-POS-200 ("no composition can remove these ceilings") and REQ-POS-208 (checkpoint enforced by the effect seam). A3 F5 and REQ-ARCH-103 (one decision point per run; no harness can grant authority).
**Retrieved:** 2026-10-22T02:34:34Z–2026-10-22T02:35:03Z
**Counter-evidence:** Fixed seams reduce what an experiment can ablate (for example "no budget" is not a factor level). That is intended: an unbounded or unrecorded run is not a valid trial. Budget *values* remain knobs.
**Implication for the spec:** REQ-KRN-220. The validator rejects any definition or overlay that names a run seam as a slot filler, and the conformance kit asserts the invariants for every shipped composition (§6).
**Outline delta:** EXTENDS meta-plan §5 rows 2, 4 and 10 (what composition may and may not change).

### 3.5 Data model and ledger events

Kinds are in the `compose` namespace (A3 §7.3, REQ-ARCH-121); R2 owns the envelope and may fold the binding into `ledger.run.created`. Every event appended by a component carries the component's instance id in the envelope's `producer` field (R1 §5.3: "Part, component version, participant reference").

| Kind | Payload (by reference when large) | Durability / retention (R1 §5.2 classes) |
|---|---|---|
| `compose.definition.loaded` | definition digest, kind, schema version, source (file, registry, SDK), overlay digests in order | dur / audit |
| `compose.definition.rejected` | stage, issues (code, path, source location) | dur / audit |
| `compose.plan.resolved` | plan digest, plan artifact ref, component instances (slot, kind, version, implementation digest, config digest, placement), seam bindings, knobs set with owning layer | dur / audit |
| `compose.plan.bound` | run id, plan digest, definition digest or `sdk-built`, `identified: true \| false` (§4) | dur / audit; first event after `ledger.run.created` |
| `compose.component.placed` | instance id, placement, host or sandbox reference, negotiated host-protocol version | dur / audit |
| `compose.component.failed` | instance id, phase (`create`, `start`, `call`, `stop`), typed reason, slot criticality | dur / audit |
| `compose.swap.attempted` / `.completed` / `.rolled_back` | old and new plan digests, scope (new runs only), reason | dur / audit |

### 3.6 State transitions (assembly lifecycle)

```mermaid
stateDiagram-v2
  [*] --> Resolved: compile() ok (plan digest fixed)
  Resolved --> Binding: assemble(plan, seams)
  Binding --> Refused: required seam missing / placement not admitted / component create() fails
  Binding --> Active: every component created in dependency order; out-of-process hosts negotiated
  Active --> Active: component.failed on a removable slot (slot degrades per its contract; recorded)
  Active --> Failed: component.failed on a non-removable slot
  Active --> Draining: run ended or stop()
  Draining --> Stopped: teardown in reverse creation order (sequential LIFO; concurrency opt-in)
  Failed --> Draining
  Refused --> [*]
  Stopped --> [*]
```

Composition semantics carried over from Cordis, in Heniochos's own contract (P2 §3.3 net; P2 REQ-POS-219):
- **Registration is revertible**: every component's `create` returns its own disposer; `stop()` disposes in reverse creation order, sequentially by default, because Cordis's concurrent sibling disposal contradicts its paper's LIFO claim (P2 F23).
- **Dependency order and cycles**: the compiler topologically sorts creation by `needs` and `requires`, and refuses a cycle with a typed issue.
- **Provider identity**: a changed provider produces a different plan digest. Rebinding happens only between runs (F6), never inside one.

### F6 — Swap-for-measurement happens at the run boundary: a run keeps its plan, and long-lived hosts swap blue/green

**Claim:** Cordis's hot reload leaves a replacement that fails to start "left failed", and the learning-loop harnesses are safest where changes take effect only at the next run or session boundary, so Heniochos should never swap a component inside a running run; a new plan applies to new runs, and a long-lived process keeps the old plan serving until the new one is active.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** Cordis HMR: "No rollback: a plugin that fails to load is left failed" (`docs/research/P2_deepseek_harness_cordis.md` F26; implication: "keep the previous version serving until the new one is ACTIVE (blue/green)"). Learned changes "take effect only at a run or session boundary" in Hermes, Letta and goose; Letta mods hot-reloaded into the running harness are the unsafe case (`docs/research/P9_learning_loop_harnesses.md` F30, F16). A trial owns exactly one run (A3 REQ-ARCH-108), so a mid-run swap would make the trial's factor level ambiguous.
**Retrieved:** 2026-10-22T02:34:34Z–2026-10-22T02:35:56Z
**Counter-evidence:** Interactive users may want a tool or skill to appear mid-conversation. That is served without a swap: lazily loaded components are part of the plan from the start and load through a recorded load event (P5 F2, REQ-POS-501).
**Implication for the spec:** REQ-KRN-218. Experiments vary plans between trials; `compose.swap.*` events record long-lived host swaps.
**Outline delta:** EXTENDS OL-032 (a harness factor is a per-run plan) and meta-plan §5 row 25.

### F10 — OBS-P2-001 readout: Cordis has moved to v4.0.0-rc.12, not a final v4, and the three P2 findings the composition contract leans on still hold at its default-branch HEAD

**Claim:** At the readout Cordis's latest release is `v4.0.0-rc.12` (published 2026-10-21T16:33:11Z) and HEAD `01b396240ce4` is 7 commits past the P2 pin; in that range `packages/core/src/fiber.ts` changed only in its `ValidationError` class, `packages/hmr/src/index.ts` did not change, and `packages/loader/src/config/utils.ts` gained entry-option validation (with the comment "only `disabled` takes an expression") without touching the `!!js` evaluator lines P2 F14 cites; DeepSeek Harness has no delta.
**Status:** PARTIALLY VERIFIED (forge compare and patch hunks only; the files were not read whole at the new SHA, per the rule against fetching into shared clones)
**Evidence class:** official-docs (forge metadata)
**Evidence:** `node docs/planning/tools/delta-check.mjs --repo cordiverse/cordis` at 2026-10-22T02:39:02Z: `RELEASE v4.0.0-rc.11->v4.0.0-rc.12; AHEAD 7`; `--repo deepseek-ai/deepseek-harness` at 02:39:04Z: `none`. `gh api repos/cordiverse/cordis/compare/df4431eb43086bd1f8263a0e8c03e9b7c5233b68...HEAD` at 02:39:15Z: 31 files changed, including `packages/core/src/fiber.ts`, `packages/hmr/src/error.ts` and `packages/loader/src/config/utils.ts`, but not `packages/hmr/src/index.ts`. `gh api repos/cordiverse/cordis/releases/latest` at 02:39:15Z: `v4.0.0-rc.12`, not a prerelease flag. Patch hunks for `fiber.ts` (+15 −3, all in `ValidationError`) and `utils.ts` (+97 −1, starting after `interpolate`) at 02:39:23Z.
**Retrieved:** 2026-10-22T02:39:02Z–2026-10-22T02:39:23Z
**Counter-evidence:** The evaluator's lines sit above the first hunk, so "unchanged" is inferred from hunk offsets, not from reading the file at HEAD. Teardown ordering lives in the unchanged parts of `fiber.ts` by the same inference.
**Implication for the spec:** No change to §3.6: K7 keeps "steal the model, not the dependency" (P2 F29). OBS-P2-001 can close with this readout; a re-check stays with X5 when Cordis tags v4.0.0.
**Outline delta:** CONFIRMS P2 F23, F26 and F14 at the newer upstream state (by compare); CONFIRMS P2 F29.

### 3.7 Producers and consumers

- **Producers of components:** `context` (K2), `tools` (K3), `instructions` (K5), `verify` (K6), `model` and `profiles` (K4), `kernel` (K1, decision defaults), third-party packages admitted by `trust` (S6).
- **Consumers of assemblies:** `kernel` (K1), `subagents` (W1: a child run gets its own plan), `workflows` (W2: a node starts a run of a participant from a definition), `experiments` (E2: cells are plan digests), `improve` (I1: a promotion candidate is a new definition version), `reference-agent` (U2), `server` (U4: starts runs from definitions).
- **Consumers of `compose.*` events:** `trace` (T1: component instance id as a span attribute), `evals` and `experiments` (E1, E2: factor attribution), `web` (U3: "which plan ran"), audit projections (R2).

### 3.8 Failure and recovery

| Failure | Behaviour |
|---|---|
| A required seam is missing at `assemble` (for example no `DecisionPoint`) | Typed refusal before the run starts; no partial assembly (P12 F3) |
| A component's `create` throws | Typed refusal naming the instance; disposers of already-created components run in reverse order |
| A component throws during a call | The composer converts the throw into a typed component failure (P3 F2 lesson: seams "must not throw" by construction); a removable slot degrades per its contract and records `compose.component.failed`; a non-removable slot fails the run with a typed outcome |
| An observer throws or hangs | Dropped with a recorded failure; never blocks or alters the run (observer kind) |
| A decision component throws | Its shipped default decides, and the failure is recorded; for authority-relevant decisions (none are slots, F5) this case cannot arise |
| An out-of-process component host crashes | §4.6 |
| Crash of the whole process mid-run | Recovery is R3/R4's: resume rebuilds the same assembly from the plan digest recorded in `compose.plan.bound`, so a resumed run never silently picks up a newer plan |

### 3.9 Authority and security obligations

- Composition confers no authority. Slot fillers receive only the seam handles the composer injects (capability-style object passing); a declared `needs` entry is metadata for ordering and validation, never a grant (P2 F24, REQ-POS-221).
- In-process components are part of the run's trusted computing base. Admission is a `trust` (S6) decision at an exact digest, and language-level isolation is never counted as a sandbox (P2 F15, F25; §4.4).
- The composer never loads a component that the host's registry does not already hold: a definition cannot cause code to be installed or imported (§5.4).

### 3.10 Resource expectations

Composition is per run and in memory: compiling a plan is a parse, a schema check and a topological sort over tens of components, and assembling it is one factory call per component. No benchmark was run; X4 should treat compile-plus-assemble as negligible next to the S1-measured sandbox start-up (about 10 ms per command, S1 REQ-SEC-113) and a model call. Out-of-process placement costs are in §4.7.

### 3.11 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-A1 | The reference coding agent is assembled from its published component list by `compose`, and the same agent is assembled by hand from the same components without `compose`; both produce the same plan digest | fixture-verified (C0 hand-built path; C1 document path) |
| AC-A2 | A cycle, a missing `requires`, a duplicate instance id and a run seam named as a slot filler each produce a typed issue with a path | fixture-verified |
| AC-A3 | Teardown runs disposers in reverse creation order, sequentially; a disposer that throws does not stop the others and is recorded | fixture-verified |
| AC-A4 | A throwing component in a removable slot degrades and records `compose.component.failed`; in a non-removable slot the run ends with a typed outcome | fixture-verified |
| AC-A5 | The kernel, a hand-rolled loop and an `experiments` cell consume the same `Assembly` interface | engineered |

### 3.12 Tier hypothesis and build round

C0 (build round 1): L1 seam-injection pattern for every C0 part; L2 slot and manifest types in `contracts`; `assemble` from a code-built plan; the slot catalogue rows for C0 owners (K1–K6 at their C0 slices). Interceptor ordering by declared constraints is C0 because the reference agent uses at least the tool-argument chain. C1: the document loader and compiler (§5), out-of-process component hosts (§4.6), blue/green swap for long-lived hosts.

### 3.13 Theses touched

See §8.4 for the consolidated table. The composition model bears on T7 (supports, structurally) and T3 (supports, structurally).

---

## 4. Part K7-B: component identity, versioning and placement

### 4.1 Responsibility and boundary

K7 defines how a component instance, a resolved plan and a definition are identified, how they are versioned, and where a component may run (in the run's process, in a separate component host, or as a sandboxed command). It does not define artifact storage or hashing primitives (R2), package publishing (U1, U5, L4), trust admission (S6) or hosted-participant capability records (H1, H3), all of which it references.

### 4.2 Alternatives considered

| Option | Verdict | Reason (sources) |
|---|---|---|
| Names plus semver (Pydantic `id`, Deep Agents middleware names, Open Agent Spec ids) | Rejected as identity, kept as the human handle | Names merge or replace by string (P5 F2, F14); Cordis keys are nominal with "interface drift and key collision acknowledged as open" (P2 F28); a name misses configuration and local builds |
| Package digest only | Rejected | Two instances of one package with different knobs are different factor levels |
| Repository commit of the whole workspace | Rejected | Couples unrelated changes; useless for third-party packages |
| **Content-derived instance ids and plan digests** | **Chosen** | F7 |

### F7 — No incumbent identifies a composition by content, yet experiments need an identifier that changes exactly when behaviour-relevant inputs change; Heniochos should content-address component instances and resolved plans

**Claim:** Incumbent compositions are identified by names (capability ids, middleware names, service keys, author-chosen spec ids) and none records the resolved composition on the run, while content addressing is already used where integrity matters (hook trust, benchmark tasks, datasets, learned-artifact ledgers); a plan digest over component implementation digests, canonical configuration, slot and order is therefore the identity a harness factor needs.
**Status:** VERIFIED (absence as read in the cited notes; the scheme is a derivation)
**Evidence class:** derivation
**Evidence:**
- Names: Pydantic `id` merges field-wise (`docs/research/P5_batteries_harness_libraries.md` F2); Deep Agents replaces middleware by name (P5 F14); Cordis links services by nominal key (`docs/research/P2_deepseek_harness_cordis.md` F28); Open Agent Spec ids are author-chosen (F3); Deep Agents' resolved profile is not recorded at run time (P5 §5.2 table, "Recorded at run time: Not found").
- Content addressing where integrity matters: Codex trusts a plugin hook only while its stored content hash matches (`docs/research/P6_vendor_harness_sdks.md` F22); E1 requires dataset versions to be "immutable and content-addressed" (`docs/research/E1_eval_primitives.md` REQ-EVAL-104); Hermes keeps content-addressed before/after manifests and Heniochos's learned-artifact rule requires content-addressed versions (`docs/research/P9_learning_loop_harnesses.md` F29, REQ-POS-1100); P12 adds content-addressed prompts, skills, profiles and definitions referenced by hash (`docs/research/P12_positioning_and_g1_readout.md` F18, REQ-POS-1406).
- Derivation: a trial owns one run (A3 REQ-ARCH-108) and a cell is a point in a factor space (A3 §7.1 "cell"). For a comparison to be attributable, the identifier of the participant factor must differ when any behaviour-relevant input differs (code, configuration, slot, order, bound policy, budget, model reference) and be equal otherwise. A digest over the canonical resolved plan has that property; names and versions alone do not.
**Retrieved:** 2026-10-22T02:33:47Z–2026-10-22T02:39:37Z
**Counter-evidence:** (a) Digests can differ for semantically equal inputs (key order, default spelled out or omitted), so the plan must be canonicalised after defaults are applied. (b) A digest does not make runs reproducible: model sampling and provider-side model updates are outside it, so the model reference (provider, model id, snapshot where the provider exposes one) is recorded beside it, and determinism stays R4's. (c) A hosted participant's internals are opaque, so its plan digest covers only what Heniochos controls.
**Implication for the spec:** §4.3. REQ-KRN-205 to REQ-KRN-207.
**Outline delta:** EXTENDS OL-032 (harness configuration becomes an identified experimental factor) and REQ-POS-1406 (C0 records a plan digest even before documents exist).

### 4.3 The identity and versioning scheme

```ts
// Digest primitives and canonicalisation are R2's (artifact hashing); K7 fixes what is hashed.
type Digest = `sha256:${string}`
interface ComponentIdentity {
  kind: ComponentKind              // '@scope/context#compaction.summarizeOldest'
  version: SemVer                  // human handle; breaking change only in a major (REQ-POS-325)
  implDigest: Digest               // digest of the published package artifact, or of the packed local build
}
interface ComponentInstance {
  id: InstanceId                   // = H(kind, implDigest, slot.key incl. major, configDigest, ordinal in slot)
  identity: ComponentIdentity
  slot: SlotKey<unknown>
  configDigest: Digest             // H(canonical(config with every default applied))
  placement: Placement
}
interface ResolvedPlan {
  schema: 'heniochos/plan@1'
  participantClass: 'native' | 'hosted'              // declared, never inferred (A3 REQ-ARCH-105)
  definition?: { digest: Digest; apiVersion: string } // absent for SDK-built plans at C0
  overlays: Digest[]                                  // in application order (§5.5)
  instances: ComponentInstance[]                      // in slot order, chains already sorted
  bindings: {                                         // bound seams, identified by kind and config, not by process
    model: ModelRef                                   // provider, model id, snapshot if exposed (K4)
    profile?: { id: string; digest: Digest }          // K4/I3
    authority: { policyDigest: Digest }               // S3; a reference, never a grant (§5.4)
    sandbox: { backend: string; configDigest: Digest; workspaceManifest?: Digest } // S1/S2
    budget: BudgetVector                              // T3/K1
    secrets: SecretRefName[]                          // names only; values never hashed or stored (§5.4)
  }
  hosted?: {                                          // hosted participants only (H1)
    adapter: ComponentIdentity
    participantVersion: string | 'unknown'            // as reported (mediation: reported)
    capabilityRecordDigest: Digest                    // P8 REQ-POS-1000
    opaque: true
  }
  identified: boolean                                 // false if any instance lacks an implDigest (below)
}
type PlanDigest = Digest                              // = H(canonical(ResolvedPlan)); editor metadata and annotations excluded
```

**Rules.**
1. **What changes a digest.** Code (`implDigest`), any knob value (via `configDigest`), slot, order within a chain, any bound policy, profile, sandbox configuration, workspace manifest, budget vector or model reference, and the overlay stack. Editor annotations (layout, notes), descriptions and the run's task input do not.
2. **Version handles.** `version` is semver for people and for range resolution. Seam and slot contracts carry their major in the key (`SlotKey.major`); a component built for another major is refused at compile time. Breaking seam changes follow P3 REQ-POS-325 (major only, dated deprecation window, machine-checked API report). Definitions carry `apiVersion` with Open Agent Spec's one-year-deprecation idea (F3); a loader that meets a newer `apiVersion` refuses with a typed issue rather than guessing.
3. **Unidentified plans.** A code-built plan may contain a component whose implementation has no digest (an inline closure in application code). Its instance id falls back to the module specifier, the export name and the build digest when available; when none is available the plan is `identified: false`. Such a run is valid and recorded, but `experiments` refuses it as a factor level (REQ-KRN-206), because two runs of "the same" closure cannot be shown to be the same.
4. **Hosted participants.** The plan records the adapter's identity, the participant's reported version, the declared capability record digest and `opaque: true`. Ablations of a hosted participant are limited to the knobs its adapter declares (mode map, sandbox, budget, instruction delivery), so an experiment cannot claim a component-level factor for an opaque participant (A3 F9; thesis T4).
5. **Definitions are artifacts.** A definition document is stored as a content-addressed artifact and referenced by digest from `compose.definition.loaded` (REQ-POS-1406). At C0, before documents exist, the plan itself is stored as an artifact and its digest recorded in `compose.plan.bound`.

### F8 — In-process code is trusted code, and isolation for the rest is cheap enough to be the default: placement follows trust, not convenience

**Claim:** Every extension system read runs in-process components with the host's full authority, two of them say in their own documents that language-level isolation is not a boundary, and a model-authored component hot-loaded in-process is the unsafe case, while a sandboxed child process costs about 10 ms on macOS and a bare spawn about half a millisecond; so in-process placement should require trust admission at an exact digest, and everything else that executes should run out of process under the sandbox.
**Status:** VERIFIED (components as cited; the placement rule is a derivation)
**Evidence class:** derivation
**Evidence:**
- Full authority in process: pi extensions (`docs/research/P3_pi_openclaw.md` F13); DSH plugins and the model-driven `plugin_manager` (`docs/research/P2_deepseek_harness_cordis.md` F13); Omnigent harness and sandbox-provider entry points are "full-code trust", while HTTP-uploaded agent bundles "may not carry server-side code" (`docs/research/P8_meta_harnesses.md` §2.2 extension-surface row); Letta mods (`docs/research/P9_learning_loop_harnesses.md` F16).
- Not a boundary: DSH's `node:vm` host runner "is not a security boundary" (P2 F15); the Cordis paper says untrusted components need "an external sandbox" (P2 F25); Pydantic's `LocalWorkspace('.')` "is not a sandbox" (P5 F4).
- Cost: S1's macOS spike measured about 9–10 ms of added start-up for a Seatbelt-wrapped command (`docs/research/S1_local_sandbox.md` F22, REQ-SEC-113); L1 measured a child spawn at about 0.5 ms on every runtime (`docs/research/L1_ts_runtime_toolchain.md` F14) and a std-only Rust exec wrapper at about 0.8 ms (L1 F18).
- Rules already proposed: untrusted extension code runs out of process (P2 REQ-POS-212); hosted participants run inside a Heniochos sandbox (P8 REQ-POS-1010); the sandbox fails closed (Q-41).
**Retrieved:** 2026-10-22T02:34:34Z–2026-10-22T02:39:37Z
**Counter-evidence:** Out-of-process components lose zero-copy access to in-memory context and pay per-call serialisation; a context strategy that rewrites a large transcript on every step would be slow across a pipe. That is why trusted first-party and admitted components stay in process, and why a component host is long-lived per run rather than spawned per call.
**Implication for the spec:** §4.4. REQ-KRN-216, REQ-KRN-217.
**Outline delta:** EXTENDS meta-plan §5 rows 10 and 21 (component placement is a trust decision).

### 4.4 Placement classes

| Placement | Runs where | Allowed for | Isolation claim | Admission |
|---|---|---|---|---|
| `in-process` | The run's Node process, same realm | First-party components; third-party components admitted by `trust` at an exact `implDigest` | None (trusted computing base of the run) | S6 admission record referenced in the plan |
| `component-host` | A long-lived child process per trust domain per run, started under `sandbox`, speaking a versioned host protocol | Third-party or unadmitted components of any slot kind; any component whose manifest asks for it | Process plus sandbox policy (S1) | Allowed without in-process admission; still needs a resolvable registry entry |
| `sandboxed-exec` | One sandboxed command per call | Executable payloads that a definition *references* as data: test commands for validators, tool commands, hook scripts, skill scripts | Sandbox policy per call; each call is an effect under `authority` | Each execution decided by the run's `DecisionPoint` |
| `hosted-participant` | The whole foreign harness process inside a sandbox | Hosted participants (H1) | Sandbox around the participant (P8 REQ-POS-1010) | H1/H3 |

**Rules.** A component without an admission record cannot be placed `in-process`: the compiler refuses with a typed issue rather than silently moving it (fail closed, Q-41's posture applied to placement). Model-authored components are never `in-process` and never take effect in the run that authored them (P5 F2, REQ-POS-501; P9 REQ-POS-1107). Out-of-process tool providers should be MCP servers where possible (K3 owns the MCP client), so the component-host protocol is needed only for the other slot kinds (open question 6).

### 4.5 Data model and ledger events

The plan is an artifact (§4.3); its digest and instance list are in `compose.plan.resolved` and `compose.plan.bound` (§3.5). Placement facts are `compose.component.placed`. Every component-appended event carries the instance id as `producer`, so `trace` and `evals` can attribute any event to a component and a plan (R1 §5.3).

### 4.6 State transitions (component host)

```mermaid
stateDiagram-v2
  [*] --> Spawning: assemble() finds component-host instances
  Spawning --> Refused: sandbox cannot enforce (Q-41) / binary digest mismatch
  Spawning --> Negotiating: process up inside sandbox
  Negotiating --> Refused: no overlapping host-protocol revision (typed refusal; CONVENTIONS §10)
  Negotiating --> Ready: revision recorded in compose.component.placed
  Ready --> Serving: first call
  Serving --> Serving: calls (each a request/response; events lifted with producer = instance id)
  Serving --> Crashed: exit / protocol violation / call deadline
  Crashed --> Spawning: restart allowed by slot contract and restart budget
  Crashed --> Degraded: removable slot, restart budget spent
  Crashed --> RunFailed: non-removable slot
  Serving --> Stopping: assembly stop()
  Stopping --> [*]
  Refused --> [*]
```

### 4.7 Resource expectations

- In-process: no overhead beyond the call.
- Component host: one spawn per trust domain per run (about 0.5 ms raw spawn, L1 F14) plus sandbox start-up (about 10 ms on macOS, S1 F22; Linux pending S1r1), then per-call serialisation over a pipe. Not measured for the host protocol; L7 should add a microbenchmark when the protocol exists.
- Sandboxed exec: the S1 per-command figure per call.
- Digests: one hash over each plan and definition at compile time; package digests are read from install metadata, not recomputed per run.

### 4.8 Producers and consumers

Producers: `compose` (plans, instance ids), U1/U5 packaging (`implDigest`), S6 (admission records), H1 (capability record digests). Consumers: `experiments` (cells keyed by plan digest), `improve` (promotion candidates as definition digests), `trace` (span attributes), `evals` (score attribution), E4 (reproducible bundles list definition and plan digests), audit projections.

### 4.9 Failure and recovery

- *Digest mismatch at load* (the installed package's digest differs from the digest a definition pins): typed refusal; no fallback to "any version in range" when a digest is pinned.
- *Unidentified plan used as a factor level*: typed refusal by `experiments`.
- *Hosted participant reports a different version from the one declared*: recorded with `mediation: reported`; the run continues, and the plan digest is unaffected because the reported version is outside it.
- *Component host crash*: §4.6.

### 4.10 Authority and security obligations

- Placement is decided by trust, recorded in the plan, and never inferred from what a component claims about itself.
- A component host receives an explicit environment allowlist and no credentials (S1 REQ-SEC-108; P8 REQ-POS-1004); it reaches Heniochos only through its host protocol.
- Secrets never enter digests, plans or definitions (§5.4); only secret reference *names* do.

### 4.11 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-B1 | Changing any knob, slot, chain order, bound policy, budget, sandbox configuration or model reference changes the plan digest; changing only annotations or descriptions does not | fixture-verified (C0) |
| AC-B2 | The same definition and overlays compiled on two machines with the same installed packages yield the same plan digest | fixture-verified (C1) |
| AC-B3 | A plan with an inline anonymous closure records `identified: false`, runs, and is refused as an experiment factor level | fixture-verified (C0 record; C1 refusal) |
| AC-B4 | A third-party component without an admission record is refused `in-process` placement; with `component-host` placement it runs inside the sandbox and its events carry its instance id | fixture-verified (C1) |
| AC-B5 | A real run records `compose.plan.bound` before its first model call, with the plan artifact retrievable by digest | live-executed (C0, in the build-round-1 live leg) |

### 4.12 Tier hypothesis and build round

C0: instance ids, plan digest, plan artifact recorded on every run, the `in-process` and `sandboxed-exec` placements (the latter is the C0 test-command validator's path), the admission check for in-process third-party code. C1: `component-host` placement and its protocol, digest-pinned definitions, hosted-participant plan fields (with H1). C2: none specific to K7.

---

## 5. Part K7-C: the declarative definition format and the config-versus-code boundary

### 5.1 Responsibility and boundary

K7 owns the schema of Heniochos definition documents (Q-21 G1-6): their kinds, envelope, value language, layering, validation and compilation into a resolved plan. Each document kind's *body fields* that belong to another part are owned there: the hosted-participant body by H1, the workflow body by W2, profile content by K4 and I3, policy content by S3 and S7, the workspace manifest by S2, experiment designs by E2. K7 fixes the envelope, the reference and binding mechanisms, the merge algebra and the rules every body must obey.

### 5.2 Alternatives considered

| Option | Verdict | Reason (sources) |
|---|---|---|
| Adopt Open Agent Spec as the native format | Rejected; import/export adapter is a C2 candidate | No slots, ordering, budgets, authority references or plan identity (F3) |
| Pydantic-style capability specs (`Agent.from_spec`) | Shape adopted, not the format | Python-only; no data-only guarantee was checked (P5 F2) |
| goose recipe | Adopted in part: typed parameters with exact template checking, result schema, child references, retry policy | P9 F22; REQ-POS-1109 |
| Code as source with generated documents and an AST merge (Inkeep) | Rejected | Needs a canonical store, a generator and an AST merge; ELv2 terms bar the platform class (P10 F24) |
| YAML with an embedded expression language (MAF PowerFx) | Rejected | No TypeScript runtime found; expression languages grow (P10 F15) |
| YAML with evaluated tags (Cordis `!!js`) | Rejected | Code execution at composition time (P2 F14) |
| **Heniochos documents: versioned kinds, data only, typed references and bindings, overlays, compiled to a plan** | **Chosen** | F3, F4, F12 |

### 5.3 The document model

Every document has the same envelope. YAML (1.2 core schema) and JSON are equivalent surface syntaxes; the canonical form for hashing is canonical JSON (R2 fixes the canonicalisation).

```ts
interface DefinitionDocument<K extends DocKind = DocKind, S = unknown> {
  apiVersion: 'heniochos/v1alpha1'          // typed refusal on an unknown or newer version (§4.3 rule 2)
  kind: K
  metadata: {
    name: string                            // human handle, unique per kind within a source
    version?: SemVer                        // author's version label; the digest is the identity
    description?: string
    labels?: Record<string, string>
    annotations?: Record<string, unknown>   // free for editors (layout, notes); excluded from the plan digest (F3: GUI metadata)
  }
  spec: S
}
type DocKind =
  | 'AgentDefinition'             // a native participant (K7 body)
  | 'HostedParticipantDefinition' // a hosted participant (H1 body; K7 envelope)
  | 'RunSettings'                 // shared run settings: budget, authority policy reference, sandbox, workspace manifest
  | 'Overlay'                     // an ordered patch over another document (§5.5)
  | 'Bindings'                    // disaggregated, environment-specific values: model endpoints, secret reference names (F3)
  | 'WorkflowDefinition'          // W2 body; K7 envelope (C1–C2 with W2)

interface AgentDefinitionSpec {
  participant: 'native'
  parameters?: Parameter[]                  // typed; exact template-variable checking (P9 F22)
  instructions?: { system?: Templatable; sources?: ComponentUse[] }
  model: Ref<'binding' | 'model'>           // usually a binding, so the same definition runs against several models
  profile?: Ref<'binding' | 'profile'>      // K4 resolves; digest recorded
  components: ComponentUse[]                // fill slots (§3.4); order is the tiebreaker inside a chain
  run: RunSettingsSpec | Ref<'run-settings'>
  result?: { schema: JsonSchema }           // declared result schema (P9 F22)
  verify?: { stopOn: InstanceRef[] }        // which validators gate completion (K6 semantics)
  children?: { name: string; definition: Ref<'definition'> }[]   // child participants by reference (P8 F2; W1 semantics)
}
interface ComponentUse {
  id: string                                // document-local instance key; stable target for overlays
  use: `${ComponentKind}@${SemVerRange}` | `${ComponentKind}@sha256:${string}`   // range or exact digest
  slot: string                              // slot key, e.g. 'context/compact'
  with?: Record<string, Value>              // knob values; each key must be a declared knob (§5.6)
}
interface RunSettingsSpec {
  budget: BudgetVector                      // steps, tokens, cost, wall clock … (T3, K1); required for loop compositions
  authority: { policy: Ref<'policy'> }      // a reference to a policy document; requests, never grants (§5.4)
  sandbox: { backend: string; network?: 'none' | Ref<'egress-policy'>; workspace?: Ref<'artifact'> }
}
type Value = null | boolean | number | string | Value[] | { [k: string]: Value } | Ref<RefKind> | Param
type Ref<K extends RefKind> = { ref: `${K}:${string}` }       // 'binding:model.default', 'policy:@scope/authority#deny-first@^0', 'artifact:sha256:…'
type Param = string                         // only inside fields the schema marks templatable: '${params.repo_root}'
```

**Syntax rules (all enforced at parse or schema stage).**
- YAML: core schema only; **no custom tags** (no `!!js` or any executable tag), **no anchors, aliases or merge keys** (alias expansion lets a small file expand without bound, a derivation), duplicate keys rejected, size and nesting caps.
- Unknown keys are rejected, except keys beginning with `_`, which are reserved for third-party extensions and preserved but ignored by Heniochos (A3 §7.3 convention).
- References are resolved, never evaluated: `binding:` against `Bindings` layers supplied at load (missing binding → typed refusal, as Open Agent Spec does for disaggregated components, F3); `artifact:` by digest; component kinds against the host's registry; `policy:`, `profile:`, `run-settings:` and `definition:` by name and version or by digest.
- Secrets appear only as `secretRef: { name }`. A value matching a known credential pattern in any field is rejected on export and flagged at load (F3: sensitive fields excluded by default).

### 5.4 The config-versus-code boundary

The boundary is stated as six rules. Each is checkable by the validator or by the conformance kit.

1. **A definition selects and configures code; it never contains code.** Components are referenced by kind and version range or digest, and resolved against a registry the host builds from installed packages. A definition cannot cause a package to be installed or a module to be imported (P2 F13 shows why model-driven installs are an authority escalation).
2. **No evaluation on load.** The value language is literals, typed references, bindings, parameter placeholders in templatable string fields, and closed selector predicates on overlays (§5.5). There are no functions, no arithmetic and no general expressions (F4; P2 F14; P10 F15).
3. **Executables referenced as data run as effects.** A validator's test command, a tool command or a hook script is an argv array in the document; it runs only as a `sandboxed-exec` effect under the run's `DecisionPoint`, recorded on the ledger (§4.4; P9 F30 counter-evidence).
4. **Definitions request authority; they never grant it.** `run.authority.policy` references a policy. Weaker sandbox modes (Q-41: "named capabilities granted through authority") can be *requested* by name; `authority` decides at bind and at each effect. Repository-scoped layers may only tighten authority, sandbox and budget (S1 REQ-SEC-107; P3 REQ-POS-323).
5. **New behaviour is a new package version.** Anything a definition cannot select (a new strategy, a new tool family) is written as code in a package, admitted by `trust` (S6) and referenced by identity. A learned change to harness *code* follows the same route (P9 REQ-POS-1107); a learned change to a *definition* is a new definition version effective from the next run (F6; P9 F30).
6. **Code-first construction is allowed, but only identified code reaches measurement.** The TypeScript SDK can build a participant directly in code (standalone use). `toDefinition()` compiles it to the same document (Q-21 G1-6) or returns a typed refusal naming each construct the document cannot express (for example an inline closure used as a tool handler); `toPlan()` always succeeds and marks the plan `identified: false` if any instance lacks an implementation digest (§4.3 rule 3).

| Construct | In a definition? | Where it lives instead |
|---|---|---|
| Choosing components, their order constraints and knob values | yes | — |
| Budgets, policy and sandbox references, workspace manifest reference | yes | — |
| Model endpoint, API base URL, credential reference names | via `Bindings` layer | environment or operator layer (disaggregated, F3) |
| Credential values | never | S4 credential mediation |
| A test command, tool command or hook script | as an argv array (data) | executed by `sandbox` as an effect |
| A new strategy, tool family or validator kind | never | a package (code), admitted by `trust` |
| Conditional logic | only closed selectors on overlays | code in a component |
| Inline closures | never | SDK-only; unidentified plans (§4.3) |

### 5.5 Layering: overlays, selectors and provenance

A plan is compiled from one base document plus an ordered stack of layers:

`base definition` → `profile overlays` (K4/I3; selected by model) → `experiment factor overlays` (E2) → `operator and user layers` → `repository layers` (tighten-only) → `Bindings` (values for `binding:` references).

```ts
interface OverlaySpec {
  target: { kind: DocKind; name: string; digest?: Digest }   // pin the base by digest for experiments
  when?: Selector                                            // closed predicate; evaluated at compile, recorded
  ops: OverlayOp[]                                           // applied in order
}
type OverlayOp =
  | { set: { path: Path; value: Value } }                    // per-key, never whole-row replacement (P2 F27 counter-evidence)
  | { remove: InstanceRef }                                   // removes a component instance (refused for non-removable slots)
  | { add: ComponentUse; before?: InstanceRef; after?: InstanceRef }
  | { replace: { instance: InstanceRef; with: ComponentUse } }  // same slot only
type Path = string                                           // 'components[coding-tools].with.edit.strategy'; instance ids, never list positions
type Selector = { all?: Selector[]; any?: Selector[]; not?: Selector } | { key: SelectorKey; eq?: string; in?: string[]; glob?: string }
type SelectorKey = 'model.provider' | 'model.id' | 'participant.class' | 'environment.name' | 'os.platform'
```

- **Provenance.** `compose.explain(plan)` reports, for every key, the value, the layer that set it and whether it is a default: Cordis's ownership routing with a `--dump-config` view (P2 F27), made read-only.
- **Tighten-only layers.** The compiler compares a repository layer's effect on budget, sandbox and authority references against the layer below and refuses any widening with a typed issue.
- **Profiles.** A harness profile can be expressed as an overlay with a `when` selector on the model; its assumption-debt records stay K4/I3's (REQ-POS-514). Whether profiles are *only* overlays is K4's decision (open question 4).

### 5.6 Knobs and the effect-test rule (OL-114)

### F9 — Configured limits in shipped harnesses can be inert, so every knob a definition can set must be declared with an observable effect and a test that shows the effect

**Claim:** In Omnigent a wall-clock cap is plumbed through configuration with no enforcement site found and a session cap appears only as tool-description text, and CONVENTIONS already reports a parameter with no observable effect as inert; for a harness factor to be measurable, each knob must declare what it changes and pass a test that changes it.
**Status:** VERIFIED (the inert-cap observation is P8's, itself PARTIALLY VERIFIED by grep; the rule is a derivation)
**Evidence class:** derivation
**Evidence:** `docs/research/P8_meta_harnesses.md` F10 ("`RuntimeCaps.execution_timeout` … is plumbed from CLI and deploy config, but no read of it was found outside configuration") and the §2.2 multi-agent row ("`max_sessions` appears only as text in the tool description; no enforcement site was found"); P8 REQ-POS-1014 (every configured limit has a conformance test showing that it fires); `docs/research/CONVENTIONS.md` §9.2 ("A parameter with no observable effect is reported as *inert*, not as a result"). Derivation: an experiment that varies an inert knob measures noise and reports it as a factor; only a declared observable plus a passing effect test excludes that.
**Retrieved:** 2026-10-22T02:33:47Z (CONVENTIONS); 2026-10-22T02:35:33Z (P8)
**Counter-evidence:** Some knobs have effects only under conditions a fixture may not reach (a compaction threshold on a short transcript). The rule therefore lets a knob declare a precondition; the effect test must establish the precondition, and a knob set where its precondition cannot hold is reported `dormant` at compile time.
**Implication for the spec:** The rules below; REQ-KRN-215.
**Outline delta:** Discharges OL-114 for components and definitions; EXTENDS REQ-POS-1014 from limits to every knob.

**Rules.**
1. Every configurable field of a component is a `KnobSpec` in its manifest (§3.3): schema, default, the observable it changes (`EffectDescriptor`: ledger event kinds or fields, model-visible request bytes, sandbox exec arguments, or a decision outcome) and an effect-test id.
2. The validator rejects a `with` key that is not a declared knob, and a value outside the knob's schema.
3. The part's conformance kit runs each effect test: it executes a recorded fixture twice with two values of the knob (including the default) and asserts that the declared observable differs. A knob whose test does not show a difference is **inert**; an inert knob fails the kit and blocks publication of that component version.
4. Limits additionally get a "fires" test (P8 REQ-POS-1014): the limit is crossed and the typed exit or refusal is observed.
5. A knob set where its declared precondition cannot hold in the plan (for example a summariser threshold when no summariser is in the plan) is reported `dormant` at compile; `experiments` refuses a factor over a dormant knob or over a knob whose effect test has not passed for the installed `implDigest`.
6. Run-level knobs (budget dimensions, sandbox network) follow the same rule, owned by their parts (T3, S1/S2).

### 5.7 State transitions (definition to run)

```mermaid
stateDiagram-v2
  [*] --> Source: file / registry / SDK toDefinition()
  Source --> Parsed: safe parse (no tags, aliases, duplicates)
  Parsed --> SchemaValid: kind + apiVersion schema; unknown keys rejected
  SchemaValid --> Resolved: components against registry; refs and bindings; overlays selected
  Resolved --> Checked: static checks (slots, ordering, ids, params, knobs, placement vs trust, tighten-only, run seams not slots, budgets present)
  Checked --> Compiled: overlays applied; chains sorted; defaults applied; canonicalised; plan digest
  Compiled --> Bound: assemble(plan, seams); secrets resolved by S4; policy loaded by S3
  Bound --> Running: Participant.start(runSpec, env); compose.plan.bound appended
  Running --> Ended: typed run outcome (A3 REQ-ARCH-122)
  Parsed --> Rejected
  SchemaValid --> Rejected
  Resolved --> Rejected
  Checked --> Rejected
  Bound --> Rejected: refusal (missing seam, admission, sandbox cannot enforce)
  Rejected --> [*]: compose.definition.rejected with stage, path, source location
  Ended --> [*]
```

Static checks at the `Checked` stage, all pure and all reported together rather than first-failure:
- every slot's cardinality satisfied; non-removable slots filled; no run seam named as a slot (F5);
- chains sortable (no cycle, every `requires` present);
- instance ids unique; every `remove`/`replace`/`set` target exists;
- every `${params.x}` defined, every parameter used, types match (P9 F22);
- every `with` key a declared knob; dormant knobs reported;
- placement admissible (§4.4);
- tighten-only layers do not widen (§5.5);
- loop compositions (kernel-based) carry a complete budget vector (P2 REQ-POS-200);
- no inline secret values.

### 5.8 Worked examples: the reference agent and three ablation variants

Component kinds, knob names and values below are **illustrative**: K2–K6 choose the real components and defaults. `@scope` stands for the npm scope L4 will fix (A3 §5.3). Digests are elided.

**Shared run settings** (one document, referenced by every cell, so budgets are matched by construction):

```yaml
apiVersion: heniochos/v1alpha1
kind: RunSettings
metadata: { name: coding-matched, version: 1.0.0 }
spec:
  budget: { steps: 60, inputTokens: 400000, outputTokens: 40000, costUsd: 2.00, wallClockSeconds: 1800 }
  authority: { policy: { ref: "policy:@scope/authority#deny-first@^0" } }   # a reference; S3 decides
  sandbox: { backend: local, network: none }                                # Q-41: on and fail-closed
```

**Reference coding agent** (the C0 composition U2 ships; written here as the C1 document it compiles to):

```yaml
apiVersion: heniochos/v1alpha1
kind: AgentDefinition
metadata:
  name: reference-coding
  version: 0.1.0
  description: Reference coding agent (C0 composition, coding domain per Q-21 G1-5)
  annotations: { editor.layout: {} }            # excluded from the plan digest
spec:
  participant: native
  parameters:
    - { name: test_argv, type: string-list, required: true }
  instructions:
    system: "You are a coding agent. Work only inside the workspace."
  model:   { ref: "binding:model.default" }      # supplied by a Bindings layer; same definition, any model
  profile: { ref: "binding:profile.auto" }       # K4 resolves per model; digest recorded
  components:
    - { id: control,      use: "@scope/kernel#control.toolLoop@^0",          slot: kernel/control.strategy }
    - { id: assemble,     use: "@scope/context#assemble.stableFirst@^0",     slot: context/assemble }
    - { id: compact,      use: "@scope/context#compact.summarizeOldest@^0",  slot: context/compact,
        with: { triggerFractionOfWindow: 0.8, keepRecentFraction: 0.2 } }
    - { id: coding-tools, use: "@scope/tools#coding.basic@^0",               slot: tools/provider,
        with: { edit: { strategy: exact-unique } } }
    - { id: args-repair,  use: "@scope/tools#args.repair@^0",                slot: tools/args }
    - { id: args-strict,  use: "@scope/tools#args.validateStrict@^0",        slot: tools/args }
    - { id: spill,        use: "@scope/tools#output.spillToHandle@^0",       slot: tools/output,
        with: { thresholdChars: 10000 } }
    - { id: agents-md,    use: "@scope/instructions#agentsMd@^0",            slot: instructions/source }
    - { id: tests-pass,   use: "@scope/verify#testCommand@^0",               slot: verify/validator,
        with: { argv: "${params.test_argv}", onNotScorable: escalate } }    # argv is data; runs as a sandboxed effect
  verify: { stopOn: [tests-pass] }
  run: { ref: "run-settings:coding-matched@1" }
  result:
    schema: { type: object, required: [summary], properties: { summary: { type: string } } }
```

`args-repair` and `args-strict` sit in one chain; their manifests declare the order (`args-strict` `wrappedBy: [args.repair]`), so document order is only the tiebreaker (REQ-POS-500, REQ-POS-507).

**Ablation A1, no compaction** (thesis T3; tests whether the compaction component earns its cost):

```yaml
apiVersion: heniochos/v1alpha1
kind: Overlay
metadata: { name: ablate-compaction }
spec:
  target: { kind: AgentDefinition, name: reference-coding }   # pinned by digest inside an experiment
  ops:
    - remove: compact            # allowed: context/compact is removable (§3.4)
```

**Ablation A2, edit strategy** (a knob-level factor, the per-model edit-contract choice of P11 REQ-POS-1311):

```yaml
apiVersion: heniochos/v1alpha1
kind: Overlay
metadata: { name: edit-drift-tolerant }
spec:
  target: { kind: AgentDefinition, name: reference-coding }
  ops:
    - set: { path: "components[coding-tools].with.edit.strategy", value: drift-tolerant-cascade }
```

The overlay compiles only if `edit.strategy` is a declared knob of `coding.basic` whose effect test has passed (§5.6).

**Ablation A3, no in-loop validator** (thesis T6; completion no longer waits for the test command):

```yaml
apiVersion: heniochos/v1alpha1
kind: Overlay
metadata: { name: ablate-validator }
spec:
  target: { kind: AgentDefinition, name: reference-coding }
  ops:
    - remove: tests-pass
    - set: { path: "verify.stopOn", value: [] }
```

Because in-loop validators and offline scorers are separate (A3 §3.1 split rule), the trial is still scored by an `evals` scorer that runs the same tests after the run in its own sandbox (E1 REQ-EVAL-117), so A3 measures the validator's effect on outcomes rather than removing the measurement.

**Participant variant H, hosted Codex** (not an ablation: a participant-class factor for the four-leg demonstration, P12 REQ-POS-1401; body fields are H1's):

```yaml
apiVersion: heniochos/v1alpha1
kind: HostedParticipantDefinition
metadata: { name: codex-hosted }
spec:
  participant: hosted
  adapter: "@scope/hosting-codex#appServer@^0"   # H1
  with: { approvalRouting: decision-point }       # adapter knobs only (§4.3 rule 4)
  run: { ref: "run-settings:coding-matched@1" }   # same budget, policy and sandbox as the native cells
```

**How the cells are identified** (E2 owns the experiment design; this shows only what K7 hands it):

| Cell | Base | Overlays | Participant class | Plan digest |
|---|---|---|---|---|
| reference | `reference-coding` | — | native | `sha256:…` (P0) |
| A1 | `reference-coding` | `ablate-compaction` | native | differs from P0 by the removed instance |
| A2 | `reference-coding` | `edit-drift-tolerant` | native | differs from P0 by one `configDigest` |
| A3 | `reference-coding` | `ablate-validator` | native | differs from P0 by the removed instance and `verify` |
| H | `codex-hosted` | — | hosted (opaque) | its own digest; comparable to P0 only at the participant level |

Every cell references the same `RunSettings` digest, so a matched budget is a property of the documents, checkable before any trial runs.

### F12 — OL-093 readout: the builder hypothesis holds; the composition model is expressible as data without code, with one bounded exception

**Claim:** The reference coding agent and three ablation variants are fully expressed in the document format above, because behaviour enters only through registered components selected by identity; the only constructs the format cannot express are inline closures, which remain available in code but yield unidentified plans, so a later visual editor can edit data alone.
**Status:** VERIFIED (by construction in this note; not exercised by a loader, which does not yet exist)
**Evidence class:** derivation
**Evidence:** §5.8 (reference agent, A1–A3, variant H) and §5.4 rule 6. P12 F6 names the condition under which the builder non-goal would change: "K7 finding that the declarative document cannot express the composition model without code" (`docs/research/P12_positioning_and_g1_readout.md` F6). Inkeep's AST merge is needed only because code is its source (`docs/research/P10_orchestration_platform_screen.md` F24).
**Retrieved:** 2026-10-22T02:35:33Z–2026-10-22T02:35:56Z (P12, P10)
**Counter-evidence:** The examples use illustrative components; a real K2–K6 component might need configuration that is awkward as data (for example a regex-heavy redaction rule). Such a need is met by a component with typed knobs, not by an expression language. Demand for builders among non-developers remains (P10 §7.2), but G1-1 fixed the persona as parts adopters.
**Implication for the spec:** OL-093 is discharged as "confirmed". OL-106 stands: no visual builder in spec 1 (REQ-POS-1403, REQ-POS-1214).
**Outline delta:** CONFIRMS OL-093 and OL-106.

### 5.9 The code-first SDK, the authoring skill and the builder question

```ts
// U1 owns the SDK surface; K7 fixes what it must compile to.
interface ParticipantBuilder {
  use<C>(component: ComponentUse | Component<C>, opts?: { id?: string }): ParticipantBuilder
  run(settings: RunSettingsSpec | Ref<'run-settings'>): ParticipantBuilder
  toDefinition(): Result<DefinitionDocument<'AgentDefinition'>, Refusal[]>   // typed refusal per inexpressible construct (§5.4 rule 6)
  toPlan(reg: ComponentRegistry, layers?: Overlay[]): ResolvedPlan            // always succeeds; may be identified: false
}
declare function defineAgent(meta: DefinitionDocument['metadata']): ParticipantBuilder
// Round-trip obligations (REQ-POS-1206): compile(toDefinition(b)) and toPlan(b) yield the same plan digest;
// document → plan → document is lossless; toDefinition() is idempotent across a parse.
```

- **Agent Skill.** A SKILL.md shipped with the format teaches an agent to write and repair definitions using only the published JSON Schema and the `validate` command, following CrewAI's authoring skill for `crewai.flow/v1` (P10 F18). An agent-authored definition passes the same static validation as a human one and takes effect only from a new run (§5.4 rule 5).
- **Editors later.** A later editor writes only documents, through local endpoints absent in headless deployments, and rejects executable keys (P10 REQ-POS-1214); annotations carry its layout, as Open Agent Spec's `metadata` does (F3).

### F11 — OBS-P10-004 readout: no OSI-licensed project was confirmed to ship two-way visual and code sync over a declarative document; several new self-described entrants are unverified leads

**Claim:** Langflow 1.12.x documents flows as serialisable objects built in a visual editor or created through its API, with no code-first SDK that compiles to the flow document on the page read, and a bounded search found four other projects that describe visual editing over YAML (one "bi-directional YAML sync [alpha]") whose licences and mechanisms were not checked.
**Status:** PARTIALLY VERIFIED (Langflow docs page fetched; the other projects are search-result self-descriptions only)
**Evidence class:** official-docs (Langflow docs); vendor-claim (search-result self-descriptions)
**Evidence:** `https://docs.langflow.org/concepts-flows` (version 1.12.x), fetched 2026-10-22T02:39:53Z: "Langflow flows are fully serializable"; flows can be created "with the Langflow API, but the Langflow team recommends using the visual editor". Web search between 02:39:53Z and 02:43:14Z returned self-descriptions for Runsight ("Visual canvas | ReactFlow-based editor with bi-directional YAML sync. `[alpha]`"), selectools (builder with a live Python/YAML code panel and YAML/Python import), Astromesh Cortex (YAML editor and visual builder over an agent schema) and CAPO ("Visual DAG builder ↔ YAML ↔ Code, all synchronized"); Inkeep's README repeats its "full 2-way sync" claim (already dispositioned in P10 F24).
**Retrieved:** 2026-10-22T02:39:53Z (Langflow); 2026-10-22T02:39:53Z–2026-10-22T02:43:14Z (search)
**Counter-evidence:** The four leads may well be OSI-licensed and genuinely two-way; they were not read. If they are, they support rather than weaken the K7 design: each pairs an editor with a *document* (YAML) as the source of truth, which is the G1-6 shape.
**Implication for the spec:** No design change. OBS-P10-004 stays open with a narrower question (proposed superseding row OBS-K7-001): check licence and mechanism of the four leads at X5.
**Outline delta:** CONFIRMS OL-106 (document-first editors are the cheap path); EXTENDS OL-013 discovery with four leads.

### 5.10 Data model and ledger events

Documents are content-addressed artifacts (§4.3 rule 5). Loading, rejection and compilation are the `compose.definition.*` and `compose.plan.*` events of §3.5. A rejected document records every issue with its stage, document path and source location, so a CI job, an editor or an authoring skill can show the error where it is.

### 5.11 Producers and consumers

Producers of documents: people, the code-first SDK (`toDefinition`), the authoring skill, `improve` (I1: candidate definition versions), K4/I3 (profile overlays), E2 (factor overlays), operators (`Bindings`). Consumers: `compose` (load, validate, compile), `server` (U4: start a run from a definition), `workflows` (W2: nodes reference definitions), `subagents` (W1: child definitions), `experiments` (E2), E4 bundles, U3's read-only views.

### 5.12 Failure and recovery

| Failure | Behaviour |
|---|---|
| Malformed YAML, executable tag, alias, duplicate key | `parse` issue; nothing else runs |
| Unknown or newer `apiVersion`, unknown key | `schema` issue (typed refusal, never best-effort) |
| Component not installed, range unsatisfied, digest mismatch | `resolve` issue naming the component and the registry |
| Missing binding or secret reference | `resolve` issue at compile, or `bind` refusal if supplied late |
| Static check failures | all reported together with paths (§5.7) |
| Repository layer widens authority, sandbox or budget | `static` issue; the layer is rejected, not partially applied |
| Overlay targets a different base digest than pinned | `resolve` issue (experiments pin bases by digest) |
| Definition valid but sandbox cannot enforce at bind | `bind` refusal with S1's typed reason (Q-41) |

Nothing partial ever runs: compile is all-or-nothing, and a rejected document leaves no run.

### 5.13 Authority and security obligations

- No code execution on load (§5.4 rules 1–2); the parser runs with tags, aliases and merge keys disabled.
- Definitions request; `authority` grants (rule 4). Tighten-only repository layers.
- No secret values in documents, plans, digests or `compose.*` events; reference names only, resolved by S4 at bind.
- Downloaded or shared definitions are as safe to *load* as local ones, because loading cannot execute anything; *running* them is governed by the same authority and sandbox as any run.
- Agent-authored definitions are untrusted input until validated and admitted, and take effect only from a new run.

### 5.14 Resource expectations

Parsing and validating a document of tens of components is a millisecond-scale pure computation (not measured; the cost is dominated by registry lookups, which read installed package metadata). Documents and plans are kilobytes. No paid calls.

### 5.15 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-C1 | The reference coding agent and ablations A1–A3 (and variant H with H1) load, validate and compile; each yields a distinct plan digest; all share the `RunSettings` digest | fixture-verified (C1) |
| AC-C2 | A document with a YAML executable tag, an alias, an undeclared knob, an unused or undefined parameter, a removed non-removable slot, a run seam as a slot, an inline credential or a widening repository layer is rejected at the stated stage with a path | fixture-verified (C1) |
| AC-C3 | SDK → document → plan → document round-trips losslessly, and the SDK path and the document path give the same plan digest | fixture-verified (C1) |
| AC-C4 | Every knob of every C0 component has a passing effect test; an injected inert knob fails the kit | fixture-verified (C0) |
| AC-C5 | An agent using the authoring skill produces a valid definition for a stated task without human edits, and the definition passes `validate` | live-executed (C1) |
| AC-C6 | One ablation experiment (reference vs A1) runs end to end with matched budgets from the shared `RunSettings`, and E2 attributes the cells by plan digest | live-executed (C1, with E2) |

### 5.16 Tier hypothesis and build round

Per meta-plan §5 row 10 ("declarative harness definitions C1"): the document format, loader, overlays, `Bindings`, round-trip and authoring skill are **C1**. **C0** carries what C1 builds on: the plan schema and digest (§4), the knob registry with effect tests for C0 components (§5.6), the data-only and secrets rules applied to plans, and the SDK's `toPlan()`. Whether a minimal `AgentDefinition` loader (no overlays, no workflows) should move into C0 is X4's call (open question 7).

---

## 6. Part K7-D: the standalone-adoption conformance test

### 6.1 Responsibility and boundary

K7 specifies the **standalone-adoption test** (SAT): the shape every part's conformance kit must take, the shared bare loop it runs against, the flagship adoption scenarios and the composition census. L7 owns the test infrastructure, fixtures and CI; `testkit` (A3 Foundation) hosts the bare loop and the kit runner; each part's contract owner (§7) writes its scenarios and knob effect tests.

### 6.2 Alternatives considered

| Option | Verdict | Reason (sources) |
|---|---|---|
| A docs page and adoption example per part (A3 REQ-ARCH-110 alone) | Insufficient | An example can silently import other parts; nothing fails |
| Per-part unit tests | Insufficient | They can construct collaborators from other parts and never show adoption without them |
| Testing parts only through the kernel | Rejected | Proves the opposite of standalone adoption |
| Live probing of declared behaviour (Omnigent's harness bench) | Adopted as a stage | "does policy DENY actually block a call" is the right question form (`docs/research/P8_meta_harnesses.md` F3) |
| Backend and adapter conformance suites (pi-telemetry, Haystack stores, Heniochos ledger backends) | Adopted as precedent | P3 F12; P10 F21; P3 REQ-POS-308 |
| **A kit per part: static isolation, public API only, a shared bare loop, contract scenarios, knob effects, a foreign-loop stage, a live leg, plus a census over compositions** | **Chosen** | F13, F14 |

### F13 — The standalone claim is falsifiable only by a kit that runs each part against a hand-rolled loop with no other Heniochos part available, checks the package graph statically and exercises every declared knob

**Claim:** The evidence names what would refute the parts persona ("a hand-rolled loop cannot adopt `budget`, `authority` or `sandbox` without the kernel"), which parts a hand-rolled loop adopts first and the 100-line scaffold to test them against, and the four properties a part needs to avoid being forked; a conformance kit that checks the dependency closure, restricts itself to the public API, attaches the part to a bare loop, asserts fail-closed defaults and policy neutrality, and runs knob effect tests turns each of those into a failing test.
**Status:** UNVERIFIED (a design derivation; adoption is measured only when kits run in build round 1)
**Evidence class:** derivation
**Evidence:**
- Refutation condition: `docs/research/P12_positioning_and_g1_readout.md` F1, "What would change it".
- Adoption order and scaffold: `budget`, `authority`, `context`, `sandbox`, then `hosting`, each "with a conformance kit that runs against a 100-line loop like the paper's scaffold" (`docs/research/P11_eleven_system_study.md` F22, REQ-POS-1305); the scaffold's own defects show which contracts matter (P11 F9).
- Fork-avoidance properties: seam stability, policy neutrality, host-overridable decisions and a protocol alternative (`docs/research/P3_pi_openclaw.md` F35); product defaults live in compositions and parts fail closed (P3 §4.3 lesson 7; P12 F3).
- Standalone contract per part: A3 REQ-ARCH-110 ("conformance test that runs without the kernel, the reference agent, or any part outside its declared dependencies").
**Retrieved:** 2026-10-22T02:35:03Z–2026-10-22T02:35:56Z
**Counter-evidence:** Passing a kit shows a part *can* be adopted, not that anyone will adopt it: builders may copy a dozen-line mechanism rather than import it (P11 F22 counter-evidence). The kit also cannot detect seam churn over time; REQ-POS-325's API report covers that.
**Implication for the spec:** §6.3–§6.6. REQ-KRN-221 to REQ-KRN-224, REQ-KRN-227.
**Outline delta:** Discharges OL-036's test obligation (H7 becomes a per-part CI gate); EXTENDS REQ-POS-1305 to every standalone part.

### 6.3 Interfaces

```ts
// testkit (L7 infrastructure; K7 fixes the contract)
interface BareLoop {                         // ≈100 lines, deliberately framework-free (P11 F22)
  model: ModelClient                         // record/replay fixture by default; live client in live legs
  tools: Record<string, (args: unknown) => Promise<ToolResult>>   // its own dispatch, no Heniochos tools
  attach: {                                  // the only places a part may hook in
    beforeModel?(req: ModelRequest): Promise<ModelRequest | Refusal>
    afterModel?(ev: ModelEvent[]): Promise<void>
    beforeTool?(call: ToolCall): Promise<ToolCall | Refusal>
    afterTool?(call: ToolCall, result: ToolResult): Promise<void>
    onEnd?(outcome: RunOutcome): Promise<void>
  }
  run(task: string, limits: { maxSteps: number }): Promise<RunOutcome>
}
interface StandaloneKit {
  part: PartId; version: SemVer; implDigest: Digest
  declaredDependsOn: PartId[]                // must equal the part table (§7) and the package manifest
  scenarios: Scenario[]                      // owner-written contract scenarios (§6.4 stage S3)
  knobs: KnobEffectTest[]                    // one per declared knob (§5.6)
  limits: LimitFiresTest[]                   // one per limit knob (REQ-POS-1014)
  foreignLoop?: Scenario[]                   // C1 stage S5
  live?: Scenario[]                          // stage S6, for parts whose contract is about real backends
  example: { file: string }                  // the adoption example; compiled and run in CI, reused by U6 docs
}
interface Scenario { id: string; seams: SeamName[]; layer: 'fixture-verified' | 'live-executed'; run(ctx: KitContext): Promise<Assertion[]> }
type KitOutcome = 'passed' | 'failed' | 'not-run'   // not-run carries a reason (e.g. no sandbox on runner); never counted as passed (E1 REQ-EVAL-102 vocabulary)
interface ConformanceReport {
  part: PartId; version: SemVer; implDigest: Digest; kitVersion: SemVer
  runtime: { node: string; os: string; arch: string }
  stages: Record<'S0' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6', { outcome: KitOutcome; details: Assertion[] }>
  knobs: { name: string; outcome: KitOutcome; observed: string }[]
  at: Instant
}
```

**Standalone-adoption story for `testkit` itself.** The bare loop and kit runner are usable by a third party writing a part, a backend or a foreign adapter (for example a new sandbox backend runs the `sandbox` kit), with no other Heniochos part.

### 6.4 The test, stage by stage

| Stage | What it checks | How | Fails when |
|---|---|---|---|
| **S0 Static isolation** | The part's dependency closure is `contracts` plus its declared `depends_on`, with no composition (`kernel`, `reference-agent`, `sdk`, `server`, `web`, `expose`) and no `compose` unless declared; no runtime-specific API in a core part | Package-graph and import-graph check (REQ-ARCH-112; L1 REQ-PLAT-101) | Any undeclared Heniochos import, or a `Bun.*`/`Deno.*` use in a core part |
| **S1 Public API only** | The kit and the adoption example import only exported entry points | Checked against the part's machine-generated API report (P3 REQ-POS-325) | A deep import |
| **S2 Bare-loop adoption** | The part attaches to the bare loop through `attach` hooks or by wrapping the loop's model client or tool dispatch, with in-memory implementations of any seam outside its declared dependencies | Replay fixture model; module-resolution audit asserts no kernel or composition module loaded | The part needs a kernel, composer or undeclared part to function |
| **S3 Contract scenarios** | Owner-written scenarios, which must include: (a) a typed refusal when required configuration or a seam is missing (fail closed; P12 F3); (b) every embedded policy (retry, failover, compaction trigger, persistence, telemetry export) switchable off and each attempt observable (P3 REQ-POS-327); (c) emitted events use the part's namespace and the R2 envelope; (d) teardown reverts every registration (P2 F25: inverses are author obligations, so tests must check them) | Bare loop plus fixtures | Any assertion fails |
| **S4 Knobs and limits** | Each declared knob changes its declared observable; each limit fires | §5.6 rules 3–4 | Inert knob or silent limit |
| **S5 Foreign loop** (C1) | The S2 scenarios pass with the part attached to one foreign loop's seams (for example pi-agent-core's `prepareRequest`/`beforeToolCall`, P3 F2) | Adapter in `testkit` | The part assumes Heniochos's loop shape |
| **S6 Live leg** | For parts whose contract concerns real backends (`sandbox`, `model`, the `ledger` disk store, `hosting`): one scenario against the real thing | Live CI leg (S1 probes for the sandbox, REQ-SEC-113) | The real backend contradicts the fixture behaviour |

### 6.5 Composition census

### F14 — Per-part acceptance can pass while a composition never calls the part, so every shipped composition needs a census that proves each bound part has an exercised call site

**Claim:** A part that passes its own kit can still be absent from, or unreachable in, the composition that claims to use it; only a composed run that asserts a call into every bound part and component can detect that, so every shipped composition should carry a census.
**Status:** VERIFIED (as a derivation; the failure pattern is recorded in an accepted note)
**Evidence class:** derivation
**Evidence:** Derivation: a per-part test constructs the part itself, so it is satisfied whether or not any composition wires the part in; the only observation that distinguishes "wired" from "built" is a call reaching the part during a run of the composition. The accepted note `docs/research/A4_prior_program_lessons.md` F5 records this pattern ("machinery is built and unit-tested but never wired, mounted or deployed"), and the register routes it to K7 acceptance and L7 (FND-A4-001: "no Heniochos unit currently owns a composition-census check").
**Retrieved:** 2026-10-22T02:39:37Z (A4 F5 and FND-A4-001 read)
**Counter-evidence:** A census proves a call happened, not that the call was meaningful. It is a floor below the composition's own acceptance tests, not a substitute for them.
**Implication for the spec:** REQ-KRN-224 and the rules below.
**Outline delta:** EXTENDS OL-036 and meta-plan §5 row 15a (L7 test strategy) with a composition-level gate.

**Census rules.**
1. For each shipped composition (`reference-agent`, the research composition at C1, the `sdk` default compositions, and each published ablation overlay), CI compiles its plan and runs one fixture task.
2. Every bound run seam receives at least one call, and every component instance in the plan either appends at least one event carrying its instance id as `producer` or declares `silent` with a reason in its manifest (§3.3).
3. The census report lists, per instance, its call count and first event; an instance with zero calls and no `silent` declaration fails CI.
4. The invariants of F5 are asserted on the same run: budgets enforced, checkpoint before the first side effect, a decision recorded before the first effect.

### 6.6 Flagship adoption scenarios

| Id | Adopted parts | Without | Steps (abridged) | Asserts | Layer and tier |
|---|---|---|---|---|---|
| **S-HR1** | `ledger`, `sandbox`, `evals` | `kernel`, `compose`, `authority`, `budget`, any composition | The bare loop calls a model; appends its own events (`_app.*`, the extension prefix, until R2 names the convention) to a local `ledger` store; runs each command through the local `sandbox` with no `DecisionPoint` (so every weakening request is refused); after the run an `evals` scorer reads the run through `LedgerReader` and records a score | Run events present with mediation; sandbox denied a write outside the workspace and direct egress; score recorded against the run id; no kernel or composition module loaded | fixture-verified C0; **live-executed C0** (real model, real sandbox, real ledger, one eval: Q-19's round-1 shape) |
| **S-HR2** | `budget`, `authority` | `kernel`, `compose` | The bare loop asks `DecisionPoint` before each tool call (deny by default, P11 REQ-POS-1303) and reserves and consumes budget around each model call | Undecided tool denied; budget exhaustion ends the run with a typed exit; reservations recorded | fixture-verified C0 |
| **S-HR3** | `hosting`, `sandbox`, `authority`, `ledger` | `kernel` | A first-class hosted participant runs inside the sandbox; its permission requests reach `DecisionPoint`; its events are lifted with `mediation: reported` | Permission routed; participant confined; events present | live-executed C1 (with H1) |
| **S-HR4** | `compose` alone | everything else | CI validates and compiles a definition against an installed registry | Typed issues with paths; same plan digest on two runners | fixture-verified C1 |

**S-HR1 and the single decision point.** A3 REQ-ARCH-103 (one decision point decides every effect) binds Heniochos participants (the kernel and hosting adapters). A hand-rolled loop that adopts only `ledger`, `sandbox` and `evals` has no decision point by choice; its only control is the sandbox's deny-default policy, which cannot be weakened without `authority` (Q-41). S-HR1 records `authority: absent` on the run, which is exactly why A3 F11 and this note make `authority` and `budget` standalone-required: S-HR2 shows how the same loop adds them.

### 6.7 Data model and ledger events

Conformance and census reports are release artifacts (JSON, `ConformanceReport` above), published with each part version and referenced by U5's distribution metadata. Kit runs use an in-memory or temporary ledger; they emit no events into user ledgers. A census run's events carry the composition's plan digest, so a failing census points at the plan instance that was never called.

### 6.8 State transitions (kit pipeline)

```mermaid
stateDiagram-v2
  [*] --> S0_static
  S0_static --> Failed: undeclared dependency
  S0_static --> S1_api
  S1_api --> Failed: deep import
  S1_api --> S2_bareLoop
  S2_bareLoop --> Failed: needs kernel or composer
  S2_bareLoop --> S3_contract
  S3_contract --> S4_knobs
  S4_knobs --> Failed: inert knob or silent limit
  S4_knobs --> S5_foreign: C1 parts
  S4_knobs --> S6_live: parts with real backends
  S4_knobs --> Report: otherwise
  S5_foreign --> S6_live
  S6_live --> NotRun: backend unavailable on runner (reason recorded)
  S6_live --> Report
  NotRun --> Report
  Failed --> Report
  Report --> [*]: release gate reads the report
```

### 6.9 Producers and consumers

Producers: each part's contract owner (scenarios, knob tests), L7 (bare loop, runner, CI), K7 (SAT contract, census rules). Consumers: release gating (U1, L4: no part version ships without a passing report for its tier), U5 (distribution metadata), U6 (adoption examples become docs), O4 checklist item 4 ("a standalone contract and adoption example per part"; DECISIONS Q-20), X4 (live-leg plan), E2 (knob effect results gate factors, §5.6 rule 5).

### 6.10 Failure and recovery

- A failing stage blocks release of that part version; earlier versions stay published.
- `not-run` (for example no sandbox-capable runner, or a Windows leg under Q-42) is reported with its reason and never counted as a pass; a part whose tier requires the live leg cannot ship on `not-run`.
- Flaky scenarios are quarantined only by an explicit, dated record in the kit, visible in the report.

### 6.11 Authority and security obligations

Kits run in CI with no credentials except the live legs, which take credentials from the build's CI secret store (L7), never from committed files, and pass them to children only through the explicit environment allowlist (S1 REQ-SEC-108). The sandbox live leg uses S1's five probes (REQ-SEC-113). Kits for `authority` must include a scenario showing that no runtime input (prompt content, tool output, mode switch) lowers the default floor (P11 REQ-POS-1302).

### 6.12 Resource expectations

Fixture stages run in seconds per part on replay fixtures (no model spend). S-HR1's live leg needs one short real model task and one sandboxed command per run: cents per run at cheap-tier list prices, charged to the build round's live plan (X4), not to this program's Q-17 cap. The census adds one fixture run per shipped composition and overlay.

### 6.13 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-D1 | Every C0 standalone part (§7) has a kit whose S0–S4 pass on the reference Node LTS lines | fixture-verified (C0) |
| AC-D2 | S-HR1 passes live: real model, real local sandbox, real ledger store, one score, no kernel or composer loaded | live-executed (C0) |
| AC-D3 | S-HR2 passes with fixtures | fixture-verified (C0) |
| AC-D4 | The census passes for the reference agent; deleting one component's wiring in a test build fails it | fixture-verified (C0) |
| AC-D5 | `budget` and `authority` pass S5 inside one foreign loop | fixture-verified (C1) |
| AC-D6 | Conformance reports are published with each part release | public (C1) |

### 6.14 Tier hypothesis and build round

C0 (build round 1): the bare loop, S0–S4 and S6 for the C0 standalone parts (`ledger`, `effects`, `budget`, `model`, `sandbox`, `authority`, `evals`; `context`, `tools`, `instructions`, `verify` at their C0 slices), S-HR1 live, S-HR2, the census for the reference agent. C1: S5 foreign-loop stage, S-HR3 and S-HR4, kits for C1 parts as they land, public reports.

---

## 7. Per-part ownership: every A3 part gets a standalone contract owner

### F15 — The standalone-required set is Q-20's six subsystems plus `budget`, `authority` and `hosting`, and the next adoption tier is `context`, `tools`, `instructions` and `verify`

**Claim:** The operator's G1 persona names the parts adopters take (sandbox, authority, budget, ledger, hosting, evals), Q-20 names six standalone subsystems, A3 proposed adding `budget`, `authority` and `hosting`, and P11's derived adoption order puts `budget`, `authority`, `context`, `sandbox` and `hosting` first; so K7 confirms A3 F11 and makes those three standalone-required, and gives the harness parts a kit at their tier.
**Status:** VERIFIED (operator statements as quoted; the ordering is a derivation)
**Evidence class:** operator-statement; derivation
**Evidence:** DECISIONS Q-21 G1-1: "adopt Heniochos parts (sandbox, authority, budget, ledger, hosting, evals) with or without the kernel … Standalone adoption becomes the first acceptance test (U1, K7); every part needs its own docs and conformance kit." DECISIONS Q-20: "Each subsystem (ledger, sandbox, model adapter, eval/experiment plane, tracing, durable effects) works standalone." A3 F11 and open question 11 (resolvers K7, U1, X3). `docs/research/P11_eleven_system_study.md` F22 (adoption order).
**Retrieved:** 2026-10-22T02:33:47Z (DECISIONS); 2026-10-22T02:34:13Z (A3); 2026-10-22T02:35:56Z (P11)
**Counter-evidence:** Each added standalone part costs a kit, a docs page and an adoption example (A3 F11 counter-evidence), which grows C0 against thesis T10 (A3 F13, read with the FND-A3-005 erratum: 16, 17 or 18 C0 parts depending on how "C1 (C0: …)" rows are counted). The SAT shares one bare loop and one runner across parts, so the marginal cost is the scenarios.
**Implication for the spec:** The table below; REQ-KRN-225 and REQ-KRN-226. A3 open question 11 is resolved for K7 (U1 and X3 still confirm).
**Outline delta:** EXTENDS OL-024 (standalone set fixed at nine subsystems, which are ten A3 parts because Q-20's eval/experiment plane is the two parts `evals` and `experiments`; §7.1 counts); CONFIRMS A3 F11.

### 7.1 Ownership table

"Contract owner" is the one unit accountable for the part's standalone contract, docs page, adoption example and kit; co-owners contribute named pieces. "SAT" names the kit stages required (§6.4); compositions get the census (§6.5) instead. Tiers are A3's hypotheses (`parts.csv`), unchanged except where noted. A machine-readable copy is [`K7_artifacts/part-ownership.csv`](K7_artifacts/part-ownership.csv).

| Part | Plane | Adoption class (K7) | Contract owner (co-owners) | Primary seam or slot | SAT | Tier |
|---|---|---|---|---|---|---|
| `contracts` | Foundation | foundation | U1 (R2 envelope; K7 slot and manifest types, F2) | all seam types | S0 (types only, no I/O) | C0 |
| `compose` | Foundation | foundation, standalone | **K7** | `Compose` | S0–S4; S-HR4 | C0 (plans, assembly); C1 (documents) |
| `testkit` | Foundation | tooling, standalone | L7 (K7: SAT contract and census rules) | `BareLoop`, `StandaloneKit` | S0–S1 | C0 |
| `ledger` | Run | standalone-required (Q-20) | R2 (R1 evidence) | `EventSink`, `LedgerReader` | S0–S4, S6 (disk store); S-HR1 | C0 |
| `effects` | Run | standalone-required (Q-20) | R3 (R4) | `EffectGate` | S0–S4 | C0 (fork/replay C1) |
| `budget` | Run | **standalone-required (K7 confirms A3 F11)** | T3 (K1) | `BudgetMeter` | S0–S4; S5 (C1); S-HR2 | C0 |
| `scheduler` | Run | standalone | R5 | timers, triggers | S0–S4 | C2 |
| `engine-adapters` | Run | extension (kit per engine against the `effects` contract) | R3 provisional (R6 evidence; open question 9) | `EffectGate` mapping | S0–S3 per adapter | C2 |
| `model` | Model | standalone-required (Q-20) | K4 | `ModelClient` | S0–S4, S6 | C0 |
| `profiles` | Model | standalone | K4 (I3 assumption-debt lifecycle) | overlays or `model/request` (open question 4) | S0–S4 | C1 |
| `sandbox` | Compute | standalone-required (Q-20) | S2 provisional for the whole contract (S1 evidence and REQ-SEC; open question 9) | `ExecHandle` | S0–S4, S6 (S1 probes); S-HR1 | C0 local; C1 remote |
| `egress` | Compute | standalone | S4 | egress decision | S0–S4, S6 | C1 (C0 rule: no secrets in context) |
| `authority` | Authority | **standalone-required (K7 confirms A3 F11)** | S3 (S7 approvals) | `DecisionPoint` | S0–S4; S5 (C1); S-HR2 | C0 minimal; C1 full policy |
| `trust` | Authority | standalone | S6 | admission records (§4.4) | S0–S4 | C1 |
| `ifc` | Authority | standalone | S5 | labels, blocking | S0–S4 | C2 |
| `identity` | Authority | standalone | L6 | principals | S0–S4 | C1 |
| `context` | Harness | standalone (next adoption tier, P11 F22) | K2 | `context/assemble`, `context/compact` | S0–S4 | C0 (family C1) |
| `tools` | Harness | standalone (next tier) | K3 | `tools/provider`, `tools/args`, `tools/output` | S0–S4 | C0 (search, code mode C1) |
| `instructions` | Harness | standalone (next tier) | K5 | `instructions/source` | S0–S4 | C0 (memory hierarchy C1) |
| `verify` | Harness | standalone (next tier) | K6 | `verify/validator` | S0–S4 (+ `sandboxed-exec` path) | C0 test-command validator; C1 fabric |
| `kernel` | Harness | composition | K1 | implements `Participant`; consumes `Assembly` | census | C0 |
| `hosting` | Harness | **standalone-required (K7 confirms A3 F11)** | H1 (H3 governance) | `Participant` (hosted) | S0–S4, S6; S-HR3 | C1 (governance C2) |
| `subagents` | Coordination | standalone | W1 | `Spawner` | S0–S4 | C1 |
| `workflows` | Coordination | standalone | W2 | `WorkflowDefinition` body; `Participant` (REQ-POS-1207) | S0–S4 | C1 |
| `fleet` | Coordination | standalone | W3 | work-item reconciler | S0–S4 | C3 |
| `shared-state` | Coordination | standalone | W4 | shared state | S0–S4 | C3 |
| `trace` | Measurement | standalone-required (Q-20) | T1 (T2 viewer) | ledger-to-OTel projection | S0–S4 | C1 |
| `evals` | Measurement | standalone-required (Q-20) | E3 provisional (E1 evidence and REQ-EVAL; E5; open question 9) | `Scorer`, datasets | S0–S4, S6 (sandboxed verifier); S-HR1 | C0 (one eval path) |
| `experiments` | Measurement | standalone-required (Q-20) | E2 (E4) | cells keyed by plan digest | S0–S4 | C1 |
| `improve` | Measurement | standalone | I1 (I2, I3) | candidate definition versions | S0–S4 | C2–C3 |
| `interop` | Measurement | standalone | L2 | bridges | S0–S4 | C1 |
| `reference-agent` | Surfaces | composition | U2 | built on public APIs only (Q-21 G1-3) | census | C0 (full TUI C1) |
| `server` | Surfaces | composition | U4 | public part APIs | census | C1 |
| `web` | Surfaces | composition | U3 | `server` | census | C1–C2 |
| `expose` | Surfaces | composition | H2 | any `Participant` | census | C1 |
| `distribution` | Surfaces | tooling | U5 | package and skill distribution | S0–S1 | C2 |
| `sdk` | Surfaces | composition (re-exports only) | U1 | re-exports; default compositions | census; S0 (adds no semantics) | C0 |

Counts: 37 parts; 37 owners. Standalone-required: 10 rows (the seven Q-20 rows `ledger`, `effects`, `model`, `sandbox`, `trace`, `evals`, `experiments`, plus `budget`, `authority`, `hosting`). Compositions: 6. Three ownership assignments are provisional because the unit that holds the evidence is a research unit (S1, E1, R6) rather than a design unit (open question 9).

---

## 8. Cross-cutting: authority, tiering, K1 assumptions, theses and outline obligations

### 8.1 Authority and security obligations (consolidated)

| Obligation | Where specified | Source |
|---|---|---|
| Composition confers no authority; `needs` declarations are metadata, not grants | §3.9 | P2 F24, REQ-POS-221 |
| In-process placement is a trust decision at an exact digest; language isolation is never a sandbox | §4.4 | F8; P2 F15, F25 |
| Untrusted, unadmitted and model-authored code runs only out of process under the sandbox, which fails closed | §4.4, §4.6 | F8; Q-41; P2 REQ-POS-212 |
| Executable configuration is excluded: no evaluation on load; referenced executables run as decided, sandboxed effects | §5.4 | F4; P2 F14; Q-21 G1-6 |
| Definitions request authority; tighten-only repository layers; weaker sandbox modes only as named capabilities decided by `authority` | §5.4, §5.5 | Q-41; S1 REQ-SEC-107 |
| Run seams (budgets, checkpointing, decision point, sink) cannot be removed or wrapped | F5 | P2 F11; P5 F3 |
| No credential values in documents, plans, digests or events | §5.3, §4.3 | F3 |
| Copying from audited code carries the source licence's obligations; this note copies no code and only describes mechanisms | — | Q-35 |

### 8.2 Tier hypotheses and build-round placement (Q-19)

Q-19 makes build round 1 "a small live-verified core (real model + real sandbox + real ledger + one eval)". K7's C0 is sized to that: S-HR1 *is* that shape, run without the kernel.

| K7 deliverable | C0 (round 1) | C1 | Later |
|---|---|---|---|
| Composition model | L1 seam pattern; slot and manifest types; `assemble` from code-built plans; declared ordering; LIFO teardown; run seams not slots | component hosts; blue/green swap | `compose-cordis` adapter as an integration candidate (C2+, P2 F29) |
| Identity and placement | instance ids; plan digest and artifact on every run; `in-process` admission check; `sandboxed-exec` | digest-pinned definitions; hosted-participant plan fields (with H1); factor refusal for unidentified plans (with E2) | — |
| Definition format | data-only and secrets rules applied to plans; knob registry and effect tests for C0 components | documents, loader, overlays, `Bindings`, round-trip, authoring skill | Open Agent Spec import/export (C2 candidate); editors (C3+, REQ-POS-1214) |
| Conformance | bare loop; S0–S4 and S6 for C0 standalone parts; S-HR1 live; S-HR2; census for the reference agent | S5 foreign loop; S-HR3, S-HR4; public reports | — |

A3 F13 (read with FND-A3-005) already counts 16–18 C0 parts; K7 adds no part, but it adds C0 *work* (kits and the census) to every C0 part. X4 should size each kit to S0–S4 plus one S3 scenario per seam method.

### 8.3 Assumptions about K1 (not read; raised as open questions 1–3)

1. The kernel implements `Participant`, consumes an `Assembly` (or direct component instances), and exposes `kernel/control.strategy` as a single-filler slot and the host decision seams of P3 REQ-POS-300 and -326 as `kernel/decision.*` slots with shipped defaults.
2. The execution envelope (budgets, stop and retry rules, typed exits) is a bound seam, not a slot. Budget values are knobs; retry is a knob or a decision slot and is switchable off (P3 REQ-POS-327).
3. `model/request` interceptors run inside the envelope: the step budget is checked before any interceptor can answer a step (P5 F3).
4. Completion is gated by the validators listed in `verify.stopOn`; with none listed, the control strategy's own completion rule applies (ablation A3).
5. The kernel (or R2's `ledger.run.created`) records the plan digest before the first model call.
6. A child run started through `Spawner` gets its own plan from its own definition; no component of the parent plan leaks into a child unless the child definition names it (P8 F2: the binding is recorded at spawn).

### 8.4 Theses touched

| Thesis | Mark | Why (evidence) |
|---|---|---|
| T1 one logical ledger | **supports (weak)** | Plan identity, composition events and component attribution land in the one ledger as ordinary kinds; no second store is introduced (§3.5; R1 §5.3 `producer`). |
| T2 enforced safety by default | **supports (structural)** | Data-only definitions, placement by trust with fail-closed refusal, tighten-only layers and non-removable run seams remove three escape routes seen in incumbents: executable configuration (P2 F14), in-process third-party code (P2 F13, P3 F13) and removable durability (P2 F11). Untested in a build. |
| T3 harness as an experimental factor | **supports (structural); value untested** | The component is the unit of ablation, the plan digest identifies a cell, overlays make an ablation a few lines of data, a shared `RunSettings` matches budgets by construction, and knob effect tests exclude inert factors (§4, §5.6, §5.8). Whether matched-budget results change decisions is E2's to measure. Hosted participants are factors only at the participant level. |
| T4 hosted participants | **neutral** | Hosted plans are recorded but opaque; ablation is limited to adapter knobs (§4.3 rule 4). Fidelity remains H1's question. |
| T5 profiles and assumption debt | **neutral** | Profiles can be overlays with model selectors and enter the plan digest; the assumption-debt mechanism is K4/I3's. |
| T6 verification as runtime | **neutral (enables a test)** | Ablation A3 makes "validator in the stop path vs none, same offline scorer" a ready experiment. |
| T7 library of parts | **supports (structural, conditional)** | Seam injection, component parts free of `compose` (F2), a per-part kit with static isolation and a bare loop (F13), a census (F14), and ten standalone-required parts plus four next-tier standalone parts (F15, §7.1). Conditional on the kits passing in round 1 (OBS-K7-002); counter-evidence carried: builders may copy instead of import (P11 F22), and published loop SDKs get forked (P3 F35). |
| T8 integration as moat | **supports (weak)** | One identity chain from definition to plan to run to trial to experiment, and variant H puts native and hosted cells on the same `RunSettings` for the four-leg demonstration (P12 REQ-POS-1401). |
| T9 TS-first for systems layers | **not touched** | Component hosts are Node child processes; no new native code. |
| T10 small live core first | **weakens (mild)** | Kits and the census add C0 work to every C0 part; documents stay at C1 to compensate (§8.2). |

### 8.5 Outline obligations

| OL | Obligation (abridged) | Discharged by | Status |
|---|---|---|---|
| OL-004 | One-stop-shop single repository and ecosystem | §7 (every part has one owner under one composition model and one definition envelope); A3 F12's single-repository candidate kept | answered |
| OL-024 | Q-20: library of independently adoptable parts; kernel and reference agent optional | §3 (L1 seam injection; kernel and reference agent are compositions), F2, F15, §6 | answered |
| OL-032 | H3: harness configuration as a cheap, decision-changing experimental factor | §4 (plan digest), §5.5–§5.8 (overlays, matched `RunSettings`, knob tests) | partial: "cheap" and "identified" are designed; "decision-changing" is E2's measurement |
| OL-036 | H7: each part adoptable by a hand-rolled harness without the kernel | §6 (SAT, S-HR1–S-HR4), F13 | answered as a test design; measured in round 1 (OBS-K7-002) |
| OL-093 | Q-13 visual-builder hypothesis tested | F12 (confirmed), F11 (OBS-P10-004 readout) | answered |
| OL-106 | Non-goal: no low-code visual builder in spec 1; definitions stay declarative | §5, F4, F12; REQ-POS-1403, REQ-POS-1214 | answered |
| OL-114 | Every declared knob has an effect test; inert knobs rejected | §5.6, F9, REQ-KRN-215 | answered |

---

## Question coverage

| # | Unit question (abridged) | Answered in | Status: answered / partial / not answered |
|---|---|---|---|
| Q1 | How do parts compose (capabilities, plugins, extensions, middleware or a combination), and which mechanism best supports standalone adoption and swap-for-measurement? | §1 item 1; §2.1; F1, F2, F5, F6, F10; §3 (three layers: seam injection, typed slots with declared ordering, data compiled to an identified plan) | answered (design only; nothing built) |
| Q2 | What is the declarative harness-definition format, and where is the config-versus-code boundary? | §1 item 2; F3, F4; §5.3 (document model), §5.4 (six boundary rules and table), §5.5 (overlays), §5.6 (knobs, F9), §5.9 (SDK and authoring skill) | answered for K7's envelope, value language, references, layering and boundary; the body fields of `HostedParticipantDefinition` and `WorkflowDefinition` are H1's and W2's by design (§5.1) |
| Q3 | How are components identified and versioned (content-addressed identity for experiments), and which run in-process versus out-of-process? | §1 item 3; F7, F8; §4.3 (instance ids, plan digest, five rules), §4.4 (four placement classes) | answered; the component-host protocol itself is only shaped (§4.6), and its revision, negotiation and cost are open questions 6 and OBS-K7-004 |
| Q4 | What standalone-adoption test must each part pass (for example a hand-rolled loop adopting ledger, sandbox and evals only)? | §1 item 4; F13, F14; §6.3–§6.6 (kit stages S0–S6, census, S-HR1–S-HR4 with S-HR1 as the brief's example) | answered as a test design; adoption itself is unmeasured until the kits run in build round 1 (OBS-K7-002) |
| AC-1 | The composition model expresses the reference agent and at least two ablation variants | §5.8 (reference coding agent, ablations A1 no compaction, A2 edit-strategy knob, A3 no in-loop validator, plus hosted variant H); F12; cell table in §5.8 | answered by construction; not exercised by a loader, which does not exist yet (F12 status) |
| AC-2 | Each part named in A3 gets a standalone contract owner | §7.1 table and `K7_artifacts/part-ownership.csv` (37 of 37 A3 parts, one contract owner each); F15 | answered; three owners are provisional (`sandbox` → S2, `evals` → E3, `engine-adapters` → R3; open question 9) |

The deliverable (composition model, definition-format sketch, standalone-adoption conformance test) is §3–§6. Outline-obligation dispositions are in §8.5 and are not restated here.

## What I did not examine

1. **K1 (loop, control strategies, execution envelope).** `docs/design/K1_loop_control_envelope.md` was not read: K1 ran concurrently and is not accepted. Everything K7 says about the loop seam is one of the six assumptions in §8.3. Disposition: **deferred to K1** (open questions 1–3).
2. **Nothing was built, run or benchmarked.** No loader, validator, compiler, composer, conformance kit or census exists. Unmeasured as a result: compile-plus-assemble cost (§3.10), parse and validate cost (§5.14), plan-digest stability across machines (AC-B2), whether YAML alias and size caps bound expansion as the derivation in §5.3 says, and the standalone claims themselves (F13 is UNVERIFIED for this reason). Disposition: **observation obligation OBS-K7-002** (kits, S-HR1 and the census in build round 1). Cost figures are **deferred to X4** (round-1 plan) and **L7** (fixtures and CI).
3. **Component-host protocol cost.** The per-call serialisation overhead of an out-of-process component host was not measured, because the protocol does not exist yet (§4.7). Disposition: **observation obligation OBS-K7-004** (an L7 microbenchmark once the protocol exists).
4. **Linux sandbox start-up.** §4.7 and F8 use only S1's macOS figure (about 10 ms per sandboxed command). Disposition: **deferred to S1r1**, which owns the Linux measurement.
5. **Cordis at its new HEAD.** F10 used only forge metadata and patch hunks. `packages/core/src/fiber.ts`, `packages/hmr/src/index.ts` and `packages/loader/src/config/utils.ts` were not read whole at `01b396240ce4`, so "evaluator and teardown unchanged" is inferred from hunk offsets. OBS-P2-001's required evidence (re-reads of fiber `_unload`, HMR stage 3 and the DSH vendor manifest at new SHAs) was therefore met only at compare level. P2 F21 (DSH's vendored Cordis lags upstream) was not re-read; it stands as written because DSH has no delta. Disposition: **observation obligation OBS-K7-003** (X5, when Cordis tags v4.0.0 final or DSH re-vendors Cordis). Whether the compare-level readout closes OBS-P2-001 now is the coordinator's call (proposed superseding row below).
6. **The OBS-P10-004 leads.** For Runsight, selectools, Astromesh Cortex and CAPO, only search-result self-descriptions were seen. Their repositories, licences and sync mechanisms were not read, and the note does not record the result URLs or query strings. For Langflow, only the `concepts-flows` docs page was read; other Langflow docs, its API and its code were not checked. ADK and MAF DevUI, named in OBS-P10-004's required evidence, were not re-checked beyond P10's findings. Disposition: **observation obligation OBS-K7-001** (X5; supersedes OBS-P10-004).
7. **Open Agent Spec beyond the cited sections.** Only the cited sections of `language_spec_26_3_1.rst` and `tsagentspec/README.md`, `tsagentspec/package.json` and `AGENTS.md` at the pin were relied on. Not read: the Python and TypeScript SDK sources, the runtime adapters, the 61-config fixture set, and the 11 commits after the pin. Disposition: **deferred to the adapter decision in open question 5** (X4 for tier, L2 for the interop part). An import/export adapter would need those reads; the native format does not.
8. **Incumbent mechanisms at code level.** §2.1 and every finding except F3, F10 and F11 rest on accepted program notes read at their anchors (Pins line), or on derivations over them. Apart from Open Agent Spec, no incumbent repository was re-read at its pin in this unit. Disposition: **out of scope** (K7 is a desk design over accepted audit findings, and the code audits belong to P2, P3, P5, P6, P8, P9 and P10).
9. **Pydantic capability specs as data.** Whether Pydantic's YAML/JSON specs can execute code on load was not checked (§5.2). Disposition: **out of scope** (K7 adopts the shape, not the format).
10. **Real component configurations.** The worked examples in §5.8 use illustrative component kinds, knob names and values. Whether the real K2–K6 components fit typed knobs as data was not checked (F12 counter-evidence). Disposition: **deferred to K2, K3, K4, K5 and K6** (each owns its slot's semantics, §3.4), **then X3** (architecture convergence).
11. **Hosted-participant fields.** The plan fields for hosted participants and the adapter knob set (mode map, sandbox, budget, instruction delivery; §4.3 rule 4, variant H) come from P8 and P12 findings; H1 was not read (it is open). Disposition: **deferred to H1** (open question 12).
12. **Canonicalisation and digest primitives, and the event envelope.** K7 fixes what is hashed, not how (§4.3). The R2 note does not yet exist. Disposition: **deferred to R2** (open question 10).
13. **Trust admission records.** The in-process placement rule references an S6 admission record whose format was not examined (S6 is open). Disposition: **deferred to S6** (open question 11).
14. **S-HR1 live-leg cost.** "Cents per run at cheap-tier list prices" (§6.12) was not priced against a provider price page. Disposition: **deferred to X4** (the live-leg plan; the cost falls outside this program's Q-17 cap).
15. **The first worker's WIP heartbeats.** §0 takes its `Retrieved` windows from heartbeats in `docs/planning/work/K7/progress.md`. That file was not on the recovery worker's machine: the WIP path is gitignored and was empty when recovery started, so the windows were not re-derived. During recovery, one citation was re-read at the pin: Open Agent Spec L2415–L2470, at 2026-10-22T18:53:21Z, to split a 47-line range in F3. It confirmed the claim. Disposition: **out of scope for the recovery**. The windows stand as written, and the coordinator holds the hand-off record (recovery heartbeats are in `docs/planning/work/K7/recovery-progress.md`).

## Open questions

None of these needs an operator ruling, so no §Q row is proposed. Each names the unit that resolves it. Questions 1–3 group the six K1 assumptions in §8.3.

1. **K1: participant and assembly shape** (§8.3 assumptions 1 and 4). Does the kernel implement `Participant` and consume an `Assembly` (or direct component instances)? Does it expose `kernel/control.strategy` as a single-filler slot, and the host decision seams of REQ-POS-300 and REQ-POS-326 as `kernel/decision.*` slots with shipped defaults? Is completion gated on the validators listed in `verify.stopOn`, falling back to the strategy's own completion rule when none are listed? If K1 differs, the kernel rows of §3.4, ablation A3 and AC-A5 change.
2. **K1: the envelope as a bound seam** (§8.3 assumptions 2 and 3). Is the execution envelope (budgets, stop and retry rules, typed exits) a bound seam outside the slot system, with budget values as knobs and retry as a knob or decision slot that can be switched off (REQ-POS-327)? Do `model/request` interceptors run inside the envelope, so that the step budget is checked before any interceptor can answer a step (P5 F3)? F5 and REQ-KRN-220 assume yes to both.
3. **K1, with R2 and W1: plan recording and child plans** (§8.3 assumptions 5 and 6). Which component appends the plan digest before the first model call: the kernel through `compose.plan.bound`, or R2's `ledger.run.created`? Does a child run started through `Spawner` get its own plan from its own definition, with no component of the parent plan leaking in unless the child definition names it? REQ-KRN-207 requires only that the digest precede the first model call.
4. **K4, with I3: profiles.** Are harness profiles only overlays with a model selector (§5.5), or also `model/request` chain components (the §7 `profiles` row)? The profile enters the plan digest either way.
5. **X4 (tier), with L2 (owner of the `interop` part): Open Agent Spec adapter.** Should an import and export adapter for the Open Agent Spec subset that maps (agent, tools, MCP toolboxes, LLM configuration) be a C2 integration candidate? K7's position: no earlier than C2, because the TypeScript SDK is unpublished at the pin (F3), and export should fail explicitly on constructs the target cannot represent, as the repository guide asks.
6. **K3, with L7: out-of-process protocols.** Are out-of-process tool providers MCP servers wherever possible (K3 owns the MCP client), so that the component-host protocol is needed only for the other slot kinds (§4.4)? Which host-protocol revision and negotiation rule (CONVENTIONS §10) does C1 adopt? L7 adds the microbenchmark (OBS-K7-004).
7. **X4: a C0 loader.** Should a minimal `AgentDefinition` loader (no overlays, no workflows) move from C1 into C0 (§5.16)? K7's default is C1, with C0 carrying plans, digests, `toPlan()` and knob tests.
8. **U1, then X1 to re-sync `parts.csv`: where the types live.** Do the component manifest and slot types live in `contracts` or in a tiny `compose-types` package (F2; A3 open question 8)? Does U1 accept the `depends_on` correction that removes `compose` from `context`, `tools`, `instructions`, `verify`, `profiles` and `improve`?
9. **S2, E3 and R3 (each on starting), then X3: provisional owners and the standalone set.** Each provisional owner confirms or hands back its contract: `sandbox` → S2 (S1 holds the C0 local-backend evidence), `evals` → E3 (E1 holds the scorer and dataset evidence) and `engine-adapters` → R3 (R6 holds the evidence) (§7.1). U1 and X3 also confirm the ten-part standalone-required set: F15 resolves A3 open question 11 for K7 only.
10. **R2: envelope and hashing.** (a) Does `compose.plan.bound` stay a separate event, or fold into `ledger.run.created` (§3.5)? (b) Which canonical JSON form and digest primitive does the plan digest use (§4.3, §5.3)? (c) Which namespace convention do events appended by a hand-rolled loop use? (S-HR1 uses the `_app.*` extension prefix until R2 names one.) (d) Does the envelope's `producer` field carry the component instance id (R1 §5.3)?
11. **S6: admission records.** What is the format of the admission record that `in-process` placement references (exact `implDigest`, scope, revocation)? What counts as a "trust domain" when grouping `component-host` processes (§4.4)?
12. **E2, with H1: factor rules.** Does E2 key cells by plan digest, and refuse as factor levels unidentified plans, dormant knobs and knobs with no passing effect test for the installed `implDigest` (REQ-KRN-206, REQ-KRN-215)? Does H1 confirm the adapter knob set that bounds hosted-participant factors (§4.3 rule 4), and own the `HostedParticipantDefinition` body (§5.1)?

## Spec requirements emitted

Proposed, within the allocation REQ-KRN-200 … REQ-KRN-299; 34 ids are used (REQ-KRN-200 … REQ-KRN-233), with REQ-KRN-234 … REQ-KRN-299 unused. Each id cited in §§2–8 keeps the meaning it has there.

**Composition model (§3)**
- REQ-KRN-200 — Every part is a plain library that receives the `contracts` seam objects it needs and its own typed configuration through its constructor, with no registry, container, context object, environment variable or global lookup, so that a hand-rolled loop can adopt it without `compose` or the kernel. · fixture-verified (kit S0, S2) · C0 · source finding F1, F13
- REQ-KRN-201 — A part whose required configuration or seam is missing refuses at construction with a typed `Refusal` (code, reason, path) and never substitutes a permissive default. · fixture-verified (kit S3a) · C0 · source finding F1, F13
- REQ-KRN-202 — Harness behaviour composes as components that fill typed slots of five kinds (strategy, chain, provider, decision with a shipped default, observer). Slot keys are package-scoped, carry their contract major and are never bare strings, and observers can neither alter control flow nor block the run. · fixture-verified · C0 · source finding F1
- REQ-KRN-203 — Each component declares its ordering constraints (`position`, `wraps`, `wrappedBy`, `requires`) in its manifest. The compiler sorts chains and creation order topologically, using document order only as a tiebreaker, and refuses cycles, missing `requires` targets and duplicate instance ids with typed issues and paths. · fixture-verified (AC-A2) · C0 · source finding F1
- REQ-KRN-204 — The component manifest, slot, ordering and knob types live in `contracts` (types only, no I/O), and parts that only provide components (`context`, `tools`, `instructions`, `verify`, `profiles`, `improve`) do not depend on `compose`. · engineered (package graph; kit S0) · C0 · source finding F2
- REQ-KRN-218 — A run keeps its resolved plan for its whole lifetime, and new plans apply only to new runs. A long-lived host swaps blue/green: the old plan keeps serving until the new one is active, and `compose.swap.*` events are recorded. · fixture-verified · C0 (no mid-run swap); C1 (blue/green) · source finding F6
- REQ-KRN-219 — `assemble` creates components in dependency order on an all-or-nothing basis, and each `create` returns a disposer. At teardown the disposers run sequentially in reverse creation order; one that throws is recorded and does not stop the others. A component that throws during a call becomes a typed `compose.component.failed`: a removable slot degrades, a non-removable slot ends the run with a typed outcome, and an observer failure never blocks the run. · fixture-verified (AC-A3, AC-A4) · C0 · source finding F1, F10
- REQ-KRN-220 — The run seams are bound, not slots: the event sink, the decision point, the budget meter and execution envelope, the effect gate with checkpoint-before-side-effect, the exec handle and the model client. The validator rejects any definition, overlay or component that names a run seam as a slot filler or would remove, wrap or reorder one. · fixture-verified (AC-A2, AC-C2; census rule 4) · C0 · source finding F5

**Identity, versioning and placement (§4)**
- REQ-KRN-205 — A component instance id is derived from its kind, implementation digest, slot key with contract major, canonical configuration digest (every default applied) and ordinal in its slot. The plan digest, taken over the canonical resolved plan, changes when any code, knob value, slot, chain order, bound policy, profile, sandbox configuration, workspace manifest, budget vector, model reference or overlay changes, and does not change for annotations, descriptions or task input. · fixture-verified (AC-B1, AC-B2) · C0 (cross-machine stability C1) · source finding F7
- REQ-KRN-206 — A plan that contains a component with no implementation digest is marked `identified: false`; it runs and is recorded, but `experiments` refuses it as a factor level. · fixture-verified (AC-B3) · C0 (record); C1 (refusal) · source finding F7
- REQ-KRN-207 — Before its first model call, every run records `compose.plan.bound` with its plan digest and stores the plan as an artifact retrievable by digest. A resumed run rebuilds its assembly from that recorded digest, never from a newer plan. · live-executed (AC-B5) · C0 · source finding F7
- REQ-KRN-216 — `in-process` placement is allowed only for first-party components and for third-party components admitted by `trust` at an exact `implDigest`. The compiler refuses an unadmitted in-process placement instead of moving it, and language-level isolation never counts as a sandbox. · fixture-verified (AC-B4) · C0 · source finding F8
- REQ-KRN-217 — Every other executing component runs out of process under the sandbox, as a long-lived `component-host` per trust domain per run. The host speaks a versioned host protocol with a typed refusal when no revision overlaps, and receives an explicit environment allowlist and no credentials. Model-authored components are never placed in process and never take effect in the run that authored them. · fixture-verified (AC-B4) · C1 (C0 for the model-authored rule) · source finding F8
- REQ-KRN-229 — A hosted participant's plan records the adapter identity, the reported participant version (kept outside the digest), the capability record digest and `opaque: true`. Participant class is declared, never inferred, and experiments limit hosted factors to the knobs the adapter declares. · fixture-verified · C1 (with H1) · source finding F7

**Definition format and the config-versus-code boundary (§5)**
- REQ-KRN-208 — Definition documents share one versioned envelope (`apiVersion`, `kind`, `metadata`, `spec`), written in YAML 1.2 core schema or JSON and hashed in canonical JSON, for the kinds `AgentDefinition`, `HostedParticipantDefinition`, `RunSettings`, `Overlay`, `Bindings` and `WorkflowDefinition`. A loader refuses an unknown or newer `apiVersion`, or an unknown key not prefixed `_`, with a typed issue, and versions retire through a dated deprecation cycle. · fixture-verified · C1 · source finding F3, F4
- REQ-KRN-209 — Loading a definition evaluates nothing. The parser rejects custom YAML tags, anchors, aliases, merge keys and duplicate keys and enforces size and nesting caps, and the value language is limited to literals, typed references, bindings, parameter placeholders in fields the schema marks templatable, and closed selectors on overlays. · fixture-verified (AC-C2) · C1 (C0 applies the data-only rule to plans) · source finding F4
- REQ-KRN-210 — A definition only selects and configures installed, trust-admitted components, by kind with a version range or an exact digest, against a registry the host builds; it can never cause a package to be installed or a module to be imported. A pinned digest that does not match the installed package is refused, with no fallback to the range. · fixture-verified · C1 · source finding F4, F7
- REQ-KRN-211 — The executables a definition references (validator test commands, tool commands, hook and skill scripts) are argv data, and they run only as `sandboxed-exec` effects decided by the run's `DecisionPoint` and recorded on the ledger. · fixture-verified · C0 (the test-command validator path) · source finding F4, F8
- REQ-KRN-212 — Definitions request authority and never grant it. `run.authority.policy` is a reference, and weaker sandbox modes can only be requested by name, for `authority` to decide. Repository-scoped layers may only tighten authority, sandbox and budget, and the compiler rejects a widening layer whole. · fixture-verified (AC-C2) · C1 · source finding F4, F5
- REQ-KRN-213 — Secrets appear in definitions and plans only as reference names (`secretRef`), never as values in documents, plans, digests or `compose.*` events. A value matching a known credential pattern is rejected on export and flagged at load. · fixture-verified (AC-C2) · C0 (plans); C1 (documents) · source finding F3
- REQ-KRN-214 — A plan compiles from one base document plus an ordered layer stack: profile overlays, experiment factor overlays, operator and user layers, tighten-only repository layers, then `Bindings`. Overlay operations are addressed by instance id and applied per key. `remove` is refused on non-removable slots, a missing binding is refused, and `compose.explain` reports, for every key, its value, the layer that set it and whether it is a default. · fixture-verified · C1 · source finding F3, F12
- REQ-KRN-215 — Every configurable field of a component is a declared knob with a schema, a default, an observable effect and an effect test, and the validator rejects undeclared knobs and out-of-schema values. An inert knob fails the kit and blocks publication, and limits must also pass a "fires" test. A knob set where its precondition cannot hold is reported `dormant`, and `experiments` refuses a factor over a dormant knob or over one whose effect test has not passed for the installed `implDigest`. · fixture-verified (AC-C4) · C0 (C0 components) · source finding F9
- REQ-KRN-228 — The code-first SDK's `toDefinition()` either compiles a participant to the same document or returns a typed refusal for each construct the document cannot express, and `toPlan()` always succeeds and marks unidentified plans. Document → plan → document round-trips losslessly, and the SDK and document paths give the same plan digest. · fixture-verified (AC-C3) · C1 (`toPlan()` C0) · source finding F12
- REQ-KRN-230 — All cells of one experiment reference one shared `RunSettings` document (budget vector, authority policy reference, sandbox), so a matched budget is a property of the documents, checkable before any trial runs. Every loop composition carries a complete budget vector or is refused. · fixture-verified (AC-C1); live-executed (AC-C6) · C1 · source finding F5, F12
- REQ-KRN-231 — The reference coding agent, its published ablation overlays (A1 no compaction, A2 the edit-strategy knob, A3 no in-loop validator) and, with H1, the hosted variant load, validate and compile to distinct plan digests that share one `RunSettings` digest. The reference agent assembled by hand without `compose` yields the same plan digest as the `compose` path. · fixture-verified (AC-C1; AC-A1) · C1 (hand-built path C0) · source finding F12
- REQ-KRN-232 — `compose` records its lifecycle in its own ledger namespace with durable audit retention: `compose.definition.loaded` and `.rejected`, `compose.plan.resolved` and `.bound`, `compose.component.placed` and `.failed`, and `compose.swap.*`. A rejected definition records every issue with its stage, document path and source location, and every event a component appends carries its instance id as `producer`. · fixture-verified · C0 (plan and component events); C1 (definition events) · source finding F7, F14
- REQ-KRN-233 — A published Agent Skill teaches agents to write and repair definitions using only the published JSON Schema and `validate`. Agent-authored definitions pass the same static validation as human-written ones and take effect only from a new run, and any later editor writes only documents, keeping its layout in annotations excluded from the digest. · live-executed (AC-C5) · C1 (editors C3+) · source finding F4, F12

**Standalone-adoption conformance and ownership (§6, §7)**
- REQ-KRN-221 — Every standalone part (§7.1) ships a conformance kit that CI runs against the shared, framework-free bare loop of about 100 lines in `testkit`. The kit has stages S0 static dependency isolation, S1 public API only, S2 bare-loop adoption with no kernel or composition module loaded, S3 contract scenarios and S4 knobs and limits, plus S6 a live leg for parts with real backends and, from C1, S5 one foreign loop. Each part's adoption example is compiled and run in CI. · fixture-verified (AC-D1); live-executed (S6) · C0 for C0 standalone parts (S5 C1) · source finding F13
- REQ-KRN-222 — Each kit's S3 scenarios include a typed refusal on a missing configuration or seam; every embedded policy (retry, failover, compaction trigger, persistence, telemetry export) switchable off, with each attempt observable; events in the part's namespace and the R2 envelope; and teardown that reverts every registration. The `authority` kit also shows that no runtime input lowers the default floor. · fixture-verified · C0 · source finding F13
- REQ-KRN-223 — Scenario S-HR1 passes live: a hand-rolled bare loop adopts only `ledger`, `sandbox` and `evals`, with a real model, the local sandbox (with no decision point, so every weakening request is refused), a real ledger store and one recorded score, and no kernel or composer module loaded. Scenario S-HR2 (`budget` and `authority` adopted the same way) passes with fixtures. · live-executed (AC-D2); fixture-verified (AC-D3) · C0 · source finding F13
- REQ-KRN-224 — Every shipped composition (the reference agent, the research composition, the `sdk` default compositions and each published ablation overlay) passes a census in CI. In one fixture run, every bound run seam must receive a call, and every component instance must either append an event carrying its instance id as `producer` or declare `silent` with a reason; the F5 invariants are asserted on the same run. · fixture-verified (AC-D4) · C0 (reference agent); C1 (other compositions as they land) · source finding F14
- REQ-KRN-225 — Every A3 part has exactly one standalone contract owner, accountable for its standalone contract, docs page, adoption example and kit, as listed in §7.1 and `K7_artifacts/part-ownership.csv`. · engineered · C0 · source finding F15
- REQ-KRN-226 — The standalone-required set is `ledger`, `effects`, `model`, `sandbox`, `trace`, `evals`, `experiments`, `budget`, `authority` and `hosting`, and each passes its kit at its tier. `context`, `tools`, `instructions` and `verify` form the next adoption tier, with kits at their C0 slices. · fixture-verified (AC-D1) · C0 for C0 parts; C1 for `trace`, `experiments` and `hosting` · source finding F15
- REQ-KRN-227 — No part version ships without a passing conformance report for its tier, published with the release as a JSON `ConformanceReport`. A `not-run` stage is reported with a reason and never counts as a pass, so a part whose tier requires the live leg cannot ship on `not-run`. A flaky scenario is quarantined only by an explicit, dated record visible in the report. · public (AC-D6) · C0 (gating); C1 (publication) · source finding F13

## Proposed register entries

CSV fragments for the coordinator to merge. Workers never edit the registers.

**sources.csv** (new rows only). Reused, not re-proposed:
- SRC-A2-190 (`oracle/agent-spec` PIN-090). K7 read the cited sections of `language_spec_26_3_1.rst`, plus `tsagentspec/README.md`, `tsagentspec/package.json` and `AGENTS.md`, at the pin. The row's limitation "content not read" no longer holds; whether to add a superseding row is the coordinator's choice.
- SRC-A2-104 (Cordis PIN-004) and SRC-A2-103 (DSH PIN-003), the compare bases.
- SRC-A3-015 (DECISIONS). K7 cites Q-19, Q-20, Q-21 (G1-1, G1-3, G1-5, G1-6), Q-35, Q-41 and Q-42.

Accepted program notes are cited by path and are not sources rows.

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-K7-001,https://docs.langflow.org/concepts-flows,Langflow flows (concepts page),Langflow,2026-10-22T02:39:53Z,page version 1.12.x,official-docs,"One docs page only; other Langflow docs, its API and its code not checked (OBS-K7-001)"
SRC-K7-002,https://api.github.com/repos/cordiverse/cordis/compare/df4431eb43086bd1f8263a0e8c03e9b7c5233b68...HEAD,Cordis compare from the P2 pin to default-branch HEAD,cordiverse,2026-10-22T02:39:15Z,cordiverse/cordis@01b396240ce47cf2779c40af9bc445bb748fe112 (HEAD at readout; 7 commits past PIN-004),official-docs,"Forge metadata: 31 files changed; patch hunks for packages/core/src/fiber.ts and packages/loader/src/config/utils.ts read at 2026-10-22T02:39:23Z; no file read whole at HEAD; HEAD is not a pin (OBS-K7-003)"
SRC-K7-003,https://api.github.com/repos/cordiverse/cordis/releases/latest,Cordis latest GitHub release,cordiverse,2026-10-22T02:39:15Z,v4.0.0-rc.12 published 2026-10-21T16:33:11Z (no prerelease flag),official-docs,Forge metadata only; no v4.0.0 final at readout
SRC-K7-004,docs/planning/tools/delta-check.mjs --repo (cordiverse/cordis; deepseek-ai/deepseek-harness) and the oracle/agent-spec delta,Forge delta probes since the A2 pins,GitHub (via program tool),2026-10-22T02:39:02Z,"PIN-004 Cordis: release v4.0.0-rc.11->v4.0.0-rc.12, AHEAD 7 (02:39:02Z); PIN-003 DSH: none (02:39:04Z); PIN-090 agent-spec: 11 commits ahead, no new release (02:39:05Z)",official-docs,"Counts and release tags only; commits after the pins not read; the note names delta-check only for Cordis and DSH"
SRC-K7-005,web search (two queries for OBS-P10-004; query strings and result URLs not recorded in the note),Search results on two-way visual and YAML or code sync,various (search-result self-descriptions),2026-10-22T02:39:53Z,search window 2026-10-22T02:39:53Z to 02:43:14Z,vendor-claim,"Self-descriptions of Runsight, selectools, Astromesh Cortex and CAPO and Inkeep's repeated sync claim, as shown in results only; no repository, licence or mechanism read (OBS-K7-001)"
```

**findings.csv** (one row per finding, F1–F15 in order; the verification status is in each rationale)

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-K7-001,K7,major,"No incumbent mechanism meets both standalone adoption and swap-for-measurement; Heniochos composes parts by seam injection, harness behaviour by typed slots with declared ordering, and wiring by data compiled to a content-addressed plan",open,"VERIFIED (derivation over P2, P3, P5, P6 and P11 findings): plugins-as-substrate fail standalone use, extensions carry ambient authority, factory-ordered middleware does not travel with its parts",K7 §3; U1; K1; REQ-KRN-200 to REQ-KRN-203,docs/design/K7_composition_definitions.md#F1
FND-K7-002,K7,minor,"Component-providing parts (context, tools, instructions, verify, profiles, improve) should depend on contracts only, not on compose; manifest and slot types move to contracts",open,"UNVERIFIED (design proposal): A3 parts.csv makes six parts depend on compose, so adopting one would pull in the composer",U1 package graph; X1 re-syncs A3 parts.csv; REQ-KRN-204; open question 8,docs/design/K7_composition_definitions.md#F2
FND-K7-003,K7,minor,"Open Agent Spec 26.3.1 is a data-only component language with references, disaggregated secrets and a one-year deprecation cycle, but has no content identity, slots, ordering, budgets, authority references or knob-effect rule; Heniochos adopts four ideas and not the format",open,"VERIFIED (specification at PIN-090; TS SDK README as docs at pin): the TypeScript SDK is unpublished and covers a subset",K7 §5; X4 and L2 (import/export adapter as a C2 candidate; open question 5); REQ-KRN-208; REQ-KRN-213; REQ-KRN-214,docs/design/K7_composition_definitions.md#F3
FND-K7-004,K7,major,"Declarative definitions are converging across frameworks and the hazard is executable configuration, so Heniochos definitions are data that selects installed, identified code and evaluate nothing on load",open,"VERIFIED (components as cited in P2, P5, P8, P9 and P10; synthesis is a derivation): Cordis !!js shows composition-time code execution",K7 §5.4; REQ-KRN-208 to REQ-KRN-212; REQ-KRN-233,docs/design/K7_composition_definitions.md#F4
FND-K7-005,K7,major,"Budgets, checkpoint-before-side-effect, the decision point and the ledger sink must be bound seams outside the slot system, so no definition, overlay or component can remove, wrap or reorder them",open,"VERIFIED (derivation over P2 F1, F11 and P5 F3): invariants held as composition rows disappear when a row is removed",K7 §3.4; K1 (open question 2); REQ-KRN-220,docs/design/K7_composition_definitions.md#F5
FND-K7-006,K7,minor,"Swap-for-measurement happens at the run boundary: a run keeps its plan, and long-lived hosts swap blue/green",open,"VERIFIED (derivation over P2 F26 and P9 F16, F30): a mid-run swap makes the trial's factor level ambiguous",K7 §3.6; E2; REQ-KRN-218,docs/design/K7_composition_definitions.md#F6
FND-K7-007,K7,major,"No incumbent identifies a composition by content; component instance ids and the plan digest are content-derived so the harness factor changes exactly when behaviour-relevant inputs change, and plans with unidentified code cannot be factor levels",open,"VERIFIED (absence as read in P2, P5 and P6 findings; the scheme is a derivation): names and versions miss configuration, order and local builds",K7 §4.3; R2 (open question 10); E2 (open question 12); REQ-KRN-205 to REQ-KRN-207; REQ-KRN-229,docs/design/K7_composition_definitions.md#F7
FND-K7-008,K7,major,"Placement follows trust: in-process only for first-party or trust-admitted code at an exact digest; everything else that executes runs out of process under the sandbox",open,"VERIFIED (components as cited in P2, P3, P5, P8, P9, S1 and L1; the rule is a derivation): language-level isolation is not a boundary, and a sandboxed child costs about 10 ms on macOS",K7 §4.4; S6 (open question 11); K3 and L7 (open question 6); REQ-KRN-216; REQ-KRN-217,docs/design/K7_composition_definitions.md#F8
FND-K7-009,K7,major,"Every knob a definition can set is declared with an observable effect and an effect test; inert knobs block publication and dormant or untested knobs cannot be experiment factors",open,"VERIFIED (derivation; the inert-cap observation is P8 F10, itself PARTIALLY VERIFIED by grep): discharges OL-114 for components and definitions",K7 §5.6; L7; E2; REQ-KRN-215,docs/design/K7_composition_definitions.md#F9
FND-K7-010,K7,note,"OBS-P2-001 readout: Cordis is at v4.0.0-rc.12 with no final v4; P2 F23, F26 and F14 hold by compare; DSH has no delta",open,"PARTIALLY VERIFIED (forge compare and patch hunks only; files not read whole at HEAD)",OBS-P2-001 (proposed closure at compare depth); OBS-K7-003 (X5),docs/design/K7_composition_definitions.md#F10
FND-K7-011,K7,note,"OBS-P10-004 readout: no OSI-licensed project confirmed to ship two-way visual and code sync over a declarative document; four new self-described entrants are unverified leads",open,"PARTIALLY VERIFIED (Langflow docs page fetched; the leads are search-result self-descriptions)",OBS-P10-004 (proposed closure at search depth); OBS-K7-001 (X5),docs/design/K7_composition_definitions.md#F11
FND-K7-012,K7,minor,"OL-093 readout: the builder hypothesis holds; the reference agent and three ablations are expressible as data, and the only inexpressible construct is the inline closure, which yields unidentified plans",open,"VERIFIED (by construction in §5.8; no loader exists to exercise it)",OL-093 (confirmed); OL-106 stands; REQ-KRN-228; REQ-KRN-231,docs/design/K7_composition_definitions.md#F12
FND-K7-013,K7,major,"The standalone claim is falsifiable only by a per-part kit with static isolation, public-API-only use, a shared bare loop, contract scenarios, knob effects, a foreign-loop stage and a live leg",open,"UNVERIFIED (design derivation; adoption is measured only when the kits run in build round 1)",L7; each part's contract owner (§7.1); REQ-KRN-221 to REQ-KRN-223; REQ-KRN-227; OBS-K7-002,docs/design/K7_composition_definitions.md#F13
FND-K7-014,K7,major,"Per-part acceptance can pass while a composition never calls the part, so every shipped composition carries a census proving each bound part has an exercised call site",open,"VERIFIED (derivation; the failure pattern is recorded in A4 F5 and routed by FND-A4-001)",L7; U2; REQ-KRN-224; answers the FND-A4-001 routing to K7,docs/design/K7_composition_definitions.md#F14
FND-K7-015,K7,major,"The standalone-required set is Q-20's six subsystems (seven A3 parts) plus budget, authority and hosting; context, tools, instructions and verify are the next adoption tier; all 37 A3 parts have one contract owner, three provisionally",open,"VERIFIED (operator statements Q-20 and Q-21 G1-1 as quoted; the ordering is a derivation): confirms A3 F11 and resolves A3 open question 11 for K7",U1 and X3 (confirm); S2 E3 R3 (provisional owners; open question 9); REQ-KRN-225; REQ-KRN-226; K7_artifacts/part-ownership.csv,docs/design/K7_composition_definitions.md#F15
```

**observation-obligations.csv** (four new rows, plus two proposed superseding rows that read out K7's inherited obligations; the coordinator decides whether compare depth and search depth are enough to close them)

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K7-001,"Are Runsight, selectools, Astromesh Cortex and CAPO OSI-licensed and genuinely two-way between a visual editor and a declarative document, and do Langflow (beyond its flows page), ADK or MAF DevUI ship such sync? (supersedes OBS-P10-004 after K7 F11)",X5,Next X5 landscape delta,"Forge licence check and a docs or code read of each sync mechanism at a pinned SHA; Langflow, ADK and MAF DevUI docs at their current versions",none (would confirm or qualify REQ-POS-1206 and REQ-POS-1214 wording and OL-106),docs/research/X5_*.md or a K7 addendum,open
OBS-K7-002,"Do the standalone-adoption kits pass in build round 1: S0-S4 (S6 where required) for every C0 standalone part, S-HR1 live, S-HR2 with fixtures, and the census for the reference agent?",L7 (with each part's contract owner; X4 for the live leg),Build round 1 (after decomposition),"Published ConformanceReport JSON per C0 standalone part; an S-HR1 live run with ledger events, sandbox denials and one score and no kernel or composer module loaded; a census report for the reference agent",Thesis T7 status; OL-036 measured status; REQ-KRN-221 to REQ-KRN-224,L7,open
OBS-K7-003,"When Cordis tags v4.0.0 final or DSH re-vendors Cordis, do P2 F14, F21, F23 and F26 still hold? (residual of OBS-P2-001 after K7 F10)",X5,Next X5 delta after a Cordis v4.0.0 tag or a DSH vendor update,"delta-check for PIN-003 and PIN-004; whole-file reads at the new SHA of packages/core/src/fiber.ts (teardown), packages/hmr/src/index.ts (stage 3) and packages/loader/src/config/utils.ts (the !!js evaluator), and the DSH vendor manifest",none (K7 §3.6 re-specifies the semantics and takes no dependency),Addendum to K7 or the X5 note,open
OBS-K7-004,"What does the component-host protocol cost (spawn under the sandbox, negotiation, per-call round trip for small and large payloads) once it exists, on macOS and Linux?",L7 (S1r1 for the Linux sandbox start-up figure),When the C1 component-host protocol exists,"Microbenchmark with N>=5 per condition and warm-up runs discarded (CONVENTIONS §9.2), per OS",none (sizes §4.7 and the placement guidance behind REQ-KRN-217),L7,open
OBS-P2-001,"Has DSH moved to Cordis rc.11+ or has Cordis tagged v4.0.0 final, and do F21/F23/F26 still hold? (superseding row: read out by K7 F10)",X5 (delta) with K7,2026-10-22,"delta-check for both pins, Cordis compare and patch hunks (K7 F10)",K7 composition contract wording (not blocking),docs/design/K7_composition_definitions.md#F10,"satisfied at compare depth (superseding row): Cordis v4.0.0-rc.12, no final; DSH no delta, so F21 stands; F23, F26 and F14 hold by compare; whole-file re-reads at v4.0.0 final moved to OBS-K7-003"
OBS-P10-004,"Has any OSI-licensed project shipped two-way visual/code sync over a declarative definition document? (superseding row: read out by K7 F11)",K7,2026-10-22,Langflow concepts page and a bounded web search (K7 F11),REQ-POS-1206; REQ-POS-1214,docs/design/K7_composition_definitions.md#F11,"satisfied at search depth (superseding row): none confirmed; four unverified leads, plus ADK and MAF DevUI, moved to OBS-K7-001"
```

**resource-log.csv.** K7 has no paid leg: no model, sandbox or other metered call was made by either worker, so there is no `inference_usd` spend to log beyond the usual not-measured host-inference row. No zero-amount row is proposed (CONVENTIONS §9.4: blank, never 0).

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K7,inference_usd,,USD,not-measured,"K7 first worker and recovery worker sessions; no paid API, sandbox or model calls (no paid leg); host inference not metered; blank is unknown never zero",2026-10-22T18:59:43Z
K7,elapsed_minutes,,,not-measured,"First K7 worker: note stamps bracket its reads 2026-10-22T02:33:47Z-02:43:14Z; its writing time and end are unknown because its WIP heartbeats were not on the recovery machine; blank is unknown never zero",2026-10-22T18:59:43Z
K7,elapsed_minutes,12,,actual,"K7 recovery worker from 2026-10-22T18:48:31Z (start) to closing sections written and checks passed at 2026-10-22T18:59:43Z; read the whole note, one re-read at the Open Agent Spec pin, registers read-only; no builds, no fan-out",2026-10-22T18:59:43Z
```
