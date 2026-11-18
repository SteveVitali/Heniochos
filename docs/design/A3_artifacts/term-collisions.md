# A3 artifact: term-collision evidence

Revised 2026-10-20T20:41:04Z by the A3 recovery worker (dispatch agent b10eeb4c) for [A3_ontology_seed.md](../A3_ontology_seed.md), findings F7, F15 and F16. This file replaces a draft left by the abandoned dispatch d175e195. Every row was re-read in this session, and the stamp is this session's read time. A stamp is the first `date -u` taken after the fetch completed. The rulings live in note §7.

| Term | Source (as read) | Meaning in that source | Retrieved |
|---|---|---|---|
| **turn** | Claude Agent SDK, "How the agent loop works" | "A turn is one round trip inside the loop: Claude produces output that includes tool calls, the SDK executes those tools, and the results feed back". `max_turns`/`maxTurns` "counts tool-use turns only" | 2026-10-20T20:32:39Z |
| turn | OpenAI Agents SDK, Sandbox Agents guide | "A turn is still a model step, not a single shell command or sandbox action" | 2026-10-20T20:32:24Z |
| turn | Codex app-server, "Core primitives" | "A single user request and the agent work that follows. Turns contain items". `turn/steer` appends input "to the currently in-flight turn without creating a new turn" | 2026-10-20T20:32:48Z |
| turn (prompt lifecycle) | ACP v2 overview | `session/prompt` → `session/update` notifications → "An idle `state_update` with a stop reason when foreground work ends, even if background activity continues" | 2026-10-20T20:32:39Z |
| turn | Cloudflare Agents, Harnesses page | the harness answers "what does this agent do on each turn?"; hooks fire "before and after turns, steps, tool calls, and recovery events" (turn and step are distinct units there) | 2026-10-20T20:32:16Z |
| turn / harness step | HarnessHarness spec §2.5.2 (prior-program, local) | a turn is principal input until idle; a harness step is one model-proposal cycle | 2026-10-20T20:39:12Z |
| **session** | ACP v2 overview | `session/new`: "Create a new conversation session"; `session/resume`: "Resume an existing session, optionally replaying history" | 2026-10-20T20:32:39Z |
| session | Cloudflare Agents, Harnesses page | a runtime facility: "Store conversation context and memory across turns" | 2026-10-20T20:32:16Z |
| session | OpenAI Sandbox Agents guide | (a) a sandbox session is "The live execution environment"; (b) the SDK-managed conversational `Session` where "sessions preserve message history". The guide warns: "The sandbox session ID identifies the live workspace; it's not the memory conversation ID" | 2026-10-20T20:32:24Z |
| session | Claude Agent SDK | "Every agent session follows the same cycle"; `ResultMessage` carries "token usage, cost, and session ID" | 2026-10-20T20:32:39Z |
| session / thread / conversation | OTel GenAI spans (`gen-ai-spans.md`, Status: Development; last commit touching the file `0b9555d1c866`, 2026-10-17) | `gen_ai.conversation.id`: "The unique identifier for a conversation (session, thread), used to store and correlate messages within this conversation" | 2026-10-20T20:33:13Z |
| thread | Codex app-server | "A conversation between a user and the Codex agent. Threads contain turns." `thread/fork` branches "history into a new thread id" | 2026-10-20T20:32:48Z |
| **capability** | Pydantic AI Harness | "a self-contained unit of agent behavior you add to `capabilities=[...]` on any agent"; complete agents such as Coder and Researcher "are themselves capabilities combined" | 2026-10-20T20:32:55Z |
| capability | OpenAI Sandbox Agents guide | "Capabilities attach sandbox-native behavior to a `SandboxAgent`" (`Shell`, `Filesystem`, `Skills`, `Memory`, `Compaction`) | 2026-10-20T20:32:24Z |
| capability | ACP v2 overview | `initialize`: "Negotiate versions and exchange capabilities"; "Advertise custom capabilities during initialization" | 2026-10-20T20:32:39Z |
| capability | doc 2 §5.6 (prior-program, local) | security sense: every tool and subagent "should receive explicit capabilities, not ambient authority" | 2026-10-20T20:31:33Z |
| capability | HarnessHarness spec §2.0 (prior-program, local) | the bare noun was banned there; only qualified forms were allowed | 2026-10-20T20:39:12Z |
| **harness** | arXiv 2609.00006 §2.2 | "A harness is not an evaluation harness. The SWE-bench 'harness' wraps an *agent* to run it against tasks; an agent harness wraps a *model* to make it act" | 2026-10-20T20:31:46Z |
| harness | arXiv 2609.00006 §2.2 | "A harness is not an orchestrator. An orchestrator (or meta-harness …) coordinates one or more harnesses from above and implements no editing loop of its own" | 2026-10-20T20:31:46Z |
| harness | Cloudflare Agents, Harnesses page | "the loop that makes an agent behave like an agent instead of a single model call" | 2026-10-20T20:32:16Z |
| harness | OpenAI Sandbox Agents guide | "the control plane around the model: it owns the agent loop, model calls, tool routing, handoffs, approvals, tracing, recovery, and run state" | 2026-10-20T20:32:24Z |
| **agent** | arXiv 2609.00006 §2.1 | "An agent is a model plus a harness" | 2026-10-20T20:31:46Z |
| agent | ACP v2 overview | "programs that use generative AI to autonomously modify code. They typically run as subprocesses of the Client" | 2026-10-20T20:32:39Z |
| agent | Harbor core concepts | "An agent is a program that completes tasks" (`BaseAgent`) | 2026-10-20T20:33:00Z |
| agent | OpenAI Sandbox Agents guide | "`SandboxAgent` is still an `Agent`": a definition with `instructions`, `prompt`, `tools`, `handoffs`, MCP servers, model settings, structured output, guardrails and hooks | 2026-10-20T20:32:24Z |
| **workflow / step / run** | Vercel AI SDK, `WorkflowAgent` | a workflow function is marked `'use workflow'`; "each tool execution is a durable step with automatic retries"; `start()` returns a run with `run.runId`; `reset-step` events on retries remove partial parts "from the failed model-call step" | 2026-10-20T20:33:33Z |
| **environment / sandbox** | Harbor core concepts | "A sandbox is an isolated environment for running tasks", integrated by "implementing `BaseEnvironment`"; a task defines "a sandbox environment" | 2026-10-20T20:33:00Z |
| **workspace** | Pydantic AI Harness | "A workspace is where the agent's files and commands live: your machine with `LocalWorkspace`, or an isolated sandbox" | 2026-10-20T20:32:55Z |
| workspace | OpenAI Sandbox Agents guide | `Manifest` is "The fresh-session workspace contract" | 2026-10-20T20:32:24Z |
| **task / trial / job / dataset / verifier** | Harbor core concepts | task = "one or more instructions, a sandbox environment, and a verifier"; dataset = "a collection of tasks"; trial = "one agent's attempt at completing one task"; job = "a collection of trials"; verifier "evaluates the agent's work and produces the task's reward"; trajectory = "the conversation and action history" (ATIF) | 2026-10-20T20:33:00Z |
| **control plane / execution plane** | OpenAI Sandbox Agents guide | harness = "the control plane around the model"; compute = "the sandbox execution plane" | 2026-10-20T20:32:24Z |
| control plane / execution plane | doc 2 §11 (prior-program, local) | "Separate the semantic control plane from the execution plane" | 2026-10-20T20:31:33Z |
| **runtime** | Cloudflare Agents, Harnesses page | "The runtime gives the agent durable infrastructure"; "The runtime answers 'where does this agent live and how does it stay durable?'" | 2026-10-20T20:32:16Z |
| runtime | arXiv 2609.00006 §2.1 | the harness *is* "the runtime that couples an LLM to the world" (the opposite allocation to Cloudflare's) | 2026-10-20T20:31:46Z |
| **extension values** | ACP v2 overview | "`_`-prefixed values are reserved for implementation-specific extensions, while unknown non-underscore values are reserved for future ACP variants" | 2026-10-20T20:32:39Z |
