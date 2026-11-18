# A3 artifact: source-to-plane crosswalk

Revised 2026-10-20T20:39:46Z by the A3 recovery worker (dispatch agent b10eeb4c) for [A3_ontology_seed.md](../A3_ontology_seed.md), finding F6. This file replaces a draft left by the abandoned dispatch d175e195. Every row was re-checked against a source re-read in this session; the retrieval stamps are in the note's findings and register fragment. Changes from the draft: planes renamed (*Runtime* → **Run**, *Execution* → **Compute**; reasons in note §7.3), split rules now point at note findings instead of draft "rulings", and the Model plane rows were re-justified (note §3.2).

Every element of the four decompositions appears once and is assigned to the Heniochos plane(s) that own it. **Completeness check:** no row needs an eighth plane. The study's *interface layer* lands in **Surfaces**, a composition layer and deliberately not a plane.

Abbreviations: **MOD** Model · **HAR** Harness · **RUN** Run · **CMP** Compute · **AUT** Authority · **COO** Coordination · **MEA** Measurement · **FND** Foundation · **SURF** Surfaces · **X** cross-cutting event attribute. Part names in `code` are from [parts.csv](parts.csv).

## 1. Doc 2's seven planes (prior-program; HarnessHarness `docs/2_…v2.md#L204-L231` at `7dbf63c`)

| Doc 2 element | Heniochos home | Split rule |
|---|---|---|
| 1. Observation & context | HAR (`context`, `instructions`) · MOD (`profiles`) | HAR decides *what* enters the context. MOD decides *how* it is rendered for one model (wire format, cache breakpoints, tool-schema dialect). |
| 2. Action & tools | HAR (`tools`) · CMP (`sandbox`) | HAR owns tool definitions, argument validation and dispatch. CMP owns where the effect physically happens. |
| 3. Control & orchestration | HAR (`kernel` control strategy and execution envelope) · COO (`subagents`, `workflows`, `fleet`) | Control *within one run* is HAR. Anything that creates, schedules or relates *several runs* is COO. |
| 4. Verification & feedback | HAR (`verify`) · MEA (`evals`) | A validator whose verdict feeds the next step is HAR. A scorer whose verdict feeds a dataset or experiment is MEA. |
| 5. State & durability | RUN (`ledger`, `effects`) · CMP (workspace snapshots) | Run facts live in RUN. Workspace bytes live in CMP and enter the ledger as artifact references. |
| 6. Security & governance | AUT (`authority`, `trust`, `identity`, `ifc`) · CMP (`sandbox`, `egress`) | AUT decides; CMP enforces. |
| 7. Measurement & evolution | MEA (`trace`, `evals`, `experiments`, `improve`) | — |
| Cross-cutting: resource economics | X (resource usage on events) · RUN (`budget` enforces) | — |
| Cross-cutting: provenance | X (provenance on events and context items) · AUT consumes it | — |
| Cross-cutting: model conditioning | X (profile reference on events) · MOD (`profiles`) | — |

## 2. Eleven-system study: seven subsystems and two cross-cutting surfaces (paper; arXiv 2609.00006v1 §2.3, Table 1)

| Study element | Role as stated in Table 1 | Heniochos home | Split rule |
|---|---|---|---|
| Agent loop | "Alternates inference with action execution; owns stop conditions and failure recovery" | HAR (`kernel`) · RUN (`effects`) | Stop conditions and retry rules are HAR. Crash recovery and resume are RUN. |
| LLM integration | "Speaks provider protocols; assembles the prompt; manages caching, thinking, routing" | MOD (`model`, `profiles`) · HAR (`context`) | Prompt *content* is HAR; prompt *rendering* and transport are MOD. |
| Tools & actions | "Defines and executes what the agent can do" | HAR (`tools`) · CMP (`sandbox`) | As doc 2 plane 2. |
| Memory & context | "Rations the context window; persists knowledge across turns and sessions" | HAR (`context`, `instructions`) · RUN (`ledger`) | Memory policy is HAR. Where durable memory is stored is open (note open question 4). |
| Safety & permissions | "Decides what runs, what asks, what is forbidden; isolates execution" | AUT · CMP | The "decides" half is AUT; the "isolates" half is CMP. |
| Orchestration | "Spawns and coordinates sub-agents; connects to other agents" | COO · HAR (`hosting`) · SURF (`expose`) | Sub-agents are COO. Driving a foreign harness is HAR `hosting`. Being driven by others is SURF `expose`. |
| Extensibility | "config, hooks, skills, plugins, MCP" | FND (`compose`) · HAR (`tools` MCP client, `instructions` skills) · AUT (`trust`) · SURF (`distribution`) | The component model is the contract every harness part follows. |
| *Interface layer* (cross-cutting surface) | "TUI, CLI flags, IDE protocol, HTTP server, SDK" | SURF | Compositions, not a plane. |
| *Session substrate* (cross-cutting surface) | "transcripts, persistence, resume/fork" | RUN (`ledger`, `effects`) | Transcripts are ledger projections. |

## 3. Cloudflare runtime/harness split (official-docs; developers.cloudflare.com/agents/harnesses/, "Last updated Oct 12, 2026")

