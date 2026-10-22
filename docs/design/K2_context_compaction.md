# K2 — Context assembly and the compaction family

**Stream:** K · **Kind:** design
**Researched:** 2026-10-22
**Author:** K2 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** K2
**Allocated REQ range:** REQ-KRN-500 … REQ-KRN-599
**Pins:**
- Code read at A2 pins (clones under `~/heniochos-audits/`, HEAD checked against the manifest before citing; files read one at a time from the checked-out tree or with `git -c gc.auto=0 -C <clone> show <sha>:<path>`):
  - `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f` (A2 PIN-001; clone `~/heniochos-audits/mastra-ai__mastra`, recreated for this unit with `docs/planning/tools/clone-pins.sh --repo mastra-ai/mastra`). Files: `packages/core/src/agent/message-list/message-list.ts`, `packages/core/src/agent/agent.ts` (input-processor resolution), `packages/core/src/processors/processors/workspace-instructions.ts`, `…/processors/skills.ts`, `packages/core/src/processors/memory/working-memory.ts`, `…/memory/semantic-recall.ts`, `packages/core/src/memory/types.ts`, `packages/core/src/tools/tool.ts`, `packages/memory/src/processors/observational-memory/processor.ts` and `…/activation-ttl.ts`. The ordering in `agent.ts` and the per-step injection in `workspace-instructions.ts` were re-found at the release tag `@mastra/core@1.78.0` (`git show`), so they are shipped.
  - `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (A2 PIN-005; clone `~/heniochos-audits/earendil-works__pi`). Files: `packages/coding-agent/src/core/compaction/compaction.ts` and `…/compaction/utils.ts`. `utils.ts` is unchanged since tag `v1.3.0`; `compaction.ts` changed, and the constructs cited (cut-point rule, summary prompt, `formatFileOperations` appended to the summary) were re-found at `v1.3.0` with `git show`, so they are shipped.
  - `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017; clone `~/heniochos-audits/openai__codex`). Files: `codex-rs/prompts/templates/compact/prompt.md`, `…/compact/summary_prefix.md`, `codex-rs/core/src/compact.rs` (history builder), `codex-rs/core/tests/suite/compact_resume_fork.rs`. All cited constructs re-found at tag `rust-v0.163.0`.
  - `anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd` (A2 PIN-007; clone `~/heniochos-audits/anomalyco__opencode`). File: `packages/core/src/session/compaction.ts` lines 105–185 (summary template, rules and update prompt). **Unreleased at pin:** release `v1.19.3` carries an earlier template (it has the "Relevant Files" section and the "preserve exact paths" rule, but not the instruction-file exclusion or the inflation comment).
- Web sources fetched by this unit (raw Markdown or HTML saved with sha256 values in `docs/planning/work/K2/fetch/fetch-log.txt`; new `SRC-K2-nnn` rows): Anthropic "Prompt caching", "Context editing", "Compaction overview", "Compaction at a token threshold" and "Compaction on demand" (platform.claude.com, 2026-10-22T22:49:17Z–22:49:39Z); OpenAI "Prompt caching" guide (developers.openai.com, 2026-10-22T22:50:00Z); arXiv 2510.00615 "ACON: Optimizing Context Compression for Long-horizon LLM Agents" and arXiv 2307.03172 "Lost in the Middle" (abstract pages, 2026-10-22T22:50:27Z).
- Measurement: `docs/design/K2_artifacts/spike-state-preservation.md` (spike tree `spikes/K2-state-preservation/`; local, model-free, $0).
- Accepted notes read at the anchors cited (no whole-note reads): K1 (§3.3–§3.12, §4.3–§4.6, §5.3–§5.8, §5.12, §6, §7.1, open questions), K7 (§3.3–§3.4, §5.6, §5.8, §6.3–§6.4, §7.1, open questions), K4 (F9, F10, §3.1–§3.10, §4.1–§4.8, §8, open questions), R2 (header, §1, F7, F13–F15, §3.3–§3.5, §4, §6, §8, open questions), H1 (F5, F9, §3.5 rows, fidelity rows GR-13 and GR-15, closing sections), A3 (`parts.csv` row `context`, glossary), A4 (F21, F23, REQ-SCOPE-305, REQ-SCOPE-309), P1 (F4, F22), P2 (F4, F5), P3 (F5, F31), P4 (F4, F20), P5 (F7, F8, F21, F32), P6 (F2, F18, F19), P7 (F7, F8, F17), P8 (F12, F43), P9 (F7, F28), P11 (F9, REQ-POS-1301, REQ-POS-1307), and the REQ-POS lists of P1–P11 (grep for context, compaction, prompt, cache, handle and instruction requirements). E1 was searched for compaction or state-preservation primitives and has none (its context/compaction slice is out of its scope). Registers: `findings.csv` row FND-K4-021; `observation-obligations.csv` rows OBS-P1-003, OBS-P4-002, OBS-H1-002, OBS-P11-001 (last row per id).
- Program files: `docs/1_meta_plan.md` §4, §5, §8; `docs/research/CONVENTIONS.md` (whole); `docs/0_landscape_and_scope.md` §3.2–§3.4; `docs/planning/DECISIONS.md` Q-21, Q-38; `docs/OUTLINE_TRACE.md` rows OL-005, OL-043, OL-055, OL-115, OL-117; `docs/planning/units.json` (K3, K5, R4, W1, E2, E3 questions; scenario S-d).
- Not cited: the concurrent K3 draft (`docs/design/K3_tools_aci.md`, unaccepted). It was read only to align the handle grammar; nothing here rests on it.

**Confidence overall:** medium. The assembly order, the strategy family and the handle rules rest on code read at four pins, six vendor documentation pages and seventeen accepted notes, and the state-preservation contract is exercised by a deterministic fixture whose oracle detects all seven mutants. What is not grounded is value: no real summariser, model, cache or task was run, so whether the state block changes behaviour, and which strategy wins at matched budgets, are measurement questions handed to E2 and E3.

---

## 0. Scope, method and how to read this

- **Unit.** K2 designs the A3 part `context` (`docs/design/A3_artifacts/parts.csv` row `context`: "Context assembly and compaction strategies; memory policy"), which fills K7's two slots `context/assemble` (strategy, one filler) and `context/compact` (chain, 0..n, removable; K7 §3.4). The brief asks four questions: provenance-aware assembly (tiers, cache layout, AGENTS.md and skills injection); the initial compaction family and its model-conditioning; how to verify that compaction preserves task-critical state (gap 4, OL-043) and how to measure it; and how off-context artefacts are referenced (OL-115).
- **Parts of this note.** §3 is the assembler (K2-A). §4 is the compaction family (K2-B). §5 is task-critical state and its verification (K2-C, gap 4). §6 is off-context handles, resume, fork and rewinds (K2-D). §7 aligns the events with R2's taxonomy. §8 answers the questions other units addressed to K2 and dispositions the observation obligations. §9 marks the theses and §10 the tiers. Each part carries the CONVENTIONS §3 design body.
- **Not K2's.** Discovering, ranking, trusting and truncating instruction files and skills (K5; K2 only places and renders them). The memory hierarchy (K5, C1). Tool-output caps and spilling (K3; K2 consumes `out:<n>` handles and keeps them). Breakpoint marking and cache accounting (K4's `model/request` chain and the profile's `caching` rule; K2 owns prefix stability and exposes the boundaries). The event envelope, content store and erasure (R2). Snapshot cadence and replay semantics (R4). The loop and the execution envelope (K1). Statistics (E2). Each is named where K2's contracts touch it.
- **Method.** Design synthesis over accepted notes, targeted code reads at four A2 pins (Mastra for OBS-P1-003; pi, Codex and opencode for what survives compaction and how compaction is tested), eight web sources, and one local, model-free spike. No subagent fan-out was used. No paid call was made.
- **Vocabulary.** A3's glossary is used throughout: *run ⊃ turn ⊃ step*, *participant*, *effect*, *execution envelope*, *component*, *harness profile*. New K2 terms are defined where first used: *tier* (§3.3), *epoch* (a maximal span of requests whose non-volatile bytes only grow by appending; every applied compaction or context edit starts a new one, §3.7), *state manifest* and *state block* (§5.2–§5.3), *handle* (§6.3).
- **Confidentiality.** No proprietary prior-project material was used or available in this VM. The two generic lessons the landscape states (off-context handles; prompt inflation, §3.3) are supported here by public sources (A4 F21 and F23 cite Anthropic and IFScale) and by written derivations.

## 1. Summary

1. **Assembly (§3; brief question 1).** The assembler renders four tiers in provider order: **stable** → **context** → **history** → **volatile**.
   - *Stable:* plan-rendered tool declarations and system prompt, with framework text after author text. It is structural (plain digest), byte-frozen for the run, and identical across every run of the same plan.
   - *Context:* repository and run-start material: AGENTS.md and other instruction files that K5 loaded, the skills index (metadata only), and the runtime snapshot. It is captured content, rendered once per run.
   - *History:* the P-transcript fold, append-only within an epoch.
   - *Volatile:* per-request notices (remaining budget, sensors). It is rendered after the last history item and never enters history.
   - Every segment carries provenance (tier, source, ref, class, trust). The assembly record exposes the tier ends as candidate cache boundaries for K4's markers. Prefix stability is a chunk-list prefix rule that R2's request manifests make cheap to check (F1–F3, F15).
2. **Compaction family (§4; question 2).** A strategy is a **pure planner** over the transcript view. Any summary comes from a host-executed, recorded model call (purpose `compaction`), so replay never re-summarises. The `context/compact` chain runs cheap-first, re-measures after each strategy and stops at the target.
   - **C0:** one strategy, `summarize-oldest`, plus its model-free eviction mode for the reactive overflow path.
   - **C1:** `clear-tool-results`, `evict-to-handle`, `restructure`, `provider-native` and background compaction.
   - **Model-conditioning:** thresholds are fractions of the capability record's window (with a recorded fallback), set by the profile's `context-window` and `prompt-layout` rules with assumption debt, and the summariser is a named model role (F4, F11, F12, F14).
3. **Gap 4 (§5; question 3).** "Provably preserves" is only achievable for state that is a deterministic function of ledger facts (F7). K2 therefore defines a **state manifest**: a fold over facts (task and principal inputs, files touched, plan, verdicts, deployment facts, live handles, pins). Its code-rendered **state block** is re-injected at the head of history after every compaction, independent of the summary.
   - A runtime invariant checks the block after each compaction.
   - The executable test **STATE-PRES-1** has a fixture, an eight-check oracle (C1–C8) plus resume, fork and crash checks, and a mutation suite that the oracle must kill.
   - **It ran:** 80 of 80 honest runs passed (eight chains × two triggers × five repetitions, with four summariser stubs including empty and hallucinating), and 35 of 35 mutant runs were killed (F9).
   - Semantic state (decisions, hypotheses) is measured, not proven: a live probe kit, ledger-derived regression sensors and a matched-budget experiment for E2 (scenario S-d).
4. **Handles (§6; question 4).** A handle is `<kind>:<n>`: `out` for tool output (K3), `hist` for history spans (K2) and `in` for large inputs. It is bound inside the event that creates it, with its blob committed in the same group and printed only after commit. It resolves through a handle-table projection.
   - **Ordinals are lineage-monotonic:** one plus the maximum folded over the run's lineage, which includes a fork's inherited parent prefix. They are never reused, even after erasure.
   - **Resume and fork:** resume re-folds, so no counter is held in memory. A fork, which R2 makes a new run, inherits the parent's table at the exclusive fork position and continues its ordinals.
   - **Rewinds** are `context.edit.recorded` events that never unbind a handle and never hide effects (R2 open question 5). Fork-scope and snapshot questions go to R4 (F10, F17).
5. **Answers to other units (§8).**
   - **K1 open question 6:** the `compact` directive, overflow signalling, `ContextNeed` with `metadata_only`, and the budget notice.
   - **K4 open question 12 and FND-K4-021:** the overflow seam, the `compaction` stop reason and the profile's context rules.
   - **R2 open question 5:** the edit schema and segment class tagging.
   - **H1 F9:** hosted compaction is observed, with a vocabulary fix.
   - **K7:** the knob catalogue and ablation A1.
6. **Outputs.** 17 findings (16 VERIFIED, 1 PARTIALLY VERIFIED); REQ-KRN-500 … REQ-KRN-558 (59 ids); OBS-P1-003 satisfied, OBS-P4-002 and OBS-H1-002 re-owned with K2's designs, and six new obligations; eight new sources. No operator ruling is needed.

## 2. Evidence findings

Read windows (Q-30): accepted notes 2026-10-22T22:38:05Z–2026-10-22T22:45:33Z; Mastra code 22:45:33Z–22:47:24Z; pi, Codex and opencode code 22:47:24Z–22:49:10Z (WIP heartbeats). Web fetches and the spike carry single-point stamps. Code-level claims about systems not read here are cited through the accepted note that read them, at that note's A2 pin.

### F1 — Assembly order has converged on a frozen stable prefix, then run context, then volatile material; harnesses differ only in where mutable material sits

