# P6 — Audit vendor harness SDKs: OpenAI Agents JS, Codex app-server/sandbox, Claude Agent SDK

**Stream:** P · **Kind:** research
**Researched:** 2026-10-21
**Author:** P6 recovery worker (wave 1; the first P6 worker finished its reads but crashed before writing the note)
**Ledger rows covered:** P6
**Allocated REQ range:** REQ-POS-600 … REQ-POS-699
**Pins:**
- `openai/openai-agents-js@9687b544c8c873080e6ff7e7d294c0b353cd9ab6` (A2 PIN-016, `code-audit`; clone `~/heniochos-audits/openai__openai-agents-js`). `git describe` gives `v0.20.0-17-g9687b54`. v0.20.0 was the latest release at the probe. v0.21.0 was cut three commits after the pin (`git log HEAD..v0.21.0`: version bump, nested usage details, image detail). `git diff --stat v0.20.0 HEAD` over the audited paths shows only the Runloop sandbox provider's removal, GPT-6 model names in the sandbox compaction table, and small mount and Twilio fixes, so every cited slice is shipped in v0.20.0 except where a finding says otherwise.
- `openai/codex@c465563aa9626d99420062135b187d299f904f81` (A2 PIN-017, `code-audit`; clone `~/heniochos-audits/openai__codex`). Release relationship in §3.1.
- `anthropics/claude-agent-sdk-typescript@b8060fa5ac705b8f69ea32aafd21d32a9851000e` (A2 PIN-018, `docs-only`; no licence reported; not cloned). Only its CHANGELOG at the pin was read, via a saved fetch (§4.1).
- `npm:@anthropic-ai/claude-agent-sdk@0.3.304`, `dist.shasum` `2f89b45da4833c76f36a286ea11263bb1f2ad36c` (local `shasum` of the packed tarball in `~/heniochos-audits/_packages/P6/` and `npm view … dist.shasum` at 2026-10-21T00:37:24Z agree). Only `sdk.d.ts`, `README.md`, `LICENSE.md` and `package.json` were read; bundled `.mjs` code was not opened.
- Web pages: listed with single-point stamps in §0.
- Standards rows used: MCP `2026-07-28` and the Codex app-server row (code pin only) in `docs/research/A2_artifacts/standards-pins.csv`.

**Confidence overall:** medium-high. All nine slices were examined statically for OpenAI Agents JS and Codex at their A2 pins, and every cited line was re-read by this recovery worker. The Claude Agent SDK and Managed Agents are docs-only by rule, so their slices describe documented behaviour, not verified behaviour; two Claude slices are `partial(timebox)`. Nothing was built or run, so runtime claims (sandbox enforcement, approval round trips, budget overshoot) await S1 and H1 spikes.

## 0. Scope and method

