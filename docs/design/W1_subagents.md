# W1 — Subagents as processes

**Stream:** W · **Kind:** design
**Researched:** 2026-10-26
**Author:** W1 worker (wave 3, `synthesize-spec mode=run`, fresh context; Opus 5.5 XHigh per Q-38)
**Ledger rows covered:** W1
**Allocated REQ range:** REQ-ORC-100 … REQ-ORC-199
**Pins:**
- Code read at A2 pins (shared partial clones under `~/heniochos-audits/`; HEAD checked equal to the manifest pin before any read at 2026-10-26T02:58:11Z; files read in the checked-out tree, one at a time, with no tree-wide search):
  - `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017; clone `~/heniochos-audits/openai__codex`): `codex-rs/core/src/tools/handlers/multi_agents_v2/spawn.rs` (whole), `codex-rs/core/src/thread_spawn.rs` (whole), `codex-rs/core/src/agent/child_config.rs` L1–205 and L286–325.
  - `deepseek-ai/deepseek-harness@687f282e8625c6b8d11ff58211a90524be2e4317` (A2 PIN-003; clone `~/heniochos-audits/deepseek-ai__deepseek-harness`): `packages/subagent/subagent-spawn-in-process/src/index.ts` (whole), `packages/subagent/subagent-fork-in-process/src/index.ts` (whole), `packages/subagent/subagent/src/child-agent.ts` L118–197 and L236–285, `…/manager.ts` L376–470, `…/catalog.ts` L139–164.
  - `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f` (A2 PIN-001; clone `~/heniochos-audits/mastra-ai__mastra`): `packages/core/src/background-tasks/types.ts` L1–100 and L183–352; directory listing of `packages/core/src/signals/`; a grep of `background-tasks/manager.ts` for budget terms.
  - `openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6` (A2 PIN-016; clone `~/heniochos-audits/openai__openai-agents-js`): `packages/agents-core/src/agent.ts` L740–775, `packages/agents-core/src/handoff.ts` L140–175.
  - `QwenLM/qwen-code@82bd240ad0d3` (A2 PIN-009) and every other product are cited through the accepted note that read them, at that note's pin; no new pin is proposed.
- Web sources fetched by this unit (raw downloads with sha256 in `docs/planning/work/W1/fetch/fetch-log.txt`; new `SRC-W1-nnn` rows): Anthropic "Prompt caching" (`https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md`, 2026-10-26T03:01:03Z, sha256 `877d675a…`); Anthropic "Pricing" (`https://platform.claude.com/docs/en/about-claude/pricing.md`, 2026-10-26T03:01:03Z, sha256 `f71573e3…`); OpenAI "Prompt caching" guide (`https://developers.openai.com/api/docs/guides/prompt-caching.md`, 2026-10-26T03:01:03Z, sha256 `5ef36de7…`); OpenAI "Pricing" (`https://developers.openai.com/api/docs/pricing`, 2026-10-26T03:01:04Z, sha256 `7f26b409…`). The pages carry no version stamp.
- Measurement: `docs/design/W1_artifacts/spike-fork-cache.md` (spike tree `spikes/W1-fork-cache/`; paid, Anthropic `claude-haiku-5-5` and OpenAI `gpt-5-nano`, under the coordinator-approved reserve draw of at most USD 1.00).
- Accepted notes read at the anchors cited (no whole-note reads): K1, K2, K3, K7, R2, R3, S3, U1, U4, T1, A3, P2, P4, P4r1, P5, P6, P9. Registers: `findings.csv` (last row per id for the 17 routed findings), `observation-obligations.csv` (OBS-P4-002), `docs/planning/reviews/Q33_completeness_check.md` (W1 row).
- Program files: `docs/1_meta_plan.md` §5 row 22 and §8; `docs/research/CONVENTIONS.md` (whole); `docs/planning/DECISIONS.md` Q-17, Q-20, Q-21 (G1-3, G1-4, G1-6), Q-24, Q-41, Q-46, Q-48; `docs/planning/units.json` (W1 row); `docs/OUTLINE_TRACE.md` row OL-010; the A2 spike templates and K4's spike sheet (request shapes and price rows).

**Confidence overall:** medium-high for the shape of the contracts. They compose accepted designs (K1's carve and cancel rules, S3's `derive`, R2's run header, R3's effect lifecycle, K2's fork rule) that this note extends rather than replaces, and code reads at four A2 pins close most of the W1 row of the Q-33 record (Mastra's signals and agent controller were not read). Medium for the defaults (fan-out, depth, concurrency), which are uncalibrated derivations handed to E2. The fork-cache economics rest on this unit's own paid measurement (§11, F6), small-N on two cheap models, so they support the design direction and cannot justify a C0 commitment.

---

## 0. Scope, method and how to read this

- **Unit.** W1 designs the A3 part `subagents` (Coordination plane; `docs/design/A3_artifacts/parts.csv` row `subagents`: "Spawn; isolate and merge child runs with attenuated authority and budget; parent links. A child run may execute in-process"; tier C1; meta-plan §5 row 22). It owns four things: (A) the **child run** and its ledger shape, which is the unit's acceptance item; (B) **spawn**: the `Spawner` seam, the spawn modes and the model-facing spawn tools; (C) **isolate**: how context, authority, budget, sandbox and process placement apply to a child; (D) **merge**: result contracts, join, background children and handoffs. It also gives the subagent lifecycle (§7), the budget, fan-out and overhead design (§8, brief question 2), the answers to open questions addressed to W1 (§9), the dispositions of 17 routed findings (§10) and the fork-cache measurement owed under OBS-P4-002 (§11).
- **Not W1's.** The derivation rule itself (S3 `derive`, accepted; W1 adopts it), the budget guard and meter (K1 semantics, T3 accounting), effect lifecycle and recovery (R3), fork folding and replay (R4), the run header envelope (R2), context assembly (K2), workflows across runs (W2), fleets (W3), peer coordination and shared state (W4), hosting adapters (H1), approval channels and UX (S7), injection defence (S5). Each is named where W1's contracts touch it.
- **Method.** Design synthesis over accepted notes at their anchors; four targeted code reads at A2 pins for the W1 rows of the Q-33 record (Codex child-policy inheritance, DeepSeek Harness spawn and fork persistence and parent links, Mastra background tasks) and for the handoff question (OpenAI Agents JS); four vendor pages for the cache mechanics and prices; one paid spike for OBS-P4-002. No subagent fan-out was available in this session (no agent-spawning tool was offered), so every read is this worker's own. Read log and stamps: `docs/planning/work/W1/progress.md`.
- **Vocabulary.** A3's glossary throughout: *run ⊃ turn ⊃ step*; *subagent* = "a child run started through `Spawner` with attenuated capabilities and budget" (A3 §7.1); *execution envelope*; *participant*; *effect*. This note adds: a **child** is any run whose header names a parent run; its **spawn effect** is the parent's effect that created it; its **carve** is the budget vector reserved for it from the parent's remainder; its **derivation** is S3's record of its grants; its **placement** is where its driver runs; its **delivery** is how its result reaches the parent (`await`, `background`, `transfer`).
- **Reading order.** §1 answers in brief. §2 carries findings F1–F15. §3–§6 are the four owned parts, each with the CONVENTIONS §3 body. §7 is the lifecycle. §8 answers brief question 2. §9–§11 answer routed questions, findings and the obligation. Closing sections follow CONVENTIONS §6.
- **Confidentiality.** No proprietary prior-project material was used. Every lesson rests on a public source or a written derivation.

## 1. Summary