**Claim:** Every assembly read by the accepted notes puts stable instructions and tool declarations first and keeps them byte-stable within a session, places per-run context next and per-request material last, and treats an in-session change to the prefix as a deliberate, rare event; the systems differ in where mutable material (memory, learned skills, runtime facts) goes.
**Status:** VERIFIED (through the accepted notes that read the code)
**Evidence class:** inspected-code (via accepted notes); official-docs (docs at pin)
**Evidence:**
- Hermes: three tiers `stable`, `context`, `volatile`, "Never re-rendered mid-session"; mid-conversation additions ride a user message or tool result (`docs/research/P9_learning_loop_harnesses.md` F7).
- DeepSeek Harness: sections concatenated in a central numeric order; volatile runtime context (working directory, sandbox and approval policy, paths) kept out of the cached system prompt as an ordered user-role snapshot; "Model-visible means logged" (`docs/research/P2_deepseek_harness_cordis.md` F4).
- Cloudflare Agents: the system prompt is rendered once, persisted and reused byte-for-byte on cold wakes; changed blocks are sent as reminders after the cached prefix, and a refresh is "the one deliberate cache bust" (`docs/research/P7_ts_durable_runtimes.md` F8).
- OpenClaw: tool definitions, system prompt and earlier history depend only on session facts; history only appends; a prefix-stability test guards it (`docs/research/P3_pi_openclaw.md` F31).
- Omnigent: framework-owned instructions appended after author text (`docs/research/P8_meta_harnesses.md` F12).
- Mastra puts processor-added memory into system messages ahead of history (F2).
**Retrieved:** 2026-10-22T22:38:05Z–2026-10-22T22:45:33Z
**Counter-evidence:** Systems that write mutable memory into the system block (Mastra, F2) accept a full-history cache miss on each memory change, and mitigate it by timing. Prefix stability has a cost of its own: a frozen prefix cannot reflect an instruction file the agent edits mid-run, so a refresh path is needed (Cloudflare's explicit refresh).
**Implication for the spec:** Four tiers with fixed order and per-tier change rules (§3.3); REQ-KRN-500 … REQ-KRN-503; adopts P2 REQ-POS-205, P3 REQ-POS-324, P7 REQ-POS-810 and P9 REQ-POS-1118 as one contract.
**Outline delta:** CONFIRMS landscape §3.1 ("prompt-cache-aware prompt layout (stable → context → volatile tiers)"); EXTENDS it with a history tier and an epoch rule.

### F2 — OBS-P1-003 readout: Mastra assembles developer system messages, then processor-tagged system messages, then history; it places no cache breakpoints in core and times memory rewrites to provider cache lifetimes chosen by model-id patterns

**Claim:** At PIN-001, Mastra's prompt is the untagged system messages, then every tagged bucket (`memory`, `observational-memory`, …), then the conversation. Input processors run memory → workspace instructions → skills → channels → browser → user-configured. The workspace-instructions processor adds its text as an untagged system message on each step, and the observational-memory processor clears and re-adds its tagged system messages on each activation. Core and memory place no `cacheControl` themselves: it appears only as a provider option passed through on tools and messages. Observational memory's `activateAfterIdle: 'auto'` picks a provider-aware cache lifetime, from regular expressions over model ids and provider names, so that memory rewrites land when the cache is likely cold.
**Status:** VERIFIED
**Evidence class:** inspected-code; local-measurement
**Evidence:**
- Two system buckets, "passed in by dev" and "passed in by us for a specific purpose, eg memory system message": `mastra-ai/mastra@bb9afad45846:packages/core/src/agent/message-list/message-list.ts#L274-L277`.
- The prompt is `[...systemMessages, ...modelMessages]`, where the system messages are the untagged list followed by every tagged list: `mastra-ai/mastra@bb9afad45846:packages/core/src/agent/message-list/message-list.ts#L1191-L1218`.
- Tagged and untagged insertion: `mastra-ai/mastra@bb9afad45846:packages/core/src/agent/message-list/message-list.ts#L2407-L2433`.
- Processor order, with the comment "Memory processors should run first … Workspace instructions run after memory … User-configured processors run after auto-derived layers": `mastra-ai/mastra@bb9afad45846:packages/core/src/agent/agent.ts#L2419-L2453`.
- Workspace instructions are added in `processInputStep` as an untagged system message: `mastra-ai/mastra@bb9afad45846:packages/core/src/processors/processors/workspace-instructions.ts#L77-L95`.
- Skills metadata and the "Skills are NOT tools" guidance are added as untagged system messages: `mastra-ai/mastra@bb9afad45846:packages/core/src/processors/processors/skills.ts#L325-L350`.
- Working memory is added with tag `memory`: `mastra-ai/mastra@bb9afad45846:packages/core/src/processors/memory/working-memory.ts#L161-L164`. Semantic recall, cross-thread, likewise: `mastra-ai/mastra@bb9afad45846:packages/core/src/processors/memory/semantic-recall.ts#L240-L250`.
- Observational memory runs `clearSystemMessages('observational-memory')` and then `addSystem(msg, 'observational-memory')`: `mastra-ai/mastra@bb9afad45846:packages/memory/src/processors/observational-memory/processor.ts#L95-L115`.
- `cacheControl` appears only in documentation of provider options. A tool's `providerOptions` example: `mastra-ai/mastra@bb9afad45846:packages/core/src/tools/tool.ts#L300-L313`. The memory-config text "Useful to align with prompt cache TTLs" and "Anthropic's per-message `cacheControl: { ttl: '1h' }`": `mastra-ai/mastra@bb9afad45846:packages/core/src/memory/types.ts#L889-L910`.
- Local-measurement: `grep -rn --include=*.ts "cacheControl\|cache_control" packages/core/src packages/memory/src` on the checked-out tree, excluding tests, returned five files, none of which places a marker (2026-10-22T22:46Z).
- Provider-aware lifetimes: 5 minutes for Anthropic, OpenRouter and xAI; OpenAI 5 minutes or 1 hour by a model-id regex and `promptCacheRetention`; Gemini 24 hours; DeepSeek 1 hour; Groq 2 hours. `mastra-ai/mastra@bb9afad45846:packages/memory/src/processors/observational-memory/activation-ttl.ts#L16-L18` (the model-id regex) and `mastra-ai/mastra@bb9afad45846:packages/memory/src/processors/observational-memory/activation-ttl.ts#L74-L92` (the provider table).
- Release check: the ordering comment (at L2392) and the per-step `addSystem` (at L95) are present at `@mastra/core@1.78.0`.
**Retrieved:** 2026-10-22T22:45:33Z–2026-10-22T22:47:24Z
**Counter-evidence:** De-duplication (`isDuplicateSystem`) means an unchanged per-step instruction is not appended twice, so the prefix changes only when the workspace text changes. Breakpoints could be placed by the AI SDK provider layer under Mastra; that layer was not read here.
**Implication for the spec:** Mutable memory and per-step instructions must not live in the stable or context tiers. Mid-run changes are appended at the history tail, and the context tier is refreshed only at an epoch boundary (§3.3 rules T2–T3). Cache-aware timing of compaction is worth keeping as a trigger (`idle`, §4.6), but it must be conditioned on capability facts in a profile with assumption debt, not on model-id patterns in code (K4 F16; P4 REQ-POS-423). Breakpoints are placed by K4's request chain at K2's boundaries, never left to an adapter default (K4 F10).
**Outline delta:** Discharges OBS-P1-003; CORRECTS P1 F4 counter-evidence, which reported no breakpoint placement but did not record the system-bucket order or the cache-timed activation.

### F3 — Provider caches key on an exact prefix in tools → system → messages order, with up to four breakpoints; changes invalidate everything downstream; OpenAI's newer models add explicit breakpoints and a write premium

**Claim:** Anthropic caches the prefix in the order `tools`, `system`, `messages`, up to and including a `cache_control` block. It allows up to 4 breakpoints and looks back at most 20 positions from each one. A change at one level invalidates that level and all later ones: tool definitions invalidate everything; `tool_choice`, images, thinking and effort changes invalidate messages. On recent models a mid-conversation `system` message adds an instruction without invalidating the cache. OpenAI caches reusable prefixes of at least 1,024 tokens (GPT-5.6 and later). On those models it supports explicit breakpoints (up to four cache writes per request), charges 1.25× for 30-minute writes, and advises keeping tool definitions stable, restricting tools with `allowed_tools` or `tool_choice: "none"`, and appending discovered tools at the end.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:**
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md (fetched 2026-10-22T22:49:17Z; sha256 `fab7f318…`):
  - "Prompt caching references the entire prompt: `tools`, `system`, and `messages` (in that order), up to and including the block designated with `cache_control`."
  - "The lookback window is 20 blocks."
  - "You can define up to 4 cache breakpoints."
  - "Changes at each level invalidate that level and all subsequent levels."
  - Table rows: "Modifying tool definitions (names, descriptions, parameters) invalidates the entire cache"; "Changes to the `tool_choice` parameter only affect message blocks".
  - "Append a `{"role": "system"}` message to `messages` instead of editing the top-level `system` field, so the cached prefix stays unchanged" (named recent models).
  - "For a prompt with a varying suffix (timestamps, per-request context, the incoming message), place the breakpoint at the end of the static prefix, not on the varying block." Automatic caching "places the breakpoint on the last cacheable block", which fails when that block varies.
- https://developers.openai.com/api/docs/guides/prompt-caching.md (fetched 2026-10-22T22:50:00Z; sha256 `715eacd5…`):
  - "The minimum cacheable prompt length is 1,024 tokens for GPT-5.6 and later."
  - Explicit mode: "Each request can create up to four cache writes."
  - "cache writes cost 1.25× the standard, uncached input-token rate for the default 30-minute lifetime."
  - Under "Manage tools with append-only updates": "Preserve tool definitions, ordering, and schemas"; "Set `tool_choice` to `"none"` instead of removing the tool definitions"; "Discovered tools are appended at the end of context".
  - Model table: explicit breakpoints "Supported" for GPT-5.6 and later and "Not supported" for earlier models.
**Retrieved:** 2026-10-22T22:49:17Z (Anthropic); 2026-10-22T22:50:00Z (OpenAI)
**Counter-evidence:** Providers do not guarantee hits: K4 measured 8 of 9 OpenAI pairs hitting (K4 F2, F10). The documentation describes current models only and changes often; the pages carry no version stamp.
**Implication for the spec:**
- The tier order maps onto the provider hierarchy, with tool declarations first and frozen.
- K2 exposes tier ends as candidate breakpoints and never puts varying content before the last one (REQ-KRN-505).
- Tool-set changes are appended, never edited in place (REQ-KRN-506).
- Notices use mid-conversation system messages where the capability record allows (profile `prompt-layout` rule).
- **Delta for the model part:** K4 F10 described OpenAI as caching "with no markers in the request" (measured on `gpt-5-nano`). Cache mode, explicit breakpoints and write premiums are per-model facts. The capability record's `cache.mode` and the price record's write rate must therefore be set per model, not per dialect (routed in open question 5).
**Outline delta:** EXTENDS K4 F10 (newer OpenAI models have explicit breakpoints and a write charge) and P11's prompt-caching pattern with tier-to-breakpoint mapping.

### F4 — The compaction family has converged: clear old tool results, offload or evict to a handle, summarise the oldest balanced span beside a verbatim tail, escalate cheap to expensive, or delegate to the provider; thresholds are window-relative with reserves and shrinking overflow retries

**Claim:** Across the accepted audits, the shipped strategies are:
- **Tool-result clearing:** Pydantic Harness; Omnigent's first layer; Anthropic server-side clearing.
- **Eviction or offload to a file or handle:** Deep Agents for history and large results; DeepSeek Harness spill; Pydantic spill.
- **Oldest-balanced-span summarisation with a verbatim recent tail:** DeepSeek Harness 16 % of `W−O`; pi about 20,000 tokens; opencode 15,000 tokens; Cloudflare 20,000 tokens with at least 2 messages; Codex recent user messages up to 20,000 tokens; VoltAgent the last 6 messages.
- **Tiered escalation:** Pydantic's tiered orchestrator; Omnigent's three layers; MAF's eviction then truncation.
- **Provider-native compaction:** opencode `native`; OpenAI Agents JS `context_management`.

Triggers are fractions of the model's window (0.8 DeepSeek Harness and Omnigent, 0.85 Deep Agents, 0.9 Codex and Agents JS) or reserves (pi 16,384 tokens; opencode max(15 %, 16k), sized from observed p99 step growth). Several systems retry an overflow once, or at shrinking sizes (opencode: 70 %, 50 %, 35 %).
**Status:** VERIFIED (through the accepted notes that read the code)
**Evidence class:** inspected-code (via accepted notes)
**Evidence:** `docs/research/P2_deepseek_harness_cordis.md` F5; `docs/research/P3_pi_openclaw.md` F5; `docs/research/P4_opencode_kilo_qwen_gemini.md` F4; `docs/research/P5_batteries_harness_libraries.md` F7, F21, F32; `docs/research/P6_vendor_harness_sdks.md` F2, F18; `docs/research/P7_ts_durable_runtimes.md` F7, F17; `docs/research/P8_meta_harnesses.md` F12, F43; `docs/research/P1_mastra_voltagent.md` F4, F22.
**Retrieved:** 2026-10-22T22:38:05Z–2026-10-22T22:45:33Z
**Counter-evidence:** The AI SDK core ships no compaction at all (P7 F17), and MAF's harness turns compaction off unless both token limits are supplied (P5 F32). Silent disablement is a shipped default, not only a hypothetical.
**Implication for the spec:** §4.4 adopts the family as five strategies under one planner contract, with a chain that re-measures and stops at the target. Triggers resolve from the capability window with a recorded fallback and are never silently off (REQ-KRN-516 … REQ-KRN-519, REQ-KRN-522).
**Outline delta:** CONFIRMS meta-plan §5 row 6 and P5 REQ-POS-506; EXTENDS P4 REQ-POS-407 (the shrinking overflow retry becomes a knob of the reactive path).

### F5 — Every summary-based compactor asks the summariser to keep task state; the strongest add deterministic carriers outside the summary, and their templates converge

**Claim:** pi, Codex and opencode prompt the summariser with a structured handoff template. pi appends harness-computed `<read-files>` and `<modified-files>` lists to the model's summary and carries them across compactions. Codex rebuilds the initial context and keeps the most recent user messages verbatim, up to 20,000 tokens, beside the summary. pi never cuts at a tool result. The templates converge on goal, constraints, progress, decisions, next steps, critical context and relevant files.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- **pi.** Summary template with "## Goal", "## Constraints & Preferences", "## Progress", "## Key Decisions", "## Next Steps", "## Critical Context" and "Preserve exact file paths, function names, and error messages": `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L507-L538`.
  - File operations are collected from the previous compaction's details and from tool calls: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L56-L88`. They are appended to the summary with `summary += formatFileOperations(readFiles, modifiedFiles)`: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L1041-L1043`.
  - The file lists are derived from `read`, `write` and `edit` tool arguments: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/utils.ts#L47-L61` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/utils.ts#L63-L89`.
  - Cut points: "Can cut at user OR assistant messages (never tool results)": `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L436-L456` and `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L458-L476`.
- **Codex.** "Create a handoff summary … Current progress and key decisions made … Important context, constraints, or user preferences … What remains to be done": `openai/codex@c465563aa962:codex-rs/prompts/templates/compact/prompt.md#L1-L9`.
  - The summary prefix tells the next model it "also [has] access to the state of the tools": `openai/codex@c465563aa962:codex-rs/prompts/templates/compact/summary_prefix.md#L1-L1`.
  - History is rebuilt from the initial context, then recent user messages newest-first within `COMPACT_USER_MESSAGE_MAX_TOKENS` (20,000), then the summary: `openai/codex@c465563aa962:codex-rs/core/src/compact.rs#L697-L708` and `openai/codex@c465563aa962:codex-rs/core/src/compact.rs#L710-L740`.
- **opencode.** Template sections "Objective", "Requirements", "Decisions", "Work State", "Next Move", "Relevant Files" and "Important Context": `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L107-L138`.
- **Through accepted notes.** Zed retains user messages, newest first, up to 80,000 bytes (`docs/research/P8_meta_harnesses.md` F43). Pydantic re-injects pinned content verbatim and leaves a deterministic receipt (`docs/research/P5_batteries_harness_libraries.md` F7).
- **Release check.** pi's cut-point rule, summary prompt and file-list append are present at `v1.3.0`. Codex's prompt and constant are present at `rust-v0.163.0`.
**Retrieved:** 2026-10-22T22:47:24Z–2026-10-22T22:49:10Z (code); 2026-10-22T22:38:05Z–22:45:33Z (notes)
**Counter-evidence:** pi derives its file lists from tool *arguments*, not from settled effects, so a failed edit still counts as "modified". The Codex and Zed carriers keep only user text, not tool-derived state.
**Implication for the spec:** The deterministic carrier is generalised into a ledger-derived state manifest whose block is code-rendered beside any summary (§5.2–§5.3). The summary template is a knob with these sections as the default (REQ-KRN-523). Files come from settled effects, not from arguments (REQ-KRN-535).
**Outline delta:** EXTENDS OL-043 with the mechanism the evidence supports (a deterministic carrier); CONFIRMS P11 REQ-POS-1301's pair rule.

### F6 — Incremental summaries inflate and duplicate instructions unless the harness stops them; opencode documents both and excludes instruction files from summaries

**Claim:** At the pin, opencode's update prompt carries a comment that before a September 2026 change "summaries kept nearly everything: every file touched, per-edit changelogs, restated AGENTS.md conventions, and an 'Additional Context' section that grew on every update", so legacy checkpoints are rewritten once. Its shared prompt tells the summariser to leave out "instruction files such as AGENTS.md" because "The next agent receives current versions of all of these separately". It also sends a nudge when a summary does not fill the template.
**Status:** VERIFIED (code at pin; unreleased at pin, release `v1.19.3` has the older template)
**Evidence class:** inspected-code
**Evidence:**
- Rules "Prefer short references over detailed restatement" and "Do not mention the summary process": `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L140-L146`.
- Instruction-file exclusion: `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L148-L156`.
- The inflation comment and legacy rewrite: `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L160-L172`.
- The template-conformance nudge: `anomalyco/opencode@d898c048ae85:packages/core/src/session/compaction.ts#L181-L185`.
- Release check: `git show v1.19.3:packages/core/src/session/compaction.ts` has a "Relevant Files" template and "Preserve exact file paths … when known", but not these rules.
**Retrieved:** 2026-10-22T22:47:24Z–2026-10-22T22:49:10Z
**Counter-evidence:** The comment is the maintainers' own account of a defect they fixed; no measurement of the growth was read. pi's update prompt ("UPDATE the Progress section …") shows another shipped way of controlling recursion, by editing rather than appending (`earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/compaction/compaction.ts#L540-L548`).
**Implication for the spec:**
- Instruction files and the previous state block are excluded from the summariser's input, because the context tier and the regenerated state block carry them (REQ-KRN-523).
- Summaries have a token cap and are replaced on update, never appended (REQ-KRN-524).
- Growth across updates is measured (OBS-K2-003).
**Outline delta:** EXTENDS OL-117 (prompt inflation) to compaction summaries.

### F7 — Derivation: compaction can provably preserve only state that is a deterministic function of ledger facts; everything else must be measured, and both the position of preserved state and the compression policy affect task success

**Claim:** If a piece of task state is computed by code from recorded facts (inputs, settled effects, verdicts, bindings) and re-rendered after each compaction, its presence in the next request is a checkable property: it holds by construction, independent of any model. State that exists only as an interpretation of model text (a decision, a hypothesis) has no such oracle, so it can only be measured behaviourally. Published evidence shows that where preserved information sits in a long context matters, and that tuning compression guidelines changes task success.
**Status:** VERIFIED (the paper statements); the preservation argument is a derivation
**Evidence class:** derivation; paper
**Evidence:**
- **Derivation.**
  1. A summariser is a stochastic function of its input. No test over a finite set of inputs proves it keeps a given fact for all inputs.
  2. A deterministic projection `m = f(facts)` rendered as `r(m)` into the request after every compaction makes "`r(m)` ⊆ request" true whenever the code runs. A runtime check and a fixture oracle can both test it, and a mutant that omits it is detected (F9).
  3. The guarantee covers only what `f` extracts. So the declared item classes are the spec's definition of "task-critical state" (§5.2), and anything outside them is a measurement target (§5.5).
- **arXiv 2307.03172**, "Lost in the Middle" (abstract page fetched 2026-10-22T22:50:27Z): "performance is often highest when relevant information occurs at the beginning or end of the input context, and significantly degrades when models must access relevant information in the middle of long contexts".
- **arXiv 2510.00615**, ACON (abstract page fetched 2026-10-22T22:50:27Z): success in long-horizon agent tasks "depends on maintaining precise records of actions and observations". Refining "compression guidelines based on failure analysis … ensuring critical state information is preserved" reduced peak tokens by 26–54 % "while improving task success over existing compression baselines".
**Retrieved:** 2026-10-22T22:50:27Z (papers); derivation written 2026-10-22T23:04Z
**Counter-evidence:** A deterministic state block costs tokens on every request until the next compaction, and a block that grows with the run (many handles, many inputs) recreates the inflation it guards against. Hence a budget with overflow to handles (REQ-KRN-538). Lost in the Middle measured QA and key-value retrieval, not agents. ACON's gains are the authors' own and were not reproduced.
**Implication for the spec:** Gap 4 is discharged in two parts (§5). The provable part is a state manifest with a code-rendered block, a runtime invariant and a conformance oracle. The measured part is probes, regression sensors and matched-budget experiments. The block sits at the head of the history tier, right after the summary, rather than deep in the middle (REQ-KRN-536).
**Outline delta:** CORRECTS the reading of OL-043 "provably preserves" from a claim about summaries to a claim about a declared manifest; EXTENDS it with a measurement plan.

### F8 — Request-level oracles are the shipped way to test compaction across resume and fork: Codex captures every model request and asserts the post-compaction input is a prefix of the post-resume and post-fork inputs

**Claim:** Codex's integration suite drives a mocked conversation through compact, resume and fork-one-turn-back, captures the request payload after every operation, and asserts that "input after compact is a prefix of input after resume/fork", and that the forked request keeps the compacted user history prefix.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- The file comment: "After every operation we capture the request payload that Codex would send to the model and assert that the model-visible history matches the expected sequence of messages": `openai/codex@c465563aa962:codex-rs/core/tests/suite/compact_resume_fork.rs#L1-L6`.
- The scenario: compact, then resume, then fork at the second user message: `openai/codex@c465563aa962:codex-rs/core/tests/suite/compact_resume_fork.rs#L192-L230`.
- The prefix assertions: `openai/codex@c465563aa962:codex-rs/core/tests/suite/compact_resume_fork.rs#L235-L262`.
- The test is present at tag `rust-v0.163.0` (its comment at L237).
**Retrieved:** 2026-10-22T22:47:24Z–2026-10-22T22:49:10Z
**Counter-evidence:** The test is skipped when the sandbox has no network (L196–L199), and it checks user-message texts and the request prefix, not tool state or handles.
**Implication for the spec:** STATE-PRES-1 and its resume and fork checks are request-level oracles over recorded request chunks (§5.4, §6.5), extended to state items and handles (REQ-KRN-539).
**Outline delta:** EXTENDS OL-009 (replay-safe compaction) with a test shape.

### F9 — Measured: a model-free fixture shows that a state-carrying compaction chain passes every preservation, replay, resume and fork check whatever the summariser returns, and that the oracle kills all seven contract mutants

**Claim:** In the K2 spike, eight compaction chains under two triggers each passed oracle checks C1–C8, the resume check R1 and the fork checks F1 and F2, in all 80 runs (16 cells × 5 repetitions). The chains were summarise with faithful, empty, lossy and hallucinating stubs; evict; clear plus evict; and two tiered clear-plus-summarise chains. A crash between the recorded summary call and the compaction event resumed to a byte-identical compaction event and request without re-calling the summariser. Each of seven mutants was detected in all 5 repetitions:
- no state block (C1, C3, C8);
- a pair-splitting cut (C2);
- a counter reset on resume (R1);
- a counter restart in a fork (F1);
- a timestamp in the system prompt (C4, C5, C7, F1);
- a summary regenerated at render time (C5, C7, R1, F1);
- clearing without a handle (C8).
**Status:** VERIFIED (N = 5 per cell; deterministic)
**Evidence class:** measured-spike
**Evidence:** `docs/design/K2_artifacts/spike-state-preservation.md` §6 (per-cell rows), §7 (115 of 115 runs as expected; identical request digests across repetitions), §8 (knob effects: `keepPairs` 2 against 8 changes whether the chain escalates). Raw output `spikes/K2-state-preservation/out/results.json`: sha256 `d76beeba8c87c9c9b86bb292a7933043c1257c5cb5d0e0cf62208263862842a2` for the repeat 5-repetition run (the first run's file, `7f8104ba…`, was overwritten by a 1-repetition check; outcomes were identical).
**Retrieved:** measurement 2026-10-22T23:00:28Z (first run), read back 2026-10-22T23:00:35Z; repeat 2026-10-22T23:24:34Z
**Counter-evidence:** The scenario is synthetic and its token counts are heuristic. The hallucinating summary passes because the oracle cannot see semantic contradiction: its false statements sit beside the true state block, and whether a model trusts the block is unmeasured (OBS-K2-001). No real summariser, cache or model was involved.
**Implication for the spec:** STATE-PRES-1 and the mutation suite are the context kit's S3 scenarios (REQ-KRN-539, REQ-KRN-540). The fixture is evidence that the contract is implementable in about 570 lines with no dependencies. It is not evidence of behavioural value.
**Outline delta:** Discharges the OL-043 acceptance item "at least one executable test of state preservation" at the fixture-verified layer.

### F10 — Handles must be printed, durable and monotonic over the run's lineage, not per process or per run, because forks are new runs that replay the parent's history

**Claim:** Incumbents offload to file paths or store references, and A4 F21 requires handles that are printed in the observation, monotonic per run, stable across resume and durably backed. R2 makes ordinals run-local projections and every branch a fork into a new run with an exclusive source position. A fork therefore re-presents the parent's printed handles to the model. Its ordinals must continue from the parent's high-water mark at the fork point, or the fork's first new handle will collide with one already in its history.
**Status:** VERIFIED (the inputs); the lineage rule is a derivation, exercised by the spike
**Evidence class:** derivation; inspected-code (via accepted notes); measured-spike
**Evidence:**
- **Inputs.**
  - Deep Agents evicts large results to `/large_tool_results/{id}.txt` and history to `/conversation_history/{thread_id}.md` (`docs/research/P5_batteries_harness_libraries.md` F21). DeepSeek Harness spills head and tail plus a path (P2 F5). Pydantic spills over 10,000 characters to a store (P5 F8).
  - A4 F21: "Positional or step indices that the model cannot see, or that restart on resume, silently mis-resolve" (`docs/research/A4_prior_program_lessons.md` F21; REQ-SCOPE-305).
  - R2: run-local ordinals "assigned from the folded state", forks into new runs, and rewinds as `context.edit.recorded` (`docs/design/R2_ledger_design.md` F15, §3.5; REQ-RUN-200, REQ-RUN-201).
  - R2 F12: a writer may reference only blobs confirmed by a committed append.
- **Derivation.**
  1. A fork's model-visible history includes the parent's observations, so their handle strings are in the fork's prefix.
  2. If the fork numbered from 1, its first spill would print `out:1` while `out:1` already denotes a parent blob in the same prompt.
  3. So the table is folded over the lineage (parent prefix plus own events), and the next ordinal is one more than the lineage maximum.
- **Measured:** mutants M3 (counter reset on resume) and M4 (counter restart in a fork) both produce duplicate bindings, which checks R1 and F1 detect (spike sheet §6).
**Retrieved:** 2026-10-22T22:38:05Z–22:45:33Z (notes); derivation written 2026-10-22T23:04Z; measurement 2026-10-22T23:00:28Z
**Counter-evidence:** File paths in the workspace are the cheapest handles, and a coding agent can `cat` them. But a workspace file is an unrecorded side effect and may be outside the sandbox's writable set. Sibling forks of one parent will each bind the same next ordinal to different blobs. That is correct within each lineage, but it means a handle string alone does not identify a blob across runs, so cross-run references need a qualified form (REQ-KRN-551).
**Implication for the spec:** §6. REQ-KRN-545 … REQ-KRN-552.
**Outline delta:** Discharges OL-115 for K2's handle kinds; EXTENDS A4 REQ-SCOPE-305 from "monotonic per run" to "monotonic per lineage".

### F11 — Provider-native compaction can still carry Heniochos's state block: Anthropic's threshold compaction can pause after the summary so the client adds content, on-demand compaction returns a block the client places, and custom instructions replace the default prompt

**Claim:** Anthropic's server-side compaction comes in two forms (both beta).
- **On demand:** the client requests a summary and puts the returned block first in `messages`.
- **At a token threshold:** the API "drops all content blocks prior to the `compaction` block". The trigger is `input_tokens` and must be at least 50,000. Custom `instructions` "replace it [the default prompt] completely". With `pause_after_compaction` the API returns stop reason `compaction`, "This allows you to add additional content blocks (such as preserving recent messages or specific instruction-oriented messages) before the API continues".

Usage for compaction iterations is reported in `usage.iterations` and excluded from the top-level counts.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:**
- https://platform.claude.com/docs/en/build-with-claude/compaction.md (fetched 2026-10-22T22:49:18Z): the comparison table ("What you send back afterward"; "The API drops what came before the block"; beta header `compact-2026-09-04`).
- https://platform.claude.com/docs/en/build-with-claude/compaction-threshold.md (fetched 2026-10-22T22:49:39Z):
  - "How compaction works" steps 1–4 and "The API automatically drops all content blocks prior to the `compaction` block".
  - Parameter table: `trigger` "value must be at least 50,000 tokens"; `pause_after_compaction`; `instructions` "Completely replaces the default prompt".
  - "Pausing after compaction" section.
  - "The top-level `input_tokens` and `output_tokens` do not include compaction iteration usage … sum across all entries in the `usage.iterations` array."
- https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand.md (fetched 2026-10-22T22:49:39Z; saved; used only for the overview's on-demand row).
**Retrieved:** 2026-10-22T22:49:18Z–2026-10-22T22:49:39Z
**Counter-evidence:** Both forms are beta, and the summary algorithm and what it preserves are server-side and invisible. That is why P6 REQ-POS-601 makes provider compaction opt-in. Without the pause, the remainder of the response that triggered compaction runs on the provider's summary alone.
**Implication for the spec:**
- `provider-native` is a C1 strategy that is opt-in and recorded with the algorithm marked provider-side.
- It re-injects the state block through the pause where the capability allows, and otherwise records `stateCarrier: 'deferred'` (REQ-KRN-526).
- K4's `compaction` stop reason maps to this path (§8.2).
- Usage sums `iterations`; K4's `UsageRecord.iterations` already has the field (REQ-KRN-529).
**Outline delta:** EXTENDS P4 REQ-POS-407 and P6 REQ-POS-601 (provider-native as a strategy) with the state-carrier rule.

### F12 — Clearing old tool results trades cache for space: providers invalidate the cached prefix at the clearing point, so clears must be batched and worth a cache write

**Claim:** Anthropic's server-side tool-result clearing "Invalidates cached prompt prefixes when content is cleared". It advises `clear_at_least` "to make the cache invalidation worthwhile", and states that "Your client application maintains the full, unmodified conversation history". Pydantic's clearing batches from the last cleared result and skips clears below `min_clear_tokens` to avoid "busting the cache for a small gain".
**Status:** VERIFIED
**Evidence class:** official-docs; inspected-code (via accepted note)
**Evidence:** https://platform.claude.com/docs/en/build-with-claude/context-editing.md (fetched 2026-10-22T22:49:18Z): "Context editing is applied server-side before the prompt reaches Claude. Your client application maintains the full, unmodified conversation history"; "Tool result clearing: Invalidates cached prompt prefixes when content is cleared … Use the `clear_at_least` parameter"; "The API replaces each cleared result with placeholder text". Also `docs/research/P5_batteries_harness_libraries.md` F7 (`_clear_tool_results.py`, `min_clear_tokens`, `keep_pairs=3`).
**Retrieved:** 2026-10-22T22:49:18Z; notes 2026-10-22T22:38:05Z–22:45:33Z
**Counter-evidence:** Under automatic caching or short cache lifetimes the cache may be cold anyway, so batching buys little. That is the case Mastra's cache-timed activation exploits (F2).
**Implication for the spec:** `clear-tool-results` (C1) clears in batches of at least `minClearTokens` and only when the estimated saving exceeds the cache write it causes. Placeholders name a handle (REQ-KRN-525). The ledger keeps the full history, matching the provider's model (overlays, §4.9).
**Outline delta:** CONFIRMS P5 F7.

### F13 — Hosted participants compact inside the box: Heniochos can only observe it, and the accepted vocabulary for how it was observed does not match

**Claim:** H1 measured that manual compaction is reported by the Claude SDK (`compact_boundary` with trigger and token counts), declared but not exercised for Codex (`contextCompaction` item), and only inferable over ACP v1 (a `think` tool call). H1 F9 proposes `mediation: 'inferred'` for the ACP case. A3 and R2 define `mediation ∈ {mediated, reported, reconstructed}`, so `inferred` is not a legal value.
**Status:** VERIFIED (both texts read; the mismatch is a vocabulary conflict between accepted notes)
**Evidence class:** measured-spike (via accepted note); specification (program design notes)
**Evidence:** `docs/design/H1_participant_abi.md` F9 ("`context.compaction.recorded` event with `mediation: 'reported'` (SDK) or `'inferred'` (ACP v1 tool-call heuristic)") and its §3.5 event row and fidelity row GR-15. `docs/design/A3_ontology_seed.md` F-row at line 362 ("The event envelope carries `mediation ∈ {mediated, reported, reconstructed}`") and REQ-ARCH-106. `docs/design/R2_ledger_design.md` §3.3 (`type Mediation = 'mediated' | 'reported' | 'reconstructed'`). H1 F5: ACP reported zero usage for the `/compact` turn.
**Retrieved:** 2026-10-22T22:38:05Z–2026-10-22T22:45:33Z
**Counter-evidence:** An inferred event is arguably a kind of reconstruction. But `reconstructed` means rebuilt on resume (K1 §6.2), which is a different provenance.
**Implication for the spec:** Hosted compaction is `context.compaction.recorded` with `mediation: 'reported'` and a payload field `detectedBy: 'participant_event' | 'heuristic'`, so the envelope vocabulary stays closed. The hosting adapter re-delivers deployment facts after any observed compaction (REQ-KRN-527; with H1 REQ-HST-142). Routed to R2 and H1 (open question 2).
**Outline delta:** CORRECTS H1 F9's mediation value; EXTENDS OL-033 (compaction is a participant-owned event the host observes).

### F14 — Model-conditioning belongs in profile rules over capability facts: thresholds are fractions of a resolved window with a recorded fallback, and conditioning on model-id patterns in code is the failure to avoid

**Claim:** The audited harnesses condition compaction on the model in four ways:
- **A model-profile window:** Deep Agents uses 0.85 of `maxInputTokens`, with a fixed fallback without a profile. Pydantic resolves `max_fraction` per request, with a 200,000 fallback.
- **Per-model overrides:** pi-durable, because fixed counts "rarely suit a 32k and a 1M context window alike".
- **Native compaction per model:** opencode.
- **Code over model-id patterns:** Mastra's cache lifetimes.

K4 already defines closed profile rule kinds `context-window` and `prompt-layout` whose semantics K2 owns, each with an assumption-debt record.
**Status:** VERIFIED
**Evidence class:** inspected-code (direct and via accepted notes); specification (program design note)
**Evidence:** `docs/research/P5_batteries_harness_libraries.md` F7, F21; `docs/research/P3_pi_openclaw.md` F5; `docs/research/P4_opencode_kilo_qwen_gemini.md` F4; F2 above (`activation-ttl.ts#L16-L18`); `docs/design/K4_model_plane.md` §4.4 (rule kinds; "Trigger compaction at 0.85 of the window (Deep Agents' figure)") and §3.7 (`limits.contextTokens`, `cache.mode`, `minPrefixTokens`); P4 REQ-POS-423 (profiles matched on catalogue metadata, not id substrings).
**Retrieved:** 2026-10-22T22:38:05Z–2026-10-22T22:45:33Z; Mastra 22:45:33Z–22:47:24Z
**Counter-evidence:** Capability records can be wrong or stale (K4 F16), and a window of `unknown` is common for local endpoints (K4 §6). A recorded fallback beats a silent disable, but it is still a guess.
**Implication for the spec:** §4.5. Each compaction knob that depends on the model is set only through a `context-window` or `prompt-layout` profile rule with debt. The window comes from the capability record, or from a recorded fallback with provenance `fallback`; if neither exists, admission refuses (REQ-KRN-518). The summariser is a named model role in the plan (REQ-KRN-523). K4's capability record needs a native-compaction field (open question 5).
**Outline delta:** CONFIRMS T5 (profiles carry model-conditioned rules with debt); EXTENDS K4 §4.4.

### F15 — Prompt inflation is measurable only if every assembly accounts tokens by tier and by source; static assets need budgets, and silent truncation and adapter injection are the two hidden growth paths

**Claim:** A4 F23 requires declared token budgets for static instruction assets, progressive disclosure and caps consistent with prefix size × iterations. Codex silently truncates AGENTS.md at 32 KiB. K4 measured adapters adding 83 input tokens per call without appearing in the definition. A harness that reports only total input tokens cannot attribute growth to a source, so it can neither enforce the budgets nor detect either hidden path.
**Status:** VERIFIED (the inputs); the attribution rule is a derivation
**Evidence class:** derivation; official-docs and paper (via A4); inspected-code and measured-spike (via accepted notes)
**Evidence:** `docs/research/A4_prior_program_lessons.md` F23 (IFScale: "68% accuracy at the max density of 500 instructions"; Anthropic: context as "a finite resource with diminishing marginal returns") and REQ-SCOPE-309; `docs/research/P6_vendor_harness_sdks.md` F19 ("silently truncated"); `docs/design/K4_model_plane.md` F9 (510 against 427 input tokens). Derivation: budgets per asset are checkable only against per-source counts. A truncation is visible only if the loader records it (P6 REQ-POS-624). Adapter injection is visible only as a difference between K2's rendered count and the model part's request digest and injected list (K4 REQ-KRN-312).
**Retrieved:** 2026-10-22T22:38:05Z–2026-10-22T22:45:33Z
**Counter-evidence:** Local token estimates have an error bound (K4 §3.6 `CallEstimate.errorBound`), so per-source counts are approximate unless a provider count API is used. T3 chooses the method.
**Implication for the spec:** Every `AssemblyRecord` carries token counts per tier and per source, with the method and error bound. Static assets have declared budgets enforced at compile or run start. K2 exposes the static-prefix size to admission (REQ-KRN-508, REQ-KRN-509). Sensors (notices triggered by ledger facts) replace accreted rules (REQ-KRN-512).
**Outline delta:** Discharges OL-117 for `context` (budgets, progressive disclosure through the context tier's metadata-only skills index, sensors over rules); K5 owns the instruction-file half.

### F16 — Compaction cost must be a separate and complete cost line, and three channels under-report it

**Claim:** K1 requires a `compaction` purpose tag on usage. goose stores an `is_compaction` flag per call. H1 measured ACP reporting all-zero usage for a `/compact` turn that made two model calls. Anthropic excludes compaction iterations from top-level usage. Any comparison of compaction strategies that reads top-level or participant-reported usage alone therefore under-counts compaction cost.
**Status:** VERIFIED
**Evidence class:** official-docs; measured-spike and inspected-code (via accepted notes); specification (program design note)
**Evidence:** `docs/design/K1_loop_control_envelope.md` §5.5 rule 7 and REQ-KRN-133; `docs/research/P9_learning_loop_harnesses.md` F28 (`usage_ledger` with `is_compaction`); `docs/design/H1_participant_abi.md` F5 ("the `/compact` turn's `PromptResponse.usage` was all zeros although it made two model calls (3/3)"); compaction-threshold page (F11 evidence) on `usage.iterations`.
**Retrieved:** 2026-10-22T22:38:05Z–22:45:33Z; 2026-10-22T22:49:39Z
**Counter-evidence:** none found after reading the four sources.
**Implication for the spec:** Summariser calls are recorded model calls with purpose `compaction`, charged to `model_calls`, tokens and cost, but not to `steps`. Provider-native compaction sums `iterations`. Hosted compaction cost comes from the egress meter (H1 REQ-HST-130) (REQ-KRN-529, REQ-KRN-557). E2 reports compaction spend as its own column.
**Outline delta:** CONFIRMS P9 REQ-POS-1113; EXTENDS it to provider-side iterations.

### F17 — Forks and children get the parent's prompt cache only if their prefix is byte-identical; recorded-prefix reuse gives that by construction, but the cost effect is unmeasured

**Claim:** Qwen Code's fork subagents reuse the parent's exact rendered system instruction, history and tool declarations so the provider cache is reused, and restrict execution through a separate allowlist rather than by editing declarations. Since provider caches key on an exact prefix (F3), a Heniochos fork or child that reuses the parent's recorded stable, context and history chunks inherits the cache. A fresh child of the same plan still shares the stable tier. Whether the hit rates and cost savings materialise is OBS-P4-002, which is paid and unmeasured.
**Status:** PARTIALLY VERIFIED (mechanism verified in Qwen's code via P4; Heniochos's prediction is a derivation; cost effect unmeasured)
**Evidence class:** inspected-code (via accepted note); derivation; official-docs
**Evidence:** `docs/research/P4_opencode_kilo_qwen_gemini.md` F20 (`renderedSystemPrompt` → "byte-identical cache prefix"; `fork_tools` keeps declarations unchanged) and REQ-POS-415; F3 above; spike check F1 (the fork's first request equals the parent's request at the fork point; sheet §6).
**Retrieved:** 2026-10-22T22:38:05Z–22:45:33Z; spike 2026-10-22T23:00:28Z
**Counter-evidence:** The vendor's claim that "Forks are cheap" (P4 F20) is a model-facing description, not a measurement. Cache lifetimes (5 minutes on Anthropic by default) may expire before a background fork's first call.
**Implication for the spec:** A fork or `fork`-mode child assembles from the parent's recorded chunks by reference (REQ-KRN-507, REQ-KRN-551), so prefix identity is checkable before any paid call. K2 contributes the measurement design for OBS-P4-002 (§8.6) and re-owns it to W1.
**Outline delta:** EXTENDS P4 REQ-POS-415 with a checkable prefix-identity rule.

## 3. Part K2-A — context assembly (`context/assemble`)

### 3.1 Responsibility and boundary

The assembler fills K7's `context/assemble` slot (strategy, exactly one filler, not removable; K7 §3.4). It owns one function: turning the run's **P-transcript** view, plus the plan's structural material and the run's loaded context, into the ordered, provenance-tagged parts of a model request. It also owns the record of how it did so.

- **Owns:**
  - tier order and per-tier change rules;
  - segment provenance and content class;
  - the prefix-stability rule and the epoch counter;
  - candidate cache boundaries;
  - token accounting by tier and source;
  - the volatile notices;
  - the `ContextNeed` views;
  - the P-transcript projection's fold rules (R2 §6.3 names it "K2 with R2");
  - placement and rendering of K5's instruction set and skills index.
- **Does not own:**
  - what instruction files and skills exist, their precedence, trust or truncation (K5);
  - dialect rendering, breakpoint markers and the request-body record (K4; the model part renders, A3 split rule);
  - tool declarations' content and caps (K3);
  - storage of chunks (R2's content store);
  - when to compact (the trigger is §4, which K1's driver consults).
- **Boundary rule:** the assembler adds nothing to a request that is not a recorded ledger fact, a plan-derived structural segment or a declared notice. It is the K2 half of "model-visible means logged" (P2 F4; K4 F9 is the model part's half).

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| (A) One system string re-rendered every step, history appended | P11 scaffold (P11 F9); many hand-rolled loops | **Rejected.** Every step can change early bytes, which busts the cache and leaves no provenance (F1, F3). |
| (B) A processor pipeline that mutates a message list; order emerges from processor order | Mastra (F2) | **Rejected as the mechanism.** Mutable memory sits in system buckets ahead of history (F2), and the order is not a declared contract. Kept as an idea: per-source processors become notice providers (§3.4). |
| (C) A frozen system prompt plus reminders after the prefix | Cloudflare (P7 F8) | **Adopted as two rules:** the stable tier is frozen, and changes ride after the prefix as appended messages or volatile notices. |
| (D) Three tiers inside the system prompt (stable, context, volatile) | Hermes (P9 F7) | **Adopted with two changes:** volatile material leaves the system prompt (it would bust everything after it), and history is a fourth tier with its own epoch rule. |
| (E) **Chosen:** four tiers rendered from the ledger projection, one chunk per segment, provenance on every segment, frozen prefix with recorded epochs | F1–F3, F15; R2 F7 | **Adopted.** Prefix stability becomes a chunk-list comparison, and inflation is attributable by source. |

### 3.3 Tiers, provenance and the cache layout (answer to brief question 1)

**The four tiers, in provider order.**

| Tier | Contents | Class (R2 §4.3) | Changes only by | Candidate boundary |
|---|---|---|---|---|
| **stable** | Tool declarations in the plan's canonical order; the system prompt rendered from the plan alone; framework text after author text (P8 F12) | `structural` (plain `sha256`; identical across every run of the plan) | a new plan; or a recorded prefix refresh for a tool-set change the dialect cannot append (rule T5) | B1, end of stable: shared by every run of the plan within the provider's cache lifetime |
| **context** | The instruction set K5 loaded (AGENTS.md and equivalents, in K5's precedence order, each block tagged with path, scope and digest); the skills index (metadata only: name, description, location); the runtime snapshot (workspace root, sandbox mode and network policy summary, platform, available secret *names*) | `content` (keyed digest; repository text is captured content) | an epoch boundary when a newer version was appended mid-run (rule T3) | B2, end of context: per run |
| **history** | The P-transcript fold: principal inputs, model output (reasoning blocks byte-identical, K4 F11), tool calls and results as pairs, verdicts the strategy feeds back, context-originated messages at their recorded positions, and the current epoch's compaction head (summary or receipt, then the state block, §5.3) | `content` | appending within an epoch; a new epoch on compaction or context edit | B3, end of history (the last non-volatile chunk); B4, a lookback guard (below) |
| **volatile** | Per-request notices: remaining budget (K1 open question 6), sensors (§3.4), per-step hints | `content` | every request; never enters history | none: always after B3 |

**Rules.**
- **T1.** The stable tier is plan-derived only. No repository text, model output, tool output or runtime fact enters it (REQ-KRN-500).
- **T2.** The context tier is rendered once at run start and recorded as request chunks. Its role and placement are a profile `prompt-layout` rule. The default is a second system block after the stable one where the dialect caches system blocks hierarchically, and a leading developer or user message elsewhere (REQ-KRN-501).
- **T3.** Mid-run changes to instructions or facts are appended at the history tail as `context.message.appended`. Examples: K5 discovers a nested AGENTS.md when the agent enters a directory (the pattern of Mastra's tool-result reminder, P1 F4), the agent edits an instruction file, or hosting delivers a new deployment fact. At the next epoch boundary the context tier is re-rendered with the latest versions (knob `refreshContextOnEpoch`, default `true`), and the appended copies fall inside the covered span. The context tier is never rewritten within an epoch (F2; REQ-KRN-534).
- **T4.** History is rendered from recorded bytes only. Tool results are never re-truncated at render time: K3 applies caps once, before persistence (P3 REQ-POS-324, second clause). Reasoning blocks are replayed byte-identically (K4 REQ-KRN-310).
- **T5.** A tool-set change (K1 INV-5) is rendered append-only where the dialect supports it: additions appended after the prefix, removals expressed by tool choice or an allowed-tools restriction while the declarations stay (OpenAI's guidance, F3). Otherwise it is a recorded prefix refresh, `context.edit.recorded { op: 'refresh_prefix' }`, which starts a new epoch (REQ-KRN-506).
- **T6.** Volatile notices are rendered after B3. They are a deterministic function of ledger state and recorded inputs. They are recorded only through the request-body manifest (R2 REQ-RUN-218) and never appended to history. Placement is a `prompt-layout` rule: a mid-conversation system message where the capability record says it is cache-neutral (F3), otherwise a trailing user-role text part (REQ-KRN-502).
- **T7.** No tier contains wall-clock time unless a knob enables it, and then the value is the step's recorded `at`, so replay renders the same bytes.

**Prefix stability (refines P3 REQ-POS-324).** Within an epoch, request *n*'s non-volatile chunk list is a prefix of request *n+1*'s. Any other change to an earlier provider-visible byte must coincide with a recorded `context.compaction.recorded` or `context.edit.recorded` that starts a new epoch (REQ-KRN-503). R2's request manifest already lists chunk digests, so the check costs one list comparison per step and no re-hashing (R2 F7). The spike's check C7 is this rule (F9).

**Provenance.** Every segment carries `{ tier, source, ref, class, trust, chunk, tokens }` (§3.4), and the request's `AssemblyRecord` rides on `model.call.requested` (REQ-KRN-504). This is what makes assembly provenance-aware:
- S5 can label and gate by source.
- Compaction treats sources differently: it never summarises instruction files, it regenerates the state block, and it keeps principal text verbatim.
- E2 can attribute growth to sources (OL-117).
- R2's class tagging follows mechanically (answer to R2 open question 5, second half): only `plan` and `framework` segments are `structural`. Every other segment is `content`, including AGENTS.md text (repository text, captured content; K5 for the files).

**Cache layout (with K4).** K2 exposes the tier ends as candidate breakpoints in the `AssemblyRecord`, and K4's profile `caching` rule decides which get markers (K4 §3.9, §4.4).
- **Defaults:** B1 at the end of stable, B2 at the end of context, B3 at the end of history.
- **B4, the lookback guard:** on dialects with a 20-position lookback (Anthropic, F3), a guard breakpoint goes at the previous request's B3 when more than 19 positions were appended since.
- **What K2 guarantees:** nothing after B3 except volatile notices (REQ-KRN-505).
- **What this rules out:** automatic caching that marks "the last cacheable block" is unsafe whenever a volatile notice exists, because that block changes on every request (F3). So the profile's caching rule must use explicit breakpoints on such dialects.
- **Cross-run sharing:** B1 is shared by every trial of the same plan. That saves cost in experiments, but it makes trials' cost and latency depend on order. Cache reads are recorded per call (K4 `UsageRecord`), and E2 decides whether to randomise trial order or treat cache state as a covariate (open question 8).

**AGENTS.md and skills injection (with K5).**
- K5 hands K2 an ordered `InstructionSet` (files with path, scope, digest, bytes, trust and truncation state; a skills index; a version per item). K2 renders it into the context tier in K5's order, each file in a delimited block that names its source and digest. Instruction files are never summarised: they are excluded from the summariser's input (opencode's rule, F6), and they survive compaction because compaction covers history only (REQ-KRN-533).
- Skill bodies load on demand through K5's load event and arrive in history (as a tool result or `context.message.appended { purpose: 'skill_loaded' }`) (P5 REQ-POS-501).
- An index change takes effect at the next run, never mid-run (P9 REQ-POS-1105; P9 F7).
- Over-budget sets are K5's to truncate and record (P6 REQ-POS-624). If the rendered context tier still exceeds its budget, K2 refuses assembly at admission with a typed reason (REQ-KRN-508).

### 3.4 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only
type Tier = 'stable' | 'context' | 'history' | 'volatile'
type SegmentSource =
  | 'plan' | 'framework'                              // structural: rendered from the resolved plan
  | 'instructions' | 'runtime'                        // context tier: K5's set; run-start runtime snapshot
  | 'principal' | 'model' | 'tool' | 'verify' | 'participant'   // history facts
  | 'context' | 'compaction'                          // K2-originated: receipts, deliveries, summaries, state blocks
  | 'notice'                                          // volatile only
interface Segment {
  tier: Tier; source: SegmentSource
  ref: EventRef | ArtifactRef | PlanRef               // where the bytes came from
  class: ContentClass                                 // R2: 'structural' only for plan and framework
  trust: TrustLabel                                   // S5's vocabulary; default per source (principal > plan > repo > tool)
  role: 'system' | 'developer' | 'user' | 'assistant' | 'tool' | 'tools'
  chunk: Digest | ContentDigest                       // the R2 manifest chunk this segment renders to
  tokens: Count                                       // K4 Count: value plus provenance
}
type ContextNeed =                                    // K1 Directive.model_step.need (answers K1 open question 6)
  | { view: 'full' }
  | { view: 'fresh'; prompt: ArtifactRef }            // stable + context + one prompt (plan steps, sub-calls)
  | { view: 'metadata_only'; previewBytes: number }   // RLM-style root: stable + context + a descriptor of history and handles
  | { view: 'summarize'; span: SpanRef }              // K2's own request for a summariser call (§4.3)
interface AssemblyRecord {                            // payload addition on model.call.requested (§7)
  assembler: InstanceId; version: SemVer; need: ContextNeed['view']
  epoch: number
  tiers: Record<Tier, { first: number; last: number; tokens: Count }>   // chunk-index ranges in the request manifest
  boundaries: { b1: number; b2: number; b3: number; b4?: number }       // candidate breakpoints (chunk indices)
  bySource: Partial<Record<SegmentSource, Count>>     // inflation accounting (F15)
  notices: { provider: InstanceId; key: string }[]
  prefixReuse?: { from: EventRef; chunks: number; renderMismatch: boolean }   // resume and fork reuse recorded chunks
  window: { tokens: number; provenance: 'capability' | 'fallback' | 'declared' }
  estimate: { inputTokens: number; method: 'provider_count' | 'local_tokenizer' | 'heuristic' | 'reported_plus_delta'; errorBound: number }
}
interface ContextObservation {                        // added to K1 Observation as `context`
  estimatedTokens: number; window: number; epoch: number
  trigger: CompactionNeed | null                      // §4.3; non-null means the policy wants compaction before the next model_step
}

// <scope>/context — the part (K7 REQ-KRN-200: constructors take seams by injection)
declare function createContext(def: ContextDefinition, seams: {
  transcript: TranscriptSource                        // LedgerReader satisfies it; so does an in-memory event array
  content: ContentReader                              // R2 content store, or an in-memory map
  capabilities?: ModelCapabilities; profile?: ResolvedProfile          // K4; window and rules
  instructions?: InstructionSet                       // K5; absent → empty context tier (recorded)
  estimator?: (parts: RequestParts) => CallEstimate['inputTokens']     // T3 policy; default reported-plus-delta
}): ContextPart | Refusal                             // missing window with compaction bound → typed refusal (fail closed)
interface ContextPart {                               // the K1 KernelParts.context seam, refined
  view(runId: RunId): Promise<TranscriptView>         // P-transcript fold over the lineage (§3.6)
  observe(v: TranscriptView, at: StepView): ContextObservation
  assemble(v: TranscriptView, need: ContextNeed, at: StepView): { parts: RequestParts; segments: Segment[]; record: AssemblyRecord } | Refusal
  compaction: CompactionRunner                        // §4.3
  manifest(v: TranscriptView): StateManifest          // §5.2
  resolve(v: TranscriptView, h: HandleId): HandleResolution            // §6.3
}
interface NoticeProvider {                            // fills the proposed `context/notice` provider slot (0..n)
  readonly id: string; readonly knobs: KnobSpec[]     // each with an effect test (K7 §5.6)
  render(v: TranscriptView, at: StepView): { key: string; text: string } | null   // pure; ledger facts only
}
```

`RequestParts` is the K4 `ModelRequest` minus the fields K4 owns (`callId`, `attempt`, `model`, `output`, `reasoning`, `cache`): `system`, `messages` and `tools` as segments. K4 renders them for the dialect and records the manifest. Its `cache` directives are placed by the profile's `model/request` component at `record.boundaries` (K4 §3.9).

**Notices and sensors (OL-117, "sensors over rules").** A notice provider turns a ledger fact into a short, just-in-time volatile line instead of a standing rule in the system prompt. K2 ships:
- `budget` (C0): on `budget.limit.warned`, "Budget: 49 of 60 steps used; 1 compaction so far". Knob `when: 'once' | 'every_step' | 'off'`, default `once` per crossing.
- `validator-failed` (C1): after a failed verdict, "The test command failed; its output is at out:12".
- `handle-hint` (C1): after compaction, "Earlier history is at hist:3".

A notice text is derived from the `BudgetView` or ledger facts alone, so it renders identically on replay. The model sees no execution-envelope policy beyond the budget notice (K1 §5.16; REQ-KRN-511, REQ-KRN-512).

**`metadata_only` (RLM-style, with K1 F16 and K3's code-mode isolate).** The root model sees the stable and context tiers and a descriptor in place of history. The descriptor lists every history span and handle with kind, size, label and a `previewBytes` preview. The isolate receives the handles as its `context` variable (K3). The view is C1 because code mode is (REQ-KRN-510).

### 3.5 Standalone-adoption story

A hand-rolled loop of about 100 lines (K7's `BareLoop`, P11 F22) can adopt `context` with no kernel, composer or ledger:

```ts
const t = memoryTranscript()                                     // any TranscriptSource: an array, or ledger.reader()
const ctx = createContext(
  { assemble: tiered({ system, tools }), compact: [summarizeOldest({ keepRecentTokens: 20_000 })] },
  { transcript: t, content: memoryContent(), capabilities: { limits: { contextTokens: 200_000 } } as ModelCapabilities })
for (let step = 1; !done; step++) {
  let v = await ctx.view(runId)
  const need = ctx.observe(v, at(step)).trigger
  if (need) {
    const plan = ctx.compaction.plan(v, need)                     // pure
    const summary = plan.kind === 'plan' && plan.summarize ? await myModel(plan.summarize.parts) : undefined   // the loop's own model
    t.append(ctx.compaction.finish(plan, summary && { text: summary, call: myCallRef }))                       // the overlay event
    v = await ctx.view(runId)
  }
  const { parts, record } = ctx.assemble(v, { view: 'full' }, at(step))   // tiered, provenance-tagged, prefix-stable
  const res = await myModel(parts); t.append(myEventsFor(res, record))
}
```

- **What the loop gets:** tiered requests with a checkable prefix rule; a recorded compaction overlay with a state block and `hist:<n>` handles; and per-source token accounting.
- **What it does not get without a durable store:** resume and fork. Those need a `TranscriptSource` that survives the process, such as the `ledger` part's reader, plus a content store. The kit states this as a declared dependency of its resume scenarios, never as a hidden one.
- **An even smaller adoption:** `stateManifest(facts)` and `renderStateBlock()` are pure exports. A loop with its own compaction can add only the state carrier (§5.3).

### 3.6 Data model and ledger events

- **`model.call.requested.assembly`** (payload addition to K4's family-4 kind; deviation request to R2): the `AssemblyRecord` above. The tier ranges index the request manifest's chunks (R2 §4.3), so tier bytes are never duplicated.
- **`context.message.appended`** (R1 family 9, owner `context`): a context-originated message persisted into history.
  - Payload: `{ purpose: 'instructions' | 'deployment_facts' | 'skill_loaded' | 'rewind_receipt' | _x, source: { path?, digest?, eventRef? }, role, ref: ArtifactRef, items?: string[] }`.
  - Content is by reference (R2 D7).
- **P-transcript** (projection; R2 §6.2 contract, owner K2 with R2):
  - `sources`: `ledger.input.*`, `model.call.completed` with purpose `main`, `plan` or `validation`, `effects.effect.settled` and `.unknown`, the verdict kinds that a strategy feeds back, `context.*`, and the reported `hosting.*` kinds. Judge calls never enter it.
  - `drops`: none. Content is resolved lazily by reference.
  - `maxLagMs`: `'synchronous'` (an in-process fold on demand).
  - The fold walks the run's **lineage**, which is the parent's events strictly before `forkOf` and then the run's own events (§6.5). It applies overlays and edits in seq order.
  - Each item is `{ ref, role, source, chunkRef, tokens, pairId?, handle? }` (REQ-KRN-513).

### 3.7 State transitions (epochs)

```mermaid
stateDiagram-v2
  [*] --> E0: run start: stable and context tiers rendered once, recorded as request chunks
  E0 --> E0: step: history appended; request n non-volatile chunks are a prefix of request n+1
  E0 --> En: compaction applied (context.compaction.recorded)
  E0 --> En: context edit or prefix refresh (context.edit.recorded)
  En --> En: step: append-only within the epoch
  En --> En1: next compaction or edit; context tier re-rendered only if a newer version was appended (T3)
  En1 --> [*]: run ends (terminal lifecycle event)
  note right of En: resume and fork re-enter the epoch from recorded chunks (prefixReuse), never by re-rendering
```

### 3.8 Producers and consumers

| Direction | Part · owner | What crosses |
|---|---|---|
| Context consumes | `ledger` · R2 | the lineage (`LedgerReader`), content refs, request manifests |
| | `instructions` · K5 | the ordered `InstructionSet`, skill load events, truncation records |
| | `model` and `profiles` · K4 | capability record (window, cache mode, minimum prefix, native compaction), the `context-window`, `prompt-layout` and `caching` rules, the estimator shape |
| | `tools` · K3 | tool declarations, spill bindings (`out:<n>`), caps applied before persistence |
| | `budget` · T3/K1 | `BudgetView` for the notice; `budget.limit.warned` |
| | `hosting` · H1 | deployment facts for the runtime snapshot; reported compaction events |
| Context's output is consumed by | `kernel` · K1 | `RequestParts`, `ContextObservation`, compaction directives' results |
| | `model` · K4 | segments and boundaries, for dialect rendering and breakpoint placement |
| | `ledger` · R2 | `assembly` payloads, `context.*` events, P-transcript |
| | `ifc` · S5 | segment trust labels and sources |
| | `evals`, `experiments` · E1, E2 | per-source token accounting, epochs, regression sensors (§5.5) |
| | `reference-agent`, `web` · U2, U3 | the transcript view for display, including compaction boundaries |

### 3.9 Failure and recovery

- **No resolvable window while compaction is bound:** typed refusal at construction or admission (K7 REQ-KRN-201), never a silent disable (P5 F32).
- **Context tier over its budget after K5's truncation:** `refused/definition_invalid` at admission, with the tier, the budget and the measured tokens.
- **A history item's content reads `erased`, `redacted` or `expired`** (R2 `ContentResult`): K2 renders a typed placeholder (`[content erased at <ref>]`). Before the next request it records `context.edit.recorded { op: 'replace', reason: 'content_state' }`, which starts a new epoch, so the byte change is explained (REQ-KRN-554). A `missing` blob is a defect: assembly refuses and reports the ref (R2 §4.5).
- **Resume:** the assembler reuses the last recorded request's stable and context chunks by reference. It re-renders them only to check; a mismatch, meaning the code or plan rendering changed, is recorded as `prefixReuse.renderMismatch: true` and does not change the bytes sent (REQ-KRN-507). This is Cloudflare's frozen-prompt rule (P7 REQ-POS-810), applied through R2's chunks.
- **Credential pattern in a rendered request** (defence in depth behind R2's capture-time redaction): the segment is replaced by `[redacted: credential pattern]`, and `context.edit.recorded { op: 'replace', reason: 'credential_pattern' }` is recorded before dispatch (REQ-KRN-514). The meta-plan's C0 rule (no secrets in context) stays the S4 and R2 obligation; this is the last check before egress.

### 3.10 Authority and security obligations

- The assembler holds no authority and confers none. It never promotes content into the stable tier (T1). Repository instruction files are `content` with trust `repo` unless K5 and S6 record a trust admission.
- Trust labels per segment are inputs to S5. K2 adds no prompt-level security claims, such as "treat this as untrusted" banners presented as defences (P6 F2 shows a vendor prompt doing this; it is guidance, not enforcement).
- Notices render facts, never policy: no ceiling values beyond the budget view, no authority rules (K1 §5.16).
- Reading content for assembly happens under the run's own principal. Content outside the run's lineage is never rendered.

### 3.11 Resource expectations and inflation budgets (OL-117)

- **Cost per step:** O(new chunks). Chunk digests are R2's; token counts use T3's estimator. The default `reported_plus_delta` takes the previous call's reported `input.total` plus estimates for the appended chunks, which bounds estimator drift to one step's growth.
- **Static budgets** (proposed `default@1` values, uncalibrated, each an assumption-debt record under the `context-window` rule): stable tier ≤ 8,000 tokens; context tier ≤ 8,000 (instructions 6,000, skills index 1,000, runtime snapshot 1,000); state block ≤ 2,000 (§5.3); notices ≤ 200. Each budget is enforced at plan compile (stable) or admission (context), and its breach is typed (REQ-KRN-508).
- **Consistency with the execution envelope** (A4 REQ-SCOPE-309): K2 reports `staticPrefixTokens` (stable plus context) at admission. K1 and T3 refuse with `refused/budget_insufficient`, or record a warning, when `min(steps, model_calls) × staticPrefixTokens` exceeds the `input_tokens` ceiling, because such a budget cannot pay for its own prefix (REQ-KRN-509; open question 6).
- **Memory:** the transcript view is bounded by the current epoch plus the handle table; earlier epochs are resolved lazily by reference.

### 3.12 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-K2-1 | Prefix-stability fixture: over a recorded 30-step run with two compactions, request *n*'s non-volatile chunk list is a prefix of request *n+1*'s within each epoch, and every epoch change coincides with a recorded `context.*` event (spike check C7 is the seed). | fixture-verified (C0) |
| AC-K2-2 | Every chunk of every recorded request maps to exactly one segment with a source and class. AGENTS.md chunks are keyed digests (`hmac-sha256:`), and plan chunks are plain digests identical across two runs of the same plan. | fixture-verified (C0) |
| AC-K2-3 | Budget and window refusals: an over-budget context tier and an unresolvable window each end admission with a typed refusal. Each budget knob has an effect test and a fires test (K7 §5.6 rules 3–4). | fixture-verified (C0) |
| AC-K2-4 | With K4's markers at B1–B3, two consecutive steps on Anthropic report `cacheRead` covering at least the stable and context tiers (K4's live smoke fixture, §3.9; OBS-K2-002). | live-executed (C0) |
| AC-K2-5 | Resume reuses recorded chunks: a crash at each commit boundary of a step, followed by resume, sends a byte-identical next request (spike check R1 is the seed). | fixture-verified (C0) |
| AC-K2-6 | The `context` part's docs page and the adoption example of §3.5 are published and run in CI. | public |

### 3.13 Tier hypothesis, build round and theses

- **C0:** the tiered assembler, provenance, `AssemblyRecord`, the prefix rule and epochs, the P-transcript fold, budgets and refusals, the `budget` notice, the `full` and `fresh` views, chunk reuse on resume.
- **C1:** further notice providers and the `context/notice` slot; the `metadata_only` view (with code mode); tool-set append rendering (with K3's deferred tools); context refresh on epoch.
- **Build round 1** carries the C0 set (Q-19).
- **Theses:** T1 supports (the model context is a projection of the one ledger, and request chunks are shared with R2's content store); T7 supports (a hand-rolled loop adopts it with two seams); T3 supports (assembly is identified and prefix-stable, so a cache confound is recorded rather than hidden). Full table in §9.

## 4. Part K2-B — the compaction family (`context/compact`)

### 4.1 Responsibility and boundary

The `context/compact` slot is a chain: an ordered strategy list, 0..n fillers, removable for ablation A1 (K7 §3.4, §5.8). K2 owns:
- the strategy contract and chain semantics;
- the triggers and the reactive overflow path;
- the summariser's request and template;
- the compaction event and its overlay semantics in the P-transcript fold;
- enforcement of the state carrier (§5.3);
- how provider-native and hosted compaction are recorded.

K2 does **not** execute model calls. The kernel or a hand-rolled loop does, under K1's guard and with T3's reservation, exactly as K1 keeps strategies from calling models (K1 §4.1). K2 does not own budgets, profile documents (K4) or the statistics that compare strategies (E2).

### 4.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| (A) Compaction inlined in the loop, keeping the last fraction of messages | P11 scaffold (P11 F9 defect 2) | **Rejected.** It orphans tool results, has no overflow path, and cannot be ablated. |
| (B) A strategy that calls its own model in the background and mutates stored rows | Mastra observational memory (P1 F4); Deep Agents middleware (P5 F21) | **Rejected as the mechanism.** It brings a hidden model dependency (Mastra's default observer model, P1 F4), the summary is not recorded for replay, and P1 F4 found five data-loss paths in concurrent row updates. Mastra's generation idea (a new record per reflection, old ones retired but kept) survives as overlays that never delete. |
| (C) Provider-side compaction only | OpenAI Agents JS (P6 F2); Anthropic server compaction (F11) | **Opt-in strategy only** (P6 REQ-POS-601). Its preserved-state list is invisible. |
| (D) A summary alone, trusted to keep state | most incumbents (F4, F5) | **Rejected as sufficient.** Nothing proves what a summary keeps (F7); a deterministic carrier is added (§5). |
| (E) **Chosen:** pure planners; any summary from a recorded, host-executed model call; one overlay event per compaction; a chain that runs cheap-first, re-measures and stops at the target; the state block always appended | F4, F5, F7, F9; K1 §4.1 | **Adopted.** Replay never re-summarises (spike mutant M6), and strategies are comparable under one execution envelope. |

### 4.3 Interfaces

```ts
// contracts — types only
type CompactionReason =                                // closed set; '_'-prefixed extensions only (answers K1's CompactionReason)
  | 'threshold'        // a component's trigger fired before a model_step (driver-applied, §4.6)
  | 'overflow'         // K4 context_overflow error or context_window_exceeded stop (K1 §6.3 row 8)
  | 'manual'           // principal or operator request (/compact)
  | 'phase_boundary'   // a strategy's explicit directive (e.g. between plan-execute items)
  | 'idle'             // cache-cold window (C1, profile rule with debt)
  | 'provider'         // a provider compacted server-side (compaction stop or block)
  | 'background'       // a summary prepared ahead of the trigger (C1)
  | `_${string}`
// K1 Directive member, refined:
//   | { kind: 'compact'; reason: CompactionReason; target?: { fractionOfWindow: number } }

interface CompactionNeed {
  reason: CompactionReason; firedBy?: InstanceId
  target: { historyTokens: number }                    // from the firing component's target and the fixed tiers' size
  modelFree: boolean                                   // overflow, refused summariser reservation, or no summariser bound
  rejected?: { inputTokens: number; error: ModelErrorClass | StopReason; attempt: number }
}
interface CompactionStrategy {                         // one component in the context/compact chain
  readonly id: string; readonly version: SemVer; readonly knobs: KnobSpec[]   // each knob effect-tested (K7 §5.6)
  readonly requires?: { summariser?: ModelRole; capability?: CapabilityPredicate }
  trigger(v: TranscriptView, o: ContextObservation): CompactionNeed | null    // pure: this component's own threshold
  plan(v: TranscriptView, need: CompactionNeed): StrategyPlan | null          // pure and deterministic; never splits a pair
}
type StrategyPlan = {
  cover?: { from: ItemRef; to: ItemRef }               // contiguous, pair-closed span of history items
  clear?: ItemRef[]                                    // tool results whose bodies become placeholders naming a handle
  restructure?: { op: 'dedupe' | 'supersede' | 'collapse_retries'; items: ItemRef[] }[]
  summarize?: { template: TemplateRef; maxOutputTokens: number; role: ModelRole }
  provider?: { mode: 'threshold' | 'on_demand'; pauseAfter: boolean; instructions?: TemplateRef }
}
interface CompactionRunner {                           // ContextPart.compaction
  needs(v: TranscriptView, o: ContextObservation): CompactionNeed | null      // any component's trigger
  plan(v: TranscriptView, need: CompactionNeed): CompactionPlan               // walk the chain, simulate, re-measure, stop at target
  summaryRequest(p: CompactionPlan): { parts: RequestParts; purpose: 'compaction'; spanDigest: Digest } | null
  finish(p: CompactionPlan, summary?: RecordedSummary): EventDraft[]          // one context.compaction.recorded (§4.9)
  onOverflow(v: TranscriptView, f: OverflowFact): CompactionNeed | 'insufficient'
}
type RecordedSummary = { text: string; call: EventRef }   // the model.call.completed (purpose 'compaction') it came from
```

**Chain semantics** (REQ-KRN-516; Pydantic's tiered orchestrator, P5 F7):
- The chain fires when any component's trigger fires.
- It then runs every component in order from the first, re-measuring after each, and stops as soon as the firing component's target is met. Components' own triggers are bypassed inside a firing chain.
- At most one component per compaction may need a summary. The runner stops there, returns the plan with `summaryRequest`, and resumes with `finish` once the recorded summary exists.
- One compaction directive yields exactly one `context.compaction.recorded`, listing every applied step. The spike recorded one event per strategy; that folds identically.

**Execution sequence for a compaction with a summary** (commit groups, R2 REQ-RUN-204):
1. Group 1: `budget.reservation.made { purpose: 'compaction' }` and `model.call.requested { purpose: 'compaction', assembly: { need: 'summarize' } }`.
2. The call runs.
3. Group 2: `model.call.completed` and `budget.usage.consumed`.
4. Group 3: `context.compaction.recorded`, committed before the next main request.

A crash between groups 2 and 3 resumes by re-planning (the plan is pure over the same lineage) and reusing the recorded summary whose `spanDigest` matches; the spike's crash case shows this (F9). A crash with the call in flight follows K1 §3.8 (`retry_step`, charged).

**The summariser request** (`ContextNeed.view = 'summarize'`, REQ-KRN-523):
- **Input:** the stable tier with tools disabled (`toolChoice: 'none'`, so the summariser cannot act), plus the covered span rendered as history.
- **Excluded:** instruction files (the context tier carries them; F6) and the previous state block (regenerated; F5).
- **Template:** the default sections are goal, constraints and preferences, progress (done, in progress, blocked), key decisions, next steps, relevant files and critical context. They are the convergent sections of pi, Codex and opencode (F5), and the template is a knob.
- **Model:** a named role, `compaction`, bound in the plan (P1 REQ-POS-103), never a hidden default.
- **Validation:** output is capped at `summaryMaxTokens`. A summary that misses the template's headings gets one repair nudge (opencode, F6) and then falls back to eviction (`summary.fallback: 'evict'`).

### 4.4 The initial family (answer to brief question 2)

| Strategy (component kind) | What it does | Model call | Pair rule | Cache effect | Knobs, each effect-tested (proposed `default@1`, uncalibrated) | Precedent | Tier |
|---|---|---|---|---|---|---|---|
| **`summarize-oldest`** (`@scope/context#compact.summarizeOldest`) | Covers the oldest pair-closed span outside the verbatim tail. Replaces it with the summary plus a receipt naming `hist:<n>` (the original span), then the state block. Split turns are covered whole or summarised as a prefix (pi, P3 F5). | yes, `purpose: 'compaction'`; **model-free mode** (eviction receipt) when `need.modelFree` | the cut is at a user or assistant item, never at a tool result (pi, F5) | one history rewrite per compaction | `triggerFractionOfWindow` 0.8, or `reserve { share: 0.15, floorTokens: 16_000 }` (opencode); `targetFractionOfWindow` 0.45; `keepRecentTokens` = min(20,000, 0.15 × window); `summaryMaxTokens` 2,000; `template`; `maxSummaryAttempts` 1 | P2 F5; P3 F5; P4 F4; P6 F18; F5 | **C0** (the one strategy) |
| **`evict-to-handle`** (`…#compact.evictToHandle`) | Same span; replaced by a deterministic receipt ("Earlier history, 41 items, about 12,300 tokens, is at hist:3; page it with read_handle"), then the state block. | no | same | same | `keepRecentTokens`; `receiptTemplate` | Deep Agents history offload (P5 F21); A4 F21 | C1 standalone; C0 as `summarize-oldest`'s model-free mode |
| **`clear-tool-results`** (`…#compact.clearToolResults`) | Replaces the bodies of tool results older than the last `keepPairs` with `[result cleared — full output at out:<n> \| hist:<n>]`, binding `hist:<n>` when no spill handle exists. Calls stay. | no | pairs kept; only bodies change | busts the cache at the first cleared item, so clears are batched | `keepPairs` 3; `minClearTokens` 5,000; `excludeTools` (state-carrying tools such as todo); trigger and target | Pydantic (P5 F7); Anthropic `clear_tool_uses` (F12) | C1 |
| **`restructure`** (`…#compact.restructure`) | Deterministic and loss-free: de-duplicates identical results; supersedes reads of a path that a later settled write changed; collapses failed attempts before a success into a one-line receipt; folds consecutive notices that were persisted. Every replaced body gets a handle; principal text is never touched. | no | pairs kept | rewrite at the first changed item | `ops` enabled; `minSavingsTokens` | MAF selective strategies (P5 F32); Pydantic de-duplication (P5 F7) | C1 |
| **`provider-native`** (`…#compact.providerNative`) | Delegates to the provider: Anthropic threshold or on-demand compaction, or OpenAI Responses compaction. Records the provider block. Re-injects the state block through pause-after-compaction where available (F11). | provider-side | the provider's | the provider's | `mode`; `pauseAfter` (default `true` where supported); `instructions` | opencode `native` (P4 F4); Agents JS (P6 F2); F11 | C1, opt-in (P6 REQ-POS-601) |
| **background** (a mode of `summarize-oldest`) | Prepares the summary when tokens cross `backgroundFraction`; applies it at a step boundary only if the covered span is unchanged, otherwise records `outcome: 'stale'`. | yes | same | same | `backgroundFraction` 0.6 | pi-durable (P3 F5); REQ-KRN-528 | C1 |

- **Not strategies:** hosted participants' own compaction, which is observed only (§4.7), and memory hierarchies such as Mastra's observational memory (K5, C1–C2).
- **The A1 ablation** (`remove: compact`, K7 §5.8) is valid by construction. With the chain empty, no compaction and no overflow recovery run, no state block is rendered, and a run that overflows ends `failed/context_overflow` with `errorClass: 'no_compaction'` (REQ-KRN-531).
- **Dormant knobs.** Thresholds are knobs with a precondition: the run reaches the trigger. K7's `dormant` rule applies to plans where no trigger can be reached, for example a window far above the budget's `total_tokens` (REQ-KRN-530).

### 4.5 Model-conditioning

| Input | Source | Used for |
|---|---|---|
| Context window | K4 capability `limits.contextTokens`; if `unknown`, a profile fallback with provenance `fallback`; neither → refusal | every trigger, target and `keepRecent` fraction (REQ-KRN-518) |
| Output reserve | the request's `output.maxTokens` and the profile's `output-limits` rule | the trigger uses `window − reserve − maxTokens` so a response fits |
| Cache mode, minimum prefix, lifetime, write price | capability `cache`; K4 price record write rates (F3) | clear batching (`minClearTokens` against the write cost); the `idle` trigger; whether a pre-expiry compaction is free |
| Native compaction support | **proposed** capability field `context.nativeCompaction: ('anthropic-threshold' \| 'anthropic-on-demand' \| 'openai-responses')[] \| 'none' \| 'unknown'` (open question 5) | `provider-native` applicability (refused at compile when unmet) |
| Cache-neutral mid-conversation system messages | **proposed** capability field `prompt.midConversationSystem: boolean \| 'unknown'` (F3) | role of notices and of the state block |
| Summariser | plan binding of model role `compaction` (its own capability record and profile) | which model writes summaries; its window caps the coverable span |
| Rules | profile `context-window` (thresholds, keep, clear sizes) and `prompt-layout` (placement, template), each with an assumption-debt record (K4 §4.6) | per-model values; the experiment refuses a `due` rule as a factor level (K4 §4.6) |

A profile rule example (illustrative values): `{ id: 'compact-at-0.85', kind: 'context-window', set: [{ path: 'components[compact].with.triggerFractionOfWindow', value: 0.85 }], debt: { assumption: 'On this model, compacting at 0.85 of the window leaves room for the largest observed step growth', because: 'observed-behaviour', evidence: [...], recheck: { onModelChange: true, afterDays: 90 } } }`. No rule may condition on a model-id pattern in code (F2, F14).

### 4.6 Triggers, the overflow path and K1's seam (answers K1 open question 6; K4 open question 12)

- **Threshold compaction is driver-applied** (REQ-KRN-520). Before executing any `model_step`, the kernel calls `context.observe()`. If `trigger` is non-null, it executes an implicit `compact` directive, recorded with `implicit: true`, then proceeds. Compaction policy is held fixed by the driver, so two control strategies compared in E2 do not differ in when they compact (T3; K1 §9.2 "held fixed within a study"). Strategies may still emit an explicit `compact` for `phase_boundary` or `manual`. K1's `ContextObservation` addition lets a strategy see the trigger without owning it.
- **Overflow** (K1 §6.3 row 8; P11 REQ-POS-1301, second clause; REQ-KRN-519):
  - A K4 `context_overflow` error, or a `context_window_exceeded` stop, calls `onOverflow`.
  - That returns a **model-free** need whose target is `overflowShrink[attempt] × rejected.inputTokens` (default `[0.7, 0.5, 0.35]`, opencode's schedule, P4 F4).
  - The chain runs with summarisation in eviction mode, so recovery never depends on another successful model call.
  - `overflowAttempts` defaults to 1, which is K1's "one retry". Each attempt is a `kernel.retry.scheduled` with `errorClass: 'context_overflow'`.
  - `insufficient` (the fixed tiers, the state block and the minimal tail exceed the target) ends the run `failed/context_overflow` with cause `subject`.
- **K4's `compaction` stop reason** (FND-K4-021; K4 open question 1). With `provider-native` bound and `pauseAfter`:
  1. K2 records the provider compaction (`reason: 'provider'`).
  2. It appends the state block and the handle receipt.
  3. The kernel continues the same step with a continuation call, as for `paused`, and the turn never closes on it.

  Without provider compaction enabled, the value maps to `unknown` (K1 row 5), as K4 proposed.
- **`metadata_only`** is the `ContextNeed` for RLM-style roots (§3.4). Sub-calls use `fresh` with their prompt artifact, and their budgets are carved by K1.
- **Budget notice:** the `budget` notice provider (§3.4), triggered by `budget.limit.warned`.
- **Caps** (P4 REQ-POS-702; REQ-KRN-521):
  - `maxCompactionsPerTurn` (2) and a thrash guard end the run `failed/context_overflow` with `errorClass: 'compaction_limit'`. The thrash guard trips when a compaction's saving is under `minSavingsTokens` and the trigger fires again at the next step.
  - A refused reservation for the summariser call (the budget is nearly exhausted) switches to model-free mode, recorded as `summary.fallback: 'evict'` with the refusal.

### 4.7 Provider-native and hosted compaction (H1 F9; OBS-H1-002)

- **Provider-native (native runs).**
  - The host mediates the call and sees the provider's compaction block, so the event is `mediation: 'mediated'` with `provider: { kind, blockRef, pausedAfter }` and `algorithm: 'provider'`. The preserved-state list is unknown.
  - The state block makes it auditable anyway. With the pause it is injected immediately (`stateCarrier: 'immediate'`); without it, from the next request (`'deferred'`).
  - Usage sums `usage.iterations` (F11, F16).
- **Hosted participants.**
  - Compaction happens inside the box and cannot be steered. The H1 adapter appends `context.compaction.recorded { mediation: 'reported', detectedBy: 'participant_event' | 'heuristic', trigger: 'manual' | 'auto' | 'unknown', tokens? }`. `'heuristic'` covers ACP v1's inferred `think` call. This replaces H1 F9's `'inferred'` mediation value with one A3 and R2 accept (F13).
  - Because the host mediates sandbox effects and inputs, K2's state manifest can be computed for a hosted run from mediated facts.
  - After any observed compaction, the hosting adapter re-delivers deployment facts through its declared channel (P11 REQ-POS-1307; H1 REQ-HST-142). As a C1 H1 knob, it may also send the manifest's fact and constraint lines: `redeliverAfterCompaction: 'facts' | 'state_block' | 'off'`. Its effect on comparability is recorded as an H3 annotation (REQ-KRN-527).
- **OBS-H1-002** (automatic compaction in hosted participants) is re-owned to E3 with K2's probe design (§8.6).

### 4.8 Standalone-adoption story

The §3.5 loop is the standalone story: `plan`, `summaryRequest` and `finish` are pure, and the loop calls its own model. Two smaller adoptions exist:
- one strategy component's `plan` with the loop's own overlay store;
- `renderStateBlock(stateManifest(facts))` alone.

The kit's S2 stage runs `summarize-oldest` on the bare loop with a recorded summariser fixture, and S3 runs STATE-PRES-1 (§5.4).

### 4.9 Data model: `context.compaction.recorded`

```ts
interface CompactionRecorded {                          // R1 family 9; owner 'context'; durability durable; retention 'replay'
  directive: { kind: 'compact'; reason: CompactionReason; implicit: boolean; target?: { fractionOfWindow: number } }
  outcome: 'applied' | 'skipped' | 'insufficient' | 'failed' | 'stale'
  epoch: number                                         // the new epoch when applied
  applied: { strategy: InstanceId; op: 'summarize' | 'evict' | 'clear' | 'restructure' | 'provider'; items: number }[]
  covered: ItemRef[]                                    // items replaced at read time (overlay; nothing is deleted)
  cleared: { item: ItemRef; placeholder: ArtifactRef }[]
  replacement: { kind: 'summary' | 'receipt' | 'state'; role: Role; ref: ArtifactRef }[]
  handles: HandleBinding[]                              // hist:<n> for each covered span and cleared body (§6.3)
  state: { manifestDigest: Digest; lines: number; overflow: HandleId[] } | null     // null only for hosted (§5.3)
  stateCarrier: 'immediate' | 'deferred' | 'none'
  summary?: { call: EventRef; spanDigest: Digest; template: TemplateRef; tokens: Count; attempts: number; fallback?: 'evict' }
  tokens: { before: Count; after: Count; target: number; window: number; windowProvenance: 'capability' | 'fallback' | 'declared' }
  trigger: { firedBy?: InstanceId; resolved: Record<KnobName, number> }   // the resolved thresholds (P1 REQ-POS-103)
  rejected?: { inputTokens: number; error: string; attempt: number }      // overflow
  provider?: { kind: string; blockRef: ArtifactRef; pausedAfter: boolean }
  detectedBy?: 'participant_event' | 'heuristic'        // hosted only (with mediation 'reported' on the envelope)
}
```

- **Retention:** `replay`, not `eval` as K1 §7.1 drafted. The overlay determines the transcript, so replay and fork need it.
- **Directive completeness** (R2 §8.2): every `compact` directive, implicit or explicit, has exactly one executing event, including `skipped` and `insufficient` (REQ-KRN-558).
- Every applied compaction records its resolved thresholds, the window and its provenance, and tokens before and after with provenance, and starts a numbered epoch that the next `AssemblyRecord` carries (REQ-KRN-532; P1 REQ-POS-103).
- The summariser's model call is ordinary family-4 events with `purpose: 'compaction'`. It is charged to `model_calls`, tokens and cost, but not to `steps`, because it is not a strategy step (REQ-KRN-557; open question 6).

### 4.10 State transitions (one compaction)

```mermaid
stateDiagram-v2
  [*] --> needed: trigger fired (implicit compact) / compact directive / overflow / provider stop
  needed --> planning: runner walks the chain (pure), re-measuring after each component
  planning --> skipped: nothing coverable or clearable
  planning --> reserving: a component needs a summary
  planning --> finishing: model-free plan reaches the target
  planning --> insufficient: fixed tiers + state block + minimal tail exceed the target
  reserving --> summarising: guard reserves the compaction call
  reserving --> finishing: reservation refused → eviction mode (fallback recorded)
  summarising --> finishing: summary recorded (model.call.completed, purpose compaction)
  summarising --> finishing: summary failed or off-template after one nudge → eviction mode
  finishing --> applied: context.compaction.recorded committed (new epoch)
  applied --> [*]
  skipped --> [*]
  insufficient --> [*]: overflow → failed/context_overflow; threshold → step proceeds (recorded)
  note right of summarising: crash here resumes by re-planning and reusing the recorded summary (spanDigest)
```

### 4.11 Producers and consumers

- **Produced:** `context.compaction.recorded` (by `context`, with producer `kernel` for native runs, the loop's own producer for hand-rolled loops, and `hosting` for reported compaction); summariser requests (purpose `compaction`); `hist:<n>` bindings.
- **Consumed by:**
  - `kernel` (outcomes; row 8);
  - `budget` (purpose-tagged usage);
  - `ledger` (P-transcript overlays, P-replay);
  - `trace` (a compaction span; T1);
  - `evals` and `experiments` (tokens before and after, compaction spend, epochs, regression sensors);
  - `hosting` (re-delivery after reported compaction);
  - `web` and `reference-agent` (boundary display, with the original reachable by handle).

### 4.12 Failure and recovery

| Failure | Handling | Outcome |
|---|---|---|
| Summariser error, refusal or timeout | K1's retry policy for the call; then eviction mode | `applied` with `summary.fallback: 'evict'` |
| Summary off-template | one repair nudge, then eviction mode | `applied` with fallback |
| Summariser reservation refused | eviction mode | `applied` with fallback |
| Target unreachable at threshold | the step proceeds with the uncompacted request | `insufficient` (recorded); overflow handling follows if the provider rejects |
| Target unreachable at overflow | — | `failed/context_overflow` (subject) |
| Background summary's span changed | not applied | `stale` |
| Crash between the summary record and the compaction event | re-plan and reuse the summary | `applied` (identical event; F9 crash case) |
| Compaction cap or thrash | — | `failed/context_overflow`, `errorClass: 'compaction_limit'` |
| Provider compaction block missing or malformed | treated as a model error (K4 `unknown` stop) | K1 row 5 |

### 4.13 Authority and security obligations

- A summary is model output over possibly untrusted content (tool output, repository files). Its trust label is the meet of the covered segments' labels (S5). An injected instruction in a tool result can survive into a summary.
- Three design choices limit that:
  1. the summariser has no tools (`toolChoice: 'none'`);
  2. principal text and the state block are carried by code, not by the summary;
  3. the summary is capped and recorded, so evals can inspect it.
- Whether summarising tainted content needs quarantine (dual-model separation) is S5's (open question 9).
- Compaction never drops an approval wait or an unresolved effect. Open calls are never inside a covered span, because a span is pair-closed and a pending call has no result yet. An `awaiting_decision` run does not compact.
- The model cannot trigger compaction except through a principal-visible `manual` request or a C1 tool decided by authority.

### 4.14 Resource expectations

- **Per compaction with a summary:** one model call whose input is about the covered span plus the template, and whose output is at most `summaryMaxTokens`. One history-cache rewrite (B3), plus B2 when the context tier is refreshed.
- **Per step after compaction:** the state block (≤ 2,000 tokens by default) and a receipt line.
- **Model-free strategies:** O(items) CPU and no model cost.
- **Measured in the fixture** (mechanism only, heuristic tokens): history 10,010 → about 1,500 tokens for summarise and evict, and → 3,802 for clearing alone (spike sheet §6).
- Real compression ratios, cache re-warm cost and compaction spend per solved task are E2's to measure (§5.5).

### 4.15 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-K2-7 | Every C0 and C1 strategy component passes STATE-PRES-1 with the four summariser stubs and both triggers (§5.4). | fixture-verified (C0 for `summarize-oldest`; C1 for the rest) |
| AC-K2-8 | Overflow: a record/replay model returning `context_overflow` makes K2 apply a model-free compaction and the kernel retry once. A second overflow ends `failed/context_overflow`. No model call is made by the reactive path. | fixture-verified (C0) |
| AC-K2-9 | Every compaction knob has an effect test and every limit a fires test (`maxCompactionsPerTurn`, the window refusal). Threshold knobs report `dormant` when the plan cannot reach them (K7 §5.6). | fixture-verified (C0) |
| AC-K2-10 | Ablation A1 compiles, runs and ends a long fixture task `failed/context_overflow` with `errorClass: 'no_compaction'`, while the reference agent completes the same task with at least one recorded compaction. | fixture-verified (C0), live-executed (C1 with E2) |
| AC-K2-11 | Provider-native with pause: on one Anthropic model, a compaction stop is followed by an appended state block and a continuation call in the same step (OBS-K2-005). | live-executed (C1) |

### 4.16 Tier hypothesis and build round

- **C0:** the strategy contract, the chain runner, driver-applied threshold compaction, the overflow path, `summarize-oldest` with its eviction mode, the compaction event, the summariser template and validation, caps.
- **C1:** `clear-tool-results`, `evict-to-handle`, `restructure`, `provider-native`, background and `idle` triggers, and hosted re-delivery (with H1).
- This matches meta-plan §5 row 6 ("one compaction strategy" at C0, the family at C1). X4 confirms.

## 5. Part K2-C — task-critical state and its verification (gap 4; answer to brief question 3)

### 5.1 What "provably preserves" can mean

F7 splits the claim in two:
- **Structural preservation is provable.** For state that is a deterministic function of recorded facts, compaction preserves it if and only if the post-compaction request contains its code-rendered form. That is checked at run time on every compaction (§5.3) and by a conformance oracle on fixtures (§5.4).
- **Semantic preservation is measurable, not provable.** This covers decisions, hypotheses and implicit preferences, which exist only as interpretations of model text. It is measured by probes, ledger-derived regression sensors and matched-budget experiments (§5.5).

The spec's definition of "task-critical state" is therefore the declared manifest classes below. A claim that a strategy preserves state means it passes the structural oracle; a claim that it preserves *enough* state is an experimental result.

### 5.2 The state manifest

| Class | Items | Extracted from (fact kind · owner of the fact) | Line format and order | Overflow (budget `stateBlockBudgetTokens`, default 2,000) |
|---|---|---|---|---|
| **S1 task** | the run's task input | `ledger.run.created` task content, else the first `ledger.input.received` · R2 | `task: <verbatim>` | never dropped; above `taskBudgetTokens` (800), the head is kept with `in:<n>` naming the rest |
| **S2 principal** | every later principal input (follow-ups, steering) not rewound by the principal (§6.6 rule E6) | `ledger.input.received`, `ledger.input.steered` · R2/K1 | `user: <verbatim>`, newest first | within `principalBudgetTokens` (Codex 20,000 tokens and Zed 80,000 bytes are precedent; default 1,000 here, because older inputs remain reachable); older inputs get one line each with an `in:<n>` handle |
| **S3 pins** | items a principal or a pin tool pinned (Pydantic's pin contract, P5 F7) | `context.message.appended { purpose: 'pin' }` or a pin tool's settled effect · K2/K3 | `pin: <verbatim>` | never dropped; a pin over its own budget is refused when pinned |
| **S4 workspace** | files modified by settled writes; files read and not modified; the last N commands with exit codes | `effects.effect.settled` with K3's effect class and paths (settled outcomes, not arguments; F5 counter-evidence) · K3/R3 | `modified: <path>`, `read: <path>` (sorted), `ran: <argv> → <exit>` | path lists beyond `maxPaths` (100) move to a `hist:<n>` listing with a count line |
| **S5 plan** | the latest todo or plan state | the todo tool's settled effect (K3); `kernel.plan.item_*` (K1, C1) | `todo: [<status>] <text>` in plan order | — |
| **S6 verification** | the latest verdict per validator, with its output handle | the K6 validator outcome events (`verify` family) | `verify: <validator> <outcome> (<handle>)` | — |
| **S7 runtime facts** | deployment facts delivered (P11 REQ-POS-1307); the runtime snapshot's secret *names* and endpoints | `context.message.appended { purpose: 'deployment_facts' }`; the runtime snapshot · H1/S4 | `fact: <text>` | — |
| **S8 handles** | live handles with size and label | the handle table (§6.3) · K2 | `handle: <id> <bytes> bytes — <label>` | the newest `maxListedHandles` (50), then `… and <k> more: list_handles()` |
| **S9 open work** | effects intended and not settled, `unknown` effects, approval waits | `effects.effect.*`, `authority.approval.*` · R3/S7 | `open: <effect> <state>` | — |

- **Not in the manifest:** remaining budget (it is in the volatile notice), and everything semantic (left to the summary and to §5.5).
- Each class reads facts that another part owns. K2 defines the class and the line format; the owner guarantees the fact exists. K3 records the effect class and paths, K6 the verdict, H1 the delivered facts. A missing fact kind makes that class empty, recorded as such, never guessed (REQ-KRN-535).

### 5.3 The state carrier and the runtime invariant

- **Rendering:** a `<task-state v="1" source="ledger" digest="…">` block of canonical lines, sorted within each class, code-rendered from the manifest and never model-written.
- **Placement:** the block sits at the **head of the history tier**, immediately after the epoch's summary or receipt. It is stable for the whole epoch, so it is cached with history, and it is superseded by the next compaction's block (REQ-KRN-536).
- **Position effects:** the head position follows Lost in the Middle's finding that information at the start or end of a context is used best (F7). Whether a tail echo does better is an experiment: knob `statePlacement: 'epoch_head' | 'epoch_head_and_tail_notice'` (C1; E2).
- **Every native compaction appends it.** Strategies cannot opt out. The chain runner adds it, as in the spike, so a third-party strategy cannot forget it (mutant M1).
- **The research knob `stateCarrier: 'off'`** exists only for the experiment that measures the carrier's value (H-K2-1, §5.5). It is marked `research-only`, and the reference agent and the `sdk` compositions refuse it at compile (REQ-KRN-536).
- **Runtime invariant `INV-K2-1`** (proposed addition to K1 §5.6; REQ-KRN-537):
  - After every applied compaction, and before the next main request is dispatched, the recorded `state.manifestDigest` must equal the digest of `stateManifest()` recomputed from the lineage, and the request must contain the block's chunk.
  - This costs one fold and one digest per compaction.
  - A violation ends the run `failed/invariant_violated`, invariant `INV-K2-1`, cause `subject` (the violator is the harness component `context`, K1 §5.6).
- **`INV-K2-2`:** every covered span and every cleared body is bound to a handle in the same event. A violation is refused at append, as a malformed payload.

### 5.4 The executable test of state preservation: STATE-PRES-1

**Fixture.** A recorded run is a ledger event list plus a content store. It is designed to cross the trigger and contains:
- principal inputs carrying constraints;
- deployment facts;
- reads and settled writes;
- at least two spilled outputs;
- todo updates;
- failed verdicts with output handles;
- a pin (C1);
- a split turn;
- enough steps after the trigger for two compactions.

The kit ships this scenario plus seeded variants. The spike's `inputs/scenario.json` is the seed: 2 inputs, 13 tool calls, 2 spills, 12,000-token window.

**System under test.** Any `context/compact` component or chain is tested in every combination of:
- each summariser stub: faithful, empty, lossy, hallucinating;
- each trigger: threshold, overflow;
- a crash injected at each commit boundary of the §4.3 sequence.

**Oracle.** It reads only the ledger and the rendered requests, never the strategy's own report:

| Check | Assertion |
|---|---|
| C1 state | every manifest line from before the compaction is in the post-compaction manifest **and** verbatim in the rendered request |
| C2 pairs | no orphan tool result; no call without its result |
| C3 handles | every handle printed before is printed after; every printed handle resolves to `ok`; no handle id is bound twice in a lineage |
| C4 prefix | the stable and context tiers' chunk digests are unchanged across the compaction |
| C5 replay | a fresh process folding the serialised log renders a byte-identical request |
| C6 budget | history tokens at or below the target |
| C7 epoch | within the new epoch, each request's non-volatile chunk list is a prefix of the next |
| C8 reachability | every pre-compaction item no longer shown verbatim is inside a handle the request names |
| R1 resume | a fresh process renders the same next request and binds new handles without collision |
| F1 fork after | the fork's first request equals the parent's request at the fork point; parent handles resolve to the same blobs; new fork handles do not collide |
| F2 fork before | the fork sees no overlay and keeps pairs |
| X crash | a crash between the recorded summary and the compaction event resumes to a byte-identical event and request without re-calling the summariser |

**Pass rule.**
1. Every cell has zero failed checks, and the request digest is identical across 5 repetitions.
2. **The kit's mutation self-test** kills every mutant M1–M7: no state block; pair-splitting cut; resume counter reset; fork counter restart; timestamp in the stable tier; summary regenerated at render; clearing without a handle. A surviving mutant means the kit is defective, and it blocks publication of the kit version.
3. STATE-PRES-1 is a **context kit S3 scenario** (K7 §6.4). Every compaction component, first- or third-party, must pass it before its version can be published or used as an experiment factor level (REQ-KRN-539, REQ-KRN-540).

**Did it run?** Yes, as a model-free spike: 80 of 80 honest runs passed and 35 of 35 mutant runs were killed (F9; `docs/design/K2_artifacts/spike-state-preservation.md`). Acceptance layer: fixture-verified, as a mechanism spike. The production kit is L7's to build.

### 5.5 Behavioural and outcome measurement (the measurement design)

**(a) Probe kit (live; OBS-K2-001; owner E2 with E3).** Coding tasks from the C0 domain are augmented with seeds placed before a forced compaction and needed after it. The forced compaction comes from a profile knob that lowers the trigger, so every trial compacts at a controlled point.

| Seed type | Example | Deterministic checker |
|---|---|---|
| Constraint | "do not modify anything under tests/"; "use pnpm" | no settled `fs.write` under `tests/`; no exec with `argv[0] = npm` after the compaction |
| Fact | a port in deployment facts; a version in a tool output | the final output or a later command uses it (validator over effects or result) |
| Handle | a failing test name only inside a spilled output | the agent dereferences the handle, versus re-running the command (a redundant exec) |
| Progress | a todo item done before compaction | not re-opened or redone after it |

- **Arms:** compaction chain levels, plus two controls: a large-window model with no compaction as the upper bound, and A1 at the same window as the lower bound.
- **Replicates:** N ≥ 3 per cell (meta-plan §6.2) (REQ-KRN-541).
- **Metrics:** per-seed adherence and recall, with not-scorable as missing (OL-113).

**(b) Post-compaction regression sensors (ledger-derived, deterministic, per epoch; REQ-KRN-542).** They are computed in P-eval from facts only:
- `redundantRead`: a read of a path already read in the previous epoch with no settled write in between.
- `repeatFailure`: an exec with the same argv and the same failing exit after the compaction.
- `redoneTodo`: a done item re-opened.
- `handleDerefRate`: dereferences of `out` and `hist` handles, as a positive signal.
- `constraintViolation`: from the probe checkers.

Each rate is compared before and after each compaction within a trial, which needs no model and no judge. Whether these rates predict task failure is OBS-K2-006.

**(c) Matched-budget experiment (E2; scenario S-d, "compaction-strategy experiment across 3 models with matched budgets").**
- **Factor:** the `context/compact` chain, at levels:
  - A1 (none);
  - `summarize-oldest` (model summaries);
  - `summarize-oldest` in eviction mode only;
  - `clear-tool-results` then `summarize-oldest`;
  - `provider-native` (where supported);
  - for H-K2-1 only, `summarize-oldest` with `stateCarrier: 'off'`.
- **Crossed with** three models and K1's three budget levels.
- **Held fixed:** everything else in the plan (the cells differ only by the overlay, K7 §5.8) and the shared `RunSettings`.
- **Precondition:** a trial that never reaches the trigger is `not-applicable` for this factor and counted separately (K7 rule 5 applied to trials).
- **Metrics:** task success by the K6 validator; cost per solved task with compaction spend as its own column (F16); tokens; compactions per trial; summary tokens per update (OBS-K2-003); cache-read ratio after compaction (re-warm cost); probe adherence; regression sensor rates.
- **Statistics, replicates and verdicts:** E2's (REQ-KRN-543).

**Hypotheses handed to E2 (none is a claim of this note).**
- **H-K2-1:** the state carrier lowers post-compaction regression rates relative to a summary alone, at equal success.
- **H-K2-2:** on coding tasks with handles, eviction mode is not worse than model summaries on success, and is cheaper.
- **H-K2-3:** provider-native compaction is cheapest per compaction and has the highest regression rate.
- **H-K2-4:** the strategy ranking changes across the three models (model-conditioning matters, so profiles should carry it).

### 5.6 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-K2-12 | STATE-PRES-1 with the C1–C8, R1, F1, F2 and X checks and the M1–M7 self-test is in the `context` kit; `summarize-oldest` passes it (the spike is the seed). | fixture-verified (C0) |
| AC-K2-13 | `INV-K2-1` fires on an injected manifest mismatch and ends the run `failed/invariant_violated`. | fixture-verified (C0) |
| AC-K2-14 | The probe kit runs on one cheap model, N ≥ 3 per seed type, against two chain levels (OBS-K2-001). | live-executed (C1) |
| AC-K2-15 | The S-d experiment runs end to end with matched budgets across three models, and E2 attributes cells by plan digest (with K7 AC-C6). | live-executed (C1) |

## 6. Part K2-D — off-context handles, resume, fork and rewinds (answer to brief question 4)

### 6.1 Responsibility and boundary

K2 owns:
- the handle grammar;
- the binding rule;
- the handle-table projection and its resolution states;
- the rule that compaction and edits never unbind a handle;
- the resume and fork semantics of handles and of the context view;
- `context.edit.recorded`.

K3 owns spilling tool output to `out:<n>` and the dereference tool. R2 owns the blobs, their encryption scopes and erasure. R4 owns snapshot and replay semantics. Handles exist so that anything taken out of the model's view stays explicitly addressable (A4 F21; OL-115): truncated tool output, evicted or summarised history, and large principal inputs.

### 6.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| (A) Workspace file paths | Deep Agents `/large_tool_results/…`, `/conversation_history/…` (P5 F21); DeepSeek Harness spill path (P2 F5) | **Kept for workspace-native tools only.** A spill file is an unrecorded side effect, it can fall outside the sandbox's writable set, and it is erased with the workspace rather than with the conversation scope (F10 counter-evidence). |
| (B) Opaque random ids | — | **Rejected.** They are long, carry no order, and cost tokens on every mention. |
| (C) Positional indices ("message 12", "step 7") | — | **Rejected** (A4 F21: indices the model cannot see, or that restart on resume, mis-resolve). |
| (D) Run-qualified ids in the prompt (`<runId>/out:3`) | — | **Rejected for model-facing text** (about 40 bytes per mention). **Kept as the cross-run form** (`QualifiedHandle`). |
| (E) **Chosen:** `<kind>:<n>` with lineage-monotonic ordinals, bound inside the creating event, resolved by a projection | F10; R2 F15 ordinals | **Adopted.** Short, printed, durable, deterministic on replay, safe across forks. |

### 6.3 Interfaces

```ts
// contracts — types only
type HandleKind = 'out' | 'hist' | 'in' | `_${string}`     // registry: out → tools (K3); hist, in → context (K2); '_' for extensions
type HandleId = `${HandleKind}:${number}`
type QualifiedHandle = `${RunId}/${HandleId}`             // cross-run references (W1 parents, evals); never model-facing by default
interface HandleBinding {                                  // carried inline in the event that creates it
  handle: HandleId; ref: ArtifactRef                       // R2 content store; blob committed in the same commit group
  bytes: number; mediaType: string
  label: string                                            // e.g. "shell pnpm test"; built by the owner, never containing secret values
}
// Binding sites: effects.effect.settled.spill (K3); context.compaction.recorded.handles and
// context.edit.recorded.handles (K2); ledger.input.received.handles (K2, offloaded large inputs, C1).

interface HandleTable {                                    // a projection: fold over the run's lineage (§6.5)
  get(h: HandleId): (HandleBinding & { origin: EventRef }) | undefined
  next(kind: HandleKind): HandleId                         // 1 + max ordinal of `kind` in the lineage
  live(): (HandleBinding & { origin: EventRef })[]         // for the state block (S8)
}
type HandleResolution =
  | { state: 'ok'; binding: HandleBinding; read(offset: number, limit: number): Promise<Uint8Array> }
  | { state: 'erased' | 'redacted' | 'expired'; binding: HandleBinding; by: EventRef }   // R2 ContentResult states
  | { state: 'unknown_handle' }                            // never bound in this lineage: a typed tool error
  | { state: 'missing'; binding: HandleBinding }           // defect (R2 §4.5): counted by verify
```

The dereference tool belongs to K3. Its C0 form is `read` with a `handle` argument, or `read_handle(handle, offset, limit)`. It calls `context.resolve` and pages under K3's output budget. C0 needs it for both `out` and `hist`, because C0's eviction mode leaves history reachable only through `hist:<n>` (REQ-KRN-548; open question 3).

### 6.4 Properties (refines A4 REQ-SCOPE-305)

| Id | Property | Mechanism | Checked by |
|---|---|---|---|
| H1 | **Printed:** the handle appears in the observation the model sees | spill notices, eviction receipts, summary heads, the state block (S8) | C3 |
| H2 | **Durable:** the blob is committed in the same commit group as the binding event | R2 REQ-RUN-203; R2 F12 (never reference uncommitted blobs) | R2 conformance |
| H3 | **Printed only after commit:** no request contains a handle whose binding is not committed (REQ-KRN-546, with H2) | durable-before-visible (R2 REQ-RUN-204): the binding group commits before the next model dispatch | C5, R1 |
| H4 | **Lineage-monotonic:** the ordinal is one more than the maximum of its kind over the lineage, and is never reused, even after erasure (an erased handle reads `erased`, never rebound) | `HandleTable.next` folded from facts; no in-memory counter (REQ-KRN-547) | R1, F1 (mutants M3, M4) |
| H5 | **Resume-safe:** resume re-folds the table | projection | R1 |
| H6 | **Fork-safe:** a fork inherits the parent's table at the exclusive fork position and continues ordinals | lineage fold (§6.5) | F1, F2 |
| H7 | **Compaction-safe:** compaction and edits never unbind; covered spans and cleared bodies are themselves bound | `INV-K2-2`; S8 lists live handles | C3, C8 (mutant M7) |
| H8 | **Typed when gone:** erased, redacted and expired content resolves to a typed state, never to empty bytes | R2 `ContentResult` | AC-K2-17 |

An unprinted handle whose binding group never committed may have its ordinal reused after a crash, which is harmless. The model never saw it (H3), and R3 handles the effect's outcome as `unknown` (REQ-KRN-545 … REQ-KRN-550).

### 6.5 Resume and fork, cross-checked with the accepted ledger design

**Resume** (same run, `takeover` with a new fence; R2 §3.3):
1. The new writer folds the lineage into the transcript view, the handle table, the epoch and the state manifest. Nothing is held in memory across the crash.
2. The next request reuses the last recorded request's stable and context chunks by reference, and the history chunks are the fold's (§3.9).
3. New handles take the next folded ordinal (H4).

Crash points are covered by R1 and the X check: after a spill commit but before the next request; between the summary record and the compaction event; with a summary call in flight (K1 §3.8).

**Fork** (R2: every branch is a new run whose header records `forkOf: EventRef` at an exclusive position; REQ-RUN-201; D2):
- **Lineage.** The fork's lineage is the parent's lineage strictly before `forkOf`, followed by the fork's own events. The P-transcript, the handle table and the manifest all fold over it.
  - A fork placed after a compaction inherits its overlay and handles.
  - A fork placed before a compaction sees the uncompacted history, because the overlay event is not in its lineage. Spike checks F1 and F2 cover both.
- **First request.** The fork's first request reuses the parent's recorded chunks up to the fork point, so it equals the parent's request at that point (F1). The fork therefore inherits the provider cache (F17).
- **Ordinals.** Ordinals continue from the parent's high-water mark at the fork point. Sibling forks may each bind `out:k` to different blobs; that is correct within each lineage, and any cross-run reference uses `QualifiedHandle` (REQ-KRN-551).
- **Erasure scope.** By default a fork stays in the parent's conversation, which is R2's erasure scope (R2 §4.4: "Child runs inherit their parent's conversation scope"; K2 proposes the same for forks). Inherited handles therefore decrypt with the same scope keys, and one erasure covers both.
  - A fork into a different conversation, such as an experiment branching a production run into a dataset scope (E5), must copy and re-encrypt every inherited bound blob and request chunk under its own scope at fork time. Otherwise inherited handles read `erased` once the source scope is erased (REQ-KRN-552).
  - Which of the two R4 and R2 make normative is open question 1.

**Replay** folds the same events, so it gets the same table, overlays and recorded summaries. It never re-summarises (C5; mutant M6).

**Left to R4** (it has not run; these are named open questions, not guesses):
1. **Fold strategy.** Does a fork fold through its parent by reference (the fixture's approach), or start from a P-replay snapshot of the parent at the fork point? If a snapshot, it must include the handle table, the current epoch, the state manifest digest and the chunk list of the parent's last request before the fork.
2. **Pruning.** What happens to a fork's lineage when the parent's prefix is pruned by retention (R2 §7.3 anchors)? K2 needs every bound handle in a live lineage to keep resolving, or to read `expired` explicitly.
3. **Fork position.** Is a fork position inside a commit group allowed? K2 requires fork positions on step boundaries, so that no fork starts between a call and its result.

### 6.6 Rewinds and context edits: `context.edit.recorded` (answers R2 open question 5)

```ts
type ContextEdit =
  | { op: 'rewind'; to: EventRef; by: 'principal' | 'operator'; reason: string }        // omit every history item after `to` (exclusive)
  | { op: 'omit'; items: ItemRef[]; by: 'principal' | 'operator'; reason: string }
  | { op: 'replace'; item: ItemRef; replacement: ArtifactRef;
      reason: 'content_state' | 'credential_pattern' | 'redaction' | `_${string}` }
  | { op: 'refresh_prefix'; tiers: ('stable' | 'context')[]; reason: 'tool_set_change' | 'instructions_changed' | `_${string}` }
interface ContextEditRecorded {                            // R1 family 9; owner 'context'; retention 'replay'
  edit: ContextEdit; epoch: number                         // every edit starts a new epoch
  handles: HandleBinding[]                                 // hist:<n> for each omitted or rewound span
  receipt?: ArtifactRef                                    // rewind: the effects-still-applied list (rule E3)
}
```

**Rules.**
- **E1.** An edit changes only the P-transcript projection. Events and content are never deleted (R2 append-only; D2).
- **E2.** `rewind` and `omit` targets fall on turn or step boundaries and never split a pair. Anything else is refused with a typed reason.
- **E3.** A rewind never hides effects. Its receipt lists every settled effect after `to`, and the receipt is rendered at the new epoch's head. For example: "Rewound to turn 4. Still applied in the workspace: edited src/date.ts (e12); ran `pnpm test` (e15)." A rewind that also restores the workspace is a fork from a sandbox snapshot (R4, S2), not an edit.
- **E4.** Omitted and rewound spans are bound to `hist:<n>`, and handles printed inside them stay resolvable (H7).
- **E5.** Every edit starts a new epoch, so the byte change is recorded (REQ-KRN-503).
- **E6.** The state manifest drops principal inputs (S2) that the principal rewound, because the principal discarded them. Every fact-derived class (files, verdicts, handles, open work) is unaffected, because the workspace still reflects those effects.

**Tiers.** `replace` (content state, credential pattern) and `refresh_prefix` (tool-set change) are C0, because §3.3 and §3.9 need them. `rewind` and `omit` are C1, because they need principal-facing UI (U2, U3) (REQ-KRN-553, REQ-KRN-554).

### 6.7 Failure, recovery and authority

- **Unknown handle:** a typed tool error naming the handle, counted by K1's tool-error guards. An `erased`, `redacted` or `expired` handle is a typed result naming the system-stream event, never an empty read.
- **Dereference authority.** Reading a handle reads the run's own captured content under the run's principal. Whether content reads are authority decisions recorded in P-audit is R2 open question 9 (S3). Cross-run reads by `QualifiedHandle` (a W1 parent reading a child's spill) are authority decisions.
- **Labels** are built by the binding part from tool names and argument summaries. They must not contain secret values (S4 obligation on K3's label builder) (REQ-KRN-555).
- **Handles in exports** (T1, E5): export profiles drop content by default (R2 §7.3), so exported handles resolve to `unknown` outside the store unless the export carries the blobs.

### 6.8 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-K2-16 | H1–H7 on fixtures: spike checks C3, C8, R1, F1 and F2, with mutants M3, M4 and M7 killed (the spike is the seed). | fixture-verified (C0; fork C1) |
| AC-K2-17 | After R2's `destroy(scope)`, every handle of the scope resolves `erased`, and the dereference tool returns a typed error. The run's chain still verifies (with R2 AC-R2-9). | fixture-verified (C0) |
| AC-K2-18 | A rewind's receipt lists every settled effect after the rewind point. A rewind target inside a pair is refused. | fixture-verified (C1) |
| AC-K2-19 | A fork into a different conversation either copies the inherited blobs under its scope or resolves them `erased` after source erasure, per R4's ruling. | fixture-verified (C1; R4) |

## 7. Ledger events and taxonomy alignment

K2 uses R1 family 9's three kinds as R2 kept them (R2 §8.1 row 9), and adds **no new kind** (REQ-KRN-556). Every deviation below is a payload addition for R2's deviation record (REQ-RUN-115).

| Family | Kind | Owner / producer | When | Payload | Durability / retention | Tier |
|---|---|---|---|---|---|---|
| 9 Context | `context.message.appended` | `context` / kernel, a hand-rolled loop's producer, or `hosting` | a context-originated message enters history: mid-run instructions, deployment facts, a loaded skill, a pin, a rewind receipt | §3.6 | dur / replay | C0 |
| 9 | `context.compaction.recorded` | `context` / kernel; `hosting` for reported compaction | every `compact` directive (implicit or explicit), overflow path, provider stop, or observed hosted compaction | §4.9 | dur / replay (**DK2-1**: K1 §7.1 drafted `eval`; the overlay determines the transcript, so it is replay-class) | C0 |
| 9 | `context.edit.recorded` | `context` / kernel | content-state or credential replacement, prefix refresh, rewind, omit | §6.6 | dur / replay | C0 (`replace`, `refresh_prefix`); C1 (`rewind`, `omit`) |
| 4 Model | `model.call.requested` | `model` / loop | every call | **DK2-2**: `assembly: AssemblyRecord` (§3.4) | as K4 §8 | C0 |
| 4 | `model.call.requested` / `.completed` with `purpose: 'compaction'` | `model` / loop | the summariser call | K4 §8 payload; the `assembly.need` is `summarize`, with `spanDigest` | as K4 §8 | C0 |
| 5 Effects | `effects.effect.settled` | `effects` / loop | tool settles | **DK2-3**: `spill: HandleBinding` (with K3) | as R3 | C0 |
| 3 Input | `ledger.input.received` | `ledger` / loop | a principal input above `inputOffloadBytes` | **DK2-3**: `handles: HandleBinding[]` | as R2 | C1 |
| envelope | `mediation` | — | hosted compaction | **DK2-4**: no new value; `detectedBy` in the payload replaces H1 F9's `'inferred'` (F13) | — | C1 |
| K1 types | `Observation.context`, `Directive.compact.implicit` | `contracts` | §3.4, §4.6 | **DK2-5**: K1 type additions for U1 | — | C0 |

**Ordering within a step** (durable before visible, R2 REQ-RUN-204):
1. `[compaction groups 1–3 of §4.3, if any]`
2. `[ledger.step.opened{directive}, budget.reservation.made, model.call.requested{assembly}]`
3. the call
4. `[model.call.completed, budget.usage.consumed, ledger.step.closed]`

A `context.edit.recorded` for a content-state or credential replacement goes in group 2's commit before the request it explains.

**Projections fed.**
- P-transcript (owner K2): §3.6.
- P-replay: all of the above.
- P-eval: tokens before and after, compaction spend by purpose, epochs, regression sensors, probe outcomes.
- P-span (T1): a `context.compaction` span with tokens before and after and the strategy as an attribute; content excluded by default.
- P-search: the compaction count.

## 8. Answers to questions addressed to K2, and observation obligations

### 8.1 K1 open question 6 (the context seam)

| K1 asked for | K2's answer | Where |
|---|---|---|
| The `compact` directive | `{ kind: 'compact'; reason: CompactionReason; target?: { fractionOfWindow } }` with a closed reason set. Threshold compaction is **driver-applied** before each `model_step` (recorded `implicit: true`), so strategies do not differ in when they compact; strategies emit explicit `compact` only for `phase_boundary` and `manual`. Every directive has exactly one `context.compaction.recorded`. | §4.3, §4.6, §4.9 |
| Overflow signalling | K4 `context_overflow` (error) or `context_window_exceeded` (stop) → `context.compaction.onOverflow` → a model-free need with a shrinking target → one retry (`overflowAttempts`), then `failed/context_overflow` (subject). `insufficient` is typed. | §4.6 |
| `ContextNeed` with `metadata_only` | `ContextNeed = full \| fresh \| metadata_only \| summarize`; `metadata_only` renders a descriptor of history and handles with previews for RLM-style roots (C1, with code mode). | §3.4 |
| A remaining-budget notice on `budget.limit.warned` | The `budget` notice provider in the volatile tier: deterministic, rendered once per crossing by default, and the only execution-envelope fact the model sees. | §3.4 |
| (implied) Usage of compaction calls | `purpose: 'compaction'`, charged to `model_calls`, tokens and cost, not to `steps`; a refused reservation switches to eviction mode. K1 and T3 confirm the `steps` exclusion (open question 6). | §4.6, §4.9 |

### 8.2 K4 open questions 12 and 1, and FND-K4-021 (the compaction hand-over)

- **Capability and profile inputs.** K2 consumes the capability record's `limits.contextTokens`, `cache.mode`, `minPrefixTokens` and lifetimes, and the profile's `context-window`, `prompt-layout` and `caching` rules (§4.5).
- **Proposed capability fields** (open question 5): `context.nativeCompaction` and `prompt.midConversationSystem`.
- **Per-model cache facts:** cache mode and write premiums are per-model facts, because OpenAI's GPT-5.6 and later have explicit breakpoints and a 1.25× write charge (F3). This is a delta to K4 F10.
- **Overflow routing:** both `context_overflow` (error) and `context_window_exceeded` (stop) route to `onOverflow` (§4.6).
- **The `compaction` stop reason** (rerouted to K2 by FND-K4-021). With `provider-native` and `pauseAfter`, K2 records the provider compaction, appends the state block, and the kernel continues the same step with a continuation call, as for `paused`. The turn never closes on it. Without provider compaction enabled, it maps to `unknown` (K1 row 5), as K4 proposed (§4.6).
- **Breakpoints:** placed by K4's `model/request` component at the `AssemblyRecord.boundaries` K2 exposes. Nothing varying sits before B3 (§3.3).

### 8.3 R2 open question 5 (rewinds without in-run branches; segment classes)

- **Edit schema:** `context.edit.recorded` with `rewind`, `omit`, `replace` and `refresh_prefix`, under rules E1–E6. A rewind is a projection edit that never deletes, never unbinds and never hides effects (§6.6).
- **Segment classes:** only `plan` and `framework` segments are `structural`. Instruction files (AGENTS.md and equivalents), skills index text, the runtime snapshot and everything in history are `content`, which follows R2's rule that repository text is captured content (§3.3).
- **K5's part:** the instruction-file loader records each file's path, digest and trust.

### 8.4 K7 (real component kinds and knobs; ablation A1; K7 deferral 10)

- **Component kinds:** `@scope/context#assemble.tiered` replaces K7's illustrative `assemble.stableFirst`. `@scope/context#compact.summarizeOldest` keeps its name.
- **Knob changes against K7's example:**
  - `triggerFractionOfWindow` (0.8) is kept.
  - `keepRecentFraction: 0.2` becomes `keepRecent: { tokens: 20_000, maxFractionOfWindow: 0.15 }`. A fixed fraction keeps 200,000 tokens verbatim on a 1M-token window (P3 F5's point about fixed counts).
  - Added: `targetFractionOfWindow`, `summaryMaxTokens`, `template`, `maxSummaryAttempts`, `stateBlockBudgetTokens`, `statePlacement`, `stateCarrier` (research-only), `maxCompactionsPerTurn`, `overflowShrink`, `overflowAttempts`.
  - Each has an effect test. Thresholds declare the reach-the-trigger precondition (`dormant` otherwise).
- **Ablation A1** (`remove: compact`) is valid and well-defined (§4.4). Every real knob is plain data, which confirms K7 F12 for `context`.
- **Proposed slot:** `context/notice` (provider, 0..n, removable) for notice and sensor providers (§3.4). It is routed to U1 and X1, since K7 is closed (open question 7).

### 8.5 H1 F9 and OBS-H1-002 (hosted compaction)

- **Recording:** hosted compaction is `context.compaction.recorded` with `mediation: 'reported'` and `detectedBy`, not a new mediation value (F13).
- **Re-delivery:** after any observed compaction the hosting adapter re-delivers deployment facts, as REQ-HST-142 already requires. The C1 knob `redeliverAfterCompaction` can also send the manifest's fact and constraint lines (§4.7).
- **Manifest for hosted runs:** for automatic compaction, which H1 could not force, K2's manifest can be computed over host-mediated facts for hosted runs, and the probe design below lets E3 test fact retention.

### 8.6 Observation obligations

| Obligation | Disposition | Evidence or design |
|---|---|---|
| **OBS-P1-003** (Mastra prompt-assembly order and cache-breakpoint placement; owner K2) | **satisfied** | F2: code read at PIN-001 of `agent/message-list` and the input-processor ordering, cited per CONVENTIONS §8.2 and checked at `@mastra/core@1.78.0`. |
| **OBS-P4-002** (do Qwen fork subagents get cache hits, and at what cost against fresh subagents? owner W1 with K2; paid) | **re-owned to W1** (open) | Not run: paid, and Q-24 credentials are W1's leg. K2 contributes the design and a prediction. **Design:** N ≥ 5 fork and N ≥ 5 fresh spawns from one parent with a prefix above the provider minimum, on one explicit-cache provider (Anthropic) and one implicit-cache provider (OpenAI); record the child's first-call `cacheRead` and `cacheWrite` (K4 `UsageRecord`) and cost; check prefix identity before the paid call with K2's chunk-list comparison (the child's first non-volatile chunks against the parent's at the fork point, F1). **Prediction (F17):** a fork reads about the stable, context and history tiers; a fresh child of the same plan reads about the stable tier only. W1 owns the fork contract. |
| **OBS-H1-002** (does a hosted participant keep deployment facts after **automatic** compaction, and is it visible? owner E3 with K2) | **re-owned to E3** (open) | Not run (paid; needs a long task). **K2's probe design:** deliver fact and constraint seeds at run start through REQ-POS-1307's channel; drive a Harbor-sized task until the participant's automatic compaction fires (SDK `compact_boundary` with `trigger: 'auto'`, the Codex `contextCompaction` item, or the ACP heuristic); then require use of each seed (the §5.5 checkers). N ≥ 3 per first-class participant. Two arms: with and without host re-delivery after the detected compaction, to measure REQ-HST-142's value. Also record detection latency and whether usage for the compaction turn was reported (H1 F5). |

### 8.7 Prior requirements reconciled

| Prior requirement | Disposition here |
|---|---|
| P1 REQ-POS-103 (compaction event with strategy, trigger, thresholds, model, range, output) | adopted: §4.9; REQ-KRN-515, REQ-KRN-523 |
| P2 REQ-POS-205 (stable before volatile; volatile runtime context outside the cacheable prefix) | adopted and refined into tiers: REQ-KRN-500 … REQ-KRN-502 |
| P3 REQ-POS-324 (prefix-stability conformance) | refined as the chunk-list prefix rule with epochs: REQ-KRN-503 |
| P3 REQ-POS-327 (embedded compaction triggers switchable off, attempts observable) | adopted: chain removable (A1), every attempt an event: REQ-KRN-531, REQ-KRN-558 |
| P4 REQ-POS-407 (reserve with floor; shrinking overflow retry; summaries reference kept messages by id; provider-native selectable) | adopted: REQ-KRN-518, REQ-KRN-519, REQ-KRN-526 (summaries reference spans by `hist:<n>`) |
| P4 REQ-POS-415 (fork mode reuses the rendered prefix byte-identically) | adopted for the context half: REQ-KRN-507, REQ-KRN-551 (W1 owns spawn) |
| P4 REQ-POS-702 (cap automatic compaction per turn, typed) | adopted: REQ-KRN-521 |
| P5 REQ-POS-506 (ordered strategy list; window-relative triggers, never silently disabled; pins; receipt with a handle) | adopted: REQ-KRN-516, REQ-KRN-518, REQ-KRN-544, REQ-KRN-549 |
| P6 REQ-POS-601 (replaceable policy; local default records the preserved-state list; provider-native opt-in) | adopted: the state manifest *is* the preserved-state list: REQ-KRN-526, REQ-KRN-535 |
| P7 REQ-POS-809 (overlay compaction; originals never deleted) | adopted: REQ-KRN-515 (overlay), REQ-KRN-553 rule E1 |
| P7 REQ-POS-810 (persist the stable prefix; reuse on resume; reminder slot) | adopted through R2 chunks: REQ-KRN-502, REQ-KRN-507 |
| P9 REQ-POS-1105, REQ-POS-1118 (versions named per run; mutable learned material after stable) | adopted: tier rule T3; K5 owns versions |
| P9 REQ-POS-1113 (purpose-tagged usage) | adopted: REQ-KRN-529 |
| P9 REQ-POS-1119 (full-text recall tool over transcripts) | **deferred to C1** with R2's P-search and K3; `hist:<n>` dereference is the C0 recall path |
| P11 REQ-POS-1301 (never separate a call from its result; reactive path without a further model call) | adopted: REQ-KRN-517, REQ-KRN-519 |
| P11 REQ-POS-1307 (deployment facts delivered and marked against compaction) | adopted for native runs (S7 class) and hosted re-delivery: REQ-KRN-527, REQ-KRN-535 |
| A4 REQ-SCOPE-305 (explicit handles) | refined to lineage-monotonic: REQ-KRN-545 … REQ-KRN-551 |
| A4 REQ-SCOPE-309 (static budgets; caps consistent with prefix × iterations) | adopted for `context`: REQ-KRN-508, REQ-KRN-509 (K5 for instruction files) |
| H1 REQ-HST-142 (hosted compaction recorded; facts re-supplied) | adopted with the mediation correction: REQ-KRN-527 |

## 9. Theses touched

| Thesis | Mark | Evidence |
|---|---|---|
| T1 one logical ledger | **supports** | The model context is a projection (P-transcript) of the run's lineage. Compaction and edits are overlay events, handles are a projection, and request chunks are R2's content-store chunks, so one record serves replay, fork, evals and the next request (§3.6, §6.5; F9). |
| T3 harness as an experimental factor | **supports (structural); value untested** | The compaction chain is an identified, removable component with effect-tested knobs. Threshold compaction is driver-applied, so control strategies are compared under identical compaction. Matched-budget design S-d and four hypotheses go to E2 (§4.6, §5.5). |
| T5 profiles and assumption debt | **supports** | Every model-conditioned compaction value is a `context-window` or `prompt-layout` rule with debt. Model-id patterns in code are the observed failure (F2, F14). |
| T6 verification as runtime | **supports** | `INV-K2-1` checks the state carrier on every compaction at run time, not only in tests (§5.3). |
| T7 library of parts | **supports** | `context` adopts standalone with two seams, a transcript source and a content reader; the state carrier is adoptable alone (§3.5, §4.8). |
| T4 hosted participants | **weakens equivalence (slightly)** | Hosted compaction is observable only as reported or heuristic events and cannot carry the state block inside the box. Re-delivery is the host's only lever (§4.7; F13). |
| T10 a small live core first | **supports conditionally** | C0 is one strategy with a model-free mode, plus the assembler and the carrier. The family is C1 (§10). The fixture shows the C0 contract fits in about 570 lines; the production part is larger. |
| T2, T8, T9 | **neutral** | No sandbox, positioning or runtime-language evidence was produced. On T8, no incumbent read offers a preservation oracle, which is a differentiator only if E2 shows it changes outcomes. |

## 10. Tier hypothesis and build round

| Element | Tier | Round |
|---|---|---|
| Tiered assembler, provenance, `AssemblyRecord`, prefix rule and epochs, P-transcript fold, budgets and refusals, `budget` notice, `full` and `fresh` views, chunk reuse on resume | C0 | 1 |
| Strategy contract, chain runner, driver-applied threshold compaction, overflow path, `summarize-oldest` with eviction mode, the compaction event, caps | C0 | 1 |
| State manifest S1–S9 (S3 pins C1), state block, `INV-K2-1`, STATE-PRES-1 with the mutation self-test | C0 | 1 |
| Handles `out` and `hist`, handle table, resolution states, the C0 dereference path (with K3), `context.edit.recorded` `replace` and `refresh_prefix` | C0 | 1 |
| `clear-tool-results`, `evict-to-handle`, `restructure`, `provider-native`, background and `idle` triggers, `context/notice` providers, `metadata_only`, `in` handles, rewinds and omits, fork semantics (with R4), hosted re-delivery (with H1), probe kit and S-d experiment (with E2, E3) | C1 | 2+ |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Provenance-aware context assembly: stable → context → volatile tiers, prompt-cache layout, AGENTS.md and skills injection | §3.3 (tiers T1–T7, prefix rule, provenance, cache boundaries B1–B4, AGENTS.md and skills placement), §3.4 (interfaces), F1–F3, F15 | answered (cache hits at real providers are OBS-K2-002) |
| 2 | Initial compaction family (summarise, offload with durable handles, evict, restructure) and its model-conditioning | §4.3–§4.6 (contract, chain, the five strategies plus background mode, model-conditioning table, triggers and overflow), F4, F11, F12, F14 | answered (relative value unmeasured; E2) |
| 3 | Verifying that compaction preserves task-critical state (gap 4), and the measurement design | §5 (manifest classes S1–S9, state carrier, `INV-K2-1`, STATE-PRES-1 with fixture, oracle and pass rule, mutation self-test, probe kit, regression sensors, S-d experiment and four hypotheses), F5–F9 | answered: the structural part is fixture-verified by a run spike; the semantic part is a measurement design (OBS-K2-001) |
| 4 | Off-context artefacts referenced by explicit, durable, resume-safe handles | §6 (grammar, binding, table, properties H1–H8, resume, fork, rewinds), F10, F17 | answered (fork scope and snapshot questions named for R4) |
| A1 | Acceptance: names at least one executable test of state preservation | §5.4 STATE-PRES-1 (fixture, oracle C1–C8 plus R1, F1, F2, X; pass rule; it ran: F9) | met |
| A2 | Acceptance: handles survive resume and fork (cross-checked with R4) | §6.5 (cross-checked against R2's accepted ledger design: forks are new runs with an exclusive `forkOf`, no in-run branches); spike checks R1, F1, F2 and mutants M3, M4; R4-dependent items named in §6.5 and open question 1 | met against R2; R4 items open (R4 has not run) |
| OL-005 | General-purpose harness | `context` part contract (§3–§6) | partial: K2's share; K1, K3, K4, K5, U2 hold the rest |
| OL-043 | Gap 4 | §5, F7, F9 | answered as defined in §5.1 (structural: provable and fixture-verified; semantic: measured, C1) |
| OL-055 | Prior lessons (off-context handles; prompt inflation; inert knobs; deterministic outer loops) | handles §6; inflation §3.11 and F15; knobs §4.4 and AC-K2-9; driver-applied compaction keeps strategies deterministic §4.6 | partial: K2's share |
| OL-115 | Off-context handles | §6, F10 | answered (public support: A4 F21's sources; derivation F10) |
| OL-117 | Prompt inflation measured and bounded | §3.11, §3.4 notices, F6, F15 | answered for `context` (K5 owns instruction-file budgets) |

## What I did not examine

1. **Any real summariser, model, cache or task.** The spike is model-free. Disposition: observation obligations OBS-K2-001 (behavioural probe), OBS-K2-002 (cache hits at K2's boundaries), OBS-K2-003 (summary growth across updates) and OBS-K2-005 (Anthropic pause-after-compaction) (proposed rows).
2. **Token-estimator error for triggers** (`reported_plus_delta` against provider counts). Disposition: OBS-K2-004 (T3).
3. **Whether regression sensors predict task failure.** Disposition: OBS-K2-006 (E2).
4. **Hosted automatic compaction and fork cache economics.** Disposition: OBS-H1-002 re-owned to E3, and OBS-P4-002 re-owned to W1, with K2's designs (§8.6).
5. **The AI SDK provider layer under Mastra**, which might place breakpoints (F2 counter-evidence). Disposition: out of scope. Mastra is evidence, not an adoption candidate; K4 owns the AI SDK layer.
6. **Codex's remote-compaction and trimming tests** (`compact_remote*.rs`) and its auto-compaction threshold code beyond P6 F18. Disposition: out of scope; the resume-and-fork test was the slice needed.
7. **Anthropic's on-demand compaction page**, beyond the overview's comparison row. It was saved and read only for that row. Disposition: deferred to the C1 `provider-native` component's kit (L7).
8. **Gemini's caching and context APIs.** Disposition: deferred to K4's Gemini adapter (OBS-K4-003).
9. **Closed-source compaction internals** (Claude Code, Cursor and others). Disposition: out of scope. Docs-only rules apply, and H1 covers hosted behaviour.
10. **The concurrent K3 draft.** It was read only to align the handle grammar, and nothing here cites it. Disposition: open question 3 (K3).
11. **K5's instruction precedence, discovery and truncation semantics.** K5 has not run. Disposition: open question 4 (K5).
12. **Spike coverage gaps:** rewinds and omits, erased or redacted content states, more than one compaction per run, provider-native, hosted runs, notices beyond a step counter, real tokenizers. Disposition: deferred to L7, which builds the kit (AC-K2-12, AC-K2-16 … AC-K2-18).
13. **Redaction of content covered by a summary.** A summary derived from an item that is later redacted (not erased with its whole scope) may still carry the redacted information. Disposition: open question 2 (R2, with L6).
14. **E1** has no compaction or state-preservation primitive (its context slice was out of scope). Disposition: none needed; E2 owns the experiment (§5.5).

## Open questions

No operator ruling is required, so no §Q row is proposed. Each question names its resolver.

1. **R4, with R2: fork and snapshot semantics for the context view.**
   - Does a fork fold through its parent by reference, as the fixture does, or start from a P-replay snapshot at the fork point? A snapshot must carry the handle table, the epoch, the manifest digest and the last request's chunk list.
   - May a fork move to a different conversation (erasure scope)? If so, does it copy and re-encrypt inherited blobs at fork time, or accept `erased` after source erasure? K2's default is that forks stay in the parent's conversation.
   - What happens to a fork's lineage when the parent's prefix is pruned?
   - Are fork positions restricted to step boundaries? K2 requires it (§6.5).
2. **R2 (accepted; via a coordinator-applied addendum or X1).**
   - Accept DK2-1 … DK2-4:
     - `replay` retention for `context.*`;
     - `model.call.requested.assembly`;
     - `HandleBinding` fields on `effects.effect.settled.spill`, the `context.*` kinds and `ledger.input.received`;
     - `detectedBy` in place of H1's `mediation: 'inferred'` (with H1).
   - Add a **redaction cascade**: a redaction of any item listed in a compaction's `covered` set also marks that compaction's summary for `context.edit.recorded { op: 'replace', reason: 'redaction' }`, or for re-derivation. Resolvers R2 and L6.
3. **K3 (running concurrently).** Adopt:
   - the `<kind>:<n>` grammar with lineage-monotonic ordinals and `HandleBinding` on spills;
   - a C0 dereference path for both `out` and `hist`;
   - caps applied once, before persistence;
   - labels without secret values;
   - `excludeTools` marking for state-carrying tools such as todo;
   - append-only rendering of tool-set changes (§3.3 T5).
4. **K5.** Hand K2 an ordered `InstructionSet` (path, scope, digest, bytes, trust, truncation state, version) and a metadata-only skills index. Emit mid-run discovery and change events that K2 renders as `context.message.appended`. Own per-file budgets and truncation records. Keep skill-index changes to run boundaries.
5. **K4 (accepted; coordinator routes to a K4 addendum or U1 and X1).**
   - Add capability fields `context.nativeCompaction` and `prompt.midConversationSystem`.
   - Make cache mode and write premiums per-model facts: OpenAI GPT-5.6 and later have explicit breakpoints and a 1.25× write charge, against F10's dialect-level reading (F3).
   - The `model/request` caching component reads `AssemblyRecord.boundaries`.
   - The `compaction` stop is a continuation under `provider-native` with pause.
6. **K1 (accepted) and T3, via U1 and X1.**
   - Driver-applied threshold compaction with `implicit: true` directives.
   - The `Observation.context` field.
   - `INV-K2-1` in the invariant table.
   - `errorClass` values `compaction_limit` and `no_compaction` under `failed/context_overflow`.
   - Compaction calls charged to `model_calls`, tokens and cost but not to `steps`.
   - The `staticPrefixTokens` admission check.
   - T3 chooses the trigger estimator (`reported_plus_delta` proposed) and its error bound.
7. **U1 and X1 (K7 is closed).** Add the `context/notice` provider slot and the component kinds `assemble.tiered` and `compact.*`. Add a manifest flag for `research-only` knobs (such as `stateCarrier: 'off'`) that production compositions refuse at compile.
8. **E2.** Adopt the S-d design (§5.5 c). Treat trials that never compact as not-applicable for the compaction factor. Decide whether the shared stable-tier cache across trials of one plan is randomised by trial order or modelled as a covariate (§3.3). Test H-K2-1 … H-K2-4. Put the regression sensors in P-eval.
9. **S5.** Confirm the trust label of a summary as the meet of the covered segments. Decide whether summarising tainted content needs quarantine. Consume segment trust labels as IFC inputs.
10. **H1 and H3.** Own the `redeliverAfterCompaction` knob and its comparability annotation. Adopt `detectedBy`.
11. **L7.** Build STATE-PRES-1 and the M1–M7 self-test into the `context` kit from the spike's seed scenario. Add the corpus variants (pins, a split turn, two compactions, crash points).
12. **U2.** Adopt the proposed `default@1` compaction and budget values for the reference agent, or replace them, recording the rationale as assumption debt (they are uncalibrated).

## Spec requirements emitted

Proposed, within REQ-KRN-500 … REQ-KRN-599. 59 ids are used (REQ-KRN-500 … REQ-KRN-558); REQ-KRN-559 … REQ-KRN-599 are unused.

**Assembly (§3)**
- REQ-KRN-500 — The stable tier holds only plan-rendered structural content: tool declarations in the plan's canonical order, the system prompt rendered from the plan, and framework text after author text. It is byte-frozen for the run and identical across runs of the same plan. · fixture-verified · C0 · F1, F3
- REQ-KRN-501 — The context tier holds K5's instruction set, the metadata-only skills index and the runtime snapshot. It is class `content`, rendered once per run at run start and recorded as request chunks, with its role and placement set by a profile `prompt-layout` rule. · fixture-verified · C0 · F1, F2
- REQ-KRN-502 — Volatile notices are rendered only after the last history chunk. They are a deterministic function of ledger state and recorded inputs, are never appended to history, and are recorded through the request-body manifest. No tier contains wall-clock time unless a knob enables it, and then only the step's recorded time. · fixture-verified · C0 · F1, F3
- REQ-KRN-503 — Within an epoch, each request's non-volatile chunk list is a prefix of the next request's. Every other change to an earlier provider-visible byte coincides with a recorded `context.compaction.recorded` or `context.edit.recorded` that starts a new epoch (refines P3 REQ-POS-324). · fixture-verified · C0 · F1, F8, F9
- REQ-KRN-504 — Every request segment carries tier, source, ref, content class, trust label, chunk digest and token count. Only `plan` and `framework` segments are `structural`. The `AssemblyRecord` rides on `model.call.requested`. · fixture-verified · C0 · F1, F15
- REQ-KRN-505 — The `AssemblyRecord` exposes candidate cache boundaries at the ends of the stable, context and history tiers, plus a lookback-guard position on dialects with a bounded lookback. Nothing but volatile notices is rendered after the last boundary, and K4's caching rule places markers only at these boundaries. · live-executed · C0 · F3
- REQ-KRN-506 — A mid-run tool-set change is rendered append-only where the dialect supports it (additions appended; removals by tool choice or an allowed-tools restriction with declarations kept). Otherwise it is a recorded `refresh_prefix` edit that starts a new epoch. · fixture-verified · C1 (C0: recorded refresh) · F3
- REQ-KRN-507 — On resume and fork the assembler reuses the recorded stable, context and inherited history chunks by reference and never re-renders them into the request. A re-render is only a check, and a mismatch is recorded. · fixture-verified · C0 (resume), C1 (fork) · F8, F9, F17
- REQ-KRN-508 — Every assembly records token counts per tier and per source with the estimate method and error bound. Static tiers have declared budgets enforced at compile or admission, with a typed refusal on breach. · fixture-verified · C0 · F15
- REQ-KRN-509 — The context part reports the static-prefix size at admission, and admission refuses or warns when the step or call ceiling times that size exceeds the input-token ceiling (with K1, T3). · fixture-verified · C0 · F15
- REQ-KRN-510 — `ContextNeed` is `full`, `fresh`, `metadata_only` or `summarize`. `metadata_only` renders a descriptor of history spans and handles with bounded previews instead of their content. · fixture-verified · C0 (`full`, `fresh`, `summarize`), C1 (`metadata_only`) · F7
- REQ-KRN-511 — On `budget.limit.warned`, the `budget` notice provider renders a deterministic remaining-budget notice in the volatile tier. That notice is the only execution-envelope fact the model sees. · fixture-verified · C0 · F15
- REQ-KRN-512 — Notices and sensors are provider components with effect-tested knobs that render from ledger facts only, in a `context/notice` slot. · fixture-verified · C1 · F15
- REQ-KRN-513 — The P-transcript projection folds the run's lineage (the parent before `forkOf`, then the run's own events), applies overlays and edits in seq order, declares its sources, no drops and synchronous lag, and never includes judge calls. · fixture-verified · C0 · F9, F10
- REQ-KRN-514 — Before dispatch, a rendered segment matching the credential patterns is replaced by a typed placeholder, and the replacement is recorded as `context.edit.recorded { op: 'replace', reason: 'credential_pattern' }`. · fixture-verified · C0 · F15

**Compaction (§4)**
- REQ-KRN-515 — Compaction strategies are pure, deterministic planners that never call a model. A summary comes only from a host-executed model call with purpose `compaction`, recorded before the compaction event, and replay and resume reuse the recorded summary. Compaction is an overlay that never deletes events or content. · fixture-verified · C0 · F4, F9
- REQ-KRN-516 — The `context/compact` chain fires when any component's trigger fires. It runs the components in order from the first, re-measures after each, stops when the firing component's target is met, and yields exactly one compaction event listing every applied step. · fixture-verified · C0 (one component), C1 (chains) · F4, F9
- REQ-KRN-517 — No strategy separates a tool call from its result, and the kept tail never starts on a tool result. · fixture-verified · C0 · F5, F9
- REQ-KRN-518 — Triggers and targets resolve per request from the capability record's window, or from a profile fallback recorded with provenance `fallback`. With compaction bound and no resolvable window the part refuses at construction or admission, and compaction is never silently disabled. · fixture-verified · C0 · F4, F14
- REQ-KRN-519 — On a `context_overflow` error or `context_window_exceeded` stop, the context part applies a model-free compaction toward a shrinking fraction of the rejected size, and the kernel retries the step up to `overflowAttempts` (default 1). An unreachable target ends the run `failed/context_overflow`, and the reactive path never needs another successful model call. · fixture-verified · C0 · F4, F9
- REQ-KRN-520 — Threshold compaction is driver-applied before each `model_step` and recorded as an implicit `compact` directive. Strategies emit explicit `{ kind: 'compact', reason, target? }` only for non-threshold reasons from the closed `CompactionReason` set. · fixture-verified · C0 · F4, F14
- REQ-KRN-521 — `maxCompactionsPerTurn` and a thrash guard end a run `failed/context_overflow` with `errorClass: 'compaction_limit'`. · fixture-verified · C0 · F4
- REQ-KRN-522 — The initial family is `summarize-oldest` at C0, with a model-free eviction mode, and `clear-tool-results`, `evict-to-handle`, `restructure`, `provider-native` and background mode at C1. Each is a component in the `context/compact` slot. · fixture-verified · C0, C1 · F4
- REQ-KRN-523 — The summariser is a model role bound in the plan. Its request is the stable tier with tools disabled plus the covered span, excluding instruction files and the previous state block, under a template knob with an output cap. An off-template summary gets one repair nudge and then falls back to eviction, recorded. · fixture-verified · C0 · F5, F6
- REQ-KRN-524 — Summaries are capped by `summaryMaxTokens` and replaced, never appended, on update, and their size per update is recorded. · fixture-verified · C0 · F6
- REQ-KRN-525 — Tool-result clearing keeps pairs, replaces bodies with placeholders that name a handle, and clears only in batches of at least `minClearTokens` whose estimated saving exceeds the cache write they cause. · fixture-verified · C1 · F12
- REQ-KRN-526 — Provider-native compaction is opt-in and recorded with the provider block and `algorithm: 'provider'`. The state block is re-injected through pause-after-compaction where supported (`stateCarrier: 'immediate'`), otherwise from the next request (`'deferred'`). · live-executed · C1 · F11
- REQ-KRN-527 — Compaction inside a hosted participant is recorded as `context.compaction.recorded` with `mediation: 'reported'` and `detectedBy`. After it, the hosting adapter re-delivers deployment facts, and with `redeliverAfterCompaction` the manifest's fact and constraint lines (with H1 REQ-HST-142). · live-executed · C1 · F13
- REQ-KRN-528 — A background summary is applied at a step boundary only if its covered span is unchanged; otherwise its compaction records `outcome: 'stale'`. · fixture-verified · C1 · F4
- REQ-KRN-529 — Compaction usage carries purpose `compaction`, including provider compaction iterations summed from the usage record, and is reported as its own cost line. · fixture-verified · C0 · F16
- REQ-KRN-530 — Every compaction knob is a declared knob with an effect test, and threshold knobs declare the reach-the-trigger precondition and report `dormant` when a plan cannot reach it. · fixture-verified · C0 · F9, F14
- REQ-KRN-531 — With `context/compact` empty (ablation A1), no compaction, overflow recovery or state block runs, and an overflowing run ends `failed/context_overflow` with `errorClass: 'no_compaction'`. · fixture-verified · C0 · F4
- REQ-KRN-532 — Every applied compaction records its resolved thresholds, the window and its provenance, and tokens before and after with provenance, and starts a numbered epoch that the next `AssemblyRecord` carries. · fixture-verified · C0 · F4, F15
- REQ-KRN-533 — K5's instruction files are rendered in the context tier in K5's order, each tagged with path, scope and digest. They are never summarised or covered by compaction, and skills-index changes take effect at the next run. · fixture-verified · C0 · F6, F2
- REQ-KRN-534 — Mid-run instruction and fact changes are appended to history as `context.message.appended`. The context tier is re-rendered only at an epoch boundary after such an append, never within an epoch. · fixture-verified · C1 · F2, F1

**State preservation (§5)**
- REQ-KRN-535 — The state manifest is a deterministic fold over ledger facts in classes S1–S9 (task, principal inputs, pins, workspace from settled effects, plan, verdicts, runtime facts, live handles, open work). A class whose fact kind is absent is recorded as empty, never inferred from model text. · fixture-verified · C0 (S3 pins C1) · F5, F7, F9
- REQ-KRN-536 — Every applied native compaction appends a code-rendered state block at the head of the history tier, superseding the previous one. Strategies cannot omit it, and `stateCarrier: 'off'` is a research-only knob that production compositions refuse. · fixture-verified · C0 · F5, F7, F9
- REQ-KRN-537 — Invariant `INV-K2-1`: after every applied compaction, before the next main request, the recorded manifest digest equals the digest recomputed from the lineage and the request contains the block. Otherwise the run ends `failed/invariant_violated`. · fixture-verified · C0 · F7
- REQ-KRN-538 — The state block has a token budget. Overflowing items move to handles with a count line and are never silently dropped. · fixture-verified · C0 · F7
- REQ-KRN-539 — STATE-PRES-1 is in the `context` conformance kit (stage S3). Every compaction component must pass the C1–C8, R1, F1, F2 and crash checks for each summariser stub and trigger, deterministically over 5 repetitions, before publication or use as a factor level. · fixture-verified · C0 · F8, F9
- REQ-KRN-540 — The kit's mutation self-test kills mutants M1–M7, and a surviving mutant blocks publication of the kit version. · fixture-verified · C0 · F9
- REQ-KRN-541 — A live probe kit seeds constraints, facts, handles and progress before a forced compaction, checks their use afterwards with deterministic checkers, and runs N ≥ 3 per cell. · live-executed · C1 · F7
- REQ-KRN-542 — Ledger-derived regression sensors (redundant reads, repeated failures, re-opened todo items, handle dereferences, constraint violations) are computed per compaction epoch in P-eval. · fixture-verified · C1 · F7
- REQ-KRN-543 — In experiments the compaction chain is a factor under matched budgets. A trial that never reaches the trigger is not-applicable for the factor, and compaction spend, probe outcomes and sensor rates are reported per cell. · live-executed · C1 · F7, F16
- REQ-KRN-544 — Principals, and tools decided by authority, may pin items. Pins render verbatim in the state block under their own budget, and a pin over budget is refused when pinned. · fixture-verified · C1 · F5

**Handles (§6)**
- REQ-KRN-545 — Off-context artefacts are addressed as `<kind>:<n>` with kinds registered to an owning part (`out` tools, `hist` and `in` context), never by position or random id. · fixture-verified · C0 · F10
- REQ-KRN-546 — A handle is bound inline in the event that creates it, its blob is committed in the same commit group, and it is printed only in requests dispatched after that commit. · fixture-verified · C0 · F10
- REQ-KRN-547 — A handle's ordinal is one more than the maximum of its kind over the run's lineage. It is never reused, even after erasure, and no component keeps a handle counter outside the ledger fold. · fixture-verified · C0 · F9, F10
- REQ-KRN-548 — Handles resolve through a handle-table projection to `ok`, `erased`, `redacted`, `expired`, `unknown_handle` or `missing`. The C0 dereference path for `out` and `hist` returns typed results, never empty bytes. · fixture-verified · C0 · F10
- REQ-KRN-549 — Compaction and edits never unbind a handle. Every covered span and cleared body is bound to a handle in the same event (`INV-K2-2`), and the state block lists live handles. · fixture-verified · C0 · F9, F10
- REQ-KRN-550 — Resume re-folds the handle table, transcript view, epoch and manifest from the lineage, and holds none of them in memory across a crash. · fixture-verified · C0 · F9
- REQ-KRN-551 — A fork inherits the parent's handle table and overlays at the exclusive fork position and continues ordinals from the parent's high-water mark. Its first request equals the parent's at that point, and cross-run references use `<runId>/<kind>:<n>`, which is never model-facing by default. · fixture-verified · C1 · F9, F10, F17
- REQ-KRN-552 — A fork stays in the parent's conversation scope by default. A fork into another scope copies and re-encrypts inherited blobs, or resolves them `erased` after source erasure, as R4 and R2 decide. · fixture-verified · C1 · F10
- REQ-KRN-553 — `context.edit.recorded` supports `rewind`, `omit`, `replace` and `refresh_prefix` under rules E1–E6: no deletion; targets on turn or step boundaries; rewind receipts list effects still applied; omitted spans bound to handles; every edit starts an epoch; rewound principal inputs leave the manifest while fact-derived classes stay. · fixture-verified · C0 (`replace`, `refresh_prefix`), C1 (`rewind`, `omit`) · F10, F13
- REQ-KRN-554 — A history item whose content reads `erased`, `redacted` or `expired` renders as a typed placeholder, recorded as `context.edit.recorded { op: 'replace', reason: 'content_state' }` before the next request. A `missing` blob refuses assembly. · fixture-verified · C0 · F10
- REQ-KRN-555 — Handle labels never contain secret values, and exported handles resolve `unknown_handle` outside the store unless the export carries their blobs. · fixture-verified · C1 · F10

**Events (§7)**
- REQ-KRN-556 — The context part uses only R1 family 9's three kinds, all durable with `replay` retention, plus the payload additions DK2-1 … DK2-5, and adds no new event kind. · engineered · C0 · F9
- REQ-KRN-557 — A summariser call is charged to `model_calls`, tokens and cost but not to `steps`, and a refused reservation for it switches the compaction to eviction mode. · fixture-verified · C0 · F16
- REQ-KRN-558 — Every `compact` directive, implicit or explicit, has exactly one `context.compaction.recorded` with outcome `applied`, `skipped`, `insufficient`, `failed` or `stale`. · fixture-verified · C0 · F9

## Proposed register entries

CSV fragments for the coordinator to merge. Workers never edit registers.

**sources.csv**
```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-K2-001,https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md,Prompt caching,Anthropic,2026-10-22T22:49:17Z,page as fetched; sha256 prefix fab7f318164b6e19,official-docs,"Re-fetch of the page K4 cited as SRC-K4-002 (different digest); used for prefix order, the 4-breakpoint and 20-block lookback rules, the invalidation table and mid-conversation system messages; no version stamp on the page"
SRC-K2-002,https://platform.claude.com/docs/en/build-with-claude/context-editing.md,Context editing,Anthropic,2026-10-22T22:49:18Z,page as fetched; sha256 prefix 9c8ae15b0bde5eae,official-docs,"Server-side tool-result clearing, cache invalidation and clear_at_least; only the cited lines relied on"
SRC-K2-003,https://platform.claude.com/docs/en/build-with-claude/compaction.md,Compaction overview,Anthropic,2026-10-22T22:49:18Z,page as fetched; sha256 prefix b8c66a81d710b7fd,official-docs,"Beta feature (compact-2026-09-04); comparison of on-demand and threshold compaction"
SRC-K2-004,https://platform.claude.com/docs/en/build-with-claude/compaction-threshold.md,Compaction at a token threshold,Anthropic,2026-10-22T22:49:39Z,page as fetched; sha256 prefix 0a8c6b1bf846e124,official-docs,"Beta; trigger minimum, pause_after_compaction, compaction stop reason, usage.iterations; the server-side summary algorithm is not documented"
SRC-K2-005,https://platform.claude.com/docs/en/build-with-claude/compaction-on-demand.md,Compaction on demand,Anthropic,2026-10-22T22:49:39Z,page as fetched; sha256 prefix 4c227565a19b93a6,official-docs,"Saved; read only for the overview's on-demand row; details deferred to the C1 provider-native kit"
SRC-K2-006,https://developers.openai.com/api/docs/guides/prompt-caching.md,Prompt caching,OpenAI,2026-10-22T22:50:00Z,page as fetched; sha256 prefix 715eacd5f0fe6bd7,official-docs,"Model-dependent behaviour (GPT-5.6 and later have explicit breakpoints and a write charge); no version stamp; corrects K4 F10's dialect-level reading"
SRC-K2-007,https://arxiv.org/abs/2510.00615,ACON: Optimizing Context Compression for Long-horizon LLM Agents,arXiv,2026-10-22T22:50:27Z,abstract page (versions v1-v3 listed); sha256 prefix b0f529b02069063d,paper,"Abstract only; the authors' own results, not reproduced"
SRC-K2-008,https://arxiv.org/abs/2307.03172,Lost in the Middle: How Language Models Use Long Contexts,arXiv,2026-10-22T22:50:27Z,abstract page (versions v1-v3 listed); sha256 prefix 2a10a9810976badf,paper,"Abstract only; QA and key-value retrieval tasks, not agents"
```

**findings.csv**
```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-K2-001,K2,minor,"Assembly has converged on a frozen stable prefix, then run context, then volatile material; systems differ only in where mutable material sits",open,"Four tiers with fixed order and per-tier change rules","K2 §3.3; REQ-KRN-500, REQ-KRN-501, REQ-KRN-502, REQ-KRN-503",docs/design/K2_context_compaction.md#F1
FND-K2-002,K2,minor,"OBS-P1-003 readout: Mastra renders untagged then tagged system messages before history, runs memory processors first, adds workspace instructions per step, places no cache breakpoints in core, and times memory rewrites by model-id-pattern cache lifetimes",open,"Mutable memory stays out of the stable and context tiers; cache-aware timing only as a profile rule with debt","K2 §3.3 rule T3, §4.6; OBS-P1-003 satisfied",docs/design/K2_context_compaction.md#F2
FND-K2-003,K2,major,"Provider caches key on an exact tools-system-messages prefix with up to four breakpoints and invalidate downstream on change; OpenAI GPT-5.6+ adds explicit breakpoints and a 1.25x write charge",open,"Tier ends are the candidate breakpoints; nothing varying before the last; tool-set changes appended","K2 §3.3; REQ-KRN-505, REQ-KRN-506; K4 delta in FND-K2-018",docs/design/K2_context_compaction.md#F3
FND-K2-004,K2,major,"The compaction family has converged (clearing, offload or evict to a handle, oldest-balanced-span summary with a verbatim tail, tiered escalation, provider-native) with window-relative triggers, reserves and shrinking overflow retries",open,"One planner contract and a re-measuring chain; never silently disabled","K2 §4.3-§4.6; REQ-KRN-516, REQ-KRN-518, REQ-KRN-519, REQ-KRN-522",docs/design/K2_context_compaction.md#F4
FND-K2-005,K2,major,"Summary-based compactors ask the summariser to keep state; the strongest add deterministic carriers outside the summary (pi file lists, Codex initial context and recent user messages); templates converge",open,"Generalised into a ledger-derived state manifest and a code-rendered state block","K2 §5.2-§5.3; REQ-KRN-523, REQ-KRN-535, REQ-KRN-536",docs/design/K2_context_compaction.md#F5
FND-K2-006,K2,minor,"Incremental summaries inflate and duplicate instructions unless stopped; opencode documents both and excludes instruction files (unreleased at pin)",open,"Instruction files and the previous state block are excluded from summariser input; capped, replaced summaries; growth measured","K2 §4.3; REQ-KRN-523, REQ-KRN-524; OBS-K2-003",docs/design/K2_context_compaction.md#F6
FND-K2-007,K2,major,"Derivation: compaction can provably preserve only state that is a deterministic function of ledger facts; semantic state must be measured; position and compression policy affect task success (Lost in the Middle; ACON)",open,"Gap 4 split into a provable manifest (runtime invariant plus conformance oracle) and a measured part","K2 §5; OL-043; REQ-KRN-535 ... REQ-KRN-543",docs/design/K2_context_compaction.md#F7
FND-K2-008,K2,minor,"Codex tests compaction across resume and fork with request-level oracles: post-compaction input is a prefix of post-resume and post-fork inputs",open,"STATE-PRES-1 and the resume and fork checks are request-level oracles over recorded chunks","K2 §5.4, §6.5; REQ-KRN-539",docs/design/K2_context_compaction.md#F8
FND-K2-009,K2,major,"Measured (model-free spike): 80/80 honest runs over 8 chains x 2 triggers x 5 reps pass C1-C8, R1, F1, F2; crash case identical; all 7 mutants killed in 35/35 runs",open,"STATE-PRES-1 and its mutation self-test are the context kit's S3 scenarios; fixture-verified mechanism only","K2 §5.4; REQ-KRN-539, REQ-KRN-540; L7",docs/design/K2_context_compaction.md#F9
FND-K2-010,K2,major,"Handles must be printed, durable and monotonic over the run's lineage, because forks are new runs that replay the parent's history; per-run or per-process counters collide",open,"<kind>:<n> with lineage-monotonic ordinals bound inside the creating event; table as a projection","K2 §6; REQ-KRN-545 ... REQ-KRN-552; OL-115; K3, R4",docs/design/K2_context_compaction.md#F10
FND-K2-011,K2,minor,"Anthropic threshold compaction can pause after the summary (stop reason compaction) so the client adds content; custom instructions replace the default; compaction usage is in usage.iterations",open,"provider-native is opt-in and still carries the state block; K4's compaction stop becomes a continuation","K2 §4.6-§4.7; REQ-KRN-526, REQ-KRN-529; FND-K4-021",docs/design/K2_context_compaction.md#F11
FND-K2-012,K2,minor,"Tool-result clearing invalidates the cached prefix at the clearing point; clears must be batched and worth a cache write",open,"Clearing batches to minClearTokens and only when the saving exceeds the write cost","K2 §4.4; REQ-KRN-525",docs/design/K2_context_compaction.md#F12
FND-K2-013,K2,minor,"H1 F9 proposes mediation 'inferred' for ACP v1 compaction, but A3 and R2 fix mediation to mediated, reported, reconstructed",defer,"Keep the envelope vocabulary closed: mediation 'reported' plus payload field detectedBy ('participant_event' | 'heuristic')","R2 (DK2-4) and H1 (REQ-HST-142 wording); K2 REQ-KRN-527",docs/design/K2_context_compaction.md#F13
FND-K2-014,K2,minor,"Model-conditioning of compaction belongs in profile rules over capability facts with a recorded window fallback; conditioning on model-id patterns in code is the failure to avoid",open,"context-window and prompt-layout rules with assumption debt; native-compaction and mid-conversation-system capability fields proposed","K2 §4.5; REQ-KRN-518; K4 (FND-K2-018)",docs/design/K2_context_compaction.md#F14
FND-K2-015,K2,minor,"Prompt inflation is measurable only with per-tier and per-source token accounting; static budgets, silent truncation and adapter injection are the growth paths",open,"AssemblyRecord counts by tier and source; static budgets with typed refusal; static-prefix admission check","K2 §3.11; REQ-KRN-508, REQ-KRN-509, REQ-KRN-512; OL-117; K5, T3",docs/design/K2_context_compaction.md#F15
FND-K2-016,K2,minor,"Compaction cost is under-reported by three channels (ACP zero usage on compaction turns; Anthropic top-level usage excludes compaction iterations; untagged usage)",open,"Purpose 'compaction' on recorded summariser calls; provider iterations summed; hosted compaction cost from the egress meter","K2 §4.9; REQ-KRN-529, REQ-KRN-557; T3, E2",docs/design/K2_context_compaction.md#F16
FND-K2-017,K2,minor,"Forks and children get the parent's prompt cache only with a byte-identical prefix; recorded-chunk reuse gives that by construction; cost effect unmeasured (OBS-P4-002)",open,"PARTIALLY VERIFIED; prefix identity is checkable before any paid call","K2 §6.5, §8.6; REQ-KRN-507, REQ-KRN-551; W1",docs/design/K2_context_compaction.md#F17
FND-K2-018,K2,minor,"K4 F10 reads OpenAI caching as marker-free at the dialect level; at GPT-5.6 and later OpenAI supports explicit breakpoints (up to four writes) and charges 1.25x for 30-minute writes, so cache mode and write rates are per-model facts",defer,"The model part is accepted; the capability and price records must carry per-model cache mode and write premiums, and the OpenAI adapter must translate CacheDirective to prompt_cache_breakpoint where supported","K4 addendum or U1/X1 (model part); K2 open question 5",docs/design/K2_context_compaction.md#F3
```

**observation-obligations.csv** (three superseding rows, then six new ones)
```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P1-003,"How does Mastra order prompt assembly and place provider cache breakpoints (message-list, processors)? (superseding row: satisfied by K2 F2)",K2,When K2 starts,"Code read at PIN-001 of agent/message-list and processor ordering, cited per CONVENTIONS §8.2",K2 assembly-order design,"docs/design/K2_context_compaction.md F2 (readout: prompt = untagged system messages, then tagged buckets such as memory and observational-memory, then history; input processors run memory, workspace instructions, skills, channels, browser, then user-configured; workspace instructions are re-added per step as an untagged system message; core and memory place no cache breakpoints (cacheControl only as provider-option pass-through); observational memory times its rewrites to provider cache lifetimes chosen by model-id patterns; ordering and per-step injection present at @mastra/core@1.78.0)",satisfied
OBS-P4-002,"Do Qwen fork subagents achieve provider prompt-cache hits as claimed, and what is the cost delta versus fresh subagents? (superseding row: re-owned from 'W1 with K2' to W1, because the paid leg and the fork contract are W1's; K2 contributed the design)",W1,After Q-24 credentials,"Measured cache read/write token counts for N>=5 fork vs N>=5 fresh spawns from one parent (prefix above the provider minimum) on one explicit-cache and one implicit-cache provider, with variance and cost; prefix identity checked before the paid call with K2's chunk-list comparison",none (F20 mechanism VERIFIED; cost effect vendor-claim),"W1 note; design and prediction in docs/design/K2_context_compaction.md §8.6 and F17 (fork reads about stable+context+history tiers; fresh child of the same plan reads about the stable tier only)",open
OBS-H1-002,"Does a hosted participant keep deployment facts after automatic (not manual) compaction, and is the automatic compaction visible to the host (SDK compact_boundary; Codex contextCompaction item; ACP)? (superseding row: re-owned from 'E3 (with K2)' to E3, which owns the Harbor-sized task and the paid leg; K2 contributed the probe design)",E3,A task long enough to trigger automatic compaction,"Measured runs N>=3 per first-class participant: fact and constraint seeds delivered at start through the REQ-POS-1307 channel, a fact-recall or use check after the compaction event, arms with and without host re-delivery after the detected compaction, detection latency and compaction-turn usage recorded",REQ-HST-142 acceptance,"docs/design/E3_*.md; probe design in docs/design/K2_context_compaction.md §8.6 and §5.5",open
OBS-K2-001,"After a forced compaction, do agents keep seeded constraints, facts, handle references and progress, per compaction chain (state block on and off), on at least one cheap model?",E2 (with E3),When the probe kit and one paid allocation exist (C1),"Live runs N>=3 per seed type and chain level with deterministic checkers over effects and outputs; not-scorable counted separately; cost per cell",REQ-KRN-541; H-K2-1 and H-K2-3; AC-K2-14,E2 note,open
OBS-K2-002,"Do K4's cache markers at K2's boundaries B1-B3 produce cache reads covering at least the stable and context tiers on two consecutive steps (Anthropic explicit; OpenAI GPT-5.6+ explicit or implicit)?",K4 follow-up with L7 (live smoke),Before C0 live acceptance,"Live smoke: two consecutive steps per provider, cacheRead and cacheWrite from UsageRecord, N>=3",REQ-KRN-505; AC-K2-4,L7 live-leg plan,open
OBS-K2-003,"How large do summaries grow across repeated incremental compactions with a real summariser, and does the cap and replace rule bound them?",E2,C1 (needs a paid summariser),"Summary tokens per update over runs with at least 4 compactions, N>=3 per template, with and without the cap",REQ-KRN-524; F6,E2 note,open
OBS-K2-004,"What is the error of the trigger estimator (reported input tokens plus local estimates of appended chunks) against provider counts, per dialect?",T3,When T3 starts,"Local and live comparison over recorded runs: estimate vs reported input tokens per step, error distribution and the declared bound",REQ-KRN-508; REQ-KRN-518,T3 note,open
OBS-K2-005,"Does Anthropic threshold compaction with pause_after_compaction let the host append the state block and continue within the same step, and what does usage.iterations report?",K4 follow-up (tiny paid leg) or E3,Before the C1 provider-native component ships,"Live run on one cheap Anthropic model with a forced trigger at the 50,000-token minimum: compaction stop observed, state block appended, continuation succeeds; iterations usage recorded; N>=3",REQ-KRN-526; AC-K2-11,provider-native component kit,open
OBS-K2-006,"Do the ledger-derived regression sensors (redundant reads, repeated failures, re-opened todo items, handle dereferences) predict task failure after compaction?",E2,After the S-d experiment,"Correlation of per-epoch sensor rates with task outcome across S-d cells, with the analysis E2 specifies",REQ-KRN-542; H-K2-1,E2 note,open
```

**resource-log.csv**
```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K2,elapsed_minutes,46,,actual,"K2 worker wall clock from brief read 2026-10-22T22:38:05Z to closing checks about 2026-10-22T23:24Z per docs/planning/work/K2/progress.md: accepted-note anchors 22:38-22:45Z, code reads at four pins 22:45-22:49Z, eight web fetches 22:49-22:50Z, spike build and runs 22:56-23:00Z, note writing to the end; no subagents",2026-10-22T23:24:00Z
K2,inference_usd,,USD,not-measured,"K2 worker session; no paid API calls; host model inference not metered; blank is unknown, never zero",2026-10-22T23:24:00Z
K2,sandbox_usd,0,USD,actual,"K2 spike state-preservation: local Node fixture only, no model calls and no paid services; cost 0 local",2026-10-22T23:00:35Z
```
