# Heniochos: landscape survey and scope clarification (first pass)

Version 0.2 · 2026-10-20 · Pre-meta-plan landscape and scope survey. It is not the meta-plan ([1_meta_plan.md](1_meta_plan.md)), not the research ledger, and not the spec.

**Addenda.** Dated corrections from accepted notes are appended under [Addenda](#addenda) at the end. Each supersedes only the text and cells it names; the original text stays in place.

**v0.1 → v0.2 delta.**
- *Additional research:*
  - the July 2026 eleven-harness source study (no production harness imports an agent framework; ACP's third role, harness hosting);
  - MCP `2026-07-28` (stateless core);
  - ACP v2 and AG-UI 1.0;
  - Google ADK 2.0 for TS, Strands TS, VoltAgent, Kilo CLI, Letta Code, Stagehand, verifiers/OpenEnv and Open Agent Spec.
- *Corrections:*
  - Mastra is dual-licensed: an Apache-2.0 core plus source-available `ee/`.
  - Docker Sandboxes ships as a proprietary CLI.
  - Gemini CLI's free tier moved to Antigravity CLI.
  - Anthropic owns Bun.
- *Operator decisions recorded (§6):* paraphrased brief; $150 spike cap; parallel-wave dispatch; full-vision tiered spec with a live-verified core; SDK as a library of parts. Q-1 to Q-15 stay working hypotheses.
- *§7 is superseded* by the meta-plan.

> *Heniochos* (ἡνίοχος) means the charioteer, "the one who holds the reins." The name suits a system whose job is to harness, steer and account for stochastic agents.

---

## 0. How to read this

- **Purpose.** Map the open-source agent-harness and agent-orchestration ecosystem as it stands in October 2026. Locate the overlaps between what you described and what already exists. Turn the brief into a candidate thesis, a scope boundary and a list of operator decisions. The next pass, a many-subagent meta-plan, will start from this list.
- **Evidence standard (first and second passes).** Sources were (a) the prior internal corpus in `local-only-docs/`: the HarnessHarness/MetaHarness docs 1–3, its spec, readiness and operational-readiness records, and the coding-agent-harness-study dossiers, snapshot 2026-08-04; (b) web research on 2026-10-20 in two passes, using project READMEs, official docs, specifications, release notes and vendor posts. The coding-agent-harness-study read source code. This pass did not. Claims about the 2026 projects come from their own documentation and have not been checked against code. Star counts and benchmark numbers come from third parties and are indicative only. Every claim is a **hypothesis for the next pass to verify**. The meta-plan's research rows must re-derive anything load-bearing from source.
- **Confidentiality.** Some generic engineering lessons below come from earlier production-harness work. They are stated in generic form, without project names or citations, so this document can be committed.

---

## 1. TL;DR

1. **The harness loop itself is now commodity.** In 2026 every major framework vendor shipped a batteries-included harness on top of its SDK: Pydantic AI Harness (2026-03), LangChain Deep Agents v0.5–0.7, Microsoft Agent Framework Harness (BUILD 2026), OpenAI Agents SDK *Sandbox Agents* (2026-04), Cloudflare *Project Think* (2026-04), the Claude Agent SDK, Vercel AI SDK 6 `Agent`/`WorkflowAgent`, the AWS "Strands Harness SDK" (TS), Google ADK 2.0 (TS GA 2026-08, graph workflow runtime), and DeepSeek Harness (2026-08). Building "another agent loop" is not a reason for Heniochos to exist.
2. **Production harnesses don't import frameworks.** The July 2026 source study of eleven production coding harnesses (~4 M lines) found that *none* imports a general-purpose agent framework for its core loop. All of them hand-roll async loops, and none uses vector embeddings for code retrieval. Agent-*application* builders do adopt frameworks (Mastra, LangChain); *harness* builders do not. Consequence, now an operator decision (Q-20): Heniochos is a **library of parts**. The ledger, sandbox, model adapter, eval/experiment plane, tracing and durable effects each work standalone, and the opinionated kernel and reference agent are optional compositions of them.
3. **The operational stack is badly fragmented, and that is the opening.** A production agent today typically combines a model SDK, a harness, a workflow engine (Temporal/Inngest/Restate/DBOS/Vercel Workflow), a sandbox vendor (E2B/Daytona/Modal/Docker Sandboxes), a tracing backend (Langfuse/LangSmith/Phoenix/Braintrust), an eval tool (promptfoo/Harbor/inspect), sometimes an optimizer (DSPy/GEPA), and increasingly a meta-harness (Omnigent/Helix). That is 5–8 projects with 5–8 data models. The trace, the durable history, the eval dataset and the experiment record each describe the same run, and none of them line up.
4. **No single project covers the end-to-end loop.** Here the loop means: run an agent (native or third-party) in an isolated, durable environment, with every step on one ledger; trace, evaluate and replay it; vary the harness as a factor in experiments; promote improvements under statistical gates. The closest are:
   - **LangChain stack** (LangGraph + Deep Agents + LangSmith): Python-first, and the observability/eval plane is closed SaaS.
   - **Mastra** (TypeScript): agents + workflows + memory + evals + observability + Studio. No coding-agent product, no OS sandbox kernel, no harness-as-experimental-factor, no hosting of third-party harnesses.
   - **Pydantic AI + Harness + Logfire** (Python; Logfire is closed).
   - **OpenHands SDK + Agent Canvas** (Python; strongest on isolation and hosting rival harnesses; weak on evals and experiments).
   - **Cloudflare Agents + Think** (TS; strongest durable runtime; tied to Cloudflare).
5. **A meta-harness layer formed during 2026.** Omnigent (Databricks, Apache-2.0, alpha, 2026-06), Helix (fleets of sandboxed agent desktops), Zed + the ACP Registry, OpenHands Agent Canvas, DeepSeek Harness driving Claude Code/Codex as subagents, and Cloudflare running Pi and OpenCode inside Durable Objects all treat *harnesses as swappable participants*. That validates the "hosted participant" idea from the prior MetaHarness program (ADR-0001). It also means the idea is no longer novel by itself.
6. **TypeScript is the right default.** Most harness *products* are TS: Claude Code, opencode, Gemini CLI, Qwen Code, cline, pi, OpenClaw, DeepSeek Harness, Kilo. So are the leading TS frameworks (Mastra, AI SDK, OpenAI Agents JS, Claude Agent SDK, deepagentsjs, Inkeep, Botpress ADK, Cloudflare Agents). The exceptions matter: **Python owns evals, benchmarks and optimization** (Harbor/Terminal-Bench, SWE-bench, inspect_ai, DSPy/GEPA, OpenHands, mini-swe-agent), and **Rust owns the best sandbox** (Codex: Seatbelt/Landlock/seccomp, network off by default). Interop with both is required. A TS-only implementation is plausible if sandboxing builds on OS primitives (cf. Anthropic's TS `sandbox-runtime`) or a small native helper. The runtime choice is open (Node, Bun or Deno). Anthropic acquired Bun in 2025-12; Bun stays MIT-licensed and is what Claude Code and the Claude Agent SDK ship on. Google moved Gemini CLI's free tier to "Antigravity CLI" in 2026-06, a reminder that vendor harness products churn.
7. **The protocol layer stabilized and shifted in 2026, and adapters must negotiate versions.**
   - MCP `2026-07-28` makes the core **stateless**: no `initialize` handshake, per-request `_meta` capabilities, `server/discover`, Multi Round-Trip Requests replacing server→client streams, a formal extensions framework with Tasks as an extension.
   - ACP **v2** is stable: `session/resume` with `replayFrom` replaces `session/load`, and there is a `session/fork` RFD.
   - AG-UI reached **1.0** (2026-09-30) with schema-generated SDKs, subagents, HITL interrupts and token usage.
   - A2UI (Google) covers generative UI. Open Agent Spec (Oracle) is a portable agent/flow definition language with adapters.
   - The OTel GenAI conventions moved to their own repository and remain *Development*.
   - The Agent Skills spec (agentskills.io, Apache-2.0) is the de facto procedure format.
8. **Proposed thesis (for ratification):** *Heniochos is an open-source, TypeScript-first agent platform, built as a library of independently adoptable parts. It ships, in one coherent ecosystem, a native harness kernel, durable execution, default-on sandboxing, a single run ledger that feeds tracing, evaluation, replay and experimentation, and multi-agent orchestration. Every component is swappable and measurable. Third-party harnesses (Claude Code, Codex, opencode, pi, …) can be hosted as black-box participants under the same sandboxes, policies, ledgers and evals.* The differentiator is not breadth. It is **one data model end to end** (run → trace → dataset → experiment → promoted change), plus **enforced** (not prompt-level) safety.
9. **The biggest risk is scope, and HarnessHarness is the warning.** That program produced a rigorous 2.5 MB spec and a 51-crate hermetic Rust workspace. Its honesty ceiling stayed at *fixture-verified*: no live provider call, no real deployment. Heniochos must be **live-first** (real models, real sandboxes, real users early). It should **adopt rather than rebuild** commodity layers, and run a much smaller first build round.

---

## 2. The landscape, by layer

These layers are analytical. Most projects span several of them. The bold entries are the ones you named.

| # | Layer | What it owns | Representative projects |
|---|---|---|---|
| L1 | Model access / gateway | provider abstraction, streaming, tool-call normalization, routing, cost metering | Vercel AI SDK providers + AI Gateway, pi-ai, LiteLLM (MIT + `enterprise/`), Portkey Gateway (TS, MIT), Bifrost (Go, Apache-2.0), OpenRouter, models.dev, agentgateway / Agent Router (AAIF) |
| L2 | Agent SDK (light harness) | typed loop, tools, structured output, handoffs | **Pydantic AI**, OpenAI Agents SDK (TS/Py), Claude Agent SDK, AI SDK `ToolLoopAgent`, **Mastra** agents, VoltAgent (TS), LangChain `create_agent`, **Microsoft Agent Framework**, Google ADK 2.0 (TS/Py/Go/Java), AWS Strands (TS/Py), smolagents, Agno, **DSPy** modules |
| L3 | Batteries harness library | workspace/fs/shell, planning/todos, compaction, memory, subagents, skills, HITL, harness profiles | **Pydantic AI Harness**, LangChain **Deep Agents** (py + js), MAF Harness Agent, Cloudflare Think, OpenAI Sandbox Agents, pi-coding-agent SDK, **OpenHands SDK**, cline SDK packages, **DeepSeek Harness** (Cordis) |
| L4 | Harness products (coding/general agents) | the full UX: TUI/IDE/desktop/web, sessions, permissions, product loop | **Claude Code**, **Codex**, **opencode**, Gemini CLI / Antigravity CLI, **Qwen Code**, **goose**, **cline**, Kilo CLI (opencode fork), **Zed Agent**, Hermes Agent, Letta Code, OpenClaw, Crush, Aider, Grok Build, Kimi Code, Mistral Vibe, **mini-swe-agent**, **pi** |
| L5 | Meta-harness / host / fleet | runs *other* harnesses under common sessions, policy, sandboxes, collaboration | Omnigent, **Helix**, OpenHands Agent Canvas, Zed (ACP host + registry), goose (ACP client), DeepSeek Harness (drives CC/Codex), OpenAI Symphony (tracker-as-control-plane pattern), Cloudflare harness adapters (Pi, OpenCode in DOs) |
| L6 | Orchestration / workflow graphs | explicit DAG/state machines, multi-agent topologies, checkpointing | **LangGraph**, **CrewAI** (Crews + Flows), **LlamaIndex** Workflows/AgentWorkflow, **Haystack** pipelines, MAF Workflows, Mastra workflows, **Inkeep** (agent graphs), AutoGen/AG2 |
| L7 | Low-code agent app platforms | visual builders, app hosting, channels | **Dify**, **Botpress** (+ TS ADK 2.0), Flowise, Langflow, n8n, Inkeep visual builder |
| L8 | Knowledge / retrieval substrate | connectors, permissions-aware indexes, search | **Onyx**, **Typesense**, LlamaIndex/LlamaCloud, Haystack, AI Search (Cloudflare) |
| L9 | Durable execution | crash recovery, timers, HITL waits, idempotent steps | Temporal, Restate, Inngest (AgentKit), DBOS, Vercel Workflow (`"use workflow"`), Cloudflare Durable Objects + fibers, LangGraph checkpointers, Trigger.dev, Hatchet |
| L10 | Sandboxing / execution environments | process/fs/network isolation, snapshots, remote VMs | Codex sandbox (Rust; Seatbelt / Landlock+seccomp / Windows MXC), Anthropic `sandbox-runtime` (TS; seatbelt/bwrap/Windows), Kilo CLI `/sandbox`, Docker Sandboxes (`sbx`, microVM; proprietary CLI), E2B, Daytona, Modal, Vercel Sandbox, Cloudflare Sandbox/Dynamic Workers, microsandbox, Blaxel, Runloop, Tensorlake |
| L11 | Observability / tracing | spans, cost/latency, session replay, annotation | Langfuse (ClickHouse-owned since 2026-01; OTel-native), Arize Phoenix, Opik, LangSmith (closed), Braintrust (closed), Laminar, Helicone, Logfire (closed), OpenLLMetry; **OTel GenAI semconv** (`invoke_agent`, `execute_tool`; status Development) |
| L12 | Evals, benchmarks, optimization | datasets, scorers, red-team, benchmark harnesses, prompt/program optimization, RL rollouts | Harbor + Terminal-Bench, SWE-bench, inspect_ai, promptfoo (OpenAI-owned since 2026-03; stays OSS), Mastra scorers, Braintrust autoevals, **DSPy** + GEPA (3.3 adds `Flex`: program-structure search), Prime Intellect `verifiers` + Environments Hub, Meta/HF OpenEnv (TRL integration; Harbor is interchangeable there), mini-swe-agent as control arm |
| L13 | Protocols / file conventions | interop seams | MCP (`2026-07-28`: stateless core, extensions, Tasks extension), ACP v2 (+ ACP Registry, 2026-01), A2A, AG-UI 1.0, A2UI, Open Agent Spec, AGENTS.md, SKILL.md / agentskills.io, OTel GenAI (own repo; Development), Codex app-server JSON-RPC. MCP, goose, AGENTS.md, A2A and agentgateway are all under the **Agentic AI Foundation** (Linux Foundation) |
| L14 | Specialized tool substrates | browser/computer use, long-term memory services, code-mode execution | Stagehand (TS, MIT), browser-use (Py), Browserbase; Letta (memory-first agents, git-backed MemFS), Mem0/Zep (screen); Cloudflare codemode / Dynamic Workers. **Integrate behind tool/memory contracts.** |

### 2.1 The projects you named, plus key additions

Notation: *Lang* = primary implementation language. *Overlap* = which Heniochos pillars it competes with: **H** harness, **O** orchestration, **D** durability, **S** sandbox, **T** tracing, **E** eval/experiments, **M** meta-harness hosting.

| Project | Lang · licence | Layers | Overlap | Notable 2026 state / what to study |
|---|---|---|---|---|
| Claude Code | TS · proprietary | L4 (+L3 via Agent SDK) | H S T | Broadest surface set (terminal, IDE, desktop, web, cloud Routines, CI, Slack); hooks incl. Stop-veto; skills; Agent SDK wraps the binary; *Managed Agents* hosted harness. Source not open, but a March 2026 snapshot was audited in arXiv 2609.00006. |
| Codex | Rust (+TS SDK) · Apache-2.0 | L4, L3 | H S | **Best sandbox** (Seatbelt / Landlock + seccomp / native Windows; network off by default). App-server JSON-RPC is the reference "engine behind every surface" design. Persisted goals. |
| opencode | TS · MIT | L4 | H | Most-starred coding agent. Client/server (HTTP+SSE), 75+ providers via models.dev, LSP feedback, fuzzy edit cascade, git snapshots. OpenCode 2.0 has a Workerd SDK (runs in Cloudflare DOs). |
| Qwen Code | TS · Apache-2.0 | L4 | H | Gemini-CLI lineage. ACP mode; `qwen serve` HTTP/SSE daemon over ACP; fork-subagents sharing prompt cache; channels. |
| DeepSeek Harness (`dsh`) | TS · MIT | L3, L4, L5 | H M | Launched 2026-08. "Everything is a plugin" on the Cordis runtime (models, tools, loop, sessions, sandboxes, storage, UI). Web UI first; can drive Claude Code/Codex as subagents; E2B overlay. Developer preview. **Closest architectural cousin to a modular TS harness.** |
| goose | Rust · Apache-2.0 (AAIF) | L4, L5 | H M | MCP and ACP in both roles. Recipes with retry gates, scheduler, `goose review`. Protocol-broker archetype. |
| Zed Agent | Rust · mixed copyleft (unverified) | L4, L5 | H M | Native agent plus *External Agents* via ACP and the **ACP Registry**: the editor as a harness host. |
| OpenHands (SDK + Canvas) | Python · MIT | L3, L4, L5 | H S D M | Event-sourced state; engine-in-container; REST/WS agent-server; Canvas hosts rival harnesses (mid-2026). Strongest isolation + control-plane reference. |
| Pydantic AI Harness | Python · MIT | L3 | H D | 30+ composable *capabilities* (Coder, Researcher are compositions); workspaces (Local/Modal/E2B/Sprites); durable via DBOS/Temporal integrations. Merged into the pydantic-ai repo. **Best "capability" decomposition to study.** |
| pi (pi-mono) | TS · MIT | L2–L4 | H | Now `earendil-works/pi`, `@earendil-works/*`. Cleanest injectable loop, tree sessions, packages (extensions/skills/prompts/themes). Embedded by OpenClaw; Cloudflare `PiHarness`. Authored refusal to own MCP, permissions and subagents. |
| cline | TS · Apache-2.0 | L3, L4 | H | Engine-as-npm-packages; headless CLI; hub daemon; ACP agent; cron specs. SDK auto-approves unlisted tools by default (risk). |
| mini-swe-agent | Python · MIT | L4, L12 | E | The null-hypothesis control arm; official SWE-bench output format. |
| Hermes Agent (Nous) | Python · MIT | L4 | H | Fastest-growing harness. Closed learning loop (agent-authored skills, memory nudges, FTS session search). Messaging gateway; 7 terminal backends; cron. |
| OpenClaw | TS | L4, L5 | H M | Multi-channel personal-agent gateway (WS control plane, device nodes), built on the pi SDK; harness registry with plugin harnesses (e.g. `codex`). |
| Omnigent | Python · Apache-2.0 | L5 | M S T | **Direct overlap with the meta-harness pillar.** Runner wraps any harness in a sandboxed session with a uniform API; server provides stateful policies (budgets, permissions) and live sharing; ~12 sandbox providers. Alpha. |
| Helix | licence "Other" (commercial; language unverified) | L5, L10 | M S | Fleets of agents, each in a GPU-accelerated streaming Linux desktop with Zed + ACP. Spec-task Kanban → PR review. Self-host/air-gap. |
| LangChain / LangGraph / Deep Agents | Python + JS · MIT (LangSmith closed) | L2, L3, L6, L9 | H O D T E | LangGraph 1.0 GA (durable, time-travel, HITL). Deep Agents adds harness profiles per model (open-weight models), async subagents, `DeltaChannel` checkpoints. **Most complete ecosystem overall; the end-to-end plane is SaaS.** |
| LlamaIndex | Python (+TS) · MIT | L6, L8 | O | Event-driven Workflows; AgentWorkflow handoffs; strategic pivot to long-horizon *document agents* (agent "inbox", triggers). |
| Haystack | Python · Apache-2.0 | L6, L8 | O | Explicit pipeline graphs; agentic pipelines; retrieval-first. |
| Botpress | TS · MIT (platform hosted) | L7 | O | ADK 2.0 (2026-06): TS framework, multi-agent, evals, observability, Cloud Mode. |
| Dify | Python/TS · Dify OSL (Apache + conditions) | L7, L8 | O | Visual agentic workflows + RAG + app hosting. |
| Onyx | Python/TS · mixed | L8 | — | Permission-aware enterprise context layer with its own agentic-RAG harness. **Integrate as a tool/context source, don't compete.** |
| Typesense | C++ · GPL-3.0 (unverified this pass) | L8 | — | Search engine; candidate retrieval backend. Not a competitor. |
| Inkeep Agents | TS · "Other" | L6, L7 | O | Visual builder ↔ TS SDK with two-way sync; MCP tools with credential management. |
| CrewAI | Python · MIT | L6 | O | Role-based Crews + event-driven Flows. |
| Microsoft Agent Framework | .NET + Python · MIT | L2, L3, L6 | H O T | 1.0 GA 2026-04 (AutoGen + Semantic Kernel successor). Harness Agent (compaction, todos, modes, file memory, approvals). Graph workflows; A2A/MCP. **No TypeScript.** |
| DSPy | Python · MIT | L2, L12 | E | Signatures/modules + optimizers. GEPA reflective evolution; 3.3 `Flex` searches program structure. **The reference for "optimize the harness as a program."** |
| **Additions: TS-native competitors** | | | | |
| Mastra | TS · Apache-2.0 core + source-available `ee/` (Mastra Enterprise License v2, 2026-09) | L2, L3, L6, L9, L11, L12 | H O D T E | Agents, workflows (suspend/resume), memory (incl. observational), scorers/datasets/experiments, tracing (OTel bridge), Studio, deploy platform. **Closest TS "one-stop shop"; the main positioning reference.** |
| Vercel AI SDK 6 + Workflow SDK | TS · Apache-2.0 | L1, L2, L9 | H D | `Agent` interface; `WorkflowAgent` makes each tool call a durable step with approvals that survive suspension. **Probable L1 dependency.** |
| OpenAI Agents SDK (JS) | TS · MIT | L2, L3, L10 | H S T | Sandbox agents with a portable `Manifest`; 7+ sandbox providers; explicit harness-vs-compute split; built-in tracing. |
| Claude Agent SDK | TS/Py · proprietary binary | L3 | H | Claude Code as a library; hooks (PreToolUse, Stop, SubagentStart/Stop, PreCompact …). A hosted-participant target. |
| Cloudflare Agents SDK + Think | TS · MIT | L3, L9, L10 | H D S | Actor-per-agent (Durable Objects + SQLite), fibers, sub-agents with typed RPC, tree sessions, codemode, execution ladder. **Clearest runtime/harness separation.** |
| Google ADK 2.0 | TS/Py/Go/Java · Apache-2.0 | L2, L6 | H O | TS 2.0 GA 2026-08-21: moved from a hierarchical agent executor to a **graph workflow runtime**; Skills registry; parity push with Python. |
| AWS Strands ("Strands Harness SDK") | TS/Py · Apache-2.0 | L2, L3 | H | TS SDK (Node 22+); deploys to Bedrock AgentCore Runtime; model-agnostic with Bedrock default. |
| VoltAgent | TS · OSS | L2, L6, L11 | H O T | Agents, workflows, supervisors, resumable streaming, VoltOps console (local-first traces, LibSQL persistence). A smaller Mastra-class rival. |
| Kilo CLI | TS · MIT | L4 | H S | opencode fork, 500+ models, **OS-sandboxed auto mode** (`/sandbox`: workspace-only writes, read-only `.git`, optional network deny). |
| Letta Code | TS · OSS | L4 | H | Memory-first, long-lived agents; git-backed MemFS; self-rewriting memory, skills and "mods"; sleeptime/dreaming; messaging channels. Learning-loop reference alongside Hermes. |
| Stagehand | TS · MIT | L14 | — | Browser-agent SDK (act/observe/extract; CUA mode across vendors). Candidate browser-tool dependency. |
| Open Agent Spec (Oracle) | spec + Py SDK · Apache-2.0 (unverified) | L13 | O | Portable declarative agents/flows with framework adapters (LangGraph, AutoGen, CrewAI). Input to the harness-definition format. |
| AG-UI 1.0 / CopilotKit | TS/Py/.NET · MIT (unverified) | L13 | — | Agent↔UI event protocol (subagents, HITL interrupts, token usage), adopted by Mastra, LangChain and Claude Managed Agents. Candidate UI wire. |
| verifiers / OpenEnv | Py · MIT / BSD-style (unverified) | L12 | E | RL-environment + eval contracts; Harbor interchangeable at the TRL level. Interop target for rollouts. |
| **Additions: infrastructure** | | | | |
| Temporal · Restate · Inngest · DBOS · Hatchet · Trigger.dev | mixed licences (MIT / BSL / SSPL) | L9 | D | Licence matters for embedding: Temporal and DBOS are MIT; Restate is BSL 1.1; Inngest is SSPL → Apache after 3 years. |
| Anthropic `sandbox-runtime` (srt) | TS · Apache-2.0 | L10 | S | OS-level fs + network policy without containers (seatbelt / bwrap + proxy / Windows WFP). **Strong candidate local-sandbox foundation.** |
| Docker Sandboxes · E2B · Daytona · Modal · Vercel Sandbox · microsandbox | mixed (Docker `sbx` CLI is proprietary) | L10 | S | Remote/microVM backends behind a provider interface. Docker Sandboxes runs Claude Code, Codex, OpenCode etc. in microVMs, local or cloud, with deny-by-default network presets. |
| Langfuse · Phoenix · Opik | MIT / ELv2 / Apache | L11, L12 | T E | OTel-native trace stores to *export to*, or to learn from (Langfuse's observation-centric ClickHouse model). |
| Harbor + Terminal-Bench · inspect_ai · promptfoo | Python / TS (promptfoo) | L12 | E | Harbor already evaluates *harnesses* (Claude Code, Codex, OpenHands) across thousands of sandboxes and generates RL rollouts. **Integrate, don't rebuild.** |
| Prime Agent · HKUDS OpenHarness · DGM · CaMeL · Fides · AIOS | mixed | research | H E S | Frontier mechanisms (recursive/continual harness, self-modification, capability security, IFC). Carried over from the doc-2 atlas. |

---

## 3. What the evidence says (convergences, gaps, lessons)

### 3.1 Convergences, independently reached and therefore load-bearing

- **Engine/UI split behind a protocol seam** in every large system: Codex app-server, opencode HTTP+SSE, OpenHands REST/WS, Qwen `serve`, cline hub, OpenClaw gateway, and DeepSeek Harness, which is Web UI first.
- **Shared file and protocol conventions:** AGENTS.md, SKILL.md (progressive disclosure), `mcpServers` JSON, MCP, ACP. These are the portability layer; harness-specific formats are not.
- **Common loop core:** native tool-calling, exact-match-first editing, LLM-summarizing compaction, per-step persistence, real (context-isolated) subagents, background/async subagents, prompt-cache-aware prompt layout (stable → context → volatile tiers).
- **Runtime ≠ harness.** Cloudflare (runtime = identity, state, scheduling, fibers; harness = per-turn behaviour) and OpenAI (harness = control plane; sandbox = compute plane) draw the same line. It should be a first-class seam in Heniochos.
- **Per-model harness profiles** (Deep Agents v0.6; opencode/OpenHands model registries). Model-conditioned behaviour is unavoidable, and the honest designs *declare* it.
- **Harnesses as participants.** Omnigent, Helix, Canvas, Zed, DeepSeek Harness and Cloudflare adapters all host foreign harnesses. The eleven-system study names *harness hosting* as ACP's new third role (six of eleven systems ship ACP).
- **From the July 2026 eleven-system source study** (arXiv 2609.00006; abstract-level read, so the full text is a wave-1 row):
  - no production harness imports a general-purpose agent framework;
  - none retrieves code with vector embeddings;
  - Agent Skills lead MCP in adoption (9/11 vs 8/11);
  - between the April and July snapshots, convergence turned into imitation, and behavioural policy migrated from prompt prose into configuration;
  - the coding harness turned from "tool" into "platform" in H1 2026.
  The paper offers 18 design recommendations and a 90-line minimum-viable-harness scaffold. Both are inputs to the kernel design.

### 3.2 Gaps no project closes (from the 2026-08 source study, doc 2, and this pass)

1. **Default-on, OS-enforced isolation for *local* runs.** Only Codex ships it by default (`workspace-write`, network off). Claude Code (srt) and Kilo (`/sandbox`) offer opt-in OS sandboxes, and Docker Sandboxes wraps whole agents in microVMs (proprietary CLI). Elsewhere, "permissions" are prompt-level or in-process rules, and an approved shell command is unconstrained.
2. **Mechanical verification.** Systems check "exit 0" or take the model's word, not "requirement demonstrated." Verification is not yet a runtime primitive.
3. **Blocking, not advisory, prompt-injection defense.** Capability/IFC designs (CaMeL, Fides) exist in research. No product ships them.
4. **Compaction that provably preserves task-critical state.**
5. **Cross-harness comparability.** Published numbers use different models, budgets and retries. Harbor is closing this for benchmarks, but nobody joins it to production traces.
6. **Statistically sound self-improvement.** Matched budgets, replicates, holdouts, and multiple-comparison control for harness evolution. Hermes, Deep Agents and DSPy optimize, but none ships governed promotion.
7. **One record of a run.** Durable-execution history, trace spans, eval rows and experiment cells are four stores with four schemas everywhere, including Mastra and LangChain.
   *Counter-evidence to weigh (H1):*
   - purpose-built trace stores optimize for immutable wide events (Langfuse's 2026 observation-centric ClickHouse table);
   - durable journals optimize for ordered, fenced appends and replay;
   - checkpoint volume is a real cost (LangGraph's `DeltaChannel` claims up to 100× less checkpoint storage).
   A single *logical* record may still need several *physical* projections.

### 3.3 Generic lessons from prior production-harness work (stated generically)

- Put the stochastic component in the **innermost, most bounded loop**. Scheduling, admission, gating and acceptance should be deterministic code with typed exits.
- **Declared-but-inert knobs** silently pollute any search space. Every knob needs an effect test.
- Off-context artefacts need **explicit, durable, resume-safe handles**, not implicit indices.
- **Typed validation at the agent–computer interface** (validate, then repair, then strict) prevents a large class of write-path incidents.
- **Delivery semantics are where long-running agents break:** lease fencing, timer heartbeats, idempotency keys, checkpoint-before-side-effect, cancellation re-sampled per wave.
- **Eval correctness:** "not scorable" is missing data, not a failure. A single-sample KEEP/REVERT decision is noise. Use concurrent incumbent arms, K replicates, stratified permutation tests, holdout gates, and a four-outcome verdict.
- **Prompt and guide inflation** is real and measurable. Use token budgets, progressive disclosure, and sensors instead of rules.

### 3.4 Lessons from HarnessHarness / MetaHarness (our own prior program)

- **What carried over well:** the thesis (comparability under a portable representation), the two participant classes (white-box native / black-box hosted), the seven-plane anatomy, typed refusal over silent degradation, durable-before-visible, one schema source with drift as a build failure, build-memory discipline.
- **What to change:**
  - Hermetic std-only Rust plus a 2.5 MB spec produced a lot of rigor and no live evidence (ceiling: *fixture-verified* after three rounds).
  - The C0–C4 tier ladder was right, but C0 was too large.
  - Heniochos should (a) adopt mature dependencies for commodity layers, (b) put a real model call, a real sandbox and a real trace in the first build round, and (c) keep the spec decomposable into a **small, live-verified core** plus extension rounds.
- **Open question:** port HarnessHarness concepts (HIR, `hh-embed` boundary, ledger, Π monitor, lab tier), or treat it as research input only? See Q-7.

---

## 4. Overlap matrix (who competes with which pillar)

● = native and strong · ◐ = partial / via integration · ○ = absent

| Pillar → | Harness kernel | Coding-agent product | Multi-agent orchestration | Durable execution | Sandbox (enforced) | Tracing / audit | Evals + experiments | Harness optimization | Host foreign harnesses | TS |
|---|---|---|---|---|---|---|---|---|---|---|
| Claude Code + Agent SDK | ● | ● | ◐ | ◐ (cloud Routines) | ◐ (srt) | ◐ | ○ | ○ | ○ | ● |
| Codex | ● | ● | ◐ | ◐ (persisted goals) | ● | ◐ | ○ | ○ | ○ | ◐ |
| opencode | ● | ● | ◐ | ◐ | ○ | ◐ | ○ | ○ | ○ | ● |
| pi | ● | ● | ○ | ○ | ○ | ◐ | ◐ | ○ | ○ | ● |
| DeepSeek Harness | ● | ● | ◐ (teams, exp.) | ◐ | ◐ (E2B overlay) | ◐ | ○ | ○ | ◐ | ● |
| OpenHands SDK + Canvas | ● | ● | ◐ | ● (event-sourced) | ● (container) | ● | ◐ | ○ | ● | ○ |
| goose | ● | ● | ◐ | ◐ | ◐ | ◐ | ◐ | ○ | ● (ACP client) | ○ |
| Hermes Agent | ● | ● | ◐ | ◐ | ◐ | ◐ | ○ | ◐ (skill loop) | ○ | ○ |
| Mastra | ◐ | ○ | ● | ● (workflows) | ◐ (workspaces) | ● | ● | ○ | ○ | ● |
| LangChain stack | ● | ◐ (Deep Agents CLI) | ● | ● | ◐ (backends) | ● (SaaS) | ● (SaaS) | ◐ | ○ | ◐ (js ports) |
| Pydantic AI + Harness | ● | ◐ | ◐ | ● (via DBOS/Temporal) | ◐ (providers) | ● (Logfire, closed) | ◐ (pydantic-evals) | ○ | ○ | ○ |
| Microsoft Agent Framework | ● | ○ | ● | ◐ | ○ | ● | ◐ | ○ | ◐ (A2A) | ○ |
| OpenAI Agents SDK | ● | ○ | ● (handoffs) | ◐ | ● (providers) | ● | ◐ | ○ | ○ | ● |
| Cloudflare Agents + Think | ● | ○ | ● (sub-agents) | ● | ● (isolates/sandbox) | ◐ | ○ | ○ | ● (Pi, OpenCode) | ● |
| Google ADK 2.0 | ● | ○ | ● (graph workflows) | ◐ | ○ | ◐ | ◐ (unverified) | ○ | ◐ (A2A) | ● |
| Omnigent | ○ | ○ | ● | ◐ | ● (providers) | ◐ | ○ | ○ | ● | ○ |
| Helix | ○ | ○ | ● (fleet) | ◐ | ● (desktops) | ◐ | ○ | ○ | ● | ○ |
| DSPy / Harbor / promptfoo | ○ | ○ | ○ | ○ | ◐ (Harbor) | ○ | ● | ● (DSPy) | ● (Harbor runs harnesses) | ◐ (promptfoo) |
| **Heniochos (target)** | ● | ● (reference agent) | ● | ● | ● (default-on) | ● | ● | ● (governed) | ● | ● |

The bottom row is the claim to defend. No existing row has more than about five ●, and the ones that come close are either not TS or put the measurement plane in closed SaaS.

---

## 5. What we want to build, and why (clarification)

### 5.1 Three candidate framings

| Framing | One-liner | Closest incumbents | Pros | Cons |
|---|---|---|---|---|
| **A. Platform** | "Mastra/LangChain-class TS platform, plus a first-class coding harness and enforced sandboxing" | Mastra, LangChain stack, Cloudflare Agents | Broad audience; clear product; adoption path via SDK | Crowded; competing with funded vendors on breadth alone |
| **B. Lab** | "HarnessHarness reborn in TS: assemble, run, compare and evolve harnesses as experimental objects" | DSPy, Harbor, Omnigent (partly) | Most novel; ties to the research frontier | Narrow audience; risk of another fixture-verified instrument |
| **C. Meta-harness** | "One control plane over every harness: sandboxes, policy, sessions, fleets" | Omnigent, Helix, OpenHands Canvas | Rides incumbents' momentum | Omnigent (Databricks) and Helix are already here; black-box only |

**Recommendation: A as the body, B as the differentiator, C as a participant class**, delivered as a **library of parts** (Q-20). Every bullet below is an independently adoptable package with a standalone contract. The kernel and the reference agent are compositions, not prerequisites. In practice:

- a native **harness kernel** whose components (context/compaction, tools, control strategy, memory, verification, policy) are typed, swappable plugins (cf. Pydantic AI capabilities, Cordis plugins, pi extensions);
- running on a **runtime substrate** that provides durable identity/state/scheduling/recovery and sandboxed compute (the Cloudflare/OpenAI seam);
- with every effect recorded on **one append-only run ledger**. That ledger is simultaneously the durable-execution journal, the trace (exportable as OTel GenAI spans), the audit log, the replay/fork source and the eval/experiment substrate;
- driving an **experiment and evaluation plane** that treats model × harness configuration × environment × budget × seed as factors, with sound statistics and governed promotion of harness changes;
- able to host **external harnesses** (Claude Code via Agent SDK/ACP, Codex via app-server, opencode/pi/qwen/goose via ACP) as black-box participants that share the same sandboxes, policies, ledger and evals;
- shipping a **reference coding agent** (CLI/TUI + ACP agent + web UI) built *on* the platform, as dogfood and adoption wedge.

### 5.2 Why this is worth building

1. **Closing the loop requires one data model.** "Production trace → dataset → experiment → promoted harness change → production" is the loop every vendor markets. Today it is stitched across 4+ products, with lossy joins between them. One ledger makes it native and auditable.
2. **Safety must be enforced, not prompted.** Default-on OS sandboxing, capability-scoped credentials and egress policy have to be on by default, including for hosted third-party harnesses, where only an external boundary can apply.
3. **Harness engineering is now the main lever, but hard to measure.** Harness profiles, compaction strategies and subagent policies are all tuned by vibes. A built-in experiment plane with matched budgets turns that into engineering.
4. **TypeScript lacks an open, complete option.** Mastra is the nearest. LangChain and Pydantic are Python-first with closed planes. MAF has no TS at all.
5. **The standards make hosting feasible now.** ACP Registry, Codex app-server, Claude Agent SDK, MCP, AGENTS.md and SKILL.md under AAIF together make "host anything" an adapter problem, not a reverse-engineering problem.

### 5.3 Proposed non-goals (for the first canonical spec)

- Not training or fine-tuning models (exporting RL rollouts à la Harbor is in scope).
- Not a low-code visual builder in the first spec (Inkeep-style two-way sync is a later candidate).
- Not an enterprise search/RAG index. Integrate Onyx, Typesense or LlamaIndex as tools/context providers.
- Not a hosted SaaS business in the first spec. Self-hostable, local-first; cloud deployment templates later.
- Not a new editor. Reach editors via ACP (Zed, JetBrains, VS Code adapters).
- Not a reimplementation of Temporal/ClickHouse/microVMs. Own the *contracts* and the ledger; adapt engines behind them where they beat ours.

### 5.4 Preliminary own / adapt / integrate stance (hypothesis for the meta-plan to test)

| Layer | Stance | Notes |
|---|---|---|
| Model access (L1) | **Adapt** | Likely the AI SDK provider layer or pi-ai behind our own normalized event types. Own the cost/usage accounting. |
| Harness kernel, context, tools, control, verification, policy | **Own** | The core IP: typed plugin contracts, harness profiles, assumption-debt metadata. |
| Run ledger / event store | **Own** | Single source of truth. Storage-pluggable (SQLite local → Postgres → ClickHouse/object store for scale). |
| Durable execution | **Own the semantics, adapt engines** | Leases, idempotency, checkpoint-before-effect, timers and HITL waits on the ledger. Optional Temporal/DBOS/Restate/Cloudflare adapters. |
| Sandbox | **Own the policy/capability model, adapt backends** | Local: srt-style seatbelt/bwrap/landlock (TS or a tiny native helper). Remote: Docker Sandboxes / E2B / Daytona / Modal / Vercel / Cloudflare via a manifest abstraction (cf. OpenAI `Manifest`). |
| Tracing UI / store | **Own a local viewer, export OTel** | First-party trace/time-travel viewer over the ledger. OTel GenAI export to Langfuse/Phoenix/etc. for teams that already run one. |
| Evals / experiments | **Own the plane, integrate benchmarks** | Factorial experiments, scorecards, stats, promotion gates. Harbor/Terminal-Bench/SWE-bench/inspect tasks importable. Python interop via subprocess/RPC. |
| Optimization | **Own the governed pipeline, integrate optimizers** | GEPA/DSPy-style reflective optimizers as plug-in proposers inside matched-budget gates. |
| Multi-agent orchestration | **Own** | Process-like subagents (spawn/isolate/merge, async, budgets) plus explicit workflow graphs on the same ledger. |
| Protocol edges | **Implement standards** | MCP client and server, ACP agent and client, A2A, AG-UI, AGENTS.md, SKILL.md. |
| Surfaces | **Own** | CLI/TUI, ACP agent, local web app (runs, traces, experiments), TS SDK, HTTP/JSON-RPC server. |

### 5.5 Differentiation hypotheses (each needs evidence in the next pass)

- **H1 One ledger.** A single event-sourced run ledger can serve durability, tracing, audit, replay/fork and evals without crippling any of them. Main risk: write-path latency and volume versus a purpose-built trace store.
- **H2 Enforced safety by default.** Default-on local OS sandboxing plus capability-scoped credentials is achievable in a TS-first stack with acceptable UX (approval fatigue drops when the boundary is real).
- **H3 Harness as experimental factor.** Typed component contracts make ablations and A/B experiments cheap enough to run routinely, and matched-budget statistics change decisions compared with vibes.
- **H4 Participants.** Hosted black-box harnesses can share sandboxes, policy, ledger and evals with natives at useful fidelity through ACP/app-server/Agent SDK adapters.
- **H5 Profiles + assumption debt.** Per-model profiles that carry hypothesis, evidence, expiry and removal tests keep model-specific tuning honest as models change.
- **H6 Verification as runtime.** Executable task contracts and validators distinguish "requirement demonstrated" from "exit 0" in a way users will adopt.
- **H7 Library of parts.** The ledger, sandbox, model adapter, tracing, durable effects and eval/experiment plane can each be adopted by a hand-rolled harness without the Heniochos kernel, while composing seamlessly when used together.
- **H8 Integration as moat.** A coherent closed loop (run → trace → dataset → experiment → promotion) on one data model is defensible against funded incumbents who each own one or two layers.

### 5.6 Principal risks

- **Scope.** The brief lists a dozen product categories. Mitigation: a hard, small, live-verified core with a staged ladder, and an explicit build/adopt line.
- **Incumbent velocity.** Anthropic, OpenAI, LangChain, Mastra and Cloudflare ship monthly. Mitigation: compete on integration and the closed loop, not on loop features; track them with a standing "landscape delta" row.
- **The lowest-common-denominator trap.** A too-generic IR or ABI hides model-specific wins (doc 2's warning). Mitigation: semantic contracts with model-conditioned compilation; hosted harnesses stay black-box.
- **Standards churn** (ACP versions, MCP revisions, OTel GenAI still "Development"). Mitigation: version-negotiating adapters; conformance tests.
- **TS for systems work.** Sandboxing, a high-volume ledger and process supervision may need native helpers. Mitigation: settle the language posture early (Q-3).
- **Maintainer bandwidth.** This is a one-person-plus-agents project competing with funded teams. Mitigation: pick one wedge persona for v1 (Q-1/Q-4).
- **Framework aversion.** Production harness builders hand-roll their loops (the eleven-system study). Mitigation: library of parts (Q-20); every part has a standalone contract, docs and a conformance test; the kernel is optional.

---

## 6. Operator decisions (recorded 2026-10-20)

Verbatim answers, timestamps and interpretations live in [planning/DECISIONS.md](planning/DECISIONS.md). The research ledger's §Q indexes their status.

**Fixed operator directions (⚑).** The research works within these and does not relitigate them:

| ID | Decision |
|---|---|
| ⚑ Q-16 | **Founding brief:** commit a *paraphrased* brief ([brief.md](brief.md)); no verbatim operator text in the repo. |
| ⚑ Q-17 | **Research spikes allowed:** throwaway spikes with real model or sandbox calls, total paid spend capped at about **$150**, logged in the resource register. Spend above the cap, or any new account or paid plan, needs operator approval. |
| ⚑ Q-18 | **Parallel-wave dispatch:** one coordinator; parallel fresh-context workers per wave with disjoint writes; only the coordinator writes the ledger, registers and requirement IDs; independent spot-checks before dependent waves. |
| ⚑ Q-19 | **Full-vision, tiered spec:** a hard Core plus extension tiers and a staged build ladder. Build round 1 is a small **live-verified** core (real model + real sandbox + real ledger + one eval). Readiness blocks canonical status without that plan. |
| ⚑ Q-20 | **SDK shape: a library of parts.** Each subsystem is adoptable standalone; the kernel and reference agent are optional compositions. |

**Working hypotheses (Q-1 to Q-15).** The operator accepted the recommended defaults *as hypotheses*: research may overturn them with evidence, and final confirmation happens at ratification.

| ID | Hypothesis (recommended default) |
|---|---|
| Q-1 | Primary persona: teams building agent products on an SDK; harness researchers/evaluators as the differentiating audience; a reference coding agent as dogfood. |
| Q-2 | Framing: platform body + lab differentiator + hosted-participant class (§5.1). |
| Q-3 | Language: TS-first; native helpers allowed by ADR; Python only at interop edges. |
| Q-4 | Both SDK and product; the product is built strictly on public SDK APIs. |
| Q-5 | Local-first + self-host server in spec 1; cloud templates later; SaaS out of scope. |
| Q-6 | Curated mature dependencies; licence allowlist; 7-day release-age floor. |
| Q-7 | HarnessHarness is research input, with selective concept port (ledger, boundary-schema discipline, participant classes); no code port. |
| Q-8 | Own durable-execution semantics on the ledger; engine adapters as extensions. |
| Q-9 | Own ledger + local viewer; OTel GenAI export as a first-class sink. |
| Q-10 | Host 1–2 foreign harnesses in v1 (e.g. Claude Agent SDK, Codex app-server); others later. |
| Q-11 | Apache-2.0. |
| Q-12 | Reference agent covers coding + research in spec 1; channels/personal-agent later. |
| Q-13 | Visual builder later; keep agent definitions declarative. |
| Q-14 | Single-user + team-local auth in spec 1; identity designed for later enterprise. |
| Q-15 | Keep the name *Heniochos*; trademark/npm/GitHub check during research. |

---

## 7. Next pass

Superseded by the research and design meta-plan, [1_meta_plan.md](1_meta_plan.md), and its ledger, [research-ledger.md](research-ledger.md).

---

## 8. Sources

**Internal corpus (local, not committed):** HarnessHarness docs 1–3, `spec/`, `docs/build/OPERATIONAL_READINESS.md`, `README.md`/`AGENTS.md`; coding-agent-harness-study `research/02-comparison-matrix.md`, `research/12-final-synthesis.md` (snapshot 2026-08-04).

**Web (retrieved 2026-10-20):**

- Source-code study of eleven harnesses — https://arxiv.org/html/2609.00006
- DeepSeek Harness — https://github.com/deepseek-ai/deepseek-harness · https://www.deepseek.com/en/harness/
- Pydantic AI Harness — https://github.com/pydantic/pydantic-ai-harness · https://pydantic.dev/docs/ai/harness
- Mastra — https://mastra.ai/ai-agent-framework · https://mastra.ai/docs/evals/overview · https://mastra.ai/docs/mastra-platform/overview
- Omnigent — https://github.com/omnigent-ai/omnigent · https://www.databricks.com/blog/introducing-omnigent-meta-harness-combine-control-and-share-your-agents
- Hermes Agent — https://hermes-agent.nousresearch.com/docs/developer-guide/architecture
- OpenClaw — https://docs.openclaw.ai/pi · https://docs.openclaw.ai/architecture
- Zed / ACP — https://zed.dev/docs/ai/external-agents · https://zed.dev/blog/acp-registry
- LangChain Deep Agents — https://github.com/langchain-ai/deepagents · https://www.langchain.com/blog/deep-agents-0-6 · https://docs.langchain.com/oss/python/releases/changelog
- Microsoft Agent Framework — https://learn.microsoft.com/en-us/agent-framework/concepts/harness · https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-version-1-0/
- Vercel AI SDK / Workflow — https://vercel.com/blog/ai-sdk-6 · https://ai-sdk.dev/docs/agents/workflow-agent
- OpenAI Agents SDK sandboxes — https://developers.openai.com/api/docs/guides/agents/sandboxes · https://openai.com/index/the-next-evolution-of-the-agents-sdk/
- Claude Agent SDK — https://code.claude.com/docs/en/agent-sdk/overview · https://code.claude.com/docs/en/agent-sdk/agent-loop
- Codex app-server — https://openai.com/index/unlocking-the-codex-harness/ · https://learn.chatgpt.com/docs/app-server
- Qwen Code — https://qwenlm.github.io/qwen-code-docs/en/developers/architecture/
- Pi — https://pi.dev/news/2026/5/7/pi-has-a-new-home · https://pi.dev/docs/latest/packages
- Cloudflare Agents / Think — https://blog.cloudflare.com/project-think/ · https://developers.cloudflare.com/agents/harnesses/
- AAIF — https://aaif.io/projects · https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation
- Langfuse / ClickHouse — https://clickhouse.com/blog/clickhouse-acquires-langfuse-open-source-llm-observability · https://langfuse.com/blog/2026-03-10-simplify-langfuse-for-scale
- OTel GenAI agent spans — https://clickhouse.com/resources/engineering/what-is-ai-agent-observability
- Harbor / Terminal-Bench — https://github.com/harbor-framework/harbor · https://www.docker.com/blog/harbor-docker-sandboxes-run-safe-reproducible-agent-evals/
- promptfoo → OpenAI — https://openai.com/index/openai-to-acquire-promptfoo/
- Anthropic sandbox-runtime — https://github.com/anthropics/sandbox-runtime
- Durable execution comparisons — https://cadenya.com/other-content/durable-execution-for-ai-agents · https://startupik.com/durable-execution-engine-ai-agents/
- DSPy 3.3 / GEPA — https://github.com/stanfordnlp/dspy/releases/tag/3.3.0
- Helix — https://github.com/helixml/helix · https://helix.ml/docs/concept-sandboxes
- Inkeep — https://github.com/inkeep/agents · Onyx — https://github.com/onyx-dot-app/onyx · Botpress ADK — https://botpress.com/docs/adk/releases/06-15-26/
- Eleven-system source study (abstract) — https://arxiv.org/abs/2609.00006
- MCP `2026-07-28` — https://modelcontextprotocol.io/specification/2026-07-28/changelog · https://blog.modelcontextprotocol.io/posts/2026-07-28/ · Tasks extension SEP-2663
- ACP v2 — https://agentclientprotocol.com/protocol/v2/overview · https://agentclientprotocol.com/protocol/v2/migration · https://agentclientprotocol.com/rfds/session-fork
- AG-UI 1.0 — https://www.copilotkit.ai/blog/ag-ui-1.0 · A2UI — https://a2ui.org/ecosystem/a2ui-in-the-world/
- OTel GenAI conventions (moved) — https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-spans.md
- Agent Skills spec — https://github.com/agentskills/agentskills · Open Agent Spec — https://github.com/oracle/agent-spec
- Google ADK 2.0 — https://adk.dev/2.0/ · https://github.com/google/adk-js/releases · AWS Strands TS — https://strandsagents.com/docs/user-guide/sdk/quickstart/typescript/
- VoltAgent — https://voltagent.dev/docs/overview/ · Letta Code — https://github.com/letta-ai/letta-code · Kilo CLI — https://kilo.ai/cli · https://kilo.ai/docs/code-with-ai/platforms/cli
- Gemini CLI subagents / A2A remote agents / Antigravity notice — https://geminicli.com/docs/core/subagents/ · https://geminicli.com/docs/core/remote-agents/
- Codex sandbox & approvals — https://learn.chatgpt.com/docs/sandboxing · https://learn.chatgpt.com/docs/agent-approvals-security · https://learn.chatgpt.com/docs/windows/windows-sandbox
- Mastra licence — https://mastra.ai/docs/license · Docker Sandboxes — https://www.docker.com/products/docker-sandboxes/ · https://github.com/docker/sbx-releases
- Stagehand — https://github.com/browserbase/stagehand · verifiers — https://github.com/PrimeIntellect-ai/verifiers · OpenEnv/TRL — https://huggingface.co/docs/trl/main/en/openenv
- Bun → Anthropic — https://bun.com/blog/bun-joins-anthropic · LLM gateways — https://builderai.tools/blog/llm-gateway-comparison-litellm-portkey-bifrost
- Harness lists used for discovery (third-party, indicative) — https://vibeshipped.io/harnesses · https://whatruns.dev/harnesses/ · https://ghdaru.github.io/harness_engineering/en/comparative.html

## Addenda

### Addendum 2026-10-20 — Mastra corrections from P1 (Q-29)

Operator ruling Q-29 (2026-10-20). Source: [P1 note](research/P1_mastra_voltagent.md) F7 and F19 (both PASS in the coordinator's independent spot-check, FND-P1-010) and F18 (VERIFIED in the note; the first-option permission default), at `mastra-ai/mastra@bb9afad45846`. Tracked as FND-P1-002.

- **§1 finding 4, Mastra bullet.** Corrected to: *agents + workflows + memory + evals + observability + Studio. Mastra now ships a coding-agent product (Mastra Code) and hosts third-party harnesses as sub-agents through ACP, Claude Agent SDK, Cursor and OpenAI Agents adapters (the ACP client picks the first permission option by default). Its local sandbox ships seatbelt and bubblewrap backends that are opt-in, with isolation `none` by default. Still no harness-as-experimental-factor.*
- **§4 overlap matrix, Mastra row.** Three cells change; the others stand.

  | Cell | Was | Now |
  |---|---|---|
  | Coding-agent product | ○ | ◐ (Mastra Code) |
  | Sandbox (enforced) | ◐ (workspaces) | ◐ (opt-in seatbelt/bwrap; default none) |
  | Host foreign harnesses | ○ | ◐ (ACP, Claude Agent SDK, Cursor, OpenAI Agents as sub-agents) |

- **Consequence for positioning.** Heniochos's differentiation against Mastra on T2 and T4 rests on default-on enforcement and governed hosting (same sandbox, policy and ledger for hosted participants), not on Mastra lacking those capabilities. P12 carries this into the G1 readout.

### Addendum 2026-10-20 — pi and OpenClaw corrections from P3 (Q-31)

Operator ruling Q-31 (2026-10-20). Source: [P3 note](research/P3_pi_openclaw.md) F9, F10 and F17 (all spot-checked: F9 and F10 PASS; F17 PARTIAL on a namespace detail, headline confirmed; FND-P3-015), at `earendil-works/pi@22dc6c26f3c5` and `openclaw/openclaw@0f46faecf63c`. Tracked as FND-P3-001 to FND-P3-003.

- **§2 row pi.** "Embedded by OpenClaw" is superseded: OpenClaw internalized (forked) pi's runtime in release 2026.5.22 and keeps only `pi-tui` as a pi dependency. "Authored refusal to own MCP" is superseded for MCP only: pi now ships its own MCP client (`pi-mcp`, latest revision `2025-11-25`). The refusal to own permissions stands.
- **§2 row OpenClaw.** "built on the pi SDK" is superseded: OpenClaw runs a private fork of the pi runtime (since 2026.5.22), with its own harness registry.
- **§4 overlap matrix, pi row.** Durable execution changes from ○ to ◐ (the experimental `pi-durable` package). The other cells stand.

### Addendum 2026-10-20 — Kilo CLI and opencode corrections from P4 (Q-31)

Operator ruling Q-31 (2026-10-20). Source: [P4 note](research/P4_opencode_kilo_qwen_gemini.md) F9, F14 and F16 (F14 and F16 PASS in the spot-check, FND-P4-012; F9 VERIFIED in the note, not spot-checked), at `Kilo-Org/kilocode@5cc65d1212b0` and `anomalyco/opencode@d898c048ae85`. Tracked as FND-P4-002 and FND-P4-003.

- **§2 row Kilo CLI.** "OS-sandboxed auto mode (workspace-only writes, read-only `.git`, optional network deny)" is superseded: the sandbox is off by default and is a separate switch from auto mode. When on, it confines writes and network but not reads, also allows writes to Kilo's own data roots, and has no Windows backend. Auto mode cannot approve a sandbox escape.
- **§2 row opencode.** At the V2 pin (a ground-up rewrite; GitHub's "latest release" is still the V1 line), LSP feedback after edits is a TODO and the edit cascade has 3 stages, not the fuzzy multi-replacer cascade of the V1 line.

### Addendum 2026-10-21 — OpenHands Canvas, Helix licence and Deep Agents corrections from P5 and P8 (Q-36)

Operator ruling Q-36 (2026-10-21). Sources: [P8 note](research/P8_meta_harnesses.md) F27 and F13 (VERIFIED in the note, not spot-checked) with F21 (PASS in the coordinator's independent spot-check; FND-P8-018 corrects only a baseline line range), at `OpenHands/OpenHands@975441627b2c`, `OpenHands/software-agent-sdk@0996c33916c2` and `helixml/helix@3757f381499f`; [P5 note](research/P5_batteries_harness_libraries.md) F14 (spot-checked; its PARTIAL concerns an omitted middleware, FND-P5-010, not the todo default) at `langchain-ai/deepagentsjs@3f2460333e24` (release 1.15.1 plus one dependency-only commit). The empty default base prompt is VERIFIED in the P5 note and was not spot-checked. Tracked as FND-P8-015, FND-P8-007 and FND-P5-006.

- **§1 finding 4, OpenHands bullet, and §2.1 row OpenHands (SDK + Canvas).** "Hosting rival harnesses" and "Canvas hosts rival harnesses (mid-2026)" are superseded: the OpenHands SDK's `ACPAgent`, behind the Agent Server, runs rival harnesses (Claude Code, Codex, Gemini CLI and others) as whole engines. Agent Canvas is the console that configures it; it runs no agent and provides no sandbox. Wherever the survey names Agent Canvas as a host or meta-harness (§1 finding 5, the §2 L5 row, §3.1 "Harnesses as participants", §5.1 framing C), read "the OpenHands Agent Server and SDK, configured from Canvas".
- **§2.1 row Helix, licence cell.** "licence 'Other' (commercial; language unverified)" is superseded: everything outside `for-mac/` is under the Helix Subscription Service Agreement, which reserves all rights and forbids modification or derivative works, distribution, and use to build a competing product or service; `for-mac/` is proprietary. Helix is source-available, not open source. Under Q-34 it is a positioning reference (compete, possibly host), never an integration dependency.
- **§2 layer table, L3 row, for Deep Agents.** The layer's "planning/todos" battery is not a Deep Agents default: in Deep Agents JS the todo-list (planning) middleware has been opt-in since 1.12.0 (except through the Codex profile), and the default base prompt is empty. The §2.1 LangChain / LangGraph / Deep Agents row stands.

### Addendum 2026-10-21 — orchestration-platform and checkpoint corrections from P10 and R1 (Q-37)

Operator ruling Q-37 (2026-10-21). Sources: [P10 note](research/P10_orchestration_platform_screen.md) F19, F20, F26, F29, F30 and §3.1, §4.6, §7.1, at `run-llama/llama_index@619d74664e84`, `inkeep/agents@54b65a0acee9`, `botpress/adk@4b914e8eae1c` and `microsoft/agent-framework@08851e69d722`, plus fetched docs and forge metadata (SRC-P10-020 to SRC-P10-032); [R1 note](research/R1_ledger_prior_art.md) F9 (SRC-R1-005). The coordinator's independent spot-checks passed F20, F26, F29, F30, the §3.1, §4.6 and §7.1 statements (FND-P10-012) and R1 F9 (FND-R1-014). F19 and the Botpress no-source detail are VERIFIED in the note and were not spot-checked. Tracked as FND-P10-007 and FND-R1-002.

- **§2.1 row LlamaIndex.** "Agent 'inbox', triggers" is superseded: these are directions in a February 2026 essay ("farther away"), not shipped features. The company's focus has moved to document parsing (LlamaParse), and the open-source Workflows engine is a separate package (F19 not spot-checked; F20 passed). An agent inbox is not a shipped open-source primitive anywhere in the P10 screen (LangChain's Agent Inbox repository is archived).
- **§2.1 row Inkeep Agents, licence cell.** "Other" is superseded: Elastic License 2.0 plus supplemental terms that forbid using the software as an "Agent Builder" for third parties. Inkeep is not open source; treat it as a positioning reference.
- **§2.1 row Botpress, licence cell.** "TS · MIT (platform hosted)" is superseded: the ADK repository carries README and examples but no source and no licence at the pin (not spot-checked); only the integrations and devtools repository is MIT. ADK 2.0 is tied to Botpress Cloud.
- **§2 layer table, L6 row ("AutoGen/AG2").** AutoGen's README says it is archived and no longer maintained, pointing to MAF (the forge flag still reads not archived). AG2 is a separate project with a new hub-based architecture.
- **§2 layer table, L7 row.** Flowise is archived (forge flag and README).
- **§2.1 row Microsoft Agent Framework.** "No TypeScript" stands; Go is now a sibling language in a separate repository, alongside .NET and Python.
- **§4 overlap matrix.** Agno is missing: its AgentOS runs Claude and Codex harnesses as services beside native agents, with documented fidelity limits (vendor docs only). P12's verified overlap matrix carries it.
- **§3.2, gap-7 counter-evidence bullet.** "LangGraph's `DeltaChannel` claims up to 100× less checkpoint storage" is superseded: LangChain's own post reports 5.3 GB to 129 MB at 200 turns, a 41× reduction. The ratio grows with run length, and that 41× figure is the one published.

### Addendum 2026-10-21 — qualifications from P11's full read of the eleven-system study (Q-39)

Operator ruling Q-39 (2026-10-21). Source: [P11 note](research/P11_eleven_system_study.md) F2, F5, F7 and F10, from the full text of arXiv 2609.00006v1 (fetched 2026-10-21T18:24:07Z). The coordinator's independent spot-check passed F2 and F7 and F5's counts (F5's only PARTIAL concerns a merged registry list, FND-P11-023). F10 is VERIFIED in the note and was not spot-checked. Tracked as FND-P11-005, FND-P11-007 and FND-P11-010. These qualify wording; none changes direction.

- **§3.1, study bullet "Agent Skills lead MCP in adoption (9/11 vs 8/11)".** The counts are the paper's, but the lead is a one-system margin resting on Pi. The robust finding is convergence: SKILL.md bundles, the `.agents/skills/` path and deferred loading.
- **§3.1, study bullet "behavioural policy migrated from prompt prose into configuration".** Real in direction, thin in evidence: two vendors, and the paper's flagship configuration flag is already retired in its own July snapshot. What is well supported is that prompt-level rules thin out as configuration grows.
- **§3.1 (Harnesses as participants), "six of eleven systems ship ACP".** The paper counts Gemini CLI inconsistently, so read the figure as approximate. ACP's hosting role itself is confirmed in at least three independent hosts.
- **§3.2, gap 3 ("No product ships them").** Narrowed: pattern-based blocking of injected context exists at paper level (Hermes); capability- or IFC-based blocking (CaMeL- or Fides-style) is still unshipped.

### Addendum 2026-10-21 — positioning corrections from P12 (Q-45)

Operator ruling Q-45 (2026-10-21). Source: [P12 note](research/P12_positioning_and_g1_readout.md) F2, F8, F12, F13 and F19, which cite wave-1 notes, read with the coordinator's spot-check erratum FND-P12-020. Items (b)–(e) passed the spot-check; item (a) uses the corrected wording. Tracked as FND-P12-019. Operator ruling Q-21 (G1, same day) adopts the conjunction framing this addendum supports.

- **(a) §1 finding 5, §3.1 "Harnesses as participants" and §5.2 item 5.** The list of hosts is incomplete: besides Omnigent, Helix, OpenHands (through its SDK), Zed, DeepSeek Harness, Cloudflare and goose, Qwen Code, Letta Code, MAF, the Vercel AI SDK and Mastra also host third-party harnesses (P12 F2). Almost none routes the hosted harness's permissions through its own authority. Hosting differentiates only when it is governed: same sandbox, policy and ledger, with declared fidelity.
- **(b) §3.2 gap 1 ("Only Codex ships it by default").** Default-on OS isolation is not Codex-only: Zed's terminal tool is sandboxed by default at its probe pin (unreleased at pin; P12 F8). Gap 1 still holds for harnesses as a whole.
- **(c) §4 overlap matrix.** Superseded by P12 §5's verified matrix, which cites wave-1 notes for every cell. Read Omnigent's "host foreign harnesses" cell there as ◐ (FND-P12-020).
- **(d) §4, closing sentence ("either not TS or put the measurement plane in closed SaaS").** Fails for Mastra, which is TypeScript with an open measurement plane (P12 F12). The bottom-row claim stands only as the conjunction of the four legs.
- **(e) §5.2 item 4 ("TypeScript lacks an open, complete option").** True only for the conjunction: TypeScript now has open options for single legs (P12 F13).

## Addendum 2026-10-26 — Bun licence scope

Recorded 2026-10-26T18:53:22Z by the coordinator from accepted prior-program evidence: `docs/research/L1_ts_runtime_toolchain.md` F21 and `docs/design/L3_dependency_policy.md` F8/§3/§5. The §1 finding 6 phrase “Bun stays MIT-licensed” describes Bun’s own code, not the complete distributed runtime. The inspected release also contains separately licensed components, including LGPL JavaScriptCore/WebKit and tinycc; a distributed Bun-compiled artifact needs an exact bundled inventory and a scoped obligations review. The deployment design selects optional Node SEA and declines a Bun-compiled first-party artifact; that decision does not waive third-party runtime notices for Node or settle legal interpretation for any later Bun distribution. L4 retains distribution compliance and L7 retains target inventory verification. This records the landscape correction requested by FND-L1-021 without changing the original survey.

## Addendum 2026-11-10 — OpenCode 2.0 and a §3.3 wording restatement (Q-62)

Operator ruling Q-62 (2026-11-10; recorded 2026-11-10T22:44:56Z). Tracked as FND-A4-002 and FND-A1-010 (with FND-O2-122). The original text above is kept.

- **§2 row opencode (FND-A4-002).** "OpenCode 2.0 has a Workerd SDK" understates the 2.0 change. According to the vendor's 2.0 announcement and release pages, fetched 2026-10-20 ([A4 note](research/A4_prior_program_lessons.md) F9), 2.0:
  - replaces the server API outright;
  - breaks 1.0 plugins;
  - ships the CLI's own code as an embeddable `@opencode/sdk`;
  - promotes TUI plugins to stable;
  - opts every MCP server into code mode by default.

  The 1.x line continues separately. This is vendor-page evidence only: the 2.x behaviour has not been re-read in code.
- **§3.3, three lessons (FND-A1-010, FND-O2-122).** The bounded-loop, delivery and evaluation lessons are restated here in neutral wording, consistent with the spec's REQ-SCOPE-308 and §5.2:
  - Keep model calls inside the narrowest bounded loop. Scheduling, admission, gating and acceptance stay deterministic code with typed exits.
  - Long-running agents fail mostly at delivery. Fence leases, heartbeat on a timer, key each effect for idempotency, checkpoint before each side effect, and re-check cancellation at every wave.
  - Evaluation records "not scorable" as missing data, not as failure. No promotion or rollback rests on a single sample. Use concurrent incumbent and candidate cells on the same items, a declared replicate count, a paired or stratified test, holdout checks, and a verdict set that includes an inconclusive outcome (REQ-EVAL-227).

  The superseded wording remains in this file's text and history. Its lines (172, 176 and 177) join the A1 line-41 item for the publication-time purge decision (Q-60, Q-62).

## Addendum 2026-11-11 — new homes of two archived source repositories (Q-73)

Operator ruling Q-73 (2026-11-11; recorded 2026-11-11T13:20:34Z). Tracked as FND-A2-002. The original text above is kept.

- **§8 Sources, "Pydantic AI Harness".** The standalone repository `pydantic/pydantic-ai-harness` is archived (A2 PIN-012, status `moved`). The harness now lives inside `pydantic/pydantic-ai`, as the `pydantic-ai-harness` package in `src/pydantic_ai_harness/`. P5 read it there, at `pydantic/pydantic-ai@1935d2890277` ([P5 note](research/P5_batteries_harness_libraries.md) lines 8 and 31).
- **AWS Strands TS (§2 row and §8 Sources).** The TypeScript SDK repository `strands-agents/sdk-typescript` is archived (A2 PIN-039). Its code moved to `strands-agents/harness-sdk` (A2 PIN-040), which P10 screened ([P10 note](research/P10_orchestration_platform_screen.md) line 11).
- **LlamaIndex TS.** Already corrected by the Q-37 addendum: `run-llama/LlamaIndexTS` is archived and deprecated (A2 PIN-035).