1. **A child run is an ordinary run (§3; acceptance).** Every subagent, of every kind, is a ledger run with its own run id, fence and header. Its `ledger.run.created` names `parent: { runId }` (R2's existing field) and carries `causes: [<the parent's subagents.child.spawned event>]`; a fork also sets `forkOf`. A W1 header event, `subagents.child.bound`, records mode, depth, root, carve, derivation, placement, delivery and the result contract before the child's first model call. On the parent side, the spawn is an ordinary effect (`effects.effect.intended` with the spawn directive, an `authority.decision.recorded`, S3's `authority.grant.issued` for the derivation, `subagents.child.spawned`, then `effects.effect.accepted{handle: childRunId}`), and the join is `subagents.child.joined`. Fork, fresh, background, handoff-transfer and hosted-participant children all satisfy this with no new entity kind (F1, F10).
2. **Spawn (§4).** One seam, `Spawner.spawn(request) → ChildHandle`, used by the kernel's `spawn` directive, by the model-facing tool family `heniochos.subagents.*` and by a hand-rolled loop alike. Every spawn is an effect of class `irreversible` with a ledger probe ("does run `childRunId` exist?") and a durable handle, so a crash yields at most one child per spawn (F12; answers R3 open question 12, K3 open question 14, T1 open question 2). The model may spawn only definitions its own definition lists under `children`, by digest (G1-6).
3. **Isolate (§5).** Context: `fresh` (the child's own plan and task only, the default) or `fork` (the parent's recorded chunks up to the spawning step, byte-identical, so the provider cache applies; tool declarations stay identical while grants narrow at execution) (F4, F5). Authority: S3's `derive` is adopted unchanged (containment, more restrictive mode, inherited floor and forbids, omitted means none, recorded in the parent before the child starts, cascading revocation, asks routed to the parent's channel tagged with the child id, background and unattended children default to deny) (F2). Budget: carved with reservation from the parent's remainder on every dimension, never growing (F3, F11). Sandbox: on and fail-closed for every child that can execute (Q-41). Placement: `shared-process`, `process`, `sandbox`, `remote`; hosted-participant children always run in a box (F13). Erasure: every child inherits the parent's conversation scope by default (Q-48 decision with reasons, F10).
4. **Merge (§6).** A child finishes only through an explicit, schema-validated completion; silence is a typed error. The parent receives a typed `ChildResult` (terminal outcome with cause, validated result by reference, a receipt of the child's settled and unresolved effects, usage, handles), labelled untrusted (F8). `await` children settle the spawn effect at their terminal outcome; `background` children settle it at start with a receipt, report completion as a coordination fact at the parent's next step boundary, are bounded by the parent run and are cancelled when it ends (F7). An OpenAI-style handoff is a participant switch inside one run when the targets are declared by the run's own definition and share its authority and budget; otherwise it is a child run with `transfer` delivery (F9; answers A3 open question 6).
5. **Lifecycle (§7).** A child handle moves `requested → decided → derived → created → running ⇄ awaiting_decision → terminal → joined`, with `abandoned` and `refused` exits; cancellation runs bottom-up, each child's compensation before its parent's (FND-K1-009, FND-R3-008).
6. **Budgets, fan-out and overhead (§8).** Carve-on-spawn reserves the carve; child spend is metered live on every child append and recorded durably on the parent at its next commit group; the unused carve is released at the child's end. Because `spawns` and `recursion_depth` are carved like every other dimension, the root's ceilings bound the whole tree. A new guard `maxConcurrentChildren` bounds live fan-out. Overhead is measured from ledger facts: spawn latency, the child's first-call uncached and cache-write tokens, delegation tokens in the parent, ledger events per child, and placement start-up (F11).
7. **Fork-cache measurement (§11, F6).** On Anthropic `claude-haiku-5-5`, 5 of 5 forks read the parent's whole prefix (9,588–9,616 of 9,620 tokens) and 5 of 5 fresh children read the stable tier only (7,332 of 7,925); on OpenAI `gpt-5-nano`, 9 of 10 forks read 5,248–5,376 of 5,530 and 9 of 10 fresh children 4,096 of 4,370. First-call cost: Anthropic fork 0.66× fresh and about a tenth of an uncached fork; OpenAI fork about 1.0× fresh at the median, 0.15× an uncached fork. 39 calls cost 0.006242 USD (estimate at list price). OBS-P4-002 is satisfied.
8. **Outputs.** 15 findings (F1–F15), REQ-ORC-100 … REQ-ORC-140, 17 routed-finding dispositions, OBS-P4-002 read out, three new observation obligations, no operator ruling needed.

## 2. Evidence findings

Read windows (Q-30, from WIP heartbeats): accepted notes 2026-10-26T02:53:51Z–02:57:53Z; pinned code 2026-10-26T02:58:11Z–03:00:56Z. Web fetches and the measurement carry their own single-point stamps. Code-level claims about products not read here are cited through the accepted note that read them, at that note's A2 pin.

### F1 — Shipped harnesses make a child a separate session or thread with a parent link, but only some make the link durable on both sides, and one exempts turn-scoped children from persistence

**Claim:** DeepSeek Harness records the link on both sides: every in-process child session's durable creation metadata carries `parentSession` (the parent's session id), `isSeeded`, `origin: 'subagent'` and `delegationDepth`, and a continuable child is also announced in the parent's own log as a `subagent/catalog` event. Persistence is mandatory for continuable children (`requirePersistence` fails loud) but optional for `delivery === 'caller'` children, which are persisted only if a persistence backend happens to be loaded. Codex records the parent thread id and the spawn depth in the child's session source. Claude's SDK documents isolated subagent conversations (docs-only), and Pydantic's delegate is a fresh run without a separate run record.
**Status:** VERIFIED (DeepSeek Harness and Codex at their pins; Claude docs-only via P6; Pydantic via P5)
**Evidence class:** inspected-code; official-docs (via P6)
**Evidence:**
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/child-agent.ts#L121-L154` (`childSessionMeta`: `parentSession: parentHeader.id`, `isSeeded`, `origin: 'subagent'`, "Durable: the recursion budget must survive persistence and resume").
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/manager.ts#L379-L387` (`const persistence = spec.delivery === 'caller' ? this.ctx.get('sessionPersistence') : this.requirePersistence()`) and `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/manager.ts#L437-L469` (the child is materialized with that metadata; the parent then calls `establishCatalogChild(parent.session, childHeader, descriptor)`).
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/catalog.ts#L139-L151` (`parent.append('subagent/catalog', { version, childId, childCreatedAt, mode, label })`).
- `openai/codex@c465563aa962:codex-rs/core/src/thread_spawn.rs#L98-L111` (`SessionSource::SubAgent(SubAgentSource::ThreadSpawn { parent_thread_id, depth: next_thread_spawn_depth(...), agent_path, … })`) and `openai/codex@c465563aa962:codex-rs/core/src/thread_spawn.rs#L137-L161` (spawn options carry `parent_thread_id`, `parent_turn_id`, `root_turn_id`, the fork's parent spawn call id and inherited environments).
- P6 F32 (Claude subagents "run in its own conversation", final message only; docs-only); P5 F11 (Pydantic: a fresh isolated run, no separate child record; REQ-POS-510).
**Retrieved:** 2026-10-26T02:58:11Z–03:00:56Z (code); notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** The `caller` exemption is a deliberate trade: a turn-scoped child whose result is folded into the parent's tool result loses little if it is not replayable. It still loses the child's effects and usage as separate facts, which is what evals and audits need. Codex persists rollouts per thread (P6 F21), so its child is durable, but without fsync on append.
**Implication for the spec:** Every Heniochos child is a durable ledger run with both links (child → parent in its header, parent → child as a spawn event), with no exemption for turn-scoped or in-process children (§3; REQ-ORC-100 … REQ-ORC-103). This answers P2 open question 3 and closes the DeepSeek Harness part of the Q-33 W1 row.
**Outline delta:** EXTENDS OL-010 (multi-agent orchestration on the one record); CONFIRMS A3 REQ-ARCH-115.

### F2 — Child authority as shipped: Codex copies the parent's live policy into every child and re-imposes it after role layering; DeepSeek Harness pins children's approval policy to "never" and records the delegated policy in the child's own log

**Claim:** Codex builds a child's configuration from the parent's effective configuration and then copies the live turn's approval policy, approvals reviewer, working directory and permission profile onto it. It applies these runtime overrides last, after any role, so a role can neither widen nor narrow the child's sandbox and approval policy. It also copies the parent's configured token budget setting, but carves nothing. DeepSeek Harness captures the parent's explicit sandbox override synchronously before the first await ("a later parent switch belongs to the parent's future"), pins the child's approval policy to `'never'` whatever the parent's, appends both to the child's own log as `source: 'delegation'` events "so the child's effective policy is reconstructable from its log alone", and tells the child that approval-requiring operations are rejected automatically. Kilo intersects the sandbox and merges deny rules (P4r1 F17, F18), Gemini CLI gives an omitted `tools` list every parent tool (P4 F25), and Hermes narrows by an in-process dispatch whitelist (P9 F2).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/core/src/agent/child_config.rs#L52-L86` (`prepare_agent_spawn_config`: base config, model overrides, role, service tier, then `apply_spawn_agent_runtime_overrides` at the end).
- `openai/codex@c465563aa962:codex-rs/core/src/agent/child_config.rs#L103-L122` ("starts from the parent's effective config … plus the turn's runtime approval policy, sandbox, and cwd") and `openai/codex@c465563aa962:codex-rs/core/src/agent/child_config.rs#L132-L165` (`config.token_budget = turn.configured_token_budget.clone()`; runtime overrides applied).
- `openai/codex@c465563aa962:codex-rs/core/src/agent/child_config.rs#L175-L202` ("leaving them stale can make a child agent disagree with its parent about approval policy, cwd, or sandboxing"; copies `approval_policy`, `approvals_reviewer`, `cwd`, and the permission profile from the parent's session snapshot).
- `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/child-agent.ts#L237-L255` (`captureDelegatedPolicyOverrides`, `approvalPolicy: … 'never'`) and `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/child-agent.ts#L257-L279` (`appendDelegatedPolicyOverrides` into the child's own log) and `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent/src/child-agent.ts#L166-L175` (`SUBAGENT_DELEGATION_CONTEXT`: "operations that require approval are rejected automatically").
- P4r1 F17, F18; P4 F25 (CONTRADICTED docs); P9 F2, F10.
**Retrieved:** 2026-10-26T02:58:11Z–03:00:56Z (code); notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Copying is safe when the child does exactly the parent's job; it is the wrong default for a child that should hold less (a reviewer, a quarantined reader), which is why S3 derives by containment. DeepSeek Harness's "never" pin makes children safe but starves any child whose work needs one approval; S3 instead routes child asks to the parent's channel when the child is attended.
**Implication for the spec:** W1 adopts S3's `derive` unchanged (§5.3). Two shipped mechanisms are worth keeping: capture the parent's authority synchronously at the spawn decision (a later parent change belongs to the parent), and record the child's effective authority in the child's own ledger header so it is reconstructable from the child alone (S3's `authority.grants.bound{derivation}`). Closes the Codex part of the Q-33 W1 row (P6 F24 counter-evidence).
**Outline delta:** CONFIRMS meta-plan §5 row 22 (attenuation is implementable); EXTENDS P6 F24 (Codex children inherit the parent's live policy by copy).

### F3 — No audited host carves child budgets; the shipped bounds are depth and concurrency, shared counters, a USD cap after each response, or independent nested ceilings

**Claim:** Pydantic forwards the parent's usage counter to children so limits span the tree, with depth 3 (P5 F11). The Claude Agent SDK's USD budget covers subagents, is checked after each response, blocks new subagents and stops running background ones (P6 F27, docs-only). Agents JS nests `asTool` runs with their own turn ceiling, so a parent at 10 turns can spend 100 (P6 F10). Codex caps depth at 1 and threads at 6 (V1) or 4 concurrent (V2), with a shared budget only under development (P6 F24). DeepSeek Harness bounds depth 1 and 8 active children (P2 F17). Hermes runs 10 concurrent children at depth 1 with a 250-iteration child budget and no wall clock (P9 F10). Kilo passes no budget to Task children or Agent Manager sessions (P4r1 F17, F18). goose's subagent turn limit fell back from 25 to the global 1,000 (P9 §4.4 D9). Mastra's background tasks bound concurrency (global 10, per agent 5), time (5 minutes) and retries (0), with a queue, reject or run-inline backpressure choice, and carry no spend budget.
**Status:** VERIFIED (each mechanism verified in the cited note or at the pin)
**Evidence class:** inspected-code (via notes and at the pin); official-docs (Claude, docs-only)
**Evidence:** `mastra-ai/mastra@bb9afad45846:packages/core/src/background-tasks/types.ts#L183-L216` (`globalConcurrency` 10, `perAgentConcurrency` 5, `backpressure: 'queue' | 'reject' | 'fallback-sync'`, `defaultTimeoutMs` 300 000), `mastra-ai/mastra@bb9afad45846:packages/core/src/background-tasks/types.ts#L217-L237` (`leaseDurationMs` 30 000, renewed at a third) and `mastra-ai/mastra@bb9afad45846:packages/core/src/background-tasks/types.ts#L238-L263` (`waitTimeoutMs`, idle timeout); the grep of `background-tasks/manager.ts` found "budget" only for the graceful-shutdown and retry budgets (local-measurement, `grep -n 'budget\|maxCost\|tokenLimit' packages/core/src/background-tasks/manager.ts`, 2026-10-26T02:59:30Z); P5 F11; P6 F10, F24, F27; P2 F17; P9 F10, §4.4 D9, F20; P4r1 F17, F18; K1 F6.
**Retrieved:** 2026-10-26T02:58:11Z–03:00:56Z (code); notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** A shared counter (Pydantic) is simpler and wastes nothing: no carve sits unused. Its cost is that one child can consume the whole remainder and concurrent siblings race, which carving prevents.
**Implication for the spec:** Carve with reservation on every K1 dimension, including `spawns` and `recursion_depth`, plus a concurrency guard (§8; REQ-ORC-120 … REQ-ORC-126). Mastra's backpressure choice becomes the spawn admission policy when the concurrency guard is full.
**Outline delta:** EXTENDS OL-033 (budget propagation) and K1 F6 with the background-task bounds.

### F4 — Forks share the cache only by reusing the parent's exact rendered prefix; shipped forks differ on where the fork point sits and on how authority narrows

**Claim:** Qwen Code's fork reuses the parent's exact rendered system instruction, history and byte-identical tool declarations and narrows execution through a separate allowlist; nested forks are refused through an in-process marker (P4 F20). DeepSeek Harness's fork seeds the child with the parent's log up to and including the last `turn/end`, because "the current tool-call turn is unbalanced and cannot be replayed", and captures that prefix once at creation so a cold resume replays it rather than re-forking newer history. Codex V2 forks the full history by default (`fork_turns` `all`; legacy counts accepted but ignored). Deep Agents' fork mode is experimental (P5 F16); Letta's `fork` inherits the full conversation and all tools (P9 F20); Hermes's review fork advertises the parent's exact tools for cache parity and dispatches a whitelist (P9 F2); Claude's subagents start fresh "unless it is a fork" (P6 F32).
**Status:** VERIFIED (DeepSeek Harness and Codex at their pins; the rest via notes)
**Evidence class:** inspected-code
**Evidence:** `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-fork-in-process/src/index.ts#L38-L53` (completed-turn prefix) and `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-fork-in-process/src/index.ts#L60-L78` (captured once; "part of the child's own durable transcript"); `deepseek-ai/deepseek-harness@687f282e8625:packages/subagent/subagent-spawn-in-process/src/index.ts#L38-L55` (spawn: "a spawned child starts fresh — it never sees the parent conversation"); `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_v2/spawn.rs#L213-L239` (`fork_turns` default `all`; `none`; counts accepted without limiting); P4 F20; P5 F16; P9 F2, F20; P6 F32; K2 F17 and §6.5.
**Retrieved:** 2026-10-26T02:58:11Z–03:00:56Z (code); notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Ending the prefix at the last completed turn (DeepSeek Harness) loses the in-flight turn's context; ending it at the spawning step (§5.1) keeps every completed step of the current turn and still never splits a call from its result.
**Implication for the spec:** The fork point is the parent's `ledger.step.opened` of the spawning step (exclusive), so the fork's lineage is exactly the view the parent's last request was assembled from, and the fork's first request reuses that request's recorded stable, context and history chunks by reference (K2 REQ-KRN-507). Declared tools stay identical, and grants narrow at execution (§5.1, §5.3; REQ-ORC-110 … REQ-ORC-112).
**Outline delta:** CONFIRMS P4 REQ-POS-415; EXTENDS K2 F17 with a fork-point rule.

### F5 — Provider cache mechanics bound what a fork can save: a minimum length, a lifetime counted from the request start, a lookback window, write-only-at-breakpoints, workspace isolation, and on OpenAI's earlier models implicit routing that a stable key helps

**Claim:** Anthropic: the minimum cacheable prompt is 512 tokens for Claude Haiku 5.5; the default lifetime is 5 minutes, measured from the start of the request that writes or reads the entry, refreshed on each use; writes happen only at breakpoints and the lookback finds only entries earlier requests wrote, within 20 positions; caches are isolated per workspace; a 5-minute write costs 1.25× base input, a hit 0.1×; Haiku 5.5 lists USD 0.10 input, 0.125 5-minute write, 0.01 hit and 0.50 output per million tokens; `max_tokens: 0` pre-warms a cache. OpenAI: models before GPT-5.6 (including `gpt-5-nano`) support only implicit caching, report `cached_tokens` rounded down to a multiple of 128, keep in-memory entries typically 5 to 10 minutes, route by load, a hash of the initial tokens including tool definitions, and a `prompt_cache_key` that "helps optimize cache routing", and may overflow-route above 15 requests per minute; `gpt-5-nano` lists USD 0.05 input, 0.005 cached input and 0.40 output per million.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md (fetched 2026-10-26T03:01:03Z; saved-copy L597 "512 tokens for … Claude Haiku 5.5"; L209–L211 lifetime "measured from the start of the request"; L546 "The lookback window is 20 blocks"; L563 "writes occur only at breakpoints"; L751–L754 workspace isolation; L250 the Haiku 5.5 price row; L264 write 1.25×; L893–L897 `max_tokens: 0` pre-warm); https://platform.claude.com/docs/en/about-claude/pricing.md (fetched 2026-10-26T03:01:03Z; saved-copy L34, the same Haiku 5.5 row); https://developers.openai.com/api/docs/guides/prompt-caching.md (fetched 2026-10-26T03:01:03Z; saved-copy L119–L123 implicit only and the 128 rounding; L268 the 15-requests-per-minute overflow; L272–L276 routing inputs; L288 stable key on models before GPT-5.6; L305–L313 the model table); https://developers.openai.com/api/docs/pricing (fetched 2026-10-26T03:01:04Z; the `gpt-5-nano` standard-tier row 0.05 / 0.005 / 0.40).
**Retrieved:** 2026-10-26T03:01:03Z (Anthropic pages and OpenAI guide); 2026-10-26T03:01:04Z (OpenAI pricing)
**Counter-evidence:** None of the pages carries a version stamp, and they change often (K2 F3 counter-evidence). OpenAI promises no hit (K4 measured 8 of 9 pairs hitting, K2 F3).
**Implication for the spec:** A fork pays off only when its first call starts within the parent's cache lifetime; a background fork queued behind a concurrency limit may miss, so the spawn record carries the fork's queue delay and the measured cache read (§8.4). Children in one conversation use one cache key (the conversation id) on providers that route by key, and the same provider workspace (§5.1). A fan-out above about 15 child calls per minute on OpenAI's earlier models may lose hits to overflow routing (OBS-W1-003).
**Outline delta:** EXTENDS K2 F3 (lifetime from request start; pre-warm; Haiku 5.5 minimum).

### F6 — Measured: forks read the parent's whole prefix from the provider cache on both providers, while fresh children of the same plan read only the stable tier

**Claim:** With the fork's first request built from the parent's recorded chunks (identity checked before any paid call), every Anthropic fork read the parent's whole prefix (9,588–9,616 of 9,620 input tokens, 5 of 5) and every fresh child of the same plan read only the stable tier (7,332 of 7,925, 5 of 5); on OpenAI `gpt-5-nano`, forks read 5,248–5,376 of 5,530 tokens in 9 of 10 calls and fresh children 4,096 of 4,370 in 9 of 10, with one random miss in each arm. A one-word change in one tool declaration read nothing on either provider. At list prices, an Anthropic fork's first call cost 0.66× a fresh child's (0.0000992 against 0.0001493 USD) and about a tenth of the same fork uncached; on OpenAI the medians were equal (0.0000422 against 0.0000418), and a hit saved 85 % against a miss.
**Status:** VERIFIED (measured; small N, two cheap models; `provisional` for any C0 cost commitment)
**Evidence class:** measured-spike
**Evidence:** `docs/design/W1_artifacts/spike-fork-cache.md` §6–§11 (runs `anthropic-20261026T032048Z`, `openai-20261026T032128Z`, `openai-20261026T032209Z`; 39 calls, all HTTP 200; spend 0.006242 USD estimated at list price).
**Retrieved:** 2026-10-26T03:20:48Z (Anthropic run); 2026-10-26T03:21:28Z and 2026-10-26T03:22:09Z (OpenAI runs)
**Counter-evidence:** The stable tier dominated these synthetic prompts (76 % of the fork's input), which understates a fork's advantage for a parent with a long history and overstates it for a child that needs little context. Identical sibling tasks let later forks also read the first fork's task. OpenAI hits are not guaranteed (two misses in twenty), and nothing beyond about 15 seconds after the parent was measured, so a queued background fork may miss (F5).
**Implication for the spec:** K2's prediction holds on both cache styles, so `fork` is a real cost option and not a vendor claim: its saving is the inherited context and history read at the cached rate instead of re-sent or re-written. Fresh children of one plan already share the stable tier, so a fork is worth choosing for the parent's context, not for the stable prefix. The cost model must treat a miss as possible on implicit-cache providers (record the measured read per child, never assume it), and the Anthropic layout writes only at breakpoints, so a fork's first request carries a breakpoint at the inherited end (FK3) (§5.1, §8.4; REQ-ORC-111, REQ-ORC-112; satisfies OBS-P4-002).
**Outline delta:** CONFIRMS P4 F20's cache-sharing mechanism with Heniochos's own measurement; CORRECTS the vendor's "forks are cheap" to "cheap relative to an uncached fork; similar to a fresh child when the stable tier dominates".

### F7 — Background children ship as tool-level tasks, remote runs or concurrent sessions; the strongest designs keep them out of model-visible state, lease them, and bound their concurrency, but none bounds their spend

**Claim:** Mastra's background tasks have a closed status set (`pending`, `running`, `suspended`, `completed`, `failed`, `cancelled`, `timed_out`), an owner lease renewed at a third of its duration with compare-and-set fencing, retries, a timeout, and a per-agent switch that disables background dispatch "when this agent is invoked as a sub-agent and the parent has wrapped the entire sub-agent invocation as the background task". Deep Agents' async subagents are remote Agent Protocol runs tracked in agent state, with check, update, cancel and list tools (P5 F17). MAF's background agents run concurrently in their own sessions with a wait-for-first tool and a 300 s default wait, and document that a child can exfiltrate delegated input or return adversarial output (P5 F36). Pydantic's background delegation returns an acceptance receipt (P5 F11). The Claude SDK's budget stops running background subagents (P6 F27). Qwen Code runs subagents in the background by default (P4 §4.2 multi-agent row); Kilo gates background Task subagents behind an experimental flag (P4r1 F18).
**Status:** VERIFIED
**Evidence class:** inspected-code (Mastra at the pin; the rest via notes); official-docs (Claude)
**Evidence:** `mastra-ai/mastra@bb9afad45846:packages/core/src/background-tasks/types.ts#L11-L48` (statuses, task fields) and `mastra-ai/mastra@bb9afad45846:packages/core/src/background-tasks/types.ts#L49-L78` (owner lease, retries, timeout, suspend payload); `mastra-ai/mastra@bb9afad45846:packages/core/src/background-tasks/types.ts#L317-L344` (`disabled` for sub-agents; per-agent concurrency and wait timeout); P5 F11, F17, F36; P6 F27; P4 §4.2; P4r1 F18.
**Retrieved:** 2026-10-26T02:58:11Z–03:00:56Z (code); notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Deep Agents' async children are rows in the parent's agent state, which makes them visible to the model and lost with the parent's state; Mastra's are tool calls, not runs, so they carry no authority or budget of their own.
**Implication for the spec:** A background child is a ledger run with a parent link, not an entry in the parent's model-visible state (P5 REQ-POS-516). Its spawn effect settles at start with a receipt; its completion reaches the parent as a coordination fact at the next step boundary; it is budget-bound by its carve, cancelled when the parent run ends, and its asks are typed denies (§6.3; REQ-ORC-130 … REQ-ORC-133). Wait-for-first and wait-for-all are tools over child handles. Child output is untrusted (S5).
**Outline delta:** EXTENDS OL-010 with a background-child contract.

### F8 — Result contracts as shipped: explicit completion with typed terminate modes, schema-validated final output, last-text-only returns, and state merges

**Claim:** Gemini CLI requires a child to call `complete_task`; stopping without it is `ERROR_NO_COMPLETE_TASK_CALL` among typed modes `ERROR | TIMEOUT | GOAL | MAX_TURNS | ABORTED` (P4 F25). goose enforces a declared response schema with a `final_output` tool that must be called alone and returns validation errors for repair (P9 F23). Deep Agents returns only the child's last non-empty AI text as one tool message, plus a merge of other state such as files (P5 F16). The Claude SDK and DeepSeek Harness's Claude Code and Codex providers return only the final message (P6 F32; P2 F18). MAF warns that a child may return adversarial output (P5 F36).
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); official-docs (Claude, docs-only)
**Evidence:** P4 F25 and REQ-POS-416; P9 F23; P5 F16, F36; P6 F32; P2 F18; K1 §6.1 (`TerminalOutcome`) and §6.3 row 37.
**Retrieved:** notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Final-text-only results hide the child's side effects from the parent's model, which then cannot know what changed in the workspace; a state merge (Deep Agents files) writes into the parent without a decision.
**Implication for the spec:** A child completes only through an explicit typed completion validated against its definition's result schema; silence is a typed error. The parent receives a typed `ChildResult` with the terminal outcome and cause, the validated result by reference, a receipt of settled and unresolved effects, usage and handles, labelled untrusted; nothing merges into the parent's workspace except as a decided effect (§6.1; REQ-ORC-134 … REQ-ORC-137).
**Outline delta:** CONFIRMS P4 REQ-POS-416.

### F9 — Agents JS distinguishes a handoff (the new agent takes over the conversation, inside one run) from an agent used as a tool (a nested run with generated input)

**Claim:** The Agents JS source says, of `asTool`: "In handoffs, the new agent receives the conversation history. In this tool, the new agent receives generated input" and "In handoffs, the new agent takes over the conversation. In this tool, the new agent is called as a tool, and the conversation is continued by the original agent." Handoffs carry an `inputFilter` over the inputs passed to the new agent and an `isEnabled` predicate. P6 F10 verified that a handoff keeps one top-level run and turn loop, while `asTool` starts a nested run with its own turn ceiling.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/agent.ts#L754-L765`; `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/handoff.ts#L149-L158`; P6 F10.
**Retrieved:** 2026-10-26T03:00:56Z (code); notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** A participant switch inside one run changes the instructions and tools mid-run, which K2's stable-tier rule allows only through a recorded prefix refresh, and which breaks the cache at the switch. A child run instead isolates authority and budget but grows depth on every hop.
**Implication for the spec:** Apply K1 §4.4's test (authority, budget and ledger stream, not shape): a handoff among targets declared by the run's own definition that share its authority and budget is a recorded participant switch inside the run; a handoff that needs other authority, budget, model provider or participant class is a child run with `transfer` delivery (§6.4; answers A3 open question 6; REQ-ORC-138).
**Outline delta:** EXTENDS A3 §4 (handoff placed by the K1 test).

### F10 — Derivation: every kind of child fits R2's existing run header, and inheriting the parent's conversation scope is the default Q-48 needs

**Claim:** R2's `RunHeader` already carries `parent?: { runId }`, `forkOf?: EventRef` and `continues?`, and its envelope carries `causes?: EventRef[]` for cross-run causal links. Fresh, fork, background, handoff-transfer and hosted-participant children are therefore all runs with a parent link (a fork adds `forkOf`), with no new entity kind; the parent → child direction is a parent-side event. Inheriting the parent's conversation, which is R2's erasure scope, is the right default under Q-48.
**Status:** VERIFIED (as a derivation over accepted notes)
**Evidence class:** derivation
**Evidence:** The argument:
1. R2 §3.3 `RunHeader` (`parent`, `forkOf` "exclusive position", `participantClass`) and `EventDraft.causes` ("cross-run causal links"); R2 §3.5 header group order; A3 §4 relations ("Child runs … are runs with a parent link … not a separate entity kind") and REQ-ARCH-115.
2. A fork reuses the parent's recorded, encrypted chunks by reference (K2 REQ-KRN-507, §6.5). Under a different scope those chunks would have to be copied and re-encrypted at spawn, or would read `erased` once the parent's scope is erased (K2 REQ-KRN-552).
3. A parent reading a child's result or spill by `QualifiedHandle` (K2 §6.3, §6.7) needs keys it already holds when the child shares its scope.
4. A child's content is derived from the parent's task and context. Erasing a conversation must erase everything derived from it; one key destruction then covers the whole tree (R2 §4.4, §7.4).
5. Q-48 requires captured content to be encrypted under its scope's key from its first write; sharing the scope keeps that true from the child's first write with no copy step.
**Retrieved:** derivation written 2026-10-26T03:08:48Z over notes read 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** A child working for a different principal or exported into a dataset needs its own scope; that is an explicit `scope: 'own'` with the copy-and-re-encrypt step at spawn (K2 REQ-KRN-552), and a different principal is a W2 or W3 run, not a child.
**Implication for the spec:** §3 (REQ-ORC-100 … REQ-ORC-104); answers R2 open question 14 (yes, with the exception above).
**Outline delta:** CONFIRMS A3 REQ-ARCH-108 and REQ-ARCH-115.

### F11 — Derivation: carving with reservation on every dimension bounds the whole tree by the root's ceilings and gives a closed overshoot bound

**Claim:** If each spawn reserves its carve from the parent's remainder (K1 §5.5 rule 2 applied to children), each child's guard enforces min(child plan, carve), and `spawns` and `recursion_depth` are carved like every other dimension, then (a) the tree's total spend on each dimension never exceeds the root's ceiling by more than the sum of one call's estimate error per concurrently running run, (b) the number of runs in the tree is bounded by the root's `spawns` plus one, and (c) depth is bounded by the root's `recursion_depth`.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** Induction on the tree. Base: a run with no children obeys its own guard (K1 REQ-KRN-113: one call's estimate error). Step: a parent's remainder is its ceiling minus its own consumption minus every outstanding carve; a child can consume at most its carve plus its own one-call error, and its descendants consume from inside its carve by the same rule; a released carve returns only what was not consumed. `spawns`: a child's carve is at most the parent's remainder minus the one spawn just used, so the sum over the tree is at most the root's ceiling. `recursion_depth`: a child's ceiling is the parent's minus one, so a run at depth d with ceiling 0 cannot spawn (K1 INV-7). Shared counters (P5 F11) satisfy (a) only for one child at a time, because concurrent siblings race on the same remainder.
**Retrieved:** derivation written 2026-10-26T03:08:48Z over notes read 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Reservation idles budget: a carve sized for the worst case blocks siblings until it is released. The `shared` carve mode (§8.1) recovers this for a single awaited child, when no sibling can race.
**Implication for the spec:** §8 (REQ-ORC-120 … REQ-ORC-125); resolves the W1 part of FND-K1-006.
**Outline delta:** EXTENDS K1 F6 (tree-wide bounds).

### F12 — Derivation: a spawn recorded as an effect of class `irreversible` with a pre-minted child run id, a ledger probe and a durable handle yields at most one child per spawn under any crash

**Claim:** If the child's run id is minted at intent time and recorded on the spawn effect's dispatch marker, child creation is R2's `createRun` with that id, the effect declares an `observe` probe "does run `childRunId` exist with `parent` = this run?" with read-your-writes consistency, and an awaited child is recorded as the effect's durable handle (R3 CG-3), then R3's recovery planner never creates a second child and never loses one.
**Status:** VERIFIED (as a derivation over R3's table)
**Evidence class:** derivation
**Evidence:** R3 §3.3 lifecycle and CG-2 ("its own commit" for `irreversible`); R3 §4.2 planner (step 1: a recorded durable handle → poll; step 4: an `irreversible` effect with a declared probe → probe; not applied → attempt n+1, still at most one application under compute fencing); R3 §4.6 (probe consistency). Crash cases: (i) before the marker: no child exists and none can (the id is not yet used); recovery dispatches once. (ii) after the marker, before the child header commits: the probe reads `not_applied`; attempt n+1 reuses the same id, so even a racing stale attempt cannot create a second child (R2 refuses a duplicate run id at `createRun`). (iii) after the header, before `accepted`: the probe reads `applied`; recovery settles with the handle and re-attaches. (iv) after `accepted`: the handle is polled. S3 §5.9 adds the authority half: the derivation is recorded once per child id and reused.
**Retrieved:** derivation written 2026-10-26T03:08:48Z over notes read 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Remote placement makes "the run exists" a cross-store question; the probe is then `eventual` and counts `not_applied` as `indeterminate` (R3 §4.6), so recovery falls back to the deadline wait of R3 §5.5.
**Implication for the spec:** §4.4 (REQ-ORC-113, REQ-ORC-114); confirms R3 open question 12's probe and K3/S3's `irreversible` class.
**Outline delta:** EXTENDS R3 §4.2 (spawn as a probed, handled effect).

### F13 — Derivation: placement is chosen by what must be isolated, not by plane; in-process attenuation is a discipline, so untrusted work needs a process under its own sandbox profile

**Claim:** A child may run in the parent's process (A3: "placement is not plane"), but in-process attenuation is a monitor rule a compromised in-process component could bypass (S3 F2 counter-evidence; F7 counter-evidence on Kilo's shared backend), whereas commands it runs are still confined by the OS sandbox (Q-41). Hence four placements: `shared-process` (trusted first-party or admitted definitions; commands sandboxed), `process` (crash and memory isolation; same trust), `sandbox` (the whole child process confined: untrusted components, quarantined children, hosted participants), `remote` (another host, through S2 or the server). Each placement other than `shared-process` crosses a process, so it needs S3's `grant-token@1`.
**Status:** VERIFIED (as a derivation)
**Evidence class:** derivation
**Evidence:** S3 F2 counter-evidence and §5.7; S3 F7 counter-evidence ("child runs that execute untrusted work are processes under their own sandbox profile (W1)"); K7 F8 and §4.4 (placement follows trust; a sandboxed child costs about 10 ms on macOS, a bare spawn about 0.5 ms, via S1 F22 and L1 F14); R2 F9 (several local writers to one SQLite store work but pay tens of milliseconds at p99); P4r1 F17 (Kilo's one shared backend shares service-closure state across worktrees); G1-4 (hosted participants run inside a Heniochos sandbox by default).
**Retrieved:** derivation written 2026-10-26T03:08:48Z over notes read 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Process placement costs start-up and serialisation; a short read-only child gains little from it. `shared-process` stays the default for first-party definitions.
**Implication for the spec:** §5.5 (REQ-ORC-116, REQ-ORC-117).
**Outline delta:** EXTENDS A3 F10 ("a child run may execute in-process") with when it must not.

### F14 — Learning workers as shipped are confined, non-delegating children whose changes land on a branch; the merge is a separate step

**Claim:** Letta's memory workers run confined in a separate process and may not launch or message agents; general subagents nest to depth 2 (P9 F20). Letta's reflection runs in a git worktree branch that the harness merges automatically by default, with an explicit mode that hands integration to the primary agent (P9 F14). Hermes's review fork dispatches only a skills and read whitelist enforced in process (P9 F2).
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes)
**Evidence:** P9 F2, F14, F20; S3 §5.6 (`review@1`).
**Retrieved:** notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** Letta's auto-merge has no evaluation gate (P9 F14), and its worker confinement falls back to unconfined when no backend exists (P9 F19).
**Implication for the spec:** A `learner` child profile: S3's `review@1` grants, no `spawn` grant (non-delegating), no messaging, `fs.write` and `state.write` scoped to a candidate branch or worktree, `sandbox` placement that refuses to start when enforcement is unavailable, and a merge that is I1's decided effect, never the child's (§5.6; REQ-ORC-118; W1 part of FND-P9-003).
**Outline delta:** EXTENDS A3 `subagents` with a learner profile.

### F15 — Defaults in this field are unreliable as evidence: some constants cite another product's source, and in-repo guides contradict the code on delegation and turn limits

**Claim:** Qwen Code comments attribute its fork cap of 200 and other constants to another product's source files (P4 §4.1, FND-P4-010). Hermes's in-repo guides state 3 children and depth 2 where the code has 10 and 1, and 500 iterations where the code is unlimited (P9 F8, F10). Gemini CLI's docs say subagents get only granted tools where the code grants all (P4 F25). goose's subagent turn limit silently became 1,000 (P9 §4.4 D9).
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes)
**Evidence:** P4 §4.1 dossier header (provenance caution); P9 F8, F10, §4.4 D9; P4 F25.
**Retrieved:** notes 2026-10-26T02:53:51Z–02:57:53Z
**Counter-evidence:** none found.
**Implication for the spec:** W1's defaults are derived and labelled uncalibrated (§8.3), never copied from a comparator's comment or guide; every effective child limit is recorded at spawn (`subagents.child.bound`), so drift between docs and behaviour is visible on the record; the conformance kit checks the documented defaults, including "omitted means none", against behaviour (REQ-ORC-126, REQ-ORC-139).
**Outline delta:** CORRECTS any use of those comments or guides as default sources.

## 3. Part W1-A — the child run and its ledger shape (acceptance)

### 3.1 Responsibility and boundary

`subagents` owns the **lineage contract**: the rule that every child is an ordinary run; what a child's header adds; the parent-side coordination kinds (R1 family 12, C1 per R2 §8.1); the lineage projection; and the cross-check that both directions of a link agree. It does not own the run header envelope or its storage (R2), grants (S3), budget accounting (K1 semantics, T3 meter), or effect states (R3). It creates child runs only through `Spawner` (§4); nothing else may create a run with a `parent`.

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| (A) The child is a sub-conversation inside the parent's run (state keys, a nested transcript) | Deep Agents sync subagents (P5 F16); Pydantic's delegate shares the parent's run machinery (P5 F11) | **Rejected.** No own authority, budget, fence or terminal outcome; evals cannot score or replay the child; fails K1 §4.4's test (authority, budget, ledger stream). |
| (B) A separate session with the link only on the child | Codex (`parent_thread_id` in the child's source, F1); DeepSeek Harness's `caller` children (F1) | **Rejected as sufficient.** The parent cannot enumerate its children from its own log, so a child created just before a parent crash is invisible to the parent's recovery; the `caller` exemption loses the child entirely when no backend is loaded. |
| (C) A new entity kind ("task", "agent thread") beside runs | Codex threads; Deep Agents async tasks in agent state (P5 F17) | **Rejected.** A3 keeps child runs as runs (REQ-ARCH-115); a second entity would split the record T1 depends on. |
| (D) **Chosen:** an ordinary run, linked in both directions (header `parent` + `causes` in the child; a spawn effect and `subagents.child.*` in the parent), with a W1 header event | F1, F10; R2 §3.3, §3.5 | **Adopted.** |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts/coordination (U1 §3.5 subpath, C1). Types only.
type SpawnMode = 'fresh' | 'seeded' | 'fork'                    // §5.1
type Delivery  = 'await' | 'background' | 'transfer'             // §6.2–§6.4
type Placement = 'shared-process' | 'process' | 'sandbox' | 'remote'   // §5.5 (S3 ChildRequest.isolation)

interface Lineage {
  parent: RunId; root: RunId; depth: number                      // root has depth 0; a child's depth = parent's + 1
  spawn: EventRef                                                // the parent's subagents.child.spawned
  spawnEffect: EffectOrdinal                                     // the parent's spawn effect (T1 nesting, R3 probe)
  forkOf?: EventRef                                              // fork mode only; equals RunHeader.forkOf
}
interface ChildBinding {                                         // body of subagents.child.bound (child header group)
  lineage: Lineage
  mode: SpawnMode; delivery: Delivery; placement: Placement
  definition: { digest: Digest; name: string }                   // the child's own definition (G1-6); its plan digest is on compose.plan.bound
  carve: BudgetVector; carveMode: 'reserved' | 'shared'          // §8.1; effectiveEnvelope on ledger.run.created = min(plan, carve)
  derivation: EventRef                                           // S3 authority.grant.issued{origin:'parent', holder: child} in the parent
  result: { schema?: Digest; completion: 'finish' | { tool: ToolId } }   // §6.1
  scope: 'inherited' | { own: ConversationId }                   // §5.4 (default 'inherited')
  limits: { recursionDepthLeft: number; spawnsLeft: number; maxConcurrentChildren: number }   // recorded for drift visibility (F15)
  attended: boolean                                              // false for background and unattended children (S3 §5.2)
  prefixReuse?: { from: EventRef; chunks: number }               // fork: the parent request whose chunks the first request reuses (K2)
  queueDelayMs?: number                                          // time spent waiting for a concurrency slot (§8.3, FK7)
  cache?: 'expected_hit' | 'expected_miss' | 'unexpected_mismatch'   // fork expectation (FK3, FK7); the measured read is on the child's first model.call.completed
}
interface ChildSummary {                                         // P-lineage row
  runId: RunId; lineage: Lineage; mode: SpawnMode; delivery: Delivery; placement: Placement
  status: RunStatus; terminal?: TerminalOutcome; usage: UsageTotals; joined: boolean
}
interface LineageReader {                                        // a projection over the ledger (R2 §6); no new store
  children(run: RunId, o?: { live?: boolean }): AsyncIterable<ChildSummary>
  ancestors(run: RunId): Promise<RunId[]>                        // up to the root
  tree(root: RunId): AsyncIterable<ChildSummary>                 // depth-first, stable order by spawn position
  verify(child: RunId): Promise<{ ok: true } | { ok: false; reason: 'no_spawn_event' | 'spawn_names_other_child' | 'parent_missing' }>
}
```

### 3.4 What a child's record looks like, for each kind of child

Every child's first commit group is R2's header group (R2 §3.5), extended by S3 and W1 in this order:
1. seq 1 `ledger.run.created`: `parent: { runId: P }`, `forkOf` (fork only), `conversationId` = the parent's (unless `scope.own`), `principal` = the parent's, `participantClass`, `effectiveEnvelope` = the per-dimension minimum of the child plan's envelope and the carve (U1 §5.1 rule 3), and envelope `causes: [P#k]`, where `P#k` is the parent's `subagents.child.spawned`.
2. seq 2 `compose.plan.bound`: the child's **own** plan digest (K7 rule 6; U1 §5.1 rule 3).
3. `authority.grants.bound{ derivation: P#j }` (S3 §5.2; `P#j` is the parent's `authority.grant.issued`).
4. `subagents.child.bound` (`ChildBinding`, **new**, W1).
5. `kernel.strategy.bound` (native kernel children only).
6. `ledger.run.started`, or the terminal `ledger.run.refused` if the child's own admission refuses (for example the sandbox probe reports none, K1 §6.3 row 25).

On the parent side, every spawn is an effect (§4.4), so the parent's stream holds, in commit order: CG-1 `effects.effect.intended{tool: 'heniochos.subagents.spawn', directive}` + `authority.decision.recorded{kind: 'spawn'}`; then one group with S3's `authority.grant.issued{origin: 'parent', holder: childRunId}` (one per derived grant), `budget.reservation.made{child, carve}`, `subagents.child.spawned` and the dispatch marker `effects.effect.dispatched{attempt, fence, childRunId}`; then, after the child's header commits, `effects.effect.accepted{handle: childRunId}` (`await`, `transfer`) or `effects.effect.settled{ok, receipt}` (`background`); during the child's life, batched `budget.child.charged` (§8.2); at its end, `subagents.child.finished`, `subagents.child.joined` when the result is consumed, `budget.reservation.released{child}` and, for `await` and `transfer`, `effects.effect.settled`.

| Kind of child | Child header (beyond the common fields) | Parent-side events | Satisfies "first-class run with parent link" because |
|---|---|---|---|
| **Fresh** (`mode: 'fresh'`, `delivery: 'await'`) | `parent`, `causes`; own plan; `ChildBinding.mode = 'fresh'` | spawn effect (intended → dispatched → accepted → settled), `child.spawned`, `child.finished`, `child.joined`, reservation made and released | own run id, fence, header, envelope, terminal outcome; links both ways |
| **Fork** (`mode: 'fork'`) | as fresh, plus `forkOf: P#s` where `P#s` is the parent's `ledger.step.opened` of the spawning step (exclusive), and `prefixReuse.from` = the parent's last `model.call.requested` | as fresh; `child.spawned.mode = 'fork'` | as fresh; R2 already models a fork as a new run with `forkOf`, so a fork child carries both links |
| **Background** (`delivery: 'background'`) | as fresh; `attended: false`, so its asks are typed denies | spawn effect settles `ok` at start with the receipt `{ childRunId }`; `child.finished` later, at the parent's next commit group after the child's terminal event; `child.joined` when the parent consumes the result | the child outlives the spawning *turn* but not the parent *run*; it is still a run with both links and its own outcome |
| **Handoff-transfer** (`delivery: 'transfer'`, usually `mode: 'seeded'`) | as fresh; `delivery = 'transfer'`; history seeded through the declared input filter (§6.4) | spawn effect accepted with the handle; the parent's turn waits; at the child's end the parent finishes with the child's result (`completed/answered`, `result` = the child's result ref) | the transferred-to agent's work is a separate run with its own plan, grants and budget |
| **Hosted-participant child** (definition kind `HostedParticipantDefinition`, G1-4) | `participantClass: 'hosted'`; the adapter writes `reported` facts (H1); `placement: 'sandbox'` always | as fresh; usage arrives as `reported` and is charged at turn granularity (K1 F15) | a hosted participant is a `Participant` like any other (K1 §3.4 item 4), so its run is an ordinary run with a parent link; the participant's own internal subagents are reported facts inside that run, not Heniochos children (§5.7) |
| In-run handoff (participant switch, §6.4) | no child run | `kernel.participant.switched` (proposed) and a `context.edit.recorded{op: 'refresh_prefix'}` | not a child: it stays inside one run by design |

### 3.5 Standalone-adoption story (a hand-rolled loop adopts child runs without the kernel)

The minimum is `ledger` plus `subagents`; `budget`, `authority` and `effects` are optional and each adds its guarantee when present.

```ts
const ledger = await openLedger({ store: sqliteStore({ path }) })
const parent = await ledger.createRun({ conversationId, principal, participantClass: 'native', specVersion: 'heniochos/ledger@1',
                                         effectiveEnvelope: 'absent', start: 'started' })
const spawner = createSpawner({}, { ledger, writer: parent,                   // required
  guard: myGuardOrUndefined, authority: myAuthorityOrUndefined, effects: myGateOrUndefined,   // optional parts
  resolve: (d) => myChildDefinitions(d),                                        // a plain map works without compose
  start: (spec, env, placement) => myLoopAsParticipant(spec, env) })            // any Participant: a hand-rolled loop, the kernel, an H1 adapter
const child = await spawner.spawn({ definition: { name: 'reviewer' }, task: { bytes: utf8('Review src/'), mediaType: 'text/plain' },
                                    mode: 'fresh', delivery: 'await', carve: { steps: 20, cost_usd: 0.20 } }, {})
if ('refused' in child) handle(child)                                           // typed SpawnRefusal (§4.3)
const r = await child.result                                                    // ChildResult (§6.1); never rejects for run-level reasons
```

Without `effects`, the spawn is recorded as `subagents.child.spawned` plus the child's header (both links), without the R3 probe; without `guard`, the child's `effectiveEnvelope` is `'absent'` and the carve is recorded as requested but not enforced; without `authority`, the child receives no `DecisionPoint` and therefore cannot run any effect through Heniochos (its loop may still use its own tools, exactly as a hand-rolled parent does). The acceptance item holds in every configuration, because it rests only on the ledger. The conformance kit runs this example without the kernel (REQ-ORC-105).

### 3.6 Data model and ledger events

| Kind (owner `subagents` unless noted) | Where | When | Key payload | Durability / retention | Tier |
|---|---|---|---|---|---|
| `subagents.child.bound` (**new**) | child header group | after `authority.grants.bound` | `ChildBinding` | dur / audit | C1 |
| `subagents.child.spawned` (K1 §7.1) | parent, in the dispatch group | before `createRun(child)` | `childRunId`, `mode`, `delivery`, `placement`, `definition` digest, `requestDigest`, `carve`, `derivation` ref, `depth`; `scope.effect` = the spawn effect, `scope.childRunId` | dur / audit | C1 |
| `subagents.child.finished` (**new**) | parent | the parent's next commit group after the child's terminal event (immediately for `await`) | `childRunId`, the child's `TerminalOutcome`, terminal `EventRef`, usage totals | dur / audit | C1 |
| `subagents.child.joined` (K1 §7.1) | parent | the result is returned as a tool result, appended to context or adopted as the parent's final answer | `childRunId`, `ChildResult` by reference, `how: 'tool_result' \| 'appended' \| 'transfer'` | dur / eval | C1 |
| `subagents.child.cancel_requested` (**new**) | parent | cancellation propagation (§7.3) | `childRunId`, `by`, `graceMs` | dur / audit | C1 |
| `budget.child.charged` (**new**, owner `budget`, T3) | parent | batched at the parent's next commit group, and at the child's end | `child`, `throughSeq` (child cursor), per-dimension delta, provenance | dur / audit | C1 |
| `budget.reservation.made` / `.released` (K1) | parent | spawn / child end | `child`, `carve` / unused remainder | dur / audit | C1 |
| `kernel.participant.switched` (**new**, owner `kernel`) | the run itself | in-run handoff (§6.4) | `from`, `to` (persona ids declared in the plan), `inputFilter` | dur / eval | C1 |

`subagents.*` bodies carry metadata only: the task text, results and summaries are captured content by artifact reference under the conversation scope (R2 D7 and R2 §7). All kinds are proposals to R2's registry through X1 (R2 is accepted).

### 3.7 Producers and consumers

| Part · owner | Relation |
|---|---|
| `ledger` · R2 | creates the child run (`createRun` with `parent`, `forkOf`, `causes`); P-lineage is a projection over it |
| `subagents` · W1 | the only producer of `parent`-linked runs and of `subagents.*`; owns `LineageReader` |
| `kernel` · K1 | emits the `spawn` directive (carried on the spawn intent); applies cancellation to children (row 38); observes child outcomes (row 37) |
| `effects` · R3 | the spawn effect lifecycle, probe and handle (§4.4) |
| `authority` · S3 | `derive`, `authority.grant.issued`, `authority.grants.bound`, cascade revocation |
| `budget` · K1/T3 | `onSpawn` carve, `onChildUsage`, reservation release, `budget.child.charged` |
| `context` · K2 | fork and seeded assembly from recorded chunks (§5.1); `context.message.appended{purpose: 'child_result'}` |
| `trace` · T1 | row 25: the child's `invoke_agent` nests under the spawning `execute_tool` span via `scope.effect`; one trace per root |
| `evals`, `experiments` · E1/E2 | P-eval rolls usage up the tree by run and purpose; the terminal outcome's cause decides scorability |
| `server` · U4 | child runs are ordinary run resources (§3.9) |
| R4 recovery, R5 wake | re-attach, resume and wake through `LineageReader` (§3.8, §6.3) |

### 3.8 Failure and recovery

- **Crash during a spawn.** Covered by F12's four cases: the child run id is minted at intent time and recorded on the marker, so recovery probes for that run and either re-attaches or creates it once; the derivation is reused, never repeated (S3 §5.9).
- **Parent fence lost or parent process crashed while children run.** `shared-process` children stop with their driver (driver stop, `suspended`, K1 §6.2). `process`, `sandbox` and `remote` children keep running under their own fences. The parent's new driver re-attaches with `LineageReader.children(P, { live: true })` and resubscribes to each child from its cursor; awaited spawn effects are `accepted` with the child id as the durable handle, which R3 polls (R3 §4.2 step 1).
- **Orphans.** A parent's terminal event is appended only after every live child is terminal or has a recorded `subagents.child.cancel_requested` (§7.3). On store open, a sweep finds runs whose parent is terminal and that are not: each gets `cancel(by: 'parent')`; a child whose driver is unreachable stays non-terminal and is listed as an orphan in P-search until its driver returns or an operator closes it.
- **Lineage disagreement.** `LineageReader.verify` checks that the child's `causes` names a `subagents.child.spawned` in the parent that names the child. A mismatch is reported (`spawn_names_other_child`, `no_spawn_event`), the child gets no authority (its `authority.grants.bound` derivation would not verify either, §3.9), and P-search marks it.
- **Child refused at its own admission.** The child run exists with terminal `refused`; the parent observes it through `child.finished` like any outcome (K1 row 37), distinct from a spawn refused before any child exists (§4.3).

### 3.9 Authority and security obligations

- **A link confers nothing.** Authority comes only from the derivation; a `parent` field without a matching `authority.grant.issued` in the parent yields an empty grant set. In-process, only `Spawner` can call `createRun` with `parent`; across processes, the child presents S3's `grant-token@1`, whose caveats name the child run id and the derivation (S3 §5.7).
- **Clients cannot create children.** U4's `runs/start` refuses a `parent` field (typed `engine/child_runs_spawn_only`), because a client-created child would bypass derivation and carving. Clients see, subscribe to and cancel child runs like any run they may observe (§9.13).
- **One principal per tree.** A child's principal is its parent's; work for another principal is a W2 or W3 run, not a child.
- **The ledger stays outside every child's sandbox profile** (S3 §3.5 invariant 2), so no child can forge its parent's record.

### 3.10 Resource expectations

Per spawn, about four commit groups on the parent (decide, dispatch, accepted or settled, finish) and one header group on the child: roughly 9–12 parent events and 5–6 child events. At R2's measured 0.63 ms median per commit group on SQLite (R2 §3.10) that is about 3 ms of ledger time per spawn, and about 384 bytes per event on disk. P-lineage adds one projection row per child.

### 3.11 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-W1-1 | For each of the five kinds of child in §3.4, a fixture asserts: the child has its own run id, fence and header group in the order given; `ledger.run.created.parent` and `causes` name the parent and its `subagents.child.spawned`; that event names the child; `LineageReader.verify` passes; the child ends with exactly one terminal outcome. | fixture-verified | C1 |
| AC-W1-2 | The §3.5 hand-rolled example passes the `subagents` conformance kit with only `ledger` and `subagents` loaded, and again with `budget`, `authority` and `effects`, without importing `kernel`. | fixture-verified | C1 |
| AC-W1-3 | `runs/start` with a `parent` is refused; a run whose header claims a parent without a derivation receives no grants. | fixture-verified | C1 |
| AC-W1-4 | A parent killed during a run with one `process` child re-attaches after takeover, and the awaited spawn effect settles from the child's terminal outcome without creating a second child. | fixture-verified | C1 |
| AC-W1-5 | The live C1 leg: a real parent run spawns one fresh and one fork child against a real model and the default-on sandbox; both appear as runs with parent links in P-search and as nested `invoke_agent` spans in one trace. | live-executed | C1 |

### 3.12 Tier hypothesis, build round and theses

- **Tier.** C1 (meta-plan §5 row 22; A3 `subagents` C1). C0 already carries R2's `parent` field and K1's `spawns: 0` default, so nothing in C0 waits on W1.
- **Build round.** Round 2, after the live C0 core, with S3's `derive` (C1), K1's carve semantics and R3's probes and handles.
- **Theses.** T1 supports (children are runs on the one record); T7 supports (the acceptance item needs only `ledger` and `subagents`); see §12.

## 4. Part W1-B — spawn: the `Spawner`, the spawn modes and the spawn tools

### 4.1 Responsibility and boundary

`Spawner` (A3 §5.2 seam, refined) turns one spawn request into one child run: it resolves the child definition, asks `authority` for the spawn decision and the derivation, asks the guard for the carve, records the spawn effect, creates the child's header and starts the child through the child's `Participant`. It owns the model-facing spawn tool family (K3 open question 14) and the rule that the model may spawn only definitions its own definition declares. It does not run the child's loop (the child's `Participant` does), decide authority (S3) or meter usage (K1/T3).

### 4.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| A provider registry with one interface for in-process, forked and foreign-harness children | DeepSeek Harness `ctx.subagents` (P2 F17) | **Adopted** as the `ChildStarter` seam: native kernel, hosted adapter or hand-rolled loop, behind one `Participant.start`. |
| Free choice of child by name or prompt (the model invents a persona or reads definition files from disk) | Pydantic disk delegates from `.agents/`, `.claude/`, `.codex/` (P5 F11); Gemini remote agents from project files (P4 F26) | **Rejected.** A definition the parent's own definition does not name by digest is unknown authority (G1-6; K7 §5.4 rule 1). Repository-supplied definitions enter only through the hash-pinned trust path (P4 REQ-POS-425, S6). |
| Spawn as a plain function call outside the effect lifecycle | most harnesses (F1) | **Rejected.** A crash between "child created" and "parent recorded it" loses or duplicates children (F12). |
| A model-callable worktree fan-out with no budget | Kilo Agent Manager, 1–20 tasks per call (P4r1 F17) | **Rejected.** Fan-out is bounded by the carve, `spawns`, `maxConcurrentChildren` and the depth carve (§8). |
| **Chosen:** one `Spawner`; every spawn an effect; children named only from the parent definition's `children` list by digest; one tool family plus the K1 `spawn` directive | F1, F12; K7 §5.3 `children` | **Adopted.** |

### 4.3 Interfaces

```ts
// contracts/coordination — types; implementation in @scope/subagents (C1; depends on contracts and ledger; budget, authority, effects optional)
interface SpawnRequest {
  definition: { digest: Digest } | { name: string }   // must resolve to an entry of the parent definition's `children` (K7 §5.3), by digest at compile
  task: ContentInput | ArtifactRef                    // captured content under the conversation scope
  inputs?: JsonObject                                 // validated against the child definition's typed parameters (K7; P9 F22)
  mode?: SpawnMode                                    // default 'fresh'; 'fork' needs fork compatibility (§5.1)
  delivery?: Delivery                                 // default 'await'
  placement?: Placement                               // default from the child definition's trust (§5.5)
  carve?: Partial<BudgetVector> | 'shared'            // omitted → the fair-share default (§8.1); 'shared' only for one awaited child
  authority?: { narrow?: GrantRequest[] }             // optional further narrowing of the child definition's requests; never widening
  inputFilter?: ContextViewRef                        // seeded mode: which parent history the child sees (§5.1)
  scope?: 'inherited' | 'own'                         // default 'inherited' (§5.4)
  notify?: 'none' | 'append' | 'wake'                 // background only (§6.3); default 'none'
}
interface SpawnContext {                              // everything injected (K7 REQ-KRN-200)
  ledger: Ledger; writer: RunWriter                   // the parent's writer (required)
  guard?: ExecutionGuard; authority?: AuthorityPart; effects?: EffectGate; context?: ContextPart   // optional parts
  start: ChildStarter                                 // how a child's Participant is started
  resolve: (d: SpawnRequest['definition']) => Promise<ResolvedChild | Refusal>   // compose: the child's ResolvedPlan by digest
}
type ChildStarter = (spec: ChildRunSpec, env: RunEnv, placement: Placement) => RunHandle   // Participant.start of the native kernel, an H1 adapter, or a loop
interface ChildRunSpec extends RunSpec {              // K1 RunSpec plus lineage
  runId: RunId                                        // minted by Spawner at intent time (F12)
  header: Pick<RunHeader, 'parent' | 'forkOf' | 'conversationId' | 'principal' | 'participantClass'> & { causes: EventRef[] }
  binding: ChildBinding                               // §3.3
  plan: ResolvedPlan                                  // the child's own (U1 §5.2)
}
function createSpawner(o: SpawnerOptions, ctx: SpawnContext): Spawner
interface Spawner {
  spawn(req: SpawnRequest, by: { effect?: EffectTicket; directive?: DirectiveRef }): Promise<ChildHandle | SpawnRefusal>
  attach(child: RunId): Promise<ChildHandle>          // re-attach after the parent resumes (§3.8)
  children(o?: { live?: boolean }): AsyncIterable<ChildSummary>
}
interface ChildHandle {                               // K1 RunHandle refined for a parent's use
  readonly runId: RunId; readonly lineage: Lineage
  send(input: PrincipalInput, o: { whenBusy: 'steer' | 'follow_up'; operationId: OperationId }): Promise<Receipt>   // K1 REQ-KRN-121
  cancel(reason: string): Promise<void>               // by: 'parent'
  events(fromSeq?: Seq): AsyncIterable<LedgerEvent>
  result: Promise<ChildResult>                        // §6.1; resolves on the child's terminal outcome; never rejects for run-level reasons
}
type SpawnRefusal = { refused:
  | 'not_declared' | 'definition_invalid' | 'denied' | 'uncovered_required_grant'      // definition and authority (S3 §5.9)
  | 'budget_insufficient' | 'budget_unpriced' | 'spawns_exhausted' | 'depth_exhausted' | 'concurrency_full'   // budget and fan-out (§8)
  | 'fork_incompatible' | 'write_scope_conflict' | 'placement_unavailable' | 'participant_cannot_enforce'      // isolation (§5)
  | `_${string}`; detail: string; decision?: EventRef }
```

`SpawnRefusal` is K1's typed `spawn_refused` observation (K1 §6.3 row 39): the parent's strategy decides what to do; nothing ends the parent automatically. When the spawn came from a model tool call, the refusal is the tool's typed error result.

### 4.4 Every spawn is an effect (answers R3 open question 12, K3 open question 14 and T1 open question 2)

- **Two entry paths, one effect.** A model tool call (`spawn_agent`, below) and a host-authored K1 `spawn` directive (a `plan-execute` item, a `state-graph` node, a deterministic fan-out such as goose review's per-check children, P9 F26) both become `effects.effect.intended{ tool: 'heniochos.subagents.spawn' }`. The directive rides in the intent's payload (K1 F12). Both are decided by `authority`.
- **Class and recovery.** The declared class is `irreversible` (K3 §3.4; S3's effect-class map row `spawn`), with `idempotency: 'none'`, `boundary: 'host'` and a declared probe `{ tool: 'heniochos.subagents.exists', by: 'key', consistency: 'read-your-writes' }`, where the key is the pre-minted child run id. R3's planner then probes on doubt: *applied* settles with the handle and re-attaches; *not applied* dispatches attempt n+1 with the same child id, which `createRun` refuses to duplicate (F12). No compensation is declared: cancelling a child stops it but does not undo its effects; under `compensateOnCancel` each child compensates its own compensable effects first (§7.3).
- **Durable handle.** For `await` and `transfer`, the effect records `effects.effect.accepted{ handle: childRunId, probe: '_subagents.child' }` (R3 CG-3) once the child's header commits; the effect settles when the child's terminal outcome is observed; recovery polls the child's ledger instead of re-calling (R3 §4.2 step 1). For `background`, the effect settles `ok` at start with the receipt.
- **Timeout.** The spawn tool declares its own timeout equal to the child's carved wall-clock ceiling (K3 lets a tool declare its own within bounds), so K1's default 120 s tool timeout never kills an awaited child; the child's own guard ends it at its carve.
- **Tracing.** `subagents.child.spawned` always carries `scope.effect` = the spawn effect's ordinal, so T1's row 25 always nests the child's `invoke_agent` under the spawning `execute_tool` span (answers T1 open question 2; host-directed spawns nest under the spawn effect's span in the same way).

### 4.5 The model-facing tool family `heniochos.subagents.*` (C1)

| Tool id (surface name) | Arguments (validated; enums plan-derived) | Effect class | Capability requirement | Notes |
|---|---|---|---|---|
| `heniochos.subagents.spawn` (`spawn_agent`) | `agent`: enum of the names in the parent definition's `children`; `task`; `mode?`; `delivery?`; `inputs?` | `irreversible` + probe | `spawn{definition, requestDigest, carve, isolation}` (S3 §3.3 row 13) | the `agent` enum is rendered from the plan, so it sits in the stable tier and never changes mid-run (K2 T1); output trust `untrusted` |
| `heniochos.subagents.wait` (`wait_agents`) | `ids[]`; `mode: 'all' \| 'first'`; `timeoutMs` (bounded by the parent's turn wall) | `observe` | `spawn{op: 'control', child}` (**proposed scope fields**, §9.7) | wait-for-first after MAF (P5 F36); returns the `ChildResult` of each finished child; served on replay |
| `heniochos.subagents.status` (`agent_status`) | `id?` (all children when omitted) | `observe` | as above | returns `ChildSummary` rows |
| `heniochos.subagents.send` (`send_to_agent`) | `id`; `message`; `whenBusy: 'steer' \| 'follow_up'` | `idempotent` (`natural`, by operation id) | as above | K1 REQ-KRN-121 semantics for the child |
| `heniochos.subagents.cancel` (`cancel_agent`) | `id`; `reason` | `idempotent` (`natural`) | as above | the child ends `cancelled{by: 'parent'}` |
| `heniochos.subagents.merge` (`merge_agent_changes`) | `id` | `idempotent` (`precondition`: the parent workspace head digest) | `fs.write` over the paths the child's diff touches | `worker@1` children only (§6.2); `ask` by default (S7 decides presentation) |

Lineage is designation: every control tool accepts only ids of the calling run's own children (`LineageReader`), as DeepSeek Harness's `authorizeLineage` and Kilo's "no cross-session resume" do (P4r1 F18); a foreign id is a typed `unknown_child` error, never a lookup in someone else's tree. No tool lets the model set placement, scope, carve beyond the fair-share default, or authority beyond narrowing; those are definition or host choices.

### 4.6 Child plans and definitions (answers K7 open question 3 and U1 open question 6)

- A child's plan is compiled from its **own** definition, referenced by digest from the parent definition's `children` (K7 §5.3; G1-6). No component of the parent's plan reaches the child unless the child's definition names it (K7 rule 6), with one exception: a `fork` child is defined to run the parent's own plan (§5.1), so its plan digest equals the parent's.
- The child's `compose.plan.bound` precedes its first model call (K7 REQ-KRN-207; R2 §3.5), and its `effectiveEnvelope` is the per-dimension minimum of its plan's envelope and its carve, recorded on its `ledger.run.created` (U1 §5.1 rule 3: confirmed). The carve itself is recorded on `subagents.child.bound`.
- A definition with `children` must list each by digest at compile; `toPlan()` marks a plan `identified: false` if any listed child is unidentified (K7 §4.3), and E2 can then refuse it as a factor level.

### 4.7 Standalone-adoption story

§3.5 is the adoption example: `createSpawner` needs a ledger and a `ChildStarter`; everything else is optional. A team using another framework's loop as the child wraps it as a `Participant` (K1 §3.4) and passes it as `start`; a team whose parent loop is hand-rolled calls `spawner.spawn` from its own tool handler and passes the effect ticket if it adopted `effects`.

### 4.8 Failure and recovery

- Refusals before any child exists are typed (§4.3) and recorded on the spawn effect's settle (`denied`, or `tool_error` with the refusal code).
- A crash anywhere in the spawn is handled by F12; a child refused at its own admission is a child run with terminal `refused` (§3.8).
- A `ChildStarter` that throws after the header committed leaves a child run with no driver: the Spawner appends nothing to the child (it holds no fence there) and records the start failure on the parent; recovery resumes or cancels the child through R4's policy, with `suspended` as its state meanwhile.

### 4.9 Authority and security obligations

- The `spawn` requirement's scope carries the child definition's digest and the digest of the whole request (task, inputs, mode, delivery, placement, carve, narrowing), so an approval binds to exactly what will run (S3 §4.7).
- S3's effect-class map puts `spawn` in the `irreversible` row: its authorization is single-use and an `ask` needs at least the `principal` approval class (S3 §4.5). Whether a preset permits model-proposed spawns without asking is S7's (S3 open question 3).
- The `agent` enum and descriptions are plan-derived; nothing the model writes can add a child kind.

### 4.10 Resource expectations

Spawn overhead is the commit groups of §3.10, the pure `derive` call, one guard call, one context assembly for the child's first request and, for non-shared placements, the process and sandbox start-up of §5.5. Model cost is the child's own; the delegation itself costs the parent the tool call's tokens plus the rendered result (§8.4).

### 4.11 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-W1-6 | A model proposing `spawn_agent` with an `agent` not in its definition's `children` receives `not_declared`; a declared one runs the child whose plan digest equals that child definition's compiled plan. | fixture-verified | C1 |
| AC-W1-7 | The R3 crash matrix extended with the spawn effect: a kill at each boundary (before marker, after marker, after child header, after `accepted`) yields exactly one child and a settled spawn effect after recovery, N = 5 per cell. | fixture-verified | C1 |
| AC-W1-8 | A host-directed `spawn` directive and a model `spawn_agent` call produce the same parent-side event sequence apart from the directive's origin. | fixture-verified | C1 |
| AC-W1-9 | An awaited child running longer than K1's default tool timeout is not killed by it; it ends at its own carved wall-clock ceiling with `budget_exhausted{turn_wall_ms}` or earlier. | fixture-verified | C1 |

### 4.12 Tier hypothesis, build round and theses

C1, round 2: `Spawner`, the effect integration, `spawn_agent`, `wait_agents`, `agent_status`, `cancel_agent`, `send_to_agent`. `merge_agent_changes` is C1 with S2's worktree support. Theses: T7 supports (one seam for every child starter); T4 supports (a hosted participant is just another `ChildStarter`); see §12.

## 5. Part W1-C — isolate: context, authority, budget, sandbox and process placement

Responsibility and boundary: W1 decides *which* isolation a child gets and records it; the mechanisms belong to K2 (assembly), S3 (`derive`), K1/T3 (carve), S1/S2 (sandbox) and R2 (scopes). Alternatives for each dimension are in the tables below.

### 5.1 Context: three spawn modes

| Mode | What the child's first request contains | Plan | Cache expectation (K2 F17; measured in §11) | Precedent |
|---|---|---|---|---|
| `fresh` (default) | the child plan's stable tier, its own context tier (its instruction set and runtime snapshot, for example its own worktree root), then the task as the first user message | the child's own | reads the stable tier of its plan if any run of that plan wrote it recently (K2 B1); nothing else | DeepSeek Harness spawn (F4); Pydantic (P5 F11); Gemini (P4 F25) |
| `seeded` | the child plan's stable and context tiers, then a history tier rendered from the parent's P-transcript through a declared `inputFilter` view, then the task | the child's own | the stable tier at most; the seeded history is new bytes after a different stable tier | Agents JS handoff `inputFilter` (F9); Codex fork with a role override (F2) |
| `fork` | the parent's last request's stable, context and history chunks, reused by reference (K2 REQ-KRN-507), then the fork's task as a new user-role history item | the parent's own (a fork runs the parent's definition) | the parent's whole prefix, within the provider's lifetime | Qwen fork (P4 F20); DeepSeek Harness fork (F4); Codex `fork_turns: all` (F4) |

**Fork rules.**
- **FK1 (compatibility).** A fork runs the parent's own plan: same model binding, same rendered system prompt, same declared tool surface. A request that sets another model, definition or profile is refused `fork_incompatible`; use `seeded` instead (Qwen's guidance "Don't set `model` on a fork", P4 F20, and Codex's "Full-history forked agents inherit the parent agent type", F2, point the same way).
- **FK2 (fork point).** `forkOf` is the parent's `ledger.step.opened` of the step whose response proposed the spawn, exclusive (R2 `forkOf`; K2 §6.5 requires step boundaries). The fork's lineage is therefore exactly the view from which the parent's last request was assembled, and never splits a call from its result (F4).
- **FK3 (first request).** The fork's assembler reuses that request's recorded non-volatile chunks by reference and appends the task. Before dispatch the chunk lists are compared (K2 §3.3 "prefix stability"); a mismatch is recorded as `AssemblyRecord.prefixReuse.renderMismatch` and as `cache: 'unexpected_mismatch'` on `subagents.child.bound`, and the call proceeds. The comparison costs one list comparison and no provider call, which is why §11 could check identity before paying. On dialects that write only at breakpoints (Anthropic, F5), the fork's first request carries a breakpoint at the inherited end, the position whose entry the parent's last request is known to have written (K2's B4 guard, applied to every fork's first request), plus its own B3; the measurement used this layout (F6).
- **FK4 (declared versus granted).** The fork's declared tools equal the parent's, so the cache key holds; its grants are its derivation's, and a call to an ungranted tool gets a typed `denied` result at execution (P4 F20's split; P2 REQ-POS-210; S3 F5). The spawn tool stays declared, and a fork whose carved `recursion_depth` is 0 is denied when it calls it, durably and by authority rather than by an in-memory marker.
- **FK5 (handles).** Ordinals continue from the parent's high-water mark (K2 H6); the parent refers to the fork's spills by `QualifiedHandle` (K2 REQ-KRN-551).
- **FK6 (provider routing).** All runs of one conversation use the conversation id as `prompt_cache_key` on dialects that route by key, and the same provider credentials binding (hence the same provider workspace) as the parent, since caches do not cross workspaces or organizations (F5).
- **FK7 (timing).** A fork's queue delay (concurrency guard, §8.3) is recorded on `subagents.child.bound`; when it exceeds the capability record's cache lifetime the spawn record carries `cache: 'expected_miss'`, so cost analyses can separate the two cases (F5; K2 F17 counter-evidence).

**Fresh and seeded rules.** The context tier is the child's own (K5's instruction set for the child's workspace; the runtime snapshot names the child's sandbox and network policy); the parent's instruction files are not copied in. A `seeded` child's history passes K2's provenance labels through, so S5 sees parent-originated segments as such.

### 5.2 What a child inherits and writes back (the explicit, versioned list)

`heniochos/child-inheritance@1` (Deep Agents' explicit exclusion list as the precedent, P5 F16):

| Item | `fresh` | `seeded` | `fork` | Written back to the parent |
|---|---|---|---|---|
| Conversation (erasure) scope | inherited | inherited | inherited | — |
| Principal | inherited | inherited | inherited | — |
| Plan | own | own | parent's | — |
| Model-visible history | none | filtered view | full lineage before `forkOf` | only as `ChildResult` (§6.1) |
| Handle table | own (empty) | own (empty) | parent's at `forkOf`, ordinals continue | `QualifiedHandle`s in `ChildResult` |
| Grants | derived (§5.3) | derived | derived | none, ever |
| Budget | carved (§8.1) | carved | carved | unused carve released |
| Workspace | per placement and preset (§5.6) | as fresh | as fresh | only through a decided merge effect (§6.2) |
| Plan items, todo state, strategy state | none | none | none (strategy state is re-folded from the child's own facts) | none |
| Pending approvals, steering queue | none | none | none | — |

### 5.3 Authority: S3's `derive`, adopted (answers S3 open question 8; resolves the W1 parts of FND-S3-007, FND-P4-006, FND-P4r1-004)

W1 adopts S3 §5.2–§5.8 unchanged and fixes the W1-side choices S3 left open:

1. **Spawning needs a grant.** The parent holds a `spawn` grant whose scope contains the child definition digest, the request digest, the carve and the isolation (S3 §5.2). Presets decide whether the model may spawn without asking (S7).
2. **Requests come from the child's definition.** The child definition's `run.authority.policy` lists requests only (K7 §5.4 rule 4); the spawn request may narrow them further, never widen. `derive` turns them into the child's grants by containment with the more restrictive mode, inheriting the parent's floor and forbids. **An omitted kind is not granted** (S3 §5.2; P4 REQ-POS-416). An uncovered required request refuses the spawn (`uncovered_required_grant`); an uncovered optional one is dropped and recorded.
3. **Captured at the decision.** The derivation is computed from the parent's grant-set version at the spawn decision and recorded in the parent (`authority.grant.issued{origin: 'parent'}`) before the child's first event (S3 REQ-SEC-225); a later change to the parent's grants affects the child only through revocation (F2's "a later parent switch belongs to the parent's future").
4. **Approval routing.** An attended child's asks go to the parent's approval channel tagged with the child run id (S3 REQ-SEC-227); the approval resource names the child run and its parent, so a surface watching the parent shows "child *reviewer* of this run asks …" (U4 `ApprovalView.run`; S7 owns the presentation). Background and unattended children are `attended: false`, so their default is `deny` and their asks are typed denies (S3 §5.2 `child default`).
5. **Isolation is recorded with the grants.** The placement (§5.5) is part of the derivation (S3 `ChildRequest.isolation`; P4r1 REQ-POS-717), and the child's sandbox profile and egress table are compiled from its own grants, never from the parent's (S3 F5).
6. **Across processes.** `process`, `sandbox` and `remote` children receive `heniochos/grant-token@1` (S3 §5.7), presented to their own `authority` instance, which verifies the chain and checks the derivation, revocation and use counts in the parent's ledger. Root-key custody is S4's.
7. **Revocation cascades.** Revoking a parent grant revokes every derived grant in every descendant (S3 REQ-SEC-226); a parent run's end revokes its children's derived grants after they are cancelled (§7.3).
8. **Membranes (resolves the W1 part of FND-S3-002).** For non-shared placements, `Spawner` is the membrane: the grant token, the result, handles and every control message cross through it, and revoking the derivation disables all of them together (Miller's caretaker, S3 F2). For `shared-process` children the discipline is capability passing: the child receives its own `DecisionPoint` bound to its own grant set, its own `ExecHandle` compiled from its own grants and its own `RunWriter`, and never a reference to the parent's.
9. **Docs-versus-code check.** The `subagents` conformance kit asserts that a child definition with no `fs.write`, `exec` or `spawn` request receives none of them, and that the published documentation says so (P4 F25's lesson; REQ-ORC-139).

| Alternative | Precedent | Verdict |
|---|---|---|
| Copy the parent's policy into the child | Codex (F2) | rejected as the default: right only for a child that does the parent's whole job |
| Pin children to "never ask" | DeepSeek Harness (F2) | kept for unattended and background children only |
| Intersect sandbox, merge deny rules | Kilo (P4r1 F17, F18) | subsumed by `derive` (containment plus inherited forbids) |
| Omitted means all | Gemini CLI (P4 F25) | rejected (FND-P4-006) |
| In-process whitelist | Hermes (P9 F2) | rejected as the mechanism; the advertised-versus-granted split is kept (FK4) |

### 5.4 Erasure scope and encryption (Q-48; answers R2 open question 14)

Every child inherits its parent's conversation, which is R2's default erasure scope (R2 §4.4), and therefore its data key: forks reuse the parent's encrypted chunks by reference, a parent decrypts its children's results and spills with keys it already holds, and one erasure destroys the whole tree (F10). Each child still gets its own run id, fence and header (R2 open question 14: confirmed). `scope: 'own'` is an explicit opt-in for a child whose content must be erasable separately: the Spawner copies and re-encrypts every inherited chunk and bound blob under the new scope at spawn, before the child's first event (K2 REQ-KRN-552), and records the copy. Hosted-participant children's reported content is captured under the same scope as any other child.

### 5.5 Placement (resolves isolation classes per child for S3 open question 8)

| Placement | Where the child's driver runs | Boundary between parent and child | Required when | Ledger writes | Authority transport | Start-up cost (sources) | Tier |
|---|---|---|---|---|---|---|---|
| `shared-process` (default for first-party and admitted definitions) | the parent's Node process | capability discipline only; commands still under the OS sandbox (Q-41) | never required; chosen for trusted, short children | its own `RunWriter` on the same store | in-process `Authorization` objects (S3 §5.7: "in-process grants stay a per-run table") | about one commit group (R2 §3.10) | C1 |
| `process` | a separate Node child process, explicit environment allowlist (S1 REQ-SEC-108) | process (crash and memory isolation), same trust | long or memory-heavy children; children that must survive a parent crash | its own writer, its own fence; SQLite allows it at a latency cost (R2 F9) | `grant-token@1` | about 0.5 ms raw spawn (L1 F14 via K7 F8) plus Node start-up | C1 |
| `sandbox` | a child process entirely inside a sandbox profile compiled from its grants | OS sandbox around the whole child | unadmitted components (K7 F8), `quarantined@1` and learner children, every hosted-participant child (G1-4) | through the parent's writer proxy over the component-host channel (U1 §5.10), because the store is outside every sandbox profile (S3 invariant 2) | `grant-token@1` | plus about 10 ms of sandbox start-up on macOS (S1 F22 via K7 F8) | C1 |
| `remote` | another host: an S2 remote sandbox or another Heniochos server | host boundary | work that needs another machine or a remote sandbox | through the engine protocol (U4) | `grant-token@1` over an authenticated channel | network round trips; not measured | C2 |

A child's placement can never be weaker than its definition's trust requires (K7 §4.4); the parent may ask for a stronger one. When the backend cannot enforce the requested placement, the spawn is refused `placement_unavailable`, never downgraded (Q-41's fail-closed rule applied to placement).

### 5.6 Presets for children (with S3 §5.6; resolves the W1 parts of FND-S3-012 and FND-P9-003)

| Preset | Grants (S3) | W1 additions | Use |
|---|---|---|---|
| `quarantined@1` | `fs.read` over named inputs, `model.call{purpose: 'subcall'}`; no `exec`, egress or `state.write` | `placement: 'sandbox'`; `result.schema` required; no `spawn` | map-reduce and dual-LLM patterns over untrusted documents (S3 F12) |
| `review@1` → W1 `learner` profile | read kinds plus `state.write{store: 'skills'}` scoped to a candidate branch | no `spawn`, no messaging tools, `fs.write` only inside the candidate worktree, `placement: 'sandbox'` (refuses to start when enforcement is unavailable, never falls back, P9 F19), `delivery: 'background'`, `attended: false` | learning workers (FND-P9-003): the merge is I1's decided effect, never the child's (P9 F14) |
| `worker@1` | the parent's workspace grants narrowed to the child's worktree | the worktree is created by an S2 workspace effect from a recorded base commit; secret files are never copied in (P4r1 F17); `merge_agent_changes` is the only way back (§6.2) | parallel coding fan-out (the Kilo Agent Manager use case, with budgets) |

### 5.7 Hosted-participant children (G1-4)

A child whose definition is a `HostedParticipantDefinition` starts through H1's adapter as its `ChildStarter`, always with `placement: 'sandbox'` (the participant runs inside a Heniochos box). Its derived grants compile into the box's profile and egress broker, and its own permission requests are mapped onto `decide` (S3 §6). Its carve applies at turn granularity through the adapter's meter; a carve on a dimension the adapter cannot enforce before the call is refused `participant_cannot_enforce` (K1 REQ-KRN-125; U1 §5.1 rule 4). The adapter mirrors the carve into the participant's native caps where they exist (the Claude Agent SDK's `maxBudgetUsd`, which also covers its own subagents, P6 F27) and switches the participant's own multi-agent features off unless the child definition requests them (Codex's spawn tools, P6 F24). The participant's internal subagents, when enabled, are reported facts inside the hosted child's run (`mediation: 'reported'`), not Heniochos children: Heniochos cannot carve or derive inside a black box (K1 F15).

### 5.8 Failure and recovery, authority obligations, resources

- **Failures.** Derivation refusals and placement refusals are typed (§4.3). A fork whose chunk comparison fails proceeds with the mismatch recorded (FK3). A `scope: 'own'` copy that fails aborts the spawn before the child's header (no partial scope).
- **Sandbox (Q-41).** Every child that can run commands runs them under the default-on sandbox, and an unenforceable profile refuses the child at its own admission (`refused/enforcement_unavailable`, K1 §6.3 row 25). Weaker modes reach a child only as derived `sandbox.weaken` grants, which the floor forbids for unattended children (S3 §3.5).
- **Resources.** `derive` is a pure function over the parent's grant set; the fork comparison is one chunk-list comparison; placement costs are in §5.5.

### 5.9 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-W1-10 | A fork's first request's non-volatile chunk list equals the parent's last request's; a fresh child's stable-tier chunks equal those of any run of its plan; mismatches are recorded, not hidden. | fixture-verified | C1 |
| AC-W1-11 | A child definition that omits `exec`, `fs.write` and `spawn` gets none of them; every child grant is contained in a parent grant; a background child's ask is a typed deny; an attended child's ask appears on the parent's channel tagged with the child id (S3 AC-S3-13 extended). | fixture-verified | C1 |
| AC-W1-12 | A `process` child restarted mid-run keeps its derived grants; a replayed grant token is refused (S3 AC-S3-15 with W1's child host). | fixture-verified | C1 |
| AC-W1-13 | A `sandbox` child on a host whose enforcement probe reports none is refused at admission and the parent observes the typed refusal; no unsandboxed child command runs. | live-executed (macOS and Linux) | C1 |
| AC-W1-14 | Fork-versus-fresh cache reads on a real provider match the prediction (fork reads the parent's prefix, fresh reads the stable tier) within the measured variance of §11. | live-executed | C1 |

Tier: C1 for `fresh`, `fork`, `seeded`, `shared-process`, `process`, `sandbox`, the presets and hosted children; C2 for `remote`. Theses: T2 supports (children are sandboxed and attenuated by the same monitor); T4 supports structure and weakens equivalence (hosted children are carved only at turn granularity); see §12.

## 6. Part W1-D — merge: result contracts, join, background children and handoffs

### 6.1 The result contract

**Responsibility.** W1 owns what a child returns and how it enters the parent: the `ChildResult` record, its rendering as a tool result or an appended message, and the rule that nothing else crosses back. The child's completion semantics are K1's (`finish`, typed terminal outcomes) and K6's (final-output validation); W1 requires them.

```ts
// contracts/coordination
interface ChildResult {
  child: RunId; lineage: Lineage
  outcome: TerminalOutcome                              // K1 §6.1: kind, reason, cause; never inferred
  result?: { ref: ArtifactRef; schema: Digest; valid: true }   // present only if validated against the child definition's result schema
  summary?: ArtifactRef                                 // the final text, when the definition declares no schema
  effects: {                                            // receipt of what the child changed (as K2's rewind receipt does, K2 §6.6 E3)
    settled: { ordinal: EffectOrdinal; tool: ToolId; class: EffectClass; boundary: string; outcome: string; touched?: ArtifactRef }[]
    unresolved: EffectOrdinal[]                         // R3 'unknown' effects still open at the child's end
  }
  artifacts: ArtifactRef[]; handles: QualifiedHandle[]  // never model-facing by default (K2 REQ-KRN-551)
  usage: UsageTotals                                    // per dimension, purpose, cache read and write, mediation
  trust: TrustLabel                                     // S5: the meet of the child's inputs; 'untrusted' unless S5 says otherwise
}
```

**Rules.**
- **R1 explicit completion.** A child finishes only through K1's `finish` (or the completion tool its definition declares, as goose's `final_output` and Gemini's `complete_task`, F8). A child that stops without it ends `failed/strategy_gave_up` or `failed/malformed_output_limit` per K1, never `completed` (P4 REQ-POS-416).
- **R2 schema.** When the child definition declares `result.schema` (K7 §5.3), the child validates its final output with bounded repair (K1 §5.9), and the parent re-validates the artifact at join; a parent-side failure makes the result `valid: false` and the join returns a typed error rather than unvalidated data.
- **R3 what the parent's model sees.** A tool result rendered from `ChildResult`: outcome kind and reason; the validated result or the summary, capped by K3's output budget with the overflow spilled to an `out:<n>` handle; the effects receipt in one line per effect ("edited src/date.ts (e12); ran `pnpm test` (e15)"); and any unresolved effects. Child output carries `outputTrust: 'untrusted'` (K3 `AuthoritySpec`), because a child can return adversarial text (P5 F36).
- **R4 nothing else crosses.** No grants, no strategy state, no workspace writes, no memory or skill writes reach the parent except through a decided effect of the parent (§6.2). This replaces Deep Agents' implicit state merge (F8).

### 6.2 Merging workspace changes

- **Shared workspace.** A child without its own worktree writes into the workspace its grants allow, which may be the parent's. To avoid concurrent writers on the same paths, `derive` refuses a spawn whose `fs.write` scopes overlap those of a live sibling or of the parent's open effects, `write_scope_conflict`, unless both definitions declare `sharedWrites: true`. This is a containment test over S3's `PathSet` (S3 §3.4), so it is deterministic.
- **Worktree children (`worker@1`).** The child works in a worktree created from a recorded base commit (S2's workspace effect). Its result names the branch and head commit. The parent brings the changes back only through `merge_agent_changes`, an `idempotent` effect with a precondition on the parent workspace's head digest, requiring `fs.write` over exactly the paths the child's diff touches, `ask` by default. A conflict settles as a typed `tool_error{merge_conflict}` with the conflicting paths. Nothing merges automatically (Letta's auto-merge lacks an evidence gate, P9 F14).
- **Learning workers.** The merge of a learner's candidate branch is I1's promotion step, not a W1 effect (§5.6).

### 6.3 Background children (the async contract)

1. **Start.** The spawn effect settles `ok` once the child's header commits; the result is a receipt `{ childRunId, mode, placement }`. The parent's turn continues.
2. **Bounds.** The child is carved like any child (§8); its `run_wall_ms` is at most the parent's remaining run lifetime when one is set; it is `attended: false`, so its asks are typed denies (S3 §5.2) and its `onExhausted` is `end`, never `yield_to_principal`.
3. **Completion.** When the child's terminal event commits, the parent's Spawner appends `subagents.child.finished` at the parent's next commit group. What the parent's model sees depends on `notify`:
   - `none` (default): nothing until the model calls `wait_agents` or `agent_status`;
   - `append`: at the parent's next step boundary, never mid-stream (K1 §5.10), a `context.message.appended{purpose: 'child_result'}` with the rendered `ChildResult` (K2 T3), then `subagents.child.joined{how: 'appended'}`;
   - `wake`: as `append`, and if the parent run is `idle`, the driver opens a follow-up turn whose input is the child's result (operation id = the child's terminal `EventRef`, so a duplicate wake is idempotent). With no live driver (the parent's process has exited while the run is idle), the wake waits for R5's durable wake-up (C2); until then the result is delivered at the next turn.
4. **Parent ends.** Before the parent's terminal event, every live background child is cancelled bottom-up (§7.3); a background child never outlives its parent run. A long-lived independent run is a W2 node or a W3 fleet item, not a child.
5. **Parent suspends.** `shared-process` background children suspend with the parent's driver; `process` and `sandbox` children continue and are re-attached on resume (§3.8).
6. **Waiting.** `wait_agents{ mode: 'first' }` returns the first finished child among the ids, as MAF's wait-for-first does (P5 F36); its timeout is bounded by the parent's remaining turn wall, and a timeout returns the still-running ids, leaving them running.

### 6.4 Handoffs (answers A3 open question 6)

**Answer.** An OpenAI-style handoff is a **participant switch inside one run** when, and only when, the handoff targets are declared by the run's own definition and stay within the run's authority and budget; in every other case it is a **child run with `transfer` delivery**. This applies K1 §4.4's test, which separates in-run strategy state from a new run by authority, budget and ledger stream, to the two Agents JS shapes (F9).

- **In-run switch.** The definition declares a set of personas (instructions, tool subsets, optional model role within the same provider binding), all inside the run's plan and therefore inside its plan digest. The active persona is strategy state. A switch is recorded as `kernel.participant.switched{from, to, inputFilter}` (proposed, §3.6) plus K2's `context.edit.recorded{op: 'refresh_prefix', reason: '_handoff'}` when the persona's instructions or tools differ (K2 T5: a new epoch, so the cache restarts there). The run's grants must cover every persona's tools, budgets are shared, and evals see one run. This matches Agents JS: one run, one turn loop, history passed through `inputFilter` (F9).
- **Transfer child.** When the target needs other grants, another budget, another provider or participant class (for example a hosted Codex participant), or a ledger stream of its own, the parent spawns it with `delivery: 'transfer'`, normally `mode: 'seeded'` with the declared `inputFilter`. The parent's turn waits on the spawn effect. When the child ends, the parent finishes with the child's result as its own (`completed/answered` with `result` = the child's result reference, `subagents.child.joined{how: 'transfer'}`), or, if the child failed, the parent's strategy decides (K1 row 37). Later principal turns arrive at the parent's run, which may hand off again; each hop is a new child within the parent's carve and depth.
- **Why not always one or the other.** Always in-run would force the run's grant set to the union of every target's needs (least privilege lost) and could not host a black-box participant mid-run; always a child would split a triage conversation into a chain of runs, grow depth on every hop and break the cache at each one even when nothing about authority or budget changed.

### 6.5 Interfaces, standalone adoption, failure, authority, resources

- **Interfaces.** `ChildResult` (§6.1), `ChildHandle.result` (§4.3), the tools of §4.5, `notify` and `inputFilter` on `SpawnRequest`, and the proposed `kernel.participant.switched`.
- **Standalone adoption.** A hand-rolled loop awaits `child.result` and renders it itself, or calls `renderChildResult(r, { budget })` from `@scope/subagents`, which applies R3 of §6.1 without the kernel.
- **Failure and recovery.** A child that ends `failed`, `budget_exhausted`, `cancelled` or `refused` still produces a `ChildResult` with its outcome and receipt (K1 row 37: the parent decides). A parent crash after `finished` but before `joined` re-renders the result from the child's ledger on resume; `joined` records exactly once per child, keyed by the child id.
- **Authority and security.** Child output is untrusted input to the parent (S5 consumes the label); a quarantined child's structured result is still content, never instructions. The effects receipt lists what changed, so the parent's model is not misled into believing nothing happened (F8 counter-evidence).
- **Resources.** One rendered tool result per join; the receipt is bounded by K3's output budget, with the full list behind a handle.

### 6.6 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-W1-15 | A child that stops without its declared completion ends with a typed non-`completed` outcome; a declared schema is validated in the child and again at join; an invalid artifact yields a typed join error. | fixture-verified | C1 |
| AC-W1-16 | A background child's completion reaches the parent's model only at a step boundary and only per `notify`; a parent ending with a live background child cancels it first; a `wake` delivered twice opens one turn. | fixture-verified | C1 |
| AC-W1-17 | Two live siblings with overlapping `fs.write` scopes are refused `write_scope_conflict`; a `worker@1` child's changes reach the parent workspace only through `merge_agent_changes`, which is decided and recorded. | fixture-verified | C1 |
| AC-W1-18 | An in-run handoff records `kernel.participant.switched` and a prefix refresh and stays one run; a transfer handoff produces a child run whose result becomes the parent's final answer. | fixture-verified | C1 |

Tier: C1 (round 2) for every item here except the `wake` delivery with no live driver, which waits for R5 (C2). Theses: T6 supports (results are validated contracts, not free text); T1 supports (every join is a recorded fact); see §12.

## 7. The subagent lifecycle (state machines)

The child's own run follows K1's run lifecycle unchanged (K1 §7.2): `created → running ⇄ awaiting_decision / idle → terminal`, with `suspended` for driver stops. W1 adds the parent's view of one child (the **child handle**), the commit-group sequence across both ledgers, and cancellation.

### 7.1 The child handle, from the parent's side

```mermaid
stateDiagram-v2
  [*] --> requested: spawn tool call or spawn directive (effects.effect.intended)
  requested --> refused: definition not declared / invalid (SpawnRefusal)
  requested --> decided: authority.decision.recorded (permit)
  requested --> pending_approval: decision ask (authority.approval.requested)
  pending_approval --> decided: approved
  pending_approval --> refused: denied or deadline default
  decided --> refused: derive refuses (uncovered required grant) / carve refused (budget, spawns, depth, concurrency) / placement or fork incompatible
  decided --> queued: concurrency guard full and backpressure = queue
  queued --> derived: slot free (queue delay recorded)
  queued --> refused: queue deadline passed
  decided --> derived: authority.grant.issued + budget.reservation.made + subagents.child.spawned + dispatch marker (one commit)
  derived --> created: child header group committed (ledger.run.created … ledger.run.started or .refused)
  created --> running: await / transfer: effects.effect.accepted{handle}; background: effects.effect.settled{ok, receipt}
  created --> finished: child refused at its own admission
  running --> running: budget.child.charged (batched) / send_to_agent / child awaiting_decision on the parent's channel
  running --> cancelling: parent cancel, parent end, or cancel_agent (subagents.child.cancel_requested)
  cancelling --> finished: child terminal cancelled{by: parent}
  cancelling --> finished: grace expired → hard kill → child terminal reconciled
  running --> finished: child terminal outcome (subagents.child.finished)
  finished --> joined: result returned, appended or transferred (subagents.child.joined; budget.reservation.released)
  finished --> abandoned: parent ended before consuming the result (result stays in the child's ledger)
  refused --> [*]
  joined --> [*]
  abandoned --> [*]
```

Notes. `refused` before `derived` leaves no child run; `finished` after `created` always has a child run with exactly one terminal outcome. A crash in any state resumes through F12 (`derived` and `created` are the doubtful ones: the probe answers which). `queued` exists only when the spawn admission policy is `queue` (§8.3).

### 7.2 One awaited spawn across the two ledgers (commit groups)

```mermaid
sequenceDiagram
  participant PS as parent strategy / model
  participant PK as parent kernel + Spawner
  participant PL as parent ledger stream
  participant A as authority + guard
  participant CL as child ledger stream
  participant CD as child driver (Participant)
  PS->>PK: spawn_agent{agent, task, mode} (or spawn directive)
  PK->>A: decide(spawn requirement)
  PK->>PL: CG-1 [effect.intended{directive, childRunId minted}, authority.decision.recorded]
  PK->>A: derive(parent grants, child request) ; guard.onSpawn(carve)
  PK->>PL: dispatch group [authority.grant.issued×n, budget.reservation.made, subagents.child.spawned, effect.dispatched{childRunId}]
  PK->>CL: header group [ledger.run.created{parent, forkOf?, causes}, compose.plan.bound, authority.grants.bound, subagents.child.bound, kernel.strategy.bound, ledger.run.started]
  PK->>PL: [effect.accepted{handle: childRunId}]
  PK->>CD: start(ChildRunSpec, RunEnv{own DecisionPoint, own ExecHandle, own RunWriter}, placement)
  loop each child step
    CD->>CL: step groups (model, budget, effects)
    CL-->>PK: committed usage (live meter)
    PK->>PL: budget.child.charged{throughSeq} (batched at the parent's next group)
  end
  CD->>CL: terminal ledger.run.* {TerminalOutcome}
  CL-->>PK: terminal observed
  PK->>PL: [subagents.child.finished, effect.settled{outcome}, subagents.child.joined, budget.reservation.released]
  PK-->>PS: typed tool result rendered from ChildResult
```

Every arrow into a ledger is a commit group that is durable before the next external action (R2 §3.5): the child cannot start before its parent has recorded the derivation and the spawn, and the parent's model cannot see the result before `joined` commits.

### 7.3 Cancellation, failure and compensation: bottom-up (resolves the W1 parts of FND-K1-009 and FND-R3-008)

```mermaid
sequenceDiagram
  participant P as parent run
  participant C1 as child
  participant G as grandchild
  P->>P: cancel received (principal, operator, budget end, or parent's own terminal path)
  P->>C1: subagents.child.cancel_requested{by: parent, graceMs}
  C1->>G: cancel_requested{by: parent}
  G->>G: abort stream → cooperative tool cancel → sandbox kill (K1 §5.10) → own compensations if compensateOnCancel (R3 §4.5)
  G-->>C1: terminal cancelled{by: parent}
  C1->>C1: abort stream → tools → sandbox kill → own compensations (after its children's)
  C1-->>P: terminal cancelled{by: parent} (subagents.child.finished)
  P->>P: kernel.interrupt.applied{target: child} ; revoke children's derived grants (S3 §5.3) ; own compensations ; own terminal event
```

Rules:
1. **Depth first.** K1's order stands: abort the in-flight stream, stop in-flight tools, then cancel children (K1 §5.10). A run waits for its children's terminal outcomes before running its own compensations, and appends its terminal event only after every child is terminal or has a recorded `cancel_requested` whose grace expired (§3.8). Each child's compensation therefore runs before its parent's (R3 §4.5: "child runs bottom-up"; K1 REQ-KRN-122).
2. **Grace, then hard stop.** `childCancelGraceMs` (proposed default 10 s, uncalibrated) bounds the cooperative phase. After it, `shared-process` children have their abort signals fired and their sandbox process groups killed; `process` and `sandbox` children have their process trees killed (R3 §5.5 compute fencing); a `remote` child's session is fenced through S2. A hosted child is killed through its box (H1). The child's terminal event is then appended by its driver if alive, or reconciled on the next resume with `mediation: 'reconstructed'`.
3. **What triggers it.** Principal or operator cancel of the parent; the parent's own terminal outcome of any kind (`completed` included: live children are cancelled before the terminal event); the parent's `budget_exhausted`; revocation of the parent's `spawn` grant (children keep running only if their own derived grants survive, which they do not, S3 §5.3). A child's failure never cancels its parent or siblings automatically (K1 row 37).
4. **Background children** are cancelled the same way, and their partial results stay readable in their own ledgers.

### 7.4 Recursion and cycles

Depth is carved (`recursion_depth` of the child = the parent's minus one), so a cycle of definitions (A spawns B spawns A) terminates at the root's depth ceiling with `depth_exhausted`. The fork's spawn tool stays declared (FK4), so the model may still propose it; the denial is typed and recorded, and counts toward K1's tool-error guards like any denial.

## 8. Budgets, fan-out limits, recursion and overhead measurement (brief question 2)

Responsibility: W1 fixes how K1's budget semantics apply to children and what fan-out guards exist; T3 owns the meter and accounting, K1 the guard semantics (K1 §5.1). Alternatives are in F3 and F11: shared counters (Pydantic), post-response USD caps (Claude), independent nested ceilings (Agents JS), depth and concurrency only (Codex, DeepSeek Harness, Hermes, Kilo), against the chosen carve with reservation.

### 8.1 Carving (resolves the W1 part of FND-K1-006; answers K1 open question 10, first half)

1. **Every dimension.** `guard.onSpawn(request)` returns a carve over every K1 dimension (`steps`, `model_calls`, tokens, `cost_usd`, `turn_wall_ms`, `run_wall_ms`, `sandbox_ms`, `tool_calls`, `spawns`, `recursion_depth`, `ledger_events`). For each, the carve is at most the parent's remainder and at most the request; `spawns` is at most the remainder minus the spawn being made; `recursion_depth` is exactly the parent's minus one. A dimension the parent records as `not-enforced` stays `not-enforced` in the child only if the child's plan also says so.
2. **Reserved by default.** The carve is reserved: the parent's remainder drops by the carve at spawn (`budget.reservation.made{child}`), so concurrent siblings can never together exceed the parent (F11). The child's guard enforces min(child plan, carve) as its `effectiveEnvelope`.
3. **Shared mode, narrowly.** `carve: 'shared'` lets one `await` child draw on the parent's live remainder instead of a fixed reservation, which avoids idle reservation when the parent is blocked anyway. It is refused when another child is live or the parent has dispatched effects in flight, and it becomes `reserved` if a second child is spawned (the shared child's remainder is then frozen as its carve).
4. **Fair-share default.** An omitted carve is `remainder / (maxConcurrentChildren + 1)` per consumable dimension (keeping a share for the parent and its other children), capped by the child plan's envelope; time dimensions use the rules in item 6.
5. **Cap, never expand.** A child's ceilings may shrink and never grow; raising one is a `budget.extension` effect decided for the child's own run and itself bounded by the parent's remainder (K1 rule 9). Steering cannot change a child's envelope (K1 REQ-KRN-121).
6. **Time.** An awaited child's `turn_wall_ms` is at most the parent's remaining turn wall (the parent's turn includes its wait, K1 rule 6). A background child's `run_wall_ms` is at most the parent's remaining `run_wall_ms` when set, otherwise its plan's.
7. **Unpriced.** A child whose model is unpriced under a parent cost ceiling is refused `budget_unpriced` at spawn (K1 rule 4); its usage is never counted as zero.
8. **Hosted children.** Carves apply on the dimensions the adapter can enforce at turn granularity; any other required dimension refuses the spawn (`participant_cannot_enforce`, §5.7).
9. **Judge spend.** A child running as a judge or scorer for the parent (purpose `judge`) is charged to the measurement budget, not to the subject's (K1 rule 7).

### 8.2 Charge-on-append and release (answers K1 open question 10, second half)

- **Live meter.** Each committed child `budget.usage.consumed` is applied at once to the parent's in-memory view (`guard.onChildUsage(child, u)`, K1 §5.3) through the parent's subscription to the child's stream, so `view()` shows actual child spend inside each reservation at every append, not at child exit (K1 rule 5).
- **Durable record.** The parent records `budget.child.charged{child, throughSeq, delta, provenance}` in its next commit group and at the child's terminal event, batching every child append since the last cursor; `throughSeq` makes the charge idempotent across resume. The parent's guard counters stay derivable from ledger facts (K1 INV-10): its own `budget.usage.consumed` plus `budget.child.charged` up to each cursor, then the child's own ledger after the cursor.
- **Release.** At the child's end, `budget.reservation.released{child, unused}` returns carve − consumed to the parent's remainder; consumption beyond the carve (one call's estimate error) is charged, never forgiven, and recorded as overshoot.
- **Overshoot bound.** The parent's declared maximum overshoot is its own one-call estimate error plus, for each live child, that child's declared maximum overshoot (recursively), which is K1 rule 2's "in-flight children's spend until their own guards stop them" made exact by reservation (F11).
- **Resume.** A parent resuming reads each child's ledger after its last `throughSeq` and charges the difference before its first model call.

```mermaid
stateDiagram-v2
  [*] --> reserved: onSpawn → budget.reservation.made{child, carve}
  reserved --> consuming: child appends usage (live meter; budget.child.charged batched)
  consuming --> consuming: more child usage within the carve
  consuming --> exhausted_child: child's guard ends it (budget_exhausted in the child)
  consuming --> settled: child terminal (any outcome)
  exhausted_child --> settled
  settled --> released: budget.reservation.released{unused}; overshoot (if any) charged and recorded
  released --> [*]
```

### 8.3 Fan-out limits, recursion limits and defaults

- **Lifetime fan-out.** `spawns` counts children over the run's life and is carved, so the root's `spawns` bounds the whole tree's run count (F11).
- **Depth.** `recursion_depth` is carved (child = parent − 1); a run with 0 cannot spawn. Code-mode sub-calls share the dimension with children (K1 F16), so a code-mode child cannot evade it.
- **Live fan-out.** A new guard `maxConcurrentChildren` (proposed for K1's `guards`, routed through T3 and X1) bounds the number of live children of one run. When it is full, the spawn admission policy decides: `queue` (default; up to `queueDeadlineMs`, then `concurrency_full`) or `refuse`. Mastra's third choice, running the work inline, is not offered: a child is a run, not a tool call (F3).
- **Tree-wide concurrency.** A run whose carved `recursion_depth` is 0 has no children, so with the default depth of 1 the tree's live runs are at most 1 + `maxConcurrentChildren`; at any depth they are at most the root's `spawns` + 1.

**Proposed profile `subagents@1`** (applies when a definition declares `children`; uncalibrated; E2 calibrates; values derived here, not copied from any comparator, per FND-P4-010):

| Setting | Value | Derivation | Comparators (context only) |
|---|---|---|---|
| `spawns` (root) | 8 | enough for one plan-execute fan-out of a handful of items plus retries; small enough that a runaway delegation loop ends within one turn | Kilo up to 20 tasks per call (P4r1 F17); DeepSeek Harness 8 active (P2 F17) |
| `recursion_depth` (root) | 1 | each extra level multiplies fan-out and removes the parent from the loop; depth 2 is an explicit opt-in | Codex V1 1; DeepSeek Harness 1; Hermes 1; Kilo 1; Letta 2; Pydantic 3 (P6 F24, P2 F17, P9 F10, P4r1 F18, P9 F20, P5 F11) |
| `maxConcurrentChildren` | 4 | keeps a fair share of one fifth for the parent (§8.1 item 4) and keeps a fan-out's call rate within the routing limit one provider documents (F5) | Codex V2 4; Mastra per agent 5; goose review 4 (P6 F24, F3, P9 F26) |
| admission when full | `queue`, `queueDeadlineMs` 60 s | a short queue absorbs bursts; a fork queued longer is likely to miss the cache (FK7) | Mastra `queue` default (F3) |
| `childCancelGraceMs` | 10 s | longer than one cooperative tool stop, shorter than a model call | — |
| C0 | `spawns: 0`, `recursion_depth: 0` | K1 `default@1` unchanged; subagents are C1 | K1 §5.11 |

The effective limits are recorded on every child's `subagents.child.bound.limits`, so documentation drift cannot hide an unbounded tree (F15).

### 8.4 How overhead is measured

Every figure is computed from ledger facts that already exist or are proposed above, so overhead is measurable on any run, not only in experiments.

| Metric | Definition | Facts it is computed from | Consumer |
|---|---|---|---|
| Spawn latency | parent spawn intent `at` → child's first `model.call.requested` `at`, split into decision, derivation, header commit, placement start-up and first assembly | parent `effects.effect.intended`, `subagents.child.spawned`; child header group, first `model.call.requested` | T3, E2 |
| Placement start-up | child driver start → `ledger.run.started` | `subagents.child.bound.placement`, child header timestamps | L7 microbenchmark (OBS-W1-001) |
| First-call cache efficiency | child's first call: cache read, cache write and uncached input tokens, and their cost at the recorded price table | child `model.call.completed` usage (K4 `UsageRecord`), `prefixReuse` (K2) | E2; §11 |
| Inherited context | tokens of the inherited prefix (fork: mostly cache reads; seeded: uncached) | child `AssemblyRecord.tiers` and `bySource` (K2) | E2 |
| Delegation tokens | parent tokens spent proposing the spawn and reading the rendered result | parent `model.call.*` usage; K2 `bySource` for the tool-result segment that renders `subagents.child.joined` | E2 |
| Coordination record | events and bytes per child, parent side plus child side | ledger counts (R2 §3.10) | R2, T3 |
| Idle reservation | reserved-but-unused carve integrated over time | `budget.reservation.made` / `.released` | T3 |
| Tree cost | total usage of the tree by run, purpose and cache class | P-eval tree rollup over `LineageReader` | E1, E2 |
| Fan-out value | outcome and cost of a tree against a single-agent baseline at the same root envelope | E2 experiment cells keyed by plan digest and envelope | E2 (OBS-W1-002) |

**Hypotheses handed to E2 (none is a claim of this note).** H-W1-1: on tasks that need the parent's context, a fork child's first-call cost is below a fresh child's that must re-read the same files, at equal outcome. H-W1-2: at a matched root envelope, k parallel `worker@1` children beat one sequential agent on wall time and lose on cost per solved task by a margin E2 measures. H-W1-3: depth 2 adds cost without outcome gain on coding tasks. H-W1-4: delegation tokens and idle reservation together stay under a few percent of tree cost for children above a minimum size.

### 8.5 Interfaces (additions to K1's guard, routed to T3)

```ts
// budget — K1 §5.3 ExecutionGuard, with W1's additions
onSpawn(req: { carve?: Partial<BudgetVector> | 'shared'; childPlanEnvelope: ExecutionEnvelopePolicy; live: number })
  : { carve: BudgetVector; mode: 'reserved' | 'shared' } | Refusal      // refusal codes of §4.3
onChildUsage(child: RunId, u: ResourceUsage, throughSeq: Seq): Admission  // live meter (K1)
onChildEnd(child: RunId, final: UsageTotals): { released: BudgetVector; overshoot: Partial<BudgetVector> }   // new
guards: { …K1 guards; maxConcurrentChildren: number; childCancelGraceMs: number; queueDeadlineMs: number }  // new fields
```

### 8.6 Failure, authority, resources

- **Failure.** Meter unavailable: spawns fail closed (`failed/budget_meter_unavailable` is K1's; the spawn is refused). A child's ledger unreachable from the parent (remote): the reservation stays held until the child's terminal outcome is observed or an operator closes it; never released on a guess.
- **Authority.** Budget values come only from definitions, operator scope or recorded extensions (K1 §5.16); a model can request a carve only within the fair-share default (§4.5).
- **Resources.** One guard call per spawn and per child usage append; one durable `budget.child.charged` per parent commit group with live children.

### 8.7 Acceptance criteria

| # | Criterion | Layer | Tier |
|---|---|---|---|
| AC-W1-19 | A parent with four concurrent children never exceeds any ceiling by more than the declared overshoot; child spend is visible on the parent after each child append; unused carve is released at each child's end (K1 AC-K1-13 for subagents). | fixture-verified | C1 |
| AC-W1-20 | A tree whose root has `spawns: 8`, `recursion_depth: 1` creates at most 8 children, none of which can spawn; a fifth concurrent spawn queues and, past the deadline, is refused `concurrency_full`. | fixture-verified | C1 |
| AC-W1-21 | Killing the parent between child appends and resuming charges exactly the child usage after the last `throughSeq`, once. | fixture-verified | C1 |
| AC-W1-22 | Every metric of §8.4 except fan-out value is computed by a P-eval query over a fixture tree with no instrumentation outside the ledger. | fixture-verified | C1 |

Tier: C1, round 2. Theses: T3 supports (a tree is a comparable factor only because its envelope is carved and recorded); T2 supports (deny-first limits); see §12.

## 9. Answers to open questions addressed to W1

| # | Question (anchor) | Answer | Where |
|---|---|---|---|
| 9.1 | **K1 open question 10**: carve-on-spawn, charge-on-append, bottom-up cancel, in-process placement of child runs | Carve with reservation on every dimension, never growing; live charge on every child append plus a durable, idempotent `budget.child.charged` at the parent's next commit group; release of the unused carve at the child's end; cancellation depth first with grace then hard stop; a child may run in the parent's process (`shared-process`, the default for trusted definitions) with its own guard, writer, decision point and exec handle | §8.1, §8.2, §7.3, §5.5 |
| 9.2 | **K2** F17, §6.5, §8.6 (the fork-cache obligation design and prediction) | Adopted and measured: fork point, chunk reuse, identity check before dispatch, B4 at the inherited end; prediction confirmed on both providers | §5.1 FK1–FK7, F6, §11 |
| 9.3 | **P4 open question 4** (do Qwen-style forks get cache hits, and at what cost against fresh children?) | Yes, on Anthropic 5 of 5 and on OpenAI 9 of 10; first-call cost 0.66× fresh on Anthropic and about 1.0× on OpenAI at the median, with the saving against an uncached fork 85–90 % | F6, §11 |
| 9.4 | **S3 open question 8** (adopt `derive`, child approval routing, isolation classes per child, `grant-token@1` for child processes) | Adopted unchanged, with W1's choices: requests from the child definition, capture at the decision, asks routed to the parent's channel tagged with the child id for attended children and typed denies otherwise, four placements recorded with the derivation, `grant-token@1` for every non-shared placement, Spawner as membrane | §5.3, §5.5, §5.6 |
| 9.5 | **R2 open question 14** (a child inherits its parent's conversation scope and gets its own fence and header with `parent`) | Yes, for every kind of child; `scope: 'own'` is an explicit opt-in that copies and re-encrypts at spawn | §3.4, §5.4, F10 |
| 9.6 | **R3 open question 12** (spawn is `irreversible` with a natural ledger probe; children compensate bottom-up) | Confirmed: `irreversible`, probe by the pre-minted child run id with read-your-writes consistency, the child id as the durable handle for awaited children; no compensation for the spawn itself; under `compensateOnCancel` each child compensates before its parent | §4.4, §7.3, F12 |
| 9.7 | **K3 open question 14** (subagent tool surfaces under `spawn` and their effect class) | Six tools (§4.5): `spawn_agent` (`irreversible` + probe), `wait_agents` and `agent_status` (`observe`), `send_to_agent` and `cancel_agent` (`idempotent`, natural), `merge_agent_changes` (`idempotent`, precondition). The control tools need a `spawn` scope that names a child and an operation; that extension of S3's `@2` scope fields is routed to X1 (open question 1) | §4.5 |
| 9.8 | **K7 open question 3** (plan recording; child plans) | Each child's plan comes from its own definition, referenced by digest from the parent's `children`; its `compose.plan.bound` sits in its header group before its first model call (R2 §3.5); nothing of the parent's plan leaks in, except that a fork runs the parent's own plan by definition | §4.6 |
| 9.9 | **U1 open question 6** (child envelope = per-dimension minimum of plan and carve; own plan digest) | Confirmed; the carve is recorded on `subagents.child.bound`, the effective envelope on `ledger.run.created` | §4.6, §8.1 |
| 9.10 | **T1 open question 2** (spawn through a tool: `subagents.child.spawned` carries the spawning effect's ordinal) | Confirmed and generalised: every spawn is an effect, so `scope.effect` is always set, including host-directed spawns | §4.4 |
| 9.11 | **A3 open question 6** (is an OpenAI-style handoff a participant switch inside one run or a child run?) | A participant switch inside one run when the targets are declared by the run's own definition and share its authority and budget; otherwise a child run with `transfer` delivery | §6.4, F9 |
| 9.12 | **P2 open question 3** (are DeepSeek Harness's in-process spawn and fork children persisted and linked to the parent?) | Linked on both sides (child header `parentSession`; parent `subagent/catalog` for continuable children); persisted always for continuable children, and for `caller`-delivered children only when a persistence backend is loaded; fork seeds are captured once into the child's durable transcript | F1, F4 |
| 9.13 | **U4** §3.3 and §5.2 (how child runs appear to clients) | Child runs are ordinary run resources: `runs/get` shows `parent` and the `ChildBinding`; `runs/subscribe` works per child; a parent's stream carries `subagents.child.*` with the child id, so a client can follow the tree; child approvals appear in `approvals/list` with `run` = the child and the parent named; `runs/cancel` on a child by an authorised principal ends it `cancelled{by: 'principal'}` and the parent observes the outcome; `runs/start` refuses `parent`. A `shared-process` child's driver is its parent's engine; a `process` child's is its own process. `RunQuery` needs `parent` and `root` filters (routed to X1, U4 being accepted) | §3.4, §3.9 |
| 9.14 | **Q-33 record, W1 row** (Mastra background tasks, signals and agent controller; DeepSeek Harness spawn and fork persistence and parent links; Codex child policy inheritance in `multi_agents_v2/spawn.rs`) | Codex: F2 (copy and re-impose after roles). DeepSeek Harness: F1, F4. Mastra background tasks: F3, F7. Mastra signals and agent controller: not read (What I did not examine) | F1–F4, F7 |

## 10. Routed findings: dispositions

Seventeen open or deferred findings name W1 in their landing (last row per id). W1's part of each is resolved here. Seven rows close, because every other part they name belongs to an accepted unit whose note already carries it; ten stay open (`defer`) for the other units they name, with only W1's part marked as landed. None is out of scope. The superseding rows are in "Proposed register entries"; each copies `claim_or_contract` verbatim from the latest row.

| Finding | Disposition | Where in this note | Proposed superseding row |
|---|---|---|---|
| FND-P4-006 (omitted tools must mean none or attenuated) | resolved here; row closes | §5.3 rule 2, §5.9 AC-W1-11; REQ-ORC-119, REQ-ORC-139 | `accept`; landing keeps S3 (REQ-POS-416) |
| FND-P4-010 (no constants adopted on another product's provenance) | resolved here; row closes | F15, §8.3 (no Qwen constant adopted; defaults derived); REQ-ORC-126 | `accept`; landing keeps K2 |
| FND-P2-016 (Q-33; W1 part: DeepSeek Harness spawn and fork persistence and parent links) | resolved here (W1 part); row stays `defer` for K2, K3, S7, K7, H2, T1 | F1, F4, §9.12 | `defer`; W1 part marked landed |
| FND-P6-016 (Q-33; W1 part: Codex child policy inheritance in `spawn.rs`) | resolved here (W1 part); row stays `defer` for the other units | F2, §9.14 | `defer`; W1 part marked landed |
| FND-P4r1-004 (Kilo model-callable worktree fan-out with no budget) | resolved here; row closes | §4.2, §5.3, §5.5, §5.6 `worker@1`, §8; REQ-ORC-116, REQ-ORC-119, REQ-ORC-120 … REQ-ORC-125 | `accept`; landing keeps S3, S1, P12 (all accepted; S3's part is S3 F7, §5) |
| FND-P9-003 (learning workers as confined, non-delegating children writing only a candidate branch) | resolved here (W1 part); row stays `defer` for I1 | §5.6 learner profile, §6.2; REQ-ORC-118 | `defer`; landing keeps I1 (REQ-POS-1103) |
| FND-P9-006 (Hermes guides misstate delegation defaults) | resolved here; row closes | F15, §8.3, `subagents.child.bound.limits`; REQ-ORC-126 | `accept`; landing keeps K1 |
| FND-P9-008 (goose subagent turn limit 25 → 1,000; W1 part) | resolved here (W1 part); row stays `defer` for R5 | F3, F15, §8.3 (finite carved defaults; limits recorded) | `defer`; landing keeps K1, R5, K3, H1 |
| FND-K1-006 (budget semantics for children) | resolved here (W1 part); row stays `defer` for T3 | §8.1, §8.2, F11; REQ-ORC-120 … REQ-ORC-125 | `defer`; landing keeps T3 |
| FND-K1-009 (cancel propagates bottom-up to children) | resolved here (W1 part); row stays `defer` for S7 | §7.3; REQ-ORC-140 | `defer`; landing keeps K1, S7 |
| FND-K2-017 (forks get the parent's cache only with a byte-identical prefix) | resolved here; row closes | F6, §5.1 FK1–FK7, §11 (measured on two providers; OBS-P4-002 satisfied) | `accept` |
| FND-S3-002 (object-capability rules; membranes) | resolved here (W1 part); row stays `defer` for the hosted membrane and seam-injection parts | §5.3 item 8; REQ-ORC-117 | `defer`; landing keeps S3, K7, H1 |
| FND-S3-007 (child authority by containment, omitted means none, recorded before start, cascade, asks to the parent) | resolved here; row closes (W1 adopts) | §5.3; REQ-ORC-119 | `accept`; landing keeps S3 (REQ-SEC-224 to REQ-SEC-228) |
| FND-S3-008 (attenuable bearer tokens across processes) | resolved here (W1 part); row stays `defer` for S4 (root-key custody) | §5.3 item 6, §5.5; REQ-ORC-117 | `defer`; landing keeps S3, S4 |
| FND-S3-012 (quarantined children as presets at C1) | resolved here (W1 part); row stays `defer` for S5 | §5.6 `quarantined@1`; REQ-ORC-116, REQ-ORC-118 | `defer`; landing keeps S5, K1 |
| FND-R3-008 (compensation; children bottom-up) | resolved here (W1 part); row stays `defer` for S7 | §7.3, §4.4; REQ-ORC-140 | `defer`; landing keeps S7 |
| FND-U1-012 (plan digest; W1 part: child plans) | resolved here; row closes | §4.6, §8.1; REQ-ORC-115 | `accept`; landing keeps U1 §5.1, §5.2, REQ-DX-140, REQ-DX-141 |

Counts: 17 resolved here (7 rows close, 10 stay open for other units); 0 routed onward as wholes; 0 out of scope.

## 11. Observation obligation OBS-P4-002: the fork-cache measurement

**Obligation (last row).** "Do Qwen fork subagents achieve provider prompt-cache hits as claimed, and what is the cost delta versus fresh subagents?" Owner W1. Required evidence: "Measured cache read/write token counts for N>=5 fork vs N>=5 fresh spawns from one parent (prefix above the provider minimum) on one explicit-cache and one implicit-cache provider, with variance and cost; prefix identity checked before the paid call with K2's chunk-list comparison".

**What was run** (`docs/design/W1_artifacts/spike-fork-cache.md`). One parent per trial whose request had 12 tool declarations, a stable system block, a context block and seven history messages (about 9,600 tokens on Anthropic and 5,500 on OpenAI, far above Haiku 5.5's 512-token minimum and above the 1,024 tokens OpenAI documents for its newer models; for earlier models such as `gpt-5-nano` the minimum varies with request settings, F5); five forks and five fresh children, interleaved; two controls with one word changed in one tool. Anthropic `claude-haiku-5-5` with K2's breakpoint layout (B1, B2, B3, and B4 at the inherited end for forks); OpenAI `gpt-5-nano` with implicit caching and one `prompt_cache_key` per conversation, two trials. Prefix identity was checked with K2's chunk-list comparison before any paid call; the script refused to pay unless every fork shared all 21 parent chunks and every fresh child exactly the 13 stable chunks.

**Results.**

| Provider | Arm | N | Hits | Cache read, tokens (mean / median / sd; range) | Share of input read (hits) | First-call cost, USD (mean / median) |
|---|---|---|---|---|---|---|
| Anthropic (explicit) | fork | 5 | 5 | 9,610.4 / 9,616 / 12.5; 9,588–9,616 | 99.7–99.96 % | 0.0000992 / 0.0000986 |
| Anthropic | fresh | 5 | 5 | 7,332 / 7,332 / 0 | 92.5 % | 0.0001493 / 0.0001493 |
| OpenAI (implicit) | fork | 10 | 9 | 4,812.8 / 5,376 / 1,691.9; 0–5,376 | 94.9–97.2 % | 0.0000675 / 0.0000422 |
| OpenAI | fresh | 10 | 9 | 3,686.4 / 4,096 / 1,295.3; 0–4,096 | 93.7 % | 0.0000602 / 0.0000418 |
| both | control (one tool word changed) | 3 first requests | 0 | 0 on every first perturbed request | — | the uncached price |

**Cost delta.** On Anthropic a fork's first call cost 0.66× a fresh child's, because the fresh child writes its own context and task at the 1.25× write rate while the fork writes only its task; against the same fork uncached at base input (0.000964) the saving is 89.7 %. On OpenAI `gpt-5-nano` (no write premium) the medians are equal (0.0000422 against 0.0000418): the fork's extra 1,160 inherited tokens are read at a tenth of the input price, and a hit saves 85 % against a miss. The fork's advantage grows with the parent's context and history; it is small here because the stable tier, which fresh children also read, made up 76 % of the fork's input.

**Disposition: satisfied.** N ≥ 5 per arm per provider, an explicit and an implicit provider, read and write counts with variance and cost, and the pre-paid identity check are all on the sheet. Spend 0.006242 USD (39 calls, estimate at list price) under the coordinator-approved reserve draw. Follow-ups the measurement could not cover (misses after the cache lifetime, burst fan-out on implicit routing, explicit-breakpoint OpenAI models, different sibling tasks) are OBS-W1-003.

## 12. Theses touched

| Thesis | Verdict | Why |
|---|---|---|
| T1 one logical ledger | **supports** | every child is a run on the one record, linked both ways, with its spawn as an effect and one trace per root (§3, §4.4) |
| T2 enforced safety by default | **supports** | children get only derived authority (omitted means none), run commands under the default-on sandbox, and are refused rather than downgraded when a placement or profile cannot be enforced (§5.3, §5.5, §5.8) |
| T3 harness as an experimental factor | **supports** | a tree is comparable only because each child's plan digest, carve and effective envelope are recorded, and fork versus fresh is a declared mode with a measured cost (§8, F6) |
| T4 hosted participants | **supports structure, weakens equivalence** | a hosted participant is an ordinary child through one `ChildStarter`, but it is carved only at turn granularity and its internal subagents are opaque reported facts (§5.7) |
| T5 profiles and assumption debt | not touched | `subagents@1` is an uncalibrated profile like K1's `default@1`; no new evidence on profiles |
| T6 verification as runtime | **supports** | child results are schema-validated contracts with explicit completion, never free text taken on trust (§6.1) |
| T7 library of parts | **supports** | child runs with parent links need only `ledger` and `subagents`; the rest is optional (§3.5) |
| T8 integration as moat | **supports (weakly)** | foreign loops and hosted harnesses become governed children through one seam; no market evidence was gathered |
| T9 TS-first for systems layers | not touched | process placement uses Node child processes already measured by L1 |
| T10 small live core first | **supports** | nothing in C0 waits on W1; C0 keeps `spawns: 0` and R2's existing `parent` field (§3.12) |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | The spawn/isolate/merge contract, including forks that share the prompt cache, async/background subagents, result contracts and recursion limits | §3 (child run), §4 (spawn), §5 (isolate; forks §5.1), §6 (merge; background §6.3; results §6.1; handoffs §6.4), §7 (lifecycle; recursion §7.4), F6 and §11 (fork cache measured) | answered |
| Q2 | How budgets, fan-out limits and authority attenuation (S3) apply, and how overhead is measured | §8.1–§8.3 (carve, charge, fan-out, defaults), §5.3 (attenuation), §8.4 (overhead metrics and E2 hypotheses) | answered (defaults uncalibrated; E2 calibrates, OBS-W1-002) |
| D1 | Deliverable: design note with a subagent lifecycle and contracts | §7 (state machines), §3.3, §4.3, §6.1, §8.5 (contracts) | answered |
| A1 | Acceptance: subagent runs are first-class ledger runs with parent links | §3.4 (header fields, events on both sides, five kinds of child), §3.11 AC-W1-1 | answered |
| R1 | K1 open question 10 | §9.1 | answered |
| R2 | K2 F17, §6.5, §8.6 (fork-cache design) | §9.2, §5.1, F6 | answered |
| R3 | P4 open question 4 | §9.3, §11 | answered |
| R4 | S3 open question 8 | §9.4, §5.3 | answered |
| R5 | R2 open question 14 | §9.5, §5.4 | answered |
| R6 | R3 open question 12 | §9.6, §4.4 | answered |
| R7 | K3 open question 14 | §9.7, §4.5 | answered (capability scope extension routed to X1) |
| R8 | K7 open question 3 | §9.8, §4.6 | answered |
| R9 | U1 open question 6 | §9.9 | answered |
| R10 | T1 open question 2 | §9.10, §4.4 | answered |
| R11 | A3 open question 6 (handoffs) | §9.11, §6.4 | answered |
| R12 | U4 §3.3, §5.2 (child runs for clients) | §9.13 | answered (`RunQuery` filters routed to X1) |
| R13 | P2 open question 3 | §9.12, F1 | answered |
| R14 | 17 routed findings | §10 | answered (all W1 parts resolved) |
| R15 | OBS-P4-002 | §11, F6 | satisfied |
| R16 | Q-33 record, W1 row | §9.14 | partial: Mastra signals and agent controller not read (deferred to W4, below) |

## What I did not examine

- **Mastra `signals/` providers and the agent controller** (part of the Q-33 W1 row): the directory was listed, nothing read. Disposition: deferred to W4 (signals and controller-driven coordination belong to multi-agent coordination); background tasks, the part that bears on children, were read (F3, F7).
- **Mastra `background-tasks/manager.ts`** beyond one grep for budget terms. Disposition: out of scope (the type declarations carry the bounds W1 uses).
- **Codex's agent backend (`agent_control.spawn`) and V1 multi-agent handlers.** Disposition: out of scope (child policy inheritance is fully determined in `child_config.rs`, which was read; bounds were read by P6).
- **DeepSeek Harness's out-of-process, ACP, Codex and Claude Code child providers' persistence** (`out-of-process.ts` and the provider packages). Disposition: deferred to H3 (governance of hosted children).
- **Qwen Code's fork code and the Claude Agent SDK subagent pages,** used through P4 and P6 only. Disposition: out of scope (both verified at their pins or docs by accepted notes; nothing here depends on detail beyond those findings).
- **Process and sandbox placement start-up and the child host,** not built or timed. Disposition: observation obligation OBS-W1-001 (proposed row).
- **Fan-out value at a matched budget** and the `subagents@1` defaults. Disposition: observation obligation OBS-W1-002.
- **Fork cache behaviour after the provider lifetime, under burst fan-out on implicit routing, on OpenAI models with explicit breakpoints, and with different sibling tasks; the B4 marker's own contribution.** Disposition: observation obligation OBS-W1-003.
- **`remote` placement** (another host or a remote sandbox). Disposition: deferred to S2 (session fence) and X3 (tier C2).
- **Peer-to-peer messaging between siblings and shared boards.** Disposition: out of scope for W1 (W4 owns coordination beyond the parent-child tree).
- **Hardened JavaScript compartments as a placement between `shared-process` and `process`.** Disposition: deferred to X3 (S3 open question 6's question, now with a W1 consumer).
- **Legal sufficiency of erasing a whole child tree by one key.** Disposition: deferred to L6 (R2 open question 2 already holds it).
- **The concurrently running S4 unit's files,** not read by instruction. Disposition: questions addressed to S4 by unit (open question 8).

## Open questions

No operator ruling is required, so no §Q row is proposed. Every question names a unit that has not been accepted (accepted units' follow-ups go to their downstream owners).

1. **X1 (vocabulary convergence).** Register `subagents.child.bound`, `subagents.child.finished`, `subagents.child.cancel_requested`, `budget.child.charged` and `kernel.participant.switched` in R2's registry; extend S3's `spawn` scope with `op: 'create' | 'control'` and `child?: RunId` so the control tools of §4.5 have a requirement (S3 and K3 are accepted); add `parent` and `root` filters to `RunQuery` for R2's reader and U4's `runs/list`; let R2's `createRun` take `causes` for the `ledger.run.created` event (R2's `RunHeader` has no such field, though the envelope does); register `heniochos/child-inheritance@1`; give child-result segments a K2 `bySource` attribution through their `subagents.child.joined` reference.
2. **T3.** Own `budget.child.charged`, `guard.onChildEnd`, the guard fields `maxConcurrentChildren`, `queueDeadlineMs` and `childCancelGraceMs`, the recursive overshoot bound (§8.2), and the attribution of child usage to purposes in P-eval.
3. **R4.** Resume order for a child tree (W1 recommends the parent first, then re-attaching children through `LineageReader`); whether a fork child folds through its parent by reference or from a snapshot (K2 open question 1 carried); what pruning a parent's prefix does to a live fork child; confirm `forkOf` = the spawning step's `ledger.step.opened`.
4. **R5.** Durable wake of an idle parent on a background child's completion when no driver is live (`notify: 'wake'`), and deadlines for queued spawns.
5. **S7.** Presentation of child asks tagged with the child run id; whether presets permit model-proposed spawns without asking (S3 open question 3); the default for `merge_agent_changes`; cancel and undo UX for a tree (FND-K1-009, FND-R3-008 S7 parts).
6. **S5.** The trust label of a `ChildResult` (the meet of the child's inputs); whether a `quarantined@1` child's schema-validated result may be treated as data only; injection defence across the parent-child boundary (P5 F36).
7. **S2.** The worktree-creation effect for `worker@1` (recorded base commit, no secret files copied), the child host for `sandbox` placement, and session fencing for `remote` placement.
8. **S4 (running concurrently).** Custody of the per-parent root key for `grant-token@1` (FND-S3-008); the rule that secret files are never copied into child workspaces; how `secret.use` derives to a child.
9. **H3.** Governance of hosted-participant children: mapping each first-class participant's own subagent features (Claude Agent SDK subagents, Codex `spawn_agent`) to reported facts or switching them off; mirroring carves into native caps; the hosted membrane part of FND-S3-002.
10. **H2.** Whether to expose `heniochos.subagents.spawn` to hosted participants or remote parents as an MCP or A2A tool, which would make a boxed participant a parent whose carve applies at turn granularity.
11. **W2.** Should workflow nodes start their runs through the same `Spawner`, so that node runs share the lineage contract, derivation and carve? W1 recommends yes.
12. **W3.** Confirm the boundary: a long-lived run that must outlive its creator is a fleet item, not a child (§6.3 item 4).
13. **W4.** Sibling messaging, shared boards and Mastra-style signals belong to W4; children here communicate only through their parent.
14. **E2.** Calibrate `subagents@1`, test H-W1-1 … H-W1-4, and run OBS-W1-002 and OBS-W1-003.
15. **L7.** The `subagents` conformance kit (S0–S4) with the docs-versus-behaviour check (REQ-ORC-139), the spawn crash-matrix extension (AC-W1-7), the fork chunk-identity fixture (AC-W1-10) and OBS-W1-001.
16. **X2.** Walk scenario S-f (budget exhaustion in fan-out) through §8 and §7.3.
17. **X3.** Confirm `subagents` at C1, reuse of the component-host channel for `sandbox` children (U1 §5.10), `remote` at C2, and whether in-realm compartments become a placement.
18. **I1.** The promotion gate for learner children's candidate branches (the I1 part of FND-P9-003).
19. **U2.** Keep `spawns: 0` for the C0 reference agent, and decide whether its C1 profile adopts `subagents@1`.
20. **X4.** Place AC-W1-5 (the live fork and fresh leg) in round 2's plan and confirm W1's C1 placement.

## Spec requirements emitted

Proposed, within REQ-ORC-100 … REQ-ORC-199. 41 ids are used (REQ-ORC-100 … REQ-ORC-140); REQ-ORC-141 … REQ-ORC-199 are unused.

**Child runs and lineage (§3)**
- REQ-ORC-100 — Every child (any spawn mode, delivery, placement or participant class) is a ledger run with its own run id, fence, header group and exactly one terminal outcome; no child, in-process or turn-scoped, is exempt from persistence. · fixture-verified · C1 · F1, F10
- REQ-ORC-101 — A child's `ledger.run.created` names `parent` and carries `causes` with the parent's `subagents.child.spawned`; a fork child also sets `forkOf`; the child's own `compose.plan.bound` and `subagents.child.bound` (mode, depth, root, carve, derivation, placement, delivery, result contract, scope, recorded limits) precede its first model call. · fixture-verified · C1 · F1, F10
- REQ-ORC-102 — On the parent side every spawn is recorded as a spawn effect plus `subagents.child.spawned` (with `scope.effect` and `scope.childRunId`) before the child's header commits, and each child's end as `subagents.child.finished` and, when consumed, `subagents.child.joined`; `LineageReader.verify` checks that both directions agree. · fixture-verified · C1 · F1, F10
- REQ-ORC-103 — Only `Spawner` creates parent-linked runs: the server's `runs/start` refuses a `parent`, a parent link without a recorded derivation yields no grants, and a child's principal is its parent's. · fixture-verified · C1 · F1, F13
- REQ-ORC-104 — Children inherit the parent's conversation (erasure) scope by default; `scope: 'own'` copies and re-encrypts every inherited chunk and bound blob under the new scope at spawn, before the child's first event. · fixture-verified · C1 · F10
- REQ-ORC-105 — The `subagents` part depends on `contracts` and `ledger` only, with `budget`, `authority`, `effects` and `context` optional, and its conformance kit runs a hand-rolled parent loop that spawns and joins children without the kernel. · fixture-verified · C1 · F1, F10
- REQ-ORC-106 — A parent appends its terminal event only after every live child is terminal or has a recorded cancel request whose grace expired; after a parent takeover, live children are re-attached through `LineageReader`, and a store-open sweep cancels children of terminal parents. · fixture-verified · C1 · F12

**Spawn (§4)**
- REQ-ORC-107 — One `Spawner` seam serves the kernel's `spawn` directive, the model-facing spawn tool and hand-rolled loops, and starts any `Participant` (native kernel, hosted adapter or foreign loop) through `ChildStarter`. · fixture-verified · C1 · F1
- REQ-ORC-108 — A run may spawn only definitions its own definition lists under `children` by digest; the spawn tool's `agent` argument is a plan-derived enum of those names. · fixture-verified · C1 · F15
- REQ-ORC-109 — The tool family `heniochos.subagents.*` (`spawn_agent`, `wait_agents`, `agent_status`, `send_to_agent`, `cancel_agent`, `merge_agent_changes`) declares the effect classes and capability requirements of §4.5, and every control tool accepts only ids of the calling run's own children. · fixture-verified · C1 · F1, F12
- REQ-ORC-113 — Every spawn is an effect of class `irreversible` whose child run id is minted at intent time and recorded on the dispatch marker, with a ledger probe by that id and, for awaited children, the child id as the durable handle, so that no crash yields zero or two children for one spawn. · fixture-verified · C1 · F12
- REQ-ORC-114 — The spawn tool declares a timeout equal to the child's carved wall-clock ceiling, and `subagents.child.spawned` always carries the spawning effect's ordinal so the child's trace nests under it. · fixture-verified · C1 · F12
- REQ-ORC-115 — A child's plan is compiled from its own definition (a fork runs the parent's), its `effectiveEnvelope` is the per-dimension minimum of its plan's envelope and its carve, and the carve is recorded on `subagents.child.bound`. · fixture-verified · C1 · F10, F11

**Isolation (§5)**
- REQ-ORC-110 — Spawn modes are `fresh` (default), `seeded` and `fork`; a fork runs the parent's own plan and is refused `fork_incompatible` otherwise; what each mode inherits and writes back is the versioned list `heniochos/child-inheritance@1`. · fixture-verified · C1 · F4
- REQ-ORC-111 — A fork's point is the parent's `ledger.step.opened` of the spawning step (exclusive); its first request reuses the parent's last request's non-volatile chunks by reference, is chunk-compared before dispatch with any mismatch recorded, and on breakpoint-only dialects carries a breakpoint at the inherited end. · live-executed · C1 · F4, F6
- REQ-ORC-112 — A fork's declared tools equal its parent's while its grants are its own (calls outside them get a typed denial at execution); all runs of a conversation share its cache key and provider binding; each child's queue delay and measured first-call cache read are recorded. · live-executed · C1 · F5, F6
- REQ-ORC-116 — Placement is one of `shared-process`, `process`, `sandbox`, `remote`, never weaker than the child definition's trust; unadmitted components, quarantined and learner children and every hosted-participant child run in `sandbox` placement; an unenforceable placement is refused, never downgraded. · fixture-verified · C1 (remote C2) · F13
- REQ-ORC-117 — Every non-shared placement receives `heniochos/grant-token@1` and crosses only through `Spawner` as a membrane; a `shared-process` child receives only its own decision point, exec handle and run writer. · fixture-verified · C1 · F13, F2
- REQ-ORC-118 — A learner child has S3's `review@1` grants, no `spawn` or messaging, writes only to a candidate branch or worktree, runs in `sandbox` placement that refuses to start without enforcement, is background and unattended, and never merges its own changes. · fixture-verified · C1 · F14
- REQ-ORC-119 — Child authority is S3's `derive`: a `spawn` grant is required; requests come from the child definition and may only be narrowed; omitted kinds are not granted; the derivation is captured at the decision and recorded in the parent before the child's first event; attended children's asks route to the parent's channel tagged with the child id; background and unattended children's asks are typed denies; revocation cascades. · fixture-verified · C1 · F2
- REQ-ORC-128 — Every child that can run commands runs them under the default-on sandbox with a profile compiled from its own grants; a child whose profile cannot be enforced is refused at its own admission, and weaker modes reach it only as derived `sandbox.weaken` grants. · live-executed (macOS and Linux) · C1 · F13 (Q-41)
- REQ-ORC-129 — A hosted-participant child runs in `sandbox` placement, is carved at turn granularity with unenforceable required dimensions refused, has the carve mirrored into the participant's native caps where they exist, and has the participant's own multi-agent features off unless its definition requests them; the participant's internal subagents are reported facts, not Heniochos children. · fixture-verified · C1 · F13, F3

**Budgets, fan-out and overhead (§8)**
- REQ-ORC-120 — A carve covers every execution-envelope dimension, is at most the parent's remainder and the request (`spawns` minus the spawn being made; `recursion_depth` the parent's minus one), is reserved from the parent at spawn by default, and never grows except through a `budget.extension` effect bounded by the parent's remainder. · fixture-verified · C1 · F3, F11
- REQ-ORC-121 — A `shared` carve is allowed only for one awaited child while no other child is live and no parent effect is in flight, and becomes `reserved` when a second child is spawned. · fixture-verified · C1 · F11
- REQ-ORC-122 — An omitted carve is the fair share `remainder / (maxConcurrentChildren + 1)`; an awaited child's turn wall is at most the parent's remaining turn wall and a background child's run wall at most the parent's remaining run wall; an unpriced child under a parent cost ceiling is refused; judge-purpose children charge the measurement budget. · fixture-verified · C1 · F11
- REQ-ORC-123 — Child spend is applied to the parent's meter on every child usage append, recorded durably and idempotently as `budget.child.charged` with a child cursor at the parent's next commit group and at the child's end, and reconciled after the cursor on resume; the unused carve is released at the child's end and any overshoot is charged and recorded. · fixture-verified · C1 · F3, F11
- REQ-ORC-124 — A parent's declared maximum overshoot is its own one-call estimate error plus each live child's declared maximum overshoot, recursively. · fixture-verified · C1 · F11
- REQ-ORC-125 — A `maxConcurrentChildren` guard bounds live children per run, with spawn admission `queue` (bounded by a queue deadline) or `refuse` when it is full, and the carved `spawns` and `recursion_depth` bound the whole tree by the root's ceilings. · fixture-verified · C1 · F3, F11
- REQ-ORC-126 — Each child's effective limits are recorded on `subagents.child.bound`; the default profile for definitions with children is `subagents@1` (8 spawns, depth 1, 4 concurrent, queue 60 s, cancel grace 10 s), derived and labelled uncalibrated, never copied from a comparator; C0 keeps `spawns: 0`. · fixture-verified · C1 · F3, F15
- REQ-ORC-127 — Spawn latency, placement start-up, first-call cache efficiency, inherited context, delegation tokens, the coordination record, idle reservation and tree cost are computed by P-eval queries over ledger facts, with no instrumentation outside the ledger. · fixture-verified · C1 · F6, F11

**Merge, background children and handoffs (§6)**
- REQ-ORC-130 — A background child's spawn effect settles at start with a receipt; the child is unattended, its asks are typed denies and its budget exhaustion ends it. · fixture-verified · C1 · F7
- REQ-ORC-131 — A background child's completion is recorded as `subagents.child.finished` at the parent's next commit group and reaches the parent's model only at a step boundary, as its `notify` setting says; a `wake` opens at most one follow-up turn. · fixture-verified · C1 (wake without a live driver C2) · F7
- REQ-ORC-132 — No background child outlives its parent run: live children are cancelled bottom-up before the parent's terminal event. · fixture-verified · C1 · F7
- REQ-ORC-133 — `wait_agents` waits for all or the first of the given children with a timeout bounded by the parent's remaining turn wall, and a timeout leaves the children running. · fixture-verified · C1 · F7
- REQ-ORC-134 — A child finishes only through an explicit typed completion; a child that stops without it ends with a typed non-`completed` outcome. · fixture-verified · C1 · F8
- REQ-ORC-135 — A child definition's result schema is validated in the child with bounded repair and again by the parent at join; an invalid artifact yields a typed join error, never unvalidated data. · fixture-verified · C1 · F8
- REQ-ORC-136 — A child returns a typed `ChildResult` (terminal outcome with cause, validated result by reference, a receipt of settled and unresolved effects, usage, handles, an untrusted label), rendered for the parent's model within the tool output budget with the overflow behind a handle. · fixture-verified · C1 · F8
- REQ-ORC-137 — Nothing but the `ChildResult` crosses back to the parent; workspace changes reach the parent only through a decided merge effect, and live siblings with overlapping write scopes are refused unless both definitions declare shared writes. · fixture-verified · C1 · F8, F14
- REQ-ORC-138 — A handoff among targets declared by the run's own definition that stay within its authority and budget is a recorded participant switch inside the run (with a prefix refresh); any other handoff is a child run with `transfer` delivery whose result becomes the parent's final answer. · fixture-verified · C1 · F9
- REQ-ORC-139 — The `subagents` conformance kit checks every documented child default against behaviour, including that an omitted authority kind is not granted and that recorded limits equal the documented profile. · fixture-verified · C1 · F15, F2
- REQ-ORC-140 — Cancellation propagates depth first: children are cancelled after the parent's stream and tools stop and before its own compensations and terminal event; each child gets a cooperative grace, then a placement-specific hard stop; children compensate before their parent; a parent's own terminal outcome or budget exhaustion cancels its children, and a child's failure never cancels its parent or siblings. · fixture-verified · C1 · F12 (K1 F9, R3 F8)

## Proposed register entries

CSV fragments for the coordinator to merge (workers never edit registers). Each row has the header's column count, quotes any field containing a comma or quote, and contains no embedded newline (checked with Python's `csv` module before submission). The 17 superseding findings rows copy `claim_or_contract` verbatim from each finding's latest row.

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-W1-001,https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md,Prompt caching,Anthropic,2026-10-26T03:01:03Z,page as fetched; sha256 877d675a151da3dc66132fcb0226551a6484ad70c3f8a610e11f363a9b3d8aaa,official-docs,"Re-fetch for W1 (different digest from SRC-K2-001); used for the Haiku 5.5 minimum (512 tokens), lifetime from request start, 20-block lookback, writes only at breakpoints, workspace isolation, the Haiku 5.5 price row and max_tokens 0 pre-warm; no version stamp"
SRC-W1-002,https://platform.claude.com/docs/en/about-claude/pricing.md,Pricing,Anthropic,2026-10-26T03:01:03Z,page as fetched; sha256 f71573e3b8280316d567a310cdc9a469c6c56a3a0c13d9156446e4af340be39e,official-docs,"Price source for the W1 spike pre-flight and cost (Claude Haiku 5.5: input 0.10, 5-minute write 0.125, hit 0.01, output 0.50 USD per MTok up to 100,000 tokens); no version stamp"
SRC-W1-003,https://developers.openai.com/api/docs/guides/prompt-caching.md,Prompt caching,OpenAI,2026-10-26T03:01:03Z,page as fetched; sha256 5ef36de765cb4e16fdab153e13799d9f22b46ee1ff0d602375442c4cae2cc379,official-docs,"Used for implicit-only caching on models before GPT-5.6, 128-token rounding, routing inputs, prompt_cache_key, the 15 requests-per-minute overflow and the model table; no version stamp"
SRC-W1-004,https://developers.openai.com/api/docs/pricing,Pricing,OpenAI,2026-10-26T03:01:04Z,page as fetched; sha256 7f26b4094585e5a8ddfa9e42f433cb7ea858009ce006d1b32bd7a147a5f4407f,official-docs,"Price source for the W1 spike (gpt-5-nano standard tier: input 0.05, cached input 0.005, output 0.40 USD per MTok), read from the page's embedded pricing table; no version stamp"
SRC-W1-005,https://platform.claude.com/docs/en/api/messages.md,Messages API reference,Anthropic,2026-10-26T03:19:43Z,page as fetched; sha256 701b5598b79dbb50c904eb49076ea2ef87ec1ac4399bc4a46a4539b998a1fe0c,official-docs,Only the statement that consecutive user or assistant turns are combined into one turn was relied on (spike design: the fork task follows the parent's final user turn)
SRC-W1-006,docs/design/W1_artifacts/spike-fork-cache.md,W1 fork-cache measurement sheet,Heniochos (W1),2026-10-26T03:23:13Z,spikes/W1-fork-cache (uncommitted WIP); run.mjs sha256 a22d11bf2c48559569dee5bc50e34bf153d67055d24bc5365cb99c614cad1117,measured-spike,"39 paid calls on claude-haiku-5-5 and gpt-5-nano, small N, synthetic prompts; supports mechanism and direction, not a C0 cost commitment"
```

**findings.csv** (FND-W1-001 … FND-W1-015 new; then the 17 superseding rows of §10)

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-W1-001,W1,major,Every child is a durable ledger run linked both ways (child header parent plus causes; parent spawn effect and subagents.child.*); no exemption for in-process or turn-scoped children (DeepSeek Harness exempts caller-delivered children from persistence),open,F1 (DeepSeek Harness and Codex at pins); answers P2 open question 3,W1 §3 (REQ-ORC-100 to REQ-ORC-106); X1 (event kinds); R4 (re-attach),docs/design/W1_subagents.md#f1
FND-W1-002,W1,major,"Shipped child authority copies (Codex: parent approval policy, reviewer, cwd and permission profile re-imposed after roles) or pins (DeepSeek Harness: approval never, delegated policy logged in the child); W1 adopts S3 derive, captured at the decision and recorded in the child header",open,F2 (code at pins); closes the Codex Q-33 W1 gap,W1 §5.3 (REQ-ORC-119); L7 (docs-versus-behaviour check),docs/design/W1_subagents.md#f2
FND-W1-003,W1,major,"No audited host carves child budgets (shared counters, post-response USD caps, independent nested ceilings, depth and concurrency only; Mastra background tasks bound concurrency, time and retries but not spend); W1 carves with reservation on every dimension plus a concurrency guard",open,F3; K1 F6 extended,W1 §8 (REQ-ORC-120 to REQ-ORC-126); T3 (accounting); E2 (calibration),docs/design/W1_subagents.md#f3
FND-W1-004,W1,major,"Fork point is the parent step.opened of the spawning step (exclusive); the fork reuses the parent last request chunks by reference, keeps declared tools identical and narrows grants at execution",open,F4 (DeepSeek Harness and Codex at pins; Qwen via P4),W1 §5.1 (REQ-ORC-110 to REQ-ORC-112); R4 (fork fold and pruning),docs/design/W1_subagents.md#f4
FND-W1-005,W1,minor,"Provider cache mechanics bound fork savings: Anthropic Haiku 5.5 minimum 512 tokens, 5-minute lifetime from request start, 20-block lookback, writes only at breakpoints, workspace isolation; OpenAI earlier models implicit only, 128-token rounding, key-assisted routing, overflow above 15 requests per minute",open,F5 (vendor docs fetched 2026-10-26),W1 §5.1 FK6-FK7; E2 (OBS-W1-003),docs/design/W1_subagents.md#f5
FND-W1-006,W1,major,"Measured: forks read the parent whole prefix from cache (Anthropic 5/5, 9,588-9,616 of 9,620 tokens; OpenAI 9/10, 5,248-5,376 of 5,530); fresh children of the same plan read the stable tier only (7,332 of 7,925; 4,096 of 4,370 in 9/10); first-call cost fork/fresh 0.66 (Anthropic) and about 1.0 (OpenAI median); 85-90 percent saving against an uncached fork; spend 0.006242 USD",open,"F6 measured-spike; satisfies OBS-P4-002; small N, two cheap models","W1 §11 (REQ-ORC-111, REQ-ORC-112); E2 (OBS-W1-003)",docs/design/W1_artifacts/spike-fork-cache.md
FND-W1-007,W1,major,"Background children are ledger runs, not model-visible state: the spawn effect settles at start with a receipt, completion is a coordination fact delivered at a step boundary per notify, they are unattended and carved, and never outlive the parent run",open,"F7 (Mastra at pin; Deep Agents, MAF, Pydantic, Claude via notes)",W1 §6.3 (REQ-ORC-130 to REQ-ORC-133); R5 (wake without a live driver),docs/design/W1_subagents.md#f7
FND-W1-008,W1,major,"A child finishes only through explicit typed completion validated against its result schema (in the child and at join); the parent receives a typed ChildResult with outcome, effects receipt, usage and an untrusted label; nothing else crosses back",open,"F8 (Gemini, goose, Deep Agents, Claude, MAF via notes)",W1 §6.1-§6.2 (REQ-ORC-134 to REQ-ORC-137); S5 (trust label),docs/design/W1_subagents.md#f8
FND-W1-009,W1,major,Answer to A3 open question 6: an OpenAI-style handoff is a participant switch inside one run when targets are declared by the run definition and share its authority and budget; otherwise a child run with transfer delivery,open,F9 (Agents JS at pin; K1 §4.4 test),W1 §6.4 (REQ-ORC-138); X1 (kernel.participant.switched),docs/design/W1_subagents.md#f9
FND-W1-010,W1,major,"Derivation: every kind of child fits R2 existing run header (parent, forkOf, causes) with no new entity kind, and children inherit the parent conversation (erasure) scope by default under Q-48; scope own copies and re-encrypts at spawn",open,F10; answers R2 open question 14,"W1 §3.4, §5.4 (REQ-ORC-100 to REQ-ORC-104); L6 (legal sufficiency of tree erasure)",docs/design/W1_subagents.md#f10
FND-W1-011,W1,major,"Derivation: carving with reservation on every dimension (including spawns and recursion_depth) bounds the whole tree by the root ceilings, with overshoot at most one call estimate error per live run",open,F11,W1 §8.1-§8.3 (REQ-ORC-120 to REQ-ORC-125); T3,docs/design/W1_subagents.md#f11
FND-W1-012,W1,major,"Derivation: a spawn recorded as an irreversible effect with a pre-minted child run id on the marker, a ledger probe and the child id as durable handle yields exactly one child per spawn under any crash",open,F12; confirms R3 open question 12 and K3/S3 class,"W1 §4.4 (REQ-ORC-113, REQ-ORC-114); L7 (crash-matrix extension)",docs/design/W1_subagents.md#f12
FND-W1-013,W1,minor,"Placement follows what must be isolated: shared-process (trusted; capability discipline), process, sandbox (untrusted components, quarantined, learner and hosted children), remote; non-shared placements need grant-token@1; unenforceable placement is refused, never downgraded",open,"F13 (derivation over S3, K7, R2, G1-4)","W1 §5.5 (REQ-ORC-116, REQ-ORC-117); S2 (child host, remote fence); X3 (tiers)",docs/design/W1_subagents.md#f13
FND-W1-014,W1,minor,"Learning workers are a learner child profile: review@1 grants, no spawn or messaging, writes only to a candidate branch, sandbox placement that refuses without enforcement; the merge is a separate promotion step",open,"F14 (Letta, Hermes via P9)",W1 §5.6 (REQ-ORC-118); I1 (promotion gate),docs/design/W1_subagents.md#f14
FND-W1-015,W1,minor,"Comparator defaults are unreliable evidence (constants attributed to another product, guides contradicting code); W1 defaults are derived and labelled uncalibrated, effective child limits are recorded at spawn, and the kit checks documented defaults against behaviour",open,F15,"W1 §8.3 (REQ-ORC-126, REQ-ORC-139); L7; E2",docs/design/W1_subagents.md#f15
FND-P4-006,P4,major,"Gemini CLI subagents with omitted tools inherit all parent tools, contradicting its docs; Heniochos omitted grant must mean none or attenuated",accept,Resolved by W1 §5.3 rule 2: a child gets only derived grants and an omitted kind is not granted (S3 derive adopted); §5.9 AC-W1-11 and REQ-ORC-139 check it against the docs,"W1 part landed at W1 §5.3 (REQ-ORC-119, REQ-ORC-139); S3 (REQ-POS-416)",docs/design/W1_subagents.md §5.3
FND-P4-010,P4,minor,Qwen Code comments attribute several constants to another product's source files; Heniochos must not adopt those constants on that basis,accept,"Resolved by W1 F15 and §8.3: no Qwen constant (including the fork cap of 200) is adopted; subagents@1 values are derived, labelled uncalibrated and recorded at spawn",K2; W1 part landed at W1 F15 and §8.3 (REQ-ORC-126),docs/design/W1_subagents.md §8.3
FND-P2-016,P2,note,"Q-33 completeness check (fresh read-only reviewer): DeepSeek Harness 3 slices complete and 6 with gaps, Cordis 8 and 1 (its 5 n/a rows legitimate); no positioning gap",defer,"Partly resolved by W1 F1 and F4: DeepSeek Harness in-process spawn and fork children read at the pin (durable parentSession header and parent subagent/catalog event; persistence mandatory for continuable children, optional for caller-delivered ones; fork seed captured once); remaining: the other units' design-stage gaps","K2, K3, S7, K7, W1, H2, T1 per docs/planning/reviews/Q33_completeness_check.md; W1 part landed at W1 F1, F4 and §9.12",docs/design/W1_subagents.md#f1
FND-P6-016,P6,note,"Q-33 completeness check (fresh read-only reviewer): Agents JS 4 slices complete and 5 with gaps, Codex 3 and 6, Claude Agent SDK 5 and 4 (docs-only); no positioning gap; two not previously routed (Codex StateDbHandle state database to R1; Agents JS eval entry point to E1)",defer,"Partly resolved by W1 F2: Codex child policy inheritance read at the pin (multi_agents_v2/spawn.rs, thread_spawn.rs, agent/child_config.rs): children copy the parent's live approval policy, reviewer, cwd and permission profile, re-imposed after role layering; remaining: the other units' design-stage gaps","S1, S2, H1, K2, K3, K5, R1, T1, E1, W1 per docs/planning/reviews/Q33_completeness_check.md; S6 part landed at S6 F1, F2, F11; K5 (Agents JS memory and skills capabilities; Claude Code skills and settings pages, routed by S6); W1 part landed at W1 F2 and §9.14",docs/design/W1_subagents.md#f2
FND-P4r1-004,P4r1,major,Kilo Agent Manager is model-callable worktree fan-out on one shared backend; only sandbox policy propagates (single-use in-memory token); no budget; .env copied into worktrees; Task subagents attenuate by deny rules,accept,"Resolved by W1: model-callable fan-out is bounded by carved budgets, spawns, depth and a concurrency guard (§4.2, §8); the parent-bound authority token becomes a durable S3 derivation plus grant-token@1 for non-shared placements (§5.3, §5.5); isolation choices beyond a shared backend (§5.5); worker@1 never copies secret files into worktrees (§5.6); S3's part is S3 F7 and §5","W1 part landed at W1 §4.2, §5.3, §5.5, §5.6, §8 (REQ-ORC-116, REQ-ORC-119, REQ-ORC-120 to REQ-ORC-125); S3; S1; P12 (REQ-POS-716; REQ-POS-717)",docs/design/W1_subagents.md §5.5
FND-P9-003,P9,major,"Learning workers should be confined, non-delegating child runs writing only a candidate branch (Letta worktree pattern; Hermes dispatch whitelist)",defer,"Partly resolved by W1 §5.6: the learner child profile (S3 review@1 grants, no spawn or messaging, writes only to a candidate branch or worktree, sandbox placement that refuses without enforcement, background and unattended; the merge is never the child's); remaining: I1's promotion gate",W1 part landed at W1 §5.6 (REQ-ORC-118); I1 (REQ-POS-1103),docs/design/W1_subagents.md §5.6
FND-P9-006,P9,minor,Hermes in-repo guides misstate defaults: max_iterations 500 (code unlimited) and delegation 3 children / depth 2 (code 10 / 1),accept,"Resolved by W1 F15 and §8.3: W1 takes no default from Hermes guides; its child limits are derived, finite and recorded on subagents.child.bound so docs drift is visible",K1; W1 part landed at W1 F15 and §8.3 (REQ-ORC-126) (REQ-POS-1115),docs/design/W1_subagents.md §8.3
FND-P9-008,P9,minor,goose study refresh: loop is now an explicit state-machine operation pipeline; scheduler moved and feature-gated; rmcp 3.4.1 and ACP 2.2.0; subagent default turn limit rose from 25 to 1000,defer,"Partly resolved by W1 F3, F15 and §8.3 (W1 part): a child's turn and step limits are finite carves from the parent, recorded at spawn, never a silent fallback to a global default; remaining: the other units' parts","K1; R5; K3; H1; W1 part landed at W1 F3, F15 and §8.3 (REQ-ORC-120, REQ-ORC-126)",docs/design/W1_subagents.md §8.3
FND-K1-006,K1,major,"Budget semantics: reserve-then-consume before any wrapper, finite and recorded defaults, carve-and-charge-on-append for children, cap-never-expand on every dimension, unpriced as typed refusal; no audited host does all of these",defer,"Partly resolved by W1 §8.1 and §8.2 (W1 part): carve with reservation on every dimension, never growing, live charge on every child append with a durable idempotent budget.child.charged, release at the child's end, recursive overshoot bound; remaining: T3 accounting (budget.child.charged, onChildEnd, guard fields)","T3; W1 part landed at W1 §8.1, §8.2 (REQ-ORC-120 to REQ-ORC-125) (REQ-KRN-112 to REQ-KRN-115)",docs/design/W1_subagents.md §8.1
FND-K1-009,K1,minor,"Steer applies at step boundaries, follow-up opens turns, cancel propagates bottom-up to stream, tools (then sandbox kill) and children; approval waits are durable effect states never resolved by re-running code",defer,"Partly resolved by W1 §7.3 (W1 part): children are cancelled depth first after the parent's stream and tools stop and before its compensations and terminal event, with grace then a placement-specific hard stop; remaining: S7's cancel UX","K1; S7; W1 part landed at W1 §7.3 (REQ-ORC-140) (REQ-KRN-121, REQ-KRN-122)",docs/design/W1_subagents.md §7.3
FND-K2-017,K2,minor,Forks and children get the parent's prompt cache only with a byte-identical prefix; recorded-chunk reuse gives that by construction; cost effect unmeasured (OBS-P4-002),accept,"Resolved by W1 F6 and §11: measured on Anthropic claude-haiku-5-5 (forks 5/5 read 9,588-9,616 of 9,620 tokens; fresh 5/5 read 7,332 of 7,925) and OpenAI gpt-5-nano (forks 9/10 read 5,248-5,376 of 5,530; fresh 9/10 read 4,096 of 4,370), prefix identity checked with the chunk-list comparison before paying; fork rules FK1-FK7 in §5.1; OBS-P4-002 satisfied","K2 §6.5, §8.6; REQ-KRN-507, REQ-KRN-551; W1 part landed at W1 F6, §5.1 and §11 (REQ-ORC-111, REQ-ORC-112)",docs/design/W1_artifacts/spike-fork-cache.md
FND-S3-002,S3,minor,"Object-capability rules adopted: no ambient authority, designation bundled with permission, attenuation by interposition, caretaker revocation and membranes; in-process they are a discipline, the OS sandbox is the boundary",defer,"Partly resolved by W1 §5.3 item 8 (W1 part): Spawner is the membrane for non-shared placements (token, results, handles and control cross only through it and revoke together); shared-process children receive only their own seams; remaining: K7 seam injection and the hosted membrane part as their owners land or route them","S3; K7 (seam injection); W1, H1 (membranes) (REQ-SEC-205, REQ-SEC-226); W1 part landed at W1 §5.3 item 8 (REQ-ORC-117)",docs/design/W1_subagents.md §5.3
FND-S3-007,S3,major,"Child authority: grants derived by containment with the more restrictive mode, inherited floor and forbids, omitted means none, derivation recorded in the parent before the child starts, cascading revocation, child asks routed to the parent; no incumbent combines these and none slices budgets",accept,"Resolved by W1 §5.3: W1 adopts derive unchanged (containment with the more restrictive mode, inherited floor and forbids, omitted means none, captured at the decision and recorded in the parent before the child starts, cascading revocation, attended children's asks routed to the parent's channel tagged with the child id, background and unattended asks typed denies), with the budget carve travelling in the same commit group",W1 part landed at W1 §5.3 (REQ-ORC-119); S3 (REQ-SEC-224 to REQ-SEC-228),docs/design/W1_subagents.md §5.3
FND-S3-008,S3,minor,"Attenuable bearer tokens (macaroon-style chained MACs with caveats) are needed only where authority crosses a process (C1); in-process grants stay a per-run table; the ledger, not the token, is the source of truth",defer,"Partly resolved by W1 §5.3 item 6 and §5.5 (W1 part): every non-shared placement (process, sandbox, remote) receives grant-token@1 and is verified against the parent's ledger; shared-process children keep in-process grants; remaining: S4 root-key custody",S3; W1 part landed at W1 §5.3 and §5.5 (REQ-ORC-117); S4 (root key custody) (REQ-SEC-229),docs/design/W1_subagents.md §5.5
FND-S3-012,S3,minor,"The design-patterns paper finds general-purpose agents not securable by design today and every provable pattern costly for a coding agent; patterns become per-composition presets (plan-execute with narrowing, quarantined children) at C1",defer,Partly resolved by W1 §5.6 (W1 part): quarantined@1 children run in sandbox placement with a required result schema and no spawn; remaining: S5 and K1 parts,"S5; K1; W1 part landed at W1 §5.6 (REQ-ORC-116, REQ-ORC-118)",docs/design/W1_subagents.md §5.6
FND-R3-008,R3,major,"Compensation is an ordinary decided, idempotent, absence-safe effect run as a saga with an unresolved terminal, automatically only for in-doubt recovery or opt-in cancel; edit pre-images are captured but never applied automatically",defer,"Partly resolved by W1 §7.3 and §4.4 (W1 part): under compensateOnCancel each child compensates its own effects before its parent, and a spawn declares no compensation of its own; remaining: S7's cancel and undo UX",S7 (cancel and undo UX); W1 part landed at W1 §7.3 (REQ-ORC-140),docs/design/W1_subagents.md §7.3
FND-U1-012,U1,major,"The plan digest should cover what Heniochos executes and configures, including the whole execution envelope and the model adapter, and leave price tables and capability snapshots beside it",accept,"Resolved by W1 §4.6 and §8.1 (W1 part, child plans): a child's plan digest is its own definition's (a fork runs the parent's), its effective envelope is the per-dimension minimum of its plan's envelope and the carve, recorded on ledger.run.created, and the carve is recorded on subagents.child.bound",U1 §5.1 and §5.2; REQ-DX-140; REQ-DX-141; W1 part landed at W1 §4.6 (REQ-ORC-115),docs/design/W1_subagents.md §4.6
```

**observation-obligations.csv** (OBS-P4-002 superseding row, satisfied; three new obligations)

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P4-002,"Do Qwen fork subagents achieve provider prompt-cache hits as claimed, and what is the cost delta versus fresh subagents? (superseding row: re-owned from 'W1 with K2' to W1, because the paid leg and the fork contract are W1's; K2 contributed the design)",W1,After Q-24 credentials,"Measured cache read/write token counts for N>=5 fork vs N>=5 fresh spawns from one parent (prefix above the provider minimum) on one explicit-cache and one implicit-cache provider, with variance and cost; prefix identity checked before the paid call with K2's chunk-list comparison",none (F20 mechanism VERIFIED; cost effect vendor-claim),"W1 note F6 and §11; docs/design/W1_artifacts/spike-fork-cache.md (Anthropic claude-haiku-5-5: forks 5/5 read 9,588-9,616 of 9,620 tokens, fresh 5/5 read 7,332 of 7,925; OpenAI gpt-5-nano: forks 9/10 read 5,248-5,376 of 5,530, fresh 9/10 read 4,096 of 4,370; prefix identity checked before paying; spend 0.006242 USD)",satisfied
OBS-W1-001,"What do spawn and placement cost (shared-process, process and sandbox children: time from spawn intent to the child header and to its first model call) once the subagents part and its child host exist, on macOS and Linux?",L7 (with S1r1 for the Linux sandbox start-up),When the C1 subagents part and its child host exist,"Microbenchmark N>=5 per placement per OS with warm-up runs discarded (CONVENTIONS §9.2), from ledger timestamps",none (sizes W1 §5.5 and the placement guidance behind REQ-ORC-116),L7; W1 §8.4,open
OBS-W1-002,"At a matched root execution envelope, do subagent trees (k parallel worker children; fork versus fresh; depth 2 versus 1) change outcome and cost per solved task against a single agent (W1 hypotheses H-W1-1 to H-W1-4), and what should subagents@1 be?",E2,C1 experiment round (budget per Q-50 via X4),"E2 experiment with replicates per cell, typed outcomes with cause, tree cost from the P-eval rollup",none (calibrates subagents@1 behind REQ-ORC-126),"E2; W1 §8.3, §8.4",open
OBS-W1-003,"Do fork children keep their cache reads when queued past the provider cache lifetime, under burst fan-out on implicit-cache routing (above 15 requests per minute), with different sibling tasks, and on OpenAI models with explicit breakpoints (GPT-5.6 and later); what does the B4 breakpoint at the inherited end contribute?",E2 (with T3 for the cost model),Build-round budget (Q-50) or a later approved reserve draw,"N>=20 child first calls per condition on one explicit-cache and one implicit-cache provider: cache read and write counts, misses, cost at list price; prefix identity checked before paying","none (refines W1 §5.1 FK3, FK7 and the miss term in §8.4)",E2; W1 §11,open
```

**resource-log.csv** (one row per paid batch, the session's unmetered inference and elapsed minutes)

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
W1,inference_usd,0.003746,USD,estimate,"anthropic/claude-haiku-5-5; 13 calls (spike W1-fork-cache L1: 1 parent, 5 fork, 5 fresh, 2 control); usage x list price (https://platform.claude.com/docs/en/about-claude/pricing.md retrieved 2026-10-26T03:01:03Z); coordinator-approved reserve draw",2026-10-26T03:23:13Z
W1,inference_usd,0.002496,USD,estimate,"openai/gpt-5-nano; 26 calls (spike W1-fork-cache L2: two trials of 1 parent, 5 fork, 5 fresh, 2 control); usage x list price (https://developers.openai.com/api/docs/pricing retrieved 2026-10-26T03:01:04Z); coordinator-approved reserve draw",2026-10-26T03:23:13Z
W1,inference_usd,,USD,not-measured,"W1 worker session (host model inference, not metered); no subagents; blank is unknown, never zero",2026-10-26T03:32:28Z
W1,elapsed_minutes,39,,actual,"W1 worker wall clock from brief read 2026-10-26T02:53:51Z to closing checks 2026-10-26T03:32:28Z per docs/planning/work/W1/progress.md: accepted-note anchors and registers 02:53-02:58Z, pinned code reads at four A2 pins 02:58-03:01Z, five web fetches 03:01Z and 03:19Z, design sections 03:05-03:16Z, spike build, dry runs and paid leg 03:17-03:23Z (39 calls), closing sections, register rows and checks to the end; no subagents (none available)",2026-10-26T03:32:28Z
```