| Cloudflare element | Side | Heniochos home |
|---|---|---|
| `Agent` class (durable identity) | runtime | RUN (run and conversation identity) |
| state | runtime | RUN (ledger projections) |
| sessions ("Store conversation context and memory across turns") | runtime | RUN (conversation projection of the ledger) |
| routing | runtime | SURF (`server` addressing) · RUN (run addressing) |
| WebSockets | runtime | SURF |
| scheduling | runtime | RUN (`scheduler`) |
| fibers ("Recover long-running agent work after Durable Object eviction") | runtime | RUN (`effects`) |
| observability | runtime | RUN (`ledger`) · MEA (`trace`) |
| prompt construction | harness | HAR (`context`) · MOD (`profiles`) |
| model execution | harness | HAR chooses; MOD (`model`) performs the call |
| tool orchestration ("server tools, client tools, MCP tools, approval flows, and continuation after tool results") | harness | HAR (`tools`); **approval flows: AUT decides, HAR suspends, SURF presents** (note F5) |
| message persistence ("how user, assistant, and tool messages are saved and replayed") | harness | HAR decides *what* to record and how to replay it into context · RUN records it (note F2) |
| streaming and recovery ("resume after disconnects or Durable Object eviction") | harness | HAR (stream resumption) · RUN (resume after eviction) |
| extension points ("hooks before and after turns, steps, tool calls, and recovery events") | harness | FND (`compose` hook slots) · HAR |
| external harnesses (Pi, OpenCode) run in a Durable Object | harness slot | HAR (`hosting`): a hosted participant on the same Run plane (note F4) |

## 4. OpenAI harness/compute split (official-docs; developers.openai.com/api/docs/guides/agents/sandboxes)

| OpenAI element | Side | Heniochos home |
|---|---|---|
| agent loop | harness ("the control plane around the model") | HAR (`kernel`) |
| model calls | harness | HAR chooses; MOD performs |
| tool routing | harness | HAR (`tools`) |
| handoffs ("the sandbox agent becomes the active agent for the next turn") | harness | COO decides (W1) whether a handoff is a child run or a participant switch inside one run (note open question 6) |
| approvals | harness | **AUT** (note F5) |
| tracing | harness | RUN (`ledger`) · MEA (`trace`) (note F2) |
| recovery | harness | RUN (`effects`) |
| run state (`RunState`: "model items, tool state, approvals, and active agent position") | harness | RUN (run-state projection of the ledger) |
| files, commands, dependencies, mounted storage, ports | compute ("the sandbox execution plane") | CMP (`sandbox`) |
| snapshots | compute | CMP produces · RUN stores as artifacts |
| "keep auth, billing, audit logs, human review, and recovery state outside any one container" | guidance | AUT (auth, human review) · RUN (`budget` for billing data; `ledger` for audit and recovery state) |
| `SandboxAgent` ("The agent definition plus sandbox defaults") | piece | FND (`compose` agent definition) |
| `Manifest` ("The fresh-session workspace contract") | piece | CMP (workspace manifest) |
| Capabilities (`Shell`, `Filesystem`, `Skills`, `Memory`, `Compaction`) | piece | HAR **components** bound to a CMP handle. Heniochos calls these components, not capabilities (note §7.2) |
| Sandbox client ("The provider integration") | piece | CMP (sandbox backend) |
| Sandbox session ("The live execution environment") | piece | CMP (sandbox instance) |
| Sandbox run config ("inject, resume, or create the sandbox session") | piece | RUN (run spec) → CMP |
| Saved state: `RunState` / serialized session state / `snapshot` | piece | RUN projection / CMP instance state / CMP snapshot artifact |
| credentials as "runtime configuration, not prompt content" | guidance | CMP (`egress` injection) · AUT (credential decision) |

## 5. Result

| Heniochos plane | Doc 2 | Study | Cloudflare | OpenAI |
|---|---|---|---|---|
| Model | (model conditioning; part of plane 1) | LLM integration (transport and rendering) | model execution (harness side) | model calls (harness side) |
| Harness | 1, 2 (definition and dispatch), 3 (single run), 4 (in-loop) | agent loop, tools, memory & context, extensibility (hooks, skills, MCP client) | harness, minus approval decisions | harness, minus approvals, tracing storage, recovery and run state |
| Run | 5 | session substrate; agent loop's failure recovery | runtime, minus routing and WebSockets | recovery, run state, tracing storage, billing data |
| Compute | 6 (enforcement half), 2 (effect half) | safety & permissions (isolation half) | — (Cloudflare's sandbox products are not on this page) | compute |
| Authority | 6 (decision half) | safety & permissions (decision half) | approval flows | approvals, auth, human review |
| Coordination | 3 (orchestration half) | orchestration | sub-agent RPC (Project Think), scheduling (runtime) | handoffs, agents as tools |
| Measurement | 7, 4 (offline) | — (absent from the seven subsystems) | observability (consumer side) | tracing (consumer side) |
| Surfaces (not a plane) | — | interface layer | routing, WebSockets | — |
| Foundation (not a plane) | — | extensibility (component model) | extension points (hook slots) | `SandboxAgent` definition schema |