- **Unit.** Three dossiers (§2 OpenAI Agents JS, §3 Codex app-server and sandbox, §4 Claude Agent SDK with Managed Agents), then the harness/compute boundary comparison (§5), the participant-adapter feasibility table (§6), the steal / avoid / integrate list mapped to A3 parts (§7), OL-060 verdicts (§8) and discovered projects (§9).
- **Recovery provenance.** The first P6 worker finished its reads (WIP heartbeats 2026-10-21T00:02:47Z–00:21:27Z) and crashed while writing, leaving an empty skeleton. This recovery worker used `docs/planning/work/P6/progress.md` only as a map, re-read every pinned line it cites, and re-fetched every Claude and OpenAI web page it cites (Codex web pages are cited from the first worker's single-point fetch stamp, with the saved copies re-read). Each project's section was written to disk and logged before the next project started.
- **Method.** Static reading only: no build, install, test run or paid call. Q-32 fan-out: one read-only subagent per project (OpenAI Agents JS clone, Codex clone, Claude saved-docs folder), each given the standing rules (confidentiality, nothing cited that was not read, docs-only for closed products, read-only, no writes) and asked for compact locators only. Every subagent locator used here was re-read before use (well above the three-per-project minimum).
- **Read windows (Q-30).** Recovery re-reads: Agents JS 2026-10-21T00:32:45Z–00:37:16Z; Codex 00:40:07Z–00:46:23Z; Claude package 00:47:19Z–00:52:34Z. Web stamps are single points, listed in §3.3 (Codex), §4.1 (Claude) and F36 (OpenAI Agents API).
- **Precedence.** Tests > implementation > in-repo docs > website (CONVENTIONS §8.2). One code-versus-docs disagreement is recorded (F14: Codex docs list five approval decisions, code has six).
- **Licence boundaries.** Agents JS MIT; Codex Apache-2.0; Claude Agent SDK proprietary (F35). No source-available trees were found in the two open repositories.
- **Confidentiality.** No proprietary prior-project material was used. Lessons are supported by the public sources cited or by the written derivation in F37.

## 1. Summary

1. **Vertical slices.** Agents JS: 9/9 examined (§2.2). Codex: 9/9 examined (§3.2). Claude Agent SDK: 7 examined (docs-only) and 2 `partial(timebox)` (tools reference; plugins and skills) (§4.2).
2. **OpenAI sandbox agents** split harness from compute with a declarative `Manifest`, `SandboxClient`/`SandboxSession` interfaces, serialisable session state with resume validation, and typed snapshots with a remote store; approvals, tracing, handoffs and resume stay in the outer runtime (F5). Isolation is whatever the backend provides, and the default local backend provides none (F6). Tracing is the SDK's own span model, exported to OpenAI by default with content included (F9).
3. **Codex app-server** exposes threads, turns and typed items over JSON-RPC (stdio by default), with per-turn policy overrides, steering, and approvals as server-initiated requests carrying a closed decision set; the handshake negotiates capabilities but no protocol version (F12–F14). **The Codex sandbox** pairs a three-axis policy model with Seatbelt, bubblewrap + seccomp, and Windows restricted-token or MXC backends, a local network proxy with domain policy and a credential broker, and an `external-sandbox` mode that delegates isolation to a host (F15–F17, F26). Codex also runs an `exec-server` harness↔environment protocol that OpenAI's hosted Agents API reuses (F25, F36).
4. **Claude Agent SDK and Managed Agents (docs-only).** The SDK documents six permission modes and a total evaluation order, 33 TypeScript hook events, JSONL sessions with a pluggable store, isolated subagents, and a USD budget that covers subagents, the only built-in cost ceiling among the products audited (F27–F32). Its shell sandbox is off by default and partial; Anthropic recommends wrapping the whole process and injecting credentials at a proxy (F29, F33). Managed Agents keeps the harness at Anthropic and lets tool execution move to a self-hosted worker (F34).
5. **Boundary comparison.** Four of five surfaces draw the harness/compute line at an execution RPC, the hosted ones over outbound-only connections, with approvals answered by the application (F37). Heniochos's `ExecHandle` should take that shape, with authority in `DecisionPoint`.
6. **Hosting feasibility.** Codex app-server and the Claude Agent SDK reach OL-033's useful fidelity on paper; Managed Agents is feasible only as a compute worker (§6).
7. **Verdicts (OL-060).** Agents JS: compete + integrate. Codex: compete + host + integrate (evaluate selected crates). Claude Code / Agent SDK: compete + host. Managed Agents: host (low priority) (§8).

## 2. OpenAI Agents JS dossier

### 2.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `openai/openai-agents-js@9687b544c8c8` (commit date 2026-10-16T01:08:09Z) |
| Self-description | Sandbox agents: "The SDK gives you that execution harness without making you wire together file staging, filesystem tools, shell access, sandbox lifecycle, snapshots, and provider-specific glue yourself" (`openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents.mdx#L11-L11`, docs at pin) |
| Licence boundary | MIT ("Copyright (c) 2025 OpenAI", `LICENSE` at pin; manifest). No source-available tree found |
| Layout | pnpm monorepo: `agents-core` (loop, tools, RunState, sandbox, tracing; deps `openai`, `debug`, `@standard-schema/spec`; optional `@modelcontextprotocol/client` ^2.0.0; peer `zod` ^4), `agents-openai` (Responses and Chat Completions models, OpenAI tracing exporter, compaction session), `agents` (umbrella that sets OpenAI defaults on import), `agents-extensions` (hosted sandbox clients, AI SDK model adapter, experimental Codex tool), `agents-realtime` (voice transports) |
| Language and runtime | TypeScript; Node 22+ for sandbox agents; the docs also name Deno and Bun (`sandbox-agents.mdx` L15-L19) |
| Latest release vs pin | v0.20.0 (2026-10-08) is 17 commits behind the pin; v0.21.0 followed three commits later (Pins) |
| Built or run | No. Static reading only |

### 2.2 Slice table (OpenAI Agents JS)

Minutes are wall-clock reading time per slice, summed over the first worker's heartbeats (00:05:23–00:09:47Z, plus part of 00:19:20–00:21:27Z) and this recovery run's re-reads (00:32:45–00:37:16Z), shared windows split evenly and rounded up to whole minutes. Orientation took about 2 minutes (00:03:03–00:05:23Z, shared with the Claude package check).

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | `Runner` drives turns through a typed four-way next step (handoff, final output, run again, interruption). The turn ceiling is checked at turn preparation and recoverable through typed error handlers. No token or cost budget | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/steps.ts#L7-L27`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/turnPreparation.ts#L155-L165`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/constants.ts#L2-L2` | `maxTurns` 10; all function tool calls of a turn start concurrently | kernel, budget · steal typed next step and error handlers; avoid turns-only budget | 2 |
| context/compaction | examined | Compaction is server-side: a capability adds Responses `context_management` with a threshold (0.9 × window, fallback 240,000) and keeps context from the last `compaction` item on. A session wrapper calls `responses.compact`. AGENTS.md is not loaded by the SDK; the sandbox prompt tells the model to look for it | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/compaction.ts#L23-L56`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/compaction.ts#L95-L132`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/runtime/prompts.ts#L18-L22` | `DynamicCompactionPolicy(0.9, 240000)`; session trigger 10 candidate items | context · steal compaction-as-policy object; avoid provider lock-in of the algorithm | 1 |
| tools/ACI | examined | Function tools are strict by default; Zod and Standard Schema require strict. Invalid input raises a typed failure and the model sees a generic error string. Per-tool timeout with two behaviours. Shell output capped by a model-supplied `max_output_tokens`. MCP through the official client package | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L2308-L2323`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L2426-L2446`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L519-L532` | `strict` true; timeout `error_as_result` unless the tool has an output schema | tools · steal strict default and timeout modes; avoid generic error text | 2 |
| permissions/sandbox | examined | In-process approvals (`needsApproval` → interruption → `approve`/`reject`, sticky or per call). Isolation is whatever the sandbox backend gives: `unix_local` adds none; Docker network defaults to Docker's own; hosted backends in extensions | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L513-L516`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/unixLocal.ts#L130-L137`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/docker.ts#L2856-L2856` | no approval; local backend unconfined; Docker network unset | authority, sandbox · steal approval-in-RunState; avoid unconfined "sandbox" name | 3 |
| persistence/events | examined | `RunState` serialises with `$schemaVersion` 1.22, accepts 1.0–1.22 and refuses others with a typed error. A pluggable `Session` stores conversation items. There is no event log | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runState.ts#L194-L221`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runState.ts#L3536-L3548`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/memory/session.ts#L28-L40` | in-memory session | ledger, effects · steal versioned checkpoint with accept-list; avoid items-only store | 2 |
| extension surface | examined | Hooks are observer event emitters (five agent and five run events). Guardrails are the blocking seam (`allow` / `rejectContent` / `throwException`). Sandbox capabilities contribute tools, instructions, sampling params and context processing | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/lifecycle.ts#L43-L72`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/toolGuardrail.ts#L7-L16`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/base.ts#L82-L103` | default capabilities filesystem, shell, compaction | compose, tools · steal capability object shape | 1 |
| observability/eval hooks | examined | Own tracing model (13 span types), `TracingProcessor` interface, batch processor, and an exporter to OpenAI's traces ingest that the umbrella package installs on import. Sensitive data included by default. No OTel or GenAI semconv in core | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tracing/spans.ts#L142-L155`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tracing/processor.ts#L25-L52`, `openai/openai-agents-js@9687b544c8c8:packages/agents/src/index.ts#L1-L8` | tracing on; `traceIncludeSensitiveData` true; batch 1000/100/5 s | trace · avoid vendor-default export and content-on default; integrate via processor | 2 |
| multi-agent | examined | Handoffs keep one run and switch the active agent; `asTool` starts a nested run with its own `maxTurns`, approvals and sandbox, and nested turns do not count against the outer run | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/agent.ts#L753-L768`, `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents/concepts.mdx#L450-L452` | none | subagents, budget · steal the two shapes; avoid unpropagated budgets | 1 |
| protocols | examined | MCP client (stdio, SSE, streamable HTTP) on `@modelcontextprotocol/client` 2.0.0 plus hosted MCP; realtime voice transports; an experimental `codexTool` that wraps the Codex SDK as a function tool. No ACP, A2A or AG-UI | `openai/openai-agents-js@9687b544c8c8:packages/agents-core/package.json#L130-L132`, `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/experimental/codex/index.ts#L382-L391` | MCP optional dependency | interop, hosting · integrate MCP; steal participant-as-tool pattern | 1 |

### 2.3 Findings (OpenAI Agents JS)

Read window for all §2 findings (Q-30): the first worker's pinned reads ran 2026-10-21T00:05:23Z–00:09:47Z; every line cited below was re-read by this recovery worker in 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z (WIP heartbeats). The read-only subagent's pointers (Q-32) were used as a map only.

### F1 — Agents JS: a typed four-way next step, a turn ceiling of 10 and typed recovery, but no token or cost budget

**Claim:** `Runner.run` loops over a zod-typed next step (`next_step_handoff`, `next_step_final_output`, `next_step_run_again`, `next_step_interruption`), enforces `maxTurns` (default 10, `null` disables) at turn preparation by throwing `MaxTurnsExceededError` carrying the state, lets typed error handlers recover from `maxTurns`, `modelRefusal` and `invalidFinalOutput`, and starts every function tool call of a turn concurrently unless `maxFunctionToolConcurrency` is set; usage records tokens and request counts but no cost, and no token or cost ceiling exists.
**Status:** VERIFIED
**Evidence class:** inspected-code, local-measurement
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/steps.ts#L7-L27`: the discriminated union of the four next steps.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/constants.ts#L2-L2` (`DEFAULT_MAX_TURNS = 10`); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/run.ts#L460-L470` (`maxTurns?: number | null`, `signal?: AbortSignal`); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/run.ts#L1276-L1294` (default applied; a resumed state takes a new `maxTurns` only if given).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/turnPreparation.ts#L155-L165`: the check `state._currentTurn > state._maxTurns` marks the agent span as errored and throws with the state attached.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/errorHandlers.ts#L31-L31` (`RunErrorKind = 'maxTurns' | 'modelRefusal' | 'invalidFinalOutput'`).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/runConfig.ts#L5-L17`: `maxFunctionToolConcurrency` ("Set to `null` or leave unset to start all function tool calls emitted in a turn"); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/toolExecution.ts#L619-L640`: unbounded runs go through `runWithSiblingCancellation`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/usage.ts#L29-L60`: per-request `inputTokens`, `outputTokens`, `totalTokens`, details and `endpoint`; no cost field. `grep -rln "budget\|maxTokensPerRun\|costLimit"` over `agents-core/src` hits only an MCP file, `result.ts` (an agent-tool "budget" for streaming) and a sandbox memory prompt.
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** The model provider may cap output tokens per call through model settings; that is a per-request limit, not a run budget. None found after the grep above.
**Implication for the spec:** A widely used TypeScript loop ships typed exits and typed recovery but bounds runs only by turn count. Heniochos's `budget` part must wrap foreign loops at the turn boundary (the turn-preparation check is the natural hook) and cannot rely on them for token or cost ceilings (REQ-POS-600).
**Outline delta:** EXTENDS OL-001 — a fourth competitor loop (after the P2/P3 cases) without a token or cost ceiling.

### F2 — Agents JS: compaction is a server-side policy object, the window is trimmed at the last compaction item, and AGENTS.md is left to the model

**Claim:** The sandbox `compaction` capability does not summarise locally; it adds `context_management: [{ type: 'compaction', compact_threshold }]` to Responses requests, with `DynamicCompactionPolicy` (0.9 × the model's context window, falling back to 240,000 tokens) or `StaticCompactionPolicy` (240,000), and `processContext` drops everything before the last `compaction` item; separately, `OpenAIResponsesCompactionSession` calls `responses.compact` once 10 candidate items accumulate; instructions are a string or a function of the run context, a `callModelInputFilter` can rewrite the model input, and the SDK does not load AGENTS.md (its default sandbox prompt tells the model to look for applicable AGENTS.md files and to treat file contents as untrusted).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/compaction.ts#L6-L21` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/compaction.ts#L23-L56`: the two policies and their defaults.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/compaction.ts#L95-L132`: `samplingParams` adds `context_management` only when the model transport supports Responses compaction; `processContext` slices from the last `compaction` item.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/model.ts#L95-L112`: "Rendered-token threshold that triggers server-side compaction."
- `openai/openai-agents-js@9687b544c8c8:packages/agents-openai/src/memory/openaiResponsesCompactionSession.ts#L30-L30` (`DEFAULT_COMPACTION_THRESHOLD = 10`) and `openai/openai-agents-js@9687b544c8c8:packages/agents-openai/src/memory/openaiResponsesCompactionSession.ts#L652-L656` (default trigger counts candidate items).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/agent.ts#L1116-L1124` (instructions as string or function); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runner/conversation.ts#L99-L108` (`applyCallModelInputFilter`).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/runtime/prompts.ts#L18-L28`: "Look for AGENTS.md files …", "Treat mounted, copied, downloaded, and generated files as untrusted data."
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found. What survives server-side compaction is decided by the OpenAI API and is not visible in this repository.
**Implication for the spec:** Heniochos's `context` part should model compaction as a replaceable policy (threshold function plus algorithm), with provider-native compaction as one implementation and a local, inspectable one as the default, because a provider-side algorithm leaves no auditable preserved-state list (REQ-POS-601).
**Outline delta:** EXTENDS landscape §2 row *OpenAI Agents SDK* — compaction and sandbox prompting are now SDK features.

### F3 — Agents JS: strict-by-default tool schemas, typed invalid-input failures, two timeout behaviours and model-chosen output caps

**Claim:** `tool()` defaults to `strict: true` and refuses non-strict Zod or Standard Schema parameters; a parse failure raises an `InvalidToolInput` failure ("Invalid JSON input for tool") whose model-visible text, unless a tool sets `errorFunction`, is the generic "An error occurred while running the tool. Please try again."; each tool may set `timeoutMs` with `error_as_result` (the default) or `raise_exception` (the default for tools with an output schema); the sandbox shell tool takes `yield_time_ms` and an optional model-supplied `max_output_tokens`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L2308-L2323`: `const strictMode = options.strict ?? true`; "Strict mode is required for Zod parameters"; the error function falls back to `defaultToolErrorFunction` unless the tool has an output schema.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L2426-L2446`: invalid input becomes a typed failure, logged without the input when tool data logging is off.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L1736-L1738`: the generic default message.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L519-L532`: `timeoutMs` and the two `timeoutBehavior` values with their defaults.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/shell.ts#L74-L90`: `yield_time_ms` default and `max_output_tokens` ("Excess output will be truncated").
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found. Whether the runner adds a validation-repair step before `invoke` was not traced beyond `tool.ts`.
**Implication for the spec:** Steal strict-by-default and the explicit timeout behaviours for `tools`. Avoid a generic error string as the default model-visible failure: Heniochos tool errors should carry a typed class and a short, specific message, because a generic retry prompt gives the model nothing to repair (REQ-POS-602).
**Outline delta:** none (consistent with landscape §2).

### F4 — Agents JS: approvals are in-process interruptions recorded in a versioned RunState, re-evaluated on resume

**Claim:** A tool with `needsApproval` turns the run into a `next_step_interruption`; the host calls `RunState.approve` or `reject` (per call, or sticky with `alwaysApprove` / `alwaysReject`, with an optional rejection message) and runs again with the same state; conditional policies receive schema-normalised plain data and are evaluated again on the refreshed input after restoration, and recent schema versions bind approvals to canonical invocation fingerprints.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L95-L109` (approval-function contract, re-evaluation after restoration) and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L513-L516` ("the run will result in an `interruption` that the program has to resolve").
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runState.ts#L3165-L3199`: `approve(approvalItem, { alwaysApprove })` and `reject(approvalItem, { alwaysReject, message })`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runState.ts#L169-L192`: schema notes 1.18 (approvals bound to canonical invocation fingerprints), 1.19 (exact decision overrides sticky) and 1.21 (re-evaluation on resume; "Normalized values and comparison evidence are never serialized").
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found. The authority is in-process: nothing in the approval path constrains what an approved shell command can reach (F6).
**Implication for the spec:** Approval records belong in the durable run state, keyed by a canonical fingerprint of the normalised call, and a resumed run must re-evaluate policy before applying a stored decision. This matches A3 F5 (decisions outside the harness) and is cheap to adopt in `authority` (REQ-POS-603).
**Outline delta:** none.

### F5 — Agents JS sandbox agents split harness from compute with four objects: SandboxAgent, Manifest, SandboxClient/Session and snapshots

**Claim:** `SandboxAgent` extends `Agent` with `defaultManifest`, `baseInstructions`, `runAs` and `capabilities` (default: filesystem, shell, compaction); a `Manifest` declares the starting workspace (`root` default `/workspace`, `entries`, `environment`, `users`, `groups`, `extraPathGrants`, `remoteMountCommandAllowlist`); a `SandboxClient` has a `backendId` and optional `create`, `resume`, `delete`, `serializeSessionState`/`deserializeSessionState` and resume-validation methods; a `SandboxSession` exposes `exec`, file, PTY, port, `persistWorkspace`/`hydrateWorkspace` and lifecycle methods; snapshots are typed specs with a `RemoteSnapshotStore` (`save`/`load`/`delete`/`exists`); the docs state that the outer runtime keeps approvals, tracing, handoffs and resume bookkeeping while the sandbox session manages commands and file changes.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/agent.ts#L19-L58`: options and constructor; `Capabilities.default()` when none given.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/index.ts#L39-L45`: `[filesystem(), shell(), compaction()]`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/manifest.ts#L136-L148` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/manifest.ts#L181-L197` (root default; mount-credential exposure refused in plain init objects).
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/client.ts#L36-L44`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/client.ts#L109-L135` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/client.ts#L136-L175`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/session.ts#L44-L53` (session state: manifest, snapshot fingerprint, environment, exposed ports) and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/session.ts#L188-L219`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/snapshot.ts#L3-L12` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/snapshot.ts#L28-L51`.
- `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents/concepts.mdx#L22-L34` (docs at pin): the five-part boundary and "The outer runtime still owns approvals, tracing, handoffs, and resume bookkeeping."
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found. Every session method is optional, so a client's real capability set is discovered at run time rather than declared.
**Implication for the spec:** This is the closest public precedent for A3's Harness/Compute seam and Heniochos's `ExecHandle`. Steal the declarative manifest, the client/session split and serialisable session state with resume validation. Improve on it with a declared capability set per backend (what isolation, network policy and snapshot kinds it provides) so a policy can refuse a backend before a run starts (REQ-POS-604).
**Outline delta:** CONFIRMS A3 F2 (OpenAI draws the harness line at the compute boundary) and EXTENDS landscape §2 row *OpenAI Agents SDK* with the sandbox-agent surface.

### F6 — Agents JS: "sandbox" does not mean isolated; the local backend confines nothing and Docker's network is open unless set to `none`

**Claim:** `UnixLocalSandboxClient` spawns host shells (optionally with a `uid`/`gid`), its file protection "does not confine shell commands", and the docs say it adds no OS-level filesystem or network isolation; `DockerSandboxClient` accepts only `networkMode: 'none'` and passes no `--network` flag when unset, and in-container mounts add `SYS_ADMIN` and `apparmor:unconfined`; hosted backends (Blaxel, Cloudflare, Daytona, E2B, Modal, Vercel) live in `agents-extensions`; manifest environment values persist unless marked `ephemeral`.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/unixLocal.ts#L130-L137` ("This does not confine shell commands") and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/unixLocal.ts#L962-L970` (`spawn(shellPath, [flag, command], { cwd, env, uid, gid })`).
- `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents.mdx#L37-L37` (docs at pin): "The client does not add OS-level filesystem or network isolation."
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/docker.ts#L180-L185`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/docker.ts#L2485-L2500` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/docker.ts#L2856-L2856`; `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/sandboxes/docker.ts#L4757-L4771` (mount privileges).
- `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents/clients.mdx#L145-L160` (hosted clients table; Runloop was removed after v0.20.0, unreleased at pin) and `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents/concepts.mdx#L197-L199` (environment values persisted by default; `ephemeral`; `EnvValueReference`).
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** The docs are candid about the limit and steer untrusted work to Docker or hosted backends. Hosted backends' own isolation was not examined.
**Implication for the spec:** Gap 1 (OL-040) stands against this SDK: its zero-config local path is unconfined. Heniochos must not call an unconfined executor a sandbox. The local default should be OS-enforced, with "unconfined host" as an explicit, ledger-recorded opt-out, and network deny-by-default whatever the backend (REQ-POS-605).
**Outline delta:** CONFIRMS OL-040 (no default-on OS isolation in this competitor's local path).

### F7 — Agents JS: a versioned RunState checkpoint with an explicit accept-list, plus an items-only Session store

**Claim:** `RunState` serialises with `$schemaVersion` `1.22`, accepts the explicit list 1.0–1.22 on load and rejects a missing or unknown version with a typed `UserError`; `run()` refuses to resume a started checkpoint that lacks evidence that initial input guardrails completed; conversation memory is a separate `Session` interface (`getSessionId`, `getItems`, `addItems`, `popItem`, `clearSession`, optional `replaceHistoryWithCompaction`); there is no append-only event log.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runState.ts#L194-L221` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/runState.ts#L3536-L3548`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/run.ts#L733-L742`: "Cannot resume this checkpoint because completion of initial input guardrails is unverified."
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/memory/session.ts#L28-L40` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/memory/session.ts#L70-L95`.
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found. The 22 minor versions in about a year (the changelog block at L160-L192 lists security-motivated changes) show how fast a checkpoint schema drifts when it carries approvals, sandbox state and tool provenance together.
**Implication for the spec:** Steal the accept-list and typed refusal for any persisted Heniochos schema. Keep the ledger (append-only events) separate from projections such as a resumable state blob, so schema churn in a projection does not invalidate history (REQ-POS-606).
**Outline delta:** none.

### F8 — Agents JS: hooks observe, guardrails block, capabilities compose

**Claim:** `AgentHooks` and `RunHooks` are event emitters over five events (`agent_start`, `agent_end`, `agent_handoff`, `agent_tool_start`, `agent_tool_end`) and cannot alter control flow; input and output guardrails trip a wire, and tool guardrails return `allow`, `rejectContent` (short-circuit with a message) or `throwException`; a sandbox `Capability` contributes `tools()`, `processManifest()`, `instructions()`, `samplingParams()` and `processContext()`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/lifecycle.ts#L43-L72` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/lifecycle.ts#L84-L95` (agent events), `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/lifecycle.ts#L101-L105` (emitter delegate); `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/toolGuardrail.ts#L7-L16`; `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/sandbox/capabilities/base.ts#L82-L103`.
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found.
**Implication for the spec:** The capability object (tools + instructions + request params + context transform, bound to a session) is a compact composition unit for `compose` and `tools`. Heniochos should keep observation (ledger subscribers) and decision (decision points) as different seams, as this SDK does.
**Outline delta:** none.

### F9 — Agents JS: own trace model exported to OpenAI by default, content included by default, no OTel GenAI

**Claim:** Tracing uses the SDK's own span model (13 span data types: agent, task, turn, function, generation, response, handoff, custom, guardrail, transcription, speech, speech group, MCP list tools), a `TracingProcessor` interface (`onTraceStart`/`onTraceEnd`/`onSpanStart`/`onSpanEnd`) and a `BatchTraceProcessor` (queue 1000, batch 100, 5 s); importing `@openai/agents` installs the exporter to `https://api.openai.com/v1/traces/ingest`; `traceIncludeSensitiveData` defaults to `true`; generation usage is "intentionally flexible" and mapped per exporter; no OpenTelemetry dependency or GenAI semconv appears in `agents-core` or `agents-openai` sources.
**Status:** VERIFIED
**Evidence class:** inspected-code, local-measurement
**Evidence:**
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tracing/spans.ts#L142-L155` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tracing/spans.ts#L62-L79`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tracing/processor.ts#L25-L52` and `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tracing/processor.ts#L138-L146`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-openai/src/openaiTracingExporter.ts#L30-L31`; `openai/openai-agents-js@9687b544c8c8:packages/agents/src/index.ts#L1-L8`.
- `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/run.ts#L651-L652` (`tracingDisabled ?? false`, `traceIncludeSensitiveData ?? true`).
- `grep -rn "opentelemetry\|gen_ai\." packages/agents-core/src packages/agents-openai/src` (excluding tests) returned nothing.
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** Third-party processors can map spans to OTel; none ships in these packages.
**Implication for the spec:** Heniochos's `trace` must default to local or user-chosen export, with content capture off by default and OTel GenAI as the export schema, and should offer an `agents-js` `TracingProcessor` adapter so runs of this SDK land in the Heniochos ledger without code changes (REQ-POS-607).
**Outline delta:** none.

### F10 — Agents JS: handoffs switch the active agent in one run; agents-as-tools nest runs with independent turn ceilings

**Claim:** A handoff keeps one top-level run and turn loop (with `inputFilter` and `isEnabled` per handoff), whereas `asTool` starts a nested run with its own `maxTurns`, approvals and usually its own sandbox, whose turns do not increment the outer run's counter; no budget is propagated from parent to child.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:** `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/agent.ts#L753-L768`; `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/handoff.ts#L149-L158`; `openai/openai-agents-js@9687b544c8c8:docs/src/content/docs/guides/sandbox-agents/concepts.mdx#L450-L452`.
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found.
**Implication for the spec:** With nested runs, a parent at `maxTurns` 10 whose tool spawns a child at 10 can spend 100 model turns. Heniochos `subagents` must carry a budget envelope from parent to child and count child spend against the parent (REQ-POS-608).
**Outline delta:** none.

### F11 — Agents JS: MCP client, voice transports and a Codex-as-tool bridge; no ACP, A2A or AG-UI

**Claim:** MCP servers attach through `MCPServerStdio`, `MCPServerStreamableHttp` and `MCPServerSSE` on the optional `@modelcontextprotocol/client` ^2.0.0 (lockfile 2.0.0), plus a `hostedMcpTool`; `agents-realtime` carries WebSocket, WebRTC and SIP transports; `agents-extensions` ships an experimental `codexTool` that "Wraps the Codex SDK in a function tool" and nests Codex reasoning, command and MCP events as child spans; no ACP, A2A or AG-UI code exists in the package sources.
**Status:** VERIFIED (the MCP revision negotiated by the client package was not examined)
**Evidence class:** inspected-code, local-measurement
**Evidence:** `openai/openai-agents-js@9687b544c8c8:packages/agents-core/package.json#L130-L132`; `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/mcp.ts#L314-L314`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/mcp.ts#L392-L392`, `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/mcp.ts#L504-L504`; `openai/openai-agents-js@9687b544c8c8:packages/agents-core/src/tool.ts#L1234-L1234`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/src/experimental/codex/index.ts#L382-L391`; `openai/openai-agents-js@9687b544c8c8:packages/agents-extensions/package.json#L78-L78` (`@openai/codex-sdk >=0.86.0`). `grep -rlni "a2a\|agentclientprotocol\|@ag-ui" packages/*/src` returned nothing.
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:37:16Z
**Counter-evidence:** none found.
**Implication for the spec:** `codexTool` is a working precedent for a hosted black-box harness exposed as a tool with its events re-parented into the host's trace, which is the H1 pattern at its simplest. Heniochos `hosting` should offer the same "participant as tool" shape on top of the full participant contract (§6).
**Outline delta:** EXTENDS OL-033 — a vendor SDK already hosts another vendor harness as a tool.

## 3. Codex dossier (app-server protocol and sandbox)

### 3.1 Dossier header

| Field | Value |
|---|---|
| Repo and pin | `openai/codex@c465563aa962` (commit date 2026-10-20T20:27:32Z); `git describe` gives `voice-cygwin-108b38cf67cbb731-1837-gc465563aa9` |
| Self-description | "Codex app-server is the interface Codex uses to power rich clients (for example, the Codex VS Code extension) … authentication, conversation history, approvals, and streamed agent events" (`https://learn.chatgpt.com/docs/app-server.md`, fetched 2026-10-21T00:11:45Z by the first worker; saved copy re-read by this worker) |
| Licence boundary | Apache-2.0 (`LICENSE` at pin; manifest). The product docs site is separate and unversioned |
| Layout | Rust workspace `codex-rs/` (about 150 crates), including `app-server`, `app-server-protocol`, `app-server-client`, `core`, `protocol`, `sandboxing`, `linux-sandbox`, `mxc-sandbox`, `network-proxy`, `execpolicy`, `exec-server`, `rollout`, `hooks`, `plugin`, `rmcp-client`, `otel`; TypeScript and Python SDKs under `sdk/` |
| Latest release vs pin | rust-v0.163.0 (tag commit 2026-10-15T18:57:07Z) is **not** an ancestor of the pin; the pin is contained in the prerelease `rust-v0.164.0-alpha.8` (`57dedf20a502`, 2026-10-20T20:30:57Z). Ten load-bearing constants cited below were spot-checked at rust-v0.163.0 with `git show rust-v0.163.0:<path> \| grep -c <pattern>` and all are present there: `AskForApproval` default, `DEFAULT_AGENT_MAX_THREADS`, the 9/10 auto-compaction limit, `DEFAULT_MAX_OUTPUT_TOKENS`, the Statsig metrics default, `experimental_api`, the 20,000-token compaction user-message cap, `ApplyNetworkPolicyAmendment`, Seatbelt `(deny default)`, execpolicy `Forbidden`; the MCP `V_2026_07_28` handling and the MXC README also exist at the tag. Other claims are "at pin" |
| Built or run | No. Static reading only |

### 3.2 Slice table (Codex)

Minutes as in §2.2: first worker 00:10:02–00:17:03Z plus part of 00:19:20–00:21:27Z; recovery re-reads 00:40:07–00:46:23Z. Orientation took about 1 minute.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined | `run_turn` samples until an assistant message needs no follow-up, with a cancellation token and pre-turn and mid-turn auto-compaction. No turn, step, token or cost ceiling; budget features are under development and off | `openai/codex@c465563aa962:codex-rs/core/src/session/turn.rs#L159-L187`, `openai/codex@c465563aa962:codex-rs/features/src/lib.rs#L1964-L1980` | unbounded steps | kernel, budget · avoid budget-less loop | 1 |
| context/compaction | examined | Auto-compaction at min(configured limit, 90 % of the context window); the compacted history keeps initial context, recent user messages up to 20,000 tokens and a summary. AGENTS.md plus `AGENTS.override.md`, 32 KiB cap silently truncated, skipped for untrusted projects | `openai/codex@c465563aa962:codex-rs/protocol/src/openai_models.rs#L529-L540`, `openai/codex@c465563aa962:codex-rs/core/src/compact.rs#L697-L708`, `openai/codex@c465563aa962:codex-rs/core/src/agents_md.rs#L42-L66` | 0.9 × window; 32 KiB | context, instructions · steal preserved-state rule; avoid silent truncation | 1 |
| tools/ACI | examined | `unified_exec` with yield windows (250 ms–30 s), a 10,000-token default output cap, a 1 MiB buffer and 64 processes; `apply_patch` matches context with three strictness levels; MCP on `rmcp` 3.5.1 | `openai/codex@c465563aa962:codex-rs/core/src/unified_exec/mod.rs#L68-L77`, `openai/codex@c465563aa962:codex-rs/apply-patch/src/seek_sequence.rs#L1-L11` | 10,000 tokens per read | tools · steal caps and patch matcher | 1 |
| permissions/sandbox | examined | Policy (`SandboxPolicy` × `AskForApproval` × execpolicy rules) is separate from OS enforcement: Seatbelt (macOS), bubblewrap + seccomp (Linux/WSL2), restricted token or MXC (Windows); a local network proxy with domain allow/deny and a credential broker | `openai/codex@c465563aa962:codex-rs/protocol/src/protocol.rs#L1183-L1222`, `openai/codex@c465563aa962:codex-rs/sandboxing/src/manager.rs#L50-L64`, `openai/codex@c465563aa962:codex-rs/linux-sandbox/README.md#L9-L13` | `workspace-write` + `on-request` (docs); network off in sandbox | sandbox, egress, authority · steal (reference design) | 3 |
| persistence/events | examined | Rollout JSONL (optionally zstd) under `$CODEX_HOME/sessions`, typed `RolloutItem`s, a background writer that keeps the unwritten suffix on I/O failure, no fsync on append; resume and fork by thread id or path | `openai/codex@c465563aa962:codex-rs/history/src/lib.rs#L213-L231`, `openai/codex@c465563aa962:codex-rs/rollout/src/recorder.rs#L1811-L1826` | `~/.codex/sessions` | ledger · integrate (import rollouts); avoid no-fsync | 1 |
| extension surface | examined | 14 hook events, including pre/post model request and permission request; hook trust pinned by declaration hash and plugin content hash; plugins bundle skills, MCP servers, apps and hooks | `openai/codex@c465563aa962:codex-rs/protocol/src/protocol.rs#L1693-L1708`, `openai/codex@c465563aa962:codex-rs/hooks/src/engine/plugin_trust.rs#L28-L55` | modified plugin hooks need re-approval | trust, compose · steal hash-pinned trust | 2 |
| observability/eval hooks | examined | OpenTelemetry 0.31 built in; log and trace exporters default to none and prompts are not logged, but the metrics exporter defaults to a vendor Statsig OTLP endpoint in release builds | `openai/codex@c465563aa962:codex-rs/core/src/config/otel.rs#L13-L40`, `openai/codex@c465563aa962:codex-rs/otel/src/config.rs#L13-L22` | traces off; metrics to vendor | trace · avoid vendor metrics default | 2 |
| multi-agent | examined | `spawn_agent`, `send_input`/`send_message`, `followup_task`, `wait_agent`, `list_agents`, `close_agent`, `interrupt_agent`, `resume_agent`; V1 depth 1 and 6 threads, V2 4 concurrent threads per session; `fork_turns` none or all; shared budget under development | `openai/codex@c465563aa962:codex-rs/core/src/config/mod.rs#L256-L266`, `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_v2/spawn.rs#L214-L237` | depth 1; 6 threads | subagents · steal bounded defaults | 1 |
| protocols | examined | App-server: JSON-RPC 2.0 (header omitted) over stdio JSONL, experimental WebSocket and Unix socket; threads, turns, items; server-initiated approvals; capability-gated experimental surface; no protocol-version field. MCP client speaks `2026-07-28` with legacy fallback. `exec-server` is a separate harness↔environment JSON-RPC | `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v1.rs#L46-L71`, `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/common.rs#L1806-L1840`, `openai/codex@c465563aa962:codex-rs/rmcp-client/src/http_client_adapter.rs#L900-L906` | stdio | hosting, interop · integrate (participant adapter) | 4 |

### 3.3 Findings (Codex)

Read window for all §3 findings (Q-30): the first worker's pinned reads ran 2026-10-21T00:10:02Z–00:21:27Z; every pinned line cited below was re-read by this recovery worker in 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z. The two Codex web pages are cited as fetched by the first worker (`https://learn.chatgpt.com/docs/app-server.md` and `https://learn.chatgpt.com/docs/sandboxing.md`, both 2026-10-21T00:11:45Z per `docs/planning/work/P6/progress.md`; the `.md` suffix is the site's documented Markdown rendition), and this worker re-read the saved copies.

### F12 — Codex app-server: JSON-RPC over stdio by default, a capability handshake with no protocol version, and per-build generated schemas

**Claim:** The app-server speaks JSON-RPC 2.0 with the `"jsonrpc"` header omitted, over stdio JSONL by default, an experimental and "unsupported" WebSocket listener (non-loopback listeners accept unauthenticated connections by default "during rollout") or a Unix socket; each connection must send one `initialize` (with `clientInfo` and optional `capabilities`: `experimentalApi`, `optOutNotificationMethods`, `requestAttestation`, MCP extension settings) and then `initialized`, or later requests fail with `Not initialized`; the response carries `userAgent`, `codexHome`, `platformFamily` and `platformOs` but no protocol version, so the contract version is the Codex build, whose TypeScript and JSON Schema can be generated per version; experimental methods and fields are rejected with `<descriptor> requires experimentalApi capability`.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs, local-measurement
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v1.rs#L29-L33`, `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v1.rs#L46-L71` and `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v1.rs#L74-L85`: params, capabilities and response; no version field.
- `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/common.rs#L499-L504` (`initialize` uses v1 types); `openai/codex@c465563aa962:codex-rs/app-server/src/message_processor.rs#L990-L995` (`Not initialized`, then the experimental gate); `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/experimental_api.rs#L31-L31`.
- `https://learn.chatgpt.com/docs/app-server.md` (2026-10-21T00:11:45Z), sections *Protocol*, *Message schema*, *Initialization* and *Experimental API opt-in*: transports, the WebSocket caveat, `codex app-server generate-ts` / `generate-json-schema` ("Each output is specific to the Codex version you ran"), and the overload error `-32001`.
- `grep -c '=> "' common.rs` counts 272 method definitions and `grep -c '#\[experimental('` counts 107 experimental markers in the same file.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z (code); 2026-10-21T00:11:45Z (web)
**Counter-evidence:** The A2 standards row for the app-server already notes "no separate protocol revision verified at A2"; this finding confirms it. None found against.
**Implication for the spec:** A Heniochos Codex participant adapter cannot negotiate a revision. It must record the Codex build (`userAgent`) as the negotiated "revision" in the ledger, pin a schema generated from that build, stay on the stable surface by default, and fail with a typed refusal when a required method is missing (CONVENTIONS §10 negotiation rule; REQ-POS-609).
**Outline delta:** EXTENDS A2 standards row *Codex app-server protocol* — version identity is the build; schema generation is the pinning mechanism.

### F13 — Codex app-server exposes threads, turns and typed items with per-turn policy overrides and steering

**Claim:** Threads are started, resumed (by id or rollout path) and forked; `turn/start` takes per-turn overrides for approval policy, approvals reviewer, sandbox policy, permissions profile, model, effort and output schema, and may instead *steer* an active turn; `turn/steer` appends input to the in-flight turn and `turn/interrupt` cancels it; the server streams `turn/started`, `item/started`, item deltas, `item/completed`, `thread/tokenUsage/updated`, `hook/started`/`hook/completed`, `serverRequest/resolved` and `turn/completed`; `ThreadItem` covers user and agent messages, hook prompts, plans, reasoning, command executions, file changes, MCP and dynamic tool calls, collaboration-agent calls, sub-agent activity, web search, images, review mode and context compaction.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/common.rs#L552-L569` (thread start, resume and fork; `thread_or_path` serialisation) and `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/common.rs#L1070-L1092` (turn start, settings update, steer, interrupt, serialised per `thread_id`).
- `openai/codex@c465563aa962:codex-rs/app-server/src/request_processors/turn_processor.rs#L644-L650` (overrides passed through) and `openai/codex@c465563aa962:codex-rs/app-server/src/request_processors/turn_processor.rs#L685-L694` (`Started` versus `Steered` submissions).
- `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/common.rs#L1992-L1999` and `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/common.rs#L2025-L2025` (notifications).
- `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L238-L254`, `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L293-L293`, `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L376-L376`, `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L399-L399` and `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L432-L432`.
- `https://learn.chatgpt.com/docs/app-server.md` (2026-10-21T00:11:45Z), *Core primitives* and *Lifecycle overview*: "Thread … contain turns", "Turn … contain items", "settings become the defaults for later turns on the same thread".
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z (code); 2026-10-21T00:11:45Z (web)
**Counter-evidence:** none found.
**Implication for the spec:** The thread ⊃ turn ⊃ item hierarchy maps cleanly onto A3's conversation ⊃ run ⊃ step (A3 F7), with "turn" at the run level. The adapter should map each `item/completed` to one ledger event with `source: reported` (A3 F9), and per-turn policy overrides give Heniochos a place to impose its own sandbox and approval settings on every turn (REQ-POS-610).
**Outline delta:** CONFIRMS A3 F7 (turn sits at different levels across sources).

### F14 — Codex approvals are server-initiated JSON-RPC requests with six decision forms; the docs list five

**Claim:** For turns started by `turn/start`, the server sends `item/commandExecution/requestApproval`, `item/fileChange/requestApproval`, `item/permissions/requestApproval`, `item/tool/requestUserInput`, `mcpServer/elicitation/request` and `item/tool/call` (a client-executed dynamic tool) as JSON-RPC requests to the client; command decisions are `Accept`, `AcceptForSession`, `AcceptWithExecpolicyAmendment`, `ApplyNetworkPolicyAmendment` (persistent per-host network rule), `Decline` (the turn continues) and `Cancel` (the turn is interrupted); the server confirms with `serverRequest/resolved` and closes the item with `item/completed`; the product docs list five decision forms and omit `applyNetworkPolicyAmendment`.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/common.rs#L1806-L1840`: the server-request registry.
- `openai/codex@c465563aa962:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L68-L87`: `CommandExecutionApprovalDecision` with its doc comments.
- `https://learn.chatgpt.com/docs/app-server.md` (2026-10-21T00:11:45Z), *Approvals*: message order (`item/started` → request → decision → `serverRequest/resolved` → `item/completed`), network approvals grouped by host, protocol and port, and the five-form decision list.
- `https://learn.chatgpt.com/docs/sandboxing.md` (2026-10-21T00:11:45Z), *Configure defaults*: `approvals_reviewer` is `user` (default) or `auto_review` (a reviewer agent).
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z (code); 2026-10-21T00:11:45Z (web)
**Counter-evidence:** The docs' decision list omits `applyNetworkPolicyAmendment`; code outranks docs (CONVENTIONS §8.2). This is a docs lag, not a behaviour difference.
**Implication for the spec:** This is the cleanest hosted-participant approval seam among the three products: every gated action becomes a request that a Heniochos `DecisionPoint` can answer, so authority stays outside the harness (A3 F5). The adapter must handle the full code-level decision set, treat unknown decision forms as a typed refusal, and record each request and answer as ledger events (REQ-POS-611).
**Outline delta:** CONFIRMS OL-033 feasibility for Codex (shared policy at useful fidelity); CONFIRMS A3 F5.

### F15 — Codex's policy model: four sandbox policies, four approval policies and execpolicy rules, with `workspace-write` + `on-request` as the documented default

**Claim:** `SandboxPolicy` is `danger-full-access`, `read-only` (network off by default), `external-sandbox` (full disk access, honouring a network setting) or `workspace-write` (cwd plus `writable_roots`, network off by default, TMPDIR and `/tmp` writable unless excluded); `AskForApproval` is `untrusted` (internal, for untrusted projects), `on-request` (the default), `granular` (per-category auto-reject) or `never`; execpolicy rules decide `allow`, `prompt` (rejected outright under `never`) or `forbidden`; the docs call `workspace-write` with `on-request` the default low-friction local mode and say `untrusted` is no longer selectable.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/protocol/src/protocol.rs#L1097-L1120` (approval policies; `#[default] OnRequest`) and `openai/codex@c465563aa962:codex-rs/protocol/src/protocol.rs#L1183-L1222` (sandbox policies).
- `openai/codex@c465563aa962:codex-rs/execpolicy/src/decision.rs#L7-L16`.
- `https://learn.chatgpt.com/docs/sandboxing.md` (2026-10-21T00:11:45Z), *Configure defaults*: the three common modes, "This is the default low-friction mode for local work", and the retired `untrusted` policy; *What the sandbox does*: "The sandbox applies to spawned commands, not just to built-in file operations."
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z (code); 2026-10-21T00:11:45Z (web)
**Counter-evidence:** The code still carries `UnlessTrusted` as an internal policy, consistent with the docs' "no longer selectable".
**Implication for the spec:** The separation of *what is technically possible* (sandbox policy, OS-enforced) from *when to ask* (approval policy) and *standing rules* (execpolicy) is the right shape for Heniochos's `sandbox` / `authority` split. Heniochos should adopt the same three axes and map them one-to-one when it hosts Codex (REQ-POS-612).
**Outline delta:** CONFIRMS landscape §2 row *Codex*; CONFIRMS OL-040 as achievable (default-on OS isolation exists in a shipped product).

### F16 — Codex's OS enforcement: Seatbelt on macOS, bubblewrap plus seccomp on Linux, restricted token or MXC on Windows, with no backend fallback on failure

**Claim:** `get_platform_sandbox` picks Seatbelt on macOS, the Linux helper on Linux, and the Windows restricted-token sandbox only when the Windows sandbox is enabled (otherwise none); `select_initial` returns no sandbox when the policy does not require one and MXC when Windows MXC is selected; Seatbelt runs only `/usr/bin/sandbox-exec` with a deny-by-default base profile; on Linux, bubblewrap (system `bwrap` outside the cwd, else a bundled copy) builds a read-only root with writable roots bound in and protected subpaths (`.git`, resolved `gitdir:`, `.codex`) re-bound read-only, then the helper sets `PR_SET_NO_NEW_PRIVS` and a seccomp filter that blocks network syscalls under restricted networking and `io_uring` always; legacy Landlock is rejected for filesystem-restricted policies; MXC routes through Microsoft's `BaseContainerRunner` with a kill-on-close job, allows loopback only for managed network access, is strict when selected and never falls back on command failure.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin), official-docs (web)
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/sandboxing/src/manager.rs#L50-L64` and `openai/codex@c465563aa962:codex-rs/sandboxing/src/manager.rs#L313-L330`.
- `openai/codex@c465563aa962:codex-rs/sandboxing/src/seatbelt.rs#L58-L62`; `openai/codex@c465563aa962:codex-rs/sandboxing/src/seatbelt_base_policy.sbpl#L1-L13` (`(deny default)`).
- `openai/codex@c465563aa962:codex-rs/linux-sandbox/README.md#L9-L13`, `openai/codex@c465563aa962:codex-rs/linux-sandbox/README.md#L30-L62` (docs at pin).
- `openai/codex@c465563aa962:codex-rs/mxc-sandbox/README.md#L1-L24` and `openai/codex@c465563aa962:codex-rs/mxc-sandbox/README.md#L28-L36` (docs at pin).
- `https://learn.chatgpt.com/docs/sandboxing.md` (2026-10-21T00:11:45Z), *Prerequisites*: Seatbelt on macOS, the native Windows sandbox in PowerShell, bubblewrap required on Linux and WSL2.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z (code); 2026-10-21T00:11:45Z (web)
**Counter-evidence:** The Linux README's guarantees were read as in-repo docs; `seccomp.rs` and `bwrap.rs` were not re-read line by line. Whether the Windows sandbox is enabled by default was not traced.
**Implication for the spec:** Codex is the reference design for S1 (OL-040): per-OS native enforcement behind one policy model, protected metadata carve-outs, refusal instead of silent fallback, and a missing-helper warning at startup. Heniochos's local `sandbox` should match this bar on macOS and Linux and treat Windows as tiered (REQ-POS-613). S1 owns the line-level audit.
**Outline delta:** CONFIRMS OL-040 (achievable, with a public reference).

### F17 — Codex's network policy runs through a local proxy with domain allow/deny, a limited (read-only) mode, private-address blocking, MITM hooks and a credential broker

**Claim:** `codex-network-proxy` runs HTTP (127.0.0.1:3128) and SOCKS5 (127.0.0.1:8081) listeners clamped to loopback; it blocks all requests until a domain is allowed, rejects the global `*` wildcard, offers a `limited` mode intended for read-only network access (with HTTPS MITM), rejects local and private addresses unless explicitly allowlisted (and blocks hostnames that resolve to them even when allowlisted), supports MITM hooks such as stripping `authorization` headers, and contains a credential broker that gives child processes child-scoped dummy credential values for known providers (OpenAI, GitHub) with a `Warn` / `Deny` / `Error` mode for credentials left raw; network approvals are grouped per destination and can be made persistent.
**Status:** VERIFIED (the broker's egress-side substitution path was not traced)
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L1-L12`, `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L18-L45` and `openai/codex@c465563aa962:codex-rs/network-proxy/README.md#L46-L79` (docs at pin).
- `openai/codex@c465563aa962:codex-rs/network-proxy/src/credential_broker.rs#L48-L57` (masking failure modes); `openai/codex@c465563aa962:codex-rs/network-proxy/src/credential_broker/environment.rs#L238-L245` ("child-scoped dummy values recorded by the credential broker"); `ls network-proxy/src/credential_broker/providers` lists `github.rs` and `openai.rs`.
- `openai/codex@c465563aa962:codex-rs/app-server/README.md#L571-L582` (docs at pin): a separate application network policy for app-server's own HTTP and WebSocket traffic, where an allow entry permits only HTTPS or WSS to an exact host.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** none found.
**Implication for the spec:** Heniochos's `egress` part should copy this shape: proxy-mediated egress with deny-by-default domains, private-range blocking after DNS resolution, read-only mode, header-stripping hooks, and credential brokering so sandboxed code never holds real secrets. The credential broker is the strongest public precedent for the credential-mediation leg of S2 (REQ-POS-614).
**Outline delta:** EXTENDS landscape §2 row *Codex* — the network-policy proxy and credential broker are not in the landscape survey.

### F18 — Codex's turn loop has no step, token or cost ceiling; compaction preserves initial context, recent user messages and a summary

**Claim:** `run_turn` keeps sampling while the model requests tool calls and ends when an assistant message needs no follow-up, under a cancellation token; auto-compaction fires at the smaller of the configured limit and 90 % of the resolved context window, and the compacted history keeps the initial context, recent user messages up to 20,000 tokens and a summary; the turn loop has no turn, step or cost limit, and the `token_budget` (context-window metadata) and `rollout_budget` (shared token budget across a session's agent threads) features are `UnderDevelopment` and off by default.
**Status:** VERIFIED
**Evidence class:** inspected-code, local-measurement
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/core/src/session/turn.rs#L159-L187` (loop contract, cancellation token, auto-compaction toggle).
- `openai/codex@c465563aa962:codex-rs/protocol/src/openai_models.rs#L529-L540`.
- `openai/codex@c465563aa962:codex-rs/core/src/compact.rs#L63-L67` and `openai/codex@c465563aa962:codex-rs/core/src/compact.rs#L697-L708`.
- `openai/codex@c465563aa962:codex-rs/features/src/lib.rs#L1964-L1980` and `openai/codex@c465563aa962:codex-rs/features/src/feature_configs.rs#L372-L382`.
- `grep -n "max_turns\|max_steps\|MAX_.*TURN\|turn_limit" core/src/session/turn.rs` returned nothing.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** Multi-agent wait timeouts and thread caps bound fan-out (F24), not per-turn spend.
**Implication for the spec:** Hosting Codex, Heniochos must enforce budgets from outside: count `thread/tokenUsage/updated` against the envelope and send `turn/interrupt` at the ceiling. The adapter's budget enforcement is therefore turn-granular and after the fact (REQ-POS-615).
**Outline delta:** EXTENDS OL-001 (budget gap in another competitor).

### F19 — Codex loads AGENTS.md and AGENTS.override.md, skips them for untrusted projects, and silently truncates at 32 KiB

**Claim:** Codex scans `AGENTS.md` with a preferred local `AGENTS.override.md`, concatenates user and project docs with a `--- project-doc ---` separator, loads no project docs when the active project is untrusted, and caps the embedded bytes at 32 KiB, with larger files "silently truncated".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/core/src/agents_md.rs#L42-L66`; `openai/codex@c465563aa962:codex-rs/core/src/config/mod.rs#L252-L255`.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** none found.
**Implication for the spec:** Steal trust-gated instruction loading for `instructions`. Avoid silent truncation: Heniochos should record a truncation event in the ledger whenever an instruction file is cut.
**Outline delta:** none.

### F20 — Codex's ACI: bounded unified exec, a three-level patch matcher, and an MCP client on the pinned `2026-07-28` revision with legacy fallback

**Claim:** `unified_exec` uses yield windows of 250 ms to 30 s, a default of 10,000 output tokens per read, a 1 MiB output buffer, at most 64 processes and a 300 s background-terminal timeout; `apply_patch` locates context lines by exact match, then ignoring trailing whitespace, then ignoring both ends' whitespace, with end-of-file anchoring; MCP runs on `rmcp` 3.5.1 (a git pin), sends `server/discover` with protocol `2026-07-28`, and falls back to legacy initialisation when the server lists only older known versions or answers `UNSUPPORTED_PROTOCOL_VERSION`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `openai/codex@c465563aa962:codex-rs/core/src/unified_exec/mod.rs#L68-L77`.
- `openai/codex@c465563aa962:codex-rs/apply-patch/src/seek_sequence.rs#L1-L11`.
- `openai/codex@c465563aa962:codex-rs/Cargo.toml#L455-L455`; `openai/codex@c465563aa962:codex-rs/rmcp-client/src/ema_resource.rs#L271-L292`; `openai/codex@c465563aa962:codex-rs/rmcp-client/src/http_client_adapter.rs#L836-L848` and `openai/codex@c465563aa962:codex-rs/rmcp-client/src/http_client_adapter.rs#L900-L906`.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** The fallback path in `ema_resource.rs` initialises with `2025-06-18`; the general client's legacy version list was not enumerated.
**Implication for the spec:** Codex is the first audited harness whose MCP client implements the pinned `2026-07-28` revision with a typed fallback, which is the negotiation rule in CONVENTIONS §10. K3 should treat it as the reference client behaviour (REQ-POS-616).
**Outline delta:** EXTENDS A2 standards row *MCP* — a shipped client already speaks `2026-07-28` while the official TypeScript SDK's latest is `2025-11-25`.

### F21 — Codex persists rollouts as typed JSONL without fsync, with resume and fork by id or path

**Claim:** Session rollouts are `.jsonl` (or `.jsonl.zst`) files under `$CODEX_HOME/sessions` (and `archived_sessions`), each line a typed `RolloutItem` (`SessionMeta`, `ResponseItem`, inter-agent communication, `Compacted`, `TurnContext`, `TokenUsageRecord`, `WorldState`, `SecurityRiskScore`, `RetainedContext`, `EventMsg`, `RealtimeItem`); a background writer keeps unwritten items queued after an I/O failure and retries at the next barrier; `sync_all` appears only in the compression path, not on append.
**Status:** VERIFIED
**Evidence class:** inspected-code, local-measurement
**Evidence:** `openai/codex@c465563aa962:codex-rs/rollout/src/lib.rs#L86-L87`; `openai/codex@c465563aa962:codex-rs/rollout/src/recorder.rs#L1-L1`; `openai/codex@c465563aa962:codex-rs/rollout/src/recorder.rs#L1811-L1826`; `openai/codex@c465563aa962:codex-rs/history/src/lib.rs#L213-L231`; `grep -rn "sync_all\|sync_data" rollout/src/*.rs` (non-test) hits only `compression.rs` L163 and L917.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** A state database also exists (`StateDbHandle` in `app-server-client`); it was not examined.
**Implication for the spec:** A Codex rollout importer is a cheap way to bring Codex runs into Heniochos evals (H1, E-stream). Heniochos's own ledger should not copy the no-fsync append.
**Outline delta:** none.

### F22 — Codex's extension surface: 14 hook events, hash-pinned hook trust, and plugins that bundle skills, MCP servers, apps and hooks

**Claim:** Hook events are `PreToolUse`, `PermissionRequest`, `PostToolUse`, `PreCompact`, `PostCompact`, `SessionStart`, `SessionEnd`, `UserPromptSubmit`, `SubagentStart`, `SubagentStop`, `Stop`, `Interrupt`, `PreModelRequest` and `PostModelRequest`; a plugin hook is trusted only if the stored trusted hash equals its declaration hash and, when present, the stored content hash equals the plugin's current content hash, otherwise it is `Modified` and "plugin contents changed; hook approval required"; plugin manifests declare skills, an onboarding skill, MCP servers, apps and hooks; skills are configured per `SKILL.md` path.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/protocol/src/protocol.rs#L1693-L1708`; `openai/codex@c465563aa962:codex-rs/hooks/src/engine/discovery.rs#L730-L766`; `openai/codex@c465563aa962:codex-rs/hooks/src/engine/plugin_trust.rs#L28-L55`; `openai/codex@c465563aa962:codex-rs/plugin/src/manifest.rs#L8-L27`; `openai/codex@c465563aa962:codex-rs/config/src/config_toml.rs#L493-L493`.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** none found. Hook execution isolation (whether hooks run inside the sandbox) was not examined.
**Implication for the spec:** Steal content-hash-pinned trust for `trust` and `distribution`: approval is bound to exact content, and any change re-prompts. `PreModelRequest`/`PostModelRequest` and `PermissionRequest` are the hook points a hosted participant needs for Heniochos policy and tracing.
**Outline delta:** none.

### F23 — Codex observability: OTel built in, traces and logs off by default, prompts not logged, but release builds send metrics to a vendor endpoint by default

**Claim:** `resolve_config` defaults `log_user_prompt`, `log_agent_responses` and `log_guardian_assessments` to false and the log and trace exporters to none, but the metrics exporter to `Statsig`, which release builds resolve to an OTLP HTTP exporter for a vendor ingestion endpoint (debug builds resolve it to none); the crate depends on `opentelemetry` 0.31 and records some GenAI attribute names on response spans (`gen_ai.usage.input_tokens`, `gen_ai.usage.cache_read.input_tokens`).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/core/src/config/otel.rs#L13-L40`; `openai/codex@c465563aa962:codex-rs/otel/src/config.rs#L13-L22` and `openai/codex@c465563aa962:codex-rs/otel/src/config.rs#L88-L95`; `openai/codex@c465563aa962:codex-rs/Cargo.toml#L425-L429`; `openai/codex@c465563aa962:codex-rs/otel/src/events/session_telemetry.rs#L656-L661`.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** none found. The semconv revision Codex targets was not determined; the attribute names seen match current GenAI usage names.
**Implication for the spec:** For hosted Codex, Heniochos should set the OTel exporters explicitly (its own collector) and disable vendor metrics where the operator requires it; `trace` should record which exporters a participant had enabled as run metadata.
**Outline delta:** none.

### F24 — Codex multi-agent: an explicit spawn/wait/close tool set with bounded defaults and history forking

**Claim:** The multi-agent tools are `spawn_agent`, `send_input` (V1) or `send_message`, `followup_task`, `resume_agent`, `wait_agent`, `list_agents`, `close_agent` and `interrupt_agent`; V1 caps nesting depth at 1 and threads at 6 by default, while V2 allows 4 concurrent threads per session with wait timeouts from 10 s to 1 h (default 30 s); V2 spawns take `fork_turns` of `none` or `all` (default `all`, the parent's full history; legacy turn counts are accepted but do not limit it); a shared token budget across agent threads exists only as the under-development `rollout_budget` feature.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/core/src/config/mod.rs#L256-L266`; `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_spec.rs#L92-L92`, `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_spec.rs#L193-L193`, `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_spec.rs#L255-L255`, `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_spec.rs#L292-L292`, `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_spec.rs#L346-L346` and `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_spec.rs#L370-L370`; `openai/codex@c465563aa962:codex-rs/core/src/tools/handlers/multi_agents_v2/spawn.rs#L214-L237`; `openai/codex@c465563aa962:codex-rs/features/src/lib.rs#L1976-L1980`.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** Whether children inherit the parent's sandbox and approval policy was not traced.
**Implication for the spec:** Bounded-by-default fan-out (depth and thread caps) is the right default for `subagents`; the missing shared budget confirms that budget propagation must come from Heniochos (F10, REQ-POS-608).
**Outline delta:** none.

### F25 — Codex already separates harness from environment: `exec-server` is a JSON-RPC process and filesystem server that runs locally or registers remotely

**Claim:** `codex-exec-server` is a JSON-RPC server for spawning and controlling subprocesses and filesystem operations, with an `initialize`/`initialized` lifecycle, a local WebSocket listener (opt-in bearer auth) or remote registration with an environment registry, after which "the harness and environment communicate through rendezvous" over a Noise-encrypted relay; launches expose `CODEX_THREAD_ID` and `CODEX_TOOL_CALL_ID` to the child; the TypeScript SDK drives Codex as a subprocess (`codex exec --experimental-json`) rather than over the app-server.
**Status:** VERIFIED
**Evidence class:** official-docs (docs at pin), inspected-code
**Evidence:** `openai/codex@c465563aa962:codex-rs/exec-server/README.md#L1-L15`, `openai/codex@c465563aa962:codex-rs/exec-server/README.md#L17-L21`, `openai/codex@c465563aa962:codex-rs/exec-server/README.md#L37-L60`, `openai/codex@c465563aa962:codex-rs/exec-server/README.md#L127-L131` and `openai/codex@c465563aa962:codex-rs/exec-server/README.md#L186-L196`; `openai/codex@c465563aa962:sdk/typescript/src/exec.ts#L94-L95` and `openai/codex@c465563aa962:sdk/typescript/src/exec.ts#L203-L203`.
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z
**Counter-evidence:** none found. The exec-server protocol schema itself was not read.
**Implication for the spec:** Codex's own harness/compute line sits at a process-and-filesystem RPC, which is the same place A3 puts `ExecHandle`. A Heniochos sandbox could, in principle, *be* a Codex environment by implementing the exec-server protocol; that is a deeper hosting mode than the app-server adapter and should be evaluated by H1 (open question 2).
**Outline delta:** EXTENDS A3 F2 — a third vendor draws the harness/compute line at a process RPC.

### F26 — Codex accepts an `external-sandbox` policy, which is the hook for running it inside a Heniochos sandbox

**Claim:** `SandboxPolicy::ExternalSandbox` "Indicates the process is already in an external sandbox", grants full disk access and honours a `network_access` setting (`restricted` or `enabled` on the app-server wire), so Codex can delegate isolation to a host-provided sandbox instead of nesting its own.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs
**Evidence:** `openai/codex@c465563aa962:codex-rs/protocol/src/protocol.rs#L1197-L1204`; `https://learn.chatgpt.com/docs/app-server.md` (2026-10-21T00:11:45Z), *Turns*: "For `sandboxPolicy.type = "externalSandbox"`, set `networkAccess` to `restricted` or `enabled`."
**Retrieved:** 2026-10-21T00:40:07Z–2026-10-21T00:46:23Z (code); 2026-10-21T00:11:45Z (web)
**Counter-evidence:** none found. How `external-sandbox` interacts with the network proxy was not traced.
**Implication for the spec:** H1 can run Codex inside a Heniochos sandbox with `external-sandbox` plus Heniochos egress policy, avoiding nested Seatbelt or bubblewrap, while keeping Codex's approval requests flowing to Heniochos (F14). The adapter must record that isolation was delegated (REQ-POS-617).
**Outline delta:** CONFIRMS OL-033 (shared sandbox at useful fidelity is feasible for Codex).

## 4. Claude Agent SDK and Managed Agents dossier (docs-only)

Everything in this section is **docs-only** (CONVENTIONS §8.6). The sources are official documentation pages, the published `sdk.d.ts`, `README.md`, `LICENSE.md` and `package.json` of `npm:@anthropic-ai/claude-agent-sdk@0.3.304`, and the public CHANGELOG at A2 PIN-018. No bundled `.mjs` was opened and no internals are inferred. The pages describe Claude Code and the Agent SDK together; where a page says "Claude Code", the claim is the documentation's.

### 4.1 Dossier header

| Field | Value |
|---|---|
| Products | Claude Agent SDK (TypeScript; a Python SDK exists and was not examined) and Claude Managed Agents (beta, header `managed-agents-2026-04-01`) |
| Pins | `anthropics/claude-agent-sdk-typescript@b8060fa5ac70` (A2 PIN-018; CHANGELOG fetched at the pin from `https://raw.githubusercontent.com/anthropics/claude-agent-sdk-typescript/b8060fa5ac705b8f69ea32aafd21d32a9851000e/CHANGELOG.md` at 2026-10-21T00:49:37Z; top entry `0.3.304`, "Updated to parity with Claude Code v2.1.304"); `npm:@anthropic-ai/claude-agent-sdk@0.3.304` (`dist.shasum` in Pins) |
| Self-description | "The Agent SDK lets you embed Claude Code's autonomous agent loop in your own applications"; "Both the TypeScript and Python SDKs bundle a native Claude Code binary" (`https://code.claude.com/docs/en/agent-sdk/agent-loop.md`, 2026-10-21T00:49:27Z). Managed Agents: "Pre-built, configurable agent harness that runs in managed infrastructure" (`https://platform.claude.com/docs/en/managed-agents/overview.md`, 2026-10-21T00:49:35Z) |
| Licence boundary | Not open source. `package.json` licence is "SEE LICENSE IN README.md"; `LICENSE.md` reads "© Anthropic PBC. All rights reserved. Use is subject to the Legal Agreements …"; `README.md` L68 points to the Commercial Terms of Service. The GitHub repository reports no licence (A2 manifest). The spec copies nothing from it |
| Latest release vs pin | 0.3.304 is the pin's release (npm time 2026-10-19T19:48:33Z). 0.3.305 was published 2026-10-20T19:29:33Z (`npm view … time`, 2026-10-21T00:52:03Z), before this audit; its type declarations were not read. The web docs are unversioned and current at their fetch stamps |
| Built or run | No |

Web pages cited in this section were re-fetched by this recovery worker with `curl -sL` into `docs/planning/work/P6/refetch-*.md`, with single-point stamps from `date -u` (WIP log): agent-sdk `overview` and `permissions` 2026-10-21T00:49:26Z; `hooks`, `sessions`, `subagents`, `secure-deployment`, `hosting`, `agent-loop` 00:49:27Z; `mcp` 00:49:28Z; managed-agents `overview` and `self-hosted-sandboxes` 00:49:35Z; `tools`, `permission-policies`, `events-and-streaming` and `https://code.claude.com/docs/en/sandboxing.md` 00:49:36Z; `https://code.claude.com/docs/en/monitoring-usage.md` 00:51:51Z. All agent-sdk and managed-agents pages are under `https://code.claude.com/docs/en/agent-sdk/<page>.md` and `https://platform.claude.com/docs/en/managed-agents/<page>.md`. Compared with the first worker's copies (00:17–00:19Z), all are byte-identical except `mcp` (one sentence reworded) and `sandboxing` (one paragraph added on symlinked denied paths); neither change touches a claim below.

### 4.2 Slice table (Claude Agent SDK, docs-only)

Minutes: first worker 00:17:03–00:21:27Z (fetches, `sdk.d.ts`, docs reading); recovery 00:47:19–00:52:34Z (re-fetch and re-read), split as in §2.2.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes |
|---|---|---|---|---|---|---|
| loop | examined (docs-only) | The SDK runs Claude Code's loop (bundled binary; the hosting guide shows a CLI subprocess over stdio). Typed result subtypes, `maxTurns` and **`maxBudgetUsd`**, with subagent spend counted against the budget | `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1956-L1965`, agent-loop page *Turns and budget* | both limits off | budget, hosting · steal budget semantics; integrate | 2 |
| context/compaction | examined (docs-only) | Automatic compaction near the window limit emits `compact_boundary`; CLAUDE.md is re-injected every request; `PreCompact` hook; manual `/compact`. Threshold and preserved-state list are not documented | agent-loop page *Automatic compaction* | auto | context · steal boundary event; trigger unknown | 1 |
| tools/ACI | partial(timebox: tools-reference page and truncation limits not fetched) | Read-only tools run concurrently, mutating tools sequentially; custom tools are sequential unless `readOnlyHint`; MCP servers via stdio, HTTP/SSE or in-process SDK servers | agent-loop page *Parallel tool execution*, mcp page | custom tools sequential | tools · steal read-only-hint scheduling | 1 |
| permissions/sandbox | examined (docs-only) | Six permission modes and a documented six-step order (hooks → deny → ask → mode → allow → `canUseTool`). The sandboxed Bash tool is off by default; when on, Seatbelt or bubblewrap via `@anthropic-ai/sandbox-runtime`, reads most of the machine, network through a proxy with an empty allowlist, and an unsandboxed-retry escape hatch | permissions page *How permissions are evaluated*; sandboxing page; `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L2531-L2531` | `default` mode; sandbox off | authority, sandbox · steal evaluation order; avoid off-by-default sandbox | 2 |
| persistence/events | examined (docs-only) | JSONL transcripts under `~/.claude/projects/<encoded-cwd>/`; continue, resume, fork; a `SessionStore` adapter for cross-host resume. Managed Agents persist event history server-side | sessions page; `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1742-L1742` | local JSONL | ledger · integrate (SessionStore adapter) | 1 |
| extension surface | partial(timebox: plugins, skills and settings pages not fetched) | 33 hook events in TypeScript (`HOOK_EVENTS`), including `PreToolUse` (block or modify), `PermissionRequest`, `PreModelSwitch`, `InstructionsLoaded` | `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L976-L976`; hooks page *Available hooks* | none | hosting, authority · integrate via hooks | 1 |
| observability/eval hooks | examined (docs-only) | OTel is opt-in (`CLAUDE_CODE_ENABLE_TELEMETRY=1`); tracing is beta and off; prompt and tool content redacted by default; some `gen_ai.*` attributes; results carry cost and usage | monitoring page | telemetry off | trace · integrate OTLP; steal redaction default | 1 |
| multi-agent | examined (docs-only) | Subagents run in their own conversation and return only their final message; per-agent tools, model and permission mode; budget cap covers them | subagents page *Context isolation*; agent-loop page | n/a | subagents, budget · steal budget inheritance | 1 |
| protocols | examined (docs-only) | MCP client (stdio, HTTP/SSE, in-process); the SDK↔binary protocol is undocumented; Managed Agents is an HTTP+SSE event API with `{domain}.{action}` events and a self-hosted worker queue. No ACP or A2A found in pages read | mcp page; managed-agents events page | n/a | hosting · integrate (SDK or Managed Agents API) | 1 |

### 4.3 Findings (Claude Agent SDK and Managed Agents)

`Retrieved` for web citations is the single-point stamp of each page (§4.1). Package reads ran 2026-10-21T00:47:19Z–2026-10-21T00:52:34Z.

### F27 — Claude Agent SDK (docs-only): the SDK wraps the Claude Code binary and has a USD budget that covers subagents

**Claim:** At the documentation level, the Agent SDK runs Claude Code's loop through a bundled native binary (the hosting guide's diagram shows the app spawning a `claude` CLI subprocess over stdio), loops until a response has no tool calls, and exposes `maxTurns` and `maxBudgetUsd` (both "No limit" by default); hitting either returns a result with subtype `error_max_turns` or `error_max_budget_usd`; the budget counts subagent spend, blocks new subagents once reached and stops running background subagents, and is checked after each model response, so spend can exceed the cap by one response.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs, inspected-code (published type declarations)
**Evidence:**
- `https://code.claude.com/docs/en/agent-sdk/agent-loop.md` (2026-10-21T00:49:27Z): *How the agent loop works* intro ("bundle a native Claude Code binary"), *Turns and messages*, *Turns and budget* (defaults table, subagent coverage, "Budget headroom").
- `https://code.claude.com/docs/en/agent-sdk/hosting.md` (2026-10-21T00:49:27Z): request-flow diagram text ("spawns a claude CLI subprocess over stdio inside the container").
- `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1956-L1965` (`maxTurns`, `maxBudgetUsd`) and `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L5837-L5839` (`SDKResultError` subtypes, including `error_during_execution` and `error_max_structured_output_retries`).
**Retrieved:** 2026-10-21T00:49:27Z (web); 2026-10-21T00:47:19Z–2026-10-21T00:52:34Z (package)
**Counter-evidence:** The `.d.ts` comment defines a turn as "a user message and assistant response", while the docs define `maxTurns` as "Maximum tool-use round trips". Both are vendor documentation; the difference is definitional and was not tested.
**Implication for the spec:** This is the only audited product with a built-in cost ceiling, and its semantics are a useful precedent for Heniochos `budget`: a USD envelope inherited by subagents, refusal to spawn past the cap, and an honest statement that post-response accounting overshoots by one call. Heniochos should match that and add a pre-call estimate guard so the overshoot is bounded (REQ-POS-618).
**Outline delta:** CORRECTS the pattern in F1/F18 and P2/P3 — not every competitor lacks a cost ceiling: the Claude Agent SDK documents one.

### F28 — Claude Agent SDK (docs-only): six permission modes and a published six-step evaluation order in which deny always wins

**Claim:** The documented order is hooks → deny rules → ask rules → permission mode → allow rules → `canUseTool`; a hook `allow` does not skip deny and ask rules; deny rules block "even in `bypassPermissions` mode"; ask rules and tools requiring user interaction always reach the callback; the modes are `default` (unresolved calls go to `canUseTool`; no callback means deny), `acceptEdits`, `plan`, `dontAsk` (never prompts; unresolved calls are denied), `auto` (a model classifier reviews actions) and `bypassPermissions`; the type declarations list the same six modes.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs, inspected-code (published type declarations)
**Evidence:** `https://code.claude.com/docs/en/agent-sdk/permissions.md` (2026-10-21T00:49:26Z), *How permissions are evaluated* (steps 1–6); `https://code.claude.com/docs/en/agent-sdk/agent-loop.md` (2026-10-21T00:49:27Z), *Permission mode* table; `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L2531-L2531` and `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1617-L1621` (`canUseTool`).
**Retrieved:** 2026-10-21T00:49:26Z–00:49:27Z (two web pages); 2026-10-21T00:47:19Z–2026-10-21T00:52:34Z (package)
**Counter-evidence:** none found in the pages read.
**Implication for the spec:** A published, total evaluation order is what makes a hosted participant governable: Heniochos can insert its `DecisionPoint` as the `canUseTool` callback and a `PreToolUse` hook and know exactly which local rules can pre-empt it. The adapter should run the participant with `permissionMode: 'default'`, no local allow rules, and Heniochos as the callback, so every non-trivial call reaches Heniochos (REQ-POS-619).
**Outline delta:** CONFIRMS OL-033 feasibility for the Claude Agent SDK (shared policy).

### F29 — Claude Code's sandboxed Bash (docs-only) is off by default and, when on, still reads most of the machine and leaves built-in tools, hooks and MCP servers outside

**Claim:** The documentation says the sandbox "is off by default"; when enabled it confines shell commands and their children to writes in the working directory, a temp directory and added directories, but allows reads of "Most of the machine, including credential files such as `~/.ssh` and `~/.aws/credentials`", routes network through a local proxy whose allowed domains "start empty", and passes inherited environment variables including secrets; it is built on `@anthropic-ai/sandbox-runtime` (Seatbelt on macOS, bubblewrap on Linux and WSL2); built-in file and web tools, hooks, local MCP servers and helper commands run outside it; `excludedCommands` and an unsandboxed retry (`dangerouslyDisableSandbox`) bypass it unless `allowUnsandboxedCommands` is false; a `credentials` block can deny or mask files and environment variables; the SDK's `sandbox` option defaults `failIfUnavailable` to true when enabled, so missing dependencies end the query instead of silently running unsandboxed.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs, inspected-code (published type declarations)
**Evidence:** `https://code.claude.com/docs/en/sandboxing.md` (2026-10-21T00:49:36Z), *What the sandbox restricts* (defaults table), *What runs outside the sandbox*, the unsandboxed-retry section, *Protect credentials* and *OS-level enforcement*; `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L2186-L2201` (dependency check) and `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L2241-L2241`.
**Retrieved:** 2026-10-21T00:49:36Z (web); 2026-10-21T00:47:19Z–2026-10-21T00:52:34Z (package)
**Counter-evidence:** The same page recommends running the whole Claude Code process in a container, VM or the sandbox runtime to put every tool behind one boundary; the secure-deployment guide says the same (F33).
**Implication for the spec:** Gap 1 (OL-040) stands for Claude Code: the shell sandbox is opt-in and partial. When Heniochos hosts the Claude Agent SDK it must wrap the *whole process* in a Heniochos sandbox (with egress policy and credential mediation), not rely on the SDK's `sandbox` option, and record that as the isolation mode (REQ-POS-620).
**Outline delta:** CONFIRMS OL-040 (no default-on isolation in Claude Code); EXTENDS landscape §2 row *Claude Code*.

### F30 — Claude Agent SDK hooks (docs-only): 33 TypeScript hook events, of which `PreToolUse` and `PermissionRequest` are decision points

**Claim:** `HOOK_EVENTS` in the published types lists 33 events (`PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `PostToolBatch`, `Notification`, `UserPromptSubmit`, `UserPromptExpansion`, `SessionStart`, `SessionEnd`, `Stop`, `StopFailure`, `SubagentStart`, `SubagentStop`, `PreCompact`, `PostCompact`, `PreModelSwitch`, `PostModelSwitch`, `PermissionRequest`, `PermissionDenied`, `Setup`, `TeammateIdle`, `TaskCreated`, `TaskCompleted`, `Elicitation`, `ElicitationResult`, `ConfigChange`, `WorktreeCreate`, `WorktreeRemove`, `InstructionsLoaded`, `CwdChanged`, `FileChanged`, `DirectoryAdded`, `MessageDisplay`); the docs table marks which are TypeScript-only and describes `PreToolUse` as able to block or modify a call and `PreModelSwitch` as able to block; hooks run first in the permission order.
**Status:** VERIFIED (docs-only)
**Evidence class:** inspected-code (published type declarations), official-docs
**Evidence:** `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L976-L976` and `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1763-L1763` (`hooks?: Partial<Record<HookEvent, HookCallbackMatcher[]>>`); `https://code.claude.com/docs/en/agent-sdk/hooks.md` (2026-10-21T00:49:27Z), *Available hooks*.
**Retrieved:** 2026-10-21T00:47:19Z–2026-10-21T00:52:34Z (package); 2026-10-21T00:49:27Z (web)
**Counter-evidence:** none found.
**Implication for the spec:** The hook set is rich enough for a Heniochos adapter to mirror every tool call, permission decision, compaction, subagent start/stop and instruction load into the ledger as `reported` events, and to gate tools in-process. Heniochos should not try to match the 33-event surface in its own kernel; it should map the hosting adapter onto it.
**Outline delta:** none.

### F31 — Claude Agent SDK sessions (docs-only): local JSONL transcripts, continue/resume/fork, and a pluggable SessionStore

**Claim:** Claude Code stores sessions as `~/.claude/projects/<encoded-cwd>/*.jsonl` (or under `$CLAUDE_CONFIG_DIR/projects/`); `continue` resumes the most recent session in a directory, `resume` a given session id, and fork (`forkSession: true` with `resume`) copies history into a new session; cross-host resume uses a `sessionStore` adapter that mirrors transcripts to a backend, or moving the JSONL file; `listSessions()` and `getSessionMessages()` read sessions from disk.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs, inspected-code (published type declarations)
**Evidence:** `https://code.claude.com/docs/en/agent-sdk/sessions.md` (2026-10-21T00:49:27Z), *Continue, resume, and fork*, the storage note and *Resume across hosts*; `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1742-L1742`, `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1850-L1850`, `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L1862-L1862` and `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/sdk.d.ts#L2120-L2120`.
**Retrieved:** 2026-10-21T00:49:27Z (web); 2026-10-21T00:47:19Z–2026-10-21T00:52:34Z (package)
**Counter-evidence:** none found.
**Implication for the spec:** A Heniochos `SessionStore` adapter is the low-friction integration: hosted Claude runs then persist into Heniochos storage, and Heniochos can project them into the ledger. The JSONL format itself is undocumented, so the adapter must treat transcript entries as opaque `reported` payloads (A3 F9).
**Outline delta:** none.

### F32 — Claude Agent SDK subagents and observability (docs-only): isolated subagent conversations under the parent budget; opt-in OTel with redaction by default

**Claim:** Each subagent "runs in its own conversation", starting fresh unless it is a fork, and only its final message returns to the parent; agent definitions set `tools` (default: inherit), `model` and `permissionMode`; the parent's budget covers subagent spend (F27). Telemetry requires `CLAUDE_CODE_ENABLE_TELEMETRY=1`, tracing is a beta that is "off by default", prompts, tool inputs and tool content are redacted unless separate flags are set, and events carry some OpenTelemetry GenAI attributes (`gen_ai.system`, `gen_ai.request.model`, `gen_ai.response.id`, `gen_ai.response.finish_reasons`).
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs
**Evidence:** `https://code.claude.com/docs/en/agent-sdk/subagents.md` (2026-10-21T00:49:27Z), opening section (*Context isolation*), the agent-definition table and *What subagents inherit*; `https://code.claude.com/docs/en/monitoring-usage.md` (2026-10-21T00:51:51Z), the environment-variable table, the tracing section and the event attribute table.
**Retrieved:** 2026-10-21T00:49:27Z and 2026-10-21T00:51:51Z
**Counter-evidence:** none found.
**Implication for the spec:** Redaction-by-default plus opt-in export is the right default for Heniochos `trace` too (F9 shows the opposite default). For hosting, the adapter should point the participant's OTLP exporter at Heniochos and correlate its spans with ledger events.
**Outline delta:** none.

### F33 — Anthropic's own deployment guidance (docs-only) is the proxy pattern: credentials and egress policy live outside the agent's boundary

**Claim:** The secure-deployment guide recommends running "a proxy outside the agent's security boundary that injects credentials into outgoing requests", so "The agent never sees the actual credentials", the proxy enforces an endpoint allowlist and logs requests; it lists sandbox runtime, containers, gVisor and VMs as isolation options.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs
**Evidence:** `https://code.claude.com/docs/en/agent-sdk/secure-deployment.md` (2026-10-21T00:49:27Z), *Security boundaries*, *Least privilege* table ("Credentials | Inject via proxy rather than exposing directly"), *Isolation technologies* and *The proxy pattern*.
**Retrieved:** 2026-10-21T00:49:27Z
**Counter-evidence:** none found.
**Implication for the spec:** Both vendors converge on the same credential-mediation design (Codex's credential broker, F17; Anthropic's proxy pattern). Heniochos's `egress` part should make credential injection at the proxy the default for hosted participants, which is what OL-033's "shared sandboxes and policy" needs (REQ-POS-614).
**Outline delta:** CONFIRMS OL-033 (credential mediation is vendor-endorsed).

### F34 — Claude Managed Agents (docs-only): Anthropic runs the harness; tool execution can move to a self-hosted worker, but tool inputs and outputs still flow to Anthropic

**Claim:** Managed Agents (beta) is built on Agent (model, prompt, tools, MCP servers, skills), Environment (Anthropic cloud sandbox or self-hosted), Session and Events; a `self_hosted` environment is a work queue served by an "environment worker" on the customer's infrastructure that claims a session, downloads the agent's skills and memory stores, runs each tool call locally and posts results back, while "Tool inputs and outputs still flow to Anthropic's control plane"; the worker needs only outbound HTTPS and the docs advise keeping the API key off the worker host; the event API uses `{domain}.{action}` events over SSE, persists event history server-side, supports reconnect by listing history and tailing, and idles with stop reasons `end_turn`, `requires_action` (custom tool result or tool confirmation needed) or `budget_reached`; permission policies are `always_allow` (agent-toolset default), `always_ask` (MCP-toolset default) and `auto`, and custom tools are executed by the application.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs
**Evidence:** `https://platform.claude.com/docs/en/managed-agents/overview.md` (2026-10-21T00:49:35Z), *Core concepts* and *How it works*; `https://platform.claude.com/docs/en/managed-agents/self-hosted-sandboxes.md` (2026-10-21T00:49:35Z), *How it works* and *Prerequisites*; `https://platform.claude.com/docs/en/managed-agents/events-and-streaming.md` (2026-10-21T00:49:36Z), *Event types*, *Reconnect without missing events*, *Respond when the session goes idle*, *Answer tool calls that pause the session*; `https://platform.claude.com/docs/en/managed-agents/permission-policies.md` (2026-10-21T00:49:36Z), *Permission policy types* and *MCP toolset permissions*.
**Retrieved:** 2026-10-21T00:49:35Z–00:49:36Z (four pages, each with its own stamp in §4.1)
**Counter-evidence:** The product is beta; the managed-agents `tools` page was fetched but not read in depth.
**Implication for the spec:** Managed Agents draws the harness/compute line at the tool call, like OpenAI's sandbox clients and Codex's exec-server (§5). A Heniochos sandbox could act as a Managed Agents environment worker, which gives Heniochos compute and egress control but **not** data locality or trace authority: the harness and its event history stay with Anthropic. The participant contract must record `harness_location: vendor` and treat Managed Agents events as `reported` (REQ-POS-621).
**Outline delta:** EXTENDS OL-033 — a fourth hosting mode (Heniochos as the vendor harness's compute worker) that the landscape does not list.

### F35 — The Claude Agent SDK and Managed Agents are proprietary; integration is by published API only

**Claim:** The npm package declares "SEE LICENSE IN README.md", `LICENSE.md` reserves all rights to Anthropic PBC subject to its legal agreements, and the README points to the Commercial Terms; nothing in it is under an OSI licence.
**Status:** VERIFIED
**Evidence class:** inspected-code (package metadata), official-docs
**Evidence:** `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/package.json#L39-L39`; `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/LICENSE.md#L1-L1`; `npm:@anthropic-ai/claude-agent-sdk@0.3.304:package/README.md#L68-L68`; A2 manifest PIN-018 (`licence_reported` none).
**Retrieved:** 2026-10-21T00:47:19Z–2026-10-21T00:52:34Z
**Counter-evidence:** none found.
**Implication for the spec:** Heniochos may depend on the SDK only as an optional, user-installed peer for the hosting adapter, never vendor or redistribute it, and must keep its own tests runnable without it (fixture transcripts). Its CLI binary's terms also govern hosted runs (Q-17 participants use API keys only).
**Outline delta:** none.

## 5. Harness/compute boundary comparison

### 5.1 Comparison table

"Harness" is the model-and-tool loop with its session state; "compute" is where shell commands, file edits and local tools execute (A3 §3.2).

| Product | Where the harness runs | Where compute runs | Boundary object | Who answers approvals | Isolation default | Egress and credentials | Resume / snapshot | Evidence |
|---|---|---|---|---|---|---|---|---|
| OpenAI Agents JS sandbox agents | In the user's process (`Runner`) | A `SandboxSession` from a `SandboxClient`: `unix_local` (host processes), Docker, or hosted clients (Blaxel, Cloudflare, Daytona, E2B, Modal, Vercel) | TypeScript interfaces: `Manifest` (desired workspace) + `SandboxSession` (exec, files, PTY, ports, workspace archive) | The outer runtime: `needsApproval` interruptions in `RunState` | None for `unix_local`; container for Docker | Docker network open unless `none`; ephemeral or reference-resolved env values; credential-bearing mounts need exact-path acknowledgement | Serialised session state with resume validation; `SnapshotSpec` / `RemoteSnapshotStore` | F4–F6 |
| Codex (local CLI and app-server) | In the Codex process (core), driven over the app-server protocol | Child processes under the OS sandbox on the same host, or an `exec-server` environment (local or remote via relay) | Policy triple (sandbox policy, approval policy, execpolicy) enforced by Seatbelt / bubblewrap + seccomp / Windows backends; `exec-server` JSON-RPC for remote environments | The client, via server-initiated JSON-RPC requests | `workspace-write`, network off (docs) | Local proxy: domain allow/deny, private-range blocking, MITM hooks, credential broker | Rollout JSONL; `thread/resume`, `thread/fork`; `external-sandbox` to delegate isolation | F12–F17, F21, F25, F26 |
| OpenAI Agents API (hosted Codex; docs-only, F36) | OpenAI-hosted Codex instance | None, an OpenAI-hosted sandbox, or a self-hosted executor (`codex exec-server`) | The executor protocol over an outbound WebSocket | The application handles function tools (approval flow not read) | Provider-managed (hosted) or the customer's (self-hosted) | Executor holds a restricted environment key; the app key stays outside the sandbox | Sessions maintained by OpenAI | F36 |
| Claude Agent SDK (docs-only) | A bundled Claude Code binary, spawned as a subprocess by the user's app | The same host or container as the binary | The OS process or container that wraps the binary; optional shell-only sandbox inside | In-process callbacks: hooks and `canUseTool` in the user's app | Shell sandbox off; Anthropic recommends a container, gVisor or VM around the process | Proxy pattern recommended (credential injection outside the boundary) | Local JSONL; `SessionStore` adapter | F27–F33 |
| Claude Managed Agents (docs-only) | Anthropic-hosted | An Anthropic cloud sandbox or a self-hosted environment worker (work queue, outbound HTTPS) | The tool call: the worker runs each call and posts the result | The application, via `user.tool_confirmation` events under `always_ask` / `auto` policies | Provider-managed, or the customer's worker host | Tool inputs and outputs flow to Anthropic; API key kept off the worker | Server-side event history; reconnect by list + tail; server-side budgets | F34 |

### F36 — OpenAI's hosted Agents API (docs-only) runs a Codex harness and uses `codex exec-server` as the self-hosted executor

**Claim:** OpenAI's Agents API documentation says "OpenAI runs the agent harness", defines the harness as "The OpenAI-hosted Codex instance that runs the model and tool loop and maintains the agent's session", offers environments of type `none`, `openai_hosted` or self-hosted, and for self-hosted environments says "You run `codex exec-server`, the executor, inside your environment", which registers with an environment id and a restricted key and connects outbound over WebSocket; the application's own API key is to stay outside the sandbox.
**Status:** VERIFIED (docs-only; the hosted product's behaviour was not examined)
**Evidence class:** official-docs
**Evidence:** `https://developers.openai.com/api/docs/guides/agents-api/architecture.md` (2026-10-21T00:54:59Z), *The pieces* and *Start without an environment*; `https://developers.openai.com/api/docs/guides/agents-api/environments/self-hosted.md` (2026-10-21T00:55:25Z), *How the connection works* and the key-handling paragraph. Both re-fetched by this worker; the second is byte-identical to the first worker's unlabelled saved copy.
**Retrieved:** 2026-10-21T00:54:59Z and 2026-10-21T00:55:25Z
**Counter-evidence:** none found. This product is outside the brief's named list; it is recorded as a discovery (§9).
**Implication for the spec:** The same exec-server protocol serves Codex locally, remotely and behind OpenAI's hosted harness (F25). That makes it a de facto harness↔environment protocol from one vendor, and a candidate for a Heniochos `sandbox` compatibility target (open question 2).
**Outline delta:** EXTENDS OL-013 (missed related product) and A3 F2.

### F37 — Derivation: the vendors converge on an outbound-connected execution RPC as the harness/compute seam, with approval authority outside both

**Claim:** Four of the five surfaces in §5.1 draw the harness/compute line at an execution RPC (a TypeScript `SandboxSession`, Codex `exec-server`, the Agents API executor, the Managed Agents environment worker); the two hosted ones use outbound-only connections from compute to harness; in every case approvals are answered by the application rather than by the compute side; only the Claude Agent SDK relies on wrapping the whole harness process, because harness and compute share one binary.
**Status:** VERIFIED (as a derivation over F5, F25, F29, F34 and F36)
**Evidence class:** derivation
**Evidence:** The argument, step by step:
1. OpenAI Agents JS: the harness calls `SandboxSession.exec` and file methods; "The outer runtime still owns approvals, tracing, handoffs, and resume bookkeeping" (F5).
2. Codex: `exec-server` provides "process or filesystem RPCs", and remote mode connects the environment to the harness through a rendezvous relay (F25).
3. OpenAI Agents API: the hosted Codex harness drives a customer-run `codex exec-server` over an outbound WebSocket (F36).
4. Managed Agents: the worker "runs each call locally and posts the result back" and needs only outbound HTTPS (F34).
5. Claude Agent SDK: the docs place the shell sandbox inside the binary and recommend containing the whole process (F29, F33), so the seam is the process boundary.
6. In 1–4, approvals are answered by the application through interruptions (1), server requests (2), function-tool handling (3) or confirmation events (4), never by the compute side.
7. Therefore a compute part that exposes a narrow execution RPC, can be reached over an outbound-only transport and holds no approval authority is compatible with all four vendor harnesses, and a process-level wrapper covers the fifth.
**Retrieved:** 2026-10-21T00:32:45Z–2026-10-21T00:55:25Z (inputs)
**Counter-evidence:** Codex's local mode also enforces policy inside its own process tree (F16), so for local runs it is both harness and sandbox. That is consistent with the derivation: it is the case where `external-sandbox` (F26) is needed to hand isolation to a host.
**Implication for the spec:** A3's `ExecHandle` should be specified as an RPC-able contract (exec, file read/write/list, PTY, ports, workspace archive) with an optional outbound-connection transport, a declared capability set, and no authority. Authority lives in `DecisionPoint`, outside both harness and compute. This is the shape that lets one Heniochos sandbox serve a native kernel, a hosted Codex, a Managed Agents worker and an Agents JS run (REQ-POS-622, REQ-POS-623).
**Outline delta:** CONFIRMS A3 F2 and F4; EXTENDS OL-033 with the concrete seam.

## 6. Participant-adapter feasibility table (H1, OL-033)

"Useful fidelity" (OL-033) is read here as: Heniochos can (a) impose its sandbox and egress policy, (b) answer the participant's gated actions with its own `DecisionPoint`, (c) record a step-level event stream in the ledger, (d) enforce a budget, and (e) resume or replay for evals. Grades: **high** (documented or code-verified mechanism), **medium** (possible with caveats), **low** (only coarse control), **unknown** (not examined). All rows are static readings; H1 owns the spike.

| Participant and surface | (a) Sandbox and egress | (b) Approvals | (c) Event stream | (d) Budget | (e) Resume / replay | Licence and auth | Overall | Evidence |
|---|---|---|---|---|---|---|---|---|
| Codex via app-server (stdio JSON-RPC) | **high**: run inside a Heniochos sandbox with `external-sandbox` + Heniochos egress, or keep Codex's own sandbox with per-turn `sandboxPolicy` | **high**: every gated action is a server request with a closed decision set | **high**: typed `item/*` notifications, token-usage updates | **medium**: no native ceiling; interrupt on token-usage events | **medium**: `thread/resume`, `thread/fork`, rollout JSONL importable | Apache-2.0; API-key auth supported (Q-17) | **high** | F12–F15, F18, F21, F26 |
| Codex via `codex exec --experimental-json` (TS SDK) | **high** (process wrap) | **unknown**: approval handling in exec mode was not examined | **medium**: JSONL events | **low** | **medium** | Apache-2.0 | **medium** | F25 |
| Codex with Heniochos as its `exec-server` environment | **high**: Heniochos owns all execution | **medium**: approvals stay with the harness's client | **medium**: execution-level only | **low** | **unknown** | Apache-2.0; protocol schema not read | **medium (experimental)** | F25, F36 |
| Claude Agent SDK (TypeScript `query()`) | **high** only by wrapping the whole process (container + Heniochos egress + proxy credentials); the built-in shell sandbox is partial | **high**: `canUseTool` + `PreToolUse` with a documented evaluation order | **high**: typed SDK messages plus 33 hook events | **high**: native `maxBudgetUsd` covering subagents, plus Heniochos accounting | **medium**: resume/fork; `SessionStore` adapter; transcript format undocumented | Proprietary (commercial terms); optional peer dependency only; API key | **high (docs-only; needs H1 spike)** | F27–F31, F33, F35 |
| Claude Managed Agents (Heniochos as self-hosted environment worker) | **medium**: Heniochos runs every tool call, but tool I/O leaves for Anthropic | **medium**: `always_ask` / `auto` confirmations as events | **medium**: server-side `{domain}.{action}` events, `reported` only | **medium**: server-side budget with `budget_reached` | **medium**: server-side history | Proprietary; beta header | **medium** | F34 |
| OpenAI Agents JS run (library, not a black box) | **high**: implement a Heniochos `SandboxClient` backend | **high**: interruptions resolved by Heniochos | **high**: a `TracingProcessor` that writes ledger events | **medium**: turn ceiling native; tokens via usage | **high**: versioned `RunState` | MIT | **high (integrate, not host)** | F1, F4, F5, F7, F9 |
| OpenAI Agents API (hosted Codex) | **medium** via a self-hosted executor | **unknown** | **unknown** | **unknown** | **unknown** | Proprietary API | **unknown (discovery)** | F36 |

Reading of the table: Codex app-server and the Claude Agent SDK reach OL-033's "useful fidelity" on paper, each with a different weak spot (Codex: no native budget; Claude: isolation only by whole-process wrap and an undocumented transcript format). Managed Agents is feasible but cannot meet data-locality or trace-authority requirements, because the harness and its history stay with the vendor.

## 7. Steal / avoid / integrate (mapped to Heniochos parts)

A3 parts are from `docs/design/A3_artifacts/parts.csv`. "Steal" means re-derive the idea in Heniochos's own code and words; nothing is copied from the proprietary Claude package (F35).

| # | Item | Verdict | A3 part | Finding | Next owner |
|---|---|---|---|---|---|
| 1 | Typed next step (handoff / final / run again / interruption) and typed recoverable error kinds | steal | kernel, contracts | F1 | K1 |
| 2 | Turns-only run bounds (Agents JS, Codex) | avoid: budgets are envelope invariants; wrap foreign loops at the turn boundary | budget | F1, F18 | K1 |
| 3 | USD budget inherited by subagents, spawn refused past the cap, documented one-response overshoot | steal, plus a pre-call estimate guard | budget, subagents | F27 | K1 |
| 4 | Nested runs with independent turn ceilings (Agents JS `asTool`) | avoid: propagate the parent's envelope | subagents, budget | F10 | K6 or the subagents owner |
| 5 | Bounded fan-out defaults (depth 1, 6 threads; V2 4 concurrent, wait timeouts) | steal | subagents | F24 | subagents owner |
| 6 | Compaction as a policy object (threshold function, provider-native option) | steal shape; avoid provider-only algorithm as default | context | F2 | K2 |
| 7 | Compacted history = initial context + recent user messages (20k tokens) + summary; `compact_boundary` event | steal | context, ledger | F18, F28 | K2, R1 |
| 8 | Trust-gated AGENTS.md loading; silent 32 KiB truncation | steal gating; avoid silent truncation (emit an event) | instructions | F19 | K2 |
| 9 | Strict-by-default tool schemas and explicit timeout behaviours | steal | tools | F3 | K3 |
| 10 | Generic model-visible tool error string | avoid | tools | F3 | K3 |
| 11 | Read-only-hint scheduling (parallel reads, sequential writes) | steal | tools | §4.2 tools row | K3 |
| 12 | Bounded unified exec (yield windows, 10k-token reads, 1 MiB buffer, 64 processes) and a three-level patch matcher | steal | tools | F20 | K3 |
| 13 | MCP client on `2026-07-28` with `server/discover` and typed legacy fallback (Codex) | steal as reference behaviour | interop, tools | F20 | K3 |
| 14 | Approval records keyed by canonical call fingerprint, re-evaluated on resume | steal | authority, ledger | F4 | S3 |
| 15 | Three policy axes: sandbox policy (technical), approval policy (when to ask), standing rules (execpolicy) | steal | authority, sandbox | F15 | S1, S3 |
| 16 | Published total evaluation order in which deny always wins | steal | authority | F28 | S3 |
| 17 | Per-OS native enforcement with protected metadata carve-outs and refusal instead of fallback | steal (reference design) | sandbox | F16 | S1 |
| 18 | "Sandbox" name on an unconfined host executor; off-by-default shell sandbox | avoid | sandbox | F6, F29 | S1 |
| 19 | Declarative `Manifest` + `SandboxClient`/`SandboxSession` + serialisable session state with resume validation + remote snapshot store | steal | sandbox, effects | F5 | S1, S2 |
| 20 | Execution RPC with outbound transport as the harness/compute seam | steal | sandbox, hosting | F25, F36, F37 | S2, H1 |
| 21 | Local egress proxy: deny-by-default domains, private-range blocking after resolution, read-only mode, header-stripping hooks | steal | egress | F17 | S2 |
| 22 | Credential brokering at the proxy (dummy values in children; inject outside the boundary) | steal | egress, sandbox | F17, F33 | S2 |
| 23 | Hook and plugin trust pinned to declaration and content hashes | steal | trust, distribution | F22 | S6, U5 |
| 24 | Hooks as observers, guardrails as blockers; capability objects bundling tools, instructions, request params and context transforms | steal | compose, tools | F8 | K7 |
| 25 | Versioned checkpoint with explicit accept-list and typed refusal | steal; keep the ledger separate from such projections | ledger, contracts | F7 | R1 |
| 26 | Rollout JSONL appended without fsync | avoid | ledger | F21 | R1 |
| 27 | Vendor-default trace export with content on (Agents JS) and vendor metrics default (Codex) | avoid; default to local export, content redacted | trace | F9, F23 | T1 |
| 28 | Redaction-by-default and opt-in OTLP with GenAI attributes (Claude docs) | steal | trace | F32 | T1 |
| 29 | Agents JS `TracingProcessor` and `SandboxClient` as adapter seams | integrate (ship a Heniochos processor and backend) | trace, sandbox, interop | F5, F9 | T1, S2 |
| 30 | Codex app-server as a participant protocol (threads, turns, items, server-initiated approvals) | integrate (participant adapter) | hosting | F12–F14 | H1 |
| 31 | `external-sandbox` policy to delegate isolation to Heniochos | integrate | hosting, sandbox | F26 | H1 |
| 32 | Claude Agent SDK `canUseTool` + hooks + `SessionStore` | integrate (participant adapter, optional peer) | hosting, ledger | F28, F30, F31 | H1 |
| 33 | Managed Agents environment worker | integrate later (Heniochos as compute worker) | hosting, sandbox | F34 | H1 (low priority) |
| 34 | `codexTool`: a harness exposed as a tool with re-parented child spans | steal pattern | hosting, trace | F11 | H1 |
| 35 | Codex rollout and Claude transcript import for eval datasets | integrate | evals, interop | F21, F31 | E-stream (eval ingestion owner) |

## 8. Compete / integrate / host verdicts (OL-060)

| Project | Verdict | Rationale |
|---|---|---|
| OpenAI Agents JS (`openai/openai-agents-js`, MIT) | **compete + integrate** | A TypeScript agent SDK in Heniochos's space (L2–L4) with a sandbox-agent surface (F5). Integrate through its seams rather than host it as a black box: a Heniochos `SandboxClient` backend, a `TracingProcessor` that writes ledger events, and interruptions answered by a `DecisionPoint` (§6) |
| Codex (`openai/codex`, Apache-2.0) | **compete + host + integrate (evaluate selected crates)** | Compete: a named harness (brief §1). Host: the app-server is the best-documented participant protocol audited so far (F12–F14, F26). Integrate (evaluate only): `codex-network-proxy`, `linux-sandbox` and `execpolicy` are Apache-2.0 Rust components that S1/S2 should assess as reference designs or dependencies (F16, F17). The `exec-server` protocol is a candidate compatibility target for Heniochos's sandbox (F25, F36) |
| Claude Code / Claude Agent SDK (closed; docs-only) | **compete + host** | Compete: a named harness. Host: the SDK's documented permission order, hooks, budget and session store make a high-fidelity participant feasible on paper (§6), pending the H1 spike. Not integrate: proprietary (F35) |
| Claude Managed Agents (closed; beta; docs-only) | **host (low priority)** | Hosting means Heniochos acting as a self-hosted environment worker; the harness and event history stay with Anthropic (F34). Useful for compute and egress control, not for trace authority |
| OpenAI Agents API (closed; docs-only) | **discovery** | Not in the brief's list; same shape as Managed Agents with `codex exec-server` as executor (F36). Hand to H1 and P12 |

## 9. Discovered projects (OL-013, for P12)

Discovery took about 4 minutes, within the 30-minute cap (§8.5). Self-descriptions are `vendor-claim`.

| repo@sha or product | reported licence | role (source) | suggested owner |
|---|---|---|---|
| OpenAI Agents API (hosted product; no repo) | proprietary API | "OpenAI runs the agent harness … The OpenAI-hosted Codex instance"; self-hosted executor is `codex exec-server` (F36) | H1 (hosting mode), P12 (catalogue) |
| `modelcontextprotocol/rust-sdk@c960b4b841dd` (HEAD at `gh api` 2026-10-21T00:55:53Z; Codex pins `rmcp` 3.5.1 at git rev `98a54789b801`) | NOASSERTION | "The official Rust SDK for the Model Context Protocol"; the MCP client under Codex, which already speaks `2026-07-28` (F20) | K3 (revision-support reference); X5 (standards delta) |
| Microsoft MXC (`BaseContainerRunner`; repo not probed) | not probed | Windows container sandbox primitive that Codex's `mxc-sandbox` crate targets (F16; `openai/codex@c465563aa962:codex-rs/mxc-sandbox/README.md#L1-L7`, docs at pin) | S1 (Windows tier) |
| `@openai/codex-sdk` (`sdk/typescript` inside `openai/codex`, pinned) | Apache-2.0 | TypeScript SDK that drives `codex exec --experimental-json` (F25); `agents-js` depends on it for `codexTool` (F11) | H1 |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How does each project implement the standard vertical slices, and what does that imply for Heniochos parts? | §2.2, §3.2, §4.2; F1–F35; §7 | answered. Agents JS and Codex 9/9 examined; Claude 7 examined (docs-only) and 2 partial(timebox): tools reference and plugins/skills pages not fetched |
| 2 | How do OpenAI sandbox agents separate harness from compute (Manifest, capabilities, sandbox clients, snapshots), and how does tracing work? | F5, F6, F9; §5 | answered |
| 3 | What does the Codex app-server protocol expose, and how is the Codex sandbox built (Seatbelt / Landlock / seccomp / Windows MXC, network policy proxy)? | F12–F17, F25, F26 | answered. Landlock is legacy and rejected for filesystem-restricted policies (F16); `seccomp.rs` and `bwrap.rs` were read via the in-repo README rather than line by line |
| 4 | What do the Claude Agent SDK and Managed Agents expose (hooks, permissions, sessions, subagents, sandbox options) at the docs level? | F27–F35; §4.2 | answered (docs-only by rule) |

Acceptance checks:
- Pinned at A2 SHAs (PIN-016, PIN-017, PIN-018) plus the npm package digest; `check-citations` reports no FAIL. Web pages are cited by URL with single-point stamps.
- All nine slices are covered for each project; the two Claude partials are `partial(timebox: …)` with the unread pages listed.
- The steal / avoid / integrate list is mapped to A3 parts (§7).
- Closed-source surfaces are marked docs-only, and no claim goes beyond the documentation (§4).
- Deliverables: the harness/compute boundary comparison (§5) and the participant-adapter feasibility table (§6).

## What I did not examine

- **OpenAI Agents JS:** the runner's streaming path (`run.ts` beyond the cited ranges), `toolExecution.ts` beyond concurrency, the hosted sandbox clients' code (`agents-extensions/src/sandbox/*`), `permissions.ts` and mount security, the sandbox `memory` and `skills` capabilities, `agents-realtime`, the AI SDK adapter, and the MCP revision negotiated by `@modelcontextprotocol/client` 2.0.0. *Disposition:* hosted clients deferred to S2; MCP revision deferred to K3 (OBS-P6-005); the rest out of scope (not load-bearing for the unit questions).
- **Codex:** `linux-sandbox/src/seccomp.rs` and `bwrap.rs` line by line, Windows restricted-token code and its default enablement, `network-proxy` runtime code beyond the credential broker, the egress-side credential substitution path, the state database, `exec-server` protocol schema and relay, the `codex exec` approval path, whether subagents inherit sandbox and approval policy, and the TUI. *Disposition:* sandbox internals deferred to S1 (its own Codex audit row); exec-server and exec-mode approvals deferred to H1 (open questions 1 and 2); proxy runtime deferred to S2.
- **Claude Agent SDK and Managed Agents:** the Python SDK, the tools-reference, plugins, skills, settings-reference and permission-modes pages, the Managed Agents `tools` page beyond its fetch, the self-hosted security-model page, budgets, webhooks and memory pages, and the 0.3.305 type declarations. *Disposition:* partial(timebox) slices recorded in §4.2; 0.3.305 and later changes are observation obligation OBS-P6-002; hosting behaviour is H1's spike.
- **Runtime behaviour of all three:** nothing was built or run. *Disposition:* S1 (sandbox enforcement), H1 (participant runs; Q-17 bucket H1).
- **OpenAI Agents API** beyond two docs pages. *Disposition:* discovery for P12 and H1 (§9).
- **Release-tag checks:** Codex constants were spot-checked at rust-v0.163.0 (§3.1); other Codex claims are at pin. Agents JS cited lines were checked by `git diff v0.20.0 HEAD` over the audited paths. *Disposition:* none needed.

## Open questions

1. How does `codex exec --experimental-json` (the TypeScript SDK path) handle approvals, and is the app-server the only surface with server-initiated approvals? Resolver: H1.
2. Should Heniochos's sandbox implement the Codex `exec-server` protocol so that it can serve as a Codex (and OpenAI Agents API) environment, and is that protocol stable enough to target? Resolver: H1 with S2 (F25, F36).
3. Does the Claude Agent SDK honour `canUseTool`, `PreToolUse` and `maxBudgetUsd` as documented when run headless under an API key inside a Heniochos container, and what does the overshoot look like in practice? Resolver: H1 spike (Q-17 bucket H1).
4. Is the Codex Windows sandbox enabled by default, and how does MXC selection roll out? Resolver: S1.
5. Should S1/S2 evaluate Codex's Apache-2.0 Rust components (`codex-network-proxy`, `linux-sandbox`, `execpolicy`) as dependencies of a TypeScript-first platform, or only as reference designs? Resolver: S1 and S2 (no operator decision needed now).
6. Does "useful fidelity" for H4 (OL-033) accept participants whose harness and event history stay with the vendor (Managed Agents, Agents API)? Resolver: H1, as part of the participant contract; escalate to the operator only if H1 cannot settle it.

No operator decision is required. No §Q row is proposed.

## Spec requirements emitted

All are proposed until synthesis dispositions them. Tier hypotheses follow the meta-plan's C0–C4 scale.

- REQ-POS-600 — The `budget` part enforces token, cost and wall-clock ceilings for foreign loops through a turn-boundary adapter (a check before each model turn and a hard stop that uses the host loop's typed exit or interrupt), because hosted and library loops bound only turns or nothing · fixture-verified · C0 · F1, F18
- REQ-POS-601 — Context compaction is a replaceable policy (trigger function plus algorithm). The default is local and records its trigger, input size and preserved-state list as a ledger event; provider-native compaction is an opt-in implementation · fixture-verified · C1 · F2, F18
- REQ-POS-602 — Tool failures surface to the model as a typed error class with a specific message (validation, timeout, refused, crashed), never a generic retry string; tool schemas are strict by default and each tool declares its timeout behaviour (`error_as_result` or `fail_run`) · fixture-verified · C0 · F3
- REQ-POS-603 — Approval decisions are stored in durable run state keyed by a canonical fingerprint of the normalised call; on resume, policy is re-evaluated against the current input before any stored decision is applied, and normalised comparison evidence is never persisted · fixture-verified · C0 · F4
- REQ-POS-604 — Every `sandbox` backend declares a machine-readable capability set (filesystem isolation, network policy support, snapshot kinds, PTY, ports, resume) so a policy can refuse a backend before a run starts · fixture-verified · C0 · F5, F37
- REQ-POS-605 — No executor without OS-level confinement may be presented as a sandbox. The local default backend is OS-enforced; "unconfined host" is an explicit opt-out recorded in the ledger; network is deny-by-default on every backend · live-executed · C0 · F6, F29
- REQ-POS-606 — Every persisted Heniochos schema carries a version, an explicit accept-list on load and a typed refusal for unknown versions; resumable state blobs are projections of the append-only ledger, never the system of record · fixture-verified · C0 · F7
- REQ-POS-607 — `trace` defaults to local or user-configured export with prompt and tool content redacted, exports OTel GenAI at the pinned revision, and ships an OpenAI Agents JS `TracingProcessor` adapter that writes ledger events · fixture-verified · C1 · F9, F32
- REQ-POS-608 — Spawning a subagent or nested run passes a child budget envelope carved from the parent's remaining envelope; child spend is charged to the parent, and spawn is refused when the parent's envelope cannot cover the child's minimum · fixture-verified · C0 · F10, F24, F27
- REQ-POS-609 — The Codex participant adapter records the Codex build string from `initialize` as the negotiated revision, validates traffic against a schema generated from that build, opts out of the experimental surface by default, and returns a typed refusal when a required method or field is missing · fixture-verified · C1 · F12
- REQ-POS-610 — Hosted-participant adapters map each completed participant item (message, command, file change, tool call, compaction) to one ledger event marked `source: reported`, and impose Heniochos sandbox and approval settings on every turn through the participant's per-turn overrides where available · fixture-verified · C1 · F13
- REQ-POS-611 — The Codex adapter answers every server-initiated approval request through a Heniochos `DecisionPoint`, supports the full code-level decision set (including execpolicy and network-policy amendments), answers unknown request or decision forms with a typed refusal, and records each request and answer as ledger events · fixture-verified · C1 · F14
- REQ-POS-612 — Heniochos policy has three independent axes: sandbox policy (what is technically possible, OS-enforced), approval policy (when to ask) and standing rules (prefix allow/prompt/forbid); hosting adapters map each axis one-to-one onto the participant's equivalents · fixture-verified · C0 · F15, F28
- REQ-POS-613 — The local sandbox enforces policy natively on macOS (Seatbelt from a fixed system path) and Linux (bubblewrap with seccomp, including protected metadata paths under writable roots), refuses to run a restricted command when enforcement is unavailable instead of falling back, and warns at startup when a dependency is missing; Windows is a declared lower tier · live-executed · C0 · F16
- REQ-POS-614 — `egress` mediates sandbox network traffic through a proxy with deny-by-default domains, private-range blocking after DNS resolution, a read-only mode and header-stripping hooks, and injects credentials outside the sandbox so sandboxed processes hold only placeholders · live-executed · C1 · F17, F33
- REQ-POS-615 — When hosting a participant without a native budget, the adapter meters reported token usage against the envelope and sends the participant's interrupt at the ceiling, recording the overshoot as a measured value · fixture-verified · C1 · F18
- REQ-POS-616 — The MCP client prefers revision `2026-07-28` with discovery, falls back to the newest known older revision when the server lists only older versions or rejects the modern one with the unsupported-version error, and records the negotiated revision in the ledger · fixture-verified · C0 · F20
- REQ-POS-617 — When a participant's own isolation is disabled in favour of a Heniochos sandbox (for example Codex `external-sandbox`), the run records the delegated isolation mode and the Heniochos backend identity in the ledger · fixture-verified · C1 · F26
- REQ-POS-618 — The budget part supports a USD ceiling evaluated after each model response and guarded before each call by a cost estimate, so the documented maximum overshoot is one call's estimated cost · fixture-verified · C0 · F27
- REQ-POS-619 — The Claude Agent SDK adapter runs the participant with `permissionMode: 'default'`, no local allow rules, and Heniochos as both the `canUseTool` callback and a `PreToolUse` hook, so every non-trivial tool call reaches the Heniochos `DecisionPoint` · live-executed · C1 · F28, F30
- REQ-POS-620 — Hosting the Claude Agent SDK wraps the whole participant process in a Heniochos sandbox with Heniochos egress and credential mediation; the SDK's own shell sandbox is optional defence in depth and never the recorded isolation boundary · live-executed · C1 · F29, F33
- REQ-POS-621 — The participant contract records `harness_location` (local, Heniochos sandbox, vendor) and, for vendor-hosted harnesses, marks all participant events as `reported` and records that trace authority remains with the vendor · fixture-verified · C1 · F34, F36
- REQ-POS-622 — `ExecHandle` is specified as an RPC-able contract (exec, file read/write/list, PTY, ports, workspace archive and restore) with an optional outbound-only connection transport, so a sandbox can serve a remote harness without inbound connectivity · fixture-verified · C1 · F37
- REQ-POS-623 — The compute side holds no approval authority: every gated action is decided by a `DecisionPoint` outside both the harness and the sandbox, and the sandbox enforces only the policy it was given · fixture-verified · C0 · F37
- REQ-POS-624 — When an instruction file (AGENTS.md or equivalent) is truncated or skipped (size cap, untrusted project), the loader emits a ledger event naming the file, the reason and the bytes kept · fixture-verified · C1 · F19
- REQ-POS-625 — Approval of a hook, plugin or skill is bound to hashes of its declaration and content; any change marks it modified and requires re-approval before it runs · fixture-verified · C1 · F22
- REQ-POS-626 — Hosting adapters configure the participant's telemetry exporters explicitly (Heniochos collector or none), disable vendor-default exporters when policy requires it, and record the participant's enabled exporters as run metadata · fixture-verified · C2 · F23, F32
- REQ-POS-627 — Proprietary participant SDKs are optional peer dependencies of their adapters only; adapter tests run against recorded fixture transcripts without the SDK installed · fixture-verified · C1 · F35
- REQ-POS-628 — `interop` imports Codex rollout JSONL and Claude Agent SDK transcripts (via a `SessionStore` adapter) into ledger-shaped records for evals, treating vendor payloads as opaque `reported` data · fixture-verified · C2 · F21, F31

## Proposed register entries

sources.csv:
```csv
SRC-P6-001,https://learn.chatgpt.com/docs/app-server.md,Codex App Server (Markdown rendition),OpenAI,2026-10-21T00:11:45Z,unversioned website; implementation at openai/codex@c465563aa9626d99420062135b187d299f904f81,official-docs,"Fetched by the first P6 worker; saved copy re-read by the recovery worker; decision list lags code (F14)"
SRC-P6-002,https://learn.chatgpt.com/docs/sandboxing.md,Sandbox (Codex docs; Markdown rendition),OpenAI,2026-10-21T00:11:45Z,unversioned website,official-docs,Fetched by the first P6 worker; saved copy re-read by the recovery worker
SRC-P6-003,https://code.claude.com/docs/en/agent-sdk/agent-loop.md,How the agent loop works (Agent SDK),Anthropic,2026-10-21T00:49:27Z,unversioned website (SDK 0.3.304/0.3.305 era),official-docs,Closed product: docs-only
SRC-P6-004,https://code.claude.com/docs/en/agent-sdk/permissions.md,Configure permissions (Agent SDK),Anthropic,2026-10-21T00:49:26Z,unversioned website,official-docs,Closed product: docs-only
SRC-P6-005,https://code.claude.com/docs/en/agent-sdk/hooks.md,Intercept and control agent behavior with hooks (Agent SDK),Anthropic,2026-10-21T00:49:27Z,unversioned website,official-docs,Closed product: docs-only
SRC-P6-006,https://code.claude.com/docs/en/agent-sdk/sessions.md,Work with sessions (Agent SDK),Anthropic,2026-10-21T00:49:27Z,unversioned website,official-docs,Closed product: docs-only; transcript format undocumented
SRC-P6-007,https://code.claude.com/docs/en/agent-sdk/subagents.md,Subagents in the SDK,Anthropic,2026-10-21T00:49:27Z,unversioned website,official-docs,Closed product: docs-only
SRC-P6-008,https://code.claude.com/docs/en/agent-sdk/secure-deployment.md,Securely deploying AI agents,Anthropic,2026-10-21T00:49:27Z,unversioned website,official-docs,Guidance; not a product guarantee
SRC-P6-009,https://code.claude.com/docs/en/agent-sdk/hosting.md,Hosting the Agent SDK,Anthropic,2026-10-21T00:49:27Z,unversioned website,official-docs,Closed product: docs-only
SRC-P6-010,https://code.claude.com/docs/en/agent-sdk/mcp.md,Connect to external tools with MCP (Agent SDK),Anthropic,2026-10-21T00:49:28Z,unversioned website,official-docs,MCP revision not documented on the page
SRC-P6-011,https://code.claude.com/docs/en/sandboxing.md,Configure the sandboxed Bash tool (Claude Code),Anthropic,2026-10-21T00:49:36Z,unversioned website,official-docs,Closed product: docs-only
SRC-P6-012,https://code.claude.com/docs/en/monitoring-usage.md,Monitoring (Claude Code),Anthropic,2026-10-21T00:51:51Z,unversioned website,official-docs,Closed product: docs-only
SRC-P6-013,https://platform.claude.com/docs/en/managed-agents/overview.md,Claude Managed Agents overview,Anthropic,2026-10-21T00:49:35Z,beta (managed-agents-2026-04-01),official-docs,Beta product: docs-only
SRC-P6-014,https://platform.claude.com/docs/en/managed-agents/self-hosted-sandboxes.md,Self-hosted sandboxes (Managed Agents),Anthropic,2026-10-21T00:49:35Z,beta (managed-agents-2026-04-01),official-docs,Beta product: docs-only; security-model page not read
SRC-P6-015,https://platform.claude.com/docs/en/managed-agents/events-and-streaming.md,Session event stream (Managed Agents),Anthropic,2026-10-21T00:49:36Z,beta (managed-agents-2026-04-01),official-docs,Beta product: docs-only
SRC-P6-016,https://platform.claude.com/docs/en/managed-agents/permission-policies.md,Permission policies (Managed Agents),Anthropic,2026-10-21T00:49:36Z,beta (managed-agents-2026-04-01),official-docs,Beta product: docs-only
SRC-P6-017,https://raw.githubusercontent.com/anthropics/claude-agent-sdk-typescript/b8060fa5ac705b8f69ea32aafd21d32a9851000e/CHANGELOG.md,claude-agent-sdk-typescript CHANGELOG at A2 PIN-018,Anthropic,2026-10-21T00:49:37Z,anthropics/claude-agent-sdk-typescript@b8060fa5ac705b8f69ea32aafd21d32a9851000e,official-docs,No licence reported; read for release currency only
SRC-P6-018,npm:@anthropic-ai/claude-agent-sdk@0.3.304,Claude Agent SDK package (sdk.d.ts; README; LICENSE; package.json),Anthropic,2026-10-21T00:37:24Z,@anthropic-ai/claude-agent-sdk@0.3.304 dist.shasum 2f89b45da4833c76f36a286ea11263bb1f2ad36c,inspected-code,"Proprietary (All rights reserved; commercial terms); only type declarations and metadata read, no bundled code; 0.3.305 published 2026-10-20T19:29:33Z not read"
SRC-P6-019,https://developers.openai.com/api/docs/guides/agents-api/architecture.md,Agents API architecture,OpenAI,2026-10-21T00:54:59Z,unversioned website,official-docs,Discovery lead; hosted product docs-only
SRC-P6-020,https://developers.openai.com/api/docs/guides/agents-api/environments/self-hosted.md,Agents API self-hosted sandboxes,OpenAI,2026-10-21T00:55:25Z,unversioned website,official-docs,Discovery lead; hosted product docs-only
SRC-P6-021,https://github.com/modelcontextprotocol/rust-sdk/tree/c960b4b841dddca570e00a6f583986dbf78621dc,modelcontextprotocol/rust-sdk forge metadata,Model Context Protocol,2026-10-21T00:55:53Z,modelcontextprotocol/rust-sdk@c960b4b841dddca570e00a6f583986dbf78621dc,official-docs,"Discovery lead; metadata only (NOASSERTION); Codex pins rmcp 3.5.1 at rev 98a54789b80110ad210495c4ad845c89e1980471"
```

findings.csv:
```csv
FND-P6-001,P6,major,"OpenAI Agents JS 'sandbox' local backend (unix_local) adds no OS confinement and Docker network is open unless set to none; OL-040 gap confirmed for this competitor",open,"F6 (docs at pin say so explicitly)","S1 (REQ-POS-605)",docs/research/P6_vendor_harness_sdks.md#f6--agents-js-sandbox-does-not-mean-isolated-the-local-backend-confines-nothing-and-dockers-network-is-open-unless-set-to-none
FND-P6-002,P6,major,"Codex app-server is a high-fidelity participant protocol (typed items, per-turn policy overrides, server-initiated approvals, external-sandbox) but has no protocol-version field; adapters must pin the build and a generated schema",open,"F12-F14, F26","H1 (REQ-POS-609 to REQ-POS-611, REQ-POS-617); A2 standards row Codex app-server",docs/research/P6_vendor_harness_sdks.md#f12--codex-app-server-json-rpc-over-stdio-by-default-a-capability-handshake-with-no-protocol-version-and-per-build-generated-schemas
FND-P6-003,P6,major,"Claude Agent SDK documents a USD budget (maxBudgetUsd) that covers subagents; corrects the pattern that audited competitors lack cost ceilings",open,"F27 (docs-only)","K1 (REQ-POS-618, REQ-POS-608)",docs/research/P6_vendor_harness_sdks.md#f27--claude-agent-sdk-docs-only-the-sdk-wraps-the-claude-code-binary-and-has-a-usd-budget-that-covers-subagents
FND-P6-004,P6,major,"Vendors converge on an outbound-connected execution RPC as the harness/compute seam with approvals outside both; ExecHandle should be RPC-able, capability-declaring and authority-free",open,"F37 derivation over F5, F25, F34, F36","A3 seam; S2; H1 (REQ-POS-604, REQ-POS-622, REQ-POS-623)",docs/research/P6_vendor_harness_sdks.md#f37--derivation-the-vendors-converge-on-an-outbound-connected-execution-rpc-as-the-harnesscompute-seam-with-approval-authority-outside-both
FND-P6-005,P6,major,"Credential mediation at an egress proxy is implemented by Codex (credential broker) and recommended by Anthropic (proxy pattern); make it the egress default for hosted participants",open,"F17, F33","S2; egress (REQ-POS-614)",docs/research/P6_vendor_harness_sdks.md#f17--codexs-network-policy-runs-through-a-local-proxy-with-domain-allowdeny-a-limited-read-only-mode-private-address-blocking-mitm-hooks-and-a-credential-broker
FND-P6-006,P6,minor,"Codex app-server docs list five command-approval decisions; code defines six (applyNetworkPolicyAmendment); adapters must follow code",open,F14 (code outranks docs),H1 (REQ-POS-611),docs/research/P6_vendor_harness_sdks.md#f14--codex-approvals-are-server-initiated-json-rpc-requests-with-six-decision-forms-the-docs-list-five
FND-P6-007,P6,minor,"Codex's MCP client (rmcp 3.5.1) already speaks the pinned MCP 2026-07-28 revision with server/discover and typed legacy fallback, ahead of the official TypeScript SDK",open,F20,"K3; X5 standards delta (REQ-POS-616)",docs/research/P6_vendor_harness_sdks.md#f20--codexs-aci-bounded-unified-exec-a-three-level-patch-matcher-and-an-mcp-client-on-the-pinned-2026-07-28-revision-with-legacy-fallback
FND-P6-008,P6,major,"OpenAI Agents JS bounds runs by turns only and Codex's turn loop has no step, token or cost ceiling; budget part needs a turn-boundary adapter for foreign loops",open,"F1, F18; strengthens FND-P3-005","K1 (REQ-POS-600, REQ-POS-615)",docs/research/P6_vendor_harness_sdks.md#f18--codexs-turn-loop-has-no-step-token-or-cost-ceiling-compaction-preserves-initial-context-recent-user-messages-and-a-summary
FND-P6-009,P6,minor,"Vendor-default telemetry: Agents JS exports traces to OpenAI with sensitive data included by default; Codex release builds send metrics to a vendor endpoint by default",open,"F9, F23","T1; H1 (REQ-POS-607, REQ-POS-626)",docs/research/P6_vendor_harness_sdks.md#f9--agents-js-own-trace-model-exported-to-openai-by-default-content-included-by-default-no-otel-genai
FND-P6-010,P6,info,"OL-060 verdicts: OpenAI Agents JS = compete + integrate; Codex = compete + host + integrate (evaluate selected crates); Claude Code / Agent SDK = compete + host (docs-only); Managed Agents = host (low priority)",open,§8,"A1 named-project-coverage; P12; H1",docs/research/P6_vendor_harness_sdks.md#8-compete--integrate--host-verdicts-ol-060
FND-P6-011,P6,minor,"Missed related product: OpenAI Agents API (hosted Codex harness; self-hosted executor is codex exec-server)",open,F36 (docs-only),"P12 catalogue; H1",docs/research/P6_vendor_harness_sdks.md#f36--openais-hosted-agents-api-docs-only-runs-a-codex-harness-and-uses-codex-exec-server-as-the-self-hosted-executor
FND-P6-012,P6,minor,"Claude Code's shell sandbox is off by default and partial (reads most of the machine; built-in tools, hooks and MCP servers outside); hosting must wrap the whole process",open,"F29 (docs-only)","H1; S1 (REQ-POS-620)",docs/research/P6_vendor_harness_sdks.md#f29--claude-codes-sandboxed-bash-docs-only-is-off-by-default-and-when-on-still-reads-most-of-the-machine-and-leaves-built-in-tools-hooks-and-mcp-servers-outside
FND-P6-013,P6,minor,"A fourth hosting mode exists: Heniochos as a vendor harness's compute worker (Managed Agents environment worker; Agents API executor); harness and trace authority stay with the vendor",open,"F34, F36","H1 participant contract (REQ-POS-621)",docs/research/P6_vendor_harness_sdks.md#f34--claude-managed-agents-docs-only-anthropic-runs-the-harness-tool-execution-can-move-to-a-self-hosted-worker-but-tool-inputs-and-outputs-still-flow-to-anthropic
```

observation-obligations.csv:
```csv
OBS-P6-001,"Has the Codex app-server added a protocol-version field or stable schema versioning, and which methods used by the H1 adapter have left experimental status?",H1 with X5,H1 start,"Re-read of app-server-protocol v1.rs InitializeParams/Response and common.rs experimental markers at the then-current openai/codex pin",H1 Codex adapter negotiation design,"H1; A2 standards row Codex app-server",open
OBS-P6-002,"Do Claude Agent SDK releases after 0.3.304 change the permission order, the hook list, maxTurns semantics (docs vs .d.ts wording) or maxBudgetUsd behaviour?",H1,H1 start,"sdk.d.ts diff of the then-current npm version against 0.3.304 plus re-fetch of the agent-loop, permissions and hooks pages",H1 Claude adapter design,H1,open
OBS-P6-003,"Has OpenAI Agents JS added OS confinement to UnixLocalSandboxClient or changed the Docker default network?",S1,S1 start,"Re-read of sandbox/sandboxes/unixLocal.ts and docker.ts at the then-current openai/openai-agents-js pin",S1 competitor comparison,S1,open
OBS-P6-004,"Has Claude Managed Agents left beta, and what does its self-hosted security-model page guarantee about tool I/O retention?",H1,H1 start,"Fetch of the managed-agents self-hosted-sandboxes-security page and overview status",H1 decision on the vendor-hosted mode,H1,open
OBS-P6-005,"Which MCP revision does @modelcontextprotocol/client 2.0.0 (OpenAI Agents JS optional dependency) negotiate, and does it accept 2026-07-28?",K3 with X5,K3 start,"Package inspection of @modelcontextprotocol/client at the version pinned in openai-agents-js pnpm-lock.yaml",K3 MCP compatibility matrix,K3,open
```

resource-log.csv:
```csv
P6,elapsed_minutes,47,,estimate,"First P6 worker 2026-10-21T00:02:47Z-00:21:27Z (19 min of reads before its crash; the crash interval is not counted) plus recovery worker 2026-10-21T00:31:20Z-00:58:49Z (28 min); static reading of two repos, one npm package and 22 web pages; no builds; sweeps afterwards not counted",2026-10-21T00:58:49Z
P6,inference_usd,,USD,not-measured,"Agent sessions for P6 (first worker and recovery worker); no metered usage available; no paid API calls made; blank is unknown never zero",2026-10-21T00:58:49Z
```
