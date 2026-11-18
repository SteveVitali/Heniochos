# P10 — Screen orchestration and app platforms

**Stream:** P · **Kind:** research
**Researched:** 2026-10-21
**Author:** P10 worker (wave 1, fresh context, `synthesize-spec mode=run`)
**Ledger rows covered:** P10
**Allocated REQ range:** REQ-POS-1200 … REQ-POS-1299
**Pins:**
- Code-audit (A2 manifest): langchain-ai/langgraph@a24fc97778fca67cfac4cd3fc63e508ee1d29f59 (PIN-031, clone `~/heniochos-audits/langchain-ai__langgraph`) · langchain-ai/langgraphjs@e0d15d6cab4a2356cffc3ad2aacbaabf63612c4c (PIN-032, clone `~/heniochos-audits/langchain-ai__langgraphjs`) · microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172 (PIN-015, clone `~/heniochos-audits/microsoft__agent-framework`; Workflows only, the Harness is P5's)
- Screen (A2 manifest): crewAIInc/crewAI@a8877f0cdfbca4fc4b95e3ce54aaa69aafca7688 (PIN-033, `~/heniochos-audits/crewAIInc__crewAI`) · run-llama/llama_index@619d74664e8404612038bc15a1a40c686037277c (PIN-034, `~/heniochos-audits/run-llama__llama_index`) · deepset-ai/haystack@68c782c5085b94192bbe4cb249d3a927c6e66e1b (PIN-036, `~/heniochos-audits/deepset-ai__haystack`) · google/adk-js@df491a96e70c33061aa7aa715ced4f884efa89bb (PIN-037, `~/heniochos-audits/google__adk-js`) · google/adk-python@81311b7abd542a5073cd1b9313c0babc61a0e0ea (PIN-038, `~/heniochos-audits/google__adk-python`) · strands-agents/harness-sdk@0a99337e2793e84708d1612c33ccacce66a938f5 (PIN-040, `~/heniochos-audits/strands-agents__harness-sdk`, `strands-ts/`) · inkeep/agents@54b65a0acee93f15d03ea8357df910cec364ca9b (PIN-041, `~/heniochos-audits/inkeep__agents`) · langgenius/dify@e7c2c6fad5ac08364b51578da676a98469edd97f (PIN-042, `~/heniochos-audits/langgenius__dify`) · botpress/adk@4b914e8eae1c1926d08013c26407aa799bbabe6d (PIN-043, `~/heniochos-audits/botpress__adk`) · botpress/botpress@4dbedde32c5947f2646a03f80421cfd786b8bcd9 (PIN-044, `~/heniochos-audits/botpress__botpress`) · onyx-dot-app/onyx@79088479c7003caf84b684c90856fd125b7c7a1d (PIN-045, `~/heniochos-audits/onyx-dot-app__onyx`) · typesense/typesense@a9d9b6905893110acd2186d94d07ea98878e55d5 (PIN-046, `~/heniochos-audits/typesense__typesense`)
- Moved (not cloned): run-llama/LlamaIndexTS@ba24377def1b056f7eae066247e9ae1230509164 (PIN-035, archived) · strands-agents/sdk-typescript@00e04880c30c5ce1f76e40c164d32ce52f7b6dca (PIN-039, archived; superseded by PIN-040)
- Docs-level, no manifest pin (HEAD at forge probe 2026-10-21T17:24:57Z; proposed `SRC-P10-nnn` rows): stanfordnlp/dspy@661b2f1a25218f3b44aa125384d11d5508316ecb · microsoft/autogen@004749e6b7102c8fd317b9b1499ce5807223c278 · ag2ai/ag2@b4c5b53c6817ef3d30eef56710fd6946dbe7d07a · huggingface/smolagents@96f33faaf028479119ec8d34507b47694cf14e34 · agno-agi/agno@7a4febfa9de7a6c1f5e420fad88e4e8db956aef4
- Standards: per `docs/research/A2_artifacts/standards-pins.csv` (MCP 2026-07-28, A2A v1.0.1, AG-UI 1.0, OTel GenAI semconv @547934afa90a); no row lists P10 as owner, so they are cited only where a protocol slice needs them.
- Forge metadata for every repo above: `gh api repos/<owner>/<repo>` and `…/releases/latest` at 2026-10-21T17:24:45Z (raw JSON under `docs/planning/work/P10/fetched/`).
**Confidence overall:** medium-high for the two code-audit dossiers (static reads at the pins, every citation re-read, shipped status against release tags not checked because cross-commit reads are forbidden on the shared partial clones); medium for screen rows (README and docs at the pin plus targeted code reads); medium-low for the docs-level rows and vendor-page findings (F26, F27, F30 are PARTIALLY VERIFIED). Nothing was built or run.

## 0. Scope and method

- **Question.** For sixteen orchestration, workflow, app-builder and retrieval platforms named in the brief (plus LangChain, Helix and Pydantic AI from OL-002), what does each own, and does Heniochos compete, integrate or ignore? Which ideas do they validate or refute (graph runtimes, visual/code two-way sync, agent inbox, retrieval substrates)? Do the proposed non-goals (low-code builder, RAG index, SaaS) survive?
- **Tiers.** Three code-audit dossiers at the A2 pins (LangGraph Python and JS in one dossier; MAF Workflows), rendered with the CONVENTIONS §8.3 slice table. Screen rows for twelve pinned platforms (README and docs at the pin plus targeted code reads where a stance depends on a mechanism). LlamaIndexTS and the old Strands TS repo are `moved` and screened from forge metadata and the README via `gh api`. DSPy, AutoGen/AG2, smolagents and Agno have no manifest pin and are screened at docs level from fetched pages and forge metadata.
- **Method.** Static reading only. Nothing was built or run, and no paid calls were made. Clones were read from the working tree at the detached pin; no `git fetch`, `pull`, `log -p` or cross-commit grep was run. Read-only search helpers were used only as maps; every locator cited was re-read directly.
- **Minutes.** Per-slice and per-platform minutes come from the heartbeats in `docs/planning/work/P10/progress.md`. Where reads interleave inside one window, minutes are apportioned to the nearest tenth. `Retrieved` windows for pinned reads are heartbeat-bounded (Q-30); web fetches and forge metadata carry single-point stamps.
- **Confidentiality.** No local-only material is cited. Generic lessons are stated without attribution.

## 1. Answers in brief

- **Stances (brief Q1; §6).** Of 21 rows, 10 are **compete** (LangGraph, LangChain, MAF, CrewAI, Google ADK 2.0, Strands TS, Inkeep, Agno, Helix, Pydantic AI), 5 **integrate** (LlamaIndex, Haystack, Onyx, Typesense, DSPy) and 6 **ignore** (LlamaIndexTS, Dify, Botpress ADK and Botpress, AutoGen, AG2, smolagents). Helix and Pydantic AI take their stances from P8 and P5. Inkeep, Dify, Onyx's `ee` tier and Helix are non-OSI; Inkeep's terms expressly bar "Agent Builder" platforms (§4.6).
- **Graph runtimes (Q2; F1, F11, F22).** LangGraph and MAF Workflows both run Pregel supersteps with a record at every step boundary. Google moved ADK 2.0 to a graph runtime in every language; the TypeScript version is still experimental and resumes by replaying session events. Every vendor also ships code-driven dynamic workflows. So Heniochos's `workflows` part should express both shapes as ledger step events and compete on the shared record, budgets and human-in-the-loop semantics, not on the graph DSL.
- **Human input (F3, F13).** LangGraph's `interrupt()` re-runs the whole node on resume. MAF instead delivers a typed response, keyed by request id, to a handler. Heniochos should take MAF's approach (REQ-POS-1202).
- **Persisted-state safety (F5, F12).** LangGraph Python deserialises checkpoints permissively by default. LangGraph JS and MAF decode only a closed set of types. Heniochos ledger decoding should be data-only (REQ-POS-1204).
- **Visual/code sync (Q2; F23, F24).** Inkeep's two-way sync works by regenerating code from a central store and merging it back at the syntax-tree level. ADK's builder is experimental and one-way. MAF, CrewAI and Haystack ship declarative documents that need no builder. **Not a spec-1 need**; make the declarative document the source of truth (REQ-POS-1206).
- **Agent inbox (Q2; F20).** At LlamaIndex it is a February 2026 essay, and LangChain's open inbox is archived. It holds up as a requirement shape (non-chat triggers, a backlog of suspended runs, a queue view), not as a product to build (REQ-POS-1213).
- **Retrieval substrates (Q2; F19, F27).** These should be integrated, not owned. Onyx's MCP server uses delegated, narrowly scoped user credentials, and LlamaIndex has repositioned around parsing.
- **Non-goals (Q3; §7.2).** The low-code builder, RAG index and SaaS non-goals all **survive**; the builder non-goal gets sharper wording. Agno now hosts Claude and Codex as services (F30), so hosting alone no longer differentiates.
- **Depth.** All 18 code-audit slices are `examined` (LangGraph Python+JS 9, MAF Workflows 9). There are 12 pinned screens, 2 moved repos, 4 docs-level screens plus 3 low-code builders, and 5 discovered projects. The note has 30 findings (27 VERIFIED, 3 PARTIALLY VERIFIED) and REQ-POS-1200 … REQ-POS-1215.

## 2. LangGraph dossier (Python and JS)

### 2.1 Dossier header

- **Repos / pins:** langchain-ai/langgraph@a24fc97778fc (commit 2026-10-20T10:09:26Z; `langgraph` 1.2.16, `langgraph-checkpoint` 4.3.0, `langgraph-prebuilt` 1.1.1 per each `pyproject.toml`) and langchain-ai/langgraphjs@e0d15d6cab4a (commit 2026-10-19T13:53:11Z; `@langchain/langgraph` 1.5.1 in `libs/langgraph-core`, `@langchain/langgraph-checkpoint` 1.2.0, `@langchain/langgraph-api` 1.5.4).
- **Release against pin:** the forge's "latest release" is a CLI or SDK package (`cli==0.4.37`, 2026-10-19; `@langchain/langgraph-sdk@1.8.11`, 2026-10-20), not the runtime. The local tag refs show `1.2.16` (Python) and `@langchain/langgraph@1.5.1` (JS) at commits before each pin. No cross-commit diff was run (shared partial clones; lazy fetches are forbidden), so every claim below describes the pin and its shipped status is not checked.
- **Licence boundary:** MIT for both repos (`LICENSE`; `libs/langgraph-core/package.json` and `libs/langgraph-api/package.json` declare MIT). The Python server package `langgraph-api` and `langgraph-runtime-inmem` are optional dependencies of the CLI and live outside this repo (langchain-ai/langgraph@a24fc97778fc:libs/cli/pyproject.toml#L24-L27); they were not read. LangSmith (tracing, deployment) is a separate closed product and was not examined.
- **Shape:** the runtime is `libs/langgraph/langgraph/pregel/` (15,654 lines of Python; local-measurement `wc -l pregel/*.py`, 2026-10-21T17:25Z) over the checkpoint interfaces in `libs/checkpoint`. The prebuilt agent (`create_react_agent`) is deprecated in favour of `langchain.agents.create_agent` in the separate LangChain repo, which is not pinned and was not read.
- **Built or run:** no. Static reading only.

### 2.2 Slice table (LangGraph; per-language differences in the verdicts)

Read windows (progress.md): Python orientation, loop, persistence and context 17:25:28Z–17:27:15Z; Python tools, permissions, extension, observability and multi-agent 17:27:15Z–17:27:56Z; JS 17:27:56Z–17:29:11Z; search pass and re-reads 17:29:11Z–17:29:38Z. Minutes are apportioned within windows. File reads: Python 24, JS 14.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | Pregel/BSP supersteps: tick prepares tasks, runs them concurrently, applies writes at the step boundary, checkpoints; exits `done`, `out_of_steps` (typed `GraphRecursionError`), `interrupt_before/after`, `draining` (`GraphDrained`); a failed task stops its siblings; the only loop budget is a superstep count (F1, F2) | `pregel/main.py#L3050-L3079`, `#L3093-L3106`; `pregel/_loop.py#L657-L680`; `pregel/_runner.py#L618-L641`; JS `pregel/index.ts#L2885-L2903` | Python recursion limit 10007 (env-overridable); JS 25; retry off unless a `RetryPolicy` is given (then 3 attempts) | `workflows` [W2], `budget` [T3] · steal typed exits and drain; avoid count-only bound | 1.2 |
| context/compaction | examined | The runtime assembles no prompt and has no compaction; message state is an append-by-id reducer with a remove-all sentinel, and trimming or summarising is a user `pre_model_hook` on the deprecated prebuilt agent (F7) | `graph/message.py#L64-L93`; `prebuilt/chat_agent_executor.py#L396-L414` | none | `context` [K2] · n/a to steal; confirms context belongs to the harness, not the workflow runtime | 0.3 |
| tools/ACI | examined | `ToolNode` maps tools by name, injects state/store/runtime arguments hidden from the schema, turns argument `ValidationError` into a model-visible `ToolInvocationError` and re-raises every other error by default; no output truncation, no edit tool, no MCP client in either core repo (F7) | `prebuilt/tool_node.py#L391-L399`, `#L751-L765`, `#L964-L979` | `handle_tool_errors` = validation errors only | `tools` [K3] · avoid re-raise-by-default as the only error policy | 0.3 |
| permissions/sandbox | examined | No authority model or sandbox: approval is an `interrupt()` plus `Command(resume=…)`; the one security-relevant default is checkpoint deserialisation, permissive in Python (any type, warning only; strict mode by env) and a closed revive set in JS (F3, F5) | `checkpoint/serde/jsonplus.py#L104-L136`; JS `checkpoint/src/serde/jsonplus.ts#L65-L84`; `types.py#L912-L925` | Python permissive msgpack; JS inert | `authority` [S3, S7], `ledger` [R1] · avoid permissive decode; steal closed revive set | 0.4 |
| persistence/events | examined | Checkpoint per superstep (`v`, monotonic uuid6 `id`, `ts`, channel values, channel versions, versions seen) plus per-task pending writes keyed by deterministic task ids; resume reapplies finished tasks' writes, time travel reruns them on a new fork branch; durability `sync`/`async`/`exit`; a conformance suite certifies savers; DeltaChannel (beta) in both languages (F4, F6) | `checkpoint/base/__init__.py#L93-L118`, `#L39-L63`, `#L301-L342`; `pregel/_runner.py#L580-L615`; `pregel/_algo.py#L989-L996`; `pregel/_loop.py#L971-L978`; `checkpoint-conformance/README.md#L60-L79` | Python checkpointer optional; `durability` default not traced | `ledger` [R1], `effects` [R3], `testkit` [L7] · steal pending-writes-per-task and saver conformance suite | 1.6 |
| extension surface | examined | Extension is code: nodes, subgraphs, reducers/channels, `RetryPolicy`, `CachePolicy`, `TimeoutPolicy`, node `error_handler`, `trace_policy`, `wrap_tool_call`, graph lifecycle callbacks; no plugin loader, packaging or trust model (F8) | `graph/state.py#L690-L703`; `callbacks.py#L87-L110`; `prebuilt/tool_node.py#L774-L777` | none | `compose` [K7] · steal per-node policies (retry, cache, timeout, error handler) as declarative node attributes | 0.2 |
| observability/eval hooks | examined | Tracing rides LangChain callbacks into LangSmith; no OpenTelemetry import in either core; no usage or cost fields in the runtime; seven stream modes (`values`, `updates`, `checkpoints`, `tasks`, `debug`, `messages`, `custom`); no eval entry point in the repos (F8) | `types.py#L131-L145`; `callbacks.py#L87-L110`; `pregel/remote.py#L132-L145` | LangSmith tracing when configured | `trace` [T1], `evals` [E1] · integrate stream-mode taxonomy as an import shape; avoid vendor-only tracing | 0.3 |
| multi-agent | examined | Subgraphs as nodes with namespaced checkpoints, `Send` map-reduce fan-out, `Command(graph=PARENT, goto=…)` handoff; the JS supervisor handoff passes the whole message list to the next agent; each nested loop computes its own superstep stop, so there is no shared budget (F9) | `types.py#L738-L751`, `#L833-L858`; JS `langgraph-supervisor/src/handoff.ts#L58-L80`; `pregel/_loop.py#L1879-L1881` | no isolation by default in handoffs | `subagents` [W1], `workflows` [W2] · avoid shared-history handoff as default; steal namespaced child checkpoints | 0.4 |
| protocols | examined | The LangGraph Server API (assistants, threads, runs, store, plus a WebSocket protocol session) is the only protocol: `RemoteGraph` is a client usable as a node; the JS repo ships an MIT in-memory server; local MCP features are ignored by the JS CLI; no A2A or AG-UI in the core repos (F10) | `pregel/remote.py#L118-L127`; JS `langgraph-api/README.md#L1-L3` (docs at pin), `langgraph-api/src/server.mts#L148-L152`, `#L215-L221` | n/a | `hosting` [H1], `expose` [H2] · integrate Server API as a hosted-participant and exposure target | 0.4 |

Citation prefixes: Python paths are under `langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/` unless they start with `checkpoint/`, `prebuilt/` or `checkpoint-conformance/` (under `libs/`); JS paths are under `langchain-ai/langgraphjs@e0d15d6cab4a:libs/`. Full citations are in the findings.

### 2.3 Findings (LangGraph)

### F1 — LangGraph is a bulk-synchronous superstep runtime with typed exits; a failed task stops its siblings and a checkpoint follows every step

**Claim:** In both languages a run is a loop of supersteps: `tick` plans the next tasks from channel versions, the runner executes them concurrently, their writes become visible only at the step boundary, and `after_tick` applies writes and saves a checkpoint; the loop exits as `done`, `out_of_steps`, `interrupt_before`/`interrupt_after` or `draining`, and the first unhandled task failure cancels the remaining tasks of that step.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/main.py#L3050-L3079 (the superstep loop, comment "Channel updates from step N are only visible in step N+1"); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L657-L680 (step limit, task planning) and langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L703-L735 (`done`, `interrupt_before`, drain check); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L798-L809 (clear writes, `_put_checkpoint({"source": "loop"})`, `interrupt_after`); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_runner.py#L278-L290 (wait FIRST_COMPLETED with the step timeout) and langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_runner.py#L618-L641 (any non-interrupt failure stops the others); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/main.py#L3093-L3106 (`GraphRecursionError`, `GraphDrained`); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/types.py#L98-L104 (durability `sync` / `async` / `exit`); JS: langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/index.ts#L2885-L2903 (same typed exits) and langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/loop.ts#L1305-L1308.
**Retrieved:** 2026-10-21T17:25:28Z–17:29:38Z
**Counter-evidence:** With durability `exit` nothing is persisted until the graph exits, and with `async` the checkpoint is written while the next step runs (types.py#L101-L103), so "a checkpoint after every step" holds as a durable guarantee only in `sync` mode. The default durability value was not traced.
**Implication for the spec:** The superstep model is a mature, public precedent for the `workflows` part: deterministic planning around stochastic nodes, typed exits, and a step-boundary record. Heniochos should not compete on graph-DSL breadth; its `workflows` part should express step boundaries as ledger events so a graph run, a native run and a hosted run share one record (H1), and it should name its durability modes the same way or map them explicitly.
**Outline delta:** CONFIRMS landscape L6 (LangGraph owns explicit graphs and checkpointing) and EXTENDS OL-002 with the mechanism.

### F2 — The only loop budget is a superstep count, and the default differs by language (10007 in Python, 25 in JS)

**Claim:** Each Pregel loop sets `stop = step + recursion_limit + 1` and exits `out_of_steps` past it; Python's default limit is 10007 (overridable by `LANGGRAPH_DEFAULT_RECURSION_LIMIT`), JS's is 25; retries exist only through a node `RetryPolicy` (3 attempts, 0.5 s initial, ×2 backoff, 128 s cap, jitter); there is no token, cost or wall-clock budget in the runtime beyond an optional per-step timeout.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/_internal/_config.py#L32-L35; langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L1879-L1881; langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/types.py#L427-L446 (RetryPolicy defaults); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/main.py#L752-L752 (graph-level `retry_policy` defaults to an empty tuple); JS: langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/loop.ts#L133-L133 and langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/loop.ts#L901-L902; langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/utils/config.ts#L45-L45 and langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/pregel/utils/config.ts#L200-L206.
**Retrieved:** 2026-10-21T17:25:28Z–17:29:11Z
**Counter-evidence:** LangChain's `create_agent` middleware (not pinned, not read) may add model-call or tool-call limits above the runtime; the claim covers the LangGraph runtime only.
**Implication for the spec:** A graph or workflow run in Heniochos needs the same multi-dimensional `budget` as a harness run (tokens, cost, wall clock, steps), checked at step boundaries; a step count alone is not a budget (consistent with P5's REQ-POS-512). A cross-language default that differs by 400× is an avoidable portability trap: Heniochos defaults live in one declared profile.
**Outline delta:** EXTENDS OL-002 (overlap detail for LangGraph); no landscape claim contradicted.

### F3 — `interrupt()` is a resumable exception that re-executes the whole node on resume, matching answers by call order

**Claim:** The first `interrupt()` in a node raises `GraphInterrupt`; on resume with `Command(resume=…)` the node runs again from its start, and each `interrupt()` call returns the stored answer at its ordinal position, so any side effect before an interrupt runs again unless it is idempotent or wrapped in a cached task.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/types.py#L912-L925 (docstring: "The graph resumes from the start of the node, **re-executing** all logic"; answers matched "based on their order in the node"); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/types.py#L1020-L1038 (interrupt counter, stored resume list, `GraphInterrupt`); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_runner.py#L580-L592 (interrupt and resume writes saved to the checkpointer); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L971-L978 (on time travel, finished tasks rerun and stored resume answers are dropped so interrupts fire again).
**Retrieved:** 2026-10-21T17:25:28Z–17:29:38Z
**Counter-evidence:** The functional API's `@task` results are saved as writes and may be reapplied on resume instead of rerun (the `_reapplies_pending_writes` path, _loop.py#L821-L824); that path was not traced, so the cost of re-execution for task-wrapped effects is UNVERIFIED.
**Implication for the spec:** Approvals and human input must suspend at an effect boundary recorded on the ledger (`effects` [R3], `authority` [S7]), not by re-running user code from an earlier point. Where Heniochos hosts or imports LangGraph graphs, an interrupted node is not a safe resume point for non-idempotent effects, and the participant-fidelity record should say so.
**Outline delta:** EXTENDS landscape §3.3 "checkpoint-before-side-effect" with a public counter-example.

### F4 — Persistence is a checkpoint per superstep plus per-task pending writes under deterministic task ids, with fork and time travel as new branches and a conformance suite for savers

**Claim:** A checkpoint holds a format version, a monotonic uuid6 id, a timestamp, channel values, channel versions and versions seen, with metadata `source` (`input`, `loop`, `update`, `fork`), `step`, `parents` and `run_id`; each finished task's writes are stored at once under a task id hashed from checkpoint id, namespace, step and node, so a resume reapplies successful tasks and reruns only failed ones; `update_state(as_node="__copy__")` forks; savers must implement `put`, `put_writes`, `get_tuple`, `list` and `delete_thread`, checked by a conformance package.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (conformance README at pin)
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L93-L118 (Checkpoint fields), langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L39-L63 (metadata), langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L301-L322 (`put`) and langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L324-L342 (`put_writes`); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_runner.py#L593-L615 (errors and successful writes saved per task, `NO_WRITES` marker); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_algo.py#L989-L996 (deterministic task id); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L1079-L1089 (time travel saves a fork checkpoint); langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/main.py#L1868-L1898 (`__copy__` fork with `source: "fork"`); langchain-ai/langgraph@a24fc97778fc:libs/checkpoint-conformance/README.md#L60-L79 (docs at pin: base and extended capabilities); JS: langchain-ai/langgraphjs@e0d15d6cab4a:libs/checkpoint/src/base.ts#L18-L46 (same fields).
**Retrieved:** 2026-10-21T17:25:28Z–17:29:38Z
**Counter-evidence:** Format versioning is loose: the Python `Checkpoint.v` docstring says "Currently `1`" while the deprecated `LATEST_VERSION` is 2 and task-id hashing switches on `v > 1` (base/__init__.py#L96-L97, #L840-L840; _algo.py#L549-L549); the JS docstring says "Currently 4" (base.ts#L22-L25). Cross-language thread portability was not tested and is UNVERIFIED.
**Implication for the spec:** Two patterns transfer directly. (1) Per-task pending writes under deterministic ids are the graph analogue of "effect settled" records: the `ledger`/`effects` design should record each node or tool completion durably as it happens, keyed so that a resume can tell finished from unfinished work. (2) A storage-adapter conformance package with required and auto-detected extended capabilities is the model for `testkit` conformance of `ledger` storage adapters. Ledger format versions must be single-sourced and documented in code and docs alike.
**Outline delta:** CONFIRMS landscape §3.2 gap 7 counter-evidence (checkpoint stores are a separate physical record) and EXTENDS OL-002.

### F5 — Checkpoint deserialisation is permissive by default in Python and closed by default in JS

**Claim:** Python's `JsonPlusSerializer` allows every msgpack type by default with a warning, documents that an attacker who can write the checkpoint database "may be able to trigger code execution", and restricts types only when `LANGGRAPH_STRICT_MSGPACK=true` or an allowlist is passed; JS revives only a closed set of constructor records and keeps anything else inert.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/serde/jsonplus.py#L104-L136; langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L742-L771 (`with_allowlist`; non-JsonPlus serializers log that strict mode "will not be enforced"); langchain-ai/langgraphjs@e0d15d6cab4a:libs/checkpoint/src/serde/jsonplus.ts#L65-L84.
**Retrieved:** 2026-10-21T17:27:15Z–17:29:11Z
**Counter-evidence:** An `EncryptedSerializer` (AES key from `LANGGRAPH_AES_KEY`) exists in Python (serde/encrypted.py, located by grep, lines not cited); encryption at rest does not change the decode default.
**Implication for the spec:** Ledger and checkpoint decoding in Heniochos is data-only by default: no type revival from stored records except a closed, versioned set. This belongs in `ledger` [R1] and the authority threat model [S3].
**Outline delta:** EXTENDS landscape §5.5 H2 (safety by default) to persisted state.

### F6 — LangGraph JS at PIN-032 ships DeltaChannel (beta), so delta checkpointing is no longer Python-only at the runtime level

**Claim:** `@langchain/langgraph` at the pin exports a `DeltaChannel` that stores a sentinel instead of the accumulated value and rebuilds state by replaying ancestor writes, with snapshots on an update count or a 5000-superstep bound, marked Beta.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-core/src/channels/delta.ts#L50-L70; Python counterpart langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/_internal/_config.py#L32-L35 (5000-superstep bound) and langchain-ai/langgraph@a24fc97778fc:libs/checkpoint/langgraph/checkpoint/base/__init__.py#L64-L87.
**Retrieved:** 2026-10-21T17:27:56Z–17:29:11Z
**Counter-evidence:** P5 F20 found DeltaChannel absent from deepagentsjs at its pin; this finding concerns LangGraph JS, not Deep Agents, and does not contradict P5. Whether deepagentsjs adopted it remains P5's OBS-P5-b for R1.
**Implication for the spec:** The landscape's DeltaChannel storage claim has a TS implementation to compare against when R1 sizes ledger projections and snapshots (REQ-POS-517 in P5).
**Outline delta:** EXTENDS landscape §3.2 gap 7 counter-evidence (checkpoint volume) with a TS data point; input to OBS-P5-b.

### F7 — LangGraph is a runtime, not a harness: the agent factory moved to LangChain, and tool handling is validation-to-message with no truncation or MCP

**Claim:** `create_react_agent` is deprecated in favour of `langchain.agents.create_agent`; LangGraph's `ToolNode` converts argument `ValidationError`s into a model-visible `ToolInvocationError` but re-raises all other tool errors by default, offers a `wrap_tool_call` interceptor, and has no output truncation, edit tool or MCP client; prompt assembly and compaction are user hooks.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/prebuilt/langgraph/prebuilt/chat_agent_executor.py#L274-L277 and langchain-ai/langgraph@a24fc97778fc:libs/prebuilt/langgraph/prebuilt/chat_agent_executor.py#L309-L317; langchain-ai/langgraph@a24fc97778fc:libs/prebuilt/langgraph/prebuilt/chat_agent_executor.py#L396-L414 (`pre_model_hook` for trimming or summarising); langchain-ai/langgraph@a24fc97778fc:libs/prebuilt/langgraph/prebuilt/tool_node.py#L391-L399, langchain-ai/langgraph@a24fc97778fc:libs/prebuilt/langgraph/prebuilt/tool_node.py#L751-L765 and langchain-ai/langgraph@a24fc97778fc:libs/prebuilt/langgraph/prebuilt/tool_node.py#L964-L979; langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/graph/message.py#L64-L93. "No truncation" and "no MCP" are negative results of `grep -i "truncat|max_len|max_chars"` over `tool_node.py` and `grep -ri mcp` over `libs/langgraph/langgraph` and `libs/prebuilt/langgraph` (local-measurement, 2026-10-21T17:29Z).
**Retrieved:** 2026-10-21T17:25:28Z–17:29:38Z
**Counter-evidence:** LangChain's `create_agent` and its middleware (summarisation, limits, HITL) were not read; P5 read Deep Agents' summarisation middleware on top of it (P5 F21). The harness half of the LangChain stack is therefore covered only through P5.
**Implication for the spec:** For positioning, "LangGraph" is two things: a workflow runtime (competes with `workflows` and the durable-execution semantics on the ledger) and, through LangChain, a harness (competes with `kernel`). Heniochos's `workflows` part should stay harness-agnostic in the same way, and its tool pipeline must go beyond validate-and-report (repair, strict, truncation to handles; P5 REQ-POS-507).
**Outline delta:** CORRECTS landscape §2.1 row "LangChain / LangGraph / Deep Agents" only in emphasis: the agent loop now sits in `langchain`, not LangGraph.

### F8 — Observability is LangSmith through LangChain callbacks, with no OpenTelemetry and no usage fields in the runtime; extension is code-level policies

**Claim:** Neither core repo imports OpenTelemetry; tracing metadata is LangSmith-specific (`langsmith:hidden` tags, `RemoteGraph(distributed_tracing=…)`); the runtime records no tokens or cost; observers get seven stream modes and graph lifecycle callbacks (`on_interrupt`, `on_resume`); nodes carry retry, cache, timeout, error-handler and `trace_policy` settings.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/types.py#L131-L145; langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/callbacks.py#L87-L110; langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/graph/state.py#L690-L703; langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/remote.py#L132-L145. Negative result: `grep -rln "opentelemetry\|otel"` over `libs/langgraph/langgraph`, `libs/checkpoint/langgraph`, `libs/prebuilt/langgraph` and JS `libs/langgraph-core/src`, `libs/langgraph-api/src`, `libs/checkpoint/src` returned nothing (local-measurement, 2026-10-21T17:29Z).
**Retrieved:** 2026-10-21T17:27:15Z–17:29:11Z
**Counter-evidence:** LangSmith itself may export or ingest OTel; that is a closed product and was not examined.
**Implication for the spec:** The open LangGraph stack leaves OTel GenAI export, usage and cost accounting, and evals to a closed SaaS plane. That is the gap Heniochos's `trace` [T1] and `evals` [E1] parts fill in the open, and the stream-mode taxonomy is a useful import shape for `interop` [L2].
**Outline delta:** CONFIRMS landscape §2.1 ("the end-to-end plane is SaaS") at code level.

### F9 — Multi-agent is subgraphs, `Send` fan-out and parent-graph handoffs; the JS supervisor hands the whole history to the next agent, and budgets are per loop

**Claim:** `Send` runs a node with its own input for map-reduce fan-out; `Command(graph=Command.PARENT, goto=…, update=…)` hands control to a sibling in the parent graph; the JS supervisor's handoff tool forwards the full message list (optionally without the handoff call); each nested Pregel loop computes its own `stop` from its own step counter, so no fan-out or depth budget is shared.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/types.py#L738-L751 (Send), langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/types.py#L833-L858 (Command); langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-supervisor/src/handoff.ts#L58-L80; langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/_loop.py#L1879-L1881.
**Retrieved:** 2026-10-21T17:27:15Z–17:29:38Z
**Counter-evidence:** Python supervisor and swarm packages live outside this repo and were not read; `max_concurrency` exists in JS (`runner.ts`, located by grep) and caps parallel tasks within a step, which is a concurrency limit, not a budget.
**Implication for the spec:** Heniochos `subagents` [W1] and `workflows` [W2] should default to context-isolated children with an explicit inheritance list and a shared budget tree (P5 REQ-POS-510, REQ-POS-515); shared-history handoff is an opt-in topology.
**Outline delta:** EXTENDS OL-002.

### F10 — The only protocol is the LangGraph Server API; the JS repo ships an MIT in-memory server and the Python server lives outside the repo

**Claim:** `RemoteGraph` is a client for "APIs that implement the LangGraph Server API specification" that can be used as a node; JS `@langchain/langgraph-api` is an "In-memory implementation of the LangGraph.js API" with assistants, runs, threads, store and a WebSocket protocol route, and its CLI ignores local MCP features; Python's server comes from the external `langgraph-api` package.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (README at pin)
**Evidence:** langchain-ai/langgraph@a24fc97778fc:libs/langgraph/langgraph/pregel/remote.py#L118-L127; langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-api/README.md#L1-L3; langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-api/src/server.mts#L148-L152 and langchain-ai/langgraphjs@e0d15d6cab4a:libs/langgraph-api/src/server.mts#L215-L221; langchain-ai/langgraph@a24fc97778fc:libs/cli/pyproject.toml#L24-L27.
**Retrieved:** 2026-10-21T17:27:56Z–17:29:38Z
**Counter-evidence:** The external Python server may implement MCP or A2A endpoints; it was not read, so absence is claimed only for the two repos.
**Implication for the spec:** LangGraph deployments are reachable as hosted participants through one HTTP API (threads and runs), which fits `hosting` [H1] and is the same shape P5 found Deep Agents using for async subagents (P5 F17). Heniochos's `server` [U4] thread/run API (P5 REQ-POS-516) should be drivable by a `RemoteGraph`-style client.
**Outline delta:** EXTENDS OL-002; no landscape claim contradicted.

### 2.4 Stance (LangGraph and LangChain)

**Compete** on the workflow runtime and durable-execution semantics (`workflows`, `ledger`, `effects`), where LangGraph JS is the strongest open TypeScript incumbent (F1, F4). **Integrate** at the edges: host LangGraph deployments through the Server API (F10) and import its stream and checkpoint shapes for comparison (F8). LangChain's `create_agent` harness is a **compete** row by reference to P5 (Deep Agents) and was not read here.

## 3. MAF Workflows dossier

### 3.1 Dossier header

- **Repo / pin:** microsoft/agent-framework@08851e69d722 (commit 2026-10-20T18:14:03Z), the same pin P5 used for the MAF Harness. Workflows live in `python/packages/core/agent_framework/_workflows/` (16,939 lines; local-measurement `wc -l _workflows/*.py`, 2026-10-21T17:33Z) inside `agent-framework-core` 1.22.0, with `agent-framework-orchestrations` 1.3.2 (pattern builders), `agent-framework-declarative` 1.3.0 (YAML workflows) and `agent-framework-devui` 1.0.0b261015 as separate packages. The .NET workflow runtime is `dotnet/src/Microsoft.Agents.AI.Workflows*` (directory listing only; not read).
- **Release against pin:** latest release `python-1.22.0` (2026-10-15T09:53:40Z; forge probe 2026-10-21T17:24:45Z). P5 §4.1 records 63 commits between that tag and the pin; no cross-commit diff was run here, so workflow claims describe the pin.
- **Languages:** the README now names Python, .NET and Go, with Go in a separate repository (microsoft/agent-framework@08851e69d722:README.md#L12-L17, docs at pin). There is still no TypeScript implementation.
- **Licence boundary:** MIT (repo `LICENSE`). Durable Task and Azure Functions integrations are in a separate repository (README.md#L171-L171) and were not read.
- **Built or run:** no. Static reading only. The Harness is P5's (P5 F27–F37) and was not re-audited; P5 findings cited below were re-read in P5 §4.

### 3.2 Slice table (MAF Workflows)

Read windows (progress.md): orientation and all slices 17:32:36Z–17:34:26Z; search pass and re-reads 17:34:26Z–17:35:29Z. File reads: 22. Paths are under `python/packages/core/agent_framework/_workflows/` unless shown.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | Pregel supersteps again: messages delivered through edge runners concurrently (ordered per edge), state committed or discarded at each boundary, convergence when no messages remain; exceeding the superstep cap raises `WorkflowConvergenceException`; cancellation cancels the iteration task (F11) | `_runner.py#L108-L126`, `#L127-L156`, `#L157-L185`; `_const.py#L4-L4` | 100 supersteps | `workflows` [W2], `budget` [T3] · steal commit/discard at boundary | 0.4 |
| context/compaction | examined | No workflow-level prompt assembly or compaction; agent executors forward `full_conversation` to the next agent so "downstream agents [do not lose] user prompts"; compaction belongs to the agent (P5 F32) (F16) | `_agent_executor.py#L219-L233`; `_conversation_history.py` (helpers only) | full conversation forwarded | `context` [K2], `subagents` [W1] · avoid full-history forwarding as the only default | 0.2 |
| tools/ACI | examined | Tools stay with agents (P5); workflows add runtime `tools=` for agent executors, function executors as nodes, and declarative `HttpRequestAction` (10 MiB body limit) and `InvokeMcpTool` actions (F15) | `_workflow.py#L801-L816`; `declarative/AGENTS.md#L17-L18` (docs at pin) | 10 MiB HTTP body | `tools` [K3] · steal size-bounded HTTP action | 0.2 |
| permissions/sandbox | examined | Authority is human-in-the-loop by typed request/response (`request_info` → `IDLE_WITH_PENDING_REQUESTS` → `run(responses=…)`); declarative MCP approvals bind headers with a workflow-local HMAC; checkpoint unpickling is restricted to a safe-type allowlist; no sandbox (F12, F13) | `_workflow_context.py#L404-L435`; `_events.py#L81-L90`; `_checkpoint.py#L505-L527`; `declarative/AGENTS.md#L39-L49` | allowlisted decode | `authority` [S7], `ledger` [R1] · steal id-keyed responses and allowlisted decode | 0.3 |
| persistence/events | examined | Definition-scoped checkpoint after each superstep (messages, committed state, pending requests, lineage id, iteration, version "1.0"); restore refuses a changed graph signature; a failed checkpoint write only logs a warning (F11, F12) | `_checkpoint.py#L35-L46`, `#L86-L103`; `_runner.py#L250-L269`, `#L278-L286`, `#L322-L327` | in-memory or file storage; checkpointing opt-in | `ledger` [R1], `effects` [R3] · steal definition hash; avoid silent checkpoint failure | 0.4 |
| extension surface | examined | Executors with typed `@handler`/`@response_handler`, edge groups (fan-out, fan-in, switch), sub-workflows, `workflow.as_agent()`, an experimental functional API (`@workflow`/`@step` with step cache and replay keys) and YAML definitions; builder validates types, duplicates and connectivity (F14, F15) | `_validation.py#L19-L27`, `#L53-L73`; `_functional.py#L3-L20`; `_workflow.py#L1572-L1590` | functional API experimental | `compose` [K7], `workflows` [W2] · steal build-time type validation | 0.3 |
| observability/eval hooks | examined | OTel spans named `workflow.build`, `workflow.run`, `executor.process`, `edge_group.process`, `message.send`; a no-op tracer unless observability is enabled; agent-level GenAI telemetry and evals are P5's (F17) | `observability.py#L294-L313`, `#L314-L324`, `#L3650-L3653`; `_workflow.py#L560-L572` | off unless enabled | `trace` [T1] · integrate span names as an import mapping | 0.2 |
| multi-agent | examined | Pattern builders (sequential, concurrent, handoff, group chat, Magentic) compile to workflows; sub-workflows run as one shared instance checkpointed by the parent, and overlapping executions can corrupt a pending request cycle (documented, warning only); each workflow keeps its own superstep cap (F16) | `orchestrations/README.md#L11-L38`, `#L39-L65`, `#L66-L93` (docs at pin); `_workflow_executor.py#L244-L250`, `#L280-L282` | no shared budget | `subagents` [W1], `workflows` [W2] · avoid shared-instance children | 0.4 |
| protocols | examined | Workflows are exposed as agents, as A2A servers (`WorkflowA2AAdapter`, `a2a-sdk>=1.0.0,<2`) and over AG-UI; MCP enters through agents and the declarative `InvokeMcpTool` action (F17) | `hosting-a2a/agent_framework_hosting_a2a/_adapters.py#L233-L248`; `hosting-a2a/pyproject.toml#L27-L27`; `ag-ui/agent_framework_ag_ui/_endpoint.py#L44-L50` | n/a | `expose` [H2], `hosting` [H1] · integrate A2A/AG-UI exposure; host via A2A | 0.3 |

### 3.3 Findings (MAF Workflows)

### F11 — MAF Workflows is a second, independent Pregel superstep runtime, capped at 100 supersteps, whose checkpoint failures do not fail the run

**Claim:** `RunnerImpl` runs "a workflow in Pregel supersteps": each iteration delivers queued messages through edge runners concurrently (in order per edge), commits shared state at the boundary or discards it on failure, writes a checkpoint, and stops when no messages remain; past `max_iterations` (default 100) with messages pending it raises `WorkflowConvergenceException`; if creating a checkpoint throws, the runner logs a warning ("this does not fail the workflow run") and parents the next checkpoint to the last good one.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_runner.py#L44-L56; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_runner.py#L108-L126 and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_runner.py#L157-L185 (boundary commit, checkpoint, convergence, exception); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_runner.py#L187-L207 (delivery-order rules); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_runner.py#L278-L286 (checkpoint failure is a warning); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_const.py#L4-L4.
**Retrieved:** 2026-10-21T17:32:36Z–17:35:29Z
**Counter-evidence:** Checkpointing is opt-in (`create_checkpoint_if_enabled` returns early without storage, _runner.py#L250-L257); a run with no storage is not claiming durability, so the warning path matters only for runs that configured storage.
**Implication for the spec:** Two of the largest frameworks converged independently on BSP supersteps with a boundary record (F1), which is strong evidence that `workflows` [W2] should define step boundaries as first-class ledger events. The avoid: a run that configured durability must not continue silently after its record failed to persist; Heniochos either fails the step or records an explicit degraded-durability event that resume and evals can see.
**Outline delta:** CONFIRMS landscape L6 (MAF Workflows owns graph workflows with checkpointing) and EXTENDS OL-002.

### F12 — Checkpoints are scoped to a workflow definition and guarded by a graph-signature hash; file checkpoints decode only an allowlist

**Claim:** A `WorkflowCheckpoint` is tied to a workflow definition (name plus graph-signature hash), not an instance, and records messages between executors, committed state (including executor and edge-buffer state), pending request events, iteration count, a lineage pointer and a format version "1.0"; restore raises if the graph signature changed; `FileCheckpointStorage` pickles state inside JSON but by default unpickles only a built-in safe set, framework types and OpenAI SDK types, and rejects checkpoint ids that resolve outside its directory.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_checkpoint.py#L35-L46; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_checkpoint.py#L67-L80 (iteration count is not unique; lineage defines order); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_checkpoint.py#L86-L103; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_runner.py#L322-L327; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_checkpoint.py#L505-L527 and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_checkpoint.py#L554-L572.
**Retrieved:** 2026-10-21T17:32:36Z–17:35:29Z
**Counter-evidence:** A graph-signature check refuses every topology change, including compatible ones; the code offers no migration path at the pin (none found in `_runner.py`), so long-lived runs cannot survive a definition edit.
**Implication for the spec:** Each Heniochos workflow run records the definition id and a content hash on the ledger, and resume across a changed definition needs an explicit, recorded migration rather than either silent acceptance or blanket refusal. Ledger decode uses a closed type set (as F5's JS side). Ordering comes from the ledger sequence, never from a step counter.
**Outline delta:** EXTENDS landscape §3.3 (delivery semantics) with definition versioning.

### F13 — Human input is a typed, id-keyed request/response message delivered to a response handler, so nothing re-executes on resume

**Claim:** An executor calls `ctx.request_info(data, response_type)`, which emits a `request_info` event with a request id; the run goes idle as `IDLE_WITH_PENDING_REQUESTS`; the caller resumes with `run(responses={request_id: value})`, optionally with `checkpoint_id` to restore first, and the response goes to the executor's `@response_handler` method; declarative MCP approvals additionally bind the evaluated headers with a workflow-local HMAC so changed headers force a fresh request.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (declarative AGENTS.md at pin)
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_workflow_context.py#L404-L435; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_events.py#L81-L90; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_workflow.py#L822-L834; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_request_info_mixin.py#L154-L165; microsoft/agent-framework@08851e69d722:python/packages/declarative/AGENTS.md#L39-L49.
**Retrieved:** 2026-10-21T17:32:36Z–17:35:29Z
**Counter-evidence:** If no matching response handler exists, `request_info` only logs a warning and responses "will not be processed" (_workflow_context.py#L421-L427), so a mis-typed request can strand a run; this is a build-time gap.
**Implication for the spec:** This is the better of the two HITL designs in this screen (contrast F3): approvals and human input are typed request/response events keyed by request id, recorded on the ledger, answered without re-running user code, and validated at definition time so every request type has a handler. It matches P5's approval-binding requirement (REQ-POS-520) at workflow level.
**Outline delta:** EXTENDS OL-002; supports A3 F5 (approval decided outside the participant, surfaced by Surfaces).

### F14 — Workflow graphs are typed message-routing graphs validated at build time

**Claim:** The builder validates edge duplication, executor duplication, type compatibility between connected executors' declared output and input types, connectivity, handler output annotations and output selections, and raises typed `WorkflowValidationError`s before any run.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_validation.py#L19-L27 and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_validation.py#L53-L73.
**Retrieved:** 2026-10-21T17:32:36Z–17:34:26Z
**Counter-evidence:** Python type checks are runtime introspection of annotations, so dynamic routing (switch-case on values) is checked for types, not for reachability of every branch; the validator's branch logic beyond the error classes was not read.
**Implication for the spec:** A declarative Heniochos workflow definition should be statically checkable (step input/output schemas, reachability, every request type has a handler) by a pure function before a run starts, which also makes definitions safe for a later visual editor to generate.
**Outline delta:** EXTENDS OL-106 (declarative definitions) with a validation precedent.

### F15 — MAF ships declarative YAML workflows (PowerFx expressions) on the same runtime in .NET and Python, and its UI is a run/debug sample, not a builder

**Claim:** `agent-framework-declarative` loads `kind: Workflow` YAML (triggers, actions such as `SetVariable`, `InvokeMcpTool`, `HttpRequestAction`, agent invocation) with `=`-prefixed PowerFx expressions into the ordinary workflow runtime, the same YAML samples are built by the .NET `DeclarativeWorkflowBuilder`, and PowerFx state marshalling has structural budgets; DevUI is documented as a sample app "not intended for production use".
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (docs and samples at pin)
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/declarative/AGENTS.md#L1-L9; microsoft/agent-framework@08851e69d722:declarative-agents/workflow-samples/README.md#L1-L10; microsoft/agent-framework@08851e69d722:python/samples/03-workflows/declarative/invoke_mcp_tool/workflow.yaml#L28-L41; microsoft/agent-framework@08851e69d722:python/packages/declarative/agent_framework_declarative/_workflows/_powerfx_limits.py#L3-L17; microsoft/agent-framework@08851e69d722:python/packages/devui/README.md#L1-L6.
**Retrieved:** 2026-10-21T17:32:36Z–17:34:26Z
**Counter-evidence:** The YAML dialect (triggers such as `OnConversationStart`, PowerFx) looks shaped for Microsoft's hosted designers; whether a Microsoft visual designer round-trips these files was not checked (no such tool is in the repo).
**Implication for the spec:** Declarative definitions do not need a visual builder: MAF runs YAML and code workflows on one runtime and keeps its UI to running and debugging. That supports OL-106 as worded. Heniochos should not adopt PowerFx (a .NET-ecosystem expression language with no TS runtime found in this screen); expressions in definitions should be a small typed subset or references to code.
**Outline delta:** CONFIRMS OL-106 and Q-13 (definitions stay declarative; builder later).

### F16 — Pattern builders compile to workflows; agents pass the full conversation forward; sub-workflows are shared instances with no budget inheritance

**Claim:** Sequential, concurrent, handoff, group-chat and Magentic builders produce ordinary workflows; `AgentExecutorResponse.full_conversation` carries prior inputs and all outputs to the next agent by design; a `WorkflowExecutor` wraps one shared sub-workflow instance whose state is checkpointed by the parent, and overlapping executions can let a later response apply to a sub-workflow that has moved on (warning only); each workflow keeps its own superstep cap.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (orchestrations README at pin)
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/orchestrations/README.md#L11-L38, microsoft/agent-framework@08851e69d722:python/packages/orchestrations/README.md#L39-L65 and microsoft/agent-framework@08851e69d722:python/packages/orchestrations/README.md#L66-L93; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_agent_executor.py#L219-L233; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_workflow_executor.py#L244-L250 and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_workflow_executor.py#L280-L282; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_runner.py#L44-L56.
**Retrieved:** 2026-10-21T17:32:36Z–17:35:29Z
**Counter-evidence:** The Harness's background agents run in their own sessions (P5 F36), so MAF does have context-isolated children at the agent level; the shared-history default is specific to workflow agent chaining.
**Implication for the spec:** Heniochos children (workflow steps that run agents, sub-workflows) are separate ledger runs with a parent link, an explicit context-inheritance list and a share of the parent's budget; shared mutable child instances are excluded by construction.
**Outline delta:** EXTENDS OL-002 and A3 split rule "control within a run vs orchestration across runs".

### F17 — Workflow telemetry uses framework-specific OTel span names, and workflows can be exposed as agents, A2A servers and AG-UI endpoints

**Claim:** Workflow runs open `workflow.run` spans (with `workflow.build`, `executor.process`, `edge_group.process` and `message.send` spans and events), through a no-op tracer unless observability is enabled; `workflow.as_agent()` wraps a workflow as an agent; `WorkflowA2AAdapter` derives an A2A card from workflow metadata on `a2a-sdk>=1.0.0,<2`; the AG-UI endpoint accepts a workflow runner.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/observability.py#L294-L313 and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/observability.py#L314-L324; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/observability.py#L3650-L3653; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_workflow.py#L560-L572; microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_workflows/_workflow.py#L1572-L1590; microsoft/agent-framework@08851e69d722:python/packages/hosting-a2a/agent_framework_hosting_a2a/_adapters.py#L233-L248; microsoft/agent-framework@08851e69d722:python/packages/hosting-a2a/pyproject.toml#L27-L27; microsoft/agent-framework@08851e69d722:python/packages/ag-ui/agent_framework_ag_ui/_endpoint.py#L44-L50.
**Retrieved:** 2026-10-21T17:32:36Z–17:35:29Z
**Counter-evidence:** The A2A pin in standards-pins.csv is v1.0.1; `a2a-sdk>=1.0.0,<2` admits it, but which A2A protocol revision the SDK negotiates was not read (H2's job).
**Implication for the spec:** "A workflow is an agent" is the same move as A3 F4's single `Participant` contract: a Heniochos workflow should be runnable wherever a participant is (subagent slot, `expose` over ACP/A2A/AG-UI). Workflow span names are not OTel GenAI semconv names; Heniochos's `trace` part maps step and edge events to semconv where defined and documents any extension namespace.
**Outline delta:** CONFIRMS A3 F4; EXTENDS landscape §2.1 MAF row (Go is now a sibling language; still no TypeScript).

### 3.4 Python and .NET differences (MAF Workflows)

Only the existence of `Microsoft.Agents.AI.Workflows`, `.Declarative`, `.Declarative.Foundry`, `.Declarative.Mcp` and `.Generators` under `dotnet/src/` was checked (directory listing, 2026-10-21T17:34Z), and the shared YAML samples are built by .NET's `DeclarativeWorkflowBuilder` (F15). .NET workflow code was not read: `partial(not read: dotnet/src/Microsoft.Agents.AI.Workflows/**; deferred to W2)`.

### 3.5 Stance (MAF)

**Compete** on workflows and governance defaults (MAF is Python/.NET/Go only, F17 header), **integrate** at the A2A, AG-UI and MCP-hosting edges (F17; P5 F37), and **host** MAF agents or workflows through A2A. This extends P5 §6's MAF Harness verdict to the workflow runtime.

## 4. Screens (pinned platforms)

### 4.0 How the screen rows are recorded

Each platform gets a dossier header (licence boundary, latest release against the pin, built or run), what it owns, the mechanism read where a stance or idea depends on it, its stance, and one slice-coverage row. "Every other applicable slice" means `partial(not read: code beyond README/docs; deferred to <owner>)`, with owners taken from A3's part map: loop → K1, context/compaction → K2, tools/ACI → K3, permissions/sandbox → S7, persistence/events → R1, extension surface → K7, observability/eval hooks → T1 and E1, multi-agent → W1 and W2, protocols → H2. A slice that does not apply to the platform is `n/a(<reason>)`. Minutes and read counts come from progress.md.

### 4.1 CrewAI

- **Pin:** crewAIInc/crewAI@a8877f0cdfbc (commit 2026-10-20T18:27:26Z); latest release `1.15.28` (2026-10-14), six days before the pin (forge probe 2026-10-21T17:24:45Z). **Licence:** MIT (`LICENSE`; README "CrewAI is released under the MIT License"); the CrewAI AMP Suite is a separate commercial control plane (crewAIInc/crewAI@a8877f0cdfbc:README.md#L67-L69, docs at pin). **Built or run:** no.
- **Owns:** a Python multi-agent framework with two modes, role-based autonomous **Crews** and event-driven **Flows** (crewAIInc/crewAI@a8877f0cdfbc:README.md#L58-L62, docs at pin), plus its own MCP client and A2A wrapper packages (`lib/crewai/src/crewai/mcp/`, `a2a/`; directory listing only).
- **Mechanism read (Flows as declarative definitions):** see F18.
- **Stance:** **compete**, for positioning only. CrewAI targets the same "multi-agent orchestration plus commercial control plane (tracing, governance)" buyer, but it is Python-only and offers no integration surface Heniochos needs beyond the standard MCP and A2A edges it already plans.

### F18 — CrewAI Flows have a versioned, serialisable declarative definition that agents are taught to author, and telemetry is on by default

**Claim:** `FlowDefinition` is "the serializable, declarative Flow contract … independent of the Python authoring layer … and of the engine that runs it", identified by schema `crewai.flow/v1`, loadable from YAML or a mapping through `yaml.safe_load` and model validation, and the class can render "a portable Markdown skill for authoring Flow declarations"; separately, CrewAI collects anonymous telemetry by default (opt-out through `OTEL_SDK_DISABLED`), with full task content only when `share_crew` is set.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (README at pin)
**Evidence:** crewAIInc/crewAI@a8877f0cdfbc:lib/crewai/src/crewai/flow/flow_definition.py#L1-L8; crewAIInc/crewAI@a8877f0cdfbc:lib/crewai/src/crewai/flow/flow_definition.py#L714-L729; crewAIInc/crewAI@a8877f0cdfbc:lib/crewai/src/crewai/flow/flow_definition.py#L845-L858; crewAIInc/crewAI@a8877f0cdfbc:lib/crewai/src/crewai/flow/flow_definition.py#L860-L870; crewAIInc/crewAI@a8877f0cdfbc:README.md#L590-L594 (docs at pin).
**Retrieved:** 2026-10-21T17:37:45Z–17:38:25Z
**Counter-evidence:** Whether the AMP control plane offers a visual editor over `crewai.flow/v1` was not checked (closed product). The engine behind `FlowDefinition` (`flow/runtime/`) was not read, so "engine-independent" is CrewAI's own docstring claim.
**Implication for the spec:** Two independent frameworks (CrewAI here, MAF in F15) now ship a versioned declarative workflow schema next to code, and CrewAI teaches coding agents to write it. That supports Heniochos keeping definitions declarative and schema-versioned (OL-106) and suggests the "builder" for spec 1 can be an Agent Skill plus a validator (F14) rather than a visual editor. The telemetry default is an avoid: Heniochos product telemetry, if any, is opt-in.
**Outline delta:** CONFIRMS OL-106; EXTENDS landscape §2.1 CrewAI row (declarative Flow schema).

**Slice coverage (CrewAI):** examined: multi-agent (README modes), extension surface (declarative Flow definition, F18), observability/eval hooks (telemetry default only). Every other applicable slice: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`. Minutes 0.7; reads 9 (17:37:45Z–17:38:25Z).

### 4.2 LlamaIndex (Python)

- **Pin:** run-llama/llama_index@619d74664e84 (commit 2026-10-14T15:29:28Z; `llama-index-core` 0.14.25); latest release `v0.14.25` (2026-09-21), so the pin is the release line plus later commits. **Licence:** MIT (`LICENSE`); LlamaParse and LlamaCloud are commercial services. **Built or run:** no.
- **Owns:** a document-and-retrieval substrate: core indices, ingestion and query engines with 78 vector-store and 150 reader integration packages (local-measurement `ls llama-index-integrations/vector_stores | wc -l` → 78, `…/readers` → 150, 2026-10-21T17:39Z), an `AgentWorkflow` multi-agent layer, and MCP tool packages (`llama-index-tools-mcp`). The Workflows engine itself is the separate `llama-index-workflows` package, which core only re-exports (run-llama/llama_index@619d74664e84:llama-index-core/pyproject.toml#L83-L83; run-llama/llama_index@619d74664e84:llama-index-core/llama_index/core/workflow/workflow.py#L1-L1); that package is not pinned and was not read.
- **Mechanism read:** F19 (strategy and substrate) and F20 (agent inbox).
- **Stance:** **integrate**. LlamaIndex is a retrieval and document-parsing substrate that Heniochos agents should reach as tools or context providers (MCP or a thin adapter), which is exactly the landscape's non-goal wording; its Workflows layer is not a competitor worth tracking separately, because the engine lives in another package and the company's stated focus has moved to parsing.

### F19 — LlamaIndex has repositioned around document parsing; the OSS framework is a retrieval toolkit whose workflow engine lives in a separate package

**Claim:** The README states that the company's "primary focus has shifted towards LlamaParse", that the OSS framework remains "available as an open toolkit", and that document agents ("LlamaAgents") are authored with open-source Agent Workflows and deployed to LlamaCloud or self-hosted; in the repo, `llama_index.core.workflow` re-exports `workflows.workflow.Workflow` from the external `llama-index-workflows>=2.14.0,<3` dependency, and `AgentWorkflow` implements handoff as a tool that checks a per-agent `can_handoff_to` allowlist.
**Status:** VERIFIED
**Evidence class:** official-docs (README at pin; fetched docs); inspected-code
**Evidence:** run-llama/llama_index@619d74664e84:README.md#L11-L17 (docs at pin); https://developers.llamaindex.ai/python/llamaagents/overview/ (fetched; "Author and run multi-step document agents with our open-source Agent Workflows, then deploy them to LlamaCloud or your own infrastructure"); run-llama/llama_index@619d74664e84:llama-index-core/pyproject.toml#L83-L83; run-llama/llama_index@619d74664e84:llama-index-core/llama_index/core/workflow/workflow.py#L1-L1; run-llama/llama_index@619d74664e84:llama-index-core/llama_index/core/agent/workflow/multi_agent_workflow.py#L73-L92.
**Retrieved:** pinned reads 2026-10-21T17:38:25Z–17:39:29Z; LlamaAgents overview 2026-10-21T17:39:01Z (clock read immediately after the fetch; saved as `docs/planning/work/P10/fetched/llamaagents_overview.md`)
**Counter-evidence:** The docs still market Agent Workflows with "durability, and observability" and a REST client for deployed workflows, so LlamaIndex remains a workflow vendor for document agents; this screen did not read the `llama-index-workflows` engine and cannot judge its durability.
**Implication for the spec:** For Heniochos, LlamaIndex is a retrieval and parsing dependency candidate behind tool or context contracts (`tools` [K3], `context` [K2]), not a workflow competitor. That confirms the RAG-index non-goal from the supplier side: the strongest retrieval vendor in the list is itself retreating to parsing and indexing as a service.
**Outline delta:** CORRECTS landscape §2.1 LlamaIndex row emphasis: the OSS framework is now maintained as a toolkit around a parsing business; its Workflows engine is a separate package.

### F20 — "Agent inbox" is a vendor vision at LlamaIndex and an archived UI at LangChain, not a shipped open-source primitive

**Claim:** LlamaIndex's "inbox" is a February 2026 essay defining long-horizon document agents by three pieces (non-chat triggers, a persistent task backlog, an inbox-like human interface) and explicitly calling it "farther away"; LangChain's open-source `agent-inbox` (a UI over LangGraph interrupts) is archived.
**Status:** VERIFIED
**Evidence class:** vendor-claim (essay); official-docs (forge metadata)
**Evidence:** https://www.llamaindex.ai/blog/long-horizon-document-agents (fetched; dated Feb 12, 2026; section "An Inbox for Long-Horizon Document Work" lists triggers beyond chat, a persistent task backlog and "an 'agent inbox'"; section "A quick disclaimer, and looking ahead": "This is farther away than shorter-horizon agents"; saved as `docs/planning/work/P10/fetched/llamaindex_blog_long_horizon_document_agents.md`); `gh api repos/langchain-ai/agent-inbox` → `archived: true`, MIT, last push 2026-09-18T22:08:30Z, HEAD f1616f3e7998.
**Retrieved:** blog 2026-10-21T17:39:23Z (clock read immediately after the fetch); forge 2026-10-21T17:39:23Z
**Counter-evidence:** Email-triggered LlamaAgents templates exist (search-result snippets of LlamaIndex newsletters, 2025-11; not fetched), so triggers beyond chat are shipping in LlamaCloud even if the inbox UX is not. LangChain may have moved the inbox into a closed product; not checked.
**Implication for the spec:** The idea is validated as a requirement shape, not as a product to copy: long-running Heniochos runs need non-chat triggers (`scheduler` [R5]), a durable backlog of suspended work (pending approvals and requests on the ledger, F13) and a queue view in `web` [U3]. Nothing here argues for building an inbox product in spec 1; a ledger query for "runs waiting on a human" covers the primitive.
**Outline delta:** CORRECTS landscape §2.1 LlamaIndex row ("agent 'inbox', triggers" reads as shipped; it is a stated direction); EXTENDS OL-002.

**Slice coverage (LlamaIndex):** examined: multi-agent (`AgentWorkflow` handoff), protocols (MCP tool packages present; listing only), extension surface (integration package layout). Loop and persistence for Workflows: `partial(not read: llama-index-workflows package is outside the pin; deferred to W2)`. Every other applicable slice: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`. Minutes 1.1; reads 8 plus 2 web fetches and 1 forge probe (17:38:25Z–17:39:29Z).

### 4.3 Haystack

- **Pin:** deepset-ai/haystack@68c782c5085b (commit 2026-10-20T14:21:50Z; `VERSION.txt` 3.5.0-rc0); latest release `v3.4.0` (2026-10-15), so the pin is a 3.5 pre-release line. **Licence:** Apache-2.0 (`LICENSE`); the Haystack Enterprise Platform is a separate managed or self-hosted commercial product (deepset-ai/haystack@68c782c5085b:README.md#L84-L84, docs at pin). **Built or run:** no.
- **Owns:** explicit component pipelines for retrieval-centred LLM apps, an `Agent` with lifecycle hooks (`before_llm`, `before_tool`, `on_exit`), step and token tracking and progressive skill loading, and Hayhooks for serving pipelines over REST or MCP (deepset-ai/haystack@68c782c5085b:README.md#L56-L57 and deepset-ai/haystack@68c782c5085b:README.md#L76-L76, docs at pin). The hook packages include `budget`, `compaction`, `human_in_the_loop` and `tool_result_offloading` (directory listing `haystack/hooks/`).
- **Mechanism read:** F21.
- **Stance:** **integrate**. Haystack's retrieval pipelines are a context source that Heniochos reaches through Hayhooks (REST or MCP) or a tool adapter; its agent layer overlaps the harness but is Python-only, so it is not a primary competitor.

### F21 — Haystack pipelines round-trip through YAML, cap component reruns, validate connection types and snapshot at breakpoints; deserialisation and store conformance are explicit

**Claim:** A `Pipeline` is a typed component graph that dumps to and loads from YAML through a marshaller, validates connection types by default, and raises `PipelineMaxComponentRuns` after 100 runs of one component; pipeline snapshots at breakpoints can be validated against the current graph and resumed, with file saving off unless `HAYSTACK_PIPELINE_SNAPSHOT_SAVE_ENABLED` is set; the repo's own guidance requires an explicit allowlist for YAML loads and a shared `DocumentStoreBaseTests` conformance suite for every document store.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (AGENTS.md at pin)
**Evidence:** deepset-ai/haystack@68c782c5085b:haystack/core/pipeline/base.py#L93-L117; deepset-ai/haystack@68c782c5085b:haystack/core/pipeline/base.py#L293-L313; deepset-ai/haystack@68c782c5085b:haystack/core/pipeline/breakpoint.py#L21-L40; deepset-ai/haystack@68c782c5085b:AGENTS.md#L124-L124; deepset-ai/haystack@68c782c5085b:AGENTS.md#L128-L128.
**Retrieved:** 2026-10-21T17:39:29Z–17:39:54Z
**Counter-evidence:** The breakpoint resume path and the deserialisation allowlist code (`haystack/core/serialization_security.py`) were not read; the allowlist claim rests on the repo's contributor guidance.
**Implication for the spec:** A third framework pairs code with a serialisable, validated definition (YAML) and a per-component run cap, and a second one (after LangGraph, F4) ships a backend conformance suite. Heniochos adopts both: definitions round-trip losslessly through a declared format, and every storage or retrieval adapter passes a shared `testkit` suite.
**Outline delta:** CONFIRMS landscape §2.1 Haystack row (explicit pipeline graphs; retrieval-first) and OL-107 (retrieval systems integrate as tools or context).

**Slice coverage (Haystack):** examined: loop (pipeline run cap), persistence/events (snapshot save default), extension surface (hooks listing, YAML serialisation). Every other applicable slice: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`. Minutes 0.4; reads 6 (17:39:29Z–17:39:54Z).

### 4.4 Google ADK 2.0 (TypeScript and Python)

- **Pins:** google/adk-js@df491a96e70c (commit 2026-10-20T20:17:36Z; `@google/adk` 2.3.0 in `core/package.json`); latest release `integrations-v2.3.0` (2026-10-13). google/adk-python@81311b7abd54 (commit 2026-10-20T20:20:45Z; `__version__` 2.12.0); latest release `v2.12.0` (2026-10-13). Forge probe 2026-10-21T17:24:45Z. **Licence:** Apache-2.0 in both (google/adk-js@df491a96e70c:LICENSE_SUMMARY.md#L1-L10, docs at pin; adk-python `LICENSE`). **Built or run:** no.
- **Owns:** a code-first agent SDK family (Python, TypeScript, Go, Java, Kotlin) that moved in 2.0 from a hierarchical agent executor to a graph workflow runtime, plus tools (MCP, OpenAPI, Google services), A2A delegation, a dev UI and CLI, sessions and events, evaluation with user and environment simulation, and an optimisation module with GEPA-based optimisers in Python (`src/google/adk/optimization/gepa_root_agent_optimizer.py`, listing only) (google/adk-js@df491a96e70c:README.md#L24-L31 and google/adk-js@df491a96e70c:README.md#L46-L51; google/adk-python@81311b7abd54:README.md#L40-L47 and google/adk-python@81311b7abd54:README.md#L59-L63, docs at pin).
- **Mechanism read:** F22 (graph runtime and resume) and F23 (Visual Builder).
- **Stance:** **compete**. ADK TS is a direct TypeScript competitor for the harness and `workflows` parts, backed by Google and at parity pressure with Python. Heniochos interoperates with it through A2A and MCP rather than depending on it.

### F22 — ADK 2.0 made graph workflows the execution model in every language; the TS runtime is experimental and resumes by rehydrating node state from session events

**Claim:** ADK 2.0 (Python GA 2026-05-19, Go 2026-06-30, TypeScript 2026-08-21) evaluates agents, tools and functions as nodes in a workflow graph, adds `node_info` and `output` to the Event schema (breaking custom session stores with rigid columns), and deprecates TS `SequentialAgent`, `ParallelAgent` and `LoopAgent` in favour of graph workflows; in adk-js the graph `Workflow` class is `@experimental`, documented as a "Phase 2 subset" port of the Python runtime, keeps loop state in memory, cancels in-flight siblings on failure through an abort signal, validates its graph in the constructor, and resumes by reconstructing node state "from prior session events" to fast-forward completed nodes and resolve pending interrupts.
**Status:** VERIFIED
**Evidence class:** official-docs (fetched; docs at pin); inspected-code
**Evidence:** https://adk.dev/2.0/ (fetched; GA dates per language; "transitioning ADK from a hierarchical agent executor to a graph-based execution engine"; Event schema `node_info` and `output`; TS deprecation of SequentialAgent, ParallelAgent, LoopAgent; saved as `docs/planning/work/P10/fetched/adk_2.0.md`); google/adk-js@df491a96e70c:core/src/workflow/workflow.ts#L91-L114; google/adk-js@df491a96e70c:core/src/workflow/workflow.ts#L127-L137; google/adk-js@df491a96e70c:core/src/workflow/utils/rehydration_utils.ts#L7-L14; google/adk-js@df491a96e70c:samples/workflows/README.md#L33-L37 (docs at pin: CI constructs every sample, "a `Workflow` validates its graph in its constructor").
**Retrieved:** adk.dev/2.0 2026-10-21T17:42:05Z (clock read immediately after the fetch); pinned reads 2026-10-21T17:39:54Z–17:42:16Z
**Counter-evidence:** The class comment says replay and checkpointing are "added in later phases" while a rehydration utility already exists; the in-code status is inconsistent, so how complete TS resume is at the pin is UNVERIFIED without reading `node_runner.ts` and the session services. The Python runtime (`src/google/adk/workflow/`) was listed, not read.
**Implication for the spec:** A third major vendor (after LangGraph and MAF) has standardised on graph workflows, and ADK resumes from its session event log rather than from separate checkpoints, which is the closest public analogue to Heniochos's "the ledger is the journal" thesis (H1). Two lessons for `ledger` [R1]: event-schema additions break consumers that map events to rigid columns, so the ledger envelope needs explicit versioning and open extension fields; and resume-by-rehydration needs a deterministic ordering barrier for parallel nodes (ADK names it as unfinished work).
**Outline delta:** CONFIRMS landscape §2.1 ADK row ("moved from a hierarchical agent executor to a graph workflow runtime") and adds that the TS graph runtime is experimental at the pin.

### F23 — ADK's Visual Builder is experimental, Python-only, generates Agent Config YAML, and can edit only agents it created

**Claim:** The ADK Visual Builder (Python v1.18.0+, experimental) is part of `adk web`; it writes Agent Config `.yaml` files and Python tool code into the working directory, supports only the components Agent Config supports, allows editing "*only* … for agents created with Visual Builder", and exposes its file-writing endpoints only when the web UI is served, rejecting non-YAML uploads, path traversal and YAML keys that can execute code.
**Status:** VERIFIED
**Evidence class:** official-docs (fetched)
**Evidence:** https://adk.dev/visual-builder/ (fetched; sections "Create an agent", "Supported components", "Generated project structure", "Security and deployment"; saved as `docs/planning/work/P10/fetched/adk_visual_builder.md`).
**Retrieved:** 2026-10-21T17:42:16Z (clock read immediately after the fetch)
**Counter-evidence:** None found for TypeScript: no builder directory exists in adk-js at the pin (layout listing), so the TS story is code-only.
**Implication for the spec:** The visual path at Google is one-way into a declarative format (code-authored agents cannot be opened visually), which is the cheap version of a builder that a declarative Heniochos definition format would also allow later. Its security notes (no write endpoints in headless deployments; no executable keys in YAML) are the minimum bar for any later Heniochos editor.
**Outline delta:** CONFIRMS OL-106 and Q-13 (builder later, declarative now); EXTENDS the landscape's builder survey with Google's one-way builder.

**Slice coverage (ADK JS):** examined: loop (workflow loop state, sibling cancellation), persistence/events (resume by rehydration), multi-agent (graph and deprecated template agents). **ADK Python:** examined: extension surface (Agent Config, optimisation listing) at README level. Every other applicable slice in both: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`. Minutes 1.7 for both; reads 12 plus 2 web fetches (17:39:54Z–17:42:16Z).

### 4.5 Strands Agents TypeScript (new home `strands-agents/harness-sdk`, `strands-ts/`)

- **Pins:** strands-agents/harness-sdk@0a99337e2793 (commit 2026-10-20T20:07:49Z). The forge's latest release is the Python line (`python/v1.61.1`, 2026-10-15); the newest local TypeScript tag is `typescript/v1.21.0` (tag refs only; release date not read). In-tree package versions are `0.0.1-development` placeholders (`strands-ts/package.json`, `harness-ts/package.json`). The old repo strands-agents/sdk-typescript (PIN-039) is archived; its README at the pin says the TypeScript SDK "has moved to the strands-agents/harness-sdk monorepo" with source under `strands-ts/` (`gh api repos/strands-agents/sdk-typescript/contents/README.md?ref=00e04880c30c…`, 2026-10-21T17:44:19Z; saved under `docs/planning/work/P10/fetched/`). **Licence:** Apache-2.0 (`LICENSE.APACHE`; `strands-ts/package.json` `"license": "Apache-2.0"`). **Built or run:** no.
- **Owns:** an AWS-backed, model-agnostic agent SDK in Python and TypeScript that positions itself for teams "who would otherwise write your own agent loop": loop lifecycle controls, tools, structured output, MCP, Graph and Swarm multi-agent patterns, sessions, guardrails, tracing and evals (strands-agents/harness-sdk@0a99337e2793:README.md#L39-L39, docs at pin; strands-agents/harness-sdk@0a99337e2793:strands-ts/README.md#L288-L292 and strands-agents/harness-sdk@0a99337e2793:strands-ts/README.md#L319-L319); and `@strands-agents/harness`, "a batteries-included agent" built from those parts with overridable defaults (strands-agents/harness-sdk@0a99337e2793:harness-ts/README.md#L36-L43).
- **Mechanism read (sandbox default, because it bears on T2 positioning):** on Node, the default sandbox slot is filled with `NotASandboxLocalEnvironment`, documented as "Runs on the host with no isolation. Used as the default when no sandbox is configured" (strands-agents/harness-sdk@0a99337e2793:strands-ts/src/sandbox/not-a-sandbox-local-environment.ts#L50-L53; strands-agents/harness-sdk@0a99337e2793:strands-ts/src/sandbox/register-node-defaults.ts#L1-L8), with Docker and SSH backends alongside (directory listing).
- **Stance:** **compete**. Strands TS is a TypeScript library-of-parts harness SDK with a batteries-included composition, which is the same shape as Heniochos's `kernel` plus `reference-agent` (A3 §5). The honest naming of the unsandboxed default is worth copying as a principle, but the default itself confirms that default-on isolation remains a differentiator (landscape §3.2 gap 1).

**Slice coverage (Strands TS):** examined: permissions/sandbox (default slot), multi-agent (Graph and Swarm, README level), extension surface (`harness-ts` composition, README level). Every other applicable slice: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`; P6 or P12 may deepen this row if Strands becomes a hosting target. Minutes 1.1; reads 11 plus 1 forge read (17:42:16Z–17:43:20Z, PIN-039 README at 17:44:19Z).

### 4.6 Inkeep Agents

- **Pin:** inkeep/agents@54b65a0acee9 (commit 2026-10-20T02:31:37Z); latest GitHub release `v0.68.4` (2026-04-15), six months before the pin, so the release feed lags the code. **Built or run:** no.
- **Licence boundary (forge reports NOASSERTION; licence files read, §8.6):** every package is under the Elastic License 2.0 with Inkeep Supplemental Terms, synchronised from the root into each publishable package; only `agents-cookbook/` carries an MIT licence. ELv2 forbids offering the software as a hosted or managed service; the Supplemental Terms forbid using it "directly or indirectly, to offer, enable, operate, or provide any Agent Builder", defined as any product, UI or API "that allows third parties … to create, configure, compose, train, orchestrate, deploy, or manage their own Agents using the Software" (inkeep/agents@54b65a0acee9:LICENSE.md#L1-L14; inkeep/agents@54b65a0acee9:SUPPLEMENTAL_TERMS.md#L7-L16 and inkeep/agents@54b65a0acee9:SUPPLEMENTAL_TERMS.md#L23-L24; inkeep/agents@54b65a0acee9:LICENSE_MANAGEMENT.md#L5-L7). Heniochos, an SDK that lets third parties build agents, falls inside that definition: Inkeep can never be a Heniochos dependency, and nothing from it may be copied (non-OSI).
- **Owns:** a TypeScript agent platform with a no-code Visual Builder and a TypeScript SDK under "full 2-way sync", multi-agent teams, MCP tools with credential management, triggering over MCP, A2A and Vercel AI SDK APIs, OTel traces and a traces UI, built on the Vercel AI SDK (inkeep/agents@54b65a0acee9:README.md#L1-L3, inkeep/agents@54b65a0acee9:README.md#L57-L66 and inkeep/agents@54b65a0acee9:README.md#L72-L82, docs at pin).
- **Mechanism read:** F24 (how two-way sync works).
- **Stance:** **compete**, positioning only. Inkeep is the closest TypeScript product to "agents plus visual builder plus traces", and its licence explicitly excludes platforms like Heniochos from using it.

### F24 — Inkeep's two-way sync is a canonical store plus code generation with AST-level merge and conflict resolution, not a shared source format

**Claim:** Both editors write to `agents-api` (the Visual Builder through its UI, the SDK through `inkeep push`); `inkeep pull` regenerates TypeScript from the API state and merges it into existing files by upserting generated statements into an in-memory TypeScript project, with conflicts resolved interactively or by an `ours`/`theirs` strategy; the manage database is a Doltgres (versioned Postgres-compatible) service in the reference compose file.
**Status:** VERIFIED
**Evidence class:** official-docs (README at pin); inspected-code
**Evidence:** inkeep/agents@54b65a0acee9:README.md#L72-L80 (architecture: UI and SDK both write to `agents-api`; `inkeep push` and `inkeep pull`); inkeep/agents@54b65a0acee9:agents-cli/src/commands/pull-v4/module-merge.ts#L1-L25; inkeep/agents@54b65a0acee9:agents-cli/src/commands/pull-v4/merge-conflicts.ts#L1-L20; inkeep/agents@54b65a0acee9:docker-compose.yml#L96-L96 (Doltgres service).
**Retrieved:** 2026-10-21T17:43:20Z–17:44:19Z
**Counter-evidence:** Only two merge modules were read; the introspection, generators and reference-resolution modules (`pull-v4/introspect*`, `generators/`) were not, so fidelity limits (for example custom tool code or comments in hand-edited files) are UNVERIFIED. Inkeep markets the sync as "fully interoperable" (README.md#L45), a vendor claim.
**Implication for the spec:** Two-way visual/code sync is feasible but expensive when code is the source: it needs a canonical store, a code generator and an AST merge with conflict handling. If Heniochos definitions are declarative data validated by a schema (F14, F15, F18), a later visual editor and the code SDK both edit the same document and no AST merge is needed. This is the strongest reason to keep OL-106 as worded and to make the SDK's code-first API compile to the same declarative document.
**Outline delta:** CONFIRMS OL-106 and landscape §5.3 ("Inkeep-style two-way sync is a later candidate") with the mechanism and its cost; CORRECTS landscape §2.1 Inkeep licence cell from "Other" to ELv2 plus no-Agent-Builder supplemental terms.

**Slice coverage (Inkeep):** examined: extension surface (two-way sync mechanism), persistence/events (canonical store, compose listing only). Every other applicable slice: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`; no further code reading is warranted because the licence makes Inkeep positioning-only. Minutes 1.0; reads 12 (17:43:20Z–17:44:19Z).

### 4.7 LlamaIndexTS (moved)

- **Pin:** run-llama/LlamaIndexTS@ba24377def1b (A2 PIN-035, status `moved`; commit 2026-03-11T20:07:07Z); forge `archived: true`, MIT, last release `@llamaindex/deepinfra@0.0.78` (2025-12-02) (forge probe 2026-10-21T17:24:45Z). Not cloned. **Built or run:** no.
- **README at the pin** (`gh api repos/run-llama/LlamaIndexTS/contents/README.md?ref=ba24377def1b…`, 2026-10-21T17:44:19Z; saved as `docs/planning/work/P10/fetched/LlamaIndexTS_README_at_pin.md`): a caution block "This project is deprecated and no longer maintained" that points LlamaCloud and LlamaParse users to the Python cloud docs, and the title "LlamaIndex.TS (Deprecated)".
- **Stance:** **ignore**. There is no maintained TypeScript LlamaIndex to integrate or compete with; TypeScript Heniochos users reach LlamaIndex capabilities through LlamaCloud APIs or MCP, consistent with F19.
- **Slice coverage:** `n/a(archived and deprecated at the pin; no code read)` for every slice. Minutes 0.1; reads 1 forge read.

### 4.8 Dify

- **Pin:** langgenius/dify@e7c2c6fad5ac (commit 2026-10-20T14:44:34Z); latest release `1.17.1` (2026-09-10). **Built or run:** no.
- **Licence boundary (forge reports NOASSERTION; `LICENSE` read):** "a modified version of the Apache License 2.0" that requires a commercial licence to operate a multi-tenant environment (one tenant = one workspace) and forbids removing the logo or copyright in the `web/` frontend; contributors agree the producer may change the licence (langgenius/dify@e7c2c6fad5ac:LICENSE#L1-L16). This is not an OSI licence: nothing from Dify may be copied into the spec, and it is not a dependency candidate.
- **Owns:** a low-code LLM app platform: a visual workflow canvas, a RAG pipeline from ingestion to retrieval, agents "with a sandbox of their own", model management, LLMOps and Backend-as-a-Service APIs, offered as Dify Cloud and self-hosted (langgenius/dify@e7c2c6fad5ac:README.md#L64-L64, langgenius/dify@e7c2c6fad5ac:README.md#L94-L95 and langgenius/dify@e7c2c6fad5ac:README.md#L105-L108, docs at pin). Apps, RAG pipelines and snippets export to versioned DSL documents (`CURRENT_DSL_VERSION` constants in `api/services/*_dsl_service.py`; langgenius/dify@e7c2c6fad5ac:api/services/rag_pipeline/rag_pipeline_dsl_service.py#L61-L61).
- **Mechanism read:** F25.
- **Stance:** **ignore** as a competitor or dependency. Dify serves the low-code builder, hosted-SaaS and RAG-platform buyers that the proposed non-goals exclude, and its licence rules it out as a dependency. It matters to Heniochos as evidence for the non-goals (§7) and as a potential consumer of Heniochos parts through MCP or HTTP, which needs no Dify-specific work.

### F25 — Dify's new agent runtime is built on Pydantic AI and its harness, with a separate Go process runner

**Claim:** The `dify-agent` package "runs Pydantic AI with native capabilities and toolsets", with module configuration and session state as JSON data, and pins `pydantic-ai-harness>=0.20.0,<0.21.0` and `pydantic-ai-slim==2.31.0`; a separate Go `dify-agent-runtime` provides a `shellctl` server that runs agent jobs under tmux in `pty` or `stdio` modes.
**Status:** VERIFIED
**Evidence class:** official-docs (READMEs at pin); inspected-code (dependency manifest)
**Evidence:** langgenius/dify@e7c2c6fad5ac:dify-agent/README.md#L1-L5; langgenius/dify@e7c2c6fad5ac:dify-agent/pyproject.toml#L11-L12; langgenius/dify@e7c2c6fad5ac:dify-agent-runtime/README.md#L1-L16.
**Retrieved:** 2026-10-21T17:44:41Z–17:45:30Z
**Counter-evidence:** Whether Dify's main workflow engine (`api/core/workflow/`) routes its agent nodes through `dify-agent` at the pin was not read; `dify-agent` may be an opt-in runtime beside the older agent node.
**Implication for the spec:** A large low-code platform chose to embed a third-party harness library for its agent step rather than build one. That supports the library-of-parts thesis (A3 F10; Q-20): platform builders are a real adopter class for standalone harness parts, so Heniochos's `kernel`, `sandbox` and `ledger` parts should be embeddable by a platform that owns its own UI and workflow engine. It weakens the landscape §3.1 summary that production systems never import a general-purpose framework, at least for platforms as opposed to coding harnesses.
**Outline delta:** EXTENDS landscape §3.1 (framework aversion) with a platform counter-example; CONFIRMS OL-050 low-code and SaaS non-goals by showing the segment is served.

**Slice coverage (Dify):** examined: loop and sandbox at README level for `dify-agent` and `dify-agent-runtime` (F25), persistence/events (DSL versioning, constants only). Every other applicable slice: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`; deeper reading is not warranted for a non-OSI, ignore-stance platform. Minutes 0.8; reads 7 (17:44:41Z–17:45:30Z).

### 4.9 Botpress ADK and Botpress

- **Pins:** botpress/adk@4b914e8eae1c (commit 2026-04-28T23:03:31Z); the forge's latest release `v2.0.7` was published 2026-10-20, six months after the pin commit, because releases ship prebuilt binaries (the README installs `adk` from release tarballs) and the repository holds only a README and `examples/` (directory listing; botpress/adk@4b914e8eae1c:README.md#L1-L12, docs at pin). botpress/botpress@4dbedde32c59 (commit 2026-10-19T19:54:16Z, branch `master`); its latest GitHub release `v12.30.9` dates from 2023 and belongs to the old on-premise product, which now lives in `botpress/v12` (botpress/botpress@4dbedde32c59:readme.md#L40-L40, docs at pin). **Licence:** botpress/adk reports no licence and contains no licence file, so it is docs-only in practice (§8.6); botpress/botpress is MIT (`LICENSE`). **Built or run:** no.
- **Owns:** Botpress Cloud, a hosted bot platform. The `botpress/botpress` repo holds its 83 public integrations, plugins (including `hitl` and `knowledge`), the CLI, SDK and API client, and example bots "as code", and notes that the Studio and the SDK "use the same underlying primitives" (botpress/botpress@4dbedde32c59:readme.md#L23-L29 and botpress/botpress@4dbedde32c59:readme.md#L96-L96; local-measurement `ls integrations | wc -l` → 83, 2026-10-21T17:46Z). The ADK is "a high-level TypeScript framework for building AI agents on the Botpress platform" (botpress/adk@4b914e8eae1c:README.md#L1-L3).
- **Mechanism read:** F26 (from the ADK 2.0 release notes, the landscape's source).
- **Stance:** **ignore** for both. The ADK is bound to Botpress Cloud and ships without source or licence, and the open repository is a set of integrations for a hosted platform. Neither is a dependency or a self-hostable competitor; two ADK 2.0 ideas (F26) are recorded as positioning signals.

### F26 — Botpress ADK 2.0 grades evals from collected trace spans and draws an experimental agent map from source structure, all tied to Botpress Cloud

**Claim:** ADK 2.0 (June 15, 2026) adds an in-console assistant, multi-project development, Cloud Mode for inspecting and deploying Botpress Cloud bots, an eval runner that grades workflow assertions from "the spans already collected during the turn" and reports assertion failures as test results, analytics with token usage and cost, `adk logs` with OTLP export, an experimental Agent Map "built from source structure, not a single runtime trace", and integration management that "reflects the Cloud state".
**Status:** PARTIALLY VERIFIED (vendor release notes only; no source exists to check)
**Evidence class:** vendor-claim
**Evidence:** https://botpress.com/docs/adk/releases/06-15-26/ (fetched; sections "Run Faster, More Useful Evals", "Understand Agent Behavior With Analytics, Logs, and Agent Map", "Manage Integrations and Reusable Components"; saved as `docs/planning/work/P10/fetched/botpress_adk_2.0_release.md`).
**Retrieved:** 2026-10-21T17:46:35Z (clock read immediately after the fetch)
**Counter-evidence:** No source is available to check any of it; the claims are release-note marketing.
**Implication for the spec:** Grading behavioural assertions from the run's own trace record, and reporting assertion failures as data rather than crashes, matches Heniochos's single-record thesis (H1) and the "not-scorable is missing data" rule (landscape §3.3); it is a public precedent for `evals` [E1] reading the ledger instead of re-instrumenting. A structure map derived from source (as opposed to a builder) is a cheap visual aid compatible with OL-106.
**Outline delta:** CORRECTS landscape §2.1 Botpress row ("TS · MIT (platform hosted)"): the ADK has no licence and no source in its repo; only the integrations repo is MIT.

**Slice coverage (Botpress ADK and Botpress):** examined: observability/eval hooks (release notes, F26), extension surface (integrations and plugins listing). Every other applicable slice: `partial(not read: no ADK source exists at the pin; botpress/botpress code beyond README not read; deferred to owners per §4.0)`. Minutes 1.1; reads 6 plus 1 web fetch (17:45:30Z–17:46:35Z).

### 4.10 Onyx

- **Pin:** onyx-dot-app/onyx@79088479c700 (commit 2026-10-20T19:21:33Z); latest release `v4.9.2` (2026-10-15). **Built or run:** no.
- **Licence boundary (forge reports NOASSERTION; `LICENSE` and `backend/ee/LICENSE` read):** everything under the three `ee` directories (`backend/ee/`, `web/src/app/ee/`, `web/src/ee/`) is under the Onyx Enterprise License, which allows production use only with a subscription and assigns rights in modifications to DanswerAI; everything else is MIT Expat (onyx-dot-app/onyx@79088479c700:LICENSE#L1-L10; onyx-dot-app/onyx@79088479c700:backend/ee/LICENSE#L1-L15). Community Edition covers RAG, chat, agents and actions (onyx-dot-app/onyx@79088479c700:README.md#L140-L141, docs at pin).
- **Owns:** a permission-aware enterprise context layer: connectors that ingest content with metadata and permissions (84 entries under `backend/onyx/connectors/`; local-measurement `ls | wc -l`, 2026-10-21T17:47Z), a vector-plus-keyword index (OpenSearch adapter under `document_index/`), an "Agentic RAG" harness tuned for retrieval, deep research, custom agents and actions, and an MCP server that gives coding agents "company context with the same access controls as the person running them" (onyx-dot-app/onyx@79088479c700:README.md#L51-L59 and onyx-dot-app/onyx@79088479c700:README.md#L94-L94, docs at pin). It is also adding agent features (`coding_agent/`, `sandbox_proxy/`, `skills/` directories; listing only).
- **Mechanism read:** F27.
- **Stance:** **integrate**, as a context source behind MCP or its API, which the landscape already proposed. Onyx's growing agent surface makes it a partial competitor for "chat with agents over company data", but not for Heniochos's SDK-and-runtime persona.

### F27 — Onyx exposes its index to external agents through an MCP server with delegated user permissions, narrow scopes and short-lived OAuth tokens, and argues that indexed retrieval beats agentic MCP search

**Claim:** The Onyx MCP server passes through an Onyx personal access token or API key on every request, recommends a `read:search`-scoped token, supports OAuth (PKCE S256, dynamic registration, exact redirect match) whose granted scope is only `read:search` with existing document permissions applied, issues 15-minute access tokens and 30-day refresh grants with reuse detection; the README argues that an index returns permission-filtered context more reliably and cheaply than "an agent coordinating and iteratively searching dozens of MCP" servers.
**Status:** PARTIALLY VERIFIED (documentation at the pin; server code not read)
**Evidence class:** official-docs (docs at pin)
**Evidence:** onyx-dot-app/onyx@79088479c700:backend/onyx/mcp_server/README.md#L1-L20; onyx-dot-app/onyx@79088479c700:backend/onyx/mcp_server/README.md#L34-L38; onyx-dot-app/onyx@79088479c700:README.md#L53-L55.
**Retrieved:** 2026-10-21T17:46:50Z–17:47:40Z
**Counter-evidence:** The token handling in `mcp_server/auth.py` and `api.py` was not read, so the enforcement is Onyx's documented claim. The "index beats MCP search" argument is a vendor position; the eleven-system study cited in landscape §3.1 found no coding harness retrieving code with vector embeddings, which cuts the other way for code.
**Implication for the spec:** Retrieval substrates are best integrated as MCP tool sources carrying the *user's* delegated, narrowly scoped credentials, never a platform-wide key. That gives `authority` [S3, S7] and `egress` [S4] a concrete requirement: a Heniochos run that calls a retrieval MCP server must present a credential scoped to the run's principal and record the scope on the ledger. It also confirms the RAG-index non-goal: the permission-aware index is a product of its own, with connectors, sync workers and an enterprise licence tier.
**Outline delta:** CONFIRMS landscape §2.1 Onyx row ("Integrate as a tool/context source, don't compete") and OL-107.

**Slice coverage (Onyx):** examined: protocols (MCP server documentation), permissions (delegated, scoped tokens, documentation level). Every other applicable slice: `partial(not read: code beyond README/docs; deferred to owners per §4.0)`. Minutes 0.8; reads 6 (17:46:50Z–17:47:40Z).

### 4.11 Typesense

- **Pin:** typesense/typesense@a9d9b6905893 (commit 2026-10-20T12:37:42Z on default branch `v31`); latest release `v30.2` (2026-04-19), so the pin is unreleased v31 work. **Licence:** GPL-3.0 for the server (`LICENSE.txt`); the README states that client libraries are Apache-licensed and that the authors chose GPL rather than AGPL because the server runs as a separate daemon (typesense/typesense@a9d9b6905893:README.md#L342-L344 and typesense/typesense@a9d9b6905893:README.md#L352-L352, docs at pin). Under Q-35 copying from GPL code is allowed subject to GPL obligations, but nothing needs to be copied: Heniochos would talk to the server over HTTP. **Built or run:** no.
- **Owns:** a C++ search engine with typo-tolerant keyword search, vector search, built-in or remote embedding generation for semantic and hybrid search, and "Conversational Search (Built-in RAG)" (typesense/typesense@a9d9b6905893:README.md#L84-L86, docs at pin; `include/conversation_model.h`, `text_embedder_remote.h` and `vector_query_ops.h` exist, listing only). No MCP server is mentioned in the README (negative `grep -n MCP`, 2026-10-21T17:48Z), and the framework-integration list is web and CMS frameworks, not agent frameworks (typesense/typesense@a9d9b6905893:README.md#L253-L268).
- **Stance:** **integrate**, as one candidate retrieval backend behind a Heniochos tool or context contract (LlamaIndex already ships a Typesense vector-store integration, §4.2). No competition: Typesense owns no agent, workflow or run-record surface.

**Slice coverage (Typesense):** `n/a(search engine: no agent loop, context assembly, tools, authority over agent effects, run record, agent extension surface, agent tracing, multi-agent or agent protocol)` for every slice except protocols, which is examined at README level (HTTP API with Apache clients; no MCP). Minutes 0.4; reads 4 (17:47:40Z–17:48:05Z).

## 5. Docs-level screens (no manifest pin)

Each project below is screened from its README fetched at the probed default-branch HEAD (`gh api repos/<owner>/<repo>/contents/README.md?ref=<sha>`, saved under `docs/planning/work/P10/fetched/README_<owner>_<repo>.md`), forge metadata (`gh api repos/<owner>/<repo>`, `…/releases/latest`, `…/commits/main`; repo and release at 2026-10-21T17:24:45Z, HEAD at 2026-10-21T17:24:57Z) and, where named, one or two official docs pages. Nothing was cloned. Proposed `SRC-P10-nnn` rows carry the probed HEAD as `pin_or_version`. Slice coverage for all four is `partial(not read: no clone; docs-level only; deferred to owners per §4.0)` except where a docs page examined a slice, as noted.

| Project | HEAD at probe · latest release · licence | Owns (source) | Stance · reason |
|---|---|---|---|
| DSPy | stanfordnlp/dspy@661b2f1a2521 · `3.4.1` (2026-10-12) · MIT | "Declarative Self-improving Python": compositional LM programs plus optimisers for prompts and weights, with GEPA among its algorithms (README at HEAD, fetched 2026-10-21T17:49:28Z); F28 | **integrate** · GEPA-style optimisers are proposers that Heniochos's governed `improve` pipeline should call, not rebuild (landscape §5.4 "Optimization"); Python-only, so integration is by subprocess or RPC |
| AutoGen | microsoft/autogen@004749e6b710 · `python-v0.7.5` (2025-09-30) · code MIT (`LICENSE-CODE`), docs CC-BY-4.0 (the forge reports only CC-BY-4.0); forge `archived: false` | Research multi-agent framework, now "archived and … no longer actively maintained by Microsoft", directing new users to MAF (README at HEAD, fetched 2026-10-21T17:49:28Z; F29) | **ignore** · superseded by MAF, which this note audits (§3) |
| AG2 | ag2ai/ag2@b4c5b53c6817 · `v1.2.0` (2026-10-11) · Apache-2.0 | Volunteer-maintained AutoGen fork; v1.0 made a "protocol-driven" `ag2` package the top level, with a Network of a `Hub` owning "the registry, the write-ahead log, and the audit trail" and typed channels (conversation, consulting, discussion, declarative `TransitionGraph` workflow); classic `autogen` moved to `ag2ai/ag2-classic` (README at HEAD, fetched 2026-10-21T17:49:29Z; F29) | **ignore** · Python, small maintainer base, no integration surface Heniochos needs; the hub-with-WAL idea is noted in F29 |
| smolagents | huggingface/smolagents@96f33faaf028 · `v1.26.0` (2026-05-29) · Apache-2.0 | A minimal agent library (~1,000 lines of agent logic) whose `CodeAgent` writes actions as code, with sandboxed execution via Blaxel, E2B, Modal or Docker, Hub sharing and MCP tools (README at HEAD, fetched 2026-10-21T17:49:30Z) | **ignore** · a Python code-agent library with no workflow, ledger or hosting surface; its code-action pattern is already in scope for `tools` code mode (A3 parts: `tools`, C1) and its remote sandboxes are backends Heniochos reaches directly |
| Agno | agno-agi/agno@7a4febfa9de7 · `v3.1.8` (2026-10-21) · Apache-2.0 | "A framework and runtime for agent platforms": SDK, AgentOS runtime (REST with SSE and websockets, Postgres storage for sessions, memory, knowledge and traces, JWT RBAC, human approval, OTel, cron scheduling, AG-UI and A2A interfaces) and an AgentOS UI (README at HEAD, fetched 2026-10-21T17:49:31Z); it also runs Claude and Codex harnesses as services (F30) | **compete** · the nearest open-source rival to Heniochos's runtime-plus-hosting proposition, although Python-only |

### F28 — DSPy 3.4 made GEPA's structured instruction proposer the default and added custom Flex code proposals; it remains the reference optimiser to integrate

**Claim:** DSPy 3.4.1 makes GEPA's `InstructionProposer` the default and warns that optimisation results can differ from 3.4.0 even with the same seed; 3.4.0b1 added custom Flex code proposals in GEPA; 3.4 is an LM-interface transition release with 3.5 as the migration deadline.
**Status:** VERIFIED
**Evidence class:** official-docs (forge release notes)
**Evidence:** `gh api repos/stanfordnlp/dspy/releases` (bodies of `3.4.1`, `3.4.0`, `3.4.0b1`; saved as `docs/planning/work/P10/fetched/dspy_releases.json`); README at stanfordnlp/dspy HEAD 661b2f1a2521 (fetched).
**Retrieved:** 2026-10-21T17:49:41Z
**Counter-evidence:** ADK Python now ships its own GEPA-based optimisers (`src/google/adk/optimization/`, listing only, §4.4), so GEPA is no longer DSPy-exclusive; Heniochos may meet GEPA through more than one host.
**Implication for the spec:** Optimiser behaviour changes between minor releases even under a fixed seed, so `improve` [I1–I3] must record the optimiser package, version and proposer configuration on every proposal and treat an optimiser upgrade as an experimental factor, not a silent dependency bump.
**Outline delta:** EXTENDS landscape §2.1 DSPy row (3.3 → 3.4: GEPA default proposer, Flex code proposals).

### F29 — AutoGen is archived in all but the forge flag; AG2 rebuilt multi-agent coordination around a hub with a write-ahead log

**Claim:** AutoGen's README states that the project "has been archived and is no longer actively maintained by Microsoft" and sends new users to MAF, while the forge still reports `archived: false`; AG2 v1.0 moved the classic `autogen` API to a separate repository and coordinates agents through a `Hub` that owns a registry, a write-ahead log and an audit trail, with typed channels.
**Status:** VERIFIED
**Evidence class:** official-docs (READMEs at HEAD; forge metadata)
**Evidence:** README at microsoft/autogen HEAD 004749e6b710 (fetched; caution block "This project has been archived and is no longer actively maintained by Microsoft"; licence section: docs CC-BY-4.0, code MIT); `gh api repos/microsoft/autogen` → `archived: false`, licence `CC-BY-4.0`; README at ag2ai/ag2 HEAD b4c5b53c6817 (fetched; "As of AG2 v1.0, the protocol-driven framework is the top-level package"; "Orchestrating Multiple Agents": "a `Hub` that owns the registry, the write-ahead log, and the audit trail").
**Retrieved:** READMEs 2026-10-21T17:49:28Z and 17:49:29Z; forge 2026-10-21T17:24:45Z
**Counter-evidence:** None for AutoGen's status. For AG2, the hub and WAL are README claims; no code was read.
**Implication for the spec:** AutoGen drops out of the competitive set (its successor MAF is §3). AG2 is an independent data point that multi-agent coordination wants one durable, ordered log as its source of truth, which supports Heniochos's `shared-state` [W4] and `fleet` [W3] design reading the ledger rather than inventing a second store.
**Outline delta:** CORRECTS landscape L6 ("AutoGen/AG2" as one row): AutoGen is archived; AG2 is a separate volunteer-maintained project with a new architecture.

### F30 — Agno's AgentOS runs Claude and Codex harnesses as services beside native agents, with documented fidelity limits

**Claim:** Agno documents running "agents built with your preferred harness", specifically Claude and Codex, behind AgentOS, which "provides the service layer around them, handling orchestration, authentication, streaming, session storage, and background execution", and states that native conversation recovery differs between Claude and Codex and that conversation storage "does not preserve an execution workspace"; the same runtime stores sessions, runs and traces in the operator's Postgres with JWT RBAC.
**Status:** PARTIALLY VERIFIED (vendor documentation only; no code read)
**Evidence class:** vendor-claim (official docs)
**Evidence:** https://docs.agno.com/use-cases/harnesses-as-a-service (fetched; "Claude and Codex as Services"; raw HTML saved as `docs/planning/work/P10/fetched/agno_harnesses_as_a_service.html`); https://docs.agno.com/agent-platform/overview (fetched; "A database for storing sessions, runs, traces, and memory"; "Auth and RBAC, validated via JWT"; saved as `agno_agent_platform_overview.html`); README at agno-agi/agno HEAD 7a4febfa9de7 (fetched; features list).
**Retrieved:** harnesses page 2026-10-21T17:50:49Z; overview 2026-10-21T17:50:44Z; README 2026-10-21T17:49:31Z
**Counter-evidence:** No Agno code was read; whether hosted harnesses share Agno's approval, budget and trace model or only its storage and API is not stated on the pages read. The AgentOS UI is reached at `os.agno.com` (docs navigation), so the management UI may be hosted rather than self-hosted; not verified.
**Implication for the spec:** Hosting third-party harnesses under a common runtime is no longer unique to meta-harness products (P8): a general agent framework now ships it. Heniochos's differentiation for `hosting` [H1] must therefore rest on governed hosting (the same authority, sandbox, budget and ledger as native runs, with declared fidelity per participant; A3 F9), not on hosting itself. Agno's explicit "workspace is not preserved" caveat is the kind of fidelity declaration Heniochos should require from every hosting adapter.
**Outline delta:** EXTENDS landscape §3.1 "Harnesses as participants" with a framework vendor; CONTRADICTS the implicit landscape §4 assumption that framework rows score ○ on "host foreign harnesses" (Agno is not in the matrix).

## 6. Screen table (OL-002, OL-061)

Every framework named in the brief or the OL-002 list has a row, with one stance from compete / integrate / ignore. "Compete" means the platform owns parts Heniochos also owns for the same adopter; "integrate" means Heniochos reaches it through a contract (tool, context source, protocol, hosting); "ignore" means neither applies. A secondary relation is noted after the stance where it matters. Sources are the findings cited, each of which cites a pinned or fetched source.

| Platform | Owns (one line) | Stance | Reason | Evidence |
|---|---|---|---|---|
| LangGraph (Py + JS) | BSP superstep graph runtime with per-step checkpoints, interrupts, time travel, a Server API; MIT; JS ships an in-memory server | **compete** (integrate via Server API as a hosted participant) | Strongest open TypeScript workflow-and-durability incumbent; overlaps `workflows`, `ledger`, `effects`; its tracing and evals plane is closed SaaS | F1–F10 |
| LangChain | The `create_agent` harness and middleware that LangGraph's prebuilt agent now defers to | **compete** | Harness competitor; covered through Deep Agents in P5 (P5 §6 verdict: "compete (TS batteries harness); host and integrate") | F7; P5 F14–F26 |
| MAF Workflows (+ Harness) | Pregel workflow runtime with typed routing, definition-scoped checkpoints, typed HITL requests, YAML/PowerFx declarative workflows, A2A/AG-UI exposure; Python/.NET/Go | **compete** (integrate at A2A, AG-UI, MCP hosting; host via A2A) | No TypeScript; best HITL and validation precedents to re-derive; P5 already holds the Harness verdict | F11–F17; P5 §6 |
| CrewAI | Python Crews and Flows, declarative `crewai.flow/v1`, commercial AMP control plane | **compete** (positioning only) | Same buyer for multi-agent plus control plane; Python-only; no integration need beyond MCP/A2A | F18 |
| LlamaIndex (Py) | Document parsing, ingestion and retrieval toolkit; Workflows engine in a separate package; company focus on LlamaParse | **integrate** | Retrieval and parsing substrate behind tool or context contracts | F19, F20 |
| LlamaIndexTS | Deprecated, archived TypeScript port | **ignore** | No maintained code | §4.7 |
| Haystack | Retrieval-first component pipelines with YAML round trip, agent hooks, Hayhooks REST/MCP serving | **integrate** | Context source via Hayhooks or tools; Python agent layer is secondary | F21 |
| Google ADK 2.0 (TS + Py) | Graph workflow runtime (TS experimental), agents, tools, A2A, evals and simulation, GEPA optimisers (Py), one-way Visual Builder (Py) | **compete** (integrate over A2A and MCP) | Direct TypeScript competitor backed by Google | F22, F23 |
| Strands TS | AWS harness SDK in TS and Python with a batteries-included `createHarness()`, Graph/Swarm, unsandboxed default | **compete** | Same library-of-parts plus composed-agent shape as Heniochos | §4.5 |
| Inkeep | TS agent platform with visual builder and two-way SDK sync; ELv2 plus no-Agent-Builder terms | **compete** (positioning only; never a dependency) | Closest TS "builder + SDK + traces" product; licence excludes Heniochos-like platforms | F24 |
| Dify | Low-code LLM app platform: visual canvas, RAG, agents (now on Pydantic AI), hosting; modified Apache | **ignore** | Serves the non-goal segments; non-OSI licence; evidence for §7 | F25 |
| Botpress ADK / Botpress | Botpress Cloud bot platform; ADK binaries without licence; MIT integrations repo | **ignore** | Cloud-bound, no source for the ADK; positioning signals only | F26 |
| Onyx | Permission-aware enterprise context layer with connectors, hybrid index, agentic RAG, MCP server; MIT core + `ee` | **integrate** | Context source behind MCP with delegated scoped credentials | F27 |
| Typesense | GPL-3.0 search server with vector, hybrid and conversational search; Apache clients | **integrate** | Retrieval backend over HTTP; no agent surface | §4.11 |
| DSPy | LM programs and optimisers (GEPA default proposer in 3.4) | **integrate** | Optimisers as proposers inside Heniochos's governed `improve` pipeline | F28 |
| AutoGen | Archived research framework, superseded by MAF | **ignore** | Superseded | F29 |
| AG2 | Volunteer-maintained fork rebuilt around a hub with a write-ahead log | **ignore** | Python, no needed integration surface | F29 |
| smolagents | Minimal Python code-agent library with remote sandboxes | **ignore** | No workflow, ledger or hosting surface | §5 |
| Agno | Python framework plus AgentOS runtime (storage, RBAC, scheduling, interfaces) that also hosts Claude and Codex | **compete** | Nearest open-source rival to runtime-plus-hosting | F30 |
| Helix | Source-available fleet/desktop meta-harness (subscription agreement forbids derivatives and competitive use) | **compete** (positioning only; possibly host; never a dependency) | Operator ruling Q-34; P8 §11: "compete, as positioning only; never an integration dependency (licence)" | P8 F13, F20; DECISIONS Q-34 |
| Pydantic AI (+ Harness) | Python capability-based agent framework and batteries harness | **compete** (host as a participant; integrate at protocol edges) | P5 §6: "Closest design to the library-of-parts thesis, but Python-only, unsandboxed by default, no unified run ledger"; Dify now embeds it (F25) | P5 F1–F13; F25 |

**Tally:** compete 10 (LangGraph, LangChain, MAF, CrewAI, ADK, Strands TS, Inkeep, Agno, Helix, Pydantic AI); integrate 5 (LlamaIndex, Haystack, Onyx, Typesense, DSPy); ignore 6 (LlamaIndexTS, Dify, Botpress ADK and Botpress as one row, AutoGen, AG2, smolagents). Low-code builders without a brief row (Flowise, Langflow, n8n) are dispositioned in §7.1.

## 7. Non-goal validation (OL-050, OL-106, OL-107)

### 7.1 Low-code builders without a brief row (A1 coverage: "Flowise, Langflow, n8n", owner P10)

Docs-level only: README at the probed HEAD and forge metadata (`gh api`, 2026-10-21T17:52:42Z; saved under `docs/planning/work/P10/fetched/`). Nothing was cloned.

| Project | HEAD at probe · latest release · licence | What the README says | Stance |
|---|---|---|---|
| Flowise | FlowiseAI/Flowise@9291856d1ea4 · `flowise@3.1.4` (2026-07-29) · forge NOASSERTION; README: Apache-2.0 for source in the repo; **forge `archived: true`** | "Flowise has been archived. Refer to Future of Flowise" (a GitHub discussion, not fetched) | **ignore** (archived) |
| Langflow | langflow-ai/langflow@3ec974b7ee82 · `v1.12.7` (2026-10-21) · MIT | A visual authoring experience plus built-in API and MCP servers that turn each flow into a tool | **ignore** (low-code segment; reachable as an MCP tool source without Heniochos work) |
| n8n | n8n-io/n8n@58f11bf0cf5e · `n8n@2.44.5` (2026-10-21) · forge NOASSERTION; README: fair-code under the Sustainable Use License and the n8n Enterprise License | A visual canvas combined with custom code, self-hosted or cloud, 1500+ integrations | **ignore** (non-OSI workflow-automation platform) |

### 7.2 Verdicts

| Non-goal (outline) | Verdict | Evidence for | Counter-evidence (recorded with equal care) | Spec consequence |
|---|---|---|---|---|
| No low-code visual builder in spec 1; definitions stay declarative (OL-106, Q-13) | **survives, with sharper wording** | Four frameworks pair code with a versioned declarative document and none needs a builder to use it: MAF YAML workflows on the same runtime (F15), CrewAI `crewai.flow/v1` with an authoring Agent Skill (F18), Haystack YAML pipelines (F21), ADK Agent Config (F23). Builders that exist are experimental and one-way (ADK, F23), run-and-debug only (MAF DevUI, F15), structure maps derived from source (Botpress Agent Map, F26), or a costly AST-merge sync protected by a licence that bars Heniochos-like platforms (Inkeep, F24). The low-code segment is crowded with non-OSI or archived projects (Dify F25, n8n and Flowise §7.1). the LlamaIndex essay (Jerry Liu, Feb 2026) says that "low-code interfaces for process automation are going away in favor of vibe-coding and defining procedures in natural language" (vendor essay, F20 source). | Inkeep, ADK, Langflow, Dify and n8n all invest in visual builders, so demand exists; for non-developer users a builder is the entry point. Heniochos's primary persona (Q-1: teams building on an SDK) is not that user, so the demand does not reach spec 1. | Keep the non-goal. Reword: "Spec 1 ships no visual builder. Agent and workflow definitions are versioned declarative documents, statically validated; the code SDK compiles to the same document and an Agent Skill can author it, so a later editor needs no code merge" (REQ-POS-1206, REQ-POS-1214). |
| No enterprise search or RAG index; retrieval integrates as tools or context (OL-107) | **survives** | The strongest retrieval systems are products in their own right: Onyx (connectors with permissions, hybrid index, enterprise-licensed `ee` tier, F27); LlamaIndex has narrowed to parsing and indexing services (F19); Typesense is a GPL server reached over HTTP (§4.11). Each exposes an integration seam Heniochos can consume: Onyx and Langflow as MCP servers, Haystack via Hayhooks REST or MCP (§4.3), LlamaIndex integrations (78 vector stores) and LlamaCloud APIs. | Onyx argues that an index returns permission-filtered context more reliably and cheaply than an agent searching many MCP servers (F27), and Dify and Onyx sell bundled RAG; integration quality and credential scoping therefore matter, and some adopters will want "RAG out of the box". | Keep the non-goal. Add: retrieval calls carry credentials scoped to the run's principal and the scope is recorded on the ledger (REQ-POS-1209); a reference integration with one substrate is a candidate for a later tier, not spec 1. |
| No hosted SaaS business in spec 1; self-hostable, local-first (OL-050, Q-5) | **survives** | Every commercial vendor screened monetises a hosted or enterprise control plane next to open code: LangSmith (F8), CrewAI AMP (§4.1), Haystack Enterprise Platform (§4.3), Dify Cloud with a multi-tenant licence restriction (§4.8), Botpress Cloud (§4.9), LlamaCloud (F19), Inkeep Cloud and an ELv2 bar on hosted services (§4.6), Onyx Enterprise (§4.10). The open, self-hostable full plane (tracing, evals, hosting on one record) is the gap they leave (F8; landscape §4). | The same evidence shows SaaS is how these projects fund themselves; a non-SaaS Heniochos forgoes that feedback and revenue loop. Agno offers a self-hosted runtime but points its management UI at `os.agno.com` (F30, unverified), so "self-hosted" and "hosted" blur. This is a sustainability risk (landscape §5.6), not evidence that spec 1 needs SaaS. | Keep the non-goal. Nothing in P10 requires a change; P12 carries the funding risk into the G1 readout. |
| Other OL-050 items (training, new editor, reimplementing engines) | not examined here | — | — | Out of P10's question set; OL-050's remaining items stay with their owning units (P12 readout). P10 adds one data point on engines: LangGraph JS is an MIT TypeScript engine that `engine-adapters` [R6] could wrap (F1, F4). |

## 8. Ideas validated or refuted

| Idea | Verdict | For | Against | What Heniochos should do |
|---|---|---|---|---|
| **Graph runtimes** as the workflow model | **validated, with a qualification** | LangGraph and MAF both run Pregel/BSP supersteps with step-boundary records (F1, F11); Google moved ADK from hierarchical agents to a graph runtime in every language and deprecated template agents in TS (F22); CrewAI Flows, Strands Graph, Haystack pipelines and AG2's `TransitionGraph` add graph shapes (F18, §4.5, F21, F29) | Every vendor also ships imperative, code-driven workflows beside the graph (LangGraph functional API, MAF's experimental `@workflow`/`@step`, ADK `dynamicEntry`; F3 counter-evidence, §3.2 extension row, F22); ADK's TS graph runtime is still experimental (F22); landscape §3.1 records that production coding harnesses hand-roll loops | `workflows` [W2] supports static graphs and code-driven dynamic steps over the same ledger step events (REQ-POS-1200); compete on the record, budgets and HITL semantics, not on graph-DSL breadth |
| **Visual/code two-way sync** | **refuted as a spec-1 need; validated as feasible later on a declarative document** | Inkeep ships it (F24); ADK, Botpress and MAF offer visual or structural views (F23, F26, F15) | Inkeep's sync needs a canonical store, code generation and AST merge with conflict resolution (F24); ADK can only edit agents its builder created (F23); the only full two-way implementation is under a licence that bars platforms like Heniochos | Make the declarative document the source of truth and have the code SDK compile to it, so any later editor edits data, not code (REQ-POS-1206) |
| **Agent inbox** | **validated as a requirement shape; refuted as a product to build now** | LlamaIndex defines long-horizon agents by non-chat triggers, a persistent backlog and an inbox UI (F20); LangChain built an open inbox over LangGraph interrupts (F20) | LangChain's `agent-inbox` is archived; LlamaIndex calls the idea "farther away" (F20) | Provide primitives: non-chat triggers (`scheduler` [R5]), suspended runs and typed pending requests on the ledger (F13), a ledger query for "runs waiting on a human" that `web` [U3] can list (REQ-POS-1213) |
| **Retrieval substrates** integrate, not own | **validated** | Onyx's MCP server with delegated, scoped user credentials (F27); LlamaIndex's repositioning (F19); Hayhooks and Langflow expose flows as MCP tools (§4.3, §7.1); Typesense is a separate server (§4.11) | Onyx argues index-backed retrieval beats agentic MCP search (F27); RAG remains a selling point for Dify and Onyx | REQ-POS-1209; keep OL-107 |
| Resume from the event log (H1) | **supported** | ADK resumes graph workflows by rehydrating node state from session events (F22); AG2 coordinates through a hub write-ahead log (F29); Botpress grades evals from collected spans (F26) | LangGraph and MAF keep checkpoints as a separate record (F4, F12); ADK's own breaking change shows the cost of evolving an event schema (F22) | Version the ledger envelope with open extension fields (REQ-POS-1205); keep projections for snapshots (P5 REQ-POS-517) |
| Platforms embed harness libraries (Q-20) | **supported** | Dify's new agent runtime is Pydantic AI and its harness (F25) | Landscape §3.1: production coding harnesses import no general framework | Keep `kernel`, `sandbox` and `ledger` embeddable by a platform that owns its own UI and workflow engine |
| Hosting foreign harnesses as a differentiator (H4) | **weakened** | — | Agno, a general framework, runs Claude and Codex as services (F30), in addition to the meta-harnesses P8 audited | Differentiate on governed hosting with declared fidelity (REQ-POS-1210) |

## 9. Steal / avoid / integrate, mapped to A3 parts

Parts are A3 part ids (`docs/design/A3_artifacts/parts.csv`) with owning units in brackets. "Steal" means re-derive the idea in Heniochos's own design; MIT and Apache-2.0 sources allow copying subject to their terms, but nothing is copied here. Items from non-OSI sources (Inkeep, Dify, Onyx `ee`, Helix) are positioning only and appear under Avoid or as derivations.

**Steal**
1. `workflows` [W2]: superstep boundaries as first-class records with typed exits (`done`, out of budget, interrupted, drained) and commit-or-discard of shared state at each boundary (LangGraph F1; MAF F11).
2. `effects` / `ledger` [R3, R1]: per-task completion records under deterministic ids so resume reapplies finished work and reruns only unfinished work (LangGraph F4).
3. `authority` [S7] with `workflows` [W2]: human input and approvals as typed, id-keyed request/response events delivered to a handler, never by re-running user code (MAF F13).
4. `compose` [K7]: build-time validation of definitions (types between steps, duplicates, connectivity, handler coverage) (MAF F14; ADK F22); a versioned declarative schema with lossless round trip (MAF F15; CrewAI F18; Haystack F21).
5. `ledger` [R1]: decode only a closed, versioned type set (LangGraph JS F5; MAF F12); record the workflow definition hash and refuse silent resume across a changed definition (MAF F12).
6. `testkit` [L7]: storage and retrieval adapter conformance suites with required and auto-detected extended capabilities (LangGraph F4; Haystack F21).
7. `hosting` [H1]: participant fidelity declarations such as "workspace not preserved" and "recovery differs by harness" (Agno F30).
8. `authority` / `egress` [S3, S7, S4]: retrieval and other MCP sources called with the run principal's narrowly scoped, short-lived credentials (Onyx F27, documentation).
9. `evals` [E1]: assertions graded from the run's own trace record, with assertion failures reported as data (Botpress F26, vendor claim).
10. `instructions` / `compose` [K5, K7]: an Agent Skill that teaches coding agents to author definitions (CrewAI F18).

**Avoid**
1. Interrupts that re-execute a node from its start, matching answers by call order (LangGraph F3).
2. A step or superstep count as the only budget, and cross-language defaults that differ by orders of magnitude (LangGraph F2: 10007 vs 25; MAF F11: 100).
3. Permissive deserialisation of persisted state by default (LangGraph Python F5).
4. A durable run continuing silently after its checkpoint write failed (MAF F11).
5. Shared-history handoffs and shared mutable sub-workflow instances as defaults (LangGraph JS F9; MAF F16).
6. Vendor-only tracing with no OTel and no usage fields in the runtime (LangGraph F8).
7. Product telemetry on by default (CrewAI F18; Haystack README §Telemetry, §4.3).
8. An unsandboxed default execution environment, even when honestly named (Strands TS §4.5).
9. Adopting a platform-specific expression language for declarative definitions (MAF PowerFx, F15).
10. Any dependency on, or close paraphrase of, Inkeep (ELv2 plus no-Agent-Builder terms), Dify (modified Apache), Onyx `ee` or Helix code (§4.6, §4.8, §4.10; Q-34).

**Integrate**
1. `hosting` [H1]: LangGraph deployments through the Server API (`RemoteGraph`-compatible threads and runs, F10); MAF agents and workflows through A2A (F17); ADK agents through A2A (§4.4).
2. `expose` [H2]: make Heniochos workflows reachable as A2A servers and AG-UI endpoints the way MAF does (F17), and drivable by a LangGraph-style thread/run client (F10).
3. `tools` / `context` [K3, K2]: Onyx and Langflow MCP servers, Haystack via Hayhooks, LlamaIndex integrations and LlamaCloud APIs, Typesense over HTTP (F19, F21, F27, §4.11, §7.1).
4. `improve` [I1–I3]: DSPy GEPA (and ADK's GEPA optimisers) as proposers inside matched-budget gates, with optimiser version recorded (F28).
5. `interop` [L2] / `trace` [T1]: import LangGraph stream modes and MAF workflow span names as external trace shapes, mapped to OTel GenAI semconv where defined (F8, F17).
6. `engine-adapters` [R6]: LangGraph JS as a candidate MIT TypeScript engine behind Heniochos's effect semantics (F1, F4).

## 10. Discovered projects (OL-013)

Pass 2026-10-21T17:51:30Z–17:53:08Z (under the 30-minute cap). Candidates are adjacent projects met during this unit; "missing" was checked by `grep -ril` over `docs/0_landscape_and_scope.md`, `docs/research/A1_artifacts/named-project-coverage.csv`, the A2 pin manifest and the P discovered-projects CSVs, plus `grep -il` over the P notes (local-measurement, 2026-10-21T17:52Z). Forge metadata from `gh api repos/<owner>/<repo>` and `…/commits/<default_branch>` at 2026-10-21T17:53:08Z (agent-inbox at 17:39:23Z). Self-descriptions are `vendor-claim`; none was read beyond metadata except where noted.

| Repo @ HEAD at probe | Reported licence | Role (source) | Suggested owner |
|---|---|---|---|
| run-llama/llama-agents@f3528e83f35d (requested as `run-llama/workflows-py`, which redirects) | MIT | "Llama Agents + Workflows are an event-driven, async-first, step-based way to control the execution flow of AI applications" (forge description); the engine behind `llama_index.core.workflow` (F19) | W2 (workflow prior art); P12 |
| microsoft/agent-framework-go@df0d88e8e4a4 | MIT | MAF for Go (forge description; MAF README L12–L17) | P12 (overlap matrix language cell) |
| deepset-ai/hayhooks@a1f7840ac7e6 | Apache-2.0 | "Easily deploy Haystack pipelines as REST APIs and MCP Tools" (forge description; Haystack README L76) | K3 / L2 (retrieval-as-MCP fixtures) |
| ag2ai/ag2-classic@86fa5ccb3f94 | Apache-2.0 | The classic `autogen` API split out of AG2 v1.0 (AG2 README at HEAD, F29) | none (ignore; record for X5 rename tracking) |
| langchain-ai/agent-inbox@f1616f3e7998 | MIT (archived) | "An inbox UX for interacting with human-in-the-loop agents" (forge description; F20) | U3 (prior art only) |

## Question coverage

| # | Unit question or deliverable (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | For LangGraph, CrewAI, LlamaIndex, Haystack, MAF Workflows, ADK 2.0, Strands TS, Inkeep, Dify, Botpress ADK, Onyx, Typesense, DSPy, AutoGen/AG2, smolagents, Agno: what does each own; compete, integrate or ignore? | §2–§5 (dossiers and screens), §6 (table) | answered |
| Q2 | Which ideas do they validate or refute (graph runtimes, visual/code two-way sync, agent inbox, retrieval substrates)? | §8, with F1, F11, F15, F18, F20, F22–F24, F27 | answered |
| Q3 | Do the proposed non-goals (low-code builder, RAG index, SaaS) survive? | §7.2 | answered (all three survive; the builder non-goal gets sharper wording) |
| D1 | Screen table (platform → owns → stance → reason) | §6 | answered (21 rows) |
| D2 | Non-goal validation | §7 | answered |
| OL-002 | Overlap with LangChain, LlamaIndex, Haystack, Botpress, Dify, Helix, Onyx, Typesense, Inkeep, LangGraph, CrewAI, MAF, Pydantic AI, DSPy and others | §6 (all fourteen plus seven others) | answered (Helix and Pydantic AI by reference to P8 and P5) |
| OL-050 | Non-goals confirmed or revised | §7.2 | partial: low-code, RAG and SaaS answered; training, editor and engine reimplementation are outside P10's questions and stay with their owners |
| OL-061 | Every framework named in the brief has an owning screen and a stance | §6 | answered |
| OL-106 | No low-code visual builder in spec 1; definitions declarative | §7.2 row 1; F14, F15, F18, F23, F24; REQ-POS-1206, REQ-POS-1214 | answered |
| OL-107 | No enterprise search/RAG index; retrieval integrates as tools or context | §7.2 row 2; F19, F21, F27; REQ-POS-1209 | answered |
| OL-013 | Discovered projects | §10 | answered (5 projects) |
| Depth | Code-audit slice tables for LangGraph (Py+JS) and MAF Workflows; screen rows for 12 pinned platforms plus 2 moved; docs-level rows for 4 unpinned | §2.2, §3.2, §4.1–§4.11, §5 | answered (18 of 18 code-audit slices examined) |

## What I did not examine

- **LangGraph Python server (`langgraph-api`, `langgraph-runtime-inmem`) and LangSmith.** Outside the repo or closed. Disposition: out of scope (not in the pin; closed product).
- **LangChain `create_agent` and middleware.** Not pinned. Disposition: deferred to P5's existing coverage and to K1/K2 if a harness comparison needs it.
- **LangGraph default `durability` value and the functional API's `@task` reapply path.** Disposition: observation obligation OBS-P10-001 (R1/R3).
- **LangGraph Python supervisor and swarm packages.** Outside the repo. Disposition: out of scope (P10 reads JS supervisor only).
- **Cross-commit diffs against release tags for every pinned repo.** Forbidden by the shared partial-clone rule. Disposition: claims describe the pins; shipped status is not checked (stated in each header); X5 delta-check covers drift.
- **MAF .NET workflow runtime (`dotnet/src/Microsoft.Agents.AI.Workflows*`).** Disposition: deferred to W2.
- **MAF A2A protocol revision negotiated by `a2a-sdk>=1.0.0,<2`.** Disposition: observation obligation OBS-P10-006 (H2).
- **`llama-index-workflows` (now `run-llama/llama-agents`) engine.** Not pinned. Disposition: deferred to W2 (discovery row in §10).
- **ADK TS `node_runner.ts` and session services; ADK Python `workflow/` runtime.** Disposition: observation obligation OBS-P10-002 (W2).
- **Strands TS loop, context manager, tools, telemetry and multi-agent code.** Disposition: deferred to owners per §4.0; P12 may deepen if Strands becomes a hosting target.
- **Inkeep introspection and generator modules; agents-api runtime.** Disposition: out of scope (licence makes Inkeep positioning-only; no further reading warranted).
- **Dify workflow engine (`api/core/workflow/`) and whether agent nodes use `dify-agent`.** Disposition: out of scope (non-OSI, ignore stance).
- **Botpress ADK source.** None exists at the pin. Disposition: out of scope (docs-only).
- **Onyx MCP server code (`auth.py`, `api.py`) and index code.** Disposition: deferred to K3/S7 if Onyx becomes the reference retrieval integration.
- **Typesense server internals.** Disposition: out of scope (no agent surface).
- **DSPy, AutoGen, AG2, smolagents, Agno code.** Not cloned by instruction. Disposition: out of scope for P10; Agno governance of hosted harnesses is observation obligation OBS-P10-003 (P12/H1).
- **"Future of Flowise" discussion, Langflow and n8n docs beyond READMEs.** Disposition: out of scope (ignore stances; non-goal evidence only); X5 tracks Flowise's archive and any successor (OBS-P10-005).
- **Two-way visual/code sync on a declarative document in any OSI project.** None found in this screen. Disposition: observation obligation OBS-P10-004 (K7/U3).

## Open questions

1. **Landscape corrections from P10 (operator; proposed §Q row, id to be assigned).** Under the Q-29/Q-31/Q-36 practice, should a dated addendum record these corrections to `docs/0_landscape_and_scope.md`? (a) §2.1 LlamaIndex: "agent 'inbox', triggers" is a stated direction in a February 2026 essay, not a shipped feature; the company's focus moved to LlamaParse and the OSS Workflows engine is a separate package (F19, F20). (b) §2.1 Inkeep licence "Other" is ELv2 plus supplemental terms that forbid Agent-Builder use (§4.6). (c) §2.1 Botpress "TS · MIT (platform hosted)": the ADK repo has no source or licence; only the integrations repo is MIT (F26). (d) §2 L6 "AutoGen/AG2": AutoGen is archived by its README (the forge flag is still false) and AG2 is a separate project with a new architecture (F29). (e) §2 L7: Flowise is archived (§7.1). (f) §2.1 MAF: still no TypeScript, but Go is now a sibling language (§3.1). (g) §4 overlap matrix lacks Agno, which hosts Claude and Codex (F30). Options as proposed: dated addendum now; defer to X5; no change. None of these findings has been spot-checked.
2. **Add Agno to the positioning set with a manifest pin? (coordinator or P12).** F30 rests on documentation only. P12 can decide whether the G1 readout needs a code-level check (OBS-P10-003).
3. **Bounded Q-13 recommendation (P12).** §7.2 supplies the evidence P12 needs for its Q-13 recommendation (builder later, declarative now, with the sharper wording). No operator decision is needed from P10.

## Spec requirements emitted

- REQ-POS-1200 — `workflows` records each step boundary (superstep or dynamic step) as a ledger event with typed exits (completed, budget exhausted, interrupted, drained, failed), supports both static graphs and code-driven dynamic steps over the same events, and a run that configured durability fails the step or records an explicit degraded-durability event when its record cannot be written · fixture-verified · C1 · F1, F11, F22
- REQ-POS-1201 — Workflow runs and their nested children share one multi-dimensional budget (tokens, cost, wall clock, steps) checked at step boundaries; a step count is never the only bound, and default limits are declared once and identical across language bindings · fixture-verified · C1 · F2, F9, F16
- REQ-POS-1202 — Human input and approvals inside workflows are typed request/response events keyed by request id, recorded on the ledger and answered without re-executing user code; definition validation fails if a request type has no handler · fixture-verified · C1 · F3, F13
- REQ-POS-1203 — Each node or tool completion inside a workflow is recorded durably when it happens, under an id derived deterministically from run, step and node, so resume reapplies finished work and reruns only unfinished work · fixture-verified · C1 · F4
- REQ-POS-1204 — Ledger and checkpoint decoding is data-only by default: only a closed, versioned set of types is revived, and widening it requires explicit configuration recorded on the run · fixture-verified · C0 · F5, F12
- REQ-POS-1205 — Every workflow run records its definition id and content hash and the ledger envelope version; resuming across a changed definition requires an explicit, recorded migration, and envelope evolution adds fields through an open extension area rather than breaking readers · fixture-verified · C1 · F12, F22
- REQ-POS-1206 — Agent and workflow definitions are versioned declarative documents with a published schema, statically validated (step input/output types, duplicates, reachability, handler coverage) by a pure function before any run; the code-first SDK compiles to the same document and the document round-trips losslessly · fixture-verified · C1 · F14, F15, F18, F21, F24
- REQ-POS-1207 — A workflow implements the `Participant` contract, so it can run as a subagent and be exposed through `expose` over ACP, A2A or AG-UI like a native agent · engineered · C2 · F10, F17
- REQ-POS-1208 — Every `ledger` storage adapter and every retrieval adapter passes a shared `testkit` conformance suite with required capabilities and auto-detected extended capabilities · fixture-verified · C0 (ledger storage), C1 (retrieval) · F4, F21
- REQ-POS-1209 — Heniochos ships no search or RAG index; retrieval systems integrate as MCP or tool/context sources, called with credentials scoped to the run's principal, with the scope and source recorded on the ledger · fixture-verified · C1 · F19, F27
- REQ-POS-1210 — Each hosting adapter declares its fidelity limits (workspace preservation, conversation recovery, whether approvals, budgets and traces reach the participant) and the declaration is recorded on each hosted run · engineered · C1 · F30
- REQ-POS-1211 — Trace export maps workflow step, edge and request events to OTel GenAI semantic conventions where they exist, documents any extension names, and keeps content capture off by default for workflow spans · fixture-verified · C1 · F8, F17
- REQ-POS-1212 — Every optimiser proposal records the optimiser package, version and proposer configuration, and an optimiser upgrade is treated as an experimental factor rather than a silent dependency change · engineered · C2 · F28
- REQ-POS-1213 — Long-running runs can be started by non-chat triggers, and the ledger answers "which runs are suspended on human input, with which pending requests" as a query that `web` can list; spec 1 builds no separate inbox product · engineered · C2 · F13, F20
- REQ-POS-1214 — Spec 1 ships no visual builder; any later editor writes only the declarative definition document through local endpoints that are absent in headless deployments and rejects keys that could execute code · engineered · C3 · F23, F24
- REQ-POS-1215 — No usage telemetry leaves the host unless the operator opts in, and the opt-in scope is documented · engineered · C0 · F18

## Proposed register entries

**sources.csv**
```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-P10-001,https://github.com/langchain-ai/langgraph,LangGraph Python monorepo (code audit),LangChain Inc.,2026-10-21T17:29:38Z,langchain-ai/langgraph@a24fc97778fca67cfac4cd3fc63e508ee1d29f59,inspected-code,"A2 PIN-031; langgraph 1.2.16 / checkpoint 4.3.0; shipped status vs tag 1.2.16 not checked (partial clone); langgraph-api server outside repo"
SRC-P10-002,https://github.com/langchain-ai/langgraphjs,LangGraph JS monorepo (code audit),LangChain Inc.,2026-10-21T17:29:11Z,langchain-ai/langgraphjs@e0d15d6cab4a2356cffc3ad2aacbaabf63612c4c,inspected-code,"A2 PIN-032; @langchain/langgraph 1.5.1; shipped status vs tag not checked"
SRC-P10-003,https://github.com/microsoft/agent-framework,Microsoft Agent Framework (Workflows code audit),Microsoft Corporation,2026-10-21T17:35:29Z,microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172,inspected-code,"A2 PIN-015 (same pin as P5 Harness); Python workflows only; .NET workflows not read"
SRC-P10-004,https://github.com/crewAIInc/crewAI,CrewAI (screen),crewAI Inc.,2026-10-21T17:38:25Z,crewAIInc/crewAI@a8877f0cdfbca4fc4b95e3ce54aaa69aafca7688,official-docs,"A2 PIN-033; README plus flow_definition.py and persistence base only"
SRC-P10-005,https://github.com/run-llama/llama_index,LlamaIndex Python (screen),LlamaIndex Inc.,2026-10-21T17:39:29Z,run-llama/llama_index@619d74664e8404612038bc15a1a40c686037277c,official-docs,"A2 PIN-034; Workflows engine is the external llama-index-workflows package (not read)"
SRC-P10-006,gh api repos/run-llama/LlamaIndexTS/contents/README.md?ref=ba24377def1b,LlamaIndexTS README at pin (moved),LlamaIndex Inc.,2026-10-21T17:44:19Z,run-llama/LlamaIndexTS@ba24377def1b056f7eae066247e9ae1230509164,official-docs,"A2 PIN-035 moved; archived; deprecation notice; not cloned"
SRC-P10-007,https://github.com/deepset-ai/haystack,Haystack (screen),deepset GmbH,2026-10-21T17:39:54Z,deepset-ai/haystack@68c782c5085b94192bbe4cb249d3a927c6e66e1b,official-docs,"A2 PIN-036; 3.5.0-rc0 line; README AGENTS.md pipeline base and breakpoint only"
SRC-P10-008,https://github.com/google/adk-js,Google ADK TypeScript (screen),Google LLC,2026-10-21T17:42:16Z,google/adk-js@df491a96e70c33061aa7aa715ced4f884efa89bb,official-docs,"A2 PIN-037; workflow.ts and rehydration utils read; node runner not read"
SRC-P10-009,https://github.com/google/adk-python,Google ADK Python (screen),Google LLC,2026-10-21T17:42:16Z,google/adk-python@81311b7abd542a5073cd1b9313c0babc61a0e0ea,official-docs,"A2 PIN-038; README and layout only"
SRC-P10-010,https://github.com/strands-agents/harness-sdk,Strands Harness SDK monorepo incl. strands-ts (screen),Amazon Web Services,2026-10-21T17:44:19Z,strands-agents/harness-sdk@0a99337e2793e84708d1612c33ccacce66a938f5,official-docs,"A2 PIN-040; READMEs and sandbox default read; PIN-039 sdk-typescript README read via gh api (archived; moved notice)"
SRC-P10-011,https://github.com/inkeep/agents,Inkeep Agents (screen; positioning only),Inkeep Inc.,2026-10-21T17:44:19Z,inkeep/agents@54b65a0acee93f15d03ea8357df910cec364ca9b,official-docs,"A2 PIN-041; ELv2 plus Supplemental Terms (no Agent Builder use); licence files and pull-v4 merge modules read; nothing copied"
SRC-P10-012,https://github.com/langgenius/dify,Dify (screen),LangGenius Inc.,2026-10-21T17:45:30Z,langgenius/dify@e7c2c6fad5ac08364b51578da676a98469edd97f,official-docs,"A2 PIN-042; modified Apache-2.0 (non-OSI); README LICENSE dify-agent manifests only"
SRC-P10-013,https://github.com/botpress/adk,Botpress ADK repo (README and examples only),Botpress Technologies Inc.,2026-10-21T17:46:35Z,botpress/adk@4b914e8eae1c1926d08013c26407aa799bbabe6d,official-docs,"A2 PIN-043; no source and no licence in repo; binaries released separately"
SRC-P10-014,https://github.com/botpress/botpress,Botpress Cloud integrations and devtools (screen),Botpress Technologies Inc.,2026-10-21T17:46:35Z,botpress/botpress@4dbedde32c5947f2646a03f80421cfd786b8bcd9,official-docs,"A2 PIN-044; readme.md and listings only; v12 lives in botpress/v12"
SRC-P10-015,https://github.com/onyx-dot-app/onyx,Onyx (screen),DanswerAI Inc.,2026-10-21T17:47:40Z,onyx-dot-app/onyx@79088479c7003caf84b684c90856fd125b7c7a1d,official-docs,"A2 PIN-045; MIT outside ee/ dirs; Onyx Enterprise License in ee/; MCP server README only"
SRC-P10-016,https://github.com/typesense/typesense,Typesense (screen),Typesense Inc.,2026-10-21T17:48:05Z,typesense/typesense@a9d9b6905893110acd2186d94d07ea98878e55d5,official-docs,"A2 PIN-046; GPL-3.0 server; README only"
SRC-P10-017,https://adk.dev/2.0/,Welcome to ADK 2.0,Google LLC,2026-10-21T17:42:05Z,page undated (GA dates listed per language),official-docs,"Saved under docs/planning/work/P10/fetched/adk_2.0.md"
SRC-P10-018,https://adk.dev/visual-builder/,Use the Visual Builder (ADK),Google LLC,2026-10-21T17:42:16Z,page undated (Python v1.18.0 experimental),official-docs,"Saved as adk_visual_builder.md"
SRC-P10-019,https://developers.llamaindex.ai/python/llamaagents/overview/,LlamaAgents overview,LlamaIndex Inc.,2026-10-21T17:39:01Z,page undated,official-docs,"Stamp is the clock read immediately after the fetch"
SRC-P10-020,https://www.llamaindex.ai/blog/long-horizon-document-agents,Long Horizon Document Agents,LlamaIndex Inc. (Jerry Liu),2026-10-21T17:39:23Z,dated 2026-02-12,vendor-claim,"Vision essay; stamp is the clock read immediately after the fetch"
SRC-P10-021,https://botpress.com/docs/adk/releases/06-15-26/,Botpress ADK 2.0 release notes,Botpress Technologies Inc.,2026-10-21T17:46:35Z,ADK v2.0.0 (2026-06-15),vendor-claim,"No source available to verify"
SRC-P10-022,https://docs.agno.com/use-cases/harnesses-as-a-service,Claude and Codex as Services (Agno),Agno Inc.,2026-10-21T17:50:49Z,page undated,vendor-claim,"Raw HTML saved 2026-10-21T17:51:01Z; no code read"
SRC-P10-023,https://docs.agno.com/agent-platform/overview,Multi-Agent Platform overview (Agno),Agno Inc.,2026-10-21T17:50:44Z,page undated,vendor-claim,"Raw HTML saved 2026-10-21T17:51:01Z"
SRC-P10-024,https://github.com/stanfordnlp/dspy,DSPy README at HEAD and release notes,Stanford NLP,2026-10-21T17:49:41Z,stanfordnlp/dspy@661b2f1a25218f3b44aa125384d11d5508316ecb,official-docs,"Docs-level only; latest release 3.4.1; not cloned"
SRC-P10-025,https://github.com/microsoft/autogen,AutoGen README at HEAD,Microsoft Corporation,2026-10-21T17:49:28Z,microsoft/autogen@004749e6b7102c8fd317b9b1499ce5807223c278,official-docs,"README says archived; forge archived false; code MIT docs CC-BY-4.0; not cloned"
SRC-P10-026,https://github.com/ag2ai/ag2,AG2 README at HEAD,AG2AI,2026-10-21T17:49:29Z,ag2ai/ag2@b4c5b53c6817ef3d30eef56710fd6946dbe7d07a,official-docs,"Docs-level only; latest release v1.2.0; not cloned"
SRC-P10-027,https://github.com/huggingface/smolagents,smolagents README at HEAD,Hugging Face,2026-10-21T17:49:30Z,huggingface/smolagents@96f33faaf028479119ec8d34507b47694cf14e34,official-docs,"Docs-level only; latest release v1.26.0; not cloned"
SRC-P10-028,https://github.com/agno-agi/agno,Agno README at HEAD,Agno Inc.,2026-10-21T17:49:31Z,agno-agi/agno@7a4febfa9de7a6c1f5e420fad88e4e8db956aef4,official-docs,"Docs-level only; latest release v3.1.8; not cloned"
SRC-P10-029,https://github.com/FlowiseAI/Flowise,Flowise README at HEAD and forge metadata,FlowiseAI,2026-10-21T17:52:42Z,FlowiseAI/Flowise@9291856d1ea4a4ceea9f8fef8ce14f4f6c81e8eb,official-docs,"Archived; README archive notice; non-goal evidence only"
SRC-P10-030,https://github.com/langflow-ai/langflow,Langflow README at HEAD,Langflow,2026-10-21T17:52:42Z,langflow-ai/langflow@3ec974b7ee82d1c1ca630e68547edbde5c64a8a9,official-docs,"MIT; non-goal evidence only"
SRC-P10-031,https://github.com/n8n-io/n8n,n8n README at HEAD,n8n GmbH,2026-10-21T17:52:42Z,n8n-io/n8n@58f11bf0cf5e384efa7f6818fc940ff5ed8200a9,official-docs,"Sustainable Use License plus Enterprise License (non-OSI); non-goal evidence only"
SRC-P10-032,gh api repos/langchain-ai/agent-inbox,LangChain Agent Inbox forge metadata,LangChain Inc.,2026-10-21T17:39:23Z,langchain-ai/agent-inbox@f1616f3e7998e7e4fd574545b9558554d88d9c49,official-docs,"Archived; MIT; metadata only"
SRC-P10-033,gh api repos/<owner>/<repo> (4 repos; see P10 note §10),Discovery probe forge metadata,GitHub,2026-10-21T17:53:08Z,HEAD SHAs listed in P10 §10,official-docs,"Metadata only; self-descriptions are vendor-claim"
SRC-P10-034,gh api repos/<owner>/<repo> and releases/latest (22 repos),Forge probe for all P10 repos,GitHub,2026-10-21T17:24:45Z,see docs/planning/work/P10/fetched/repo_*.json and rel_*.json,official-docs,"Release and archived flags at probe; HEADs for unpinned repos at 2026-10-21T17:24:57Z"
```

**findings.csv**
```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P10-001,P10,major,"LangGraph, MAF Workflows and ADK 2.0 independently converge on graph/superstep workflow runtimes with step-boundary records; each also ships imperative dynamic workflows",open,"Workflows should be ledger step events supporting static and dynamic shapes (F1, F11, F22)","W2 design; REQ-POS-1200",docs/research/P10_orchestration_platform_screen.md#F1
FND-P10-002,P10,major,"LangGraph interrupt() re-executes the whole node on resume; MAF delivers typed id-keyed responses to a handler without re-execution",open,"HITL must suspend at an effect boundary, not replay user code (F3, F13)","S7/R3/W2 design; REQ-POS-1202",docs/research/P10_orchestration_platform_screen.md#F3
FND-P10-003,P10,major,"LangGraph Python checkpoint deserialisation is permissive by default (code execution if the DB is attacker-writable); LangGraph JS and MAF decode closed type sets",open,"Ledger decode must be data-only by default (F5, F12)","R1/S3 design; REQ-POS-1204",docs/research/P10_orchestration_platform_screen.md#F5
FND-P10-004,P10,major,"Visual/code: Inkeep's two-way sync needs a canonical store plus AST merge under a licence barring Agent Builders; ADK's builder is experimental and one-way; MAF, CrewAI and Haystack ship declarative documents without builders",open,"OL-106 survives with sharper wording: declarative document as source of truth (F14, F15, F18, F21, F23, F24)","K7 compose; P12 Q-13 readout; REQ-POS-1206, REQ-POS-1214",docs/research/P10_orchestration_platform_screen.md#F24
FND-P10-005,P10,major,"Agno's AgentOS hosts Claude and Codex harnesses as services beside native agents (documentation only)",open,"Hosting is no longer a differentiator by itself; governed hosting with declared fidelity is (F30)","H1 design; P12 overlap matrix; REQ-POS-1210",docs/research/P10_orchestration_platform_screen.md#F30
FND-P10-006,P10,major,"Licence boundaries: Inkeep ELv2 plus no-Agent-Builder terms; Dify modified Apache (no multi-tenant); Onyx ee/ Enterprise License; Botpress ADK no source or licence",open,"These are positioning-only; never dependencies; nothing copied (§4.6, §4.8, §4.10, §4.9)","L3 dependency policy; P12",docs/research/P10_orchestration_platform_screen.md#46-inkeep-agents
FND-P10-007,P10,minor,"Landscape corrections: LlamaIndex agent inbox is a vision essay and focus moved to LlamaParse; Inkeep and Botpress licence cells wrong; AutoGen archived; Flowise archived; MAF adds Go; Agno missing from overlap matrix",open,"Operator decision on a dated addendum (Open question 1)","landscape addendum via proposed §Q row",docs/research/P10_orchestration_platform_screen.md#open-questions
FND-P10-008,P10,minor,"Dify's new agent runtime embeds Pydantic AI and pydantic-ai-harness",open,"Platforms are an adopter class for standalone harness parts (F25)","K1/U1 standalone-adoption stories",docs/research/P10_orchestration_platform_screen.md#F25
FND-P10-009,P10,minor,"LangGraph JS at PIN-032 ships DeltaChannel (beta); LangGraph Python default recursion limit is 10007 vs JS 25",open,"Input to OBS-P5-b and to budget defaults (F2, F6)","R1 prior art; T3 budget; REQ-POS-1201",docs/research/P10_orchestration_platform_screen.md#F6
FND-P10-010,P10,minor,"MAF Workflows logs and continues when a checkpoint write fails; restore refuses any changed graph signature",open,"Durable runs need degraded-durability events and recorded definition migrations (F11, F12)","R1/W2 design; REQ-POS-1200, REQ-POS-1205",docs/research/P10_orchestration_platform_screen.md#F11
FND-P10-011,P10,minor,"Onyx exposes its index via MCP with delegated, read:search-scoped, short-lived user credentials (documentation)",open,"Retrieval integration requires principal-scoped credentials recorded on the ledger (F27)","S7/S4 design; REQ-POS-1209",docs/research/P10_orchestration_platform_screen.md#F27
```

**observation-obligations.csv**
```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P10-001,"What is LangGraph's default durability mode at PIN-031, and does the functional API's @task reapply stored results instead of re-running on resume?",R1,When R1 starts,"Code read of pregel/main.py durability default and the _reapplies_pending_writes path at PIN-031",F1 and F3 counter-evidence; REQ-POS-1202,docs/research/R1_*.md,open
OBS-P10-002,"Has ADK TS completed graph-workflow replay and checkpointing (the 'Phase 5' work) with a deterministic ordering barrier for parallel nodes?",W2,When W2 starts,"Code read of core/src/workflow/node_runner.ts and rehydration utils at PIN-037 or a superseding pin",F22; REQ-POS-1205,docs/design/W2_*.md,open
OBS-P10-003,"Do hosted Claude and Codex harnesses in Agno AgentOS share Agno's approval, budget and trace model, or only its storage and API?",P12,Before the G1 readout,"Code read of agno-agi/agno at a pinned SHA (agent-os multi-framework modules) or official docs that state it",F30; positioning claim on hosting,docs/research/P12_*.md,open
OBS-P10-004,"Has any OSI-licensed project shipped two-way visual/code sync over a declarative definition document?",K7,When K7 starts,"Forge and docs check of Langflow, ADK, MAF DevUI and new entrants",REQ-POS-1206; REQ-POS-1214,docs/design/K7_*.md,open
OBS-P10-005,"Have Flowise (archived), AutoGen (README-archived, forge flag false), Botpress ADK (no source) or llama-index-workflows (renamed to llama-agents) changed status?",X5,After wave 3 and before O1,"delta-check over the P10 repos with a disposition per row of §6 and §7.1",Stances in §6,docs/research/X5_risks_landscape_delta.md,open
OBS-P10-006,"Which A2A protocol revision does MAF hosting-a2a negotiate through a2a-sdk>=1.0.0,<2, and does it accept the A2A v1.0.1 pin?",H2,When H2 starts,"Read of the a2a-sdk supported-version constants at the version locked by MAF at PIN-015",F17; REQ-POS-1207,docs/design/H2_*.md,open
```

**resource-log.csv**
```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
P10,elapsed_minutes,35,,actual,"P10 worker wall clock from 2026-10-21T17:23:03Z (brief read) to note completion and passing checks at 2026-10-21T17:58:20Z (progress.md), including writing",2026-10-21T17:58:20Z
P10,inference_usd,,USD,not-measured,"P10 worker session; no paid API calls; host inference not metered; blank is unknown never zero",2026-10-21T17:58:20Z
```
