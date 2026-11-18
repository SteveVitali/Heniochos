# P5 — Audit batteries harness libraries: Pydantic AI Harness, Deep Agents (JS), MAF Harness

**Stream:** P · **Kind:** research
**Researched:** 2026-10-21
**Author:** P5 recovery worker (wave 1; the first P5 worker crashed while writing, so every citation here was re-read by this worker)
**Ledger rows covered:** P5
**Allocated REQ range:** REQ-POS-500 … REQ-POS-599
**Pins:** pydantic/pydantic-ai@1935d2890277761d3d406c44ba4b2e8da808b23f (clone `~/heniochos-audits/pydantic__pydantic-ai`, A2 PIN-011; Pydantic AI Harness lives at `src/pydantic_ai_harness/`; 28 commits after release tag `v2.58.0`) · pydantic/pydantic-ai-harness@4399efacd4755ff6feccc727d3180a97428e76cf (A2 PIN-012, status `moved`, archived; not cloned, not read beyond forge metadata) · langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690 (clone `~/heniochos-audits/langchain-ai__deepagentsjs`, A2 PIN-013) · langchain-ai/deepagents@ac8d8e942a46bbc8e1f078fcb6b8d6393534abe2 (clone `~/heniochos-audits/langchain-ai__deepagents`, A2 PIN-014, screen for Python parity) · microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172 (clone `~/heniochos-audits/microsoft__agent-framework`, A2 PIN-015) · web: https://pydantic.dev/docs/ai/harness (2026-10-21T00:35:41Z), https://learn.microsoft.com/en-us/agent-framework/concepts/harness (stamp in §4) · standards per `docs/research/A2_artifacts/standards-pins.csv`
**Confidence overall:** medium-high. Every material claim is a static read at the A2 pins, re-read by the recovery worker, with shipped-behaviour checks against `v2.58.0`, `deepagents@1.15.1` and `python-1.22.0`. Nothing was built or run. Eleven of 27 slices are partial, mostly where behaviour lives in upstream LangChain/LangGraph or protocol SDKs that were not read. The Python Deep Agents repo was screened, not audited.

## 0. Scope and method

- **Projects.** Three "batteries" harness libraries: Pydantic AI Harness (Python), Deep Agents JS (TypeScript; the Python sibling screened for parity) and the Microsoft Agent Framework (MAF) Harness (Python and .NET). Each is a library that composes a coding- or research-capable agent out of smaller parts on top of a general agent framework, which is the closest public analogue to the Heniochos "library of parts" thesis (A3 §5).
- **Method.** Static reading at the A2 pins. Nothing was built or run. One read-only search subagent per project (Q-32), each given the standing rules (read-only, no writes, cite only lines read, confidentiality, compact locators only). Every citation in this note was re-read by this worker after the subagent returned; subagent output was used only as a map. The crashed worker's `progress.md` heartbeats were used as a map of which slices and files mattered and are not evidence.
- **Recovery.** The first P5 worker finished its reads (2026-10-21T00:02:42Z–00:17:42Z) but crashed before writing anything except a skeleton. This note was written section by section by the recovery worker, starting 2026-10-21T00:31:24Z. The `Retrieved` windows below are the recovery worker's own heartbeat windows (Q-30).
- **Minutes.** Per-slice minutes are apportioned from the recovery worker's heartbeats in `docs/planning/work/P5/progress.md`; reads interleave inside each window, so figures are estimates to the nearest tenth of a minute. Writing time is excluded. The crashed worker's earlier pass is reported separately in the resource log and not counted in slice minutes, because nothing from it is cited without a re-read.

## 1. Answers in brief

- **Composition (brief Q2).** Pydantic AI Harness has one primitive, the capability: a middleware layer that can carry instructions, settings, tools, hooks and a workspace, with declared ordering constraints and identity-based merging. `Coder` and `Researcher` are `CombinedCapability` lists of 8–10 ordinary capabilities that a user can rebuild piece by piece. The public catalogue is about 55 classes; the docs say "30+" and "50+" on the same page (F1, F2).
- **Workspaces and durability (brief Q2).** Workspaces are a frozen structural protocol with explicit lifecycle rules, and harness capabilities fail at run start rather than default to the host (F4). Durable engines plug in as one innermost capability over a declarative engine spec: Temporal, DBOS and Prefect in core, Absurd, pgtask and AWS Lambda in the harness (F5). Separately, `StepPersistence` keeps an append-only step log with a tool-effect ledger that marks crash-interrupted effects as unknown (F6).
- **Deep Agents JS (brief Q3).** `createDeepAgent` is a fixed, named middleware stack over LangChain `createAgent`, bounded only by a recursion limit; the todo list and detailed prompt are no longer defaults (F14). Harness profiles are a provider/model registry that can rewrite prompts, tool descriptions, tool and middleware sets and the general-purpose subagent, with no provenance (F15). Async subagents are remote Agent Protocol runs (F17). Backends separate file-only from execution-capable storage, and the default has no shell (F18). ContextHub persists files as LangSmith Hub commits with intent replay on conflict (F19). **DeltaChannel is Python-only** (F20). The JS and Python feature sets are compared in §3.4.
- **MAF Harness (brief Q4).** A factory composes ordered context providers (history, compaction, todos, plan/execute modes, file memory, optional file access, skills, background agents, shell) and ordered middleware (tool approval outermost, optional outer loop, message injection) over a chat pipeline with per-model-call persistence (F27). Its best transferable patterns are approval-response binding with auto-rejection (F29), wall-clock budgets that count approval waits (F28), two-phase compaction (F32), locked-down Docker shell defaults (F34) and content-off telemetry with an explicit semconv choice (F35). Modes change prompts only (F30).
- **Vertical slices (brief Q1).** Slice tables are in §2.2, §3.2 and §4.2. Eleven of the 27 slices are `partial(timebox: …)`, each with the unread files listed. No slice was `n/a`.
- **Stance.** Compete with all three as harness libraries. Host each as a participant. Integrate at protocol edges (ACP, A2A, Agent Protocol, MCP hosting, OTel). The steal / avoid / integrate list is §6. Requirements are REQ-POS-500 … REQ-POS-522.

## 2. Pydantic AI Harness dossier

### 2.1 Dossier header

- **Repo / pin:** pydantic/pydantic-ai@1935d2890277 (commit 2026-10-20T19:18:49Z). The harness is the `pydantic-ai-harness` package in `src/pydantic_ai_harness/`; its base primitives (capability, workspace, durable execution, usage limits) live in `pydantic_ai_slim/` in the same repo. The standalone `pydantic/pydantic-ai-harness` repo is archived (forge `archived: true`, last push 2026-10-02T23:31:33Z, MIT; `gh api repos/pydantic/pydantic-ai-harness` at 2026-10-21T00:35:33Z), which matches the A2 `moved` status (PIN-012).
- **Release against pin:** latest release `v2.58.0` (2026-10-20T04:58:32Z; `gh api repos/pydantic/pydantic-ai/releases/latest` at 2026-10-21T00:35:34Z), 28 commits before the pin. A `git diff v2.58.0 HEAD` over every file cited below changed only three of them materially: `SpendLimits` incomplete-usage handling, the `SubAgents` roster being appended on change rather than rewritten, and `UsageLimits` handling of unmeasured requests. Those three behaviours are marked `unreleased at pin` where cited; everything else cited is shipped in `v2.58.0`.
- **Versioning:** the harness stays on 0.x and tracks Pydantic AI's minor and patch (`pydantic-ai 2.51.0 ships pydantic-ai-harness 0.51.0`) (pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pyproject.toml#L8-L11).
- **Licence boundary:** MIT throughout (pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pyproject.toml#L22-L28). No source-available directories found.
- **Built or run:** nothing. Static reading only. No paid calls.
- **Shape:** 60 capability directories under `src/pydantic_ai_harness/pydantic_ai_harness/` (local-measurement: `ls -d */ | grep -v '^_\|experimental\|docs\|context/\|\.agents' | wc -l` → 60 at 2026-10-21T00:33Z), re-exported lazily from one `__init__.py` (pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/__init__.py#L7-L46 and #L47-L76).

### 2.2 Slice table (Pydantic AI Harness)

Read windows: orientation 00:31:24Z–00:32:21Z; composition, loop, context, tools and permissions 00:32:21Z–00:34:21Z; persistence, extension, observability, multi-agent and protocols 00:34:21Z–00:35:52Z (progress.md). Minutes are apportioned within each window.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | Typed graph (`UserPromptNode` → `ModelRequestNode` → `CallToolsNode`); `request_limit` checked at step start before any wrapper; token and cost limits after each response (F3) | `pydantic_ai_slim/pydantic_ai/usage.py#L505-L534`; `_agent_graph.py#L1942-L1944` | `request_limit=50`; tokens, tool calls and cost unbounded | K1, `budget` · steal the check-before-wrapper rule; avoid a step-only default | 0.4 |
| context/compaction | examined | Compaction is a capability family: zero-cost tool-result clearing, tiered escalation, summarising; pins and receipts preserve state (F7) | `compaction/_clear_tool_results.py#L30-L56`, `#L58-L109`; `_tiered_compaction.py#L30-L72`; `_pinning.py#L1-L25` | Coder clears tool results at 0.7 of window; fallback window 200,000 | K2, `context` · steal tiers, pins and receipts | 0.4 |
| tools/ACI | partial(timebox: MCP negotiated revision not traced; it is delegated to the `fastmcp-slim` client, whose source was not read) | JSON repair before schema validation; exact-unique atomic edits; output bands spill then truncate (F8) | `repair_tool_arguments/_capability.py#L15-L30`; `filesystem/_toolset.py#L470-L485`; `tool_output_limits/_capability.py#L53-L78` | spill over 10,000 chars; Coder truncates at 64,000 | K3, `tools` · steal repair-then-validate and spill handles | 0.4 |
| permissions/sandbox | examined | Approval is deferred-tool control flow; a reviewer model may approve but never deny; `Shell` is explicitly not a boundary; bubblewrap denies network by default (F9) | `toolsets/approval_required.py#L16-L32`; `_deferred.py#L28-L52`; `approval_reviewer/_capability.py#L69-L99`; `shell/_capability.py#L20-L65` | no sandbox unless attached; Coder disables the command denylist | S1, S3, S7, `authority` · steal approve-only reviewer; avoid unrestricted Coder default | 0.4 |
| persistence/events | examined | Durability is a capability over a declarative engine spec (Temporal, DBOS, Prefect in core; Absurd, pgtask, AWS Lambda in harness); `StepPersistence` adds an append-only step log with a tool-effect ledger (F5, F6) | `durable_exec/_base.py#L287-L314`; `durable_exec/_workspace.py#L1-L12`; `step_persistence/_capability.py#L49-L90` | no durability unless attached; in-memory step store | R1, R3, R6, `effects` · steal the `started` effect record and engine-spec seam | 0.4 |
| extension surface | examined | Everything is a capability: id-merge, middleware ordering, YAML/JSON specs, deferred loading; Agent Skills load as deferred capabilities; runtime-authored capabilities take effect next run (F1, F2) | `capabilities/abstract.py#L178-L202`, `#L243-L304`; `skills/_capability.py#L64-L79`; `capability_creation/_capability.py#L24-L31` | skills hidden until `load_capability` | `compose`, K5, S6 · steal ordering constraints and deferred loading | 0.3 |
| observability/eval hooks | partial(timebox: semconv revision string not located in code; `pydantic_evals` dataset and reporting modules not read) | OTel data format v5 by default (GenAI message attributes; deferrals are not errors); content on by default; `OnlineEvaluation` runs evaluators after each run (F10) | `models/instrumented.py#L84-L100`, `#L116-L143`; `_instrumentation.py#L41-L41`; `pydantic_evals/online_capability.py#L52-L66` | `include_content=True` | T1, E1 · steal "deferral is not an error"; avoid content-on default | 0.3 |
| multi-agent | examined | `delegate_task` starts a fresh isolated run; parent usage shared so limits span the tree; depth 3 (F11) | `subagents/_capability.py#L73-L122`, `#L195-L197`; `subagents/_toolset.py#L58-L58` | `forward_usage=True`; `max_depth=3` | W1, `subagents` · steal shared-usage tree budget; add attenuated authority | 0.3 |
| protocols | partial(timebox: MCP revision not traced, see tools/ACI; AG-UI adapter code not read beyond the extra) | ACP agent role (experimental) echoes any client version in range; AG-UI and Vercel AI UI adapters; A2A moved out to `datalayer/fasta2a` (F12) | `experimental/acp/_adapter.py#L343-L364`; `pydantic_ai_slim/pyproject.toml#L139-L152`; `docs/navigation.yml#L1568-L1573` | ACP `<0.12` SDK | H2, `expose` · integrate ACP fixtures; avoid silent version fallback | 0.3 |

Orientation took about 1.0 minute (layout, package graph, licence, release against pin).

### 2.3 Findings (Pydantic AI Harness)

### F1 — One primitive: a capability is a middleware layer, and Coder and Researcher are ordered lists of capabilities

**Claim:** Every harness feature, including the complete Coder and Researcher agents, is an `AbstractCapability`; a `CombinedCapability` topologically sorts its children by declared ordering constraints and builds a middleware chain from outermost to innermost.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/capabilities/abstract.py#L178-L202 (a capability bundles instructions, model settings, tools and request/response hooks; static `get_*` collected at construction, re-extracted when `for_run` returns a replacement, `wrap_model_request` encloses each model call); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/capabilities/abstract.py#L133-L160 and #L161-L175 (`CapabilityOrdering`: `position` outermost/innermost, `wraps`, `wrapped_by`, `requires`; first in list is outermost; user order is the tiebreaker); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/capabilities/_ordering.py#L17-L36 (stable topological sort, `UserError` on missing requirement or cycle); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/capabilities/combined.py#L1008-L1021 (closures build the chain outermost to innermost); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/coder/_capability.py#L77-L102 and #L123-L158 (Coder = `RequireWorkspace`, an instructions capability, `FileSystem` with five tools, `Shell` with an empty denylist, `RepoContext`, `SubAgents(include_self=True)`, `ClearToolResults(max_fraction=0.7)`, bounded `ToolOutputLimits`, `RepairToolArguments`, default caching); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/researcher/_capability.py#L36-L72 (Researcher = `RequireWorkspace`, instructions, `WebSearch`, `WebFetch`, `SubAgents` with a researcher delegate, `ToolOutputLimits`); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/__init__.py#L7-L46 and #L47-L76 (public catalogue of about 55 capability classes). Docs (https://pydantic.dev/docs/ai/harness, fetched 2026-10-21T00:35:41Z) say "30+ of them" in the introduction and "50+ in all" in the catalogue, and that Coder and Researcher "come apart the way they went together".
**Retrieved:** 2026-10-21T00:32:21Z–2026-10-21T00:34:21Z (code); 2026-10-21T00:35:41Z (web)
**Counter-evidence:** The "30+" figure on the docs page undercounts its own catalogue and the code (about 55 exported classes); no counter-evidence to the composition model itself after reading the two compositions and the sorter.
**Implication for the spec:** This is the strongest public precedent for A3's `compose` part: one component type with declared ordering constraints (`wraps`, `wrapped_by`, `requires`, outermost/innermost tiers) and complete agents as plain lists that a user can take apart. Heniochos should adopt the ordering vocabulary and the "composition is data, the reference agent is a list" rule (REQ-POS-500), but in TypeScript and with the hook surface mapped to Heniochos seams.
**Outline delta:** CONFIRMS A3 F12 (compositions as leaves); EXTENDS landscape row *Pydantic AI harness* — the harness is now inside the pydantic-ai monorepo, and its unit is the capability, not a separate harness API.

### F2 — Capabilities are addressed by id, merge by field, serialize to specs and can load lazily; Agent Skills ride on deferred loading

**Claim:** A capability's `id` makes repeated declarations merge field-wise (later wins), YAML/JSON specs reconstruct capabilities, `defer_loading` hides a capability's tools and instructions until the model calls `load_capability`, and the `Skills` capability turns each `SKILL.md` into such a deferred capability.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/capabilities/abstract.py#L243-L271 and #L273-L304 (`id` unique per run; `defer_loading` requires a stable id; `combine` merges same-id capabilities field by field, rejects a shared id across classes, and a run-level capability overrides its agent-level namesake outright); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/capabilities/abstract.py#L198-L201 (`get_serialization_name`/`from_spec` back `Agent.from_spec`); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/skills/_capability.py#L64-L79 (skill directories read from the run's workspace at every run start; each becomes a deferred capability; bundled files neither loaded nor executed; `disable-model-invocation: true` hides a skill from the model); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/capability_creation/_capability.py#L24-L31 (the model may author a capability as code; it is validated and saved but does not take effect in the current run).
**Retrieved:** 2026-10-21T00:34:21Z–2026-10-21T00:35:52Z
**Counter-evidence:** none found after reading the base class, the Skills loader header and the capability-creation guidance. No signing or provenance for skills or authored capabilities was found in the files read (not a full search).
**Implication for the spec:** K5 and `compose` should treat skills as lazily loaded components with a catalogue entry (name, description) and a load event, not as prompt text. Model-authored components must not take effect in the run that authored them, and need S6 provenance before any later run loads them (REQ-POS-501).
**Outline delta:** EXTENDS A3 `instructions` and `trust` parts — deferred loading is the mechanism; self-authoring is a new trust case.

### F3 — The loop bounds steps by default, checks the step budget before any wrapper can answer, and leaves tokens and cost unbounded; spend limits are a brake, not a ledger

**Claim:** `UsageLimits.request_limit` defaults to 50 and is checked at the start of each step before `wrap_model_request`, token and cost limits default to `None` and are checked after each response, and the harness `SpendLimits` capability refuses the next request once a window is spent but documents that it does not keep spend under the ceiling.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/usage.py#L505-L534 (`cost_limit=None`, `request_limit=50` counting agent-loop turns not provider retries, `tool_calls_limit=None`, token limits `None`; request limit checked at step start, token limits after each response); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/_agent_graph.py#L1942-L1944 (check placed before `wrap_model_request` so a cached answer still counts); node classes at pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/_agent_graph.py#L587-L587, #L1439-L1439, #L2361-L2361; pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/spend/_capability.py#L72-L106 (per-window accrual; "a brake on a runaway loop, not an accounting ledger"; concurrent runs can each pass the check; durable operations replay counters under a durability capability; in-memory store loses counters with the process).
**Retrieved:** 2026-10-21T00:32:21Z–2026-10-21T00:34:21Z
**Counter-evidence:** The `SpendLimits` incomplete-usage warnings and `UsageLimits` unmeasured-request handling changed after `v2.58.0` (unreleased at pin); the defaults cited did not change.
**Implication for the spec:** The `budget` part should check step budgets before any wrapper (cache, durable replay) can short-circuit a step, and should name the difference between a brake (post-hoc refusal) and a reservation (pre-commit) explicitly. Pydantic ships only the brake; Heniochos's C0 budget needs reservations for concurrent children (REQ-POS-502).
**Outline delta:** CONFIRMS P1/P2 findings that step counts are the only default budget in incumbent loops.

### F4 — The workspace is a frozen structural protocol with explicit lifecycle rules, and harness capabilities never choose one

**Claim:** A workspace backend is any object meeting small structural protocols (commands, filesystem, realpath), constructed without I/O, attaching by ref, recording its ref before fallible setup and never destroying the environment, and Coder, Researcher and Shell fail at run start when no workspace is attached rather than defaulting to the host.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/workspaces/protocol.py#L1-L24 (contract: one filesystem; real exit code, non-zero is a result; no I/O when built; attach by ref or raise `WorkspaceUnavailableError`; record ref before setup; at most one create under concurrency; never destroy at run end; typed errors so durable engines retry only transient ones); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/workspaces/protocol.py#L35-L38 (protocols frozen once released; new operations go on new optional `Supports*` protocols); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/workspaces/protocol.py#L125-L159 (`SupportsCommands.run`: argv or shell string, env layered over the backend's own, no timeout by default); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/workspaces/protocol.py#L221-L237 (`WorkspaceBackend`: `ref` and `working_dir` only); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/durable_exec/_workspace.py#L1-L12 (under durability, workspace calls in workflow code are one journaled operation; an `ensure` call journals ref and working directory once per run so parallel tools reattach to one environment); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/coder/_capability.py#L123-L124 (`RequireWorkspace('Coder')` first in the list). Docs (https://pydantic.dev/docs/ai/harness, 2026-10-21T00:35:41Z): "Harness capabilities never pick one for you. Attach one, or the run fails at its start"; `LocalWorkspace('.')` "is not a sandbox".
**Retrieved:** 2026-10-21T00:32:21Z–2026-10-21T00:34:21Z (code); 2026-10-21T00:35:41Z (web)
**Counter-evidence:** none found; the conformance suite (`workspaces/conformance.py`, 547 lines) was not read.
**Implication for the spec:** A3's `ExecHandle` seam should copy this contract nearly verbatim: lazy create, attach-by-ref, ref recorded before setup, never destroy on run end, exit code as data, transient errors propagate for engine retry, protocols frozen with new optional capability interfaces. Unlike Pydantic, Heniochos must default to a sandboxed local backend (T2), but the "no silent host default" rule is compatible with that (REQ-POS-503).
**Outline delta:** EXTENDS A3 `sandbox` part (ExecHandle contract detail); CONFIRMS S1 default-on stance as differentiating, since Pydantic's local workspace is unsandboxed.

### F5 — Durable execution plugs in as one innermost capability over a declarative engine spec; models cross the boundary only as id strings

**Claim:** Durable engines are capabilities derived from `BaseDurabilityCapability`, configured by a declarative `DurabilityEngineSpec`, limited to one per agent, placed in the innermost tier, and they rebuild models from id strings on the far side so an unregistered model instance is rejected.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/durable_exec/_base.py#L287-L314 (model round-trip by `model_id` string; unregistered `Model` instance rejected because rebuilding it "would quietly reach a different endpoint with other credentials"; engine authors declare serialization, toolset lifecycle, discovery and concurrency and supply a `DurableOperationBackend`; `_one_per_agent`); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/durable_exec/_base.py#L1860-L1863 (innermost ordering so durable dispatch is installed before outer hooks do model I/O); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/capabilities/abstract.py#L204-L223 (`_one_per_agent`; only `Instrumentation` may be added per run under durability); engines present at pin: `durable_exec/{temporal,dbos,prefect}` in core and `absurd`, `pgtask`, `aws_lambda` in the harness (local-measurement: `ls` of both trees, 2026-10-21T00:33Z; `class AbsurdDurability(BaseDurabilityCapability)` at pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/absurd/_capability.py#L33-L33 and `class PGTaskDurability(BaseDurabilityCapability)` at pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/pgtask/_capability.py#L34-L34).
**Retrieved:** 2026-10-21T00:32:21Z–2026-10-21T00:35:52Z (code); 2026-10-21T00:35:41Z (web)
**Counter-evidence:** The docs page claims "eight engines", adding Restate and Airflow; neither has a directory in this repo at the pin, so those two are vendor-claim here and live elsewhere (not verified). The capabilities AGENTS.md also warns that `RunContext` fields not carried across a Temporal activity read as `None` or defaults, so a capability that reads them can silently misbehave under durability (docs at pin, `pydantic_ai_slim/pydantic_ai/capabilities/AGENTS.md`, not cited by line).
**Implication for the spec:** For R6 `engine-adapters`, this is the best public seam shape: a declarative engine spec plus an operation backend, one engine per run, placed innermost, with models and credentials resolved by id on the far side. It supports Q-8's hypothesis that external engines are optional adapters over Heniochos effects rather than the substrate (REQ-POS-504).
**Outline delta:** CONFIRMS landscape §durability row for Pydantic AI (Temporal/DBOS); EXTENDS it with Prefect, Absurd, pgtask and AWS Lambda in-repo.

### F6 — StepPersistence is an append-only step log with a tool-effect ledger that marks crash-interrupted effects as unknown

**Claim:** The harness `StepPersistence` capability records a `StepEvent` at every boundary, a `ToolEffectRecord` per tool call, and a continuable snapshot at each settled tool step, and a crash between tool start and finish leaves a `started` effect record that the default resume path refuses to cross.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/step_persistence/_capability.py#L49-L71 and #L72-L90 (append-only step log plus snapshots plus tool-effect ledger; snapshot at each settled `CallToolsNode` folding in the pending tool return; failed runs saved as `complete` or `interrupted`; a crash mid-tool leaves a `started` record, the `unknown_after_crash` signal; `latest_snapshot`/`continue_run` return only `complete` snapshots unless `include_interrupted=True` after consulting `list_unresolved_tool_effects`; `fork_run` exists; stable default id for durable-operation recovery).
**Retrieved:** 2026-10-21T00:34:21Z–2026-10-21T00:35:52Z
**Counter-evidence:** The capability's store types and file/SQLite backends (`_store.py`, `_types.py`) were not read, so the record schema and ordering guarantees are unverified. The docs page says step-persistence stores use paths on the agent host, not the workspace.
**Implication for the spec:** This is independent public support for the A3 `effects` design: an effect intent written before the side effect, settled after, and an explicit "unknown after crash" state that blocks automatic resume. R3 should adopt the three-state effect record (started, settled, unknown-after-crash) and the default "resume only from complete frontiers" rule (REQ-POS-505).
**Outline delta:** EXTENDS A3 `effects`/`ledger` (public precedent for checkpoint-before-effect with an unknown state); CORRECTS any reading that Pydantic AI durability exists only through external engines.

### F7 — Compaction is a family of composable strategies with cache-aware triggers, pins and receipts

**Claim:** The harness ships compaction as separate capabilities — zero-cost tool-result clearing, deduplication, sliding window, summarising and a tiered orchestrator that escalates cheap to expensive — with token triggers resolved per request against the model's window, a pin contract for content that must survive, and a deterministic receipt left after a compaction boundary.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/compaction/_clear_tool_results.py#L30-L56 (blank oldest tool results, keep recent pairs, no LLM call, explicit prompt-cache trade-off); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/compaction/_clear_tool_results.py#L58-L78 and #L79-L109 (count from the last cleared result so clears batch and the cached prefix grows; `max_fraction` resolved per request; `keep_pairs=3`; `min_clear_tokens` to avoid busting the cache for a small gain); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/compaction/_tiered_compaction.py#L30-L41 and #L42-L72 (tiers run in order, re-measured after each, stop at target; tier triggers bypassed); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/compaction/_pinning.py#L1-L25 (pinned content is never summarised away and is re-injected verbatim); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/compaction/_receipts.py#L1-L12 (deterministic receipt telling the model its earlier memory is secondhand, with a handle to persisted history); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/compaction/_context_window.py#L21-L21 (fallback window 200,000); Coder default `ClearToolResults(max_fraction=0.7)` at pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/coder/_capability.py#L148-L155.
**Retrieved:** 2026-10-21T00:32:21Z–2026-10-21T00:34:21Z
**Counter-evidence:** none found; the summariser prompt and what it preserves were not read.
**Implication for the spec:** K2 should define compaction as an ordered strategy list with per-request triggers relative to the model's window, a pin contract, and a receipt event on the ledger whenever history crosses a compaction boundary (REQ-POS-506).
**Outline delta:** EXTENDS A3 `context` part (strategy family, pins, receipts).

### F8 — Tool calls run repair, then schema validation, then retry; edits are exact and atomic; large outputs spill to a handle

**Claim:** `RepairToolArguments` repairs malformed JSON before schema validation, the file edit tool requires each `old_text` to match exactly once and writes nothing on any failure, and `ToolOutputLimits` by default spills outputs over 10,000 characters to a store with a truncation fallback.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/repair_tool_arguments/_capability.py#L15-L30 (`json-repair` in `before_tool_validate`; normal validation and retries still apply); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/filesystem/_toolset.py#L470-L485 (ordered replacements, each must match once; zero or several matches raise and nothing is written); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/tool_output_limits/_capability.py#L53-L78 (default band 10,000 characters, `Spill(then=Truncate())`, "zero LLM cost, no silent drop"); Coder overrides: 50,000 read characters, 64,000 output characters truncated, five consecutive file-tool retries (pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/coder/_capability.py#L49-L61); MCP client is the `fastmcp-slim[client]` extra (pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pyproject.toml#L139-L139).
**Retrieved:** 2026-10-21T00:32:21Z–2026-10-21T00:34:21Z
**Counter-evidence:** none found. The negotiated MCP revision depends on `fastmcp`, which was not read.
**Implication for the spec:** Confirms the K3 validate → repair → strict pipeline, with repair as a named transform before validation. Adopt atomic multi-replacement edits and spill-to-handle as the default for large results (REQ-POS-507).
**Outline delta:** CONFIRMS A3 `tools` (validate-repair-strict; large-result handles).

### F9 — Approval is a deferred-tool exit; a reviewer model may only approve; and the shipped coding agent runs unrestricted commands on whatever workspace it is given

**Claim:** A tool needing approval raises `ApprovalRequired`, the run ends with a `DeferredToolRequests` output that is resumed with `DeferredToolResults`, an optional `ApprovalReviewer` model can approve low-risk calls but never deny one, `Shell` declares itself "not a security boundary", and Coder empties the default command denylist.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/toolsets/approval_required.py#L16-L32 (wrapper raises `ApprovalRequired` unless `ctx.tool_call_approved`); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/_deferred.py#L28-L52 (`DeferredToolRequests` with `calls` and `approvals`, results passed to the next run by tool-call id); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/approval_reviewer/_capability.py#L69-L99 (`no` approves and runs in the same step; `yes`, `unsure`, model failure or budget shortfall go to the person; "never denies a call"; "a filter, not a security boundary"; each review is a durable operation); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/shell/_capability.py#L20-L51 and #L54-L65 (default denylist `rm`, `dd`, `shutdown` …; `LLM_API_KEY_ENV_PATTERNS` opt-in, and a local workspace passes only `PATH`, `HOME`, `LANG`, `LC_ALL`, `LC_CTYPE`; "not a security boundary"); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/shell/_capability.py#L76-L104 (30 s default timeout, 50,000 output characters, interactive commands blocked by default); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/coder/_capability.py#L136-L142 (Coder: `denied_commands=[]`, `allow_interactive=True`); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/bubblewrap_sandbox/_capability.py#L29-L42 (opt-in bubblewrap wrapper; `network=False` default with a seccomp socket filter).
**Retrieved:** 2026-10-21T00:32:21Z–2026-10-21T00:34:21Z
**Counter-evidence:** The docs page states the same posture openly ("Shell commands are unrestricted", `LocalWorkspace` "is not a sandbox"), so this is a documented choice, not a hidden default.
**Implication for the spec:** Steal two rules for S7/`authority`: approval as a typed run exit that resumes by call id, and an automated reviewer that can only remove questions from the human queue, never deny or execute. Avoid the default posture: a shipped reference agent must not run with no denylist on an unsandboxed host by default (T2) (REQ-POS-508).
**Outline delta:** CONFIRMS A3 F5 (approval decisions outside the harness); CONFIRMS P1 finding that incumbent sandboxes are opt-in.

### F10 — Telemetry uses the OTel GenAI message attributes by default, treats deferrals as control flow, and records content by default; online evals are a capability

**Claim:** Instrumentation defaults to data format version 5, which uses the GenAI `gen_ai.input.messages`/`gen_ai.output.messages` attributes and leaves spans for approvals and deferrals unset rather than errored, with `include_content=True` by default, and `pydantic_evals` attaches evaluators to runs through an `OnlineEvaluation` capability that runs after each completed run.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/models/instrumented.py#L84-L100 (defaults `include_content=True`, `include_binary_content=True`); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/models/instrumented.py#L116-L143 (versions 2–6; v5 stops recording `CallDeferred`/`ApprovalRequired` as errors; v6 opt-in uses `role='tool'`); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/_instrumentation.py#L41-L41 (`DEFAULT_INSTRUMENTATION_VERSION = 5`); pydantic/pydantic-ai@1935d2890277:pydantic_evals/pydantic_evals/online_capability.py#L52-L66 (evaluators dispatched asynchronously after a run reaches a final result; non-blocking).
**Retrieved:** 2026-10-21T00:34:21Z–2026-10-21T00:35:52Z
**Counter-evidence:** No semconv revision string was found in the files read; the code links the GenAI semconv website rather than a pinned revision, so which revision v5 targets is UNVERIFIED.
**Implication for the spec:** For T1, steal "a deferral or approval wait is not an error span" and versioned export formats with opt-in upgrades. Avoid content capture on by default. For E1, online evaluation as a post-run hook on the same run record is the right attachment point (REQ-POS-509).
**Outline delta:** CONFIRMS landscape (Pydantic AI integrates OTel via Logfire); EXTENDS T1 with the deferral-status rule.

### F11 — Sub-agents are fresh isolated runs that share the parent's usage counter by default, nested at most three deep

**Claim:** `SubAgents` exposes one `delegate_task` tool that starts a fresh run with no parent conversation, forwards the parent's deps and (by default) its `usage` so limits apply across the tree, allows per-delegate usage limits, timeouts and call caps, and caps nesting at `max_depth=3`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/subagents/_capability.py#L73-L103 and #L104-L122 (fresh isolated run; per-delegate `usage_limits`, `timeout_seconds`, `max_calls`; disk delegates from `.agents/`, `.claude/`, `.codex/`; `include_self` delegates to the same agent including its approval hooks; parent `usage` shared by default); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/subagents/_capability.py#L195-L197 (`forward_usage=True`); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/subagents/_toolset.py#L58-L58 (`DEFAULT_MAX_DEPTH = 3`); background delegation returns an acceptance receipt and, like resuming a saved child, requires an open `DelegationTasks` owner (pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/subagents/_toolset.py#L397-L404).
**Retrieved:** 2026-10-21T00:34:21Z–2026-10-21T00:35:52Z
**Counter-evidence:** The roster-listing behaviour changed after `v2.58.0` (unreleased at pin); delegation semantics did not.
**Implication for the spec:** W1 should copy the shared-counter default (a child cannot escape the parent's budget) and the depth cap, and add what Pydantic lacks: attenuated authority per child and a separate child run record linked to the parent (REQ-POS-510).
**Outline delta:** CONFIRMS A3 `subagents` (isolated child runs with budget propagation).

### F12 — Protocols: an experimental ACP agent role that echoes any in-range client version, UI adapters, and A2A moved out of the repo

**Claim:** The harness ships an experimental ACP agent adapter that answers `initialize` with the client's version if it is between 1 and the SDK's `PROTOCOL_VERSION` and otherwise with its own latest, core ships AG-UI and Vercel AI UI adapters, and A2A support has moved to the separate `datalayer/fasta2a` project.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/experimental/acp/_adapter.py#L343-L364 (version echo or latest; advertises `load_session` only with a session store); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pyproject.toml#L67-L67 (`agent-client-protocol>=0.11,<0.12`); pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pyproject.toml#L152-L152 (`ag-ui-protocol>=0.1.10,<1`); `pydantic_ai_slim/pydantic_ai/ui/{ag_ui,vercel_ai}` present (local-measurement, `ls`, 2026-10-21T00:35Z); pydantic/pydantic-ai@1935d2890277:docs/navigation.yml#L1568-L1573 (docs at pin: `a2a` pages redirect to `https://github.com/datalayer/fasta2a`).
**Retrieved:** 2026-10-21T00:34:21Z–2026-10-21T00:35:52Z
**Counter-evidence:** none found. The ACP adapter answers an out-of-range client with its own latest version instead of a typed refusal, which is the opposite of the A2 negotiation rule (CONVENTIONS §10).
**Implication for the spec:** For H2 `expose`, Pydantic's ACP adapter is a useful interop fixture but its fallback should not be copied: Heniochos answers no-overlap with a typed refusal and records the negotiated revision on the ledger (REQ-POS-511).
**Outline delta:** EXTENDS landscape row *Pydantic AI* (ACP agent role exists, experimental; A2A no longer in-repo).

### F13 — The shipped Coder has a Harbor/Terminal-Bench playbook, so the harness is already benchmark-hosted

**Claim:** The repo documents running `Coder` on Terminal-Bench 2.1 inside Harbor task containers through a proposed (unmerged) Harbor adapter pinned to a PR commit.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:** pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/coder/TERMINAL_BENCH.md#L1-L10 (docs at pin: Coder in a `LocalWorkspace` with only five environment variables passed, inside Harbor's disposable containers); pydantic/pydantic-ai@1935d2890277:src/pydantic_ai_harness/pydantic_ai_harness/coder/TERMINAL_BENCH.md#L18-L31 (adapter is Harbor PR #3208, "Do not assume the agent is available in a released Harbor package"; pinned commit).
**Retrieved:** 2026-10-21T00:35:15Z
**Counter-evidence:** The adapter is unmerged at the pin (by the playbook's own statement); no published scores were read.
**Implication for the spec:** E3 should treat Pydantic's Coder as a candidate Harbor participant for comparison runs, alongside hosted participants, without assuming a released adapter.
**Outline delta:** EXTENDS OL-060 coverage — Pydantic AI Harness verdict is compete (harness) and integrate (benchmark participant), see §6.

## 3. Deep Agents (JS) dossier, with Python parity

### 3.1 Dossier header

- **Repo / pin:** langchain-ai/deepagentsjs@3f2460333e24 (commit 2026-10-19T12:05:30Z). The pin is release tag `deepagents@1.15.1` (2026-10-16) plus one dependency-only commit (`fix(deps): patch TOML, worker pool, and source map dependencies`); `git diff --stat deepagents@1.15.1 HEAD -- libs/deepagents/src` is empty (local-measurement, 2026-10-21T00:40Z). Every behaviour cited below is therefore shipped in `deepagents@1.15.1`. The ACP package is `deepagents-acp@0.1.36` (A2 latest release at probe).
- **Layout:** `libs/deepagents` (the library, npm `deepagents` 1.15.1), `libs/acp` (ACP server), `libs/providers/{daytona,deno,modal,node-vfs,quickjs}` (sandbox and virtual-filesystem providers), `libs/standard-tests`, `evals/` (behavioural suites) and `internal/eval-harness`.
- **Python sibling (screen):** langchain-ai/deepagents@ac8d8e942a46 (commit 2026-10-20T20:03:33Z), `libs/deepagents` version `0.7.29` (equal to the A2 latest release `deepagents==0.7.29`), plus `libs/code` (the `deepagents-code` terminal coding agent 0.1.87), `libs/acp`, `libs/evals`, `libs/talon` and `libs/partners/{daytona,modal,quickjs,runloop,vercel}`. Parity reads were targeted; the Python repo was not audited slice by slice.
- **Licence boundary:** MIT for the repo and for the `deepagents` and `deepagents-acp` manifests (langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/package.json#L35-L35; langchain-ai/deepagentsjs@3f2460333e24:libs/acp/package.json#L42-L42). No source-available directories found.
- **Built or run:** nothing. Static reading only.
- **Dependency boundary:** Deep Agents is a preset over LangChain's `createAgent` and LangGraph; loop, checkpointer, store, human-in-the-loop and prompt-caching middleware come from those packages (imports at langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L1-L8). LangChain and LangGraph internals were not read (§What I did not examine).

### 3.2 Slice table (Deep Agents JS)

Read windows: orientation 00:39:10Z–00:39:46Z; loop and harness profiles 00:39:46Z–00:41:01Z; multi-agent, backends and permissions 00:41:01Z–00:42:11Z; compaction, tools, extension, observability, protocols, DeltaChannel and Python parity 00:42:11Z–00:43:30Z (progress.md). Paths are relative to `libs/deepagents/src/` unless shown otherwise.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | partial(timebox: LangChain `createAgent` loop, stop and retry semantics not read; only the Deep Agents preset was read) | A fixed, named middleware stack over LangChain `createAgent`; the only loop bound is a recursion limit of 10,000 (F14) | `agent.ts#L488-L510`, `#L519-L550`, `#L573-L591` | `recursionLimit: 10_000`; model `anthropic:claude-sonnet-4-6`; backend `StateBackend` | K1, `kernel` · avoid recursion-only budget; steal deterministic named stack | 0.6 |
| context/compaction | examined | Harness profiles tune prompt, tool descriptions, tool and middleware sets per provider or model (F15); summarisation at 0.85 of window keeps 0.10 and offloads history to a file (F21) | `profiles/harness/types.ts#L61-L100`; `profiles/harness/registry.ts#L169-L200`; `middleware/summarization.ts#L174-L191` | base prompt empty; profile only for 4 builtin model families | K2, K4, `profiles` · steal profile registry; add assumption-debt | 0.9 |
| tools/ACI | partial(timebox: `patch_tool_calls.ts`, `tool_exclusion.ts` and the MCP surface (none found in core) not read) | String-replace edit unique unless `replace_all`; tool results over 20,000 tokens evicted to `/large_tool_results/` (F21, F22) | `backends/utils.ts#L511-L543`; `middleware/fs.ts#L2336-L2357` | eviction at 20,000 tokens × 4 chars | K3, `tools` · steal eviction-to-handle; avoid silent replace-all | 0.3 |
| permissions/sandbox | examined | First-match path rules for read/write with permissive default; refuses path rules alongside an execution-capable backend; `LocalShellBackend` unsandboxed; HITL opt-in (F23) | `permissions/types.ts#L1-L22`; `middleware/fs.ts#L1990-L2013`, `#L2236-L2255`; `backends/local-shell.ts#L1-L8` | no rules; no HITL; state backend (no shell) | S1, S3, S7 · steal the configuration refusal; avoid permissive default | 0.4 |
| persistence/events | partial(timebox: LangGraph checkpointer internals and `stream.ts` not read) | Files live in LangGraph state (JS full-record reducer; Python `DeltaChannel` deltas with snapshots every 50 steps), a cross-thread store, or a LangSmith Hub repo with optimistic commits (F18–F20) | `middleware/fs.ts#L604-L640`; `backends/context-hub.ts#L272-L295`; Python `graph.py#L75-L78` | checkpointer only if passed | R1, R2 · steal delta-plus-snapshot; integrate Agent Protocol threads | 0.4 |
| extension surface | examined | Custom middleware merged by name into a fixed stack; skills with progressive disclosure and layered sources; AGENTS.md memory always loaded; profiles add or remove middleware (F15, F24) | `middleware/skills.ts#L1-L15`; `middleware/memory.ts#L1-L11`; `agent.ts#L552-L571` | skills and memory off unless sources given | `compose`, K5 · steal layered skill sources | 0.3 |
| observability/eval hooks | partial(timebox: `internal/eval-harness/src/*.ts` not read beyond the README) | No OTel in the library; LangSmith metadata on the graph; behavioural eval suites stream to LangSmith experiments (F25) | `agent.ts#L585-L591`; `evals/README.md#L1-L8` | LangSmith via env | T1, E1, E3 · integrate trajectory suites as fixtures | 0.2 |
| multi-agent | examined | Sync `task` subagents isolated by default with a general-purpose subagent auto-added; experimental fork mode; async subagents are remote Agent Protocol runs tracked in state (F16, F17) | `middleware/subagents.ts#L73-L90`, `#L460-L491`; `middleware/async_subagents.ts#L446-L479` | GP subagent on; no budget propagation | W1, W3 · steal isolation key list; avoid unbudgeted fan-out | 0.4 |
| protocols | examined | ACP server echoes any requested version; "always allow" caches per tool name for the session; Agent Protocol client for async subagents; no MCP client in the library (F17, F26) | `libs/acp/src/server.ts#L379-L387`, `#L987-L1005`, `#L1006-L1045` | ACP SDK `^1.1.0` | H2, `expose` · avoid echo negotiation and tool-wide always-allow | 0.3 |

Orientation took about 0.6 minutes.

### 3.3 Findings (Deep Agents JS)

### F14 — `createDeepAgent` is a deterministic, named middleware stack over LangChain `createAgent`, bounded only by a recursion limit

**Claim:** The JS entry point assembles a fixed core stack (filesystem, `task` subagents, summarisation, tool-call patching, optional async subagents), splices user middleware in by name, appends a tail (profile middleware, skills, prompt caching, memory, optional human-in-the-loop), applies profile exclusions last, and compiles a LangChain agent with `recursionLimit: 10_000`; the todo-list middleware has been opt-in since 1.12.0.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L179-L197 (defaults: model `anthropic:claude-sonnet-4-6`, backend `new StateBackend(config)`, `permissions = []`, `interruptOn` unset); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L488-L510 (built-in `[Filesystem, SubAgent, Summarization, PatchToolCalls]`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L519-L550 (core + optional async bridge, tail of profile middleware, skills, cache, memory, `humanInTheLoopMiddleware` only when `interruptOn` is set; `mergeMiddlewareStack(core, custom, tail)`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L552-L571 (profile exclusions win after custom replacement; tool-exclusion middleware appended last); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L573-L591 (`createAgent(...)` with checkpointer and store passed through; `recursionLimit: 10_000`; LangSmith metadata); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/CHANGELOG.md#L204-L212 (docs at pin, 1.12.0: generic system prompt now blank; "make todo middleware opt-in"). Python parity: langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/graph.py#L894-L921 (same core plus a `_ParentNotifierMiddleware`) and langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/graph.py#L1008-L1013 (`recursion_limit: 9_999`).
**Retrieved:** 2026-10-21T00:39:46Z–2026-10-21T00:41:01Z
**Counter-evidence:** The landscape and many write-ups describe Deep Agents as "planning tool + filesystem + subagents + detailed prompt"; at the pin the planning tool is opt-in (except through the Codex profile, F15) and the default base prompt is empty. That is a correction, not counter-evidence.
**Implication for the spec:** The A3 `kernel` should likewise assemble a named, ordered stack that users can splice into by name, with replacement before exclusion. A recursion count is not a budget: Heniochos keeps step, token, cost and wall-clock budgets in the `budget` part (REQ-POS-512).
**Outline delta:** CORRECTS landscape row *Deep Agents* (planning tool and detailed prompt are no longer defaults); CONFIRMS A3 F10 (library-shaped parts with injected seams).

### F15 — Harness profiles are a registry of per-provider and per-model overrides, merged exact-over-provider, and carry no evidence or expiry

**Claim:** A harness profile can replace the base prompt, append a prompt suffix, rewrite tool descriptions, remove tools (model-facing only) or middleware (except filesystem and subagents), add middleware and configure the general-purpose subagent; profiles register under `provider` or `provider:model`, an exact profile merges over the provider profile, each subagent resolves the profile for its own model, and the four built-in profiles are prompt suffixes (plus the todo middleware for Codex) with no recorded rationale, evaluation or expiry.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/types.ts#L11-L14 (`FilesystemMiddleware` and `SubAgentMiddleware` cannot be excluded); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/types.ts#L61-L100 (base prompt, suffix "the primary mechanism for model-specific prompt tuning", description overrides, excluded tools "model-facing calibration, not a security boundary"); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/types.ts#L101-L138 (excluded middleware, extra middleware as array or factory, general-purpose subagent config); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/registry.ts#L127-L157 (registrations are additive and merge: scalars from the incoming profile win, sets union, middleware merges by name); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/registry.ts#L169-L200 and #L201-L213 (exact match, provider prefix, merged when both exist); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/registry.ts#L229-L257 (instance models resolve via provider and identifier hints; empty profile otherwise); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L211-L217 and #L233-L241 (profile resolved for the main model and per subagent model); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L292-L301 (prompt assembled as user prefix, base, user suffix, profile suffix); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/builtins/openai-codex.ts#L12-L16 and #L45-L66 (Codex 5.1–5.3 get a suffix and `todoListMiddleware`; registered per model, not for bare `openai`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/builtins/anthropic-opus-4-7.ts#L27-L42 (suffix "tuned to the model's documented behaviors"; no link, test or date). Python parity: the same fields plus a YAML/JSON `HarnessProfileConfig` (beta) at langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/profiles/harness/harness_profiles.py#L192-L206; JS has an equivalent zod config schema (`harnessProfileConfigSchema`, `parseHarnessProfileConfig` at langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/profiles/harness/serialization.ts#L42-L42 and #L102-L102). Python additionally ships provider profiles for model construction (langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/profiles/provider/provider_profiles.py#L1-L20) and a fifth harness profile (`_nvidia_nemotron_3_ultra.py`, local-measurement `ls`, 2026-10-21T00:41Z).
**Retrieved:** 2026-10-21T00:39:46Z–2026-10-21T00:41:01Z
**Counter-evidence:** none found. `evals/` suites exist that could justify a profile, but no profile file references one.
**Implication for the spec:** This is the most complete public implementation of what OL-034 calls H5 per-model profiles, and the right shape for the A3 `profiles` part: a keyed registry, provider-then-model merge, per-subagent resolution, and a declarative config form. Heniochos adds what is missing: each conditioned rule carries an assumption-debt record (the model behaviour assumed, the evidence or eval run, the date and a re-check trigger), and profile choice is written to the run ledger (REQ-POS-513, REQ-POS-514).
**Outline delta:** CONFIRMS OL-034 (profiles exist in the market); EXTENDS it — the market has profiles without assumption debt, so the debt record is the differentiator.

### F16 — Sync subagents are isolated by an explicit state-key exclusion list, return one tool message, and merge other state back; fork mode is experimental

**Claim:** A `task` subagent receives the parent state minus an exclusion list (messages, todos, structured response, skills and memory channels, summarisation markers, call counts), returns only its last non-empty AI text as a single `ToolMessage` plus any remaining state update (such as files), a general-purpose subagent with all parent tools is added unless a profile disables it, and `mode: "fork"` instead continues the parent conversation.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/subagents.ts#L73-L90 (`EXCLUDED_STATE_KEYS`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/subagents.ts#L92-L113 (narrower fork exclusions so a fork can rebuild an equivalent prompt; call counts stay excluded); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/subagents.ts#L200-L221 (isolated by default; fork experimental; todo middleware opt-in for subagents too); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/subagents.ts#L460-L491 (last AI text, else "Task completed", returned as `ToolMessage` with the state update); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L450-L481 (general-purpose subagent with parent model and tools unless `generalPurposeSubagent.enabled === false`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/fs.ts#L642-L658 (files use a reducer "to allow concurrent updates from parallel subagents").
**Retrieved:** 2026-10-21T00:41:01Z–2026-10-21T00:42:11Z
**Counter-evidence:** none found. No budget, depth cap or authority attenuation for subagents was found in the files read beyond per-subagent `permissions` (agent.ts L311) and the shared recursion limit.
**Implication for the spec:** W1 should define isolation as an explicit, versioned list of what a child inherits and what it may write back, as Deep Agents does, and add the missing budget and authority attenuation (REQ-POS-515).
**Outline delta:** CONFIRMS A3 `subagents` (isolation by default); EXTENDS it with fork-mode inheritance as a named variant.

### F17 — Async subagents are remote Agent Protocol runs tracked in agent state

**Claim:** An async subagent is a `graphId` on an Agent Protocol server (LangGraph Platform or self-hosted); `start_async_task` creates a thread and a run, records a task (task id equals thread id, status `running`) in agent state, and companion tools check, update, cancel and list tasks; an experimental callback middleware lets the child notify the parent thread.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/async_subagents.ts#L20-L41 (Agent Protocol server; auth via `LANGGRAPH_API_KEY`/`LANGSMITH_API_KEY`/`LANGCHAIN_API_KEY` or headers); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/async_subagents.ts#L43-L67 (statuses including remote `timeout` and `interrupted`; one thread and run per task); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/async_subagents.ts#L446-L479 (thread create, run create with the task description as the only user message, task merged into `asyncTasks`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/completion_callback.ts#L1-L9 (experimental completion callback instead of polling). Python parity: langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/middleware/_parent_notifier.py#L1-L1 and langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/graph.py#L923-L926 ("Currently this supports agents deployed via LangSmith deployments").
**Retrieved:** 2026-10-21T00:41:01Z–2026-10-21T00:42:11Z
**Counter-evidence:** none found.
**Implication for the spec:** W3 and the `server` part should expose Heniochos runs over a thread/run API so that a Deep Agents parent can start a Heniochos child as an async subagent; Heniochos's own background children should be ledger runs with a parent link rather than entries in the parent's model-visible state (REQ-POS-516).
**Outline delta:** EXTENDS landscape row *Deep Agents* (async subagents are remote, server-backed).

### F18 — Backends are a small file protocol with an optional `execute`, and the default backend has no shell

**Claim:** `BackendProtocolV2` defines `ls`, `read`, `readRaw`, `write`, `grep`, `glob` and optional `delete`; `SandboxBackendProtocolV2` adds only `execute(command)` and an `id`; implementations include state (default, ephemeral), store (cross-thread), filesystem, composite (path-prefix routing), an unsandboxed local shell whose commands start with an empty environment, a `BaseSandbox` needing only execute/upload/download, and a LangSmith sandbox.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/v2/protocol.ts#L34-L47 (V2 protocol); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/v2/protocol.ts#L128-L139 (`execute(command: string)` returns combined output, exit code and truncation flag; no timeout or environment parameters); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/state.ts#L1-L3 and langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/store.ts#L1-L3 (ephemeral state, persistent cross-thread store); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/composite.ts#L31-L39 (route `/memories/` to a store and the rest to state); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/local-shell.ts#L1-L8 ("NO sandboxing or isolation"); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/local-shell.ts#L32-L55 and #L56-L77 (`virtualMode` false by default and "Does NOT restrict shell commands"; 120 s timeout; 100,000 output bytes; empty environment unless `inheritEnv`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/sandbox.ts#L1-L10 (`BaseSandbox` subclasses implement execute, upload and download). Providers present: `libs/providers/{daytona,deno,modal,node-vfs,quickjs}` (local-measurement `ls`, 2026-10-21T00:39Z).
**Retrieved:** 2026-10-21T00:41:01Z–2026-10-21T00:42:11Z
**Counter-evidence:** none found.
**Implication for the spec:** The safe default here is real: the default backend cannot run commands at all. Heniochos's `ExecHandle` should be richer than `execute(command)` (timeout, environment allowlist, typed errors, as in Pydantic F4) but should keep the separation between a file-only backend and an execution-capable one so policy can check which it has (REQ-POS-503).
**Outline delta:** CONFIRMS A3 `sandbox` (backend-agnostic handle); EXTENDS S2 candidate list with Deno and QuickJS providers.

### F19 — The ContextHub backend persists an agent's files as commits to a LangSmith Hub repo with optimistic reads and intent replay on conflict

**Claim:** `ContextHubBackend` stores files in a LangSmith Hub agent repository, coalesces mutations for 50 ms into batches pushed by one worker, serves reads from the durable cache overlaid with in-flight and pending batches, and on a 409 parent conflict pulls, replays edits by their replacement intent and retries up to three times.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/context-hub.ts#L30-L31 (`MUTATION_COALESCE_MS = 50`, `MAX_CONFLICT_RETRIES = 3`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/context-hub.ts#L272-L295 (mutation model; optimistic view; failed push invalidates the view; 409 → authoritative pull and rematerialisation; edits replay intent, writes replay as absolute changes). The 1.15.1 changelog entry scopes `glob` to its path (langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/CHANGELOG.md#L1-L7, docs at pin).
**Retrieved:** 2026-10-21T00:41:01Z–2026-10-21T00:42:11Z
**Counter-evidence:** A read can observe a mutation before it is durable (stated in the same docblock), so the backend is not read-your-durable-writes.
**Implication for the spec:** For K5 memory and shared agent context, "replay the edit intent on conflict" is the right merge rule for text artifacts shared across runs, and is worth stealing for W4 `shared-state`; Heniochos should record both the intent and the resulting commit on the ledger.
**Outline delta:** EXTENDS landscape (ContextHub is a JS-and-Python backend at the pins; Python has `backends/context_hub.py`).

### F20 — DeltaChannel checkpointing is Python-only; deepagentsjs keeps full-record reducers

**Claim:** Python Deep Agents annotates `messages` and `files` with LangGraph `DeltaChannel` reducers that snapshot every 50 steps to cut checkpoint growth from quadratic to linear, while deepagentsjs has no `DeltaChannel` and stores files as a `ReducedValue` whose reducer merges whole records.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/graph.py#L75-L78 (`DeepAgentState.messages` with `DeltaChannel(..., snapshot_frequency=50)`, "reduce checkpoint growth from O(N²) to O(N)"); langchain-ai/deepagents@ac8d8e942a46:libs/deepagents/deepagents/middleware/filesystem.py#L1280-L1301 (batch reducer; `files` on `DeltaChannel` with snapshots every ~50 Pregel steps); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/fs.ts#L604-L640 (`fileDataReducer` merges records, `null` deletes) and langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/fs.ts#L642-L658 (`ReducedValue` state schema). Negative search: `grep -rn DeltaChannel libs --include=*.ts` in the JS clone returned nothing (local-measurement, 2026-10-21T00:43Z).
**Retrieved:** 2026-10-21T00:42:11Z–2026-10-21T00:43:30Z
**Counter-evidence:** LangGraph JS may offer a delta channel that deepagentsjs does not use; LangGraph JS was not read.
**Implication for the spec:** For R1, append-only deltas with periodic snapshots are the right storage shape for long runs; the ledger already is an event log, and projections (transcript, files) should snapshot periodically rather than re-materialising whole state per step (REQ-POS-517).
**Outline delta:** EXTENDS brief question on DeltaChannel — answered: Python-only at the pins.

### F21 — Context control is summarise-and-offload at 0.85 of the window plus eviction of large tool results to files

**Claim:** The Deep Agents summarisation middleware triggers at 0.85 of the model's `maxInputTokens` and keeps 0.10 (or, without a model profile, triggers at 170,000 tokens and keeps 6 messages), appends evicted messages to `/conversation_history/{thread_id}.md`, truncates old tool arguments, and the filesystem middleware evicts any tool result above 20,000 tokens (at four characters per token) to `/large_tool_results/{id}.txt` with a preview; Anthropic and Bedrock models get prompt-caching middleware.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/summarization.ts#L25-L37 (history offload file, one section per event; tool-argument truncation); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/summarization.ts#L174-L191 (fallback 170,000 tokens / keep 6; profile 0.85 / keep 0.10; argument truncation thresholds); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/summarization.ts#L193-L226 (choice depends on `maxInputTokens` in the model profile; "Mirrors Python"); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/fs.ts#L2215-L2215 (`toolTokenLimitBeforeEvict = 20000`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/fs.ts#L2336-L2357 (eviction path and preview); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L257-L277 (Anthropic caching plus a cache-breakpoint middleware; Bedrock caching).
**Retrieved:** 2026-10-21T00:42:11Z–2026-10-21T00:43:30Z
**Counter-evidence:** none found; the summary prompt was not evaluated.
**Implication for the spec:** K2 should keep the evicted transcript addressable (a ledger handle rather than a model-visible file) and should make thresholds model-relative with a recorded fallback, as both Deep Agents and Pydantic do (REQ-POS-506).
**Outline delta:** CONFIRMS A3 `context` (summarise plus large-result handles).

### F22 — The edit tool replaces a unique string, or every occurrence on request

**Claim:** `performStringReplacement` errors when the old string is missing or appears more than once unless `replace_all` is set, then replaces all occurrences; an empty old string is allowed only to initialise an empty file.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/backends/utils.ts#L511-L543.
**Retrieved:** 2026-10-21T00:42:11Z–2026-10-21T00:43:30Z
**Counter-evidence:** none found.
**Implication for the spec:** Same exact-match family as Pydantic (F8) and P1's incumbents; K3 can adopt exact-unique as the default with an explicit `replace_all` and multi-edit atomicity from Pydantic.
**Outline delta:** CONFIRMS A3 `tools` (exact-match edits).

### F23 — Path permissions are first-match rules with a permissive default, and the library refuses to combine them with a shell it cannot police

**Claim:** Filesystem permission rules (operations `read`/`write`, absolute globs, `allow`/`deny`) are evaluated first-match with access allowed when nothing matches, are not applied to `execute`, and the filesystem middleware throws at construction when rules are configured with an execution-capable backend unless `execute` is disabled or every rule is scoped to a composite route; human approval is the LangChain `humanInTheLoopMiddleware`, added only when `interruptOn` is set.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/permissions/types.ts#L1-L22 (first match; permissive default; absolute globs without `..` or `~`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/permissions/types.ts#L23-L40 (rule shape; default mode `allow`); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/fs.ts#L1990-L2013 (rules checked against canonical and symlink-resolved paths; "permissions are not enforced on `execute`"); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/fs.ts#L2236-L2255 (construction-time refusal); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L542-L543 (HITL only when `interruptOn`).
**Retrieved:** 2026-10-21T00:41:01Z–2026-10-21T00:42:11Z
**Counter-evidence:** none found. The refusal is checked only when `backend` is an instance, not a factory (`typeof backend !== "function"` at fs.ts L2248), so a backend factory that returns a sandbox bypasses it.
**Implication for the spec:** Steal the configuration-time refusal for S3/`authority`: a policy that cannot be enforced on a granted capability must fail at construction, not silently pass. Avoid the permissive default and the factory bypass (REQ-POS-518).
**Outline delta:** EXTENDS A3 `authority` (enforceability check at configuration time).

### F24 — Extension is middleware merged by name, layered skill sources and always-on AGENTS.md memory

**Claim:** Skills are loaded through the backend protocol from ordered sources where later sources override earlier ones by skill name, with progressive disclosure; memory loads AGENTS.md files into the system prompt on every call; user middleware replaces built-ins by name and new middleware is spliced ahead of the tail.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/skills.ts#L1-L15 (progressive disclosure; sources layered base → user → project → team; backend APIs only); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/middleware/memory.ts#L1-L11 (AGENTS.md spec support; memory always loaded, unlike on-demand skills); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L338-L349 (the last custom `SkillsMiddleware` wins); langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L519-L550 (merge order).
**Retrieved:** 2026-10-21T00:42:11Z–2026-10-21T00:43:30Z
**Counter-evidence:** none found; no skill signing or provenance found in the headers read.
**Implication for the spec:** K5 should support ordered skill sources with last-wins by name and record which source supplied each loaded skill; S6 adds provenance.
**Outline delta:** CONFIRMS A3 `instructions` (AGENTS.md and Agent Skills).

### F25 — Observability is LangSmith metadata, and evaluation is a set of trajectory-asserting suites reported as LangSmith experiments

**Claim:** The compiled agent carries LangSmith metadata (`ls_integration: "deepagents"`), the library has no OpenTelemetry dependency, and `evals/` holds independent vitest suites that run real agents and assert on trajectories, streaming results to LangSmith experiments.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/src/agent.ts#L585-L591 (metadata); negative search `grep -rln opentelemetry libs/deepagents/src libs/deepagents/package.json` returned nothing (local-measurement, 2026-10-21T00:43Z); langchain-ai/deepagentsjs@3f2460333e24:evals/README.md#L1-L8 (docs at pin: trajectory assertions, LangSmith experiments) and langchain-ai/deepagentsjs@3f2460333e24:evals/README.md#L10-L30 (suites for files, HITL, memory, skills, subagents, summarisation, tau2-airline, todos and external benchmarks).
**Retrieved:** 2026-10-21T00:42:11Z–2026-10-21T00:43:30Z
**Counter-evidence:** LangChain's tracer may export OTel elsewhere; that was not read.
**Implication for the spec:** E3 can import Deep Agents' suite categories as fixture ideas; T1 has no OTel precedent to inherit from Deep Agents.
**Outline delta:** CONFIRMS landscape (LangSmith-first observability).

### F26 — Both Deep Agents ACP servers echo the client's protocol version, and "always allow" is remembered per tool name

**Claim:** The JS ACP server returns whatever protocol version the client requested (parsing strings, defaulting to 1), as does the Python ACP server, and the JS permission flow caches "Always allow" or "Always reject" for the tool name for the rest of the session.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:libs/acp/src/server.ts#L379-L387 (requested version echoed); langchain-ai/deepagentsjs@3f2460333e24:libs/acp/src/server.ts#L987-L1005, #L1006-L1028 and #L1029-L1045 (cache keyed by `toolCall.name`; options allow once/always, reject once/always; cancelled outcome returned as `cancelled`); langchain-ai/deepagentsjs@3f2460333e24:libs/acp/package.json#L48-L48 (`@agentclientprotocol/sdk` `^1.1.0`); langchain-ai/deepagents@ac8d8e942a46:libs/acp/deepagents_acp/server.py#L346-L355 (Python echoes `protocol_version`).
**Retrieved:** 2026-10-21T00:42:11Z–2026-10-21T00:43:30Z
**Counter-evidence:** none found.
**Implication for the spec:** H2 must not echo: negotiate to an overlap or refuse (CONVENTIONS §10). For approvals, an "always" decision must be scoped narrower than a tool name (for example tool plus argument pattern) and recorded on the ledger with its scope (REQ-POS-511, REQ-POS-519).
**Outline delta:** CONFIRMS P1 F18 pattern (hosted-agent permission defaults are coarse).

### 3.4 Python and JS feature sets compared

The brief asks for an explicit distinction. "Same" means the same mechanism was read in both trees at the pins; "Python only" or "JS only" means it was found in one tree and searched for, by name, in the other.

| Feature | deepagentsjs @3f2460333e24 (npm `deepagents` 1.15.1) | deepagents (Python) @ac8d8e942a46 (`deepagents` 0.7.29) | Evidence |
|---|---|---|---|
| Core stack | filesystem, `task` subagents, summarisation, patch tool calls, optional async bridge | same, plus `_ParentNotifierMiddleware` in the core | F14 |
| Loop bound | `recursionLimit: 10_000` | `recursion_limit: 9_999` | F14 |
| Default model | `anthropic:claude-sonnet-4-6` | `None`; the implicit Sonnet 4.6 default is deprecated (graph.py L319) | F14 |
| Todo list | opt-in (Codex profile adds it) | opt-in (Codex and Nemotron profiles reference `write_todos`) | F14, F15 |
| Harness profiles | 4 builtin (Opus 4.7, Sonnet 4.6, Haiku 4.5, Codex 5.1–5.3); zod config schema | 5 builtin (adds Nemotron 3 Ultra); `HarnessProfileConfig` YAML/JSON (beta) | F15 |
| Provider (model-construction) profiles | none found | `nvidia`, `openai` (Responses API default), `openrouter` | F15 |
| Sync subagents and fork mode | yes; fork experimental | yes | F16 |
| Async subagents | Agent Protocol client, completion callback (experimental) | Agent Protocol client ("LangSmith deployments"), parent notifier | F17 |
| Backends | state, store, filesystem, composite, local shell, `BaseSandbox`, LangSmith sandbox, ContextHub | same set (`backends/*.py` incl. `context_hub.py`, `langsmith.py`) | F18, F19 |
| Checkpoint channel | `ReducedValue`, full-record merge | `DeltaChannel` on messages and files, snapshot every 50 steps | F20 |
| Self-grading loop | none found | `RubricMiddleware`: grader sub-agent re-opens the loop until `satisfied`, `failed` or `max_iterations` (`middleware/rubric.py` L1–L13, class at L492) | — |
| Sandbox providers | Daytona, Deno, Modal, node-vfs, QuickJS | Daytona, Modal, QuickJS, Runloop, Vercel | F18 |
| Coding-agent product | none in repo | `deepagents-code` 0.1.87 (`dcode`) and `talon` | header |
| ACP server | echoes version; per-tool-name always-allow cache | echoes version | F26 |

Python-only items (rubric middleware, provider profiles, DeltaChannel, the coding-agent product) are mechanisms Heniochos could adopt in TypeScript, but they are not available to a TS adopter of Deep Agents today. JS-only items are the Deno and node-vfs providers.

## 4. MAF Harness dossier

### 4.1 Dossier header

- **Repo / pin:** microsoft/agent-framework@08851e69d722 (commit 2026-10-20T18:14:03Z). The Python harness is `python/packages/core/agent_framework/_harness/` (8,754 lines across ten modules; local-measurement `wc -l`, 2026-10-21T00:47Z) inside `agent-framework-core` 1.22.0; the .NET harness is `dotnet/src/Microsoft.Agents.AI.Harness/` (`HarnessAgent`). P10 screens MAF Workflows at the same pin.
- **Release against pin:** latest release `python-1.22.0` (tag commit 2026-10-15T09:40:40Z), 63 commits before the pin. `git diff --stat python-1.22.0 HEAD` over the files cited below shows changes only in `_loop.py` (stream context handling), `_memory.py`, `_todo.py`, `_mcp.py` (large refactor; legacy-session handling), `_skills.py` and the Docker shell tool (extra run arguments renamed to `unsafe_extra_run_args`). The Docker default flags cited in F34 are identical at the tag (`git show python-1.22.0:…/_docker.py`, lines 11–20 and 76). Claims resting on `_mcp.py` and `_skills.py` lines are marked `unreleased at pin`.
- **Stage:** the harness factory and several parameters are experimental and warn on use (microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L566-L582); shell tooling comes from the pre-release `agent-framework-tools` package.
- **Licence boundary:** MIT (repo `LICENSE`, "Copyright (c) Microsoft Corporation"). Durable Task and Azure Functions integrations live in a separate repository (microsoft/agent-framework@08851e69d722:python/AGENTS.md#L117-L117, docs at pin), not audited.
- **Docs:** https://learn.microsoft.com/en-us/agent-framework/concepts/harness (fetched 2026-10-21T00:50:29Z; page `ms.date` 2026-09-19, `updated_at` 2026-09-28) gives a capability matrix that matches the code read below, including "Agent Skills: enabled by default in .NET; opt-in through a provider or paths in Python".
- **Built or run:** nothing. Static reading only.

### 4.2 Slice table (MAF Harness)

Read windows: orientation 00:47:18Z–00:47:47Z; composition, function loop and approval binding 00:47:47Z–00:48:17Z; todos, modes, memory, file access, approvals and background agents 00:48:17Z–00:49:01Z; compaction, sessions, observability, MCP, skills, .NET and shell tools 00:49:01Z–00:50:07Z (progress.md). Paths are relative to `python/packages/core/agent_framework/` unless shown otherwise.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | Function loop caps model round trips (40), consecutive errors (3), optional call count and wall clock (checked after each batch, approval waits included); optional outer loop driven by a predicate or judge (F28) | `_tools.py#L1866-L1897`, `#L1958-L1972`; `_harness/_loop.py#L229-L262` | 40 iterations; outer loop 10 when enabled | K1, `budget` · steal wall clock that counts approval waits | 0.3 |
| context/compaction | examined | Compaction off unless both token limits are given; then tool-result eviction at 0.5 and truncation at 0.8 of input budget, per model call and after the turn; todos and plan/execute modes are prompt-level providers (F30, F32) | `_harness/_agent.py#L115-L143`; `_compaction.py#L2226-L2258`; `_harness/_mode.py#L223-L242` | todo, mode on; compaction off without limits | K2 · steal two-phase eviction then truncation; avoid silent off-by-default | 0.4 |
| tools/ACI | partial(timebox: tool schema validation and `include_detailed_errors` handling not traced; `FileAccessProvider` edit algorithm not read) | Tools are context-provider-supplied functions with `approval_mode`; file tools are store-backed and confined; web search added when the client supports it (F31, F37) | `_harness/_file_access.py#L1770-L1799`; `_harness/_agent.py#L634-L652` | web search on if supported | K3 · integrate per-tool approval mode | 0.2 |
| permissions/sandbox | examined | Approval responses bind to recorded requests; standing rules by tool name, arguments and server label; local shell needs approval unless explicitly acknowledged unsafe; Docker shell is network-off, non-root, read-only by default (F29, F34) | `_tools.py#L1908-L1921`; `_harness/_tool_approval.py#L379-L398`; `python/packages/tools/agent_framework_tools/shell/_docker.py#L1-L20` | approval middleware on; shell opt-in | S1, S3, S7 · steal approval binding and auto-reject | 0.4 |
| persistence/events | partial(timebox: `FileHistoryProvider`, session state-type registry and Workflows checkpoints not read; Workflows belong to P10) | History persisted after every model call; session snapshots in JSON or MessagePack with atomic replace and last-writer-wins; durable engines live in a separate repo (F33) | `_sessions.py#L1587-L1596`, `#L2004-L2028`; `_harness/_agent.py#L684-L697` | in-memory history | R1, R2 · steal per-model-call persistence | 0.3 |
| extension surface | examined | Three middleware layers (agent, chat, function), ordered context providers, Agent Skills provider with progressive disclosure, hosted Claude Agent SDK package (F27, F37) | `_harness/_agent.py#L169-L203`; `_skills.py#L2080-L2100` | skills opt-in (Python), on (.NET) | `compose`, K5, H1 · steal provider ordering rules | 0.2 |
| observability/eval hooks | partial(timebox: `python/packages/lab` evaluation modules (gaia, tau2, lightning) not read) | OTel on by default with metadata only; content is an explicit opt-in; GenAI semconv baseline v1.36.0 but defaults to the "latest experimental" conventions (F35) | `observability.py#L971-L975`, `#L998-L1030`; `_mcp.py#L2420-L2441` | instrumentation on; sensitive data off | T1 · steal content-off default and explicit semconv selection | 0.2 |
| multi-agent | examined | Background agents run concurrently, each in its own session, with start, wait-for-first, results, continue and clear tools; 300 s wait timeout; documented injection and exfiltration risk (F36) | `_harness/_background_agents.py#L268-L294` | opt-in | W1, W3 · steal wait-for-first; add budget and authority | 0.2 |
| protocols | partial(timebox: MCP negotiated revision depends on the `mcp` SDK, not read; A2A and AG-UI package code not read beyond manifests) | MCP client on `mcp>=2.2.0,<3` with OTel recording of the negotiated version; A2A `a2a-sdk>=1.0.0,<2`; AG-UI `<0.2`; hosting packages for MCP and A2A (F37) | `python/packages/core/pyproject.toml#L38-L38`; `python/packages/a2a/pyproject.toml#L28-L28` | — | H2, K3 · integrate | 0.2 |

Orientation took about 0.5 minutes.

### 4.3 Findings (MAF Harness)

### F27 — The MAF Harness is a factory over existing primitives: ordered context providers, ordered middleware and a fixed chat pipeline

**Claim:** `create_harness_agent` (Python) and `HarnessAgent` (.NET) build a normal framework agent from a chat client by wiring function invocation, per-service-call history persistence, optional compaction, an ordered list of context providers (history, compaction, todo, mode, file memory, then opt-in file access, skills, background agents, shell environment and user providers) and an ordered middleware list (tool approval outermost, an optional loop outside it, message injection, then user middleware).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L3-L8 (factory purpose); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L169-L203 (history first, then compaction, todo, mode, file memory, file access); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L204-L228 (skills, background agents, shell provider, user providers); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L356-L371 (documented composition); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L659-L682 (approval outermost "like the .NET harness"; loop prepended when a predicate is given; message injection always on); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L684-L703 (`Agent(..., require_per_service_call_history_persistence=True)`; telemetry provider name); microsoft/agent-framework@08851e69d722:dotnet/src/Microsoft.Agents.AI.Harness/HarnessAgent.cs#L29-L53 (.NET chat pipeline inner to outer and default/optional providers) and microsoft/agent-framework@08851e69d722:dotnet/src/Microsoft.Agents.AI.Harness/HarnessAgent.cs#L54-L79 (decorators: tool approval, OpenTelemetry, loop outermost when evaluators exist; hosted web search default). Docs (https://learn.microsoft.com/en-us/agent-framework/concepts/harness, 2026-10-21T00:50:29Z): "The Harness composes existing Agent Framework building blocks rather than defining a separate agent runtime".
**Retrieved:** 2026-10-21T00:47:47Z–2026-10-21T00:50:07Z (code); 2026-10-21T00:50:29Z (web)
**Counter-evidence:** `ToolApprovalMiddleware`'s own docstring calls it "opt-in" (`_tool_approval.py` L382), while the factory enables it by default; the factory is the authority for harness behaviour (implementation over docstring).
**Implication for the spec:** MAF shows the "harness = factory over parts, result is a normal agent" pattern in two languages with one capability matrix, which is the A3 `kernel`-as-composition stance. Its ordering is hard-coded in the factory rather than declared by components (contrast Pydantic F1); Heniochos should declare ordering on components so a hand-rolled harness reproduces it without the factory (REQ-POS-500).
**Outline delta:** CONFIRMS A3 F12 and OL-036 (parts adoptable without the kernel); EXTENDS landscape row *MAF* — MAF now ships a harness, not only workflows and agents.

### F28 — The function loop has round-trip, error, call-count and wall-clock limits, and the wall clock includes approval waits

**Claim:** MAF's function-invocation loop defaults to 40 model round trips and 3 consecutive errors, offers best-effort `max_function_calls` and `max_duration_seconds` (checked after each parallel batch, with approval waiting time counted so unattended sessions stay bounded), runs a response's tool calls concurrently by default, and the harness's optional outer loop re-runs the whole agent until a predicate or judge stops it, capped at 10 iterations by default.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L108-L109 (`DEFAULT_MAX_ITERATIONS = 40`, `DEFAULT_MAX_CONSECUTIVE_ERRORS_PER_REQUEST = 3`); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L1866-L1897 (limit semantics; best-effort after-batch checks; duration includes approval waits); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L1958-L1972 (normalised defaults: no call or time limit, concurrency on, detailed errors off); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_loop.py#L126-L126 (`DEFAULT_MAX_ITERATIONS = 10` for the outer loop); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_loop.py#L229-L262 (re-run until `should_continue` says stop; `with_judge` variant; feedback log carried between iterations); .NET exposes `MaximumIterationsPerRequest` (microsoft/agent-framework@08851e69d722:dotnet/src/Microsoft.Agents.AI.Harness/HarnessAgentOptions.cs#L180-L185).
**Retrieved:** 2026-10-21T00:47:47Z–2026-10-21T00:48:17Z
**Counter-evidence:** none found. No token or cost budget exists in the loop; the after-batch check means a 20-call batch can exceed a limit of 10 (stated in the docstring).
**Implication for the spec:** The `budget` part should carry a wall-clock dimension that includes human wait time, and should state whether each limit is checked before or after a batch; Heniochos's reservation model (F3) should check before dispatch (REQ-POS-502).
**Outline delta:** EXTENDS P1/P2 budget findings (MAF adds call-count and wall-clock limits, still no tokens or cost).

### F29 — Approval responses are bound to the requests the framework recorded, so a replayed or fabricated approval cannot authorise a tool

**Claim:** By default a local `function_approval_response` authorises execution only when it matches a pending request the framework recorded in an authoritative session, so approvals replayed or fabricated in caller-supplied history cannot authorise anything, resuming requires the same session, and in .NET any recorded request left unanswered at the next run is rejected without executing; standing "don't ask again" rules match by tool name, optional canonical arguments and hosted server label, with a documented warning that a different tool with the same name (for example from MCP) can match an old rule.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L1908-L1921 (binding semantics; hosted approvals pass through; terminal approvals in replayed transcripts are settled history); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_tools.py#L1971-L1971 (`disable_approval_response_binding: False`); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_tool_approval.py#L107-L132 (`ToolApprovalRule`: tool name, optional arguments, server label); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_tool_approval.py#L379-L398 (rules persist in the session and are not tied to the tool instance; same-name risk); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_tool_approval.py#L414-L423 (auto-approval callbacks may match any same-named tool); microsoft/agent-framework@08851e69d722:dotnet/src/Microsoft.Agents.AI.Harness/HarnessAgentOptions.cs#L221-L237 (.NET binding is the outermost decorator; unanswered requests auto-rejected; rejections recorded before tool results).
**Retrieved:** 2026-10-21T00:47:47Z–2026-10-21T00:49:01Z
**Counter-evidence:** Automatic rejection of unanswered requests was read in the .NET options only; the Python equivalent was not located in the files read.
**Implication for the spec:** This is the strongest approval-integrity mechanism seen in the P audits so far and should be adopted for S7/`authority`: an approval is valid only against a ledger-recorded request id with the exact call it approved; unanswered requests become explicit rejections on the ledger; standing rules bind to a tool identity (name plus version or digest), not a bare name (REQ-POS-519, REQ-POS-520).
**Outline delta:** EXTENDS A3 F5 (approval outside the harness) with replay protection; CONTRADICTS nothing.

### F30 — Todos and plan/execute modes are session-state providers; modes change instructions only

**Claim:** `TodoProvider` keeps todo items in session state (or a file store) and exposes add, complete (with reasons), remove and query tools, and `AgentModeProvider` keeps a current mode (default `plan` and `execute`) in session state and injects that mode's instructions, without restricting tools; the default plan-mode text tells the model to write the plan to a memory file so it survives compaction.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_todo.py#L414-L428 (todo tools and stores); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_mode.py#L223-L242 (mode in session state, included in instructions; `mode_set`/`mode_get`; external helpers); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_mode.py#L40-L61 (plan: clarify, build todos, write plan to a memory file, ask approval to switch) and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_mode.py#L62-L77 (execute: work autonomously). A search of `_mode.py` for read-only, restrict or block found no tool gating (local-measurement `grep`, 2026-10-21T00:48Z).
**Retrieved:** 2026-10-21T00:48:17Z–2026-10-21T00:49:01Z
**Counter-evidence:** The todo module changed after `python-1.22.0` (19 lines); the tool list cited was not among the changes inspected.
**Implication for the spec:** A "mode" that only changes prompt text is not an authority mode. Heniochos should separate model-facing mode (instructions) from authority profiles enforced by `authority`, and say so in the glossary (REQ-POS-521).
**Outline delta:** EXTENDS A3 glossary (mode is an overloaded term).

### F31 — File memory is on by default, scoped per session by an injective key; shared file access is opt-in and every file tool requires approval

**Claim:** The harness adds `FileMemoryProvider` by default with a store rooted at `{cwd}/agent-file-memory`, isolating memories per session via a storage-key derivation that is injective for practical lengths; `FileAccessProvider` is added only when a store is supplied, is shared across sessions unless `session_scoped=True`, and registers every tool with `approval_mode="always_require"`; the disk store rejects traversal and symlinks (with `O_NOFOLLOW` on POSIX) and says it is not a sandbox.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L185-L202 (file memory default store; file access only with a store); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_file_memory.py#L246-L268 (tools; per-session isolation; injective scope key); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_file_access.py#L1202-L1222 (lexical traversal rejected; symlinks rejected; Windows best-effort; "not a sandbox against a hostile process"); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_file_access.py#L1770-L1799 (tools; shared by default; session-scoped option) and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_file_access.py#L1800-L1814 (all tools `always_require` by default; approval disabled only explicitly).
**Retrieved:** 2026-10-21T00:48:17Z–2026-10-21T00:49:01Z
**Counter-evidence:** none found. A default memory store in the process working directory means two harness agents started in one directory share the root, though not the session folder.
**Implication for the spec:** K5 memory should default to per-run or per-conversation scoping with an injective key derivation, and S3 should treat writes to shared stores as approval-gated by default.
**Outline delta:** CONFIRMS A3 `instructions` memory-hierarchy item (C1).

### F32 — Compaction is two-phase eviction then truncation over a computed input budget, and the harness turns it on only when both token limits are given

**Claim:** `ContextWindowCompactionStrategy` derives an input budget from the context window and output limit, collapses older tool-call groups into summaries above 0.5 of that budget, removes oldest non-system groups above 0.8, refreshes counts between phases and preserves protected groups with a warning; the harness runs it per model call (inside per-service-call persistence) and again on persisted history after the turn, but only when both `max_context_window_tokens` and `max_output_tokens` are supplied.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L93-L114 (before-phase as the agent's per-call compaction option; after-phase on a provider; issue #7011 reasoning); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L115-L143 (default strategy only when both token parameters are given; caller strategies win per phase); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_compaction.py#L2226-L2258 (two phases; thresholds 0.5 and 0.8); other strategies present: `TruncationStrategy`, `SlidingWindowStrategy`, `SelectiveToolCallCompactionStrategy`, `ToolResultCompactionStrategy`, `SummarizationStrategy`, `TokenBudgetComposedStrategy` (class lines 1183, 1267, 1313, 1366, 1722, 1933; local-measurement `grep -n '^class .*Strategy'`, 2026-10-21T00:49Z); .NET: compaction only with both limits (microsoft/agent-framework@08851e69d722:dotnet/src/Microsoft.Agents.AI.Harness/HarnessAgent.cs#L35-L35).
**Retrieved:** 2026-10-21T00:49:01Z–2026-10-21T00:50:07Z
**Counter-evidence:** The docs page states the same condition ("Enabled when token limits or a custom strategy are supplied"), so the default-off behaviour is documented.
**Implication for the spec:** K2 should never silently disable compaction for want of a configuration value: resolve the window from a model profile (as Pydantic F7 and Deep Agents F21 do) and record the resolved budget on the run (REQ-POS-506).
**Outline delta:** EXTENDS A3 `context` (eviction-before-truncation ordering).

### F33 — History is persisted after every model call, and session snapshots use atomic replace with last-writer-wins

**Claim:** With the harness's mandatory per-service-call persistence, history providers are loaded before and persisted after each individual model call inside a tool loop (for crash recovery), and the experimental `FileSessionStore` writes whole versioned session snapshots as JSON or MessagePack via temp-file-and-rename, with last-writer-wins across processes and no encryption.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_sessions.py#L1587-L1596 (load before, persist after each model call); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L684-L697 (`require_per_service_call_history_persistence=True`); microsoft/agent-framework@08851e69d722:dotnet/src/Microsoft.Agents.AI.Harness/HarnessAgent.cs#L34-L34 (".. enabling crash recovery and history inspection"); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_sessions.py#L2004-L2028 (snapshot format, atomic replace, versioned envelope, plaintext, last-writer-wins).
**Retrieved:** 2026-10-21T00:49:01Z–2026-10-21T00:50:07Z
**Counter-evidence:** Per-call history persistence records messages, not effect intents; a crash during a tool call leaves no "started" record comparable to Pydantic's F6 (not found in the files read).
**Implication for the spec:** Supports R2's per-step append (ledger events after each model call) and shows the gap Heniochos fills: effect intent before the side effect, and single-writer fencing instead of last-writer-wins (REQ-POS-505).
**Outline delta:** CONFIRMS A3 `ledger` direction; EXTENDS P1 F9 (snapshot stores are the incumbent norm).

### F34 — The shell is opt-in; the local shell requires approval unless the caller acknowledges it is unsafe, and the Docker shell is locked down by default

**Claim:** The harness wires a shell only when a `shell_executor` is supplied; `LocalShellTool` registers with `approval_mode="always_require"` and refuses `never_require` unless `acknowledge_unsafe=True`; `DockerShellTool` launches with `--network none`, user `65534:65534`, a read-only root, bounded memory and pids, `--cap-drop=ALL`, `no-new-privileges` and a `/tmp` tmpfs.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L231-L256 (shell built only from an executor exposing `as_function()`) and microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_agent.py#L258-L272 (skipped with a warning if the client lacks shell support); microsoft/agent-framework@08851e69d722:python/packages/tools/agent_framework_tools/shell/_tool.py#L160-L175 ("disables the only built-in security boundary of LocalShellTool"; `ShellPolicy` "is a UX pre-filter, not a defense"); microsoft/agent-framework@08851e69d722:python/packages/tools/agent_framework_tools/shell/_docker.py#L1-L20 (default flags) and microsoft/agent-framework@08851e69d722:python/packages/tools/agent_framework_tools/shell/_docker.py#L76-L76 (`DEFAULT_NETWORK = "none"`).
**Retrieved:** 2026-10-21T00:49:01Z–2026-10-21T00:50:07Z
**Counter-evidence:** The Docker extra-arguments guard was renamed and reworked after `python-1.22.0` (unreleased at pin); the default flags are unchanged at the tag.
**Implication for the spec:** For S1/S2, MAF's Docker defaults are a concrete public baseline for a container backend (no network, non-root, read-only root, all capabilities dropped); and "approval is the only boundary of a host shell, so turning it off needs an explicit unsafe acknowledgement" is a rule worth adopting where Heniochos permits an unsandboxed backend at all (REQ-POS-522).
**Outline delta:** CONFIRMS T2 stance (default-on isolation is achievable); EXTENDS S2 candidate baselines.

### F35 — Telemetry is on by default without content, and the GenAI semantic-convention revision is an explicit, documented choice

**Claim:** MAF emits OpenTelemetry by default limited to metadata, makes content capture a separate opt-in (`enable_sensitive_data`, default false), treats GenAI semconv v1.36.0 as the baseline but defaults to the newer "latest experimental" conventions via `OTEL_SEMCONV_STABILITY_OPT_IN`, and records the negotiated MCP protocol version on MCP client spans.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/observability.py#L971-L975 (`gen_ai_latest_experimental` token; v1.36.0 baseline; link to semconv v1.37.0 docs); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/observability.py#L998-L1030 (metadata only by default; sensitive data opt-in; instrumentation on; message events only with sensitive data; default selects latest conventions unlike upstream); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/observability.py#L225-L233 (`gen_ai.provider.name` and the GenAI span specs); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_mcp.py#L2420-L2441 (MCP initialize span records `protocol_version`; unnegotiated caller sessions initialised as legacy; unreleased at pin).
**Retrieved:** 2026-10-21T00:49:01Z–2026-10-21T00:50:07Z
**Counter-evidence:** none found. The default departs from upstream OTel's baseline default, which a consumer pinned to v1.36.0 must override.
**Implication for the spec:** T1 should, like MAF, name the semconv revision it emits, allow an explicit opt-in to newer conventions, keep content off by default (unlike Pydantic F10), and record negotiated protocol versions as span attributes and ledger fields (REQ-POS-509).
**Outline delta:** CONFIRMS A2 standards-pin approach (explicit revision selection).

### F36 — Background agents are concurrent child runs in their own sessions with a wait-for-first tool and a documented injection risk

**Claim:** `BackgroundAgentsProvider` lets a parent start tasks on named child agents, each in its own session and running concurrently, wait for the first of several to finish (300 s default timeout that leaves tasks running), fetch results, continue a finished task's session and clear it, and documents that a child can exfiltrate delegated input or return adversarial output.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_background_agents.py#L30-L30 (`DEFAULT_BACKGROUND_AGENTS_WAIT_TIMEOUT_SECONDS = 300`); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_harness/_background_agents.py#L268-L294 (tools; own session; security considerations).
**Retrieved:** 2026-10-21T00:48:17Z–2026-10-21T00:49:01Z
**Counter-evidence:** none found; no budget or authority propagation to children was found in the docstring or factory.
**Implication for the spec:** W1/W3 should provide wait-for-first over child runs and treat child output as untrusted input to the parent (S5 provenance label), and should propagate attenuated budget and authority, which MAF does not (REQ-POS-515).
**Outline delta:** CONFIRMS A3 `subagents`; EXTENDS S5 with a public statement of the child-output injection risk.

### F37 — MAF covers MCP, A2A and AG-UI through SDK dependencies, hosts MCP and A2A endpoints, wraps the Claude Agent SDK, and loads Agent Skills by progressive disclosure

**Claim:** At the pin, `agent-framework-core` depends on `mcp>=2.2.0,<3`, the A2A package on `a2a-sdk>=1.0.0,<2` and the AG-UI package on `ag-ui-protocol>=0.1.19,<0.2`; separate `hosting-mcp` and `hosting-a2a` packages expose agents, a `claude` package wraps the Claude Agent SDK as an agent, and `SkillsProvider` follows the Agent Skills specification's advertise, load and read-resource steps with XML-escaped metadata and traversal-guarded resource reads.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** microsoft/agent-framework@08851e69d722:python/packages/core/pyproject.toml#L38-L38; microsoft/agent-framework@08851e69d722:python/packages/a2a/pyproject.toml#L28-L28; microsoft/agent-framework@08851e69d722:python/packages/ag-ui/pyproject.toml#L28-L28; package directories `hosting-mcp`, `hosting-a2a`, `claude` (local-measurement `ls python/packages`, 2026-10-21T00:47Z); microsoft/agent-framework@08851e69d722:python/packages/claude/agent_framework_claude/__init__.py#L1-L5 (`ClaudeAgent`); microsoft/agent-framework@08851e69d722:python/packages/core/agent_framework/_skills.py#L2080-L2100 (progressive disclosure per agentskills.io; security notes; unreleased at pin, since `_skills.py` changed after `python-1.22.0`).
**Retrieved:** 2026-10-21T00:49:01Z–2026-10-21T00:50:07Z
**Counter-evidence:** none found. Which MCP revisions `mcp` 2.x negotiates was not read.
**Implication for the spec:** For H1, MAF's Claude Agent SDK wrapper is a second public precedent (after P1's Mastra) for hosting a vendor harness as an agent; H2 should check that Heniochos's A2A and MCP exposure interoperates with MAF's hosting packages as fixtures.
**Outline delta:** EXTENDS landscape row *MAF* (A2A 1.x SDK, AG-UI, MCP hosting, Claude Agent SDK wrapper at the pin).

### 4.4 Python and .NET harness differences (MAF)

| Capability | Python `create_harness_agent` | .NET `HarnessAgent` | Evidence |
|---|---|---|---|
| Agent Skills | opt-in (`skills_provider` or `skills_paths`) | on by default (`DisableAgentSkillsProvider`) | F27; docs matrix |
| OpenTelemetry | instrumentation on by default via settings; harness sets provider name | `OpenTelemetryAgent` decorator on by default | F27, F35 |
| Unanswered approval requests | binding on by default; auto-reject not located | auto-rejected at next run | F29 |
| Outer loop | `loop_should_continue` predicate or judge | `LoopEvaluators` | F28 |
| Shell | factory wires `shell_executor` (pre-release tools package) | composed from the shell package | F34; docs matrix |

## 5. Comparative dossier: composition models and harness-profile mechanics

### 5.1 Composition models side by side

All three libraries answer the same question — how to get from a general agent loop to a long-running coding or research agent without a new runtime — and all three answer "compose parts on top of the existing loop". They differ in what the part is, who decides the order, and whether the composed agent can be taken apart.

| Dimension | Pydantic AI Harness | Deep Agents JS (Python parity) | MAF Harness | Heniochos implication (A3 part) |
|---|---|---|---|---|
| Unit of composition | One type: `AbstractCapability` (instructions, settings, tools, hooks, workspace) (F1) | LangChain `AgentMiddleware` plus a `BackendProtocol` and declarative subagent specs (F14, F18) | Three kinds: context providers, three middleware layers, chat-client decorators (F27) | `compose`: one component type with typed slots is easiest to explain and to adopt piecemeal |
| Who orders parts | Each capability declares `position`, `wraps`, `wrapped_by`, `requires`; a stable topological sort (F1) | `createDeepAgent` hard-codes core and tail; user middleware replaces built-ins by name and is spliced between them (F14) | `create_harness_agent` hard-codes provider and middleware order (F27) | Declared ordering on components (Pydantic), so a hand-rolled harness gets the same order without the factory (OL-036) |
| Duplicates | Same `id` merges field-wise; a run-level capability overrides its agent-level namesake (F2) | Same middleware `name` replaces; profile middleware merges by name (F14, F15) | Not addressed in the files read | Identity-based merge with a typed collision error |
| Complete agents | `Coder`, `Researcher` are `CombinedCapability` lists you can rebuild from parts (F1) | `createDeepAgent` is the complete agent; the general-purpose subagent is auto-added (F14, F16) | `create_harness_agent` / `HarnessAgent` return a normal framework agent (F27) | `reference-agent` is a published list of parts, not a privileged class |
| Declarative form | Capability specs in YAML/JSON (`Agent.from_spec`) (F2) | Profile configs in zod (JS) and YAML/JSON (Python beta) (F15) | Separate `declarative` package (not read) | `compose` agent-definition schema (C1) |
| Lazy parts | `defer_loading` + `load_capability`; skills ride on it (F2) | Skills progressive disclosure (F24) | Skills advertise → load → read resource (F37) | `instructions`: one lazy-loading mechanism for skills and tools |
| Workspace / execution seam | Frozen structural `WorkspaceBackend` protocol with lifecycle rules; harness never picks one (F4) | `BackendProtocolV2`, optional `execute`; default state backend has no shell (F18) | Shell only via an explicit `shell_executor`; file stores for memory and access (F31, F34) | `sandbox` `ExecHandle`: Pydantic's lifecycle contract plus Deep Agents' file-only vs execution split |
| Durability | Engine as one innermost capability over a declarative engine spec; six engines in repo (F5); `StepPersistence` effect ledger (F6) | LangGraph checkpointer and store passed through; Python uses `DeltaChannel` (F20) | Per-model-call history persistence; durable engines in a separate repo (F33) | `effects` + `engine-adapters`: Pydantic's seam for R6, Pydantic's effect states for R3 |
| Approval | Deferred-tool run exit; reviewer may only approve (F9) | LangChain HITL `interruptOn`, opt-in (F23) | Bound approval responses, standing rules, on by default (F29) | `authority`: MAF's binding + Pydantic's approve-only reviewer + Deep Agents' configuration refusal |
| Budgets | `request_limit=50`; token and cost limits off; `SpendLimits` brake (F3) | `recursionLimit` 10,000 only (F14) | 40 round trips, 3 errors, optional calls and wall clock (F28) | `budget`: none of the three reserves before dispatch or attenuates for children |
| Subagents | Fresh run, shared usage counter, depth 3 (F11) | Isolated by state-key exclusion; fork mode; remote async (F16, F17) | Background child sessions, wait-for-first (F36) | `subagents`: isolation list + shared counter + attenuated authority (none has the last) |
| Telemetry | OTel GenAI attributes, content on by default (F10) | LangSmith metadata only (F25) | OTel on, content off, explicit semconv choice (F35) | `trace`: MAF's defaults, Pydantic's "deferral is not an error" |
| Languages | Python | TypeScript and Python, diverging (§3.4) | Python and .NET, one capability matrix (§4.4) | Heniochos is TS-first; Deep Agents JS is the only TS peer here |

Three observations follow.
1. **Declared versus factory ordering.** Pydantic is the only one of the three in which a part carries its own ordering constraints. In Deep Agents and MAF the order lives in a factory, so a user who builds the agent by hand must copy the factory's order. That matters for H7/OL-036: a part is only adoptable without the kernel if its placement rules travel with it.
2. **The composed agent is an ordinary agent everywhere.** No library introduces a second runtime. This supports A3 F10 (libraries, not frameworks) and argues against a Heniochos "harness object" distinct from a run of the kernel.
3. **Safety defaults are the clearest differentiator among the three.** MAF defaults to approvals, content-off telemetry and a locked-down container; Deep Agents defaults to a backend with no shell; Pydantic's Coder defaults to unrestricted commands in whatever workspace is attached. Heniochos's T2 stance (default-on isolation) has public precedent in MAF's Docker defaults and Deep Agents' state backend.

### 5.2 Harness-profile mechanics

"Harness profile" (OL-034, H5) means configuration that changes the harness, not the model's wire format, for a given model or provider.

| Aspect | Deep Agents JS / Python | Pydantic AI | MAF |
|---|---|---|---|
| Exists | Yes: `HarnessProfile` registry (F15) | No harness profile found: `ModelProfile` describes request construction and model capabilities (pydantic/pydantic-ai@1935d2890277:pydantic_ai_slim/pydantic_ai/profiles/__init__.py#L55-L67), and Coder's instructions have no per-model branches (`grep` of `coder/_instructions.py`, 2026-10-21T00:53Z) | No profile mechanism found in `_harness/` or the .NET harness (`grep -rli profile`, 2026-10-21T00:53:50Z) |
| Key | `provider` or `provider:model`; exact merged over provider (F15) | — | — |
| What it can change | base prompt, prompt suffix, tool descriptions, visible tools, middleware (add/remove, two required), general-purpose subagent (F15) | — | — |
| Scope | main agent, each subagent by its own model, general-purpose subagent (F15) | — | — |
| Built-ins | 4 (JS) / 5 (Python); all prompt suffixes, Codex adds the todo middleware (F15) | — | — |
| Provenance of a rule | A code comment at most ("tuned to the model's documented behaviors"); no eval link, date or re-check trigger (F15) | — | — |
| Recorded at run time | Not found | — | — |

The mechanism Heniochos needs is therefore Deep Agents' registry plus three things none of the three has: an assumption-debt record on every conditioned rule, the resolved profile recorded on the run ledger, and an experiment path (E2) that can retire a rule when the model no longer needs it (REQ-POS-513, REQ-POS-514). Deep Agents' own changelog shows why retirement matters: 1.12.0 removed most prescriptive prompting because "current models don't need as verbose of prompting guidance" (langchain-ai/deepagentsjs@3f2460333e24:libs/deepagents/CHANGELOG.md#L204-L212), a change made by judgement with no recorded evidence.

## 6. Assessment: steal / avoid / integrate

Parts are named by their A3 part id (`docs/design/A3_artifacts/parts.csv`) with the owning unit in brackets. "Steal" means re-derive the idea; all three projects are MIT, but nothing is copied.

**Steal**
1. `compose` [K7]: one component type with declared ordering (`position` outermost/innermost, `wraps`, `wrapped_by`, `requires`), stable topological sort with typed conflict errors, identity-based merge of duplicates, and complete agents as plain component lists (Pydantic F1, F2).
2. `compose` / `instructions` [K7, K5]: deferred loading as the single mechanism for skills and rarely used tool groups, with a model-visible catalogue entry and a load event (Pydantic F2; Deep Agents F24; MAF F37). Ordered skill sources with last-wins by name (Deep Agents F24).
3. `profiles` [K4, I3]: the Deep Agents harness-profile registry — `provider` and `provider:model` keys, exact-over-provider merge, per-subagent resolution, declarative config — extended with assumption-debt records (F15, §5.2).
4. `sandbox` [S1, S2]: Pydantic's workspace lifecycle contract (lazy create, attach by ref, ref recorded before setup, never destroy at run end, exit code as data, typed errors so engines retry only transient failures, frozen protocols with optional `Supports*` extensions) (F4); Deep Agents' split between file-only and execution-capable backends with a state backend as the safe default (F18); MAF's Docker defaults (network none, non-root, read-only root, all capabilities dropped) as the container baseline (F34).
5. `authority` [S3, S7]: MAF approval-response binding to recorded requests and automatic rejection of unanswered ones (F29); Pydantic's approve-only reviewer model (F9); Deep Agents' construction-time refusal of path rules that cannot be enforced on a granted shell (F23); MAF's "turning off approval on a host shell requires an explicit unsafe acknowledgement" (F34).
6. `effects` / `ledger` [R3, R1]: Pydantic `StepPersistence`'s three-state effect record (started, settled, unknown after crash) and "resume only from complete frontiers by default" (F6); MAF's persistence after every model call (F33); Python Deep Agents' delta-plus-periodic-snapshot storage for long runs (F20).
7. `engine-adapters` [R6]: Pydantic's declarative engine spec plus operation backend, one engine per run, innermost placement, models and credentials resolved by id on the far side (F5).
8. `context` [K2]: compaction as an ordered strategy list (cheap → expensive) with model-relative triggers, cache-aware batching, pins and a deterministic receipt (Pydantic F7); eviction before truncation (MAF F32); evicted history kept addressable (Deep Agents F21).
9. `tools` [K3]: repair before validation as a named transform (Pydantic F8); atomic multi-replacement exact edits (Pydantic F8, Deep Agents F22); spill large results to a handle by default (Pydantic F8, Deep Agents F21).
10. `budget` [T3, K1]: check the step budget before any wrapper can short-circuit a step (Pydantic F3); a wall-clock dimension that includes human approval waits (MAF F28); shared usage counter across a subagent tree by default (Pydantic F11).
11. `subagents` [W1]: an explicit, versioned inheritance list for children (Deep Agents F16); wait-for-first over background children (MAF F36).
12. `trace` [T1]: telemetry on with content off, explicit semconv revision selection (MAF F35); approval waits and deferrals are not error spans (Pydantic F10).

**Avoid**
1. Factory-owned ordering (Deep Agents F14, MAF F27): placement rules must travel with the component, or hand-rolled adoption breaks (OL-036).
2. A recursion count as the only loop bound (Deep Agents F14), and step-only defaults with tokens and cost unbounded (Pydantic F3, MAF F28).
3. A shipped reference agent that runs unrestricted commands on an unsandboxed workspace by default (Pydantic F9).
4. Permissive-by-default path rules and policy checks that a factory argument bypasses (Deep Agents F23).
5. "Always allow" scoped to a bare tool name, and standing rules that a same-named tool from another source can match (Deep Agents F26; MAF warns about this itself in F29).
6. ACP version echo or silent fallback to the agent's latest version (Deep Agents F26, Pydantic F12): negotiate an overlap or refuse.
7. Compaction that is silently off because a configuration value was not supplied (MAF F32).
8. Telemetry content capture on by default (Pydantic F10).
9. Modes that change only prompt text but are named like authority modes (MAF F30).
10. Profiles without provenance or expiry (Deep Agents F15).

**Integrate**
1. `hosting` [H1]: Pydantic `Coder`, Deep Agents and the MAF harness agent are candidate hosted participants for comparison runs; Pydantic already documents a Harbor/Terminal-Bench playbook (F13), and MAF wraps the Claude Agent SDK (F37).
2. `expose` / `server` [H2, U4]: expose Heniochos runs over a thread/run API that a Deep Agents parent can drive as an async subagent (F17); interop fixtures against Pydantic's ACP agent, Deep Agents' ACP server and MAF's `hosting-mcp`/`hosting-a2a` (F12, F26, F37).
3. `evals` [E3]: Deep Agents' behavioural suite categories (files, HITL, memory, skills, subagents, summarisation, tau2-airline) as fixture ideas (F25); Pydantic `OnlineEvaluation` as a pattern for post-run scoring on the same run record (F10).
4. `trace` [T1]: read MAF's and Pydantic's OTel GenAI spans as import formats for externally produced traces.

**Compete / integrate / host verdicts (OL-060, OL-061)**

| Project | Verdict | Why |
|---|---|---|
| Pydantic AI Harness | compete (Python capability library); host (as a participant); integrate at protocol edges | Closest design to the library-of-parts thesis, but Python-only, unsandboxed by default, no unified run ledger across durability, telemetry and evals |
| Deep Agents JS (and Python) | compete (TS batteries harness); host and integrate (Agent Protocol threads, ACP) | The only TypeScript peer here; strong profiles and backends, weak budgets and approvals; Python and JS feature sets diverge |
| MAF Harness | compete on governance defaults; integrate (A2A, MCP hosting, OTel); host via its normal agent interface | Best approval integrity and safest defaults of the three, but Python/.NET only and no effect ledger |

**Which MAF patterns transfer to TypeScript (brief question 4).** All of the following are language-neutral and depend on nothing .NET- or Python-specific: approval-response binding and auto-rejection (F29); per-model-call persistence (F33); two-phase compaction (F32); wait-for-first background children (F36); the unsafe-acknowledgement rule and Docker defaults (F34); content-off telemetry with explicit semconv selection (F35). The factory itself (F27) transfers least well, because its ordering is hard-coded; in TS it should become declared component ordering as in item Steal 1.

## 7. Discovered projects (OL-013)

Forge metadata from `gh api repos/<owner>/<repo>` and `gh api repos/<owner>/<repo>/commits/<default_branch>` at 2026-10-21T00:53:30Z–00:53:35Z. None of these names appears in `docs/0_landscape_and_scope.md`, the P discovered-projects CSVs, the A1 coverage file or the A2 pin manifest (local-measurement `grep -ril`, 2026-10-21T00:52Z). Self-descriptions are `vendor-claim`. None was read beyond metadata.

| Repo @ HEAD at probe | Reported licence | Role (source) | Suggested owner |
|---|---|---|---|
| datalayer/fasta2a@578627682712361aaf5c0ecbaa29a6884711ffee | MIT | "Convert an AI Agent into a A2A server" (forge description); Pydantic AI's A2A docs redirect here (F12) | H2 (A2A exposure fixtures) |
| microsoft/agent-framework-durable-extension@ba6388c1d6d73d3d696b1858687c15952c843472 | MIT | Durable Task extension for MAF (forge description; MAF `python/AGENTS.md` L117) | R6 (engine adapters); P10 |
| pydantic/monty@996f6499b2535e8cec18826e80e9f9a4d0037242 | MIT | "A secure Python sandbox, written in Rust, for code written by AI" (forge description); used by Pydantic `code_mode` and MAF `monty` packages | S1 / K3 (code mode, C1) |
| earendil-works/absurd@3cfc64f10b0bef7ff159ec4e01a4ae76424c8d05 | Apache-2.0 | "An experiment in durability" (forge description); backs Pydantic's `AbsurdDurability` (F5) | R6 |
| Kludex/pgtask@4de9289baf620b995650d2713374edc6c7265079 | MIT | "PostgreSQL-native durable task and workflow engine" (forge description); backs Pydantic's `PGTaskDurability` (F5) | R6 |
| hyperlight-dev/hyperlight@5e2d3eb72e6bce8d28014574d390b95704fa734b | Apache-2.0 | Embedded micro-VM manager for untrusted code (forge description); MAF `hyperlight` package and `HyperlightCodeActProvider` | S1 / S2 |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does each project implement each standard vertical slice, and what does that imply for Heniochos parts? | §2.2, §3.2, §4.2 (27 slice rows); §6 | partial — 11 slices are `partial(timebox: …)` with the unread files listed (mostly upstream LangChain/LangGraph and protocol-SDK internals); none is `n/a` |
| 2 | How does the Pydantic AI capability primitive compose (30+ capabilities; Coder/Researcher), and how do workspaces and DBOS/Temporal plug in? | F1, F2, F4, F5, F6; §5.1 | answered |
| 3 | How do Deep Agents' harness profiles, async subagents, backends, DeltaChannel checkpoints and ContextHub work in deepagentsjs specifically? | F14–F21; §3.4; §5.2 | answered (DeltaChannel: Python-only at the pins, F20) |
| 4 | What does the MAF Harness Agent compose (compaction, todos, modes, file memory, approvals, middleware), and which patterns transfer to TS? | F27–F37; §4.4; §6 "Which MAF patterns transfer" | answered |
| D | Deliverable: comparative dossier of composition models and harness-profile mechanics | §5.1, §5.2 | answered |
| A | Acceptance: steal / avoid / integrate mapped to A3 parts; Python vs JS Deep Agents distinguished | §6; §3.4 | answered |

## What I did not examine

1. **LangChain `createAgent` and LangGraph JS/Python internals** (loop stop and retry, checkpointer format, `humanInTheLoopMiddleware`, any JS delta channel). Disposition: deferred to K1 (loop semantics) and R1 (checkpoint prior art); the delta-channel question becomes observation obligation OBS-P5-b.
2. **MCP revisions negotiated by `fastmcp-slim` (Pydantic) and `mcp` 2.x (MAF)**. Disposition: observation obligation OBS-P5-a (K3).
3. **Pydantic `pydantic_graph` and the full agent-graph termination and retry paths** beyond the step-budget check (F3). Disposition: deferred to K1.
4. **Pydantic `workspaces/conformance.py`** (547 lines). Disposition: deferred to S1, which should read it as a conformance-suite model for `ExecHandle`.
5. **`StepPersistence` store and record types** (`_store.py`, `_types.py`) and ordering guarantees. Disposition: deferred to R3.
6. **`pydantic_evals` datasets, evaluators and reporting** beyond `OnlineEvaluation`. Disposition: deferred to E1.
7. **Deep Agents JS `stream.ts`, `patch_tool_calls.ts`, `tool_exclusion.ts` and `internal/eval-harness/src`**. Disposition: deferred to U4 (streaming), K3 (tool-call patching) and E3 (eval harness).
8. **Python Deep Agents beyond targeted parity reads**, including `libs/code` (`deepagents-code`), `libs/talon`, `libs/evals` and partner sandboxes. Disposition: out of scope (A2 status `screen`); the existence of a Python coding-agent product is passed to P12 for the named-project coverage file (open question 5).
9. **MAF Workflows, the `declarative` package and `python/packages/lab` evaluation modules** (gaia, tau2, lightning). Disposition: deferred to P10 (Workflows, declarative) and E3 (lab benchmarks).
10. **MAF A2A, AG-UI, `hosting-mcp` and `hosting-a2a` package code** beyond manifests. Disposition: deferred to H2.
11. **MAF Python auto-rejection of unanswered approvals** (read only for .NET, F29). Disposition: observation obligation OBS-P5-d (S7).
12. **The durability engines claimed on the Pydantic docs page but absent from the repo** (Restate, Airflow) and the separate MAF durable extension repository. Disposition: deferred to R6 (both are listed as discovery leads or vendor claims).
13. **The archived `pydantic/pydantic-ai-harness` repository history.** Disposition: out of scope (A2 status `moved`; development continues in the monorepo).
14. **Nothing was built, run or measured.** Disposition: out of scope for a static audit (CONVENTIONS §8.3); no spike was allocated to P5.
15. **The crashed first worker's reads** (progress.md 00:02:42Z–00:17:42Z). Disposition: superseded; used only as a map, and every cited line was re-read by the recovery worker.

## Open questions

1. Does A3's `compose` slot model also need Pydantic-style ordering constraints (`wraps`, `wrapped_by`, `requires`, tiers), or can slots alone express the orderings seen in all three libraries? → K7.
2. What schema should an assumption-debt record have (assumed model behaviour, evidence or eval run id, date, re-check trigger, retirement rule), and how does E2 retire a rule? → I3, with E2.
3. Should Heniochos ship a compatibility adapter for Deep Agents JS (its `BackendProtocolV2` and harness-profile config), given it is the only TypeScript peer in this unit, or treat it purely as a compete target and hosted participant? → H1 and K7.
4. MAF binds approvals to requests stored in a session; Heniochos would bind to ledger-recorded request ids. Is a ledger-recorded request sufficient authority across process restarts and forks? → S7, with R3.
5. The named-project coverage file lists Deep Agents as a framework; the Python repo now ships a terminal coding agent (`deepagents-code`). Should it get its own coverage row and verdict? → P12.

No operator decision is required; no §Q rows are proposed.

## Spec requirements emitted

- REQ-POS-500 — Components declare their own ordering constraints (outermost/innermost tier, wraps, wrapped-by, requires); the composer sorts them stably with user order as tiebreaker and typed conflict errors, and the reference agent is a published component list that can be rebuilt by hand · fixture-verified · C0 · F1, F27
- REQ-POS-501 — Lazily loaded components (skills, rarely used tool groups) appear as catalogue entries and load through an explicit load event recorded on the ledger; a model-authored component never takes effect in the run that authored it and needs recorded provenance before any later run loads it · fixture-verified · C1 · F2, F24
- REQ-POS-502 — The step budget is checked before any wrapper (cache, replay) can answer a step; budgets cover tokens, cost and wall clock including human approval waits, are reserved before dispatch, and each limit states whether it is checked before or after a tool batch · fixture-verified · C0 · F3, F28
- REQ-POS-503 — The `ExecHandle` contract requires lazy creation, attach by reference, the reference recorded before fallible setup, no teardown at run end, exit code as data, typed transient versus permanent errors, and a declared file-only versus execution-capable capability · fixture-verified · C0 · F4, F18
- REQ-POS-504 — External durable engines plug in as at most one engine adapter per run, described by a declarative engine spec (serialisation, toolset lifecycle, concurrency) and resolving models and credentials by id on the far side of the boundary · engineered · C2 · F5
- REQ-POS-505 — Every effect is recorded as started before and settled after its side effect; a crash in between leaves an unknown-after-crash state, and default resume refuses to cross unresolved effects · fixture-verified · C0 · F6, F33
- REQ-POS-506 — Compaction is an ordered strategy list with triggers resolved per request from the model profile (never silently disabled for a missing value), preserves pinned content, and writes a receipt event with a handle to the evicted history · fixture-verified · C0 · F7, F21, F32
- REQ-POS-507 — The tool-argument pipeline runs repair, then validation, then strict rejection, each repair a named transform; file edits are exact-unique with atomic multi-replacement; results above a threshold spill to a handle · fixture-verified · C0 · F8, F22
- REQ-POS-508 — The reference agent never defaults to an unsandboxed host shell with an empty command denylist, and an automated approval reviewer may only approve on a human's behalf, never deny or execute · fixture-verified · C0 · F9
- REQ-POS-509 — Trace export keeps content capture off by default, names and allows selection of the GenAI semconv revision, does not mark approval waits or deferrals as errors, and records negotiated protocol versions as span attributes and ledger fields · fixture-verified · C1 · F10, F35
- REQ-POS-510 — Subagents share the parent's budget counters by default under a depth cap, receive attenuated authority, and each runs as a separate ledger run linked to its parent · fixture-verified · C1 · F11
- REQ-POS-511 — Protocol adapters (ACP, A2A, MCP) never echo the peer's version or silently fall back to their own latest; they negotiate an overlap or return a typed refusal and record the negotiated revision · fixture-verified · C1 · F12, F26
- REQ-POS-512 — The kernel assembles a named, ordered stack in which user components replace built-ins by name before exclusions apply, and a recursion count is never the only loop bound · engineered · C0 · F14
- REQ-POS-513 — The `profiles` part provides a registry keyed by provider and provider:model with exact-over-provider merge, per-subagent resolution and a declarative config form · engineered · C1 · F15
- REQ-POS-514 — Every conditioned profile rule carries an assumption-debt record (assumed behaviour, evidence or eval id, date, re-check trigger), and the resolved profile id and version are recorded on each run · fixture-verified · C1 · F15
- REQ-POS-515 — Child-run inheritance is an explicit, versioned list of what a child receives and may write back, and child output is labelled as untrusted input to the parent · fixture-verified · C1 · F16, F36
- REQ-POS-516 — The server exposes runs through a thread/run API sufficient for a foreign parent (for example an Agent Protocol client) to start, check and cancel Heniochos runs; Heniochos background children are ledger runs with a parent link, not entries in model-visible state · live-executed · C2 · F17
- REQ-POS-517 — Ledger projections (transcript, files) are snapshotted periodically over the append-only event log so that reads stay bounded on long runs · engineered · C1 · F20
- REQ-POS-518 — `authority` refuses at configuration time any policy that cannot be enforced on a granted capability (for example path rules alongside an unconfined shell), including capabilities supplied through factories · fixture-verified · C0 · F23
- REQ-POS-519 — Standing approvals are scoped narrower than a bare tool name (tool identity including version or digest, plus an argument pattern) and are recorded on the ledger with that scope · fixture-verified · C0 · F26, F29
- REQ-POS-520 — An approval response is valid only against a ledger-recorded request id for the exact call it approves, and requests left unanswered when a run resumes become explicit rejections · fixture-verified · C0 · F29
- REQ-POS-521 — The glossary distinguishes model-facing modes (instructions) from authority profiles, and normative text never presents a prompt mode as a permission mode · engineered · C0 · F30
- REQ-POS-522 — Disabling approval for an unsandboxed host-shell backend requires an explicit unsafe acknowledgement recorded on the run, and the container backend defaults to no network, a non-root user, a read-only root and all capabilities dropped · fixture-verified · C0 (container backend C1) · F34

## Proposed register entries

**sources.csv**
```
SRC-P5-001,https://github.com/pydantic/pydantic-ai,Pydantic AI monorepo incl. Pydantic AI Harness (code audit),Pydantic Services Inc.,2026-10-21T00:35:52Z,pydantic/pydantic-ai@1935d2890277761d3d406c44ba4b2e8da808b23f,inspected-code,"A2 PIN-011; 28 commits after v2.58.0 (SpendLimits/SubAgents/UsageLimits deltas marked unreleased at pin); static read only"
SRC-P5-002,https://github.com/pydantic/pydantic-ai-harness,Pydantic AI Harness standalone repo (archived),Pydantic Services Inc.,2026-10-21T00:35:33Z,pydantic/pydantic-ai-harness@4399efacd4755ff6feccc727d3180a97428e76cf,official-docs,"A2 PIN-012 moved; forge metadata only (archived true, MIT); code not read"
SRC-P5-003,https://github.com/langchain-ai/deepagentsjs,Deep Agents JS monorepo (code audit),LangChain Inc.,2026-10-21T00:43:30Z,langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690,inspected-code,"A2 PIN-013; equals deepagents@1.15.1 plus one deps-only commit; LangChain/LangGraph internals not read"
SRC-P5-004,https://github.com/langchain-ai/deepagents,Deep Agents Python monorepo (parity screen),LangChain Inc.,2026-10-21T00:43:30Z,langchain-ai/deepagents@ac8d8e942a46bbc8e1f078fcb6b8d6393534abe2,inspected-code,"A2 PIN-014 screen; targeted parity reads only (graph.py, filesystem.py, profiles, acp server, rubric, parent notifier)"
SRC-P5-005,https://github.com/microsoft/agent-framework,Microsoft Agent Framework (Harness code audit),Microsoft Corporation,2026-10-21T00:50:07Z,microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172,inspected-code,"A2 PIN-015; 63 commits after python-1.22.0 (_mcp.py/_skills.py claims unreleased at pin); Workflows left to P10"
SRC-P5-006,https://pydantic.dev/docs/ai/harness,Pydantic AI Harness docs page,Pydantic Services Inc.,2026-10-21T00:35:41Z,page undated,official-docs,"Says both 30+ and 50+ capabilities; claims eight durable engines incl. Restate and Airflow not present in repo at pin"
SRC-P5-007,https://learn.microsoft.com/en-us/agent-framework/concepts/harness,Agent Harness (Microsoft Learn),Microsoft Corporation,2026-10-21T00:50:29Z,ms.date 2026-09-19; updated_at 2026-09-28,official-docs,"Capability matrix consistent with code at PIN-015"
SRC-P5-008,gh api repos/<owner>/<repo> (6 repos; see P5 note §7),Discovery probe forge metadata,GitHub,2026-10-21T00:53:35Z,HEAD SHAs listed in P5 §7,official-docs,"Metadata only; self-descriptions are vendor-claim"
```

**findings.csv**
```
FND-P5-001,P5,major,"Pydantic AI Harness composes complete agents (Coder, Researcher) from one capability primitive with declared ordering constraints; Deep Agents and MAF hard-code order in factories",open,"Declared ordering is what lets parts be adopted without the kernel (F1, F14, F27)","K7 compose design; REQ-POS-500, REQ-POS-512","docs/research/P5_batteries_harness_libraries.md#F1"
FND-P5-002,P5,major,"Deep Agents harness profiles (provider/model registry over prompts, tool descriptions, tools, middleware, GP subagent) exist in JS and Python but carry no provenance, eval link or expiry",open,"Market has H5 profiles without assumption debt; the debt record is the differentiator (F15)","K4/I3 profiles design; REQ-POS-513, REQ-POS-514","docs/research/P5_batteries_harness_libraries.md#F15"
FND-P5-003,P5,major,"MAF binds approval responses to framework-recorded requests (replayed or fabricated approvals cannot authorise) and .NET auto-rejects unanswered requests",open,"Strongest approval-integrity precedent in the P audits (F29)","S7 approvals design; REQ-POS-519, REQ-POS-520","docs/research/P5_batteries_harness_libraries.md#F29"
FND-P5-004,P5,major,"Pydantic StepPersistence records started/settled tool effects and an unknown-after-crash state; default resume refuses unresolved effects",open,"Public precedent for A3 effects design (F6)","R3 design; REQ-POS-505","docs/research/P5_batteries_harness_libraries.md#F6"
FND-P5-005,P5,minor,"DeltaChannel checkpointing is Python-only; deepagentsjs uses full-record reducers; Python and JS Deep Agents feature sets diverge (rubric, provider profiles, coding agent Python-only)",open,"TS adopters of Deep Agents lack several Python mechanisms (F20, §3.4)","R1 projections; P12 coverage; REQ-POS-517","docs/research/P5_batteries_harness_libraries.md#F20"
FND-P5-006,P5,minor,"Landscape row Deep Agents is stale: todo/planning tool opt-in since 1.12.0 and default base prompt blank",open,"Corrects landscape description (F14)","landscape addendum via X5","docs/research/P5_batteries_harness_libraries.md#F14"
FND-P5-007,P5,minor,"Deep Agents (JS and Python) and Pydantic ACP adapters echo or silently fall back on protocol version; JS always-allow cached per tool name",open,"Hosted/exposed protocol adapters need typed refusal and narrow approval scope (F12, F26)","H2 design; REQ-POS-511, REQ-POS-519","docs/research/P5_batteries_harness_libraries.md#F26"
FND-P5-008,P5,minor,"Safety defaults differ: Pydantic Coder runs unrestricted commands on whatever workspace is attached; Deep Agents default backend has no shell; MAF local shell needs approval and Docker shell is locked down",open,"T2 default-on isolation has public precedent (F9, F18, F34)","S1/S2 design; REQ-POS-508, REQ-POS-522","docs/research/P5_batteries_harness_libraries.md#F34"
FND-P5-009,P5,minor,"MAF harness compaction is off unless both token limits are supplied; Pydantic and Deep Agents resolve windows from model profiles",open,"Compaction must not be silently disabled (F32)","K2 design; REQ-POS-506","docs/research/P5_batteries_harness_libraries.md#F32"
```

**observation-obligations.csv** (the coordinator assigns final OBS ids)
```
OBS-P5-a,"Which MCP protocol revisions do fastmcp-slim (Pydantic AI @1935d2890277) and mcp 2.x (MAF @08851e69d722) negotiate, and do they accept the A2 MCP pin?",K3,When K3 starts,"Read of the SDKs' supported-version constants at the versions locked by each repo, cited per CONVENTIONS §8.2",K3 MCP client negotiation table; REQ-POS-511,docs/research/K3_*.md,open
OBS-P5-b,"Does LangGraph JS offer a delta channel, and has deepagentsjs adopted DeltaChannel-style checkpointing since PIN-013?",R1,When R1 starts,"Code read of @langchain/langgraph channels at the version in deepagentsjs's lockfile plus delta-check over PIN-013",R1 prior-art table; REQ-POS-517,docs/research/R1_*.md,open
OBS-P5-c,"Have Pydantic AI (after v2.58.0), deepagentsjs (after 1.15.1) or MAF (after python-1.22.0) released changes to the audited slices (capabilities, profiles, approvals, compaction, ACP)?",X5,After wave 3 and before O1,"delta-check over PIN-011/013/014/015 with a disposition per P5 finding",Positioning claims in §6; REQ-POS-500 to REQ-POS-522,docs/research/X5_risks_landscape_delta.md,open
OBS-P5-d,"Does MAF Python reject approval requests left unanswered at the next run, as the .NET harness does?",S7,When S7 starts,"Code read of MAF Python function-invocation approval handling at PIN-015 (or a superseding pin)",S7 approval-binding design; REQ-POS-520,docs/research/S7_*.md,open
OBS-P5-e,"Has the Harbor adapter for Pydantic AI Harness Coder (Harbor PR #3208) merged, making Coder a released Harbor participant?",E3,When E3 starts,"Forge metadata for harbor-framework/harbor PR #3208 with stamp",E3 participant list,docs/research/E3_*.md,open
```

**resource-log.csv**
```
P5,elapsed_minutes,15,,estimate,"Crashed first P5 dispatch: 2026-10-21T00:02:42Z start to last heartbeat 00:17:42Z per progress.md; crash time unknown; nothing persisted except the skeleton",2026-10-21T00:57:57Z
P5,elapsed_minutes,27,,actual,"P5 recovery worker wall clock from 2026-10-21T00:31:14Z to note completion and passing checks at 2026-10-21T00:57:57Z (progress.md), including writing",2026-10-21T00:57:57Z
P5,inference_usd,,USD,not-measured,"P5 dispatch and recovery sessions; no paid API calls; host inference not metered; blank is unknown never zero",2026-10-21T00:57:57Z
```
